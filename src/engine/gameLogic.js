// منطق الألعاب بدون واجهة (يُختبر في Node): شبكة البحث عن الكلمات، والكلمات المتشابهة سمعاً، وبطاقة صح أو غلط.
import { similarity } from '../core/util.js';
import { sharesMeaning } from './questions.js';

const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]]; // يمين، أسفل، مائل للأسفل، مائل للأعلى (القراءة دائماً من اليسار أو من فوق)
const FILL = 'aeiobcdfghklmnprstuvwy';
const RUDE = /fuc|shit|sex|slut|cunt|cock|dick|piss|porn|rape|nazi/;

const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];

/** يضع الكلمات في شبكة size×size. يرجع { size, cells, placed: [{ word, cells: [i…] }] }، أو null إذا لم تتسع كلها */
export function wordGrid(words, size = 9, rnd = Math.random) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const cells = Array(size * size).fill('');
    const placed = [];
    const ok = [...words].sort((a, b) => b.length - a.length).every((word) => {
      for (let t = 0; t < 120; t++) {
        const [dx, dy] = pick(DIRS, rnd);
        const span = word.length - 1;
        const x = Math.floor(rnd() * (size - dx * span));
        const y = dy < 0 ? span + Math.floor(rnd() * (size - span)) : Math.floor(rnd() * (size - dy * span));
        const at = [...word].map((_, k) => (y + dy * k) * size + x + dx * k);
        // حرف مشترك مسموح، لكن لا تنام كلمة فوق أخرى
        if (at.some((c, k) => cells[c] && cells[c] !== word[k])) continue;
        if (at.every((c) => cells[c])) continue;
        at.forEach((c, k) => { cells[c] = word[k]; });
        placed.push({ word, cells: at });
        return true;
      }
      return false;
    });
    if (!ok) continue;
    for (let t = 0; t < 30; t++) {
      const full = cells.map((c) => c || pick(FILL, rnd));
      if (!lines(full, size).some((l) => RUDE.test(l))) return { size, cells: full, placed };
    }
  }
  return null;
}

function lines(cells, size) {
  const out = [];
  for (let i = 0; i < size; i++) {
    out.push(cells.slice(i * size, i * size + size).join(''));
    out.push(cells.filter((_, k) => k % size === i).join(''));
  }
  return out;
}

/** الخلايا بين خليتين على خط مستقيم أو مائل، أو null */
export function lineBetween(a, b, size) {
  const [ax, ay, bx, by] = [a % size, Math.floor(a / size), b % size, Math.floor(b / size)];
  const [dx, dy] = [bx - ax, by - ay];
  const n = Math.max(Math.abs(dx), Math.abs(dy));
  if (n && dx && dy && Math.abs(dx) !== Math.abs(dy)) return null;
  const [sx, sy] = [Math.sign(dx), Math.sign(dy)];
  return Array.from({ length: n + 1 }, (_, k) => (ay + sy * k) * size + ax + sx * k);
}

/** كلمات تشبه الكلمة في حروفها (ship و shop) لتدريب الأذن */
export function lookAlikes(entry, n, pool, rnd = Math.random) {
  const w = entry.w.toLowerCase();
  const seen = new Set([w]);
  return pool
    .map((e) => ({ e, t: e.w.toLowerCase() }))
    .filter(({ t }) => /^[a-z]+$/.test(t) && !seen.has(t) && seen.add(t))
    .map(({ e, t }) => ({ e, v: similarity(t, w) + (t[0] === w[0] ? 0.15 : 0) + rnd() * 0.12 - Math.abs(t.length - w.length) * 0.04 }))
    .sort((a, b) => b.v - a.v).slice(0, n).map((x) => x.e);
}

/** بطاقة «صح أو غلط»: كلمة ومعنى، نصفها صحيح تقريباً. المعنى الخاطئ لا يكون مرادفاً */
export function truthCard(entry, pool, rnd = Math.random) {
  const right = rnd() < 0.5;
  if (right) return { entry, ar: entry.ar, right };
  const others = pool.filter((e) => e.id !== entry.id && !sharesMeaning(e, entry));
  const same = others.filter((e) => e.pos === entry.pos);
  return others.length ? { entry, ar: pick(same.length > 3 ? same : others, rnd).ar, right } : { entry, ar: entry.ar, right: true };
}
