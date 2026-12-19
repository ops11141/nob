// research-core.js — نواة بحث قرآني مستقلة لمشروع «مِشكاة».
//
// وحدة ES module نقية: بلا DOM وبلا أي اعتماد خارجي، تعمل في المتصفح وNode.
// الواجهة العامة:
//   REVELATION_ORDER          ترتيب نزول السور (انظر التنبيه أدناه)
//   REVELATION_ORDER_NOTE     نص التنبيه المرافق للترتيب لعرضه في الواجهة
//   revelationRank(surah)     رتبة السورة في ترتيب النزول (1..114) أو null
//   normalizeArabic(text)     تطبيع لفظي للمطابقة (إزالة التشكيل وتوحيد الصور)
//   parseQuery(query)         تحليل لغة الاستعلام إلى بنية منظمة
//   searchVerses(verses, morph, query)  تنفيذ البحث وإرجاع النتائج والعدّ
//
// لغة الاستعلام (الشروط الموجبة كلها AND داخل الآية الواحدة):
//   كلمة                       لفظ مطابق بعد التطبيع
//   root:سلخ  | جذر:سلخ       جميع مشتقات الجذر من الفهرس الصرفي
//                              (يقبل أيضًا رمز الفهرس مباشرة root:slx،
//                               أو لفظًا قرآنيًا يُستنتج جذره إن كان وحيدًا)
//   lemma:نسلخ                صيغة/أصل الكلمة من فهرس lemmaIndex
//   phrase:"الحمد لله" | عبارة:"..."   عبارة متتابعة (أو "..." وحدها)
//   الليل ~5 النهار | قرب:الليل~5النهار | near:...   قرب داخل الآية
//   -كلمة | لا:كلمة           نفي (يقبل -root:سلخ و-عبارة:"..." أيضًا)
//   surah:2 | سورة:البقرة | سورة:2 | سورة:"آل عمران"
//   ayah:2:255 | آية:2:255    (وآية:255 وحدها تعني رقم الآية في أي سورة)
//   range:2:255-257 | نطاق:2:255-3:10 | 2:255-257   نطاق آيات
//   range:2-3                 نطاق سور
//   makki | madani | مكي | مدني | مكية | مدنية
//   revelation:1-10 | نزول:1-10 | نزول:5   رتبة في ترتيب النزول المشهور
// الأرقام العربية المشرقية (٠١٢٣…) والمغربية مقبولة في كل المواضع.
//
// بيانات البحث المتوقعة:
//   verses = [{ index, number, surah: { number, name_ar, revelation },
//               words: [...], text, start? }]
//   morph  = { rootIndex: { slx: [globalWordIndex, ...] },
//              lemmaIndex: { "...": [globalWordIndex, ...] } }
// فهارس morph عالمية على مستوى كلمات المصحف كله. تُحسب بداية كل آية
// تراكميًا من أطوال words بترتيب verses المُعطى، ما لم تحمل الآية حقل
// start صريحًا (عند تمرير جزء من المصحف). لذلك مرّر الآيات بترتيب المصحف
// من أوله، أو زوّد كل آية بـ start الصحيح.

// ---------------------------------------------------------------------------
// ترتيب النزول
// ---------------------------------------------------------------------------

/**
 * تنبيه منهجي: هذا هو ترتيب النزول «المشهور» المتداول في جداول ترتيب النزول
 * (وهو الترتيب المعتمد في بيانات Tanzil الوصفية)، وهو رواية مشهورة لا حسم
 * قطعي؛ فقد اختلف العلماء في مواضع سور وآيات، وكثير من السور نزلت منجّمة
 * فلا يعبّر رقم واحد عن تاريخ كل آية فيها. يُستخدم هنا أداةَ بحث وفرز
 * تقريبية، ولا يُقدَّم على أنه ترتيب محسوم.
 */
export const REVELATION_ORDER_NOTE =
  "ترتيب النزول المعتمد هنا هو الرواية المشهورة المتداولة في جداول ترتيب النزول، " +
  "وهي ليست حسمًا قطعيًا؛ اختلف العلماء في مواضع، ونزلت سور كثيرة منجّمة. " +
  "يُستخدم للبحث والفرز التقريبي فقط.";

/**
 * أرقام السور مرتبة بحسب الرواية المشهورة لترتيب النزول:
 * REVELATION_ORDER[0] أول سورة نزلت (العلق 96)، والأخيرة النصر (110).
 * انظر REVELATION_ORDER_NOTE لحدود الاعتماد على هذا الترتيب.
 */
