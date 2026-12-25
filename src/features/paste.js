// «الصق أي نص»: كم تعرف من كلماته، ومعنى كل كلمة جديدة، وإضافتها لمراجعتك. النص يبقى على الجهاز.
import { h, en, mixed, replace } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { formatShort } from '../core/date.js';
import { arWords, pct, uid } from '../core/util.js';
import { lexicon, makeId, lemmaCandidates } from '../data/lexicon.js';
import { SLANG } from '../data/slang.js';
import { coverage, coverageLabel, cleanPaste, pasteTitle } from '../engine/reading.js';
import { glossPrompt, normalizeGloss } from '../engine/ai.js';
import { ai } from '../services/ai.js';
import { icon } from '../ui/icons.js';
import { wordText, readAloud, learnWord } from '../ui/wordText.js';
import { pageHeader, levelBadge, chip, speakButton, toast, progressBar, emptyState } from '../ui/components.js';
import { navigate } from '../core/router.js';

const KEEP = 20;
const EASE = { good: 'سهل عليك', ok: 'مناسب لك', warn: 'فيه تحدٍّ', bad: 'صعب عليك الآن' };
let draft = ''; // ما كتبه ولم يفحصه بعد، لو خرج من الصفحة ورجع

const asText = (p) => ({ text: p.text, level: getState().profile.level, glossary: [...(p.gloss || []), ...SLANG] });

/** كلمات النص الجديدة: { known: لها معنى عندنا، lost: ما لقيناها } بترتيب ظهورها */
function newWords(p, s) {
  const text = asText(p);
  const gloss = new Map(text.glossary.map(([w, pos, ar, say]) => [w, { w, pos, ar, say }]));
  const known = new Map();
  const lost = [];
  for (const token of coverage(text, s).unknown) {
    const g = lemmaCandidates(token).map((c) => gloss.get(c)).find(Boolean);
    const e = g ? { ...g, id: makeId(g.w, g.pos) } : lexicon.lookup(token);
    if (e) known.set(e.id, { id: e.id, w: e.w, pos: e.pos, ar: e.ar, say: g?.say, level: lexicon.get(e.id)?.level, g });
    else lost.push(token);
  }
  return { known: [...known.values()], lost };
}

const home = {
  id: 'paste',
  path: '/paste',
  title: 'الصق أي نص',
  nav: { label: 'الصق أي نص', icon: 'letters', order: 5.5, href: '/paste' },
  render(ctx) {
    const s = getState();
    const note = h('p', { class: 'warn-text small', 'aria-live': 'polite', hidden: true });
    const box = h('textarea', {
      class: 'input paste-box', rows: 9, dir: 'ltr', lang: 'en', spellcheck: 'false', 'aria-label': 'النص الإنجليزي',
      placeholder: 'Paste any English text here', onInput: (e) => { draft = e.target.value; note.hidden = true; },
    });
    box.value = draft;
    const check = () => {
      const { text, words } = cleanPaste(box.value);
      if (words < 5) {
        note.textContent = /[\u0600-\u06FF]/.test(box.value) ? 'النص عربي. الصق نصاً إنجليزياً' : 'الصق جملة إنجليزية وحدة على الأقل';
        note.hidden = false;
        box.focus();
        return;
      }
      const p = { id: uid(), title: pasteTitle(text), text, at: Date.now(), gloss: [] };
      update((x) => { x.pastes.unshift(p); x.pastes = x.pastes.slice(0, KEEP); });
      draft = '';
      navigate(`/paste/${p.id}`);
    };

    return h('div', { class: 'page paste-page' },
      pageHeader('الصق أي نص', 'مقال، تغريدة، أو كلام مقطع. تعرف كم تفهم منه، وتضيف الجديد لمراجعتك'),
      h('section', { class: 'card paste-card' }, box, note,
        h('div', { class: 'row gap wrap' },
          h('button', { class: 'btn btn-primary', type: 'button', onClick: check }, 'افحص النص'),
          h('small', { class: 'muted' }, 'النص يبقى على جهازك'))),
      s.pastes.length ? h('section', { class: 'card' },
        h('h2', null, 'نصوصك'),
        h('ul', { class: 'paste-list' }, s.pastes.map((p) => {
          const cov = coverage(asText(p), s);
          return h('li', null,
            h('a', { href: `#/paste/${p.id}` }, en(p.title), h('small', { class: 'muted' }, formatShort(p.at))),
            chip(`تعرف ${pct(cov.ratio)}`, coverageLabel(cov.ratio).kind),
            h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'احذف النص', title: 'احذف النص', onClick: () => { update((x) => { x.pastes = x.pastes.filter((y) => y.id !== p.id); }); ctx.refresh(); } }, icon('trash', 16)));
        }))) : null);
  },
};

