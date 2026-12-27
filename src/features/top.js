// أشهر 3000 كلمة: قسم مستقل عن المسار. 30 خطوة جاهزة وكلها مفتوحة، كل خطوة 100 كلمة بصوتها ومعناها ومثالها.
import { h, en } from '../core/dom.js';
import { getState, update, addLog } from '../core/store.js';
import { pct, arWords as words } from '../core/util.js';
import { TOP } from '../config.js';
import { processAnswer, queueWord } from '../engine/session.js';
import { needed, unitWords } from '../engine/path.js';
import { TOP_STEPS, TOP_SIZE, topStep, nextStep, currentStep, stepProgress, topProgress, stepSample, stepTest, finishStep } from '../engine/top.js';
import { speech } from '../services/speech.js';
import { icon } from '../ui/icons.js';
import { art } from '../ui/art.js';
import { pageHeader, progressBar, speakButton } from '../ui/components.js';
import { quiz } from '../ui/quiz.js';
import { navigate } from '../core/router.js';
import { showResult } from '../ui/motion.js';

const PAUSE = 900; // السكتة بين كلمة وكلمة في «شغّلها»: وقت تعيدها بصوتك
const THOUSANDS = ['الألف الأولى', 'الألف الثانية', 'الألف الثالثة'];
const total = TOP_SIZE.toLocaleString('en');
const stepHref = (s) => `#/top/${s.n}`;
const testHref = (s) => `#/top/${s.n}/test`;
const learnHref = (s) => `#/review?mode=unit&u=${s.id}`;
const node = (kind, n) => h('span', { class: `exit exit-${kind}` }, kind === 'done' ? icon('check', 18) : h('span', null, n));

const main = {
  id: 'top',
  path: '/top',
  title: 'أشهر 3000 كلمة',
  nav: { label: 'أشهر 3000 كلمة', icon: 'trophy', order: 2.5, href: '/top' },
  render() {
    const s = getState();
    const p = topProgress(s);
    const now = currentStep(s);
    const cur = now && stepProgress(s, now);
    return h('div', { class: 'page top-page' },
      pageHeader('أشهر 3000 كلمة', 'من الأكثر استخداماً في الإنجليزي. 30 خطوة، كل خطوة 100 كلمة، وكلها مفتوحة لك'),
      h('section', { class: 'card top-now' },
        h('div', { class: 'top-count' }, h('strong', null, p.words.toLocaleString('en')), h('span', { class: 'muted' }, `من ${total} كلمة`)),
        progressBar(p.words / TOP_SIZE, { kind: 'road', label: 'أشهر 3000 كلمة' }),
        now ? h('div', { class: 'row gap wrap' },
          h('a', { class: 'btn btn-primary btn-lg', href: stepHref(now) }, `${cur.learned ? 'كمّل' : 'ابدأ'} الخطوة ${now.n}`),
          h('a', { class: 'btn btn-ghost btn-lg', href: testHref(now) }, 'أعرفها، اختبرني'))
          : h('p', { class: 'good-text' }, 'خلصت الخطوات كلها')),
      THOUSANDS.map((name, i) => h('section', { class: 'top-part', 'data-part': i + 1 },
        h('h2', null, name),
        h('ol', { class: 'top-steps' }, TOP_STEPS.slice(i * 10, i * 10 + 10).map((step) => {
          const x = stepProgress(s, step);
          const kind = x.done ? 'done' : step === now ? 'current' : 'open';
          return h('li', null, h('a', { class: `top-step ${kind}`, href: stepHref(step), 'aria-label': `الخطوة ${step.n}، ${x.known} من ${x.total} كلمة` },
            h('span', { class: 'top-step-head' }, node(kind, step.n), h('small', null, x.known ? `${x.known} / ${x.total}` : null)),
            h('span', { class: 'top-sample en', dir: 'ltr', lang: 'en' }, stepSample(step).join(', ')),
            progressBar(x.ratio, { label: `الخطوة ${step.n}` })));
        })))));
  },
};

