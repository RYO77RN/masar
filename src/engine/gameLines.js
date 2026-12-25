// «جمل ألعاب»: بناء الاختبار وحفظ النتيجة. الجمل نفسها في data/gameLines.js
import { ECONOMY, LINES } from '../config.js';
import { shuffle, sample } from '../core/util.js';
import { LINE_WORLDS, GAME_LINES, worldById } from '../data/gameLines.js';
import { addPoints } from './economy.js';
import { sentenceFits } from './sentence.js';

export const MIX = 'mix';

/** سؤال لكل جملة: mean (وش معناها) و gap (الكلمة الناقصة) و order (رتّب ما سمعت) */
export function buildLineQuiz(lines, pool = lines) {
  const list = shuffle(lines);
  const order = new Set(sample(list.filter((l) => sentenceFits(l.en)), LINES.order).map((l) => l.id));
  let turn = 0;
  return list.map((line) => {
    if (order.has(line.id)) return { type: 'order', line };
    if (turn++ % 2) return { type: 'gap', line, options: shuffle([line.gap, ...line.alt]), answer: line.gap };
    const others = sample(pool.filter((l) => l.ar !== line.ar), 3).map((l) => l.ar);
    return { type: 'mean', line, options: shuffle([line.ar, ...others]), answer: line.ar };
  });
}

/** الجملة حول الفراغ: [قبله، بعده] */
export function gapParts(line) {
  const m = new RegExp(`\\b${line.gap}\\b`).exec(line.en);
  return [line.en.slice(0, m.index), line.en.slice(m.index + line.gap.length)];
}

export const linesNeeded = (total) => Math.ceil(total * LINES.pass);
export const worldsDone = (s) => LINE_WORLDS.filter((w) => s.gameLines[w.id]?.done);
/** المخلوط من العوالم التي نجحت في اختبارها، وينفتح بعد أول عالمين */
export const mixOpen = (s) => worldsDone(s).length >= LINES.mixAfter;

/** أسئلة اختبار عالم أو المخلوط. null إذا الرقم غلط أو المخلوط ما انفتح */
export function linesTest(s, id) {
  if (id === MIX) {
    if (!mixOpen(s)) return null;
    const done = new Set(worldsDone(s).map((w) => w.id));
    const pool = GAME_LINES.filter((l) => done.has(l.world));
    return buildLineQuiz(sample(pool, LINES.mix), pool);
  }
  const w = worldById(id);
  return w && buildLineQuiz(w.lines);
}

/** يحفظ النتيجة، والنقاط لأول نجاح ولأول علامة كاملة فقط */
export function finishLines(s, id, ok, total, title = '') {
  const old = s.gameLines[id] || {};
  const passed = ok >= linesNeeded(total);
  const perfect = ok === total;
  const name = title || (id === MIX ? 'المخلوط' : worldById(id).title);
  let points = 0;
  if (passed && !old.done) points += addPoints(s, ECONOMY.earn.gameLines, `جمل ألعاب: ${name}`);
  if (perfect && !old.perfect) points += addPoints(s, ECONOMY.earn.gameLinesPerfect, `علامة كاملة: ${name}`);
  s.gameLines[id] = { best: Math.max(old.best || 0, ok), done: Boolean(old.done || passed), perfect: Boolean(old.perfect || perfect), at: Date.now() };
  return { passed, points, first: passed && !old.done };
}
