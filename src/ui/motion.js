// حركة الموقع: كل حركة تبدأ من جافاسكربت تمر من هنا، والحركات الثابتة في assets/css/motion.css.
// القاعدة: نحرّك المكان والحجم والشفافية فقط (خفيفة على الجوال)، ومن طلب «تقليل الحركة» من جهازه ما يشوف شي منها.
import { h } from '../core/dom.js';
import { icon } from './icons.js';

const EASE = 'cubic-bezier(.22, 1, .36, 1)';
const SPRING = 'cubic-bezier(.34, 1.56, .64, 1)';
const WHEEL = 0.2074; // قطر العجل من عرض السيارة

export const calm = () => document.hidden || !Element.prototype.animate || matchMedia('(prefers-reduced-motion: reduce)').matches;
const onScreen = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; };

/** ينفّذ fn مرة واحدة أول ما يظهر العنصر على الشاشة */
function whenSeen(els, fn) {
  const io = new IntersectionObserver((list) => {
    list.filter((x) => x.isIntersecting).forEach((x, i) => { io.unobserve(x.target); fn(x.target, i); });
  });
  els.forEach((el) => io.observe(el));
}

/** حركته تقف إذا نزل عنه المستخدم، عشان البطارية */
export const restAway = (el) => new IntersectionObserver(([x]) => el.classList.toggle('away', !x.isIntersecting)).observe(el);

// ———— السيارة ————

/** سيارة مسار: عجلاتها تلف إذا مشت، وتطلع دخان خفيف وهي واقفة */
export const roadCar = () => h('span', { class: 't3-car', 'aria-hidden': 'true' },
  h('i', { class: 'whl a' }), h('i', { class: 'whl b' }), h('i', { class: 'puff' }), h('i', { class: 'puff b' }));

function spin(car, turns, opts) {
  for (const w of car.querySelectorAll('.whl')) w.animate([{ rotate: `${turns}turn` }, { rotate: '0turn' }], opts);
}

/** تبدأ من dx بكسل على يمين مكانها وتمشي إليه */
export function drive(car, dx, ms = 1500) {
  if (calm() || !dx) return;
  const opts = { duration: ms, easing: EASE };
  car.classList.add('driving');
  spin(car, dx / (car.clientWidth * WHEEL * Math.PI), opts);
  const run = car.animate([{ translate: `${dx}px 0` }, { translate: '0 0' }], opts);
  run.onfinish = run.oncancel = () => car.classList.remove('driving');
}

/** ضغطت السيارة: تنط */
export function hop(car) {
  if (calm()) return;
  car.animate([
    { translate: '0 0', rotate: '0deg', easing: 'cubic-bezier(.2, .7, .4, 1)' },
    { translate: '0 -18%', rotate: '6deg', easing: 'cubic-bezier(.6, 0, .8, .4)' },
    { translate: '0 0', rotate: '-2deg', easing: EASE },
    { translate: '0 0', rotate: '0deg' }], { duration: 640 });
}

/** خريطة المسار: السيارة تلف مع الطريق من المحطة اللي قبل إلى محطتك. points: إزاحات بالبكسل آخرها [0, 0] */
export function driveAlong(car, points) {
  if (calm()) return;
  whenSeen([car], () => {
    const last = points.length - 1;
    const dist = points.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0), 0);
    const opts = { duration: 1600, easing: 'cubic-bezier(.45, .05, .25, 1)', fill: 'backwards' };
    car.animate(points.map(([x, y], i) => ({ translate: `${x}px ${y}px`, offset: i / last })), opts);
    // وجهها لاتجاه مشيها، وإذا وصلت لفّت للي بعدها
    car.animate([{ scale: '-1 1' }, { scale: '1 1' }], { duration: 200, delay: 1450, easing: 'ease-in-out', fill: 'backwards' });
    spin(car, -dist / (car.clientWidth * WHEEL * Math.PI), opts);
  });
}

// ———— التقدّم والأرقام ————

