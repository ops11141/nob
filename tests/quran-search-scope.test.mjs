// بحث صفحة القرآن الكريم في القرآن والسنة معًا أو كلٍّ وحده،
// مع «الصيغ التي وردت بها» والكلمات المشتركة بحسب النطاق المحدد.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (rel) => readFileSync(new URL("../" + rel, import.meta.url), "utf8");
const page = read("public/quran/index.html");
const app = read("public/quran/app.js");

// خيارا النطاق بين مربع البحث وزر «ابحث»، محددان افتراضيًا.
const atInput = page.indexOf('id="search-input"'),
  atQuran = page.indexOf('id="search-in-quran"'),
  atSunnah = page.indexOf('id="search-in-sunnah"'),
  atButton = page.indexOf('type="submit">ابحث');
assert.ok(atInput < atQuran && atQuran < atSunnah && atSunnah < atButton,
  "خيارا النطاق ليسا بين مربع البحث وزر البحث في صفحة القرآن");
assert.ok(page.includes("البحث في القرآن") && page.includes("البحث في السنة"), "تسميتا النطاق ناقصتان");
assert.ok(/id="search-in-quran" checked/.test(page) && /id="search-in-sunnah" checked/.test(page),
  "النطاقان غير محددين افتراضيًا");
assert.ok(app.includes("اختر البحث في القرآن أو السنة أو كليهما"), "رسالة إلغاء الاثنين ناقصة");

// لا يُحمَّل مصدر غير محدد.
assert.ok(/if\(inQuran\)quranMatches=await renderQuranSearch/.test(app), "القرآن يُبحث بلا شرط النطاق");
assert.ok(/if\(inSunnah\)\{\s*try\{perBook=await renderSunnahSearch/.test(app), "السنة تُبحث بلا شرط النطاق");

// نتائج السنة من فهرس الدواوين التسعة المضغوط عبر عامل يفرض بوابة
// السلامة، موثقة بالكتاب والرقم، دون تحميل ملفات الدواوين.
assert.ok(app.includes("../../fast-search.js"), "صفحة القرآن لا تحمل وحدة البحث السريع");
assert.ok(app.includes("searchSunnah"), "بحث السنة لا يمر بالعامل");
assert.ok(!app.includes("data/hadith/books"), "صفحة القرآن ما زالت تجلب ملفات الدواوين");
assert.ok(app.includes('book.name+" · حديث "+hit.id'), "توثيق الحديث بالكتاب والرقم ناقص");
assert.ok(!/حكم الحديث|درجة الحديث:/.test(app), "الصفحة تعرض درجة بلا مصدر");

// الصيغ بشرائحها والكلمات المشتركة تحتها، بحسب النطاق.
assert.ok(app.includes("الصيغ التي وردت بها"), "قسم الصيغ ناقص");
assert.ok(app.includes("forms-chips") && app.includes("form-chip"), "شرائح الصيغ ناقصة");
assert.ok(app.includes("ألفاظ مشتركة بين الآيات والأحاديث"), "قسم الكلمات المشتركة ناقص");
assert.ok(app.includes("ألفاظ متكررة في الآيات") && app.includes("ألفاظ متكررة في الأحاديث"),
  "الكلمات المتكررة عند تحديد مصدر واحد ناقصة");
assert.ok(app.indexOf("الصيغ التي وردت بها") < app.indexOf("ألفاظ مشتركة بين الآيات والأحاديث"),
  "الكلمات المشتركة ليست تحت الصيغ");

console.log("quran search scope ok: القرآن والسنة والصيغ والكلمات المشتركة في صفحة القرآن");
