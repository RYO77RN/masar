// اختبارات المسار (الوحدات، الاختبارات، ما ينفتح ومتى) ومنطق الألعاب
import { test } from 'node:test';
import assert from 'node:assert/strict';
import UNITS from '../src/data/units.js';
import { lexicon } from '../src/data/lexicon.js';
import { LEVEL_IDS } from '../src/data/levels.js';
import { GRAMMAR } from '../src/data/grammar/index.js';
import { PATH, ECONOMY } from '../src/config.js';
import { createInitialState } from '../src/core/schema.js';
import { buildQueue } from '../src/engine/session.js';
import {
  levelUnits, unitById, unitOf, unitStatus, currentUnit, nextNew, unitTest, levelTest, passed, needed, finishUnit, finishLevel,
  setLevel, placement, coreWords, isWordOpen, isLevelOpen, openWords, testReady, levelTestReady, unitProgress,
} from '../src/engine/path.js';
import { wordGrid, lineBetween, lookAlikes, truthCard } from '../src/engine/gameLogic.js';
import { sharesMeaning } from '../src/engine/questions.js';

lexicon.init([]);
const AR = /[\u0600-\u06ff]/;
const fresh = (level = 'A1') => { const s = createInitialState(); s.profile.level = level; return s; };
const learn = (s, ids) => ids.forEach((id) => { s.cards[id] = { ...(s.cards[id] || {}), reps: 1, due: 0, lapses: 0, fails: 0 }; });

test('كل كلمة في المعجم داخل وحدة واحدة بالضبط، ومن نفس مستواها', () => {
  const at = new Map();
  for (const l of LEVEL_IDS) {
    for (const [title, words] of UNITS[l]) {
      assert.ok(AR.test(title), title);
      const ids = words.split(', ');
      assert.ok(ids.length >= 8 && ids.length <= 26, `${l} ${title}: ${ids.length}`);
      for (const id of ids) {
        assert.ok(!at.has(id), `مكررة: ${id}`);
        at.set(id, l);
        assert.equal(lexicon.get(id)?.level, l, id);
      }
    }
    assert.equal(new Set(UNITS[l].map((u) => u[0])).size, UNITS[l].length, `عناوين مكررة في ${l}`);
  }
  // كلمات «أشهر 3000» الإضافية لها قسمها، وليست من المسار
  for (const e of lexicon.all().filter((x) => x.source !== 'top')) assert.ok(at.has(e.id), `بلا وحدة: ${e.id}. شغّل node tools/path/build-units.mjs`);
});

test('كل دروس القواعد موزّعة على الوحدات', () => {
  const ids = LEVEL_IDS.flatMap((l) => levelUnits(l).flatMap((u) => u.lessons || []));
  assert.deepEqual([...ids].sort(), GRAMMAR.map((g) => g.id).sort());
});

test('زيادة الكلمات لا تحرّك درساً ولا تصعّب تحديد المستوى: كلاهما من الوحدات الأولى', () => {
  assert.deepEqual(LEVEL_IDS.map((l) => coreWords(l).length), [829, 860, 1334, 1419, 1283]);
  for (const l of LEVEL_IDS) {
    const core = new Set(coreWords(l));
    for (const u of levelUnits(l)) if (u.lessons) assert.ok(core.has(lexicon.get(u.ids[0])), u.id);
  }
});

test('المبتدئ: وحدة واحدة مفتوحة، والكلمات الجديدة منها فقط حتى ينجح في اختبارها', () => {
  const s = fresh();
  const [u1, u2, u3] = levelUnits('A1');
  assert.deepEqual([u1, u2, u3].map((u) => unitStatus(s, u)), ['current', 'locked', 'locked']);
  assert.ok(isWordOpen(s, u1.ids[0]) && !isWordOpen(s, u2.ids[0]));
  assert.deepEqual(nextNew(s, 500), u1.ids);
  assert.deepEqual(buildQueue(s).queue.filter((q) => unitOf(q.id) !== u1), []);
  learn(s, u1.ids);
  assert.deepEqual(nextNew(s, 10), [], 'لا كلمات جديدة قبل الاختبار');
  assert.equal(testReady(s), u1);
  const r = finishUnit(s, u1, 9, 12);
  assert.ok(!r.passed && r.points === 0 && currentUnit(s) === u1, 'أقل من 80% لا يفتح');
  const before = s.economy.points;
  const ok = finishUnit(s, u1, 10, 12);
  assert.ok(ok.passed && ok.next === u2);
  assert.equal(s.economy.points - before, ECONOMY.earn.unitPass);
  assert.equal(currentUnit(s), u2);
  assert.equal(unitStatus(s, u3), 'locked');
  assert.deepEqual(nextNew(s, 3), u2.ids.slice(0, 3));
  finishUnit(s, u1, 12, 12);
  assert.equal(s.economy.points - before, ECONOMY.earn.unitPass, 'إعادة الاختبار لا تعطي نقاطاً ثانية');
  assert.equal(s.path.done[u1.id].score, 1);
});

