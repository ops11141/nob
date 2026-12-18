const groups=[
{title:"اللغة والجذور",items:[["root","خريطة الجذور"],["lemma","اللِّمّة والصيغ"],["trace","مسار الكلمة"],["frequency","إحصاء الكلمات"],["cooccur","اقتران الكلمات"]]},
{title:"العلاقات اللفظية",items:[["phrase","البحث عن العبارات"],["related","الآيات المتقاربة لفظياً"],["compare","مقارنة السور"]]},
{title:"الحروف والأعداد",items:[["letters","إحصاء الحروف"],["abjad","حساب الجُمّل"],["muqattaat","الحروف المقطعة"],["numeric","اختبار الأنماط العددية"]]},
{title:"الاستكشاف",items:[["smart","المستكشف الذكي"],["story","مسار القصة القرآنية"],["discover","اكتشف بنفسك"],["editions","القراءات والروايات"],["saved","سجل الاكتشافات"]]}
];
const R=id=>document.getElementById(id), norm=s=>String(s||"").normalize("NFC").replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").trim();
const stop=new Set("من في على الى عن ما لا ان هو هي هم هن كان كانت ثم قد يا هذا هذه ذلك تلك الذي التي الذين".split(" "));
let chosen=null;
function api(){return window.MishkatData}
function mushaf(){return api()?.getMushaf?.()||null}
function verses(){
 const d=mushaf();if(!d)return[];let si=0;
 return d.ayah_starts.map((st,i)=>{while(si+1<d.surahs.length&&d.surahs[si+1].first_ayah<=i)si++;const en=d.ayah_starts[i+1]??d.words.length;return{index:i,start:st,end:en,number:i-d.surahs[si].first_ayah+1,surah:d.surahs[si],words:d.words.slice(st,en),text:d.words.slice(st,en).join(" ")}});
}
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function table(head,rows){const t=el("table","research-table"),h=el("thead"),hr=el("tr");head.forEach(x=>hr.append(el("th","",x)));h.append(hr);t.append(h);const b=el("tbody");rows.forEach(row=>{const r=el("tr");row.forEach(x=>r.append(el("td","",String(x))));b.append(r)});t.append(b);return t}
function out(title,desc){const o=R("research-output");o.replaceChildren(el("h3","research-result-title",title));if(desc)o.append(el("p","research-note",desc));return o}
function msg(s){const o=R("research-output");o.replaceChildren(el("p","research-note",s))}
function field(label,id,placeholder){return '<label class="research-field">'+label+'<input id="'+id+'" placeholder="'+(placeholder||"")+'"></label>'}
function sel(label,id){return '<label class="research-field">'+label+'<select id="'+id+'"></select></label>'}
function val(id){return R(id)?.value?.trim()||""}
function num(id){return Number(R(id)?.value||0)}
function fillSurahs(){
 const d=mushaf();if(!d)return;
 const allScope=new Set(["fq-surah","tr-surah","co-surah","ph-surah","re-surah","lt-surah"]);["fq-surah","tr-surah","co-surah","ph-surah","re-surah","lt-surah","ab-surah","cp-one","cp-two"].forEach(id=>{const s=R(id);if(s){const opts=d.surahs.map(x=>new Option(x.number+" — "+x.name_ar,String(x.number)));s.replaceChildren(...(allScope.has(id)?[new Option("كل السور","0"),...opts]:opts))}});
 if(R("cp-two"))R("cp-two").value="2";
}
function markup(k){
 const run='<button type="button" class="button gold" id="research-run">تنفيذ التحليل</button>';
 if(k==="root")return field("كلمة أو صيغة قرآنية","rt-q","مثال: السامري")+run;
 if(k==="lemma")return field("الكلمة","lm-q","مثال: قلم")+run;
 if(k==="trace")return field("كلمة أو جزء من كلمة","tr-q","مثال: قلم")+sel("نطاق البحث","tr-surah")+run;
 if(k==="numeric")return field("العدد المراد اختباره","nq-number","مثال: 19 أو 7 أو 114")+'<label class="research-field">نوع القياس<select id="nq-metric"><option value="number">رقم السورة</option><option value="verses">عدد آيات السورة</option><option value="words">عدد كلمات السورة</option><option value="letters">عدد حروف السورة</option></select></label>'+run;
 if(k==="frequency")return sel("نطاق الإحصاء","fq-surah")+run;
 if(k==="cooccur")return field("الكلمة المحورية","co-q","مثال: الليل")+sel("نطاق البحث","co-surah")+'<label class="research-field">نوع الاقتران<select id="co-mode"><option value="verse">في الآية نفسها</option><option value="near">ضمن مسافة محددة</option></select></label><label class="research-field">أقصى مسافة بين الكلمتين<select id="co-distance"><option value="2">كلمتان</option><option value="3">3 كلمات</option><option value="5" selected>5 كلمات</option><option value="10">10 كلمات</option><option value="20">20 كلمة</option></select></label><label class="research-field">عرض النتائج<select id="co-limit"><option value="all">كل النتائج</option><option value="100">أعلى 100</option><option value="50">أعلى 50</option><option value="30">أعلى 30</option></select></label><label class="research-check"><input type="checkbox" id="co-stop" checked> استبعاد أدوات الربط والكلمات الشائعة</label>'+run;
 if(k==="phrase")return field("العبارة المتتابعة","ph-q","اكتب العبارة دون تشكيل")+sel("نطاق البحث","ph-surah")+run;
 if(k==="related")return field("كلمة للانطلاق منها","re-q","مثال: القلم")+sel("نطاق البحث","re-surah")+run;
 if(k==="compare")return '<div class="research-two">'+sel("السورة الأولى","cp-one")+sel("السورة الثانية","cp-two")+'</div>'+run;
 if(k==="letters")return sel("نطاق الإحصاء","lt-surah")+'<label class="research-check"><input type="checkbox" id="lt-normal" checked> توحيد أشكال الألف والياء</label>'+run;
 if(k==="abjad")return field("نص اختياري لحساب قيمته","ab-q","اتركه فارغاً لحساب سورة مختارة")+sel("السورة عند ترك النص فارغاً","ab-surah")+'<p class="research-note">طريقة الحساب: أبجد هوز حطي كلمن سعفص قرشت؛ الهمزات ألف، والتاء المربوطة هاء، والألف المقصورة ياء.</p>'+run;
 if(k==="muqattaat")return '<p class="research-note">يحصي الأداة حروف الفواتح داخل نص السورة كاملاً. هذا إحصاء وصفي لا يثبت دلالة عددية.</p>'+run;
 if(k==="story")return '<div class="smart-intro"><span class="smart-orb">۞</span><div><b>مسار قصة موسى في القرآن</b><p>تجميع موضوعي للآيات بحسب مراحل القصة، مع عرض النص القرآني كاملاً وفتح موضع كل آية في المصحف. الترتيب المقترح لا يضيف أحداثاً من خارج النص.</p></div></div><p class="research-note">اختر مرحلة لعرض شواهدها. ستجد أيضاً فهرساً مستقلاً للآيات التي يرد فيها اسم موسى صراحةً. بعض المراحل تضم آيات تذكير أو تلخيص، لا سرداً متصلاً للحدث.</p><button type="button" class="button gold" id="research-run">بناء مسار القصة</button>';
 if(k==="smart")return '<div class="smart-intro"><span class="smart-orb">✧</span><div><b>جلسة استكشاف شاملة</b><p>يفحص المستكشف نص الرواية المحمّلة كاملاً، ويجمع نتائج الإحصاء والاقتران والتوزيع بين السور، ثم يقترح أسئلة تفتح مسارات جديدة للبحث.</p></div></div><label class="research-check"><input type="checkbox" id="smart-include-rare" checked> تضمين الألفاظ قليلة الورود</label><label class="research-check"><input type="checkbox" id="smart-include-pairs" checked> تضمين الاقترانات اللفظية</label><button type="button" class="button gold" id="research-run">ابدأ الاستكشاف</button>';
 if(k==="discover")return '<label class="research-field">عدد النتائج<select id="ds-limit"><option>15</option><option>30</option><option>50</option></select></label>'+run;
 if(k==="editions")return '<p class="research-note">النصوص الموثقة المتاحة حالياً سبع روايات. لا نعرض الروايات الأخرى قبل توفر نصوص كاملة موثقة.</p><div id="research-editions" class="research-editions"></div><button class="button primary" id="go-edition" type="button">فتح اختيار الرواية</button>';
 if(k==="saved")return '<p class="research-note">تُحفظ الملخصات محلياً في هذا المتصفح.</p><button class="tool-button" id="clear-saved" type="button">مسح السجل المحلي</button>';
 return "";
}
function openTool(k){
 chosen=k;const item=groups.flatMap(g=>g.items).find(x=>x[0]===k);if(!item)return;
 R("research-workspace").hidden=false;R("research-title").textContent=item[1];R("research-description").textContent=k==="smart"?"استكشاف آلي شامل للأنماط اللفظية والإحصائية في نص المصحف المحمّل.": "أداة تحليل مستقلة على نص الرواية المحمّلة.";
 document.querySelectorAll("[data-tool]").forEach(b=>b.classList.toggle("active",b.dataset.tool===k));
 closeDrawer();R("research-body").innerHTML='<div class="research-form">'+markup(k)+'</div><div id="research-output" class="research-output"><p class="research-note">حمّل الرواية أولاً ثم نفّذ التحليل.</p></div>';
 fillSurahs();if(mushaf())msg("جاهز للتحليل على النص المحمّل.");
 if(k==="editions")renderEditions();if(k==="saved")renderSaved();
 R("research-run")?.addEventListener("click",()=>run(k));
 R("go-edition")?.addEventListener("click",()=>document.querySelector(".edition-panel").scrollIntoView({behavior:"smooth"}));
 R("clear-saved")?.addEventListener("click",()=>{localStorage.removeItem("mishkat-saved");renderSaved()});
 R("research-workspace").scrollIntoView({behavior:"smooth",block:"start"});
}
function renderEditions(){
 const box=R("research-editions");box.replaceChildren();const names=api()?.getEditions?.()||{};
 Object.values(names).forEach(x=>box.append(el("span","edition-chip",x.name)));
 box.append(el("p","research-note","المتاح: حفص، شعبة، ورش، قالون، الدوري، السوسي، البزي. الفهرس الصرفي الحالي خاص بحفص."));
}
function renderSaved(){
 const o=R("research-output");o.replaceChildren();const a=JSON.parse(localStorage.getItem("mishkat-saved")||"[]");
 if(!a.length)o.append(el("p","research-note","لا توجد نتائج محفوظة بعد."));
 a.slice().reverse().forEach(x=>{const c=el("article","saved-card");c.append(el("b","",x.title),el("small","",new Date(x.date).toLocaleString("ar-SA")),el("p","",x.summary));o.append(c)});
}
function saveButton(title,summary){
 const b=el("button","tool-button","حفظ في سجل الاكتشافات");b.type="button";b.addEventListener("click",()=>{const a=JSON.parse(localStorage.getItem("mishkat-saved")||"[]");a.push({title,summary,date:new Date().toISOString()});localStorage.setItem("mishkat-saved",JSON.stringify(a.slice(-100)));b.textContent="تم الحفظ في هذا المتصفح"});R("research-output").append(b);
}
function verseButton(v){
 const b=el("button","tool-button","سورة "+v.surah.name_ar+" · "+v.number);b.type="button";
 b.onclick=()=>{R("surah-select").value=v.surah.number;R("surah-select").dispatchEvent(new Event("change"));document.querySelector(".reader-panel").scrollIntoView({behavior:"smooth"});setTimeout(()=>document.getElementById("reader-ayah-"+v.index)?.scrollIntoView({behavior:"smooth",block:"center"}),100)};
 return b;
}

