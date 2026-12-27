// الرئيسية: جلسة اليوم، ولوحة الطريق (وحدتك الآن والوحدات القادمة والمسافة إليها بالكلمات)، ثم التقدّم والاقتراحات.
import { arMinutes } from '../core/time.js';
import { h, mixed } from '../core/dom.js';
import { getState, getLogs } from '../core/store.js';
import { today, formatDate } from '../core/date.js';
import { pct, arNum } from '../core/util.js';
import { analyze } from '../engine/analytics.js';
import { buildQueue } from '../engine/session.js';
import { displayStreak } from '../engine/economy.js';
import { coverage } from '../engine/reading.js';
import { levelUnits, currentUnit, unitProgress, wordsUntil, levelTestReady } from '../engine/path.js';
import { levelIndex, levelInfo, nextLevel } from '../data/levels.js';
import { STORIES, BOOKS } from '../data/stories.js';
import { DIALOGUES } from '../data/dialogues.js';
import { LINE_WORLDS } from '../data/gameLines.js';
import { tipList } from '../ui/tips.js';
import { icon } from '../ui/icons.js';
import { progressBar, statCard, levelBadge } from '../ui/components.js';
import { dailyTip, claimDailyTip } from './tips.js';
import { listenToday } from './podcasts.js';
import { nextLesson } from './grammar.js';
import { tripScene, roadScene } from '../ui/trip.js';
import { art } from '../ui/art.js';
import { currentSkin } from '../services/look.js';
import { currentStep, topProgress } from '../engine/top.js';
import { homeScreenNotice } from '../ui/homeScreen.js';
import { updateNotice } from '../ui/updateNotice.js';

/** لوحة الطريق: وحدتك الآن، ثم الوحدات القادمة والمستوى التالي، وكم كلمة تفصلك عن كل واحدة */
function roadSign(s) {
  const level = s.profile.level;
  const units = levelUnits(level);
  const now = currentUnit(s);
  const next = nextLevel(level);
  const row = (exit, ar, enText, end, here, href) => h('a', { class: `sign-row ${here ? 'now' : ''}`, href },
    h('span', { class: 'sign-exit' }, exit),
    h('span', { class: 'sign-name' }, h('span', { class: 'sign-ar' }, ar), h('span', { class: 'sign-en', dir: 'ltr', lang: 'en' }, enText)),
    here ? h('span', { class: 'sign-here' }, end) : h('span', { class: 'sign-dist' }, end));
  const ahead = now ? units.filter((u) => u.n >= now.n && (u === now || !s.path.done[u.id])).slice(0, 3) : [];
  const rows = ahead.map((u) => row(u.n, u.title, `Unit ${u.n}`, u === now ? 'أنت هنا' : wordsUntil(s, u).toLocaleString('en'), u === now, u === now ? `#/path/${u.id}` : '#/path'));
  const left = units.reduce((n, u) => n + (s.path.done[u.id] ? 0 : unitProgress(s, u).left), 0);
  if (!now) rows.push(row(level, `اختبار مستوى ${level}`, 'Level test', 'أنت هنا', true, `#/test/${level}`));
  if (next) rows.push(row(next, levelInfo(next).name, levelInfo(next).en, left.toLocaleString('en'), false, '#/path'));
  return h('section', { class: 'road-sign', 'aria-label': 'وحدتك الآن والوحدات القادمة والمسافة إليها بالكلمات' },
    h('div', { class: 'sign-rows' }, rows),
    h('div', { class: 'sign-foot' }, h('span', null, 'المسافة بالكلمات'), h('span', { class: 'en', dir: 'ltr' }, 'Distance in words')));
}

const pick = (pic, ic, title, sub, href) => h('a', { class: 'pick', href },
  art(pic, ic, 18), h('span', { class: 'pick-body' }, h('strong', null, title), h('small', { class: 'muted' }, sub)), icon('arrowLeft', 16));

/** قسم «أشهر 3000 كلمة»: خطوتك فيه، أو تعريف به لمن ما دخله */
const topPick = (s) => {
  const step = currentStep(s);
  const { words } = topProgress(s);
  return pick('top', 'trophy', 'أشهر 3000 كلمة', !words || !step ? '30 خطوة جاهزة، كل خطوة 100 كلمة' : `أنت في الخطوة ${step.n}، ومعك ${words.toLocaleString('en')} كلمة`, '#/top');
};

