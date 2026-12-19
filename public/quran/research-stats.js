/**
 * research-stats.js — وحدة إحصائية مستقلة لمشروع «مِشكاة».
 *
 * ES module خالصة: لا DOM، ولا شبكة، ولا حالة عامة قابلة للتعديل.
 *
 * أشكال الإدخال المقبولة للآيات (`verses`):
 *   - نصوص: ["نص الآية", ...]
 *   - كائنات: { ref: "2:255", text: "..." }
 *   - شكل تطبيق مشكاة: { surah: { number: 2, name_ar: "..." }, number: 255,
 *       words: ["..."], text: "..." }
 *   - كائنات بكلمات صرفية: { ref, tokens: [{ text, root, lemma }, ...] }
 *     (وتُقبل أيضًا `words` بدل `tokens`، و`form/surface/word` بدل `text`).
 *
 * شكل `morph` الاختياري (بيانات صرفية خارجية):
 *   - Map أو كائن عادي: ref -> [{ root, lemma, form }, ...]
 *   - مصفوفة موازية للآيات: morph[i] = [{ root, lemma }, ...]
 *   - مصفوفة سجلات مسطّحة: [{ ref: "2:255", root, lemma, form }, ...]
 *     (أو { surah, ayah, root, lemma } أو { verseIndex, root, lemma })
 *   - دالة: (verse, index) => [{ root, lemma }, ...]
 *
 * التطبيع الافتراضي للألفاظ (مطابق لاتفاقية بحث مشكاة):
 *   إزالة التشكيل وعلامات الضبط والتطويل، وتوحيد أشكال الألف إلى «ا»،
 *   والألف المقصورة «ى» إلى «ي». تُحفَظ التاء المربوطة مميزة عن الهاء.
 *   التطبيع يخصّ نسخة العدّ فقط ولا يغيّر أي نص أصلي.
 *
 * حدود منهجية مهمة:
 *   - الاقتران هنا على مستوى الآية (حضور/غياب)، لا على مستوى التركيب
 *     النحوي ولا المسافة بين الكلمتين، إلا حيث يُذكر خلاف ذلك.
 *   - PMI وlog-likelihood وlog-odds مقاييس وصفية لقوة الارتباط داخل
 *     المدونة المدروسة؛ ليست بذاتها إثباتًا لدلالة معنوية أو قصدية.
 *   - نتائج `discoveryScan` استكشافية مولِّدة للفرضيات. أي نمط يُكتشف
 *     بعد فحص البيانات لا يجوز تقديمه كاختبار تأكيدي على البيانات نفسها؛
 *     التوافق اللاحق (post-hoc) لا يثبت دلالة، خصوصًا مع كثرة المقارنات.
 *   - `hypothesisTest` مخصص لفرضية ونموذج صفري حُدّدا قبل رؤية النتيجة،
 *     أو لتوضيح حجم التوافق مع نموذج معلن؛ وقيمة p لا تعني احتمال صحة
 *     الفرضية ولا تقيس أهمية النمط.
 */

/** كلمات ربط شائعة تُستبعد من الاقترانات عند طلب ذلك صراحة. */
export const DEFAULT_STOPWORDS = Object.freeze([
  "من", "في", "على", "الى", "عن", "ما", "لا", "ان", "هو", "هي", "هم", "هن",
  "كان", "كانت", "ثم", "قد", "يا", "هذا", "هذه", "ذلك", "تلك", "الذي",
  "التي", "الذين", "لم", "لن", "لو", "اذا", "انما", "بل", "او", "ام", "كل",
]);

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g;
const TOKEN_PATTERN = /[\p{L}\p{M}\u0640]+/gu;

/**
 * تطبيع لفظ واحد لأغراض العدّ والمطابقة.
 * @param {*} value
 * @param {{normalize?: boolean, foldTaMarbuta?: boolean}} [opts]
 *   normalize=false يعيد النص كما هو بعد قصّ الأطراف.
 *   foldTaMarbuta=true يدمج «ة» في «ه» (ليس الافتراضي).
 * @returns {string}
 */
