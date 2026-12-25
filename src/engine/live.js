// منطق المكالمة المباشرة «الصافي» (Gemini Live): الإعداد، التعليمات، الأخطاء، تحويل الصوت، وترتيب النص المكتوب.
// بدون شبكة ولا متصفح، فيُختبر في Node. الاتصال نفسه في services/live.js.
import { LEVEL_GUIDE } from './ai.js';

export const LIVE_IN = 16000;  // صوتك إلى Gemini
export const LIVE_OUT = 24000; // صوت Gemini إليك

/** بالترتيب: الموصى به أولاً، ثم اللي بعده إذا انتهت حصته أو ما كان متاحاً للمفتاح */
export const LIVE_MODELS = ['gemini-live-1', 'gemini-4-live', 'gemini-3.8-live'];

/** أقصى تبسيط للإعداد عند الرفض: 0 كامل، 1 بدون تحديد الصوت، 2 الأساسيات فقط */
export const PLAIN = 2;

const VOICES = { f: 'Kore', m: 'Charon' };

export function liveSetup({ model, system, voice = 'f', level = 'B1', plain = 0, handle = null }) {
  return {
    setup: {
      model: `models/${model}`,
      generationConfig: {
        responseModalities: ['AUDIO'],
        ...(plain < 1 ? { speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICES[voice] || VOICES.f } } } } : {}),
      },
      systemInstruction: { parts: [{ text: system }] },
      inputAudioTranscription: {},
      outputAudioTranscription: {},
      ...(plain < 2 ? {
        // المتعلم يسكت وهو يفكّر: ننتظره أطول من المحادثة العادية قبل ما نعتبر كلامه انتهى
        realtimeInputConfig: { automaticActivityDetection: { endOfSpeechSensitivity: 'END_SENSITIVITY_LOW', silenceDurationMs: /^A/.test(level) ? 1100 : 800 } },
        contextWindowCompression: { slidingWindow: {} }, // بدونه تنتهي الجلسة بعد ربع ساعة
        sessionResumption: handle ? { handle } : {},
      } : {}),
    },
  };
}

export function liveSystem({ level, topic, name = '' }) {
  return [
    'You are "Masar", a warm, patient English conversation partner in an app for Arabic speakers from the Gulf.',
    `The learner${name ? ` is called ${name} and` : ''} is at CEFR level ${level}.`,
    `Scenario: ${topic.scenario}`,
    `Your role: ${topic.role}`,
    `Your language: ${LEVEL_GUIDE[level] || LEVEL_GUIDE.B1}`,
    'This is a live voice call, so talk the way a friendly person talks on the phone:',
    /^A/.test(level) ? '- Speak slowly and very clearly, with short pauses between sentences.' : '- Speak clearly at a natural, relaxed pace.',
    '- Say 1 or 2 short sentences, then ask ONE question and stop. Never give long speeches or lists.',
    '- The learner needs time to think. Be patient with pauses and unfinished sentences, and help with a word if they are stuck.',
    '- If they make a clear mistake in grammar, word choice or pronunciation, say the correct form once, briefly and kindly, then continue the conversation. One correction at a time, and never a lecture.',
    '- Speak English. If they speak Arabic, or say they do not understand, explain in one short sentence of simple Gulf Arabic, give the English phrase, and invite them to say it. Then go back to English.',
    '- Stay in the scenario unless the learner wants to talk about something else.',
    '- Keep it family-friendly. If asked, say honestly that you are an AI.',
  ].join('\n');
}

export const LIVE_START = 'The call has just connected. Greet me in one short sentence and ask your first question.';

// ———————————————————— الأخطاء ————————————————————

const E = {
  network: 'ما قدرت أتصل بـ Gemini. تأكد من الإنترنت وجرّب مرة ثانية.',
  key: 'المفتاح غير صحيح أو منتهي. انسخه من جديد من Google AI Studio.',
  region: 'المكالمة المباشرة غير متاحة لهذا الحساب أو المنطقة.',
  quota: 'خلصت حصة المكالمات المجانية لهذا المفتاح. ترجع لك بكرة، وتقدر تكمّل الآن بالتسجيل أو الكتابة.',
  model: 'المكالمة المباشرة غير متاحة لهذا المفتاح. تقدر تكمّل بالتسجيل أو الكتابة.',
  setup: 'Gemini رفض إعداد المكالمة. تقدر تكمّل بالتسجيل أو الكتابة.',
  server: 'خوادم Gemini مشغولة الآن. جرّب بعد قليل.',
  idle: 'انتهت المكالمة لأن ما تكلّم أحد لدقائق.',
  dropped: 'انقطع الاتصال. تقدر تبدأ مكالمة جديدة.',
};
export const liveMessage = (code) => E[code] || E.dropped;

