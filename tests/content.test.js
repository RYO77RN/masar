// اختبارات محتوى النسخة 1.0: الكلمات، القواعد، البودكاست، التنزيلات
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { lexicon, findInSentence, POS_LABELS, TOPIC_LABELS } from '../src/data/lexicon.js';
import { LEVEL_IDS } from '../src/data/levels.js';
import { GRAMMAR, lessonById } from '../src/data/grammar/index.js';
import { FEEDS, SHOWS } from '../src/data/feeds.js';
import { AUDIOBOOKS } from '../src/data/audiobooks.js';
import { plan } from '../tools/music-rule.mjs';
import { clips } from '../tools/voice/texts.mjs';
import { voiceKey } from '../src/services/voiceKey.js';
import { finishLesson, lessonDue, lessonState } from '../src/engine/grammar.js';
import { checkSpelling, buildQuestion, pickType } from '../src/engine/questions.js';
import { createInitialState } from '../src/core/schema.js';

lexicon.init([]);
const AR = /[\u0600-\u06ff]/;

test('المعجم: أكثر من 10,000 كلمة، كل واحدة بمعنى عربي ومثال ونوع وموضوع معروف', () => {
  assert.ok(lexicon.size > 10000, `${lexicon.size}`);
  for (const e of lexicon.all()) {
    assert.ok(AR.test(e.ar), `معنى: ${e.id}`);
    assert.ok(e.ex && !AR.test(e.ex), `مثال: ${e.id}`);
    assert.ok(POS_LABELS[e.pos] && TOPIC_LABELS[e.topic], `تصنيف: ${e.id}`);
  }
  for (const l of LEVEL_IDS) assert.ok(lexicon.byLevel(l).length >= 800, l);
});

test('أمثلة الكلمات المضافة تحتوي الكلمة نفسها (لازم لتمرين الفراغ)', async () => {
  for (const l of ['a1', 'a2', 'b1', 'b2', 'c1']) {
    for (const [w, , , ex] of (await import(`../src/data/words/${l}-more.js`)).default) {
      assert.ok(findInSentence(w, ex), `${w}: ${ex}`);
    }
  }
});

test('الإملاء يتسامح مع النبرات والشرطة وعلامة السؤال، ولا يقبل كلمة ثانية', () => {
  assert.equal(checkSpelling('cliche', 'cliché').correct, true);
  assert.equal(checkSpelling('well off', 'well-off').correct, true);
  assert.equal(checkSpelling('how are you', 'How are you?').correct, true);
  assert.equal(checkSpelling('cat', 'car').correct, false);
});

test('العبارات الطويلة لا تأتي في تمرين الكتابة، والأسئلة لها 4 خيارات مختلفة', () => {
  const long = lexicon.get('let the cat out of the bag|phr');
  for (let i = 0; i < 60; i++) assert.notEqual(pickType(long, { reps: 9, s: 40 }), 'spell');
  for (const type of ['en2ar', 'ar2en', 'cloze']) {
    const q = buildQuestion(long, type);
    assert.equal(new Set(q.options.map((o) => o.text)).size, 4);
  }
});

test('القواعد: كل درس كامل وإجاباته ضمن الخيارات', () => {
  assert.ok(GRAMMAR.length >= 70);
  assert.equal(new Set(GRAMMAR.map((l) => l.id)).size, GRAMMAR.length);
  for (const l of GRAMMAR) {
    assert.ok(AR.test(l.titleAr) && l.intro.length && l.ex.length >= 3 && l.quiz.length >= 3, l.id);
    for (const [en, ar] of l.ex) assert.ok(en && AR.test(ar), `${l.id}: ${en}`);
    for (const [q, opts, right] of l.quiz) {
      assert.ok(q.length > 5, `${l.id}: ${q}`);
      assert.ok(right >= 0 && right < opts.length && new Set(opts).size === opts.length, `${l.id}: ${q}`);
    }
  }
  for (const lv of LEVEL_IDS) assert.ok(GRAMMAR.filter((l) => l.level === lv).length >= 10, lv);
});

test('إكمال درس: يحفظ النتيجة، يعطي النقاط مرة، ويرجّعه للمراجعة بعد أيام', () => {
  const s = createInitialState();
  const l = GRAMMAR[0];
  const n = l.quiz.length;
  const before = s.economy.points;
  assert.equal(finishLesson(s, l, n, n, '2026-12-01').passed, true);
  const after = s.economy.points;
  assert.ok(after > before);
  assert.ok(lessonState(s, l.id).done);
  assert.equal(lessonDue(s, l.id, '2026-12-02'), false);
  assert.equal(lessonDue(s, l.id, '2026-12-04'), true);
  finishLesson(s, l, n, n, '2026-12-04');
  assert.equal(s.economy.points, after, 'لا نقاط مكررة لنفس الدرس');
  assert.equal(lessonDue(s, l.id, '2026-12-08'), false, 'الفاصل يطول بعد كل نجاح');
  finishLesson(s, l, 0, n, '2026-12-20');
  assert.equal(lessonDue(s, l.id, '2026-12-21'), true, 'الدرس المنسي يرجع اليوم الثاني');
  assert.ok(lessonById(l.id));
});

