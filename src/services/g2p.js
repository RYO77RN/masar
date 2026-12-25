// يحوّل النص الإنجليزي إلى رموز نطق (American) لصوت Kokoro، داخل المتصفح.
// القاموس من مشروع misaki (رخصة Apache-2.0، hexgrad)، والقواعد هنا إعادة كتابة مختصرة لقواعده بدون مكتبات.
// دقته مقيسة على كل نصوص مسار مقابل misaki الأصلي: tools/voice/g2p-check.mjs

const VOCAB = '\0;:,.!?\0\0—…"()“”\0\u0303ʣʥʦʨᵝꭧAI\0\0\0\0\0O\0Q\0ST\0\0W\0Yᵊabcdef\0hijklmnopqrstuvwxyzɑɐɒæ\0\0βɔɕç\0ɖðʤə\0ɚɛɜ\0\0ɟ\0ɡ\0\0\0\0\0\0ɥ\0ɨɪʝ\0\0\0\0\0\0ɯɰŋɳɲɴø\0ɸθœ\0\0ɹ\0ɾɻ\0ʁɽʂʃʈʧ\0ʊʋ\0ʌɣɤ\0χʎ\0\0\0ʒʔ\0\0\0\0\0\0\0ˈˌː\0\0\0ʰ\0ʲ\0\0\0\0↓\0→↗↘\0\0\0ᵻ';
const ID = new Map([...VOCAB].map((c, i) => [c, i]).filter(([c]) => c !== '\0'));
ID.set(' ', 16);

const VOWELS = new Set('AIOQWYaiuæɑɒɔəɛɜɪʊʌᵻ');
const CONSONANTS = new Set('bdfhjklmnpstvwzðŋɡɹɾʃʒʤʧθ');
const TAUS = new Set('AIOWYiuæɑəɛɪɹʊʌ');
const DIPH = new Set('AIOQWYʤʧ');
const set = (s) => new Set(s.split(' '));

// سياق الكلمة يحدد نوعها: the record (اسم) / to record (فعل)
const NOUN_BEFORE = set("a an the my your his her its our their this that these those some any no each every another of in for with on at by from about into without than as and one two three");
const VERB_BEFORE = set("to will would can could shall should may might must do does did don't doesn't didn't won't can't cannot couldn't wouldn't shouldn't let's let please i you we they he she it who not never always often usually also really i'll you'll we'll they'll he'll she'll it'll i'd you'd we'd they'd");
const HAVE = set("have has had having 've i've you've we've they've be is are was were been being am 's he's she's it's haven't hasn't hadn't isn't wasn't weren't aren't");
const PAST = /\b(yesterday|ago|last|was|were|did|had|went|said|came|took|gave|saw|made|told|found|thought|asked|looked|got|left|knew|felt|sat|stood|opened|then)\b/i;
const VERB_AFTER = set('in at with here there on near by alone together for without to like me him them it us the a an my your his her our their this that these those');

/** dict.txt: السطر الأول JSON للكلمات متعددة النطق، وكل سطر بعده "كلمة نطق" */
export function parseDict(text) {
  const lines = text.split('\n');
  const dict = new Map(Object.entries(JSON.parse(lines[0])));
  for (let i = 1; i < lines.length; i++) { const k = lines[i].indexOf(' '); dict.set(lines[i].slice(0, k), lines[i].slice(k + 1)); }
  return dict;
}

/** يغيّر قوة التشديد كما في misaki */
export function applyStress(ps, stress) {
  if (stress == null || !ps) return ps;
  const vowel = [...ps].some((c) => VOWELS.has(c));
  const restress = (mark) => { const i = [...ps].findIndex((c) => VOWELS.has(c)); const a = [...ps]; a.splice(i, 0, mark); return a.join(''); };
  const p = ps.includes('ˈ'), s = ps.includes('ˌ');
  if (stress < -1) return ps.replace(/[ˈˌ]/g, '');
  if (stress === -1 || ((stress === 0 || stress === -0.5) && p)) return ps.replace(/ˌ/g, '').replace(/ˈ/g, 'ˌ');
  if ([0, 0.5, 1].includes(stress) && !p && !s) return vowel ? restress('ˌ') : ps;
  if (stress >= 1 && !p && s) return ps.replace(/ˌ/g, 'ˈ');
  if (stress > 1 && !p && !s) return vowel ? restress('ˈ') : ps;
  return ps;
}

