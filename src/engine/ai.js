// منطق الذكاء الاصطناعي "الصافي" (بدون شبكة): اختيار النموذج، قراءة الردود، رسائل الأخطاء، وبناء التعليمات.
// منفصل عن services/ai.js عشان يُختبر في Node.

/** وصف لغة كل مستوى — يُرسل للنموذج عشان يكيّف كلامه */
export const LEVEL_GUIDE = {
  A1: 'Use only very common words (the 1000 most frequent), present simple, and very short sentences (5-8 words).',
  A2: 'Use common everyday words, present and past simple, and short sentences (up to 12 words).',
  B1: 'Use everyday vocabulary with a few less common words, all common tenses, and clear sentences.',
  B2: 'Use natural, varied language, including some idioms and complex sentences.',
  C1: 'Use rich, natural and nuanced language, including idioms and sophisticated structures.',
};

// ———————————————————— النماذج ————————————————————

const NOT_CHAT = /(embed|aqa|imagen|veo|tts|image|live|audio|native|robotics|computer|learnlm|gemma|nano|banana|lyria|thinking-exp)/i;
const UNSTABLE = /(preview|exp|experimental|-\d{2}-\d{2}$|-\d{3}$|latest$)/i;

const shortName = (n) => String(n || '').replace(/^models\//, '');

/** يرتّب نماذج Gemini القادرة على المحادثة: الأحدث والمستقر أولاً، وFlash قبل Pro (أسرع للمحادثة) */
export function chatModels(models) {
  const list = (models || [])
    .filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent'))
    .map((m) => shortName(m.name || m))
    .filter((n) => /gemini/i.test(n) && !NOT_CHAT.test(n));
  const score = (n) => {
    const v = n.match(/gemini-(\d+(?:\.\d+)?)/i);
    const ver = v ? parseFloat(v[1]) : 0;
    const flash = /flash/i.test(n);
    const lite = /lite/i.test(n);
    const stable = !UNSTABLE.test(n);
    const alias = /^gemini-flash-latest$/i.test(n);
    return (alias ? 50 : 0) + (stable ? 1000 : 0) + (flash && !lite ? 300 : flash ? 200 : 100) + ver * 10;
  };
  return [...new Set(list)].sort((a, b) => score(b) - score(a));
}

export function pickModel(models) {
  return chatModels(models)[0] || 'gemini-flash-latest';
}

/** إعدادات التفكير: نقلّله للسرعة في المحادثة (إذا رفضه النموذج نعيد الطلب بدونه) */
export function thinkingConfig(model) {
  if (/gemini-2\.5-flash/i.test(model)) return { thinkingBudget: 0 };
  if (/gemini-([3-9]|\d{2})/i.test(model) && /flash/i.test(model)) return { thinkingLevel: 'low' };
  return null;
}

// ———————————————————— الردود والأخطاء ————————————————————

/** يقرأ JSON حتى لو جاء داخل ```json أو مع نص زائد */
export function parseJsonLoose(text) {
  if (text && typeof text === 'object') return text;
  const t = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try { return JSON.parse(t); } catch { /* نحاول نقتطع */ }
  const a = t.indexOf('{');
  const b = t.lastIndexOf('}');
  if (a >= 0 && b > a) {
    try { return JSON.parse(t.slice(a, b + 1)); } catch { /* ignore */ }
  }
  return null;
}

/** رسالة عربية واضحة لكل خطأ من Gemini */
export function geminiError(status, body) {
  const msg = String(body?.error?.message || '');
  const reason = JSON.stringify(body?.error?.details || '') + ' ' + String(body?.error?.status || '');
  if (status === 0) return { code: 'network', message: 'ما قدرت أتصل بـ Gemini. تأكد من الإنترنت وجرّب مرة ثانية.' };
  if (/API_KEY_INVALID|API key not valid|API key expired/i.test(msg + reason)) return { code: 'key', message: 'المفتاح غير صحيح أو منتهي. انسخه من جديد من Google AI Studio.' };
  if (/location is not supported|FAILED_PRECONDITION/i.test(msg + reason)) return { code: 'region', message: 'خدمة Gemini غير متاحة لهذا الحساب أو المنطقة.' };
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) return { code: 'quota', message: 'وصلت حد الاستخدام المجاني مؤقتاً. انتظر دقيقة وجرّب مرة ثانية.' };
  if (status === 404) return { code: 'model', message: 'النموذج المختار غير متاح. اختر نموذجاً آخر من «الذكاء الاصطناعي» في الإعدادات.' };
  if (status === 403) return { code: 'denied', message: 'المفتاح ما عنده صلاحية لهذا النموذج، أو الخدمة غير مفعّلة في حسابك.' };
  if (status >= 500) return { code: 'server', message: 'خوادم Gemini مشغولة الآن. جرّب بعد قليل.' };
  if (status === 400 && /thinking/i.test(msg)) return { code: 'thinking', message: msg };
  return { code: 'other', message: `خطأ من Gemini (${status})${msg ? `: ${msg.slice(0, 140)}` : ''}` };
}