/** «شغّلها»: ينطق كلمات الخطوة ورا بعض، ويمشي معها في القائمة. يكمل من آخر كلمة وقف عندها */
function player(entries, rows, bar) {
  let at = 0;
  let on = false;
  let timer = 0;
  const mark = () => rows.forEach((r, i) => r.classList.toggle('playing', on && i === at));
  const count = h('span', { class: 'num' });
  const buttons = [];
  const paint = () => {
    mark();
    count.textContent = `${at + 1} / ${entries.length}`;
    bar.hidden = !on;
    buttons.forEach((b) => b.replaceChildren(icon(on ? 'pause' : 'play', 18), on ? 'وقّف' : at ? 'كمّل' : 'شغّلها'));
  };
  const stop = () => { if (!on) return; on = false; clearTimeout(timer); speech.stop(); paint(); };
  const say = () => {
    paint();
    rows[at].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const line = speech.speak(entries[at].w, { pos: 'top' });
    if (!line) { stop(); return; }
    line.onstop = () => { if (on) { on = false; clearTimeout(timer); paint(); } }; // ضغط سماعة كلمة ثانية
    line.onerror = stop;
    line.onend = () => { timer = setTimeout(() => { if (!on) return; if (at + 1 < entries.length) { at += 1; say(); } else { at = 0; stop(); } }, PAUSE); };
  };
  const button = (cls) => { const b = h('button', { class: cls, type: 'button', onClick: () => { if (on) stop(); else { on = true; say(); } } }); buttons.push(b); return b; };
  return { button, count, paint, stop };
}

const stepPage = {
  id: 'topStep',
  path: '/top/:n',
  title: 'أشهر 3000 كلمة',
  navId: 'top',
  render(ctx) {
    const step = topStep(`top-${ctx.params.n}`);
    if (!step) { navigate('/top', { replace: true }); return h('div'); }
    const s = getState();
    const p = stepProgress(s, step);
    const done = s.top.done[step.id];
    const next = nextStep(step);
    const entries = unitWords(step);

    const rows = entries.map((e, i) => h('li', { class: s.cards[e.id]?.reps || done ? 'known' : null },
      h('button', { class: 'top-word', type: 'button', 'aria-expanded': 'false', onClick: (ev) => { const open = ev.currentTarget.parentElement.classList.toggle('open'); ev.currentTarget.setAttribute('aria-expanded', String(open)); } },
        h('span', { class: 'rank' }, (step.n - 1) * step.ids.length + i + 1), en(e.w, 'w'), h('span', { class: 'ar' }, e.ar)),
      speakButton(e.w, { pos: 'top' }),
      h('div', { class: 'top-ex' }, en(e.ex, 'example'), speakButton(e.ex, { label: 'استمع للجملة' }))));

    const bar = h('div', { class: 'top-player', hidden: true });
    const play = player(entries, rows, bar);
    bar.append(play.count, play.button('btn btn-primary'));
    ctx.onCleanup(play.stop);

    const list = h('ul', { class: 'top-words' }, rows);
    list.addEventListener('click', (ev) => { if (ev.target.closest('.speak')) play.stop(); }, true); // يبي كلمة بعينها: نوقف التشغيل المتتابع
    const hide = h('button', { class: 'chip-btn', type: 'button', 'aria-pressed': 'false', onClick: () => {
      const on = list.classList.toggle('hide-ar');
      hide.classList.toggle('on', on);
      hide.setAttribute('aria-pressed', String(on));
    } }, 'اخفِ المعاني');

    const row = (ok, n, title, sub, action) => h('li', { class: `step ${ok ? 'done' : ''}` },
      h('span', { class: 'step-n' }, ok ? icon('check', 16) : n), h('div', { class: 'grow' }, h('strong', null, title), h('small', { class: 'muted' }, sub)), action);
    const page = h('div', { class: 'page unit-page top-step-page' },
      h('a', { class: 'link', href: '#/top' }, icon('arrowRight', 16), 'كل الخطوات'),
      h('header', { class: 'unit-head' }, node(done ? 'done' : 'current', step.n),
        h('div', { class: 'grow' }, h('h1', null, `الخطوة ${step.n}`), h('p', { class: 'muted' }, `${words(p.total)} من أشهر 3000 كلمة`))),
      h('section', { class: 'card' }, h('ol', { class: 'steps-list' },
        speech.supported ? row(false, 1, 'اسمعها', 'كلمة كلمة، ومعناها قدامك', play.button('btn btn-ghost')) : null,
        row(p.ready, 2, 'تدرّب عليها', p.learned ? `تعلّمت ${p.learned} من ${p.total}` : `كل جلسة ${words(TOP.lesson)} جديدة وأسئلتها`,
          h('a', { class: `btn ${p.ready || done ? 'btn-ghost' : 'btn-primary'}`, href: learnHref(step) }, p.learned ? 'كمّل' : 'ابدأ')),
        row(Boolean(done), 3, 'اختبر نفسك', done ? `أفضل نتيجة ${pct(done.score)}` : `${TOP.test} سؤال، تنجح إذا جاوبت ${needed(TOP.test)} صح`,
          h('a', { class: `btn ${p.ready && !done ? 'btn-primary' : 'btn-ghost'}`, href: testHref(step) }, done ? 'أعده' : 'اختبرني')))),
      done && next ? h('a', { class: 'btn btn-primary btn-lg unit-next', href: stepHref(next) }, `الخطوة ${next.n}`, icon('arrowLeft', 16)) : null,
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, h('h2', null, 'كلمات الخطوة'), hide),
        h('p', { class: 'muted small' }, 'اضغط الكلمة تشوف مثالها'),
        list),
      bar);
    play.paint();
    return page;
  },
};

