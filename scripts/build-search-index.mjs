// بناء فهرس البحث المضغوط مرة واحدة من نصوص المصدر.
// يمرّر كل ديوان على بوابة sunan-integrity.js قبل الفهرسة، فلا يدخل
// الفهرس سجل ناقص أو مكرر أو فارغ. الناتج في search-index/:
// مفردات مضغوطة، قوائم مواضع مقسمة، وحزم نصوص (250 سجلًا) مضغوطة
// بصيغة gzip ثم base64 حتى تُنشر كملفات نصية وتُجلب حزمةً حزمة.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const gate = require("../sunan-integrity.js");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const OUT = path.join(ROOT, "search-index");
const PACK_SIZE = 250;
const POSTING_SHARDS = 16;
export const INDEX_VERSION = "20261226-fast1";

export function normalize(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[ً-ٰٟۖ-ۭ]/g, "")
    .replace(/[‎‏‪-‮⁦-⁩]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ـ/g, "");
}

// استخراج المتن بالأنماط نفسها في sunan.html، لحساب عدد السجلات التي
// يتعذر عزل متنها بثقة لكل ديوان (يُعرض في بحث السنن الشامل).
export function extractMatn(text) {
  const s = String(text || "");
  const blessing = "(?:\\s+(?:صلى\\s+الله\\s+عليه\\s+وسلم|صلّى\\s+الله\\s+عليه\\s+وسلّم|ﷺ))?";
  const prophet = "(?:رسول\\s+الله|النبي|نبي\\s+الله)";
  const patterns = [
    new RegExp("(?:عن|أن|إن)\\s+" + prophet + blessing + "[\\s،:؛-]*(?:أنه?\\s+)?(?:قال|يقول|فقال)\\s*"),
    new RegExp("(?:سمعت|رأيت)\\s+" + prophet + blessing + "[\\s،:؛-]*(?:يقول|قال)\\s*"),
    new RegExp("(?:قال|يقول|فقال)\\s+" + prophet + blessing + "[\\s،:؛-]*"),
    new RegExp(prophet + blessing + "[\\s،:؛-]*(?:قال|يقول|فقال)\\s*")
  ];
  let best = Infinity, end = -1;
  for (const re of patterns) {
    const m = re.exec(s);
    if (m && m.index < best) { best = m.index; end = m.index + m[0].length; }
  }
  if (end < 0) return null;
  return s.slice(end).trim() || null;
}

function gzipB64(data) {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data, "utf8");
  return zlib.gzipSync(buf, { level: 9 }).toString("base64");
}

function varintBytes(values) {
  const out = [];
  for (let n of values) {
    n = n >>> 0;
    do {
      let b = n & 127;
      n >>>= 7;
      if (n) b |= 128;
      out.push(b);
    } while (n);
  }
  return Buffer.from(out);
}

