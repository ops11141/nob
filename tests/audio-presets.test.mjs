// عشرة إعدادات مشهورة وخمس خانات حفظ في مضبط صوت التلاوة
import assert from "node:assert";
const store=new Map();
globalThis.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const {FX_WORLD_PRESETS,FX_PRESETS,FX_SLOT_COUNT,audioFx}=await import("../public/quran/audio-fx.js");
const world=Object.entries(FX_WORLD_PRESETS);
assert.equal(world.length,10,"عشرة إعدادات مشهورة");
assert.equal(new Set(world.map(([,p])=>p.label)).size,10,"أسماء عربية مميزة");
for(const [id,p] of world){
 for(const k of ["reverb","hall","pitch","depth","presence","width","speed"])
  assert.ok(Number.isFinite(p[k]),id+"."+k);
 assert.ok(p.pitch>=-12&&p.pitch<=12&&p.speed>=0.5&&p.speed<=1.5,id+" ضمن الحدود");
}
assert.equal(new Set(world.map(([,p])=>JSON.stringify(p))).size,10,"كل إعداد مختلف فعلًا");
assert.ok(Object.keys(FX_PRESETS).length>=6,"الأنماط السابقة باقية");
for(const [id,p] of [...Object.entries(FX_PRESETS),...world]) assert.equal(p.pitch,0,id+" مغيّر الصوت صفر");
assert.equal(FX_SLOT_COUNT,5,"خمس خانات");
assert.deepEqual(audioFx.slots,[null,null,null,null,null],"الخانات فارغة أولًا");
// حفظ إعداد فعلي واستدعاؤه بعد تغييره
audioFx.applyPreset("cinematic");
assert.equal(audioFx.settings.preset,"cinematic");
assert.equal(audioFx.settings.pitch,0,"مغيّر الصوت صفر في الفلاتر كلها");
audioFx.saveSlot(2,"إعدادي السينمائي");
audioFx.applyPreset("natural");
assert.equal(audioFx.settings.pitch,0);
assert.equal(audioFx.recallSlot(2),true);
assert.equal(audioFx.settings.pitch,0,"الاستدعاء أعاد النغمة صفرًا");
assert.equal(audioFx.settings.reverb,45,"الاستدعاء أعاد الصدى");
assert.equal(audioFx.slots[2].name,"إعدادي السينمائي");
assert.ok(store.has("mishkat-audio-fx-slots-v1"),"محفوظة على الجهاز");
assert.equal(audioFx.deleteSlot(2),true);
assert.equal(audioFx.slots[2],null);
assert.equal(audioFx.recallSlot(2),false,"الفارغة لا تُستدعى");
console.log("audio-presets ok:",world.map(([,p])=>p.label).join("، "));
