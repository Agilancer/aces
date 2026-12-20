// ACES OF THE HOLLOW — who strikes how. The struck line flares where it lies, then the striker's own blow crosses the Slab: the hero's by calling, the foe's by the creature it is (its archetype and
// element in the bestiary) and how great a lord it is. The hand sets the shape: a Pair is a cut, a Flush calls the sky down;
// the share of life the blow takes sets its weight: a scratch does not shake the room, a third of a life flashes and rings. What the suits woke rides on the blow: Blades cut again, Embers set the body alight, Tides
// burst into ice, Graves draw the life back across the Slab. Built on fx.js (Velscour's spell-effects kit).
import * as F from './fx.js';
import { sfx } from './audio.js';

const { U, rand, RAMP } = F;
/** each calling's blow: its accent and how it fights */
export const HERO_FX = {
  paladin: { ac: '#ffd060', how: 'Holy blade: a gold-rimmed cut and a cross of light; great hands bring the shafts of heaven down.' },
  barbarian: { ac: '#ff7a32', how: 'Overhead axe: the smash shakes the ground; great hands cut twice.' },
  rogue: { ac: '#b48cff', how: 'Thrown knives, more for a better hand, and a flurry after the best.' },
  wizard: { ac: '#ff9a50', how: "The line's own suit: Blades call lightning, Embers a fireball, Tides ice, Graves the void." },
  necromancer: { ac: '#80ffd0', how: 'Soul wisps curling across the Slab; great hands raise the void under the foe.' },
  ranger: { ac: '#a8d880', how: 'Arrows, a volley for a better hand, and a rain of them for the best.' },
};
/** a foe's blow by its archetype (bestiary `arch`) */
const ARCH = {
  knight: 'blade', skeleton: 'blade', zombie: 'blade', ghoul: 'claw', imp: 'bolt', archer: 'arrow',
  cultist: 'bolt', wraith: 'void', elemental: 'bolt', eye: 'beam', slime: 'glob', shroom: 'spores',
  golem: 'smash', abomination: 'smash', gargoyle: 'smash', demon: 'breath',
  hound: 'jaws', worm: 'jaws', spider: 'claw', bat: 'claw', scorpion: 'sting', beetle: 'glob',
};
const EL_OF_ARCH = { wraith: 'shadow', cultist: 'arcane', imp: 'fire', elemental: 'arcane', eye: 'hostile', slime: 'poison', shroom: 'poison', demon: 'fire', beetle: 'poison' };
export const foeFx = (arch, el, grp) => {
  let how = ARCH[arch] || 'blade';
  if (grp === 'dragons') how = 'breath';
  return { how, el: el || EL_OF_ARCH[arch] || '' };
};

/** the struck line flares where it lies: a burst of light on each of its cards, a beat before the blow */
export function charge(cards, ramp, dur = 0.14) {
  if (F.FX.calm) return Promise.resolve();
  for (const [x, y] of cards) {
    F.spawn({ type: 'mote', x, y, life: 0.32, size: 4.5, ramp, add: true, alpha: 0.85 });
    for (let i = 0; i < 3; i++) F.spawn({ type: 'spark', x: x + U(rand(-8, 8)), y, vx: U(rand(-40, 40)), vy: U(rand(-130, -60)), drag: 2, life: rand(0.2, 0.32), size: 1.2, ramp, add: true, len: 8 });
  }
  return F.sleep(dur);
}
/** how hard the blow lands, from the share of the target's life it takes (o.dmg, 0..1): sets the shakes' weight and o.k, the size of what is drawn */
function weigh(o) {
  const d = o.dmg ?? 0.15;
  F.FX.weight = d < 0.08 ? 0 : d < 0.15 ? 0.5 : 1 + Math.min(1, (d - 0.15) * 4);
  o.k = 1 + 0.35 * Math.min(1, Math.max(0, (d - 0.1) / 0.3));
  o.wt = ++weighs;
  return d;
}
let weighs = 0;   // a blow's weight is let go only if no later blow has set its own (two lines struck in one turn)
const unweigh = o => F.after(0.7, () => { if (o.wt === weighs) F.FX.weight = 1; });

/** power from the hand: 0 for a Pair up to 1 for a Royal Flush */
const pow = rank => Math.min(1, Math.max(0, (rank - 1) / 9));

