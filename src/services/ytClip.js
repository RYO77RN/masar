// مشغّل لقطات يوتيوب: يفتح الفيديو في مشغّل يوتيوب نفسه عند ثانية، ويوقف عند ثانية.
// لا نحمّل ولا نحفظ شيئاً من الفيديو، والمشغّل يظهر كاملاً وقت التشغيل (شروط يوتيوب). ولا يُفتح أي اتصال قبل أول ضغطة تشغيل.
// القفل: باقي الفيديو ممكن فيه موسيقى أو مشاهد ما تناسب، فاللقطة ما تطلع عن ثوانيها:
//   بدون شريط وقت ولا كيبورد ولا ملء شاشة، ويختفي المشغّل إذا وقفت، وأي تشغيل برا اللقطة (مثل زر الوسائط في الكيبورد) يقفله.
//   بخيارات يوتيوب الموثّقة فقط: ممنوع نغطي المشغّل أو نعطّل روابطه.
// نكلّم المشغّل برسائل مباشرة (نفس رسائل iframe_api) حتى لا ندخل سكربتاً خارجياً في الصفحة.
import { h } from '../core/dom.js';

const HOST = 'https://www.youtube-nocookie.com';
const WAIT = 12000; // ما بدأت اللقطة خلالها؟ نقول إنها تأخرت، والتحميل يكمل
const GONE = [100, 101, 150]; // محذوفة أو ممنوع عرضها هنا

/** الصفحة معزولة (COEP)، فالإطار الخارجي يحتاج credentialless. فايرفوكس لا يدعمها فيُمنع الإطار */
export const clipsSupported = () => !globalThis.crossOriginIsolated || 'credentialless' in HTMLIFrameElement.prototype;

/**
 * onState: 'load' | 'play' | 'stop' | 'done' | 'slow' (تأخرت وما زالت تحمّل) | 'error' | 'gone' (ما عادت متوفرة)
 * play({ v, a, b }, { rate, cc }) من داخل ضغطة المستخدم
 */
export function clipPlayer(onState = () => {}) {
  const el = h('div', { class: 'yt-box', hidden: true }); // مخفي ما دام ما فيه لقطة شغالة
  let frame = null;
  let ready = false;  // المشغّل رد علينا
  let shown = '';     // اللقطة المفتوحة في الإطار
  let now = null;     // { v, a, b, rate, cc }
  let playing = false;
  let state = -1;     // آخر حالة ووقت من المشغّل
  let time = 0;
  let asked = 0;      // متى طلبنا البداية، ومتى طلبنا الوقوف
  let waiting = 0;
  let ending = 0;
  let hello = 0;

  const send = (msg) => frame?.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...msg }), HOST);
  const command = (func, ...args) => send({ event: 'command', func, args });
  const clear = () => { clearTimeout(waiting); clearTimeout(ending); now = null; playing = false; };
  const drop = () => { clearInterval(hello); frame?.remove(); frame = null; ready = false; shown = ''; state = -1; time = 0; };
  const fail = (result = 'error') => { clear(); drop(); el.hidden = true; onState(result); };

  function halt(result) {
    if (!now) return;
    clear();
    command('pauseVideo');
    asked = Date.now();
    el.hidden = true;
    onState(result);
  }

  // بدون هالطلب يعرض يوتيوب الكتابة من نفسه، فيقرا المتعلم بدل ما يسمع
  const caption = () => {
    if (now.cc) command('loadModule', 'captions');
    command('setOption', 'captions', 'track', now.cc ? { languageCode: 'en' } : {});
  };

  function begin() {
    time = -1; // وقت التشغيلة السابقة
    asked = Date.now();
    command('setPlaybackRate', now.rate);
    const id = `${now.v}@${now.a}`;
    if (shown === id) {
      command('seekTo', now.a, true);
      command('playVideo');
    } else {
      shown = id; // لقطة ثانية من نفس الفيديو تنفتح من جديد: يوتيوب ما ينسى نهاية السابقة مع seekTo
      command('loadVideoById', { videoId: now.v, startSeconds: now.a, endSeconds: now.b + 0.3 });
    }
  }

  function onMessage(e) {
    if (!frame || e.source !== frame.contentWindow || e.origin !== HOST) return;
    let d;
    try { d = JSON.parse(e.data); } catch { return; }
    if (!ready) {
      ready = true;
      clearInterval(hello);
      if (now) begin();
    }
    if (d.event === 'onError') { fail(GONE.includes(d.info) ? 'gone' : 'error'); return; }
    if (d.event === 'onStateChange') state = d.info;
    if (d.info?.playerState !== undefined) state = d.info.playerState;
    if (d.info?.currentTime !== undefined) time = d.info.currentTime;
    const late = Date.now() - asked > 1000; // قبلها ممكن تكون رسالة قديمة
    if (!now) { if (state === 1 && late) drop(); return; }
    const inside = time >= now.a - 1 && time < now.b;
    if (!playing) {
      if (state === 1 && time >= 0 && !inside && late) { asked = Date.now(); command('seekTo', now.a, true); }
      if (state !== 1 || !inside) return;
      playing = true;
      clearTimeout(waiting);
      command('setPlaybackRate', now.rate);
      caption();
      onState('play');
    }
    clearTimeout(ending);
    // الوقت أولاً مهما كانت الحالة: القفزة تكون «تحميل» قبل ما تشتغل
    if (time < now.a - 1) halt('stop');
    else if (time >= now.b || state === 0) halt('done');
    else if (state === 2) halt('stop'); // أوقفه المستخدم من المشغّل نفسه
    else if (state === 1) ending = setTimeout(halt, ((now.b - time) / now.rate) * 1000, 'done');
  }

  function open() {
    drop();
    const q = new URLSearchParams({ enablejsapi: 1, origin: location.origin, playsinline: 1, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, rel: 0, hl: 'ar', start: Math.floor(now.a), end: Math.ceil(now.b) });
    frame = h('iframe', { title: 'مشغّل يوتيوب', allow: "autoplay; encrypted-media; fullscreen 'none'; picture-in-picture 'none'", referrerpolicy: 'strict-origin-when-cross-origin', credentialless: '' });
    frame.addEventListener('load', () => {
      const listen = () => send({ event: 'listening' });
      clearInterval(hello);
      hello = setInterval(listen, 200);
      listen();
    });
    frame.src = `${HOST}/embed/${now.v}?${q}`;
    el.replaceChildren(frame);
  }

  const onHide = () => { if (document.hidden) halt('stop'); };
  addEventListener('message', onMessage);
  document.addEventListener('visibilitychange', onHide);

  return {
    el,
    get active() { return Boolean(now); },
    play(clip, { rate = 1, cc = false } = {}) {
      clear();
      if (!clipsSupported() || navigator.onLine === false) { fail(); return; }
      now = { v: clip.v, a: clip.a, b: clip.b, rate, cc };
      el.hidden = false;
      onState('load');
      waiting = setTimeout(() => {
        onState('slow');
        if (ready) { shown = ''; begin(); } else open(); // غالباً انقطع النت وقت الفتح: محاولة ثانية وحدة
      }, WAIT);
      if (ready) { begin(); return; }
      open();
    },
    stop: () => halt('stop'),
    destroy() {
      clear();
      drop();
      removeEventListener('message', onMessage);
      document.removeEventListener('visibilitychange', onHide);
    },
  };
}
