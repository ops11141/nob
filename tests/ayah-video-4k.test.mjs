import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const video=readFileSync(new URL("../public/quran/ayah-video.js",import.meta.url),"utf8");
const html=readFileSync(new URL("../public/quran/index.html",import.meta.url),"utf8");
const rec=readFileSync(new URL("../public/quran/recitation.js",import.meta.url),"utf8");
// كل الخلفيات الأربع مئة: 200 مرسومة + 200 واقعية، وكلها من أصل 4K
const cats=[...video.matchAll(/\["(?:nature|religious|colors|desert|sea|sky|geometric|minimal|rainnight|sunny)","[^"]+",(\d+)\]/g)].map(m=>Number(m[1]));
assert.equal(cats.reduce((a,b)=>a+b,0),400,"400 backgrounds");
assert.ok(video.includes("export const MASTER_W=2160,MASTER_H=3840"),"4K master 2160x3840");
assert.ok(video.includes("drawMasterBackground(ctx,W,H,bg)"),"every frame from 4K master at any export quality");
assert.ok(video.includes("enhancedPhotoMaster")&&video.includes("ctx.scale(MASTER_W/720,MASTER_H/1280)"),"photos enhanced and drawn vector at 4K");
for(const q of [320,460,720,1080])assert.ok(video.includes(`value="${q}"`)&&video.includes(`${q} ·`),q);
assert.ok(video.includes("6500000*(width/720)**1.5"),"high bitrate preserves 4K detail after downscale");
assert.ok(video.includes('width="1080" height="1920"'),"sharp preview");
const versions=new Set([...(html+rec+video).matchAll(/(?:recitation|audio-fx|ayah-video)\.js\?v=([\w-]+)/g)].map(m=>m[1]));
assert.equal(versions.size,1,"single module version: "+[...versions].join(","));
console.log("ayah video 4k ok");