const lastBar = new Map(); // آخر قيمة لكل شريط طريق، فالسيارة تكمل من مكانها مع كل سؤال

export function driveBar(bar, fill, value, key) {
  const from = lastBar.get(key) || 0;
  lastBar.set(key, value);
  if (value <= from || calm()) return;
  bar.classList.add('go');
  fill.animate([{ width: `${from * 100}%` }, { width: `${value * 100}%` }], { duration: 700, easing: EASE });
}

/** الرقم يعدّ من صفر إلى قيمته */
export function countUp(el, ms = 800) {
  const m = el.childElementCount ? null : el.textContent.match(/^(\D*)([\d,]+)(\D*)$/);
  const to = m ? Number(m[2].replaceAll(',', '')) : 0;
  if (to < 2 || calm()) return;
  const start = performance.now();
  const step = (t) => {
    if (!el.isConnected) return;
    const p = Math.min(1, Math.max(0, (t - start) / ms));
    const n = Math.round(to * (1 - (1 - p) ** 4));
    el.textContent = `${m[1]}${m[2].includes(',') ? n.toLocaleString('en') : n}${m[3]}`;
    if (p < 1) requestAnimationFrame(step);
  };
  el.textContent = `${m[1]}0${m[3]}`;
  requestAnimationFrame(step);
}

export function pop(el) {
  if (!calm()) el?.animate([{ scale: 1 }, { scale: 1.22 }, { scale: 1 }], { duration: 380, easing: SPRING });
}

// ———— ردة الفعل على الاختيار ————

let layer = null;
const fx = () => { if (!layer?.isConnected) layer = document.body.appendChild(h('div', { class: 'fx', 'aria-hidden': 'true' })); return layer; };

/** قصاصات ملوّنة تطلع من العنصر. big: لنجاح اختبار أو جلسة */
export function burst(el, { big = false } = {}) {
  if (!el || calm() || !onScreen(el)) return;
  const r = el.getBoundingClientRect();
  const y = big ? Math.max(r.top + 40, innerHeight * 0.25) : r.top + r.height / 2;
  const n = big ? 54 : 16;
  for (let i = 0; i < n; i++) {
    const bit = h('i');
    const side = i / (n - 1) - 0.5; // موزّعة على عرض العنصر
    const dx = side * (big ? Math.min(innerWidth, 720) * 0.9 : r.width * 0.5) + (Math.random() - 0.5) * 50;
    const up = (big ? 130 : 48) + Math.random() * (big ? 170 : 50);
    const turn = (Math.random() - 0.5) * 900;
    bit.style.left = `${r.left + r.width / 2 + side * r.width * (big ? 0.3 : 0.8)}px`;
    bit.style.top = `${y}px`;
    fx().append(bit);
    bit.animate([
      { translate: '0 0', rotate: '0deg', opacity: 1, easing: 'cubic-bezier(.15, .7, .4, 1)' },
      { translate: `${dx * 0.8}px ${-up}px`, rotate: `${turn * 0.5}deg`, opacity: 1, offset: 0.4, easing: 'cubic-bezier(.5, 0, .9, .6)' },
      { translate: `${dx}px ${big ? innerHeight * 0.5 : 70}px`, rotate: `${turn}deg`, opacity: 0 }],
    { duration: (big ? 1500 : 850) + Math.random() * 400, fill: 'forwards' }).onfinish = () => bit.remove();
  }
}

/** جوهرة النقاط تطير من الإجابة إلى عدّادها */
export function flyPoints(from, to) {
  if (to && !onScreen(to)) to = document.querySelector('.pill-points'); // عدّاد الجلسة فوق خارج الشاشة: يروح للي في رأس الصفحة
  if (!from || !to || calm() || !onScreen(from) || !onScreen(to)) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  const gem = h('span', { class: 'fx-gem', style: { left: `${a.left + a.width / 2 - 12}px`, top: `${a.top + a.height / 2 - 12}px` } }, icon('gem', 24));
  fx().append(gem);
  const x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
  gem.animate([
    { translate: '0 0', scale: 0.4, opacity: 0, easing: EASE },
    { translate: `${x * 0.1}px ${y * 0.1 - 24}px`, scale: 1.25, opacity: 1, offset: 0.32, easing: 'cubic-bezier(.6, 0, .4, 1)' },
    { translate: `${x}px ${y}px`, scale: 0.5, opacity: 1 }], { duration: 760 }).onfinish = () => { gem.remove(); pop(to); };
}

