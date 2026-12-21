// ACES OF THE HOLLOW — a run down the road: the hero, the map, the foes, spoils, shops. Pure (no DOM).
import { rng } from './cards.js';
import { CLASSES, ITEMS, ITEM, CHAPTERS, ROAD, TRAITS, STYLES, price, pickCreature, artOf } from './data.js';
export { price };

export const stage = run => run.chapter * ROAD.length + run.row + 1;
const EL = { fire: 1, cold: 2, shadow: 3, blood: 3, poison: 3, holy: 0, light: 0, arcane: 2 };

export function newRun(cls, name, seed = (Math.random() * 2 ** 31) | 0, asc = 0) {
  const c = CLASSES[cls];
  const run = { v: 2, cls, name: name || c.name, seed, n: 0, asc, lvl: 1, xp: 0, hp: c.hp, gold: 30, potions: 1, weapon: null, armour: null, charms: [], whet: 0, grit: 0, temper: 0,
    chapter: 0, row: -1, map: null, stats: { kills: 0, lines: 0, best: 0, dmg: 0, falls: 0, stars: 0 }, done: false, dead: false };
  run.hp = totals(run).max;
  genChapter(run);
  return run;
}
const R = run => rng((run.seed + 7919 * ++run.n) | 0);

/** The ascensions a journey may be begun at: how much harder its foes are (run.asc: life and Attack +20% a step), and how far a
 *  fall may bruise a foe there. */
export const ASCENSIONS = [
  { name: 'Standard', text: 'The road as it was walked first.' },
  { name: 'Grim', text: 'Foes have a fifth more life and Attack.' },
  { name: 'Hollow', text: 'Foes have two fifths more life and Attack, and a fall bruises them a quarter at most.' },
];
/** Aegis: a Paladin's armour thickens at these levels. */
export const AEGIS = [10];
/** Everything the hero's class, level and kit add up to. */
export function totals(run) {
  const c = CLASSES[run.cls], P = { hand: {}, rune: {} };
  const add = src => { for (const [k, v] of Object.entries(src || {})) { if (k === 'hand' || k === 'rune') for (const [a, b] of Object.entries(v)) P[k][a] = (P[k][a] || 0) + b; else P[k] = (P[k] || 0) + v; } };
  add(c.perks);
  for (const id of [run.weapon, run.armour, ...run.charms]) if (id && ITEM[id]) add(ITEM[id].perks);
  const lvl = run.lvl - 1;
  const aegis = P.aegis ? AEGIS.filter(l => run.lvl >= l).length : 0;
  return { max: c.hp + lvl * 6 + (P.hp || 0) + (run.grit || 0) * GRIT, atk: c.atk + Math.floor(lvl / 2) + (P.atk || 0) + run.whet, armor: (P.armor || 0) + aegis + (run.temper || 0), handSize: 4 + (P.handSize || 0), perks: P };
}
export function heroSide(run) {
  const t = totals(run);
  return { name: run.name, hp: t.max, max: t.max, atk: t.atk, armor: t.armor, handSize: t.handSize, res: t.perks.res || 0, perks: t.perks, skill: CLASSES[run.cls].skill, potions: run.potions, cunning: 1 };
}

