// محرك التحليل: يفهم نقاط قوتك وضعفك. النصايح نفسها في insights.js.
// يقيس: المهارات (أنواع الأسئلة)، أنواع الكلمات، المواضيع، المستويات، الكلمات العنيدة،
// الكلمات التي تخلط بينها، صحة الذاكرة (FSRS)، ودقة التذكّر الفعلية مقابل المتوقعة.

import { QUESTION_TYPES, SRS } from '../config.js';
import { lexicon, POS_LABELS, TOPIC_LABELS } from '../data/lexicon.js';
import { LEVEL_IDS } from '../data/levels.js';
import { today, daysBetween } from '../core/date.js';
import { clamp, mean } from '../core/util.js';
import { schedulerFor, cardStatus, isLeech } from './scheduler.js';
import { advise } from './insights.js';

const ALPHA = 0.15; // معامل المتوسط المتحرك (يعطي وزناً أكبر لأدائك الأخير)

function bump(bucket, key, ok) {
  const b = (bucket[key] ||= { n: 0, ok: 0, ema: null });
  b.n += 1;
  b.ok += ok ? 1 : 0;
  b.ema = b.ema == null ? (ok ? 1 : 0) : b.ema * (1 - ALPHA) + (ok ? 1 : 0) * ALPHA;
}

/** سجّل إجابة في الإحصاءات */
export function recordAnswer(stats, entry, { type, correct, ms, chosenId, wasNew }) {
  bump(stats.skills, type, correct);
  if (entry) {
    bump(stats.pos, entry.pos, correct);
    bump(stats.levels, entry.level, correct);
    bump(stats.topics, entry.topic, correct);
  }
  if (!correct && chosenId && entry && chosenId !== entry.id) {
    const k = `${entry.id}>${chosenId}`;
    stats.confusions[k] = (stats.confusions[k] || 0) + 1;
  }
  countAnswer(stats, { correct, ms, wasNew });
}

/** عدّاد اليوم: تُحسب فيه إجابات الكلمات وأسئلة دفتر الأخطاء */
export function countAnswer(stats, { correct, ms, wasNew = false }) {
  const d = (stats.daily[today()] ||= { answers: 0, correct: 0, newWords: 0, ms: 0, points: 0, sessions: 0 });
  d.answers += 1;
  d.correct += correct ? 1 : 0;
  d.ms += Math.min(ms, 60000);
  if (wasNew) d.newWords += 1;
}

const accOf = (b) => (b ? (b.n >= 20 && b.ema != null ? b.ema : b.ok / b.n) : null);

function rank(bucket, labels, minN = 8) {
  return Object.entries(bucket)
    .map(([key, b]) => ({ key, label: labels[key]?.label || labels[key] || key, n: b.n, acc: accOf(b) }))
    .filter((x) => x.n >= minN)
    .sort((a, b) => a.acc - b.acc);
}

/** معايرة شخصية خفيفة: إذا كانت ذاكرتك الفعلية أضعف من توقع FSRS نقصّر الفواصل، والعكس */
export function calibrate(state, logs, now = Date.now()) {
  const sample = logs.filter((l) => l.el != null && l.el >= 1 && l.r != null).slice(-300);
  if (sample.length < 30) return null;
  const observed = mean(sample.map((l) => l.ok));
  const predicted = mean(sample.map((l) => l.r));
  const intervalMod = clamp(1 + 2.5 * (observed - predicted), 0.6, 1.4);
  state.engine = { intervalMod: +intervalMod.toFixed(3), observed, predicted, samples: sample.length, at: now };
  return state.engine;
}

/** التحليل الكامل — يُستخدم في لوحة التحكم والتقارير */
export function analyze(state, logs = [], now = Date.now()) {
  const fsrs = schedulerFor(state);
  const stats = state.stats;

  const skills = Object.entries(QUESTION_TYPES).map(([key, meta]) => {
    const b = stats.skills[key];
    return { key, label: meta.label, n: b?.n || 0, acc: accOf(b) };
  });
  const reliableSkills = skills.filter((s) => s.n >= 8).sort((a, b) => a.acc - b.acc);
  const pos = rank(stats.pos, POS_LABELS);
  const topics = rank(stats.topics, TOPIC_LABELS, 6);

  // البطاقات
  const studied = [];
  let dueNow = 0;
  for (const [id, c] of Object.entries(state.cards)) {
    if (!c.reps || !lexicon.has(id)) continue;
    const r = fsrs.currentR(c, now);
    studied.push({ id, c, r, e: lexicon.get(id) });
    if (c.due <= now) dueNow += 1;
  }
  const leeches = studied.filter((x) => isLeech(x.c)).sort((a, b) => b.c.lapses - a.c.lapses);
  const memoryHealth = studied.length ? mean(studied.map((x) => x.r)) : null;

  const levelProgress = LEVEL_IDS.map((level) => {
    const ids = lexicon.levels[level] || [];
    const counts = { new: 0, learning: 0, review: 0, mastered: 0 };
    for (const id of ids) counts[cardStatus(state.cards[id])] += 1;
    return { level, total: ids.length, ...counts, ratio: ids.length ? (counts.mastered + counts.review * 0.5) / ids.length : 0 };
  });

  const confusions = Object.entries(stats.confusions)
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([k, n]) => {
      const [a, b] = k.split('>');
      return { a: lexicon.get(a), b: lexicon.get(b), n };
    })
    .filter((x) => x.a && x.b);

  const longTerm = logs.filter((l) => l.el != null && l.el >= 1 && l.r != null).slice(-300);
  const retention = longTerm.length >= 10
    ? { observed: mean(longTerm.map((l) => l.ok)), predicted: mean(longTerm.map((l) => l.r)), n: longTerm.length }
    : null;

  const recentSessions = stats.sessions.slice(-5);
  const recentAcc = recentSessions.length ? mean(recentSessions.map((s) => (s.n ? s.correct / s.n : 1))) : null;
  const daysAway = state.meta.lastStudyDay ? daysBetween(state.meta.lastStudyDay, today()) : null;

  const result = {
    skills, reliableSkills, pos, topics, studied: studied.length, dueNow, leeches, memoryHealth,
    levelProgress, confusions, retention, recentAcc, daysAway,
  };
  result.recommendations = advise(state, result, logs, now);
  return result;
}
