// زر تنزيل حلقة: يعرض حالتها (متاحة، قيد التنزيل، محفوظة) ويحدّث نفسه.
import { h, replace } from '../core/dom.js';
import { megabytes } from '../core/time.js';
import { downloads } from '../services/downloads.js';
import { icon } from './icons.js';
import { toast, confirmDialog, progressBar } from './components.js';

export async function startDownload(show, ep) {
  const res = await downloads.start(show, ep);
  if (!res.ok && !res.cancelled) toast(res.message, 'bad', 6000);
  return res;
}

export function downloadControl(show, ep) {
  const el = h('span');
  const draw = () => {
    const p = downloads.progress(ep.u);
    if (downloads.has(ep.u)) {
      replace(el, h('button', { class: 'dl done', type: 'button', title: 'احذف النسخة المحفوظة', onClick: async () => {
        if (await confirmDialog('حذف الحلقة المحفوظة', `تُحذف «${ep.t}» من جهازك، وتقدر تحمّلها مرة ثانية.`, { okLabel: 'احذف', danger: true })) downloads.remove(ep.u);
      } }, icon('check', 16), 'محفوظة'));
    } else if (p) {
      replace(el, h('button', { class: 'dl', type: 'button', title: 'إلغاء التنزيل', onClick: () => downloads.cancel(ep.u) },
        p.state === 'wait' ? 'في الانتظار' : [progressBar(p.ratio, { label: 'التنزيل' }), h('span', { class: 'en' }, p.ratio ? `${Math.round(p.ratio * 100)}%` : megabytes(p.got))], icon('x', 16)));
    } else {
      replace(el, h('button', { class: 'dl', type: 'button', onClick: () => startDownload(show, ep) }, icon('download', 16), 'حمّل', ep.b ? h('span', { class: 'en muted', dir: 'ltr' }, megabytes(ep.b)) : null));
    }
  };
  draw();
  let settled = false; // العنصر يُبنى قبل إضافته للصفحة بلحظة
  setTimeout(() => { settled = true; }, 1000);
  const off = downloads.onChange((url) => {
    if (!el.isConnected && settled) { off(); return; } // خرج من الصفحة
    if (url === null || url === ep.u) draw();
  });
  return el;
}
