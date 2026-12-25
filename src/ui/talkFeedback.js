// بطاقة التقييم بعد المحادثة: مشتركة بين المكالمة المباشرة والمحادثة بالدور.
import { h, en, mixed } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { lexicon } from '../data/lexicon.js';
import { queueWord } from '../engine/session.js';
import { icon } from './icons.js';
import { chip, speakButton, toast } from './components.js';

export const starsEl = (n, cls = '') => h('span', { class: `stars ${cls}`.trim(), 'aria-label': `${n} من 5` },
  Array.from({ length: 5 }, (_, i) => h('span', { class: i < n ? 'on' : '' }, '★')));

function wordChip(w) {
  const e = lexicon.lookup(w);
  if (!e) return chip(w);
  const st = getState().cards[e.id];
  if (st?.reps || st?.queued) return chip(`${w} ✓`, 'good');
  const b = h('button', { class: 'chip-btn', type: 'button', title: e.ar, onClick: () => {
    update((x) => queueWord(x, e.id));
    b.replaceWith(chip(`${w} ✓`, 'good'));
    toast(`أُضيفت «${w}» (${e.ar}) لجلستك القادمة`, 'good');
  } }, icon('plus', 12), w);
  return b;
}

export function feedbackCard(fb, { got = 0, kept = 0, onRestart }) {
  const list = (title, cls, items) => (items.length ? h('div', null, h('h3', { class: cls }, title), h('ul', null, items.map((t) => h('li', null, mixed(t))))) : null);
  return h('section', { class: 'card voice-feedback' },
    h('div', { class: 'card-head' }, h('h2', null, icon('trophy', 18), 'تقييمك'), starsEl(fb.score)),
    fb.summary ? h('p', null, mixed(fb.summary)) : null,
    fb.fixes?.length ? h('div', null, h('h3', null, 'صحّح كلامك'), h('div', { class: 'said-fixes' }, fb.fixes.map((f) => h('div', { class: 'said-fix' },
      f.said ? h('div', { class: 'said', dir: 'ltr', lang: 'en' }, f.said) : null,
      h('div', { class: 'fix-en', dir: 'ltr', lang: 'en' }, f.better, speakButton(f.better, { size: 16 })),
      f.note ? h('div', { class: 'fix-note small' }, mixed(f.note)) : null)))) : null,
    kept ? h('p', { class: 'small' }, kept === 1 ? 'انكتبت غلطة وحدة في ' : `انكتبت ${kept} من أخطائك في `, h('a', { class: 'link', href: '#/mistakes' }, 'دفترك'), '، وترجع لك في المراجعة من بكرة') : null,
    list('أحسنت في', 'good-text', fb.strengths),
    list('ركّز على', 'warn-text', fb.improve),
    fb.phrases.length ? h('div', null, h('h3', null, 'عبارات مفيدة'), h('ul', { class: 'phrase-list' }, fb.phrases.map((p) => h('li', null, en(p.en), speakButton(p.en, { size: 16 }), p.ar ? h('span', { class: 'muted small' }, p.ar) : null)))) : null,
    fb.words.length ? h('div', null, h('h3', null, 'كلمات تستاهل تتعلمها'), h('div', { class: 'chips' }, fb.words.map((w) => wordChip(w)))) : null,
    h('div', { class: 'row gap wrap' },
      got ? chip(`+${got} نقطة`, 'good') : null,
      h('a', { class: 'btn btn-primary', href: '#/voice' }, 'موضوع جديد'),
      h('button', { class: 'btn btn-ghost', type: 'button', onClick: onRestart }, icon('refresh', 14), 'من جديد')));
}
