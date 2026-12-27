// نقطة البداية: تحميل البيانات المحفوظة ← المعجم ← فحص الستريك والتقارير ← الواجهة والتنقل.
import { initStore, getState, update, getLogs } from './core/store.js';
import { lexicon } from './data/lexicon.js';
import { addRoute, startRouter, navigate } from './core/router.js';
import { mount, h } from './core/dom.js';
import { today } from './core/date.js';
import { FEATURES } from './features/registry.js';
import { createShell, setActive, setChrome, getViewEl } from './ui/layout.js';
import { toast } from './ui/components.js';
import { dailyCheck } from './engine/economy.js';
import { runTriggers } from './engine/reports.js';
import { deliver } from './services/notify.js';
import { initPWA } from './services/pwa.js';
import { initVoiceNotice } from './ui/voiceNotice.js';
import { initLook } from './services/look.js';
import { initTap } from './services/tap.js';
import { initMotion, enter, morph } from './ui/motion.js';
import { checkUpdate } from './services/updates.js';
import { openReport } from './ui/report.js';

let cleanups = [];
const runCleanups = () => { cleanups.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } }); cleanups = []; };

const intro = globalThis.masarIntro || { done: Promise.resolve(), ready() {} }; // مقدمة التشغيل (src/intro.js)

/** فحوصات دورية: الستريك + محفزات التقارير. التنبيهات تنتظر shown حتى لا تظهر تحت المقدمة */
export function housekeeping(shown = Promise.resolve()) {
  const events = update((s) => { s.meta.lastOpen = Date.now(); return dailyCheck(s, today()); });
  const reports = update((s) => runTriggers(s, getLogs()));
  reports.forEach(deliver);
  shown.then(() => {
    events.forEach((e) => toast(e.text, e.kind === 'lost' ? 'warn' : 'info', 6000));
    reports.forEach((r) => toast(`تقرير جديد: ${r.title}`, 'info', 5000));
  });
}

function onRoute(feature, params, path) {
  const s = getState();
  if (!s.profile.onboarded && feature?.id !== 'onboarding') { navigate('/welcome', { replace: true }); return; }
  if (!feature) { navigate('/', { replace: true }); return; }

  const ctx = {
    params,
    query: params.query || {},
    onCleanup: (fn) => cleanups.push(fn),
    refresh: () => render(),
  };
  const render = () => {
    runCleanups();
    try {
      mount(getViewEl(), feature.render(ctx));
    } catch (err) {
      console.error(err);
      mount(getViewEl(), h('div', { class: 'card error' }, h('h3', null, 'حدث خطأ في هذه الصفحة'), h('pre', { dir: 'ltr' }, String(err?.stack || err)),
        h('button', { class: 'btn btn-ghost', type: 'button', onClick: () => openReport(err) }, 'بلّغ عن مشكلة')));
    }
  };
  setChrome(feature.chrome !== false, feature.session);
  setActive(path);
  document.title = `${feature.title} | مسار`;
  morph(getViewEl(), () => { render(); scrollTo(0, 0); enter(getViewEl()); });
}

async function boot() {
  initPWA();
  initVoiceNotice();
  await initStore();
  initLook();
  initTap();
  initMotion();
  lexicon.init(getState().custom.words);
  for (const f of FEATURES) addRoute(f.path, f);
  mount(document.getElementById('app'), createShell(FEATURES));
  startRouter(onRoute);
  intro.ready();
  if (getState().profile.onboarded) housekeeping(intro.done);
  intro.done.then(() => checkUpdate());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && getState().profile.onboarded) { housekeeping(); checkUpdate(); }
  });
}

boot().catch((err) => {
  console.error(err);
  intro.ready();
  document.getElementById('app').innerHTML =
    '<div class="boot"><div class="boot-logo">مسار</div><p class="boot-msg">تعذّر تشغيل الموقع. افتح أدوات المطور (F12) لمعرفة السبب.</p></div>';
});
