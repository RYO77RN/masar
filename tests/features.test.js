// اختبارات الأقسام الجديدة (0.3): الذكاء الاصطناعي، الصوت، القصص، البودكاست، المعلومات — بدون شبكة.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { chatModels, pickModel, thinkingConfig, parseJsonLoose, geminiError, normalizeTurn, normalizeSuggestions,
  normalizeFeedback, feedbackPrompt, normalizeTranslation, validateStory, storyPrompt, talkSystem, GENRE_EN } from '../src/engine/ai.js';
import { encodeWav, bytesToBase64, rms } from '../src/engine/audio.js';
import { LIVE_MODELS, liveSetup, liveSystem, liveError, liveMessage, nextTry, floatToPcm, pcmToFloat, base64ToBytes, createDownsampler, createCaptions, wordCount, clockText } from '../src/engine/live.js';
import { addCapped } from '../src/engine/economy.js';
import { createInitialState, migrate } from '../src/core/schema.js';
import { ECONOMY } from '../src/config.js';
import { STORIES, BOOKS, CHAPTERS, GENRES, bookById, storyById } from '../src/data/stories.js';
import { TIPS, TIP_CATS, tipOfDay } from '../src/data/tips.js';
import { LISTEN_TIPS } from '../src/data/listenTips.js';
import { VOICE_TOPICS, freeTopic, topicById } from '../src/data/voiceTopics.js';
import { LEVEL_IDS } from '../src/data/levels.js';
import { lexicon } from '../src/data/lexicon.js';

lexicon.init([]);

// ———————— Gemini ————————

