// «جمل ألعاب»: تبويب داخل البودكاست (أوله لقطات الألعاب نفسها من gameClips.js)، وصفحة لكل عالم (اسمع، افهم، اضغط أي كلمة)، واختبار سمع من 10 أسئلة.
import { h, en, mixed, replace } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { navigate } from '../core/router.js';
import { LINES } from '../config.js';
import { LINE_WORLDS, GAME_LINES, worldById } from '../data/gameLines.js';
import { MIX, gapParts, linesNeeded, linesTest, finishLines, mixOpen, worldsDone } from '../engine/gameLines.js';
import { speech } from '../services/speech.js';
import { icon } from '../ui/icons.js';
import { chip, emptyState, levelBadge, progressBar, speakButton } from '../ui/components.js';
import { gameScene } from '../ui/gameScenes.js';
import { sentenceBoard } from '../ui/sentenceBoard.js';
import { wordText } from '../ui/wordText.js';
import { clipsSection } from './gameClips.js';

const SLOW = 0.72;
const ui = { hide: false };

const like = (w) => h('span', { class: 'gl-like' }, 'بأجواء ', w.like.flatMap((g, i) => [i ? ' و' : null, h('bdi', { dir: 'ltr', lang: 'en' }, g)]));
const points = (n) => `${n} ${n >= 3 && n <= 10 ? 'نقاط' : 'نقطة'}`;
const score = (rec, total) => (rec?.done ? chip(`${rec.best}/${total}`, 'good') : rec ? chip(`أفضل نتيجة ${rec.best}/${total}`, 'soft') : null);

/** محتوى تبويب «جمل ألعاب» في صفحة البودكاست */
export function linesTab() {
  const s = getState();
  const left = LINES.mixAfter - worldsDone(s).length;
  return [
    clipsSection(),
    h('h2', { class: 'gl-title' }, 'جمل بأجواء الألعاب'),
    h('p', { class: 'gl-intro' }, `${GAME_LINES.length} جملة بصوت مسار، تشتغل بدون إنترنت، ومع كل عالم اختبار بسيط`),
    h('div', { class: 'gl-grid' }, LINE_WORLDS.map((w) => h('a', { class: 'gl-card', href: `#/podcasts/lines/${w.id}` },
      gameScene(w.id),
      h('div', { class: 'gl-card-body' },
        h('div', { class: 'gl-card-head' }, h('h3', null, w.title), levelBadge(w.level)),
        like(w),
        h('p', null, w.desc),
        score(s.gameLines[w.id], w.lines.length))))),
    left > 0
      ? h('p', { class: 'muted small gl-note' }, `انجح في ${left === 1 ? 'عالم واحد بعد' : `${left === 2 ? 'عالمين' : `${left} عوالم`}`} وينفتح لك الاختبار المخلوط`)
      : h('a', { class: 'card link-card across', href: `#/podcasts/lines/${MIX}/test` },
        h('div', { class: 'grow' }, h('h3', null, 'الاختبار المخلوط'), h('p', { class: 'muted small' }, `${LINES.mix} جمل عشوائية من العوالم اللي نجحت فيها`)),
        score(s.gameLines[MIX], LINES.mix), icon('arrowLeft', 18)),
    h('p', { class: 'muted small gl-note' }, 'اللقطات ملك أصحابها وتشتغل من قنواتهم الرسمية، والجمل بأجواء الألعاب من كتابة مسار'),
  ];
}

const missing = () => h('div', { class: 'page' }, emptyState('game', 'العالم غير موجود', '', h('a', { class: 'btn btn-primary', href: '#/podcasts/lines' }, 'كل العوالم')));

// ---------------- صفحة العالم ----------------

