// «جمل ألعاب»: سلامة الجمل، والاختبار، وحفظ النتيجة، وأن كل جملة لها تسجيل.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { LINE_WORLDS, GAME_LINES } from '../src/data/gameLines.js';
import { lexicon, lemmaCandidates } from '../src/data/lexicon.js';
import { LEVEL_IDS } from '../src/data/levels.js';
import { ECONOMY, LINES } from '../src/config.js';
import { createInitialState, migrate } from '../src/core/schema.js';
import { tokenize, FUNCTION_WORDS } from '../src/engine/reading.js';
import { sentenceTiles } from '../src/engine/sentence.js';
import { MIX, buildLineQuiz, gapParts, linesNeeded, linesTest, finishLines, mixOpen } from '../src/engine/gameLines.js';
import { voiceKey } from '../src/services/voiceKey.js';
import { hasScene } from '../src/ui/gameScenes.js';

lexicon.init([]);
const words = (t) => tokenize(t).filter((x) => x.word).map((x) => x.t);

test('100 جملة، 10 في كل عالم، وكل عالم له رسمه ومستواه', () => {
  assert.equal(GAME_LINES.length, 100);
  assert.equal(new Set(GAME_LINES.map((l) => l.id)).size, 100);
  assert.equal(new Set(GAME_LINES.map((l) => l.en.toLowerCase())).size, 100, 'بدون تكرار');
  for (const w of LINE_WORLDS) {
    assert.equal(w.lines.length, 10, w.id);
    assert.ok(LEVEL_IDS.includes(w.level) && hasScene(w.id) && w.like.length && w.desc, w.id);
    assert.equal(new Set(w.lines.map((l) => l.ar)).size, 10, `${w.id}: معنيان متطابقان يلخبطون الاختيارات`);
  }
});

test('كل جملة: الكلمة الناقصة مرة واحدة، والبديلان مختلفان، والتعبير من الجملة نفسها', () => {
  for (const l of GAME_LINES) {
    assert.equal(words(l.en).filter((t) => t === l.gap).length, 1, `${l.id}: ${l.gap}`);
    assert.equal(l.alt.length, 2, l.id);
    assert.equal(new Set([l.gap, ...l.alt].map((x) => x.toLowerCase())).size, 3, l.id);
    assert.ok(!l.alt.some((a) => words(l.en).includes(a)), `${l.id}: بديل موجود في الجملة`);
    const [a, b] = gapParts(l);
    assert.equal(a + l.gap + b, l.en);
    const low = l.en.toLowerCase();
    for (const part of l.key.toLowerCase().split('…')) {
      const p = part.trim().replace(/[!?.]$/, '');
      const said = low.includes(p) || p.split(' ').every((x) => low.includes(x));
      assert.ok(said, `${l.id}: «${l.key}» ليس من الجملة`);
    }
    assert.match(l.ar, /[؀-ۿ]/);
    assert.ok('fm'.includes(l.voice), l.id);
  }
});

test('كل كلمة تضغط عليها لها معنى أو هي كلمة وظيفية', () => {
  const none = [];
  for (const w of LINE_WORLDS) {
    const gloss = new Set(w.glossary.map(([x]) => x));
    for (const l of w.lines) for (const t of words(l.en)) {
      const low = t.toLowerCase();
      const known = lemmaCandidates(low).some((c) => gloss.has(c)) || lexicon.lookup(low) || FUNCTION_WORDS.has(low) || FUNCTION_WORDS.has(low.replace(/'(?:ll|ve|re|s|d|m)$/, ''));
      if (!known) none.push(`${l.id}: ${t}`);
    }
  }
  assert.deepEqual(none, []);
});

test('الاختبار: كل جملة مرة، والأنواع الثلاثة، والجواب بين الاختيارات بدون تكرار', () => {
  for (let k = 0; k < 40; k++) for (const w of LINE_WORLDS) {
    const quiz = buildLineQuiz(w.lines);
    assert.deepEqual(quiz.map((q) => q.line.id).sort(), w.lines.map((l) => l.id).sort());
    const count = (t) => quiz.filter((q) => q.type === t).length;
    assert.equal(count('order'), LINES.order, w.id);
    assert.equal(count('mean') + count('gap'), 10 - LINES.order);
    assert.ok(Math.abs(count('mean') - count('gap')) <= 1);
    for (const q of quiz) {
      if (q.type === 'order') { assert.ok(sentenceTiles(q.line.en).words.length >= 4); continue; }
      assert.equal(q.options.length, q.type === 'mean' ? 4 : 3);
      assert.equal(new Set(q.options).size, q.options.length);
      assert.ok(q.options.includes(q.answer));
    }
  }
});

test('النتيجة: نقاط أول نجاح وأول علامة كاملة فقط، وأفضل نتيجة ما تنزل', () => {
  const s = createInitialState();
  const start = s.economy.points;
  assert.equal(linesNeeded(10), 7);
  assert.deepEqual(finishLines(s, 'west', 6, 10), { passed: false, points: 0, first: false });
  assert.deepEqual(finishLines(s, 'west', 7, 10), { passed: true, points: ECONOMY.earn.gameLines, first: true });
  assert.equal(finishLines(s, 'west', 10, 10).points, ECONOMY.earn.gameLinesPerfect);
  assert.equal(finishLines(s, 'west', 10, 10).points, 0, 'الإعادة بدون نقاط');
  finishLines(s, 'west', 2, 10);
  assert.equal(s.gameLines.west.best, 10);
  assert.ok(s.gameLines.west.done && s.gameLines.west.perfect);
  assert.equal(s.economy.points, start + ECONOMY.earn.gameLines + ECONOMY.earn.gameLinesPerfect);
});

test('المخلوط ينفتح بعد عالمين، وجمله منهما فقط', () => {
  const s = createInitialState();
  finishLines(s, 'west', 9, 10);
  assert.equal(mixOpen(s), false);
  assert.equal(linesTest(s, MIX), null);
  finishLines(s, 'lobby', 8, 10);
  for (let k = 0; k < 30; k++) {
    const quiz = linesTest(s, MIX);
    assert.equal(quiz.length, LINES.mix);
    assert.ok(quiz.every((q) => ['west', 'lobby'].includes(q.line.world)));
  }
  assert.equal(finishLines(s, MIX, 10, 10).passed, true);
  assert.equal(linesTest(s, 'nope'), null);
});

test('تقدّم محفوظ من نسخة قديمة يفتح بدون «جمل ألعاب»', () => {
  const old = createInitialState();
  delete old.gameLines;
  assert.deepEqual(migrate(old).gameLines, {});
});

test('كل جملة مسجّلة بالصوت', () => {
  const recorded = JSON.parse(readFileSync(new URL('../tools/voice/recorded.json', import.meta.url)));
  assert.deepEqual(GAME_LINES.filter((l) => !(voiceKey(l.en) in recorded)).map((l) => l.id), []);
});