export function buildIndex() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, "text"), { recursive: true });

  const books = [];
  const vocabSet = new Set();
  const perRecordTokens = [];
  let offset = 0;
  let totalBytes = 0;
  const write = (rel, content) => {
    const file = path.join(OUT, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
    totalBytes += Buffer.byteLength(content);
    return Buffer.byteLength(content);
  };

  for (const book of gate.BOOKS) {
    const texts = book.files.map((f) =>
      fs.readFileSync(path.join(ROOT, "data/hadith/books", f), "utf8"));
    const rows = gate.parseBookChunks(book, texts);
    gate.assertBook(book, rows); // البوابة: لا فهرسة لبيانات غير سليمة
    let unparsedMatn = 0;
    for (const row of rows) {
      if (extractMatn(row.text) === null) unparsedMatn++;
      const tokens = [...new Set(normalize(row.text).match(/[ء-ي]+/g) || [])];
      perRecordTokens.push(tokens);
      for (const t of tokens) vocabSet.add(t);
    }
    const packs = Math.ceil(rows.length / PACK_SIZE);
    for (let p = 0; p < packs; p++) {
      const slice = rows.slice(p * PACK_SIZE, (p + 1) * PACK_SIZE).map((r) => r.text);
      write(`text/${book.id}-${String(p).padStart(3, "0")}.b64`, gzipB64(JSON.stringify(slice)));
    }
    books.push({
      id: book.id, name: book.name, count: book.count, offset,
      packs, unparsedMatn
    });
    offset += rows.length;
  }
  if (offset !== gate.TOTAL) throw new Error(`المجموع ${offset} لا يساوي ${gate.TOTAL}`);

  // المفردات مرتبة ومضغوطة بترميز البادئة المشتركة.
  const vocab = [...vocabSet].sort();
  const tokenId = new Map(vocab.map((w, i) => [w, i]));
  const vocabChunks = [];
  let prev = "";
  for (const word of vocab) {
    let shared = 0;
    while (shared < prev.length && shared < word.length && prev[shared] === word[shared]) shared++;
    const suffix = Buffer.from(word.slice(shared), "utf8");
    vocabChunks.push(varintBytes([shared, suffix.length]), suffix);
    prev = word;
  }
  const vocabBytes = write("vocab.b64", gzipB64(Buffer.concat(vocabChunks)));

  // قوائم المواضع: لكل مفردة عدد ثم فروق أرقام السجلات العامة.
  const postings = vocab.map(() => []);
  perRecordTokens.forEach((tokens, record) => {
    for (const t of tokens) postings[tokenId.get(t)].push(record);
  });
  const tokensPerShard = Math.ceil(vocab.length / POSTING_SHARDS);
  let postingsBytes = 0;
  for (let shard = 0; shard < POSTING_SHARDS; shard++) {
    const values = [];
    const start = shard * tokensPerShard;
    const end = Math.min(vocab.length, start + tokensPerShard);
    for (let i = start; i < end; i++) {
      const list = postings[i];
      values.push(list.length);
      let last = 0;
      for (const record of list) { values.push(record - last); last = record; }
    }
    postingsBytes += write(
      `postings-${String(shard).padStart(2, "0")}.b64`,
      gzipB64(varintBytes(values)));
  }

  // حزمة القرآن (حفص) لبحث خيط المعنى وصفحة القرآن.
  const hafs = JSON.parse(fs.readFileSync(
    path.join(ROOT, "public/quran/data/editions/hafs.json"), "utf8"));
  if (!Array.isArray(hafs.words) || !Array.isArray(hafs.ayah_starts) ||
      !Array.isArray(hafs.surahs) || hafs.ayah_starts.length !== 6236) {
    throw new Error("بنية ملف حفص لا تطابق المتوقع لبناء حزمة القرآن");
  }
  const quranBytes = write("quran.b64", gzipB64(JSON.stringify({
    surahs: hafs.surahs.map((s) => ({
      number: s.number, name_ar: s.name_ar, first_ayah: s.first_ayah
    })),
    ayah_starts: hafs.ayah_starts,
    words: hafs.words
  })));

  const manifest = {
    version: INDEX_VERSION,
    total: gate.TOTAL,
    packSize: PACK_SIZE,
    books,
    vocab: { file: "vocab.b64", count: vocab.length, bytes: vocabBytes },
    postings: { shards: POSTING_SHARDS, tokensPerShard, bytes: postingsBytes },
    quran: { file: "quran.b64", verses: hafs.ayah_starts.length, bytes: quranBytes }
  };
  write("manifest.json", JSON.stringify(manifest, null, 1));
  return { manifest, totalBytes, vocabCount: vocab.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { manifest, totalBytes, vocabCount } = buildIndex();
  console.log(JSON.stringify({
    version: manifest.version,
    total: manifest.total,
    vocab: vocabCount,
    indexBytes: totalBytes,
    books: manifest.books.map((b) => `${b.id}:${b.count}/packs${b.packs}/unparsed${b.unparsedMatn}`)
  }, null, 1));
}
