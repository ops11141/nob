// تلاوة القرآن آية آية وأداة الحفظ بالتكرار — مِشكاة
// مصدر الصوت: EveryAyah (everyayah.com) ملف لكل آية، يُحمَّل عند التشغيل فقط.
export const RECITERS=[
 {id:"ghamadi",name:"سعد الغامدي",folder:"Ghamadi_40kbps"},
 {id:"minshawi",name:"محمد صديق المنشاوي",folder:"Minshawy_Murattal_128kbps"},
 {id:"abdulbasit",name:"عبد الباسط عبد الصمد",folder:"Abdul_Basit_Murattal_192kbps"},
 {id:"alijaber",name:"علي جابر",folder:"Ali_Jaber_64kbps"},
 {id:"ayyoub",name:"محمد أيوب",folder:"Muhammad_Ayyoub_128kbps"},
];
export const AYAH_COUNTS=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
export function ayahAudioUrl(folder,surah,ayah){
 const s=String(surah).padStart(3,"0"),a=String(ayah).padStart(3,"0");
 return `https://everyayah.com/data/${folder}/${s}${a}.mp3`;
}
const $=id=>document.getElementById(id);
const audio=typeof Audio!=="undefined"?new Audio():{addEventListener(){},pause(){},play:()=>Promise.resolve(),removeAttribute(){}};audio.preload="auto";
let queue=null; // {surah,from,to,current,repeatLeft,pauseSec,single}
let pauseTimer=null;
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
function playCurrent(){
 if(!queue)return;
 const {surah,current}=queue;
 audio.src=ayahAudioUrl(reciter().folder,surah,current);
 audio.playbackRate=Number($("recitation-speed")?.value||1);
 highlight(surah,current);
 status(`يُقرأ الآن: سورة ${surah} · الآية ${current} بصوت ${reciter().name}`+(queue.single?"":` · التكرار المتبقي: ${queue.repeatLeft===Infinity?"بلا نهاية":queue.repeatLeft}`));
 audio.play().catch(()=>status("تعذر تشغيل الصوت، تحقق من الاتصال ثم جرّب مرة أخرى."));
}
audio.addEventListener("ended",()=>{
 if(!queue)return;
 if(queue.single){status("انتهت الآية.");clearHighlight();queue=null;return;}
 const advance=()=>{
  if(!queue)return;
  if(queue.current<queue.to){queue.current++;playCurrent();return;}
  if(queue.repeatLeft===Infinity||queue.repeatLeft>1){
   if(queue.repeatLeft!==Infinity)queue.repeatLeft--;
   queue.current=queue.from;playCurrent();return;
  }
  const wasFull=queue.fullSurah;queue=null;status(wasFull?"انتهت السورة. تقبل الله.":"انتهى التكرار. تقبل الله.");clearHighlight();updateSurahButtons();
 };
 if(queue.pauseSec>0){status(`وقفة ${queue.pauseSec} ثانية…`);pauseTimer=setTimeout(advance,queue.pauseSec*1000);}
 else advance();
});
audio.addEventListener("error",()=>{if(queue)status("تعذر تحميل صوت هذه الآية من المصدر، جرّب قارئًا آخر أو تحقق من الاتصال.");});
export function playSingleAyah(surah,ayah){stopAll();queue={surah,from:ayah,to:ayah,current:ayah,repeatLeft:1,pauseSec:0,single:true};playCurrent();}
export function startMemorize(){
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
export function stopAll(){if(pauseTimer)clearTimeout(pauseTimer);pauseTimer=null;audio.pause();audio.removeAttribute("src");queue=null;clearHighlight();updateSurahButtons();}
export function startFullSurah(){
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
 const recSel=$("reciter-select"),surSel=$("memorize-surah");
 if(!recSel||!surSel)return;
 recSel.replaceChildren(...RECITERS.map(r=>new Option(r.name,r.id)));
 const surahRecSel=$("surah-reciter-select");
 if(surahRecSel)surahRecSel.replaceChildren(...RECITERS.map(r=>new Option(r.name,r.id)));
 const saved=localStorage.getItem("mishkat-reciter");if(saved&&RECITERS.some(r=>r.id===saved))syncReciters(saved);
 syncFollow(localStorage.getItem("mishkat-recitation-follow")==="1");
 for(const el of [$("recitation-follow"),$("surah-follow")])el?.addEventListener("change",()=>{syncFollow(el.checked);if(el.checked&&queue)highlight(queue.surah,queue.current);});
 recSel.addEventListener("change",()=>{syncReciters(recSel.value);if(queue)playCurrent();});
 surahRecSel?.addEventListener("change",()=>{syncReciters(surahRecSel.value);if(queue)playCurrent();});
 $("surah-listen-start")?.addEventListener("click",startFullSurah);
 $("surah-listen-pause")?.addEventListener("click",()=>{if(!queue)return;if(audio.paused)audio.play();else audio.pause();updateSurahButtons();});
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
  if(audio.paused&&queue){audio.play();e.target.textContent="إيقاف مؤقت";}
  else{audio.pause();e.target.textContent="استئناف";}
  updateSurahButtons();
 });
 $("recitation-stop").addEventListener("click",()=>{stopAll();status("أُوقف الاستماع.");});
 $("recitation-next").addEventListener("click",()=>step(1));
 $("recitation-prev").addEventListener("click",()=>step(-1));
 $("recitation-speed").addEventListener("change",e=>{audio.playbackRate=Number(e.target.value);});
 document.addEventListener("mishkat:listen-ayah",e=>playSingleAyah(e.detail.surah,e.detail.ayah));
}
if(typeof document!=="undefined")init();
