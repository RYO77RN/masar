// المسار: ترتيب تعلّم الكلمات. مستوى ← وحدات (20 كلمة تقريباً) ← اختبار يفتح الوحدة التالية.
// كل شيء هنا يُحسب من بطاقات المتعلّم وسجل الاختبارات، فلا حاجة لترحيل بيانات من كان يتعلّم قبل المسار:
// الكلمات التي درسها تُحسب في وحداتها كما هي.

import UNITS from '../data/units.js';
import { lexicon, findInSentence } from '../data/lexicon.js';
import { LEVEL_IDS, levelIndex, nextLevel } from '../data/levels.js';
import { GRAMMAR } from '../data/grammar/index.js';
import { PATH, ECONOMY } from '../config.js';
import { shuffle } from '../core/util.js';
import { addPoints } from './economy.js';

// ---------- الوحدات ----------
const byLevel = {};
const byId = new Map();
const unitOfWord = new Map();
// دروس القواعد كلها في الوحدات الأولى من كل مستوى. الوحدات المضافة بعدها كلمات فقط، فلا يتحرك درس من مكانه مهما زادت الكلمات
const CORE = { A1: 41, A2: 43, B1: 68, B2: 71, C1: 66 };
for (const level of LEVEL_IDS) {
  byLevel[level] = UNITS[level].map(([title, words], i) => {
    const unit = { id: `${level.toLowerCase()}-${i + 1}`, level, n: i + 1, title, ids: words.split(', '), total: UNITS[level].length };
    byId.set(unit.id, unit);
    for (const id of unit.ids) unitOfWord.set(id, unit);
    return unit;
  });
  const lessons = GRAMMAR.filter((l) => l.level === level);
  lessons.forEach((l, k) => {
    const u = byLevel[level][Math.floor(((k + 0.5) * CORE[level]) / lessons.length)];
    (u.lessons ||= []).push(l.id);
  });
}

export const levelUnits = (level) => byLevel[level] || [];
export const unitById = (id) => byId.get(id) || null;
export const unitOf = (wordId) => unitOfWord.get(wordId) || null;
export const nextUnit = (u) => byLevel[u.level][u.n] || null;
export const unitWords = (u) => u.ids.map((id) => lexicon.get(id)).filter(Boolean);
export const partOf = (u) => Math.ceil(u.n / PATH.part);
/** كلمات الوحدات الأولى من المستوى، وهي الأكثر استخداماً. منها أسئلة تحديد المستوى، فلا تتغيّر صعوبته إذا زادت الكلمات */
export const coreWords = (level) => byLevel[level].slice(0, CORE[level]).flatMap(unitWords);

/** أعلى مستوى انفتح للمتعلّم: مستواه الحالي، أو أعلى إذا رجع لمستوى أسهل */
export function reachedLevel(state) {
  const a = levelIndex(state.profile.level);
  const b = state.path.reached ? levelIndex(state.path.reached) : 0;
  return LEVEL_IDS[Math.max(0, a, b)];
}
export const isLevelOpen = (state, level) => levelIndex(level) <= levelIndex(reachedLevel(state));

export const isDone = (state, u) => Boolean(state.path.done[u.id]);
const seen = (state, id) => Boolean(state.cards[id]?.reps);

/** أول وحدة لم تكتمل في مستوى */
export const firstOpen = (state, level) => byLevel[level].find((u) => !isDone(state, u)) || null;

/** الوحدة التي تأتي منها كلماتك الجديدة. null = اكتملت وحدات مستواك وبقي اختبار المستوى */
export const currentUnit = (state) => firstOpen(state, state.profile.level);

/** done مكتملة، current وحدتك الآن، open من مستوى تجاوزته، locked لم يحن وقتها */
export function unitStatus(state, u) {
  if (isDone(state, u)) return 'done';
  if (!isLevelOpen(state, u.level)) return 'locked';
  if (levelIndex(u.level) < levelIndex(state.profile.level)) return 'open';
  return firstOpen(state, u.level) === u ? 'current' : 'locked';
}

