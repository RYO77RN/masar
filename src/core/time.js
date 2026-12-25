// تنسيق الأزمنة والأحجام للعرض (أرقام غربية)
export function clock(sec) {
  const t = Math.max(0, Math.floor(sec || 0));
  const hh = Math.floor(t / 3600);
  const mm = Math.floor((t % 3600) / 60);
  return `${hh ? `${hh}:${String(mm).padStart(2, '0')}` : mm}:${String(t % 60).padStart(2, '0')}`;
}
export const mins = (sec) => Math.floor((sec || 0) / 60);
export const minutesLabel = (sec) => `${Math.max(1, Math.round((sec || 0) / 60))} د`;
/** عدد دقائق مكتوب بالعربي الصحيح */
export const arMinutes = (n) => (n === 1 ? 'دقيقة' : n === 2 ? 'دقيقتان' : n <= 10 ? `${n} دقائق` : `${n} دقيقة`);
/** مدة تقريبية بالعربي الصحيح: 3 أيام، أسبوعين، 5 أشهر */
export function arSpan(days) {
  const say = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`);
  if (days < 14) return say(Math.max(1, Math.round(days)), 'يوم', 'يومين', 'أيام', 'يوم');
  if (days < 77) return say(Math.round(days / 7), 'أسبوع', 'أسبوعين', 'أسابيع', 'أسبوع');
  return say(Math.round(days / 30.4), 'شهر', 'شهرين', 'أشهر', 'شهر');
}
export const megabytes = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${b >= 1e7 ? Math.round(b / 1e6) : (b / 1e6).toFixed(1)} MB`);
