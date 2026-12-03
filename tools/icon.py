#!/usr/bin/env python3
"""The game's icons, cut from its own title (assets/ui/title.webp): the spade-hearted A in a bronze ring.
   python3 tools/icon.py        (needs Pillow and numpy)
Writes assets/ui/favicon.ico (16/32/48), icon-180.png (apple-touch), icon-192.png, icon-512.png (manifest) and
share.png (1200 x 630, for link previews)."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

UI = Path(__file__).resolve().parents[1] / 'assets/ui'
title = Image.open(UI / 'title.webp').convert('RGBA')
AL = np.array(title.getchannel('A')).astype(int)
K = 4                     # the A is cut at four times the title's size, so its new edges come out smooth
BOX = (0, 40, 290, 400)   # the title's corner that holds the A (its tail runs down past the word)

# The cut, in the title's pixels. Down the right the A's leg is parted from the C by a hairline seam, so the cut keeps
# to that seam and the leg keeps its own edge. Where the leg meets the swash that runs on under the word, the swash is
# cut off into a pointed foot: down from INTO to TIP, continuing the leg's line, and back along the swash's underside
# to HEEL.
INTO, TIP, HEEL = (232.2, 282), (250.6, 307), (205, 307.5)
SPADE_X = 141.7           # the spade's upright: the A is centred on it, not on its long left tail
CHAMFER = 3.2             # the new cut faces' bevel, in the title's pixels

def seam():
    """Where the leg ends and the C begins, row by row: the middle of the clear gap between them, or the hairline."""
    pts = []
    for y in range(170, 266, 4):
        x = 165
        while AL[y, x] >= 128: x += 1
        s = x
        while x < 260 and AL[y, x] < 128: x += 1
        pts.append(((s + x) / 2 if x - s > 2 else s + .5, y))
    return pts

def the_a():
    cut = [(0, 40), (187, 40), (186, 120)] + seam() + [TIP, HEEL, (195, 330), (120, 330), (60, 400), (0, 400)]
    g = title.crop(BOX); g = g.resize((g.width * K, g.height * K), Image.LANCZOS)
    m = Image.new('L', g.size); ImageDraw.Draw(m).polygon([((x - BOX[0]) * K, (y - BOX[1]) * K) for x, y in cut], fill=255)
    alpha = np.array(g.getchannel('A')).astype(float) / 255 * np.array(m.filter(ImageFilter.GaussianBlur(K * .3))) / 255
    # the foot's two new faces get a chamfer, shadowed and warm, with a glowing crease where it meets the face;
    # each fades in from where its cut leaves the letter's own edge
    yy, xx = np.mgrid[0:alpha.shape[0], 0:alpha.shape[1]]; X = BOX[0] + (xx + .5) / K; Y = BOX[1] + (yy + .5) / K
    def face(a, b, ramp):
        vx, vy = b[0] - a[0], b[1] - a[1]; n = np.hypot(vx, vy)
        t = np.clip(((X - a[0]) * vx + (Y - a[1]) * vy) / n, 0, n)
        w = np.clip(t / ramp, 0, 1)
        return np.hypot(X - a[0] - vx * t / n, Y - a[1] - vy * t / n), w * w * (3 - 2 * w)
    d1, w1 = face(INTO, TIP, 5); d2, w2 = face(HEEL, TIP, 10)
    d = np.minimum(d1, d2); w = np.where(d1 < d2, w1, w2)
    t = np.clip(d / CHAMFER, 0, 1); s = t * t * (3 - 2 * t)
    dim = 1 - w * (1 - s) * .58
    tint = 1 - (1 - np.array([1, .85, .7])) * (w * (1 - s))[..., None]
    crease = (w * np.exp(-((d - CHAMFER) / .45) ** 2) * .6)[..., None] * np.array([255, 150, 55])
    rgb = np.clip(np.array(g.convert('RGB')).astype(float) * dim[..., None] * tint + crease, 0, 255)
    a = Image.fromarray(np.dstack([rgb, alpha * 255]).astype('uint8'), 'RGBA')
    box = a.getchannel('A').point(lambda v: 255 if v > 96 else 0).getbbox()   # trimmed to the solid letter
    return a.crop(box), ((SPADE_X - BOX[0]) * K - box[0]) / (box[2] - box[0])

A, AXIS = the_a()

def backdrop(W, H, cx, cy, r, ring=True):
    """Night black, an ember glow behind the letter and, for the larger icons, a hammered bronze ring."""
    S = Image.new('RGBA', (W, H), (10, 8, 14, 255))
    glow = Image.new('L', (W, H)); ImageDraw.Draw(glow).ellipse((cx - r * .62, cy - r * .62, cx + r * .62, cy + r * .62), fill=255)
    ember = Image.new('RGBA', (W, H), (156, 52, 14, 255)); ember.putalpha(glow.filter(ImageFilter.GaussianBlur(r * .34)).point(lambda v: int(v * .6)))
    S.alpha_composite(ember)
    if not ring: return S
    yy, xx = np.mgrid[0:H, 0:W]; dx, dy = xx + .5 - cx, yy + .5 - cy; rr = np.hypot(dx, dy)
    half = r * .032; u = (rr - r) / half                                   # across the ring: -1 inner edge, +1 outer
    cov = np.clip((1 - np.abs(u)) * half * .9, 0, 1)                       # antialiased coverage
    h = np.sqrt(np.clip(1 - u * u, 0, 1))                                  # a round bar's profile
    nx, ny = u * dx / np.maximum(rr, 1), u * dy / np.maximum(rr, 1)
    L = np.array([-.45, -.6, .66]); L /= np.linalg.norm(L)                 # lit from above left, as the title is
    lam = np.clip(nx * L[0] + ny * L[1] + h * L[2], 0, 1)
    spec = lam ** 18
    rng = np.random.default_rng(7)
    def noise(step): return np.array(Image.fromarray((rng.random((H // step, W // step)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC)).astype(float) / 255
    hammer = .6 * noise(max(2, int(r * .012))) + .4 * noise(max(2, int(r * .04)))
    iron = np.array([128, 112, 98]) * (.12 + 1.05 * lam[..., None]) * (.7 + .55 * hammer[..., None])
    forge = np.array([230, 110, 30]) * (np.clip(-u, 0, 1) * (1 - lam) * .55)[..., None]    # the inner edge takes the ember's light
    rgb = iron + forge + spec[..., None] * np.array([255, 225, 185]) * .9
    ring_im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), cov * 255]).astype('uint8'), 'RGBA')
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); shadow.putalpha(ring_im.getchannel('A').filter(ImageFilter.GaussianBlur(r * .03)).point(lambda v: int(v * .85)))
    S.alpha_composite(shadow, (int(r * .01), int(r * .02))); S.alpha_composite(ring_im)
    return S

def put_a(S, height, cx, cy):
    g = A.resize((round(A.width * height / A.height), round(height)), Image.LANCZOS)
    x, y = round(cx - g.width * AXIS), round(cy - g.height / 2)
    a = Image.new('L', S.size); a.paste(g.getchannel('A'), (x, y))
    heat = Image.new('RGBA', S.size, (255, 110, 30, 0)); heat.putalpha(a.filter(ImageFilter.GaussianBlur(height * .04)).point(lambda v: int(v * .5)))
    shade = Image.new('RGBA', S.size, (0, 0, 0, 0)); shade.putalpha(a.filter(ImageFilter.GaussianBlur(height * .016)).point(lambda v: int(v * .85)))
    S.alpha_composite(heat); S.alpha_composite(shade, (round(height * .01), round(height * .016))); S.alpha_composite(g, (x, y))

def icon(N, small=False):
    """small: a tab's favicon, where a ring would only blur: no ring, a bigger A."""
    S = N * 4; im = backdrop(S, S, S / 2, S / 2, S * .44, ring=not small)
    put_a(im, S * (.92 if small else .64), S / 2, S / 2)
    return im.resize((N, N), Image.LANCZOS).convert('RGB')

icon(512).save(UI / 'icon-512.png', optimize=True)
icon(192).save(UI / 'icon-192.png', optimize=True); icon(180).save(UI / 'icon-180.png', optimize=True)
icon(64, small=True).save(UI / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])

# link preview: the whole title over the ember
W, H = 1200, 630; share = backdrop(W, H, W / 2, H / 2, 560, ring=False)
t = title.resize((1080, round(title.height * 1080 / title.width)), Image.LANCZOS)
sh = Image.new('RGBA', t.size, (0, 0, 0, 0)); sh.putalpha(t.getchannel('A').filter(ImageFilter.GaussianBlur(10)))
share.alpha_composite(sh, ((W - t.width) // 2 + 6, (H - t.height) // 2 + 10)); share.alpha_composite(t, ((W - t.width) // 2, (H - t.height) // 2))
share.convert('RGB').save(UI / 'share.png', optimize=True)
print('icons written to', UI)
