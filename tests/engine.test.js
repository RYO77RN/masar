// اختبارات المحرك (تعمل في Node بدون متصفح):  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { FSRS, Grade } from '../src/engine/fsrs.js';
import { createInitialState } from '../src/core/schema.js';
import { lexicon, findInSentence, lemmaCandidates } from '../src/data/lexicon.js';
import { buildQueue, processAnswer, gradeFromAnswer } from '../src/engine/session.js';
import { checkDailyGoal, dailyCheck, buyFreeze } from '../src/engine/economy.js';
import { analyze, calibrate } from '../src/engine/analytics.js';
import { checkSpelling, buildQuestion, sharesMeaning } from '../src/engine/questions.js';
import { buildProgressReport } from '../src/engine/reports.js';
import { addDays } from '../src/core/date.js';
import { STORIES } from '../src/data/stories.js';
import { coverage, properNames } from '../src/engine/reading.js';
import { DIALOGUES } from '../src/data/dialogues.js';
import { speakerName, fillName, starsFor, dialogueReward, speechMatch } from '../src/engine/dialogue.js';
import { sentenceFits, sentenceTiles, scrambleTiles } from '../src/engine/sentence.js';
import { LEVEL_IDS } from '../src/data/levels.js';
import { shuffle } from '../src/core/util.js';

const DAY = 86400000;
lexicon.init([]);

test('FSRS: R(S,S) = 90% والفاصل = الثبات عند هدف 90%', () => {
  const f = new FSRS();
  for (const s of [0.5, 3, 20, 100]) {
    assert.ok(Math.abs(f.retrievability(s, s) - 0.9) < 1e-9);
    assert.ok(Math.abs(f.intervalDays(s) - Math.min(s, 365)) < 1e-6);
  }
});

test('FSRS: Good يزيد الثبات، Again ينقصه، والصعوبة بين 1 و10', () => {
  const f = new FSRS();
  const t0 = Date.UTC(2026, 0, 1);
  let { card } = f.review({}, Grade.Good, t0);
  assert.equal(card.reps, 1);
  const s1 = card.s;
  ({ card } = f.review(card, Grade.Good, card.due));
  assert.ok(card.s > s1, 'Good بعد الموعد يزيد الثبات');
  const s2 = card.s;
  ({ card } = f.review(card, Grade.Again, card.due));
  assert.ok(card.s < s2, 'Again ينقص الثبات');
  assert.equal(card.lapses, 1);
  assert.ok(card.d >= 1 && card.d <= 10);
  assert.ok(card.due - card.last < DAY, 'الكلمة المنسية ترجع في نفس اليوم');
});

test('FSRS: Easy > Good > Hard في الثبات الأولي', () => {
  const f = new FSRS();
  const s = (g) => f.review({}, g, 0).card.s;
  assert.ok(s(Grade.Easy) > s(Grade.Good) && s(Grade.Good) > s(Grade.Hard) && s(Grade.Hard) > s(Grade.Again));
});

test('المعجم: كل المستويات فيها كلمات، ولا تكرار، ولكل كلمة معنى', () => {
  for (const l of ['A1', 'A2', 'B1', 'B2', 'C1']) assert.ok(lexicon.levels[l].length >= 80, l);
  const ids = lexicon.all().map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const e of lexicon.all()) assert.ok(e.ar && e.w, e.id);
});

test('أسئلة الفراغ: معظم الأمثلة تحتوي الكلمة', () => {
  const all = lexicon.all();
  const ok = all.filter((e) => findInSentence(e.w, e.ex)).length;
  assert.ok(ok / all.length > 0.9, `${ok}/${all.length}`);
  assert.equal(findInSentence('study', 'She studies hard.').form, 'studies');
  assert.equal(findInSentence('stop', 'He stopped.').form, 'stopped');
  assert.equal(findInSentence('get rid of', 'I got rid of it.').form, 'got rid of');
  assert.equal(findInSentence('break off', 'They broke off the talks.').form, 'broke off');
});

