// يبني src/data/units.js: كل كلمات مسار موزّعة على وحدات ثابتة الترتيب.
//   node tools/path/build-units.mjs            يضيف الكلمات الجديدة فقط في وحدات بآخر المستوى
//   node tools/path/build-units.mjs --fresh    يعيد التقسيم من الصفر (قبل أول نشر فقط: يغيّر أرقام الوحدات عند المتعلّمين)
import { writeFileSync } from 'node:fs';
import { lexicon } from '../../src/data/lexicon.js';
import { LEVEL_IDS } from '../../src/data/levels.js';
import { PLAN } from './plan.mjs';

const OUT = new URL('../../src/data/units.js', import.meta.url);
const fresh = process.argv.includes('--fresh');
lexicon.init([]);

// أسماء قصيرة تصلح داخل عنوان من موضوعين
const NAMES = {
  basics: 'الأساسيات', people: 'الناس', family: 'العائلة', food: 'الطعام', home: 'البيت', time: 'الوقت', places: 'الأماكن', travel: 'السفر',
  work: 'العمل', school: 'الدراسة', body: 'الصحة', nature: 'الطبيعة', feelings: 'المشاعر', actions: 'الأفعال', describing: 'الوصف',
  shopping: 'المال', society: 'المجتمع', science: 'العلوم', media: 'الإعلام', mind: 'التفكير', communication: 'التواصل', business: 'الأعمال',
  environment: 'البيئة', abstract: 'المفاهيم',
};
const SIZE = 20;

function planned(level) {
  const byWord = new Map();
  for (const e of lexicon.byLevel(level)) byWord.set(e.w.toLowerCase(), [...(byWord.get(e.w.toLowerCase()) || []), e]);
  const used = new Set();
  const units = PLAN[level].trim().split('\n').map((line) => {
    const [title, words] = line.split('|').map((s) => s.trim());
    const ids = [];
    for (const raw of words.split(',').map((s) => s.trim()).filter(Boolean)) {
      const [w, pos] = raw.split('/');
      const found = (byWord.get(w.toLowerCase()) || []).filter((e) => !pos || e.pos === pos);
      if (!found.length) { console.log(`  ${level} «${title}»: «${raw}» ليست في كلمات المستوى`); continue; }
      for (const e of found) {
        if (used.has(e.id)) { console.log(`  ${level} «${title}»: «${raw}» مكررة`); continue; }
        used.add(e.id); ids.push(e.id);
      }
    }
    return [title, ids];
  });
  return { units, rest: lexicon.byLevel(level).filter((e) => !used.has(e.id)) };
}

/** توزيع آلي: كل وحدة من موضوعين مختلفين، والمواضيع متباعدة بالتساوي على طول المستوى */
function automatic(entries, takenTitles = new Set()) {
  const topics = new Map();
  for (const e of entries) topics.set(e.topic, [...(topics.get(e.topic) || []), e.id]);
  const chunks = [];
  for (const [topic, ids] of topics) {
    const k = Math.max(1, Math.round(ids.length / (SIZE / 2)));
    for (let j = 0; j < k; j++) {
      const part = ids.slice(Math.round((j * ids.length) / k), Math.round(((j + 1) * ids.length) / k));
      if (part.length) chunks.push({ topic, ids: part, at: (j + 0.5) / k });
    }
  }
  chunks.sort((a, b) => a.at - b.at || b.ids.length - a.ids.length);
  const units = [];
  while (chunks.length) {
    const group = [chunks.shift()];
    const size = () => group.reduce((n, c) => n + c.ids.length, 0);
    while (size() < SIZE - 3 && chunks.length) {
      const title = (c) => [group[0].topic, c.topic].sort().join('+');
      let best = -1; let cost = Infinity;
      chunks.slice(0, 14).forEach((c, i) => {
        if (group.some((g) => g.topic === c.topic)) return;
        const over = size() + c.ids.length;
        const v = i + Math.abs(over - SIZE) * 2 + (over > SIZE + 4 ? 50 : 0) + (takenTitles.has(title(c)) ? 12 : 0);
        if (v < cost) { cost = v; best = i; }
      });
      if (best < 0) break;
      group.push(...chunks.splice(best, 1));
    }
    group.sort((a, b) => b.ids.length - a.ids.length);
    if (group[1]) takenTitles.add([group[0].topic, group[1].topic].sort().join('+'));
    // كلمة من هذا الموضوع وكلمة من ذاك: التشابه القريب يخلط الكلمات الجديدة ببعضها
    const ids = [];
    const queues = group.map((g) => [...g.ids]);
    while (queues.some((q) => q.length)) for (const q of queues) if (q.length) ids.push(q.shift());
    units.push([group.slice(0, 2).map((g) => NAMES[g.topic] || NAMES.basics).join(' و'), ids]);
  }
  // بقايا صغيرة في آخر المستوى تنضم لما قبلها
  while (units.length > 1 && units.at(-1)[1].length < 10) {
    const [, ids] = units.pop();
    ids.forEach((id, i) => units.at(-1 - (i % Math.min(5, units.length)))[1].push(id));
  }
  return units;
}

let old = {};
if (!fresh) try { old = (await import(OUT)).default; } catch { /* أول مرة */ }

const all = {};
for (const level of LEVEL_IDS) {
  const kept = (old[level] || []).map(([title, words]) => [title, words.split(', ').filter((id) => lexicon.get(id)?.level === level)]);
  if (kept.length) {
    const used = new Set(kept.flatMap(([, ids]) => ids));
    all[level] = [...kept, ...automatic(lexicon.byLevel(level).filter((e) => !used.has(e.id)))];
  } else if (PLAN[level]) {
    const { units, rest } = planned(level);
    if (rest.length) console.log(`  ${level} خارج الخطة (${rest.length}): ${rest.map((e) => e.id).join(', ')}`);
    all[level] = [...units, ...automatic(rest)];
  } else all[level] = automatic(lexicon.byLevel(level));
  // عنوان تكرر في نفس المستوى يأخذ رقماً: «الوصف والمجتمع 2»
  const names = new Set();
  for (const u of all[level]) {
    const base = u[0].replace(/ \d+$/, '');
    for (let k = 2; names.has(u[0]); k++) u[0] = `${base} ${k}`;
    names.add(u[0]);
  }
  const sizes = all[level].map(([, ids]) => ids.length);
  console.log(`${level}: ${all[level].length} وحدة، ${sizes.reduce((a, b) => a + b, 0)} كلمة من ${lexicon.byLevel(level).length}، الحجم ${Math.min(...sizes)} إلى ${Math.max(...sizes)}`);
}

const quote = (s) => `'${s.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
writeFileSync(OUT, `// وحدات المسار: ترتيب تعلّم الكلمات داخل كل مستوى. يبنيه tools/path/build-units.mjs — لا تعدّله بيدك.
// رقم الوحدة = ترتيبها هنا، وتقدّم المتعلّمين محفوظ بهذا الرقم: لا تُحذف وحدة ولا يتغيّر ترتيبها بعد النشر.
export default {
${LEVEL_IDS.map((l) => `  ${l}: [\n${all[l].map(([t, ids]) => `    [${quote(t)}, ${quote(ids.join(', '))}],`).join('\n')}\n  ],`).join('\n')}
};
`);
