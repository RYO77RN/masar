// رحلة اليوم: مركبة تمشي على الطريق بقدر ما أنجزت من هدف اليوم، من البيت (يمين) إلى الوجهة (يسار).
// الرسم واحد (بيت ونخلة، وبرج ساعة وكشك هاتف)، وكل شكل يلوّنه في skins.css (data-art): كرتون ملوّن، أو قلم أزرق، أو طباشير.
// «ليل البر» و«لعبة قديمة» لهما رسمهما الخاص.
import { h } from '../core/dom.js';
import { currentSkin } from '../services/look.js';
import { roadCar, drive, hop, calm, restAway } from './motion.js';

const svg = (cls, box, body, extra = '') => `<svg class="${cls}" viewBox="0 0 ${box}" ${extra} aria-hidden="true" focusable="false">${body}</svg>`;
const slice = 'preserveAspectRatio="xMidYMax slice"';

// ———— الرسم المشترك (كرتون، دفتر، سبورة) ————

const teeth = (x, y, n, w, t) => `M${x} ${y}${Array.from({ length: n }, () => `l${w / 2} ${-t}l${w / 2} ${t}`).join('')}`;
const leaf = (dx, dy, bend) => `<path class="c-leaf" d="M62 88Q${62 + dx * 0.45} ${88 + dy - bend} ${62 + dx} ${88 + dy}Q${62 + dx * 0.5} ${88 + dy - bend * 0.35} 62 88z"/>`;

const HOME = `
  <path class="c-trunk" d="M50 180C55 150 49 118 57 90h10C62 120 70 150 68 180z"/>
  <path class="c-thin" d="M54 160l12-4M53 142l11-4M53 124l11-4M55 106l10-3"/>
  ${leaf(-52, 26, 34)}${leaf(52, 26, 34)}${leaf(-44, -4, 24)}${leaf(46, -6, 24)}${leaf(-24, -26, 14)}${leaf(26, -26, 14)}
  <circle class="c-date" cx="54" cy="97" r="6"/><circle class="c-date" cx="70" cy="98" r="6"/>
  <path class="c-wall" d="${teeth(104, 86, 7, 20, 13)}V180H104z"/>
  <path class="c-thin" d="M104 98h140"/>
  <path class="c-dark" d="M122 122l8-14 8 14zM150 122l8-14 8 14zM182 122l8-14 8 14zM210 122l8-14 8 14z"/>
  <path class="c-door" d="M156 180v-34q0-10 18-10t18 10v34z"/><path class="c-thin" d="M174 137v43M163 156h22"/>
  <path class="c-glass" d="M208 142h20v20h-20zM120 142h20v20h-20z"/>`;

const CITY = `
  <path class="c-red" d="M154 180v-66q0-6 4-7 19-10 38 0 4 1 4 7v66z"/>
  <path class="c-face" d="M160 116h34v8h-34z"/>
  <path class="c-glass" d="M161 131h32v42h-32z"/><path class="c-thin" d="M172 131v42M182 131v42M161 141h32M161 152h32M161 162h32"/>
  <path class="c-roof" d="M82 20l5-18 5 18zM62 42l12-24h26l12 24z"/>
  <path class="c-stone" d="M66 82h42v98H66z"/><path class="c-thin" d="M76 92v88M87 92v88M98 92v88"/>
  <path class="c-stone" d="M58 40h58v44H58z"/><path class="c-stone" d="M54 36h66v8H54zM56 80h62v7H56z"/>
  <circle class="c-face" cx="87" cy="62" r="15"/><path class="c-hand" d="M87 53v9l7 4"/>`;

const TOON_BACK = `
  <circle class="c-sun" cx="762" cy="50" r="26"/><path class="c-moon" d="M774 26a26 26 0 1 0 12 40 22 22 0 0 1-12-40z"/>
  <g class="c-cloud"><path d="M428 66a14 14 0 0 1 3-28 22 22 0 0 1 42-4 16 16 0 0 1 9 32z"/><path d="M884 78a12 12 0 0 1 3-24 18 18 0 0 1 34-4 14 14 0 0 1 8 28z"/><path d="M196 62a12 12 0 0 1 3-24 18 18 0 0 1 34-4 14 14 0 0 1 8 28z"/></g>
  <path class="c-far" d="M-10 170V138Q90 82 210 126T430 116T660 132T880 108T1210 134V170z"/>
  <path class="c-near" d="M-10 170V152Q160 118 330 148T640 146T940 142T1210 150V170z"/>
  <g class="c-tree"><path class="c-trunk" d="M536 168v-20h8v20zM772 168v-16h8v16z"/><circle cx="540" cy="136" r="17"/><circle cx="776" cy="142" r="14"/></g>`;

