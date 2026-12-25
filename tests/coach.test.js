// اختبارات 1.6: المدرّب ونصايحه، ودفتر الأخطاء، و«الصق أي نص» (بدون شبكة ولا متصفح)
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createInitialState, migrate } from '../src/core/schema.js';
import { dayKey, today, addDays } from '../src/core/date.js';
import { arSpan } from '../src/core/time.js';
import { lexicon } from '../src/data/lexicon.js';
import { SLANG } from '../src/data/slang.js';
import { GRAMMAR, lessonById } from '../src/data/grammar/index.js';
import { analyze } from '../src/engine/analytics.js';
import { answersMissing, clearGap, followUp, forecast, forecastText } from '../src/engine/insights.js';
import { buildProgressReport } from '../src/engine/reports.js';
import { buildQueue, processAnswer } from '../src/engine/session.js';
import { filledSentence } from '../src/engine/grammar.js';
import { addGrammarMistake, addTalkMistake, answerMistake, dueMistakes, mistakeText, openMistakes, practiceMistakes, sessionMistakes } from '../src/engine/mistakes.js';
import { cleanPaste, coverage, isKnown, pasteTitle } from '../src/engine/reading.js';
import { explainPrompt, normalizeExplain, glossPrompt, normalizeGloss } from '../src/engine/ai.js';
import { levelUnits } from '../src/engine/path.js';

lexicon.init([]);
const DAY = 86400000;
const noon = new Date(); noon.setHours(13, 0, 0, 0);
const NOW = noon.getTime();

/** سجل إجابات: كل عنصر { day (قبل كم يوم), h, n, ok (نسبة الصح), ty, ms, el } */
function history(rows) {
  const logs = [];
  for (const { day, h = 13, n, ok, ty = 'en2ar', ms = 4000, el = 3, gap = 15000, at = 0, sk } of rows) {
    const t0 = new Date(NOW - day * DAY); t0.setHours(h, at, 0, 0);
    for (let i = 0; i < n; i++) logs.push({ t: t0.getTime() + i * gap, id: 'apple|n', ty, g: 3, ok: (i * 7) % n < Math.round(ok * n) ? 1 : 0, ms, el, r: 0.9, ...(sk && { sk: 1 }) });
  }
  return logs.sort((a, b) => a.t - b.t);
}
function learner({ level = 'A2' } = {}) {
  const s = createInitialState();
  s.profile.level = level;
  s.stats.skills = { en2ar: { n: 80, ok: 72, ema: 0.9 } };
  return s;
}
const tips = (s, logs) => analyze(s, logs, NOW).recommendations;
const tip = (s, logs, kind) => tips(s, logs).find((t) => t.kind === kind);
const days = (from, to, row) => Array.from({ length: to - from + 1 }, (_, i) => ({ day: from + i, ...row }));

test('المدرّب: قبل أول إجابة نصيحة وحدة، وقبل 60 إجابة ما نحكم على العادات', () => {
  const s = createInitialState();
  assert.deepEqual(tips(s, []).map((t) => t.kind), ['start']);
  const few = history([{ day: 1, n: 30, ok: 0.9 }, { day: 2, n: 20, ok: 0.3, ty: 'listen' }]);
  assert.equal(tip(learner(), few, 'gap'), undefined);
  assert.equal(answersMissing(few, NOW), 10);
});

test('المدرّب: يعرف القراءة ويضيع في السمع، والزر يفتح تمرين سماع', () => {
  const logs = history([...days(1, 6, { n: 10, ok: 0.9 }), ...days(1, 6, { n: 8, ok: 0.5, ty: 'listen', at: 10 })]);
  const t = tip(learner(), logs, 'gap');
  assert.equal(t.key, 'gap:listen');
  assert.match(t.text, /90%.*50%/);
  assert.equal(t.action.route, '/review?mode=focus&type=listen');
  assert.ok(Math.abs(t.m.v - 0.5) < 0.01 && t.m.n === 48);
  // نفس الدقة: لا نصيحة. وإعادة الكلمة في نفس الجلسة (el صغير) لا تُحسب
  assert.equal(tip(learner(), history([...days(1, 6, { n: 10, ok: 0.9 }), ...days(1, 6, { n: 8, ok: 0.88, ty: 'listen' })]), 'gap'), undefined);
  assert.equal(tip(learner(), history([...days(1, 6, { n: 10, ok: 0.9 }), ...days(1, 6, { n: 8, ok: 0.5, ty: 'listen', el: 0.01 })]), 'gap'), undefined);
});

