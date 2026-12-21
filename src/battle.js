// ACES OF THE HOLLOW — a fight on the Slab. Pure rules, no DOM: the UI and the node checks both drive this.
//
// The Slab is 5 x 5. Each round nine cards are dealt face up on its middle 3 x 3; the fighters, drawing from one deck, lay
// cards only on the sixteen stones of the rim. A turn is one strike, and always two cards: laid across the Slab from each
// other, on the two ends of a row, a column or a long diagonal through the middle, they bring that line to five, and it is
// read as a poker hand and struck against the other fighter. Cards stay where they lie, so every card laid also stands in
// the lines that cross it: a line along the rim that either card finishes strikes too, with the rest, once both are down.
// When no two stones across from each other are left free (or both fighters pass in a row) the Slab is swept and dealt anew.
// Hands are hidden both ways: the screen shows the foe's face down, and each side's wits guess the other's from the cards
// they have not seen (`known`). Suits carry runes when three or more share a struck line (two, for a Wizard): Blades rend,
// Embers burn, Tides chill, Graves leech; only a Tides flush freezes a whole turn. No turn of a foe's takes more than BURST of
// the hero's life. Foes have a plan (how they weigh their moves) and skills that come round every few turns.
import { evalLine, freshDeck, conjure, HANDS } from './cards.js';

export const LINES = (() => {
  const L = [];
  for (let r = 0; r < 5; r++) L.push([0, 1, 2, 3, 4].map(c => r * 5 + c));
  for (let c = 0; c < 5; c++) L.push([0, 1, 2, 3, 4].map(r => r * 5 + c));
  L.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
  return L;
})();
const LINES_OF = Array.from({ length: 25 }, (_, i) => LINES.map((l, k) => l.includes(i) ? k : -1).filter(k => k >= 0));
export const isDiag = k => k >= 10;
export const isRimLine = k => k === 0 || k === 4 || k === 5 || k === 9;
export const isRim = i => i < 5 || i > 19 || i % 5 === 0 || i % 5 === 4;
/** The stone across the Slab from each rim stone: the far end of the one row, column or long diagonal through the middle that it ends. The sixteen pair off in eight. */
export const ACROSS = (() => { const a = Array(25).fill(-1); LINES.forEach((l, k) => { if (!isRimLine(k)) { a[l[0]] = l[4]; a[l[4]] = l[0]; } }); return a; })();
export const RIM = [...Array(25).keys()].filter(isRim), CENTRE = [...Array(25).keys()].filter(i => !isRim(i));
export const isCard = c => !!c && !c.seal;
export const RES_MAX = 10;
/** No one turn of a foe's takes more than this share of the hero's life (a ruinous hand is deadly to the wounded, never a sure kill from whole). */
export const BURST = 0.6;

export const SKILLS = {
  heal: { name: 'Lay on Hands', cost: 7, mend: 0.2, text: 'Mend a fifth of your life, and shake off burning and chill.' },
  palm: { name: 'Palm', cost: 4, target: true, text: 'Lift any card off the Slab into your hand. In the middle the deck deals another; a rim stone is left empty until the Slab is dealt anew.' },
  immolate: { name: 'Immolate', cost: 4, target: true, text: 'Burn a card off the Slab (the deck refills the middle). The foe takes your Attack and catches fire.' },
  bloodlust: { name: 'Bloodlust', cost: 6, text: 'Lay a second pair this turn, and strike again.' },
  exhume: { name: 'Exhume', cost: 4, text: 'Draw a Hollow card: it stands for any card.' },
  mark: { name: 'Mark Prey', cost: 3, text: 'Your next struck line hits twice as hard.' },
};
/** What a foe can do when its skill comes round (every `every` of its turns; a foe with several takes them in order). */
export const FOE_SKILLS = {
  howl: { name: 'Howl', text: 'Its next struck line hits twice as hard.' },
  bulwark: { name: 'Bulwark', text: 'Raises a guard that soaks the next blows.' },
  venom: { name: 'Venom', text: 'Sets you burning for three turns.' },
  frost: { name: 'Rime', text: 'Chills you: your next blow lands lighter.' },
  stack: { name: 'Stacked Deck', text: 'Draws a Hollow card, which stands for any card.' },
  filch: { name: 'Filch', text: 'Steals a card from your hand (you draw a replacement if left short).' },
  seal: { name: 'Seal', text: 'Seals the rim stones it reckons you want, for two of your turns.' },
  mend: { name: 'Knit', text: 'Mends a part of its life.' },
  drain: { name: 'Drain', text: 'Takes its Attack in life from you and mends as much.' },
  jumble: { name: 'Upheaval', text: 'Tears three cards out of the middle of the Slab; the deck deals others.' },
  onslaught: { name: 'Onslaught', text: 'Lays two pairs this turn, and strikes twice (the second a quarter lighter).' },
};

