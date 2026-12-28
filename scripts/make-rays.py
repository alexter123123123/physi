"""Draws the light rays behind the window after a perfect win. Run: python3 scripts/make-rays.py (needs Pillow)"""
import math, os
from PIL import Image, ImageDraw
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'menu', 'rays.png')
SIZE, SOFT, RAYS = 560, 3, 16
n = SIZE * SOFT
mask = Image.new('L', (n, n), 0)
draw = ImageDraw.Draw(mask)
mid = n / 2
for i in range(RAYS):
    a, b = [(i + k) / RAYS * 2 * math.pi for k in (-.25, .25)]
    draw.polygon([(mid, mid)] + [(mid + math.cos(t) * n, mid + math.sin(t) * n) for t in (a, b)], fill=255)
mask = mask.resize((SIZE, SIZE), Image.LANCZOS)
out = Image.new('RGBA', (SIZE, SIZE), (255, 211, 110, 0))
fade = Image.new('L', (SIZE, SIZE))
fade.putdata([int(210 * max(0, 1 - math.hypot(x - SIZE / 2, y - SIZE / 2) / (SIZE / 2)) ** .8) for y in range(SIZE) for x in range(SIZE)])
out.putalpha(Image.composite(fade, Image.new('L', (SIZE, SIZE), 0), mask))
out.save(OUT, optimize=True)
