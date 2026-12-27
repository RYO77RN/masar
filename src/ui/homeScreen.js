// الآيفون والآيباد: المتصفح يمسح بيانات الموقع إذا طالت الغيبة، والمضاف للشاشة الرئيسية ما ينمسح (pwa.needsHomeScreen).
// أيقونة الشاشة الرئيسية لها حفظ منفصل عن المتصفح، فاللي عنده تقدّم ينقله بملف التقدّم.
import { h, en } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { hasProgress } from '../core/transfer.js';
import { DAY_MS } from '../core/date.js';
import { pwa, isSafari } from '../services/pwa.js';
import { icon } from './icons.js';
import { modal } from './components.js';
import { saveProgressFile } from './progressFile.js';

const SNOOZE_DAYS = 7;

function showSteps() {
  const moving = hasProgress(getState());
  modal({
    title: 'ضيف مسار للشاشة الرئيسية',
    body: h('div', null,
      h('ol', { class: 'how-list' },
        isSafari() ? null : h('li', null, 'افتح مسار في متصفح ', en('Safari')),
        moving ? h('li', null, 'احفظ ملف تقدّمك: ',
          h('button', { class: 'btn btn-soft btn-sm', type: 'button', onClick: saveProgressFile }, icon('download', 14), 'احفظ ملف التقدّم')) : null,
        h('li', null, 'اضغط زر المشاركة ', icon('share', 16), '. إذا ما شفته، اضغط ', h('bdi', null, '•••'), ' أولاً'),
        h('li', null, 'انزل واختر «إضافة إلى الشاشة الرئيسية» ', h('span', { class: 'muted' }, '(', en('Add to Home Screen'), ')')),
        h('li', null, 'إذا طلع لك خيار «فتح كتطبيق ويب» خلّه شغّال'),
        h('li', null, 'افتح مسار من أيقونته الجديدة، وكمّل منها دائماً'),
        moving ? h('li', null, 'هناك اضغط «عندك تقدّم من جهاز ثاني؟ استلمه»، واختر الملف') : null)),
    actions: [{ label: 'تمام', kind: 'btn-primary' }],
  });
}

/** snooze: زر «مو الحين» يخفي التنبيه أسبوعاً */
export function homeScreenNotice({ snooze = false, onChange } = {}) {
  if (!pwa.needsHomeScreen || (snooze && Date.now() < getState().meta.homeHintUntil)) return null;
  return h('div', { class: 'notice' }, icon('home', 16),
    h('div', { class: 'grow' },
      h('strong', null, 'ضيف مسار للشاشة الرئيسية'),
      h('p', { class: 'muted small', style: { margin: '4px 0 12px' } }, 'متصفح الآيفون ممكن يمسح تقدّمك إذا غبت عنه أيام. من الشاشة الرئيسية يبقى محفوظ'),
      h('div', { class: 'row gap-sm wrap' },
        h('button', { class: 'btn btn-soft btn-sm', type: 'button', onClick: showSteps }, 'كيف أضيفه؟'),
        snooze ? h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onClick: () => { update((s) => { s.meta.homeHintUntil = Date.now() + SNOOZE_DAYS * DAY_MS; }); onChange?.(); } }, 'مو الحين') : null)));
}
