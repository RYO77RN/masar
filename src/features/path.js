// المسار: خريطة الوحدات، وصفحة الوحدة، واختبارات الوحدة والمستوى وتحديد المستوى.
import { h, en, mixed } from '../core/dom.js';
import { getState, update, addLog } from '../core/store.js';
import { arWords as words, pct } from '../core/util.js';
import { PATH } from '../config.js';
import { LEVELS, levelInfo, levelIndex, nextLevel } from '../data/levels.js';
import { lessonById } from '../data/grammar/index.js';
import { cardStatus, STATUS_LABELS } from '../engine/scheduler.js';
import { processAnswer, queueWord } from '../engine/session.js';
import {
  levelUnits, unitById, currentUnit, unitStatus, unitProgress, unitWords, levelProgress, isLevelOpen, nextUnit,
  unitTest, levelTest, needed, finishUnit, finishLevel, setLevel, partOf,
} from '../engine/path.js';
import { speech } from '../services/speech.js';
import { icon } from '../ui/icons.js';
import { art, prop } from '../ui/art.js';
import { pageHeader, progressBar, levelBadge, chip, speakButton, emptyState } from '../ui/components.js';
import { quiz, placementQuiz, placementNote } from '../ui/quiz.js';
import { navigate } from '../core/router.js';
import { roadCar, driveAlong, showResult, restAway } from '../ui/motion.js';

const ui = { level: null };
const lessonHref = (u) => `#/review?mode=unit&u=${u.id}`;

/** رقم الوحدة مثل رقم المخرج: صح للمكتملة، وأخضر اللوحة لوحدتك الآن */
const node = (status, n) => h('span', { class: `exit exit-${status}` }, status === 'done' ? icon('check', 18) : h('span', null, n));

// ———— الطريق المتعرّج: محطة يمين ومحطة يسار، وما حول الطريق يتغيّر مع المستوى من البر إلى لندن ————
const STEP = 112; // المسافة بين محطتين بالبكسل
const TOP = 28; // مساحة فوق أول محطة عشان السيارة ما تنقص
const mid = (i) => TOP + STEP * (i + 0.5);
const RIGHT = 74, LEFT = 26; // مكان المحطة من عرض الخريطة
const SIDES = {
  A1: ['palm', 'tent', 'rocks', 'palms', 'fort', 'palm', 'rocks', 'tent', 'palms', 'rocks'],
  A2: ['palms', 'fort', 'tree', 'rocks', 'palm', 'tree', 'tent', 'palms', 'rocks', 'trees'],
  B1: ['tree', 'rocks', 'trees', 'palm', 'lamp', 'tree', 'trees', 'rocks', 'post', 'tree'],
  B2: ['trees', 'lamp', 'bus', 'tree', 'post', 'trees', 'booth', 'lamp', 'tree', 'bus'],
  C1: ['booth', 'tower', 'tree', 'bus', 'lamp', 'post', 'tower', 'trees', 'booth', 'bus'],
};
const at = (i) => (i % 2 ? LEFT : RIGHT);

/** خط الطريق من أول الخريطة إلى المحطة n (وآخرها يكمل لتحت) */
function roadLine(n, end = false) {
  let d = `M${at(0)} -20V${mid(0)}`;
  for (let i = 1; i <= n; i++) { const y = mid(i) - STEP / 2; d += `C${at(i - 1)} ${y} ${at(i)} ${y} ${at(i)} ${mid(i)}`; }
  return end ? `${d}V${mid(n) + STEP}` : d;
}

let parked = null; // آخر محطة وقفت عندها السيارة: إذا تغيّرت، تمشي للجديدة قدامك

/** السيارة تمشي على نفس منحنى الطريق من المحطة i-1 إلى i */
function driveTo(el, i) {
  requestAnimationFrame(() => {
    const car = el.querySelector('.t3-car');
    if (!car?.clientWidth) return;
    const w = el.querySelector('.map-in').clientWidth / 100;
    const [x0, y0] = i ? [at(i - 1), mid(i - 1)] : [at(0), -40];
    const [x1, y1] = [at(i), mid(i)];
    const y = i ? y1 - STEP / 2 : (y0 + y1) / 2;
    driveAlong(car, Array.from({ length: 21 }, (_, k) => {
      const t = k / 20, u = 1 - t;
      const px = u * u * (u + 3 * t) * x0 + t * t * (t + 3 * u) * x1;
      const py = u ** 3 * y0 + 3 * u * t * y + t ** 3 * y1;
      return [(px - x1) * w, py - y1];
    }));
  });
}

