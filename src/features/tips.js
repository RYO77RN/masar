// «المعلومات»: مكتبة الفوائد اللغوية — تصنيفات، تقدّمك، «معلومة اليوم» المجانية، وفتح معلومة محددة بالنقاط.
import { h, en, mixed } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { today } from '../core/date.js';
import { ECONOMY } from '../config.js';
import { TIPS, TIP_CATS, catLabel, tipById, tipOfDay } from '../data/tips.js';
import { spend } from '../engine/economy.js';
import { icon } from '../ui/icons.js';
import { pageHeader, chip, modal, speakButton, toast, progressBar } from '../ui/components.js';

export function showTip(tip) {
  modal({
    title: mixed(tip.title),
    body: h('div', { class: 'tip-modal' },
      chip(catLabel(tip.cat), 'brand'),
      h('p', { class: 'tip-text' }, mixed(tip.text)),
      tip.ex?.length ? h('ul', { class: 'tip-ex' }, tip.ex.map(([e, a]) => h('li', null,
        h('div', { class: 'row gap-sm' }, en(e, 'tip-en'), speakButton(e, { size: 16 })),
        h('small', { class: 'muted' }, a)))) : null),
    actions: [{ label: 'تمام', kind: 'btn-primary' }],
  });
}

/** معلومة اليوم: المختارة اليوم (إن فُتحت) أو المرشّحة */
export function dailyTip(s = getState()) {
  const t = s.economy.tipDay;
  if (t?.day === today()) return { tip: tipById(t.id), claimed: true };
  const tip = tipOfDay(s.economy.tips, today());
  return tip ? { tip, claimed: false } : null;
}

export function claimDailyTip() {
  const d = dailyTip();
  if (!d) return null;
  if (!d.claimed) {
    update((x) => {
      x.economy.tipDay = { day: today(), id: d.tip.id };
      if (!x.economy.tips.includes(d.tip.id)) x.economy.tips.push(d.tip.id);
    });
  }
  showTip(d.tip);
  return d.tip;
}

const ui = { cat: 'all' };

export default {
  id: 'tips',
  path: '/tips',
  title: 'المعلومات',
  render(ctx) {
    const s = getState();
    const mine = new Set(s.economy.tips);
    const daily = dailyTip(s);
    const list = TIPS.filter((t) => ui.cat === 'all' || t.cat === ui.cat);

    const buy = async (tip) => {
      const ok = update((x) => { if (!spend(x, ECONOMY.spend.tip, `معلومة: ${tip.title}`)) return false; x.economy.tips.push(tip.id); return true; });
      if (!ok) { toast(`تحتاج ${ECONOMY.spend.tip} نقاط، عندك ${getState().economy.points}.`, 'warn'); return; }
      showTip(tip);
      ctx.refresh();
    };

    const cats = h('div', { class: 'chips' },
      h('button', { class: `chip-btn ${ui.cat === 'all' ? 'on' : ''}`, onClick: () => { ui.cat = 'all'; ctx.refresh(); } }, `الكل (${mine.size}/${TIPS.length})`),
      TIP_CATS.map((c) => {
        const n = TIPS.filter((t) => t.cat === c.id);
        return h('button', { class: `chip-btn ${ui.cat === c.id ? 'on' : ''}`, onClick: () => { ui.cat = c.id; ctx.refresh(); } },
          `${c.label} (${n.filter((t) => mine.has(t.id)).length}/${n.length})`);
      }));

    const card = (t) => {
      const open = mine.has(t.id);
      return h('button', { class: `tip-card ${open ? '' : 'locked'}`, type: 'button', onClick: () => (open ? showTip(t) : buy(t)) },
        h('span', { class: 'tip-icon' }, icon(open ? 'bulb' : 'lock', 18)),
        h('span', { class: 'grow' },
          h('strong', null, mixed(t.title)),
          h('small', { class: 'muted' }, catLabel(t.cat))),
        open ? null : h('span', { class: 'pill' }, icon('gem', 12), ECONOMY.spend.tip));
    };

    return h('div', { class: 'page tips-page' },
      h('a', { href: '#/shop', class: 'link back' }, icon('arrowRight', 16), 'المتجر'),
      pageHeader('المعلومات', 'فوائد لغوية مختارة للمتعلم العربي: أخطاء نقع فيها، قواعد ببساطة، نطق، تعابير، وثقافة، مع أمثلة تسمعها.',
        chip(`فتحت ${mine.size} من ${TIPS.length}`, mine.size ? 'good' : 'soft')),
      progressBar(mine.size / TIPS.length, { kind: 'good', label: 'المعلومات المفتوحة' }),
      daily ? h('section', { class: 'card daily-tip' },
        h('div', { class: 'card-head' }, h('h2', null, 'معلومة اليوم مجاناً'), daily.claimed ? chip('فتحتها اليوم', 'good') : chip('جديدة', 'brand')),
        h('p', null, h('strong', null, mixed(daily.tip.title)), ' · ', h('span', { class: 'muted small' }, catLabel(daily.tip.cat))),
        h('button', { class: 'btn btn-primary btn-sm', onClick: () => { claimDailyTip(); ctx.refresh(); } }, daily.claimed ? 'اقرأها مرة ثانية' : 'افتحها مجاناً')) : null,
      cats,
      h('div', { class: 'tip-grid' }, list.map(card)),
      h('p', { class: 'muted small' }, `المعلومة المقفلة تُفتح بـ ${ECONOMY.spend.tip} نقاط، وكل يوم وحدة مجانية.`));
  },
};