export class AIError extends Error {
  constructor({ code, message }) { super(message); this.code = code; }
}

// ———————————————————— المحادثة الصوتية ————————————————————

const clean = (s, max = 600) => (typeof s === 'string' ? s.trim().slice(0, max) : '');

/** تعليمات شريك المحادثة. arabic=false لنموذج Chrome المدمج (لا يكتب عربي) */
export function talkSystem({ level, topic, name = '', arabic = true, audio = false }) {
  const lines = [
    'You are "Masar", a warm, patient English conversation partner in an app for Arabic speakers from the Gulf.',
    `The learner${name ? ` is called ${name} and` : ''} is at CEFR level ${level}.`,
    `Scenario: ${topic.scenario}`,
    `Your role: ${topic.role}`,
    `Language for your replies: ${LEVEL_GUIDE[level] || LEVEL_GUIDE.B1}`,
    'Conversation rules:',
    '- Stay in the scenario and in your role. Keep every reply short: 1-3 sentences, then ask ONE follow-up question so the learner keeps talking.',
    '- Never give grammar lessons inside "reply".',
    '- The learner often speaks through speech recognition: ignore punctuation, capital letters and small recognition errors. Never correct those.',
    '- If the learner uses Arabic or says they do not know how to say something, help kindly: give the English phrase in "reply" and invite them to say it.',
    'Feedback rules:',
    '- Look only at the learner\'s LAST message. If it has a real grammar, vocabulary or word-choice mistake, or sounds clearly unnatural, fill "correction".',
    '  "better" = their sentence rewritten correctly and naturally (keep their meaning, change as little as possible).',
    arabic
      ? '  "note_ar" = one short, friendly sentence in simple Arabic explaining the main point.'
      : '  "note" = one short, friendly sentence in very simple English explaining the main point.',
    '- Otherwise "correction" must be null. At A1-A2 only correct mistakes that matter.',
  ];
  if (audio) {
    lines.push('The learner\'s last message is an audio recording. Put exactly what they said in "transcript" (English words in English letters; Arabic in Arabic).');
    lines.push(arabic
      ? 'If a word was clearly mispronounced, set "pronunciation" to {"word": "...", "tip_ar": "short Arabic tip"}; otherwise null.'
      : 'If a word was clearly mispronounced, set "pronunciation" to {"word": "...", "tip": "short tip"}; otherwise null.');
  }
  const shape = arabic
    ? `{"reply": "...", "reply_ar": "Arabic translation of reply", "correction": null${audio ? ', "transcript": "...", "pronunciation": null' : ''}}`
    : `{"reply": "...", "correction": null${audio ? ', "transcript": "...", "pronunciation": null' : ''}}`;
  lines.push(`Return JSON only, in this shape: ${shape}`);
  return lines.join('\n');
}

export const TALK_START = 'Start the conversation now: greet me in one short sentence and ask your first question for this scenario. "correction" must be null.';