function mkSide(d, isHero) {
  return {
    isHero, name: d.name, hp: Math.min(d.hp, d.max), max: d.max, atk: d.atk, armor: d.armor || 0, handSize: d.handSize || 4,
    hand: [], shown: [], res: d.res || 0, st: { burn: null, chill: 0, frozen: 0, mark: 0, guard: 0 }, perks: d.perks || {}, skill: d.skill || null,
    potions: d.potions || 0, cunning: d.cunning == null ? 1 : d.cunning, turns: 0,
    ai: d.ai || {}, skills: d.skills || [], every: d.every || 4,
  };
}

export function newBattle(hero, foe, R) {
  const B = { R, board: Array(25).fill(null), deck: freshDeck(R), burned: [], sides: [mkSide(hero, true), mkSide(foe, false)], turn: 0, left: 0, strikes: 0, laid: 0, pend: null, struck: false, passes: 0, over: -1, round: 0, deal: 0, dealt: 0, blow: 0 };
  const ev = [];
  deal(B, ev);
  for (const S of B.sides) { for (let i = 0; i < (S.perks.startWild || 0); i++) S.hand.push(conjure()); fill(B, S); if (S.perks.firstBlood) S.st.mark = 1; }
  if (B.sides[1].perks.quick) B.turn = 1;
  begin(B, ev);
  return { B, ev };
}

/** A card taken into a hand in the other side's sight (by a skill, or off the Slab): it knows that one. */
function show(S, c) { S.hand.push(c); (S.shown ||= []).push(c.id); }
/** A card leaves a hand: what was known of it goes too (it may come back from the deck, unseen). */
function unshow(S, c) { if (S.shown) S.shown = S.shown.filter(id => id !== c.id); }
function draw(B) {
  if (!B.deck.length) { B.deck = B.R.shuffle(B.burned.filter(c => !c.fleeting)); B.burned = []; }   // the two jokers go round again; a conjured Hollow card is gone
  return B.deck.pop() || null;
}
function fill(B, S) { while (S.hand.length < S.handSize) { const c = draw(B); if (!c) break; S.hand.push(c); } }
/** Sweep the Slab and deal nine cards on its middle: a new round. */
function deal(B, ev) {
  for (let i = 0; i < 25; i++) { const c = B.board[i]; if (isCard(c)) B.burned.push(c); B.board[i] = null; }
  const cells = [];
  for (const i of CENTRE) { const c = draw(B); if (!c) break; B.board[i] = c; cells.push([i, c]); }
  B.deal++; B.passes = 0; B.pend = null;
  ev.push({ t: 'deal', n: B.deal, cells });
}

function hurt(B, w, n, ev, why) {
  const S = B.sides[w]; n = Math.max(0, Math.round(n));
  if (S.st.guard > 0 && why !== 'burn') { const g = Math.min(S.st.guard, n); S.st.guard -= g; n -= g; ev.push({ t: 'guard', w, n: g, left: S.st.guard }); if (n <= 0) return; }
  S.hp = Math.max(0, S.hp - n);
  ev.push({ t: 'hurt', w, n, why });
  if (S.hp <= 0 && B.over < 0) { B.over = 1 - w; ev.push({ t: 'over', win: 1 - w }); }
}
function mend(B, w, n, ev, why) {
  const S = B.sides[w]; n = Math.min(S.max - S.hp, Math.max(0, Math.round(n)));
  if (n > 0) { S.hp += n; ev.push(why ? { t: 'heal', w, n, why } : { t: 'heal', w, n }); }
}

/** What a struck line would do: worked out without touching anything (the foe's wits use it too). `room`: how much more a
 *  foe may take from the hero this turn (BURST); null for the hero's blows. */