const DOODLE_BACK = `
  <path class="c-line" transform="translate(156 -8)" d="M588 44a17 17 0 1 0 .1 0zM588 34v-9M588 88v9M562 61h-9M614 61h9M569 42l-7-7M607 80l7 7M607 42l7-7M569 80l-7 7"/>
  <path class="c-line" d="M420 70c-14 0-14-19 0-19 3-14 25-14 28 0 15-2 17 19 2 19zM872 76c-12 0-12-16 0-16 3-12 21-12 24 0 13-2 14 16 2 16z"/>
  <path class="c-line" d="M486 92l9-6 8 7M522 80l8-6 8 7M470 74l7-5 7 6"/>
  <path class="c-line" d="M-10 158Q160 126 330 152T640 148T940 146T1210 154"/>`;

const CAR = `
  <path class="c-book1" d="M60 6h40v9H60z"/><path class="c-book2" d="M56 15h42v9H56z"/><path class="c-thin" d="M66 6v9M62 15v9"/>
  <path class="c-body" d="M6 62V50q0-10 12-12l14-3q9-11 24-11h34q17 0 23 14l5 3q6 2 6 10v11q0 4-4 4H10q-4 0-4-4z"/>
  <path class="c-glass" d="M40 37q7-6 17-6h5v13H36zM69 31h19q11 0 16 13H69z"/>
  <path class="c-thin" d="M65 46v18M74 51h7"/><circle class="c-lamp" cx="14" cy="50" r="5"/>
  <circle class="c-tire" cx="33" cy="66" r="11"/><circle class="c-hub" cx="33" cy="66" r="4.500"/><circle class="c-tire" cx="96" cy="66" r="11"/><circle class="c-hub" cx="96" cy="66" r="4.500"/>`;

const PLANE = `<path class="c-paper" d="M4 40L112 6 74 66 52 48z"/><path class="c-fold" d="M112 6L52 48v22l14-15z"/><path class="c-thin" d="M4 40l48 8L112 6"/>`;

const BUS = `
  <path class="c-bus" d="M6 62V44q0-6 6-7l14-2 4-19q1-4 6-4h84q6 0 6 6v44q0 4-4 4H10q-4 0-4-4z"/>
  <path class="c-glass" d="M36 20h12v15H33zM55 20h14v13H55zM76 20h14v13H76zM97 20h14v13H97z"/>
  <path class="c-thin" d="M30 44h96M50 40v24"/><circle class="c-lamp" cx="13" cy="49" r="4"/>
  <circle class="c-tire" cx="32" cy="66" r="10"/><circle class="c-hub" cx="32" cy="66" r="4"/><circle class="c-tire" cx="100" cy="66" r="10"/><circle class="c-hub" cx="100" cy="66" r="4"/>`;

/** خشونة خط القلم أو الطباشير: إزاحة بسيطة ثابتة، لا تتحرك */
const rough = (id, freq, scale) => `<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="${scale}"/></filter>`;

// ———— ليل البر ————

const STARS = [[60, 30], [120, 72], [188, 22], [246, 58], [318, 34], [372, 78], [430, 24], [486, 60], [540, 30], [596, 74], [742, 26], [806, 66], [858, 34], [918, 78], [972, 22], [1034, 56], [1096, 30], [1150, 70], [150, 44], [402, 50], [566, 52], [780, 44], [890, 56], [1010, 40]];
const DESERT_BACK = `
  ${STARS.map(([x, y], i) => `<circle class="d-star" cx="${x}" cy="${y}" r="${i % 5 ? 1.1 : 1.9}"/>`).join('')}
  <path class="d-moon" transform="translate(112 4)" d="M676 24a24 24 0 1 0 14 38 20 20 0 0 1-14-38z"/>
  <path class="d-far" d="M-10 170V126C90 92 150 88 250 118C330 140 400 92 510 96C620 100 660 138 760 124C870 108 920 84 1030 104C1120 120 1160 112 1210 104V170z"/>
  <path class="d-farlit" d="M250 118C330 140 400 92 510 96C450 104 420 132 380 170H200C236 154 262 138 250 118zM760 124C870 108 920 84 1030 104C960 110 920 140 880 170H700C742 156 772 142 760 124z"/>
  <path class="d-near" d="M-10 170V146C120 116 220 138 330 150C470 164 560 122 680 134C800 146 900 162 1010 140C1100 124 1160 132 1210 140V170z"/>
  <path class="d-nearlit" d="M680 134C800 146 900 162 1010 140C940 152 900 160 860 170H640C680 160 700 148 680 134z"/>`;
