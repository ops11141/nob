// اختبار دائم ضد تسرّب رموز Buckwalter/الإنجليزية/[object Object]
// ومراجع الأرقام المجرّدة إلى واجهة «مِشكاة»، وضد اختلاف رقم الإصدار
// بين index.html واستيرادات الوحدات (كسر الذاكرة المؤقتة).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (rel) => readFileSync(new URL("../" + rel, import.meta.url), "utf8");
const indexHtml = read("public/quran/index.html");
const appJs = read("public/quran/app.js");
const toolsJs = read("public/quran/research-tools.js");

// 1) رقم إصدار واحد في كل الروابط والاستيرادات.
const versions = new Set();
for (const src of [indexHtml, appJs, toolsJs]) {
  for (const m of src.matchAll(/\?v=([0-9-]+)/g)) versions.add(m[1]);
}
assert.equal(versions.size, 1, "أرقام إصدار متعددة: " + [...versions].join(", "));
for (const mod of ["research-core", "research-stats", "research-notebook"]) {
  assert.match(toolsJs, new RegExp(`from "\\./${mod}\\.js\\?v=`), mod + " بلا رقم إصدار");
}
assert.match(appJs, /import\("\.\/research-core\.js\?v=/, "استيراد app الديناميكي بلا إصدار");
assert.match(appJs, /morph-index-hafs\.json\?v=/, "فهرس الصرف بلا إصدار");

// 2) لا نصوص واجهة عربية تحمل كلمات لاتينية (عناوين/قيم إنجليزية).
//    تُستثنى الروابط وأسماء الملفات الداخلية بلا نص عربي مرافق.
for (const [name, src] of [["index.html", indexHtml], ["app.js", appJs], ["research-tools.js", toolsJs]]) {
  for (const line of src.split("\n")) {
    for (const m of line.matchAll(/"([^"\n]*)"|'([^'\n]*)'/g)) {
      const text = (m[1] ?? m[2] ?? "").replace(/<[^>]*>/g, " ");
      if (/[؀-ۿ]/.test(text) && /[A-Za-z]{2,}/.test(text) && !text.includes("http")) {
        assert.fail(`${name}: نص واجهة فيه لاتيني: ${text.slice(0, 120)}`);
      }
    }
  }
}
// جدول العرض يجب أن يمرّ عبر safeText لا String() الخام.
assert.match(toolsJs, /el\("td","",safeText\(x\)\)/, "خلايا الجدول لا تستخدم safeText");
assert.doesNotMatch(toolsJs, /rootCodes\[0\]\+"/, "رمز جذر خام في تفسير الكلمات");
assert.doesNotMatch(toolsJs, /pair\.key\+"/, "مرجع رقمي خام في محاذاة الروايات");

// 3) مخرجات الدوال الشارحة للمستخدم على بيانات صرفية برموز Buckwalter.
const core = await import("../public/quran/research-core.js");
const stats = await import("../public/quran/research-stats.js");
const nb = await import("../public/quran/research-notebook.js");
const verses = [
  { ref: "2:255", surah: { number: 2, name_ar: "البقرة" }, number: 255, start: 0, words: ["الله", "لا", "إله", "إلا", "هو"], text: "الله لا إله إلا هو" },
  { ref: "7:175", surah: { number: 7, name_ar: "الأعراف" }, number: 175, start: 5, words: ["فانسلخ", "منها"], text: "فانسلخ منها" },
  { ref: "36:37", surah: { number: 36, name_ar: "يس" }, number: 37, start: 7, words: ["نسلخ", "منه", "النهار"], text: "نسلخ منه النهار" },
];
const morph = { rootIndex: { slx: [5, 7], Alh: [0] }, lemmaIndex: { "{ll~ah": [0], "{nsalaxa": [5] } };
const userTexts = [];
const search = core.searchVerses(verses, morph, "جذر:سلخ آية:البقرة:255");
userTexts.push(...search.warnings, ...search.hits.flatMap((h) => h.reasons));
const missing = core.searchVerses(verses, morph, "صيغة:زقزقة");
userTexts.push(...missing.warnings);
const morphParallel = verses.map((v) => v.words.map(() => ({})));
morphParallel[0][0] = { root: "Alh", lemma: "{ll~ah" };
morphParallel[1][0] = { root: "slx", lemma: "{nsalaxa" };
const related = stats.relatedVerses(verses, "2:255", { morph: morphParallel });
userTexts.push(...related.flatMap((r) => r.reasons));
const scan = stats.discoveryScan(verses, { morph: morphParallel });
userTexts.push(...scan.limitations);
const fp = stats.surahFingerprint(verses.slice(0, 1), verses, { morph: morphParallel });
userTexts.push(fp.method, ...fp.limitations);
const hyp = stats.hypothesisTest({ observed: 82, trials: 114, probability: 0.6, simulations: 200, seed: "t", testsConducted: 3 });
userTexts.push(...hyp.limitations);
userTexts.push(stats.abjadValue("الحمد لله", "mashriqi").note);
userTexts.push(...stats.cooccurrenceStats(verses, "الله", "الله").warnings);
userTexts.push(nb.exportNotebookMarkdown([
  { id: "1", title: "قيد", evidence: [{ ref: "7:175", text: "﴿فانسلخ منها﴾ (الأعراف 175)" }] },
]));
for (const text of userTexts) {
  assert.doesNotMatch(text, /[A-Za-z]|[$*{}<>|&~`#][A-Za-z]|[A-Za-z][$*{}<>|&~`#]/, "لاتيني/Buckwalter في نص للمستخدم: " + text);
  assert.doesNotMatch(text, /\[object Object\]|undefined|NaN/, "قيمة خام في نص للمستخدم: " + text);
}
assert.doesNotMatch(userTexts.join("\n"), /\d+:\d+/, "مرجع رقمي مجرّد في نص للمستخدم");

// 4) تشغيل أدوات الواجهة فعليًا على هيكل DOM مبسّط وبيانات فيها رموز صرفية.
class El {
  constructor(tag) {
    this.tag = tag; this.children = []; this.style = {}; this.dataset = {};
    this.classList = { add() {}, remove() {}, toggle() {} };
    this._text = ""; this.value = ""; this.checked = true; this.hidden = false;
    this.handlers = {};
  }
  set textContent(v) { this._text = String(v); this.children = []; }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(" "); }
  set innerHTML(v) { this._html = String(v); this.children = []; }
  get innerHTML() { return this._html || ""; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = [...nodes]; this._text = ""; }
  addEventListener(type, fn) { this.handlers[type] = fn; }
  setAttribute() {}
  scrollIntoView() {}
  querySelector(sel) {
    const find = (node) => node.children.find((c) => c.tag === sel) ||
      node.children.map(find).find(Boolean);
    return find(this) || new El(sel);
  }
}
const byId = new Map();
const getEl = (id) => { if (!byId.has(id)) byId.set(id, new El("div")); return byId.get(id); };
globalThis.document = {
  getElementById: getEl,
  createElement: (tag) => new El(tag),
  createTextNode: (text) => { const e = new El("#text"); e._text = String(text); return e; },
  querySelectorAll: () => [],
  querySelector: () => new El("div"),
};
globalThis.Option = class { constructor(text, value) { this.text = text; this.value = value; } };
globalThis.Event = class { constructor(type) { this.type = type; } };
globalThis.localStorage = {
  _m: new Map(),
  getItem(k) { return this._m.get(k) ?? null; },
  setItem(k, v) { this._m.set(k, String(v)); },
  removeItem(k) { this._m.delete(k); },
};
globalThis.location = { hash: "", href: "https://example.test/" };
globalThis.requestAnimationFrame = (fn) => fn();

const wordsPerVerse = ["بِسْمِ", "ٱللَّهِ", "ٱلرَّحْمَٰنِ", "ٱلرَّحِيمِ", "ٱلَّيْلِ", "وَٱلنَّهَارِ", "قُلْ", "أَعُوذُ", "بِرَبِّ", "ٱلنَّاسِ"];
const surahs = Array.from({ length: 114 }, (_, i) => ({
  number: i + 1, name_ar: "السورة", first_ayah: i, ayah_count: 1, revelation: "makki",
}));
const mushaf = {
  surahs,
  ayah_starts: surahs.map((_, i) => i * wordsPerVerse.length),
  words: surahs.flatMap(() => wordsPerVerse),
};
const fakeMorph = {
  rootIndex: { slx: [0, 10, 20], $rr: [7, 17, 1127, 1137], Ew$: [7, 17, 1127, 1137] },
  lemmaIndex: { "{ll~ah": [1, 11, 21], "Eu*o": [7, 17, 1127, 1137] },
};
globalThis.window = {
  MishkatData: {
    getMushaf: () => mushaf,
    getCurrentKey: () => "hafs",
    getMorphology: () => fakeMorph,
    loadMorphology: async () => fakeMorph,
    getEditions: () => ({ hafs: { name: "حفص عن عاصم" }, warsh: { name: "ورش عن نافع" } }),
    loadEdition: async () => mushaf,
  },
  addEventListener() {},
};

await import("../public/quran/research-tools.js");

async function runTool(tool, fields) {
  // زر الأداة في القائمة الجانبية يفتحها ويهيئ زر التنفيذ.
  const nav = getEl("research-nav");
  const buttons = [];
  const collect = (node) => { if (node.dataset.tool) buttons.push(node); node.children.forEach(collect); };
  collect(nav);
  const btn = buttons.find((b) => b.dataset.tool === tool);
  assert.ok(btn, "زر أداة مفقود: " + tool);
  btn.onclick();
  for (const [id, value] of Object.entries(fields)) getEl(id).value = value;
  await getEl("research-run").handlers.click();
  return getEl("research-output").textContent;
}

const cases = [
  ["smart", {}],
  ["meaning", { "wm-q": "سلخ", "wm-mode": "root", "wm-ai-url": "" }],
  ["root", { "rt-q": "سلخ", "rt-query": "" }],
  ["lemma", { "lm-q": "الله" }],
  ["trace", { "tr-q": "الليل", "tr-surah": "0", "tr-order": "revelation" }],
  ["frequency", { "fq-surah": "0" }],
  ["cooccur", { "co-q": "الليل", "co-surah": "0", "co-mode": "verse", "co-distance": "5", "co-limit": "all" }],
  ["phrase", { "ph-q": "", "ph-surah": "0", "ph-n": "3" }],
  ["related", { "re-q": "2:1", "re-surah": "0" }],
  ["compare", { "cp-one": "113", "cp-two": "114" }],
  ["letters", { "lt-surah": "0", "lt-compare": "2" }],
  ["abjad", { "ab-q": "الحمد لله", "ab-surah": "1", "ab-method": "mashriqi" }],
  ["muqattaat", {}],
  ["numeric", { "nq-hypothesis": "نسبة أعلى", "nq-observed": "82", "nq-trials": "114", "nq-p0": "0.6", "nq-tests": "3", "nq-alt": "two-sided" }],
  ["discover", { "ds-limit": "15" }],
  ["editions", { "ed-base": "hafs", "ed-other": "warsh", "ed-scope": "surah", "ed-surah": "2" }],
  ["interactive", { "ni-surah": "74" }],
  ["interactive2", { "ni2-surah": "74" }],
  ["saved", {}],
];
for (const [tool, fields] of cases) {
  const text = await runTool(tool, fields);
  assert.ok(text.trim().length > 0, tool + ": لا مخرجات");
  assert.doesNotMatch(text, /\[object Object\]|undefined|NaN/, tool + ": قيمة خام ظاهرة");
  assert.doesNotMatch(text, /\b(?:slx|root|lemma|G²|PMI|Jaccard|CSV|JSON|Markdown)\b/, tool + ": عنوان/رمز إنجليزي ظاهر");
  assert.doesNotMatch(text, /[$*{}<>|&~`#][A-Za-z]|[A-Za-z][$*{}<>|&~`#]/, tool + ": رمز Buckwalter ظاهر: " + text.slice(0, 200));
  if (tool === "interactive2") {
    assert.match(text, /نسخة تفاعلية مطورة/, "interactive2: العنوان مفقود");
    assert.match(text, /الأرقام ترى المراحل، ولا ترى السنوات/, "interactive2: الخلاصة مفقودة");
    assert.match(text, /ما السؤال؟/, "interactive2: الخطوة الأولى مفقودة");
    assert.match(text, /المختبر/, "interactive2: المختبر مفقود");
    assert.match(text, /مراحل الإيقاع/, "interactive2: مراحل الإيقاع مفقودة");
    assert.match(text, /سور الخلاف/, "interactive2: سور الخلاف مفقودة");
    assert.match(text, /داخل السورة/, "interactive2: شريط داخل السورة مفقود");
    assert.match(text, /الروايات السبع/, "interactive2: الروايات مفقودة");
    assert.match(text, /لمن يريد التفاصيل/, "interactive2: قسم التفاصيل مفقود");
    assert.doesNotMatch(text, /سبيرمان|الربيع الثالث|تضمين طيفي/, "interactive2: مصطلح إحصائي في الواجهة");
    assert.match(text, /أطول آية في سورة/, "interactive2: عنوان نص أطول آية فوق الشريط مفقود");
    assert.match(text, /﴿[^﴾]+﴾/, "interactive2: نص الآية فوق الشريط مفقود");
    assert.match(toolsJs, /const X=r=>1840-\(r-1\)\/113\*1680/, "interactive2: هامش رسم الخطين مفقود");
    assert.match(toolsJs, /clampX/, "interactive2: حصر تسميات الطرفين مفقود");
    assert.match(toolsJs, /ni2-surah-name/, "interactive2: أسماء السور بالطول تحت الخط السفلي مفقودة");
    assert.match(toolsJs, /rotate\(90 /, "interactive2: تدوير أسماء السور عموديًا مفقود");
    assert.doesNotMatch(toolsJs, /x="990"[^>]*ni2-axis-label/, "interactive2: تسمية محور عند الحافة تقص");
    assert.match(text, /السابق/, "interactive2: زر السابق في شريط التنقل مفقود");
    assert.match(text, /التالي/, "interactive2: زر التالي في شريط التنقل مفقود");
    assert.match(text, /: المشهور \d+، الأرقام \d+/, "interactive2: اسم السورة وموضعاها في شريط التنقل مفقود");
    assert.match(toolsJs, /ni2-nav-btn/, "interactive2: أزرار شريط التنقل مفقودة");
    assert.match(toolsJs, /stepNav\(-1\)/, "interactive2: تنقل السابق مفقود");
    assert.match(toolsJs, /stepNav\(1\)/, "interactive2: تنقل التالي مفقود");
    assert.match(toolsJs, /ArrowLeft/, "interactive2: سهم لوحة المفاتيح للتالي مفقود");
    assert.match(toolsJs, /ArrowRight/, "interactive2: سهم لوحة المفاتيح للسابق مفقود");
    assert.match(text, /أمشي بترتيب:/, "interactive2: مبدّل ترتيب التنقل مفقود");
    assert.match(text, /التنقل الآن بترتيب الأرقام، الدائرة التي تحت/, "interactive2: توضيح التنقل بترتيب الأرقام افتراضيًا مفقود");
    assert.match(toolsJs, /navMode="numbers"/, "interactive2: الافتراضي ليس ترتيب الأرقام");
    assert.match(toolsJs, /ranks\.indexOf\(cur\+dir\)/, "interactive2: خطوة التنقل لا تتبع ترتيب الأرقام بحسب القياس");
    assert.match(toolsJs, /navPos<=1/, "interactive2: تعطيل السابق عند أول الترتيب المختار مفقود");
    assert.match(toolsJs, /navPos>=114/, "interactive2: تعطيل التالي عند آخر الترتيب المختار مفقود");
  }
  if (tool === "interactive") {
    assert.match(text, /آية البيان المخترقة للإيقاع/, "interactive: عنوان آية البيان مفقود");
    assert.match(text, /الآية \d+ من سورة/, "interactive: رقم آية البيان مفقود");
    assert.match(text, /\d+\.\d مرة وسيط/, "interactive: نسبة الاختراق مفقودة");
    assert.match(text, /أشد خمس سور اختراقًا/, "interactive: قائمة أشد خمس سور مفقودة");
    for (const layerName of ["المجتمعات", "الجسور", "المسار بين سورتين", "المحتوى", "حركة النزول"]) {
      assert.match(text, new RegExp(layerName), "interactive: طبقة مفقودة: " + layerName);
    }
  }
}
console.log("ui leaks ok:", cases.length, "tools rendered, version", [...versions][0]);