test('الاشتقاق: running → run, cities → city', () => {
  assert.ok(lemmaCandidates('running').includes('run'));
  assert.ok(lemmaCandidates('cities').includes('city'));
  assert.equal(lexicon.lookup('Visited')?.w, 'visit');
  for (const [t, w] of [['saw', 'see'], ['spoke', 'speak'], ['broke', 'break'], ['worn', 'wear'], ['bent', 'bend'], ['faded', 'fade'], ['covered', 'cover']]) assert.equal(lexicon.lookup(t)?.w, w);
  assert.equal(lexicon.lookup('Quokkas')?.w ?? null, null); // ليست في المعجم
  assert.equal(lexicon.lookup('eyes').w, 'eye');
  // الشاذ: took → take, children → child، والمنتظم يفوز عند الالتباس (leaves → leave)
  assert.equal(lexicon.lookup('took').w, 'take');
  assert.equal(lexicon.lookup('children').w, 'child');
  assert.equal(lexicon.lookup('leaves').w, 'leave');
});

test('كل تصريف يرجع لأصله الصحيح، لا لكلمة تشبهه', () => {
  const base = (t, near) => lexicon.lookup(t, near)?.w ?? null;
  for (const [t, w] of Object.entries({
    cares: 'care', wages: 'wage', toes: 'toe', hoped: 'hope', hopping: 'hop', hated: 'hate', stared: 'stare', robes: 'robe', dying: 'die', lying: 'lie', 'child\'s': 'child', "children's": 'child',
    happier: 'happy', bigger: 'big', finest: 'fine', incredibly: 'incredible', possibly: 'possibly', happily: 'happy', fantastically: 'fantastic', rose: 'rise', lay: 'lie', thoughts: 'thought', shown: 'show', geese: 'goose', firemen: 'fireman',
    colors: 'colour', realised: 'realize', theater: 'theatre', gray: 'grey', till: 'until', master: 'master', revolver: 'revolver',
  })) assert.equal(base(t), w, t);
  for (const t of ['James', 'Peter', 'sprung', 'mine']) assert.equal(base(t), null, t); // ليست jam ولا pet ولا الربيع ولا المنجم
  // الجارة تحدد المعنى
  assert.equal(base('rose', { prev: 'red' }), 'rose');
  assert.equal(base('mine', { prev: 'the' }), 'mine');
  assert.equal(base('gave', { next: 'up' }), 'give up');
  assert.equal(base('dressing', { next: 'gown' }), 'dressing gown');
  assert.equal(base('stops', { prev: 'bus' }), 'stop');
});

test('القصص: أسماء الأعلام تُعرف حتى في بداية الجملة', () => {
  const st = STORIES.find((x) => x.id === 'a1-where-is-max');
  const names = properNames(st);
  assert.ok(names.has('mia') && names.has('max'), [...names].join(','));
  assert.ok(!names.has('the') && !names.has('let'));
  const cov = coverage(st, { cards: {}, profile: { level: 'B1' } });
  assert.ok(cov.ratio >= 0.98, `${cov.ratio}`);
});

test('المعجم الموسّع: كل الأمثلة تحتوي الكلمة، ولا تكرار في الكتابة', () => {
  assert.ok(lexicon.size > 10000, `${lexicon.size}`);
  const spellings = lexicon.all().map((e) => e.w.toLowerCase());
  assert.deepEqual(spellings.filter((w, i) => spellings.indexOf(w) !== i), ['may']); // قد، وشهر مايو
  for (const e of lexicon.all()) assert.ok(findInSentence(e.w, e.ex), `${e.id}: ${e.ex}`);
});

test('المترادفات: لا تظهر كخيارات معاً، وكتابة المرادف لا تُحسب كلمة الهدف', () => {
  const fast = lexicon.get('fast|adj');
  const quick = lexicon.get('quick|adj');
  assert.ok(sharesMeaning(fast, quick));
  assert.ok(!sharesMeaning(fast, lexicon.get('slow|adj')));
  assert.ok(sharesMeaning(lexicon.get('film|n'), lexicon.get('movie|n')));
  for (let i = 0; i < 30; i++) {
    const q = buildQuestion(fast, 'ar2en');
    assert.ok(q.options.every((o) => o.id === fast.id || !sharesMeaning(lexicon.get(o.id), fast)));
  }
  assert.equal(checkSpelling('quick', 'fast').correct, false);
});

