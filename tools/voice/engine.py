"""يجهّز assets/voice/engine: الصوت الطبيعي الذي ينطق النص المتغيّر داخل المتصفح.

  python tools/voice/engine.py <model_quantized.onnx> <voices-v1.0.bin> <مجلد misaki/data> <مجلد onnxruntime-web/dist>

الموديل: huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX (Apache-2.0)، نضيف له مخرجاً واحداً (مدة كل رمز). والمشغّل onnxruntime-web (MIT).
يُقسم الموديل لأن الاستضافات المجانية تمنع ملفاً أكبر من 25MB.
"""
import hashlib, json, os, shutil, sys
import numpy as np
import onnx

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'voice', 'engine')
PART = 20_000_000


def main():
    model, voices, data, dist = sys.argv[1:5]
    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(OUT)
    load = lambda n: json.load(open(os.path.join(data, n), encoding='utf-8'))
    d = {**load('us_silver.json'), **load('us_gold.json'), **json.load(open(os.path.join(HERE, 'names.json'), encoding='utf-8'))}
    ok = lambda k: all(c.isalpha() or c == "'" for c in k)
    plain = [f'{k} {v}' for k, v in d.items() if isinstance(v, str) and ok(k)]
    multi = {k: {t: p for t, p in v.items() if p} for k, v in d.items() if isinstance(v, dict) and ok(k)}
    files = {}

    def put(name, raw):
        open(os.path.join(OUT, name), 'wb').write(raw)
        files[name] = len(raw)

    put('dict.txt', ('\n'.join([json.dumps(multi, ensure_ascii=False, separators=(',', ':')), *plain])).encode())
    v = np.load(voices)
    for k, n in {'f': 'af_heart', 'm': 'am_michael'}.items():
        put(f'voice-{k}.bin', v[n].reshape(-1, 256).astype('<f4').tobytes())
    m = onnx.load(model)
    if len(m.graph.output) == 1:  # مدة كل رمز: يقص بها natural.worker.js الكلمة المفردة من جملتها
        m.graph.output.append(onnx.helper.make_tensor_value_info('/encoder/Clip_output_0', onnx.TensorProto.FLOAT, None))
    raw = m.SerializeToString()
    parts = []
    for i in range(0, len(raw), PART):
        parts.append(f'kokoro-{len(parts)}.bin')
        put(parts[-1], raw[i:i + PART])
    for f in ('ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm'):
        put(f, open(os.path.join(dist, f), 'rb').read())
    ver = hashlib.sha256(raw + str(sorted(files.items())).encode()).hexdigest()[:10]
    json.dump({'v': ver, 'files': files, 'model': parts, 'size': sum(files.values())}, open(os.path.join(OUT, 'engine.json'), 'w'), indent=1)
    print(ver, len(files), 'files', round(sum(files.values()) / 1e6, 1), 'MB', len(plain), 'words', len(multi), 'multi')


main()
