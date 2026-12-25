// مستكشف الكلمات: تصفّح حسب المستوى والحالة، ابحث، استمع، وشوف حالة ذاكرتك لكل كلمة.
import { h, en, replace } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { relativeDue, formatDate } from '../core/date.js';
import { pct } from '../core/util.js';
import { lexicon, POS_LABELS, TOPIC_LABELS } from '../data/lexicon.js';
import { LEVELS } from '../data/levels.js';
import { schedulerFor, cardStatus, STATUS_LABELS, isLeech } from '../engine/scheduler.js';
import { queueWord } from '../engine/session.js';
import { isWordOpen, unitOf, isLevelOpen, currentUnit } from '../engine/path.js';
import { icon } from '../ui/icons.js';
import { pageHeader, levelBadge, chip, speakButton, modal, toast, progressBar } from '../ui/components.js';

const FILTERS = [
  ['all', 'الكل'], ['new', 'جديدة'], ['learning', 'قيد التعلّم'], ['review', 'تتثبّت'], ['mastered', 'متقنة'], ['leech', 'عنيدة'],
];

function wordDetail(entry) {
  const s = getState();
  const c = s.cards[entry.id];
  const fsrs = schedulerFor(s);
  const status = cardStatus(c);
  const rows = c?.reps ? [
    ['احتمالية التذكّر الآن', pct(fsrs.currentR(c))],
    ['الثبات (Stability)', `${c.s.toFixed(1)} يوم`],
    ['الصعوبة (Difficulty)', `${c.d.toFixed(1)} / 10`],
    ['المراجعة القادمة', relativeDue(c.due)],
    ['مرات المراجعة', c.reps],
    ['صح / خطأ', `${c.oks || 0} / ${c.fails || 0}`],
    ['مرات النسيان', c.lapses],
    ['أول مرة', c.seen ? formatDate(c.seen) : '—'],
  ] : [];
  const u = unitOf(entry.id);
  modal({
    title: 'تفاصيل الكلمة',
    body: h('div', { class: 'word-detail' },
      h('div', { class: 'word-big' }, en(entry.w), speakButton(entry.w, { pos: entry.pos, size: 22 })),
      h('div', { class: 'row gap-sm center' }, levelBadge(entry.level), chip(POS_LABELS[entry.pos] || entry.pos), chip(TOPIC_LABELS[entry.topic] || entry.topic), chip(STATUS_LABELS[status], status)),
      h('div', { class: 'meaning' }, entry.ar),
      entry.ex ? h('div', { class: 'example-row' }, en(entry.ex, 'example'), speakButton(entry.ex)) : null,
      rows.length ? h('dl', { class: 'kv' }, rows.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])) :
        h('p', { class: 'muted' }, c?.queued ? 'الكلمة في طابور التعلّم، ستظهر في جلستك القادمة.' : u ? `دورها في الوحدة ${u.n} من ${u.level}: ${u.title}` : 'لم تتعلّم هذه الكلمة بعد.')),
    actions: !c?.reps && !c?.queued ? [{
      label: 'أضفها لجلستي القادمة', kind: 'btn-primary',
      onClick: () => { update((st) => queueWord(st, entry.id)); toast('أُضيفت، ستظهر في جلستك القادمة', 'good'); },
    }] : [],
  });
}

