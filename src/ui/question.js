// عرض سؤال واحد: نصه وخياراته أو خانة الكتابة. تستخدمه جلسة المراجعة والاختبارات.
import { h, en } from '../core/dom.js';
import { getState } from '../core/store.js';
import { POS_LABELS } from '../data/lexicon.js';
import { speech } from '../services/speech.js';
import { icon } from './icons.js';
import { speakButton } from './components.js';

/** onAnswer(id) للخيارات، وonAnswer(null) لخانة الكتابة */
export function questionView(q, { onAnswer }) {
  const e = q.entry;
  const say = () => speech.speak(e.w, { pos: e.pos });
  const view = { optionBtns: null, input: null, hintEl: null };
  let prompt;
  if (q.type === 'en2ar') {
    prompt = [h('div', { class: 'q-label' }, 'ما معنى هذه الكلمة؟'), h('div', { class: 'word-big' }, en(e.w), speakButton(e.w, { pos: e.pos, size: 22 }))];
    if (getState().profile.autoplay) say();
  } else if (q.type === 'ar2en') {
    prompt = [h('div', { class: 'q-label' }, 'اختر الكلمة الإنجليزية المناسبة'), h('div', { class: 'meaning big' }, e.ar), h('div', { class: 'pos' }, POS_LABELS[e.pos])];
  } else if (q.type === 'listen') {
    prompt = [h('div', { class: 'q-label' }, 'استمع واختر المعنى'),
      h('button', { class: 'listen-btn', onClick: say, 'aria-label': 'تشغيل الصوت' }, icon('speaker', 32)),
      h('div', { class: 'muted small keys-only' }, 'اضغط مسافة (Space) لإعادة الاستماع')];
    setTimeout(say, 250);
  } else if (q.type === 'cloze') {
    prompt = [h('div', { class: 'q-label' }, 'أكمل الجملة'),
      h('div', { class: 'cloze', dir: 'ltr', lang: 'en' }, q.before, h('span', { class: 'blank' }, '_____'), q.after),
      q.inflected ? h('div', { class: 'muted small' }, 'الكلمة في الجملة بصيغة مناسبة (مثل ‎-s‎ أو ‎-ed‎ أو ‎-ing‎)') : null];
  } else if (q.type === 'spell') {
    prompt = [h('div', { class: 'q-label' }, 'اكتب الكلمة بالإنجليزية'), h('div', { class: 'meaning big' }, e.ar),
      h('div', { class: 'row-center' }, h('span', { class: 'pos' }, POS_LABELS[e.pos]), speakButton(e.w, { pos: e.pos, label: 'استمع للنطق' }))];
  }

  let answers;
  if (q.type === 'spell') {
    view.input = h('input', { class: 'spell-input', dir: 'ltr', lang: 'en', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: '', 'aria-label': 'اكتب الكلمة' });
    view.hintEl = h('div', { class: 'hint-text' });
    answers = h('div', { class: 'spell' }, view.input, view.hintEl,
      h('button', { class: 'btn btn-primary', onClick: () => onAnswer(null) }, 'تحقّق', h('kbd', null, 'Enter')));
    setTimeout(() => view.input.focus(), 50);
  } else {
    const arabic = q.type === 'en2ar' || q.type === 'listen';
    view.optionBtns = q.options.map((o, i) => h('button', {
      class: `option ${arabic ? '' : 'option-en'}`, 'data-id': o.id, dir: arabic ? 'rtl' : 'ltr', onClick: () => onAnswer(o.id),
    }, h('span', { class: 'opt-num' }, i + 1), h('span', { class: 'opt-text' }, o.text)));
    answers = h('div', { class: 'options' }, view.optionBtns);
  }

  view.nodes = [prompt, answers];
  /** لوّن الصحيح والخطأ وأقفل الإجابة */
  view.mark = (chosen, correct) => {
    if (view.input) { view.input.disabled = true; view.input.classList.add(correct ? 'correct' : 'wrong'); return; }
    for (const b of view.optionBtns) {
      b.disabled = true;
      if (b.dataset.id === q.answerId) b.classList.add('correct');
      else if (b.dataset.id === chosen) b.classList.add('wrong');
    }
  };
  return view;
}