function roadMap(s, level, units) {
  const now = units.findIndex((u) => unitStatus(s, u) === 'current');
  const passed = now >= 0 ? now : units.filter((u) => unitStatus(s, u) === 'done').length - 1;
  const all = roadLine(units.length - 1, true);
  const line = (cls, d) => `<path class="${cls}" d="${d}" vector-effect="non-scaling-stroke"/>`;
  const height = TOP + units.length * STEP;
  const el = h('div', { class: 'road-map', 'data-level': level, style: { height: `${height}px` } });
  const box = h('div', { class: 'map-in' });
  box.innerHTML = `<svg class="map-road" viewBox="0 0 100 ${height}" preserveAspectRatio="none" aria-hidden="true">${line('edge', all)}${line('tar', all)}${line('dash', all)}${passed >= 0 ? line('gone', roadLine(passed, now < 0 && passed === units.length - 1)) : ''}</svg>`;
  box.append(...units.map((u, i) => prop(SIDES[level][(u.n - 1) % 10], { top: `${mid(i)}px`, [i % 2 ? 'left' : 'right']: '10%' })),
    h('ol', { class: 'stops' }, units.map((u, i) => stopRow(s, u, i))));
  el.append(box);
  restAway(el);
  if (now >= 0 && parked !== units[now].id) { parked = units[now].id; driveTo(el, now); }
  return el;
}

function stopRow(s, u, i) {
  const status = unitStatus(s, u);
  const p = unitProgress(s, u);
  const done = s.path.done[u.id];
  const sub = status === 'done' ? (done.skip ? 'تجاوزتها بالاختبار' : `${words(u.ids.length)}، نتيجتك ${pct(done.score)}`)
    : p.learned ? `تعلّمت ${p.learned} من ${words(u.ids.length)}` : words(u.ids.length);
  const body = [h('span', { class: 'stop-node' }, status === 'current' ? roadCar() : null, node(status, u.n)),
    h('span', { class: 'stop-body' }, h('strong', null, u.title), h('small', { class: 'muted' }, sub)),
    h('span', { class: 'stop-end' }, status === 'current' ? 'أنت هنا' : status === 'open' ? 'مفتوحة' : null)];
  return h('li', { class: `stop ${status} ${i % 2 ? 'at-left' : 'at-right'}`, 'aria-current': status === 'current' ? 'step' : null },
    status === 'locked' ? h('div', { class: 'stop-row', title: 'تفتح بعد ما تنجح في اختبار الوحدة اللي قبلها' }, body) : h('a', { class: 'stop-row', href: `#/path/${u.id}` }, body));
}

function partCard(s, level, part, opened) {
  const units = levelUnits(level).filter((u) => partOf(u) === part);
  const done = units.filter((u) => unitStatus(s, u) === 'done').length;
  const locked = units.every((u) => unitStatus(s, u) === 'locked');
  const range = `الوحدات ${units[0].n} إلى ${units.at(-1).n}`;
  if (locked) {
    return h('div', { class: 'part-locked' }, icon('lock', 16), h('strong', null, `الجزء ${part}`), h('span', { class: 'muted' }, range),
      h('span', { class: 'muted small part-when' }, `يفتح بعد الوحدة ${units[0].n - 1}`));
  }
  return h('details', { class: 'card part', open: opened },
    h('summary', null, h('h2', null, `الجزء ${part}`), h('span', { class: 'muted' }, range),
      h('span', { class: `small part-when ${done === units.length ? 'good-text' : 'muted'}` }, done === units.length ? 'مكتمل' : `خلصت ${done} من ${units.length}`)),
    roadMap(s, level, units));
}

