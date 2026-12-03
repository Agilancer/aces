// Aces of the Hollow: the hand reader's answers, then whole runs on auto-play for every class.
//   node tools/check.mjs [runs=40] [-v]
// Prints, per class: the share of runs finished, falls a run; with -v, per land and kind of stop, fights won, turns, life left on a win;
// and last, fights won against each foe style.
import fs from 'node:fs';
import { evalLine, rng, card, hollow } from '../src/cards.js';
import { newBattle, autoTurn } from '../src/battle.js';
import { setBestiary, CLASSES, CHAPTERS, ITEM } from '../src/data.js';
import * as RUN from '../src/run.js';

const N = +process.argv[2] || 40, V = process.argv.includes('-v');
setBestiary(JSON.parse(fs.readFileSync(new URL('../assets/bestiary.json', import.meta.url))));

let bad = 0;
const T = (txt, want) => {
  const cs = txt.split(' ').map(t => t === '*' ? hollow() : card({ J: 11, Q: 12, K: 13, A: 14 }[t.slice(0, -1)] || +t.slice(0, -1), 'betg'.indexOf(t.slice(-1))));
  const got = evalLine(cs).id; if (got !== want) { bad++; console.log('FAIL', txt, 'read as', got, 'not', want); }
};
T('2b 5e 9t Jg Kb', 'none'); T('2b 2e 9t Jg Kb', 'pair'); T('2b 2e 9t 9g Kb', 'twopair'); T('2b 2e 2t 9g Kb', 'three');
T('Ab 2e 3t 4g 5b', 'straight'); T('10b Je Qt Kg Ab', 'straight'); T('Jb Qe Kt Ag 2b', 'none'); T('2b 5b 9b Jb Kb', 'flush');
T('2b 2e 2t 9g 9b', 'full'); T('2b 2e 2t 2g 9b', 'four'); T('5t 6t 7t 8t 9t', 'sflush'); T('10g Jg Qg Kg Ag', 'royal');
T('2b 5e 9t Jg *', 'pair'); T('2b 2e 9t Jg *', 'three'); T('2b 2e 2t 2g *', 'five'); T('5t 6t 7t 8t *', 'sflush'); T('10g Jg Qg * Ag', 'royal');
T('2b 2e 9t 9g *', 'full'); T('3b 4e 5t * *', 'straight'); T('3b 3e * * 9t', 'four'); T('2b 7b 9b * Kb', 'flush');
console.log(bad ? `hand reader: ${bad} wrong` : 'hand reader: ok');

// A run on auto-play. A fallen hero fights the stop again (run.js fallFight); eight falls at one stop and the run is given up as stuck.
function playRun(cls, seed) {
  const run = RUN.newRun(cls, '', seed), r = rng(seed ^ 0x5bd1e995), log = [];
  let stuck = false, camps = 0;
  for (let guard = 0; guard < 400 && !run.done && !stuck; guard++) {
    const node = RUN.nextNode(run), t = RUN.totals(run);
    if (node.foe) {
      for (let tries = 0; ; tries++) {
        const { B } = newBattle(RUN.heroSide(run), node.foe, r);
        let turns = 0; while (B.over < 0 && turns++ < 400) autoTurn(B);
        const win = B.over === 0;
        log.push({ kind: node.foe.kind, style: node.foe.style, ch: run.chapter, turns: B.sides[0].turns, left: B.sides[0].hp / t.max, win, deals: B.deal });
        if (win) { const sp = RUN.winFight(run, node, B.sides[0].hp, B.sides[0].potions); if (sp.picks && sp.picks.length) RUN.take(run, sp.picks[0], 0); break; }
        RUN.fallFight(run, node, B.sides[0].potions);
        if (tries >= 7) { stuck = true; break; }
      }
      if (stuck) break;
    } else if (node.type === 'camp') { if (camps++ % 2) RUN.toughen(run); else RUN.hone(run); }
    else if (node.type === 'shrine') { const o = RUN.offers(run, r, 3, 0, ['charm']); if (o[0]) RUN.take(run, o[0], 0); }
    else if (node.type === 'shop') {
      const s = RUN.shopStock(run);
      for (const id of s.items.sort((a, b) => (ITEM[a].slot === 'charm') - (ITEM[b].slot === 'charm'))) if (run.gold >= RUN.price(ITEM[id]) && (ITEM[id].slot !== 'charm' || run.charms.length < 3)) { run.gold -= RUN.price(ITEM[id]); RUN.take(run, id); }
      while (run.gold >= s.potion && run.potions < 3) { run.gold -= s.potion; run.potions++; }
    }
    RUN.advance(run);
  }
  return { run, log, stuck };
}

const pct = (a, b) => (b ? a / b * 100 : 0).toFixed(0).padStart(3) + '%';
const styles = {};
for (const cls of Object.keys(CLASSES)) {
  const reach = Array(CHAPTERS.length + 1).fill(0), by = {}; let won = 0, lvl = 0, falls = 0, gold = 0;
  for (let i = 0; i < N; i++) {
    const { run, log } = playRun(cls, 1000 + i * 77);
    if (run.done) won++; reach[run.done ? CHAPTERS.length : run.chapter]++; lvl += run.lvl; falls += run.stats.falls; gold += run.gold;
    for (const f of log) {
      for (const [o, k] of [[by, f.ch + ' ' + f.kind], [styles, f.style]]) { const b = o[k] ||= { n: 0, turns: 0, left: 0, won: 0, deals: 0 }; b.n++; b.turns += f.turns; b.deals += f.deals; if (f.win) { b.won++; b.left += f.left; } }
    }
  }
  console.log(`${cls.padEnd(12)} finished ${pct(won, N)}  stuck in chapter [${reach.join(' ')}]  level ${(lvl / N).toFixed(1)}  falls a run ${(falls / N).toFixed(1)}  gold left ${(gold / N).toFixed(0)}`);
  if (V) for (const k of Object.keys(by).sort()) { const b = by[k]; console.log(`   ch${k.padEnd(8)} n ${String(b.n).padStart(4)}  won ${pct(b.won, b.n)}  turns ${(b.turns / b.n).toFixed(1).padStart(5)}  deals ${(b.deals / b.n).toFixed(1)}  life left on a win ${pct(b.left, b.won)}`); }
}
console.log('by style (all callings):');
for (const k of Object.keys(styles).sort()) { const b = styles[k]; console.log(`   ${k.padEnd(12)} n ${String(b.n).padStart(4)}  won ${pct(b.won, b.n)}  turns ${(b.turns / b.n).toFixed(1).padStart(5)}`); }
process.exit(bad ? 1 : 0);