export const REVELATION_ORDER = Object.freeze([
  96, 68, 73, 74, 1, 111, 81, 87, 92, 89, 93, 94, 103, 100, 108, 102, 107,
  109, 105, 113, 114, 112, 53, 80, 97, 91, 85, 95, 106, 101, 75, 104, 77, 50,
  90, 86, 54, 38, 7, 72, 36, 25, 35, 19, 20, 56, 26, 27, 28, 17, 10, 11, 12,
  15, 6, 37, 31, 34, 39, 40, 41, 42, 43, 44, 45, 46, 51, 88, 18, 16, 71, 14,
  21, 23, 32, 52, 67, 69, 70, 78, 79, 82, 84, 30, 29, 83,
  // من هنا تبدأ السور المدنية في هذه الرواية (البقرة أولها).
  2, 8, 3, 33, 60, 4, 99, 57, 47, 13, 55, 76, 65, 98, 59, 24, 22, 63, 58, 49,
  66, 64, 61, 62, 48, 5, 9, 110,
]);

const REVELATION_RANK = new Map(REVELATION_ORDER.map((surah, i) => [surah, i + 1]));

/** رتبة السورة في ترتيب النزول المشهور (1..114)، أو null لرقم غير صالح. */
export function revelationRank(surahNumber) {
  return REVELATION_RANK.get(Number(surahNumber)) ?? null;
}

// أسماء السور بترتيب المصحف، لحلّ سورة:البقرة إلى رقم حتى قبل تحميل النص.
const SURAH_NAMES = (
  "الفاتحة البقرة آل_عمران النساء المائدة الأنعام الأعراف الأنفال التوبة يونس " +
  "هود يوسف الرعد إبراهيم الحجر النحل الإسراء الكهف مريم طه الأنبياء الحج " +
  "المؤمنون النور الفرقان الشعراء النمل القصص العنكبوت الروم لقمان السجدة " +
  "الأحزاب سبأ فاطر يس الصافات ص الزمر غافر فصلت الشورى الزخرف الدخان " +
  "الجاثية الأحقاف محمد الفتح الحجرات ق الذاريات الطور النجم القمر الرحمن " +
  "الواقعة الحديد المجادلة الحشر الممتحنة الصف الجمعة المنافقون التغابن " +
  "الطلاق التحريم الملك القلم الحاقة المعارج نوح الجن المزمل المدثر القيامة " +
  "الإنسان المرسلات النبأ النازعات عبس التكوير الانفطار المطففين الانشقاق " +
  "البروج الطارق الأعلى الغاشية الفجر الشمس الليل الضحى الشرح التين العلق " +
  "القدر البينة الزلزلة العاديات القارعة التكاثر العصر الهمزة الفيل قريش " +
  "الماعون الكوثر الكافرون النصر المسد الإخلاص الفلق الناس"
).split(" ").map((name) => name.replace(/_/g, " "));

// ---------------------------------------------------------------------------
// التطبيع والترميز الصرفي
// ---------------------------------------------------------------------------

const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g;

/**
 * تطبيع لفظي للمطابقة: إزالة التشكيل وعلامات الوقف القرآنية والتطويل،
 * وتوحيد صور الألف (أ إ آ ٱ ← ا)، والياء المقصورة (ى ← ي)،
 * والهمزة على واو/ياء (ؤ ← و، ئ ← ي)، والتاء المربوطة (ة ← ه).
 * حالة خاصة: «ٱلَّيْل» في الرسم العثماني بلام واحدة مشددة، فتُفكّ إلى
 * «الليل» بالإملاء المعتاد حتى يطابقها بحث المستخدم.
 * لا يغيّر هذا التطبيع النص المعروض؛ يُستخدم للمقارنة فقط.
 */
