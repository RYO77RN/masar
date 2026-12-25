// صح أو غلط: 45 ثانية، كلمة ومعنى، وتقرر بسرعة.
import { h, en } from '../core/dom.js';
import { shuffle, clamp } from '../core/util.js';
import { truthCard } from '../engine/gameLogic.js';
import { speech } from '../services/speech.js';
import { pickWords, gameTop, stat, endGame } from './common.js';

const SECONDS = 45;

export function playRush(root, ctx, rewarded) {
  const pool = pickWords(60);
  let queue = [];
  let card = null;
  let right = 0;
  let wrong = 0;
  let locked = false;
  let over = false;
  const missed = new Set();
  const end = performance.now() + SECONDS * 1000;
  const ok = stat('check');
  const time = stat('clock', SECONDS);
  const fill = h('div', { class: 'bar-fill', style: { width: '100%' } });
  const box = h('div', { class: 'rush-card' });
  const pickSide = (v) => () => answer(v);
  const yes = h('button', { class: 'btn btn-lg rush-yes', onClick: pickSide(true) }, 'صح');
  const no = h('button', { class: 'btn btn-lg rush-no', onClick: pickSide(false) }, 'غلط');

  function next() {
    if (!queue.length) queue = shuffle(pool);
    card = truthCard(queue.pop(), pool);
    box.className = 'rush-card';
    box.replaceChildren(h('div', { class: 'word-big' }, en(card.entry.w)), h('div', { class: 'meaning' }, card.ar));
    locked = false;
  }
  function answer(v) {
    if (locked || over) return;
    locked = true;
    if (v === card.right) { right += 1; ok.set(right); box.classList.add('ok'); setTimeout(next, 160); return; }
    wrong += 1;
    missed.add(card.entry);
    box.classList.add('no');
    // المعنى الصحيح يظهر لحظة، ثم نكمل
    box.replaceChildren(h('div', { class: 'word-big' }, en(card.entry.w)), h('div', { class: 'meaning' }, card.entry.ar));
    setTimeout(next, 1100);
  }
  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); answer(true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); answer(false); }
  };
  addEventListener('keydown', onKey);
  const tick = setInterval(() => {
    const left = Math.max(0, end - performance.now());
    time.set(Math.ceil(left / 1000));
    fill.style.width = `${(left / SECONDS / 10)}%`;
    if (!left) finish();
  }, 200);
  const stop = () => { over = true; clearInterval(tick); removeEventListener('keydown', onKey); };
  ctx.onCleanup(stop);

  function finish() {
    if (over) return;
    stop();
    speech.stop();
    endGame(root, ctx, {
      id: 'rush', name: 'صح أو غلط', title: `${right} إجابة صحيحة`, line: wrong ? `وأخطأت ${wrong}` : 'بدون أي خطأ',
      score: right, reward: rewarded ? clamp(Math.floor((right - wrong) / 2), 0, 8) : null, words: [...missed], wordsTitle: 'معانيها الصحيحة',
    });
  }

  root.replaceChildren(gameTop('صح أو غلط', time, ok),
    h('div', { class: 'bar' }, fill),
    h('div', { class: 'card rush' }, h('p', { class: 'muted small' }, 'هل هذا معنى الكلمة؟'), box, h('div', { class: 'rush-btns' }, yes, no)));
  next();
}
