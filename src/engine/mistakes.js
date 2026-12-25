// دفتر أخطائك: غلطة القواعد أو تصحيح «تحدّث» يُحفظ هنا ويرجع سؤالاً في المراجعة بعد يوم، ثم 3، ثم 7، ثم 21.
// أربع مرات صح = ضبطتها وتخرج من المراجعة. وغلطة وحدة ترجّعها من البداية.
//
// من القواعد: { id: 'g:be:0', src: 'grammar', lesson, q, pick } والنص يُقرأ من الدرس نفسه
// من الكلام:  { id: 't:…',   src: 'talk', said, better, note, topic }
// والاثنان معهما: { at, due, box, n, done }

import { lessonById } from '../data/grammar/index.js';
import { filledSentence } from './grammar.js';
import { today, addDays } from '../core/date.js';
import { normalizeAnswer } from '../core/util.js';

const GAPS = [1, 3, 7, 21];
const MAX = 200;
const PER_SESSION = 4;

const fresh = (day) => ({ box: 0, due: addDays(day, 1), done: false });

function put(state, item, day) {
  const list = state.mistakes;
  const old = list.find((m) => m.id === item.id);
  if (old) { Object.assign(old, item, fresh(day), { at: Date.now(), n: old.n + 1 }); return old; }
  list.unshift({ ...item, ...fresh(day), at: Date.now(), n: 1 });
  if (list.length > MAX) {
    const drop = list.findLastIndex((m) => m.done); // المضبوط الأقدم أولاً
    list.splice(drop < 0 ? list.length - 1 : drop, 1);
  }
  return list[0];
}

/** اختار pick بدل الجواب الصحيح في سؤال رقم q من الدرس */
export function addGrammarMistake(state, lesson, q, pick, day = today()) {
  return put(state, { id: `g:${lesson.id}:${q}`, src: 'grammar', lesson: lesson.id, q, pick }, day);
}

/** تصحيح من «تحدّث». يرجع null إذا الفرق ترقيم أو حرف كبير فقط، لأن التعرّف على الكلام يكتبها كيف ما جات */
export function addTalkMistake(state, { said, better, note = '', topic = '' }, day = today()) {
  const key = normalizeAnswer(better || '');
  if (!said || !key || normalizeAnswer(said) === key || !/[a-z]/i.test(said)) return null;
  return put(state, { id: `t:${key.slice(0, 80)}`, src: 'talk', said, better, note, topic }, day);
}

/** نص الغلطة جاهز للعرض، أو null إذا الدرس تغيّر ولم يعد سؤالها موجوداً */
export function mistakeText(m) {
  if (m.src === 'talk') return { said: m.said, better: m.better, note: m.note, from: m.topic };
  const lesson = lessonById(m.lesson);
  const quiz = lesson?.quiz[m.q];
  if (!quiz) return null;
  const [text, options, right, why] = quiz;
  return { said: options[m.pick] ? filledSentence(quiz, m.pick) : '', better: filledSentence(quiz, right), note: why, from: lesson.titleAr, lesson, text, options, right };
}

export const openMistakes = (state) => state.mistakes.filter((m) => !m.done && mistakeText(m));
export const dueMistakes = (state, day = today()) => openMistakes(state).filter((m) => m.due <= day).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.at - b.at));

/** ما يدخل جلسة المراجعة: المستحق فقط، والباقي للجلسة اللي بعدها */
export const sessionMistakes = (state, day = today()) => dueMistakes(state, day).slice(0, PER_SESSION);

/** تمرين الدفتر نفسه: المستحق أولاً ثم الباقي */
export function practiceMistakes(state, day = today(), n = 12) {
  const due = dueMistakes(state, day);
  return [...due, ...openMistakes(state).filter((m) => !due.includes(m))].slice(0, n);
}

/** نتيجة الإجابة. الصح قبل موعده تمرين فقط، فلا يقرّب نهايتها */
export function answerMistake(state, id, ok, day = today()) {
  const m = state.mistakes.find((x) => x.id === id);
  if (!m) return null;
  if (!ok) Object.assign(m, fresh(day));
  else if (m.due <= day) {
    m.box += 1;
    if (m.box >= GAPS.length) { m.done = true; m.doneAt = Date.now(); } else m.due = addDays(day, GAPS[m.box]);
  }
  return m;
}

export function removeMistake(state, id) {
  state.mistakes = state.mistakes.filter((m) => m.id !== id);
}
