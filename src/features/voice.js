// قسم «تحدّث». الأساس مكالمة مباشرة مع Gemini Live (liveTalk.js): صوت بصوت وتقدر تقاطعه.
// والبديل بالدور في هذا الملف: التعرّف المدمج في Chrome/Edge، أو Gemini يسمع تسجيلك، أو الكتابة.
import { h, en, mixed, replace } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { today, formatShort } from '../core/date.js';
import { ECONOMY } from '../config.js';
import { LEVELS } from '../data/levels.js';
import { VOICE_TOPICS, freeTopic, topicById } from '../data/voiceTopics.js';
import { ai } from '../services/ai.js';
import { listener, LISTEN_ERRORS } from '../services/listen.js';
import { recorder } from '../services/recorder.js';
import { speech } from '../services/speech.js';
import { talkSystem, TALK_START, normalizeTurn, suggestPrompt, normalizeSuggestions, feedbackPrompt, normalizeFeedback } from '../engine/ai.js';
import { addCapped } from '../engine/economy.js';
import { navigate } from '../core/router.js';
import { addTalkMistake } from '../engine/mistakes.js';
import { icon } from '../ui/icons.js';
import { pageHeader, levelBadge, chip, speakButton, toast } from '../ui/components.js';
import { aiSetupCard } from '../ui/aiSetup.js';
import { naturalCard } from '../ui/voiceNotice.js';
import { natural } from '../services/natural.js';
import { live } from '../services/live.js';
import { starsEl, feedbackCard } from '../ui/talkFeedback.js';
import { clockText } from '../engine/live.js';
import { renderLive, startOnOpen } from './liveTalk.js';

// ———————————————— طريقة السماع ————————————————

const HEAR = {
  live: { label: 'مكالمة مباشرة', desc: 'تتكلم ويرد عليك بصوته فوراً مثل المكالمة، وتقدر تقاطعه. الصوت من Gemini Live وله حصة مجانية يومية.' },
  browser: { label: 'التعرّف المدمج في المتصفح', desc: 'مجاني وسريع، يشتغل في Chrome وEdge.' },
  gemini: { label: 'Gemini يسمع تسجيلك', desc: 'يسجّل صوتك ويرسله لـ Gemini يكتبه ويعلّق على نطقك. يستهلك من حصة مفتاحك.' },
  text: { label: 'الكتابة', desc: 'اكتب ردودك بالإنجليزي.' },
};

function hearOptions() {
  return { live: live.supported, browser: listener.supported, gemini: ai.hears && recorder.supported, text: true };
}

/** turns=true: المحادثة بالدور حتى لو المكالمة متاحة (اختارها المستخدم أو خلصت حصته) */
export function hearMode(pref = getState().profile.voice.input, turns = false) {
  const can = hearOptions();
  if (turns) can.live = false;
  if (pref !== 'auto' && can[pref]) return pref;
  return can.live ? 'live' : can.browser ? 'browser' : can.gemini ? 'gemini' : 'text';
}

/** اسم الشريك من وصف الدور ("…called Sam…") */
const partnerOf = (topic) => topic.role.match(/called ([A-Z][a-z]+(?: [A-Z][a-z]+)?)/)?.[1] || 'Masar';
const voiceOf = (partner) => (/^(Sam|Tom|Mark|Daniel|James|Alex|Richard)$/.test(partner) ? 'm' : 'f');

// مخطط JSON لنموذج Chrome المدمج (responseConstraint)
const TURN_SCHEMA = {
  type: 'object',
  properties: { reply: { type: 'string' }, correction: { type: ['object', 'null'], properties: { better: { type: 'string' }, note: { type: 'string' } } } },
  required: ['reply'],
};
const SUGGEST_SCHEMA = { type: 'object', properties: { suggestions: { type: 'array', items: { type: 'object', properties: { en: { type: 'string' } }, required: ['en'] } } }, required: ['suggestions'] };
const FEEDBACK_SCHEMA = {
  type: 'object',
  properties: {
    score: { type: 'integer' }, summary: { type: 'string' },
    strengths: { type: 'array', items: { type: 'string' } }, improve: { type: 'array', items: { type: 'string' } },
    phrases: { type: 'array', items: { type: 'object', properties: { en: { type: 'string' } } } }, words: { type: 'array', items: { type: 'string' } },
  },
  required: ['score', 'summary'],
};
const schemaFor = (sc) => (ai.provider === 'chrome' ? sc : undefined);

