// يطبّق نتيجة فحص الموسيقى على فهارس الحلقات:
//   node tools/clean-episodes.mjs <مجلد scan> [--write]
// - حلقة بدون موسيقى: تبقى كما هي.
// - موسيقى في المقدمة أو الخاتمة، أو فاصل قصير: تبقى، ويُكتب مكانها في k فيقفز فوقها المشغّل.
// - غير ذلك، أو لم تُفحص: تُحذف.
// الفحص الكامل من tools/music-scan.py، والكتب الطويلة من tools/music-sample.py (وما يُشك فيه يُفحص كاملاً).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { FEEDS } from '../src/data/feeds.js';
import { TH, plan } from './music-rule.mjs';

const [dir, flag] = process.argv.slice(2);
const norm = (u) => u.replace('https://www.archive.org', 'https://archive.org');
const load = (name) => {
  const p = path.join(dir, name);
  return new Map(existsSync(p) ? Object.entries(JSON.parse(readFileSync(p))).map(([u, r]) => [norm(u), r]) : []);
};
const suspects = {};
let total = 0;
for (const f of FEEDS) {
  const file = new URL(`../src/data/episodes/${f.id}.json`, import.meta.url);
  const eps = JSON.parse(readFileSync(file));
  const full = load(`${f.id}.json`);
  const sample = load(`${f.id}.sample.json`);
  const keep = [];
  let skip = 0;
  let sampled = 0;
  let rejected = 0;
  for (const { k: _, ...e } of eps) {
    const r = full.get(norm(e.u));
    if (r && !r.err) {
      const k = plan(r);
      if (!k) { rejected++; continue; }
      if (k.length) skip++;
      keep.push({ ...e, s: Math.round(r.dur), ...(k.length ? { k } : {}) });
      continue;
    }
    const s = sample.get(norm(e.u));
    if (Array.isArray(s) && s.every((x) => x !== null && x <= TH)) { sampled++; keep.push(e); } else (suspects[f.id] ??= []).push(e.t);
  }
  total += keep.length;
  console.log(f.id.padEnd(16), `${keep.length}/${eps.length}`.padStart(8), ` تخطٍّ ${skip}، فحص سريع ${sampled}، مرفوضة ${rejected}، تحتاج فحصاً كاملاً ${suspects[f.id]?.length || 0}`);
  if (flag === '--write') writeFileSync(file, `[\n${keep.map((e) => JSON.stringify(e)).join(',\n')}\n]\n`);
}
console.log('المجموع', total);
for (const [id, list] of Object.entries(suspects)) console.log(id, list.length > 12 ? `${list.length} حلقة` : list.join(' | '));
