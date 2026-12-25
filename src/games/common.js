// ما تشترك فيه الألعاب: اختيار الكلمات، والشريط العلوي، وشاشة النهاية.
import { h, en } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { shuffle } from '../core/util.js';
import { addPoints } from '../engine/economy.js';
import { sharesMeaning } from '../engine/questions.js';
import { openWords } from '../engine/path.js';
import { icon } from '../ui/icons.js';
import { speakButton } from '../ui/components.js';

/** كلمات اللعب: ما درسته أولاً، ثم كلمات وحدتك الحالية. لا تظهر كلمة من وحدة مقفلة */
export function pickWords(n, filter = () => true) {
  const { studied, fresh } = openWords(getState());
  const out = [];
  // لا نضع مترادفين في نفس اللعبة (film و movie معناهما واحد فتصبح المطابقة ملتبسة)
  for (const e of [...shuffle(studied), ...shuffle(fresh)]) {
    if (out.length >= n) break;
    if (filter(e) && !out.includes(e) && !out.some((o) => sharesMeaning(o, e) || o.w.toLowerCase() === e.w.toLowerCase())) out.push(e);
  }
  return out;
}

export const plainWord = (min, max) => (e) => new RegExp(`^[a-z]{${min},${max}}$`).test(e.w);

export const gameTop = (title, ...stats) => h('div', { class: 'game-top' },
  h('a', { href: '#/games', class: 'link' }, icon('arrowRight', 16), 'خروج'), h('strong', null, title), h('div', { class: 'row gap-sm' }, stats));

/** عدّاد يتحدّث: stat('check').set(3) */
export function stat(ic, value = 0) {
  const text = h('span', null, value);
  const el = h('span', { class: 'pill' }, icon(ic, 14), text);
  el.set = (v) => { text.textContent = v; };
  return el;
}

/** شاشة النهاية: النتيجة، النقاط، والكلمات التي لعبت بها */
export function endGame(root, ctx, { id, name, title, line = null, score, reward, words = [], wordsTitle = null, examples = false }) {
  update((s) => {
    if (reward) addPoints(s, reward, `لعبة ${name}`);
    const best = s.economy.games.best;
    best[id] = Math.max(best[id] || 0, score);
  });
  root.replaceChildren(h('div', { class: 'card center-page' },
    icon('trophy', 40), h('h2', null, title),
    line ? h('p', null, line) : null,
    reward ? h('p', { class: 'good-text' }, `+${reward} نقاط`) : reward === 0 ? null : h('p', { class: 'muted small' }, 'مكافآت النقاط لأول لعبتين يومياً فقط.'),
    words.length && wordsTitle ? h('h3', null, wordsTitle) : null,
    words.length ? (examples
      ? h('ul', { class: 'phrase-list' }, words.map((e) => h('li', null, speakButton(e.ex), en(e.ex))))
      : h('ul', { class: 'word-list' }, words.map((e) => h('li', null, en(e.w, 'w'), speakButton(e.w, { pos: e.pos }), h('span', { class: 'muted' }, e.ar))))) : null,
    h('div', { class: 'row-center gap' },
      h('button', { class: 'btn btn-primary', onClick: () => ctx.refresh() }, 'العب مرة أخرى'),
      h('a', { class: 'btn btn-ghost', href: '#/games' }, 'الألعاب'))));
}
