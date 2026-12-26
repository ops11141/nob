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

// صوتان رجاليان للاختيار: الأول حامد عبر عامل مِشكاة، والثاني كريم كما كان
assert.ok(html.includes('id="ttsVoice"'), 'voice picker present');
assert.ok(html.includes('الصوت الأول · حامد'));
assert.ok(html.includes('الصوت الثاني · كريم'));
assert.ok(html.includes('ar-SA-HamedNeural'));
assert.ok(html.includes('https://mishkat-tts.ops11141.workers.dev/'), 'Hamed via worker, direct browser websocket is rejected by the service');
assert.ok(!html.includes('speech.platform.bing.com'), 'no direct websocket to speech service from browser');
assert.ok(html.includes("createVoice('kareem'"), 'Kareem restored as second voice');
for (const gone of ['byte-ai-sa', 'نبرة', 'nipponjo', 'speechSynthesis']) {
  assert.ok(!html.toLowerCase().includes(gone.toLowerCase()), `removed voice must stay removed: ${gone}`);
}
console.log('sunan two male voices (Hamed via worker + Kareem) ok');

// تقسيم النص وتوسيع رمز الصلاة على النبي ﷺ قبل القراءة، والنص المعروض لا يتغير
const splitSrc = html.slice(html.indexOf('function ttsPrepare'), html.indexOf('function ttsStopAudio'));
const { ttsSplit, ttsPrepare } = new Function(`${splitSrc}; return { ttsSplit, ttsPrepare };`)();
const chunks = ttsSplit('قال رسول الله ﷺ: إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى.');
assert.ok(chunks.join(' ').includes('صَلَّى اللَّٰهُ عَلَيْهِ وَسَلَّمَ'), `salla expanded vocalized: ${chunks.join(' ')}`);
assert.ok(!chunks.join(' ').includes('ﷺ'));
assert.ok(chunks.every(c => c.length <= 190), 'narrative chunks stay short');
// سرد قصصي هادئ: كل جملة مقطع مستقل ووقفة طبيعية بعدها، لا قراءة راكضة
const multi = ttsSplit('بسم الله الرحمن الرحيم. قال رسول الله ﷺ: إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى. رضي الله عنه. الله أكبر.');
assert.ok(multi.length >= 4, `sentences split for narrative pauses: ${multi.join(' | ')}`);
assert.ok(html.includes('?650:350'), 'pause after sentence');
assert.ok(html.includes('ttsPauseMs(token,1000)'), 'pause between hadiths');
assert.ok(html.includes('0.9× سرد هادئ'), 'calm narrative default rate');
assert.ok(html.includes("device:'wasm'") || html.includes("device='wasm'"), 'Kareem wasm fallback for phones without WebGPU');
assert.ok(html.includes('decodeAudioData'), 'Hamed plays via WebAudio unlocked by tap');
console.log('sunan tts narrative split/salla expansion ok');

// لفظ الجلالة مفخّم وعليه شدّة وبرسم المصحف «اللَّٰه» لمدّ اللام وتغليظها كما
// نطقها محمد، و«صلى» بصاد مفخّمة لا «سلى»، والترقيق بعد الكسرة يبقى: بِسْمِ اللَّهِ
const prep = ttsPrepare('قال رسول الله صلى الله عليه وسلم. رضي الله عنه. رضي الله عنها. رضي الله عنهم. اللهم صل على محمد. سبحان الله وبحمده، لا إله إلا الله، الله أكبر. بسم الله. والله وبالله ولله. صلى بالناس ويصلي، وأقام الصلاة.');
for (const want of ['صَلَّى اللَّٰهُ عَلَيْهِ وَسَلَّمَ', 'رَضِيَ اللَّٰهُ عَنْهُ', 'رَضِيَ اللَّٰهُ عَنْهَا', 'رَضِيَ اللَّٰهُ عَنْهُمْ',
  'اللَّٰهُمَّ صَلِّ عَلَى', 'سُبْحَانَ اللَّٰهِ', 'لَا إِلَٰهَ إِلَّا اللَّٰهُ', 'اللَّٰهُ أَكْبَرُ', 'بِسْمِ اللَّهِ',
  'وَاللَّٰهِ', 'بِاللَّهِ', 'لِلَّه', 'صَلَّى بالناس', 'يُصَلِّي', 'الصَّلَاة']) {
  assert.ok(prep.includes(want), `pronunciation prep missing ${want}: ${prep}`);
}
assert.ok(!/(^|\s)الله(\s|$)/.test(prep), `bare Allah must be vocalized: ${prep}`);
assert.ok(!prep.includes('سلى'), 'salla must not become sala');
console.log('sunan tts emphatic Allah/salla pronunciation ok');
