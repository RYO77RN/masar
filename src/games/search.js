// بحث الكلمات: شبكة حروف تخبّي كلماتك، والدليل معانيها بالعربي. اسحب على الكلمة، أو اضغط أول حرف ثم آخر حرف.
import { h, en } from '../core/dom.js';
import { formatDuration } from '../core/date.js';
import { clamp } from '../core/util.js';
import { wordGrid, lineBetween } from '../engine/gameLogic.js';
import { speech } from '../services/speech.js';
import { icon } from '../ui/icons.js';
import { toast } from '../ui/components.js';
import { pickWords, plainWord, gameTop, stat, endGame } from './common.js';

const SIZE = 9;

export function playSearch(root, ctx, rewarded) {
  const words = pickWords(6, plainWord(3, 8));
  const grid = wordGrid(words.map((e) => e.w), SIZE);
  const found = new Set();
  let hints = 0;
  const began = Date.now();
  const time = stat('clock', '0 ث');
  const count = stat('check', `0/${words.length}`);
  const tick = setInterval(() => time.set(formatDuration(Date.now() - began)), 500);
  let timer = 0;

  const cells = grid.cells.map((ch, i) => h('button', { class: 'ws-cell', type: 'button', 'data-i': i }, ch));
  const board = h('div', { class: 'ws-board', dir: 'ltr', lang: 'en', style: { '--n': SIZE } }, cells);
  const clues = new Map(words.map((e) => [e.w, h('li', null, h('span', null, e.ar), h('span', { class: 'ws-len' }, `${e.w.length} حروف`))]));

  let from = null;     // بداية السحب
  let anchor = null;   // أول ضغطة عند اللعب بالضغط
  const paint = (line) => cells.forEach((c, i) => c.classList.toggle('on', Boolean(line?.includes(i))));

  function tryLine(line) {
    if (!line || line.length < 2) return false;
    const hit = grid.placed.find((p) => !found.has(p.word) && (p.cells.join() === line.join() || p.cells.join() === [...line].reverse().join()));
    if (!hit) return false;
    found.add(hit.word);
    hit.cells.forEach((i) => cells[i].classList.add('found'));
    const e = words.find((x) => x.w === hit.word);
    clues.get(hit.word).className = 'got';
    clues.get(hit.word).replaceChildren(h('span', null, e.ar), en(e.w));
    count.set(`${found.size}/${words.length}`);
    speech.speak(e.w, { pos: e.pos });
    if (found.size === words.length) timer = setTimeout(finish, 1200);
    return true;
  }
  const cellAt = (ev) => { const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.ws-cell'); return el && board.contains(el) ? Number(el.dataset.i) : null; };

  board.addEventListener('pointerdown', (ev) => {
    const i = cellAt(ev);
    if (i == null) return;
    ev.preventDefault();
    try { board.setPointerCapture(ev.pointerId); } catch { /* مؤشر اصطناعي */ }
    from = i;
    paint(anchor == null ? [i] : lineBetween(anchor, i, SIZE) || [anchor]);
  });
  board.addEventListener('pointermove', (ev) => {
    if (from == null) return;
    const i = cellAt(ev);
    if (i != null && i !== from) { anchor = null; paint(lineBetween(from, i, SIZE) || [from]); }
  });
  const up = (ev) => {
    if (from == null) return;
    const i = cellAt(ev) ?? from;
    const start = from;
    from = null;
    if (i !== start) { tryLine(lineBetween(start, i, SIZE)); anchor = null; paint(null); return; }
    // ضغطتان: أول حرف ثم آخر حرف
    if (anchor == null || anchor === i) { anchor = anchor === i ? null : i; paint(anchor == null ? null : [i]); return; }
    const got = tryLine(lineBetween(anchor, i, SIZE));
    anchor = got ? null : i;
    paint(anchor == null ? null : [i]);
  };
  board.addEventListener('pointerup', up);
  board.addEventListener('pointercancel', () => { from = null; anchor = null; paint(null); });
  // لوحة المفاتيح: Enter على أول حرف ثم آخر حرف
  board.addEventListener('keydown', (ev) => {
    const i = Number(ev.target.dataset?.i);
    if (!Number.isInteger(i)) return;
    const move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: SIZE, ArrowUp: -SIZE }[ev.key];
    if (move) { ev.preventDefault(); cells[i + move]?.focus(); return; }
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    ev.preventDefault();
    if (anchor != null && anchor !== i) { const got = tryLine(lineBetween(anchor, i, SIZE)); anchor = got ? null : i; } else anchor = anchor === i ? null : i;
    paint(anchor == null ? null : [anchor]);
  });

  const hint = () => {
    const p = grid.placed.find((x) => !found.has(x.word) && !cells[x.cells[0]].classList.contains('hint'));
    if (!p) { toast('كل الكلمات الباقية تلمّح لها من قبل', 'info'); return; }
    hints += 1;
    cells[p.cells[0]].classList.add('hint');
  };

  function finish() {
    endGame(root, ctx, {
      id: 'search', name: 'بحث الكلمات', title: 'لقيتها كلها', line: `الوقت: ${formatDuration(Date.now() - began)}${hints ? `، والتلميحات: ${hints}` : ''}`,
      score: words.length - Math.min(hints, words.length - 1), reward: rewarded ? clamp(8 - hints, 2, 8) : null, words,
    });
  }
  ctx.onCleanup(() => { clearInterval(tick); clearTimeout(timer); });

  root.replaceChildren(gameTop('بحث الكلمات', time, count),
    h('div', { class: 'ws' },
      h('div', { class: 'card ws-box' }, board),
      h('div', { class: 'card' }, h('h2', null, 'دوّر على'), h('ul', { class: 'ws-clues' }, [...clues.values()]),
        h('button', { class: 'btn btn-ghost block', onClick: hint }, icon('bulb', 16), 'وين يبدأ واحد منها؟'),
        h('p', { class: 'muted small' }, 'اسحب على الكلمة، أو اضغط أول حرف ثم آخر حرف'))));
}
