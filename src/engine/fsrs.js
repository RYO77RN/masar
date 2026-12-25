/**
 * FSRS-6 — Free Spaced Repetition Scheduler
 * --------------------------------------------------------------
 * خوارزمية الاسترجاع المتباعد الأحدث والأدق (تستخدمها Anki حالياً).
 * تمثّل ذاكرة كل كلمة بثلاثة متغيرات (نموذج DSR):
 *   D  الصعوبة (Difficulty)      1..10
 *   S  الثبات (Stability)         عدد الأيام حتى تنخفض احتمالية التذكر إلى 90%
 *   R  احتمالية التذكر (Retrievability) الآن
 * ثم تحدد موعد المراجعة القادم بحيث تراجع الكلمة "قبل أن تنساها بقليل" —
 * وهذا أكثر توقيت يقوّي الذاكرة (أثر الاسترجاع + التباعد).
 *
 * المرجع: https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm
 * المعاملات الافتراضية هي معاملات FSRS-6 المنشورة (21 معاملاً).
 * ملف نقي بدون DOM — مُختبر في tests/fsrs.test.js
 */

export const DEFAULT_W = [
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796,
  1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542,
];

export const Grade = Object.freeze({ Again: 1, Hard: 2, Good: 3, Easy: 4 });

const DAY = 86400000;
const S_MIN = 0.01;
const S_MAX = 36500;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

export class FSRS {
  constructor({ w = DEFAULT_W, retention = 0.9, maxInterval = 365, intervalMod = 1 } = {}) {
    this.w = w;
    this.retention = retention;
    this.maxInterval = maxInterval;
    this.intervalMod = intervalMod; // معايرة شخصية خفيفة (انظر analytics.calibrate)
    this.decay = -w[20];
    this.factor = Math.pow(0.9, 1 / this.decay) - 1; // يضمن R(S,S) = 0.9
  }

  /** احتمالية التذكر بعد t يوم من آخر مراجعة */
  retrievability(t, s) {
    if (!s || s <= 0) return 0;
    return Math.pow(1 + (this.factor * Math.max(0, t)) / s, this.decay);
  }

  /** الفاصل (بالأيام، كسري) الذي تهبط عنده احتمالية التذكر إلى النسبة المستهدفة */
  intervalDays(s) {
    const raw = (s / this.factor) * (Math.pow(this.retention, 1 / this.decay) - 1);
    return clamp(raw * this.intervalMod, 0, this.maxInterval);
  }

  initStability(g) { return Math.max(this.w[g - 1], 0.1); }

  initDifficulty(g) { return this.w[4] - Math.exp(this.w[5] * (g - 1)) + 1; }

  nextDifficulty(d, g) {
    const delta = -this.w[6] * (g - 3);
    const damped = d + (delta * (10 - d)) / 9;          // linear damping
    const reverted = this.w[7] * this.initDifficulty(4) + (1 - this.w[7]) * damped; // mean reversion
    return clamp(reverted, 1, 10);
  }

  recallStability(d, s, r, g) {
    const w = this.w;
    const hard = g === Grade.Hard ? w[15] : 1;
    const easy = g === Grade.Easy ? w[16] : 1;
    return s * (1 + Math.exp(w[8]) * (11 - d) * Math.pow(s, -w[9]) * (Math.exp((1 - r) * w[10]) - 1) * hard * easy);
  }

  forgetStability(d, s, r) {
    const w = this.w;
    const sf = w[11] * Math.pow(d, -w[12]) * (Math.pow(s + 1, w[13]) - 1) * Math.exp((1 - r) * w[14]);
    return Math.min(sf, s / Math.exp(w[17] * w[18]));
  }

  /** مراجعة في نفس اليوم (FSRS-6) */
  shortTermStability(s, g) {
    const w = this.w;
    let inc = Math.exp(w[17] * (g - 3 + w[18])) * Math.pow(s, -w[19]);
    if (g >= Grade.Good) inc = Math.max(inc, 1);
    return s * inc;
  }

  /**
   * طبّق تقييماً على بطاقة وأرجع بطاقة جديدة (بدون تعديل الأصل).
   * card: { s, d, reps, lapses, last, due, state }
   */
  review(card, g, now = Date.now()) {
    const c = { s: 0, d: 0, reps: 0, lapses: 0, last: null, due: now, state: 'new', ...card };
    let r = null;
    let elapsed = null;

    if (!c.reps || !c.last) {
      c.s = this.initStability(g);
      c.d = clamp(this.initDifficulty(g), 1, 10);
    } else {
      elapsed = Math.max(0, (now - c.last) / DAY);
      r = this.retrievability(elapsed, c.s);
      if (elapsed < 1) c.s = this.shortTermStability(c.s, g);
      else if (g === Grade.Again) c.s = this.forgetStability(c.d, c.s, r);
      else c.s = this.recallStability(c.d, c.s, r, g);
      c.d = this.nextDifficulty(c.d, g);
    }
    c.s = clamp(c.s, S_MIN, S_MAX);

    if (g === Grade.Again && c.reps > 0 && c.state === 'review') c.lapses += 1;
    c.reps += 1;
    c.last = now;

    // الجدولة: الخطأ يرجع بعد 10 دقائق؛ غير ذلك حسب FSRS
    let ivl;
    if (g === Grade.Again) {
      ivl = 10 / 1440;
      c.state = c.state === 'review' ? 'relearning' : 'learning';
    } else {
      ivl = this.intervalDays(c.s);
      if (ivl >= 1) ivl = Math.round(ivl);
      else ivl = Math.max(ivl, 10 / 1440);
      c.state = ivl >= 1 ? 'review' : 'learning';
    }
    c.due = now + ivl * DAY;
    c.ivl = ivl;
    return { card: c, r, elapsed };
  }

  /** احتمالية تذكر البطاقة الآن */
  currentR(card, now = Date.now()) {
    if (!card?.reps || !card.last) return 0;
    return this.retrievability((now - card.last) / DAY, card.s);
  }
}
