import assert from "node:assert";
import {readFileSync} from "node:fs";
const rec=readFileSync(new URL("../public/quran/recitation.js",import.meta.url),"utf8");
const html=readFileSync(new URL("../public/quran/index.html",import.meta.url),"utf8");
const vid=readFileSync(new URL("../public/quran/ayah-video.js",import.meta.url),"utf8");
const entries=[...rec.matchAll(/\{id:"([^"]+)",name:"([^"]+)",(?:folder:"([^"]+)"|server:"([^"]+)")/g)];
assert.equal(entries.length,63,"63 reciters");
assert.equal(new Set(entries.map(e=>e[1])).size,63,"unique ids");
assert.equal(new Set(entries.map(e=>e[2])).size,63,"unique names");
const expected={
 "hani-rifai":"Hani_Rifai_192kbps","salah-budair":"Salah_Al_Budair_128kbps",
 "abdulmuhsin-qasim":"Muhsin_Al_Qasim_192kbps","khalid-qahtani":"Khaalid_Abdullaah_al-Qahtaanee_192kbps",
 "abdullah-matroud":"Abdullah_Matroud_128kbps","muhammad-jibreel":"Muhammad_Jibreel_128kbps",
 "ahmad-neana":"Ahmed_Neana_128kbps","muhammad-tablawi":"Mohammad_al_Tablaway_128kbps",
 "ayman-sowaid":"Ayman_Sowaid_64kbps","ibrahim-akhdar":"Ibrahim_Akhdar_32kbps",
 "khalifa-tunaiji":"khalefa_al_tunaiji_64kbps"};
for(const [id,folder] of Object.entries(expected)){
 const e=entries.find(x=>x[1]===id);
 assert.ok(e,id+" present");
 assert.equal(e[3],folder,id+" folder");
}
for(const src of [rec,html,vid]) assert.ok(!src.includes("20261228-4kall1"),"old version gone");
assert.ok(html.includes("recitation.js?v=20261230-numbered1"));
assert.ok(vid.includes("recitation.js?v=20261230-numbered1"));
assert.ok(rec.includes("audio-fx.js?v=20261230-numbered1"));
assert.ok(vid.includes("audio-fx.js?v=20261230-numbered1"));
assert.equal((rec.match(/new Option\(`\$\{i\+1\}\. \$\{r\.name\}`,r\.id\)/g)||[]).length,2,"both reciter selects numbered 1..63");
console.log("reciters63 ok: 63 unique, 11 new folders, one version, numbered selects");