/** هل حان وقت هذه الكلمة؟ (درستها، أو أضفتها بنفسك، أو وحدتها مفتوحة) */
export function isWordOpen(state, id) {
  if (state.cards[id]) return true;
  const u = unitOfWord.get(id);
  return !u || unitStatus(state, u) !== 'locked';
}

export function unitProgress(state, u) {
  const learned = u.ids.filter((id) => seen(state, id)).length;
  return { total: u.ids.length, learned, left: u.ids.length - learned, ratio: learned / u.ids.length, ready: learned === u.ids.length };
}

export function levelProgress(state, level) {
  const units = byLevel[level];
  return { total: units.length, done: units.filter((u) => isDone(state, u)).length, words: units.reduce((n, u) => n + u.ids.length, 0) };
}

/** كم كلمة تفصلك عن بداية الوحدة (بدون ما تعلّمته منها) */
export function wordsUntil(state, unit) {
  let n = 0;
  for (const u of byLevel[unit.level]) {
    if (u === unit) break;
    if (!isDone(state, u)) n += unitProgress(state, u).left;
  }
  return n;
}

/** الكلمات المفتوحة للألعاب والتدريب، المدروسة أولاً */
export function openWords(state) {
  const studied = Object.keys(state.cards).filter((id) => seen(state, id)).map((id) => lexicon.get(id)).filter(Boolean);
  const u = currentUnit(state) || byLevel[state.profile.level].at(-1);
  return { studied, fresh: unitWords(u).filter((e) => !seen(state, e.id)) };
}

// ---------- الكلمات الجديدة ----------
/**
 * الكلمات الجديدة التالية: ما أضفته بنفسك (من قصة أو من القاموس)، ثم وحدتك الحالية بترتيبها فقط.
 * إذا خلصت كلمات الوحدة لا يأتي شيء من التي بعدها حتى تنجح في اختبارها.
 */
export function nextNew(state, n, unit = null) {
  if (n <= 0) return [];
  const out = [];
  if (!unit) {
    for (const [id, c] of Object.entries(state.cards)) {
      if (out.length >= n) break;
      if (c.queued && !c.reps && lexicon.has(id)) out.push(id);
    }
  }
  const from = unit || currentUnit(state);
  const take = (ids) => { for (const id of ids) if (out.length < n && !seen(state, id) && !out.includes(id) && lexicon.has(id)) out.push(id); };
  if (from) take(from.ids);
  // بعد C1 كله: كلمات استوردها المتعلّم ولم تدخل أي وحدة
  else if (!nextLevel(state.profile.level)) take(state.custom.words.map((w) => `${w.w.toLowerCase()}|${w.pos}`));
  return out;
}

/** خلصت كلمات وحدتك وبقي اختبارها؟ */
export function testReady(state) {
  const u = currentUnit(state);
  return u && unitProgress(state, u).ready ? u : null;
}
/** خلصت وحدات مستواك كلها وبقي اختبار المستوى؟ */
export const levelTestReady = (state) => !currentUnit(state) && !state.path.levels[state.profile.level];

// ---------- الاختبارات ----------
const TYPES = ['en2ar', 'ar2en', 'listen', 'cloze'];
function withTypes(entries, canListen) {
  const types = canListen ? TYPES : TYPES.filter((t) => t !== 'listen');
  return entries.map((entry, i) => {
    let type = types[i % types.length];
    if (type === 'cloze' && !findInSentence(entry.w, entry.ex)) type = 'ar2en';
    return { entry, type };
  });
}

/** أسئلة اختبار الوحدة (أو خطوة من أشهر 3000): الكلمات التي أخطأت فيها أكثر أولاً، والباقي عشوائي */
export function unitTest(state, u, { canListen = true, size = PATH.test } = {}) {
  const weak = (id) => { const c = state.cards[id]; return c ? (c.fails || 0) + (c.lapses || 0) * 2 : 0; };
  const words = shuffle(unitWords(u));
  const hard = [...words].sort((a, b) => weak(b.id) - weak(a.id)).filter((e) => weak(e.id) > 0).slice(0, Math.floor(size / 2));
  const rest = words.filter((e) => !hard.includes(e));
  return withTypes(shuffle([...hard, ...rest].slice(0, size)), canListen);
}

