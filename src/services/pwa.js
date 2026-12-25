// تطبيق الويب (PWA): التثبيت كتطبيق، والعمل بدون اتصال، ونبضة تبقي الخادم المحلي شغّالاً.
import { DESKTOP } from '../config.js';
import { FEEDS } from '../data/feeds.js';

let deferredPrompt = null;
let swStatus = 'pending'; // pending | ready | failed
const listeners = new Set();
// نسخة من القائمة: المستمع قد يعيد رسم الصفحة فيحذف نفسه ويضيف مستمعاً جديداً، وSet.forEach
// يزور العناصر المضافة أثناء الدوران — بدون النسخة تصير حلقة لا نهائية.
const notify = () => [...listeners].forEach((fn) => fn());

export const pwa = {
  /** هل المتصفح عرض إمكانية التثبيت؟ */
  get canInstall() { return !!deferredPrompt; },
  get installed() { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches; },
  get offlineReady() { return !!navigator.serviceWorker?.controller; },
  /** failed = المتصفح لا يدعم العمل بدون اتصال (أو رفض تسجيله) */
  get offlineStatus() { return DESKTOP || this.offlineReady ? 'ready' : swStatus; },
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  async install() {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    notify();
    return outcome === 'accepted';
  },
};

export function initPWA() {
  if (DESKTOP) return; // ملفات التطبيق كلها على القرص
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; notify(); });
  addEventListener('appinstalled', () => { deferredPrompt = null; notify(); });
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') { swStatus = 'failed'; return; }

  navigator.serviceWorker.register('sw.js').then(async () => {
    const reg = await navigator.serviceWorker.ready;
    // نحفظ كل الملفات التي حمّلتها الصفحة الآن، فيفتح الموقع لاحقاً حتى والخادم مطفي
    // (ننتظر قليلاً حتى تكتمل الخطوط والأيقونات)
    setTimeout(() => {
      const urls = [location.href.split('#')[0], ...performance.getEntriesByType('resource').map((e) => e.name),
        new URL('assets/voice/index.json', location.href).href, ...FEEDS.map((f) => new URL(`src/data/episodes/${f.id}.json`, location.href).href)];
      reg.active?.postMessage({ type: 'precache', urls });
      notify();
    }, 3000);
  }).catch((err) => { swStatus = 'failed'; notify(); console.warn('service worker:', err); });

  if (location.hostname !== 'localhost') return; // النبضة للخادم المحلي فقط
  // نبضة كل 4 دقائق والصفحة ظاهرة: الخادم المحلي يقفل نفسه بعد 30 دقيقة بلا استخدام
  const ping = () => { if (document.visibilityState === 'visible') fetch('__ping', { cache: 'no-store' }).catch(() => {}); };
  setInterval(ping, 4 * 60_000);
  document.addEventListener('visibilitychange', ping);
}
