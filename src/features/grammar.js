// قسم «القواعد»: فهرس لكل مستوى، وصفحة درس (شرح، تركيب، أمثلة تسمعها، أخطاء شائعة، تمرين).
// كل الدروس مخزّنة داخل التطبيق وتشتغل بدون نت.
import { h, en, mixed, replace } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { today, daysBetween } from '../core/date.js';
import { shuffle } from '../core/util.js';
import { LEVELS } from '../data/levels.js';
import { GRAMMAR, grammarByLevel, lessonById } from '../data/grammar/index.js';
import { finishLesson, lessonDue, lessonState } from '../engine/grammar.js';
import { addGrammarMistake } from '../engine/mistakes.js';
import { icon } from '../ui/icons.js';
import { pageHeader, levelBadge, chip, speakButton, emptyState } from '../ui/components.js';

const ui = { level: null, q: '' };

/** الدرس المقترح: مراجعة مستحقة، ثم أول درس ما خلصته في مستواك وما بعده */
export function nextLesson(s = getState()) {
  const t = today();
  const due = GRAMMAR.find((l) => lessonDue(s, l.id, t));
  if (due) return due;
  const from = LEVELS.findIndex((l) => l.id === s.profile.level);
  const order = [...LEVELS.slice(from), ...LEVELS.slice(0, from)].map((l) => l.id);
  for (const lv of order) {
    const found = grammarByLevel(lv).find((l) => !s.grammar[l.id]?.done);
    if (found) return found;
  }
  return null;
}

/** **النص المهم** ← <b> */
const marked = (text) => text.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((p) => (p.startsWith('**') ? h('b', null, p.slice(2, -2)) : p));
const plain = (text) => text.replaceAll('**', '');
const hasArabic = (t) => /[\u0600-\u06FF]/.test(t);

function stateLabel(s, l) {
  const g = lessonState(s, l.id);
  if (!g) return ['', ''];
  if (lessonDue(s, l.id, today())) return ['راجعه اليوم', ''];
  if (g.done) return ['مكتمل', 'done'];
  return ['لم يكتمل', ''];
}

const list = {
  id: 'grammar',
  path: '/grammar',
  title: 'القواعد',
  nav: { label: 'القواعد', icon: 'rules', order: 4.5, href: '/grammar' },
  render(ctx) {
    const s = getState();
    ui.level ??= s.profile.level;
    const done = GRAMMAR.filter((l) => s.grammar[l.id]?.done).length;
    const box = h('section', { class: 'card' });
    const match = (l, q) => `${l.title} ${l.titleAr}`.toLowerCase().includes(q);

    const draw = () => {
      const q = ui.q.trim().toLowerCase();
      const items = q ? GRAMMAR.filter((l) => match(l, q)) : grammarByLevel(ui.level);
      replace(box,
        h('div', { class: 'card-head' },
          h('h2', null, q ? 'نتائج البحث' : `قواعد مستوى ${ui.level}`),
          h('small', { class: 'muted' }, q ? `${items.length} درس` : `أكملت ${items.filter((l) => s.grammar[l.id]?.done).length} من ${items.length}`)),
        items.length ? h('div', { class: 'gr-toc' }, items.map((l) => {
          const [label, cls] = stateLabel(s, l);
          return h('a', { class: 'gr-item', href: `#/grammar/${l.id}` },
            q ? levelBadge(l.level) : h('span', { class: 'gr-num' }, l.n),
            h('strong', null, mixed(l.titleAr)), en(l.title),
            h('span', { class: `gr-state ${cls}` }, label));
        })) : emptyState('search', 'ما فيه درس بهذا الاسم', 'جرّب كلمة إنجليزية من القاعدة، مثل since'));
    };
    draw();

    const tabs = h('div', { class: 'tabs', role: 'tablist' }, LEVELS.map((l) => h('button', {
      class: `tab ${ui.level === l.id ? 'active' : ''}`, role: 'tab', 'aria-selected': String(ui.level === l.id),
      onClick: () => { ui.level = l.id; ui.q = ''; ctx.refresh(); },
    }, h('span', { class: 'en' }, l.id), h('small', null, l.name))));

    return h('div', { class: 'page' },
      pageHeader('القواعد', `${GRAMMAR.length} درساً مشروحة بالعربي، أكملت منها ${done}. كلها محفوظة داخل التطبيق`,
        h('label', { class: 'search' }, icon('search', 16),
          h('input', { type: 'search', value: ui.q, placeholder: 'بحث', 'aria-label': 'ابحث في القواعد', onInput: (e) => { ui.q = e.target.value; draw(); } }))),
      tabs, box);
  },
};

