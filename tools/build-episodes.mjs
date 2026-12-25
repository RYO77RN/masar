// يبني فهرس حلقات البودكاست المخزّن داخل التطبيق من خلاصات RSS الرسمية للناشرين.
// الفهرس فقط (العنوان، التاريخ، الرابط) — ملفات الصوت تبقى عند الناشر حتى يحمّلها المستخدم.
//   node tools/build-episodes.mjs            يحدّث كل البرامج
//   node tools/build-episodes.mjs voa-words  يحدّث برنامجاً واحداً
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { SHOWS as FEEDS } from '../src/data/feeds.js';

const OUT = new URL('../src/data/episodes/', import.meta.url);
const only = process.argv.slice(2);
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, '')
  .replace(/&#x([0-9a-f]+);/gi, (_, x) => String.fromCodePoint(parseInt(x, 16)))
  .replace(/&#(\d+);/g, (_, x) => String.fromCodePoint(Number(x)))
  .replace(/&(\w+);/g, (m, x) => ENT[x] ?? m);
const text = (s) => decode(decode(s)).replace(/<[^>]+>/g, ' ').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();
const tag = (x, t) => (x.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`)) || [])[1] || '';
const secs = (d) => { const p = String(d).trim().split(':').map(Number); return p.some(Number.isNaN) ? 0 : p.reduce((a, b) => a * 60 + b, 0); };
const clip = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n)).replace(/[,;:.\s]+$/, '') + '…');
// مواد وكالات الأنباء ليست ملكاً عاماً — نستبعدها إذا ذُكرت في وصف الحلقة
const AGENCY = /\b(associated press|\bAP\b|reuters|agence france|\bAFP\b)/;

export function parseFeed(xml, feed) {
  const seen = new Set();
  return xml.split(/<item[\s>]/).slice(1).map((it) => {
    const url = decode((it.match(/<enclosure[^>]*\burl="([^"]+)"/) || [])[1] || '').replace(/^https:\/\/chrt\.fm\/track\/\w+\//, 'https://'); // بدون وسيط الإحصاء
    const type = (it.match(/<enclosure[^>]*\btype="([^"]+)"/) || [])[1] || '';
    const desc = text(tag(it, 'description') || tag(it, 'itunes:summary'));
    return {
      t: text(tag(it, 'title')).replace(/\s*[-|]\s*(VOA Learning English|[A-Z][a-z]+ \d{1,2}, \d{4})$/, ''),
      d: new Date(tag(it, 'pubDate')).toISOString().slice(0, 10),
      s: secs(tag(it, 'itunes:duration')),
      b: Number((it.match(/<enclosure[^>]*\blength="(\d+)"/) || [])[1] || 0),
      u: url, x: clip(desc, 170), type, agency: AGENCY.test(desc),
    };
  }).filter((e) => {
    if (!e.u || !e.t || seen.has(e.u) || (e.type && !e.type.startsWith('audio'))) return false;
    if (feed.download && e.agency) return false;
    seen.add(e.u);
    return true;
  }).slice(0, feed.max || 250).map(({ type, agency, ...e }) => e);
}

if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('build-episodes.mjs')) {
  await mkdir(OUT, { recursive: true });
  const jobs = FEEDS.filter((f) => !only.length || only.includes(f.id));
  let total = 0;
  const run = async () => {
    while (jobs.length) {
      const f = jobs.shift();
      const file = new URL(`${f.id}.json`, OUT);
      try {
        const res = await fetch(f.feed, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'podcast-client' } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const list = parseFeed(await res.text(), f);
        if (!list.length) throw new Error('لا توجد حلقات');
        await writeFile(file, `[\n${list.map((e) => JSON.stringify(e)).join(',\n')}\n]\n`);
        total += list.length;
        console.log(`${f.id.padEnd(16)} ${String(list.length).padStart(4)}  ${list.at(-1).d} → ${list[0].d}  ${list[0].t.slice(0, 60)}`);
      } catch (err) {
        const old = await readFile(file, 'utf8').then((x) => JSON.parse(x).length).catch(() => 0);
        console.log(`${f.id.padEnd(16)} فشل (${err.message}) — بقيت النسخة السابقة: ${old} حلقة`);
        total += old;
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, run));
  console.log(`المجموع: ${total} حلقة`);
}
