// يجمع المقاطع التي سجّلها record.py في ملفات assets/voice ويكتب الفهرس.
//   node tools/voice/pack.mjs <build>
// اسم كل ملف فيه بصمة محتواه، فالمتصفح يحفظه للأبد وأي تسجيل جديد يأخذ اسماً جديداً.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const build = process.argv[2];
const OUT = fileURLToPath(new URL('../../assets/voice/', import.meta.url));
const clips = JSON.parse(readFileSync(path.join(build, 'texts.json')));
const M = {};
for (const f of readdirSync(build).filter((n) => /^manifest-\d+\.json$/.test(n))) {
  for (const [k, v] of Object.entries(JSON.parse(readFileSync(path.join(build, f))))) if ((v.at || 0) >= (M[k]?.at || 0)) M[k] = v; // الأحدث
}

const groups = new Map();
const missing = [];
const source = new Map(); // المقطع المنسوخ ← أصله
for (const c of clips) {
  if (c.from) { // نسخة من تسجيل موجود
    const key = c.from.find((k) => M[k]);
    if (!key) { missing.push(c.text); continue; }
    M[c.key] = { sig: M[key].sig };
    source.set(c.key, key);
  }
  const m = M[c.key];
  if (!m) { if (!c.base) missing.push(c.text); continue; } // النوع الثاني بنفس النطق: محذوف عمداً
  (groups.get(c.pack) || groups.set(c.pack, []).get(c.pack)).push(c.key);
}
if (missing.length) { console.error('بدون تسجيل:', missing.length, missing.slice(0, 5)); process.exit(1); }

mkdirSync(OUT, { recursive: true });
const keep = new Set();
const packs = [];
const index = [];
let total = 0;
for (const [name, keys] of groups) {
  const bufs = keys.map((k) => readFileSync(path.join(build, 'clips', `${source.get(k) || k}.mp3`)));
  const data = Buffer.concat(bufs);
  const file = `${name}.${createHash('sha256').update(data).digest('hex').slice(0, 8)}.bin`;
  keep.add(file);
  if (!existsSync(path.join(OUT, file))) writeFileSync(path.join(OUT, file), data);
  packs.push([file, keys.length, data.length]);
  total += data.length;
  keys.forEach((k, i) => {
    const b = Buffer.alloc(9);
    b.writeUIntBE(k % 2 ** 48, 0, 6);
    b.writeUIntBE(bufs[i].length, 6, 3);
    index.push(b);
  });
}
const idx = Buffer.concat(index);
const idxFile = `index.${createHash('sha256').update(idx).digest('hex').slice(0, 8)}.bin`;
keep.add(idxFile);
writeFileSync(path.join(OUT, idxFile), idx);
for (const f of readdirSync(OUT)) if (f.endsWith('.bin') && !keep.has(f)) rmSync(path.join(OUT, f)); // نسخ قديمة من نفس التسجيلات
writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ v: 1, index: idxFile, voice: 'Kokoro-82M af_heart / am_michael, Apache-2.0', packs }));
// بصمة كل تسجيل: يستخدمها unpack.mjs و record.py ليعرفا ما تغيّر نصه
writeFileSync(new URL('recorded.json', import.meta.url), `{\n${[...groups.values()].flat().map((k) => `"${k}":"${M[k].sig}"`).join(',\n')}\n}\n`);
console.log(`${index.length} clips, ${packs.length} files, ${(total / 1e6).toFixed(1)} MB`);
