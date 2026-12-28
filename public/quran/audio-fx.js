// ضبط صوت التلاوة داخل المصحف — مِشكاة
// صدى واتساع وتفخيم/تنحيف حقيقي لطبقة الصوت وسرعة ومستوى، تُطبَّق فورًا أثناء الاستماع.
// مصدرا الصوت (EveryAyah وcdn.mp3quran.net) يرسلان Access-Control-Allow-Origin: *
// فتمرّ التلاوة عبر WebAudio بأمان دون صمت، وتبقى السرعة مستقلة عن طبقة الصوت.
export const FX_KEYS=["reverb","hall","pitch","depth","presence","width","speed","volume"];
// علامة صح بجانب كل إعداد: تعطيله يوقفه وحده دون تغيير رقمه، فيُختبر
// أثره بضغطة بدل إرجاع الرقم للصفر ثم كتابته من جديد.
export const FX_DEFAULTS={preset:"natural",reverb:0,hall:45,pitch:0,depth:0,presence:0,width:0,speed:1,volume:100,
 enabled:{reverb:true,hall:true,pitch:true,depth:true,presence:true,width:true,speed:true,volume:true}};
// القيم الفعلية المسموعة: المعطَّل يرجع لقيمته المحايدة ورقمه المحفوظ لا يتغير
export function effectiveFxSettings(settings){
 const s={...FX_DEFAULTS,...(settings||{})},en=s.enabled||{};
 const on=k=>en[k]!==false;
 return{reverb:on("reverb")?s.reverb:0,hall:on("hall")?s.hall:FX_DEFAULTS.hall,
  pitch:on("pitch")?s.pitch:0,depth:on("depth")?s.depth:0,presence:on("presence")?s.presence:0,
  width:on("width")?s.width:0,speed:on("speed")?s.speed:1,volume:on("volume")?s.volume:100};
}
// كتابة الرقم يدويًا: تُقبل الأرقام العربية والإنجليزية والفاصلة،
// وتُثبَّت دائمًا أرقامًا إنجليزية في الخانة
export function parseFxNumber(text){
 if(typeof text!=="string")return NaN;
 const t=text.replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
  .replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
  .replace(/[٫,]/g,".").replace(/[٪%×xX\s]/g,"").replace(/−/g,"-");
 if(!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(t))return NaN;
 return Number(t);
}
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
// مغيّر صوت بأسلوب برامج تغيير السرعة الممتازة (WSOLA): مقاطع متداخلة بأفضل
// تطابق موجي ثم إعادة أخذ عينات، صوت طبيعي واضح بلا تموّج ولا ازدواج.
// عند الصفر يمرّ الصوت كما هو تمامًا دون معالجة.
export const PITCH_WORKLET_SOURCE=`// مغيّر صوت بأسلوب برامج تغيير السرعة الممتازة (WSOLA مثل SoundTouch):
// تمديد زمني بمقاطع متداخلة تبحث عن أفضل تطابق موجي عند كل وصلة، ثم إعادة
// أخذ عينات، فيتغير الصوت رفعًا وخفضًا طبيعيًا واضحًا بلا تموّج طيفي ولا ازدواج،
// وبنفس مواضع المقاطع للقناتين فتبقى الستيريو متماسكة. عند الصفر يمرّ الصوت
// كما هو تمامًا دون أي معالجة.
class MishkatPitch extends AudioWorkletProcessor{
 constructor(){
  super();
  const sr=sampleRate;
  this.seq=Math.round(sr*0.045);this.ovl=Math.round(sr*0.012);
  this.hop=this.seq-this.ovl;this.seek=Math.round(sr*0.015);
  this.ring=1<<18;this.mask=this.ring-1;
  this.inL=new Float32Array(this.ring);this.inR=new Float32Array(this.ring);this.inM=new Float32Array(this.ring);
  this.stL=new Float32Array(this.ring);this.stR=new Float32Array(this.ring);
  this.lat=Math.round(sr*0.064);this.inLag=Math.round(sr*0.192);this.cushion=Math.round(sr*0.128);
  this.factor=1;this.target=1;this.wet=0;this.wetTarget=0;this.active=false;
  this.total=0;this.anaPos=0;this.prevPos=-1;this.produced=0;this.readPos=0;this.started=false;
  this.lastL=0;this.lastR=0;
  this.smooth=1-Math.exp(-1/(0.12*sr));this.fadeStep=1/(0.08*sr);
  this.port.onmessage=e=>{
   if(e.data&&e.data.factor){
    this.target=Math.min(2,Math.max(0.5,e.data.factor));
    this.wetTarget=Math.abs(this.target-1)<0.0005?0:1;
    if(this.wetTarget===1&&!this.active){
     this.active=true;this.started=false;this.prevPos=-1;this.produced=0;this.readPos=0;
     this.anaPos=Math.max(0,this.total-this.inLag);
    }
   }};
 }
 bestOffset(nominal){
  const ovl=this.ovl,ref=this.prevPos+this.hop,mask=this.mask,inM=this.inM;
  let refE=0;
  for(let i=0;i<ovl;i+=4){const v=inM[(ref+i)&mask];refE+=v*v;}
  let best=0,bestScore=-1e30;
  for(let off=-this.seek;off<=this.seek;off+=2){
   const cand=nominal+off;let corr=0,e=0;
   for(let i=0;i<ovl;i+=4){const v=inM[(cand+i)&mask];corr+=v*inM[(ref+i)&mask];e+=v*v;}
   const score=corr/Math.sqrt(e*refE+1e-12);
   if(score>bestScore){bestScore=score;best=off;}
  }
  for(let off=best-2;off<=best+2;off++){
   const cand=nominal+off;let corr=0,e=0;
   for(let i=0;i<ovl;i+=2){const v=inM[(cand+i)&mask];corr+=v*inM[(ref+i)&mask];e+=v*v;}
   const score=corr/Math.sqrt(e*refE+1e-12);
   if(score>bestScore){bestScore=score;best=off;}
  }
  return best;
 }
 produceGrain(){
  const nominal=Math.round(this.anaPos),mask=this.mask,ovl=this.ovl,seq=this.seq;
  const pos=this.prevPos<0?nominal:nominal+this.bestOffset(nominal);
  if(this.prevPos<0){
   for(let i=0;i<seq;i++){this.stL[i&mask]=this.inL[(pos+i)&mask];this.stR[i&mask]=this.inR[(pos+i)&mask];}
   this.produced=this.hop;
  }else{
   const base=this.produced-ovl;
   for(let i=0;i<ovl;i++){
    const a=0.5-0.5*Math.cos(Math.PI*(i+1)/(ovl+1)),p=(base+i)&mask;
    this.stL[p]=this.stL[p]*(1-a)+this.inL[(pos+i)&mask]*a;
    this.stR[p]=this.stR[p]*(1-a)+this.inR[(pos+i)&mask]*a;
   }
   for(let i=ovl;i<seq;i++){
    const p=(base+i)&mask;
    this.stL[p]=this.inL[(pos+i)&mask];this.stR[p]=this.inR[(pos+i)&mask];
   }
   this.produced+=this.hop;
  }
  this.prevPos=pos;
  this.anaPos+=this.hop/this.factor;
 }
 cubic(buf,x){
  const mask=this.mask,i=Math.floor(x),t=x-i;
  const y0=buf[(i-1)&mask],y1=buf[i&mask],y2=buf[(i+1)&mask],y3=buf[(i+2)&mask];
  return y1+0.5*t*(y2-y0+t*(2*y0-5*y1+4*y2-y3+t*(3*(y1-y2)+y3-y0)));
 }
 process(inputs,outputs){
  const inp=inputs[0],out=outputs[0];
  if(!inp.length||!out.length)return true;
  const frames=out[0].length,mask=this.mask;
  for(let i=0;i<frames;i++){
   const l=inp[0]?inp[0][i]:0,r=inp.length>1&&inp[1]?inp[1][i]:l;
   const wp=this.total&mask;
   this.inL[wp]=l;this.inR[wp]=r;this.inM[wp]=(l+r)/2;
   this.total++;
   this.factor+=(this.target-this.factor)*this.smooth;
   if(this.active){
    let guard=0;
    while(this.produced-this.readPos<this.cushion+this.hop&&this.anaPos+this.seek+this.seq<this.total&&guard++<8)this.produceGrain();
    if(!this.started&&this.produced>=this.cushion)this.started=true;
   }
   const wetGoal=this.wetTarget===1&&!this.started?0:this.wetTarget;
   if(this.wet<wetGoal)this.wet=Math.min(wetGoal,this.wet+this.fadeStep);
   else if(this.wet>wetGoal)this.wet=Math.max(wetGoal,this.wet-this.fadeStep);
   if(this.wet===0&&this.wetTarget===0)this.active=false;
   const dp=(this.total-1-this.lat)&mask;
   const dryL=this.total>this.lat?this.inL[dp]:0;
   const dryR=this.total>this.lat?this.inR[dp]:0;
   let wetL=dryL,wetR=dryR;
   if(this.active&&this.started){
    if(this.readPos+2<this.produced){
     wetL=this.cubic(this.stL,this.readPos);wetR=this.cubic(this.stR,this.readPos);
     this.lastL=wetL;this.lastR=wetR;
     const level=this.produced-this.readPos;
     const trim=1+Math.max(-1,Math.min(1,(level-this.cushion)/this.cushion))*0.002;
     this.readPos+=this.factor*trim;
    }else{wetL=this.lastL*=0.999;wetR=this.lastR*=0.999;}
   }
   const w=this.wet;
   out[0][i]=w>=1?wetL:dryL*(1-w)+wetL*w;
   if(out.length>1)out[1][i]=w>=1?wetR:dryR*(1-w)+wetR*w;
  }
  return true;
 }
}
registerProcessor("mishkat-pitch",MishkatPitch);`;

