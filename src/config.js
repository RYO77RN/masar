// إعدادات المنصة المركزية — عدّل هنا لتغيير الاقتصاد والجدولة دون لمس المنطق.

export const APP = {
  name: 'مسار',
  nameEn: 'EnglishPath',
  version: '1.9.3',
  credit: { text: 'تم توجيه التطبيق بواسطة', name: 'ريـــــــــان', handle: '5nee3a' },
  channel: { text: 'ادعموا القناة من هنا', url: 'https://www.youtube.com/@5nee3a' },
  // «بلّغ عن مشكلة»: صفحة القناة، وفيها زر «تواصل معي»
  report: 'https://5nee3a.vercel.app',
  // تنبيه النسخة الجديدة في ويندوز (services/updates.js): آخر إصدار منشور في هذا المستودع
  repo: 'RYO77RN/masar',
  contact: '', // بريد أو رابط يظهر في «الخصوصية والحقوق» — عبّه قبل النشر
};

/** true داخل تطبيق ويندوز (يضبطها desktop/preload.cjs) */
export const DESKTOP = Boolean(globalThis.masarDesktop);

export const SRS = {
  retention: 0.9,          // نسبة التذكّر المستهدفة عند موعد المراجعة (FSRS)
  maxInterval: 365,        // أقصى فاصل بالأيام
  dailyNewDefault: 10,     // كلمات جديدة يومياً (قابل للتعديل من الإعدادات)
  dailyGoalDefault: 20,    // إجابات يومية لتحقيق الستريك
  sessionMax: 40,          // أقصى عدد بطاقات في الجلسة
  focusSize: 12,           // أسئلة تمرين المهارة الواحدة (من نصيحة المدرّب)
  relearnGap: 3,           // الكلمة الخاطئة ترجع بعد 3 أسئلة في نفس الجلسة
  maxRetriesPerItem: 2,
  leechLapses: 4,          // كلمة "عنيدة" إذا نسيها المستخدم 4 مرات
  masteredStability: 21,   // ثبات ≥ 21 يوم = متقنة
  learningStability: 7,
};

// المسار: وحدات مرتّبة داخل كل مستوى (data/units.js). تخلّص كلمات الوحدة وتنجح في اختبارها فتفتح التالية
export const PATH = {
  part: 10,           // كل 10 وحدات = جزء
  lesson: 5,          // كلمات جديدة في كل درس من صفحة الوحدة
  test: 12,           // أسئلة اختبار الوحدة
  levelTest: 30,      // أسئلة اختبار المستوى
  pass: 0.8,          // نسبة النجاح في الاختبارين
  // اختبار تحديد المستوى: [أسئلة المستوى، المطلوب صح] من A1 إلى B2. الأسئلة خيارات والتخمين يرفع النتيجة،
  // فالمستويات العالية أشد: 6 من 8 في كل مستوى كانت تعطي متعلّم B1 مستوى C1 في ربع المرات
  place: [[8, 6], [8, 6], [12, 11], [12, 11]],
};

// جمل ألعاب (data/gameLines.js)
export const LINES = {
  order: 2,           // كم سؤال «رتّب اللي سمعته» في كل اختبار
  pass: 0.7,
  mix: 10,            // أسئلة الاختبار المخلوط
  mixAfter: 2,        // ينفتح بعد النجاح في عالمين
};

export const ECONOMY = {
  welcomeBonus: 20,
  earn: {
    correct: 1,             // إجابة صحيحة
    correctProduction: 2,   // إجابة صحيحة بالكتابة
    combo: 5,               // كل 5 إجابات صحيحة متتالية
    sessionComplete: 10,    // إكمال جلسة (10 أسئلة فأكثر)
    perfectSession: 10,     // جلسة بدون أخطاء
    grammarLesson: 10,      // أول إكمال لدرس قواعد (75% فأكثر)
    grammarPerfect: 5,      // أول مرة تجاوب كل أسئلة الدرس صح
    storyComplete: 20,      // إنهاء قصة واختبارها
    dialogueComplete: 15,   // أول إنهاء لمحادثة (يشمل نجمة)، والباقي من النجوم
    dialogueStar: 5,        // لكل نجمة جديدة في المحادثة
    unitPass: 25,           // أول نجاح في اختبار وحدة
    unitPerfect: 10,        // نجاح بدون أي خطأ
    levelPass: 150,         // النجاح في اختبار مستوى
    sentenceGame: 1,        // لكل جملة صحيحة في لعبة رتّب الجملة
    aiStory: 10,            // إنهاء قصة كتبها Gemini واختبارها
    voiceTurn: 2,           // لكل رد منك في المحادثة الصوتية (3 كلمات فأكثر)
    voiceFeedback: 5,       // طلب تقييم في نهاية محادثة صوتية (4 ردود فأكثر)
    gameLines: 10,          // أول نجاح في اختبار عالم من «جمل ألعاب»
    gameLinesPerfect: 5,    // أول علامة كاملة فيه
    listen5: 2,             // كل 5 دقائق استماع فعلية في قسم البودكاست
    streakBase: 5,          // مكافأة الستريك اليومية = 5 + طول الستريك (بحد أقصى)
    streakCap: 25,
  },
  milestones: { 3: 20, 7: 50, 14: 100, 30: 250, 60: 500, 100: 1000 },
  spend: {
    hint: 3,                // تلميح داخل السؤال
    tip: 5,                 // معلومة/فائدة
    streakFreeze: 60,       // تجميد الستريك ليوم
    extraGame: 5,           // لعبة إضافية بعد اللعبة المجانية اليومية
    unlockScramble: 40,
    unlockSentence: 30,
    unlockGuess: 40,
    unlockListen: 40,
    unlockSearch: 50,
    // أشكال الواجهة (data/skins.js). «لوحة الطريق» مجانية
    skins: { notebook: 60, board: 100, desert: 150, toon: 200, pixel: 250 },
  },
  // حدود يومية للمكافآت المفتوحة (عشان النقاط تبقى لها قيمة)
  dailyCaps: { aiStory: 30, voice: 40, listen: 24 },
  maxFreezes: 2,
  rewardedGamesPerDay: 2,
};

/** نسخة التراجع بعد التصفير أو استبدال التقدّم تبقى على الجهاز هذي المدة ثم تُحذف */
export const UNDO_DAYS = 7;

// أنواع الأسئلة = المهارات التي نقيسها لكل مستخدم
export const QUESTION_TYPES = {
  en2ar: { label: 'فهم المعنى', short: 'المعنى', desc: 'ترى الكلمة الإنجليزية وتختار معناها' },
  ar2en: { label: 'استدعاء الكلمة', short: 'الاستدعاء', desc: 'ترى المعنى وتختار الكلمة الإنجليزية' },
  listen: { label: 'الاستماع', short: 'الاستماع', desc: 'تسمع الكلمة وتختار معناها' },
  cloze: { label: 'الاستخدام في جملة', short: 'السياق', desc: 'تكمل جملة بالكلمة المناسبة' },
  spell: { label: 'الكتابة والإملاء', short: 'الإملاء', desc: 'تكتب الكلمة بنفسك' },
};
