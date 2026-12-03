#!/usr/bin/env python3
"""The game's icons, cut from its own title (assets/ui/title.webp): the spade-hearted A on an ember-lit disc.
   python3 tools/icon.py        (needs Pillow)
Writes assets/ui/favicon.ico (16/32/48), icon-180.png (apple-touch), icon-192.png, icon-512.png (manifest) and
share.png (1200 x 630, for link previews)."""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

UI = Path(__file__).resolve().parents[1] / 'assets/ui'
title = Image.open(UI / 'title.webp').convert('RGBA')

# The A of ACES, in the title's pixels: the cut runs down the gap between the A and the C, then runs on down the right leg's
# outer edge and back along under the baseline swash, so the leg ends in a pointed foot. The left tail is kept whole.
CUT = [(0, 50), (187, 50), (186, 120), (187, 186), (188, 212), (200, 242), (252, 310), (180, 302), (176, 420), (0, 420)]
SPADE_X = 141.7  # the spade's upright, in the title's pixels: the A is centred on it, not on its long left tail

def the_a():
    m = Image.new('L', title.size); ImageDraw.Draw(m).polygon(CUT, fill=255)
    g = title.copy(); g.putalpha(ImageChops.multiply(title.getchannel('A'), m.filter(ImageFilter.GaussianBlur(1))))
    box = g.getchannel('A').point(lambda v: 255 if v > 96 else 0).getbbox()  # trimmed to the solid letter
    return g.crop(box), (SPADE_X - box[0]) / (box[2] - box[0])

A, AXIS = the_a()

def ember_disc(W, H, cx, cy, r, ring=True):
    S = Image.new('RGBA', (W, H), (10, 8, 16, 255))
    glow = Image.new('L', (W, H)); ImageDraw.Draw(glow).ellipse((cx - r * .7, cy - r * .7, cx + r * .7, cy + r * .7), fill=255)
    glow = glow.filter(ImageFilter.GaussianBlur(r * .32))
    ember = Image.new('RGBA', (W, H), (150, 52, 14, 255)); ember.putalpha(glow.point(lambda v: int(v * .55)))
    S.alpha_composite(ember)
    if not ring: return S
    ring = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(ring).ellipse((cx - r, cy - r, cx + r, cy + r), outline=(130, 52, 20, 255), width=max(2, int(r * .027)))
    S.alpha_composite(ring.filter(ImageFilter.GaussianBlur(r * .025))); S.alpha_composite(ring)
    return S

def put_a(S, height, cx, cy):
    w, h = A.size; sc = height / h; g = A.resize((int(w * sc), int(h * sc)), Image.LANCZOS)
    sh = Image.new('RGBA', g.size, (0, 0, 0, 0)); sh.putalpha(g.getchannel('A').filter(ImageFilter.GaussianBlur(height * .018)).point(lambda v: int(v * .8)))
    x, y = round(cx - g.width * AXIS), round(cy - g.height / 2)
    S.alpha_composite(sh, (x + int(height * .012), y + int(height * .018))); S.alpha_composite(g, (x, y))

def icon(N, small=False):
    """small: a tab's favicon, where the ring would only blur: no ring, a bigger A."""
    S = N * 4; im = ember_disc(S, S, S / 2, S / 2, S * .44, ring=not small)
    put_a(im, S * (.92 if small else .64), S / 2, S / 2)
    return im.resize((N, N), Image.LANCZOS).convert('RGB')

big = icon(512); big.save(UI / 'icon-512.png', optimize=True)
icon(192).save(UI / 'icon-192.png', optimize=True); icon(180).save(UI / 'icon-180.png', optimize=True)
icon(64, small=True).save(UI / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])

# link preview: the whole title over the ember
W, H = 1200, 630; share = ember_disc(W, H, W / 2, H / 2, 560, ring=False)
t = title.resize((1080, int(title.height * 1080 / title.width)), Image.LANCZOS)
sh = Image.new('RGBA', t.size, (0, 0, 0, 0)); sh.putalpha(t.getchannel('A').filter(ImageFilter.GaussianBlur(10)))
share.alpha_composite(sh, ((W - t.width) // 2 + 6, (H - t.height) // 2 + 10)); share.alpha_composite(t, ((W - t.width) // 2, (H - t.height) // 2))
share.convert('RGB').save(UI / 'share.png', optimize=True)
print('icons written to', UI)
