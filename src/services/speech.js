// النطق. كل نص ثابت في مسار (كلمات، أمثلة، قصص، كتب، محادثات) مسجّل مسبقاً بصوت طبيعي ومحفوظ في assets/voice.
// النص المتغيّر (ردود Gemini، قصصه، والكلمات المستوردة) ينطقه نفس الصوت داخل الجهاز: services/natural.js
// صوت ويندوز/المتصفح لا يُستخدم إلا إذا اختاره المستخدم بنفسه.
import { getState } from '../core/store.js';
import { voiceKey } from './voiceKey.js';
import { natural } from './natural.js';

const BASE = new URL('../../assets/voice/', import.meta.url);
const KEEP_PACKS = 8;
const MASK = 2 ** 48;

let el = null;
let url = null;
let token = 0;
let current = null;
let interrupt = null; // يوقف المقطع الشغّال حالاً
const listeners = new Set();

// ---------- المقاطع المسجّلة ----------
// index.<بصمة>.bin: لكل مقطع 9 بايت (6 للمفتاح، 3 للطول) بنفس ترتيبه داخل ملفه، فالبداية = مجموع ما قبله
let indexP = null;
function loadIndex() {
  return (indexP ??= (async () => {
    const get = async (file) => { const r = await fetch(new URL(file, BASE)); if (!r.ok) throw new Error(r.status); return r; };
    const meta = await (await get('index.json')).json();
    const buf = await (await get(meta.index)).arrayBuffer();
    const v = new DataView(buf);
    const map = new Map();
    let p = 0;
    meta.packs.forEach(([, count], pack) => {
      let at = 0;
      for (let i = 0; i < count; i++, p += 9) {
        const len = v.getUint16(p + 6) * 256 + v.getUint8(p + 8);
        map.set(v.getUint16(p) * 2 ** 32 + v.getUint32(p + 2), [pack, at, len]);
        at += len;
      }
    });
    return { map, packs: meta.packs.map(([file]) => file), sizes: meta.packs.map(([, , size]) => size), index: meta.index };
  })().catch((err) => { indexP = null; throw err; }));
}

