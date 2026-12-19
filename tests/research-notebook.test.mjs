// اختبارات وحدة دفتر البحث والمحاذاة — Node assert + node:test
// التشغيل: node --test tests/research-notebook.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  alignEditions,
  summarizeAlignment,
  wordDiff,
  verseKey,
  createNotebookEntry,
  validateEntry,
  exportNotebookJSON,
  importNotebookJSON,
  exportNotebookMarkdown,
  encodeShareState,
  decodeShareState,
  createMemoryAdapter,
  createLocalStorageAdapter,
  createNotebookStore,
  MAX_SHARE_LENGTH,
} from "../public/quran/research-notebook.js";

const v = (surah, number, text) => ({ surah: { number: surah, name_ar: `سورة ${surah}` }, number, text });

/* ---------------- alignEditions ---------------- */

test("alignEditions: محاذاة كاملة متطابقة", () => {
  const base = [v(1, 1, "بسم الله"), v(1, 2, "الحمد لله"), v(2, 1, "الم")];
  const other = [v(1, 1, "بسم الله"), v(1, 2, "الحمد لله"), v(2, 1, "الم")];
  const a = alignEditions(base, other);
  assert.equal(a.pairs.length, 3);
  assert.ok(a.pairs.every((p) => p.status === "matched" && p.textEqual));
  assert.deepEqual(a.missing, []);
  assert.deepEqual(a.extra, []);
  assert.equal(a.summary.matched, 3);
  assert.equal(a.summary.matchRatio, 1);
});

test("alignEditions: آيات مفقودة وزائدة واختلاف نص", () => {
  const base = [v(1, 1, "أ"), v(1, 2, "ب"), v(1, 3, "ج نص")];
  const other = [v(1, 1, "أ"), v(1, 3, "ج مختلف"), v(1, 4, "د")];
  const a = alignEditions(base, other);
  assert.deepEqual(a.missing.map((m) => m.key), ["1:2"]);
  assert.deepEqual(a.extra.map((m) => m.key), ["1:4"]);
  const pair13 = a.pairs.find((p) => p.key === "1:3");
  assert.equal(pair13.status, "matched");
  assert.equal(pair13.textEqual, false);
  assert.equal(a.summary.missingInOther, 1);
  assert.equal(a.summary.extraInOther, 1);
  assert.equal(a.summary.differentText, 1);
});

test("alignEditions: اختلاف تشكيل فقط يُرصد منفصلًا عن اختلاف النص", () => {
  const a = alignEditions([v(1, 1, "بِسْمِ ٱللَّهِ")], [v(1, 1, "بسم الله")]);
  assert.equal(a.pairs[0].textEqual, false);
  assert.equal(a.pairs[0].equalIgnoringDiacritics, true);
  assert.equal(a.summary.differentBeyondDiacritics, 0);
});

test("alignEditions: كشف اختلاف الترقيم (عدّ السورة + فجوة + نص مزاح)", () => {
  // الأساس يعدّ البسملة آية 1، والمقابلة تبدأ بعدها: النص نفسه تحت ترقيم مختلف.
  const base = [v(2, 1, "بسم الله الرحمن"), v(2, 2, "الم ذلك الكتاب"), v(2, 4, "هدى للمتقين")];
  const other = [v(2, 1, "الم ذلك الكتاب"), v(2, 2, "هدى للمتقين")];
  const a = alignEditions(base, other);
  assert.deepEqual(a.numbering.surahCountDifferences, [
    { surah: 2, baseCount: 3, otherCount: 2, delta: -1, baseMaxNumber: 4, otherMaxNumber: 2 },
  ]);
  assert.deepEqual(a.numbering.gaps.base, [{ surah: 2, missing: [3] }]);
  assert.deepEqual(a.numbering.gaps.other, []);
  // «الم ذلك الكتاب» في الأساس 2:2 وفي المقابلة 2:1، و«هدى للمتقين» 2:4 مقابل 2:2
  assert.deepEqual(a.numbering.shiftedTexts, [
    { baseKey: "2:2", otherKeys: ["2:1"] },
    { baseKey: "2:4", otherKeys: ["2:2"] },
  ]);
  assert.equal(a.summary.shiftedTexts, 2);
});

