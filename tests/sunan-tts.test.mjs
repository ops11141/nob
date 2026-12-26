import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../sunan.html', import.meta.url), 'utf8');

for (const id of ['ttsPlay', 'ttsPause', 'ttsStop', 'ttsTry', 'ttsRate', 'ttsAutoNext', 'ttsStatus']) {
  assert.ok(html.includes(`id="${id}"`), `missing control ${id}`);
}
assert.ok(html.includes('استمع للصفحة'));
assert.ok(html.includes('إيقاف مؤقت'));
assert.ok(html.includes('الانتقال التلقائي للصفحة التالية'));
assert.ok(html.includes('.hadith.speaking'));
assert.ok(html.includes("scrollIntoView({behavior:'smooth',block:'center'})"));
assert.ok(html.includes('sunan-integrity.js'), 'data gate must remain');
assert.ok(html.includes('fast-search.js'), 'fast search must remain');
assert.ok(html.includes('استمع من هنا'));
assert.ok(html.includes('ttsStart(false,Number(x.dataset.index))'));

// صوت رجالي واحد مضمون فقط، بلا بقية الأصوات
assert.ok(html.includes('الصوت الرجالي المضمون'));
assert.ok(html.includes('byte-ai-sa/byte-tts-v1'));
assert.ok(html.includes('voices/male.npy'));
assert.ok(html.includes('ByteAI Non-Commercial License v1.0'));
assert.ok(!html.includes('id="ttsVoice"'), 'voice picker must be removed');
for (const gone of ['نبرة ·', 'كريم (Piper)', 'nipponjo:', 'صوت الجهاز العربي', 'speechSynthesis']) {
  assert.ok(!html.includes(gone), `removed voice must stay removed: ${gone}`);
}
console.log('sunan single guaranteed male voice ok');

// ضبط نطق لفظ الجلالة والصلاة على النبي ﷺ قبل القراءة
assert.ok(html.includes('ttsPrepareForSpeech'));
assert.ok(html.includes('ttsFixPhonemes'));
assert.ok(html.includes("phonemize(norm,{geminateFix:true,emphatics:'dark'})"));
assert.ok(html.includes('ttsPrepareForSpeech(await ttsDiacritize(text))'));
const prepSrc = html.slice(html.indexOf('function ttsPrepareForSpeech'), html.indexOf('async function ttsSynthesize'));
const { ttsPrepareForSpeech, ttsFixPhonemes } = new Function(`${prepSrc}; return { ttsPrepareForSpeech, ttsFixPhonemes };`)();
// مخرجات المشكّل الفعلية (الشدة قبل الفتحة) تُضبط: مدّ الألف وهمزة وصل وسط الكلام
const tashkeelOut = 'عَنْ عَبْدِ اللَّهِ قَالَ جَاءَ رَجُلٌ إِلَى رَسُولِ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ'.normalize('NFD').replace(/َّ/g, 'َّ');
const prepared = ttsPrepareForSpeech(tashkeelOut);
assert.ok(prepared.includes('ٱللَّاهِ'), `wasla + long alif: ${prepared}`);
assert.ok(prepared.includes('صَلَّى ٱللَّاهُ عَلَيْهِ وَسَلَّمَ'), `salla phrase: ${prepared}`);
assert.ok(!prepared.includes('اللَّهِ'), 'short-alif jalala must be gone');
// أول الكلام تبقى همزة القطع
assert.ok(ttsPrepareForSpeech('اللَّهُ أَكْبَرُ').startsWith('اللَّاهُ'));
// تفخيم لام الجلالة بعد فتح/ضم وترقيقها بعد كسر
assert.ok(ttsFixPhonemes('sˈɑllaː llˈaːhu').includes('ɫɫˈaːhu'));
assert.ok(ttsFixPhonemes('ʕˈabdi llˈaːhi').includes('llˈaːhi'));
console.log('sunan tts jalala/salla pronunciation ok');
