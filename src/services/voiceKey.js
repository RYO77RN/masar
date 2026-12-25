// مفتاح التسجيل الصوتي لأي نص: نفس الدالة تُستخدم وقت التسجيل (tools/voice) ووقت التشغيل.
export const spoken = (text) => String(text ?? '').replaceAll('**', '').replace(/≠/g, 'not').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();

// cyrb53: بصمة 53 بت، احتمال تطابق نصّين مختلفين شبه معدوم
export function voiceKey(text) {
  const s = spoken(text).toLowerCase();
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return 4294967296 * (2097151 & b) + (a >>> 0);
}
