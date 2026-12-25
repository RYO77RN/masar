// صيغة مختصرة لكتابة القصص والكتب، كل سطر فقرة:
//   == المعرّف | التصنيف | free أو - | English title | العنوان العربي      (قصة جديدة)
//   === المعرّف | التصنيف | English title | العنوان | الأصل | وصف قصير        (كتاب جديد)
//   -- Chapter title | عنوان الفصل                                        (فصل داخل الكتاب)
//   @g word|pos|المعنى; word|pos|المعنى                                    (كلمات النص)
//   @q Question? | *الصحيح | خطأ | خطأ                                     (سؤال، والنجمة قبل الإجابة الصحيحة)
const WPM = { A1: 80, A2: 95, B1: 110, B2: 125, C1: 135 };
const cells = (s) => s.split('|').map((x) => x.trim());
const newPart = (o) => ({ ...o, text: [], glossary: [], questions: [] });
const words = (p) => p.text.join(' ').split(/\s+/).length;

function fill(part, line) {
  if (line.startsWith('@g ')) part.glossary.push(...line.slice(3).split(';').map(cells).filter((g) => g.length === 3));
  else if (line.startsWith('@q ')) {
    const [q, ...opts] = cells(line.slice(3));
    part.questions.push({ q, options: opts.map((o) => o.replace(/^\*/, '')), answer: opts.findIndex((o) => o.startsWith('*')) });
  } else part.text.push(line);
}

const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean);

export function parseStories(level, text) {
  const out = [];
  for (const line of lines(text)) {
    if (line.startsWith('== ')) {
      const [id, genre, free, title, titleAr] = cells(line.slice(3));
      out.push(newPart({ id, level, free: free === 'free', genre, title, titleAr }));
    } else fill(out.at(-1), line);
  }
  for (const s of out) s.minutes = Math.max(1, Math.round(words(s) / WPM[level]));
  return out;
}

export function parseBooks(level, text) {
  const out = [];
  for (const line of lines(text)) {
    if (line.startsWith('=== ')) {
      const [id, genre, title, titleAr, origin, descAr] = cells(line.slice(4));
      out.push({ id, level, genre, title, titleAr, origin, descAr, chapters: [] });
    } else if (line.startsWith('-- ')) {
      const b = out.at(-1);
      const [title, titleAr] = cells(line.slice(3));
      b.chapters.push(newPart({ id: `${b.id}-${b.chapters.length + 1}`, n: b.chapters.length + 1, book: b.id, level, genre: b.genre, title, titleAr }));
    } else fill(out.at(-1).chapters.at(-1), line);
  }
  for (const b of out) {
    for (const c of b.chapters) c.minutes = Math.max(1, Math.round(words(c) / WPM[level]));
    b.minutes = b.chapters.reduce((a, c) => a + c.minutes, 0);
  }
  return out;
}