const CAMP = `
  <path class="d-shape" d="M208 180C212 152 206 128 214 102h7C217 128 224 152 221 180z"/>
  ${[[-44, 22, 28], [42, 24, 28], [-36, -6, 20], [38, -6, 20], [-18, -24, 10], [20, -24, 10]].map(([x, y, b]) => `<path class="d-shape" d="M217 102Q${217 + x * 0.45} ${102 + y - b} ${217 + x} ${102 + y}Q${217 + x * 0.5} ${102 + y - b * 0.3} 217 102z"/>`).join('')}
  <path class="d-tent" d="M12 180L36 128Q66 134 96 116Q126 134 156 128L184 180z"/>
  <path class="d-glow" d="M74 180L90 136 96 122 102 136 120 180z"/><path class="d-shape" d="M94 108h4v14h-4zM6 178l28-48 2 2-24 48zM190 178l-34-50 3-1 36 51z"/>
  <path class="d-fire" d="M150 180q-6-10 2-18 0 6 4 8 0-8 6-12 8 12 2 22z"/>`;
const SKYLINE = `
  <path class="d-shape" d="M0 180V132h22V108h26v72zM132 180V96h30v84zM170 180V122h22v-10h20v68zM216 180v-40h30v40zM62 180V70h34v110zM58 72V44h42v28zM64 44l10-20h10l10 20zM76 24l3-16 3 16z"/>
  <circle class="d-lit" cx="79" cy="58" r="10"/>
  <path class="d-lit" d="M28 116h5v6h-5zM38 116h5v6h-5zM28 130h5v6h-5zM8 142h5v6H8zM38 146h5v6h-5zM8 158h5v6H8zM138 104h5v6h-5zM150 104h5v6h-5zM138 120h5v6h-5zM150 136h5v6h-5zM138 150h5v6h-5zM176 130h5v6h-5zM198 122h5v6h-5zM198 138h5v6h-5zM182 152h5v6h-5zM224 150h5v6h-5zM234 160h5v6h-5zM70 86h4v8h-4zM84 104h4v8h-4zM70 126h4v8h-4z"/>`;
const JEEP = `
  <defs><linearGradient id="beam"><stop offset="0" stop-color="#ffe3a0" stop-opacity="0"/><stop offset="1" stop-color="#ffe3a0" stop-opacity=".5"/></linearGradient></defs>
  <path fill="url(#beam)" d="M44 46L-130 22V74L44 54z"/>
  <path class="d-car" d="M42 62V44l26-4 10-20h52q4 0 4 4v38z"/><path class="d-pane" d="M74 38l7-13h15v13zM101 25h12v13h-12zM118 25h11v13h-11z"/>
  <path class="d-car" d="M84 14h40v5H84zM134 32h6v18h-6z"/><circle class="d-lamp" cx="45" cy="50" r="4"/>
  <circle class="d-tire" cx="62" cy="64" r="10"/><circle class="d-hub" cx="62" cy="64" r="4"/><circle class="d-tire" cx="116" cy="64" r="10"/><circle class="d-hub" cx="116" cy="64" r="4"/>`;

// ———— لعبة قديمة: رسمات من شبكة بكسلات. 1 أفتح درجة … 4 أغمقها، والنقطة فراغ ————

/** يحوّل الشبكة إلى مسار SVG لكل درجة، ويدمج البكسلات المتجاورة */
function sprite(cls, rows) {
  const w = Math.max(...rows.map((r) => r.length));
  const paths = {};
  rows.forEach((row, y) => { for (const m of row.matchAll(/([1-4])\1*/g)) (paths[m[1]] ??= []).push(`M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`); });
  return svg(cls, `${w} ${rows.length}`, Object.entries(paths).map(([k, d]) => `<path class="p${k}" d="${d.join('')}"/>`).join(''), `shape-rendering="crispEdges" style="--pw:${w};--ph:${rows.length}"`);
}
const PX_CAR = [
  '.........4444444444.......',
  '........433333433334......',
  '.......41111431111134.....',
  '......411111431111134.....',
  '..444441111143111111344444',
  '.4333333333343333333333334',
  '41333333333343343333333334',
  '41333333333343333333333324',
  '43333444433343333444433334',
  '42224444442222224444442224',
  '.44441221444444441221444..',
  '....44224........44224....',
  '.....444..........444.....'];
