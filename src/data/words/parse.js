// صيغة مختصرة لقوائم الكلمات:   # موضوع   ثم أسطر   word|pos|المعنى|Example sentence.
export function parseWords(text) {
  const rows = [];
  let topic = 'basics';
  for (const line of text.split('\n')) {
    const t = line.trim();
    if (!t) continue;
    if (t.startsWith('# ')) { topic = t.slice(2); continue; }
    const [w, pos, ar, ex] = t.split('|');
    rows.push([w, pos, ar, ex, topic]);
  }
  return rows;
}