/**
 * The hero strikes. o: { cls, from: [x, y] its portrait, to: [x, y, w, h] the foe's art, cards: [[x, y]] the line's cards,
 * rank, suits (of the line), hit }. Resolves at the moment of impact (the damage shows then); what follows plays on.
 */
export async function heroStrike(o) {
  if (!F.live()) return;
  const { cls, from, to, rank } = o, p = pow(rank), ac = (HERO_FX[cls] || HERO_FX.paladin).ac, big = rank >= 5, huge = rank >= 7;
  weigh(o);
  const [tx, ty, tw, th] = to, cx = tx, cy = ty + th * 0.08, R = Math.max(tw, th) * o.k;
  await charge(o.cards, ['#ffffff', F.mix('#ffffff', ac, 0.5), ac]);
  const hit = () => impact(o, cx, cy, R, ac, false);
  if (cls === 'paladin') {
    const pal = F.steel(ac);
    dash(from, [cx, cy], ac); sfx('swing');
    if (big) { F.shafts(cx, cy + th * 0.2, th * 1.6 / (F.FX.u / 10), 1 + p, '#ffe7a0', 0.9); sfx('holy'); await F.sleep(0.2); }
    F.smear({ x: cx - R * 0.15, y: cy + R * 0.05, r: R * (0.5 + 0.12 * p), a0: -2.3, a1: 0.55, rot: -0.35, sq: 0.62, pal, th: 0.5 + 0.12 * p, k: 1 + p });
    if (huge) F.smear({ x: cx + R * 0.15, y: cy, r: R * 0.52, a0: -0.9, a1: 2.6, rot: 0.3, sq: 0.6, pal, delay: 0.12, k: 1.4 });
    await F.sleep(0.08);
    F.cut(cx, cy, -0.62, 60 + 30 * p, pal, 2.6 + p);
    F.crossFlare(cx, cy, 1 + 0.8 * p, '#ffd860', 0.45 + 0.2 * p); sfx('crit', { vol: 0.6 });
  } else if (cls === 'barbarian') {
    const pal = F.steel(ac);
    dash(from, [cx, cy], ac); sfx('whoosh');
    F.smear({ x: cx + R * 0.1, y: cy - R * 0.05, r: R * (0.55 + 0.1 * p), a0: -2.6, a1: 1.1, rot: 0.15, sq: 0.8, pal, th: 0.62, sweep: 0.11, k: 1.3 + p });
    if (big) F.smear({ x: cx - R * 0.1, y: cy, r: R * 0.55, a0: -0.5, a1: 2.7, rot: -0.25, sq: 0.7, pal, delay: 0.09, th: 0.55, k: 1.3 });
    await F.sleep(0.11);
    F.cut(cx + R * 0.05, cy, 1.25, 70 + 30 * p, pal, 3.2 + p);
    F.shockRing(cx, ty + th * 0.45, 46 + 30 * p, '#ffc890', { sq: 0.32 }); F.smoke(cx, ty + th * 0.45, 5 + Math.round(4 * p), RAMP.dust, 9, 26, 0.55);
    F.sparks(cx, ty + th * 0.42, 10 + Math.round(8 * p), RAMP.spark, -Math.PI / 2, 1.1, 1.1);
    F.shake(4 + 6 * p, 0.22 + 0.15 * p); sfx('thud');
  } else if (cls === 'rogue') {
    const pal = F.steel(ac), n = 1 + (rank >= 3) + (rank >= 4) + (rank >= 6), hits = [];
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, ox = rand(-0.18, 0.18) * tw, oy = rand(-0.15, 0.1) * th;
      hits.push(F.missile(from[0], from[1], cx + ox, cy + oy, { kind: 'dagger', color: ac, dur: 0.22, arc: 26 + i * 8, side, delay: i * 0.07, s: 1.2,
        hit: () => { F.cut(cx + ox, cy + oy, rand(-1, 1), 40, pal, 2); sfx('hit', { rate: 1.3 }); } }));
      sfx('shoot', { rate: 1.4 });
    }
    await hits[0];
    if (big) { F.smear({ x: cx, y: cy, r: R * 0.45, a0: -2.8, a1: 0.2, sq: 0.45, rot: 0.4, pal, th: 0.35, delay: 0.1 }); F.smear({ x: cx, y: cy, r: R * 0.45, a0: 0.3, a1: 3.3, sq: 0.45, rot: -0.4, pal, th: 0.35, delay: 0.2 }); }
  } else if (cls === 'wizard') {
    const el = ['light', 'fire', 'cold', 'shadow'][topSuit(o.suits)];
    sfx('cast'); await spell(el, from, [cx, cy], R, p, true);
  } else if (cls === 'necromancer') {
    const n = 2 + (rank >= 3) + (rank >= 5) + (rank >= 7), hits = [];
    sfx('summon', { vol: 0.7 });
    for (let i = 0; i < n; i++) hits.push(F.missile(from[0], from[1], cx + rand(-0.12, 0.12) * tw, cy + rand(-0.1, 0.1) * th, { kind: 'wisp', el: 'spirit', ramp: RAMP.spirit, dur: 0.42, arc: 40 + rand(30), side: i % 2 ? 1 : -1, delay: i * 0.06, trail: 16, ease: F.easeIn }));
    await hits[0];
    F.tendrils(cx, ty + th * 0.42, 1 + p, '#40d0a0', 0.8, 4 + Math.round(3 * p)); F.motes(cx, cy, 10, RAMP.spirit, 26, -40, 0.8, 1.8); sfx('shadow');
    if (big) { F.vortex(cx, cy, 44, RAMP.spirit, 0.6); F.flash('#40d0a0', 0.12); }
  } else if (cls === 'ranger') {
    const n = rank >= 6 ? 5 : rank >= 3 ? 3 : 1, hits = [], pal = F.steel(ac);
    for (let i = 0; i < n; i++) {
      const ox = (i - (n - 1) / 2) * tw * 0.12, oy = rand(-0.1, 0.1) * th;
      hits.push(F.missile(from[0], from[1], cx + ox, cy + oy, { kind: 'arrow', color: '#e8f8c0', fletch: ac, dur: 0.24, arc: 14 + Math.abs(ox) / 4, side: ox < 0 ? -1 : 1, delay: i * 0.05, s: 1.15,
        hit: () => { F.cut(cx + ox, cy + oy, rand(-0.6, 0.6) - 1.57, 26, pal, 1.6); } }));
    }
    sfx('shoot');
    await hits[0];
    if (big) {           // the rain: arrows falling out of the sky onto it
      for (let i = 0; i < 7; i++) { const ox = rand(-0.35, 0.35) * tw; F.missile(cx + ox - U(30), cy - U(260), cx + ox, cy + rand(-0.1, 0.25) * th, { kind: 'arrow', color: '#e8f8c0', fletch: ac, dur: 0.22, delay: 0.1 + i * 0.04, hit: () => F.sparks(cx + ox, cy, 3, pal.spark) }); }
      F.shake(3, 0.2);
    }
  }
  hit(); unweigh(o);
}
const topSuit = s => { let t = 0; for (let i = 1; i < 4; i++) if (s[i] > s[t]) t = i; return t; };

