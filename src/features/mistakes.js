// «دفتر أخطائك»: كل ما غلطت فيه في القواعد وفي «تحدّث»، ومتى يرجع لك في المراجعة.
import { h } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { today, daysBetween } from '../core/date.js';
import { arSpan } from '../core/time.js';
import { mistakeText, openMistakes, dueMistakes, removeMistake } from '../engine/mistakes.js';
import { mistakeLines, mistakeIcon } from '../ui/mistakeCard.js';
import { icon } from '../ui/icons.js';
import { pageHeader, emptyState, toast } from '../ui/components.js';

const ui = { tab: 'open' };
const count = (n) => (n === 1 ? 'غلطة' : n === 2 ? 'غلطتين' : n <= 10 ? `${n} غلطات` : `${n} غلطة`);

export default {
  id: 'mistakes',
  path: '/mistakes',
  title: 'دفتر أخطائك',
  nav: { label: 'دفتر أخطائك', icon: 'pen', order: 4.7, href: '/mistakes' },
  render(ctx) {
    const s = getState();
    const day = today();
    const open = openMistakes(s);
    const due = dueMistakes(s, day).length;
    const done = s.mistakes.filter((m) => m.done && mistakeText(m));
    if (!open.length && !done.length) {
      return h('div', { class: 'page' }, pageHeader('دفتر أخطائك'),
        emptyState('pen', 'دفترك فاضي', 'إذا غلطت في درس قواعد أو في «تحدّث»، تنكتب الغلطة هنا وترجع لك سؤالاً بعد يوم',
          h('div', { class: 'row-center gap wrap' },
            h('a', { class: 'btn btn-primary', href: '#/grammar' }, 'القواعد'),
            h('a', { class: 'btn btn-ghost', href: '#/voice' }, 'تحدّث'))));
    }

    const when = (m) => (m.done ? 'ضبطتها' : m.due <= day ? 'موعدها اليوم' : `ترجع بعد ${arSpan(daysBetween(day, m.due))}`);
    const card = (m) => {
      const t = mistakeText(m);
      return h('li', { class: 'mistake' },
        h('div', { class: 'mistake-top' },
          h('span', { class: 'row gap-sm' }, mistakeIcon(m), m.src === 'grammar' ? h('a', { href: `#/grammar/${m.lesson}`, class: 'link' }, t.from) : h('span', null, t.from ? `تحدّث: ${t.from}` : 'تحدّث')),
          h('span', { class: `mistake-when ${m.done ? 'done' : ''}` }, when(m)),
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'احذفها من الدفتر', title: 'احذفها من الدفتر', onClick: () => { update((x) => removeMistake(x, m.id)); toast('انحذفت من الدفتر'); ctx.refresh(); } }, icon('trash', 16))),
        h('div', { class: 'gr-err flat' }, mistakeLines(t)));
    };

    if (ui.tab === 'done' && !done.length) ui.tab = 'open';
    const list = ui.tab === 'done' ? done : open;
    const tab = (id, label, n) => h('button', { class: `tab ${ui.tab === id ? 'active' : ''}`, role: 'tab', 'aria-selected': String(ui.tab === id), onClick: () => { ui.tab = id; ctx.refresh(); } }, label, h('small', { class: 'tab-count' }, n));

    return h('div', { class: 'page mistakes-page' },
      pageHeader('دفتر أخطائك', due ? `${count(due)} موعدها اليوم. تجيك داخل جلسة المراجعة، أو تمرّن عليها هنا` : 'ترجع لك في المراجعة بعد يوم، ثم 3، ثم 7، ثم 21. أربع مرات صح وتطلع من الدفتر',
        open.length ? h('a', { class: 'btn btn-primary', href: '#/review?mode=mistakes' }, 'تمرّن عليها') : null),
      done.length ? h('div', { class: 'tabs', role: 'tablist' }, tab('open', 'باقي', open.length), tab('done', 'ضبطتها', done.length)) : null,
      list.length ? h('ul', { class: 'mistake-list card' }, list.map(card)) : emptyState('check', 'ضبطت كل أخطائك', 'أي غلطة جديدة تنكتب هنا'));
  },
};