test('الجلسة: كلمات جديدة بقدر الهدف اليومي، ثم مراجعة', () => {
  const s = createInitialState();
  s.profile.onboarded = true;
  const { queue, newCount } = buildQueue(s);
  assert.equal(newCount, s.profile.dailyNew);
  assert.ok(queue.every((q) => q.isNew));
  const id = queue[0].id;
  const r = processAnswer(s, { id, type: 'en2ar', correct: true, ms: 2500 });
  assert.equal(r.grade, Grade.Good);
  assert.equal(s.cards[id].reps, 1);
  assert.equal(s.stats.skills.en2ar.n, 1);
  // بعد الموعد تصبح مستحقة
  const later = buildQueue(s, { now: s.cards[id].due + 1000 });
  assert.ok(later.queue.some((q) => q.id === id && !q.isNew));
});

test('التقييم التلقائي من الإجابة', () => {
  assert.equal(gradeFromAnswer({ correct: false, ms: 1000, type: 'en2ar' }), Grade.Again);
  assert.equal(gradeFromAnswer({ correct: true, ms: 1000, type: 'en2ar', hintUsed: true }), Grade.Hard);
  assert.equal(gradeFromAnswer({ correct: true, ms: 20000, type: 'en2ar' }), Grade.Hard);
  assert.equal(gradeFromAnswer({ correct: true, ms: 2000, type: 'spell' }), Grade.Easy);
});

test('الإملاء: يتسامح مع خطأ حرف واحد في الكلمات الطويلة فقط', () => {
  assert.deepEqual(checkSpelling('Beautifull', 'beautiful'), { correct: true, typo: true });
  assert.deepEqual(checkSpelling('cat', 'cat'), { correct: true, typo: false });
  assert.equal(checkSpelling('cut', 'cat').correct, false);
});

test('الستريك: يزيد يومياً، والتجميد يحميه، وبدونه ينقطع', () => {
  const s = createInitialState();
  const d1 = '2026-03-01';
  s.stats.daily[d1] = { answers: 25 };
  assert.equal(checkDailyGoal(s, d1).streak, 1);
  assert.equal(checkDailyGoal(s, d1), null, 'مرة واحدة يومياً');
  const d2 = addDays(d1, 1);
  s.stats.daily[d2] = { answers: 30 };
  assert.equal(checkDailyGoal(s, d2).streak, 2);
  // فوّت يوماً مع تجميد
  s.economy.points = 500;
  assert.ok(buyFreeze(s).ok);
  const d4 = addDays(d2, 2);
  const ev = dailyCheck(s, d4);
  assert.equal(ev[0].kind, 'freeze');
  s.stats.daily[d4] = { answers: 20 };
  assert.equal(checkDailyGoal(s, d4).streak, 3);
  // فوّت يومين بدون تجميد
  const d7 = addDays(d4, 3);
  assert.equal(dailyCheck(s, d7)[0].kind, 'lost');
  assert.equal(s.economy.streak, 0);
});

test('التحليل والتقرير: يكتشف المهارة الضعيفة والكلمات العنيدة', () => {
  const s = createInitialState();
  const ids = lexicon.levels.A1.slice(0, 12);
  let t = Date.UTC(2026, 0, 1);
  for (let i = 0; i < 12; i++) {
    for (const id of ids) {
      processAnswer(s, { id, type: 'listen', correct: i % 2 === 0, ms: 3000, now: t });
      processAnswer(s, { id, type: 'en2ar', correct: true, ms: 3000, now: t + 1000 });
    }
    t += 2 * DAY;
  }
  const a = analyze(s, [], t);
  assert.equal(a.reliableSkills[0].key, 'listen');
  assert.ok(a.recommendations.some((r) => r.kind === 'skill'));
  const rep = buildProgressReport(s, [], { days: 7 });
  assert.ok(rep.metrics.length === 4 && rep.summary && rep.tips.length);
});

test('المعايرة: ذاكرة أضعف من المتوقع ← فواصل أقصر', () => {
  const s = createInitialState();
  const logs = Array.from({ length: 60 }, (_, i) => ({ el: 3, r: 0.9, ok: i % 2 }));
  calibrate(s, logs);
  assert.ok(s.engine.intervalMod < 1);
});

test('القصص: أسئلة صالحة ومعجم لكل قصة', () => {
  for (const st of STORIES) {
    assert.ok(st.text.length && st.glossary.length, st.id);
    for (const q of st.questions) assert.ok(q.answer >= 0 && q.answer < q.options.length, st.id);
  }
});

