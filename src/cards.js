// ACES OF THE HOLLOW — the deck and the reading of a line of five.
// Four suits of the Velscour deck: Blades, Embers, Tides, Graves. A Hollow card (`w`) is wild.
export const SUITS = [
  { id: 'blades', name: 'Blades', rune: 'Rend', col: '#39424f' },
  { id: 'embers', name: 'Embers', rune: 'Burn', col: '#c4410c' },
  { id: 'tides', name: 'Tides', rune: 'Chill', col: '#176aa6' },
  { id: 'graves', name: 'Graves', rune: 'Leech', col: '#6d2c9c' },
];
export const RANK = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
export const rankName = r => RANK[r] || String(r);

export const HANDS = [
  { id: 'none', name: 'Nothing', mult: 0 },
  { id: 'pair', name: 'Pair', mult: 1 },
  { id: 'twopair', name: 'Two Pair', mult: 2 },
  { id: 'three', name: 'Three of a Kind', mult: 3 },
  { id: 'straight', name: 'Straight', mult: 4 },
  { id: 'flush', name: 'Flush', mult: 5 },
  { id: 'full', name: 'Full House', mult: 6 },
  { id: 'four', name: 'Four of a Kind', mult: 8 },
  { id: 'sflush', name: 'Straight Flush', mult: 10 },
  { id: 'five', name: 'Five of a Kind', mult: 12 },
  { id: 'royal', name: 'Royal Flush', mult: 15 },
];
export const HAND = Object.fromEntries(HANDS.map((h, i) => [h.id, i]));

/** A small seeded generator (mulberry32) so a fight can be replayed. */
export function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  f.pick = a => a[Math.floor(f() * a.length)];
  f.state = () => a;                                  // rng(f.state()) carries on from here: a fight survives a save
  f.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return f;
}

let uid = 1;
/** A fight read back from a save holds cards numbered up to `n`: new ones must not reuse those numbers. */
export const reserveIds = n => { if (uid <= n) uid = n + 1; };
export const card = (r, s) => ({ id: uid++, r, s });
/** A Hollow card: wild. The deck holds two, the big joker and the little (`j`, its picture); a skill or a charm can conjure
 *  more, `fleeting` ones, which are gone once laid and swept (they never go back into the deck). */
export const hollow = (j = 'big', fleeting = false) => fleeting ? { id: uid++, r: 0, s: -1, w: true, j, fleeting: 1 } : { id: uid++, r: 0, s: -1, w: true, j };
export const conjure = () => hollow(uid % 2 ? 'big' : 'little', true);
/** The deck: fifty-two cards of four suits and the two jokers. */
export function freshDeck(R) {
  const d = [];
  for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) d.push(card(r, s));
  d.push(hollow('big'), hollow('little'));
  return R.shuffle(d);
}

function plain(rs, flush) {
  const cnt = new Map(); for (const r of rs) cnt.set(r, (cnt.get(r) || 0) + 1);
  const c = [...cnt.values()].sort((a, b) => b - a);
  let straight = false, hi = 0;
  if (c.length === 5) {
    const s = [...rs].sort((a, b) => a - b);
    if (s[4] - s[0] === 4) { straight = true; hi = s[4]; }
    else if (s[4] === 14 && s[0] === 2 && s[3] === 5) { straight = true; hi = 5; }
  }
  if (c[0] === 5) return HAND.five;
  if (straight && flush) return hi === 14 ? HAND.royal : HAND.sflush;
  if (c[0] === 4) return HAND.four;
  if (c[0] === 3 && c[1] === 2) return HAND.full;
  if (flush) return HAND.flush;
  if (straight) return HAND.straight;
  if (c[0] === 3) return HAND.three;
  if (c[0] === 2 && c[1] === 2) return HAND.twopair;
  if (c[0] === 2) return HAND.pair;
  return HAND.none;
}

/** The best a line can read with `nw` Hollow cards among the ranks `rs` (remembered: the wits read thousands of lines a turn). */
const WILD = new Map();
function wildBest(rs, nw, flush) {
  const key = rs.slice().sort((a, b) => a - b).join(',') + '|' + nw + (flush ? 'f' : '');
  let best = WILD.get(key);
  if (best != null) return best;
  best = 0;
  const go = (k, acc, lo) => {                                         // ranks for the wild cards, in order (any order reads alike)
    if (k === nw) { const v = plain(acc, flush); if (v > best) best = v; return; }
    for (let r = lo; r <= 14; r++) { acc.push(r); go(k + 1, acc, r); acc.pop(); }
  };
  go(0, rs.slice(), 2);
  if (WILD.size > 20000) WILD.clear();
  WILD.set(key, best);
  return best;
}

/** Read five cards: { rank (index into HANDS), id, name, mult, suits: [n of each suit] }. Hollow cards take the best rank and the line's commonest suit. */
export function evalLine(cards) {
  const real = cards.filter(c => !c.w), nw = cards.length - real.length;
  const suits = [0, 0, 0, 0]; for (const c of real) suits[c.s]++;
  let top = 0; for (let s = 1; s < 4; s++) if (suits[s] > suits[top]) top = s;
  suits[top] += nw;
  const flush = suits[top] === 5, rs = real.map(c => c.r);
  const best = nw ? wildBest(rs, nw, flush) : plain(rs, flush);
  const h = HANDS[best];
  return { rank: best, id: h.id, name: h.name, mult: h.mult, suits };
}
