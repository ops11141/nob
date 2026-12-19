const groups=[
{title:"اللغة والجذور",items:[["meaning","تفسير الكلمات"],["root","خريطة الجذور"],["lemma","اللِّمّة والصيغ"],["trace","مسار الكلمة"],["frequency","إحصاء الكلمات"],["cooccur","اقتران الكلمات"]]},
{title:"العلاقات اللفظية",items:[["phrase","البحث عن العبارات"],["related","الآيات المتقاربة لفظياً"],["compare","مقارنة السور"]]},
{title:"الحروف والأعداد",items:[["letters","إحصاء الحروف"],["abjad","حساب الجُمّل"],["muqattaat","الحروف المقطعة"],["numeric","اختبار الأنماط العددية"]]},
{title:"الاستكشاف",items:[["smart","المستكشف الذكي"],["story","مسار القصة القرآنية"],["discover","اكتشف بنفسك"],["editions","القراءات والروايات"],["saved","سجل الاكتشافات"]]}
];
const R=id=>document.getElementById(id), norm=s=>String(s||"").normalize("NFC").replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").trim();
const stop=new Set("من في على الى عن ما لا ان هو هي هم هن كان كانت ثم قد يا هذا هذه ذلك تلك الذي التي الذين".split(" "));
let chosen=null;
const DEFAULT_WORD_AI_URL="https://mishkat-quran-ai.ops11141.workers.dev";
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
 if(k==="meaning")return '<div class="meaning-intro"><b>تفسير الكلمة من سياقاتها في القرآن</b><p>المنهج واحد لكل كلمة: نجمع جميع مواضع الجذر، ونحدد في كل آية صاحب الحال أو الفاعل ومتعلَّق الكلمة والحدث وأثره، ثم نقارن المواضع لاستخراج القاسم المشترك والفروق والاستثناءات. بعد ذلك فقط يأتي مستطيل مستقل أسفل الدراسة لما تذكره المعاجم.</p><ol class="meaning-method"><li>جمع الشواهد</li><li>تحليل كل سياق</li><li>تحديد المتعلَّق</li><li>المقارنة والاستنتاج</li><li>المعاجم في خانة منفصلة</li></ol></div>'+field("الكلمة أو الجذر المراد دراسته","wm-q","مثال: أسف أو سلخ أو نسلخ")+'<label class="research-field">طريقة المطابقة<select id="wm-mode"><option value="root" selected>الجذر وجميع مشتقاته — الموصى به</option><option value="exact">اللفظ المطابق بعد إزالة التشكيل</option><option value="contains">كل لفظ يحتوي على الكلمة</option></select></label>'+field("رابط وكيل الاستنتاج السياقي بالذكاء الاصطناعي (مربوط افتراضيًا)","wm-ai-url","https://…workers.dev")+'<p class="research-note">ابدأ بالجذر أو بأي صيغة قرآنية منه. البحث الجذري يعتمد الفهرس الصرفي، ولا يضم كلمات لمجرد تشابه الحروف. وكيل الاستنتاج مربوط افتراضيًا، ولا تُرسل الشواهد إليه إلا عند ضغط زر الاستنتاج.</p><button type="button" class="button gold" id="research-run">ابدأ الدراسة القرآنية</button>';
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
 if(k==="story")return '<div class="smart-intro"><span class="smart-orb">۞</span><div><b>مسارات الشخصيات في القرآن</b><p>استكشف الشخصيات والوقائع عبر سور القرآن، مع فهرس مواضع الاسم ومسار موضوعي للأحداث والشواهد.</p></div></div><label class="research-field">اختر الشخصية أو القصة<select id="story-person"></select></label><p class="research-note">يفحص الأداة النص القرآني المحمّل كاملاً عن الأسماء والبدائل المدرجة. غياب الاسم لا يعني غياب الصلة، ولا يُفترض ترتيب زمني بلا قرينة.</p><button type="button" class="button gold" id="research-run">استكشاف الشخصية</button>';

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
 fillSurahs();if(R("wm-ai-url"))R("wm-ai-url").value=localStorage.getItem("mishkat-word-ai-url")||DEFAULT_WORD_AI_URL;if(mushaf())msg("جاهز للتحليل على النص المحمّل.");
 if(k==="editions")renderEditions();if(k==="saved")renderSaved();
 if(k==="story")fillStoryPeople();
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


