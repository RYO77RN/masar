// أشهر 3000 كلمة: القائمة كاملة ومسجّلة، والخطوات مفتوحة، والتقدّم والاختبار محسوبان صح.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import LINES from '../src/data/top3000.js';
import { lexicon } from '../src/data/lexicon.js';
import { levelUnits, isWordOpen, unitOf } from '../src/engine/path.js';
import { LEVEL_IDS } from '../src/data/levels.js';
import { TOP_STEPS, TOP_SIZE, topStep, nextStep, currentStep, stepProgress, topProgress, stepSample, stepTest, finishStep, isStepDone } from '../src/engine/top.js';
import { buildQueue } from '../src/engine/session.js';
import { createInitialState, migrate } from '../src/core/schema.js';
import { voiceKey } from '../src/services/voiceKey.js';
import { TOP, ECONOMY } from '../src/config.js';

lexicon.init([]);
const study = (s, ids) => { for (const id of ids) s.cards[id] = { s: 3, d: 5, reps: 2, lapses: 0, last: Date.now(), due: Date.now() + 9e8, state: 'review' }; };

test('3000 كلمة بالضبط بدون تكرار، 30 خطوة × 100، وكل كلمة لها معنى ومثال', () => {
  assert.equal(TOP_SIZE, 3000);
  assert.deepEqual(TOP_STEPS.map((s) => s.ids.length), Array(30).fill(100));
  const ids = TOP_STEPS.flatMap((s) => s.ids);
  assert.equal(new Set(ids).size, 3000);
  for (const id of ids) { const e = lexicon.get(id); assert.ok(e?.ar && e.ex, id); }
  assert.ok(LINES[0].startsWith('the|det, be|v'));
  for (const s of TOP_STEPS) assert.ok(stepSample(s).length >= 2 && stepSample(s).join(', ').length <= 17, s.id);
});

test('الكلمات المضافة للقسم كلها فيه، وما دخلت مستوى ولا وحدة', () => {
  const inList = new Set(TOP_STEPS.flatMap((s) => s.ids));
  const extra = lexicon.all().filter((e) => e.source === 'top');
  assert.ok(extra.length > 100);
  for (const e of extra) { assert.ok(inList.has(e.id), e.id); assert.equal(unitOf(e.id), null, e.id); }
  for (const l of LEVEL_IDS) assert.equal(lexicon.byLevel(l).length, levelUnits(l).reduce((n, u) => n + u.ids.length, 0), l);
});

test('نطق كلمات كل خطوة في ملف واحد', () => {
  const dir = new URL('../assets/voice/', import.meta.url);
  const meta = JSON.parse(readFileSync(new URL('index.json', dir)));
  const buf = readFileSync(new URL(meta.index, dir));
  const where = new Map();
  let p = 0;
  for (const [file, count] of meta.packs) for (let i = 0; i < count; i++, p += 9) where.set(buf.readUIntBE(p, 6), file.split('.')[0]);
  for (const s of TOP_STEPS) {
    const pack = `t-${String(s.n).padStart(2, '0')}`;
    for (const id of s.ids) {
      const at = where.get(voiceKey(`${id.split('|')[0]}#top`) % 2 ** 48);
      assert.ok(at === pack || (id === 'may|n' && at), `${id}: ${at}`); // may لها نطق واحد لمعنييها
    }
  }
});

test('كل الخطوات مفتوحة لأي مستوى، وجلستها من كلماتها فقط', () => {
  const s = createInitialState();
  const last = topStep('top-30');
  const { queue, newCount } = buildQueue(s, { mode: 'unit', unit: last });
  assert.equal(newCount, TOP.lesson);
  assert.deepEqual(queue.map((q) => q.id), last.ids.slice(0, TOP.lesson));
  assert.equal(nextStep(last), null);
  assert.equal(topStep('top-31'), null);
  for (const e of lexicon.all().filter((x) => x.source === 'top')) assert.ok(isWordOpen(s, e.id));
});

test('التقدّم: اللي تعلّمته في أي مكان محسوب، والاختبار الناجح يكمل الخطوة', () => {
  const s = createInitialState();
  const [one, two] = TOP_STEPS;
  study(s, one.ids.slice(0, 40));
  study(s, two.ids.slice(0, 5));
  assert.deepEqual(topProgress(s), { words: 45, steps: 0 });
  assert.equal(currentStep(s), one);

  const items = stepTest(s, one);
  assert.equal(items.length, TOP.test);
  assert.equal(new Set(items.map((x) => x.entry.id)).size, TOP.test);
  assert.ok(items.every((x) => one.ids.includes(x.entry.id)));

  const before = s.economy.points;
  assert.equal(finishStep(s, one, 15, 20).passed, false);
  assert.equal(isStepDone(s, one), false);
  const res = finishStep(s, one, 16, 20);
  assert.ok(res.passed && res.next === two && res.points === 0); // تجاوزها باختبار بدون ما يدرسها
  assert.equal(s.economy.points, before);
  assert.deepEqual(topProgress(s), { words: 105, steps: 1 });
  assert.equal(stepProgress(s, one).ratio, 1);
  assert.equal(currentStep(s), two);
  assert.deepEqual(s.path.done, {});

  study(s, two.ids);
  assert.equal(finishStep(s, two, 20, 20).points, ECONOMY.earn.topStep);
  assert.equal(finishStep(s, two, 20, 20).points, 0);
  assert.equal(finishStep(s, two, 17, 20).passed, true);
  assert.equal(s.top.done['top-2'].score, 1);
});

test('حساب قديم بدون بيانات القسم يفتح بدون مشكلة', () => {
  const old = createInitialState();
  delete old.top;
  const s = migrate(old);
  assert.deepEqual(s.top, { done: {} });
  assert.equal(currentStep(s), TOP_STEPS[0]);
});
