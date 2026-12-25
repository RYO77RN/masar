// يجهّز نسخة الموقع للنشر: ملفات الواجهة فقط في release/web، وبصمات SHA-256 لملفات exe.
//   node tools/build-web.mjs
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const REL = path.join(ROOT, 'release');
const WEB = path.join(REL, 'web');

await rm(WEB, { recursive: true, force: true });
await mkdir(WEB, { recursive: true });
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'assets', 'src']) await cp(path.join(ROOT, f), path.join(WEB, f), { recursive: true });
// رؤوس Cloudflare Pages وNetlify: تسمح للصوت الطبيعي باستخدام أكثر من نواة، وبدونها يشتغل أبطأ
await writeFile(path.join(WEB, '_headers'), `/*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: credentialless
  X-Content-Type-Options: nosniff
`);
let files = 0; let bytes = 0; let biggest = [0, ''];
for (const f of await readdir(WEB, { recursive: true, withFileTypes: true })) {
  if (!f.isFile()) continue;
  const { size } = await stat(path.join(f.parentPath, f.name));
  files++; bytes += size;
  if (size > biggest[0]) biggest = [size, f.name];
}
console.log(`release/web: ${files} files, ${(bytes / 1e6).toFixed(0)} MB, biggest ${biggest[1]} ${(biggest[0] / 1048576).toFixed(1)} MiB`);
if (biggest[0] > 25 * 1048576) { console.error('ملف أكبر من 25 MiB: Cloudflare Pages يرفضه'); process.exit(1); }

const exes = (await readdir(REL)).filter((f) => f.endsWith('.exe'));
const sums = [];
for (const f of exes) sums.push(`${createHash('sha256').update(await readFile(path.join(REL, f))).digest('hex')}  ${f}`);
if (sums.length) { await writeFile(path.join(REL, 'SHA256SUMS.txt'), `${sums.join('\n')}\n`); console.log(sums.join('\n')); }
if (!existsSync(path.join(WEB, 'index.html'))) process.exit(1);
