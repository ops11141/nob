// research-notebook.js — وحدة مستقلة لمشروع «مِشكاة»
// محاذاة طبعات/روايات آيةً بآية + فروق كلمات (LCS) + دفتر بحث قابل للتصدير والمشاركة.
//
// ES module خالص: لا DOM عند الاستيراد ولا عند الاستدعاء افتراضيًا.
// التخزين اختياري عبر adapter متوافق مع localStorage ({getItem,setItem,removeItem}).
// لا تُخزَّن أسرار: تُصفّى الحقول بقائمة بيضاء، وتُرفض مفاتيح تشبه
// password/secret/token/apiKey/authorization في المدخلات وحالة المشاركة.

export const NOTEBOOK_FORMAT = "mishkat-research-notebook";
export const NOTEBOOK_VERSION = 1;
export const MAX_SHARE_LENGTH = 8000; // حد طول سلسلة base64url لحالة المشاركة
export const MAX_IMPORT_LENGTH = 2_000_000; // حد طول نص JSON المستورَد

const SECRET_KEY_RE = /(pass(word|phrase)?|secret|token|api[-_]?key|authorization|credential|private[-_]?key)/i;
const ENTRY_FIELDS = ["title", "hypothesis", "evidence", "notes", "result", "tool", "query"];
const FIELD_LIMITS = { title: 300, hypothesis: 20000, notes: 20000, result: 20000, tool: 200, query: 2000 };
const MAX_EVIDENCE_ITEMS = 200;
const MAX_EVIDENCE_ITEM_LENGTH = 5000;

/* ------------------------------------------------------------------ */
/* أدوات نصية                                                          */
/* ------------------------------------------------------------------ */