// ---------- الأرقام ----------
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = '. . twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
export function cardinal(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : '');
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${cardinal(n % 100)}` : ''}`;
  for (const [v, w] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]) if (n >= v) return `${cardinal(Math.floor(n / v))} ${w}${n % v ? ` ${cardinal(n % v)}` : ''}`;
  return '';
}
const ORD = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
const ordinal = (n) => cardinal(n).replace(/[a-z]+$/, (w) => ORD[w] || (w.endsWith('y') ? `${w.slice(0, -1)}ieth` : `${w}th`));
function year(n) {
  const a = Math.floor(n / 100), b = n % 100;
  if (n >= 2000 && n < 2010) return cardinal(n);
  if (!b) return a % 10 ? `${cardinal(a)} hundred` : cardinal(n);
  return `${cardinal(a)} ${b < 10 ? `oh ${ONES[b]}` : cardinal(b)}`;
}
const MONEY = { $: ['dollar', 'dollars', 'cent', 'cents'], '£': ['pound', 'pounds', 'penny', 'pence'], '€': ['euro', 'euros', 'cent', 'cents'] };

/** أرقام ورموز ← كلمات */
export function spellNumbers(text) {
  const int = (s) => Number(s.replace(/,/g, ''));
  const say = (s) => {
    const [a, b] = s.replace(/,/g, '').split('.');
    if (a.length > 15) return [...a].map((d) => ONES[d]).join(' ');
    return cardinal(Number(a || 0)) + (b ? ` point ${[...b].map((d) => ONES[d]).join(' ')}` : '');
  };
  return text
    .replace(/([$£€])\s?(\d[\d,]*)(?:\.(\d\d))?(\s(?:million|billion|thousand|trillion))?/g, (_, c, a, b, big) => {
      const m = MONEY[c], n = int(a);
      if (big) return `${say(b ? `${a}.${b}` : a)}${big} ${m[1]}`;
      const cents = Number(b || 0);
      return `${n || !cents ? `${cardinal(n)} ${n === 1 ? m[0] : m[1]}` : ''}${cents ? `${n ? ' and ' : ''}${cardinal(cents)} ${cents === 1 ? m[2] : m[3]}` : ''}`;
    })
    .replace(/\b(\d{1,2}):(\d\d)\b/g, (_, h, m) => (m === '00' ? `${cardinal(Number(h))} o'clock` : `${cardinal(Number(h))} ${m[0] === '0' ? `oh ${ONES[m[1]]}` : cardinal(Number(m))}`))
    .replace(/\b(\d[\d,]*)(st|nd|rd|th)\b/gi, (_, a) => ordinal(int(a)))
    .replace(/\b(1[1-9]\d0|20[1-9]0)s\b/g, (_, y) => year(Number(y)).replace(/[a-z]+$/, (w) => (w.endsWith('y') ? `${w.slice(0, -1)}ies` : `${w}s`)))
    .replace(/(?<![\d,.])(1[1-9]\d\d|20\d\d)(?!\d|[,.]\d)/g, (_, y) => year(Number(y)))
    .replace(/(\d[\d,]*(?:\.\d+)?)\s?%/g, (_, a) => `${say(a.replace(/,$/, ''))} percent`)
    .replace(/(?<=^|\s)-(?=\d)/g, 'minus ')
    .replace(/(\d)\s?[-–]\s?(?=\d)/g, '$1 to ')
    .replace(/\d+(?:,\d{3})*(?:\.\d+)?/g, (n) => ` ${say(n)} `)
    .replace(/&/g, ' and ').replace(/\+/g, ' plus ').replace(/@/g, ' at ').replace(/%/g, ' percent ').replace(/=/g, ' equals ');
}

