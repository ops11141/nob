import assert from "node:assert/strict";
import {
  abjadValue,
  adjustPValues,
  collocations,
  cooccurrenceStats,
  discoveryScan,
  hypothesisTest,
  letterDistribution,
  ngrams,
  normalizeArabicToken,
  relatedVerses,
  surahFingerprint,
  tokenizeArabic,
} from "../public/quran/research-stats.js";

const approx = (actual, expected, tolerance = 1e-9, message) => {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    message ?? `expected ${actual} ≈ ${expected}`,
  );
};

// مدونة صغيرة محسوبة يدويًا:
// الليل في 3 آيات، النهار في 3، واجتماعهما في آيتين من 6.
const verses = [
  { ref: "1:1", text: "الليل النهار ايتان" },
  { ref: "1:2", text: "الليل سكن النهار معاش" },
  { ref: "1:3", text: "الليل طويل" },
  { ref: "2:1", text: "النهار قصير" },
  { ref: "2:2", text: "الشمس والقمر بحسبان" },
  { ref: "2:3", text: "الشمس ضياء والقمر نور" },
];

/* التطبيع والتقطيع */
assert.equal(normalizeArabicToken("ٱلَّيْلُ"), "اليل");
assert.equal(normalizeArabicToken("موسىٰ"), "موسي");
assert.deepEqual(tokenizeArabic("قالَ: «الليلُ، والنهارُ»!"), [
  "قال",
  "الليل",
  "والنهار",
]);

/* cooccurrenceStats */
{
  const stats = cooccurrenceStats(verses, "الليل", "النهار");
  assert.equal(stats.counts.totalVerses, 6);
  assert.equal(stats.counts.termA, 3);
  assert.equal(stats.counts.termB, 3);
  assert.equal(stats.counts.both, 2);
  assert.equal(stats.counts.aOnly, 1);
  assert.equal(stats.counts.bOnly, 1);
  assert.equal(stats.counts.neither, 2);
  approx(stats.expected.both, 1.5);
  approx(stats.expectedBoth, 1.5);
  approx(stats.pmi, Math.log2(4 / 3));
  assert.ok(stats.logLikelihood > 0);
  approx(stats.jaccard, 0.5);
  assert.deepEqual(stats.refs.both, ["1:1", "1:2"]);

  // عبارة متتابعة كطرف، ولفظ غائب: PMI غير معرّف لا -Infinity.
  const phrase = cooccurrenceStats(verses, "الليل سكن", "النهار");
  assert.equal(phrase.counts.termA, 1);
  assert.equal(phrase.counts.both, 1);
  const absent = cooccurrenceStats(verses, "الليل", "البحر");
  assert.equal(absent.pmi, null);
  assert.equal(absent.counts.both, 0);
  assert.ok(absent.warnings.length > 0);

  // شكل تطبيق مشكاة: surah كائن وwords مصفوفة.
  const appShape = cooccurrenceStats(
    [{ surah: { number: 2, name_ar: "البقرة" }, number: 255, words: ["الله", "لا", "اله"] }],
    "الله",
    "اله",
  );
  assert.deepEqual(appShape.refs.both, ["2:255"]);
}

/* collocations: مرتبة بقوة الدليل وتستبعد المحور وكلمات الربط */
{
  const results = collocations(verses, "الشمس");
  assert.ok(results.length > 0);
  assert.ok(results.every((r) => r.term !== "الشمس"));
  assert.equal(results[0].term, "والقمر");
  assert.equal(results[0].count, 2);
  assert.ok(results[0].pmi > 0);
  for (let i = 1; i < results.length; i += 1) {
    assert.ok(results[i - 1].logLikelihood >= results[i].logLikelihood);
  }
  const filtered = collocations(verses, "الليل", {
    excludeStopwords: true,
    minCooccurrence: 2,
  });
  assert.ok(filtered.every((r) => r.count >= 2));
  assert.throws(() => collocations(verses, "الليل", { sortBy: "x" }), RangeError);
}

