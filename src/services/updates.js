// تنبيه النسخة الجديدة في تطبيق ويندوز: مرة في اليوم يسأل GitHub عن آخر إصدار منشور. ما يحمّل ولا يثبّت شي بنفسه.
// الموقع ما يحتاجه: عامل الخدمة يجيب آخر نسخة مع كل فتح.
import { APP, DESKTOP } from '../config.js';
import { getState, update } from '../core/store.js';
import { DAY_MS } from '../core/date.js';

const listeners = new Set();
export const onUpdate = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

const parts = (v) => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(v ?? '').trim())?.slice(1).map(Number) ?? null;

/** هل a أحدث من b؟ رقم مكتوب بصيغة غير 1.2.3 ما يعتبر أحدث */
export function newerThan(a, b) {
  const x = parts(a);
  const y = parts(b);
  if (!x || !y) return false;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}

/** رد GitHub → { version, url }، أو null إذا ما هو إصدار منشور من مستودع مسار */
export function readRelease(r, repo = APP.repo) {
  if (!r || r.draft || r.prerelease || !parts(r.tag_name)) return null;
  const url = String(r.html_url || '');
  return url.startsWith(`https://github.com/${repo}/releases/`) ? { version: parts(r.tag_name).join('.'), url } : null;
}

/** النسخة الأحدث التي لم يخفِ المستخدم تنبيهها */
export function pendingUpdate(s = getState()) {
  const u = s.meta.update;
  return s.profile.updates && newerThan(u.version, APP.version) && u.hidden !== u.version && u.url ? { version: u.version, url: u.url } : null;
}

export const hideUpdate = () => update((s) => { s.meta.update.hidden = s.meta.update.version; });

let busy = false;
export async function checkUpdate(now = Date.now()) {
  const s = getState();
  if (!DESKTOP || busy || !s.profile.updates || Math.abs(now - s.meta.update.at) < DAY_MS) return;
  busy = true;
  try {
    const res = await fetch(`https://api.github.com/repos/${APP.repo}/releases/latest`, {
      cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10_000),
    });
    const found = res.ok ? readRelease(await res.json()) : null; // 404 = ما فيه إصدار منشور بعد
    update((st) => { Object.assign(st.meta.update, { at: now }, found); });
    if (found) [...listeners].forEach((fn) => fn());
  } catch { /* بدون نت: نجرّب في الفتحة الجاية */ } finally { busy = false; }
}
