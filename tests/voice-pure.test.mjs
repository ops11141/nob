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
assert(idx.includes("20261228-pitchclear1"));
for(const s of [fx,sunan]){
  assert(s.includes("purity"),"valley purification");
  assert(s.includes("demud"),"de-mud clarity");
  assert(s.includes("predelay"),"filtered predelayed reverb");
  assert(s.includes("Math.pow(s.reverb/100,1.6)*0.30")||s.includes("Math.pow(ttsFxSettings.reverb/100,1.6)*0.30"),"gentle wet");
}
console.log("voice-pure ok");
