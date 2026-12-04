// The trailer's captures: the game's own screens, frame-exact at 30 fps, 1620x2880 (DSF 3), real rules, staged deals (specs.json,
// each checked first with sim.mjs). Run from the work folder: node tools/trailer/capture.cjs [clip ...] -> cap/<clip>/. The game's hint line is hidden; a foe's traits are left as they are (a Barbed foe keeps its barbs).
const L = require('./caplib.cjs'); const fs = require('fs');
const SU = { b: 0, e: 1, t: 2, g: 3 }, RK = { T: 10, J: 11, Q: 12, K: 13, A: 14 };
const card = s => s === 'W' ? 'W' : [RK[s[0]] || +s[0], SU[s[1]]];
const H = process.env.ACES_URL || 'http://localhost:8200/';
const SPECS = Object.fromEntries(JSON.parse(fs.readFileSync(__dirname + '/specs.json')).map(s => [s.name, s]));
const prep = spec => { const sp = { ...spec, board: Array(25).fill(null), hand: (spec.hand || []).map(card), fhand: (spec.fhand || []).map(card) }; for (const [i, c] of Object.entries(spec.board)) if (c) sp.board[+i] = card(c); return sp; };
async function stage(S, spec) {
  await S.page.evaluate(sp => {
    const G = ACES.G, B = G.B; let id = 9000;
    const mk = x => x === 'W' ? { id: id++, r: 0, s: -1, w: true } : { id: id++, r: x[0], s: x[1] };
    const SN = ['blades', 'embers', 'tides', 'graves'], RKEY = { 11: 'j', 12: 'q', 13: 'k', 14: 'a' };
    const key = c => c.w ? (c.id % 2 ? 'joker_big' : 'joker_little') : `${SN[c.s]}_${RKEY[c.r] || c.r}`;
    B.board = sp.board.map(x => x ? mk(x) : null);
    B.sides[0].hand = sp.hand.map(mk); B.sides[1].hand = sp.fhand.map(mk);
    B.turn = sp.turn || 0; B.left = 2; B.strikes = 1; B.pend = null; B.laid = 0; B.struck = false; B.passes = 0;
    if (sp.foeHp != null) B.sides[1].hp = sp.foeHp;
    if (sp.heroHp != null) B.sides[0].hp = sp.heroHp;
    if (sp.res != null) B.sides[0].res = sp.res;
    for (const S of B.sides) { S.st = { burn: null, chill: 0, frozen: 0, mark: 0, guard: 0 }; S.hp = Math.min(S.hp, S.max); }
    if (sp.heroFrac != null) B.sides[0].hp = Math.round(B.sides[0].max * sp.heroFrac);
    if (sp.fskill) { B.sides[1].skills = [sp.fskill]; B.sides[1].every = 1; }
    else if (sp.noSkills) B.sides[1].skills = [];   // otherwise the foe keeps its own skills, and its chip tells the truth
    if (sp.fturns != null) B.sides[1].turns = sp.fturns;
    document.querySelectorAll('.cell').forEach(el => { const c = B.board[+el.dataset.c]; el.classList.remove('sealed'); el.innerHTML = c ? `<div class="card ${c.w ? 'w' : 's' + c.s} bd" data-id="${c.id}" style="background-image:url(assets/cards/board/${key(c)}.webp)"></div>` : ''; });
    window.__ids = { hand: B.sides[0].hand.map(c => c.id) };
  }, prep(spec));
}
// the first deal of a fight, staged: the battle's own cards are dealt but not yet shown (the clock stands still); give them these
// faces, swapping identities with their twins in the deck so the deck stays one whole deck
async function stageDeal(S, spec) {
  await S.page.evaluate(sp => {
    const B = ACES.G.B, SN = ['blades', 'embers', 'tides', 'graves'], RKEY = { 11: 'j', 12: 'q', 13: 'k', 14: 'a' };
    const set = (c, x) => { const tw = B.deck.find(d => !d.w && d.r === x[0] && d.s === x[1]); if (tw) { tw.r = c.r; tw.s = c.s; } c.r = x[0]; c.s = x[1]; };
    sp.board.forEach((x, i) => { if (x) set(B.board[i], x); });
    sp.hand.forEach((x, k) => set(B.sides[0].hand[k], x)); sp.fhand.forEach((x, k) => set(B.sides[1].hand[k], x));
    document.querySelectorAll('.cell .card').forEach(el => {
      const c = B.board[+el.parentNode.dataset.c]; el.className = el.className.replace(/\bs\d\b/, 's' + c.s);
      el.style.backgroundImage = `url(assets/cards/board/${SN[c.s]}_${RKEY[c.r] || c.r}.webp)`;
    });
    window.__ids = { hand: B.sides[0].hand.map(c => c.id) };
  }, prep(spec));
}
async function tapHand(S, k, log) { const id = await S.page.evaluate(k => window.__ids.hand[k], k); return tap(S, `#hand .card[data-id="${id}"]`, log); }
async function tap(S, sel, log) {
  const b = await S.page.locator(sel).first().boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2;
  if (log) log.push({ f: S.frame, x, y });
  await S.page.mouse.click(x, y);
}
const meta = async S => S.page.evaluate(() => ({
  ban: [...document.querySelectorAll('.banner')].map(b => b.innerText.replace(/\n+/g, ' | ')),
  fl: [...document.querySelectorAll('.float')].map(b => b.textContent),
  hurt: !!document.querySelector('.hurtv'), lit: document.querySelectorAll('.card.lit').length,
  modal: !!document.querySelector('.veil'),
  n: [document.querySelectorAll('.cell .card').length, document.querySelectorAll('#hand .card').length, document.querySelectorAll('#fhand .card').length],
  st: [document.querySelector('#hst')?.textContent || '', document.querySelector('#fst')?.textContent || ''],
}));
async function rec(S, name, ms, opt = {}) {
  const dir = `cap/${name}`; fs.mkdirSync(dir, { recursive: true });
  const n = Math.round(ms / L.DT);
  for (let i = 0; i < n; i++) {
    if (opt.at && opt.at[S.frame - S.f0]) await opt.at[S.frame - S.f0]();
    await S.page.clock.runFor(L.DT); S.vt += L.DT;
    await S.page.evaluate(v => window.__sync(v), S.vt);
    await S.page.screenshot({ path: `${dir}/${String(S.frame - S.f0).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 90 });
    S.metaLog.push(await meta(S));
    if (opt.lay && opt.lay.includes(S.frame - S.f0)) await layout(S, 3, S.frame - S.f0);
    S.frame++;
  }
}
async function clip(b, name, url, fn, { dsf = 3, pre = 700 } = {}) {
  if (process.argv[2] && !process.argv.slice(2).includes(name)) return;
  const t0 = Date.now();
  fs.rmSync(`cap/${name}`, { recursive: true, force: true });
  const S = await L.openGame(b, H + url, { dsf, setup: L.hdCards });
  await S.page.addStyleTag({ content: '#say{visibility:hidden!important}' });
  // the game's own damage floats stay in the page (their text drives the edit's timing) but are not painted: the edit
  // draws that same number at that same moment, so a blow shows one number. Status words (Burning, Frozen) still show.
  await S.page.addStyleTag({ content: '#fart .float.dmg, .me .float.dmg{opacity:0!important}' });
  S.frame = 0; S.f0 = 0; S.metaLog = []; S.lays = {}; const taps = [];
  if (pre) await L.advance(S, pre);
  await fn(S, taps);
  fs.writeFileSync(`cap/${name}/meta.json`, JSON.stringify({ taps: taps.map(t => ({ ...t, x: t.x * dsf, y: t.y * dsf })), frames: S.metaLog, dsf, lay: S.lay || null, lays: S.lays }));
  console.log(name, S.metaLog.length, 'frames', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  await S.ctx.close();
}
async function fight(S, ms = 4200) {
  await L.clickSel(S, '[data-a="go"]'); await L.advance(S, ms);
  for (let i = 0; i < 60; i++) { const ok = await S.page.evaluate(() => !ACES.G.busy && ACES.G.B && ACES.G.B.turn === 0); if (ok) break; await L.advance(S, 200); }
}
async function refresh(S) {
  for (let i = 0; i < 4; i++) {
    await tap(S, '#hand .card'); await L.advance(S, 700);
    const ok = await S.page.evaluate(() => document.querySelector(`#hand .card[data-id="${window.__ids.hand[0]}"]`) != null);
    if (ok) return; console.log('refresh retry', i);
  }
}
/** Where things are on the screen, in the frame's own pixels: the stones, the foe's portrait, bars, hands, chips and buttons. */
async function layout(S, dsf = 3, at = null) {
  const l = await S.page.evaluate(d => {
    const r = el => { if (!el) return null; const b = el.getBoundingClientRect(); return [b.x * d, b.y * d, b.width * d, b.height * d]; };
    return {
      cells: [...Array(25).keys()].map(i => r(document.querySelector(`.cell[data-c="${i}"]`))),
      fart: r(document.querySelector('#fart')), hart: r(document.querySelector('#hart')),
      fbar: r(document.querySelector('#fbar')), hbar: r(document.querySelector('#hbar')),
      fhand: [...document.querySelectorAll('#fhand .card')].map(r), hand: [...document.querySelectorAll('#hand .card')].map(r),
      handIds: [...document.querySelectorAll('#hand .card')].map(e => e.dataset.id), fhandIds: [...document.querySelectorAll('#fhand .card')].map(e => e.dataset.id),
      slab: r(document.querySelector('#slab')), fst: r(document.querySelector('#fst')), hst: r(document.querySelector('#hst')),
      fsk: r(document.querySelector('#fsk')), bskill: r(document.querySelector('#bskill')), pips: r(document.querySelector('#pips')),
    };
  }, dsf);
  if (at == null) S.lay = l; else S.lays[at] = l;
}
const T = ms => Math.round(ms / L.DT);
// a spec's moves at times: 'skill' taps the calling's skill (and its stone), [k, cell] lays hand card k; 'end' ends the turn
function plan(S, sp, taps, t0 = 250, gap = 400, strikeGap = 0) {
  const at = {}; let t = t0, laid = 0;
  for (const m of sp.do) {
    if (m === 'skill') { const tt = t; at[T(tt)] = () => tap(S, '#bskill', taps); t += 450; if (sp.skillCell != null) { at[T(t)] = () => tap(S, `.cell[data-c="${sp.skillCell}"]`, taps); t += 450; } t += 300; }
    else if (m === 'end') { at[T(t)] = () => tap(S, '#bend', taps); t += 400; }
    else { const [k, c] = m; at[T(t)] = () => tapHand(S, k, taps); t += gap; at[T(t)] = () => tap(S, `.cell[data-c="${c}"]`, taps); t += gap; if (++laid % 2 === 0) t += strikeGap; }
  }
  return { at, end: t - gap };
}
const go = (b, name, { tail = 3600, wait = 4200, t0 = 250, gap = 400, strikeGap = 0, lay } = {}) => {
  const sp = SPECS[name];
  return clip(b, name, sp.url, async (S, taps) => {
    S.name = name; await fight(S, wait); await stage(S, sp.spec); await refresh(S); await layout(S);
    const p = plan(S, sp, taps, t0, gap, strikeGap);
    await rec(S, name, p.end + tail, { at: p.at, lay });
  });
};

(async () => {
  const b = await L.launch();
  // the title screen, as the game opens: the logo, then the aces and the Joker fanning in
  await clip(b, 'title', '', async (S) => { S.name = 'title'; await rec(S, 'title', 1600); }, { dsf: 3, pre: 0 });
  // the deal and the first strike of one ordinary fight (Land I): the nine, both open hands, then K K K 7 7 across row two
  await clip(b, 'tut', SPECS.tut.url, async (S, taps) => {
    S.name = 'tut'; const sp = SPECS.tut;
    const at = { 0: async () => { await L.clickSel(S, '[data-a="go"]'); await stageDeal(S, sp.spec); } };
    const p = plan(S, sp, taps, 1900, 500);
    Object.assign(at, p.at);
    await rec(S, 'tut', p.end + 3600, { at, lay: [45, T(1850)] });
  });
  await go(b, 'hook', { t0: 120, gap: 220, tail: 4200 });
  await go(b, 'drop', { tail: 3800 });
  await go(b, 'five');
  await go(b, 'leech'); await go(b, 'freeze', { tail: 4200 }); await go(b, 'burn', { tail: 4000 }); await go(b, 'rend', { wait: 5600 });
  // the foe's turn: the Dealer filches your nine and strikes you with it (Land V lord)
  await clip(b, 'foeturn', SPECS.foeturn.url, async (S, taps) => {
    S.name = 'foeturn'; await fight(S, 5600); await stage(S, SPECS.foeturn.spec); await refresh(S); await layout(S);
    await rec(S, 'foeturn', 7600, { at: { [T(300)]: () => tap(S, '#bend', taps) }, lay: [60, 75, 90, 110, 130] });
  }, {});
  await go(b, 'spoil', { wait: 5600 });
  await go(b, 'markprey', { tail: 3600 });
  await go(b, 'bloodlust', { strikeGap: 2400, tail: 3600 });
  await go(b, 'double', { tail: 5200 });
  for (const m of ['m1', 'm2', 'm3', 'm4']) await go(b, m);
  await go(b, 'royal', { wait: 5600, tail: 6500 });
  // the five lands' roads, as the map shows them
  for (let ch = 0; ch < 5; ch++) await clip(b, `road${ch}`, `?cls=${['paladin', 'rogue', 'ranger', 'wizard', 'barbarian'][ch]}&ch=${ch}&row=${[3, 5, 7, 9, 11][ch]}`, async (S) => {
    S.name = `road${ch}`; await rec(S, S.name, 1700);
  });
  await b.close();
})();
