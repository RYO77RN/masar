// قسم «البودكاست»: صوت فقط وبدون موسيقى. برامج، وكتب مسموعة، والحلقات المحفوظة على الجهاز، وجمل ألعاب (وفيها لقطات من يوتيوب بمشغّله الظاهر).
import { h, en, replace } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { navigate } from '../core/router.js';
import { mins, minutesLabel, megabytes } from '../core/time.js';
import { LEVELS } from '../data/levels.js';
import { FEEDS, SHOWS, feedById, loadEpisodes } from '../data/feeds.js';
import { AUDIOBOOKS } from '../data/audiobooks.js';
import { LISTEN_TIPS } from '../data/listenTips.js';
import { lexicon, POS_LABELS } from '../data/lexicon.js';
import { queueWord } from '../engine/session.js';
import { audio } from '../services/audio.js';
import { downloads } from '../services/downloads.js';
import { listenToday } from '../services/listening.js';
import { icon } from '../ui/icons.js';
import { pageHeader, levelBadge, chip, speakButton, toast, emptyState } from '../ui/components.js';
import { downloadControl, startDownload } from '../ui/downloadControl.js';
import { linesTab } from './gameLines.js';

export { listenToday };

const PAGE = 30;
const ui = { level: null, tab: 'shows' };
const dateFmt = new Intl.DateTimeFormat('ar-u-nu-latn-ca-gregory', { day: 'numeric', month: 'short', year: 'numeric' });
const episodeDate = (d) => dateFmt.format(new Date(`${d}T12:00:00`));

