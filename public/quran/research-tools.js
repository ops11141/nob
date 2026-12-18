const groups=[
{title:"اللغة والجذور",items:[["root","خريطة الجذور"],["lemma","اللِّمّة والصيغ"],["trace","مسار الكلمة"],["frequency","إحصاء الكلمات"],["cooccur","اقتران الكلمات"]]},
{title:"العلاقات اللفظية",items:[["phrase","البحث عن العبارات"],["related","الآيات المتقاربة لفظياً"],["compare","مقارنة السور"]]},
{title:"الحروف والأعداد",items:[["letters","إحصاء الحروف"],["abjad","حساب الجُمّل"],["muqattaat","الحروف المقطعة"],["numeric","اختبار الأنماط العددية"]]},
{title:"الاستكشاف",items:[["discover","اكتشف بنفسك"],["editions","القراءات والروايات"],["saved","سجل الاكتشافات"]]}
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
 if(k==="cooccur")return field("الكلمة","co-q","مثال: الليل")+sel("نطاق البحث","co-surah")+run;
 if(k==="phrase")return field("العبارة المتتابعة","ph-q","اكتب العبارة دون تشكيل")+sel("نطاق البحث","ph-surah")+run;
 if(k==="related")return field("كلمة للانطلاق منها","re-q","مثال: القلم")+sel("نطاق البحث","re-surah")+run;
 if(k==="compare")return '<div class="research-two">'+sel("السورة الأولى","cp-one")+sel("السورة الثانية","cp-two")+'</div>'+run;
 if(k==="letters")return sel("نطاق الإحصاء","lt-surah")+'<label class="research-check"><input type="checkbox" id="lt-normal" checked> توحيد أشكال الألف والياء</label>'+run;
 if(k==="abjad")return field("نص اختياري لحساب قيمته","ab-q","اتركه فارغاً لحساب سورة مختارة")+sel("السورة عند ترك النص فارغاً","ab-surah")+'<p class="research-note">طريقة الحساب: أبجد هوز حطي كلمن سعفص قرشت؛ الهمزات ألف، والتاء المربوطة هاء، والألف المقصورة ياء.</p>'+run;
 if(k==="muqattaat")return '<p class="research-note">يحصي الأداة حروف الفواتح داخل نص السورة كاملاً. هذا إحصاء وصفي لا يثبت دلالة عددية.</p>'+run;
 if(k==="discover")return '<label class="research-field">عدد النتائج<select id="ds-limit"><option>15</option><option>30</option><option>50</option></select></label>'+run;
 if(k==="editions")return '<p class="research-note">النصوص الموثقة المتاحة حالياً سبع روايات. لا نعرض الروايات الأخرى قبل توفر نصوص كاملة موثقة.</p><div id="research-editions" class="research-editions"></div><button class="button primary" id="go-edition" type="button">فتح اختيار الرواية</button>';
 if(k==="saved")return '<p class="research-note">تُحفظ الملخصات محلياً في هذا المتصفح.</p><button class="tool-button" id="clear-saved" type="button">مسح السجل المحلي</button>';
 return "";
}
function openTool(k){
 chosen=k;const item=groups.flatMap(g=>g.items).find(x=>x[0]===k);if(!item)return;
 R("research-workspace").hidden=false;R("research-title").textContent=item[1];R("research-description").textContent="أداة تحليل مستقلة على نص الرواية المحمّلة.";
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
function run(k){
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
  const q=norm(val("co-q")),s=num("co-surah");if(!q){msg("اكتب كلمة أولاً.");return}
  const m=new Map(),hits=scope(s).filter(v=>v.words.some(w=>norm(w).includes(q)));
  hits.forEach(v=>new Set(v.words.map(norm).filter(w=>w&&w!==q&&w.length>1)).forEach(w=>m.set(w,(m.get(w)||0)+1)));
  const rows=[...m].sort((a,b)=>b[1]-a[1]).slice(0,30),o=out("الكلمات المقترنة","عدد الآيات التي اجتمعت فيها الكلمة الأخرى مع «"+q+"»، وليس عدد مرات تكرارها داخل الآية. "+hits.length+" آية.");
  o.append(table(["الكلمة","عدد الآيات"],rows));
  if(rows.length){const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 600 340");svg.setAttribute("class","cooccur-network");svg.setAttribute("role","img");svg.setAttribute("aria-label","شبكة الكلمات التي تقترن مع "+q);
   const cx=300,cy=166,top=rows.slice(0,8);top.forEach((item,i)=>{const angle=-Math.PI/2+(Math.PI*2*i/top.length),x=cx+Math.cos(angle)*205,y=cy+Math.sin(angle)*112;
    const line=document.createElementNS(ns,"line");line.setAttribute("x1",cx);line.setAttribute("y1",cy);line.setAttribute("x2",x);line.setAttribute("y2",y);line.setAttribute("stroke","#8b7447");line.setAttribute("stroke-width",String(1+Math.min(3,item[1]/Math.max(1,top[0][1])*3)));svg.append(line);
    const circle=document.createElementNS(ns,"circle");circle.setAttribute("cx",x);circle.setAttribute("cy",y);circle.setAttribute("r","34");circle.setAttribute("fill","#2b332a");circle.setAttribute("stroke","#b99a5e");svg.append(circle);
    const label=document.createElementNS(ns,"text");label.setAttribute("x",x);label.setAttribute("y",y+5);label.setAttribute("text-anchor","middle");label.setAttribute("fill","#eee5d4");label.setAttribute("font-size","14");label.textContent=item[0].length>10?item[0].slice(0,10)+"…":item[0];svg.append(label);
   });
   const center=document.createElementNS(ns,"circle");center.setAttribute("cx",cx);center.setAttribute("cy",cy);center.setAttribute("r","43");center.setAttribute("fill","#59472c");center.setAttribute("stroke","#d0b77f");center.setAttribute("stroke-width","2");svg.append(center);
   const centerText=document.createElementNS(ns,"text");centerText.setAttribute("x",cx);centerText.setAttribute("y",cy+5);centerText.setAttribute("text-anchor","middle");centerText.setAttribute("fill","#fff4dc");centerText.setAttribute("font-size","16");centerText.textContent=q.length>10?q.slice(0,10)+"…":q;svg.append(centerText);o.append(svg);
  }
  hits.slice(0,10).forEach(v=>{const c=el("div","research-verse");c.append(verseButton(v),el("p","",v.text));o.append(c)});saveButton("اقتران "+q,"ظهر في "+hits.length+" آية.");return;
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