/* ngrams: لا تعبر حد الآية */
{
  const bigrams = ngrams(verses, 2, { minCount: 2 });
  const sunMoon = bigrams.find((g) => g.text === "الشمس ضياء");
  assert.equal(sunMoon, undefined); // وردت مرة واحدة
  const repeated = ngrams(
    [
      { ref: "1:1", text: "نور على نور" },
      { ref: "1:2", text: "نور على نور يهدي" },
      { ref: "1:3", text: "على" },
    ],
    2,
    { minCount: 2 },
  );
  const lightOn = repeated.find((g) => g.text === "نور علي"); // على تُطبَّع إلى علي
  assert.equal(lightOn.count, 2);
  assert.equal(lightOn.verseCount, 2);
  // «نور على» في نهاية آية وبداية التالية لا تُصنع عبر الحد.
  const crossBoundary = ngrams(
    [{ text: "انتهى نور" }, { text: "على بدا" }],
    2,
  );
  assert.ok(crossBoundary.every((g) => g.text !== "نور علي"));
  assert.throws(() => ngrams(verses, 0), RangeError);
}

/* surahFingerprint: جذور مميزة بـlog-odds، والبقية تستبعد السورة نفسها */
{
  const morph = {
    "1:1": [
      { form: "الليل", root: "ليل", lemma: "ليل" },
      { form: "والنهار", root: "نهر", lemma: "نهار" },
    ],
    "1:2": [{ form: "الليل", root: "ليل", lemma: "ليل" }],
    "2:1": [{ form: "الشمس", root: "شمس", lemma: "شمس" }],
    "2:2": [{ form: "الشمس", root: "شمس", lemma: "شمس" }],
  };
  const surahVerses = verses.slice(0, 2).map((v, i) => ({
    ref: `1:${i + 1}`,
    text: v.text,
  }));
  const all = [
    ...surahVerses,
    { ref: "2:1", text: "الشمس" },
    { ref: "2:2", text: "الشمس" },
  ];
  const fingerprint = surahFingerprint(surahVerses, all, morph);
  assert.equal(fingerprint.totals.surahVerses, 2);
  assert.equal(fingerprint.totals.restVerses, 2); // لا تقارن السورة بنفسها
  const nightRoot = fingerprint.features.find(
    (f) => f.type === "root" && f.value === "ليل",
  );
  assert.ok(nightRoot);
  assert.equal(nightRoot.countInSurah, 2);
  assert.equal(nightRoot.countInRest, 0);
  assert.ok(nightRoot.logOdds > 0);
  assert.ok(nightRoot.zScore > 0);
  assert.deepEqual(nightRoot.refs, ["1:1", "1:2"]);

  // بلا صرف: بصمة ألفاظ، وصيغة الخيارات كوسيط ثالث.
  const lexical = surahFingerprint(verses.slice(0, 3), verses, { limit: 5 });
  assert.equal(lexical.featureMode, "token");
  assert.ok(lexical.features.length <= 5);
  assert.ok(lexical.features.some((f) => f.value === "الليل"));
}

/* relatedVerses: لفظي + جذري مع سبب ودرجة */
{
  const morph = {
    "1:1": [{ form: "الليل", root: "ليل" }, { form: "النهار", root: "نهر" }],
    "1:2": [{ form: "ليلا", root: "ليل" }, { form: "سكن", root: "سكن" }],
    "2:1": [{ form: "الشمس", root: "شمس" }],
  };
  const corpus = [
    { ref: "1:1", text: "الليل النهار" },
    { ref: "1:2", text: "ليلا سكن" },
    { ref: "2:1", text: "الشمس" },
  ];
  const related = relatedVerses(corpus, "1:1", { morph });
  assert.equal(related.length, 1); // 2:1 لا اشتراك فيها
  assert.equal(related[0].ref, "1:2");
  assert.equal(related[0].lexicalJaccard, 0); // الليل ≠ ليلا سطحيًا
  approx(related[0].rootJaccard, 1 / 3);
  assert.deepEqual(related[0].shared.roots, ["ليل"]);
  assert.ok(related[0].score > 0 && related[0].score <= 1);
  assert.ok(related[0].reasons.some((r) => r.includes("جذري")));
  assert.ok(related[0].coverage < 1); // لا لِمّات في البيانات

  // هدف نصي حر وترتيب تنازلي.
  const byText = relatedVerses(verses, "الليل والنهار");
  assert.ok(byText.length > 0);
  for (let i = 1; i < byText.length; i += 1) {
    assert.ok(byText[i - 1].score >= byText[i].score);
  }
}

