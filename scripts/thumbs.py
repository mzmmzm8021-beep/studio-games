import json, os
from PIL import Image

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
man = json.load(open(os.path.join(BASE, 'og-manifest.json'), encoding='utf-8'))
out_dir = os.path.join(BASE, 'thumb')
os.makedirs(out_dir, exist_ok=True)

W, H = 600, 315
made = 0
for g in man:
    src = os.path.join(BASE, 'og', g['slug'] + '.png')
    if not os.path.exists(src):
        src = os.path.join(BASE, 'og', '_default.png')
    if not os.path.exists(src):
        continue
    img = Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS)
    img.save(os.path.join(out_dir, g['slug'] + '.jpg'), 'JPEG', quality=82, optimize=True, progressive=True)
    made += 1
print('thumbs', made)

# نسخة افتراضية — عشان أي لعبة جديدة ما يبقاش كارتها بصورة مكسورة لو التوليد اتأخر
default_src = os.path.join(BASE, 'og', '_default.png')
if os.path.exists(default_src):
    Image.open(default_src).convert('RGB').resize((W, H), Image.LANCZOS).save(
        os.path.join(out_dir, '_default.jpg'), 'JPEG', quality=82, optimize=True, progressive=True)
    print('default thumb ok')