/** سمعت كلمة؟ ابحث عنها وأضفها للمراجعة بدون ما تطلع من الصفحة */
function wordLookup() {
  const out = h('div', { class: 'word-out' });
  const input = h('input', { class: 'input', dir: 'ltr', autocomplete: 'off', 'aria-label': 'كلمة سمعتها' });
  const run = () => {
    const w = input.value.trim().toLowerCase();
    if (!w) return;
    const e = lexicon.lookup(w);
    if (!e) { replace(out, h('span', { class: 'muted small' }, `«${w}» ليست في معجم مسار. جرّب صيغتها الأساسية، مثل go بدل went`)); return; }
    const card = getState().cards[e.id];
    replace(out,
      h('div', { class: 'row gap-sm wrap' }, en(e.w, 'pop-word'), speakButton(e.w, { pos: e.pos, size: 16 }), levelBadge(e.level), chip(POS_LABELS[e.pos] || e.pos), h('strong', null, e.ar)),
      card?.reps || card?.queued ? chip('في مراجعتك', 'good') : h('button', { class: 'btn btn-sm btn-ghost', type: 'button', onClick: () => {
        update((x) => queueWord(x, e.id));
        toast(`أُضيفت «${e.w}» لجلستك القادمة`, 'good');
        run();
      } }, 'أضفها للمراجعة'));
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
  return h('section', { class: 'card' },
    h('h2', null, 'سمعت كلمة ما تعرفها؟'),
    h('div', { class: 'row gap-sm' }, input, h('button', { class: 'btn btn-ghost', type: 'button', onClick: run }, 'ابحث')), out);
}

function episodeRow(show, ep, queue) {
  const L = getState().listening;
  const playBtn = h('button', { class: 'pod-ctrl', type: 'button' });
  const row = h('div', { class: 'ep' }, playBtn,
    h('div', { class: 'grow' },
      h('button', { class: 'ep-title block', type: 'button', lang: 'en', onClick: () => audio.play(show, ep, queue) }, ep.t),
      ep.x ? h('div', { class: 'ep-desc', lang: 'en' }, ep.x) : null,
      h('div', { class: 'row wrap' }, ep.d ? chip(episodeDate(ep.d)) : null, chip(minutesLabel(ep.s)),
        L.heard[ep.u] ? chip('سمعتها', 'good') : L.pos[ep.u] ? chip(`وصلت ${mins(L.pos[ep.u])} د`, 'warn') : null)),
    show.download ? h('div', { class: 'ep-side' }, downloadControl(show, ep)) : h('span'));
  playBtn.addEventListener('click', () => (audio.ep?.u === ep.u && !audio.error ? audio.toggle() : audio.play(show, ep, queue)));
  let state = null;
  row.sync = () => {
    const mine = audio.ep?.u === ep.u;
    const next = mine && audio.playing ? 'pause' : 'play';
    row.classList.toggle('on', mine);
    if (state === next) return;
    state = next;
    playBtn.replaceChildren(icon(next, 18));
    playBtn.setAttribute('aria-label', `${next === 'pause' ? 'أوقف' : 'شغّل'} ${ep.t}`);
  };
  row.sync();
  return row;
}

/** مبتدئ وما يلقى برامج كثيرة على مستواه؟ قصص مسار كلها مقروءة بصوت طبيعي */
const storiesLink = (level) => (['A1', 'A2'].includes(level) ? h('a', { class: 'card link-card across', href: '#/stories' },
  h('div', { class: 'grow' }, h('h3', null, 'قصص مسار تُسمع بعد'), h('p', { class: 'muted small' }, `كل قصص وكتب مستوى ${level} مقروءة بصوت واضح وهادئ، والنص قدامك`)), icon('arrowLeft', 18)) : null);

const audioShow = (f) => h('a', { class: 'show-row', href: `#/podcasts/show/${f.id}`, style: { color: 'inherit' } },
  h('h3', null, en(f.name)),
  h('div', { class: 'show-levels' }, f.levels.map((l) => levelBadge(l))),
  h('p', null, f.descAr),
  h('div', { class: 'meta row wrap' }, chip(f.book ? h('bdi', { dir: 'rtl' }, f.author) : f.by), f.len ? chip(f.len) : null, chip(`لهجة ${f.accent}`), f.download ? chip('قابل للتحميل', 'good') : null));

/** قائمة الحلقات المحفوظة على الجهاز */
function savedSection(ctx) {
  const box = h('section', { class: 'card' });
  let rows = [];
  const draw = () => {
    const all = downloads.list();
    if (!all.length) {
      rows = [];
      replace(box, emptyState('download', 'ما حمّلت حلقات بعد', 'افتح برنامجاً مكتوب عليه «قابل للتحميل» واضغط حمّل، وتسمع الحلقة بعدها بدون نت'));
      return;
    }
    const byShow = Map.groupBy ? Map.groupBy(all, (m) => m.show) : all.reduce((m, x) => m.set(x.show, [...(m.get(x.show) || []), x]), new Map());
    rows = [];
    replace(box, h('div', { class: 'card-head' }, h('h2', null, 'محفوظة على جهازك'), h('small', { class: 'muted' }, `${all.length} حلقة، `, h('bdi', { dir: 'ltr' }, megabytes(downloads.totalSize())))),
      [...byShow].map(([id, list]) => {
        const show = feedById(id) || { id, name: list[0].name, by: list[0].by, download: true, site: '#/podcasts' };
        const eps = list.map((m) => ({ u: m.url, t: m.title, d: m.date, s: m.secs, b: m.size, k: m.skip }));
        return h('div', { class: 'ep-list' }, h('h3', { style: { margin: '12px 0 4px' } }, en(show.name)), eps.map((e) => { const r = episodeRow(show, e, eps); rows.push(r); return r; }));
      }));
  };
  draw();
  downloads.ready.then(draw);
  let n = downloads.list().length;
  ctx.onCleanup(downloads.onChange(() => { const m = downloads.list().length; if (m !== n) { n = m; draw(); } }));
  ctx.onCleanup(audio.onChange(() => rows.forEach((r) => r.sync())));
  return box;
}

function recentCard(ctx) {
  const recent = getState().listening.recent.filter((r) => r.audio && feedById(r.show)).slice(0, 6);
  if (!recent.length) return null;
  const open = async (r) => {
    const show = feedById(r.show);
    if (!show) return;
    const eps = await loadEpisodes(show.id).catch(() => []);
    audio.play(show, eps.find((e) => e.u === r.audio) || { u: r.audio, t: r.title, d: r.date, s: r.secs }, eps);
  };
  return h('section', { class: 'card' },
    h('h2', null, 'آخر ما سمعت'),
    h('ul', { class: 'recent-list' }, recent.map((r) => h('li', null,
      h('button', { class: 'link', type: 'button', dir: 'auto', onClick: () => open(r) }, r.title),
      h('small', { class: 'muted' }, 'من ', h('bdi', { dir: 'ltr' }, feedById(r.show).name))))));
}

const credits = () => h('section', { class: 'card pod-credits' },
  h('h2', null, 'أصحاب المحتوى'),
  h('p', { class: 'small muted' }, 'كل حلقة ملك من صنعها. القابل للتحميل من VOA Learning English ومن كتب LibriVox، لأن أصحابها يسمحون بإعادة استخدامها. غيرها يُسمع مباشرة من خادم صاحبه، ومسار ما يحفظ منه نسخة.'),
  h('div', { class: 'pod-credit-list' }, [...new Map(FEEDS.map((f) => [f.by, { by: f.by, href: f.site }])).values()]
    .map((c) => h('a', { class: 'chip-link', href: c.href, target: '_blank', rel: 'noopener', dir: 'ltr' }, c.by))));

const page = {
  id: 'podcasts',
  path: '/podcasts',
  title: 'البودكاست',
  nav: { label: 'البودكاست', icon: 'headphones', order: 6, href: '/podcasts' },
  render(ctx, lines = false) {
    const s = getState();
    ui.level ??= s.profile.level;
    const current = lines ? 'lines' : ui.tab;
    const tab = (id, label, small) => h('button', { class: `tab ${current === id ? 'active' : ''}`, role: 'tab', type: 'button', 'aria-selected': String(current === id),
      onClick: () => {
        if (id === 'lines') { navigate('/podcasts/lines'); return; }
        ui.tab = id;
        if (lines) navigate('/podcasts'); else ctx.refresh();
      } }, label, small);
    const savedCount = h('small', null, downloads.list().length || '');
    ctx.onCleanup(downloads.onChange(() => { savedCount.textContent = downloads.list().length || ''; }));
    const levels = h('div', { class: 'chips', role: 'group', 'aria-label': 'المستوى' }, LEVELS.map((l) => h('button', {
      class: `chip-btn ${ui.level === l.id ? 'on' : ''}`, type: 'button', 'aria-pressed': String(ui.level === l.id), onClick: () => { ui.level = l.id; ctx.refresh(); },
    }, h('span', { class: 'en' }, l.id), l.id === s.profile.level ? 'مستواك' : null)));
    const listened = mins(listenToday(s));

    const head = [
      pageHeader('البودكاست', listened ? `استمعت اليوم ${listened} دقيقة` : 'كل 5 دقائق استماع تكسبك نقاطاً'),
      h('div', { class: 'tabs', role: 'tablist' }, tab('shows', 'برامج'), tab('lines', 'جمل ألعاب'), tab('books', 'كتب مسموعة'), tab('saved', 'تنزيلاتي', savedCount)),
    ];
    if (lines) return h('div', { class: 'page podcasts' }, head, linesTab());

    const body = ui.tab === 'saved' ? [savedSection(ctx)] : [
      levels,
      h('div', { class: 'show-list' }, (ui.tab === 'books' ? AUDIOBOOKS : SHOWS).filter((f) => f.levels.includes(ui.level)).map(audioShow)),
      storiesLink(ui.level),
    ];
    const tips = LISTEN_TIPS[ui.level] || [];

    return h('div', { class: 'page podcasts' },
      head, body,
      h('div', { class: 'grid-2' },
        h('div', { class: 'stack' }, wordLookup(), recentCard(ctx)),
        tips.length ? h('section', { class: 'card' }, h('h2', null, `كيف تستمع في مستوى ${ui.level}`), h('ul', { class: 'listen-tips', style: { margin: 0 } }, tips.map((t) => h('li', null, t)))) : null),
      credits());
  },
};

const showPage = {
  id: 'podcast-show',
  path: '/podcasts/show/:id',
  title: 'برنامج',
  render(ctx) {
    const show = feedById(ctx.params.id);
    if (!show) return emptyState('headphones', 'البرنامج غير موجود', '', h('a', { class: 'btn btn-primary', href: '#/podcasts' }, 'كل البرامج'));
    const box = h('section', { class: 'card' }, h('p', { class: 'muted' }, 'يحمّل الحلقات…'));
    const st = { q: '', order: 'new', count: PAGE, all: [] }; // فصول الكتاب مرتبة من الأول أصلاً
    let rows = [];
    const draw = () => {
      const q = st.q.trim().toLowerCase();
      let list = q ? st.all.filter((e) => `${e.t} ${e.x}`.toLowerCase().includes(q)) : st.all;
      if (st.order === 'old') list = [...list].reverse();
      rows = list.slice(0, st.count).map((e) => episodeRow(show, e, list));
      replace(box,
        h('div', { class: 'card-head' }, h('h2', null, q ? 'نتائج البحث' : show.book ? 'الفصول' : 'الحلقات'), h('small', { class: 'muted' }, `${list.length} ${!show.book ? 'حلقة' : list.length > 10 ? 'فصلاً' : 'فصول'}`)),
        rows.length ? h('div', { class: 'ep-list' }, rows) : emptyState('search', 'ما فيه حلقة بهذا العنوان'),
        list.length > st.count ? h('div', { class: 'row-center', style: { paddingTop: '16px' } }, h('button', { class: 'btn btn-ghost', type: 'button', onClick: () => { st.count += PAGE; draw(); } }, 'المزيد من الحلقات')) : null);
    };
    loadEpisodes(show.id).then((all) => { st.all = all; draw(); })
      .catch(() => replace(box, emptyState('alert', 'تعذّر فتح قائمة الحلقات', 'افتح البرنامج مرة وأنت متصل، وبعدها تُحفظ القائمة')));
    ctx.onCleanup(audio.onChange(() => rows.forEach((r) => r.sync())));

    const orderBtn = h('button', { class: 'btn btn-ghost', type: 'button', onClick: () => { st.order = st.order === 'new' ? 'old' : 'new'; st.count = PAGE; orderBtn.textContent = st.order === 'new' ? 'الأحدث أولاً' : 'الأقدم أولاً'; draw(); } }, 'الأحدث أولاً');
    const getFive = async () => {
      const list = (st.order === 'old' ? [...st.all].reverse() : st.all).filter((e) => !downloads.has(e.u) && !downloads.progress(e.u)).slice(0, 5);
      if (!list.length) return;
      const res = await Promise.all(list.map((e) => startDownload(show, e)));
      const ok = res.filter((r) => r.ok).length;
      if (ok) toast(ok === 1 ? 'حُفظت حلقة واحدة' : `حُفظت ${ok} حلقات`, 'good');
    };

    return h('div', { class: 'page' },
      h('a', { href: '#/podcasts', class: 'link back' }, icon('arrowRight', 16), 'كل البرامج'),
      h('header', { class: 'page-head' },
        h('div', null,
          h('div', { class: 'row gap-sm wrap' }, show.levels.map((l) => levelBadge(l)), chip(show.kind), show.len ? chip(show.len) : null, chip(`لهجة ${show.accent}`)),
          h('h1', { style: { marginTop: '8px' } }, en(show.name)),
          h('p', { class: 'muted' }, show.descAr),
          h('p', { class: 'small' }, show.book ? ['تأليف ', h('bdi', { dir: 'rtl' }, show.author), '، قراءة ', h('bdi', null, show.reader), '، من '] : 'من إنتاج ', h('a', { class: 'pod-channel', href: show.site, target: '_blank', rel: 'noopener', dir: 'ltr' }, show.by))),
        show.download ? h('button', { class: 'btn btn-primary', type: 'button', onClick: getFive }, icon('download', 16), show.book ? 'حمّل 5 فصول' : 'حمّل 5 حلقات') : null),
      show.download ? null : h('div', { class: 'notice' }, icon('info', 16), 'هذا البرنامج للاستماع المباشر فقط من خادم صاحبه، لأن حقوق الحلقات له'),
      h('div', { class: 'row gap-sm wrap' },
        h('label', { class: 'search' }, icon('search', 16), h('input', { type: 'search', placeholder: 'بحث', 'aria-label': 'ابحث في الحلقات', onInput: (e) => { st.q = e.target.value; st.count = PAGE; draw(); } })), show.book ? null : orderBtn),
      box);
  },
};

/** «جمل ألعاب» لها رابطها، فالرجوع من أي عالم يوصل لتبويبها */
const linesPage = { id: 'podcast-lines', path: '/podcasts/lines', title: 'جمل ألعاب', render: (ctx) => page.render(ctx, true) };

export default [page, linesPage, showPage];
