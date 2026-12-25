// مولّد الأسئلة الذكي:
// 1) يختار نوع السؤال حسب قوة الكلمة في ذاكرتك (كلما ثبتت الكلمة صار السؤال أصعب: تعرّف ← استدعاء ← سياق ← كتابة)
// 2) يزيد تلقائياً من أنواع الأسئلة التي أنت ضعيف فيها
// 3) يختار خيارات خاطئة "ذكية": نفس نوع الكلمة ومستواها، كلمات متشابهة إملائياً، وكلمات سبق أن خلطت بينها

import { lexicon, findInSentence } from '../data/lexicon.js';
import { shuffle, weightedPick, similarity, levenshtein, normalizeAnswer } from '../core/util.js';

export function pickType(entry, card, { skills = {}, canListen = true, easy = false } = {}) {
  const s = card?.s || 0;
  let pool;
  if (easy || !card?.reps) pool = { en2ar: 1 };
  else if (s < 1.5) pool = { en2ar: 2, ar2en: 2, listen: 1 };
  else if (s < 5) pool = { ar2en: 2, cloze: 2, listen: 1.5, en2ar: 1 };
  else pool = { cloze: 2, spell: 2, listen: 1.5, ar2en: 1 };

  if (!canListen) delete pool.listen;
  if (entry.w.split(' ').length > 3) delete pool.spell; // العبارات الطويلة لا تُكتب كاملة
  if (!findInSentence(entry.w, entry.ex)) delete pool.cloze;
  if (!Object.keys(pool).length) pool = { en2ar: 1 };

  const items = Object.entries(pool).map(([type, weight]) => {
    const b = skills[type];
    // التكيّف مع نقاط الضعف: مهارة دقتها 50% تأخذ وزناً أكبر بـ 75%
    const boost = b && b.n >= 5 && b.ema != null ? 1 + 1.5 * (1 - b.ema) : 1;
    return { value: type, weight: weight * boost };
  });
  return weightedPick(items);
}

// المترادفات: كلمتان تشتركان في أحد معانيها العربية (مثل fast / quick = «سريع»).
// لا نضعهما معاً كخيارات في سؤال واحد، ولا نعتبر كتابة المرادف خطأً.
const DIACRITICS = /[ً-ْٰـ]/g;
const keyCache = new Map();
export function meaningKeys(ar) {
  if (!keyCache.has(ar)) {
    keyCache.set(ar, String(ar).split(/[/،,]/)
      .map((s) => s.replace(/\([^)]*\)/g, '').replace(DIACRITICS, '').trim())
      .filter(Boolean));
  }
  return keyCache.get(ar);
}
export function sharesMeaning(a, b) {
  if (a.ar === b.ar) return true;
  const ka = meaningKeys(a.ar);
  return meaningKeys(b.ar).some((k) => ka.includes(k));
}

function distractors(entry, field, n, confusions) {
  const target = entry[field].toLowerCase();
  const word = entry.w.toLowerCase();
  const mixed = []; // خلطها المتعلّم من قبل
  const best = []; // أفضل 10 مرشحين. الحساب الثقيل فقط لمن يقدر يدخلها، فالسؤال سريع مهما كبرت القائمة
  for (const e of lexicon.all()) {
    if (e.id === entry.id) continue;
    const conf = confusions[`${entry.id}>${e.id}`] || 0;
    let score = Math.random() * 0.6 + (e.pos === entry.pos ? 1 : 0) + (e.level === entry.level ? 0.5 : 0);
    const floor = best.length < 10 ? -1 : best[9].score;
    if (!conf && score + (field === 'w' ? 1.5 : 0) <= floor) continue;
    if (field === 'w') score += similarity(e.w.toLowerCase(), word) * 1.5;
    if (!conf && score <= floor) continue;
    if (e[field].toLowerCase() === target || sharesMeaning(e, entry)) continue;
    if (conf) { mixed.push({ e, score: score + conf }); continue; }
    best.splice(best.findLastIndex((x) => x.score >= score) + 1, 0, { e, score });
    if (best.length > 10) best.pop();
  }
  mixed.sort((x, y) => y.score - x.score);
  const picked = [];
  const seen = new Set([target]);
  // خلطات سابقة أولاً، ثم عيّنة متنوعة من أفضل المرشحين
  const top = [...mixed, ...shuffle(best)];
  for (const { e } of top) {
    const key = e[field].toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(e);
    if (picked.length >= n) break;
  }
  return picked;
}

/** أنشئ سؤالاً لكلمة */
export function buildQuestion(entry, type, { confusions = {} } = {}) {
  const q = { type, entry, id: entry.id };
  if (type === 'spell') {
    q.answer = entry.w;
    return q;
  }
  const field = type === 'en2ar' || type === 'listen' ? 'ar' : 'w';
  const wrong = distractors(entry, field, 3, confusions);
  q.options = shuffle([entry, ...wrong]).map((e) => ({ id: e.id, text: e[field] }));
  q.answerId = entry.id;
  if (type === 'cloze') {
    const m = findInSentence(entry.w, entry.ex);
    q.before = entry.ex.slice(0, m.index);
    q.after = entry.ex.slice(m.index + m.form.length);
    q.form = m.form;
    q.inflected = m.form.toLowerCase() !== entry.w.toLowerCase();
  }
  return q;
}

/** تصحيح الكتابة مع تسامح ذكي مع خطأ حرف واحد في الكلمات الطويلة */
export function checkSpelling(input, word) {
  const a = normalizeAnswer(input);
  const b = normalizeAnswer(word);
  if (!a) return { correct: false, typo: false };
  if (a === b) return { correct: true, typo: false };
  if (b.length >= 5 && levenshtein(a, b) === 1) return { correct: true, typo: true };
  return { correct: false, typo: false };
}

/** تلميح الكتابة: أول ثلث الحروف */
export const spellingHint = (word) => word.slice(0, Math.max(1, Math.ceil(word.length / 3)));
