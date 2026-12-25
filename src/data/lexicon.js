// المعجم: يجمع كلمات كل المستويات (+ الكلمات المستوردة) ويوفر البحث والاشتقاق.
// صيغة كل كلمة في ملفات words/*.js:
//   [word, pos, arabic, example, topic]

import A1 from './words/a1.js';
import A2 from './words/a2.js';
import B1 from './words/b1.js';
import B2 from './words/b2.js';
import C1 from './words/c1.js';
import A1b from './words/a1-more.js';
import A2b from './words/a2-more.js';
import B1b from './words/b1-more.js';
import B2b from './words/b2-more.js';
import C1b from './words/c1-more.js';
import { LEVEL_IDS } from './levels.js';

const BUILTIN = { A1: [...A1, ...A1b], A2: [...A2, ...A2b], B1: [...B1, ...B1b], B2: [...B2, ...B2b], C1: [...C1, ...C1b] };

export const POS_LABELS = {
  n: 'اسم', v: 'فعل', adj: 'صفة', adv: 'ظرف', prep: 'حرف جر', pron: 'ضمير',
  conj: 'أداة ربط', det: 'محدِّد', excl: 'تعجّب', num: 'عدد', modal: 'فعل مساعد', phr: 'عبارة',
};

export const TOPIC_LABELS = {
  basics: 'أساسيات', people: 'الناس', family: 'العائلة', food: 'الطعام', home: 'البيت',
  time: 'الوقت', places: 'الأماكن', travel: 'السفر', work: 'العمل', school: 'الدراسة',
  body: 'الجسم والصحة', nature: 'الطبيعة', feelings: 'المشاعر', actions: 'أفعال يومية',
  describing: 'الوصف', shopping: 'التسوق والمال', society: 'المجتمع', science: 'العلوم والتقنية',
  media: 'الإعلام والفن', mind: 'التفكير والرأي', communication: 'التواصل', business: 'الأعمال',
  environment: 'البيئة', abstract: 'مفاهيم مجردة', story: 'من القصص',
};

export const makeId = (word, pos) => `${word.toLowerCase()}|${pos}`;

class Lexicon {
  constructor() {
    this.map = new Map();
    this.levels = Object.fromEntries(LEVEL_IDS.map((l) => [l, []]));
    this.forms = new Map(); // شكل الكلمة → المعرف
  }

  init(customWords = []) {
    this.map.clear();
    this.forms.clear();
    for (const l of LEVEL_IDS) this.levels[l] = [];
    for (const [level, rows] of Object.entries(BUILTIN)) {
      for (const row of rows) this.add(level, row, 'core');
    }
    for (const cw of customWords) this.add(cw.level, [cw.w, cw.pos, cw.ar, cw.ex || '', cw.topic || 'story'], cw.source || 'custom');
    return this;
  }

  add(level, [w, pos, ar, ex, topic], source = 'core') {
    if (!w || !ar || !LEVEL_IDS.includes(level)) return null;
    const id = makeId(w, pos);
    if (this.map.has(id)) return this.map.get(id);
    const entry = { id, w, pos, ar, ex: ex || '', topic: topic || 'basics', level, source };
    this.map.set(id, entry);
    this.levels[level].push(id);
    const key = w.toLowerCase();
    if (!this.forms.has(key)) this.forms.set(key, id);
    return entry;
  }

  get(id) { return this.map.get(id); }
  has(id) { return this.map.has(id); }
  all() { return [...this.map.values()]; }
  byLevel(level) { return (this.levels[level] || []).map((id) => this.map.get(id)); }
  get size() { return this.map.size; }

