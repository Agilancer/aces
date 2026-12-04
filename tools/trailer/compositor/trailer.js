// ACES OF THE HOLLOW — the trailer, drawn a frame at a time (renderFrame(i) -> a 1080 x 1920 picture at 30 fps).
// Everything is a pure function of the frame number: the gameplay is the game's own frames (captured frame-exact by
// clips.cjs), the cards and emblems are the painted art, and every move is locked to the music's beat grid.
const W = 1080, H = 1920, FPS = 30, NF = 1800;
const Q = new URLSearchParams(location.search), SC = +(Q.get('scale') || 1);
const cv = document.getElementById('c'); cv.width = W * SC; cv.height = H * SC;
const main = cv.getContext('2d');
let g = main;

// ---------------------------------------------------------------- maths
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  lin: t => t, out2: t => 1 - (1 - t) ** 2, out3: t => 1 - (1 - t) ** 3, out5: t => 1 - (1 - t) ** 5, in2: t => t * t, in3: t => t * t * t,
  io2: t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2, io3: t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2,
  back: t => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; },
  expo: t => t >= 1 ? 1 : 1 - 2 ** (-10 * t),
};
function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; }
const rnd = (i, k = 0) => hash(i * 7919 + k * 104729 + 17);
function noise1(t, s = 0) { const i = Math.floor(t), f = t - i, a = rnd(i, s) * 2 - 1, b = rnd(i + 1, s) * 2 - 1, u = f * f * (3 - 2 * f); return a + (b - a) * u; }
const BEAT = k => 0.04 + 0.5 * k;            // the music's beats in trailer time (120 BPM; bar = 4 beats)

// ---------------------------------------------------------------- pictures
const IMG = new Map(); let pending = [];
function I(src) {
  const e = IMG.get(src);
  if (e && e.ok) return e.im;
  if (!e) { const im = new Image(); const rec = { im, ok: false }; rec.p = new Promise(r => { im.onload = () => { rec.ok = true; r(); }; im.onerror = () => { console.warn('missing', src); rec.ok = true; rec.bad = true; r(); }; }); im.src = src; IMG.set(src, rec); pending.push(rec.p); }
  else pending.push(e.p);
  return null;
}
const ok = im => im && im.naturalWidth > 0;
const pad4 = n => String(n).padStart(4, '0');
const META = {}; let LORDS = [];
const CLIPS = ['title', 'hook', 'tut', 'drop', 'five', 'leech', 'freeze', 'burn', 'rend', 'foeturn', 'spoil', 'markprey', 'bloodlust', 'double', 'm1', 'm2', 'm3', 'm4', 'royal', 'road0', 'road1', 'road2', 'road3', 'road4'];
const nOf = c => META[c] ? META[c].frames.length : 1;
const frameSrc = (c, k) => `cap/${c}/${pad4(clamp(Math.round(k), 0, nOf(c) - 1))}.jpg`;
/** First frame of a clip whose meta passes `p` (after frame `from`). */
function evf(c, p, from = 0) { const F = META[c].frames; for (let i = Math.max(0, from); i < F.length; i++) if (F[i] && p(F[i], i)) return i; return 0; }
const banF = (c, re, from = 0) => evf(c, f => f.ban.some(b => re.test(b)), from);
const hitF = (c, from = 0) => evf(c, f => f.fl.some(x => /^-\d/.test(x)), from);

