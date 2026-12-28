// أداة تشغيل القرآن من يوتيوب — مِشكاة
// يلصق المستخدم رابط فيديو تلاوة، فتُبثّ صوتيته من عامل MBH الحالي،
// وتُزامَن مع المصحف آية آية بمطابقة ترجمة يوتيوب العربية الموقوتة
// (توليد ذكاء اصطناعي من يوتيوب) بنص المصحف المحمّل في الصفحة.
// الأداة في الصفحة فقط: لا تحديث على التطبيق، ولا مساس بالإعدادات القائمة،
// ولا تعمل إلا عند ضغط زرها.
const WORKER = "https://mbh-live.ops11141.workers.dev";
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));

export function videoIdFrom(input) {
  if (!input) return null;
  const s = String(input).trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    if (u.hostname.endsWith("youtu.be")) {
      const id = u.pathname.slice(1, 12);
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const m = u.pathname.match(/\/(shorts|live|embed)\/([A-Za-z0-9_-]{11})/);
      if (m) return m[2];
    }
  } catch {}
  return null;
}

export function normalizeArabic(w) {
  return String(w)
    .replace(/[ً-ٰٟۖ-ۭـ]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[^ء-ي]/g, "");
}

// مطابقة مقاطع الترجمة الموقوتة بمواضع الكلمات في المصحف:
// فهرس رباعيات كلمات، ونافذة منزلقة تفضّل الاستمرار قرب الموضع السابق،
// فيخرج خط زمني [{t, surah, ayah}] يمشي مع التلاوة.
export function buildTimeline(events, mushaf) {
  const words = mushaf.words, starts = mushaf.ayah_starts, surahs = mushaf.surahs;
  const nw = words.map(normalizeArabic);
  const index = new Map();
  for (let i = 0; i + 3 < nw.length; i++) {
    const key = nw[i] + "" + nw[i + 1] + "" + nw[i + 2] + "" + nw[i + 3];
    const arr = index.get(key);
    if (arr) arr.push(i); else index.set(key, [i]);
  }
  const ayahOf = pos => {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= pos) lo = mid; else hi = mid - 1; }
    let surah = surahs[0];
    for (const s of surahs) { if (s.first_ayah <= lo) surah = s; else break; }
    return { surah: surah.number, surahName: surah.name_ar, ayah: lo - surah.first_ayah + 1, ayahIndex: lo };
  };
  const stream = [];
  for (const e of events || []) {
    if (/موسيقى|تصفيق/.test(e.text)) continue;
    for (const w of String(e.text).split(/\s+/)) {
      const n = normalizeArabic(w);
      if (n) stream.push({ t: e.t, w: n });
    }
  }
  const points = [];
  let pos = null;
  for (let k = 0; k + 8 < stream.length; k += 2) {
    const window = stream.slice(k, k + 10).map(x => x.w);
    const cands = new Map();
    for (let j = 0; j + 3 < window.length; j++) {
      const key = window[j] + "" + window[j + 1] + "" + window[j + 2] + "" + window[j + 3];
      for (const p of index.get(key) || []) cands.set(p - j, (cands.get(p - j) || 0) + 1);
    }
    if (!cands.size) continue;
    let best = null, bestScore = -1;
    for (const [p, c] of cands) {
      let score = c;
      if (pos !== null) {
        const dist = Math.abs(p - pos);
        if (dist < 200) score += 2;
        else if (dist > 3000) score -= 2;
      }
      if (score > bestScore) { bestScore = score; best = p; }
    }
    if (best === null || cands.get(best) < 2) continue;
    // لا رجوع كبير للخلف: تكرار الآية يبقى قريبًا، والقفزة البعيدة غالبًا خطأ مطابقة
    if (pos !== null && best < pos - 60) continue;
    pos = best + 4;
    const a = ayahOf(best);
    const t = stream[k].t;
    const last = points[points.length - 1];
    if (!last || last.surah !== a.surah || last.ayah !== a.ayah) {
      points.push({ t, surah: a.surah, surahName: a.surahName, ayah: a.ayah, ayahIndex: a.ayahIndex });
    }
  }
  return points;
}

