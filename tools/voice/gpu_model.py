# كرت الشاشة عبر DirectML لا يشغّل ConvTranspose أحادي البعد، فنحوّله إلى ثنائي مكافئ.
#   python tools/voice/gpu_model.py kokoro-v1.0.onnx kokoro-gpu.onnx
# الناتج يُستخدم في record.py فقط (أسرع 20 مرة من المعالج). التطبيق نفسه يستخدم النموذج المضغوط الأصلي.
import sys

import numpy as np
import onnx
from onnx import helper as H, numpy_helper as N

m = onnx.load(sys.argv[1])
g = m.graph
init = {i.name: i for i in g.initializer}
g.initializer.append(N.from_array(np.array([2], np.int64), 'ax2'))
nodes = []
for n in g.node:
    if n.op_type != 'ConvTranspose':
        nodes.append(n)
        continue
    a = {x.name: H.get_attribute_value(x) for x in n.attribute}
    b, wn = n.name, n.input[1] + '_2d'
    g.initializer.append(N.from_array(N.to_array(init[n.input[1]])[:, :, None, :].copy(), wn))
    op, pad, k = a.get('output_padding', [0])[0], a['pads'], a['kernel_shape'][0]
    nodes.append(H.make_node('Unsqueeze', [n.input[0], 'ax2'], [b + '_u'], name=b + '_u'))
    # نعوّض output_padding بتقليل الحشو من جهة اليمين: نفس النتيجة رياضياً
    nodes.append(H.make_node('ConvTranspose', [b + '_u', wn] + list(n.input[2:]), [b + '_c'], name=b + '_2d', dilations=[1, 1],
                             group=a['group'], kernel_shape=[1, k], strides=[1, a['strides'][0]], pads=[0, pad[0], 0, pad[1] - op]))
    nodes.append(H.make_node('Squeeze', [b + '_c', 'ax2'], [n.output[0]], name=b + '_s'))
del g.node[:]
g.node.extend(nodes)
g.output.append(H.make_tensor_value_info('/encoder/Clip_output_0', onnx.TensorProto.FLOAT, None))  # مدة كل رمز: نقص بها الكلمة من جملتها
onnx.save(m, sys.argv[2])
