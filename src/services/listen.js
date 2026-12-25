// التعرّف على الكلام (Web Speech API): يعمل في Chrome وEdge مع الإنترنت. بعض المتصفحات (مثل Brave وFirefox) لا تدعمه.
const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
// Brave يعرّف الواجهة لكنه يحجب خدمة Google فتفشل دائماً — نعامله كغير مدعوم
const IS_BRAVE = !!globalThis.navigator?.brave;
// تطبيق ويندوز ما فيه خدمة Google للتعرّف: يسمعك Gemini من التسجيل بدلها
const BLOCKED = IS_BRAVE || Boolean(globalThis.masarDesktop);

export const LISTEN_ERRORS = {
  'not-allowed': 'اسمح للمتصفح باستخدام الميكروفون، ثم جرّب مرة ثانية.',
  'service-not-allowed': 'المتصفح ما يسمح بالتعرّف على الكلام. جرّب Chrome أو Edge.',
  network: 'التعرّف على الكلام يحتاج إنترنت، وبعض المتصفحات (مثل Brave) ما تدعمه. جرّب Chrome أو Edge.',
  'no-speech': 'ما سمعت شي. قرّب من الميكروفون وتكلّم بعد الضغط مباشرة.',
  'audio-capture': 'ما لقيت ميكروفون متصل بالجهاز.',
  unsupported: 'متصفحك ما يدعم التعرّف على الكلام. جرّب Chrome أو Edge.',
};

export const listener = {
  get supported() { return !!SR && !BLOCKED; },
  get isBrave() { return IS_BRAVE; },
  /**
   * يستمع لجملة واحدة ويرجع البدائل المسموعة (أفضلها أولاً).
   * onInterim(text) يعرض الكلام أثناء النطق. يرجع وعداً فيه أيضاً stop() لإيقاف الاستماع يدوياً.
   */
  listen({ lang = 'en-US', timeout = 9000, onInterim } = {}) {
    let rec;
    const p = new Promise((resolve, reject) => {
      if (!SR || BLOCKED) { reject('unsupported'); return; }
      rec = new SR();
      rec.lang = lang;
      rec.interimResults = !!onInterim;
      rec.maxAlternatives = 3;
      let done = false;
      let last = [];
      const timer = setTimeout(() => { try { rec.stop(); } catch { /* ignore */ } }, timeout);
      const finish = (fn, v) => { if (!done) { done = true; clearTimeout(timer); fn(v); } };
      rec.onresult = (e) => {
        const r = e.results[0];
        last = [...r].map((a) => a.transcript);
        if (r.isFinal || !onInterim) finish(resolve, last);
        else onInterim(last[0] || '');
      };
      rec.onerror = (e) => finish(reject, e.error || 'error');
      rec.onend = () => finish(resolve, last);
      try { rec.start(); } catch { finish(reject, 'unsupported'); }
    });
    p.stop = () => { try { rec?.stop(); } catch { /* ignore */ } };
    return p;
  },
};
