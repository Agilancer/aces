// ACES OF THE HOLLOW — the fight's effects: Velscour's spell-effects kit (its src/gfx/fxkit.js and the effect files that use
// it: spellfx_storm, _fire, _melee, _missile, _arcane, _beam, _foe) brought onto a flat screen, in plain Canvas 2D.
//
// One canvas lies over the battle screen (pointer-events off). Effects and particles live in screen px of that screen; a
// frame loop runs only while something is alive. The rules the Velscour effects follow are kept:
//  - three beats: anticipation, impact, dissipation, fast in, a short peak, a long soft tail; lifetimes and sizes are
//    randomised so nothing dies in sync, and nothing pops in or out;
//  - value before colour: the brightest pixels sit at the focal point (the impact, the leading edge); hot cores are
//    near-white and cool toward the element's deep colour; an additive body takes a deeper colour than its glow, and a
//    dark underlay sits beneath a glow so it reads on a bright card;
//  - lightning on ones: a bolt is re-jagged on 2-1-3 frame holds, its branches fade before its trunk, and the trunk
//    breaks into motes;
//  - fire licks and rolls (white, yellow, orange, red, then smoke); smoke comes late and outlives the rest;
//  - the foe's physical blows speak one hostile red-orange the hero's never use;
//  - restraint: flashes are small and brief, and a player who asks the system for reduced motion gets no shake or flash.
const TAU = Math.PI * 2;
export const rand = (a, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = k => 1 - (1 - k) * (1 - k);
export const easeOut3 = k => 1 - Math.pow(1 - k, 3);
export const easeIn = k => k * k;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------------------------------------- colour
const RGB = new Map();
export function rgbOf(h) {
  let v = RGB.get(h);
  if (!v) { const n = parseInt(h.slice(1), 16); v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; RGB.set(h, v); }
  return v;
}
const hex2 = x => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0');
export function mix(a, b, t) { const A = rgbOf(a), B = rgbOf(b); return '#' + hex2(lerp(A[0], B[0], t)) + hex2(lerp(A[1], B[1], t)) + hex2(lerp(A[2], B[2], t)); }
export const rgba = (h, a) => { const [r, g, b] = rgbOf(h); return `rgba(${r},${g},${b},${clamp(a, 0, 1).toFixed(3)})`; };
/** a deeper, more saturated body for an additive stroke (a light colour on 'lighter' washes out to white) */
export const deep = (col, k = 0.42) => mix(col, '#0a0830', k);

/** Velscour's elements (its vfx.js ELEM): a white-hot core, the glow, the deep colour. */
export const ELEM = {
  phys: { core: '#ffffff', glow: '#e0d8c8', dark: '#7a7060' },
  fire: { core: '#fff3a0', glow: '#ff7a10', dark: '#c02000' },
  cold: { core: '#f0ffff', glow: '#60c8ff', dark: '#1a50d0' },
  light: { core: '#ffffff', glow: '#a8ccff', dark: '#4a64ff' },
  poison: { core: '#e8ff90', glow: '#70e020', dark: '#206010' },
  arcane: { core: '#ffe0ff', glow: '#c060ff', dark: '#5a10c0' },
  holy: { core: '#fffff0', glow: '#ffd860', dark: '#d08a00' },
  shadow: { core: '#e8c0ff', glow: '#9030d0', dark: '#280038' },
  blood: { core: '#ffa0a0', glow: '#e01010', dark: '#5a0000' },
  acid: { core: '#d8f0ff', glow: '#3a8cff', dark: '#0c2aa0' },
  hostile: { core: '#ffd0a0', glow: '#ff5418', dark: '#2a0602' },
};
export const elem = k => ELEM[k] || ELEM.phys;
export const RAMP = {
  fire: ['#ffffff', '#fff3c0', '#ffd060', '#ff9a28', '#ff5a10', '#c02806', '#5a1606'],
  spark: ['#fff8d0', '#ffc050', '#ff7a18', '#c03008'],
  ember: ['#fff0a0', '#ffb030', '#ff6010', '#c02808', '#601004'],
  tongue: ['#fff6d0', '#ffd860', '#ffa028', '#ff6010', '#d02808', '#6a0a04'],
  smoke: ['#7a6c62', '#6a5a50', '#5e5048', '#50443e'],
  dust: ['#8a7864', '#766652', '#625444', '#4e4438'],
  steel: ['#fffbe8', '#ffe2a0', '#ffb050', '#c86a20'],
  ice: ['#ffffff', '#e0f8ff', '#90d8ff', '#40a0ff', '#2060d0', '#102870'],
  void: ['#ffffff', '#f0d0ff', '#c060ff', '#5a10c0', '#240040'],
  toxic: ['#f0ffd0', '#c8ff70', '#70e020', '#3a9010', '#1a4008'],
  blood: ['#fff0f0', '#ff9090', '#ff3040', '#d01020', '#8a0010', '#3a0008'],
  holy: ['#ffffff', '#fff6c8', '#ffe080', '#ffc040', '#d08a00', '#6a4200'],
  spirit: ['#ffffff', '#d8fff0', '#80ffd0', '#30c0a0', '#106050'],
};
/** a ramp of an element: white-hot down to its deep colour */
export function rampOf(el) {
  if (el === 'fire') return RAMP.fire; if (el === 'cold') return RAMP.ice; if (el === 'poison') return RAMP.toxic; if (el === 'blood') return RAMP.blood;
  if (el === 'holy') return RAMP.holy; if (el === 'shadow' || el === 'arcane') return RAMP.void;
  const E = elem(el); return ['#ffffff', E.core, mix(E.core, E.glow, 0.5), E.glow, mix(E.glow, E.dark, 0.5), E.dark];
}

// ---------------------------------------------------------------------------------------------- sprites (colour-keyed, cached)
function sprites(size, paint) {
  const m = new Map();
  return col => {
    let c = m.get(col);
    if (!c) {
      if (m.size > 120) m.clear();
      c = document.createElement('canvas'); c.width = c.height = size;
      const [r, g, b] = rgbOf(col); paint(c.getContext('2d'), r, g, b);
      m.set(col, c);
    }
    return c;
  };
}
const glowS = sprites(64, (x, r, g, b) => {
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.25, `rgba(${r},${g},${b},.6)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
});
/** a tight, hot glow: a near-solid centre falling off fast */
const hotS = sprites(64, (x, r, g, b) => {
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.18, `rgba(${r},${g},${b},0.95)`);
  gr.addColorStop(0.42, `rgba(${r},${g},${b},0.32)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
});
/** a soft-edged ring (shockwaves, halos) */
const ringS = sprites(128, (x, r, g, b) => {
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${r},${g},${b},0)`); gr.addColorStop(0.62, `rgba(${r},${g},${b},0)`);
  gr.addColorStop(0.84, `rgba(${r},${g},${b},0.85)`); gr.addColorStop(0.9, `rgba(${r},${g},${b},1)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
});
/** a horizontal anamorphic streak (flares, spark heads) */
const streakS = sprites(128, (x, r, g, b) => {
  const h = x.createLinearGradient(0, 0, 128, 0);
  h.addColorStop(0, `rgba(${r},${g},${b},0)`); h.addColorStop(0.5, `rgba(${r},${g},${b},1)`); h.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = h;
  for (let i = 0; i < 8; i++) { x.globalAlpha = Math.pow(1 - Math.abs(i - 3.5) / 4, 2.2); x.fillRect(0, 60 + i, 128, 1); }
  x.globalAlpha = 1;
});
/** a four-spiked star flare with a hot centre */
const starS = sprites(64, (x, r, g, b) => {
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 14);
  gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  x.fillStyle = `rgb(${r},${g},${b})`;
  for (const [w, h] of [[64, 2.4], [2.4, 64]]) { x.beginPath(); x.moveTo(32 - w / 2, 32); x.lineTo(32, 32 - h / 2); x.lineTo(32 + w / 2, 32); x.lineTo(32, 32 + h / 2); x.closePath(); x.fill(); }
});
// textured puffs: four lumpy masks (seeded), tinted per colour, lit from the top left
const PUFF_N = 4, puffMasks = [];
function puffMask(v) {
  if (puffMasks[v]) return puffMasks[v];
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  let s = 1013 + v * 7919; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const blob = (cx, cy, r, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.55, `rgba(255,255,255,${a * 0.7})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
  blob(32, 32, 26, 0.85);
  for (let i = 0; i < 9; i++) { const a = rnd() * TAU, d = 6 + rnd() * 12; blob(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 8 + rnd() * 9, 0.35 + rnd() * 0.4); }
  for (let i = 0; i < 14; i++) { const a = rnd() * TAU, d = rnd() * 18; blob(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 2 + rnd() * 4, 0.25); }
  return (puffMasks[v] = c);
}
const puffS = Array.from({ length: PUFF_N }, (_, v) => sprites(64, (x, r, g, b) => {
  x.drawImage(puffMask(v), 0, 0); x.globalCompositeOperation = 'source-in';
  const gr = x.createLinearGradient(14, 10, 50, 56);
  gr.addColorStop(0, `rgb(${Math.min(255, r + 40)},${Math.min(255, g + 36)},${Math.min(255, b + 30)})`); gr.addColorStop(1, `rgb(${r * 0.7 | 0},${g * 0.7 | 0},${b * 0.7 | 0})`);
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
}));
const puffSprite = (col, v = 0) => puffS[v % PUFF_N](col);
// flame tongues: a teardrop with a wavy lick, base at the bottom
const tongueS = [0, 1, 2].map(v => sprites(64, (x, r, g, b) => {
  x.save(); x.scale(0.5, 1);
  const lean = [-6, 4, 9][v], waist = [13, 11, 15][v];
  x.beginPath(); x.moveTo(32, 62);
  x.bezierCurveTo(32 - waist - 8, 58, 32 - waist, 30, 32 + lean * 0.4 - 4, 18);
  x.quadraticCurveTo(32 + lean, 8, 32 + lean * 1.6, 1);
  x.quadraticCurveTo(32 + lean * 0.5 + 8, 20, 32 + waist, 36);
  x.bezierCurveTo(32 + waist + 6, 50, 32 + waist + 4, 60, 32, 62);
  const gr = x.createLinearGradient(0, 64, 0, 0);
  gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.55, `rgba(${r},${g},${b},0.85)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fill(); x.restore();
}));
const tongueSprite = (col, v = 0) => tongueS[v % 3](col);

