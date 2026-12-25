// المدرّب: يقرأ سجل إجاباتك (وقت كل إجابة وسرعتها ونوع سؤالها) ويطلع أنماطاً ما تبان في المتوسط العام،
// ويحوّلها لنصايح قصيرة مع زر ينفّذها. كل شيء حساب على الجهاز، بدون نت.
//
// النصيحة: { kind, key, icon, score, title, text, action?, m? }
//   m = القياس وقت النصيحة { v, n }، والتقرير التالي يعيد نفس القياس على الأيام اللي بعدها فيعرف هل نفعت.
// لإضافة نمط: دالة في PATTERNS ترجع نصيحة أو null، ولو تبي تتابعه أضف قياسه في MEASURES ووصفه في FOLLOW.

import { lexicon } from '../data/lexicon.js';
import { nextLevel } from '../data/levels.js';
import { lessonById } from '../data/grammar/index.js';
import { arSpan } from '../core/time.js';
import { dayKey } from '../core/date.js';
import { pct } from '../core/util.js';
import { levelUnits, isDone } from './path.js';
import { openMistakes } from './mistakes.js';

const DAY = 86400000;
const WINDOW = 28;       // نقرأ آخر 4 أسابيع: القديم ما يمثّلك الآن
const ENOUGH = 60;       // أقل من كذا إجابة لا نحكم على العادات
const CHOICE = { en2ar: 1800, ar2en: 1800, listen: 2600, cloze: 2600 }; // أسرع من كذا = ضغط قبل ما يقرأ أو يسمع
const LONG = 20;         // بعد السؤال العشرين نسأل: هل نزل التركيز؟

const PARTS = [
  { id: 'morning', from: 5, to: 12, at: 'الصبح' },
  { id: 'noon', from: 12, to: 17, at: 'الظهر والعصر' },
  { id: 'evening', from: 17, to: 22, at: 'المغرب والعشاء' },
  { id: 'night', from: 22, to: 29, at: 'آخر الليل' },
];
const partOf = (t) => {
  const hour = new Date(t).getHours();
  const x = hour < 5 ? hour + 24 : hour;
  return PARTS.find((p) => x >= p.from && x < p.to);
};

const tally = (list) => ({ n: list.length, ok: list.reduce((s, l) => s + (l.ok ? 1 : 0), 0) });
const acc = (t) => (t.n ? t.ok / t.n : 0);

/** فرق الدقة بين مجموعتين إذا كان أكبر من أن يكون صدفة، وإلا 0.
 *  z = 2.4 لأننا نقارن أشياء كثيرة سوا: بمحاكاة أسبوعين، 8% يطلع لهم نمط وهمي (كانت 19% مع 1.8) */
export function clearGap(low, high, { min = 0.1, n = 12, z = 2.4 } = {}) {
  if (low.n < n || high.n < n) return 0;
  const diff = acc(high) - acc(low);
  const p = (low.ok + high.ok) / (low.n + high.n);
  const se = Math.sqrt(p * (1 - p) * (1 / low.n + 1 / high.n));
  return diff >= min && se > 0 && diff / se >= z ? diff : 0;
}

/** تذكّر حقيقي: مرّ نصف يوم على آخر مرة. إعادة الكلمة في نفس الجلسة سهلة وتخرّب المقارنة */
const real = (logs) => logs.filter((l) => l.el != null && l.el >= 0.5);
const rushed = (l) => l.ty in CHOICE && !l.sk && l.ms < CHOICE[l.ty];
const choices = (logs) => real(logs).filter((l) => l.ty in CHOICE && !l.sk);

/** رقم السؤال داخل جلسته. فاصل أكثر من 20 دقيقة = جلسة جديدة */
function positions(logs) {
  let i = 0;
  let last = 0;
  return logs.map((l) => {
    i = l.t - last > 20 * 60000 ? 0 : i + 1;
    last = l.t;
    return i;
  });
}

function activeDays(logs) {
  const days = {};
  for (const l of logs) { const k = dayKey(l.t); days[k] = (days[k] || 0) + 1; }
  return Object.values(days).filter((n) => n >= 5);
}

