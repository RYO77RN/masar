// أدوات عامة صغيرة (بدون DOM — قابلة للاختبار في Node)

export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
export const pct = (x) => `${Math.round((x || 0) * 100)}%`;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const sample = (arr, n) => shuffle(arr).slice(0, n);

/** اختيار عشوائي موزون: items = [{ value, weight }] */
export function weightedPick(items) {
  const total = items.reduce((s, it) => s + it.weight, 0);
  let r = Math.random() * total;
  for (const it of items) {
    r -= it.weight;
    if (r <= 0) return it.value;
  }
  return items[items.length - 1]?.value;
}

/** مسافة التحرير (Levenshtein) — لاكتشاف الأخطاء الإملائية البسيطة */
export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** تشابه بين كلمتين (0..1) */
export const similarity = (a, b) => 1 - levenshtein(a, b) / Math.max(a.length, b.length, 1);

/** للمقارنة فقط: يتجاهل حالة الأحرف، النبرات (cliché)، الشرطة، وعلامة السؤال */
export const normalizeAnswer = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[’']/g, "'").replace(/[?!.,-]/g, ' ').trim().replace(/\s+/g, ' ');

/** صيغة عدد بالعربية: 1 نقطة، 2 نقطتان… (مبسطة) */
/** العدد مع معدوده: مفرد، مثنى، جمع (3 إلى 10)، ثم تمييز مفرد */
export const arNum = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? few : many}`);
/** عدد الكلمات بالعربي: كلمة واحدة، كلمتين، 5 كلمات، 20 كلمة */
export const arWords = (n) => arNum(n, 'كلمة واحدة', 'كلمتين', 'كلمات', 'كلمة');

export function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}