/** أسئلة اختبار المستوى: كلمات موزّعة على كل أجزاء المستوى */
export function levelTest(level, { canListen = true } = {}) {
  const ids = byLevel[level].flatMap((u) => u.ids);
  const step = ids.length / PATH.levelTest;
  const from = (i) => Math.floor(i * step); // حدود صحيحة، فلا تقع كلمة في جزأين وتتكرر
  const words = Array.from({ length: PATH.levelTest }, (_, i) => lexicon.get(ids[from(i) + Math.floor(Math.random() * (from(i + 1) - from(i)))])).filter(Boolean);
  return withTypes(shuffle(words), canListen);
}

export const passed = (correct, total) => total > 0 && correct / total >= PATH.pass - 1e-9;
export const needed = (total) => Math.ceil(total * PATH.pass - 1e-9);

/** سجّل نتيجة اختبار وحدة. يُستدعى داخل update */
export function finishUnit(state, u, correct, total, now = Date.now()) {
  const ok = passed(correct, total);
  const first = !isDone(state, u);
  const skipped = unitProgress(state, u).left > 0; // تجاوزها بالاختبار بدون أن يدرس كل كلماتها
  state.path.tries[u.id] = (state.path.tries[u.id] || 0) + 1;
  let points = 0;
  if (ok) {
    const best = state.path.done[u.id]?.score || 0;
    if (first) {
      points = skipped ? 0 : ECONOMY.earn.unitPass + (correct === total ? ECONOMY.earn.unitPerfect : 0);
      if (points) addPoints(state, points, `إكمال الوحدة ${u.n} من ${u.level}: ${u.title}`);
    }
    state.path.done[u.id] = { ...(state.path.done[u.id] || { at: now }), score: Math.max(best, correct / total), ...(first && skipped ? { skip: true } : {}) };
  }
  return { passed: ok, first, skipped, points, next: ok ? nextUnit(u) : null, levelDone: ok && byLevel[u.level].every((x) => isDone(state, x)) };
}

/** سجّل نتيجة اختبار مستوى: النجاح يفتح المستوى التالي وينقلك إليه */
export function finishLevel(state, level, correct, total, now = Date.now()) {
  const ok = passed(correct, total);
  const first = !state.path.levels[level];
  const next = nextLevel(level);
  let points = 0;
  if (ok) {
    const all = byLevel[level].every((u) => isDone(state, u));
    if (first && all) { points = ECONOMY.earn.levelPass; addPoints(state, points, `النجاح في اختبار مستوى ${level}`); }
    state.path.levels[level] = { at: state.path.levels[level]?.at || now, score: Math.max(state.path.levels[level]?.score || 0, correct / total) };
    if (next && levelIndex(next) > levelIndex(state.profile.level)) state.profile.level = next;
    state.path.reached = reachedLevel(state);
  }
  return { passed: ok, first, points, next: ok ? next : null };
}

/** اختبار تحديد المستوى: answers إجاباته بالترتيب (صح/غلط). يصعد مستوى كل ما نجح، ويوقف عند أول مستوى كلماته جديدة عليه */
export function placement(answers) {
  let at = 0;
  let index = 0;
  let right = 0;
  let done = false;
  for (const ok of answers) {
    const [ask, pass] = PATH.place[at];
    index += 1;
    if (ok) right += 1;
    if (right >= pass) {
      at += 1; index = 0; right = 0;
      if (at === PATH.place.length) { done = true; break; }
    } else if (index - right > ask - pass) { done = true; break; }
  }
  return { level: LEVEL_IDS[at], index, done };
}

/** ضع المتعلّم في مستوى (من اختبار التحديد أو من الإعدادات). لا يغلق مستوى انفتح من قبل */
export function setLevel(state, level) {
  const top = reachedLevel(state);
  state.profile.level = level;
  state.path.reached = levelIndex(level) > levelIndex(top) ? level : top;
}
