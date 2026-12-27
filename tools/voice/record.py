"""يسجّل كل نصوص التطبيق بصوت Kokoro-82M (رخصة Apache 2.0) ويجمعها في assets/voice.

  python -m venv venv && venv/Scripts/pip install onnxruntime-directml kokoro-onnx "misaki[en]"
  node tools/voice/texts.mjs build/texts.json
  venv/Scripts/python tools/voice/record.py build/texts.json build kokoro.onnx voices-v1.0.bin [ملفات محددة]
الموديل: github.com/thewh1teagle/kokoro-onnx (releases). على DirectML تُحوّل طبقات ConvTranspose إلى 2D أولاً: tools/voice/gpu_model.py
ثم:  node tools/voice/pack.mjs build

كل مقطع يُحفظ منفصلاً في build/clips، فإعادة التشغيل تسجّل الناقص والمتغيّر فقط.
"""
import json, os, re, sys, threading, queue, subprocess, time, hashlib
import numpy as np

SR = 24000
VOICE = {'f': 'af_heart', 'm': 'am_michael'}
SPEED = {'A1': .84, 'A2': .88, 'B1': .93, 'B2': .97, 'C1': 1.0}
TAG = {'v': 'VERB', 'n': 'NOUN', 'adj': 'ADJ', 'adv': 'ADV'}
# الكلمة المفردة وحدها يضيف لها النموذج نَفَساً قبلها وصفيراً بعدها. فتُنطق في آخر جملة، ثم تُقص منها بتوقيت النموذج نفسه.
CARRIER = 'ðə nˈɛkst wˈɜɹd ɪz: '
SAID = 'ʃi sˈɛd: '
SHORT = 25  # جملة أقصر من كذا يصير لها نفس الشيء أحياناً، فتُنطق بعد SAID وتُقص
HERE = os.path.dirname(os.path.abspath(__file__))
MISSED = []  # كلمات ليست في قاموس النطق: تسقط من الجملة بصمت، فنكتبها في آخر التسجيل


def make_g2p():
    from misaki import en
    g = en.G2P(trf=False, british=False, fallback=None, unk='')
    g.lexicon.golds.update(json.load(open(os.path.join(HERE, 'names.json'), encoding='utf-8')))
    return g


def sounds(g, text):
    ps, tokens = g(text)
    MISSED.extend(t.text for t in tokens if not t.phonemes and re.search(r'[^\W_]', t.text))
    return ps


def clean(t):
    t = t.replace('café', 'café').replace('/', ', ').replace(' — ', ', ').replace('—', ', ')
    t = re.sub(r'\bHmm\b', 'Hum', t)
    return re.sub(r'\s+', ' ', t).strip()


def word_phonemes(g, text, pos):
    """كلمة منفردة: ننطقها بشكلها الكامل المشدّد، وبحسب نوعها (record اسم أو فعل)"""
    w = clean(text)
    if ' ' in w or not re.fullmatch(r"[^\W\d_]+(?:'[^\W\d_]+)?", w):
        return sounds(g, w)
    from misaki.en import TokenContext
    gold = g.lexicon.golds.get(w) or g.lexicon.golds.get(w.lower())
    if isinstance(gold, dict):
        ps = gold.get('None') or gold.get(TAG.get(pos, ''), gold['DEFAULT']) or gold['DEFAULT']
    else:
        ps = g.lexicon.get_word(w, {'v': 'VB', 'n': 'NN', 'adj': 'JJ', 'adv': 'RB'}.get(pos, 'NN'), None, TokenContext())[0] or sounds(g, w)
    ps = {'a': 'ˈA', 'the': 'ðˈə', 'i': 'ˈI', 'am': 'ˈæm', 'an': 'ˈæn', 'to': 'tˈu', 'of': 'ˈʌv', 'and': 'ˈænd', 'for': 'fˈɔɹ', 'at': 'ˈæt', 'us': 'ˈʌs', 'as': 'ˈæz', 'or': 'ˈɔɹ', 'from': 'fɹˈʌm'}.get(w.lower(), ps)
    if ps and 'ˈ' not in ps:
        ps = ps.replace('ˌ', 'ˈ', 1) if 'ˌ' in ps else re.sub(r'([AIOWYaiuæɑɔəɛɜɪʊʌᵻ])', r'ˈ\1', ps, count=1)
    return ps.replace('ɾ', 'T').replace('ʔ', 't')