// ———————————————— الصفحة الرئيسية للقسم ————————————————

const ui = { level: null };

function topicCard(t, s, onPick) {
  const done = s.voice.sessions.filter((x) => x.topic === t.id).length;
  return h('button', { class: 'voice-topic', type: 'button', onClick: () => onPick(t) },
    h('span', { class: 'vt-icon' }, icon(t.icon || 'chat', 22)),
    h('span', { class: 'vt-body' },
      h('strong', null, t.titleAr, ' ', en(t.title, 'muted small')),
      h('span', { class: 'muted small' }, t.goalAr),
      done ? chip(`تحدّثت فيه ${done === 1 ? 'مرة' : `${done} مرات`}`, 'good') : null),
    icon('arrowLeft', 18));
}

const hub = {
  id: 'voice',
  path: '/voice',
  title: 'تحدّث',
  nav: { label: 'تحدّث', icon: 'mic', order: 8, href: '/voice' },
  render(ctx) {
    const s = getState();
    if (!ui.level) ui.level = s.profile.level;
    const setup = aiSetupCard({ onDone: () => ctx.refresh() });
    const pick = (t) => {
      if (!ai.ready) { toast('اربط Gemini أولاً (فوق)، وبعدها اختر الموضوع.', 'warn', 3500); setup.scrollIntoView({ behavior: 'smooth' }); return; }
      if (hearMode() === 'live') startOnOpen();
      navigate(`/voice/${t.id}`);
    };

    const can = hearOptions();
    const mode = hearMode();
    const hearCard = h('section', { class: 'card hear-card' },
      h('div', { class: 'card-head' }, h('h2', null, icon('mic', 18), 'طريقة المحادثة'), chip(HEAR[mode].label, mode === 'text' ? 'warn' : 'good')),
      h('p', { class: 'muted small' }, HEAR[mode].desc),
      mode === 'text' ? h('p', { class: 'small' }, 'اربط مفتاح Gemini المجاني، وتصير مكالمة بصوتك: تتكلم ويرد عليك بصوته فوراً.') : null,
      mode === 'browser' && !ai.hears ? h('p', { class: 'small' }, 'مع مفتاح Gemini المجاني تصير مكالمة مباشرة، بدون ضغط زر قبل كل رد.') : null,
      Object.values(can).filter(Boolean).length > 2 ? h('label', { class: 'field' }, h('span', null, 'اختر الطريقة'),
        h('select', { class: 'input', onChange: (e) => { update((x) => { x.profile.voice.input = e.target.value; }, { silent: true }); ctx.refresh(); } },
          [['auto', 'تلقائي (الأفضل المتاح)'], ...Object.keys(HEAR).filter((k) => can[k]).map((k) => [k, HEAR[k].label])]
            .map(([v, l]) => h('option', { value: v, selected: s.profile.voice.input === v }, l)))) : null);

    const tabs = h('div', { class: 'tabs', role: 'tablist' }, LEVELS.map((l) => h('button', {
      class: `tab ${ui.level === l.id ? 'active' : ''}`, role: 'tab', onClick: () => { ui.level = l.id; ctx.refresh(); },
    }, l.id, l.id === s.profile.level ? h('small', { class: 'tab-count' }, 'مستواك') : null)));

    const freeInput = h('input', { class: 'input', dir: 'auto', placeholder: 'مثال: كرة القدم، الطبخ، السفر لليابان…', maxlength: 120 });
    const goFree = () => {
      const t = freeInput.value.trim();
      if (!t) { freeInput.focus(); return; }
      pick({ id: `free?t=${encodeURIComponent(t)}` });
    };
    freeInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') goFree(); });

    const recent = s.voice.sessions.slice(0, 5);
    return h('div', { class: 'page voice-page' },
      pageHeader('تحدّث بالإنجليزي', 'محادثة حرّة بصوتك مع Gemini: تتكلم، يرد عليك بصوته، ويصحّح أخطاءك بالعربي، وفي النهاية يقيّمك.',
        s.voice.turns ? chip(`${s.voice.turns} رد قلته`, 'good') : null),
      mode === 'live' ? h('section', { class: 'card call-hero' },
        h('div', { class: 'grow' }, h('h2', null, 'كلّمه الآن'), h('p', { class: 'muted' }, 'مكالمة حرّة بالإنجليزي عن أي شي في بالك. يسمعك ويرد عليك فوراً، ويصحّح لك وأنت تتكلم.')),
        h('button', { class: 'btn btn-primary btn-lg', type: 'button', onClick: () => pick({ id: 'free' }) }, icon('phone', 18), 'اتصل')) : null,
      h('div', { class: 'grid-2 voice-top' }, setup, hearCard),
      mode === 'live' || natural.local || natural.usable ? null : h('section', { class: 'card' }, h('h2', null, 'صوت الردود'), naturalCard(ctx, { compact: true })),
      h('div', { class: 'notice' }, icon('gem', 16),
        `كل رد منك (3 كلمات فأكثر) = ${ECONOMY.earn.voiceTurn} نقاط، وتقييم آخر المحادثة = ${ECONOMY.earn.voiceFeedback}. الحد اليومي لنقاط التحدث ${ECONOMY.dailyCaps.voice} نقطة.`),
      h('section', { class: 'card' },
        h('div', { class: 'card-head' }, h('h2', null, 'اختر موقفاً'), tabs),
        h('div', { class: 'voice-topics' }, VOICE_TOPICS.filter((t) => t.level === ui.level).map((t) => topicCard(t, s, pick))),
        h('div', { class: 'free-topic' },
          h('strong', null, 'أو موضوع من اختيارك'),
          h('div', { class: 'row gap' }, freeInput, h('button', { class: 'btn btn-primary', onClick: goFree }, icon('mic', 16), 'ابدأ')))),
      recent.length ? h('section', { class: 'card' },
        h('h2', null, 'آخر محادثاتك'),
        h('ul', { class: 'ledger' }, recent.map((r) => h('li', null,
          h('span', null, r.title || r.topic), h('small', { class: 'muted' }, `${formatShort(r.at)} · ${r.turns} ردود${r.secs ? ` · ${clockText(r.secs)}` : ''}`),
          r.score ? starsEl(r.score, 'small') : h('span'))))) : null);
  },
};

