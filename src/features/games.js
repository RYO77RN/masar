// الألعاب: تثبيت الكلمات بطريقة ممتعة. لعبة مجانية يومياً لكل نوع، والإضافية بالنقاط.
// لإضافة لعبة جديدة: ملف في src/games/ ثم عنصر في GAMES ودالته في PLAY.
import { h, en } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { today, formatDuration } from '../core/date.js';
import { shuffle, clamp } from '../core/util.js';
import { ECONOMY } from '../config.js';
import { gamePlayInfo, startGame, spend } from '../engine/economy.js';
import { sentenceFits } from '../engine/sentence.js';
import { sentenceBoard } from '../ui/sentenceBoard.js';
import { speech } from '../services/speech.js';
import { icon } from '../ui/icons.js';
import { art } from '../ui/art.js';
import { pageHeader, toast, confirmDialog, chip, speakButton } from '../ui/components.js';
import { navigate } from '../core/router.js';
import { pickWords, endGame } from '../games/common.js';
import { playRush } from '../games/rush.js';
import { playGuess } from '../games/guess.js';
import { playListen } from '../games/listen.js';
import { playSearch } from '../games/search.js';

const COST = ECONOMY.spend;
const GAMES = [
  { id: 'match', title: 'مطابقة الكلمات', desc: 'طابق كل كلمة إنجليزية بمعناها بأسرع وقت وبأقل أخطاء.', icon: 'game', unlockCost: 0 },
  { id: 'rush', title: 'صح أو غلط', desc: 'كلمة ومعنى، وعندك 45 ثانية تقرر هل المعنى صحيح.', icon: 'clock', unlockCost: 0 },
  { id: 'sentence', title: 'رتّب الجملة', desc: 'كوّن الجملة الصحيحة من كلماتها المبعثرة، يقوّي القواعد وترتيب الكلام.', icon: 'list', unlockCost: COST.unlockSentence },
  { id: 'scramble', title: 'ترتيب الحروف', desc: 'رتّب الحروف لتكوّن الكلمة الصحيحة، يقوّي الإملاء.', icon: 'letters', unlockCost: COST.unlockScramble },
  { id: 'guess', title: 'خمّن الكلمة', desc: 'ترى المعنى فقط، وتكشف الكلمة حرفاً حرفاً قبل ما تخلص محاولاتك.', icon: 'pen', unlockCost: COST.unlockGuess },
  { id: 'listen', title: 'صيد السمع', desc: 'تسمع كلمة وتصيدها بين كلمات تشبهها، يدرّب أذنك.', icon: 'headphones', unlockCost: COST.unlockListen },
  { id: 'search', title: 'بحث الكلمات', desc: 'كلماتك مخبأة في شبكة حروف، ودليلك معانيها بالعربي.', icon: 'search', unlockCost: COST.unlockSearch },
];

const PLAY = { match: playMatch, scramble: playScramble, sentence: playSentence, rush: playRush, guess: playGuess, listen: playListen, search: playSearch };

const isGameUnlocked = (s, g) => !g.unlockCost || s.economy.unlocked.games.includes(g.id);

async function tryStart(g) {
  const s = getState();
  if (!isGameUnlocked(s, g)) {
    if (s.economy.points < g.unlockCost) { toast(`تحتاج ${g.unlockCost} نقطة لفتح اللعبة`, 'warn'); return false; }
    const ok = await confirmDialog('فتح لعبة', `فتح «${g.title}» مقابل ${g.unlockCost} نقطة؟ (مرة واحدة فقط)`, { okLabel: 'افتحها' });
    if (!ok) return false;
    update((x) => { if (spend(x, g.unlockCost, `فتح لعبة: ${g.title}`)) x.economy.unlocked.games.push(g.id); });
  }
  const info = gamePlayInfo(getState(), g.id, today());
  if (info.cost) {
    if (getState().economy.points < info.cost) { toast(`اللعبة الإضافية بـ ${info.cost} نقاط، نقاطك لا تكفي`, 'warn'); return false; }
    const ok = await confirmDialog('لعبة إضافية', `لعبتك المجانية اليوم انتهت. تلعب مرة ثانية بـ ${info.cost} نقاط؟`, { okLabel: 'العب' });
    if (!ok) return false;
  }
  const res = update((x) => startGame(x, g.id, today()));
  return res.ok ? res : false;
}

