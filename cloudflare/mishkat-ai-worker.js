const MODEL = "@cf/zai-org/glm-4.7-flash";
const ALLOWED_ORIGIN = "https://ops11141.github.io";
const MAX_VERSES = 120;
const BATCH_SIZE = 15;
const MAX_BODY = 600_000;
const CACHE_TTL = 60 * 60 * 24 * 7;

function json(data, status = 200, origin = ALLOWED_ORIGIN) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "POST, OPTIONS, GET",
      "access-control-allow-headers": "Content-Type",
      "vary": "Origin",
      "cache-control": "no-store"
    }
  });
}

function textFromResult(result) {
  if (typeof result === "string") return result;
  const content = result?.choices?.[0]?.message?.content ?? result?.result?.choices?.[0]?.message?.content;
  if (typeof content === "string" && content.trim()) return content;
  if (Array.isArray(content)) {
    const text = content.map(part => typeof part === "string" ? part : (part?.text || "")).join("").trim();
    if (text) return text;
  }
  if (typeof result?.response === "string" && result.response.trim()) return result.response;
  if (typeof result?.output_text === "string" && result.output_text.trim()) return result.output_text;
  if (typeof result?.result?.response === "string" && result.result.response.trim()) return result.result.response;
  throw new Error("Workers AI returned no readable analysis text.");
}

async function ask(env, system, user, maxTokens = 2200) {
  let lastError;
  for (const limit of [maxTokens, maxTokens + 4000]) {
    const result = await env.AI.run(MODEL, {
      messages: [
        { role: "system", content: system + "\nاكتب النتيجة النهائية مباشرة بإيجاز منظم، ولا تستهلك الإخراج في تفكير مطوّل أو تكرار." },
        { role: "user", content: user }
      ],
      temperature: 0.2,
      max_tokens: limit,
      reasoning_effort: "low"
    });
    try { return textFromResult(result); }
    catch (error) { lastError = error; }
  }
  throw lastError || new Error("Workers AI returned no readable analysis text.");
}

const SYSTEM = `أنت مساعد بحث لغوي قرآني يستنتج معنى الكلمة من سياقاتها في القرآن باختصار مباشر.
التزم بالشواهد المرسلة فقط، ولا تنسب قولاً إلى مفسر أو معجم، ولا تذكر المعاجم؛ فهي في مستطيل منفصل أسفل الدراسة.
ابدأ من الصورة الحسية الأصلية للكلمة إن كانت مشهورة في استعمالها العربي ودلّت عليها سياقاتها، مثل سلخ جلد الذبيحة، ثم طبّقها على متعلَّق الكلمة في كل آية. إن لم تكن الصورة الأصلية واضحة فقل «الصورة الأصلية غير ظاهرة من الشواهد» ولا تخترع لها أصلاً. حدّد اتجاه العلاقة بدقة من التركيب وحروف الجر والضمائر، ولا تعكس الفاعل والمفعول أو المفصول والمفصول عنه، ولا تنسب صاحب الحال إلى شخص لم يذكره السياق.
في كل موضع حدّد باختصار: صاحب الحال أو الفاعل، ومتعلَّق الكلمة، والحدث أو الأثر الذي يفرضه السياق.
لا تفترض وحدة المعنى؛ اذكر الفرق أو الاستثناء في سطر واحد فقط إن وجد.
لا تختلق آيات أو مراجع أو ألفاظاً. اكتب عربية واضحة قصيرة، بلا مقدمات وبلا تكرار وبلا أسئلة مفتوحة.`;

async function analyzeBatch(env, payload, verses, batchNo, totalBatches) {
  const user = [
    "دراسة قرآنية على مستوى الشواهد. هذه دفعة من جميع مواضع المادة التي استخرجها فهرس الموقع.",
    "الكلمة المدخلة: " + payload.word,
    "الجذر الصرفي المعتمد من الفهرس: " + payload.root,
    "الرواية: " + payload.edition,
    "رقم الدفعة: " + batchNo + " من " + totalBatches,
    "عدد شواهد هذه الدفعة بالضبط: " + verses.length + ". مراجعها بالترتيب: " + verses.map(v=>v.surah+" "+v.surahNumber+":"+v.ayah).join("، ") + ". حلّل كل شاهد دون إسقاط أي شاهد، واحتفظ بأرقام السور والآيات كما وردت، ولا تذكر أي مرجع خارج هذه القائمة.",
    "لكل شاهد اكتب سطراً واحداً فقط لا يتجاوز 25 كلمة: المرجع — المتعلَّق — معنى الكلمة في هذا السياق. لا تكرر نص الآية.",
    "في نهاية الدفعة اكتب سطراً واحداً: القاسم المشترك الأولي، واذكر الاستثناء إن وجد.",
    "لا تكتب خلاصة نهائية للمادة كلها؛ ستأتي مرحلة مقارنة الدفعات.",
    JSON.stringify(verses)
  ].join("\n\n");
  return ask(env, SYSTEM, user, 3000);
}

