// تنزيل حلقات البودكاست وحفظها داخل التطبيق (IndexedDB) لتشتغل بدون نت.
// متاح فقط للبرامج التي يسمح ناشرها بذلك (download: true في data/feeds.js).
const DB = 'englishpath-media';
const PARALLEL = 2;
const RETRIES = 4;

let dbp = null;
const open = () => (dbp ??= new Promise((ok, no) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('meta', { keyPath: 'url' }); r.result.createObjectStore('blobs'); };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => { dbp = null; no(r.error); };
}));
const tx = async (stores, mode, fn) => {
  const db = await open();
  return new Promise((ok, no) => {
    const t = db.transaction(stores, mode);
    const req = fn(t);
    t.oncomplete = () => ok(req?.result);
    t.onerror = t.onabort = () => no(t.error || new Error('تعذّر الحفظ'));
  });
};

const saved = new Map();   // url -> meta (بدون الملف نفسه)
const active = new Map();  // url -> { got, total, state: 'wait' | 'run', ctrl, show, ep }
const listeners = new Set();
const emit = (url) => listeners.forEach((fn) => { try { fn(url); } catch (e) { console.error(e); } });

const ready = tx('meta', 'readonly', (t) => t.objectStore('meta').getAll())
  .then((all) => { all.forEach((m) => saved.set(m.url, m)); emit(null); })
  .catch(() => {});

/** يجلب الملف كاملاً، ويكمل من مكان الانقطاع إذا فصلت الشبكة */
async function fetchAll(url, job, onProgress) {
  const chunks = [];
  let fails = 0;
  let type = 'audio/mpeg';
  for (;;) {
    try {
      const res = await fetch(url, { signal: job.ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer', headers: job.got ? { Range: `bytes=${job.got}-` } : {} });
      if (!res.ok) throw Object.assign(new Error(`الخادم رد بالرمز ${res.status}`), { fatal: res.status === 404 || res.status === 410 });
      if (job.got && res.status !== 206) { chunks.length = 0; job.got = 0; } // الخادم بدأ من الأول
      const ct = res.headers.get('content-type') || '';
      if (/^text\//.test(ct)) throw Object.assign(new Error('الرابط ما رجّع ملفاً صوتياً'), { fatal: true });
      if (ct.startsWith('audio/')) type = ct.split(';')[0];
      const len = Number(res.headers.get('content-length')) || 0;
      if (len) job.total = job.got + len;
      const reader = res.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        job.got += value.length;
        fails = 0;
        onProgress();
      }
      if (job.total && job.got < job.total) throw new Error('انقطع التنزيل');
      return new Blob(chunks, { type });
    } catch (err) {
      if (job.ctrl.signal.aborted || err.fatal || ++fails > RETRIES) throw err;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** (fails - 1)));
    }
  }
}

function pump() {
  const jobs = [...active.values()];
  let running = jobs.filter((j) => j.state === 'run').length;
  for (const j of jobs) {
    if (running >= PARALLEL) return;
    if (j.state === 'wait') { running++; run(j); }
  }
}

async function run(job) {
  job.state = 'run';
  const { url } = job;
  let last = 0;
  emit(url);
  try {
    const blob = await fetchAll(url, job, () => {
      const now = performance.now();
      if (now - last > 200) { last = now; emit(url); }
    });
    const meta = { url, show: job.show.id, by: job.show.by, name: job.show.name, title: job.ep.t, date: job.ep.d, secs: job.ep.s, skip: job.ep.k, size: blob.size, at: Date.now() };
    await tx(['meta', 'blobs'], 'readwrite', (t) => { t.objectStore('blobs').put(blob, url); t.objectStore('meta').put(meta); });
    saved.set(url, meta);
    active.delete(url);
    job.done({ ok: true });
  } catch (err) {
    active.delete(url);
    const full = err?.name === 'QuotaExceededError';
    job.done({ ok: false, cancelled: job.ctrl.signal.aborted, message: full ? 'المساحة المتاحة للتطبيق امتلأت. احذف حلقات قديمة من تنزيلاتي' : navigator.onLine ? `ما اكتمل التنزيل: ${err.message}` : 'ما فيه اتصال بالإنترنت' });
  }
  emit(url);
  pump();
}

export const downloads = {
  ready,
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  has: (url) => saved.has(url),
  progress(url) { const j = active.get(url); return j ? { state: j.state, ratio: j.total ? j.got / j.total : 0, got: j.got } : null; },
  list: () => [...saved.values()].sort((a, b) => b.at - a.at),
  activeCount: () => active.size,
  totalSize: () => [...saved.values()].reduce((n, m) => n + m.size, 0),
  /** يرجع { ok } أو { ok:false, cancelled, message } بعد انتهاء التنزيل */
  start(show, ep) {
    if (!show.download || saved.has(ep.u)) return Promise.resolve({ ok: saved.has(ep.u), message: 'التحميل غير متاح لهذا البرنامج' });
    if (active.has(ep.u)) return active.get(ep.u).promise;
    navigator.storage?.persist?.().catch(() => {});
    const job = { url: ep.u, show, ep, got: 0, total: ep.b || 0, state: 'wait', ctrl: new AbortController() };
    job.promise = new Promise((r) => { job.done = r; });
    active.set(ep.u, job);
    emit(ep.u);
    pump();
    return job.promise;
  },
  cancel(url) {
    const j = active.get(url);
    if (!j) return;
    j.ctrl.abort();
    if (j.state === 'wait') { active.delete(url); j.done({ ok: false, cancelled: true }); emit(url); }
  },
  async remove(url) {
    await tx(['meta', 'blobs'], 'readwrite', (t) => { t.objectStore('meta').delete(url); t.objectStore('blobs').delete(url); });
    saved.delete(url);
    emit(url);
  },
  blob: (url) => tx('blobs', 'readonly', (t) => t.objectStore('blobs').get(url)),
};