/* letterDistribution */
{
  const dist = letterDistribution(["أإآ", "موسى"]);
  assert.equal(dist.counts["ا"], 3); // توحيد أشكال الألف
  assert.equal(dist.counts["ي"], 1); // ى -> ي
  assert.equal(dist.total, 7);
  approx(
    dist.letters.reduce((sum, l) => sum + l.proportion, 0),
    1,
  );
  assert.ok(dist.entropyBits > 0);
  const fromVerses = letterDistribution(verses.slice(0, 1));
  assert.ok(fromVerses.total > 0);
  assert.equal(letterDistribution("").total, 0);
}

/* abjadValue: مشرقي ومغربي وتفصيل حرفي */
{
  // شمس: مشرقي 300+40+60=400؛ مغربي 1000+40+300=1340.
  const mashriqi = abjadValue("شمس", "mashriqi");
  assert.equal(mashriqi.total, 400);
  assert.equal(mashriqi.method, "mashriqi");
  assert.deepEqual(
    mashriqi.letters.map((l) => [l.letter, l.value]),
    [["ش", 300], ["م", 40], ["س", 60]],
  );
  assert.equal(abjadValue("شمس", "مغربي").total, 1340);
  // سلام: مشرقي 60+30+1+40=131؛ مغربي 300+30+1+40=371.
  assert.equal(abjadValue("سلام").total, 131);
  assert.equal(abjadValue("سلام", "maghrebi").total, 371);
  // اتفاقيات معلنة: همزة=1، ة=ه=5 افتراضيًا، تشكيل ومسافة متجاهلان.
  const detailed = abjadValue("أَمة");
  assert.equal(detailed.total, 1 + 40 + 5);
  assert.ok(detailed.ignored.length >= 1);
  assert.equal(abjadValue("امة", { taMarbuta: "ta" }).total, 1 + 40 + 400);
  assert.throws(() => abjadValue("سلام", "x"), RangeError);
}

/* hypothesisTest: ثنائي الحدين حتمي البذرة مع قيمة دقيقة */
{
  const input = {
    observed: 9,
    trials: 10,
    probability: 0.5,
    alternative: "greater",
    simulations: 20000,
    seed: 42,
    preSpecified: true,
  };
  const first = hypothesisTest(input);
  const second = hypothesisTest(input);
  assert.equal(first.pValue, second.pValue); // حتمية البذرة
  assert.ok(first.pValue > 0); // تصحيح +1: لا صفر أبدًا
  approx(first.exactPValue, 11 / 1024, 1e-12);
  approx(first.pValue, first.exactPValue, 0.01);
  assert.equal(first.expected, 5);
  assert.equal(first.preSpecified, true);

  // successes مرادف لـobserved، وexpectedSuccesses بديل عن probability.
  const alias = hypothesisTest({
    successes: 9,
    trials: 10,
    expectedSuccesses: 5,
    alternative: "greater",
    simulations: 2000,
    seed: "بذرة",
  });
  assert.equal(alias.observed, 9);
  assert.ok(alias.limitations.some((l) => l.includes("استكشافية")));

  assert.throws(
    () => hypothesisTest({ observed: 9, trials: 10 }),
    RangeError,
  );
}

/* hypothesisTest: عدّات وتبديل ومخصص وتوزيع جاهز */
{
  const counts = hypothesisTest({
    counts: [90, 10],
    simulations: 5000,
    seed: 7,
  });
  assert.equal(counts.model, "counts");
  assert.equal(counts.alternative, "greater"); // مربع كاي أحادي الجانب
  assert.ok(counts.pValue < 0.01);
  assert.equal(counts.details.degreesOfFreedom, 1);
  approx(counts.observed, 64);

  const permutation = hypothesisTest({
    groupA: [10, 11, 12, 13],
    groupB: [1, 2, 3, 4],
    alternative: "greater",
    simulations: 5000,
    seed: 3,
  });
  assert.equal(permutation.model, "permutation");
  approx(permutation.observed, 9);
  assert.ok(permutation.pValue < 0.05);

  const custom = hypothesisTest({
    observed: 5,
    expected: 0,
    simulate: (rng) => rng() * 2 - 1,
    alternative: "greater",
    simulations: 1000,
    seed: 1,
  });
  assert.ok(custom.pValue <= 2 / 1001);

  const ready = hypothesisTest({
    observed: 10,
    nullValues: [1, 2, 3, 10],
    alternative: "greater",
  });
  approx(ready.pValue, 2 / 5);
  assert.equal(ready.seed, null);

  const manyTests = hypothesisTest({
    observed: 9,
    trials: 10,
    probability: 0.5,
    alternative: "greater",
    simulations: 1000,
    seed: 5,
    testsConducted: 20,
  });
  approx(
    manyTests.bonferroniAdjustedPValue,
    Math.min(1, manyTests.pValue * 20),
  );
}