test('البودكاست: صوت فقط بروابط https، والتحميل للمسموح فقط، وأماكن التخطي سليمة', () => {
  assert.equal(FEEDS.length, SHOWS.length + AUDIOBOOKS.length);
  assert.equal(new Set(FEEDS.map((f) => f.id)).size, FEEDS.length);
  let total = 0;
  for (const f of FEEDS) {
    const eps = JSON.parse(readFileSync(new URL(`../src/data/episodes/${f.id}.json`, import.meta.url), 'utf8'));
    assert.ok(eps.length > 0, f.id);
    total += eps.length;
    assert.equal(new Set(eps.map((e) => e.u)).size, eps.length, `${f.id}: رابط مكرر`);
    for (const e of eps) {
      assert.match(e.u, /^https:\/\/\S+$/, `${f.id}: ${e.t}`);
      assert.doesNotMatch(e.u, /youtu|\.(mp4|m4v|webm)(\?|$)/i, `${f.id}: ${e.t}`);
      let last = -1;
      for (const [a, b] of e.k || []) { assert.ok(a > last && b > a && b <= e.s + 2, `${f.id}: ${e.t} ${JSON.stringify(e.k)}`); last = b; }
    }
    if (f.download) assert.match(f.by, /VOA|LibriVox/, f.id);
  }
  assert.ok(total > 1500, `${total}`);
});

test('قاعدة الموسيقى: المقدمة تُتخطى، والموسيقى الطويلة ترفض الحلقة', () => {
  const ep = (dur, ...music) => {
    const m = Buffer.alloc(Math.round(dur / 0.5));
    for (const [a, b] of music) m.fill(230, a * 2, b * 2);
    return { dur, per: 0.5, m: m.toString('base64') };
  };
  assert.deepEqual(plan(ep(300)), []);
  const intro = plan(ep(300, [1, 12]));
  assert.equal(intro.length, 1);
  assert.equal(intro[0][0], 0, 'يبدأ التشغيل بعد المقدمة');
  assert.ok(intro[0][1] >= 12 && intro[0][1] < 14);
  const outro = plan(ep(300, [285, 300]));
  assert.equal(outro.at(-1)[1], 300, 'الخاتمة إلى نهاية الحلقة');
  assert.equal(plan(ep(300, [100, 108])).length, 1, 'فاصل قصير');
  assert.deepEqual(plan(ep(50, [1, 4], [44, 47])).map(([a, b]) => b - a < 8), [true, true], 'حلقة قصيرة: ما يضيع الكلام اللي بين المقدمة والخاتمة');
  assert.equal(plan(ep(300, [60, 200])), null, 'خلفية طويلة');
  assert.equal(plan(ep(300, [60, 64], [100, 104], [150, 154])), null, 'فواصل كثيرة');
});

test('الصوت: كل نص ثابت ينطقه التطبيق له تسجيل، وملفات التسجيل كاملة', () => {
  const dir = new URL('../assets/voice/', import.meta.url);
  const meta = JSON.parse(readFileSync(new URL('index.json', dir)));
  const buf = readFileSync(new URL(meta.index, dir));
  const have = new Set();
  let p = 0;
  for (const [file, count, size] of meta.packs) {
    let sum = 0;
    for (let i = 0; i < count; i++, p += 9) { have.add(buf.readUIntBE(p, 6)); sum += buf.readUIntBE(p + 6, 3); }
    assert.equal(sum, size, file);
    assert.equal(statSync(new URL(file, dir)).size, size, file);
  }
  assert.equal(p, buf.length);
  const missing = clips.filter((c) => !c.base && !have.has(voiceKey(c.text) % 2 ** 48));
  assert.equal(missing.length, 0, missing.slice(0, 5).map((c) => c.text).join(' | '));
  assert.ok(existsSync(new URL('LICENSE.txt', dir)));
});

test('محرّك الصوت الطبيعي: ملفاته كاملة ومعها الرخصة', () => {
  const dir = new URL('../assets/voice/engine/', import.meta.url);
  const info = JSON.parse(readFileSync(new URL('engine.json', dir)));
  for (const [name, size] of Object.entries(info.files)) {
    assert.equal(statSync(new URL(name, dir)).size, size, name);
    assert.ok(size < 25 * 1048576, `${name}: استضافات كثيرة ترفض أكبر من 25MiB`);
  }
});
