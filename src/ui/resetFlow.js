// التصفير الكامل: صعب عن قصد. ثلاث خطوات: وش بيروح (مع عدّ تنازلي)، ثم كتابة جملة، ثم ضغط مستمر.
// وبعدها تبقى نسخة تراجع أسبوعاً على الجهاز (core/store.js).
import { h, replace } from '../core/dom.js';
import { getState, resetAll } from '../core/store.js';
import { summarize } from '../core/transfer.js';
import { RESET_PHRASE, samePhrase } from '../core/resetPhrase.js';
import { UNDO_DAYS } from '../config.js';
import { downloads } from '../services/downloads.js';
import { ai } from '../services/ai.js';
import { audio } from '../services/audio.js';
import { lexicon } from '../data/lexicon.js';
import { navigate } from '../core/router.js';
import { icon } from './icons.js';
import { modal, toast } from './components.js';
import { saveProgressFile } from './progressFile.js';

const WAIT_S = 5;
const HOLD_MS = 5000;
const num = (n) => Number(n).toLocaleString('en');

/** زر يكتمل بالضغط المستمر (ماوس، لمس، مسافة، Enter). رفع الضغط يرجّعه للصفر */
function holdButton(label, ms, onDone) {
  const fill = h('i');
  const text = h('span', null, label);
  const btn = h('button', { class: 'btn btn-danger hold', type: 'button', 'data-quiet': true }, fill, text);
  let anim = null;
  const start = () => {
    if (anim) return;
    anim = fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms, fill: 'forwards' });
    text.textContent = 'لا ترفع إصبعك…';
    anim.onfinish = () => { btn.disabled = true; onDone(); };
  };
  const stop = () => {
    if (!anim || btn.disabled) return;
    anim.cancel();
    anim = null;
    text.textContent = label;
  };
  btn.addEventListener('pointerdown', (e) => { if (e.button === 0) { btn.setPointerCapture(e.pointerId); start(); } });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'contextmenu']) btn.addEventListener(ev, stop);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); start(); } });
  btn.addEventListener('keyup', stop);
  return btn;
}

export function startReset() {
  const s = getState();
  const x = summarize(s);
  const files = downloads.list();
  const extras = files.length > 0 || ai.hasKey;
  let wipeExtras = false;
  let timer = null;
  const body = h('div');
  const close = modal({ title: 'تصفير مسار', body, onClose: () => clearInterval(timer) });

  const step = (n, ...content) => {
    clearInterval(timer);
    replace(body, h('div', { class: 'reset-steps', role: 'img', 'aria-label': `الخطوة ${n} من 3` }, [1, 2, 3].map((i) => h('span', { class: i <= n ? 'on' : '' }))), content);
    body.querySelector('[data-safe]')?.focus();
  };
  const keep = (label = 'لا، خلّ تقدّمي') => h('button', { class: 'btn btn-primary', type: 'button', 'data-safe': true, onClick: close }, label);
  const row = (label, value) => h('li', null, h('span', null, label), h('strong', { dir: 'ltr' }, value));

  function first() {
    const next = h('button', { class: 'btn btn-ghost', type: 'button', disabled: true, onClick: second }, `أكمل (${WAIT_S})`);
    step(1,
      h('p', null, 'التصفير يرجّع مسار مثل أول يوم. هذا اللي بيروح:'),
      h('ul', { class: 'loss-list' },
        row('كلمات درستها، ومواعيد مراجعتها', num(x.words)),
        row('نقاط', num(x.points)),
        x.streak ? row('أيام متتالية', num(x.streak)) : null,
        x.skins ? row('أشكال فتحتها', num(x.skins)) : null,
        x.stories ? row('قصص أنهيتها', num(x.stories)) : null,
        x.reports ? row('تقارير', num(x.reports)) : null,
        s.custom.words.length ? row('كلمات أضفتها بنفسك', num(s.custom.words.length)) : null),
      h('div', { class: 'notice warn-notice', style: { marginBottom: '16px' } }, icon('alert', 16), h('div', { class: 'grow' },
        h('p', { style: { margin: '0 0 8px' } }, 'احفظ ملف تقدّمك أول. لو غيّرت رأيك ترجّعه في أي وقت'),
        h('button', { class: 'btn btn-soft btn-sm', type: 'button', onClick: saveProgressFile }, icon('download', 14), 'احفظ ملف التقدّم'))),
      extras ? h('label', { class: 'check', style: { marginBottom: '16px' } },
        h('input', { type: 'checkbox', checked: wipeExtras, onChange: (e) => { wipeExtras = e.target.checked; } }),
        `امسح معها ${[files.length ? `الحلقات المحمّلة (${files.length})` : '', ai.hasKey ? 'مفتاح Gemini' : ''].filter(Boolean).join(' و')}، وهذي ما لها رجعة`) : null,
      h('div', { class: 'row gap-sm' }, keep(), next));
    let left = WAIT_S;
    timer = setInterval(() => {
      left--;
      next.textContent = left ? `أكمل (${left})` : 'أكمل';
      if (!left) { next.disabled = false; clearInterval(timer); }
    }, 1000);
  }

  function second() {
    const next = h('button', { class: 'btn btn-ghost', type: 'button', disabled: true, onClick: () => { if (samePhrase(input.value)) third(); } }, 'أكمل');
    const input = h('input', { class: 'input', autocomplete: 'off', 'aria-label': 'اكتب الجملة هنا',
      onInput: () => { next.disabled = !samePhrase(input.value); },
      onPaste: (e) => { e.preventDefault(); toast('اكتبها بيدك', 'warn'); },
      onDrop: (e) => e.preventDefault() });
    step(2,
      h('p', { style: { margin: 0 } }, 'عشان نتأكد أنك تقصدها، اكتب هذي الجملة:'),
      h('span', { class: 'phrase' }, RESET_PHRASE),
      input,
      h('div', { class: 'row gap-sm', style: { marginTop: '16px' } }, keep(), next));
    input.focus();
  }

  function third() {
    step(3,
      h('p', null, 'آخر خطوة. اضغط على الزر الأحمر واستمر 5 ثواني. لو رفعت إصبعك قبلها ما يصير شي'),
      holdButton('اضغط واستمر للتصفير', HOLD_MS, wipe),
      h('div', { class: 'row gap-sm', style: { marginTop: '12px' } }, keep('تراجعت، خلّ تقدّمي')));
  }

  async function wipe() {
    try {
      audio.close();
      await resetAll();
      if (wipeExtras) { for (const f of files) await downloads.remove(f.url); ai.disconnect(); }
      lexicon.init([]);
      close();
      navigate('/welcome');
      toast(`بدأت من جديد. تقدّمك القديم محفوظ ${UNDO_DAYS} أيام لو غيّرت رأيك`, 'info', 7000);
    } catch (err) { close(); toast(err.message, 'bad', 7000); }
  }

  first();
}
