// مُنشئ جدولة FSRS حسب إعدادات المستخدم ومعايرته الشخصية
import { FSRS } from './fsrs.js';
import { SRS } from '../config.js';

export function schedulerFor(state) {
  return new FSRS({
    retention: state.profile?.retention ?? SRS.retention,
    maxInterval: SRS.maxInterval,
    intervalMod: state.engine?.intervalMod ?? 1,
  });
}

/** حالة الكلمة للعرض: جديدة / قيد التعلّم / تُراجع / متقنة */
export function cardStatus(card) {
  if (!card?.reps) return 'new';
  if (card.s >= SRS.masteredStability) return 'mastered';
  if (card.s >= SRS.learningStability) return 'review';
  return 'learning';
}

export const STATUS_LABELS = {
  new: 'جديدة',
  learning: 'قيد التعلّم',
  review: 'تتثبّت',
  mastered: 'متقنة',
};

export const isLeech = (c) => !!c?.reps && ((c.lapses || 0) >= SRS.leechLapses || ((c.fails || 0) >= 4 && c.fails / c.reps > 0.5));
