// لقطات الألعاب: سلامة البيانات، ورسائل مشغّل يوتيوب، وحفظ النتيجة.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { CLIP_GAMES, clipGame, clipKey } from '../src/data/gameClips.js';
import { LINE_WORLDS } from '../src/data/gameLines.js';
import { LEVEL_IDS } from '../src/data/levels.js';
import { ECONOMY } from '../src/config.js';
import { createInitialState } from '../src/core/schema.js';
import { finishLines } from '../src/engine/gameLines.js';
import { hasScene } from '../src/ui/gameScenes.js';

const clips = CLIP_GAMES.flatMap((g) => g.clips.map((c) => ({ ...c, game: g.id })));

test('كل لعبة لها قناة ومستوى ورسم، ومفتاحها ما يصطدم بالعوالم', () => {
  assert.ok(CLIP_GAMES.length);
  assert.equal(new Set(CLIP_GAMES.map((g) => g.id)).size, CLIP_GAMES.length);
  for (const g of CLIP_GAMES) {
    assert.ok(g.title && g.by && LEVEL_IDS.includes(g.level) && hasScene(g.scene) && g.clips.length >= 2, g.id);
    assert.ok(!LINE_WORLDS.some((w) => w.id === clipKey(g)));
    assert.equal(clipGame(g.id), g);
  }
});

test('كل لقطة: رقم فيديو صحيح، وقصيرة، وبدون تداخل مع غيرها', () => {
  assert.equal(new Set(clips.map((c) => c.id)).size, clips.length);
  for (const c of clips) {
    assert.match(c.v, /^[\w-]{11}$/, c.id);
    assert.ok(c.a >= 0 && c.b - c.a >= 1.4 && c.b - c.a <= 14, `${c.id}: ${c.b - c.a}`);
    for (const o of clips) if (o !== c && o.v === c.v) assert.ok(o.a >= c.b - 0.6 || o.b <= c.a + 0.6, `${c.id} تتداخل مع ${o.id}`);
  }
});

test('كل سؤال: أربع إجابات مختلفة بالعربي، وكلمات مفردة بمعانيها، وبدون نقل كلام اللقطة', () => {
  for (const c of clips) {
    assert.ok(c.ask.endsWith('؟'), c.id);
    assert.equal(new Set(c.options).size, 4, c.id);
    assert.ok(c.options.includes(c.answer), c.id);
    for (const t of [c.ask, ...c.options]) assert.ok(!/[A-Za-z]{2,} [A-Za-z]{2,}/.test(t), `${c.id}: جملة إنجليزية في السؤال`);
    assert.ok(c.words.length >= 1 && c.words.length <= 4, c.id);
    for (const [w, ar] of c.words) assert.ok(/^[A-Za-z' -]+$/.test(w) && w.split(' ').length <= 5 && /[ء-ي]/.test(ar), `${c.id}: ${w}`);
  }
});

test('النتيجة: نقاط أول نجاح وأول علامة كاملة فقط، ومفتاحها مستقل', () => {
  const s = createInitialState();
  const g = CLIP_GAMES[0];
  const n = g.clips.length;
  assert.equal(finishLines(s, clipKey(g), 0, n, g.title).passed, false);
  const res = finishLines(s, clipKey(g), n, n, g.title);
  assert.equal(res.points, ECONOMY.earn.gameLines + ECONOMY.earn.gameLinesPerfect);
  assert.equal(finishLines(s, clipKey(g), n, n, g.title).points, 0);
  assert.equal(s.gameLines[clipKey(g)].best, n);
  assert.ok(!s.gameLines[g.id]);
});

test('تطبيق ويندوز يسمح بإطار يوتيوب فقط، ولا يدخل سكربت خارجي', () => {
  const rs = readFileSync(new URL('../desktop/src/serve.rs', import.meta.url), 'utf8');
  assert.match(rs, /frame-src https:\/\/www\.youtube-nocookie\.com;/);
  assert.match(rs, /script-src 'self' 'wasm-unsafe-eval';/);
});

// ---------- المشغّل: متصفح مصغّر يكفي لرسائل يوتيوب ----------
function fakeBrowser() {
  const listeners = { message: [], visibilitychange: [] };
  const sent = [];
  class El {
    constructor(tag) { this.tag = tag; this.on = {}; this.kids = []; this.style = {}; this.contentWindow = { postMessage: (m, to) => sent.push([JSON.parse(m), to]) }; }
    setAttribute(k, v) { this[k] = v; }
    addEventListener(k, f) { this.on[k] = f; }
    append(...x) { this.kids.push(...x); }
    replaceChildren(...x) { this.kids = x; }
    remove() { this.gone = true; }
  }
  const g = {
    document: { createElement: (t) => new El(t), createTextNode: (t) => t, addEventListener: (k, f) => listeners[k].push(f), removeEventListener: () => {}, hidden: false },
    addEventListener: (k, f) => listeners[k].push(f), removeEventListener: (k, f) => { listeners[k] = listeners[k].filter((x) => x !== f); },
    location: { origin: 'http://localhost:5174' }, Node: El, HTMLIFrameElement: El, crossOriginIsolated: false,
  };
  for (const [k, v] of Object.entries(g)) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true, writable: true });
  return { sent, listeners, say: (frame, data, origin = 'https://www.youtube-nocookie.com') => listeners.message.forEach((f) => f({ source: frame.contentWindow, origin, data: JSON.stringify(data) })) };
}