test('المدرّب: الاستعجال. و«لا أعرف» السريعة مو استعجال', () => {
  const rows = (extra) => [...days(1, 6, { n: 12, ok: 0.9, ms: 5000 }), ...days(1, 6, { n: 6, ok: 0.5, ms: 900, at: 10, ...extra })];
  assert.match(tip(learner(), history(rows()), 'rush').text, /50%.*92%/);
  assert.equal(tip(learner(), history(rows({ sk: true })), 'rush'), undefined);
  assert.equal(tip(learner(), history([...days(1, 6, { n: 12, ok: 0.9, ms: 5000 }), ...days(1, 6, { n: 6, ok: 1, ms: 900, at: 10 })]), 'rush'), undefined, 'سريع وصح = شاطر');
});

test('المدرّب: أفضل وقت، ونزول التركيز في الجلسة الطويلة، والمذاكرة المتقطعة', () => {
  const time = tip(learner(), history([...days(1, 5, { h: 8, n: 12, ok: 0.95 }), ...days(1, 6, { h: 23, n: 20, ok: 0.65 })]), 'hour');
  assert.equal(time.key, 'hour:morning');
  assert.match(time.title, /الصبح/);
  assert.equal(tip(learner(), history([...days(1, 2, { h: 8, n: 30, ok: 0.95 }), ...days(1, 6, { h: 23, n: 20, ok: 0.65 })]), 'hour'), undefined, 'صباحان لا يكفيان');

  const long = days(1, 8, {}).flatMap(({ day }) => [{ day, n: 20, ok: 0.9 }, { day, n: 15, ok: 0.6, at: 5 }]);
  assert.equal(tip(learner(), history(long), 'tired').action.route, '/review?n=15');

  const bursts = history([{ day: 12, n: 60, ok: 0.8 }, { day: 6, n: 70, ok: 0.8 }, { day: 1, n: 60, ok: 0.8 }]);
  assert.match(tip(learner(), bursts, 'steady').text, /3 أيام/);
});

test('المدرّب: الفرق لازم يكون أكبر من الصدفة', () => {
  assert.equal(clearGap({ n: 5, ok: 1 }, { n: 50, ok: 45 }), 0, 'عينة صغيرة');
  assert.equal(clearGap({ n: 14, ok: 11 }, { n: 14, ok: 13 }), 0, 'فرق ممكن صدفة');
  assert.ok(clearGap({ n: 60, ok: 36 }, { n: 60, ok: 54 }) > 0.29);
  // متعلّم دقته ثابتة 80% في كل شيء: نادراً ما يطلع له نمط وهمي
  let wrong = 0;
  for (let k = 0; k < 400; k++) {
    const logs = [];
    for (let d = 1; d <= 14; d++) for (let i = 0; i < 24; i++) {
      const at = new Date(NOW - d * DAY); at.setHours(d % 2 ? 9 : 21, 0, 0, 0);
      logs.push({ t: at.getTime() + i * 12000, id: 'apple|n', ty: ['en2ar', 'listen', 'cloze', 'ar2en', 'spell'][i % 5], ok: Math.random() < 0.8 ? 1 : 0, ms: 1200 + Math.random() * 6000, el: 3, r: 0.9 });
    }
    logs.sort((a, b) => a.t - b.t);
    if (tips(learner(), logs).some((t) => ['gap', 'rush', 'hour', 'tired'].includes(t.kind))) wrong += 1;
  }
  assert.ok(wrong <= 62, `نمط وهمي في ${wrong / 4}%`); // المتوقع 8% تقريباً
});

