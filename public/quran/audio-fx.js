// ضبط صوت التلاوة داخل المصحف — مِشكاة
// صدى واتساع وتفخيم/تنحيف حقيقي لطبقة الصوت وسرعة ومستوى، تُطبَّق فورًا أثناء الاستماع.
// مصدرا الصوت (EveryAyah وcdn.mp3quran.net) يرسلان Access-Control-Allow-Origin: *
// فتمرّ التلاوة عبر WebAudio بأمان دون صمت، وتبقى السرعة مستقلة عن طبقة الصوت.
export const FX_DEFAULTS={preset:"natural",melodyne:0,reverb:0,hall:45,pitch:0,depth:0,presence:0,width:0,speed:1,volume:100};
export const FX_PRESETS={
 natural:{label:"طبيعي",reverb:0,hall:45,pitch:0,depth:0,presence:0,width:0,speed:1},
 grand:{label:"فخم",reverb:28,hall:55,pitch:0,depth:9,presence:-2,width:45,speed:0.96},
 sad:{label:"حزين",reverb:58,hall:80,pitch:0,depth:5,presence:-7,width:35,speed:0.88},
 calm:{label:"هادئ",reverb:38,hall:60,pitch:0,depth:3,presence:-4,width:40,speed:0.92},
 bright:{label:"مشرق",reverb:10,hall:32,pitch:0,depth:-6,presence:9,width:25,speed:1.04},
 mosque:{label:"صدى مسجد",reverb:65,hall:85,pitch:0,depth:6,presence:0,width:60,speed:0.95},
};
// عشرة إعدادات مشهورة عالميًا بتأثيرات جميلة معدّلة مسبقًا، بأسماء عربية
export const FX_WORLD_PRESETS={
 haramHall:{label:"قاعة الحرم",reverb:72,hall:92,pitch:0,depth:7,presence:1,width:65,speed:0.95},
 radioStudio:{label:"استوديو إذاعي",reverb:6,hall:22,pitch:0,depth:4,presence:6,width:12,speed:1},
 cinematic:{label:"صوت سينمائي",reverb:45,hall:70,pitch:0,depth:11,presence:-3,width:80,speed:0.93},
 nightWhisper:{label:"همس الليل",reverb:52,hall:64,pitch:0,depth:2,presence:-8,width:55,speed:0.9},
 calmDawn:{label:"فجر هادئ",reverb:34,hall:58,pitch:0,depth:3,presence:-2,width:42,speed:0.94},
 goldenDome:{label:"قبة ذهبية",reverb:62,hall:88,pitch:0,depth:8,presence:2,width:70,speed:0.95},
 deepValley:{label:"وادي عميق",reverb:82,hall:98,pitch:0,depth:10,presence:-6,width:85,speed:0.91},
 morningBreeze:{label:"نسيم الصباح",reverb:18,hall:40,pitch:0,depth:-3,presence:7,width:38,speed:1.02},
 warmMajlis:{label:"مجلس دافئ",reverb:24,hall:46,pitch:0,depth:8,presence:-1,width:30,speed:0.97},
 pureLight:{label:"نور صافٍ",reverb:12,hall:34,pitch:0,depth:-5,presence:10,width:48,speed:1.03},
};
export const FX_ALL_PRESETS={...FX_PRESETS,...FX_WORLD_PRESETS};
// النغمة الأصلية «صول»، وكل درجة نصف نغمة موسيقية تنقلها لاسمها التالي
export const NOTE_NAMES=["دو","دو♯","ري","ري♯","مي","فا","فا♯","صول","صول♯","لا","لا♯","سي"];
export function noteName(pitch){const i=((7+Math.round(pitch))%12+12)%12;const oct=Math.floor((7+Math.round(pitch))/12);return NOTE_NAMES[i]+(oct<0?" أعمق":oct>0?" أعلى":"");}
const STORE_KEY="mishkat-audio-fx-v1";
const SLOTS_KEY="mishkat-audio-fx-slots-v1";
export const FX_SLOT_COUNT=5;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,Number.isFinite(v)?v:a));
// مغيّر صوت احترافي بمحلّل طيفي (Phase Vocoder) وحفظ طابع الصوت وقفل طور،
// لا خطوط تأخير مشوّهة ولا خلط مع الأصلي، فتتغير النغمة بنقاء دون ازدواج أو رعب.
// عند الصفر يمرّ الصوت كما هو تمامًا دون معالجة.
export const PITCH_WORKLET_SOURCE=`// مغيّر صوت احترافي منقّى: محلّل طيفي (Phase Vocoder) بتداخل كثيف وقفل طور
// على قمم التوافقيات وحفظ هجمات الحروف وطابع صوت القارئ (Formant Preservation)،
// حتى تتغير النغمة رفعًا وخفضًا ويبقى الصوت طبيعيًا صوتَ صاحبه،
// ودون أي خلط مع الأصلي فلا ازدواج. عند الصفر يمرّ الصوت كما هو تمامًا.
class MishkatPitch extends AudioWorkletProcessor{
 constructor(){
  super();
  this.N=2048;this.hop=256;this.half=this.N/2;
  this.factor=1;this.target=1;this.wet=0;this.wetTarget=0;this.active=false;this.melAmount=0;
  this.win=new Float32Array(this.N);
  for(let i=0;i<this.N;i++)this.win[i]=0.5-0.5*Math.cos(2*Math.PI*i/this.N);
  this.rev=new Int32Array(this.N);
  for(let i=0;i<this.N;i++){let r=0,x=i;for(let b=0;b<11;b++){r=(r<<1)|(x&1);x>>=1;}this.rev[i]=r;}
  this.cosT=new Float32Array(this.half);this.sinT=new Float32Array(this.half);
  for(let i=0;i<this.half;i++){this.cosT[i]=Math.cos(2*Math.PI*i/this.N);this.sinT[i]=Math.sin(2*Math.PI*i/this.N);}
  this.ring=1<<15;this.mask=this.ring-1;this.dryL=new Float32Array(this.ring);
  this.ch=[0,1].map(()=>({
   inBuf:new Float32Array(this.ring),outBuf:new Float32Array(this.ring),norm:new Float32Array(this.ring),
   re:new Float32Array(this.N),im:new Float32Array(this.N),
   lastPhase:new Float32Array(this.half+1),sumPhase:new Float32Array(this.half+1),synPhase:new Float32Array(this.half+1),
   anaMag:new Float32Array(this.half+1),anaFreq:new Float32Array(this.half+1),anaPhase:new Float32Array(this.half+1),
   synSrc:new Int32Array(this.half+1),peakOf:new Int32Array(this.half+1),peakList:new Int32Array(this.half+1),
   synMag:new Float32Array(this.half+1),synPow:new Float32Array(this.half+1),synFreq:new Float32Array(this.half+1),synBest:new Float32Array(this.half+1),synNoise:new Uint8Array(this.half+1),
   logMag:new Float32Array(this.half+1),prevMag:new Float32Array(this.half+1),env:new Float32Array(this.half+1),prefix:new Float64Array(this.half+2),
   primed:false,fluxAvg:0,gain:1,prevEnergy:0
  }));
  this.total=0;this.frameEnd=this.N;this.mono=true;
  this.port.onmessage=e=>{
   if(e.data&&e.data.melodyne!==undefined)this.melAmount=Math.min(1,Math.max(0,Number(e.data.melodyne)||0));
   if(e.data&&e.data.factor){
    this.target=Math.min(2,Math.max(0.5,e.data.factor));
    this.wetTarget=Math.abs(this.target-1)<0.0005?0:1;
    if(this.wetTarget===1&&!this.active){this.active=true;this.frameEnd=this.total+this.hop;
     for(const c of this.ch){c.primed=false;c.outBuf.fill(0);c.norm.fill(0);c.gain=1;}}
   }};
 }
 fft(re,im,inverse){
  const N=this.N,rev=this.rev;
  for(let i=0;i<N;i++){const j=rev[i];if(j>i){
   let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t;}}
  for(let len=2;len<=N;len<<=1){
   const step=N/len,halfLen=len/2;
   for(let i=0;i<N;i+=len){
    for(let k=0;k<halfLen;k++){
     const tw=k*step,wr=this.cosT[tw],wi=(inverse?1:-1)*this.sinT[tw];
     const a=i+k,b=a+halfLen;
     const xr=re[b]*wr-im[b]*wi,xi=re[b]*wi+im[b]*wr;
     re[b]=re[a]-xr;im[b]=im[a]-xi;re[a]+=xr;im[a]+=xi;
    }
   }
  }
  if(inverse){const s=1/N;for(let i=0;i<N;i++){re[i]*=s;im[i]*=s;}}
 }
 processFrame(c,frameStart){
  const N=this.N,half=this.half,sr=sampleRate;
  const freqPerBin=sr/N,expct=2*Math.PI*this.hop/N;
  const re=c.re,im=c.im;
  for(let i=0;i<N;i++){re[i]=c.inBuf[(frameStart+i)&this.mask]*this.win[i];im[i]=0;}
  this.fft(re,im,false);
  let maxMag=0,anaEnergy=0,flux=0,fluxCount=0;
  for(let k=0;k<=half;k++){
   const mag=Math.sqrt(re[k]*re[k]+im[k]*im[k]),phase=Math.atan2(im[k],re[k]);
   let delta=0;
   if(c.primed){
    delta=phase-c.lastPhase[k]-k*expct;
    delta-=2*Math.PI*Math.round(delta/(2*Math.PI));
   }
   c.lastPhase[k]=phase;
   c.anaMag[k]=mag;c.anaPhase[k]=phase;
   c.anaFreq[k]=k*freqPerBin+delta/(2*Math.PI)*sr/this.hop;
   c.logMag[k]=Math.log(mag+1e-7);
   if(mag>maxMag)maxMag=mag;
   anaEnergy+=mag*mag;
   if(c.primed&&k>2&&mag>maxMag*0.002){const d=mag/(c.prevMag[k]+1e-7);if(d>1)flux+=Math.min(2,d-1);fluxCount++;}
  }
  const wasPrimed=c.primed;
  c.primed=true;
  // كشف هجمة حرف: قفزة طيفية مفاجئة، عندها تُعاد الأطوار لهوية التحليل
  // حتى تبقى بداية الحرف حادة طبيعية لا ممسوحة مموّهة
  const fluxNorm=fluxCount?flux/fluxCount:0;
  const transient=wasPrimed&&fluxNorm>Math.max(0.22,c.fluxAvg*2.4)&&anaEnergy>c.prevEnergy*1.25;
  if(!transient)c.fluxAvg=c.fluxAvg*0.92+fluxNorm*0.08;
  c.prevEnergy=anaEnergy;
  for(let k=0;k<=half;k++)c.prevMag[k]=c.anaMag[k];
  // غلاف الطابع بتنعيم لوغاريتمي عرضه يتناسب مع التردد:
  // ضيق عند الجهير حتى لا يذوب، وواسع عند الحاد حتى لا يخشخش
  c.prefix[0]=0;
  for(let k=0;k<=half;k++)c.prefix[k+1]=c.prefix[k]+c.logMag[k];
  for(let k=0;k<=half;k++){
   const hw=Math.min(90,Math.max(3,Math.round(k*0.18)));
   const a=Math.max(0,k-hw),b=Math.min(half,k+hw);
   c.env[k]=Math.exp((c.prefix[b+1]-c.prefix[a])/(b-a+1));
  }
  // قمم التوافقيات: كل خانة تنتمي لقمتها، وطورها مقفل على طور القمة
  let peakCount=0;
  const thresh=maxMag*0.004;
  for(let k=1;k<half;k++){
   if(c.anaMag[k]>thresh&&c.anaMag[k]>=c.anaMag[k-1]&&c.anaMag[k]>c.anaMag[k+1])c.peakList[peakCount++]=k;
  }
  if(peakCount===0){c.peakList[0]=Math.max(1,Math.round(120/freqPerBin));peakCount=1;}
  let pi=0;
  for(let k=0;k<=half;k++){
   while(pi<peakCount-1&&k>(c.peakList[pi]+c.peakList[pi+1])/2)pi++;
   c.peakOf[k]=c.peakList[pi];
  }
  // التركيب: نقل كسري بين خانتين وجمع بالقوة لا بالمقدار،
  // فلا تتضخم التصادمات عند الخفض ولا تثقب الفجوات عند الرفع
  c.synPow.fill(0);c.synFreq.fill(0);c.synSrc.fill(-1);c.synBest.fill(0);c.synNoise.fill(0);
  const f=this.factor,mel=this.melAmount;
  for(let k=0;k<=half;k++){
   const peakMag=c.anaMag[c.peakOf[k]]+1e-9,ratio=c.anaMag[k]/peakMag;
   // أسلوب Melodyne: فصل مكوّن الضجيج/حروف الاحتكاك العالية عن النغمة،
   // فتبقى الحروف في موضعها الطبيعي لا تنزاح ولا تتموّه مع رفع النغمة وخفضها
   let tonalScale=1;
   if(mel>0&&k*freqPerBin>2400&&ratio<0.38){
    const contrib=c.anaMag[k]*mel,pow2=contrib*contrib;
    c.synPow[k]+=pow2;
    if(contrib>c.synBest[k]){c.synBest[k]=contrib;c.synFreq[k]=c.anaFreq[k];c.synSrc[k]=k;c.synNoise[k]=1;}
    tonalScale=1-mel;
    if(tonalScale<=0)continue;
   }
   const pos=k*f;
   if(pos>half)continue;
   let corr=1;
   const j0=Math.floor(pos);
   if(k>2&&j0>2){
    corr=c.env[Math.min(half,j0)]/(c.env[k]+1e-9);
    // حفظ طابع الصوت (Formant) أقوى في خانة ميلوداين حتى عند الأوكتاف الكامل
    corr=Math.pow(Math.min(3+mel,Math.max(0.3-0.05*mel,corr)),0.85+0.15*mel);
   }
   const purity=(0.22-0.14*mel)+(0.78+0.14*mel)*Math.min(1,ratio*(2.5+0.7*mel)),contrib=c.anaMag[k]*corr*purity*tonalScale,pow2=contrib*contrib,frac=pos-j0;
   c.synPow[j0]+=pow2*(1-frac);
   if(j0<half)c.synPow[j0+1]+=pow2*frac;
   const jn=Math.round(pos);
   if(contrib>c.synBest[jn]){c.synBest[jn]=contrib;c.synFreq[jn]=c.anaFreq[k]*f;c.synSrc[jn]=k;c.synNoise[jn]=0;}
  }
  let synEnergy=0;
  for(let k=0;k<=half;k++){c.synMag[k]=Math.sqrt(c.synPow[k]);synEnergy+=c.synPow[k];}
  // سد فجوات صغيرة عند الرفع باستيفاء المقدار من الجارين
  for(let k=1;k<half;k++){
   if(c.synMag[k]===0&&c.synMag[k-1]>0&&c.synMag[k+1]>0){
    c.synMag[k]=(c.synMag[k-1]+c.synMag[k+1])/2;
    if(c.synSrc[k]<0)c.synSrc[k]=c.synSrc[k-1];
   }
  }
  // معايرة طاقة الإطار: مستوى المعدّل كالأصلي، بلا نفخ ولا خفوت مموّج
  if(synEnergy>0&&anaEnergy>0){
   const target=Math.min(1.6,Math.max(0.65,Math.sqrt(anaEnergy/synEnergy)));
   c.gain+=(target-c.gain)*0.25;
  }
  // تقدّم طور القمم وحدها، وبقية الخانات مقفلة عليها بفارق طورها الأصلي
  for(let n=0;n<peakCount;n++){
   const p=c.peakList[n],jp=Math.round(p*f);
   if(jp>half)continue;
   if(transient||!wasPrimed)c.sumPhase[jp]=c.anaPhase[p];
   else{
    let delta=c.anaFreq[p]*f-jp*freqPerBin;
    c.sumPhase[jp]+=delta*2*Math.PI*this.hop/sr+jp*expct;
   }
  }
  for(let k=0;k<=half;k++){
   const src=c.synSrc[k];
   if(src>=0&&c.synNoise[k]){
    c.synPhase[k]=c.anaPhase[src];
   }else if(src>=0){
    const p=c.peakOf[src],jp=Math.min(half,Math.round(p*f));
    c.synPhase[k]=c.sumPhase[jp]+(c.anaPhase[src]-c.anaPhase[p]);
   }else{
    let delta=c.synFreq[k]-k*freqPerBin;
    c.sumPhase[k]+=delta*2*Math.PI*this.hop/sr+k*expct;
    c.synPhase[k]=c.sumPhase[k];
   }
   const mag=c.synMag[k]*c.gain;
   re[k]=mag*Math.cos(c.synPhase[k]);
   im[k]=mag*Math.sin(c.synPhase[k]);
  }
  for(let k=1;k<half;k++){re[N-k]=re[k];im[N-k]=-im[k];}
  im[0]=0;im[half]=0;
  this.fft(re,im,true);
  for(let i=0;i<N;i++){
   const p=(frameStart+i)&this.mask,w=this.win[i];
   c.outBuf[p]+=re[i]*w;c.norm[p]+=w*w;
  }
 }
 process(inputs,outputs){
  const inp=inputs[0],out=outputs[0];
  if(!inp.length||!out.length)return true;
  const frames=out[0].length,sr=sampleRate;
  let mono=inp.length<2;
  if(!mono){mono=true;for(let i=0;i<frames;i++)if(inp[0][i]!==inp[1][i]){mono=false;break;}}
  if(!mono&&this.mono){const c=this.ch[1];c.primed=false;c.outBuf.fill(0);c.norm.fill(0);}
  this.mono=mono;
  const fadeStep=1/(0.04*sr);
  for(let i=0;i<frames;i++){
   {const l=inp[0]?inp[0][i]:0,r=inp.length>1&&inp[1]?inp[1][i]:l;
    this.ch[0].inBuf[this.total&this.mask]=(l+r)/2;
    this.ch[1].inBuf[this.total&this.mask]=r;this.dryL[this.total&this.mask]=l;}
   this.total++;
   if(this.active){
    while(this.frameEnd<=this.total){
     this.factor+=(this.target-this.factor)*0.3;
     if(Math.abs(this.target-this.factor)<0.0002)this.factor=this.target;
     const frameStart=this.frameEnd-this.N;
     this.processFrame(this.ch[0],frameStart);
     this.frameEnd+=this.hop;
    }
   }
   if(this.wet<this.wetTarget)this.wet=Math.min(this.wetTarget,this.wet+fadeStep);
   else if(this.wet>this.wetTarget)this.wet=Math.max(this.wetTarget,this.wet-fadeStep);
   if(this.wet===0&&this.wetTarget===0)this.active=false;
   const readPos=this.total-this.N;
   for(let ch=0;ch<out.length;ch++){
    const c=this.ch[0],p=readPos&this.mask;
    const dry=ch===0?this.dryL[p]:this.ch[1].inBuf[p];
    let wetSig=dry;
    if(this.active||this.wet>0){
     const n=c.norm[p];
     wetSig=n>0.05?c.outBuf[p]/n:dry;
    }
    out[ch][i]=this.wet>=1?wetSig:dry*(1-this.wet)+wetSig*this.wet;
   }
   {const p=readPos&this.mask;this.ch[0].outBuf[p]=0;this.ch[0].norm[p]=0;this.ch[1].outBuf[p]=0;this.ch[1].norm[p]=0;}
  }
  return true;
 }
}
registerProcessor("mishkat-pitch",MishkatPitch);`;
function loadSettings(){
 try{const raw=localStorage.getItem(STORE_KEY);if(raw)return sanitize(JSON.parse(raw));}catch(e){}
 return {...FX_DEFAULTS};
}

