// «بلّغ عن مشكلة»: يجهّز رسالة فيها كلام المستخدم وتفاصيل جهازه، ينسخها، ويفتح صفحة التواصل. ما ينرسل شي لوحده.
import { h } from '../core/dom.js';
import { APP, DESKTOP } from '../config.js';
import { pwa } from '../services/pwa.js';
import { icon } from './icons.js';
import { modal, toast } from './components.js';

/** التفاصيل المرفقة: النسخة والصفحة والمتصفح فقط، بدون اسم ولا تقدّم */
export function reportDetails(err, { hash = location.hash, ua = navigator.userAgent, kind = DESKTOP ? 'تطبيق ويندوز' : pwa.installed ? 'مثبّت من المتصفح' : 'الموقع' } = {}) {
  return [`${APP.name} ${APP.version}، ${kind}`, `الصفحة: ${hash.split('?')[0] || '#/'}`, `المتصفح: ${ua}`,
    err ? `الخطأ: ${String(err?.stack || err).slice(0, 600)}` : ''].filter(Boolean).join('\n');
}

export function openReport(err) {
  const details = reportDetails(err);
  const words = h('textarea', { class: 'input report-box', rows: 4, placeholder: 'مثلاً: ضغطت «التالي» وما صار شي' });
  const send = h('a', { class: 'btn btn-primary', href: APP.report, target: '_blank', rel: 'noopener', onClick: () => {
    const text = `${words.value.trim() || 'مشكلة في مسار'}\n\n${details}`;
    navigator.clipboard.writeText(text)
      .then(() => toast('انسخت الرسالة، الصقها هناك', 'good', 5000))
      .catch(() => toast('ما قدرت أنسخها. انسخ التفاصيل بيدك', 'warn', 6000));
  } }, icon('external', 16), 'انسخ وافتح صفحة التواصل');
  modal({
    title: 'بلّغ عن مشكلة',
    body: h('div', { class: 'report-form' },
      h('label', { class: 'field' }, h('span', null, 'وش صار؟'), words),
      h('p', { class: 'muted small' }, 'ننسخ لك الرسالة ونفتح صفحة القناة. اضغط فيها «تواصل معي» والصقها'),
      h('details', { class: 'small' }, h('summary', null, 'التفاصيل اللي تنضاف لرسالتك'), h('pre', { dir: 'auto' }, details)),
      h('div', { class: 'row gap-sm wrap' }, send)),
  });
}