/** إزالة التشكيل والتطويل وعلامات الضبط للمقارنة بين الروايات. */
export function normalizeArabicWord(word) {
  return String(word ?? "")
    .replace(/[ً-ٰٟۖ-ۭـ]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .trim();
}

function normalizeText(text) {
  return String(text ?? "").replace(/\s+/g, " ").trim();
}

function stripDiacriticsText(text) {
  return normalizeText(String(text ?? "").split(/\s+/).map(normalizeArabicWord).join(" "));
}

function wordToString(word) {
  if (typeof word === "string") return word;
  if (word && typeof word === "object") { const t = word.text ?? word.word ?? word.form; return typeof t === "string" ? t : ""; }
  return String(word ?? "");
}

function toWords(input, name) {
  if (typeof input === "string") return input.split(/\s+/).filter(Boolean);
  if (Array.isArray(input)) return input.map(wordToString);
  throw new TypeError(`${name} يجب أن يكون مصفوفة كلمات أو نصًا`);
}

/* ------------------------------------------------------------------ */
/* محاذاة الطبعات                                                      */
/* ------------------------------------------------------------------ */

/**
 * مفتاح الآية من surah.number + number.
 * يقبل أيضًا الشكل المسطّح {surahNumber, number} احتياطًا.
 */
export function verseKey(verse) {
  const surah = verse?.surah?.number ?? verse?.surahNumber;
  const number = verse?.number ?? verse?.numberInSurah ?? verse?.ayah;
  if (!Number.isInteger(surah) || surah < 1 || !Number.isInteger(number) || number < 1) {
    throw new TypeError("الآية تحتاج رقم سورة ورقم آية صحيحين موجبين");
  }
  return `${surah}:${number}`;
}

function verseWords(verse) {
  if (Array.isArray(verse?.words) && verse.words.length) return verse.words.map(wordToString);
  return toWords(verse?.text ?? "", "text");
}

function indexEdition(verses, name) {
  if (!Array.isArray(verses)) throw new TypeError(`${name} يجب أن تكون مصفوفة آيات`);
  const byKey = new Map();
  const duplicates = [];
  verses.forEach((verse, i) => {
    let key;
    try {
      key = verseKey(verse);
    } catch {
      throw new TypeError("آية بلا رقم سورة أو رقم آية صالحين");
    }
    if (byKey.has(key)) duplicates.push(key);
    else byKey.set(key, verse);
  });
  return { byKey, duplicates };
}

function surahStats(byKey) {
  const stats = new Map(); // surah -> {count, max, numbers:Set}
  for (const key of byKey.keys()) {
    const [surah, number] = key.split(":").map(Number);
    if (!stats.has(surah)) stats.set(surah, { count: 0, max: 0, numbers: new Set() });
    const s = stats.get(surah);
    s.count += 1;
    s.max = Math.max(s.max, number);
    s.numbers.add(number);
  }
  return stats;
}

function numberingGaps(stats) {
  const gaps = [];
  for (const [surah, s] of [...stats.entries()].sort((a, b) => a[0] - b[0])) {
    const missing = [];
    for (let n = 1; n <= s.max; n += 1) if (!s.numbers.has(n)) missing.push(n);
    if (missing.length) gaps.push({ surah, missing });
  }
  return gaps;
}

/**
 * محاذاة طبعتين آيةً بآية اعتمادًا على surah.number + number.
 *
 * @param {Array} baseVerses آيات الطبعة الأساس {surah:{number}, number, text, words?}
 * @param {Array} otherVerses آيات الطبعة المقابلة بالشكل نفسه
 * @param {{withDiff?: boolean}} [options] withDiff: إرفاق wordDiff لكل آية مختلفة النص
 * @returns {{
 *   pairs: Array<{key,surah,number,status:'matched'|'missing-in-other'|'extra-in-other',
 *     base:object|null, other:object|null, textEqual:boolean|null,
 *     equalIgnoringDiacritics:boolean|null, wordCounts:{base:number|null,other:number|null},
 *     diff?:Array}>,
 *   missing: Array<{key,surah,number,verse}>,   // في الأساس وغير موجودة في المقابلة
 *   extra:   Array<{key,surah,number,verse}>,   // في المقابلة وغير موجودة في الأساس
 *   duplicates: {base:string[], other:string[]},
 *   numbering: {
 *     surahCountDifferences: Array<{surah,baseCount,otherCount,delta,baseMaxNumber,otherMaxNumber}>,
 *     gaps: {base:Array<{surah,missing:number[]}>, other:Array<{surah,missing:number[]}>},
 *     shiftedTexts: Array<{baseKey:string, otherKeys:string[]}>, // نص مطابق تحت ترقيم مختلف
 *     orderDifferences: string[]                                  // مفاتيح مشتركة بترتيب مختلف
 *   },
 *   baseTotal:number, otherTotal:number, summary:object
 * }}
 */
export function alignEditions(baseVerses, otherVerses, options = {}) {
  const base = indexEdition(baseVerses, "baseVerses");
  const other = indexEdition(otherVerses, "otherVerses");
  const pairs = [];
  const missing = [];
  const extra = [];

  for (const [key, verse] of base.byKey) {
    const [surah, number] = key.split(":").map(Number);
    const counterpart = other.byKey.get(key);
    if (!counterpart) {
      missing.push({ key, surah, number, verse });
      pairs.push({
        key, surah, number, status: "missing-in-other", base: verse, other: null,
        textEqual: null, equalIgnoringDiacritics: null,
        wordCounts: { base: verseWords(verse).length, other: null },
      });
      continue;
    }
    const baseText = normalizeText(verse.text ?? verseWords(verse).join(" "));
    const otherText = normalizeText(counterpart.text ?? verseWords(counterpart).join(" "));
    const pair = {
      key, surah, number, status: "matched", base: verse, other: counterpart,
      textEqual: baseText === otherText,
      equalIgnoringDiacritics: stripDiacriticsText(baseText) === stripDiacriticsText(otherText),
      wordCounts: { base: verseWords(verse).length, other: verseWords(counterpart).length },
    };
    if (options.withDiff && !pair.textEqual) {
      pair.diff = wordDiff(verseWords(verse), verseWords(counterpart));
    }
    pairs.push(pair);
  }

  for (const [key, verse] of other.byKey) {
    if (base.byKey.has(key)) continue;
    const [surah, number] = key.split(":").map(Number);
    extra.push({ key, surah, number, verse });
    pairs.push({
      key, surah, number, status: "extra-in-other", base: null, other: verse,
      textEqual: null, equalIgnoringDiacritics: null,
      wordCounts: { base: null, other: verseWords(verse).length },
    });
  }

  // اختلافات الترقيم: عدّ آيات كل سورة، فجوات الترقيم، نصوص مزاحة الترقيم، ترتيب مختلف.
  const baseStats = surahStats(base.byKey);
  const otherStats = surahStats(other.byKey);
  const surahCountDifferences = [];
  for (const surah of [...new Set([...baseStats.keys(), ...otherStats.keys()])].sort((a, b) => a - b)) {
    const b = baseStats.get(surah) ?? { count: 0, max: 0 };
    const o = otherStats.get(surah) ?? { count: 0, max: 0 };
    if (b.count !== o.count || b.max !== o.max) {
      surahCountDifferences.push({
        surah, baseCount: b.count, otherCount: o.count, delta: o.count - b.count,
        baseMaxNumber: b.max, otherMaxNumber: o.max,
      });
    }
  }

  const otherTextToKeys = new Map();
  for (const [key, verse] of other.byKey) {
    const t = stripDiacriticsText(verse.text ?? verseWords(verse).join(" "));
    if (!t) continue;
    if (!otherTextToKeys.has(t)) otherTextToKeys.set(t, []);
    otherTextToKeys.get(t).push(key);
  }
  const shiftedTexts = [];
  for (const pair of pairs) {
    if (pair.status === "extra-in-other") continue;
    if (pair.status === "matched" && pair.equalIgnoringDiacritics) continue;
    const t = stripDiacriticsText(pair.base.text ?? verseWords(pair.base).join(" "));
    const otherKeys = (otherTextToKeys.get(t) ?? []).filter((k) => k !== pair.key);
    if (t && otherKeys.length) shiftedTexts.push({ baseKey: pair.key, otherKeys });
  }

  const commonInBaseOrder = [...base.byKey.keys()].filter((k) => other.byKey.has(k));
  const commonInOtherOrder = [...other.byKey.keys()].filter((k) => base.byKey.has(k));
  const orderDifferences = [];
  commonInBaseOrder.forEach((key, i) => {
    if (commonInOtherOrder[i] !== key) orderDifferences.push(key);
  });

  const alignment = {
    pairs,
    missing,
    extra,
    duplicates: { base: base.duplicates, other: other.duplicates },
    numbering: {
      surahCountDifferences,
      gaps: { base: numberingGaps(baseStats), other: numberingGaps(otherStats) },
      shiftedTexts,
      orderDifferences,
    },
    baseTotal: baseVerses.length,
    otherTotal: otherVerses.length,
  };
  alignment.summary = summarizeAlignment(alignment);
  return alignment;
}

/** ملخص عددي لنتيجة alignEditions. */
export function summarizeAlignment(alignment) {
  if (!alignment || !Array.isArray(alignment.pairs)) {
    throw new TypeError("تلخيص المحاذاة يحتاج نتيجة محاذاة صالحة");
  }
  const matched = alignment.pairs.filter((p) => p.status === "matched");
  const identicalText = matched.filter((p) => p.textEqual).length;
  const identicalIgnoringDiacritics = matched.filter((p) => p.equalIgnoringDiacritics).length;
  return {
    baseTotal: alignment.baseTotal ?? matched.length + (alignment.missing?.length ?? 0),
    otherTotal: alignment.otherTotal ?? matched.length + (alignment.extra?.length ?? 0),
    matched: matched.length,
    missingInOther: alignment.missing?.length ?? 0,
    extraInOther: alignment.extra?.length ?? 0,
    identicalText,
    differentText: matched.length - identicalText,
    identicalIgnoringDiacritics,
    differentBeyondDiacritics: matched.length - identicalIgnoringDiacritics,
    duplicateKeys: {
      base: alignment.duplicates?.base?.length ?? 0,
      other: alignment.duplicates?.other?.length ?? 0,
    },
    surahsWithCountDifferences: alignment.numbering?.surahCountDifferences?.length ?? 0,
    numberingGaps: {
      base: alignment.numbering?.gaps?.base?.length ?? 0,
      other: alignment.numbering?.gaps?.other?.length ?? 0,
    },
    shiftedTexts: alignment.numbering?.shiftedTexts?.length ?? 0,
    orderDifferences: alignment.numbering?.orderDifferences?.length ?? 0,
    matchRatio: matched.length ? identicalIgnoringDiacritics / matched.length : 0,
  };
}

/* ------------------------------------------------------------------ */
/* فروق الكلمات بخوارزمية LCS                                          */
/* ------------------------------------------------------------------ */

/**
 * فرق كلمات بين نصين/مصفوفتي كلمات بخوارزمية أطول تتابع مشترك (LCS).
 * العمليات مجمّعة: equal / replace / insert / delete، وكل عملية تحمل
 * a (كلمات الأساس) و b (كلمات المقابل) وموضع بدايتها aIndex/bIndex.
 *
 * @param {string[]|string} aWords
 * @param {string[]|string} bWords
 * @param {{normalizeArabic?:boolean, equals?:(a:string,b:string)=>boolean, maxCells?:number}} [options]
 *   normalizeArabic: المقارنة بعد إزالة التشكيل (المخرجات تبقى بالنص الأصلي).
 */
export function wordDiff(aWords, bWords, options = {}) {
  const a = toWords(aWords, "aWords");
  const b = toWords(bWords, "bWords");
  const equals = options.equals
    ?? (options.normalizeArabic
      ? (x, y) => normalizeArabicWord(x) === normalizeArabicWord(y)
      : (x, y) => x === y);
  const maxCells = options.maxCells ?? 4_000_000;
  if ((a.length + 1) * (b.length + 1) > maxCells) {
    throw new RangeError(`فروق الكلمات: الحجم (${a.length}×${b.length}) يتجاوز الحد المسموح ${maxCells}`);
  }

  const dp = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      dp[i][j] = equals(a[i], b[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const raw = []; // {type:'equal'|'delete'|'insert', a?, b?}
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (equals(a[i], b[j])) { raw.push({ type: "equal", a: a[i], b: b[j] }); i += 1; j += 1; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { raw.push({ type: "delete", a: a[i] }); i += 1; }
    else { raw.push({ type: "insert", b: b[j] }); j += 1; }
  }
  while (i < a.length) { raw.push({ type: "delete", a: a[i] }); i += 1; }
  while (j < b.length) { raw.push({ type: "insert", b: b[j] }); j += 1; }

  // تجميع: equal متتالية عملية واحدة، و delete+insert متجاورة تصبح replace.
  const ops = [];
  let aIndex = 0;
  let bIndex = 0;
  let k = 0;
  while (k < raw.length) {
    if (raw[k].type === "equal") {
      const op = { type: "equal", a: [], b: [], aIndex, bIndex };
      while (k < raw.length && raw[k].type === "equal") {
        op.a.push(raw[k].a); op.b.push(raw[k].b); aIndex += 1; bIndex += 1; k += 1;
      }
      ops.push(op);
    } else {
      const op = { type: null, a: [], b: [], aIndex, bIndex };
      while (k < raw.length && raw[k].type !== "equal") {
        if (raw[k].type === "delete") { op.a.push(raw[k].a); aIndex += 1; }
        else { op.b.push(raw[k].b); bIndex += 1; }
        k += 1;
      }
      op.type = op.a.length && op.b.length ? "replace" : op.a.length ? "delete" : "insert";
      ops.push(op);
    }
  }
  return ops;
}

/* ------------------------------------------------------------------ */
/* دفتر البحث                                                          */
/* ------------------------------------------------------------------ */

function findSecretKeys(value, path = "", depth = 0, found = []) {
  if (!value || typeof value !== "object" || depth > 6) return found;
  for (const [key, v] of Object.entries(value)) {
    const p = path ? `${path}.${key}` : key;
    if (SECRET_KEY_RE.test(key)) found.push(p);
    else findSecretKeys(v, p, depth + 1, found);
  }
  return found;
}

function normalizeEvidence(evidence) {
  if (evidence == null || evidence === "") return [];
  const items = Array.isArray(evidence) ? evidence : [evidence];
  return items.map((item) => {
    if (typeof item === "string") return item.trim();
    if (item && typeof item === "object") {
      const clean = {};
      // الحقول النصية فقط؛ كائن في ref/text/note لا يتحول إلى [object Object].
      if (typeof item.ref === "string") clean.ref = item.ref.trim();
      if (typeof item.text === "string") clean.text = item.text.trim();
      if (typeof item.note === "string") clean.note = item.note.trim();
      return clean;
    }
    return "";
  }).filter((item) => (typeof item === "string" ? item : Object.keys(item).length));
}

/**
 * التحقق من مدخل دفتر بحث.
 * @returns {{valid:boolean, errors:Array<{field:string, message:string}>}}
 */
export function validateEntry(entry) {
  const errors = [];
  const fail = (field, message) => errors.push({ field, message });
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
    return { valid: false, errors: [{ field: "entry", message: "القيد يجب أن يكون كائنًا" }] };
  }
  for (const key of findSecretKeys(entry)) {
    fail(key, "ممنوع تخزين أسرار (مفاتيح/كلمات مرور/رموز) في دفتر البحث");
  }
  if (typeof entry.title !== "string" || !entry.title.trim()) {
    fail("title", "العنوان مطلوب");
  }
  const FIELD_LABELS = { title: "العنوان", hypothesis: "الفرضية", notes: "الملاحظات", result: "النتيجة", tool: "الأداة", query: "الاستعلام" };
  for (const field of ["title", "hypothesis", "notes", "result", "tool", "query"]) {
    const v = entry[field];
    if (v == null) continue;
    if (typeof v !== "string") fail(field, `${FIELD_LABELS[field]} يجب أن يكون نصًا`);
    else if (v.length > FIELD_LIMITS[field]) fail(field, `${FIELD_LABELS[field]} يتجاوز ${FIELD_LIMITS[field]} حرفًا`);
  }
  if (entry.evidence != null) {
    const items = Array.isArray(entry.evidence) ? entry.evidence : [entry.evidence];
    if (items.length > MAX_EVIDENCE_ITEMS) fail("evidence", `الشواهد تتجاوز ${MAX_EVIDENCE_ITEMS} عنصرًا`);
    items.forEach((item, idx) => {
      const ok = typeof item === "string"
        || (item && typeof item === "object" && !Array.isArray(item)
          && ["ref", "text", "note"].some((f) => typeof item[f] === "string"));
      if (!ok) fail(`evidence[${idx}]`, "عنصر الشاهد يجب أن يكون نصًا أو يحمل نص آية وملاحظة");
      else if (JSON.stringify(item).length > MAX_EVIDENCE_ITEM_LENGTH) {
        fail(`evidence[${idx}]`, `عنصر الشاهد يتجاوز ${MAX_EVIDENCE_ITEM_LENGTH} حرفًا`);
      }
    });
  }
  if (entry.id != null && (typeof entry.id !== "string" || !entry.id.trim() || entry.id.length > 128)) {
    fail("id", "معرّف القيد يجب أن يكون نصًا غير فارغ");
  }
  for (const field of ["createdAt", "updatedAt"]) {
    if (entry[field] != null && Number.isNaN(Date.parse(entry[field]))) {
      fail(field, "التاريخ يجب أن يكون صالحًا");
    }
  }
  return { valid: errors.length === 0, errors };
}

function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `nb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeEntry(entry, { now = new Date(), id } = {}) {
  const clean = {};
  for (const field of ENTRY_FIELDS) {
    if (field === "evidence") clean.evidence = normalizeEvidence(entry.evidence);
    else clean[field] = typeof entry[field] === "string" ? entry[field].trim() : "";
  }
  const createdAt = entry.createdAt && !Number.isNaN(Date.parse(entry.createdAt))
    ? new Date(entry.createdAt).toISOString()
    : now.toISOString();
  return {
    id: id ?? (typeof entry.id === "string" && entry.id.trim() ? entry.id : newId()),
    ...clean,
    createdAt,
    updatedAt: entry.updatedAt && !Number.isNaN(Date.parse(entry.updatedAt))
      ? new Date(entry.updatedAt).toISOString()
      : createdAt,
    version: NOTEBOOK_VERSION,
  };
}

/**
 * إنشاء مدخل دفتر بحث بمعرف وتاريخ. الحقول غير المعروفة تُهمل (قائمة بيضاء).
 * @param {{title:string, hypothesis?:string, evidence?:Array|string, notes?:string,
 *          result?:string, tool?:string, query?:string}} input
 * @param {{now?:Date, id?:string}} [options] للاختبار/الحتمية
 */
export function createNotebookEntry(input, options = {}) {
  const { valid, errors } = validateEntry(input ?? {});
  if (!valid) {
    const err = new TypeError(`قيد دفتر بحث غير صالح: ${errors.map((e) => e.message).join("؛ ")}`);
    err.errors = errors;
    throw err;
  }
  return sanitizeEntry(input, { now: options.now ?? new Date(), id: options.id });
}

function checkedEntries(entries, caller) {
  if (!Array.isArray(entries)) throw new TypeError("قيود الدفتر يجب أن تكون مصفوفة");
  return entries.map((entry, i) => {
    const { valid, errors } = validateEntry(entry);
    if (!valid) {
      throw new TypeError(`القيد ${i + 1} غير صالح: ${errors.map((e) => e.message).join("؛ ")}`);
    }
    return sanitizeEntry(entry);
  });
}

/** تصدير الدفتر JSON مُغلَّفًا ببيانات الصيغة. */
export function exportNotebookJSON(entries, options = {}) {
  const clean = checkedEntries(entries, "تصدير الدفتر");
  return JSON.stringify({
    format: NOTEBOOK_FORMAT,
    version: NOTEBOOK_VERSION,
    exportedAt: (options.now ?? new Date()).toISOString(),
    entries: clean,
  }, null, 2);
}

/**
 * استيراد دفتر من JSON (الصيغة المُغلَّفة أو مصفوفة مدخلات مباشرة).
 * @returns {Array} مدخلات مُنقّاة ومُتحقق منها، مع الحفاظ على id/createdAt إن وُجدا
 */
export function importNotebookJSON(text) {
  if (typeof text !== "string") throw new TypeError("استيراد الدفتر: النص مطلوب");
  if (text.length > MAX_IMPORT_LENGTH) {
    throw new RangeError(`استيراد الدفتر: النص يتجاوز حد ${MAX_IMPORT_LENGTH} حرفًا`);
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new SyntaxError("استيراد الدفتر: ملف البيانات غير صالح");
  }
  const list = Array.isArray(parsed) ? parsed : parsed?.entries;
  if (!Array.isArray(list)) {
    throw new TypeError("استيراد الدفتر: لا توجد قيود في الملف");
  }
  if (!Array.isArray(parsed) && parsed.format != null && parsed.format !== NOTEBOOK_FORMAT) {
    throw new TypeError("استيراد الدفتر: صيغة الملف غير مدعومة");
  }
  return checkedEntries(list, "استيراد الدفتر");
}

/** تصدير الدفتر Markdown عربيًا قابلًا للقراءة والمشاركة. */
export function exportNotebookMarkdown(entries) {
  const clean = checkedEntries(entries, "تصدير الدفتر");
  const lines = ["# دفتر البحث — مِشكاة", ""];
  if (!clean.length) {
    lines.push("_لا توجد مدخلات بعد._", "");
    return lines.join("\n");
  }
  for (const entry of clean) {
    lines.push(`## ${entry.title.replace(/\s+/g, " ")}`, "");
    const meta = [];
    if (entry.tool) meta.push(`- **الأداة:** ${entry.tool}`);
    if (entry.query) meta.push(`- **الاستعلام:** ${entry.query}`);
    meta.push(`- **أُنشئ:** ${new Date(entry.createdAt).toLocaleDateString("ar-EG-u-nu-latn")}`);
    if (entry.updatedAt !== entry.createdAt) meta.push(`- **حُدِّث:** ${new Date(entry.updatedAt).toLocaleDateString("ar-EG-u-nu-latn")}`);
    lines.push(...meta, "");
    const section = (heading, body) => { if (body) lines.push(`### ${heading}`, "", body, ""); };
    section("الفرضية", entry.hypothesis);
    if (entry.evidence.length) {
      lines.push("### الشواهد", "");
      for (const item of entry.evidence) {
        if (typeof item === "string") lines.push(`- ${item}`);
        else {
          // نص الآية هو الشاهد؛ مرجع باسم السورة يُعرض معه، والرقمي وحده لا يُعرض إن حضر النص.
          const body = [item.text, item.note].filter(Boolean).join(" — ");
          const namedRef = item.ref && /[\u0600-\u06FF]/.test(item.ref) ? `**${item.ref}**` : "";
          lines.push(`- ${[namedRef, body].filter(Boolean).join(": ") || item.ref || ""}`);
        }
      }
      lines.push("");
    }
    section("ملاحظات", entry.notes);
    section("النتيجة", entry.result);
  }
  return lines.join("\n");
}

