// اختبارات تحويل النص إلى نطق (services/g2p.js) للصوت الطبيعي
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeG2P, parseDict, splitText, spellNumbers } from '../src/services/g2p.js';
import { spoken, voiceKey } from '../src/services/voiceKey.js';

const g2p = makeG2P(parseDict(readFileSync(new URL('../assets/voice/engine/dict.txt', import.meta.url), 'utf8')));

test('الأرقام تُكتب كلمات', () => {
  assert.match(spellNumbers('I have 21 books.'), /twenty[- ]one/);
  assert.match(spellNumbers('It was 1984.'), /nineteen eighty[- ]four/);
});

test('نطق كلمات معروفة، والمجهولة ما ترجع فارغة', () => {
  const p = g2p('The children walked home.');
  assert.match(p, /ʧˈɪldɹᵊn/);
  assert.match(p, /wˈɔkt/);
  assert.ok(g2p('Blorfington zibbled.').replace(/[^a-zˈˌæɑɔəɛɜɪʊʌðŋʃʒθʤʧɹɡ]/gi, '').length > 8);
});

test('النص الطويل ينقسم عند الجمل بدون ما يضيع شيء', () => {
  const t = Array.from({ length: 30 }, (_, i) => `This is sentence number ${i + 1}, and it is quite easy to read.`).join(' ');
  const parts = splitText(t);
  assert.ok(parts.length > 3);
  assert.equal(parts.join(' ').replace(/\s+/g, ' '), t);
});

test('مفتاح التسجيل: ثابت، ويفرّق بين النصوص', () => {
  assert.equal(voiceKey('Hello.'), voiceKey('  Hello. '));
  assert.notEqual(voiceKey('Hello.'), voiceKey('Hello'));
  assert.equal(typeof spoken('A “quote”'), 'string');
});
