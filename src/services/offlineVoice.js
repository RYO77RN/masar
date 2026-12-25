// حفظ كل التسجيلات في المتصفح عشان النطق يشتغل بدون نت (للموقع فقط؛ في تطبيق ويندوز الملفات على القرص).
// نفس المخزن الذي يستخدمه sw.js، فما يتحمّل ملف مرتين.
import { DESKTOP } from '../config.js';
import { speech } from './speech.js';

export const VOICE_CACHE = 'masar-voice-1';
const PARALLEL = 4;
let job = null;
let ratio = null;
const listeners = new Set();
const notify = () => [...listeners].forEach((fn) => fn());

export const offlineVoice = {
  available: !DESKTOP && typeof caches !== 'undefined' && Boolean(globalThis.navigator?.serviceWorker),
  get progress() { return ratio; },
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  /** { total, saved } بالبايت */
  async status() {
    const files = await speech.files();
    const cache = await caches.open(VOICE_CACHE);
    const have = new Set((await cache.keys()).map((r) => r.url));
    const sum = (list) => list.reduce((n, f) => n + f.size, 0);
    return { total: sum(files), saved: sum(files.filter((f) => have.has(f.url))) };
  },
  /** يحمّل الناقص فقط، فلو انقطع يكمل من مكانه */
  saveAll() {
    job ??= (async () => {
      ratio = 0;
      notify();
      try {
        navigator.storage?.persist?.().catch(() => {});
        const files = await speech.files();
        const total = files.reduce((n, f) => n + f.size, 0);
        const cache = await caches.open(VOICE_CACHE);
        let got = 0;
        const queue = [...files];
        const work = async () => {
          for (let f = queue.shift(); f; f = queue.shift()) {
            if (!(await cache.match(f.url))) {
              const res = await fetch(f.url);
              if (!res.ok) throw new Error(`${f.url}: ${res.status}`);
              await cache.put(f.url, res);
            }
            got += f.size;
            ratio = got / total;
            notify();
          }
        };
        await Promise.all(Array.from({ length: PARALLEL }, work));
      } finally { job = null; ratio = null; notify(); }
    })();
    return job;
  },
};
