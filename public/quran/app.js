const EDITIONS={
  hafs:{name:"حفص عن عاصم",key:"hafs"},shubah:{name:"شعبة عن عاصم",key:"shubah"},
  warsh:{name:"ورش عن نافع",key:"warsh"},qalun:{name:"قالون عن نافع",key:"qalun"},
  duri:{name:"الدوري عن أبي عمرو",key:"duri"},susi:{name:"السوسي عن أبي عمرو",key:"susi"},
  bazzi:{name:"البزي عن ابن كثير",key:"bazzi"}
};
const DATA_ROOT="./data/editions/";
const START_URL="./data/hafs-start.json?v=20261222-0255";
const MORPH_URL="./data/morph-index-hafs.json?v=20261222-0255";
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
  const data=await fetchJsonRetry(DATA_ROOT+key+".json?v=20261222-0255");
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
function readerSettings(){
  return {
    waqf:$("show-waqf")?.checked??true,
    sajdah:$("show-sajdah")?.checked??true,
    divisions:$("show-divisions")?.checked??true,
    rubu:$("show-rubu")?.checked??false,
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
    const a=ayahRecord(mushaf,i),p=document.createElement("p");p.className="reader-ayah";p.id="reader-ayah-"+i;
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
      if(settings.highlightAllah&&normalized.includes("الله"))span.classList.add("highlight-allah");
      if(custom&&normalized===custom){span.classList.add("highlight-custom");span.style.setProperty("--custom-highlight",settings.customColor);}
      span.textContent=word;p.append(span);
      for(const mark of marks)if(mark.side==="after")appendMark(p,mark);
      p.append(document.createTextNode(" "));
    });
    const badge=document.createElement("span");badge.className="ayah-number";badge.textContent=a.number;p.append(badge);root.append(p);
  }
  root.style.setProperty("--reader-size",$("font-size").value+"px");
  root.style.setProperty("--quran-font",JSON.stringify(data.font?.family||"Amiri"));
}
function showResults(matches,query,mode,sourceLabel){
  const root=$("search-results");root.replaceChildren();lastMatches=matches;lastQuery=query;lastSource=sourceLabel;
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
  if(!matches.length){const empty=document.createElement("div");empty.className="empty-state";empty.textContent="لم نعثر على تطابق في النص أو الفهرس المحدد.";root.append(empty);return;}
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
async function renderSearch(query,mode){
  const root=$("search-results");root.replaceChildren();
  if(!mushaf){root.textContent="يُحمَّل المصحف كاملاً الآن…";await ensureFullEdition();}
  if(!mushaf){root.textContent="تعذر تحميل الرواية لضعف الاتصال؛ أعد المحاولة.";return;}
  const needle=searchKey(query),surahFilter=Number($("surah-filter").value)||0;
  if(!query.trim()){root.textContent="اكتب كلمة للبحث.";return;}
  if(mode==="query"){
    try{
      const core=await import("./research-core.js?v=20261222-0255");
      const morph=currentKey==="hafs"?await loadMorphology().catch(()=>null):null;
      const verses=[];for(let i=0;i<mushaf.ayah_starts.length;i++){const a=ayahRecord(mushaf,i);verses.push({ref:a.surah.number+":"+a.number,surah:a.surah,number:a.number,start:a.start,words:a.words,text:a.words.join(" ")})}
      const result=core.searchVerses(verses,morph,query);
      const matches=result.hits.filter(h=>!surahFilter||h.verse.surah.number===surahFilter).map(h=>{const a=ayahRecord(mushaf,verses.findIndex(v=>v.ref===h.verse.ref));return{ayah:a,wordIndexes:h.indexes.map(i=>a.start+i)}});
      showResults(matches,query,mode,"استعلام موحد · "+result.counts.occurrences+" ورود في "+result.counts.verses+" آية"+(result.warnings.length?" · "+result.warnings.join(" "):""));
    }catch(error){root.textContent=userError(error);}
    return;
  }
  if(["lemma","root"].includes(mode)){
    if(currentKey!=="hafs"){root.textContent="البحث الصرفي غير متاح لهذه الرواية حالياً؛ اختر البحث الحرفي أو حمّل حفص.";return;}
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
      showResults(groupGlobalWordIndexes(indexes,surahFilter),query,mode,sourceLabel);
    }catch(error){root.textContent=userError(error);}
    return;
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
  showResults(matches,query,mode,EDITIONS[currentKey].name);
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
try{const savedQuery=localStorage.getItem("mishkat-last-query");if(savedQuery)$("search-input").value=savedQuery;const savedMode=localStorage.getItem("mishkat-last-mode");if(savedMode)$("match-mode").value=savedMode;}catch{}
let searchTimer=null;
$("search-input").addEventListener("input",()=>{try{localStorage.setItem("mishkat-last-query",$("search-input").value)}catch{}clearTimeout(searchTimer);if($("search-input").value.trim().length>=2)searchTimer=setTimeout(()=>renderSearch($("search-input").value,$("match-mode").value),600);});
$("match-mode").addEventListener("change",()=>{try{localStorage.setItem("mishkat-last-mode",$("match-mode").value)}catch{}});
$("edition").addEventListener("change",()=>{const e=EDITIONS[$("edition").value];if(e)$("reader-edition").textContent=e.name;});
$("edition").value="hafs";{const h=$("highlight-allah");if(h)h.checked=true;}activateEdition();

window.MishkatData={getMushaf:()=>mushaf,getMorphology:()=>morphData,loadMorphology,loadEdition,getEditions:()=>EDITIONS,getCurrentKey:()=>currentKey,search:(query,mode)=>renderSearch(query,mode)};
