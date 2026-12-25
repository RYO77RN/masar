// الذكاء الاصطناعي: Gemini بمفتاح المستخدم، أو Gemini Nano المدمج في Chrome (بدون مفتاح، على الجهاز).
// المفتاح يُحفظ في localStorage لهذا المتصفح فقط — لا يدخل في النسخة الاحتياطية ولا يُرسل لأي مكان غير Google.
import { pickModel, chatModels, thinkingConfig, geminiError, AIError } from '../engine/ai.js';

const STORE = 'masar.ai';
const API = 'https://generativelanguage.googleapis.com/v1beta';
// Gemini Live: اتصال واحد مفتوح للصوت في الاتجاهين (المفتاح في العنوان، وهذي طريقة Google الموثّقة للمتصفح)
const LIVE = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';
const LM = globalThis.LanguageModel;
const LM_OPTS = { expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] };

let cfg = load();
let chromeState = LM ? 'checking' : 'unsupported';
const listeners = new Set();

function load() {
  try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
}
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(cfg)); } catch { /* وضع التصفح الخاص */ }
  notify();
}
const notify = () => [...listeners].forEach((fn) => fn());

if (LM) {
  Promise.resolve().then(() => LM.availability(LM_OPTS))
    .then((a) => { chromeState = a || 'unavailable'; notify(); })
    .catch(() => { chromeState = 'unavailable'; notify(); });
}