function mkFoe(run, kind, r, row, avoid, last) {
  const ch = CHAPTERS[run.chapter], L = run.chapter * ROAD.length + row, hard = 1 + run.asc * 0.2;
  const pools = kind === 'boss' ? ch.boss : kind === 'elite' ? ch.elite : ch.mobs;
  const idx = pickCreature(pools.filter(p => typeof p !== 'string'), r, avoid), art = artOf(idx);
  const past = run.chapter ? 1 : 0;   // past the first land: the road steps up once the hero has a lord's spoils
  // life and Attack grow along the road, and faster the further it goes (the hero's kit multiplies; a foe's numbers must keep up)
  let hp = FOE.hp0 + FOE.hp1 * L + FOE.hp2 * L * L + FOE.hpStep * past, atk = FOE.atk0 + FOE.atk1 * L + FOE.atk2 * L * L + FOE.atkStep * past, cunning = Math.min(0.9, FOE.wit0 + run.chapter * FOE.wit1);
  const traits = [], perks = { rune: {} }; let armor = 0, handSize = 4;
  // its style: the land's lord has its own; others take one of the land's, never the same as the foe before, the simpler ones first
  const list = kind === 'boss' ? [ch.styles.boss] : kind === 'elite' ? ch.styles.elite : ch.styles.mobs.slice(0, row < 2 ? 2 : 9);
  const ok = list.filter(s => s !== last), style = r.pick(ok.length ? ok : list), st = STYLES[style];
  Object.assign(perks, st.perks || {});
  const pool = ['armoured', 'cunning', 'regen', 'furious', 'thorned', 'quick'];
  if (EL[art.el] != null) pool.push('att' + EL[art.el], 'att' + EL[art.el]);
  r.shuffle(pool);
  // a common foe's odds of a trait: none at the land's first two stops in the first land, more after the pedlar (no breathers there)
  const odds = run.chapter === 0 && row < 2 ? 0 : FOE.trait0 + run.chapter * FOE.trait1 + (row > ROAD.indexOf('shop') ? FOE.traitLate : 0);
  let n = kind === 'boss' ? 1 : kind === 'elite' ? (run.chapter ? 1 : 0) : (r() < odds ? 1 : 0);
  // the last two lands' common foes may come with a second trait after the pedlar; a lord of the later lands wears its own
  if (kind === 'fight' && n && run.chapter >= 3 && row > ROAD.indexOf('shop') && r() < FOE.trait2) n++;
  if (kind === 'boss' && st.traits && run.chapter >= 2) { pool.unshift(...st.traits); n = st.traits.length; }
  if (kind === 'boss') { hp *= FOE.boss[run.chapter]; atk *= 0.85; cunning = 1; }
  if (kind === 'elite') { hp *= FOE.elite[run.chapter]; atk *= 0.9 + 0.02 * run.chapter; cunning = Math.max(cunning, 0.7 + run.chapter * 0.05); }
  for (const t of pool) {
    if (n <= 0) break; if (traits.includes(t)) continue;
    traits.push(t); n--;
    if (t === 'armoured') armor = 1 + Math.floor(L / 14);
    else if (t === 'cunning') { handSize = 5; cunning = 1; }
    else if (t === 'regen') perks.regen = 1 + Math.floor(L / 10);
    else if (t === 'furious') perks.furious = 1;
    else if (t === 'thorned') perks.thorns = 1 + Math.floor(L / 12);
    else if (t === 'quick') perks.quick = 1;
    else if (t.startsWith('att')) perks.rune[+t[3]] = 1;
  }
  hp = Math.round(hp * hard); atk = Math.max(2, Math.round(atk * hard));
  return { idx, kind, name: art.name, hp, max: hp, atk, armor, handSize, cunning, traits, perks, L, style, ai: st.ai, skills: st.skills, every: st.every };
}
/** How foes grow down the road: life and Attack at the first stop, what each stop adds, what each stop adds squared (so the
 *  last lands climb faster than the hero's kit), and the step up past the first land; what a champion and a lord multiply life
 *  by, land by land; how cunning a common foe's wits are in the first land and what each land adds; the odds a common foe has
 *  a trait, what each land adds, what the stops after the pedlar add, and the odds of a second there in the last two lands. */
export const FOE = { hp0: 82, hp1: 6.15, hp2: 0.008, hpStep: 8, atk0: 4.3, atk1: 0.145, atk2: 0.00015, atkStep: 0.9, elite: [1.0, 1.05, 1.12, 1.1, 1.1], boss: [1.55, 1.3, 1.5, 1.65, 1.0],
  wit0: 0.7, wit1: 0.06, trait0: 0.15, trait1: 0.2, traitLate: 0.35, trait2: 0.35 };

export function genChapter(run) {
  const r = R(run), used = []; let last = null;
  run.map = ROAD.map((type, row) => {
    const node = { type };
    if (type === 'fight' || type === 'elite' || type === 'boss') { node.foe = mkFoe(run, type, r, row, used, last); used.push(node.foe.idx); last = node.foe.style; }
    return node;
  });
  run.row = -1;
}
export const nextNode = run => run.map[run.row + 1] || null;
export const chapterOf = run => CHAPTERS[run.chapter];

/** Spoils of a won fight. Every fight is begun whole, so the life left only counts for its stars (three for 60% or more, two for 30%;
 *  two at most where the hero has fallen). Stars pay gold, and three on a champion or a lord put its best treasure first. */
export function winFight(run, node, hp, potions) {
  const f = node.foe, r = R(run), t = totals(run);
  run.hp = t.max; run.potions = potions; run.stats.kills++;
  const best = hp >= t.max * 0.6 ? 3 : hp >= t.max * 0.3 ? 2 : 1, stars = Math.min(best, node.falls ? 2 : 3);   // a fall here caps it at two
  node.stars = stars; run.stats.stars += stars;
  const k = f.kind === 'boss' ? 3 : f.kind === 'elite' ? 2 : 1;
  const gold = Math.round((4.5 + 0.27 * f.L + r.int(4) + (stars - 1) * 3) * k * (1 + (t.perks.goldPct || 0)));
  run.gold += gold; run.xp += [0, 2, 4, 6][k];
  const ups = [];
  while (run.xp >= need(run)) { run.xp -= need(run); run.lvl++; ups.push(run.lvl); }
  run.hp = totals(run).max;
  // three stars on a champion or a lord: the finer spoils, the first of them of the best tier that stop can give
  const fine = k > 1 && stars === 3;
  const out = { gold, ups, stars, capped: best > stars, fine, picks: k > 1 ? offers(run, r, 3, k === 3 ? 1 : 0, null, fine) : null, potion: k > 1 && run.potions < MAX_POTIONS };
  if (out.potion) run.potions++;
  else if (k > 1) { out.gold += 15; run.gold += 15; out.fullBelt = true; }
  return out;
}
/** A lost fight is fought again: the draughts drunk are gone, and the foe keeps a bruise for each fall: 10% of its life (12% in
 *  the last two lands, where there is less replay), to a half at most (a quarter on the Hollow ascension). */
