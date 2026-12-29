import json, os
from PIL import Image, ImageDraw, ImageFont
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
man = json.load(open(os.path.join(BASE, 'og-manifest.json'), encoding='utf-8'))
os.makedirs(os.path.join(BASE, 'og'), exist_ok=True)
FONT_B = '/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf'
FONT_R = '/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf'
W, H = 1200, 630
# أي حرف مش موجود في الخط بيرسم مربع فاضي — نستبدله بشرطة قبل الرسم (بمقارنة بكسل الحرف الغائب)
_F = ImageFont.truetype(FONT_B, 48)
def _bmp(ch):
    im = Image.new('L', (80, 80), 0)
    ImageDraw.Draw(im).text((10, 10), ch, font=_F, fill=255)
    return im.tobytes()
_NOTDEF = _bmp('\ue000')
def safe(text):
    return ''.join('-' if _bmp(c) == _NOTDEF else c for c in text)
ACCENTS = [(47,107,255), (34,197,94), (255,209,102), (127,209,168), (167,139,250)]
for i, g in enumerate(man):
    img = Image.new('RGB', (W, H), (11, 18, 32))
    d = ImageDraw.Draw(img)
    acc = ACCENTS[i % len(ACCENTS)]
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(11 + 10 * t), int(18 + 14 * t), int(32 + 26 * t)))
    d.rectangle([0, 0, W, 12], fill=acc)
    title = safe(g['title'])
    size = 96
    while size > 44:
        f = ImageFont.truetype(FONT_B, size)
        if d.textlength(title, font=f) <= W - 140:
            break
        size -= 6
    f = ImageFont.truetype(FONT_B, size)
    d.text((W / 2, H / 2 - 40), title, font=f, fill=(232, 238, 252), anchor='mm', direction='rtl', language='ar')
    fs = ImageFont.truetype(FONT_R, 40)
    d.text((W / 2, H / 2 + 70), 'العب من غير تحميل', font=fs, fill=(143, 163, 200), anchor='mm', direction='rtl', language='ar')
    fb = ImageFont.truetype(FONT_B, 34)
    d.text((W / 2, H - 70), 'استوديو مزمز', font=fb, fill=acc, anchor='mm', direction='rtl', language='ar')
    img.save(os.path.join(BASE, 'og', g['slug'] + '.png'), 'PNG', optimize=True)
print('og images', len(man))
