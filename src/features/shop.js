// المتجر: اصرف نقاطك — تجميد الستريك، معلومات، فتح القصص والألعاب.
import { h, mixed } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { formatShort } from '../core/date.js';
import { ECONOMY } from '../config.js';
import { TIPS } from '../data/tips.js';
import { showTip } from './tips.js';
import { STORIES } from '../data/stories.js';
import { buyFreeze, spend, ownsSkin } from '../engine/economy.js';
import { SKINS } from '../data/skins.js';
import { icon } from '../ui/icons.js';
import { pageHeader, toast, chip } from '../ui/components.js';

export default {
  id: 'shop',
  path: '/shop',
  title: 'المتجر',
  nav: { label: 'المتجر', icon: 'bag', order: 11, href: '/shop' },
  render(ctx) {
    const s = getState();
    const e = s.economy;
    const lockedStories = STORIES.filter((st) => !st.free && !e.unlocked.stories.includes(st.id)).length;
    const tipsLeft = TIPS.filter((t) => !e.tips.includes(t.id));

    const item = ({ ic, title, desc, price, action, disabled, note }) => h('div', { class: 'shop-item card' },
      h('div', { class: 'shop-icon' }, icon(ic, 26)),
      h('div', { class: 'grow' }, h('h3', null, title), h('p', { class: 'muted small' }, desc), note ? h('small', { class: 'muted' }, note) : null),
      h('button', { class: 'btn btn-primary', disabled, onClick: action }, icon('gem', 14), price));

    const lockedSkins = SKINS.filter((x) => !ownsSkin(s, x));
    const items = [
      h('a', { class: 'shop-item card link-card', href: '#/looks' },
        h('div', { class: 'shop-icon' }, icon('palette', 26)),
        h('div', { class: 'grow' }, h('h3', null, 'أشكال الواجهة'), h('p', { class: 'muted small' }, lockedSkins.length
          ? `كرتون، سبورة، ليل البر وغيرها، من ${Math.min(...lockedSkins.map((x) => x.price))} نقطة. جرّب أي شكل قبل ما تفتحه` : 'كل الأشكال مفتوحة عندك')),
        icon('arrowLeft', 18)),
      item({
        ic: 'snow', title: 'تجميد الستريك', price: ECONOMY.spend.streakFreeze,
        desc: 'إذا فاتك يوم، يُستخدم تلقائياً ويحمي سلسلتك من الانقطاع.',
        note: `عندك ${e.freezes} من ${ECONOMY.maxFreezes}`,
        disabled: e.freezes >= ECONOMY.maxFreezes,
        action: () => {
          const r = update((x) => buyFreeze(x));
          if (r.ok) { toast('اشتريت تجميد ستريك', 'good'); ctx.refresh(); } else toast(r.reason, 'warn');
        },
      }),
      item({
        ic: 'bulb', title: 'معلومة عشوائية', price: ECONOMY.spend.tip,
        desc: 'افتح فائدة لغوية مفاجئة، أو اختر المعلومة اللي تبيها من «المعلومات».',
        note: `متبقي ${tipsLeft.length} من ${TIPS.length}`,
        disabled: !tipsLeft.length,
        action: () => {
          const tip = tipsLeft[Math.floor(Math.random() * tipsLeft.length)];
          const ok = update((x) => { if (!spend(x, ECONOMY.spend.tip, `معلومة: ${tip.title}`)) return false; x.economy.tips.push(tip.id); return true; });
          if (!ok) { toast('نقاطك لا تكفي', 'warn'); return; }
          showTip(tip);
          ctx.refresh();
        },
      }),
      h('a', { class: 'shop-item card link-card', href: '#/stories' },
        h('div', { class: 'shop-icon' }, icon('book', 26)),
        h('div', { class: 'grow' }, h('h3', null, 'افتح القصص'), h('p', { class: 'muted small' }, lockedStories ? `${lockedStories} ${lockedStories > 10 ? 'قصة مقفلة' : 'قصص مقفلة'}، من 30 إلى 80 نقطة حسب المستوى` : 'كل القصص مفتوحة عندك')),
        icon('arrowLeft', 18)),
      h('a', { class: 'shop-item card link-card', href: '#/games' },
        h('div', { class: 'shop-icon' }, icon('game', 26)),
        h('div', { class: 'grow' }, h('h3', null, 'الألعاب'), h('p', { class: 'muted small' }, `لعبتان مجانيتان، والباقي ينفتح بنقاطك (من ${ECONOMY.spend.unlockSentence} إلى ${ECONOMY.spend.unlockSearch}). واللعب الإضافي بـ ${ECONOMY.spend.extraGame} نقاط.`)),
        icon('arrowLeft', 18)),
    ];

    const earn = h('div', { class: 'card earn' },
      h('h2', null, 'كيف تكسب النقاط؟'),
      h('ul', { class: 'earn-list' },
        h('li', null, h('span', null, 'إجابة صحيحة'), chip(`+${ECONOMY.earn.correct}`, 'good')),
        h('li', null, h('span', null, 'إجابة صحيحة بالكتابة'), chip(`+${ECONOMY.earn.correctProduction}`, 'good')),
        h('li', null, h('span', null, 'كل 5 إجابات صحيحة متتالية'), chip(`+${ECONOMY.earn.combo}`, 'good')),
        h('li', null, h('span', null, 'إكمال جلسة (10 أسئلة فأكثر)'), chip(`+${ECONOMY.earn.sessionComplete}`, 'good')),
        h('li', null, h('span', null, 'جلسة بدون أخطاء'), chip(`+${ECONOMY.earn.perfectSession}`, 'good')),
        h('li', null, h('span', null, 'تحقيق هدف اليوم (الستريك)'), chip(`+${ECONOMY.earn.streakBase} + طول الستريك`, 'good')),
        h('li', null, h('span', null, 'إنجازات الستريك (3، 7، 14، 30، 60، 100 يوم)'), chip('حتى +1000', 'good')),
        h('li', null, h('span', null, 'إنهاء قصة واختبارها'), chip(`+${ECONOMY.earn.storyComplete}`, 'good')),
        h('li', null, h('span', null, 'إنهاء قصة كتبها Gemini'), chip(`+${ECONOMY.earn.aiStory}`, 'good')),
        h('li', null, h('span', null, 'إنهاء محادثة موجّهة'), chip(`حتى +${ECONOMY.earn.dialogueComplete + 2 * ECONOMY.earn.dialogueStar}`, 'good')),
        h('li', null, h('span', null, 'كل رد في «تحدّث» (3 كلمات فأكثر)'), chip(`+${ECONOMY.earn.voiceTurn}`, 'good')),
        h('li', null, h('span', null, 'كل 5 دقائق استماع للبودكاست'), chip(`+${ECONOMY.earn.listen5}`, 'good'))));

    const myTips = TIPS.filter((t) => e.tips.includes(t.id));
    const tipsBox = h('div', { class: 'card' },
      h('div', { class: 'card-head' }, h('h2', null, icon('bulb', 18), 'معلوماتي'), h('a', { class: 'link', href: '#/tips' }, `كل المعلومات (${myTips.length}/${TIPS.length})`)),
      myTips.length
        ? h('div', { class: 'chips' }, myTips.slice(-8).reverse().map((t) => h('button', { class: 'chip-btn', onClick: () => showTip(t) }, mixed(t.title))))
        : h('p', { class: 'muted small' }, 'ما فتحت معلومات بعد. كل يوم وحدة مجانية في «المعلومات».'),
      h('a', { class: 'btn btn-soft btn-sm', href: '#/tips' }, icon('bulb', 14), 'افتح مكتبة المعلومات'));

    const ledger = h('div', { class: 'card' },
      h('h2', null, 'سجل النقاط'),
      h('ul', { class: 'ledger' }, [...e.ledger].reverse().slice(0, 25).map((l) => h('li', null,
        h('span', null, mixed(l.reason)), h('small', { class: 'muted' }, formatShort(l.at)),
        l.amount ? h('strong', { class: l.amount > 0 ? 'good-text' : 'bad-text' }, `${l.amount > 0 ? '+' : ''}${l.amount}`) : h('span')))));

    return h('div', { class: 'page' },
      pageHeader('المتجر', 'اصرف نقاطك على ما يساعدك تتعلم أكثر.', h('div', { class: 'balance' }, icon('gem', 22), h('strong', null, e.points), h('span', null, 'نقطة'))),
      h('div', { class: 'shop-grid' }, items),
      h('div', { class: 'grid-2' }, earn, h('div', { class: 'stack' }, tipsBox, ledger)));
  },
};
