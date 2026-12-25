// نص إنجليزي تضغط أي كلمة فيه لمعناها ونطقها وإضافتها للمراجعة. يستخدمه قارئ القصص و«الصق أي نص».
import { h, en, replace } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { lexicon, makeId, lemmaCandidates, POS_LABELS } from '../data/lexicon.js';
import { FUNCTION_WORDS, tokenize, isKnown, properNames } from '../engine/reading.js';
import { queueWord } from '../engine/session.js';
import { speech } from '../services/speech.js';
import { icon } from './icons.js';
import { levelBadge, chip, speakButton, toast } from './components.js';

const COMMON = 'كلمة شائعة أو اسم علم، لا تحتاج حفظاً خاصاً.';

function sentenceAround(paragraph, index) {
  const start = Math.max(...['.', '!', '?', '\n'].map((c) => paragraph.lastIndexOf(c, index - 1))) + 1;
  const ends = ['.', '!', '?', '\n'].map((c) => paragraph.indexOf(c, index)).filter((i) => i >= 0);
  const end = ends.length ? Math.min(...ends) + 1 : paragraph.length;
  return paragraph.slice(start, end).replace(/^["\s]+|["\s]+$/g, '').trim();
}

/** يضيف كلمة لقائمة التعلّم. g = كلمة من معجم النص وليست في القاموس */
export function learnWord(state, { id, g = null, ex = '', level }) {
  if (g && !lexicon.has(id)) {
    const cw = { w: g.w, pos: g.pos, ar: g.ar, ex, level, topic: 'story', source: 'story' };
    state.custom.words.push(cw);
    lexicon.add(level, [cw.w, cw.pos, cw.ar, cw.ex, cw.topic], 'story');
  }
  return queueWord(state, id);
}

/**
 * text = { text: [فقرات], glossary: [[w, pos, ar, say?]], level }. say = كيف تُنطق (اختصار مثل idk)
 * missing = ما يُكتب لكلمة ما لها معنى عندنا
 */
export function wordText(ctx, text, { missing = COMMON, onAdd } = {}) {
  const s = getState();
  const gloss = new Map(text.glossary.map(([w, pos, ar, say]) => [w.toLowerCase(), { w, pos, ar, say }]));
  const pop = h('div', { class: 'word-pop', hidden: true });
  let activeSpan = null;

  const closePop = () => { pop.hidden = true; activeSpan?.classList.remove('active'); activeSpan = null; };
  const onKey = (e) => { if (e.key === 'Escape' && !pop.hidden) closePop(); };
  document.addEventListener('keydown', onKey);
  ctx.onCleanup(() => document.removeEventListener('keydown', onKey));

  const openWord = (span, token, para, index) => {
    activeSpan?.classList.remove('active');
    activeSpan = span;
    span.classList.add('active');
    const low = token.toLowerCase();
    // معجم النص أولاً (لأنه يعطي المعنى المقصود في هذا السياق)، ثم المعجم العام
    const g = lemmaCandidates(low).map((c) => gloss.get(c)).find(Boolean);
    const e = g ? null : lexicon.lookup(low, {
      prev: /([a-z']+) $/i.exec(para.slice(0, index))?.[1].toLowerCase(),
      next: /^ ([a-z']+)/i.exec(para.slice(index + token.length))?.[1].toLowerCase(),
    });
    const word = g?.w || e?.w || token;
    const meaning = g?.ar || e?.ar;
    const pos = g?.pos || e?.pos;
    const id = g ? makeId(g.w, g.pos) : e?.id || null;
    const card = id ? getState().cards[id] : null;
    speech.speak(g?.say || word, { pos });

    const addBtn = !meaning ? null
      : card?.reps ? chip('تتعلّمها بالفعل', 'good')
        : card?.queued ? chip('في طابور التعلّم', 'brand')
          : h('button', { class: 'btn btn-sm btn-primary', onClick: () => {
            update((x) => learnWord(x, { id, g, ex: sentenceAround(para, index), level: text.level }));
            toast(`أُضيفت «${word}» لجلستك القادمة`, 'good');
            openWord(span, token, para, index);
            onAdd?.();
          } }, icon('plus', 14), 'أضفها للمراجعة');

    replace(pop,
      h('button', { class: 'icon-btn pop-close', 'aria-label': 'إغلاق', onClick: closePop }, icon('x', 16)),
      h('div', { class: 'row gap-sm' }, en(word, 'pop-word'), speakButton(g?.say || word, { pos }), id && lexicon.get(id) ? levelBadge(lexicon.get(id).level) : null, pos ? chip(POS_LABELS[pos] || pos) : null),
      meaning ? h('div', { class: 'pop-meaning' }, meaning) : h('div', { class: 'muted small' }, FUNCTION_WORDS.has(low) ? COMMON : missing),
      addBtn);
    pop.hidden = false;
  };

  const names = properNames(text);
  const paraEls = text.text.map((para) => {
    const p = h('p', { class: 'story-p', dir: 'ltr', lang: 'en' });
    let sentenceStart = true;
    for (const tk of tokenize(para)) {
      if (!tk.word) {
        p.append(tk.t);
        if (/[.!?\n]/.test(tk.t)) sentenceStart = true;
        continue;
      }
      const known = isKnown(tk.t, s, { sentenceStart, names });
      const inGloss = gloss.has(tk.t.toLowerCase());
      const span = h('span', {
        class: `tok ${known ? '' : 'unknown'} ${inGloss ? 'gloss' : ''}`.trim(),
        onClick: (ev) => { ev.stopPropagation(); openWord(span, tk.t, para, tk.index); },
      }, tk.t);
      p.append(span);
      sentenceStart = false;
    }
    return p;
  });

  return { paraEls, pop, onPageClick: (e) => { if (!pop.contains(e.target)) closePop(); } };
}

/** زر يقرأ الفقرات بالترتيب ويعلّم الفقرة الحالية */
export function readAloud(ctx, paraEls, paras, label) {
  if (!speech.supported) return null;
  let reading = false;
  const btn = h('button', { class: 'btn btn-soft', onClick: () => (reading ? stop() : readFrom(0)) }, icon('speaker', 16), label);
  function idle() {
    reading = false;
    btn.lastChild.textContent = label;
    paraEls.forEach((p) => p.classList.remove('reading'));
  }
  function stop() {
    reading = false;
    speech.stop();
    idle();
  }
  function readFrom(i) {
    if (i >= paraEls.length) { stop(); return; }
    reading = true;
    btn.lastChild.textContent = 'إيقاف';
    paraEls.forEach((p, j) => p.classList.toggle('reading', j === i));
    paraEls[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
    const u = speech.speak(paras[i]);
    if (!u) return;
    u.onend = () => { if (reading) readFrom(i + 1); };
    u.onstop = u.onerror = () => { if (reading) idle(); }; // ضغط على كلمة أثناء القراءة
  }
  ctx.onCleanup(() => { reading = false; speech.stop(); });
  return btn;
}
