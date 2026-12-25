// ملف التقدّم: نفس الملف للنسخ الاحتياطي وللنقل لجهاز ثاني. نص واحد «MASAR1:» وبعده البيانات مضغوطة (gzip + base64)،
// فيمرّ من واتساب والإيميل كملف txt عادي، وأي نقص فيه ينكشف عند فك الضغط قبل ما يلمس تقدّمك.
import { SCHEMA_VERSION } from './schema.js';

const MAGIC = 'MASAR1:';

async function pipe(bytes, stream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
}
function toBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export async function packProgress(state, logs) {
  const json = JSON.stringify({ app: 'EnglishPath', exportedAt: new Date().toISOString(), state, logs });
  if (!globalThis.CompressionStream) return json; // متصفح قديم: نص JSON عادي، والاستعادة تفهم الاثنين
  return MAGIC + toBase64(await pipe(new TextEncoder().encode(json), new CompressionStream('gzip')));
}

const bad = (text) => Object.assign(new Error(text), { friendly: true });

/** يقرأ ملف التقدّم (أو نسخة JSON من الإصدارات السابقة) ويتأكد أنه كامل وصالح. لا يغيّر شيئاً */
export async function readProgress(text) {
  const raw = String(text).replace(/^\uFEFF/, '').trim();
  let json = raw;
  if (raw.startsWith(MAGIC)) {
    try {
      const bin = atob(raw.slice(MAGIC.length).replace(/\s+/g, ''));
      json = new TextDecoder().decode(await pipe(Uint8Array.from(bin, (c) => c.charCodeAt(0)), new DecompressionStream('gzip')));
    } catch { throw bad('الملف ناقص أو تغيّر أثناء النقل. احفظه من جديد وأرسله كملف، مو كنص منسوخ'); }
  }
  let data;
  try { data = JSON.parse(json); } catch { throw bad('هذا مو ملف تقدّم من مسار'); }
  const s = data?.state;
  if (data?.app !== 'EnglishPath' || !s || typeof s !== 'object') throw bad('هذا مو ملف تقدّم من مسار');
  if (s.version > SCHEMA_VERSION) throw bad('الملف من نسخة أحدث من مسار. حدّث مسار على هذا الجهاز ثم جرّب مرة ثانية');
  if (!s.profile || !s.cards || !Number.isFinite(s.economy?.points)) throw bad('الملف ناقص، ما فيه كل بيانات التقدّم');
  return { state: s, logs: Array.isArray(data.logs) ? data.logs : [], exportedAt: data.exportedAt || null };
}

/** أرقام تعرّف صاحب الملف عليه، وتُقارن مع تقدّم هذا الجهاز */
export function summarize(state) {
  const e = state.economy;
  return {
    name: state.profile.name || '',
    level: state.profile.level,
    words: Object.values(state.cards).filter((c) => c?.reps > 0).length,
    points: e.points,
    streak: e.streak || 0,
    skins: e.unlocked?.skins?.length || 0,
    stories: Object.values(state.stories || {}).filter((x) => x?.completed).length,
    reports: (state.reports || []).length,
  };
}

/** هل على هذا الجهاز شيء يستحق السؤال قبل استبداله؟ */
export const hasProgress = (state) => state.profile.onboarded && (Object.keys(state.cards).length > 0 || state.economy.spent > 0 || state.reports.length > 0);
