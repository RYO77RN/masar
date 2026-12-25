// صيد السمع: تسمع كلمة، وتصيدها بين كلمات تشبهها في الكتابة.
import { h } from '../core/dom.js';
import { getState } from '../core/store.js';
import { shuffle, clamp } from '../core/util.js';
import { lexicon } from '../data/lexicon.js';
import { LEVEL_IDS, levelIndex } from '../data/levels.js';
import { lookAlikes } from '../engine/gameLogic.js';
import { speech } from '../services/speech.js';
import { icon } from '../ui/icons.js';
import { pickWords, plainWord, gameTop, stat, endGame } from './common.js';

export function playListen(root, ctx, rewarded) {
  const words = pickWords(10, plainWord(3, 12));
  const pool = LEVEL_IDS.slice(0, levelIndex(getState().profile.level) + 1).flatMap((l) => lexicon.byLevel(l));
  let round = 0;
  let first = 0; // صح من أول مرة
  let timer = 0;
  const missed = [];
  const ok = stat('check');
  let say = () => {};
  const onKey = (e) => {
    if (e.key === ' ') { e.preventDefault(); say(); }
    if (/^[1-6]$/.test(e.key)) root.querySelectorAll('.listen-grid .tile')[Number(e.key) - 1]?.click();
  };
  addEventListener('keydown', onKey);
  ctx.onCleanup(() => { removeEventListener('keydown', onKey); clearTimeout(timer); speech.stop(); });

  function render() {
    if (round >= words.length) { finish(); return; }
    const e = words[round];
    let clean = true;
    let over = false;
    say = () => speech.speak(e.w, { pos: e.pos });
    const note = h('div', { class: 'guess-note', 'aria-live': 'polite' });
    const tiles = shuffle([e, ...lookAlikes(e, 5, pool)]).map((x) => h('button', {
      class: 'tile en', dir: 'ltr', lang: 'en',
      onClick: (ev) => {
        if (over) return;
        if (x !== e) { clean = false; ev.currentTarget.disabled = true; ev.currentTarget.classList.add('miss'); say(); return; }
        over = true;
        if (clean) { first += 1; ok.set(first); } else missed.push(e);
        ev.currentTarget.classList.add('done');
        note.textContent = e.ar;
        timer = setTimeout(() => { round += 1; render(); }, 1100);
      },
    }, x.w));
    root.replaceChildren(gameTop(`صيد السمع ${round + 1}/${words.length}`, ok),
      h('div', { class: 'card scramble' },
        h('p', { class: 'muted small' }, 'أي كلمة سمعت؟'),
        h('button', { class: 'listen-btn', onClick: say, 'aria-label': 'اسمعها مرة ثانية' }, icon('speaker', 32)),
        note, h('div', { class: 'listen-grid' }, tiles)));
    timer = setTimeout(say, 300);
  }

  function finish() {
    endGame(root, ctx, {
      id: 'listen', name: 'صيد السمع', title: `${first} من ${words.length} من أول مرة`, score: first,
      reward: rewarded ? clamp(first, 0, 8) : null, words: missed, wordsTitle: 'اسمعها مرة ثانية',
    });
  }
  render();
}