/** بطاقة «وحدتك الآن»: زر واحد واضح للخطوة التالية */
function nowCard(s, level) {
  const u = levelUnits(level).find((x) => unitStatus(s, x) === 'current');
  if (!u) return null;
  const p = unitProgress(s, u);
  return h('section', { class: 'card now-card' },
    h('div', { class: 'now-top' }, node('current', u.n),
      h('div', { class: 'grow' }, h('small', { class: 'muted' }, 'وحدتك الآن'), h('h2', null, h('a', { href: `#/path/${u.id}` }, u.title)))),
    h('div', { class: 'now-bar' }, progressBar(p.ratio, { label: 'كلمات الوحدة' }), h('span', { class: 'small muted' }, `${p.learned} من ${p.total}`)),
    h('div', { class: 'row gap wrap' },
      p.ready ? h('a', { class: 'btn btn-primary btn-lg', href: `#/test/${u.id}` }, 'ادخل اختبار الوحدة')
        : h('a', { class: 'btn btn-primary btn-lg', href: lessonHref(u) }, `تعلّم ${words(Math.min(PATH.lesson, p.left))}`),
      h('a', { class: 'btn btn-ghost btn-lg', href: `#/path/${u.id}` }, 'صفحة الوحدة')));
}

function levelTestCard(s, level) {
  const lp = levelProgress(s, level);
  const pass = s.path.levels[level];
  const next = nextLevel(level);
  const ready = lp.done === lp.total;
  const text = pass ? `نجحت فيه بنتيجة ${pct(pass.score)}`
    : `${PATH.levelTest} سؤال من كل كلمات ${level}. تنجح إذا جاوبت ${needed(PATH.levelTest)} صح${next ? `، وينفتح لك ${next}` : '، وتكون أنهيت المسار كله'}`;
  return h('section', { class: `card finish ${pass ? 'passed' : ''}` }, next ? h('span', { class: 'exit exit-goal' }, next) : art('trophy', 'trophy', 18),
    h('div', { class: 'grow' }, h('h2', null, `اختبار مستوى ${level}`), h('p', { class: 'muted small' }, text)),
    pass ? icon('check', 18, 'good-text')
      : h('a', { class: `btn ${ready ? 'btn-primary' : 'btn-ghost'}`, href: `#/test/${level}` }, ready ? 'ادخل الاختبار' : `تعرف كلمات ${level}؟ اختبر نفسك`));
}

const map = {
  id: 'path',
  path: '/path',
  title: 'المسار',
  nav: { label: 'المسار', icon: 'signpost', order: 2, href: '/path', mobile: true },
  render(ctx) {
    const s = getState();
    if (ctx.query.level && levelIndex(ctx.query.level) >= 0) ui.level = ctx.query.level;
    const level = ui.level || s.profile.level;
    const open = isLevelOpen(s, level);
    const lp = levelProgress(s, level);
    const parts = Math.ceil(lp.total / PATH.part);
    const now = levelUnits(level).find((u) => unitStatus(s, u) === 'current');
    // ما نعرض الطريق كله: ما قطعته، والجزء اللي أنت فيه، والجزء اللي بعده
    const shown = now ? partOf(now) + 1 : parts;
    const tabs = h('div', { class: 'tabs', role: 'tablist' }, LEVELS.map((l) => h('button', {
      class: `tab ${l.id === level ? 'active' : ''}`, role: 'tab', 'aria-selected': String(l.id === level), title: isLevelOpen(s, l.id) ? l.name : `${l.name}، مقفل`,
      onClick: () => { ui.level = l.id; if (ctx.query.level) navigate('/path'); else ctx.refresh(); },
    }, h('span', { class: 'en' }, l.id), l.id === s.profile.level ? h('small', null, 'مستواك') : isLevelOpen(s, l.id) ? null : icon('lock', 14))));

    const body = open ? [
      nowCard(s, level),
      h('div', { class: 'parts' }, Array.from({ length: Math.min(parts, shown) }, (_, i) => partCard(s, level, i + 1, now ? partOf(now) === i + 1 : i === 0)),
        parts > shown ? h('p', { class: 'muted small parts-rest' }, `وبعدها ${parts - shown === 1 ? 'جزء واحد' : parts - shown === 2 ? 'جزئين' : `${parts - shown} أجزاء`} إلى الوحدة ${lp.total}`) : null),
      levelTestCard(s, level),
    ] : [emptyState('lock', `مستوى ${level} مقفل`,
      `فيه ${lp.total} وحدة و${lp.words.toLocaleString('en')} كلمة. ينفتح لما تنجح في اختبار ${LEVELS[levelIndex(level) - 1].id}.`,
      h('div', { class: 'row-center gap wrap' },
        h('button', { class: 'btn btn-primary', onClick: () => { ui.level = null; navigate('/path'); ctx.refresh(); } }, 'ارجع لوحدتك'),
        h('a', { class: 'btn btn-ghost', href: '#/test/placement' }, 'مستواك أعلى؟ حدّده باختبار')))];

    return h('div', { class: 'page path-page' },
      pageHeader('المسار', open ? `مستوى ${level}: خلصت ${lp.done} من ${lp.total} وحدة. تتعلّم كلمات الوحدة، تنجح في اختبارها، وتنفتح اللي بعدها` : 'المستويات تنفتح بالترتيب'),
      tabs, body);
  },
};

