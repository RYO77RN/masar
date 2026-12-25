// شكل الواجهة: يطبّق الشكل والوضع على الصفحة، ويدير تجربة شكل مقفل لدقيقة.
import { getState, subscribe } from '../core/store.js';
import { skinById } from '../data/skins.js';
import { ownsSkin } from '../engine/economy.js';

const KEY = 'masar.look';
const TRIAL_MS = 60_000;
const media = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
const listeners = new Set();
let trial = null; // { skin, until, timer }
let applied = '';

/** الشكل الظاهر الآن: التجربة أولاً، ثم اختيارك إذا كان مفتوحاً لك */
export function currentSkin() {
  if (trial) return trial.skin;
  const s = getState();
  const skin = skinById(s?.profile.look.skin);
  return s && ownsSkin(s, skin) ? skin : skinById('road');
}

export function applyLook() {
  const s = getState();
  if (!s) return;
  const skin = currentSkin();
  const { mode, intro } = s.profile.look;
  const fixed = skin.modes === 'both' ? null : skin.modes;
  const theme = fixed || (mode === 'light' || mode === 'dark' ? mode : media?.matches ? 'dark' : 'light');
  const now = `${skin.id}|${theme}`;
  if (!trial) try { localStorage.setItem(KEY, JSON.stringify({ skin: skin.id, mode, fixed, intro })); } catch { /* وضع خاص */ }
  if (now === applied) return;
  applied = now;
  const root = document.documentElement;
  root.dataset.skin = skin.id;
  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', skin.color[theme === 'dark' ? 1 : 0]);
  listeners.forEach((fn) => fn(skin));
}

export const look = {
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  get trial() { return trial && { skin: trial.skin, left: Math.max(0, trial.until - Date.now()) }; },
  /** onEnd(reason): «time» انتهت الدقيقة، «stop» رجع لشكله، «bought» فتحه */
  startTrial(skin, onEnd) {
    this.stopTrial('stop');
    trial = { skin, until: Date.now() + TRIAL_MS, onEnd, timer: setTimeout(() => this.stopTrial('time'), TRIAL_MS) };
    applyLook();
  },
  stopTrial(reason = 'stop') {
    if (!trial) return;
    const { timer, onEnd } = trial;
    clearTimeout(timer);
    trial = null;
    applyLook();
    onEnd?.(reason);
  },
};

export function initLook() {
  applyLook();
  subscribe(applyLook);
  media?.addEventListener?.('change', applyLook);
}
