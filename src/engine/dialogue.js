// منطق المحادثات الموجّهة (بلا واجهة، فيُختبر بـ Node): الاسم، النجوم، النقاط، ومطابقة النطق.
import { ECONOMY } from '../config.js';

/** اسم المتعلّم داخل الجمل الإنجليزية: نستخدمه إذا كان بحروف لاتينية، وإلا اسماً افتراضياً */
export function speakerName(profileName) {
  const n = String(profileName || '').trim();
  return /^[A-Za-z][A-Za-z'-]{0,19}(?: [A-Za-z'-]+)*$/.test(n) ? n.split(' ')[0] : 'Omar';
}

export const fillName = (text, name) => String(text).replaceAll('{name}', name);

/** ٣ نجوم بلا أخطاء، نجمتان لخطأ أو خطأين، ونجمة لأكثر */
export const starsFor = (mistakes) => (mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);

/**
 * نقاط إنهاء المحادثة: أول مرة = أساس + 5 لكل نجمة، والإعادة تكسب فقط على النجوم الجديدة.
 * (هكذا لا يمكن جمع نقاط بلا حدود من تكرار نفس المحادثة)
 */
export function dialogueReward(prev, stars) {
  const { dialogueComplete, dialogueStar } = ECONOMY.earn;
  const base = prev?.done ? 0 : dialogueComplete - dialogueStar;
  return base + Math.max(0, stars - (prev?.best || 0)) * dialogueStar;
}

const CONTRACTIONS = [
  [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/\bi'm\b/g, 'i am'],
  [/n't\b/g, ' not'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'], [/'d\b/g, ' would'],
  [/\b(it|that|what|there|here|he|she|let)'s\b/g, '$1 is'],
];

/** كلمات الجملة بعد توحيد الشكل (حروف صغيرة، بلا علامات، فك الاختصارات) */
export function speechWords(text) {
  let t = String(text).toLowerCase().replace(/[’‘]/g, "'");
  for (const [re, rep] of CONTRACTIONS) t = t.replace(re, rep);
  return t.replace(/[^a-z0-9' ]+/g, ' ').replace(/'/g, '').split(/\s+/).filter(Boolean);
}

/** نسبة تطابق ما قلته مع الجملة المطلوبة: أطول تسلسل مشترك من الكلمات ÷ طول الجملة */
export function speechMatch(expected, heard) {
  const a = speechWords(expected);
  const b = speechWords(heard);
  if (!a.length) return 0;
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  const extra = Math.max(0, b.length - a.length); // كلام زائد كثير يقلل النتيجة قليلاً
  return Math.max(0, (dp[a.length][b.length] - extra * 0.25) / a.length);
}
