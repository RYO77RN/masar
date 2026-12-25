// يبني قوائم فصول الكتب المسموعة من واجهة LibriVox وأحجامها من archive.org:
//   node tools/build-audiobooks.mjs            كل الكتب
//   node tools/build-audiobooks.mjs lv-oz      كتاب واحد
// بعده شغّل tools/music-scan.py على نفس الكتب، ثم tools/clean-episodes.mjs
import { writeFile } from 'node:fs/promises';
import { AUDIOBOOKS } from '../src/data/audiobooks.js';

const only = process.argv.slice(2);
const get = async (u) => { for (let i = 0; ; i++) { try { const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (audiobook-index)' } }); if (!r.ok) throw new Error(r.status); return await r.json(); } catch (e) { if (i > 3) throw e; await new Promise((ok) => setTimeout(ok, 1500 * (i + 1))); } } };

const small = new Set('a an the of in on at to and or for from with by'.split(' '));
/** عناوين LibriVox مكتوبة بأشكال كثيرة: 02 - X / Chapter 02 - X / THE X */
export function cleanTitle(raw, n) {
  let t = raw.replace(/\s+/g, ' ').replace(/[–—]/g, '-').trim();
  t = t.replace(/^\d{1,3}\s*[-.:]\s*/, '').replace(/^chapters?\s+0*(\d+)\s*(?:-|through|to|and|&)\s*0*(\d+)$/i, 'Chapters $1–$2').replace(/^chapter\s+0*(\d+|[ivxlc]+)\s*[-.:,]\s*(?=\S)/i, '').replace(/^chapter\s+([ivxlc]+|0*\d+)$/i, '').trim();
  if (!t) return `Chapter ${n}`;
  if (t === t.toUpperCase()) t = t.toLowerCase().split(' ').map((w, i) => (i && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
  return t.replace(/\s*\/\s*0?\d+\s*-\s*/g, ' / ');
}

if (process.argv[1]?.endsWith('build-audiobooks.mjs')) {
  await Promise.all(AUDIOBOOKS.filter((b) => !only.length || only.includes(b.id)).map(async (b) => {
    const eps = [];
    for (const id of b.librivox) {
      const { books: [x] } = await get(`https://librivox.org/api/feed/audiobooks/?format=json&extended=1&id=${id}`);
      const ident = x.sections[0].listen_url.split('/download/')[1].split('/')[0];
      const size = new Map((await get(`https://archive.org/metadata/${ident}`)).files.map((f) => [f.name, Number(f.size || 0)]));
      for (const s of x.sections) {
        const u = s.listen_url.replace(/^https?:\/\/(www\.)?/, 'https://');
        if (/^(preface|dedication|introduction|note)/i.test(s.title.replace(/^\d+\s*-\s*/, '')) && (s.playtime < 400 || b.id === 'lv-aesop')) continue;
        eps.push({ t: cleanTitle(s.title, eps.length + 1), s: Number(s.playtime), b: size.get(u.split('/').pop()) || 0, u, x: '' });
      }
    }
    await writeFile(new URL(`../src/data/episodes/${b.id}.json`, import.meta.url), JSON.stringify(eps));
    console.log(b.id, eps.length, eps.slice(0, 3).map((e) => e.t).join(' | '));
  }));
}