// ———————————————— شاشة المحادثة ————————————————

const talk = {
  id: 'voice-talk',
  path: '/voice/:id',
  title: 'محادثة صوتية',
  session: true,
  render(ctx) {
    const s = getState();
    const topic = ctx.params.id === 'free' ? freeTopic(ctx.query.t, s.profile.level) : topicById(ctx.params.id);
    if (!topic) { navigate('/voice', { replace: true }); return h('div'); }
    const back = h('a', { href: '#/voice', class: 'link back' }, icon('arrowRight', 16), 'المواضيع');
    if (!ai.ready) {
      return h('div', { class: 'page' }, back,
        pageHeader(topic.titleAr, 'هذه المحادثة تحتاج Gemini. اربطه مرة وحدة وبعدها تقدر تتكلم في أي موضوع.'),
        aiSetupCard({ onDone: () => ctx.refresh() }));
    }

    const level = topic.id === 'free' ? s.profile.level : topic.level;
    const prefs = s.profile.voice;
    const name = /^[A-Za-z]/.test(s.profile.name) ? s.profile.name.split(' ')[0] : '';
    const partner = partnerOf(topic);
    const voice = voiceOf(partner);
    const mode = hearMode(prefs.input, ctx.query.by === 'turns');
    if (mode === 'live') {
      const q = ctx.params.id === 'free' && ctx.query.t ? `t=${encodeURIComponent(ctx.query.t)}&` : '';
      return renderLive(ctx, { topic, level, partner, voice, name, turnHref: `#/voice/${ctx.params.id}?${q}by=turns` });
    }
    if (prefs.autoSpeak) natural.warm();
    const history = []; // [{ role, text }] — أول رسالة (TALK_START) مخفية
    let busy = false;
    let ended = false;
    let ctrl = null;
    let activeListen = null;
    let activeRec = null;
    let earned = 0;
    let kept = 0; // تصحيحات انكتبت في دفتر الأخطاء
    let saved = false;

    const chatEl = h('div', { class: 'chat voice-chat', 'aria-live': 'polite' });
    const statusEl = h('div', { class: 'voice-status', 'aria-live': 'polite' });
    const pointsEl = h('span', null, '0');
    const micBtn = h('button', { class: 'mic-btn', type: 'button', 'aria-label': 'تكلّم', onClick: () => onMic() }, icon('mic', 30));
    const textInput = h('input', { class: 'input', dir: 'ltr', lang: 'en', placeholder: mode === 'text' ? 'Type your reply…' : 'أو اكتب ردك هنا…', autocomplete: 'off' });
    const sendBtn = h('button', { class: 'btn btn-primary', type: 'button', 'aria-label': 'أرسل', onClick: () => sendText() }, icon('arrowLeft', 18));
    const sugBox = h('div', { class: 'suggestions', hidden: true });
    const helpBtn = h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onClick: () => help() }, icon('bulb', 14), 'ساعدني بالرد');
    const endBtn = h('button', { class: 'btn btn-soft btn-sm', type: 'button', onClick: () => finish() }, icon('trophy', 14), 'أنهِ وقيّمني');
    textInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendText(); });

    ctx.onCleanup(() => {
      ended = true;
      ctrl?.abort();
      speech.stop();
      activeListen?.stop();
      activeRec?.cancel();
      saveSession(null);
    });

    const scroll = (el) => el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    const setStatus = (text) => { statusEl.textContent = text || ''; };
    function setMic(state) {
      micBtn.className = `mic-btn ${state}`;
      const labels = { idle: mode === 'text' ? '' : 'اضغط الزر وتكلّم', listening: 'أسمعك… (اضغط مرة ثانية للإيقاف)', thinking: `${partner} يفكّر…`, speaking: `${partner} يتكلم…` };
      setStatus(labels[state] || '');
      micBtn.disabled = state === 'thinking' || mode === 'text';
    }

    function themBubble(turn) {
      const enEl = h('div', { class: `bubble-en ${prefs.hideText ? 'masked' : ''}`, dir: 'ltr', lang: 'en', title: prefs.hideText ? 'اضغط لإظهار النص' : null, onClick: (e) => e.currentTarget.classList.remove('masked') }, turn.reply);
      const arEl = turn.replyAr ? h('div', { class: 'bubble-ar', hidden: true }, turn.replyAr) : null;
      const b = h('div', { class: 'bubble them' },
        h('div', { class: 'bubble-who' }, partner),
        enEl,
        h('div', { class: 'bubble-tools' },
          speakButton(turn.reply, { voice }),
          arEl ? h('button', { class: 'link small', type: 'button', onClick: () => { arEl.hidden = !arEl.hidden; } }, 'الترجمة') : null),
        arEl);
      chatEl.append(b);
      scroll(b);
    }

    function meBubble(text, pending) {
      const textEl = h('div', { class: 'bubble-en', dir: 'ltr', lang: 'en' }, pending ? h('span', { class: 'typing' }, h('i'), h('i'), h('i')) : text);
      const extra = h('div');
      const el = h('div', { class: 'bubble me' }, textEl, extra);
      chatEl.append(el);
      scroll(el);
      return {
        el,
        setText: (t) => { textEl.replaceChildren(t); },
        addFix: (c) => {
          extra.append(h('div', { class: 'fix' },
            h('div', { class: 'fix-head' }, icon('bulb', 14), 'الأصح'),
            h('div', { class: 'fix-en', dir: 'ltr', lang: 'en' }, c.better, speakButton(c.better, { size: 16 })),
            c.note ? h('div', { class: 'fix-note' }, mixed(c.note)) : null));
          scroll(el);
        },
        addPron: (p) => {
          extra.append(h('div', { class: 'fix pron' },
            h('div', { class: 'fix-head' }, icon('speaker', 14), 'النطق: ', en(p.word), speakButton(p.word, { size: 16 })),
            p.tip ? h('div', { class: 'fix-note' }, mixed(p.tip)) : null));
        },
      };
    }

    async function ask(msg) {
      busy = true;
      setMic('thinking');
      ctrl = new AbortController();
      const audio = !!msg.audio;
      try {
        const raw = await ai.generate({
          system: talkSystem({ level, topic, name, arabic: ai.arabic, audio }),
          messages: [...history.slice(-20), { role: 'user', text: msg.text || (audio ? '(The learner replied with the attached audio.)' : ''), audio: msg.audio }],
          schema: schemaFor(TURN_SCHEMA),
          signal: ctrl.signal,
          onProgress: (p) => setStatus(`يحمّل Gemini المدمج على جهازك… ${Math.round(p * 100)}%`),
        });
        if (ended) return null;
        const turn = normalizeTurn(raw);
        if (!turn) throw new Error('رد غير مفهوم من Gemini. جرّب مرة ثانية.');
        return turn;
      } finally { busy = false; }
    }

    function failed(err, retry) {
      if (err?.name === 'AbortError' || ended) return;
      setMic('idle');
      const box = h('div', { class: 'notice warn-notice' }, icon('alert', 16),
        h('div', { class: 'grow' }, err?.message || 'صار خطأ.'),
        h('button', { class: 'btn btn-sm btn-soft', type: 'button', onClick: () => { box.remove(); retry(); } }, icon('refresh', 14), 'أعد المحاولة'));
      chatEl.append(box);
      scroll(box);
    }

    async function start() {
      try {
        const turn = await ask({ text: TALK_START });
        if (!turn) return;
        history.push({ role: 'user', text: TALK_START }, { role: 'model', text: turn.reply });
        themBubble(turn);
        afterReply(turn);
      } catch (err) { failed(err, start); }
    }

    async function send(input) {
      if (busy || ended) return;
      sugBox.hidden = true;
      const me = meBubble(input.text, !!input.audio);
      try {
        const turn = await ask(input);
        if (!turn) return;
        const said = input.text || turn.transcript || 'رسالة صوتية';
        me.setText(said);
        if (turn.correction) {
          me.addFix(turn.correction);
          if (input.text || turn.transcript) update((x) => { if (addTalkMistake(x, { said, ...turn.correction, topic: topic.titleAr })) kept += 1; }, { silent: true });
        }
        if (turn.pronunciation) me.addPron(turn.pronunciation);
        history.push({ role: 'user', text: said }, { role: 'model', text: turn.reply });
        reward(said);
        themBubble(turn);
        afterReply(turn);
      } catch (err) {
        me.el.classList.add('failed');
        failed(err, () => { me.el.remove(); send(input); });
      }
    }

    function sendText() {
      const t = textInput.value.trim();
      if (!t || busy) return;
      textInput.value = '';
      send({ text: t });
    }

    function reward(said) {
      const words = said.trim().split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length;
      let got = 0;
      update((x) => {
        x.voice.turns += 1;
        if (words >= 3) got = addCapped(x, 'voice', ECONOMY.earn.voiceTurn, `محادثة صوتية: ${topic.titleAr}`, today());
      });
      earned += got;
      pointsEl.textContent = earned;
    }

    function afterReply(turn) {
      setMic('idle');
      const next = () => { if (!ended && !busy) { setMic('idle'); if (prefs.handsFree && mode !== 'text') onMic(); } };
      if (prefs.autoSpeak && speech.supported) {
        setMic('speaking');
        const u = speech.speak(turn.reply, { voice });
        if (!u) { next(); return; }
        u.onend = u.onstop = u.onerror = next;
      } else next();
    }

    async function onMic() {
      if (busy || ended) return;
      if (activeListen) { activeListen.stop(); return; }
      if (activeRec) { activeRec.stop(); return; }
      speech.stop();
      if (mode === 'browser') {
        setMic('listening');
        activeListen = listener.listen({ timeout: 15000, onInterim: (t) => setStatus(t) });
        try {
          const alts = await activeListen;
          activeListen = null;
          setMic('idle');
          const text = (alts[0] || '').trim();
          if (!text) { setStatus('ما سمعت شي، اضغط الزر وتكلّم'); return; }
          send({ text });
        } catch (e) {
          activeListen = null;
          setMic('idle');
          toast(LISTEN_ERRORS[e] || 'تعذّر الاستماع', 'warn', 4500);
        }
      } else if (mode === 'gemini') {
        try {
          activeRec = await recorder.start({ onLevel: (l) => micBtn.style.setProperty('--lvl', l.toFixed(2)) });
          setMic('listening');
          const { audio } = await activeRec.done;
          activeRec = null;
          micBtn.style.setProperty('--lvl', 0);
          setMic('idle');
          if (!audio) { setStatus('ما سمعت شي، اضغط الزر وتكلّم'); return; }
          send({ audio });
        } catch (e) {
          activeRec = null;
          setMic('idle');
          toast(e?.name === 'NotAllowedError' ? LISTEN_ERRORS['not-allowed'] : e?.name === 'NotFoundError' ? LISTEN_ERRORS['audio-capture'] : 'تعذّر تشغيل الميكروفون', 'warn', 4500);
        }
      } else textInput.focus();
    }

    async function help() {
      if (busy || history.length < 2) return;
      helpBtn.disabled = true;
      try {
        const { system, user } = suggestPrompt({ level, turns: history.slice(1), arabic: ai.arabic });
        const list = normalizeSuggestions(await ai.generate({ system, messages: [{ role: 'user', text: user }], schema: schemaFor(SUGGEST_SCHEMA), temperature: 0.9 }));
        if (!list.length) throw new Error('ما وصلت اقتراحات. جرّب مرة ثانية.');
        showSuggestions(list.map((x) => [x.en, x.ar]), 'ردود ممكنة، اختر وحدة وقلها بصوتك:');
      } catch (err) { toast(err.message, 'bad', 4000); } finally { helpBtn.disabled = false; }
    }

    function showSuggestions(list, title) {
      replace(sugBox, h('div', { class: 'muted small' }, title),
        list.map(([e, a]) => h('div', { class: 'sug' },
          h('button', { class: 'sug-text', type: 'button', onClick: () => { textInput.value = e; textInput.focus(); } }, en(e), a ? h('small', { class: 'muted' }, a) : null),
          speakButton(e, { size: 16 }))));
      sugBox.hidden = false;
      scroll(sugBox);
    }

    function userTurns() { return history.filter((m, i) => i > 0 && m.role === 'user').length; }

    function saveSession(score) {
      if (saved || !userTurns()) return;
      saved = true;
      update((x) => {
        x.voice.sessions.unshift({ at: Date.now(), topic: topic.id, title: topic.titleAr, turns: userTurns(), score });
        x.voice.sessions = x.voice.sessions.slice(0, 50);
      }, { silent: true });
    }

    async function finish() {
      if (busy) return;
      if (userTurns() < 4) {
        toast(`تكلّم ${4 - userTurns()} ردود كمان عشان يقدر يقيّمك.`, 'warn', 3500);
        return;
      }
      endBtn.disabled = true;
      speech.stop();
      setMic('thinking');
      setStatus('يكتب تقييمك…');
      try {
        const { system, user } = feedbackPrompt({ level, turns: history.slice(1), arabic: ai.arabic });
        const fb = normalizeFeedback(await ai.generate({ system, messages: [{ role: 'user', text: user }], schema: schemaFor(FEEDBACK_SCHEMA), temperature: 0.4 }));
        if (!fb) throw new Error('ما قدرت أقرأ التقييم. جرّب مرة ثانية.');
        let got = 0;
        update((x) => { got = addCapped(x, 'voice', ECONOMY.earn.voiceFeedback, 'تقييم محادثة صوتية', today()); });
        earned += got;
        pointsEl.textContent = earned;
        saveSession(fb.score);
        showFeedback(fb, got);
        setMic('idle');
      } catch (err) {
        endBtn.disabled = false;
        failed(err, finish);
      }
    }

    function showFeedback(fb, got) {
      const card = feedbackCard(fb, { got, kept, onRestart: () => ctx.refresh() });
      chatEl.append(card);
      dock.hidden = true;
      sugBox.hidden = true;
      scroll(card);
    }

    const toggle = (key, label) => h('label', { class: 'check small' },
      h('input', { type: 'checkbox', checked: prefs[key], onChange: (e) => { prefs[key] = e.target.checked; update((x) => { x.profile.voice[key] = e.target.checked; }, { silent: true }); } }), label);

    const dock = h('div', { class: 'voice-dock card' },
      h('div', { class: 'dock-main' },
        mode === 'text' ? null : micBtn,
        h('div', { class: 'grow' },
          statusEl,
          h('div', { class: 'row gap-sm' }, textInput, sendBtn))),
      h('div', { class: 'row gap-sm wrap dock-tools' },
        helpBtn, endBtn,
        h('span', { class: 'grow' }),
        speech.supported ? toggle('autoSpeak', 'انطق الردود') : null,
        mode !== 'text' ? toggle('handsFree', 'بدون لمس') : null,
        toggle('hideText', 'تحدّي الاستماع (إخفاء النص)')));

    // البداية: جمل تساعد على البدء
    showSuggestions(topic.starters, 'جمل تساعدك تبدأ:');
    setMic('idle');
    start();

    return h('div', { class: 'page voice-talk' },
      back,
      h('header', { class: 'scene card' },
        h('div', { class: 'row gap-sm wrap' }, levelBadge(level), chip(topic.titleAr, 'brand'), h('span', { class: 'pill', title: 'نقاط هذه المحادثة' }, icon('gem', 14), pointsEl)),
        h('h1', { class: 'scene-title' }, en(topic.title)),
        h('p', { class: 'muted' }, topic.goalAr),
        h('small', { class: 'muted' }, `تتكلم مع ${partner} · ${HEAR[mode].label}`)),
      chatEl,
      sugBox,
      dock);
  },
};

export default [hub, talk];
