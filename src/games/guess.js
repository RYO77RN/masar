// خمّن الكلمة: ترى المعنى وعدد الحروف، وتختار حرفاً حرفاً قبل ما يخلص الطريق.
import { h, en } from '../core/dom.js';
import { clamp } from '../core/util.js';
import { POS_LABELS } from '../data/lexicon.js';
import { speech } from '../services/speech.js';
import { pickWords, plainWord, gameTop, stat, endGame } from './common.js';

const CHANCES = 6;
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

export function playGuess(root, ctx, rewarded) {
  const words = pickWords(5, plainWord(3, 10));
  let round = 0;
  let solved = 0;
  let press = () => {};
  let timer = 0;
  const onKey = (e) => { if (/^[a-z]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) press(e.key.toLowerCase()); };
  addEventListener('keydown', onKey);
  ctx.onCleanup(() => { removeEventListener('keydown', onKey); clearTimeout(timer); });
  const ok = stat('check');

  function render() {
    if (round >= words.length) { finish(); return; }
    const e = words[round];
    const target = e.w;
    const open = new Set();
    const tried = new Set();
    let left = CHANCES;
    let over = false;
    const slots = h('div', { class: 'scr-answer', dir: 'ltr' });
    const road = h('div', { class: 'guess-road', role: 'img' });
    const note = h('div', { class: 'guess-note', 'aria-live': 'polite' });
    const keys = new Map();
    const pad = h('div', { class: 'guess-pad', dir: 'ltr' }, ROWS.map((row) => h('div', { class: 'guess-row' }, [...row].map((ch) => {
      const b = h('button', { class: 'guess-key', type: 'button', onClick: () => press(ch) }, ch);
      keys.set(ch, b);
      return b;
    }))));
    const draw = (reveal = false) => {
      slots.replaceChildren(...[...target].map((ch) => h('span', { class: `scr-slot ${open.has(ch) ? 'filled' : reveal ? 'filled hinted' : ''}` }, open.has(ch) || reveal ? ch : '')));
      road.replaceChildren(...Array.from({ length: CHANCES }, (_, i) => h('i', { class: i < left ? '' : 'gone' })));
      road.setAttribute('aria-label', `باقي ${left} من ${CHANCES} محاولات`);
    };
    const done = (won) => {
      over = true;
      if (won) { solved += 1; ok.set(solved); slots.classList.add('ok'); } else draw(true);
      keys.forEach((b) => { b.disabled = true; });
      note.replaceChildren(won ? h('span', { class: 'good-text' }, 'صح') : h('span', null, 'الكلمة: ', en(target)));
      speech.speak(e.w, { pos: e.pos });
      timer = setTimeout(() => { round += 1; render(); }, won ? 1200 : 2200);
    };
    press = (ch) => {
      if (over || tried.has(ch) || !keys.has(ch)) return;
      tried.add(ch);
      const hit = target.includes(ch);
      keys.get(ch).classList.add(hit ? 'hit' : 'miss');
      keys.get(ch).disabled = true;
      if (hit) open.add(ch); else left -= 1;
      draw();
      if ([...target].every((c) => open.has(c))) done(true);
      else if (!left) done(false);
    };
    draw();
    root.replaceChildren(gameTop(`خمّن الكلمة ${round + 1}/${words.length}`, ok),
      h('div', { class: 'card scramble guess' },
        h('div', null, h('div', { class: 'meaning big' }, e.ar), h('div', { class: 'pos' }, POS_LABELS[e.pos])),
        slots, road, note, pad));
  }

  function finish() {
    endGame(root, ctx, {
      id: 'guess', name: 'خمّن الكلمة', title: `${solved} من ${words.length}`, score: solved,
      reward: rewarded ? clamp(solved * 2 - (solved === words.length ? 0 : 1), 0, 8) : null, words,
    });
  }
  render();
}