function smartFinding(title,kind,description){
 const card=el("section","smart-finding");
 const head=el("div","smart-finding-head");
 head.append(el("span","smart-kind",kind),el("h4","",title));
 card.append(head,el("p","research-note",description));
 return card;
}
function smartEvidenceList(container,records,limit=4){
 const list=el("div","smart-evidence");
 records.slice(0,limit).forEach(v=>{
  const item=el("article","smart-evidence-item");
  item.append(verseButton(v),el("p","",v.text));
  list.append(item);
 });
 if(records.length>limit)list.append(el("p","research-note","توجد "+records.length+" آية في هذا المسار؛ عُرضت عينة أولية."));
 container.append(list);
}
async function runSmartExplorer(){
 const d=mushaf();if(!d){msg("حمّل إحدى الروايات أولاً.");return}
 const output=out("المستكشف الذكي","بدأ فحص النص كاملاً. كل نتيجة أدناه مرتبطة بإحصاء قابل لإعادة الفحص، وليست تفسيراً أو حكماً على المعنى.");
 const intro=[...output.children];
 output.append(el("p","research-note","جارٍ تحليل الكلمات والآيات وتوزيع الألفاظ بين السور…"));
 await new Promise(resolve=>requestAnimationFrame(resolve));
 const vs=verses(),wordStats=new Map(),pairStats=new Map(),phraseStats=new Map(),surahStats=new Map();
 let totalWords=0,totalLetters=0;
 const letterCounts=new Map(),wordToSurah=new Uint16Array(d.words.length);
 vs.forEach(v=>{
  let ss=surahStats.get(v.surah.number);
  if(!ss){ss={surah:v.surah,words:0,unique:new Set()};surahStats.set(v.surah.number,ss)}
  const verseWords=[];
  for(let wi=v.start;wi<v.end;wi++)wordToSurah[wi]=v.surah.number;
  v.words.forEach((w,offset)=>{
   const key=norm(w);if(!key)return;
   totalWords++;ss.words++;ss.unique.add(key);
   let stat=wordStats.get(key);
   if(!stat){stat={word:key,count:0,verses:[],surahs:new Set()};wordStats.set(key,stat)}
   stat.count++;stat.surahs.add(v.surah.number);
   if(!stat.verses.some(x=>x.index===v.index))stat.verses.push(v);
   if(!stop.has(key)&&key.length>=3)verseWords.push(key);
   [...key].forEach(ch=>{if(/[\u0621-\u064A\u0671]/.test(ch)){totalLetters++;letterCounts.set(ch,(letterCounts.get(ch)||0)+1)}});
   const next=norm(v.words[offset+1]||"");
   if(key.length>=3&&next.length>=3&&!stop.has(key)&&!stop.has(next)){
    const phrase=key+" "+next;let ps=phraseStats.get(phrase);
    if(!ps){ps={phrase,verses:[]};phraseStats.set(phrase,ps)}
    if(!ps.verses.some(x=>x.index===v.index))ps.verses.push(v);
   }
  });
  const unique=[...new Set(verseWords)].sort((a,b)=>a.localeCompare(b,"ar"));
  for(let i=0;i<unique.length;i++)for(let j=i+1;j<unique.length;j++){
   const key=unique[i]+"\u0000"+unique[j];
   let pair=pairStats.get(key);
   if(!pair){pair={a:unique[i],b:unique[j],verses:[]};pairStats.set(key,pair)}
   if(!pair.verses.some(x=>x.index===v.index))pair.verses.push(v);
  }
 });
 const across=[...wordStats.values()].filter(x=>x.surahs.size>=4&&!stop.has(x.word)&&x.word.length>=3)
  .sort((a,b)=>b.surahs.size-a.surahs.size||b.count-a.count).slice(0,8);
 const rare=R("smart-include-rare")?.checked?[...wordStats.values()].filter(x=>x.count===1&&!stop.has(x.word)&&x.word.length>=3).sort((a,b)=>a.word.localeCompare(b.word,"ar")).slice(0,12):[];
 const pairs=R("smart-include-pairs")?.checked?[...pairStats.values()].filter(x=>x.verses.length>=2)
  .sort((a,b)=>b.verses.length-a.verses.length||a.a.localeCompare(b.a,"ar")).slice(0,8):[];
 const phrases=[...phraseStats.values()].filter(x=>x.verses.length>=2).sort((a,b)=>b.verses.length-a.verses.length).slice(0,8);
 const diversity=[...surahStats.values()].filter(x=>x.words>=100).map(x=>({...x,ratio:x.unique.size/x.words})).sort((a,b)=>b.ratio-a.ratio);
 const highest=diversity[0],lowest=diversity[diversity.length-1];
 let morph=null,morphNote="";
 if(api()?.getCurrentKey?.()==="hafs"){
  try{morph=api()?.getMorphology?.()||await api().loadMorphology()}catch{morphNote="تعذر تحميل الفهرس الصرفي في هذه الجلسة؛ بقية التحليلات تعمل بصورة طبيعية."}
 }
 const bwArabic={"'":"ء",A:"ا",b:"ب",t:"ت",v:"ث",j:"ج",H:"ح",x:"خ",d:"د","*":"ذ",r:"ر",z:"ز",s:"س","$":"ش",S:"ص",D:"ض",T:"ط",Z:"ظ",E:"ع",g:"غ",f:"ف",q:"ق",k:"ك",l:"ل",m:"م",n:"ن",h:"ه",w:"و",y:"ي",Y:"ى",p:"ة","&":"ؤ","}":"ئ",">":"أ","<":"إ","|":"آ","{":"ٱ"};
 const roots=[];
 if(morph?.rootIndex){
  for(const [code,indexes] of Object.entries(morph.rootIndex)){
   const surahs=new Set();let count=0;
   indexes.forEach(wi=>{if(wi>=0&&wi<wordToSurah.length&&wordToSurah[wi]){count++;surahs.add(wordToSurah[wi])}});
   if(surahs.size>=3)roots.push({code,arabic:[...code].map(ch=>bwArabic[ch]||"").join(""),count,surahs});
  }
  roots.sort((a,b)=>b.surahs.size-a.surahs.size||b.count-a.count);
 }
 const summary=smartFinding("صورة عامة عن النص","ملخص الفحص","الأرقام محسوبة من الرواية المحمّلة حالياً بعد إزالة التشكيل وتوحيد صور الألف والياء المقصورة.");
 summary.append(table(["المؤشر","النتيجة"],[
  ["الرواية",api()?.getEditions?.()?.[api()?.getCurrentKey?.()]?.name||"الرواية المحمّلة"],
  ["السور",d.surahs.length],["الآيات",vs.length],["الكلمات",totalWords],
  ["الألفاظ المختلفة بعد التطبيع",wordStats.size],["الحروف العربية",totalLetters],
  ["الألفاظ الممتدة عبر 4 سور فأكثر",across.length],["الاقترانات المشتركة في آيتين فأكثر",pairs.length],
  ["العبارات الثنائية المتكررة",phrases.length],["الجذور ذات الامتداد في 3 سور فأكثر",roots.length]
 ]));
 output.replaceChildren(...intro,summary);
 if(across.length){
  const card=smartFinding("ألفاظ تتكرر عبر سور متعددة","انتشار لفظي","هذه ألفاظ ظهرت في أربع سور مختلفة على الأقل. الانتشار وحده لا يثبت وحدة الموضوع أو المعنى.");
  const t=table(["اللفظ","مرات الورود","عدد السور"],across.map(x=>[x.word,x.count,x.surahs.size])),body=t.querySelector("tbody");
  across.forEach((x,i)=>{
   const btn=el("button","smart-word",x.word);btn.type="button";
   btn.onclick=()=>{let box=card.querySelector(".smart-expanded");if(box)box.remove();box=el("div","smart-expanded");box.append(el("p","research-note","شواهد اللفظ «"+x.word+"» — "+x.verses.length+" آية."));smartEvidenceList(box,x.verses,12);card.append(box)};
   body.children[i].children[0].replaceChildren(btn);
  });
  card.append(t);output.append(card);
 }
 if(rare.length){
  const card=smartFinding("ألفاظ قليلة الورود","ورود مفرد","هذه ألفاظ ظهرت مرة واحدة وفق التطبيع اللفظي المستخدم. الندرة الإحصائية ليست دلالة بحد ذاتها.");
  const t=table(["اللفظ","السورة","رقم الآية"],rare.map(x=>[x.word,x.verses[0].surah.name_ar,x.verses[0].number])),body=t.querySelector("tbody");
  rare.forEach((x,i)=>{
   const btn=el("button","smart-word",x.word);btn.type="button";
   btn.onclick=()=>{let box=card.querySelector(".smart-expanded");if(box)box.remove();box=el("div","smart-expanded");smartEvidenceList(box,x.verses,1);card.append(box)};
   body.children[i].children[0].replaceChildren(btn);
  });
  card.append(t);output.append(card);
 }
 if(roots.length){
  const card=smartFinding("جذور ممتدة بين السور","تحليل صرفي","استُخدم فهرس Quranic Arabic Corpus v0.4 المتاح لحفص فقط. تُعرض الجذور حسب عدد مواضعها وانتشارها بين السور، ولا يعني ذلك تماثل دلالات جميع المشتقات.");
  const t=table(["الجذر","عدد المواضع","عدد السور"],roots.slice(0,8).map(x=>[x.arabic||x.code,x.count,x.surahs.size])),body=t.querySelector("tbody");
  roots.slice(0,8).forEach((x,i)=>{
   const btn=el("button","smart-word",x.arabic||x.code);btn.type="button";
   btn.onclick=()=>{R("search-input").value=x.arabic||x.code;R("match-mode").value="root";R("search-form").requestSubmit();document.querySelector(".search-panel")?.scrollIntoView({behavior:"smooth"})};
   body.children[i].children[0].replaceChildren(btn);
  });
  card.append(t);output.append(card);
 }else if(morphNote)output.append(el("p","research-note",morphNote));
 if(phrases.length){
  const card=smartFinding("عبارات ثنائية متكررة","تتابع لفظي","هذه أزواج من كلمتين متتاليتين تكررت في أكثر من آية، بعد استبعاد بعض الكلمات الشائعة.");
  phrases.forEach(x=>{const row=el("div","smart-pair-row");row.append(el("b","",x.phrase),el("span","",x.verses.length+" آيات"));const toggle=el("button","tool-button","عرض الشواهد");toggle.type="button";toggle.onclick=()=>{let box=row.querySelector(".smart-expanded");if(box){box.remove();toggle.textContent="عرض الشواهد";return}box=el("div","smart-expanded");smartEvidenceList(box,x.verses,5);row.append(box);toggle.textContent="إخفاء الشواهد"};row.append(toggle);card.append(row)});
  output.append(card);
 }
 if(pairs.length){
  const card=smartFinding("اقترانات لفظية متكررة","اقتران داخل الآية","يرصد هذا القسم لفظين اجتمعا في أكثر من آية. الاقتران وصف لاجتماع الألفاظ وليس استنتاجاً لعلاقة معنوية.");
  pairs.forEach(pair=>{const row=el("div","smart-pair-row");row.append(el("b","",pair.a+" × "+pair.b),el("span","",pair.verses.length+" آيات"));const toggle=el("button","tool-button","عرض الشواهد");toggle.type="button";toggle.onclick=()=>{let box=row.querySelector(".smart-expanded");if(box){box.remove();toggle.textContent="عرض الشواهد";return}box=el("div","smart-expanded");smartEvidenceList(box,pair.verses,5);row.append(box);toggle.textContent="إخفاء الشواهد"};row.append(toggle);card.append(row)});
  output.append(card);
 }
 if(highest&&lowest){
  const card=smartFinding("مقارنة التنوع اللفظي بين السور","مقارنة إحصائية","مؤشر التنوع = عدد الألفاظ المختلفة ÷ عدد الكلمات بعد التطبيع. اقتصر الترتيب على السور التي تتجاوز 100 كلمة لتقليل أثر قصر السورة.");
  card.append(table(["المؤشر","السورة","عدد الكلمات","ألفاظ مختلفة","النسبة"],[
   ["أعلى نسبة",highest.surah.name_ar,highest.words,highest.unique.size,(highest.ratio*100).toFixed(1)+"%"],
   ["أقل نسبة",lowest.surah.name_ar,lowest.words,lowest.unique.size,(lowest.ratio*100).toFixed(1)+"%"]
  ]));output.append(card);
 }
 const topLetters=[...letterCounts].sort((a,b)=>b[1]-a[1]).slice(0,8);
 if(topLetters.length){
  const card=smartFinding("توزيع الحروف الأكثر وروداً","إحصاء الحروف","إحصاء وصفي للحروف العربية في النص بعد التطبيع، ولا يحمل وحده دلالة عددية.");
  card.append(table(["الحرف","عدد مرات الورود"],topLetters));output.append(card);
 }
 const questions=smartFinding("أسئلة يفتحها الفحص","مسارات للتدبر","هذه أسئلة مقترحة لمراجعة النص بنفسك، وليست إجابات أو تفسيرات جاهزة.");
 if(across[0])questions.append(el("p","smart-question","ما أوجه الاختلاف بين مواضع لفظ «"+across[0].word+"» في السور التي ورد فيها؟"));
 if(roots[0])questions.append(el("p","smart-question","ما الصيغ والمواضع التي يجمعها الجذر «"+(roots[0].arabic||roots[0].code)+"»؟ وهل تختلف سياقاتها؟"));
 if(phrases[0])questions.append(el("p","smart-question","ما السياقات التي تكررت فيها العبارة «"+phrases[0].phrase+"»؟"));
 if(pairs[0])questions.append(el("p","smart-question","ما السياقات المختلفة التي اجتمع فيها اللفظان «"+pairs[0].a+"» و«"+pairs[0].b+"»؟"));
 if(highest&&lowest)questions.append(el("p","smart-question","ما الذي يفسر اختلاف مؤشر التنوع اللفظي بين "+highest.surah.name_ar+" و"+lowest.surah.name_ar+"؟ افحص النص والسياق قبل أي استنتاج."));
 output.append(questions);
 output.append(el("p","research-note","حدود الفحص: النتائج آلية ولفظية على الرواية المختارة. التحليل الصرفي متاح هنا لحفص فقط. لا يثبت التشابه اللفظي ترابطاً معنوياً، ولا تمثل النتائج تفسيراً أو حكماً على قصد النص. اختبارات الأعداد وحساب الجُمّل تبقى أدوات مستقلة لا تُحوّل توافقاتها تلقائياً إلى اكتشافات."));
 saveButton("جلسة المستكشف الذكي","فحص "+vs.length+" آية و"+totalWords+" كلمة و"+wordStats.size+" لفظاً مختلفاً. أكثر لفظ انتشاراً: "+(across[0]?.word||"لا يوجد")+".");
}

