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
import A2c from './words/a2-extra.js';
import B1c from './words/b1-extra.js';
import B2c from './words/b2-extra.js';
import C1c from './words/c1-extra.js';
import TOP from './words/top.js';
import { LEVEL_IDS } from './levels.js';

const BUILTIN = { A1: [...A1, ...A1b], A2: [...A2, ...A2b, ...A2c], B1: [...B1, ...B1b, ...B1c], B2: [...B2, ...B2b, ...B2c], C1: [...C1, ...C1b, ...C1c] };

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

// كلمات لها معنى مستقل (saw منشار، rose وردة)، لكنها في الكلام غالباً شكل من فعل. الضغط عليها في نص يعطي معنى الفعل،
// إلا إذا جاءت بعد أداة أو صفة ملكية (a saw، the left)
const VERB_FIRST = new Set(('saw spoke broke rose left bent worn written forgotten covered cracked expected fixed pointed polished improved faded '
  + 'spoiled fitted required touching thought lay').split(' '));
const NOUN_AFTER = /^(?:an?|the|my|your|his|her|its|our|their|every|red|white|on|to|far|top|bottom|turn(?:s|ed|ing)?)$/i;
const FIXED = new Set(['pron', 'det', 'modal', 'conj', 'prep']); // أنواع ما تتصرّف
// معناها في النصوص معنى أختها: till ليست صندوق المحاسبة
const SAME_AS = { till: 'until', rid: 'get rid of' };

// كلمتان معناهما معاً غير معنى كل واحدة: gave up يستسلم. البقية (run out، look up) تأتي في الكلام بمعناها الحرفي أيضاً
const TOGETHER = new Set(('according to,because of,instead of,next to,of course,at once,at last,at least,by accident,in advance,on time,find out,give up,give away,give back,'
  + 'set off,turn out,turn on,turn off,switch on,switch off,look after,look for,look like,point out,write down,wake up,grow up,end up,use up,clean up,'
  + 'run away,throw away,pass away,take apart,fall apart,cross out,hurry up,shut up,cheer up,calm down,break down,tear down,let down,burst into,carry out,put on,'
  + 'take off,take over,stand up,sit down,lie down,go on,blow up,pick up,hang up,deal with,figure out,sort out,show off,sell out,try on,work out').split(','));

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
    for (const [level, rows] of Object.entries(TOP)) for (const row of rows) this.add(level, row, 'top');
    for (const cw of customWords) this.add(cw.level, [cw.w, cw.pos, cw.ar, cw.ex || '', cw.topic || 'story'], cw.source || 'custom');
    return this;
  }

  add(level, [w, pos, ar, ex, topic], source = 'core') {
    if (!w || !ar || !LEVEL_IDS.includes(level)) return null;
    const id = makeId(w, pos);
    if (this.map.has(id)) return this.map.get(id);
    const entry = { id, w, pos, ar, ex: ex || '', topic: topic || 'basics', level, source };
    this.map.set(id, entry);
    if (source !== 'top') this.levels[level].push(id); // كلمات قسم «أشهر 3000» ليست من كلمات المستوى ولا وحداته
    const key = w.toLowerCase();
    if (!this.forms.has(key)) this.forms.set(key, id);
    return entry;
  }

  get(id) { return this.map.get(id); }
  has(id) { return this.map.has(id); }
  all() { return [...this.map.values()]; }
  byLevel(level) { return (this.levels[level] || []).map((id) => this.map.get(id)); }
  get size() { return this.map.size; }

  /** ابحث عن كلمة من نص بأي تصريف (-s, -ed, -ing …). prev وnext: جارتاها في الجملة، إن عُرفتا */
  lookup(token, { prev = '', next = '' } = {}) {
    const t = token.toLowerCase().replace(/[^a-z'-]/g, '').replace(/^'+|'+$/g, '');
    if (!t) return null;
    const pair = this.#pair(prev, t) || this.#pair(t, next);
    if (pair) return pair;
    if (t === 'mine' && !NOUN_AFTER.test(prev)) return null; // ضمير (it is mine)، والمنجم بعد أداة (the mine)
    const [own, ...bases] = roots(t);
    const list = VERB_FIRST.has(t) && !NOUN_AFTER.test(prev) ? [...bases, own] : [[SAME_AS[t] || t], own, ...bases];
    // أولاً الأصل الذي يصح منه هذا التصريف (cared من الفعل care وليس من car)، ثم أي نوع
    return find(list, ([w, kinds]) => this.#entry(w, kinds)) || find(list, ([w, , strict]) => {
      const e = strict ? null : this.#entry(w);
      return e && !(w !== t && e.source === 'top' && FIXED.has(e.pos)) ? e : null; // weed ليست من we، وcanned ليست من can
    });
  }

  /** اسم من كلمتين (dressing gown) أو عبارة من TOGETHER */
  #pair(a, b) {
    if (!a || !b) return null;
    const get = (w) => this.map.get(this.forms.get(w));
    const phrase = find(roots(a), ([w]) => TOGETHER.has(`${w} ${b}`) && get(`${w} ${b}`));
    if (phrase) return phrase;
    // والجمع أيضاً، إلا إذا كان يشبه فعلاً (the bus stops here)
    const one = b.replace(/(?<=[sxz]|[cs]h)es$|s$/, '');
    return find(one === b || this.map.has(`${one}|v`) ? [b] : [b, one], (w) => { const e = get(`${a} ${w}`); return e?.pos === 'n' && e; });
  }

  /** مدخل الكلمة من الأنواع المقبولة (kinds)، والأولوية لأول معنى أُضيف لها */
  #entry(w, kinds) {
    const first = this.map.get(this.forms.get(w));
    if (!first || !kinds || kinds.includes(first.pos)) return first || null;
    return find(kinds, (p) => this.map.get(makeId(w, p)));
  }
}

