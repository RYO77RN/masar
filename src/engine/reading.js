// القراءة: تقسيم النص وحساب "تغطية المفردات".
// الأبحاث (Hu & Nation 2000؛ Nation 2006/2014): القراءة المريحة تحتاج معرفة ~98% من كلمات النص،
// و95% حد أدنى للفهم. نعرض للمستخدم تقديراً لتغطيته لكل قصة.

import { lexicon } from '../data/lexicon.js';
import { levelIndex } from '../data/levels.js';

export const FUNCTION_WORDS = new Set((
  'a an the and or but so if then than that this these those there here is am are was were be been being ' +
  'do does did done doing have has had having will would can could shall should may might must not no yes ' +
  'i me my mine myself you your yours yourself he him his himself she her hers herself it its itself we us our ours ' +
  'they them their theirs themselves who whom whose which what when where why how all any both each every few more most ' +
  'other some such only own same too very just also again ever never always often sometimes of in on at by for with ' +
  'about against between into through during before after above below to from up down out off over under once onto upon ' +
  'as until while because although though since unless whether nor either neither one two three four five six seven ' +
  'eight nine ten much many little less least lot lots oh ok okay mr mrs ms dear said says say get got gets ' +
  "don't doesn't didn't isn't aren't wasn't weren't can't couldn't won't wouldn't shouldn't haven't hasn't hadn't " +
  "i'm i've i'll i'd you're you've you'll it's he's she's we're we've they're they've that's there's let's what's " +
  'cannot something nothing anything everything someone anyone everyone nobody somebody ourselves yourselves'
).split(/\s+/));

/** قسّم النص إلى كلمات وفواصل مع الحفاظ على الترقيم */
export function tokenize(text) {
  const out = [];
  const re = /([A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'’-]*)|([^A-Za-zÀ-ÖØ-öø-ÿ]+)/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[1]) out.push({ t: m[1].replace(/’/g, "'"), word: true, index: m.index });
    else out.push({ t: m[2], word: false });
  }
  return out;
}

/** هل الكلمة "معروفة" للمستخدم؟ (كلمة وظيفية، أو درسها، أو من مستوى أقل من مستواه، أو اسم علم) */
export function isKnown(token, state, { sentenceStart = false, names = null } = {}) {
  const low = token.toLowerCase();
  if (FUNCTION_WORDS.has(low)) return true;
  if (names?.has(low.replace(/'s$/, ''))) return true;
  const e = lexicon.lookup(low);
  if (e) {
    if (state.cards[e.id]?.reps) return true;
    return levelIndex(e.level) < levelIndex(state.profile.level);
  }
  // اسم علم (حرف كبير في منتصف الجملة)
  if (!sentenceStart && /^[A-Z]/.test(token)) return true;
  // she'll و could've: نحكم على الكلمة بدون اللاحقة. و well-known: نعرفها إذا نعرف جزأيها
  const stem = low.replace(/(?:n't|'(?:s|ll|d|re|ve|m))$/, '');
  if (stem !== low && stem) return isKnown(stem, state, { sentenceStart: true, names });
  const parts = low.split('-').filter(Boolean);
  if (parts.length > 1) return parts.every((p) => isKnown(p, state, { sentenceStart: true, names }));
  return false;
}

/** أسماء الأعلام في القصة: كلمة كُتبت بحرف كبير في وسط جملة ولم تُكتب صغيرة أبداً —
 *  فتُعرف حتى لو جاءت في بداية جملة (مثل Sam وOmar) */
export function properNames(story) {
  const midUpper = new Set();
  const upperCount = new Map();
  const lower = new Set();
  for (const para of story.text) {
    let start = true;
    for (const tk of tokenize(para)) {
      if (!tk.word) {
        if (/[.!?\n]/.test(tk.t)) start = true;
        continue;
      }
      const w = tk.t.toLowerCase().replace(/'s$/, '');
      if (!/^[A-Z]/.test(tk.t)) lower.add(w);
      else {
        upperCount.set(w, (upperCount.get(w) || 0) + 1);
        if (!start) midUpper.add(w);
      }
      start = false;
    }
  }
  // اسم = حرف كبير في وسط جملة، أو تكرر بحرف كبير مرتين على الأقل (Mia تأتي دائماً أول الجملة)
  return new Set([...upperCount.keys()].filter((w) => (midUpper.has(w) || upperCount.get(w) >= 2)
    && !lower.has(w) && !FUNCTION_WORDS.has(w) && !lexicon.lookup(w)));
}

export function coverage(story, state) {
  let total = 0;
  let known = 0;
  const unknown = new Set();
  const names = properNames(story);
  for (const para of story.text) {
    const tokens = tokenize(para);
    let start = true;
    for (const tk of tokens) {
      if (!tk.word) {
        if (/[.!?\n]/.test(tk.t)) start = true;
        continue;
      }
      total += 1;
      if (isKnown(tk.t, state, { sentenceStart: start, names })) known += 1;
      else unknown.add(tk.t.toLowerCase());
      start = false;
    }
  }
  return { total, known, ratio: total ? known / total : 0, unknown: [...unknown] };
}

const MAX_PASTE = 12000; // حرف. أطول من كذا يثقل ملف التقدّم

/** ينظّف نصاً ملصوقاً: بلا روابط ولا @أسماء، والأسطر القصيرة (أغنية، تغريدة) تبقى أسطراً داخل فقرتها */
export function cleanPaste(raw) {
  const text = String(raw || '').slice(0, MAX_PASTE)
    .replace(/https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+|(^|\s)@\w+/g, '$1')
    .replace(/#(?=[A-Za-z])/g, '').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[\u200e\u200f\u00ad]/g, '').replace(/[ \t\u00a0]+/g, ' ');
  const paras = text.split(/\n\s*\n/).map((p) => p.split('\n').map((l) => l.trim()).filter(Boolean).join('\n')).filter((p) => /[A-Za-z]/.test(p));
  return { text: paras, words: paras.reduce((n, p) => n + tokenize(p).filter((t) => t.word).length, 0) };
}

/** عنوان من أول كلمات النص */
export function pasteTitle(paras) {
  const line = paras[0].split('\n')[0].replace(/^[^A-Za-z0-9]+/, '');
  const ws = line.split(' ');
  return ws.length <= 8 ? line : `${ws.slice(0, 7).join(' ').replace(/[,;:.]+$/, '')}…`;
}

export function coverageLabel(ratio) {
  if (ratio >= 0.98) return { text: 'قراءة مريحة', kind: 'good' };
  if (ratio >= 0.95) return { text: 'مناسبة للتعلّم', kind: 'ok' };
  if (ratio >= 0.85) return { text: 'تحدٍّ، استخدم المعاني', kind: 'warn' };
  return { text: 'صعبة حالياً', kind: 'bad' };
}
