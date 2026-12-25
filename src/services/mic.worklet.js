// يجمع صوت الميكروفون في دفعات 64ms ويرسلها للصفحة (يعمل في خيط الصوت، فلا يتقطّع مع حركة الواجهة).
class MasarMic extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buf = new Float32Array(Math.round(sampleRate * 0.064));
    this.n = 0;
  }

  process([input]) {
    const ch = input[0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      this.buf[this.n++] = ch[i];
      if (this.n === this.buf.length) { this.port.postMessage(this.buf.slice()); this.n = 0; }
    }
    return true;
  }
}
registerProcessor('masar-mic', MasarMic);
