// تسجيل الصوت من الميكروفون (لما يسمعك Gemini بدل التعرّف المدمج — مثلاً في Brave).
// يتوقف تلقائياً بعد ثانية ونصف من الصمت، أو عند الضغط مرة ثانية، وبحد أقصى 30 ثانية.
import { encodeWav, bytesToBase64, rms } from '../engine/audio.js';

const RATE = 16000;
const MAX_MS = 30000;
const SILENCE_MS = 1500;
const NO_SPEECH_MS = 8000;
const SPEECH_LEVEL = 0.025;

export const recorder = {
  get supported() { return !!(navigator.mediaDevices?.getUserMedia && globalThis.MediaRecorder && globalThis.AudioContext); },

  /**
   * يبدأ التسجيل ويرجع { done: Promise<{ audio: { mime, data } | null, seconds }>, stop(), cancel() }
   * onLevel(0..1) لرسم مستوى الصوت.
   */
  async start({ onLevel } = {}) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    src.connect(analyser);
    const frame = new Float32Array(analyser.fftSize);
    const rec = new MediaRecorder(stream);
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };

    const started = performance.now();
    let heard = false;
    let lastVoice = started;
    let cancelled = false;
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(frame);
      const level = rms(frame);
      onLevel?.(Math.min(1, level * 8));
      const now = performance.now();
      if (level > SPEECH_LEVEL) { heard = true; lastVoice = now; }
      if (now - started > MAX_MS || (heard && now - lastVoice > SILENCE_MS) || (!heard && now - started > NO_SPEECH_MS)) stop();
    }, 100);

    const done = new Promise((resolve, reject) => {
      rec.onstop = async () => {
        clearInterval(timer);
        stream.getTracks().forEach((t) => t.stop());
        try {
          if (cancelled || !heard || !chunks.length) { resolve({ audio: null, seconds: 0 }); return; }
          const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
          const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
          // تحويل إلى 16 kHz أحادي
          const off = new OfflineAudioContext(1, Math.ceil(decoded.duration * RATE), RATE);
          const node = off.createBufferSource();
          node.buffer = decoded;
          node.connect(off.destination);
          node.start();
          const out = await off.startRendering();
          const wav = encodeWav(out.getChannelData(0), RATE);
          resolve({ audio: { mime: 'audio/wav', data: bytesToBase64(wav) }, seconds: decoded.duration });
        } catch (err) { reject(err); } finally { ctx.close().catch(() => {}); }
      };
    });

    function stop() { if (rec.state !== 'inactive') rec.stop(); }
    rec.start(250);
    return { done, stop, cancel() { cancelled = true; stop(); } };
  },
};
