import assert from "node:assert";
import {readFileSync} from "node:fs";
const rec=readFileSync(new URL("../public/quran/recitation.js",import.meta.url),"utf8");
const vid=readFileSync(new URL("../public/quran/ayah-video.js",import.meta.url),"utf8");
// الاستثناء لسورة محمد (47) بصوت خليفة الطنيجي وحدها: ملف سورة متصل + توقيت آيات
assert.ok(rec.includes('surahServer:{47:{server:"https://cdn.mp3quran.net/audio/khalifa-tunaiji/r1/",read:24}}'),"tunaiji surah 47 override");
assert.equal((rec.match(/surahServer/g)||[]).length,2,"only one surahServer entry + resolver");
assert.ok(rec.includes("export function effectiveReciter(rec,surah)"),"resolver exported");
assert.ok(rec.includes("const r=effectiveReciter(reciter(),surah)"),"playCurrent uses resolver");
assert.ok(vid.includes("effectiveReciter(currentReciter(),surah)"),"video uses resolver");
// بقية سور الطنيجي تبقى ملفًا لكل آية كما هي
assert.ok(rec.includes('folder:"khalefa_al_tunaiji_64kbps"'),"tunaiji folder kept for other surahs");
console.log("tunaiji47 ok: surah 47 continuous source only, folder kept elsewhere");