test('اختيار النموذج: Flash المستقر الأحدث أولاً، واستبعاد غير المحادثة', () => {
  const models = [
    { name: 'models/gemini-3.6-flash', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.8-flash', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.8-pro', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.9-flash-preview-05-20', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.5-flash-lite', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-embedding-002', supportedGenerationMethods: ['embedContent'] },
    { name: 'models/gemini-3.8-flash-image', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.8-flash-tts', supportedGenerationMethods: ['generateContent'] },
  ];
  const list = chatModels(models);
  assert.equal(list[0], 'gemini-3.8-flash');
  assert.ok(!list.some((m) => /embedding|image|tts/.test(m)));
  assert.ok(list.indexOf('gemini-3.8-flash') < list.indexOf('gemini-3.8-pro'));
  assert.ok(list.indexOf('gemini-3.6-flash') < list.indexOf('gemini-3.9-flash-preview-05-20'), 'المستقر قبل التجريبي');
  assert.equal(pickModel([]), 'gemini-flash-latest');
});

test('إعداد التفكير حسب النموذج', () => {
  assert.deepEqual(thinkingConfig('gemini-2.5-flash'), { thinkingBudget: 0 });
  assert.deepEqual(thinkingConfig('gemini-3.8-flash'), { thinkingLevel: 'low' });
  assert.equal(thinkingConfig('gemini-3.8-pro'), null);
});

test('قراءة JSON من ردود غير مرتبة', () => {
  assert.deepEqual(parseJsonLoose('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(parseJsonLoose('Sure! {"a":2} hope it helps'), { a: 2 });
  assert.equal(parseJsonLoose('no json here'), null);
  assert.deepEqual(parseJsonLoose({ a: 3 }), { a: 3 });
});

test('رسائل أخطاء Gemini بالعربي', () => {
  assert.equal(geminiError(0).code, 'network');
  assert.equal(geminiError(400, { error: { message: 'API key not valid. Please pass a valid API key.' } }).code, 'key');
  assert.equal(geminiError(400, { error: { message: 'User location is not supported for the API use.' } }).code, 'region');
  assert.equal(geminiError(429, {}).code, 'quota');
  assert.equal(geminiError(404, {}).code, 'model');
  assert.equal(geminiError(503, {}).code, 'server');
  assert.equal(geminiError(400, { error: { message: 'thinking_level is not supported' } }).code, 'thinking');
  for (const s of [0, 400, 403, 404, 429, 500]) assert.match(geminiError(s, {}).message, /[؀-ۿ]/);
});

test('رد المحادثة: تصحيح ونطق وترجمة', () => {
  const t = normalizeTurn(JSON.stringify({ reply: 'Great!', reply_ar: 'رهيب', correction: { better: 'I agree.', note_ar: 'agree فعل' }, pronunciation: { word: 'people', tip_ar: 'P مو B' } }));
  assert.equal(t.reply, 'Great!');
  assert.equal(t.replyAr, 'رهيب');
  assert.deepEqual(t.correction, { better: 'I agree.', note: 'agree فعل' });
  assert.equal(t.pronunciation.word, 'people');
  assert.equal(normalizeTurn('{"reply":"Hi","correction":null}').correction, null);
  assert.equal(normalizeTurn('Just text reply').reply, 'Just text reply', 'نص بدون JSON يصير رداً');
  assert.equal(normalizeTurn('{}'), null);
});

test('الاقتراحات والتقييم: تنظيف وحدود', () => {
  const sug = normalizeSuggestions('{"suggestions":[{"en":"I work.","ar":"أشتغل"},{"en":""},{"en":"Me too."}]}');
  assert.equal(sug.length, 2);
  const fb = normalizeFeedback({ score: 9, summary: 'ممتاز', strengths: ['a', 'b', 'c', 'd'], improve: [], phrases: [{ en: 'Nice!' }], words: ['Agree!', 'week-end', '123'] });
  assert.equal(fb.score, 5);
  assert.equal(fb.strengths.length, 3);
  assert.deepEqual(fb.words, ['agree', 'week-end']);
});

test('تعليمات المحادثة: المستوى والعربي ووضع الصوت', () => {
  const topic = VOICE_TOPICS[0];
  const ar = talkSystem({ level: 'A1', topic, arabic: true, audio: true });
  assert.match(ar, /A1/);
  assert.match(ar, /reply_ar/);
  assert.match(ar, /transcript/i);
  const nano = talkSystem({ level: 'B2', topic, arabic: false });
  assert.doesNotMatch(nano, /reply_ar/);
});

test('القصة المولّدة: تُقبل الصالحة وتُرفض الناقصة', () => {
  const raw = {
    title: 'The Kite', title_ar: 'الطائرة الورقية',
    paragraphs: ['Salem had a red kite every Friday.', 'One windy day the string broke.'],
    glossary: [['Kite', 'n', 'طائرة ورقية'], ['windy', 'ADJ', 'فيه رياح'], ['bad word!', 'n', 'x'], ['string', 'noun', 'خيط']],
    questions: [{ q: 'Colour?', options: ['Red', 'Blue'], answer: 0 }, { q: 'Who?', options: ['A', 'B', 'C'], answer: 2 }, { q: 'Bad', options: ['A'], answer: 0 }],
  };
  const st = validateStory(JSON.stringify(raw), { level: 'A2', genre: 'daily', id: 'ai-x', words: ['kite'] });
  assert.equal(st.ai, true);
  assert.equal(st.free, true);
  assert.equal(st.text.length, 2);
  assert.equal(st.questions.length, 2);
  assert.deepEqual(st.glossary.map((g) => g[0]), ['kite', 'windy', 'string']);
  assert.equal(st.glossary[1][1], 'adj');
  assert.equal(st.glossary[2][1], 'n', 'نوع غير معروف ← اسم');
  assert.throws(() => validateStory('{"paragraphs":["only one paragraph here"]}', { level: 'A1', genre: 'daily', id: 'x' }));
  assert.throws(() => validateStory('nonsense', { level: 'A1', genre: 'daily', id: 'x' }));
  assert.match(storyPrompt({ level: 'B1', genre: 'mystery', words: ['clue'] }).user, /clue/);
  for (const g of GENRES) assert.ok(GENRE_EN[g.id], g.id);
});

// ———————— الصوت ————————

test('ترميز WAV: رأس صحيح وطول صحيح', () => {
  const samples = new Float32Array(1600).map((_, i) => Math.sin(i / 5));
  const wav = encodeWav(samples, 16000);
  assert.equal(wav.byteLength, 44 + 1600 * 2);
  const v = new DataView(wav.buffer || wav);
  const tag = (o) => String.fromCharCode(...[0, 1, 2, 3].map((i) => v.getUint8(o + i)));
  assert.equal(tag(0), 'RIFF');
  assert.equal(tag(8), 'WAVE');
  assert.equal(v.getUint32(24, true), 16000);
  assert.equal(v.getUint16(22, true), 1, 'قناة واحدة');
  assert.equal(bytesToBase64(new Uint8Array([77, 97, 110])), 'TWFu');
  assert.equal(rms(new Float32Array(10)), 0);
});

// ———————— النقاط بحد يومي ————————

test('النقاط بحد يومي: تتوقف عند الحد وترجع في يوم جديد', () => {
  const s = createInitialState();
  const cap = ECONOMY.dailyCaps.listen;
  let total = 0;
  for (let i = 0; i < 50; i++) total += addCapped(s, 'listen', ECONOMY.earn.listen5, 'استماع', '2026-12-18');
  assert.equal(total, cap);
  assert.equal(addCapped(s, 'listen', 5, 'استماع', '2026-12-18'), 0);
  assert.equal(addCapped(s, 'voice', 2, 'تحدث', '2026-12-18'), 2, 'كل نوع له حد مستقل');
  assert.equal(addCapped(s, 'listen', 2, 'استماع', '2026-12-19'), 2, 'يوم جديد');
});

test('ترقية حفظ قديم: الحقول الجديدة تُضاف', () => {
  const old = createInitialState();
  delete old.listening; delete old.voice; delete old.aiStories; delete old.profile.voice; delete old.economy.caps;
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.ok(s.listening && s.listening.days && Array.isArray(s.listening.recent));
  assert.ok(s.voice && Array.isArray(s.voice.sessions));
  assert.ok(Array.isArray(s.aiStories));
  assert.equal(s.profile.voice.autoSpeak, true);
  assert.ok(s.economy.caps);
});

// ———————— البيانات ————————

test('القصص: 60 قصة، معرفات فريدة، تصنيف لكل قصة، وأربع مجانية لكل مستوى', () => {
  assert.equal(STORIES.length, 60);
  assert.equal(new Set(STORIES.map((s) => s.id)).size, STORIES.length);
  const genres = new Set(GENRES.map((g) => g.id));
  for (const st of STORIES) {
    assert.ok(genres.has(st.genre), `${st.id}: ${st.genre}`);
    assert.ok(st.title && st.titleAr && st.text.length >= 3, st.id);
    assert.ok(st.questions.length >= 3, st.id);
    for (const [w, pos, ar] of st.glossary) assert.ok(w && pos && ar, `${st.id}: ${w}`);
  }
  for (const lv of LEVEL_IDS) {
    const mine = STORIES.filter((s) => s.level === lv);
    assert.equal(mine.length, 12, lv);
    assert.equal(mine.filter((s) => s.free).length, 4, lv);
  }
});

test('المعلومات: معرفات فريدة، القديمة باقية، وتصنيف صالح', () => {
  assert.ok(TIPS.length >= 60, `${TIPS.length}`);
  assert.equal(new Set(TIPS.map((t) => t.id)).size, TIPS.length);
  for (let i = 1; i <= 18; i++) assert.ok(TIPS.some((t) => t.id === `t${i}`), `t${i} انحذفت`);
  const cats = new Set(TIP_CATS.map((c) => c.id));
  for (const t of TIPS) {
    assert.ok(cats.has(t.cat), t.id);
    assert.ok(t.title && t.text.length > 20, t.id);
    for (const [e, a] of t.ex || []) assert.ok(e && /[؀-ۿ]/.test(a), `${t.id}: ${e}`);
  }
  for (const c of TIP_CATS) assert.ok(TIPS.some((t) => t.cat === c.id), c.id);
});

test('معلومة اليوم: ثابتة طوال اليوم، ومن المقفلة فقط', () => {
  const a = tipOfDay([], '2026-12-18');
  assert.equal(tipOfDay([], '2026-12-18').id, a.id);
  const allButOne = TIPS.slice(1).map((t) => t.id);
  assert.equal(tipOfDay(allButOne, '2026-12-18').id, TIPS[0].id);
  assert.equal(tipOfDay(TIPS.map((t) => t.id), '2026-12-18'), null);
});

test('الكتب: أربعة لكل مستوى، فصول مرتبة، وكل فصل كامل بأسئلته وكلماته', () => {
  for (const lv of LEVEL_IDS) assert.equal(BOOKS.filter((b) => b.level === lv).length, 4, lv);
  const genres = new Set(GENRES.map((g) => g.id));
  const ids = [...STORIES, ...CHAPTERS].map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length, 'معرّف مكرر');
  for (const b of BOOKS) {
    assert.equal(bookById(b.id), b);
    assert.ok(genres.has(b.genre) && b.title && /[؀-ۿ]/.test(b.titleAr) && b.descAr && b.origin, b.id);
    assert.ok(b.chapters.length >= 5, b.id);
    b.chapters.forEach((c, i) => {
      assert.equal(c.n, i + 1, c.id);
      assert.equal(c.book, b.id, c.id);
      assert.equal(storyById(c.id), c);
      assert.ok(c.title && c.titleAr && c.text.length >= 3 && c.questions.length >= 3 && c.minutes > 0, c.id);
      for (const q of c.questions) assert.ok(q.options.length >= 3 && q.answer >= 0 && q.answer < q.options.length, `${c.id}: ${q.q}`);
      for (const [w, pos, ar] of c.glossary) assert.ok(w && pos && /[؀-ۿ]/.test(ar), `${c.id}: ${w}`);
    });
  }
});

test('نصائح الاستماع: لكل مستوى', () => {
  for (const lv of LEVEL_IDS) assert.ok(LISTEN_TIPS[lv]?.length, lv);
});

test('مواضيع التحدث: 3 لكل مستوى، وجمل بداية مترجمة', () => {
  assert.equal(new Set(VOICE_TOPICS.map((t) => t.id)).size, VOICE_TOPICS.length);
  for (const lv of LEVEL_IDS) assert.equal(VOICE_TOPICS.filter((t) => t.level === lv).length, 3, lv);
  for (const t of VOICE_TOPICS) {
    assert.ok(t.title && t.titleAr && t.goalAr && t.scenario && t.role, t.id);
    assert.ok(t.starters.length >= 2 && t.starters.every(([e, a]) => e && /[؀-ۿ]/.test(a)), t.id);
    assert.equal(topicById(t.id), t);
  }
  const f = freeTopic('football', 'B1');
  assert.equal(f.id, 'free');
  assert.match(f.scenario, /football/);
});

test('كلمات القصص الجديدة موجودة في المعجم غالباً', () => {
  // المعجم يغطي أغلب كلمات القصص (الباقي أسماء أو كلمات نادرة مشروحة في المعجم الصغير للقصة)
  let known = 0; let total = 0;
  for (const st of STORIES.slice(10)) for (const [w] of st.glossary) { total++; if (lexicon.lookup(w)) known++; }
  assert.ok(known / total > 0.4, `${known}/${total}`);
});

// ———————— المكالمة المباشرة ————————

test('المكالمة: إعداد كامل ثم أبسط، والاستكمال بنفس الجلسة', () => {
  const base = { model: LIVE_MODELS[0], system: 'x', voice: 'm', level: 'A1' };
  const full = liveSetup(base).setup;
  assert.equal(full.model, 'models/gemini-live-1');
  assert.deepEqual(full.generationConfig.responseModalities, ['AUDIO']);
  assert.ok(full.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName);
  assert.ok(full.inputAudioTranscription && full.outputAudioTranscription && full.contextWindowCompression);
  assert.equal(liveSetup({ ...base, plain: 1 }).setup.generationConfig.speechConfig, undefined);
  const lean = liveSetup({ ...base, plain: 2 }).setup;
  assert.ok(lean.inputAudioTranscription && !lean.realtimeInputConfig && !lean.sessionResumption);
  assert.deepEqual(liveSetup({ ...base, handle: 'h1' }).setup.sessionResumption, { handle: 'h1' });
  const wait = (level) => liveSetup({ ...base, level }).setup.realtimeInputConfig.automaticActivityDetection.silenceDurationMs;
  assert.ok(wait('A1') > wait('C1'), 'المبتدئ يحتاج وقتاً أطول ليفكّر');
});

test('المكالمة: التعليمات فيها المستوى والدور، والمبتدئ يسمع كلاماً أبطأ', () => {
  const topic = topicById('weekend');
  const s = liveSystem({ level: 'A2', topic, name: 'Sara' });
  assert.ok(s.includes('Sara') && s.includes('A2') && s.includes(topic.role) && /slowly/.test(s));
  assert.ok(!/slowly/.test(liveSystem({ level: 'C1', topic })));
  assert.equal(freeTopic('', 'B1').title, 'Free talk');
});

test('المكالمة: كل رفض له تصرّف واضح', () => {
  assert.equal(liveError(1007, 'API key not valid. Please pass a valid API key.'), 'key');
  assert.equal(liveError(1007, 'Invalid JSON payload received.'), 'setup');
  assert.equal(liveError(1008, 'models/x is not found for API version v1beta'), 'model');
  assert.equal(liveError(1008, 'Session closed due to client inactivity.'), 'idle');
  assert.equal(liveError(1011, 'You exceeded your current quota'), 'quota');
  assert.equal(liveError(1011, 'Internal error'), 'server');
  assert.equal(liveError(1006), 'network');
  for (const k of ['network', 'key', 'region', 'quota', 'model', 'setup', 'server', 'idle', 'dropped']) assert.match(liveMessage(k), /[؀-ۿ]/);
  assert.deepEqual(nextTry('setup', { m: 0, plain: 0 }), { m: 0, plain: 1 });
  assert.deepEqual(nextTry('setup', { m: 0, plain: 2 }), { m: 1, plain: 0 });
  assert.deepEqual(nextTry('quota', { m: 0, plain: 0 }), { m: 1, plain: 0 });
  assert.equal(nextTry('quota', { m: LIVE_MODELS.length - 1, plain: 0 }), null);
  assert.equal(nextTry('key', { m: 0, plain: 0 }), null);
  assert.equal(nextTry('network', { m: 0, plain: 0 }), null);
});

test('المكالمة: تحويل الصوت ذهاباً وإياباً وتخفيض المعدل على دفعات', () => {
  const x = Float32Array.from([0, 0.5, -0.5, 1, -1, 2]);
  const back = pcmToFloat(base64ToBytes(bytesToBase64(floatToPcm(x))));
  [0, 0.5, -0.5, 1, -1, 1].forEach((v, i) => assert.ok(Math.abs(back[i] - v) < 1e-3, String(i)));
  for (const from of [48000, 44100]) {
    const down = createDownsampler(from);
    const got = [];
    for (let c = 0; c < 50; c++) got.push(...down(Float32Array.from({ length: 1000 }, (_, i) => Math.sin(((c * 1000 + i) / from) * 2 * Math.PI * 440))));
    assert.ok(Math.abs(got.length - 50000 * 16000 / from) <= 2, `${from}: ${got.length}`);
    let worst = 0;
    got.forEach((v, i) => { worst = Math.max(worst, Math.abs(v - Math.sin(((i + 0.5) / 16000 - 0.5 / from) * 2 * Math.PI * 440))); });
    assert.ok(worst < 0.12, `${from}: ${worst}`);
  }
});

test('المكالمة: ترتيب الكلام المكتوب', () => {
  const c = createCaptions();
  c.model('Hi there!', 0); c.model(' How are you?', 200); c.close();
  c.user(' I am', 5000); c.user(' fine', 5300);
  c.model('Great.', 6000);
  c.user(' thanks', 6400);            // بقية كلامك وصلت متأخرة: تبقى قبل رده
  assert.deepEqual(c.turns().map((t) => t.text), ['Hi there! How are you?', 'I am fine thanks', 'Great.']);
  c.model(' And', 9000);
  c.user(' Wait', 9500);              // مقاطعة حقيقية: دور جديد بعده
  const cut = c.close(true);
  assert.ok(cut.cut && cut.text === 'Great. And');
  c.model('Sure.', 10000);
  assert.deepEqual(c.turns().map((t) => t.role), ['model', 'user', 'model', 'user', 'model']);
  const late = createCaptions();
  late.model('Hello', 0); late.close(); late.model('Nice', 5000); late.user('Yes', 5500); // الكتابة وصلت كلها بعد الرد
  assert.deepEqual(late.turns().map((t) => t.text), ['Hello', 'Yes', 'Nice']);
  assert.equal(wordCount('I went، نعم home!'), 3);
  assert.equal(clockText(75.4), '1:15');
});

test('المكالمة: التقييم يكتب التصحيحات، والترجمة تُقرأ', () => {
  const turns = [{ role: 'user', text: 'I goed' }];
  assert.match(feedbackPrompt({ level: 'A2', turns, fixes: true }).user, /"fixes"/);
  assert.doesNotMatch(feedbackPrompt({ level: 'A2', turns }).user, /"fixes"/);
  const fb = normalizeFeedback({ score: 4, fixes: [{ said: 'I goed', better: 'I went', note: 'الماضي' }, { said: 'ok', better: 'ok' }, { said: 'x' }] });
  assert.deepEqual(fb.fixes, [{ said: 'I goed', better: 'I went', note: 'الماضي' }]);
  assert.deepEqual(normalizeFeedback({ score: 3 }).fixes, []);
  assert.equal(normalizeTranslation('```json\n{"ar":"أهلاً"}\n```'), 'أهلاً');
});