/* adjustPValues */
{
  assert.deepEqual(adjustPValues([0.01, 0.04, 0.03], "bh"), [0.03, 0.04, 0.04]);
  assert.deepEqual(
    adjustPValues([0.01, 0.04, 0.03], "bonferroni"),
    [0.03, 0.12, 0.09],
  );
  const holm = adjustPValues([0.01, 0.04, 0.03], "holm");
  approx(holm[0], 0.03);
  approx(holm[1], 0.06);
  approx(holm[2], 0.06);
  assert.deepEqual(adjustPValues([], "bh"), []);
  assert.ok(adjustPValues([0.9, 0.9], "bonferroni").every((p) => p === 1));
  assert.throws(() => adjustPValues([1.5]), RangeError);
  assert.throws(() => adjustPValues([0.1], "x"), RangeError);
}

/* discoveryScan: اقترانات ونادر وعلاقات سور وحدود */
{
  const corpus = [];
  for (let i = 1; i <= 6; i += 1) {
    corpus.push({ ref: `1:${i}`, text: "الليل النهار سكن معاش" });
    corpus.push({ ref: `2:${i}`, text: "الليل النهار ضياء نور" });
    corpus.push({ ref: `3:${i}`, text: "البحر الموج السفينة ريح" });
  }
  corpus.push({ ref: "3:99", text: "لفظ نادر وحيد" });
  const scan = discoveryScan(corpus, null, {
    minFrequency: 3,
    minCooccurrence: 3,
    rareMaxCount: 1,
  });
  assert.equal(scan.summary.totalVerses, 19);
  assert.ok(scan.strongCooccurrences.length > 0);
  const top = scan.strongCooccurrences[0];
  assert.ok(top.count >= 3);
  assert.ok(top.refs.length > 0);
  assert.ok(top.evidenceScore > 0);
  for (let i = 1; i < scan.strongCooccurrences.length; i += 1) {
    assert.ok(
      scan.strongCooccurrences[i - 1].evidenceScore >=
        scan.strongCooccurrences[i].evidenceScore,
    );
  }
  assert.ok(scan.rareForms.some((r) => r.form === "نادر" && r.count === 1));
  assert.ok(scan.surahRelations.length > 0);
  const relation12 = scan.surahRelations.find(
    (r) =>
      (r.surahA === "1" && r.surahB === "2") ||
      (r.surahA === "2" && r.surahB === "1"),
  );
  assert.ok(relation12, "السورتان 1 و2 تتشاركان بصمة الليل/النهار");
  assert.ok(relation12.sharedDistinctive.length > 0);
  assert.ok(scan.multipleTesting.possiblePairs > 0);
  assert.ok(
    scan.limitations.some((l) => l.includes("لا دلالة")),
    "يجب ألا يدّعي المسح دلالة من توافق لاحق",
  );

  // مع صرف: جذور نادرة، وخيارات كوسيط ثانٍ.
  const morph = { "3:99": [{ form: "نادر", root: "ندر", lemma: "نادر" }] };
  const withMorph = discoveryScan(corpus, morph, {
    minFrequency: 3,
    minCooccurrence: 3,
    rareMaxCount: 1,
  });
  assert.ok(withMorph.rareRoots.some((r) => r.value === "ندر"));
  const optionsOnly = discoveryScan(corpus, { minFrequency: 3, minCooccurrence: 3 });
  assert.equal(optionsOnly.summary.hasMorphology, false);
}

console.log("research-stats: all tests passed");
