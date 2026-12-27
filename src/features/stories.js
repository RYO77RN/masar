// مكتبة القصص + القارئ التفاعلي (اضغط على أي كلمة لمعناها، استمع للقصة، اختبار فهم في النهاية).
import { arMinutes } from '../core/time.js';
import { h, en, replace } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { pct, shuffle } from '../core/util.js';
import { ECONOMY } from '../config.js';
import { STORIES, BOOKS, bookById, storyById, GENRES, genreLabel } from '../data/stories.js';
import { LEVELS, levelInfo, levelIndex } from '../data/levels.js';
import { lexicon, POS_LABELS } from '../data/lexicon.js';
import { coverArt } from '../ui/art.js';
import { coverage, coverageLabel } from '../engine/reading.js';
import { spend, addPoints, addCapped } from '../engine/economy.js';
import { storyPrompt, validateStory } from '../engine/ai.js';
import { ai } from '../services/ai.js';
import { today } from '../core/date.js';
import { speech } from '../services/speech.js';
import { icon } from '../ui/icons.js';
import { wordText, readAloud } from '../ui/wordText.js';
import { pageHeader, levelBadge, chip, speakButton, toast, confirmDialog, progressBar, emptyState } from '../ui/components.js';
import { navigate } from '../core/router.js';

export const isUnlocked = (s, st) => st.free || st.ai || Boolean(st.book) || s.economy.unlocked.stories.includes(st.id);
const storyCost = (st) => levelInfo(st.level).storyCost;

/** يجد القصة: من المكتبة أو من قصص Gemini المحفوظة */
export const findStory = (id, s = getState()) => storyById(id) || s.aiStories.find((x) => x.id === id) || null;

export async function unlockStory(st) {
  const cost = storyCost(st);
  const s = getState();
  if (s.economy.points < cost) {
    toast(`تحتاج ${cost} نقطة لفتح هذه القصة، عندك ${s.economy.points}. أكمل جلساتك والستريك لتجمع نقاط.`, 'warn', 4500);
    return false;
  }
  const ok = await confirmDialog('فتح قصة', `فتح «${st.title}» مقابل ${cost} نقطة؟ (رصيدك ${s.economy.points})`, { okLabel: `افتح بـ ${cost} نقطة` });
  if (!ok) return false;
  const done = update((st2) => {
    if (!spend(st2, cost, `فتح قصة: ${st.title}`)) return false;
    st2.economy.unlocked.stories.push(st.id);
    return true;
  });
  if (done) { toast('فُتحت القصة', 'good'); }
  return done;
}

function storyCard(st, s) {
  const unlocked = isUnlocked(s, st);
  const cov = coverage(st, s);
  const label = coverageLabel(cov.ratio);
  const prog = s.stories[st.id];
  return h('button', {
    class: `story-card ${unlocked ? '' : 'locked'}`,
    onClick: async () => {
      if (unlocked || await unlockStory(st)) navigate(`/stories/${st.id}`);
    },
  },
  h('div', { class: `story-cover g-${st.genre}` }, coverArt(st.genre),
    levelBadge(st.level),
    unlocked ? (prog?.completed ? h('span', { class: 'cover-tag' }, icon('check', 14), 'مقروءة') : st.ai ? h('span', { class: 'cover-tag' }, 'Gemini') : st.free ? h('span', { class: 'cover-tag' }, 'مجانية') : null)
      : h('span', { class: 'cover-tag lock' }, icon('lock', 14), `${storyCost(st)} نقطة`),
    h('div', { class: 'cover-title', dir: 'ltr', lang: 'en' }, st.title)),
  h('div', { class: 'story-body' },
    h('strong', { class: 'story-title-ar' }, st.titleAr),
    h('div', { class: 'row wrap' },
      chip(genreLabel(st.genre)),
      chip(arMinutes(st.minutes)),
      chip(`تعرف ${pct(cov.ratio)} من كلماتها`, label.kind))));
}

const chaptersDone = (b, s) => b.chapters.filter((c) => s.stories[c.id]?.completed).length;
const nextChapter = (b, s) => b.chapters.find((c) => !s.stories[c.id]?.completed) || b.chapters[0];

