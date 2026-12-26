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
