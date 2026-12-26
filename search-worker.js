// عامل البحث الخلفي لمِشكاة: يبحث في فهرس مضغوط مبني مرة واحدة
// (search-index/) بدل تحميل الدواوين التسعة وتحليلها في كل بحث.
// يجلب فقط المفردات وقوائم المواضع وحزم النصوص التي فيها النتائج،
// ويخزّنها في Cache Storage الدائم، ويُبلغ عن التقدم، ويقبل الإلغاء.
"use strict";
importScripts("./sunan-integrity.js?v=20261226-1");

const INDEX_VERSION = "20261226-fast1";
const CACHE_NAME = "mishkat-fast-search-" + INDEX_VERSION;
let rootUrl = null;
let manifestPromise = null;
let vocabPromise = null;
const postingsCache = new Map(); // shard -> Array<Uint32Array>
const packCache = new Map();     // "book-pack" -> string[]
let quranPromise = null;
const cancelled = new Set();
const aborters = new Map(); // op id -> Set<AbortController>
let queue = Promise.resolve();

function normalize(value) {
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
// صيغة التطبيع القديمة في بعض الصفحات (ؤ/ئ إلى ء) لقبول مطابقاتها أيضًا.
function legacyOfNormalized(normText, originalText) {
  return String(originalText || "")
    .normalize("NFKD")
    .replace(/[ً-ٰٟۖ-ۭ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[ؤئ]/g, "ء")
    .replace(/ـ/g, "");
}

function extractMatn(text) {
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

function checkCancelled(id) {
  if (cancelled.has(id)) {
    const e = new Error("أُلغي البحث");
    e.name = "AbortError";
    throw e;
  }
}
function progress(id, done, total, label) {
  self.postMessage({ type: "progress", id, done, total, label });
}

async function fetchCached(id, relPath) {
  checkCancelled(id);
  const url = new URL(relPath + "?v=" + INDEX_VERSION, rootUrl).href;
  try {
    const cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(url);
    if (hit) return await hit.text();
  } catch (_) { /* التخزين الدائم غير متاح: نكمل بالشبكة */ }
  const controller = new AbortController();
  if (!aborters.has(id)) aborters.set(id, new Set());
  aborters.get(id).add(controller);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error("تعذر تحميل ملف الفهرس " + relPath);
    try {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(url, response.clone());
    } catch (_) { /* تجاوز حصة التخزين لا يوقف البحث */ }
    return await response.text();
  } catch (e) {
    if (cancelled.has(id)) checkCancelled(id);
    throw e;
  } finally {
    aborters.get(id)?.delete(controller);
  }
}

async function gunzipB64(b64) {
  const binary = atob(b64.trim());
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  if (typeof DecompressionStream === "undefined") {
    throw new Error("متصفحك لا يدعم فك ضغط فهرس البحث؛ حدّث المتصفح");
  }
  const stream = new Blob([bytes]).stream()
    .pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function varintReader(bytes) {
  let at = 0;
  return {
    next() {
      let value = 0, shift = 0;
      for (;;) {
        const b = bytes[at++];
        value |= (b & 127) << shift;
        if (!(b & 128)) return value >>> 0;
        shift += 7;
      }
    },
    get done() { return at >= bytes.length; }
  };
}

async function loadManifest(id) {
  if (!manifestPromise) {
    manifestPromise = (async () => {
      const text = await fetchCached(id, "search-index/manifest.json");
      const manifest = JSON.parse(text);
      // بوابة السلامة: الفهرس يجب أن يطابق دواوين البوابة ومجموعها.
      const gateBooks = SunanIntegrity.BOOKS;
      if (manifest.total !== SunanIntegrity.TOTAL ||
          manifest.books.length !== gateBooks.length ||
          manifest.books.some((b, i) => b.id !== gateBooks[i].id || b.count !== gateBooks[i].count)) {
        throw new Error("فهرس البحث لا يطابق بوابة سلامة البيانات");
      }
      return manifest;
    })().catch((e) => { manifestPromise = null; throw e; });
  }
  return manifestPromise;
}

async function loadVocab(id, manifest) {
  if (!vocabPromise) {
    vocabPromise = (async () => {
      progress(id, 0, 1, "أحمّل مفردات فهرس البحث…");
      const bytes = await gunzipB64(await fetchCached(id, "search-index/" + manifest.vocab.file));
      const reader = varintReader(bytes);
      const decoder = new TextDecoder();
      const vocab = [];
      let prev = "";
      // قراءة متتابعة: طول البادئة المشتركة، طول الباقي، ثم بايتات الباقي.
      let at = 0;
      const readVarint = () => {
        let value = 0, shift = 0;
        for (;;) {
          const b = bytes[at++];
          value |= (b & 127) << shift;
          if (!(b & 128)) return value >>> 0;
          shift += 7;
        }
      };
      while (at < bytes.length) {
        const shared = readVarint();
        const len = readVarint();
        const suffix = decoder.decode(bytes.subarray(at, at + len));
        at += len;
        const word = prev.slice(0, shared) + suffix;
        vocab.push(word);
        prev = word;
      }
      if (vocab.length !== manifest.vocab.count) {
        throw new Error("مفردات فهرس البحث ناقصة");
      }
      return vocab;
    })().catch((e) => { vocabPromise = null; throw e; });
  }
  return vocabPromise;
}

async function loadPostingsShard(id, manifest, shard) {
  if (postingsCache.has(shard)) return postingsCache.get(shard);
  const file = "search-index/postings-" + String(shard).padStart(2, "0") + ".b64";
  const bytes = await gunzipB64(await fetchCached(id, file));
  const reader = varintReader(bytes);
  const start = shard * manifest.postings.tokensPerShard;
  const count = Math.min(manifest.vocab.count, start + manifest.postings.tokensPerShard) - start;
  const lists = new Array(count);
  for (let i = 0; i < count; i++) {
    const n = reader.next();
    const list = new Uint32Array(n);
    let last = 0;
    for (let j = 0; j < n; j++) { last += reader.next(); list[j] = last; }
    lists[i] = list;
  }
  postingsCache.set(shard, lists);
  return lists;
}

async function loadPack(id, manifest, book, packIndex) {
  const key = book.id + "-" + packIndex;
  if (packCache.has(key)) return packCache.get(key);
  const file = "search-index/text/" + book.id + "-" +
    String(packIndex).padStart(3, "0") + ".b64";
  const bytes = await gunzipB64(await fetchCached(id, file));
  const texts = JSON.parse(new TextDecoder().decode(bytes));
  const expected = Math.min(manifest.packSize, book.count - packIndex * manifest.packSize);
  if (!Array.isArray(texts) || texts.length !== expected ||
      texts.some((t) => !String(t || "").trim())) {
    throw new Error("حزمة نصوص " + book.name + " لا تطابق بوابة سلامة البيانات");
  }
  packCache.set(key, texts);
  return texts;
}

function bookForRecord(manifest, record) {
  for (const book of manifest.books) {
    if (record >= book.offset && record < book.offset + book.count) return book;
  }
  return null;
}

// جلب نصوص سجلات محددة فقط، حزمةً حزمة، مع تقدم وإلغاء.
async function fetchRecordTexts(id, manifest, records) {
  const byPack = new Map();
  for (const record of records) {
    const book = bookForRecord(manifest, record);
    if (!book) continue;
    const local = record - book.offset;
    const pack = Math.floor(local / manifest.packSize);
    const key = book.id + "-" + pack;
    if (!byPack.has(key)) byPack.set(key, { book, pack, locals: [] });
    byPack.get(key).locals.push(local);
  }
  const out = new Map();
  const packs = [...byPack.values()];
  for (let i = 0; i < packs.length; i++) {
    checkCancelled(id);
    const { book, pack, locals } = packs[i];
    progress(id, i, packs.length, "أجلب نصوص النتائج من " + book.name + "…");
    const texts = await loadPack(id, manifest, book, pack);
    for (const local of locals) {
      out.set(book.offset + local, {
        book, id: String(local + 1),
        text: texts[local - pack * manifest.packSize]
      });
    }
  }
  progress(id, packs.length, packs.length, "اكتمل جلب نصوص النتائج");
  return out;
}

// مرشحو مصطلح واحد من المفردات: مفردات تحتويه (أو تساويه في الوضع الدقيق).
// حرف ء في المصطلح يقابل و/ي/ء في المفردة لقبول التطبيع القديم.
function tokenMatchesTerm(token, term, exact) {
  if (exact) return token === term;
  if (token.includes(term)) return true;
  if (term.includes("ء")) {
    if (token.length < term.length) return false;
    for (let at = 0; at + term.length <= token.length; at++) {
      let ok = true;
      for (let i = 0; i < term.length; i++) {
        const q = term[i], t = token[at + i];
        if (q === "ء" ? !(t === "ء" || t === "و" || t === "ي") : q !== t) { ok = false; break; }
      }
      if (ok) return true;
    }
  }
  return false;
}

async function candidateRecords(id, manifest, vocab, term, exact) {
  const tokenIds = [];
  for (let i = 0; i < vocab.length; i++) {
    if (tokenMatchesTerm(vocab[i], term, exact)) tokenIds.push(i);
  }
  if (!tokenIds.length) return null;
  const shards = [...new Set(tokenIds.map((t) =>
    Math.floor(t / manifest.postings.tokensPerShard)))].sort((a, b) => a - b);
  const records = new Set();
  for (let i = 0; i < shards.length; i++) {
    checkCancelled(id);
    progress(id, i, shards.length, "أقرأ قوائم مواضع الفهرس…");
    const lists = await loadPostingsShard(id, manifest, shards[i]);
    const base = shards[i] * manifest.postings.tokensPerShard;
    for (const t of tokenIds) {
      if (Math.floor(t / manifest.postings.tokensPerShard) !== shards[i]) continue;
      for (const record of lists[t - base]) records.add(record);
    }
  }
  return records;
}

function countOccurrences(haystack, needle) {
  let count = 0, at = 0;
  while (needle && (at = haystack.indexOf(needle, at)) !== -1) {
    count++;
    at += Math.max(1, needle.length);
  }
  return count;
}

// تحقق نهائي من سجل بحسب وضع البحث، على النص المطبع وصيغته القديمة.
function verifyRecord(text, query, terms, mode, scope) {
  let displayText = text;
  if (scope === "matn") {
    displayText = extractMatn(text);
    if (displayText === null) return null;
  }
  const norm = normalize(displayText);
  const legacy = legacyOfNormalized(norm, displayText);
  const legacyQuery = legacyOfNormalized("", query);
  const legacyTerms = terms.map((t) => legacyOfNormalized("", t));
  const includes = (needle, legacyNeedle) =>
    norm.includes(needle) || legacy.includes(legacyNeedle);
  let matched = [], score = 0, occurrences = 0;
  if (mode === "any") {
    terms.forEach((term, i) => {
      const c = Math.max(countOccurrences(norm, term),
        countOccurrences(legacy, legacyTerms[i]));
      if (c) {
        matched.push(term);
        score += Math.min(c, 3) * (term.length > 3 ? 2 : 1);
        occurrences += c;
      }
    });
    if (!matched.length) return null;
  } else if (mode === "all" || mode === "query") {
    if (!terms.every((term, i) => includes(term, legacyTerms[i]))) return null;
    matched = terms.slice();
    occurrences = terms.reduce((n, term) => n + countOccurrences(norm, term), 0);
  } else if (mode === "exact") {
    const target = terms.join(" ");
    const tokens = norm.split(/[^ء-ي]+/);
    const legacyTokens = legacy.split(/[^ء-ي]+/);
    if (!tokens.includes(target) && !legacyTokens.includes(legacyQuery.trim())) return null;
    matched = terms.slice();
    occurrences = tokens.filter((t) => t === target).length;
  } else { // substring / phrase / root
    const needle = mode === "root" ? terms.join("") : normalize(query).trim();
    const legacyNeedle = mode === "root" ? legacyTerms.join("") : legacyQuery.trim();
    if (!needle || !includes(needle, legacyNeedle)) return null;
    matched = terms.slice();
    occurrences = Math.max(countOccurrences(norm, needle),
      countOccurrences(legacy, legacyNeedle));
  }
  return { displayText, matched, score, occurrences };
}

async function searchSunnah(id, options) {
  const manifest = await loadManifest(id);
  const mode = options.mode || "substring";
  const scope = options.scope || "full";
  const query = String(options.query || "");
  let terms = (options.terms && options.terms.length)
    ? options.terms.map((t) => normalize(t)).filter(Boolean)
    : (normalize(query).match(/[ء-ي]+/g) || []);
  if (!terms.length && !normalize(query).trim()) {
    return { hits: [], perBook: [], unparsedMatn: 0, total: 0 };
  }
  const chosen = manifest.books.filter((b) =>
    !options.bookIds || options.bookIds.includes(b.id));
  const chosenIds = new Set(chosen.map((b) => b.id));
  const unparsedMatn = scope === "matn"
    ? chosen.reduce((n, b) => n + b.unparsedMatn, 0) : 0;

  let candidates = null;
  const usableTerms = terms.filter((t) => t.length >= 2);
  if (usableTerms.length) {
    const vocab = await loadVocab(id, manifest);
    if (mode === "all" || mode === "query") {
      for (const term of usableTerms) {
        const set = await candidateRecords(id, manifest, vocab, term, false);
        if (!set) { candidates = null; break; }
        candidates = candidates === null ? set
          : new Set([...candidates].filter((r) => set.has(r)));
        if (!candidates.size) break;
      }
    } else if (mode === "any") {
      candidates = new Set();
      for (const term of usableTerms) {
        const set = await candidateRecords(id, manifest, vocab, term, false);
        if (set) for (const r of set) candidates.add(r);
      }
      if (!candidates.size) candidates = null;
    } else if (mode === "exact") {
      candidates = await candidateRecords(id, manifest, vocab, terms.join(" "), true);
    } else {
      // أطول مصطلح عربي في العبارة يكفي لتوليد المرشحين ثم التحقق الكامل.
      const term = usableTerms.slice().sort((a, b) => b.length - a.length)[0];
      candidates = await candidateRecords(id, manifest, vocab, term, false);
    }
  }

  let records;
  if (candidates && candidates.size) {
    records = [...candidates]
      .filter((r) => { const b = bookForRecord(manifest, r); return b && chosenIds.has(b.id); })
      .sort((a, b) => a - b);
  } else {
    // لا مرشحين من الفهرس (مصطلح قصير أو غير عربي أو بلا نتائج):
    // مسح كامل لحزم الكتب المحددة داخل العامل للتحقق، لا في الواجهة.
    records = [];
    for (const book of chosen) {
      for (let i = 0; i < book.count; i++) records.push(book.offset + i);
    }
  }

  const texts = await fetchRecordTexts(id, manifest, records);
  const hits = [];
  let checked = 0;
  for (const record of records) {
    if ((checked++ & 1023) === 0) checkCancelled(id);
    const item = texts.get(record);
    if (!item) continue;
    const verified = verifyRecord(item.text, query, terms, mode, scope);
    if (!verified) continue;
    hits.push({
      bookId: item.book.id, bookName: item.book.name, id: item.id,
      text: item.text, displayText: verified.displayText,
      matched: verified.matched, score: verified.score,
      occurrences: verified.occurrences
    });
  }
  if (options.sortScore) hits.sort((a, b) => b.score - a.score);
  const perBook = chosen.map((book) => ({
    bookId: book.id, bookName: book.name,
    hits: hits.filter((h) => h.bookId === book.id)
  }));
  return { hits, perBook, unparsedMatn, total: hits.length };
}

async function loadBook(id, options) {
  const manifest = await loadManifest(id);
  const book = manifest.books.find((b) => b.id === options.bookId);
  if (!book) throw new Error("كتاب غير معروف في فهرس البحث");
  const start = Math.max(0, options.start || 0);
  const count = Math.min(book.count - start, options.count || book.count);
  const records = [];
  for (let i = 0; i < count; i++) records.push(book.offset + start + i);
  const texts = await fetchRecordTexts(id, manifest, records);
  const rows = records.map((record) => {
    const item = texts.get(record);
    return { fields: 2, id: item.id, text: item.text };
  });
  if (start === 0 && count === book.count) {
    // بوابة السلامة على الكتاب كاملًا كما كانت قبل الفهرس.
    const gateBook = SunanIntegrity.BOOKS.find((b) => b.id === book.id);
    SunanIntegrity.assertBook(gateBook, rows);
  }
  return { bookId: book.id, rows };
}

async function getRecord(id, options) {
  const manifest = await loadManifest(id);
  const book = manifest.books.find((b) => b.id === options.bookId);
  const n = Number(options.number);
  if (!book || !Number.isInteger(n) || n < 1 || n > book.count) {
    throw new Error("لم يوجد هذا الرقم في الكتاب المحدد");
  }
  const texts = await fetchRecordTexts(id, manifest, [book.offset + n - 1]);
  const item = texts.get(book.offset + n - 1);
  return { bookId: book.id, bookName: book.name, id: item.id, text: item.text };
}

async function loadQuran(id) {
  if (!quranPromise) {
    quranPromise = (async () => {
      const manifest = await loadManifest(id);
      progress(id, 0, 1, "أحمّل حزمة القرآن المضغوطة…");
      const bytes = await gunzipB64(
        await fetchCached(id, "search-index/" + manifest.quran.file));
      const data = JSON.parse(new TextDecoder().decode(bytes));
      if (!Array.isArray(data.words) || data.ayah_starts.length !== 6236) {
        throw new Error("حزمة القرآن لا تطابق المتوقع");
      }
      data.verses = data.ayah_starts.map((start, i) => {
        const end = data.ayah_starts[i + 1] ?? data.words.length;
        let surah = data.surahs[0];
        for (const s of data.surahs) { if (s.first_ayah <= i) surah = s; else break; }
        const words = data.words.slice(start, end);
        return {
          index: i, start, end, surah: surah.name_ar, surahNumber: surah.number,
          ayah: i - surah.first_ayah + 1, words, text: words.join(" "),
          norm: normalize(words.join(" "))
        };
      });
      return data;
    })().catch((e) => { quranPromise = null; throw e; });
  }
  return quranPromise;
}

async function searchQuran(id, options) {
  const data = await loadQuran(id);
  const mode = options.mode || "root";
  const query = String(options.query || "");
  const terms = (normalize(query).match(/[ء-ي]+/g) || []);
  const core = terms.join("");
  const verses = [];
  for (let i = 0; i < data.verses.length; i++) {
    if ((i & 1023) === 0) {
      checkCancelled(id);
      progress(id, i, data.verses.length, "أبحث في آيات القرآن…");
    }
    const verse = data.verses[i];
    if (options.surah && verse.surahNumber !== options.surah) continue;
    const keys = verse.words.map((w) => normalize(w).replace(/[^ء-ي]/g, ""));
    let wordIndexes = [];
    if (mode === "phrase" && terms.length > 1) {
      for (let at = 0; at <= keys.length - terms.length; at++) {
        if (terms.every((t, j) => keys[at + j] === t)) {
          for (let j = 0; j < terms.length; j++) wordIndexes.push(verse.start + at + j);
        }
      }
    } else if (mode === "all" && terms.length > 1) {
      const found = terms.map((t) => keys.map((k, j) => k === t ? j : -1).filter((j) => j >= 0));
      if (found.every((list) => list.length)) {
        for (const list of found) for (const j of list) wordIndexes.push(verse.start + j);
      }
    } else if (mode === "exact") {
      keys.forEach((k, j) => { if (k === core) wordIndexes.push(verse.start + j); });
    } else { // root / contains: حروف متتابعة داخل كلمة
      keys.forEach((k, j) => { if (core && k.includes(core)) wordIndexes.push(verse.start + j); });
    }
    if (wordIndexes.length) {
      verses.push({
        index: verse.index, surah: verse.surah, surahNumber: verse.surahNumber,
        ayah: verse.ayah, text: verse.text, words: verse.words,
        wordIndexes: [...new Set(wordIndexes)].sort((a, b) => a - b)
      });
    }
  }
  progress(id, data.verses.length, data.verses.length, "اكتمل البحث في القرآن");
  return { verses, total: verses.length };
}

// الأحاديث المشابهة: المحرك الموضوعي نفسه في sunan.html، داخل العامل
// حتى لا تتجمد الواجهة على الجوال أثناء مقارنة 62 ألف سجل.
const SIM_STOP = new Set(("من في على عن الى إلى أن ان ما لا لم لن ثم قد هو هي هذا هذه ذلك كان كانت يكون تكون قال قالت يقول قلت به له لها عليه عليها عنهم و ف ب ك يا إن إنما كل بين بعد قبل حتى أو إذا اذا الذي التي الذين اللاتي الذي منكم منا منهم اليه اليها عند لدى حيث إذ قد لقد سوف ليس ليست غير مثل كما صلى وسلم عليه النبي رسول نبي الله ﷺ").split(/\s+/));
const SIM_PHRASES = [/صلى\s*الله\s*عليه\s*وسلم/g, /عليه\s*الصلاة\s*والسلام/g, /رضي\s*الله\s*عنه(?:ما)?/g, /حدثنا|حدثني|أخبرنا|أخبرني|أنبأنا|نبأنا|سمعت|سمعنا|قال\s+لي|قال\s+لنا/g];
const SIM_GROUPS = [
  ["الصلاة", "صلاة", "صلوات", "يصلي", "مصلين", "ركعة", "ركعات", "سجود", "ساجد", "سجد", "ركوع", "يركع", "مسجد", "اذان", "أذان", "إقامة", "اقامة"],
  ["الوضوء", "وضوء", "يتوضأ", "توضأ", "طهارة", "طهور", "اغتسل", "غسل", "جنابة", "حائض", "حيض"],
  ["الصيام", "صوم", "صائم", "صائمون", "يصوم", "رمضان", "افطر", "أفطر", "إفطار", "سحور"],
  ["الزكاة", "زكاة", "صدقة", "صدقات", "تصدق", "يتصدق", "مال", "أموال", "فقير", "مسكين"],
  ["الحج", "حج", "حاج", "عمرة", "محرم", "إحرام", "طواف", "عرفة", "منى"],
  ["النية", "نية", "نيات", "إخلاص", "اخلاص", "مرائي", "رياء", "احتسب", "يحتسب"],
  ["الوالدان", "والدين", "والد", "والدة", "أم", "أب", "والديه", "والدته", "والده", "عقوق", "بر"],
  ["الرحمة", "رحمة", "يرحم", "رحيم", "رحمن", "رأفة", "رؤوف", "عطف"],
  ["العلم", "علم", "العلماء", "عالم", "تعلم", "يعلم", "فقه", "يفقه", "جاهل", "جهل"],
  ["الأمانة", "أمانة", "أمين", "يؤتمن", "خيانة", "خان", "يخون", "حفظ"],
  ["الصدق", "صدق", "صادق", "كذب", "كاذب", "يصدق", "يكذب"],
  ["الصبر", "صبر", "يصبر", "صابر", "بلاء", "ابتلاء", "مصيبة", "احتسب"],
  ["الجنة", "جنة", "جنات", "الفردوس", "نعيم", "النار", "جهنم", "عذاب", "قيامة", "الحساب"],
  ["التوبة", "توبة", "تاب", "يتوب", "استغفر", "استغفار", "ذنب", "ذنوب", "معصية", "معاصي"],
  ["البيع", "بيع", "باع", "يبيع", "شراء", "اشترى", "تاجر", "تجارة", "ربا"],
  ["النكاح", "نكاح", "زواج", "زوج", "زوجة", "نساء", "امرأة", "مهر", "طلاق"],
  ["الجهاد", "جهاد", "مجاهد", "قتال", "قاتل", "غزوة", "غزوات", "شهيد", "شهداء"],
  ["الجار", "جار", "جيران", "جاره", "إحسان", "يحسن", "أذى", "يؤذ"],
  ["اللسان", "لسان", "كلام", "تكلم", "يتكلم", "قول", "يغتاب", "غيبة", "نميمة", "فحش"],
  ["القلب", "قلب", "قلوب", "إيمان", "مؤمن", "مؤمنون", "كفر", "كافر", "تقوى", "متقي"]
];
function simNorm(s) {
  return String(s).normalize("NFKD")
    .replace(/[ً-ٰٟۖ-ۭ]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي")
    .replace(/[ؤئ]/g, "ء").replace(/ـ/g, "").toLowerCase();
}
function simTokens(text) {
  let s = simNorm(text);
  for (const re of SIM_PHRASES) s = s.replace(re, " ");
  s = s.replace(/[^ء-ي]+/g, " ");
  const out = [];
  for (let w of s.split(/\s+/)) {
    if (w.length < 3 || SIM_STOP.has(w)) continue;
    w = w.replace(/^(وال|بال|كال|فال|لل|ال|و|ف|ب|ك)/, "")
      .replace(/(يات|ات|ون|ين|ان|ها|هم|هن|كم|نا|ه|ة|ي)$/, "");
    if (w.length >= 3 && !SIM_STOP.has(w)) out.push(w);
  }
  return out;
}
const SIM_TERM_GROUP = new Map();
SIM_GROUPS.forEach((g, i) => g.forEach((w) =>
  simTokens(w).forEach((t) => SIM_TERM_GROUP.set(t, i))));
function simProfile(text, df, total) {
  const tokens = simTokens(text), tf = new Map();
  tokens.forEach((w) => tf.set(w, (tf.get(w) || 0) + 1));
  const weights = new Map();
  for (const [w, n] of tf) {
    weights.set(w, (1 + Math.log(n)) * Math.log(1 + (total + 1) / ((df.get(w) || 0) + 1)));
  }
  const groups = new Set();
  for (const w of tf.keys()) {
    const g = SIM_TERM_GROUP.get(w);
    if (g !== undefined) groups.add(g);
  }
  return { weights, groups, terms: tf.size };
}
function simCosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (const v of a.values()) na += v * v;
  for (const v of b.values()) nb += v * v;
  for (const [k, v] of a) dot += v * (b.get(k) || 0);
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

async function similar(id, options) {
  const manifest = await loadManifest(id);
  if (simTokens(options.text).length < 4) return { matches: [], tooShort: true };
  const corpus = [];
  for (const book of manifest.books) {
    checkCancelled(id);
    progress(id, corpus.length, manifest.total, "أجهّز مقارنة الأحاديث المشابهة من " + book.name + "…");
    const { rows } = await loadBook(id, { bookId: book.id });
    for (const row of rows) {
      if (book.id === options.bookId && String(row.id) === String(options.number)) continue;
      corpus.push({ bookId: book.id, bookName: book.name, id: row.id, text: row.text });
    }
  }
  const df = new Map();
  corpus.forEach((d, i) => {
    if ((i & 4095) === 0) checkCancelled(id);
    for (const w of new Set(simTokens(d.text))) df.set(w, (df.get(w) || 0) + 1);
  });
  const base = simProfile(options.text, df, corpus.length);
  const matches = [];
  corpus.forEach((d, i) => {
    if ((i & 4095) === 0) {
      checkCancelled(id);
      progress(id, i, corpus.length, "أقارن الأحاديث موضوعيًا…");
    }
    const p = simProfile(d.text, df, corpus.length);
    if (p.terms < 4) return;
    const lexical = simCosine(base.weights, p.weights);
    const commonGroups = [...base.groups].filter((g) => p.groups.has(g)).length;
    const groupScore = base.groups.size && p.groups.size
      ? commonGroups / Math.sqrt(base.groups.size * p.groups.size) : 0;
    const score = Math.min(1, lexical * 0.78 + groupScore * 0.22);
    const shared = [...base.weights.keys()].filter((w) => p.weights.has(w)).length;
    if (score >= 0.19 && (shared >= 2 || commonGroups >= 1)) {
      matches.push({ ...d, score, shared, commonGroups });
    }
  });
  matches.sort((a, b) => b.score - a.score || b.shared - a.shared);
  return { matches: matches.slice(0, 8), tooShort: false };
}

const OPERATIONS = {
  searchSunnah, loadBook, getRecord, searchQuran, similar
};

self.onmessage = (event) => {
  const msg = event.data || {};
  if (msg.type === "init") { rootUrl = msg.rootUrl; return; }
  if (msg.type === "cancel") {
    cancelled.add(msg.id);
    for (const controller of aborters.get(msg.id) || []) controller.abort();
    return;
  }
  if (msg.type !== "run") return;
  const { id, op, options } = msg;
  queue = queue.then(async () => {
    try {
      checkCancelled(id);
      const result = await OPERATIONS[op](id, options || {});
      self.postMessage({ type: "result", id, result });
    } catch (e) {
      self.postMessage({
        type: "error", id,
        name: e && e.name ? e.name : "Error",
        message: e && e.message ? e.message : String(e)
      });
    } finally {
      cancelled.delete(id);
      aborters.delete(id);
    }
  });
};