/** غلاف كتاب على الرف: كعب ملوّن بالتصنيف، وتقدّم الفصول */
function bookCard(b, s) {
  const done = chaptersDone(b, s);
  return h('a', { class: `book-card g-${b.genre}`, href: `#/books/${b.id}` },
    h('div', { class: 'book-cover' }, coverArt(b.genre),
      levelBadge(b.level),
      h('div', { class: 'cover-title', dir: 'ltr', lang: 'en' }, b.title),
      h('small', { dir: 'ltr', lang: 'en' }, `${b.chapters.length} chapters`)),
    h('div', { class: 'book-info' },
      h('strong', null, b.titleAr),
      h('p', { class: 'muted small' }, b.descAr),
      h('div', { class: 'row wrap' }, chip(genreLabel(b.genre)), chip(arMinutes(b.minutes)), done ? chip(done === b.chapters.length ? 'خلّصته' : `${done} من ${b.chapters.length} فصول`, 'good') : null)));
}

// فلاتر المكتبة تبقى بين الزيارات (في نفس الجلسة)
const ui = { level: null, genre: 'all', unread: false };

/** كلمات تتعلّمها الآن (ضعيفة الثبات) — تُعطى لـ Gemini ليكتب القصة حولها */
function learningWords(s, n = 8) {
  const lv = levelIndex(s.profile.level);
  const mine = Object.entries(s.cards)
    .filter(([, c]) => c.reps && (c.s ?? c.stability ?? 0) < 21)
    .map(([id]) => lexicon.get(id)).filter(Boolean)
    .filter((e) => levelIndex(e.level) <= lv && /^[a-z]+$/.test(e.w));
  return shuffle(mine).slice(0, n).map((e) => e.w);
}

function aiStoryBox(ctx, s) {
  if (!ai.ready) {
    return h('section', { class: 'card ai-box' },
      h('div', { class: 'ai-box-head' }, h('span', { class: 'ai-mark' }, icon('pen', 18)),
        h('div', null, h('h2', null, 'قصص تُكتب لك مع Gemini'),
          h('p', { class: 'muted small' }, 'اربط Gemini (مجاناً بمفتاحك من Google) ويكتب لك قصة جديدة على مستواك، بالتصنيف اللي تحبه، وحول الكلمات اللي تتعلمها الآن.'))),
      h('a', { class: 'btn btn-soft', href: '#/voice' }, icon('plus', 16), 'اربط Gemini'));
  }
  let genre = ui.genre !== 'all' ? ui.genre : 'adventure';
  let useMine = true;
  const status = h('div', { class: 'muted small', 'aria-live': 'polite' });
  const btn = h('button', { class: 'btn btn-primary', onClick: write }, icon('pen', 16), 'اكتب لي قصة');
  async function write() {
    const st0 = getState();
    const level = ui.level && ui.level !== 'all' ? ui.level : st0.profile.level;
    const words = useMine ? learningWords(st0) : [];
    btn.disabled = true;
    status.textContent = `Gemini يكتب قصة ${genreLabel(genre)} لمستوى ${level}${words.length ? ` بكلماتك (${words.slice(0, 4).join('، ')}…)` : ''}…`;
    try {
      const { system, user } = storyPrompt({ level, genre, words });
      const raw = await ai.generate({ system, messages: [{ role: 'user', text: user }], temperature: 1 });
      const story = validateStory(raw, { level, genre, words, id: `ai-${Date.now().toString(36)}` });
      update((x) => { x.aiStories.unshift(story); x.aiStories = x.aiStories.slice(0, 30); });
      toast('قصتك جاهزة', 'good');
      navigate(`/stories/${story.id}`);
    } catch (err) {
      status.textContent = '';
      toast(err.message || 'تعذّر إنشاء القصة', 'bad', 5000);
    } finally { btn.disabled = false; }
  }
  const mine = s.aiStories;
  return h('section', { class: 'card ai-box' },
    h('div', { class: 'ai-box-head' }, h('span', { class: 'ai-mark' }, icon('pen', 18)),
      h('div', null, h('h2', null, 'اطلب قصة من Gemini'),
        h('p', { class: 'muted small' }, `قصة جديدة كل مرة على مستواك. إنهاؤها مع الاختبار = ${ECONOMY.earn.aiStory} نقاط.`))),
    h('div', { class: 'row gap wrap ai-controls' },
      h('select', { class: 'input', 'aria-label': 'التصنيف', onChange: (e) => { genre = e.target.value; } },
        GENRES.map((g) => h('option', { value: g.id, selected: g.id === genre }, g.label))),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: useMine, onChange: (e) => { useMine = e.target.checked; } }), 'حول كلماتي اللي أتعلمها'),
      btn),
    status,
    mine.length ? h('div', { class: 'story-grid ai-grid' }, mine.slice(0, 6).map((st) => storyCard(st, s))) : null,
    mine.length > 6 ? h('p', { class: 'muted small' }, `وعندك ${mine.length - 6} قصص أقدم، تظهر في تبويب «الكل».`) : null);
}

