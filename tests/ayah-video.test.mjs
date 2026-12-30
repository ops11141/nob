import assert from "node:assert/strict";
import {BACKGROUNDS,wrapLines,pickMimeType,normalizeMime,videoFileName,buildSegments,segmentIndexAt,drawBackground,videoDimensions,VIDEO_QUALITIES,sliceRange,bytesToBase64,nativeVideoBridge,isOldAndroidWebView,recordingComplete,normalizeMp4Duration,normalizeMp4Blob,videoBitrate,videoFps,stopAllSounds} from "../public/quran/ayah-video.js";

// مكتبة 400 صورة محترمة: 200 سابقة و100 مطر ليلي و100 مشمسة سماء وبحر ونهر
assert.equal(BACKGROUNDS.length,400);
assert.equal(BACKGROUNDS.filter(b=>b.cat==="nature").length,40);
assert.equal(BACKGROUNDS.filter(b=>b.cat==="religious").length,30);
assert.equal(BACKGROUNDS.filter(b=>b.cat==="colors").length,30);
for(const cat of ["desert","sea","sky","geometric","minimal"])
 assert.equal(BACKGROUNDS.filter(b=>b.cat===cat).length,20,cat);
assert.equal(BACKGROUNDS.filter(b=>b.cat==="rainnight").length,100);
assert.equal(BACKGROUNDS.filter(b=>b.cat==="sunny").length,100);
assert.equal(new Set(BACKGROUNDS.map(b=>b.id)).size,400);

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
assert.equal(videoFileName(38,1,10,"video/mp4",123),"mishkat-surah38-ayah1-10-123.mp4");
assert.equal(videoFileName(38,1,10,"video/webm",123),"mishkat-surah38-ayah1-10-123.webm");
assert.notEqual(videoFileName(43,1,5,"video/mp4",1),videoFileName(43,1,5,"video/mp4",2));
assert.equal(normalizeMime("video/mp4;codecs=avc1.640028,mp4a.40.2"),"video/mp4");
assert.equal(normalizeMime("video/webm;codecs=vp9,opus"),"video/webm");

// مقاطع العرض متتابعة بلا فجوات
const segs=buildSegments([3,4.5,2],1);
assert.deepEqual(segs,[{ayah:1,start:0,end:3},{ayah:2,start:3,end:7.5},{ayah:3,start:7.5,end:9.5}]);

// جودات التصدير الأربع بأبعاد عمودية 16:9
assert.deepEqual(VIDEO_QUALITIES,[320,460,720,1080]);
assert.deepEqual(videoDimensions(320),{width:320,height:568});
assert.deepEqual(videoDimensions(460),{width:460,height:818});
assert.deepEqual(videoDimensions(720),{width:720,height:1280});
assert.deepEqual(videoDimensions(1080),{width:1080,height:1920});
assert.deepEqual(videoDimensions(999),{width:720,height:1280});

// قصّ مقطع الآيات فقط: سورة ص 1-2 عند الدوسري نحو 0.25 ميغا بدل 13 ميغا كاملة
const slice=sliceRange(13594951,848.694,0,16.625);
assert.ok(slice.bytes<300000,slice.bytes);
assert.equal(sliceRange(13594951,848.694,0,800),null); // أغلب السورة: الكامل أوفر
assert.equal(sliceRange(0,0,0,10),null);

// جسر التطبيق الأصلي: Base64 سليمة وكشف العارض القديم بلا جسر
assert.equal(bytesToBase64(new Uint8Array([0,1,2,250,251,252])),"AAEC+vv8");
assert.equal(Buffer.from(bytesToBase64(new Uint8Array([9,8,7,6,5])),"base64").join(","),"9,8,7,6,5");
const bridge={beginVideo(){},appendVideo(){},finishVideo(){}};
assert.equal(nativeVideoBridge({MishkatNative:bridge}),bridge);
assert.equal(nativeVideoBridge({}),null);
assert.equal(isOldAndroidWebView("Mozilla/5.0 (Linux; Android 13; TECNO; wv) AppleWebKit",null),true);
assert.equal(isOldAndroidWebView("Mozilla/5.0 (Linux; Android 13; TECNO; wv) AppleWebKit",bridge),false);
assert.equal(isOldAndroidWebView("Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile",null),false);

// إنهاء التسجيل بساعة الصوت: بسملة وآية 1 من سورة محمد عند الدوسري 10.545 ثانية
// لا ينتهي عند 6.9 ثانية من ساعة الصوت ولو مرّ زمن الحائط كله، وينتهي بعد اكتمالها
assert.equal(recordingComplete(100+6.9,100,10.545,false),false);
assert.equal(recordingComplete(100+10.545,100,10.545,true),false); // ذيل قصير بعد النهاية
assert.equal(recordingComplete(100+10.545+0.4,100,10.545,true),true);
assert.equal(recordingComplete(100+10.545+0.4,100,10.545,false),false); // المصدر لم ينتهِ بعد
assert.equal(recordingComplete(100+10.545+2.1,100,10.545,false),true); // احتياط ضياع حدث الانتهاء