test('المحادثات: شكل صحيح، رد صحيح في كل دور، وشرح لكل خطأ', () => {
  const ids = new Set();
  for (const d of DIALOGUES) {
    assert.ok(!ids.has(d.id), `مكرر: ${d.id}`); ids.add(d.id);
    assert.ok(LEVEL_IDS.includes(d.level), d.id);
    assert.ok(d.title && d.titleAr && d.sceneAr && d.goalAr && d.partner && d.end?.them, d.id);
    assert.ok(d.turns.length >= 4, d.id);
    for (const t of d.turns) {
      assert.ok(t.them && t.ar && t.options.length >= 2, `${d.id}: ${t.them}`);
      assert.ok(t.options.some((o) => o.ok), `${d.id}: لا يوجد رد صحيح في «${t.them}»`);
      for (const o of t.options) {
        assert.ok(o.en, d.id);
        if (!o.ok) assert.ok(o.why && /[؀-ۿ]/.test(o.why), `${d.id}: «${o.en}» بلا شرح`);
      }
      assert.equal(new Set(t.options.map((o) => o.en)).size, t.options.length, `${d.id}: خيارات مكررة`);
    }
    for (const w of d.words) assert.ok(lexicon.lookup(w), `${d.id}: «${w}» ليست في المعجم`);
  }
  for (const lv of LEVEL_IDS) assert.ok(DIALOGUES.some((d) => d.level === lv), `لا محادثة في ${lv}`);
});

test('المحادثات: الاسم، النجوم، النقاط، ومطابقة النطق', () => {
  assert.equal(speakerName('Faisal Ali'), 'Faisal');
  assert.equal(speakerName('فيصل'), 'Omar'); // الاسم العربي لا يُدمج في جملة إنجليزية
  assert.equal(fillName('My name is {name}.', 'Sara'), 'My name is Sara.');
  assert.deepEqual([0, 1, 2, 3, 6].map(starsFor), [3, 2, 2, 1, 1]);
  // أول مرة: 10 + 5 لكل نجمة، والإعادة فقط على النجوم الجديدة
  assert.equal(dialogueReward(undefined, 3), 25);
  assert.equal(dialogueReward(undefined, 1), 15);
  assert.equal(dialogueReward({ done: 1, best: 1 }, 3), 10);
  assert.equal(dialogueReward({ done: 2, best: 3 }, 3), 0);
  // النطق: الاختصارات وعلامات الترقيم لا تؤثر
  assert.equal(speechMatch("I'm from Saudi Arabia. And you?", 'I am from Saudi Arabia and you'), 1);
  assert.ok(speechMatch('Can I pay by card?', 'can I pay by car') >= 0.7);
  assert.ok(speechMatch('Can I pay by card?', 'hello there') < 0.3);
});

test('رتّب الجملة: اختيار الجمل، والتقسيم، والخلط', () => {
  assert.ok(sentenceFits('My father works in a bank.'));
  assert.ok(!sentenceFits('Hello! My name is Sara.'));       // جملتان
  assert.ok(!sentenceFits('Go.'));                            // قصيرة
  assert.ok(!sentenceFits('"Look!" she said to me today.'));  // اقتباس
  assert.deepEqual(sentenceTiles('My father works in a bank.'), { words: ['my', 'father', 'works', 'in', 'a', 'bank'], end: '.' });
  assert.equal(sentenceTiles('I live near the park.').words[0], 'I');
  assert.equal(sentenceTiles('Riyadh is a big city.').words[0], 'Riyadh'); // اسم علم يبقى بحرف كبير
  assert.equal(sentenceTiles('English is a useful language.').words[0], 'English');
  assert.equal(sentenceTiles('Let us watch a film tonight.').words[0], 'let');
  assert.ok(!sentenceFits('Zorblat is very old today.'));     // أول كلمة مجهولة: لا نعرف هل نصغّرها
  assert.deepEqual(sentenceTiles('Yes, I can help you.').words, ['yes,', 'I', 'can', 'help', 'you']);
  const w = ['we', 'can', 'walk', 'there'];
  for (let i = 0; i < 20; i++) assert.ok(scrambleTiles(w, shuffle).some((t, k) => t.w !== w[k]));
  // كل كلمة في الأمثلة المناسبة يمكن ترتيبها (لا كلمات فارغة)
  const fit = LEVEL_IDS.flatMap((l) => lexicon.byLevel(l)).filter((e) => sentenceFits(e.ex));
  assert.ok(fit.length > 1500, `${fit.length}`);
  for (const e of fit) assert.ok(sentenceTiles(e.ex).words.every(Boolean), e.ex);
});
