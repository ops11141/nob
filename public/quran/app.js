const EDITIONS={
  hafs:{name:"حفص عن عاصم",key:"hafs"},shubah:{name:"شعبة عن عاصم",key:"shubah"},
  warsh:{name:"ورش عن نافع",key:"warsh"},qalun:{name:"قالون عن نافع",key:"qalun"},
  duri:{name:"الدوري عن أبي عمرو",key:"duri"},susi:{name:"السوسي عن أبي عمرو",key:"susi"},
  bazzi:{name:"البزي عن ابن كثير",key:"bazzi"}
};
const DATA_ROOT="https://raw.githubusercontent.com/quran-ws/quran-text/main/data/mushaf/";
const $=id=>document.getElementById(id);
let mushaf=null, currentKey="hafs", cache={};
const markPattern=/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g;
function searchKey(value){
  return value.normalize("NFC").replace(markPattern,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ـ/g,"").trim();
}
function surahForAyah(data,ayahIndex){
  let found=data.surahs[0];
  for(const s of data.surahs){if(s.first_ayah<=ayahIndex)found=s;else break;}
  return found;
}
function ayahRecord(data,index){
  const start=data.ayah_starts[index],end=data.ayah_starts[index+1]??data.words.length;
  const surah=surahForAyah(data,index);
  return {index,start,end,surah,number:index-surah.first_ayah+1,words:data.words.slice(start,end)};
}
async function loadEdition(key){
  if(cache[key])return cache[key];
  const response=await fetch(DATA_ROOT+key+".json");
  if(!response.ok)throw new Error("تعذر الوصول إلى ملف الرواية ("+response.status+")");
  const data=await response.json();
  if(data.format!=="quran-mushaf"||!Array.isArray(data.words)||!Array.isArray(data.ayah_starts)||!Array.isArray(data.surahs))throw new Error("بنية ملف النص لا تطابق المخطط المتوقع.");
  if(!data.provenance?.text?.sha256)throw new Error("ملف الرواية لا يحتوي على بصمة مصدر؛ أوقفنا التحميل احتياطياً.");
  cache[key]=data;return data;
}
function setStatus(text,isReady=false){$("edition-status").textContent=text;$("edition-status").classList.toggle("ready",isReady)}
async function activateEdition(){
  const key=$("edition").value,button=$("load-edition");
  button.disabled=true;button.textContent="جارٍ التحميل…";setStatus("جارٍ التحقق من المصدر");
  try{
    const data=await loadEdition(key);mushaf=data;currentKey=key;
    $("reader-edition").textContent=EDITIONS[key].name;
    $("surah-select").disabled=false;
    $("surah-select").replaceChildren(...data.surahs.map(s=>{const o=document.createElement("option");o.value=s.number;o.textContent=s.number+" — "+s.name_ar;return o;}));
    setStatus("تم تحميل النص والتحقق من بيانات المصدر",true);
    renderSurah();$("search-results").replaceChildren();
  }catch(error){setStatus("لم يكتمل التحميل");$("reader-content").textContent=error.message;}
  finally{button.disabled=false;button.textContent="تحميل الرواية";}
}
function renderSurah(){
  if(!mushaf)return;
  const s=mushaf.surahs.find(x=>x.number===Number($("surah-select").value))||mushaf.surahs[0];
  const first=s.first_ayah,last=(mushaf.surahs[s.number]?.first_ayah??mushaf.ayah_starts.length)-1;
  const root=$("reader-content");root.replaceChildren();
  const heading=document.createElement("div");heading.className="surah-title";
  const h=document.createElement("h3");h.textContent=s.name_ar;const sub=document.createElement("span");sub.textContent=s.ayah_count+" آية · "+(s.revelation==="makki"?"مكية":"مدنية");
  heading.append(h,sub);root.append(heading);
  for(let i=first;i<=last;i++){
    const a=ayahRecord(mushaf,i),p=document.createElement("p");p.className="reader-ayah";
    for(const word of a.words){const span=document.createElement("span");span.className="reader-word";span.textContent=word+" ";p.append(span);}
    const badge=document.createElement("span");badge.className="ayah-number";badge.textContent=a.number;p.append(badge);root.append(p);
  }
  root.style.setProperty("--reader-size",$("font-size").value+"px");
}
function renderSearch(query,mode){
  const root=$("search-results");root.replaceChildren();
  if(!mushaf){root.textContent="حمّل الرواية أولاً حتى يكون العدّ من نصها المعتمد.";return;}
  const needle=searchKey(query);
  if(!needle){root.textContent="اكتب كلمة للبحث.";return;}
  const matches=[];
  for(let i=0;i<mushaf.ayah_starts.length;i++){
    const a=ayahRecord(mushaf,i);let count=0;
    a.words.forEach((word,index)=>{const key=searchKey(word);if(mode==="exact"?key===needle:key.includes(needle))count++;});
    if(count)matches.push({ayah:a,count});
  }
  const occurrences=matches.reduce((n,x)=>n+x.count,0);
  const summary=document.createElement("div");summary.className="result-summary";
  const c1=document.createElement("div");c1.className="count-chip";c1.innerHTML="<b>"+occurrences+"</b> ورود للكلمة";
  const c2=document.createElement("div");c2.className="count-chip";c2.innerHTML="<b>"+matches.length+"</b> آية وردت فيها";
  const c3=document.createElement("div");c3.className="count-chip";c3.textContent=EDITIONS[currentKey].name;
  summary.append(c1,c2,c3);root.append(summary);
  if(!matches.length){const empty=document.createElement("div");empty.className="empty-state";empty.textContent="لم نعثر على تطابق في نص الرواية المحددة.";root.append(empty);return;}
  const list=document.createElement("div");list.className="result-list";
  for(const item of matches){
    const card=document.createElement("article");card.className="result-ayah";
    const meta=document.createElement("div");meta.className="result-meta";
    const where=document.createElement("span");where.textContent="سورة "+item.ayah.surah.name_ar+" · الآية "+item.ayah.number;
    const count=document.createElement("span");count.textContent=item.count+" تطابق";meta.append(where,count);
    const text=document.createElement("div");text.className="ayah-text";
    item.ayah.words.forEach(word=>{
      const span=document.createElement("span");span.textContent=word+" ";
      const key=searchKey(word);
      if(mode==="exact"?key===needle:key.includes(needle)){const mark=document.createElement("mark");mark.textContent=word;span.replaceChildren(mark);}
      text.append(span);
    });
    card.append(meta,text);list.append(card);
  }
  root.append(list);
}
$("load-edition").addEventListener("click",activateEdition);
$("surah-select").addEventListener("change",renderSurah);
$("font-size").addEventListener("input",()=>{if(mushaf)$("reader-content").style.setProperty("--reader-size",$("font-size").value+"px");});
$("search-form").addEventListener("submit",event=>{event.preventDefault();renderSearch($("search-input").value,$("match-mode").value);});
$("edition").addEventListener("change",()=>{const e=EDITIONS[$("edition").value];if(e)$("reader-edition").textContent=e.name;});
activateEdition();