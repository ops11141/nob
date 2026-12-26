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

// 4) صفحة السنن تستخدم البوابة لكل كتاب، لا للمسند وحده،
//    ولا تكتفي بتحذير في وحدة التحكم.
const sunan = read("sunan.html");
assert.match(sunan, /sunan-integrity\.js\?v=/, "الصفحة لا تحمّل وحدة البوابة");
assert.match(sunan, /BOOKS=SunanIntegrity\.BOOKS/, "الصفحة لا تستخدم فهرس البوابة");
assert.match(sunan, /SunanIntegrity\.parseBookChunks\(b,texts\)/,
  "الصفحة لا تجمّع الأجزاء بطريقة البوابة");
assert.match(sunan, /SunanIntegrity\.assertBook\(b,rows\)/,
  "الصفحة لا تفرض البوابة عند تحميل كل كتاب");
assert.doesNotMatch(sunan, /b\.id==='ahmad'/, "بقي فحص خاص بالمسند وحده");
assert.doesNotMatch(sunan, /console\.warn\('تدقيق بيانات/, "بقي تحذير صامت بدل البوابة");

// 5) المستكشف والعالم والمختبر يستخدمون البوابة نفسها،
//    ولا يحلّل أيٌّ منها أجزاء البايت منفصلة (الخلل القديم).
for (const page of ["smart.html", "world.html", "research.html"]) {
  const html = read(page);
  assert.match(html, /sunan-integrity\.js\?v=/, page + " لا تحمّل وحدة البوابة");
  assert.match(html, /BOOKS=SunanIntegrity\.BOOKS/, page + " لا تستخدم فهرس البوابة");
  assert.match(html, /SunanIntegrity\.parseBookChunks\(/, page + " لا تجمّع الأجزاء بطريقة البوابة");
  assert.match(html, /SunanIntegrity\.assertBook\(/, page + " لا تفرض البوابة عند تحميل كل كتاب");
  assert.doesNotMatch(html, /function parseCSV\(/, page + " بقي فيها محلل CSV محلي");
}

console.log("بوابة سلامة الدواوين التسعة: ناجحة (62,169 سجلًا)");
