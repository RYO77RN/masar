# فحص سريع لفصول الكتب المسموعة: أول 25 ثانية وآخر 25 ثانية ونقطتين من الوسط، بدل تحميل الكتاب كاملاً.
#   python tools/music-sample.py <مجلد> <عدد متوازٍ> <show> [<show> ...]
# يكتب <مجلد>/scan/<show>.sample.json ‏{رابط: أعلى درجة موسيقى}. الفصل المشكوك فيه يُفحص كاملاً بـ music-scan.py
import concurrent.futures as cf, csv, json, socket, subprocess, sys, threading, time, urllib.request
from pathlib import Path

import numpy as np
import onnxruntime as ort

EPISODES = Path(__file__).resolve().parent.parent / 'src' / 'data' / 'episodes'
ROOT, WORKERS, SHOWS = Path(sys.argv[1]), int(sys.argv[2]), sys.argv[3:]
OUT = ROOT / 'scan'
OUT.mkdir(exist_ok=True)
rows = [r['display_name'] for r in csv.DictReader(open(ROOT / 'yamnet_class_map.csv', encoding='utf-8'))]
SUNG = ('Singing', 'Choir', 'Chant', 'Child singing', 'Rapping', 'Humming', 'Theme music')
MUS = [i for i, n in enumerate(rows) if n in SUNG or rows.index('Music') <= i <= rows.index('Scary music')]
sess = ort.InferenceSession(str(ROOT / 'yamnet.onnx'), providers=['CPUExecutionProvider'])
lock = threading.Lock()
_get, _dns = socket.getaddrinfo, {}
socket.getaddrinfo = lambda h, *a, **k: _dns.setdefault((h, a), None) or _dns.__setitem__((h, a), _get(h, *a, **k)) or _dns[(h, a)]


def part(url, a, b):
    for i in range(5):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Range': f'bytes={a}-{b}'}), timeout=40)
            return r.geturl(), r.read()
        except Exception:
            if i == 4:
                raise
            time.sleep(2 + 4 * i)


def score(data):
    p = subprocess.run(['ffmpeg', '-v', 'quiet', '-nostdin', '-f', 'mp3', '-i', 'pipe:0', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], input=data, capture_output=True)
    x = np.frombuffer(p.stdout, np.float32)[:960000]
    if len(x) < 48000:
        return None
    with lock:
        y = sess.run(['output_0'], {'waveform': np.pad(x, (0, 960000 - len(x)))})[0]
    v = y[:int(len(x) / 16000 / .484), MUS].max(1)
    return round(float(np.convolve(v, np.ones(3) / 3, 'valid').max()), 3)


def check(e):
    size, sec = e['b'], max(1, e['s'])
    rate = size / sec
    edge, mid = int(rate * 25), int(rate * 10)
    try:
        url, first = part(e['u'], 0, edge)
        spans = [(size - edge, size - 1)] + [(int(size * p), int(size * p) + mid) for p in (.33, .67)] if sec > 90 else []
        parts = [first] + [part(url, a, b)[1] for a, b in spans]
        return [score(d) for d in parts]
    except Exception as err:
        return str(err)[:120]


jobs = {}
for show in SHOWS:
    f = OUT / f'{show}.sample.json'
    done = json.loads(f.read_text()) if f.exists() else {}
    for e in json.loads((EPISODES / f'{show}.json').read_text(encoding='utf-8')):
        if not isinstance(done.get(e['u']), list):
            jobs[e['u']] = (show, e)
t, got = time.time(), {}
with cf.ThreadPoolExecutor(WORKERS) as ex:
    fs = {ex.submit(check, e): (show, u) for u, (show, e) in jobs.items()}
    for n, x in enumerate(cf.as_completed(fs), 1):
        show, u = fs[x]
        got.setdefault(show, {})[u] = x.result()
        if n % 20 == 0 or n == len(fs):
            for s, r in got.items():
                f = OUT / f'{s}.sample.json'
                f.write_text(json.dumps({**(json.loads(f.read_text()) if f.exists() else {}), **r}))
            print(n, 'of', len(fs), 'in', round(time.time() - t), 's; failed', sum(isinstance(v, str) for r in got.values() for v in r.values()), flush=True)
