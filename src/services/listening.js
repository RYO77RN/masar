// سجل الاستماع: الثواني اليومية والنقاط وآخر الحلقات.
import { getState, update } from '../core/store.js';
import { today } from '../core/date.js';
import { ECONOMY } from '../config.js';
import { addCapped } from '../engine/economy.js';

export const UNIT = 300; // 5 دقائق
const RECENT_MAX = 12;
const POS_MAX = 200;
const HEARD_MAX = 2000;

export const listenToday = (s = getState()) => s.listening.days[today()] || 0;

/** يسجّل ثواني الاستماع ويمنح النقاط لكل 5 دقائق (ضمن الحد اليومي) — يرجع النقاط الجديدة */
export function commitSeconds(sec) {
  if (sec < 1) return 0;
  let got = 0;
  update((x) => {
    const L = x.listening;
    const d = today();
    const before = L.days[d] || 0;
    L.days[d] = before + sec;
    L.total += sec;
    const keys = Object.keys(L.days).sort();
    while (keys.length > 60) delete L.days[keys.shift()]; // آخر 60 يوماً تكفي
    const units = Math.floor(L.days[d] / UNIT) - Math.floor(before / UNIT);
    if (units > 0) got = addCapped(x, 'listen', units * ECONOMY.earn.listen5, 'استماع للبودكاست', d);
  });
  return got;
}

/** entry.audio = رابط الحلقة */
export function rememberEpisode(entry) {
  update((x) => {
    x.listening.recent = [{ ...entry, at: Date.now() }, ...x.listening.recent.filter((e) => e.audio && e.audio !== entry.audio)].slice(0, RECENT_MAX);
  }, { silent: true });
}

const cap = (obj, max) => { const k = Object.keys(obj); for (let i = 0; i < k.length - max; i++) delete obj[k[i]]; };

/** أين وصلت في الحلقة؛ وعند آخرها تُعلَّم «سمعتها» */
export function savePosition(url, sec, dur) {
  update((x) => {
    const L = x.listening;
    delete L.pos[url];
    if (dur && sec > dur * 0.93) { L.heard[url] = today(); cap(L.heard, HEARD_MAX); }
    else if (sec > 10) { L.pos[url] = Math.floor(sec); cap(L.pos, POS_MAX); }
  }, { silent: true });
}
