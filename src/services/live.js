// المكالمة المباشرة مع Gemini Live: صوتك يروح لحظة بلحظة، وصوته يرجع لحظة بلحظة، وتقدر تقاطعه.
// الاتصال مباشر من جهازك إلى Google بمفتاحك. لا يُسجَّل الصوت ولا يُحفظ عندنا.
import { ai } from './ai.js';
import { bytesToBase64, rms } from '../engine/audio.js';
import {
  LIVE_IN, LIVE_OUT, LIVE_MODELS, LIVE_START, liveSetup, liveError, nextTry,
  floatToPcm, pcmToFloat, base64ToBytes, createDownsampler,
} from '../engine/live.js';

const IDLE_MS = 3 * 60000;     // سكوت الطرفين: ننهي المكالمة بدل ما تستهلك الحصة والميكروفون مفتوح
const CONNECT_MS = 15000;
const MAX_QUEUED = 256 * 1024; // نت بطيء: نترك الصوت القديم بدل ما يتراكم التأخير
const VOICE_LEVEL = 0.015;

// درجة التبسيط التي نجحت لكل نموذج، حتى لا نعيد المحاولات الفاشلة في المكالمة التالية
const plainOf = new Map();

export const live = {
  get supported() {
    return ai.hears && !!(globalThis.WebSocket && globalThis.AudioWorkletNode && navigator.mediaDevices?.getUserMedia);
  },

  /**
   * يبدأ مكالمة ويرجع التحكم بها. on = {
   *   state(name)  connecting | listening | speaking | reconnecting
   *   user(text), model(text), turnEnd(cut)   النص المكتوب
   *   end(kind)    null إذا أنهيتها أنت، أو نوع الخطأ (engine/live.js)
   * }
   * يرمي DOMException إذا رُفض الميكروفون.
   */
  async start({ system, voice, level, on }) {
    const mic = await openMic();
    let speaker;
    try { speaker = openSpeaker(); } catch (err) { mic.close(); throw err; }

    let ws = null;
    let tryNow = { m: 0, plain: plainOf.get(LIVE_MODELS[0]) || 0 };
    let ready = false;      // اكتمل الإعداد على الاتصال الحالي
    let started = false;    // بدأت المكالمة فعلاً مرة على الأقل
    let handle = null;      // لاستكمال نفس المكالمة إذا انقطع الاتصال
    let resumes = 0;
    let readyAt = 0;
    let ended = false;
    let muted = false;
    let state = '';
    let active = performance.now();
    let guard = null;

    const setState = (s) => { if (s !== state && !ended) { state = s; on.state(s); } };
    const send = (msg) => { if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg)); };

    function finish(kind = null) {
      if (ended) return;
      ended = true;
      clearInterval(tick);
      clearTimeout(guard);
      mic.close();
      speaker.close();
      if (ws) { ws.onclose = ws.onmessage = ws.onerror = null; try { ws.close(1000); } catch { /* مغلق */ } }
      on.end(kind);
    }

    function connect() {
      ready = false;
      const sock = ai.openLive();
      ws = sock;
      sock.binaryType = 'arraybuffer';
      sock.onopen = () => send(liveSetup({ model: LIVE_MODELS[tryNow.m], plain: tryNow.plain, system, voice, level, handle }));
      sock.onmessage = (e) => {
        let msg;
        try { msg = JSON.parse(typeof e.data === 'string' ? e.data : new TextDecoder().decode(e.data)); } catch { return; }
        receive(msg);
      };
      sock.onclose = (e) => { if (sock === ws) closed(e.code, e.reason); };
      clearTimeout(guard);
      guard = setTimeout(() => { if (sock === ws && !ready) { sock.onclose = null; sock.close(); closed(1006, 'timeout'); } }, CONNECT_MS);
    }

    function closed(code, reason) {
      if (ended) return;
      const kind = liveError(code, reason);
      const wasReady = ready;
      ready = false;
      if (!started) {
        const next = nextTry(kind, tryNow);
        if (!next) { finish(kind); return; }
        tryNow = next.m === tryNow.m ? next : { ...next, plain: plainOf.get(LIVE_MODELS[next.m]) || 0 };
        connect();
        return;
      }
      // انقطع وسط المكالمة: نكمّلها من نفس المكان
      if (wasReady && performance.now() - readyAt > 15000) resumes = 0;
      if (!handle || resumes >= 3 || ['key', 'region', 'quota', 'idle'].includes(kind)) { finish(kind); return; }
      resumes++;
      setState('reconnecting');
      guard = setTimeout(connect, resumes * 400);
    }

    function receive(msg) {
      if (msg.setupComplete) {
        ready = true;
        clearTimeout(guard);
        active = readyAt = performance.now();
        if (!started) {
          started = true;
          plainOf.set(LIVE_MODELS[tryNow.m], tryNow.plain);
          send({ realtimeInput: { text: LIVE_START } });
        }
        setState('listening');
      }
      if (msg.sessionResumptionUpdate?.resumable) handle = msg.sessionResumptionUpdate.newHandle || handle;
      const c = msg.serverContent;
      if (!c) return;
      active = performance.now();
      if (c.inputTranscription?.text) on.user(c.inputTranscription.text);
      if (c.interrupted) speaker.flush();
      for (const p of c.modelTurn?.parts || []) {
        const d = p.inlineData;
        if (!d?.data || c.interrupted) continue;
        speaker.push(base64ToBytes(d.data), Number(/rate=(\d+)/.exec(d.mimeType || '')?.[1]) || LIVE_OUT);
      }
      if (c.outputTranscription?.text) on.model(c.outputTranscription.text);
      if (c.interrupted) on.turnEnd(true);
      else if (c.turnComplete) on.turnEnd(false);
      if (ready) setState(speaker.playing ? 'speaking' : 'listening');
    }

    mic.onChunk = (samples) => {
      if (!muted && rms(samples) > VOICE_LEVEL) active = performance.now();
      if (!ready || ws.bufferedAmount > MAX_QUEUED) return;
      send({ realtimeInput: { audio: { data: bytesToBase64(floatToPcm(samples)), mimeType: `audio/pcm;rate=${LIVE_IN}` } } });
    };
    mic.onLost = () => finish('mic');

    const tick = setInterval(() => {
      if (ready) setState(speaker.playing ? 'speaking' : 'listening');
      if (speaker.playing) active = performance.now();
      if (started && performance.now() - active > IDLE_MS) finish('idle');
    }, 100);

    setState('connecting');
    connect();

    return {
      get muted() { return muted; },
      /** الكتم يرسل صمتاً، فيبقى الاتصال مفتوحاً */
      mute(v) { muted = v; mic.enable(!v); },
      /** تكتب بدل ما تتكلم */
      say(text) { active = performance.now(); send({ realtimeInput: { text } }); },
      levels: () => ({ me: muted ? 0 : mic.level(), them: speaker.level() }),
      end: () => finish(null),
    };
  },
};