const musaStoryPhases=[
 {title:"البداية: الوحي إلى أم موسى والرضيع",kind:"سرد مباشر",note:"تجمع الآيات مشهد إلقاء الوحي إلى أم موسى، ووضعه في التابوت، ورده إليها. لا تضيف الأداة تفاصيل زمنية غير مذكورة.",refs:[[28,7,13],[20,37,40]]},
 {title:"النشأة في بيت فرعون ومغادرة المدينة",kind:"سرد مباشر",note:"تتضمن الآيات التقاط آل فرعون لموسى، ورفضه المراضع، وعودته إلى أمه، ثم بلوغه ووقوع الحادثة التي أعقبها خروجه خائفاً يترقب.",refs:[[28,8,21],[26,18,22]]},
 {title:"مدين: الوصول والسقيا والإقامة",kind:"سرد مباشر",note:"يعرض القرآن وصول موسى إلى ماء مدين، وسقيه للمرأتين، ثم دعوته وإقامته واتفاقه على الأجل.",refs:[[28,22,28]]},
 {title:"العودة من مدين ورؤية النار",kind:"سرد مباشر",note:"مواضع متعددة تذكر مشهد النار والنداء في الطريق. جُمعت هنا دون افتراض أن اختلاف ألفاظ العرض يعني أحداثاً منفصلة.",refs:[[20,9,16],[27,7,9],[28,29,30]]},
 {title:"النداء والتكليف والآيات",kind:"سرد مباشر",note:"تشمل خطاب الله لموسى، والتكليف بالذهاب إلى فرعون، وطلب شرح الصدر، وذكر الآيات والعصا واليد.",refs:[[20,10,36],[27,8,12],[28,30,35]]},
 {title:"موسى وهارون في مواجهة فرعون",kind:"سرد مباشر",note:"تجمع مشاهد الدعوة والحوار وطلب إرسال بني إسرائيل، مع المواضع التي تروي مواجهة السحرة وإيمانهم.",refs:[[7,103,126],[10,75,82],[20,42,76],[26,10,51],[79,15,26]]},
 {title:"الإنذار والآيات على قوم فرعون",kind:"سرد مباشر",note:"تضم الآيات التي تعرض إرسال الآيات والابتلاءات ومواقف فرعون وقومه، مع إبقاء كل سياق في موضعه.",refs:[[7,127,137],[17,101,104],[43,46,56],[44,17,33]]},
 {title:"الخروج ليلاً ومطاردة فرعون",kind:"سرد مباشر",note:"تتبع مواضع الأمر بالإسراء ببني إسرائيل، وخروجهم، وملاحقة فرعون وجنوده.",refs:[[10,83,90],[20,77,79],[26,52,60],[44,23,24]]},
 {title:"البحر والنجاة",kind:"سرد مباشر وتذكير",note:"تجمع وصف فلق البحر والنجاة، مع مواضع أخرى تذكّر بني إسرائيل بالمنّ والنجاة من آل فرعون. الآيات التي تذكر النجاة إجمالاً مميزة عن مشهد العبور.",refs:[[2,50,50],[7,138,141],[10,90,93],[20,77,80],[26,60,68],[44,24,31]]},
 {title:"السامري والعجل",kind:"سرد مباشر",note:"تضم مشهد ميقات موسى، وما وقع في غيبته، وسؤال موسى لهارون ومواجهة السامري، دون دمج كل آيات العجل في رواية واحدة إذا اختلف سياقها.",refs:[[7,142,154],[20,83,98]]},
 {title:"الميقات والألواح وطلب الرؤية",kind:"سرد مباشر وتذكير",note:"تجمع مواضع أخذ الميثاق، والميقات، وطلب الرؤية، والألواح، واختيار موسى لسبعين رجلاً. هذه المشاهد متصلة في بعض المواضع ومختصرة في أخرى.",refs:[[2,51,54],[4,153],[7,142,156]]},
 {title:"بنو إسرائيل بعد النجاة: الأمر بدخول الأرض",kind:"سرد مباشر",note:"يعرض خطاب موسى لقومه ورفضهم دخول الأرض المقدسة وما أعقبه من حكم التيه كما ورد في النص.",refs:[[5,20,26]]},
 {title:"موسى والعبد الصالح",kind:"سرد قرآني مع تسمية محدودة",note:"سورة الكهف تسمي موسى في بداية الرحلة، ثم تروي لقاءه بعبد من عباد الله دون أن تسميه في الآيات. لذلك لا تضيف الأداة اسماً لذلك العبد.",refs:[[18,60,82]]},
 {title:"قارون ومواضع أخرى مرتبطة بسياق موسى",kind:"ذكر مرتبط / تذكير",note:"تضم آيات تذكر موسى أو كتابه أو رسالته في سياقات لاحقة، ومنها قصة قارون في سورة القصص. وجودها هنا لا يعني أنها تروي مرحلة متتابعة زمنياً من حياة موسى.",refs:[[28,76,82],[23,45,49],[25,35,36],[32,23,25],[37,114,122],[40,23,46],[41,45],[46,12],[51,38,40],[6,84,91],[14,5,8]]}
];
function isMusaNameToken(word){
 let stem=norm(word);
 while(stem){
  if(stem==="موسي")return true;
  if(stem.startsWith("يا")&&stem.slice(2)==="موسي")return true;
  if(stem.startsWith("ي")&&stem.slice(1)==="موسي")return true;
  if(/^[وفبكل]/.test(stem)){stem=stem.slice(1);continue}
  break;
 }
 return false;
}
function renderMusaStory(){
 const d=mushaf();if(!d){msg("حمّل رواية حفص أولاً لبناء المسار.");return}
 const all=verses(),byKey=new Map(all.map(v=>[v.surah.number+":"+v.number,v]));
 const output=out("مسار القصة القرآنية: موسى","بُني هذا المسار من مواضع قرآنية محددة، ثم جرى جلب نص كل آية من الرواية المحمّلة. الترتيب موضوعي مقترح، وليس ادعاءً بأن كل الأحداث حُسم ترتيبها زمنياً.");
 const direct=all.filter(v=>v.words.some(isMusaNameToken));
 const stats=el("div","story-summary");
 [[ "مراحل المسار",musaStoryPhases.length ],[ "آيات يرد فيها اسم موسى صراحةً",direct.length ],[ "الرواية",api()?.getEditions?.()?.[api()?.getCurrentKey?.()]?.name||"المحمّلة" ]].forEach(([label,value])=>{const box=el("div","story-stat");box.append(el("small","",label),el("b","",String(value)));stats.append(box)});
 output.append(stats);
 const toolbar=el("div","result-tools"),expand=el("button","tool-button","فتح جميع المراحل"),collapse=el("button","tool-button","طي جميع المراحل");
 expand.type=collapse.type="button";toolbar.append(expand,collapse);output.append(toolbar);
 const container=el("div","story-phases");
 const details=[];
 musaStoryPhases.forEach((phase,index)=>{
  const refs=[];
  phase.refs.forEach(([sn,start,end])=>{
   for(let n=start;n<=end;n++){const v=byKey.get(sn+":"+n);if(v&&!refs.some(x=>x.index===v.index))refs.push(v)}
  });
  const section=el("details","story-phase");section.open=index===0;details.push(section);
  const summary=el("summary","story-phase-summary");
  summary.append(el("span","story-phase-number",String(index+1).padStart(2,"0")),el("span","story-phase-title",phase.title),el("span","story-phase-count",refs.length+" آية"));
  section.append(summary,el("span","story-phase-kind",phase.kind),el("p","research-note",phase.note));
  const evidence=el("div","story-evidence");
  refs.forEach(v=>{
   const card=el("article","story-verse");
   card.append(verseButton(v),el("p","",v.text));
   evidence.append(card);
  });
  if(!refs.length)evidence.append(el("p","research-note","لم تتوفر هذه الآيات في بيانات الرواية المحمّلة."));
  section.append(evidence);container.append(section);
 });
 expand.onclick=()=>details.forEach(x=>x.open=true);
 collapse.onclick=()=>details.forEach(x=>x.open=false);
 output.append(container);
 const directSection=el("details","story-phase");
 const directSummary=el("summary","story-phase-summary");
 directSummary.append(el("span","story-phase-number","★"),el("span","story-phase-title","فهرس الآيات التي تذكر موسى صراحةً"),el("span","story-phase-count",direct.length+" آية"));
 directSection.append(directSummary,el("p","research-note","هذا فهرس للاسم الصريح بعد تطبيع الرسم وإزالة التشكيل، ويختلف عن عدد آيات القصة؛ فبعض آيات القصة لا تذكر اسم موسى، وبعض مواضع الاسم تذكره عرضاً."));
 const directList=el("div","story-evidence");
 direct.forEach(v=>{const card=el("article","story-verse");card.append(verseButton(v),el("p","",v.text));directList.append(card)});
 directSection.append(directList);output.append(directSection);
 output.append(el("p","research-note","منهج وحدود: هذه نسخة أولى منظمة لمسار موسى، وليست ادعاءً بحصر كل آية تتصل بالقصة. فهرس الاسم الصريح محسوب من النص المحمّل، أما المراحل فتضم شواهد سردية وتذكيرية منتقاة. لا تُنسب شخصية أو واقعة إلى آية لا تسميها، ولا يُستكمل ما سكت عنه النص. التحليل الحالي مرتبط بالرواية المختارة؛ والفهرس الصرفي إن استُخدم في أدوات أخرى خاص بحفص."));
 saveButton("مسار القصة القرآنية: موسى","مراحل المسار: "+musaStoryPhases.length+"؛ آيات الاسم الصريح: "+direct.length+"؛ الرواية: "+(api()?.getCurrentKey?.()||"غير محددة")+".");
}