const GAP_TEXT = {
  listen: { title: 'تعرف الكلمة لما تقرأها، وتضيع لما تسمعها', what: 'السمع', label: 'تمرين سماع' },
  spell: { title: 'تعرف معنى الكلمة، وتغلط في كتابتها', what: 'الكتابة', label: 'تمرين كتابة' },
  cloze: { title: 'تعرف الكلمة لوحدها، وتضيع لما تجي في جملة', what: 'الجمل', label: 'تمرين جمل' },
  ar2en: { title: 'تفهم الكلمة لما تشوفها، وما تجيك لما تحتاجها', what: 'الاستدعاء', label: 'تمرين استدعاء' },
};
const focus = (type) => `/review?mode=focus&type=${type}`;
const pairWords = (key) => key.split('>').map((id) => lexicon.get(id)).filter(Boolean);

// ---------- القياسات (تُعاد بعد أسبوع لنعرف هل نفعت النصيحة) ----------
const MEASURES = {
  gap: (logs, type) => { const t = tally(real(logs).filter((l) => l.ty === type)); return { v: acc(t), n: t.n }; },
  rush: (logs) => { const c = choices(logs); return { v: c.length ? c.filter(rushed).length / c.length : 0, n: c.length }; },
  hour: (logs, id) => ({ v: logs.length ? logs.filter((l) => partOf(l.t).id === id).length / logs.length : 0, n: logs.length }),
  tired: (logs) => { const p = positions(logs); return { v: p.length ? p.filter((i) => i >= LONG).length / p.length : 0, n: p.length }; },
  steady: (logs, _, days) => ({ v: Math.min(1, activeDays(logs).length / Math.max(1, days)), n: logs.length }),
  confusion: (logs, key) => { const t = tally(logs.filter((l) => key.split('>').includes(l.id))); return { v: acc(t), n: t.n * 4 }; },
};
const measure = (key, logs, days) => { const [kind, arg] = split(key); return MEASURES[kind]?.(logs, arg, days) || null; };
const split = (key) => { const i = key.indexOf(':'); return i < 0 ? [key, ''] : [key.slice(0, i), key.slice(i + 1)]; };

const perWeek = (v) => arSpan(Math.max(1, Math.round(v * 7)));
const LESS = new Set(['rush', 'tired']); // هذي نزولها هو التحسّن
const FOLLOW = {
  gap: (arg) => [`دقتك في ${GAP_TEXT[arg]?.what || ''}`, pct],
  rush: () => ['الإجابات المستعجلة', pct],
  hour: (arg) => [`مراجعتك ${PARTS.find((p) => p.id === arg)?.at || ''}`, pct],
  tired: () => ['الأسئلة بعد السؤال العشرين', pct],
  steady: () => ['أيام المذاكرة في الأسبوع', perWeek],
  confusion: (arg) => [`دقتك في ${pairWords(arg).map((e) => `«${e.w}»`).join(' و')}`, pct],
};

