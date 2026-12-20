// Aces of the Hollow: the wits' checks. Real fights on auto-play (every calling, every land, every foe style); before each
// choice either side makes, the choice is held up against the rules:
//   node tools/wits.mjs [fights=180] [-v]
//  - moves() lists exactly the legal pairs (laying the cards one by one, by canPlace), and what it foretells for each is
//    what laying it strikes, line by line;
//  - think() picks a legal pair, laid whole, or passes; with the first card down it finishes across;
//  - a side with its wits about it (`cunning` 1) never lets a winning move go by, and never spends a joker where a plain card
//    of its hand, on the same stones, strikes as hard;
//  - neither side's choice (nor where a foe's Seal falls) moves when the other's hand is swapped for other cards it has not
//    seen: hands are hidden both ways;
//  - every fight ends;
//  - and the wits beat a side that lays any legal pair at random, hold their own against plain greed, and play their jokers
//    better than a side that spends them as soon as they make anything.
import fs from 'node:fs';
import { rng } from '../src/cards.js';
import * as BT from '../src/battle.js';
import { setBestiary, CLASSES, CHAPTERS, STYLES } from '../src/data.js';
import * as RUN from '../src/run.js';

const N = +process.argv[2] || 180, V = process.argv.includes('-v');
setBestiary(JSON.parse(fs.readFileSync(new URL('../assets/bestiary.json', import.meta.url))));

const fails = {}, count = {};
const fail = (what, info) => { const f = fails[what] ||= { n: 0, eg: [] }; f.n++; if (f.eg.length < 3) f.eg.push(info); };
const tally = (what, n = 1) => { count[what] = (count[what] || 0) + n; };

/** A copy of the fight that can be played on without touching the real one (its dealer too). */
const clone = B => ({
  ...B, R: rng(B.R.state()), board: B.board.map(c => c && c.seal ? { ...c } : c), deck: B.deck.slice(), burned: B.burned.slice(),
  sides: B.sides.map(S => ({ ...S, hand: S.hand.slice(), shown: (S.shown || []).slice(), st: { ...S.st, burn: S.st.burn && { ...S.st.burn } } })),
});
const ck = c => c.w ? 'w' : String(c.r * 4 + c.s);
const pairKey = (a, i, b, j) => [`${ck(a)}@${i}`, `${ck(b)}@${j}`].sort().join(' ');
const lay = (B, put) => { const ev = []; for (const p of put) { const e = BT.place(B, p.cardId ?? p.card.id, p.cell); if (!e.length) return null; ev.push(...e); } return ev; };

/** Every legal pair for the side to move, found the slow way: each card on each stone canPlace allows, then each card left on each stone allowed after it. */
function legalPairs(B) {
  const w = B.turn, out = new Set();
  for (const a of B.sides[w].hand) for (let i = 0; i < 25; i++) {
    if (!BT.canPlace(B, i)) continue;
    const C = clone(B); if (!BT.place(C, a.id, i).length) { fail('canPlace allowed a card place() refused', { cell: i }); continue; }
    if (C.pend !== i || C.left !== 1) fail('the first card of a pair struck or ended the turn', { cell: i, left: C.left });
    for (const b of C.sides[w].hand) for (let j = 0; j < 25; j++) if (BT.canPlace(C, j)) out.add(pairKey(a, i, b, j));
  }
  return out;
}