// ---------- كلمات خارج القاموس ----------
const RULES = [
  ['^kn', 'n'], ['^gn', 'n'], ['^wr', 'ɹ'], ['^ps', 's'], ['^x', 'z'], ['tion', 'ʃən'], ['sion', 'ʒən'], ['cious', 'ʃəs'], ['tious', 'ʃəs'], ['ture', 'ʧəɹ'], ['ough', 'O'], ['augh', 'ɔ'], ['eigh', 'A'], ['igh', 'I'],
  ['tch', 'ʧ'], ['dge', 'ʤ'], ['sch', 'sk'], ['ch', 'ʧ'], ['sh', 'ʃ'], ['th', 'θ'], ['ph', 'f'], ['gh', 'ɡ'], ['wh', 'w'], ['ck', 'k'], ['qu', 'kw'], ['kh', 'k'], ['dh', 'd'], ['zh', 'ʒ'], ['ng$', 'ŋ'], ['nk', 'ŋk'],
  ['ees$', 'iz'], ['ee', 'i'], ['ea', 'i'], ['oo', 'u'], ['ou', 'W'], ['ow$', 'O'], ['ow', 'W'], ['oi', 'Y'], ['oy', 'Y'], ['ai', 'A'], ['ay', 'A'], ['ei', 'A'], ['ey$', 'i'], ['ey', 'A'], ['au', 'ɔ'], ['aw', 'ɔ'], ['ew', 'u'], ['ie$', 'i'], ['ie', 'i'], ['oa', 'O'], ['ue$', 'u'], ['aa', 'ɑ'], ['ii', 'i'], ['uu', 'u'],
  ['air', 'ɛɹ'], ['ar', 'ɑɹ'], ['er', 'əɹ'], ['ir', 'ɜɹ'], ['or', 'ɔɹ'], ['ur', 'ɜɹ'], ['le$', 'ᵊl'], ['es$', 'z'], ['a$', 'ə'], ['e$', ''], ['i$', 'i'], ['o$', 'O'], ['u$', 'u'], ['y$', 'i'], ['^y', 'j'], ['ce', 'sɛ'], ['ci', 'sɪ'], ['cy', 'sɪ'], ['ge', 'ʤɛ'], ['gi', 'ʤɪ'],
  ['a', 'æ'], ['b', 'b'], ['c', 'k'], ['d', 'd'], ['e', 'ɛ'], ['f', 'f'], ['g', 'ɡ'], ['h', 'h'], ['i', 'ɪ'], ['j', 'ʤ'], ['k', 'k'], ['l', 'l'], ['m', 'm'], ['n', 'n'], ['o', 'ɑ'], ['p', 'p'], ['q', 'k'], ['r', 'ɹ'], ['s', 's'], ['t', 't'], ['u', 'ʌ'], ['v', 'v'], ['w', 'w'], ['x', 'ks'], ['y', 'ɪ'], ['z', 'z'],
].map(([p, o]) => ({ start: p[0] === '^', end: p.endsWith('$'), s: p.replace(/[\^$]/g, ''), o }));

export function guess(word) {
  let w = word.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '').replace(/([bcdfgklmnprstvz])\1/g, '$1');
  const silentE = /[aiou][bcdfgklmnprstvz]e$/.test(w);
  if (silentE) w = w.slice(0, -1);
  let out = '';
  for (let i = 0; i < w.length;) {
    if (silentE && i === w.length - 2) { out += { a: 'A', i: 'I', o: 'O', u: 'u' }[w[i]]; i++; continue; }
    const r = RULES.find((x) => w.startsWith(x.s, i) && (!x.start || i === 0) && (!x.end || i + x.s.length === w.length));
    if (!r) { i++; continue; }
    out += r.o;
    i += r.s.length;
  }
  if (![...out].some((c) => VOWELS.has(c))) return null; // مثل BBC: تُتهجّى
  return applyStress(out, 2);
}