def chunks(g, text):
    """جمل كاملة مجمّعة لحوالي 60–260 رمزاً: كلام متصل بدون تقطيع ولا استعجال"""
    sents = [s for s in re.split(r'(?<=[.!?…])(?:(?<=["”])|(?=\s))\s+|(?<=[.!?…]["”])\s+', clean(text)) if s and s.strip()]
    # لا نقطع بعد الاختصارات والحروف الأولى
    out = []
    for s in sents:
        if out and re.search(r'(?:\b(?:Mr|Mrs|Ms|Dr|St|vs|etc)\.|\b[A-Z]\.)$', out[-1]):
            out[-1] += ' ' + s
        else:
            out.append(s)
    ps, cur = [], ''
    for s in out:
        p = sounds(g, s).strip()
        if cur and len(cur) + len(p) > 260:
            ps.append(cur)
            cur = p
        else:
            cur = f'{cur} {p}'.strip()
    if cur:
        ps.append(cur)
    res = []
    for p in ps:  # جملة أطول من حد النموذج: نقسمها عند فاصلة
        while len(p) > 480:
            k = max(p.rfind(c, 200, 470) for c in ',;:')
            k = k if k > 0 else p.rfind(' ', 200, 470)
            res.append(p[:k + 1].strip())
            p = p[k + 1:].strip()
        res.append(p)
    return res


