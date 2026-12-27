// مغيّر الصوت لا يكرر الصوت: القناتان معدّلتان معًا لا يمنى أصلية ويسرى معدّلة
import assert from "node:assert";
import fs from "node:fs";
const src=fs.readFileSync(new URL("../public/quran/audio-fx.js",import.meta.url),"utf8");
const m=src.match(/export const PITCH_WORKLET_SOURCE=`([\s\S]*?)`;/);
assert(m,"worklet source");
let Processor;
globalThis.sampleRate=48000;
globalThis.AudioWorkletProcessor=class{constructor(){this.port={onmessage:null};}};
globalThis.registerProcessor=(n,c)=>{Processor=c;};
eval(m[1]);
const n=48000*3,L=new Float32Array(n),R=new Float32Array(n);
for(let i=0;i<n;i++){const t=i/48000;
 L[i]=0.5*Math.sin(2*Math.PI*150*t)+0.25*Math.sin(2*Math.PI*300*t);
 R[i]=0.5*Math.sin(2*Math.PI*150*t+0.4)+0.25*Math.sin(2*Math.PI*300*t+0.4);}
const p=new Processor();p.port.onmessage({data:{factor:Math.pow(2,-2/12)}});
const oL=new Float32Array(n),oR=new Float32Array(n);
for(let s=0;s<n;s+=128)p.process([[L.subarray(s,s+128),R.subarray(s,s+128)]],[[oL.subarray(s,s+128),oR.subarray(s,s+128)]]);
const corr=(a,b,d=2048)=>{let so=0,sx=0,sox=0;for(let i=48000;i<2*48000;i++){so+=a[i]*a[i];sx+=b[i-d]*b[i-d];sox+=a[i]*b[i-d];}return sox/Math.sqrt(so*sx);};
assert(Math.abs(corr(oR,R))<0.2,"right channel must not stay dry/original: "+corr(oR,R));
assert(Math.abs(corr(oL,L))<0.2,"left channel shifted: "+corr(oL,L));
assert(corr(oL,oR,0)>0.99,"channels coherent single voice: "+corr(oL,oR,0));
console.log("voice-repeat ok: no dry right channel, channels coherent");