function loadSlots(){
 try{const raw=localStorage.getItem(SLOTS_KEY);if(raw){const a=JSON.parse(raw);
  if(Array.isArray(a))return Array.from({length:FX_SLOT_COUNT},(_,i)=>{
   const it=a[i];if(!it||typeof it!=="object"||!it.settings)return null;
   return {name:String(it.name||"").slice(0,40),settings:sanitize(it.settings),savedAt:it.savedAt||null};});}}catch(e){}
 return Array.from({length:FX_SLOT_COUNT},()=>null);
}
function sanitize(s){
 const o={...FX_DEFAULTS,...(s||{})};
 o.reverb=clamp(o.reverb,0,100);o.hall=clamp(o.hall,0,100);o.pitch=clamp(o.pitch,-12,12);
 o.depth=clamp(o.depth,-12,12);o.presence=clamp(o.presence,-12,12);o.width=clamp(o.width,0,100);
 o.speed=clamp(o.speed,0.5,1.5);o.volume=clamp(o.volume,0,120);
 if(o.preset==="melodyne")o.preset="natural";
 if(!FX_ALL_PRESETS[o.preset])o.preset="custom";
 o.melodyne=clamp(o.melodyne,0,100);delete o.engine;
 return o;
}
class AudioFx{
 constructor(){this.settings=loadSettings();this.slots=loadSlots();this.ctx=null;this.routed=new WeakMap();this.onSpeed=null;this.pitchNode=null;this.pitchReady=false;this.impulseTimer=null;}
 save(){try{localStorage.setItem(STORE_KEY,JSON.stringify(this.settings));}catch(e){}}
 ensure(){
  if(this.ctx){if(this.ctx.state==="suspended")this.ctx.resume().catch(()=>{});return true;}
  const AC=typeof window!=="undefined"&&(window.AudioContext||window.webkitAudioContext);
  if(!AC)return false;
  try{
   const ctx=this.ctx=new AC();
   this.input=ctx.createGain();
   // سلسلة تنقية كبيرة تحفظ الجودة: قطع هدير، إزالة وحل 300 هرتز، حضور وهواء،
   // وصدى مرسل مفلتر متأخر لا يمس الصوت الجاف أبدًا فتبقى الحروف واضحة
   this.hp=ctx.createBiquadFilter();this.hp.type="highpass";this.hp.frequency.value=65;this.hp.Q.value=0.707;
   this.demud=ctx.createBiquadFilter();this.demud.type="peaking";this.demud.frequency.value=300;this.demud.Q.value=0.9;this.demud.gain.value=-2.6;
   this.depth=ctx.createBiquadFilter();this.depth.type="lowshelf";this.depth.frequency.value=140;
   this.presence=ctx.createBiquadFilter();this.presence.type="peaking";this.presence.frequency.value=3200;this.presence.Q.value=0.8;
   this.air=ctx.createBiquadFilter();this.air.type="highshelf";this.air.frequency.value=5200;this.air.Q.value=0.707;this.air.gain.value=1.6;
   this.sendHp=ctx.createBiquadFilter();this.sendHp.type="highpass";this.sendHp.frequency.value=450;this.sendHp.Q.value=0.707;
   this.sendLp=ctx.createBiquadFilter();this.sendLp.type="lowpass";this.sendLp.frequency.value=3800;this.sendLp.Q.value=0.707;
   this.predelay=ctx.createDelay(0.2);this.predelay.delayTime.value=0.055;
   this.dry=ctx.createGain();this.wet=ctx.createGain();this.convolver=ctx.createConvolver();
   this.mix=ctx.createGain();
   // اتساع الستيريو بمصفوفة وسط/جانب تحفظ مستوى الصوت الأحادي كما هو
   this.splitter=ctx.createChannelSplitter(2);this.merger=ctx.createChannelMerger(2);
   this.wLL=ctx.createGain();this.wLR=ctx.createGain();this.wRL=ctx.createGain();this.wRR=ctx.createGain();
   this.master=ctx.createGain();
   this.comp=ctx.createDynamicsCompressor();
   this.comp.threshold.value=-9;this.comp.knee.value=18;this.comp.ratio.value=2;this.comp.attack.value=0.012;this.comp.release.value=0.25;
   this.analyser=ctx.createAnalyser();this.analyser.fftSize=2048;
   this.input.connect(this.hp);this.hp.connect(this.demud);this.demud.connect(this.depth);this.depth.connect(this.presence);this.presence.connect(this.air);
   this.air.connect(this.dry);this.dry.connect(this.mix);
   this.air.connect(this.sendHp);this.sendHp.connect(this.sendLp);this.sendLp.connect(this.predelay);this.predelay.connect(this.convolver);this.convolver.connect(this.wet);this.wet.connect(this.mix);
   this.mix.connect(this.splitter);
   this.splitter.connect(this.wLL,0);this.splitter.connect(this.wLR,1);
   this.splitter.connect(this.wRL,0);this.splitter.connect(this.wRR,1);
   this.wLL.connect(this.merger,0,0);this.wLR.connect(this.merger,0,0);
   this.wRL.connect(this.merger,0,1);this.wRR.connect(this.merger,0,1);
   this.merger.connect(this.master);this.master.connect(this.comp);this.comp.connect(this.analyser);this.analyser.connect(ctx.destination);
   this.buildImpulse();this.apply();
   if(ctx.audioWorklet&&typeof Blob!=="undefined"){
    const url=URL.createObjectURL(new Blob([PITCH_WORKLET_SOURCE],{type:"application/javascript"}));
    ctx.audioWorklet.addModule(url).then(()=>{
     this.pitchNode=new AudioWorkletNode(ctx,"mishkat-pitch",{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2]});
     this.input.disconnect(this.hp);this.input.connect(this.pitchNode);this.pitchNode.connect(this.hp);
     this.pitchReady=true;this.apply();
    }).catch(()=>{this.pitchReady=false;this.markPitchUnavailable();});
   }else this.markPitchUnavailable();
   if(ctx.state==="suspended")ctx.resume().catch(()=>{});
   return true;
  }catch(e){this.ctx=null;return false;}
 }
 markPitchUnavailable(){const el=document.getElementById("fx-pitch");if(el){el.disabled=true;el.title="مغيّر الصوت غير متاح في هذا المتصفح";}const n=document.getElementById("fx-note");if(n)n.textContent="تنبيه: مغيّر الصوت غير متاح في هذا المتصفح، وبقية المؤثرات تعمل.";}
 buildImpulse(){
  if(!this.ctx)return;
  const ctx=this.ctx,seconds=0.35+(this.settings.hall/100)*2.6,len=Math.floor(ctx.sampleRate*seconds);
  const buf=ctx.createBuffer(2,len,ctx.sampleRate);
  for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);let last=0;
   for(let i=0;i<len;i++){const t=i/len;const noise=Math.random()*2-1;last=last*0.55+noise*0.45;d[i]=last*Math.pow(1-t,3.4)*1.6;}}
  this.convolver.buffer=buf;
 }
 route(el){
  if(!el||typeof el!=="object")return;
  if(!this.ensure())return;
  if(this.routed.has(el))return;
  try{
   const src=this.ctx.createMediaElementSource(el);
   const g=this.ctx.createGain();src.connect(g);g.connect(this.input);
   this.routed.set(el,g);
  }catch(e){/* عنصر مربوط من قبل */}
 }
 // منفذ تسجيل لأداة تحويل الآيات لفيديو: الصوت بعد كل التعديلات المفعلة
 get context(){return this.ctx;}
 connectSource(node){
  if(!this.ensure()||!node)return false;
  try{node.connect(this.input);return true;}catch(e){return false;}
 }
 recordStream(){
  if(!this.ensure())return null;
  if(!this.recDest){this.recDest=this.ctx.createMediaStreamDestination();this.analyser.connect(this.recDest);}
  return this.recDest.stream;
 }
 // كتم السماعة أثناء إنشاء الفيديو: الصوت يُسجَّل في الفيديو ولا يعمل في الخلفية
 setRecordingMute(on){
  if(!this.ctx||!this.analyser)return;
  try{
   if(on&&!this.recMuted){this.analyser.disconnect(this.ctx.destination);this.recMuted=true;}
   else if(!on&&this.recMuted){this.analyser.connect(this.ctx.destination);this.recMuted=false;}
  }catch(e){}
 }
 setElementVolume(el,v){
  const g=el&&this.routed.get(el);
  if(g&&this.ctx)g.gain.setTargetAtTime(v,this.ctx.currentTime,0.03);
  else if(el&&"volume" in el)try{el.volume=Math.min(1,v);}catch(e){}
 }
 apply(){
  const s=this.settings;
  if(this.ctx){
   const t=this.ctx.currentTime,ramp=(p,v)=>p.setTargetAtTime(v,t,0.05);
   ramp(this.depth.gain,s.depth*0.32);ramp(this.presence.gain,s.presence*0.7);
   const wet=Math.pow(s.reverb/100,1.6)*0.30;
   ramp(this.wet.gain,wet);ramp(this.dry.gain,1);
   const w=s.width/100;ramp(this.wLL.gain,1+0.22*w);ramp(this.wRR.gain,1+0.22*w);ramp(this.wLR.gain,-0.22*w);ramp(this.wRL.gain,-0.22*w);
   ramp(this.master.gain,s.volume/100*1.15); // تعويض مستوى التنقية حتى لا يخف الصوت
   if(this.pitchNode)this.pitchNode.port.postMessage({factor:Math.pow(2,s.pitch/12),melodyne:s.melodyne/100});
  }
  if(this.onSpeed)this.onSpeed(s.speed);
 }
 set(key,value,fromPreset){
  this.settings=sanitize({...this.settings,[key]:value});
  if(!fromPreset&&key!=="speed"&&key!=="volume"&&key!=="melodyne")this.settings.preset="custom";
  this.save();this.apply();this.syncPanel();
  if(key==="hall"){clearTimeout(this.impulseTimer);this.impulseTimer=setTimeout(()=>this.buildImpulse(),180);}
 }
 setSpeed(v){this.set("speed",clamp(v,0.5,1.5));}
 applyPreset(id){
  const p=FX_ALL_PRESETS[id];if(!p)return;
  this.settings=sanitize({...this.settings,...p,preset:id});
  this.save();this.buildImpulse();this.apply();this.syncPanel();
 }

 saveSlots(){try{localStorage.setItem(SLOTS_KEY,JSON.stringify(this.slots));}catch(e){}}
 saveSlot(i,name){
  if(i<0||i>=FX_SLOT_COUNT)return false;
  this.slots[i]={name:String(name||"").trim().slice(0,40),settings:{...this.settings},savedAt:new Date().toISOString()};
  this.saveSlots();this.syncSlots();return true;
 }
 recallSlot(i){
  const slot=this.slots[i];if(!slot)return false;
  this.settings=sanitize({...slot.settings});this.save();this.buildImpulse();this.apply();this.syncPanel();return true;
 }
 deleteSlot(i){
  if(i<0||i>=FX_SLOT_COUNT||!this.slots[i])return false;
  this.slots[i]=null;this.saveSlots();this.syncSlots();return true;
 }
 syncSlots(){
  if(typeof document==="undefined")return;
  this.slots.forEach((slot,i)=>{
   const st=document.getElementById("fx-slot-"+i+"-state");
   if(st)st.textContent=slot?("محفوظة"+(slot.name?": "+slot.name:"")):"فارغة";
   const name=document.getElementById("fx-slot-"+i+"-name");
   if(name&&document.activeElement!==name)name.value=slot?slot.name:"";
   const rec=document.getElementById("fx-slot-"+i+"-recall");if(rec)rec.disabled=!slot;
   const del=document.getElementById("fx-slot-"+i+"-delete");if(del)del.disabled=!slot;
  });
 }
 reset(){this.settings={...FX_DEFAULTS};this.save();this.buildImpulse();this.apply();this.syncPanel();}
 syncPanel(){
  if(typeof document==="undefined")return;
  const s=this.settings;
  for(const key of ["reverb","hall","pitch","depth","presence","width","speed","volume","melodyne"]){
   const el=document.getElementById("fx-"+key);if(el&&Number(el.value)!==s[key])el.value=s[key];
   const lab=document.getElementById("fx-"+key+"-val");if(lab)lab.textContent=formatVal(key,s[key]);
  }
  document.querySelectorAll(".fx-preset").forEach(b=>b.classList.toggle("active",b.dataset.preset===s.preset));
  const world=document.getElementById("fx-world-preset");if(world)world.value=FX_WORLD_PRESETS[s.preset]?s.preset:"";
  this.syncSlots();
 }
 mountPanel(onSpeed){
  this.onSpeed=onSpeed;
  if(typeof document==="undefined"||document.getElementById("audio-fx-panel")){this.syncPanel();return;}
  const anchor=document.querySelector(".reader-controls");
  if(!anchor)return;
  const style=document.createElement("style");
  style.textContent=`
.audio-fx{margin-top:14px;}
.audio-fx>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.audio-fx>summary::-webkit-details-marker{display:none}
.audio-fx>summary b{color:#e4c77f;font-size:15px}
.audio-fx>summary small{color:#aaa28f;font-size:11px}
.audio-fx>summary .fx-chevron{margin-inline-start:auto;color:#e4c77f;transition:transform .2s}
.audio-fx[open]>summary .fx-chevron{transform:rotate(180deg)}
.audio-fx-body{margin-top:12px}
.audio-fx{border:1px solid #5a4b32;border-radius:14px;background:linear-gradient(150deg,#20271f,#171b16 62%);padding:14px 16px;color:#e8dfcc}
.audio-fx-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.audio-fx-head b{color:#e4c77f;font-size:15px}
.audio-fx-head small{color:#aaa28f;font-size:11px}
.fx-presets{display:flex;gap:7px;flex-wrap:wrap;margin-inline-start:auto}
.fx-preset,.fx-reset{border:1px solid #6f5d3c;border-radius:999px;padding:7px 14px;background:transparent;color:#d6c49b;font:700 12px "IBM Plex Sans Arabic",sans-serif;cursor:pointer;min-height:38px}
.fx-preset.active{background:#a98b54;color:#171811;border-color:#a98b54}
.fx-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 18px;margin-top:13px}
.fx-item{display:grid;gap:5px;font-size:12px;font-weight:700;color:#c6a86d}
.fx-item .fx-row{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.fx-item output{color:#f0e9db;font-weight:600;font-size:12px;white-space:nowrap}
.fx-item input[type=range]{width:100%;accent-color:#b99a5e;height:28px;cursor:pointer}
.fx-stepper{display:flex;align-items:center;gap:6px;direction:ltr}
.fx-stepper input{flex:1;min-width:0}
.fx-step{flex:0 0 34px;height:34px;border:1px solid #6f5d3c;border-radius:10px;background:#2a2f24;color:#e4c77f;font:700 18px/1 sans-serif;cursor:pointer;touch-action:manipulation}
.fx-step:active{background:#a98b54;color:#171811}
.fx-ends{display:flex;justify-content:space-between;color:#8f897a;font-size:10px;font-weight:500}
.audio-fx .fx-note{margin:10px 0 0;color:#8f897a;font-size:11px;line-height:1.8}
.fx-world{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px;font-size:12px;font-weight:700;color:#c6a86d}
.fx-world select{flex:1;min-width:180px;min-height:42px;border:1px solid #6f5d3c;border-radius:12px;background:#22281f;color:#f0e9db;font:700 13px "IBM Plex Sans Arabic",sans-serif;padding:8px 12px;cursor:pointer}
.fx-slots{margin-top:14px;border-top:1px solid #4a3f2c;padding-top:12px}
.fx-slots h3{margin:0 0 4px;color:#e4c77f;font-size:13px}
.fx-slots p{margin:0 0 10px;color:#8f897a;font-size:11px;line-height:1.8}
.fx-slot-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px}
.fx-slot{border:1px solid #55482f;border-radius:12px;padding:10px;background:rgba(0,0,0,.18);display:grid;gap:7px}
.fx-slot b{color:#e8dfcc;font-size:12px}
.fx-slot-state{color:#aaa28f;font-size:11px;min-height:15px}
.fx-slot input{width:100%;box-sizing:border-box;min-height:36px;border:1px solid #55482f;border-radius:9px;background:#1c211a;color:#f0e9db;font:600 12px "IBM Plex Sans Arabic",sans-serif;padding:6px 9px}
.fx-slot-btns{display:flex;gap:5px;flex-wrap:wrap}
.fx-slot-btns button{flex:1;min-height:36px;border:1px solid #6f5d3c;border-radius:9px;background:transparent;color:#d6c49b;font:700 11px "IBM Plex Sans Arabic",sans-serif;cursor:pointer;padding:5px 6px}
.fx-slot-btns button:disabled{opacity:.38;cursor:default}
.fx-slot-btns .fx-slot-save{background:#a98b54;color:#171811;border-color:#a98b54}
@media(max-width:760px){.fx-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.fx-presets{margin-inline-start:0;width:100%}.fx-preset{flex:1}}
@media(max-width:420px){.audio-fx{padding:12px}.fx-grid{gap:10px 12px}}`;
  document.head.appendChild(style);
  const sliders=[
   ["reverb","الصدى",0,100,0.1,"","قوي"],
   ["hall","اتساع الصدى",0,100,0.1,"قاعة صغيرة","قاعة واسعة"],
   ["pitch","مغيّر الصوت · النغمة",-12,12,0.01,"صول أعمق بأوكتاف","صول أعلى بأوكتاف"],
   ["depth","العمق والدفء",-12,12,0.05,"أخف","أعمق"],
   ["presence","الحضور والوضوح",-12,12,0.05,"أنعم","أوضح"],
   ["width","اتساع الستيريو",0,100,0.1,"","واسع"],
   ["speed","السرعة",0.5,1.5,0.01,"أبطأ","أسرع"],
   ["volume","مستوى الصوت",0,120,0.1,"",""],
   ["melodyne","قوة ميلوداين",0,100,0.1,"مطفأ · الصوت الأصلي","كامل"],
  ];
  const panel=document.createElement("details");
  panel.id="audio-fx-panel";panel.className="audio-fx";panel.setAttribute("aria-label","ضبط صوت التلاوة ومغيّر الصوت");
  panel.innerHTML=`<summary><b>ضبط الصوت ومغيّر الصوت</b><small>قائمة اختيارية — افتحها متى أردت تعديل صوت التلاوة، وتُحفظ إعداداتك على جهازك</small><span class="fx-chevron" aria-hidden="true">▾</span></summary><div class="audio-fx-body"><div class="audio-fx-head">
   <span class="fx-presets">${Object.entries(FX_PRESETS).map(([id,p])=>`<button type="button" class="fx-preset" data-preset="${id}">${p.label}</button>`).join("")}<button type="button" class="fx-reset" id="fx-reset">إعادة الضبط</button></span></div>
   <label class="fx-world"><span>إعدادات مشهورة عالميًا</span><select id="fx-world-preset" aria-label="إعدادات مشهورة عالميًا"><option value="">اختر تأثيرًا جاهزًا…</option>${Object.entries(FX_WORLD_PRESETS).map(([id,p])=>`<option value="${id}">${p.label}</option>`).join("")}</select></label>
   <div class="fx-grid">${sliders.map(([key,label,min,max,step,lo,hi])=>`
    <label class="fx-item"><span class="fx-row"><span>${label}</span><output id="fx-${key}-val"></output></span>
    <span class="fx-stepper"><button type="button" class="fx-step" data-fx-step="${key}" data-dir="-1" aria-label="تخفيض ${label} بدقة">−</button><input id="fx-${key}" type="range" min="${min}" max="${max}" step="${step}" aria-label="${label}"><button type="button" class="fx-step" data-fx-step="${key}" data-dir="1" aria-label="رفع ${label} بدقة">+</button></span>
    <span class="fx-ends"><span>${lo}</span><span>${hi}</span></span></label>`).join("")}</div>
   <div class="fx-slots"><h3>إعداداتي المحفوظة</h3><p>خمس خانات فارغة لحفظ إعداداتك الحالية على جهازك: اضبط الصوت كما يعجبك، ثم «احفظ الحالي» في أي خانة، و«استدعاء» يرجعها متى شئت، و«حذف» يفرّغ الخانة.</p>
    <div class="fx-slot-grid">${Array.from({length:FX_SLOT_COUNT},(_,i)=>`<div class="fx-slot"><b>خانة ${i+1}</b><span class="fx-slot-state" id="fx-slot-${i}-state">فارغة</span><input id="fx-slot-${i}-name" type="text" maxlength="40" placeholder="اسم اختياري" aria-label="اسم خانة ${i+1}"><span class="fx-slot-btns"><button type="button" class="fx-slot-save" id="fx-slot-${i}-save">احفظ الحالي</button><button type="button" id="fx-slot-${i}-recall">استدعاء</button><button type="button" id="fx-slot-${i}-delete">حذف</button></span></div>`).join("")}</div></div>
   <p class="fx-note" id="fx-note">مغيّر الصوت ينقل النغمة من «صول» درجات موسيقية كاملة بخطوة 0.01 وبزري + و− دقيقين دون قفز ودون ازدواج، بمحرك طيفي احترافي يحفظ طابع صوت القارئ فلا يتشوّه ولا يصير مرعبًا، والأنماط مميزة بصداها وسرعتها ونغمتها صفر، وشريط «قوة ميلوداين» مستقل بيدك افتراضيًا صفر مطفأ لا يغيّر الصوت أبدًا، ولا يعمل إلا بقدر تحريكك له: حفظ أقوى لطابع صوت القارئ وحروف الاحتكاك تبقى طبيعية لا تنزاح مع النغمة. التغييرات تُسمع فورًا دون إعادة بدء السورة، وتعمل مع الاستماع للسورة كاملة وزر الآية والحفظ بالتكرار.</p></div>`;
  anchor.insertAdjacentElement("afterend",panel);
  for(const [key] of sliders){
   const el=document.getElementById("fx-"+key);
   el.addEventListener("input",()=>{this.ensure();this.set(key,Number(el.value));});
  }
  panel.querySelectorAll("[data-fx-step]").forEach(btn=>{
   const stepOnce=()=>{const el=document.getElementById("fx-"+btn.dataset.fxStep);if(!el||el.disabled)return;this.ensure();
    const step=Number(el.step)||0.01,next=Math.min(Number(el.max),Math.max(Number(el.min),Math.round((Number(el.value)+Number(btn.dataset.dir)*step)*10000)/10000));
    el.value=next;this.set(btn.dataset.fxStep,next);};
   let timer=null,delay=null;
   btn.addEventListener("click",stepOnce);
   btn.addEventListener("pointerdown",()=>{delay=setTimeout(()=>{timer=setInterval(stepOnce,90);},450);});
   ["pointerup","pointerleave","pointercancel"].forEach(ev=>btn.addEventListener(ev,()=>{clearTimeout(delay);clearInterval(timer);}));
  });
  panel.querySelectorAll(".fx-preset").forEach(b=>b.addEventListener("click",()=>{this.ensure();this.applyPreset(b.dataset.preset);}));
  document.getElementById("fx-reset").addEventListener("click",()=>{this.ensure();this.reset();});
  const worldSel=document.getElementById("fx-world-preset");
  if(worldSel)worldSel.addEventListener("change",()=>{if(worldSel.value){this.ensure();this.applyPreset(worldSel.value);}});
  for(let i=0;i<FX_SLOT_COUNT;i++){
   const nameEl=document.getElementById("fx-slot-"+i+"-name");
   document.getElementById("fx-slot-"+i+"-save").addEventListener("click",()=>{this.saveSlot(i,nameEl?nameEl.value:"");});
   document.getElementById("fx-slot-"+i+"-recall").addEventListener("click",()=>{this.ensure();this.recallSlot(i);});
   document.getElementById("fx-slot-"+i+"-delete").addEventListener("click",()=>{this.deleteSlot(i);});
  }
  this.syncPanel();
  if(typeof window!=="undefined")window.__mishkatAudioFx=this;
 }
}
function formatVal(key,v){
 if(key==="speed")return v.toFixed(2).replace(/0$/,"")+"×";
 if(key==="pitch")return noteName(v)+(v===0?" · طبيعية":" · "+(v>0?"+":"")+v.toFixed(2));
 if(key==="depth"||key==="presence")return (v>0?"+":"")+v.toFixed(2);
 return v.toFixed(1)+"٪";
}
export const audioFx=new AudioFx();