// ---------------------------------------------------------------------------------------------- drawing helpers
export function glow(c, x, y, r, col, a = 1) { if (r <= 0 || a <= 0) return; c.globalAlpha = Math.min(1, a); c.drawImage(glowS(col), x - r, y - r, r * 2, r * 2); }
export function hot(c, x, y, r, col, a = 1) { if (r <= 0 || a <= 0) return; c.globalAlpha = Math.min(1, a); c.drawImage(hotS(col), x - r, y - r, r * 2, r * 2); }
export function ring(c, x, y, r, col, a = 1, sq = 1) { if (r <= 0 || a <= 0) return; c.globalAlpha = Math.min(1, a); c.drawImage(ringS(col), x - r, y - r * sq, r * 2, r * 2 * sq); }
export function streak(c, x, y, len, thick, col, a = 1, rot = 0) {
  if (len <= 0 || a <= 0) return;
  c.globalAlpha = Math.min(1, a);
  const T = c.getTransform(); c.translate(x, y); c.rotate(rot); c.drawImage(streakS(col), -len / 2, -thick * 4, len, thick * 8); c.setTransform(T);
}
export function star(c, x, y, r, col, a = 1, rot = 0) {
  if (r <= 0 || a <= 0) return;
  c.globalAlpha = Math.min(1, a);
  const T = c.getTransform(); c.translate(x, y); c.rotate(rot); c.drawImage(starS(col), -r, -r, r * 2, r * 2); c.setTransform(T);
}
const add = (c, on = true) => { c.globalCompositeOperation = on ? 'lighter' : 'source-over'; };

// ---------------------------------------------------------------------------------------------- lightning
/** a jagged path a -> b by midpoint displacement (flat [x, y, ...]) */
export function jagPts(ax, ay, bx, by, rough = 0.22, min = 9, out = null) {
  out = out || [ax, ay];
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
  if (len < min) { out.push(bx, by); return out; }
  const off = rand(-rough, rough) * len, mx = (ax + bx) / 2 - (dy / len) * off, my = (ay + by) / 2 + (dx / len) * off;
  jagPts(ax, ay, mx, my, rough, min, out);
  return jagPts(mx, my, bx, by, rough, min, out);
}
/** a forked bolt: the trunk plus `n` branches peeling off it, and twigs off those: [{ p, w }] */
export function forkBolt(ax, ay, bx, by, n = 3, rough = 0.24, spread = 0.75, min = 9) {
  const trunk = jagPts(ax, ay, bx, by, rough, min), out = [{ p: trunk, w: 1 }], segs = trunk.length / 2 - 1;
  if (segs < 3) return out;
  const L = Math.hypot(bx - ax, by - ay), base = Math.atan2(by - ay, bx - ax);
  for (let i = 0; i < n; i++) {
    const at = randi(1, Math.max(1, segs - 2)), sx = trunk[at * 2], sy = trunk[at * 2 + 1];
    const left = 1 - at / segs, a = base + (Math.random() < 0.5 ? -1 : 1) * rand(0.35, spread), len = L * left * rand(0.25, 0.55);
    if (len < 8) continue;
    const br = jagPts(sx, sy, sx + Math.cos(a) * len, sy + Math.sin(a) * len, rough * 1.2, min * 0.8);
    out.push({ p: br, w: 0.5 });
    if (Math.random() < 0.6 && br.length > 8) {
      const j = randi(1, br.length / 2 - 2), tx = br[j * 2], ty = br[j * 2 + 1], b2 = a + (Math.random() < 0.5 ? -1 : 1) * rand(0.4, 0.9), l2 = len * rand(0.25, 0.45);
      out.push({ p: jagPts(tx, ty, tx + Math.cos(b2) * l2, ty + Math.sin(b2) * l2, rough * 1.3, min * 0.7), w: 0.28 });
    }
  }
  return out;
}
const SYM = f => 0.8 + 0.95 * Math.pow(Math.abs(f - 0.5) * 2, 2), TIP = f => 1 - 0.75 * f, HAND = f => 0.3 + 1.45 * f * f;
function strokeProf(c, p, wf, N = 5) {
  const n = p.length / 2 - 1; N = Math.max(1, Math.min(N, n));
  for (let k = 0; k < N; k++) {
    const i0 = Math.floor((n * k) / N), i1 = Math.floor((n * (k + 1)) / N); if (i0 >= i1) continue;
    const lw = wf((k + 0.5) / N); if (lw < 0.35) continue;
    c.lineWidth = Math.max(0.6, lw);
    c.beginPath(); c.moveTo(p[i0 * 2], p[i0 * 2 + 1]); for (let i = i0 + 1; i <= i1; i++) c.lineTo(p[i * 2], p[i * 2 + 1]); c.stroke();
  }
}
/** a bolt in three passes (a wide coloured halo, the deep body, a white-hot core), over a dark bed so it reads on a bright card */
export function drawBolt(c, segs, col, a = 1, w = 3, prof = SYM, halo = 1) {
  c.lineJoin = 'round'; c.lineCap = 'square';
  add(c, false); c.strokeStyle = '#060818';
  for (const s of segs) { c.globalAlpha = 0.3 * a * s.w; strokeProf(c, s.p, f => w * 2.6 * s.w * (s.w < 1 ? TIP : prof)(f)); }
  add(c);
  const body = deep(col);
  for (const [cc, al, ww] of [[col, 0.34 * halo, 4.2], [body, 0.9, 1.5], ['#ffffff', 1, 0.45]]) {
    c.strokeStyle = cc; c.globalAlpha = a * al;
    for (const s of segs) { const pf = s.w < 1 ? TIP : prof, k = w * ww * s.w; strokeProf(c, s.p, f => k * pf(f)); }
  }
  c.globalAlpha = 1;
}

// ---------------------------------------------------------------------------------------------- ribbons, noise
/** a tapered trail through past positions: head thick and bright, tail thin and clear */
export class Ribbon {
  constructor(max = 14) { this.max = max; this.p = []; }
  push(x, y) { this.p.unshift(x, y); if (this.p.length > this.max * 2) this.p.length = this.max * 2; }
  draw(c, passes) {
    const p = this.p, n = p.length / 2; if (n < 2) return;
    c.lineCap = 'round';
    for (const [col, w, a] of passes) {
      c.strokeStyle = col;
      for (let i = 0; i < n - 1; i++) { const k = 1 - i / (n - 1); c.globalAlpha = a * k; c.lineWidth = Math.max(0.5, w * k); c.beginPath(); c.moveTo(p[i * 2], p[i * 2 + 1]); c.lineTo(p[i * 2 + 2], p[i * 2 + 3]); c.stroke(); }
    }
    c.globalAlpha = 1;
  }
}
const PERM = new Uint8Array(512);
{ let s = 1337; const a = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) PERM[i] = a[i & 255]; }
const fade = t => t * t * (3 - 2 * t);
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, h = (i, j) => PERM[(PERM[(xi + i) & 255] + yi + j) & 511] / 127.5 - 1, u = fade(xf), v = fade(yf);
  return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v;
}
/** a divergence-free swirl at (x, y) (smoke and miasma drift in eddies) */
export function curl(x, y, e = 0.35) { return [(noise2(x, y + e) - noise2(x, y - e)) / (2 * e), -(noise2(x + e, y) - noise2(x - e, y)) / (2 * e)]; }

// ---------------------------------------------------------------------------------------------- the stage
let host = null, cv = null, ctx = null, W = 0, H = 0, dpr = 1, raf = 0, last = 0, shakeA = 0, shakeT = 0, stop = 0;
const effects = [], parts = [];
/** u: px in a rem (a tenth of a 390-wide phone's width, so sizes read the same on every screen); speed: the game's pace. */
export const FX = { u: 10, k: 1.45, speed: 1, off: false, calm: false, time: 0, weight: 1 };   // weight: how hard the blow now landing hits (shakes scale by it)
try { FX.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* no media queries */ }
export const U = n => n * FX.u / 10 * FX.k;   // Velscour's sizes were px at 1x; here a 390-wide phone is 1x, and the blows are drawn large (k)

