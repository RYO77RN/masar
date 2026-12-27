// بناء جلسة المراجعة ومعالجة الإجابات.
// الجلسة الذكية = المستحق للمراجعة (الأقرب للنسيان أولاً) + كلمات جديدة بقدر ما تتحمّل الآن.

import { SRS, PATH } from '../config.js';
import { lexicon, findInSentence } from '../data/lexicon.js';
import { today } from '../core/date.js';
import { mean, shuffle } from '../core/util.js';
import { Grade } from './fsrs.js';
import { schedulerFor, isLeech } from './scheduler.js';
import { recordAnswer } from './analytics.js';
import { nextNew } from './path.js';
import { sessionMistakes, practiceMistakes } from './mistakes.js';

/** كم كلمة جديدة نقدّم اليوم؟ (تتكيّف مع تراكم المراجعات ومستوى أدائك الأخير) */
export function newWordBudget(state, dueCount, mode = 'normal') {
  const d = state.stats.daily[today()] || {};
  const reasons = [];
  let budget = Math.max(0, state.profile.dailyNew - (d.newWords || 0));
  if (mode === 'extra') budget = Math.max(budget, 5);
  if (dueCount > state.profile.dailyNew * 4 && budget > 0) {
    budget = Math.ceil(budget / 2);
    reasons.push('عندك مراجعات متراكمة، فقلّلنا الكلمات الجديدة اليوم عشان ما تثقل.');
  }
  const recent = state.stats.sessions.slice(-3);
  const acc = recent.length ? mean(recent.map((s) => (s.n ? s.correct / s.n : 1))) : null;
  if (acc != null && acc < 0.65 && budget > 3) {
    budget = 3;
    reasons.push('دقتك في آخر الجلسات أقل من 65%، فركّزنا على تثبيت ما تعلمته قبل إضافة الجديد.');
  }
  return { budget, reasons };
}

/** تمرين على نوع أسئلة واحد (من نصيحة المدرّب): الأقرب للنسيان من كلماتك، أو الأزواج التي تخلط بينها */
function focusQueue(state, studied, type) {
  const word = ({ id }, t = type) => ({ id, type: t, isNew: false });
  if (type === 'confusion') {
    const pairs = Object.entries(state.stats.confusions).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const ids = [...new Set(pairs.flatMap(([k]) => k.split('>')))].filter((id) => state.cards[id]?.reps && lexicon.has(id)).map((id) => ({ id }));
    return [...shuffle(ids).map((x) => word(x, 'en2ar')), ...shuffle(ids).map((x) => word(x, 'ar2en'))];
  }
  const fits = ({ id }) => {
    const e = lexicon.get(id);
    if (type === 'cloze') return Boolean(findInSentence(e.w, e.ex));
    return type !== 'spell' || e.w.split(' ').length <= 3;
  };
  return shuffle(studied.filter(fits).sort((a, b) => a.r - b.r).slice(0, SRS.focusSize * 2)).slice(0, SRS.focusSize).map((x) => word(x));
}

/**
 * يبني طابور الجلسة.
 * mode: normal | extra (كلمات جديدة إضافية) | leeches (الكلمات الصعبة) | unit (درس من وحدة: كلمات جديدة وتثبيت ما سبقها)
 *       | focus (نوع أسئلة واحد type) | mistakes (دفتر أخطائك)
 * max يقصّر الجلسة. وعنصر الطابور كلمة { id, isNew } أو غلطة من الدفتر { mistake: id }
 * الكلمات الجديدة تأتي من وحدتك الحالية في المسار فقط (engine/path.js)
 */