def trim(x, lead=.05, tail=.12, th=.006):
    e = np.abs(x)
    k = int(SR * .01)
    e = np.convolve(e, np.ones(k) / k, 'same')
    on = np.flatnonzero(e > th * max(.3, e.max() / .1))
    if not len(on):
        return x
    a, b = max(0, on[0] - int(lead * SR)), min(len(x), on[-1] + int(tail * SR))
    y = x[a:b].copy()
    f = min(len(y) // 2, int(.012 * SR))
    y[:f] *= np.linspace(0, 1, f)
    y[-f:] *= np.linspace(1, 0, f)
    return y


def cut(x, a, b):
    """الكلمة بين رمزيها، مع بداية الحرف الأول ونهاية الأخير كاملتين: نمد الطرفين إلى أقرب سكتة"""
    k = 240
    rms = lambda i: np.sqrt((x[max(0, i):i + k] ** 2).sum() / k + 1e-12)  # بعد نهاية الصوت: صفر
    quiet = .03 * max(rms(i) for i in range(a, b, k))
    before = [a - j * k for j in range(1, 25)]
    s = next((i for i in before if rms(i) < quiet), min(before, key=rms))
    after = [b + j * k for j in range(-1, 16)]
    e = next((i for i in after if rms(i) < quiet), min(after[2:10], key=rms))
    return x[max(0, s - k):min(len(x), e + 3 * k)]


def level(x, target=.075):
    """كل المقاطع بنفس العلو: متوسط الأجزاء المسموعة فقط، بدون تشويه"""
    fr = x[:len(x) // 480 * 480].reshape(-1, 480)
    if not len(fr):
        return x
    r = np.sqrt((fr ** 2).mean(1))
    loud = r[r > r.max() * .15]
    gain = target / (np.sqrt((loud ** 2).mean()) + 1e-6)
    return x * min(gain, .89 / (np.abs(x).max() + 1e-6))


class Engine:
    """يشغّل Kokoro عبر ONNX Runtime: بطاقة الشاشة إن وُجدت (DirectML)، وإلا المعالج"""

    def __init__(self, model, voices):
        import onnxruntime as ort
        from kokoro_onnx.config import DEFAULT_VOCAB
        self.vocab = DEFAULT_VOCAB
        o = ort.SessionOptions()
        o.log_severity_level = 3
        self.s = ort.InferenceSession(model, o, providers=[p for p in ('DmlExecutionProvider', 'CPUExecutionProvider') if p in ort.get_available_providers()])
        v = np.load(voices)
        self.packs = {k: v[n].reshape(-1, 256).astype(np.float32) for k, n in VOICE.items()}

    def run(self, ps, voice, speed):
        ids = [self.vocab[c] for c in ps if c in self.vocab][:508]
        pack = self.packs[voice]
        style = pack[min(len(pack) - 1, len(ids))]
        return self.s.run(None, {'tokens': np.array([[0, *ids, 0]], np.int64), 'style': style.reshape(1, 256), 'speed': np.array([speed], np.float32)})

    def say(self, ps, voice, speed):
        return np.ravel(self.run(ps, voice, speed)[0]).astype(np.float32)

    def piece(self, ps, voice, speed, before='', after=''):
        """ينطق ps وحده أو داخل جملة، ويقصه بتوقيت النموذج"""
        n = lambda s: sum(c in self.vocab for c in s)
        x, dur = map(np.ravel, self.run(before + ps + after, voice, speed)[:2])
        at = np.concatenate([[0], np.cumsum(dur)]) * 600  # بداية كل رمز بالعينات، والأول رمز بداية فارغ
        a, b = 1 + n(before), 1 + n(before + ps.rstrip('.!?…"”'))
        y = cut(x, int(at[a]), int(at[b])).astype(np.float32).copy()
        f = int(.02 * SR)
        y[:f] *= np.linspace(0, 1, f)
        y[-f:] *= np.linspace(1, 0, f)
        return y


def synth(e, g, c):
    if c['kind'] == 'word':
        ps = c.get('ps') or word_phonemes(g, c['text'], c['pos'])
        return level(e.piece(ps, c['voice'], .8, CARRIER, '.')), ps
    sp = SPEED[c['level']]
    parts, all_ps = [], []
    for ps in chunks(g, c['text']):
        if parts:
            parts.append(np.zeros(int(SR * .3), np.float32))
        parts.append(e.piece(ps, c['voice'], sp, SAID) if len(c['text']) < SHORT else trim(e.say(ps, c['voice'], sp)))
        all_ps.append(ps)
    return level(np.concatenate(parts)), ' | '.join(all_ps)


def signature(c):
    """تتغيّر إذا تغيّر النص أو طريقة تسجيله"""
    how = CARRIER if c['kind'] == 'word' else SAID if len(c['text']) < SHORT else None
    return hashlib.md5(json.dumps([c['text'], c['kind'], c['voice'], c['pos'], c['level'], c.get('ps'), how], ensure_ascii=False).encode()).hexdigest()[:10]


def main():
    src, build, model, voices = sys.argv[1:5]
    opts = dict(a.split('=', 1) for a in sys.argv[5:])       # packs=a,b  shard=0/4  kinds=word,line
    only = set(opts['packs'].split(',')) if 'packs' in opts else None
    shard, of = map(int, opts.get('shard', '0/1').split('/'))
    clips = [c for c in json.load(open(src, encoding='utf-8')) if c['kind'] != 'copy']  # النسخ يجمعها pack.mjs
    by_key = {c['key']: c for c in clips}
    if only:
        clips = [c for c in clips if c['pack'] in only]
    d = os.path.join(build, 'clips')
    os.makedirs(d, exist_ok=True)
    g, e = make_g2p(), Engine(model, voices)
    manifest = os.path.join(build, f'manifest-{shard}.json')  # كل عملية لها سجلها، و pack.mjs يدمجها
    M, old = {}, {}
    for f in os.listdir(build):
        if re.fullmatch(r'manifest-\d+\.json', f):
            part = json.load(open(os.path.join(build, f), encoding='utf-8'))
            for k, v in part.items():  # نفس المقطع في سجلين؟ نأخذ الأحدث
                if v.get('at', 0) >= old.get(k, {}).get('at', 0):
                    old[k] = v
            if f == os.path.basename(manifest):
                M = part
    todo = []
    for c in clips:
        if c['kind'] == 'word' and c.get('base'):  # نطق النوع الثاني نفسه؟ ما نكرره
            b = by_key[c['base']]
            if word_phonemes(g, c['text'], c['pos']) == word_phonemes(g, b['text'], b['pos']):
                continue
        sig = signature(c)
        if old.get(str(c['key']), {}).get('sig') != sig or not os.path.exists(f"{d}/{c['key']}.mp3"):
            todo.append((c, sig))
    todo = todo[shard::of]
    print(len(todo), 'clips to record', flush=True)
    q = queue.Queue(64)

    def enc():
        while (it := q.get()) is not None:
            c, sig, x, ps = it
            f = f"{d}/{c['key']}.mp3"
            subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0',
                            '-c:a', 'libmp3lame', '-b:a', '32k', '-compression_level', '0', '-write_xing', '0', '-id3v2_version', '0', '-map_metadata', '-1', f],
                           input=x.astype(np.float32).tobytes(), check=True)
            M[str(c['key'])] = {'at': round(time.time()), 'sig': sig, 'pack': c['pack'], 'text': c['text'], 'kind': c['kind'], 'pos': c['pos'], 'sec': round(len(x) / SR, 2), 'ps': ps}

    ths = [threading.Thread(target=enc) for _ in range(6)]
    [t.start() for t in ths]
    t0, sec = time.time(), 0
    for i, (c, sig) in enumerate(todo, 1):
        before = len(MISSED)
        x, ps = synth(e, g, c)
        if len(MISSED) > before:
            sig = None  # تُسجَّل من جديد في المرة القادمة، بعد إضافة الكلمة إلى names.json
        sec += len(x) / SR
        q.put((c, sig, x, ps))
        if i % 250 == 0:
            print(i, f'{sec / 3600:.2f}h audio in {time.time() - t0:.0f}s', flush=True)
            json.dump(dict(M), open(manifest, 'w', encoding='utf-8'), ensure_ascii=False)
    [q.put(None) for _ in ths]
    [t.join() for t in ths]
    json.dump(M, open(manifest, 'w', encoding='utf-8'), ensure_ascii=False)
    print('done', len(todo), f'{sec / 3600:.2f}h audio in {time.time() - t0:.0f}s')
    if MISSED:
        print('NO SOUND, add to names.json and run again:', ', '.join(sorted(set(MISSED))))


if __name__ == '__main__':
    main()