/** a short streak from the striker to its mark: the rush of a blow from across the Slab */
function dash(a, b, col) {
  const rib = new F.Ribbon(10);
  F.addFx({ t: 0, z: 2, update(dt) { this.t += dt; const k = Math.min(1, this.t / 0.12); rib.push(F.lerp(a[0], b[0], F.easeOut(k)), F.lerp(a[1], b[1], F.easeOut(k))); return this.t < 0.22; },
    draw(c) { const al = 1 - Math.max(0, (this.t - 0.12) / 0.1); c.globalCompositeOperation = 'lighter'; c.globalAlpha = al; rib.draw(c, [[F.deep(col), U(10), 0.35 * al], [col, U(4), 0.6 * al], ['#ffffff', U(1.4), 0.8 * al]]); } });
}

/** a spell of an element from a to b, its impact by element. Resolves at impact. */
async function spell(el, a, b, R, p, hero) {
  const [cx, cy] = b, big = p >= 0.4;
  if (el === 'light') {
    sfx('thunder');
    await new Promise(r => F.bolt(a[0], a[1] - U(6), cx, cy, { color: '#a8ccff', w: 3 + 2.5 * p, dur: 0.36, branches: 3 + Math.round(3 * p), hand: hero, hit: r }));
    if (big) F.bolt(cx + U(rand(-40, 40)), -U(20), cx, cy - U(4), { color: '#c8d8ff', w: 4 + 3 * p, delay: 0.08, dur: 0.32, branches: 4 });
    F.flash('#a8ccff', 0.1 + 0.12 * p); F.shake(2 + 5 * p, 0.2); F.sparks(cx, cy, 10, rampOf('light'));
  } else if (el === 'fire') {
    sfx('fire');
    await F.missile(a[0], a[1], cx, cy, { kind: 'fireball', dur: 0.34, arc: 30, s: 1 + 0.5 * p, trail: 10 });
    F.blast(cx, cy, 40 + 50 * p); sfx('explode', { vol: 0.8 }); F.shake(3 + 6 * p, 0.25); if (big) F.shockRing(cx, cy, 80, '#ffc890', { delay: 0.05 });
  } else if (el === 'cold') {
    sfx('cold');
    const n = 3 + Math.round(4 * p), hits = [];
    for (let i = 0; i < n; i++) hits.push(F.missile(a[0], a[1], cx + rand(-0.2, 0.2) * R, cy + rand(-0.15, 0.15) * R, { kind: 'shard', dur: 0.26, arc: rand(-30, 30), delay: i * 0.04, s: 1.1 }));
    await hits[0];
    F.frostBurst(cx, cy, 1 + p); F.shake(2 + 3 * p, 0.18);
  } else if (el === 'shadow' || el === 'arcane') {
    sfx(el === 'shadow' ? 'shadow' : 'arcane');
    await F.missile(a[0], a[1], cx, cy, { kind: 'orb', el, dur: 0.38, arc: 40, s: 1.2 + 0.5 * p, trail: 14 });
    F.blast(cx, cy, 34 + 40 * p, { ramp: RAMP.void, spark: RAMP.void, ember: RAMP.void, smokeRamp: ['#2a1438', '#1a0c24'] });
    if (el === 'shadow') F.tendrils(cx, cy + U(20), 1 + 0.6 * p, '#9030d0', 0.7);
    if (big) F.vortex(cx, cy, 50, RAMP.void, 0.6);
  } else if (el === 'holy') {
    sfx('holy');
    await F.missile(a[0], a[1], cx, cy, { kind: 'spear', color: '#ffe080', dur: 0.24 });
    F.crossFlare(cx, cy, 1.2 + p, '#ffd860');
  } else if (el === 'poison' || el === 'acid') {
    sfx('poison');
    await F.missile(a[0], a[1], cx, cy, { kind: 'glob', el, dur: 0.36, arc: 50, s: 1.2 });
    splash(cx, cy, el, 1 + p);
  } else if (el === 'blood') {
    sfx('shadow');
    await F.missile(a[0], a[1], cx, cy, { kind: 'orb', el: 'blood', dur: 0.32, arc: 30, s: 1.2 });
    F.blast(cx, cy, 30 + 30 * p, { ramp: RAMP.blood, spark: RAMP.blood, ember: RAMP.blood });
  } else {
    await F.missile(a[0], a[1], cx, cy, { kind: 'orb', el: 'hostile', dur: 0.32, arc: 30 });
    F.blast(cx, cy, 30 + 30 * p);
  }
}
const rampOf = el => F.rampOf(el);
/** a glob bursting: droplets, popping rings, a stain of mist */
function splash(x, y, el, s = 1) {
  const r = F.rampOf(el === 'acid' ? 'acid' : 'poison');
  for (let i = 0; i < 12 * s; i++) { const a = rand(Math.PI * 2), v = U(rand(80, 220)); F.spawn({ type: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - U(60), g: 600, drag: 1.5, life: rand(0.3, 0.55), size: rand(1.6, 2.6), ramp: r.slice(1), len: 8, add: false }); }
  for (let i = 0; i < 4; i++) F.spawn({ type: 'pop', x: x + U(rand(-14, 14)), y: y + U(rand(-8, 8)), life: rand(0.3, 0.6), size: rand(4, 10), size1: rand(12, 20), ramp: [r[2]], w: 1.5, sq: 0.7 });
  F.smoke(x, y, 5, [r[3], r[4] || r[3]], 10, 18, 0.45);
  F.addFx({ t: 0, z: 1, update(dt) { this.t += dt; return this.t < 0.5; }, draw(c) { c.globalCompositeOperation = 'lighter'; F.glow(c, x, y, U(34) * s, r[2], 0.5 * (1 - this.t / 0.5)); } });
}