const library = {
  id: 'stories',
  path: '/stories',
  title: 'القصص',
  nav: { label: 'القصص والكتب', short: 'القصص', icon: 'book', order: 5, href: '/stories', mobile: true },
  render(ctx) {
    const s = getState();
    if (!ui.level) ui.level = s.profile.level;
    const all = [...STORIES, ...s.aiStories.slice(6)];
    const read = STORIES.filter((st) => s.stories[st.id]?.completed).length;

    const tabs = h('div', { class: 'tabs story-tabs', role: 'tablist' },
      [{ id: 'all', label: 'الكل' }, ...LEVELS.map((l) => ({ id: l.id, label: l.id }))].map((t) => {
        const list = t.id === 'all' ? STORIES : STORIES.filter((x) => x.level === t.id);
        const done = list.filter((x) => s.stories[x.id]?.completed).length;
        return h('button', { class: `tab ${ui.level === t.id ? 'active' : ''}`, role: 'tab', 'aria-selected': String(ui.level === t.id), onClick: () => { ui.level = t.id; ctx.refresh(); } },
          t.label, h('small', { class: 'tab-count' }, `${done}/${list.length}`));
      }));

    const inLevel = all.filter((st) => ui.level === 'all' || st.level === ui.level);
    const present = new Set([...inLevel, ...BOOKS.filter((b) => ui.level === 'all' || b.level === ui.level)].map((st) => st.genre));
    const genres = h('div', { class: 'chips' },
      h('button', { class: `chip-btn ${ui.genre === 'all' ? 'on' : ''}`, onClick: () => { ui.genre = 'all'; ctx.refresh(); } }, 'كل التصنيفات'),
      GENRES.filter((g) => present.has(g.id)).map((g) => h('button', { class: `chip-btn ${ui.genre === g.id ? 'on' : ''}`, onClick: () => { ui.genre = g.id; ctx.refresh(); } }, g.label)),
      h('button', { class: `chip-btn ${ui.unread ? 'on' : ''}`, onClick: () => { ui.unread = !ui.unread; ctx.refresh(); } }, 'غير المقروءة'));

    const list = inLevel.filter((st) => (ui.genre === 'all' || st.genre === ui.genre) && (!ui.unread || !s.stories[st.id]?.completed));
    const levelSections = (ui.level === 'all' ? LEVELS : LEVELS.filter((l) => l.id === ui.level)).map((l) => {
      const items = list.filter((st) => st.level === l.id);
      const books = BOOKS.filter((b) => b.level === l.id && (ui.genre === 'all' || b.genre === ui.genre) && (!ui.unread || chaptersDone(b, s) < b.chapters.length));
      if (!items.length && !books.length) return null;
      return h('section', { class: `story-level ${l.id === s.profile.level ? 'current' : ''}` },
        h('h2', null, levelBadge(l.id), ` ${l.name}`, l.id === s.profile.level ? chip('مستواك', 'brand') : null),
        books.length ? [h('h3', { class: 'shelf-title' }, 'كتب بفصول'), h('div', { class: 'book-grid' }, books.map((b) => bookCard(b, s)))] : null,
        items.length ? [books.length ? h('h3', { class: 'shelf-title' }, 'قصص قصيرة') : null, h('div', { class: 'story-grid' }, items.map((st) => storyCard(st, s)))] : null);
    });

    return h('div', { class: 'page' },
      pageHeader('القصص والكتب', 'اختر قصة تعرف 95% من كلماتها أو أكثر، فتفهم الباقي من السياق. كلها مقروءة بصوت طبيعي',
        chip(`قرأت ${read} من ${STORIES.length} قصة`, read ? 'good' : 'soft')),
      tabs, genres,
      levelSections.some(Boolean) ? levelSections : emptyState('book', 'ما في قصص بهذا الفلتر', 'جرّب تصنيفاً آخر أو اختر «الكل».'),
      aiStoryBox(ctx, s));
  },
};

// ---------------- صفحة الكتاب ----------------