const find = (list, fn) => { for (const x of list) { const r = fn(x); if (r) return r; } return null; };

/**
 * الأصول المحتملة لكلمة، الأرجح أولاً: [الأصل، الأنواع التي يصح منها التصريف، strict = لا يُقبل من غيرها]
 * hoping ← hope وليس hop، لأن الحرف المفرد بعد حركة قصيرة يتضاعف (hopping) إلا إذا انتهى الأصل بـ e
 */
function roots(t) {
  if (t.endsWith("'s")) return [[t], ...roots(t.slice(0, -2))];
  const out = [[t]];
  const add = (words, kinds, strict = false) => { for (const w of words) if (w.length > 1 && !out.some(([x]) => x === w)) out.push([w, kinds, strict]); };
  /** أصل ما قبل ed وing وer وest */
  const base = (s) => {
    if (s.endsWith('i')) return [`${s.slice(0, -1)}y`, `${s}e`, s]; // tried, died, skied
    if (/([bdfgklmnprstvz])\1$|ck$/.test(s)) return [s, s.slice(0, -1)]; // called, stopped, panicking
    return /^[^aeiou]*[aeiouy][^aeiouwxy]$/.test(s) ? [`${s}e`] : [s, `${s}e`]; // hoped, visited
  };
  if (t.endsWith('s')) add([t.slice(0, -1), ...(t.endsWith('ies') ? [`${t.slice(0, -3)}y`] : []), ...(/(?:[sxzo]|[cs]h)es$/.test(t) ? [t.slice(0, -2)] : [])], ['n', 'v']);
  if (t.endsWith('ying')) add([`${t.slice(0, -4)}ie`], ['v'], true); // lying
  if (/(?:ed|ing)$/.test(t)) add(base(t.replace(/(?:ed|ing)$/, '')), ['v']);
  if (t.endsWith('er')) add(base(t.slice(0, -2)), ['adj', 'adv', 'det', 'prep', 'v'], true);
  if (t.endsWith('est')) add(base(t.slice(0, -3)), ['adj', 'adv', 'det', 'prep'], true);
  if (t.endsWith('ly')) { // quickly, happily, possibly, basically, fully
    add([t.slice(0, -2), ...(t.endsWith('ily') ? [`${t.slice(0, -3)}y`] : []), `${t.slice(0, -1)}e`], ['adj', 'n'], true);
    add([...(t.endsWith('ally') ? [t.slice(0, -4)] : []), t.slice(0, -1)], ['adj'], true);
  }
  // الأفعال والجموع الشاذة بعد القواعد المنتظمة، حتى تفوز leaves ← leave
  if (VERB_FORMS[t]) add([VERB_FORMS[t]], ['v'], true);
  if (OTHER_FORMS[t]) add([OTHER_FORMS[t]]);
  if (/..men$/.test(t)) add([`${t.slice(0, -2)}an`], ['n'], true); // fishermen
  // والإملاء الثاني لكل ما سبق: colors ← colour، realised ← realize
  for (const [w, ...rule] of [...out]) { const v = respell(w); if (v !== w) out.push([v, ...rule]); }
  return out;
}
export const lemmaCandidates = (t) => roots(t).map(([w]) => w);

// إملاء ليس عندنا ← إملاؤنا. نكتب colour وcentre وrealize
const respell = (w) => TWINS[w] || w.replace(/or(?=$|ite$|ful$|hood$|able$|less$)/, 'our').replace(/is(?=e$|ation$)/, 'iz').replace(/yze$/, 'yse')
  .replace(/([bgt])er$/, '$1re').replace(/ense$/, 'ence').replace(/og$/, 'ogue');

