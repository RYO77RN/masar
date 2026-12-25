// اختبارات الأشكال وصوت النقر وملف التقدّم وجملة التصفير — بدون متصفح.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { SKINS, TAP_SOUNDS, skinById } from '../src/data/skins.js';
import { ownsSkin, buySkin } from '../src/engine/economy.js';
import { createInitialState, migrate, SCHEMA_VERSION } from '../src/core/schema.js';
import { packProgress, readProgress, summarize, hasProgress } from '../src/core/transfer.js';
import { RECIPES } from '../src/services/tap.js';
import { samePhrase } from '../src/core/resetPhrase.js';

const toon = skinById('toon');
const css = readFileSync(new URL('../assets/css/skins.css', import.meta.url), 'utf8');

function learner(points = 500) {
  const s = createInitialState();
  s.profile.onboarded = true;
  s.profile.name = 'سعد';
  s.economy.points = points;
  s.cards = { a: { reps: 3 }, b: { reps: 1 }, c: { reps: 0 } };
  return s;
}

test('الأشكال: واحد مجاني، والباقي بأسعار متصاعدة، ولكل واحد ألوان وصوت', () => {
  assert.deepEqual(SKINS.filter((x) => !x.price).map((x) => x.id), ['road']);
  const prices = SKINS.slice(1).map((x) => x.price);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  for (const s of SKINS) {
    assert.ok(RECIPES[s.tap], `${s.id}: صوت ${s.tap}`);
    if (s.price) assert.ok(css.includes(`.skin-demo[data-skin="${s.id}"]`), `${s.id}: ألوانه في skins.css`);
    assert.match(s.color[s.modes === 'dark' ? 1 : 0], /^#[0-9a-f]{6}$/);
  }
  assert.equal(skinById('غير موجود').id, 'road');
});

test('شراء شكل: يخصم مرة واحدة، ولا يفتح بنقاط ناقصة', () => {
  const s = learner(toon.price - 1);
  assert.equal(ownsSkin(s, toon), false);
  assert.deepEqual(buySkin(s, toon), { ok: false, missing: 1 });
  assert.equal(s.economy.points, toon.price - 1);
  s.economy.points = toon.price + 10;
  assert.equal(buySkin(s, toon).ok, true);
  assert.equal(s.economy.points, 10);
  assert.equal(ownsSkin(s, toon), true);
  buySkin(s, toon);
  assert.equal(s.economy.points, 10, 'ما ينخصم مرتين');
});

test('بيانات النسخ السابقة تاخذ الشكل الأصلي وما تفقد شي', () => {
  const old = learner(77);
  delete old.profile.look;
  delete old.economy.unlocked.skins;
  const s = migrate(old);
  assert.equal(s.profile.look.skin, 'road');
  assert.equal(s.profile.look.tap.on, true);
  assert.deepEqual(s.economy.unlocked.skins, []);
  assert.equal(s.economy.points, 77);
  assert.equal(Object.keys(s.cards).length, 3);
});

test('أصوات النقر: قصيرة، بلا تشويش أو قفزة في البداية والنهاية', () => {
  for (const t of TAP_SOUNDS) if (t.id !== 'auto') assert.ok(RECIPES[t.id], t.id);
  for (const [id, make] of Object.entries(RECIPES)) {
    const x = make();
    const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    assert.ok(x.length / 44100 <= 0.15, `${id}: أطول من 150 جزءاً من الألف`);
    assert.ok(peak > 0.2 && peak <= 0.61, `${id}: الذروة ${peak}`);
    assert.ok(x.every(Number.isFinite), id);
    assert.ok(Math.abs(x[0]) < 0.01 && Math.abs(x.at(-1)) < 0.01, `${id}: طقطقة`);
  }
});

test('ملف التقدّم: يرجع مثل ما كان، ويقبل النسخ القديمة، ويرفض الناقص والأحدث', async () => {
  const s = learner();
  const logs = [{ id: 'a', g: 3 }];
  const text = await packProgress(s, logs);
  assert.match(text, /^MASAR1:[A-Za-z0-9+/=]+$/);
  const back = await readProgress(`\uFEFF${text.slice(0, 40)}\r\n${text.slice(40)}\n`);
  assert.deepEqual(back.state, s);
  assert.deepEqual(back.logs, logs);
  assert.equal((await readProgress(JSON.stringify({ app: 'EnglishPath', state: s, logs }))).state.economy.points, 500);
  const no = (t, re) => assert.rejects(readProgress(t), (e) => e.friendly && re.test(e.message));
  await no(text.slice(0, -40), /ناقص/);
  await no(text.replace(/.{9}$/, 'AAAAAAAA='), /ناقص/);
  await no('مرحبا', /مو ملف تقدّم/);
  await no('{"a":1}', /مو ملف تقدّم/);
  await no('null', /مو ملف تقدّم/);
  await no(JSON.stringify({ app: 'EnglishPath', state: { ...s, version: SCHEMA_VERSION + 1 } }), /أحدث/);
  await no(JSON.stringify({ app: 'EnglishPath', state: { version: 1 } }), /ناقص/);
});

test('ملخص التقدّم: يعد المدروس فقط، والجهاز الجديد ما عنده شي يُسأل عنه', () => {
  assert.equal(summarize(learner()).words, 2);
  assert.equal(hasProgress(learner()), true);
  assert.equal(hasProgress(createInitialState()), false);
});

test('جملة التصفير: تتسامح مع الهمزة والمسافة، وترفض غيرها', () => {
  for (const ok of ['احذف كل تقدمي', 'أحذف كل تقدّمي', '  احذف   كل تقدمي ']) assert.equal(samePhrase(ok), true, ok);
  for (const no of ['', 'احذف', 'احذف كل', 'احذف تقدمي', 'نعم', 'احذف كل تقدمي الآن']) assert.equal(samePhrase(no), false, no);
});
