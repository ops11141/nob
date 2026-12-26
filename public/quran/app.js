const EDITIONS={
  hafs:{name:"حفص عن عاصم",key:"hafs"},shubah:{name:"شعبة عن عاصم",key:"shubah"},
  warsh:{name:"ورش عن نافع",key:"warsh"},qalun:{name:"قالون عن نافع",key:"qalun"},
  duri:{name:"الدوري عن أبي عمرو",key:"duri"},susi:{name:"السوسي عن أبي عمرو",key:"susi"},
  bazzi:{name:"البزي عن ابن كثير",key:"bazzi"}
};
const DATA_ROOT="./data/editions/";
const START_URL="./data/hafs-start.json?v=20261222-1850";
const MORPH_URL="./data/morph-index-hafs.json?v=20261222-1850";
const $=id=>document.getElementById(id);
let mushaf=null,partialData=null,pendingFull=null,morphData=null,currentKey="hafs",cache={},lastMatches=[],lastQuery="",lastSource="",relatedIndex=null;
const markPattern=/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g;
function searchKey(value){
  return value.normalize("NFC").replace(/([ٱا])ل[ً-ٕ]*ّي/g,"$1للي").replace(markPattern,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ـ/g,"").trim();
}
function stripBwVowels(value){return value.replace(/[aiuFNK~o]/g,"");}
const BW={
  "ء":"'","ا":"A","ب":"b","ت":"t","ث":"v","ج":"j","ح":"H","خ":"x","د":"d","ذ":"*","ر":"r","ز":"z","س":"s","ش":"$","ص":"S","ض":"D","ط":"T","ظ":"Z","ع":"E","غ":"g","ف":"f","ق":"q","ك":"k","ل":"l","م":"m","ن":"n","ه":"h","و":"w","ي":"y","ى":"Y","ة":"p","ؤ":"&","ئ":"}","أ":">","إ":"<","آ":"|","ٱ":"{"
};
function arabicToBwConsonants(value){
  const normalized=value.normalize("NFC").replace(markPattern,"").replace(/[\u0640]/g,"");
  return [...normalized].map(ch=>BW[ch]??"").join("").replace(/[aiuFNK~o]/g,"");
}
const BW_ARABIC={"'":"ء",A:"ا",b:"ب",t:"ت",v:"ث",j:"ج",H:"ح",x:"خ",d:"د","*":"ذ",r:"ر",z:"ز",s:"س","$":"ش",S:"ص",D:"ض",T:"ط",Z:"ظ",E:"ع",g:"غ",f:"ف",q:"ق",k:"ك",l:"ل",m:"م",n:"ن",h:"ه",w:"و",y:"ي",Y:"ى",p:"ة","&":"ؤ","}":"ئ",">":"أ","<":"إ","|":"آ","{":"ٱ",a:"\u064E",i:"\u0650",u:"\u064F",F:"\u064B",N:"\u064C",K:"\u064D","~":"\u0651","`":"\u0670","^":"\u0653",o:"\u0652","#":"ء"};
function bwToArabic(code){const text=String(code??"");if(!/[A-Za-z$*{}<>|&~`#]/.test(text))return text;return [...text].map(ch=>BW_ARABIC[ch]??"").join("")}
function userError(error){
  const raw=String(error?.message||error||"");
  if(!/[\u0600-\u06FF]/.test(raw))return "حدث خطأ غير متوقع؛ أعد المحاولة.";
  const cleaned=raw.replace(/https?:\/\/\S+/g,"").replace(/[A-Za-z][A-Za-z0-9_.-]*/g,"").replace(/\(\s*\)/g,"").replace(/\s{2,}/g," ").replace(/\s+([،؛:.])/g,"$1").trim();
  return cleaned||"حدث خطأ غير متوقع؛ أعد المحاولة.";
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
function ayahIndexForWord(data,wordIndex){
  let lo=0,hi=data.ayah_starts.length-1;
  while(lo<=hi){const mid=(lo+hi)>>1;if(data.ayah_starts[mid]<=wordIndex)lo=mid+1;else hi=mid-1;}
  return Math.max(0,hi);
}
const CACHE_NAME="mishkat-texts-20261222-0250";
async function fetchJsonRetry(url){
  try{
    const store=await caches.open(CACHE_NAME),hit=await store.match(url,{ignoreSearch:true});
    if(hit)return await hit.json();
  }catch{}
  let lastError=null;
  for(let attempt=0;attempt<4;attempt++){
    try{
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);
      const response=await fetch(url,{signal:controller.signal});
      clearTimeout(timer);
      if(!response.ok)throw new Error("تعذر الوصول إلى ملف الرواية");
      try{const store=await caches.open(CACHE_NAME);await store.put(url,response.clone());}catch{}
      return await response.json();
    }catch(error){
      lastError=error;
      if(attempt<3)await new Promise(resolve=>setTimeout(resolve,1200*(attempt+1)));
    }
  }
  throw lastError||new Error("تعذر تحميل الرواية");
}
async function loadEdition(key){
  if(cache[key])return cache[key];
  const data=await fetchJsonRetry(DATA_ROOT+key+".json?v=20261222-1850");
  if(data.format!=="quran-mushaf"||!Array.isArray(data.words)||!Array.isArray(data.ayah_starts)||!Array.isArray(data.surahs))throw new Error("بنية ملف النص لا تطابق المخطط المتوقع.");
  if(!data.provenance?.text?.sha256)throw new Error("ملف الرواية لا يحتوي على بصمة مصدر؛ أوقفنا التحميل احتياطياً.");
  cache[key]=data;return data;
}
async function loadMorphology(){
  if(morphData)return morphData;
  const data=await fetchJsonRetry(MORPH_URL);
  if(data.format!=="quran-morph-index"||data.version!=="0.4"||data.baseEdition!=="hafs"||!data.lemmaIndex||!data.rootIndex)throw new Error("تعذر التحقق من فهرس التحليل الصرفي.");
  morphData=data;return data;
}
function setStatus(text,isReady=false){$("edition-status").textContent=text;$("edition-status").classList.toggle("ready",isReady)}
function setMorphOptions(){
  const supported=currentKey==="hafs";
  for(const value of ["lemma","root"]){const option=$("match-mode").querySelector('option[value="'+value+'"]');option.disabled=!supported;}
  if(!supported && ["lemma","root"].includes($("match-mode").value))$("match-mode").value="exact";
}
function fillSurahLists(data){
  $("surah-select").disabled=false;
  const current=$("surah-select").value;
  $("surah-select").replaceChildren(...data.surahs.map(s=>{const o=document.createElement("option");o.value=s.number;o.textContent=s.number+" — "+s.name_ar;return o;}));
  if(current)$("surah-select").value=current;
  const filter=$("surah-filter");filter.replaceChildren(new Option("كل السور","0"),...data.surahs.map(s=>new Option(s.number+" — "+s.name_ar,String(s.number))));
}
function showLoadError(){
  setStatus("لم يكتمل التحميل لضعف الاتصال");
  const root=$("reader-content");root.replaceChildren();
  const box=document.createElement("div");box.className="empty-state";
  const text=document.createElement("p");text.textContent="تعذر تحميل الرواية بسبب ضعف الاتصال. أعد المحاولة وسنكمل من جديد.";
  const retry=document.createElement("button");retry.type="button";retry.className="button gold";retry.textContent="إعادة المحاولة";
  retry.addEventListener("click",()=>activateEdition());
  box.append(text,retry);root.append(box);
}
async function activateEdition(){
  const key=$("edition").value,button=$("load-edition");
  button.disabled=true;button.textContent="جارٍ التحميل…";
  const highlight=$("highlight-allah");if(highlight)highlight.checked=true;
  try{
    if(key==="hafs"&&!mushaf&&!partialData){
      setStatus("جارٍ تحميل رواية حفص تلقائياً…");
      try{
        const startData=await fetchJsonRetry(START_URL);
        if(Array.isArray(startData.words)&&Array.isArray(startData.surahs)){
          partialData=startData;currentKey="hafs";
          $("reader-edition").textContent=EDITIONS.hafs.name;
          fillSurahLists(startData);setMorphOptions();renderSurah();
          setStatus("الفاتحة جاهزة، ويُحمَّل بقية المصحف في الخلفية…");
        }
      }catch{}
    }else setStatus("جارٍ التحقق من المصدر");
    pendingFull=loadEdition(key);
    const data=await pendingFull;
    mushaf=data;partialData=null;currentKey=key;relatedIndex=null;
    $("reader-edition").textContent=EDITIONS[key].name;
    fillSurahLists(data);setMorphOptions();
    setStatus("تم تحميل النص والتحقق من بيانات المصدر",true);
    renderSurah();$("search-results").replaceChildren();
    window.dispatchEvent(new Event("mishkat:data-ready"));
  }catch(error){showLoadError();}
  finally{button.disabled=false;button.textContent="تحميل الرواية";}
}
async function ensureFullEdition(){
  if(mushaf)return mushaf;
  if(pendingFull){try{await pendingFull;}catch{}}
  if(!mushaf)await activateEdition();
  return mushaf;
}
// divine-name-highlight:start
// تمييز ألفاظ تشير إلى الله جل جلاله فقط: الله والرحمن ورب وإله بمشتقاتها،
// مع استثناء المواضع التي تشير لغيره (ربك عند الملك، إلهك العجل، إلهه هواه، إلهًا آخر...).
function isDivineName(normalized,nextNormalized,surah,ayah){
  const w=normalized,next=nextNormalized||"";
  if(/^(?:[وفبتل]?الله|و?لله|اللهم|واللهم|فاللهم)$/.test(w))return true;
  if(/^(?:[وفبل]?الرحمن|للرحمن)$/.test(w))return true;
  if(/^[وف]?[بل]?رب(?:ك|كم|كما|كن|نا|ه|ها|هم|هما|هن|ي)?$/.test(w)){
    if(surah===12&&(ayah===42||ayah===50))return false; // ربك: الملك في يوسف
    if(surah===79&&ayah===24)return false; // ربكم الأعلى: قول فرعون
    return true;
  }
  if(/^[وف]?[بل]?(?:ال)?اله(?:ك|كم|كما|كن|نا|ه|ها|هم|هما|هن|ي|ا)?$/.test(w)){
    if(surah===20&&ayah===97)return false; // إلهك: العجل
    if((surah===25&&ayah===43)||(surah===45&&ayah===23))return false; // إلهه هواه
    if(surah===7&&ayah===138)return false; // اجعل لنا إلهًا كما لهم آلهة
    if(["اخر","ءاخر","غير","غيره","من"].includes(next))return false; // إلهًا آخر / إله غيره / إلهًا من دون الله
    return true;
  }
  return false;
}
// divine-name-highlight:end
function readerSettings(){
  return {
    waqf:$("show-waqf")?.checked??true,
    sajdah:$("show-sajdah")?.checked??true,
    divisions:$("show-divisions")?.checked??true,
    rubu:$("show-rubu")?.checked??true,
    highlightAllah:$("highlight-allah")?.checked??true,
    customWord:searchKey($("custom-highlight-word")?.value||""),
    customColor:$("custom-highlight-color")?.value||"#d8b66b"
  };
}
function bindReaderOptions(){
  const controls=["show-waqf","show-sajdah","show-divisions","show-rubu","highlight-allah","custom-highlight-word","custom-highlight-color"];
  for(const id of controls){
    const element=$(id);if(!element)continue;
    const event=element.tagName==="INPUT"&&element.type==="text"?"input":"change";
    element.addEventListener(event,()=>{if(mushaf)renderSurah();});
  }
}
function renderSurah(){
  const data=mushaf||partialData;
  if(!data)return;
  const s=data.surahs.find(x=>x.number===Number($("surah-select").value))||data.surahs[0];
  if(!mushaf&&s.number!==1){
    const root=$("reader-content");root.replaceChildren();
    const box=document.createElement("div");box.className="empty-state";box.textContent="يُحمَّل بقية المصحف الآن، وستظهر السورة فور اكتماله…";root.append(box);
    ensureFullEdition().then(()=>{if(mushaf)renderSurah();});
    return;
  }
  const first=s.first_ayah,last=(data.surahs[s.number]?.first_ayah??data.ayah_starts.length)-1;
  const root=$("reader-content");root.replaceChildren();
  const heading=document.createElement("div");heading.className="surah-title";
  const h=document.createElement("h3");h.textContent=s.name_ar;const sub=document.createElement("span");sub.textContent=s.ayah_count+" آية · "+(s.revelation==="makki"?"مكية":"مدنية");
  heading.append(h,sub);root.append(heading);
  const settings=readerSettings(),markMap=new Map();
  if(Array.isArray(data.marks)&&Array.isArray(data.mark_types)){
    for(const entry of data.marks){
      if(!Array.isArray(entry)||entry.length<2)continue;
      const [wordIndex,typeIndex]=entry,type=data.mark_types[typeIndex];
      if(!type||!Number.isInteger(wordIndex))continue;
      if(!markMap.has(wordIndex))markMap.set(wordIndex,[]);
      markMap.get(wordIndex).push(type);
    }
  }
  const divisionMap=new Map();
  const addDivision=(indexes,label)=>{if(!Array.isArray(indexes))return;indexes.forEach((wi,i)=>{if(!Number.isInteger(wi))return;if(!divisionMap.has(wi))divisionMap.set(wi,[]);divisionMap.get(wi).push(label+" "+(i+1));});};
  if(settings.divisions){
    addDivision(data.juz_starts,"الجزء");
    addDivision(data.hizb_starts,"الحزب");
  }
  if(settings.rubu){
    addDivision(data.rubu_al_hizb_starts,"ربع الحزب");
    addDivision(data.thumn_starts,"ثمن الحزب");
  }
  const appendMark=(parent,mark)=>{
    const isDivision=mark.kind==="division";
    const isWaqf=["waqf","sah"].includes(mark.kind);
    const isSajdah=["sajdah","sajdah_line"].includes(mark.kind);
    if((isDivision&&!settings.divisions)||(isWaqf&&!settings.waqf)||(isSajdah&&!settings.sajdah)||(!isDivision&&!isWaqf&&!isSajdah))return;
    const sign=document.createElement("span");
    sign.className="quran-mark "+(isDivision?"division-mark":isSajdah?"sajdah-mark":"waqf-mark");
    sign.textContent=mark.sign;
    sign.setAttribute("aria-label",isDivision?"علامة تقسيم":isSajdah?"علامة سجدة":"علامة وقف");
    parent.append(sign);
  };
  for(let i=first;i<=last;i++){
    const a=ayahRecord(mushaf,i),p=document.createElement("p");p.className="reader-ayah";p.id="reader-ayah-"+i;p.dataset.surah=a.surah.number;p.dataset.ayah=a.number;
    a.words.forEach((word,offset)=>{
      const wi=a.start+offset,divisionNames=divisionMap.get(wi);
      if(divisionNames?.length){
        const division=document.createElement("span");division.className="division-label";
        division.textContent=divisionNames.join(" · ");p.append(division);
      }
      const marks=markMap.get(wi)||[];
      for(const mark of marks)if(mark.side==="before")appendMark(p,mark);
      const span=document.createElement("span");span.className="reader-word";
      const normalized=searchKey(word),custom=settings.customWord||"";
      if(settings.highlightAllah&&isDivineName(normalized,searchKey(a.words[offset+1]||""),a.surah.number,a.number))span.classList.add("highlight-allah");
      if(custom&&normalized===custom){span.classList.add("highlight-custom");span.style.setProperty("--custom-highlight",settings.customColor);}
      span.textContent=word;p.append(span);
      for(const mark of marks)if(mark.side==="after")appendMark(p,mark);
      p.append(document.createTextNode(" "));
    });
    const badge=document.createElement("span");badge.className="ayah-number";badge.textContent=a.number;p.append(badge);
    const listen=document.createElement("button");listen.type="button";listen.className="ayah-listen";listen.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';listen.title="استمع لهذه الآية وحدها";listen.setAttribute("aria-label","استمع لآية "+a.number+" من سورة "+a.surah.name_ar);
    listen.addEventListener("click",()=>document.dispatchEvent(new CustomEvent("mishkat:listen-ayah",{detail:{surah:a.surah.number,ayah:a.number}})));
    p.append(listen);root.append(p);
  }
  root.style.setProperty("--reader-size",$("font-size").value+"px");
  root.style.setProperty("--quran-font",JSON.stringify(data.font?.family||"Amiri"));
}
function showResults(matches,query,mode,sourceLabel,rootEl){
  const root=rootEl||$("search-results");root.replaceChildren();lastMatches=matches;lastQuery=query;lastSource=sourceLabel;
  const occurrences=matches.reduce((n,x)=>n+x.wordIndexes.length,0);const surahCount=new Set(matches.map(x=>x.ayah.surah.number)).size;
  const summary=document.createElement("div");summary.className="result-summary";
  const c1=document.createElement("div");c1.className="count-chip";c1.innerHTML="<b>"+occurrences+"</b> كلمة مطابقة";
  const c2=document.createElement("div");c2.className="count-chip";c2.innerHTML="<b>"+matches.length+"</b> آية وردت فيها";
  const c3=document.createElement("div");c3.className="count-chip";c3.textContent=sourceLabel;
  const c4=document.createElement("div");c4.className="count-chip";c4.innerHTML="<b>"+surahCount+"</b> سورة";summary.append(c1,c2,c4,c3);root.append(summary);
  if(matches.length){
    const toolbar=document.createElement("div");toolbar.className="result-tools";
    const copy=document.createElement("button");copy.type="button";copy.className="tool-button";copy.textContent="نسخ الآيات مع مواضعها";
    copy.addEventListener("click",async()=>{const value=lastMatches.map(x=>"﴿"+x.ayah.words.join(" ")+"﴾ ("+x.ayah.surah.name_ar+" "+x.ayah.number+")").join("\n\n");try{await navigator.clipboard.writeText(value);copy.textContent="تم نسخ المواضع";}catch{copy.textContent="تعذر النسخ";}});
    const copyText=document.createElement("button");copyText.type="button";copyText.className="tool-button";copyText.textContent="نسخ الآيات بالنص";
    copyText.addEventListener("click",async()=>{const value=lastMatches.map(x=>x.ayah.words.join(" ")+"\n("+x.ayah.surah.name_ar+" "+x.ayah.number+")").join("\n\n");try{await navigator.clipboard.writeText(value);copyText.textContent="تم نسخ الآيات";}catch{copyText.textContent="تعذر النسخ";}});
    const csv=document.createElement("button");csv.type="button";csv.className="tool-button";csv.textContent="تنزيل جدول النتائج";
    csv.addEventListener("click",()=>{const rows=[["السورة","رقم السورة","رقم الآية","النص","عدد التطابقات"],...lastMatches.map(x=>[x.ayah.surah.name_ar,x.ayah.surah.number,x.ayah.number,x.ayah.words.join(" "),x.wordIndexes.length])];const csvText="\uFEFF"+rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\r\n");const blob=new Blob([csvText],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="mishkat-search-results.csv";a.click();URL.revokeObjectURL(url);});
    const print=document.createElement("button");print.type="button";print.className="tool-button";print.textContent="طباعة النتائج";print.addEventListener("click",()=>window.print());
    toolbar.append(copy,copyText,csv,print);root.append(toolbar);
    const distribution=new Map();for(const x of matches){const k=x.ayah.surah.number;const v=distribution.get(k)||{name:x.ayah.surah.name_ar,count:0,occ:0};v.count++;v.occ+=x.wordIndexes.length;distribution.set(k,v);}
    const stats=document.createElement("details");stats.className="surah-distribution";const st=document.createElement("summary");st.textContent="التوزيع حسب السور ("+distribution.size+" سورة)";stats.append(st);
    const table=document.createElement("div");table.className="distribution-list";[...distribution.entries()].sort((a,b)=>a[0]-b[0]).forEach(([number,v])=>{const line=document.createElement("div");line.className="distribution-row";const name=document.createElement("span");name.textContent=v.name;const amount=document.createElement("b");amount.textContent=v.count+" آية · "+v.occ+" ورود";line.append(name,amount);table.append(line);});stats.append(table);root.append(stats);
  }
  if(!matches.length){const empty=document.createElement("div");empty.className="empty-state";empty.textContent="لم نعثر على تطابق في النص أو الفهرس المحدد.";root.append(empty);return matches;}
  const list=document.createElement("div");list.className="result-list";
  for(const item of matches){
    const card=document.createElement("article");card.className="result-ayah";
    const meta=document.createElement("div");meta.className="result-meta";
    const where=document.createElement("span");where.textContent="سورة "+item.ayah.surah.name_ar+" · الآية "+item.ayah.number;
    const count=document.createElement("span");count.textContent=item.wordIndexes.length+" تطابق";meta.append(where,count);
    const text=document.createElement("div");text.className="ayah-text";
    item.ayah.words.forEach((word,offset)=>{
      const globalIndex=item.ayah.start+offset,span=document.createElement("span");span.textContent=word+" ";
      if(item.wordIndexes.includes(globalIndex)){const mark=document.createElement("mark");mark.textContent=word;span.replaceChildren(mark);}
      text.append(span);
    });
    card.append(meta,text);
    const openReader=document.createElement("button");openReader.type="button";openReader.className="tool-button verse-open";openReader.textContent="فتح موضع الآية في المصحف";
    openReader.addEventListener("click",()=>{$("surah-select").value=item.ayah.surah.number;renderSurah();document.getElementById("reader-ayah-"+item.ayah.index)?.scrollIntoView({behavior:"smooth",block:"center"});});
    card.append(openReader);
    const related=document.createElement("details");related.className="related-verses";
    const relatedTitle=document.createElement("summary");relatedTitle.textContent="آيات متشابهة لفظياً";related.append(relatedTitle);
    let relatedLoaded=false;
    related.addEventListener("toggle",()=>{
      if(!related.open||relatedLoaded)return;relatedLoaded=true;
      if(!relatedIndex){
        relatedIndex=new Map();
        for(let ai=0;ai<mushaf.ayah_starts.length;ai++){
          const verse=ayahRecord(mushaf,ai),unique=new Set(verse.words.map(searchKey).filter(w=>w.length>2));
          for(const word of unique){if(!relatedIndex.has(word))relatedIndex.set(word,[]);relatedIndex.get(word).push(ai);}
        }
      }
      const stop=new Set(["الذي","التي","هذا","هذه","ذلك","تلك","من","في","على","الى","عن","ما","لا","ان","هو","هي","كان","قال","ثم","قد","يا"]);
      const base=new Set(item.ayah.words.map(searchKey).filter(w=>w.length>2&&!stop.has(w))),scores=new Map();
      for(const word of base)for(const ai of (relatedIndex.get(word)||[])){if(ai!==item.ayah.index)scores.set(ai,(scores.get(ai)||0)+1);}
      const ranked=[...scores].filter(([,score])=>score>=2).sort((a,b)=>b[1]-a[1]).slice(0,4);
      const body=document.createElement("div");body.className="related-body";
      ranked.forEach(([ai,score])=>{const candidate=ayahRecord(mushaf,ai),block=document.createElement("div");block.className="related-item";const label=document.createElement("b");label.textContent="سورة "+candidate.surah.name_ar+" · الآية "+candidate.number+" · "+score+" ألفاظ مشتركة";const verse=document.createElement("p");verse.textContent=candidate.words.join(" ");block.append(label,verse);body.append(block);});
      if(!body.childNodes.length){const note=document.createElement("p");note.textContent="لم يظهر تطابق لفظي كافٍ. هذا الربط لفظي أولي وليس حكماً على التشابه في المعنى.";body.append(note);}related.append(body);
    });
    card.append(related);list.append(card);
  }
  root.append(list);
  return matches;
}
function groupGlobalWordIndexes(indexes,surahFilter=0){
  const grouped=new Map();
  for(const wordIndex of indexes){
    const ayahIndex=ayahIndexForWord(mushaf,wordIndex);
    if(surahFilter&&surahForAyah(mushaf,ayahIndex).number!==surahFilter)continue;
    if(!grouped.has(ayahIndex))grouped.set(ayahIndex,new Set());
    grouped.get(ayahIndex).add(wordIndex);
  }
  return [...grouped.entries()].sort((a,b)=>a[0]-b[0]).map(([index,set])=>({ayah:ayahRecord(mushaf,index),wordIndexes:[...set].sort((a,b)=>a-b)}));
}
async function renderQuranSearch(query,mode,rootEl){
  const root=rootEl||$("search-results");root.replaceChildren();
  if(!mushaf){root.textContent="يُحمَّل المصحف كاملاً الآن…";await ensureFullEdition();}
  if(!mushaf){root.textContent="تعذر تحميل الرواية لضعف الاتصال؛ أعد المحاولة.";return [];}
  const needle=searchKey(query),surahFilter=Number($("surah-filter").value)||0;
  if(!query.trim()){root.textContent="اكتب كلمة للبحث.";return [];}
  if(mode==="query"){
    try{
      const core=await import("./research-core.js?v=20261222-1850");
      const morph=currentKey==="hafs"?await loadMorphology().catch(()=>null):null;
      const verses=[];for(let i=0;i<mushaf.ayah_starts.length;i++){const a=ayahRecord(mushaf,i);verses.push({ref:a.surah.number+":"+a.number,surah:a.surah,number:a.number,start:a.start,words:a.words,text:a.words.join(" ")})}
      const result=core.searchVerses(verses,morph,query);
      const matches=result.hits.filter(h=>!surahFilter||h.verse.surah.number===surahFilter).map(h=>{const a=ayahRecord(mushaf,verses.findIndex(v=>v.ref===h.verse.ref));return{ayah:a,wordIndexes:h.indexes.map(i=>a.start+i)}});
      return showResults(matches,query,mode,"استعلام موحد · "+result.counts.occurrences+" ورود في "+result.counts.verses+" آية"+(result.warnings.length?" · "+result.warnings.join(" "):""),root);
    }catch(error){root.textContent=userError(error);return [];}
  }
  if(["lemma","root"].includes(mode)){
    if(currentKey!=="hafs"){root.textContent="البحث الصرفي غير متاح لهذه الرواية حالياً؛ اختر البحث الحرفي أو حمّل حفص.";return [];}
    root.textContent="جارٍ تحميل فهرس التحليل الصرفي…";
    try{
      const morph=await loadMorphology(),bw=arabicToBwConsonants(query);
      let indexes=[],sourceLabel=mode==="root"?"الجذر · الفهرس الصرفي القرآني":"اللِّمّة · الفهرس الصرفي القرآني";
      if(mode==="root"){
        const namedRoots={"محمد":"Hmd","احمد":"Hmd"};
        let resolved=namedRoots[searchKey(query)]||bw;
        // استنتاج الجذر تلقائياً من كلمة قرآنية مكتوبة: نطابق الكلمة مع ألفاظ المصحف،
        // ثم نقرأ الجذر المسجل صرفياً لذلك الموضع، بدلاً من مطالبة المستخدم بكتابة الجذر.
        if(!morph.rootIndex[resolved]){
          const matchingWordIndexes=[];
          for(let wi=0;wi<mushaf.words.length;wi++){
            if(searchKey(mushaf.words[wi]).includes(needle))matchingWordIndexes.push(wi);
          }
          const inferredRoots=new Set();
          if(matchingWordIndexes.length){
            const matched=new Set(matchingWordIndexes);
            for(const [root,wordIndexes] of Object.entries(morph.rootIndex)){
              if(wordIndexes.some(index=>matched.has(index)))inferredRoots.add(root);
            }
          }
          if(inferredRoots.size===1){
            resolved=[...inferredRoots][0];
            sourceLabel="الجذر المستنتج: "+bwToArabic(resolved)+" · الفهرس الصرفي القرآني";
          }else if(inferredRoots.size>1){
            indexes=[...new Set([...inferredRoots].flatMap(root=>morph.rootIndex[root]||[]))].sort((a,b)=>a-b);
            sourceLabel="جذور محتملة متعددة: "+[...inferredRoots].map(bwToArabic).join("، ")+" · الفهرس الصرفي القرآني";
          }
        }
        if(!indexes.length)indexes=morph.rootIndex[resolved]||[];
      }else{
        const keys=Object.keys(morph.lemmaIndex).filter(key=>stripBwVowels(key)===bw);
        indexes=[...new Set(keys.flatMap(key=>morph.lemmaIndex[key]))].sort((a,b)=>a-b);
      }
      // إذا لم ينتج البحث الصرفي مدخلاً، لا نُسقط الكلمة من النتائج:
      // نرجع إلى مطابقة نصية جزئية بعد إزالة التشكيل، مثل «سامر» ← «سامراً».
      if(!indexes.length){
        const fallback=[];
        for(let ai=0;ai<mushaf.ayah_starts.length;ai++){
          const verse=ayahRecord(mushaf,ai);
          if(surahFilter&&verse.surah.number!==surahFilter)continue;
          verse.words.forEach((word,offset)=>{if(searchKey(word).includes(needle))fallback.push(verse.start+offset);});
        }
        indexes=fallback;
        sourceLabel="مطابقة نصية احتياطية · بعد إزالة التشكيل";
      }
      return showResults(groupGlobalWordIndexes(indexes,surahFilter),query,mode,sourceLabel,root);
    }catch(error){root.textContent=userError(error);return [];}
  }
  if(currentKey==="hafs"&&["exact","contains","phrase","all"].includes(mode)){
    try{
      const fast=await loadFastSearch();
      const workerMode=mode==="contains"?"root":mode;
      const found=await fast.searchQuran(
        {query,mode:workerMode,surah:surahFilter||undefined},
        {channel:"quran-page-quran"});
      const workerMatches=found.verses.map(v=>({
        ayah:ayahRecord(mushaf,v.index),wordIndexes:v.wordIndexes
      }));
      return showResults(workerMatches,query,mode,
        EDITIONS[currentKey].name+" · بحث في عامل خلفي",root);
    }catch(error){
      if(error.name==="AbortError"){root.textContent="أُلغي البحث.";return [];}
      // عند تعذر العامل نكمل بالبحث المحلي أدناه.
    }
  }
  const matches=[];
  const terms=needle.split(/\s+/).filter(Boolean);
  for(let i=0;i<mushaf.ayah_starts.length;i++){
    const a=ayahRecord(mushaf,i);if(surahFilter&&a.surah.number!==surahFilter)continue;
    const wordIndexes=[],keys=a.words.map(searchKey);
    if(mode==="phrase"&&terms.length>1){
      for(let at=0;at<=keys.length-terms.length;at++){
        if(terms.every((term,j)=>keys[at+j]===term))for(let j=0;j<terms.length;j++)wordIndexes.push(a.start+at+j);
      }
    }else if(mode==="all"&&terms.length>1){
      const found=terms.map(term=>keys.map((key,j)=>key===term?j:-1).filter(j=>j>=0));
      if(found.every(list=>list.length))for(const list of found)for(const j of list)wordIndexes.push(a.start+j);
    }else{
      a.words.forEach((word,offset)=>{const key=keys[offset];if((mode==="exact"||mode==="phrase"||mode==="all")?key===needle:key.includes(needle))wordIndexes.push(a.start+offset);});
    }
    if(wordIndexes.length)matches.push({ayah:a,wordIndexes:[...new Set(wordIndexes)].sort((x,y)=>x-y)});
  }
  return showResults(matches,query,mode,EDITIONS[currentKey].name,root);
}
/* البحث في السنة من صفحة القرآن، والصيغ والكلمات المشتركة بحسب النطاق المحدد */
const SUNNAH_STOP=new Set("في من إلى على عن أن إن ما لا لم لن هو هي كان كانت يكون التي الذي هذا هذه ذلك تلك مع عند بعد قبل بين غير كل أي يا لقد قد ثم أو أم بل لكن إذا إذ لما لو كي حتى عليه عليها إليه إليها منه منها فيه فيها به بها له لها وهو وهي فهو فهي وما ولا فلا إنما الله رسول النبي صلى وسلم حدثنا حدثني أخبرنا أخبرني أنبأنا سمعت قال يقول فقال قالت عنه عنها".split(" ").map(w=>sunnahKey(w)));
let sunnahGateLoading=null;const sunnahBookCache={};let searchSeq=0;
function sunnahKey(value){
  return String(value||"").normalize("NFKD").replace(/[ً-ٰٟۖ-ۭ]/g,"").replace(/[‎‏‪-‮⁦-⁩]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/ـ/g,"").trim();
}
function queryTermsOf(query,mode){
  let terms=sunnahKey(query).split(/\s+/).filter(Boolean);
  if(mode==="query"){
    terms=(sunnahKey(query).match(/[\u0621-\u064A]+/g)||[]).filter(w=>w.length>=2&&!["جذر","صيغة","سورة","اية","نطاق","مكي","مدني"].includes(w));
  }
  return terms;
}
function tokenMatchesQuery(token,terms,mode){
  const clean=String(token||"").replace(/[^\u0621-\u064Aً-ٰٟ]/g,"");
  if(!clean)return false;
  const key=sunnahKey(clean);
  if(["exact","phrase","all"].includes(mode))return terms.includes(key);
  const core=terms.join("");
  return core.length>0&&key.includes(core);
}
function textMatchesQuery(normText,terms,mode){
  if(!terms.length)return false;
  if(mode==="phrase")return normText.includes(terms.join(" "));
  if(mode==="exact")return normText.split(/\s+/).some(w=>w.replace(/[^\u0621-\u064A]/g,"")===terms.join(" "));
  if(mode==="all"||mode==="query")return terms.every(term=>normText.includes(term));
  return normText.includes(terms.join(""));
}
function loadFastSearch(){
  if(window.MishkatFastSearch)return Promise.resolve(window.MishkatFastSearch);
  if(!sunnahGateLoading){
    sunnahGateLoading=new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src="../../fast-search.js?v=20261226-fast1";
      script.onload=()=>window.MishkatFastSearch?resolve(window.MishkatFastSearch):reject(new Error("تعذر تحميل وحدة البحث السريع."));
      script.onerror=()=>reject(new Error("تعذر تحميل وحدة البحث السريع."));
      document.head.append(script);
    });
  }
  return sunnahGateLoading;
}
function appendPainted(parent,text,terms,mode){
  String(text).split(/(\s+)/).forEach(part=>{
    if(!part)return;
    if(part.trim()&&tokenMatchesQuery(part,terms,mode)){
      const mark=document.createElement("mark");mark.textContent=part;parent.append(mark);
    }else parent.append(document.createTextNode(part));
  });
}
function hadithSnippet(text,terms,mode){
  const words=String(text).split(/\s+/).filter(Boolean);
  const at=words.findIndex(w=>tokenMatchesQuery(w,terms,mode));
  if(at<0)return words.slice(0,18).join(" ")+"…";
  const a=Math.max(0,at-9),z=Math.min(words.length,at+10);
  return (a>0?"… ":"")+words.slice(a,z).join(" ")+(z<words.length?" …":"");
}
async function renderSunnahSearch(query,mode,rootEl,seq){
  const terms=queryTermsOf(query,mode);
  rootEl.replaceChildren();
  const status=document.createElement("p");status.className="muted";status.textContent="أبحث في فهرس الدواوين التسعة المضغوط داخل عامل خلفي…";rootEl.append(status);
  const fast=await loadFastSearch();
  const workerMode=["exact","phrase","all","query"].includes(mode)?mode:"root";
  const result=await fast.searchSunnah(
    {query,terms,mode:workerMode},{channel:"quran-page-sunnah"});
  const perBook=result.perBook.map(group=>({
    book:{id:group.bookId,name:group.bookName},hits:group.hits
  }));
  if(seq!==searchSeq)return perBook;
  rootEl.replaceChildren();
  const total=perBook.reduce((n,x)=>n+x.hits.length,0);
  const booksWith=perBook.filter(x=>x.hits.length).length;
  const summary=document.createElement("div");summary.className="result-summary";
  const c1=document.createElement("div");c1.className="count-chip";c1.innerHTML="<b>"+total+"</b> حديثًا وردت فيه";
  const c2=document.createElement("div");c2.className="count-chip";c2.innerHTML="<b>"+booksWith+" / 9</b> دواوين ظهرت فيها";
  summary.append(c1,c2);rootEl.append(summary);
  if(!total){
    const empty=document.createElement("div");empty.className="empty-state";empty.textContent="لم نعثر على تطابق في الدواوين التسعة.";rootEl.append(empty);
    return perBook;
  }
  for(const {book,hits} of perBook){
    if(!hits.length)continue;
    const heading=document.createElement("h3");heading.className="book-results-heading";
    heading.textContent=book.name+" · "+hits.length+" حديثًا"+(hits.length>100?" · تُعرض أول 100":"");
    rootEl.append(heading);
    for(const hit of hits.slice(0,100)){
      const card=document.createElement("details");card.className="result-hadith";
      const summaryEl=document.createElement("summary");
      const meta=document.createElement("div");meta.className="result-meta";
      const where=document.createElement("span");where.textContent=book.name+" · حديث "+hit.id;
      const kind=document.createElement("span");kind.textContent="حديث";meta.append(where,kind);
      const snippet=document.createElement("div");snippet.className="hadith-snippet";
      appendPainted(snippet,hadithSnippet(hit.text,terms,mode),terms,mode);
      const hint=document.createElement("div");hint.className="open-hint";hint.textContent="اضغط لفتح الحديث كاملًا";
      summaryEl.append(meta,snippet,hint);
      const full=document.createElement("div");full.className="hadith-full";
      appendPainted(full,hit.text,terms,mode);
      card.append(summaryEl,full);rootEl.append(card);
    }
  }
  return perBook;
}
function formsOfResults(quranMatches,perBook,terms,mode){
  const counts=new Map();
  const add=word=>{
    const clean=String(word||"").replace(/[^\u0621-\u064Aً-ٰٟ]/g,"");
    if(clean)counts.set(clean,(counts.get(clean)||0)+1);
  };
  for(const match of quranMatches)for(const wi of match.wordIndexes)add(mushaf.words[wi]);
  for(const {hits} of perBook)for(const hit of hits){
    for(const token of hit.text.split(/\s+/))if(tokenMatchesQuery(token,terms,mode))add(token);
  }
  return [...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],"ar"));
}
function sharedTokensOf(texts,terms,mode){
  const counts=new Map();
  for(const text of texts){
    const seen=new Set();
    for(const raw of sunnahKey(text).replace(/[^\u0621-\u064A\s]/g," ").split(/\s+/)){
      if(raw.length<3||SUNNAH_STOP.has(raw)||tokenMatchesQuery(raw,terms,mode))continue;
      seen.add(raw);
    }
    for(const word of seen)counts.set(word,(counts.get(word)||0)+1);
  }
  return counts;
}
function renderFormsAndShared(topEl,{inQuran,inSunnah,quranMatches,perBook,terms,mode}){
  topEl.replaceChildren();
  const hadithTotal=perBook.reduce((n,x)=>n+x.hits.length,0);
  const booksWith=perBook.filter(x=>x.hits.length).length;
  const forms=formsOfResults(inQuran?quranMatches:[],inSunnah?perBook:[],terms,mode);
  const summary=document.createElement("div");summary.className="result-summary scope-summary";
  if(inQuran){const c=document.createElement("div");c.className="count-chip";c.innerHTML="<b>"+quranMatches.length+"</b> آية في القرآن";summary.append(c);}
  if(inSunnah){
    const c=document.createElement("div");c.className="count-chip";c.innerHTML="<b>"+hadithTotal+"</b> حديثًا في السنة";summary.append(c);
    const c2=document.createElement("div");c2.className="count-chip";c2.innerHTML="<b>"+booksWith+" / 9</b> دواوين ظهرت فيها";summary.append(c2);
  }
  const cf=document.createElement("div");cf.className="count-chip";cf.innerHTML="<b>"+forms.length+"</b> صيغة وردت بها";summary.append(cf);
  topEl.append(summary);
  if(forms.length){
    const h=document.createElement("h3");h.className="forms-heading";h.textContent="الصيغ التي وردت بها";topEl.append(h);
    const sub=document.createElement("p");sub.className="forms-sub";
    sub.textContent="كما ظهرت في النصوص المحددة نفسها"+(forms.length>24?" · تُعرض أكثر 24 صيغة ورودًا":"")+"، والرقم عدد مرات ورود الصيغة.";
    topEl.append(sub);
    const chips=document.createElement("div");chips.className="forms-chips";
    for(const [form,count] of forms.slice(0,24)){
      const chip=document.createElement("span");chip.className="form-chip";chip.textContent=form+" ";
      const small=document.createElement("small");small.textContent=count;chip.append(small);chips.append(chip);
    }
    topEl.append(chips);
  }
  let shared=[],sharedTitle="",sharedSub="";
  if(inQuran&&inSunnah){
    const inVerses=new Set(sharedTokensOf(quranMatches.map(m=>m.ayah.words.join(" ")),terms,mode).keys());
    const hadithCounts=sharedTokensOf(perBook.flatMap(x=>x.hits.map(h=>h.text)),terms,mode);
    shared=[...hadithCounts.entries()].filter(([w])=>inVerses.has(w)).sort((a,b)=>b[1]-a[1]).slice(0,14);
    sharedTitle="ألفاظ مشتركة بين الآيات والأحاديث";
    sharedSub="كلمات ظهرت في آيات النتائج وتكررت في أحاديثها؛ الرقم عدد الأحاديث التي ظهرت فيها. هي جسر لفظي للنظر، لا حكم باتحاد المعنى.";
  }else if(inQuran){
    shared=[...sharedTokensOf(quranMatches.map(m=>m.ayah.words.join(" ")),terms,mode).entries()]
      .filter(([,n])=>quranMatches.length<2||n>=2).sort((a,b)=>b[1]-a[1]).slice(0,14);
    sharedTitle="ألفاظ متكررة في الآيات";
    sharedSub="كلمات تكررت في آيات النتائج؛ الرقم عدد الآيات التي ظهرت فيها.";
  }else if(inSunnah){
    shared=[...sharedTokensOf(perBook.flatMap(x=>x.hits.map(h=>h.text)),terms,mode).entries()]
      .filter(([,n])=>hadithTotal<2||n>=2).sort((a,b)=>b[1]-a[1]).slice(0,14);
    sharedTitle="ألفاظ متكررة في الأحاديث";
    sharedSub="كلمات تكررت في أحاديث النتائج؛ الرقم عدد الأحاديث التي ظهرت فيها.";
  }
  if(shared.length){
    const h=document.createElement("h3");h.className="forms-heading";h.textContent=sharedTitle;topEl.append(h);
    const sub=document.createElement("p");sub.className="forms-sub";sub.textContent=sharedSub;topEl.append(sub);
    const chips=document.createElement("div");chips.className="forms-chips";
    for(const [word,count] of shared){
      const chip=document.createElement("span");chip.className="form-chip";chip.textContent=word+" ";
      const small=document.createElement("small");small.textContent=count;chip.append(small);chips.append(chip);
    }
    topEl.append(chips);
  }
}
async function renderSearch(query,mode){
  const root=$("search-results"),seq=++searchSeq;
  const inQuran=$("search-in-quran")?.checked??true;
  const inSunnah=$("search-in-sunnah")?.checked??true;
  root.replaceChildren();
  if(!query.trim()){root.textContent="اكتب كلمة للبحث.";return;}
  if(!inQuran&&!inSunnah){root.textContent="اختر البحث في القرآن أو السنة أو كليهما، ثم اضغط «ابحث».";return;}
  const topEl=document.createElement("div");
  const status=document.createElement("p");status.className="muted";
  status.textContent=inQuran&&inSunnah?"جارٍ البحث في القرآن والسنة…":inQuran?"جارٍ البحث في القرآن…":"جارٍ البحث في السنة…";
  topEl.append(status);root.append(topEl);
  let quranSection=null,sunnahSection=null;
  if(inQuran){
    const h=document.createElement("h3");h.className="scope-heading";h.textContent="نتائج القرآن";root.append(h);
    quranSection=document.createElement("div");root.append(quranSection);
  }
  if(inSunnah){
    const h=document.createElement("h3");h.className="scope-heading";h.textContent="نتائج السنة";root.append(h);
    const sub=document.createElement("p");sub.className="scope-sub";sub.textContent="مرتبة بالدواوين التسعة ثم برقم الحديث، وكل حديث موثق باسم الكتاب ورقمه. اضغط أي حديث لفتحه كاملًا بسنده كما في المصدر.";root.append(sub);
    sunnahSection=document.createElement("div");root.append(sunnahSection);
  }
  let quranMatches=[],perBook=[];
  if(inQuran)quranMatches=await renderQuranSearch(query,mode,quranSection)||[];
  if(seq!==searchSeq)return;
  if(inSunnah){
    try{perBook=await renderSunnahSearch(query,mode,sunnahSection,seq);}
    catch(error){
      if(seq!==searchSeq)return;
      sunnahSection.replaceChildren();
      const empty=document.createElement("div");empty.className="empty-state";
      empty.textContent="تعذر إكمال البحث في السنة: "+userError(error);sunnahSection.append(empty);
    }
  }
  if(seq!==searchSeq)return;
  renderFormsAndShared(topEl,{inQuran,inSunnah,quranMatches,perBook,terms:queryTermsOf(query,mode),mode});
}
const PROPHET_NAMES={"آدم":["ادم"],"إدريس":["ادريس"],"نوح":["نوح"],"هود":["هود"],"صالح":["صالح"],"إبراهيم":["ابراهيم"],"لوط":["لوط"],"إسماعيل":["اسماعيل"],"إسحاق":["اسحاق"],"يعقوب":["يعقوب"],"يوسف":["يوسف"],"أيوب":["ايوب"],"شعيب":["شعيب"],"موسى":["موسي"],"هارون":["هارون"],"داود":["داود"],"سليمان":["سليمان"],"إلياس":["الياس"],"اليسع":["اليسع"],"يونس":["يونس"],"زكريا":["زكريا"],"يحيى":["يحيي"],"عيسى":["عيسي"],"محمد":["محمد","احمد"]};
function isProphetNameToken(word,aliases){
 let stem=searchKey(word);
 // يدعم الاسم منفرداً، وحروف العطف والجر، ونداء «يا» المتصل بالاسم.
 while(stem.length){
   if(aliases.includes(stem))return true;
   if(stem.startsWith("يا")&&aliases.includes(stem.slice(2)))return true;
   // ألف النداء الصغيرة قد تُحذف مع التشكيل فيبقى حرف الياء.
   if(stem.startsWith("ي")&&aliases.includes(stem.slice(1)))return true;
   if(/^[وفبكل]/.test(stem)){stem=stem.slice(1);continue;}
   break;
 }
 return false;
}
async function searchProphet(name){
 if(!mushaf){$("search-results").textContent="يُحمَّل المصحف كاملاً الآن…";await ensureFullEdition();}
 if(!mushaf){$("search-results").textContent="تعذر تحميل الرواية لضعف الاتصال؛ أعد المحاولة.";return;}
 const surahFilter=Number($("surah-filter").value)||0;
 const aliases=(PROPHET_NAMES[name]||[name]).map(searchKey),matches=[];
 for(let i=0;i<mushaf.ayah_starts.length;i++){
   const a=ayahRecord(mushaf,i);if(surahFilter&&a.surah.number!==surahFilter)continue;
   const wordIndexes=[];
   a.words.forEach((w,o)=>{if(isProphetNameToken(w,aliases))wordIndexes.push(a.start+o);});
   if(wordIndexes.length)matches.push({ayah:a,wordIndexes});
 }
 $("search-input").value=name;$("match-mode").value="exact";
 showResults(matches,name,"exact","مواضع الاسم صراحةً · "+EDITIONS[currentKey].name);
}
$("prophet-search").addEventListener("change",e=>{if(e.target.value)searchProphet(e.target.value);});
$("load-edition").addEventListener("click",activateEdition);
$("surah-select").addEventListener("change",renderSurah);
bindReaderOptions();
$("font-size").addEventListener("input",()=>{if(mushaf)$("reader-content").style.setProperty("--reader-size",$("font-size").value+"px");});
$("search-form").addEventListener("submit",event=>{event.preventDefault();renderSearch($("search-input").value,$("match-mode").value);});
for(const id of ["search-in-quran","search-in-sunnah"]){const el=$(id);if(el)el.addEventListener("change",()=>{if($("search-input").value.trim())renderSearch($("search-input").value,$("match-mode").value);});}
try{const savedQuery=localStorage.getItem("mishkat-last-query");if(savedQuery)$("search-input").value=savedQuery;const savedMode=localStorage.getItem("mishkat-last-mode");if(savedMode)$("match-mode").value=savedMode;}catch{}
let searchTimer=null;
$("search-input").addEventListener("input",()=>{try{localStorage.setItem("mishkat-last-query",$("search-input").value)}catch{}clearTimeout(searchTimer);if($("search-input").value.trim().length>=2)searchTimer=setTimeout(()=>renderSearch($("search-input").value,$("match-mode").value),600);});
$("match-mode").addEventListener("change",()=>{try{localStorage.setItem("mishkat-last-mode",$("match-mode").value)}catch{}});
$("edition").addEventListener("change",()=>{const e=EDITIONS[$("edition").value];if(e)$("reader-edition").textContent=e.name;});
$("edition").value="hafs";{const h=$("highlight-allah");if(h)h.checked=true;}activateEdition();

window.MishkatData={getMushaf:()=>mushaf,getMorphology:()=>morphData,loadMorphology,loadEdition,getEditions:()=>EDITIONS,getCurrentKey:()=>currentKey,search:(query,mode)=>renderSearch(query,mode)};
