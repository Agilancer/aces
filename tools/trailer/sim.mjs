// Check a staged strike against the real rules before capturing it: node tools/trailer/sim.mjs tools/trailer/specs.json [name...]
import * as RUN from '../../src/run.js';
import * as BT from '../../src/battle.js';
import { ROAD, setBestiary } from '../../src/data.js';
import { rng } from '../../src/cards.js';
import fs from 'fs';
setBestiary(JSON.parse(fs.readFileSync(new URL('../../assets/bestiary.json', import.meta.url))));
const SU = { b: 0, e: 1, t: 2, g: 3 }, RK = { T: 10, J: 11, Q: 12, K: 13, A: 14 };
const card = s => s === 'W' ? 'W' : [RK[s[0]] || +s[0], SU[s[1]]];
let id = 9000; const mk = x => x === 'W' ? { id: id++, r: 0, s: -1, w: true } : { id: id++, r: x[0], s: x[1] };
const SN = ['♠', '♥', '♦', '♣'];
export function sim(sp) {
  const q = new URLSearchParams(sp.url.replace(/^\?/, ''));
  const run = RUN.newRun(q.get('cls'), '', 7);
  for (let i = 0; i < (+q.get('ch') || 0); i++) { run.row = ROAD.length - 2; RUN.advance(run); run.lvl += 2; }
  run.row = (+q.get('row') || 0) - 1; run.hp = RUN.totals(run).max;
  const node = run.map[run.row + 1], f = node.foe;
  const { B } = BT.newBattle(RUN.heroSide(run), f, rng(5));
  const s = sp.spec;
  B.board = Array(25).fill(null); for (const [i, c] of Object.entries(s.board)) B.board[+i] = mk(card(c));
  B.sides[0].hand = (s.hand || []).map(x => mk(card(x))); B.sides[1].hand = (s.fhand || []).map(x => mk(card(x)));
  B.turn = s.turn || 0; B.left = 2; B.strikes = 1; B.pend = null; B.laid = 0; B.struck = false; B.passes = 0;
  if (s.foeHp != null) B.sides[1].hp = s.foeHp; if (s.heroHp != null) B.sides[0].hp = s.heroHp; if (s.res != null) B.sides[0].res = s.res;
  for (const S of B.sides) { S.st = { burn: null, chill: 0, frozen: 0, mark: 0, guard: 0 }; S.hp = Math.min(S.hp, S.max); }
  if (s.heroFrac != null) B.sides[0].hp = Math.round(B.sides[0].max * s.heroFrac);
  if (s.fskill) { B.sides[1].skills = [s.fskill]; B.sides[1].every = 1; } else if (s.noSkills) B.sides[1].skills = [];
  if (s.fturns != null) B.sides[1].turns = s.fturns;
  const H = B.sides[0], F = B.sides[1];
  const out = [`${sp.name}: ${H.name} atk ${H.atk} hp ${H.hp}/${H.max} vs ${F.name} (${f.kind}, ${f.traits.join(',') || '-'}) atk ${F.atk} hp ${F.hp}/${F.max} arm ${F.armor} perks ${JSON.stringify(F.perks)}`];
  const ev = [];
  for (const m of sp.do || []) {
    if (m === 'skill') ev.push(...BT.useSkill(B, sp.skillCell));
    else if (m === 'end') { ev.push(...BT.endTurn(B)); if (B.turn === 1 && B.over < 0) ev.push(...BT.autoTurn(B)); }
    else { const [k, c] = m; const cid = (sp.ids || (sp.ids = H.hand.map(x => x.id)))[k]; ev.push(...BT.place(B, cid, c)); }
  }
  for (const e of ev) {
    if (e.t === 'line') out.push(`  line ${e.w ? 'FOE' : 'hero'} k${e.k} ${e.hand.name} ${e.cells.map(i => { const c = B.board[i]; return c ? (c.w ? 'W' : c.r + SN[c.s]) : '.'; }).join(' ')} ${e.hit ? `x${e.hit.mult} dmg ${e.hit.dmg} lv ${e.hit.lv} ${e.combo ? 'COMBO' : ''}${e.hit.mark ? ' MARK' : ''}` : 'dull'}`);
    else if (e.t === 'hurt') out.push(`  hurt ${e.w ? 'foe' : 'hero'} -${e.n} (${e.why}) -> ${e.w ? 'foe' : 'hero'} hp now?`);
    else if (['heal', 'status', 'fskill', 'over', 'place', 'skill', 'frozen', 'pass'].includes(e.t)) out.push(`  ${e.t} ${JSON.stringify({ ...e, ui: undefined, hand: undefined })}`);
  }
  out.push(`  end: hero ${H.hp}/${H.max}, foe ${F.hp}/${F.max} (${Math.round(100 * F.hp / F.max)}%), over ${B.over}`);
  return out.join('\n');
}
const specs = JSON.parse(fs.readFileSync(process.argv[2]));
const only = process.argv.slice(3);
for (const sp of specs) if (!only.length || only.includes(sp.name)) console.log(sim(sp));
