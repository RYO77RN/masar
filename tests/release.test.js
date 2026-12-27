// اختبارات ما قبل الإطلاق: تنبيه النسخة الجديدة، وتنبيه الشاشة الرئيسية على الآيفون، وتفاصيل البلاغ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { APP } from '../src/config.js';
import { createInitialState, migrate } from '../src/core/schema.js';
import { newerThan, readRelease, pendingUpdate } from '../src/services/updates.js';
import { isApplePhone, isSafari } from '../src/services/pwa.js';
import { reportDetails } from '../src/ui/report.js';

const release = (o = {}) => ({ tag_name: 'v99.0.0', html_url: `https://github.com/${APP.repo}/releases/tag/v99.0.0`, draft: false, prerelease: false, ...o });

test('مقارنة أرقام النسخ: بالأرقام لا بالحروف، وأي صيغة غريبة ما تعتبر أحدث', () => {
  for (const [a, b] of [['1.9.3', '1.9.2'], ['1.10.0', '1.9.9'], ['v2.0.0', '1.99.99']]) {
    assert.ok(newerThan(a, b), `${a} > ${b}`);
    assert.ok(!newerThan(b, a), `${b} < ${a}`);
  }
  assert.ok(!newerThan('1.9.3', '1.9.3'));
  for (const bad of [null, undefined, '', 'latest', '2.0', '2.0.0-beta', '<b>9.9.9</b>']) assert.ok(!newerThan(bad, '1.0.0'), String(bad));
});

test('رد GitHub: إصدار منشور من مستودع مسار فقط، والرابط ما يطلع عنه', () => {
  assert.deepEqual(readRelease(release()), { version: '99.0.0', url: release().html_url });
  for (const bad of [null, {}, release({ draft: true }), release({ prerelease: true }), release({ tag_name: 'nightly' }),
    release({ html_url: 'https://github.com/other/masar/releases/tag/v99.0.0' }), release({ html_url: 'javascript:alert(1)' }), release({ html_url: null })]) {
    assert.equal(readRelease(bad), null, JSON.stringify(bad));
  }
});

test('تنبيه النسخة: يظهر للأحدث، ويختفي إذا أخفاه المستخدم أو طفاه أو حدّث', () => {
  const s = migrate({ ...createInitialState(), meta: { alerts: {} } }); // بيانات نسخة سابقة بدون الحقول الجديدة
  assert.equal(pendingUpdate(s), null);
  Object.assign(s.meta.update, readRelease(release()));
  assert.equal(pendingUpdate(s).version, '99.0.0');
  s.meta.update.hidden = '99.0.0';
  assert.equal(pendingUpdate(s), null, 'أخفاه');
  s.meta.update.hidden = '98.0.0';
  assert.ok(pendingUpdate(s), 'إخفاء نسخة ما يخفي اللي بعدها');
  s.profile.updates = false;
  assert.equal(pendingUpdate(s), null, 'طفاه من الإعدادات');
  s.profile.updates = true;
  s.meta.update.version = APP.version;
  assert.equal(pendingUpdate(s), null, 'حدّث');
});

test('معرفة الآيفون والآيباد وسفاري', () => {
  const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';
  const nav = (userAgent, maxTouchPoints = 5) => ({ userAgent, maxTouchPoints });
  const safari = nav(`${ios} Version/18.5 Mobile/15E148 Safari/604.1`);
  assert.ok(isApplePhone(safari) && isSafari(safari));
  assert.ok(isApplePhone(nav(mac)), 'آيباد');
  assert.ok(!isApplePhone(nav(mac, 0)), 'ماك');
  for (const other of [`${ios} CriOS/140.0 Mobile/15E148 Safari/604.1`, `${ios} Mobile/15E148 Instagram 390.0`, `${ios} FxiOS/140.0 Mobile/15E148 Safari/605.1.15`]) {
    assert.ok(isApplePhone(nav(other)) && !isSafari(nav(other)), other);
  }
  for (const ua of ['Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36']) assert.ok(!isApplePhone(nav(ua)), ua);
});

test('تفاصيل البلاغ: النسخة والصفحة والمتصفح والخطأ، بدون بيانات المستخدم', () => {
  const t = reportDetails(new Error('boom'), { hash: '#/stories/x?name=saad', ua: 'UA/1', kind: 'الموقع' });
  assert.ok(t.includes(APP.version) && t.includes('#/stories/x') && t.includes('UA/1') && t.includes('boom'));
  assert.ok(!t.includes('saad'));
  assert.ok(reportDetails(null, { hash: '', ua: 'x', kind: 'الموقع' }).includes('#/'));
  assert.match(APP.report, /^https:\/\//);
});

test('رقم النسخة واحد في كل الملفات', () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.equal(JSON.parse(read('package.json')).version, APP.version);
  assert.equal(/^version = "(.+)"/m.exec(read('desktop/Cargo.toml'))[1], APP.version);
  for (const f of ['README.md', 'docs/README.en.md', 'docs/USAGE.md', 'docs/BUILD.md']) {
    for (const [, v] of read(f).matchAll(/Masar-(?:Setup|Portable)-(\d+\.\d+\.\d+)\.exe/g)) assert.equal(v, APP.version, f);
  }
});
