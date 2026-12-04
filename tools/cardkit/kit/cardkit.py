#!/usr/bin/env python3
"""ACES OF THE HOLLOW: the card-art kit's one tool. Needs Python 3.8+ and Pillow 8.2+ (pip install pillow), nothing else.

  python3 cardkit.py status                what is painted, what is missing, what comes next
  python3 cardkit.py prompt <id|next|all>  the whole prompt for a part, ready to paste into an image tool
  python3 cardkit.py add <image|folder> [id]  put images into parts/ under their proper names (id guessed from the file name)
  python3 cardkit.py build                 lay out the 54 cards into deck/ and draw previews/ (placeholders stand in for missing parts)
  python3 cardkit.py check                 look over parts/ and overrides/ for wrong names, sizes and backgrounds
  python3 cardkit.py pack [--lossless]     check, build, and zip what Claude needs into aces-card-art-return.zip
  python3 cardkit.py templates             redraw templates/ (they ship drawn already)
  python3 cardkit.py export DIR            the game's cards as WebP: DIR/<id>.webp whole, DIR/board/<id>.webp as on the Slab

The painter paints parts (one pip per suit, four ace emblems, twelve court figures, the blank card face, two jokers and
the back); this script lays them out as standard playing cards: rank and suit in two corners, the pips in their standard
patterns, double-ended court cards, a big central ace, JOKER lettered down the jokers' corners."""
import sys, re, json, math, zipfile, hashlib, time, io, random
from pathlib import Path
try:
    from PIL import Image, ImageDraw, ImageFont, ImageChops, ImageFilter
except ImportError:
    sys.exit('cardkit needs Pillow: pip install pillow')

ROOT = Path(__file__).resolve().parent
LANCZOS = getattr(Image, 'Resampling', Image).LANCZOS
EXTS = ('.png', '.webp', '.jpg', '.jpeg')
RETURN_ZIP = 'aces-card-art-return.zip'

L = json.loads((ROOT / 'layout.json').read_text(encoding='utf-8'))
P = json.loads((ROOT / 'parts.json').read_text(encoding='utf-8'))
PART = {p['id']: p for p in P['parts']}
SUITS = L['suits']
SUIT = {s['id']: s for s in SUITS}
# rank key, corner label, name; the game's ranks are 2..14 with J 11, Q 12, K 13, A 14
RANKS = [('a', 'A', 'Ace')] + [(str(n), str(n), n) for n in range(2, 11)] + [('j', 'J', 'Knave'), ('q', 'Q', 'Queen'), ('k', 'K', 'King')]
JOKERS = ['joker_big', 'joker_little']
CARD_IDS = [f"{s['id']}_{r[0]}" for s in SUITS for r in RANKS] + JOKERS

# Standard pip patterns: (column 0 1 2, row 0..1 from top to bottom). Pips below the middle are printed upside down.
PIPS = {
    2: [(1, 0), (1, 1)],
    3: [(1, 0), (1, .5), (1, 1)],
    4: [(0, 0), (2, 0), (0, 1), (2, 1)],
    5: [(0, 0), (2, 0), (1, .5), (0, 1), (2, 1)],
    6: [(0, 0), (2, 0), (0, .5), (2, .5), (0, 1), (2, 1)],
    7: [(0, 0), (2, 0), (1, .25), (0, .5), (2, .5), (0, 1), (2, 1)],
    8: [(0, 0), (2, 0), (1, .25), (0, .5), (2, .5), (1, .75), (0, 1), (2, 1)],
    9: [(0, 0), (2, 0), (0, 1 / 3), (2, 1 / 3), (1, .5), (0, 2 / 3), (2, 2 / 3), (0, 1), (2, 1)],
    10: [(0, 0), (2, 0), (1, 1 / 6), (0, 1 / 3), (2, 1 / 3), (0, 2 / 3), (2, 2 / 3), (1, 5 / 6), (0, 1), (2, 1)],
}

# Symbols as SVG paths: (viewBox size, fill rule, path). The four standard suit symbols, and the game's own sigils
# (from the game's index.html: Blades a sword, Embers a flame, Tides a drop, Graves a tombstone, the Hollow a ringed eye).
GLYPHS = {
    'spade': (100, 'nonzero', 'M50 3C61 21 94 37 92 63C90 80 70 86 56 73C57 83 61 90 69 97H31C39 90 43 83 44 73C30 86 10 80 8 63C6 37 39 21 50 3Z'),
    'heart': (100, 'nonzero', 'M50 93C33 77 4 60 4 33C4 16 16 6 30 6C40 6 47 12 50 21C53 12 60 6 70 6C84 6 96 16 96 33C96 60 67 77 50 93Z'),
    'diamond': (100, 'nonzero', 'M50 2C58 20 71 36 88 50C71 64 58 80 50 98C42 80 29 64 12 50C29 36 42 20 50 2Z'),
    'club': (100, 'nonzero', 'M29 29A21 21 0 1 0 71 29A21 21 0 1 0 29 29ZM6 58A21 21 0 1 0 48 58A21 21 0 1 0 6 58Z'
             'M52 58A21 21 0 1 0 94 58A21 21 0 1 0 52 58ZM38 40H62L60 66H40ZM50 52C51 74 57 87 68 97H32C43 87 49 74 50 52Z'),
    'blades': (24, 'nonzero', 'M12 1 15 5V14H18V16H13.5V20A1.5 1.5 0 1 1 10.5 20V16H6V14H9V5Z'),
    'embers': (24, 'nonzero', 'M12 1C13 6 18.5 8 18.5 14.5A6.5 6.5 0 0 1 5.5 14.5C5.5 11 8 10 8.5 7C10.5 9 11.5 6 12 1Z'),
    'tides': (24, 'nonzero', 'M12 1.5C12 1.5 4.5 10 4.5 15A7.5 7.5 0 0 0 19.5 15C19.5 10 12 1.5 12 1.5Z'),
    'graves': (24, 'evenodd', 'M5.5 22V9A6.5 6.5 0 0 1 18.5 9V22ZM11 6.5V9.5H8.5V11.5H11V18H13V11.5H15.5V9.5H13V6.5Z'),
    'hollow': (24, 'evenodd', 'M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2ZM12 6.5A5.5 5.5 0 1 1 12 17.5A5.5 5.5 0 1 1 12 6.5Z'
               'M12 10A2 2 0 1 0 12 14A2 2 0 1 0 12 10Z'),
}
# where the game sigil sits inside each big suit symbol (fractions of its box), for the placeholder aces
HEART_OF = {'spade': (.5, .47), 'heart': (.5, .4), 'diamond': (.5, .5), 'club': (.5, .43)}