/* ------------------------------------------------------------------ */
/* حالة مشاركة base64url آمنة لليونيكود                                */
/* ------------------------------------------------------------------ */

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function bytesToBase64Url(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const [x, y, z] = [bytes[i], bytes[i + 1], bytes[i + 2]];
    out += B64[x >> 2];
    out += B64[((x & 3) << 4) | ((y ?? 0) >> 4)];
    if (y !== undefined) out += B64[((y & 15) << 2) | ((z ?? 0) >> 6)];
    if (z !== undefined) out += B64[z & 63];
  }
  return out;
}

function base64UrlToBytes(text) {
  if (!/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) {
    throw new SyntaxError("رابط المشاركة غير صالح");
  }
  const bytes = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of text) {
    buffer = (buffer << 6) | B64.indexOf(ch);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

/**
 * ترميز حالة مشاركة (كائن JSON) إلى base64url آمن لليونيكود وروابط URL.
 * @param {object} state
 * @param {{maxLength?:number}} [options] حد طول الناتج (افتراضي MAX_SHARE_LENGTH)
 */
export function encodeShareState(state, options = {}) {
  const maxLength = options.maxLength ?? MAX_SHARE_LENGTH;
  const secretKeys = findSecretKeys(state);
  if (secretKeys.length) {
    throw new TypeError("ممنوع مشاركة أسرار في رابط القيد");
  }
  const json = JSON.stringify(state);
  if (json === undefined) throw new TypeError("القيد غير قابل للمشاركة");
  const encoded = bytesToBase64Url(new TextEncoder().encode(json));
  if (encoded.length > maxLength) {
    throw new RangeError("القيد أكبر من حد رابط المشاركة");
  }
  return encoded;
}

/** فك حالة مشاركة مُرمّزة بـ encodeShareState. */
export function decodeShareState(text, options = {}) {
  const maxLength = options.maxLength ?? MAX_SHARE_LENGTH;
  if (typeof text !== "string" || !text) throw new TypeError("رابط المشاركة ناقص");
  if (text.length > maxLength) {
    throw new RangeError("رابط المشاركة أطول من الحد المسموح");
  }
  const json = new TextDecoder("utf-8", { fatal: true }).decode(base64UrlToBytes(text));
  try {
    return JSON.parse(json);
  } catch {
    throw new SyntaxError("محتوى رابط المشاركة غير صالح");
  }
}

/* ------------------------------------------------------------------ */
/* تخزين اختياري عبر adapter (بلا DOM افتراضيًا)                       */
/* ------------------------------------------------------------------ */

/** adapter ذاكرة للاختبار أو الاستعمال المؤقت، بواجهة localStorage. */
export function createMemoryAdapter() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
  };
}

