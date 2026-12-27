import fs from "fs";import assert from "assert";
const fx=fs.readFileSync(new URL("../public/quran/audio-fx.js",import.meta.url),"utf8");
const sunan=fs.readFileSync(new URL("../sunan.html",import.meta.url),"utf8");
const idx=fs.readFileSync(new URL("../public/quran/index.html",import.meta.url),"utf8");
for(const s of [fx,sunan]){
  assert(s.includes("WSOLA"),"WSOLA engine like music speed apps");
  assert(s.includes("bestOffset"),"waveform similarity search at joins");
  assert(s.includes("produceGrain"),"overlap-add grains");
  assert(s.includes("cubic"),"cubic resampling");
  assert(!s.includes("خطوط تأخير متداخلة"),"no delay-line engine");
}
assert(idx.includes("20261228-wsola1"));
for(const s of [fx,sunan]){
  assert(s.includes("demud"),"de-mud clarity");
  assert(s.includes("predelay"),"filtered predelayed reverb");
  assert(s.includes("Math.pow(s.reverb/100,1.6)*0.30")||s.includes("Math.pow(ttsFxSettings.reverb/100,1.6)*0.30"),"gentle wet");
}
console.log("voice-pure ok");