async function request(path, { key = cfg.key, body, signal } = {}) {
  let res;
  try {
    res = await fetch(`${API}/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'x-goog-api-key': key, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new AIError(geminiError(0));
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new AIError(geminiError(res.status, data));
  return data;
}

async function listModels(key) {
  const data = await request('models?pageSize=200', { key });
  return chatModels(data.models || []);
}

const toParts = (m) => [
  ...(m.audio ? [{ inlineData: { mimeType: m.audio.mime, data: m.audio.data } }] : []),
  ...(m.text ? [{ text: m.text }] : []),
];

async function geminiGenerate({ system, messages, json = true, temperature = 0.8, signal }) {
  const model = cfg.model || 'gemini-flash-latest';
  const make = (withThinking) => {
    const tc = withThinking ? thinkingConfig(model) : null;
    return {
      contents: messages.map((m) => ({ role: m.role === 'model' ? 'model' : 'user', parts: toParts(m) })),
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      generationConfig: { temperature, ...(json ? { responseMimeType: 'application/json' } : {}), ...(tc ? { thinkingConfig: tc } : {}) },
    };
  };
  let data;
  try {
    data = await request(`models/${encodeURIComponent(model)}:generateContent`, { body: make(!cfg.noThinkCfg), signal });
  } catch (err) {
    // بعض النماذج ترفض ضبط التفكير — نعيد الطلب بدونه ونتذكّر ذلك
    const sentThinking = !cfg.noThinkCfg && thinkingConfig(model);
    if (!sentThinking || (err.code !== 'thinking' && !(err.code === 'other' && /\(400\)/.test(err.message)))) throw err;
    cfg.noThinkCfg = true; save();
    data = await request(`models/${encodeURIComponent(model)}:generateContent`, { body: make(false), signal });
  }
  const cand = data.candidates?.[0];
  const text = (cand?.content?.parts || []).filter((p) => p.text && !p.thought).map((p) => p.text).join('');
  if (!text) {
    const blocked = data.promptFeedback?.blockReason || cand?.finishReason === 'SAFETY';
    throw new AIError({ code: blocked ? 'blocked' : 'empty', message: blocked ? 'Gemini رفض هذا الطلب. جرّب صياغة مختلفة.' : 'ما وصل رد من Gemini. جرّب مرة ثانية.' });
  }
  return text;
}

async function chromeGenerate({ system, messages, schema, onProgress, signal }) {
  if (!LM) throw new AIError({ code: 'unsupported', message: 'Gemini المدمج غير متاح في هذا المتصفح.' });
  const history = messages.slice(0, -1).map((m) => ({ role: m.role === 'model' ? 'assistant' : 'user', content: m.text || '' }));
  let session;
  try {
    session = await LM.create({
      ...LM_OPTS,
      initialPrompts: [...(system ? [{ role: 'system', content: system }] : []), ...history],
      signal,
      monitor(m) { m.addEventListener('downloadprogress', (e) => onProgress?.(e.loaded)); },
    });
    return await session.prompt(messages.at(-1)?.text || '', schema ? { responseConstraint: schema, signal } : { signal });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new AIError({ code: 'chrome', message: `Gemini المدمج في Chrome ما قدر يرد: ${err?.message || err}` });
  } finally {
    session?.destroy?.();
  }
}

export const ai = {
  /** 'gemini' | 'chrome' | null */
  get provider() { return cfg.provider === 'chrome' ? (chromeState === 'unsupported' ? null : 'chrome') : cfg.key ? 'gemini' : null; },
  get ready() { return !!this.provider; },
  get hasKey() { return !!cfg.key; },
  get keyHint() { return cfg.key ? `…${cfg.key.slice(-4)}` : ''; },
  get model() { return cfg.model || ''; },
  get models() { return cfg.models || []; },
  /** حالة Gemini المدمج في Chrome: unsupported | checking | available | downloadable | downloading | unavailable */
  get chromeState() { return chromeState; },
  get chromeUsable() { return ['available', 'downloadable', 'downloading'].includes(chromeState); },
  /** هل يكتب عربي؟ (نموذج Chrome المدمج يدعم الإنجليزية فقط) */
  get arabic() { return this.provider !== 'chrome'; },
  /** هل يقدر يسمع تسجيلاً صوتياً ويكتبه؟ */
  get hears() { return this.provider === 'gemini'; },

  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  /** يتحقق من المفتاح، يجلب النماذج المتاحة، ويختار الأنسب تلقائياً */
  async connectGemini(key) {
    const k = String(key || '').trim();
    if (k.length < 20) throw new AIError({ code: 'key', message: 'المفتاح قصير، تأكد إنك نسخته كامل من Google AI Studio.' });
    const models = await listModels(k);
    if (!models.length) throw new AIError({ code: 'model', message: 'المفتاح صحيح لكن ما لقيت نماذج محادثة متاحة له.' });
    cfg = { ...cfg, provider: 'gemini', key: k, models, model: pickModel(models), noThinkCfg: false };
    save();
    return cfg.model;
  },
  async refreshModels() {
    if (!cfg.key) return [];
    cfg.models = await listModels(cfg.key);
    if (!cfg.models.includes(cfg.model)) cfg.model = pickModel(cfg.models);
    save();
    return cfg.models;
  },
  /** يفتح اتصال المكالمة المباشرة. الإدارة في services/live.js */
  openLive() { return new WebSocket(`${LIVE}?key=${encodeURIComponent(cfg.key)}`); },
  setModel(model) { cfg.model = model; cfg.noThinkCfg = false; save(); },
  useChrome() { cfg.provider = 'chrome'; save(); },
  useGemini() { cfg.provider = 'gemini'; save(); },
  disconnect() { cfg = {}; save(); },

  /**
   * طلب واحد. messages = [{ role: 'user'|'model', text, audio?: { mime, data } }]
   * json=true يرجع النص الخام (JSON) — المحلل في engine/ai.js
   */
  async generate({ system, messages, json = true, temperature, schema, onProgress, signal } = {}) {
    if (this.provider === 'chrome') return chromeGenerate({ system, messages, schema, onProgress, signal });
    if (!cfg.key) throw new AIError({ code: 'setup', message: 'أضف مفتاح Gemini أولاً.' });
    return geminiGenerate({ system, messages, json, temperature, signal });
  },
};