/** Lay the effects' canvas over a screen. */
export function mount(el) {
  unmount();
  host = el; cv = document.createElement('canvas'); cv.className = 'fxl'; cv.setAttribute('aria-hidden', 'true');
  el.appendChild(cv); ctx = cv.getContext('2d'); size();
}
function size() {
  if (!cv) return;
  dpr = Math.min(2, window.devicePixelRatio || 1); W = host.clientWidth; H = host.clientHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  FX.u = parseFloat(getComputedStyle(document.documentElement).fontSize) || 10;
}
if (typeof addEventListener !== 'undefined') addEventListener('resize', () => size());
export function unmount() { effects.length = 0; parts.length = 0; if (cv) cv.remove(); cv = null; ctx = null; if (host) host.style.transform = ''; host = null; }
export const live = () => !!cv && cv.isConnected && !FX.off;
/** Where an element lies on the stage: its point at (fx, fy) of its box, in the stage's px. */
export function at(el, fx = 0.5, fy = 0.5) {
  if (!el || !host) return [W / 2, H / 2];
  const a = el.getBoundingClientRect(), b = host.getBoundingClientRect();
  return [a.left - b.left + a.width * fx, a.top - b.top + a.height * fy, a.width, a.height];
}
export function addFx(e) { if (!live()) return e; effects.push(e); kick(); return e; }
/** run fn after s seconds of the effects' time */
export function after(s, fn) { if (!live()) { fn(); return; } addFx({ t: 0, update(dt) { this.t += dt; if (this.t >= s) { fn(); return false; } return true; }, draw() {} }); }
export const sleep = s => new Promise(r => after(s, r));
/** a camera shake (px in rem tenths) and a beat of hit-stop */
export function shake(a, s = 0.25) { a *= FX.weight; if (FX.calm || !live() || a <= 0) return; shakeA = Math.max(shakeA, U(a)); shakeT = Math.max(shakeT, s); kick(); }
export function hitStop(s) { if (!live() || FX.calm) return; stop = Math.max(stop, Math.min(0.08, s)); }
/** a brief tinted flash over the whole stage (small; none for reduced motion) */
export function flash(col = '#ffffff', a = 0.25, s = 0.12) {
  if (FX.calm) a *= 0.25;
  addFx({ t: 0, z: 3, update(dt) { this.t += dt; return this.t < s; }, draw(c) { add(c); c.globalAlpha = a * (1 - this.t / s); c.fillStyle = col; c.fillRect(0, 0, W, H); } });
}
function kick() { if (!raf && cv) { last = performance.now(); raf = requestAnimationFrame(frame); } }

const MAX_P = 700;
/** a particle: { type: spark|puff|ember|flake|tongue|pop|mote, x, y, vx, vy, g, drag, life, size, size1, ramp, add, alpha, rot, vr, v, upd } */
export function spawn(p) {
  if (!live() || parts.length >= MAX_P) return null;
  p.t = 0; p.vx ||= 0; p.vy ||= 0; p.rot ||= 0; p.seed ??= rand(10);
  parts.push(p); kick(); return p;
}
const rampAt = (p, k) => (p.ramp ? p.ramp[clamp((k * p.ramp.length) | 0, 0, p.ramp.length - 1)] : p.color || '#ffffff');
function drawPart(c, p) {
  const k = p.t / p.life, size = U(p.size1 != null ? lerp(p.size, p.size1, k) : p.size), x = p.x, y = p.y;
  add(c, !!p.add);
  switch (p.type) {
    case 'spark': {
      const sp = Math.hypot(p.vx, p.vy), L = Math.min(U(p.len || 26), sp * (p.stretch || 0.045)) + 1, nx = sp ? p.vx / sp : 0, ny = sp ? p.vy / sp : 0;
      c.globalAlpha = Math.min(1, (1 - k) * 1.6); c.strokeStyle = sp > U(p.hotV || 260) ? (p.hot || '#ffffff') : rampAt(p, k);
      c.lineWidth = size; c.lineCap = 'square'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - nx * L, y - ny * L); c.stroke();
      break;
    }
    case 'puff': {
      const a = (p.alpha ?? 0.6) * (k < 0.12 ? k / 0.12 : 1 - (k - 0.12) / 0.88);
      if (a <= 0.01 || size <= 0.2) break;
      c.globalAlpha = a; const img = puffSprite(rampAt(p, k), p.v || 0);
      if (p.rot) { const T = c.getTransform(); c.translate(x, y); c.rotate(p.rot); c.drawImage(img, -size, -size, size * 2, size * 2); c.setTransform(T); }
      else c.drawImage(img, x - size, y - size, size * 2, size * 2);
      break;
    }
    case 'ember': {
      const f = 0.55 + 0.45 * Math.sin(p.t * (p.fl || 23) + p.seed), s = size * 2.4;
      c.globalAlpha = Math.min(1, (1 - k) * 2) * f; c.drawImage(hotS(rampAt(p, k)), x - s, y - s, s * 2, s * 2);
      break;
    }
    case 'mote': {
      const a = (p.alpha ?? 1) * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85), s = size * 2.2;
      c.globalAlpha = a; c.drawImage(glowS(rampAt(p, k)), x - s, y - s, s * 2, s * 2);
      if (p.core !== false) { c.globalAlpha = a; c.drawImage(hotS('#ffffff'), x - size * 0.6, y - size * 0.6, size * 1.2, size * 1.2); }
      break;
    }
    case 'flake': {
      c.globalAlpha = (p.alpha ?? 1) * Math.min(1, (1 - k) * 2.5); c.fillStyle = rampAt(p, k);
      const w = size * (0.25 + 0.75 * Math.abs(Math.cos(p.rot * 1.7))), h = size * (p.long || 1.4), co = Math.cos(p.rot), si = Math.sin(p.rot);
      c.beginPath(); c.moveTo(x - si * h, y + co * h * 0.8); c.lineTo(x + co * w, y + si * w); c.lineTo(x + si * h, y - co * h * 0.8); c.lineTo(x - co * w, y - si * w); c.fill();
      break;
    }
    case 'tongue': {
      c.globalAlpha = (p.alpha ?? 0.9) * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
      const h = size * 3 * (0.7 + 0.3 * Math.sin(p.t * 31 + p.seed)), w = size * 1.1;
      c.drawImage(tongueSprite(rampAt(p, k), p.v || 0), x - w / 2, y - h, w, h);
      break;
    }
    case 'pop': {
      c.globalAlpha = (p.alpha ?? 0.9) * (1 - k); c.strokeStyle = rampAt(p, k); c.lineWidth = Math.max(0.6, U(p.w || 1.4) * (1 - k));
      c.beginPath(); c.ellipse(x, y, size, size * (p.sq || 1), 0, 0, TAU); c.stroke();
      break;
    }
  }
}

function frame(now) {
  raf = 0;
  if (!cv || !cv.isConnected) { effects.length = 0; parts.length = 0; return; }
  let dt = clamp((now - last) / 1000, 0, 0.05) * FX.speed; last = now;   // (a frame's stamp can come before the kick that asked for it)
  if (stop > 0) { stop -= dt; dt *= 0.08; }                              // hit-stop: the world holds for a beat
  FX.time += dt;
  for (let i = effects.length - 1; i >= 0; i--) { const e = effects[i]; if (!e.update(dt)) { effects.splice(i, 1); if (e.end) e.end(); } }
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt;
    if (p.t >= p.life) { parts.splice(i, 1); continue; }
    if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; }
    if (p.g) p.vy += U(p.g) * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt;
    if (p.upd && p.upd(p, dt) === false) parts.splice(i, 1);
  }
  const c = ctx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, H);
  effects.sort((a, b) => (a.z || 1) - (b.z || 1));
  let i = 0;
  for (; i < effects.length && (effects[i].z || 1) < 2; i++) { effects[i].draw(c); c.globalAlpha = 1; add(c, false); }
  for (const p of parts) drawPart(c, p);
  c.globalAlpha = 1; add(c, false);
  for (; i < effects.length; i++) { effects[i].draw(c); c.globalAlpha = 1; add(c, false); }
  add(c);
  for (const e of effects) if (e.core) { e.core(c); c.globalAlpha = 1; }
  add(c, false);
  if (host) {
    if (shakeT > 0) { shakeT -= dt; const a = shakeA * Math.min(1, shakeT / 0.12); host.style.transform = `translate(${rand(-a, a).toFixed(1)}px,${rand(-a, a).toFixed(1)}px)`; if (shakeT <= 0) { shakeA = 0; host.style.transform = ''; } }
  }
  if (effects.length || parts.length || shakeT > 0) raf = requestAnimationFrame(frame);
  else c.clearRect(0, 0, W, H);
}

// ---------------------------------------------------------------------------------------------- particle bursts
/** hot streaks thrown along screen angle `dir`: white heads, the ramp as they slow, gravity, short */
export function sparks(x, y, n, ramp = RAMP.steel, dir = -Math.PI / 2, spread = Math.PI, sp = 1, g = 520) {
  for (let i = 0; i < n; i++) {
    const a = dir + rand(-spread, spread), s = U(rand(160, 420)) * sp;
    spawn({ type: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g, drag: 2.2, life: rand(0.18, 0.4), size: rand(1, 1.8), len: 16, ramp, add: true, hotV: 300 });
  }
}
export function embers(x, y, n, ramp = RAMP.ember, r = 20, up = 60) {
  for (let i = 0; i < n; i++) {
    const a = rand(TAU), d = rand(r);
    spawn({ type: 'ember', x: x + Math.cos(a) * U(d), y: y + Math.sin(a) * U(d) * 0.6, vx: U(rand(-30, 30)), vy: -U(rand(up * 0.4, up)), drag: 1.2, life: rand(0.5, 1.1), size: rand(0.9, 1.8), ramp, add: true,
      upd: (p, dt) => { const [cx, cy] = curl(p.x * 0.02, p.y * 0.02 + FX.time); p.vx += cx * U(40) * dt; p.vy += cy * U(20) * dt; } });
  }
}
export function smoke(x, y, n, col = RAMP.smoke, size = 12, r = 18, alpha = 0.5) {
  for (let i = 0; i < n; i++) {
    const a = rand(TAU), d = rand(r);
    spawn({ type: 'puff', v: randi(0, 3), x: x + Math.cos(a) * U(d), y: y + Math.sin(a) * U(d) * 0.7, vx: U(rand(-14, 14)), vy: -U(rand(14, 40)), drag: 0.8, life: rand(0.9, 1.6), size: size * rand(0.6, 1), size1: size * rand(1.7, 2.3), ramp: col, alpha, rot: rand(TAU), vr: rand(-0.6, 0.6) });
  }
}
export function motes(x, y, n, ramp, r = 30, vy = -40, life = 0.8, size = 1.6) {
  for (let i = 0; i < n; i++) {
    const a = rand(TAU), d = rand(r);
    spawn({ type: 'mote', x: x + Math.cos(a) * U(d), y: y + Math.sin(a) * U(d), vx: U(rand(-12, 12)), vy: U(vy * rand(0.5, 1.3)), drag: 0.6, life: life * rand(0.7, 1.3), size: size * rand(0.7, 1.3), ramp, add: true });
  }
}
export function flakes(x, y, n, ramp = RAMP.ice, sp = 1) {
  for (let i = 0; i < n; i++) {
    const a = rand(TAU), s = U(rand(60, 240)) * sp;
    spawn({ type: 'flake', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - U(40), g: 160, drag: 2.4, life: rand(0.5, 1), size: rand(1.4, 3), rot: rand(TAU), vr: rand(-9, 9), ramp, long: rand(1.2, 2) });
  }
}