// ---------- الأنماط ----------
const PATTERNS = [
  /** يعرف الكلمة بطريقة ويضيع في الثانية: نأخذ أكبر فرق واحد فقط */
  function gap({ logs }) {
    const seen = tally(real(logs).filter((l) => l.ty === 'en2ar'));
    const best = Object.keys(GAP_TEXT).map((type) => {
      const t = tally(real(logs).filter((l) => l.ty === type));
      return { type, t, diff: clearGap(t, seen, { min: 0.12 }) };
    }).sort((a, b) => b.diff - a.diff)[0];
    if (!best.diff) return null;
    const g = GAP_TEXT[best.type];
    return {
      kind: 'gap', key: `gap:${best.type}`, icon: best.type === 'listen' ? 'headphones' : 'target', score: 50 + best.diff * 100, title: g.title,
      text: `دقتك في المعنى ${pct(acc(seen))}، وفي ${g.what} ${pct(acc(best.t))}. تمرين قصير كل يوم يقرّب بينهم`,
      action: { label: g.label, route: focus(best.type) },
    };
  },

  /** يضغط بسرعة ويغلط */
  function rush({ logs }) {
    const c = choices(logs);
    const fast = tally(c.filter(rushed));
    const slow = tally(c.filter((l) => !rushed(l)));
    const diff = clearGap(fast, slow, { n: 15 });
    return diff ? {
      kind: 'rush', key: 'rush', icon: 'clock', score: 55 + diff * 100, title: 'تغلط أكثر لما تستعجل',
      text: `إذا جاوبت بأقل من ثانيتين تصيب ${pct(acc(fast))}، وإذا أخذت وقتك ${pct(acc(slow))}. اقرأ الخيارات كلها قبل ما تضغط`,
      action: { label: 'جلسة على مهلك', route: '/review?pace=slow' },
    } : null;
  },

  /** دقته تنزل في الجلسات الطويلة. المراجعات مرتّبة من الأصعب للأسهل، فالنزول تعب وليس صعوبة */
  function tired({ logs }) {
    const pos = positions(logs);
    const at = (from, to) => tally(logs.filter((l, i) => l.el != null && l.el >= 0.5 && pos[i] >= from && pos[i] < to));
    const early = at(0, LONG);
    const late = at(LONG, Infinity);
    const diff = clearGap(late, early, { n: 25 });
    return diff ? {
      kind: 'tired', key: 'tired', icon: 'brain', score: 52 + diff * 100, title: 'تركيزك ينزل بعد السؤال العشرين',
      text: `أول الجلسة تصيب ${pct(acc(early))}، وبعد العشرين ${pct(acc(late))}. قسّمها على جلستين قصار`,
      action: { label: 'جلسة من 15 سؤال', route: '/review?n=15' },
    } : null;
  },

  /** وقت من اليوم دقته أعلى بوضوح، وهو ما يذاكر فيه أصلاً */
  function hour({ logs }) {
    const list = PARTS.map((p) => {
      const mine = real(logs).filter((l) => partOf(l.t) === p);
      return { p, t: tally(mine), days: new Set(mine.map((l) => dayKey(l.t))).size, share: mine.length / Math.max(1, real(logs).length) };
    }).filter((x) => x.t.n >= 40 && x.days >= 3).sort((a, b) => acc(b.t) - acc(a.t));
    if (list.length < 2) return null;
    const [best] = list;
    const worst = list.at(-1);
    const diff = clearGap(worst.t, best.t, { min: 0.08, n: 40, z: 2.2 });
    return diff && best.share < 0.6 ? {
      kind: 'hour', key: `hour:${best.p.id}`, icon: 'clock', score: 48 + diff * 100, title: `أفضل وقت لك ${best.p.at}`,
      text: `دقتك ${best.p.at} ${pct(acc(best.t))}، و${worst.p.at} ${pct(acc(worst.t))}. خلّ المراجعة ${best.p.at} إذا تقدر`,
    } : null;
  },

  /** يذاكر كثيراً في يوم ويقطع أياماً */
  function steady({ logs, now }) {
    const two = logs.filter((l) => l.t > now - 14 * DAY);
    if (!two.length || now - logs[0].t < 10 * DAY) return null;
    const days = activeDays(two);
    const avg = days.length ? two.length / days.length : 0;
    return days.length >= 2 && days.length <= 5 && avg >= 40 ? {
      kind: 'steady', key: 'steady', icon: 'flame', score: 62, title: 'تذاكر كثير في يوم، وتقطع أيام',
      text: `آخر أسبوعين ذاكرت ${arSpan(days.length)}، بمعدل ${Math.round(avg)} سؤال في اليوم. 15 سؤال كل يوم تثبّت أكثر`,
      action: { label: 'جلسة من 15 سؤال', route: '/review?n=15' },
    } : null;
  },
];

