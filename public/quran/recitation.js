// تلاوة القرآن آية آية وأداة الحفظ بالتكرار — مِشكاة
// مصدر الصوت: EveryAyah ملف لكل آية مع تحميل مسبق للتالية، وmp3quran ملف سورة كامل يمشي متصلًا بتوقيت الآيات بلا قفز بينها.
// الانتقال بين الآيات متصل بهدوء طبيعي: لا صمت مطبق مضاف ولا توقف مفاجئ.
// قرّاء ملف لكل آية تُبدَّل آياتهم بتداخل صوتي قصير ناعم، وقرّاء ملف السورة يمشي ملفهم متصلًا كما هو.
import {audioFx} from "./audio-fx.js?v=20261230-tunaiji47";
export const CROSSFADE_MS=320;
export const RECITERS=[
 {id:"ghamadi",name:"سعد الغامدي",folder:"Ghamadi_40kbps"},
 {id:"minshawi",name:"محمد صديق المنشاوي",folder:"Minshawy_Murattal_128kbps"},
 {id:"minshawi-mujawwad",name:"محمد صديق المنشاوي (المجود)",server:"https://server10.mp3quran.net/minsh/Almusshaf-Al-Mojawwad/",code:"muhammad-minshawi/r2"},
 {id:"abdulbasit",name:"عبد الباسط عبد الصمد",folder:"Abdul_Basit_Murattal_192kbps"},
 {id:"abdulbasit2",name:"عبد الباسط ٢",server:"https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r1/",read:51},
 {id:"alijaber",name:"علي جابر",folder:"Ali_Jaber_64kbps"},
 {id:"ayyoub",name:"محمد أيوب",folder:"Muhammad_Ayyoub_128kbps"},
 {id:"ayyoub-special",name:"محمد أيوب (تلاوة مميزة)",server:"https://cdn.mp3quran.net/audio/muhammad-ayyub/r2/",read:320},
 {id:"suhim",warsh:true,name:"عبد العزيز سحيم (ورش)",server:"https://cdn.mp3quran.net/audio/abdelaziz-sheim/r1/",read:319,surahs:"1,18,19,31,49,50,51,55,56,66,67,72,75,87,89,112"},
 {id:"dussary",name:"ياسر الدوسري",server:"https://cdn.mp3quran.net/audio/yasser-dosari/r1/",read:92},
 {id:"islam-sobhi",name:"إسلام صبحي",server:"https://cdn.mp3quran.net/audio/islam-sobhi/r1/",read:253,surahs:"1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,38,41,42,43,44,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114"},
 {id:"muaiqly",name:"ماهر المعيقلي",server:"https://cdn.mp3quran.net/audio/maher-muaiqly/r1/",read:102},
 {id:"fares-abbad",name:"فارس عباد",server:"https://cdn.mp3quran.net/audio/fares-abbad/r1/",read:81},
 {id:"barrak",name:"محمد البراك",server:"https://cdn.mp3quran.net/audio/muhammad-barrak/r1/",read:105,surahs:"1,12,14,36,37,44,45,50,51,52,53,54,55,56,57,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114"},
 {id:"juhani",name:"عبد الله الجهني",server:"https://cdn.mp3quran.net/audio/abdullah-juhani/r1/",read:62},
 {id:"badr-turki",name:"بدر التركي",server:"https://cdn.mp3quran.net/audio/badr-turki/r1/",read:254},
 {id:"ahmad-humaid",name:"أحمد طالب حميد",server:"https://cdn.mp3quran.net/audio/ahmad-humaid/r1/",read:137,surahs:"1,2,3,4,5,6,7,8,10,11,12,13,15,18,19,20,21,22,25,26,27,28,29,30,31,32,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114"},
 {id:"ahmad-hudhaifi",name:"أحمد علي الحذيفي",server:"https://cdn.mp3quran.net/audio/ahmad-hudhaifi/r1/",read:205,surahs:"1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,34,35,36,38,39,41,42,43,44,45,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114"},
 {id:"okasha",name:"عكاشة كميني (البزي)",server:"https://cdn.mp3quran.net/audio/okasha-kameny/r2/",read:296},
 {id:"younes-souilass",warsh:true,name:"يونس اسويلص (ورش)",server:"https://cdn.mp3quran.net/audio/younes-souilass/r1/",read:264,surahs:"1,2,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,45,46,47,48,50,51,52,53,54,56,57,67,71,73,76,77,78,79,80,81,82,86,89,90,91,93,95,97,112"},
 {id:"mukhtar-haj",name:"مختار الحاج",server:"https://cdn.mp3quran.net/audio/mukhtar-haj/r1/",read:283},
 {id:"haitham-dukhain",name:"هيثم الدخين",server:"https://cdn.mp3quran.net/audio/haitham-dukhain/r1/",read:273},
 {id:"yousef-aidarous",name:"يوسف العيدروس",server:"https://cdn.mp3quran.net/audio/yousef-aidarous/r1/",read:10904},
 {id:"afasy",name:"مشاري راشد العفاسي",server:"https://cdn.mp3quran.net/audio/mishary-alafasy/r1/",read:123},
 {id:"sudais",name:"عبد الرحمن السديس",server:"https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/",read:54},
 {id:"husary",name:"محمود خليل الحصري",server:"https://cdn.mp3quran.net/audio/mahmoud-husary/r1/",read:118},
 {id:"husary-mujawwad",name:"محمود خليل الحصري (المجود)",server:"https://server13.mp3quran.net/husr/Almusshaf-Al-Mojawwad/",code:"mahmoud-husary/r2"},
 {id:"ali-hudhaifi",name:"علي الحذيفي",server:"https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/",read:74},
 {id:"ajmi",name:"أحمد بن علي العجمي",server:"https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/",read:5},
 {id:"qatami",name:"ناصر القطامي",server:"https://cdn.mp3quran.net/audio/nasser-qatami/r1/",read:86},
 {id:"bandar-balila",name:"بندر بليلة",server:"https://cdn.mp3quran.net/audio/bandar-baleela/r1/",read:217},
 {id:"khalid-jalil",name:"خالد الجليل",server:"https://cdn.mp3quran.net/audio/khalid-jalil/r1/",read:20},
 {id:"raad-kurdi",name:"رعد الكردي",server:"https://cdn.mp3quran.net/audio/raad-kurdi/r1/",read:221},
 {id:"hazza-balushi",name:"هزاع البلوشي",server:"https://cdn.mp3quran.net/audio/hazza-balushi/r1/",read:231,surahs:"1,6,8,12,13,14,15,17,18,19,20,21,22,25,29,30,31,32,34,35,36,37,38,39,40,41,42,43,44,45,46,47,49,50,51,52,53,54,55,56,57,61,63,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114"},
 {id:"idris-abkar",name:"إدريس أبكر",server:"https://cdn.mp3quran.net/audio/idrees-abkar/r1/",read:12},
 {id:"luhaidan",name:"محمد اللحيدان",server:"https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/",read:107},
 {id:"shatri",name:"أبو بكر الشاطري",server:"https://cdn.mp3quran.net/audio/abubakr-shatri/r1/",read:4},
 {id:"bukhatir",name:"صلاح بوخاطر",server:"https://cdn.mp3quran.net/audio/salah-bukhatir/r1/",read:46},
 {id:"tawfiq-sayegh",name:"توفيق الصايغ",server:"https://cdn.mp3quran.net/audio/tawfeeq-sayegh/r1/",read:17},
 {id:"muhaisini",name:"محمد المحيسني",server:"https://cdn.mp3quran.net/audio/muhammad-muhaisni/r1/",read:108},
 {id:"basfar",name:"عبد الله بصفر",server:"https://cdn.mp3quran.net/audio/abdullah-basfar/r1/",read:60},
 {id:"kalbani",name:"عادل الكلباني",server:"https://cdn.mp3quran.net/audio/adel-kalbani/r1/",read:160},
 {id:"salman-otaibi",name:"سلمان العتيبي",server:"https://cdn.mp3quran.net/audio/salman-otaibi/r1/",read:240,surahs:"1,2,3,10,11,14,19,23,25,32,36,38,39,40,46,48,50,52,55,56,58,59,61,62,63,64,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114"},
 {id:"walid-naehi",name:"وليد النائحي (قالون)",server:"https://cdn.mp3quran.net/audio/waleed-naehi/r1/",read:91},
 {id:"zaki-daghistani",name:"زكي داغستاني",server:"https://cdn.mp3quran.net/audio/zaki-daghistani/r1/",read:33},
 {id:"nabil-rifai",name:"نبيل الرفاعي",server:"https://cdn.mp3quran.net/audio/nabil-rifai/r1/",read:87},
 {id:"sahl-yassin",name:"سهل ياسين",server:"https://cdn.mp3quran.net/audio/sahl-yassin/r1/",read:32},
 {id:"omar-qazabri",warsh:true,name:"عمر القزابري (ورش)",server:"https://cdn.mp3quran.net/audio/omar-kazabri/r1/",read:80},
 {id:"oyoun-koushi",warsh:true,name:"العيون الكوشي (ورش)",server:"https://cdn.mp3quran.net/audio/laayoun-kouchi/r1/",read:16},
 {id:"hassan-saleh",name:"حسن صالح",server:"https://cdn.mp3quran.net/audio/hassan-saleh/r1/",read:299},
 {id:"abdullah-qarafi",name:"عبد الله القرافي",server:"https://cdn.mp3quran.net/audio/abdullah-qarafi/r1/",read:10914},
 {id:"nasser-asfour",name:"ناصر العصفور",server:"https://cdn.mp3quran.net/audio/nasser-asfour/r1/",read:248},
 {id:"hani-rifai",name:"هاني الرفاعي",folder:"Hani_Rifai_192kbps"},
 {id:"salah-budair",name:"صلاح البدير",folder:"Salah_Al_Budair_128kbps"},
 {id:"abdulmuhsin-qasim",name:"عبد المحسن القاسم",folder:"Muhsin_Al_Qasim_192kbps"},
 {id:"khalid-qahtani",name:"خالد القحطاني",folder:"Khaalid_Abdullaah_al-Qahtaanee_192kbps"},
 {id:"abdullah-matroud",name:"عبد الله المطرود",folder:"Abdullah_Matroud_128kbps"},
 {id:"muhammad-jibreel",name:"محمد جبريل",folder:"Muhammad_Jibreel_128kbps"},
 {id:"ahmad-neana",name:"أحمد نعينع",folder:"Ahmed_Neana_128kbps"},
 {id:"muhammad-tablawi",name:"محمد محمود الطبلاوي",folder:"Mohammad_al_Tablaway_128kbps"},
 {id:"ayman-sowaid",name:"أيمن رشدي سويد",folder:"Ayman_Sowaid_64kbps"},
 {id:"ibrahim-akhdar",name:"إبراهيم الأخضر",folder:"Ibrahim_Akhdar_32kbps"},
 {id:"khalifa-tunaiji",name:"خليفة الطنيجي",folder:"khalefa_al_tunaiji_64kbps",surahServer:{47:{server:"https://cdn.mp3quran.net/audio/khalifa-tunaiji/r1/",read:24}}},
];
export const AYAH_COUNTS=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
export function ayahAudioUrl(folder,surah,ayah){
 const s=String(surah).padStart(3,"0"),a=String(ayah).padStart(3,"0");
 return `https://everyayah.com/data/${folder}/${s}${a}.mp3`;
}
// استثناء سورة واحدة لقارئ ملف لكل آية: سورة محمد (47) بصوت خليفة الطنيجي
// تُشغَّل من ملف السورة المتصل عالي الجودة بتوقيت آياته، لأن ملف الآية 24
// المنفصل 64kbps ظهر فيه تقطيع وعدم وضوح عند محمد؛ بقية سوره وكل القراء
// وإعدادات الصوت كما هي حرفيًا.
export function effectiveReciter(rec,surah){
 const o=rec.surahServer?.[surah];
 return o?{...rec,...o,folder:undefined}:rec;
}
// توقيت آيات قرّاء ملف السورة من mp3quran: القدامى برقم read، والمجودان برمز code.
// في المجود قد تتكرر الآية في التسجيل، فتُدمج مواضعها من أول بدايتها إلى آخر نهايتها
// حتى لا ينقطع الحفظ أو الاستماع قبل اكتمال تكرارها.