/** The other side's hand with every card it was not seen to take swapped for another card the chooser has not seen. */
function swapHidden(B, w, R) {
  const C = clone(B), D = C.sides[1 - w], seen = new Set(D.shown);
  const pool = C.deck.map((c, i) => i); R.shuffle(pool);
  let n = 0;
  D.hand = D.hand.map(c => {
    if (seen.has(c.id) || n >= pool.length) return c;
    const di = pool[n++], d = C.deck[di]; C.deck[di] = c; return d;
  });
  return n ? C : null;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Hold one choice of the side to move up against the rules. */
function look(B, R) {
  const w = B.turn, S = B.sides[w], D = B.sides[1 - w];
  tally('choices');
  // 1. the legal pairs, both ways
  const ms = BT.moves(B, w), legal = legalPairs(B), listed = new Set(ms.map(m => pairKey(m.put[0].card, m.put[0].cell, m.put[1].card, m.put[1].cell)));
  for (const k of legal) if (!listed.has(k)) fail('a legal pair missing from moves()', k);
  for (const k of listed) if (!legal.has(k)) fail('moves() lists a pair the rules refuse', k);
  if (ms.some(m => m.put.length !== 2 || BT.ACROSS[m.put[0].cell] !== m.put[1].cell)) fail('moves() lists something not a pair across', '');
  // 2. what each foretells is what it strikes; and which of them win
  let wins = 0;
  for (const m of ms) {
    const C = clone(B), ev = lay(C, m.put); tally('pairs foretold');
    if (!ev) { fail('a pair from moves() could not be laid', pairKey(m.put[0].card, m.put[0].cell, m.put[1].card, m.put[1].cell)); continue; }
    const lines = ev.filter(e => e.t === 'line');
    const got = lines.map(e => [e.k, e.hand.id, e.hit ? e.hit.dmg : 0]), said = m.reads.map(x => [x.k, x.e.id, x.hit ? x.hit.dmg : 0]);
    if (!same(got, said)) fail('foretold lines differ from those struck', { said, got });
    const dealt = ev.filter(e => e.t === 'hurt' && e.w === 1 - w && e.why === 'line').reduce((s, e) => s + e.n, 0);
    if (dealt !== m.dmg) fail('foretold damage differs from damage dealt', { said: m.dmg, dealt });
    if (C.over === w) { wins++; m.wins = true; }
  }
  if (!ms.length !== !BT.hasMove(B)) fail('hasMove() disagrees with moves()', { moves: ms.length });
  // 3. what think() picks
  const C = clone(B), mv = BT.think(C);
  if (mv.length) {
    tally('pairs laid');
    if (mv.length !== 2) fail('think() did not pick a pair', mv);
    const ev = lay(C, mv);
    if (!ev) fail('think() picked a move the rules refuse', mv);
    else if (C.pend != null) fail('think() left a card waiting', mv);
    if (wins && C.over !== w) { tally('winning move let go'); if (S.cunning >= 1) fail('a winning move let go', { side: w, style: S.isHero ? 'hero' : S.style }); }
    // a joker laid from the hand: never where a plain card of the hand, on the same stone, strikes as hard
    const jk = mv.find(p => S.hand.find(c => c.id === p.cardId && c.w));
    if (jk) {
      tally('jokers laid');
      const got = ms.find(m => same(m.put.filter(p => p.cell !== B.pend).map(p => [p.card.id, p.cell]).sort(), mv.map(p => [p.cardId, p.cell]).sort()));
      if (got) { tally('joker lines', got.reads.length); for (const x of got.reads) tally('joker line: ' + x.e.id); }
      const other = got && mv.find(p => p !== jk);
      const plain = got && ms.some(m => !m.put.some(p => p.card.w && p.cell !== B.pend) && m.put.some(p => p.cell === jk.cell) && (!other || m.put.some(p => p.cell === other.cell && p.card.id === other.cardId)) && m.v >= got.v && m.dmg >= got.dmg);
      if (plain && S.cunning >= 1 && !(got.dmg >= D.hp)) fail('a joker spent where a plain card struck as hard', { side: w, v: got.v });
    }
    // with the first card down, it finishes across
    const F = clone(B); BT.place(F, mv[0].cardId, mv[0].cell);
    const two = BT.think(F);
    if (two.length && (two.length !== 1 || two[0].cell !== BT.ACROSS[mv[0].cell])) fail('with one card down, think() did not finish across', two);
  } else {
    if (ms.length) { tally('passed with a pair to lay'); tally('passed: ' + (S.isHero ? 'hero' : S.style)); }
    if (wins && S.cunning >= 1) fail('passed with a winning move', { side: w, style: S.isHero ? 'hero' : S.style });
  }
  if (ms.length) tally('choices with a pair: ' + (S.isHero ? 'hero' : S.style));
  // 4. hidden hands: the choice must not move when the other's unseen cards are swapped for others it has not seen
  const X = swapHidden(B, w, R);
  if (X) {
    tally('hidden-hand trials');
    if (!same(BT.think(clone(B)), BT.think(X))) fail(`${S.isHero ? 'the hero' : 'a foe'} chose by the other side's hidden hand`, { style: S.isHero ? 'hero' : S.style });
  }
  // ...nor where a foe's Seal falls, when it comes on its next turn
  const nx = w === 0 && BT.nextFoeSkill(B);
  if (nx && nx.id === 'seal' && nx.in === 1) {
    const Y = swapHidden(B, 1, R);
    if (Y) {
      const a = BT.endTurn(clone(B)), b = BT.endTurn(Y);
      if (!a.some(e => e.t === 'deal')) {
        tally('seal trials');
        const cells = ev => (ev.find(e => e.t === 'fskill' && e.id === 'seal') || {}).cells;
        if (!same(cells(a), cells(b))) fail("a foe's Seal fell by the hero's hidden hand", { a: cells(a), b: cells(b) });
      }
    }
  }
}

// ------------------------------------------------------------------------------------------------ real fights
const R = rng(424242);
let fights = 0, hung = 0;
const classes = Object.keys(CLASSES);
for (let i = 0; i < N; i++) {
  const run = RUN.newRun(classes[i % classes.length], '', 900 + i), ch = Math.floor(i / classes.length) % CHAPTERS.length;
  for (let c = 0; c < ch; c++) { run.chapter = c + 1; run.lvl += 2; }
  RUN.genChapter(run);
  const foes = run.map.filter(n => n.foe);
  const node = foes[i % foes.length];
  const { B } = BT.newBattle(RUN.heroSide(run), node.foe, rng(i * 7919 + 13));
  B.sides[1].style = node.foe.style;
  fights++; tally('fights: ' + node.foe.style);
  let n = 0;
  while (B.over < 0 && n++ < 400) {
    const w = B.turn, ev = BT.autoTurn(B, { look: X => look(X, R) });
    if (B.pend != null && B.turn === w) fail('a turn ended with a card waiting', '');
    const laid = ev.filter(e => e.t === 'place');
    if (laid.length % 2) fail('a turn laid an odd number of cards', laid.map(e => e.cell));
    for (let k = 0; k + 1 < laid.length; k += 2) if (BT.ACROSS[laid[k].cell] !== laid[k + 1].cell) fail('a pair laid not across', [laid[k].cell, laid[k + 1].cell]);
  }
  if (B.over < 0) hung++;
}
if (hung) fail('fights that never ended', hung);

// ------------------------------------------------------------------------------------------------ strength
// Two equal sides, no skills, seats swapped every other fight. `pick` chooses a move for the side to move.
const wits = B => BT.think(B);
const random = B => { const ms = BT.moves(B, B.turn); if (!ms.length) return []; const m = B.R.pick(ms); return m.put.map(p => ({ cardId: p.card.id, cell: p.cell })); };
function duel(pickA, aiA, pickB, aiB, n, perks = {}) {
  let won = 0;
  for (let i = 0; i < n; i++) {
    const side = ai => ({ name: '', hp: 80, max: 80, atk: 5, handSize: 4, cunning: 1, ai, perks });
    const flip = i % 2, picks = flip ? [pickB, pickA] : [pickA, pickB];
    const { B } = BT.newBattle(side(flip ? aiB : aiA), side(flip ? aiA : aiB), rng(77 + i * 131));
    let t = 0;
    while (B.over < 0 && t++ < 400) {
      const w = B.turn;
      for (let g = 0; g < 4 && B.over < 0 && B.turn === w && B.left > 0; g++) { const mv = picks[w](B); if (!mv.length || !lay(B, mv)) break; }
      if (B.over < 0 && B.turn === w) BT.endTurn(B);
    }
    if (B.over === flip) won++;
  }
  return won / n;
}
const M = Math.max(100, N);
const vsRandom = duel(wits, { deny: 0.5 }, random, {}, M), vsGreedy = duel(wits, { deny: 0.5 }, wits, { deny: 0 }, M);
if (vsRandom < 0.8) fail('the wits do not beat a random player', vsRandom);
if (vsGreedy < 0.45) fail('the wits lose to plain greed', vsGreedy);
// jokers: both sides begin with a Hollow card besides the deck's two; one keeps them for a line worth it, one spends them freely
const vsSpend = duel(wits, { deny: 0.5 }, wits, { deny: 0.5, wild: 0 }, M * 3, { startWild: 1 });
if (vsSpend < 0.5) fail('the wits play their jokers no better than spending them at once', vsSpend);

// ------------------------------------------------------------------------------------------------ report
const pc = (a, b) => (b ? (a / b * 100).toFixed(1) : '0') + '%';
console.log(`wits: ${fights} fights, ${count.choices} choices, ${count['pairs foretold']} pairs foretold and laid on a copy, ${count['hidden-hand trials'] || 0} hidden-hand trials, ${count['seal trials'] || 0} seal trials`);
console.log(`  passed with a pair to lay: ${pc(count['passed with a pair to lay'] || 0, count.choices)} of choices; winning moves let go (dulled wits only): ${count['winning move let go'] || 0}`);
console.log(`  against a random player: won ${pc(vsRandom, 1)}; against plain greed: won ${pc(vsGreedy, 1)} (${M} fights each); against a free spender of jokers: won ${pc(vsSpend, 1)} (${M * 3})`);
const jl = count['joker lines'] || 0;
console.log(`  jokers laid: ${count['jokers laid'] || 0}; the lines they struck: ${['pair', 'twopair', 'three', 'straight', 'flush', 'full', 'four', 'sflush', 'five', 'royal'].map(h => count['joker line: ' + h] ? `${h} ${pc(count['joker line: ' + h], jl)}` : '').filter(Boolean).join(', ')}`);
if (V) {
  console.log('  passes by style, of choices with a pair to lay:');
  for (const k of Object.keys(count).filter(k => k.startsWith('choices with a pair: ')).sort()) { const s = k.slice(21); console.log(`     ${s.padEnd(12)} ${pc(count['passed: ' + s] || 0, count[k])}  (${count[k]})`); }
  console.log('  fights by style: ' + Object.keys(STYLES).map(s => `${s} ${count['fights: ' + s] || 0}`).join(', '));
}
const bad = Object.keys(fails);
for (const k of bad) console.log(`FAIL ${k}: ${fails[k].n}  e.g. ${fails[k].eg.map(x => JSON.stringify(x)).join('  ')}`);
console.log(bad.length ? `wits: ${bad.length} kinds of fault` : 'wits: ok');
process.exit(bad.length ? 1 : 0);