test("alignEditions: مفاتيح مكررة وترتيب مختلف وwithDiff", () => {
  const base = [v(1, 1, "أ ب"), v(1, 2, "ج"), v(1, 2, "ج مكررة")];
  const other = [v(1, 2, "ج"), v(1, 1, "أ س")];
  const a = alignEditions(base, other, { withDiff: true });
  assert.deepEqual(a.duplicates.base, ["1:2"]);
  assert.deepEqual(a.numbering.orderDifferences.sort(), ["1:1", "1:2"]);
  const pair11 = a.pairs.find((p) => p.key === "1:1");
  assert.deepEqual(pair11.diff.map((o) => o.type), ["equal", "replace"]);
  assert.deepEqual(summarizeAlignment(a), a.summary);
});

test("alignEditions/verseKey: مدخلات غير صالحة ترمي خطأ", () => {
  assert.equal(verseKey(v(36, 58, "سلام")), "36:58");
  assert.throws(() => alignEditions("x", []), TypeError);
  assert.throws(() => alignEditions([{ number: 1, text: "أ" }], []), TypeError);
  assert.throws(() => summarizeAlignment(null), TypeError);
});

/* ---------------- wordDiff ---------------- */

test("wordDiff: equal/replace/insert/delete مجمعة", () => {
  assert.deepEqual(wordDiff(["أ", "ب", "ج"], ["أ", "ب", "ج"]), [
    { type: "equal", a: ["أ", "ب", "ج"], b: ["أ", "ب", "ج"], aIndex: 0, bIndex: 0 },
  ]);
  const ops = wordDiff("قال رب اشرح لي صدري", "قال رب اشرح صدري ويسر");
  assert.deepEqual(ops.map((o) => o.type), ["equal", "delete", "equal", "insert"]);
  assert.deepEqual(ops[1].a, ["لي"]);
  assert.deepEqual(ops[3].b, ["ويسر"]);
  assert.equal(ops[3].aIndex, 5);
  assert.equal(ops[3].bIndex, 4);

  const rep = wordDiff(["نور", "على", "نور"], ["نور", "فوق", "نور"]);
  assert.deepEqual(rep.map((o) => o.type), ["equal", "replace", "equal"]);
  assert.deepEqual(rep[1], { type: "replace", a: ["على"], b: ["فوق"], aIndex: 1, bIndex: 1 });
});

test("wordDiff: LCS يجد أطول تتابع مشترك لا مطابقة جشعة", () => {
  const ops = wordDiff(["أ", "ب", "ج", "د"], ["ب", "أ", "ج", "د"]);
  const equalWords = ops.filter((o) => o.type === "equal").flatMap((o) => o.a);
  assert.equal(equalWords.length, 3); // أ،ج،د أو ب،ج،د
  // إعادة بناء الطرفين من العمليات
  assert.deepEqual(ops.flatMap((o) => o.a), ["أ", "ب", "ج", "د"]);
  assert.deepEqual(ops.flatMap((o) => o.b), ["ب", "أ", "ج", "د"]);
});

test("wordDiff: فارغ، ونص، وتطبيع عربي، وحد الحجم", () => {
  assert.deepEqual(wordDiff([], []), []);
  assert.deepEqual(wordDiff([], ["أ"]).map((o) => o.type), ["insert"]);
  assert.deepEqual(wordDiff(["أ"], []).map((o) => o.type), ["delete"]);
  const ops = wordDiff(["بِسْمِ", "ٱللَّهِ"], ["بسم", "الله"], { normalizeArabic: true });
  assert.deepEqual(ops.map((o) => o.type), ["equal"]);
  assert.deepEqual(ops[0].a, ["بِسْمِ", "ٱللَّهِ"]); // المخرجات بالنص الأصلي
  assert.throws(() => wordDiff(new Array(3000).fill("أ"), new Array(3000).fill("ب")), RangeError);
  assert.throws(() => wordDiff(42, []), TypeError);
});