const PX_HOME = [
  '.....33...33................................',
  '...33333.33333..............................',
  '..333333333333333...........................',
  '.333..33333..3333...........................',
  '.33..3333333...33...........................',
  '.3..333.4.333...3...........................',
  '....33..4..33.......4...4...4...4...4...4...',
  '....3...4...3......444.444.444.444.444.444..',
  '........44........44444444444444444444444444',
  '........44........42222222222222222222222224',
  '.........4........44444444444444444444444444',
  '........44........41111111111111111111111114',
  '........4.........41111411111411111411111114',
  '........44........41114441114441114441111114',
  '.........4........41111111111111111111111114',
  '........44........41111111111111111111111114',
  '........4.........41444411114444411114444114',
  '........44........41433411144333441114334114',
  '.........4........41444411143333341114444114',
  '........44........41111111143343341111111114',
  '........44........42222222243333342222222224',
  '.......4444.......42222222243333342222222224'];
const PX_CITY = [
  '........4...................',
  '........4...................',
  '.......444..................',
  '.......434..................',
  '......43334.................',
  '......43334.................',
  '.....4333334................',
  '....444444444...............',
  '....411111114...............',
  '....414444414...............',
  '....441141144...............',
  '....441141144...............',
  '....441144144...............',
  '....441111144...............',
  '....414444414...............',
  '....444444444...............',
  '.....4222224....4444444444..',
  '.....4242424...433333333334.',
  '.....4242424...431111111134.',
  '.....4242424...433333333334.',
  '.....4242424...431141141134.',
  '.....4242424...431141141134.',
  '.....4242424...434444444434.',
  '.....4242424...431141141134.',
  '.....4242424...431141141134.',
  '.....4242424...434444444434.',
  '.....4242424...431141141134.',
  '.....4242424...431141141134.',
  '.....4222224...433333333334.',
  '....444444444..433333333334.'];
const PX_COIN = ['..4444..', '.411114.', '41144114', '41144114', '41144114', '41144114', '.411114.', '..4444..'];
const PX_CLOUD = ['......4444..........', '....441111444.......', '..4411111111144.....', '.41111111111111444..', '4111111111111111114.', '44444444444444444444'];

function pixelBack() {
  const steps = [2, 4, 7, 9, 12, 14, 12, 15, 12, 9, 8, 5, 3, 2, 4, 6, 10, 12, 9, 6, 4, 3, 6, 8, 11, 8, 6, 3, 2, 1];
  const hill = (k, top, off) => steps.map((_, i) => `M${i * 10} ${43 - Math.round(steps[(i + off) % steps.length] * k) - top}h10V43h-10z`).join('');
  return svg('trip-back', '300 43', `<path class="p2" d="${hill(1, 6, 0)}"/><path class="p3" d="${hill(0.5, 2, 11)}"/>`, `${slice} shape-rendering="crispEdges"`);
}

// ———— التجميع ————

let uid = 0;
/** يرجع [الخلفية، البيت، الوجهة، المركبة] */
function lineArt(back, vehicle, box, filter) {
  const id = `rough-${++uid}`;
  const wrap = (body) => (filter ? `<defs>${rough(id, ...filter)}</defs><g filter="url(#${id})">${body}</g>` : body);
  return [svg('trip-back', '1200 170', wrap(back), slice), svg('trip-home', '260 180', wrap(HOME)), svg('trip-city', '220 180', wrap(CITY)), svg('trip-car', box, wrap(vehicle))];
}

const ART = {
  toon: () => lineArt(TOON_BACK, CAR, '128 80'),
  notebook: () => lineArt(DOODLE_BACK, PLANE, '116 74', [0.02, 2.4]),
  board: () => lineArt(DOODLE_BACK, BUS, '132 80', [0.05, 3.2]),
  desert: () => [svg('trip-back', '1200 170', DESERT_BACK, slice), svg('trip-home', '250 180', CAMP), svg('trip-city', '250 180', SKYLINE), svg('trip-car', '146 76', JEEP)],
  pixel: () => [pixelBack(), sprite('trip-cloud a', PX_CLOUD), sprite('trip-cloud b', PX_CLOUD), sprite('trip-home', PX_HOME), sprite('trip-city', PX_CITY), sprite('trip-car', PX_CAR)],
};

