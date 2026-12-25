// يجمع ملفات الواجهة في ملف واحد masar.pak يقرأ منه تطبيق ويندوز (desktop/src/pack.rs) بدون فك أي شيء على القرص.
//   node tools/pack-app.mjs <مسار الملف الناتج>
// الشكل: [محتوى الملفات متتالية] [فهرس JSON] [طول الفهرس u64] [طول المحتوى u64] ["MASARPK1"]
// التذييل في الآخر، فالملف نفسه يُقرأ وحده أو ملصوقاً بآخر exe (النسخة المحمولة).
import { createWriteStream } from 'node:fs';
import { mkdir, readFile, readdir } from 'node:fs/promises';
import { deflateRaw } from 'node:zlib';
import { promisify } from 'node:util';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MAGIC = 'MASARPK1';
const deflate = promisify(deflateRaw);

/** extra: ملفات تخص التطبيق وحده وليست في الموقع، { اسمها داخل التطبيق: مسارها } */
export async function packApp(out, extra = {}) {
  const names = ['index.html', 'manifest.webmanifest'];
  for (const dir of ['src', 'assets']) {
    for (const f of await readdir(path.join(ROOT, dir), { recursive: true, withFileTypes: true })) {
      if (f.isFile()) names.push(path.relative(ROOT, path.join(f.parentPath, f.name)).replaceAll('\\', '/'));
    }
  }
  names.push(...Object.keys(extra));
  names.sort();
  await mkdir(path.dirname(out), { recursive: true });
  const file = createWriteStream(out);
  const done = finished(file);
  const write = (buf) => new Promise((ok, no) => file.write(buf, (e) => (e ? no(e) : ok())));
  const index = {};
  let at = 0; let raw = 0;
  for (const name of names) {
    const data = await readFile(extra[name] || path.join(ROOT, name));
    const small = await deflate(data, { level: 9 });
    const packed = small.length < data.length * 0.95; // الصوت والصور مضغوطة أصلاً، فك ضغطها وقت ضائع
    const body = packed ? small : data;
    index[name] = [at, body.length, packed ? data.length : 0];
    await write(body);
    at += body.length; raw += data.length;
  }
  const json = Buffer.from(JSON.stringify(index));
  const tail = Buffer.alloc(16);
  tail.writeBigUInt64LE(BigInt(json.length), 0);
  tail.writeBigUInt64LE(BigInt(at), 8);
  await write(json); await write(tail); await write(Buffer.from(MAGIC));
  file.end(); await done;
  return { files: names.length, raw, size: at + json.length + 24 };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2];
  if (!out) { console.error('usage: node tools/pack-app.mjs <out>'); process.exit(1); }
  const r = await packApp(path.resolve(out));
  console.log(`${r.files} files, ${(r.raw / 1e6).toFixed(0)} MB -> ${(r.size / 1e6).toFixed(0)} MB`);
}