async function cacheKeyFor(raw) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hex = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
  return new Request("https://mishkat-cache.invalid/" + hex);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (origin && origin !== ALLOWED_ORIGIN) {
      return new Response("Origin not allowed", { status: 403 });
    }
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": ALLOWED_ORIGIN,
          "access-control-allow-methods": "POST, OPTIONS, GET",
          "access-control-allow-headers": "Content-Type",
          "access-control-max-age": "86400",
          "vary": "Origin"
        }
      });
    }
    if (request.method === "GET") {
      return json({ ok: true, service: "Mishkat Quranic Research AI", model: MODEL });
    }
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    if (!env.AI) return json({ error: "Workers AI binding (AI) is not configured." }, 503);

    const length = Number(request.headers.get("content-length") || 0);
    if (length > MAX_BODY) return json({ error: "حجم الطلب أكبر من الحد المسموح." }, 413);

    let payload, rawBody = "";
    try {
      const raw = await request.text(); rawBody = raw;
      if (raw.length > MAX_BODY) return json({ error: "حجم الطلب أكبر من الحد المسموح." }, 413);
      payload = JSON.parse(raw);
    } catch {
      return json({ error: "تعذر قراءة بيانات الطلب." }, 400);
    }

    let cacheKey = null;
    try {
      if (typeof caches !== "undefined" && caches.default) {
        cacheKey = await cacheKeyFor(rawBody);
        const cached = await caches.default.match(cacheKey);
        if (cached) return cached;
      }
    } catch {}
    const word = String(payload?.word || "").trim().slice(0, 80);
    const root = String(payload?.root || "").trim().slice(0, 30);
    const edition = String(payload?.edition || "").trim().slice(0, 60);
    if (payload?.mode === "synthesize") {
      const analyses = Array.isArray(payload.analyses)
        ? payload.analyses.map(a => String(a || "").slice(0, 6000)).filter(Boolean).slice(0, 40)
        : [];
      const refs = Array.isArray(payload.refs)
        ? payload.refs.map(r => String(r || "").slice(0, 60)).filter(Boolean).slice(0, 4000)
        : [];
      if (!word || !root || analyses.length < 2 || refs.length === 0) {
        return json({ error: "بيانات دمج الدفعات غير مكتملة." }, 400);
      }
      try {
        const prompt = [
          "المطلوب دمج دراسات دفعات متتابعة لمادة واحدة في دراسة واحدة مختصرة، بعد فحص جميع الشواهد في الدفعات.",
          "الكلمة المدخلة: " + word,
          "الجذر المعتمد: " + root,
          "الرواية: " + edition,
          "عدد الآيات التي شملها الفحص بالضبط: " + refs.length + ". مراجعها الكاملة بالترتيب: " + refs.join("، ") + ". لا تغيّر هذا العدد، ولا تذكر أي مرجع خارج هذه القائمة، وتأكد أن قسم المواضع يضم كل مرجع مرة واحدة على الأقل، مجمّعاً بحسب السياق المتكرر.",
          "اكتب النتيجة بهذا الترتيب فقط وبحد أقصى 450 كلمة: أصل الكلمة (جملة أو جملتان)؛ المواضع (سطر قصير لكل سياق مع تجميع مراجع السياق المتكرر في سطر واحد)؛ القاسم المشترك (جملة واحدة مع الفرق أو الاستثناء إن وجد)؛ الاستنتاج (جملة واحدة ثم درجة الثقة بين قوسين).",
          "لا تذكر المعاجم؛ فهي خانة منفصلة في الموقع. لا تختلق مرجعاً أو معنى لم يرد في دراسات الدفعات التالية:",
          ...analyses.map((a, i) => "دراسة الدفعة " + (i + 1) + ":\n" + a)
        ].join("\n\n");
        const analysis = await ask(env, SYSTEM, prompt, 4500);
        const response = json({
          ok: true, model: MODEL, word, root,
          verseCount: refs.length, batchCount: analyses.length, analysis,
          notice: "هذا استنباط مساعد قابل للمراجعة، وليس تفسيراً قطعياً. راجع نص كل آية في المصحف."
        });
        try { if (cacheKey) await caches.default.put(cacheKey, response.clone()); } catch {}
        return response;
      } catch (error) {
        return json({ error: "تعذر إكمال التحليل حالياً.", detail: String(error?.message || error).slice(0, 300) }, 502);
      }
    }
    const verses = payload?.verses;
    if (!word || !root || !Array.isArray(verses) || verses.length === 0) {
      return json({ error: "بيانات الدراسة غير مكتملة." }, 400);
    }
    if (verses.length > MAX_VERSES) {
      return json({ error: "عدد المواضع كبير لهذه المرحلة. الحد الحالي " + MAX_VERSES + " آية في الدراسة الواحدة." }, 413);
    }
    const safeVerses = verses.map((v, i) => ({
      n: i + 1,
      surah: String(v?.surah || "").slice(0, 50),
      surahNumber: Number(v?.surahNumber || 0),
      ayah: Number(v?.ayah || 0),
      matchedForms: Array.isArray(v?.matchedForms) ? v.matchedForms.map(x => String(x).slice(0, 60)).slice(0, 12) : [],
      before: String(v?.before || "").slice(0, 1200),
      text: String(v?.text || "").slice(0, 1600),
      after: String(v?.after || "").slice(0, 1200)
    }));
    if (safeVerses.some(v => !v.surah || !v.text || !v.ayah || !v.surahNumber)) {
      return json({ error: "بعض الشواهد تفتقد اسم السورة أو رقم الآية أو النص." }, 400);
    }

    try {
      const batches = [];
      for (let i = 0; i < safeVerses.length; i += BATCH_SIZE) {
        batches.push(safeVerses.slice(i, i + BATCH_SIZE));
      }
      const notes = await Promise.all(
        batches.map((batch, i) => analyzeBatch(env, { word, root, edition }, batch, i + 1, batches.length))
      );

      const finalPrompt = [
        "المطلوب الآن تركيب دراسة واحدة بعد فحص جميع الشواهد والدفعات التالية.",
        "الكلمة المدخلة: " + word,
        "الجذر المعتمد: " + root,
        "الرواية: " + edition,
        "عدد الآيات التي شملها الفحص بالضبط: " + safeVerses.length + ". مراجعها الكاملة بالترتيب: " + safeVerses.map(v=>v.surah+" "+v.surahNumber+":"+v.ayah).join("، ") + ". لا تغيّر هذا العدد، ولا تذكر أي سورة أو آية خارج هذه القائمة، وقبل كتابة الخلاصة تحقق أن قسم تحليل المواضع يضم كل مرجع في القائمة مرة واحدة على الأقل.",
        "اكتب النتيجة مختصرة بهذا الترتيب فقط، وبحد أقصى 450 كلمة مهما كثرت الشواهد:",
        "أصل الكلمة: جملة أو جملتان عن صورتها الحسية الأصلية إن كانت واضحة، وما يترتب عليها حتماً.",
        "المواضع: سطر قصير لكل آية: المرجع — المتعلَّق — المعنى في هذا السياق. إذا تكرر السياق نفسه في آيات عدة فاجمع مراجعها في سطر واحد، بشرط ظهور كل مرجع في القائمة مرة واحدة على الأقل. لا تكرر نصوص الآيات.",
        "القاسم المشترك: جملة واحدة، واذكر الفرق أو الاستثناء في الجملة نفسها أو التي بعدها إن وجد.",
        "الاستنتاج: جملة واحدة حاسمة بحدودها، ثم درجة الثقة بين قوسين.",
        "لا تذكر المعاجم في النتيجة؛ فهي خانة منفصلة في الموقع وليست جزءاً من الاستنتاج السياقي.",
        "لا تجعل التشابه اللفظي وحده دليلاً على وحدة المعنى. لا تنسب أقوالاً لمصادر غير مرفقة.",
        "ملاحظات تحليل الدفعات:",
        ...notes.map((note, i) => "دفعة " + (i + 1) + ":\n" + note)
      ].join("\n\n");

      const analysis = await ask(env, SYSTEM, finalPrompt, 4500);
      const response = json({
        ok: true,
        model: MODEL,
        word,
        root,
        verseCount: safeVerses.length,
        batchCount: batches.length,
        analysis,
        notice: "هذا استنباط مساعد قابل للمراجعة، وليس تفسيراً قطعياً. راجع نص كل آية في المصحف."
      });
      try { if (cacheKey) await caches.default.put(cacheKey, response.clone()); } catch {}
      return response;
    } catch (error) {
      return json({ error: "تعذر إكمال التحليل حالياً.", detail: String(error?.message || error).slice(0, 300) }, 502);
    }
  }
};