// محاذاة توقيت قرّاء ورش: توقيت mp3quran بعدّ ورش المدني (6214) بينما
// أرقام الموقع بعدّ حفص الكوفي (6236)، فكانت الآية 21 من البقرة تُقرأ 22
// (بلاغ محمد). نحوّل الصفوف إلى أرقام حفص بجدول مواضع الدمج/الفصل بين
// العدّين: m آية حفص مدمجة مع التي بعدها في آية ورش واحدة، وs آية حفص
// مقسومة آيتين في ورش. حدّ الدمج الداخلي غير موجود في التوقيت، فيُقدَّر
// بمنتصف الصف إلا ما قيس سماعًا (بداية «ذلك» عند يونس في البقرة).
const WARSH_EVENTS={1:"1m,7s",2:"1m,200m,255s",3:"1m,4s,48m,92s",4:"44m",5:"1s,15s",6:"1s,66m,73s,161s",7:"1m,29m,38s,137s",8:"42s",9:"70s",11:"54m,82s,86s,118m,121m",13:"5s,16s,23m",14:"1s,5s,9s,19m",17:"107m",18:"22s,23m,35m,85m,89m,92m,103m",19:"1m,41s,75s",20:"1m,39s,41m,78m,86s,87m,89s,92m,106m,123s,131s",21:"66m",22:"19m,20m",23:"45s",24:"36m,43m",26:"1m,49s,210m",27:"33s,44s",28:"1m,23s",29:"1m,29s",30:"1m,2m,4s",31:"1m",32:"1m,10s",35:"43s",36:"1m",38:"1m,84m",39:"3s,11m,14m,36m,39m",40:"1m,18s,53m,58s,73m",41:"1m",42:"1m,2m,32m",43:"1m,52s",44:"1m,34m,43m",45:"1m",46:"1m",47:"4s",52:"1m,13m",53:"28m",55:"1m,3m,35s",56:"8s,9s,18s,22m,41s,49m,50s",57:"13m",58:"20m",67:"9s",69:"1m,25s",71:"23s,25s",73:"1m,17m",74:"40m",75:"16m",79:"37m",89:"15s,16s,23s,29m",96:"15s",99:"6s",101:"1m",103:"1m,3s",106:"4s",107:"6m"};
const WARSH_KNOWN_SPLIT={"younes-souilass:2:1":16300};
export function alignWarshTiming(rec,surah,byAyah){
 const events={};
 for(const e of (WARSH_EVENTS[surah]||"").split(","))if(e)events[parseInt(e)]=e.slice(-1);
 const out=[];let offset=0,boundary=null;
 for(let a=1;a<=AYAH_COUNTS[surah-1];a++){
  const t=a-offset,row=byAyah.get(t);
  if(!row)continue;
  if(events[a]==="m"){
   // مجموعة دمج متتالية تتقاسم صف ورش واحدًا بحدود متساوية تقريبًا
   let group=1;while(events[a+group]==="m")group++;
   const known=WARSH_KNOWN_SPLIT[`${rec.id}:${surah}:${a}`];
   const start=boundary??row.start_time;
   boundary=known??Math.round(start+(row.end_time-start)/(group+1));
   out.push({ayah:a,start_time:start,end_time:boundary});
   offset++;
  }else if(events[a]==="s"){
   const row2=byAyah.get(t+1);
   out.push({ayah:a,start_time:boundary??row.start_time,end_time:row2?row2.end_time:row.end_time});
   boundary=null;offset--;
  }else{
   out.push({ayah:a,start_time:boundary??row.start_time,end_time:row.end_time});
   boundary=null;
  }
 }
 return out;
}
export async function fetchAyahTiming(rec,surah){
 let rows;
 if(rec.code){
  const res=await fetch(`https://api.mp3quran.net/v4/recitations/${rec.code}/surahs/${surah}/ayah-timings`);
  if(!res.ok)throw new Error("timing");
  rows=((await res.json()).data?.ayahs||[]).map(([ayah,start_time,end_time])=>({ayah,start_time,end_time}));
 }else{
  const res=await fetch(`https://mp3quran.net/api/v3/ayat_timing?surah=${surah}&read=${rec.read}`);
  if(!res.ok)throw new Error("timing");
  rows=await res.json();
 }
 const byAyah=new Map();
 for(const row of rows){
  if(!(row.ayah>=1))continue;
  const old=byAyah.get(row.ayah);
  if(old){old.start_time=Math.min(old.start_time,row.start_time);old.end_time=Math.max(old.end_time,row.end_time);}
  else byAyah.set(row.ayah,{ayah:row.ayah,start_time:row.start_time,end_time:row.end_time});
 }
 if(rec.warsh)return alignWarshTiming(rec,surah,byAyah);
 return [...byAyah.values()].sort((a,b)=>a.ayah-b.ayah);
}
const $=id=>document.getElementById(id);
function makeAudio(){const a=typeof Audio!=="undefined"?new Audio():{addEventListener(){},pause(){},play:()=>Promise.resolve(),removeAttribute(){}};a.preload="auto";a.crossOrigin="anonymous";a.preservesPitch=true;a.mozPreservesPitch=true;a.webkitPreservesPitch=true;return a;}
let audio=makeAudio();
let nextAudio=null; // تحميل مسبق للآية التالية عند القرّاء بملف لكل آية
let queue=null; // {surah,from,to,current,repeatLeft,pauseSec,single,fullSurah}
let pauseTimer=null;
let playToken=0;const timingCache=new Map();
let timing=null; // توقيت آيات السورة الحالية عند قرّاء ملف السورة الكامل
let tickTimer=null;
let fadeWatchTimer=null,fadeTimer=null,fadingAudio=null;
function reciter(){return RECITERS.find(r=>r.id===($("surah-reciter-select")?.value||$("reciter-select")?.value))||RECITERS[0];}
function syncReciters(id){for(const el of [$("reciter-select"),$("surah-reciter-select")])if(el&&el.value!==id)el.value=id;localStorage.setItem("mishkat-reciter",id);}
function status(t){const el=$("recitation-status");if(el)el.textContent=t;const s2=$("surah-listen-status");if(s2){s2.textContent=t;s2.hidden=!queue||!queue.fullSurah;}updateSurahButtons();}
function updateSurahButtons(){const on=!!queue&&queue.fullSurah;for(const id of ["surah-listen-pause","surah-listen-stop"]){const b=$(id);if(b)b.hidden=!on;}const p=$("surah-listen-pause");if(p)p.textContent=audio.paused?"استئناف":"إيقاف مؤقت";}
function clearHighlight(){document.querySelectorAll(".reciting-ayah").forEach(e=>e.classList.remove("reciting-ayah"));}
export function followEnabled(){return !!($("recitation-follow")?.checked||$("surah-follow")?.checked);}
function syncFollow(on){for(const el of [$("recitation-follow"),$("surah-follow")])if(el)el.checked=on;localStorage.setItem("mishkat-recitation-follow",on?"1":"0");}
function highlight(surah,ayah){
 clearHighlight();
 const follow=followEnabled();
 const sel=$("surah-select");
 // بلا تتبّع: لا نبدّل السورة المعروضة ولا نسحب الصفحة، فتبقى حرة للعمل والبحث أسفلها
 if(follow&&sel&&Number(sel.value)!==surah){sel.value=String(surah);sel.dispatchEvent(new Event("change"));}
 requestAnimationFrame(()=>{
  const els=document.querySelectorAll(".reader-ayah");
  for(const el of els){if(Number(el.dataset.ayah)===ayah&&Number(el.dataset.surah)===surah){el.classList.add("reciting-ayah");if(follow)el.scrollIntoView({behavior:"smooth",block:"center"});break;}}
 });
}
function announce(){
 if(!queue)return;
 highlight(queue.surah,queue.current);
 status(`يُقرأ الآن: سورة ${queue.surah} · الآية ${queue.current} بصوت ${reciter().name}`+(queue.single||queue.fullSurah||queue.continueToEnd?"":` · التكرار المتبقي: ${queue.repeatLeft===Infinity?"بلا نهاية":queue.repeatLeft}`));
}
function speed(){return audioFx.settings.speed||Number($("recitation-speed")?.value||1);}
function applySpeedToPlayers(v){for(const el of [audio,fadingAudio,nextAudio])if(el)el.playbackRate=v;}
function timingOf(ayah){return timing?.find(x=>x.ayah===ayah)||null;}
// الآية التالية في الطابور، أو null عند انتهاء النطاق والتكرار
function nextInQueue(){
 if(!queue||queue.single)return null;
 if(queue.current<queue.to)return queue.current+1;
 if(queue.repeatLeft===Infinity||queue.repeatLeft>1)return queue.from;
 return null;
}
function finishQueue(){
 const wasFull=queue?.fullSurah,single=queue?.single,cont=queue?.continueToEnd;
 queue=null;timing=null;stopTick();stopFadeWatch();audio.pause();
 status(single?"انتهت الآية.":wasFull||cont?"انتهت السورة. تقبل الله.":"انتهى التكرار. تقبل الله.");
 clearHighlight();updateSurahButtons();
}
function preloadNext(){
 nextAudio=null;
 if(!queue)return;
 const r=effectiveReciter(reciter(),queue.surah);if(!r.folder)return;
 const nxt=nextInQueue();if(nxt===null)return;
 nextAudio=makeAudio();audioFx.route(nextAudio);nextAudio.src=ayahAudioUrl(r.folder,queue.surah,nxt);nextAudio.load?.();
}
async function playCurrent(){
 if(!queue)return;
 clearFade();
 const token=++playToken;
 const {surah,current}=queue;
 const r=effectiveReciter(reciter(),surah);
 announce();
 audioFx.ensure();audioFx.route(audio);
 audio.playbackRate=speed();
 if(r.folder){
  timing=null;stopTick();
  audioFx.setElementVolume(audio,1);
  audio.src=ayahAudioUrl(r.folder,surah,current);
  preloadNext();startFadeWatch();
  audio.play().catch(()=>{if(token===playToken)status("تعذر تشغيل الصوت، تحقق من الاتصال ثم جرّب مرة أخرى.");});
  return;
 }
 if(r.surahs&&!r.surahs.split(",").includes(String(surah))){status(`سورة ${surah} غير متاحة بصوت ${r.name} في المصدر، جرّب قارئًا آخر.`);queue=null;clearHighlight();updateSurahButtons();return;}
 try{
  const key=(r.code||r.read)+"-"+surah;
  if(!timingCache.has(key))timingCache.set(key,await fetchAyahTiming(r,surah));
  if(token!==playToken||!queue)return;
  timing=timingCache.get(key);
  const t=timingOf(current);
  if(!t)throw new Error("ayah timing");
  stopFadeWatch();audioFx.setElementVolume(audio,1);
  const src=r.server+String(surah).padStart(3,"0")+".mp3";
  const seek=()=>{try{audio.currentTime=t.start_time/1000;}catch(e){}};
  if(audio.src!==src){audio.src=src;audio.addEventListener("loadedmetadata",seek,{once:true});}else seek();
  audio.playbackRate=speed();
  startTick();
  await audio.play();
 }catch(e){if(token===playToken)status("تعذر تحميل صوت هذه الآية من المصدر، جرّب قارئًا آخر أو تحقق من الاتصال.");}
}
// تداخل صوتي ناعم بين الآيات عند قرّاء ملف لكل آية: تبدأ الآية التالية المحمّلة مسبقًا
// قبل انتهاء الحالية بجزء قصير من الثانية، فيخفت ذيل الحالية ويعلو صوت التالية تدريجيًا،
// فلا صمت مطبق بين الآيات ولا قطع مفاجئ، بل انتقال متصل بهدوء طبيعي.
function stopFadeWatch(){if(fadeWatchTimer)clearInterval(fadeWatchTimer);fadeWatchTimer=null;}
function clearFade(){if(fadeTimer)clearInterval(fadeTimer);fadeTimer=null;if(fadingAudio){fadingAudio.pause();fadingAudio=null;}}
function startFadeWatch(){
 stopFadeWatch();
 fadeWatchTimer=setInterval(()=>{
  if(!queue||queue.single||queue.pauseSec>0||!nextAudio||audio.paused)return;
  if(!effectiveReciter(reciter(),queue.surah).folder)return;
  if(!Number.isFinite(audio.duration)||audio.duration<=0)return;
  const remaining=(audio.duration-audio.currentTime)/Math.max(audio.playbackRate||1,0.1);
  if(remaining<=CROSSFADE_MS/1000)beginCrossfade();
 },40);
}
function beginCrossfade(){
 if(!queue||!nextAudio)return;
 const nxt=nextInQueue();if(nxt===null)return;
 const old=audio,ready=nextAudio;nextAudio=null;
 if(queue.current>=queue.to&&queue.repeatLeft!==Infinity)queue.repeatLeft--;
 queue.current=nxt;
 audio=ready;attach(audio);audioFx.route(ready);audio.playbackRate=speed();audioFx.setElementVolume(ready,0);
 announce();preloadNext();
 ready.play().catch(()=>status("تعذر تشغيل الصوت، تحقق من الاتصال ثم جرّب مرة أخرى."));
 fadingAudio=old;
 const t0=performance.now();
 if(fadeTimer)clearInterval(fadeTimer);
 fadeTimer=setInterval(()=>{
  const p=Math.min(1,(performance.now()-t0)/CROSSFADE_MS);
  audioFx.setElementVolume(ready,p);audioFx.setElementVolume(old,1-p);
  if(p>=1){clearInterval(fadeTimer);fadeTimer=null;old.pause();audioFx.setElementVolume(old,1);if(fadingAudio===old)fadingAudio=null;}
 },16);
}
function togglePause(){
 audioFx.ensure();
 if(!queue)return;
 if(audio.paused){audio.play();if(fadingAudio&&!fadingAudio.ended)fadingAudio.play();}
 else{audio.pause();if(fadingAudio)fadingAudio.pause();}
 updateSurahButtons();
}
// ملف السورة الكامل يمشي متصلًا: لا قفز ولا إعادة تشغيل ولا إيقاف مضاف بين الآيات،
// فلا صمت مطبق إلا وقفة القارئ الطبيعية في التسجيل نفسه.
function tick(){
 if(!queue||!timing||audio.paused)return;
 const now=audio.currentTime;
 const cur=timingOf(queue.current);
 if(!cur)return;
 if(queue.single){
  if(now>=cur.end_time/1000)finishQueue();
  return;
 }
 if(queue.pauseSec>0){
  if(now>=cur.end_time/1000){audio.pause();advanceWithPause();}
  return;
 }
 if(queue.current>=queue.to){
  if(now>=cur.end_time/1000){
   if(queue.repeatLeft===Infinity||queue.repeatLeft>1){
    if(queue.repeatLeft!==Infinity)queue.repeatLeft--;
    queue.current=queue.from;playCurrent();
   }else finishQueue();
  }
  return;
 }
 const nxt=timingOf(queue.current+1);
 if(nxt&&now>=nxt.start_time/1000){queue.current++;announce();}
}
function startTick(){stopTick();tickTimer=setInterval(tick,80);}
function stopTick(){if(tickTimer)clearInterval(tickTimer);tickTimer=null;}
function advanceWithPause(){
 if(!queue)return;
 const nxt=nextInQueue();
 if(nxt===null){finishQueue();return;}
 status(`وقفة ${queue.pauseSec} ثانية…`);
 pauseTimer=setTimeout(()=>{
  if(!queue)return;
  if(queue.current>=queue.to&&queue.repeatLeft!==Infinity)queue.repeatLeft--;
  queue.current=nxt;playCurrent();
 },queue.pauseSec*1000);
}
function onEnded(el){
 if(el!==audio||!queue)return;
 if(timing)return; // ملف السورة: الانتهاء يعالجه tick عند نهاية النطاق
 // قرّاء ملف لكل آية
 if(queue.single){finishQueue();return;}
 if(queue.pauseSec>0){advanceWithPause();return;}
 const nxt=nextInQueue();
 if(nxt===null){finishQueue();return;}
 if(queue.current>=queue.to&&queue.repeatLeft!==Infinity)queue.repeatLeft--;
 queue.current=nxt;
 playNextFile();
}
function playNextFile(){
 if(!queue)return;
 if(nextAudio){
  // الآية التالية محمّلة مسبقًا: تبديل فوري بلا فاصل تحميل
  const ready=nextAudio;nextAudio=null;
  audio=ready;attach(audio);audioFx.route(ready);audio.playbackRate=speed();audioFx.setElementVolume(ready,1);announce();preloadNext();startFadeWatch();
  audio.play().catch(()=>status("تعذر تشغيل الصوت، تحقق من الاتصال ثم جرّب مرة أخرى."));
 }else playCurrent();
}
function attach(el){
 el.addEventListener("ended",()=>onEnded(el));
 el.addEventListener("error",()=>{if(el===audio&&queue)status("تعذر تحميل صوت هذه الآية من المصدر، جرّب قارئًا آخر أو تحقق من الاتصال.");});
}
attach(audio);
// زر استماع الآية يبدأ منها ويستمر بالتلاوة لما بعدها حتى نهاية السورة، لا يقف عندها
export function playFromAyah(surah,ayah){if(globalThis.__mishkatVideoCreating)return;stopAll();queue={surah,from:ayah,to:AYAH_COUNTS[surah-1],current:ayah,repeatLeft:1,pauseSec:0,single:false,continueToEnd:true,fullSurah:true};playCurrent();updateSurahButtons();}
export function playSingleAyah(surah,ayah){playFromAyah(surah,ayah);}
export function startMemorize(){if(globalThis.__mishkatVideoCreating)return;
 stopAll();
 const surah=Number($("memorize-surah").value);
 const max=AYAH_COUNTS[surah-1];
 let from=Math.max(1,Math.min(max,Number($("memorize-from").value)||1));
 let to=Math.max(from,Math.min(max,Number($("memorize-to").value)||from));
 $("memorize-from").value=from;$("memorize-to").value=to;
 const rep=$("memorize-repeat").value;
 const repeatLeft=rep==="inf"?Infinity:Math.max(1,Number(rep)||1);
 const pauseSec=Math.max(0,Number($("memorize-pause").value)||0);
 queue={surah,from,to,current:from,repeatLeft,pauseSec,single:false};
 playCurrent();
}
export function stopAll(){playToken++;if(pauseTimer)clearTimeout(pauseTimer);pauseTimer=null;stopFadeWatch();clearFade();stopTick();timing=null;audio.pause();audio.removeAttribute("src");if(nextAudio){nextAudio.pause();nextAudio.removeAttribute("src");nextAudio=null;}queue=null;clearHighlight();updateSurahButtons();}
export function startFullSurah(){if(globalThis.__mishkatVideoCreating)return;
 stopAll();
 const surah=Number($("surah-select")?.value)||1;
 queue={surah,from:1,to:AYAH_COUNTS[surah-1],current:1,repeatLeft:1,pauseSec:0,single:false,fullSurah:true};
 playCurrent();updateSurahButtons();
}
function step(dir){
 if(!queue)return;
 const next=queue.current+dir;
 if(next<queue.from||next>queue.to)return;
 if(pauseTimer)clearTimeout(pauseTimer);
 queue.current=next;queue.single=false;playCurrent();
}
function init(){
 // حارس ضد تحميل الوحدة مرتين بأرقام إصدار مختلفة: تهيئة ثانية تعني
 // مستمعين مكررين على الأزرار وعنصرَي صوت يعملان معًا فيُسمع صوتان
 if(globalThis.__mishkatRecitationInit)return;
 globalThis.__mishkatRecitationInit=true;
 const recSel=$("reciter-select"),surSel=$("memorize-surah");
 if(!recSel||!surSel)return;
 recSel.replaceChildren(...RECITERS.map((r,i)=>new Option(`${i+1}. ${r.name}`,r.id)));
 const surahRecSel=$("surah-reciter-select");
 if(surahRecSel)surahRecSel.replaceChildren(...RECITERS.map((r,i)=>new Option(`${i+1}. ${r.name}`,r.id)));
 const saved=localStorage.getItem("mishkat-reciter");if(saved&&RECITERS.some(r=>r.id===saved))syncReciters(saved);
 syncFollow(localStorage.getItem("mishkat-recitation-follow")==="1");
 for(const el of [$("recitation-follow"),$("surah-follow")])el?.addEventListener("change",()=>{syncFollow(el.checked);if(el.checked&&queue)highlight(queue.surah,queue.current);});
 recSel.addEventListener("change",()=>{syncReciters(recSel.value);if(queue)playCurrent();});
 surahRecSel?.addEventListener("change",()=>{syncReciters(surahRecSel.value);if(queue)playCurrent();});
 $("surah-listen-start")?.addEventListener("click",startFullSurah);
 $("surah-listen-pause")?.addEventListener("click",togglePause);
 $("surah-listen-stop")?.addEventListener("click",()=>{stopAll();status("أُوقف الاستماع للسورة.");});
 const fillSurahs=()=>{
  const main=$("surah-select");if(!main||main.options.length<114)return false;
  surSel.replaceChildren(...[...main.options].map(o=>new Option(o.textContent,o.value)));
  surSel.value=main.value||"2";return true;
 };
 if(!fillSurahs()){const iv=setInterval(()=>{if(fillSurahs())clearInterval(iv);},500);setTimeout(()=>clearInterval(iv),30000);}
 surSel.addEventListener("change",()=>{const max=AYAH_COUNTS[Number(surSel.value)-1];$("memorize-to").max=max;$("memorize-from").max=max;});
 $("memorize-start").addEventListener("click",startMemorize);
 $("recitation-pause").addEventListener("click",e=>{
  togglePause();
  e.target.textContent=audio.paused?"استئناف":"إيقاف مؤقت";
 });
 $("recitation-stop").addEventListener("click",()=>{stopAll();status("أُوقف الاستماع.");});
 $("recitation-next").addEventListener("click",()=>step(1));
 $("recitation-prev").addEventListener("click",()=>step(-1));
 $("recitation-speed").addEventListener("input",e=>{const v=Number(e.target.value);audioFx.setSpeed(v);const out=$("recitation-speed-value");if(out)out.textContent=v.toFixed(2)+"×";});
 document.querySelectorAll("[data-rec-step]").forEach(btn=>{const stepOnce=()=>{const el=$("recitation-speed");const step=Number(el.step)||0.01;el.value=Math.min(Number(el.max),Math.max(Number(el.min),Math.round((Number(el.value)+Number(btn.dataset.recStep)*step)*10000)/10000));el.dispatchEvent(new Event("input",{bubbles:true}));};let timer=null,delay=null;btn.addEventListener("click",stepOnce);btn.addEventListener("pointerdown",()=>{delay=setTimeout(()=>{timer=setInterval(stepOnce,90);},450);});["pointerup","pointerleave","pointercancel"].forEach(ev=>btn.addEventListener(ev,()=>{clearTimeout(delay);clearInterval(timer);}));});
 
// عيّنة «ذكاء اصطناعي»: الفاتحة بصوت القارئ الحالي، يسمعها عند ضغط الخيار فقط
audioFx.aiSampleProvider=async()=>{
 const r=reciter();
 if(r.folder)return{name:r.name,kind:"ayah",url:ayahAudioUrl(r.folder,1,2)};
 return{name:r.name,kind:"surah",url:r.server+"001.mp3"};
};
audioFx.mountPanel(v=>applySpeedToPlayers(v));
 document.addEventListener("mishkat:listen-ayah",e=>playSingleAyah(e.detail.surah,e.detail.ayah));
}
if(typeof document!=="undefined")init();
