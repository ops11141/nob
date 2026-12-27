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
assert(idx.includes("20261228-melodyneslider1"));
for(const s of [fx,sunan]){
  assert(s.includes("purity"),"valley purification");
  assert(s.includes("demud"),"de-mud clarity");
  assert(s.includes("predelay"),"filtered predelayed reverb");
  assert(s.includes("Math.pow(s.reverb/100,1.6)*0.30")||s.includes("Math.pow(ttsFxSettings.reverb/100,1.6)*0.30"),"gentle wet");
}
const six=["natural","grand","sad","calm","bright","mosque"];
for(const id of six)assert(fx.includes(id+":{label:"),"preset kept "+id);
assert(!fx.includes('melodyne:{label:'),"no melodyne slot in quran");
assert(!sunan.includes('<option value="melodyne">'),"no melodyne slot in sunan");
assert(fx.includes('melodyne:0'),"melodyne slider default zero off");
assert(fx.includes('"قوة ميلوداين"'),"melodyne slider present");
assert(fx.includes("melodyne:s.melodyne/100"),"slider controls amount");
for(const src of [fx,sunan]){
  assert(src.includes("synNoise"),"noise consonant separation");
  assert(src.includes("this.melAmount"),"melodyne amount");
}
console.log("voice-pure ok");
// شريط قوة ميلوداين مستقل افتراضيًا صفر، والأنماط الستة فقط دون تغيير قيمها