export default {
  id: 'dashboard',
  path: '/',
  title: 'الرئيسية',
  nav: { label: 'الرئيسية', icon: 'home', order: 1, href: '/', mobile: true },
  render(ctx) {
    const s = getState();
    const a = analyze(s, getLogs());
    const { queue, dueCount, newCount, fixCount } = buildQueue(s);
    const d = s.stats.daily[today()] || { answers: 0, correct: 0 };
    const goal = s.profile.dailyGoal;
    const streak = displayStreak(s, today());
    const reviews = Math.min(dueCount, queue.length);

    // خلصت كلمات الوحدة أو وحدات المستوى؟ الخطوة التالية هي الاختبار، لأنه يفتح ما بعده
    const unit = currentUnit(s);
    const test = unit && unitProgress(s, unit).ready ? { href: `#/test/${unit.id}`, label: `اختبار الوحدة ${unit.n}`, why: `خلصت كلمات «${unit.title}»، باقي اختبارها` }
      : levelTestReady(s) ? { href: `#/test/${s.profile.level}`, label: `اختبار مستوى ${s.profile.level}`, why: `خلصت كل وحدات ${s.profile.level}` } : null;
    const due = reviews ? arNum(reviews, 'مراجعة واحدة', 'مراجعتين', 'مراجعات', 'مراجعة') : '';
    const work = [due, newCount ? arNum(newCount, 'كلمة جديدة', 'كلمتين جديدتين', 'كلمات جديدة', 'كلمة جديدة') : '', fixCount ? `${fixCount} من أخطائك` : ''].filter(Boolean).join('، و');
    const sub = test ? `${test.why}${due ? `، وعندك ${due}` : ''}` : work || 'ما عليك مراجعات الآن';
    const text = [h('h1', null, 'جلسة اليوم'),
        h('p', { class: 'today-sub' }, sub),
        h('div', { class: 'row gap wrap' },
          test ? h('a', { class: 'btn btn-primary btn-lg', href: test.href }, test.label) : null,
          queue.length
            ? h('a', { class: `btn ${test ? 'btn-ghost' : 'btn-primary'} btn-lg`, href: '#/review' }, test ? 'ابدأ المراجعات' : 'ابدأ الجلسة')
            : test ? null : h('a', { class: 'btn btn-primary btn-lg', href: '#/review?mode=extra' }, 'تعلّم 5 كلمات إضافية'))];
    // «لوحة الطريق»: الكلام على سماء المشهد. باقي الأشكال: رحلتها فوق والكلام تحتها
    const scenic = currentSkin().id === 'road';
    const trip = scenic ? roadScene({ done: d.answers, goal, head: text }) : tripScene({ done: d.answers, goal });
    const hero = h('section', { class: `today ${scenic ? 'solo' : ''}` }, scenic ? null : h('div', { class: 'today-text' }, text), roadSign(s));

    const stats = h('section', { class: 'stats-grid' },
      statCard({ label: 'أيام متتالية', value: streak, sub: `أطول سلسلة ${s.economy.best}${s.economy.freezes ? `، وعندك ${s.economy.freezes} تجميد` : ''}` }),
      statCard({ label: 'قوة الذاكرة', value: a.memoryHealth == null ? '–' : pct(a.memoryHealth), sub: a.memoryHealth == null ? 'تظهر بعد أول جلسة' : 'احتمال تذكّر كلماتك الآن' }),
      statCard({ label: 'كلمات تتعلّمها', value: a.studied, sub: `${a.dueNow} مستحقة للمراجعة` }),
      statCard({ label: 'النقاط', value: s.economy.points, sub: 'تفتح بها القصص والألعاب' }));

    // المدرّب الذكي
    const coach = h('section', { class: 'card coach' },
      h('div', { class: 'card-head' }, h('h2', null, 'المدرّب الذكي'), h('a', { href: '#/reports', class: 'link' }, 'التقارير')),
      a.recommendations.length
        ? tipList(a.recommendations.slice(0, 3))
        : h('p', { class: 'muted' }, 'ما فيه نقطة ضعف واضحة الآن'),
      a.reliableSkills.length ? h('div', { class: 'skills-mini' },
        a.skills.filter((x) => x.n).map((x) => h('div', { class: 'skill-row' },
          h('span', null, x.label), progressBar(x.acc ?? 0, { kind: x.acc < 0.7 ? 'bad' : x.acc < 0.85 ? 'warn' : 'good' }), h('span', { class: 'num' }, pct(x.acc))))) : null);

    // التقدم في المستويات
    const levels = h('section', { class: 'card' },
      h('div', { class: 'card-head' }, h('h2', null, 'تقدّمك في المستويات'), h('a', { href: '#/path', class: 'link' }, 'المسار')),
      h('div', { class: 'levels' }, a.levelProgress.map((l) => h('a', { class: `level-row ${l.level === s.profile.level ? 'current' : ''}`, href: `#/path?level=${l.level}` },
        levelBadge(l.level),
        h('div', { class: 'level-bars' },
          h('div', { class: 'stack-bar' },
            h('span', { class: 'seg mastered', style: { width: `${(l.mastered / l.total) * 100}%` } }),
            h('span', { class: 'seg review', style: { width: `${(l.review / l.total) * 100}%` } }),
            h('span', { class: 'seg learning', style: { width: `${(l.learning / l.total) * 100}%` } })),
          h('small', { class: 'muted' }, l.studied || l.mastered + l.review + l.learning
            ? `${l.mastered} متقنة، ${l.review + l.learning} قيد التعلّم، من ${l.total}` : `${l.total} كلمة`))))),
      h('div', { class: 'legend small muted' },
        h('span', null, h('i', { class: 'dot mastered' }), 'متقنة'), h('span', null, h('i', { class: 'dot review' }), 'تتثبّت'), h('span', null, h('i', { class: 'dot learning' }), 'قيد التعلّم')));

    // اقتراحات اليوم: شيء واحد من كل قسم، الأقرب لمستواك
    const near = (x) => Math.abs(levelIndex(x.level) - levelIndex(s.profile.level));
    const unlocked = new Set(s.economy.unlocked.stories);
    const st = STORIES
      .filter((x) => !s.stories[x.id]?.completed && (x.free || unlocked.has(x.id)))
      .map((x) => ({ x, cov: coverage(x, s) }))
      .sort((p, q) => near(p.x) - near(q.x) || q.cov.ratio - p.cov.ratio)[0];
    const reading = BOOKS.map((b) => ({ b, done: b.chapters.filter((c) => s.stories[c.id]?.completed).length }))
      .find(({ b, done }) => done < b.chapters.length && (done || b.chapters.some((c) => s.stories[c.id]?.opened)));
    const chapter = reading?.b.chapters.find((c) => !s.stories[c.id]?.completed);
    const talk = DIALOGUES.filter((x) => !s.dialogues[x.id]?.done).sort((p, q) => near(p) - near(q))[0];
    const lesson = nextLesson(s);
    const world = LINE_WORLDS.filter((x) => !s.gameLines[x.id]?.done).sort((p, q) => near(p) - near(q))[0];
    const listenMin = Math.floor(listenToday(s) / 60);
    const practice = h('section', { class: 'card' },
      h('div', { class: 'card-head' }, h('h2', null, 'بعد الجلسة')),
      lesson ? pick('grammar', 'rules', lesson.titleAr, `درس قواعد لمستوى ${lesson.level}`, `#/grammar/${lesson.id}`) : null,
      chapter ? pick('stories', 'book', reading.b.titleAr, `كمّل كتابك: الفصل ${chapter.n} من ${reading.b.chapters.length}`, `#/stories/${chapter.id}`)
        : st ? pick('stories', 'book', st.x.titleAr, `قصة، ${arMinutes(st.x.minutes)}، تعرف ${pct(st.cov.ratio)} من كلماتها`, `#/stories/${st.x.id}`) : null,
      topPick(s),
      pick('podcasts', 'headphones', 'البودكاست', listenMin ? `استمعت اليوم ${listenMin} دقيقة` : 'حلقة قصيرة على مستواك', '#/podcasts'),
      world ? pick('games', 'game', `جمل ألعاب: ${world.title}`, `${world.lines.length} جمل تسمعها ثم اختبار بسيط`, `#/podcasts/lines/${world.id}`) : null,
      talk ? pick('chat', 'chat', talk.titleAr, `محادثة لمستوى ${talk.level}`, `#/conversation/${talk.id}`) : null,
      pick('voice', 'mic', 'تحدّث', s.voice.turns ? `${s.voice.turns} رد قلته حتى الآن` : 'محادثة بصوتك مع Gemini', '#/voice'));

    // معلومة اليوم (مجانية)
    const daily = dailyTip(s);
    const tipCard = daily ? h('section', { class: 'card' },
      h('div', { class: 'card-head' }, h('h2', null, 'معلومة اليوم'), h('a', { href: '#/tips', class: 'link' }, 'كل المعلومات')),
      h('button', { class: 'tip-today-btn', type: 'button', onClick: () => { claimDailyTip(); ctx.refresh(); } },
        h('strong', null, mixed(daily.tip.title)),
        h('small', { class: 'muted' }, daily.claimed ? 'اضغط لقراءتها مرة ثانية' : 'مجانية اليوم'),
        icon('arrowLeft', 16))) : null;

    // آخر تقرير
    const last = s.reports[0];
    const report = last ? h('section', { class: 'card' },
      h('div', { class: 'card-head' }, h('h2', null, 'آخر تقرير'), h('small', { class: 'muted' }, formatDate(last.createdAt))),
      h('a', { href: `#/reports/${last.id}`, class: 'report-link' }, h('strong', null, last.title), h('p', { class: 'muted small' }, last.summary))) : null;

    return h('div', { class: 'page dashboard' },
      updateNotice(ctx), trip, hero, homeScreenNotice({ snooze: true, onChange: ctx.refresh }), stats,
      h('div', { class: 'grid-2' }, h('div', { class: 'stack' }, coach, practice), h('div', { class: 'stack' }, levels, tipCard, report)));
  },
};
