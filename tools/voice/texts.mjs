// يجمع كل نص إنجليزي ثابت ينطقه التطبيق في ملف واحد، ليسجّله record.py
//   node tools/voice/texts.mjs <out.json>
import { writeFileSync } from 'node:fs';
import { lexicon, lemmaCandidates } from '../../src/data/lexicon.js';
import { STORIES, BOOKS } from '../../src/data/stories.js';
import { DIALOGUES } from '../../src/data/dialogues.js';
import { VOICE_TOPICS } from '../../src/data/voiceTopics.js';
import { TIPS } from '../../src/data/tips.js';
import { GRAMMAR } from '../../src/data/grammar/index.js';
import { SLANG } from '../../src/data/slang.js';
import { LINE_WORLDS } from '../../src/data/gameLines.js';
import { filledSentence } from '../../src/engine/grammar.js';
import { tokenize } from '../../src/engine/reading.js';
import { spoken, voiceKey } from '../../src/services/voiceKey.js';
import TOP from '../../src/data/top3000.js';

export const TEST_LINE = 'Hello! Learning English is a journey, one word at a time.';
const MALE = new Set(['Adam', 'Tom', 'Daniel', 'Mark', 'Professor Hale']);

const out = new Map(); // key -> clip
const add = (pack, text, { level = 'B1', kind = 'line', voice = 'f', pos = null } = {}) => {
  const t = spoken(text);
  if (!/[a-z]/i.test(t)) return;
  // أول ظهور للكلمة مفتاحه الكلمة نفسها. وإذا جاءت بنوع ثانٍ (record اسم/فعل) نجرّب مفتاحاً ثانياً، ويحذفه record.py لو النطق واحد
  const base = voiceKey(t);
  if (!out.has(base)) { out.set(base, { key: base, pack, text: t, level, kind, voice, pos }); return; }
  if (!pos || !out.get(base).pos || out.get(base).pos === pos) return;
  const key = voiceKey(`${t}#${pos}`);
  if (!out.has(key)) out.set(key, { key, base, pack, text: t, level, kind, voice, pos });
};

lexicon.init([]);
add('ui', TEST_LINE);
const wordPack = new Map(); // كل 30 كلمة مع أمثلتها في ملف واحد، بترتيب التعلّم نفسه
for (const e of lexicon.all()) {
  const set = e.source === 'top' ? 'top' : e.level.toLowerCase(); // كلمات «أشهر 3000» في ملفاتها، فما تتغيّر ملفات المستويات
  const n = wordPack.get(set) || 0;
  wordPack.set(set, n + 1);
  const pack = `w-${set}-${String(Math.floor(n / 30)).padStart(2, '0')}`;
  add(pack, e.w, { level: e.level, kind: 'word', pos: e.pos }); // record.py يسقط pos إذا النطق واحد
  if (e.ex) add(pack, e.ex, { level: e.level });
}
// «أشهر 3000 كلمة»: نسخة من نطق كلمات كل خطوة في ملف واحد صغير، فتشتغل المئة كلمة بتحميل واحد بدل عشرات الملفات
TOP.forEach((line, i) => line.split(', ').forEach((id) => {
  const [w, pos] = id.split('|');
  const key = voiceKey(`${w}#top`);
  if (!out.has(key)) out.set(key, { key, from: [voiceKey(`${w}#${pos}`), voiceKey(w)], pack: `t-${String(i + 1).padStart(2, '0')}`, text: w, kind: 'copy' });
}));
for (const l of GRAMMAR) for (const [en] of l.ex) add(`g-${l.level.toLowerCase()}`, en, { level: l.level });
// الجملة الصحيحة لكل سؤال قواعد: ينطقها دفتر الأخطاء
for (const l of GRAMMAR) for (const q of l.quiz) add(`q-${l.level.toLowerCase()}`, filledSentence(q, q[2]), { level: l.level });
for (const [w, pos, , say] of SLANG) add('slang', say || w, { kind: say?.includes(' ') ? 'line' : 'word', pos });
for (const d of DIALOGUES) for (const t of [...d.turns, d.end]) {
  add(`d-${d.id}`, t.them, { level: d.level, voice: MALE.has(d.partner) ? 'm' : 'f' });
  for (const o of t.options || []) if (o.ok) for (const n of o.en.includes('{name}') ? ['Omar', '…'] : ['']) add(`d-${d.id}`, o.en.replaceAll('{name}', n), { level: d.level });
}
for (const t of VOICE_TOPICS) for (const [en] of t.starters) add('ui', en, { level: t.level });
for (const t of TIPS) for (const [en] of t.ex || []) add('tips', en);

const readable = [...STORIES.map((s) => [`s-${s.id}`, s]), ...BOOKS.flatMap((b) => b.chapters.map((c) => [`b-${c.id}`, c]))];
for (const [pack, s] of readable) {
  add(pack, s.title, { level: s.level, kind: 'title' });
  for (const p of s.text) add(pack, p, { level: s.level, kind: 'para' });
  for (const [w, pos] of s.glossary) add(pack, w, { level: s.level, kind: 'word', pos });
}
// جمل الألعاب: سرعتها طبيعية حتى في المستويات السهلة، لأن معها زر «بطيء»
for (const w of LINE_WORLDS) {
  const pack = `l-${w.id}`;
  for (const l of w.lines) add(pack, l.en, { level: w.level.startsWith('A') ? 'B1' : w.level, voice: l.voice });
  for (const [t, pos] of w.glossary) add(pack, t, { level: w.level, kind: 'word', pos });
  readable.push([pack, { level: w.level, text: w.lines.map((l) => l.en), glossary: w.glossary }]);
}
// الكلمات بأشكالها داخل النصوص (walked، children…) لأن المستخدم يقدر يضغط على أي كلمة
for (const [pack, s] of readable) for (const p of s.text) for (const tk of tokenize(p)) {
  if (!tk.word) continue;
  const low = tk.t.toLowerCase();
  if (s.glossary.some(([w]) => lemmaCandidates(low).includes(w.toLowerCase())) || lexicon.lookup(low)) continue; // القارئ ينطق الأصل
  add(pack, tk.t, { level: s.level, kind: 'word' });
}

export const clips = [...out.values()];
if (process.argv[1]?.endsWith('texts.mjs') && process.argv[2]) {
  writeFileSync(process.argv[2], JSON.stringify(clips));
  const by = {};
  for (const c of clips) { by[c.kind] ??= [0, 0]; by[c.kind][0]++; by[c.kind][1] += c.text.split(' ').length; }
  console.log(clips.length, 'clips', by, new Set(clips.map((c) => c.pack)).size, 'packs');
}