const storyCatalog=[
["musa","موسى","موسى","الرضيع والوحي|28:7-13;20:37-40;النشأة والخروج|28:8-21;مدين|28:22-28;العودة والنداء|20:9-36;27:7-12;28:29-35;فرعون والسحرة|7:103-137;10:75-82;20:42-76;26:10-51;الخروج والبحر|10:83-93;20:77-80;26:52-68;الميقات والعجل|7:142-156;20:83-98;التيه والعبد الصالح|5:20-26;18:60-82"],
["adam","آدم","آدم|ادم","الخلق والتعليم|2:30-33;15:26-29;38:71-72;السجود وإبليس|2:34;7:11-18;15:30-43;17:61-65;18:50;الجنة والشجرة والهبوط|2:35-39;7:19-27;20:117-123;ابنا آدم|5:27-31"],
["nuh","نوح","نوح","الدعوة والإنذار|7:59-64;11:25-34;23:23-25;71:1-20;الفلك والطوفان|11:36-44;23:27-29;54:9-15;الابن والنجاة|11:42-49;21:76-77;29:14-15;37:75-82"],
["ibrahim","إبراهيم","إبراهيم|ابراهيم","محاجة الأب والقوم|6:74-83;19:41-50;21:51-67;26:69-82;النار والنجاة|21:68-70;29:24-27;37:97-99;البشارة بالذرية|11:69-76;15:51-60;51:24-30;البيت وإسماعيل|2:124-132;14:35-41;22:26-29;الابتلاء والذبح|37:100-113"],
["ismail","إسماعيل","إسماعيل|اسماعيل","الابتلاء بالذبح|37:100-107;رفع قواعد البيت|2:125-129;ذكره وصفاته|19:54-55;21:85-86"],
["ishaq","إسحاق","إسحاق|اسحاق","البشارة بإسحاق|11:69-73;15:53-56;37:112-113;ذكره في الذرية|19:49-50;21:72-73;29:27"],
["yaqub","يعقوب","يعقوب","يوسف والرؤيا|12:4-18;فقد يوسف والصبر|12:63-87;عودة البصر واجتماع الأسرة|12:88-100;وصيته لبنيه|2:132-133;19:6-7"],
["yusuf","يوسف","يوسف","الرؤيا وبداية القصة|12:4-18;بيت العزيز والمراودة|12:19-35;السجن والرؤى|12:36-42;رؤيا الملك والتمكين|12:43-57;الإخوة وكشف الحقيقة|12:58-93;اجتماع الأسرة|12:94-101;التذكير بالقصة|12:102-111;40:34"],
["ayyub","أيوب","أيوب|ايوب","الابتلاء والدعاء|21:83-84;38:41-44;الاستجابة ورفع الضر|21:84;38:42-44;ذكره بين الأنبياء|4:163;6:84"],
["yunus","يونس","يونس|ذالنون|ذنون","خروجه والفلك|37:139-142;الالتقام والتسبيح والنجاة|21:87-88;37:143-148;التذكير بصاحب الحوت|10:98;68:48-50"],
["lut","لوط","لوط","دعوة القوم|7:80-84;11:77-83;26:160-166;الرسل والإنذار|11:69-76;15:57-72;29:31-33;النجاة والعاقبة|11:77-83;15:73-77;26:171-175;37:133-138;54:33-39"],
["shuaib","شعيب","شعيب","دعوة مدين والعدل|7:85-90;11:84-87;26:176-184;رد القوم|7:88-93;11:87-93;العاقبة|7:91-93;11:94-95;29:36-37"],
["dawud","داود","داود","الملك والتمكين|2:251;17:55;الحكمة والفصل|21:78-80;38:21-26;الزبور والتسبيح|4:163;21:79;34:10-11;38:17-20"],
["sulayman","سليمان","سليمان","الملك والحكمة|2:102;21:78-82;27:15-16;النمل والهدهد وملكة سبأ|27:17-44;الريح والجن والوفاة|21:81-82;34:12-14;38:36-40"],
["maryam","مريم","مريم","النذر والنشأة والكفالة|3:35-37;المحراب والبشارة|3:37-47;الحمل والولادة|19:16-26;العودة وكلام عيسى|19:27-36;مواضع ذكرها|21:91;23:50;66:12"],
["zakariya","زكريا","زكريا","كفالة مريم ودعاؤه|3:37-38;البشارة بيحيى|3:39-41;19:2-11;الاستجابة|21:89-90"],
["yahya","يحيى","يحيى|يحيي","البشارة والميلاد|3:39;19:7-11;الحكمة والصفات|19:12-15;ذكره بين الأنبياء|6:85;21:90"],
["isa","عيسى","عيسى|عيسي|المسيح","البشارة والميلاد|3:45-49;19:16-21;كلامه في المهد|19:22-36;الرسالة والآيات|3:49-53;5:110-115;43:57-65;الحواريون والمائدة|5:111-115;61:14;الرفع والاختلاف|4:157-172;الحوار يوم القيامة|5:109-120"],
["muhammad","محمد ﷺ","محمد|أحمد|احمد","الرسالة والقرآن|7:157-158;17:105-106;25:1-6;33:40;42:7;الهجرة ومواقف الدعوة|8:30;9:40;17:1;48:1-5;مواقف مع الجماعة|3:121-180;8:1-19;9:25-27;33:9-27;48:18-29;الخطاب والتثبيت|93:1-11;94:1-8;108:1-3;الصفات والرسالة|3:144;21:107;33:21;47:2;61:6"],
["iblis","إبليس والشيطان","إبليس|ابليس|الشيطان|شيطان|الشياطين","الامتناع عن السجود|2:34;7:11-18;15:28-43;17:61-65;18:50;38:71-85;وسوسة آدم|2:35-36;7:19-27;20:117-123;الإمهال والوعيد|7:14-18;15:36-43;17:62-65;مواضع الشياطين|6:112;26:210-212;37:6-10;72:1-15"],
["harun","هارون","هارون","طلب المؤازرة|20:29-36;25:35;28:34-35;المشاركة في الرسالة|7:122-126;20:42-48;26:13-17;موقفه من العجل|7:142-150;20:90-94"],
["pharaoh","فرعون","فرعون","بنو إسرائيل وموسى|2:49-50;7:127-141;28:3-13;مواجهة موسى والآيات|7:103-137;10:75-92;20:42-79;26:10-51;الخروج والغرق|10:90-92;17:101-104;28:40-42;44:24-31"],
["qarun","قارون","قارون","الكنوز والبطر والنصيحة|28:76-79;الخسف والعبرة|28:80-82;29:39"],
["luqman","لقمان","لقمان","الحكمة والشكر|31:12-13;وصاياه لابنه|31:13-19"],
["dhulqarnayn","ذو القرنين","قرنين","الرحلات والتمكين|18:83-91;بين السدين والردم|18:92-98"],
["talut","طالوت","طالوت","اختيار طالوت|2:246-248;التابوت والاختبار وجالوت|2:248-251"],
["jalut","جالوت","جالوت","مواجهة جالوت|2:249-251"],
["idris","إدريس","إدريس|ادريس","ذكر إدريس|19:56-57;21:85-86"],
["ilyas","إلياس","إلياس|الياس","دعوة إلياس|37:123-132;ذكره بين الأنبياء|6:85"],
["alyasa","اليسع","اليسع","ذكر اليسع|6:86;38:48"],
["dhulkifl","ذو الكفل","الكفل","ذكر ذي الكفل|21:85-86;38:48"],
["hud","هود","هود","دعوة عاد|7:65-70;11:50-57;26:123-136;رد القوم والعاقبة|7:71-72;11:58-60;26:137-140"],
["salih","صالح","صالح","دعوة ثمود والناقة|7:73-77;11:61-64;26:141-155;عقر الناقة والعاقبة|7:77-79;11:65-68;26:156-159;27:49-53"],
["haman","هامان","هامان","ذكر هامان مع فرعون|28:6-8;28:38;40:24-37"],
["samiri","السامري","السامري|سامري","فتنة العجل في غياب موسى|20:83-98"],
["queen","ملكة سبأ","سبأ|سبا","خبر الهدهد والكتاب|27:20-31;المشاورة واللقاء|27:32-44"],
["aziz","العزيز وامرأته","العزيز","يوسف في بيت العزيز|12:21-29;المراودة ونسوة المدينة|12:23-35;الاعتراف|12:50-53"],
["believer","مؤمن آل فرعون","مؤمن","إيمانه ونصحه لقومه|40:28-35;تحذيره ومجادلته|40:36-45"]
,
["motherMusa","أم موسى","—","الوحي إليها وحفظ موسى|28:7-13;20:38-40"],
["sisterMusa","أخت موسى","—","اتباعها لأخيها وإعادته إلى أمه|28:11-13"],
["pharaohWife","امرأة فرعون","—","التقاط موسى وموقف امرأة فرعون|28:9-13;دعاؤها ومثلها للمؤمنين|66:11"],
["imranWife","امرأة عمران","—","النذر والحمل وميلاد مريم|3:35-36"],
["righteousServant","العبد الصالح في قصة موسى","—","لقاء موسى به والرحلة|18:60-82"],
["caveCompanions","أصحاب الكهف","—","الفتية والاعتزال|18:9-16;النوم والبعث|18:17-26"],
["sabbathPeople","أصحاب السبت","—","الاعتداء في السبت والابتلاء|7:163-166;2:65-66"],
["elephantPeople","أصحاب الفيل","—","حادثة أصحاب الفيل|105:1-5"],
["trenchPeople","أصحاب الأخدود","—","الفتنة والعذاب والشهادة|85:4-10"],
["gardenPeople","أصحاب الجنة","—","قصة أصحاب الجنة والعزم على الحصاد|68:17-33"],
["adamSons","ابنا آدم","—","النبأ والقرابين والقتل|5:27-31"],
["noahWife","امرأة نوح","—","مثل امرأة نوح|66:10"],
["lotWife","امرأة لوط","—","موقفها وعاقبتها|7:83;11:81;15:60;26:171;27:57;29:32;66:10"],
["abuLahab","أبو لهب","أبو لهب","ذكر أبي لهب وامرأته|111:1-5"]
];
function parseStoryRefs(s){return s.split(";").map(x=>{const z=x.match(/^(\d+):(\d+)(?:-(\d+))?$/);return z?[+z[1],+z[2],+(z[3]||z[2])]:null}).filter(Boolean)}
function storyAliasMatch(w,aliases){let x=norm(w);while(x){if(aliases.some(a=>x===norm(a)))return true;if(/^[وفبكل]/.test(x)){x=x.slice(1);continue}break}return false}
function fillStoryPeople(){const s=R("story-person");if(!s)return;const old=s.value;s.replaceChildren(...storyCatalog.map(p=>new Option(p[1],p[0])));s.value=storyCatalog.some(p=>p[0]===old)?old:"musa"}
function renderStoryExplorer(){
 const d=mushaf();if(!d){msg("حمّل الرواية أولاً.");return}
 const p=storyCatalog.find(x=>x[0]===val("story-person"))||storyCatalog[0],aliases=p[2].split("|").map(norm),all=verses(),byKey=new Map(all.map(v=>[v.surah.number+":"+v.number,v]));
 const direct=all.filter(v=>v.words.some(w=>storyAliasMatch(w,aliases))),phases=[];p[3].split(";").forEach(x=>{const i=x.indexOf("|");if(i>=0)phases.push([x.slice(0,i),parseStoryRefs(x.slice(i+1))]);else if(phases.length)phases[phases.length-1][1].push(...parseStoryRefs(x))});
 const output=out("مسار "+p[1]+" في القرآن","فُحص النص المحمّل كاملاً عن صيغ الاسم والبدائل المدرجة. المراحل تصنيف بحثي للشواهد وليست ادعاءً بحسم ترتيب الأحداث.");
 const stats=el("div","story-summary");[["المراحل",phases.length],["آيات الاسم الصريح",direct.length]].forEach(([l,n])=>{const z=el("div","story-stat");z.append(el("small","",l),el("b","",String(n)));stats.append(z)});output.append(stats);
 output.append(el("p","research-note","عدد مواضع الاسم لا يساوي عدد آيات القصة: قد تروي آية حدثاً دون تسمية الشخصية، وقد يرد الاسم في تذكير عابر. راجع سياق كل شاهد، ولا تعتبر ترتيب العرض ترتيباً زمنياً قطعياً."));
 const toolbar=el("div","result-tools"),expand=el("button","tool-button","فتح جميع المراحل"),collapse=el("button","tool-button","طي جميع المراحل");expand.type=collapse.type="button";toolbar.append(expand,collapse);output.append(toolbar);
 const container=el("div","story-phases"),details=[];
 phases.forEach((phase,i)=>{const refs=[];phase[1].forEach(([sn,a,b])=>{for(let n=a;n<=b;n++){const v=byKey.get(sn+":"+n);if(v&&!refs.some(x=>x.index===v.index))refs.push(v)}});const sec=el("details","story-phase");sec.open=i===0;details.push(sec);const sum=el("summary","story-phase-summary");sum.append(el("span","story-phase-number",String(i+1).padStart(2,"0")),el("span","story-phase-title",phase[0]),el("span","story-phase-count",refs.length+" آية"));sec.append(sum);const ev=el("div","story-evidence");refs.forEach(v=>{const card=el("article","story-verse");card.append(verseButton(v),el("p","",v.text));ev.append(card)});sec.append(ev);container.append(sec)});
 expand.onclick=()=>details.forEach(x=>x.open=true);collapse.onclick=()=>details.forEach(x=>x.open=false);output.append(container);
 const idx=el("details","story-phase"),sm=el("summary","story-phase-summary");sm.append(el("span","story-phase-number","★"),el("span","story-phase-title","فهرس مواضع الاسم الصريح"),el("span","story-phase-count",direct.length+" آية"));idx.append(sm,el("p","research-note","فهرس آلي بحسب الألفاظ البديلة المسجلة، وليس حكماً بأن كل موضع يروي القصة."));const ev=el("div","story-evidence");direct.forEach(v=>{const card=el("article","story-verse");card.append(verseButton(v),el("p","",v.text));ev.append(card)});idx.append(ev);output.append(idx);
 output.append(el("p","research-note","حدود العمل: أُدرجت شخصيات ذات حضور قرآني واضح مع شواهد أولية ومسارات منتقاة. هذا ليس حصرًا نهائياً لكل إحالة بالضمير أو السياق، ولا يعني أن كل شخصية لها قصة متصلة."));
 saveButton("مسار "+p[1],"المراحل "+phases.length+"؛ مواضع الاسم "+direct.length+".");
}