/** يوحّد رد النموذج لدور واحد */
export function normalizeTurn(raw) {
  const o = parseJsonLoose(raw) || (typeof raw === 'string' ? { reply: raw } : {});
  const reply = clean(o.reply || o.response || o.text, 700);
  if (!reply) return null;
  const c = o.correction && typeof o.correction === 'object' ? o.correction : null;
  const better = clean(c?.better, 300);
  const p = o.pronunciation && typeof o.pronunciation === 'object' ? o.pronunciation : null;
  return {
    reply,
    replyAr: clean(o.reply_ar || o.replyAr, 700),
    correction: better ? { better, note: clean(c.note_ar || c.noteAr || c.note, 300) } : null,
    transcript: clean(o.transcript, 600),
    pronunciation: p && clean(p.word, 40) ? { word: clean(p.word, 40), tip: clean(p.tip_ar || p.tip, 240) } : null,
  };
}

/** ملخص المحادثة كنص (للاقتراحات والتقييم) */
export function transcriptText(turns, partner = 'Partner') {
  return turns.map((t) => `${t.role === 'model' ? partner : 'Learner'}: ${t.text}`).join('\n');
}

export function suggestPrompt({ level, turns, arabic = true }) {
  return {
    system: `You help an Arabic-speaking learner of English at CEFR level ${level} continue a conversation. ${LEVEL_GUIDE[level] || ''}`,
    user: `Conversation so far:\n${transcriptText(turns)}\n\nSuggest 3 different short replies (max 12 words each) the learner could say next, at their level. Return JSON only: {"suggestions": [{"en": "..."${arabic ? ', "ar": "Arabic translation"' : ''}}]}`,
  };
}

export function normalizeSuggestions(raw) {
  const o = parseJsonLoose(raw);
  const list = Array.isArray(o?.suggestions) ? o.suggestions : Array.isArray(o) ? o : [];
  return list.map((x) => (typeof x === 'string' ? { en: clean(x, 160), ar: '' } : { en: clean(x?.en, 160), ar: clean(x?.ar, 200) }))
    .filter((x) => x.en).slice(0, 3);
}