// ---------------------------------------------------------------------------------------------- effects
/** a weapon smear: a crescent about (x, y), its head sweeping a0 -> a1 at radius r, held a beat, the tail chasing the head as
 *  it fades (Velscour's Smear, flat). pal: { body, mid, edge, rim, dark, core }. tilt: the plane's squash and turn. */
export class Smear {
  constructor(o) {
    Object.assign(this, { t: 0, th: 0.55, sweep: 0.09, hold: 0.06, fade: 0.16, delay: 0, sq: 0.55, rot: 0, k: 1, seed: rand(50), z: 2 }, o);
    this.t = -this.delay; this.dur = this.sweep + this.hold + this.fade;
  }
  state() {
    const t = this.t; if (t <= 0) return null;
    const h = easeOut3(Math.min(1, t / this.sweep)), c = clamp((t - this.sweep - this.hold * 0.5) / (this.dur - this.sweep - this.hold * 0.5), 0, 1);
    const tl = Math.max(0, Math.min(Math.max(c * c * 0.92, h - 1), h - 0.02)), al = Math.min(1, t / 0.02) * (1 - smooth(this.sweep + this.hold, this.dur, t)), d = this.a1 - this.a0;
    return [this.a0 + d * tl, this.a0 + d * h, al];
  }
  update(dt) { this.t += dt; return this.t < this.dur; }
  crescent(c, ta, ha, r0, th, seed, pf, nose = true, n = 20) {
    const d = ha - ta, sg = d >= 0 ? 1 : -1;
    c.beginPath();
    for (let i = 0; i <= n; i++) { const f = i / n, q = ta + d * f, r = r0 * (1 + (nose ? 0.03 * f : 0)); c.lineTo(Math.cos(q) * r, Math.sin(q) * r); }
    if (nose) { const q = ha + sg * 0.06, r = r0 * (1 - th * 0.3); c.lineTo(Math.cos(q) * r, Math.sin(q) * r); }
    for (let i = n; i >= 0; i--) { const f = i / n, q = ta + d * f, r = r0 * (1 - th * pf(f) * (1 + 0.14 * noise2(f * 4.5, seed))); c.lineTo(Math.cos(q) * r, Math.sin(q) * r); }
    c.closePath();
  }
  grad(c, ta, ha, col, stops) {
    const span = Math.min(TAU - 0.1, Math.abs(ha - ta)), N = 0.08;
    if (!c.createConicGradient || span < 1e-3) return rgba(col, stops[stops.length - 1][1] * 0.5);
    const fw = ha >= ta, g = c.createConicGradient(fw ? ta : ha - N, 0, 0), last = stops[stops.length - 1][1];
    if (fw) { for (const [f, a] of stops) g.addColorStop((f * span) / TAU, rgba(col, a)); g.addColorStop((span + N) / TAU, rgba(col, last)); }
    else { g.addColorStop(0, rgba(col, last)); for (let i = stops.length - 1; i >= 0; i--) g.addColorStop((N + (1 - stops[i][0]) * span) / TAU, rgba(col, stops[i][1])); }
    return g;
  }
  draw(c) {
    const s = this.state(); if (!s) return;
    const [ta, ha, al] = s; if (al <= 0.01 || Math.abs(ha - ta) < 0.01) return;
    const P = this.pal, th = this.th, sd = this.seed, R = this.r;
    const prof = f => (f < 0.84 ? Math.pow(f / 0.84, 0.62) : 1 - 0.5 * ((f - 0.84) / 0.16) ** 2), thin = f => (f < 0.82 ? Math.pow(f / 0.82, 1.45) : 1 - 0.55 * ((f - 0.82) / 0.18) ** 2);
    const T = c.getTransform();
    const place = dy => { c.setTransform(T); c.translate(this.x, this.y + dy); c.rotate(this.rot); c.scale(R, R * this.sq); };
    place(U(2)); add(c, false); c.globalAlpha = al;
    c.fillStyle = this.grad(c, ta, ha, P.dark, [[0, 0], [0.6, 0.1], [1, 0.35]]); this.crescent(c, ta, ha, 1, th * 0.35, sd + 1, prof); c.fill();
    place(0);
    c.fillStyle = this.grad(c, ta, ha, P.body, [[0, 0], [0.15, 0.25], [0.55, 0.45], [1, 0.6]]); this.crescent(c, ta, ha, 1, th, sd, prof); c.fill();
    c.fillStyle = this.grad(c, ta, ha, P.mid, [[0, 0], [0.2, 0.22], [0.6, 0.5], [1, 0.7]]); this.crescent(c, ta, ha, 1, th * 0.62, sd + 4, prof); c.fill();
    c.fillStyle = this.grad(c, ta, ha, P.edge, [[0, 0], [0.4, 0.1], [1, 0.25]]);
    this.crescent(c, ta + (ha - ta) * 0.25, ha, 1 - th * 0.42, 0.022, sd + 3, thin, false); c.fill();
    this.crescent(c, ta + (ha - ta) * 0.45, ha, 1 - th * 0.7, 0.018, sd + 7, thin, false); c.fill();
    c.fillStyle = this.grad(c, ta, ha, P.edge, [[0, 0], [0.3, 0.34], [0.7, 0.85], [1, 1]]); this.crescent(c, ta, ha, 1, th * 0.26, sd + 1, prof); c.fill();
    add(c); c.globalAlpha = al;
    c.fillStyle = this.grad(c, ta, ha, P.rim, [[0.2, 0], [0.75, 0.5], [1, 0.85]]); this.crescent(c, ta, ha, 1.045, 0.06, sd, thin); c.fill();
    c.fillStyle = this.grad(c, ta, ha, P.core || '#ffffff', [[0.5, 0], [0.9, 0.6], [1, 0.95]]); this.crescent(c, ta + (ha - ta) * 0.5, ha, 1, 0.035, sd + 2, thin); c.fill();
    c.setTransform(T);
  }
  core(c) {   // the white glint riding the head
    const s = this.state(); if (!s || this.t > this.sweep + 0.03) return;
    const q = s[1], co = Math.cos(this.rot), si = Math.sin(this.rot), lx = Math.cos(q) * this.r, ly = Math.sin(q) * this.r * this.sq;
    const x = this.x + lx * co - ly * si, y = this.y + lx * si + ly * co;
    glow(c, x, y, U(10) * this.k, this.pal.rim, 0.45 * s[2]); hot(c, x, y, U(3.5) * this.k, this.pal.core || '#ffffff', 0.9 * s[2]);
  }
}
/** a slash's palette: warm steel with the striker's accent on the rim; an element its own colours; the foe's hostile red-orange */
export function steel(ac = '#e2b878') {
  return { body: mix('#b8a890', ac, 0.12), mid: mix('#d6cab2', ac, 0.16), edge: '#f4ecd8', rim: ac, dark: '#140e0a', core: '#ffffff', glow: mix('#f4ecd8', ac, 0.45), spark: RAMP.steel };
}
export function palOf(el) {
  if (el === 'hostile') return { body: '#5a1206', mid: '#c8360e', edge: '#ffb070', rim: '#ff5418', dark: '#1a0402', core: '#ffe0c0', glow: '#ff5418', spark: ['#ffe0c0', '#ffa050', '#ff5418', '#8a1a04'] };
  if (el === 'blood') return { body: '#2a0006', mid: '#8a0c1c', edge: '#ff5a5a', core: '#ffd0d8', rim: '#c8101e', dark: '#120002', glow: '#a01828', spark: RAMP.blood };
  const E = elem(el), sh = el === 'shadow';
  return { body: sh ? mix(E.dark, '#000000', 0.3) : mix(E.glow, E.dark, 0.55), mid: sh ? mix(E.dark, E.glow, 0.35) : E.glow, edge: mix(E.core, E.glow, sh ? 0.5 : 0.3), rim: E.glow, dark: mix(E.dark, '#000000', 0.7), core: E.core, glow: E.glow, spark: rampOf(el) };
}
export function smear(o) { return addFx(new Smear(o)); }

