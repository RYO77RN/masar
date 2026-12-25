// المحادثة: محادثات موجّهة لكل مستوى — الطرف الآخر يتكلم، وأنت تختار الرد المناسب وتتدرّب على نطقه.
// كل خيار خاطئ يشرح لك سبب الخطأ. البيانات في src/data/dialogues.js والمنطق في src/engine/dialogue.js.
// لاحقاً: «شريك محادثة ذكي» بنفس الواجهة (انظر docs/ARCHITECTURE.md — خطة قسم المحادثة).
import { h, en, mixed } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { shuffle } from '../core/util.js';
import { ECONOMY } from '../config.js';
import { LEVELS } from '../data/levels.js';
import { DIALOGUES, dialogueById } from '../data/dialogues.js';
import { lexicon } from '../data/lexicon.js';
import { speakerName, fillName, starsFor, dialogueReward, speechMatch } from '../engine/dialogue.js';
import { addPoints, spend } from '../engine/economy.js';
import { queueWord } from '../engine/session.js';
import { speech } from '../services/speech.js';
import { listener, LISTEN_ERRORS } from '../services/listen.js';
import { icon } from '../ui/icons.js';
import { pageHeader, toast, chip, levelBadge, speakButton } from '../ui/components.js';
import { navigate } from '../core/router.js';

const stars = (n, max = 3) => h('span', { class: 'stars', 'aria-label': `${n} من ${max} نجوم` },
  Array.from({ length: max }, (_, i) => h('span', { class: i < n ? 'on' : '' }, '★')));

function dialogueCard(d, s) {
  const rec = s.dialogues[d.id];
  return h('button', { class: 'story-card dlg-card', style: { '--hue': d.hue }, onClick: () => navigate(`/conversation/${d.id}`) },
    h('div', { class: 'story-cover' },
      levelBadge(d.level),
      rec?.done ? h('span', { class: 'cover-tag' }, stars(rec.best)) : null,
      h('div', { class: 'cover-title', dir: 'ltr', lang: 'en' }, d.title)),
    h('div', { class: 'story-body' },
      h('strong', null, d.titleAr),
      h('p', { class: 'muted small dlg-goal' }, d.goalAr),
      h('div', { class: 'row gap-sm wrap small' },
        chip(`${d.turns.length} ردود`),
        rec?.done ? chip(`أنهيتها ${rec.done === 1 ? 'مرة' : `${rec.done} مرات`}`, 'good') : chip('جديدة', 'brand'))));
}

const hub = {
  id: 'conversation',
  path: '/conversation',
  title: 'المحادثة',
  nav: { label: 'المحادثة', icon: 'chat', order: 7, href: '/conversation' },
  render() {
    const s = getState();
    const done = DIALOGUES.filter((d) => s.dialogues[d.id]?.done).length;
    const sections = LEVELS.map((l) => {
      const list = DIALOGUES.filter((d) => d.level === l.id);
      if (!list.length) return null;
      return h('section', { class: `story-level ${l.id === s.profile.level ? 'current' : ''}` },
        h('h2', null, levelBadge(l.id), ` ${l.name}`, l.id === s.profile.level ? chip('مستواك', 'brand') : null),
        h('div', { class: 'story-grid' }, list.map((d) => dialogueCard(d, s))));
    });
    return h('div', { class: 'page' },
      pageHeader('المحادثة', 'مواقف حقيقية قصيرة: اسمع، اختر الرد المناسب، وتدرّب تقوله بصوتك. كل خيار خاطئ يشرح لك ليش.',
        chip(`${done} من ${DIALOGUES.length} محادثات`, done ? 'good' : 'soft')),
      h('div', { class: 'notice' }, icon('gem', 16),
        `أول إنهاء للمحادثة: حتى ${ECONOMY.earn.dialogueComplete + 2 * ECONOMY.earn.dialogueStar} نقطة حسب النجوم. وإذا أعدتها وحسّنت نجومك تكسب ${ECONOMY.earn.dialogueStar} لكل نجمة جديدة.`),
      sections,
      h('a', { class: 'card link-card voice-promo', href: '#/voice' },
        h('span', { class: 'ai-mark' }, icon('mic', 22)),
        h('div', { class: 'grow' },
          h('h2', null, 'جاهز لمحادثة حرّة؟'),
          h('p', { class: 'muted small' }, 'في قسم «تحدّث» تتكلم بصوتك مع Gemini في أي موضوع: يرد عليك بصوته، يصحّح أخطاءك بالعربي، ويقيّمك في النهاية.')),
        icon('arrowLeft', 18)));
  },
};