/**
 * The foe strikes. o: { arch, el, grp, boss, from: [x, y, w, h] its art, to: [x, y] the hero's portrait, cards, rank, suits, hit }.
 */
export async function foeStrike(o) {
  if (!F.live()) return;
  const { from, to, rank } = o, p = pow(rank), big = rank >= 5, s = o.boss ? 1.3 : 1;
  const { how, el } = foeFx(o.arch, o.el, o.grp);
  weigh(o);
  const [hx, hy] = to, fa = [from[0], from[1] + from[3] * 0.05];
  const col = el && el !== 'hostile' ? F.elem(el).glow : '#ff5418';
  const pal = el && el !== 'hostile' ? F.palOf(el) : F.palOf('hostile'), R = U(64) * s * o.k;
  // a beast's or a brute's blow is not a missile: it winds up where it stands, then the cut falls across the whole hero panel
  const melee = how === 'blade' || how === 'smash' || how === 'claw' || how === 'jaws', [px, py] = melee && o.panel ? o.panel : to, M = U(80) * s * o.k;
  const ix = melee ? px : hx, iy = melee ? py : hy;
  await charge(o.cards, ['#ffffff', F.mix('#ffd0a0', col, 0.5), col]);
  if (melee) await windup(fa, col, s);
  if (how === 'blade' || how === 'smash') {
    sfx(how === 'smash' ? 'whoosh' : 'swing');
    if (how === 'smash') F.smear({ x: px + M * 0.1, y: py - M * 0.12, r: M * (0.62 + 0.1 * p), a0: -2.6, a1: 1.2, rot: 0.1, sq: 0.8, pal, th: 0.62, sweep: 0.11, k: 1.3 });
    else F.smear({ x: px - M * 0.05, y: py, r: M * (0.58 + 0.1 * p), a0: -2.4, a1: 0.5, rot: -0.3, sq: 0.55, pal, k: 1.1 });
    if (big) F.smear({ x: px, y: py, r: M * 0.56, a0: -0.6, a1: 2.6, rot: 0.3, sq: 0.55, pal, delay: 0.1 });
    await F.sleep(0.1);
    F.cut(px, py, how === 'smash' ? 1.2 : -0.5, 80 + 30 * p, pal, 3);
    if (how === 'smash') { F.shockRing(px, py + U(24), 70, '#ffb070', { sq: 0.35 }); F.smoke(px, py + U(24), 6, RAMP.dust, 10, 26, 0.5); F.shake(5 + 5 * p, 0.25); sfx('thud'); }
    else F.shake(2 + 3 * p, 0.15);
  } else if (how === 'claw') {
    sfx('swing', { rate: 1.3 });
    F.rakes(px, py, (1.4 + 0.4 * p) * s, pal, 0.95); if (big) after(0.09, () => F.rakes(px, py, 1.3 * s, pal, -0.95));
    await F.sleep(0.08); F.shake(2 + 3 * p, 0.15);
  } else if (how === 'jaws') {
    sfx('swing', { rate: 0.8 });
    await F.sleep(0.04); F.jaws(px, py, (1.6 + 0.5 * p) * s, pal); F.shake(3 + 3 * p, 0.18); sfx('squish', { vol: 0.6 });
  } else if (how === 'sting') {
    await F.missile(fa[0], fa[1], hx, hy, { kind: 'spear', color: '#ffb070', dur: 0.16 });
    F.cut(hx, hy, -1.2, 34, pal, 2.4); F.sparks(hx, hy, 8, pal.spark); if (el === 'poison') splash(hx, hy, 'poison', 0.6);
  } else if (how === 'arrow') {
    const n = big ? 3 : 1, hits = [];
    for (let i = 0; i < n; i++) hits.push(F.missile(fa[0], fa[1], hx + U(rand(-14, 14)), hy + U(rand(-10, 10)), { kind: 'arrow', color: '#ffc8a0', fletch: '#8a1a04', dur: 0.24, arc: 16, side: i % 2 ? 1 : -1, delay: i * 0.06 }));
    sfx('shoot'); await hits[0]; F.cut(hx, hy, -1.4, 24, pal, 1.6);
  } else if (how === 'beam') {
    sfx('arcane'); await F.beam(fa[0], fa[1] - from[3] * 0.05, hx, hy, { el: el || 'hostile', w: 6 + 4 * p, dur: 0.4 + 0.2 * p });
    F.shake(2 + 4 * p, 0.2);
  } else if (how === 'glob') {
    sfx('squish'); await F.missile(fa[0], fa[1], hx, hy, { kind: 'glob', el: el === 'hostile' ? 'poison' : el || 'poison', dur: 0.4, arc: 60, s: 1.2 + 0.4 * p }); splash(hx, hy, el || 'poison', 1 + p);
  } else if (how === 'spores') {
    sfx('poison'); await F.breath(fa[0], fa[1], hx, hy, { ramp: ['#e8ffb0', '#a8e060', '#60a020', '#2a5010', '#14280a'], dur: 0.55 }); F.motes(hx, hy, 10, RAMP.toxic, 24, -20, 1, 1.4);
  } else if (how === 'breath') {
    sfx('fire'); await F.breath(fa[0], fa[1] + from[3] * 0.1, hx, hy, { ramp: el === 'cold' ? RAMP.ice : el === 'poison' ? RAMP.toxic : el === 'shadow' ? RAMP.void : RAMP.fire, n: 26 + Math.round(16 * p) });
    if (!el || el === 'fire') F.burning(hx, hy + U(20), 22, 0.6); else if (el === 'cold') F.frostBurst(hx, hy, 0.8);
    F.shake(3 + 4 * p, 0.25);
  } else if (how === 'void') {
    await spell('shadow', fa, [hx, hy], R, p, false);
  } else await spell(el || 'hostile', fa, [hx, hy], R, p, false);
  impact(o, ix, iy, U(60) * o.k, col, true); unweigh(o);
}
/** the wind-up of a blow struck from where the foe stands: a glint on its weapon and a breath held */
function windup(a, col, s) {
  F.crossFlare(a[0] + U(16) * s, a[1] - U(14) * s, 0.8 * s, F.mix(col, '#ffffff', 0.55), 0.32);
  F.aura(a[0], a[1], 40 * s, col, 0.35);
  return F.sleep(0.13);
}

