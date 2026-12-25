# يفحص الحلقات بحثاً عن الموسيقى، ويحفظ درجة الموسيقى والكلام لكل نصف ثانية في <مجلد>/scan/<show>.json
#   python tools/music-scan.py <مجلد> <عدد التنزيلات المتوازية> <show> [<show> ...]
# <مجلد> فيه yamnet.onnx و yamnet_class_map.csv (نموذج YAMNet من Google، Apache-2.0). يحتاج numpy و onnxruntime و ffmpeg.
# الصوت يُحمّل في الذاكرة للفحص فقط ولا يُحفظ. بعده: node tools/clean-episodes.mjs <مجلد>/scan --write
import base64, concurrent.futures as cf, csv, json, os, subprocess, sys, threading, time, urllib.request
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
SP = [i for i, n in enumerate(rows) if n in ('Speech', 'Child speech, kid speaking', 'Conversation', 'Narration, monologue')]
sess = ort.InferenceSession(str(ROOT / 'yamnet.onnx'), providers=['DmlExecutionProvider', 'CPUExecutionProvider'])
lock = threading.Lock()


def scan(u):
    r = {'err': 'none'}
    for i in range(6):
        try:
            r = scan_once(u)
        except Exception as e:
            r = {'err': str(e)[:120]}
        if 'err' not in r or '404' in r['err']:
            return r
        time.sleep(5 + 10 * i)
    return r


def scan_once(u):
    data = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
    p = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', 'pipe:0', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], input=data, capture_output=True, timeout=600)
    x = np.frombuffer(p.stdout, np.float32)
    if len(x) < 16000 * 15:
        return {'err': 'short'}
    m, s = [], []
    for i in range(0, len(x), 960000):  # دقيقة في كل مرة
        c = x[i:i + 960000]
        if len(c) < 16000:
            break
        n = len(c)
        with lock:
            y = sess.run(['output_0'], {'waveform': np.pad(c, (0, 960000 - n))})[0]
        k = min(int(n / 16000 / .484) + 1, len(y))
        m.append(y[:k, MUS].max(1))
        s.append(y[:k, SP].max(1))
    q = lambda a: base64.b64encode((np.concatenate(a) * 255).astype(np.uint8).tobytes()).decode()
    return {'dur': round(len(x) / 16000, 2), 'bytes': len(data), 'per': 60 / len(y), 'm': q(m), 's': q(s)}


for show in SHOWS:
    f = OUT / f'{show}.json'
    R = json.loads(f.read_text()) if f.exists() else {}
    todo = [e['u'] for e in json.loads((EPISODES / f'{show}.json').read_text(encoding='utf-8')) if 'err' in R.get(e['u'], {'err': 1})]
    with cf.ThreadPoolExecutor(WORKERS) as ex:
        for n, (u, r) in enumerate(zip(todo, ex.map(scan, todo)), 1):
            R[u] = r
            if n % 25 == 0:
                f.write_text(json.dumps(R))
    f.write_text(json.dumps(R))
    print(show, 'scanned', len(todo), 'errors', sum('err' in r for r in R.values()), flush=True)
