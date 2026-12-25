// الصوت الطبيعي للنص المتغيّر (ردود Gemini وقصصه والكلمات المستوردة): نموذج Kokoro يعمل داخل الجهاز.
// في التطبيق وعلى localhost ملفاته موجودة أصلاً. في الموقع يحمّلها المستخدم مرة واحدة (حوالي 113MB) وتُحفظ في المتصفح.
import { DESKTOP } from '../config.js';
import { splitText } from './g2p.js';

const BASE = new URL('../../assets/voice/engine/', import.meta.url);
const CACHE = 'masar-engine-1';
const FLAG = 'masar-engine';
const LOCAL = DESKTOP || /^(localhost|127\.0\.0\.1)$/.test(globalThis.location?.hostname || '');
const IDLE = 4 * 60_000; // نفرّغ الذاكرة بعد 4 دقائق بدون نطق

let worker = null;
let readyP = null;
let seq = 0;
let idle = null;
let progress = null;   // null أو 0..1 أثناء التحميل
let failed = null;
let dl = null;
const waiting = new Map();
const memo = new Map(); // آخر النصوص المنطوقة: إعادة السماع فورية
const listeners = new Set();
const notify = () => [...listeners].forEach((fn) => fn());
const stored = () => { try { return localStorage.getItem(FLAG); } catch { return null; } };
const supported = typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && (LOCAL || typeof caches !== 'undefined');

const threads = () => (globalThis.crossOriginIsolated ? Math.max(1, Math.min(6, Math.floor((navigator.hardwareConcurrency || 4) / 2))) : 1);

function drop() {
  worker?.terminate();
  worker = null;
  readyP = null;
  for (const w of waiting.values()) w.no(new Error('stopped'));
  waiting.clear();
}

function start() {
  if (readyP) return readyP;
  readyP = new Promise((ok, no) => {
    worker = new Worker(new URL('./natural.worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.type === 'ready') { failed = null; notify(); return ok(); }
      if (data.type === 'failed') { failed = data.error; no(new Error(data.error)); drop(); notify(); return undefined; }
      const w = waiting.get(data.id);
      waiting.delete(data.id);
      if (data.type === 'audio') w?.ok(data.blob);
      else if (data.type === 'skip') w?.ok(null);
      else w?.no(new Error(data.error));
      return undefined;
    };
    worker.onerror = (e) => { failed = e.message || 'worker'; no(new Error(failed)); drop(); notify(); };
    worker.postMessage({ type: 'load', cacheName: LOCAL ? null : CACHE, threads: threads(), inline: DESKTOP });
  });
  readyP.catch(() => {});
  return readyP;
}

const touch = () => { clearTimeout(idle); idle = setTimeout(() => { if (waiting.size) touch(); else drop(); }, IDLE); };

function request(text, voice, speed) {
  const id = ++seq;
  const p = new Promise((ok, no) => waiting.set(id, { ok, no }));
  p.catch(() => {});
  worker.postMessage({ type: 'say', id, text, voice, speed });
  return p;
}

export const natural = {
  supported,
  local: LOCAL,
  /** يقدر ينطق الآن بدون تحميل من الإنترنت */
  get usable() { return supported && !failed && (LOCAL || Boolean(stored())); },
  get progress() { return progress; },
  get error() { return failed; },
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  /** يجهّز النموذج في الذاكرة قبل أول رد، فلا ينتظر المستخدم */
  warm() { if (this.usable) { start().catch(() => {}); touch(); } },

  /** مقاطع WAV بالترتيب: الأول جاهز بسرعة، والباقي يُحسب أثناء تشغيل ما قبله */
  async* synth(text, stopped = () => false, { voice = 'f', speed = 0.96 } = {}) {
    const key = `${voice}|${text}`;
    const saved = memo.get(key);
    if (saved) { yield* saved; return; }
    await start();
    touch();
    if (stopped()) return;
    const jobs = splitText(text).map((t) => request(t, voice, speed));
    const done = [];
    for (const j of jobs) {
      const blob = await j;
      if (stopped()) return;
      if (blob) { done.push(blob); yield blob; }
    }
    memo.set(key, done);
    if (memo.size > 24) memo.delete(memo.keys().next().value);
    touch();
  },

  /** يلغي ما لم يُحسب بعد */
  cancel() { if (worker && waiting.size) worker.postMessage({ type: 'cancel', before: seq + 1 }); },

  /** حجم التحميل بالبايت (للموقع) */
  async size() { return (await (await fetch(new URL('engine.json', BASE))).json()).size; },

  /** يحمّل ملفات الصوت ويحفظها في المتصفح، ويكمل من حيث توقف */
  install() {
    dl ??= (async () => {
      progress = 0;
      failed = null;
      notify();
      try {
        navigator.storage?.persist?.().catch(() => {});
        const cache = await caches.open(CACHE);
        const infoRes = await fetch(new URL('engine.json', BASE), { cache: 'no-cache' });
        if (!infoRes.ok) throw new Error(String(infoRes.status));
        const info = await infoRes.clone().json();
        let got = 0;
        let last = 0;
        const step = (n) => { got += n; progress = Math.min(1, got / info.size); if (progress - last > 0.01) { last = progress; notify(); } };
        for (const [name, size] of Object.entries(info.files)) {
          const url = new URL(name, BASE).href;
          const hit = await cache.match(url);
          if (hit?.headers.get('x-engine') === info.v) { step(size); continue; }
          const res = await fetch(url);
          if (!res.ok) throw new Error(`${name}: ${res.status}`);
          const chunks = [];
          let n = 0;
          const rd = res.body.getReader();
          for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); n += value.length; step(value.length); }
          if (n !== size) throw new Error(`${name}: ${n}/${size}`);
          const headers = { 'x-engine': info.v, 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream' };
          const coep = res.headers.get('Cross-Origin-Embedder-Policy'); // بدونه يرفض المتصفح تشغيل الملف كـ Worker في صفحة معزولة
          if (coep) headers['Cross-Origin-Embedder-Policy'] = coep;
          await cache.put(url, new Response(new Blob(chunks), { headers }));
        }
        await cache.put(new URL('engine.json', BASE).href, infoRes);
        localStorage.setItem(FLAG, info.v);
        return true;
      } finally { progress = null; dl = null; notify(); }
    })();
    return dl;
  },

  async remove() {
    drop();
    memo.clear();
    try { localStorage.removeItem(FLAG); } catch { /* وضع خاص */ }
    await caches.delete(CACHE);
    notify();
  },
};
