// الأشكال: اختر شكل الواجهة، أو جرّبه دقيقة، أو افتحه بنقاطك.
import { h, en } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { SKINS } from '../data/skins.js';
import { ownsSkin, buySkin } from '../engine/economy.js';
import { currentSkin, look } from '../services/look.js';
import { tap } from '../services/tap.js';
import { navigate } from '../core/router.js';
import { icon } from '../ui/icons.js';
import { pageHeader, toast, chip, confirmDialog } from '../ui/components.js';
import { tripScene, roadScene } from '../ui/trip.js';

/** معاينة صغيرة حية تقرأ رموز الشكل من skins.css */
function demo(skin) {
  const row = (a, b, c) => h('div', null, h('span', null, a), en(b), en(c));
  return h('div', { class: 'skin-demo', 'data-skin': skin.id, 'aria-hidden': 'true' },
    (skin.id === 'road' ? roadScene : tripScene)({ skin: skin.id, done: 0.58, goal: 1, demo: true })
      || h('div', { class: 'demo-sign' }, row('متوسط', 'Intermediate', '420'), row('فوق المتوسط', 'Upper', '1,180')),
    h('div', { class: 'demo-card' }, h('strong', null, 'جلسة اليوم'), h('small', null, '12 مراجعة و5 كلمات'), h('span', { class: 'demo-btn' }, 'ابدأ')),
    h('div', { class: 'demo-word' }, en('journey'), h('span', null, 'رحلة')));
}

function wear(skin) {
  update((s) => { s.profile.look.skin = skin.id; });
  tap.play();
  toast(`شكلك الآن: ${skin.name}`, 'good');
}

/** يفتح الشكل بعد التأكيد. يرجع true إذا صار لك */
async function open(skin) {
  const s = getState();
  const missing = skin.price - s.economy.points;
  if (missing > 0) { toast(`باقي لك ${missing} نقطة وتفتحه`, 'warn'); return false; }
  if (!(await confirmDialog(`فتح «${skin.name}»`, `بـ ${skin.price} نقطة، ويبقى لك على طول. يتبقى معك ${s.economy.points - skin.price} نقطة.`, { okLabel: 'افتحه' }))) return false;
  if (!update((x) => buySkin(x, skin)).ok) return false;
  wear(skin);
  return true;
}

let bar = null;
function tryOn(skin) {
  let clock = null;
  bar?.remove();
  look.startTrial(skin, (reason) => {
    clearInterval(clock);
    bar?.remove();
    bar = null;
    if (reason === 'time') toast(`انتهت تجربة «${skin.name}»`, 'info');
    navigate('/looks');
  });
  const left = h('small', { class: 'muted' });
  const tick = () => { left.textContent = `باقي ${Math.ceil((look.trial?.left || 0) / 1000)} ثانية، تنقّل وشوف الصفحات`; };
  bar = h('div', { class: 'trial-bar', role: 'status' },
    h('div', { class: 'grow' }, h('strong', null, `تجرّب «${skin.name}»`), left),
    h('button', { class: 'btn btn-primary btn-sm', type: 'button', onClick: async () => { if (await open(skin)) look.stopTrial('bought'); } }, icon('gem', 14), skin.price),
    h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onClick: () => look.stopTrial('stop') }, 'رجّع شكلي'));
  tick();
  clock = setInterval(tick, 1000);
  document.body.append(bar);
  navigate('/');
}

export default {
  id: 'looks',
  path: '/looks',
  title: 'الأشكال',
  render(ctx) {
    const s = getState();
    const now = currentSkin();
    return h('div', { class: 'page' },
      h('a', { href: '#/shop', class: 'link back' }, icon('arrowRight', 16), 'المتجر'),
      pageHeader('أشكال الواجهة', 'في كل شكل طريق مختلف، وتمشي فيه بقدر ما تنجز من هدف اليوم. ومعه صوت نقر خاص فيه',
        h('div', { class: 'balance' }, icon('gem', 22), h('strong', null, s.economy.points), h('span', null, 'نقطة'))),
      h('div', { class: 'look-grid' }, SKINS.map((skin) => {
        const mine = ownsSkin(s, skin);
        const on = now.id === skin.id && !look.trial;
        const missing = skin.price - s.economy.points;
        return h('section', { class: `look${on ? ' on' : ''}` },
          demo(skin),
          h('div', { class: 'look-head' }, h('h2', null, skin.name),
            on ? chip('شكلك الآن', 'good') : mine ? chip(skin.price ? 'مفتوح لك' : 'مجاني') : h('span', { class: 'look-price' }, icon('lock', 14), missing > 0 ? `باقي ${missing} نقطة` : 'تقدر تفتحه')),
          h('p', { class: 'muted small' }, skin.desc),
          h('div', { class: 'look-actions' }, on ? h('button', { class: 'btn btn-ghost', disabled: true }, 'مستخدم')
            : mine ? h('button', { class: 'btn btn-primary', type: 'button', onClick: () => { look.stopTrial(); wear(skin); ctx.refresh(); } }, 'استخدمه')
              : [h('button', { class: 'btn btn-ghost', type: 'button', onClick: () => tryOn(skin) }, 'جرّبه دقيقة'),
                h('button', { class: 'btn btn-primary', type: 'button', disabled: missing > 0, onClick: async () => { if (await open(skin)) ctx.refresh(); } }, icon('gem', 14), skin.price)]));
      })),
      h('p', { class: 'muted small' }, 'الوضع الفاتح والداكن متاح في «لوحة الطريق» و«كرتون»، وتغيّره من ', h('a', { href: '#/settings', class: 'link' }, 'الإعدادات')));
  },
};