export function buildQueue(state, { mode = 'normal', unit = null, type = null, max = SRS.sessionMax, now = Date.now() } = {}) {
  const fsrs = schedulerFor(state);
  const studied = Object.entries(state.cards).filter(([id, c]) => c.reps > 0 && lexicon.has(id));

  if (mode === 'mistakes') {
    const queue = practiceMistakes(state).map((m) => ({ mistake: m.id }));
    return { queue, reasons: [], dueCount: 0, newCount: 0, fixCount: queue.length };
  }

  if (mode === 'focus') {
    const queue = focusQueue(state, studied.map(([id, c]) => ({ id, c, r: fsrs.currentR(c, now) })), type);
    return { queue, reasons: [], dueCount: queue.length, newCount: 0 };
  }

  if (mode === 'leeches') {
    const items = studied
      .map(([id, c]) => ({ id, c, r: fsrs.currentR(c, now) }))
      .filter((x) => isLeech(x.c) || x.c.lapses >= 2 || x.r < 0.75)
      .sort((a, b) => (b.c.lapses - a.c.lapses) || (a.r - b.r))
      .slice(0, 15)
      .map((x) => ({ id: x.id, isNew: false }));
    return { queue: items, reasons: [], dueCount: items.length, newCount: 0 };
  }

  if (mode === 'unit' && unit) {
    const fresh = nextNew(state, unit.lesson || PATH.lesson, unit).map((id) => ({ id, isNew: true }));
    const known = unit.ids.filter((id) => state.cards[id]?.reps)
      .map((id) => ({ id, r: fsrs.currentR(state.cards[id], now), s: state.cards[id].s }))
      .sort((a, b) => (a.r - b.r) || (a.s - b.s))
      .slice(0, fresh.length ? PATH.lesson : PATH.test)
      .map((x) => ({ id: x.id, isNew: false }));
    const queue = [];
    for (let i = 0; i < Math.max(known.length, fresh.length); i++) queue.push(...[known[i], fresh[i]].filter(Boolean));
    return { queue, reasons: [], dueCount: known.length, newCount: fresh.length };
  }

  const due = studied
    .filter(([, c]) => c.due <= now)
    .map(([id, c]) => ({ id, r: fsrs.currentR(c, now) }))
    .sort((a, b) => a.r - b.r); // الأكثر عرضة للنسيان أولاً

  const reviews = due.slice(0, max).map((x) => ({ id: x.id, isNew: false }));
  const { budget, reasons } = newWordBudget(state, due.length, mode);
  const room = Math.max(0, max - reviews.length);
  const newIds = nextNew(state, Math.min(budget, room));

  // تداخل (interleaving): كلمة جديدة بعد كل 3 مراجعات
  const queue = [];
  let ni = 0;
  reviews.forEach((it, i) => {
    queue.push(it);
    if ((i + 1) % 3 === 0 && ni < newIds.length) queue.push({ id: newIds[ni++], isNew: true });
  });
  while (ni < newIds.length) queue.push({ id: newIds[ni++], isNew: true });

  // أخطاؤك المستحقة بين الكلمات: وحدة بعد كل 5 أسئلة
  const fixes = mode === 'normal' ? sessionMistakes(state).map((m) => ({ mistake: m.id })) : [];
  fixes.forEach((f, i) => queue.splice(Math.min(queue.length, 3 + i * 6), 0, f));
  return { queue, reasons, dueCount: due.length, newCount: newIds.length, fixCount: fixes.length };
}

/** تقييم تلقائي من الإجابة (بدون أن يقيّم المستخدم نفسه) */
export function gradeFromAnswer({ correct, ms, type, hintUsed = false, typo = false }) {
  if (!correct) return Grade.Again;
  if (hintUsed || typo) return Grade.Hard;
  const slow = { en2ar: 7000, ar2en: 8000, listen: 9000, cloze: 12000, spell: 16000 }[type] || 8000;
  if (ms > slow) return Grade.Hard;
  if (ms < slow * 0.35 && (type === 'cloze' || type === 'spell')) return Grade.Easy;
  return Grade.Good;
}

/**
 * عالج إجابة: حدّث البطاقة (FSRS) والإحصاءات. يُستدعى داخل store.update.
 * يرجع سجل المراجعة لإضافته إلى logs.
 */
export function processAnswer(state, { id, type, correct, ms, hintUsed, typo, chosenId, skipped = false, now = Date.now() }) {
  const entry = lexicon.get(id);
  const fsrs = schedulerFor(state);
  const prev = state.cards[id] || { s: 0, d: 0, reps: 0, lapses: 0, last: null, due: now, state: 'new' };
  const wasNew = !prev.reps;
  const grade = gradeFromAnswer({ correct, ms, type, hintUsed, typo });
  const { card, r, elapsed } = fsrs.review(prev, grade, now);
  card.oks = (prev.oks || 0) + (correct ? 1 : 0);
  card.fails = (prev.fails || 0) + (correct ? 0 : 1);
  card.seen = prev.seen || now;
  delete card.queued;
  state.cards[id] = card;

  recordAnswer(state.stats, entry, { type, correct, ms, chosenId, wasNew });
  state.meta.lastStudyDay = today();

  return {
    grade,
    card,
    wasNew,
    log: { t: now, id, ty: type, g: grade, ok: correct ? 1 : 0, ms: Math.round(ms), el: elapsed == null ? null : +elapsed.toFixed(3), r: r == null ? null : +r.toFixed(4), ...(skipped && { sk: 1 }) }, // sk: ضغط «لا أعرف»
  };
}

/** أضف كلمة لطابور التعلّم يدوياً (مثلاً من قصة) */
export function queueWord(state, id) {
  if (state.cards[id]?.reps) return false;
  state.cards[id] = { ...(state.cards[id] || { s: 0, d: 0, reps: 0, lapses: 0, last: null, due: Date.now(), state: 'new' }), queued: true };
  return true;
}
