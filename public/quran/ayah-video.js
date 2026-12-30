// أداة تحويل الآيات لفيديو للمشاركة — مِشكاة
// مكتبة 600 خلفية: 200 مرسومة و400 صورة واقعية (مطر ليلي 100 ومشمسة 100 وذهبية 50 وخضراء 50 وفجرية 50 وليلية 50) بنفس أسلوب المعاينة، محترمة لائقة بالقرآن، تُحمَّل دفعات عند الحاجة،
// وكل خلفية تُبنى أصلًا 2160×3840 (4K) عند اختيارها ثم تُنزَّل مرحليًا لجودة التصدير، فتبقى الصورة بنفس الجودة في 320 و460 و720 و1080،
// وفيديو عمودي 720×1280 يعرض الآية مكتوبة وتتبدل مع التلاوة بصوت القارئ المختار
// وبالتعديلات الصوتية المفعلة في مضبط الصوت ومغيّر الصوت، يُنشأ في جهاز المستخدم
// نفسه ويُحفظ في هاتفه أو يُشارك مباشرة.
import {audioFx} from "./audio-fx.js?v=20261230-tunaiji47";
import {RECITERS,AYAH_COUNTS,ayahAudioUrl,effectiveReciter,fetchAyahTiming,stopAll as stopRecitation} from "./recitation.js?v=20261230-warshalign";

export const VIDEO_W=720,VIDEO_H=1280;
export const VIDEO_QUALITIES=[320,460,720,1080];
export function videoDimensions(quality){
 const w=VIDEO_QUALITIES.includes(Number(quality))?Number(quality):720;
 return {width:w,height:Math.round(w*16/9/2)*2};
}
const CATS=[["nature","طبيعة",40],["religious","دينية",30],["colors","ألوان",30],["desert","صحراوية",20],["sea","بحرية",20],["sky","سماوية",20],["geometric","زخرفية",20],["minimal","هادئة",20],["rainnight","مطر ليلي",100],["sunny","مشمسة",100],["golden","ذهبية",50],["green","خضراء",50],["dawn","فجرية",50],["night","ليلية",50]];
const NATURE_NAMES=["فجر الجبال","غروب البحر","ليل النجوم","وادي أخضر","رمال ذهبية","قمر الواحة","شلال هادئ","سماء صافية","غابة الضباب","بحيرة ساكنة"];
const RELIGIOUS_NAMES=["مسجد عند الغروب","مآذن الليل","قبة وهلال","زخرفة إسلامية","قوس المحراب","نجمة ثمانية","مسجد الفجر","أقواس الأندلس","هلال رمضان","نور المئذنة"];
const COLOR_NAMES=["زمردي ذهبي","كحلي عميق","عنابي دافئ","فيروزي هادئ","بنفسجي ليلي","رمال وردية","أخضر الغابة","أزرق السماء","ذهبي برونزي","رمادي فضي"];
const DESERT_NAMES=["كثبان الفجر","واحة النخيل","رمال الغروب","قمر الصحراء","وادي الرمال","نخيل الواحة","ليل البادية","كثبان ذهبية","سراب هادئ","نجوم الرمال"];
const SEA_NAMES=["موج الفجر","بحر هادئ","شاطئ الغروب","قمر الموج","أفق البحر","موج فيروزي","ليل الشاطئ","نسيم البحر","موج ذهبي","عمق أزرق"];
const SKY_NAMES=["سماء الفجر","غيوم وردية","هلال ونجوم","شفق هادئ","سماء صافية","غيوم ذهبية","ليل مقمر","أفق بنفسجي","نور الصباح","سماء رمضانية"];
const GEOMETRIC_NAMES=["نجمة إسلامية","زخرفة أندلسية","أقواس مزخرفة","هندسة ذهبية","فسيفساء هادئة","دوائر زخرفية","مشربية نور","زخرفة مغربية","أرابيسك داكن","إطار مزخرف"];
const MINIMAL_NAMES=["بساطة زمردية","هدوء كحلي","ورق عتيق","تدرج ناعم","إطار ذهبي","سكون ليلي","نور خفيف","بساطة رملية","عمق هادئ","صفاء أخضر"];

const RAINNIGHT_NAMES=["مصحف وفانوس تحت المطر","مظلة وحيدة","برق فوق شارع مبلل","طريق ممطر وأشجار","مظلة في شارع ليلي","فناء مسجد وفوانيس","مصحف عند نافذة ممطرة","قبة ومآذن وهلال","جسر ومسجد بعيد","نخيل وفانوس عند البحر"];
const SUNNY_NAMES=["بحر مشمس ونخيل","نهر بين التلال","سماء وغيوم وطيور","بحيرة وجبال","شلال ونهر","قارب في بحر صافٍ","نهر ومسجد بعيد","قوس قزح ومرج","منارة وبحر مشمس","جسر فوق نهر"];

const GOLDEN_NAMES=["كثبان ذهبية","واحة الغروب","مسجد الفجر الذهبي","نخيل الواحة","قبة عند الغروب","وادي الرمال","هلال الصحراء","مئذنة ذهبية","بحيرة الواحة","قوس صخري"];
const GREEN_NAMES=["شلال الغابة","بحيرة جبلية","وادي أخضر","ضباب الجبال","نهر بين الغابات","مدرجات خضراء","غابة السرخس","قمم خضراء","جدول هادئ","مرج الصباح"];
const DAWN_NAMES=["فجر البحر","منارة الشروق","بحيرة وردية","جزيرة الفجر","قارب بعيد","شاطئ الغروب","فيورد هادئ","رصيف الصباح","أفق وردي","موج ذهبي"];
const NIGHT_NAMES=["مجرة الصحراء","هلال ومآذن","فناء مسجد ليلي","فانوس ومصحف","نجوم الجبال","قمر الواحة","قبة تحت النجوم","نافورة ليلية","سماء المجرة","ليل هادئ"];
const NAMES={nature:NATURE_NAMES,religious:RELIGIOUS_NAMES,colors:COLOR_NAMES,desert:DESERT_NAMES,sea:SEA_NAMES,sky:SKY_NAMES,geometric:GEOMETRIC_NAMES,minimal:MINIMAL_NAMES,rainnight:RAINNIGHT_NAMES,sunny:SUNNY_NAMES,golden:GOLDEN_NAMES,green:GREEN_NAMES,dawn:DAWN_NAMES,night:NIGHT_NAMES};
export const BACKGROUNDS=[];
for(const [cat,label,count] of CATS){
 const names=NAMES[cat];
 for(let i=0;i<count;i++){const photo=(cat==='rainnight'||cat==='sunny'||cat==='golden'||cat==='green'||cat==='dawn'||cat==='night');BACKGROUNDS.push({id:BACKGROUNDS.length,cat,catLabel:label,name:names[i%names.length]+' '+(Math.floor(i/names.length)+1),seed:1000+BACKGROUNDS.length*137,idx:i,photo,chunk:photo?(cat==='rainnight'?'rain':cat)+(Math.floor(i/25)+1):null,photoIndex:i%25});}
}
const PALETTES=[
 ["#0b2e4f","#f2a65a","#ffd9a0"],["#123332","#2e8b74","#d9f2e4"],["#1b1035","#7b5ea7","#e6d7ff"],
 ["#3d1d12","#c96f2e","#ffe3b3"],["#0d3b4c","#35a7c9","#d8f4ff"],["#2c3e1f","#8fbf5a","#f2ffd9"],
 ["#40122b","#b84a7d","#ffd7e8"],["#102f29","#c5a56a","#f7ead0"],["#26221c","#a98b54","#fff3d6"],
 ["#0a1f44","#4a7dd6","#dceaff"],["#33150f","#e07a3f","#ffe8cc"],["#14342b","#57b08a","#e2fff0"],
 ["#2a1a08","#d9a441","#fff0c2"],["#062a33","#1f8a9e","#d6fbff"],["#1d2440","#e58e8e","#ffe9d6"],
 ["#241335","#9a6bc7","#f0e2ff"],["#0f2d1e","#d4af5f","#fff6da"],["#30181f","#c97b84","#ffe4e0"],
 ["#101820","#5f7f95","#e8f4f8"],["#33240d","#b98a3e","#ffedbe"],["#14261c","#7fae7a","#eef7df"],
];
function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function sky(ctx,w,h,pal,r){
 const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,pal[0]);g.addColorStop(.62,pal[1]);g.addColorStop(1,pal[0]);
 ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 // نجوم/نقاط ضوئية
 ctx.fillStyle="rgba(255,255,255,.75)";
 for(let i=0;i<70;i++){const x=r()*w,y=r()*h*.55,rad=r()*1.8+.4;ctx.globalAlpha=.25+r()*.6;ctx.beginPath();ctx.arc(x,y,rad,0,7);ctx.fill();}
 ctx.globalAlpha=1;
 // شمس/قمر متوهج
 const cx=w*(.25+r()*.5),cy=h*(.16+r()*.2),cr=w*(.07+r()*.05);
 const glow=ctx.createRadialGradient(cx,cy,cr*.2,cx,cy,cr*3.4);
 glow.addColorStop(0,pal[2]);glow.addColorStop(.35,pal[2]+"55");glow.addColorStop(1,"transparent");
 ctx.fillStyle=glow;ctx.fillRect(cx-cr*3.4,cy-cr*3.4,cr*6.8,cr*6.8);
 ctx.fillStyle=pal[2];ctx.beginPath();ctx.arc(cx,cy,cr,0,7);ctx.fill();
 if(r()>.55){ctx.fillStyle=pal[0];ctx.globalAlpha=.85;ctx.beginPath();ctx.arc(cx+cr*.45,cy-cr*.25,cr*.85,0,7);ctx.fill();ctx.globalAlpha=1;}
}
function hills(ctx,w,h,base,amp,color,r){
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,h);
 const peaks=4+Math.floor(r()*4);
 for(let i=0;i<=peaks;i++){const x=w*i/peaks,y=base-r()*amp;ctx.lineTo(x,y);if(i<peaks)ctx.lineTo(x+w/peaks/2,base-amp*.25-r()*amp*.4);}
 ctx.lineTo(w,h);ctx.closePath();ctx.fill();
}
function trees(ctx,w,h,base,color,r){
 ctx.fillStyle=color;
 for(let i=0;i<26;i++){const x=r()*w,th=h*(.05+r()*.09),tw=th*.34,y=base+r()*h*.06;
  ctx.beginPath();ctx.moveTo(x,y-th);ctx.lineTo(x-tw/2,y);ctx.lineTo(x+tw/2,y);ctx.closePath();ctx.fill();
  ctx.fillRect(x-2,y,4,th*.18);}
}
function mosque(ctx,w,h,color,r){
 ctx.fillStyle=color;const ground=h*.9;
 ctx.fillRect(0,ground,w,h-ground);
 const cx=w/2,bw=w*.52,bh=h*.2;
 ctx.fillRect(cx-bw/2,ground-bh,bw,bh);
 // قبة رئيسية
 ctx.beginPath();ctx.arc(cx,ground-bh,bw*.3,Math.PI,0);ctx.fill();
 ctx.fillRect(cx-3,ground-bh-bw*.3-h*.045,6,h*.05);
 ctx.beginPath();ctx.arc(cx,ground-bh-bw*.3-h*.055,w*.028,0,7);ctx.fill();
 ctx.fillStyle="rgba(0,0,0,.35)";ctx.beginPath();ctx.arc(cx+w*.016,ground-bh-bw*.3-h*.062,w*.024,0,7);ctx.fill();ctx.fillStyle=color;
 // قباب جانبية
 for(const s of[-1,1]){const x=cx+s*bw*.42;ctx.beginPath();ctx.arc(x,ground-bh,bw*.16,Math.PI,0);ctx.fill();ctx.fillRect(x-2,ground-bh-bw*.16-h*.03,4,h*.035);}
 // مئذنتان
 for(const s of[-1,1]){const x=cx+s*w*.4,mw=w*.045,mh=h*.42;
  ctx.fillRect(x-mw/2,ground-mh,mw,mh);
  ctx.fillRect(x-mw*.85,ground-mh*.72,mw*1.7,h*.018);
  ctx.beginPath();ctx.moveTo(x-mw*.8,ground-mh);ctx.lineTo(x,ground-mh-h*.07);ctx.lineTo(x+mw*.8,ground-mh);ctx.closePath();ctx.fill();}
 // نوافذ مضيئة
 ctx.fillStyle="rgba(255,214,140,.9)";
 for(let i=0;i<9;i++){const x=cx-bw*.4+i*bw*.1;ctx.beginPath();ctx.arc(x,ground-bh*.45,w*.014,Math.PI,0);ctx.fillRect(x-w*.014,ground-bh*.45,w*.028,h*.05);ctx.fill();}
}
function pattern(ctx,w,h,color,r){
 ctx.strokeStyle=color;ctx.globalAlpha=.16;ctx.lineWidth=Math.max(1.5,w*.003);
 const step=w/5;
 for(let x=-step;x<w+step;x+=step)for(let y=-step;y<h+step;y+=step){
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.strokeRect(-step*.32,-step*.32,step*.64,step*.64);ctx.restore();
  ctx.beginPath();ctx.arc(x,y,step*.12,0,7);ctx.stroke();
 }
 ctx.globalAlpha=1;
}

