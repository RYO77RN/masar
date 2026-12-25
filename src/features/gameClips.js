// «من الألعاب نفسها»: لقطات رسمية بصوت اللعبة الأصلي، تشتغل من يوتيوب مباشرة، وبعد كل لقطة سؤال.
// الكلام الإنجليزي لا يُكتب عندنا: «مع الكتابة» تعرض ترجمة يوتيوب الإنجليزية داخل مشغّله.
import { h, en, replace } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { shuffle } from '../core/util.js';
import { CLIP_GAMES, clipGame, clipKey } from '../data/gameClips.js';
import { finishLines, linesNeeded } from '../engine/gameLines.js';
import { speech } from '../services/speech.js';
import { clipPlayer, clipsSupported } from '../services/ytClip.js';
import { icon } from '../ui/icons.js';
import { chip, emptyState, levelBadge, progressBar, speakButton } from '../ui/components.js';
import { gameScene } from '../ui/gameScenes.js';

const SLOW = 0.75;
const clipsText = (n) => (n === 1 ? 'لقطة واحدة' : n === 2 ? 'لقطتان' : `${n} ${n <= 10 ? 'لقطات' : 'لقطة'}`);
const points = (n) => `${n} ${n >= 3 && n <= 10 ? 'نقاط' : 'نقطة'}`;
const score = (rec, total) => (rec?.done ? chip(`${rec.best}/${total}`, 'good') : rec ? chip(`أفضل نتيجة ${rec.best}/${total}`, 'soft') : null);

/** قسم اللقطات في تبويب «جمل ألعاب» */
export function clipsSection() {
  const s = getState();
  return h('section', { class: 'gc-section' },
    h('h2', null, 'من الألعاب نفسها'),
    h('p', { class: 'gl-intro' }, 'لقطات رسمية بصوت اللعبة الأصلي وبدون موسيقى. تشتغل من يوتيوب، فتحتاج إنترنت'),
    h('div', { class: 'gl-grid' }, CLIP_GAMES.map((g) => h('a', { class: 'gl-card', href: `#/podcasts/clips/${g.id}` },
      gameScene(g.scene),
      h('div', { class: 'gl-card-body' },
        h('div', { class: 'gl-card-head' }, h('h3', null, en(g.title)), levelBadge(g.level)),
        h('p', null, clipsText(g.clips.length)),
        score(s.gameLines[clipKey(g)], g.clips.length))))));
}