// ---------------------------------------------------------------- sprites made once
function mk(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
const GLOW = {};
function glow(col) { return GLOW[col] ||= mk(64, 64, (x, w) => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, col); r.addColorStop(.25, col.replace(/[\d.]+\)$/, '.55)')); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, w, w); }); }
const GRAIN = [0, 1, 2, 3].map(s => mk(540, 960, (x, w, h) => { const d = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 128 + (hash(i * 13 + s * 977) - .5) * 160; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); }));
const VIG = mk(540, 960, (x, w, h) => { const r = x.createRadialGradient(w / 2, h * .48, h * .22, w / 2, h * .5, h * .72); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,.78)'); x.fillStyle = r; x.fillRect(0, 0, w, h); });
const BLOOM = mk(270, 480, () => {});
const bctx = BLOOM.getContext('2d');
const OFF = mk(W, H, () => {}), octx = OFF.getContext('2d');

// ---------------------------------------------------------------- drawing kit
function cover(im, alpha = 1, z = 1, cx = .5, cy = .5, rot = 0, filter = '') {
  if (!ok(im)) return;
  const s = Math.max(W / im.naturalWidth, H / im.naturalHeight) * z;
  g.save(); g.globalAlpha *= alpha; if (filter) g.filter = filter;
  g.translate(W / 2, H / 2); g.rotate(rot);
  g.drawImage(im, -cx * im.naturalWidth * s, -cy * im.naturalHeight * s, im.naturalWidth * s, im.naturalHeight * s);
  g.restore();
}
/** A gameplay clip at frame k (between two frames, the two are blended), through a camera: zoom z on the point (cx, cy) of the frame (0..1).
 *  Under 100% the picture leaves margins: they get the frame itself, small and dark, and a gold hairline about the picture. */
const SMALL = mk(54, 96, () => {}), sctx = SMALL.getContext('2d');
function clip(c, k, cam = {}) {
  const n = nOf(c), kc = clamp(k, 0, n - 1), k0 = Math.floor(kc), fr = kc - k0;
  const im = I(frameSrc(c, k0)), im1 = fr > .04 && k0 + 1 < n ? I(frameSrc(c, k0 + 1)) : null; if (!ok(im)) return;
  const { z = 1, cx = .5, cy = .5, rot = 0, alpha = 1, filter = '' } = cam;
  const s = Math.max(W / im.naturalWidth, H / im.naturalHeight) * z, pw = im.naturalWidth * s, ph = im.naturalHeight * s;
  const px = W / 2 - cx * pw, py = H / 2 - cy * ph;
  if (px > .5 || py > .5 || px + pw < W - .5 || py + ph < H - .5) {
    sctx.globalCompositeOperation = 'copy'; sctx.filter = 'none'; sctx.drawImage(im, 0, 0, 54, 96);
    g.save(); g.globalAlpha *= alpha; g.imageSmoothingQuality = 'high'; g.drawImage(SMALL, -60, -100, W + 120, H + 200);
    g.fillStyle = 'rgba(4,3,3,.72)'; g.fillRect(0, 0, W, H);
    const tex = I('assets/tex/castle_ashlar.png'); if (ok(tex)) { g.globalAlpha = alpha * .16; g.fillStyle = g.createPattern(tex, 'repeat'); g.fillRect(0, 0, W, H); }
    g.restore();
  }
  cover(im, alpha, z, cx, cy, rot, filter);
  if (ok(im1)) cover(im1, alpha * fr, z, cx, cy, rot, filter);
  if (px > .5 || py + ph < H - .5) {
    g.save(); g.globalAlpha *= alpha * clamp((px - .5) / 12 + (H - py - ph) / 40);
    const hl = g.createLinearGradient(0, py, 0, py + ph); hl.addColorStop(0, 'rgba(232,190,110,.15)'); hl.addColorStop(.5, 'rgba(232,190,110,.85)'); hl.addColorStop(1, 'rgba(232,190,110,.95)');
    g.strokeStyle = hl; g.lineWidth = 2; g.strokeRect(px - 3, py - 3, pw + 6, ph + 6);
    g.restore();
  }
  // the taps of the player's finger, where they fell
  const M = META[c]; if (!M || cam.taps === false) return;
  for (const tp of M.taps) {
    const d = (k - tp.f) / FPS; if (d < -0.08 || d > 0.5) continue;
    const x = W / 2 + (tp.x - cx * im.naturalWidth) * s, y = H / 2 + (tp.y - cy * im.naturalHeight) * s;
    const p = clamp(d / 0.5), a = d < 0 ? 1 - (-d / .08) : 1 - p;
    g.save(); g.globalAlpha = .9 * a * alpha; g.strokeStyle = '#fff1c8'; g.lineWidth = 6 * (1 - p) + 2;
    g.shadowColor = 'rgba(255,200,90,.9)'; g.shadowBlur = 20;
    g.beginPath(); g.arc(x, y, (34 + 70 * E.out3(p)) * Math.sqrt(z), 0, Math.PI * 2); g.stroke();
    if (d < .18) { g.fillStyle = 'rgba(255,246,220,.55)'; g.beginPath(); g.arc(x, y, 30 * Math.sqrt(z), 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
}
/** A card turning about its upright axis, in perspective: drawn as thin upright strips. ry 0 = face on. */
function card3d(face, back, { x = W / 2, y = H / 2, w = 400, ry = 0, rz = 0, alpha = 1, shade = true, glowCol = null, rx = 0 } = {}) {
  const showBack = Math.cos(ry) < 0, im = showBack ? back : face; if (!ok(im)) return;
  const iw = im.naturalWidth, ih = im.naturalHeight, h = w * ih / iw, f = 1800, N = 48;
  g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.rotate(rz);
  if (rx) g.scale(1, Math.cos(rx));
  if (glowCol) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= .8; g.drawImage(glow(glowCol), -w * .9 * Math.abs(Math.cos(ry)) - 40, -h * .75, w * 1.8 * Math.abs(Math.cos(ry)) + 80, h * 1.5); g.restore(); }
  g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40; g.shadowOffsetY = 20;
  for (let i = 0; i < N; i++) {
    const X0 = -w / 2 + w * i / N, X1 = -w / 2 + w * (i + 1) / N;
    const pr = X => { const xr = X * Math.cos(ry), zr = X * Math.sin(ry), p = f / (f + zr); return [xr * p, p]; };
    let [a, pa] = pr(X0), [b, pb] = pr(X1); if (showBack) { a = -a; b = -b; }
    const sx = showBack ? (1 - (i + 1) / N) * iw : i / N * iw, hh = h * (pa + pb) / 2;
    const x0 = Math.min(a, b), ww = Math.abs(b - a) + .8;
    g.drawImage(im, sx, 0, iw / N, ih, x0, -hh / 2, ww, hh);
    if (i === 0) g.shadowColor = 'transparent';
  }
  if (shade) { const s = Math.abs(Math.sin(ry)); if (s > .02) { g.globalAlpha *= s * .55; g.fillStyle = '#000'; const ww = w * Math.abs(Math.cos(ry)); g.fillRect(-ww / 2, -h / 2, ww, h); } }
  g.restore();
}
const GOLD = (y, s) => { const gr = g.createLinearGradient(0, y - s * .8, 0, y + s * .15); gr.addColorStop(0, '#fff6d8'); gr.addColorStop(.35, '#f6d27a'); gr.addColorStop(.62, '#b77b2c'); gr.addColorStop(.8, '#f2cf7c'); gr.addColorStop(1, '#8a5a1e'); return gr; };
/** Words on screen. size in px; track in em; style: gold | parch | white | a colour. */
const MC = document.createElement('canvas').getContext('2d');
function textW(str, size, weight, track) { MC.font = `${weight} ${size}px CinzelK`; MC.letterSpacing = `${track * size}px`; return MC.measureText(str).width; }
function text(str, x, y, { size = 90, weight = 900, track = .06, fill = 'gold', alpha = 1, glowCol = 'rgba(255,140,40,.55)', glowR = 30, sx = 1, scale = 1, blur = 0, align = 'center', stroke = true, maxW = 990 } = {}) {
  if (alpha <= 0.001) return;
  const tw = textW(str, size, weight, track); if (tw > maxW) sx *= maxW / tw;
  g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.scale(scale * sx, scale);
  g.font = `${weight} ${size}px CinzelK`; g.letterSpacing = `${track * size}px`; g.textAlign = align; g.textBaseline = 'alphabetic';
  if (blur) g.filter = `blur(${blur}px)`;
  const dx = align === 'center' ? track * size / 2 : 0;
  if (stroke) { g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = size * .25; g.shadowOffsetY = size * .06; g.fillStyle = 'rgba(0,0,0,.85)'; g.fillText(str, dx, size * .04); }
  g.shadowOffsetY = 0;
  if (glowCol) { g.shadowColor = glowCol; g.shadowBlur = glowR; }
  g.fillStyle = fill === 'gold' ? GOLD(0, size) : fill === 'parch' ? '#efe2c2' : fill;
  g.fillText(str, dx, 0);
  if (fill === 'gold') { g.shadowColor = 'transparent'; g.globalAlpha *= .9; g.strokeStyle = 'rgba(60,30,8,.55)'; g.lineWidth = Math.max(1, size * .012); g.strokeText(str, dx, 0); }
  g.restore();
}
/** A super: a line that slams in on a beat and goes. */
function slamText(str, t, t0, t1, x, y, o = {}) {
  if (t < t0 || t > t1 + .25) return;
  const a = seg(t, t0, t0 + .1) * (1 - seg(t, t1, t1 + .22));
  const sc = lerp(o.from || 1.5, 1, E.out5(seg(t, t0, t0 + .22))) * (1 + (o.drift || .03) * seg(t, t0, t1));
  text(str, x, y, { ...o, alpha: a * (o.alpha || 1), scale: sc, blur: o.noblur ? 0 : 6 * (1 - seg(t, t0, t0 + .14)) + 8 * seg(t, t1, t1 + .22) });
}
function riseText(str, t, t0, t1, x, y, o = {}) {
  if (t < t0 || t > t1 + .4) return;
  const a = E.out2(seg(t, t0, t0 + .45)) * (1 - seg(t, t1, t1 + .35));
  const tr = (o.track || .25) + (o.spread || .06) * seg(t, t0, t1 + .4);
  text(str, x, y + 26 * (1 - E.out3(seg(t, t0, t0 + .5))), { size: 40, weight: 700, fill: 'parch', glowCol: 'rgba(255,170,80,.35)', glowR: 18, ...o, track: tr, alpha: a * (o.alpha || 1), blur: 7 * (1 - seg(t, t0, t0 + .4)) + 6 * seg(t, t1, t1 + .35) });
}
function fill(col, a = 1, op = 'source-over') { if (a <= 0) return; g.save(); g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = col; g.fillRect(-50, -50, W + 100, H + 100); g.restore(); }
function flash(t, t0, dur = .25, col = '#fff6e0', peak = 1) { if (t < t0 || t > t0 + dur) return; fill(col, peak * (1 - E.out2(seg(t, t0, t0 + dur))), 'lighter'); }
function ring(t, t0, x, y, { dur = .6, r0 = 40, r1 = 900, col = '255,210,140', w = 18 } = {}) {
  if (t < t0 || t > t0 + dur) return; const p = seg(t, t0, t0 + dur), r = lerp(r0, r1, E.out3(p));
  g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(${col},${(1 - p) * .9})`; g.lineWidth = w * (1 - p) + 1; g.shadowColor = `rgba(${col},1)`; g.shadowBlur = 40;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); g.restore();
}
/** Embers rising through the frame. */
function embers(t, { n = 90, a = 1, col = 'rgba(255,150,60,1)', speed = 1, seed = 1, size = 1 } = {}) {
  if (a <= 0) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  const sp = glow(col);
  for (let i = 0; i < n; i++) {
    const r1 = rnd(i, seed), r2 = rnd(i, seed + 1), r3 = rnd(i, seed + 2), r4 = rnd(i, seed + 3);
    const v = (60 + r2 * 170) * speed, span = H + 200, y = H + 100 - ((t * v + r3 * span) % span);
    const x = r1 * W + Math.sin(t * (.6 + r4) + i) * (30 + 50 * r4);
    const s = (6 + r4 * 22) * size, fl = .55 + .45 * Math.sin(t * (5 + r2 * 6) + i * 3);
    g.globalAlpha = a * fl * (.35 + .65 * r3) * clamp((H + 100 - y) / 300) * clamp(y / 300 + .2);
    g.drawImage(sp, x - s, y - s, s * 2, s * 2);
  }
  g.restore();
}
/** A burst of sparks from (x, y) at t0. */
function sparks(t, t0, x, y, { n = 70, dur = 1.1, v = 1300, col = 'rgba(255,190,90,1)', seed = 3, grav = 900, size = 1 } = {}) {
  const d = t - t0; if (d < 0 || d > dur) return;
  g.save(); g.globalCompositeOperation = 'lighter'; const sp = glow(col);
  for (let i = 0; i < n; i++) {
    const an = rnd(i, seed) * Math.PI * 2, vv = v * (.25 + .75 * rnd(i, seed + 1)), dr = 2.5 + rnd(i, seed + 2) * 2;
    const k = (1 - Math.exp(-dr * d)) / dr;
    const px = x + Math.cos(an) * vv * k, py = y + Math.sin(an) * vv * k + grav * d * d * .5;
    const life = clamp(1 - d / (dur * (.5 + .5 * rnd(i, seed + 3)))); if (life <= 0) continue;
    const s = (10 + 18 * rnd(i, seed + 4)) * life * size;
    g.globalAlpha = life; g.drawImage(sp, px - s, py - s, s * 2, s * 2);
  }
  g.restore();
}
/** A light streak across a picture's bright parts (logo sweep): drawn into OFF then laid over. */
function sweep(im, x, y, w, h, p, a = 1) {
  if (!ok(im) || p <= 0 || p >= 1) return;
  octx.clearRect(0, 0, W, H); octx.globalCompositeOperation = 'source-over'; octx.drawImage(im, x, y, w, h);
  octx.globalCompositeOperation = 'source-atop';
  const cx = lerp(x - w * .3, x + w * 1.3, p), gr = octx.createLinearGradient(cx - 160, 0, cx + 160, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,250,230,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  octx.save(); octx.translate(cx, y + h / 2); octx.transform(1, 0, -.35, 1, 0, 0); octx.translate(-cx, -(y + h / 2)); octx.fillStyle = gr; octx.fillRect(x - 400, y, w + 800, h); octx.restore();
  octx.globalCompositeOperation = 'source-over';
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(OFF, 0, 0); g.restore();
}
function shake(t, hits) {
  let dx = 0, dy = 0, r = 0;
  for (const [t0, amp, dec = 7] of hits) { const d = t - t0; if (d < 0 || d > 1.2) continue; const e = amp * Math.exp(-dec * d); dx += e * noise1(t * 38, 1); dy += e * noise1(t * 41, 2); r += e * .0009 * noise1(t * 33, 3); }
  return { dx, dy, r };
}
const SUITS = [
  { id: 'blades', name: 'BLADES', rune: 'REND', col: '#9fb4cf', rgb: '160,190,230', ink: 'rgba(150,185,235,1)', tint: 'rgba(40,60,90,.55)', line: 'Each step, a quarter harder' },
  { id: 'embers', name: 'EMBERS', rune: 'BURN', col: '#ff7a2c', rgb: '255,130,50', ink: 'rgba(255,120,40,1)', tint: 'rgba(110,30,5,.55)', line: 'Three turns of fire' },
  { id: 'tides', name: 'TIDES', rune: 'CHILL', col: '#5cc4ff', rgb: '90,190,255', ink: 'rgba(90,190,255,1)', tint: 'rgba(10,50,90,.55)', line: 'Their next blow lands lighter' },
  { id: 'graves', name: 'GRAVES', rune: 'LEECH', col: '#b77cf0', rgb: '180,120,240', ink: 'rgba(180,120,240,1)', tint: 'rgba(50,15,80,.6)', line: 'Their blood mends yours' },
];

// ---------------------------------------------------------------- the edit (v2)
const FW = 1620, FH = 2880;          // a captured frame's own size
let SH = [];          // [{ a, b, draw(t, lt) }] in drawing order
let CUES = [];        // the sound: [{ t, n (name), v (volume), r (rate) }]
let HITS = [];        // camera shakes [t, amp, decay]
const cue = (t, n, v = 1, r = 1) => CUES.push({ t: +t.toFixed(4), n, v, r });
/** A time-warp for a clip: keys [[t, frame], ...]; outside them the clip runs at its own speed. */
function RM(keys) {
  for (let i = 1; i < keys.length; i++) if (!(keys[i][0] > keys[i - 1][0]) || keys[i][1] < keys[i - 1][1]) console.warn('time-warp out of order', JSON.stringify(keys));
  return t => {
    if (t <= keys[0][0]) return keys[0][1] + (t - keys[0][0]) * FPS;
    for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, fa] = keys[i - 1], [b, fb] = keys[i]; return lerp(fa, fb, (t - a) / (b - a)); }
    const [a, fa] = keys[keys.length - 1]; return fa + (t - a) * FPS;
  };
}
/** The time at which frame f first shows under a time-warp. */
function RMinv(keys, f) {
  if (f <= keys[0][1]) return keys[0][0] + (f - keys[0][1]) / FPS;
  for (let i = 1; i < keys.length; i++) if (f <= keys[i][1]) { const [a, fa] = keys[i - 1], [b, fb] = keys[i]; return fb === fa ? a : a + (b - a) * (f - fa) / (fb - fa); }
  const [a, fa] = keys[keys.length - 1]; return a + (f - fa) / FPS;
}
/** Where a point of a captured frame (its own pixels) falls on screen through a camera. */
const scr = (cam, px, py) => [W / 2 + (px / FW - (cam.cx ?? .5)) * W * (cam.z ?? 1), H / 2 + (py / FH - (cam.cy ?? .5)) * H * (cam.z ?? 1)];
const mid = r => [r[0] + r[2] / 2, r[1] + r[3] / 2];
const lay = c => (META[c] && META[c].lay) || null;
/** The game's events in a clip: taps, the line lighting, its banner, the blow, what follows. */
function evs(c) {
  const M = META[c], tp = i => (M.taps[i] ? M.taps[i].f : 0);
  const hit = hitF(c), fl = M.frames[hit] ? M.frames[hit].fl.find(x => /^-\d/.test(x)) : null;
  return { tp, lit: evf(c, f => f.lit >= 1), lit5: evf(c, f => f.lit === 5), ban: banF(c, /^(?!Your Turn)/), hit, dmg: fl ? fl.slice(1) : '',
    modal: evf(c, f => f.modal), hurt: evf(c, f => f.hurt), post: evf(c, f => f.fl.some(x => /Burning|Frozen|Chilled|^\+\d/.test(x))) };
}
/** The game's own sounds for what a clip shows between trailer times a and b; at(f) is when frame f shows. */
function clipCues(c, at, a, b, { taps = true, lines = true, hits = true, vol = 1, duck = true } = {}) {
  const M = META[c]; if (!M) return; const inn = f => at(f) >= a && at(f) < b;
  if (taps) for (const tp of M.taps) if (inn(tp.f)) { const onHand = tp.y > 2150; cue(at(tp.f), onHand ? 'ui_click' : 'place', vol * (onHand ? .8 : 1.2)); }
  let prev = { ban: [], fl: [], lit: 0, hurt: false };
  M.frames.forEach((f, i) => {
    if (inn(i)) {
      if (lines && f.lit > prev.lit) { cue(at(i), 'tick', vol, 1 + (f.lit - 1) * .12); if (duck && f.lit === 1) cue(at(i) - .04, 'duck', .5, .95); }
      for (const bn of f.ban) if (!prev.ban.includes(bn)) {
        if (/Lord of the Land/.test(bn)) cue(at(i), 'boss_roar', vol * 1.1);
        else if (/Your Turn/.test(bn)) {}
        else if (/^Seal/.test(bn)) cue(at(i), 'shadow', vol);
        else if (lines) cue(at(i), /Royal|Five|Straight Flush|Four|Full/.test(bn) ? 'chord' : 'note2', vol);
      }
      for (const x of f.fl) if (!prev.fl.includes(x)) {
        if (/^-\d/.test(x) && hits) { const n = +x.slice(1); cue(at(i) - .12, 'swing', vol * .8); cue(at(i), n >= 40 ? 'hit_heavy' : 'hit', vol); }
        else if (/^\+\d/.test(x)) cue(at(i), 'heal', vol);
        else if (/Burning/.test(x)) cue(at(i), 'fire', vol);
        else if (/Frozen|Chilled/.test(x)) cue(at(i), 'cold', vol);
      }
      if (f.hurt && !prev.hurt && hits) cue(at(i), 'hit_heavy', vol);
    }
    prev = f;
  });
}
const SUITS2 = [
  { id: 'blades', name: 'BLADES REND', line: 'THE BLOW HITS HARDER', col: '#bcd0ec', rgb: '160,190,230' },
  { id: 'embers', name: 'EMBERS BURN', line: 'FIRE FOR THREE TURNS', col: '#ff8a3c', rgb: '255,130,50' },
  { id: 'tides', name: 'TIDES FREEZE', line: 'THE FOE LOSES A TURN', col: '#7fd2ff', rgb: '90,190,255' },
  { id: 'graves', name: 'GRAVES LEECH', line: 'THEIR BLOOD MENDS YOURS', col: '#c99af5', rgb: '180,120,240' },
];
const CARD = (r, s) => `hd/${['blades', 'embers', 'tides', 'graves'][s]}_${{ 11: 'j', 12: 'q', 13: 'k', 14: 'a' }[r] || r}.webp`;
// ---------------------------------------------------------------- the edit's own kit
const SX = 500;                                  // words sit inside x 70..930, clear of the feed's buttons on the right
const BAND = [1370, 1500];                       // the words' band, over the top of the hand row
const SUPY = 1471, SUPY2 = [1432, 1484];         // a headline's baseline in the band; a headline and its line under it
const G0 = { z: .92, cx: .5, cy: .5 / .92 };     // the game at 92%, anchored at the top: the hero's strip shows above the band
/** A camera k times closer than G0, on the frame point (fx, fy) (0..1), kept on the picture. */
function camK(k, fx = .5, fy = .5) {
  const z = .92 * k;
  return { z, cx: z <= 1 ? .5 : clamp(fx, .5 / z, 1 - .5 / z), cy: z <= 1 ? .5 / z : clamp(fy, .5 / z, 1 - .5 / z) };
}
const camMix = (a, b, p) => { const z = lerp(a.z, b.z, p); let cx = lerp(a.cx, b.cx, p), cy = lerp(a.cy, b.cy, p); if (z <= 1) { cx = .5; cy = .5 / z; } else { cx = clamp(cx, .5 / z, 1 - .5 / z); cy = clamp(cy, .5 / z, 1 - .5 / z); } return { z, cx, cy }; };
const fxy = r => [(r[0] + r[2] / 2) / FW, (r[1] + r[3] / 2) / FH];
/** A dark band for words, with gold hairlines; fades in and out with its words. */
function band(t, t0, t1, y0 = BAND[0], y1 = BAND[1], a = .85) {
  const al = a * seg(t, t0 - .06, t0 + .06) * (1 - seg(t, t1, t1 + .16)); if (al <= 0) return;
  g.save(); g.globalAlpha = al;
  const gr = g.createLinearGradient(0, y0 - 26, 0, y1 + 26); const e = 26 / (y1 - y0 + 52);
  gr.addColorStop(0, 'rgba(6,4,4,0)'); gr.addColorStop(e, 'rgba(6,4,4,1)'); gr.addColorStop(1 - e, 'rgba(6,4,4,1)'); gr.addColorStop(1, 'rgba(6,4,4,0)');
  g.fillStyle = gr; g.fillRect(0, y0 - 26, W, y1 - y0 + 52);
  const hl = g.createLinearGradient(0, 0, W, 0); hl.addColorStop(0, 'rgba(214,170,90,0)'); hl.addColorStop(.5, 'rgba(232,190,110,.85)'); hl.addColorStop(1, 'rgba(214,170,90,0)');
  g.fillStyle = hl; g.fillRect(0, y0 - 2, W, 2); g.fillRect(0, y1, W, 2);
  g.restore();
}
/** A headline: one line, slammed in on a beat, never wider than 860 px. */
const sup = (str, t, t0, t1, y = SUPY, o = {}) => slamText(str, t, t0, t1, SX, y, { size: 96, track: .04, from: 1.35, maxW: 860, ...o });
/** A plain white line under a headline. */
const line2 = (str, t, t0, t1, y = SUPY2[1], o = {}) => { if (t < t0 || t > t1 + .2) return; text(str, SX, y, { size: 40, weight: 700, fill: '#ffffff', track: .06, glowCol: null, maxW: 860, alpha: seg(t, t0, t0 + .1) * (1 - seg(t, t1, t1 + .16)), ...o }); };
/** A big number, struck where it lands. */
function dmgNum(t, t0, x, y, str, { size = 160, col = 'rgba(255,60,20,.95)', sign = '−', life = 1.3 } = {}) {
  const d = t - t0; if (d < 0 || d > life || !str) return;
  const sc = lerp(1.5, 1, E.out5(clamp(d / .16))), hw = textW(sign + str, size, 900, 0) / 2 * sc;
  text(sign + str, clamp(x, 105 + hw, W - 105 - hw), y - 60 * E.out2(clamp(d / 1.3)), { size, weight: 900, fill: 'gold', track: 0, alpha: 1 - seg(t, t0 + life * .62, t0 + life), scale: sc, glowCol: col, glowR: 46, maxW: 3000 });
}
/** The blow lands on the foe: light on its portrait, a ring, sparks; the number at the portrait's right edge, clear of the game's own words. */
function foeHit(t, t0, c, cam, dmg, { col = '255,150,60', big = 1, L = lay(c), life = 1.3, dx = 0, dy = 0 } = {}) {
  if (!L || t < t0 || t > t0 + 1.4) return;
  const [x, y] = scr(cam, ...mid(L.fart)), sc = cam.z / .92;
  const p = seg(t, t0, t0 + .45);
  if (p < 1) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - E.out2(p)) * .95; const r = 380 * big * Math.min(2, sc); g.drawImage(glow(`rgba(${col},1)`), x - r, y - r, r * 2, r * 2); g.restore(); }
  ring(t, t0, x, y, { col, r0: 60, r1: 580 * big * Math.min(2, sc), dur: .55, w: 22 });
  sparks(t, t0, x, y, { col: `rgba(${col},1)`, n: 70, v: 1500 * big, seed: 70 + Math.round(t0 * 10) % 13 });
  const ns = 140 * Math.min(1.6, Math.sqrt(sc)), half = textW('−' + dmg, ns, 900, 0) / 2;
  dmgNum(t, t0, clamp(x + dx, 105 + half, W - 105 - half), y + 45 * Math.min(2, sc) + dy, dmg, { size: ns, life });
}
/** The hero is struck: the number by the hero's portrait. */
function heroHit(t, t0, c, cam, dmg, L = lay(c)) {
  if (!L || t < t0 || t > t0 + 1.4) return;
  const [x, y] = scr(cam, ...mid(L.hart));
  dmgNum(t, t0, x + 200, y - 130, dmg, { size: 160, col: 'rgba(255,0,0,1)' });   // above your bar, so 127 → 23 reads
}
/** A card falling onto a stone of the Slab from above the lens, landing at t1. */
function slamCard(t, t0, t1, im, cam, rect, { glowCol = 'rgba(255,190,110,1)' } = {}) {
  if (t < t0 || t > t1 + .12 || !rect) return;
  const [x, y] = scr(cam, ...mid(rect)), w = rect[2] * W / FW * cam.z * .833;
  const p = E.in2(seg(t, t0, t1)), a = 1 - seg(t, t1 + .02, t1 + .12);
  card3d(im, I('hd/back.webp'), { x, y: y - 120 * (1 - p), w: w * lerp(2.6, 1, p), ry: lerp(.7, 0, p), rz: lerp(-.25, 0, p), alpha: a * seg(t, t0, t0 + .04), glowCol });
}
/** Light running along a line of the Slab, stone by stone. */
function beam(t, t0, t1, cam, rects, rgb = '255,220,150') {
  if (t < t0 || t > t1 + .6 || !rects[0]) return;
  const P = rects.map(r => scr(cam, ...mid(r))), p = E.out2(seg(t, t0, t1)), a = 1 - seg(t, t1 + .1, t1 + .6);
  const [x0, y0] = P[0], [x1, y1] = P[P.length - 1], xe = lerp(x0, x1, p), ye = lerp(y0, y1, p);
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (const [w, al] of [[70, .18], [26, .5], [8, .95]]) { g.strokeStyle = `rgba(${rgb},${al * a})`; g.lineWidth = w; g.shadowColor = `rgba(${rgb},1)`; g.shadowBlur = 30; g.beginPath(); g.moveTo(x0, y0); g.lineTo(xe, ye); g.stroke(); }
  g.globalAlpha = a; const r = 150; g.drawImage(glow(`rgba(${rgb},1)`), xe - r, ye - r, r * 2, r * 2);
  g.restore();
}
/** A ring of light about a card on the Slab (its suit wakes). */
function cardRing(t, t0, t1, cam, rect, rgb, k = 0) {
  if (t < t0 || t > t1 + .15 || !rect) return;
  const [x, y] = scr(cam, ...mid(rect)), w = rect[2] * W / FW * cam.z * .9, h = rect[3] * H / FH * cam.z * .98;
  const a = seg(t, t0, t0 + .06) * (1 - seg(t, t1, t1 + .15)) * (.65 + .35 * Math.sin((t - t0) * 30 - k));
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.strokeStyle = `rgba(${rgb},1)`; g.lineWidth = 7; g.shadowColor = `rgba(${rgb},1)`; g.shadowBlur = 34;
  rrect(x - w / 2, y - h / 2, w, h, w * .07); g.stroke(); g.restore();
}
function rrect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
/** A card lying flat, face (flip 1) or back (flip 0), turned by scaling across: a real card's size and corners. */
function flatCard(face, back, x, y, w, h, { flip = 1, rot = 0, alpha = 1, lift = 0, glowCol = null } = {}) {
  const c = Math.cos(Math.PI * (1 - flip)), im = c < 0 ? back : face; if (!ok(im)) return;
  g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.rotate(rot); g.scale(Math.max(.02, Math.abs(c)) * (1 + lift), 1 + lift);
  if (glowCol) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= .7; g.drawImage(glow(glowCol), -w, -h * .8, w * 2, h * 1.6); g.restore(); }
  g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 10 + 40 * lift; g.shadowOffsetY = 5 + 30 * lift;
  rrect(-w / 2, -h / 2, w, h, w * .05); g.fillStyle = '#e3d3ad'; g.fill(); g.shadowColor = 'transparent';
  g.save(); rrect(-w / 2, -h / 2, w, h, w * .05); g.clip(); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
  g.restore();
}
/** A card dealt from (x0, y0) to its place [x, y, w, h] on screen between t0 and t1: it turns face up on the way and then lies there. */
function dealt(t, t0, t1, face, from, to, { arc = 90, spin = .5, flipTo = 1 } = {}) {
  if (t < t0) return;
  const back = I('hd/back.webp');
  if (t >= t1) { flatCard(face, back, to[0], to[1], to[2], to[3], { flip: flipTo }); return; }
  const p = E.out3(seg(t, t0, t1)), q = seg(t, t0, t1);
  flatCard(face, back, lerp(from[0], to[0], p), lerp(from[1], to[1], p) - Math.sin(Math.PI * q) * arc, lerp(from[2], to[2], p), lerp(from[3], to[3], p),
    { flip: flipTo * E.io2(seg(t, t0 + (t1 - t0) * .15, t1 - (t1 - t0) * .1)), rot: lerp(spin, 0, p), lift: .35 * Math.sin(Math.PI * q) });
}
/** A rect of a captured frame on screen through a camera: [x, y, w, h] about its centre. */
const onScr = (cam, r, kw = 1, kh = 1) => { const [x, y] = scr(cam, ...mid(r)); return [x, y, r[2] * W / FW * cam.z * kw, r[3] * H / FH * cam.z * kh]; };
const BOARD = (r, s) => `hd/board/${['blades', 'embers', 'tides', 'graves'][s]}_${{ 11: 'j', 12: 'q', 13: 'k', 14: 'a' }[r] || r}.webp`;
const SUI = { b: 0, e: 1, t: 2, g: 3 }, RKS = { T: 10, J: 11, Q: 12, K: 13, A: 14 };
const pc = s => [RKS[s[0]] || +s[0], SUI[s[1]]];
/** The five stones of the line through two ends. */
function lineOf(a, b) {
  const r = i => Math.floor(i / 5), cc = i => i % 5;
  if (r(a) === r(b)) return [0, 1, 2, 3, 4].map(j => r(a) * 5 + j);
  if (cc(a) === cc(b)) return [0, 1, 2, 3, 4].map(j => j * 5 + cc(a));
  return (a % 6 === 0 && b % 6 === 0) ? [0, 6, 12, 18, 24] : [4, 8, 12, 16, 20];
}
/** Frames of a clip where `n` (stones, hand, foe's hand) changes, after a frame. */
const nChange = (c, k, from = 0, dir = 1) => evf(c, (f, i) => i > from && META[c].frames[i - 1] && (f.n[k] - META[c].frames[i - 1].n[k]) * dir > 0, from);
const flAt = (c, i, re = /^-\d/) => ((META[c].frames[i] || { fl: [] }).fl.find(x => re.test(x)) || '').replace(/^[-+]/, '');
const hitsOf = c => { const out = []; let prev = []; META[c].frames.forEach((f, i) => { for (const x of f.fl) if (/^-\d/.test(x) && !prev.includes(x)) out.push([i, x.slice(1)]); prev = f.fl; }); return out; };
const litsOf = c => { const out = []; let p = 0; META[c].frames.forEach((f, i) => { if (f.lit >= 1 && p === 0) out.push(i); p = f.lit; }); return out; };
const lit5After = (c, from) => evf(c, f => f.lit === 5, from);
const bansOf = c => { const out = []; let prev = []; META[c].frames.forEach((f, i) => { for (const b of f.ban) if (!prev.includes(b) && !/Your Turn/.test(b)) out.push([i, b]); prev = f.ban; }); return out; };

function build() {
  SH = []; HITS = []; CUES = [];
  const S = (a, b, draw) => SH.push({ a, b, draw });
  const look = (c, k, cam, o = {}) => clip(c, k, { ...cam, filter: 'contrast(1.06) saturate(1.1)', taps: o.taps ?? true, ...o });

  // ======================= 0. THE TITLE: the game's own title screen; the logo lands on the first beat ============
  {
    const c = 'title', nT = nOf(c), NJ = [810, 2367], FAN = [810, 1380];
    cue(0.04, 'boom', .9); cue(0.04, 'slam', .8); cue(0.04, 'shimmer', .7); cue(0, 'drone', 1);
    for (let i = 0; i < 5; i++) cue(.3 + i * .07, 'place', .55, 1.1 + i * .04);
    cue(1.04, 'thump', .7); cue(1.04, 'whoosh', .4, 1.3); cue(1.54, 'ui_click', 1.2); cue(1.54, 'thump', .6); cue(1.66, 'whoosh', .7, 1.2);
    HITS.push([0.04, 16, 7]);
    S(0, 2.0, (t) => {
      // the capture: the logo stands from its first frame; the fan comes in over its first half second
      const k = t < .3 ? 0 : Math.min(nT - 1, (t - .3) * FPS);
      const push = E.io3(seg(t, 1.62, 2.0));
      const z = lerp(1.16, 1.0, E.out3(seg(t, 0, .3))) * (1 + .03 * seg(t, .3, 1.6)) * lerp(1, 2.4, push);
      const cam = { z, cx: lerp(.5, FAN[0] / FW, push), cy: lerp(.5, FAN[1] / FH, push) };
      clip(c, k, { ...cam, filter: `contrast(1.06) saturate(1.1)${push > .1 ? ` blur(${(push * 6).toFixed(1)}px)` : ''}`, taps: false });
      // the menu's buttons stay dark until New Journey is pressed: the first second is the logo and the cards
      const bd = .85 * (1 - E.io2(seg(t, 1.22, 1.46))) * (1 - push);
      if (bd > 0) { const gr = g.createLinearGradient(0, 1500, 0, 1640); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${bd.toFixed(3)})`); g.fillStyle = gr; g.fillRect(0, 1500, W, 140); g.fillStyle = `rgba(0,0,0,${bd.toFixed(3)})`; g.fillRect(0, 1640, W, H - 1640); }
      flash(t, .04, .45, '#ffe6c0', .6);
      ring(t, .04, W / 2, 420, { col: '255,190,120', r1: 1100, w: 26, dur: .8 });
      sparks(t, .04, W / 2, 420, { n: 90, seed: 12, v: 1600, dur: 1.2 });
      embers(t, { n: 40, seed: 3, a: seg(t, .1, .6) });
      // New Journey, tapped on the beat
      if (t > 1.5 && t < 2.0) {
        const [x, y] = scr(cam, ...NJ), d = t - 1.54, p = clamp(d / .45);
        g.save(); g.globalAlpha = (d < 0 ? 1 + d / .04 : 1 - p) * .95; g.strokeStyle = '#fff1c8'; g.lineWidth = 7 * (1 - p) + 2; g.shadowColor = 'rgba(255,200,90,.9)'; g.shadowBlur = 24;
        g.beginPath(); g.arc(x, y, 40 + 90 * E.out3(p), 0, Math.PI * 2); g.stroke();
        if (d < .16) { g.fillStyle = 'rgba(255,246,220,.6)'; g.beginPath(); g.arc(x, y, 36, 0, Math.PI * 2); g.fill(); }
        g.restore();
        if (d > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .6 * (1 - p); g.drawImage(glow('rgba(255,180,80,1)'), x - 420, y - 160, 840, 320); g.restore(); }
      }
      fill('#fff', .55 * E.in3(seg(t, 1.86, 2.0)), 'lighter');
      band(t, 1.04, 3.96, 1300, BAND[1], .95);
      sup('POKER HANDS', t, 1.04, 3.96, 1402, { size: 92, from: 1.3, noblur: true });
      sup('ARE YOUR ATTACKS', t, 1.14, 3.96, 1484, { size: 80, from: 1.3, glowCol: 'rgba(255,110,30,.7)' });
    });
  }
  // ======================= 1. THE HOOK: four aces on the long diagonal, and the champion falls ==================
  {
    const O = 2.0, c = 'hook', e = evs(c);
    const K = [[O, e.tp(1) - 2], [O + .29, e.tp(3)], [O + .36, e.lit], [O + .54, e.lit5], [O + .79, e.lit5 + 2], [O + .8, e.ban], [O + .98, e.ban + 8], [O + 1.04, e.hit], [O + 2.04, Math.min(e.hit + 42, e.modal - 1)]];
    const f = RM(K), tH = O + 1.04, tD = RMinv(K, e.hit + 27), tA = RMinv(K, e.tp(1)), tB = RMinv(K, e.tp(3));
    HITS.push([O, 18, 7], [tA, 12, 8], [tB, 14, 8], [tH, 30, 6]);
    clipCues(c, x => RMinv(K, x), O, O + 2.04);
    cue(O, 'boom', .8); cue(O, 'thump', 1); cue(tA, 'slam', 1); cue(tA, 'thump', .9); cue(tB, 'slam', .9); cue(tB, 'thump', .8);
    cue(tH, 'boom', 1); cue(tD, 'mob_die', 1.1); cue(tD, 'thump', .6); cue(O + .8, 'whoosh', .3, 1.4);
    S(O, O + 2.04, (t) => {
      const cam = camMix(camK(1.04, .5, .44), camK(1.12, .5, .42), E.io2(seg(t, O, O + 1.5)) * .6 + .4 * E.out3(seg(t, tH, tH + .4)));
      look(c, f(t), cam);
      foeHit(t, tH, c, cam, e.dmg, { big: 1.2 });
      { const L = lay(c); if (L) { const [x, y] = scr(cam, ...mid(L.fart)); sparks(t, tD, x, y, { col: 'rgba(225,225,235,1)', n: 70, v: 900, seed: 44, grav: -200 }); } }
      flash(t, O, .3, '#fff', .5);
      band(t, 1.04, O + 1.96, 1300, BAND[1], .95);
      sup('POKER HANDS', t, 1.04, O + 1.96, 1402, { size: 92, from: 1.3, noblur: true });
      sup('ARE YOUR ATTACKS', t, 1.14, O + 1.96, 1484, { size: 80, from: 1.3, glowCol: 'rgba(255,110,30,.7)' });
      flash(t, tH, .25, '#fff2e0', .45);
      fill('#000', seg(t, O + 1.97, O + 2.04));
    });
  }
  // ======================= one deck: the nine, then both hands, dealt from the same deck =========================
  const TUT = { board: { 6: '9g', 7: '2t', 8: 'Je', 11: 'Kb', 12: 'Ke', 13: '7t', 16: '5b', 17: 'Qt', 18: '3g' }, hand: ['Kt', '7g', '4e', 'Jb'], fhand: ['5e', 'Qg', '8t', '2b'] };
  {
    const c = 'tut', tSw = 5.74, kSw = 40, D0 = 4.04;
    const order = [6, 7, 8, 13, 18, 17, 16, 11], tc = i => 4.14 + i * .085, th = j => 4.86 + j * .085, tMid = [5.54, 5.74];
    order.forEach((_, i) => { if (i % 2 === 0) cue(tc(i) + .16, 'place', 2.4, 1.2 + i * .03); });
    for (let j = 0; j < 8; j += 2) cue(th(j) + .18, 'place', 2.2, 1.3 + j * .04);
    cue(tMid[1], 'place', 2.6, 1.6);
    cue(D0, 'thump', .9); cue(D0, 'whoosh', .5, .9); cue(tMid[0], 'shimmer', .5); cue(tSw, 'slam', .7); cue(tSw, 'thump', .6);
    S(D0, 6.04, (t) => {
      const L = META[c].lays['45']; if (!L) return;
      const cam = camMix(G0, camK(1.03, .5, .45), E.io2(seg(t, D0, 6.04)));
      if (t < tSw) {
        look(c, 0, cam, { taps: false });
        const deck = scr(cam, ...mid(L.cells[12])), back = I('hd/back.webp'), dw = 120, dh = dw / .714;
        // the deck: a stack of backs over the middle stone, thinning as it deals
        const left = 17 - order.filter((_, i) => t >= tc(i)).length - [...Array(8).keys()].filter(j => t >= th(j)).length;
        const da = seg(t, D0, D0 + .08) * (1 - seg(t, tMid[0] + .02, tMid[0] + .14)), dy = deck[1] - 30 - 60 * (1 - E.out3(seg(t, D0, D0 + .2)));
        if (da > 0) for (let k = 0; k < Math.ceil(left / 2) + 1; k++) flatCard(back, back, deck[0] + k * .6, dy - k * 2.2, dw, dh, { flip: 1, alpha: da, lift: .25 });
        const from = [deck[0], dy - left * 1.1, dw, dh];
        order.forEach((i, k) => { const [r, s] = pc(TUT.board[i]); dealt(t, tc(k), tc(k) + .18, I(BOARD(r, s)), from, onScr(cam, L.cells[i], .833, .93), { arc: 60, spin: (k % 2 ? -1 : 1) * .5 }); });
        for (let j = 0; j < 8; j++) {
          const foe = j % 2 === 0, q = j >> 1, [r, s] = pc(foe ? TUT.fhand[q] : TUT.hand[q]);
          dealt(t, th(j), th(j) + .2, I(foe ? BOARD(r, s) : CARD(r, s)), from, onScr(cam, (foe ? L.fhand : L.hand)[q]), { arc: foe ? 140 : 50, spin: foe ? -.6 : .6 });
        }
        // the deck's last card, the King of Embers, onto the middle stone
        const [r, s] = pc(TUT.board[12]);
        dealt(t, tMid[0], tMid[1], I(BOARD(r, s)), [deck[0], dy, dw, dh], onScr(cam, L.cells[12], .833, .93), { arc: 30, spin: .2 });
      } else {
        look(c, kSw + (t - tSw) * FPS * .5, cam, { taps: false });
      }
      flash(t, tSw, .18, '#fff', .3);
      band(t, D0, 5.95, 432, 566);
      sup('ONE SHARED DECK', t, D0, 4.82, 536, { size: 96, from: 1.25 });
      sup('BOTH HANDS FACE UP', t, 4.86, 5.95, 536, { size: 88, glowCol: 'rgba(255,120,30,.8)' });
    });
  }
  // ======================= the first strike, in four framings: the pick, card one, the far end, the line ========
  {
    const c = 'tut', e = evs(c), tp = e.tp, tH = 9.54, M = META[c], L = M.lays['55'] || M.lays['45'];
    const b1 = banF(c, /Full House/), lit = evf(c, f => f.lit >= 1), lit5 = evf(c, f => f.lit === 5);
    const K = [[6.04, 44], [6.29, tp(0)], [6.54, tp(0) + 6], [6.79, tp(1)], [7.29, tp(2) + 1], [7.79, tp(3) - 1], [8.04, tp(3)], [8.04 + (lit - tp(3)) / FPS, lit], [8.04 + (lit5 - tp(3)) / FPS, lit5], [8.87, lit5 + 2], [8.871, b1], [9.35, b1 + 22], [9.534, e.hit - 2], [tH, e.hit], [10.54, e.hit + 30]];
    const f = RM(K);
    HITS.push([6.79, 10, 9], [8.04, 14, 8], [tH, 28, 6]);
    clipCues(c, x => RMinv(K, x), 6.04, 10.54, { duck: false });
    for (let k = 1; k <= 5; k++) cue(RMinv(K, evf(c, f => f.lit >= k)), 'tick', 4.5, 1 + k * .12);
    cue(7.4, 'riser', 1.9, 1.3); cue(8.87, 'swell', .9); cue(8.87, 'shimmer', .5);
    cue(6.04, 'whoosh', .45, 1.3); cue(6.54, 'whoosh', .4, 1.4); cue(7.29, 'whoosh', .6, 1.5); cue(8.04, 'slam', .7); cue(tH, 'boom', .9);
    const hand0 = fxy(L.hand[0]), c10 = fxy(L.cells[10]), c12 = fxy(L.cells[12]), c14 = fxy(L.cells[14]);
    const F1 = camK(2.0, hand0[0] + .06, hand0[1]), F2 = camK(1.85, (c10[0] + c12[0]) / 2, c10[1]), F3 = camK(1.85, (c12[0] + c14[0]) / 2, c14[1]), F4a = camK(1.3, .5, c12[1]), F4b = camK(1.42, .5, c12[1]);
    S(6.04, 10.54, (t) => {
      let cam;
      if (t < 6.54) cam = camMix(G0, F1, E.io3(seg(t, 6.04, 6.2)));
      else if (t < 7.29) cam = camMix(F1, F2, E.io3(seg(t, 6.54, 6.7)));
      else if (t < 8.04) cam = camMix(F2, F3, E.io3(seg(t, 7.29, 7.45)));
      else if (t < 9.3) cam = camMix(camMix(F3, F4a, E.io3(seg(t, 8.12, 8.4))), F4b, E.io2(seg(t, 8.4, 9.3)));
      else cam = camMix(F4b, G0, E.io3(seg(t, 9.3, 9.5)));
      // motion blur through the whips
      const wp = a => seg(t, a, a + .08) * (1 - seg(t, a + .08, a + .16));
      const whip = Math.max(wp(6.54), wp(7.29)) * 2;
      look(c, f(t), cam, whip > .05 ? { filter: `contrast(1.06) saturate(1.1) blur(${(whip * 8).toFixed(1)}px)` } : {});
      slamCard(t, 7.82, 8.04, I(CARD(7, 3)), cam, L.cells[14]);
      if (t > 8.04 && t < 8.3) ring(t, 8.06, ...scr(cam, ...mid(L.cells[14])), { dur: .4, r1: 420 });
      foeHit(t, tH, c, cam, e.dmg, { L });
      flash(t, tH, .3, '#fff2d8', .45);
      band(t, 6.04, 7.23, 236, 368);
      sup('LAY TWO CARDS', t, 6.04, 7.2, 338, { size: 100, from: 1.25 });
      band(t, 7.29, 8.85);
      sup('ONE AT EACH END', t, 7.29, 7.98, SUPY, { size: 96 });
      sup('MAKE A LINE OF FIVE', t, 8.04, 8.85, SUPY, { size: 88 });
      fill('#000', seg(t, 10.45, 10.54) * .6);
    });
  }
  // ======================= every hand is a weapon: the struck line, held =========================================
  {
    const c = 'tut', lit5 = evf(c, f => f.lit === 5), L = META[c].lays['55'] || META[c].lays['45'];
    cue(10.54, 'whoosh', .4, .8); cue(11.29, 'boom', .9); cue(11.29, 'shimmer', .6); cue(11.54, 'thump', .7); cue(11.79, 'thump', .7);
    HITS.push([11.29, 22, 6]);
    S(10.54, 12.6, (t) => {
      const cam = camK(lerp(1.4, 1.68, E.out2(seg(t, 10.54, 12.54))), .5, fxy(L.cells[12])[1]);
      const br = t < 11.29 ? lerp(.3, .5, seg(t, 10.54, 11.29)) : .55 + .45 * Math.exp(-3 * (t - 11.29));
      look(c, lit5 + 1, cam, { taps: false, filter: `contrast(1.1) saturate(1.15) brightness(${br.toFixed(3)})` });
      beam(t, 11.29, 11.5, cam, [10, 11, 12, 13, 14].map(i => L.cells[i]), '255,200,120');
      embers(t, { n: 60, seed: 21, speed: 1.2 });
      flash(t, 11.29, .3, '#fff0d0', .7);
      const vg = g.createLinearGradient(0, 0, 0, H); vg.addColorStop(0, 'rgba(0,0,0,.98)'); vg.addColorStop(.23, 'rgba(0,0,0,.96)'); vg.addColorStop(.31, 'rgba(0,0,0,0)'); vg.addColorStop(.7, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
      sup('EVERY HAND', t, 10.54, 12.45, 300, { size: 118, from: 1.15, noblur: true });
      sup('IS A WEAPON', t, 11.29, 12.45, 430, { size: 118, from: 1.15, glowCol: 'rgba(255,100,30,.9)' });
      fill('#000', seg(t, 12.44, 12.54));
    });
  }
  // ======================= the road, and the lords at its end in shadow ===========================================
  cue(12.54, 'whoosh', .5, .7); cue(13.6, 'riser', 1); cue(15.04, 'boss_roar', .5, .8); cue(15.04, 'thump', .5); cue(15.2, 'thump', .55); cue(15.36, 'thump', .6);
  cue(15.04, 'swell', 1);
  S(12.54, 15.6, (t) => {
    const p = seg(t, 12.54, 15.3);
    clip('road4', 4 + (t - 12.54) * FPS * .6, { z: lerp(1.2, 1.5, E.io2(p)), cx: .5, cy: lerp(.55, .32, E.io2(p)), filter: 'saturate(.95) brightness(.98)', taps: false });
    { const z = lerp(1.2, 1.5, E.io2(p)), py = scr({ z, cx: .5, cy: lerp(.55, .32, E.io2(p)) }, 0, 1770)[1];
      if (py < H) { const mg = g.createLinearGradient(0, py - 60, 0, py); mg.addColorStop(0, 'rgba(0,0,0,0)'); mg.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = mg; g.fillRect(0, py - 60, W, 60); g.fillStyle = '#000'; g.fillRect(0, py, W, H - py); } }
    fill('rgba(40,6,6,1)', .18);
    const lg = g.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, 'rgba(0,0,0,.8)'); lg.addColorStop(.35, 'rgba(0,0,0,.1)'); lg.addColorStop(.7, 'rgba(0,0,0,.1)'); lg.addColorStop(1, 'rgba(0,0,0,.8)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
    embers(t, { n: 50, a: .7, seed: 15 });
    band(t, 12.79, 14.95, 830, 1020, .7);
    sup('FIGHT YOUR WAY', t, 12.79, 14.95, 905, { size: 100 });
    sup('TO THE LAST LORD', t, 13.29, 14.95, 1000, { size: 92, glowCol: 'rgba(255,70,30,.85)' });
    [[15.04, 2], [15.2, 3], [15.36, 4]].forEach(([t0, i]) => {
      if (t < t0 || t >= t0 + .15) return;
      const Lr = LORDS[i], im = Lr && I('assets/' + Lr.art.file); fill('#000', .78); fill('rgba(150,10,0,1)', .35, 'lighter');
      if (ok(im)) {
        const A = Lr.art, k = Math.min(1000 / A.w, 1150 / A.h) * (1 + .5 * (t - t0)), w = A.w * k, h = A.h * k;
        g.save(); g.imageSmoothingEnabled = false; g.filter = 'brightness(0) drop-shadow(0 0 26px rgba(255,60,30,1)) drop-shadow(0 0 60px rgba(255,40,10,.8))';
        g.drawImage(im, A.x, A.y, A.w, A.h, W / 2 - w / 2, 1350 - h, w, h); g.restore();
      }
    });
    fill('#000', seg(t, 15.44, 15.54));
  });
  S(15.54, 16.04, () => fill('#000'));

  // ======================= II. THE DROP: a straight flush in Blades, slammed onto the ends of a column ===========
  {
    const c = 'drop', e = evs(c), L = lay(c), tH = 17.54, tD = 18.04;
    const K = [[16.0, e.tp(1) - 1], [16.04, e.tp(1)], [16.54, e.tp(3)], [16.6, e.lit], [16.6 + (e.lit5 - e.lit) / FPS, e.lit5], [17.02, e.lit5 + 2], [17.03, e.ban], [17.45, e.ban + 13], [tH, e.hit], [tD, e.hit + 23], [18.29, Math.min(e.hit + 33, e.modal - 1)]];
    const f = RM(K), col = [2, 7, 12, 17, 22];
    HITS.push([16.04, 30, 6], [16.54, 22, 7], [17.03, 14, 8], [tH, 34, 5], [tD, 20, 7]);
    cue(16.04, 'boom', 1.1); cue(16.04, 'slam', 1); cue(16.54, 'slam', .95); cue(16.29, 'whoosh', .4, 1.5);
    cue(tH, 'boom', 1.3); cue(tH, 'hit_heavy', 1); cue(tH - .1, 'whoosh', .6, 1.6); cue(17.03, 'crit', .8); cue(16.98, 'swell', 1.4); cue(16.55, 'riser', 1.2, 1.5);
    cue(tD, 'mob_die', 1.4); cue(tD, 'boom', 1.2); cue(tD, 'thump', 1.0); cue(tD, 'hit_heavy', .7, .8);
    clipCues(c, x => RMinv(K, x), 16.6, 18.29, { taps: false, duck: false });
    const cc = fxy(L.cells[12]), Fa = camK(1.22, cc[0], cc[1]), Fb = camK(1.36, cc[0], cc[1]), Fw = camK(1.04, .5, .44), Ff = camK(1.22, .5, (L.fart[1] + L.fart[3] / 2) / FH);
    S(16.04, 18.29, (t) => {
      const bump = Math.exp(-9 * Math.max(0, t - 16.04)) * (t >= 16.04) + Math.exp(-9 * Math.max(0, t - 16.54)) * (t >= 16.54);
      let cam = camMix(camMix(Fa, Fb, E.io2(seg(t, 16.04, 16.9))), Fw, E.out3(seg(t, 16.95, 17.1)));
      cam = { ...cam, z: cam.z * (1 + .035 * bump) };
      if (t >= 17.4) { cam = camMix(Fw, Ff, E.io3(seg(t, 17.4, tH))); cam = { ...cam, z: cam.z * (1 + .05 * E.io2(seg(t, tH, 18.29))) }; }
      const whip = seg(t, 17.4, 17.47) * (1 - seg(t, 17.47, tH)) * 2;
      look(c, f(t), cam, { taps: false, filter: `contrast(1.08) saturate(1.12)${whip > .05 ? ` blur(${(whip * 10).toFixed(1)}px)` : ''}` });
      if (t < 17.4) {
        slamCard(t, 15.96, 16.06, I(CARD(5, 0)), cam, L.cells[2]);
        slamCard(t, 16.46, 16.56, I(CARD(9, 0)), cam, L.cells[22]);
        ring(t, 16.06, ...scr(cam, ...mid(L.cells[2])), { dur: .5, r1: 600 }); ring(t, 16.56, ...scr(cam, ...mid(L.cells[22])), { dur: .5, r1: 600 });
        beam(t, 16.6, 16.9, cam, col.map(i => L.cells[i]), '170,200,240');
      }
      flash(t, 16.04, .3, '#fff', .8); flash(t, 16.54, .2, '#fff', .35); flash(t, tH, .25, '#eef4ff', .55);
      foeHit(t, tH, c, cam, e.dmg, { col: '170,200,255', big: 1.2, life: .6 });
      // the foe dies on the accent: ash off the portrait, a cold ring
      { const [x, y] = scr(cam, ...mid(L.fart)); sparks(t, tD, x, y, { col: 'rgba(220,228,255,1)', n: 90, v: 1000, seed: 47, grav: -250 }); ring(t, tD, x, y, { col: '200,215,255', r1: 700, dur: .4, w: 14 }); flash(t, tD, .2, '#eef4ff', .3); }
      band(t, 16.1, 17.4, 236, 368);
      sup('ACROSS THE BOARD', t, 16.29, 16.85, 338, { size: 100 });
      sup('THROUGH THE MIDDLE', t, 16.88, 17.4, 338, { size: 90 });
    });
  }
  // ======================= bigger hand, bigger hit: the hands, in real cards ======================================
  {
    const HS = [['PAIR', 1, [[13, 0], [13, 1], [7, 2], [4, 3], [2, 0]]], ['FLUSH', 5, [[13, 1], [11, 1], [8, 1], [5, 1], [3, 1]]], ['FULL HOUSE', 6, [[12, 0], [12, 1], [12, 3], [9, 2], [9, 0]]],
      ['FOUR OF A KIND', 8, [[14, 0], [14, 1], [14, 2], [14, 3], [6, 0]]], ['ROYAL FLUSH', 15, [[10, 1], [11, 1], [12, 1], [13, 1], [14, 1]]]];
    const at = i => 18.29 + i * .25;
    HS.forEach((h, i) => { cue(at(i), i === 4 ? 'chord' : 'slam', i === 4 ? 1 : .55, 1 + i * .07); cue(at(i), 'tick', .8, 1 + i * .15); });
    cue(19.29, 'boom', .6); HITS.push([19.29, 20, 7]);
    S(18.29, 20.04, (t) => {
      fill('#08060a');
      const bg = g.createRadialGradient(W / 2, H * .45, 0, W / 2, H * .45, H * .6); bg.addColorStop(0, 'rgba(80,34,14,.9)'); bg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      embers(t, { n: 80, seed: 17, speed: 1.4 });
      let k = 0; for (let i = 0; i < HS.length; i++) if (t >= at(i)) k = i;
      const [nm, m, cards] = HS[k], lt = t - at(k), last = k === 4;
      if (last) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55 * seg(t, 19.29, 19.45); g.drawImage(glow('rgba(255,130,40,1)'), W / 2 - 620, 880 - 420, 1240, 840); g.restore(); }
      cards.forEach(([r, s], j) => {
        const p = E.out5(seg(t, at(k) + j * .02, at(k) + j * .02 + .16)), ang = (j - 2) * .16, piv = 1300;
        card3d(I(CARD(r, s)), I('hd/back.webp'), { x: W / 2 + Math.sin(ang) * piv, y: 860 - Math.cos(ang) * piv + piv + 60 * (1 - p), w: 250 * (last ? 1 + .04 * seg(t, 19.29, 20.04) : 1), ry: lerp(1.2, 0, p), rz: ang, alpha: seg(t, at(k), at(k) + .04), glowCol: null });
      });
      text(nm, SX, 1290, { size: last ? 104 : 92, weight: 900, fill: 'gold', track: .04, scale: lerp(1.3, 1, E.out5(clamp(lt / .14))), glowCol: last ? 'rgba(255,140,40,.95)' : 'rgba(255,140,40,.5)', maxW: 860 });
      text('×' + m, SX, 1450, { size: last ? 180 : 146, weight: 900, fill: 'gold', track: 0, scale: lerp(1.5, 1, E.out5(clamp(lt / .14))), glowCol: 'rgba(255,120,30,.9)', glowR: 50, maxW: 860 });
      sup('BIGGER HAND', t, 18.29, 19.95, 300, { size: 108, from: 1.2 });
      sup('BIGGER HIT', t, 19.29, 19.95, 430, { size: 108, glowCol: 'rgba(255,90,30,.9)' });
      if (last) { flash(t, 19.29, .25, '#ffe0a0', .3); sparks(t, 19.29, W / 2, 900, { n: 80, seed: 9, v: 1400 }); }
      fill('#000', seg(t, 19.96, 20.04));
    });
  }
  // ======================= the runes: the line lights, its suit wakes, its sign lifts off the line to the foe ====
  {
    const R = [['rend', [1, 21], 'BLADES REND', 'THE BLOW HITS HARDER'], ['burn', [15, 19], 'EMBERS BURN', 'FIRE FOR THREE TURNS'],
      ['freeze', [5, 9], 'TIDES CHILL', 'ALL FIVE: THE FOE LOSES A TURN'], ['leech', [5, 9], 'GRAVES LEECH', 'THEIR BLOOD MENDS YOURS']];
    const SND = ['crit', 'fire', 'cold', 'shadow'];
    R.forEach(([c, ends, nm, ln], s) => {
      const a = 20.04 + s, e = evs(c), L = lay(c), su = SUITS2[s], cells = lineOf(...ends);
      const after = e.post > e.hit ? e.post : e.hit + 6;
      const K = [[a, e.lit - 1], [a + .15, e.lit5], [a + .22, e.lit5 + 2], [a + .23, e.hit - 5], [a + .494, e.hit - 2], [a + .5, e.hit], [a + .7, after], [a + 1.04, after + 10]];
      const f = RM(K), tH = a + .5, tL = a + .22;
      HITS.push([a, 12, 9], [tH, 22, 7]);
      cue(a + .15, SND[s], .9); cue(tL, 'whoosh', .5, 1.6); cue(tH, 'slam', .6);
      clipCues(c, x => RMinv(K, x), a, a + 1.0, { taps: false, duck: false });
      const cam = s === 3 ? camK(1.0) : camK(1.04, .5, .4);
      S(a, a + 1.04, (t) => {
        look(c, f(t), cam, { taps: false, filter: 'contrast(1.08) saturate(1.15)' });
        if (!L) return;
        // the suit wakes on the line: each card of it ringed in the suit's colour
        cells.forEach((i, k) => cardRing(t, a + .04 * k, tL + .05, cam, L.cells[i], su.rgb, k));
        const [lx, ly] = scr(cam, ...mid(L.cells[cells[2]])), [fx, fy] = scr(cam, ...mid(L.fart));
        const em = I(`parts/ace_${su.id}.webp`), p = seg(t, tL, tH);
        if (ok(em) && t >= tL - .06 && t < tH + .04) {
          const ee = E.in2(p), x = lerp(lx, fx, ee), y = lerp(ly, fy, ee) - Math.sin(Math.PI * p) * 140, sz = lerp(300, 200, ee) * E.back(seg(t, tL - .06, tL + .1));
          g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .85; g.drawImage(glow(`rgba(${su.rgb},1)`), x - sz, y - sz, sz * 2, sz * 2); g.restore();
          g.save(); g.translate(x, y); g.rotate(p * 2.4); g.drawImage(em, -sz / 2, -sz / 2, sz, sz); g.restore();
        }
        foeHit(t, tH, c, cam, e.dmg, { col: su.rgb, life: .22, dy: -70 });
        band(t, a - .02, a + 1.0);
        text(nm, SX, SUPY2[0], { size: 84, weight: 900, fill: s === 0 ? 'gold' : su.col, track: .05, alpha: clamp((t - a) / .06), scale: lerp(1.3, 1, E.out5(seg(t, a, a + .18))), glowCol: `rgba(${su.rgb},.9)`, glowR: 36, maxW: 860 });
        line2(ln, t, a + .08, a + 1.0);
      });
    });
  }
  // ======================= a Hollow card is wild: it becomes the fifth Queen =====================================
  {
    const c = 'five', e = evs(c), L = lay(c), tH = 27.29;
    const K = [[24.04, 3], [24.9, e.tp(1)], [25.2, e.tp(2) - 2], [25.6, e.tp(2) + 3], [25.95, e.tp(3)], [26.1, e.lit], [26.1 + (e.lit5 - e.lit) / FPS, e.lit5], [26.53, e.lit5 + 2], [26.54, e.ban], [27.0, e.ban + 14], [tH, e.hit], [28.04, e.hit + 22]];
    const f = RM(K), tJ = RMinv(K, e.tp(3)), jt = META[c].taps[2];
    HITS.push([26.54, 14, 8], [tH, 30, 6]);
    clipCues(c, x => RMinv(K, x), 24.04, 28.0);
    cue(tJ, 'shimmer', .9); cue(tJ + .25, 'slam', .5, 1.3); cue(tH, 'boom', .8); cue(24.04, 'whoosh', .5, 1.2);
    const Fh = camK(2.0, jt.x / FW, jt.y / FH);
    S(24.04, 28.04, (t) => {
      const hz = E.io2(seg(t, 24.95, 25.25)) * (1 - E.io2(seg(t, 25.6, 25.9)));
      const cam = camMix(camK(1.02, .5, .45), Fh, hz);
      look(c, f(t), cam);
      if (L && t > tJ + .1 && t < tJ + 1.0) {
        const [x, y] = scr(cam, ...mid(L.cells[19])), p = seg(t, tJ + .1, tJ + .3), a = 1 - seg(t, tJ + .75, tJ + 1.0);
        g.save(); g.globalAlpha = a * .92;
        text('Q', x, y + 46, { size: 180 * lerp(1.8, 1, E.out5(p)) * cam.z / .92, weight: 900, fill: 'gold', track: 0, glowCol: 'rgba(200,130,255,1)', glowR: 50, alpha: clamp(p * 3), maxW: 900 });
        g.restore();
        ring(t, tJ + .25, x, y, { col: '200,150,255', r1: 420, dur: .45 });
      }
      foeHit(t, tH, c, cam, e.dmg, { col: '200,140,255' });
      flash(t, 24.04, .2, '#fff', .6);
      const off = hz > .02 ? 1 - hz : 1;
      g.save(); g.globalAlpha = off; band(t, 24.3, 27.95); sup('THE JOKER IS WILD', t, 24.3, 27.95, SUPY, { size: 92, glowCol: 'rgba(190,120,255,.8)' }); g.restore();
      fill('#000', seg(t, 27.94, 28.04));
    });
  }
  // ======================= the foe's turn: the Dealer filches your nine and strikes you with it ==================
  {
    const c = 'foeturn', e = evs(c), L = lay(c), M = META[c];
    const fk = banF(c, /^Filch/), st = evf(c, f => f.fl.includes('Stolen')), mv = nChange(c, 2, st, 1);
    const p1 = nChange(c, 0, mv, 1), p2 = nChange(c, 0, p1, 1), fb = banF(c, /Four|Full|Three|Flush|Straight|Pair/), hurt = evf(c, f => f.hurt);
    const tS = 29.04, tF = 29.2, tA = 29.6, tH = 31.54, gone = mv - 1, yt = evf(c, f => f.ban.some(b => /Your Turn/.test(b)));
    const K = [[28.04, 38], [29.0, st - 1], [tS, st], [tF, gone], [tA - .001, gone + .9], [tA, mv + 10], [29.75, p1 - 4], [29.9, p1], [30.15, p2], [30.29, e.lit], [30.29 + (e.lit5 - e.lit) / FPS, e.lit5], [31.0, e.lit5 + 1.9], [31.01, fb], [31.4, fb + 12], [tH, hurt], [32.04, Math.min(hurt + 10, yt - 1)]];
    const f = RM(K);
    HITS.push([28.29, 12, 8], [tH, 38, 5]);
    clipCues(c, x => RMinv(K, x), 28.04, 32.0, { taps: false });
    cue(tH, 'boom', .9); cue(28.04, 'whoosh', .5, 1.1); cue(tS, 'whoosh', .7, 1.3); cue(tA, 'slam', .5, 1.2); cue(29.9, 'place', 1.6, 1.1); cue(30.15, 'place', 1.6, 1.0);
    // the stolen card: your hand's first, then the foe's last; where it is laid
    const L2 = M.lays['75'] || L, sid = L.handIds[0], from = L.hand[0], to = L2.fhand[L2.fhandIds.indexOf(sid)] || L2.fhand[L2.fhand.length - 1];
    const cam0 = camK(1.0);
    S(28.04, 32.04, (t) => {
      const hz = E.out3(seg(t, tH - .04, tH + .3)), hb = L.hbar || L.hart, cam = camMix(cam0, camK(1.3, .5, (hb[1] + hb[3] / 2) / FH - .02), hz);
      look(c, f(t), cam, { taps: false, filter: 'contrast(1.08) saturate(1.1)' });
      // your nine, out of your hand and into the foe's
      // the nine in your hand, ringed while the FILCH banner says what is coming
      if (t < tS && from) { const r = onScr(cam, from); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = seg(t, 28.2, 28.35) * (.6 + .4 * Math.sin(t * 16)); g.strokeStyle = 'rgba(255,60,40,1)'; g.lineWidth = 9; g.shadowColor = 'rgba(255,40,20,1)'; g.shadowBlur = 36; rrect(r[0] - r[2] * .56, r[1] - r[3] * .54, r[2] * 1.12, r[3] * 1.08, 14); g.stroke(); g.restore(); }
      if (t >= tF && t < tA + .1 && from && to) {
        const p = E.io2(seg(t, tF, tA)), a = from, b = to, A = onScr(cam, a), B = onScr(cam, b);
        flatCard(I(CARD(9, 3)), I('hd/back.webp'), lerp(A[0], B[0], p), lerp(A[1], B[1], p) - Math.sin(Math.PI * p) * 260, lerp(A[2], B[2], p), lerp(A[3], B[3], p),
          { rot: Math.sin(Math.PI * p) * -.5, lift: .5 * Math.sin(Math.PI * p), alpha: 1 - seg(t, tA, tA + .1), glowCol: 'rgba(255,50,30,1)' });
      }
      if (t > tH - .04) { const [x, y] = scr(cam, ...mid(L.hart)), dk = g.createRadialGradient(x + 150, y - 40, 0, x + 150, y - 40, 420); dk.addColorStop(0, `rgba(0,0,0,${(.5 * hz).toFixed(3)})`); dk.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = dk; g.fillRect(0, 0, W, H); }
      fill('rgba(170,0,0,1)', .26 * Math.exp(-5 * Math.max(0, t - tH)) * (t > tH), 'lighter');
      heroHit(t, tH, c, cam, flAt(c, hurt));   // the game's own float is not painted: this is the blow's one number
      flash(t, 28.04, .2, '#fff', .5);
      band(t, tF, 30.9); sup('IT STEALS YOUR NINE', t, tF, 30.9, SUPY, { size: 84, glowCol: 'rgba(255,60,40,.85)' });
      band(t, tH, 31.98); sup('AND HITS YOU WITH IT', t, tH, 31.98, SUPY, { size: 84, glowCol: 'rgba(255,40,20,.9)' });
      fill('#000', seg(t, 31.96, 32.04));
    });
  }
  // ======================= III. six callings, in one breath ======================================================
  {
    const CL = [['barbarian', 'BARBARIAN'], ['rogue', 'ROGUE'], ['wizard', 'WIZARD'], ['necromancer', 'NECROMANCER'], ['ranger', 'RANGER'], ['paladin', 'PALADIN']];
    const at = i => 32.04 + i * .1;
    HITS.push([32.04, 22, 7]); cue(32.04, 'boom', .9);
    CL.forEach((c, i) => cue(at(i), 'slam', .6, 1 + i * .05));
    S(32.04, 33.04, (t) => {
      fill('#09070b');
      const tex = I('assets/tex/castle_ashlar.png'); if (ok(tex)) { g.save(); g.globalAlpha = .22; g.fillStyle = g.createPattern(tex, 'repeat'); g.fillRect(0, 0, W, H); g.restore(); }
      const bg = g.createRadialGradient(W / 2, H * .5, 0, W / 2, H * .5, H * .65); bg.addColorStop(0, 'rgba(80,36,14,.65)'); bg.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      embers(t, { n: 50, seed: 18 });
      CL.forEach(([id, nm], i) => {
        const t0 = at(i), p = E.out5(seg(t, t0, t0 + .2)); if (t < t0) return;
        const col = i % 2, row = Math.floor(i / 2), cx = 285 + col * 470, cy = 640 + row * 390;
        const im = I(`assets/sprites/select/hd/${id}.webp`), pulse = Math.exp(-8 * (t - t0));
        g.save(); g.globalAlpha = p; g.translate(cx, cy + 50 * (1 - p)); g.scale(.88, .88);
        g.fillStyle = 'rgba(10,8,8,.8)'; g.strokeStyle = '#b8892f'; g.lineWidth = 5; g.shadowColor = `rgba(255,160,60,${.4 + .6 * pulse})`; g.shadowBlur = 30 + 40 * pulse;
        g.beginPath(); g.rect(-215, -205, 430, 410); g.fill(); g.stroke(); g.shadowBlur = 0;
        if (ok(im)) { g.save(); g.beginPath(); g.rect(-210, -200, 420, 400); g.clip(); const s = 400 / im.naturalHeight * 1.55; g.filter = `brightness(${1 + .5 * pulse})`; g.drawImage(im, -im.naturalWidth * s / 2, -210, im.naturalWidth * s, im.naturalHeight * s); g.restore(); }
        const lg = g.createLinearGradient(0, 80, 0, 205); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,.9)'); g.fillStyle = lg; g.fillRect(-210, 80, 420, 125);
        g.restore();
        text(nm, cx, cy + 158 + 50 * (1 - p), { size: 42, weight: 900, fill: 'gold', track: .06, alpha: p, maxW: 360 });
      });
      sup('SIX HEROES', t, 32.04, 32.98, 300, { size: 112, from: 1.3 });
      fill('#000', seg(t, 32.98, 33.04));
    });
  }
  // ======================= their skills, ending in big numbers: Mark Prey and Bloodlust ===========================
  [['bloodlust', 33.04, 'BLOODLUST', 'TWO STRIKES IN ONE TURN', false], ['markprey', 34.54, 'MARK PREY', 'THE NEXT BLOW HITS TWICE AS HARD', true]].forEach(([c, a, nm, ln, last]) => {
    const M = META[c], L = lay(c), tp = M.taps.map(x => x.f), lits = litsOf(c), hits = hitsOf(c), bans = bansOf(c), mark = c === 'markprey';
    let K;
    if (mark) {
      // full resolve, the tap, the pips spent and the chip; the two cards; the line; the doubled blow on the beat (a + 1)
      const l5 = lit5After(c, lits[0]);
      K = [[a, 0], [a + .2, tp[0]], [a + .35, tp[0] + 10], [a + .55, tp[4] + 1], [a + .68, l5], [a + .7, bans[0][0]], [a + .88, bans[0][0] + 18], [a + 1.0, hits[0][0]], [a + 1.5, hits[0][0] + 15]];
    } else {
      // full resolve, the tap; strike one (blow on a + .75); strike two (blow on a + 1.25)
      const l5a = lit5After(c, lits[0]), l5b = lit5After(c, lits[1]);
      K = [[a, 0], [a + .17, tp[0]], [a + .3, tp[0] + 8], [a + .45, tp[4] + 1], [a + .55, l5a], [a + .6, bans[0][0] + 2], [a + .68, bans[0][0] + 14], [a + .75, hits[0][0]], [a + .8, hits[0][0] + 4], [a + .95, tp[8] + 1], [a + 1.06, l5b], [a + 1.12, bans[1][0] + 2], [a + 1.25, hits[1][0]], [a + 1.5, hits[1][0] + 8]];
    }
    const f = RM(K);
    hits.forEach(([h]) => { const th = RMinv(K, h); if (th >= a && th < a + 1.5) { HITS.push([th, mark ? 34 : 24, mark ? 5 : 7]); cue(th, 'boom', mark ? 1.1 : .7); } });
    cue(a, 'whoosh', .5, 1.3); cue(RMinv(K, tp[0]), mark ? 'crit' : 'boss_roar', .7, mark ? 1 : 1.3); cue(RMinv(K, tp[0]), 'ui_click', 1);
    clipCues(c, x => RMinv(K, x), a, a + 1.5, { taps: false, duck: false });
    S(a, a + 1.5, (t) => {
      const cam = camK(1.04, .5, .42);
      look(c, f(t), cam, { filter: 'contrast(1.08) saturate(1.12)' });
      hits.forEach(([h, d], j) => { const th = RMinv(K, h); foeHit(t, th, c, cam, d, { col: mark ? '120,255,170' : '255,90,60', big: mark ? 1.3 : 1.1, life: !mark && j === 0 ? .45 : 1.3 }); });
      flash(t, a, .15, '#fff', .45);
      band(t, a - .02, a + 1.48);
      text(nm, SX, SUPY2[0], { size: 88, weight: 900, fill: 'gold', track: .05, alpha: clamp((t - a) / .06), scale: lerp(1.3, 1, E.out5(seg(t, a, a + .18))), glowCol: mark ? 'rgba(120,255,170,.8)' : 'rgba(255,70,30,.9)', glowR: 36, maxW: 860 });
      line2(ln, t, a + .08, a + 1.48);
      if (last) fill('#000', seg(t, a + 1.44, a + 1.5));
    });
  });
  // ======================= five lands: one climb up the road, green to red =======================================
  {
    const LANDS = [['I', 'THE HERRINGTON ROAD'], ['II', 'GALLOWMERE BARROW'], ['III', 'THORNWALL KEEP'], ['IV', "THE DEPTHS' EDGE"], ['V', 'CASTLE VELSCOUR']];
    const at = i => 36.04 + i * .375, cropY = 140, cropH = 1600, mh = W * cropH / FW;
    LANDS.forEach((l, i) => { cue(at(i), 'whoosh', .55, 1.0 + i * .08); cue(at(i) + .02, 'thump', .55); });
    cue(at(4), 'boom', .6); HITS.push([at(4), 18, 7]);
    const pos = t => { let P = 0; for (let i = 0; i < 4; i++) P += E.io3(clamp((t - at(i) - .26) / .115)); return P; };
    S(36.04, 38.04, (t) => {
      fill('#000');
      const P = pos(t), vel = Math.abs(pos(t + .02) - pos(t - .02)) / .04;
      const draw = (off, a) => {
        for (let i = 0; i < 5; i++) {
          const y = H / 2 - mh / 2 + (P - i) * mh + off;
          if (y > H || y + mh < 0) continue;
          const im = I(frameSrc(`road${i}`, 30)); if (!ok(im)) continue;
          g.save(); g.globalAlpha = a; g.drawImage(im, 0, cropY, FW, cropH, 0, y, W, mh); g.restore();
        }
      };
      if (vel > .5) { for (let k = -3; k <= 3; k++) draw(k * vel * 10, .2); } else draw(0, 1);
      const lg = g.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, 'rgba(0,0,0,.85)'); lg.addColorStop(.25, 'rgba(0,0,0,0)'); lg.addColorStop(.62, 'rgba(0,0,0,.1)'); lg.addColorStop(1, 'rgba(0,0,0,.9)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
      const k = Math.round(P), lt = t - at(Math.min(4, Math.floor(P + .02)));
      band(t, 36.04, 37.98);
      const pun = lerp(1.25, 1, E.out5(clamp(lt / .12))), la = 1 - clamp(vel / 3);
      text(LANDS[k][0], SX, 1470, { size: 110, weight: 900, fill: 'gold', track: .04, alpha: la, scale: pun, maxW: 860 / pun });
      sup('FIVE LANDS', t, 36.04, 37.95, 260, { size: 112, from: 1.3, drift: .02 });
      fill('#000', seg(t, 37.96, 38.04));
    });
  }
  // ======================= one card, two lines: a row and the long diagonal at once ==============================
  {
    const c = 'double', M = META[c], L = lay(c), tp = M.taps.map(x => x.f), lits = litsOf(c), hits = hitsOf(c), bans = bansOf(c);
    const l5a = lit5After(c, lits[0]), l5b = lit5After(c, lits[1] || lits[0]);
    // the 5♠ lands on 38.04 and finishes two lines at once: the row lights, its banner (Double line), its blow; then the diagonal
    const K = [[38.0, tp[1] - 1], [38.04, tp[1]], [38.04 + (lits[0] - tp[1]) / FPS, lits[0]], [38.04 + (l5a - tp[1]) / FPS, l5a], [38.79, l5a + 2], [38.8, bans[0][0]], [38.95, bans[0][0] + 8], [39.04, hits[0][0]], [39.2, hits[0][0] + 6], [39.29, lits[1]], [39.45, l5b], [39.5, bans[1][0]], [39.66, bans[1][0] + 8], [39.79, hits[1][0]], [40.04, hits[1][0] + 7]];
    const tL1 = RMinv(K, lits[0]), tL2 = RMinv(K, lits[1]), d1 = RMinv(K, l5a) - tL1, d2 = RMinv(K, l5b) - tL2;
    const f = RM(K);
    HITS.push([38.04, 30, 6], [39.04, 22, 7], [39.79, 26, 6]);
    cue(38.04, 'slam', 1.1); cue(38.04, 'boom', .8); cue(39.04, 'boom', .6); cue(39.79, 'boom', .8);
    clipCues(c, x => RMinv(K, x), 38.1, 40.04, { taps: false, duck: false });
    S(38.04, 40.04, (t) => {
      const cam = camK(1.06, .5, .42);
      look(c, f(t), cam, { taps: false, filter: 'contrast(1.08) saturate(1.12)' });
      slamCard(t, 37.94, 38.04, I(CARD(5, 0)), cam, L.cells[0]);
      ring(t, 38.05, ...scr(cam, ...mid(L.cells[0])), { dur: .5, r1: 700 });
      cardRing(t, 38.08, 38.95, cam, L.cells[0], '255,210,120');
      // the game strikes the row first, then the diagonal: the light runs each as the game lights it
      beam(t, tL1, tL1 + d1, cam, [0, 1, 2, 3, 4].map(i => L.cells[i]));
      beam(t, tL2, tL2 + d2, cam, [0, 6, 12, 18, 24].map(i => L.cells[i]));
      hits.forEach(([h, d], j) => foeHit(t, RMinv(K, h), c, cam, d, { life: j === 0 ? .62 : 1.3 }));
      flash(t, 38.04, .22, '#fff', .55);
      band(t, 38.04, 39.98);
      sup('ONE CARD', t, 38.04, 38.98, SUPY, { size: 104 });
      sup('TWO LINES', t, 39.04, 39.98, SUPY, { size: 104, glowCol: 'rgba(255,120,30,.85)' });
    });
  }
  // ======================= five lords: each staged from the bestiary's own sprite ================================
  {
    const at = [40.04, 40.86, 41.42, 42.29, 43.29], ends = [40.86, 41.42, 42.29, 43.29, 44.06];
    const TEX = ['castle_mossy', 'castle_basalt', 'castle_ashlar', 'castle_iron', 'castle_brick'];
    const LIT = ['90,150,255', '150,200,110', '230,40,40', '60,210,210', '190,90,255'];
    const LAND = ['THE HERRINGTON ROAD', 'GALLOWMERE BARROW', 'THORNWALL KEEP', "THE DEPTHS' EDGE", 'CASTLE VELSCOUR'];
    at.forEach((a, i) => {
      const Lr = LORDS[i]; if (!Lr) return;
      HITS.push([a, i === 4 ? 46 : 22, i === 4 ? 4 : 7]);
      cue(a, 'boss_roar', i === 4 ? 1.2 : .8, [1, .95, .9, .85, .75][i]); cue(a, i === 4 ? 'boom' : 'slam', i === 4 ? 1.2 : .8);
      S(a, ends[i], (t) => {
        const lt = t - a, last = i === 4;
        fill('#050304');
        const tex = I(`assets/tex/${TEX[i]}.png`); if (ok(tex)) { g.save(); g.globalAlpha = .28; g.fillStyle = g.createPattern(tex, 'repeat'); g.translate(0, -lt * 20); g.fillRect(0, 0, W, H + 40); g.restore(); }
        const bg = g.createRadialGradient(W / 2, 820, 0, W / 2, 820, 900); bg.addColorStop(0, `rgba(${LIT[i]},.55)`); bg.addColorStop(.45, `rgba(${LIT[i]},.12)`); bg.addColorStop(1, 'rgba(0,0,0,.9)'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
        embers(t, { n: 40, seed: 60 + i, col: `rgba(${LIT[i]},1)`, speed: .7 });
        const im = I('assets/' + Lr.art.file), A = Lr.art;
        if (ok(im)) {
          const k = Math.min(1000 / A.w, 1000 / A.h) * (last ? 1.05 : 1), sc = k * lerp(1.22, 1, E.out5(seg(t, a, a + .25))) * (1 + .05 * lt);
          const w = A.w * sc, h = A.h * sc, x = W / 2 - w / 2, y = 1330 - h;
          g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = clamp(lt / .06);
          g.filter = `drop-shadow(0 0 40px rgba(${LIT[i]},.9)) brightness(${1 + 1.2 * Math.exp(-14 * lt)})`;
          g.drawImage(im, A.x, A.y, A.w, A.h, x, y, w, h); g.restore();
        }
        const fg = g.createLinearGradient(0, 1250, 0, H); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(.3, 'rgba(0,0,0,.85)'); fg.addColorStop(1, 'rgba(0,0,0,.95)'); g.fillStyle = fg; g.fillRect(0, 1250, W, H - 1250);
        flash(t, a, last ? .5 : .2, last ? '#fff' : '#ffe0d0', last ? 1 : .55);
        if (last) { ring(t, a, W / 2, 760, { col: '255,120,90', r1: 1300, w: 30, dur: .8 }); sparks(t, a, W / 2, 760, { col: 'rgba(255,110,70,1)', n: 120, seed: 31, v: 1800 }); }
      });
    });
    S(40.04, 44.04, (t) => {
      sup('FIVE LORDS', t, 40.04, 43.2, 270, { size: 112, from: 1.3, drift: .02 });
      sup('THE FINAL DUEL', t, 43.29, 44.0, 270, { size: 112, from: 1.6, glowCol: 'rgba(255,80,40,.8)' });
    });
  }
  // ======================= reading the foe: it wants row four for four nines; you take that row first ============
  {
    const c = 'spoil', e = evs(c), L = lay(c), tH = 47.54;
    const K = [[44.04, 0], [45.3, 6], [45.54, e.tp(1)], [46.04, e.tp(3)], [46.14, e.lit], [46.14 + (e.lit5 - e.lit) / FPS, e.lit5], [46.59, e.lit5 + 2], [46.6, e.ban], [47.2, e.ban + 16], [tH - .006, e.hit - 2], [tH, e.hit], [48.04, e.hit + 15]];
    const f = RM(K), nines = [0, 2];
    HITS.push([45.54, 18, 8], [46.04, 20, 8], [tH, 32, 6]);
    clipCues(c, x => RMinv(K, x), 45.3, 48.0);
    cue(44.04, 'whoosh', .5, 1.0); cue(44.3, 'note', .6, 1.26); cue(44.6, 'note', .6, 1.5); cue(45.04, 'whoosh', .6, .8);
    cue(45.54, 'shadow', .5); cue(46.04, 'shadow', .5); cue(45.54, 'slam', .6); cue(46.04, 'slam', .7); cue(tH, 'boom', 1);
    S(44.04, 48.04, (t) => {
      const h = L ? L.fhand : [], hc = h.length ? [(h[0][0] + h[3][0] + h[3][2]) / 2 / FW, (h[0][1] + h[0][3] / 2) / FH] : [.75, .19];
      const pull = E.io3(seg(t, 44.95, 45.35));
      const cam = camMix(camK(2.05, hc[0] - .04, hc[1] + .04), camK(1.0), pull);
      if (t > tH) cam.z *= 1 + .05 * E.out3(seg(t, tH, tH + .4));
      look(c, f(t), cam);
      if (L) {
        nines.forEach((k, j) => { const r = h[k]; if (!r || t > 45.4) return; const [x, y] = scr(cam, ...mid(r)), p = seg(t, 44.3 + j * .3, 44.5 + j * .3);
          if (p <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = p * (.7 + .3 * Math.sin(t * 14)) * (1 - seg(t, 45.1, 45.4)); g.strokeStyle = 'rgba(255,60,40,1)'; g.lineWidth = 10; g.shadowColor = 'rgba(255,40,20,1)'; g.shadowBlur = 40;
          const ww = r[2] * W / FW * cam.z * 1.12, hh = r[3] * H / FH * cam.z * 1.08; g.strokeRect(x - ww / 2, y - hh / 2, ww, hh); g.restore(); });
        const tg0 = 45.25, gone = [45.54, 46.04];
        [[15, 2, 9], [19, 3, 9]].forEach(([cell, s, r], j) => {
          if (t < tg0 || t > gone[j] + .5) return; const [x, y] = scr(cam, ...mid(L.cells[cell])), w = L.cells[cell][2] * W / FW * cam.z * .833, hh = L.cells[cell][3] * H / FH * cam.z * .93;
          const a = seg(t, tg0, tg0 + .15) * (t < gone[j] ? .55 + .2 * Math.sin(t * 16) : 0);
          if (a > 0) { g.save(); g.globalAlpha = a; g.filter = 'sepia(1) saturate(4) hue-rotate(-30deg) brightness(.9)'; const im = I(BOARD(r, s)); if (ok(im)) g.drawImage(im, x - w / 2, y - hh / 2, w, hh); g.restore();
            g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.strokeStyle = 'rgba(255,50,30,1)'; g.lineWidth = 6; g.setLineDash([18, 12]); g.lineDashOffset = -t * 120; g.shadowColor = 'rgba(255,40,20,1)'; g.shadowBlur = 30; g.strokeRect(x - w / 2 - 6, y - hh / 2 - 6, w + 12, hh + 12); g.restore(); }
          sparks(t, gone[j], x, y, { col: 'rgba(255,70,40,1)', n: 60, v: 1100, seed: 90 + j });
          ring(t, gone[j], x, y, { col: '255,80,50', r1: 380, dur: .4 });
        });
        if (t > tg0 && t < 45.6) { const [x0, y0] = scr(cam, ...mid(L.cells[15])), [x1, y1] = scr(cam, ...mid(L.cells[19])); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = seg(t, tg0, tg0 + .15) * (1 - seg(t, 45.45, 45.6)) * .5; g.strokeStyle = 'rgba(255,60,40,1)'; g.lineWidth = 14; g.shadowColor = 'rgba(255,40,20,1)'; g.shadowBlur = 40; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore(); }
        slamCard(t, 45.46, 45.56, I(CARD(13, 0)), cam, L.cells[15]);
        slamCard(t, 45.96, 46.06, I(CARD(13, 1)), cam, L.cells[19]);
      }
      foeHit(t, tH, c, cam, e.dmg, { life: .4 });   // gone by 47.94, before the game's "Burning" rises
      band(t, 44.1, 47.95);
      sup('READ THEIR HAND', t, 44.2, 45.45, SUPY, { size: 96 });
      sup('BREAK THEIR LINE', t, 45.54, 47.95, SUPY, { size: 96, glowCol: 'rgba(255,70,40,.85)' });
      flash(t, 44.04, .2, '#fff', .5);
    });
  }
  // ======================= the montage: one great hand a beat, on fresh tables ===================================
  {
    const MT = [['m1', 'FULL HOUSE', '×6'], ['m2', 'FLUSH', '×5 · LEECH'], ['m3', 'STRAIGHT FLUSH', '×10 · REND'], ['m4', 'FIVE OF A KIND', '×12']];
    MT.forEach(([c, nm, x], i) => {
      const a = 48.04 + i * .5, e = evs(c), f0 = e.lit5 - 1;
      HITS.push([a, 22, 9]); cue(a, 'slam', .9, 1 + i * .06); cue(a, 'chord', .6, 1 + i * .06);
      S(a, a + .5, (t) => {
        const lt = t - a;
        clip(c, Math.min(e.ban - 1, f0 + lt * 6), { ...camK(1.2 + .1 * lt, .5, .42), filter: `contrast(1.12) saturate(1.2) brightness(${.8 + .5 * Math.exp(-12 * lt)})`, taps: false });
        band(t, a - .01, a + .5, BAND[0], BAND[1], .88);
        flash(t, a, .12, '#fff', .5);
        text(nm, SX, SUPY2[0], { size: 90, weight: 900, fill: 'gold', track: .04, scale: lerp(1.4, 1, E.out5(seg(t, a, a + .14))) * (1 + .04 * lt), glowCol: 'rgba(255,140,40,.9)', glowR: 40, maxW: 860 });
        text(x, SX, SUPY2[1] + 4, { size: 50, weight: 900, fill: '#ffffff', track: .08, alpha: clamp((lt - .05) / .08), glowCol: null, maxW: 860 });
      });
    });
  }
  // ======================= the Royal Flush at 8 life: the killing blow on the last lord, and the stars ===========
  {
    const c = 'royal', e = evs(c), L = lay(c), tH = 51.04, tV = 51.42;
    const K = [[50.04, e.tp(1)], [50.29, e.tp(3)], [50.33, e.lit], [50.5, e.lit5], [50.72, e.lit5 + 2], [50.73, e.ban], [50.94, e.ban + 8], [tH, e.hit], [51.42, e.hit + 24]];
    const f = RM(K);
    HITS.push([50.04, 18, 8], [tH, 44, 5]);
    clipCues(c, x => RMinv(K, x), 50.04, tV, { taps: false });
    cue(50.04, 'slam', 1.1); cue(50.04, 'thump', 1.2, .8); cue(50.54, 'thump', 1.1, .8); cue(tH, 'boom', 1.2); cue(tH + .15, 'mob_die', 1); cue(tV, 'levelup', .8);
    const Fl = camK(3.0, ...fxy(L.fart));
    S(50.04, 51.78, (t) => {
      if (t < tV) {
        let cam = camK(1.02, .5, .45);
        if (t >= tH - .06) cam = camMix(cam, Fl, E.out3(seg(t, tH - .06, tH + .08)));
        look(c, f(t), cam, { taps: false, filter: `contrast(1.12) saturate(1.2) brightness(${1 + 1.4 * seg(t, tH + .2, tV)})` });
        foeHit(t, tH, c, cam, e.dmg, { big: 1.4, dy: -150, life: .32 });
        // the stakes: your 11 of 138 pulsing red on the heartbeat, the Dealer's Onslaught chip ringed
        if (t < tH - .06) {
          for (const [rect, rgb, k] of [[L.hbar, '255,30,20', 1.1], [L.fsk, '255,120,40', 1.06]]) {
            if (!rect) continue; const [x, y] = scr(cam, ...mid(rect)), w = rect[2] * W / FW * cam.z * k + 16, h = rect[3] * H / FH * cam.z * 1.5 + 16;
            const beat = Math.max(Math.exp(-7 * Math.max(0, t - 50.04)) * (t >= 50.04), Math.exp(-7 * Math.max(0, t - 50.54)) * (t >= 50.54));
            g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = seg(t, 50.04, 50.1) * (.45 + .55 * beat); g.strokeStyle = `rgba(${rgb},1)`; g.lineWidth = 8; g.shadowColor = `rgba(${rgb},1)`; g.shadowBlur = 40;
            rrect(x - w / 2, y - h / 2, w, h, 12); g.stroke(); g.restore();
          }
          band(t, 50.04, tH - .1); sup('ONE LAST HAND', t, 50.04, tH - .1, SUPY, { size: 96, glowCol: 'rgba(255,50,30,.9)' });
        }
        flash(t, 50.04, .2, '#fff', .6); flash(t, tH, .3, '#ffe8c0', .45);
        fill('#fff', .85 * E.in2(seg(t, tH + .3, tV)), 'source-over');
      } else {
        // VICTORY and the chest, close (the stars and the spoils masked)
        const k = e.modal + 14 + (t - tV) * FPS, Vc = camK(2.2, .5, .3);
        look(c, k, Vc, { taps: false, filter: 'contrast(1.1) saturate(1.15)' });
        const mk = g.createLinearGradient(0, 0, 0, H); mk.addColorStop(0, 'rgba(0,0,0,1)'); mk.addColorStop(.14, 'rgba(0,0,0,1)'); mk.addColorStop(.24, 'rgba(0,0,0,0)'); mk.addColorStop(.585, 'rgba(0,0,0,0)'); mk.addColorStop(.635, 'rgba(0,0,0,1)'); mk.addColorStop(1, 'rgba(0,0,0,1)');
        g.fillStyle = mk; g.fillRect(0, 0, W, H);
        flash(t, tV, .2, '#fff', .9);
      }
    });
  }

  // ======================= IV. the title and the call ============================================================
  HITS.push([52.0, 40, 4.5]);
  cue(52.0, 'boom', 1.3); cue(52.0, 'slam', 1); cue(53.1, 'shimmer', .9); cue(52.15, 'whoosh', .6, .9); cue(53.54, 'thump', .6); cue(57.1, 'shimmer', .6);
  for (let k = 0; k < 3; k++) cue(53.54 + k * 2, 'note', .55, 1.0);
  cue(55.6, 'drone', 1.1); cue(57.54, 'chord', .45, .75);
  S(52.0, 60.0, (t) => {
    const lt = t - 52, push = 1 + .03 * seg(t, 52.4, 60);
    fill('#060407');
    // the opener's lit diagonal of four aces, dim, behind it all
    const bg = g.createRadialGradient(W / 2, H * .36, 0, W / 2, H * .36, H * .62); bg.addColorStop(0, 'rgba(120,52,18,.75)'); bg.addColorStop(.5, 'rgba(40,16,8,.45)'); bg.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    embers(t, { n: 120, seed: 19, speed: 1.1 });
    g.save(); g.translate(W / 2, 760); g.scale(push, push); g.translate(-W / 2, -760);
    const ids = ['blades_a', 'embers_a', 'joker_big', 'tides_a', 'graves_a'], back = I('hd/back.webp');
    ids.forEach((id, i) => {
      const t0 = 52.15 + i * .07, p = E.out5(seg(t, t0, t0 + .8)), ang = (i - 2) * .22 * p, piv = 860, bob = 8 * Math.sin((t - 52) * 1.6 + i);
      const cx = W / 2 + Math.sin(ang) * piv, cy = 795 - Math.cos(ang) * piv + piv + lerp(700, 0, p) + bob;
      card3d(I(`hd/${id}.webp`), back, { x: cx, y: cy, w: 240, ry: lerp(-Math.PI, 0, p), rz: ang, alpha: seg(t, t0, t0 + .1), glowCol: i === 2 ? 'rgba(200,120,255,1)' : 'rgba(255,150,60,1)' });
    });
    const logo = I('assets/ui/title.webp');
    if (ok(logo)) {
      const p = E.out5(seg(t, 52, 52.35)), s = lerp(1.7, 1, p), w = 940 * s, h = w * logo.naturalHeight / logo.naturalWidth, y = 470;
      g.save(); g.globalAlpha = clamp(lt / .05); g.shadowColor = 'rgba(255,120,30,.6)'; g.shadowBlur = 60; g.drawImage(logo, W / 2 - w / 2, y - h / 2, w, h); g.restore();
      sweep(logo, W / 2 - w / 2, y - h / 2, w, h, seg(t, 53.1, 54.1), .85);
      sweep(logo, W / 2 - w / 2, y - h / 2, w, h, seg(t, 57.1, 58.1), .6);
    }
    g.restore();
    ring(t, 52, W / 2, 470, { col: '255,200,130', r1: 1400, w: 36, dur: 1 });
    sparks(t, 52, W / 2, 470, { n: 160, seed: 50, v: 2200, dur: 1.6 });
    flash(t, 52, .35, '#fff', 1);
    band(t, 53.04, 99, 1080, 1150, .55);
    riseText('EVERY HAND IS A WEAPON', t, 53.04, 99, W / 2, 1138, { size: 62, weight: 900, fill: 'gold', track: .06, spread: .02, glowCol: 'rgba(255,140,40,.6)', maxW: 960 });
    const ca = E.out3(seg(t, 53.54, 53.9));
    if (ca > 0) {
      const pulse = 1 + .035 * Math.exp(-6 * ((t - 53.54) % 1.0)) * (t > 53.54), y0 = 1190, bw = 940, bh = 150;
      g.save(); g.globalAlpha = ca; g.translate(W / 2, y0 + bh / 2); g.scale(pulse * lerp(.85, 1, ca), pulse * lerp(.85, 1, ca));
      const pl = g.createLinearGradient(0, -bh / 2, 0, bh / 2); pl.addColorStop(0, '#6b4a22'); pl.addColorStop(.45, '#3a2610'); pl.addColorStop(1, '#22150a');
      const ch = 26, path = () => { g.beginPath(); g.moveTo(-bw / 2 + ch, -bh / 2); g.lineTo(bw / 2 - ch, -bh / 2); g.lineTo(bw / 2, -bh / 2 + ch); g.lineTo(bw / 2, bh / 2 - ch); g.lineTo(bw / 2 - ch, bh / 2); g.lineTo(-bw / 2 + ch, bh / 2); g.lineTo(-bw / 2, bh / 2 - ch); g.lineTo(-bw / 2, -bh / 2 + ch); g.closePath(); };
      g.shadowColor = `rgba(255,150,50,${.5 + .4 * (pulse - 1) / .035})`; g.shadowBlur = 50; path(); g.fillStyle = pl; g.fill(); g.shadowBlur = 0;
      g.lineWidth = 6; g.strokeStyle = '#d6a957'; path(); g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,230,170,.6)'; g.save(); g.scale(.965, .9); path(); g.stroke(); g.restore();
      g.restore();
      text('PLAY FREE IN YOUR BROWSER', W / 2, y0 + bh / 2 + 24, { size: 64, weight: 900, fill: 'gold', track: .03, alpha: ca, scale: pulse, glowCol: 'rgba(255,150,40,.6)', glowR: 20, maxW: 860 });
      text('AGILANCER.GITHUB.IO/ACES', W / 2, 1400, { size: 54, weight: 700, fill: '#ffffff', track: .06, alpha: E.out3(seg(t, 53.8, 54.2)), glowCol: 'rgba(255,170,80,.5)', glowR: 16, maxW: 900 });
    }
  });
  CUES.sort((a, b) => a.t - b.t);
}