function run(k){
 if(k==="smart"){runSmartExplorer();return}
 if(k==="story"){renderMusaStory();return}
 const d=mushaf();if(!d){msg("المصحف لم يكتمل تحميله بعد.");return}
 const vs=verses(),scope=n=>vs.filter(v=>!n||v.surah.number===n),counts=()=>{const m=new Map();d.words.forEach(w=>{const x=norm(w);if(x)m.set(x,(m.get(x)||0)+1)});return m};
 if(k==="root"||k==="lemma"){
  const q=val(k==="root"?"rt-q":"lm-q");if(!q){msg("اكتب كلمة أولاً.");return}
  R("search-input").value=q;R("match-mode").value=k;R("search-form").requestSubmit();msg("أُرسل الاستعلام إلى محرك البحث الصرفي في القسم الرئيسي.");return;
 }
 if(k==="trace"){
  const q=norm(val("tr-q")),s=num("tr-surah");if(!q){msg("اكتب كلمة أولاً.");return}
  const found=[];scope(s).forEach(v=>v.words.forEach((w,i)=>{if(norm(w).includes(q))found.push({v,w,pos:i+1})}));
  const o=out("مسار الكلمة",""+found.length+" ورود في "+new Set(found.map(x=>x.v.index)).size+" آية. أول وآخر ظهور وفق ترتيب المصحف.");
  if(found.length){const first=found[0],last=found[found.length-1];o.append(table(["الموضع","الكلمة"],[["أول ظهور","سورة "+first.v.surah.name_ar+" · "+first.v.number+" · "+first.w],["آخر ظهور","سورة "+last.v.surah.name_ar+" · "+last.v.number+" · "+last.w]]));
   o.append(table(["اللفظ في النص","السورة","الآية","ترتيب الكلمة داخل الآية"],found.slice(0,100).map(x=>[x.w,x.v.surah.name_ar,x.v.number,x.pos])));
   found.slice(0,20).forEach(x=>{const row=el("div","research-verse");row.append(verseButton(x.v));o.append(row)});
  } else o.append(el("p","research-note","لم يظهر تطابق."));
  saveButton("مسار الكلمة "+q,"عدد الورود: "+found.length+".");return;
 }
 if(k==="frequency"){
  const s=num("fq-surah"),selected=scope(s),all=vs,localCounts=new Map(),totalCounts=new Map();
  selected.forEach(v=>v.words.forEach(w=>{const x=norm(w);if(x)localCounts.set(x,(localCounts.get(x)||0)+1)}));
  all.forEach(v=>v.words.forEach(w=>{const x=norm(w);if(x)totalCounts.set(x,(totalCounts.get(x)||0)+1)}));
  const rows=[...localCounts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],"ar"));
  const label=s?d.surahs[s-1].name_ar:"كل القرآن";
  const o=out("إحصاء الكلمات","جميع الألفاظ دون حد أعلى للنتائج. أُزيل التشكيل ووُحّدت الألفات والياء المقصورة. النطاق: "+label+". اضغط على اللفظ لعرض مواضعه.");
  const t=table(["اللفظ","وروده في النطاق","وروده في القرآن","عرض الآيات"],rows.map(([word,count])=>[word,count,totalCounts.get(word)||0,"عرض"]));
  const body=t.querySelector("tbody");
  rows.forEach(([word,count],i)=>{
   const tr=body.children[i],wordCell=tr.children[0],actionCell=tr.children[3];
   const open=()=>showWordOccurrences(word,selected,label);
   const wb=el("button","frequency-word",word);wb.type="button";wb.title="عرض جميع الآيات التي ورد فيها اللفظ";wb.addEventListener("click",open);wordCell.replaceChildren(wb);
   const ab=el("button","frequency-open","عرض الآيات");ab.type="button";ab.addEventListener("click",open);actionCell.replaceChildren(ab);
  });
  o.append(t);
  const detail=el("section","frequency-details");detail.id="frequency-details";detail.setAttribute("aria-live","polite");o.append(detail);
  saveButton("إحصاء الكلمات","عدد الألفاظ المختلفة: "+rows.length+" في "+label+".");
  function showWordOccurrences(word,versesInScope,scopeLabel){
   const target=R("frequency-details"),hits=versesInScope.filter(v=>v.words.some(w=>norm(w)===word));
   target.replaceChildren(el("h3","research-result-title","مواضع اللفظ: "+word),el("p","research-note","ظهر اللفظ "+(localCounts.get(word)||0)+" مرة في "+scopeLabel+"، و"+(totalCounts.get(word)||0)+" مرة في القرآن كاملاً. عدد الآيات التي ورد فيها ضمن النطاق: "+hits.length+"."));
   hits.forEach(v=>{
    const card=el("article","research-verse"),matches=v.words.filter(w=>norm(w)===word).length;
    card.append(verseButton(v),el("small","", "عدد مرات اللفظ في هذه الآية: "+matches),el("p","",v.text));target.append(card);
   });
   target.scrollIntoView({behavior:"smooth",block:"nearest"});
  }
  return;
 }
 if(k==="cooccur"){
  const q=norm(val("co-q")),s=num("co-surah"),mode=val("co-mode")||"verse",distance=num("co-distance")||5,limit=val("co-limit")||"all",exclude=!!R("co-stop")?.checked;
  if(!q){msg("اكتب كلمة محورية أولاً.");return}
  const stopWords=new Set([...stop,"و","ف","ب","ك","ل","اذا","إذا","اذ","إذ","إن","أن","او","أو","ام","أم","بل","لكن","حتى","كل","غير","بين","عند","لما","لم","لن","ليس","سوف"]);
  const analyze=list=>{
   const stats=new Map(),targetVerses=[];
   list.forEach(v=>{
    const words=v.words.map(norm),targets=[];
    words.forEach((w,i)=>{if(w===q)targets.push(i)});
    if(!targets.length)return;
    targetVerses.push(v);const local=new Map();
    targets.forEach(ti=>words.forEach((w,wi)=>{
     if(!w||wi===ti||w.length<2||w===q||(exclude&&stopWords.has(w)))return;
     const dist=Math.abs(wi-ti);if(mode==="near"&&dist>distance)return;
     if(!local.has(w))local.set(w,{pairs:0,minDistance:Infinity});
     const z=local.get(w);z.pairs++;z.minDistance=Math.min(z.minDistance,dist);
    }));
    local.forEach((z,w)=>{
     if(!stats.has(w))stats.set(w,{word:w,verses:0,pairs:0,minDistance:Infinity,items:[]});
     const x=stats.get(w);x.verses++;x.pairs+=z.pairs;x.minDistance=Math.min(x.minDistance,z.minDistance);x.items.push({verse:v,pairs:z.pairs});
    });
   });
   return{stats,targetVerses};
  };
  const local=analyze(scope(s)),global=analyze(vs),globalMap=global.stats;
  const rows=[...local.stats.values()].map(x=>({...x,allVerses:globalMap.get(x.word)?.verses||0,allPairs:globalMap.get(x.word)?.pairs||0}));
  rows.sort((a,b)=>b.verses-a.verses||b.pairs-a.pairs||a.word.localeCompare(b.word,"ar"));
  const shown=limit==="all"?rows:rows.slice(0,Number(limit)),scopeLabel=s?d.surahs[s-1].name_ar:"كل القرآن",modeLabel=mode==="near"?"ضمن مسافة لا تتجاوز "+distance+" كلمات":"داخل الآية نفسها";
  const o=out("تحليل اقتران الكلمات","الكلمة المحورية: «"+q+"» · النطاق: "+scopeLabel+" · "+modeLabel+". ظهرت في "+local.targetVerses.length+" آية، وارتبطت بـ"+local.stats.size+" لفظاً مختلفاً. الاقتران إحصاء لفظي ولا يثبت علاقة معنوية.");
  const summary=el("div","cooccur-summary");
  [["آيات الكلمة المحورية",local.targetVerses.length],["الكلمات المقترنة",local.stats.size],["آيات المحور في القرآن",global.targetVerses.length]].forEach(([a,b])=>{const x=el("div","cooccur-stat");x.append(el("small","",a),el("b","",String(b)));summary.append(x)});o.append(summary);
  const t=table(["الكلمة المقترنة","آيات النطاق","مرات الاقتران","آيات القرآن","أقرب مسافة"],shown.map(x=>[x.word,x.verses,x.pairs,x.allVerses,x.minDistance]));
  shown.forEach((x,i)=>{const cell=t.querySelector("tbody").children[i].children[0],b=el("button","frequency-word",x.word);b.type="button";b.addEventListener("click",()=>showPair(x));cell.replaceChildren(b)});o.append(t);
  if(rows.length>shown.length)o.append(el("p","research-note","يعرض الجدول "+shown.length+" من أصل "+rows.length+" نتيجة؛ اختر «كل النتائج» لإظهار البقية."));
  const tools=el("div","result-tools"),copy=el("button","tool-button","نسخ جدول الاقتران");copy.type="button";
  copy.addEventListener("click",()=>{const txt=[["الكلمة","آيات النطاق","مرات الاقتران","آيات القرآن","أقرب مسافة"],...shown.map(x=>[x.word,x.verses,x.pairs,x.allVerses,x.minDistance])].map(a=>a.join("\t")).join("\n");navigator.clipboard?.writeText(txt).then(()=>copy.textContent="تم النسخ").catch(()=>copy.textContent="تعذر النسخ")});
  const csv=el("button","tool-button","تنزيل CSV");csv.type="button";csv.addEventListener("click",()=>{const txt=[["الكلمة","آيات النطاق","مرات الاقتران","آيات القرآن","أقرب مسافة"],...rows.map(x=>[x.word,x.verses,x.pairs,x.allVerses,x.minDistance])].map(a=>a.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");const blob=new Blob(["\\uFEFF"+txt],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download="mishkat-word-pairing.csv";a.click();URL.revokeObjectURL(url)});tools.append(copy,csv);o.append(tools);
  const network=el("section","cooccur-network-list");network.append(el("h4","research-subtitle","أبرز الاقترانات"));
  shown.slice(0,12).forEach(x=>{const b=el("button","cooccur-node",x.word+" · "+x.verses+" آية");b.type="button";b.addEventListener("click",()=>showPair(x));network.append(b)});if(shown.length)o.append(network);
  const detail=el("section","frequency-details");detail.id="cooccur-details";o.append(detail);
  function showPair(x){const target=R("cooccur-details");target.replaceChildren(el("h3","research-result-title","شواهد اقتران «"+q+"» مع «"+x.word+"»"),el("p","research-note","في النطاق: "+x.verses+" آية و"+x.pairs+" مرات اقتران. في القرآن كاملاً: "+x.allVerses+" آيات و"+x.allPairs+" مرات اقتران، وفق النص المحمّل وطريقة القياس المختارة."));x.items.forEach(item=>{const v=item.verse,card=el("article","research-verse");card.append(verseButton(v),el("small","","مرات الاقتران في الآية: "+item.pairs),el("p","",v.text));target.append(card)});target.scrollIntoView({behavior:"smooth",block:"nearest"})}
  saveButton("اقتران الكلمات: "+q,"النطاق: "+scopeLabel+"؛ "+local.targetVerses.length+" آية محورية و"+rows.length+" لفظاً مقترناً. "+modeLabel+".");return;
 }
  if(k==="phrase"){
  const q=norm(val("ph-q")),s=num("ph-surah"),terms=q.split(/\s+/).filter(Boolean);if(!q){msg("اكتب عبارة أولاً.");return}
  const hits=[];scope(s).forEach(v=>{const w=v.words.map(norm),pos=[];for(let i=0;i<=w.length-terms.length;i++)if(terms.every((t,j)=>t===w[i+j]))pos.push(i);if(pos.length)hits.push({v,pos})});
  const total=hits.reduce((n,x)=>n+x.pos.length,0),o=out("مواضع العبارة","«"+q+"» · "+total+" ورود في "+hits.length+" آية. المطابقة متتابعة للكلمات.");
  hits.forEach(x=>{const c=el("div","research-verse");c.append(verseButton(x.v),el("p","",x.v.text),el("small","", "مواضع البداية داخل الآية: "+x.pos.map(i=>i+1).join("، ")));o.append(c)});saveButton("عبارة "+q,total+" ورود في "+hits.length+" آية.");return;
 }
 if(k==="related"){
  const q=norm(val("re-q")),s=num("re-surah");if(!q){msg("اكتب كلمة أولاً.");return}
  const all=scope(s),base=all.filter(v=>v.words.some(w=>norm(w).includes(q))),scores=new Map(),by=new Map(all.map(v=>[v.index,v])),inverted=new Map();
  all.forEach(v=>new Set(v.words.map(norm).filter(w=>w.length>2&&!stop.has(w))).forEach(w=>{if(!inverted.has(w))inverted.set(w,[]);inverted.get(w).push(v.index)}));
  base.forEach(v=>new Set(v.words.map(norm).filter(w=>w.length>2&&!stop.has(w))).forEach(w=>(inverted.get(w)||[]).forEach(i=>{if(i!==v.index)scores.set(i,(scores.get(i)||0)+1)})));
  const ranked=[...scores].sort((a,b)=>b[1]-a[1]).slice(0,20),o=out("الآيات المتقاربة لفظياً","الترتيب بحسب الألفاظ المشتركة فقط، ولا يدل على تطابق المعنى.");
  ranked.forEach(([i,n])=>{const v=by.get(i),c=el("div","research-verse");c.append(verseButton(v),el("small","",n+" ألفاظ مشتركة"),el("p","",v.text));o.append(c)});saveButton("روابط لفظية "+q,"تم ترتيب الآيات بحسب الألفاظ المشتركة.");return;
 }
 if(k==="compare"){
  const a=num("cp-one"),b=num("cp-two");if(!a||!b||a===b){msg("اختر سورتين مختلفتين.");return}
  const va=scope(a),vb=scope(b),freq=list=>{const m=new Map();list.forEach(v=>v.words.forEach(w=>{const x=norm(w);if(x)m.set(x,(m.get(x)||0)+1)}));return m},ma=freq(va),mb=freq(vb),shared=[...ma.keys()].filter(x=>mb.has(x)&&x.length>2&&!stop.has(x)).sort((x,y)=>(ma.get(y)+mb.get(y))-(ma.get(x)+mb.get(x)));
  const o=out("مقارنة السورتين",d.surahs[a-1].name_ar+" و"+d.surahs[b-1].name_ar+" · مقارنة إحصائية لفظية.");
  o.append(table(["المؤشر",d.surahs[a-1].name_ar,d.surahs[b-1].name_ar],[["الآيات",va.length,vb.length],["الكلمات",va.reduce((n,v)=>n+v.words.length,0),vb.reduce((n,v)=>n+v.words.length,0)],["الألفاظ المختلفة",ma.size,mb.size],["الألفاظ المشتركة",shared.length,shared.length]]));
  o.append(el("h4","research-subtitle","الألفاظ المشتركة الأكثر وروداً"),table(["اللفظ","تكرارها في الأولى","تكرارها في الثانية"],shared.slice(0,40).map(x=>[x,ma.get(x),mb.get(x)])));saveButton("مقارنة السورتين","الألفاظ المشتركة: "+shared.length);return;
 }
 if(k==="letters"){
  const s=num("lt-surah"),unify=R("lt-normal").checked,text=scope(s).map(v=>v.text).join(" "),m=new Map();let total=0;
  [...text].forEach(c=>{if(!/[\u0621-\u064A\u0671]/.test(c))return;if(unify){if(/[أإآٱ]/.test(c))c="ا";if(c==="ى")c="ي"}m.set(c,(m.get(c)||0)+1);total++});
  const rows=[...m].sort((a,b)=>a[0].localeCompare(b[0],"ar")).map(([c,n])=>[c,n,(n*100/total).toFixed(3)+"%"]),o=out("إحصاء الحروف","المجموع "+total+" حرفاً · "+(s?d.surahs[s-1].name_ar:"القرآن كاملاً")+".");
  o.append(table(["الحرف","التكرار","النسبة"],rows));saveButton("إحصاء الحروف","عدد الحروف: "+total);return;
 }
 if(k==="abjad"){
  const ab={"ا":1,"أ":1,"إ":1,"آ":1,"ٱ":1,"ء":1,"ؤ":1,"ئ":1,"ب":2,"ج":3,"د":4,"ه":5,"ة":5,"و":6,"ز":7,"ح":8,"ط":9,"ي":10,"ى":10,"ك":20,"ل":30,"م":40,"ن":50,"س":60,"ع":70,"ف":80,"ص":90,"ق":100,"ر":200,"ش":300,"ت":400,"ث":500,"خ":600,"ذ":700,"ض":800,"ظ":900,"غ":1000};
  const q=val("ab-q"),s=num("ab-surah")||1,text=q||scope(s).map(v=>v.text).join(" "),letters=[...text].filter(c=>Object.prototype.hasOwnProperty.call(ab,c)),sum=letters.reduce((n,c)=>n+ab[c],0),rows=Object.entries(ab).filter(([c])=>text.includes(c)).map(([c,v])=>[c,v,letters.filter(x=>x===c).length,v*letters.filter(x=>x===c).length]);
  const o=out("حساب الجُمّل","المجموع: "+sum+" · "+(q?"النص المدخل":d.surahs[s-1].name_ar)+". الحروف غير المدرجة لا تدخل في الحساب.");
  o.append(table(["الحرف","القيمة","التكرار","المجموع"],rows));saveButton("حساب الجمل","المجموع وفق جدول أبجد المعلن: "+sum);return;
 }
 if(k==="numeric"){
  const n=Number(val("nq-number")),metric=R("nq-metric").value;if(!Number.isInteger(n)||n<1){msg("أدخل عدداً صحيحاً موجباً.");return}
  const rows=d.surahs.map(s=>{const vv=scope(s.number),value=metric==="number"?s.number:metric==="verses"?vv.length:metric==="words"?vv.reduce((a,v)=>a+v.words.length,0):[...vv.map(v=>v.text).join(" ")].filter(ch=>/[\u0621-\u064A\u0671]/.test(ch)).length;return[s.number,s.name_ar,value,value%n,value%n===0?"نعم":"لا"]});
  const divisible=rows.filter(r=>r[2]%n===0).length,labels={number:"رقم السورة",verses:"عدد الآيات",words:"عدد الكلمات",letters:"عدد الحروف"};
  const o=out("اختبار القسمة على "+n,"المقياس: "+labels[metric]+". يعرض هذا الاختبار القيم والبواقي وفق قاعدة محددة، ولا يثبت أن التوافق مقصود.");
  o.append(table(["رقم السورة","السورة","القيمة","الباقي","تقسم على "+n+"؟"],rows));
  o.append(el("p","research-note","عدد السور التي تقبل القسمة في هذا المقياس: "+divisible+" من "+d.surahs.length+". غيّر العدد أو المقياس لإعادة الاختبار."));
  saveButton("اختبار العدد "+n,"المقياس "+labels[metric]+"؛ السور القابلة للقسمة: "+divisible+".");return;
 }
 if(k==="muqattaat"){
  const opens={2:"الم",3:"الم",7:"المص",10:"الر",11:"الر",12:"الر",13:"المر",14:"الر",15:"الر",19:"كهيعص",20:"طه",26:"طسم",27:"طس",28:"طسم",29:"الم",30:"الم",31:"الم",32:"الم",36:"يس",38:"ص",40:"حم",41:"حم",42:"حم عسق",43:"حم",44:"حم",45:"حم",46:"حم",50:"ق",68:"ن"};
  const rows=Object.entries(opens).map(([n,opening])=>{const s=Number(n),text=scope(s).map(v=>v.text).join(" "),letters=[...new Set(norm(opening).replace(/\s/g,""))];return[s,d.surahs[s-1].name_ar,opening,letters.map(c=>c+":"+[...text].filter(x=>norm(x)===c).length).join(" · ")]});
  const o=out("الحروف المقطعة","إحصاء وصفي لحروف الفاتحة في نص السورة كاملاً، ولا يستنتج دلالة أو شفرة مقصودة.");o.append(table(["السورة","اسمها","الفاتحة","تكرار الحروف"],rows));saveButton("إحصاء الحروف المقطعة","تم إحصاء حروف الفواتح في السور المدرجة.");return;
 }
 if(k==="discover"){
  const limit=num("ds-limit")||15,m=counts(),rank=[...m].sort((a,b)=>b[1]-a[1]),rare=rank.filter(x=>x[1]===1).slice(0,limit),o=out("لوحة الاكتشاف","إحصاءات محسوبة من النص المحمّل بعد التطبيع المحدد.");
  o.append(table(["المؤشر","القيمة"],[["السور",d.surahs.length],["الآيات",d.ayah_starts.length],["الكلمات",d.words.length],["الألفاظ المختلفة",m.size],["ألفاظ وردت مرة واحدة",rank.filter(x=>x[1]===1).length]]));
  o.append(el("h4","research-subtitle","الأكثر وروداً"),table(["اللفظ","التكرار"],rank.slice(0,limit)));
  o.append(el("h4","research-subtitle","عينة ألفاظ وردت مرة واحدة"),table(["اللفظ","التكرار"],rare));saveButton("لوحة الاكتشاف","عدد الكلمات "+d.words.length+"، الألفاظ المختلفة "+m.size);return;
 }
}
function buildNav(){
 const nav=R("research-nav");groups.forEach(g=>{const sec=el("section","drawer-group");sec.append(el("h3","",g.title));g.items.forEach(([k,t])=>{const b=el("button","drawer-tool",t);b.type="button";b.dataset.tool=k;b.onclick=()=>openTool(k);sec.append(b)});nav.append(sec)});
 R("tools-toggle").onclick=()=>{R("research-drawer").classList.add("open");R("research-overlay").hidden=false};
 R("drawer-close").onclick=closeDrawer;R("research-overlay").onclick=closeDrawer;
 R("research-close").onclick=()=>{R("research-workspace").hidden=true};
}
function closeDrawer(){R("research-drawer").classList.remove("open");R("research-overlay").hidden=true}
function ready(){if(chosen){fillSurahs();msg("تم تحميل الرواية. يمكنك تنفيذ التحليل.")}}
buildNav();window.addEventListener("mishkat:data-ready",ready);if(mushaf())ready();
