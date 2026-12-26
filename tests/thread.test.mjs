// نموذج «خيط المعنى» الأول: صفحة thread.html تربط جذرًا عبر
// القرآن والسنن، بمثال «سلخ» الافتراضي، وبوابة سلامة البيانات نفسها.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const SunanIntegrity = require("../sunan-integrity.js");
const read = (rel) => readFileSync(new URL("../" + rel, import.meta.url), "utf8");
const page = read("thread.html");

assert.ok(page.includes('value="سلخ"'), "المثال الافتراضي ليس سلخ");
assert.ok(page.includes("sunan-integrity.js"), "الصفحة لا تحمل بوابة السلامة");
assert.ok(page.includes("parseBookChunks"), "الصفحة لا تستخدم تحليل البوابة");
assert.ok(page.includes("assertBook"), "الصفحة لا تفرض بوابة السلامة");
assert.ok(page.includes("editions/hafs.json"), "الصفحة لا تقرأ نص حفص");
assert.ok(!/حكم الحديث|درجة الحديث:/.test(page), "الصفحة تعرض درجة بلا مصدر");

const norm = (s) => String(s || "")
  .replace(/[ً-ٰٟۖ-ۭ]/g, "")
  .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي");

// آيات «سلخ» في حفص: ثلاث آيات بترتيب المصحف.
const q = JSON.parse(read("public/quran/data/editions/hafs.json"));
const verseHits = [];
for (let i = 0; i < q.ayah_starts.length; i++) {
  const a = q.ayah_starts[i];
  const z = i + 1 < q.ayah_starts.length ? q.ayah_starts[i + 1] : q.words.length;
  if (q.words.slice(a, z).some((w) => norm(w).includes("سلخ"))) {
    let surah = q.surahs[0];
    for (const s of q.surahs) { if (s.first_ayah <= i) surah = s; else break; }
    verseHits.push(surah.number + ":" + (i - surah.first_ayah + 1));
  }
}
assert.deepEqual(verseHits, ["7:175", "9:5", "36:37"], "آيات سلخ تغيرت");

// أحاديث «سلخ» في الدواوين التسعة بعد مرورها على البوابة: 32 حديثًا.
let hadithHits = 0;
for (const book of SunanIntegrity.BOOKS) {
  const texts = book.files.map((f) => read("data/hadith/books/" + f));
  const rows = SunanIntegrity.parseBookChunks(book, texts);
  SunanIntegrity.assertBook(book, rows);
  hadithHits += rows.filter((r) => norm(r.text).includes("سلخ")).length;
}
assert.equal(hadithHits, 32, "عدد أحاديث سلخ تغير");

console.log("thread ok: سلخ في 3 آيات و32 حديثًا");