const unitPage = {
  id: 'unit',
  path: '/path/:id',
  title: 'الوحدة',
  render(ctx) {
    const s = getState();
    const u = unitById(ctx.params.id);
    if (!u) return emptyState('signpost', 'الوحدة غير موجودة', '', h('a', { class: 'btn btn-primary', href: '#/path' }, 'المسار'));
    const status = unitStatus(s, u);
    const back = h('a', { href: '#/path', class: 'link back', onClick: () => { ui.level = u.level; } }, icon('arrowRight', 16), 'المسار');
    if (status === 'locked') {
      const cur = currentUnit(s);
      return h('div', { class: 'page unit-page' }, back, emptyState('lock', `الوحدة ${u.n}: ${u.title}`,
        isLevelOpen(s, u.level) ? `تنفتح بعد ما تنجح في اختبار الوحدة ${u.n - 1}` : `هذي من مستوى ${u.level}، وما انفتح لك بعد`,
        cur ? h('a', { class: 'btn btn-primary', href: `#/path/${cur.id}` }, `كمّل الوحدة ${cur.n}`) : h('a', { class: 'btn btn-primary', href: '#/path' }, 'المسار')));
    }
    const p = unitProgress(s, u);
    const done = s.path.done[u.id];
    const next = nextUnit(u);
    const step = (ok, n, title, sub, action) => h('li', { class: `step ${ok ? 'done' : ''}` },
      h('span', { class: 'step-n' }, ok ? icon('check', 16) : n), h('div', { class: 'grow' }, h('strong', null, title), h('small', { class: 'muted' }, sub)), action);
    let n = 0;
    const steps = [
      step(p.ready, ++n, 'تعلّم الكلمات', p.ready ? `تعلّمت كلماتها كلها، ${p.total}` : `تعلّمت ${p.learned} من ${p.total}. كل درس ${words(PATH.lesson)} ومعها تثبيت لما سبق`,
        h('a', { class: `btn ${p.ready || done ? 'btn-ghost' : 'btn-primary'}`, href: lessonHref(u) }, p.ready ? 'تدرّب عليها' : p.learned ? 'الدرس التالي' : 'ابدأ')),
      ...(u.lessons || []).map((id) => {
        const l = lessonById(id);
        const ok = Boolean(s.grammar[id]?.done);
        return step(ok, ++n, ['قاعدة: ', mixed(l.titleAr)], 'درس قصير يساعدك تركّب الكلمات في جمل', h('a', { class: 'btn btn-ghost', href: `#/grammar/${id}` }, ok ? 'راجعه' : 'افتحه'));
      }),
      step(Boolean(done), ++n, 'اختبار الوحدة', done ? `أفضل نتيجة ${pct(done.score)}` : `${PATH.test} سؤال، تنجح إذا جاوبت ${needed(PATH.test)} صح`,
        h('a', { class: `btn ${p.ready && !done ? 'btn-primary' : 'btn-ghost'}`, href: `#/test/${u.id}` }, done ? 'أعد الاختبار' : p.ready ? 'ادخل الاختبار' : 'أعرفها، اختبرني')),
    ];
    return h('div', { class: 'page unit-page' }, back,
      h('header', { class: 'unit-head' }, node(status, u.n),
        h('div', { class: 'grow' }, h('div', { class: 'row gap-sm' }, levelBadge(u.level), chip(`الوحدة ${u.n} من ${u.total}`)), h('h1', null, u.title))),
      h('section', { class: 'card' }, h('ol', { class: 'steps-list' }, steps)),
      done && next ? h('a', { class: 'btn btn-primary btn-lg unit-next', href: `#/path/${next.id}` }, `الوحدة ${next.n}: ${next.title}`, icon('arrowLeft', 16)) : null,
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, h('h2', null, 'كلمات الوحدة'), h('small', { class: 'muted' }, words(p.total))),
        h('ul', { class: 'word-list unit-words' }, unitWords(u).map((e) => {
          const st = cardStatus(s.cards[e.id]);
          return h('li', null, en(e.w, 'w'), speakButton(e.w, { pos: e.pos }), h('span', { class: 'ar' }, e.ar), chip(STATUS_LABELS[st], st));
        }))));
  },
};

