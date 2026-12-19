// اختبارات نواة البحث research-core.js — بيانات مصغرة بألفاظ قرآنية حقيقية.
// التشغيل: node tests/research-core.test.mjs
import assert from "node:assert/strict";
import {
  REVELATION_ORDER,
  REVELATION_ORDER_NOTE,
  revelationRank,
  normalizeArabic,
  parseQuery,
  searchVerses,
} from "../public/quran/research-core.js";

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log("✓", name);
}

// --- بيانات مصغرة بترتيب المصحف (الفهارس العالمية تراكمية من أطوال words) ---
function verse(index, surahNumber, name_ar, revelation, number, text) {
  return {
    index,
    number,
    surah: { number: surahNumber, name_ar, revelation },
    words: text.split(" "),
    text,
  };
}
const verses = [
  verse(1, 1, "الفاتحة", "makki", 2, "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ"),
  verse(163, 2, "البقرة", "madani", 164, "وَٱخْتِلَٰفِ ٱلَّيْلِ وَٱلنَّهَارِ لَءَايَٰتٍ"),
  verse(254, 2, "البقرة", "madani", 255, "ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ"),
  verse(1149, 7, "الأعراف", "makki", 175, "وَٱتْلُ عَلَيْهِمْ نَبَأَ ٱلَّذِىٓ ءَاتَيْنَٰهُ ءَايَٰتِنَا فَٱنسَلَخَ مِنْهَا فَأَتْبَعَهُ ٱلشَّيْطَٰنُ"),
  verse(1235, 9, "التوبة", "madani", 5, "فَإِذَا ٱنسَلَخَ ٱلْأَشْهُرُ ٱلْحُرُمُ فَٱقْتُلُوا۟ ٱلْمُشْرِكِينَ"),
  verse(3735, 36, "يس", "makki", 37, "وَءَايَةٌ لَّهُمُ ٱلَّيْلُ نَسْلَخُ مِنْهُ ٱلنَّهَارَ فَإِذَا هُم مُّظْلِمُونَ"),
  verse(6055, 96, "العلق", "makki", 1, "ٱقْرَأْ بِٱسْمِ رَبِّكَ ٱلَّذِى خَلَقَ"),
];

// موضع عالمي لكلمة بعينها في البيانات المصغرة، لبناء فهرس صرفي مصغر.
function pos(surahNumber, ayahNumber, word) {
  let cursor = 0;
  for (const v of verses) {
    const i = v.words.indexOf(word);
    if (v.surah.number === surahNumber && v.number === ayahNumber && i >= 0) return cursor + i;
    cursor += v.words.length;
  }
  throw new Error(`word not found: ${surahNumber}:${ayahNumber} ${word}`);
}

const morph = {
  rootIndex: {
    // جذر سلخ: فانسلخ (الأعراف) + انسلخ (التوبة) + نسلخ (يس)
    slx: [pos(7, 175, "فَٱنسَلَخَ"), pos(9, 5, "ٱنسَلَخَ"), pos(36, 37, "نَسْلَخُ")],
    rbb: [pos(1, 2, "رَبِّ"), pos(96, 1, "رَبِّكَ")],
  },
  lemmaIndex: {
    "{nsalaxa": [pos(7, 175, "فَٱنسَلَخَ"), pos(9, 5, "ٱنسَلَخَ")], // انسلخ
    "naslaxu": [pos(36, 37, "نَسْلَخُ")], // نسلخ
    "{ll~ah": [pos(1, 2, "لِلَّهِ"), pos(2, 255, "ٱللَّهُ")], // الله
  },
};

const refs = (result) => result.hits.map((h) => `${h.verse.surah.number}:${h.verse.number}`);

// --- ترتيب النزول ---
check("REVELATION_ORDER: ‏114 سورة بلا تكرار، موثق كرواية مشهورة لا حسم", () => {
  assert.equal(REVELATION_ORDER.length, 114);
  assert.equal(new Set(REVELATION_ORDER).size, 114);
  assert.deepEqual([...REVELATION_ORDER].sort((a, b) => a - b),
    Array.from({ length: 114 }, (_, i) => i + 1));
  assert.match(REVELATION_ORDER_NOTE, /مشهورة/);
  assert.match(REVELATION_ORDER_NOTE, /لا حسم|ليست حسم/);
  assert.equal(revelationRank(96), 1); // العلق أول ما نزل في الرواية المشهورة
  assert.equal(revelationRank(1), 5); // الفاتحة
  assert.equal(revelationRank(2), 87); // البقرة أول المدنية
  assert.equal(revelationRank(110), 114); // النصر آخرها
  assert.equal(revelationRank(0), null);
  assert.equal(revelationRank(115), null);
});