export function lineHit(B, w, e, k, combo, markLeft, chillLeft, room = null) {
  const A = B.sides[w], D = B.sides[1 - w], P = A.perks;
  let mult = e.mult; if (mult <= 0) return null;
  mult += (P.hand && P.hand[e.id]) || 0;
  let f = 1;
  if (combo > 1) f += 0.5;
  if (isDiag(k)) f += P.diag || 0;
  if (isRimLine(k)) f += P.rim || 0;
  if (P.rage) f += Math.min(0.6, Math.floor((1 - A.hp / A.max) * 10) * 0.1);
  if (P.furious && A.hp * 2 < A.max) f += 0.35;
  if (B.blow > 0 && !A.isHero && B.turn === w) f -= 0.25;               // an Onslaught's second blow lands a quarter lighter
  const mark = markLeft == null ? A.st.mark : markLeft; if (mark) f += 1;
  const chill = chillLeft == null ? A.st.chill : chillLeft;
  // a rune wakes at three of its suit (two for a Wizard's Runecraft); a charm or a blade makes a woken rune bite harder, never wake sooner
  const lv = [0, 0, 0, 0], minSuit = P.runeAt || 3;
  for (let s = 0; s < 4; s++) {
    if (e.suits[s] < minSuit) continue;
    lv[s] = Math.max(1, Math.min(3, e.suits[s] - 2 + ((P.rune && P.rune[s]) || 0) + (P.runeAll || 0)));
    if (D.perks.ward === s) lv[s] = 0;
  }
  f += 0.25 * lv[0];
  if (chill) f *= 1 - 0.25 * Math.min(2, chill);
  let dmg = Math.max(1, Math.round(A.atk * mult * f) - D.armor);
  const out = { dmg, mult, lv, mark: !!mark, chilled: !!chill, hand: e };
  if (room != null && dmg > room) { dmg = out.dmg = Math.max(1, Math.round(room)); out.capped = true; }
  if (lv[1]) out.burn = { d: Math.max(1, Math.ceil(A.atk * 0.4 * lv[1])), t: 3 };
  if (lv[2]) {                                                         // only a true Tides flush freezes; a thawed fighter plays its next two turns
    out.chill = Math.min(2, lv[2]);
    if (lv[2] >= 3 && e.suits[2] >= 5 && !(D.st.thawed && D.turns - D.st.thawed <= 1)) out.freeze = true;
  }
  if (lv[3]) out.heal = Math.round(dmg * 0.25 * lv[3]);
  if (P.steal) out.heal = (out.heal || 0) + Math.round(dmg * P.steal);
  return out;
}

function begin(B, ev) {
  if (B.over >= 0) return;
  const w = B.turn, S = B.sides[w];
  S.turns++; if (w === 0) B.round++;
  ev.push({ t: 'turn', w });
  if (S.st.burn) { hurt(B, w, S.st.burn.d, ev, 'burn'); if (--S.st.burn.t <= 0) S.st.burn = null; if (B.over >= 0) return; }
  if (S.perks.regen) mend(B, w, S.perks.regen, ev);
  B.pend = null; B.laid = 0; B.redrawn = false; B.struck = false; B.strikes = 1; B.dealt = 0; B.blow = 0;
  if (S.st.frozen > 0) { S.st.frozen--; S.st.thawed = S.turns; ev.push({ t: 'frozen', w }); B.left = 0; B.strikes = 0; B.struck = true; endTurn(B, ev); return; }
  B.left = 2;
  if (S.skills.length && S.turns % S.every === 0) { foeSkill(B, w, S.skills[(S.turns / S.every - 1) % S.skills.length], ev); if (B.over >= 0) return; }
}
/** Turns until the foe's next skill, and which: { id, in } or null. */
export function nextFoeSkill(B) {
  const S = B.sides[1]; if (!S.skills.length) return null;
  const n = Math.ceil((S.turns + 1) / S.every) * S.every;   // `in` 1: on its next turn
  return { id: S.skills[(n / S.every - 1) % S.skills.length], in: n - S.turns, every: S.every };
}
function foeSkill(B, w, id, ev) {
  const S = B.sides[w], D = B.sides[1 - w];
  const e = { t: 'fskill', w, id }; ev.push(e);
  if (id === 'howl') S.st.mark = 1;
  else if (id === 'bulwark') { S.st.guard = Math.max(S.st.guard, Math.round(S.atk * 2.5)); e.n = S.st.guard; }
  else if (id === 'venom') { const d = Math.max(1, Math.ceil(S.atk * 0.4)); D.st.burn = { d: Math.max(d, D.st.burn ? D.st.burn.d : 0), t: 3 }; ev.push({ t: 'status', w: 1 - w, s: 'burn' }); }
  else if (id === 'frost') { D.st.chill = Math.max(D.st.chill, S.perks.deepFrost ? 2 : 1); ev.push({ t: 'status', w: 1 - w, s: 'chill' }); }
  else if (id === 'stack') show(S, conjure());
  else if (id === 'filch') {
    // hands are hidden: it takes the best of the cards it saw the other take, else one at random; and never leaves it short of a pair
    if (D.hand.length && S.hand.length < S.handSize + 2) {
      const seen = D.hand.filter(c => (D.shown || []).includes(c.id));
      const c = seen.length ? seen.reduce((a, x) => (x.w ? 99 : x.r) > (a.w ? 99 : a.r) ? x : a) : B.R.pick(D.hand);
      D.hand.splice(D.hand.indexOf(c), 1); unshow(D, c); show(S, c); e.card = c;
      while (D.hand.length < 2) { const d = draw(B); if (!d) break; D.hand.push(d); e.drew = (e.drew || 0) + 1; }
    }
  } else if (id === 'seal') {
    // one stone of each pair the other fighter would strike hardest with, as things stand; one pair is always left open
    const key = i => Math.min(i, ACROSS[i]), open = B.R.shuffle(RIM.filter(i => i === key(i) && B.board[i] == null && B.board[ACROSS[i]] == null));
    const want = holding(B, 1 - w, known(B, w), () => moves(B, 1 - w)).sort((a, b) => b.v - a.v).map(m => key(m.put[0].cell));
    const pairs = [...new Set([...want, ...open])].slice(0, Math.max(0, Math.min(S.perks.seals || 1, open.length - 1)));
    const take = pairs.map(i => B.R() < 0.5 ? i : ACROSS[i]);
    for (const c of take) B.board[c] = { seal: 3 };
    e.cells = take;
  } else if (id === 'mend') mend(B, w, S.max * 0.1, ev);
  else if (id === 'drain') { const h = D.hp; hurt(B, 1 - w, S.atk, ev, 'skill'); mend(B, w, h - D.hp, ev); }
  else if (id === 'jumble') {
    const cells = B.R.shuffle(CENTRE.filter(i => isCard(B.board[i]))).slice(0, 3), out = [];
    for (const i of cells) { B.burned.push(B.board[i]); const c = draw(B); B.board[i] = c; out.push([i, c]); }
    e.cells = out;
  } else if (id === 'onslaught') B.strikes = 2;
}