async function fetchJsonRetry(url, tries = 4) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    if (i) await sleep(900 * i);
    try {
      const r = await fetch(url);
      const data = await r.json().catch(() => null);
      if (r.ok && data && !data.error) return data;
      lastErr = new Error(data?.error || ("HTTP " + r.status));
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error("fetch failed");
}

function mount() {
  if (typeof document === "undefined" || $("youtube-tool")) return;
  const anchor = $("ayah-video-tool") || $("audio-fx-panel");
  if (!anchor) { setTimeout(mount, 400); return; }
  const style = document.createElement("style");
  style.textContent = `
.yt-tool{margin-top:14px;border:1px solid #5a4b32;border-radius:14px;background:linear-gradient(150deg,#20271f,#171b16 62%);padding:14px 16px;color:#e8dfcc}
.yt-tool>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.yt-tool>summary::-webkit-details-marker{display:none}
.yt-tool>summary b{color:#e4c77f;font-size:15px}
.yt-tool>summary small{color:#aaa28f;font-size:11px}
.yt-tool>summary .fx-chevron{margin-inline-start:auto;color:#e4c77f;transition:transform .2s}
.yt-tool[open]>summary .fx-chevron{transform:rotate(180deg)}
.yt-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.yt-row input[type=url]{flex:1;min-width:220px;border:1px solid #4a4739;border-radius:11px;padding:11px 13px;background:#141712;color:#f0e9db;font:600 14px "IBM Plex Sans Arabic",sans-serif;outline:none;color-scheme:dark;direction:ltr;text-align:left}
.yt-row .button,.yt-row .tool-button{min-height:46px;border-radius:11px;padding:11px 18px}
#yt-player{width:100%;margin-top:12px;accent-color:#b99a5e}
#yt-status{margin-top:10px;padding:10px 13px;border:1px solid #3d3a2d;border-radius:10px;background:#191d17;color:#cbbd9c;font-size:12px;line-height:1.8}
#yt-current{margin-top:12px;padding:14px;border:1px solid #6f5d3c;border-radius:12px;background:#1d211a;text-align:center}
#yt-current .yt-ref{color:#e4c77f;font-weight:700;font-size:14px}
#yt-current .yt-verse{font-family:Amiri,serif;font-size:26px;line-height:2;color:#f2ead2;margin-top:6px}
.yt-follow{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#d6c49b;cursor:pointer}`;
  document.head.appendChild(style);
  const tool = document.createElement("details");
  tool.id = "youtube-tool";
  tool.className = "yt-tool";
  tool.innerHTML = `<summary><b>أداة تشغيل القرآن من يوتيوب</b><small>الصق رابط فيديو تلاوة، فيُشغَّل صوته هنا ويُزامَن مع المصحف آية آية</small><span class="fx-chevron" aria-hidden="true">▾</span></summary>
 <div class="yt-row">
  <input id="yt-url" type="url" placeholder="https://youtu.be/…" aria-label="رابط فيديو يوتيوب" autocomplete="off">
  <button id="yt-play" class="button gold" type="button">▶ شغّل وزامِن</button>
  <button id="yt-stop" class="tool-button" type="button" hidden>إيقاف</button>
  <button id="yt-download" class="tool-button" type="button" hidden>⬇ تنزيل الصوت</button>
  <label class="yt-follow" title="عند تفعيله تتحرك الصفحة مع الآية المقروءة"><input id="yt-follow" type="checkbox"> تتبّع الآية في المصحف</label>
 </div>
 <audio id="yt-player" controls preload="none" hidden></audio>
 <div id="yt-current" hidden><div class="yt-ref"></div><div class="yt-verse"></div></div>
 <p id="yt-status" aria-live="polite">الصق رابط أي فيديو تلاوة من يوتيوب واضغط «شغّل وزامِن». المزامنة من ترجمة يوتيوب العربية الموقوتة بمطابقتها بآيات المصحف، فإن لم تكن للفيديو ترجمة عربية اشتغل الصوت وحده.</p>`;
  anchor.insertAdjacentElement("afterend", tool);

  const player = $("yt-player"), status = $("yt-status"), current = $("yt-current");
  let timeline = [], currentKey = "", videoId = "", title = "";
  const setStatus = t => { status.textContent = t; };
  const clearHighlight = () => document.querySelectorAll(".reciting-ayah").forEach(e => e.classList.remove("reciting-ayah"));

  function showPoint(p) {
    const key = p.surah + ":" + p.ayah;
    if (key === currentKey) return;
    currentKey = key;
    const mushaf = window.MishkatData?.getMushaf?.();
    let verse = "";
    if (mushaf) {
      const start = mushaf.ayah_starts[p.ayahIndex];
      const end = mushaf.ayah_starts[p.ayahIndex + 1] ?? mushaf.words.length;
      verse = mushaf.words.slice(start, end).join(" ");
    }
    current.hidden = false;
    current.querySelector(".yt-ref").textContent = `سورة ${p.surahName} · الآية ${p.ayah}`;
    current.querySelector(".yt-verse").textContent = verse;
    clearHighlight();
    const follow = $("yt-follow").checked;
    const sel = $("surah-select");
    if (follow && sel && Number(sel.value) !== p.surah) {
      sel.value = String(p.surah);
      sel.dispatchEvent(new Event("change"));
    }
    requestAnimationFrame(() => {
      for (const el of document.querySelectorAll(".reader-ayah")) {
        if (Number(el.dataset.ayah) === p.ayah && Number(el.dataset.surah) === p.surah) {
          el.classList.add("reciting-ayah");
          if (follow) el.scrollIntoView({ behavior: "smooth", block: "center" });
          break;
        }
      }
    });
  }

  player.addEventListener("timeupdate", () => {
    if (!timeline.length) return;
    const t = player.currentTime + 0.3;
    let lo = 0, hi = timeline.length - 1, found = null;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (timeline[mid].t <= t) { found = timeline[mid]; lo = mid + 1; } else hi = mid - 1;
    }
    if (found) showPoint(found);
  });
  let streamRetries = 0;
  player.addEventListener("error", () => {
    // حجب يوتيوب المتقطع قد يرفض أول طلب بث، فأعد المحاولة مرتين قبل الاستسلام
    if (!videoId || streamRetries >= 2 || player.hidden) return;
    streamRetries++;
    const at = player.currentTime || 0;
    setTimeout(() => {
      player.src = `${WORKER}/api/stream?kind=audio&v=${videoId}&r=${streamRetries}`;
      player.currentTime = at;
      player.play().catch(() => {});
    }, 800 * streamRetries);
  });
  player.addEventListener("playing", () => { streamRetries = 0; });
  player.addEventListener("play", () => document.dispatchEvent(new Event("mishkat:external-play")));
  player.addEventListener("ended", () => setStatus("انتهت التلاوة."));

  $("yt-stop").addEventListener("click", () => {
    player.pause();
    player.removeAttribute("src");
    player.load();
    player.hidden = true;
    current.hidden = true;
    currentKey = "";
    timeline = [];
    clearHighlight();
    $("yt-stop").hidden = true;
    $("yt-download").hidden = true;
    setStatus("أُوقف التشغيل.");
  });

  $("yt-download").addEventListener("click", async () => {
    if (!videoId) return;
    const btn = $("yt-download");
    btn.disabled = true;
    try {
      const chunks = [];
      let start = 0, total = 0;
      for (;;) {
        const r = await fetch(`${WORKER}/api/stream?kind=audio&v=${videoId}`, { headers: { Range: `bytes=${start}-${start + 4194303}` } });
        if (!r.ok && r.status !== 206) throw new Error("HTTP " + r.status);
        const cr = r.headers.get("content-range") || "";
        const m = /\/(\d+)$/.exec(cr);
        if (m) total = Number(m[1]);
        const buf = await r.arrayBuffer();
        if (!buf.byteLength) break;
        chunks.push(buf);
        start += buf.byteLength;
        setStatus(total ? `جارٍ تنزيل الصوت… ${Math.min(100, Math.round(start / total * 100))}٪` : "جارٍ تنزيل الصوت…");
        if (total && start >= total) break;
        if (buf.byteLength < 4194304 && !total) break;
      }
      const blob = new Blob(chunks, { type: "audio/mp4" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = (title || "تلاوة-يوتيوب").replace(/[\\/:*?"<>|]/g, "").slice(0, 80) + ".m4a";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      setStatus("نُزّل ملف الصوت.");
    } catch (e) {
      setStatus("تعذر تنزيل الصوت الآن، حاول مرة أخرى.");
    } finally { btn.disabled = false; }
  });

  $("yt-play").addEventListener("click", async () => {
    const id = videoIdFrom($("yt-url").value);
    if (!id) { setStatus("الرابط غير صحيح. الصق رابط فيديو يوتيوب كاملًا."); return; }
    videoId = id;
    timeline = [];
    currentKey = "";
    current.hidden = true;
    clearHighlight();
    const btn = $("yt-play");
    btn.disabled = true;
    try {
      setStatus("جارٍ جلب صوت التلاوة وترجمتها الموقوتة…");
      const [info, caps] = await Promise.all([
        fetchJsonRetry(`${WORKER}/api/info?v=${id}`).catch(() => null),
        fetchJsonRetry(`${WORKER}/api/captions?v=${id}`).catch(() => null),
      ]);
      title = info?.title || caps?.title || "";
      player.src = `${WORKER}/api/stream?kind=audio&v=${id}`;
      player.hidden = false;
      $("yt-stop").hidden = false;
      $("yt-download").hidden = false;
      await player.play();
      const events = caps?.events || [];
      if (events.length) {
        setStatus("جارٍ مزامنة التلاوة مع المصحف…");
        // انتظر اكتمال نص المصحف إن كان ما زال يُحمَّل
        let mushaf = window.MishkatData?.getMushaf?.();
        for (let i = 0; i < 20 && !mushaf; i++) { await sleep(500); mushaf = window.MishkatData?.getMushaf?.(); }
        if (mushaf) {
          timeline = buildTimeline(events, mushaf);
          if (timeline.length) {
            const first = timeline[0], last = timeline[timeline.length - 1];
            setStatus(`يُشغَّل الآن${title ? ": " + title : ""} · المزامنة جاهزة من سورة ${first.surahName} الآية ${first.ayah} إلى سورة ${last.surahName} الآية ${last.ayah}.`);
            player.dispatchEvent(new Event("timeupdate"));
          } else {
            setStatus("يُشغَّل الصوت، لكن تعذّرت مطابقة الترجمة بآيات المصحف في هذا الفيديو.");
          }
        } else {
          setStatus("يُشغَّل الصوت، ونص المصحف لم يكتمل تحميله بعد للمزامنة.");
        }
      } else {
        setStatus(`يُشغَّل الآن${title ? ": " + title : ""} · لا ترجمة عربية موقوتة لهذا الفيديو، فالصوت وحده بلا مزامنة. جرّب فيديو آخر له ترجمة عربية.`);
      }
    } catch (e) {
      setStatus("تعذر تشغيل هذا الفيديو الآن. تأكد أنه عام ومتاح، وحاول مرة أخرى.");
    } finally { btn.disabled = false; }
  });
}

if (typeof document !== "undefined") {
  if (globalThis.__mishkatYoutubeInit) { /* تهيئة واحدة فقط حتى لا يتكرر الصوت */ }
  else { globalThis.__mishkatYoutubeInit = true; mount(); }
}