// --- التطبيع ---
check("normalizeArabic: تشكيل وصور ألف وياء مقصورة وتاء مربوطة", () => {
  assert.equal(normalizeArabic("ٱلْحَمْدُ"), "الحمد");
  assert.equal(normalizeArabic("أإآٱ"), "اااا");
  assert.equal(normalizeArabic("ٱلْحَىُّ"), "الحي");
  assert.equal(normalizeArabic("مدرسةٌ"), "مدرسه");
  assert.equal(normalizeArabic("ٱلَّيْلُ"), "الليل"); // رسم عثماني بلام مشددة واحدة
  assert.equal(normalizeArabic(""), "");
  assert.equal(normalizeArabic(null), "");
});

// --- تحليل الاستعلام ---
check("parseQuery: بنية الشروط والمرشحات", () => {
  const p = parseQuery('root:سلخ عبارة:"نسلخ منه" الليل ~5 النهار -الأشهر سورة:البقرة آية:2:255 مكي نزول:1-10');
  assert.deepEqual(p.terms[0], { type: "root", value: "سلخ", normalized: "سلخ" });
  assert.equal(p.terms[1].type, "phrase");
  assert.deepEqual(p.terms[1].words, ["نسلخ", "منه"]);
  assert.equal(p.proximity.length, 1);
  assert.equal(p.proximity[0].distance, 5);
  assert.equal(p.proximity[0].left.value, "الليل");
  assert.equal(p.negations[0].value, "الأشهر");
  assert.deepEqual(p.filters.surahs, [{ number: 2, name: "البقرة" }]);
  assert.deepEqual(p.filters.ayahs, [{ surah: 2, ayah: 255 }]);
  assert.deepEqual(p.filters.revelationTypes, ["makki"]);
  assert.deepEqual(p.filters.revelationRanks, [{ from: 1, to: 10 }]);
  assert.deepEqual(parseQuery("نطاق:2:255-257").filters.ranges,
    [{ from: { surah: 2, ayah: 255 }, to: { surah: 2, ayah: 257 } }]);
  assert.deepEqual(parseQuery("2:255").filters.ayahs, [{ surah: 2, ayah: 255 }]);
  assert.deepEqual(parseQuery("سورة:٢").filters.surahs, [{ number: 2, name: null }]);
  assert.ok(parseQuery("").warnings.length > 0);
});

// --- كلمة عادية وعبارة ---
check("بحث لفظي وعبارة بعد التطبيع", () => {
  const word = searchVerses(verses, morph, "الحمد");
  assert.deepEqual(refs(word), ["1:2"]);
  assert.deepEqual(word.hits[0].indexes, [0]);
  assert.deepEqual(word.hits[0].matchedForms, ["ٱلْحَمْدُ"]);
  assert.deepEqual(word.counts, { occurrences: 1, verses: 1, surahs: 1 });

  const phrase = searchVerses(verses, morph, 'phrase:"نسلخ منه النهار"');
  assert.deepEqual(refs(phrase), ["36:37"]);
  assert.equal(phrase.hits[0].indexes.length, 3);
  assert.deepEqual(refs(searchVerses(verses, morph, '"الحمد لله"')), ["1:2"]);
  // عبارة غير متتابعة لا تطابق
  assert.equal(searchVerses(verses, morph, 'عبارة:"الحمد العالمين"').hits.length, 0);
});

// --- الجذر: سلخ ---
check("root:سلخ / جذر:سلخ / root:slx تجمع المشتقات الثلاثة", () => {
  for (const q of ["root:سلخ", "جذر:سلخ", "root:slx"]) {
    const r = searchVerses(verses, morph, q);
    assert.deepEqual(refs(r), ["7:175", "9:5", "36:37"], q);
    assert.deepEqual(r.counts, { occurrences: 3, verses: 3, surahs: 3 }, q);
    assert.match(r.hits[0].reasons.join(" "), /slx/);
  }
  const forms = searchVerses(verses, morph, "جذر:سلخ").hits.flatMap((h) => h.matchedForms);
  assert.deepEqual(forms, ["فَٱنسَلَخَ", "ٱنسَلَخَ", "نَسْلَخُ"]);
});

check("استنتاج الجذر من لفظ مطابق وحيد: root:نسلخ", () => {
  const r = searchVerses(verses, morph, "root:نسلخ");
  assert.deepEqual(refs(r), ["7:175", "9:5", "36:37"]);
  assert.match(r.hits[0].reasons.join(" "), /مستنتج/);
});

check("لفظ مرتبط بجذرين لا يُخلط، وجذر غائب يعطي تحذيرًا لا تخمينًا", () => {
  const ambiguous = {
    rootIndex: { ...morph.rootIndex, xsl: [pos(36, 37, "نَسْلَخُ")] },
    lemmaIndex: morph.lemmaIndex,
  };
  const r = searchVerses(verses, ambiguous, "root:نسلخ");
  assert.equal(r.hits.length, 0);
  assert.match(r.warnings.join(" "), /أكثر من جذر/);

  const missing = searchVerses(verses, morph, "root:ززز");
  assert.equal(missing.hits.length, 0);
  assert.match(missing.warnings.join(" "), /لم يُعثر على جذر/);
});

