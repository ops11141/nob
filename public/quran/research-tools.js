import {REVELATION_ORDER,REVELATION_ORDER_NOTE,revelationRank,normalizeArabic,parseQuery,searchVerses} from "./research-core.js?v=20261222-1850";
import {cooccurrenceStats,collocations,ngrams,surahFingerprint,relatedVerses,letterDistribution,abjadValue,hypothesisTest,adjustPValues,discoveryScan} from "./research-stats.js?v=20261222-1850";
import {alignEditions,summarizeAlignment,wordDiff,createNotebookEntry,exportNotebookJSON,importNotebookJSON,exportNotebookMarkdown,encodeShareState,decodeShareState} from "./research-notebook.js?v=20261222-1850";
const groups=[
{title:"اللغة والجذور",items:[["meaning","تفسير الكلمات"],["root","خريطة الجذور"],["lemma","اللِّمّة والصيغ"],["trace","مسار الكلمة"],["frequency","إحصاء الكلمات"],["cooccur","اقتران الكلمات"]]},
{title:"العلاقات اللفظية",items:[["phrase","البحث عن العبارات"],["related","الآيات المتقاربة لفظياً"],["compare","مقارنة السور"]]},
{title:"الحروف والأعداد",items:[["letters","إحصاء الحروف"],["abjad","حساب الجُمّل"],["muqattaat","الحروف المقطعة"],["numeric","اختبار الأنماط العددية"]]},
{title:"الاستكشاف",items:[["smart","المستكشف الذكي"],["story","مسار القصة القرآنية"],["discover","اكتشف بنفسك"],["editions","القراءات والروايات"],["saved","سجل الاكتشافات"]]}
];
groups.push({title:"الشبكات التفاعلية",items:[["interactive","نسخة تفاعلية"],["interactive2","نسخة تفاعلية مطورة"]]});
const R=id=>document.getElementById(id), norm=s=>String(s||"").normalize("NFC").replace(/([ٱا])ل[ً-ٕ]*ّي/g,"$1للي").replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g,"").replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").trim();
const stop=new Set("من في على الى عن ما لا ان هو هي هم هن كان كانت ثم قد يا هذا هذه ذلك تلك الذي التي الذين".split(" "));
let chosen=null;
const DEFAULT_WORD_AI_URL="https://mishkat-quran-ai.ops11141.workers.dev";
const BW_ARABIC={"'":"ء",A:"ا",b:"ب",t:"ت",v:"ث",j:"ج",H:"ح",x:"خ",d:"د","*":"ذ",r:"ر",z:"ز",s:"س","$":"ش",S:"ص",D:"ض",T:"ط",Z:"ظ",E:"ع",g:"غ",f:"ف",q:"ق",k:"ك",l:"ل",m:"م",n:"ن",h:"ه",w:"و",y:"ي",Y:"ى",p:"ة","&":"ؤ","}":"ئ",">":"أ","<":"إ","|":"آ","{":"ٱ",a:"\u064E",i:"\u0650",u:"\u064F",F:"\u064B",N:"\u064C",K:"\u064D","~":"\u0651","`":"\u0670","^":"\u0653",o:"\u0652","#":"ء"};
function bwToArabic(code){const text=String(code??"");if(!/[A-Za-z$*{}<>|&~`]/.test(text))return text;return [...text].map(ch=>BW_ARABIC[ch]??"").join("")}
function featureLabel(value){const t=bwToArabic(value&&typeof value==="object"?(value.value??value.feature??value.term??value.root??value.lemma??""):value);return t||"—"}
function featureType(type){return {root:"جذر",lemma:"لِمّة",word:"لفظ",form:"صيغة",term:"لفظ",token:"لفظ",both:"جذر ولِمّة"}[type]||"عنصر"}
function safeText(x){
 if(x==null)return "—";
 if(typeof x==="number")return Number.isFinite(x)?String(x):"—";
 if(Array.isArray(x))return x.map(safeText).filter(t=>t&&t!=="—").join("، ")||"—";
 if(typeof x==="object"){
  if(x.text)return safeText(x.text);
  if(x.value!==undefined||x.feature!==undefined||x.term!==undefined||x.root!==undefined||x.lemma!==undefined)return featureLabel(x);
  if(x.name_ar)return safeText(x.name_ar);
  if(x.label)return safeText(x.label);
  if(x.name)return safeText(x.name);
  return "—";
 }
 const t=String(x);
 return /^(undefined|NaN|null|\[object Object\])$/.test(t.trim())?"—":t;
}
function userError(error){
 const raw=String(error?.message||error||"");
 if(!/[\u0600-\u06FF]/.test(raw))return "حدث خطأ غير متوقع؛ أعد المحاولة.";
 const cleaned=raw.replace(/https?:\/\/\S+/g,"").replace(/[A-Za-z][A-Za-z0-9_.-]*/g,"").replace(/\(\s*\)/g,"").replace(/\s{2,}/g," ").replace(/\s+([،؛:.])/g,"$1").trim();
 return cleaned||"حدث خطأ غير متوقع؛ أعد المحاولة.";
}
function surahName(n){const d=mushaf();return d?.surahs?.[Number(n)-1]?.name_ar||"سورة غير معروفة"}
function api(){return window.MishkatData}
function mushaf(){return api()?.getMushaf?.()||null}
function verses(){
 const d=mushaf();if(!d)return[];let si=0;
 return d.ayah_starts.map((st,i)=>{while(si+1<d.surahs.length&&d.surahs[si+1].first_ayah<=i)si++;const en=d.ayah_starts[i+1]??d.words.length;return{index:i,start:st,end:en,number:i-d.surahs[si].first_ayah+1,surah:d.surahs[si],words:d.words.slice(st,en),text:d.words.slice(st,en).join(" ")}});
}
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=safeText(txt);return n}
function table(head,rows){const t=el("table","research-table"),h=el("thead"),hr=el("tr");head.forEach(x=>hr.append(el("th","",x)));h.append(hr);t.append(h);const b=el("tbody");rows.forEach(row=>{const r=el("tr");row.forEach(x=>r.append(el("td","",safeText(x))));b.append(r)});t.append(b);return t}
function out(title,desc){const o=R("research-output");o.replaceChildren(el("h3","research-result-title",title));if(desc)o.append(el("p","research-note",desc));return o}
function msg(s){const o=R("research-output");o.replaceChildren(el("p","research-note",s))}
function field(label,id,placeholder){return '<label class="research-field">'+label+'<input id="'+id+'" placeholder="'+(placeholder||"")+'"></label>'}
function sel(label,id){return '<label class="research-field">'+label+'<select id="'+id+'"></select></label>'}
function val(id){return R(id)?.value?.trim()||""}
function num(id){return Number(R(id)?.value||0)}

function toolLinks(items){const box=el("div","tool-links");items.forEach(([tool,label,fields])=>{const b=el("button","",label);b.type="button";b.onclick=()=>openToolWith(tool,fields||{});box.append(b)});return box}
function openToolWith(tool,fields={}){openTool(tool);Object.entries(fields).forEach(([id,value])=>{const n=R(id);if(n)n.value=value});}
function barRows(rows){const box=el("div","");const max=Math.max(1,...rows.map(r=>Number.isFinite(r[1])?r[1]:0));rows.forEach(([label,value,suffix])=>{const v=Number.isFinite(value)?value:0;const row=el("div","bar-row");row.append(el("span","",safeText(label)));const track=el("div","bar-track"),fill=el("div","bar-fill");fill.style.width=Math.max(2,v/max*100)+"%";track.append(fill);row.append(track,el("b","",safeText(value)+(suffix||"")));box.append(row)});return box}
function downloadText(name,text,type="text/plain;charset=utf-8"){const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),500)}
function notebookEntries(){try{return JSON.parse(localStorage.getItem("mishkat-notebook")||"[]")}catch{return[]}}
function saveNotebookEntries(entries){localStorage.setItem("mishkat-notebook",JSON.stringify(entries.slice(-200)))}

function refsVerses(refs,list,limit=3){const byRef=new Map((list||verses()).map(v=>[v.surah.number+":"+v.number,v]));return (refs||[]).slice(0,limit).map(ref=>{const v=byRef.get(ref);return v?"﴿"+v.text+"﴾ ("+v.surah.name_ar+" "+v.number+")":"شاهد غير متاح في النص المحمّل"}).join("\n")}
function verseRecords(list){return list.map(v=>({ref:v.surah.number+":"+v.number,surah:v.surah,number:v.number,start:v.start,words:v.words,text:v.text}))}
let morphParallelCache=null;
async function morphParallel(list){
 if(api()?.getCurrentKey?.()!=="hafs")return null;
 let morph;try{morph=api()?.getMorphology?.()||await api().loadMorphology()}catch{return null}
 if(!morphParallelCache){
  const all=verses(),entries=all.map(v=>v.words.map(()=>({})));
  const put=(index,kind,code)=>{let lo=0,hi=all.length-1;while(lo<=hi){const mid=(lo+hi)>>1;if(all[mid].start<=index){if(index<all[mid].end){entries[mid][index-all[mid].start][kind]=code;return}lo=mid+1}else hi=mid-1}};
  Object.entries(morph.rootIndex||{}).forEach(([code,idx])=>idx.forEach(i=>put(i,"root",code)));
  Object.entries(morph.lemmaIndex||{}).forEach(([code,idx])=>idx.forEach(i=>put(i,"lemma",code)));
  morphParallelCache=new Map(all.map((v,i)=>[v.surah.number+":"+v.number,entries[i]]));
 }
 return list.map(v=>morphParallelCache.get(v.surah.number+":"+v.number)||[]);
}
async function morphIndex(){if(api()?.getCurrentKey?.()!=="hafs")return null;try{return api()?.getMorphology?.()||await api().loadMorphology()}catch{return null}}
function fmt(x,d=3){return x==null||!Number.isFinite(x)?"—":Number(x).toFixed(d)}
function fillSurahs(){
 const d=mushaf();if(!d)return;
 const allScope=new Set(["fq-surah","tr-surah","co-surah","ph-surah","re-surah","lt-surah","lt-compare"]);["fq-surah","tr-surah","co-surah","ph-surah","re-surah","lt-surah","ab-surah","ni-surah","ni2-surah","cp-one","cp-two","ed-surah","lt-compare"].forEach(id=>{const s=R(id);if(s){const opts=d.surahs.map(x=>new Option(x.number+" — "+x.name_ar,String(x.number)));s.replaceChildren(...(allScope.has(id)?[new Option("كل السور","0"),...opts]:opts))}});
 if(R("cp-two"))R("cp-two").value="2";
}
function markup(k){
 const run='<button type="button" class="button gold" id="research-run">تنفيذ التحليل</button>';
 if(k==="meaning")return '<div class="meaning-intro"><b>تفسير الكلمة من سياقاتها في القرآن</b><p>المنهج واحد لكل كلمة: نجمع جميع مواضع الجذر، ونحدد في كل آية صاحب الحال أو الفاعل ومتعلَّق الكلمة والحدث وأثره، ثم نقارن المواضع لاستخراج القاسم المشترك والفروق والاستثناءات. بعد ذلك فقط يأتي مستطيل مستقل أسفل الدراسة لما تذكره المعاجم.</p><ol class="meaning-method"><li>جمع الشواهد</li><li>تحليل كل سياق</li><li>تحديد المتعلَّق</li><li>المقارنة والاستنتاج</li><li>المعاجم في خانة منفصلة</li></ol></div>'+field("الكلمة أو الجذر المراد دراسته","wm-q","مثال: أسف أو سلخ أو نسلخ")+'<label class="research-field">طريقة المطابقة<select id="wm-mode"><option value="root" selected>الجذر وجميع مشتقاته — الموصى به</option><option value="exact">اللفظ المطابق بعد إزالة التشكيل</option><option value="contains">كل لفظ يحتوي على الكلمة</option></select></label>'+field("رابط وكيل الاستنتاج السياقي بالذكاء الاصطناعي (مربوط افتراضيًا)","wm-ai-url","https://…workers.dev")+'<p class="research-note">ابدأ بالجذر أو بأي صيغة قرآنية منه. البحث الجذري يعتمد الفهرس الصرفي، ولا يضم كلمات لمجرد تشابه الحروف. وكيل الاستنتاج مربوط افتراضيًا، ولا تُرسل الشواهد إليه إلا عند ضغط زر الاستنتاج.</p><button type="button" class="button gold" id="research-run">ابدأ الدراسة القرآنية</button>';
 if(k==="root")return field("كلمة أو صيغة قرآنية","rt-q","مثال: السامري")+field("استعلام موحد اختياري","rt-query","جذر:سلخ مكي")+run;
 if(k==="lemma")return field("الكلمة أو اللِّمّة","lm-q","مثال: قلم")+run;
 if(k==="trace")return field("كلمة أو جزء من كلمة","tr-q","مثال: قلم")+sel("نطاق البحث","tr-surah")+'<label class="research-field">ترتيب المسار<select id="tr-order"><option value="mushaf">ترتيب المصحف</option><option value="revelation">ترتيب النزول المشهور</option></select></label>'+run;
 if(k==="numeric")return '<p class="research-note">مختبر فرضيات: حدّد الفرضية والنموذج الصفري قبل رؤية النتيجة. التوافق الذي يُكتشف بعد الفحص استكشافي ولا يثبت قصداً.</p><label class="research-field">الفرضية المسبقة<textarea id="nq-hypothesis" rows="2" placeholder="مثال: نسبة السور المكية أعلى من 0.6"></textarea></label>'+field("النجاحات المشاهدة","nq-observed","مثال: 82")+field("عدد المحاولات","nq-trials","مثال: 114")+field("احتمال النجاح تحت الفرضية الصفرية","nq-p0","مثال: 0.6")+field("عدد الاختبارات التي فُحصت فعلاً","nq-tests","1")+'<label class="research-field">اتجاه الاختبار<select id="nq-alt"><option value="two-sided">جانبان</option><option value="greater">أكبر</option><option value="less">أصغر</option></select></label>'+run;
 if(k==="frequency")return sel("نطاق الإحصاء","fq-surah")+run;
 if(k==="cooccur")return field("الكلمة المحورية","co-q","مثال: الليل")+sel("نطاق البحث","co-surah")+'<label class="research-field">نوع الاقتران<select id="co-mode"><option value="verse">في الآية نفسها</option><option value="near">ضمن مسافة محددة</option></select></label><label class="research-field">أقصى مسافة بين الكلمتين<select id="co-distance"><option value="2">كلمتان</option><option value="3">3 كلمات</option><option value="5" selected>5 كلمات</option><option value="10">10 كلمات</option><option value="20">20 كلمة</option></select></label><label class="research-field">عرض النتائج<select id="co-limit"><option value="all">كل النتائج</option><option value="100">أعلى 100</option><option value="50">أعلى 50</option><option value="30">أعلى 30</option></select></label><label class="research-check"><input type="checkbox" id="co-stop" checked> استبعاد أدوات الربط والكلمات الشائعة</label>'+run;
 if(k==="phrase")return field("العبارة المتتابعة (اتركها فارغة لاكتشاف العبارات)","ph-q","اكتب العبارة دون تشكيل")+sel("نطاق البحث","ph-surah")+'<label class="research-field">طول العبارة عند الاكتشاف<select id="ph-n"><option>2</option><option selected>3</option><option>4</option><option>5</option></select></label>'+run;
 if(k==="related")return field("آية باسم السورة ورقمها أو كلمة للانطلاق منها","re-q","مثال: البقرة 255 أو القلم")+sel("نطاق البحث","re-surah")+run;
 if(k==="compare")return '<div class="research-two">'+sel("السورة الأولى","cp-one")+sel("السورة الثانية","cp-two")+'</div>'+run;
 if(k==="letters")return sel("نطاق الإحصاء","lt-surah")+'<label class="research-check"><input type="checkbox" id="lt-normal" checked> توحيد أشكال الألف والياء</label><label class="research-field">مقارنة مع سورة (اختياري)<select id="lt-compare"><option value="0">بدون مقارنة</option></select></label>'+run;
 if(k==="abjad")return field("نص اختياري لحساب قيمته","ab-q","اتركه فارغاً لحساب سورة مختارة")+sel("السورة عند ترك النص فارغاً","ab-surah")+'<label class="research-field">طريقة الجُمّل<select id="ab-method"><option value="mashriqi">المشرقي</option><option value="maghrebi">المغربي</option></select></label><p class="research-note">يُعرض التفصيل حرفاً حرفاً. اختلاف الطرق والرسم يغيّر الناتج، فلا يُبنى استنتاج على رقم وحده.</p>'+run;
 if(k==="muqattaat")return '<p class="research-note">يحصي الأداة حروف الفواتح داخل نص السورة كاملاً. هذا إحصاء وصفي لا يثبت دلالة عددية.</p>'+run;
 if(k==="story")return '<div class="smart-intro"><span class="smart-orb">۞</span><div><b>مسارات الشخصيات في القرآن</b><p>استكشف الشخصيات والوقائع عبر سور القرآن، مع فهرس مواضع الاسم ومسار موضوعي للأحداث والشواهد.</p></div></div><label class="research-field">اختر الشخصية أو القصة<select id="story-person"></select></label><p class="research-note">يفحص الأداة النص القرآني المحمّل كاملاً عن الأسماء والبدائل المدرجة. غياب الاسم لا يعني غياب الصلة، ولا يُفترض ترتيب زمني بلا قرينة.</p><button type="button" class="button gold" id="research-run">استكشاف الشخصية</button>';

 if(k==="smart")return '<div class="smart-intro"><span class="smart-orb">✧</span><div><b>جلسة استكشاف شاملة</b><p>يفحص المستكشف نص الرواية المحمّلة كاملاً، ويجمع نتائج الإحصاء والاقتران والتوزيع بين السور، ثم يقترح أسئلة تفتح مسارات جديدة للبحث.</p></div></div><label class="research-check"><input type="checkbox" id="smart-include-rare" checked> تضمين الألفاظ قليلة الورود</label><label class="research-check"><input type="checkbox" id="smart-include-pairs" checked> تضمين الاقترانات اللفظية</label><button type="button" class="button gold" id="research-run">ابدأ الاستكشاف</button>';
 if(k==="interactive")return '<p class="research-note">شبكة روابط أشكال السور: شكل السورة هو تتابع أطوال آياتها بعدد الكلمات، والرابط يصل كل سورة بأقرب ثلاث سور لها شكلًا بعد توحيد المقياس. الأخضر مكي والأحمر مدني. انقر أي سورة في الشبكة أو اخترها من القائمة لعرض تفاصيلها وشكلها الهندسي. التشابه هنا أسلوبي عددي فقط، لا يثبت معنى ولا قصدًا.</p>'+sel("اختر سورة","ni-surah")+'<button type="button" class="button gold" id="research-run">عرض الشبكة التفاعلية</button>';
 if(k==="interactive2")return '<p class="ni2-intro">قصة بسيطة بسؤال واحد: لو أخفينا ترتيب نزول السور عن الأرقام، هل تستطيع الأرقام وحدها أن ترتب السور قريبًا من الترتيب المشهور؟ انقر الزر واتبع الخطوات المرقمة، ثم انقر أي سورة في الرسم لتسمع قصتها بجملة واحدة.</p>'+sel("اختر سورة لتبدأ بها","ni2-surah")+'<button type="button" class="button gold" id="research-run">ابدأ القصة</button>';
 if(k==="discover")return '<label class="research-field">عدد النتائج<select id="ds-limit"><option>15</option><option>30</option><option>50</option></select></label>'+run;
 if(k==="editions")return '<p class="research-note">محاذاة الروايات السبع آيةً آيةً مع إبراز اختلاف النص والترقيم والكلمات. الفهرس الصرفي خاص بحفص فقط.</p><div class="research-two"><label class="research-field">الرواية الأساس<select id="ed-base"></select></label><label class="research-field">الرواية المقابلة<select id="ed-other"></select></label></div><label class="research-field">نطاق المحاذاة<select id="ed-scope"><option value="surah">سورة واحدة</option><option value="all">المصحف كاملاً (ملخص)</option></select></label>'+sel("السورة","ed-surah")+'<div id="research-editions" class="research-editions"></div>'+run+'<button class="button primary" id="go-edition" type="button">فتح اختيار الرواية</button>';
 if(k==="saved")return '<p class="research-note">دفتر بحث محلي: فرضيات وشواهد وملاحظات ونتائج، مع تصدير واستيراد ومشاركة. تُحفظ البيانات في هذا المتصفح فقط.</p>'+field("عنوان القيد الجديد","nb-title","فرضية أو سؤال بحثي")+'<label class="research-field">الفرضية<textarea id="nb-hypothesis" rows="2"></textarea></label><label class="research-field">الشواهد (اسم السورة ورقم الآية في كل سطر)<textarea id="nb-evidence" rows="3" placeholder="الأعراف 175"></textarea></label><label class="research-field">الملاحظات<textarea id="nb-notes" rows="2"></textarea></label><label class="research-field">النتيجة<textarea id="nb-result" rows="2"></textarea></label><button class="tool-button" id="nb-add" type="button">إضافة إلى دفتر البحث</button><button class="tool-button" id="nb-export-json" type="button">تصدير ملف البيانات</button><button class="tool-button" id="nb-export-md" type="button">تصدير ملف نصي منسق</button><label class="research-field">استيراد ملف البيانات<input type="file" id="nb-import" accept="application/json"></label><button class="tool-button" id="clear-saved" type="button">مسح السجل المحلي</button>';
 return "";
}
function openTool(k,auto=false){
 chosen=k;const item=groups.flatMap(g=>g.items).find(x=>x[0]===k);if(!item)return;
 R("research-workspace").hidden=auto;R("research-title").textContent=item[1];R("research-description").textContent=k==="smart"?"استكشاف آلي شامل للأنماط اللفظية والإحصائية في نص المصحف المحمّل.": "أداة تحليل مستقلة على نص الرواية المحمّلة.";
 document.querySelectorAll("[data-tool]").forEach(b=>b.classList.toggle("active",b.dataset.tool===k));
 closeDrawer();R("research-body").innerHTML='<div class="research-form">'+markup(k)+'</div><div id="research-output" class="research-output"><p class="research-note">حمّل الرواية أولاً ثم نفّذ التحليل.</p></div>';
 fillSurahs();if(R("wm-ai-url"))R("wm-ai-url").value=localStorage.getItem("mishkat-word-ai-url")||DEFAULT_WORD_AI_URL;if(mushaf())msg("جاهز للتحليل على النص المحمّل.");
 if(k==="editions")renderEditions();if(k==="saved"){renderSaved();wireNotebook()}
 if(k==="story")fillStoryPeople();
 R("research-run")?.addEventListener("click",()=>run(k));
 R("go-edition")?.addEventListener("click",()=>document.querySelector(".edition-panel").scrollIntoView({behavior:"smooth"}));
 R("clear-saved")?.addEventListener("click",()=>{localStorage.removeItem("mishkat-saved");renderSaved()});
 if(!auto)R("research-workspace").scrollIntoView({behavior:"smooth",block:"start"});
}
function renderEditions(){
 const box=R("research-editions");if(!box)return;box.replaceChildren();const names=api()?.getEditions?.()||{};
 Object.values(names).forEach(x=>box.append(el("span","edition-chip",x.name)));
 const fill=(id,selected)=>{const n=R(id);if(n){n.replaceChildren(...Object.entries(names).map(([key,x])=>new Option(x.name,key)));n.value=selected}};
 fill("ed-base",api()?.getCurrentKey?.()||"hafs");fill("ed-other","warsh");
 box.append(el("p","research-note","المتاح: حفص، شعبة، ورش، قالون، الدوري، السوسي، البزي. الفهرس الصرفي الحالي خاص بحفص، ولا يُستخدم لغيرها."));
}
function resolveVerseRef(line){
 const text=String(line||"").trim().replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-0x660));
 const numeric=text.match(/^(\d+)\s*[:：]\s*(\d+)$/);
 const named=text.match(/^(.+?)\s+(\d+)$/);
 const all=verses();
 if(numeric)return all.find(v=>v.surah.number===Number(numeric[1])&&v.number===Number(numeric[2]))||null;
 if(named){const name=norm(named[1]).replace(/^سورة\s+/,"");return all.find(v=>norm(v.surah.name_ar).replace(/^ال/,"")===name.replace(/^ال/,"")&&v.number===Number(named[2]))||null}
 return null;
}
function renderSaved(){
 const o=R("research-output");o.replaceChildren(el("h3","research-result-title","دفتر البحث وسجل الاكتشافات"));
 const entries=notebookEntries();
 if(!entries.length)o.append(el("p","research-note","لا قيود في دفتر البحث بعد. أضف فرضية وشواهدها من الحقول أعلاه."));
 entries.slice().reverse().forEach(entry=>{
  const c=el("article","notebook-entry");
  c.append(el("b","",entry.title||"قيد بحثي"),el("small","",entry.createdAt?new Date(entry.createdAt).toLocaleString("ar-SA"):""));
  if(entry.hypothesis)c.append(el("p","","الفرضية: "+entry.hypothesis));
  const ev=(entry.evidence||[]).map(x=>typeof x==="string"?(refsVerses([x],null,1)==="شاهد غير متاح في النص المحمّل"?x:refsVerses([x],null,1)):(x.text||refsVerses([x.ref],null,1))).filter(Boolean);
  if(ev.length)c.append(el("p","","الشواهد: "+ev.join("، ")));
  if(entry.notes)c.append(el("p","","الملاحظات: "+entry.notes));
  if(entry.result)c.append(el("p","","النتيجة: "+entry.result));
  const share=el("button","tool-button","نسخ رابط مشاركة القيد");share.type="button";
  share.onclick=async()=>{try{const code=encodeShareState(entry);const url=location.href.split("#")[0]+"#notebook="+code;await navigator.clipboard.writeText(url);share.textContent="تم نسخ الرابط"}catch{share.textContent="القيد أكبر من حد المشاركة"}};
  const del=el("button","tool-button","حذف القيد");del.type="button";
  del.onclick=()=>{saveNotebookEntries(notebookEntries().filter(x=>x.id!==entry.id));renderSaved()};
  c.append(share,del);o.append(c);
 });
 const legacy=JSON.parse(localStorage.getItem("mishkat-saved")||"[]");
 if(legacy.length){o.append(el("h4","research-subtitle","ملخصات محفوظة سابقة"));legacy.slice().reverse().forEach(x=>{const c=el("article","saved-card");c.append(el("b","",x.title),el("small","",new Date(x.date).toLocaleString("ar-SA")),el("p","",x.summary));o.append(c)})}
}
function wireNotebook(){
 R("nb-add")?.addEventListener("click",()=>{
  try{
   const evidence=val("nb-evidence").split(/\n+/).map(x=>x.trim()).filter(Boolean).map(line=>{const v=resolveVerseRef(line);return v?{ref:v.surah.number+":"+v.number,text:"﴿"+v.text+"﴾ ("+v.surah.name_ar+" "+v.number+")"}:{ref:line}});
   const entry=createNotebookEntry({title:val("nb-title")||"قيد بحثي",hypothesis:val("nb-hypothesis"),evidence,notes:val("nb-notes"),result:val("nb-result")});
   const entries=notebookEntries();entries.push(entry);saveNotebookEntries(entries);renderSaved();
  }catch(error){msg("تعذر إضافة القيد: "+userError(error))}
 });
 R("nb-export-json")?.addEventListener("click",()=>downloadText("mishkat-notebook.json",exportNotebookJSON(notebookEntries()),"application/json;charset=utf-8"));
 R("nb-export-md")?.addEventListener("click",()=>downloadText("mishkat-notebook.md",exportNotebookMarkdown(notebookEntries()),"text/markdown;charset=utf-8"));
 R("nb-import")?.addEventListener("change",async event=>{
  const file=event.target.files?.[0];if(!file)return;
  try{const imported=importNotebookJSON(await file.text());const list=Array.isArray(imported)?imported:(imported.entries||[]);saveNotebookEntries([...notebookEntries(),...list]);renderSaved()}
  catch(error){msg("تعذر الاستيراد: "+userError(error))}
 });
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
  const t=table(["اللفظ","السورة","الآية"],rare.map(x=>[x.word,x.verses[0].surah.name_ar,"﴿"+x.verses[0].text+"﴾ ("+x.verses[0].number+")"])),body=t.querySelector("tbody");
  rare.forEach((x,i)=>{
   const btn=el("button","smart-word",x.word);btn.type="button";
   btn.onclick=()=>{let box=card.querySelector(".smart-expanded");if(box)box.remove();box=el("div","smart-expanded");smartEvidenceList(box,x.verses,1);card.append(box)};
   body.children[i].children[0].replaceChildren(btn);
  });
  card.append(t);output.append(card);
 }
 if(roots.length){
  const card=smartFinding("جذور ممتدة بين السور","تحليل صرفي","استُخدم الفهرس الصرفي القرآني المتاح لحفص فقط. تُعرض الجذور حسب عدد مواضعها وانتشارها بين السور، ولا يعني ذلك تماثل دلالات جميع المشتقات.");
  const t=table(["الجذر","عدد المواضع","عدد السور"],roots.slice(0,8).map(x=>[x.arabic||bwToArabic(x.code),x.count,x.surahs.size])),body=t.querySelector("tbody");
  roots.slice(0,8).forEach((x,i)=>{
   const btn=el("button","smart-word",x.arabic||bwToArabic(x.code));btn.type="button";
   btn.onclick=()=>{R("search-input").value=x.arabic||bwToArabic(x.code);R("match-mode").value="root";R("search-form").requestSubmit();document.querySelector(".search-panel")?.scrollIntoView({behavior:"smooth"})};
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
 try{
  const scan=discoveryScan(verseRecords(vs),{morph:await morphParallel(vs),limit:8,cooccurrenceLimit:8,rareLimit:8,surahRelationLimit:5});
  const card=smartFinding("مسح اكتشاف مرتب بقوة الدليل","اكتشاف استكشافي","اقترانات قوية وصيغ نادرة وعلاقات سور، مع شواهد وحدود. هذا مولّد فرضيات لا مختبِرها؛ التأكيد بفرضية مسبقة ونموذج صفري وتصحيح تعدد الاختبارات.");
  if(scan.strongCooccurrences?.length)card.append(table(["اللفظان","آيات مشتركة","المتوقع","مقياس قوة الارتباط","شواهد"],scan.strongCooccurrences.map(r=>[r.termA+" + "+r.termB,r.count,fmt(r.expected,1),fmt(r.logLikelihood,1),refsVerses(r.refs,vs,2)])));
  if(scan.surahRelations?.length)card.append(table(["علاقة سورتين","عناصر مميزة مشتركة","الدرجة"],scan.surahRelations.map(r=>[surahName(r.surahA)+" ↔ "+surahName(r.surahB),(r.sharedDistinctive||[]).slice(0,6).map(x=>featureType(x.type)+" "+featureLabel(x.value)).join("، "),fmt(r.score,3)])));
  card.append(el("p","research-note","فرضية مضادة للفحص: قد يعلو الاقتران لمجرد كثرة الأزواج الممكنة ("+(scan.multipleTesting?.possiblePairs??"—")+" زوجاً)؛ قارن بتبديل عشوائي قبل أي استنتاج."));
  output.append(card);
 }catch{}
 const questions=smartFinding("أسئلة يفتحها الفحص","مسارات للتدبر","هذه أسئلة مقترحة لمراجعة النص بنفسك، وليست إجابات أو تفسيرات جاهزة.");
 if(across[0])questions.append(el("p","smart-question","ما أوجه الاختلاف بين مواضع لفظ «"+across[0].word+"» في السور التي ورد فيها؟"));
 if(roots[0])questions.append(el("p","smart-question","ما الصيغ والمواضع التي يجمعها الجذر «"+(roots[0].arabic||bwToArabic(roots[0].code))+"»؟ وهل تختلف سياقاتها؟"));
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
    else if(inferred.length>1){msg("هذا اللفظ مرتبط بأكثر من جذر في الفهرس: "+inferred.map(bwToArabic).join("، ")+". لم نخلط النتائج؛ ابحث عن الجذر المقصود مباشرة.");return}
   }
   if(!rootCodes.length){msg("لم يُعثر على جذر مطابق في الفهرس الصرفي. لم نستخدم التشابه أو احتواء الحروف لتخمين الجذر. جرّب كتابة الجذر الثلاثي أو اللفظ القرآني مضبوطاً دون تشكيل.");return}
   rootWordIndexes=new Set(morph.rootIndex[rootCodes[0]]||[]);
  }catch(error){msg("تعذر تحميل فهرس الجذور: "+userError(error));return}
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
 const matchLabel=mode==="root"?"الجذر الصرفي المحدد: "+bwToArabic(rootCodes[0]):mode==="contains"?"كل لفظ يحتوي على النص المدخل":"اللفظ المطابق بعد إزالة التشكيل";
 const o=out("دراسة كلمة: "+q,"المطابقة: "+matchLabel+". العدّ من الرواية المحمّلة حالياً: "+(api()?.getEditions?.()?.[api()?.getCurrentKey?.()]?.name||"الرواية الحالية")+".");
 if(mode==="root")o.append(el("p","research-note","تم اعتماد جذر واحد مطابق في الفهرس الصرفي: "+bwToArabic(rootCodes[0])+". لم تُضم كلمات لمجرد تشابه الحروف أو احتواء اللفظ على جزء من الكلمة."));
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
 aiBox.append(el("p","research-note","وكيل الاستنتاج مربوط افتراضيًا؛ وعند ضغط الزر تُرسل إليه الآيات المطابقة وسياقها القريب فقط ليحلل كل موضع، ويحدد المتعلَّق، ويقارن المواضع، ويستخرج القاسم المشترك والفروق والاستثناءات. لا تُستخدم المعاجم في هذا الاستنتاج؛ فهي في المستطيل المنفصل أسفل الدراسة."));
 const aiButton=el("button","button gold","استنتج المعنى من جميع السياقات");aiButton.type="button";
 const aiResult=el("div","meaning-ai-result","لم يُطلب الاستنتاج الآلي بعد.");aiResult.setAttribute("aria-live","polite");
 aiButton.addEventListener("click",async()=>{
  if(!aiUrl){aiResult.textContent="تعذر تحديد رابط وكيل الاستنتاج السياقي. أعد بدء الدراسة ثم اضغط هذا الزر.";return}
  if(!/^https:\/\//.test(aiUrl)){aiResult.textContent="رابط الوكيل يجب أن يكون رابطًا آمنًا كاملًا";return}
  if(!hits.length){aiResult.textContent="لا توجد شواهد قرآنية مطابقة لإرسالها إلى الوكيل.";return}
  aiButton.disabled=true;aiButton.textContent="جارٍ تحليل جميع السياقات…";
  try{
   const editionName=api()?.getEditions?.()?.[api()?.getCurrentKey?.()]?.name||"الرواية الحالية";
   const rootCode=rootCodes[0]||needle;
   const versePayload=({verse,indexes})=>({surah:verse.surah.name_ar,surahNumber:verse.surah.number,ayah:verse.number,matchedForms:indexes.map(i=>verse.words[i]),before:all[verse.index-1]?.text||"",text:verse.text,after:all[verse.index+1]?.text||""});
   const postToWorker=async(body)=>{
    const response=await fetch(aiUrl,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const data=await response.json().catch(()=>({}));
    if(!response.ok||!data.analysis)throw new Error(userError(new Error(data.error||"تعذر الحصول على تحليل من الوكيل.")));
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
  }catch(error){aiResult.textContent="تعذر إكمال الاستنتاج الآلي: "+userError(error)}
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
 saveButton("تفسير الكلمات: "+q,"عدد الورود: "+occurrences+" في "+hits.length+" آية ضمن "+surahCounts.size+" سورة. طريقة المطابقة: "+matchLabel+".");
}
async function run(k){
 if(k==="meaning"){runWordMeaning();return}
 if(k==="smart"){runSmartExplorer();return}
 if(k==="story"){fillStoryPeople();renderStoryExplorer();return}
 const d=mushaf();if(!d){msg("المصحف لم يكتمل تحميله بعد.");return}
 const vs=verses(),scope=n=>vs.filter(v=>!n||v.surah.number===n),counts=()=>{const m=new Map();d.words.forEach(w=>{const x=norm(w);if(x)m.set(x,(m.get(x)||0)+1)});return m};
 if(k==="root"||k==="lemma"){
  const q=val(k==="root"?"rt-q":"lm-q"),query=val("rt-query");
  if(k==="root"&&query){
   const morph=await morphIndex(),result=searchVerses(verseRecords(vs),morph,query);
   const o=out("نتائج الاستعلام الموحد","الاستعلام: "+query+" · "+result.counts.occurrences+" ورود في "+result.counts.verses+" آية ضمن "+result.counts.surahs+" سورة."+(morph?"":" الفهرس الصرفي لحفص فقط؛ شروط الجذر/اللِّمّة تحتاج رواية حفص."));
   result.warnings.forEach(w=>o.append(el("p","research-note",w)));
   o.append(toolLinks([["meaning","تفسير الكلمات",{"wm-q":q||query}],["trace","مسار الكلمة",{"tr-q":q}],["cooccur","الاقتران",{"co-q":q}],["related","آيات متقاربة",{"re-q":q}]]));
   result.hits.slice(0,200).forEach(hit=>{const v=vs.find(x=>x.surah.number+":"+x.number===hit.verse.ref),c=el("article","research-verse");if(v)c.append(verseButton(v));c.append(el("small","",hit.reasons.join(" · ")),el("p","",hit.verse.text));o.append(c)});
   if(result.hits.length>200)o.append(el("p","research-note","عُرضت أول 200 آية من "+result.hits.length+"؛ العدّ أعلاه شامل."));
   saveButton("استعلام موحد: "+query,result.counts.occurrences+" ورود في "+result.counts.verses+" آية.");return;
  }
  if(!q){msg("اكتب كلمة أولاً.");return}
  const morph=await morphIndex();
  if(!morph){msg("الجذر واللِّمّة يعتمدان الفهرس الصرفي الخاص بحفص؛ حمّل رواية حفص أولاً.");return}
  const result=searchVerses(verseRecords(vs),morph,(k==="root"?"root:":"lemma:")+q);
  const forms=new Map(),surahRows=new Map();
  result.hits.forEach(hit=>{hit.matchedForms.forEach(f=>forms.set(f,(forms.get(f)||0)+1));const sn=hit.verse.surah.number;surahRows.set(sn,(surahRows.get(sn)||0)+hit.occurrences)});
  const o=out(k==="root"?"خريطة الجذر":"اللِّمّة وصيغها","«"+q+"» · "+result.counts.occurrences+" ورود في "+result.counts.verses+" آية ضمن "+result.counts.surahs+" سورة. الفهرس الصرفي لحفص فقط.");
  result.warnings.forEach(w=>o.append(el("p","research-note",w)));
  o.append(toolLinks([["meaning","تفسير الكلمات",{"wm-q":q}],["trace","مسار الكلمة",{"tr-q":q}],["cooccur","الاقتران",{"co-q":q}],["phrase","العبارات",{"ph-q":q}],["related","آيات متقاربة",{"re-q":q}]]));
  o.append(el("h4","research-subtitle","الصيغ الواردة"),barRows([...forms].sort((a,b)=>b[1]-a[1]).slice(0,40)));
  const cloud=el("div","network-cloud");[...forms].sort((a,b)=>b[1]-a[1]).slice(0,30).forEach(([f,n])=>{const b=el("button","network-node",f+" · "+n);b.type="button";b.onclick=()=>openToolWith("trace",{"tr-q":f});cloud.append(b)});o.append(el("h4","research-subtitle","شبكة الصيغ — اضغط صيغة لمسارها"),cloud);
  o.append(el("h4","research-subtitle","التوزيع على السور"),barRows([...surahRows].sort((a,b)=>b[1]-a[1]).slice(0,30).map(([n,c])=>[d.surahs[n-1].name_ar,c])));
  result.hits.slice(0,100).forEach(hit=>{const v=vs.find(x=>x.surah.number+":"+x.number===hit.verse.ref),c=el("article","research-verse");if(v)c.append(verseButton(v));c.append(el("small","",hit.matchedForms.join("، ")),el("p","",hit.verse.text));o.append(c)});
  if(result.hits.length>100)o.append(el("p","research-note","عُرضت أول 100 آية؛ العدّ والتوزيع شاملان."));
  saveButton((k==="root"?"خريطة جذر ":"لِمّة ")+q,result.counts.occurrences+" ورود في "+result.counts.verses+" آية.");return;
 }
 if(k==="trace"){
  const q=norm(val("tr-q")),s=num("tr-surah"),order=val("tr-order");if(!q){msg("اكتب كلمة أولاً.");return}
  const found=[];scope(s).forEach(v=>v.words.forEach((w,i)=>{if(norm(w).includes(q))found.push({v,w,pos:i+1})}));
  if(order==="revelation")found.sort((a,b)=>(revelationRank(a.v.surah.number)||999)-(revelationRank(b.v.surah.number)||999)||a.v.number-b.v.number);
  const o=out("مسار الكلمة",""+found.length+" ورود في "+new Set(found.map(x=>x.v.index)).size+" آية. "+(order==="revelation"?"الترتيب بترتيب النزول المشهور؛ "+REVELATION_ORDER_NOTE:"الترتيب وفق المصحف."));
  o.append(toolLinks([["meaning","تفسير الكلمات",{"wm-q":val("tr-q")}],["root","خريطة الجذر",{"rt-q":val("tr-q")}],["cooccur","الاقتران",{"co-q":val("tr-q")}]]));
  if(found.length){
   const timeline=el("div","timeline");
   found.slice(0,200).forEach(x=>{const row=el("div","timeline-row");row.append(el("b","",order==="revelation"?x.v.surah.name_ar+" · ترتيب النزول "+revelationRank(x.v.surah.number):x.v.surah.name_ar+" "+x.v.number));const body=el("div","");body.append(verseButton(x.v),el("p","","اللفظ: "+x.w+" · موضعه "+x.pos+" في الآية. المتعلَّق يُقرأ من سياق الآية: "+x.v.text));row.append(body);timeline.append(row)});
   o.append(timeline);
   if(found.length>200)o.append(el("p","research-note","عُرضت أول 200 موضع؛ العدّ شامل."));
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
  o.append(el("h4","research-subtitle","أعلى الألفاظ وروداً"),barRows(rows.slice(0,20)));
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
  try{const coll=collocations(verseRecords(scope(s)),val("co-q"),{limit:20,minCooccurrence:2,excludeStopwords:exclude});if(coll.length){o.append(el("h4","research-subtitle","قوة الاقتران إحصائياً"));o.append(table(["الكلمة","آيات مشتركة","المتوقع استقلالاً","مقياس قوة الارتباط","معلومة التشارك","تشابه الاشتراك"],coll.map(r=>[r.term,r.cooccurrence,fmt(r.expected,1),fmt(r.logLikelihood,1),fmt(r.pmi,2),fmt(r.jaccard,3)])));o.append(el("p","research-note","مقياس قوة الارتباط يوازن التكرار وقوة الارتباط، ومعلومة التشارك تضخّم النادر؛ كلاهما وصفي ولا يثبت علاقة معنوية."))}}catch{}
  const t=table(["الكلمة المقترنة","آيات النطاق","مرات الاقتران","آيات القرآن","أقرب مسافة"],shown.map(x=>[x.word,x.verses,x.pairs,x.allVerses,x.minDistance]));
  shown.forEach((x,i)=>{const cell=t.querySelector("tbody").children[i].children[0],b=el("button","frequency-word",x.word);b.type="button";b.addEventListener("click",()=>showPair(x));cell.replaceChildren(b)});o.append(t);
  if(rows.length>shown.length)o.append(el("p","research-note","يعرض الجدول "+shown.length+" من أصل "+rows.length+" نتيجة؛ اختر «كل النتائج» لإظهار البقية."));
  const tools=el("div","result-tools"),copy=el("button","tool-button","نسخ جدول الاقتران");copy.type="button";
  copy.addEventListener("click",()=>{const txt=[["الكلمة","آيات النطاق","مرات الاقتران","آيات القرآن","أقرب مسافة"],...shown.map(x=>[x.word,x.verses,x.pairs,x.allVerses,x.minDistance])].map(a=>a.join("\t")).join("\n");navigator.clipboard?.writeText(txt).then(()=>copy.textContent="تم النسخ").catch(()=>copy.textContent="تعذر النسخ")});
  const csv=el("button","tool-button","تنزيل الجدول");csv.type="button";csv.addEventListener("click",()=>{const txt=[["الكلمة","آيات النطاق","مرات الاقتران","آيات القرآن","أقرب مسافة"],...rows.map(x=>[x.word,x.verses,x.pairs,x.allVerses,x.minDistance])].map(a=>a.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");const blob=new Blob(["\\uFEFF"+txt],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download="mishkat-word-pairing.csv";a.click();URL.revokeObjectURL(url)});tools.append(copy,csv);o.append(tools);
  const network=el("section","cooccur-network-list");network.append(el("h4","research-subtitle","أبرز الاقترانات"));
  shown.slice(0,12).forEach(x=>{const b=el("button","cooccur-node",x.word+" · "+x.verses+" آية");b.type="button";b.addEventListener("click",()=>showPair(x));network.append(b)});if(shown.length)o.append(network);
  const detail=el("section","frequency-details");detail.id="cooccur-details";o.append(detail);
  function showPair(x){const target=R("cooccur-details");target.replaceChildren(el("h3","research-result-title","شواهد اقتران «"+q+"» مع «"+x.word+"»"),el("p","research-note","في النطاق: "+x.verses+" آية و"+x.pairs+" مرات اقتران. في القرآن كاملاً: "+x.allVerses+" آيات و"+x.allPairs+" مرات اقتران، وفق النص المحمّل وطريقة القياس المختارة."));x.items.forEach(item=>{const v=item.verse,card=el("article","research-verse");card.append(verseButton(v),el("small","","مرات الاقتران في الآية: "+item.pairs),el("p","",v.text));target.append(card)});target.scrollIntoView({behavior:"smooth",block:"nearest"})}
  saveButton("اقتران الكلمات: "+q,"النطاق: "+scopeLabel+"؛ "+local.targetVerses.length+" آية محورية و"+rows.length+" لفظاً مقترناً. "+modeLabel+".");return;
 }
  if(k==="phrase"){
  const raw=val("ph-q"),q=norm(raw),s=num("ph-surah"),n=num("ph-n")||3;
  if(!q){
   const scoped=scope(s),rows=ngrams(verseRecords(scoped),n,{limit:60,minCount:2});
   const o=out("اكتشاف العبارات المتكررة","عبارات من "+n+" كلمات داخل حدود الآية فقط، مرتبة بالتكرار. التكرار وحده لا يثبت وحدة معنى.");
   o.append(table(["العبارة","الورود","الآيات","أمثلة من الآيات"],rows.map(r=>[r.text,r.count,r.verseCount,refsVerses(r.refs,scoped,3)])));
   saveButton("عبارات "+n+" كلمات","أعلى عبارة: "+(rows[0]?.text||"—"));return;
  }
  const terms=q.split(/\s+/).filter(Boolean),hits=[];scope(s).forEach(v=>{const w=v.words.map(norm),pos=[];for(let i=0;i<=w.length-terms.length;i++)if(terms.every((t,j)=>t===w[i+j]))pos.push(i);if(pos.length)hits.push({v,pos})});
  const total=hits.reduce((n2,x)=>n2+x.pos.length,0),o=out("مواضع العبارة","«"+q+"» · "+total+" ورود في "+hits.length+" آية. المطابقة متتابعة للكلمات بعد التطبيع.");
  o.append(toolLinks([["cooccur","اقتران أول كلمة",{"co-q":terms[0]}],["related","آيات متقاربة",{"re-q":terms[0]}]]));
  hits.forEach(x=>{const c=el("div","research-verse");c.append(verseButton(x.v),el("p","",x.v.text),el("small","","مواضع البداية داخل الآية: "+x.pos.map(i=>i+1).join("، ")));o.append(c)});saveButton("عبارة "+q,total+" ورود في "+hits.length+" آية.");return;
 }
 if(k==="related"){
  const raw=val("re-q"),s=num("re-surah");if(!raw){msg("اكتب مرجع آية أو كلمة أولاً.");return}
  const list=scope(s),morph=await morphParallel(list);
  const resolvedRef=resolveVerseRef(raw);const target=resolvedRef?resolvedRef.surah.number+":"+resolvedRef.number:raw;
  let rows;try{rows=relatedVerses(verseRecords(list),target,{limit:30,morph})}catch(error){msg(userError(error));return}
  const o=out("الآيات المتقاربة","تقارب لفظي"+(morph?" وجذري ولِمّي بفهرس حفص":" لفظي فقط؛ الفهرس الصرفي لحفص")+" مع سبب ودرجة لكل نتيجة. التقارب قرينة بحث لا إثبات صلة معنوية.");
  rows.forEach(r=>{const v=vs.find(x=>x.surah.number+":"+x.number===r.ref),c=el("article","research-verse");if(v)c.append(verseButton(v));c.append(el("small","","الدرجة "+fmt(r.score)+" · تغطية "+fmt(r.coverage,2)+" · "+(r.reasons||[]).join(" · ")),el("p","",r.text));o.append(c)});
  saveButton("آيات متقاربة: "+raw,"أعلى نتيجة: "+(rows[0]?refsVerses([rows[0].ref],vs,1):"—"));return;
 }
 if(k==="compare"){
  const a=num("cp-one"),b=num("cp-two");if(!a||!b||a===b){msg("اختر سورتين مختلفتين.");return}
  const va=scope(a),vb=scope(b),freq=list=>{const m=new Map();list.forEach(v=>v.words.forEach(w=>{const x=norm(w);if(x)m.set(x,(m.get(x)||0)+1)}));return m},ma=freq(va),mb=freq(vb),shared=[...ma.keys()].filter(x=>mb.has(x)&&x.length>2&&!stop.has(x)).sort((x,y)=>(ma.get(y)+mb.get(y))-(ma.get(x)+mb.get(x)));
  await morphParallel(vs);const records=verseRecords(vs);
  // خريطة بالمرجع لا مصفوفة موازية، حتى لا تأخذ آيات السورة صرف أول المصحف.
  const morphRefMap=morphParallelCache||null;
  const fpA=surahFingerprint(verseRecords(va),records,{morph:morphRefMap,limit:20,minCount:2});
  const fpB=surahFingerprint(verseRecords(vb),records,{morph:morphRefMap,limit:20,minCount:2});
  const o=out("مقارنة السورتين",d.surahs[a-1].name_ar+" و"+d.surahs[b-1].name_ar+" · بصمة جذور/لِمّات مميزة وأسلوب واقترانات. التميز الإحصائي وصف للتوزيع لا حكم على الموضوع."+(morphRefMap?"":" بلا فهرس صرفي خارج حفص، فالبصمة لفظية."));
  o.append(table(["المؤشر",d.surahs[a-1].name_ar,d.surahs[b-1].name_ar],[["الآيات",va.length,vb.length],["الكلمات",va.reduce((n,v)=>n+v.words.length,0),vb.reduce((n,v)=>n+v.words.length,0)],["متوسط كلمات الآية",fmt(va.reduce((n,v)=>n+v.words.length,0)/va.length,1),fmt(vb.reduce((n,v)=>n+v.words.length,0)/vb.length,1)],["الألفاظ المختلفة",ma.size,mb.size],["الألفاظ المشتركة",shared.length,shared.length]]));
  const fpTable=(title,fp)=>{o.append(el("h4","research-subtitle",title));o.append(table(["العنصر المميز","النوع","في السورة","في البقية","الدرجة المعيارية"],(fp.features||fp.terms||[]).slice(0,20).map(f=>[featureLabel(f.feature||f.term||f.root||f.lemma||""),featureType(f.type||f.kind||fp.featureMode),f.countInSurah??f.count??"—",f.countInRest??f.restCount??"—",fmt(f.zScore??f.z,2)])))};
  fpTable("بصمة "+d.surahs[a-1].name_ar,fpA);fpTable("بصمة "+d.surahs[b-1].name_ar,fpB);
  o.append(el("h4","research-subtitle","الألفاظ المشتركة الأكثر وروداً"),table(["اللفظ","تكرارها في الأولى","تكرارها في الثانية"],shared.slice(0,40).map(x=>[x,ma.get(x),mb.get(x)])));
  saveButton("مقارنة السورتين","الألفاظ المشتركة: "+shared.length);return;
 }
 if(k==="letters"){
  const s=num("lt-surah"),cmp=num("lt-compare");
  const dist=letterDistribution(scope(s).map(v=>v.text));
  const rows=(dist.letters||dist.rows||[]).map(r=>[r.letter,r.count,fmt((r.proportion??r.ratio??r.share??0)*100,3)+"%"]);
  const o=out("إحصاء الحروف","المجموع "+(dist.total??rows.reduce((n,r)=>n+r[1],0))+" حرفاً · "+(s?d.surahs[s-1].name_ar:"القرآن كاملاً")+". توزيع وصفي.");
  o.append(barRows(rows.slice(0,30).map(r=>[r[0],r[1]])));
  o.append(table(["الحرف","التكرار","النسبة"],rows));
  if(cmp&&cmp!==s){const other=letterDistribution(scope(cmp).map(v=>v.text));const om=new Map((other.letters||other.rows||[]).map(r=>[r.letter,r]));o.append(el("h4","research-subtitle","المقارنة مع "+d.surahs[cmp-1].name_ar));o.append(table(["الحرف","نسبة الأولى","نسبة المقارنة","الفرق"],rows.map(r=>{const x=om.get(r[0]);const a=parseFloat(r[2]),b2=((x?.proportion??x?.ratio??x?.share??0)*100);return[r[0],r[2],fmt(b2,3)+"%",fmt(a-b2,3)+"%"]})))}
  saveButton("إحصاء الحروف","عدد الحروف: "+(dist.total||""));return;
 }
 if(k==="abjad"){
  const q=val("ab-q"),s=num("ab-surah")||1,method=val("ab-method")||"mashriqi",text=q||scope(s).map(v=>v.text).join(" ");
  const result=abjadValue(text,method);
  const o=out("حساب الجُمّل","المجموع: "+result.total+" · الطريقة: "+(method==="maghrebi"?"المغربي":"المشرقي")+" · "+(q?"النص المدخل":d.surahs[s-1].name_ar)+". اختلاف الطريقة والرسم يغيّر الناتج.");
  const detail=result.letters||result.breakdown||result.details||[];
  const agg=new Map();detail.forEach(r=>{const x=agg.get(r.normalized||r.letter)||{letter:r.normalized||r.letter,value:r.value,count:0};x.count++;agg.set(x.letter,x)});o.append(table(["الحرف","القيمة","التكرار","المجموع"],[...agg.values()].map(r=>[r.letter,r.value,r.count,r.value*r.count])));
  if(result.ignored?.length){const chars=[...new Set(result.ignored.map(x=>typeof x==="string"?x:x.char).filter(c=>c&&/[\u0600-\u06FF]/.test(c)&&!/\s/.test(c)))];o.append(el("p","research-note","لم يدخل الحساب "+result.ignored.length+" رمزاً (تشكيل ومسافات وعلامات وقف غالباً)"+(chars.length?"، منها: "+chars.slice(0,30).join(" "):"")+"."))}
  saveButton("حساب الجمل","المجموع بالطريقة "+(method==="maghrebi"?"المغربية":"المشرقية")+": "+result.total);return;
 }
 if(k==="numeric"){
  const hypothesis=val("nq-hypothesis"),observed=Number(val("nq-observed")),trials=Number(val("nq-trials")),p0=Number(val("nq-p0")),tests=Math.max(1,Number(val("nq-tests"))||1),alternative=val("nq-alt")||"two-sided";
  if(!hypothesis){msg("اكتب الفرضية المسبقة أولاً؛ بلا فرضية محددة قبل النتيجة يكون الفحص استكشافياً.");return}
  if(!Number.isInteger(observed)||!Number.isInteger(trials)||trials<1||observed<0||observed>trials||!(p0>0&&p0<1)){msg("أدخل نجاحات ومحاولات صحيحة واحتمالاً صفرياً بين 0 و1.");return}
  const result=hypothesisTest({observed,trials,probability:p0,alternative,simulations:20000,seed:"mishkat"});
  const adjusted=adjustPValues(Array(tests).fill(result.pValue),"bh")[0];
  const o=out("مختبر الفرضيات العددية","الفرضية المسبقة: "+hypothesis);
  o.append(table(["المؤشر","القيمة"],[["المشاهد",observed+" من "+trials],["المتوقع تحت النموذج الصفري",fmt(result.expected??trials*p0,2)],["احتمال التطرف (محاكاة حتمية البذرة)",fmt(result.pValue,5)],["احتمال التطرف الدقيق",result.exactPValue==null?"—":fmt(result.exactPValue,5)],["بعد تصحيح تعدد الاختبارات ("+tests+" اختباراً)",fmt(adjusted,5)],["عدد المحاكاة",result.simulations||20000]]));
  o.append(el("p","research-note","احتمال التطرف الصغير يعني أن النتيجة غير معتادة تحت النموذج الصفري المحدد، لا أنها تثبت قصداً أو دلالة. إن صيغت الفرضية بعد رؤية النمط فالنتيجة استكشافية مهما صغر الاحتمال، ويجب أن يشمل عدد الاختبارات كل البدائل المفحوصة فعلاً."));
  saveButton("فرضية عددية",hypothesis+" · احتمال التطرف "+fmt(result.pValue,5)+" · وبعد التصحيح "+fmt(adjusted,5));return;
 }
 if(k==="muqattaat"){
  const opens={2:"الم",3:"الم",7:"المص",10:"الر",11:"الر",12:"الر",13:"المر",14:"الر",15:"الر",19:"كهيعص",20:"طه",26:"طسم",27:"طس",28:"طسم",29:"الم",30:"الم",31:"الم",32:"الم",36:"يس",38:"ص",40:"حم",41:"حم",42:"حم عسق",43:"حم",44:"حم",45:"حم",46:"حم",50:"ق",68:"ن"};
  const rows=Object.entries(opens).map(([n,opening])=>{const s=Number(n),text=scope(s).map(v=>v.text).join(" "),letters=[...new Set(norm(opening).replace(/\s/g,""))];return[d.surahs[s-1].name_ar,opening,letters.map(c=>c+":"+[...text].filter(x=>norm(x)===c).length).join(" · "),letters.length]});
  const o=out("الحروف المقطعة","إحصاء وصفي لحروف الفاتحة في نص السورة كاملاً، ولا يستنتج دلالة أو شفرة مقصودة.");o.append(table(["السورة","الفاتحة","تكرار الحروف","حروف مميزة"],rows));saveButton("إحصاء الحروف المقطعة","تم إحصاء حروف الفواتح في السور المدرجة.");return;
 }
 if(k==="discover"){
  const limit=num("ds-limit")||15,morph=await morphParallel(vs);
  const scan=discoveryScan(verseRecords(vs),{morph,limit,cooccurrenceLimit:limit,rareLimit:limit,surahRelationLimit:10});
  const o=out("لوحة الاكتشاف","مسح استكشافي مولّد للفرضيات لا مختبِر لها: كل نمط اكتُشف بعد فحص البيانات، فلا دلالة من التوافق اللاحق وحده. التأكيد بفرضية مسبقة في مختبر الفرضيات.");
  (scan.limitations||[]).forEach(x=>o.append(el("p","research-note",x)));
  if(scan.multipleTesting)o.append(el("p","research-note","أزواج ممكنة فُحصت ضمنياً: "+(scan.multipleTesting.possiblePairs??scan.multipleTesting.pairs??"عدد كبير")+" زوجاً؛ كلما كبر العدد ازداد احتمال ظهور نمط بالصدفة."));
  o.append(el("h4","research-subtitle","اقترانات قوية مرتبة بقوة الدليل الوصفي"));
  o.append(table(["اللفظان","آيات مشتركة","المتوقع استقلالاً","مقياس قوة الارتباط","شواهد"],(scan.strongCooccurrences||[]).slice(0,limit).map(r=>[(r.termA||r.a||"")+" + "+(r.termB||r.b||""),r.count??r.cooccurrence??r.both??"",fmt(r.expected,1),fmt(r.logLikelihood,1),refsVerses(r.refs,vs,2)])));
  o.append(el("h4","research-subtitle","صيغ نادرة"));
  o.append(table(["الصيغة","الورود","شواهد"],(scan.rareForms||[]).slice(0,limit).map(r=>[r.term||r.form||r.text||"",r.count??"", refsVerses(r.refs,vs,2)])));
  if(scan.rareRoots?.length){o.append(el("h4","research-subtitle","جذور نادرة (حفص)"));o.append(table(["الجذر","الورود","شواهد"],scan.rareRoots.slice(0,limit).map(r=>[featureLabel(r.value||r.root||r.term||""),r.count??"",refsVerses(r.refs,vs,2)])))}
  if(scan.surahRelations?.length){o.append(el("h4","research-subtitle","علاقات سور بتشابه البصمات"));o.append(table(["السورتان","عناصر مشتركة مميزة","الدرجة"],scan.surahRelations.slice(0,10).map(r=>[surahName(r.surahA??r.a)+" ↔ "+surahName(r.surahB??r.b),(r.sharedDistinctive||r.shared||[]).slice(0,8).map(x=>typeof x==="object"?featureType(x.type)+" "+featureLabel(x.value):featureLabel(x)).join("، "),fmt(r.score,3)])))}
  saveButton("لوحة الاكتشاف","مسح استكشافي؛ أقوى اقتران: "+(((scan.strongCooccurrences||[])[0]?.termA||"")+" + "+((scan.strongCooccurrences||[])[0]?.termB||"")));return;
 }
 if(k==="editions"){
  const baseKey=val("ed-base")||api()?.getCurrentKey?.()||"hafs",otherKey=val("ed-other")||"warsh",scopeMode=val("ed-scope"),surahNo=num("ed-surah")||1;
  if(baseKey===otherKey){msg("اختر روايتين مختلفتين.");return}
  if(!api()?.loadEdition){msg("محمّل الروايات غير متاح في هذه الجلسة.");return}
  msg("جارٍ تحميل الروايتين ومحاذاتهما…");
  try{
   const [baseData,otherData]=await Promise.all([api().loadEdition(baseKey),api().loadEdition(otherKey)]);
   const records=data=>{let si=0;return data.ayah_starts.map((st,i)=>{while(si+1<data.surahs.length&&data.surahs[si+1].first_ayah<=i)si++;const en=data.ayah_starts[i+1]??data.words.length,surah=data.surahs[si];return{ref:surah.number+":"+(i-surah.first_ayah+1),surah:surah.number,number:i-surah.first_ayah+1,words:data.words.slice(st,en),text:data.words.slice(st,en).join(" ")}}).filter(v=>scopeMode==="all"||v.surah===surahNo)};
   const alignment=alignEditions(records(baseData),records(otherData),{withDiff:scopeMode!=="all"});
   const summary=summarizeAlignment(alignment),names=api().getEditions();
   const o=out("محاذاة الروايات",names[baseKey].name+" ↔ "+names[otherKey].name+(scopeMode==="all"?" · المصحف كاملاً (ملخص)":" · سورة "+d.surahs[surahNo-1].name_ar)+". اختلاف الرسم والتشكيل والعدّ يظهر كما هو في النصين الموثقين.");
   o.append(table(["المؤشر","القيمة"],[["آيات الأساس",summary.baseTotal],["آيات المقابلة",summary.otherTotal],["مطابقة المرجع",summary.matched],["نص متطابق حرفياً",summary.identicalText],["متطابق بعد إزالة التشكيل",summary.identicalIgnoringDiacritics],["مختلف بعد إزالة التشكيل",summary.differentBeyondDiacritics],["مفقودة في المقابلة",summary.missingInOther],["زائدة في المقابلة",summary.extraInOther],["سور اختلف عدّها",summary.surahsWithCountDifferences]]));
   const diffs=alignment.pairs.filter(p2=>p2.status!=="matched"||!p2.equalIgnoringDiacritics);
   o.append(el("h4","research-subtitle","مواضع الاختلاف ("+diffs.length+")"));
   diffs.slice(0,100).forEach(pair=>{
    const c=el("article","research-verse");c.append(el("b","","سورة "+surahName(pair.surah)+" · الآية "+pair.number+" · "+({matched:"مطابقة المرجع","missing-in-other":"مفقودة في المقابلة","extra-in-other":"زائدة في المقابلة"}[pair.status]||"حالة غير معروفة")));
    if(pair.base)c.append(el("p","","الأساس: "+pair.base.text));
    if(pair.other)c.append(el("p","","المقابلة: "+pair.other.text));
    if(pair.diff){const line=el("p","");pair.diff.forEach(op=>{const span=el("span",op.type==="equal"?"":op.type==="insert"?"diff-add":op.type==="delete"?"diff-del":"diff-rep",(op.b?.join(" ")||op.a?.join(" ")||"")+" ");line.append(span)});c.append(line)}
    o.append(c);
   });
   if(diffs.length>100)o.append(el("p","research-note","عُرضت أول 100 مواضع اختلاف؛ الملخص شامل."));
   saveButton("محاذاة روايات",names[baseKey].name+" ↔ "+names[otherKey].name+": مختلف بعد التشكيل "+summary.differentBeyondDiacritics);return;
  }catch(error){msg("تعذرت المحاذاة: "+userError(error));return}
 }
 if(k==="interactive"){renderInteractiveNetwork(vs);return}
 if(k==="interactive2"){renderNumbersOrder(vs);return}
 if(k==="saved"){renderSaved();return}
}

// نسخة تفاعلية مطورة: هل تستعيد الأرقام ترتيب النزول؟ عرض مبسط للمبتدئ.
// ترتيب البصمة الكاملة محسوب مسبقًا من نص حفص بقاعدة عدد الكلمات والحروف فقط
// (طول الآيات وبداياتها وآية البيان والسجع، تعلّم من الترتيب المشهور بتحقق
// متقاطع فليس برهانًا مستقلًا عليه)، وموثق في تقارير الاستكشاف. الفهرس
// هنا ترتيب السور من الأبكر عند الأرقام.
const NUMBERS_BEST_ORDER=[107,113,108,104,96,74,112,1,87,95,93,105,73,78,90,92,109,15,53,52,75,81,50,80,88,91,94,85,86,77,71,114,17,56,44,54,102,100,84,7,89,38,106,20,68,34,21,11,111,43,72,82,32,101,36,29,26,10,67,30,79,27,14,18,28,97,70,103,98,13,46,42,41,48,40,45,51,12,19,83,69,76,23,99,31,110,39,37,25,6,16,4,3,49,8,61,66,57,35,5,24,64,33,22,2,55,59,9,47,58,65,62,63,60];
const RHYTHM_STAGES=[
 {from:1,to:37,label:"الإيقاع القصير",color:"#2ecc71",desc:"آيات قصيرة جدًا، نحو 4 كلمات في الآية المعتادة"},
 {from:38,to:75,label:"الإيقاع الطويل المكي",color:"#f1c40f",desc:"قفزة واضحة: آيات طويلة وسور كبيرة، نحو 13 كلمة"},
 {from:76,to:83,label:"جيب القصار",color:"#38bdf8",desc:"عودة مفاجئة لآيات قصيرة نحو 4.5 كلمات أواخر المكية"},
 {from:84,to:114,label:"الأطول",color:"#e74c3c",desc:"أطول الآيات، نحو 17 كلمة، وفيه المدنيات"}];
const HYPOTHESES=[
 [110,"النصر",114,48,"ثلاث آيات فقط، فلا يظهر فيها إيقاع المدنيات الطويل. قصرها وحده تفسير كافٍ."],
 [55,"الرحمن",97,32,"لازمة قصيرة مكررة، فتشبه قصار المكية لا موضعها المشهور، والأرقام توافق خلافًا قائمًا في مكيّتها ومدنيّتها."],
 [73,"المزمل",3,55,"جسمها أطول من جيران البداية وآيتها الأخيرة 78 كلمة، فبصمتها ليست بصمة لحظة بدايتها، يوافق تنجيمها."],
 [78,"النبأ",80,32,"جسم قصير ثم قفزة في آخرها: إما جزء أخير مختلف الإيقاع وإما موضع أبكر."],
 [82,"الانفطار",82,27,"إيقاع بداية خالص في أواخر المكية بحسب المشهور، من كتلة جيب القصار."],
 [79,"النازعات",81,27,"إيقاع قصير من كتلة جيب القصار أواخر مكة."],
 [84,"الانشقاق",83,28,"إيقاعها إيقاع بداية رغم موضعها المتأخر في المشهور."],
 [35,"فاطر",43,96,"سورة طويلة منتظمة الإيقاع تقرأها الأرقام متأخرة جدًا، بصمتها كاملة لا جزء ملحق."],
 [7,"الأعراف",39,90,"من الطويلات المكية التي تقرأها الأرقام مدنية الإيقاع."]];
function renderNumbersOrder(vs){
 const d=mushaf();
 const bestRank={};NUMBERS_BEST_ORDER.forEach((n,i)=>bestRank[n]=i+1);
 const stageOf=r=>RHYTHM_STAGES.find(x=>r>=x.from&&r<=x.to)||RHYTHM_STAGES[3];
 const items=d.surahs.map(surah=>{
  const ayahs=vs.filter(v=>v.surah.number===surah.number);
  const lengths=ayahs.map(v=>v.words.length).sort((a,b)=>a-b);
  const words=lengths.reduce((a,b)=>a+b,0);
  const letters=ayahs.reduce((a,v)=>a+v.words.reduce((x,w)=>x+countLetters(w),0),0);
  const q3=lengths.length?lengths[Math.min(lengths.length-1,Math.floor(lengths.length*0.75))]:0;
  const shortRatio=lengths.length?lengths.filter(x=>x<=5).length/lengths.length:0;
  const endings=ayahs.map(v=>{const w=v.words[v.words.length-1]||"";const c=normalizeArabic(w);return c.slice(-1)});
  const fawasil=lengths.length?new Set(endings).size/lengths.length:0;
  const vocab=words?new Set(ayahs.flatMap(v=>v.words.map(w=>normalizeArabic(w)))).size/words:0;
  return {surah,famous:revelationRank(surah.number),numbers:bestRank[surah.number],
   ayahs,lengthsRaw:ayahs.map(v=>v.words.length),avg:lengths.length?words/lengths.length:0,
   q3,shortRatio,wordLen:words?letters/words:0,fawasil,vocab,words,ayahCount:lengths.length};
 });
 let selected=74,feature="best",tourStep=0,navMode="numbers";
 const o=out("نسخة تفاعلية مطورة","هل تستعيد الأرقام ترتيب النزول؟ الفكرة ببساطة: نرتب السور بحسب طول آياتها وإيقاعها، ونرى هل يشبه الترتيبُ ترتيبَ النزول المشهور.");
 o.append(el("div","ni2-big","الأرقام ترى المراحل، ولا ترى السنوات"));
 // جولة موجهة
 o.append(el("h4","research-subtitle","جولة قصيرة: افهم الفكرة في أربع خطوات"));
 const tour=el("div","ni2-tour");o.append(tour);
 const tourSteps=[
  ["١. ما السؤال؟","نعرف ترتيبًا مشهورًا لنزول السور، لكنه غير مثبت يقينًا. سألنا: هل في أرقام السور نفسها ذاكرة لهذا الترتيب؟"],
  ["٢. ماذا فعلنا؟","رتبنا السور بحسب طول آياتها وإيقاعها فقط: السور قصيرة الآيات أولًا، وطويلة الآيات آخرًا، دون النظر إلى موضوعها أو اسمها."],
  ["٣. ماذا وجدنا؟","الترتيب الذي صنعته الأرقام وافق الترتيب المشهور موافقة قوية: أكثر من نصف السور وقعت في مرحلتها الصحيحة، وضعف ما يصنعه التخمين."],
  ["٤. ما الحد؟","الأرقام لا تضع كل سورة في موضعها الدقيق، بل ترى المراحل الكبيرة. وإذا خالفت المشهور فهذا سؤال جديد، لا خطأ محسوم."]];
 function drawTour(){
  tour.replaceChildren();
  const [t,body]=tourSteps[tourStep];
  const card=el("div","ni2-step");card.append(el("b","",t),el("p","",body));tour.append(card);
  const bar=el("div","ni2-stages");
  const prev=el("button","tool-button ni2-stage-btn","السابق");prev.type="button";prev.disabled=tourStep===0;
  prev.onclick=()=>{tourStep--;drawTour()};
  const next=el("button","tool-button ni2-stage-btn",tourStep===3?"أعد الجولة":"التالي");next.type="button";
  next.onclick=()=>{tourStep=tourStep===3?0:tourStep+1;drawTour()};
  bar.append(prev,el("span","ni2-tour-count","خطوة "+(tourStep+1)+" من 4"),next);tour.append(bar);
 }
 drawTour();
 // مختبر الخصائص
 o.append(el("h4","research-subtitle","المختبر: اختر قياسًا واحدًا وراقب الترتيب يتغير"));
 o.append(el("p","research-note","كل زر يرتب السور بقياس واحد بسيط. لاحظ أي قياس يقترب من الترتيب المشهور أكثر، وأيها يبتعد."));
 const features=[
  ["best","البصمة الكاملة","طول الآيات وبداياتها وآية البيان معًا"],
  ["shortRatio","كثرة الآيات القصيرة","كلما كثرت الآيات القصيرة كانت السورة أبكر عند الأرقام"],
  ["q3","طول الآيات الطويلة","طول الآيات الطويلة في السورة"],
  ["avg","متوسط طول الآية","متوسط كلمات الآية الواحدة"],
  ["wordLen","طول الكلمة","متوسط حروف الكلمة الواحدة"],
  ["fawasil","تنوع نهايات الآيات","تنوع الحرف الأخير من كل آية"],
  ["vocab","تنوع الكلمات","نسبة الكلمات المختلفة"],
  ["words","حجم السورة","عدد كلمات السورة كلها"]];
 const featBar=el("div","ni2-stages");const featBtns={};
 features.forEach(([k,label])=>{const b=el("button","tool-button ni2-stage-btn",label);b.type="button";
  b.onclick=()=>{feature=k;draw()};featBtns[k]=b;featBar.append(b)});
 o.append(featBar);
 const featInfo=el("div","ni2-explain");o.append(featInfo);
 const wrap=el("div","ni2-wrap ni2-chart-wrap");o.append(wrap);
 // شريط تنقل تحت الرسم: الانتقال خطوة خطوة، افتراضيًا بترتيب الأرقام
 // على الخط السفلي كما طلب محمد، مع مبدّل صغير للترتيب المشهور.
 // أسهل من نقر الدوائر الصغيرة، ومتزامن مع كل اختيار آخر.
 const navBar=el("div","ni2-nav");
 navBar.tabIndex=0;
 const navHint=el("span","ni2-nav-hint","");
 const navModeWrap=el("span","ni2-nav-mode");
 navModeWrap.append(el("span","","أمشي بترتيب:"));
 const navModeBtns={};
 [["numbers","الأرقام"],["famous","المشهور"]].forEach(([mode,label])=>{
  const b=el("button","tool-button ni2-nav-mode-btn",label);b.type="button";
  b.onclick=()=>{navMode=mode;draw()};
  navModeBtns[mode]=b;navModeWrap.append(b);
 });
 const prevBtn=el("button","tool-button ni2-nav-btn","السابق ▶");prevBtn.type="button";
 const navLabel=el("span","ni2-nav-label","");
 const nextBtn=el("button","tool-button ni2-nav-btn","◀ التالي");nextBtn.type="button";
 navBar.append(navHint,navModeWrap,prevBtn,navLabel,nextBtn);o.append(navBar);
 function stepNav(dir){
  let target;
  if(navMode==="numbers"){
   const ranks=ranksFor(feature),cur=ranks[selected-1];
   target=items[ranks.indexOf(cur+dir)];
  }else{
   const cur=items[selected-1].famous;
   target=items.find(x=>x.famous===cur+dir);
  }
  if(!target)return;
  selected=target.surah.number;draw();drawStrip();scrollChartToSelected();
 }
 prevBtn.onclick=()=>stepNav(-1);
 nextBtn.onclick=()=>stepNav(1);
 navBar.addEventListener("keydown",e=>{
  if(e.key==="ArrowLeft"){e.preventDefault();stepNav(1)}
  else if(e.key==="ArrowRight"){e.preventDefault();stepNav(-1)}
 });
 const explain=el("div","ni2-explain");o.append(explain);
 function ranksFor(k){
  if(k==="best")return items.map(x=>x.numbers);
  const dir=k==="shortRatio"||k==="vocab"?-1:1;
  const sorted=[...items].sort((a,b)=>dir*(a[k]-b[k])||a.surah.number-b.surah.number);
  const r={};sorted.forEach((x,i)=>r[x.surah.number]=i+1);
  return items.map(x=>r[x.surah.number]);
 }
 function sentence(item,rank){
  const diff=rank-item.famous;
  const why=item.avg>=14?"لأن آياتها طويلة، فتقرأها الأرقام متأخرة الإيقاع":
   item.avg<=6?"لأن آياتها قصيرة، فتقرأها الأرقام مبكرة الإيقاع":
   "لأن إيقاع آياتها متوسط، فتضعها الأرقام في الوسط غالبًا";
  if(Math.abs(diff)<=10)return "سورة "+item.surah.name_ar+": المشهور يضعها عند "+item.famous+"، والأرقام تضعها عند "+rank+"، قريبة من موضعها المشهور، "+why+".";
  return "سورة "+item.surah.name_ar+": المشهور يضعها عند "+item.famous+"، والأرقام تضعها عند "+rank+"، بعيدة عنه بمقدار "+Math.abs(diff)+" خطوة، "+why+". والاختلاف فرضية فحص لا خطأ محسوم.";
 }
 function draw(){
  Object.entries(featBtns).forEach(([k,b])=>b.classList.toggle("ni-layer-active",k===feature));
  const ranks=ranksFor(feature);
  const label=features.find(x=>x[0]===feature);
  const meanDiff=items.reduce((a,x,i)=>a+Math.abs(ranks[i]-x.famous),0)/114;
  const within=items.filter((x,i)=>Math.abs(ranks[i]-x.famous)<=20).length;
  const stageOk=items.filter((x,i)=>stageOf(ranks[i])===stageOf(x.famous)).length;
  featInfo.replaceChildren(el("p","ni2-sentence","القياس: "+label[1]+"، "+label[2]+". بهذا القياس وقعت "+stageOk+" سورة من 114 في مرحلتها الصحيحة، و"+within+" سورة قرب موضعها المشهور، ومتوسط بعدها عنه "+meanDiff.toFixed(0)+" خطوة. التخمين العشوائي يضع نحو 28 سورة فقط في مرحلتها."));
  const X=r=>1840-(r-1)/113*1680;
  let svg='<svg class="ni2-svg" viewBox="0 0 2000 420" role="img">';
  svg+='<text x="1000" y="34" class="ni2-axis-label" text-anchor="middle">الترتيب المشهور: البداية يمينًا</text>';
  svg+='<line x1="160" y1="70" x2="1840" y2="70" class="ni2-axis"/>';
  svg+='<line x1="160" y1="250" x2="1840" y2="250" class="ni2-axis"/>';
  svg+='<text x="1000" y="402" class="ni2-axis-label" text-anchor="middle">ترتيب الأرقام: البداية يمينًا، وأسماء السور مكتوبة بالطول تحت الخط</text>';
  RHYTHM_STAGES.forEach(x=>{svg+='<rect x="'+X(x.to).toFixed(1)+'" y="52" width="'+(X(x.from)-X(x.to)).toFixed(1)+'" height="36" fill="'+x.color+'" opacity="0.16"/>';
   svg+='<rect x="'+X(x.to).toFixed(1)+'" y="232" width="'+(X(x.from)-X(x.to)).toFixed(1)+'" height="36" fill="'+x.color+'" opacity="0.16"/>'});
  items.forEach((item,i)=>{
   const st=stageOf(item.famous),isSel=item.surah.number===selected;
   svg+='<line x1="'+X(item.famous).toFixed(1)+'" y1="70" x2="'+X(ranks[i]).toFixed(1)+'" y2="250" stroke="'+st.color+'" stroke-width="'+(isSel?4:1.4)+'" opacity="'+(isSel?1:0.5)+'"/>';
  });
  items.forEach((item,i)=>{
   const st=stageOf(item.famous),isSel=item.surah.number===selected,r=isSel?13:7;
   svg+='<g class="ni2-node" data-surah="'+item.surah.number+'">';
   svg+='<circle cx="'+X(item.famous).toFixed(1)+'" cy="70" r="'+r+'" fill="'+st.color+'"/>';
   svg+='<circle cx="'+X(ranks[i]).toFixed(1)+'" cy="250" r="'+r+'" fill="'+st.color+'"/>';
   // اسم السورة بالطول تحت الخط السفلي عند موضعها بترتيب الأرقام،
   // كما طلب محمد حتى لا تتزاحم الأسماء. المختارة مميزة بالذهبي.
   const nx=X(ranks[i]).toFixed(1);
   svg+='<text x="'+nx+'" y="270" transform="rotate(90 '+nx+' 270)" class="ni2-surah-name'+(isSel?" ni2-surah-name-sel":"")+'">'+item.surah.name_ar+'</text>';
   if(isSel){
    const clampX=v=>Math.max(240,Math.min(1760,v));
    svg+='<text x="'+clampX(X(item.famous)).toFixed(1)+'" y="46" class="ni2-sel-label">'+item.surah.name_ar+" "+item.famous+'</text>';
    // رقم ترتيب المختارة على الشريط الأسفل كما كان، فوق دائرتها
    // حتى لا يزاحم الأسماء العمودية تحت الخط.
    svg+='<text x="'+clampX(X(ranks[i])).toFixed(1)+'" y="222" class="ni2-sel-label ni2-sel-label-bottom">'+item.surah.name_ar+" "+ranks[i]+'</text>';
   }
   svg+='</g>';
  });
  svg+='</svg>';wrap.innerHTML=svg;
  const nodes=wrap.querySelectorAll?wrap.querySelectorAll(".ni2-node"):[];
  nodes.forEach(g=>{g.addEventListener("click",()=>{selected=Number(g.dataset.surah);draw();drawStrip()})});
  wrap.dataset.selectedX=String(X(ranks[selected-1]));
  explain.replaceChildren(el("p","ni2-sentence",sentence(items[selected-1],ranks[selected-1])));
  const curItem=items[selected-1];
  navLabel.textContent=curItem.surah.name_ar+": المشهور "+curItem.famous+"، الأرقام "+ranks[selected-1];
  const navPos=navMode==="numbers"?ranks[selected-1]:curItem.famous;
  navHint.textContent=navMode==="numbers"?"التنقل الآن بترتيب الأرقام، الدائرة التي تحت":"التنقل الآن بالترتيب المشهور، الدائرة التي فوق";
  navBar.setAttribute("aria-label","التنقل بين السور "+(navMode==="numbers"?"بترتيب الأرقام على الخط السفلي":"بالترتيب المشهور على الخط العلوي")+"، السابق والتالي أو أسهم لوحة المفاتيح");
  Object.entries(navModeBtns).forEach(([mode,b])=>{b.classList.toggle("ni-layer-active",mode===navMode);b.setAttribute("aria-pressed",mode===navMode?"true":"false")});
  prevBtn.disabled=navPos<=1;
  nextBtn.disabled=navPos>=114;
 }
 draw();
 requestAnimationFrame(()=>{wrap.scrollLeft=wrap.scrollWidth});
 function scrollChartToSelected(){
  const sx=Number(wrap.dataset.selectedX||1000);
  const target=sx/2000*wrap.scrollWidth-wrap.clientWidth/2;
  wrap.scrollTo({left:Math.max(0,target),behavior:"smooth"});
 }
 // مراحل الإيقاع
 o.append(el("h4","research-subtitle","مراحل الإيقاع: الموجة لا الخط المستقيم"));
 o.append(el("p","research-note","آيات قصيرة في البداية، ثم قفزة لطويلة، ثم جيب قصير مفاجئ أواخر المكية، ثم الأطول. الأرقام ترى أربع مراحل أساسية."));
 const phaseWrap=el("div","ni2-phases");
 RHYTHM_STAGES.forEach(x=>{
  const card=el("div","ni2-phase");card.style.borderColor=x.color;
  card.append(el("b","",x.label),el("p","","من "+x.from+" إلى "+x.to+" في الترتيب المشهور"),el("p","",x.desc));
  phaseWrap.append(card)});
 o.append(phaseWrap);
 // بطاقات الفرضيات
 o.append(el("h4","research-subtitle","سور الخلاف: أين تخالف الأرقام المشهور؟"));
 o.append(el("p","research-note","كل بطاقة فرضية فحص لا حكم. انقر بطاقة لترى السورة في الرسم وفي شريط آياتها."));
 const hypWrap=el("div","ni2-examples");
 HYPOTHESES.forEach(([n,name,famous,numbers,why])=>{
  const b=el("button","tool-button ni2-hyp",name+": المشهور "+famous+" ← الأرقام "+numbers);
  b.type="button";b.title=why;
  b.onclick=()=>{selected=n;feature="best";draw();drawStrip();
   explain.replaceChildren(el("p","ni2-sentence","سورة "+name+": المشهور يضعها عند "+famous+"، والأرقام عند "+numbers+". "+why))};
  hypWrap.append(b)});
 o.append(hypWrap);
 // داخل السورة
 o.append(el("h4","research-subtitle","داخل السورة: شريط أطوال الآيات"));
 o.append(el("p","research-note","كل عمود آية، وارتفاعه عدد كلماتها. العمود الأحمر أطول آية في السورة، آية البيان المخترقة للإيقاع، ونصها مكتوب فوق الشريط. انقر أي عمود لترى نص آيته فوق الشريط، أو اختر سورة من القائمة."));
 const selWrap=el("div","ni2-stages");
 const sel=document.createElement("select");sel.className="ni2-select";
 d.surahs.forEach(s=>{const op=document.createElement("option");op.value=String(s.number);
  op.textContent=s.number+". "+s.name_ar;sel.append(op)});
 sel.value=String(selected);
 sel.onchange=()=>{selected=Number(sel.value);draw();drawStrip()};
 selWrap.append(sel);o.append(selWrap);
 const stripVerse=el("div","ni2-verse-top");o.append(stripVerse);
 const strip=el("div","ni2-wrap");o.append(strip);
 const stripInfo=el("div","ni2-explain");o.append(stripInfo);
 let stripAyah=null,stripSurah=null;
 function drawStrip(){
  sel.value=String(selected);
  const item=items[selected-1],lens=item.lengthsRaw;
  const max=Math.max(...lens,1),maxIdx=lens.indexOf(max);
  if(stripSurah!==selected||stripAyah===null||stripAyah>=lens.length){stripAyah=maxIdx;stripSurah=selected}
  const verse=item.ayahs[stripAyah];
  const isLongest=stripAyah===maxIdx;
  stripVerse.replaceChildren(
   el("p","ni2-verse-head",(isLongest?"أطول آية في سورة ":"آية من سورة ")+item.surah.name_ar+"، الآية "+(stripAyah+1)+"، عدد كلماتها "+lens[stripAyah]+" كلمة:"),
   el("p","ni2-verse-text","﴿"+(verse?verse.text:"")+"﴾"));
  const W=1000,H=240,plotW=840,bw=plotW/Math.max(lens.length,1);
  let svg='<svg class="ni2-svg" viewBox="0 0 '+W+" "+H+'" role="img">';
  lens.forEach((len,i)=>{
   const h=Math.max(3,len/max*(H-50));
   const fill=i===maxIdx?"#e74c3c":i===stripAyah?"#f1c40f":"#2ecc71";
   svg+='<rect class="ni2-bar" data-ayah="'+i+'" x="'+(920-(i+1)*bw).toFixed(1)+'" y="'+(H-30-h).toFixed(1)+'" width="'+Math.max(1,bw-1).toFixed(1)+'" height="'+h.toFixed(1)+'" fill="'+fill+'" opacity="0.9"/>';
  });
  const stripLabel="سورة "+item.surah.name_ar+": "+lens.length+" آية، تبدأ يمينًا";
  svg+='<text x="500" y="'+(H-8)+'" class="ni2-axis-label" text-anchor="middle">'+stripLabel+"</text>";
  svg+='</svg>';strip.innerHTML=svg;
  const bars=strip.querySelectorAll?strip.querySelectorAll(".ni2-bar"):[];
  bars.forEach(b=>{b.addEventListener("click",()=>{stripAyah=Number(b.dataset.ayah);drawStrip()})});
  const sorted=[...lens].sort((a,b)=>a-b);
  const median=sorted.length?sorted[Math.floor(sorted.length/2)]:0;
  stripInfo.replaceChildren(el("p","ni2-sentence","سورة "+item.surah.name_ar+": آيتها المعتادة نحو "+median+" كلمات، وأطول آياتها الآية "+(maxIdx+1)+" بعدد "+max+" كلمة"+(median?"، أي "+(max/median).toFixed(1)+" مرة قدر المعتادة":"")+"."));
 }
 drawStrip();
 // الروايات
 o.append(el("h4","research-subtitle","هل تتغير النتيجة بتغير الرواية؟"));
 o.append(el("p","research-note","جرّبنا الروايات السبع كلها، حفص وشعبة وورش وقالون والدوري والسوسي والبزي، واختلف عدّ الآيات بينها من 6214 إلى 6236 آية. النتيجة ثابتة: قوة التوافق تتغير بمقدار ضئيل، وموضع السورة المعتاد يتحرك خطوة واحدة فقط بين الروايات. الإشارة في إيقاع النص نفسه، لا في مواضع فواصل الآيات."));
 o.append(el("p","ni2-note","تنبيه مهم: الترتيب المشهور غير مثبت يقينًا، فإذا خالفته الأرقام في سورة فهذا ليس خطأ بالضرورة، بل سؤال جديد: هل تشبه بصمة السورة لحظة بدايتها، أم تاريخ اكتمالها؟"));
 const details=el("details","ni2-details");
 details.append(el("summary","","لمن يريد التفاصيل والأرقام الدقيقة"));
 const detBody=el("div","");
 detBody.append(el("p","","البصمة الكاملة، طول الآيات وبداياتها وآية البيان والسجع، درجة توافقها مع المشهور نحو 0.75 بتحقق متقاطع، ومتوسط بعدها 16.7 خطوة، و58% من السور في مرحلتها الصحيحة. لكنها تعلّمت من المشهور نفسه، فليست برهانًا مستقلًا عليه؛ الترتيب غير الموجّه تمامًا درجته 0.60."));
 detBody.append(el("p","","أقوى قياس وحده هو كثرة الآيات القصيرة، خمس كلمات فأقل، درجته 0.71. وبدايات الآيات وحدها ضعيفة لكنها أقوى إضافة لطول الآية. وداخل المكية وحدها تبقى الدرجة 0.60، وداخل المدنية لا ترتيب زمنيًا في الأرقام."));
 detBody.append(el("p","","مراحل الإيقاع الأربع حدودها عند 37 و75 و83 في الترتيب المشهور، وحدّ الجيب القصير ينتهي تمامًا عند بداية المدنيات دون إخبار الحساب بها. وداخل السور يتغير الإيقاع في 28 من 66 سورة طويلة، أغلبها افتتاح قصير ثم جسم طويل."));
 detBody.append(el("p","","عبر الروايات السبع درجة توافق طول الآيات الطويلة بين 0.676 و0.690، و92% من السور يتحرك موضعها خمس خطوات فأقل بين الروايات. وصحّحنا خطأ عدّ في البحث الأول كان يحذف أول كلمات الآية الأولى ظنًا أنها البسملة؛ النتيجة بقيت كما هي تقريبًا."));
 detBody.append(el("p","","كل الحساب بقاعدة عدد الكلمات والحروف فقط، بلا حساب جُمّل. ترتيب البصمة الكاملة محسوب من نص حفص، وبقية القياسات في المختبر تُحسب لحظيًا من الرواية المحمّلة."));
 details.append(detBody);o.append(details);
}
function countLetters(word){return String(word).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g,"").replace(/ٱ/g,"ا").length}
function renderInteractiveNetwork(vs){
 const d=mushaf();
 const bySurah=d.surahs.map(surah=>{
  const ayahs=vs.filter(v=>v.surah.number===surah.number);
  const lengths=ayahs.map(v=>v.words.length);
  const words=lengths.reduce((a,b)=>a+b,0);
  const letters=ayahs.reduce((a,v)=>a+v.words.reduce((x,w)=>x+countLetters(w),0),0);
  const mean=words/Math.max(1,lengths.length);
  const sample=Array.from({length:64},(_,i)=>{
   if(!lengths.length)return 0;
   const pos=i*(lengths.length-1)/63,lo=Math.floor(pos),hi=Math.min(lengths.length-1,lo+1);
   return (lengths[lo]+(lengths[hi]-lengths[lo])*(pos-lo))/Math.max(1e-9,mean);
  });
  const sorted=[...lengths].sort((a,b)=>a-b);
  const median=sorted.length?(sorted.length%2?sorted[(sorted.length-1)/2]:(sorted[sorted.length/2-1]+sorted[sorted.length/2])/2):0;
  const spikeIndex=lengths.indexOf(Math.max(0,...lengths));
  const spike={ayah:ayahs[spikeIndex],index:spikeIndex,words:lengths[spikeIndex]||0,median,ratio:median?(lengths[spikeIndex]||0)/median:0};
  return {surah,ayahs:lengths.length,lengths,words,letters,mean,density:words?letters/words:0,
   delta:letters-(4.1088*words+1.1607*lengths.length),sample,spike};
 });
 bySurah.forEach(item=>{
  item.nearest=bySurah.filter(x=>x!==item).map(x=>{
   const dist=Math.sqrt(item.sample.reduce((a,v,i)=>a+(v-x.sample[i])**2,0)/64);
   return {item:x,dist,similarity:Math.max(0,1-dist)};
  }).sort((a,b)=>a.dist-b.dist).slice(0,3);
 });

 // طبقات الخريطة: روابط غير موجهة فريدة، مجتمعات، جسور، مسارات
 const edgeSet=new Set(),uEdges=[],adj=bySurah.map(()=>[]);
 bySurah.forEach((item,i)=>item.nearest.forEach(n=>{const j=n.item.surah.number-1,k=Math.min(i,j)+"-"+Math.max(i,j);if(!edgeSet.has(k)){edgeSet.add(k);uEdges.push([i,j]);adj[i].push(j);adj[j].push(i)}}));
 const communities=(()=>{const wAdj=bySurah.map(()=>new Map());
  bySurah.forEach((item,i)=>item.nearest.forEach(n=>{const j=n.item.surah.number-1;
   wAdj[i].set(j,(wAdj[i].get(j)||0)+1);wAdj[j].set(i,(wAdj[j].get(i)||0)+1)}));
  const m=[...wAdj].reduce((a,map)=>a+[...map.values()].reduce((x,y)=>x+y,0),0)/2;
  let comms=bySurah.map((_,i)=>({members:[i],deg:[...wAdj[i].values()].reduce((x,y)=>x+y,0)}));
  const between=(a,b)=>{const setB=new Set(b.members);let c=0;a.members.forEach(i=>wAdj[i].forEach((w,j)=>{if(setB.has(j))c+=w}));return c};
  while(comms.length>1){let best=null;
   for(let a=0;a<comms.length;a++)for(let b=a+1;b<comms.length;b++){const e=between(comms[a],comms[b]);if(!e)continue;
    const dq=2*(e/(2*m)-(comms[a].deg/(2*m))*(comms[b].deg/(2*m)));
    if(dq>1e-12&&(!best||dq>best.dq+1e-12))best={a,b,dq}}
   if(!best)break;const A=comms[best.a],B=comms[best.b];
   comms=comms.filter((_,i)=>i!==best.a&&i!==best.b);comms.push({members:[...A.members,...B.members].sort((x,y)=>x-y),deg:A.deg+B.deg});}
  comms.sort((a,b)=>b.members.length-a.members.length||a.members[0]-b.members[0]);
  const assign=new Array(bySurah.length);comms.forEach((c,ci)=>c.members.forEach(i=>assign[i]=ci));
  return {list:comms.map(c=>c.members),assign};})();
 const betweenness=(()=>{const n=bySurah.length,cb=new Array(n).fill(0);
  for(let src=0;src<n;src++){const stack=[],pred=Array.from({length:n},()=>[]),sigma=new Array(n).fill(0),dist=new Array(n).fill(-1);
   sigma[src]=1;dist[src]=0;const queue=[src];
   while(queue.length){const v=queue.shift();stack.push(v);adj[v].forEach(w=>{if(dist[w]<0){dist[w]=dist[v]+1;queue.push(w)}if(dist[w]===dist[v]+1){sigma[w]+=sigma[v];pred[w].push(v)}})}
   const delta=new Array(n).fill(0);
   while(stack.length){const w=stack.pop();pred[w].forEach(v=>{delta[v]+=sigma[v]/sigma[w]*(1+delta[w])});if(w!==src)cb[w]+=delta[w]}}
  const norm=(n-1)*(n-2)/2;return cb.map(v=>v/2/Math.max(1,norm));})();
 function shortestPath(a,b){const prev=new Array(bySurah.length).fill(-1),seen=new Set([a]),q=[a];
  while(q.length){const v=q.shift();if(v===b)break;adj[v].forEach(w=>{if(!seen.has(w)){seen.add(w);prev[w]=v;q.push(w)}})}
  if(!seen.has(b))return[];const path=[];let cur=b;while(cur!==-1){path.unshift(cur);if(cur===a)break;cur=prev[cur]}return path}
 let seed=1234567;const rand=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
 const pos=bySurah.map(()=>({x:rand()*2-1,y:rand()*2-1}));
 const edges=[];bySurah.forEach((item,i)=>item.nearest.forEach(n=>edges.push([i,bySurah.indexOf(n.item)])));
 for(let it=0;it<260;it++){
  const force=pos.map(()=>({x:0,y:0}));
  for(let i=0;i<pos.length;i++)for(let j=0;j<pos.length;j++){
   if(i===j)continue;const dx=pos[i].x-pos[j].x,dy=pos[i].y-pos[j].y,dist=Math.sqrt(dx*dx+dy*dy)+1e-6;
   force[i].x+=dx/(dist**3)*0.03;force[i].y+=dy/(dist**3)*0.03;
  }
  edges.forEach(([i,j])=>{const dx=pos[j].x-pos[i].x,dy=pos[j].y-pos[i].y;force[i].x+=dx*0.008;force[i].y+=dy*0.008;force[j].x-=dx*0.008;force[j].y-=dy*0.008});
  pos.forEach((p,i)=>{p.x+=Math.max(-0.08,Math.min(0.08,force[i].x));p.y+=Math.max(-0.08,Math.min(0.08,force[i].y))});
 }
 const xs=pos.map(p=>p.x),ys=pos.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const X=p=>60+(p.x-minX)/Math.max(1e-9,maxX-minX)*880, Y=p=>60+(p.y-minY)/Math.max(1e-9,maxY-minY)*880;
 let selected=Math.min(114,Math.max(1,num("ni-surah")||28));
 const o=out("نسخة تفاعلية","شبكة روابط أشكال السور الـ114. انقر سورة لإبرازها وروابطها وعرض بصمتها العددية وشكلها الهندسي. القاعدة: عدد الكلمات وعدد الحروف فقط. وفي لوحة كل سورة تظهر «آية البيان المخترقة للإيقاع»: أطول آية فيها مقيسة إلى وسيط أطوال آياتها، فكلما ارتفعت النسبة دلّت على آية بيان طويلة تخترق إيقاع سورة قصيرة الآيات، وهو نمط بنيوي وصفي لا يثبت قصدًا. وفي الأداة طبقات: المجتمعات والجسور والمسار بين سورتين والمحتوى وحركة النزول.");
 const controls=el("div","ni-controls");
 const zoomIn=el("button","tool-button","تكبير"),zoomOut=el("button","tool-button","تصغير"),reset=el("button","tool-button","إعادة العرض");
 controls.append(zoomIn,zoomOut,reset);o.append(controls);
 let layer="base",pathStart=74,pathEnd=73,revCount=114,revTimer=null,contentVecs=null,contentKind="كلمات";
 const layerBar=el("div","ni-layers");o.append(layerBar);
 const layerDefs=[["base","الأساسية"],["communities","المجتمعات"],["bridges","الجسور"],["path","المسار بين سورتين"],["content","المحتوى"],["revelation","حركة النزول"]];
 const layerBtns={};
 layerDefs.forEach(([k,label])=>{const b=el("button","tool-button ni-layer-button",label);b.type="button";b.onclick=()=>{layer=k;buildLayerPanel();draw()};layerBtns[k]=b;layerBar.append(b)});
 const wrap=el("div","ni-wrap");o.append(wrap);
 const layerPanel=el("section","ni-layer-panel");o.append(layerPanel);
 const layerControls=el("div","ni-layer-controls");layerPanel.append(layerControls);
 const layerBody=el("div","ni-layer-body");layerPanel.append(layerBody);
 const details=el("div","ni-details");o.append(details);
 let view={x:0,y:0,w:1000,h:1000};
 function polar(item){
  const max=Math.max(1,...item.lengths),cx=110,cy=110,R=92;
  const pts=item.lengths.map((len,i)=>{const a=i/item.lengths.length*Math.PI*2-Math.PI/2,r=len/max*R;return (cx+Math.cos(a)*r).toFixed(1)+","+(cy+Math.sin(a)*r).toFixed(1)}).join(" ");
  const si=item.spike.index,sa=si/item.lengths.length*Math.PI*2-Math.PI/2,sr=item.spike.words/max*R;
  const sx=(cx+Math.cos(sa)*sr).toFixed(1),sy=(cy+Math.sin(sa)*sr).toFixed(1);
  return '<svg class="ni-polar" viewBox="0 0 220 220"><circle cx="110" cy="110" r="92" class="ni-ring"/><polygon points="'+pts+'" class="ni-shape"/><circle cx="'+sx+'" cy="'+sy+'" r="7" class="ni-spike-dot"/></svg>';
 }

 const commColors=["#1a7f64","#c0392b","#2471a3","#b7950b","#7d3c98","#ca6f1e","#117a65","#884ea0","#2e86c1","#935116"];
 const surahLabel=i=>bySurah[i].surah.number+" — "+bySurah[i].surah.name_ar;
 function pickSurah(n){selected=n;const sel=R("ni-surah");if(sel)sel.value=String(selected);draw()}
 function surahSelect(value,onchange){const sel=document.createElement("select");sel.className="ni-select";
  bySurah.forEach((x,i)=>{const op=new Option(surahLabel(i),String(x.surah.number));sel.append(op)});
  sel.value=String(value);sel.onchange=()=>onchange(Number(sel.value));return sel}
 function loadContent(){
  const wordVecs=()=>{contentKind="كلمات";contentVecs=bySurah.map(()=>new Map());
   vs.forEach(v=>{const map=contentVecs[v.surah.number-1];v.words.forEach(w=>{const t=norm(w);if(t.length>1)map.set(t,(map.get(t)||0)+1)})});};
  morphIndex().then(morph=>{
   if(morph&&morph.rootIndex){contentKind="جذور";contentVecs=bySurah.map(()=>new Map());
    const wordSurah=new Array(d.words.length).fill(0);
    vs.forEach(v=>{for(let i=v.start;i<v.end;i++)wordSurah[i]=v.surah.number-1});
    Object.entries(morph.rootIndex).forEach(([code,indexes])=>{indexes.forEach(i=>{const map=contentVecs[wordSurah[i]];if(map)map.set(code,(map.get(code)||0)+1)})});
   }else wordVecs();
   if(layer==="content")draw();
  }).catch(()=>{wordVecs();if(layer==="content")draw()});
 }
 function contentNearest(i){
  if(!contentVecs)return[];
  const a=contentVecs[i];let na=0;a.forEach(v=>na+=v*v);na=Math.sqrt(na);
  return bySurah.map((x,j)=>{if(j===i)return null;const b=contentVecs[j];let dot=0,nb=0;
   b.forEach((v,k)=>{nb+=v*v;if(a.has(k))dot+=a.get(k)*v});
   return {j,sim:na&&nb?dot/(na*Math.sqrt(nb)):0}}).filter(Boolean).sort((x,y)=>y.sim-x.sim).slice(0,5);
 }
 function buildLayerPanel(){
  layerDefs.forEach(([k])=>{layerBtns[k].classList.toggle("ni-layer-active",k===layer)});
  layerControls.replaceChildren();
  if(revTimer){clearInterval(revTimer);revTimer=null}
  if(layer==="path"){
   layerControls.append(el("span","","من "),surahSelect(pathStart,v=>{pathStart=v;draw()}),el("span",""," إلى "),surahSelect(pathEnd,v=>{pathEnd=v;draw()}));
   [[74,73,"المدثر إلى المزمل"],[1,112,"الفاتحة إلى الإخلاص"],[2,114,"البقرة إلى الناس"]].forEach(([a,b,label])=>{
    const btn=el("button","tool-button",label);btn.type="button";
    btn.onclick=()=>{pathStart=a;pathEnd=b;buildLayerPanel();draw()};layerControls.append(btn)});
  }else if(layer==="revelation"){
   const slider=document.createElement("input");slider.type="range";slider.min="1";slider.max="114";slider.value=String(revCount);slider.className="ni-slider";
   const counter=el("span","ni-rev-counter","ظاهر الآن: "+revCount+" سورة");
   slider.oninput=()=>{revCount=Number(slider.value)||114;counter.textContent="ظاهر الآن: "+revCount+" سورة";draw()};
   const play=el("button","tool-button","تشغيل");play.type="button";
   play.onclick=()=>{if(revTimer){clearInterval(revTimer);revTimer=null;play.textContent="تشغيل";return}
    if(revCount>=114)revCount=1;play.textContent="إيقاف";
    revTimer=setInterval(()=>{revCount=Math.min(114,revCount+1);slider.value=String(revCount);
     counter.textContent="ظاهر الآن: "+revCount+" سورة";draw();
     if(revCount>=114){clearInterval(revTimer);revTimer=null;play.textContent="تشغيل"}},180)};
   layerControls.append(play,slider,counter);
  }
 }
 function updateLayerBody(){
  const nodes=[];
  if(layer==="base"){
   nodes.push(el("h4","research-subtitle","الطبقة الأساسية"),
    el("p","research-note","الأخضر مكي والأحمر مدني، وكل سورة موصولة بأقرب ثلاث سور لها شكلًا. اختر طبقة من الأعلى لاستكشاف المجتمعات والجسور والمسارات والمحتوى وحركة النزول."));
  }else if(layer==="communities"){
   nodes.push(el("h4","research-subtitle","مجتمعات الشبكة: "+communities.list.length+" مجتمعات"),
    el("p","research-note","محسوبة لحظيًا من روابط الرواية المحمّلة بتجميع يعظّم كثافة الروابط داخل المجتمع. مجتمعات الجوار الشكلي ليست عائلات البصمة الأسلوبية، وهي مختلطة مكيًا ومدنيًا."));
   communities.list.forEach((members,ci)=>{
    const makki=members.filter(i=>bySurah[i].surah.revelation!=="madani").length;
    const mean=members.reduce((a,i)=>a+bySurah[i].mean,0)/members.length;
    const row=el("p","ni-legend-row");
    const dot=el("span","ni-legend-dot");dot.style.background=commColors[ci%commColors.length];
    row.append(dot,el("span","","المجتمع "+(ci+1)+": "+members.length+" سورة ("+makki+" مكية و"+(members.length-makki)+" مدنية)، متوسط طول الآية "+fmt(mean,1)+" كلمات: "+members.map(surahLabel).join("، ")));
    nodes.push(row);});
  }else if(layer==="bridges"){
   const top=bySurah.map((x,i)=>({i,v:betweenness[i]})).sort((a,b)=>b.v-a.v).slice(0,10);
   nodes.push(el("h4","research-subtitle","جسور الشبكة"),
    el("p","research-note","حجم العقدة بقدر وساطتها: مرور أقصر المسارات بين السور بها. تهيمن قصار السور لأن توحيد المقياس يحذف الحجم المطلق ويبسّط أشكالها، فهذا أثر منهجي يجب الحذر منه. لا توجد سورة مفصلية ينقطع المصحف بحذفها."));
   const list=el("div","ni-top-list");
   top.forEach(({i,v})=>{const b=el("button","tool-button ni-top-button",surahLabel(i)+" · وساطة "+fmt(v,3));b.type="button";b.onclick=()=>pickSurah(i+1);list.append(b)});
   nodes.push(list);
  }else if(layer==="path"){
   const path=shortestPath(pathStart-1,pathEnd-1);
   nodes.push(el("h4","research-subtitle","أقصر مسار شكلًا"),
    el("p","",path.length?path.map(surahLabel).join(" ← ")+" ("+(path.length-1)+" خطوة)":"لا مسار بين السورتين في هذه الشبكة."),
    el("p","research-note","المسار عبر روابط أقرب ثلاث سور شكلًا، ومتوسط المسار بين أي سورتين نحو 2.73 خطوة وقطر الشبكة 5 خطوات. المدثر والمزمل متجاورتان في المصحف لكن مسارهما الشكلي هو القطر كله."));
  }else if(layer==="content"){
   const i=selected-1,near=contentNearest(i);
   nodes.push(el("h4","research-subtitle","المحتوى مقابل الشكل"),
    el("p","research-note","التشابه المحسوب هنا ب"+contentKind+(contentKind==="جذور"?" الفهرس الصرفي لحفص":" النص بلا تشكيل، لأن الفهرس الصرفي خاص بحفص")+". ظاهريًا يرتبط تشابه الشكل بتشابه المحتوى، لكن الارتباط ينهار إلى قرب الصفر بعد ضبط طول السورة والمكي والمدني؛ المحرك هو الطول، فإيقاع السورة لا يقرأ موضوعها."));
   if(!contentVecs)nodes.push(el("p","","جارٍ حساب تشابه المحتوى…"));
   else{
    nodes.push(table(["الأقرب محتوى","درجة التشابه"],near.map(n=>[surahLabel(n.j),fmt(n.sim*100,1)+"٪"])),
     table(["الأقرب شكلًا","مسافة الشكل"],bySurah[i].nearest.map(n=>[surahLabel(n.item.surah.number-1),fmt(n.dist,3)])));
   }
  }else if(layer==="revelation"){
   const shown=new Set(REVELATION_ORDER.slice(0,revCount));
   const links=uEdges.filter(([i,j])=>shown.has(i+1)&&shown.has(j+1)).length;
   nodes.push(el("h4","research-subtitle","حركة النزول"),
    el("p","","ظاهر الآن "+revCount+" سورة و"+links+" رابطة داخلية بينها."),
    el("p","research-note",REVELATION_ORDER_NOTE+" أول السور جزر شبه معزولة، ثم تتصل الشبكة تدريجيًا، والمدثر تبقى معزولة عن رفاقها الأوائل حتى مراحل متقدمة."));
  }
  layerBody.replaceChildren(...nodes);
 }
 function draw(){
  const selItem=bySurah[selected-1],near=new Set(selItem.nearest.map(n=>n.item.surah.number));
  const path=layer==="path"?shortestPath(pathStart-1,pathEnd-1):[];
  const pathNodes=new Set(path),pathEdges=new Set();
  for(let k=0;k+1<path.length;k++)pathEdges.add(Math.min(path[k],path[k+1])+"-"+Math.max(path[k],path[k+1]));
  const shown=layer==="revelation"?new Set(REVELATION_ORDER.slice(0,revCount)):null;
  const contentNear=layer==="content"?new Set(contentNearest(selected-1).map(n=>n.j+1)):new Set();
  const maxBridge=Math.max(1e-9,...betweenness);
  let svg='<svg id="ni-svg" class="ni-svg" viewBox="'+view.x+" "+view.y+" "+view.w+" "+view.h+'">';
  const drawEdges=layer==="base"?edges:uEdges;
  drawEdges.forEach(([i,j])=>{
   if(shown&&(!shown.has(i+1)||!shown.has(j+1)))return;
   const active=layer==="path"?pathEdges.has(Math.min(i,j)+"-"+Math.max(i,j)):(i===selected-1||j===selected-1);
   svg+='<line x1="'+X(pos[i]).toFixed(1)+'" y1="'+Y(pos[i]).toFixed(1)+'" x2="'+X(pos[j]).toFixed(1)+'" y2="'+Y(pos[j]).toFixed(1)+'" class="ni-edge'+(active?" ni-edge-active":"")+'"/>';
  });
  bySurah.forEach((item,i)=>{
   const n=item.surah.number;
   if(shown&&!shown.has(n))return;
   const highlighted=n===selected||(layer==="path"&&pathNodes.has(i))||(layer==="content"&&contentNear.has(n));
   const cls=highlighted?"ni-node ni-selected":near.has(n)?"ni-node ni-near":"ni-node";
   let fill=item.surah.revelation==="madani"?"#c0392b":"#1a7f64",r=n===selected?17:11;
   if(layer==="communities")fill=commColors[communities.assign[i]%commColors.length];
   if(layer==="bridges"){r=8+22*Math.sqrt(betweenness[i]/maxBridge);if(betweenness[i]>=0.09)fill="#d6bd83"}
   if(layer==="path"&&pathNodes.has(i)){fill="#d6bd83";r=16}
   if(layer==="content"&&contentNear.has(n))fill="#2471a3";
   svg+='<g class="'+cls+'" data-surah="'+n+'" tabindex="0"><circle cx="'+X(pos[i]).toFixed(1)+'" cy="'+Y(pos[i]).toFixed(1)+'" r="'+r.toFixed(1)+'" fill="'+fill+'"/><text x="'+X(pos[i]).toFixed(1)+'" y="'+(Y(pos[i])-r-5).toFixed(1)+'" class="ni-label">'+n+" "+item.surah.name_ar+"</text></g>";
  });
  svg+="</svg>";wrap.innerHTML=svg;
  updateLayerBody();
  const item=selItem;
  details.replaceChildren(
   el("h4","research-subtitle","سورة "+item.surah.name_ar+" — "+item.surah.number+" — "+(item.surah.revelation==="madani"?"مدنية":"مكية")),
   table(["المؤشر","القيمة"],[
    ["عدد الآيات",item.ayahs],["عدد الكلمات",item.words],["عدد الحروف",item.letters],
    ["الكثافة (حروف لكل كلمة)",fmt(item.density,3)],["طول الآية (كلمات)",fmt(item.mean,2)],
    ["الانحراف Δ",fmt(item.delta,1)]
   ]),
   el("h4","research-subtitle","أقرب ثلاث سور شكلًا"),
   table(["السورة","درجة التشابه","مسافة الشكل"],item.nearest.map(n=>[n.item.surah.number+" — "+n.item.surah.name_ar,fmt(n.similarity*100,1)+"٪",fmt(n.dist,3)])),
   el("h4","research-subtitle","الشكل الهندسي القطبي"),
   el("p","research-note","بعد كل نقطة عن المركز يساوي عدد كلمات آيتها، والآيات مرتبة حول الدائرة بترتيب المصحف. النقطة الحمراء هي موضع آية البيان المخترقة للإيقاع في الشكل.")
  );
  const spikeBox=el("section","ni-spike");
  spikeBox.append(
   el("h4","research-subtitle","آية البيان المخترقة للإيقاع"),
   el("p","","الآية "+item.spike.ayah.number+" من سورة "+item.surah.name_ar+": "+item.spike.words+" كلمة، أي "+fmt(item.spike.ratio,1)+" مرة وسيط أطوال آيات السورة ("+fmt(item.spike.median,1)+" كلمات)."),
   el("p","ni-spike-text","﴿"+item.spike.ayah.text+"﴾ ("+item.surah.name_ar+" "+item.spike.ayah.number+")")
  );
  details.append(spikeBox);
  const topSpikes=[...bySurah].sort((a,b)=>b.spike.ratio-a.spike.ratio).slice(0,5);
  const topBox=el("section","ni-top-spikes");
  topBox.append(el("h4","research-subtitle","أشد خمس سور اختراقًا للإيقاع في المصحف"));
  const topList=el("div","ni-top-list");
  topSpikes.forEach(x=>{
   const b=el("button","tool-button ni-top-button",x.surah.number+" — "+x.surah.name_ar+" · الآية "+x.spike.ayah.number+" · "+fmt(x.spike.ratio,1)+" مرة");
   b.type="button";
   b.onclick=()=>{selected=x.surah.number;const sel=R("ni-surah");if(sel)sel.value=String(selected);draw()};
   topList.append(b);
  });
  topBox.append(topList,el("p","research-note","انقر أي سورة للانتقال إليها. هذا نمط بنيوي وصفي في أطوال الآيات، لا يثبت وحده معنى أو قصدًا."));
  details.append(topBox);
  const holder=el("div","ni-polar-wrap");holder.innerHTML=polar(item);details.append(holder);
  if(wrap.querySelectorAll){
   wrap.querySelectorAll("[data-surah]").forEach(node=>{
    const pick=()=>{selected=Number(node.dataset.surah);const sel=R("ni-surah");if(sel)sel.value=String(selected);draw()};
    node.addEventListener("click",pick);
    node.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick()}});
   });
   const svgEl=wrap.querySelector("#ni-svg");
   if(svgEl&&svgEl.addEventListener){
    let drag=null;
    svgEl.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,view:{...view}}});
    svgEl.addEventListener("pointermove",e=>{
     if(!drag)return;const scale=view.w/Math.max(1,svgEl.clientWidth||1000);
     view.x=drag.view.x-(e.clientX-drag.x)*scale;view.y=drag.view.y-(e.clientY-drag.y)*scale;
     svgEl.setAttribute("viewBox",view.x+" "+view.y+" "+view.w+" "+view.h);
    });
    svgEl.addEventListener("pointerup",()=>{drag=null});
    svgEl.addEventListener("pointerleave",()=>{drag=null});
   }
  }
 }
 zoomIn.onclick=()=>{view.x+=view.w*0.15;view.y+=view.h*0.15;view.w*=0.7;view.h*=0.7;draw()};
 zoomOut.onclick=()=>{view.x-=view.w*0.2;view.y-=view.h*0.2;view.w*=1.4;view.h*=1.4;draw()};
 reset.onclick=()=>{view={x:0,y:0,w:1000,h:1000};draw()};
 const sel=R("ni-surah");if(sel){sel.value=String(selected);sel.onchange=()=>{selected=Number(sel.value)||28;draw()}}
 buildLayerPanel();loadContent();draw();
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
buildNav();openTool("story",true);
try{const shared=location.hash.match(/notebook=([A-Za-z0-9_-]+)/);if(shared){const entry=decodeShareState(shared[1]);const entries=notebookEntries();if(entry&&!entries.some(x=>x.id===entry.id)){entries.push(entry);saveNotebookEntries(entries)}openTool("saved")}}catch{}window.addEventListener("mishkat:data-ready",ready);if(mushaf())ready();
