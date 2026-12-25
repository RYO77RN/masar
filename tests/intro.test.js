// اختبارات مقدمة التشغيل: متى تظهر، وكيف تنتهي، وملفاتها — بدون متصفح.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

import { createInitialState, migrate } from '../src/core/schema.js';

const code = readFileSync(new URL('../src/intro.js', import.meta.url), 'utf8');
const tick = () => new Promise((ok) => { setImmediate(ok); });

/** متصفح مصغّر يكفي السكربت. الوقت يمشي يدوياً بـ later(ms) */
function open({ saved, session = {}, width = 1280, height = 800, reduced = false, saveData = false, desktop = false, fetchOk = true } = {}) {
  const el = () => {
    const on = {};
    const cls = new Set();
    return {
      on, cls, kids: [], attrs: {}, removed: false, duration: 3.5, played: 0,
      classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c) },
      setAttribute(k, v) { this.attrs[k] = v; }, appendChild(k) { this.kids.push(k); }, remove() { this.removed = true; },
      addEventListener(type, fn) { (on[type] ||= []).push(fn); }, fire(type) { (on[type] || []).forEach((fn) => fn()); },
      play() { this.played++; return Promise.resolve(); }, pause() {},
    };
  };
  const body = el();
  const root = el();
  const win = {};
  const timers = new Map();
  let id = 0;
  let now = 0;
  const calls = [];
  const env = {
    document: { documentElement: root, body, createElement: el, readyState: 'loading' },
    localStorage: { getItem: () => (saved ? JSON.stringify(saved) : null) },
    sessionStorage: { getItem: (k) => session[k] ?? null, setItem: (k, v) => { session[k] = v; } },
    location: { protocol: 'http:' }, navigator: { connection: { saveData } }, innerWidth: width, innerHeight: height,
    matchMedia: () => ({ matches: reduced }),
    fetch: (url) => { calls.push(url); return Promise.resolve({ ok: fetchOk, status: fetchOk ? 200 : 404, blob: () => Promise.resolve('x') }); },
    AbortController, Blob, Promise, Error, JSON, URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} },
    setTimeout: (fn, ms) => { timers.set(++id, [now + ms, fn]); return id; }, clearTimeout: (n) => timers.delete(n),
    addEventListener: (type, fn) => { (win[type] ||= []).push(fn); }, removeEventListener: (type, fn) => { win[type] = (win[type] || []).filter((f) => f !== fn); },
  };
  env.window = env;
  if (desktop) env.masarDesktop = {};
  vm.runInNewContext(code, env);
  const box = body.kids[0];
  let done = false;
  env.masarIntro.done.then(() => { done = true; });
  return {
    box, calls, session, root, video: box?.kids[0], intro: env.masarIntro,
    get done() { return done; },
    fire: (type, e) => (win[type] || []).forEach((fn) => fn(e)),
    key(k, more = {}) { const e = { key: k, blocked: false, preventDefault() { this.blocked = true; }, stopImmediatePropagation() {}, ...more }; this.fire('keydown', e); return e; },
    later(ms) { now += ms; for (const [n, [at, fn]] of [...timers]) if (at <= now) { timers.delete(n); fn(); } },
  };
}

test('المقدمة: مفعّلة لكل المستخدمين، حتى بيانات النسخ السابقة', () => {
  assert.equal(createInitialState().profile.look.intro, true);
  const old = createInitialState();
  delete old.profile.look.intro;
  assert.equal(migrate(old).profile.look.intro, true);
});

test('المقدمة لا تظهر إذا أُطفئت، أو ظهرت في نفس الجلسة، أو طلب الجهاز حركة أقل أو توفير البيانات', async () => {
  const session = {};
  assert.ok(open({ session }).box, 'أول مرة تظهر');
  for (const [why, opt] of Object.entries({ off: { saved: { intro: false } }, again: { session }, reduced: { reduced: true }, saveData: { saveData: true } })) {
    const p = open(opt);
    await tick();
    assert.equal(p.box, undefined, why);
    assert.deepEqual(p.calls, [], `${why}: ما تحمّل شي`);
    assert.equal(p.done, true, `${why}: التنبيهات ما تنتظر`);
    p.intro.ready();
  }
  assert.ok(open({ saved: { skin: 'toon', intro: true } }).box);
  assert.ok(open({ saved: { skin: 'toon' } }).box, 'شكل محفوظ من نسخة سابقة');
});

