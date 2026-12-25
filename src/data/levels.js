// مستويات الإطار الأوروبي المرجعي (CEFR) — من A1 إلى C1
export const LEVELS = [
  {
    id: 'A1', name: 'مبتدئ', en: 'Beginner', storyCost: 30,
    desc: 'تفهم وتستخدم كلمات وعبارات يومية بسيطة: التحية، العائلة، الأرقام، الأكل.',
    sample: ['family', 'water', 'happy', 'eat'],
  },
  {
    id: 'A2', name: 'أساسي', en: 'Elementary', storyCost: 40,
    desc: 'تتعامل مع مواقف مألوفة: التسوق، السفر، العمل، وصف تجاربك ببساطة.',
    sample: ['borrow', 'journey', 'comfortable', 'invite'],
  },
  {
    id: 'B1', name: 'متوسط', en: 'Intermediate', storyCost: 50,
    desc: 'تفهم الأفكار الرئيسية في مواضيع مألوفة، وتحكي أحداثاً وتعبّر عن رأيك.',
    sample: ['confident', 'persuade', 'afford', 'ambition'],
  },
  {
    id: 'B2', name: 'فوق المتوسط', en: 'Upper-Intermediate', storyCost: 60,
    desc: 'تفهم نصوصاً معقدة وتناقش بطلاقة جيدة في مواضيع متنوعة.',
    sample: ['anticipate', 'reluctant', 'significant', 'overcome'],
  },
  {
    id: 'C1', name: 'متقدم', en: 'Advanced', storyCost: 80,
    desc: 'تفهم نصوصاً طويلة ومعاني ضمنية، وتعبّر بمرونة ودقة في الدراسة والعمل.',
    sample: ['ambiguous', 'mitigate', 'plausible', 'scrutiny'],
  },
];

export const LEVEL_IDS = LEVELS.map((l) => l.id);
export const levelInfo = (id) => LEVELS.find((l) => l.id === id) || LEVELS[0];
export const levelIndex = (id) => LEVEL_IDS.indexOf(id);
export const nextLevel = (id) => LEVEL_IDS[levelIndex(id) + 1] || null;