export const bruiseCap = run => run.asc >= 2 ? 0.25 : 0.5;
export function fallFight(run, node, potions) {
  const f = node.foe;
  run.potions = potions; run.stats.falls++;
  node.falls = (node.falls || 0) + 1; f.max0 ||= f.max;
  f.max = f.hp = Math.round(f.max0 * Math.max(1 - bruiseCap(run), 1 - (run.chapter >= 3 ? 0.12 : 0.1) * node.falls));
}
export const GRIT = 8;
export const need = run => 4 + run.lvl;
export const MAX_POTIONS = 3;
const owned = run => [run.weapon, run.armour, ...run.charms];
export function offers(run, r, n, up = 0, slots = null, fine = false) {
  const lo = Math.max(1, run.chapter), hi = Math.min(5, run.chapter + 1 + up), have = owned(run);
  const cur = s => (run[s] && ITEM[run[s]] ? ITEM[run[s]].tier : 0);
  let pool = ITEMS.filter(i => !have.includes(i.id) && i.tier <= hi && (i.slot === 'charm' ? true : i.tier >= lo && i.tier >= cur(i.slot)) && (!slots || slots.includes(i.slot)));
  r.shuffle(pool);
  if (fine) {          // the finer spoils: the first is of the highest tier allowed (or the one under it)
    const top = pool.find(i => i.tier === hi) || pool.find(i => i.tier === hi - 1);
    if (top) pool = [top, ...pool.filter(i => i !== top)];
  }
  return pool.slice(0, n).map(i => i.id);
}
/** The pedlar's wares. From the third land on, the first is a featured piece a tier above what the road gives yet. */
export function shopStock(run) {
  const r = R(run);
  const feat = run.chapter >= 2 ? offers(run, r, 1, 1, null, true).filter(id => ITEM[id].tier > run.chapter + 1 || ITEM[id].tier === 5) : [];
  const gear = offers(run, r, 2, 0, ['weapon', 'armour']).filter(id => !feat.includes(id)), ch = offers(run, r, 3, 0, ['charm']).filter(id => !feat.includes(id));
  return { items: [...feat, ...gear, ...ch], featured: feat[0] || null, potion: 25 + run.chapter * 5, forge: forgeCost(run) };
}
/** The pedlar's forge, once a visit: a blade honed (+1 Attack) or a body hardened (+GRIT Life), dearer land by land. */
export const forgeCost = run => 55 + run.chapter * 25;
export function forge(run, what) { if (what === 'atk') run.whet++; else run.grit = (run.grit || 0) + 1; run.hp = totals(run).max; }
/** The campfire's third choice: armour tempered (+1 Armour, once a journey), and after that a Red Draught brewed. */
export function temper(run) { run.temper = 1; run.hp = totals(run).max; }
/** What the pedlar asks to turn out his packs for fresh wares, the n-th time at this stop. */
export const rerollCost = n => 15 + 15 * n;
/** Take an item (bought or given). A full charm row needs `replace` (index). Returns false if it cannot be done. */
export function take(run, id, replace = -1) {
  const it = ITEM[id]; if (!it) return false;
    if (it.slot === 'charm') {
    if (run.charms.length < 3) run.charms.push(id); else if (replace >= 0 && replace < 3) run.charms[replace] = id; else return false;
  } else run[it.slot] = id;
  run.hp = totals(run).max;
  return true;
}
export function toughen(run) { run.grit = (run.grit || 0) + 1; run.hp = totals(run).max; }
export function hone(run) { run.whet++; }
/** The stop in hand is finished: move on. 'next' | 'chapter' | 'won'. */
export function advance(run) {
  run.row++; run.pending = null;
  if (run.row >= ROAD.length - 1) {
    if (run.chapter >= CHAPTERS.length - 1) { run.done = true; return 'won'; }
    run.chapter++; genChapter(run); return 'chapter';
  }
  return 'next';
}
export { CLASSES, ITEM, CHAPTERS, TRAITS, STYLES, ROAD, artOf };