const testPage = {
  id: 'topTest',
  path: '/top/:n/test',
  title: 'اختبار الخطوة',
  session: true,
  navId: 'top',
  render(ctx) {
    const step = topStep(`top-${ctx.params.n}`);
    if (!step) { navigate('/top', { replace: true }); return h('div'); }
    const root = h('div', { class: 'page test-page' });
    const show = (...nodes) => root.replaceChildren(h('div', { class: 'review' }, h('div', { class: 'card summary' }, nodes)));
    const items = stepTest(getState(), step, { canListen: speech.supported });
    root.append(quiz({
      title: `اختبار الخطوة ${step.n}`, total: items.length, onCleanup: ctx.onCleanup, onExit: () => navigate(`/top/${step.n}`),
      next: (res) => items[res.length] || null,
      onAnswer: (r) => { // كلمة درستها من قبل: الإجابة تُحسب مراجعة لها
        if (!getState().cards[r.entry.id]?.reps) return;
        addLog(update((x) => processAnswer(x, { id: r.entry.id, type: r.type, correct: r.correct, ms: r.ms, chosenId: r.chosenId })).log);
      },
      onDone: (results) => {
        const ok = results.filter((r) => r.correct).length;
        const wrong = [...new Set(results.filter((r) => !r.correct).map((r) => r.entry))];
        const res = update((x) => {
          const out = finishStep(x, step, ok, results.length);
          if (out.passed) wrong.forEach((e) => queueWord(x, e.id)); // ما تضيع: تجيك في جلستك القادمة
          return out;
        });
        const review = wrong.length ? h('div', { class: 'mistakes' }, h('h3', null, 'راجع هذي الكلمات'),
          h('ul', { class: 'word-list' }, wrong.map((e) => h('li', null, en(e.w, 'w'), speakButton(e.w, { pos: 'top' }), h('span', { class: 'muted' }, e.ar))))) : null;
        if (!res.passed) {
          show(h('h2', null, `${ok} من ${results.length}`),
            h('p', { class: 'muted' }, `تحتاج ${needed(results.length)} صح. راجع الكلمات تحت وأعده متى ما حبيت`), review,
            h('div', { class: 'row-center gap wrap' },
              h('a', { class: 'btn btn-primary btn-lg', href: learnHref(step) }, 'درّبني عليها'),
              h('button', { class: 'btn btn-ghost btn-lg', onClick: () => ctx.refresh() }, 'أعد الاختبار')));
          return;
        }
        const all = topProgress(getState());
        show(res.next ? null : art('trophy', 'trophy', 32),
          h('h2', null, res.next || all.steps < TOP_STEPS.length ? `خلصت الخطوة ${step.n}` : `خلصت الـ${total} كلمة`),
          h('p', { class: 'muted' }, `جاوبت ${ok} من ${results.length}. معك الآن ${all.words.toLocaleString('en')} من ${total} كلمة`),
          res.points ? h('p', { class: 'good-text' }, `+${res.points} نقطة`) : null, review,
          h('div', { class: 'row-center gap wrap' },
            res.next ? h('a', { class: 'btn btn-primary btn-lg', href: stepHref(res.next) }, `الخطوة ${res.next.n}`) : null,
            h('a', { class: 'btn btn-ghost btn-lg', href: '#/top' }, 'كل الخطوات')));
        showResult(root.querySelector('.summary'), true);
      },
    }));
    return root;
  },
};

export default [main, stepPage, testPage];
