// اختبار: أسئلة متتالية بلا تلميح، تُصحّح فوراً. يستخدمه اختبار الوحدة والمستوى وتحديد المستوى.
import { h, en } from '../core/dom.js';
import { getState } from '../core/store.js';
import { LEVEL_IDS } from '../data/levels.js';
import { lexicon } from '../data/lexicon.js';
import { buildQuestion } from '../engine/questions.js';
import { placement } from '../engine/path.js';
import { PATH } from '../config.js';
import { sample } from '../core/util.js';
import { speech } from '../services/speech.js';
import { icon } from './icons.js';
import { progressBar, speakButton } from './components.js';
import { questionView } from './question.js';

/**
 * total عدد الأسئلة، أو max أقصى عدد إذا كان الاختبار يوقف قبل. tip سطر تحت السؤال.
 * next(results) يرجع { entry, type } أو null عند النهاية.
 * onAnswer(r) بعد كل إجابة، وonDone(results) في الآخر. results: [{ entry, type, correct, ms, chosenId }]
 */
export function quiz({ title, total = null, max = total, tip = null, next, onAnswer = () => {}, onDone, onExit, teach = true, onCleanup }) {
  const el = h('div', { class: 'review quiz' });
  const results = [];
  let state = null; // { q, view, answered, start }
  let timer = 0;

  const onKey = (ev) => {
    if (!state) return;
    if (ev.key === 'Enter' && state.answered) { ev.preventDefault(); advance(); return; }
    if (ev.key === ' ') { ev.preventDefault(); if (state.q.type !== 'ar2en' && state.q.type !== 'cloze') speech.speak(state.q.entry.w, { pos: state.q.entry.pos }); return; }
    if (!state.answered && /^[1-4]$/.test(ev.key)) state.view.optionBtns?.[Number(ev.key) - 1]?.click();
  };
  addEventListener('keydown', onKey);
  onCleanup(() => { removeEventListener('keydown', onKey); clearTimeout(timer); speech.stop(); });

  function answer(chosen) {
    if (state.answered) return;
    state.answered = true;
    const { q, view, start } = state;
    const correct = chosen === q.answerId;
    const r = { entry: q.entry, type: q.type, correct, ms: performance.now() - start, chosenId: chosen };
    results.push(r);
    onAnswer(r);
    view.mark(chosen, correct);
    const foot = el.querySelector('.review-foot');
    if (correct || !teach) { foot.replaceChildren(); timer = setTimeout(advance, correct ? 650 : 900); return; }
    el.querySelector('.review-card').append(h('div', { class: 'feedback bad' },
      h('div', { class: 'fb-word' }, en(q.entry.w, 'fb-en'), speakButton(q.entry.w, { pos: q.entry.pos }), h('span', { class: 'fb-ar' }, q.entry.ar))));
    const go = h('button', { class: 'btn btn-primary btn-lg', onClick: advance }, 'التالي', h('kbd', null, 'Enter'));
    foot.replaceChildren(go);
    go.focus();
  }

  function advance() {
    clearTimeout(timer);
    const item = next(results);
    if (!item) { state = null; removeEventListener('keydown', onKey); onDone(results); return; }
    const q = buildQuestion(item.entry, item.type, { confusions: getState().stats.confusions });
    const view = questionView(q, { onAnswer: answer });
    el.replaceChildren(
      h('div', { class: 'review-top' },
        h('button', { class: 'icon-btn', 'aria-label': 'خروج', title: 'خروج', onClick: onExit }, icon('x', 20)),
        progressBar(results.length / max, { label: title }),
        h('span', { class: 'pill' }, total ? h('span', { dir: 'ltr' }, `${results.length + 1} / ${total}`) : h('span', null, results.length + 1))),
      h('div', { class: 'review-card card' }, h('div', { class: 'question' }, h('div', { class: 'card-tags muted small' }, title), view.nodes)),
      h('div', { class: 'review-foot' }, h('button', { class: 'btn btn-ghost', onClick: () => answer(null) }, 'لا أعرف')),
      tip ? h('p', { class: 'muted small quiz-tip' }, tip) : null);
    state = { q, view, answered: false, start: performance.now() };
  }
  advance();
  return el;
}

/** ملاحظة تظهر مع نتيجة اختبار تحديد المستوى */
export const placementNote = () => h('p', { class: 'notice warn-notice' }, icon('alert', 16),
  h('span', null, 'هذا الاختبار ليس دقيقاً كفاية. يقيس الكلمات فقط، وممكن يعطيك أعلى من مستواك. إذا حسّيته صعب، ابدأ من مستوى أسهل.'));

/** اختبار تحديد المستوى: يبدأ من A1 ويصعد ما دمت تعرف معظم كلمات المستوى. onDone(level, results) */
export function placementQuiz({ onDone, onExit, onCleanup }) {
  const asked = PATH.place.map(([ask], i) => sample(lexicon.byLevel(LEVEL_IDS[i]).filter((e) => e.source === 'core' && e.pos !== 'phr'), ask));
  const state = (results) => placement(results.map((r) => r.correct));
  return quiz({
    title: 'اختبار تحديد المستوى',
    tip: 'لا تخمّن. إذا ما تعرفها اضغط «لا أعرف»، عشان تطلع نتيجتك أقرب للصح',
    max: PATH.place.reduce((n, [ask]) => n + ask, 0),
    teach: false,
    onExit,
    onCleanup,
    next: (results) => {
      const { level, index, done } = state(results);
      return done ? null : { entry: asked[LEVEL_IDS.indexOf(level)][index], type: index % 2 ? 'ar2en' : 'en2ar' };
    },
    onDone: (results) => onDone(state(results).level, results),
  });
}
