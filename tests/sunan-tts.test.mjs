import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../sunan.html', import.meta.url), 'utf8');

for (const id of ['ttsPlay', 'ttsPause', 'ttsStop', 'ttsRate', 'ttsAutoNext', 'ttsStatus']) {
  assert.ok(html.includes(`id="${id}"`), `missing control ${id}`);
}
assert.ok(html.includes('استمع للصفحة'));
assert.ok(html.includes('إيقاف مؤقت'));
assert.ok(html.includes('الانتقال التلقائي للصفحة التالية'));
assert.ok(html.includes('speechSynthesis'));
assert.ok(html.includes('SpeechSynthesisUtterance'));
assert.ok(/\/\^ar/.test(html), 'must select an Arabic voice');
assert.ok(html.includes('لا يوجد صوت عربي مثبت'));
assert.ok(html.includes('hadith speaking') || html.includes('.hadith.speaking'));
assert.ok(html.includes("scrollIntoView({behavior:'smooth',block:'center'})"));
assert.ok(html.includes('ttsAutoNext'));
assert.ok(html.includes('sunan-integrity.js'), 'data gate must remain');
assert.ok(html.includes('fast-search.js'), 'fast search must remain');

console.log('sunan tts ok');

// أصوات عربية مفتوحة داخل الموقع
for (const marker of ['id="ttsVoice"', 'id="ttsTry"', 'كريم (Piper)', 'nipponjo:0', 'nipponjo:3', 'صوت الجهاز العربي', 'nutuq@0.1.1', 'CC BY-NC 4.0', 'ترخيص MIT']) {
  assert.ok(html.includes(marker), `missing in-site voice marker ${marker}`);
}
console.log('sunan in-site voices ok');

// نبرة الافتراضية + الاستماع من أي حديث
for (const marker of ['value="nabra" selected', 'نبرة · صوت طبيعي متناسق', 'Apache-2.0', 'ttsDiacritize', 'kareem-g2p.js', 'استمع من هنا', 'tts-from', 'data-hadith-id', 'ttsStart(false,Number(x.dataset.index))', 'startAt=0']) {
  assert.ok(html.includes(marker), `missing nabra/from-here marker ${marker}`);
}
console.log('sunan nabra + listen-from-here ok');
