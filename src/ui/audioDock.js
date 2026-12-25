// شريط المشغّل الصوتي أسفل الصفحة: يظهر عند تشغيل حلقة، ويبقى أثناء التنقل حتى تقفله.
import { h, replace } from '../core/dom.js';
import { clock } from '../core/time.js';
import { audio } from '../services/audio.js';
import { icon } from './icons.js';
import { toast } from './components.js';
import { downloadControl } from './downloadControl.js';

const RATES = [0.75, 1, 1.25, 1.5];

export function createAudioDock() {
  let seeking = false;
  let key = '';
  const title = h('strong', { lang: 'en' });
  const credit = h('small', { class: 'muted' });
  const cur = h('span', { class: 'pod-time' });
  const dur = h('span', { class: 'pod-time' });
  const seek = h('input', { type: 'range', class: 'pod-seek', min: 0, max: 1, step: 1, value: 0, 'aria-label': 'موضع الحلقة' });
  seek.addEventListener('input', () => { seeking = true; cur.textContent = clock(seek.value); });
  seek.addEventListener('change', () => { seeking = false; audio.seek(Number(seek.value)); });
  const btn = (body, label, fn, cls = '') => h('button', { class: `pod-ctrl ${cls}`.trim(), type: 'button', title: label, 'aria-label': label, onClick: fn }, body);
  const skip = (ic) => h('span', { class: 'pod-skip' }, icon(ic, 24), h('small', null, '15'));
  const playBtn = btn(icon('play', 24), 'تشغيل أو إيقاف مؤقت', () => audio.toggle(), 'main');
  const prev = btn(icon('prevTrack', 18), 'الحلقة السابقة', () => audio.step(-1));
  const next = btn(icon('nextTrack', 18), 'الحلقة التالية', () => audio.step(1));
  const rate = h('button', { class: 'chip-btn', type: 'button', title: 'سرعة التشغيل', onClick: () => audio.setRate(RATES[(RATES.indexOf(audio.rate) + 1) % RATES.length]) });
  const extra = h('span', { class: 'row gap-sm' });
  const err = h('p', { class: 'bad-text small', role: 'status', hidden: true, style: { margin: 0 } });

  const el = h('section', { class: 'card audio-dock', hidden: true, 'aria-label': 'مشغّل البودكاست' },
    h('div', { class: 'audio-top' },
      h('div', { class: 'pod-controls' }, prev, btn(skip('back15'), 'رجوع 15 ثانية', () => audio.jump(-15)), playBtn, btn(skip('fwd15'), 'تقديم 15 ثانية', () => audio.jump(15)), next),
      h('div', { class: 'audio-info' }, title, credit),
      h('div', { class: 'row gap-sm' }, rate, extra, btn(icon('x', 18), 'إغلاق المشغّل', () => audio.close()))),
    h('div', { class: 'pod-progress' }, cur, seek, dur), err);

  let icn = '';
  audio.onPoints = (n) => toast(`كسبت ${n} نقطة على استماعك`, 'good');
  audio.onChange((a) => {
    el.hidden = !a.ep;
    if (!a.ep) { key = ''; return; }
    if (key !== a.ep.u) {
      key = a.ep.u;
      title.textContent = a.ep.t;
      replace(credit, 'من ', h('a', { class: 'pod-channel', href: a.show.site, target: '_blank', rel: 'noopener', dir: 'ltr' }, a.show.by));
      replace(extra, a.show.download ? downloadControl(a.show, a.ep) : null);
    }
    const want = a.playing ? 'pause' : 'play';
    if (icn !== want) { icn = want; playBtn.replaceChildren(icon(want, 24)); }
    prev.disabled = !a.sibling(-1);
    next.disabled = !a.sibling(1);
    rate.textContent = `×${a.rate}`;
    err.hidden = !a.error;
    err.textContent = a.error;
    const d = a.duration;
    seek.max = Math.max(1, Math.floor(d));
    dur.textContent = clock(d);
    if (!seeking) {
      seek.value = Math.floor(a.time);
      cur.textContent = a.loading && !a.time ? '…' : clock(a.time);
      seek.style.setProperty('--p', `${d ? Math.min(100, (a.time / d) * 100).toFixed(2) : 0}%`);
    }
  });
  return el;
}