test('المقدمة: نسخة عريضة للشاشة ونسخة طولية للجوال', () => {
  assert.deepEqual(open().calls, ['assets/intro/night.mp4']);
  assert.deepEqual(open({ width: 390, height: 844 }).calls, ['assets/intro/night-tall.mp4']);
  assert.deepEqual(open({ width: 380, height: 560 }).calls, ['assets/intro/night-tall.mp4'], 'أصغر نافذة للتطبيق');
});

test('المقدمة تنتهي مع الفيديو، وتنتظر التطبيق إذا تأخر', async () => {
  const p = open();
  await tick();
  assert.equal(p.video.played, 1);
  assert.equal(p.video.muted, true);
  p.intro.ready();
  await tick();
  assert.equal(p.done, false, 'جهوز التطبيق ما يقطعها');
  p.video.fire('ended');
  await tick();
  assert.equal(p.done, true);
  assert.ok(p.box.cls.has('out') && !p.root.cls.has('has-intro'));
  p.later(500);
  assert.equal(p.box.removed, true);

  const slow = open();
  await tick();
  slow.video.fire('ended');
  await tick();
  assert.equal(slow.done, false, 'توقف على آخر لقطة');
  slow.intro.ready();
  await tick();
  assert.equal(slow.done, true);
});

test('المقدمة: أي زر أو ضغطة تتخطاها، واختصارات المتصفح لا', async () => {
  const p = open();
  await tick();
  for (const e of [p.key('r', { ctrlKey: true }), p.key('F5'), p.key('Shift')]) assert.equal(e.blocked, false);
  await tick();
  assert.equal(p.done, false);
  assert.equal(p.key('Enter').blocked, true, 'ما يوصل للتطبيق تحتها');
  await tick();
  assert.equal(p.done, true);
  assert.equal(p.key('Enter').blocked, false, 'بعدها لوحة المفاتيح للتطبيق');

  const q = open();
  q.box.fire('click');
  await tick();
  assert.equal(q.done, true, 'حتى قبل ما يحمّل الفيديو');
  assert.equal(q.video.played, 0);
});

test('المقدمة ما توقف التطبيق: ملف ناقص أو نت بطيء أو فيديو معلّق', async () => {
  const missing = open({ fetchOk: false });
  await tick();
  assert.equal(missing.done, true);

  const slow = open();
  slow.later(2500); // قبل ما يوصل الملف
  await tick();
  assert.equal(slow.done, true);
  assert.equal(slow.video.played, 0);

  const stuck = open();
  await tick();
  stuck.later(5000);
  await tick();
  assert.equal(stuck.done, true);
});

test('المقدمة في تطبيق ويندوز تبدأ مع ظهور النافذة', async () => {
  const p = open({ desktop: true });
  await tick();
  assert.equal(p.video.played, 0, 'النافذة ما زالت مخفية');
  p.later(3000);
  await tick();
  assert.equal(p.done, false);
  p.fire('focus');
  await tick();
  assert.equal(p.video.played, 1);

  const quiet = open({ desktop: true }); // فُتحت بدون تركيز
  await tick();
  quiet.fire('load');
  quiet.later(400);
  await tick();
  assert.equal(quiet.video.played, 1);
});

test('ملفات المقدمة: خفيفة، وبلا صوت، وتبدأ بدون انتظار آخر الملف', () => {
  for (const name of ['night', 'night-tall']) {
    const data = readFileSync(new URL(`../assets/intro/${name}.mp4`, import.meta.url));
    assert.ok(data.length < 5_000_000, `${name}: ${data.length}`);
    assert.equal(data.includes('soun'), false, `${name}: فيه مسار صوت`);
    assert.ok(data.indexOf('moov') < data.indexOf('mdat'), name);
  }
});