/** نصايح من حالتك الآن، بدون سجل: التراكم، والكلمات العنيدة، والخلط، والقواعد، والأخطاء */
function fromState(state, a) {
  const out = [];
  const add = (t) => out.push(t);
  if (a.daysAway >= 2) {
    add({ kind: 'comeback', icon: 'refresh', score: 100, title: `غبت ${arSpan(a.daysAway)}`, text: 'الكلمات بدأت تضعف. جلسة قصيرة الحين ترجّعها بسرعة', action: { label: 'جلسة رجوع', route: '/review?n=15' } });
  }
  if (a.dueNow > state.profile.dailyNew * 4) {
    add({ kind: 'backlog', icon: 'clock', score: 92, title: `تراكمت عليك ${a.dueNow} مراجعة`, text: 'خفّفنا الكلمات الجديدة. عشرين مراجعة الصبح وعشرين الليل وتخف عليك', action: { label: 'راجع الآن', route: '/review?n=20' } });
  }
  const cur = a.levelProgress.find((l) => l.level === state.profile.level);
  const next = nextLevel(state.profile.level);
  if (cur && next && cur.total && cur.ratio >= 0.8) {
    add({ kind: 'level', icon: 'trophy', score: 90, title: `أتقنت معظم كلمات ${cur.level}`, text: `انجح في اختبار المستوى وينفتح ${next}`, action: { label: 'الاختبار', route: `/test/${cur.level}` } });
  }
  if (a.leeches.length) {
    const n = a.leeches.length;
    add({ kind: 'leech', icon: 'alert', score: 58 + Math.min(12, n), title: n === 1 ? `«${a.leeches[0].e.w}» تنساها كل مرة` : n === 2 ? 'كلمتان تنساها كل مرة' : `${n} ${n <= 10 ? 'كلمات' : 'كلمة'} تنساها كل مرة`,
      text: `مثل ${a.leeches.slice(0, 3).map((x) => x.e.w).join('، ')}. اقرأ جملة المثال بصوت عالٍ، فهي تثبّت أكثر من المعنى لوحده`, action: { label: 'تدرّب عليها', route: '/review?mode=leeches' } });
  }
  if (a.confusions.length) {
    const c = a.confusions[0];
    add({ kind: 'confusion', key: `confusion:${c.a.id}>${c.b.id}`, icon: 'refresh', score: 54 + Math.min(12, c.n * 2), title: `تخلط بين «${c.a.w}» و«${c.b.w}»`,
      text: `الأولى «${c.a.ar}»، والثانية «${c.b.ar}»`, action: { label: 'فرّق بينهم', route: focus('confusion') } });
  }
  const open = openMistakes(state).length;
  if (open >= 3) {
    add({ kind: 'mistakes', icon: 'pen', score: 53, title: `${open} ${open <= 10 ? 'أخطاء' : 'خطأ'} في دفترك ما ضبطتها`, text: 'ترجع لك أسئلة في مواعيدها، وتقدر تتمرّن عليها الآن', action: { label: 'دفتر أخطائك', route: '/mistakes' } });
  }
  const lesson = Object.entries(state.grammar).filter(([, g]) => g.last < 0.75).sort((x, y) => x[1].last - y[1].last).map(([id]) => lessonById(id)).find(Boolean);
  if (lesson) add({ kind: 'lesson', icon: 'rules', score: 50, title: `درس «${lesson.titleAr}» يحتاج إعادة`, text: 'آخر مرة غلطت في أكثر من سؤال', action: { label: 'افتح الدرس', route: `/grammar/${lesson.id}` } });

  const weak = a.reliableSkills[0];
  if (weak && weak.acc < 0.75) {
    const practice = weak.key in GAP_TEXT;
    add({ kind: 'skill', icon: 'target', score: 46, title: `أضعف مهارة عندك «${weak.label}»`, text: `دقتك فيها ${pct(weak.acc)}. زدنا أسئلتها في جلساتك`,
      action: practice ? { label: GAP_TEXT[weak.key].label, route: focus(weak.key) } : undefined });
  }
  const topic = a.topics[0];
  if (topic && topic.acc < 0.7) add({ kind: 'topic', icon: 'list', score: 42, title: `كلمات «${topic.label}» أضعف من غيرها`, text: `دقتك فيها ${pct(topic.acc)}` });
  if (a.pos.length >= 2) {
    const [low] = a.pos;
    const high = a.pos.at(-1);
    if (high.acc - low.acc >= 0.15) add({ kind: 'pos', icon: 'brain', score: 40, title: `«${low.label}» أصعب عليك من «${high.label}»`, text: `${pct(low.acc)} مقابل ${pct(high.acc)}. ركّز على أمثلتها في الجمل` });
  }
  const strong = a.reliableSkills.at(-1);
  if (strong && strong.acc >= 0.9 && strong.n >= 30) add({ kind: 'praise', icon: 'check', score: 5, title: `أقوى مهاراتك «${strong.label}»`, text: `دقتك فيها ${pct(strong.acc)}` });
  return out;
}

