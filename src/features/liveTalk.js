// شاشة المكالمة المباشرة في «تحدّث»: تتكلم ويرد عليك بصوته فوراً، والكلام يُكتب قدامك، وفي النهاية تقييم.
import { h, en, replace } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { today } from '../core/date.js';
import { ECONOMY } from '../config.js';
import { ai } from '../services/ai.js';
import { live } from '../services/live.js';
import { audio } from '../services/audio.js';
import { speech } from '../services/speech.js';
import { feedbackPrompt, normalizeFeedback, translatePrompt, normalizeTranslation } from '../engine/ai.js';
import { liveSystem, liveMessage, createCaptions, wordCount, clockText } from '../engine/live.js';
import { addCapped } from '../engine/economy.js';
import { addTalkMistake } from '../engine/mistakes.js';
import { icon } from '../ui/icons.js';
import { levelBadge, chip, speakButton, toast } from '../ui/components.js';
import { feedbackCard } from '../ui/talkFeedback.js';

const BARS = 36;
const MIN_TURNS = 3;    // أقل كلام يكفي للتقييم: 3 ردود، أو 20 كلمة
const MIN_WORDS = 20;
const MIC_ERRORS = {
  NotAllowedError: globalThis.masarDesktop
    ? 'الميكروفون مقفول. افتح إعدادات ويندوز، ثم الخصوصية، ثم الميكروفون، واسمح لتطبيقات سطح المكتب.'
    : 'اسمح للمتصفح باستخدام الميكروفون من علامة القفل بجانب العنوان، ثم جرّب مرة ثانية.',
  NotFoundError: 'ما لقيت ميكروفون متصل بالجهاز.',
  NotReadableError: 'الميكروفون يستخدمه برنامج ثاني. أغلقه وجرّب مرة ثانية.',
};

// الضغط على موضوع في الصفحة السابقة = موافقة على بدء المكالمة. إعادة تحميل الصفحة لا تفتح الميكروفون لوحدها.
let autostart = false;
export const startOnOpen = () => { autostart = true; };