/** the cut a blade leaves across a body, a beat: a dark bed, a deep body, a hot edge */
export function cut(x, y, ang, len, pal, w = 2.2, delay = 0) {
  return addFx({
    t: -delay, z: 2, update(dt) { this.t += dt; if (this.t >= 0 && !this.fired) { this.fired = true; sparks(x, y, 7, pal.spark, ang + Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1), 0.9, 0.9); } return this.t < 0.3; },
    draw(c) {
      const t = this.t; if (t < 0) return;
      const f = 1 - smooth(0.06, 0.3, t), g = easeOut3(Math.min(1, t / 0.04)), L = U(len), ca = Math.cos(ang), sa = Math.sin(ang);
      const x0 = x - (ca * L) / 2, y0 = y - (sa * L) / 2, x1 = x0 + ca * L * g, y1 = y0 + sa * L * g, ww = U(w) * (0.45 + 0.55 * f);
      sliver(c, x0, y0 + 1, x1, y1 + 1, ww * 1.6, 'source-over', pal.dark, 0.55 * f);
      sliver(c, x0, y0, x1, y1, ww * 2.4, 'lighter', deep(pal.rim, 0.3), 0.6 * f);
      sliver(c, x0, y0, x1, y1, ww * 0.8, 'lighter', pal.edge, f);
    },
    core(c) { if (this.t >= 0 && this.t < 0.06) hot(c, x, y, U(5), pal.core || '#ffffff', 1 - this.t / 0.06); },
  });
}
function sliver(c, x0, y0, x1, y1, w, op, col, a) {
  if (a <= 0.01 || w <= 0.2) return;
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = (-dy / L) * w, ny = (dx / L) * w, mx = x0 + dx * 0.42, my = y0 + dy * 0.42;
  c.globalCompositeOperation = op; c.globalAlpha = a; c.fillStyle = col;
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx + nx, my + ny, x1, y1); c.quadraticCurveTo(mx - nx, my - ny, x0, y0); c.fill();
}

/** the canonical bolt (ForkStrike): a trunk with peeling branches re-jagged on frame holds, a contact flare, sparks, motes */
const HOLDS = [2, 1, 3, 1, 2];
export function bolt(ax, ay, bx, by, o = {}) {
  const col = o.color || '#a8ccff', w = U(o.w || 3.2), dur = o.dur || 0.34, n = o.branches ?? 3, prof = o.hand ? HAND : SYM;
  const e = {
    t: -(o.delay || 0), hold: 0, hi: 0, z: 2,
    build() { this.segs = forkBolt(ax, ay, bx, by, n, o.rough || 0.24, 0.8, U(9)); },
    update(dt) {
      this.t += dt; if (this.t < 0) return true;
      if (!this.struck) { this.struck = true; this.build(); sparks(bx, by, 8, rampOf(o.el || 'light'), -Math.PI / 2, Math.PI, 0.9); if (o.hit) o.hit(); }
      if ((this.hold -= dt * 60) <= 0) { this.hold = HOLDS[this.hi++ % HOLDS.length]; if (this.t < dur * 0.7) this.build(); }
      if (this.t > dur * 0.75 && !this.eroded) {
        this.eroded = true; const p = this.segs[0].p;
        for (let i = 1; i < p.length / 2 - 1; i += 2) if (Math.random() < 0.55) spawn({ type: 'ember', x: p[i * 2], y: p[i * 2 + 1], vy: -U(rand(10, 30)), life: rand(0.2, 0.45), size: rand(0.8, 1.4), ramp: ['#ffffff', col], add: true });
      }
      return this.t < dur;
    },
    alpha() { const k = this.t / dur; return k < 0.06 ? 1 : (1 - k) * (0.75 + 0.25 * Math.sin(this.t * 90)); },
    draw(c) {
      if (!this.struck) return;
      const a = this.alpha(), k = this.t / dur, ba = Math.max(0, 1 - k * 2.2);
      drawBolt(c, [this.segs[0]], col, a, w, prof);
      if (ba > 0 && this.segs.length > 1) drawBolt(c, this.segs.slice(1), col, a * ba, w, prof, 0.8);
      add(c); glow(c, bx, by, U(16), deep(col), 0.6 * a);
      if (this.t < 0.04) star(c, bx, by, U(22), col, 0.95, this.t * 3);
    },
    core(c) { if (this.struck && this.t < 0.05) hot(c, bx, by, U(9), '#ffffff', 1); },
  };
  return addFx(e);
}

/** a layered explosion (FireBlast): a flash, the ball of lumps (soot rim, hot heart), a shock ring a beat after, sparks, smoke late */
export function blast(x, y, r, o = {}) {
  const R = U(r), ramp = o.ramp || RAMP.fire, heart = ramp === RAMP.fire ? ['#ffe9a8', '#ffc45a', '#ff9a30', '#f06a1c', '#c8420e', '#8a2608'] : ramp.slice(1);
  const soot = o.soot || (ramp === RAMP.fire ? '#2a1a14' : mix(ramp[ramp.length - 1], '#000000', 0.45)), fb = clamp(0.3 + r / 400, 0.34, 0.5), n = clamp(Math.round(5 + r / 12), 6, 11);
  const lumps = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + rand(-0.4, 0.4), d = i ? rand(0.32, 0.62) : 0; return { dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.8 - (i ? rand(0, 0.15) : 0.12), s: i ? rand(0.4, 0.55) : 0.66, v: i % 4, up: rand(0.6, 1.4), hs: rand(0.85, 1.1) }; });
  if (o.sparks !== false) sparks(x, y, Math.round(8 + r / 6), o.spark || RAMP.spark, -Math.PI / 2, Math.PI, 1.1);
  if (o.embers !== false) after(0.1, () => embers(x, y, Math.round(5 + r / 10), o.ember || RAMP.ember, r * 0.5));
  return addFx({
    t: 0, z: 2, update(dt) {
      this.t += dt;
      if (!this.smoked && this.t > fb * 0.65 && o.smoke !== false) { this.smoked = true; smoke(x, y - R * 0.3, Math.round(3 + r / 14), o.smokeRamp || RAMP.smoke, r * 0.3, r * 0.35, 0.5); }
      return this.t < fb + 0.3;
    },
    draw(c) {
      const t = this.t, fbk = Math.min(1, t / fb), g = easeOut3(Math.min(1, t / 0.08)), cy = y - R * (0.15 + 0.25 * easeOut(fbk)), sz = R * 0.6 * (0.45 + 0.55 * g + 0.3 * fbk);
      add(c, false); glow(c, x, y, R * 1.1, '#100604', 0.5 * Math.max(0, 1 - t / (fb + 0.2)));
      add(c);
      if (t < 0.05) { glow(c, x, cy, R * 1.6, ramp[1], 0.55); hot(c, x, cy, R * 0.4, ramp[0], 0.8); }
      const rt = (t - 0.06) / 0.26; if (rt > 0 && rt < 1) ring(c, x, y, R * (0.35 + 0.8 * easeOut3(rt)), ramp[2], 0.65 * (1 - rt) * (1 - rt), 0.7);
      const fa = 1 - Math.max(0, (t - fb) / 0.22);
      if (fa > 0) {
        add(c, false);
        const sa = Math.min(0.9, 0.25 + fbk * 0.9) * fa;
        for (const L of lumps) { c.globalAlpha = sa; const s = sz * L.s * 1.38; c.drawImage(puffSprite(soot, L.v), x + L.dx * sz + 2 - s, cy + L.dy * sz - L.up * fbk * R * 0.1 + 3 - s, s * 2, s * 2); }
        add(c);
        for (const L of lumps) {
          const col = heart[Math.min(heart.length - 1, Math.floor(fbk * 4.6 + (L.dx || L.dy > -0.1 ? 0.7 : 0)))], s = sz * L.s * (1.05 - 0.5 * fbk) * L.hs;
          c.globalAlpha = 0.9 * (1 - fbk * fbk * 0.5) * fa; c.drawImage(puffSprite(col, (L.v + 1) % 4), x + L.dx * sz - 1 - s, cy + L.dy * sz - L.up * fbk * R * 0.1 - 1.5 - s, s * 2, s * 2);
        }
        hot(c, x, cy, sz * 0.4 * (1 - fbk), ramp[1], 0.85 * (1 - fbk));
      }
    },
    core(c) { if (this.t < 0.1) hot(c, x, y - R * 0.15, R * 0.22, '#ffffff', 1 - this.t / 0.1); },
  });
}
/** a shock ring opening out (normal-blend dark bed, additive bright band) */
export function shockRing(x, y, r, col = '#ffc890', o = {}) {
  const dur = o.dur || 0.38, sq = o.sq ?? 0.6;
  return addFx({ t: -(o.delay || 0), z: 1, update(dt) { this.t += dt; return this.t < dur; },
    draw(c) { if (this.t < 0) return; const k = this.t / dur, rr = U(r) * (0.2 + 0.8 * easeOut3(k)); add(c, false); ring(c, x, y + 2, rr, '#000000', 0.25 * (1 - k), sq); add(c); ring(c, x, y, rr, col, 0.8 * (1 - k) * (1 - k), sq); } });
}
/** a cruciform holy flare: an anamorphic cross, an eight-point star (Holy Cross Flare) */
export function crossFlare(x, y, s = 1, col = '#ffd860', dur = 0.42) {
  const body = deep(col, 0.3), rot = rand(-0.15, 0.15);
  return addFx({ t: 0, z: 2, update(dt) { this.t += dt; return this.t < dur; },
    draw(c) {
      const k = this.t / dur, a = k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.9, S = U(1) * s * (0.7 + 0.5 * Math.sqrt(k));
      add(c); glow(c, x, y, 16 * S, body, 0.6 * a);
      streak(c, x, y, 130 * S, 6 * S, body, 0.75 * a, rot); streak(c, x, y, 80 * S, 5 * S, body, 0.75 * a, rot + Math.PI / 2);
      streak(c, x, y, 150 * S, 2.4 * S, col, a, rot); streak(c, x, y, 90 * S, 2.2 * S, col, a, rot + Math.PI / 2);
      star(c, x, y, 20 * S, col, a * 0.6, Math.PI / 4 + rot);
    },
    core(c) { hot(c, x, y, U(5) * s + 1, '#ffffff', Math.max(0, 1 - this.t / dur * 2.5)); } });
}
/** god rays: warm shafts slanting down onto a point, motes drifting in them */
export function shafts(x, y, h, s = 1, col = '#ffe7a0', dur = 0.9) {
  const n = 5, rays = Array.from({ length: n }, (_, i) => ({ dx: (i - (n - 1) / 2) * 10 + rand(-4, 4), w: rand(5, 11), a: rand(0.5, 1), ph: rand(TAU) }));
  motes(x, y - U(h) * 0.4, 10, RAMP.holy, 26 * s, 30, 1.1, 1.4);
  return addFx({ t: 0, z: 1, update(dt) { this.t += dt; return this.t < dur; },
    draw(c) {
      const k = this.t / dur, a = smooth(0, 0.18, k) * (1 - smooth(0.55, 1, k)); add(c);
      for (const r of rays) {
        const X = x + U(r.dx) * s, w = U(r.w) * s, top = y - U(h), g = c.createLinearGradient(0, top, 0, y);
        g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.6, rgba(col, 0.35 * r.a * a * (0.8 + 0.2 * Math.sin(this.t * 6 + r.ph)))); g.addColorStop(1, rgba(col, 0.6 * r.a * a));
        c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.moveTo(X - w * 0.3 - U(14) * s, top); c.lineTo(X + w * 0.3 - U(14) * s, top); c.lineTo(X + w, y); c.lineTo(X - w, y); c.fill();
      }
      glow(c, x, y, U(30) * s, col, 0.5 * a);
    } });
}
/** a frost burst: a white flash, a cold ring, ice shards thrown, flakes drifting (Frost Burst / Freeze Shatter) */
export function frostBurst(x, y, s = 1) {
  flakes(x, y, Math.round(10 * s), RAMP.ice, s);
  sparks(x, y, Math.round(6 * s), ['#ffffff', '#c8f0ff', '#60c8ff', '#2060d0'], -Math.PI / 2, Math.PI, 0.8, 300);
  const shards = Array.from({ length: Math.round(5 + 2 * s) }, () => ({ a: rand(TAU), l: rand(10, 22) * s, w: rand(2.5, 4.5) * s }));
  return addFx({ t: 0, z: 2, update(dt) { this.t += dt; return this.t < 0.6; },
    draw(c) {
      const k = this.t / 0.6, g = easeOut3(Math.min(1, this.t / 0.1)), a = 1 - smooth(0.4, 1, k);
      add(c); glow(c, x, y, U(34) * s, '#60c8ff', 0.5 * a); ring(c, x, y, U(40) * s * (0.3 + 0.7 * easeOut3(k)), '#c8f0ff', 0.7 * (1 - k), 0.75);
      for (const sh of shards) {
        const L = U(sh.l) * g, ca = Math.cos(sh.a), sa = Math.sin(sh.a), bx = x + ca * U(6), by = y + sa * U(6), w = U(sh.w);
        add(c, false); c.globalAlpha = 0.85 * a; c.fillStyle = '#d8f4ff';
        c.beginPath(); c.moveTo(bx - sa * w * 0.5, by + ca * w * 0.5); c.lineTo(bx + ca * L, by + sa * L); c.lineTo(bx + sa * w * 0.5, by - ca * w * 0.5); c.fill();
        add(c); c.globalAlpha = 0.6 * a; c.strokeStyle = '#60c8ff'; c.lineWidth = 1; c.stroke();
      }
    },
    core(c) { if (this.t < 0.06) hot(c, x, y, U(10) * s, '#ffffff', 1 - this.t / 0.06); } });
}
/** a ring of runes turning (Inscribed Glyph Circle): marks a target or seals a stone */
const RUNES = [[[-1, -1, 1, 1], [-1, 1, 0, 0], [0, -1, 0, 1]], [[-1, -1, -1, 1], [-1, 0, 1, -1], [-1, 0, 1, 1]], [[0, -1, 0, 1], [-1, -0.4, 1, -0.4], [-0.6, 0.4, 0.6, 0.4]],
  [[-1, 1, 0, -1], [0, -1, 1, 1], [-0.5, 0.2, 0.5, 0.2]], [[-1, -1, 1, -1], [1, -1, -1, 1], [-1, 1, 1, 1]], [[0, -1, -1, 0], [-1, 0, 0, 1], [0, 1, 1, 0], [1, 0, 0, -1]],
  [[-1, -1, 0, 0], [1, -1, 0, 0], [0, 0, 0, 1]], [[-1, 0, 1, 0], [0, -1, 0, 1], [-1, -1, 1, 1]], [[-1, 1, -1, -1], [-1, -1, 1, 0], [1, 0, -1, 1]]];
