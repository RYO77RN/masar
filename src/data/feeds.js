// برامج صوتية من خلاصات RSS الرسمية للناشرين، بدون فيديو وبدون موسيقى.
// download = true فقط لما يسمح الناشر صراحةً بإعادة الاستخدام:
//   VOA Learning English: المواد من إنتاجها ملك عام مع ذكر المصدر: learningenglish.voanews.com/p/6861.html
//   LibriVox: كتب مسموعة ملك عام (data/audiobooks.js)
// غير ذلك: استماع مباشر من خادم الناشر نفسه بدون حفظ نسخة، مع اسمه ورابط موقعه.
// الموسيقى: كل حلقة هنا مفحوصة آلياً. الحلقات اللي فيها موسيقى كثيرة محذوفة، والمقدمات القصيرة يتخطاها المشغّل (الحقل k).
// البرامج اللي تُحشر فيها إعلانات متغيّرة (Megaphone وAcast وSpreaker) ما تنضاف، لأن فحصها اليوم لا يضمن محتواها بكرة.
// لإضافة برنامج: أضف كائناً هنا ثم  node tools/build-episodes.mjs <id>  ثم tools/music-scan.py ثم tools/clean-episodes.mjs
import { AUDIOBOOKS } from './audiobooks.js';

const voa = (zone) => `https://learningenglish.voanews.com/podcast/?count=250&zoneId=${zone}`;
const VOA = { by: 'VOA Learning English', accent: 'أمريكية', download: true };

export const SHOWS = [
  { id: 'voa-teacher', levels: ['A1', 'A2'], name: 'Ask a Teacher', ...VOA, feed: voa(5535), site: 'https://learningenglish.voanews.com/z/5535', len: '3–5 د', kind: 'سؤال وجواب',
    descAr: 'متعلّمون من أنحاء العالم يسألون عن قاعدة أو كلمتين متشابهتين، والمعلّم يجاوب بأمثلة قصيرة وببطء' },
  { id: 'voa-edtips', levels: ['A2', 'B1'], name: 'Education Tips', ...VOA, feed: voa(7468), site: 'https://learningenglish.voanews.com/z/7468', len: '4–6 د', kind: 'نصائح تعلّم',
    descAr: 'طرق عملية لتعلّم الإنجليزية: القراءة، النطق، الكتابة، وتعلّم الكلمات' },
  { id: 'voa-grammar', levels: ['A2', 'B1'], name: 'Everyday Grammar', ...VOA, feed: voa(4456), site: 'https://learningenglish.voanews.com/z/4456', len: '4–8 د', kind: 'قواعد',
    descAr: 'قاعدة واحدة في كل حلقة، مشروحة بأمثلة ومواقف يومية' },
  { id: 'voa-words', levels: ['A2', 'B1'], name: 'Words and Their Stories', ...VOA, feed: voa(987), site: 'https://learningenglish.voanews.com/z/987', len: '4–6 د', kind: 'تعابير',
    descAr: 'من وين جت التعابير الأمريكية المشهورة، ومتى تقولها' },
  { id: 'voa-trending', levels: ['A2', 'B1'], name: "What's Trending Today", ...VOA, feed: voa(4652), site: 'https://learningenglish.voanews.com/z/4652', len: '3–5 د', kind: 'ثقافة عامة',
    descAr: 'مواضيع خفيفة كان الناس يتكلمون عنها، بإنجليزي بسيط' },
  { id: 'voa-stories', levels: ['B1', 'B2'], name: 'American Stories', ...VOA, feed: voa(1581), site: 'https://learningenglish.voanews.com/z/1581', len: '10–25 د', kind: 'قصص',
    descAr: 'قصص أدبية أمريكية معروفة أُعيدت كتابتها بمفردات محدودة وتُقرأ بهدوء' },
  { id: 'voa-education', levels: ['B1'], name: 'Education', ...VOA, feed: voa(959), site: 'https://learningenglish.voanews.com/z/959', len: '4–7 د', kind: 'تعليم',
    descAr: 'الدراسة في الجامعات الأمريكية، القبول، الاختبارات، وحياة الطلاب' },
  { id: 'voa-parks', levels: ['B1'], name: "America's National Parks", ...VOA, feed: voa(4791), site: 'https://learningenglish.voanews.com/z/4791', len: '6–10 د', kind: 'سفر وطبيعة',
    descAr: 'كل حلقة رحلة في متنزه وطني أمريكي: جباله وحيواناته وقصته' },
  { id: 'voa-arts', levels: ['B1', 'B2'], name: 'Arts & Culture', ...VOA, feed: voa(986), site: 'https://learningenglish.voanews.com/z/986', len: '4–8 د', kind: 'فن وثقافة',
    descAr: 'كتب ومعارض ومطبخ وعادات من أمريكا والعالم' },
  { id: 'voa-history', levels: ['B2'], name: 'U.S. History', ...VOA, feed: voa(979), site: 'https://learningenglish.voanews.com/z/979', len: '10–15 د', kind: 'تاريخ',
    descAr: 'تاريخ أمريكا من البداية في حلقات متسلسلة، بلغة أوضح من الكتب' },

  // استماع مباشر فقط (الحقوق لأصحابها)
  { id: 'espresso', levels: ['B1'], name: 'Espresso English', by: 'Shayna Oliveira', accent: 'أمريكية', feed: 'https://rss.libsyn.com/shows/56803/destinations/212704.xml', site: 'https://www.espressoenglish.net', len: '3–8 د', kind: 'دروس قصيرة', max: 100,
    descAr: 'دروس سريعة في الكلمات والقواعد والأخطاء الشائعة' },
  { id: 'culips', levels: ['B1', 'B2'], name: 'Culips Everyday English', by: 'Culips', accent: 'كندية', feed: 'https://esl.culips.com/feed/podcast/', site: 'https://esl.culips.com', len: '10–25 د', kind: 'محادثات', max: 40,
    descAr: 'محادثات طبيعية بين مقدّمين كنديين مع شرح التعابير التي استخدموها' },
];

export const FEEDS = [...SHOWS, ...AUDIOBOOKS];

export const feedById = (id) => FEEDS.find((f) => f.id === id) || null;
/** قائمة حلقات البرنامج من الفهرس المخزّن داخل التطبيق */
const cache = new Map();
export async function loadEpisodes(id) {
  if (!cache.has(id)) {
    const res = await fetch(new URL(`./episodes/${id}.json`, import.meta.url));
    if (!res.ok) throw new Error('الفهرس غير موجود');
    cache.set(id, await res.json());
  }
  return cache.get(id);
}