// «ذكاء اصطناعي»: عند ضغطه فقط يسمع عيّنة من تلاوة القارئ الحالي ويحلّلها
// (الوضوح والدفء والصدى الأصلي واتساع الستيريو والإيقاع ومستوى الصوت)
// ثم يختار أجمل تعديلات لهذا الصوت ويطبّقها. قبل ضغطه لا يغيّر شيئًا أبدًا،
// والنغمة تبقى صفرًا دائمًا حتى يبقى صوت القارئ هو صوته.
export function analyzeChannels(channels,sampleRate){
 const L=channels[0]||new Float32Array(0),R=channels[1]||L;
 const n=Math.min(L.length,R.length),duration=sampleRate?n/sampleRate:0;
 let sum=0,peak=0,corr=0,eL=0,eR=0;
 for(let i=0;i<n;i++){const l=L[i],r=R[i],m=(l+r)/2;sum+=m*m;peak=Math.max(peak,Math.abs(m));corr+=l*r;eL+=l*l;eR+=r*r;}
 const rms=n?Math.sqrt(sum/n):0;
 const stereoWidth=(eL>0&&eR>0)?Math.max(0,Math.min(1,1-Math.abs(corr/Math.sqrt(eL*eR)))):0;
 // إطارات قصيرة: نسبة الصمت، وذيل الصدى الأصلي في التسجيل
 const frame=Math.max(256,Math.round(sampleRate*0.05));const frameRms=[];
 for(let start=0;start+frame<=n;start+=frame){
  let e=0;for(let i=start;i<start+frame;i++){const m=(L[i]+R[i])/2;e+=m*m;}
  frameRms.push(Math.sqrt(e/frame));
 }
 const frames=frameRms.length;
 const sorted=[...frameRms].sort((a,b)=>a-b);
 const loudRef=frames?sorted[Math.min(frames-1,Math.floor(frames*0.9))]:rms;
 let silent=0,tail=0,active=0,activeSum=0;
 for(const fr of frameRms){
  if(fr<Math.max(0.006,loudRef*0.04))silent++;
  else if(fr<loudRef*0.28)tail++;
  else{active++;activeSum+=fr;}
 }
 const silenceRatio=frames?silent/frames:0,tailRatio=frames?tail/frames:0;
 const activeRms=active?activeSum/active:rms;
 // طيف الصوت بتحويل فورييه على إطارات متباعدة
 const N=2048,hop=8192,re=new Float64Array(N),im=new Float64Array(N);
 let low=0,mud=0,mid=0,presenceBand=0,air=0,total=0,centroidSum=0,weight=0;
 const fft=()=>{for(let i=1,j=0;i<N;i++){let bit=N>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;
   if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}}
  for(let len=2;len<=N;len<<=1){const ang=-2*Math.PI/len,wr=Math.cos(ang),wi=Math.sin(ang);
   for(let i=0;i<N;i+=len){let cwr=1,cwi=0;
    for(let k=0;k<len/2;k++){const ur=re[i+k],ui=im[i+k],vr=re[i+k+len/2]*cwr-im[i+k+len/2]*cwi,vi=re[i+k+len/2]*cwi+im[i+k+len/2]*cwr;
     re[i+k]=ur+vr;im[i+k]=ui+vi;re[i+k+len/2]=ur-vr;im[i+k+len/2]=ui-vi;
     const nwr=cwr*wr-cwi*wi;cwi=cwr*wi+cwi*wr;cwr=nwr;}}}};
 for(let start=0;start+N<=n;start+=hop){
  let e=0;for(let i=0;i<N;i++){const m=(L[start+i]+R[start+i])/2;e+=m*m;}
  if(Math.sqrt(e/N)<0.01)continue;
  for(let i=0;i<N;i++){const w=0.5-0.5*Math.cos(2*Math.PI*i/(N-1));re[i]=((L[start+i]+R[start+i])/2)*w;im[i]=0;}
  fft();
  for(let k=1;k<N/2;k++){const f=k*sampleRate/N,mag=re[k]*re[k]+im[k]*im[k];
   if(f<60||f>12000)continue;total+=mag;centroidSum+=f*mag;weight+=mag;
   if(f<250)low+=mag;else if(f<500)mud+=mag;else if(f<2000)mid+=mag;else if(f<5000)presenceBand+=mag;else air+=mag;}
 }
 const ratio=v=>total?v/total:0;
 return{duration,rms,peak,activeRms,silenceRatio,tailRatio,stereoWidth,
  centroid:weight?centroidSum/weight:0,lowRatio:ratio(low),mudRatio:ratio(mud),
  midRatio:ratio(mid),presenceRatio:ratio(presenceBand),airRatio:ratio(air)};
}
export function aiSettingsForFeatures(f,sampleKind){
 // بداية جميلة متوازنة، ثم تُضبط على حسب صوت هذا القارئ نفسه
 let reverb=34,hall=58,depth=4,presence=2,width=42,speed=0.97,volume=100;
 // الوضوح: الصوت الباهت يُرفع حضوره، والحـادّ يُنعَّم
 if(f.centroid&&f.centroid<650)presence+=3;else if(f.centroid&&f.centroid<900)presence+=2;
 else if(f.centroid>2200)presence-=5;else if(f.centroid>1600)presence-=3;
 if(f.airRatio<0.01)presence+=1;else if(f.airRatio>0.08)presence-=2;
 if(f.presenceRatio<0.05)presence+=2;else if(f.presenceRatio>0.18)presence-=2;
 // الدفء: الرقيق يُدفَّأ، والممتلئ بالجهير يُخفَّف حتى لا يطغى على الحروف
 if(f.lowRatio<0.08)depth+=5;else if(f.lowRatio<0.16)depth+=3;
 else if(f.lowRatio>0.34)depth-=5;else if(f.lowRatio>0.27)depth-=3;
 if(f.mudRatio>0.24)depth-=2;
 // الصدى: تسجيل فيه صدى أصلي لا يُزاد عليه، والجاف يُعطى فضاءً جميلًا
 if(f.tailRatio>0.3){reverb=16;hall=44;}
 else if(f.tailRatio>0.2){reverb=24;hall=50;}
 else if(f.tailRatio<0.1){reverb=44;hall=68;}
 // الستيريو: الأحادي يُوسَّع، والواسع أصلًا يُترك أضيق حتى لا يتفكك
 if(f.stereoWidth<0.08)width=54;else if(f.stereoWidth>0.45)width=22;else if(f.stereoWidth>0.3)width=32;
 // الإيقاع: السريع يُهدَّأ قليلًا، والمجوّد البطيء يبقى على إيقاعه
 const pace=sampleKind==="surah"?f.duration:f.duration*9; // عيّنة آية تُقاس لما يقارب الفاتحة
 if(pace&&pace<34)speed=0.94;else if(pace&&pace<44)speed=0.96;
 else if(pace&&pace>75)speed=1;else if(pace&&pace>60)speed=0.99;
 // المستوى: الخافت يُرفع، والصاخب يُخفَّض، بلا مبالغة
 if(f.activeRms&&f.activeRms<0.05)volume=112;else if(f.activeRms&&f.activeRms<0.09)volume=106;
 else if(f.activeRms>0.24)volume=94;else if(f.activeRms>0.18)volume=97;
 const r1=v=>Math.round(v*10)/10;
 return{preset:"ai",reverb:r1(clamp(reverb,14,48)),hall:r1(clamp(hall,42,72)),pitch:0,
  depth:r1(clamp(depth,-2,9)),presence:r1(clamp(presence,-4,6)),width:r1(clamp(width,20,58)),
  speed:Math.round(clamp(speed,0.94,1.01)*100)/100,volume:r1(clamp(volume,92,114))};
}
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
 const en=(s&&typeof s.enabled==="object"&&s.enabled)||{};
 o.enabled={};for(const k of FX_KEYS)o.enabled[k]=en[k]!==false;
 o.reverb=clamp(o.reverb,0,100);o.hall=clamp(o.hall,0,100);o.pitch=clamp(o.pitch,-12,12);
 o.depth=clamp(o.depth,-12,12);o.presence=clamp(o.presence,-12,12);o.width=clamp(o.width,0,100);
 o.speed=clamp(o.speed,0.5,1.5);o.volume=clamp(o.volume,0,120);
 if(!FX_ALL_PRESETS[o.preset]&&o.preset!=="ai")o.preset="custom";
 return o;
}
class AudioFx{
 constructor(){this.settings=loadSettings();this.slots=loadSlots();this.ctx=null;this.routed=new WeakMap();this.onSpeed=null;this.pitchNode=null;this.pitchReady=false;this.impulseTimer=null;this.aiSampleProvider=null;this.aiBusy=false;}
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
  const ctx=this.ctx,seconds=0.35+(effectiveFxSettings(this.settings).hall/100)*2.6,len=Math.floor(ctx.sampleRate*seconds);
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
  const s=effectiveFxSettings(this.settings);
  if(this.ctx){
   const t=this.ctx.currentTime,ramp=(p,v)=>p.setTargetAtTime(v,t,0.05);
   ramp(this.depth.gain,s.depth*0.32);ramp(this.presence.gain,s.presence*0.7);
   const wet=Math.pow(s.reverb/100,1.6)*0.30;
   ramp(this.wet.gain,wet);ramp(this.dry.gain,1);
   const w=s.width/100;ramp(this.wLL.gain,1+0.22*w);ramp(this.wRR.gain,1+0.22*w);ramp(this.wLR.gain,-0.22*w);ramp(this.wRL.gain,-0.22*w);
   ramp(this.master.gain,s.volume/100*1.15); // تعويض مستوى التنقية حتى لا يخف الصوت
   if(this.pitchNode)this.pitchNode.port.postMessage({factor:Math.pow(2,s.pitch/12)});
  }
  if(this.onSpeed)this.onSpeed(s.speed);
 }
 set(key,value,fromPreset){
  this.settings=sanitize({...this.settings,[key]:value});
  if(!fromPreset&&key!=="speed"&&key!=="volume")this.settings.preset="custom";
  this.save();this.apply();this.syncPanel();
  if(key==="hall"){clearTimeout(this.impulseTimer);this.impulseTimer=setTimeout(()=>this.buildImpulse(),180);}
 }
 setSpeed(v){this.set("speed",clamp(v,0.5,1.5));}
 setEnabled(key,on){
  if(!FX_KEYS.includes(key))return;
  this.settings=sanitize({...this.settings,enabled:{...this.settings.enabled,[key]:!!on}});
  if(key!=="speed"&&key!=="volume")this.settings.preset="custom";
  this.save();this.apply();this.syncPanel();
  if(key==="hall"||key==="reverb"){clearTimeout(this.impulseTimer);this.impulseTimer=setTimeout(()=>this.buildImpulse(),180);}
 }
 applyPreset(id){
  const p=FX_ALL_PRESETS[id];if(!p)return;
  const enabled={...this.settings.enabled};for(const k of FX_KEYS)if(k in p)enabled[k]=true;
  this.settings=sanitize({...this.settings,...p,preset:id,enabled});
  this.save();this.buildImpulse();this.apply();this.syncPanel();
 }


 async applyAi(){
  if(this.aiBusy)return false;
  const status=document.getElementById("fx-ai-status");
  const say=t=>{if(status)status.textContent=t;};
  if(!this.aiSampleProvider){say("الذكاء الاصطناعي غير متاح هنا، ولم يتغيّر شيء من إعداداتك.");return false;}
  this.aiBusy=true;
  const btn=document.getElementById("fx-ai");if(btn)btn.disabled=true;
  try{
   say("الذكاء الاصطناعي يسمع تلاوة القارئ الحالي ويحلّل صوته…");
   const sample=await this.aiSampleProvider();
   if(!sample||!sample.url)throw new Error("sample");
   const res=await fetch(sample.url);
   if(!res.ok)throw new Error("fetch");
   const raw=await res.arrayBuffer();
   if(!this.ensure()||!this.ctx)throw new Error("ctx");
   const buf=await this.ctx.decodeAudioData(raw.slice(0));
   const channels=[];for(let ch=0;ch<Math.min(2,buf.numberOfChannels);ch++)channels.push(buf.getChannelData(ch));
   const features=analyzeChannels(channels,buf.sampleRate);
   const chosen=aiSettingsForFeatures(features,sample.kind);
   const aiEnabled={...this.settings.enabled};for(const k of FX_KEYS)if(k in chosen)aiEnabled[k]=true;
   this.settings=sanitize({...this.settings,...chosen,preset:"ai",enabled:aiEnabled});
   this.save();this.buildImpulse();this.apply();this.syncPanel();
   say(`اختار الذكاء الاصطناعي أجمل تعديلات لصوت ${sample.name||"القارئ الحالي"}: صدى ${this.settings.reverb}٪ واتساعه ${this.settings.hall}٪ وعمق ${this.settings.depth>0?"+":""}${this.settings.depth} ووضوح ${this.settings.presence>0?"+":""}${this.settings.presence} وستيريو ${this.settings.width}٪ وسرعة ${this.settings.speed}×، والنغمة صفر حتى يبقى صوته هو صوته. عدّل أي شريط بعدها على كيفك.`);
   return true;
  }catch(e){
   say("تعذّر على الذكاء الاصطناعي سماع عيّنة القارئ الحالي، فلم يتغيّر شيء من إعداداتك. جرّب مرة أخرى أو قارئًا آخر.");
   return false;
  }finally{this.aiBusy=false;if(btn)btn.disabled=false;}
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
 reset(){this.settings={...FX_DEFAULTS,enabled:{...FX_DEFAULTS.enabled}};this.save();this.buildImpulse();this.apply();this.syncPanel();}
 syncPanel(){
  if(typeof document==="undefined")return;
  const s=this.settings;
  for(const key of FX_KEYS){
   const el=document.getElementById("fx-"+key);if(el&&Number(el.value)!==s[key])el.value=s[key];
   const num=document.getElementById("fx-"+key+"-val");
   if(num&&document.activeElement!==num)num.value=formatNum(key,s[key]);
   const note=document.getElementById("fx-"+key+"-note");
   if(note)note.textContent=key==="pitch"?(noteName(s[key])+(s[key]===0?" · طبيعية":"")):"";
   const on=s.enabled[key]!==false;
   const chk=document.getElementById("fx-"+key+"-on");if(chk)chk.checked=on;
   const item=document.getElementById("fx-"+key+"-item");if(item)item.classList.toggle("fx-off",!on);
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
.fx-ai{border-color:#c9a45c;color:#f0d48a;background:linear-gradient(150deg,rgba(169,139,84,.28),rgba(169,139,84,.08))}
.fx-ai:disabled{opacity:.55;cursor:wait}
.fx-preset.active{background:#a98b54;color:#171811;border-color:#a98b54}
.fx-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 18px;margin-top:13px}
.fx-item{display:grid;gap:5px;font-size:12px;font-weight:700;color:#c6a86d}
.fx-item .fx-row{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
.fx-item .fx-head{display:flex;align-items:center;gap:7px;min-width:0}
.fx-on{flex:0 0 auto;width:22px;height:22px;accent-color:#b99a5e;cursor:pointer;margin:0}
.fx-numwrap{display:flex;align-items:baseline;gap:5px;white-space:nowrap}
.fx-num{width:74px;box-sizing:border-box;border:1px solid #6f5d3c;border-radius:9px;background:#1c211a;color:#f0e9db;font:700 13px/1.2 ui-monospace,Menlo,Consolas,monospace;padding:5px 7px;text-align:center;direction:ltr}
.fx-num:focus{outline:2px solid #c9a45c;outline-offset:1px}
.fx-unit,.fx-note-name{color:#aaa28f;font-size:11px;font-weight:600}
.fx-item.fx-off .fx-stepper,.fx-item.fx-off .fx-numwrap,.fx-item.fx-off .fx-ends{opacity:.42}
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
  ];
  const panel=document.createElement("details");
  panel.id="audio-fx-panel";panel.className="audio-fx";panel.setAttribute("aria-label","ضبط صوت التلاوة ومغيّر الصوت");
  panel.innerHTML=`<summary><b>ضبط الصوت ومغيّر الصوت</b><small>قائمة اختيارية — افتحها متى أردت تعديل صوت التلاوة، وتُحفظ إعداداتك على جهازك</small><span class="fx-chevron" aria-hidden="true">▾</span></summary><div class="audio-fx-body"><div class="audio-fx-head">
   <span class="fx-presets">${Object.entries(FX_PRESETS).map(([id,p])=>`<button type="button" class="fx-preset" data-preset="${id}">${p.label}</button>`).join("")}<button type="button" class="fx-preset fx-ai" id="fx-ai" data-preset="ai" title="يسمع تلاوة القارئ الحالي ويختار أجمل تعديلات صوتية له">ذكاء اصطناعي</button><button type="button" class="fx-reset" id="fx-reset">إعادة الضبط</button></span></div>
   <label class="fx-world"><span>إعدادات مشهورة عالميًا</span><select id="fx-world-preset" aria-label="إعدادات مشهورة عالميًا"><option value="">اختر تأثيرًا جاهزًا…</option>${Object.entries(FX_WORLD_PRESETS).map(([id,p])=>`<option value="${id}">${p.label}</option>`).join("")}</select></label>
   <div class="fx-grid">${sliders.map(([key,label,min,max,step,lo,hi])=>`
    <div class="fx-item" id="fx-${key}-item"><span class="fx-row"><span class="fx-head"><input type="checkbox" class="fx-on" id="fx-${key}-on" checked aria-label="تفعيل ${label}" title="فعّل ${label} أو عطّله دون تغيير رقمه"><span>${label}</span></span><span class="fx-numwrap"><span class="fx-note-name" id="fx-${key}-note"></span><input class="fx-num" id="fx-${key}-val" type="text" inputmode="decimal" dir="ltr" lang="en" autocomplete="off" aria-label="رقم ${label} — اكتبه يدويًا"><span class="fx-unit">${key==="speed"?"×":(key==="pitch"||key==="depth"||key==="presence")?"":"٪"}</span></span></span>
    <span class="fx-stepper"><button type="button" class="fx-step" data-fx-step="${key}" data-dir="-1" aria-label="تخفيض ${label} بدقة">−</button><input id="fx-${key}" type="range" min="${min}" max="${max}" step="${step}" aria-label="${label}"><button type="button" class="fx-step" data-fx-step="${key}" data-dir="1" aria-label="رفع ${label} بدقة">+</button></span>
    <span class="fx-ends"><span>${lo}</span><span>${hi}</span></span></div>`).join("")}</div>
   <div class="fx-slots"><h3>إعداداتي المحفوظة</h3><p>خمس خانات فارغة لحفظ إعداداتك الحالية على جهازك: اضبط الصوت كما يعجبك، ثم «احفظ الحالي» في أي خانة، و«استدعاء» يرجعها متى شئت، و«حذف» يفرّغ الخانة.</p>
    <div class="fx-slot-grid">${Array.from({length:FX_SLOT_COUNT},(_,i)=>`<div class="fx-slot"><b>خانة ${i+1}</b><span class="fx-slot-state" id="fx-slot-${i}-state">فارغة</span><input id="fx-slot-${i}-name" type="text" maxlength="40" placeholder="اسم اختياري" aria-label="اسم خانة ${i+1}"><span class="fx-slot-btns"><button type="button" class="fx-slot-save" id="fx-slot-${i}-save">احفظ الحالي</button><button type="button" id="fx-slot-${i}-recall">استدعاء</button><button type="button" id="fx-slot-${i}-delete">حذف</button></span></div>`).join("")}</div></div>
   <p class="fx-note" id="fx-ai-status" aria-live="polite"></p>
   <p class="fx-note" id="fx-note">مغيّر الصوت ينقل النغمة من «صول» درجات موسيقية كاملة بخطوة 0.01 وبزري + و− دقيقين دون قفز ودون ازدواج، بمحرك بأسلوب برامج تغيير السرعة الممتازة يضبط الصوت طبيعيًا واضحًا فلا يتشوّه ولا يصير مرعبًا، والأنماط مميزة بصداها وسرعتها ونغمتها صفر. علامة الصح بجانب كل إعداد تفعّله أو تعطّله دون تغيير رقمه حتى تختبر أثره، والرقم يُكتب يدويًا في خانته بأرقام إنجليزية. التغييرات تُسمع فورًا دون إعادة بدء السورة، وتعمل مع الاستماع للسورة كاملة وزر الآية والحفظ بالتكرار.</p></div>`;
  anchor.insertAdjacentElement("afterend",panel);
  for(const [key,label,min,max,step] of sliders){
   const el=document.getElementById("fx-"+key);
   el.addEventListener("input",()=>{this.ensure();this.set(key,Number(el.value));});
   const chk=document.getElementById("fx-"+key+"-on");
   if(chk)chk.addEventListener("change",()=>{this.ensure();this.setEnabled(key,chk.checked);});
   const num=document.getElementById("fx-"+key+"-val");
   if(num){
    num.addEventListener("input",()=>{num.value=num.value.replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));});
    const commit=()=>{
     const v=parseFxNumber(num.value);
     if(!Number.isFinite(v)){num.value=formatNum(key,this.settings[key]);return;}
     const decimals=(String(step).split(".")[1]||"").length;
     const snapped=Math.round(clamp(v,min,max)/step)*step;
     this.ensure();this.set(key,Number(snapped.toFixed(Math.max(decimals,2))));
     num.value=formatNum(key,this.settings[key]);
    };
    num.addEventListener("change",commit);
    num.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();commit();num.blur();}});
   }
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
  panel.querySelectorAll(".fx-preset:not(.fx-ai)").forEach(b=>b.addEventListener("click",()=>{this.ensure();this.applyPreset(b.dataset.preset);}));
  const aiBtn=document.getElementById("fx-ai");if(aiBtn)aiBtn.addEventListener("click",()=>{this.ensure();this.applyAi();});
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
// الرقم كما يُكتب ويُقرأ: أرقام إنجليزية دائمًا، بلا وحدة داخل الخانة
function formatNum(key,v){
 if(key==="speed")return v.toFixed(2);
 if(key==="pitch"||key==="depth"||key==="presence")return (v>0?"+":"")+v.toFixed(2);
 return v.toFixed(1);
}
export const audioFx=new AudioFx();