export function normalizeArabicToken(value, opts = {}) {
  const text = String(value ?? "").normalize("NFC").trim();
  if (opts.normalize === false) return text;
  let out = text
    .replace(/([ٱا])ل[ً-ٕ]*ّي/g, "$1للي")
    .replace(DIACRITICS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي");
  if (opts.foldTaMarbuta) out = out.replace(/ة/g, "ه");
  return out;
}

/**
 * تقطيع نص إلى ألفاظ مطبّعة (حروف فقط، بلا ترقيم أو أرقام).
 * @param {*} text
 * @param {{normalize?: boolean, foldTaMarbuta?: boolean}} [opts]
 * @returns {string[]}
 */
export function tokenizeArabic(text, opts = {}) {
  const raw = String(text ?? "").normalize("NFC").match(TOKEN_PATTERN) ?? [];
  const tokens = [];
  for (const piece of raw) {
    const token = normalizeArabicToken(piece, opts);
    if (token && /\p{L}/u.test(token)) tokens.push(token);
  }
  return tokens;
}

// فكّ رموز الفهرس الصرفي (Buckwalter) إلى حروف عربية للعرض؛
// النصوص الشارحة للمستخدم لا تحمل رموزًا لاتينية خامًا أبدًا.
const CODE_TO_ARABIC = {
  "'": "ء", A: "ا", b: "ب", t: "ت", v: "ث", j: "ج", H: "ح", x: "خ",
  d: "د", "*": "ذ", r: "ر", z: "ز", s: "س", $: "ش", S: "ص", D: "ض",
  T: "ط", Z: "ظ", E: "ع", g: "غ", f: "ف", q: "ق", k: "ك", l: "ل",
  m: "م", n: "ن", h: "ه", w: "و", y: "ي", Y: "ى", p: "ة", "&": "ؤ",
  "}": "ئ", ">": "أ", "<": "إ", "|": "آ", "{": "ٱ", a: "\u064E",
  i: "\u0650", u: "\u064F", F: "\u064B", N: "\u064C", K: "\u064D",
  "~": "\u0651", "`": "\u0670", "^": "\u0653", o: "\u0652", "#": "ء",
};
export function codeToArabic(code) {
  const text = String(code ?? "");
  if (!/[A-Za-z$*{}<>|&~`#]/.test(text)) return text;
  return [...text].map((ch) => CODE_TO_ARABIC[ch] ?? "").join("");
}

/* ------------------------------------------------------------------ */
/* أدوات داخلية: قراءة الآيات والصرف                                    */
/* ------------------------------------------------------------------ */

function assertVerses(verses, name = "verses") {
  if (!Array.isArray(verses)) {
    throw new TypeError(`${name} يجب أن تكون مصفوفة آيات`);
  }
  return verses;
}

function surahNumberOf(verse) {
  if (!verse || typeof verse !== "object") return null;
  const raw =
    verse.surah?.number ?? verse.surahNumber ?? verse.surah_number ??
    (typeof verse.surah === "number" || typeof verse.surah === "string"
      ? verse.surah
      : null);
  const n = Number(raw);
  return Number.isFinite(n) && raw !== null && raw !== "" ? n : null;
}

function ayahNumberOf(verse) {
  if (!verse || typeof verse !== "object") return null;
  const raw = verse.ayah ?? verse.aya ?? verse.verseNumber ?? verse.number;
  const n = Number(raw);
  return Number.isFinite(n) && raw !== null && raw !== undefined && raw !== ""
    ? n
    : null;
}

function verseRef(verse, index) {
  if (verse && typeof verse === "object") {
    if (verse.ref !== undefined && verse.ref !== null && verse.ref !== "") {
      return String(verse.ref);
    }
    if (verse.id !== undefined && verse.id !== null && verse.id !== "") {
      return String(verse.id);
    }
    const surah = surahNumberOf(verse);
    const ayah = ayahNumberOf(verse);
    if (surah !== null && ayah !== null) return `${surah}:${ayah}`;
  }
  return String(index + 1);
}

function tokenSurface(token) {
  if (typeof token === "string") return token;
  if (!token || typeof token !== "object") return "";
  return String(
    token.text ?? token.word ?? token.surface ?? token.form ??
      token.token ?? token.value ?? "",
  );
}

function verseText(verse) {
  if (typeof verse === "string") return verse;
  if (!verse || typeof verse !== "object") return "";
  if (typeof verse.text === "string" && verse.text) return verse.text;
  if (typeof verse.verse_text === "string" && verse.verse_text) {
    return verse.verse_text;
  }
  if (typeof verse.content === "string" && verse.content) return verse.content;
  const words = verse.tokens ?? verse.words;
  if (Array.isArray(words)) return words.map(tokenSurface).join(" ");
  return "";
}

function verseTokens(verse, opts) {
  if (verse && typeof verse === "object") {
    const words = verse.tokens ?? verse.words;
    if (Array.isArray(words) && words.length > 0) {
      return words.flatMap((w) => tokenizeArabic(tokenSurface(w), opts));
    }
  }
  return tokenizeArabic(verseText(verse), opts);
}

function normalizeFeature(value, opts) {
  if (value === undefined || value === null) return null;
  // الجذور قد ترد مفصولة بمسافات («ك ت ب»)؛ نوحّدها بلا مسافات.
  const cleaned = String(value).normalize("NFC").replace(/\s+/g, "");
  const normalized = normalizeArabicToken(cleaned, opts);
  return normalized || null;
}

function normalizeMorphEntry(entry, opts) {
  if (!entry || typeof entry !== "object") return null;
  const features = entry.features && typeof entry.features === "object"
    ? entry.features
    : {};
  const root = normalizeFeature(
    entry.root ?? entry.Root ?? entry.ROOT ?? features.root ?? features.ROOT,
    opts,
  );
  const lemma = normalizeFeature(
    entry.lemma ?? entry.lem ?? entry.LEM ?? features.lemma ?? features.LEM,
    opts,
  );
  const formRaw = entry.form ?? entry.surface ?? entry.text ?? entry.word ??
    entry.token;
  const form = formRaw === undefined || formRaw === null
    ? null
    : normalizeArabicToken(formRaw, opts) || null;
  if (!root && !lemma && !form) return null;
  return { root, lemma, form };
}

function entriesFromValue(value, opts) {
  if (!value) return [];
  const list = Array.isArray(value)
    ? value
    : Array.isArray(value.tokens)
      ? value.tokens
      : Array.isArray(value.words)
        ? value.words
        : Array.isArray(value.entries)
          ? value.entries
          : [value];
  return list.map((e) => normalizeMorphEntry(e, opts)).filter(Boolean);
}

function morphRecordRef(record) {
  if (!record || typeof record !== "object") return null;
  if (record.ref !== undefined && record.ref !== null) return String(record.ref);
  if (record.verseRef !== undefined && record.verseRef !== null) {
    return String(record.verseRef);
  }
  const surah = surahNumberOf(record);
  const ayah = ayahNumberOf(record);
  if (surah !== null && ayah !== null) return `${surah}:${ayah}`;
  return null;
}

/**
 * بناء فهرس صرفي: رقم الآية في المصفوفة -> مداخل صرفية مطبّعة.
 * يُبنى مرة واحدة لكل عملية حتى لا تتكرر مسحات السجلات المسطّحة.
 */
function buildMorphIndex(verses, morph, opts) {
  const index = new Map();
  if (!morph) return index;

  const refs = verses.map((v, i) => verseRef(v, i));
  const refToPositions = new Map();
  refs.forEach((ref, i) => {
    if (!refToPositions.has(ref)) refToPositions.set(ref, []);
    refToPositions.get(ref).push(i);
  });
  const put = (position, entries) => {
    if (entries.length) index.set(position, entries);
  };
  const putByRef = (ref, entries) => {
    for (const position of refToPositions.get(String(ref)) ?? []) {
      put(position, entries);
    }
  };

  if (typeof morph === "function") {
    verses.forEach((verse, i) => put(i, entriesFromValue(morph(verse, i), opts)));
    return index;
  }

  if (morph instanceof Map) {
    for (const [key, value] of morph) {
      const entries = entriesFromValue(value, opts);
      if (refToPositions.has(String(key))) putByRef(key, entries);
      else if (Number.isInteger(Number(key))) put(Number(key), entries);
    }
    return index;
  }

  if (Array.isArray(morph)) {
    const looksParallel = morph.some(
      (item) =>
        Array.isArray(item) ||
        (item && typeof item === "object" &&
          (Array.isArray(item.tokens) || Array.isArray(item.words))),
    );
    const looksFlat = morph.some(
      (item) =>
        item && typeof item === "object" && !Array.isArray(item) &&
        (morphRecordRef(item) !== null ||
          item.verseIndex !== undefined || item.index !== undefined),
    );
    if (looksFlat && !looksParallel) {
      const grouped = new Map();
      for (const record of morph) {
        const entry = normalizeMorphEntry(record, opts);
        if (!entry) continue;
        const key = morphRecordRef(record) ??
          `index:${record.verseIndex ?? record.index}`;
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(entry);
      }
      for (const [key, entries] of grouped) {
        if (key.startsWith("index:")) put(Number(key.slice(6)), entries);
        else putByRef(key, entries);
      }
      return index;
    }
    // مصفوفة موازية: morph[i] مداخل الآية i (مصفوفة أو مدخل مفرد).
    morph.forEach((value, i) => {
      if (i < verses.length) put(i, entriesFromValue(value, opts));
    });
    return index;
  }

  if (typeof morph === "object") {
    const source = morph.byRef ?? morph.byIndex ?? morph.records ??
      morph.tokens ?? morph;
    if (Array.isArray(source)) return buildMorphIndex(verses, source, opts);
    for (const [key, value] of Object.entries(source)) {
      const entries = entriesFromValue(value, opts);
      if (refToPositions.has(key)) putByRef(key, entries);
      else if (Number.isInteger(Number(key))) put(Number(key), entries);
    }
  }
  return index;
}

function inlineMorphEntries(verse, opts) {
  if (!verse || typeof verse !== "object") return [];
  const words = verse.tokens ?? verse.words;
  if (!Array.isArray(words)) return [];
  return words.map((w) => normalizeMorphEntry(w, opts)).filter(Boolean);
}

/** تجهيز مدونة: مرجع ونص وألفاظ ومجموعات جذور/لِمّات لكل آية. */
function prepareCorpus(verses, opts = {}) {
  assertVerses(verses);
  const morphIndex = buildMorphIndex(verses, opts.morph ?? null, opts);
  return verses.map((verse, i) => {
    const tokens = verseTokens(verse, opts);
    const morphEntries = morphIndex.get(i) ?? inlineMorphEntries(verse, opts);
    const roots = new Set();
    const lemmas = new Set();
    const forms = [];
    for (const entry of morphEntries) {
      if (entry.root) roots.add(entry.root);
      if (entry.lemma) lemmas.add(entry.lemma);
      if (entry.form) forms.push(entry.form);
    }
    return {
      verse,
      index: i,
      ref: verseRef(verse, i),
      text: verseText(verse),
      tokens,
      tokenSet: new Set(tokens),
      morphEntries,
      roots,
      lemmas,
      forms,
      surah: surahNumberOf(verse),
    };
  });
}

function countSequence(tokens, sequence) {
  if (sequence.length === 0) return 0;
  if (sequence.length === 1) {
    let count = 0;
    for (const token of tokens) if (token === sequence[0]) count += 1;
    return count;
  }
  let count = 0;
  for (let i = 0; i + sequence.length <= tokens.length; i += 1) {
    let match = true;
    for (let j = 0; j < sequence.length; j += 1) {
      if (tokens[i + j] !== sequence[j]) { match = false; break; }
    }
    if (match) count += 1;
  }
  return count;
}

function termSequence(term, opts, name) {
  const sequence = tokenizeArabic(term, opts);
  if (sequence.length === 0) {
    throw new TypeError(`${name} يجب أن يحتوي على لفظ واحد على الأقل`);
  }
  return sequence;
}

function compareStrings(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function applyLimit(items, limit, fallback) {
  const effective = limit === undefined ? fallback : limit;
  if (effective === null || effective === Infinity) return items;
  if (!Number.isInteger(effective) || effective < 0) {
    throw new RangeError("الحد يجب أن يكون عددًا صحيحًا غير سالب");
  }
  return items.slice(0, effective);
}

/**
 * إحصاءات جدول 2×2 لحضور لفظين على مستوى الآية.
 * PMI = log2( P(A,B) / (P(A)·P(B)) )، وlogLikelihood هو G²:
 *   2 · Σ O·ln(O/E) على خلايا الجدول الأربع.
 * عند غياب الاقتران يكون PMI غير معرّف رياضيًا فيُعاد null لا -Infinity.
 */
function contingencyStats(total, a, b, both) {
  const aOnly = a - both;
  const bOnly = b - both;
  const neither = total - a - b + both;
  const expected = total > 0
    ? {
        both: (a * b) / total,
        aOnly: (a * (total - b)) / total,
        bOnly: ((total - a) * b) / total,
        neither: ((total - a) * (total - b)) / total,
      }
    : { both: 0, aOnly: 0, bOnly: 0, neither: 0 };
  const observed = { both, aOnly, bOnly, neither };
  let logLikelihood = 0;
  for (const key of ["both", "aOnly", "bOnly", "neither"]) {
    const o = observed[key];
    const e = expected[key];
    if (o > 0 && e > 0) logLikelihood += o * Math.log(o / e);
  }
  logLikelihood *= 2;
  const pmi = both > 0 && a > 0 && b > 0 && total > 0
    ? Math.log2((both * total) / (a * b))
    : null;
  const normalizedPmi = pmi === null
    ? null
    : both >= total
      ? 1
      : pmi / -Math.log2(both / total);
  const union = a + b - both;
  return {
    aOnly,
    bOnly,
    neither,
    expected,
    pmi,
    normalizedPmi,
    logLikelihood,
    jaccard: union > 0 ? both / union : 0,
    lift: expected.both > 0 ? both / expected.both : null,
    oddsRatio: aOnly > 0 && bOnly > 0
      ? (both * neither) / (aOnly * bOnly)
      : null,
  };
}

/* ------------------------------------------------------------------ */
/* الاقتران والمتلازمات والعبارات                                      */
/* ------------------------------------------------------------------ */

/**
 * إحصاء اقتران لفظين (أو عبارتين) على مستوى الآية.
 *
 * @param {Array} verses
 * @param {string} termA لفظ أو عبارة متتابعة
 * @param {string} termB لفظ أو عبارة متتابعة
 * @param {{normalize?: boolean, foldTaMarbuta?: boolean}} [opts]
 * @returns {{
 *   termA: string, termB: string, unit: "verse",
 *   counts: {totalVerses: number, termA: number, termB: number, both: number,
 *     aOnly: number, bOnly: number, neither: number,
 *     occurrencesA: number, occurrencesB: number},
 *   expected: {both: number, aOnly: number, bOnly: number, neither: number},
 *   expectedBoth: number, pmi: number|null, normalizedPmi: number|null,
 *   logLikelihood: number|null, jaccard: number, lift: number|null,
 *   oddsRatio: number|null,
 *   refs: {both: string[], a: string[], b: string[],
 *     aOnly: string[], bOnly: string[]},
 *   warnings: string[]
 * }}
 * counts.termA/termB/both أعداد آيات (حضور)، بينما occurrences عدّ ورود.
 * expected هو المتوقع تحت استقلال الحضورين؛ وليس «المتوقع معنويًا».
 */
export function cooccurrenceStats(verses, termA, termB, opts = {}) {
  const corpus = prepareCorpus(verses, opts);
  const seqA = termSequence(termA, opts, "termA");
  const seqB = termSequence(termB, opts, "termB");
  const refs = { both: [], a: [], b: [], aOnly: [], bOnly: [] };
  let occurrencesA = 0;
  let occurrencesB = 0;
  for (const item of corpus) {
    const countA = countSequence(item.tokens, seqA);
    const countB = countSequence(item.tokens, seqB);
    occurrencesA += countA;
    occurrencesB += countB;
    if (countA > 0) refs.a.push(item.ref);
    if (countB > 0) refs.b.push(item.ref);
    if (countA > 0 && countB > 0) refs.both.push(item.ref);
    else if (countA > 0) refs.aOnly.push(item.ref);
    else if (countB > 0) refs.bOnly.push(item.ref);
  }
  const total = corpus.length;
  const a = refs.a.length;
  const b = refs.b.length;
  const both = refs.both.length;
  const stats = contingencyStats(total, a, b, both);
  const warnings = [];
  const sameTerm = seqA.join(" ") === seqB.join(" ");
  if (sameTerm) {
    warnings.push(
      "اللفظان متماثلان بعد التطبيع؛ جدول الاستقلال غير صالح فلا تُحسب قوة الارتباط.",
    );
  }
  if (a === 0 || b === 0) {
    warnings.push("أحد اللفظين غير وارد في النص؛ معلومة التشارك غير معرّفة.");
  }
  if (total === 0) warnings.push("المدونة فارغة.");
  return {
    termA: seqA.join(" "),
    termB: seqB.join(" "),
    unit: "verse",
    counts: {
      totalVerses: total,
      termA: a,
      termB: b,
      both,
      aOnly: stats.aOnly,
      bOnly: stats.bOnly,
      neither: stats.neither,
      occurrencesA,
      occurrencesB,
    },
    expected: stats.expected,
    expectedBoth: stats.expected.both,
    pmi: stats.pmi,
    normalizedPmi: stats.normalizedPmi,
    logLikelihood: sameTerm ? null : stats.logLikelihood,
    jaccard: stats.jaccard,
    lift: stats.lift,
    oddsRatio: stats.oddsRatio,
    refs,
    warnings,
  };
}

/**
 * الألفاظ الأكثر اقترانًا بلفظ محوري داخل الآية نفسها، مرتبة بقوة الدليل.
 * الترتيب الافتراضي بـlog-likelihood (G²) لأنه يوازن التكرار وقوة الارتباط
 * أفضل من PMI وحده، الذي يضخّم الألفاظ النادرة. مع ذلك يبقى G² وصفيًا:
 * كثرة المرشحين تعني أن الأعلى ترتيبًا قد يعلو بالمصادفة وحدها.
 *
 * @param {Array} verses
 * @param {string} term
 * @param {{limit?: number, minCooccurrence?: number, minFrequency?: number,
 *   sortBy?: "logLikelihood"|"pmi"|"count"|"jaccard",
 *   excludeStopwords?: boolean, stopwords?: Iterable<string>,
 *   normalize?: boolean, foldTaMarbuta?: boolean}} [opts]
 * @returns {Array<{term: string, count: number, cooccurrence: number,
 *   documentFrequency: number, occurrences: number, expected: number,
 *   pmi: number|null, normalizedPmi: number|null, logLikelihood: number,
 *   jaccard: number, lift: number|null, refs: string[]}>}
 */
export function collocations(verses, term, opts = {}) {
  const corpus = prepareCorpus(verses, opts);
  const sequence = termSequence(term, opts, "term");
  const excluded = new Set(sequence);
  if (opts.excludeStopwords) {
    for (const word of DEFAULT_STOPWORDS) {
      excluded.add(normalizeArabicToken(word, opts));
    }
  }
  if (opts.stopwords) {
    for (const word of opts.stopwords) {
      excluded.add(normalizeArabicToken(word, opts));
    }
  }
  const minCooccurrence = opts.minCooccurrence ?? 1;
  const minFrequency = opts.minFrequency ?? 1;
  const sortBy = opts.sortBy ?? "logLikelihood";
  if (!["logLikelihood", "pmi", "count", "jaccard"].includes(sortBy)) {
    throw new RangeError(`طريقة الترتيب غير مدعومة: ${sortBy}`);
  }

  const documentFrequency = new Map();
  const occurrences = new Map();
  const coCounts = new Map();
  const coRefs = new Map();
  let targetVerses = 0;
  for (const item of corpus) {
    for (const token of item.tokenSet) {
      documentFrequency.set(token, (documentFrequency.get(token) ?? 0) + 1);
    }
    for (const token of item.tokens) {
      occurrences.set(token, (occurrences.get(token) ?? 0) + 1);
    }
    if (countSequence(item.tokens, sequence) === 0) continue;
    targetVerses += 1;
    for (const token of item.tokenSet) {
      if (excluded.has(token)) continue;
      coCounts.set(token, (coCounts.get(token) ?? 0) + 1);
      if (!coRefs.has(token)) coRefs.set(token, []);
      coRefs.get(token).push(item.ref);
    }
  }

  const results = [];
  for (const [token, count] of coCounts) {
    const frequency = documentFrequency.get(token) ?? 0;
    if (count < minCooccurrence || frequency < minFrequency) continue;
    const stats = contingencyStats(corpus.length, targetVerses, frequency, count);
    results.push({
      term: token,
      count,
      cooccurrence: count,
      documentFrequency: frequency,
      occurrences: occurrences.get(token) ?? 0,
      expected: stats.expected.both,
      pmi: stats.pmi,
      normalizedPmi: stats.normalizedPmi,
      logLikelihood: stats.logLikelihood,
      jaccard: stats.jaccard,
      lift: stats.lift,
      refs: coRefs.get(token) ?? [],
    });
  }
  const keyOf = (r) =>
    sortBy === "pmi" ? (r.pmi ?? -Infinity) : r[sortBy];
  results.sort((x, y) =>
    keyOf(y) - keyOf(x) ||
    y.logLikelihood - x.logLikelihood ||
    (y.pmi ?? -Infinity) - (x.pmi ?? -Infinity) ||
    y.count - x.count ||
    compareStrings(x.term, y.term)
  );
  return applyLimit(results, opts.limit, 20);
}

/**
 * عبارات متتابعة بطول n داخل حدود الآية فقط (لا تعبر حد آية أبدًا).
 *
 * @param {Array} verses
 * @param {number} n طول العبارة بالألفاظ (عدد صحيح موجب)
 * @param {{limit?: number, minCount?: number, normalize?: boolean,
 *   foldTaMarbuta?: boolean}} [opts] minCount افتراضيًا 1.
 * @returns {Array<{text: string, tokens: string[], count: number,
 *   verseCount: number, refs: string[]}>}
 * count عدّ ورود (قد يتكرر في الآية الواحدة)، وverseCount عدد الآيات.
 */
export function ngrams(verses, n, opts = {}) {
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError("n يجب أن يكون عددًا صحيحًا موجبًا");
  }
  const corpus = prepareCorpus(verses, opts);
  const minCount = opts.minCount ?? 1;
  const stats = new Map();
  for (const item of corpus) {
    const seenInVerse = new Set();
    for (let i = 0; i + n <= item.tokens.length; i += 1) {
      const tokens = item.tokens.slice(i, i + n);
      const key = tokens.join("\u0000");
      let entry = stats.get(key);
      if (!entry) {
        entry = { text: tokens.join(" "), tokens, count: 0, refs: [] };
        stats.set(key, entry);
      }
      entry.count += 1;
      if (!seenInVerse.has(key)) {
        seenInVerse.add(key);
        entry.refs.push(item.ref);
      }
    }
  }
  const results = [...stats.values()]
    .filter((entry) => entry.count >= minCount)
    .map((entry) => ({ ...entry, verseCount: entry.refs.length }));
  results.sort((x, y) =>
    y.count - x.count ||
    y.verseCount - x.verseCount ||
    compareStrings(x.text, y.text)
  );
  return applyLimit(results, opts.limit, 50);
}

/* ------------------------------------------------------------------ */
/* بصمة السورة والآيات المتقاربة                                       */
/* ------------------------------------------------------------------ */

function featureCounts(corpus, featureMode) {
  const counts = new Map();
  const totalsByType = { root: 0, lemma: 0, token: 0 };
  const add = (type, value, ref) => {
    const key = `${type}\u0000${value}`;
    let entry = counts.get(key);
    if (!entry) {
      entry = { type, value, count: 0, refs: new Set() };
      counts.set(key, entry);
    }
    entry.count += 1;
    entry.refs.add(ref);
    totalsByType[type] += 1;
  };
  for (const item of corpus) {
    const hasMorph = item.morphEntries.length > 0;
    if (hasMorph && featureMode !== "token") {
      for (const entry of item.morphEntries) {
        if ((featureMode === "root" || featureMode === "both") && entry.root) {
          add("root", entry.root, item.ref);
        }
        if ((featureMode === "lemma" || featureMode === "both") && entry.lemma) {
          add("lemma", entry.lemma, item.ref);
        }
        if (featureMode === "both" && !entry.root && !entry.lemma && entry.form) {
          add("token", entry.form, item.ref);
        }
      }
    } else if (featureMode === "token" || featureMode === "both") {
      // بلا صرف: الألفاظ نفسها. في وضع root/lemma الصريح لا نخترع بديلًا.
      for (const token of item.tokens) add("token", token, item.ref);
    }
  }
  return { counts, totalsByType };
}

function logOddsScore(countIn, totalIn, countOut, totalOut, alpha) {
  const logOdds =
    Math.log((countIn + alpha) / (totalIn - countIn + alpha)) -
    Math.log((countOut + alpha) / (totalOut - countOut + alpha));
  const variance = 1 / (countIn + alpha) + 1 / (countOut + alpha);
  return { logOdds, zScore: logOdds / Math.sqrt(variance) };
}

/**
 * بصمة سورة: الجذور/اللِمّات (أو الألفاظ عند غياب الصرف) الأكثر تمييزًا
 * لآيات السورة قياسًا ببقية المدونة، بـlog-odds مبسّط مع تنعيم alpha
 * (افتراضيًا 0.5) ودرجة z تقريبية. الترتيب بـz لا بـlog-odds وحده حتى
 * لا تتصدر عناصر نادرة جدًا بمجرد غيابها عن البقية.
 *
 * إن احتوت `allVerses` آيات السورة نفسها استُبعدت من «البقية» حتى لا
 * تُقارن السورة بنفسها. التميّز الإحصائي وصفٌ للتوزيع، لا حكم على
 * موضوع السورة أو مقصدها.
 *
 * @param {Array} versesOfSurah
 * @param {Array} allVerses
 * @param {*|{morph?: *, limit?: number, minCount?: number,
 *   feature?: "root"|"lemma"|"both"|"token", alpha?: number}} [morphOrOptions]
 *   إما بيانات morph مباشرة، أو كائن خيارات فيه morph.
 * @param {object} [maybeOptions] خيارات عند تمرير morph في الوسيط الثالث.
 * @returns {{features: Array, terms: Array, featureMode: string,
 *   totals: object, method: string, limitations: string[]}}
 */
export function surahFingerprint(versesOfSurah, allVerses, morphOrOptions, maybeOptions) {
  assertVerses(versesOfSurah, "versesOfSurah");
  assertVerses(allVerses ?? [], "allVerses");
  let morph = null;
  let opts = {};
  const optionKeys = ["morph", "limit", "minCount", "feature", "alpha",
    "normalize", "foldTaMarbuta"];
  if (
    morphOrOptions && typeof morphOrOptions === "object" &&
    !Array.isArray(morphOrOptions) && !(morphOrOptions instanceof Map) &&
    optionKeys.some((key) => key in morphOrOptions)
  ) {
    opts = morphOrOptions;
    morph = opts.morph ?? null;
  } else {
    morph = morphOrOptions ?? null;
    opts = maybeOptions ?? {};
    if (opts.morph && !morph) morph = opts.morph;
  }
  const featureMode = opts.feature ?? (morph ? "both" : "token");
  if (!["root", "lemma", "both", "token"].includes(featureMode)) {
    throw new RangeError(`نوع العنصر غير مدعوم: ${featureMode}`);
  }
  const alpha = opts.alpha ?? 0.5;
  if (!(alpha > 0)) throw new RangeError("مقدار التنعيم يجب أن يكون موجبًا");
  const minCount = opts.minCount ?? 1;
  const prepareOpts = { ...opts, morph };

  const surahCorpus = prepareCorpus(versesOfSurah, prepareOpts);
  const allCorpus = prepareCorpus(allVerses ?? [], prepareOpts);
  const surahObjects = new Set(versesOfSurah);
  const surahRefs = new Set(surahCorpus.map((item) => item.ref));
  const overlaps = allCorpus.some(
    (item) => surahObjects.has(item.verse) || surahRefs.has(item.ref),
  );
  const restCorpus = overlaps
    ? allCorpus.filter(
        (item) => !surahObjects.has(item.verse) && !surahRefs.has(item.ref),
      )
    : allCorpus;

  const inStats = featureCounts(surahCorpus, featureMode);
  const outStats = featureCounts(restCorpus, featureMode);
  const features = [];
  for (const [key, entry] of inStats.counts) {
    if (entry.count < minCount) continue;
    const restCount = outStats.counts.get(key)?.count ?? 0;
    const totalIn = inStats.totalsByType[entry.type];
    const totalOut = outStats.totalsByType[entry.type];
    const { logOdds, zScore } = logOddsScore(
      entry.count, totalIn, restCount, totalOut, alpha,
    );
    features.push({
      feature: entry.value,
      type: entry.type,
      value: entry.value,
      countInSurah: entry.count,
      countInRest: restCount,
      totalInSurah: totalIn,
      totalInRest: totalOut,
      rateInSurah: totalIn > 0 ? entry.count / totalIn : 0,
      rateInRest: totalOut > 0 ? restCount / totalOut : 0,
      logOdds,
      zScore,
      refs: [...entry.refs],
    });
  }
  features.sort((x, y) =>
    y.zScore - x.zScore ||
    y.logOdds - x.logOdds ||
    y.countInSurah - x.countInSurah ||
    compareStrings(x.value, y.value)
  );
  const limited = applyLimit(features, opts.limit, 20);
  return {
    features: limited,
    terms: limited,
    featureMode,
    totals: {
      surahVerses: surahCorpus.length,
      restVerses: restCorpus.length,
      featureTotalsInSurah: inStats.totalsByType,
      featureTotalsInRest: outStats.totalsByType,
    },
    method:
      `نسبة أرجحية لوغاريتمية مبسّطة بتنعيم مقداره ${alpha} ودرجة معيارية تقريبية؛ ` +
      "المقارنة ببقية المدونة بعد استبعاد آيات السورة منها عند وجودها فيها.",
    limitations: [
      "التميّز توزيعي وصفي؛ لا يثبت موضوعًا أو مقصدًا للسورة.",
      morph
        ? "جودة الجذور واللِمّات رهينة بالفهرس الصرفي الممرَّر وتغطيته."
        : "بلا بيانات صرفية: البصمة على الألفاظ السطحية المطبّعة فقط.",
    ],
  };
}

function jaccardOfSets(a, b) {
  if (a.size === 0 || b.size === 0) return null;
  let shared = 0;
  for (const value of a) if (b.has(value)) shared += 1;
  const union = a.size + b.size - shared;
  return union > 0 ? shared / union : 0;
}

function sharedSorted(a, b) {
  return [...a].filter((value) => b.has(value)).sort(compareStrings);
}

/**
 * آيات متقاربة مع آية هدف: تقارب لفظي (Jaccard على مجموعات الألفاظ)
 * مضافًا إليه تقارب جذري ولِمّي (Jaccard) إن توفرت بيانات صرفية للطرفين.
 * الدرجة متوسط مرجّح للمكوّنات المتاحة فقط، مع إعادة تطبيع الأوزان؛
 * و`coverage` يبيّن نسبة الوزن الذي أمكن حسابه فعلًا حتى لا تُقارن
 * درجة كاملة التغطية بدرجة لفظية فقط دون تنبيه.
 *
 * @param {Array} verses
 * @param {object|string|number} target آية، أو مرجعها ("2:255")، أو نص حر
 * @param {{limit?: number, minScore?: number, morph?: *,
 *   weights?: {lexical?: number, root?: number, lemma?: number},
 *   excludeSelf?: boolean, normalize?: boolean}} [opts]
 * @returns {Array<{ref: string, text: string, score: number,
 *   similarity: number, lexicalJaccard: number|null,
 *   rootJaccard: number|null, lemmaJaccard: number|null, coverage: number,
 *   shared: {tokens: string[], roots: string[], lemmas: string[]},
 *   reasons: string[], explanation: string}>}
 * التقارب اللفظي/الجذري قرينة بحثية لعرض الشواهد، لا إثبات لصلة معنوية.
 */
export function relatedVerses(verses, target, opts = {}) {
  const corpus = prepareCorpus(verses, { ...opts, morph: opts.morph ?? null });
  let targetItem = null;
  let targetFromCorpus = false;
  if (typeof target === "string" || typeof target === "number") {
    targetItem = corpus.find((item) => item.ref === String(target)) ?? null;
    if (targetItem) targetFromCorpus = true;
    else if (typeof target === "number" && corpus[target]) {
      targetItem = corpus[target];
      targetFromCorpus = true;
    } else if (typeof target === "string") {
      targetItem = prepareCorpus([{ ref: "query", text: target }], opts)[0];
    }
  } else if (target && typeof target === "object") {
    const ref = verseRef(target, -1);
    targetItem = corpus.find(
      (item) => item.verse === target || item.ref === ref,
    ) ?? null;
    if (targetItem) targetFromCorpus = true;
    else targetItem = prepareCorpus([target], { ...opts, morph: opts.morph ?? null })[0];
  }
  if (!targetItem) {
    throw new TypeError("الهدف يجب أن يكون آية أو مرجع آية أو نصًا");
  }

  const weights = { lexical: 0.55, root: 0.3, lemma: 0.15, ...(opts.weights ?? {}) };
  for (const [key, value] of Object.entries(weights)) {
    if (!(value >= 0)) throw new RangeError(`weights.${key} يجب ألا يكون سالبًا`);
  }
  const totalWeight = weights.lexical + weights.root + weights.lemma;
  if (!(totalWeight > 0)) throw new RangeError("مجموع الأوزان يجب أن يكون موجبًا");
  const excludeSelf = opts.excludeSelf ?? true;
  const minScore = opts.minScore ?? 0;

  const results = [];
  for (const item of corpus) {
    if (
      excludeSelf && targetFromCorpus &&
      (item === targetItem || item.ref === targetItem.ref)
    ) {
      continue;
    }
    const lexicalJaccard = jaccardOfSets(targetItem.tokenSet, item.tokenSet);
    const rootJaccard = jaccardOfSets(targetItem.roots, item.roots);
    const lemmaJaccard = jaccardOfSets(targetItem.lemmas, item.lemmas);
    const components = [
      ["lexical", lexicalJaccard],
      ["root", rootJaccard],
      ["lemma", lemmaJaccard],
    ].filter(([key, value]) => value !== null && weights[key] > 0);
    const availableWeight = components.reduce(
      (sum, [key]) => sum + weights[key], 0,
    );
    const score = availableWeight > 0
      ? components.reduce((sum, [key, value]) => sum + weights[key] * value, 0) /
        availableWeight
      : 0;
    if (score <= 0 || score < minScore) continue;
    const shared = {
      tokens: sharedSorted(targetItem.tokenSet, item.tokenSet),
      roots: sharedSorted(targetItem.roots, item.roots),
      lemmas: sharedSorted(targetItem.lemmas, item.lemmas),
    };
    const reasons = [];
    if (shared.tokens.length) {
      reasons.push(
        `اشتراك لفظي في ${shared.tokens.length}: ${shared.tokens.slice(0, 8).join("، ")}`,
      );
    }
    if (shared.roots.length) {
      reasons.push(
        `اشتراك جذري في ${shared.roots.length}: ${shared.roots.slice(0, 8).map(codeToArabic).join("، ")}`,
      );
    }
    if (shared.lemmas.length) {
      reasons.push(
        `اشتراك في اللِّمّات في ${shared.lemmas.length}: ${shared.lemmas.slice(0, 8).map(codeToArabic).join("، ")}`,
      );
    }
    if (rootJaccard === null && lemmaJaccard === null) {
      reasons.push("لا بيانات صرفية متاحة للطرفين؛ الدرجة لفظية فقط.");
    }
    results.push({
      ref: item.ref,
      text: item.text,
      score,
      similarity: score,
      lexicalJaccard,
      rootJaccard,
      lemmaJaccard,
      coverage: availableWeight / totalWeight,
      shared,
      reasons,
      explanation: reasons.join("؛ "),
    });
  }
  results.sort((x, y) =>
    y.score - x.score ||
    y.coverage - x.coverage ||
    (y.lexicalJaccard ?? 0) - (x.lexicalJaccard ?? 0) ||
    compareStrings(x.ref, y.ref)
  );
  return applyLimit(results, opts.limit, 10);
}

/* ------------------------------------------------------------------ */
/* الحروف وحساب الجُمّل                                                 */
/* ------------------------------------------------------------------ */

function textsOf(input) {
  if (typeof input === "string") return [input];
  if (!Array.isArray(input)) {
    throw new TypeError("النصوص يجب أن تكون نصًا أو مصفوفة نصوص أو آيات");
  }
  return input.map((item) =>
    typeof item === "string" ? item : verseText(item),
  );
}

/**
 * توزيع الحروف العربية في نص أو نصوص/آيات.
 * افتراضيًا: تُزال علامات التشكيل والتطويل، وتُوحَّد أشكال الألف إلى «ا»
 * والألف المقصورة إلى «ي»؛ وتبقى «ة» و«ؤ» و«ئ» حروفًا مستقلة.
 *
 * @param {string|Array} texts
 * @param {{normalize?: boolean, includeNonArabic?: boolean}} [opts]
 * @returns {{total: number, distinct: number, entropyBits: number,
 *   letters: Array<{letter: string, count: number, proportion: number,
 *     percentage: number}>, distribution: Array, counts: Object}}
 * entropyBits إنتروبيا شانون للتوزيع؛ وصفٌ لتنوّع الحروف لا دلالة له بذاته.
 */
export function letterDistribution(texts, opts = {}) {
  const normalize = opts.normalize !== false;
  const counts = new Map();
  let total = 0;
  for (const text of textsOf(texts)) {
    for (const char of String(text).normalize("NFC")) {
      if (/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/.test(char)) {
        continue;
      }
      let letter = char;
      if (normalize) {
        if ("أإآٱ".includes(char)) letter = "ا";
        else if (char === "ى") letter = "ي";
      }
      const isArabic = /[\u0621-\u064A\u066E-\u06D3]/.test(letter);
      if (!isArabic && !(opts.includeNonArabic && /\p{L}/u.test(letter))) {
        continue;
      }
      if (!isArabic) letter = letter.toLowerCase();
      counts.set(letter, (counts.get(letter) ?? 0) + 1);
      total += 1;
    }
  }
  const letters = [...counts.entries()]
    .map(([letter, count]) => ({
      letter,
      count,
      proportion: total > 0 ? count / total : 0,
      percentage: total > 0 ? (count / total) * 100 : 0,
    }))
    .sort((x, y) => y.count - x.count || compareStrings(x.letter, y.letter));
  const entropyBits = letters.reduce(
    (sum, { proportion }) =>
      proportion > 0 ? sum - proportion * Math.log2(proportion) : sum,
    0,
  );
  return {
    total,
    distinct: letters.length,
    entropyBits,
    letters,
    distribution: letters,
    counts: Object.fromEntries(letters.map(({ letter, count }) => [letter, count])),
  };
}

const ABJAD_MASHRIQI = Object.freeze({
  "ا": 1, "ب": 2, "ج": 3, "د": 4, "ه": 5, "و": 6, "ز": 7, "ح": 8,
  "ط": 9, "ي": 10, "ك": 20, "ل": 30, "م": 40, "ن": 50, "س": 60,
  "ع": 70, "ف": 80, "ص": 90, "ق": 100, "ر": 200, "ش": 300, "ت": 400,
  "ث": 500, "خ": 600, "ذ": 700, "ض": 800, "ظ": 900, "غ": 1000,
});
const ABJAD_MAGHREBI = Object.freeze({
  "ا": 1, "ب": 2, "ج": 3, "د": 4, "ه": 5, "و": 6, "ز": 7, "ح": 8,
  "ط": 9, "ي": 10, "ك": 20, "ل": 30, "م": 40, "ن": 50, "ص": 60,
  "ع": 70, "ف": 80, "ض": 90, "ق": 100, "ر": 200, "س": 300, "ت": 400,
  "ث": 500, "خ": 600, "ذ": 700, "ظ": 800, "غ": 900, "ش": 1000,
});

/**
 * حساب الجُمّل (الأبجدية) مع تفصيل حرفي.
 * الطريقتان تختلفان في ترتيب ستة حروف وقيمها:
 *   مشرقي: س60 ص90 ش300 ض800 ظ900 غ1000
 *   مغربي: ص60 ض90 س300 ظ800 غ900 ش1000
 * اتفاقيات معلنة: الهمزات (أ إ آ ٱ ء) ألف=1، الألف المقصورة ياء=10،
 * ؤ=و=6، ئ=ي=10، والتاء المربوطة هاء=5 افتراضيًا (أو تاء=400 بخيار
 * taMarbuta:"ta"). التشكيل والتطويل والترقيم والمسافات تُتجاهل وتُسجَّل
 * في `ignored`. القيمة العددية وصفٌ حسابي؛ تساوي قيمتين لا يثبت صلة.
 *
 * @param {string} text
 * @param {"mashriqi"|"maghrebi"|"مشرقي"|"مغربي"|
 *   {method?: string, taMarbuta?: "ha"|"ta"}} [method]
 * @returns {{text: string, method: "mashriqi"|"maghrebi",
 *   methodLabel: string, total: number, value: number,
 *   letters: Array<{letter: string, normalized: string, value: number,
 *     index: number}>, ignored: Array<{char: string, index: number}>,
 *   note: string}}
 * index موضع الحرف بعدّ نقاط الترميز (code points) في النص الأصلي.
 */
export function abjadValue(text, method = "mashriqi") {
  const options = method && typeof method === "object" ? method : { method };
  const rawMethod = String(options.method ?? "mashriqi").toLowerCase();
  const aliases = {
    mashriqi: "mashriqi", eastern: "mashriqi", "مشرقي": "mashriqi",
    maghrebi: "maghrebi", western: "maghrebi", "مغربي": "maghrebi",
  };
  const resolved = aliases[rawMethod];
  if (!resolved) {
    throw new RangeError(`طريقة الجُمّل غير مدعومة: ${options.method}`);
  }
  const table = resolved === "mashriqi" ? ABJAD_MASHRIQI : ABJAD_MAGHREBI;
  const taMarbuta = options.taMarbuta ?? "ha";
  if (!["ha", "ta"].includes(taMarbuta)) {
    throw new RangeError('taMarbuta يجب أن تكون "ha" أو "ta"');
  }
  const variants = {
    "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ء": "ا",
    "ى": "ي", "ؤ": "و", "ئ": "ي",
    "ة": taMarbuta === "ta" ? "ت" : "ه",
  };
  const source = String(text ?? "").normalize("NFC");
  const letters = [];
  const ignored = [];
  let total = 0;
  let index = 0;
  for (const char of source) {
    const normalized = variants[char] ?? char;
    if (Object.hasOwn(table, normalized)) {
      const value = table[normalized];
      letters.push({ letter: char, normalized, value, index });
      total += value;
    } else {
      ignored.push({ char, index });
    }
    index += 1;
  }
  return {
    text: source,
    method: resolved,
    methodLabel: resolved === "mashriqi" ? "مشرقي" : "مغربي",
    total,
    value: total,
    letters,
    ignored,
    note:
      "الهمزات ألف، والألف المقصورة ياء، والتاء المربوطة " +
      (taMarbuta === "ta" ? "تاء=400" : "هاء=5") +
      "؛ التشكيل والترقيم والمسافات لا تدخل الحساب.",
  };
}

/* ------------------------------------------------------------------ */
/* اختبار فرضية عددية مسبقة وتصحيح قيم p                               */
/* ------------------------------------------------------------------ */

function hashSeed(seed) {
  if (typeof seed === "number" && Number.isFinite(seed)) {
    return Math.floor(Math.abs(seed)) >>> 0 || 1;
  }
  const text = String(seed ?? "1");
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0 || 1;
}

/** مولّد عشوائي حتمي البذرة (mulberry32): البذرة نفسها تعطي النتيجة نفسها. */
function seededRng(seed) {
  let state = hashSeed(seed);
  const rng = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.nextInt = (maxExclusive) => Math.floor(rng() * maxExclusive);
  rng.shuffle = (array) => {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  return rng;
}

function logGamma(x) {
  // تقريب Lanczos.
  const coefficients = [
    0.9999999999998099, 676.5203681218851, -1259.1392167224028,
    771.3234287776531, -176.6150291621406, 12.507343278686905,
    -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7,
  ];
  if (x < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  }
  const shifted = x - 1;
  let sum = coefficients[0];
  for (let i = 1; i < coefficients.length; i += 1) {
    sum += coefficients[i] / (shifted + i);
  }
  const t = shifted + coefficients.length - 1.5;
  return 0.5 * Math.log(2 * Math.PI) + (shifted + 0.5) * Math.log(t) - t +
    Math.log(sum);
}

function binomialLogPmf(k, trials, probability) {
  if (probability === 0) return k === 0 ? 0 : -Infinity;
  if (probability === 1) return k === trials ? 0 : -Infinity;
  return (
    logGamma(trials + 1) - logGamma(k + 1) - logGamma(trials - k + 1) +
    k * Math.log(probability) + (trials - k) * Math.log(1 - probability)
  );
}

function exactBinomialPValue(observed, trials, probability, alternative) {
  let sum = 0;
  const observedLogPmf = binomialLogPmf(observed, trials, probability);
  for (let k = 0; k <= trials; k += 1) {
    const logPmf = binomialLogPmf(k, trials, probability);
    const include =
      alternative === "greater" ? k >= observed
      : alternative === "less" ? k <= observed
      : logPmf <= observedLogPmf + 1e-12;
    if (include) sum += Math.exp(logPmf);
  }
  return Math.min(1, sum);
}

function normalizeAlternative(value, fallback = "two-sided") {
  const raw = String(value ?? fallback).toLowerCase();
  if (["greater", "right", "upper", "أكبر"].includes(raw)) return "greater";
  if (["less", "left", "lower", "أصغر"].includes(raw)) return "less";
  if (["two-sided", "twosided", "two_sided", "both", "ثنائي"].includes(raw)) {
    return "two-sided";
  }
  throw new RangeError(`اتجاه الاختبار غير مدعوم: ${value}`);
}

function quantile(sorted, q) {
  if (sorted.length === 0) return null;
  const position = (sorted.length - 1) * q;
  const base = Math.floor(position);
  const rest = position - base;
  return sorted[base + 1] !== undefined
    ? sorted[base] + rest * (sorted[base + 1] - sorted[base])
    : sorted[base];
}

/**
 * اختبار فرضية عددية بمحاكاة/تبديل حتمي البذرة.
 *
 * صُمّم لفرضية ونموذج صفري محددين قبل رؤية النتيجة. إن صيغت الفرضية
 * بعد ملاحظة النمط في البيانات نفسها، فالنتيجة استكشافية مهما صغرت p؛
 * والتوافق اللاحق لا يدل بذاته على قصد أو دلالة. عند إجراء اختبارات
 * متعددة مرّر كل قيم p إلى `adjustPValues`.
 *
 * النماذج المدعومة (يُختار بحسب الحقول أو `model` صراحة):
 *  1) ثنائي الحدين: { observed|successes, trials, probability }
 *     probability هي احتمال النجاح تحت الفرضية الصفرية (تُقبل أسماء
 *     p0/nullProbability، أو expectedSuccesses مع trials).
 *  2) عدّات فئات: { counts: [...], expectedProbabilities?: [...] }
 *     إحصائية مربع كاي بمحاكاة متعددة الحدود؛ الافتراضي احتمالات متساوية.
 *  3) تبديل: { values: [...], labels: [...] } أو { groupA, groupB }
 *     إحصائية فرق المتوسطين بتبديل التسميات.
 *  4) توزيع صفري جاهز: { observed, nullValues: [...] }
 *  5) محاكاة مخصصة: { observed, simulate: (rng, i) => number }
 *     rng دالة [0,1) حتمية البذرة ولها nextInt وshuffle.
 *
 * قيمة p المحاكاة تستخدم تصحيح +1: (المتطرف+1)/(المحاكاة+1)، فلا تكون
 * صفرًا أبدًا. في النموذج الثنائي تُعاد أيضًا exactPValue؛ وتعريفها
 * الثنائي الجانب بترتيب الاحتمال، بينما محاكاة الجانبين ببعد المسافة
 * عن المتوقع، فقد يختلفان قليلًا وكلاهما موثّق هنا.
 *
 * @param {object} input
 * @param {number} [input.simulations=10000]
 * @param {number|string} [input.seed=1] البذرة نفسها = النتيجة نفسها
 * @param {"two-sided"|"greater"|"less"} [input.alternative="two-sided"]
 * @param {boolean} [input.preSpecified] إقرار بأن الفرضية سابقة للبيانات
 * @param {number} [input.testsConducted] إن زاد عن 1 أُعيد تصحيح Bonferroni
 * @returns {object} فيه pValue وextremeCount وملخص التوزيع الصفري وحدود
 */
export function hypothesisTest(input = {}) {
  if (!input || typeof input !== "object") {
    throw new TypeError("اختبار الفرضية يتطلب بيانات إدخال");
  }
  const simulations = input.simulations ?? 10000;
  if (!Number.isInteger(simulations) || simulations < 1 || simulations > 1000000) {
    throw new RangeError("عدد المحاكاة يجب أن يكون عددًا صحيحًا بين 1 و1000000");
  }
  const seed = input.seed ?? 1;
  const rng = seededRng(seed);
  let alternative = normalizeAlternative(input.alternative);
  const model = input.model ?? (
    typeof input.simulate === "function" ? "simulation"
    : Array.isArray(input.nullValues) || Array.isArray(input.nullDistribution)
      ? "null-distribution"
    : Array.isArray(input.counts) ? "counts"
    : Array.isArray(input.values) || Array.isArray(input.groupA) ? "permutation"
    : input.trials !== undefined ? "binomial"
    : null
  );
  if (!model) {
    throw new TypeError(
      "حدّد نموذجًا: محاولات واحتمال، أو عدّات، أو قيم وتسميات، " +
      "أو قيم صفرية، أو دالة محاكاة",
    );
  }

  let observed;
  let expected = null;
  let center = input.center ?? null;
  let simulateOnce = null;
  let exactPValue = null;
  const details = {};
  const notes = [];

  if (model === "binomial") {
    const trials = input.trials;
    if (!Number.isInteger(trials) || trials < 1) {
      throw new RangeError("عدد المحاولات يجب أن يكون عددًا صحيحًا موجبًا");
    }
    observed = input.observed ?? input.successes;
    if (!Number.isInteger(observed) || observed < 0 || observed > trials) {
      throw new RangeError("عدد النجاحات المشاهدة يجب أن يكون عددًا صحيحًا بين صفر وعدد المحاولات");
    }
    let probability = input.probability ?? input.p0 ?? input.nullProbability;
    if (probability === undefined && input.expectedSuccesses !== undefined) {
      probability = input.expectedSuccesses / trials;
    }
    if (!(probability >= 0 && probability <= 1)) {
      throw new RangeError(
        "احتمال النجاح تحت الفرضية الصفرية مطلوب وبين صفر وواحد",
      );
    }
    expected = trials * probability;
    center = center ?? expected;
    exactPValue = exactBinomialPValue(observed, trials, probability, alternative);
    const useNormal = trials * simulations > 5000000;
    if (useNormal) {
      notes.push(
        "حجم المحاكاة كبير؛ استُخدم تقريب طبيعي مقصوص لعينات ثنائي الحدين، " +
        "واعتمد على الاحتمال الدقيق عند الحاجة إلى دقة أعلى.",
      );
    }
    simulateOnce = () => {
      if (!useNormal) {
        let successes = 0;
        for (let i = 0; i < trials; i += 1) {
          if (rng() < probability) successes += 1;
        }
        return successes;
      }
      const u1 = Math.max(rng(), Number.EPSILON);
      const u2 = rng();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      const value = Math.round(expected + z * Math.sqrt(trials * probability * (1 - probability)));
      return Math.min(trials, Math.max(0, value));
    };
    Object.assign(details, {
      trials,
      successes: observed,
      nullProbability: probability,
      observedRate: observed / trials,
      rateDifference: observed / trials - probability,
    });
  } else if (model === "counts" || model === "multinomial" || model === "chi-square") {
    const counts = input.counts;
    if (!Array.isArray(counts) || counts.length < 2 ||
        counts.some((c) => !(c >= 0) || !Number.isFinite(c))) {
      throw new RangeError("العدّات يجب أن تكون مصفوفة أعداد غير سالبة بطول اثنين فأكثر");
    }
    const total = counts.reduce((sum, c) => sum + c, 0);
    if (!(total > 0) || !Number.isInteger(total)) {
      throw new RangeError("مجموع العدّات يجب أن يكون عددًا صحيحًا موجبًا");
    }
    if (total * simulations > 50000000) {
      throw new RangeError("حجم المحاكاة كبير جدًا؛ قلّل عدد المحاكاة أو اجمع الفئات");
    }
    let probabilities = input.expectedProbabilities ?? input.probabilities ??
      counts.map(() => 1 / counts.length);
    if (!Array.isArray(probabilities) || probabilities.length !== counts.length ||
        probabilities.some((p) => !(p >= 0))) {
      throw new RangeError("الاحتمالات المتوقعة يجب أن تطابق طول العدّات وتكون غير سالبة");
    }
    const probabilitySum = probabilities.reduce((sum, p) => sum + p, 0);
    if (Math.abs(probabilitySum - 1) > 1e-6) {
      if (!input.normalizeProbabilities) {
        throw new RangeError("مجموع الاحتمالات المتوقعة يجب أن يكون واحدًا");
      }
      probabilities = probabilities.map((p) => p / probabilitySum);
      notes.push("طُبّعت الاحتمالات المتوقعة لتجمع إلى 1.");
    }
    const expectedCounts = probabilities.map((p) => p * total);
    const chiSquare = (sample) => sample.reduce((sum, value, i) => {
      const e = expectedCounts[i];
      if (e === 0) return value > 0 ? Infinity : sum;
      return sum + ((value - e) ** 2) / e;
    }, 0);
    observed = chiSquare(counts);
    expected = counts.length - 1;
    if (alternative !== "greater") {
      notes.push("إحصائية مربع كاي أحادية الجانب بطبيعتها؛ عومل الاختبار باتجاه الأكبر.");
      alternative = "greater";
    }
    const cumulative = [];
    probabilities.reduce((sum, p, i) => (cumulative[i] = sum + p), 0);
    simulateOnce = () => {
      const sample = new Array(counts.length).fill(0);
      for (let i = 0; i < total; i += 1) {
        const draw = rng();
        let bucket = cumulative.findIndex((edge) => draw < edge);
        if (bucket === -1) bucket = counts.length - 1;
        sample[bucket] += 1;
      }
      return chiSquare(sample);
    };
    Object.assign(details, {
      counts: [...counts],
      expectedProbabilities: probabilities,
      expectedCounts,
      degreesOfFreedom: counts.length - 1,
      statistic: "chiSquare",
    });
  } else if (model === "permutation") {
    let values;
    let labels;
    if (Array.isArray(input.groupA) && Array.isArray(input.groupB)) {
      values = [...input.groupA, ...input.groupB];
      labels = [
        ...input.groupA.map(() => "A"),
        ...input.groupB.map(() => "B"),
      ];
    } else {
      values = input.values;
      labels = input.labels ?? input.groups;
    }
    if (!Array.isArray(values) || !Array.isArray(labels) ||
        values.length !== labels.length || values.length < 2 ||
        values.some((v) => !Number.isFinite(v))) {
      throw new RangeError("القيم والتسميات يجب أن تتطابقا طولًا وتكون القيم منتهية");
    }
    const distinctLabels = [...new Set(labels)];
    if (distinctLabels.length !== 2) {
      throw new RangeError("اختبار التبديل يدعم مجموعتين فقط");
    }
    const [labelA, labelB] = distinctLabels;
    const meanOf = (vals, labs, label) => {
      let sum = 0;
      let count = 0;
      vals.forEach((value, i) => {
        if (labs[i] === label) { sum += value; count += 1; }
      });
      return count > 0 ? sum / count : NaN;
    };
    const difference = (labs) =>
      meanOf(values, labs, labelA) - meanOf(values, labs, labelB);
    observed = input.observed ?? difference(labels);
    if (!Number.isFinite(observed)) {
      throw new RangeError("المشاهد يجب أن يكون عددًا منتهيًا");
    }
    expected = 0;
    center = center ?? 0;
    simulateOnce = () => difference(rng.shuffle(labels));
    Object.assign(details, {
      statistic: "differenceInMeans",
      groupA: labelA,
      groupB: labelB,
      meanA: meanOf(values, labels, labelA),
      meanB: meanOf(values, labels, labelB),
      groupSizes: {
        [String(labelA)]: labels.filter((l) => l === labelA).length,
        [String(labelB)]: labels.filter((l) => l === labelB).length,
      },
    });
  } else if (model === "null-distribution") {
    observed = input.observed;
    if (!Number.isFinite(observed)) {
      throw new RangeError("المشاهد يجب أن يكون عددًا منتهيًا");
    }
  } else if (model === "simulation" || model === "custom") {
    observed = input.observed;
    if (!Number.isFinite(observed) || typeof input.simulate !== "function") {
      throw new TypeError("النموذج المخصص يتطلب قيمة مشاهدة ودالة محاكاة");
    }
    expected = input.expected ?? null;
    center = center ?? expected;
    simulateOnce = (i) => {
      const value = input.simulate(rng, i);
      if (!Number.isFinite(value)) {
        throw new TypeError("دالة المحاكاة يجب أن تعيد عددًا منتهيًا");
      }
      return value;
    };
  } else {
    throw new RangeError(`النموذج غير مدعوم: ${model}`);
  }

  let samples;
  let effectiveSimulations;
  if (model === "null-distribution") {
    samples = [...(input.nullValues ?? input.nullDistribution)];
    if (samples.length === 0 || samples.some((v) => !Number.isFinite(v))) {
      throw new RangeError("القيم الصفرية يجب أن تكون أعدادًا منتهية غير فارغة");
    }
    effectiveSimulations = samples.length;
    notes.push("استُخدم توزيع صفري ممرَّر جاهزًا؛ لم تُجرَ محاكاة جديدة.");
  } else {
    samples = new Array(simulations);
    for (let i = 0; i < simulations; i += 1) samples[i] = simulateOnce(i);
    effectiveSimulations = simulations;
  }

  const mean = samples.reduce((sum, v) => sum + v, 0) / samples.length;
  const variance = samples.reduce((sum, v) => sum + (v - mean) ** 2, 0) /
    Math.max(1, samples.length - 1);
  if (center === null) center = mean;
  const isExtreme = (value) =>
    alternative === "greater" ? value >= observed
    : alternative === "less" ? value <= observed
    : Math.abs(value - center) >= Math.abs(observed - center);
  const extremeCount = samples.filter(isExtreme).length;
  const pValue = (extremeCount + 1) / (effectiveSimulations + 1);
  const sorted = [...samples].sort((x, y) => x - y);

  const limitations = [
    "احتمال التطرف هو احتمال نتيجة بهذا التطرف أو أشد تحت النموذج الصفري المعلن؛ ليس احتمال صحة الفرضية ولا مقياسًا لأهمية النمط.",
    input.preSpecified === true
      ? "أقرّ المستدعي بأن الفرضية حُدّدت قبل رؤية البيانات؛ تبقى صحة النموذج الصفري وافتراضاته مسؤولية التصميم البحثي."
      : "لم يُقرّ بأن الفرضية سابقة للبيانات: إن صيغت بعد ملاحظة النمط فالنتيجة استكشافية، والتوافق اللاحق لا يثبت دلالة.",
    "عند تعدد الاختبارات أو البحث بين بدائل كثيرة يجب تصحيح احتمالات التطرف لتعدد الاختبارات وإلا تضخّمت الإيجابيات الكاذبة.",
    ...notes,
  ];

  const result = {
    model,
    observed,
    expected,
    alternative,
    simulations: effectiveSimulations,
    seed: model === "null-distribution" ? null : seed,
    extremeCount,
    pValue,
    exactPValue,
    simulatedMean: mean,
    simulatedStdDev: Math.sqrt(variance),
    nullQuantiles: {
      q025: quantile(sorted, 0.025),
      q25: quantile(sorted, 0.25),
      median: quantile(sorted, 0.5),
      q75: quantile(sorted, 0.75),
      q975: quantile(sorted, 0.975),
    },
    preSpecified: input.preSpecified === true,
    details,
    limitations,
  };
  if (Number.isInteger(input.testsConducted) && input.testsConducted > 1) {
    result.bonferroniAdjustedPValue = Math.min(
      1, pValue * input.testsConducted,
    );
    result.limitations.push(
      "طُبّق تصحيح بونفيروني على عدد الاختبارات المعلن؛ والتصحيح الأشمل يتطلب احتمالات التطرف كلها معًا.",
    );
  }
  return result;
}

/**
 * تصحيح قيم p للمقارنات المتعددة، مع الحفاظ على ترتيب الإدخال.
 *  - "bonferroni": ضبط خطأ الأسرة؛ محافظ خصوصًا مع اختبارات مترابطة.
 *  - "bh" (Benjamini–Hochberg): ضبط معدل الاكتشافات الكاذبة FDR.
 *  - "holm": ضبط خطأ الأسرة وأقوى من Bonferroni عمومًا.
 * التصحيح لا يحوّل بحثًا استكشافيًا واسعًا إلى تأكيد؛ يجب أن يشمل عدد
 * الاختبارات كل البدائل التي فُحصت فعلًا لا المنشورة فقط.
 *
 * @param {number[]} pValues قيم بين 0 و1
 * @param {"bonferroni"|"bh"|"holm"} [method="bh"]
 * @returns {number[]} قيم معدّلة بالترتيب الأصلي، مقصوصة عند 1
 */
export function adjustPValues(pValues, method = "bh") {
  if (!Array.isArray(pValues) ||
      pValues.some((p) => !(p >= 0 && p <= 1))) {
    throw new RangeError("احتمالات التطرف يجب أن تكون مصفوفة قيم بين صفر وواحد");
  }
  const aliases = {
    bonferroni: "bonferroni",
    bh: "bh",
    fdr: "bh",
    "benjamini-hochberg": "bh",
    benjamini_hochberg: "bh",
    holm: "holm",
  };
  const resolved = aliases[String(method).toLowerCase()];
  if (!resolved) throw new RangeError(`طريقة تصحيح غير مدعومة: ${method}`);
  const m = pValues.length;
  if (m === 0) return [];
  if (resolved === "bonferroni") {
    return pValues.map((p) => Math.min(1, p * m));
  }
  const order = pValues
    .map((p, index) => ({ p, index }))
    .sort((x, y) => x.p - y.p);
  const adjusted = new Array(m);
  if (resolved === "bh") {
    let runningMin = 1;
    for (let rank = m; rank >= 1; rank -= 1) {
      const { p, index } = order[rank - 1];
      runningMin = Math.min(runningMin, (p * m) / rank);
      adjusted[index] = Math.min(1, runningMin);
    }
  } else {
    let runningMax = 0;
    for (let rank = 1; rank <= m; rank += 1) {
      const { p, index } = order[rank - 1];
      runningMax = Math.max(runningMax, p * (m - rank + 1));
      adjusted[index] = Math.min(1, runningMax);
    }
  }
  return adjusted;
}

/* ------------------------------------------------------------------ */
/* مسح الاستكشاف                                                       */
/* ------------------------------------------------------------------ */

function surahKeyOf(item) {
  if (item.surah !== null) return String(item.surah);
  const match = /^(\d+):\d+$/.exec(item.ref);
  return match ? match[1] : null;
}

function rareEntries(counts, rareMaxCount, limit, maxRefs) {
  return [...counts.values()]
    .filter((entry) => entry.count <= rareMaxCount)
    .sort((x, y) =>
      x.count - y.count ||
      x.refs.size - y.refs.size ||
      compareStrings(x.value, y.value)
    )
    .slice(0, limit)
    .map((entry) => ({
      form: entry.value,
      value: entry.value,
      type: entry.type,
      count: entry.count,
      verseCount: entry.refs.size,
      refs: [...entry.refs].slice(0, maxRefs),
      refCount: entry.refs.size,
    }));
}

/**
 * مسح استكشافي للمدونة: اقترانات لفظية قوية، وصيغ/ألفاظ نادرة، وعلاقات
 * مختصرة بين السور (تشابه بصماتها المميزة)، مرتبة بقوة الدليل الوصفي
 * مع شواهد وحدود صريحة.
 *
 * هذا المسح مولِّد فرضيات لا مختبِرها: لا تُحسب فيه قيم p، و«قوة
 * الدليل» ترتيب وصفي (log-likelihood للاقترانات). كل نمط يظهر هنا
 * اكتُشف بعد فحص البيانات، فلا يجوز ادعاء دلالته من التوافق اللاحق؛
 * التأكيد يتطلب فرضية مسبقة ونموذجًا صفريًا وتصحيحًا للمقارنات
 * المتعددة (عدد الأزواج الممكنة مُعاد في multipleTesting لهذا الغرض).
 *
 * @param {Array} verses
 * @param {*|object} [morphOrOptions] بيانات صرفية أو كائن خيارات
 * @param {{limit?: number, cooccurrenceLimit?: number, rareLimit?: number,
 *   surahRelationLimit?: number, minFrequency?: number,
 *   minCooccurrence?: number, maxDocumentFrequencyRatio?: number,
 *   rareMaxCount?: number, maxRefs?: number, excludeStopwords?: boolean,
 *   stopwords?: Iterable<string>, fingerprintSize?: number,
 *   minSharedDistinctive?: number}} [maybeOptions]
 * @returns {object} أقسام strongCooccurrences وrareForms وrareRoots
 *   وrareLemmas وsurahRelations، مع summary وmultipleTesting وlimitations
 */
export function discoveryScan(verses, morphOrOptions, maybeOptions) {
  let morph = null;
  let opts = {};
  const optionKeys = [
    "morph", "limit", "cooccurrenceLimit", "rareLimit", "surahRelationLimit",
    "minFrequency", "minCooccurrence", "maxDocumentFrequencyRatio",
    "rareMaxCount", "maxRefs", "excludeStopwords", "stopwords",
    "fingerprintSize", "minSharedDistinctive", "normalize",
    "foldTaMarbuta", "maxTokensPerVerseForPairs",
  ];
  if (
    morphOrOptions && typeof morphOrOptions === "object" &&
    !Array.isArray(morphOrOptions) && !(morphOrOptions instanceof Map) &&
    optionKeys.some((key) => key in morphOrOptions)
  ) {
    opts = morphOrOptions;
    morph = opts.morph ?? null;
  } else {
    morph = morphOrOptions ?? null;
    opts = maybeOptions ?? {};
    if (opts.morph && !morph) morph = opts.morph;
  }

  const corpus = prepareCorpus(verses, { ...opts, morph });
  const totalVerses = corpus.length;
  const maxRefs = opts.maxRefs ?? 10;
  const minFrequency = opts.minFrequency ?? 3;
  const minCooccurrence = opts.minCooccurrence ?? 3;
  const rareMaxCount = opts.rareMaxCount ?? 2;
  const maxDocumentFrequency = Math.max(
    minFrequency,
    Math.floor(totalVerses * (opts.maxDocumentFrequencyRatio ?? 0.5)),
  );
  const maxTokensPerVerse = opts.maxTokensPerVerseForPairs ?? 60;

  const stopwords = new Set();
  if (opts.excludeStopwords !== false) {
    for (const word of DEFAULT_STOPWORDS) {
      stopwords.add(normalizeArabicToken(word, opts));
    }
  }
  if (opts.stopwords) {
    for (const word of opts.stopwords) {
      stopwords.add(normalizeArabicToken(word, opts));
    }
  }

  // تكرارات الألفاظ: ورودًا وحضورًا في الآيات.
  const tokenCounts = new Map();
  let totalTokens = 0;
  for (const item of corpus) {
    totalTokens += item.tokens.length;
    for (const token of item.tokens) {
      let entry = tokenCounts.get(token);
      if (!entry) {
        entry = {
          type: "token", value: token, count: 0,
          documentFrequency: 0, refs: new Set(),
        };
        tokenCounts.set(token, entry);
      }
      entry.count += 1;
    }
    for (const token of item.tokenSet) {
      const entry = tokenCounts.get(token);
      entry.documentFrequency += 1;
      entry.refs.add(item.ref);
    }
  }

  // أزواج الاقتران بين ألفاظ مؤهلة (تكرار كافٍ وليست شائعة جدًا).
  const eligible = new Set(
    [...tokenCounts.values()]
      .filter((entry) =>
        entry.documentFrequency >= minFrequency &&
        entry.documentFrequency <= maxDocumentFrequency &&
        !stopwords.has(entry.value))
      .map((entry) => entry.value),
  );
  const pairCounts = new Map();
  let truncatedVerses = 0;
  for (const item of corpus) {
    let tokens = [...item.tokenSet].filter((token) => eligible.has(token));
    if (tokens.length > maxTokensPerVerse) {
      truncatedVerses += 1;
      tokens = tokens
        .sort((x, y) =>
          tokenCounts.get(x).documentFrequency -
            tokenCounts.get(y).documentFrequency ||
          compareStrings(x, y))
        .slice(0, maxTokensPerVerse);
    }
    tokens.sort(compareStrings);
    for (let i = 0; i < tokens.length; i += 1) {
      for (let j = i + 1; j < tokens.length; j += 1) {
        const key = `${tokens[i]}\u0000${tokens[j]}`;
        let pair = pairCounts.get(key);
        if (!pair) {
          pair = { termA: tokens[i], termB: tokens[j], count: 0, refs: [] };
          pairCounts.set(key, pair);
        }
        pair.count += 1;
        if (pair.refs.length < maxRefs) pair.refs.push(item.ref);
      }
    }
  }
  const strongCooccurrences = [];
  for (const pair of pairCounts.values()) {
    if (pair.count < minCooccurrence) continue;
    const stats = contingencyStats(
      totalVerses,
      tokenCounts.get(pair.termA).documentFrequency,
      tokenCounts.get(pair.termB).documentFrequency,
      pair.count,
    );
    if (!(stats.lift > 1)) continue; // اقترانات موجبة فقط
    strongCooccurrences.push({
      termA: pair.termA,
      termB: pair.termB,
      count: pair.count,
      documentFrequencyA: tokenCounts.get(pair.termA).documentFrequency,
      documentFrequencyB: tokenCounts.get(pair.termB).documentFrequency,
      expected: stats.expected.both,
      pmi: stats.pmi,
      normalizedPmi: stats.normalizedPmi,
      logLikelihood: stats.logLikelihood,
      evidenceScore: stats.logLikelihood,
      jaccard: stats.jaccard,
      lift: stats.lift,
      refs: pair.refs,
      refCount: pair.count,
    });
  }
  strongCooccurrences.sort((x, y) =>
    y.evidenceScore - x.evidenceScore ||
    (y.pmi ?? -Infinity) - (x.pmi ?? -Infinity) ||
    y.count - x.count ||
    compareStrings(x.termA, y.termA) ||
    compareStrings(x.termB, y.termB)
  );

  // النادر: صيغ سطحية دائمًا، وجذور/لِمّات عند توفر الصرف.
  const rareLimit = opts.rareLimit ?? opts.limit ?? 20;
  const rareForms = rareEntries(tokenCounts, rareMaxCount, rareLimit, maxRefs);
  let rareRoots = [];
  let rareLemmas = [];
  if (morph) {
    const rootCounts = new Map();
    const lemmaCounts = new Map();
    const addFeature = (map, type, value, ref) => {
      if (!value) return;
      let entry = map.get(value);
      if (!entry) {
        entry = { type, value, count: 0, refs: new Set() };
        map.set(value, entry);
      }
      entry.count += 1;
      entry.refs.add(ref);
    };
    for (const item of corpus) {
      for (const entry of item.morphEntries) {
        addFeature(rootCounts, "root", entry.root, item.ref);
        addFeature(lemmaCounts, "lemma", entry.lemma, item.ref);
      }
    }
    rareRoots = rareEntries(rootCounts, rareMaxCount, rareLimit, maxRefs);
    rareLemmas = rareEntries(lemmaCounts, rareMaxCount, rareLimit, maxRefs);
  }

  // علاقات السور: تشابه جيب التمام بين بصمات مميزة (z موجبة) لكل سورة.
  const surahGroups = new Map();
  for (const item of corpus) {
    const key = surahKeyOf(item);
    if (key === null) continue;
    if (!surahGroups.has(key)) surahGroups.set(key, []);
    surahGroups.get(key).push(item);
  }
  const surahRelations = [];
  if (surahGroups.size >= 2) {
    const featureMode = morph ? "both" : "token";
    const globalStats = featureCounts(corpus, featureMode);
    const fingerprintSize = opts.fingerprintSize ?? 25;
    const fingerprints = new Map();
    for (const [surah, items] of surahGroups) {
      const inStats = featureCounts(items, featureMode);
      const minCount = items.length >= 20 ? 2 : 1;
      const scored = [];
      for (const [key, entry] of inStats.counts) {
        if (entry.count < minCount) continue;
        const globalCount = globalStats.counts.get(key)?.count ?? entry.count;
        const totalIn = inStats.totalsByType[entry.type];
        const totalOut = globalStats.totalsByType[entry.type] - totalIn;
        const { logOdds, zScore } = logOddsScore(
          entry.count, totalIn, globalCount - entry.count, totalOut, 0.5,
        );
        if (zScore > 0) {
          scored.push({ key, type: entry.type, value: entry.value, logOdds, zScore });
        }
      }
      scored.sort((x, y) => y.zScore - x.zScore || compareStrings(x.key, y.key));
      fingerprints.set(
        surah,
        new Map(scored.slice(0, fingerprintSize).map((f) => [f.key, f])),
      );
    }
    const surahKeys = [...surahGroups.keys()].sort(
      (x, y) => Number(x) - Number(y) || compareStrings(x, y),
    );
    const minShared = opts.minSharedDistinctive ?? 1;
    for (let i = 0; i < surahKeys.length; i += 1) {
      for (let j = i + 1; j < surahKeys.length; j += 1) {
        const a = fingerprints.get(surahKeys[i]);
        const b = fingerprints.get(surahKeys[j]);
        if (!a.size || !b.size) continue;
        let dot = 0;
        let normA = 0;
        let normB = 0;
        const shared = [];
        for (const feature of a.values()) normA += feature.zScore ** 2;
        for (const feature of b.values()) normB += feature.zScore ** 2;
        for (const [key, featureA] of a) {
          const featureB = b.get(key);
          if (!featureB) continue;
          dot += featureA.zScore * featureB.zScore;
          shared.push({
            type: featureA.type,
            value: featureA.value,
            zScoreA: featureA.zScore,
            zScoreB: featureB.zScore,
          });
        }
        if (shared.length < minShared || dot <= 0) continue;
        shared.sort((x, y) =>
          Math.min(y.zScoreA, y.zScoreB) - Math.min(x.zScoreA, x.zScoreB) ||
          compareStrings(x.value, y.value));
        surahRelations.push({
          surahA: surahKeys[i],
          surahB: surahKeys[j],
          score: dot / Math.sqrt(normA * normB),
          sharedDistinctive: shared.slice(0, 10),
          sharedCount: shared.length,
          method:
            "تشابه جيب التمام بين أعلى العناصر المميزة إحصائيًا في كل سورة",
        });
      }
    }
    surahRelations.sort((x, y) =>
      y.score - x.score ||
      y.sharedCount - x.sharedCount ||
      compareStrings(x.surahA, y.surahA) ||
      compareStrings(x.surahB, y.surahB)
    );
  }

  const possiblePairs = (eligible.size * (eligible.size - 1)) / 2;
  const limitedCooccurrences = applyLimit(
    strongCooccurrences, opts.cooccurrenceLimit ?? opts.limit, 20,
  );
  const limitedSurahRelations = applyLimit(
    surahRelations, opts.surahRelationLimit ?? opts.limit, 10,
  );
  return {
    summary: {
      totalVerses,
      totalTokens,
      distinctTokens: tokenCounts.size,
      eligibleTerms: eligible.size,
      surahs: surahGroups.size,
      truncatedVerses,
      hasMorphology: Boolean(morph),
    },
    strongCooccurrences: limitedCooccurrences,
    cooccurrences: limitedCooccurrences,
    rareForms,
    rareRoots,
    rareLemmas,
    surahRelations: limitedSurahRelations,
    multipleTesting: {
      eligibleTerms: eligible.size,
      possiblePairs,
      observedPairs: pairCounts.size,
      note:
        "عدد الأزواج الممكنة هو حجم فضاء البحث الذي ظهرت منه الاقترانات " +
        "الأقوى؛ أي اختبار لاحق يجب أن يصحّح لهذا الحجم لا لعدد النتائج المعروضة فقط.",
    },
    limitations: [
      "مسح استكشافي مولِّد للفرضيات: لا احتمالات دلالة هنا، ولا دلالة تُستنتج من توافق لاحق بعد فحص البيانات نفسها.",
      "الاقتران على مستوى الآية بعد التطبيع، واستُبعدت كلمات الربط الشائعة افتراضيًا؛ ليس تحليلًا تركيبيًا أو دلاليًا.",
      "الندرة وصفٌ للتكرار فقط؛ اللفظ النادر ليس بالضرورة مميزًا أو مقصودًا، وترتيب النادر أبجدي عند تساوي العدّ.",
      "علاقات السور مبنية على أعلى عناصر البصمة فقط؛ تشابه البصمة قرينة لعرض الشواهد لا إثبات صلة موضوعية.",
      ...(truncatedVerses > 0
        ? [`قُصّت ألفاظ ${truncatedVerses} آية طويلة عند عدّ الأزواج إلى الأندر ${maxTokensPerVerse} لفظًا مؤهلًا.`]
        : []),
      ...(morph
        ? ["الجذور واللِمّات النادرة رهينة بتغطية الفهرس الصرفي الممرَّر ودقته."]
        : ["بلا بيانات صرفية: النادر والبصمات على الألفاظ السطحية المطبّعة فقط."]),
    ],
  };
}
