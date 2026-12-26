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
assert.ok(html.includes('sunan-integrity.js'), 'data gate must remain');
assert.ok(html.includes('fast-search.js'), 'fast search must remain');
assert.ok(html.includes('استمع من هنا'));
assert.ok(html.includes('ttsStart(false,Number(x.dataset.index))'), 'start from any hadith');

// صوت رجالي عربي طبيعي واحد مضمون فقط: حامد، بلا بقية الأصوات وبلا اختيار
assert.ok(html.includes('الصوت الرجالي المضمون · حامد'));
assert.ok(html.includes('ar-SA-HamedNeural'));
assert.ok(html.includes('HamedNeural'));
assert.ok(!html.includes('id="ttsVoice"'), 'voice picker must be removed');
for (const gone of ['byte-ai-sa', 'kareem', 'كريم', 'نبرة', 'nipponjo', 'speechSynthesis', 'onnxruntime']) {
  assert.ok(!html.toLowerCase().includes(gone.toLowerCase()), `removed voice/engine must stay removed: ${gone}`);
}
console.log('sunan single guaranteed male voice (Hamed) ok');

// تقسيم النص وتوسيع رمز الصلاة على النبي ﷺ قبل القراءة، والنص المعروض لا يتغير
const splitSrc = html.slice(html.indexOf('function ttsSplit'), html.indexOf('function ttsStopAudio'));
const { ttsSplit } = new Function(`${splitSrc}; return { ttsSplit };`)();
const chunks = ttsSplit('قال رسول الله ﷺ: إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى.');
assert.ok(chunks.join(' ').includes('صلى الله عليه وسلم'), `salla expanded: ${chunks.join(' ')}`);
assert.ok(!chunks.join(' ').includes('ﷺ'));
assert.ok(chunks.every(c => c.length <= 320), 'chunks stay short for fast first audio');
console.log('sunan tts split/salla expansion ok');
