// الصوت الطبيعي للنص المتغيّر: في الموقع يحتاج تحميلاً مرة واحدة، وفي التطبيق موجود من البداية.
import { h, replace } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { megabytes } from '../core/time.js';
import { pct } from '../core/util.js';
import { natural } from '../services/natural.js';
import { offlineVoice } from '../services/offlineVoice.js';
import { speech } from '../services/speech.js';
import { icon } from './icons.js';
import { confirmDialog, toast } from './components.js';

const SIZE = 113_000_000; // للعرض فقط؛ الحجم الفعلي من engine.json أثناء التحميل

export async function installNatural() {
  try {
    await natural.install();
    toast('الصوت الطبيعي جاهز', 'good');
    natural.warm();
  } catch (err) {
    console.warn('natural voice:', err);
    toast('انقطع التحميل. اضغط مرة ثانية ويكمل من مكانه', 'bad', 5000);
  }
}

/** حالة الصوت الطبيعي وزر تحميله. ctx اختياري لإلغاء المتابعة عند مغادرة الصفحة */
export function naturalCard(ctx, { compact = false } = {}) {
  if (natural.local && !natural.error) return null;
  const box = h('div', { class: 'natural-box' });
  const draw = () => {
    if (!natural.supported) { replace(box, h('p', { class: 'muted small' }, 'متصفحك لا يدعم الصوت الطبيعي للنص الجديد. الكلمات والقصص والمحادثات مسجّلة وتشتغل عادي.')); return; }
    if (natural.error) { replace(box, h('p', { class: 'muted small' }, 'تعذّر تشغيل الصوت الطبيعي على هذا الجهاز، غالباً لأن الذاكرة لا تكفي. الكلمات والقصص والمحادثات مسجّلة وتشتغل عادي.')); return; }
    if (natural.progress != null) {
      replace(box, h('div', { class: 'row gap-sm' }, h('progress', { max: 1, value: natural.progress, 'aria-label': 'تحميل الصوت' }), h('bdi', { class: 'small', dir: 'ltr' }, pct(natural.progress))));
      return;
    }
    if (natural.usable) {
      if (compact) { replace(box); return; }
      replace(box, h('div', { class: 'row gap-sm wrap' }, h('span', { class: 'chip chip-good' }, 'الصوت الطبيعي محفوظ على جهازك'),
        h('button', { class: 'link small', type: 'button', onClick: async () => { if (await confirmDialog('حذف الصوت الطبيعي', 'يتوقف نطق ردود Gemini والكلمات اللي أضفتها، وتقدر تحمّله مرة ثانية متى ما حبيت.', { okLabel: 'احذفه' })) natural.remove(); } }, 'احذفه')));
      return;
    }
    replace(box,
      h('p', { class: 'small' }, 'ردود Gemini وقصصه نص جديد كل مرة، فما لها تسجيل جاهز. حمّل الصوت الطبيعي مرة وحدة وينطقها على جهازك، حتى بدون نت.'),
      h('button', { class: 'btn btn-soft btn-sm', type: 'button', onClick: installNatural }, icon('download', 14), 'حمّل الصوت ', h('bdi', { dir: 'ltr' }, megabytes(SIZE))));
  };
  draw();
  ctx?.onCleanup(natural.onChange(draw));
  return box;
}

/** زر حفظ كل التسجيلات للعمل بدون نت (الموقع فقط) */
export function offlineVoiceBox(ctx) {
  if (!offlineVoice.available) return null;
  const box = h('div', { class: 'natural-box' });
  let st = null;
  const draw = () => {
    if (offlineVoice.progress != null) {
      replace(box, h('div', { class: 'row gap-sm' }, h('progress', { max: 1, value: offlineVoice.progress, 'aria-label': 'حفظ الأصوات' }), h('bdi', { class: 'small', dir: 'ltr' }, pct(offlineVoice.progress))));
      return;
    }
    if (!st) return;
    const left = st.total - st.saved;
    if (left <= 0) { replace(box, h('span', { class: 'chip chip-good' }, 'كل أصوات الكلمات والقصص محفوظة على جهازك')); return; }
    replace(box,
      h('p', { class: 'small' }, 'كل صوت تسمعه ينحفظ على جهازك. وتقدر تحفظها كلها مرة وحدة وتسمع بدون نت.'),
      h('button', { class: 'btn btn-soft btn-sm', type: 'button', onClick: async () => {
        try { await offlineVoice.saveAll(); toast('انحفظت كل الأصوات', 'good'); } catch (err) { console.warn('voice cache:', err); toast('انقطع التحميل. اضغط مرة ثانية ويكمل من مكانه', 'bad', 5000); }
        refresh();
      } }, icon('download', 14), 'احفظ كل الأصوات ', h('bdi', { dir: 'ltr' }, megabytes(left))));
  };
  const refresh = () => offlineVoice.status().then((x) => { st = x; draw(); }).catch(() => {});
  refresh();
  ctx.onCleanup(offlineVoice.onChange(draw));
  return box;
}

/** نص بلا تسجيل ولا صوت محمّل: نعرض التحميل مرة واحدة في الجلسة */
export function initVoiceNotice() {
  let asked = false;
  let told = 0;
  speech.onMissing(async (why) => {
    if (why === 'offline') {
      if (Date.now() - told > 30_000) toast('هذا الصوت ما انحفظ على جهازك بعد، ويحتاج إنترنت أول مرة', 'info', 5000);
      told = Date.now();
      return;
    }
    if (natural.progress != null) { toast('الصوت الطبيعي يتحمّل الآن', 'info'); return; }
    if (asked || !natural.supported || natural.error) return;
    asked = true;
    if (await confirmDialog('تحميل الصوت الطبيعي', 'هذا نص جديد ما له تسجيل جاهز. تحمّل الصوت الطبيعي مرة وحدة (113 ميجابايت)؟ بعدها ينطق أي نص حتى بدون نت.', { okLabel: 'حمّله' })) installNatural();
  });
}

export const deviceVoiceToggle = () => h('label', { class: 'check' },
  h('input', { type: 'checkbox', checked: Boolean(getState().profile.tts.device), onChange: (e) => update((x) => { x.profile.tts.device = e.target.checked; }) }),
  'استخدم صوت المتصفح للنص الجديد بدل التحميل (جودته أقل)');