/** what the suits woke, on the body struck (and the life Graves draw back to the striker) */
function impact(o, x, y, R, col, foe) {
  const h = o.hit; if (!h) return;
  const lv = h.lv || [0, 0, 0, 0];
  if (lv[0]) { const pal = F.palOf('phys'); F.cut(x, y, 0.8, 40 + 10 * lv[0], pal, 2, 0.06); F.cut(x, y, -0.8, 40 + 10 * lv[0], pal, 2, 0.12); }
  if (lv[1]) { F.burning(x, y + R * 0.3, 18, 0.55 + 0.15 * lv[1]); F.embers(x, y, 6 * lv[1]); }
  if (lv[2]) after(0.05, () => F.frostBurst(x, y, 0.6 + 0.25 * lv[2]));
  if (lv[3] && o.from) F.siphon(x, y, o.from[0], o.from[1], { n: 6 + 3 * lv[3], ramp: ['#ffffff', '#ff9090', '#d01020', '#5a0010'] });   // the striker drinks
  if (h.mark) { F.glyphs(x, y, 46, '#ff4040', 0.7); F.flash('#ff3020', 0.12); }
  const d = o.dmg ?? 0.15;
  if (d >= 0.15) F.hitStop(0.035 + 0.15 * (d - 0.15));                    // a heavy blow holds the world a beat (to 0.08 s)
  if (d >= 0.3 || o.rank >= 7) { F.flash('#ffffff', 0.1 + 0.15 * Math.min(1, d / 0.5)); F.shockRing(x, y, 70 + 60 * Math.min(1, d), F.mix(col, '#ffffff', 0.4)); }
}
const after = (s, fn) => F.after(s, fn);
