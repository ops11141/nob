import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { videoIdFrom, normalizeArabic, buildTimeline } from "../public/quran/youtube-recitation.js";

assert.equal(videoIdFrom("https://youtu.be/O0ROY-Q_8xI?si=x"), "O0ROY-Q_8xI");
assert.equal(videoIdFrom("https://www.youtube.com/watch?v=mfWD_qgawsw&t=10"), "mfWD_qgawsw");
assert.equal(videoIdFrom("https://youtube.com/shorts/abcdefghijk"), "abcdefghijk");
assert.equal(videoIdFrom("لا شيء"), null);
assert.equal(normalizeArabic("ٱلرَّحۡمَٰنِ"), normalizeArabic("الرحمن"));

// مصحف مصغّر: الفاتحة 1-2 ثم الكهف 1-2، وترجمة موقوتة تحاكي تلاوة
const mushaf = {
  words: "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ ٱلْحَمْدُ لِلَّهِ ٱلَّذِىٓ أَنزَلَ عَلَىٰ عَبْدِهِ ٱلْكِتَٰبَ وَلَمْ يَجْعَل لَّهُۥ عِوَجَا قَيِّمًا لِّيُنذِرَ بَأْسًا شَدِيدًا".split(" "),
  ayah_starts: [0, 4, 8, 19],
  surahs: [
    { number: 1, name_ar: "الفاتحة", first_ayah: 0 },
    { number: 18, name_ar: "الكهف", first_ayah: 2 },
  ],
};
const events = [
  { t: 0, text: "بسم الله الرحمن الرحيم" },
  { t: 5, text: "الحمد لله الذي انزل على عبده الكتاب ولم يجعل له عوجا" },
  { t: 15, text: "قيما لينذر باسا شديدا" },
];
const tl = buildTimeline(events, mushaf);
assert.ok(tl.length >= 2, "timeline points");
assert.equal(tl[tl.length - 1].surah, 18);
assert.ok(tl[tl.length - 1].ayah >= 1);

const html = readFileSync(new URL("../public/quran/index.html", import.meta.url), "utf8");
assert.ok(html.includes("youtube-recitation.js?v=20261228-youtube2"), "tool script in page");
const tool = readFileSync(new URL("../public/quran/youtube-recitation.js", import.meta.url), "utf8");
assert.ok(tool.includes("أداة تشغيل القرآن من يوتيوب"), "third tool title");
assert.ok(tool.includes("__mishkatYoutubeInit"), "double-init guard");
assert.ok(tool.includes("mishkat:external-play"), "pauses other recitation");
console.log("youtube recitation ok");
