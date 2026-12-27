# يصنع أيقونات مسار من صور الشعار في docs/images/logo. يحتاج Pillow:
#   python tools/make-icons.py
# logo.png الشعار، وlogo-maskable.png نفسه بهامش أوسع لأيقونات الجوال الدائرية.
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'docs/images/logo', ROOT / 'assets/icons'


def tile(size, rounded=True, name='logo'):
    im = Image.open(SRC / f'{name}.png').convert('RGB')
    cut = 0 if name != 'logo' else 72 if size <= 48 else 40  # المقاسات الصغيرة أقرب عشان تنقرأ
    im = im.crop((cut, cut, im.width - cut, im.height - cut)).resize((size, size), Image.LANCZOS)
    if not rounded:
        return im
    mask = Image.new('L', (size * 8, size * 8), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size * 8 - 1, size * 8 - 1), size * 8 * 0.22, fill=255)
    im = im.convert('RGBA')
    im.putalpha(mask.resize((size, size), Image.LANCZOS))
    return im


for s in (16, 32, 48, 192, 512):
    tile(s).save(OUT / f'icon-{s}.png', optimize=True)
tile(180, rounded=False).save(OUT / 'icon-180.png', optimize=True)  # الآيفون يدوّر الزوايا بنفسه
tile(512, rounded=False, name='logo-maskable').save(OUT / 'maskable-512.png', optimize=True)
sizes = (256, 128, 64, 48, 32, 24, 16)
tile(256).save(ROOT / 'assets/icon.ico', sizes=[(s, s) for s in sizes], append_images=[tile(s) for s in sizes[1:]])

# الصورة الجانبية في معالج التثبيت
side = Image.new('RGB', (164, 314), '#0a6644')
mark = tile(256).resize((100, 100), Image.LANCZOS)
side.paste(mark, (32, 46), mark)
side.save(ROOT / 'desktop/installer-side.bmp')
print('icons written')