const hub = {
  id: 'games',
  path: '/games',
  title: 'الألعاب',
  nav: { label: 'الألعاب', icon: 'game', order: 9, href: '/games' },
  render() {
    const s = getState();
    return h('div', { class: 'page' },
      pageHeader('الألعاب', 'العب بكلماتك. أول لعبة من كل نوع مجانية يومياً، ومكافآت النقاط لأول مرتين في اليوم.'),
      h('div', { class: 'game-grid' }, GAMES.map((g) => {
        const unlocked = isGameUnlocked(s, g);
        const info = gamePlayInfo(s, g.id, today());
        const best = s.economy.games.best?.[g.id];
        return h('button', { class: `game-card card ${unlocked ? '' : 'locked'}`, onClick: () => navigate(`/games/${g.id}`) },
          h('div', { class: 'game-art' }, art(g.id, g.icon, 28), unlocked ? null : h('span', { class: 'game-lock' }, icon('lock', 16))),
          h('h3', null, g.title),
          h('p', { class: 'muted small' }, g.desc),
          h('div', { class: 'row gap-sm wrap' },
            !unlocked ? chip(`فتح بـ ${g.unlockCost} نقطة`, 'warn') : info.free ? chip('مجانية اليوم', 'good') : chip(`${info.cost} نقاط للعبة`, 'soft'),
            best ? chip(`أفضل نتيجة: ${best}`, 'soft') : null));
      })));
  },
};

const play = {
  id: 'game-play',
  path: '/games/:id',
  title: 'لعبة',
  session: true,
  render(ctx) {
    const g = GAMES.find((x) => x.id === ctx.params.id);
    if (!g) { navigate('/games'); return h('div'); }
    const root = h('div', { class: 'page game-page' });
    const startScreen = () => {
      const s = getState();
      const unlocked = isGameUnlocked(s, g);
      const info = gamePlayInfo(s, g.id, today());
      const label = !unlocked ? `افتحها بـ ${g.unlockCost} نقطة` : info.cost ? `العب بـ ${info.cost} نقاط` : 'ابدأ';
      root.replaceChildren(
        h('a', { href: '#/games', class: 'link back' }, icon('arrowRight', 16), 'الألعاب'),
        h('div', { class: 'card center-page' },
          h('div', { class: 'game-art big' }, art(g.id, g.icon, 40), unlocked ? null : h('span', { class: 'game-lock' }, icon('lock', 16))),
          h('h2', null, g.title),
          h('p', { class: 'muted' }, g.desc),
          !unlocked ? h('p', { class: 'muted small' }, `رصيدك ${s.economy.points} نقطة، تُفتح مرة واحدة وتبقى مفتوحة.`) : null,
          h('button', { class: 'btn btn-primary btn-lg', onClick: async () => {
            const res = await tryStart(g);
            if (res) PLAY[g.id](root, ctx, res.rewarded);
            else startScreen();
          } }, icon(unlocked ? 'play' : 'lock', 16), label)));
    };
    startScreen();
    return root;
  },
};