# ----------------------------------------------------------------------------------------------------- small helpers
def rgb(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def mix(c1, c2, t):
    t = max(0.0, min(1.0, t))
    return tuple(round(a + (b - a) * t) for a, b in zip(c1, c2))


def solid(mask, color):
    """A mask (mode L) filled with a colour; the colour's alpha scales the mask."""
    im = Image.new('RGBA', mask.size, color[:3] + (255,))
    a = color[3] if len(color) > 3 else 255
    im.putalpha(mask if a == 255 else mask.point(lambda v: v * a // 255))
    return im


def put(base, im, x, y):
    """Alpha-composite im onto base at (x, y), clipped to base."""
    x, y = int(round(x)), int(round(y))
    if x < 0 or y < 0:
        im = im.crop((max(0, -x), max(0, -y), im.width, im.height)); x, y = max(0, x), max(0, y)
    w, h = min(im.width, base.width - x), min(im.height, base.height - y)
    if w <= 0 or h <= 0:
        return
    if (w, h) != im.size:
        im = im.crop((0, 0, w, h))
    base.alpha_composite(im.convert('RGBA'), (x, y))


def cover(im, w, h, ax=.5, ay=.5):
    """Scale im to cover w x h, then crop; ax, ay say which part to keep (0 left/top, 1 right/bottom)."""
    k = max(w / im.width, h / im.height)
    nw, nh = max(w, round(im.width * k)), max(h, round(im.height * k))
    im = im.resize((nw, nh), LANCZOS)
    x, y = round((nw - w) * ax), round((nh - h) * ay)
    return im.crop((x, y, x + w, y + h))


def contain(im, w, h):
    k = min(w / im.width, h / im.height)
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), LANCZOS)


def padded(mask, f):
    """A mask with room around it (f of its width on every side), so a blur of it is not cut off square."""
    p = round(mask.width * f)
    out = Image.new('L', (mask.width + 2 * p, mask.height + 2 * p), 0)
    out.paste(mask, (p, p))
    return out


def trim(im):
    bb = im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()
    return im.crop(bb) if bb else im


def keyed(im):
    """A picture with its background made transparent. Kept as it is if it has transparency already; otherwise the flat
    background colour is flood-filled away from the edges inward (so white inside the picture stays)."""
    im = im.convert('RGBA')
    if im.getchannel('A').getextrema()[0] < 200:
        return im
    if max(im.size) > 700:
        im = contain(im, 700, 700)
    w, h = im.size
    flat = im.convert('RGB')
    edge = [flat.getpixel((x, y)) for x in range(0, w, max(1, w // 48)) for y in (0, h - 1)]
    edge += [flat.getpixel((x, y)) for y in range(0, h, max(1, h // 48)) for x in (0, w - 1)]
    bg = tuple(sorted(c[i] for c in edge)[len(edge) // 2] for i in range(3))
    mark = (1, 254, 3)
    seeds = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]
    for sx, sy in seeds:
        px = flat.getpixel((sx, sy))
        if px != mark and sum(abs(a - b) for a, b in zip(px, bg)) < 90:
            ImageDraw.floodfill(flat, (sx, sy), mark, thresh=70)
    r, g, b = flat.split()
    hit = ImageChops.multiply(ImageChops.multiply(r.point(lambda v: 255 if v == 1 else 0), g.point(lambda v: 255 if v == 254 else 0)),
                              b.point(lambda v: 255 if v == 3 else 0))
    alpha = ImageChops.invert(hit).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.7))
    im.putalpha(alpha)
    return im


# ----------------------------------------------------------------------------------------------------- symbols and type
NUM = r'[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?'


def _bez(p0, p1, p2, p3, n):
    out = []
    for k in range(1, n + 1):
        t = k / n; u = 1 - t
        out.append((u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0],
                    u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1]))
    return out


def _arc(x1, y1, rx, ry, phi, fa, fs, x2, y2, n):
    """SVG elliptical arc (endpoint form) to points."""
    if rx == 0 or ry == 0 or (x1 == x2 and y1 == y2):
        return [(x2, y2)]
    c, s = math.cos(math.radians(phi)), math.sin(math.radians(phi))
    dx, dy = (x1 - x2) / 2, (y1 - y2) / 2
    xp, yp = c * dx + s * dy, -s * dx + c * dy
    rx, ry = abs(rx), abs(ry)
    lam = xp * xp / (rx * rx) + yp * yp / (ry * ry)
    if lam > 1:
        rx, ry = rx * math.sqrt(lam), ry * math.sqrt(lam)
    num = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp
    den = rx * rx * yp * yp + ry * ry * xp * xp
    co = math.sqrt(max(0.0, num / den)) if den else 0.0
    if fa == fs:
        co = -co
    cxp, cyp = co * rx * yp / ry, -co * ry * xp / rx
    cx, cy = c * cxp - s * cyp + (x1 + x2) / 2, s * cxp + c * cyp + (y1 + y2) / 2
    ang = lambda ux, uy, vx, vy: math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
    t1 = ang(1, 0, (xp - cxp) / rx, (yp - cyp) / ry)
    dt = ang((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry)
    if not fs and dt > 0:
        dt -= 2 * math.pi
    elif fs and dt < 0:
        dt += 2 * math.pi
    m = max(6, int(abs(dt) / (2 * math.pi) * n * 4))
    out = []
    for k in range(1, m + 1):
        t = t1 + dt * k / m
        px, py = rx * math.cos(t), ry * math.sin(t)
        out.append((c * px - s * py + cx, s * px + c * py + cy))
    return out


def flatten(d, n=24):
    """An SVG path (M L H V C A Z, absolute or relative) as a list of polygons."""
    toks = re.findall(r'[A-Za-z]|' + NUM, d)
    subs, cur, i, cmd = [], [], 0, None
    x = y = sx = sy = 0.0

    def take(k):
        nonlocal i
        v = [float(t) for t in toks[i:i + k]]; i += k
        return v
    while i < len(toks):
        if toks[i].isalpha():
            cmd = toks[i]; i += 1
            if cmd in 'Zz':
                if cur:
                    subs.append(cur); cur = []
                x, y = sx, sy
                continue
        rel, C = cmd.islower(), cmd.upper()
        ox, oy = (x, y) if rel else (0.0, 0.0)
        if C == 'M':
            px, py = take(2); x, y = px + ox, py + oy
            if cur:
                subs.append(cur)
            cur, sx, sy = [(x, y)], x, y
            cmd = 'l' if rel else 'L'
        elif C == 'L':
            px, py = take(2); x, y = px + ox, py + oy; cur.append((x, y))
        elif C == 'H':
            x = take(1)[0] + ox; cur.append((x, y))
        elif C == 'V':
            y = take(1)[0] + oy; cur.append((x, y))
        elif C == 'C':
            a = take(6)
            p3 = (a[4] + ox, a[5] + oy)
            cur += _bez((x, y), (a[0] + ox, a[1] + oy), (a[2] + ox, a[3] + oy), p3, n); x, y = p3
        elif C == 'A':
            rx, ry, ph, fa, fs, px, py = take(7)
            cur += _arc(x, y, rx, ry, ph, int(fa), int(fs), px + ox, py + oy, n); x, y = px + ox, py + oy
        else:
            raise ValueError('path command not handled: ' + cmd)
    if cur:
        subs.append(cur)
    return subs


_GC = {}


def glyph(name, w, h=None):
    """A symbol's mask (mode L) fitted inside w x h and cropped to the shape."""
    h = h or w
    key = (name, int(w), int(h))
    if key not in _GC:
        _, rule, d = GLYPHS[name]
        subs = flatten(d)
        xs = [p[0] for s in subs for p in s]; ys = [p[1] for s in subs for p in s]
        x0, y0 = min(xs), min(ys)
        k = min(w / (max(xs) - x0), h / (max(ys) - y0))
        W, H = max(1, round((max(xs) - x0) * k)), max(1, round((max(ys) - y0) * k))
        ss, big = 4, None
        for s in subs:
            m = Image.new('1', (W * ss, H * ss), 0)
            ImageDraw.Draw(m).polygon([((px - x0) * k * ss, (py - y0) * k * ss) for px, py in s], fill=1)
            big = m if big is None else (ImageChops.logical_xor(big, m) if rule == 'evenodd' else ImageChops.logical_or(big, m))
        _GC[key] = big.convert('L').resize((W, H), LANCZOS)
    return _GC[key]


_FC, CAP = {}, {}


def font(kind, px):
    key = (kind, int(px))
    if key not in _FC:
        _FC[key] = ImageFont.truetype(str(ROOT / 'fonts' / ('Cinzel-Black.ttf' if kind == 'black' else 'Cinzel-Bold.ttf')), max(1, int(px)))
    return _FC[key]


def cap_ratio(kind):
    if kind not in CAP:
        b = font(kind, 1000).getbbox('H', anchor='ls')
        CAP[kind] = (b[3] - b[1]) / 1000
    return CAP[kind]


def text_mask(s, cap, kind='black', track=0.0):
    """Text as a mask whose capitals are `cap` px tall. Returns (mask, baseline y within the mask)."""
    size = max(4, cap / cap_ratio(kind))
    f = font(kind, size)
    xs, x = [], 0.0
    for ch in s:
        xs.append(x); x += f.getlength(ch) + track * size
    m = Image.new('L', (int(x + size * .6) + 4, int(size * 1.8)), 0)
    d, base = ImageDraw.Draw(m), int(size * 1.3)
    for ch, cx in zip(s, xs):
        d.text((cx + size * .2, base), ch, font=f, fill=255, anchor='ls')
    bb = m.getbbox() or (0, 0, 1, 1)
    return m.crop(bb), base - bb[1]


def label(img, text, px, xy, fill, kind='bold', anchor='mm'):
    d = ImageDraw.Draw(img)
    d.text(xy, text, font=font(kind, px), fill=fill, anchor=anchor)


# ----------------------------------------------------------------------------------------------------- parts on disk
def part_file(pid, folder='parts'):
    d = ROOT / folder
    if not d.is_dir():
        return None
    hits = [p for p in d.iterdir() if p.is_file() and p.suffix.lower() in EXTS and p.stem.lower() == pid.lower()]
    hits.sort(key=lambda p: EXTS.index(p.suffix.lower()))
    return hits[0] if hits else None


_PC = {}


def load_part(pid, folder='parts', key=False):
    f = part_file(pid, folder)
    if not f:
        return None
    k = (str(f), key)
    if k not in _PC:
        im = Image.open(f)
        im.load()
        im = im.convert('RGBA')
        _PC[k] = trim(keyed(im)) if key else im
    return _PC[k]


# ----------------------------------------------------------------------------------------------------- the deck
class Deck:
    def __init__(self, width=None, height=None):
        self.W = int(width or L['card']['width'])
        self.H = int(height or round(self.W * L['card']['height'] / L['card']['width']))
        self.placeholders = set()

    def X(self, f):
        return f * self.W

    def Y(self, f):
        return f * self.H

    # ---- grounds
    def paper(self):
        W, H = self.W, self.H
        im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im)
        a, b, c = rgb('#f6ecd2'), rgb('#e9dbb8'), rgb('#d6c397')
        for y in range(H):
            t = y / (H - 1)
            d.line([(0, y), (W, y)], fill=mix(a, b, t / .6) if t < .6 else mix(b, c, (t - .6) / .4))
        e, lw = self.X(.022), max(1, round(self.X(.004)))
        d.rounded_rectangle([e, e, W - 1 - e, H - 1 - e], radius=self.X(.03), outline=rgb('#8a7448'), width=lw)
        return im

    def face(self, suit):
        art = load_part(f'face_frame_{suit}') or load_part('face_frame')
        if art is None:
            self.placeholders.add('face_frame')
            return self.paper()
        return cover(art, self.W, self.H)

    def dark(self, top='#2b2433', bottom='#15111b', gold='#8a6d33'):
        W, H = self.W, self.H
        im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im)
        for y in range(H):
            d.line([(0, y), (W, y)], fill=mix(rgb(top), rgb(bottom), y / (H - 1)))
        glow = Image.radial_gradient('L').resize((W, W), LANCZOS).point(lambda v: max(0, 150 - v))
        put(im, solid(glow, (140, 90, 255, 150)), 0, (H - W) / 2)
        e = self.X(.03)
        d.rounded_rectangle([e, e, W - 1 - e, H - 1 - e], radius=self.X(.025), outline=rgb(gold), width=max(1, round(self.X(.004))))
        return im

    # ---- symbols
    def pip(self, suit, w, h=None, style=None):
        """One pip of a suit fitted in w x h: the painted one if there is one (and the style allows), else the flat symbol."""
        h = h or round(w * 1.15)
        S = SUIT[suit]
        style = style or L['pips']['style']
        if style == 'painted':
            art = load_part(f'pip_{suit}', key=True)
            if art is not None:
                return contain(art, w, h)
            self.placeholders.add(f'pip_{suit}')
        return solid(glyph(S['symbol'], w, h), rgb(S['color']))

    def index(self, suit, text):
        """The corner index: rank, the standard suit symbol under it, and the game's own suit sigil under that."""
        S, I, col = SUIT[suit], L['index'], rgb(SUIT[suit]['color'])
        cw = round(self.X(I['column']))
        rank, base = text_mask(text, self.Y(I['rank_cap']), 'black', -.07 if len(text) > 1 else 0)
        if rank.width > cw:
            rank = rank.resize((cw, rank.height), LANCZOS)
        sym = self.pip(suit, round(self.X(I['symbol'])), style=I['symbol_style'])
        emb = solid(glyph(S['emblem'], round(self.X(I['emblem']))), col) if I['show_emblem'] else None
        gap = self.Y(I['gap'])
        ys = max(base + gap, rank.height + gap * .3)
        ye = ys + sym.height + gap
        st = Image.new('RGBA', (cw, int(ye + (emb.height if emb else -gap)) + 2), (0, 0, 0, 0))
        put(st, solid(rank, col), (cw - rank.width) / 2, 0)
        put(st, sym, (cw - sym.width) / 2, ys)
        if emb:
            put(st, emb, (cw - emb.width) / 2, ye)
        return st

    def corners(self, card, stamp):
        I = L['index']
        x, y = self.X(I['left']), self.Y(I['top'])
        put(card, stamp, x, y)
        put(card, stamp.rotate(180), self.W - x - stamp.width, self.H - y - stamp.height)

    # ---- the cards
    def numbered(self, card, suit, n):
        Pp = L['pips']
        w = round(self.X(Pp['size']))
        pip = self.pip(suit, w)
        flip = pip.rotate(180)
        for col, row in PIPS[n]:
            cx = self.X(Pp['columns'][col])
            cy = self.Y(Pp['top'] + (Pp['bottom'] - Pp['top']) * row)
            im = flip if row > .5 else pip
            put(card, im, cx - im.width / 2, cy - im.height / 2)

    def ace(self, card, suit):
        S, size = SUIT[suit], self.X(L['ace']['size'])
        art = load_part(f'ace_{suit}', key=True)
        if art is not None:
            im = contain(art, round(size), round(size * 1.2))
        else:
            self.placeholders.add(f'ace_{suit}')
            m = glyph(S['symbol'], round(size), round(size * 1.15))
            im = solid(m, rgb(S['color']))
            e = solid(glyph(S['emblem'], round(m.width * .34)), rgb('#f1e6c8'))
            fx, fy = HEART_OF[S['symbol']]
            put(im, e, m.width * fx - e.width / 2, m.height * fy - e.height / 2)
        put(card, im, (self.W - im.width) / 2, (self.H - im.height) / 2)

    def court_placeholder(self, suit, rk, w, h):
        S, col = SUIT[suit], rgb(SUIT[suit]['color'])
        im = Image.new('RGBA', (w, h), mix(rgb('#efe3c6'), col, .14))
        big, _ = text_mask(rk.upper(), h * .5, 'black')
        put(im, solid(big, col[:3] + (45,)), (w - big.width) / 2, h * .12)
        name = {'j': 'Knave', 'q': 'Queen', 'k': 'King'}[rk]
        label(im, f'{name} of', h * .075, (w / 2, h * .74), col)
        label(im, S['name'], h * .1, (w / 2, h * .85), col)
        return im

    def court(self, card, suit, rk):
        C, S = L['court'], SUIT[suit]
        col = rgb(S['color'])
        x0, x1, y0, y1 = round(self.X(C['left'])), round(self.X(C['right'])), round(self.Y(C['top'])), round(self.Y(C['bottom']))
        pw, ph = x1 - x0, y1 - y0
        art = load_part(f'court_{suit}_{rk}')
        if art is None:
            self.placeholders.add(f'court_{suit}_{rk}')
        if C['style'] == 'double':
            hh = ph // 2
            top = cover(art, pw, hh, .5, 1.0) if art is not None else self.court_placeholder(suit, rk, pw, hh)
            panel = Image.new('RGBA', (pw, ph), (0, 0, 0, 0))
            panel.paste(top, (0, 0)); panel.paste(top.rotate(180), (0, ph - hh))
        else:
            panel = cover(art, pw, ph, .5, .3) if art is not None else self.court_placeholder(suit, rk, pw, ph)
        if art is not None:
            # a painted portrait has its own parchment ground: fade it into the card's stock, clear of the index corners,
            # with no frame around it
            half = Image.new('L', (pw, ph // 2))
            ImageDraw.Draw(half).ellipse((pw * .065, ph * .018, pw * .935, ph * .82), fill=255)
            half = half.filter(ImageFilter.GaussianBlur(max(1, pw * .045)))
            mask = Image.new('L', panel.size)
            mask.paste(half, (0, 0)); mask.paste(half.rotate(180), (0, ph - half.height))
            panel.putalpha(ImageChops.multiply(panel.getchannel('A'), mask))
            put(card, panel, x0, y0)
            return
        put(card, panel, x0, y0)
        d = ImageDraw.Draw(card)
        if C['style'] == 'double':
            d.line([(x0, y0 + ph // 2), (x1, y0 + ph // 2)], fill=col, width=max(1, round(self.X(.004))))
        gi = round(self.X(.011))
        d.rectangle([x0 + gi, y0 + gi, x1 - 1 - gi, y1 - 1 - gi], outline=rgb(C['gold']), width=max(1, round(self.X(.0025))))
        d.rectangle([x0, y0, x1 - 1, y1 - 1], outline=col, width=max(1, round(self.X(.006))))
        s, m = round(self.X(C['pip'])), self.X(C['pip_inset']) + gi
        pip = self.pip(suit, s)
        put(card, pip, x0 + m, y0 + m)
        put(card, pip.rotate(180), x1 - m - pip.width, y1 - m - pip.height)

    def suited(self, suit, rk, text):
        card = self.face(suit)
        if rk == 'a':
            self.ace(card, suit)
        elif rk in 'jqk':
            self.court(card, suit, rk)
        else:
            self.numbered(card, suit, int(rk))
        self.corners(card, self.index(suit, text))
        return card

    def joker(self, which):
        J, big = L['joker'], which == 'joker_big'
        art = load_part(which)
        if art is not None:
            card = cover(art, self.W, self.H)
        else:
            self.placeholders.add(which)
            card = self.joker_ground(big)
            label(card, 'the Hollow Jester', self.X(.05), (self.W / 2, self.H * .7), rgb('#cdbfe9'))
        # JOKER down the corners, as on a standard deck's jokers, with the Hollow sigil under it
        col = rgb(J['big_color'] if big else J['little_color'])
        cw = round(self.X(L['index']['column']))
        letters = [text_mask(ch, self.Y(J['cap']), 'black')[0] for ch in J['label']]
        letters = [m if m.width <= cw else m.resize((cw, m.height), LANCZOS) for m in letters]
        emb = glyph('hollow', round(self.X(J['emblem']))) if J.get('emblem') else None
        gap = self.Y(J['gap'])
        hgt = sum(m.height for m in letters) + gap * len(letters) + (emb.height if emb else 0)
        st = Image.new('RGBA', (cw, int(hgt) + 2), (0, 0, 0, 0))
        y = 0
        for m in letters:
            put(st, solid(m, col), (cw - m.width) / 2, y); y += m.height + gap
        if emb:
            put(st, solid(emb, col), (cw - emb.width) / 2, y)
        shadow = solid(st.getchannel('A').filter(ImageFilter.GaussianBlur(self.X(.006))), (0, 0, 0, 200))
        for im in (shadow, st):
            self.corners(card, im)
        return card

    def joker_ground(self, big):
        """The placeholder joker: a dark card with the Hollow sigil glowing in the middle."""
        card = self.dark() if big else self.dark('#24212b', '#121016', '#7d7a86')
        m = glyph('hollow', round(min(self.X(.42), self.Y(.3))))
        glow = solid(padded(m, .4), (200, 170, 255, 255)).filter(ImageFilter.GaussianBlur(self.X(.03)))
        put(card, glow, (self.W - glow.width) / 2, (self.H - glow.height) / 2)
        put(card, solid(m, rgb('#d9c7ff') if big else rgb('#cfc8dc')), (self.W - m.width) / 2, (self.H - m.height) / 2)
        return card

    def back(self, pid='back'):
        art = load_part(pid)
        if art is None:
            if pid != 'back':
                return None
            self.placeholders.add('back')
            card = self.dark('#1d1820', '#100d12', '#b8892f')
            d = ImageDraw.Draw(card)
            step = self.X(.07)
            for k in range(-30, 40):
                d.line([(k * step, 0), (k * step + self.H, self.H)], fill=(40, 32, 44, 255), width=1)
                d.line([(k * step, 0), (k * step - self.H, self.H)], fill=(40, 32, 44, 255), width=1)
            e = self.X(.055)
            d.rounded_rectangle([e, e, self.W - 1 - e, self.H - 1 - e], radius=self.X(.03), outline=rgb('#b8892f'), width=max(1, round(self.X(.006))))
            r = self.X(.22)
            d.ellipse([self.W / 2 - r, self.H / 2 - r, self.W / 2 + r, self.H / 2 + r], fill=rgb('#17131a'), outline=rgb('#b8892f'), width=max(1, round(self.X(.006))))
            m = glyph('hollow', round(r * 1.2))
            put(card, solid(m, rgb('#c9a24a')), (self.W - m.width) / 2, (self.H - m.height) / 2)
        else:
            card = cover(art, self.W, self.H)
        if L['back']['force_symmetry']:
            top = card.crop((0, 0, self.W, self.H // 2))
            card.paste(top.rotate(180), (0, self.H - self.H // 2))
        return card

    def finish(self, im):
        """Round the corners and draw the card's edge."""
        im = im.convert('RGBA')
        W, H = im.size
        r = round(L['card']['corner_radius'] * W)
        e = round(L['card']['edge'] * W)
        if e:
            ImageDraw.Draw(im).rounded_rectangle([e / 2, e / 2, W - 1 - e / 2, H - 1 - e / 2], radius=r, outline=rgb(L['card']['edge_color']), width=e)
        m = Image.new('L', (W * 2, H * 2), 0)
        ImageDraw.Draw(m).rounded_rectangle([0, 0, W * 2 - 1, H * 2 - 1], radius=r * 2, fill=255)
        im.putalpha(ImageChops.multiply(im.getchannel('A'), m.resize((W, H), LANCZOS)))
        return im

    def card(self, cid):
        """One finished card by id (blades_a, tides_10, graves_k, joker_big, back, back_road ...): an override if there is one."""
        ov = load_part(cid, 'overrides')
        if ov is not None:
            return self.finish(cover(ov, self.W, self.H))
        if cid in JOKERS:
            return self.finish(self.joker(cid))
        if cid.startswith('back'):
            b = self.back(cid)
            return self.finish(b) if b is not None else None
        suit, rk = cid.split('_')
        return self.finish(self.suited(suit, rk, dict((r[0], r[1]) for r in RANKS)[rk]))

    def board(self, cid):
        """The same card as the game shows it on the Slab and in the foe's hand, where it is about 55 px wide: a plain white
        playing card, red or black, with a jumbo rank, a small pip beside it and one big pip (a crown on a court card)
        below. Build with a Deck whose width and height are the Slab card's."""
        B, W, H = {**BOARD, **L.get('board', {})}, self.W, self.H
        if cid in JOKERS:
            art = load_part(cid)
            if art is None:
                self.placeholders.add(cid)
                return self.finish(self.joker_ground(cid == 'joker_big'))
            card = cover(art, W, H, .5, .45)
            m = glyph('hollow', round(W * B['sigil']))
            sh = padded(m, .3)
            put(card, solid(sh.filter(ImageFilter.GaussianBlur(W * .02)), (0, 0, 0, 230)), W * B['left'] - (sh.width - m.width) / 2, H * B['top'] - (sh.height - m.height) / 2)
            put(card, solid(m, rgb('#d9c7ff')), W * B['left'], H * B['top'])
            return self.finish(card)
        # a plain playing card: white face, the rank at the upper left and a small pip at the upper right, both in the
        # suit's ink (red or black), and one big pip in the middle below them; a court card wears a crown there instead
        suit, rk = cid.split('_')
        S = SUIT[suit]; col = rgb(B['ink'][suit])
        card = Image.new('RGBA', (W, H), rgb(B['face']))
        rank, _ = text_mask(dict((r[0], r[1]) for r in RANKS)[rk], H * B['rank_cap'], 'black', -.07 if rk == '10' else 0)
        if rank.width > W * B['rank_w']:
            rank = rank.resize((round(W * B['rank_w']), rank.height), LANCZOS)
        put(card, solid(rank, col), W * B['left'], H * B['top'])
        sm = solid(glyph(S['symbol'], round(W * B['sigil']), round(W * B['sigil'] * 1.1)), col)
        put(card, sm, W * (1 - B['right']) - sm.width, H * B['top'])
        bw = round(W * B['pip'])
        court = load_part(f'court_{suit}_{rk}') if rk in 'jqk' else None
        if court is not None:
            big = self.medallion(court, suit, rk, round(W * B['medal']))
        elif rk in 'jqk':
            big = solid(crown(rk, round(W * B['crown'])), col)
        else:
            a = load_part(f'ace_{suit}', key=True) if rk == 'a' else None
            big = contain(a, bw, round(bw * 1.15)) if a is not None else solid(glyph(S['symbol'], bw, round(bw * 1.15)), col)
        put(card, big, (W - big.width) / 2, H * (B['mid'] + (.025 if court is not None else 0)) - big.height / 2)
        return self.finish(card)


# where a court's head goes in its suit's shape on the Slab's card: its middle (x, y as fractions of the shape) and how
# tall it stands against the shape, crown to chin
MEDAL = {'blades': (.5, .45, .4), 'embers': (.5, .43, .56), 'tides': (.5, .5, .5), 'graves': (.5, .31, .5)}


def _medallion(self, court, suit, rk, w):
    """A court figure for the Slab's small card, set in a frame of its suit's shape as an ace's emblem is: a dark metal
    rim, a thin gold line inside it, and the portrait's head and shoulders within. MEDAL says where the face sits in the
    shape (x, y as fractions of it) and how wide the whole portrait is against it."""
    S = SUIT[suit]
    m = glyph(S['symbol'], round(w * 1.2), round(w * 1.12))             # as tall as the others, however narrow (a diamond)
    fx, fy, hh = MEDAL[suit]
    cx, y0, y1 = HEAD.get(f'{suit}_{rk}', HEAD['*'])
    face = (cx, (y0 + y1) / 2)
    k = m.height * hh / ((y1 - y0) * court.height)
    art = court.convert('RGB').resize((round(court.width * k), round(court.height * k)), LANCZOS)
    pic = Image.new('RGB', m.size, art.getpixel((2, 2)))
    pic.paste(art, (round(m.width * fx - art.width * face[0]), round(m.height * fy - art.height * face[1])))
    shrink = lambda f: m.filter(ImageFilter.MinFilter(2 * max(1, round(w * f)) + 1)).filter(ImageFilter.GaussianBlur(w * .004))
    rim = mix(rgb(S['color']), (20, 18, 22), .55)
    out = solid(m, rim)
    put(out, solid(shrink(.028), rgb(L['court']['gold'])), 0, 0)
    inner = shrink(.042)
    shade = Image.new('L', m.size, 0)                      # a soft shadow inside the rim, so the picture sits in it
    shade.paste(inner, (0, 0)); shade = ImageChops.subtract(inner, shrink(.075).filter(ImageFilter.GaussianBlur(w * .03)))
    pic = pic.convert('RGBA'); pic.putalpha(inner)
    put(out, pic, 0, 0)
    put(out, solid(shade, (30, 20, 10, 110)), 0, 0)
    return out


# each painted court's head, measured off the painting as fractions of its part: its middle across, the top of its crown
# or hair, and its chin (a long beard is cut short); '*' for one not listed
HEAD = {'*': (.5, .03, .33),
        'blades_j': (.45, .0, .28), 'blades_q': (.53, .01, .30), 'blades_k': (.5, .03, .36),
        'embers_j': (.53, .03, .30), 'embers_q': (.47, .02, .33), 'embers_k': (.53, .03, .36),
        'tides_j': (.47, .02, .33), 'tides_q': (.55, .04, .33), 'tides_k': (.47, .02, .42),
        'graves_j': (.53, .03, .36), 'graves_q': (.5, .02, .35), 'graves_k': (.53, .03, .38)}
Deck.medallion = _medallion


def crown(rk, w):
    """A court card's crown as a mask (mode L), w wide: five points for a king, three rounded lobes for a queen, a jack's
    plain three-pointed circlet. Drawn large and scaled down."""
    k = 8; Wd, Hd = 100 * k, 84 * k
    m = Image.new('L', (Wd, Hd), 0); d = ImageDraw.Draw(m)
    P = lambda pts: d.polygon([(x * k, y * k) for x, y in pts], fill=255)
    dot = lambda x, y, r: d.ellipse([(x - r) * k, (y - r) * k, (x + r) * k, (y + r) * k], fill=255)
    if rk == 'k':
        P([(8, 62), (2, 18), (24, 40), (36, 8), (50, 36), (64, 8), (76, 40), (98, 18), (92, 62)])
        for x, y in ((2, 14), (36, 5), (64, 5), (98, 14)): dot(x, y, 5)
    elif rk == 'q':
        P([(10, 62), (4, 30), (26, 44), (50, 14), (74, 44), (96, 30), (90, 62)])
        for x, y, r in ((4, 25, 6.5), (50, 9, 8), (96, 25, 6.5), (27, 34, 5), (73, 34, 5)): dot(x, y, r)
    else:
        P([(14, 62), (10, 30), (32, 46), (50, 20), (68, 46), (90, 30), (86, 62)])
        dot(50, 15, 6)
    d.rounded_rectangle([6 * k, 68 * k, 94 * k, 82 * k], radius=4 * k, fill=255)
    m = m.crop(m.getbbox())
    return m.resize((w, max(1, round(m.height * w / m.width))), LANCZOS)


BOARD = {'width': 11.6, 'height': 13, 'rank_cap': .24, 'rank_w': .5, 'left': .07, 'top': .06, 'sigil': .21, 'pip': .5, 'crown': .64, 'medal': .57,
         'right': .08, 'mid': .66, 'face': '#fbfaf6',
         'ink': {'blades': '#17171c', 'embers': '#c8141c', 'tides': '#c8141c', 'graves': '#17171c'}}


# ----------------------------------------------------------------------------------------------------- commands
def all_ids():
    return CARD_IDS + ['back'] + [f'back_{c}' for c in L['chapters']]


def build(args=()):
    width = next((int(a.split('=')[1]) for a in args if a.startswith('--width=')), None)
    out = ROOT / next((a.split('=')[1] for a in args if a.startswith('--out=')), 'deck')
    out.mkdir(parents=True, exist_ok=True)
    D, made = Deck(width), {}
    t0 = time.time()
    for cid in all_ids():
        im = D.card(cid)
        if im is None:
            continue
        im.save(out / f'{cid}.png', optimize=False)
        made[cid] = im
    previews(made, D)
    ph = sorted(D.placeholders)
    print(f'built {len(made)} cards into {out} ({time.time() - t0:.0f}s); previews in previews/')
    if ph:
        print(f'{len(ph)} parts still placeholders: ' + ', '.join(ph))
    return made, D


def export(args):
    """The game's cards: DIR/<id>.webp (whole cards, for the hand) and DIR/board/<id>.webp (as shown on the Slab).
    python3 cardkit.py export DIR [--width=280] [--board=180]"""
    if not args or args[0].startswith('--'):
        sys.exit('usage: python3 cardkit.py export DIR [--width=280] [--board=180]')
    if not _has_webp():
        sys.exit('this Pillow cannot write WebP')
    out = Path(args[0]); (out / 'board').mkdir(parents=True, exist_ok=True)
    opt = lambda k, d: next((int(a.split('=')[1]) for a in args if a.startswith(f'--{k}=')), d)
    B = {**BOARD, **L.get('board', {})}
    full, bw = Deck(opt('width', 280) * 2), opt('board', 180)
    bd = Deck(bw * 2, round(bw * 2 * B['height'] / B['width']))
    n = 0
    for cid in all_ids():
        im = full.card(cid)
        if im is None:
            continue
        im.resize((im.width // 2, im.height // 2), LANCZOS).save(out / f'{cid}.webp', quality=88, method=6); n += 1
        if cid in CARD_IDS:
            im = bd.board(cid)
            im.resize((im.width // 2, im.height // 2), LANCZOS).save(out / 'board' / f'{cid}.webp', quality=88, method=6); n += 1
    ph = sorted(full.placeholders | bd.placeholders)
    print(f'exported {n} images into {out}' + (f'; {len(ph)} parts are placeholders' if ph else ''))


def previews(made, D):
    pv = ROOT / 'previews'; pv.mkdir(exist_ok=True)
    tw = 170; th = round(tw * D.H / D.W); g = 16; m = 36; top = 96
    extra = [c for c in JOKERS + ['back'] + [f'back_{c}' for c in L['chapters']] if c in made]
    rows = 5
    W = m * 2 + 13 * tw + 12 * g
    H = top + rows * (th + g) + 80
    sheet = Image.new('RGBA', (W, H), rgb('#14110f'))
    label(sheet, 'ACES OF THE HOLLOW · the deck', 34, (m, 40), rgb('#f0d9a8'), anchor='lm')
    done = sum(1 for p in P['parts'] if p['required'] and part_file(p['id']))
    need = sum(1 for p in P['parts'] if p['required'])
    label(sheet, f'{done} of {need} required parts painted', 20, (m, 74), rgb('#a8987a'), anchor='lm')
    x = m + 420
    for s in SUITS:
        g_ = glyph(s['symbol'], 22); put(sheet, solid(g_, rgb(s['color'])), x, 74 - g_.height / 2)
        label(sheet, f"{s['name']} = {s['standard']}", 20, (x + 30, 74), mix(rgb(s['color']), (255, 255, 255, 255), .45), anchor='lm')
        x += 250
    thumb = lambda cid: made[cid].resize((tw, th), LANCZOS)
    for si, s in enumerate(SUITS):
        for ri, r in enumerate(RANKS):
            put(sheet, thumb(f"{s['id']}_{r[0]}"), m + ri * (tw + g), top + si * (th + g))
    for k, cid in enumerate(extra):
        put(sheet, thumb(cid), m + k * (tw + g), top + 4 * (th + g))
    miss = sorted(D.placeholders)
    note = ('placeholders (not painted yet): ' + ', '.join(miss)) if miss else 'every part painted'
    lines, cur = [], ''
    for word in note.split(' '):
        if len(cur) + len(word) > 190:
            lines.append(cur); cur = ''
        cur += word + ' '
    lines.append(cur)
    for k, t in enumerate(lines[:3]):
        label(sheet, t, 17, (m, H - 62 + k * 24), rgb('#8f826a'), anchor='lm')
    sheet.convert('RGB').save(pv / 'contact_sheet.jpg', quality=88)

    # true size on a phone (2 px per CSS px): about 55 px wide on the Slab, 70 px in the hand
    S = 2; w = 390 * S
    im = Image.new('RGBA', (w, 640 * S), rgb('#0c0a0d'))
    label(im, 'On a phone, at true size', 15 * S, (w / 2, 22 * S), rgb('#f0d9a8'))
    label(im, 'on the Slab, about 55 px wide', 11 * S, (w / 2, 46 * S), rgb('#a8987a'))
    R = random.Random(7)
    pool = [c for c in CARD_IDS]
    picks = ['blades_a', 'embers_7', 'tides_q', 'graves_10', 'joker_big'] + R.sample(pool, 15)
    cw, chh = 55 * S, round(55 * S * D.H / D.W)
    for k, cid in enumerate(picks):
        put(im, made[cid].resize((cw, chh), LANCZOS), 12 * S + (k % 5) * (cw + 20 * S), 62 * S + (k // 5) * (chh + 8 * S))
    y = 62 * S + 4 * (chh + 8 * S) + 14 * S
    label(im, 'in the hand, about 70 px wide', 11 * S, (w / 2, y), rgb('#a8987a'))
    hw, hh = 70 * S, round(70 * S * D.H / D.W)
    for k, cid in enumerate(['embers_k', 'tides_3', 'graves_j', 'blades_9', 'joker_little']):
        put(im, made[cid].resize((hw, hh), LANCZOS), 8 * S + k * (hw + 5 * S), y + 14 * S)
    im = im.crop((0, 0, w, int(y + 14 * S + hh + 16 * S)))
    im.convert('RGB').save(pv / 'phone_size.png')


def check(quiet=False):
    """Look over parts/ and overrides/. Returns (errors, warnings)."""
    errs, warns, rows = [], [], []
    known = {p['id'].lower() for p in P['parts']}
    for folder, names in (('parts', known), ('overrides', {c.lower() for c in all_ids()})):
        d = ROOT / folder
        if not d.is_dir():
            continue
        seen = {}
        for f in sorted(d.iterdir()):
            if not f.is_file() or f.name.lower() in ('readme.txt', '.ds_store', 'thumbs.db') or f.name.startswith('.'):
                continue
            if f.suffix.lower() not in EXTS:
                warns.append(f'{folder}/{f.name}: not a .png, .webp or .jpg, so it is ignored')
                continue
            if f.stem.lower() not in names:
                warns.append(f'{folder}/{f.name}: no part has this name, so it is ignored (rename it: see PROMPTS.md)')
                continue
            if f.stem.lower() in seen:
                warns.append(f'{folder}/{f.name}: {seen[f.stem.lower()]} has the same name; only one of them is used')
            seen[f.stem.lower()] = f.name
            try:
                im = Image.open(f); im.load()
            except Exception as e:  # noqa: BLE001  any unreadable file is reported, not fatal
                errs.append(f'{folder}/{f.name}: cannot be opened ({e})')
                continue
            w, h = im.size
            if min(w, h) < 512:
                warns.append(f'{folder}/{f.name}: only {w}x{h}; 1024 or more on the short side is wanted')
            if folder == 'parts':
                kind = P['kinds'][PART[f.stem.lower()]['kind']]
                ew, eh = (int(v) for v in kind['size'].split('x'))
                if abs((w / h) / (ew / eh) - 1) > .2:
                    warns.append(f'{folder}/{f.name}: {w}x{h} is a different shape from the {kind["size"]} asked for; it will be cropped')
                if kind['alpha'] and im.convert('RGBA').getchannel('A').getextrema()[0] >= 200:
                    warns.append(f'{folder}/{f.name}: no transparent background; the flat background will be cut away by script'
                                 ' (check the pips in previews/contact_sheet.jpg)')
            rows.append(f'  {folder}/{f.name}  {w}x{h}')
    missing = [p['id'] for p in P['parts'] if p['required'] and not part_file(p['id'])]
    if not quiet:
        print(f'{len(rows)} image(s) found:'); print('\n'.join(rows) or '  (none)')
        if missing:
            print(f'{len(missing)} required part(s) not painted yet (placeholders will stand in): ' + ', '.join(missing))
        for w_ in warns:
            print('WARNING ' + w_)
        for e in errs:
            print('ERROR ' + e)
        if not warns and not errs:
            print('no problems found')
    return errs, warns, missing


def status(args=()):
    need = [p for p in P['parts'] if p['required']]
    done = [p for p in need if part_file(p['id'])]
    print(f'{len(done)} of {len(need)} required parts painted.\n')
    for p in P['parts']:
        f = part_file(p['id'])
        mark = 'done   ' if f else ('MISSING' if p['required'] else 'option ')
        print(f"  {mark} {p['id'] + '.png':<26} {p['title']}" + (f'   [{f.name}]' if f else ''))
    nxt = next_part()
    print('\nnext up: ' + (f"{nxt['id']} ({nxt['title']}): python3 cardkit.py prompt {nxt['id']}" if nxt else 'nothing: run python3 cardkit.py pack'))


def next_part():
    for pid in P['order']:
        if not part_file(pid):
            return PART[pid]
    return None


def prompt_text(p):
    kind = P['kinds'][p['kind']]
    out = [P['style']]
    if p.get('suit'):
        out.append(P['suits'][p['suit']])
    out.append('Subject: ' + p['subject'])
    out.append(kind['tech'])
    out.append(P['never'])
    return '\n\n'.join(out)


def prompt(args):
    which = args[0] if args else 'next'
    if which == 'all':
        ps = P['parts']
    elif which == 'next':
        ps = [next_part()] if next_part() else []
    elif which in PART:
        ps = [PART[which]]
    else:
        sys.exit(f'no part called {which!r}; python3 cardkit.py status lists them')
    for p in ps:
        kind = P['kinds'][p['kind']]
        print(f"=== {p['id']}  ({p['title']})  size {kind['size']}{', transparent background' if kind['alpha'] else ''}"
              f"  -> save as parts/{p['id']}.png\n")
        print(prompt_text(p) + '\n')


def guess(name):
    s = re.sub(r'[^a-z0-9]+', '_', Path(name).stem.lower())
    hits = [pid for pid in PART if re.search(r'(^|_)' + re.escape(pid) + r'(_|$)', s)]
    return max(hits, key=len) if hits else None


def add(args):
    if not args:
        sys.exit('usage: python3 cardkit.py add <image or folder> [part id]')
    src = Path(args[0])
    if src.is_dir():
        files = [f for f in sorted(src.iterdir()) if f.suffix.lower() in EXTS]
        pairs = [(f, guess(f.name)) for f in files]
    else:
        pairs = [(src, args[1] if len(args) > 1 else guess(src.name))]
    (ROOT / 'parts').mkdir(exist_ok=True)
    for f, pid in pairs:
        if not pid or pid not in PART:
            print(f'skipped {f.name}: say which part it is, e.g. python3 cardkit.py add "{f}" pip_blades')
            continue
        im = Image.open(f); im.load()
        for old in (ROOT / 'parts').glob(pid + '.*'):
            if old.suffix.lower() in EXTS:
                old.unlink()
        dst = ROOT / 'parts' / f'{pid}.png'
        im.convert('RGBA' if 'A' in im.getbands() or im.mode == 'P' else 'RGB').save(dst)
        print(f'{f.name} -> parts/{dst.name} ({im.width}x{im.height})')


def pack(args):
    errs, warns, missing = check()
    print()
    build()
    lossless = '--lossless' in args
    with_deck = '--with-deck' in args
    files = []
    for folder in ('parts', 'overrides'):
        for pid in (p['id'] for p in P['parts']) if folder == 'parts' else all_ids():
            f = part_file(pid, folder)
            if f:
                files.append((folder, pid, f))
    total = sum(f.stat().st_size for _, _, f in files)
    shrink = not lossless and total > 20e6
    webp = shrink and _has_webp()
    out = ROOT / RETURN_ZIP
    man = {'kit_version': P['kit_version'], 'made': time.strftime('%Y-%m-%d %H:%M:%S'), 'parts': {}, 'overrides': {},
           'missing_required': missing, 'warnings': warns, 'errors': errs, 'shrunk': shrink}
    base = 'aces-card-art-return/'
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for folder, pid, f in files:
            data, name = f.read_bytes(), f.name
            im = Image.open(io.BytesIO(data)); im.load()
            if shrink and len(data) > 600e3:
                alpha = PART.get(pid, {}).get('kind') in ('pip', 'ace') and folder == 'parts'
                buf = io.BytesIO()
                if webp:
                    im.convert('RGBA' if alpha else 'RGB').save(buf, 'WEBP', quality=92, method=4); name = pid + '.webp'
                elif not alpha:
                    im.convert('RGB').save(buf, 'JPEG', quality=93); name = pid + '.jpg'
                else:
                    im.convert('RGBA').save(buf, 'PNG', optimize=True); name = pid + '.png'
                data = buf.getvalue()
            z.writestr(base + f'{folder}/{name}', data)
            man[folder][pid] = {'file': f'{folder}/{name}', 'size': f'{im.width}x{im.height}', 'bytes': len(data),
                                'sha1': hashlib.sha1(f.read_bytes()).hexdigest()}
        for extra in ('layout.json', 'NOTES.txt', 'previews/contact_sheet.jpg', 'previews/phone_size.png'):
            if (ROOT / extra).exists():
                z.write(ROOT / extra, base + extra)
        if with_deck:
            for f in sorted((ROOT / 'deck').glob('*.png')):
                z.write(f, base + 'deck/' + f.name)
        z.writestr(base + 'RETURN_MANIFEST.json', json.dumps(man, indent=1))
    mb = out.stat().st_size / 1e6
    print(f'\nwrote {out.name}: {len(files)} painted image(s), {mb:.1f} MB'
          + (f'; {len(missing)} required part(s) still missing' if missing else '; every required part is in'))
    print('Give this zip to Claude to import.')


def _has_webp():
    try:
        from PIL import features
        return features.check('webp')
    except Exception:  # noqa: BLE001  old Pillow: no features module
        return False


# ----------------------------------------------------------------------------------------------------- templates
def templates(args=()):
    """Guides for the painter: where things go, what is trimmed, what must stay plain."""
    out = ROOT / 'templates'; out.mkdir(exist_ok=True)
    D = Deck()
    red, blue, green, ink = (200, 40, 40, 255), (40, 110, 200, 255), (40, 150, 70, 255), (60, 50, 40, 255)

    def dashed(d, box, fill, width=4, dash=18):
        x0, y0, x1, y1 = box
        for (ax, ay, bx, by) in ((x0, y0, x1, y0), (x1, y0, x1, y1), (x1, y1, x0, y1), (x0, y1, x0, y0)):
            n = max(1, int(math.hypot(bx - ax, by - ay) / dash))
            for k in range(0, n, 2):
                t0, t1 = k / n, min(1, (k + 1) / n)
                d.line([(ax + (bx - ax) * t0, ay + (by - ay) * t0), (ax + (bx - ax) * t1, ay + (by - ay) * t1)], fill=fill, width=width)

    def zone(img, box, color, text, size=26):
        ov = Image.new('RGBA', img.size, (0, 0, 0, 0))
        ImageDraw.Draw(ov).rectangle(box, fill=color[:3] + (60,))
        img.alpha_composite(ov)
        dashed(ImageDraw.Draw(img), box, color, 3, 14)
        lines = text.split('\n')
        for k, t in enumerate(lines):
            label(img, t, size, ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2 + (k - (len(lines) - 1) / 2) * size * 1.25), color)

    # portrait parts: the card is 1024 wide, 5:7, centred in 1024 x 1536
    CW, CH = 1024, round(1024 * D.H / D.W)
    oy = (1536 - CH) // 2
    cx = lambda f: f * CW
    cy = lambda f: oy + f * CH

    def portrait(bg, note):
        im = Image.new('RGBA', (1024, 1536), bg)
        d = ImageDraw.Draw(im)
        for y in (oy, oy + CH):
            d.line([(0, y), (1024, y)], fill=red, width=4)
        ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
        od.rectangle([0, 0, 1024, oy], fill=(200, 40, 40, 70)); od.rectangle([0, oy + CH, 1024, 1536], fill=(200, 40, 40, 70))
        im.alpha_composite(ov)
        label(im, f'trimmed ({oy} px)', 22, (512, oy / 2), red)
        label(im, f'trimmed ({1536 - oy - CH} px) · {note}', 20, (512, oy + CH + (1536 - oy - CH) / 2), red)
        return im, d

    I = L['index']
    ix0, iy0, ix1, iy1 = cx(I['left']), cy(I['top']), cx(I['left'] + I['column']), cy(.3)
    im, d = portrait(rgb('#efe3c6'), 'GUIDE ONLY: do not paint these lines or words')
    e = cx(.03)
    dashed(d, (e, oy + e, CW - e, oy + CH - e), ink, 3)
    label(im, 'thin ink border about here', 20, (512, oy + e + 22), ink)
    zone(im, (ix0, iy0, ix1, iy1), blue, 'rank\n+ suit\nprinted\nhere', 24)
    zone(im, (CW - ix1, cy(.7), CW - ix0, cy(1 - I['top'])), blue, 'rank\n+ suit\n(upside\ndown)', 24)
    Pp = L['pips']
    zone(im, (cx(Pp['columns'][0] - Pp['size'] / 2), cy(Pp['top'] - .07), cx(Pp['columns'][2] + Pp['size'] / 2), cy(Pp['bottom'] + .07)), green,
         'pips, ace emblem\nand court figures\nare printed here:\nkeep it plain parchment', 30)
    im.convert('RGB').save(out / 'guide_face_frame.png')

    J = L['joker']
    jh = .034 + (J['cap'] + J['gap']) * len(J['label']) + J.get('emblem', 0) * D.W / D.H + .02
    im, d = portrait(rgb('#1c1722'), 'GUIDE ONLY: do not paint these lines or words')
    zone(im, (ix0, iy0, ix1, cy(jh)), (120, 170, 255, 255), 'J\nO\nK\nE\nR', 30)
    zone(im, (CW - ix1, cy(1 - jh), CW - ix0, cy(1 - I['top'])), (120, 170, 255, 255), 'R\nE\nK\nO\nJ', 30)
    zone(im, (cx(.24), cy(.12), cx(.76), cy(.88)), (190, 160, 255, 255), 'the jester\n(knees up)\nin the middle', 30)
    im.convert('RGB').save(out / 'guide_joker.png')

    im, d = portrait(rgb('#17131a'), 'GUIDE ONLY: do not paint these lines or words')
    e = cx(.05)
    dashed(d, (e, oy + e, CW - e, oy + CH - e), rgb('#c9a24a'), 4)
    label(im, 'gold border about here', 20, (512, oy + e + 24), rgb('#c9a24a'))
    r = cx(.22)
    d.ellipse([512 - r, 768 - r, 512 + r, 768 + r], outline=rgb('#c9a24a'), width=4)
    label(im, 'medallion', 26, (512, 768), rgb('#c9a24a'))
    label(im, 'looks the same upside down', 26, (512, 768 + r + 60), rgb('#c9a24a'))
    label(im, 'looks the same upside down', 26, (512, 768 - r - 60), rgb('#c9a24a'))
    im.convert('RGB').save(out / 'guide_back.png')

    # the court figure: square, cropped at the sides, its bottom edge the waist
    C = L['court']
    pw, ph = D.X(C['right'] - C['left']), D.Y(C['bottom'] - C['top']) / 2
    keep = 1024 * (pw / ph)
    side = (1024 - keep) / 2
    k = keep / pw
    im = Image.new('RGBA', (1024, 1024), rgb('#efe3c6'))
    d = ImageDraw.Draw(im)
    ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
    od.rectangle([0, 0, side, 1024], fill=(200, 40, 40, 70)); od.rectangle([1024 - side, 0, 1024, 1024], fill=(200, 40, 40, 70))
    im.alpha_composite(ov)
    for x in (side, 1024 - side):
        d.line([(x, 0), (x, 1024)], fill=red, width=4)
    pz = (D.X(C['pip_inset'] + .011) + D.X(C['pip'])) * k + 30
    zone(im, (side, 0, side + pz, pz * 1.15), blue, 'suit\nsymbol', 22)
    d.ellipse([512 - 120, 70, 512 + 120, 330], outline=green, width=4)
    label(im, 'head', 28, (512, 200), green)
    label(im, 'hands and what they hold', 26, (512, 600), green)
    d.line([(side, 1020), (1024 - side, 1020)], fill=red, width=8)
    label(im, 'waist: the bottom edge (mirrored below it)', 24, (512, 980), red)
    for x in (side / 2, 1024 - side / 2):
        t = Image.new('RGBA', (400, 40), (0, 0, 0, 0)); label(t, f'trimmed ({round(side)} px)', 22, (200, 20), red)
        t = t.rotate(90, expand=True); put(im, t, x - t.width / 2, 512 - t.height / 2)
    label(im, 'GUIDE ONLY', 22, (512, 40), ink)
    im.convert('RGB').save(out / 'guide_court.png')

    # clean silhouettes: safe to hand an image tool as a shape reference
    for s in SUITS:
        col = rgb(s['color'])
        im = Image.new('RGBA', (1024, 1024), (255, 255, 255, 255))
        m = glyph(s['symbol'], 760, 870)
        put(im, solid(m, col), (1024 - m.width) / 2, (1024 - m.height) / 2)
        im.convert('RGB').save(out / f"pip_{s['id']}_shape.png")
        im = Image.new('RGBA', (1024, 1024), (255, 255, 255, 255))
        m = glyph(s['symbol'], 800, 920)
        sym = solid(m, col)
        e = solid(glyph(s['emblem'], round(m.width * .34)), rgb('#f1e6c8'))
        fx, fy = HEART_OF[s['symbol']]
        put(sym, e, m.width * fx - e.width / 2, m.height * fy - e.height / 2)
        put(im, sym, (1024 - m.width) / 2, (1024 - m.height) / 2)
        im.convert('RGB').save(out / f"ace_{s['id']}_shape.png")
    # every suit symbol and sigil on one sheet
    im = Image.new('RGBA', (1600, 760), rgb('#efe3c6'))
    label(im, 'The four suits: the standard symbol, and the game\'s own sigil', 34, (800, 50), ink)
    for k, s in enumerate(SUITS):
        x = 200 + k * 400; col = rgb(s['color'])
        m = glyph(s['symbol'], 230); put(im, solid(m, col), x - m.width / 2, 120)
        m = glyph(s['emblem'], 170); put(im, solid(m, col), x - m.width / 2, 400)
        label(im, f"{s['name']} = {s['standard']}", 30, (x, 620), col)
        label(im, f"rune: {s['rune']} · {s['color']}", 22, (x, 665), col)
    m = glyph('hollow', 90); put(im, solid(m, rgb('#5b4a78')), 1490, 650)
    label(im, 'the Hollow (jokers)', 20, (1380, 700), rgb('#5b4a78'))
    im.convert('RGB').save(out / 'suits.png')
    print('drew templates/: ' + ', '.join(sorted(p.name for p in out.glob('*.png'))))


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ('-h', '--help', 'help'):
        print(__doc__); return
    cmd, args = sys.argv[1], sys.argv[2:]
    fn = {'status': status, 'prompt': prompt, 'add': add, 'build': build, 'check': lambda a: check(), 'pack': pack, 'templates': templates,
          'export': export}.get(cmd)
    if not fn:
        sys.exit(f'unknown command {cmd!r}\n' + __doc__)
    fn(args)


if __name__ == '__main__':
    main()
