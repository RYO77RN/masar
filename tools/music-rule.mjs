// قاعدة الموسيقى: تحوّل درجات الفحص (tools/music-scan.py) إلى أماكن يتخطاها المشغّل، أو ترفض الحلقة.
export const TH = 0.15; // درجة YAMNet التي نعتبرها موسيقى (الموسيقى تحت الكلام تعطي درجة منخفضة)
const EDGE = 45;      // مقدمة أو خاتمة
const MAX_EDGE = 50;  // أطول مقدمة/خاتمة نتخطاها
const MAX_MID = 12;   // أطول فاصل في المنتصف

/** مقاطع الموسيقى [بداية، نهاية] بالثواني. r.m درجة لكل r.per ثانية، بايت لكل درجة */
export function segments(r) {
  const m = Buffer.from(r.m, 'base64');
  const per = r.per;
  const on = [...m].map((_, i) => ((m[i - 1] ?? m[i]) + m[i] + (m[i + 1] ?? m[i])) / 765 > TH);
  const out = [];
  on.forEach((v, i) => {
    if (!v) return;
    const last = out.at(-1);
    if (last && i * per - last[1] < 3) last[1] = (i + 1) * per;
    else out.push([i * per, (i + 1) * per]);
  });
  return out.filter(([a, b]) => b - a >= 1.4);
}

/** قائمة التخطي (فارغة = الحلقة نظيفة)، أو null إذا الحلقة غير مناسبة */
export function plan(r) {
  const segs = segments(r);
  if (!segs.length) return [];
  const { dur } = r;
  const edge = Math.min(EDGE, dur / 3); // الحلقة القصيرة مقدمتها وخاتمتها أقصر، فلا تتداخلان
  const head = segs.filter(([a, b]) => b <= edge + 5 && a < edge);
  const tail = segs.filter((s) => !head.includes(s) && s[0] >= dur - edge - 5);
  const mid = segs.filter((s) => !head.includes(s) && !tail.includes(s));
  if (mid.length > 2 || mid.some(([a, b]) => b - a > MAX_MID)) return null;
  const k = [];
  if (head.length) {
    const [a, b] = [head[0][0], head.at(-1)[1]];
    if (b - a > MAX_EDGE) return null;
    k.push([a < 8 ? 0 : a - 0.4, b + 0.3]);
  }
  k.push(...mid.map(([a, b]) => [a - 0.4, b + 0.3]));
  if (tail.length) {
    const a = tail[0][0];
    const b = tail.at(-1)[1];
    if (dur - a > MAX_EDGE + 5) return null;
    k.push([a - 0.4, b > dur - 6 ? dur : b + 0.3]);
  }
  return k.map(([a, b]) => [Math.round(a * 10) / 10, Math.round(b * 10) / 10]);
}