const bookPage = {
  id: 'book',
  path: '/books/:id',
  title: 'كتاب',
  render(ctx) {
    const b = bookById(ctx.params.id);
    if (!b) return emptyState('book', 'الكتاب غير موجود', '', h('a', { class: 'btn btn-primary', href: '#/stories' }, 'المكتبة'));
    const s = getState();
    const done = chaptersDone(b, s);
    const next = nextChapter(b, s);
    const cov = coverage({ text: b.chapters.flatMap((c) => c.text), glossary: b.chapters.flatMap((c) => c.glossary) }, s);
    const label = coverageLabel(cov.ratio);
    return h('div', { class: 'page book-page' },
      h('a', { href: '#/stories', class: 'link back' }, icon('arrowRight', 16), 'المكتبة'),
      h('section', { class: `book-hero g-${b.genre}` },
        h('div', { class: 'book-cover' }, coverArt(b.genre), levelBadge(b.level), h('div', { class: 'cover-title', dir: 'ltr', lang: 'en' }, b.title), h('small', { dir: 'ltr', lang: 'en' }, `${b.chapters.length} chapters`)),
        h('div', { class: 'grow' },
          h('h1', null, b.titleAr),
          h('p', null, b.descAr),
          b.origin ? h('p', { class: 'muted small en', dir: 'ltr', lang: 'en' }, b.origin) : null,
          h('div', { class: 'row wrap' }, chip(genreLabel(b.genre)), chip(arMinutes(b.minutes)), chip(`تعرف ${pct(cov.ratio)} من كلماته`, label.kind)),
          progressBar(done / b.chapters.length, { kind: 'good' }),
          h('div', { class: 'row gap wrap' },
            h('a', { class: 'btn btn-primary', href: `#/stories/${next.id}` }, done && done < b.chapters.length ? `كمّل من الفصل ${next.n}` : done ? 'اقرأه من جديد' : 'ابدأ القراءة', icon('arrowLeft', 16)),
            h('small', { class: 'muted' }, `${done} من ${b.chapters.length} فصول`)))),
      h('section', { class: 'card' },
        h('h2', null, 'الفصول'),
        h('ol', { class: 'chapter-list' }, b.chapters.map((c) => {
          const rec = s.stories[c.id];
          return h('li', null, h('a', { href: `#/stories/${c.id}` },
            h('span', { class: 'chapter-n en' }, c.n),
            h('span', { class: 'grow' }, h('strong', { dir: 'ltr', lang: 'en', class: 'en' }, c.title), h('small', { class: 'muted' }, c.titleAr)),
            rec?.completed ? chip(`${rec.score}/${c.questions.length}`, 'good') : rec?.opened ? chip('بدأته', 'soft') : chip(arMinutes(c.minutes))));
        }))));
  },
};

// ---------------- القارئ ----------------

const reader = {
  id: 'story-reader',
  path: '/stories/:id',
  title: 'قراءة قصة',
  render(ctx) {
    const st = findStory(ctx.params.id);
    if (!st) return h('div', { class: 'page' }, h('p', null, 'القصة غير موجودة.'), h('a', { href: '#/stories', class: 'btn btn-ghost' }, 'المكتبة'));
    const s = getState();
    if (!isUnlocked(s, st)) {
      return h('div', { class: 'page center-page' }, icon('lock', 40), h('h2', null, st.title),
        h('p', { class: 'muted' }, `هذه القصة مقفلة، افتحها بـ ${storyCost(st)} نقطة.`),
        h('button', { class: 'btn btn-primary', onClick: async () => { if (await unlockStory(st)) ctx.refresh(); } }, 'افتح القصة'));
    }
    update((x) => { x.stories[st.id] = { ...(x.stories[st.id] || {}), opened: Date.now() }; }, { silent: true });

    const book = st.book ? bookById(st.book) : null;
    const cov = coverage(st, s);
    const label = coverageLabel(cov.ratio);
    const { paraEls, pop, onPageClick } = wordText(ctx, st);
    const readBtn = readAloud(ctx, paraEls, st.text, book ? 'استمع للفصل' : 'استمع للقصة');
    speech.preload([st.text[0], st.glossary[0]?.[0] || '']);

    const quiz = buildQuiz(st, ctx);
    const view = h('div', { class: 'page reader', onClick: onPageClick },
      book ? h('a', { href: `#/books/${book.id}`, class: 'link back' }, icon('arrowRight', 16), book.titleAr)
        : h('a', { href: '#/stories', class: 'link back' }, icon('arrowRight', 16), 'المكتبة'),
      h('header', { class: 'reader-head' },
        h('div', { class: 'row gap-sm' }, levelBadge(st.level), book ? chip(`الفصل ${st.n} من ${book.chapters.length}`) : null, chip(arMinutes(st.minutes))),
        h('h1', { dir: 'ltr', lang: 'en', class: 'en' }, st.title),
        h('p', { class: 'muted' }, st.titleAr),
        h('div', { class: 'coverage-box' },
          h('div', { class: 'row gap-sm' }, h('strong', null, `تغطية مفرداتك: ${pct(cov.ratio)}`), chip(label.text, label.kind)),
          progressBar(cov.ratio, { kind: label.kind === 'ok' ? 'good' : label.kind }),
          h('small', { class: 'muted' }, 'الكلمات المسطّرة غير معروفة لك بعد، اضغط على أي كلمة لمعناها ونطقها وإضافتها للمراجعة.')),
        h('div', { class: 'row gap' }, readBtn)),
      h('article', { class: 'story-text card' }, paraEls),
      h('section', { class: 'card glossary' },
        h('h2', null, book ? 'كلمات الفصل' : 'كلمات القصة'),
        h('ul', { class: 'word-list' }, st.glossary.map(([w, pos, ar]) => h('li', null, en(w, 'w'), speakButton(w, { pos }), h('span', { class: 'muted small' }, POS_LABELS[pos] || pos), h('span', null, ar))))),
      quiz,
      pop);
    return view;
  },
};

