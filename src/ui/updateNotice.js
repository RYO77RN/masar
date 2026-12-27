// تنبيه «فيه نسخة أحدث» في الرئيسية (تطبيق ويندوز فقط)
import { h, en } from '../core/dom.js';
import { DESKTOP } from '../config.js';
import { pendingUpdate, hideUpdate, onUpdate } from '../services/updates.js';
import { icon } from './icons.js';

export function updateNotice(ctx) {
  if (!DESKTOP) return null;
  const box = h('div', { class: 'notice-slot' });
  const draw = () => {
    const u = pendingUpdate();
    box.hidden = !u;
    box.replaceChildren(...(u ? [h('div', { class: 'notice' }, icon('download', 16),
      h('div', { class: 'grow' },
        h('strong', null, 'نزلت نسخة أحدث من مسار: ', en(u.version)),
        h('p', { class: 'muted small', style: { margin: '4px 0 12px' } }, 'نزّلها وافتحها، وتقدّمك يبقى مثل ما هو'),
        h('div', { class: 'row gap-sm wrap' },
          h('a', { class: 'btn btn-soft btn-sm', href: u.url, target: '_blank', rel: 'noopener' }, icon('external', 14), 'صفحة التحميل'),
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onClick: () => { hideUpdate(); draw(); } }, 'مو الحين'))))] : []));
  };
  draw();
  ctx.onCleanup(onUpdate(draw));
  return box;
}