export function glyphs(x, y, r, col = '#c060ff', dur = 0.9, sq = 1) {
  const n = 8, seed = randi(0, 8);
  return addFx({ t: 0, z: 2, update(dt) { this.t += dt; return this.t < dur; },
    draw(c) {
      const k = this.t / dur, a = smooth(0, 0.15, k) * (1 - smooth(0.6, 1, k)), R = U(r) * (0.85 + 0.15 * easeOut3(Math.min(1, k * 3))), rot = this.t * 1.4;
      add(c); ring(c, x, y, R * 1.12, col, 0.6 * a, sq); ring(c, x, y, R * 0.72, col, 0.35 * a, sq);
      c.strokeStyle = mix(col, '#ffffff', 0.5); c.lineWidth = Math.max(1, U(1.3)); c.globalAlpha = a; c.lineCap = 'round';
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const q = rot + (i / n) * TAU, gx = x + Math.cos(q) * R * 0.92, gy = y + Math.sin(q) * R * 0.92 * sq, s = U(3.2), co = Math.cos(q + Math.PI / 2), si = Math.sin(q + Math.PI / 2);
        for (const [x0, y0, x1, y1] of RUNES[(seed + i) % RUNES.length]) { c.moveTo(gx + (x0 * co - y0 * si) * s, gy + (x0 * si + y0 * co) * s * sq); c.lineTo(gx + (x1 * co - y1 * si) * s, gy + (x1 * si + y1 * co) * s * sq); }
      }
      c.stroke();
    } });
}
/** a hex shield flaring round a body (Hex Shield) */
export function hexShield(x, y, r, col = '#8ad0ff', dur = 0.7) {
  return addFx({ t: 0, z: 2, update(dt) { this.t += dt; return this.t < dur; },
    draw(c) {
      const k = this.t / dur, a = smooth(0, 0.12, k) * (1 - smooth(0.45, 1, k)), R = U(r) * (0.9 + 0.1 * easeOut3(Math.min(1, k * 4)));
      add(c); glow(c, x, y, R * 1.2, deep(col), 0.4 * a);
      c.lineWidth = Math.max(1, U(1.4)); c.strokeStyle = col;
      const h = R / 3.2;
      for (let q = -3; q <= 3; q++) for (let p = -3; p <= 3; p++) {
        const cx = x + (p + (q & 1 ? 0.5 : 0)) * h * 1.73, cy = y + q * h * 1.5, d = Math.hypot(cx - x, cy - y) / R; if (d > 0.95) continue;
        c.globalAlpha = a * (0.25 + 0.75 * d * d) * (0.7 + 0.3 * Math.sin(this.t * 12 - d * 6));
        c.beginPath(); for (let i = 0; i < 6; i++) { const t = Math.PI / 6 + (i * Math.PI) / 3; c.lineTo(cx + Math.cos(t) * h * 0.92, cy + Math.sin(t) * h * 0.92); } c.closePath(); c.stroke();
      }
      ring(c, x, y, R, col, 0.8 * a);
    } });
}
/** a missile from a to b: kind draws its head and trail; on arrival `hit` (and the promise) */
export function missile(ax, ay, bx, by, o = {}) {
  return new Promise(res => {
    if (!live()) { if (o.hit) o.hit(); res(); return; }
    const thin0 = o.kind === 'arrow' || o.kind === 'spear', dur = o.dur || 0.32, arc = U(o.arc || 0), rib = new Ribbon(o.trail || (thin0 ? 8 : 12)), kind = o.kind || 'orb', col = o.color || '#c060ff', side = o.side || 1;
    const thin = kind === 'arrow' || kind === 'spear' || kind === 'dagger' || kind === 'bone', s = thin ? Math.max(1.5, o.s || 1) : o.s || 1;
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L * side, ny = dx / L * side;
    const pos = k => { const e = o.ease ? o.ease(k) : k, bow = Math.sin(Math.PI * e) * arc; return [ax + dx * e + nx * bow, ay + dy * e + ny * bow]; };
    addFx({
      t: -(o.delay || 0), z: 2, x: ax, y: ay, a: Math.atan2(dy, dx),
      update(dt) {
        this.t += dt; if (this.t < 0) return true;
        const k = Math.min(1, this.t / dur), [x, y] = pos(k), [px, py] = pos(Math.max(0, k - 0.02));
        this.a = Math.atan2(y - py, x - px) || this.a; this.x = x; this.y = y; rib.push(x, y);
        trailOf(kind, x, y, this.a, col, s, o);
        if (k >= 1) { if (o.hit) o.hit(); res(); return false; }
        return true;
      },
      draw(c) { if (this.t < 0) return; headOf(kind, c, this, rib, col, s, o); },
      core(c) { if (this.t >= 0) hot(c, this.x, this.y, U(thin ? 2.6 : 3.5) * s, '#ffffff', thin ? 0.8 : 0.9); },
    });
  });
}
function trailOf(kind, x, y, a, col, s, o) {
  if (kind === 'fireball') {
    if (Math.random() < 0.9) spawn({ type: 'puff', v: randi(0, 3), x: x + rand(-3, 3), y: y + rand(-3, 3), vx: U(rand(-20, 20)), vy: U(rand(-30, 0)), drag: 2, life: rand(0.25, 0.45), size: 5 * s, size1: 9 * s, ramp: ['#ffe9a8', '#ffb040', '#ff6a18', '#c02806', '#3a1a10'], add: true, alpha: 0.8, rot: rand(TAU) });
    if (Math.random() < 0.5) spawn({ type: 'ember', x, y, vx: U(rand(-40, 40)), vy: U(rand(-40, 40)), drag: 2, life: rand(0.3, 0.6), size: rand(0.8, 1.4), ramp: RAMP.ember, add: true });
  } else if (kind === 'orb' || kind === 'wisp' || kind === 'glob') {
    const r = o.ramp || rampOf(o.el);
    if (Math.random() < 0.8) spawn({ type: 'mote', x: x + rand(-2, 2), y: y + rand(-2, 2), vx: U(rand(-25, 25)), vy: U(rand(-25, 25)), drag: 3, life: rand(0.2, 0.45), size: rand(1, 2) * s, ramp: r.slice(1), add: true });
    if (kind === 'glob' && Math.random() < 0.35) spawn({ type: 'spark', x, y, vx: U(rand(-60, 60)), vy: U(rand(20, 80)), g: 600, life: rand(0.2, 0.35), size: 1.4 * s, ramp: r.slice(2), add: false, len: 6 });
  } else if (kind === 'shard') {
    if (Math.random() < 0.6) spawn({ type: 'flake', x, y, vx: U(rand(-40, 40)), vy: U(rand(-40, 40)), drag: 3, life: rand(0.3, 0.6), size: rand(1, 2), rot: rand(TAU), vr: rand(-8, 8), ramp: RAMP.ice });
  } else if (kind === 'bone' && Math.random() < 0.3) spawn({ type: 'puff', v: randi(0, 3), x, y, drag: 2, life: 0.4, size: 3, size1: 6, ramp: ['#d8d0c0', '#8a8070'], alpha: 0.35 });
}
function headOf(kind, c, m, rib, col, s, o) {
  const x = m.x, y = m.y, a = m.a;
  if (kind === 'fireball') {
    rib.draw(c, [['#ff6a18', U(9) * s, 0.25], ['#ffc050', U(4) * s, 0.5]]);
    add(c); glow(c, x, y, U(16) * s, '#ff7a10', 0.8); hot(c, x, y, U(8) * s, '#ffd060', 1); c.globalAlpha = 0.9;
    const T = c.getTransform(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.drawImage(tongueSprite('#ffa028', randi(0, 2)), -U(6) * s, -U(2) * s, U(12) * s, U(26) * s); c.setTransform(T);
  } else if (kind === 'orb' || kind === 'wisp' || kind === 'glob') {
    const E = elem(o.el || 'arcane');
    if (kind === 'glob') { add(c, false); c.globalAlpha = 0.95; c.fillStyle = E.dark; c.beginPath(); c.ellipse(x, y, U(6.5) * s, U(5.5) * s, a, 0, TAU); c.fill(); }
    add(c); rib.draw(c, [[deep(E.glow), U(kind === 'wisp' ? 7 : 10) * s, 0.5], [E.glow, U(4) * s, 0.75], [E.core, U(1.6) * s, 0.9]]);
    glow(c, x, y, U(kind === 'wisp' ? 12 : 16) * s, E.glow, 0.8); hot(c, x, y, U(6) * s, E.core, 1);
    if (kind === 'orb') star(c, x, y, U(12) * s, E.core, 0.6, FX.time * 7);
  } else if (kind === 'shard') {
    rib.draw(c, [['#60c8ff', U(5) * s, 0.4], ['#e0f8ff', U(2) * s, 0.8]]);
    const T = c.getTransform(); c.translate(x, y); c.rotate(a);
    add(c, false); c.globalAlpha = 0.95; c.fillStyle = '#d8f4ff'; c.beginPath(); c.moveTo(U(12) * s, 0); c.lineTo(-U(6) * s, U(3.4) * s); c.lineTo(-U(9) * s, 0); c.lineTo(-U(6) * s, -U(3.4) * s); c.fill();
    c.strokeStyle = '#2060d0'; c.lineWidth = 1; c.stroke(); c.setTransform(T);
    add(c); glow(c, x, y, U(12) * s, '#60c8ff', 0.6);
  } else if (kind === 'arrow' || kind === 'spear') {
    const len = U(kind === 'spear' ? 30 : 24) * s, T = c.getTransform();
    add(c); rib.draw(c, [[deep(o.color || '#ffe2a0'), U(5) * s, 0.3], [o.color || '#fff4d8', U(1.8) * s, 0.7]]); glow(c, x, y, U(9) * s, o.color || '#ffe2a0', 0.75); streak(c, x - Math.cos(a) * len * 0.6, y - Math.sin(a) * len * 0.6, len * 2.2, U(1.2) * s, o.color || '#ffe2a0', 0.5, a);
    c.translate(x, y); c.rotate(a); add(c, false); c.globalAlpha = 1;
    c.strokeStyle = kind === 'spear' ? '#fff3c0' : '#e8d2a8'; c.lineWidth = U(1.6) * s; c.beginPath(); c.moveTo(-len, 0); c.lineTo(0, 0); c.stroke();
    c.fillStyle = kind === 'spear' ? '#ffffff' : '#d8d4cc'; c.beginPath(); c.moveTo(U(6) * s, 0); c.lineTo(-U(1.5) * s, U(2.6) * s); c.lineTo(-U(1.5) * s, -U(2.6) * s); c.fill();
    if (kind === 'arrow') { c.fillStyle = o.fletch || '#e8e0d0'; for (const sg of [1, -1]) { c.beginPath(); c.moveTo(-len, 0); c.lineTo(-len - U(4) * s, U(3) * sg * s); c.lineTo(-len + U(5) * s, 0); c.fill(); } }
    c.setTransform(T);
  } else if (kind === 'dagger' || kind === 'bone') {
    const spin = FX.time * (kind === 'dagger' ? 26 : 14) + m.a, T = c.getTransform();
    add(c); rib.draw(c, [[deep(o.color || '#c8a8ff'), U(6) * s, 0.35], [o.color || '#c8a8ff', U(2.4) * s, 0.7]]); glow(c, x, y, U(10) * s, o.color || '#c8a8ff', 0.7);
    c.translate(x, y); c.rotate(spin); add(c, false); c.globalAlpha = 1;
    if (kind === 'dagger') {
      c.fillStyle = '#e8eef4'; c.beginPath(); c.moveTo(U(11) * s, 0); c.lineTo(0, U(2.2) * s); c.lineTo(0, -U(2.2) * s); c.fill();
      c.fillStyle = '#3a2a1c'; c.fillRect(-U(6) * s, -U(1.3) * s, U(6) * s, U(2.6) * s); c.fillStyle = '#c8a050'; c.fillRect(-U(0.8) * s, -U(3.4) * s, U(1.6) * s, U(6.8) * s);
    } else { c.fillStyle = '#e8e0cc'; c.beginPath(); c.moveTo(U(9) * s, 0); c.lineTo(-U(5) * s, U(3) * s); c.lineTo(-U(7) * s, 0); c.lineTo(-U(5) * s, -U(3) * s); c.fill(); c.strokeStyle = '#6a5a48'; c.lineWidth = 1; c.stroke(); }
    c.setTransform(T);
  }
}
/** a layered beam a -> b held a beat (Layered Laser / Charged Eye Laser): a charge at its foot, then the beam */
export function beam(ax, ay, bx, by, o = {}) {
  const E = elem(o.el || 'hostile'), dur = o.dur || 0.42, charge = o.charge ?? 0.18, w = U(o.w || 7);
  return new Promise(res => {
    if (!live()) { if (o.hit) o.hit(); res(); return; }
    addFx({ t: 0, z: 2,
      update(dt) {
        this.t += dt;
        if (!this.fired && this.t >= charge) { this.fired = true; sparks(bx, by, 10, rampOf(o.el === 'hostile' ? 'fire' : o.el), Math.atan2(ay - by, ax - bx), 1, 1); if (o.hit) o.hit(); res(); }
        if (this.fired && Math.random() < 0.6) spawn({ type: 'mote', x: lerp(ax, bx, Math.random()), y: lerp(ay, by, Math.random()), vx: U(rand(-30, 30)), vy: U(rand(-30, 30)), drag: 2, life: 0.3, size: rand(0.8, 1.5), ramp: [E.core, E.glow], add: true });
        return this.t < charge + dur;
      },
      draw(c) {
        const t = this.t; add(c);
        if (t < charge) { const k = t / charge; glow(c, ax, ay, U(8 + 14 * k), E.glow, 0.4 + 0.5 * k); hot(c, ax, ay, U(3 + 5 * k), E.core, k); return; }
        const k = (t - charge) / dur, a = k < 0.1 ? 1 : 1 - smooth(0.55, 1, k), ww = w * (k < 0.08 ? 1.4 : 1) * (0.9 + 0.1 * Math.sin(t * 70)), ang = Math.atan2(by - ay, bx - ax), L = Math.hypot(bx - ax, by - ay);
        const T = c.getTransform(); c.translate(ax, ay); c.rotate(ang);
        add(c, false); c.globalAlpha = 0.35 * a; c.fillStyle = E.dark; c.fillRect(0, -ww * 0.9, L, ww * 1.8);
        add(c); c.globalAlpha = 0.5 * a; c.fillStyle = E.glow; c.fillRect(0, -ww * 0.6, L, ww * 1.2);
        c.globalAlpha = 0.85 * a; c.fillStyle = E.core; c.fillRect(0, -ww * 0.22, L, ww * 0.44);
        c.setTransform(T);
        glow(c, ax, ay, U(16), E.glow, 0.7 * a); glow(c, bx, by, U(22), E.glow, 0.8 * a); star(c, bx, by, U(18), E.core, 0.7 * a, t * 5);
      },
      core(c) { if (this.t >= charge) hot(c, bx, by, U(6), '#ffffff', 1 - (this.t - charge) / dur); },
    });
  });
}
/** a rolling breath a -> b (Rolling Dragon Breath): puffs and tongues pouring along a widening cone */
export function breath(ax, ay, bx, by, o = {}) {
  const ramp = o.ramp || RAMP.fire, dur = o.dur || 0.5, n = o.n || 30, ang = Math.atan2(by - ay, bx - ax), L = Math.hypot(bx - ax, by - ay);
  const reach = 0.28, ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
  return new Promise(res => {
    if (!live()) { if (o.hit) o.hit(); res(); return; }
    let i = 0;
    addFx({ t: 0, z: 1, update(dt) {
      this.t += dt;
      while (i < n * Math.min(1, this.t / dur)) {
        i++; const sp = L / rand(0.3, 0.4), a = ang + rand(-0.2, 0.2);
        spawn({ type: 'puff', v: randi(0, 3), x: ax, y: ay, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.7, life: rand(0.48, 0.62), size: 8, size1: 30, ramp: ramp.slice(1, 6), add: true, alpha: 0.85, rot: rand(TAU), vr: rand(-3, 3) });
        if (i % 2 === 0) spawn({ type: 'spark', x: ax, y: ay, vx: Math.cos(a) * sp * 1.15, vy: Math.sin(a) * sp * 1.15, drag: 0.5, life: 0.42, size: 1.4, ramp: ramp.slice(1), add: true });
      }
      if (!this.hit && this.t > reach + 0.06) { this.hit = true; if (o.hit) o.hit(); res(); }
      return this.t < dur + 0.25;
    }, draw(c) {
      add(c);
      const t = this.t, fade = t < dur ? 1 : Math.max(0, 1 - (t - dur) / 0.25), f = Math.min(1, t / reach) * L;
      glow(c, ax, ay, U(20), ramp[2], 0.7 * fade);
      if (f < 2 || fade <= 0) return;
      // the jet: a flickering tapered cone from the mouth to the front of the gout
      const w0 = U(6), w1 = U(34) * (0.85 + 0.15 * Math.sin(t * 41)), ex = ax + ux * f, ey = ay + uy * f, wf = w0 + (w1 - w0) * (f / L);
      const g = c.createLinearGradient(ax, ay, ex, ey);
      g.addColorStop(0, rgba(ramp[2], 0.9 * fade)); g.addColorStop(0.4, rgba(ramp[3], 0.7 * fade)); g.addColorStop(0.8, rgba(ramp[4] || ramp[3], 0.35 * fade)); g.addColorStop(1, rgba(ramp[4] || ramp[3], 0));
      c.globalAlpha = 1; c.fillStyle = g; c.beginPath();
      c.moveTo(ax + nx * w0, ay + ny * w0);
      c.quadraticCurveTo(ax + ux * f * 0.55 + nx * wf * 1.1, ay + uy * f * 0.55 + ny * wf * 1.1, ex + nx * wf, ey + ny * wf);
      c.lineTo(ex - nx * wf, ey - ny * wf);
      c.quadraticCurveTo(ax + ux * f * 0.55 - nx * wf * 1.1, ay + uy * f * 0.55 - ny * wf * 1.1, ax - nx * w0, ay - ny * w0);
      c.closePath(); c.fill();
    } });
  });
}
/** life drawn from a to b in a stream of orbs (Life Siphon / Blood Orbs) */
export function siphon(ax, ay, bx, by, o = {}) {
  const ramp = o.ramp || RAMP.blood, n = o.n || 9, dur = o.dur || 0.6;
  for (let i = 0; i < n; i++) {
    const d = (i / n) * dur * 0.6, bow = rand(-40, 40), T = rand(0.35, 0.5);
    after(d, () => {
      const p = spawn({ type: 'mote', x: ax, y: ay, life: T, size: rand(1.4, 2.4), ramp: ramp.slice(1, 4), add: true, alpha: 1,
        upd: q => { const k = q.t / q.life, e = easeIn(k), bw = Math.sin(Math.PI * k) * U(bow); const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1; q.x = ax + dx * e - dy / L * bw; q.y = ay + dy * e + dx / L * bw; } });
      if (p) p.vx = p.vy = 0;
    });
  }
  after(dur * 0.6 + 0.4, () => motes(bx, by, 6, ramp.slice(1), 12, -20, 0.5, 1.6));
}
/** claw rakes: three parallel slashes across a body (Rakes) */
export function rakes(x, y, s, pal, ang = 0.9, n = 3) {
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * U(9) * s, ox = Math.cos(ang + Math.PI / 2) * off, oy = Math.sin(ang + Math.PI / 2) * off;
    cut(x + ox, y + oy, ang, 46 * s, pal, 2.4 * s, i * 0.035);
  }
}
/** jaws snapping: two crescents closing on a point */
export function jaws(x, y, s, pal) {
  const r = U(26) * s;
  smear({ x, y: y - r * 0.2, r, a0: Math.PI * 1.05, a1: Math.PI * 1.95, pal, th: 0.42, sq: 0.55, sweep: 0.07, hold: 0.04, fade: 0.14 });
  smear({ x, y: y + r * 0.2, r, a0: Math.PI * 0.95, a1: Math.PI * 0.05, pal, th: 0.42, sq: 0.55, sweep: 0.07, hold: 0.04, fade: 0.14 });
  after(0.07, () => sparks(x, y, 8, pal.spark));
}
/** a swirl of motes pulled round a point (a vortex: the Slab torn up) */
export function vortex(x, y, r, ramp = RAMP.void, dur = 0.7) {
  for (let i = 0; i < 26; i++) {
    const a0 = rand(TAU), d0 = U(r) * rand(0.6, 1.1), spin = rand(5, 8);
    spawn({ type: 'mote', x, y, life: dur * rand(0.7, 1), size: rand(1, 2), ramp, add: true,
      upd: q => { const k = q.t / q.life, d = d0 * (1 - easeIn(k)), a = a0 + spin * q.t; q.x = x + Math.cos(a) * d; q.y = y + Math.sin(a) * d * 0.8; } });
  }
  return addFx({ t: 0, z: 1, update(dt) { this.t += dt; return this.t < dur; }, draw(c) { const k = this.t / dur; add(c); glow(c, x, y, U(r) * (1 - 0.6 * k), ramp[2], 0.5 * Math.sin(Math.PI * k)); } });
}
/** tendrils of void curling up out of a point (Void Tendrils): dark bodies with one bright rim */
export function tendrils(x, y, s = 1, col = '#9030d0', dur = 0.8, n = 5) {
  const T = Array.from({ length: n }, (_, i) => ({ a: -Math.PI / 2 + (i - (n - 1) / 2) * 0.45 + rand(-0.15, 0.15), L: rand(26, 44) * s, ph: rand(TAU), w: rand(3, 5) * s }));
  return addFx({ t: 0, z: 2, update(dt) { this.t += dt; return this.t < dur; },
    draw(c) {
      const k = this.t / dur, g = easeOut3(Math.min(1, k * 2.2)), a = 1 - smooth(0.6, 1, k);
      for (const td of T) {
        const pts = []; for (let i = 0; i <= 10; i++) { const f = i / 10, l = U(td.L) * f * g, wob = Math.sin(f * 5 + this.t * 9 + td.ph) * U(6) * f; pts.push([x + Math.cos(td.a) * l - Math.sin(td.a) * wob, y + Math.sin(td.a) * l + Math.cos(td.a) * wob]); }
        for (const [cc, ww, al, op] of [['#120018', 1, 0.85, false], [col, 0.35, 0.9, true]]) {
          add(c, op); c.strokeStyle = cc; c.lineCap = 'round';
          for (let i = 0; i < 10; i++) { c.globalAlpha = al * a; c.lineWidth = Math.max(0.6, U(td.w) * ww * (1 - i / 10)); c.beginPath(); c.moveTo(pts[i][0], pts[i][1]); c.lineTo(pts[i + 1][0], pts[i + 1][1]); c.stroke(); }
        }
      }
      add(c); glow(c, x, y, U(18) * s, col, 0.5 * a);
    } });
}
/** a soft aura of an element round a body, swelling and gone (buffs: Bloodlust, Howl, Onslaught) */
export function aura(x, y, r, col, dur = 0.8) {
  motes(x, y, 14, [mix(col, '#ffffff', 0.6), col, deep(col)], r * 0.8, -60, 0.8, 1.6);
  return addFx({ t: 0, z: 1, update(dt) { this.t += dt; return this.t < dur; },
    draw(c) { const k = this.t / dur, a = Math.sin(Math.PI * k); add(c); glow(c, x, y, U(r) * (0.8 + 0.4 * k), col, 0.55 * a); ring(c, x, y, U(r) * (0.6 + 0.6 * k), col, 0.5 * a * (1 - k), 0.8); } });
}
/** flames licking up a body for a while (Burning Bodies) */
export function burning(x, y, w, dur = 0.9, ramp = RAMP.tongue) {
  let acc = 0;
  return addFx({ t: 0, z: 1, update(dt) {
    this.t += dt; acc += dt * 26;
    while (acc > 1) { acc--; spawn({ type: 'tongue', v: randi(0, 2), x: x + U(rand(-w, w)), y: y + U(rand(-4, 6)), vx: U(rand(-6, 6)), vy: -U(rand(20, 50)), drag: 1, life: rand(0.3, 0.55), size: rand(3, 5.5), ramp, add: true, alpha: 0.85 }); }
    return this.t < dur;
  }, draw() {} });
}
