# Ritagli 40x40 del viso degli allenatori per i nodi della mappa (img/volti) e sfondi già sfocati in miniatura (img/sfocati).
# Lo sfondo della pagina usa le miniature: ingrandite restano morbide e il telefono non deve calcolare la sfocatura.
# Uso: python3 tools/volti.py   (serve Pillow; dopo tools/scarica-grafica.mjs)
import os
from PIL import Image, ImageFilter
D, U, L = 'img/sprites/trainers', 'img/volti', 40
os.makedirs(U, exist_ok=True)
for f in sorted(os.listdir(D)):
    im = Image.open(f'{D}/{f}').convert('RGBA'); a = im.split()[3].point(lambda v: 255 if v > 40 else 0)
    x0, y0, x1, y1 = a.getbbox()
    # il viso sta nella parte alta: centro di massa dei primi 26 pixel, con le file quasi vuote (cappelli, mani alzate) scartate
    px, righe = a.load(), []
    for y in range(y0, y1):
        r = [x for x in range(x0, x1) if px[x, y]]
        if len(r) >= 7: righe.append((y, r))
    alto = righe[0][0]; xs = sorted(x for y, r in righe if y < alto + 26 for x in r); cx = xs[len(xs) // 2]
    out = Image.new('RGBA', (L, L)); q = im.crop((cx - L // 2, alto - 4, cx + L // 2, alto - 4 + L)); out.paste(q, (0, 0)); out.save(f'{U}/{f}', optimize=True)
print(len(os.listdir(U)), 'volti')
D, U = 'img/sprites/gen6bgs', 'img/sfocati'
os.makedirs(U, exist_ok=True)
for f in sorted(os.listdir(D)):
    im = Image.open(f'{D}/{f}').convert('RGB'); im = im.resize((160, round(im.height * 160 / im.width)), Image.LANCZOS)
    im.filter(ImageFilter.GaussianBlur(1.6)).save(f'{U}/{f}', quality=82, optimize=True)
print(len(os.listdir(U)), 'sfondi')
