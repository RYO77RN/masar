// يبني تطبيق ويندوز (Tauri / Rust) في مجلد release: ملف تثبيت، ونسخة محمولة من ملف واحد.
//   node tools/build-exe.mjs
// يحتاج: Rust، وأدوات C++ من Visual Studio Build Tools، و npm install داخل desktop (مرة واحدة).
import { execFileSync, spawn } from 'node:child_process';
import { createReadStream, createWriteStream } from 'node:fs';
import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { packApp } from './pack-app.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const APP = path.join(ROOT, 'desktop');
const OUT = path.join(ROOT, 'release');
const TARGET = path.resolve(process.env.CARGO_TARGET_DIR || path.join(APP, 'target'));

const { version } = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
const cargo = (await readFile(path.join(APP, 'Cargo.toml'), 'utf8')).match(/^version = "(.+)"/m)?.[1];
const site = (await readFile(path.join(ROOT, 'src/config.js'), 'utf8')).match(/version: '(.+?)'/)?.[1];
if (version !== cargo || version !== site) { console.error(`رقم الإصدار مختلف: package.json ${version}، Cargo.toml ${cargo}، config.js ${site}`); process.exit(1); }

const pak = path.join(APP, 'gen', 'masar.pak');
const licenses = path.join(APP, 'gen', 'app-licenses.txt');
await mkdir(path.dirname(licenses), { recursive: true });
await writeFile(licenses, await collectLicenses());
const p = await packApp(pak, { 'assets/app-licenses.txt': licenses });
console.log(`masar.pak: ${p.files} files, ${mb(p.raw)} -> ${mb(p.size)}`);

const nsis = path.join(TARGET, 'release', 'bundle', 'nsis');
await rm(nsis, { recursive: true, force: true });
const code = await new Promise((done) => spawn(process.execPath, [path.join(APP, 'node_modules/@tauri-apps/cli/tauri.js'), 'build', ...process.argv.slice(2)],
  { cwd: APP, stdio: 'inherit' }).on('exit', done));
if (code) process.exit(code);

await mkdir(OUT, { recursive: true });
const setup = (await readdir(nsis)).find((f) => f.endsWith('-setup.exe'));
const files = [`Masar-Setup-${version}.exe`, `Masar-Portable-${version}.exe`].map((f) => path.join(OUT, f));
await copyFile(path.join(nsis, setup), files[0]);
// المحمولة: البرنامج وبعده masar.pak في نفس الملف، فتفتح مباشرة بدون فك ضغط على القرص
await copyFile(path.join(TARGET, 'release', 'Masar.exe'), files[1]);
await pipeline(createReadStream(pak), createWriteStream(files[1], { flags: 'a' }));
await rm(pak); // أكثر من 200 ميجا، ويُبنى من جديد كل مرة
for (const f of files) console.log(`${path.basename(f)}: ${mb((await stat(f)).size)}`);

/** رخص مكتبات Rust الداخلة في البرنامج: أغلبها MIT وتشترط إرفاق نصها */
async function collectLicenses() {
  const meta = JSON.parse(execFileSync('cargo', ['metadata', '--format-version', '1', '--locked', '--filter-platform', 'x86_64-pc-windows-msvc'], { cwd: APP, maxBuffer: 1 << 28 }));
  const used = new Set(meta.resolve.nodes.map((n) => n.id));
  const texts = new Map();
  const list = [];
  for (const pkg of meta.packages.filter((x) => used.has(x.id) && x.source).sort((a, b) => a.name.localeCompare(b.name))) {
    list.push(`${pkg.name} ${pkg.version} | ${pkg.license || 'see text'} | ${pkg.repository || ''}`);
    const dir = path.dirname(pkg.manifest_path);
    for (const f of await readdir(dir)) {
      if (!/^(licen[sc]e|copying|notice|copyright)/i.test(f) || !(await stat(path.join(dir, f))).isFile()) continue;
      const text = (await readFile(path.join(dir, f), 'utf8')).replaceAll('\r', '').trim();
      texts.set(text, [...(texts.get(text) || []), `${pkg.name} ${pkg.version}`]);
    }
  }
  return `Masar for Windows: open source libraries\n\n${list.join('\n')}\n\n${[...texts].map(([t, who]) => `${'='.repeat(78)}\n${who.join(', ')}\n${'-'.repeat(78)}\n${t}\n`).join('\n')}`;
}

function mb(n) { return `${(n / 1e6).toFixed(0)} MB`; }