test('التقرير: ثلاث نصايح بالكثير، ومتابعة نصايح التقرير السابق', () => {
  const s = learner();
  const before = history([...days(8, 14, { n: 10, ok: 0.9 }), ...days(8, 14, { n: 8, ok: 0.5, ty: 'listen', at: 10 })]);
  const weekAgo = NOW - 7 * DAY;
  const old = { id: 'r0', createdAt: weekAgo, tips: analyze(s, before, weekAgo).recommendations.slice(0, 3) };
  assert.equal(old.tips[0].key, 'gap:listen');
  s.reports = [old];
  const good = [...before, ...history(days(1, 6, { n: 8, ok: 0.85, ty: 'listen' }))];
  const f = followUp(s, good, NOW);
  assert.equal(f.items[0].state, 'better');
  assert.match(f.items[0].text, /من 50% إلى 8\d%/);
  assert.equal(followUp(s, [...before, ...history(days(1, 6, { n: 8, ok: 0.5, ty: 'listen' }))], NOW).items[0].state, 'same');
  assert.equal(followUp(s, before, NOW).items[0].state, 'wait');
  s.reports[0].createdAt = NOW - DAY;
  assert.equal(followUp(s, good, NOW), null, 'تقرير أمس بدري عليه');

  const r = buildProgressReport(learner(), good, { days: 7, kind: 'manual' });
  assert.ok(r.tips.length >= 1 && r.tips.length <= 3 && r.metrics.length === 4);
  assert.ok(JSON.stringify(r).length < 9000);
});

test('التقرير: الدقة مقارنة بالأسبوع اللي قبله، والتوقّع من السرعة الفعلية', () => {
  const s = learner({ level: 'A2' });
  for (let i = 0; i < 14; i++) s.stats.daily[addDays(today(), -i)] = { answers: 20, correct: i < 7 ? 18 : 14, newWords: 5, ms: 60000, points: 0, sessions: 1 };
  assert.equal(buildProgressReport(s, [], { days: 7 }).metrics[1].sub, 'أعلى بـ 20 من اللي قبله');
  const f = forecast(s);
  const words = levelUnits('A2').reduce((n, u) => n + u.ids.length, 0);
  assert.deepEqual([f.left, f.perDay, f.days], [words, 5, Math.ceil(words / 5)]);
  assert.match(forecastText(f), /A2/);
  s.stats.daily = { [today()]: { answers: 5, newWords: 5 } };
  assert.equal(forecast(s), null, 'يوم واحد لا يكفي للتوقّع');
});

test('مدة بالعربي الصحيح', () => {
  assert.deepEqual([1, 2, 5, 14, 21, 90, 60].map(arSpan), ['يوم', 'يومين', '5 أيام', 'أسبوعين', '3 أسابيع', '3 أشهر', '9 أسابيع']);
});

test('دفتر الأخطاء: ترجع بعد يوم ثم 3 ثم 7 ثم 21، والغلط يعيدها من البداية', () => {
  const s = createInitialState();
  const be = lessonById('be');
  addGrammarMistake(s, be, 0, 0, '2027-01-01');
  const [m] = s.mistakes;
  assert.deepEqual([m.due, dueMistakes(s, '2027-01-01').length, dueMistakes(s, '2027-01-02').length], ['2027-01-02', 0, 1]);
  assert.deepEqual([mistakeText(m).said, mistakeText(m).better], ['She am my sister.', 'She is my sister.']);
  answerMistake(s, m.id, true, '2027-01-01');
  assert.equal(m.box, 0, 'الصح قبل موعده تمرين فقط');
  answerMistake(s, m.id, true, '2027-01-02'); assert.equal(m.due, '2027-01-05');
  answerMistake(s, m.id, true, '2027-01-05'); assert.equal(m.due, '2027-01-12');
  answerMistake(s, m.id, false, '2027-01-12'); assert.deepEqual([m.box, m.due], [0, '2027-01-13']);
  for (const d of ['2027-01-13', '2027-01-16', '2027-01-23', '2027-02-13']) answerMistake(s, m.id, true, d);
  assert.ok(m.done && !openMistakes(s).length);
  addGrammarMistake(s, be, 0, 2, '2027-03-01'); // غلط فيها مرة ثانية بعد ما ضبطها
  assert.deepEqual([s.mistakes.length, s.mistakes[0].n, s.mistakes[0].done], [1, 2, false]);
});

