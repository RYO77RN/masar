// يبني src/data/top3000.js: أشهر 3000 كلمة بترتيب الاستخدام، مقسومة على 30 خطوة.
//   node tools/path/build-top.mjs <NGSL_1.2_stats.csv>
// الترتيب من New General Service List 1.2 (Browne, Culligan, Phillips)، ورخصتها CC BY-SA 4.0 والملف الناتج مثلها.
// الملف من https://www.newgeneralservicelist.com/new-general-service-list
import { readFileSync, writeFileSync } from 'node:fs';
import { lexicon } from '../../src/data/lexicon.js';
import { levelUnits } from '../../src/engine/path.js';

const OUT = new URL('../../src/data/top3000.js', import.meta.url);
const SIZE = 3000;
const STEP = 100;
const split = (s) => s.trim().split(/\s*,\s*/);
lexicon.init([]);
const all = lexicon.all();
const byWord = new Map();
for (const e of all) byWord.set(e.w.toLowerCase(), [...(byWord.get(e.w.toLowerCase()) || []), e]);

// إملاء القائمة أمريكي، وعندنا البريطاني. وبعض الأفعال عندنا بصفتها الأشهر (amaze ← amazing)
const OURS = Object.fromEntries(split(`center:centre, color:colour, behavior:behaviour, favorite:favourite, favor:favour, labor:labour, defense:defence, neighbor:neighbour,
  neighborhood:neighbourhood, theater:theatre, honor:honour, humor:humour, harbor:harbour, gray:grey, meter:metre, offense:offence, dialog:dialogue, catalog:catalogue,
  judgment:judgement, license:licence, analyze:analyse, fulfill:fulfil, tire:tyre, program:programme, toward:towards, okay:ok, mom:mum, stair:stairs, statistic:statistics,
  amaze:amazing, bore:boring, complicate:complicated, fascinate:fascinating, depress:depressed, rid:get rid of`).map((p) => p.split(':')));
// ما تناسب جمهور التطبيق، أو تصريف نادر لكلمة موجودة (found أسّس، shot، wed)
const SKIP = new Set(split('sex, sexual, gay, beer, wine, pub, damn, god, vice, abortion, hell, found, shot, wed, situate, pro'));
// القائمة تجمع الضمير بكل أشكاله في كلمة، ونحن نعرض كل شكل بعد أصله
const FORMS = { a: 'an', i: 'me, my', you: 'your', he: 'him, his', she: 'her', it: 'its', we: 'us, our', they: 'them, their', this: 'these', that: 'those' };
// الأعداد والأيام والشهور ليست في القائمة، ومكانها بعد أول 200 كلمة
const COUNTING = split(`two, three, four, five, six, seven, eight, nine, ten, eleven, twelve, thirteen, fourteen, fifteen, sixteen, seventeen, eighteen, nineteen, twenty,
  thirty, forty, fifty, sixty, seventy, eighty, ninety, hundred, thousand, million, zero, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday,
  January, February, March, April, May, June, July, August, September, October, November, December`);
// أشهر كلمات A2 اليومية التي تكمّل العدد بعد كلمات A1
const MORE = split(`best, better, worst, worse, married, wedding, worried, surprised, lost, broken, meaning, feeling, password, download, upload, battery, keyboard, calendar,
  notebook, vocabulary, certificate, receipt, clever, polite, rude, scared, dentist, pharmacy, fever, headache, recipe, oven, pepper, beef, garage, blanket, pillow,
  luggage, visa, mosque, palace, stadium, robot, writing, chef, architect, mechanic, nephew, niece, handsome, intelligent, midnight, exit, geography, biology, chemistry, physics, gym, insect, tiger, wolf, shark`);

const ids = [];
const used = new Set();
const put = (e) => { if (e && !used.has(e.id)) { used.add(e.id); ids.push(e.id); } };
const find = (w, pos) => { const list = byWord.get(w.toLowerCase()) || []; return pos ? list.find((e) => e.pos === pos) : list[0]; };

const rows = readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).slice(1).filter(Boolean).map((l) => l.split(',')[0].trim());
let counted = false;
const missing = [];
for (const raw of rows) {
  if (SKIP.has(raw)) continue;
  if (!counted && ids.length >= 200) { for (const w of COUNTING) put(find(w, w === 'May' ? 'n' : undefined)); counted = true; }
  const e = find(raw, raw === 'may' ? 'modal' : undefined) || (OURS[raw] && find(OURS[raw]));
  if (!e) { missing.push(raw); continue; }
  put(e);
  for (const f of FORMS[raw.toLowerCase()]?.split(', ') || []) put(find(f));
}
const fromList = ids.length;
// بقية كلمات A1 المفردة بترتيب تعلّمها، ثم المختارة من A2
const daily = levelUnits('A1').flatMap((u) => u.ids).map((id) => lexicon.get(id)).filter((e) => !e.w.includes(' ') && e.pos !== 'phr' && !['grapes', 'parents'].includes(e.w)); // جمع لكلمة موجودة
for (const e of [...daily, ...MORE.map((w) => find(w) || console.log('ليست عندنا:', w))]) if (ids.length < SIZE) put(e);

if (missing.length) console.log('ناقص:', missing.join(' '));
const top = all.filter((e) => e.source === 'top' && !used.has(e.id)).map((e) => e.id);
if (top.length) console.log('كلمات في words/top.js خارج القائمة:', top.join(' '));
console.log(`${ids.length} كلمة: ${fromList} من القائمة والأعداد، ${ids.length - fromList} من A1 وA2`);
if (ids.length !== SIZE || missing.length) process.exit(1);
const lines = Array.from({ length: SIZE / STEP }, (_, i) => `  '${ids.slice(i * STEP, (i + 1) * STEP).join(', ').replaceAll("'", "\\'")}',`);
writeFileSync(OUT, `// يُبنى بـ tools/path/build-top.mjs. لا تعدّله يدوياً.
// أشهر 3000 كلمة: كل سطر خطوة من 100 كلمة، من الأكثر استخداماً.
// Order based on the New General Service List 1.2 by Browne, C., Culligan, B., and Phillips, J. (newgeneralservicelist.com), modified:
// British spellings, some words left out, pronoun forms, numbers, days, months and everyday words added.
// This file is licensed under CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/
export default [
${lines.join('\n')}
];
`);
