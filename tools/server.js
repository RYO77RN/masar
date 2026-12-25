// خادم محلي صغير بدون أي مكتبات خارجية.
// Minimal zero-dependency static server. Serves the project on http://localhost:5173
// The port is fixed on purpose: the browser stores your progress per address (origin),
// so always opening the same address keeps your saved data.
//
//   node tools/server.js             يشغّل الخادم ويفتح المتصفح
//   node tools/server.js --no-open   بدون فتح المتصفح (يستخدمه tools/launch.ps1)
//   node tools/server.js --idle 30   يقفل نفسه بعد 30 دقيقة بلا أي طلب (للتشغيل المخفي)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PORT = Number(process.env.PORT || 5173);
const OPEN = !process.argv.includes('--no-open');
const idleArg = process.argv.indexOf('--idle');
const IDLE_MIN = idleArg > -1 ? Number(process.argv[idleArg + 1]) || 30 : 0;
const URL_ = `http://localhost:${PORT}/`;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
};

function openBrowser(url) {
  const cmd = process.platform === 'win32' ? `start "" "${url}"`
    : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

// إغلاق تلقائي عند الخمول: الصفحة المفتوحة ترسل نبضة كل بضع دقائق، فلا يقفل وهي مفتوحة
let idleTimer = null;
function touch() {
  if (!IDLE_MIN) return;
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { console.log('لا يوجد استخدام — إيقاف الخادم.'); process.exit(0); }, IDLE_MIN * 60_000);
}

const server = http.createServer(async (req, res) => {
  touch();
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/__ping') {
      res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store', 'X-EnglishPath': '1' });
      res.end('englishpath');
      return;
    }
    let path = decodeURIComponent(url.pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = resolve(ROOT, '.' + path);
    if (file !== ROOT && !file.startsWith(ROOT + sep)) {
      res.writeHead(403); res.end('Forbidden'); return;
    }
    const data = await readFile(file);
    res.writeHead(200, {
      'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-EnglishPath': '1',
      // عزل الصفحة: يسمح للصوت الطبيعي باستخدام أكثر من نواة
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`المنفذ ${PORT} مستخدم — غالباً الموقع شغّال من قبل. فتح ${URL_}`);
    if (OPEN) openBrowser(URL_);
    setTimeout(() => process.exit(0), 500);
  } else {
    console.error(err);
    process.exit(1);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  touch();
  console.log('');
  console.log('  مسار | EnglishPath');
  console.log(`  الموقع شغّال على: ${URL_}`);
  console.log(IDLE_MIN ? `  يقفل نفسه بعد ${IDLE_MIN} دقيقة بلا استخدام.` : '  لا تقفل هذه النافذة أثناء الاستخدام. (Ctrl+C للإيقاف)');
  console.log('');
  if (OPEN) openBrowser(URL_);
});
