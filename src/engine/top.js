// أشهر 3000 كلمة: 30 خطوة، كل خطوة 100 كلمة. كلها مفتوحة من أول يوم ومستقلة عن المسار ومستوياته.
// الكلمات نفسها كلمات المسار: اللي تعلّمته هنا محسوب هناك، والعكس، وكلها تدخل مراجعاتك اليومية.
import LINES from '../data/top3000.js';
import { lexicon } from '../data/lexicon.js';
import { ECONOMY, TOP } from '../config.js';
import { unitProgress, unitTest, passed } from './path.js';
import { addPoints } from './economy.js';

export const TOP_STEPS = LINES.map((line, i) => ({ id: `top-${i + 1}`, n: i + 1, ids: line.split(', '), lesson: TOP.lesson, top: true }));
export const TOP_SIZE = TOP_STEPS.reduce((n, s) => n + s.ids.length, 0);

const byId = new Map(TOP_STEPS.map((s) => [s.id, s]));
export const topStep = (id) => byId.get(id) || null;
export const nextStep = (step) => TOP_STEPS[step.n] || null;

export const isStepDone = (state, step) => Boolean(state.top.done[step.id]);
/** أول خطوة ما خلصت. null = خلصت الثلاثين */
export const currentStep = (state) => TOP_STEPS.find((s) => !isStepDone(state, s)) || null;

/** تقدّم الخطوة. من نجح في اختبارها يعرف كلماتها، حتى اللي ما درسها هنا */
export function stepProgress(state, step) {
  const p = unitProgress(state, step);
  const done = isStepDone(state, step);
  return { ...p, done, known: done ? p.total : p.learned, ratio: done ? 1 : p.ratio };
}

export function topProgress(state) {
  const all = TOP_STEPS.map((s) => stepProgress(state, s));
  return { words: all.reduce((n, p) => n + p.known, 0), steps: all.filter((p) => p.done).length };
}

/** كلمات تعرّف بالخطوة (3 بالكثير، تكفيها بطاقة الجوال): أسماء وأفعال وصفات، أوضح من the وof */
export function stepSample(step) {
  const out = [];
  for (const id of step.ids) {
    const e = lexicon.get(id);
    if (!e || !['n', 'v', 'adj'].includes(e.pos) || e.w.length < 4 || [...out, e.w].join(', ').length > 17) continue;
    if (out.push(e.w) === 3) break;
  }
  return out;
}

export const stepTest = (state, step, { canListen = true } = {}) => unitTest(state, step, { canListen, size: TOP.test });

/** سجّل نتيجة اختبار خطوة. يُستدعى داخل update. النقاط لمن درس كلماتها، مثل وحدات المسار */
export function finishStep(state, step, correct, total, now = Date.now()) {
  const ok = passed(correct, total);
  const first = !isStepDone(state, step);
  const skipped = unitProgress(state, step).left > 0;
  let points = 0;
  if (ok) {
    if (first && !skipped) { points = ECONOMY.earn.topStep; addPoints(state, points, `أشهر 3000 كلمة: إكمال الخطوة ${step.n}`); }
    const old = state.top.done[step.id];
    state.top.done[step.id] = { at: old?.at || now, score: Math.max(old?.score || 0, correct / total) };
  }
  return { passed: ok, first, points, next: ok ? nextStep(step) : null };
}