const page = {
  id: 'game-clips',
  path: '/podcasts/clips/:id',
  title: 'لقطات من الألعاب',
  render(ctx) {
    const game = clipGame(ctx.params.id);
    if (!game) return h('div', { class: 'page' }, emptyState('game', 'اللعبة غير موجودة', '', h('a', { class: 'btn btn-primary', href: '#/podcasts/lines' }, 'كل الألعاب')));
    const clips = [...game.clips];
    const results = [];
    let cc = false;
    let answered = false;
    let clip = null;

    // المشغّل واحد طول الصفحة: إعادة رسم السؤال ما تلمسه
    const note = h('p', { class: 'gc-note', role: 'status', hidden: true });
    const poster = h('button', { class: 'gc-poster', type: 'button', 'aria-label': 'شغّل اللقطة', onClick: () => play() }, gameScene(game.scene), h('span', { class: 'gc-big' }, icon('play', 28)));
    const player = clipPlayer((state) => {
      box.dataset.state = state;
      const busy = ['load', 'slow', 'play'].includes(state);
      playBtn.replaceChildren(icon(busy ? 'pause' : 'play', 16), state === 'load' || state === 'slow' ? 'يفتح…' : busy ? 'إيقاف' : 'اسمع اللقطة');
      poster.hidden = busy; // المشغّل يختفي إذا وقفت اللقطة، ومكانه الرسمة
      note.hidden = !['slow', 'error', 'gone'].includes(state);
      skipBtn.hidden = state !== 'gone' || answered;
      note.textContent = state === 'gone' ? 'هاللقطة ما عادت متوفرة في يوتيوب'
        : navigator.onLine === false ? 'ما فيه إنترنت، واللقطات تشتغل من يوتيوب'
          : state === 'slow' ? 'تأخرت اللقطة، وما زالت تفتح'
            : clipsSupported() ? 'اللقطة ما اشتغلت. جرّب مرة ثانية' : 'اللقطات ما تشتغل في هالمتصفح. افتح مسار من كروم أو إيدج';
    });
    const box = h('div', { class: 'gc-player' }, player.el, poster);
    const playBtn = h('button', { class: 'btn btn-primary', type: 'button', onClick: () => (player.active ? player.stop() : play()) }, icon('play', 16), 'اسمع اللقطة');
    const ccBtn = h('button', { class: 'chip-btn', type: 'button', 'aria-pressed': 'false', onClick: () => { cc = !cc; ccBtn.classList.toggle('on', cc); ccBtn.setAttribute('aria-pressed', String(cc)); play(); } }, 'مع الكتابة');
    const skipBtn = h('button', { class: 'btn btn-ghost', type: 'button', hidden: true, onClick: () => { clips.splice(results.length, 1); next(); } }, 'تخطّها');
    ctx.onCleanup(() => { player.destroy(); speech.stop(); });

    function play(rate = 1) {
      speech.stop();
      player.play(clip, { rate, cc });
    }

    const top = h('div', { class: 'gc-top' });
    const ask = h('div', { class: 'gc-ask card' });

    function show() {
      clip = clips[results.length];
      answered = false;
      skipBtn.hidden = true;
      replace(top, progressBar(results.length / clips.length, { label: game.title }), h('span', { class: 'pill' }, h('span', { dir: 'ltr' }, `${results.length + 1} / ${clips.length}`)));
      const options = shuffle(clip.options);
      const buttons = options.map((o, i) => h('button', { class: 'option', type: 'button', onClick: () => answer(o) }, h('span', { class: 'opt-num' }, i + 1), h('span', { class: 'opt-text' }, o)));
      const foot = h('div', { class: 'gc-foot' });
      replace(ask, h('h2', { class: 'gc-q' }, clip.ask), h('div', { class: 'options options-long' }, buttons), foot);
      ask.answer = (chosen) => {
        const good = chosen === clip.answer;
        results.push(good);
        buttons.forEach((b, i) => {
          b.disabled = true;
          if (options[i] === clip.answer) b.classList.add('correct');
          else if (options[i] === chosen) b.classList.add('wrong');
        });
        const go = h('button', { class: 'btn btn-primary btn-lg', type: 'button', onClick: next }, results.length === clips.length ? 'النتيجة' : 'اللقطة التالية');
        replace(foot,
          h('p', { class: good ? 'good-text' : 'bad-text', role: 'status' }, good ? 'صح' : 'مو هذي. اسمعها مرة ثانية وركّز على هالكلمات'),
          h('ul', { class: 'gc-words' }, clip.words.map(([w, ar]) => h('li', null, speakButton(w), en(w), h('span', { class: 'muted' }, ar)))),
          go);
        go.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };
    }

    function answer(chosen) {
      if (answered) return;
      answered = true;
      skipBtn.hidden = true;
      ask.answer(chosen);
    }

    function next() {
      player.stop();
      const total = clips.length;
      if (!total) { location.hash = '#/podcasts/lines'; return; }
      if (results.length < total) {
        show();
        play();
        box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }
      const ok = results.filter(Boolean).length;
      const res = update((s) => finishLines(s, clipKey(game), ok, total, game.title));
      const other = CLIP_GAMES.slice(CLIP_GAMES.indexOf(game) + 1).concat(CLIP_GAMES).find((g) => g !== game && !getState().gameLines[clipKey(g)]?.done);
      player.destroy();
      body.replaceWith(h('div', { class: 'card summary' },
        h('div', { class: 'gl-end' }, gameScene(game.scene)),
        h('h2', null, ok === total ? 'علامة كاملة' : `${ok} من ${total}`),
        h('p', { class: 'muted' }, res.passed ? ['فهمت لقطات ', en(game.title)] : `تحتاج ${linesNeeded(total)} صح. اسمعها مرة ثانية وأعدها`),
        res.points ? h('p', { class: 'good-text' }, `كسبت ${points(res.points)}`) : null,
        h('div', { class: 'row-center gap wrap' },
          res.passed && other ? h('a', { class: 'btn btn-primary btn-lg', href: `#/podcasts/clips/${other.id}` }, 'التالي: ', en(other.title)) : h('button', { class: 'btn btn-primary btn-lg', type: 'button', onClick: () => ctx.refresh() }, 'أعد اللقطات'),
          h('a', { class: 'btn btn-ghost btn-lg', href: '#/podcasts/lines' }, 'كل الألعاب'))));
      scrollTo(0, 0);
    }

    const body = h('div', { class: 'gc-body' }, top,
      h('div', { class: 'gc-stage' }, box, note,
        h('div', { class: 'gc-controls' }, playBtn,
          h('button', { class: 'btn btn-ghost', type: 'button', onClick: () => play(SLOW) }, 'بطيء'), ccBtn, skipBtn)),
      ask);
    show();

    const onKey = (e) => {
      if (e.target.closest?.('input, textarea')) return;
      if (/^[1-4]$/.test(e.key) && !answered) ask.querySelectorAll('.option')[Number(e.key) - 1]?.click();
    };
    addEventListener('keydown', onKey);
    ctx.onCleanup(() => removeEventListener('keydown', onKey));

    return h('div', { class: 'page gl-page gc-page' },
      h('a', { href: '#/podcasts/lines', class: 'link back' }, icon('arrowRight', 16), 'كل الألعاب'),
      h('header', { class: 'gc-head' }, h('h1', null, en(game.title)), h('p', { class: 'muted' }, 'من قناة ', en(game.by), ' الرسمية')),
      body);
  },
};

export default [page];
