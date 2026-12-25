// يشغّل نموذج الصوت الطبيعي (Kokoro-82M) بعيداً عن الواجهة حتى لا تعلّق أثناء النطق.
import { makeG2P, parseDict, toIds } from './g2p.js';

const BASE = new URL('../../assets/voice/engine/', import.meta.url);
const SR = 24000;
const FRAME = 600; // النموذج يعطي مدة كل رمز بوحدة 25 جزءاً من الألف من الثانية
const CARRIER = 'ðə nˈɛkst wˈɜɹd ɪz: ';
let ready = null;
let skipBefore = 0;

async function file(name, cacheName) {
  const url = new URL(name, BASE).href;
  const hit = cacheName && await (await caches.open(cacheName)).match(url);
  const res = hit || await fetch(url);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res;
}

async function load({ cacheName, threads, inline }) {
  const get = async (n) => new Uint8Array(await (await file(n, cacheName)).arrayBuffer());
  const info = await (await file('engine.json', cacheName)).json();
  const [ort, wasmBinary, dictText, f, m, ...parts] = await Promise.all([
    import(new URL('ort.wasm.min.mjs', BASE).href),
    get('ort-wasm-simd-threaded.wasm'),
    file('dict.txt', cacheName).then((r) => r.text()),
    get('voice-f.bin'), get('voice-m.bin'),
    ...info.model.map(get),
  ]);
  ort.env.logLevel = 'error';
  ort.env.wasm.wasmBinary = wasmBinary;
  // الأنوية الإضافية Workers تُفتح من داخل هذا الـ Worker، وWebView2 في تطبيق ويندوز لا يوصل لها ملفات التطبيق فتعلّق.
  // هناك نعطيها الملف نفسه من الذاكرة (وdesktop/src/serve.rs يسمح به لهذا الـ Worker وحده).
  const mjs = inline
    ? URL.createObjectURL(new Blob([await (await file('ort-wasm-simd-threaded.mjs', cacheName)).text()], { type: 'text/javascript' }))
    : new URL('ort-wasm-simd-threaded.mjs', BASE).href;
  ort.env.wasm.wasmPaths = { mjs };
  ort.env.wasm.numThreads = threads;
  const model = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { model.set(p, at); at += p.length; }
  const session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });

  return { ort, session, g2p: makeG2P(parseDict(dictText)), voices: { f: new Float32Array(f.buffer), m: new Float32Array(m.buffer) }, tokens: session.inputNames.includes('tokens') ? 'tokens' : 'input_ids' };
}

/** يقص الصمت من الطرفين، ويوحّد العلو مع المقاطع المسجّلة */
function finish(x) {
  const win = 240;
  const env = [];
  for (let i = 0; i + win <= x.length; i += win) { let e = 0; for (let j = 0; j < win; j++) e += x[i + j] ** 2; env.push(Math.sqrt(e / win)); }
  const max = Math.max(...env, 1e-6);
  const on = env.findIndex((e) => e > max * 0.04);
  let off = env.length - 1;
  while (off > on && env[off] < max * 0.03) off--;
  const y = x.slice(Math.max(0, on * win - 1200), Math.min(x.length, (off + 1) * win + 4300));
  const loud = env.filter((e) => e > max * 0.15);
  const rms = Math.sqrt(loud.reduce((a, e) => a + e * e, 0) / loud.length);
  let peak = 1e-6;
  for (const v of y) if (Math.abs(v) > peak) peak = Math.abs(v);
  const gain = Math.min(0.075 / rms, 0.89 / peak);
  const fade = Math.min(288, y.length >> 1);
  for (let i = 0; i < y.length; i++) y[i] *= gain * Math.min(1, i / fade, (y.length - 1 - i) / fade);
  return y;
}

/** الكلمة بين رمزيها، ونمد الطرفين إلى أقرب سكتة حتى لا ينقص حرفها الأول أو الأخير */
function cutWord(x, a, b) {
  const k = 240;
  const rms = (i) => { let e = 0; for (let j = Math.max(0, i); j < i + k; j++) e += (x[j] || 0) ** 2; return Math.sqrt(e / k); };
  let max = 0;
  for (let i = a; i < b; i += k) max = Math.max(max, rms(i));
  const edge = (from, dir, n) => {
    const at = Array.from({ length: n }, (_, j) => from + dir * (j + 1) * k);
    return at.find((i) => rms(i) < 0.03 * max) ?? at.reduce((p, i) => (rms(i) < rms(p) ? i : p));
  };
  return x.slice(Math.max(0, edge(a, -1, 24) - k), edge(b, 1, 15) + 3 * k);
}

function wav(x) {
  const v = new DataView(new ArrayBuffer(44 + x.length * 2));
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true);
  return new Blob([v.buffer], { type: 'audio/wav' });
}

async function say({ text, voice, speed }) {
  const e = await ready;
  const body = toIds(e.g2p(text)).slice(0, 508);
  if (!body.length) return null;
  // الكلمة المفردة وحدها يضيف لها النموذج نَفَساً وصفيراً، فتُنطق في آخر جملة ثم تُقص منها (مثل tools/voice/record.py)
  const word = !/[.!?…]/.test(text) && text.trim().split(/\s+/).length <= 3;
  const pre = word ? toIds(CARRIER) : [];
  const ids = word ? [...pre, ...body, ...toIds('.')] : body;
  const pack = e.voices[voice] || e.voices.f;
  const row = Math.min(pack.length / 256 - 1, ids.length);
  const T = e.ort.Tensor;
  const out = await e.session.run({
    [e.tokens]: new T('int64', BigInt64Array.from([0, ...ids, 0], BigInt), [1, ids.length + 2]),
    style: new T('float32', pack.slice(row * 256, row * 256 + 256), [1, 256]),
    speed: new T('float32', Float32Array.of(speed), [1]),
  });
  const [audio, dur] = e.session.outputNames.map((n) => out[n].data);
  if (!word) return wav(finish(audio));
  const at = (n) => dur.slice(0, n).reduce((a, d) => a + Number(d), 0) * FRAME;
  const from = 1 + pre.length;
  return wav(finish(cutWord(audio, at(from), at(from + body.length))));
}

// الرسائل بالترتيب، والملغى منها (id أقل من skipBefore) يُتخطّى بدون حساب
let queue = Promise.resolve();
onmessage = ({ data }) => {
  if (data.type === 'load') {
    ready = load(data);
    ready.then(() => postMessage({ type: 'ready' }), (err) => postMessage({ type: 'failed', error: String(err?.message || err) }));
  } else if (data.type === 'cancel') skipBefore = data.before;
  else if (data.type === 'say') {
    queue = queue.then(async () => {
      if (data.id < skipBefore) return postMessage({ type: 'skip', id: data.id });
      // مهلة قصيرة حتى تصل رسالة الإلغاء قبل بدء حساب الجملة التالية
      await new Promise((r) => setTimeout(r));
      if (data.id < skipBefore) return postMessage({ type: 'skip', id: data.id });
      try { postMessage({ type: 'audio', id: data.id, blob: await say(data) }); } catch (err) { postMessage({ type: 'error', id: data.id, error: String(err?.message || err) }); }
    });
  }
};