const full = (B, k) => LINES[k].every(i => isCard(B.board[i]));
/** The lines that cards on `cells` have finished, in the order they strike: the line across first, then those along the rim (the
 *  first scoring line takes a mark or a chill, so place() and peek() must agree on it). */
const finished = (B, cells) => [...new Set(cells.flatMap(c => LINES_OF[c]))].filter(k => full(B, k)).sort((a, b) => isRimLine(a) - isRimLine(b) || a - b);
/** Is a pair still to be laid somewhere: two free stones across from each other? */
const pairOpen = B => RIM.some(i => B.board[i] == null && B.board[ACROSS[i]] == null);
/** May a card be laid on `cell` now? A turn lays two cards, never one: the first on a free rim stone whose stone across the Slab is free too, the second across from it. */
export function canPlace(B, cell) {
  if (B.over >= 0 || B.left <= 0 || B.strikes <= 0 || !isRim(cell) || B.board[cell] != null) return false;
  if (B.pend != null) return cell === ACROSS[B.pend];
  return B.board[ACROSS[cell]] == null && B.sides[B.turn].hand.length >= 2;
}
/** Is there any stone the side to move could lay on? */
export const hasMove = B => B.sides[B.turn].hand.length > 0 && RIM.some(i => canPlace(B, i));

/** Lay a card from the hand of whoever's turn it is. Returns the events for the UI to play. */
export function place(B, cardId, cell) {
  const ev = [], w = B.turn, S = B.sides[w];
  const hi = S.hand.findIndex(c => c.id === cardId);
  if (hi < 0 || !canPlace(B, cell)) return ev;
  const c = S.hand.splice(hi, 1)[0]; unshow(S, c);
  B.board[cell] = c; B.left--; B.laid++;
  S.res = Math.min(RES_MAX, S.res + 1);
  ev.push({ t: 'place', w, cell, card: c, hi });
  if (B.pend == null) { B.pend = cell; return ev; }                   // the first of the two: it waits for the one across
  // both are down: strike with the line across, and with every line along the rim that either card finished
  const done = finished(B, [B.pend, cell]);
  B.pend = null; B.struck = true; B.strikes--;
  B.left = B.strikes > 0 ? 2 : 0;
  strike(B, w, done, ev);
  return ev;
}

/** Read the lines `ks` (as they lie now) and what each would strike: they strike at once, so every blow is reckoned before any
 *  lands, and only the first scoring line takes a mark or a chill. Both strike() and peek() read the Slab through this. */
