// بوابة سلامة بيانات الدواوين التسعة لصفحة «السنن».
// مصدر واحد يستخدمه المتصفح (sunan.html) واختبار النشر
// (tests/sunan-data-integrity.test.mjs) حتى لا يتباعد الفحصان.
//
// تنبيه بنية الملفات: ستة دواوين مقسّمة بالبايت وسط السجل الواحد
// (split:"bytes")، فلا يصح تحليل كل جزء وحده؛ يجب وصل النصوص أولًا
// ثم التحليل. مسند أحمد مقسّم سجلات كاملة (split:"records")،
// فيُحلَّل كل ملف وحده. الخلط بين الطريقتين كان يخفي معظم النصوص.
(function (global) {
  "use strict";

  var BOOKS = [
    { id: "bukhari", name: "صحيح البخاري", count: 7008, split: "bytes",
      files: ["bukhari-01.csv", "bukhari-02.csv", "bukhari-03.csv", "bukhari-04.csv", "bukhari-05.csv", "bukhari-06.csv"] },
    { id: "muslim", name: "صحيح مسلم", count: 5362, split: "bytes",
      files: ["muslim-01.csv", "muslim-02.csv", "muslim-03.csv", "muslim-04.csv", "muslim-05.csv", "muslim-06.csv"] },
    { id: "abudawud", name: "سنن أبي داود", count: 4590, split: "bytes",
      files: ["abudawud-01.csv", "abudawud-02.csv", "abudawud-03.csv", "abudawud-04.csv"] },
    { id: "tirmidhi", name: "جامع الترمذي", count: 3891, split: "bytes",
      files: ["tirmidhi-01.csv", "tirmidhi-02.csv", "tirmidhi-03.csv", "tirmidhi-04.csv", "tirmidhi-05.csv"] },
    { id: "nasai", name: "سنن النسائي", count: 5662, split: "bytes",
      files: ["nasai-01.csv", "nasai-02.csv", "nasai-03.csv", "nasai-04.csv"] },
    { id: "ibnmajah", name: "سنن ابن ماجه", count: 4332, split: "bytes",
      files: ["ibnmajah-01.csv", "ibnmajah-02.csv", "ibnmajah-03.csv"] },
    { id: "malik", name: "موطأ مالك", count: 1594, split: "records",
      files: ["malik.csv"] },
    { id: "darimi", name: "سنن الدارمي", count: 3367, split: "records",
      files: ["darimi.csv"] },
    { id: "ahmad", name: "مسند الإمام أحمد", count: 26363, split: "records",
      files: ["ahmad-01.csv", "ahmad-02.csv", "ahmad-03.csv", "ahmad-04.csv", "ahmad-05.csv",
        "ahmad-06.csv", "ahmad-07.csv", "ahmad-08.csv", "ahmad-09.csv", "ahmad-10.csv",
        "ahmad-11.csv", "ahmad-12.csv", "ahmad-13.csv", "ahmad-14.csv", "ahmad-15.csv",
        "ahmad-16.csv", "ahmad-17.csv", "ahmad-18.csv", "ahmad-19.csv", "ahmad-20.csv",
        "ahmad-21.csv", "ahmad-22.csv", "ahmad-23.csv", "ahmad-24.csv", "ahmad-25.csv",
        "ahmad-26.csv", "ahmad-27.csv"],
      note: "نص رقمي مشكول من Open-Hadith-Data؛ لم تُثبت مطابقته لطبعة محققة بعينها." }
  ];

  // تحليل CSV صارم: يعيد الصفوف الخام كما هي، ويرمي عند علامة
  // اقتباس غير مغلقة بدل ابتلاع بقية الملف بصمت.
  function parseCSVRows(text) {
    var rows = [], row = [], value = "", quoted = false, i, c;
    var s = String(text == null ? "" : text);
    for (i = 0; i < s.length; i++) {
      c = s[i];
      if (c === '"') {
        if (quoted && s[i + 1] === '"') { value += '"'; i++; }
        else quoted = !quoted;
      } else if (c === "," && !quoted) {
        row.push(value); value = "";
      } else if ((c === "\n" || c === "\r") && !quoted) {
        if (c === "\r" && s[i + 1] === "\n") i++;
        row.push(value); value = "";
        if (row.some(function (x) { return x.trim(); })) rows.push(row);
        row = [];
      } else {
        value += c;
      }
    }
    if (quoted) throw new Error("علامة اقتباس غير مغلقة في ملف البيانات");
    if (value.length || row.length) {
      row.push(value);
      if (row.some(function (x) { return x.trim(); })) rows.push(row);
    }
    return rows;
  }

  // تجميع سجلات كتاب من نصوص ملفاته بحسب طريقة تقسيمه.
  function parseBookChunks(book, texts) {
    if (!Array.isArray(texts) || texts.length !== book.files.length) {
      throw new Error("عدد ملفات " + book.name + " لا يطابق الفهرس");
    }
    var raw;
    if (book.split === "bytes") {
      raw = parseCSVRows(texts.join(""));
    } else {
      raw = [];
      texts.forEach(function (t) { raw.push.apply(raw, parseCSVRows(t)); });
    }
    return raw.map(function (r) {
      return {
        fields: r.length,
        id: r.length ? String(r[0]).trim() : "",
        text: r.length > 1 ? r.slice(1).join(",") : ""
      };
    });
  }

  // فحص كتاب واحد: العدد، التسلسل 1..count بالترتيب، لا مكرر،
  // لا مفقود، لا زائد، لا فارغ، لا رقم غير صالح، وحقلان لكل سجل.
  // يعيد تقريرًا؛ ولا يرمي إلا عند بنية غير قابلة للفحص.
  function validateBook(book, records) {
    var errors = [];
    var seen = new Map();
    var duplicates = [], empty = [], invalid = [], wrongFields = [], outOfOrder = [];
    records.forEach(function (r, index) {
      if (r.fields !== 2) wrongFields.push(index + 1);
      if (!/^\d+$/.test(r.id)) { invalid.push(r.id.slice(0, 40)); return; }
      var n = Number(r.id);
      if (seen.has(n)) duplicates.push(n);
      seen.set(n, true);
      if (!String(r.text || "").trim()) empty.push(n);
      if (n !== index + 1 && outOfOrder.length < 10) outOfOrder.push({ at: index + 1, id: n });
    });
    var missing = [], extra = [];
    for (var i = 1; i <= book.count; i++) if (!seen.has(i)) missing.push(i);
    seen.forEach(function (_, n) { if (n < 1 || n > book.count) extra.push(n); });

    if (records.length !== book.count) {
      errors.push("عدد السجلات " + records.length + " والمتوقع " + book.count);
    }
    if (missing.length) errors.push("أرقام مفقودة: " + missing.length + " (أولها " + missing[0] + ")");
    if (duplicates.length) errors.push("أرقام مكررة: " + duplicates.length + " (أولها " + duplicates[0] + ")");
    if (extra.length) errors.push("أرقام خارج النطاق: " + extra.length + " (أولها " + extra[0] + ")");
    if (empty.length) errors.push("سجلات فارغة النص: " + empty.length + " (أولها " + empty[0] + ")");
    if (invalid.length) errors.push("أرقام غير صالحة: " + invalid.length);
    if (wrongFields.length) errors.push("سجلات ليست حقلين: " + wrongFields.length);
    if (outOfOrder.length) {
      errors.push("كسر في تسلسل الترقيم عند الموضع " + outOfOrder[0].at +
        " (وجد الرقم " + outOfOrder[0].id + ")");
    }
    return {
      id: book.id, name: book.name, expected: book.count, rows: records.length,
      missing: missing, duplicates: duplicates, extra: extra, empty: empty,
      invalid: invalid, wrongFields: wrongFields, outOfOrder: outOfOrder,
      errors: errors, ok: errors.length === 0
    };
  }

  // البوابة: ترمي برسالة عربية واضحة عند أول كتاب فاشل،
  // حتى لا يُعرض كتاب ناقص على أنه كامل.
  function assertBook(book, records) {
    var report = validateBook(book, records);
    if (!report.ok) {
      throw new Error("تعذر عرض " + book.name + ": فشل فحص سلامة البيانات (" +
        report.errors.join("؛ ") + "). لم يتم تعديل نصوص المصدر.");
    }
    return report;
  }

  var api = {
    BOOKS: BOOKS,
    TOTAL: BOOKS.reduce(function (sum, b) { return sum + b.count; }, 0),
    parseCSVRows: parseCSVRows,
    parseBookChunks: parseBookChunks,
    validateBook: validateBook,
    assertBook: assertBook
  };

  global.SunanIntegrity = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