// --- lemma ---
check("lemma: يميّز الصيغة عن الجذر", () => {
  assert.deepEqual(refs(searchVerses(verses, morph, "lemma:انسلخ")), ["7:175", "9:5"]);
  assert.deepEqual(refs(searchVerses(verses, morph, "lemma:نسلخ")), ["36:37"]);
  // الله يطابق لله وٱلله عبر مفتاح {ll~ah
  const allah = searchVerses(verses, morph, "lemma:الله");
  assert.deepEqual(refs(allah), ["1:2", "2:255"]);
  assert.equal(allah.counts.occurrences, 2);
});

// --- القرب ---
check("قرب: كلمة ~مسافة كلمة داخل الآية", () => {
  // نسلخ منه النهار: المسافة 2
  assert.deepEqual(refs(searchVerses(verses, morph, "نسلخ ~2 النهار")), ["36:37"]);
  assert.equal(searchVerses(verses, morph, "نسلخ ~1 النهار").hits.length, 0);
  // في البقرة اللفظ «والنهار» بواو العطف فلا يطابق «النهار» وحده
  assert.deepEqual(refs(searchVerses(verses, morph, "قرب:الليل~5النهار")), ["36:37"]);
  assert.deepEqual(refs(searchVerses(verses, morph, "near:الليل ~5 والنهار")), ["2:164"]);
  // قرب بجذر في أحد الطرفين
  assert.deepEqual(refs(searchVerses(verses, morph, "root:سلخ ~3 النهار")), ["36:37"]);
});

// --- النفي ---
check("نفي: -كلمة و لا:كلمة", () => {
  assert.deepEqual(refs(searchVerses(verses, morph, "root:سلخ -الأشهر")), ["7:175", "36:37"]);
  assert.deepEqual(refs(searchVerses(verses, morph, "root:سلخ لا:منها")), ["9:5", "36:37"]);
  assert.deepEqual(refs(searchVerses(verses, morph, "root:سلخ -root:سلخ")), []);
});

// --- مرشحات السورة والآية والنطاق ---
check("سورة/آية/نطاق", () => {
  assert.deepEqual(refs(searchVerses(verses, morph, "الله سورة:البقرة")), ["2:255"]);
  assert.deepEqual(refs(searchVerses(verses, morph, "الله surah:2")), ["2:255"]);
  assert.deepEqual(refs(searchVerses(verses, morph, "ayah:2:255")), ["2:255"]);
  assert.deepEqual(refs(searchVerses(verses, morph, "آية:٢:٢٥٥")), ["2:255"]);
  assert.deepEqual(refs(searchVerses(verses, morph, "الليل range:2:160-170")), ["2:164"]);
  assert.deepEqual(refs(searchVerses(verses, morph, "الليل نطاق:2:200-36:40")), ["36:37"]);
  assert.deepEqual(refs(searchVerses(verses, morph, "root:سلخ range:7-9")), ["7:175", "9:5"]);
});

// --- مكي/مدني وترتيب النزول ---
check("مكي/مدني و revelation:/نزول:", () => {
  assert.deepEqual(refs(searchVerses(verses, morph, "root:سلخ مكي")), ["7:175", "36:37"]);
  assert.deepEqual(refs(searchVerses(verses, morph, "root:سلخ مدني")), ["9:5"]);
  assert.deepEqual(refs(searchVerses(verses, morph, "root:سلخ madani")), ["9:5"]);
  // الأعراف رتبتها 39 ويس 41 في الرواية المشهورة، والتوبة 113
  const r = searchVerses(verses, morph, "root:سلخ نزول:39-41");
  assert.deepEqual(refs(r), ["7:175", "36:37"]);
  assert.match(r.hits[0].reasons.join(" "), /رتبة النزول 39/);
  assert.deepEqual(refs(searchVerses(verses, morph, "اقرأ revelation:1-10")), ["96:1"]);
  assert.deepEqual(refs(searchVerses(verses, morph, "revelation:1")), ["96:1"]);
});

// --- حالات حدّية ---
check("مرشحات وحدها، استعلام فارغ، وبداية صريحة start", () => {
  const only = searchVerses(verses, morph, "مكي");
  assert.deepEqual(refs(only), ["1:2", "7:175", "36:37", "96:1"]);
  assert.deepEqual(only.hits[0].indexes, []);
  assert.equal(only.counts.verses, 4);

  assert.equal(searchVerses(verses, morph, "").hits.length, 0);
  assert.equal(searchVerses([], morph, "الحمد").hits.length, 0);
  assert.equal(searchVerses(verses, null, "الحمد").hits.length, 1); // بلا فهرس صرفي

  // جزء من المصحف مع start صريح يطابق الفهارس العالمية
  const slice = [{ ...verses[5], start: verses.slice(0, 5)
    .reduce((sum, v) => sum + v.words.length, 0) }];
  assert.deepEqual(refs(searchVerses(slice, morph, "root:سلخ")), ["36:37"]);
});

console.log(`\n${passed} مجموعات اختبار ناجحة.`);