/* ---------------- دفتر البحث ---------------- */

test("createNotebookEntry: معرف وتاريخ وتنقية الحقول", () => {
  const entry = createNotebookEntry(
    { title: "  سلخ  ", hypothesis: "فصل تام", evidence: "الأعراف 175", tool: "تفسير الكلمات", query: "سلخ", unknownField: "يُهمل" },
    { id: "test-1", now: new Date("2026-12-19T00:00:00Z") },
  );
  assert.equal(entry.id, "test-1");
  assert.equal(entry.title, "سلخ");
  assert.deepEqual(entry.evidence, ["الأعراف 175"]);
  assert.equal(entry.createdAt, "2026-12-19T00:00:00.000Z");
  assert.equal(entry.updatedAt, entry.createdAt);
  assert.equal("unknownField" in entry, false); // قائمة بيضاء للحقول
  assert.throws(() => createNotebookEntry({ title: "x", apiKey: "سرّي" }), TypeError); // الأسرار مرفوضة صراحة
  const auto = createNotebookEntry({ title: "بدون معرف" });
  assert.ok(auto.id.length > 0);
  assert.ok(!Number.isNaN(Date.parse(auto.createdAt)));
});

test("validateEntry: أخطاء واضحة ورفض الأسرار", () => {
  assert.equal(validateEntry({ title: "عنوان" }).valid, true);
  const bad = validateEntry({ title: " ", hypothesis: 5, evidence: [42], password: "x" });
  assert.equal(bad.valid, false);
  const fields = bad.errors.map((e) => e.field);
  assert.ok(fields.includes("title") && fields.includes("hypothesis"));
  assert.ok(fields.includes("evidence[0]") && fields.includes("password"));
  assert.throws(() => createNotebookEntry({}), (e) => Array.isArray(e.errors));
  assert.throws(() => createNotebookEntry({ title: "س".repeat(301) }), TypeError);
});

test("export/import JSON: دورة كاملة تحفظ العربية والمعرف والتاريخ", () => {
  const entry = createNotebookEntry(
    { title: "أسف", hypothesis: "حزن على ضياع الهداية", evidence: [{ ref: "يوسف 84", text: "يا أسفى على يوسف" }], result: "ليست اعتذارًا" },
    { id: "nb-1", now: new Date("2026-12-19T01:00:00Z") },
  );
  const json = exportNotebookJSON([entry]);
  const parsed = JSON.parse(json);
  assert.equal(parsed.format, "mishkat-research-notebook");
  const back = importNotebookJSON(json);
  assert.deepEqual(back, [entry]);
  // مصفوفة مباشرة مقبولة أيضًا
  assert.equal(importNotebookJSON(JSON.stringify([{ title: "مباشر" }]))[0].title, "مباشر");
  assert.throws(() => importNotebookJSON("{ليس json"), SyntaxError);
  assert.throws(() => importNotebookJSON(JSON.stringify({ format: "آخر", entries: [] })), TypeError);
  assert.throws(() => importNotebookJSON(JSON.stringify([{ hypothesis: "بلا عنوان" }])), TypeError);
  assert.throws(() => exportNotebookJSON([{ title: "x", token: "سر" }]), TypeError);
});

