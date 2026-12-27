// الإعدادات: الملف الشخصي، المستوى والأهداف، الجدولة، النطق، البيانات (نسخ احتياطي/استيراد قوائم كلمات).
import { h } from '../core/dom.js';
import { getState, update } from '../core/store.js';
import { pct } from '../core/util.js';
import { LEVELS, LEVEL_IDS } from '../data/levels.js';
import { lexicon, makeId, POS_LABELS } from '../data/lexicon.js';
import { speech } from '../services/speech.js';
import { icon } from '../ui/icons.js';
import { pageHeader, toast, chip } from '../ui/components.js';
import { pwa } from '../services/pwa.js';
import { DESKTOP } from '../config.js';
import { naturalCard, offlineVoiceBox, deviceVoiceToggle } from '../ui/voiceNotice.js';
import { natural } from '../services/natural.js';
import { aiSetupCard } from '../ui/aiSetup.js';
import { homeScreenNotice } from '../ui/homeScreen.js';
import { openReport } from '../ui/report.js';
import { downloadText, pickFile, transferCard } from '../ui/progressFile.js';
import { startReset } from '../ui/resetFlow.js';
import { TAP_SOUNDS } from '../data/skins.js';
import { tap } from '../services/tap.js';
import { currentSkin } from '../services/look.js';
import { isLevelOpen, setLevel } from '../engine/path.js';

/** CSV بسيط يدعم علامات التنصيص */
export function parseCSV(text) {
  text = String(text).replace(/^﻿/, ''); // Excel يضيف BOM في بداية ملفات CSV UTF-8
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',' || c === '\t') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}

async function importWordList() {
  const file = await pickFile('.csv,.tsv,.txt');
  if (!file) return;
  const rows = parseCSV(await file.text());
  if (!rows.length) { toast('الملف فارغ', 'warn'); return; }
  const header = rows[0].map((x) => x.toLowerCase());
  const hasHeader = header.includes('word');
  const col = (name, def) => (hasHeader ? header.indexOf(name) : def);
  const idx = { word: col('word', 0), pos: col('pos', 1), level: col('level', 2), ar: col('ar', 3), example: col('example', 4), topic: col('topic', 5) };
  let added = 0;
  let skipped = 0;
  update((s) => {
    for (const r of rows.slice(hasHeader ? 1 : 0)) {
      const w = r[idx.word];
      const pos = (r[idx.pos] || 'n').toLowerCase();
      const level = (r[idx.level] || '').toUpperCase();
      const ar = r[idx.ar];
      if (!w || !ar || !LEVEL_IDS.includes(level) || lexicon.has(makeId(w, pos))) { skipped++; continue; }
      const cw = { w, pos, ar, ex: r[idx.example] || '', level, topic: r[idx.topic] || 'basics', source: 'import' };
      s.custom.words.push(cw);
      lexicon.add(level, [cw.w, cw.pos, cw.ar, cw.ex, cw.topic], 'import');
      added++;
    }
  });
  toast(`أُضيفت ${added} كلمة${skipped ? ` · تخطّي ${skipped} (مكررة أو ناقصة)` : ''}`, added ? 'good' : 'warn', 5000);
}

