// شكل البيانات المحفوظة + الترحيل (migrations) بين الإصدارات.
// أي تغيير في شكل الحالة: ارفع SCHEMA_VERSION وأضف دالة ترحيل في MIGRATIONS — ولا تضيع بيانات المستخدم.

import { ECONOMY, SRS } from '../config.js';

export const SCHEMA_VERSION = 1;

export function createInitialState() {
  return {
    version: SCHEMA_VERSION,
    createdAt: Date.now(),
    profile: {
      onboarded: false,
      name: '',
      level: 'A1',
      dailyNew: SRS.dailyNewDefault,   // كلمات جديدة يومياً
      dailyGoal: SRS.dailyGoalDefault, // عدد الإجابات لتحقيق هدف اليوم (الستريك)
      retention: SRS.retention,        // نسبة التذكّر المستهدفة
      tts: { speed: 1, device: false }, // السرعة نسبةً للتسجيل، وصوت الجهاز احتياط يفعّله المستخدم
      notifications: false,
      autoplay: true,
      // المحادثة الصوتية: طريقة السماع (auto | browser | gemini | text) ونطق الردود والوضع بدون لمس
      voice: { input: 'auto', autoSpeak: true, handsFree: false, hideText: false },
      // شكل الواجهة، ووضعه (auto | light | dark)، ومقدمة التشغيل، وصوت النقر (sound: auto = يتبع الشكل)
      updates: true,                   // تطبيق ويندوز: نبّهني إذا نزلت نسخة جديدة
      look: { skin: 'road', mode: 'auto', intro: true, tap: { on: true, volume: 0.5, sound: 'auto' } },
    },
    // بطاقات المفردات: المفتاح = معرف الكلمة "word|pos"
    cards: {},
    // المسار: الوحدات المكتملة { [unitId]: { at, score, skip? } }، وأعلى مستوى انفتح، واختبارات المستويات
    path: { reached: null, done: {}, levels: {}, tries: {} },
    // أشهر 3000 كلمة: الخطوات التي نجحت في اختبارها { [stepId]: { at, score } }
    top: { done: {} },
    // معايرة شخصية خفيفة للجدولة
    engine: { intervalMod: 1, observed: null, predicted: null, samples: 0, at: null },
    stats: {
      skills: {}, pos: {}, levels: {}, topics: {},
      confusions: {},
      daily: {},
      sessions: [],
    },
    economy: {
      points: ECONOMY.welcomeBonus,
      earned: ECONOMY.welcomeBonus,
      spent: 0,
      streak: 0,
      best: 0,
      lastGoalDay: null,
      freezes: 0,
      milestones: [],
      ledger: [{ at: Date.now(), amount: ECONOMY.welcomeBonus, reason: 'هدية الترحيب' }],
      unlocked: { stories: [], games: ['match'], skins: [] },
      tips: [],
      games: { day: null, plays: {}, best: {} },
      caps: { day: null, aiStory: 0, voice: 0, listen: 0 }, // مكافآت اليوم ذات الحد اليومي
      tipDay: null,       // آخر يوم فُتحت فيه «معلومة اليوم» المجانية
    },
    reports: [],
    stories: {},          // { [storyId]: { opened, completed, score, at } }
    grammar: {},          // { [lessonId]: { done, best, last, box, day, due, n } } دروس القواعد
    mistakes: [],         // دفتر أخطائك (engine/mistakes.js)
    pastes: [],           // نصوص ألصقتها: [{ id, title, text, at, gloss }] (آخر 20)
    dialogues: {},        // { [dialogueId]: { done, best, at } } المحادثات الموجّهة
    aiStories: [],        // قصص كتبها Gemini لك (آخر 30)
    voice: { sessions: [], turns: 0 },                    // المحادثات الصوتية: [{ at, topic, turns, score }]
    listening: { total: 0, days: {}, recent: [], pos: {}, heard: {} },        // البودكاست: ثوانٍ الاستماع يومياً وآخر الحلقات
    gameLines: {},        // جمل ألعاب: { [عالم أو mix]: { best, done, perfect, at } }
    custom: { words: [] },// كلمات مستوردة أو مضافة من القصص
    meta: {
      lastWeeklyReport: null, alerts: {}, lastOpen: null, lastStudyDay: null, reportedLevels: [],
      homeHintUntil: 0,                                          // «ضيف مسار للشاشة الرئيسية» مخفي لين هذا الوقت
      update: { at: 0, version: null, url: null, hidden: null }, // آخر فحص لنسخة جديدة، والنسخة اللي أخفى تنبيهها
    },
  };
}

const MIGRATIONS = {
  // مثال للمستقبل:
  // 2: (s) => { s.profile.theme = 'auto'; return s; },
};

/** دمج عميق: يضيف الحقول الجديدة الافتراضية دون المساس ببيانات المستخدم */
function fillDefaults(target, defaults) {
  for (const [k, v] of Object.entries(defaults)) {
    if (!(k in target)) target[k] = structuredClone(v);
    else if (v && typeof v === 'object' && !Array.isArray(v) && target[k] && typeof target[k] === 'object') {
      fillDefaults(target[k], v);
    }
  }
  return target;
}

export function migrate(saved) {
  let s = saved;
  for (let v = (s.version || 0) + 1; v <= SCHEMA_VERSION; v++) {
    if (MIGRATIONS[v]) s = MIGRATIONS[v](s);
  }
  s.version = SCHEMA_VERSION;
  return fillDefaults(s, createInitialState());
}
