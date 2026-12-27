// مكوّنات واجهة مشتركة
import { h, en } from '../core/dom.js';
import { icon } from './icons.js';
import { art, sectionArt } from './art.js';
import { speech } from '../services/speech.js';
import { getState } from '../core/store.js';
import { APP } from '../config.js';
import { driveBar } from './motion.js';

export function toast(message, kind = 'info', ms = 2800) {
  let host = document.querySelector('.toasts');
  if (!host) host = document.body.appendChild(h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' }));
  const t = h('div', { class: `toast toast-${kind}` }, message);
  host.append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
}

/** نافذة منبثقة. actions = [{ label, kind, onClick }]  — ترجع دالة الإغلاق */
export function modal({ title, body, actions = [], wide = false, onClose }) {
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    overlay.classList.add('out');
    setTimeout(() => overlay.remove(), 180);
    removeEventListener('keydown', onKey);
    onClose?.();
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const overlay = h('div', { class: 'modal-overlay', onClick: (e) => { if (e.target === overlay) close(); } },
    h('div', { class: `modal ${wide ? 'modal-wide' : ''}`, role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'modal-head' },
        h('h3', null, title),
        h('button', { class: 'icon-btn', 'aria-label': 'إغلاق', onClick: close }, icon('x', 18))),
      h('div', { class: 'modal-body' }, body),
      actions.length ? h('div', { class: 'modal-actions' },
        actions.map((a) => h('button', {
          class: `btn ${a.kind || 'btn-ghost'}`,
          onClick: () => { const keep = a.onClick?.(close); if (keep !== true) close(); },
        }, a.label))) : null));
  document.body.append(overlay);
  addEventListener('keydown', onKey);
  return close;
}

export function confirmDialog(title, text, { okLabel = 'تأكيد', danger = false } = {}) {
  return new Promise((resolve) => {
    let result = false;
    modal({
      title,
      body: h('p', null, text),
      actions: [
        { label: 'إلغاء' },
        { label: okLabel, kind: danger ? 'btn-danger' : 'btn-primary', onClick: () => { result = true; } },
      ],
      onClose: () => resolve(result), // الإغلاق بدون اختيار = إلغاء
    });
  });
}

/** kind: 'road' = طريق الجلسة، والسيارة تمشي مع كل سؤال */
export function progressBar(value, { kind = '', label = '' } = {}) {
  const v = Math.max(0, Math.min(1, value || 0));
  const fill = h('div', { class: 'bar-fill', style: { width: `${v * 100}%` } });
  const bar = h('div', { class: `bar ${kind}`, role: 'progressbar', 'aria-valuenow': Math.round(v * 100), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': label }, fill);
  if (kind === 'road') driveBar(bar, fill, v, label);
  return bar;
}

/** حلقة تقدّم دائرية */
export function ring(value, { size = 120, stroke = 6, label = '', sub = '' } = {}) {
  const v = Math.max(0, Math.min(1, value || 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const el = h('div', { class: 'ring', style: { width: `${size}px`, height: `${size}px`, '--c': c } });
  el.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--brand)" stroke-width="${stroke}"
      stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - v)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
  </svg>`;
  el.append(h('div', { class: 'ring-label' }, h('strong', null, label), sub ? h('small', null, sub) : null));
  return el;
}

export function levelBadge(level, here = getState()?.profile?.level === level) {
  // الأخضر لمستواك فقط — مثل لوحة المخرج الذي تقصده
  return h('span', { class: `level-badge ${here ? 'here' : ''}`.trim(), title: here ? 'مستواك' : null }, level);
}

export function chip(text, kind = '') {
  return h('span', { class: `chip ${kind ? 'chip-' + kind : ''}` }, text);
}

export function speakButton(text, { size = 18, label = 'استمع', pos = null, alt = null, voice = 'f' } = {}) {
  if (!speech.supported) return null;
  return h('button', {
    class: 'icon-btn speak', type: 'button', 'aria-label': label, title: label,
    onClick: (e) => { e.stopPropagation(); speech.speak(text, { pos, alt, voice }); },
  }, icon('speaker', size));
}

/** رقم واحد: عنوانه، قيمته، وبماذا يقارن */
export function statCard({ label, value, sub }) {
  return h('div', { class: 'stat' },
    h('div', { class: 'stat-label' }, label),
    h('div', { class: 'stat-value' }, value),
    sub ? h('div', { class: 'stat-sub' }, sub) : null);
}

export function emptyState(ic, title, text, action) {
  return h('div', { class: 'empty' },
    icon(ic, 32),
    h('h3', null, title),
    text ? h('p', null, text) : null,
    action || null);
}

/** عنوان الصفحة، ومعه مجسم القسم إذا كانت صفحة قسم */
export function pageHeader(title, subtitle, extra) {
  const pic = sectionArt(location.hash.slice(1).split('?')[0]);
  return h('header', { class: 'page-head' },
    h('div', { class: 'page-title' }, pic ? h('div', { class: 'page-art' }, art(pic, 'pin', 1)) : null, h('div', null, h('h1', null, title), subtitle ? h('p', { class: 'muted' }, subtitle) : null)),
    extra || null);
}

export { en };

/** آخر كل صفحة: «تم توجيه التطبيق بواسطة …» ورابط القناة. الاسم هنا فقط، لا في أعلى التطبيق ولا في القوائم */
export const pageEnd = () => h('footer', { class: 'page-end' },
  h('p', null, `${APP.credit.text} `,
    h('span', { class: 'credit-by' }, h('bdi', null, APP.credit.name), ' | ', h('bdi', { dir: 'ltr' }, APP.credit.handle))),
  h('a', { class: 'btn btn-ghost btn-sm', href: APP.channel.url, target: '_blank', rel: 'noopener' }, icon('play', 16), APP.channel.text));