const view = {
  id: 'paste-view',
  path: '/paste/:id',
  title: 'نصّك',
  render(ctx) {
    const s = getState();
    const p = s.pastes.find((x) => x.id === ctx.params.id);
    if (!p) return emptyState('letters', 'النص غير موجود', '', h('a', { class: 'btn btn-primary', href: '#/paste' }, 'الصق نصاً'));
    const text = asText(p);
    const cov = coverage(text, s);
    const label = coverageLabel(cov.ratio);
    const { known, lost } = newWords(p, s);
    const waiting = (w) => { const c = getState().cards[w.id]; return !c?.reps && !c?.queued; };

    // قائمة الكلمات الجديدة وزر «أضفها كلها» يتحدّثان مع كل إضافة، حتى من داخل النص
    const words = h('section', { class: 'card', hidden: !known.length });
    const add = (list) => {
      update((x) => list.forEach((w) => learnWord(x, { id: w.id, g: w.g, level: text.level })));
      toast(list.length === 1 ? `أُضيفت «${list[0].w}» لجلستك القادمة` : `انضافت ${arWords(list.length)}، وتجيك شوي شوي مع الكلمات الجديدة`, 'good', 3600);
      drawWords();
    };
    const drawWords = () => {
      const left = known.filter(waiting);
      replace(words,
        h('div', { class: 'card-head' }, h('h2', null, `كلمات جديدة عليك (${known.length})`),
          left.length > 1 ? h('button', { class: 'btn btn-sm btn-primary', type: 'button', onClick: () => add(left) }, icon('plus', 14), `أضف ${left.length === known.length ? 'الكل' : `الباقي (${left.length})`}`) : null),
        h('ul', { class: 'paste-words' }, known.map((w) => h('li', null,
          speakButton(w.say || w.w, { pos: w.pos, size: 16 }), en(w.w, 'w'), h('span', { class: 'ar' }, mixed(w.ar)),
          w.level ? levelBadge(w.level) : h('span'),
          waiting(w) ? h('button', { class: 'icon-btn', type: 'button', 'aria-label': `أضف ${w.w} للمراجعة`, title: 'أضفها للمراجعة', onClick: () => add([w]) }, icon('plus', 16))
            : h('span', { class: 'added', title: 'في مراجعتك' }, icon('check', 16))))));
    };
    drawWords();

    const askBtn = ai.ready && ai.arabic ? h('button', { class: 'btn btn-sm btn-soft', type: 'button', onClick: ask }, 'جيب معانيها من Gemini') : null;
    async function ask() {
      askBtn.disabled = true;
      askBtn.textContent = 'يدوّر معانيها…';
      try {
        const { system, user } = glossPrompt({ words: lost.slice(0, 40), text: p.text.join('\n') });
        const found = normalizeGloss(await ai.generate({ system, messages: [{ role: 'user', text: user }], temperature: 0.2 }), lost);
        if (!found.length) { toast('ما لقى لها معنى، غالباً أسماء', 'info', 3600); askBtn.hidden = true; return; }
        update((x) => {
          const mine = x.pastes.find((y) => y.id === p.id);
          for (const f of found) for (const w of new Set([f.w, f.token])) if (!mine.gloss.some(([g]) => g === w)) mine.gloss.push([w, f.pos, f.ar]);
        });
        ctx.refresh();
      } catch (err) {
        toast(err.message || 'صار خطأ', 'bad', 5000);
        askBtn.disabled = false;
        askBtn.textContent = 'جيب معانيها من Gemini';
      }
    }

    const { paraEls, pop, onPageClick } = wordText(ctx, text, { missing: 'ما لقيناها في القاموس. ممكن اسم أو كلمة نادرة', onAdd: drawWords });
    return h('div', { class: 'page reader', onClick: onPageClick },
      h('a', { href: '#/paste', class: 'link back' }, icon('arrowRight', 16), 'نص جديد'),
      h('header', { class: 'reader-head' },
        h('h1', { dir: 'ltr', lang: 'en', class: 'en paste-title' }, p.title),
        h('div', { class: 'coverage-box' },
          h('div', { class: 'row gap-sm wrap' }, h('strong', null, `تعرف ${pct(cov.ratio)} من كلماته`), chip(EASE[label.kind], label.kind), h('small', { class: 'muted' }, arWords(cov.total))),
          progressBar(cov.ratio, { kind: label.kind === 'ok' ? 'good' : label.kind, label: 'كم تعرف من النص' }),
          h('small', { class: 'muted' }, 'المسطّر جديد عليك. اضغط أي كلمة لمعناها')),
        h('div', { class: 'row gap' }, readAloud(ctx, paraEls, p.text, 'استمع للنص'))),
      h('article', { class: 'story-text pasted card' }, paraEls),
      words,
      lost.length ? h('section', { class: 'card' },
        h('h2', null, 'ما لقيناها في القاموس'),
        h('div', { class: 'chips', dir: 'ltr' }, lost.slice(0, 40).map((w) => chip(w))),
        askBtn ? h('div', { class: 'row gap-sm wrap paste-ask' }, askBtn, h('small', { class: 'muted' }, 'يرسل النص لـ Gemini')) : null) : null,
      pop);
  },
};

export default [home, view];