// ---------------------------------------------------------------- one frame
const PROTO = CanvasRenderingContext2D.prototype, isFn = k => { const d = Object.getOwnPropertyDescriptor(PROTO, k); return !!d && typeof d.value === 'function'; };
const NOOP = new Proxy({}, { get: (o, k) => k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'createPattern' ? () => null : isFn(k) ? () => {} : o[k], set: (o, k, v) => { o[k] = v; return true; } });
function drawAll(t) {
  const sh = shake(t, HITS);
  g.setTransform(SC, 0, 0, SC, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.translate(W / 2 + sh.dx, H / 2 + sh.dy); g.rotate(sh.r); g.scale(1 + Math.abs(sh.r) * 2, 1 + Math.abs(sh.r) * 2); g.translate(-W / 2, -H / 2);
  for (const s of SH) if (t >= s.a && t < s.b) { g.save(); s.draw(t, t - s.a); g.restore(); }
}
function post(i) {
  if (g === NOOP) return;
  g.setTransform(1, 0, 0, 1, 0, 0);
  // bloom: the bright parts, small, blurred, laid back over
  bctx.filter = 'none'; bctx.globalCompositeOperation = 'copy'; bctx.filter = 'brightness(.75) contrast(2.4) saturate(1.3)'; bctx.drawImage(cv, 0, 0, 270, 480);
  bctx.globalCompositeOperation = 'copy'; bctx.filter = 'blur(5px)'; bctx.drawImage(BLOOM, 0, 0);
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = .42; g.drawImage(BLOOM, 0, 0, W * SC, H * SC); g.restore();
  g.save(); g.drawImage(VIG, 0, 0, W * SC, H * SC); g.restore();
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .09; g.drawImage(GRAIN[i % 4], 0, 0, W * SC, H * SC); g.restore();
}
async function renderFrame(i) {
  const t = i / FPS;
  pending = []; g = NOOP; drawAll(t);
  let tries = 0;
  while (pending.length && tries++ < 4) { await Promise.all(pending); pending = []; drawAll(t); }
  pending = []; g = main; drawAll(t); post(i);
  if (pending.length) { await Promise.all(pending); pending = []; drawAll(t); post(i); }
  return true;
}
// warm the clip cache ahead (a render on several pages each takes a run of frames)
async function init() {
  await document.fonts.load('900 100px CinzelK'); await document.fonts.load('700 100px CinzelK');
  await Promise.all(CLIPS.map(async c => { try { META[c] = await (await fetch(`cap/${c}/meta.json`)).json(); } catch (e) { META[c] = { frames: [{ ban: [], fl: [], hurt: false, lit: 0 }], taps: [] }; console.warn('no clip', c); } }));
  LORDS = await (await fetch('lords.json')).json();
  build();
  window.READY = true;
}
window.renderFrame = renderFrame; window.NF = NF; window.cues = () => CUES;
init();