/**
 * adapter فوق localStorage. يُمرَّر التخزين صراحة أو يُؤخذ من globalThis
 * عند الاستدعاء فقط (لا وصول عند الاستيراد).
 */
export function createLocalStorageAdapter(storage = globalThis.localStorage) {
  if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function") {
    throw new TypeError("التخزين المحلي غير متاح في هذه البيئة");
  }
  return {
    getItem: (key) => storage.getItem(key),
    setItem: (key, value) => storage.setItem(key, value),
    removeItem: (key) => storage.removeItem(key),
  };
}

/**
 * مخزن دفتر بحث فوق adapter.
 * @param {{getItem,setItem,removeItem}} adapter
 * @param {{key?:string}} [options]
 */
export function createNotebookStore(adapter, options = {}) {
  if (!adapter || typeof adapter.getItem !== "function" || typeof adapter.setItem !== "function") {
    throw new TypeError("مخزن الدفتر يحتاج واجهة تخزين صالحة");
  }
  const key = options.key ?? "mishkat:research-notebook:v1";
  const list = () => {
    const raw = adapter.getItem(key);
    return raw ? importNotebookJSON(raw) : [];
  };
  const save = (entries) => {
    adapter.setItem(key, exportNotebookJSON(entries));
    return entries;
  };
  return {
    list,
    add(input, entryOptions) {
      const entry = input?.id && input?.createdAt
        ? checkedEntries([input], "store.add")[0]
        : createNotebookEntry(input, entryOptions);
      save([...list(), entry]);
      return entry;
    },
    update(id, patch) {
      const entries = list();
      const idx = entries.findIndex((e) => e.id === id);
      if (idx === -1) throw new RangeError(`لا قيد بالمعرّف ${id}`);
      const merged = { ...entries[idx], ...patch, id, updatedAt: new Date().toISOString() };
      const { valid, errors } = validateEntry(merged);
      if (!valid) throw new TypeError(`store.update: ${errors.map((e) => `${e.field}: ${e.message}`).join("؛ ")}`);
      entries[idx] = sanitizeEntry(merged);
      save(entries);
      return entries[idx];
    },
    remove(id) {
      const entries = list();
      const next = entries.filter((e) => e.id !== id);
      save(next);
      return next.length !== entries.length;
    },
    clear() { adapter.removeItem(key); },
    replaceAll(entries) { return save(checkedEntries(entries, "store.replaceAll")); },
    exportJSON: () => exportNotebookJSON(list()),
    exportMarkdown: () => exportNotebookMarkdown(list()),
    importJSON(text, { mode = "replace" } = {}) {
      const incoming = importNotebookJSON(text);
      if (mode === "merge") {
        const byId = new Map(list().map((e) => [e.id, e]));
        for (const entry of incoming) byId.set(entry.id, entry);
        return save([...byId.values()]);
      }
      return save(incoming);
    },
  };
}