const pairs = (s) => Object.fromEntries(s.split(' ').map((p) => p.split(':')));
const VERB_FORMS = pairs(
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
  'blew:blow blown:blow rose:rise risen:rise left:leave shown:show beaten:beat forbade:forbid forbidden:forbid ' +
  'misunderstood:misunderstand misled:mislead foresaw:foresee foreseen:foresee overtook:overtake overtaken:overtake overheard:overhear rebuilt:rebuild rewrote:rewrite rewritten:rewrite ' +
  'shrank:shrink shrunk:shrink sprang:spring sprung:spring swung:swing spun:spin clung:cling stung:sting wrung:wring flung:fling strode:stride lay:lie ' +
  'bore:bear borne:bear bound:bind fled:flee leapt:leap knelt:kneel lain:lie learnt:learn spilt:spill ' +
  'spoilt:spoil smelt:smell spelt:spell swollen:swell sewn:sew sown:sow proven:prove upheld:uphold withheld:withhold outgrew:outgrow outgrown:outgrow ' +
  'undid:undo undone:undo redid:redo redone:redo withdrawn:withdraw undertaken:undertake undergone:undergo arisen:arise befell:befall');
const OTHER_FORMS = pairs(
  'worse:bad worst:bad truly:true wholly:whole duly:due quizzes:quiz dreamt:dream mistook:mistake mistaken:mistake sped:speed bred:breed awoke:awake ' +
  'children:child grandchildren:grandchild men:man women:woman gentlemen:gentleman feet:foot teeth:tooth mice:mouse leaves:leaf ' +
  'lives:life wives:wife knives:knife shelves:shelf halves:half thieves:thief wolves:wolf phenomena:phenomenon ' +
  'criteria:criterion analyses:analysis crises:crisis diagnoses:diagnosis hypotheses:hypothesis theses:thesis geese:goose oxen:ox calves:calf loaves:loaf ' +
  'scarves:scarf hooves:hoof selves:self elves:elf cacti:cactus larvae:larva stimuli:stimulus bacteria:bacterium');

const TWINS = pairs(
  'gray:grey program:programme mom:mum tire:tyre math:maths airplane:aeroplane aluminum:aluminium jewelry:jewellery cozy:cosy mold:mould plow:plough ' +
  'yogurt:yoghurt pajamas:pyjamas mustache:moustache judgment:judgement acknowledgment:acknowledgement maneuver:manoeuvre skeptical:sceptical skeptic:sceptic ' +
  'enroll:enrol enrollment:enrolment fulfill:fulfil fulfillment:fulfilment installment:instalment skillful:skilful traveler:traveller counselor:counsellor ' +
  'marvelous:marvellous jeweler:jeweller advisor:adviser enquire:inquire enquiry:inquiry stair:stairs whisky:whiskey');

// الفعل ← أشكاله الشاذة. got وdid وأخواتها هنا فقط، لأنها كلمات وظيفية لا تُشرح عند الضغط عليها
const SHAPES = {};
for (const [form, base] of Object.entries({ ...VERB_FORMS, ...OTHER_FORMS, ...pairs('got:get gotten:get did:do does:do done:do had:have has:have wound:wind') })) {
  (SHAPES[base] ||= []).push(form);
}

/** أشكال الكلمة المحتملة في جملة — لصنع أسئلة "أكمل الفراغ" */
export function findInSentence(word, sentence) {
  if (!sentence) return null;
  const w = word.toLowerCase();
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const shapes = (x) => {
    const stem = x.endsWith('e') ? x.slice(0, -1) : x;
    const alts = [esc(x) + '(?:s|es|d|ed|ing|er|est|ly)?', esc(stem) + '(?:ed|ing|er|est)'];
    if (x.endsWith('y')) alts.push(esc(x.slice(0, -1)) + '(?:ies|ied|ier|iest|ily)');
    if (/[bdgklmnprt]$/.test(x)) alts.push(esc(x) + x.slice(-1) + '(?:ed|ing|er|est)');
    return [...alts, ...(SHAPES[x] || [])];
  };
  const alts = shapes(w);
  // الفعل المركّب يتصرّف أوله: break off ← broke off
  const cut = w.indexOf(' ');
  if (cut > 0) alts.push(`(?:${shapes(w.slice(0, cut)).join('|')})${esc(w.slice(cut))}`);
  // حدود الكلمة بحسب الحروف لا \b حتى تشتغل cliché و How are you?
  const re = new RegExp(`(?<![\\p{L}])(${alts.join('|')})(?![\\p{L}])`, 'iu');
  const m = sentence.match(re);
  return m ? { form: m[1], index: m.index } : null;
}

export const lexicon = new Lexicon();