const worldPage = {
  id: 'game-lines',
  path: '/podcasts/lines/:id',
  title: 'جمل ألعاب',
  render(ctx) {
    const w = worldById(ctx.params.id);
    if (!w) return missing();
    const rec = getState().gameLines[w.id];
    const { paraEls, pop, onPageClick } = wordText(ctx, { text: w.lines.map((l) => l.en), glossary: w.glossary, level: w.level });
    speech.preload([w.lines[0].en]);

    // مشغّل واحد للصفحة: جملة وحدها أو الكل بالترتيب
    let cur = null;
    let timer = 0;
    const rows = [];
    const allBtn = h('button', { class: 'btn btn-ghost', type: 'button', onClick: () => (allBtn.dataset.on ? stop() : play(0, { all: true })) }, icon('play', 16), 'شغّل الكل');
    const mark = (i, all = false) => {
      rows.forEach((r, k) => r.sync(k === i));
      if (all) allBtn.dataset.on = '1'; else delete allBtn.dataset.on;
      allBtn.replaceChildren(icon(all ? 'pause' : 'play', 16), all ? 'إيقاف' : 'شغّل الكل');
    };
    const stop = () => { cur = null; clearTimeout(timer); speech.stop(); mark(-1); };
    function play(i, { all = false, rate = 1 } = {}) {
      clearTimeout(timer);
      const u = cur = speech.speak(w.lines[i].en, { rate });
      if (!u) return;
      mark(i, all);
      if (all) rows[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
      u.onend = () => {
        if (cur !== u) return;
        if (!all || i + 1 >= w.lines.length) { mark(-1); return; }
        timer = setTimeout(() => (speech.speaking ? mark(-1) : play(i + 1, { all })), 450); // ضغط على كلمة بين جملتين؟ نوقف
      };
      u.onstop = u.onerror = () => { if (cur === u) mark(-1); };
    }
    ctx.onCleanup(stop);

    w.lines.forEach((l, i) => {
      const btn = h('button', { class: 'pod-ctrl gl-play', type: 'button', onClick: () => (row.classList.contains('on') ? stop() : play(i)) });
      const text = h('div', { class: 'gl-text' }, paraEls[i],
        h('p', { class: 'gl-ar' }, l.ar),
        h('p', { class: 'gl-key' }, h('bdi', { dir: 'ltr', lang: 'en' }, l.key), h('span', { dir: 'rtl' }, mixed(l.keyAr))));
      const show = h('button', { class: 'btn btn-ghost btn-sm gl-show', type: 'button', onClick: () => row.classList.add('open') }, 'اكشف الجملة');
      const row = h('li', { class: 'gl-line' }, btn, text, show,
        h('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'aria-label': `بطيء: الجملة ${i + 1}`, onClick: () => play(i, { rate: SLOW }) }, 'بطيء'));
      row.sync = (on) => {
        row.classList.toggle('on', on);
        btn.replaceChildren(icon(on ? 'pause' : 'play', 18));
        btn.setAttribute('aria-label', on ? 'أوقف' : `شغّل الجملة ${i + 1}`);
      };
      row.sync(false);
      rows.push(row);
    });

    const list = h('ul', { class: 'gl-lines card' }, rows);
    const hideBtn = h('button', { class: 'chip-btn', type: 'button', onClick: () => { ui.hide = !ui.hide; syncHide(); } }, 'اسمع بدون نص');
    const syncHide = () => {
      list.classList.toggle('hide', ui.hide);
      hideBtn.classList.toggle('on', ui.hide);
      hideBtn.setAttribute('aria-pressed', String(ui.hide));
      rows.forEach((r) => r.classList.remove('open'));
    };
    syncHide();

    return h('div', { class: 'page gl-page', onClick: onPageClick },
      h('a', { href: '#/podcasts/lines', class: 'link back' }, icon('arrowRight', 16), 'كل العوالم'),
      h('header', { class: 'gl-head' },
        gameScene(w.id),
        h('div', { class: 'gl-head-text' },
          h('div', { class: 'row gap-sm wrap' }, levelBadge(w.level), like(w), score(rec, w.lines.length)),
          h('h1', null, w.title),
          h('p', { class: 'muted' }, w.desc),
          h('div', { class: 'row gap-sm wrap' }, allBtn, hideBtn))),
      list,
      h('div', { class: 'card gl-cta' },
        h('div', { class: 'grow' }, h('h3', null, 'سمعتها كلها؟'), h('p', { class: 'muted small' }, `${w.lines.length} أسئلة سمع. تنجح إذا جاوبت ${linesNeeded(w.lines.length)} صح`)),
        h('a', { class: 'btn btn-primary btn-lg', href: `#/podcasts/lines/${w.id}/test` }, rec ? 'أعد الاختبار' : 'ابدأ الاختبار')),
      pop);
  },
};

// ---------------- الاختبار ----------------

/** يرسم سؤالاً: nodes، و mark(جوابك)، و buttons للأرقام. answer(صح؟، جوابك) تُستدعى مرة واحدة */
function lineQuestion(q, answer) {
  const { line } = q;
  if (q.type === 'order') {
    const board = sentenceBoard(line.en, { onDone: (slips) => answer(slips <= 1) });
    return { label: 'رتّب اللي سمعته', nodes: board.nodes, mark: () => { if (!board.finished) board.reveal(); }, backup: line.ar };
  }
  const arabic = q.type === 'mean';
  const buttons = q.options.map((o, i) => h('button', { class: `option ${arabic ? '' : 'option-en'}`, type: 'button', dir: arabic ? 'rtl' : 'ltr', onClick: () => answer(o === q.answer, o) },
    h('span', { class: 'opt-num' }, i + 1), h('span', { class: 'opt-text' }, o)));
  const [before, after] = arabic ? [] : gapParts(line);
  const blank = h('span', { class: 'blank' }, '\u00a0');
  return {
    label: arabic ? 'وش معنى اللي سمعته؟' : 'وش الكلمة الناقصة؟',
    nodes: [arabic ? null : h('p', { class: 'cloze', dir: 'ltr', lang: 'en' }, before, blank, after),
      h('div', { class: `options ${arabic ? 'options-long' : 'options-3'}` }, buttons)],
    buttons,
    mark: (chosen) => {
      buttons.forEach((b, i) => {
        b.disabled = true;
        if (q.options[i] === q.answer) b.classList.add('correct');
        else if (q.options[i] === chosen) b.classList.add('wrong');
      });
      blank.textContent = q.answer;
      blank.classList.add('filled');
    },
    backup: arabic ? line.en : line.ar,
  };
}

const testPage = {
  id: 'game-lines-test',
  path: '/podcasts/lines/:id/test',
  title: 'اختبار جمل ألعاب',
  chrome: false,
  render(ctx) {
    const { id } = ctx.params;
    const w = worldById(id);
    const items = linesTest(getState(), id);
    if (!items) return missing();
    const home = w ? `/podcasts/lines/${id}` : '/podcasts/lines';
    const title = w ? w.title : 'الاختبار المخلوط';
    const el = h('div', { class: 'review quiz gl-test' });
    const results = [];
    let q = null; // { item, view, done }

    const listen = (rate = 1) => {
      const now = q;
      const u = speech.speak(now.item.line.en, { rate });
      // الصوت ما وصل: نكتب البديل عشان ما يعلق السؤال
      if (u) u.onerror = () => { now.say.hidden = false; };
    };

    function answer(correct, chosen = null) {
      if (q.done) return;
      q.done = true;
      const { line } = q.item;
      results.push({ line, correct });
      q.view.mark(chosen);
      const last = results.length === items.length;
      const go = h('button', { class: 'btn btn-primary btn-lg', type: 'button', onClick: next }, last ? 'النتيجة' : 'التالي', h('kbd', null, 'Enter'));
      replace(el.querySelector('.review-foot'), go);
      el.querySelector('.review-card').append(h('div', { class: `feedback ${correct ? 'good' : 'bad'}`, role: 'status' },
        h('strong', { class: 'fb-head' }, icon(correct ? 'check' : 'x', 16), correct ? 'صح' : 'مو هذي'),
        h('div', { class: 'gl-say' }, speakButton(line.en), h('div', null, en(line.en, 'gl-say-en'), h('p', null, line.ar)))));
      go.focus({ preventScroll: true });
      go.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function next() {
      speech.stop();
      if (results.length === items.length) { finish(); return; }
      const item = items[results.length];
      const view = lineQuestion(item, answer);
      const say = h('p', { class: 'muted', hidden: true, dir: 'auto' }, view.backup);
      q = { item, view, say, done: false };
      replace(el,
        h('div', { class: 'review-top' },
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'خروج', title: 'خروج', onClick: () => navigate(home) }, icon('x', 20)),
          progressBar(results.length / items.length, { label: title }),
          h('span', { class: 'pill' }, h('span', { dir: 'ltr' }, `${results.length + 1} / ${items.length}`))),
        h('div', { class: 'review-card card' }, h('div', { class: 'question' },
          h('div', { class: 'card-tags muted small' }, title),
          h('div', { class: 'gl-hear' },
            h('button', { class: 'listen-btn', type: 'button', 'aria-label': 'اسمع مرة ثانية', title: 'اسمع مرة ثانية', onClick: () => listen() }, icon('speaker', 32)),
            h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onClick: () => listen(SLOW) }, 'بطيء')),
          h('p', { class: 'q-label' }, view.label), say, view.nodes)),
        h('div', { class: 'review-foot' }, h('button', { class: 'btn btn-ghost', type: 'button', onClick: () => answer(false) }, 'ما عرفت')));
      listen();
      const ahead = items[results.length + 1];
      if (ahead) speech.preload([ahead.line.en]);
    }

    function finish() {
      q = null;
      const ok = results.filter((r) => r.correct).length;
      const res = update((s) => finishLines(s, id, ok, items.length));
      const wrong = results.filter((r) => !r.correct);
      const following = w && LINE_WORLDS.slice(LINE_WORLDS.indexOf(w) + 1).concat(LINE_WORLDS).find((x) => !getState().gameLines[x.id]?.done);
      const mixNow = res.first && w && mixOpen(getState()) && !getState().gameLines[MIX];
      replace(el, h('div', { class: 'card summary' },
        w ? h('div', { class: 'gl-end' }, gameScene(id)) : null,
        h('h2', null, ok === items.length ? 'علامة كاملة' : `${ok} من ${items.length}`),
        h('p', { class: 'muted' }, res.passed ? `نجحت في «${title}»` : `تحتاج ${linesNeeded(items.length)} صح. اسمع الجمل مرة ثانية وأعده`),
        res.points ? h('p', { class: 'good-text' }, `كسبت ${points(res.points)}`) : null,
        mixNow ? h('p', null, 'وانفتح لك الاختبار المخلوط') : null,
        wrong.length ? h('div', { class: 'mistakes' }, h('h3', null, 'اللي فاتك'),
          h('ul', { class: 'gl-missed' }, wrong.map(({ line }) => h('li', { class: 'gl-say' }, speakButton(line.en), h('div', null, en(line.en, 'gl-say-en'), h('p', null, line.ar)))))) : null,
        h('div', { class: 'row-center gap wrap' },
          !res.passed ? h('button', { class: 'btn btn-primary btn-lg', type: 'button', onClick: () => ctx.refresh() }, 'أعد الاختبار')
            : following ? h('a', { class: 'btn btn-primary btn-lg', href: `#/podcasts/lines/${following.id}` }, `التالي: ${following.title}`)
              : h('button', { class: 'btn btn-primary btn-lg', type: 'button', onClick: () => ctx.refresh() }, 'العب مرة ثانية'),
          h('a', { class: 'btn btn-ghost btn-lg', href: `#${res.passed ? '/podcasts/lines' : home}` }, res.passed || !w ? 'كل العوالم' : 'اسمع الجمل'))));
      scrollTo(0, 0);
    }

    const onKey = (e) => {
      if (!q) return;
      if (e.key === 'Enter' && q.done) { e.preventDefault(); next(); }
      else if (e.key === ' ') { e.preventDefault(); listen(); }
      else if (!q.done && /^[1-4]$/.test(e.key)) q.view.buttons?.[Number(e.key) - 1]?.click();
    };
    addEventListener('keydown', onKey);
    ctx.onCleanup(() => { removeEventListener('keydown', onKey); speech.stop(); });
    next();
    return h('div', { class: 'page test-page' }, el);
  },
};

export default [worldPage, testPage];