const packs = new Map(); // اسم الملف -> وعد ArrayBuffer (آخر المستخدمة فقط)
function loadPack(file) {
  let p = packs.get(file);
  if (p) packs.delete(file);
  else {
    p = fetch(new URL(file, BASE)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
    p.catch(() => packs.delete(file));
  }
  packs.set(file, p);
  if (packs.size > KEEP_PACKS) packs.delete(packs.keys().next().value);
  return p;
}

const keysOf = (text, pos) => (pos ? [voiceKey(`${text}#${pos}`), voiceKey(text)] : [voiceKey(text)]).map((k) => k % MASK);

async function recorded(text, pos) {
  const { map, packs: files } = await loadIndex();
  const hit = keysOf(text, pos).map((k) => map.get(k)).find(Boolean);
  if (!hit) return null;
  const buf = await loadPack(files[hit[0]]);
  return new Blob([buf.slice(hit[1], hit[1] + hit[2])], { type: 'audio/mpeg' });
}

// ---------- التشغيل ----------
function player() {
  if (el) return el;
  el = new Audio();
  el.preservesPitch = true;
  return el;
}

// آيفون يمنع الصوت حتى يلمس المستخدم الشاشة: نفتح المشغّل بملف صامت مع أول لمسة
if (globalThis.document) {
  addEventListener('pointerdown', () => {
    if (current) return;
    const a = player();
    a.src = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';
    a.play().catch(() => {});
  }, { once: true, capture: true });
}

function playBlob(blob, rate, mine) {
  const a = player();
  if (url) URL.revokeObjectURL(url);
  a.src = url = URL.createObjectURL(blob);
  a.defaultPlaybackRate = a.playbackRate = rate;
  return new Promise((ok, no) => {
    interrupt = () => ok(false);
    a.onended = () => ok(true);
    a.onerror = () => no(new Error('playback'));
    a.play().catch((err) => (mine === token ? no(err) : ok(false)));
  });
}

function device(text, rate, mine) {
  const synth = globalThis.speechSynthesis;
  if (!synth) return Promise.reject(new Error('unsupported'));
  return new Promise((ok, no) => {
    const u = new SpeechSynthesisUtterance(text);
    const v = synth.getVoices().find((x) => /^en[-_]US/i.test(x.lang)) || synth.getVoices().find((x) => /^en/i.test(x.lang));
    if (v) u.voice = v;
    u.lang = v?.lang || 'en-US';
    u.rate = rate * 0.9;
    u.onend = () => ok(mine === token);
    u.onerror = (e) => (mine === token ? no(new Error(e.error)) : ok(false));
    synth.speak(u);
  });
}

/** يرجع true إذا اكتمل النطق، و false إذا أوقفه نطق آخر أو stop() */
async function run({ text, pos, alt, voice, rate }, mine) {
  let offline = false; // مسجّل لكن ملفه ما وصل
  const find = (t, p) => recorded(t, p).catch(() => { offline = true; return null; });
  const clip = await find(text, pos) || (alt && !natural.usable ? await find(alt) : null);
  if (mine !== token) return false;
  if (clip) return playBlob(clip, rate, mine);
  if (natural.usable) {
    for await (const wav of natural.synth(text, () => mine !== token, { voice })) {
      if (mine !== token || !(await playBlob(wav, rate, mine))) return false;
    }
    return mine === token;
  }
  if (getState()?.profile?.tts?.device) return device(text, rate, mine);
  listeners.forEach((fn) => fn(offline ? 'offline' : 'new'));
  throw new Error('no-voice');
}

export const speech = {
  supported: typeof Audio !== 'undefined',
  /** يُستدعى بـ 'new' إذا النص بدون تسجيل ولا صوت طبيعي جاهز، وبـ 'offline' إذا ملف التسجيل ما وصل */
  onMissing(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  /**
   * ينطق النص ويوقف ما قبله. pos يفرّق بين record الاسم والفعل، و alt نص مسجّل بديل، و voice ‏(f/m) للنص المتغيّر فقط.
   * يرجع مقبضاً: onend عند الاكتمال، و onstop إذا أوقفه نطق آخر، و onerror إذا تعذّر.
   */
  speak(text, { rate = 1, pos = null, alt = null, voice = 'f' } = {}) {
    if (!text) return null;
    this.stop();
    const mine = ++token;
    const handle = { onend: null, onstop: null, onerror: null };
    current = handle;
    const speed = Math.max(0.5, Math.min(1.5, rate * (getState()?.profile?.tts?.speed ?? 1)));
    run({ text: String(text), pos, alt, voice, rate: speed }, mine)
      .then((done) => { if (mine === token) current = null; if (done) handle.onend?.(); else handle.onstop?.(); })
      .catch((err) => { if (mine === token) current = null; if (err.message !== 'no-voice') console.warn('speech:', err); handle.onerror?.(err); });
    return handle;
  },
  stop() {
    token++;
    current = null;
    if (el && !el.paused) el.pause();
    interrupt?.();
    interrupt = null;
    natural.cancel();
    globalThis.speechSynthesis?.cancel();
  },
  get speaking() { return Boolean(current); },
  /** يجهّز ملفات النصوص القادمة عشان النطق يطلع فوراً */
  async preload(texts) {
    try {
      const { map, packs: files } = await loadIndex();
      const need = new Set(texts.flatMap((t) => keysOf(t)).map((k) => map.get(k)?.[0]).filter((i) => i != null));
      await Promise.all([...need].slice(0, KEEP_PACKS).map((i) => loadPack(files[i])));
    } catch { /* بدون نت: يُحمّل عند النطق */ }
  },
  /** ملفات الأصوات كلها [{ url, size }]، لزر «احفظ الأصوات للعمل بدون نت» */
  async files() {
    const { map, packs: files, sizes, index } = await loadIndex();
    return [{ url: new URL(index, BASE).href, size: map.size * 9 }, ...files.map((f, i) => ({ url: new URL(f, BASE).href, size: sizes[i] }))];
  },
};