function buildQuiz(st, ctx) {
  const box = h('section', { class: 'card story-quiz' });
  const prev = getState().stories[st.id];
  const qs = st.questions.map((q) => ({ ...q, order: shuffle(q.options.map((_, i) => i)), pick: null }));

  const render = (submitted = false) => {
    replace(box,
      h('h2', null, icon('target', 18), 'اختبار الفهم'),
      prev?.completed && !submitted ? h('p', { class: 'muted small' }, `أكملتها من قبل (${prev.score}/${st.questions.length}).`) : null,
      ...qs.map((q, qi) => h('div', { class: 'sq' },
        h('p', { dir: 'ltr', lang: 'en', class: 'sq-q' }, `${qi + 1}. ${q.q}`),
        h('div', { class: 'sq-opts' }, q.order.map((oi) => h('button', {
          class: `option option-en ${q.pick === oi ? 'picked' : ''} ${submitted && oi === q.answer ? 'correct' : ''} ${submitted && q.pick === oi && oi !== q.answer ? 'wrong' : ''}`,
          dir: 'ltr', disabled: submitted,
          onClick: () => { q.pick = oi; render(false); },
        }, q.options[oi]))))),
      submitted ? null : h('button', {
        class: 'btn btn-primary', disabled: qs.some((q) => q.pick == null),
        onClick: () => submit(),
      }, 'تحقّق من إجاباتي'));
  };

  const submit = () => {
    const score = qs.filter((q) => q.pick === q.answer).length;
    const passed = score >= Math.ceil(st.questions.length * 0.66);
    const firstTime = !getState().stories[st.id]?.completed;
    let earned = 0;
    update((s) => {
      const rec = s.stories[st.id] || {};
      s.stories[st.id] = { ...rec, score: Math.max(rec.score || 0, score), completed: rec.completed || passed, at: Date.now() };
      if (passed && firstTime) {
        earned = st.ai
          ? addCapped(s, 'aiStory', ECONOMY.earn.aiStory, `قصة Gemini: ${st.title}`, today())
          : addPoints(s, ECONOMY.earn.storyComplete, `إنهاء ${st.book ? 'فصل' : 'قصة'}: ${st.title}`);
      }
    });
    render(true);
    const next = passed ? nextStory(st) : null;
    box.append(h('div', { class: `notice ${passed ? 'good' : ''}` },
      icon(passed ? 'trophy' : 'refresh', 16),
      passed
        ? `نتيجتك ${score}/${st.questions.length}.${earned ? ` كسبت ${earned} نقطة` : firstTime && st.ai ? ' (وصلت حد نقاط قصص Gemini اليوم)' : ''}`
        : `نتيجتك ${score}/${st.questions.length}. ارجع للنص وحاول من جديد.`),
    h('div', { class: 'row gap wrap' },
      h('button', { class: 'btn btn-ghost', onClick: () => ctx.refresh() }, 'أعد المحاولة'),
      next ? h('a', { class: 'btn btn-primary', href: `#/stories/${next.id}` }, st.book ? 'الفصل التالي' : 'القصة التالية', icon('arrowLeft', 16))
        : h('a', { class: 'btn btn-soft', href: st.book ? `#/books/${st.book}` : '#/stories' }, st.book ? 'صفحة الكتاب' : 'المكتبة')));
  };

  render(false);
  return box;
}

/** التالي: الفصل الذي بعده في الكتاب، أو أول قصة مفتوحة لم تُقرأ في نفس المستوى */
function nextStory(st) {
  const s = getState();
  if (st.book) return bookById(st.book).chapters[st.n] || null;
  return STORIES.find((x) => x.id !== st.id && x.level === st.level && isUnlocked(s, x) && !s.stories[x.id]?.completed) || null;
}

export default [library, bookPage, reader];