test('الكلمات التي أضافها المتعلّم بنفسه تأتي قبل كلمات الوحدة', () => {
  const s = fresh();
  const other = levelUnits('B1')[0].ids[0];
  s.cards[other] = { queued: true, reps: 0 };
  assert.equal(nextNew(s, 2)[0], other);
  assert.ok(isWordOpen(s, other));
});

test('تجاوز وحدة بالاختبار ينفع، لكن بلا نقاط', () => {
  const s = fresh();
  const u1 = levelUnits('A1')[0];
  const before = s.economy.points;
  const r = finishUnit(s, u1, 12, 12);
  assert.ok(r.passed && r.skipped && s.path.done[u1.id].skip);
  assert.equal(s.economy.points, before);
});

test('آخر المستوى: اختبار المستوى يفتح التالي، والرسوب لا يفتحه', () => {
  const s = fresh();
  for (const u of levelUnits('A1')) { learn(s, u.ids); finishUnit(s, u, 12, 12); }
  assert.equal(currentUnit(s), null);
  assert.ok(levelTestReady(s) && !isLevelOpen(s, 'A2'));
  assert.deepEqual(nextNew(s, 5), []);
  assert.ok(!finishLevel(s, 'A1', 23, 30).passed);
  assert.equal(s.profile.level, 'A1');
  const before = s.economy.points;
  assert.ok(finishLevel(s, 'A1', 24, 30).passed);
  assert.equal(s.profile.level, 'A2');
  assert.equal(s.economy.points - before, ECONOMY.earn.levelPass);
  assert.equal(currentUnit(s), levelUnits('A2')[0]);
  assert.ok(isLevelOpen(s, 'A2') && !isLevelOpen(s, 'B1'));
});

test('متعلّم من نسخة سابقة: ما ضاع شيء، والرجوع لمستوى أسهل ما يقفل ما انفتح', () => {
  const s = fresh('B1');
  const b1 = levelUnits('B1');
  learn(s, [...b1[0].ids, ...b1[4].ids.slice(0, 5)]);
  assert.equal(testReady(s), b1[0], 'كلمات الوحدة الأولى محسوبة');
  assert.equal(unitProgress(s, b1[4]).learned, 5);
  assert.ok(b1[4].ids.slice(0, 5).every((id) => isWordOpen(s, id)));
  assert.equal(unitStatus(s, levelUnits('A1')[7]), 'open');
  setLevel(s, 'A1');
  assert.ok(isLevelOpen(s, 'B1') && !isLevelOpen(s, 'B2'));
  assert.equal(currentUnit(s), levelUnits('A1')[0]);
});

test('أسئلة الاختبارات: العدد صحيح وبلا تكرار، ومن كلمات الوحدة، والأصعب عليك أولاً', () => {
  const s = fresh();
  for (const l of LEVEL_IDS) {
    for (const u of levelUnits(l)) {
      const qs = unitTest(s, u, { canListen: false });
      assert.equal(qs.length, Math.min(PATH.test, u.ids.length), u.id);
      assert.equal(new Set(qs.map((q) => q.entry.id)).size, qs.length);
      assert.ok(qs.every((q) => u.ids.includes(q.entry.id) && q.type !== 'listen'));
    }
    for (let i = 0; i < 200; i++) {
      const lt = levelTest(l);
      assert.equal(lt.length, PATH.levelTest);
      assert.equal(new Set(lt.map((q) => q.entry.id)).size, PATH.levelTest);
    }
  }
  const u = unitById('a1-3');
  learn(s, u.ids);
  s.cards[u.ids[0]].lapses = 3;
  for (let i = 0; i < 20; i++) assert.ok(unitTest(s, u).some((q) => q.entry.id === u.ids[0]));
  assert.equal(needed(12), 10);
  assert.ok(passed(10, 12) && !passed(9, 12) && passed(24, 30) && !passed(23, 30));
});

