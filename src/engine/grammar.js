// تقدّم القواعد: نتيجة كل درس، ومتى ترجع له، والنقاط (مرة واحدة لكل درس، ومكافأة صغيرة عند الإتقان).
import { ECONOMY } from '../config.js';
import { addDays } from '../core/date.js';
import { addPoints } from './economy.js';

/** فواصل المراجعة بالأيام بعد كل نجاح متتالٍ — الدرس اللي نسيته يرجع من البداية */
const GAPS = [3, 10, 30, 90];

export const lessonState = (state, id) => state.grammar[id] || null;

export function lessonDue(state, id, todayKey) {
  const g = lessonState(state, id);
  return Boolean(g?.due && g.due <= todayKey);
}

/** جملة السؤال كاملة بالخيار i. «—» معناها بدون أداة، وسؤال بلا فراغ خياراته هي الجمل نفسها */
export function filledSentence([text, options], i) {
  if (!text.includes('___')) return options[i];
  const s = options[i] === '—' ? text.replace(/___ ?/, '') : text.replace('___', options[i]).replace(/ (?='(?:ll|m|re|ve|d|s)\b)/, ''); // I 'll ← I'll
  return s[0].toUpperCase() + s.slice(1);
}

/** يسجّل نتيجة تمرين الدرس (correct من total) ويرجع النقاط المكتسبة */
export function finishLesson(state, lesson, correct, total, todayKey) {
  const prev = lessonState(state, lesson.id);
  const passed = correct / total >= 0.75;
  const box = passed ? Math.min(GAPS.length - 1, (prev?.box ?? -1) + (prev?.day === todayKey ? 0 : 1)) : 0;
  const firstPass = passed && !prev?.done;
  const best = Math.max(prev?.best || 0, correct / total);
  let points = 0;
  if (firstPass) points += ECONOMY.earn.grammarLesson;
  if (best === 1 && (prev?.best || 0) < 1) points += ECONOMY.earn.grammarPerfect;
  state.grammar[lesson.id] = {
    done: Boolean(prev?.done || passed), best, last: correct / total, box: Math.max(0, box),
    day: todayKey, due: addDays(todayKey, passed ? GAPS[Math.max(0, box)] : 1), n: (prev?.n || 0) + 1,
  };
  if (points) addPoints(state, points, `درس قواعد: ${lesson.titleAr}`);
  return { passed, points, due: state.grammar[lesson.id].due };
}
