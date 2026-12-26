// فهرس البحث المضغوط والعامل الخلفي: اكتمال 62,169 سجلًا،
// وبقاء بوابة السلامة، وبحث «سلخ» في القرآن والسنة من الفهرس نفسه.
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import zlib from "node:zlib";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const SunanIntegrity = require("../sunan-integrity.js");
const read = (rel) => readFileSync(new URL("../" + rel, import.meta.url), "utf8");
const gunzipB64 = (rel) =>
  zlib.gunzipSync(Buffer.from(read(rel).trim(), "base64"));

const manifest = JSON.parse(read("search-index/manifest.json"));
assert.equal(manifest.total, 62169, "مجموع الفهرس ليس 62,169");
assert.equal(manifest.total, SunanIntegrity.TOTAL);
assert.deepEqual(
  manifest.books.map((b) => [b.id, b.count]),
  SunanIntegrity.BOOKS.map((b) => [b.id, b.count]),
  "دواوين الفهرس لا تطابق بوابة السلامة");

// كل حزم النصوص موجودة، وعدد سجلاتها ونصوصها غير الفارغة يطابق البوابة،
// وبحث «سلخ» من الحزم يعطي 32 حديثًا موزعة كما في المصدر.
const norm = (s) => String(s || "")
  .replace(/[ً-ٰٟۖ-ۭ]/g, "")
  .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي")
  .replace(/ؤ/g, "و").replace(/ئ/g, "ي");
const expectedSalakh = {
  bukhari: 5, muslim: 2, abudawud: 4, tirmidhi: 2, nasai: 1,
  ibnmajah: 2, malik: 1, darimi: 2, ahmad: 13
};
let totalRecords = 0;
for (const book of manifest.books) {
  let count = 0, salakh = 0;
  for (let p = 0; p < book.packs; p++) {
    const rel = `search-index/text/${book.id}-${String(p).padStart(3, "0")}.b64`;
    assert.ok(existsSync(new URL("../" + rel, import.meta.url)), "حزمة مفقودة " + rel);
    const texts = JSON.parse(gunzipB64(rel).toString("utf8"));
    for (const text of texts) {
      assert.ok(String(text || "").trim(), "سجل فارغ في " + rel);
      count++;
      if (norm(text).includes("سلخ")) salakh++;
    }
  }
  assert.equal(count, book.count, "عدد سجلات " + book.id + " في الفهرس");
  assert.equal(salakh, expectedSalakh[book.id], "أحاديث سلخ في " + book.id);
  totalRecords += count;
}
assert.equal(totalRecords, 62169);

// المفردات وقوائم المواضع موجودة بعددها المعلن.
assert.ok(manifest.vocab.count > 80000, "مفردات الفهرس قليلة");
assert.ok(gunzipB64("search-index/" + manifest.vocab.file).length > 0);
for (let shard = 0; shard < manifest.postings.shards; shard++) {
  const rel = `search-index/postings-${String(shard).padStart(2, "0")}.b64`;
  assert.ok(gunzipB64(rel).length > 0, "قائمة مواضع فارغة " + rel);
}

// حزمة القرآن: 6236 آية وآيات «سلخ» ثلاث.
const quran = JSON.parse(gunzipB64("search-index/" + manifest.quran.file).toString("utf8"));
assert.equal(quran.ayah_starts.length, 6236);
let verseHits = 0;
for (let i = 0; i < quran.ayah_starts.length; i++) {
  const a = quran.ayah_starts[i];
  const z = i + 1 < quran.ayah_starts.length ? quran.ayah_starts[i + 1] : quran.words.length;
  if (quran.words.slice(a, z).some((w) => norm(w).includes("سلخ"))) verseHits++;
}
assert.equal(verseHits, 3, "آيات سلخ في حزمة القرآن");

// العامل: بوابة السلامة، تقدم، إلغاء، تخزين دائم، ولا تحميل CSV للبحث.
const worker = read("search-worker.js");
assert.ok(worker.includes('importScripts("./sunan-integrity.js'), "العامل لا يحمل البوابة");
assert.ok(worker.includes("SunanIntegrity.assertBook"), "العامل لا يفرض البوابة");
assert.ok(worker.includes("caches.open"), "لا تخزين دائم في العامل");
assert.ok(worker.includes('"progress"') && worker.includes('"cancel"'), "لا تقدم أو إلغاء");
assert.ok(!worker.includes("data/hadith/books"), "العامل ما زال يحمّل ملفات CSV");
const client = read("fast-search.js");
assert.ok(client.includes("new Worker"), "الوحدة المشتركة لا تنشئ عاملًا");
assert.ok(client.includes("إلغاء البحث"), "زر الإلغاء ناقص");

// الصفحات الست تستخدم الوحدة المشتركة ولا تجلب ملفات الدواوين للبحث.
for (const page of ["sunan.html", "smart.html", "world.html", "research.html", "thread.html"]) {
  const html = read(page);
  assert.ok(html.includes("fast-search.js"), page + " لا تحمل وحدة البحث السريع");
  assert.ok(html.includes("MishkatFastSearch"), page + " لا تستخدم البحث السريع");
  assert.ok(!/fetch\([^)]*data\/hadith\/books/.test(html),
    page + " ما زالت تجلب ملفات الدواوين");
}
const app = read("public/quran/app.js");
assert.ok(app.includes("../../fast-search.js"), "صفحة القرآن لا تحمل وحدة البحث السريع");
assert.ok(app.includes("searchSunnah") && app.includes("searchQuran"),
  "صفحة القرآن لا تبحث بالعامل في القرآن والسنة");
assert.ok(!app.includes("data/hadith/books"), "صفحة القرآن ما زالت تجلب ملفات الدواوين");

console.log("fast search ok: فهرس 62,169 سجلًا، سلخ 3 آيات و32 حديثًا");