function readLines(B, w, ks) {
  const reads = ks.map(k => ({ k, e: evalLine(LINES[k].map(i => B.board[i])) }));
  const n = reads.filter(x => x.e.mult > 0).length, A = B.sides[w];
  let mark = A.st.mark, chill = A.st.chill, room = A.isHero ? null : B.sides[1 - w].max * BURST - (B.turn === w ? B.dealt : 0);
  for (const x of reads) {
    x.hit = lineHit(B, w, x.e, x.k, n, mark, chill, room);
    if (x.hit) { if (x.hit.mark) mark = 0; if (x.hit.chilled) chill = 0; if (room != null) room -= x.hit.dmg; }
  }
  return { reads, combo: n > 1 };
}
function strike(B, w, done, ev) {
  const A = B.sides[w], D = B.sides[1 - w];
  const { reads, combo } = readLines(B, w, done);
  for (const { k, e, hit: h } of reads) {
    ev.push({ t: 'line', w, k, cells: LINES[k], hand: e, hit: h, combo });
    if (!h) continue;
    if (h.mark) A.st.mark = 0;
    if (h.chilled) A.st.chill = 0;
    A.res = Math.min(RES_MAX, A.res + 1 + (A.perks.resLine || 0));
    if (B.turn === w) B.dealt += h.dmg;
    hurt(B, 1 - w, h.dmg, ev, 'line');
    if (h.heal) mend(B, w, h.heal, ev);
    if (h.burn) { const b = D.st.burn; D.st.burn = { d: Math.max(h.burn.d, b ? b.d : 0), t: 3 }; ev.push({ t: 'status', w: 1 - w, s: 'burn' }); }
    if (h.freeze) { D.st.frozen = 1; ev.push({ t: 'status', w: 1 - w, s: 'frozen' }); }
    else if (h.chill) { D.st.chill = Math.max(D.st.chill, h.chill); ev.push({ t: 'status', w: 1 - w, s: 'chill' }); }
    if (D.perks.thorns && B.over < 0) hurt(B, w, D.perks.thorns, ev, 'thorns');
  }
  // Soul Tithe: a mend for every line that scored, by either side (none for a line read as nothing). It comes once the blows have
  // landed together, so what a strike was foretold to take is what it takes.
  const scored = reads.filter(x => x.hit).length;
  if (scored) for (let s = 0; s < 2; s++) if (B.sides[s].perks.tithe && B.over < 0) mend(B, s, B.sides[s].perks.tithe * scored, ev, 'tithe');
  B.blow++;
}

/** Take back the card just laid, while it waits for the one across. */
export function takeBack(B) {
  if (B.pend == null || B.over >= 0) return false;
  const S = B.sides[B.turn], c = B.board[B.pend];
  B.board[B.pend] = null; show(S, c); B.left++; B.laid--; S.res = Math.max(0, S.res - 1); B.pend = null;   // it lay face up: it is known
  return true;
}

/** End the turn. A card still waiting for its second goes back to the hand; a turn with no strike is a pass. */
export function endTurn(B, ev = []) {
  if (B.over >= 0) return ev;
  const S = B.sides[B.turn];
  if (B.pend != null) { const cell = B.pend; takeBack(B); ev.push({ t: 'back', cell }); }
  if (B.struck) B.passes = 0; else { B.passes++; ev.push({ t: 'pass', w: B.turn }); }
  fill(B, S);
  if (B.turn === 1) for (let i = 0; i < 25; i++) { const c = B.board[i]; if (c && c.seal && --c.seal <= 0) { B.board[i] = null; ev.push({ t: 'unseal', cell: i }); } }   // seals wear off as the foe's turns pass
  if (B.passes >= 2 || !pairOpen(B)) deal(B, ev);
  B.turn = 1 - B.turn;
  begin(B, ev);
  return ev;
}

/** Throw the whole hand away for a new one. Only before laying anything; it ends the turn (a quick hand, `sleight`, deals anew and plays on, once a turn). */
export const canRedraw = B => B.over < 0 && B.laid === 0 && !B.redrawn;
export function redraw(B) {
  const ev = []; if (!canRedraw(B)) return ev;
  const S = B.sides[B.turn];
  B.burned.push(...S.hand.filter(c => !c.w)); const keep = S.hand.filter(c => c.w); S.hand = keep;   // a Hollow card is never thrown away
  if (S.shown) S.shown = S.shown.filter(id => keep.some(c => c.id === id));
  ev.push({ t: 'redraw', w: B.turn });
  if (S.perks.sleight) { fill(B, S); B.redrawn = true; return ev; }
  return endTurn(B, ev);
}

