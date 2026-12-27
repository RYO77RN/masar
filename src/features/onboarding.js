// الترحيب: الاسم ← نقطة البداية (من الصفر أو باختبار تحديد المستوى) ← الهدف اليومي.
import { h } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { LEVELS, levelIndex, levelInfo } from '../data/levels.js';
import { lexicon } from '../data/lexicon.js';
import { GRAMMAR } from '../data/grammar/index.js';
import { icon } from '../ui/icons.js';
import { levelBadge } from '../ui/components.js';
import { placementQuiz, placementNote } from '../ui/quiz.js';
import { setLevel } from '../engine/path.js';
import { navigate } from '../core/router.js';
import { APP } from '../config.js';
import { roadScene } from '../ui/trip.js';
import { art } from '../ui/art.js';
import { currentSkin } from '../services/look.js';
import { homeScreenNotice } from '../ui/homeScreen.js';
import { receiveProgress, undoNotice } from '../ui/progressFile.js';

export default {
  id: 'onboarding',
  path: '/welcome',
  title: 'البداية',
  chrome: false,
  render(ctx) {
    const s = getState();
    const draft = { name: s.profile.name, level: 'A1', top: 'A1', tested: false, dailyNew: s.profile.dailyNew, dailyGoal: s.profile.dailyGoal };
    const root = h('div', { class: 'onboarding' });
    let step = 0;

    // الخطوة الأولى بجانبها لوحة الطريق، والباقي بطاقة واحدة في الوسط
    const show = () => {
      root.classList.toggle('solo', step > 0);
      if (step === 0) { const scene = () => (currentSkin().id === 'road' ? h('div', { class: 'ob-scene' }, roadScene({ done: 0.5, goal: 1, demo: true })) : '');
        root.replaceChildren(scene(), h('div', { class: 'ob-main' }, stepWelcome()), h('div', { class: 'ob-side' }, scene(), levelsSign())); return; }
      root.replaceChildren(h('div', { class: 'ob-card card' },
        h('div', { class: 'ob-steps' }, [1, 2].map((i) => h('span', { class: i <= step ? 'on' : '' }))),
        [null, stepLevel, stepGoal][step]()));
    };
    const go = (n) => { step = n; show(); };

    const levelsSign = () => h('div', { class: 'road-sign', 'aria-label': 'المستويات وعدد كلمات كل مستوى' },
      h('div', { class: 'sign-rows' }, LEVELS.map((l) => h('div', { class: 'sign-row' },
        h('span', { class: 'sign-exit' }, l.id),
        h('span', { class: 'sign-name' }, h('span', { class: 'sign-ar' }, l.name), h('span', { class: 'sign-en', dir: 'ltr', lang: 'en' }, l.en)),
        h('span', { class: 'sign-dist' }, lexicon.byLevel(l.id).length.toLocaleString('en'))))),
      h('div', { class: 'sign-foot' }, h('span', null, 'عدد الكلمات في كل مستوى'), h('span', { class: 'en', dir: 'ltr' }, 'Words per level')));

    function stepWelcome() {
      const input = h('input', { class: 'input', value: draft.name, autocomplete: 'off', onInput: (e) => { draft.name = e.target.value.trim(); }, onKeydown: (e) => { if (e.key === 'Enter') go(1); } });
      return h('div', { class: 'ob-body' },
        h('img', { class: 'brand-mark big', src: 'assets/icons/icon-180.png', width: 72, height: 72, alt: '' }),
        h('h1', null, 'إنجليزي من A1 إلى C1، مشروح بالعربي'),
        h('p', { class: 'lead' }, 'تتعلّم كلمات اليوم، ومسار يرجّع لك كل كلمة قبل ما تنساها'),
        h('ul', { class: 'ob-features' },
          h('li', null, art('words', 'list', 18), `${lexicon.size.toLocaleString('en')} كلمة و${GRAMMAR.length} درس قواعد محفوظة داخل التطبيق`),
          h('li', null, art('podcasts', 'headphones', 18), 'بودكاست وقصص ومحادثات على مستواك'),
          h('li', null, art('home', 'shield', 18), 'بدون حساب، وتقدّمك يبقى على جهازك')),
        homeScreenNotice(),
        h('label', { class: 'field' }, h('span', null, 'اسمك (اختياري)'), input),
        h('button', { class: 'btn btn-primary btn-lg', onClick: () => go(1) }, 'ابدأ'),
        undoNotice(),
        h('button', { class: 'link', type: 'button', onClick: receiveProgress }, icon('upload', 16), 'عندك تقدّم من جهاز ثاني؟ استلمه'));
    }

    // المسار مرتّب: تبدأ من الصفر، أو من المستوى اللي يثبته الاختبار (أو أي مستوى أسهل منه)
    function stepLevel() {
      const top = levelIndex(draft.top);
      const start = levelInfo(draft.level);
      return h('div', { class: 'ob-body' },
        h('h2', null, draft.tested ? `مستواك تقريباً ${draft.top}` : 'من وين تبدأ؟'),
        draft.tested ? placementNote() : h('p', { class: 'muted' }, 'الكلمات مرتّبة وحدات. كل وحدة تنجح فيها تفتح اللي بعدها'),
        draft.tested && top > 0
          ? h('div', { class: 'level-cards' }, LEVELS.slice(0, top + 1).reverse().map((l) => h('button', {
            class: `level-card ${draft.level === l.id ? 'selected' : ''}`, onClick: () => { draft.level = l.id; show(); },
          },
          h('div', { class: 'row gap-sm' }, levelBadge(l.id, draft.level === l.id), h('strong', null, l.name), h('span', { class: 'muted en small' }, l.en)),
          h('p', { class: 'small' }, l.desc))))
          : h('div', { class: 'level-cards' },
            h('button', { class: 'level-card selected', onClick: () => go(2) },
              h('div', { class: 'row gap-sm' }, levelBadge('A1'), h('strong', null, 'من البداية')),
              h('p', { class: 'small' }, 'أول وحدة: التحية والتعارف')),
            draft.tested ? null : h('button', { class: 'level-card', onClick: placement },
              h('div', { class: 'row gap-sm' }, icon('target', 18), h('strong', null, 'عندي أساس، حدّد مستواي')),
              h('p', { class: 'small' }, 'أسئلة قصيرة تعطيك مستوى تقريبي، وتقدر تغيّره بعدين'))),
        h('div', { class: 'row gap' },
          h('button', { class: 'btn btn-ghost', onClick: () => go(0) }, 'رجوع'),
          h('button', { class: 'btn btn-primary grow', onClick: () => go(2) }, `ابدأ من ${start.id}`)));
    }

    function placement() {
      root.classList.add('solo');
      root.replaceChildren(h('div', { class: 'ob-test' }, placementQuiz({
        onCleanup: ctx.onCleanup,
        onExit: () => go(1),
        onDone: (level) => { draft.tested = true; draft.top = level; draft.level = level; go(1); },
      })));
    }

    function stepGoal() {
      const opts = [
        { n: 5, g: 10, label: 'خفيف', sub: '5 كلمات جديدة، حوالي 5 دقائق' },
        { n: 10, g: 20, label: 'منتظم', sub: '10 كلمات جديدة، حوالي 10 دقائق' },
        { n: 15, g: 30, label: 'جاد', sub: '15 كلمة جديدة، حوالي 15 دقيقة' },
        { n: 20, g: 40, label: 'مكثّف', sub: '20 كلمة جديدة، حوالي 20 دقيقة' },
      ];
      return h('div', { class: 'ob-body' },
        h('h2', null, 'هدفك اليومي'),
        h('p', { class: 'muted' }, 'اختر هدفاً تقدر تلتزم فيه كل يوم. الاستمرار أهم من الكمية.'),
        h('div', { class: 'goal-cards' }, opts.map((o) => h('button', {
          class: `goal-card ${draft.dailyNew === o.n ? 'selected' : ''}`,
          onClick: () => { draft.dailyNew = o.n; draft.dailyGoal = o.g; show(); },
        }, h('strong', null, o.label), h('small', { class: 'muted' }, o.sub)))),
        h('div', { class: 'row gap' },
          h('button', { class: 'btn btn-ghost', onClick: () => go(1) }, 'رجوع'),
          h('button', { class: 'btn btn-primary grow btn-lg', onClick: finish }, 'ابدأ')));
    }

    function finish() {
      update((st) => {
        const { name, dailyNew, dailyGoal } = draft;
        Object.assign(st.profile, { name, dailyNew, dailyGoal, onboarded: true });
        setLevel(st, draft.top);
        setLevel(st, draft.level);
        st.meta.lastWeeklyReport = Date.now();
      });
      navigate('/');
    }

    show();
    return root;
  },
};
