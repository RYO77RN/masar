// مقدمة التشغيل: السيارة تمشي على الطريق ليلاً، واللوحات تنور قدامها من A1 إلى C1. فيديو قصير بلا صوت.
// سكربت عادي قبل الواجهة حتى لا تومض الصفحة قبلها. التطبيق يتجهّز خلفها، وأي ضغطة تتخطاها.
// لا تظهر إذا أُطفئت من الإعدادات، أو ظهرت في نفس الجلسة، أو الجهاز يطلب حركة أقل أو توفير البيانات، أو تأخر تحميلها.
(function () {
  var WAIT = 2500; // أقصى انتظار للفيديو، وبعدها يفتح التطبيق بدونها
  var HOLD = 8000; // أقصى وقوف على آخر لقطة إذا كان التطبيق ما زال يتجهّز
  var intro = { done: Promise.resolve(), ready: function () {} }; // done: انتهت، ready: يناديها main.js لما تجهز الواجهة
  window.masarIntro = intro;

  var look = {};
  var seen = false;
  try {
    look = JSON.parse(localStorage.getItem('masar.look')) || {};
    seen = sessionStorage.getItem('masar.intro') === '1';
    sessionStorage.setItem('masar.intro', '1');
  } catch (e) { /* وضع خاص */ }
  if (look.intro === false || seen || location.protocol === 'file:') return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData)) return;

  var root = document.documentElement;
  var box = document.createElement('div');
  var video = document.createElement('video');
  var skip = document.createElement('button');
  var tall = innerWidth / innerHeight < 0.8;
  box.className = tall ? 'intro tall' : 'intro';
  video.muted = true;
  video.playsInline = true;
  video.disablePictureInPicture = true;
  video.tabIndex = -1;
  video.setAttribute('aria-hidden', 'true');
  skip.type = 'button';
  skip.className = 'intro-skip';
  skip.textContent = 'تخطي';
  box.appendChild(video);
  box.appendChild(skip);
  document.body.appendChild(box);
  root.classList.add('has-intro');

  var finish;
  var closed = false;
  var ended = false;
  var appReady = false;
  var timer = 0;
  var url = '';
  var request = new AbortController();
  intro.done = new Promise(function (ok) { finish = ok; });
  intro.ready = function () { appReady = true; if (ended) close(); };

  function limit(ms) { clearTimeout(timer); timer = setTimeout(close, ms); }

  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    request.abort();
    removeEventListener('keydown', onKey, true);
    root.classList.remove('has-intro');
    box.classList.add('out');
    setTimeout(function () { video.pause(); box.remove(); if (url) URL.revokeObjectURL(url); }, 500);
    finish();
  }

  function onKey(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || /^(F\d+|Shift|Control|Alt|Meta|CapsLock|NumLock|Audio.*)$/.test(e.key)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    close();
  }

  /** نافذة تطبيق ويندوز مخفية حتى يكتمل تحميل الصفحة، فننتظر ظهورها حتى لا يفوت أول الفيديو */
  function whenVisible(go) {
    if (!window.masarDesktop) { go(); return; }
    var once = function () { if (go) { var f = go; go = null; f(); } };
    addEventListener('focus', once, { once: true });
    if (document.readyState === 'complete') setTimeout(once, 400);
    else addEventListener('load', function () { setTimeout(once, 400); }, { once: true });
  }

  limit(12000); // حارس أخير، ويضيق أول ما تظهر النافذة
  addEventListener('keydown', onKey, true);
  box.addEventListener('click', close);
  video.addEventListener('loadeddata', function () { box.classList.add('on'); }, { once: true });
  video.addEventListener('ended', function () {
    ended = true;
    if (appReady) close(); else limit(HOLD);
  });

  // الملف كامل في الذاكرة قبل التشغيل: لا يتقطع، ويشتغل من نسخة العمل بدون إنترنت
  var loaded = fetch('assets/intro/' + (tall ? 'night-tall' : 'night') + '.mp4', { signal: request.signal })
    .then(function (res) { if (!res.ok) throw new Error('intro ' + res.status); return res.blob(); })
    .then(function (data) { if (closed) return; url = URL.createObjectURL(new Blob([data], { type: 'video/mp4' })); video.src = url; });
  loaded.catch(close);
  whenVisible(function () {
    if (closed) return;
    limit(WAIT);
    loaded.then(function () { if (!closed) return video.play().then(function () { limit(video.duration * 1000 + 1500); }); }).catch(close);
  });
}());