test('المشغّل: يبدأ من الثانية المطلوبة، ويوقف عند النهاية، ويعيد بدون فتح جديد', async () => {
  const { sent, say } = fakeBrowser();
  const { clipPlayer } = await import('../src/services/ytClip.js');
  const states = [];
  const p = clipPlayer((s) => states.push(s));
  const clip = { v: 'HVRzx17WHVk', a: 13.4, b: 13.6 };
  p.play(clip);
  const frame = p.el.kids[0];
  assert.ok(frame.src.startsWith('https://www.youtube-nocookie.com/embed/HVRzx17WHVk?'));
  assert.ok(!/autoplay=1/.test(frame.src), 'التشغيل بأمر منا حتى يبدأ من الجزء الصحيح من الثانية');
  say(frame, { event: 'onReady' }, 'https://evil.example');
  assert.equal(sent.length, 0, 'رسالة من موقع غير يوتيوب تُهمل');
  say(frame, { event: 'onReady' });
  const load = sent.find(([m]) => m.func === 'loadVideoById');
  assert.deepEqual(load[0].args, [{ videoId: clip.v, startSeconds: clip.a, endSeconds: clip.b + 0.3 }]);
  assert.ok(sent.every(([, to]) => to === 'https://www.youtube-nocookie.com'));
  say(frame, { event: 'infoDelivery', info: { playerState: 1, currentTime: 13.4 } });
  assert.deepEqual(states, ['load', 'play']);
  assert.deepEqual(sent.at(-1)[0].args, ['captions', 'track', {}], 'الكتابة مطفية ما لم يطلبها');
  await new Promise((r) => setTimeout(r, 320));
  assert.equal(states.at(-1), 'done');
  assert.equal(sent.at(-1)[0].func, 'pauseVideo');
  say(frame, { event: 'infoDelivery', info: { playerState: 2, currentTime: 13.61 } });
  p.play(clip);
  assert.equal(p.el.kids[0], frame, 'نفس الإطار');
  assert.deepEqual(sent.slice(-2).map(([m]) => m.func), ['seekTo', 'playVideo']);
  say(frame, { event: 'infoDelivery', info: { playerState: 1 } });
  assert.equal(states.at(-1), 'load', 'الوقت القديم بعد النهاية ما يُحسب بداية');
  say(frame, { event: 'infoDelivery', info: { currentTime: 13.41 } });
  assert.equal(states.at(-1), 'play');
  p.stop();
  assert.equal(states.at(-1), 'stop');
  p.play({ ...clip, a: 13.6, b: 14.6 });
  assert.deepEqual([sent.at(-1)[0].func, sent.at(-1)[0].args], ['loadVideoById', [{ videoId: clip.v, startSeconds: 13.6, endSeconds: 14.9 }]], 'لقطة ثانية من نفس الفيديو لها نهايتها');
  p.play(clip, { cc: true });
  assert.equal(p.el.kids[0], frame, 'الكتابة ما تحتاج فتح المشغّل من جديد');
  say(frame, { event: 'infoDelivery', info: { playerState: 1, currentTime: 13.41 } });
  assert.deepEqual(sent.at(-1)[0].args, ['captions', 'track', { languageCode: 'en' }]);
  say(frame, { event: 'onError', info: 5 });
  assert.equal(states.at(-1), 'error');
  p.play(clip);
  const second = p.el.kids[0];
  assert.notEqual(second, frame);
  p.stop();
  p.play(clip);
  assert.notEqual(p.el.kids[0], second, 'ما رد المشغّل؟ الضغطة الجديدة تفتحه من جديد');
  p.destroy();
});