test('دفتر الأخطاء: تصحيح الكلام يُحفظ، والترقيم والحروف الكبيرة ليست أخطاء', () => {
  const s = createInitialState();
  assert.equal(addTalkMistake(s, { said: 'i went home', better: 'I went home.' }), null);
  assert.equal(addTalkMistake(s, { said: '', better: 'I went home.' }), null);
  assert.ok(addTalkMistake(s, { said: 'I goed home', better: 'I went home.', note: 'الماضي من go هو went', topic: 'يومك' }));
  addTalkMistake(s, { said: 'I go home yesterday', better: 'I went home' });
  assert.equal(s.mistakes.length, 1, 'نفس التصحيح مرة وحدة');
  for (let i = 0; i < 230; i++) addTalkMistake(s, { said: `I has ${i} book`, better: `I have ${i} books` });
  assert.equal(s.mistakes.length, 200);
  // درس تغيّر وسؤاله انحذف: تختفي الغلطة بهدوء
  s.mistakes.unshift({ id: 'g:gone:9', src: 'grammar', lesson: 'gone', q: 9, pick: 0, due: today(), box: 0, n: 1 });
  assert.ok(!openMistakes(s).some((m) => m.lesson === 'gone'));
});

test('دفتر الأخطاء: يدخل جلسة المراجعة بين الكلمات، وتمرين الدفتر', () => {
  const s = createInitialState();
  const yesterday = addDays(today(), -1);
  GRAMMAR.slice(0, 6).forEach((l) => addGrammarMistake(s, l, 0, (l.quiz[0][2] + 1) % 3, yesterday));
  const { queue, fixCount } = buildQueue(s);
  assert.deepEqual([fixCount, queue.filter((q) => q.mistake).length, sessionMistakes(s).length], [4, 4, 4]);
  assert.ok(!queue[0].mistake && queue[3].mistake);
  assert.equal(buildQueue(s, { mode: 'extra' }).queue.filter((q) => q.mistake).length, 0);
  assert.equal(buildQueue(s, { mode: 'mistakes' }).queue.length, 6);
  addGrammarMistake(s, GRAMMAR[9], 1, 0);
  assert.equal(practiceMistakes(s).at(-1).lesson, GRAMMAR[9].id, 'غير المستحق في الآخر');
  s.cards = {}; s.profile.dailyNew = 0;
  assert.equal(buildQueue(s).queue.length, 4, 'حتى لو ما فيه كلمات');
});

