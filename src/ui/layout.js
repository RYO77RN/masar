// الهيكل العام: شريط جانبي (سطح المكتب) + شريط سفلي (الجوال) + شريط علوي للنقاط والستريك.
import { h } from '../core/dom.js';
import { icon } from './icons.js';
import { art, sectionArt } from './art.js';
import { getState, subscribe } from '../core/store.js';
import { displayStreak } from '../engine/economy.js';
import { today } from '../core/date.js';
import { APP } from '../config.js';
import { levelBadge, pageEnd } from './components.js';
import { createAudioDock } from './audioDock.js';
import { calm } from './motion.js';

let shell;
let viewEl;
let topStats;
let navLinks = [];
let moreBtnEl = null;
let moreHrefs = [];

export function createShell(features) {
  const items = features.filter((f) => f.nav).sort((a, b) => a.nav.order - b.nav.order);

  const link = (f, cls) => {
    const a = h('a', { href: '#' + f.nav.href, class: cls, 'data-href': f.nav.href },
      sectionArt(f.nav.href) ? art(sectionArt(f.nav.href), f.nav.icon, 20, 'eager') : icon(f.nav.icon, 20),
      h('span', { class: 'nav-label' }, (cls === 'bottom-item' && f.nav.short) || f.nav.label),
      f.nav.badge ? h('span', { class: 'nav-badge', 'data-badge': f.id, hidden: true }) : null,
      f.nav.soon ? h('span', { class: 'soon' }, 'قريباً') : null);
    navLinks.push(a);
    return a;
  };

  const sidebar = h('nav', { class: 'sidebar', 'aria-label': 'التنقل' },
    h('a', { class: 'brand', href: '#/' },
      h('img', { class: 'brand-mark', src: 'assets/icons/icon-180.png', width: 36, height: 36, alt: '' }),
      h('span', { class: 'brand-text' }, h('strong', null, APP.name), h('small', { class: 'en', dir: 'ltr' }, APP.nameEn))),
    h('div', { class: 'nav-list' }, items.map((f, i) => [
      f.nav.order >= 5 && items[i - 1]?.nav.order < 5 ? h('div', { class: 'nav-group' }, 'استخدم ما تعلّمته') : null,
      f.nav.order >= 10 && items[i - 1]?.nav.order < 10 ? h('div', { class: 'nav-group' }, 'حسابك') : null,
      link(f, 'nav-item')])),
    h('div', { class: 'sidebar-foot muted' }, h('p', null, 'تقدّمك محفوظ على جهازك فقط')));

  topStats = h('div', { class: 'top-stats' });
  const topbar = h('header', { class: 'topbar' },
    h('a', { class: 'brand brand-mobile', href: '#/' }, h('img', { class: 'brand-mark', src: 'assets/icons/icon-180.png', width: 36, height: 36, alt: '' }), h('strong', null, APP.name)),
    h('div', { class: 'top-spacer' }),
    topStats);

  viewEl = h('main', { class: 'view', id: 'view', tabindex: '-1' });
  // الجوال: أهم الصفحات في الشريط السفلي، والباقي في قائمة "المزيد"
  const rest = items.filter((f) => !f.nav.mobile);
  const moreSheet = h('div', { class: 'more-sheet', hidden: true, onClick: (e) => { if (e.target === moreSheet || e.target.closest('a')) closeMore(); } },
    h('div', { class: 'more-panel' }, rest.map((f) => link(f, 'nav-item'))));
  const moreBtn = h('button', { class: 'bottom-item more-btn', type: 'button', 'aria-label': 'المزيد', 'aria-expanded': 'false', onClick: () => (moreSheet.hidden || moreSheet.classList.contains('closing') ? openMore() : closeMore()) },
    art('more', 'menu', 20, 'eager'), h('span', { class: 'nav-label' }, 'المزيد'),
    rest.some((f) => f.nav.badge) ? h('span', { class: 'more-dot', 'data-badge': 'more', hidden: true }) : null);
  let closing = 0;
  function openMore() { clearTimeout(closing); moreSheet.classList.remove('closing'); moreSheet.hidden = false; moreBtn.setAttribute('aria-expanded', 'true'); }
  function closeMore() {
    if (moreSheet.hidden || moreSheet.classList.contains('closing')) return;
    moreBtn.setAttribute('aria-expanded', 'false');
    moreSheet.classList.add('closing'); // تنزل ثم تختفي
    closing = setTimeout(() => { moreSheet.hidden = true; moreSheet.classList.remove('closing'); }, calm() ? 0 : 200);
  }
  addEventListener('hashchange', closeMore);
  moreBtnEl = moreBtn;
  moreHrefs = rest.map((f) => f.nav.href);
  const bottom = h('nav', { class: 'bottom-nav', 'aria-label': 'التنقل السفلي' },
    items.filter((f) => f.nav.mobile).map((f) => link(f, 'bottom-item')), moreBtn);

  shell = h('div', { class: 'shell' }, sidebar, h('div', { class: 'main-col' }, topbar, viewEl, pageEnd(), createAudioDock()), moreSheet, bottom);
  subscribe(refreshTop);
  refreshTop();
  return shell;
}

export const getViewEl = () => viewEl;

export function setChrome(on, session = false) {
  shell?.classList.toggle('no-chrome', !on);
  shell?.classList.toggle('in-session', session);
}

export function setActive(path) {
  const first = '/' + (path.split('/')[1] || '');
  const base = first === '/test' ? '/path' : first; // الاختبارات جزء من المسار
  for (const a of navLinks) {
    const href = a.dataset.href;
    a.classList.toggle('active', href === '/' ? path === '/' : base === href);
  }
  moreBtnEl?.classList.toggle('active', moreHrefs.includes(base));
}

let shown = null; // آخر نقاط وستريك ظهرت، فالعدّاد ينط لما يزيد

function refreshTop() {
  const s = getState();
  if (!s || !topStats) return;
  const streak = displayStreak(s, today());
  const goalDone = s.economy.lastGoalDay === today();
  const unread = s.reports.filter((r) => !r.read).length;
  const up = (k, v) => (shown && v > shown[k] ? 'bump' : '');
  const now = { streak, points: s.economy.points };
  topStats.replaceChildren(
    levelBadge(s.profile.level),
    h('a', { class: `pill pill-streak ${goalDone ? 'lit' : ''} ${up('streak', streak)}`, href: '#/', title: goalDone ? 'حققت هدف اليوم' : 'أكمل هدف اليوم لتزيد الستريك' },
      icon('flame', 16), h('span', null, streak),
      s.economy.freezes ? h('span', { class: 'freeze-dot', title: `${s.economy.freezes} تجميد` }, icon('snow', 12)) : null),
    h('a', { class: `pill pill-points ${up('points', now.points)}`, href: '#/shop', title: 'نقاطك، تصرفها في المتجر' }, icon('gem', 16), h('span', null, s.economy.points)),
    h('a', { class: 'pill pill-bell', href: '#/reports', title: 'التقارير', 'aria-label': `التقارير${unread ? ` (${unread} جديد)` : ''}` },
      icon('bell', 16), unread ? h('span', { class: 'dot' }, unread) : null));
  shown = now;
  for (const b of document.querySelectorAll('[data-badge="reports"], [data-badge="more"]')) {
    b.hidden = !unread;
    b.textContent = unread;
  }
}