export default {
  id: 'settings',
  path: '/settings',
  title: 'الإعدادات',
  nav: { label: 'الإعدادات', icon: 'sliders', order: 12, href: '/settings' },
  render(ctx) {
    const s = getState();
    const p = s.profile;
    const set = (fn, msg) => { update((x) => fn(x.profile)); if (msg) toast(msg, 'good', 1600); };

    const range = (label, value, { min, max, step, fmt = (v) => v, onChange, help }) => {
      const out = h('output', null, fmt(value));
      return h('label', { class: 'field' },
        h('span', { class: 'field-head' }, h('span', null, label), out),
        h('input', { type: 'range', min, max, step, value, onInput: (e) => { out.textContent = fmt(Number(e.target.value)); }, onChange: (e) => onChange(Number(e.target.value)) }),
        help ? h('small', { class: 'muted' }, help) : null);
    };

    const eng = s.engine;
    ctx.onCleanup(pwa.onChange(() => ctx.refresh()));

    return h('div', { class: 'page settings' },
      pageHeader('الإعدادات', DESKTOP ? 'محفوظة على جهازك' : 'محفوظة على جهازك في هذا المتصفح'),

      h('section', { class: 'card' },
        h('h2', null, 'ملفك'),
        h('label', { class: 'field' }, h('span', null, 'الاسم'),
          h('input', { class: 'input', value: p.name, onChange: (e) => set((pp) => { pp.name = e.target.value.trim(); }, 'تم الحفظ') })),
        h('label', { class: 'field' }, h('span', null, 'مستواك الحالي (وحداتك تأتي منه)'),
          h('select', { class: 'input', onChange: (e) => { update((st) => setLevel(st, e.target.value)); toast('تم تغيير المستوى', 'good', 1500); ctx.refresh(); } },
            LEVELS.map((l) => h('option', { value: l.id, selected: l.id === p.level, disabled: !isLevelOpen(s, l.id) }, `${l.id}  ${l.name} (${l.en})${isLevelOpen(s, l.id) ? '' : '، مقفل'}`)))),
        h('a', { class: 'link', href: '#/test/placement' }, icon('target', 16), 'حدّد مستواك باختبار (نتيجته تقريبية)'),
        range('كلمات جديدة يومياً', p.dailyNew, { min: 3, max: 30, step: 1, onChange: (v) => set((pp) => { pp.dailyNew = v; }), help: 'تقل تلقائياً إذا تراكمت مراجعاتك' }),
        range('هدف اليوم (عدد الإجابات للستريك)', p.dailyGoal, { min: 10, max: 80, step: 5, onChange: (v) => set((pp) => { pp.dailyGoal = v; }) })),

      h('section', { class: 'card' },
        h('h2', null, 'الشكل وصوت النقر'),
        h('a', { class: 'pick', href: '#/looks' }, icon('palette', 18),
          h('span', { class: 'pick-body' }, h('strong', null, `الشكل: ${currentSkin().name}`), h('small', { class: 'muted' }, 'غيّره، أو افتح أشكالاً جديدة بنقاطك')), icon('arrowLeft', 16)),
        currentSkin().modes === 'both' ? h('label', { class: 'field' }, h('span', null, 'الوضع'),
          h('select', { class: 'input', onChange: (e) => set((pp) => { pp.look.mode = e.target.value; }) },
            [['auto', 'حسب الجهاز'], ['light', 'فاتح'], ['dark', 'داكن']].map(([v, t]) => h('option', { value: v, selected: v === p.look.mode }, t)))) : null,
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: p.look.intro, onChange: (e) => set((pp) => { pp.look.intro = e.target.checked; }) }), 'مقدمة قصيرة عند فتح التطبيق'),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: p.look.tap.on, onChange: (e) => { set((pp) => { pp.look.tap.on = e.target.checked; }); ctx.refresh(); if (e.target.checked) tap.play(); } }), 'صوت عند الضغط على الأزرار'),
        p.look.tap.on ? h('div', { class: 'tap-row' },
          h('label', { class: 'field' }, h('span', { class: 'field-head' }, 'الصوت'),
            h('select', { class: 'input', 'data-quiet': true, onChange: (e) => { set((pp) => { pp.look.tap.sound = e.target.value; }); tap.play(); } },
              TAP_SOUNDS.map((x) => h('option', { value: x.id, selected: x.id === p.look.tap.sound }, x.name)))),
          range('علو الصوت', p.look.tap.volume, { min: 0.1, max: 1, step: 0.1, fmt: pct, onChange: (v) => { set((pp) => { pp.look.tap.volume = v; }); tap.play(); } })) : null,
        h('small', { class: 'muted' }, 'يسكت لحاله أثناء المكالمة وتسجيل صوتك')),

      h('section', { class: 'card' },
        h('h2', null, 'المراجعة'),
        range('كم تبي تتذكّر؟', p.retention, {
          min: 0.8, max: 0.97, step: 0.01, fmt: pct,
          onChange: (v) => set((pp) => { pp.retention = v; }, 'تم الحفظ'),
          help: 'كل ما زادت النسبة زادت المراجعات. 90% تناسب أغلب الناس',
        }),
        h('dl', { class: 'kv' },
          h('dt', null, 'تعديل المواعيد حسب ذاكرتك'), h('dd', null, `×${(eng.intervalMod || 1).toFixed(2)}`),
          h('dt', null, 'تذكّرك الفعلي / المتوقع'), h('dd', null, eng.observed == null ? 'يظهر بعد 30 مراجعة' : `${pct(eng.observed)} / ${pct(eng.predicted)}`))),

      h('section', { class: 'card' },
        h('h2', null, 'النطق'),
        !speech.supported ? h('p', { class: 'muted' }, 'متصفحك لا يدعم النطق.') : [
          h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: p.autoplay, onChange: (e) => set((pp) => { pp.autoplay = e.target.checked; }) }), 'نطق الكلمة تلقائياً'),
          range('سرعة النطق', p.tts.speed, { min: 0.7, max: 1.3, step: 0.05, fmt: (v) => `×${v.toFixed(2)}`, onChange: (v) => set((pp) => { pp.tts.speed = v; }), help: '×1.00 هي السرعة العادية لمستواك' }),
          naturalCard(ctx),
          offlineVoiceBox(ctx),
          natural.usable ? null : deviceVoiceToggle(),
          h('button', { class: 'btn btn-ghost', onClick: () => speech.speak('Hello! Learning English is a journey, one word at a time.') }, icon('speaker', 16), 'تجربة الصوت'),
        ]),

      aiSetupCard(),

      h('section', { class: 'card' },
        h('h2', null, 'التطبيق'),
        h('div', { class: 'row gap-sm wrap' },
          { ready: chip('يشتغل بدون إنترنت', 'good'), pending: chip('يُجهَّز للعمل بدون اتصال…', 'soft'), failed: chip('العمل بدون اتصال غير متاح في هذا المتصفح', 'soft') }[pwa.offlineStatus],
          pwa.installed ? chip('مثبّت كتطبيق', 'good') : null),
        location.hostname === 'localhost' ? h('p', { class: 'muted small' }, 'إذا نقلت مجلد EnglishPath، شغّل «اختصار سطح المكتب.bat» في مجلد tools عشان يرجع الاختصار يشتغل.') : null,
        h('p', { class: 'muted small' }, `كل شي يشتغل بدون نت، إلا البودكاست المباشر وGemini${DESKTOP ? '' : '، والأصوات أول مرة تسمعها'}.`),
        pwa.canInstall ? h('button', { class: 'btn btn-primary', onClick: async () => { if (await pwa.install()) toast(/Android/.test(navigator.userAgent) ? 'تم التثبيت، تلقاه مع تطبيقاتك' : 'تم التثبيت، تلقاه في قائمة ابدأ', 'good'); } }, icon('download', 16), 'ثبّت مسار كتطبيق') : null,
        homeScreenNotice(),
        DESKTOP ? h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: p.updates, onChange: (e) => set((pp) => { pp.updates = e.target.checked; }) }), 'نبّهني إذا نزلت نسخة جديدة') : null,
        h('button', { class: 'btn btn-ghost', type: 'button', style: { justifySelf: 'start' }, onClick: () => openReport() }, icon('alert', 16), 'بلّغ عن مشكلة')),

      h('a', { class: 'card pick', href: '#/about', style: { border: '1px solid var(--line)', padding: '16px 24px' } },
        icon('shield', 18), h('span', { class: 'pick-body' }, h('strong', null, 'الخصوصية والحقوق'), h('small', { class: 'muted' }, 'وين تنحفظ بياناتك، ومن وين المحتوى')), icon('arrowLeft', 16)),

      transferCard(ctx),

      h('section', { class: 'card' },
        h('h2', null, 'أضف كلماتك من ملف CSV'),
        h('p', { class: 'muted small' }, 'الأعمدة: word, pos, level, ar, example, topic. المستوى من A1 إلى C1، وأنواع الكلمات: ',
          h('code', { dir: 'ltr' }, Object.keys(POS_LABELS).join(' '))),
        h('div', { class: 'row gap wrap' },
          h('button', { class: 'btn btn-ghost', onClick: importWordList }, icon('upload', 16), 'استيراد CSV'),
          h('button', { class: 'btn btn-ghost', onClick: () => downloadText('wordlist-template.csv', '﻿word,pos,level,ar,example,topic\nharbour,n,B1,ميناء,The boat is in the harbour.,travel\n', 'text/csv') }, icon('download', 16), 'تنزيل قالب')),
        h('p', { class: 'muted small' }, `المعجم الحالي: ${lexicon.size} كلمة (${s.custom.words.length} مضافة).`)),

      h('section', { class: 'card' },
        h('h2', null, 'التصفير'),
        h('p', { class: 'muted small', style: { margin: 0 } }, 'يمسح كل تقدّمك ونقاطك. تقدر تتراجع خلال أسبوع'),
        h('button', { class: 'btn btn-ghost bad-text', type: 'button', style: { justifySelf: 'start' }, onClick: startReset }, icon('trash', 16), 'تصفير مسار')));
  },
};
