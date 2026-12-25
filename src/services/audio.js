// مشغّل البودكاست الصوتي: واحد لكل التطبيق، فيستمر وأنت تتنقل بين الصفحات.
// يشغّل النسخة المحفوظة إن وُجدت، وإلا يستمع مباشرة من خادم الناشر.
import { getState } from '../core/store.js';
import { downloads } from './downloads.js';
import { commitSeconds, rememberEpisode, savePosition } from './listening.js';

const el = new Audio();
el.preload = 'metadata';
const listeners = new Set();
let objectUrl = null;
let pending = 0;
let last = 0;
let token = 0;

// الموسيقى داخل الحلقة (ep.k): نكتم الصوت لحظة وصولها ونقفز بعدها. المؤقّت أدق من timeupdate الذي يتأخر ربع ثانية.
let guard = null;
function skipMusic() {
  clearTimeout(guard);
  const k = audio.ep?.k;
  if (!k || !el.readyState || el.seeking) return;
  const t = el.currentTime;
  const cur = k.find(([a, b]) => t >= a - 0.03 && t < b - 0.05);
  if (cur) {
    el.muted = true;
    const end = audio.duration;
    if (end && cur[1] >= end - 1) { el.currentTime = Math.max(t, end - 0.05); return; } // خاتمة: الحلقة انتهت
    el.currentTime = cur[1];
    return;
  }
  el.muted = false;
  if (el.paused) return;
  const next = k.find(([a]) => a > t);
  if (next && next[0] - t < 3) guard = setTimeout(skipMusic, Math.max(0, ((next[0] - t) / el.playbackRate) * 1000));
}

export const audio = {
  show: null, ep: null, queue: [], rate: 1, loading: false, error: '', local: false,
  onPoints: null, // (points) => void
  get playing() { return Boolean(this.ep) && !el.paused; },
  get time() { return el.currentTime || 0; },
  get duration() { return Number.isFinite(el.duration) && el.duration ? el.duration : this.ep?.s || 0; },
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  /** queue: قائمة الحلقات المعروضة، لزري السابق والتالي */
  async play(show, ep, queue = [ep]) {
    if (this.ep?.u === ep.u && !this.error) { this.queue = queue; return this.toggle(true); }
    persist();
    const mine = ++token;
    Object.assign(this, { show, ep, queue, loading: true, error: '', local: false });
    emit();
    await downloads.ready;
    let src = ep.u;
    if (downloads.has(ep.u)) {
      const blob = await downloads.blob(ep.u).catch(() => null);
      if (blob) { if (objectUrl) URL.revokeObjectURL(objectUrl); src = objectUrl = URL.createObjectURL(blob); this.local = true; }
    }
    if (mine !== token) return;
    clearTimeout(guard);
    el.muted = false;
    el.src = src;
    el.playbackRate = el.defaultPlaybackRate = this.rate;
    const intro = ep.k?.[0]?.[0] === 0 ? ep.k[0][1] : 0;
    const at = Math.max(getState().listening.pos[ep.u] || 0, intro);
    if (at) {
      el.muted = true; // لا نسمع بداية المقدمة قبل القفز
      el.addEventListener('loadedmetadata', () => { if (mine === token) el.currentTime = at; }, { once: true });
    }
    rememberEpisode({ audio: ep.u, show: show.id, title: ep.t, author: show.by, date: ep.d, secs: ep.s });
    mediaInfo();
    try { await el.play(); } catch (err) { if (mine === token && err.name !== 'AbortError') fail(err); }
  },
  async toggle(on = el.paused) {
    if (!this.ep) return;
    if (this.error) { const { show, ep, queue } = this; this.ep = null; this.play(show, ep, queue); return; }
    if (on) { try { await el.play(); } catch (err) { if (err.name !== 'AbortError') fail(err); } } else el.pause();
  },
  pause() { if (!el.paused) el.pause(); },
  seek(t) { if (this.ep && el.readyState) { el.currentTime = Math.max(0, Math.min(t, (this.duration || t + 1) - 1)); emit(); } },
  jump(d) { this.seek(el.currentTime + d); },
  setRate(r) { this.rate = r; el.playbackRate = el.defaultPlaybackRate = r; skipMusic(); emit(); },
  sibling(step) { return this.queue[this.queue.findIndex((e) => e.u === this.ep?.u) + step] || null; },
  step(n) { const ep = this.sibling(n); if (ep) this.play(this.show, ep, this.queue); },
  close() { persist(); token++; el.pause(); el.removeAttribute('src'); el.load(); Object.assign(this, { show: null, ep: null, queue: [], loading: false, error: '' }); emit(); },
};

const emit = () => listeners.forEach((fn) => { try { fn(audio); } catch (e) { console.error(e); } });

function fail() {
  audio.loading = false;
  audio.error = navigator.onLine === false ? 'الحلقة تحتاج إنترنت. الحلقات المحمّلة تشتغل بدونه' : 'تعذّر تشغيل الحلقة من خادم الناشر. جرّب بعد شوي';
  emit();
}

function persist() {
  const sec = Math.floor(pending);
  if (sec) { pending -= sec; const got = commitSeconds(sec); if (got) audio.onPoints?.(got); }
  if (audio.ep && el.currentTime > 0) savePosition(audio.ep.u, el.currentTime, audio.duration);
}

function mediaInfo() {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: audio.ep.t, artist: audio.show.by, album: audio.show.name });
  const on = (a, fn) => { try { navigator.mediaSession.setActionHandler(a, fn); } catch { /* غير مدعوم */ } };
  on('play', () => audio.toggle(true));
  on('pause', () => audio.pause());
  on('seekbackward', () => audio.jump(-15));
  on('seekforward', () => audio.jump(15));
  on('previoustrack', () => audio.step(-1));
  on('nexttrack', () => audio.step(1));
}

el.addEventListener('playing', () => { audio.loading = false; audio.error = ''; last = performance.now(); skipMusic(); emit(); });
el.addEventListener('seeked', () => { if (audio.ep && !audio.ep.k) el.muted = false; skipMusic(); });
el.addEventListener('waiting', () => { audio.loading = true; emit(); });
el.addEventListener('pause', () => { persist(); emit(); });
el.addEventListener('ended', () => { persist(); emit(); });
el.addEventListener('error', () => { if (audio.ep && el.getAttribute('src')) fail(); });
el.addEventListener('loadedmetadata', emit);
el.addEventListener('timeupdate', () => {
  const now = performance.now();
  if (!el.paused && !el.seeking) pending += Math.min(2, Math.max(0, (now - last) / 1000)); // وقت التشغيل الفعلي فقط
  last = now;
  if (pending >= 30) persist();
  if (audio.ep?.k) skipMusic(); else if (!el.seeking) el.muted = false;
  emit();
});
addEventListener('pagehide', persist);