export function renderLive(ctx, { topic, level, partner, voice, name, turnHref }) {
  const prefs = getState().profile.voice;
  const caps = createCaptions();
  const rows = new Map(); // دور → عناصره
  const paid = new Set();
  let call = null;
  let gone = false;
  let phase = 'ready';    // ready | live | over
  let startedAt = 0;
  let secs = 0;
  let earned = 0;
  let saved = false;
  let timer = null;
  let run = 0;            // رقم المحاولة: إلغاء أثناء الاتصال ثم بدء جديد لا يخلط بينهما

  const chatEl = h('div', { class: 'chat voice-chat', 'aria-live': 'polite' });
  const statusEl = h('div', { class: 'call-status', 'aria-live': 'polite' });
  const clockEl = h('span', { class: 'call-clock' });
  const pointsEl = h('span', null, '0');
  const meterEl = h('div', { class: 'call-meter', 'aria-hidden': 'true' }, Array.from({ length: BARS }, () => h('i')));
  const bars = [...meterEl.children];
  const sugBox = h('div', { class: 'suggestions' });
  const dock = h('div', { class: 'voice-dock call-dock card' });
  const textInput = h('input', { class: 'input', dir: 'ltr', lang: 'en', placeholder: 'أو اكتب ردك هنا', autocomplete: 'off', 'aria-label': 'اكتب ردك' });
  textInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') typed(); });

  ctx.onCleanup(() => { gone = true; clearInterval(timer); const c = call; call = null; c?.end(); saveSession(null); });

  // ———— المكالمة ————

  async function start() {
    if (phase !== 'ready') return;
    phase = 'live';
    const mine = ++run;
    audio.pause();
    speech.stop();
    drawDock();
    setState('connecting');
    try {
      const c = await live.start({
        system: liveSystem({ level, topic, name }), voice, level,
        on: {
          state: (s) => { if (mine === run) setState(s); },
          user: (t) => draw(caps.user(t, performance.now())),
          model: (t) => draw(caps.model(t, performance.now())),
          turnEnd: (cut) => { const e = caps.close(cut); if (e) draw(e); reward(); },
          end: (kind) => { if (mine === run) over(kind); },
        },
      });
      if (gone || mine !== run) { c.end(); return; }
      call = c;
      timer = setInterval(meter, 66);
      drawDock();
    } catch (err) {
      if (gone || mine !== run) return;
      phase = 'ready';
      drawDock();
      problem(MIC_ERRORS[err?.name] || 'تعذّر تشغيل الميكروفون.');
    }
  }

  function setState(s) {
    if (gone) return;
    if (!startedAt && (s === 'listening' || s === 'speaking')) { startedAt = performance.now(); drawDock(); }
    dock.dataset.state = call?.muted && s === 'listening' ? 'muted' : s;
    statusEl.textContent = {
      connecting: 'جارٍ الاتصال…',
      listening: call?.muted ? 'الميكروفون مكتوم' : 'دورك، تكلّم',
      speaking: `الكلام لـ ${partner}، وتقدر تقاطع`,
      reconnecting: 'انقطع الاتصال، يرجع الآن…',
    }[s] || '';
    state = s;
  }
  let state = '';

  function meter() {
    if (!call) return;
    const l = call.levels();
    const them = l.them > l.me * 0.6 && state === 'speaking';
    const v = Math.min(1, Math.sqrt(them ? l.them : l.me) * 2.2);
    for (let i = BARS - 1; i > 0; i--) { bars[i].style.transform = bars[i - 1].style.transform; bars[i].className = bars[i - 1].className; }
    bars[0].style.transform = `scaleY(${Math.max(0.08, v).toFixed(3)})`;
    bars[0].className = them ? 'them' : '';
    if (startedAt) { secs = (performance.now() - startedAt) / 1000; clockEl.textContent = clockText(secs); }
  }

  /** انتهت المكالمة: منك (kind=null) أو بسبب خطأ */
  function over(kind) {
    clearInterval(timer);
    call = null;
    if (gone || phase !== 'live') return;
    const turns = userTurns();
    if (!startedAt) { // ما بدأت أصلاً
      phase = 'ready';
      drawDock();
      if (kind) problem(liveMessage(kind), kind !== 'key' && kind !== 'network');
      return;
    }
    phase = 'over';
    caps.close();
    caps.list.forEach(draw);
    reward();
    chatEl.classList.remove('in-call');
    if (kind === 'mic') toast('انفصل الميكروفون فانتهت المكالمة', 'warn', 4500);
    else if (kind) toast(liveMessage(kind), 'warn', 5000);
    const words = caps.list.reduce((n, e) => n + (e.role === 'user' ? wordCount(e.text) : 0), 0);
    if (turns >= MIN_TURNS || words >= MIN_WORDS) { drawDock(); evaluate(); } else { saveSession(null); drawDock(); }
  }

  const userTurns = () => caps.list.filter((e) => e.role === 'user' && e.text.trim()).length;

  function typed() {
    const t = textInput.value.trim();
    if (!t || !call || !startedAt) return;
    textInput.value = '';
    const before = caps.close(true); // الكتابة تبدأ دوراً جديداً حتى لو كان يتكلم
    if (before) draw(before);
    draw(caps.user(t, performance.now()));
    call.say(t);
  }

  // ———— النص المكتوب ————

  function draw(e) {
    let r = rows.get(e.id);
    if (!r) {
      const textEl = h('div', { class: 'bubble-en', dir: 'ltr', lang: 'en' });
      if (e.role === 'model') {
        const tools = h('div', { class: 'bubble-tools' });
        r = { el: h('div', { class: 'bubble them' }, h('div', { class: 'bubble-who' }, partner), textEl, tools), textEl, tools };
        if (prefs.hideText) { textEl.classList.add('masked'); textEl.title = 'اضغط لإظهار النص'; textEl.onclick = () => textEl.classList.remove('masked'); }
      } else r = { el: h('div', { class: 'bubble me' }, textEl), textEl };
      rows.set(e.id, r);
      const next = caps.list[caps.list.indexOf(e) + 1];
      chatEl.insertBefore(r.el, (next && rows.get(next.id)?.el) || null);
      sugBox.hidden = true;
    }
    r.textEl.textContent = e.text + (e.cut ? ' …' : '');
    if (r.tools && !e.open && !r.tools.childElementCount) {
      r.tools.append(...[speakButton(e.text, { voice }), translateButton(e, r)].filter(Boolean));
    }
    r.el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function translateButton(e, r) {
    let arEl = null;
    const b = h('button', { class: 'link small', type: 'button', onClick: async () => {
      if (arEl) { arEl.hidden = !arEl.hidden; return; }
      b.disabled = true;
      try {
        const { system, user } = translatePrompt(e.text);
        const ar = normalizeTranslation(await ai.generate({ system, messages: [{ role: 'user', text: user }], temperature: 0.2 }));
        if (!ar) throw new Error('ما وصلت الترجمة. جرّب مرة ثانية.');
        arEl = h('div', { class: 'bubble-ar' }, ar);
        r.el.append(arEl);
      } catch (err) { toast(err.message, 'bad', 3500); } finally { b.disabled = false; }
    } }, 'الترجمة');
    return b;
  }

  function reward() {
    if (!caps.list.some((e) => e.role === 'user' && !paid.has(e.id))) return;
    let got = 0;
    let turns = 0;
    update((x) => {
      for (const e of caps.list) {
        if (e.role !== 'user' || paid.has(e.id) || !e.text.trim()) continue;
        paid.add(e.id);
        turns += 1;
        if (wordCount(e.text) >= 3) got += addCapped(x, 'voice', ECONOMY.earn.voiceTurn, `مكالمة: ${topic.titleAr}`, today());
      }
      x.voice.turns += turns;
    });
    earned += got;
    pointsEl.textContent = earned;
  }

  function saveSession(score) {
    if (saved || !userTurns()) return;
    saved = true;
    update((x) => {
      x.voice.sessions.unshift({ at: Date.now(), topic: topic.id, title: topic.titleAr, turns: userTurns(), secs: Math.round(secs), score });
      x.voice.sessions = x.voice.sessions.slice(0, 50);
    }, { silent: true });
  }

  // ———— التقييم ————

  async function evaluate() {
    const note = h('div', { class: 'notice' }, icon('clock', 16), 'يكتب تقييمك…');
    chatEl.append(note);
    note.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    try {
      const { system, user } = feedbackPrompt({ level, turns: caps.turns(), arabic: ai.arabic, fixes: true });
      const fb = normalizeFeedback(await ai.generate({ system, messages: [{ role: 'user', text: user }], temperature: 0.4 }));
      if (!fb) throw new Error('ما قدرت أقرأ التقييم. جرّب مرة ثانية.');
      let got = 0;
      let kept = 0;
      update((x) => {
        got = addCapped(x, 'voice', ECONOMY.earn.voiceFeedback, 'تقييم مكالمة', today());
        kept = fb.fixes.filter((f) => addTalkMistake(x, { ...f, topic: topic.titleAr })).length;
      });
      earned += got;
      pointsEl.textContent = earned;
      saveSession(fb.score);
      if (gone) return;
      const card = feedbackCard(fb, { got, kept, onRestart: () => ctx.refresh() });
      note.replaceWith(card);
      dock.hidden = true;
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      if (gone) { saveSession(null); return; }
      replace(note, icon('alert', 16), h('div', { class: 'grow' }, err?.message || 'صار خطأ.'),
        h('button', { class: 'btn btn-sm btn-soft', type: 'button', onClick: () => { note.remove(); evaluate(); } }, icon('refresh', 14), 'أعد المحاولة'));
      note.className = 'notice warn-notice';
    }
  }

  // ———— الواجهة ————

  function problem(text, offerTurns = false) {
    chatEl.querySelector('.call-problem')?.remove();
    const box = h('div', { class: 'notice warn-notice call-problem' }, icon('alert', 16),
      h('div', { class: 'grow' }, text),
      offerTurns ? h('a', { class: 'btn btn-sm btn-soft', href: turnHref }, 'كمّل بالتسجيل') : null);
    chatEl.append(box);
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function drawDock() {
    if (phase !== 'live') delete dock.dataset.state;
    if (phase === 'ready') {
      replace(dock, h('div', { class: 'call-ready' },
        h('button', { class: 'btn btn-primary btn-lg', type: 'button', onClick: () => { chatEl.querySelector('.call-problem')?.remove(); start(); } }, icon('phone', 18), 'ابدأ المكالمة'),
        h('span', { class: 'muted small' }, 'السماعات أفضل من مكبّر الصوت، عشان ما يسمع نفسه.')));
      return;
    }
    if (phase === 'over') {
      replace(dock, h('div', { class: 'call-ready' },
        h('span', { class: 'grow' }, `انتهت المكالمة · ${clockText(secs)}`),
        h('a', { class: 'btn btn-ghost btn-sm', href: '#/voice' }, 'موضوع ثاني'),
        h('button', { class: 'btn btn-primary btn-sm', type: 'button', onClick: () => ctx.refresh() }, icon('phone', 14), 'اتصل مرة ثانية')));
      return;
    }
    const muted = !!call?.muted;
    replace(dock,
      h('div', { class: 'dock-main' },
        h('button', { class: `mic-btn ${muted ? 'off' : ''}`, type: 'button', disabled: !call, 'aria-pressed': String(muted), 'aria-label': muted ? 'شغّل الميكروفون' : 'اكتم الميكروفون', title: muted ? 'شغّل الميكروفون' : 'اكتم الميكروفون',
          onClick: () => { call.mute(!call.muted); drawDock(); setState(state); } }, icon(muted ? 'micOff' : 'mic', 26)),
        h('div', { class: 'grow call-mid' }, h('div', { class: 'row gap-sm call-line' }, statusEl, clockEl), meterEl),
        h('button', { class: 'mic-btn hang', type: 'button', 'aria-label': 'أنهِ المكالمة', title: 'أنهِ المكالمة',
          onClick: () => { if (call) call.end(); else { run++; phase = 'ready'; drawDock(); } } }, icon('phone', 26))),
      h('div', { class: 'row gap-sm dock-tools' }, textInput,
        h('button', { class: 'btn btn-soft', type: 'button', 'aria-label': 'أرسل', onClick: typed }, icon('arrowLeft', 18))));
  }

  replace(sugBox, h('div', { class: 'muted small' }, 'جمل تساعدك إذا علّقت، قلها بصوتك:'),
    topic.starters.map(([e, a]) => h('div', { class: 'sug' }, h('div', { class: 'sug-text' }, en(e), h('small', { class: 'muted' }, a)))));
  chatEl.classList.add('in-call');
  drawDock();
  if (autostart) { autostart = false; setTimeout(() => { if (!gone) start(); }, 0); }

  return h('div', { class: 'page voice-talk' },
    h('a', { href: '#/voice', class: 'link back' }, icon('arrowRight', 16), 'المواضيع'),
    h('header', { class: 'scene card' },
      h('div', { class: 'row gap-sm wrap' }, levelBadge(level), chip(topic.titleAr, 'brand'), h('span', { class: 'pill', title: 'نقاط هذه المكالمة' }, icon('gem', 14), pointsEl)),
      h('h1', { class: 'scene-title' }, en(topic.title)),
      h('p', { class: 'muted' }, topic.goalAr),
      h('small', { class: 'muted' }, `مكالمة مباشرة مع ${partner} · `, h('a', { href: turnHref, class: 'link small' }, 'بالتسجيل أو الكتابة بدلها'))),
    chatEl,
    sugBox,
    dock);
}