test("exportNotebookMarkdown: أقسام عربية وأدلة، وفارغ", () => {
  const entry = createNotebookEntry(
    { title: "سلخ", hypothesis: "فصل لا رجعة فيه", evidence: [{ ref: "الأعراف 175", text: "فانسلخ منها" }, "يس 37"], notes: "ملاحظة", result: "استنتاج", tool: "تفسير الكلمات", query: "سلخ" },
    { id: "nb-2", now: new Date("2026-12-19T02:00:00Z") },
  );
  const md = exportNotebookMarkdown([entry]);
  assert.match(md, /^# دفتر البحث — مِشكاة/);
  assert.match(md, /## سلخ/);
  assert.match(md, /### الفرضية\n\nفصل لا رجعة فيه/);
  assert.match(md, /- \*\*الأعراف 175\*\*: فانسلخ منها/);
  assert.match(md, /- يس 37/);
  assert.match(md, /### النتيجة\n\nاستنتاج/);
  assert.match(exportNotebookMarkdown([]), /لا توجد مدخلات/);
});

/* ---------------- حالة المشاركة ---------------- */

test("encode/decodeShareState: يونيكود عربي ورموز، base64url آمن للرابط", () => {
  const state = { tool: "تفسير الكلمات", query: "سلخ 🌙", surah: 7, ayah: 175, nested: { list: ["أ", "ب"] } };
  const encoded = encodeShareState(state);
  assert.match(encoded, /^[A-Za-z0-9_-]+$/); // بلا + / = 
  assert.deepEqual(decodeShareState(encoded), state);
  assert.throws(() => decodeShareState("ليس!base64"), SyntaxError);
  assert.throws(() => decodeShareState(""), TypeError);
});

test("encode/decodeShareState: حد الحجم ورفض الأسرار", () => {
  const big = { notes: "س".repeat(MAX_SHARE_LENGTH) };
  assert.throws(() => encodeShareState(big), RangeError);
  assert.throws(() => decodeShareState("A".repeat(MAX_SHARE_LENGTH + 1)), RangeError);
  assert.throws(() => encodeShareState({ api_key: "سر" }), TypeError);
  assert.throws(() => encodeShareState({ nested: { password: "سر" } }), TypeError);
  assert.throws(() => encodeShareState({ q: "نور" }, { maxLength: 10 }), RangeError);
  const small = encodeShareState({ q: "نور" }, { maxLength: 20 });
  assert.ok(small.length <= 20);
  assert.deepEqual(decodeShareState(small, { maxLength: 20 }), { q: "نور" });
});

/* ---------------- التخزين عبر adapter ---------------- */

test("createNotebookStore: إضافة وتحديث وحذف وتصدير/استيراد عبر ذاكرة", () => {
  const store = createNotebookStore(createMemoryAdapter());
  assert.deepEqual(store.list(), []);
  const e1 = store.add({ title: "أول", tool: "بحث" });
  const e2 = store.add({ title: "ثانٍ" });
  assert.equal(store.list().length, 2);
  const updated = store.update(e1.id, { result: "نتيجة" });
  assert.equal(updated.result, "نتيجة");
  assert.equal(store.list().find((e) => e.id === e1.id).result, "نتيجة");
  assert.throws(() => store.update("غير-موجود", {}), RangeError);
  assert.equal(store.remove(e2.id), true);
  assert.equal(store.remove(e2.id), false);
  assert.match(store.exportMarkdown(), /## أول/);

  const other = createNotebookStore(createMemoryAdapter());
  other.importJSON(store.exportJSON());
  assert.equal(other.list().length, 1);
  other.importJSON(exportNotebookJSON([createNotebookEntry({ title: "مدمج" }, { id: "m-1" })]), { mode: "merge" });
  assert.equal(other.list().length, 2);
  other.clear();
  assert.deepEqual(other.list(), []);
});

test("createLocalStorageAdapter: يرفض بيئة بلا localStorage ويقبل بديلًا محقونًا", () => {
  assert.throws(() => createLocalStorageAdapter(undefined), TypeError);
  const fake = createMemoryAdapter();
  const store = createNotebookStore(createLocalStorageAdapter(fake));
  store.add({ title: "محفوظ" });
  assert.equal(store.list()[0].title, "محفوظ");
  assert.throws(() => createNotebookStore(null), TypeError);
});