async function runWordMeaning(){
 const q=val("wm-q"),mode=val("wm-mode")||"exact",aiUrl=(val("wm-ai-url")||DEFAULT_WORD_AI_URL).replace(/\/$/,"");
 if(aiUrl)localStorage.setItem("mishkat-word-ai-url",aiUrl);
 if(!q){msg("اكتب كلمة أولاً.");return}
 const d=mushaf();if(!d){msg("حمّل الرواية أولاً.");return}
 const needle=norm(q),all=verses(),hits=[],neighbor=new Map(),forms=new Map(),surahCounts=new Map();
 let occurrences=0,rootWordIndexes=null,rootCodes=[];
 if(mode==="root"){
  if(api()?.getCurrentKey?.()!=="hafs"){msg("البحث بالجذر متاح حالياً لفهرس حفص فقط. اختر حفص ثم أعد البحث.");return}
  try{
   const morph=api()?.getMorphology?.()||await api().loadMorphology();
   const rootLetters={"ا":"A","ء":"'","ب":"b","ت":"t","ث":"v","ج":"j","ح":"H","خ":"x","د":"d","ذ":"*","ر":"r","ز":"z","س":"s","ش":"$","ص":"S","ض":"D","ط":"T","ظ":"Z","ع":"E","غ":"g","ف":"f","ق":"q","ك":"k","ل":"l","م":"m","ن":"n","ه":"h","و":"w","ي":"y","ى":"Y","ة":"p"};
   const directRoot=[...needle].map(ch=>rootLetters[ch]||"").join("");
   if(directRoot&&morph.rootIndex[directRoot])rootCodes=[directRoot];
   else{
    // استنتاج الجذر من لفظ قرآني مطابق تماماً بعد إزالة التشكيل؛ لا نستخدم المطابقة الجزئية هنا.
    const exactIndexes=new Set();
    d.words.forEach((word,index)=>{if(norm(word)===needle)exactIndexes.add(index)});
    const inferred=[];
    if(exactIndexes.size)Object.entries(morph.rootIndex||{}).forEach(([root,indexes])=>{if(indexes.some(index=>exactIndexes.has(index)))inferred.push(root)});
    if(inferred.length===1)rootCodes=inferred;
    else if(inferred.length>1){msg("هذا اللفظ مرتبط بأكثر من جذر في الفهرس: "+inferred.join("، ")+". لم نخلط النتائج؛ ابحث عن الجذر المقصود مباشرة.");return}
   }
   if(!rootCodes.length){msg("لم يُعثر على جذر مطابق في الفهرس الصرفي. لم نستخدم التشابه أو احتواء الحروف لتخمين الجذر. جرّب كتابة الجذر الثلاثي أو اللفظ القرآني مضبوطاً دون تشكيل.");return}
   rootWordIndexes=new Set(morph.rootIndex[rootCodes[0]]||[]);
  }catch(error){msg("تعذر تحميل فهرس الجذور: "+error.message);return}
 }
 all.forEach(v=>{
  const indexes=[];
  v.words.forEach((w,i)=>{
   const key=norm(w),globalIndex=v.start+i,match=mode==="root"?rootWordIndexes.has(globalIndex):mode==="contains"?key.includes(needle):key===needle;
   if(match){indexes.push(i);occurrences++;forms.set(key,(forms.get(key)||0)+1)}
  });
  if(!indexes.length)return;
  hits.push({verse:v,indexes});
  surahCounts.set(v.surah.name_ar,(surahCounts.get(v.surah.name_ar)||0)+1);
  indexes.forEach(i=>[-2,-1,1,2].forEach(offset=>{
   const word=norm(v.words[i+offset]||"");
   if(!word||word===needle||word.length<2)return;
   const key=(offset<0?"قبل: ":"بعد: ")+word;
   neighbor.set(key,(neighbor.get(key)||0)+1);
  }));
 });
 const matchLabel=mode==="root"?"الجذر الصرفي المحدد: "+rootCodes[0]:mode==="contains"?"كل لفظ يحتوي على النص المدخل":"اللفظ المطابق بعد إزالة التشكيل";
 const o=out("دراسة كلمة: "+q,"المطابقة: "+matchLabel+". العدّ من الرواية المحمّلة حالياً: "+(api()?.getEditions?.()?.[api()?.getCurrentKey?.()]?.name||"الرواية الحالية")+".");
 if(mode==="root")o.append(el("p","research-note","تم اعتماد جذر واحد مطابق في الفهرس الصرفي: "+rootCodes[0]+". لم تُضم كلمات لمجرد تشابه الحروف أو احتواء اللفظ على جزء من الكلمة."));
 const stats=el("div","meaning-stats");
 [["مرات الورود",occurrences],["الآيات",hits.length],["السور",surahCounts.size]].forEach(([label,value])=>{const x=el("div","meaning-stat");x.append(el("small","",label),el("b","",String(value)));stats.append(x)});
 o.append(stats);
 if(!hits.length){o.append(el("p","research-note","لم يظهر تطابق قرآني بهذه الطريقة. سيظل بإمكانك الاطلاع على المدخل المعجمي أدناه؛ فالمعجم مستقل عن وجود اللفظ في النص المحمّل."));}
 o.append(el("h4","research-subtitle","الصيغ التي طابقت البحث"));
 o.append(table(["الصيغة في النص بعد التطبيع","عدد الورود"],[...forms].sort((a,b)=>b[1]-a[1]).map(([word,count])=>[word,count])));
 o.append(el("h4","research-subtitle","مواضع الكلمة في الآيات"));
 hits.forEach(({verse,indexes})=>{
  const card=el("article","meaning-verse");
  card.append(verseButton(verse));
  const p=el("p","meaning-verse-text");
  verse.words.forEach((word,i)=>{const span=el("span","",word+" ");if(indexes.includes(i)){const mark=el("mark","",word);span.replaceChildren(mark)}p.append(span)});
  card.append(p,el("small","meaning-meta","عدد المطابقات في الآية: "+indexes.length));
  card.append(el("small","meaning-meta","السياق: سورة "+verse.surah.name_ar+" · الآية "+verse.number));
  o.append(card);
 });
 const sortedNeighbors=[...neighbor].sort((a,b)=>b[1]-a[1]).slice(0,20);
 const context=el("section","meaning-section");
 context.append(el("h4","research-subtitle","ملاحظات سياقية قابلة للفحص"));
 context.append(el("p","research-note","هذه إحصاءات للألفاظ القريبة من الكلمة داخل الآيات، وليست تفسيراً لمعناها. افحص كل موضع في سياقه الكامل."));
 if(sortedNeighbors.length)context.append(table(["اللفظ القريب","عدد مرات ظهوره بجوار الكلمة"],sortedNeighbors.map(([word,count])=>[word,count])));
 context.append(el("p","research-note","توزيع الآيات بحسب السور: "+[...surahCounts].map(([name,count])=>name+" ("+count+")").join("، ")));
 o.append(context);
 const analysis=el("section","meaning-section");
 analysis.append(el("h4","research-subtitle","أولاً: الاستنتاج من سياقات القرآن"));
 analysis.append(el("p","research-note","هذا القسم لا يستخدم المعاجم. نحدد في كل موضع صاحب الحال أو الفاعل، ومتعلَّق الكلمة، والحدث، وأثره، ثم نقارن جميع المواضع لاستخراج القاسم المشترك والفروق والاستثناءات. النتيجة استنتاج تدبري قابل للمراجعة، وليست نصاً قرآنياً ولا حكماً قطعياً."));
 const curatedStudies={
  "Asf":{
   title:"دراسة مادة (أ س ف) من مواضعها القرآنية",
   observations:[
    [12,84,"يوسف 84 — الحسرة على فقد نبي","صاحب الأسف يعقوب، ومتعلَّقه يوسف. لم يكن يوسف عند يعقوب ابناً مفقوداً فحسب؛ فقد عرف من رؤياه عظيم شأنه ونبوته، والنبي يأتي بالدين والهداية. لذلك جاء النداء «يا أسفى على يوسف» حسرةً على غياب نبي، وظهر أثرها في ابيضاض عينيه من الحزن وكظمه له."],
    [7,150,"الأعراف 150 — الحسرة والغضب لانحراف القوم","صاحب الأسف موسى، ومتعلَّقه انحراف قومه إلى عبادة العجل بعد غيابه. اقترن الأسف بالغضب، وظهر أثره في مواجهته قومه وإلقاء الألواح؛ فهو ألم وحسرة على ضياع التوحيد والدين، لا مجرد حزن عام."],
    [20,86,"طه 86 — الحسرة على نقض العهد وعبادة العجل","تكرر وصف موسى بأنه «غضبان أسفاً» حين رجع إلى قومه فوجدهم قد أخلفوا موعده وانحرفوا. متعلَّق الأسف هنا أيضاً ضياع الدين والانحراف عن الهداية، وظهر أثره في عتابه قومه وتذكيرهم بوعد الله وغضبه."],
    [18,6,"الكهف 6 — الحسرة على الإعراض عن الإيمان","متعلَّق الأسف عدم إيمان المخاطَبين بالحديث والوحي. بلغت حسرة الرسول ﷺ عليهم حداً حذّره الله معه من إهلاك نفسه؛ فالأسف هنا ألم شديد على ضياع الهداية وإعراض الناس عن الدين."],
    [43,55,"الزخرف 55 — معاندة الحق واستيجاب الغضب","الفعل «آسفونا» مسند إلى فرعون وقومه، ومتعلَّقه معاندتهم الحق ورسول الله. جاء بعده الانتقام والإغراق؛ فهم فعلوا ما استوجب الغضب عليهم بسبب إصرارهم على الكفر والانحراف عن الدين."]
   ],
   conclusion:"القاسم المشترك بين المواضع الخمسة أن الأسف ليس اعتذاراً، بل حزن وحسرة شديدة يرتبط متعلَّقها بضياع الدين أو الهداية أو الانحراف عنهما: يعقوب يتحسر على فقد يوسف النبي، وموسى يتحسر ويغضب لعبادة قومه العجل، والرسول ﷺ يتحسر على إعراض قومه عن الإيمان، وقوم فرعون يعاندون الحق حتى يستوجبوا الغضب والانتقام. ففقد الابن حزن، أما الأسف في هذه السياقات فهو ألم وحسرة على أمر ديني عظيم ضاع أو انحرف عنه الناس."
  },
  "slx":{
   title:"دراسة مادة (س ل خ) من مواضعها القرآنية",
   observations:[
    [36,37,"يس 37 — النهار المنسلخ لا يعود","المسلوخ هو النهار، و«منه» تعود إلى الليل. النهار الذي ذهب انقطع بما فيه، لا يعود ولا يتكرر، ثم تأتي النتيجة: «فَإِذَا هُم مُّظْلِمُونَ»."],
    [9,5,"التوبة 5 — انقضاء الأشهر الحرم","انسلخت مدة الأشهر الحرم وانقطعت، فلا تعود تلك المدة بما كان فيها، وانتقل الحكم إلى ما بعد انقضائها."],
    [7,175,"الأعراف 175 — الانسلاخ من الآيات","الذي آتاه الله آياته انسلخ منها؛ فكما لا يمكن إرجاع جلد الذبيحة بعد سلخه، لا يستطيع الرجوع إلى الآيات بعد هذا الانفصال التام، فأتبعه الشيطان وكان من الغاوين."]
   ],
   conclusion:"أصل السلخ سلخ جلد الذبيحة: فصل تام تنقطع فيه الشعيرات والأوردة، فلا يمكن إرجاع الجلد أبداً. القاسم المشترك في المواضع الثلاثة انفصال تام لا رجوع معه إلى الحال الأولى: من انسلخ من الآيات لا يرجع إليها، والأشهر الحرم إذا انسلخت مضت مدتها، والنهار المنسلخ من الليل ذهب بما فيه ولا يعود."
  }
 };
 const studyKey=rootCodes[0]||"";
 const study=curatedStudies[studyKey]||null;
 if(study){
  analysis.append(el("h4","research-subtitle",study.title));
  study.observations.forEach(([surahNo,ayahNo,label,observation])=>{
   const verse=all.find(v=>v.surah.number===surahNo&&v.number===ayahNo);
   if(!verse)return;
   const card=el("article","meaning-verse");
   card.append(el("b","meaning-context-title",label));
   card.append(el("p","meaning-verse-text",verse.text));
   card.append(el("p","meaning-analysis-text",observation));
   analysis.append(card);
  });
  analysis.append(el("h4","research-subtitle","المحور المشترك والفروق بين المواضع"));
  analysis.append(el("p","meaning-analysis-conclusion",study.conclusion));
 }else{
  analysis.append(el("p","research-note","طُبّق المنهج نفسه على هذه الكلمة: بطاقة مستقلة لكل موضع لتحديد صاحب الحال أو الفاعل، ومتعلَّق الكلمة، والحدث، وأثره في تتمة السياق. بعد فحص جميع البطاقات تُقارن المواضع لاستخراج القاسم المشترك والفروق والاستثناءات، دون الرجوع إلى المعاجم في هذا القسم."));
  hits.forEach(({verse,indexes})=>{
   const card=el("article","meaning-verse");
   const prev=all[verse.index-1],next=all[verse.index+1];
   card.append(el("b","meaning-context-title","تحليل الموضع — سورة "+verse.surah.name_ar+" · الآية "+verse.number));
   if(prev)card.append(el("small","meaning-meta","السياق السابق: "+prev.text));
   const p=el("p","meaning-verse-text");
   verse.words.forEach((word,i)=>{const span=el("span","",word+" ");if(indexes.includes(i))span.replaceChildren(el("mark","",word));p.append(span)});
   card.append(p);
   if(next)card.append(el("small","meaning-meta","السياق اللاحق: "+next.text));
   const localWords=verse.words.map((w,i)=>({w,i})).filter(x=>indexes.some(ix=>Math.abs(ix-x.i)<=3));
   const facts=el("ul","meaning-context-facts");
   [["الصيغة المطابقة",indexes.map(i=>verse.words[i]).join("، ")],["التركيب القريب",localWords.map(x=>x.w).join(" ")],["عناصر يجب تحديدها من السياق","صاحب الحال أو الفاعل · متعلَّق الكلمة · الحدث · الأثر أو النتيجة في تتمة الآية"]].forEach(([label,value])=>{const li=el("li","");li.append(el("b","",label+": "),document.createTextNode(value));facts.append(li)});
   card.append(facts);
   const note=document.createElement("textarea");note.className="meaning-notes meaning-context-note";note.placeholder="استنتاج هذا الموضع: من صاحب الحال أو الفاعل؟ ما متعلَّق الكلمة؟ وما الحدث وأثره؟";
   const noteKey="mishkat-word-context:"+needle+":"+verse.surah.number+":"+verse.number;
   note.value=localStorage.getItem(noteKey)||"";
   note.addEventListener("input",()=>localStorage.setItem(noteKey,note.value));
   card.append(note);
   analysis.append(card);
  });
  analysis.append(el("h4","research-subtitle","المقارنة واستخراج القاسم المشترك"));
  analysis.append(el("p","meaning-analysis-conclusion","اختبر أي معنى مقترح على جميع المواضع السابقة، لا على موضع واحد. اذكر ما يجمع الاستعمالات، وما يختلف باختلاف الصيغة أو المتعلَّق أو السياق، وأي شاهد يقاوم التعميم، ثم صغ الاستنتاج بحدوده."));
  [["common","القاسم المشترك بين جميع المواضع"],["differences","الفروق والاستثناءات بين المواضع"],["conclusion","الاستنتاج المحتمل من سياقات القرآن"]].forEach(([key,label])=>{
   const field=document.createElement("textarea");field.className="meaning-notes meaning-synthesis-note";field.placeholder=label+"…";field.setAttribute("aria-label",label);
   const storageKey="mishkat-word-synthesis:"+needle+":"+key;
   field.value=localStorage.getItem(storageKey)||"";
   field.addEventListener("input",()=>localStorage.setItem(storageKey,field.value));
   analysis.append(el("h4","research-subtitle",label),field);
  });
 }
 const aiBox=el("section","meaning-ai-box");
 aiBox.append(el("h4","research-subtitle","الاستنتاج الآلي من جميع السياقات"));
 aiBox.append(el("p","research-note","وكيل Cloudflare مربوط افتراضيًا؛ وعند ضغط الزر تُرسل إليه الآيات المطابقة وسياقها القريب فقط ليحلل كل موضع، ويحدد المتعلَّق، ويقارن المواضع، ويستخرج القاسم المشترك والفروق والاستثناءات. لا تُستخدم المعاجم في هذا الاستنتاج؛ فهي في المستطيل المنفصل أسفل الدراسة."));
 const aiButton=el("button","button gold","استنتج المعنى من جميع السياقات");aiButton.type="button";
 const aiResult=el("div","meaning-ai-result","لم يُطلب الاستنتاج الآلي بعد.");aiResult.setAttribute("aria-live","polite");
 aiButton.addEventListener("click",async()=>{
  if(!aiUrl){aiResult.textContent="تعذر تحديد رابط وكيل الاستنتاج السياقي. أعد بدء الدراسة ثم اضغط هذا الزر.";return}
  if(!/^https:\/\//.test(aiUrl)){aiResult.textContent="رابط الوكيل يجب أن يبدأ بـ https://";return}
  if(!hits.length){aiResult.textContent="لا توجد شواهد قرآنية مطابقة لإرسالها إلى الوكيل.";return}
  aiButton.disabled=true;aiButton.textContent="جارٍ تحليل جميع السياقات…";
  try{
   const editionName=api()?.getEditions?.()?.[api()?.getCurrentKey?.()]?.name||"الرواية الحالية";
   const rootCode=rootCodes[0]||needle;
   const versePayload=({verse,indexes})=>({surah:verse.surah.name_ar,surahNumber:verse.surah.number,ayah:verse.number,matchedForms:indexes.map(i=>verse.words[i]),before:all[verse.index-1]?.text||"",text:verse.text,after:all[verse.index+1]?.text||""});
   const postToWorker=async(body)=>{
    const response=await fetch(aiUrl,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const data=await response.json().catch(()=>({}));
    if(!response.ok||!data.analysis)throw new Error((data.error||"تعذر الحصول على تحليل من الوكيل.")+(data.detail?" ("+data.detail+")":""));
    return data;
   };
   // الكلمات كثيرة المواضع تُقسَّم دفعات لا تتجاوز حد الوكيل، ثم تُدمج دراساتها
   // في استنتاج واحد، حتى لا يُسقط أي شاهد وحتى تشمل الأداة كل الكلمات.
   const CHUNK_SIZE=100;
   const chunks=[];
   for(let i=0;i<hits.length;i+=CHUNK_SIZE)chunks.push(hits.slice(i,i+CHUNK_SIZE));
   const analyses=[];
   for(let i=0;i<chunks.length;i++){
    aiResult.textContent=chunks.length>1
     ?"جارٍ تحليل الدفعة "+(i+1)+" من "+chunks.length+" ("+hits.length+" آية إجمالاً)… قد يستغرق هذا وقتاً أطول للكلمات كثيرة المواضع، فلا تضغط الزر مرة ثانية."
     :"جارٍ إرسال الشواهد إلى الوكيل وتحليل كل موضع ثم مقارنتها…";
    const data=await postToWorker({word:q,root:rootCode,edition:editionName,chunkIndex:i+1,chunkCount:chunks.length,verses:chunks[i].map(versePayload)});
    analyses.push(data.analysis);
   }
   let finalData;
   if(analyses.length===1){
    finalData={analysis:analyses[0],notice:"هذا استنباط مساعد قابل للمراجعة، وليس تفسيراً قطعياً. راجع نص كل آية في المصحف."};
   }else{
    // دمج هرمي: مجموعات من 6 دراسات مع مراجعها فقط، حتى لا يتضخم طلب الدمج
    // للجذور الكبيرة جداً، ولا يُسقط أي مرجع في أي مستوى.
    let level=analyses.map((analysis,i)=>({analysis,refs:chunks[i].map(({verse})=>verse.surah.name_ar+" "+verse.surah.number+":"+verse.number)}));
    let round=0;
    while(level.length>1){
     round++;const next=[];
     for(let i=0;i<level.length;i+=6){
      const group=level.slice(i,i+6);
      if(group.length===1){next.push(group[0]);continue}
      aiResult.textContent="اكتمل تحليل الدفعات، وجارٍ دمجها هرمياً (مستوى "+round+")…";
      const merged=await postToWorker({mode:"synthesize",word:q,root:rootCode,edition:editionName,analyses:group.map(x=>x.analysis),refs:group.flatMap(x=>x.refs)});
      next.push({analysis:merged.analysis,refs:group.flatMap(x=>x.refs)});
     }
     level=next;
    }
    finalData={analysis:level[0].analysis,notice:"هذا استنباط مساعد قابل للمراجعة، وليس تفسيراً قطعياً. راجع نص كل آية في المصحف."};
   }
   aiResult.textContent=finalData.analysis+(finalData.notice?"\n\n"+finalData.notice:"");
  }catch(error){aiResult.textContent="تعذر إكمال الاستنتاج الآلي: "+error.message}
  aiButton.disabled=false;aiButton.textContent="استنتج المعنى من جميع السياقات";
 });
 aiBox.append(aiButton,aiResult);
 analysis.append(aiBox);
 const notes=document.createElement("textarea");notes.id="wm-notes";notes.className="meaning-notes";notes.placeholder="اكتب ملاحظتك واستنتاجك بعد مقارنة السياقات…";
 const save=el("button","button gold","حفظ ملاحظاتي في هذا المتصفح");save.type="button";
 save.addEventListener("click",()=>{const key="mishkat-word-meaning:"+needle;localStorage.setItem(key,notes.value);save.textContent="تم حفظ الملاحظات محلياً"});
 notes.value=localStorage.getItem("mishkat-word-meaning:"+needle)||"";
 analysis.append(el("h4","research-subtitle","ملاحظات الباحث"),notes,save);
 o.append(analysis);
 const lex=el("section","meaning-section meaning-lexicon");
 lex.append(el("h4","research-subtitle","ثانياً: ما تذكره المعاجم — خانة منفصلة"));
 lex.append(el("p","research-note","هذا المستطيل أسفل التحليل السياقي ومستقل عنه؛ لم تُستخدم مادته في استنتاج المعنى من آيات القرآن، ولا يُجعل بديلاً عن فحص جميع السياقات."));
 const result=el("div","meaning-dictionary-result","جارٍ تحميل المدخل المعجمي داخل هذا المستطيل…");
 lex.append(result);
 o.append(lex);
 const localLexicon={
  "اسف":{title:"مادة (أ س ف) — خلاصة ما تذكره المعاجم",entries:[
   ["لسان العرب — ابن منظور","يذكر أن الأسف يكون في المبالغة في الحزن والغضب، وأن «أسف على ما فاته» تأتي بمعنى تلهّف، كما يذكر استعماله للغضب، ويورد أن الأسيف قد يكون سريع الحزن رقيقاً."],
   ["مقاييس اللغة — ابن فارس","يردّ المادة إلى أصل يدل على الفوت والتلهّف وما يشبههما، ويذكر أن الأسف قد يأتي بمعنى الغضب."],
   ["مفردات ألفاظ القرآن — الراغب الأصفهاني","يجمع بين الحزن والغضب، ويذكر إمكان استعمال اللفظ لكل واحد منهما بحسب السياق."]
  ],note:"تتفق هذه النقول على أن المادة لا تنحصر في معنى واحد؛ ففيها الحزن والتلهف، وفي بعض الاستعمالات الغضب. هذا عرض معجمي منفصل، ولا يُجعل بديلاً عن فحص الآيات."}
 };
 const lexKey=needle.replace(/[ًٌٍَُِّْ\s]/g,"").replace(/^يا/,"");
 const entry=localLexicon[lexKey]||(rootCodes[0]==="Asf"||["اسفا","اسفي","اسفون","اسفونا"].includes(lexKey)?localLexicon["اسف"]:null);
 if(entry){
  result.replaceChildren(el("b","meaning-context-title",entry.title));
  entry.entries.forEach(([source,summary])=>{const item=el("article","meaning-verse");item.append(el("b","meaning-meta",source),el("p","meaning-analysis-text",summary));result.append(item)});
  result.append(el("p","research-note",entry.note));
  result.dataset.source="خلاصات معجمية من لسان العرب ومقاييس اللغة ومفردات الراغب";
 }else{
  result.textContent="لم تُضف بعد مادة معجمية موثقة لهذه الكلمة في النسخة المحلية. لن نعرض نصاً مخمّناً أو نتيجة فارغة على أنها مادة معجمية. ستُضاف المادة بعد مراجعة مصدر معجمي محدد، وتبقى هذه الخانة منفصلة عن الاستنتاج السياقي أعلاه.";
 }
 saveButton("تفسير الكلمات: "+q,"عدد الورود: "+occurrences+" في "+hits.length+" آية ضمن "+surahCounts.size+" سورة. طريقة المطابقة: "+mode+".");
}
function run(k){
 if(k==="meaning"){runWordMeaning();return}
 if(k==="smart"){runSmartExplorer();return}
 if(k==="story"){fillStoryPeople();renderStoryExplorer();return}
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
 const storyShortcut=R("story-home-shortcut");if(storyShortcut)storyShortcut.addEventListener("click",()=>{R("research-workspace").hidden=false;openTool("story");document.getElementById("research-workspace").scrollIntoView({behavior:"smooth",block:"start"});});
 R("drawer-close").onclick=closeDrawer;R("research-overlay").onclick=closeDrawer;
 R("research-close").onclick=()=>{R("research-workspace").hidden=true};
}
function closeDrawer(){R("research-drawer").classList.remove("open");R("research-overlay").hidden=true}
function ready(){if(chosen){fillSurahs();if(chosen==="story")run("story");else msg("تم تحميل الرواية. يمكنك تنفيذ التحليل.")}}
buildNav();openTool("story");window.addEventListener("mishkat:data-ready",ready);if(mushaf())ready();
