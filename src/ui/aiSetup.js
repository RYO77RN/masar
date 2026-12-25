// بطاقة ربط الذكاء الاصطناعي (Gemini بمفتاح، أو Gemini المدمج في Chrome) — تُستخدم في «تحدّث» والإعدادات.
import { h, replace } from '../core/dom.js';
import { ai } from '../services/ai.js';
import { icon } from './icons.js';
import { chip, toast, confirmDialog } from './components.js';

const KEY_URL = 'https://aistudio.google.com/apikey';

export function aiStatusChip() {
  if (ai.provider === 'gemini') return chip(`متصل بـ Gemini · ${ai.model}`, 'good');
  if (ai.provider === 'chrome') return chip('Gemini المدمج في Chrome', 'good');
  return chip('غير مربوط', 'soft');
}

export function aiSetupCard({ onDone, compact = false } = {}) {
  const box = h('section', { class: 'card ai-setup' });
  const render = () => replace(box, ...(ai.ready ? connected() : setup()));

  function connected() {
    const parts = [
      h('div', { class: 'card-head' }, h('h2', null, 'الذكاء الاصطناعي'), aiStatusChip()),
    ];
    if (ai.provider === 'gemini') {
      parts.push(
        h('label', { class: 'field' }, h('span', null, 'النموذج'),
          h('select', { class: 'input', dir: 'ltr', onChange: (e) => { ai.setModel(e.target.value); toast('تم تغيير النموذج', 'good', 1500); } },
            (ai.models.length ? ai.models : [ai.model]).slice(0, 20).map((m) => h('option', { value: m, selected: m === ai.model }, m)))),
        h('small', { class: 'muted' }, `المفتاح ${ai.keyHint} محفوظ على هذا الجهاز فقط، ولا يدخل في النسخة الاحتياطية. النماذج اللي فيها flash أسرع للمحادثة.`));
    } else {
      parts.push(h('p', { class: 'muted small' }, 'يشتغل على جهازك بدون مفتاح ولا إنترنت (بعد التحميل الأول). يرد بالإنجليزية فقط، فالملاحظات تكون بإنجليزي مبسّط. لترجمة عربية وسماع صوتك اربط مفتاح Gemini.'));
    }
    if (!compact) {
      parts.push(h('div', { class: 'row gap wrap' },
        ai.provider === 'chrome' && ai.hasKey ? h('button', { class: 'btn btn-soft btn-sm', onClick: () => { ai.useGemini(); render(); } }, 'استخدم مفتاح Gemini') : null,
        ai.provider === 'gemini' && ai.chromeUsable ? h('button', { class: 'btn btn-ghost btn-sm', onClick: () => { ai.useChrome(); render(); } }, 'استخدم Gemini المدمج في Chrome') : null,
        h('button', { class: 'btn btn-ghost btn-sm', onClick: async () => {
          if (!(await confirmDialog('فصل Gemini', 'سيُحذف المفتاح من هذا الجهاز. تقدّمك وقصصك ما تتأثر.', { okLabel: 'افصل', danger: true }))) return;
          ai.disconnect(); render(); onDone?.();
        } }, 'افصل / غيّر المفتاح')));
    }
    return parts;
  }

  function setup() {
    const input = h('input', { class: 'input key-input', type: 'password', dir: 'ltr', autocomplete: 'off', spellcheck: 'false', placeholder: 'AIza…', 'aria-label': 'مفتاح Gemini' });
    const btn = h('button', { class: 'btn btn-primary', onClick: connect }, 'تحقّق واحفظ');
    const err = h('p', { class: 'bad-text small', hidden: true });
    async function connect() {
      btn.disabled = true; err.hidden = true;
      btn.textContent = 'أتحقق…';
      try {
        const model = await ai.connectGemini(input.value);
        toast(`تم الربط، النموذج: ${model}`, 'good', 3500);
        render(); onDone?.();
      } catch (e2) {
        err.textContent = e2.message; err.hidden = false;
        btn.disabled = false; btn.textContent = 'تحقّق واحفظ';
      }
    }
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') connect(); });
    const chrome = ai.chromeUsable ? h('div', { class: 'ai-alt' },
      h('strong', null, 'أو بدون مفتاح: Gemini المدمج في Chrome'),
      h('p', { class: 'muted small' }, ai.chromeState === 'available'
        ? 'متصفحك فيه نموذج Gemini Nano جاهز على جهازك. يرد بالإنجليزية فقط.'
        : 'متصفحك يدعم Gemini Nano، وسيُحمَّل النموذج على جهازك أول مرة (حجمه كبير). يرد بالإنجليزية فقط.'),
      h('button', { class: 'btn btn-soft btn-sm', onClick: () => { ai.useChrome(); render(); onDone?.(); } }, 'استخدمه')) : null;
    return [
      h('div', { class: 'card-head' }, h('h2', null, 'اربط Gemini'), aiStatusChip()),
      h('ol', { class: 'steps' },
        h('li', null, 'افتح ', h('a', { href: KEY_URL, target: '_blank', rel: 'noopener' }, 'Google AI Studio'), ' وسجّل بحساب Google، ثم اضغط Create API key (مجاني).'),
        h('li', null, 'انسخ المفتاح والصقه هنا:')),
      h('div', { class: 'row gap key-row' }, input, btn),
      err,
      h('p', { class: 'muted small' }, 'المفتاح يبقى على جهازك. كلامك وصوتك يروحون لـ Google، وفي المفتاح المجاني ممكن تستخدمهم لتحسين خدماتها، فلا تقول معلومات خاصة. Google تشترط عمر 18 فأكثر.'),
      chrome,
    ];
  }

  // نعيد الرسم فقط إذا تغيّرت حالة الربط فعلاً (عشان ما يضيع المفتاح أثناء الكتابة)
  const sig = () => `${ai.provider}|${ai.model}|${ai.chromeUsable}`;
  let last = sig();
  const off = ai.onChange(() => {
    if (!box.isConnected) { off(); return; }
    if (sig() !== last) { last = sig(); render(); }
  });
  render();
  return box;
}