function dunes(ctx,w,h,pal,r){
 for(let k=0;k<4;k++){const base=h*(.68+k*.09);ctx.fillStyle=k%2?pal[0]:pal[1]+"99";
  ctx.beginPath();ctx.moveTo(0,h);ctx.quadraticCurveTo(w*(.2+r()*.3),base-h*.14,w*(.55+r()*.2),base);
  ctx.quadraticCurveTo(w*.85,base+h*.05,w,base-h*.04);ctx.lineTo(w,h);ctx.closePath();ctx.fill();}
 // نخيل الواحة (ظلال محترمة بلا أشخاص)
 ctx.strokeStyle=pal[0];ctx.lineCap="round";
 for(let i=0;i<5;i++){const x=w*(.1+r()*.8),y=h*(.86+r()*.08),th=h*(.14+r()*.1);
  ctx.lineWidth=Math.max(3,w*.008);ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+w*.02,y-th*.6,x+w*.05,y-th);ctx.stroke();
  ctx.lineWidth=Math.max(2,w*.005);
  for(let f=0;f<7;f++){const a=Math.PI*(.08+f*.14);ctx.beginPath();ctx.moveTo(x+w*.05,y-th);
   ctx.quadraticCurveTo(x+w*.05+Math.cos(a)*w*.09,y-th-Math.sin(a)*h*.045,x+w*.05+Math.cos(a)*w*.15,y-th-Math.sin(a)*h*.02+h*.035);ctx.stroke();}}
}
function waves(ctx,w,h,pal,r){
 ctx.fillStyle=pal[0]+"d9";ctx.fillRect(0,h*.62,w,h*.38);
 for(let k=0;k<9;k++){const y=h*(.64+k*.04);ctx.strokeStyle=k%2?"rgba(255,255,255,.55)":pal[2]+"88";
  ctx.lineWidth=Math.max(1.5,w*.004);ctx.beginPath();
  for(let x=0;x<=w;x+=w/24)ctx.lineTo(x,y+Math.sin(x/w*9+k*1.7+r()*2)*h*.008);ctx.stroke();}
 // انعكاس نور على الماء
 ctx.fillStyle=pal[2]+"44";const cx=w*(.35+r()*.3);
 ctx.beginPath();ctx.moveTo(cx-w*.03,h*.63);ctx.lineTo(cx+w*.03,h*.63);ctx.lineTo(cx+w*.11,h);ctx.lineTo(cx-w*.11,h);ctx.closePath();ctx.fill();
}
function clouds(ctx,w,h,pal,r){
 for(let i=0;i<14;i++){const x=r()*w,y=h*(.06+r()*.62),rad=w*(.09+r()*.16);
  const g=ctx.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,"rgba(255,255,255,.34)");g.addColorStop(1,"transparent");
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,rad,rad*.42,0,0,7);ctx.fill();}
 hills(ctx,w,h,h*.94,h*.12,pal[0]+"99",r);
}
function mandala(ctx,w,h,pal,r){
 const cx=w/2,cy=h*.3,R=w*.42;
 ctx.strokeStyle=pal[2];ctx.globalAlpha=.28;
 for(let ring=0;ring<4;ring++){ctx.lineWidth=Math.max(1.2,w*.003);
  ctx.beginPath();ctx.arc(cx,cy,R*(.35+ring*.2),0,7);ctx.stroke();
  const n=8+ring*4;
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2+ring*.2;
   ctx.save();ctx.translate(cx+Math.cos(a)*R*(.35+ring*.2),cy+Math.sin(a)*R*(.35+ring*.2));ctx.rotate(a+Math.PI/4);
   const s2=R*.09;ctx.strokeRect(-s2/2,-s2/2,s2,s2);ctx.restore();}}
 ctx.globalAlpha=1;pattern(ctx,w,h,pal[2],r);
 hills(ctx,w,h,h*.95,h*.1,pal[0]+"aa",r);
}
function minimal(ctx,w,h,pal,r){
 // أقواس وإطار ذهبي رقيق على تدرج هادئ
 ctx.strokeStyle=pal[2];ctx.globalAlpha=.5;ctx.lineWidth=Math.max(2,w*.005);
 ctx.strokeRect(w*.055,h*.04,w*.89,h*.92);
 ctx.globalAlpha=.28;ctx.strokeRect(w*.085,h*.055,w*.83,h*.89);ctx.globalAlpha=1;
 for(let i=0;i<5;i++){ctx.strokeStyle=pal[2]+"55";ctx.lineWidth=Math.max(1.5,w*.004);
  ctx.beginPath();ctx.arc(w/2,h*1.02,w*(.28+i*.16),Math.PI,0);ctx.stroke();}
 const g=ctx.createRadialGradient(w/2,h*.3,0,w/2,h*.3,w*.55);
 g.addColorStop(0,pal[2]+"3d");g.addColorStop(1,"transparent");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
}
// ===== مطر ليلي (100) ومشمسة (100): مشاهد مرسومة بعناصر كاملة داخل إطار آمن =====
// كل عنصر رئيسي داخل هامش لا يقل عن 5٪ من الحواف، وإطار ذهبي رقيق منسحب
// للداخل، فلا قصّ مشوّه ولا عنصر مقطوع عند الحافة.
const NIGHT_PALS=[
 ["#04101f","#0d2c47","#030a14","#050e18","#ffc46b","#071c2c"],
 ["#071426","#173d5c","#050d18","#081522","#ffd28a","#0a2438"],
 ["#0a0d24","#2a2a55","#060818","#0b0e22","#ffc98a","#141438"],
 ["#05090c","#232b31","#030507","#070b0e","#e8f2f8","#10181d"],
 ["#041a18","#11423c","#03100e","#05201c","#ffcf7d","#082a26"],
 ["#120a24","#35245c","#0a0618","#140c28","#ffd9a0","#1c1438"],
 ["#06182e","#1d4e6e","#04101e","#071a2c","#ffc46b","#0c2e44"],
 ["#0d1026","#2e3a6e","#070a1a","#0e1230","#ffe0a8","#18204a"],
 ["#081426","#1e4258","#050e18","#0a1a28","#ffb45e","#0e2c3e"],
 ["#0a1a12","#1e4a34","#06120c","#0a2016","#ffd28a","#123324"],
];
const SUNNY_PALS=[
 ["#5db9f2","#a8dcff","#eaf8ff","#1a7f9e","#ffe9a8","#2e9e6b"],
 ["#4fb2ee","#bfe9ff","#f2fbff","#147a94","#fff0b0","#35a852"],
 ["#6fc3f7","#cdefff","#ffffff","#1f8fb8","#ffedb5","#57b86a"],
 ["#57aee8","#a5ddf7","#e8f7ff","#176e8c","#ffe49a","#2f9e5f"],
 ["#63bdf0","#c4ecff","#f4fcff","#1a86a8","#fff3c0","#43b06a"],
 ["#4aa8e0","#9fd8f7","#e2f4ff","#126a8a","#ffe9a8","#2e9e6b"],
 ["#71c7f5","#d2f0ff","#ffffff","#208fb0","#ffedb5","#5cb870"],
 ["#5ab5ea","#b3e2fb","#eefaff","#187a96","#fff0b0","#3da85e"],
 ["#66c0f2","#c9efff","#f6fdff","#1c84a4","#ffe49a","#4cb468"],
 ["#52b0e6","#aedffb","#eaf8ff","#156e90","#fff3c0","#34a45c"],
];
function rgba(hex,a){const n=parseInt(hex.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`;}
function vgrad(ctx,h,stops){const g=ctx.createLinearGradient(0,0,0,h);for(const[o,c]of stops)g.addColorStop(o,c);ctx.fillStyle=g;ctx.fillRect(0,0,720,h);}
function glow2(ctx,x,y,r,color,a=.55){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(color,a));g.addColorStop(1,rgba(color,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
function rr(ctx,x,y,w,h,rad){ctx.beginPath();ctx.moveTo(x+rad,y);ctx.arcTo(x+w,y,x+w,y+h,rad);ctx.arcTo(x+w,y+h,x,y+h,rad);ctx.arcTo(x,y+h,x,y,rad);ctx.arcTo(x,y,x+w,y,rad);ctx.closePath();}
function clouds2(ctx,r,color,a,n,ymax){for(let i=0;i<n;i++){const x=40+r()*640,y=30+r()*ymax,rx=90+r()*190,ry=rx*(.2+r()*.16);
 const g=ctx.createRadialGradient(x,y,0,x,y,rx);g.addColorStop(0,rgba(color,a*(.5+r()*.5)));g.addColorStop(1,rgba(color,0));
 ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill();}}
function rain2(ctx,r,n,a=.5,slant=-14){ctx.lineCap="round";for(let i=0;i<n;i++){const x=-20+r()*760,y=-30+r()*1310,l=16+r()*38;
 ctx.strokeStyle=`rgba(205,228,245,${.08+r()*a})`;ctx.lineWidth=r()<.85?1.1:2;
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+slant*l/40,y+l);ctx.stroke();}}
function crescent2(ctx,x,y,r,skyCol){glow2(ctx,x,y,r*2.6,"#cfe6ff",.35);
 ctx.fillStyle="#eef6ff";ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
 ctx.fillStyle=skyCol;ctx.beginPath();ctx.arc(x+r*.48,y-r*.22,r*.88,0,7);ctx.fill();}
function stars2(ctx,r,n){ctx.fillStyle="#ffffff";for(let i=0;i<n;i++){ctx.globalAlpha=.2+r()*.65;
 ctx.beginPath();ctx.arc(30+r()*660,25+r()*520,.7+r()*1.6,0,7);ctx.fill();}ctx.globalAlpha=1;}
function mosque2(ctx,cx,base,s,sil,light){ctx.fillStyle=sil;
 ctx.fillRect(cx-205*s,base-100*s,410*s,100*s);
 ctx.beginPath();ctx.arc(cx,base-100*s,102*s,Math.PI,0);ctx.fill();
 for(const sd of[-1,1]){ctx.beginPath();ctx.arc(cx+sd*148*s,base-100*s,56*s,Math.PI,0);ctx.fill();
  ctx.fillRect(cx+sd*148*s-2.5*s,base-182*s,5*s,30*s);}
 ctx.fillRect(cx-2.5*s,base-238*s,5*s,42*s);
 ctx.beginPath();ctx.arc(cx+7*s,base-252*s,15*s,0,7);ctx.fill();
 ctx.fillStyle=sil;ctx.beginPath();ctx.arc(cx+14*s,base-258*s,13*s,0,7);ctx.fill();ctx.fillStyle=sil;
 for(const sd of[-1,1]){const x=cx+sd*272*s;
  ctx.fillRect(x-16*s,base-322*s,32*s,322*s);
  ctx.fillRect(x-29*s,base-244*s,58*s,17*s);
  ctx.beginPath();ctx.moveTo(x-27*s,base-322*s);ctx.lineTo(x,base-398*s);ctx.lineTo(x+27*s,base-322*s);ctx.closePath();ctx.fill();
  ctx.fillRect(x-2*s,base-428*s,4*s,32*s);}
 for(let i=-4;i<=4;i++){const x=cx+i*42*s,y=base-52*s;glow2(ctx,x,y,26*s,light,.5);
  ctx.fillStyle=rgba(light,.92);rr(ctx,x-7*s,y-24*s,14*s,46*s,7*s);ctx.fill();}
 for(const sd of[-1,1])for(const yy of[-278,-186,-92])glow2(ctx,cx+sd*272*s,base+yy*s,20*s,light,.45);}
function water2(ctx,y0,r,base,light){const g=ctx.createLinearGradient(0,y0,0,1280);
 g.addColorStop(0,base);g.addColorStop(1,"#020810");ctx.fillStyle=g;ctx.fillRect(0,y0,720,1280-y0);
 for(let i=0;i<170;i++){const y=y0+8+r()*(1272-y0),x=360+(r()+r()-1)*300,len=(14+r()*90)*(.5+(y-y0)/1280);
  ctx.strokeStyle=rgba(r()<.72?light:"#bedcf5",.1+r()*.42);ctx.lineWidth=r()<.7?1.4:2.6;
  ctx.beginPath();ctx.moveTo(x-len/2,y);ctx.lineTo(x+len/2,y);ctx.stroke();}}
function wet2(ctx,y0,r,base,light){const g=ctx.createLinearGradient(0,y0,0,1280);
 g.addColorStop(0,base);g.addColorStop(1,"#02050a");ctx.fillStyle=g;ctx.fillRect(0,y0,720,1280-y0);
 for(let i=0;i<260;i++){const y=y0+r()*(1280-y0),x=r()*720,len=8+r()*78;
  ctx.strokeStyle=rgba(r()<.45?light:"#b4d7f0",.06+r()*.34);ctx.lineWidth=r()<.75?1.3:2.4;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y+(r()-.5)*4);ctx.stroke();}}
function lamp2(ctx,x,y,s,light,sil){glow2(ctx,x,y,74*s,light,.55);
 ctx.strokeStyle=sil;ctx.lineCap="round";ctx.lineWidth=8*s;
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+320*s);ctx.stroke();
 ctx.fillStyle="#ffefc4";ctx.beginPath();ctx.arc(x,y,13*s,0,7);ctx.fill();
 ctx.fillStyle=sil;ctx.beginPath();ctx.moveTo(x-28*s,y-8*s);ctx.lineTo(x+28*s,y-8*s);
 ctx.lineTo(x+12*s,y-34*s);ctx.lineTo(x-12*s,y-34*s);ctx.closePath();ctx.fill();}
function tree2(ctx,x,base,h,r,color){ctx.strokeStyle="#050a08";ctx.lineCap="round";ctx.lineWidth=9;
 ctx.beginPath();ctx.moveTo(x,base);ctx.lineTo(x+(r()-.5)*22,base-h*.55);ctx.stroke();
 for(let i=0;i<44;i++){const cx=x+(r()+r()-1)*h*.2,cy=base-h*(.48+r()*.52),rad=h*(.07+r()*.13);
  ctx.fillStyle=rgba(color,.5+r()*.4);ctx.beginPath();ctx.ellipse(cx,cy,rad,rad*.72,0,0,7);ctx.fill();}}
function palm2(ctx,x,base,h,lean,color){const tx=x+lean,ty=base-h;
 ctx.strokeStyle=color;ctx.lineCap="round";ctx.lineWidth=14;
 ctx.beginPath();ctx.moveTo(x,base);ctx.quadraticCurveTo(x+lean*.4,base-h*.55,tx,ty);ctx.stroke();
 ctx.lineWidth=8;
 for(let i=0;i<11;i++){const a=Math.PI*(.04+i*.092);
  ctx.beginPath();ctx.moveTo(tx,ty);
  ctx.quadraticCurveTo(tx+Math.cos(a)*105,ty-Math.sin(a)*105,tx+Math.cos(a)*158,ty-Math.sin(a)*92+78);ctx.stroke();}}
function umbrella2(ctx,cx,cy,rad,color,r){ctx.fillStyle=color;ctx.beginPath();
 for(let i=0;i<=40;i++){const a=Math.PI*i/40,x=cx+Math.cos(a)*rad,y=cy-Math.sin(a)*rad*.58;
  i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
 for(let i=8;i>=0;i--){const x=cx-rad+2*rad*i/8;ctx.lineTo(x,cy+Math.sin(i*Math.PI/8)*rad*.045);}
 ctx.closePath();ctx.fill();
 ctx.strokeStyle="rgba(190,215,235,.32)";ctx.lineWidth=2;
 for(let i=0;i<=8;i++){const x=cx-rad+2*rad*i/8;ctx.beginPath();ctx.moveTo(cx,cy-rad*.58);ctx.lineTo(x,cy);ctx.stroke();}
 ctx.strokeStyle=color;ctx.lineCap="round";ctx.lineWidth=6;
 ctx.beginPath();ctx.moveTo(cx,cy-rad*.58);ctx.lineTo(cx,cy-rad*.74);ctx.stroke();
 ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx,cy+rad*1.02);ctx.stroke();
 ctx.beginPath();ctx.arc(cx-rad*.1,cy+rad*1.02,rad*.13,Math.PI,0,true);ctx.stroke();
 ctx.fillStyle="#e1f0ff";
 for(let i=0;i<90;i++){const a=r()*Math.PI,d=(.15+r()*.85)*rad;
  ctx.globalAlpha=.25+r()*.6;ctx.beginPath();
  ctx.arc(cx+Math.cos(a)*d,cy-Math.sin(a)*d*.58,1.6+r()*1.6,0,7);ctx.fill();}
 ctx.globalAlpha=1;}
function lantern2(ctx,x,y,s,light){glow2(ctx,x,y,155*s,light,.6);
 ctx.fillStyle="#181008";ctx.beginPath();
 ctx.moveTo(x-70*s,y-148*s);ctx.lineTo(x+70*s,y-148*s);ctx.lineTo(x+40*s,y-202*s);ctx.lineTo(x-40*s,y-202*s);ctx.closePath();ctx.fill();
 ctx.strokeStyle="#2a1c0e";ctx.lineWidth=7*s;ctx.beginPath();ctx.arc(x,y-220*s,17*s,0,7);ctx.stroke();
 ctx.fillStyle="rgba(24,15,9,.96)";rr(ctx,x-80*s,y-152*s,160*s,316*s,18*s);ctx.fill();
 ctx.strokeStyle=rgba(light,.85);ctx.lineWidth=4*s;rr(ctx,x-80*s,y-152*s,160*s,316*s,18*s);ctx.stroke();
 for(const dx of[-47,0,47]){ctx.fillStyle=rgba(light,.92);rr(ctx,x+(dx-18)*s,y-126*s,36*s,256*s,12*s);ctx.fill();}
 ctx.strokeStyle="rgba(92,48,16,.85)";ctx.lineWidth=3*s;
 for(const dx of[-47,0,47])for(let yy=-102;yy<=124;yy+=38){ctx.beginPath();
  ctx.moveTo(x+dx*s,y+(yy-16)*s);ctx.lineTo(x+(dx+15)*s,y+yy*s);
  ctx.lineTo(x+dx*s,y+(yy+16)*s);ctx.lineTo(x+(dx-15)*s,y+yy*s);ctx.closePath();ctx.stroke();}
 ctx.fillStyle="#181008";ctx.fillRect(x-90*s,y+158*s,180*s,28*s);
 glow2(ctx,x,y,92*s,light,.5);}
function mushaf2(ctx,cx,cy,s,open){ctx.fillStyle="#372012";ctx.beginPath();
 ctx.moveTo(cx-245*s,cy+102*s);ctx.lineTo(cx+245*s,cy+102*s);ctx.lineTo(cx+186*s,cy+146*s);ctx.lineTo(cx-186*s,cy+146*s);ctx.closePath();ctx.fill();
 ctx.fillStyle="#2a180c";
 for(const sd of[-1,1]){ctx.beginPath();ctx.moveTo(cx+sd*186*s,cy+142*s);ctx.lineTo(cx+sd*68*s,cy+142*s);
  ctx.lineTo(cx+sd*148*s,cy+278*s);ctx.lineTo(cx+sd*230*s,cy+278*s);ctx.closePath();ctx.fill();}
 if(open){
  ctx.fillStyle="#eee2c6";ctx.beginPath();ctx.moveTo(cx,cy-78*s);ctx.lineTo(cx-258*s,cy-132*s);
  ctx.lineTo(cx-238*s,cy+102*s);ctx.lineTo(cx,cy+142*s);ctx.closePath();ctx.fill();
  ctx.fillStyle="#e2d2b2";ctx.beginPath();ctx.moveTo(cx,cy-78*s);ctx.lineTo(cx+258*s,cy-132*s);
  ctx.lineTo(cx+238*s,cy+102*s);ctx.lineTo(cx,cy+142*s);ctx.closePath();ctx.fill();
  ctx.strokeStyle="#967d5a";ctx.lineWidth=4*s;ctx.beginPath();ctx.moveTo(cx,cy-78*s);ctx.lineTo(cx,cy+142*s);ctx.stroke();
  ctx.strokeStyle="rgba(105,82,55,.62)";ctx.lineWidth=3*s;
  for(const sd of[-1,1])for(let i=0;i<7;i++){const y=cy+(-70+i*27)*s;
   ctx.beginPath();ctx.moveTo(cx+sd*38*s,y);ctx.lineTo(cx+sd*(200-i*5)*s,y-sd*17*s);ctx.stroke();}
 }else{
  ctx.fillStyle="#071822";ctx.beginPath();ctx.moveTo(cx-248*s,cy-54*s);ctx.lineTo(cx+170*s,cy-142*s);
  ctx.lineTo(cx+262*s,cy+72*s);ctx.lineTo(cx-150*s,cy+146*s);ctx.closePath();ctx.fill();
  ctx.strokeStyle="#d4aa5c";ctx.lineWidth=4*s;ctx.stroke();
  ctx.beginPath();ctx.moveTo(cx-218*s,cy-46*s);ctx.lineTo(cx+155*s,cy-118*s);
  ctx.lineTo(cx+230*s,cy+64*s);ctx.lineTo(cx-138*s,cy+122*s);ctx.closePath();ctx.stroke();
  const mx=cx+7*s,my=cy-2*s;ctx.strokeStyle="#deb869";
  for(const rad of[70,50,32]){ctx.beginPath();ctx.ellipse(mx,my,rad*s,rad*.62*s,0,0,7);ctx.stroke();}
  ctx.lineWidth=3*s;
  for(let i=0;i<16;i++){const a=i*Math.PI/8;ctx.beginPath();
   ctx.moveTo(mx+Math.cos(a)*32*s,my+Math.sin(a)*20*s);
   ctx.lineTo(mx+Math.cos(a)*68*s,my+Math.sin(a)*42*s);ctx.stroke();}
  ctx.fillStyle="#decdaa";ctx.beginPath();ctx.moveTo(cx-150*s,cy+146*s);ctx.lineTo(cx+262*s,cy+72*s);
  ctx.lineTo(cx+247*s,cy+102*s);ctx.lineTo(cx-136*s,cy+174*s);ctx.closePath();ctx.fill();
 }}
function beads2(ctx,x,y,s){for(let i=0;i<34;i++){const a=i/34*Math.PI*2;
  const px=x+Math.cos(a)*148*s,py=y+Math.sin(a)*41*s+Math.sin(a*2)*8*s;
  ctx.fillStyle="#5c341e";ctx.beginPath();ctx.arc(px,py,13*s,0,7);ctx.fill();
  ctx.strokeStyle="#be8250";ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle="rgba(255,220,180,.6)";ctx.beginPath();ctx.arc(px-4*s,py-5*s,3.4*s,0,7);ctx.fill();}}
function archFrame2(ctx,sil,light){ctx.fillStyle=rgba(sil,.96);
 for(const sd of[0,1]){const x=sd?612:36;ctx.fillRect(x,86,72,1108);
  ctx.strokeStyle=rgba(light,.5);ctx.lineWidth=3;
  for(let y=150;y<1150;y+=76){ctx.beginPath();const cx=x+36;
   ctx.moveTo(cx,y);ctx.lineTo(cx+24,y+28);ctx.lineTo(cx,y+56);ctx.lineTo(cx-24,y+28);ctx.closePath();ctx.stroke();}}
 ctx.strokeStyle=rgba(light,.75);ctx.lineWidth=7;ctx.beginPath();
 ctx.moveTo(72,470);ctx.quadraticCurveTo(72,150,360,104);ctx.quadraticCurveTo(648,150,648,470);ctx.stroke();
 ctx.strokeStyle=rgba(light,.4);ctx.lineWidth=3;ctx.beginPath();
 ctx.moveTo(96,470);ctx.quadraticCurveTo(96,178,360,130);ctx.quadraticCurveTo(624,178,624,470);ctx.stroke();}
function frame2(ctx,color){ctx.strokeStyle=rgba(color,.8);ctx.lineWidth=3;rr(ctx,26,26,668,1228,26);ctx.stroke();
 ctx.strokeStyle=rgba(color,.38);ctx.lineWidth=1.6;rr(ctx,38,38,644,1204,20);ctx.stroke();}
function drawNight(ctx,bg,r){
 const v=bg.idx%10,round=Math.floor(bg.idx/10),pal=NIGHT_PALS[(v+round)%10];
 const[top,mid,bot,sil,light,water]=pal;
 const j=()=>(r()-.5)*36;
 vgrad(ctx,1280,[[0,top],[.52,mid],[1,bot]]);
 stars2(ctx,r,42);
 if(v===0){crescent2(ctx,548+j(),168,52,top);clouds2(ctx,r,"#8fb4d8",.16,24,560);
  mosque2(ctx,452,646,.7,sil,light);water2(ctx,646,r,water,light);wet2(ctx,1006,r,"#101216",light);
  tree2(ctx,196,656,420,r,"#0c2c1e");lantern2(ctx,142,842,.74,light);
  mushaf2(ctx,432,902,.8,false);beads2(ctx,268,1162,.68);
 }else if(v===1){clouds2(ctx,r,"#aebfd0",.14,18,420);wet2(ctx,756,r,"#141a20",light);
  lamp2(ctx,128,308,.78,light,sil);lamp2(ctx,596,262,.62,light,sil);lamp2(ctx,492,398,.48,light,sil);
  umbrella2(ctx,360,612,248,sil,r);
  ctx.fillStyle="rgba(170,200,225,.1)";ctx.beginPath();ctx.ellipse(360,1102,272,86,0,0,7);ctx.fill();
  for(let i=0;i<80;i++){const y=1032+r()*138,x=360+(r()+r()-1)*250;
   ctx.strokeStyle=`rgba(232,246,255,${.14+r()*.36})`;ctx.lineWidth=2;
   ctx.beginPath();ctx.moveTo(x-38,y);ctx.lineTo(x+38,y);ctx.stroke();}
 }else if(v===2){clouds2(ctx,r,"#9a92c8",.2,34,520);
  glow2(ctx,428,252,210,"#beb4ff",.4);ctx.strokeStyle="#f5f5ff";ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=7;
  ctx.beginPath();const pts=[[196,288],[298,250],[344,284],[428,232],[468,272],[556,224],[622,248]];
  pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();
  ctx.strokeStyle="rgba(220,220,255,.75)";ctx.lineWidth=4;ctx.beginPath();
  ctx.moveTo(468,272);ctx.lineTo(532,336);ctx.lineTo(502,404);ctx.lineTo(552,452);ctx.stroke();
  wet2(ctx,692,r,"#0c1018",light);
  ctx.strokeStyle="rgba(170,190,215,.13)";ctx.lineWidth=3;
  for(let i=-4;i<=5;i++){ctx.beginPath();ctx.moveTo(360+i*52,692);ctx.lineTo(360+i*178,1280);ctx.stroke();}
  for(let y=736;y<1280;y+=74){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(720,y+18);ctx.stroke();}
  lamp2(ctx,104,436,.62,light,sil);lamp2(ctx,200,474,.52,light,sil);
  lamp2(ctx,528,458,.55,light,sil);lamp2(ctx,626,424,.66,light,sil);
  tree2(ctx,118,726,320,r,"#0a241a");tree2(ctx,606,726,320,r,"#0a241a");
 }else if(v===3){clouds2(ctx,r,"#7fb8a8",.15,22,480);glow2(ctx,552,214,180,"#fff0c8",.3);
  wet2(ctx,702,r,"#0e1818",light);
  ctx.fillStyle="rgba(20,28,30,.95)";ctx.beginPath();ctx.moveTo(252,702);ctx.lineTo(516,702);
  ctx.lineTo(700,1280);ctx.lineTo(56,1280);ctx.closePath();ctx.fill();
  ctx.strokeStyle="rgba(235,220,170,.5)";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(388,724);ctx.lineTo(332,1280);ctx.stroke();
  tree2(ctx,152,764,462,r,"#0e3a22");tree2(ctx,216,738,384,r,"#0e3a22");
  tree2(ctx,540,748,424,r,"#0e3a22");tree2(ctx,588,796,508,r,"#0e3a22");
  lamp2(ctx,258,394,.6,light,sil);lamp2(ctx,466,364,.52,light,sil);lamp2(ctx,596,424,.64,light,sil);
 }else if(v===4){crescent2(ctx,158+j(),156,42,top);clouds2(ctx,r,"#8fb4d8",.14,20,460);
  for(const[x,w,h]of[[44,138,606],[168,112,506],[446,108,546],[548,128,662]]){
   ctx.fillStyle=sil;ctx.fillRect(x,762-h,w,h);
   for(let yy=762-h+44;yy<716;yy+=62)for(let xx=x+20;xx<x+w-24;xx+=42)
    if(r()<.55){ctx.fillStyle=rgba(light,.35+r()*.55);ctx.fillRect(xx,yy,17,26);}}
  wet2(ctx,762,r,water,light);
  umbrella2(ctx,360,646,228,sil,r);
  ctx.fillStyle="#020509";ctx.beginPath();ctx.moveTo(316,690);ctx.lineTo(404,690);
  ctx.lineTo(428,1006);ctx.lineTo(384,1006);ctx.lineTo(364,852);ctx.lineTo(340,1006);ctx.lineTo(294,1006);
  ctx.closePath();ctx.fill();ctx.beginPath();ctx.arc(360,656,29,0,7);ctx.fill();
 }else if(v===5){crescent2(ctx,572+j(),152,47,top);clouds2(ctx,r,"#8fb4d8",.15,22,500);
  mosque2(ctx,360,762,1.0,sil,light);wet2(ctx,762,r,"#0c1620",light);
  archFrame2(ctx,sil,light);lantern2(ctx,142,936,.52,light);lantern2(ctx,578,936,.52,light);
 }else if(v===6){crescent2(ctx,556+j(),164,49,top);clouds2(ctx,r,"#8fb4d8",.15,22,500);
  mosque2(ctx,486,612,.6,sil,light);water2(ctx,612,r,water,light);
  ctx.fillStyle="#181008";ctx.fillRect(44,44,34,1192);ctx.fillRect(642,44,34,1192);ctx.fillRect(44,44,632,30);
  ctx.fillStyle="#241610";ctx.fillRect(44,936,632,300);
  ctx.strokeStyle="rgba(120,78,42,.55)";ctx.lineWidth=3;
  for(let x=70;x<680;x+=62){ctx.beginPath();ctx.moveTo(x,936);ctx.lineTo(x-26,1236);ctx.stroke();}
  mushaf2(ctx,360,1012,.76,true);lantern2(ctx,138,824,.48,light);beads2(ctx,576,1162,.52);
 }else if(v===7){clouds2(ctx,r,"#93a8d8",.17,28,600);crescent2(ctx,360,196,64,top);
  ctx.fillStyle=sil;ctx.beginPath();ctx.arc(360,772,338,Math.PI,0);ctx.fill();
  ctx.fillRect(52,762,616,330);
  for(let i=-5;i<=5;i++){const x=360+i*56;glow2(ctx,x,856,34,light,.5);
   ctx.fillStyle=rgba(light,.92);rr(ctx,x-13,806,26,98,13);ctx.fill();}
  for(const x of[104,616]){ctx.fillStyle=sil;ctx.fillRect(x-19,318,x+19-(x-19),640);
   ctx.beginPath();ctx.moveTo(x-35,318);ctx.lineTo(x,208);ctx.lineTo(x+35,318);ctx.closePath();ctx.fill();
   lamp2(ctx,x,448,.42,light,sil);}
  wet2(ctx,1092,r,water,light);
 }else if(v===8){crescent2(ctx,152+j(),160,44,top);clouds2(ctx,r,"#8fb4d8",.15,22,500);
  mosque2(ctx,506,622,.56,sil,light);water2(ctx,622,r,water,light);
  ctx.fillStyle=sil;ctx.fillRect(36,822,648,40);
  for(let x=66;x<680;x+=88)ctx.fillRect(x,862,14,146);
  for(let x=96;x<680;x+=128)lamp2(ctx,x,726,.45,light,sil);
  wet2(ctx,1008,r,"#0c141c",light);umbrella2(ctx,196,982,112,sil,r);
 }else{crescent2(ctx,540+j(),168,51,top);clouds2(ctx,r,"#8fb4d8",.15,22,520);
  mosque2(ctx,422,652,.64,sil,light);water2(ctx,652,r,water,light);
  palm2(ctx,168,1084,604,54,"#062018");palm2(ctx,566,1124,684,-58,"#062018");palm2(ctx,220,1164,486,34,"#062018");
  lantern2(ctx,360,1006,.6,light);beads2(ctx,360,1192,.56);
 }
 rain2(ctx,r,620+round*40,.42,-12-round*2);
 // تظليل وسطي ناعم لقراءة الآية
 const cg=ctx.createRadialGradient(360,640,60,360,640,560);
 cg.addColorStop(0,"rgba(0,0,0,.34)");cg.addColorStop(1,"rgba(0,0,0,0)");
 ctx.fillStyle=cg;ctx.fillRect(0,0,720,1280);
 frame2(ctx,light);
}
function sun2(ctx,x,y,r){glow2(ctx,x,y,r*3.2,"#ffdf8a",.75);glow2(ctx,x,y,r*1.7,"#fff3c0",.8);
 ctx.fillStyle="#fff7d6";ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
 ctx.fillStyle="#ffe9a8";ctx.beginPath();ctx.arc(x,y,r*.82,0,7);ctx.fill();}
function birds2(ctx,r,n,color){ctx.strokeStyle=rgba(color,.75);ctx.lineCap="round";ctx.lineWidth=3.4;
 for(let i=0;i<n;i++){const x=80+r()*560,y=110+r()*330,s=11+r()*15;
  ctx.beginPath();ctx.moveTo(x-s,y);ctx.quadraticCurveTo(x-s*.4,y-s*.75,x,y);
  ctx.quadraticCurveTo(x+s*.4,y-s*.75,x+s,y);ctx.stroke();}}
function hills2(ctx,base,amp,color,r){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,1280);ctx.lineTo(0,base);
 for(let i=0;i<=6;i++)ctx.quadraticCurveTo(60+i*120,base-amp*(.4+r()*.9),120+i*120,base-amp*r()*.5);
 ctx.lineTo(720,1280);ctx.closePath();ctx.fill();}
function seaSunny(ctx,y0,r,water,light){const g=ctx.createLinearGradient(0,y0,0,1280);
 g.addColorStop(0,water);g.addColorStop(1,"#0b5e7e");ctx.fillStyle=g;ctx.fillRect(0,y0,720,1280-y0);
 for(let i=0;i<190;i++){const y=y0+8+r()*(1270-y0),x=r()*720,len=12+r()*86;
  ctx.strokeStyle=rgba(r()<.6?"#ffffff":light,.14+r()*.45);ctx.lineWidth=r()<.7?1.6:2.8;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y);ctx.stroke();}
 // بريق الشمس على الماء
 for(let i=0;i<90;i++){const y=y0+14+r()*(1250-y0),x=360+(r()+r()-1)*(70+(y-y0)*.32),len=10+r()*54;
  ctx.strokeStyle=rgba(light,.25+r()*.5);ctx.lineWidth=2.4;
  ctx.beginPath();ctx.moveTo(x-len/2,y);ctx.lineTo(x+len/2,y);ctx.stroke();}}
function river2(ctx,r,water,light){ctx.fillStyle=water;ctx.beginPath();
 ctx.moveTo(315,560);ctx.bezierCurveTo(290,740,212,862,236,1030);ctx.bezierCurveTo(256,1150,202,1212,186,1280);
 ctx.lineTo(506,1280);ctx.bezierCurveTo(472,1150,522,1040,476,900);ctx.bezierCurveTo(436,772,430,680,406,560);
 ctx.closePath();ctx.fill();
 for(let i=0;i<130;i++){const y=580+r()*690,x=300+(r()+r()-1)*(90+(y-560)*.24),len=10+r()*58;
  ctx.strokeStyle=rgba(r()<.65?"#ffffff":light,.16+r()*.42);ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(x-len/2,y);ctx.lineTo(x+len/2,y);ctx.stroke();}}
function meadow2(ctx,y0,r,green){const g=ctx.createLinearGradient(0,y0,0,1280);
 g.addColorStop(0,green);g.addColorStop(1,"#1c6e3c");ctx.fillStyle=g;ctx.fillRect(0,y0,720,1280-y0);
 const cols=["#ffffff","#ffe9a8","#ffc7d9","#fff3c0"];
 for(let i=0;i<170;i++){const x=30+r()*660,y=y0+16+r()*(1260-y0);
  ctx.fillStyle=rgba(cols[i%4],.55+r()*.45);ctx.beginPath();ctx.arc(x,y,2.2+r()*3,0,7);ctx.fill();}}
function boat2(ctx,x,y,s){ctx.fillStyle="#7a4a26";ctx.beginPath();
 ctx.moveTo(x-92*s,y);ctx.lineTo(x+92*s,y);ctx.lineTo(x+58*s,y+42*s);ctx.lineTo(x-58*s,y+42*s);ctx.closePath();ctx.fill();
 ctx.strokeStyle="#5c3418";ctx.lineWidth=6*s;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-168*s);ctx.stroke();
 ctx.fillStyle="#ffffff";ctx.beginPath();ctx.moveTo(x+8*s,y-162*s);ctx.lineTo(x+8*s,y-16*s);ctx.lineTo(x+82*s,y-16*s);ctx.closePath();ctx.fill();
 ctx.fillStyle="#e8f4fb";ctx.beginPath();ctx.moveTo(x-8*s,y-140*s);ctx.lineTo(x-8*s,y-16*s);ctx.lineTo(x-66*s,y-16*s);ctx.closePath();ctx.fill();}
function drawSunny(ctx,bg,r){
 const v=bg.idx%10,round=Math.floor(bg.idx/10),pal=SUNNY_PALS[(v+round)%10];
 const[top,mid,bot,water,light,green]=pal;
 const j=()=>(r()-.5)*44;
 vgrad(ctx,1280,[[0,top],[.55,mid],[1,bot]]);
 if(v===0){sun2(ctx,540+j(),196,56);clouds2(ctx,r,"#ffffff",.5,20,470);birds2(ctx,r,7,"#14506e");
  seaSunny(ctx,618,r,water,light);
  ctx.fillStyle="#f4e3b2";ctx.beginPath();ctx.moveTo(0,1280);ctx.lineTo(0,1108);
  ctx.quadraticCurveTo(300,1036,720,1128);ctx.lineTo(720,1280);ctx.closePath();ctx.fill();
  palm2(ctx,176,1136,470,48,"#1c6e3c");palm2(ctx,556,1156,520,-52,"#1c6e3c");
 }else if(v===1){sun2(ctx,168+j(),188,52);clouds2(ctx,r,"#ffffff",.48,18,440);birds2(ctx,r,6,"#14506e");
  hills2(ctx,640,190,rgba(green,.55),r);hills2(ctx,760,150,rgba(green,.8),r);
  meadow2(ctx,900,r,green);river2(ctx,r,water,light);
  tree2(ctx,138,920,330,r,"#1e7a42");tree2(ctx,586,940,360,r,"#1e7a42");tree2(ctx,560,862,260,r,"#2e9e5f");
 }else if(v===2){sun2(ctx,360+j(),226,62);clouds2(ctx,r,"#ffffff",.62,30,780);birds2(ctx,r,11,"#14506e");
  hills2(ctx,1010,170,rgba(green,.75),r);meadow2(ctx,1096,r,green);
  tree2(ctx,142,1120,300,r,"#1e7a42");tree2(ctx,582,1120,320,r,"#1e7a42");
 }else if(v===3){sun2(ctx,552+j(),190,54);clouds2(ctx,r,"#ffffff",.46,16,420);birds2(ctx,r,5,"#14506e");
  // جبال بقمم ثلجية
  for(const[x,w,h]of[[60,360,430],[300,380,510],[500,300,400]]){
   ctx.fillStyle="#5b84a8";ctx.beginPath();ctx.moveTo(x,700);ctx.lineTo(x+w/2,700-h);ctx.lineTo(x+w,700);ctx.closePath();ctx.fill();
   ctx.fillStyle="#ffffff";ctx.beginPath();const px=x+w/2,py=700-h;
   ctx.moveTo(px-52,py+96);ctx.lineTo(px,py);ctx.lineTo(px+52,py+96);
   ctx.lineTo(px+22,py+72);ctx.lineTo(px,py+92);ctx.lineTo(px-24,py+70);ctx.closePath();ctx.fill();}
  seaSunny(ctx,700,r,water,light);
  tree2(ctx,132,880,300,r,"#17603a");tree2(ctx,592,900,320,r,"#17603a");
 }else if(v===4){sun2(ctx,172+j(),186,50);clouds2(ctx,r,"#ffffff",.46,16,400);birds2(ctx,r,6,"#14506e");
  hills2(ctx,620,200,rgba(green,.6),r);
  // صخور وشلال
  ctx.fillStyle="#6e7f8c";ctx.beginPath();ctx.moveTo(238,560);ctx.lineTo(482,560);ctx.lineTo(530,1010);ctx.lineTo(196,1010);ctx.closePath();ctx.fill();
  ctx.fillStyle="#5a6c7a";ctx.beginPath();ctx.moveTo(238,560);ctx.lineTo(340,560);ctx.lineTo(316,1010);ctx.lineTo(196,1010);ctx.closePath();ctx.fill();
  const wg=ctx.createLinearGradient(0,560,0,1030);wg.addColorStop(0,"#eaf9ff");wg.addColorStop(1,water);
  ctx.fillStyle=wg;rr(ctx,316,556,92,470,40);ctx.fill();
  ctx.strokeStyle="rgba(255,255,255,.75)";ctx.lineWidth=3;
  for(let i=0;i<26;i++){const x=326+r()*72,y=580+r()*420;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+34+r()*60);ctx.stroke();}
  ctx.fillStyle="rgba(255,255,255,.85)";ctx.beginPath();ctx.ellipse(362,1036,150,34,0,0,7);ctx.fill();
  seaSunny(ctx,1046,r,water,light);
  tree2(ctx,140,900,360,r,"#1e7a42");tree2(ctx,584,900,360,r,"#1e7a42");
 }else if(v===5){sun2(ctx,360+j(),212,60);clouds2(ctx,r,"#ffffff",.5,20,500);birds2(ctx,r,8,"#14506e");
  hills2(ctx,646,110,rgba(green,.5),r);seaSunny(ctx,640,r,water,light);
  boat2(ctx,360+j(),872,1.06);boat2(ctx,168,1018,.62);boat2(ctx,566,1064,.52);
 }else if(v===6){sun2(ctx,556+j(),192,54);clouds2(ctx,r,"#ffffff",.48,18,440);birds2(ctx,r,6,"#14506e");
  hills2(ctx,668,150,rgba(green,.55),r);
  mosque2(ctx,300,700,.78,"#f4ecd8","#e89a3c");
  meadow2(ctx,872,r,green);river2(ctx,r,water,light);
  tree2(ctx,588,920,340,r,"#1e7a42");tree2(ctx,138,960,300,r,"#2e9e5f");
 }else if(v===7){sun2(ctx,158+j(),190,52);clouds2(ctx,r,"#ffffff",.55,22,520);birds2(ctx,r,7,"#14506e");
  const cols=["#f28b82","#fbbc04","#fff176","#81c995","#64b5f6","#ba68c8"];
  ctx.lineCap="round";
  cols.forEach((c,i)=>{ctx.strokeStyle=rgba(c,.62);ctx.lineWidth=17;ctx.beginPath();
   ctx.arc(360,872,330-i*19,Math.PI*1.04,Math.PI*1.96);ctx.stroke();});
  hills2(ctx,930,150,rgba(green,.7),r);meadow2(ctx,1010,r,green);
  tree2(ctx,140,1076,300,r,"#1e7a42");tree2(ctx,586,1076,320,r,"#1e7a42");
 }else if(v===8){sun2(ctx,170+j(),194,54);clouds2(ctx,r,"#ffffff",.5,18,460);birds2(ctx,r,8,"#14506e");
  seaSunny(ctx,664,r,water,light);
  // منارة على صخرة
  ctx.fillStyle="#7a8a96";ctx.beginPath();ctx.moveTo(452,1096);ctx.lineTo(668,1096);ctx.lineTo(628,1216);ctx.lineTo(486,1216);ctx.closePath();ctx.fill();
  for(let i=0;i<5;i++){ctx.fillStyle=i%2?"#e2574c":"#ffffff";
   const y=1096-i*104,w1=104-i*11;ctx.beginPath();
   ctx.moveTo(560-w1/2,y);ctx.lineTo(560+w1/2,y);ctx.lineTo(560+(w1-11)/2,y-104);ctx.lineTo(560-(w1-11)/2,y-104);ctx.closePath();ctx.fill();}
  ctx.fillStyle="#33424e";ctx.fillRect(522,548,76,34);
  glow2(ctx,560,532,86,"#ffe9a8",.8);ctx.fillStyle="#fff3c0";ctx.beginPath();ctx.arc(560,532,21,0,7);ctx.fill();
  ctx.fillStyle="#33424e";ctx.beginPath();ctx.moveTo(514,512);ctx.lineTo(560,462);ctx.lineTo(606,512);ctx.closePath();ctx.fill();
  boat2(ctx,196,946,.72);
 }else{sun2(ctx,548+j(),196,54);clouds2(ctx,r,"#ffffff",.48,18,440);birds2(ctx,r,6,"#14506e");
  hills2(ctx,650,170,rgba(green,.55),r);meadow2(ctx,880,r,green);river2(ctx,r,water,light);
  // جسر مقوّس فوق النهر
  ctx.strokeStyle="#8a6a42";ctx.lineCap="round";ctx.lineWidth=26;ctx.beginPath();
  ctx.moveTo(66,1018);ctx.quadraticCurveTo(360,884,654,1018);ctx.stroke();
  ctx.lineWidth=7;ctx.strokeStyle="#6e5230";
  for(let i=0;i<=10;i++){const t=i/10,x=66+588*t,y=1018-268*t*(1-t)*2+6;
   ctx.beginPath();ctx.moveTo(x,y-52);ctx.lineTo(x,y+8);ctx.stroke();}
  ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(66,966);ctx.quadraticCurveTo(360,832,654,966);ctx.stroke();
  tree2(ctx,138,896,320,r,"#1e7a42");tree2(ctx,588,896,340,r,"#1e7a42");
 }
 // تظليل وسطي خفيف يبقي المشمسة مشرقة ويُقرأ النص الأبيض
 const cg=ctx.createRadialGradient(360,640,50,360,640,580);
 cg.addColorStop(0,"rgba(6,52,74,.42)");cg.addColorStop(.72,"rgba(6,52,74,.16)");cg.addColorStop(1,"rgba(6,52,74,0)");
 ctx.fillStyle=cg;ctx.fillRect(0,0,720,1280);
 frame2(ctx,"#ffffff");
}

// ===== الصور الواقعية 400: تُحمَّل دفعات 25 عند الحاجة فقط =====
const photoChunks={},photoImages={};
export async function loadPhotoChunk(chunk){
 if(!photoChunks[chunk])photoChunks[chunk]=import(`./photos-${chunk}.js?v=20261228-hq540`).then(m=>m.PHOTOS)
  .catch(e=>{delete photoChunks[chunk];throw e;});
 return photoChunks[chunk];
}
export async function photoDataUrl(bg){
 if(!bg.photo)return null;
 const photos=await loadPhotoChunk(bg.chunk);
 return photos[bg.photoIndex];
}
export async function ensurePhoto(bg){
 if(!bg.photo)return null;
 if(photoImages[bg.id])return photoImages[bg.id];
 const url=await photoDataUrl(bg);
 const img=new Image();
 await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=url;});
 photoImages[bg.id]=img;return img;
}
export function drawBackground(ctx,w,h,bg){
 const r=rng(bg.seed),pal=PALETTES[bg.seed%PALETTES.length];
 if(bg.photo){
  const img=photoImages[bg.id];
  if(img){ // قصّ جميل يملأ الإطار كاملًا بلا تشويه، وتنعيم عالي الجودة عند التكبير
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
   const scale=Math.max(w/img.width,h/img.height),dw=img.width*scale,dh=img.height*scale;
   ctx.drawImage(img,(w-dw)/2,(h-dh)/2,dw,dh);
  }else{ctx.fillStyle=bg.cat==="rainnight"?"#0a1a2c":"#7ec8f2";ctx.fillRect(0,0,w,h);}

  const shade=ctx.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,"rgba(0,0,0,.34)");shade.addColorStop(.3,"rgba(0,0,0,.05)");
  shade.addColorStop(.74,"rgba(0,0,0,.06)");shade.addColorStop(1,"rgba(0,0,0,.46)");
  ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  return;
 }
 sky(ctx,w,h,pal,r);
 if(bg.cat==="nature"){
  hills(ctx,w,h,h*.72,h*.22,pal[0]+"cc",r);
  hills(ctx,w,h,h*.84,h*.16,pal[0],r);
  if(r()>.4){ // ماء يعكس الضوء
   ctx.fillStyle=pal[1]+"66";ctx.fillRect(0,h*.88,w,h*.12);
   ctx.strokeStyle="rgba(255,255,255,.5)";ctx.lineWidth=2;
   for(let i=0;i<22;i++){const y=h*.89+r()*h*.1,x=r()*w,len=w*(.04+r()*.12);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y);ctx.stroke();}
  }
  trees(ctx,w,h,h*.9,pal[0],r);
 }else if(bg.cat==="religious"){
  pattern(ctx,w,h,pal[2],r);
  hills(ctx,w,h,h*.9,h*.1,pal[0]+"aa",r);
  mosque(ctx,w,h,pal[0],r);
 }else if(bg.cat==="desert"){dunes(ctx,w,h,pal,r);
 }else if(bg.cat==="sea"){waves(ctx,w,h,pal,r);
 }else if(bg.cat==="sky"){clouds(ctx,w,h,pal,r);
 }else if(bg.cat==="geometric"){mandala(ctx,w,h,pal,r);
 }else if(bg.cat==="minimal"){minimal(ctx,w,h,pal,r);
 }else{
  pattern(ctx,w,h,pal[2],r);
  for(let i=0;i<26;i++){const x=r()*w,y=r()*h,rad=w*(.03+r()*.13);
   const g=ctx.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,pal[2]+"55");g.addColorStop(1,"transparent");
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,rad,0,7);ctx.fill();}
  hills(ctx,w,h,h*.94,h*.14,pal[0]+"88",r);
 }
 // تظليل سفلي وعلوي لقراءة النص
 const shade=ctx.createLinearGradient(0,0,0,h);
 shade.addColorStop(0,"rgba(0,0,0,.42)");shade.addColorStop(.28,"rgba(0,0,0,.08)");
 shade.addColorStop(.72,"rgba(0,0,0,.1)");shade.addColorStop(1,"rgba(0,0,0,.55)");
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
}

// ===== أصل 4K لكل الخلفيات الستمئة =====
// الصور الواقعية تُكبَّر مرحليًا 540→1080→2160 مع تحسين الحدة والألوان
// وحبيبات دقيقة تمنع البلاستيكية، والمرسومة تُرسم متجهيًا بمقياس 4K،
// ثم يُنزَّل الأصل مرحليًا لجودة التصدير المختارة. هكذا تبقى الصورة
// بنفس جودة 4K دائمًا حتى في 320، دون تحميل مكتبة ضخمة أو إبطاء الصفحة:
// لا يُبنى إلا أصل الخلفية المختارة وحدها ويُحرَّر عند تغييرها.
export const MASTER_W=2160,MASTER_H=3840;
let masterBgCache=null,downscaleCache=null;
function makeCanvas(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function sharpenCanvas(canvas,amount,grain){
 const ctx=canvas.getContext("2d",{willReadFrequently:true});
 const w=canvas.width,h=canvas.height;
 let img;try{img=ctx.getImageData(0,0,w,h);}catch(e){return canvas;}
 const src=new Uint8ClampedArray(img.data),dst=img.data,row=w*4,center=1+4*amount;
 let seed=1234567;
 for(let y=1;y<h-1;y++){
  let i=(y*w+1)*4;
  for(let x=1;x<w-1;x++,i+=4){
   seed=(seed*1664525+1013904223)>>>0;
   const g=grain?((seed>>>24)/255-.5)*2*grain:0;
   for(let ch=0;ch<3;ch++){
    const j=i+ch;
    dst[j]=src[j]*center-amount*(src[j-4]+src[j+4]+src[j-row]+src[j+row])+g;
   }
  }
 }
 ctx.putImageData(img,0,0);return canvas;
}
function coverDraw(ctx,source,w,h){
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 const sw=source.naturalWidth||source.width,sh=source.naturalHeight||source.height;
 const scale=Math.max(w/sw,h/sh),dw=sw*scale,dh=sh*scale;
 ctx.drawImage(source,(w-dw)/2,(h-dh)/2,dw,dh);
}
function enhancedPhotoMaster(img){
 const mid=makeCanvas(1080,1920),mctx=mid.getContext("2d");
 try{mctx.filter="contrast(1.05) saturate(1.07) brightness(1.015)";}catch(e){}
 coverDraw(mctx,img,1080,1920);
 try{mctx.filter="none";}catch(e){}
 sharpenCanvas(mid,.55,2);
 const master=makeCanvas(MASTER_W,MASTER_H),ctx=master.getContext("2d");
 try{ctx.filter="contrast(1.03) saturate(1.03)";}catch(e){}
 coverDraw(ctx,mid,MASTER_W,MASTER_H);
 try{ctx.filter="none";}catch(e){}
 mid.width=0;mid.height=0;
 // حبيبات دقيقة بنمط جاهز بدل معالجة كل بكسل في الأصل الكبير: نفس الملمس بلا إبطاء الجوال
 const noise=makeCanvas(256,256),nctx=noise.getContext("2d"),nd=nctx.createImageData(256,256);
 let seed=987654321;
 for(let i=0;i<nd.data.length;i+=4){seed=(seed*1664525+1013904223)>>>0;const v=96+(seed>>>24)%64;nd.data[i]=nd.data[i+1]=nd.data[i+2]=v;nd.data[i+3]=255;}
 nctx.putImageData(nd,0,0);
 ctx.save();ctx.globalAlpha=.07;ctx.globalCompositeOperation="overlay";
 ctx.fillStyle=ctx.createPattern(noise,"repeat");ctx.fillRect(0,0,MASTER_W,MASTER_H);ctx.restore();
 noise.width=0;noise.height=0;
 // تظليل قراءة النص نفسه في drawBackground، بمقياس الأصل
 const shade=ctx.createLinearGradient(0,0,0,MASTER_H);
 shade.addColorStop(0,"rgba(0,0,0,.34)");shade.addColorStop(.3,"rgba(0,0,0,.05)");
 shade.addColorStop(.74,"rgba(0,0,0,.06)");shade.addColorStop(1,"rgba(0,0,0,.46)");
 ctx.fillStyle=shade;ctx.fillRect(0,0,MASTER_W,MASTER_H);
 return master;
}
export function masterBackground(bg){
 if(masterBgCache&&masterBgCache.id===bg.id)return masterBgCache.canvas;
 if(bg.photo&&!photoImages[bg.id])return null; // لم تُحمَّل بعد، لا نثبّت بديلًا فارغًا
 if(masterBgCache){masterBgCache.canvas.width=0;masterBgCache.canvas.height=0;masterBgCache=null;}
 let canvas;
 if(bg.photo){
  canvas=enhancedPhotoMaster(photoImages[bg.id]);
 }else{
  canvas=makeCanvas(MASTER_W,MASTER_H);
  const ctx=canvas.getContext("2d");
  ctx.scale(MASTER_W/720,MASTER_H/1280); // رسم متجهي حقيقي بمقياس 4K
  drawBackground(ctx,720,1280,bg);
 }
 masterBgCache={id:bg.id,canvas};
 return canvas;
}
export function drawMasterBackground(ctx,w,h,bg){
 const master=masterBackground(bg);
 if(!master){drawBackground(ctx,w,h,bg);return;}
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 if(w<1080){
  // تنزيل مرحلي 2160→1080→الهدف: أوضح من التنزيل المباشر ل320 و460
  if(!downscaleCache)downscaleCache=makeCanvas(1080,1920);
  const dctx=downscaleCache.getContext("2d");
  dctx.imageSmoothingEnabled=true;dctx.imageSmoothingQuality="high";
  dctx.drawImage(master,0,0,1080,1920);
  ctx.drawImage(downscaleCache,0,0,w,h);
 }else{
  ctx.drawImage(master,0,0,w,h);
 }
}

export function wrapLines(measure,text,maxWidth){
 const words=String(text).split(/\s+/).filter(Boolean),lines=[];let line="";
 for(const word of words){
  const trial=line?line+" "+word:word;
  if(line&&measure(trial)>maxWidth){lines.push(line);line=word;}else line=trial;
 }
 if(line)lines.push(line);
 return lines;
}
export function pickMimeType(isSupported){
 const candidates=["video/mp4;codecs=avc1.640028,mp4a.40.2","video/mp4","video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"];
 return candidates.find(c=>{try{return isSupported(c);}catch(e){return false;}})||"";
}
// نوع ملف نظيف بلا ترميز معقد: الهاتف يرفض مشاركة ملف نوعه video/mp4;codecs=...
export function normalizeMime(mime){return String(mime||"").includes("mp4")?"video/mp4":"video/webm";}
export function videoFileName(surah,from,to,mime,stamp=Date.now()){
 const ext=mime.includes("mp4")?"mp4":"webm";
 // اسم فريد كل إنشاء: الاسم نفسه كل مرة يجعل مكتبة الجوال وحالة واتساب
 // تعرضان النسخة القديمة المقصوصة بجانب الجديدة فتُلتقط القديمة
 return `mishkat-surah${surah}-ayah${from}-${to}-${stamp}.${ext}`;
}
// تطبيع بيانات مدة MP4: مسجّل متصفح الجوال يكتب مقياس زمن الفيلم 240000،
// وواتساب الحالة وأندرويد يقرآن المدة منه قراءة خاطئة فيظهر الفيديو الكامل
// 7 ثوانٍ فقط (فيديو محمد الزخرف 1-5 كامل 34.7 ثانية وظهر في الحالة 7).
// نعيد كتابة mvhd بمقياس 1000 ومدة بالمللي ثانية وtkhd لكل مسار بالمدة
// نفسها كما تفعل الملفات القياسية، دون لمس الصوت أو الصورة أو mdhd.
export function normalizeMp4Duration(bytes,durationSec){
 const out=new Uint8Array(bytes);const dv=new DataView(out.buffer,out.byteOffset,out.byteLength);
 const typeAt=i=>String.fromCharCode(out[i],out[i+1],out[i+2],out[i+3]);
 let mvhd=null;const tkhds=[];
 const walk=(start,end)=>{
  let i=start;
  while(i+8<=end){
   let size=dv.getUint32(i);const type=typeAt(i+4);
   if(size===1)size=Number(dv.getBigUint64(i+8));
   if(size<8||i+size>end)break;
   if(type==="mvhd")mvhd=i;
   else if(type==="tkhd")tkhds.push(i);
   else if(type==="moov"||type==="trak")walk(i+8,i+size);
   i+=size;
  }
 };
 walk(0,out.length);
 if(mvhd===null)return out;
 const ver=out[mvhd+8];
 let existing=0;
 if(ver===0){const ts=dv.getUint32(mvhd+20);if(ts)existing=dv.getUint32(mvhd+24)/ts;}
 else if(ver===1){const ts=dv.getUint32(mvhd+28);if(ts)existing=Number(dv.getBigUint64(mvhd+32))/ts;}
 const sec=existing>0?existing:(durationSec>0?durationSec:0);
 if(!sec)return out;
 const ms=Math.round(sec*1000);
 if(ver===0){dv.setUint32(mvhd+20,1000);dv.setUint32(mvhd+24,ms);}
 else if(ver===1){dv.setUint32(mvhd+28,1000);dv.setBigUint64(mvhd+32,BigInt(ms));}
 for(const t of tkhds){
  const v=out[t+8];
  if(v===0)dv.setUint32(t+28,ms);
  else if(v===1)dv.setBigUint64(t+36,BigInt(ms));
 }
 return out;
}
// معدل بت يتكيف مع طول الفيديو: الفيديو الطويل بمعدل ثابت يصير مئات الميغا
// فينهار عارض الجوال عند الاكتمال؛ الصورة ثابتة فمعدل أقل يبقى واضحًا
export function videoBitrate(width,totalSec){
 // معدل عالٍ يحفظ تفاصيل أصل 4K بعد التنزيل في كل جودة، والصورة ثابتة
 // فالترميز بين الإطارات يبقي الحجم الفعلي صغيرًا رغم سقف المعدل
 const base=Math.round(6500000*(width/720)**1.5);
 if(!totalSec||totalSec<=120)return base;
 const cap=Math.floor(72*1048576*8/totalSec)-128000; // سقف حجم نحو 72 ميغا
 return Math.max(450000,Math.min(base,cap));
}
// تيك توك يشترط 23-60 إطارًا/ثانية ويرفض الصورة الثابتة، فالتصدير 30 دائمًا
export function videoFps(totalSec){return 30;}
// تطبيع مدة MP4 بقراءة صندوق moov وحده وإعادة تركيب Blob من شرائح،
// بلا نسخ الفيديو كاملًا في الذاكرة (النسخ الكامل عند الاكتمال كان يقتل الجوال)
export async function normalizeMp4Blob(blob,durationSec,type){
 try{
  let at=0;
  while(at+8<=blob.size){
   const head=new Uint8Array(await blob.slice(at,Math.min(blob.size,at+16)).arrayBuffer());
   const dv=new DataView(head.buffer,head.byteOffset,head.byteLength);
   let size=dv.getUint32(0);const kind=String.fromCharCode(head[4],head[5],head[6],head[7]);
   if(size===1)size=Number(dv.getBigUint64(8));
   if(size===0)size=blob.size-at;
   if(size<8||at+size>blob.size)break;
   if(kind==="moov"){
    const moov=new Uint8Array(await blob.slice(at,at+size).arrayBuffer());
    const fixed=normalizeMp4Duration(moov,durationSec);
    return new Blob([blob.slice(0,at),fixed,blob.slice(at+size)],{type});
   }
   at+=size;
  }
 }catch(e){}
 return blob;
}
// إيقاف جميع الأصوات قبل التحويل: صوت المصحف الجاري يمر عبر مضبط الصوت
// نفسه فيدخل التسجيل صوتًا ثانيًا متداخلًا إن لم يوقف، وكذلك أي عنصر صوت
// أو فيديو في الصفحة وقراءة المتصفح الصوتية
export function stopAllSounds(doc=document,win=globalThis){
 try{stopRecitation();}catch(e){}
 try{for(const el of doc.querySelectorAll("audio,video")){try{el.pause();}catch(e){}}}catch(e){}
 try{win.speechSynthesis?.cancel();}catch(e){}
}
// تحويل بايتات الفيديو إلى Base64 على دفعات صغيرة لجسر تطبيق أندرويد الأصلي
export function bytesToBase64(bytes){
 let bin="";
 for(let i=0;i<bytes.length;i+=32768)bin+=String.fromCharCode(...bytes.subarray(i,i+32768));
 return btoa(bin);
}
// جسر الحفظ/المشاركة الأصلي داخل تطبيق مِشكاة المحدّث (عارض WebView وحده لا يحفظ blob ولا يشارك ملفًا)
export function nativeVideoBridge(win=globalThis){
 const b=win?.MishkatNative;
 return b&&typeof b.beginVideo==="function"&&typeof b.appendVideo==="function"&&typeof b.finishVideo==="function"?b:null;
}
// عارض أندرويد قديم بلا جسر: زر التنزيل blob وnavigator.share لا يعملان فيه أصلًا
export function isOldAndroidWebView(ua,bridge){
 return !bridge&&/Android/i.test(ua||"")&&/; wv\)/i.test(ua||"");
}
// مقاطع العرض من مدد الآيات المتتابعة (قرّاء ملف لكل آية)
// الآية المعروضة عند موضع ما: في فجوة الصمت بين آيتين تبقى الآية السابقة،
// لا الأخيرة (الرجوع للأخيرة كان يومض بالآية 56 ثم يعود لما قبلها خارج الترتيب)
export function segmentIndexAt(segments,pos){
 let idx=0;
 for(let i=0;i<segments.length;i++){if(pos>=segments[i].start)idx=i;else break;}
 return idx;
}
export function buildSegments(durations,from){
 let t=0;return durations.map((d,i)=>{const seg={ayah:from+i,start:t,end:t+d};t+=d;return seg;});
}
// إنهاء التسجيل بساعة الصوت نفسها لا بساعة الحائط: على جوال ضعيف تتأخر ساعة
// الصوت عن زمن الحائط، فالإنهاء بالحائط يقصّ الفيديو قبل اكتمال الآيات
// (حادثة محمد: بسملة وآية 1 من سورة محمد مدتها 10.5 ثانية حُفظت 6.9 فقط)
export function recordingComplete(audioNow,t0,totalSec,sourcesEnded){
 const elapsed=audioNow-t0;
 if(elapsed>=totalSec+2)return true; // احتياط إن ضاع حدث انتهاء المصدر
 return sourcesEnded&&elapsed>=totalSec+0.35;
}

const $=id=>document.getElementById(id);
let selectedBg=BACKGROUNDS[7];
let mushafCache=null,creating=null,lastBlob=null,lastFile=null,lastUrl=null;

async function loadMushaf(){
 if(mushafCache)return mushafCache;
 const res=await fetch("./data/editions/hafs.json?v=20261222-1850");
 if(!res.ok)throw new Error("text");
 mushafCache=await res.json();return mushafCache;
}
function ayahText(data,surah,ayah){
 const s=data.surahs[surah-1],idx=s.first_ayah+ayah-1;
 const start=data.ayah_starts[idx],end=data.ayah_starts[idx+1]??data.words.length;
 return data.words.slice(start,end).join(" ");
}
function surahName(data,surah){return data.surahs[surah-1]?.name_ar||String(surah);}
function currentReciter(){
 const id=$("surah-reciter-select")?.value||$("reciter-select")?.value;
 return RECITERS.find(r=>r.id===id)||RECITERS[0];
}
function selection(){
 const surah=Number($("video-surah")?.value)||38;
 const max=AYAH_COUNTS[surah-1];
 let from=Math.max(1,Math.min(max,Number($("video-from")?.value)||1));
 let to=Math.max(from,Math.min(max,Number($("video-to")?.value)||from));
 return {surah,from,to,max};
}
// ===== شكل الآيات على الفيديو: تصميم الخط وحجمه ولونه، الافتراضي كما كان تمامًا =====
export const TEXT_FONTS={
 amiri:{label:"أميري · كلاسيكي",family:'Amiri,"Noto Naskh Arabic",serif',weight:400,line:1.95,google:"Amiri:wght@400;700"},
 scheherazade:{label:"شهرزاد · مصحفي",family:'"Scheherazade New","Noto Naskh Arabic",serif',weight:400,line:2.05,google:"Scheherazade+New:wght@400;700"},
 naskh:{label:"نسخ · واضح",family:'"Noto Naskh Arabic",Amiri,serif',weight:500,line:1.9,google:"Noto+Naskh+Arabic:wght@400;500;700"},
 ruqaa:{label:"رقعة · مزخرف",family:'"Aref Ruqaa",Amiri,serif',weight:400,line:2.0,google:"Aref+Ruqaa:wght@400;700"},
 lateef:{label:"لطيف · انسيابي",family:'Lateef,Amiri,serif',weight:400,line:1.85,google:"Lateef:wght@400;700"},
};
export const TEXT_COLORS=[["#ffffff","أبيض"],["#f3dfae","ذهبي"],["#fff6da","كريمي"],["#bfe3ff","سماوي"],["#ffd7e8","وردي"],["#d9f2e4","نعناعي"]];
export const DEFAULT_TEXT_STYLE={font:"amiri",size:100,color:"#ffffff"};
export function normalizeTextStyle(v){
 const font=TEXT_FONTS[v?.font]?v.font:"amiri";
 const size=Math.max(70,Math.min(500,Math.round(Number(v?.size)||100)));
 const color=/^#[0-9a-fA-F]{6}$/.test(v?.color||"")?v.color.toLowerCase():"#ffffff";
 return {font,size,color};
}
let textStyle={...DEFAULT_TEXT_STYLE};
try{textStyle=normalizeTextStyle(JSON.parse(localStorage.getItem("mishkat-video-text-style")||"null"));}catch(e){}
let textFontsLoaded=false;
function loadTextFonts(){
 if(textFontsLoaded||typeof document==="undefined")return;textFontsLoaded=true;
 const fams=Object.values(TEXT_FONTS).map(f=>f.google).join("&family=");
 const link=document.createElement("link");link.rel="stylesheet";
 link.href="https://fonts.googleapis.com/css2?family="+fams+"&display=swap";
 link.addEventListener("load",()=>drawPreview());
 document.head.appendChild(link);
}
async function ensureTextFont(){
 loadTextFonts();
 const f=TEXT_FONTS[textStyle.font];
 try{await document.fonts.load(f.weight+" 58px "+f.family.split(",")[0]);}catch(e){}
}
export function drawFrame(ctx,{bg,surahLabel,ayah,ayahLabel,reciterName,progress,width=VIDEO_W,height=VIDEO_H,textStyle:styleOpt,textProgress=0}){
 const W=width,H=height,k=W/720;
 drawMasterBackground(ctx,W,H,bg); // أصل 4K دائمًا مهما كانت جودة التصدير
 ctx.textAlign="center";ctx.direction="rtl";
 // اسم السورة أعلى
 ctx.fillStyle="#f3dfae";ctx.font="700 "+Math.round(44*k)+"px 'IBM Plex Sans Arabic',sans-serif";
 ctx.shadowColor="rgba(0,0,0,.65)";ctx.shadowBlur=14*k;
 ctx.fillText(surahLabel,W/2,104*k);
 ctx.strokeStyle="rgba(243,223,174,.75)";ctx.lineWidth=2*k;
 ctx.beginPath();ctx.moveTo(W/2-130*k,132*k);ctx.lineTo(W/2+130*k,132*k);ctx.stroke();
 // الآية وسطًا بالخط والحجم واللون المختارة، وتتكيف مع طولها حتى لا تخرج عن الإطار
 const ts=normalizeTextStyle(styleOpt||textStyle),tf=TEXT_FONTS[ts.font];
 let size=54*k*ts.size/100,lines=[],page=0,pages=1;
 if(ts.size<=140){
  // السلوك القائم كما هو تمامًا حتى 140٪: يتكيف الحجم مع طول الآية
  while(size>24*k){
   ctx.font=`${tf.weight} ${size}px ${tf.family}`;
   // هامش أمان: قياس العرض قد يقلّ عن العرض المرسوم فعليًا مع علامات المصحف
   lines=wrapLines(t=>ctx.measureText(t).width*1.22,ayah,W-120*k);
   if(lines.length*size*tf.line<=660*k)break;
   size-=3*k;
  }
 }else{
  // فوق 140٪ حتى 500٪: الحجم كما اختاره المستخدم، والنص كامل لا يُقص أبدًا؛
  // إن فاض عن الإطار قُسّم صفحات تتبدل أثناء تلاوة الآية نفسها.
  // لا يُصغَّر إلا إن كانت كلمة واحدة أعرض من الإطار فتخرج عنه.
  const words=String(ayah).split(/\s+/).filter(Boolean);
  while(size>24*k){
   ctx.font=`${tf.weight} ${size}px ${tf.family}`;
   if(words.every(w=>ctx.measureText(w).width*1.22<=W-120*k))break;
   size-=3*k;
  }
  ctx.font=`${tf.weight} ${size}px ${tf.family}`;
  lines=wrapLines(t=>ctx.measureText(t).width*1.22,ayah,W-120*k);
  const perPage=Math.max(1,Math.floor(860*k/(size*tf.line)));
  pages=Math.max(1,Math.ceil(lines.length/perPage));
  page=Math.min(pages-1,Math.max(0,Math.floor((Number(textProgress)||0)*pages)));
  lines=lines.slice(page*perPage,(page+1)*perPage);
 }
 const lh=size*tf.line,startY=H/2-((lines.length-1)*lh)/2;
 ctx.fillStyle=ts.color;ctx.shadowBlur=18*k;
 lines.forEach((line,i)=>ctx.fillText(line,W/2,startY+i*lh));
 if(pages>1){
  ctx.shadowBlur=10*k;ctx.fillStyle="rgba(243,223,174,.92)";
  ctx.font="700 "+Math.round(27*k)+"px 'IBM Plex Sans Arabic',sans-serif";
  ctx.fillText("صفحة "+(page+1)+" من "+pages,W/2,H-228*k);
 }
 // رقم الآية والقارئ أسفل
 ctx.shadowBlur=10*k;ctx.fillStyle="#f3dfae";ctx.font="700 "+Math.round(34*k)+"px 'IBM Plex Sans Arabic',sans-serif";
 ctx.fillText(ayahLabel,W/2,H-168*k);
 ctx.fillStyle="#ffffff";ctx.font="600 "+Math.round(32*k)+"px 'IBM Plex Sans Arabic',sans-serif";
 ctx.fillText("بصوت "+reciterName,W/2,H-112*k);
 ctx.fillStyle="rgba(255,255,255,.82)";ctx.font="600 "+Math.round(25*k)+"px 'IBM Plex Sans Arabic',sans-serif";
 ctx.fillText("مِشكاة · المكتبة القرآنية",W/2,H-58*k);
 ctx.shadowBlur=0;
 // شريط تقدم
 ctx.fillStyle="rgba(255,255,255,.28)";ctx.fillRect(0,H-10*k,W,10*k);
 ctx.fillStyle="#e4c77f";ctx.fillRect(0,H-10*k,W*Math.min(1,Math.max(0,progress||0)),10*k);
 return {page,pages};
}
async function drawPreview(){
 const canvas=$("video-preview");if(!canvas)return;
 const {surah,from}=selection();const rec=currentReciter();
 let text="﴿ آيَةٌ مِن كِتَابِ ٱللَّهِ ﴾",label="سورة "+surah,ayahLabel="الآية "+from;
 try{const data=await loadMushaf();text=ayahText(data,surah,from);label="سورة "+surahName(data,surah);}catch(e){}
 try{await ensurePhoto(selectedBg);}catch(e){}
 try{await ensureTextFont();await document.fonts.load("700 44px 'IBM Plex Sans Arabic'");}catch(e){}
 drawFrame(canvas.getContext("2d"),{bg:selectedBg,surahLabel:label,ayah:text,ayahLabel,reciterName:rec.name,progress:0,width:canvas.width,height:canvas.height});
 const info=$("video-reciter-info");
 if(info)info.textContent=`القارئ الحالي: ${rec.name} · الخلفية: ${selectedBg.name} (${selectedBg.catLabel}) · تُطبَّق تعديلات مضبط الصوت ومغيّر الصوت المفعلة الآن.`;
}
function status(t){const el=$("video-status");if(el)el.textContent=t;}
// نطاق بايتات مقطع الآيات فقط من ملف السورة: لا تحميل للسورة كاملة على الجوال
export function sliceRange(totalBytes,totalDur,startSec,endSec){
 if(!totalBytes||!totalDur)return null;
 const bps=totalBytes/totalDur;
 const b0=Math.max(0,Math.floor(startSec*bps));
 const b1=Math.min(totalBytes-1,Math.ceil(endSec*bps));
 if(b1-b0+1>=totalBytes*0.85)return null; // المقطع أغلب السورة، الكامل أوفر
 return {b0,b1,bytes:b1-b0+1,bps};
}
async function fetchWithProgress(url,options,onProgress,label){
 const ctrl=new AbortController();
 let stall=setTimeout(()=>ctrl.abort(),45000);
 const res=await fetch(url,{...options,signal:ctrl.signal});
 if(!res.ok)throw new Error("audio fetch "+res.status);
 const total=Number(res.headers.get("content-length"))||0;
 if(!res.body||!res.body.getReader){clearTimeout(stall);return {res,buf:await res.arrayBuffer()};}
 const reader=res.body.getReader(),chunks=[];let got=0;
 for(;;){
  const {done,value}=await reader.read();
  if(done)break;
  chunks.push(value);got+=value.length;
  clearTimeout(stall);stall=setTimeout(()=>ctrl.abort(),45000);
  if(total&&onProgress)onProgress(`${label} ${Math.min(100,Math.round(got/total*100))}٪ (${(got/1048576).toFixed(1)} من ${(total/1048576).toFixed(1)} ميغا)…`);
 }
 clearTimeout(stall);
 const buf=new Uint8Array(got);let at=0;
 for(const c of chunks){buf.set(c,at);at+=c.length;}
 return {res,buf:buf.buffer};
}
export async function prepareAudio(rec,surah,from,to,onProgress){
 const ctx=audioFx.context;
 if(rec.folder){
  // تحميل متوازٍ محدود بأربع آيات حتى لا يختنق اتصال الجوال
  const count=to-from+1,buffers=new Array(count);let next=0,doneCount=0;
  onProgress(`جارٍ تحميل صوت الآيات ${from} إلى ${to}…`);
  await Promise.all(Array.from({length:Math.min(4,count)},async()=>{
   while(next<count){
    const i=next++,a=from+i;
    const res=await fetch(ayahAudioUrl(rec.folder,surah,a));
    if(!res.ok)throw new Error("audio "+a);
    buffers[i]=await ctx.decodeAudioData(await res.arrayBuffer());
    onProgress(`جارٍ تحميل صوت الآيات… ${++doneCount} من ${count}`);
   }
  }));
  const segments=buildSegments(buffers.map(b=>b.duration),from);
  return {buffers,segments,total:segments[segments.length-1].end,offset:0};
 }
 if(rec.surahs&&!rec.surahs.split(",").includes(String(surah)))
  throw new Error(`سورة ${surah} غير متاحة بصوت ${rec.name} في المصدر، جرّب قارئًا آخر.`);
 onProgress("جارٍ جلب توقيت الآيات…");
 let rows=await fetchAyahTiming(rec,surah);
 // يونس اسويلص (ورش) وعكاشة كميني (البزي) في البقرة: عدّهما 285 آية،
 // فـ«الم» و«ذلك الكتاب» آية واحدة في توقيت المصدر، فكان مقطع الآيات
 // 2-5 يبدأ من «الذين يؤمنون» متأخرًا آية (بلاغ محمد). نفصل الآية
 // المدمجة عند بداية «ذلك» المقيسة سماعًا/تفريغًا، ونزيح الباقي آية.
 // يونس صارت محاذاته في fetchAyahTiming نفسها؛ يبقى عكاشة هنا
 const baqarahSplit={"okasha":12200}[rec.id];
 if(surah===2&&baqarahSplit&&rows[0]?.ayah===1){
  const t1=rows[0];
  rows=[{ayah:1,start_time:t1.start_time,end_time:baqarahSplit},
        {ayah:2,start_time:baqarahSplit,end_time:t1.end_time},
        ...rows.slice(1).map(r=>({...r,ayah:r.ayah+1}))];
 }
 const first=rows.find(x=>x.ayah===from),last=rows.find(x=>x.ayah===to),surahLast=rows[rows.length-1];
 if(!first||!last)throw new Error("timing ayah");
 // بلا بسملة في الفيديو بأمر محمد حتى لا تخربط المقطع: يبدأ من الآية نفسها
 const offset=first.start_time/1000;
 const segments=[];
 for(let a=from;a<=to;a++){
  const row=rows.find(x=>x.ayah===a);if(!row)continue;
  segments.push({ayah:a,start:row.start_time/1000-offset,end:row.end_time/1000-offset});
 }
 // في المجود قد تتداخل مواضع آية مكررة مع التي بعدها، فتُعرض كل آية حتى بداية التالية
 for(let i=0;i<segments.length-1;i++)segments[i].end=Math.min(segments[i].end,segments[i+1].start);
 const total=last.end_time/1000-offset;
 const url=rec.server+String(surah).padStart(3,"0")+".mp3";
 // النطاق الطويل يُبثّ بعنصر صوت بدل فكّ ترميزه كاملًا في الذاكرة:
 // عشر دقائق مفكوكة ستيريو تتجاوز 200 ميغا فتنهار الصفحة على جوال ضعيف.
 // وحتى 164 ثانية (الإسراء 1-3 بالمنشاوي المجود) خرج الفيديو على جوال
 // محمد بلا مسار صوت أصلًا، بينما مسار البث نفسه عمل بصوت كامل في مقطع
 // أطول؛ فالبث من 60 ثانية، وفكّ الترميز للمقاطع القصيرة فقط.
 if(total>60){onProgress("جارٍ بدء التحويل بالبث المباشر حتى لا تثقل الذاكرة…");
  return {buffers:[],segments,total,offset,streamUrl:url};}
 // الأسرع على الجوال: تحميل مقطع الآيات المطلوبة فقط بطلب نطاق، لا السورة كاملة
 try{
  const probe=await fetch(url,{headers:{Range:"bytes=0-0"}});
  const totalBytes=Number((probe.headers.get("content-range")||"").split("/")[1])||0;
  try{await probe.arrayBuffer();}catch(e){}
  const sliceStart=Math.max(0,offset-1.5),sliceEnd=last.end_time/1000+1;
  const range=probe.status===206?sliceRange(totalBytes,surahLast.end_time/1000,sliceStart,sliceEnd):null;
  if(range){
   const label=`جارٍ تحميل مقطع الآيات فقط (${(range.bytes/1048576).toFixed(1)} ميغا بدل ${(totalBytes/1048576).toFixed(1)} ميغا للسورة كاملة)…`;
   onProgress(label);
   const {res,buf}=await fetchWithProgress(url,{headers:{Range:`bytes=${range.b0}-${range.b1}`}},onProgress,label);
   if(res.status===206){
    const buffer=await ctx.decodeAudioData(buf);
    const expected=sliceEnd-sliceStart;
    if(Math.abs(buffer.duration-expected)/expected<0.04){
     const scale=buffer.duration/expected;
     onProgress("تم تحميل المقطع، جارٍ بدء التحويل…");
     return {buffers:[buffer],segments,total,offset:(offset-sliceStart)*scale};
    }
   }
  }
 }catch(e){if(e.name==="AbortError")throw new Error("توقف تحميل الصوت لضعف الاتصال، تحقق من الشبكة وجرّب مرة أخرى.");}
 // رجوع آمن: تحميل السورة كاملة كما كانت الطريقة السابقة التي تعمل
 onProgress("جارٍ تحميل صوت السورة من المصدر…");
 const {buf}=await fetchWithProgress(url,{},onProgress,"جارٍ تحميل صوت السورة…");
 const buffer=await ctx.decodeAudioData(buf);
 return {buffers:[buffer],segments,total,offset};
}
// مدة ملف الفيديو الناتج من بياناته الوصفية، بصفر إن تعذر القياس
function measureBlobDuration(url){
 return new Promise(resolve=>{
  const v=document.createElement("video");let done=false;
  const finish=d=>{if(done)return;done=true;v.removeAttribute("src");resolve(d);};
  const timer=setTimeout(()=>finish(0),4000);
  v.preload="metadata";v.muted=true;
  v.onloadedmetadata=()=>{
   if(isFinite(v.duration)&&v.duration>0){clearTimeout(timer);finish(v.duration);return;}
   v.ondurationchange=()=>{if(isFinite(v.duration)&&v.duration>0){clearTimeout(timer);finish(v.duration);}};
   try{v.currentTime=1e7;}catch(e){clearTimeout(timer);finish(0);}
  };
  v.onerror=()=>{clearTimeout(timer);finish(0);};
  v.src=url;
 });
}
async function createVideo(){
 if(creating)return;
 const {surah,from,to}=selection();
 if(to-from+1>50){status("اختر 50 آية كحد أقصى للفيديو القصير حتى يبقى خفيفًا وسريع الإنشاء.");return;}
 const rec=effectiveReciter(currentReciter(),surah);
 const createBtn=$("video-create"),cancelBtn=$("video-cancel");
 creating={cancelled:false,sources:[]};
 // تحرير نتيجة سابقة قبل بدء جديد حتى لا تتراكم ذاكرة فيديوهين
 if(lastUrl)URL.revokeObjectURL(lastUrl);
 lastBlob=null;lastFile=null;lastUrl=null;
 const oldPlayer=$("video-result-player");if(oldPlayer){oldPlayer.removeAttribute("src");try{oldPlayer.load();}catch(e){}}
 globalThis.__mishkatVideoCreating=true;
 stopAllSounds();
 createBtn.disabled=true;cancelBtn.hidden=false;
 const libEl=$("video-library");if(libEl)libEl.style.display="none";
 $("video-result").hidden=true;
 try{
  if(typeof MediaRecorder==="undefined"||!HTMLCanvasElement.prototype.captureStream)
   throw new Error("متصفحك لا يدعم إنشاء الفيديو داخل الصفحة، جرّب متصفحًا حديثًا.");
  audioFx.ensure();
  for(let i=0;i<40&&audioFx.settings.pitch!==0&&!audioFx.pitchReady;i++)await new Promise(r=>setTimeout(r,50));
  const data=await loadMushaf();
  const label="سورة "+surahName(data,surah);
  status("جارٍ تجهيز الصوت…");
  const prep=await prepareAudio(rec,surah,from,to,status);
  if(creating.cancelled)throw new Error("cancelled");
  const speed=audioFx.settings.speed||1;
  const totalSec=prep.total/speed;
  if(totalSec>600)throw new Error("النطاق طويل جدًا لفيديو قصير (أكثر من 10 دقائق)، قلّص الآيات.");
  try{await ensureTextFont();await document.fonts.load("700 44px 'IBM Plex Sans Arabic'");}catch(e){}
  const quality=Number($("video-quality")?.value)||720;const dims=videoDimensions(quality);
  const canvas=document.createElement("canvas");canvas.width=dims.width;canvas.height=dims.height;
  const ctx2d=canvas.getContext("2d");
  const stream=canvas.captureStream(videoFps(totalSec));
  const audioStream=audioFx.recordStream();
  // لا فيديو صامت أبدًا: إن غاب مسار الصوت توقف برسالة واضحة بدل إنشاء صامت
  if(!audioStream||!audioStream.getAudioTracks().length)
   throw new Error("تعذر تجهيز مسار الصوت للفيديو، حدّث الصفحة وجرّب مرة أخرى.");
  for(const track of audioStream.getAudioTracks())stream.addTrack(track);
  const mime=pickMimeType(c=>MediaRecorder.isTypeSupported(c));
  const recorder=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:videoBitrate(dims.width,totalSec),audioBitsPerSecond:192000});
  const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  const stopped=new Promise(r=>recorder.onstop=r);
  // تشغيل الصوت عبر مضبط الصوت نفسه فيُسجَّل بالتعديلات المفعلة
  const gain=audioFx.context.createGain();audioFx.connectSource(gain);
  try{await ensurePhoto(selectedBg);}catch(e){throw new Error('تعذر تحميل صورة الخلفية، جرّب صورة أخرى.');}
  // إطار واحد فقط يُعاد رسمه عند تبدل الآية: تخزين إطار لكل آية كان
  // يستهلك مئات الميغا في النطاقات الطويلة (56 آية × 720×1280) فينهار التطبيق
  const frameCanvas=document.createElement("canvas");frameCanvas.width=dims.width;frameCanvas.height=dims.height;
  let frameSeg=null,framePage=0,framePages=1;
  const drawSegFrame=(seg,frac=0)=>{
   const wantPage=framePages>1?Math.min(framePages-1,Math.floor(frac*framePages)):0;
   if(seg===frameSeg&&wantPage===framePage)return false;
   const isBasmala=seg.ayah===0;
   const info=drawFrame(frameCanvas.getContext("2d"),{bg:selectedBg,surahLabel:label,
    ayah:isBasmala?"بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ":ayahText(data,surah,seg.ayah),
    ayahLabel:isBasmala?"البسملة":"الآية "+seg.ayah,
    reciterName:rec.name,progress:0,width:dims.width,height:dims.height,textProgress:frac});
   frameSeg=seg;framePage=info.page;framePages=info.pages;
   return true;
  };
  audioFx.setRecordingMute(true); // لا صوت في الخلفية أثناء الإنشاء
  // إبقاء الشاشة مستيقظة حتى لا يتوقف الصوت أو الرسم أثناء الإنشاء
  let wakeLock=null;
  try{wakeLock=await navigator.wakeLock?.request("screen");}catch(e){}
  const t0=audioFx.context.currentTime+0.1;
  let endedCount=0,streamEl=null,streamEnded=false;
  const trackEnded=src=>{src.onended=()=>{endedCount++;};};
  if(prep.streamUrl){
   streamEl=document.createElement("audio");
   streamEl.crossOrigin="anonymous";streamEl.preload="auto";streamEl.src=prep.streamUrl;
   streamEl.playbackRate=speed;streamEl.preservesPitch=true;
   audioFx.route(streamEl);
   creating.sources.push({stop(){try{streamEl.pause();streamEl.removeAttribute("src");streamEl.load();}catch(e){}}});
   streamEl.addEventListener("ended",()=>{streamEnded=true;});
   // إن توقف البث لضعف الشبكة يوقف التسجيل معه فلا صمت داخل الفيديو
   streamEl.addEventListener("waiting",()=>{try{if(recorder.state==="recording")recorder.pause();}catch(e){}});
   streamEl.addEventListener("playing",()=>{try{if(recorder.state==="paused")recorder.resume();}catch(e){}});
   await new Promise((resolve,reject)=>{
    const to=setTimeout(()=>reject(new Error("تأخر بدء بث الصوت، تحقق من الشبكة وجرّب مرة أخرى.")),45000);
    streamEl.addEventListener("canplay",()=>{clearTimeout(to);resolve();},{once:true});
    streamEl.addEventListener("error",()=>{clearTimeout(to);reject(new Error("تعذر بث صوت القارئ، تحقق من الشبكة وجرّب قارئًا آخر."));},{once:true});
    streamEl.load();
   });
   if(creating.cancelled)throw new Error("cancelled");
   try{streamEl.currentTime=prep.offset;}catch(e){}
  }else if(rec.folder){
   prep.buffers.forEach((buf,i)=>{
    const src=audioFx.context.createBufferSource();src.buffer=buf;src.playbackRate.value=speed;
    src.connect(gain);trackEnded(src);src.start(t0+prep.segments[i].start/speed);creating.sources.push(src);
   });
  }else{
   const src=audioFx.context.createBufferSource();src.buffer=prep.buffers[0];src.playbackRate.value=speed;
   src.connect(gain);trackEnded(src);src.start(t0,prep.offset,prep.total);creating.sources.push(src);
  }
  recorder.start(1000);
  if(streamEl)await streamEl.play().catch(()=>{throw new Error("تعذر تشغيل بث صوت القارئ، جرّب مرة أخرى.");});
  // التقدم والإنهاء بساعة الصوت نفسها: إن تأخرت عن زمن الحائط على جوال ضعيف
  // يمتد التسجيل حتى تكتمل الآيات كلها، ولا يُقصّ عند 6 ثوانٍ أو غيرها
  let streamIncomplete=false;
  await new Promise(resolve=>{
   let done=false,lastPct=-1,lastAyah=null,lastSegIndex=-1;
   const finish=()=>{if(done)return;done=true;clearInterval(timer);resolve();};
   const draw=()=>{
    if(done)return;
    if(creating.cancelled){finish();return;}
    if(audioFx.context.state==="suspended")audioFx.context.resume().catch(()=>{});
    const elapsed=audioFx.context.currentTime-t0;
    // موضع العرض من عنصر البث نفسه إن وجد، فلا يتقدم عن الصوت عند توقف الشبكة
    const pos=streamEl?Math.max(0,Math.min(prep.total,streamEl.currentTime-prep.offset))
                      :Math.max(0,Math.min(prep.total,elapsed*speed));
    let segIndex=segmentIndexAt(prep.segments,pos);
    if(segIndex<lastSegIndex)segIndex=lastSegIndex; // لا ترجع آية للخلف أبدًا
    lastSegIndex=segIndex;
    const seg=prep.segments[segIndex];
    const isBasmala=seg.ayah===0;
    const pct=Math.min(100,Math.round(pos/prep.total*100));
    // كل نبضة إطار جديد فعليًا: captureStream(30) وحده لا يكفي، فالمُرمّز
    // يحذف الإطارات شبه المتطابقة فيخرج المقطع بنحو 5 إطارات/ثانية رغم
    // طلب 30. بوابة «>=33ms» مع مؤقّت 33ms كانت تخطّي نصف النبضات بجتر
    // المؤقّت، ونسخ الإطار كاملًا 30 مرة/ثانية يثقل الجوال الضعيف فيتأخر
    // المؤقّت نفسه. لذا: الإطار الكامل عند تبدل الآية/الصفحة فقط، وكل نبضة
    // تحدّث شريط التقدم وحده مع نقطة ذهبية تنساب عليه فتتغير بكسلات كل
    // إطار مهما طال المقطع وبطؤ نمو الشريط.
    {
     const changed=drawSegFrame(seg,seg.end>seg.start?Math.min(1,Math.max(0,(pos-seg.start)/(seg.end-seg.start))):0);
     const kk=dims.width/720;
     const stripH=Math.ceil(28*kk);
     if(changed)ctx2d.drawImage(frameCanvas,0,0);
     else ctx2d.drawImage(frameCanvas,0,dims.height-stripH,dims.width,stripH,0,dims.height-stripH,dims.width,stripH);
     ctx2d.fillStyle="#e4c77f";ctx2d.fillRect(0,dims.height-10*kk,dims.width*Math.min(1,pos/prep.total),10*kk);
     const dotX=14*kk+((Math.max(0,elapsed)*dims.width/4)%Math.max(1,dims.width-28*kk));
     ctx2d.beginPath();ctx2d.arc(dotX,dims.height-14*kk,7*kk,0,Math.PI*2);ctx2d.fill();
    }
    if(pct!==lastPct||seg.ayah!==lastAyah){
     lastPct=pct;lastAyah=seg.ayah;
     status(`جارٍ إنشاء الفيديو بصمت… ${pct}٪ · الآية ${isBasmala?"البسملة":seg.ayah} · الصوت يُسجَّل داخل الفيديو ولا يعمل في الخلفية · أبقِ الصفحة مفتوحة حتى ينتهي.`);
     const bar=$("video-progress");if(bar)bar.value=pct;
    }
    const streamDone=streamEl&&(streamEnded||streamEl.currentTime>=prep.offset+prep.total-0.05);
    if(streamDone){finish();return;}
    if(!streamEl&&recordingComplete(audioFx.context.currentTime,t0,totalSec,endedCount>=creating.sources.length)){finish();return;}
    // احتياط أخير إن علق البث طويلًا: لا تعليق أبدي
    if(elapsed>totalSec+180){streamIncomplete=pos<prep.total*0.98;finish();return;}
   };
   const timer=setInterval(draw,33);
   draw();
  });
  try{await wakeLock?.release();}catch(e){}
  for(const src of creating.sources)try{src.stop();}catch(e){}
  try{gain.disconnect();}catch(e){}
  if(recorder.state!=="inactive")recorder.stop();
  await stopped;
  if(creating.cancelled){status("أُلغي إنشاء الفيديو.");return;}
  const type=normalizeMime(mime||recorder.mimeType||"video/webm");
  let blob=new Blob(chunks,{type});
  chunks.length=0;prep.buffers.length=0;
  frameCanvas.width=0;frameCanvas.height=0;canvas.width=0;canvas.height=0;
  for(const track of stream.getTracks())try{track.stop();}catch(e){}
  if(type.includes("mp4"))blob=await normalizeMp4Blob(blob,totalSec+0.45,type);
  lastBlob=blob;
  lastFile=new File([lastBlob],videoFileName(surah,from,to,type),{type});
  if(lastUrl)URL.revokeObjectURL(lastUrl);
  lastUrl=URL.createObjectURL(lastBlob);
  const video=$("video-result-player");video.preload="none";video.src=lastUrl;
  $("video-result").hidden=false;
  const shareBtn=$("video-share");
  shareBtn.hidden=false;
  // قياس مدة الملف الناتج فعليًا قبل إعلان النجاح، حتى لا يُحفظ مقصوص بصمت
  // قياس المدة بمشغّل إضافي يثقل الذاكرة في الفيديو الطويل، فلا يُقاس إلا القصير
  const measured=totalSec<=240&&lastBlob.size<=48*1048576?await measureBlobDuration(lastUrl):0;
  const durText=measured?` · مدته ${measured.toFixed(1)} ثانية`:"";
  const shortWarn=streamIncomplete?" تنبيه: توقف بث الصوت قبل اكتمال الآيات، فالفيديو أقصر من النطاق المختار. أعد الإنشاء باتصال أقوى أو نطاق أقصر.":measured&&measured<totalSec*0.85?" تنبيه: المدة أقصر من الآيات المختارة، أعد الإنشاء وأبقِ الصفحة مفتوحة.":"";
  status(`تم إنشاء الفيديو بجودة ${quality} (${dims.width}×${dims.height}): ${label} من الآية ${from} إلى ${to} بصوت ${rec.name} · الحجم ${(lastBlob.size/1048576).toFixed(1)} ميغا · الصيغة ${type.includes("mp4")?"MP4":"WebM"}${durText}. احفظه في هاتفك أو شاركه.${shortWarn}`);
  // نشر تلقائي منفصل بعد نجاح الإنشاء فقط، بلا await ولا مساس بعملية التحويل
  if(!streamIncomplete&&!(measured&&measured<totalSec*0.85)){
   try{document.dispatchEvent(new CustomEvent("mishkat-video-created",{detail:{blob:lastBlob,surah_no:surah,surah:label.replace(/^سورة\s+/,""),from,to,reciter:String(rec.name||"").replace(/^\d+\.\s*/,""),duration:measured||totalSec}}));}catch(e){}
  }
 }catch(e){
  if(e.message==="cancelled")status("أُلغي إنشاء الفيديو.");
  else status(/[\u0600-\u06FF]/.test(e.message)?e.message:"تعذر إنشاء الفيديو، تحقق من الاتصال وجرّب نطاق آيات أقصر أو قارئًا آخر. ("+(e.name||"")+": "+e.message+")");
 }finally{
  audioFx.setRecordingMute(false);
  globalThis.__mishkatVideoCreating=false;
  creating=null;createBtn.disabled=false;cancelBtn.hidden=true;
  const libEl2=$("video-library");if(libEl2)libEl2.style.display="";
  const bar=$("video-progress");if(bar)bar.value=0;
 }
}
function mount(){
 if(typeof document==="undefined"||$("ayah-video-tool"))return;
 const anchor=$("audio-fx-panel");
 if(!anchor){setTimeout(mount,400);return;}
 const style=document.createElement("style");
 style.textContent=`
.ayah-video{margin-top:14px;border:1px solid #5a4b32;border-radius:14px;background:linear-gradient(150deg,#20271f,#171b16 62%);padding:14px 16px;color:#e8dfcc}
.ayah-video>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.ayah-video>summary::-webkit-details-marker{display:none}
.ayah-video>summary b{color:#e4c77f;font-size:15px}
.ayah-video>summary small{color:#aaa28f;font-size:11px}
.ayah-video>summary .fx-chevron{margin-inline-start:auto;color:#e4c77f;transition:transform .2s}
.ayah-video[open]>summary .fx-chevron{transform:rotate(180deg)}
.video-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:14px}
.video-grid label{display:grid;gap:6px;font-size:12px;font-weight:700;color:#c6a86d}
.video-grid label:first-child{grid-column:span 2}
.video-grid input,.video-grid select{width:100%;min-width:0;border:1px solid #4a4739;border-radius:11px;padding:11px 13px;background:#141712;color:#f0e9db;font:600 14px "IBM Plex Sans Arabic",sans-serif;outline:none;color-scheme:dark}
.video-cats{display:flex;gap:7px;flex-wrap:wrap;margin-top:14px}
.video-cat{border:1px solid #6f5d3c;border-radius:999px;padding:7px 16px;background:transparent;color:#d6c49b;font:700 12px "IBM Plex Sans Arabic",sans-serif;cursor:pointer;min-height:38px}
.video-cat.active{background:#a98b54;color:#171811;border-color:#a98b54}
.video-library{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:9px;max-height:330px;overflow:auto;margin-top:12px;padding:4px}
.video-thumb{border:2px solid transparent;border-radius:11px;padding:0;background:none;cursor:pointer;overflow:hidden;line-height:0}
.video-thumb canvas{width:100%;height:auto;display:block}
.video-thumb.active{border-color:#e4c77f;box-shadow:0 0 0 2px #a98b5455}
.video-main{display:grid;grid-template-columns:210px 1fr;gap:16px;margin-top:14px;align-items:start}
#video-preview{width:210px;height:auto;border-radius:14px;border:1px solid #5a4b32;display:block}
.video-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.video-actions .button,.video-actions .tool-button{min-height:46px;border-radius:11px;padding:11px 18px;text-decoration:none;display:inline-flex;align-items:center}
#video-progress{width:100%;height:12px;accent-color:#b99a5e;margin-top:12px}
#video-status{margin-top:10px;padding:10px 13px;border:1px solid #3d3a2d;border-radius:10px;background:#191d17;color:#cbbd9c;font-size:12px;line-height:1.8}
#video-result{margin-top:14px}
#video-result-player{width:min(300px,100%);border-radius:14px;border:1px solid #5a4b32;display:block}
.video-textstyle{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:14px;padding:12px;border:1px solid #4a4739;border-radius:12px;background:rgba(20,23,18,.55)}
.video-textstyle>strong{grid-column:1/-1;color:#e4c77f;font-size:13px}
.video-textstyle label{display:grid;gap:6px;font-size:12px;font-weight:700;color:#c6a86d}
.video-textstyle select,.video-textstyle input[type=color]{width:100%;min-width:0;border:1px solid #4a4739;border-radius:11px;padding:10px 12px;background:#141712;color:#f0e9db;font:600 14px "IBM Plex Sans Arabic",sans-serif;outline:none;color-scheme:dark}
.video-textstyle input[type=color]{height:44px;padding:4px;cursor:pointer}
.video-textstyle input[type=range]{width:100%;accent-color:#b99a5e;min-height:44px}
.video-swatches{display:flex;gap:7px;flex-wrap:wrap;align-items:center}
.video-swatch{width:34px;height:34px;border-radius:50%;border:2px solid #6f5d3c;cursor:pointer;padding:0}
.video-swatch.active{border-color:#e4c77f;box-shadow:0 0 0 2px #a98b5455}
@media(max-width:760px){.video-textstyle{grid-template-columns:1fr}.video-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.video-main{grid-template-columns:150px 1fr}#video-preview{width:150px}}
@media(max-width:520px){.video-main{grid-template-columns:1fr}#video-preview{width:min(240px,80%);margin:auto}}`;
 document.head.appendChild(style);
 const tool=document.createElement("details");
 tool.id="ayah-video-tool";tool.className="ayah-video";
 tool.innerHTML=`<summary><b>أداة تحويل الآيات لفيديو</b><small>مكتبة 600 صورة · فيديو قصير بصوت القارئ المختار وتعديلاتك الصوتية، تحفظه في هاتفك وتشاركه</small><span class="fx-chevron" aria-hidden="true">▾</span></summary>
 <div class="video-grid">
  <label>السورة <select id="video-surah"></select></label>
  <label>من آية <input id="video-from" type="number" min="1" value="1"></label>
  <label>إلى آية <input id="video-to" type="number" min="1" value="10"></label>
  <label>جودة التصدير <select id="video-quality">
   <option value="320">320 · خفيفة · صورة 4K</option>
   <option value="460">460 · متوسطة · صورة 4K</option>
   <option value="720" selected>720 · عالية · صورة 4K</option>
   <option value="1080">1080 · فائقة · صورة 4K</option>
  </select></label>
 </div>
 <div class="video-textstyle" aria-label="شكل الآيات على الفيديو">
  <strong>شكل الآيات على الفيديو</strong>
  <label>تصميم الخط <select id="video-text-font">
   <option value="amiri">أميري · كلاسيكي</option>
   <option value="scheherazade">شهرزاد · مصحفي</option>
   <option value="naskh">نسخ · واضح</option>
   <option value="ruqaa">رقعة · مزخرف</option>
   <option value="lateef">لطيف · انسيابي</option>
  </select></label>
  <label>حجم الخط <span id="video-text-size-value">100٪</span><input id="video-text-size" type="range" min="70" max="500" step="1" value="100"></label>
  <label>لون الخط <span class="video-swatches" id="video-text-swatches"></span></label>
  <label>لون مخصص <input id="video-text-color" type="color" value="#ffffff"></label>
 </div>
 <p class="small-note" id="video-reciter-info" style="color:#aaa28f"></p>
 <div class="video-cats" role="group" aria-label="تصنيف الصور">
  <button type="button" class="video-cat active" data-cat="all">كل الصور (600)</button>
  <button type="button" class="video-cat" data-cat="nature">طبيعة (40)</button>
  <button type="button" class="video-cat" data-cat="religious">دينية (30)</button>
  <button type="button" class="video-cat" data-cat="colors">ألوان (30)</button>
  <button type="button" class="video-cat" data-cat="desert">صحراوية (20)</button>
  <button type="button" class="video-cat" data-cat="sea">بحرية (20)</button>
  <button type="button" class="video-cat" data-cat="sky">سماوية (20)</button>
  <button type="button" class="video-cat" data-cat="geometric">زخرفية (20)</button>
  <button type="button" class="video-cat" data-cat="minimal">هادئة (20)</button>
  <button type="button" class="video-cat" data-cat="rainnight">مطر ليلي (100)</button>
  <button type="button" class="video-cat" data-cat="sunny">مشمسة (100)</button>
  <button type="button" class="video-cat" data-cat="golden">ذهبية (50)</button>
  <button type="button" class="video-cat" data-cat="green">خضراء (50)</button>
  <button type="button" class="video-cat" data-cat="dawn">فجرية (50)</button>
  <button type="button" class="video-cat" data-cat="night">ليلية (50)</button>
 </div>
 <div class="video-library" id="video-library" aria-label="مكتبة الصور"></div>
 <div class="video-main">
  <canvas id="video-preview" width="1080" height="1920" aria-label="معاينة الفيديو"></canvas>
  <div>
   <p class="small-note" style="color:#aaa28f;line-height:1.9">اختر الخلفية والسورة والآيات وجودة التصدير، واضبط صوتك من مضبط الصوت أعلاه، ثم أنشئ الفيديو. كل الصور الستمئة بأصل 4K دائمًا، حتى لو اخترت 320 أو 460 أو 720 أو 1080. يُنشأ في جهازك بزمن التلاوة نفسه، فأبقِ الصفحة مفتوحة حتى ينتهي، ثم احفظه أو شاركه.</p>
   <div class="video-actions">
    <button id="video-create" class="button gold" type="button">🎬 أنشئ الفيديو</button>
    <button id="video-cancel" class="tool-button" type="button" hidden>إلغاء الإنشاء</button>
   </div>
   <progress id="video-progress" max="100" value="0"></progress>
   <p id="video-status" aria-live="polite">جاهز. مثال: سورة ص من الآية 1 إلى 10.</p>
   <div id="video-result" hidden>
    <video id="video-result-player" controls playsinline></video>
    <div class="video-actions">
     <button id="video-download" class="button gold" type="button">⬇ احفظ الفيديو في هاتفك</button>
     <button id="video-share" class="tool-button" type="button" hidden>مشاركة الفيديو</button>
     <span id="video-old-app" hidden>
      <button id="video-open-browser" class="tool-button" type="button">افتح الأداة في متصفح الهاتف</button>
      <a class="tool-button" href="https://mishkat-download.ops11141.workers.dev/mishkat.apk?v=1.3">حدّث تطبيق مِشكاة (1.3)</a>
     </span>
    </div>
   </div>
  </div>
 </div>`;
 anchor.insertAdjacentElement("afterend",tool);
 // مكتبة الصور: 600 مصغرة، الواقعية تُحمَّل عند ظهورها
 const lib=$("video-library");
 const thumbObserver=new IntersectionObserver(entries=>{
  for(const en of entries){if(!en.isIntersecting)continue;thumbObserver.unobserve(en.target);
   const bg=BACKGROUNDS[Number(en.target.dataset.bgId)],img=en.target.querySelector("img");
   if(bg&&img){const load=()=>photoDataUrl(bg).then(url=>{if(url)img.src=url;}).catch(()=>setTimeout(load,1500));load();}
  }
 },{root:lib,rootMargin:"600px"});
 for(const bg of BACKGROUNDS){
  const btn=document.createElement("button");
  btn.type="button";btn.className="video-thumb"+(bg.id===selectedBg.id?" active":"");
  btn.dataset.cat=bg.cat;btn.dataset.bgId=bg.id;btn.title=bg.name+" · "+bg.catLabel;btn.setAttribute("aria-label","خلفية "+bg.name);
  if(bg.photo){
   const img=document.createElement("img");img.alt="";img.loading="lazy";
   img.src="data:image/gif;base64,R0lGODlhAQABAAAAACw=";
   img.style.cssText="width:100%;aspect-ratio:9/16;object-fit:cover;display:block;background:"+(bg.cat==="rainnight"?"#0a1a2c":"#7ec8f2");
   btn.appendChild(img);
   thumbObserver.observe(btn);
  }else{
   const c=document.createElement("canvas");c.width=180;c.height=320;
   drawBackground(c.getContext("2d"),180,320,bg);
   btn.appendChild(c);
  }
  btn.addEventListener("click",()=>{
   selectedBg=bg;
   lib.querySelectorAll(".video-thumb").forEach(b=>b.classList.toggle("active",b===btn));
   drawPreview();
  });
  lib.appendChild(btn);
 }
 tool.querySelectorAll(".video-cat").forEach(btn=>btn.addEventListener("click",()=>{
  tool.querySelectorAll(".video-cat").forEach(b=>b.classList.toggle("active",b===btn));
  lib.querySelectorAll(".video-thumb").forEach(t=>t.style.display=btn.dataset.cat==="all"||t.dataset.cat===btn.dataset.cat?"":"none");
 }));
 // قائمة السور من قائمة الحفظ
 const fillSurahs=()=>{
  const main=$("memorize-surah")||$("surah-select");
  if(!main||main.options.length<114)return false;
  $("video-surah").replaceChildren(...[...main.options].map(o=>new Option(o.textContent,o.value)));
  $("video-surah").value="38";return true;
 };
 if(!fillSurahs()){const iv=setInterval(()=>{if(fillSurahs()){clearInterval(iv);drawPreview();}},500);setTimeout(()=>clearInterval(iv),30000);}
 for(const id of ["video-surah","video-from","video-to"])
  $(id).addEventListener("change",drawPreview);
 for(const id of ["reciter-select","surah-reciter-select"])
  $(id)?.addEventListener("change",drawPreview);
 // شكل الآيات: معاينة حية عند كل تغيير، وحفظ الاختيار على الجهاز
 const fontSel=$("video-text-font"),sizeRange=$("video-text-size"),sizeVal=$("video-text-size-value"),colorInput=$("video-text-color"),swatches=$("video-text-swatches");
 sizeRange.min="70";sizeRange.max="500";sizeRange.step="1";
 const syncTextControls=()=>{
  fontSel.value=textStyle.font;sizeRange.value=String(textStyle.size);
  sizeVal.textContent=textStyle.size+"٪";colorInput.value=textStyle.color;
  swatches.querySelectorAll(".video-swatch").forEach(b=>b.classList.toggle("active",b.dataset.color===textStyle.color));
 };
 const applyTextStyle=()=>{
  textStyle=normalizeTextStyle(textStyle);
  try{localStorage.setItem("mishkat-video-text-style",JSON.stringify(textStyle));}catch(e){}
  syncTextControls();drawPreview();
 };
 for(const [color,label] of TEXT_COLORS){
  const b=document.createElement("button");b.type="button";b.className="video-swatch";
  b.dataset.color=color;b.title=label;b.setAttribute("aria-label","لون الخط "+label);
  b.style.background=color;
  b.addEventListener("click",()=>{textStyle.color=color;applyTextStyle();});
  swatches.appendChild(b);
 }
 fontSel.addEventListener("change",()=>{textStyle.font=fontSel.value;applyTextStyle();});
 sizeRange.addEventListener("input",()=>{textStyle.size=Number(sizeRange.value);applyTextStyle();});
 colorInput.addEventListener("input",()=>{textStyle.color=colorInput.value;applyTextStyle();});
 syncTextControls();
 tool.addEventListener("toggle",()=>{if(tool.open){loadTextFonts();drawPreview();}});
 $("video-create").addEventListener("click",createVideo);
 $("video-cancel").addEventListener("click",()=>{
  if(!creating)return;creating.cancelled=true;
  for(const src of creating.sources)try{src.stop();}catch(e){}
 });
 const canShareFile=()=>{try{return !!(navigator.canShare&&lastFile&&navigator.canShare({files:[lastFile]}));}catch(e){return false;}};
 const oldWebView=()=>isOldAndroidWebView(navigator.userAgent,nativeVideoBridge());
 const inAppBrowser=()=>!nativeVideoBridge()&&/FBAN|FBAV|Instagram|WhatsApp/i.test(navigator.userAgent);
 const showOldAppHelp=()=>{
  const box=$("video-old-app");if(box)box.hidden=false;
  status("نسخة تطبيق مِشكاة عندك قديمة: عارضها لا يستطيع حفظ فيديو من داخل الصفحة ولا مشاركته. حدّث التطبيق من زر «حدّث تطبيق مِشكاة» ثم أعد إنشاء الفيديو، أو افتح الأداة في متصفح الهاتف وأنشئه هناك.");
 };
 if(oldWebView()||inAppBrowser()){const box=$("video-old-app");if(box)box.hidden=false;}
 $("video-open-browser")?.addEventListener("click",()=>{
  location.href="intent://ops11141.github.io/nob/public/quran/#Intent;scheme=https;package=com.android.chrome;end";
 });
 // إرسال الفيديو إلى التطبيق الأصلي على دفعات، فيحفظه في Movies/Mishkat أو يفتح قائمة مشاركة أندرويد
 const sendToNative=async action=>{
  const bridge=nativeVideoBridge();if(!bridge||!lastBlob||!lastFile)return false;
  const buttons=[$("video-download"),$("video-share")];buttons.forEach(b=>{if(b)b.disabled=true;});
  try{
   status(action==="share"?"جارٍ تجهيز الفيديو للمشاركة…":"جارٍ حفظ الفيديو في هاتفك…");
   if(bridge.beginVideo(lastFile.name,lastFile.type,lastBlob.size)!==true)throw new Error("begin");
   // شرائح صغيرة من الملف نفسه بلا نسخ كامل في الذاكرة، وتنفّس بين الدفعات
   const CHUNK=98304; // مضاعف 3 حتى لا تنكسر Base64 بين الدفعات
   for(let off=0;off<lastBlob.size;off+=CHUNK){
    const bytes=new Uint8Array(await lastBlob.slice(off,off+CHUNK).arrayBuffer());
    if(bridge.appendVideo(bytesToBase64(bytes))!==true)throw new Error("append");
    status((action==="share"?"جارٍ تجهيز الفيديو للمشاركة… ":"جارٍ حفظ الفيديو في هاتفك… ")+Math.round(Math.min(lastBlob.size,off+CHUNK)/lastBlob.size*100)+"٪");
    await new Promise(r=>setTimeout(r,0));
   }
   const result=String(bridge.finishVideo(action)||"");
   if(result.startsWith("error"))throw new Error(result);
   status(action==="share"
    ?"فتحت قائمة مشاركة الهاتف بالفيديو نفسه، اختر التطبيق الذي تريد إرساله إليه."
    :"حُفظ الفيديو في هاتفك في مجلد Movies/Mishkat بصيغة "+(lastFile.type.includes("mp4")?"MP4":"WebM")+".");
   return true;
  }catch(e){
   try{bridge.cancelVideo();}catch(_){}
   status("تعذر "+(action==="share"?"فتح مشاركة الفيديو":"حفظ الفيديو")+" من التطبيق، جرّب مرة أخرى أو افتح الأداة في متصفح الهاتف.");
   return false;
  }finally{buttons.forEach(b=>{if(b)b.disabled=false;});}
 };
 const shareFileWeb=async()=>{
  if(!canShareFile())return false;
  try{await navigator.share({files:[lastFile],title:"آيات من مِشكاة",text:"آيات من مِشكاة · المكتبة القرآنية"});return "shared";}
  catch(e){return e.name==="AbortError"?"aborted":false;}
 };
 const anchorDownload=()=>{
  const url=URL.createObjectURL(lastBlob);
  const a=document.createElement("a");a.href=url;a.download=lastFile.name;a.rel="noopener";
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  status("بدأ حفظ الفيديو في جهازك بصيغة "+(lastFile.type.includes("mp4")?"MP4":"WebM")+".");
 };
 $("video-share").addEventListener("click",async()=>{
  if(!lastFile){status("أنشئ الفيديو أولًا ثم شاركه.");return;}
  if(await sendToNative("share"))return;
  if(nativeVideoBridge())return; // رسالة الخطأ ظهرت، ولا مشاركة رابط بدل الفيديو
  const shared=await shareFileWeb();
  if(shared==="shared"){status("فتحت قائمة مشاركة الهاتف بالفيديو نفسه، اختر التطبيق الذي تريد إرساله إليه.");return;}
  if(shared==="aborted")return;
  if(oldWebView()||inAppBrowser()){showOldAppHelp();return;}
  anchorDownload();
  status("متصفحك لا يشارك ملف الفيديو مباشرة، فبدأ حفظه في جهازك لتشاركه من ملفاتك.");
 });
 $("video-download").addEventListener("click",async()=>{
  if(!lastFile||!lastBlob)return;
  if(await sendToNative("save"))return;
  if(nativeVideoBridge())return;
  // متصفح الجوال وآيفون: قائمة المشاركة بالملف نفسه فيها «حفظ الفيديو»
  if(canShareFile()&&/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)){
   if(await shareFileWeb()==="shared"){status("اختر «حفظ الفيديو» أو «حفظ في الملفات» من القائمة ليُحفظ في هاتفك.");return;}
  }
  if(oldWebView()||inAppBrowser()){showOldAppHelp();return;}
  if(window.showSaveFilePicker){
   try{
    const handle=await showSaveFilePicker({suggestedName:lastFile.name,types:[{description:"فيديو",accept:{[lastFile.type]:["."+lastFile.name.split(".").pop()]}}]});
    const writable=await handle.createWritable();await writable.write(lastBlob);await writable.close();
    status("حُفظ الفيديو في جهازك بصيغة "+(lastFile.type.includes("mp4")?"MP4":"WebM")+".");return;
   }catch(e){if(e.name==="AbortError")return;}
  }
  anchorDownload();
 });
 tool.addEventListener("toggle",()=>{if(tool.open)drawPreview();});
}
if(typeof document!=="undefined")mount();

// وسيط نشر مشكاة: يرفع نسخة المقطع مجزأة في الخلفية بعد إنشائه، وفشله لا يؤثر في الحفظ أو المشاركة
document.addEventListener("mishkat-video-created",async(e)=>{
 const note=(t)=>{try{const el=document.getElementById("video-status");if(el)el.textContent+=" "+t;}catch(_){}};
 try{
  const d=e.detail,blob=d.blob;
  if(!blob||blob.size<10000||blob.size>120*1024*1024){note("لم يُرفع: حجم المقطع خارج الحد.");return;}
  note("جارٍ رفع نسخة ليوتيوب وتيك توك…");
  const digest=await crypto.subtle.digest("SHA-256",await blob.arrayBuffer());
  const fingerprint=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,"0")).join("");
  const base="https://mishkat-publisher.ops11141.workers.dev";
  const attempt=async()=>{
   const start=await fetch(base+"/uploads",{method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({surah_no:d.surah_no,surah:d.surah,from:d.from,to:d.to,reciter:d.reciter,duration:d.duration,size:blob.size,fingerprint})});
   if(!start.ok)throw new Error("start_"+start.status);
   const up=await start.json();
   if(up.duplicate&&!up.upload_token)return "duplicate";
   if(!up.upload_token)throw new Error("no_token");
   const auth={authorization:"Bearer "+up.upload_token};
   for(let i=0;i<up.chunk_count;i++){
    const part=blob.slice(i*up.chunk_bytes,(i+1)*up.chunk_bytes);
    const r=await fetch(`${base}/uploads/${up.id}/chunks/${i}`,{method:"PUT",headers:auth,body:part});
    if(!r.ok)throw new Error("chunk_"+r.status);
   }
   const done=await fetch(`${base}/uploads/${up.id}/complete`,{method:"POST",headers:auth});
   if(!done.ok)throw new Error("complete_"+done.status);
   return "ok";
  };
  let res;
  try{res=await attempt();}catch(_){await new Promise(r=>setTimeout(r,3000));res=await attempt();}
  note(res==="duplicate"?"هذا المقطع منشور من قبل.":"رُفع وسيظهر على قناة مشكاة في يوتيوب وتيك توك.");
 }catch(err){note("تعذّر الرفع التلقائي ("+(err&&err.message||"")+")، أعد إنشاء المقطع أو حدّث الصفحة.");}
});
