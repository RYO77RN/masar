// التواريخ: نعتمد "يوم محلي" بصيغة YYYY-MM-DD للستريك والإحصاءات اليومية.

export const DAY_MS = 86400000;

export function dayKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const today = () => dayKey(new Date());

export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

/** عدد الأيام بين يومين (b - a) */
export function daysBetween(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / DAY_MS);
}

export function lastNDays(n, end = today()) {
  return Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));
}

const fmt = new Intl.DateTimeFormat('ar-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' });
const fmtShort = new Intl.DateTimeFormat('ar-u-nu-latn-ca-gregory', { day: 'numeric', month: 'short' });
export const formatDate = (ts) => fmt.format(new Date(ts));
export const formatShort = (ts) => fmtShort.format(new Date(ts));

/** "بعد 3 أيام" / "بعد 5 ساعات" — للموعد القادم للمراجعة */
export function relativeDue(ts, now = Date.now()) {
  const diff = ts - now;
  if (diff <= 0) return 'مستحقة الآن';
  const mins = Math.round(diff / 60000);
  if (mins < 60) return `بعد ${mins} دقيقة`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `بعد ${hours} ساعة`;
  const days = Math.round(hours / 24);
  if (days < 31) return `بعد ${days} يوم`;
  const months = Math.round(days / 30);
  return `بعد ${months} شهر`;
}

export function formatDuration(ms) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} ث`;
  const m = Math.floor(s / 60);
  return `${m} د ${s % 60} ث`;
}