async function openMic() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
  let ctx = new AudioContext({ sampleRate: LIVE_IN });
  const fail = (err) => { stream.getTracks().forEach((t) => t.stop()); ctx.close().catch(() => {}); throw err; };
  let src;
  try { src = ctx.createMediaStreamSource(stream); } catch { // Firefox: لازم نفس معدل الجهاز
    ctx.close().catch(() => {});
    ctx = new AudioContext();
    try { src = ctx.createMediaStreamSource(stream); } catch (err) { return fail(err); }
  }
  try { await ctx.audioWorklet.addModule(new URL('./mic.worklet.js', import.meta.url)); } catch (err) { return fail(err); }
  const node = new AudioWorkletNode(ctx, 'masar-mic', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' });
  const down = createDownsampler(ctx.sampleRate);
  let level = 0;
  const mic = {
    onChunk: null,
    onLost: null,
    level: () => level,
    enable(v) { stream.getTracks().forEach((t) => { t.enabled = v; }); },
    close() { mic.onChunk = mic.onLost = null; node.port.onmessage = null; stream.getTracks().forEach((t) => t.stop()); ctx.close().catch(() => {}); },
  };
  node.port.onmessage = (e) => { const x = down(e.data); level = rms(x); mic.onChunk?.(x); };
  stream.getAudioTracks()[0].onended = () => mic.onLost?.(); // انفصل الميكروفون
  src.connect(node);
  ctx.resume().catch(() => {});
  return mic;
}

/** يشغّل قطع الصوت متلاصقة بدون فراغات، ويسكت فوراً عند المقاطعة */
function openSpeaker() {
  const ctx = new AudioContext({ sampleRate: LIVE_OUT, latencyHint: 'interactive' });
  const meter = ctx.createAnalyser();
  meter.fftSize = 1024;
  meter.connect(ctx.destination);
  const frame = new Float32Array(meter.fftSize);
  const on = new Set();
  let next = 0;
  let odd = null; // بايت ناقص من نهاية القطعة السابقة
  ctx.resume().catch(() => {});
  return {
    get playing() { return on.size > 0; },
    push(bytes, rate) {
      let b = bytes;
      if (odd !== null) { b = new Uint8Array(bytes.length + 1); b[0] = odd; b.set(bytes, 1); odd = null; }
      if (b.length % 2) { odd = b[b.length - 1]; b = b.subarray(0, b.length - 1); }
      if (!b.length) return;
      const x = pcmToFloat(b);
      const buf = ctx.createBuffer(1, x.length, rate);
      buf.copyToChannel(x, 0);
      const s = ctx.createBufferSource();
      s.buffer = buf;
      s.connect(meter);
      const at = Math.max(next, ctx.currentTime + (on.size ? 0 : 0.06)); // هامش صغير في بداية كل رد ضد التقطيع
      next = at + buf.duration;
      on.add(s);
      s.onended = () => on.delete(s);
      s.start(at);
    },
    flush() { for (const s of on) { s.onended = null; try { s.stop(); } catch { /* لم يبدأ */ } } on.clear(); next = 0; odd = null; },
    level() { if (!on.size) return 0; meter.getFloatTimeDomainData(frame); return rms(frame); },
    close() { this.flush(); ctx.close().catch(() => {}); },
  };
}