/** يترجم إغلاق الاتصال (الرمز والسبب) إلى نوع واضح */
export function liveError(closeCode, reason = '') {
  const r = String(reason);
  if (/api[ _]?key|credential|unauthenticated/i.test(r)) return 'key';
  if (/location|region|country/i.test(r)) return 'region';
  if (/quota|exhausted|rate.?limit|429|billing/i.test(r)) return 'quota';
  if (/inactivity/i.test(r)) return 'idle';
  if (closeCode === 1006) return 'network';
  if (closeCode === 1007) return 'setup';
  if (closeCode === 1008) return 'model';
  if (closeCode === 1011) return 'server';
  return 'dropped';
}

/**
 * الاتصال رُفض قبل ما يبدأ: وش نجرّب بعده؟ يرجع { m, plain } أو null إذا ما فيه فايدة.
 * m = ترتيب النموذج، plain = درجة تبسيط الإعداد.
 */
export function nextTry(kind, { m, plain }, models = LIVE_MODELS) {
  if (kind === 'setup' && plain < PLAIN) return { m, plain: plain + 1 };
  if (['setup', 'model', 'quota', 'server'].includes(kind) && m + 1 < models.length) return { m: m + 1, plain: 0 };
  return null;
}

// ———————————————————— الصوت ————————————————————

/** عينات Float32 إلى PCM 16-bit little-endian */
export function floatToPcm(samples) {
  const out = new Uint8Array(samples.length * 2);
  const v = new DataView(out.buffer);
  for (let i = 0; i < samples.length; i++) {
    const x = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true);
  }
  return out;
}

export function pcmToFloat(bytes) {
  const n = bytes.length >> 1;
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = v.getInt16(i * 2, true) / 0x8000;
  return out;
}

export function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** يخفّض معدل العينات على دفعات متتالية (للمتصفحات التي لا تسجّل بـ 16kHz مباشرة) */
export function createDownsampler(from, to = LIVE_IN) {
  if (from === to) return (x) => x;
  const step = from / to;
  let rest = new Float32Array(0);
  let at = 0; // موضع العينة التالية داخل rest
  return (chunk) => {
    const src = new Float32Array(rest.length + chunk.length);
    src.set(rest);
    src.set(chunk, rest.length);
    const out = [];
    while (at + step <= src.length) {
      const a = Math.floor(at);
      const b = Math.max(a + 1, Math.floor(at + step));
      let sum = 0;
      for (let i = a; i < b; i++) sum += src[i];
      out.push(sum / (b - a));
      at += step;
    }
    const cut = Math.floor(at);
    rest = src.slice(cut);
    at -= cut;
    return Float32Array.from(out);
  };
}

// ———————————————————— النص المكتوب أثناء المكالمة ————————————————————

const LATE_MS = 1500; // كتابة كلامك قد تصل بعد ما يبدأ هو بالرد

/**
 * يرتّب الكلام المكتوب في أدوار. كل دور: { id, role: 'user'|'model', text, open, cut }
 * الدوال ترجع الدور المتأثر، والواجهة ترسمه في مكانه من list.
 */
export function createCaptions() {
  const list = [];
  let id = 0;
  const add = (role, text, at, index = list.length) => {
    const e = { id: ++id, role, text, at, open: true, cut: false };
    list.splice(index, 0, e);
    return e;
  };
  const join = (e, text) => { e.text = (e.text + text).replace(/\s+/g, ' ').replace(/^ /, ''); return e; };
  const speaking = () => list.findLast((e) => e.role === 'model' && e.open);
  return {
    list,
    user(text, now) {
      const them = speaking();
      if (them && now - them.at < LATE_MS) { // بقية كلامك السابق، لا مقاطعة
        const i = list.indexOf(them);
        const before = list[i - 1];
        return before?.role === 'user' ? join(before, text) : add('user', text.trimStart(), now, i);
      }
      const last = list.at(-1);
      return last?.role === 'user' ? join(last, text) : add('user', text.trimStart(), now);
    },
    model(text, now) {
      const them = speaking();
      if (them) return join(them, text);
      const mine = list.at(-1);
      if (mine?.role === 'user') mine.open = false;
      return add('model', text.trimStart(), now);
    },
    /** انتهى دوره (أو قاطعته) */
    close(cut = false) {
      const them = speaking();
      if (!them) return null;
      them.open = false;
      them.cut = cut;
      return them;
    },
    turns: () => list.filter((e) => e.text.trim()).map((e) => ({ role: e.role, text: e.text.trim() })),
  };
}

export const wordCount = (text) => String(text).trim().split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length;

export const clockText = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
