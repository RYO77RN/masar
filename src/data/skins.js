// أشكال الواجهة. كل شكل طريق مختلف: مركبة تمشي من البيت إلى الوجهة بقدر هدف اليوم (ui/trip.js).
// لإضافة شكل: سطر هنا، وسعره في config.js، وألوانه في assets/css/skins.css، ورسمته في ui/trip.js.
import { ECONOMY } from '../config.js';

const price = (id) => ECONOMY.spend.skins[id] || 0;

/** modes: light | dark | both — «both» يتبع اختيارك (فاتح، داكن، حسب الجهاز). tap: صوت النقر الذي يأتي معه */
export const SKINS = [
  { id: 'road', name: 'لوحة الطريق', desc: 'شكل مسار الأصلي: طريق من القلعة إلى لندن', modes: 'both', tap: 'soft', color: ['#faf5ea', '#0f1420'] },
  { id: 'notebook', name: 'دفتر المدرسة', desc: 'ورق مسطّر وقلم أزرق، وطيارة ورق توصلك', modes: 'light', tap: 'pencil', color: ['#fcfcfa'] },
  { id: 'board', name: 'السبورة', desc: 'سبورة خضراء ورسم طباشير، وباص المدرسة', modes: 'dark', tap: 'chalk', color: ['', '#23392f'] },
  { id: 'desert', name: 'ليل البر', desc: 'سما ونجوم وكثبان، وجيب بأنواره', modes: 'dark', tap: 'drum', color: ['', '#0d1826'] },
  { id: 'toon', name: 'كرتون', desc: 'حدود سميكة وألوان قوية، وسيارة فوقها كتب', modes: 'both', tap: 'pop', color: ['#cfeefb', '#1e2347'] },
  { id: 'pixel', name: 'لعبة قديمة', desc: 'شاشة ألعاب الجيب بأربع درجات خضراء، وعملات تجمعها', modes: 'light', tap: 'blip', color: ['#c7d68f'] },
].map((s) => ({ ...s, price: price(s.id) }));

export const skinById = (id) => SKINS.find((s) => s.id === id) || SKINS[0];

/** أصوات النقر (services/tap.js) */
export const TAP_SOUNDS = [
  { id: 'auto', name: 'يتبع الشكل' },
  { id: 'soft', name: 'لمسة ناعمة' },
  { id: 'wood', name: 'خشب' },
  { id: 'pencil', name: 'قلم رصاص' },
  { id: 'chalk', name: 'طباشير' },
  { id: 'drum', name: 'طبلة خفيفة' },
  { id: 'pop', name: 'فقاعة' },
  { id: 'blip', name: 'لعبة قديمة' },
];
