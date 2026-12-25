// نقل التقدّم: حفظ ملف التقدّم أو مشاركته، واستلامه في جهاز ثاني مع مقارنة قبل الاستبدال.
import { h } from '../core/dom.js';
import { getState, getLogs, importProgress, restoreUndo, dropUndo, undoInfo } from '../core/store.js';
import { packProgress, readProgress, summarize, hasProgress } from '../core/transfer.js';
import { formatDate, today } from '../core/date.js';
import { lexicon } from '../data/lexicon.js';
import { navigate } from '../core/router.js';
import { DESKTOP } from '../config.js';
import { icon } from './icons.js';
import { modal, toast, confirmDialog } from './components.js';

export function downloadText(name, text, type = 'text/plain') {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function pickFile(accept) {
  return new Promise((resolve) => {
    const input = h('input', { type: 'file', accept, onChange: () => resolve(input.files[0] || null) });
    input.click();
  });
}

const fileName = () => `masar-progress-${today()}.txt`;

export async function saveProgressFile() {
  downloadText(fileName(), await packProgress(getState(), getLogs()));
  toast(DESKTOP ? 'انحفظ الملف في مجلد التنزيلات' : 'انحفظ الملف مع تنزيلات المتصفح', 'good', 4000);
}

/** المشاركة المباشرة (واتساب، AirDrop، المشاركة القريبة) تظهر فقط إذا الجهاز يدعم مشاركة الملفات */
const canShare = () => { try { return !DESKTOP && navigator.canShare?.({ files: [new File(['x'], 'x.txt', { type: 'text/plain' })] }); } catch { return false; } };
async function shareProgressFile() {
  const file = new File([await packProgress(getState(), getLogs())], fileName(), { type: 'text/plain' });
  try { await navigator.share({ files: [file], title: 'تقدّمي في مسار' }); } catch (err) { if (err.name !== 'AbortError') saveProgressFile(); }
}

const num = (n) => Number(n).toLocaleString('en');
const ROWS = [
  ['المستوى', (x) => x.level], ['كلمات درستها', (x) => num(x.words)], ['النقاط', (x) => num(x.points)],
  ['أيام متتالية', (x) => num(x.streak)], ['قصص أنهيتها', (x) => num(x.stories)], ['أشكال فتحتها', (x) => num(x.skins)],
];

function applied(message) {
  lexicon.init(getState().custom.words);
  toast(message, 'good', 5000);
  navigate('/');
}

/** يختار ملفاً ويستبدل التقدّم به بعد المقارنة */
export async function receiveProgress() {
  const file = await pickFile('.txt,.json,text/plain,application/json');
  if (!file) return;
  let data;
  try { data = await readProgress(await file.text()); } catch (err) { toast(err.friendly ? err.message : 'ما قدرت أقرأ الملف', 'bad', 6000); return; }
  const mine = summarize(getState());
  const theirs = summarize(data.state);
  const replaceNow = async () => {
    try { await importProgress(data); applied(`أهلاً${theirs.name ? ` ${theirs.name}` : ''}، وصل تقدّمك`); } catch (err) { toast(err.message, 'bad', 6000); }
  };
  if (!hasProgress(getState())) { await replaceNow(); return; }

  const less = theirs.words < mine.words;
  modal({
    title: 'استبدال التقدّم على هذا الجهاز',
    body: h('div', null,
      h('table', { class: 'compare' },
        h('thead', null, h('tr', null, h('th', null, ''), h('th', { scope: 'col' }, 'هنا الآن'), h('th', { scope: 'col' }, data.exportedAt ? `في الملف، ${formatDate(Date.parse(data.exportedAt))}` : 'في الملف'))),
        h('tbody', null, ROWS.map(([label, get]) => h('tr', null, h('th', { scope: 'row' }, label), h('td', null, h('bdi', { class: 'en', dir: 'ltr' }, get(mine))), h('td', null, h('bdi', { class: 'en', dir: 'ltr' }, get(theirs))))))),
      less ? h('div', { class: 'notice warn-notice' }, icon('alert', 16), h('span', null, `الملف فيه كلمات أقل من اللي هنا بـ ${num(mine.words - theirs.words)}. تأكد أنه الملف الصحيح`)) : null,
      h('p', { class: 'muted small', style: { margin: '12px 0 0' } }, 'الملف ياخذ مكان تقدّمك هنا، وما ندمجهم مع بعض. اللي هنا يبقى محفوظ أسبوعاً، وتقدر ترجع له من الإعدادات')),
    actions: [{ label: 'خلّ تقدّمي' }, { label: 'استبدله بالملف', kind: less ? 'btn-danger' : 'btn-primary', onClick: () => { replaceNow(); } }],
  });
}

/** تنبيه التراجع: يظهر أسبوعاً بعد التصفير أو الاستبدال */
export function undoNotice({ onChange } = {}) {
  const u = undoInfo();
  if (!u) return null;
  const x = summarize(u.state);
  return h('div', { class: 'notice' }, icon('refresh', 16),
    h('div', { class: 'grow' },
      h('strong', null, u.reason === 'reset' ? 'صفّرت تقدّمك، وتقدر ترجع له' : 'تقدّمك السابق محفوظ'),
      h('p', { class: 'muted small', style: { margin: '4px 0 12px' } }, `مستوى ${x.level}، و${num(x.words)} كلمة، و${num(x.points)} نقطة. ينحذف من الجهاز ${formatDate(u.until)}`),
      h('div', { class: 'row gap-sm wrap' },
        h('button', { class: 'btn btn-soft btn-sm', type: 'button', onClick: async () => { try { await restoreUndo(); applied('رجع تقدّمك مثل ما كان'); } catch (err) { toast(err.message, 'bad', 6000); } } }, icon('refresh', 14), 'رجّع تقدّمي'),
        onChange ? h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onClick: async () => {
          if (!(await confirmDialog('حذف نسخة التراجع', 'بعدها ما تقدر ترجع لتقدّمك السابق إلا بملف حفظته بنفسك.', { okLabel: 'احذفها', danger: true }))) return;
          await dropUndo();
          onChange();
        } }, 'احذف النسخة الآن') : null)));
}

export function transferCard(ctx) {
  return h('section', { class: 'card' },
    h('h2', null, 'انقل تقدّمك لجهاز ثاني'),
    h('ol', { class: 'steps-list' },
      h('li', null, 'احفظ ملف التقدّم من هذا الجهاز'),
      h('li', null, 'أرسله لنفسك كملف: واتساب، إيميل، أو فلاش'),
      h('li', null, 'في الجهاز الثاني افتح مسار، ومن الإعدادات اضغط «استلم تقدّماً»')),
    h('div', { class: 'row gap-sm wrap' },
      h('button', { class: 'btn btn-primary', type: 'button', onClick: saveProgressFile }, icon('download', 16), 'احفظ ملف التقدّم'),
      canShare() ? h('button', { class: 'btn btn-ghost', type: 'button', onClick: shareProgressFile }, icon('external', 16), 'أرسله الآن') : null,
      h('button', { class: 'btn btn-ghost', type: 'button', onClick: receiveProgress }, icon('upload', 16), 'استلم تقدّماً')),
    h('p', { class: 'muted small', style: { margin: 0 } }, 'الملف فيه كل تقدّمك، ما عدا مفتاح Gemini والحلقات المحمّلة. الموقع والتطبيق لكل واحد تقدّمه، وتنقل بينهم بنفس الطريقة'),
    undoNotice({ onChange: ctx.refresh }));
}