test('الألعاب: أول وحدة في كل مستوى فيها كلمات تكفي كل لعبة', () => {
  for (const l of LEVEL_IDS) {
    const { fresh: words } = openWords(fresh(l));
    const count = (min, max) => {
      const out = [];
      for (const e of words) if (new RegExp(`^[a-z]{${min},${max}}$`).test(e.w) && !out.some((o) => sharesMeaning(o, e) || o.w === e.w)) out.push(e);
      return out.length;
    };
    assert.ok(count(3, 10) >= 6 && count(3, 8) >= 5 && count(3, 12) >= 6, `${l}: ${count(3, 10)} ${count(3, 8)}`);
  }
});

test('بحث الكلمات: كل كلمة موجودة في الشبكة على خط مستقيم يقدر اللاعب يسحبه', () => {
  for (let k = 0; k < 60; k++) {
    const pool = levelUnits(LEVEL_IDS[k % 5])[k % 12].ids.map((id) => lexicon.get(id).w).filter((w) => /^[a-z]{3,8}$/.test(w));
    const words = [...new Set(pool)].slice(0, 6);
    const g = wordGrid(words);
    assert.equal(g.cells.length, 81);
    assert.equal(g.placed.length, words.length);
    for (const p of g.placed) {
      assert.equal(p.cells.map((c) => g.cells[c]).join(''), p.word);
      assert.deepEqual(lineBetween(p.cells[0], p.cells.at(-1), 9), p.cells);
    }
    assert.ok(g.cells.every((c) => /^[a-z]$/.test(c)));
  }
  assert.equal(lineBetween(0, 11, 9), null, 'خط مائل غير منتظم');
});

test('صيد السمع وصح أو غلط: خيارات مختلفة، والمعنى الخاطئ ليس مرادفاً', () => {
  const pool = lexicon.byLevel('A1');
  for (const e of pool.filter((x) => /^[a-z]{3,}$/.test(x.w)).slice(0, 150)) {
    const like = lookAlikes(e, 5, pool);
    assert.equal(like.length, 5);
    assert.equal(new Set([e.w.toLowerCase(), ...like.map((x) => x.w.toLowerCase())]).size, 6);
    const c = truthCard(e, pool);
    if (c.right) assert.equal(c.ar, e.ar);
    else assert.ok(!sharesMeaning({ ...e, ar: c.ar, id: 'x' }, e), `${e.w}: ${c.ar}`);
  }
});

test('اختبار تحديد المستوى: يصعد بالنجاح ويوقف عند أول مستوى جديد، والتخمين ما يوصل C1', () => {
  const yes = (n) => Array(n).fill(true);
  assert.deepEqual(placement([]), { level: 'A1', index: 0, done: false });
  assert.deepEqual(placement([false, false, false]), { level: 'A1', index: 3, done: true });
  assert.deepEqual(placement(yes(6)), { level: 'A2', index: 0, done: false });
  assert.deepEqual(placement([...yes(12), false]), { level: 'B1', index: 1, done: false }, 'غلطة وحدة في B1 مسموحة');
  assert.deepEqual(placement([...yes(12), false, false]), { level: 'B1', index: 2, done: true });
  assert.deepEqual(placement(yes(12 + 11 + 11)), { level: 'C1', index: 0, done: true });
  // متعلّم B1: يعرف 40% من كلمات B2، ويخمّن الباقي بثلث احتمال. لا يجوز أن يُعطى C1 إلا نادراً
  const know = [0.98, 0.92, 0.7, 0.4, 0.2];
  let seed = 7;
  const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  let c1 = 0;
  for (let i = 0; i < 4000; i++) {
    const answers = [];
    let r = placement(answers);
    while (!r.done) { const k = know[LEVEL_IDS.indexOf(r.level)]; answers.push(rnd() < k + (1 - k) / 3); r = placement(answers); }
    if (r.level === 'C1') c1 += 1;
  }
  assert.ok(c1 / 4000 < 0.03, `C1 لمتعلّم B1: ${c1 / 40}%`);
});
