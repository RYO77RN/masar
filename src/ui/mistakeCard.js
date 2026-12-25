// سؤال من دفتر أخطائك: غلطة القواعد ترجع بنفس سؤالها، وغلطة الكلام ترتّب جملتها الصحيحة.
import { h, mixed } from '../core/dom.js';
import { shuffle } from '../core/util.js';
import { mistakeText } from '../engine/mistakes.js';
import { sentenceBoard } from './sentenceBoard.js';
import { icon } from './icons.js';
import { speakButton } from './components.js';

const TILES = [3, 12]; // أقصر أو أطول من كذا: يختار الجملة الصحيحة بدل ترتيبها

/** الغلط والصح والسبب، بنفس شكل «أخطاء نقع فيها» في القواعد */
export function mistakeLines(t) {
  return [
    t.said ? h('div', { class: 'line no', lang: 'en' }, t.said) : null,
    h('div', { class: 'line yes', lang: 'en' }, h('span', null, t.better), speakButton(t.better, { size: 16, label: 'استمع للجملة' })),
    t.note ? h('p', null, mixed(t.note)) : null,
  ];
}

const words = (text) => text.trim().split(/\s+/).length;

/** onAnswer(ok) مرة واحدة. يرجع { nodes, optionBtns, production, skip() } */
export function mistakeQuestion(m, { onAnswer }) {
  const t = mistakeText(m);
  const label = (text) => h('div', { class: 'q-label' }, text);
  const pick = (options, right) => {
    const btns = shuffle(options.map((text, i) => ({ text, i }))).map(({ text, i }, n) => h('button', {
      class: 'option option-en', type: 'button', dir: 'ltr', 'data-ok': i === right ? '1' : null, onClick: () => choose(i, btns[n]),
    }, h('span', { class: 'opt-num' }, n + 1), h('span', { class: 'opt-text' }, text)));
    const mark = (bad) => { btns.forEach((b) => { b.disabled = true; if (b.dataset.ok) b.classList.add('correct'); }); bad?.classList.add('wrong'); };
    const choose = (i, btn) => { mark(i === right ? null : btn); onAnswer(i === right); };
    return { btns, mark };
  };

  if (m.src === 'grammar') {
    const { btns, mark } = pick(t.options, t.right);
    return {
      nodes: [label('غلطت فيها قبل. وش الصح؟'),
        h('div', { class: 'cloze', dir: 'ltr', lang: 'en' }, t.text.split('___').flatMap((x, i) => (i ? [h('span', { class: 'blank' }, '_____'), x] : [x]))),
        h('div', { class: 'options options-3' }, btns)],
      optionBtns: btns, production: false, skip: () => mark(),
    };
  }

  const n = words(t.better);
  if (n >= TILES[0] && n <= TILES[1]) {
    const board = sentenceBoard(t.better, { onDone: (slips) => onAnswer(slips <= (n > 6 ? 1 : 0)) });
    return {
      nodes: [label('قلت هذي الجملة في «تحدّث»، وفيها غلط'),
        h('div', { class: 'said-once', dir: 'ltr', lang: 'en' }, t.said),
        h('p', { class: 'muted small' }, 'رتّب الجملة الصحيحة'), board.nodes],
      optionBtns: null, production: true, skip: () => board.reveal(),
    };
  }
  const { btns, mark } = pick([t.better, t.said], 0);
  return { nodes: [label('أي جملة هي الصح؟'), h('div', { class: 'options options-long' }, btns)], optionBtns: btns, production: false, skip: () => mark() };
}

export const mistakeIcon = (m) => icon(m.src === 'talk' ? 'mic' : 'rules', 16);