/** How many pairs of stones across from each other are both free. */
export const openPairs = B => RIM.filter(i => i < ACROSS[i] && B.board[i] == null && B.board[ACROSS[i]] == null).length;
/** May the hero spend Resolve on its skill now? Never on a cast that would come to nothing: Bloodlust needs a second pair of
 *  stones and the first strike still to make, Lay on Hands a wound, Mark Prey a mark not already waiting. */
export function canSkill(B) {
  const S = B.sides[0], k = SKILLS[S.skill];
  if (!k || B.over >= 0 || B.turn !== 0 || S.res < k.cost || B.pend != null) return false;
  if (S.skill === 'bloodlust') return B.strikes === 1 && !B.struck && openPairs(B) >= 2;
  if (S.skill === 'heal') return S.hp < S.max || !!S.st.burn || S.st.chill > 0;
  if (S.skill === 'mark') return !S.st.mark;
  return true;
}
export function useSkill(B, cell) {
  const ev = [], S = B.sides[0], k = SKILLS[S.skill];
  if (!canSkill(B)) return ev;
  if (k.target && !isCard(B.board[cell])) return ev;
  S.res -= k.cost;
  ev.push({ t: 'skill', id: S.skill, cell });
  const lift = () => { const c = B.board[cell]; B.board[cell] = isRim(cell) ? null : draw(B); ev.push({ t: 'swap', cells: [[cell, B.board[cell]]] }); return c; };
  if (S.skill === 'heal') {
    mend(B, 0, S.max * k.mend, ev);
    if (S.st.burn || S.st.chill) { S.st.burn = null; S.st.chill = 0; ev.push({ t: 'status', w: 0, s: 'cleansed' }); }
  }
  else if (S.skill === 'palm') show(S, lift());
  else if (S.skill === 'immolate') {
    const c = lift(); if (!c.fleeting) B.burned.push(c);
    hurt(B, 1, S.atk, ev, 'skill');
    const D = B.sides[1], d = Math.max(1, Math.ceil(S.atk * 0.4)); D.st.burn = { d: Math.max(d, D.st.burn ? D.st.burn.d : 0), t: 3 }; ev.push({ t: 'status', w: 1, s: 'burn' });
  } else if (S.skill === 'bloodlust') {            // two pairs to lay: the hand is made up to four if it is short
    B.strikes++; B.left = 2;
    while (S.hand.length < 4) { const c = draw(B); if (!c) break; S.hand.push(c); }
  }
  else if (S.skill === 'exhume') show(S, conjure());
  else if (S.skill === 'mark') S.st.mark = 1;
  return ev;
}
export function usePotion(B) {
  const ev = [], S = B.sides[0];
  if (B.over >= 0 || B.turn !== 0 || S.potions <= 0 || S.hp >= S.max) return ev;
  S.potions--; ev.push({ t: 'potion' }); mend(B, 0, S.max * 0.35, ev);
  return ev;
}

// ------------------------------------------------------------------------------------------------ wits
/** What laying these cards ([{ card, cell }]) would strike, as things stand: [{ k, e, hit }] (nothing is changed). */
export function peek(B, put, w = B.turn) {
  const was = put.map(p => B.board[p.cell]); put.forEach(p => { B.board[p.cell] = p.card; });
  const { reads } = readLines(B, w, finished(B, put.map(p => p.cell)));
  put.forEach((p, i) => { B.board[p.cell] = was[i]; });
  return reads;
}