// ---------- الجملة ----------
/** dict: خريطة كلمة ← نطق، أو { DEFAULT, NOUN, VERB, … } للكلمات اللي لها أكثر من نطق */
export function makeG2P(dict) {
  const has = (w) => dict.has(w);
  const variant = (e, tag, ctx) => {
    if (typeof e === 'string') return e;
    if (ctx.vowel === null && e.None) return e.None;
    return e[tag] || (/^VB/.test(tag || '') && e.VERB) || e.DEFAULT;
  };
  const S = (p) => p + ('ptkfθ'.includes(p.at(-1)) ? 's' : 'szʃʒʧʤ'.includes(p.at(-1)) ? 'ᵻz' : 'z');
  const ED = (p) => ('pkfθʃsʧ'.includes(p.at(-1)) ? `${p}t` : p.at(-1) === 'd' ? `${p}ᵻd` : p.at(-1) !== 't' ? `${p}d` : TAUS.has(p.at(-2)) ? `${p.slice(0, -1)}ɾᵻd` : `${p}ᵻd`);
  const ING = (p) => (p.at(-1) === 't' && TAUS.has(p.at(-2)) ? `${p.slice(0, -1)}ɾɪŋ` : `${p}ɪŋ`);

  const letters = (w) => {
    const ps = applyStress([...w].map((c) => variant(dict.get(c.toUpperCase()) || '', null, {})).join(''), 0);
    const i = ps.lastIndexOf('ˌ');
    return i < 0 ? ps : `${ps.slice(0, i)}ˈ${ps.slice(i + 1)}`;
  };

  function known(w, tag, stress, ctx) {
    if (w.length > 1 && w === w.toUpperCase() && !has(w)) {
      const low = w.toLowerCase();
      return has(low) ? applyStress(variant(dict.get(low), tag, ctx), stress) : w.length < 5 ? letters(w) : null;
    }
    const e = dict.get(w) ?? dict.get(w.toLowerCase()) ?? dict.get(w[0].toUpperCase() + w.slice(1));
    return e === undefined ? null : applyStress(variant(e, tag, ctx), stress);
  }

  function lookup(w, tag, stress, ctx) {
    const l = w.toLowerCase();
    if (l === 'a') return ctx.alone ? 'ˈA' : 'ɐ';
    if (l === 'an') return 'ɐn';
    if (l === 'am' && w !== 'AM') return ctx.vowel === null ? 'æm' : 'ɐm';
    if (w === 'I') return 'ˌI';
    if (l === 'to') return ctx.vowel === null ? 'tu' : ctx.vowel ? 'tʊ' : 'tə';
    if (l === 'the') return ctx.vowel ? 'ði' : 'ðə';
    if (l === 'in') return ctx.vowel === null ? 'ˈɪn' : 'ɪn';
    if (l === 'used') return ctx.next === 'to' && !/^(is|are|be|been|was|were|being)$/.test(ctx.prev) ? 'jˈust' : 'jˈuzd';
    const hit = known(w, tag, stress, ctx);
    if (hit != null) return hit;
    const sub = (stem, fn) => { const p = stem.length > 1 ? known(stem, fn === S ? tag : 'VERB', stress, ctx) : null; return p ? fn(p) : null; };
    if (l.endsWith("s'")) return known(w.slice(0, -1), tag, stress, ctx) ?? sub(w.slice(0, -2), S);
    if (l.endsWith("'s")) return sub(w.slice(0, -2), S);
    if (/'(ll|d|ve|re)$/.test(l)) { const [a, b] = l.split("'"); return sub(w.slice(0, a.length), (p) => p + { ll: 'əl', d: 'd', ve: 'əv', re: 'əɹ' }[b]); }
    if (l.endsWith('ies') && l.length > 4) return sub(`${w.slice(0, -3)}y`, S);
    if (l.endsWith('s') && !l.endsWith('ss')) return sub(w.slice(0, -1), S) ?? (l.endsWith('es') ? sub(w.slice(0, -2), S) : null);
    if (l.endsWith('ied')) return sub(`${w.slice(0, -3)}y`, ED);
    if (l.endsWith('ed')) return sub(w.slice(0, -1), ED) ?? sub(w.slice(0, -2), ED) ?? (/(.)\1ed$/.test(l) ? sub(w.slice(0, -3), ED) : null);
    if (l.endsWith('ing') && l.length > 5) return sub(w.slice(0, -3), ING) ?? sub(`${w.slice(0, -3)}e`, ING) ?? (/(.)\1ing$/.test(l) ? sub(w.slice(0, -4), ING) : null);
    if (l.endsWith('ly')) return sub(w.slice(0, -2), (p) => `${p}li`);
    return null;
  }

  function tagOf(w, prev, next, sentence) {
    const l = w.toLowerCase(), p = prev.toLowerCase(), n = next.toLowerCase();
    if (l === 'read') {
      if (HAVE.has(p)) return 'VBN';
      return !VERB_BEFORE.has(p) || /^(i|you|we|they|he|she|it|who)$/.test(p) ? (/^(he|she|it)$/.test(p) || PAST.test(sentence) ? 'VBD' : 'VERB') : 'VERB';
    }
    if (l === 'that') return !p || !n || /^(is|was|'s|day|night|morning|time|way|moment|evening|one)$/.test(n) || /^(of|for|at|with|like|after|do|did|about|on|in|by|from|than|as)$/.test(p) ? 'DT' : null;
    if (l === 'live' || l === 'lives') return VERB_BEFORE.has(p) || (/^(in|at|with|here|there|on|near|by|next|alone|together|for|without)$/.test(n) && !NOUN_BEFORE.has(p)) ? 'VERB' : null;
    if (l === 'minute') return null;
    if (l === 'close') return n === 'to' || HAVE.has(p) || /^(very|so|too|as|a|get|got|how|stay|stand|come|came|sit)$/.test(p) ? null : VERB_BEFORE.has(p) || !p || VERB_AFTER.has(n) ? 'VERB' : null;
    if (VERB_BEFORE.has(p) || (!p && (VERB_AFTER.has(n)))) return 'VERB';
    if (NOUN_BEFORE.has(p)) return 'NOUN';
    return VERB_AFTER.has(n) && /^(the|a|an|my|your|his|her|our|their|this|me|him|them|it|us)$/.test(n) ? 'VERB' : 'NOUN';
  }

  /** نص ← رموز */
  return function g2p(input) {
    const text = spellNumbers(String(input).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s*[—–]\s*|\s+-\s+/g, ', ').replace(/\//g, ', ')
      .replace(/\bMr\./g, 'Mister').replace(/\bMrs\./g, 'Missus').replace(/\bMs\./g, 'Miss').replace(/\bDr\./g, 'Doctor').replace(/\be\.g\./gi, 'for example').replace(/\bi\.e\./gi, 'that is').replace(/\betc\./gi, 'et cetera'));
    const toks = text.match(/[A-Za-zÀ-ÖØ-öø-ÿ]+(?:'[A-Za-z]+)*'?|[.,!?;:…"()]|\s+|-/g) || [];
    const isWord = (t) => t && /[A-Za-zÀ-ÿ]/.test(t[0]);
    const words = toks.map((t, i) => (isWord(t) ? i : -1)).filter((i) => i >= 0);
    const at = new Map(words.map((i, k) => [i, k]));
    const out = new Array(toks.length).fill('');
    const ctx = { vowel: null, next: '', prev: '', alone: words.length === 1 };
    let open = false;
    toks.forEach((t, i) => { if (t === '"') { out[i] = open ? '”' : '“'; open = !open; } });
    const breaks = (a, b) => toks.slice(a + 1, b).some((t) => /[.!?;:,…]/.test(t));
    for (let i = toks.length - 1; i >= 0; i--) {
      const t = toks[i];
      if (/^\s/.test(t)) { out[i] = ' '; continue; }
      if (t === '"' || t === '-') continue;
      if (!isWord(t)) { out[i] = t; if ('.,!?;:…'.includes(t)) ctx.vowel = null; continue; }
      const k = at.get(i), pi = words[k - 1], ni = words[k + 1];
      ctx.prev = pi != null && !breaks(pi, i) ? toks[pi].toLowerCase() : '';
      ctx.next = ni != null && !breaks(i, ni) ? toks[ni].toLowerCase() : '';
      const w = t.endsWith("'") && !/s'$/i.test(t) ? t.slice(0, -1) : t;
      const stress = w === w.toLowerCase() ? null : w === w.toUpperCase() ? (w.length > 1 ? 2 : 0.5) : 0.5;
      const ps = lookup(w, tagOf(w, ctx.prev, ctx.next, text), stress, ctx) ?? guess(w) ?? letters(w);
      out[i] = ps;
      for (const c of ps) if (VOWELS.has(c) || CONSONANTS.has(c)) { ctx.vowel = VOWELS.has(c); break; }
    }
    // well-known: كلمتان ملتصقتان، نخفف تشديد الأخف
    for (let i = 1; i < toks.length - 1; i++) {
      if (toks[i] !== '-' || !out[i - 1] || !isWord(toks[i + 1])) continue;
      const [a, b] = [i - 1, i + 1];
      if (!out[a].includes('ˈ') || !out[b].includes('ˈ')) continue;
      const wt = (p) => [...p].reduce((n, c) => n + (DIPH.has(c) ? 2 : 1), 0);
      const j = wt(out[a]) <= wt(out[b]) ? a : b;
      out[j] = applyStress(out[j], -0.5);
    }
    return out.join('').replace(/ɾ/g, 'T').replace(/ʔ/g, 't').replace(/\s+/g, ' ').replace(/\s+([.,!?;:…])/g, '$1').trim();
  };
}

export const toIds = (ps) => [...ps].map((c) => ID.get(c)).filter((x) => x !== undefined);

/** يقسم النص إلى مقاطع: الأولى جملة واحدة ليبدأ الكلام بسرعة، والباقي جمل مجمّعة */
export function splitText(text, max = 240) {
  const sents = String(text).replace(/\s+/g, ' ').match(/[^.!?…]+(?:[.!?…]+["”')]*|$)/g) || [String(text)];
  const merged = [];
  for (const s of sents.map((x) => x.trim()).filter(Boolean)) {
    if (merged.length && /\b(?:Mr|Mrs|Ms|Dr|St|vs|[A-Z]|\d)\.$/.test(merged.at(-1))) merged[merged.length - 1] += ` ${s}`;
    else merged.push(s);
  }
  const out = [];
  for (const s of merged) {
    if (out.length > 1 && out.at(-1).length + s.length < max) out[out.length - 1] += ` ${s}`;
    else if (s.length > 380) out.push(...(s.match(/.{1,300}(?:[,;:]\s|\s|$)/g) || [s]).map((x) => x.trim()));
    else out.push(s);
  }
  return out;
}