// ---------- الاختبارات ----------
const mistakesList = (results) => {
  const wrong = [...new Set(results.filter((r) => !r.correct).map((r) => r.entry))];
  return wrong.length ? h('div', { class: 'mistakes' }, h('h3', null, 'راجع هذي الكلمات'),
    h('ul', { class: 'word-list' }, wrong.map((e) => h('li', null, en(e.w, 'w'), speakButton(e.w, { pos: e.pos }), h('span', { class: 'muted' }, e.ar))))) : null;
};
const testPoints = (n) => (n ? h('p', { class: 'good-text' }, `+${n} نقطة`) : null);

/** لوحة توضّح أين صرت بعد النجاح */
const sign = (exit, title, sub) => h('div', { class: 'road-sign result-sign' }, h('div', { class: 'sign-row now' },
  h('span', { class: 'sign-exit' }, exit), h('span', { class: 'sign-name' }, h('span', { class: 'sign-ar' }, title), h('span', { class: 'sign-en', dir: 'ltr', lang: 'en' }, sub)), h('span', { class: 'sign-here' }, 'انفتحت')));

const testPage = {
  id: 'test',
  path: '/test/:id',
  title: 'اختبار',
  session: true,
  navId: 'path',
  render(ctx) {
    const s = getState();
    const id = ctx.params.id;
    const root = h('div', { class: 'page test-page' });
    const show = (...nodes) => root.replaceChildren(h('div', { class: 'review' }, nodes.filter(Boolean)));
    const canListen = speech.supported;

    /** الإجابة تدخل في الجدولة إذا كانت الكلمة مما درسته، مثل أي مراجعة */
    const record = (r) => {
      if (!getState().cards[r.entry.id]?.reps) return;
      const res = update((x) => processAnswer(x, { id: r.entry.id, type: r.type, correct: r.correct, ms: r.ms, chosenId: r.chosenId }));
      addLog(res.log);
    };
    /** كلمات أخطأت فيها ولم تدرسها: تدخل جلستك القادمة بدل ما تضيع مع التجاوز */
    const keepWrong = (x, results) => results.filter((r) => !r.correct && !x.cards[r.entry.id]?.reps).forEach((r) => queueWord(x, r.entry.id));

    if (id === 'placement') {
      root.append(placementQuiz({
        onCleanup: ctx.onCleanup, onExit: () => navigate('/path'),
        onDone: (level) => {
          // المتعلّم هو اللي يقرر: النتيجة تقريبية، ومن طلعت نتيجته أقل من مستواه الحالي يقدر ينزل أو يبقى
          const now = getState().profile.level;
          const below = LEVELS[levelIndex(level) - 1]?.id;
          const start = (l) => { update((x) => { setLevel(x, level); setLevel(x, l); }); ui.level = null; navigate('/path'); };
          show(h('div', { class: 'card center-page' }, h('h2', null, `مستواك تقريباً ${level}`),
            h('p', { class: 'muted' }, level === now ? `${levelInfo(level).name}، وهو مستواك الحالي` : `${levelInfo(level).name}. مستواك الحالي في مسار ${now}`),
            placementNote(),
            h('div', { class: 'row-center gap wrap' },
              h('button', { class: 'btn btn-primary btn-lg', onClick: () => start(level) }, level === now ? 'كمّل المسار' : `ابدأ من ${level}`),
              level !== now ? h('button', { class: 'btn btn-ghost btn-lg', onClick: () => navigate('/path') }, `خلّني على ${now}`) : null,
              below && below !== now ? h('button', { class: 'btn btn-ghost btn-lg', onClick: () => start(below) }, `ابدأ من ${below}`) : null)));
        },
      }));
      return root;
    }

    const u = unitById(id);
    if (u) {
      if (unitStatus(s, u) === 'locked') { navigate(`/path/${u.id}`, { replace: true }); return root; }
      const items = unitTest(s, u, { canListen });
      root.append(quiz({
        title: `اختبار الوحدة ${u.n}: ${u.title}`, total: items.length, onCleanup: ctx.onCleanup, onExit: () => navigate(`/path/${u.id}`),
        next: (res) => items[res.length] || null,
        onAnswer: record,
        onDone: (results) => {
          const ok = results.filter((r) => r.correct).length;
          const res = update((x) => { const out = finishUnit(x, u, ok, results.length); if (out.passed) keepWrong(x, results); return out; });
          ui.level = null;
          if (!res.passed) {
            show(h('div', { class: 'card summary' }, h('h2', null, `${ok} من ${results.length}`),
              h('p', { class: 'muted' }, `تحتاج ${needed(results.length)} صح عشان تنفتح الوحدة التالية. راجع الكلمات تحت ثم أعد الاختبار`),
              mistakesList(results),
              h('div', { class: 'row-center gap wrap' },
                h('a', { class: 'btn btn-primary', href: lessonHref(u) }, 'درّبني على الكلمات'),
                h('button', { class: 'btn btn-ghost', onClick: () => ctx.refresh() }, 'أعد الاختبار'))));
            return;
          }
          const cur = getState();
          const opened = res.next && res.first ? res.next : null;
          show(h('div', { class: 'card summary' },
            h('h2', null, `نجحت في الوحدة ${u.n}`),
            h('p', { class: 'muted' }, `جاوبت ${ok} من ${results.length}`), testPoints(res.points),
            opened ? sign(opened.n, opened.title, `Unit ${opened.n}`) : null,
            res.levelDone && !cur.path.levels[u.level] ? h('p', null, `خلصت كل وحدات ${u.level}. باقي اختبار المستوى`) : null,
            mistakesList(results),
            h('div', { class: 'row-center gap wrap' },
              res.levelDone && !cur.path.levels[u.level] ? h('a', { class: 'btn btn-primary btn-lg', href: `#/test/${u.level}` }, `اختبار مستوى ${u.level}`)
                : res.next ? h('a', { class: 'btn btn-primary btn-lg', href: `#/path/${res.next.id}` }, `ابدأ الوحدة ${res.next.n}`) : null,
              h('a', { class: 'btn btn-ghost btn-lg', href: '#/path' }, 'المسار'))));
          showResult(root.querySelector('.summary'), true);
        },
      }));
      return root;
    }

    if (levelIndex(id) >= 0) {
      if (!isLevelOpen(s, id)) { navigate(`/path?level=${id}`, { replace: true }); return root; }
      const items = levelTest(id, { canListen });
      root.append(quiz({
        title: `اختبار مستوى ${id}`, total: items.length, onCleanup: ctx.onCleanup, onExit: () => navigate('/path'),
        next: (res) => items[res.length] || null,
        onAnswer: record,
        onDone: (results) => {
          const ok = results.filter((r) => r.correct).length;
          const res = update((x) => { const out = finishLevel(x, id, ok, results.length); if (out.passed) keepWrong(x, results); return out; });
          ui.level = null;
          const next = res.next ? levelInfo(res.next) : null;
          show(h('div', { class: 'card summary' },
            h('h2', null, res.passed ? `نجحت في مستوى ${id}` : `${ok} من ${results.length}`),
            h('p', { class: 'muted' }, res.passed ? `جاوبت ${ok} من ${results.length}` : `تحتاج ${needed(results.length)} صح. كمّل وحداتك وأعده متى ما حبيت`),
            testPoints(res.points),
            next ? sign(next.id, next.name, next.en) : res.passed ? h('p', null, 'هذا آخر مستوى. أنهيت المسار كله، والمراجعات تبقى معك عشان ما تنسى') : null,
            mistakesList(results),
            h('div', { class: 'row-center gap wrap' },
              h('a', { class: 'btn btn-primary btn-lg', href: '#/path' }, next ? `ابدأ ${next.id}` : 'المسار'),
              res.passed ? null : h('button', { class: 'btn btn-ghost btn-lg', onClick: () => ctx.refresh() }, 'أعد الاختبار'))));
          showResult(root.querySelector('.summary'), res.passed);
        },
      }));
      return root;
    }
    navigate('/path', { replace: true });
    return root;
  },
};

export default [map, unitPage, testPage];
