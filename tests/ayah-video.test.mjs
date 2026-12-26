import assert from "node:assert/strict";
import {BACKGROUNDS,wrapLines,pickMimeType,videoFileName,buildSegments,drawBackground} from "../public/quran/ayah-video.js";

// مكتبة 100 صورة: 40 طبيعة و30 دينية و30 ألوان
assert.equal(BACKGROUNDS.length,100);
assert.equal(BACKGROUNDS.filter(b=>b.cat==="nature").length,40);
assert.equal(BACKGROUNDS.filter(b=>b.cat==="religious").length,30);
assert.equal(BACKGROUNDS.filter(b=>b.cat==="colors").length,30);
assert.equal(new Set(BACKGROUNDS.map(b=>b.id)).size,100);

// رسم كل خلفية دون خطأ على سياق وهمي
function fakeCtx(){
 const grad={addColorStop(){}};
 return new Proxy({},{get:(t,p)=>{
  if(p==="createLinearGradient"||p==="createRadialGradient")return()=>grad;
  if(p==="measureText")return t2=>({width:String(t2).length*10});
  return typeof p==="string"?()=>{}:undefined;
 },set:()=>true});
}
for(const bg of BACKGROUNDS)drawBackground(fakeCtx(),180,320,bg);

// لفّ نص الآية على أسطر دون فقد كلمة
const ayah="صٓ وَٱلۡقُرۡءَانِ ذِي ٱلذِّكۡرِ بَلِ ٱلَّذِينَ كَفَرُواْ فِي عِزَّةࣲ وَشِقَاقࣲ";
const lines=wrapLines(t=>t.length*10,ayah,200);
assert.equal(lines.join(" "),ayah);
assert.ok(lines.length>1);

// صيغة الفيديو: MP4 مفضل على الجوال ثم WebM
assert.ok(pickMimeType(c=>c==="video/mp4").includes("mp4"));
assert.ok(pickMimeType(c=>c.includes("webm")).includes("webm"));
assert.equal(pickMimeType(()=>false),"");
assert.equal(videoFileName(38,1,10,"video/mp4"),"mishkat-surah38-ayah1-10.mp4");
assert.equal(videoFileName(38,1,10,"video/webm"),"mishkat-surah38-ayah1-10.webm");

// مقاطع العرض متتابعة بلا فجوات
const segs=buildSegments([3,4.5,2],1);
assert.deepEqual(segs,[{ayah:1,start:0,end:3},{ayah:2,start:3,end:7.5},{ayah:3,start:7.5,end:9.5}]);

console.log("ayah-video ok: 100 backgrounds, wrap, mime, segments");
