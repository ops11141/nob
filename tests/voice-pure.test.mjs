import fs from "fs";import assert from "assert";
const fx=fs.readFileSync(new URL("../public/quran/audio-fx.js",import.meta.url),"utf8");
const sunan=fs.readFileSync(new URL("../sunan.html",import.meta.url),"utf8");
const idx=fs.readFileSync(new URL("../public/quran/index.html",import.meta.url),"utf8");
for(const s of [fx,sunan]){
  assert(s.includes("this.hop=256"),"dense overlap");
  assert(s.includes("peakOf"),"peak phase locking");
  assert(s.includes("transient"),"transient preservation");
  assert(s.includes("synPow"),"power-sum mapping");
  assert(!s.includes("خطوط تأخير متداخلة"),"no delay-line engine");
}
assert(idx.includes("20261227-melodyne1"));
for(const s of [fx,sunan]){
  assert(s.includes("purity"),"valley purification");
  assert(s.includes("demud"),"de-mud clarity");
  assert(s.includes("predelay"),"filtered predelayed reverb");
  assert(s.includes("Math.pow(s.reverb/100,1.6)*0.30")||s.includes("Math.pow(ttsFxSettings.reverb/100,1.6)*0.30"),"gentle wet");
}
const six=["natural","grand","sad","calm","bright","mosque"];
for(const id of six)assert(fx.includes(id+":{label:"),"preset kept "+id);
assert(fx.includes('melodyne:{label:"ميلوداين",reverb:0,hall:45,pitch:0,depth:0,presence:0,width:0,speed:1}'),"melodyne seventh slot");
assert(fx.indexOf("mosque:{")<fx.indexOf("melodyne:{"),"melodyne after mosque");
assert(sunan.includes('<option value="melodyne">ميلوداين</option>'),"sunan melodyne option");
for(const src of [fx,sunan]){
  assert(src.includes("synNoise"),"noise consonant separation");
  assert(src.includes("this.melodyne"),"melodyne engine flag");
}
console.log("voice-pure ok");
// خانة ميلوداين السابعة بجانب الأنماط الستة، دون تغيير قيمها
