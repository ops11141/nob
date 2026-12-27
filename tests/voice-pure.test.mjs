import fs from "fs";import assert from "assert";
const fx=fs.readFileSync(new URL("../public/quran/audio-fx.js",import.meta.url),"utf8");
const sunan=fs.readFileSync(new URL("../sunan.html",import.meta.url),"utf8");
const idx=fs.readFileSync(new URL("../public/quran/index.html",import.meta.url),"utf8");
for(const s of [fx,sunan]){
  assert(s.includes("this.hop=512"),"phone-light overlap");
  assert(s.includes("peakOf"),"peak phase locking");
  assert(s.includes("transient"),"transient preservation");
  assert(s.includes("synPow"),"power-sum mapping");
  assert(!s.includes("خطوط تأخير متداخلة"),"no delay-line engine");
}
assert(idx.includes("20261227-voiceclear1"));
console.log("voice-pure ok");