// ---------- مطابقة ----------
function playMatch(root, ctx, rewarded) {
  const words = pickWords(6);
  const tiles = shuffle(words.flatMap((e) => [{ id: e.id, side: 'en', text: e.w }, { id: e.id, side: 'ar', text: e.ar }]));
  let selected = null;
  let matched = 0;
  let mistakes = 0;
  const start = Date.now();
  const timer = h('span', { class: 'pill' }, icon('clock', 14), '0 ث');
  const tick = setInterval(() => { timer.lastChild.textContent = formatDuration(Date.now() - start); }, 500);
  ctx.onCleanup(() => clearInterval(tick));
  const mistakesEl = h('span', { class: 'pill' }, icon('x', 14), '0');

  const board = h('div', { class: 'match-board' }, tiles.map((t) => {
    const b = h('button', { class: `tile ${t.side}`, dir: t.side === 'en' ? 'ltr' : 'rtl', onClick: () => choose(t, b) }, t.text);
    return b;
  }));

  function choose(t, b) {
    if (b.classList.contains('done')) return;
    if (t.side === 'en') speech.speak(t.text);
    if (!selected) { selected = { t, b }; b.classList.add('sel'); return; }
    if (selected.b === b) { b.classList.remove('sel'); selected = null; return; }
    if (selected.t.side === t.side) { selected.b.classList.remove('sel'); selected = { t, b }; b.classList.add('sel'); return; }
    if (selected.t.id === t.id) {
      selected.b.classList.remove('sel');
      selected.b.classList.add('done');
      b.classList.add('done');
      matched += 1;
      selected = null;
      if (matched === words.length) end();
    } else {
      mistakes += 1;
      mistakesEl.lastChild.textContent = mistakes;
      const a = selected.b;
      a.classList.add('shake'); b.classList.add('shake');
      setTimeout(() => { a.classList.remove('shake', 'sel'); b.classList.remove('shake'); }, 400);
      selected = null;
    }
  }

  function end() {
    clearInterval(tick);
    const ms = Date.now() - start;
    const reward = rewarded ? clamp(8 - mistakes, 2, 8) : null;
    const score = Math.max(0, 100 - mistakes * 8 - Math.floor(ms / 2000));
    endGame(root, ctx, { id: 'match', name: 'المطابقة', title: 'انتهت الجولة', line: `الوقت: ${formatDuration(ms)}، الأخطاء: ${mistakes}، النتيجة: ${score}`, score, reward, words });
  }

  root.replaceChildren(
    h('div', { class: 'game-top' }, h('a', { href: '#/games', class: 'link' }, icon('arrowRight', 16), 'خروج'), h('strong', null, 'مطابقة الكلمات'), h('div', { class: 'row gap-sm' }, timer, mistakesEl)),
    board);
}

// ---------- ترتيب الحروف ----------
function playScramble(root, ctx, rewarded) {
  const words = pickWords(8, (e) => /^[a-z]{3,10}$/i.test(e.w));
  let round = 0;
  let correctCount = 0;

  function renderRound() {
    if (round >= words.length) return end();
    const e = words[round];
    const target = e.w.toLowerCase();
    let letters = shuffle(target.split('').map((ch, i) => ({ ch, i })));
    if (letters.map((l) => l.ch).join('') === target && target.length > 2) letters = letters.reverse();
    const picked = [];
    let hinted = 0;

    const answerEl = h('div', { class: 'scr-answer', dir: 'ltr' });
    const poolEl = h('div', { class: 'scr-pool', dir: 'ltr' });
    const draw = () => {
      answerEl.replaceChildren(...target.split('').map((_, i) => {
        const p = picked[i];
        return h('button', { class: `scr-slot ${p ? 'filled' : ''} ${i < hinted ? 'hinted' : ''}`, onClick: () => { if (p && i >= hinted) { picked.splice(i, 1); draw(); } } }, p ? p.ch : '');
      }));
      poolEl.replaceChildren(...letters.map((l) => h('button', {
        class: 'scr-letter', disabled: picked.includes(l),
        onClick: () => { picked.push(l); draw(); if (picked.length === target.length) check(); },
      }, l.ch)));
    };
    const check = () => {
      const word = picked.map((p) => p.ch).join('');
      if (word === target) {
        correctCount += 1;
        speech.speak(e.w, { pos: e.pos });
        answerEl.classList.add('ok');
        setTimeout(() => { round += 1; renderRound(); }, 700);
      } else {
        answerEl.classList.add('shake');
        setTimeout(() => { answerEl.classList.remove('shake'); picked.splice(hinted); draw(); }, 450);
      }
    };
    const hint = () => {
      if (hinted >= target.length - 1) return;
      if (!update((s) => spend(s, ECONOMY.spend.hint, 'تلميح في لعبة'))) { toast(`التلميح بـ ${ECONOMY.spend.hint} نقاط، نقاطك لا تكفي`, 'warn'); return; }
      picked.splice(hinted);
      const next = letters.find((l) => l.ch === target[hinted] && !picked.includes(l));
      picked.push(next);
      hinted += 1;
      draw();
    };
    draw();
    root.replaceChildren(
      h('div', { class: 'game-top' }, h('a', { href: '#/games', class: 'link' }, icon('arrowRight', 16), 'خروج'), h('strong', null, `ترتيب الحروف ${round + 1}/${words.length}`), h('span', { class: 'pill' }, icon('check', 14), correctCount)),
      h('div', { class: 'card scramble' },
        h('div', { class: 'meaning big' }, e.ar),
        answerEl, poolEl,
        h('div', { class: 'row-center gap' },
          h('button', { class: 'btn btn-ghost', onClick: hint }, icon('bulb', 16), `حرف (${ECONOMY.spend.hint} نقاط)`),
          h('button', { class: 'btn btn-ghost', onClick: (ev) => {
            ev.currentTarget.disabled = true; // منع التخطي المزدوج قبل ظهور الجولة التالية
            toast(`الكلمة: ${e.w}`, 'info'); speech.speak(e.w, { pos: e.pos }); round += 1; setTimeout(renderRound, 900);
          } }, 'تخطَّ'))));
  }

  const end = () => endGame(root, ctx, { id: 'scramble', name: 'ترتيب الحروف', title: `${correctCount} من ${words.length}`, score: correctCount, reward: rewarded ? correctCount : null, words });

  renderRound();
}