const play = {
  id: 'conversation-play',
  path: '/conversation/:id',
  title: 'محادثة',
  session: true,
  render(ctx) {
    const d = dialogueById(ctx.params.id);
    if (!d) { navigate('/conversation', { replace: true }); return h('div'); }
    const s = getState();
    const name = speakerName(s.profile.name);
    let turn = 0;
    let mistakes = 0;
    const said = []; // الردود الصحيحة التي اخترتها
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    ctx.onCleanup(() => { timers.forEach(clearTimeout); speech.stop(); });

    const chat = h('div', { class: 'chat', 'aria-live': 'polite' });
    const choices = h('div', { class: 'choices' });
    const progress = h('span', { class: 'pill' }, `1 / ${d.turns.length}`);
    const mistakesEl = h('span', { class: 'pill', title: 'الأخطاء' }, icon('x', 14), '0');

    const scroll = (el) => el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    function themBubble(line) {
      const ar = h('div', { class: 'bubble-ar', hidden: true }, line.ar);
      const b = h('div', { class: 'bubble them' },
        h('div', { class: 'bubble-who' }, d.partner),
        h('div', { class: 'bubble-en', dir: 'ltr', lang: 'en' }, line.them),
        h('div', { class: 'bubble-tools' },
          speakButton(line.them),
          h('button', { class: 'link small', type: 'button', onClick: () => { ar.hidden = !ar.hidden; } }, 'الترجمة')),
        ar);
      chat.append(b);
      if (s.profile.autoplay) speech.speak(line.them);
      scroll(b);
    }

    function meBubble(text, alt = null) { // alt: نفس الجملة مسجّلة بدون الاسم
      const result = h('div', { class: 'bubble-result small', hidden: true });
      const mic = listener.supported ? h('button', { class: 'btn btn-sm btn-soft', type: 'button', onClick: () => practice(text, mic, result) }, icon('mic', 14), 'قلها بصوتك') : null;
      const b = h('div', { class: 'bubble me' },
        h('div', { class: 'bubble-en', dir: 'ltr', lang: 'en' }, text),
        h('div', { class: 'bubble-tools' }, speakButton(text, { alt }), mic),
        result);
      chat.append(b);
      scroll(b);
    }

    async function practice(text, btn, out) {
      speech.stop();
      btn.disabled = true;
      btn.classList.add('listening');
      out.hidden = false;
      out.className = 'bubble-result small muted';
      out.textContent = 'أسمعك… قل الجملة الحين';
      try {
        const heard = await listener.listen();
        if (!heard.length) throw 'no-speech';
        const best = heard.map((t) => ({ t, m: speechMatch(text, t) })).sort((a, b) => b.m - a.m)[0];
        const pctv = Math.round(best.m * 100);
        out.className = `bubble-result small ${best.m >= 0.85 ? 'good-text' : best.m >= 0.6 ? 'warn-text' : 'bad-text'}`;
        out.replaceChildren(
          best.m >= 0.85 ? 'واضح. ' : best.m >= 0.6 ? 'قريب، جرّب مرة ثانية. ' : 'حاول مرة ثانية ببطء. ',
          `التطابق ${pctv}%، سمعت: `, en(`“${best.t}”`));
      } catch (err) {
        out.className = 'bubble-result small bad-text';
        out.textContent = LISTEN_ERRORS[err] || 'ما قدرت أسمع. جرّب مرة ثانية.';
      } finally {
        btn.disabled = false;
        btn.classList.remove('listening');
      }
    }

    function showTurn() {
      const t = d.turns[turn];
      progress.textContent = `${turn + 1} / ${d.turns.length}`;
      themBubble(t);
      const opts = shuffle(t.options.map((o) => ({ ...o, en: fillName(o.en, name), alt: o.en.includes('{name}') ? fillName(o.en, '…') : null })));
      const btns = [];
      let hintUsed = false;
      const hintBtn = h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onClick: () => {
        if (hintUsed) return;
        const wrong = btns.filter((x) => !x.o.ok && !x.b.disabled);
        if (wrong.length < 1) return;
        if (!update((x) => spend(x, ECONOMY.spend.hint, 'تلميح في محادثة'))) { toast(`التلميح بـ ${ECONOMY.spend.hint} نقاط، نقاطك لا تكفي`, 'warn'); return; }
        hintUsed = true;
        const pick = wrong[Math.floor(Math.random() * wrong.length)];
        pick.b.disabled = true;
        pick.b.classList.add('removed');
        hintBtn.disabled = true;
      } }, icon('bulb', 14), `احذف رداً خاطئاً (${ECONOMY.spend.hint} نقاط)`);

      const list = h('div', { class: 'choice-list' });
      for (const o of opts) {
        const why = h('div', { class: 'why', hidden: true });
        const b = h('button', { class: 'choice', type: 'button', dir: 'ltr', lang: 'en', onClick: () => choose(o, b, why) }, o.en);
        btns.push({ o, b });
        list.append(h('div', { class: 'choice-wrap' }, b, why));
      }
      choices.replaceChildren(
        h('div', { class: 'row space-between' }, h('strong', null, 'وش بترد؟'), hintBtn),
        list);
      later(() => scroll(choices), 50);
    }

    function choose(o, btn, why) {
      if (!o.ok) {
        mistakes += 1;
        mistakesEl.lastChild.textContent = mistakes;
        btn.disabled = true;
        btn.classList.add('wrong');
        why.hidden = false;
        why.replaceChildren(icon('alert', 14), ' ', ...mixed(o.why));
        return;
      }
      choices.replaceChildren();
      said.push(o);
      meBubble(o.en, o.alt);
      turn += 1;
      later(() => (turn < d.turns.length ? showTurn() : finish()), 900);
    }

    function finish() {
      themBubble(d.end);
      const st = starsFor(mistakes);
      let reward = 0;
      update((x) => {
        const prev = x.dialogues[d.id];
        reward = dialogueReward(prev, st);
        x.dialogues[d.id] = { done: (prev?.done || 0) + 1, best: Math.max(prev?.best || 0, st), at: Date.now() };
        if (reward) addPoints(x, reward, `محادثة: ${d.titleAr}`);
      });
      const words = d.words.map((w) => lexicon.lookup(w)).filter(Boolean);
      const wordRow = (e) => {
        const cell = h('span');
        const draw = () => {
          const card = getState().cards[e.id];
          cell.replaceChildren(card?.reps ? chip('تتعلّمها', 'good') : card?.queued ? chip('في الطابور', 'brand')
            : h('button', { class: 'btn btn-sm btn-ghost', onClick: () => { update((x) => queueWord(x, e.id)); toast(`أُضيفت «${e.w}» لجلستك القادمة`, 'good'); draw(); } }, icon('plus', 14), 'للمراجعة'));
        };
        draw();
        return h('li', null, en(e.w, 'w'), speakButton(e.w, { pos: e.pos }), h('span', { class: 'muted' }, e.ar), cell);
      };

      choices.replaceChildren(h('div', { class: 'card center-page dlg-result' },
        stars(st),
        h('h2', null, st === 3 ? 'أنهيتها بدون أخطاء' : 'أنهيت المحادثة'),
        h('p', { class: 'muted' }, `الأخطاء: ${mistakes} من ${d.turns.length} ردود`),
        reward ? h('p', { class: 'good-text' }, `+${reward} نقطة`) : h('p', { class: 'muted small' }, 'تكسب نقاطاً إضافية إذا حسّنت عدد النجوم.'),
        h('div', { class: 'dlg-summary' },
          h('h3', null, 'عبارات تعلّمتها'),
          h('ul', { class: 'phrase-list' }, said.map((o) => h('li', null, speakButton(o.en, { alt: o.alt }), en(o.en)))),
          words.length ? [h('h3', null, 'كلمات المحادثة'), h('ul', { class: 'word-list' }, words.map(wordRow))] : null),
        h('div', { class: 'row-center gap' },
          h('button', { class: 'btn btn-primary', onClick: () => ctx.refresh() }, icon('refresh', 16), 'أعد المحادثة'),
          h('a', { class: 'btn btn-ghost', href: '#/conversation' }, 'كل المحادثات'))));
      later(() => scroll(choices), 50);
    }

    const root = h('div', { class: 'page dialogue', style: { '--hue': d.hue } },
      h('div', { class: 'game-top' },
        h('a', { href: '#/conversation', class: 'link' }, icon('arrowRight', 16), 'المحادثات'),
        h('strong', null, d.titleAr),
        h('div', { class: 'row gap-sm' }, progress, mistakesEl)),
      h('div', { class: 'card scene' },
        h('div', { class: 'row gap-sm wrap' }, levelBadge(d.level), en(d.title, 'scene-title')),
        h('p', null, d.sceneAr),
        h('p', { class: 'small' }, h('strong', null, 'تتكلم مع: '), d.partnerAr),
        h('p', { class: 'small' }, h('strong', null, 'هدفك: '), d.goalAr),
        !listener.supported ? h('p', { class: 'muted small' }, globalThis.masarDesktop ? 'للتدرّب بصوتك استخدم صفحة «تحدّث» بعد ربط Gemini.' : 'تمرين النطق بالميكروفون غير متاح في هذا المتصفح (يعمل في Chrome وEdge).') : null),
      chat,
      choices);
    later(showTurn, 400);
    return root;
  },
};

export default [hub, play];