/** Every strike side `w` could make with the hand it holds, as if it were to move: [{ put: [{ card, cell }], reads, dmg, v }] (a pair, laid across the Slab). */
export function moves(B, w, pend = null) {
  const S = B.sides[w], D = B.sides[1 - w], out = [], rw = S.ai.rune || 0;
  const worth = h => h ? h.dmg + (h.heal || 0) * 0.6 + ((h.burn ? h.burn.d * 2 : 0) + (h.chill ? D.atk * 0.8 * h.chill : 0)) * (1 + rw) : 0;
  const add = put => {
    const reads = peek(B, put, w); let dmg = 0, v = 0, top = 0;
    for (const x of reads) { if (x.hit) dmg += x.hit.dmg; v += worth(x.hit); if (x.e.rank > top) top = x.e.rank; }
    const g = Math.min(dmg, D.st.guard || 0);
    out.push({ put, reads, dmg: dmg - g, v: v - g, top, wild: put.some(p => p.card.w) });
  };
  const uniq = []; const seen = new Set();
  for (const c of S.hand) { const key = c.w ? 'w' : c.r * 4 + c.s; if (!seen.has(key)) { seen.add(key); uniq.push(c); } }
  if (pend != null) {                                                  // the first card lies waiting: only the stone across is left (it is put again, as it lies, so its lines are read)
    const to = ACROSS[pend];
    if (B.board[to] == null) for (const b of uniq) add([{ card: B.board[pend], cell: pend }, { card: b, cell: to }]);
  } else if (S.hand.length >= 2) {
    for (let k = 0; k < LINES.length; k++) {
      if (isRimLine(k)) continue;
      const a0 = LINES[k][0], b0 = LINES[k][4];
      if (B.board[a0] == null && B.board[b0] == null) for (const a of uniq) for (const b of S.hand) { if (b !== a) add([{ card: a, cell: a0 }, { card: b, cell: b0 }]); }
    }
  }
  return out;
}
/** What `fn` makes of the Slab while side `s` holds `hand` for a moment. */
function holding(B, s, hand, fn) { const S = B.sides[s], was = S.hand; S.hand = hand; try { return fn(); } finally { S.hand = was; } }
/** The best blow the other side could answer with on the Slab as it stands, if it held `hand`. */
const reply = (B, w, hand) => holding(B, 1 - w, hand, () => moves(B, 1 - w).reduce((m, x) => Math.max(m, x.v), 0));
/** The other side's hand as `w` can know it: hands are hidden both ways. What it was seen to take (`shown`: a card off the Slab,
 *  a Hollow card a skill drew, a stolen card) it knows; the rest is a guess, as many cards drawn from those `w` has not seen
 *  (the deck's and the other's own: the Slab, the swept cards and its own hand it has seen). The guess turns on which cards
 *  are unseen, never on which of them the other holds. */
function known(B, w) {
  const D = B.sides[1 - w], seen = new Set(D.shown || []);
  const open = D.hand.filter(c => seen.has(c.id)), pool = [...B.deck, ...D.hand.filter(c => !seen.has(c.id))].sort((a, b) => a.id - b.id);
  return [...open, ...B.R.shuffle(pool)].slice(0, D.hand.length);
}

/** What it costs side `w` to lay `n` of the `held` Hollow cards in its hand: what they would be worth kept for a better line.
 *  A joker held turns some later line up a hand or two (about `ai.wild` x Attack: 4 unless the plan says otherwise); a second
 *  one held is worth less than the first; and the nearer the fight is to its end, the less there is to keep them for. */
export function spendWild(B, w, held, n) {
  const S = B.sides[w], D = B.sides[1 - w], J = S.atk * (S.ai.wild == null ? 4 : S.ai.wild) * Math.min(1, D.hp / (S.atk * 14));
  let c = 0; for (let k = held; k > held - n && k > 0; k--) c += J * [0, 1, 0.6, 0.35, 0.2][Math.min(4, k)];
  return c;
}

/** The strike to make now for the side to move: [{ cardId, cell }] (empty: pass). `cunning` 0..1; the side's `ai` is its plan:
 *  deny (how much it minds what it leaves you), rune (how it prizes its suits' runes), hold (scorn for small hands). */
export function think(B, cunning = B.sides[B.turn].cunning) {
  const w = B.turn, S = B.sides[w], D = B.sides[1 - w], R = B.R, ai = S.ai;
  if (B.left <= 0 || B.strikes <= 0 || !S.hand.length) return [];
  const all = moves(B, w, B.pend);
  if (!all.length) return [];
  const out = m => m.put.filter(p => p.cell !== B.pend).map(p => ({ cardId: p.card.id, cell: p.cell }));
  if (R() > 0.35 + cunning * 0.65) return out(R.pick(all));
  const held = S.hand.filter(c => c.w).length;
  for (const m of all) {
    m.s = m.v;
    if (ai.hold && m.top < 3) m.s *= 1 - 0.5 * ai.hold;                // a gambler scorns a pair
    const nw = m.put.filter(p => p.card.w && p.cell !== B.pend).length;
    if (nw) m.s -= spendWild(B, w, held, nw);                          // a joker spent must buy more than it is worth held
    if (m.dmg >= D.hp) m.s += 1e4;
    m.s += R() * 0.2;
  }
  all.sort((a, b) => b.s - a.s);
  const deny = (ai.deny == null ? 0.5 : ai.deny) * cunning;
  let best = null, bs = -1e9;
  if (deny > 0 && all[0].s < 1e4) {
    const hold = S.hand, theirs = known(B, w);
    for (const m of all.slice(0, cunning >= 0.8 ? 6 : 3)) {
      const was = m.put.map(p => B.board[p.cell]); m.put.forEach(p => { B.board[p.cell] = p.card; });
      S.hand = hold.filter(c => !m.put.some(p => p.card === c));
      const r = reply(B, w, theirs);
      m.put.forEach((p, i) => { B.board[p.cell] = was[i]; }); S.hand = hold;
      const s = m.s - deny * r - (r >= S.hp ? 500 : 0);
      if (s > bs) { bs = s; best = m; }
    }
    if (B.pend == null && bs < 0 && !B.struck) {                        // nothing worth the opening it leaves: pass, if passing leaves less
      const r = reply(B, w, theirs);
      if (-deny * r - (r >= S.hp ? 500 : 0) > bs) return [];
    }
  } else best = all[0];
  if (ai.hold && best.s < 1e4 && best.top < 2 && B.pend == null && !B.struck && R() < ai.hold * 0.5) return [];
  return out(best);
}

