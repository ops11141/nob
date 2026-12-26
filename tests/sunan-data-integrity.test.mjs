// بوابة سلامة بيانات الدواوين التسعة لصفحة «السنن».
// يفحص الملفات الفعلية في data/hadith/books/ بالوحدة نفسها التي
// تستخدمها الصفحة (sunan-integrity.js): عدد السجلات، تسلسل
// الترقيم 1..count بالترتيب، لا مكرر، لا مفقود، لا زائد،
// لا فارغ، وحقلان لكل سجل. يعمل عند النشر من pages.yml.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const SunanIntegrity = require("../sunan-integrity.js");
const read = (rel) => readFileSync(new URL("../" + rel, import.meta.url), "utf8");

// 1) الفهرس: تسعة دواوين، مجموع معلن ثابت، وملفات موجودة بلا تكرار.
assert.equal(SunanIntegrity.BOOKS.length, 9, "عدد الدواوين ليس تسعة");
assert.equal(SunanIntegrity.TOTAL, 62169, "مجموع السجلات المعلن تغيّر");
const allFiles = SunanIntegrity.BOOKS.flatMap((b) => b.files);
assert.equal(allFiles.length, 57, "عدد ملفات البيانات ليس 57");
assert.equal(new Set(allFiles).size, allFiles.length, "ملف بيانات مكرر في الفهرس");
for (const file of allFiles) {
  assert.ok(existsSync(new URL("../data/hadith/books/" + file, import.meta.url)),
    "ملف بيانات مفقود: " + file);
}

// 2) فحص كل كتاب على بياناته الفعلية، مع تقرير لكل كتاب.
let total = 0;
for (const book of SunanIntegrity.BOOKS) {
  const texts = book.files.map((f) => read("data/hadith/books/" + f));
  const records = SunanIntegrity.parseBookChunks(book, texts);
  const report = SunanIntegrity.validateBook(book, records);
  console.log(
    `${book.name}: ${report.rows}/${report.expected} سجلًا، ` +
    `مفقود ${report.missing.length}، مكرر ${report.duplicates.length}، ` +
    `زائد ${report.extra.length}، فارغ ${report.empty.length}، ` +
    (report.ok ? "سليم" : "فاشل: " + report.errors.join("؛ "))
  );
  assert.ok(report.ok, `${book.name}: ${report.errors.join("؛ ")}`);
  assert.equal(records[0].id, "1", book.name + ": أول رقم ليس 1");
  assert.equal(records.at(-1).id, String(book.count),
    book.name + ": آخر رقم لا يساوي عدد السجلات");
  total += report.rows;
}
assert.equal(total, 62169, "مجموع السجلات الفعلي لا يساوي المعلن");

// 3) البوابة ترفض فعلًا: ناقص، مكرر، فارغ، خارج الترتيب،
//    واقتباس غير مغلق، وتقسيم بايت يُحلَّل خطأً جزءًا جزءًا.
const fake = { id: "fake", name: "كتاب اختبار", count: 3, split: "records", files: ["x.csv"] };
const good = SunanIntegrity.parseBookChunks(fake, ['"1","أ"\n"2","ب"\n"3","ج"\n']);
assert.ok(SunanIntegrity.validateBook(fake, good).ok, "بيانات سليمة رُفضت");

const missing = SunanIntegrity.parseBookChunks(fake, ['"1","أ"\n"3","ج"\n']);
assert.throws(() => SunanIntegrity.assertBook(fake, missing), /مفقودة/);

const duplicate = SunanIntegrity.parseBookChunks(fake, ['"1","أ"\n"2","ب"\n"2","ب"\n']);
assert.throws(() => SunanIntegrity.assertBook(fake, duplicate), /مكررة/);

const empty = SunanIntegrity.parseBookChunks(fake, ['"1","أ"\n"2","  "\n"3","ج"\n']);
assert.throws(() => SunanIntegrity.assertBook(fake, empty), /فارغة/);

const shuffled = SunanIntegrity.parseBookChunks(fake, ['"2","ب"\n"1","أ"\n"3","ج"\n']);
assert.throws(() => SunanIntegrity.assertBook(fake, shuffled), /تسلسل/);

assert.throws(() => SunanIntegrity.parseCSVRows('"1","نص بلا إغلاق'), /غير مغلقة/);

// كتاب مقسّم بالبايت وسط السجل: الوصل أولًا ينجح،
// وتحليل الأجزاء منفصلة (الخلل القديم) يجب أن يفشل الفحص.
const byteBook = { id: "bytes", name: "كتاب مقسّم", count: 2, split: "bytes", files: ["a.csv", "b.csv"] };
const joined = SunanIntegrity.parseBookChunks(byteBook, ['"1","نص طوي', 'ل"\n"2","ثانٍ"\n']);
assert.ok(SunanIntegrity.validateBook(byteBook, joined).ok, "وصل الأجزاء فشل");
assert.equal(joined[0].text, "نص طويل");
const recordBook = { ...byteBook, split: "records" };
assert.throws(
  () => SunanIntegrity.parseBookChunks(recordBook, ['"1","نص طوي', 'ل"\n"2","ثانٍ"\n']),
  /غير مغلقة/
);

// 4) الصفحات تبحث في الفهرس المضغوط عبر عامل يفرض البوابة،
//    ولا تحلّل أي صفحة أجزاء البايت منفصلة (الخلل القديم).
const worker = read("search-worker.js");
assert.match(worker, /importScripts\("\.\/sunan-integrity\.js/,
  "عامل البحث لا يحمّل وحدة البوابة");
assert.match(worker, /SunanIntegrity\.assertBook\(gateBook, rows\)/,
  "عامل البحث لا يفرض البوابة عند تحميل كل كتاب");
assert.doesNotMatch(worker, /data\/hadith\/books/,
  "عامل البحث ما زال يحمّل ملفات CSV");
for (const page of ["sunan.html", "smart.html", "world.html", "research.html", "thread.html"]) {
  const html = read(page);
  assert.match(html, /fast-search\.js\?v=/, page + " لا تحمّل وحدة البحث السريع");
  assert.match(html, /MishkatFastSearch\./, page + " لا تستخدم البحث السريع");
  assert.doesNotMatch(html, /function parseCSV\(/, page + " بقي فيها محلل CSV محلي");
  assert.doesNotMatch(html, /fetch\([^)]*data\/hadith\/books/,
    page + " ما زالت تجلب ملفات الدواوين");
}

console.log("بوابة سلامة الدواوين التسعة: ناجحة (62,169 سجلًا)");
