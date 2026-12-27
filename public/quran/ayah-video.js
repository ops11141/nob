// أداة تحويل الآيات لفيديو للمشاركة — مِشكاة
// مكتبة 400 خلفية مرسومة داخل الموقع (طبيعة ودينية وألوان وصحراوية وبحرية وسماوية وزخرفية وهادئة وسادة ومطر ليلي داكن هادئ بمظلات وشوارع مبللة وبرق وإنارة وانعكاسات) محترمة لائقة بالقرآن بلا أشخاص ولا طابع سيئ بلا صور خارجية ولا حقوق،
// وفيديو عمودي 720×1280 يعرض الآية مكتوبة وتتبدل مع التلاوة بصوت القارئ المختار
// وبالتعديلات الصوتية المفعلة في مضبط الصوت ومغيّر الصوت، يُنشأ في جهاز المستخدم
// نفسه ويُحفظ في هاتفه أو يُشارك مباشرة.
import {audioFx} from "./audio-fx.js?v=20261227-voicepure2";
import {RECITERS,AYAH_COUNTS,ayahAudioUrl,fetchAyahTiming,stopAll as stopRecitation} from "./recitation.js?v=20261227-mujawwad2";

export const VIDEO_W=720,VIDEO_H=1280;
export const VIDEO_QUALITIES=[320,460,720,1080];
export function videoDimensions(quality){
 const w=VIDEO_QUALITIES.includes(Number(quality))?Number(quality):720;
 return {width:w,height:Math.round(w*16/9/2)*2};
}
const CATS=[["nature","طبيعة",40],["religious","دينية",30],["colors","ألوان",30],["desert","صحراوية",20],["sea","بحرية",20],["sky","سماوية",20],["geometric","زخرفية",20],["minimal","هادئة",20],["solid","سادة",100],["rain","مطر ليلي",100]];
const NATURE_NAMES=["فجر الجبال","غروب البحر","ليل النجوم","وادي أخضر","رمال ذهبية","قمر الواحة","شلال هادئ","سماء صافية","غابة الضباب","بحيرة ساكنة"];
const RELIGIOUS_NAMES=["مسجد عند الغروب","مآذن الليل","قبة وهلال","زخرفة إسلامية","قوس المحراب","نجمة ثمانية","مسجد الفجر","أقواس الأندلس","هلال رمضان","نور المئذنة"];
const COLOR_NAMES=["زمردي ذهبي","كحلي عميق","عنابي دافئ","فيروزي هادئ","بنفسجي ليلي","رمال وردية","أخضر الغابة","أزرق السماء","ذهبي برونزي","رمادي فضي"];
const DESERT_NAMES=["كثبان الفجر","واحة النخيل","رمال الغروب","قمر الصحراء","وادي الرمال","نخيل الواحة","ليل البادية","كثبان ذهبية","سراب هادئ","نجوم الرمال"];
const SEA_NAMES=["موج الفجر","بحر هادئ","شاطئ الغروب","قمر الموج","أفق البحر","موج فيروزي","ليل الشاطئ","نسيم البحر","موج ذهبي","عمق أزرق"];
const SKY_NAMES=["سماء الفجر","غيوم وردية","هلال ونجوم","شفق هادئ","سماء صافية","غيوم ذهبية","ليل مقمر","أفق بنفسجي","نور الصباح","سماء رمضانية"];
const GEOMETRIC_NAMES=["نجمة إسلامية","زخرفة أندلسية","أقواس مزخرفة","هندسة ذهبية","فسيفساء هادئة","دوائر زخرفية","مشربية نور","زخرفة مغربية","أرابيسك داكن","إطار مزخرف"];
const MINIMAL_NAMES=["بساطة زمردية","هدوء كحلي","ورق عتيق","تدرج ناعم","إطار ذهبي","سكون ليلي","نور خفيف","بساطة رملية","عمق هادئ","صفاء أخضر"];
const SOLID_NAMES=["زمردي سادة","كحلي سادة","عنابي سادة","فيروزي سادة","بنفسجي سادة","بني سادة","زيتوني سادة","رمادي سادة","أزرق سادة","أخضر سادة"];
const RAIN_NAMES=["مطر الليل","مظلة وشارع مبلل","برق وطريق ليلي","إنارة تحت المطر","أشجار ومطر هادئ","انعكاس المصابيح","شارع داكن ممطر","مظلة وحيدة","غيوم وبرق","رصيف مبلل"];
const NAMES={nature:NATURE_NAMES,religious:RELIGIOUS_NAMES,colors:COLOR_NAMES,desert:DESERT_NAMES,sea:SEA_NAMES,sky:SKY_NAMES,geometric:GEOMETRIC_NAMES,minimal:MINIMAL_NAMES,solid:SOLID_NAMES,rain:RAIN_NAMES};
export const BACKGROUNDS=[];
for(const [cat,label,count] of CATS){
 const names=NAMES[cat];
 for(let i=0;i<count;i++)BACKGROUNDS.push({id:BACKGROUNDS.length,cat,catLabel:label,name:names[i%names.length]+" "+(Math.floor(i/names.length)+1),seed:1000+BACKGROUNDS.length*137});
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
export function solidColor(bg){
 const i=bg.id-200; // ترتيب الصور السادة داخل المكتبة
 const hue=(i*37)%360, sat=42+(i*13)%38, light=16+(i*7)%22;
 return `hsl(${hue} ${sat}% ${light}%)`;
}

// مطر ليلي داكن هادئ مثل صور محمد: مظلات وشوارع مبللة وبرق وإنارة وانعكاسات،
// مرسوم داخل الموقع بلا أشخاص وبلا طابع سيئ وبلا صور خارجية أو حقوق
function rainScene(ctx,w,h,bg,r){
 const variant=(bg.id-300)%5; // خمسة مشاهد: مظلة وشارع، مظلة وحيدة، برق وطريق، أشجار وإنارة، طريق وأشجار
 const mono=variant===1;
 const top=mono?"#05070a":["#0a1420","#0d1622","#101623","#0b1a1c","#0e1526"][(bg.id>>2)%5];
 const mid=mono?"#1a2027":["#22384a","#2a3d4d","#33384a","#27443f","#2c3a52"][(bg.id>>2)%5];
 const lamp=mono?"#f4f6f8":"#ffd9a0";
 const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,top);g.addColorStop(.55,mid);g.addColorStop(1,"#05080c");
 ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 // غيوم داكنة
 for(let i=0;i<16;i++){const x=r()*w,y=h*(.02+r()*.3),rad=w*(.14+r()*.24);
  const cg=ctx.createRadialGradient(x,y,0,x,y,rad);cg.addColorStop(0,"rgba(0,0,0,.5)");cg.addColorStop(1,"transparent");
  ctx.fillStyle=cg;ctx.beginPath();ctx.ellipse(x,y,rad,rad*.4,0,0,7);ctx.fill();}
 // برق في مشهد البرق وأحيانًا غيره
 if(variant===2||r()>.72){ctx.strokeStyle="rgba(230,238,255,.9)";ctx.lineWidth=Math.max(1.6,w*.004);ctx.lineCap="round";
  let x=w*(.2+r()*.55),y=h*.08;ctx.beginPath();ctx.moveTo(x,y);
  for(let i=0;i<6;i++){x+=(r()-.35)*w*.14;y+=h*(.035+r()*.04);ctx.lineTo(x,y);}ctx.stroke();
  ctx.strokeStyle="rgba(180,200,255,.35)";ctx.lineWidth=Math.max(4,w*.012);ctx.stroke();}
 const horizon=h*.58;
 // مبانٍ بعيدة ظلال
 ctx.fillStyle="rgba(4,8,12,.72)";
 for(let x=0;x<w;){const bw=w*(.08+r()*.14),bh=h*(.16+r()*.24);ctx.fillRect(x,horizon-bh,bw,bh);x+=bw+w*.012;}
 ctx.fillStyle=lamp;
 for(let i=0;i<46;i++){ctx.globalAlpha=.25+r()*.65;ctx.fillRect(r()*w,horizon-h*(.04+r()*.3),Math.max(1.5,w*.005),Math.max(2,h*.006));}
 ctx.globalAlpha=1;
 // أشجار داكنة على الجانبين
 const tree=(x,base,th)=>{ctx.strokeStyle="rgba(3,10,8,.95)";ctx.lineCap="round";ctx.lineWidth=Math.max(2.5,w*.009);
  ctx.beginPath();ctx.moveTo(x,base);ctx.quadraticCurveTo(x+w*.012,base-th*.55,x-w*.01,base-th);ctx.stroke();
  ctx.fillStyle=mono?"rgba(10,14,16,.92)":"rgba(10,32,24,.92)";
  for(let i=0;i<7;i++){const cx=x+(r()-.5)*w*.13,cy=base-th+(r()-.5)*h*.07,rad=w*(.045+r()*.06);
   ctx.beginPath();ctx.ellipse(cx,cy,rad,rad*.72,r()*.8,0,7);ctx.fill();}};
 if(variant===3||variant===4||variant===0){for(let i=0;i<6;i++)tree(w*(.06+r()*.2),horizon+h*.05,h*(.24+r()*.16));
  for(let i=0;i<5;i++)tree(w*(.76+r()*.2),horizon+h*.05,h*(.22+r()*.15));}
 // طريق مبلل بمنظور وانعكاسات
 const road=ctx.createLinearGradient(0,horizon,0,h);road.addColorStop(0,mono?"#141a20":"#16242f");road.addColorStop(1,"#04070a");
 ctx.fillStyle=road;ctx.beginPath();ctx.moveTo(w*.3,horizon);ctx.lineTo(w*.72,horizon);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();ctx.fill();
 ctx.fillStyle="rgba(0,0,0,.55)";ctx.fillRect(0,horizon,w*.3,h-horizon);ctx.fillRect(w*.72,horizon,w*.28,h-horizon);
 // مصابيح شارع وتوهجها وانعكاسها على البلل
 const lamps=[];
 for(let i=0;i<5;i++){const t=i/4,lx=w*(.07+t*.21),rx=w*(.93-t*.21),ly=horizon-h*(.32-t*.2),scale=1-t*.55;
  lamps.push([lx,ly,scale],[rx,ly,scale]);}
 for(const [x,y,sc] of lamps){
  ctx.strokeStyle="rgba(5,8,10,.95)";ctx.lineWidth=Math.max(2,w*.007*sc);
  ctx.beginPath();ctx.moveTo(x,horizon+h*.02);ctx.lineTo(x,y);ctx.stroke();
  const glow=ctx.createRadialGradient(x,y,0,x,y,w*.13*sc);
  glow.addColorStop(0,lamp);glow.addColorStop(.18,lamp+"66");glow.addColorStop(1,"transparent");
  ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,w*.13*sc,0,7);ctx.fill();
  ctx.fillStyle=lamp;ctx.beginPath();ctx.arc(x,y,Math.max(2,w*.011*sc),0,7);ctx.fill();
  // انعكاس عمودي مموّج على الطريق المبلل
  for(let i=0;i<13;i++){const yy=horizon+h*.015+i*h*.028,ww=w*(.01+i*.003)*sc*(0.7+r()*.7);
   ctx.globalAlpha=.26-i*.017;ctx.fillStyle=lamp;ctx.fillRect(x-ww/2+(r()-.5)*w*.012,yy,ww,Math.max(1.5,h*.006));}
  ctx.globalAlpha=1;}
 // برك وانعكاسات وتموّجات مطر
 for(let i=0;i<20;i++){const x=r()*w,y=horizon+h*(.04+r()*.36),rw=w*(.018+r()*.06);
  ctx.strokeStyle=`rgba(210,228,240,${.06+r()*.16})`;ctx.lineWidth=Math.max(1,w*.0025);
  ctx.beginPath();ctx.ellipse(x,y,rw,rw*.16,0,0,7);ctx.stroke();}
 for(let i=0;i<130;i++){const x=r()*w,y=horizon+r()*(h-horizon),len=w*(.02+r()*.09);
  ctx.strokeStyle=`rgba(200,220,235,${.08+r()*.3})`;ctx.lineWidth=Math.max(1,w*.0022);
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y);ctx.stroke();}
 // مظلة وحيدة أو مظلة في الشارع (بلا أشخاص)
 if(variant===0||variant===1){
  const ux=w*(variant===1?.5:.38+r()*.24),uy=h*(variant===1?.52:.56),ur=w*(variant===1?.34:.24);
  ctx.fillStyle="rgba(4,7,10,.96)";ctx.beginPath();ctx.arc(ux,uy,ur,Math.PI,0);
  for(let i=0;i<6;i++){const a=Math.PI-(i+1)/6*Math.PI;ctx.quadraticCurveTo(ux+Math.cos(a+Math.PI/6)*ur*.92,uy-Math.sin(a)*ur*.12,ux+Math.cos(a)*ur,uy);}
  ctx.closePath();ctx.fill();
  ctx.strokeStyle="rgba(220,232,242,.5)";ctx.lineWidth=Math.max(1.2,w*.003);
  for(let i=1;i<6;i++){const a=Math.PI-i/6*Math.PI;ctx.beginPath();ctx.moveTo(ux,uy-ur);
   ctx.quadraticCurveTo(ux+Math.cos(a)*ur*.55,uy-ur*.62,ux+Math.cos(a)*ur,uy);ctx.stroke();}
  ctx.strokeStyle="rgba(4,7,10,.96)";ctx.lineWidth=Math.max(3,w*.009);ctx.lineCap="round";
  ctx.beginPath();ctx.moveTo(ux,uy-ur);ctx.lineTo(ux,uy+h*.2);ctx.stroke();
  ctx.beginPath();ctx.arc(ux-w*.035,uy+h*.2,w*.035,0,Math.PI);ctx.stroke();
  // قطرات على المظلة وانعكاسها
  ctx.fillStyle="rgba(230,242,250,.85)";
  for(let i=0;i<70;i++){const a=Math.PI*r(),d=ur*Math.sqrt(r());ctx.globalAlpha=.25+r()*.7;
   ctx.beginPath();ctx.arc(ux+Math.cos(a)*d,uy-Math.sin(a)*d,Math.max(.8,w*.0035),0,7);ctx.fill();}
  ctx.globalAlpha=.16;ctx.fillStyle=lamp;ctx.beginPath();ctx.ellipse(ux,h*.9,ur*.9,h*.035,0,0,7);ctx.fill();ctx.globalAlpha=1;
 }
 // خطوط المطر المائلة
 ctx.lineCap="round";
 for(let i=0;i<340;i++){const x=r()*w*1.15,y=r()*h,len=h*(.018+r()*.045);
  ctx.strokeStyle=`rgba(205,225,240,${.1+r()*.38})`;ctx.lineWidth=Math.max(.8,w*.0022);
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-len*.22,y+len);ctx.stroke();}
 // ضباب خفيف
 const fog=ctx.createLinearGradient(0,h*.42,0,h*.72);fog.addColorStop(0,"transparent");fog.addColorStop(.5,"rgba(190,210,225,.14)");fog.addColorStop(1,"transparent");
 ctx.fillStyle=fog;ctx.fillRect(0,h*.42,w,h*.3);
}
export function drawBackground(ctx,w,h,bg){
 const r=rng(bg.seed),pal=PALETTES[bg.seed%PALETTES.length];
 if(bg.cat==="solid"){
  // لون سادة واحد متنوع، مع تظليل خفيف جدًا لقراءة النص فقط
  ctx.fillStyle=solidColor(bg);ctx.fillRect(0,0,w,h);
  const shade=ctx.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,"rgba(0,0,0,.30)");shade.addColorStop(.3,"rgba(0,0,0,0)");
  shade.addColorStop(.75,"rgba(0,0,0,0)");shade.addColorStop(1,"rgba(0,0,0,.38)");
  ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  return;
 }
 if(bg.cat==="rain"){
  rainScene(ctx,w,h,bg,r);
  const shade=ctx.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,"rgba(0,0,0,.38)");shade.addColorStop(.3,"rgba(0,0,0,.05)");
  shade.addColorStop(.72,"rgba(0,0,0,.08)");shade.addColorStop(1,"rgba(0,0,0,.52)");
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
export function drawFrame(ctx,{bg,surahLabel,ayah,ayahLabel,reciterName,progress,width=W,height=H}){
 const W=width,H=height,k=W/720;
 drawBackground(ctx,W,H,bg);
 ctx.textAlign="center";ctx.direction="rtl";
 // اسم السورة أعلى
 ctx.fillStyle="#f3dfae";ctx.font="700 "+Math.round(44*k)+"px 'IBM Plex Sans Arabic',sans-serif";
 ctx.shadowColor="rgba(0,0,0,.65)";ctx.shadowBlur=14*k;
 ctx.fillText(surahLabel,W/2,104*k);
 ctx.strokeStyle="rgba(243,223,174,.75)";ctx.lineWidth=2*k;
 ctx.beginPath();ctx.moveTo(W/2-130*k,132*k);ctx.lineTo(W/2+130*k,132*k);ctx.stroke();
 // الآية وسطًا بحجم يتكيف مع طولها
 let size=54*k,lines=[];
 while(size>28*k){
  ctx.font=`400 ${size}px Amiri,"Noto Naskh Arabic",serif`;
  // هامش أمان: قياس العرض قد يقلّ عن العرض المرسوم فعليًا مع علامات المصحف
  lines=wrapLines(t=>ctx.measureText(t).width*1.22,ayah,W-120*k);
  if(lines.length*size*1.95<=640*k)break;
  size-=4*k;
 }
 const lh=size*1.95,startY=H/2-((lines.length-1)*lh)/2;
 ctx.fillStyle="#ffffff";ctx.shadowBlur=18*k;
 lines.forEach((line,i)=>ctx.fillText(line,W/2,startY+i*lh));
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
}
async function drawPreview(){
 const canvas=$("video-preview");if(!canvas)return;
 const {surah,from}=selection();const rec=currentReciter();
 let text="﴿ آيَةٌ مِن كِتَابِ ٱللَّهِ ﴾",label="سورة "+surah,ayahLabel="الآية "+from;
 try{const data=await loadMushaf();text=ayahText(data,surah,from);label="سورة "+surahName(data,surah);}catch(e){}
 try{await document.fonts.load("400 58px Amiri");await document.fonts.load("700 44px 'IBM Plex Sans Arabic'");}catch(e){}
 drawFrame(canvas.getContext("2d"),{bg:selectedBg,surahLabel:label,ayah:text,ayahLabel,reciterName:rec.name,progress:0});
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
 const rows=await fetchAyahTiming(rec,surah);
 const first=rows.find(x=>x.ayah===from),last=rows.find(x=>x.ayah===to),surahLast=rows[rows.length-1];
 if(!first||!last)throw new Error("timing ayah");
 const offset=from===1?0:first.start_time/1000; // من أول السورة تشمل البسملة
 const segments=[];
 if(from===1&&first.start_time>600)segments.push({ayah:0,start:0,end:first.start_time/1000-offset});
 for(let a=from;a<=to;a++){
  const row=rows.find(x=>x.ayah===a);if(!row)continue;
  segments.push({ayah:a,start:row.start_time/1000-offset,end:row.end_time/1000-offset});
 }
 // في المجود قد تتداخل مواضع آية مكررة مع التي بعدها، فتُعرض كل آية حتى بداية التالية
 for(let i=0;i<segments.length-1;i++)segments[i].end=Math.min(segments[i].end,segments[i+1].start);
 const total=last.end_time/1000-offset;
 const url=rec.server+String(surah).padStart(3,"0")+".mp3";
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
 const rec=currentReciter();
 const createBtn=$("video-create"),cancelBtn=$("video-cancel");
 creating={cancelled:false,sources:[]};
 globalThis.__mishkatVideoCreating=true;
 stopAllSounds();
 createBtn.disabled=true;cancelBtn.hidden=false;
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
  try{await document.fonts.load("400 58px Amiri");await document.fonts.load("700 44px 'IBM Plex Sans Arabic'");}catch(e){}
  const quality=Number($("video-quality")?.value)||720;const dims=videoDimensions(quality);
  const canvas=document.createElement("canvas");canvas.width=dims.width;canvas.height=dims.height;
  const ctx2d=canvas.getContext("2d");
  const stream=canvas.captureStream(15);
  const audioStream=audioFx.recordStream();
  if(audioStream)for(const track of audioStream.getAudioTracks())stream.addTrack(track);
  const mime=pickMimeType(c=>MediaRecorder.isTypeSupported(c));
  const recorder=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:Math.round(2500000*(dims.width/720)**2),audioBitsPerSecond:128000});
  const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  const stopped=new Promise(r=>recorder.onstop=r);
  // تشغيل الصوت عبر مضبط الصوت نفسه فيُسجَّل بالتعديلات المفعلة
  const gain=audioFx.context.createGain();audioFx.connectSource(gain);
  // إطارات الآيات مرسومة مسبقًا مرة واحدة، فلا إعادة رسم للخلفية كل إطار
  const frameCache=prep.segments.map(seg=>{
   const c=document.createElement("canvas");c.width=dims.width;c.height=dims.height;
   const isBasmala=seg.ayah===0;
   drawFrame(c.getContext("2d"),{bg:selectedBg,surahLabel:label,
    ayah:isBasmala?"بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ":ayahText(data,surah,seg.ayah),
    ayahLabel:isBasmala?"البسملة":"الآية "+seg.ayah,
    reciterName:rec.name,progress:0,width:dims.width,height:dims.height});
   return c;
  });
  audioFx.setRecordingMute(true); // لا صوت في الخلفية أثناء الإنشاء
  // إبقاء الشاشة مستيقظة حتى لا يتوقف الصوت أو الرسم أثناء الإنشاء
  let wakeLock=null;
  try{wakeLock=await navigator.wakeLock?.request("screen");}catch(e){}
  const t0=audioFx.context.currentTime+0.1;
  let endedCount=0;
  const trackEnded=src=>{src.onended=()=>{endedCount++;};};
  if(rec.folder){
   prep.buffers.forEach((buf,i)=>{
    const src=audioFx.context.createBufferSource();src.buffer=buf;src.playbackRate.value=speed;
    src.connect(gain);trackEnded(src);src.start(t0+prep.segments[i].start/speed);creating.sources.push(src);
   });
  }else{
   const src=audioFx.context.createBufferSource();src.buffer=prep.buffers[0];src.playbackRate.value=speed;
   src.connect(gain);trackEnded(src);src.start(t0,prep.offset,prep.total);creating.sources.push(src);
  }
  recorder.start(250);
  // التقدم والإنهاء بساعة الصوت نفسها: إن تأخرت عن زمن الحائط على جوال ضعيف
  // يمتد التسجيل حتى تكتمل الآيات كلها، ولا يُقصّ عند 6 ثوانٍ أو غيرها
  await new Promise(resolve=>{
   let done=false;
   const finish=()=>{if(done)return;done=true;clearInterval(timer);resolve();};
   const draw=()=>{
    if(done)return;
    if(creating.cancelled){finish();return;}
    if(audioFx.context.state==="suspended")audioFx.context.resume().catch(()=>{});
    const elapsed=audioFx.context.currentTime-t0;
    const pos=Math.max(0,Math.min(prep.total,elapsed*speed));
    const seg=prep.segments.find(s=>pos>=s.start&&pos<s.end)||prep.segments[prep.segments.length-1];
    const isBasmala=seg.ayah===0;
    ctx2d.drawImage(frameCache[prep.segments.indexOf(seg)],0,0);
    const kk=dims.width/720;
    ctx2d.fillStyle="#e4c77f";ctx2d.fillRect(0,dims.height-10*kk,dims.width*Math.min(1,pos/prep.total),10*kk);
    const pct=Math.min(100,Math.round(Math.max(0,elapsed)/totalSec*100));
    status(`جارٍ إنشاء الفيديو بصمت… ${pct}٪ · الآية ${isBasmala?"البسملة":seg.ayah} · الصوت يُسجَّل داخل الفيديو ولا يعمل في الخلفية · أبقِ الصفحة مفتوحة حتى ينتهي.`);
    const bar=$("video-progress");if(bar)bar.value=pct;
    if(recordingComplete(audioFx.context.currentTime,t0,totalSec,endedCount>=creating.sources.length)){finish();return;}
    requestAnimationFrame(draw);
   };
   // مؤقّت احتياطي: إن توقف requestAnimationFrame (صفحة مخفية) يبقى فحص ساعة الصوت ماشيًا
   const timer=setInterval(draw,250);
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
  if(type.includes("mp4")){
   const bytes=new Uint8Array(await blob.arrayBuffer());
   blob=new Blob([normalizeMp4Duration(bytes,totalSec+0.45)],{type});
  }
  lastBlob=blob;
  lastFile=new File([lastBlob],videoFileName(surah,from,to,type),{type});
  if(lastUrl)URL.revokeObjectURL(lastUrl);
  lastUrl=URL.createObjectURL(lastBlob);
  const video=$("video-result-player");video.src=lastUrl;
  $("video-result").hidden=false;
  const shareBtn=$("video-share");
  shareBtn.hidden=false;
  // قياس مدة الملف الناتج فعليًا قبل إعلان النجاح، حتى لا يُحفظ مقصوص بصمت
  const measured=await measureBlobDuration(lastUrl);
  const durText=measured?` · مدته ${measured.toFixed(1)} ثانية`:"";
  const shortWarn=measured&&measured<totalSec*0.85?" تنبيه: المدة أقصر من الآيات المختارة، أعد الإنشاء وأبقِ الصفحة مفتوحة.":"";
  status(`تم إنشاء الفيديو بجودة ${quality} (${dims.width}×${dims.height}): ${label} من الآية ${from} إلى ${to} بصوت ${rec.name} · الحجم ${(lastBlob.size/1048576).toFixed(1)} ميغا · الصيغة ${type.includes("mp4")?"MP4":"WebM"}${durText}. احفظه في هاتفك أو شاركه.${shortWarn}`);
 }catch(e){
  if(e.message==="cancelled")status("أُلغي إنشاء الفيديو.");
  else status(/[\u0600-\u06FF]/.test(e.message)?e.message:"تعذر إنشاء الفيديو، تحقق من الاتصال وجرّب نطاق آيات أقصر أو قارئًا آخر. ("+(e.name||"")+": "+e.message+")");
 }finally{
  audioFx.setRecordingMute(false);
  globalThis.__mishkatVideoCreating=false;
  creating=null;createBtn.disabled=false;cancelBtn.hidden=true;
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
@media(max-width:760px){.video-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.video-main{grid-template-columns:150px 1fr}#video-preview{width:150px}}
@media(max-width:520px){.video-main{grid-template-columns:1fr}#video-preview{width:min(240px,80%);margin:auto}}`;
 document.head.appendChild(style);
 const tool=document.createElement("details");
 tool.id="ayah-video-tool";tool.className="ayah-video";
 tool.innerHTML=`<summary><b>أداة تحويل الآيات لفيديو</b><small>مكتبة 400 صورة · فيديو قصير بصوت القارئ المختار وتعديلاتك الصوتية، تحفظه في هاتفك وتشاركه</small><span class="fx-chevron" aria-hidden="true">▾</span></summary>
 <div class="video-grid">
  <label>السورة <select id="video-surah"></select></label>
  <label>من آية <input id="video-from" type="number" min="1" value="1"></label>
  <label>إلى آية <input id="video-to" type="number" min="1" value="10"></label>
  <label>جودة التصدير <select id="video-quality">
   <option value="320">320 · خفيفة</option>
   <option value="460">460 · متوسطة</option>
   <option value="720" selected>720 · عالية</option>
   <option value="1080">1080 · فائقة</option>
  </select></label>
 </div>
 <p class="small-note" id="video-reciter-info" style="color:#aaa28f"></p>
 <div class="video-cats" role="group" aria-label="تصنيف الصور">
  <button type="button" class="video-cat active" data-cat="all">كل الصور (400)</button>
  <button type="button" class="video-cat" data-cat="nature">طبيعة (40)</button>
  <button type="button" class="video-cat" data-cat="religious">دينية (30)</button>
  <button type="button" class="video-cat" data-cat="colors">ألوان (30)</button>
  <button type="button" class="video-cat" data-cat="desert">صحراوية (20)</button>
  <button type="button" class="video-cat" data-cat="sea">بحرية (20)</button>
  <button type="button" class="video-cat" data-cat="sky">سماوية (20)</button>
  <button type="button" class="video-cat" data-cat="geometric">زخرفية (20)</button>
  <button type="button" class="video-cat" data-cat="minimal">هادئة (20)</button>
  <button type="button" class="video-cat" data-cat="solid">سادة (100)</button>
  <button type="button" class="video-cat" data-cat="rain">مطر ليلي (100)</button>
 </div>
 <div class="video-library" id="video-library" aria-label="مكتبة الصور"></div>
 <div class="video-main">
  <canvas id="video-preview" width="720" height="1280" aria-label="معاينة الفيديو"></canvas>
  <div>
   <p class="small-note" style="color:#aaa28f;line-height:1.9">اختر الخلفية والسورة والآيات وجودة التصدير، واضبط صوتك من مضبط الصوت أعلاه، ثم أنشئ الفيديو. يُنشأ في جهازك بزمن التلاوة نفسه، فأبقِ الصفحة مفتوحة حتى ينتهي، ثم احفظه أو شاركه.</p>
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
      <a class="tool-button" href="https://mishkat-download.ops11141.workers.dev/mishkat.apk?v=1.2">حدّث تطبيق مِشكاة (1.2)</a>
     </span>
    </div>
   </div>
  </div>
 </div>`;
 anchor.insertAdjacentElement("afterend",tool);
 // مكتبة الصور: 400 مصغرة مرسومة
 const lib=$("video-library");
 for(const bg of BACKGROUNDS){
  const btn=document.createElement("button");
  btn.type="button";btn.className="video-thumb"+(bg.id===selectedBg.id?" active":"");
  btn.dataset.cat=bg.cat;btn.title=bg.name+" · "+bg.catLabel;btn.setAttribute("aria-label","خلفية "+bg.name);
  const c=document.createElement("canvas");c.width=180;c.height=320;
  drawBackground(c.getContext("2d"),180,320,bg);
  btn.appendChild(c);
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
   const bytes=new Uint8Array(await lastBlob.arrayBuffer());
   const CHUNK=393216; // مضاعف 3 حتى لا تنكسر Base64 بين الدفعات
   for(let off=0;off<bytes.length;off+=CHUNK){
    if(bridge.appendVideo(bytesToBase64(bytes.subarray(off,off+CHUNK)))!==true)throw new Error("append");
    status((action==="share"?"جارٍ تجهيز الفيديو للمشاركة… ":"جارٍ حفظ الفيديو في هاتفك… ")+Math.round(Math.min(bytes.length,off+CHUNK)/bytes.length*100)+"٪");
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
