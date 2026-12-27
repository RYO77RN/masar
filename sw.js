// عامل الخدمة (Service Worker): يخلّي مسار يفتح حتى لو الخادم مطفي أو ما في إنترنت.
// الاستراتيجية: الشبكة أولاً للملفات المحلية (فتصلك آخر نسخة دائماً)، والنسخة المحفوظة عند الانقطاع.
const CACHE = 'masar-app-v18';
const VOICE = 'masar-voice-1';   // تسجيلات النطق، اسم كل ملف فيه بصمته فلا يتغيّر محتواه
const ENGINE = 'masar-engine-1'; // الصوت الطبيعي، يديره services/natural.js
const CORE = ['./', './index.html', './manifest.webmanifest', './assets/css/app.css', './assets/css/fonts.css', './assets/css/skins.css', './assets/css/world.css', './assets/css/motion.css', './src/look-early.js', './src/intro.js', './assets/icons/icon-32.png', './assets/icons/icon-180.png', './assets/icons/icon-192.png',
  ...['plex-ar', 'plex-latin', 'overpass'].flatMap((f) => [400, 500, 600].map((w) => `./assets/fonts/${f}-${w}.woff2`)),
  ...['marhey-var', 'lemonada-var', 'kufam-var', 'messiri-700'].map((f) => `./assets/fonts/${f}.woff2`)];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {}));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('masar-') && ![CACHE, VOICE, ENGINE].includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

// الصفحة ترسل قائمة كل الملفات التي حمّلتها، فنحفظها كلها (أول زيارة تتم قبل أن يتحكم العامل بالصفحة)
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'precache') return;
  event.waitUntil((async () => {
    const app = await caches.open(CACHE);
    await Promise.all((event.data.urls || []).map(async (u) => {
      try {
        const url = new URL(u, self.location.href);
        if (url.origin !== self.location.origin) return;
        if (url.pathname.startsWith('/__') || await app.match(url.href)) return;
        const res = await fetch(url.href, { cache: 'no-cache' });
        if (res.ok) await app.put(url.href, res);
      } catch { /* ملف واحد فشل؟ نكمل الباقي */ }
    }));
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/__')) return; // نبضة الخادم: لا تُحفظ
  if (url.pathname.includes('/assets/voice/engine/')) {
    // تشغيل المحرّك (import و Worker) من النسخة المحمّلة حتى يعمل بدون نت، أما fetch فيديره natural.js
    if (req.destination) event.respondWith(caches.match(url.href, { cacheName: ENGINE }).then((hit) => hit || fetch(req)));
    return;
  }
  if (/\/assets\/voice\/[^/]+\.[0-9a-f]{8}\.bin$/.test(url.pathname)) event.respondWith(savedFirst(VOICE, req, url));
  else if (url.pathname.includes('/assets/intro/') || url.pathname.includes('/assets/art/')) event.respondWith(savedFirst(CACHE, req, url)); // تبدأ فوراً، وتتجدد مع كل إصدار
  else event.respondWith(networkFirst(req, url));
});

/** المحفوظ أولاً، لملف لا يتغيّر محتواه */
async function savedFirst(name, req, url) {
  const cache = await caches.open(name);
  const key = url.origin + url.pathname;
  const hit = await cache.match(key);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) await cache.put(key, res.clone()).catch(() => {}); // المساحة امتلأت؟ يشتغل من الشبكة
  return res;
}

/** فهرس جديد وصل: نحذف تسجيلات النسخة القديمة */
async function pruneVoice(res) {
  const meta = await res.json();
  const keep = new Set([meta.index, ...meta.packs.map(([f]) => f)]);
  const cache = await caches.open(VOICE);
  for (const r of await cache.keys()) if (!keep.has(r.url.split('/').pop())) await cache.delete(r);
}

async function networkFirst(req, url) {
  const cache = await caches.open(CACHE);
  const key = req.mode === 'navigate' ? new URL('./', self.location.href).href : url.origin + url.pathname;
  try {
    const res = await fetch(req);
    if (res.ok) {
      cache.put(key, res.clone());
      if (key.endsWith('/assets/voice/index.json')) pruneVoice(res.clone()).catch(() => {});
    }
    return res;
  } catch (err) {
    const hit = await cache.match(key) || (req.mode === 'navigate' && await cache.match('./index.html'));
    if (hit) return hit;
    throw err;
  }
}
