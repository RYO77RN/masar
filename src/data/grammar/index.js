// كل دروس القواعد، مرتبة حسب المستوى. لإضافة درس: أضفه لملف مستواه وسيظهر وحده.
import a1 from './a1.js';
import a2 from './a2.js';
import b1 from './b1.js';
import b2 from './b2.js';
import c1 from './c1.js';

const levels = { A1: a1, A2: a2, B1: b1, B2: b2, C1: c1 };
export const GRAMMAR = Object.entries(levels).flatMap(([level, list]) => list.map((l, i) => ({ ...l, level, n: i + 1 })));
export const grammarByLevel = (level) => GRAMMAR.filter((l) => l.level === level);
export const lessonById = (id) => GRAMMAR.find((l) => l.id === id);
