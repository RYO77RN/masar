// صوت النقر: نغمة قصيرة جداً تُحسب داخل التطبيق (بدون ملفات)، وتتبع شكل الواجهة.
// يسكت أثناء المكالمة والتسجيل حتى لا يدخل في الميكروفون، ولا يشتغل مع أزرار الاستماع لأنها تطلق صوتاً أصلاً.
import { getState } from '../core/store.js';
import { currentSkin } from './look.js';

const TAU = Math.PI * 2;
const RATE = 44100;

/** ضجيج ثابت البذرة: نفس الصوت كل مرة */
function noise(seed) {
  let x = seed;
  return () => { x = (Math.imul(x, 1664525) + 1013904223) | 0; return x / 2147483648; };
}

/** يبني العينات من دالة (الزمن بالثواني، ضجيج ناعم) ثم يوحّد الذروة، فكل الأصوات بنفس العلو تقريباً */
function build(ms, peak, soften, fn) {
  const n = Math.round((RATE * ms) / 1000);
  const out = new Float32Array(n);
  const rnd = noise(7);
  let lp = 0;
  let max = 0;
  for (let i = 0; i < n; i++) {
    lp += (rnd() - lp) * soften;
    const t = i / RATE;
    const edge = Math.min(1, i / 44, (n - i) / 220); // بداية ونهاية ناعمتان بدون طقطقة
    out[i] = fn(t, lp) * edge;
    max = Math.max(max, Math.abs(out[i]));
  }
  for (let i = 0; i < n; i++) out[i] *= peak / max;
  return out;
}

const decay = (t, ms) => Math.exp((-t * 1000) / ms);
/** جيب ينزلق تردده من a إلى b */
const slide = (t, a, b, ms) => { const k = ms / 1000; return Math.sin(TAU * (b * t + (a - b) * k * (1 - Math.exp(-t / k)))); };

export const RECIPES = {
  soft: () => build(70, 0.5, 0.18, (t, nz) => slide(t, 420, 190, 12) * decay(t, 14) + nz * 0.5 * decay(t, 4)),
  wood: () => build(80, 0.5, 0.3, (t, nz) => Math.sin(TAU * 540 * t) * decay(t, 13) + 0.45 * Math.sin(TAU * 905 * t) * decay(t, 8) + nz * 0.4 * decay(t, 3)),
  pencil: () => build(70, 0.34, 0.42, (t, nz) => nz * (decay(t, 7) + 0.7 * (t > 0.026 ? decay(t - 0.026, 8) : 0)) + 0.12 * Math.sin(TAU * 260 * t) * decay(t, 10)),
  chalk: () => build(75, 0.4, 0.34, (t, nz) => 0.7 * Math.sin(TAU * 760 * t) * decay(t, 7) + 0.35 * Math.sin(TAU * 310 * t) * decay(t, 14) + nz * 0.8 * decay(t, 6)),
  drum: () => build(140, 0.6, 0.1, (t, nz) => slide(t, 210, 118, 22) * decay(t, 34) + nz * 0.7 * decay(t, 6)),
  pop: () => build(80, 0.5, 0.2, (t) => Math.sin(TAU * (300 * t + 4200 * t * t)) * decay(t, 22)),
  blip: () => build(85, 0.26, 0.5, (t) => { const f = t < 0.032 ? 523.25 : 783.99; return (Math.sin(TAU * f * t) + Math.sin(TAU * 3 * f * t) / 3 + Math.sin(TAU * 5 * f * t) / 5) * decay(t, 45); }),
};

let ctx = null;
const buffers = new Map();
let last = 0;
let turn = 0;
let idle = null;

function play(id, volume) {
  const Ctx = globalThis.AudioContext;
  if (!Ctx || !RECIPES[id]) return;
  ctx ??= new Ctx({ latencyHint: 'interactive' });
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  if (!buffers.has(id)) {
    const data = RECIPES[id]();
    const buf = ctx.createBuffer(1, data.length, RATE);
    buf.copyToChannel(data, 0);
    buffers.set(id, buf);
  }
  const src = ctx.createBufferSource();
  const gain = ctx.createGain();
  src.buffer = buffers.get(id);
  src.playbackRate.value = [1, 1.03, 0.98, 1.015][turn++ % 4]; // فرق بسيط فلا يصير آلياً مع النقر المتكرر
  gain.gain.value = volume * volume; // الأذن تسمع لوغاريتمياً
  src.connect(gain).connect(ctx.destination);
  src.start();
  // بعد نصف دقيقة بلا نقر نترك جهاز الصوت، فلا يصرف بطارية
  clearTimeout(idle);
  idle = setTimeout(() => ctx.suspend().catch(() => {}), 30_000);
}

export const tap = {
  play(sound) {
    const cfg = getState()?.profile.look.tap;
    if (!cfg?.on || cfg.volume <= 0) return;
    const id = sound || cfg.sound;
    play(id === 'auto' || !RECIPES[id] ? currentSkin().tap : id, cfg.volume);
  },
};

const TARGETS = 'a[href], button, select, summary, input[type="checkbox"], input[type="radio"], .tok';
const NOISY = '.speak, .listen-btn, .mic-btn, [data-quiet]'; // تطلق صوتاً أو تفتح الميكروفون
const MIC_ON = '.in-call, .listening';                        // مكالمة أو تسجيل جارٍ

export function initTap() {
  addEventListener('click', (e) => {
    const el = e.target.closest?.(TARGETS);
    if (!el || el.closest(NOISY) || el.disabled || document.querySelector(MIC_ON)) return;
    const now = performance.now();
    if (now - last < 30) return; // الضغط على نص المربع يعطي نقرتين متتاليتين
    last = now;
    tap.play();
  }, true);
}