export function normalizeArabic(text) {
  return String(text ?? "")
    .normalize("NFC")
    .replace(/([ٱا])ل[ً-ٕ]*ّي/g, "$1للي")
    .replace(MARKS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

// إزالة التشكيل فقط مع إبقاء صور الحروف (ة، ى، ء...) كما هي، لأن ترميز
// الفهرس الصرفي يميّز بينها.
function stripMarks(text) {
  return String(text ?? "").normalize("NFC").replace(MARKS, "").trim();
}

// تحويل الحروف العربية إلى رموز فهرس الجذور (Buckwalter كما في
// research-tools.js وفهرس Quranic Arabic Corpus):
// غ=g خ=x ش=$ ص=S ض=D ط=T ظ=Z ع=E ذ=* ث=v ح=H ء=' ا=A ى=Y ة=p ...
const ARABIC_TO_CODE = {
  "ء": "'", "ا": "A", "ب": "b", "ت": "t", "ث": "v", "ج": "j", "ح": "H",
  "خ": "x", "د": "d", "ذ": "*", "ر": "r", "ز": "z", "س": "s", "ش": "$",
  "ص": "S", "ض": "D", "ط": "T", "ظ": "Z", "ع": "E", "غ": "g", "ف": "f",
  "ق": "q", "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h", "و": "w",
  "ي": "y", "ى": "Y", "ة": "p", "ؤ": "&", "ئ": "}", "أ": ">", "إ": "<",
  "آ": "|", "ٱ": "{",
};

function arabicToCode(text) {
  return [...stripMarks(text)].map((ch) => ARABIC_TO_CODE[ch] ?? "").join("");
}

// عكس التحويل لعرض رموز الفهرس على المستخدم بحروف عربية دائمًا؛
// لا يجوز أن يظهر رمز Buckwalter خام في سبب مطابقة أو تحذير.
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

// هيكل صامت (consonantal skeleton) لمطابقة lemma: مفاتيح lemmaIndex تحمل
// الحركات والشدة برموز Buckwalter (مثل {ll~ah و{nsalaxa)، فتُحذف الحركات
// وتُوحَّد صور الهمزة والألف والتاء المربوطة والياء المقصورة في الطرفين،
// فيطابق lemma:الله مفتاح {ll~ah وlemma:انسلخ مفتاح {nsalaxa.
function lemmaSkeleton(code) {
  return code
    .replace(/`/g, "A") // الألف الخنجرية في مفاتيح الفهرس (kita`b = كتاب)
    .replace(/[aiuoFNK~^#,._-]/g, "")
    .replace(/[{|]/g, "A")
    .replace(/[><]/g, "'")
    .replace(/&/g, "w")
    .replace(/}/g, "y")
    .replace(/Y/g, "y")
    .replace(/p/g, "h");
}

function toLatinDigits(text) {
  return String(text)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
}

// ---------------------------------------------------------------------------
// تحليل الاستعلام
// ---------------------------------------------------------------------------

const PREFIXES = new Map([
  ["root", "root"], ["جذر", "root"],
  ["lemma", "lemma"], ["أصل", "lemma"], ["اصل", "lemma"], ["صيغة", "lemma"], ["صيغه", "lemma"],
  ["phrase", "phrase"], ["عبارة", "phrase"], ["عباره", "phrase"],
  ["surah", "surah"], ["سورة", "surah"], ["سوره", "surah"],
  ["ayah", "ayah"], ["آية", "ayah"], ["اية", "ayah"], ["آيه", "ayah"],
  ["range", "range"], ["نطاق", "range"], ["مدى", "range"], ["مدي", "range"],
  ["revelation", "revelation"], ["نزول", "revelation"], ["ترتيب", "revelation"],
  ["type", "type"], ["نوع", "type"],
  ["near", "near"], ["قرب", "near"],
  ["not", "not"], ["لا", "not"], ["نفي", "not"],
]);

const TYPE_WORDS = new Map([
  ["makki", "makki"], ["meccan", "makki"], ["مكي", "makki"], ["مكية", "makki"], ["مكيه", "makki"],
  ["madani", "madani"], ["medinan", "madani"], ["مدني", "madani"], ["مدنية", "madani"], ["مدنيه", "madani"],
]);

function unquote(value) {
  const v = value.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("«") && v.endsWith("»"))) {
    return v.slice(1, -1).trim();
  }
  return v;
}

// تقسيم الاستعلام إلى رموز مع احترام العبارات المقتبسة، مثل:
// phrase:"الحمد لله" أو -"..." أو سورة:"آل عمران" أو كلمة عادية.
function tokenize(query) {
  const tokens = [];
  const re = /-?(?:[^\s"«»]+(?:"[^"]*"|«[^»]*»)?|"[^"]*"|«[^»]*»)/g;
  let m;
  while ((m = re.exec(query)) !== null) tokens.push(m[0]);
  return tokens;
}

function wordTerm(value) {
  return { type: "word", value, normalized: normalizeArabic(value) };
}

function phraseTerm(value) {
  const words = value.split(/\s+/).map(normalizeArabic).filter(Boolean);
  return { type: "phrase", value, words };
}

function surahNumberByName(name) {
  const target = normalizeArabic(String(name).replace(/_/g, " "));
  const idx = SURAH_NAMES.findIndex((n) => {
    const nn = normalizeArabic(n);
    return nn === target || nn.replace(/^ال/, "") === target.replace(/^ال/, "");
  });
  return idx >= 0 ? idx + 1 : null;
}

// تحويل رمز واحد (بلا ~) إلى شرط أو مرشّح، وإضافته إلى البنية.
// negated: الشرط منفيّ فيذهب إلى negations بدل terms/filters.
function addToken(parsed, rawToken, negated) {
  let token = rawToken;
  if (token.startsWith("-") && token.length > 1) {
    negated = true;
    token = token.slice(1);
  }
  if (!token) return;

  // عبارة مقتبسة وحدها
  if (/^["«]/.test(token)) {
    const term = phraseTerm(unquote(token));
    if (term.words.length) (negated ? parsed.negations : parsed.terms).push(term);
    return;
  }

  const colon = token.indexOf(":");
  const prefix = colon > 0 ? PREFIXES.get(normalizeArabic(token.slice(0, colon)).toLowerCase()) ??
    PREFIXES.get(token.slice(0, colon).toLowerCase()) : undefined;

  if (prefix === undefined) {
    // مرجع آية أو نطاق بلا بادئة: 2:255 أو 2:255-257 أو 2:255-3:10
    const bare = toLatinDigits(token);
    if (/^\d+:\d+(?:-\d+(?::\d+)?)?$/.test(bare)) {
      addToken(parsed, (bare.includes("-") ? "range:" : "ayah:") + bare, negated);
      return;
    }
    const type = TYPE_WORDS.get(normalizeArabic(token).toLowerCase()) ??
      TYPE_WORDS.get(token.toLowerCase());
    if (type && !negated) {
      parsed.filters.revelationTypes.push(type);
      return;
    }
    if (colon > 0 && /^[^\d]/.test(token)) {
      parsed.warnings.push(`بادئة غير معروفة في «${token}»؛ عوملت كلمةً عادية.`);
    }
    (negated ? parsed.negations : parsed.terms).push(wordTerm(token));
    return;
  }

  const value = unquote(token.slice(colon + 1));
  if (!value) {
    parsed.warnings.push(`قيمة فارغة بعد «${token.slice(0, colon)}:».`);
    return;
  }

  switch (prefix) {
    case "not":
      // لا:كلمة أو لا:root:سلخ أو لا:"عبارة"
      addToken(parsed, value, true);
      return;
    case "near":
      // قرب:الليل~5النهار — يُفكّ في مرحلة الرموز، وهنا احتياطًا
      addNearExpression(parsed, value, negated);
      return;
    case "root":
    case "lemma": {
      const term = { type: prefix, value, normalized: normalizeArabic(value) };
      (negated ? parsed.negations : parsed.terms).push(term);
      return;
    }
    case "phrase": {
      const term = phraseTerm(value);
      if (term.words.length) (negated ? parsed.negations : parsed.terms).push(term);
      return;
    }
    case "type": {
      const type = TYPE_WORDS.get(normalizeArabic(value).toLowerCase()) ??
        TYPE_WORDS.get(value.toLowerCase());
      if (type && !negated) parsed.filters.revelationTypes.push(type);
      else parsed.warnings.push(`نوع نزول غير مفهوم: «${value}» (استخدم مكي/مدني).`);
      return;
    }
    case "surah": {
      if (negated) { parsed.warnings.push("نفي مرشّح السورة غير مدعوم؛ تجاهلناه."); return; }
      const v = toLatinDigits(value).replace(/_/g, " ");
      if (/^\d+$/.test(v)) {
        parsed.filters.surahs.push({ number: Number(v), name: null });
      } else {
        const name = normalizeArabic(v);
        const idx = SURAH_NAMES.findIndex((n) => {
          const nn = normalizeArabic(n);
          return nn === name || nn.replace(/^ال/, "") === name.replace(/^ال/, "");
        });
        parsed.filters.surahs.push({ number: idx >= 0 ? idx + 1 : null, name: v });
        if (idx < 0) parsed.warnings.push(`اسم سورة غير معروف: «${v}»؛ سيُطابَق مع أسماء السور في البيانات.`);
      }
      return;
    }
    case "ayah": {
      if (negated) { parsed.warnings.push("نفي مرشّح الآية غير مدعوم؛ تجاهلناه."); return; }
      const v = toLatinDigits(value);
      const m = v.match(/^(?:(\d+):)?(\d+)$/);
      const named = v.match(/^(.+?):(\d+)$/);
      const namedSurah = named && !/^\d+$/.test(named[1]) ? surahNumberByName(named[1]) : null;
      if (m) parsed.filters.ayahs.push({ surah: m[1] ? Number(m[1]) : null, ayah: Number(m[2]) });
      else if (namedSurah) parsed.filters.ayahs.push({ surah: namedSurah, ayah: Number(named[2]) });
      else parsed.warnings.push(`مرجع آية غير مفهوم: «${value}» (مثال: آية:البقرة:255).`);
      return;
    }
    case "range": {
      if (negated) { parsed.warnings.push("نفي النطاق غير مدعوم؛ تجاهلناه."); return; }
      const v = toLatinDigits(value).replace(/[–—]/g, "-");
      const namedRange = v.match(/^(.+?):(\d+)-(\d+)$/);
      const namedSurah = namedRange && !/^\d+$/.test(namedRange[1])
        ? surahNumberByName(namedRange[1]) : null;
      if (namedSurah) {
        parsed.filters.ranges.push({
          from: { surah: namedSurah, ayah: +namedRange[2] },
          to: { surah: namedSurah, ayah: +namedRange[3] },
        });
        return;
      }
      let m = v.match(/^(\d+):(\d+)-(\d+):(\d+)$/);
      if (m) {
        parsed.filters.ranges.push({
          from: { surah: +m[1], ayah: +m[2] }, to: { surah: +m[3], ayah: +m[4] },
        });
        return;
      }
      m = v.match(/^(\d+):(\d+)-(\d+)$/);
      if (m) {
        parsed.filters.ranges.push({
          from: { surah: +m[1], ayah: +m[2] }, to: { surah: +m[1], ayah: +m[3] },
        });
        return;
      }
      m = v.match(/^(\d+)-(\d+)$/);
      if (m) {
        // نطاق سور: range:2-3
        parsed.filters.ranges.push({
          from: { surah: +m[1], ayah: null }, to: { surah: +m[2], ayah: null },
        });
        return;
      }
      parsed.warnings.push(`نطاق غير مفهوم: «${value}» (اكتب اسم السورة ورقمي الآيتين، مثال: نطاق:البقرة:250-260).`);
      return;
    }
    case "revelation": {
      if (negated) { parsed.warnings.push("نفي مرشّح النزول غير مدعوم؛ تجاهلناه."); return; }
      const v = toLatinDigits(value).replace(/[–—]/g, "-");
      const m = v.match(/^(\d+)(?:-(\d+))?$/);
      if (m) {
        const from = Number(m[1]);
        const to = m[2] ? Number(m[2]) : from;
        parsed.filters.revelationRanks.push({ from: Math.min(from, to), to: Math.max(from, to) });
      } else {
        parsed.warnings.push(`رتبة نزول غير مفهومة: «${value}» (مثال: نزول:1-10).`);
      }
      return;
    }
  }
}

// طرفا القرب: كل طرف كلمة عادية أو root:/lemma: (لا عبارات ولا مرشّحات).
function nearOperand(token) {
  const colon = token.indexOf(":");
  if (colon > 0) {
    const prefix = PREFIXES.get(token.slice(0, colon).toLowerCase()) ??
      PREFIXES.get(normalizeArabic(token.slice(0, colon)));
    if (prefix === "root" || prefix === "lemma") {
      const value = unquote(token.slice(colon + 1));
      return { type: prefix, value, normalized: normalizeArabic(value) };
    }
  }
  return wordTerm(unquote(token));
}

function addNearExpression(parsed, expression, negated) {
  const m = toLatinDigits(expression).match(/^(.+?)~(\d*)(.+)$/);
  if (!m) {
    parsed.warnings.push(`صيغة قرب غير مفهومة: «${expression}» (مثال: الليل ~5 النهار).`);
    return;
  }
  const near = {
    type: "near",
    left: nearOperand(m[1].trim()),
    right: nearOperand(m[3].trim()),
    distance: m[2] ? Number(m[2]) : 5,
  };
  (negated ? parsed.negations : parsed.proximity).push(near);
}

/**
 * تحليل لغة الاستعلام إلى بنية:
 * {
 *   raw,
 *   terms:      [{type:"word"|"root"|"lemma", value, normalized}
 *                | {type:"phrase", value, words:[normalized,...]}],
 *   proximity:  [{type:"near", left, right, distance}],
 *   negations:  [terms أو near منفية],
 *   filters: {
 *     surahs: [{number|null, name|null}],
 *     ayahs: [{surah|null, ayah}],
 *     ranges: [{from:{surah,ayah|null}, to:{surah,ayah|null}}],
 *     revelationTypes: ["makki"|"madani"],
 *     revelationRanks: [{from, to}],
 *   },
 *   warnings: [نصوص عربية تشرح ما لم يُفهم],
 * }
 */
export function parseQuery(query) {
  const raw = String(query ?? "");
  const parsed = {
    raw,
    terms: [],
    proximity: [],
    negations: [],
    filters: { surahs: [], ayahs: [], ranges: [], revelationTypes: [], revelationRanks: [] },
    warnings: [],
  };

  // فكّ قرب:/near: قبل التقسيم، مثل قرب:الليل~5النهار أو near:الليل ~5 النهار
  const prepared = raw.replace(/(^|\s)(?:قرب|near):/gi, "$1");
  const tokens = tokenize(prepared);

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    // صيغة القرب المفرّقة: كلمة ~5 كلمة  (أو ~ وحدها = مسافة 5)
    const tilde = toLatinDigits(tokens[i + 1] ?? "").match(/^~(\d*)$/);
    if (tilde && tokens[i + 2] && !/^["«]/.test(token)) {
      const negated = token.startsWith("-");
      const near = {
        type: "near",
        left: nearOperand(negated ? token.slice(1) : token),
        right: nearOperand(tokens[i + 2]),
        distance: tilde[1] ? Number(tilde[1]) : 5,
      };
      (negated ? parsed.negations : parsed.proximity).push(near);
      i += 2;
      continue;
    }

    // صيغة القرب الملتصقة: كلمة~5كلمة
    if (token.includes("~") && !/^["«]/.test(token)) {
      const negated = token.startsWith("-");
      addNearExpression(parsed, negated ? token.slice(1) : token, negated);
      continue;
    }

    addToken(parsed, token, false);
  }

  if (!raw.trim()) parsed.warnings.push("استعلام فارغ.");
  return parsed;
}

// ---------------------------------------------------------------------------
// تنفيذ البحث
// ---------------------------------------------------------------------------

function verseRevelationType(verse) {
  const r = String(verse.surah?.revelation ?? "").toLowerCase();
  if (r === "makki" || r === "meccan" || r === "مكي" || r === "مكية") return "makki";
  if (r === "madani" || r === "medinan" || r === "مدني" || r === "مدنية") return "madani";
  return null;
}

function passesFilters(verse, filters, reasons) {
  const surahNumber = verse.surah?.number;
  const ayahNumber = verse.number;

  if (filters.surahs.length) {
    const ok = filters.surahs.some((s) =>
      s.number != null
        ? s.number === surahNumber
        : normalizeArabic(verse.surah?.name_ar).replace(/^ال/, "") ===
          normalizeArabic(s.name).replace(/^ال/, ""));
    if (!ok) return false;
    reasons.push(`سورة ${verse.surah?.name_ar ?? SURAH_NAMES[surahNumber - 1] ?? "غير معروفة"}`);
  }

  if (filters.ayahs.length) {
    const ok = filters.ayahs.some(
      (a) => a.ayah === ayahNumber && (a.surah == null || a.surah === surahNumber));
    if (!ok) return false;
    reasons.push(`سورة ${verse.surah?.name_ar ?? SURAH_NAMES[surahNumber - 1] ?? ""} · الآية ${ayahNumber}`);
  }

  for (const range of filters.ranges) {
    // مقارنة (سورة، آية) معجميًا؛ آية null تعني حدّ السورة كلها.
    const key = surahNumber * 1000 + ayahNumber;
    const fromKey = range.from.surah * 1000 + (range.from.ayah ?? 1);
    const toKey = range.to.surah * 1000 + (range.to.ayah ?? 999);
    if (key < Math.min(fromKey, toKey) || key > Math.max(fromKey, toKey)) return false;
    const label = (r) =>
      `سورة ${SURAH_NAMES[r.surah - 1] ?? ""}${r.ayah ? " · الآية " + r.ayah : ""}`;
    reasons.push(`ضمن النطاق من ${label(range.from)} إلى ${label(range.to)}`);
  }

  if (filters.revelationTypes.length) {
    const type = verseRevelationType(verse);
    if (!type || !filters.revelationTypes.includes(type)) return false;
    reasons.push(type === "makki" ? "سورة مكية" : "سورة مدنية");
  }

  if (filters.revelationRanks.length) {
    const rank = revelationRank(surahNumber);
    const hit = filters.revelationRanks.find((r) => rank != null && rank >= r.from && rank <= r.to);
    if (!hit) return false;
    reasons.push(
      `رتبة النزول ${rank} ضمن ${hit.from}–${hit.to} (رواية مشهورة لا حسم)`);
  }

  return true;
}

// حلّ شرط root: إلى مجموعة فهارس كلمات عالمية.
// 1) تحويل الحروف العربية إلى رموز الفهرس (سلخ ← slx) مع بدائل الهمزة/الألف
//    والياء المقصورة، أو قبول الرمز مباشرة (root:slx).
// 2) إن لم يوجد، استنتاج الجذر من لفظ قرآني مطابق تمامًا بعد التطبيع:
//    يُعتمد فقط إن ارتبط اللفظ بجذر واحد في الفهرس؛ عند التعدد لا نخلط.
function resolveRoot(term, morph, exactPositions, warnings) {
  const rootIndex = morph?.rootIndex ?? {};
  const value = stripMarks(term.value);
  const candidates = new Set();
  const direct = arabicToCode(value);
  if (direct) {
    candidates.add(direct);
    // بدائل صور الهمزة والألف والياء: أمن/امن/ءمن، فتى/فتي...
    candidates.add(direct.replace(/[><|{]/g, "A"));
    candidates.add(direct.replace(/[><|{]/g, "'"));
    candidates.add(direct.replace(/A/g, "'"));
    candidates.add(direct.replace(/'/g, "A"));
    candidates.add(direct.replace(/Y/g, "y"));
    candidates.add(direct.replace(/y/g, "Y"));
    // تجاهل «ال» التعريف إن كتبها المستخدم: root:السلخ
    if (direct.startsWith("Al") && direct.length > 4) candidates.add(direct.slice(2));
  } else if (/^[A-Za-z$*'<>&}|{]+$/.test(value)) {
    candidates.add(value); // رمز فهرس مباشر مثل slx
  }

  for (const code of candidates) {
    if (Array.isArray(rootIndex[code])) {
      return { code, positions: new Set(rootIndex[code]), inferred: false };
    }
  }

  const exact = exactPositions.get(term.normalized);
  if (exact?.size) {
    const inferred = Object.entries(rootIndex)
      .filter(([, indexes]) => Array.isArray(indexes) && indexes.some((i) => exact.has(i)))
      .map(([code]) => code);
    if (inferred.length === 1) {
      return { code: inferred[0], positions: new Set(rootIndex[inferred[0]]), inferred: true };
    }
    if (inferred.length > 1) {
      warnings.push(
        `اللفظ «${term.value}» مرتبط بأكثر من جذر في الفهرس (${inferred.map(codeToArabic).join("، ")})؛ ` +
        "لم نخلط النتائج، ابحث عن الجذر المقصود مباشرة.");
      return { code: null, positions: new Set(), inferred: false };
    }
  }

  warnings.push(
    `لم يُعثر على جذر مطابق لـ«${term.value}» في الفهرس الصرفي؛ ` +
    "لم نستخدم تشابه الحروف لتخمين الجذر.");
  return { code: null, positions: new Set(), inferred: false };
}

// حلّ شرط lemma: بمطابقة الهيكل الصامت لمفاتيح lemmaIndex،
// أو بالمفتاح نفسه إن كتبه المستخدم برموز الفهرس.
function resolveLemma(term, morph, warnings) {
  const lemmaIndex = morph?.lemmaIndex ?? {};
  const value = stripMarks(term.value);
  if (Array.isArray(lemmaIndex[value])) {
    return { code: value, positions: new Set(lemmaIndex[value]) };
  }
  const skeleton = lemmaSkeleton(arabicToCode(value) || value);
  const positions = new Set();
  const codes = [];
  for (const [code, indexes] of Object.entries(lemmaIndex)) {
    if (Array.isArray(indexes) && lemmaSkeleton(code) === skeleton) {
      codes.push(code);
      indexes.forEach((i) => positions.add(i));
    }
  }
  if (!codes.length) {
    warnings.push(`لم يُعثر على صيغة مطابقة لـ«${term.value}» في الفهرس الصرفي.`);
  }
  return { code: codes.join("، ") || null, positions };
}

/**
 * تنفيذ البحث.
 * query: نص الاستعلام أو ناتج parseQuery.
 * يُرجع:
 * {
 *   query: البنية المحللة,
 *   hits: [{ verse, indexes, matchedForms, reasons, occurrences }],
 *     indexes: مواضع الكلمات المطابقة داخل الآية (0-based، مرتبة، بلا تكرار)
 *     matchedForms: الصيغ الأصلية عند تلك المواضع (بلا تكرار، بترتيب الظهور)
 *     reasons: شرح عربي لسبب مطابقة كل شرط/مرشّح
 *     occurrences: عدد مواضع الكلمات المطابقة في الآية
 *   counts: { occurrences, verses, surahs },
 *   occurrences, verseCount, surahCount,  // اختصارات للعدّ نفسه
 *   warnings: [...]
 * }
 * العدّ: occurrences مجموع مواضع الكلمات المطابقة، verses عدد الآيات
 * المطابقة، surahs عدد السور المختلفة فيها. استعلام المرشّحات وحدها
 * (بلا شرط موجب) يُرجع الآيات المارة بالمرشّحات بـ indexes فارغة.
 */
export function searchVerses(verses, morph, query) {
  const parsed = typeof query === "string" || query == null ? parseQuery(query ?? "") : query;
  const warnings = [...(parsed.warnings ?? [])];
  const list = Array.isArray(verses) ? verses : [];

  // تجهيز الآيات: كلمات مطبعة، وبداية كل آية في عدّ الكلمات العالمي.
  let cursor = 0;
  const prepared = list.map((verse) => {
    const words = Array.isArray(verse.words)
      ? verse.words
      : String(verse.text ?? "").split(/\s+/).filter(Boolean);
    const start = Number.isFinite(verse.start) ? verse.start : cursor;
    cursor = start + words.length;
    return { verse, words, normalized: words.map(normalizeArabic), start };
  });

  // مواضع كل لفظ مطبع عالميًا، لاستنتاج الجذر من لفظ مطابق وحيد.
  const exactPositions = new Map();
  for (const p of prepared) {
    p.normalized.forEach((word, i) => {
      if (!exactPositions.has(word)) exactPositions.set(word, new Set());
      exactPositions.get(word).add(p.start + i);
    });
  }

  // حلّ كل شرط إلى دالة تعطي مواضع الكلمات المحلية المطابقة داخل آية،
  // أو null إن لم يطابق الشرط الآية. العبارة تعطي مواضع كل كلماتها.
  const compile = (term) => {
    switch (term.type) {
      case "word":
        return {
          term,
          reason: `لفظ «${term.value}»`,
          match: (p) => {
            const at = [];
            p.normalized.forEach((w, i) => { if (w === term.normalized) at.push(i); });
            return at.length ? at : null;
          },
        };
      case "phrase":
        return {
          term,
          reason: `عبارة «${term.value}»`,
          match: (p) => {
            const at = [];
            const n = term.words.length;
            for (let i = 0; i + n <= p.normalized.length; i++) {
              if (term.words.every((w, j) => p.normalized[i + j] === w)) {
                for (let j = 0; j < n; j++) at.push(i + j);
              }
            }
            return at.length ? at : null;
          },
        };
      case "root": {
        const resolved = resolveRoot(term, morph, exactPositions, warnings);
        return {
          term,
          reason: resolved.code
            ? `جذر «${codeToArabic(resolved.code)}»${resolved.inferred ? " — مستنتج من لفظ مطابق وحيد" : ""}`
            : `جذر «${term.value}» (غير موجود في الفهرس)`,
          match: (p) => {
            const at = [];
            p.words.forEach((_, i) => { if (resolved.positions.has(p.start + i)) at.push(i); });
            return at.length ? at : null;
          },
        };
      }
      case "lemma": {
        const resolved = resolveLemma(term, morph, warnings);
        return {
          term,
          reason: resolved.code
            ? `صيغة «${resolved.code.split("، ").map(codeToArabic).join("، ")}»`
            : `صيغة «${term.value}» (غير موجودة في الفهرس)`,
          match: (p) => {
            const at = [];
            p.words.forEach((_, i) => { if (resolved.positions.has(p.start + i)) at.push(i); });
            return at.length ? at : null;
          },
        };
      }
      case "near": {
        const left = compile(term.left);
        const right = compile(term.right);
        return {
          term,
          reason: `قرب «${term.left.value}» و«${term.right.value}» ضمن ${term.distance} كلمات`,
          match: (p) => {
            const a = left.match(p);
            const b = right.match(p);
            if (!a || !b) return null;
            const at = new Set();
            for (const i of a) {
              for (const j of b) {
                if (i !== j && Math.abs(i - j) <= term.distance) { at.add(i); at.add(j); }
              }
            }
            return at.size ? [...at] : null;
          },
        };
      }
      default:
        return { term, reason: "", match: () => null };
    }
  };

  const positives = [...parsed.terms, ...parsed.proximity].map(compile);
  const negatives = parsed.negations.map(compile);
  const hasFilters = Object.values(parsed.filters).some((v) => v.length);
  const hits = [];

  if (positives.length || hasFilters) {
    for (const p of prepared) {
      const reasons = [];
      if (!passesFilters(p.verse, parsed.filters, reasons)) continue;

      const indexSet = new Set();
      let ok = true;
      for (const clause of positives) {
        const at = clause.match(p);
        if (!at) { ok = false; break; }
        at.forEach((i) => indexSet.add(i));
        reasons.push(clause.reason);
      }
      if (!ok) continue;
      if (negatives.some((clause) => clause.match(p))) continue;

      const indexes = [...indexSet].sort((a, b) => a - b);
      const matchedForms = [];
      for (const i of indexes) {
        if (!matchedForms.includes(p.words[i])) matchedForms.push(p.words[i]);
      }
      hits.push({
        verse: p.verse,
        indexes,
        matchedForms,
        reasons,
        occurrences: indexes.length,
      });
    }
  }

  const occurrences = hits.reduce((sum, h) => sum + h.occurrences, 0);
  const surahCount = new Set(hits.map((h) => h.verse.surah?.number)).size;
  return {
    query: parsed,
    hits,
    counts: { occurrences, verses: hits.length, surahs: surahCount },
    occurrences,
    verseCount: hits.length,
    surahCount,
    warnings,
  };
}
