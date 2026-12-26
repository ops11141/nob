import {readFileSync} from "node:fs";
import assert from "node:assert";
const app=readFileSync(new URL("../public/quran/app.js",import.meta.url),"utf8");
const index=readFileSync(new URL("../public/quran/index.html",import.meta.url),"utf8");
const fx=readFileSync(new URL("../public/quran/audio-fx.js",import.meta.url),"utf8");
// settings menu gone from page; all options default ON in code
assert(!index.includes("reader-display-options")&&!index.includes("إعدادات علامات المصحف"),"marks menu removed");
for(const k of ["waqf","sajdah","divisions","rubu","highlightAllah"])
  assert(new RegExp(k+":.*\\?\\?true").test(app),k+" defaults on");
// audio panel is a collapsed optional dropdown
assert(fx.includes('createElement("details")')&&fx.includes("قائمة اختيارية"),"audio dropdown");
assert(!/panel\.open\s*=|panel\.setAttribute\("open"/.test(fx),"audio panel folded by default");
const lines=app.split("\n");
const head=lines.filter(l=>l.startsWith("const markPattern")).join("\n")+"\n"+lines.slice(lines.findIndex(l=>l.startsWith("function searchKey")),lines.findIndex(l=>l.startsWith("function searchKey"))+3).join("\n");
const code=head+"\n"+app.slice(app.indexOf("// divine-name-highlight:start"),app.indexOf("// divine-name-highlight:end"));
const isDivineName=new Function(code+";return isDivineName;")();
const searchKey=new Function(code+";return searchKey;")();
const t=(w,next,s,a)=>isDivineName(searchKey(w),searchKey(next||""),s,a);
// referring to Allah: highlighted
for(const [w,n,s,a] of [["ٱللَّهِ","",1,1],["لِلَّهِ","",1,2],["بِٱللَّهِ","",2,8],["وَٱللَّهُ","",2,9],["ٱللَّهُمَّ","",3,26],
 ["ٱلرَّحْمَٰنِ","",1,1],["لِلرَّحْمَٰنِ","",19,26],["رَبِّ","ٱلْعَٰلَمِينَ",1,2],["رَبِّكَ","",2,30],["رَبَّكُمْ","",2,21],
 ["رَبَّنَا","",2,127],["رَبِّهِۦ","",2,37],["رَبِّهِمْ","",2,5],["رَبِّىٓ","",6,162],["وَٱلْإِلَٰهُ","",2,163],
 ["إِلَٰهَكُمْ","إِلَٰهٌ",2,163],["إِلَٰهَنَا","",29,46],["إِلَٰهَهُمْ","",18,14],["إِلَٰهًا","وَٰحِدًا",2,133],["إِلَٰهَ","ٱلنَّاسِ",114,3]])
  assert(t(w,n,s,a),w+" should highlight");
// not referring to Allah / other words: not highlighted
for(const [w,n,s,a] of [["رَبِّكَ","",12,42],["رَبِّكَ","",12,50],["رَبُّكُمُ","ٱلْأَعْلَىٰ",79,24],
 ["إِلَٰهَكَ","",20,97],["إِلَٰهَهُۥ","هَوَىٰهُ",25,43],["إِلَٰهًا","ءَاخَرَ",15,96],["إِلَٰهٍ","غَيْرِهِۦ",11,50],
 ["إِلَٰهًا","كَمَا",7,138],["ءَالِهَةً","",21,21],["إِلَٰهَيْنِ","",16,51],["أَرْبَابًا","",9,31],["ٱلرَّحِيمِ","",1,1],["كِتَٰبٌ","",2,2]])
  assert(!t(w,n,s,a),w+" should not highlight");
console.log("divine-highlight tests passed");