export default {
  id: 'words',
  path: '/words',
  title: 'الكلمات',
  nav: { label: 'الكلمات', icon: 'list', order: 4, href: '/words' },
  render(ctx) {
    const s = getState();
    let level = ctx.query.level || s.profile.level;
    let filter = 'all';
    let q = '';
    const PAGE = 200;
    let limit = PAGE;
    const fsrs = schedulerFor(s);
    const listEl = h('div', { class: 'word-table' });
    const tabs = h('div', { class: 'tabs' });
    const chips = h('div', { class: 'chips' });

    const renderTabs = () => {
      tabs.replaceChildren(...LEVELS.map((l) => h('button', { class: `tab ${l.id === level ? 'active' : ''}`, onClick: () => { level = l.id; renderAll(); } },
        l.id, isLevelOpen(getState(), l.id) ? h('small', null, ` ${lexicon.levels[l.id].length}`) : icon('lock', 14))));
      chips.replaceChildren(...FILTERS.map(([k, label]) => h('button', { class: `chip-btn ${filter === k ? 'on' : ''}`, onClick: () => { filter = k; renderAll(); } }, label)));
    };

    const renderList = () => {
      const st = getState();
      const query = q.toLowerCase();
      // بدون بحث نعرض ما انفتح في المسار فقط؛ البحث قاموس يشمل كل شيء
      const pool = query ? lexicon.all() : lexicon.byLevel(level);
      const shut = query ? 0 : pool.filter((e) => !isWordOpen(st, e.id)).length;
      let rows = pool.filter((e) => {
        if (!query && !isWordOpen(st, e.id)) return false;
        if (query && !(e.w.toLowerCase().includes(query) || e.ar.includes(q))) return false;
        const c = st.cards[e.id];
        if (filter === 'all') return true;
        if (filter === 'leech') return isLeech(c);
        return cardStatus(c) === filter;
      });
      const total = rows.length;
      rows = rows.slice(0, limit);
      const rest = total - rows.length;
      const more = rest > 0
        ? h('button', { class: 'btn btn-ghost more-words', onClick: () => { limit += PAGE; renderList(); } },
          `عرض ${Math.min(PAGE, rest)} كلمة أخرى (باقي ${rest})`)
        : null;
      replace(listEl,
        h('div', { class: 'muted small' }, `${total} كلمة${query ? ' (بحث في كل المستويات)' : shut ? ' مفتوحة لك' : ''}${rest > 0 ? `، معروض ${rows.length}` : ''}`),
        ...rows.map((e) => {
          const c = st.cards[e.id];
          const status = cardStatus(c);
          const r = c?.reps ? fsrs.currentR(c) : null;
          return h('button', { class: 'word-row', onClick: () => wordDetail(e) },
            h('span', { class: 'w' }, en(e.w)),
            speakButton(e.w, { pos: e.pos }),
            h('span', { class: 'ar' }, e.ar),
            h('span', { class: 'pos muted small' }, POS_LABELS[e.pos] || e.pos),
            h('span', { class: 'r' }, r == null ? (c?.queued ? chip('في الطابور', 'brand') : '') : progressBar(r, { kind: r < 0.7 ? 'bad' : r < 0.85 ? 'warn' : 'good' })),
            isWordOpen(st, e.id) ? chip(STATUS_LABELS[status], status) : h('span', { class: 'chip' }, icon('lock', 14), `الوحدة ${unitOf(e.id).n}`));
        }),
        more,
        shut ? h('a', { class: 'words-shut', href: `#/path?level=${level}` }, icon('lock', 18),
          h('span', { class: 'grow' }, h('strong', null, `${shut.toLocaleString('en')} كلمة تنفتح مع الوحدات الجاية`),
            h('small', { class: 'muted' }, isLevelOpen(st, level) && currentUnit(st)?.level === level ? `أنت في الوحدة ${currentUnit(st).n}` : 'كل مستوى ينفتح بعد اختبار اللي قبله')),
          icon('arrowLeft', 16)) : null);
    };

    const renderAll = () => { limit = PAGE; renderTabs(); renderList(); };
    const search = h('label', { class: 'search' }, icon('search', 16),
      h('input', { placeholder: 'ابحث بالعربي أو الإنجليزي', onInput: (e) => { q = e.target.value.trim(); limit = PAGE; renderList(); } }));

    renderAll();
    return h('div', { class: 'page' },
      pageHeader('الكلمات', `${lexicon.size.toLocaleString('en')} كلمة داخل التطبيق، تنفتح لك بترتيب المسار. اضغط أي كلمة لتشوف قوة ذاكرتك لها`, search),
      tabs, chips, listEl);
  },
};
