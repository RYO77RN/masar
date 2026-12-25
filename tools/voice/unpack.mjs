// يرجّع المقاطع المسجّلة من assets/voice إلى مجلد build، فلا يُعاد تسجيلها عند إضافة نصوص جديدة:
//   node tools/voice/unpack.mjs build
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const build = process.argv[2];
const dir = new URL('../../assets/voice/', import.meta.url);
const sigs = JSON.parse(readFileSync(new URL('recorded.json', import.meta.url)));
const full = new Map(Object.keys(sigs).map((k) => [Number(k) % 2 ** 48, k])); // الفهرس يحفظ 48 بت من المفتاح
const meta = JSON.parse(readFileSync(new URL('index.json', dir)));
const index = readFileSync(new URL(meta.index, dir));
mkdirSync(path.join(build, 'clips'), { recursive: true });
let p = 0;
for (const [file, count] of meta.packs) {
  const data = readFileSync(new URL(file, dir));
  let at = 0;
  for (let i = 0; i < count; i++, p += 9) {
    const len = index.readUIntBE(p + 6, 3);
    writeFileSync(path.join(build, 'clips', `${full.get(index.readUIntBE(p, 6))}.mp3`), data.subarray(at, at + len));
    at += len;
  }
}
writeFileSync(path.join(build, 'manifest-0.json'), JSON.stringify(Object.fromEntries(Object.entries(sigs).map(([k, sig]) => [k, { sig }]))));
console.log(p / 9, 'clips');