test('جمل القواعد كاملة: كل خيار يعطي جملة سليمة الشكل', () => {
  for (const l of GRAMMAR) for (const q of l.quiz) q[1].forEach((_, i) => {
    const s = filledSentence(q, i);
    assert.ok(!/_|—\s|\s{2}|^\s| '\w/.test(s) && /^[^a-z]/.test(s), `${l.id}: ${s}`);
  });
  assert.equal(filledSentence(['___ children need sleep.', ['The', 'A', '—'], 2], 2), 'Children need sleep.');
});

test('تمرين المهارة: نوع واحد من كلماتك، وجلسة قصيرة بعدد محدد', () => {
  const s = createInitialState();
  const ids = levelUnits('A1').slice(0, 3).flatMap((u) => u.ids);
  ids.forEach((id) => processAnswer(s, { id, type: 'en2ar', correct: true, ms: 3000, now: NOW - 5 * DAY }));
  for (const type of ['listen', 'spell', 'cloze', 'ar2en']) {
    const { queue } = buildQueue(s, { mode: 'focus', type });
    assert.ok(queue.length === 12 && queue.every((q) => q.type === type), type);
  }
  assert.equal(buildQueue(s, { max: 15 }).queue.length, 15);
  s.stats.confusions = { [`${ids[0]}>${ids[1]}`]: 3, [`${ids[2]}>${ids[3]}`]: 1 };
  const pair = buildQueue(s, { mode: 'focus', type: 'confusion' }).queue;
  assert.deepEqual([pair.length, new Set(pair.map((q) => q.id)).size], [4, 2]);
  assert.equal(buildQueue(createInitialState(), { mode: 'focus', type: 'listen' }).queue.length, 0);
  assert.equal(processAnswer(s, { id: ids[0], type: 'en2ar', correct: false, ms: 500, skipped: true }).log.sk, 1);
});

test('الصق أي نص: التنظيف والعنوان', () => {
  const { text, words } = cleanPaste('Hello  “world” 😀 https://x.com/abc?d=1 @someone\nI love #coffee so much\n\n\nSecond part, it’s here. me@mail.com');
  assert.deepEqual(text, ['Hello "world" 😀\nI love coffee so much', "Second part, it's here."]);
  assert.equal(words, 11);
  assert.equal(cleanPaste('مرحبا بالعالم').words, 0);
  assert.equal(cleanPaste('').words, 0);
  assert.ok(cleanPaste('word '.repeat(9000)).text[0].length <= 12000);
  assert.equal(pasteTitle(['"I have been thinking about this for a very long time, honestly.']), 'I have been thinking about this for…');
  assert.equal(pasteTitle(['Just do it']), 'Just do it');
});

test('الصق أي نص: كم تعرف، والاختصارات والكلمات المركّبة', () => {
  const s = createInitialState();
  s.profile.level = 'B1';
  const cov = coverage({ text: ["She'll drink coffee with Omar.\nHe wouldn't like the well-known unprecedented phenomenon"] }, s);
  assert.ok(cov.unknown.includes('unprecedented') && cov.unknown.includes('phenomenon'));
  assert.ok(!cov.unknown.some((w) => /she|omar|wouldn|well|coffee|drink/.test(w)), cov.unknown.join());
  assert.ok(isKnown("McDonald's", s) && !isKnown("phenomenon's", s));
  const seen = new Set();
  for (const [w, pos, ar] of SLANG) {
    assert.ok(w === w.toLowerCase() && pos && /[\u0600-\u06FF]/.test(ar) && !seen.has(w), w);
    seen.add(w);
  }
});

test('Gemini: شرح التقرير يرسل الأرقام بدون الاسم، ومعاني الكلمات تُفحص', () => {
  const s = learner();
  s.profile.name = 'اسمي السري';
  s.stats.daily[today()] = { answers: 30, correct: 24, newWords: 4, ms: 90000 };
  const { system, user } = explainPrompt(buildProgressReport(s, [], { days: 7 }), { level: 'A2' });
  assert.ok(!`${system}${user}`.includes('السري') && user.includes('80%'));
  assert.deepEqual(normalizeExplain('```json\n{"text":"تمام","plan":["أ","ب","ج","د"]}\n```'), { text: 'تمام', plan: ['أ', 'ب', 'ج'] });
  assert.equal(normalizeExplain('xx'), null);
  assert.match(glossPrompt({ words: ['yeet'], text: 'yeet it' }).user, /yeet/);
  assert.deepEqual(normalizeGloss('{"words":[{"token":"Yeeted","w":"yeet","pos":"v","ar":"يرمي بقوة"},{"token":"other","w":"x","pos":"n","ar":"شيء"},{"token":"yeeted","w":"<b>","pos":"v","ar":"س"}]}', ['yeeted']),
    [{ token: 'yeeted', w: 'yeet', pos: 'v', ar: 'يرمي بقوة' }]);
});

test('تقدّم قديم يفتح عادي: الحقول الجديدة تُضاف والتقارير القديمة تبقى', () => {
  const old = createInitialState();
  delete old.mistakes; delete old.pastes;
  old.reports = [{ id: 'x', kind: 'weekly', createdAt: NOW - 7 * DAY, recs: [{ kind: 'skill', text: 'نصيحة قديمة' }] }];
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.deepEqual([s.mistakes, s.pastes], [[], []]);
  assert.equal(followUp(s, history([{ day: 1, n: 80, ok: 0.8 }]), NOW), null);
  assert.equal(dayKey(NOW), today());
});
