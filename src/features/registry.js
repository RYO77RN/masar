// سجل الأقسام: كل قسم وحدة مستقلة { id, path, title, nav?, chrome?, session?, render(ctx) }.
// session: جلسة أسئلة أو محادثة، يختفي فيها آخر الصفحة حتى ما يطلع المتعلّم بضغطة غلط.
// لإضافة قسم جديد: أنشئ ملفاً في features/ وأضفه هنا — يظهر تلقائياً في القائمة والتنقل.
import onboarding from './onboarding.js';
import dashboard from './dashboard.js';
import path from './path.js';
import top from './top.js';
import review from './review.js';
import words from './words.js';
import grammar from './grammar.js';
import mistakes from './mistakes.js';
import stories from './stories.js';
import paste from './paste.js';
import games from './games.js';
import reports from './reports.js';
import shop from './shop.js';
import conversation from './conversation.js';
import podcasts from './podcasts.js';
import gameLines from './gameLines.js';
import gameClips from './gameClips.js';
import voice from './voice.js';
import tips from './tips.js';
import looks from './looks.js';
import settings from './settings.js';
import about from './about.js';

export const FEATURES = [
  onboarding,
  dashboard,
  ...path,
  ...top,
  review,
  words,
  ...grammar,
  mistakes,
  ...stories,
  ...paste,
  ...podcasts,
  ...gameLines,
  ...gameClips,
  ...games,
  ...reports,
  shop,
  ...conversation,
  ...voice,
  tips,
  looks,
  settings,
  ...about,
];
