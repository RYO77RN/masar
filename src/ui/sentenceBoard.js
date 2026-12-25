// ترتيب كلمات جملة: تستخدمه لعبة «رتّب الجملة» وأسئلة دفتر الأخطاء.
import { h } from '../core/dom.js';
import { shuffle } from '../core/util.js';
import { sentenceTiles, scrambleTiles } from '../engine/sentence.js';

/** onDone(slips): اكتملت الجملة بيد المتعلّم، و slips عدد الضغطات الغلط */
export function sentenceBoard(text, { onDone }) {
  const { words, end } = sentenceTiles(text);
  const tiles = scrambleTiles(words, shuffle);
  let placed = 0;
  let slips = 0;
  let finished = false;

  const answer = h('div', { class: 'sent-answer', 'aria-label': 'جملتك' });
  const chips = tiles.map((t, i) => h('button', { class: 'sent-chip', type: 'button', onClick: () => tap(i) }, t.w));
  const pool = h('div', { class: 'sent-pool' }, chips);

  const nextIndex = () => tiles.findIndex((t, k) => !chips[k].disabled && t.w === words[placed]);
  const place = (i) => {
    placed += 1;
    chips[i].disabled = true;
    answer.append(h('span', { class: 'sent-chip placed' }, tiles[i].w));
  };
  const close = () => {
    finished = true;
    if (end) answer.append(h('span', { class: 'en' }, end));
    answer.classList.add('ok');
  };
  function tap(i) {
    if (finished) return;
    if (tiles[i].w === words[placed]) {
      place(i);
      if (placed === words.length) { close(); onDone(slips); }
      return;
    }
    slips += 1;
    const b = chips[i];
    b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad');
    setTimeout(() => b.classList.remove('bad'), 400);
  }

  return {
    nodes: [answer, pool],
    words,
    get finished() { return finished; },
    /** يضع الكلمة التالية بدل المتعلّم */
    hint() {
      if (finished) return;
      slips += 1;
      place(nextIndex());
      if (placed === words.length) { close(); onDone(slips); }
    },
    /** يكشف الجملة كاملة بدون استدعاء onDone */
    reveal() {
      while (placed < words.length) place(nextIndex());
      if (!finished) close();
    },
  };
}