let first = true; // أول ظهور بعد فتح الموقع: السيارة تدخل من طرف الشاشة

/** «لوحة الطريق»: مشهد مجسّم من القلعة إلى لندن، والعنوان والزر على السماء. الليل والنهار من world.css */
export function roadScene({ done, goal, head = null, demo = false }) {
  const p = Math.max(0, Math.min(1, done / goal || 0));
  const car = roadCar();
  const lane = (cls, body) => h('span', { class: `t3-lane ${cls}` }, h('span', { class: body }));
  // الغيوم والطيارة والطيور في ممرات بعرض المشهد، وكلها خلف البر فتمر ورا البرج
  const sky = h('div', { class: 't3-sky', 'aria-hidden': 'true' }, lane('c1', 't3-cloud'), lane('c2', 't3-cloud'), lane('c3', 't3-cloud'), lane('fly', 't3-plane'),
    h('span', { class: 't3-lane birds' }, h('span', { class: 't3-birds' }, h('i'), h('i'), h('i'))), h('span', { class: 't3-balloon' }), h('span', { class: 't3-shoot' }));
  const el = h('section', { class: 'trip-3d', style: { '--p': p } },
    sky, h('div', { class: 't3-land' }),
    h('div', demo ? { class: 't3-route' } : { class: 't3-route', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': goal, 'aria-valuenow': Math.min(done, goal), 'aria-label': 'رحلة اليوم: تقدّمك في هدف اليوم' }, car),
    head ? h('div', { class: 't3-head' }, head) : null,
    demo ? null : h('div', { class: 't3-cap' }, h('span', null, p >= 1 ? 'وصلت، اكتمل هدف اليوم' : 'هدف اليوم'), h('bdi', { class: 'en', dir: 'ltr' }, `${Math.min(done, goal)} / ${goal}`)));
  car.addEventListener('click', () => hop(car));
  if (matchMedia('(hover: hover)').matches) el.addEventListener('pointermove', (e) => { // السماء تتبع الماوس شوي، فيصير للمشهد عمق
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(2));
    el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(2));
  }, { passive: true });
  if (demo) return el;
  restAway(el);
  const from = first ? Math.min(shown, p) - 0.4 : shown;
  shown = p;
  first = false;
  if (p > from) requestAnimationFrame(() => {
    if (car.isConnected) drive(car, (p - from) * (car.parentElement.clientWidth - car.clientWidth), 1900);
  });
  return el;
}

let shown = 0; // آخر موضع ظهرت فيه المركبة: ترجع للرئيسية فتشوفها تكمل من مكانها

/** done من goal. يرجع null في «لوحة الطريق»: لها roadScene. demo: داخل بطاقة المعاينة */
export function tripScene({ skin = currentSkin().id, done, goal, demo = false }) {
  if (!ART[skin]) return null;
  const p = Math.max(0, Math.min(1, done / goal || 0));
  const full = p >= 1;
  const el = h('section', demo ? { class: 'trip', 'data-art': skin, style: { '--p': p } } : {
    class: 'trip', 'data-art': skin, style: { '--p': p }, role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': goal, 'aria-valuenow': Math.min(done, goal),
    'aria-label': 'رحلة اليوم: تقدّمك في هدف اليوم',
  });
  const layers = ART[skin]();
  const car = layers.pop();
  const coins = skin === 'pixel' ? [0.25, 0.5, 0.75].map((c) => `<span class="trip-coin${p >= c ? ' got' : ''}" style="--c:${c}">${sprite('', PX_COIN)}</span>`).join('') : '';
  layers.splice(1, 0, '<span class="trip-trail"></span>'); // أثر الطيارة خلف البيت
  el.innerHTML = `${layers.join('')}<div class="trip-road"></div><div class="trip-route">${coins}${car}</div>`;
  if (demo) return el;
  el.append(h('div', { class: 'trip-cap' }, h('span', null, full ? 'وصلت، اكتمل هدف اليوم' : 'هدف اليوم'), h('bdi', { class: 'en', dir: 'ltr' }, `${Math.min(done, goal)} / ${goal}`)));
  restAway(el);
  const from = shown;
  shown = p;
  if (p > from && !calm()) requestAnimationFrame(() => {
    const carEl = el.querySelector('.trip-car');
    const run = carEl?.parentElement.clientWidth - carEl?.getBoundingClientRect().width;
    if (run > 0) carEl.animate([{ transform: `translateX(${(p - from) * run}px)` }, { transform: 'none' }], { duration: 1100, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  });
  return el;
}