  /** ابحث عن كلمة من نص (مع إزالة اللواحق الشائعة: -s, -ed, -ing …) */
  lookup(token) {
    const t = token.toLowerCase().replace(/[^a-z'-]/g, '').replace(/^'+|'+$/g, '');
    if (!t) return null;
    for (const cand of lemmaCandidates(t)) {
      const id = this.forms.get(cand);
      if (id) return this.map.get(id);
    }
    return null;
  }
}

export function lemmaCandidates(t) {
  const c = [t];
  const push = (x) => { if (x && x.length > 1 && !c.includes(x)) c.push(x); };
  if (t.endsWith("'s")) push(t.slice(0, -2));
  if (t.endsWith('ies')) push(t.slice(0, -3) + 'y');
  if (t.endsWith('ied')) push(t.slice(0, -3) + 'y');
  if (t.endsWith('es')) push(t.slice(0, -2));
  if (t.endsWith('s')) push(t.slice(0, -1));
  if (t.endsWith('ed')) { push(t.slice(0, -2)); push(t.slice(0, -1)); }
  if (t.endsWith('ing')) { push(t.slice(0, -3)); push(t.slice(0, -3) + 'e'); }
  // تضعيف الحرف: running → run, stopped → stop
  const dbl = t.match(/^(.*([bdgklmnprt]))\2(ed|ing)$/);
  if (dbl) push(dbl[1]);
  if (t.endsWith('er')) { push(t.slice(0, -2)); push(t.slice(0, -1)); }
  if (t.endsWith('est')) { push(t.slice(0, -3)); push(t.slice(0, -2)); }
  if (t.endsWith('ly')) push(t.slice(0, -2));
  // الأفعال والجموع الشاذة (took → take, children → child) — بعد القواعد المنتظمة حتى تفوز leaves → leave
  if (IRREGULAR[t]) push(IRREGULAR[t]);
  return c;
}

const IRREGULAR = Object.fromEntries((
  'went:go gone:go saw:see seen:see took:take taken:take gave:give given:give came:come ran:run ate:eat eaten:eat ' +
  'drank:drink drunk:drink wrote:write written:write spoke:speak spoken:speak broke:break broken:break chose:choose ' +
  'chosen:choose drove:drive driven:drive rode:ride ridden:ride flew:fly flown:fly forgot:forget forgotten:forget ' +
  'grew:grow grown:grow knew:know known:know threw:throw thrown:throw drew:draw drawn:draw wore:wear worn:wear ' +
  'tore:tear torn:tear stole:steal stolen:steal froze:freeze woke:wake woken:wake fell:fall fallen:fall hid:hide ' +
  'hidden:hide bitten:bite shook:shake shaken:shake began:begin begun:begin sang:sing sung:sing swam:swim swum:swim ' +
  'rang:ring rung:ring sank:sink sunk:sink became:become found:find made:make told:tell sold:sell thought:think ' +
  'brought:bring bought:buy caught:catch taught:teach fought:fight sought:seek felt:feel kept:keep meant:mean ' +
  'met:meet slept:sleep built:build sent:send spent:spend lent:lend bent:bend lost:lose paid:pay heard:hear ' +
  'held:hold stood:stand understood:understand sat:sit won:win fed:feed led:lead hung:hang dug:dig stuck:stick ' +
  'shot:shoot forgave:forgive wept:weep slid:slide crept:creep shone:shine strove:strive striven:strive wove:weave woven:weave swept:sweep '+
  'dealt:deal swore:swear sworn:swear bled:bleed fled:flee lit:light burnt:burn laid:lay struck:strike arose:arise overcame:overcome withdrew:withdraw undertook:undertake underwent:undergo ' +
  'children:child men:man women:woman feet:foot teeth:tooth mice:mouse leaves:leaf ' +
  'lives:life wives:wife knives:knife shelves:shelf halves:half thieves:thief wolves:wolf phenomena:phenomenon ' +
  'criteria:criterion analyses:analysis crises:crisis'
).split(' ').map((p) => p.split(':')));

/** أشكال الكلمة المحتملة في جملة — لصنع أسئلة "أكمل الفراغ" */
export function findInSentence(word, sentence) {
  if (!sentence) return null;
  const w = word.toLowerCase();
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stem = w.endsWith('e') ? w.slice(0, -1) : w;
  const yStem = w.endsWith('y') ? w.slice(0, -1) : null;
  const alts = [esc(w) + '(?:s|es|d|ed|ing|er|est|ly)?', esc(stem) + '(?:ed|ing|er|est)'];
  if (yStem) alts.push(esc(yStem) + '(?:ies|ied|ier|iest|ily)');
  if (/[bdgklmnprt]$/.test(w)) alts.push(esc(w) + w.slice(-1) + '(?:ed|ing|er|est)');
  // حدود الكلمة بحسب الحروف لا \b حتى تشتغل cliché و How are you?
  const re = new RegExp(`(?<![\\p{L}])(${alts.join('|')})(?![\\p{L}])`, 'iu');
  const m = sentence.match(re);
  return m ? { form: m[1], index: m.index } : null;
}

export const lexicon = new Lexicon();