/** شاشة النتيجة: الأرقام تعدّ، والقصاصات إذا كانت النتيجة حلوة */
export function showResult(card, good) {
  card.querySelectorAll('.summary-stats strong, .ring-label strong').forEach((x) => countUp(x));
  if (good) requestAnimationFrame(() => burst(card, { big: true }));
}

// ———— دخول الصفحة والتنقّل ————

const TILES = '.top-step, .game-card, .story-card, .book-card, .gl-card, .voice-topic, .stop, .stat';

/** الصفحة الجديدة: أجزاؤها تطلع ورا بعض، واللي تحت يطلع لما توصل له */
export function enter(view) {
  const page = view.firstElementChild;
  if (!page || calm()) return;
  view.classList.remove('entering');
  void view.offsetWidth;
  view.classList.add('entering');
  setTimeout(() => view.classList.remove('entering'), 1200);

  const blocks = [...page.children].filter((x) => !x.matches('.today, .top-player') && !x.querySelector(TILES) && !x.matches(TILES));
  const els = [...blocks, ...page.querySelectorAll(TILES)].map((el) => [el, el.getBoundingClientRect()]).filter(([, r]) => r.height);
  const rise = (el, i) => el.animate([{ opacity: 0, translate: '0 20px', scale: el.offsetHeight > innerHeight ? 1 : 0.96 }, { opacity: 1, translate: '0 0', scale: 1 }],
    { duration: 460, delay: Math.min(i, 10) * 45, easing: EASE, fill: 'backwards' });
  const shown = els.filter(([, r]) => r.top < innerHeight).sort(([, a], [, b]) => a.top - b.top || b.left - a.left);
  shown.forEach(([el], i) => rise(el, i));
  whenSeen(els.filter(([, r]) => r.top >= innerHeight).map(([el]) => el), rise);
  page.querySelectorAll('.stat-value, .top-count strong').forEach((x) => countUp(x));
}

let picked = null; // المجسم أو الرقم اللي ضغطه، يطير إلى عنوان الصفحة الجديدة
let turn = 0;

/** يبدّل الصفحة. إذا ضغط مجسم قسم أو رقم خطوة، نفسه ينتقل لمكانه في الصفحة الجديدة */
export function morph(view, swap) {
  const id = ++turn;
  const from = picked;
  picked = null;
  if (!from?.isConnected || !document.startViewTransition || calm() || !onScreen(from)) { swap(); return; }
  let to = null;
  from.style.viewTransitionName = 'pick';
  const t = document.startViewTransition(() => {
    from.style.viewTransitionName = '';
    if (id !== turn) return; // راح لصفحة ثانية قبل ما تبدأ هذي
    swap();
    to = view.querySelector(from.matches('.art') ? '.page-art .art' : '.unit-head .exit');
    if (to) to.style.viewTransitionName = 'pick';
  });
  t.ready.catch(() => {});
  t.finished.catch(() => {}).then(() => { if (to) to.style.viewTransitionName = ''; });
}

export function initMotion() {
  const RIGHT = '.correct, .done';
  let choice = null;
  addEventListener('click', (e) => {
    picked = e.target.closest?.('a[href^="#/"]')?.querySelector('.art, .exit') || null;
    choice = e.target.closest?.('.option, .tile');
    if (choice?.matches(RIGHT)) choice = null; // محلولة من قبل
  }, true);
  // أي سؤال في الموقع: إذا طلع اختياره صح، تطلع القصاصات من زره
  addEventListener('click', () => { if (choice?.matches(RIGHT)) burst(choice); });
}