/** كل النصايح مرتّبة من الأهم. الواجهة تعرض أول ثلاث */
export function advise(state, a, logs = [], now = Date.now()) {
  if (!Object.values(state.stats.skills).some((b) => b.n)) {
    return [{ kind: 'start', icon: 'play', score: 100, title: 'ابدأ أول جلسة', text: `بعد ${ENOUGH} إجابة نبدأ نعرف عاداتك وننصحك`, action: { label: 'ابدأ الآن', route: '/review' } }];
  }
  const recent = logs.filter((l) => l.t > now - WINDOW * DAY && l.t <= now);
  const tips = fromState(state, a);
  if (recent.length >= ENOUGH) for (const p of PATTERNS) { const t = p({ state, a, logs: recent, now }); if (t) tips.push(t); }
  const kinds = new Set(tips.map((t) => t.kind));
  const days = Math.max(1, Math.min(WINDOW, recent.length ? (now - recent[0].t) / DAY : 1));
  return tips
    .filter((t) => !(t.kind === 'skill' && kinds.has('gap')) && !(t.kind === 'tired' && kinds.has('steady')))
    .sort((x, y) => y.score - x.score)
    .map((t) => (t.key ? { ...t, m: measure(t.key, recent, days) } : t));
}

/** كم إجابة باقية حتى نعرف عادات المتعلّم (0 = يكفي) */
export const answersMissing = (logs, now = Date.now()) => Math.max(0, ENOUGH - logs.filter((l) => l.t > now - WINDOW * DAY).length);

/**
 * وش صار بنصايح آخر تقرير؟ نفس القياس على الأيام اللي بعده.
 * يرجع { at, items: [{ title, state: better|same|worse|wait, text }] } أو null
 */
export function followUp(state, logs, now = Date.now()) {
  const prev = state.reports.find((r) => r.tips?.some((t) => t.m) && now - r.createdAt >= 3 * DAY && now - r.createdAt <= 45 * DAY);
  if (!prev) return null;
  const since = logs.filter((l) => l.t > prev.createdAt && l.t <= now);
  const items = prev.tips.filter((t) => t.m && split(t.key)[0] in FOLLOW).map((t) => {
    const [kind, arg] = split(t.key);
    const after = measure(t.key, since, (now - prev.createdAt) / DAY);
    if (after.n < 8) return { title: t.title, state: 'wait', text: 'ما جاوبت بعدها أسئلة تكفي نحكم' };
    const [label, show] = FOLLOW[kind](arg);
    const change = (after.v - t.m.v) * (LESS.has(kind) ? -1 : 1);
    const st = change >= 0.05 ? 'better' : change <= -0.05 ? 'worse' : 'same';
    return { title: t.title, state: st, text: `${label}: من ${show(t.m.v)} إلى ${show(after.v)}` };
  });
  return items.length ? { at: prev.createdAt, items } : null;
}

/** متى تخلص كلمات مستواك بسرعتك الحالية؟ null إذا البيانات ما تكفي */
export function forecast(state, now = Date.now()) {
  const level = state.profile.level;
  const left = levelUnits(level).filter((u) => !isDone(state, u)).reduce((n, u) => n + u.ids.filter((id) => !state.cards[id]?.reps).length, 0);
  const days = Object.keys(state.stats.daily).filter((k) => state.stats.daily[k].answers).sort();
  if (!left || !days.length) return null;
  const from = Array.from({ length: 14 }, (_, i) => dayKey(now - i * DAY));
  const used = from.filter((k) => k >= days[0]);
  const active = used.filter((k) => state.stats.daily[k]?.newWords);
  const words = active.reduce((n, k) => n + state.stats.daily[k].newWords, 0);
  if (active.length < 3 || words < 15) return null;
  const perDay = words / used.length;
  const need = Math.ceil(left / perDay);
  const more = Math.ceil(left / (perDay + 3));
  return { level, left, perDay: Math.max(1, Math.round(perDay)), days: need, more: need - more >= 14 ? more : null };
}

export const forecastText = (f) => `تتعلم ${f.perDay} ${f.perDay <= 10 && f.perDay > 2 ? 'كلمات' : 'كلمة'} جديدة في اليوم تقريباً، وباقي ${f.left} من كلمات ${f.level}. بهالسرعة تخلصها بعد ${arSpan(f.days)}${f.more ? `، ولو زدت 3 كلمات في اليوم بعد ${arSpan(f.more)}` : ''}`;