/** fixes=true بعد المكالمة المباشرة: التصحيح فيها بالصوت فقط، فنكتبه هنا */
export function feedbackPrompt({ level, turns, arabic = true, fixes = false }) {
  const ar = arabic ? 'Arabic' : 'simple English';
  return {
    system: `You are a kind, honest English speaking coach for an Arabic-speaking learner (Gulf) at CEFR level ${level}.`,
    user: `Evaluate ONLY the learner's messages in this conversation:\n${transcriptText(turns)}\n${fixes ? 'The text was typed by speech recognition from a voice call: ignore punctuation, capital letters, repeated words, hesitation and words that were obviously misheard.\n' : ''}\nReturn JSON only:
{"score": integer 1-5 (speaking performance for their level),
 "summary": "1-2 sentences in ${ar}",
 "strengths": ["up to 3 short points in ${ar}"],
 "improve": ["up to 3 short points in ${ar}, each with a short English example"],
${fixes ? ` "fixes": [{"said": "the learner's own words", "better": "the same idea, correct and natural", "note": "one short reason in ${ar}"}] (the learner's real mistakes only, most important first, up to 5; [] if none),\n` : ''} "phrases": [{"en": "a useful natural phrase related to this conversation"${arabic ? ', "ar": "translation"' : ''}}],
 "words": ["up to 6 single English words worth learning from this conversation"]}`,
  };
}

export function normalizeFeedback(raw) {
  const o = parseJsonLoose(raw);
  if (!o) return null;
  const arr = (v, n, max = 240) => (Array.isArray(v) ? v : []).map((x) => clean(typeof x === 'string' ? x : x?.text, max)).filter(Boolean).slice(0, n);
  return {
    score: Math.max(1, Math.min(5, Math.round(Number(o.score) || 3))),
    summary: clean(o.summary || o.summary_ar, 400),
    strengths: arr(o.strengths || o.strengths_ar, 3),
    improve: arr(o.improve || o.improve_ar, 3, 300),
    fixes: (Array.isArray(o.fixes) ? o.fixes : []).map((f) => ({ said: clean(f?.said, 200), better: clean(f?.better, 240), note: clean(f?.note || f?.note_ar, 240) }))
      .filter((f) => f.better && f.better !== f.said).slice(0, 5),
    phrases: (Array.isArray(o.phrases) ? o.phrases : []).map((p) => ({ en: clean(p?.en, 160), ar: clean(p?.ar, 200) })).filter((p) => p.en).slice(0, 4),
    words: arr(o.words, 6, 40).map((w) => w.toLowerCase().replace(/[^a-z'-]/g, '')).filter(Boolean),
  };
}

/** «اشرح لي تقريري»: نرسل أرقام التقرير وكلماته فقط، بدون الاسم ولا أي شيء ثاني */
export function explainPrompt(r, { level }) {
  const list = (items) => items.map((x) => `- ${x}`).join('\n');
  const facts = [
    `Current CEFR level: ${level}. Period: last ${r.period} days.`,
    `Numbers:\n${list(r.metrics.map((m) => `${m.label}: ${m.value}${m.sub ? ` (${m.sub})` : ''}`))}`,
    r.tips?.length ? `What the app noticed:\n${list(r.tips.map((t) => `${t.title}. ${t.text}`))}` : '',
    r.follow ? `Since the previous report:\n${list(r.follow.items.map((x) => `${x.title}: ${x.text}`))}` : '',
    r.forecast ? `Forecast: ${r.forecast.text}` : '',
    ...(r.sections || []).filter((s) => s.items?.length).map((s) => `${s.title}:\n${list(s.items.slice(0, 8))}`),
  ];
  return {
    system: 'You are the coach inside "Masar", an app that teaches English to Arabic speakers from the Gulf. You write short, warm, natural Gulf Arabic with Western digits and no emoji. Never use a gendered form of address when a neutral one exists.',
    user: `Explain this learner's report to them.\n\n${facts.filter(Boolean).join('\n\n')}

Rules: use only the numbers above and never invent one. Do not repeat the list back; connect the numbers and say what they mean together. The app has: review sessions, listening and spelling drills, stories and books, grammar lessons, podcasts, a mistakes notebook and voice conversations.
Return JSON only: {"text": "3-4 short sentences in Arabic", "plan": ["3 short steps for this week in Arabic, each one doable inside the app"]}`,
  };
}

export function normalizeExplain(raw) {
  const o = parseJsonLoose(raw);
  const text = clean(o?.text, 900);
  return text ? { text, plan: (Array.isArray(o.plan) ? o.plan : []).map((x) => clean(x, 200)).filter(Boolean).slice(0, 3) } : null;
}

/** معاني كلمات في نص ألصقه المتعلّم وليست في القاموس */
export function glossPrompt({ words, text }) {
  return {
    system: 'You write short dictionary entries for Arabic-speaking learners of English.',
    user: `Text:\n${text.slice(0, 4000)}\n\nFor each of these words, as used in the text: ${words.join(', ')}
Return JSON only: {"words": [{"token": "the word exactly as listed", "w": "its dictionary form", "pos": one of "n","v","adj","adv","phr", "ar": "its meaning in this text, in Arabic, 1-4 words"}]}. Leave out names of people, places and brands, and anything that is not a real word.`,
  };
}

export function normalizeGloss(raw, words) {
  const o = parseJsonLoose(raw);
  const ask = new Set(words.map((w) => w.toLowerCase()));
  return (Array.isArray(o?.words) ? o.words : [])
    .map((x) => ({ token: clean(x?.token, 40).toLowerCase(), w: clean(x?.w, 40).toLowerCase(), pos: ['n', 'v', 'adj', 'adv', 'phr'].includes(x?.pos) ? x.pos : 'phr', ar: clean(x?.ar, 80) }))
    .filter((x) => ask.has(x.token) && /^[a-z][a-z' -]*$/.test(x.w) && /[\u0600-\u06FF]/.test(x.ar));
}

export const translatePrompt = (text) => ({
  system: 'You translate English into clear, simple Arabic for learners.',
  user: `Translate into Arabic:\n${text}\n\nReturn JSON only: {"ar": "..."}`,
});

export const normalizeTranslation = (raw) => clean(parseJsonLoose(raw)?.ar, 700);

// ———————————————————— القصص المولّدة ————————————————————

export const GENRE_EN = {
  daily: 'everyday life', culture: 'Gulf heritage and culture', adventure: 'adventure', mystery: 'a small mystery',
  funny: 'a funny situation', nature: 'nature and animals', science: 'science and technology', fantasy: 'fantasy', life: 'a life choice or dilemma',
};
const STORY_SIZE = { A1: [120, 5], A2: [180, 5], B1: [250, 6], B2: [320, 6], C1: [380, 6] };
const POS_OK = new Set(['n', 'v', 'adj', 'adv', 'prep', 'pron', 'conj', 'det', 'excl', 'num', 'modal', 'phr']);

export function storyPrompt({ level, genre, words = [] }) {
  const [len, paras] = STORY_SIZE[level] || STORY_SIZE.B1;
  return {
    system: 'You write short, original, engaging stories for Arabic-speaking learners of English. Family-friendly: no violence, romance or religious topics.',
    user: `Write an original short story for CEFR level ${level}. ${LEVEL_GUIDE[level] || ''}
Genre: ${GENRE_EN[genre] || 'any'}. Length: about ${len} words in ${paras} short paragraphs. Use names and places that feel natural (Gulf/Arab settings are welcome).
${words.length ? `Naturally use these target words (any form): ${words.join(', ')}.` : ''}
Return JSON only:
{"title": "English title", "title_ar": "Arabic title",
 "paragraphs": ["..."],
 "glossary": [["word", "pos", "Arabic meaning"]] (8-12 useful words from the story; pos is one of n, v, adj, adv, prep, phr),
 "questions": [{"q": "comprehension question", "options": ["...", "...", "..."], "answer": index of the correct option}] (exactly 4 questions)}`,
  };
}

/** يتحقق من قصة مولّدة ويحوّلها لشكل قصص مسار — أو يرمي خطأ */
export function validateStory(raw, { level, genre, id, words = [] }) {
  const o = parseJsonLoose(raw);
  if (!o) throw new Error('رد غير مفهوم من Gemini');
  const text = (Array.isArray(o.paragraphs) ? o.paragraphs : String(o.text || o.story || '').split(/\n+/))
    .map((p) => clean(p, 1400)).filter((p) => p.length > 10).slice(0, 9);
  if (text.length < 2) throw new Error('القصة قصيرة جداً');
  const glossary = (Array.isArray(o.glossary) ? o.glossary : [])
    .map((g) => (Array.isArray(g) ? g : [g?.word, g?.pos, g?.ar || g?.meaning]))
    .map(([w, pos, ar]) => [clean(w, 40).toLowerCase(), POS_OK.has(String(pos).toLowerCase()) ? String(pos).toLowerCase() : 'n', clean(ar, 80)])
    .filter(([w, , ar]) => w && ar && /^[a-z][a-z' -]*$/.test(w))
    .slice(0, 14);
  const questions = (Array.isArray(o.questions) ? o.questions : [])
    .map((q) => ({ q: clean(q?.q || q?.question, 240), options: (Array.isArray(q?.options) ? q.options : []).map((x) => clean(String(x), 160)).filter(Boolean).slice(0, 4), answer: Number(q?.answer) }))
    .filter((q) => q.q && q.options.length >= 2 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length)
    .slice(0, 5);
  if (questions.length < 2) throw new Error('أسئلة الفهم ناقصة');
  const count = text.join(' ').split(/\s+/).length;
  return {
    id, level, genre, ai: true, free: true,
    title: clean(o.title, 90) || 'A New Story',
    titleAr: clean(o.title_ar || o.titleAr, 90) || 'قصة جديدة',
    minutes: Math.max(1, Math.round(count / 110)),
    hue: Math.floor(Math.random() * 360),
    text, glossary, questions,
    targets: words,
    createdAt: Date.now(),
  };
}
