// يقارن نطق g2p.js بمرجع misaki:  node tools/voice/g2p-check.mjs ref.json
import { readFileSync } from 'node:fs';
import { makeG2P, parseDict } from '../../src/services/g2p.js';

const g = makeG2P(parseDict(readFileSync(new URL('../../assets/voice/engine/dict.txt', import.meta.url), 'utf8')));
const bare = (p) => p.replace(/[ˈˌ]/g, '');
const words = (p) => p.replace(/[.,!?;:—…"“”()]/g, ' ').split(/\s+/).filter(Boolean);
let same = 0, sounds = 0, total = 0, len = 0;
const diff = new Map();
for (const r of JSON.parse(readFileSync(process.argv[2]))) {
  const a = words(r.ps), b = words(g(r.text));
  if (a.length !== b.length) { len++; if (len <= 15) console.log('LEN', r.text.slice(0, 90), '\n   ', r.ps.slice(0, 110), '\n   ', g(r.text).slice(0, 110)); continue; }
  a.forEach((x, i) => {
    total++;
    if (x === b[i]) same++;
    if (bare(x) === bare(b[i])) { sounds++; return; }
    const k = `${x} ≠ ${b[i]}`;
    const d = diff.get(k) || { n: 0, t: r.text };
    d.n++;
    diff.set(k, d);
  });
}
console.log(`words ${total}  exact ${(same / total * 100).toFixed(2)}%  same sounds ${(sounds / total * 100).toFixed(2)}%  different split ${len}`);
for (const [k, d] of [...diff].sort((x, y) => y[1].n - x[1].n).slice(0, 45)) console.log(d.n, k, '|', d.t.slice(0, 80));
