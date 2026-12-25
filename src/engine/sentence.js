// لعبة «رتّب الجملة»: تقسيم جملة المثال إلى قطع، مع إخفاء ما يكشف بداية الجملة (الحرف الكبير).
import { lexicon } from '../data/lexicon.js';
import { LEVEL_IDS } from '../data/levels.js';
import { FUNCTION_WORDS } from './reading.js';

// أسماء الأعلام = كلمات تظهر بحرف كبير في وسط جمل الأمثلة (Riyadh, English, Ali…)
let names = null;
let namesSize = -1;
function nameSet() {
  if (namesSize === lexicon.size) return names;
  names = new Set();
  const lower = new Set(); // كلمة تُكتب صغيرة في مكان آخر (world) ليست اسماً حتى لو جاءت في World Cup
  for (const l of LEVEL_IDS) {
    for (const e of lexicon.byLevel(l)) {
      const ws = String(e.ex || '').split(/\s+/);
      ws.forEach((w, i) => {
        const bare = w.replace(/[^A-Za-z]/g, '').toLowerCase();
        if (/^[a-z]/.test(w)) lower.add(bare);
        else if (i > 0 && /^[A-Z][a-z]/.test(w) && !/[.!?]$/.test(ws[i - 1])) names.add(bare);
      });
    }
  }
  for (const w of lower) names.delete(w);
  namesSize = lexicon.size;
  return names;
}

/** أول كلمة: 'keep' تبقى بحرف كبير (I أو اسم علم)، 'lower' تُصغَّر حتى لا تكشف البداية، أو null إذا لم نعرفها */
function firstWordKind(first) {
  if (/^I(?:'|$)/.test(first)) return 'keep';
  const bare = first.toLowerCase().replace(/[^a-z']/g, '');
  if (nameSet().has(bare)) return 'keep';
  if (FUNCTION_WORDS.has(bare) || lexicon.lookup(bare)) return 'lower';
  return null;
}

/** جملة مناسبة للعبة: جملة واحدة من 4 إلى 9 كلمات، بلا اقتباس أو أقواس، وأول كلمة معروفة */
export function sentenceFits(text) {
  const t = String(text || '').trim();
  if (!/^[^.!?]+[.!?]$/.test(t) || /["“”;:()]/.test(t)) return false;
  const ws = t.split(/\s+/);
  return ws.length >= 4 && ws.length <= 9 && firstWordKind(ws[0]) !== null;
}

/**
 * يرجع { words, end }: الكلمات بالترتيب الصحيح (الفاصلة تبقى ملتصقة بكلمتها) وعلامة النهاية.
 * أول كلمة تُكتب بحرف صغير حتى لا تكشف البداية — إلا I وأسماء الأعلام.
 */
export function sentenceTiles(text) {
  const t = String(text).trim();
  const end = (t.match(/[.!?]+$/) || [''])[0];
  const words = t.slice(0, t.length - end.length).split(/\s+/).filter(Boolean);
  const first = words[0] || '';
  if (first && firstWordKind(first) === 'lower') words[0] = first[0].toLowerCase() + first.slice(1);
  return { words, end };
}

/** خلط يضمن أن الترتيب يختلف عن الأصل (إذا أمكن) */
export function scrambleTiles(words, shuffle) {
  const tiles = words.map((w, i) => ({ w, i }));
  if (new Set(words).size < 2) return tiles;
  for (let k = 0; k < 8; k++) {
    const s = shuffle(tiles);
    if (s.some((x, i) => x.w !== words[i])) return s;
  }
  return [...tiles].reverse();
}