/** Play one whole turn for the side to move with `think` (the foe; and the hero in the headless checks). */
export function autoTurn(B, opts = {}) {
  const ev = [], w = B.turn, S = B.sides[w];
  if (S.isHero && opts.skills !== false) {
    const k = SKILLS[S.skill];
    if (S.potions > 0 && S.hp < S.max * 0.4) ev.push(...usePotion(B));
    if (k && !k.target && S.skill !== 'bloodlust' && canSkill(B) && (S.skill !== 'heal' || S.hp < S.max * 0.6)) ev.push(...useSkill(B));
    if (k && S.skill === 'palm' && canSkill(B)) {             // lift the card that most betters the best strike in hand (a middle stone's new card is not known: count its lines shut)
      const top = () => moves(B, w).reduce((m, x) => Math.max(m, x.v), 0), base = top();
      let bc = -1, bv = base * 1.25 + 2;
      for (let i = 0; i < 25; i++) {
        const c = B.board[i]; if (!isCard(c)) continue;
        B.board[i] = isRim(i) ? null : { seal: 1 }; S.hand.push(c);
        const v = top(); if (v > bv) { bv = v; bc = i; }
        S.hand.pop(); B.board[i] = c;
      }
      if (bc >= 0) ev.push(...useSkill(B, bc));
    }
    if (k && S.skill === 'immolate' && canSkill(B)) {         // burn the card whose going leaves the best strike for the hero against the foe's best reply
      const theirs = known(B, w), deny = S.ai.deny == null ? 0.5 : S.ai.deny;
      const score = () => moves(B, w).reduce((m, x) => Math.max(m, x.v), 0) - deny * reply(B, w, theirs);
      let bc = -1, bv = -1e9;
      for (let i = 0; i < 25; i++) {
        const c = B.board[i]; if (!isCard(c)) continue;
        B.board[i] = isRim(i) ? null : { seal: 1 };             // a middle stone's new card is not known: count its lines shut
        const v = score() + B.R() * 0.01; if (v > bv) { bv = v; bc = i; }
        B.board[i] = c;
      }
      if (bc >= 0) ev.push(...useSkill(B, bc));
    }
  }
  let guard = 6;
  while (B.over < 0 && B.turn === w && B.left > 0 && B.strikes > 0 && guard-- > 0) {
    if (opts.look) opts.look(B);                               // tools/wits.mjs holds every choice up against the rules
    const mv = think(B); if (!mv.length) break;
    // Bloodlust, once the first strike is chosen (a turn that strikes), and not when that strike could already win
    if (S.isHero && opts.skills !== false && S.skill === 'bloodlust' && canSkill(B) && !moves(B, w).some(m => m.dmg >= B.sides[1].hp)) ev.push(...useSkill(B));
    for (const m of mv) { const e = place(B, m.cardId, m.cell); if (!e.length) { guard = 0; break; } ev.push(...e); }
  }
  if (B.over < 0 && B.turn === w) {
    // nothing struck: a hand with no pair and no Hollow card is thrown in for another
    const rs = S.hand.filter(c => !c.w).map(c => c.r);
    if (!B.struck && B.pend == null && canRedraw(B) && !S.hand.some(c => c.w) && (S.perks.sleight || rs.every((r, i) => rs.indexOf(r) === i))) {
      ev.push(...redraw(B));
      if (B.turn === w && B.over < 0) return ev.concat(autoTurn(B, { ...opts, skills: false }));
    } else endTurn(B, ev);
  }
  return ev;
}
export { HANDS };