const lessonPage = {
  id: 'grammar-lesson',
  path: '/grammar/:id',
  title: 'درس قواعد',
  navId: 'grammar',
  render(ctx) {
    const l = lessonById(ctx.params.id);
    if (!l) return emptyState('rules', 'الدرس غير موجود', '', h('a', { class: 'btn btn-primary', href: '#/grammar' }, 'كل الدروس'));
    const siblings = grammarByLevel(l.level);
    const i = siblings.findIndex((x) => x.id === l.id);
    const next = siblings[i + 1] || GRAMMAR[GRAMMAR.findIndex((x) => x.id === l.id) + 1];

    const quiz = h('section', { class: 'card gr-sec' });
    const startQuiz = () => {
      const picks = [];
      const foot = h('div', { 'aria-live': 'polite' });
      const answered = () => {
        if (picks.filter((p) => p != null).length < l.quiz.length) return;
        const ok = picks.filter(Boolean).length;
        let res;
        update((x) => { res = finishLesson(x, l, ok, l.quiz.length, today()); }, { silent: true });
        update(() => {});
        const days = daysBetween(today(), res.due);
        replace(foot, h('div', { class: `feedback ${res.passed ? 'good' : 'bad'}` },
          h('strong', { class: 'fb-head' }, `${ok} من ${l.quiz.length}`),
          h('span', null, res.passed
            ? `اكتمل الدرس، وترجع له بعد ${days} ${days <= 10 ? 'أيام' : 'يوماً'}${res.points ? `. كسبت ${res.points} نقطة` : ''}`
            : 'اقرأ الشرح مرة ثانية ثم أعد التمرين. تحتاج 3 إجابات صحيحة'),
          ok < l.quiz.length ? h('span', { class: 'small' }, 'اللي غلطت فيه انكتب في ', h('a', { class: 'link', href: '#/mistakes' }, 'دفتر أخطائك'), '، ويرجع لك في المراجعة بكرة') : null,
          h('div', { class: 'row gap-sm wrap' },
            res.passed && next ? h('a', { class: 'btn btn-primary btn-sm', href: `#/grammar/${next.id}` }, 'الدرس التالي') : null,
            h('button', { class: `btn btn-sm ${res.passed ? 'btn-ghost' : 'btn-primary'}`, onClick: startQuiz }, 'أعد التمرين'))));
      };
      replace(quiz, h('h2', null, 'تمرين'), h('div', null, l.quiz.map(([q, opts, right, why], k) => {
        const note = h('p', { class: 'gr-why', hidden: true }, mixed(why));
        const btns = shuffle(opts.map((o, n) => ({ o, n }))).map(({ o, n }) => h('button', {
          class: 'option', type: 'button',
          onClick: (e) => {
            if (picks[k] != null) return;
            picks[k] = n === right;
            btns.forEach((b) => { b.disabled = true; if (b.dataset.ok) b.classList.add('correct'); });
            if (n !== right) {
              e.currentTarget.classList.add('wrong');
              update((x) => addGrammarMistake(x, l, k, n), { silent: true });
            }
            note.hidden = false;
            answered();
          },
          'data-ok': n === right ? '1' : null,
        }, o));
        return h('div', { class: 'gr-q' },
          h('p', { class: 'q', dir: 'ltr', lang: 'en' }, q.split('___').flatMap((t, n) => (n ? [h('span', { class: 'blank' }, '\u00a0'), t] : [t]))),
          h('div', { class: 'gr-opts' }, btns), note);
      })), foot);
    };
    startQuiz();

    return h('article', { class: 'page gr-page' },
      h('a', { href: '#/grammar', class: 'link back', onClick: () => { ui.level = l.level; } }, icon('arrowRight', 16), 'كل القواعد'),
      h('header', { class: 'gr-head' },
        h('div', { class: 'row gap-sm' }, levelBadge(l.level), chip(`الدرس ${l.n} من ${siblings.length}`)),
        h('h1', null, mixed(l.titleAr)), l.titleAr.includes(l.title) ? null : en(l.title)),
      h('section', { class: 'card gr-sec gr-body' }, l.intro.map((p) => h('p', null, mixed(p))),
        h('table', { class: 'gr-forms' }, h('tbody', null, l.forms.map(([k, v]) => h('tr', null,
          h('th', { scope: 'row' }, mixed(k)),
          h('td', hasArabic(v) ? { style: { direction: 'rtl', textAlign: 'start', fontFamily: 'var(--font-ar)' } } : { lang: 'en' }, hasArabic(v) ? mixed(v) : v)))))),
      h('section', { class: 'card gr-sec' }, h('h2', null, 'أمثلة'),
        h('ul', { class: 'gr-ex' }, l.ex.map(([e, a]) => h('li', null,
          speakButton(plain(e), { size: 16 }), h('span', { class: 'ex-en', lang: 'en' }, marked(e)), h('span', { class: 'ex-ar' }, a))))),
      h('section', { class: 'card gr-sec' }, h('h2', null, 'أخطاء نقع فيها'),
        l.err.map(([bad, good, why]) => h('div', { class: 'gr-err' },
          h('div', { class: 'line no' }, bad), h('div', { class: 'line yes' }, good), h('p', null, mixed(why))))),
      quiz,
      h('nav', { class: 'gr-nav', 'aria-label': 'التنقل بين الدروس' },
        siblings[i - 1] ? h('a', { class: 'btn btn-ghost btn-sm', href: `#/grammar/${siblings[i - 1].id}` }, icon('arrowRight', 16), mixed(siblings[i - 1].titleAr)) : h('span'),
        next ? h('a', { class: 'btn btn-ghost btn-sm', href: `#/grammar/${next.id}` }, mixed(next.titleAr), icon('arrowLeft', 16)) : null));
  },
};

export default [list, lessonPage];
