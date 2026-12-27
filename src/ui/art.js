// مجسمات مسار (assets/art): صورة لكل قسم ولعبة، من نفس عالم السيارة والطريق.
// الأشكال المرسومة بالقلم أو الطباشير أو البكسل ما يناسبها المجسم، فترجع لأيقونتها (world.css).
import { h } from '../core/dom.js';
import { icon } from './icons.js';

const src = (name) => `assets/art/${name}.webp`;

/** صورة كل قسم حسب رابطه */
const SECTION = {
  '/': 'home', '/path': 'path', '/top': 'top', '/review': 'review', '/stories': 'stories', '/words': 'words', '/grammar': 'grammar', '/mistakes': 'mistakes',
  '/paste': 'paste', '/podcasts': 'podcasts', '/conversation': 'chat', '/voice': 'voice', '/games': 'games', '/reports': 'reports', '/shop': 'shop', '/settings': 'settings',
};
export const sectionArt = (href) => SECTION[href] || null;

/** مجسم زخرفي، ومعه أيقونته البديلة */
export const art = (name, fallback, size = 20, loading = 'lazy') => h('span', { class: 'art', 'data-tone': TONE[name] || null, 'aria-hidden': 'true' },
  h('img', { src: src(name), alt: '', width: 192, height: 192, loading, decoding: 'async', draggable: 'false' }), icon(fallback, size));

/** لون الخلفية خلف المجسم: يوزّع الألوان عشان البطاقات ما تتشابه */
const TONE = {
  top: 'mint', words: 'sky', grammar: 'sand', mistakes: 'rose', paste: 'mint', podcasts: 'rose', chat: 'sky', voice: 'sand', games: 'mint', reports: 'sand', shop: 'mint', settings: 'sky', stories: 'sand',
  match: 'sand', rush: 'sky', sentence: 'mint', scramble: 'rose', guess: 'sky', listen: 'sand', search: 'mint',
};

/** مجسم على غلاف القصة أو الكتاب حسب تصنيفها */
const COVER = { adventure: 'map-palms', daily: 'home', culture: 'map-fort', mystery: 'search', funny: 'guess', nature: 'map-tree', science: 'settings', life: 'path', fantasy: 'map-tower' };
export const coverArt = (genre) => h('img', { class: 'cover-art', src: src(COVER[genre] || 'stories'), alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' });

/** قطعة من جنب الطريق (خريطة المسار) */
export const prop = (name, style) => h('img', { class: `map-prop p-${name}`, src: src(`map-${name}`), alt: '', loading: 'lazy', decoding: 'async', draggable: 'false', style });

const PROPS = ['palm', 'palms', 'fort', 'tent', 'rocks', 'tree', 'trees', 'booth', 'tower', 'bus', 'lamp', 'post', 'flag'];
/** كل الرسومات، تُحفظ مع أول زيارة ليشتغل الموقع بدون نت */
export const ART_FILES = [...new Set([...Object.values(SECTION), ...Object.keys(TONE), 'more', 'trophy', 'cloud', 'car-day', 'car-night', 'plane', 'balloon',
  'home-phone-day', 'home-phone-night', 'home-wide-day', 'home-wide-night', ...PROPS.map((p) => `map-${p}`)])].map(src);
