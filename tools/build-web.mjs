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
// صورة ووصف يطلعون لما ينرسل الرابط في واتساب وغيره (العنوان الكامل مطلوب)
const SITE = 'https://masar-go.pages.dev';
const TITLE = 'مسار: إنجليزي من A1 إلى C1، مشروح بالعربي';
const ABOUT = '11,566 كلمة و77 درس قواعد، وقصص وبودكاست ومحادثات. مجاني وبدون حساب.';
await cp(path.join(ROOT, 'docs', 'images', 'social.jpg'), path.join(WEB, 'assets', 'social.jpg'));
const html = await readFile(path.join(WEB, 'index.html'), 'utf8');
if (!html.includes('</title>')) throw new Error('index.html: ما لقينا العنوان');
await writeFile(path.join(WEB, 'index.html'), html.replace('</title>', `</title>
  <meta name="description" content="${ABOUT}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${SITE}/">
  <meta property="og:title" content="${TITLE}">
  <meta property="og:description" content="${ABOUT}">
  <meta property="og:image" content="${SITE}/assets/social.jpg">
  <meta property="og:locale" content="ar_SA">
  <meta name="twitter:card" content="summary_large_image">`));
// بدون هذا الملف ترد Cloudflare بصفحة البداية على أي ملف ناقص، فيحفظها عامل الخدمة على إنها تسجيل صوت
await writeFile(path.join(WEB, '404.html'), `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>الصفحة مو موجودة | مسار</title>
  <link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/css/fonts.css">
  <style>
    body { font: 400 18px/1.7 'Masar Ar', system-ui, sans-serif; margin: 0; min-height: 100vh; display: grid; place-content: center; justify-items: start; padding: 24px; }
    h1 { font-size: 28px; font-weight: 600; margin: 0 0 8px; }
    p { margin: 0 0 24px; }
    a { background: #0a6644; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 10px; }
  </style>
</head>
<body>
  <h1>الصفحة هذي مو موجودة</h1>
  <p>ممكن الرابط ناقص أو قديم</p>
  <a href="/">افتح مسار</a>
</body>
</html>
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