// الصور الواقعية 200: 100 مطر ليلي و100 مشمسة في 8 دفعات
const photoBgs=BACKGROUNDS.filter(b=>b.photo);
assert.equal(photoBgs.length,200);
assert.equal(new Set(photoBgs.map(b=>b.chunk)).size,8);
for(const chunk of [...new Set(photoBgs.map(b=>b.chunk))]){
 const m=await import(`../public/quran/photos-${chunk}.js`);
 assert.equal(m.PHOTOS.length,25,chunk);
 for(const u of m.PHOTOS)assert.ok(u.startsWith("data:image/jpeg;base64,/9j/"),chunk);
}
console.log("ayah-video ok: 400 backgrounds (200 realistic photos), wrap, mime, segments, qualities 320/460/720/1080, audio-clock end");

// تطبيع بيانات مدة MP4: فيديو محمد الزخرف 1-5 كامل 34.75 ثانية بمقياس
// 240000 ظهر في حالة واتساب 7 ثوانٍ، فيصير mvhd بمقياس 1000 ومدة مللي ثانية
function box(type,payload){const b=new Uint8Array(8+payload.length);const dv=new DataView(b.buffer);dv.setUint32(0,b.length);b.set([...type].map(c=>c.charCodeAt(0)),4);b.set(payload,8);return b;}
function cat(...parts){const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let o=0;for(const p of parts){out.set(p,o);o+=p.length;}return out;}
const mvhdPayload=new Uint8Array(100);{const dv=new DataView(mvhdPayload.buffer);dv.setUint32(12,240000);dv.setUint32(16,8339915);}
const tkhdPayload=new Uint8Array(84);{const dv=new DataView(tkhdPayload.buffer);dv.setUint32(20,8168056);}
const mp4=cat(box("ftyp",new Uint8Array(16)),box("moov",cat(box("mvhd",mvhdPayload),box("trak",box("tkhd",tkhdPayload)))));
const fixed=normalizeMp4Duration(mp4,34.75);
{const dv=new DataView(fixed.buffer);const moov=24;const mv=moov+8;
 assert.equal(dv.getUint32(mv+20),1000);
 assert.equal(dv.getUint32(mv+24),34750);
 const tk=mv+108+8;
 assert.equal(dv.getUint32(tk+28),34750);}
assert.equal(normalizeMp4Duration(new Uint8Array([1,2,3]),5).length,3);

// إيقاف جميع الأصوات: عناصر الصوت والفيديو في الصفحة وقراءة المتصفح
let paused=0,cancelled=0;
stopAllSounds({querySelectorAll:()=>[ {pause(){paused++;}}, {pause(){paused++;}} ]},
 {speechSynthesis:{cancel(){cancelled++;}}});
assert.equal(paused,2);assert.equal(cancelled,1);

// فيديو طويل بلا انهيار ذاكرة: معدل بت مسقوف وإطارات أقل وتطبيع بلا نسخ كامل
assert.equal(videoBitrate(720,60),2500000);
assert.ok(videoBitrate(720,600)<900000,videoBitrate(720,600));
assert.ok((videoBitrate(720,600)+128000)*600/8<=72*1048576);
assert.equal(videoFps(60),30);assert.equal(videoFps(600),30);
{
 const big=new Blob([mp4,new Uint8Array(5*1048576)],{type:"video/mp4"});
 const fixedBlob=await normalizeMp4Blob(big,34.75,"video/mp4");
 assert.equal(fixedBlob.size,big.size);
 const head=new Uint8Array(await fixedBlob.slice(0,mp4.length).arrayBuffer());
 const dv=new DataView(head.buffer);assert.equal(dv.getUint32(24+8+20),1000);
 assert.equal(dv.getUint32(24+8+24),34750);
}
console.log("ayah-video long ok: capped bitrate, 5fps, moov-only normalize");

// فجوة الصمت بين الآيات لا تومض بالآية الأخيرة
{
 const sg=[{ayah:51,start:0,end:15.755},{ayah:52,start:16.21,end:23.595},{ayah:56,start:57.48,end:63.594}];
 assert.equal(segmentIndexAt(sg,0),0);
 assert.equal(segmentIndexAt(sg,15.9),0); // فجوة: تبقى 51
 assert.equal(segmentIndexAt(sg,16.3),1);
 assert.equal(segmentIndexAt(sg,99),2);
}
console.log("ayah-video order ok: gaps keep previous ayah");