// ---------- رتّب الجملة ----------
function playSentence(root, ctx, rewarded) {
  const words = pickWords(6, (e) => sentenceFits(e.ex));
  let round = 0;
  let correctCount = 0;
  let mistakes = 0;
  const timers = [];
  ctx.onCleanup(() => timers.forEach(clearTimeout));

  function renderRound() {
    if (round >= words.length) return end();
    const e = words[round];
    const done = () => {
      speech.speak(e.ex);
      timers.push(setTimeout(() => { round += 1; renderRound(); }, 1600));
    };
    const board = sentenceBoard(e.ex, { onDone: (slips) => {
      mistakes += slips;
      if (!slips) correctCount += 1;
      done();
    } });
    const hint = () => {
      if (board.finished) return;
      if (!update((s) => spend(s, ECONOMY.spend.hint, 'تلميح في لعبة'))) { toast(`التلميح بـ ${ECONOMY.spend.hint} نقاط، نقاطك لا تكفي`, 'warn'); return; }
      board.hint();
    };
    const skip = () => {
      if (board.finished) return;
      board.reveal();
      done();
    };

    root.replaceChildren(
      h('div', { class: 'game-top' }, h('a', { href: '#/games', class: 'link' }, icon('arrowRight', 16), 'خروج'), h('strong', null, `رتّب الجملة ${round + 1}/${words.length}`), h('span', { class: 'pill' }, icon('check', 14), correctCount)),
      h('div', { class: 'card sentence-game' },
        h('p', { class: 'muted small' }, 'اضغط الكلمات بالترتيب الصحيح لتكوين الجملة. فيها الكلمة:'),
        h('div', { class: 'sent-key' }, en(e.w, 'w'), speakButton(e.w, { pos: e.pos }), h('span', { class: 'muted' }, e.ar)),
        board.nodes,
        h('div', { class: 'row-center gap' },
          h('button', { class: 'btn btn-ghost', onClick: hint }, icon('bulb', 16), `كلمة (${ECONOMY.spend.hint} نقاط)`),
          h('button', { class: 'btn btn-ghost', onClick: skip }, 'تخطَّ'))));
  }

  function end() {
    const reward = rewarded ? correctCount * ECONOMY.earn.sentenceGame + (mistakes === 0 && correctCount === words.length ? 3 : 0) : null;
    endGame(root, ctx, { id: 'sentence', name: 'رتّب الجملة', title: `${correctCount} من ${words.length} بدون أخطاء`, score: correctCount, reward, words, examples: true });
  }

  renderRound();
}

export default [hub, play];
