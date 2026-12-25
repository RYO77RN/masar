// الجملة التي تُكتب باليد قبل التصفير. يتسامح مع الهمزات والتشكيل والمسافات، لا مع جملة مختلفة.
export const RESET_PHRASE = 'احذف كل تقدمي';

const norm = (t) => String(t).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
export const samePhrase = (text) => norm(text) === norm(RESET_PHRASE);