test('المشغّل: ما رد؟ يقول تأخرت ويحاول مرة ثانية وحدة، واللقطة تشتغل إذا رجع النت', async (t) => {
  const { sent, say } = fakeBrowser();
  const { clipPlayer } = await import('../src/services/ytClip.js');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const states = [];
  const p = clipPlayer((s) => states.push(s));
  p.play({ v: 'HVRzx17WHVk', a: 13.4, b: 15 });
  const first = p.el.kids[0];
  t.mock.timers.tick(12001);
  assert.deepEqual(states, ['load', 'slow']);
  const second = p.el.kids[0];
  assert.notEqual(second, first);
  t.mock.timers.tick(60000);
  assert.equal(p.el.kids[0], second, 'محاولة وحدة فقط');
  say(second, { event: 'onReady' });
  assert.equal(sent.filter(([m]) => m.func === 'loadVideoById').length, 1);
  say(second, { event: 'infoDelivery', info: { playerState: 1, currentTime: 13.5 } });
  assert.equal(states.at(-1), 'play');
  p.play({ v: 'HVRzx17WHVk', a: 20, b: 22 });
  t.mock.timers.tick(12001);
  assert.equal(p.el.kids[0], second, 'المشغّل يرد: يعيد تحميل اللقطة بدون فتح إطار جديد');
  assert.equal(sent.filter(([m]) => m.func === 'loadVideoById' && m.args[0].startSeconds === 20).length, 2);
  p.destroy();
});

test('القفل: ما فيه شريط وقت ولا كيبورد ولا ملء شاشة ولا رابط للمقطع الكامل', async () => {
  fakeBrowser();
  const { clipPlayer } = await import('../src/services/ytClip.js');
  const p = clipPlayer();
  assert.notEqual(p.el.hidden, false, 'مخفي قبل التشغيل');
  p.play({ v: 'HVRzx17WHVk', a: 13.4, b: 15.2 });
  const frame = p.el.kids[0];
  const q = new URL(frame.src).searchParams;
  for (const [k, v] of Object.entries({ controls: '0', disablekb: '1', fs: '0', rel: '0', start: '13', end: '16' })) assert.equal(q.get(k), v, k);
  assert.match(frame.allow, /fullscreen 'none'; picture-in-picture 'none'/);
  assert.equal(frame.allowfullscreen, undefined);
  p.destroy();
  for (const f of ['../src/features/gameClips.js', '../src/services/ytClip.js']) assert.ok(!/youtube\.com\/watch|youtu\.be/.test(readFileSync(new URL(f, import.meta.url), 'utf8')), f);
});

test('القفل: المشغّل يختفي إذا وقفت اللقطة، وأي تشغيل برا ثوانيها يقفله', async (t) => {
  const { sent, say } = fakeBrowser();
  const { clipPlayer } = await import('../src/services/ytClip.js');
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const states = [];
  const p = clipPlayer((s) => states.push(s));
  const clip = { v: 'HVRzx17WHVk', a: 20, b: 24 };
  const info = (playerState, currentTime) => say(p.el.kids[0], { event: 'infoDelivery', info: { playerState, currentTime } });
  const start = () => { p.play(clip); say(p.el.kids[0], { event: 'onReady' }); info(1, 20.1); };
  start();
  assert.equal(p.el.hidden, false);
  // قفز لقدام: يوقف فوراً ويختفي
  info(1, 90);
  t.mock.timers.tick(1);
  assert.equal(states.at(-1), 'done');
  assert.equal(p.el.hidden, true);
  // رجع لقبل اللقطة
  start();
  info(1, 5);
  assert.equal(states.at(-1), 'stop');
  assert.equal(p.el.hidden, true);
  // زر الوسائط شغّله وهو مخفي: ينشال كامل
  const frame = p.el.kids[0];
  info(2, 5);
  t.mock.timers.tick(1500);
  info(1, 5.2);
  assert.equal(frame.gone, true);
  // بدأ من مكان غلط: نرجّعه للبداية بدل ما نتركه يكمل
  p.play(clip);
  say(p.el.kids[0], { event: 'onReady' });
  t.mock.timers.tick(1500);
  info(1, 0.4);
  assert.deepEqual([sent.at(-1)[0].func, sent.at(-1)[0].args], ['seekTo', [20, true]]);
  assert.notEqual(states.at(-1), 'play');
  // محذوفة من يوتيوب
  say(p.el.kids[0], { event: 'onError', info: 100 });
  assert.equal(states.at(-1), 'gone');
  assert.equal(p.el.hidden, true);
  p.destroy();
});
