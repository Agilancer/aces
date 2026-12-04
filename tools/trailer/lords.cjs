// The five lords (Land I..V, stop 11): their names and sprite cells, for the compositor (site/lords.json; run from the work folder).
const L = require('./caplib.cjs');
(async () => {
  const b = await L.launch(); const out = [];
  for (let ch = 0; ch < 5; ch++) {
    const S = await L.openGame(b, `${process.env.ACES_URL || 'http://localhost:8200/'}?cls=paladin&ch=${ch}&row=11`, { dsf: .5 });
    const r = await S.page.evaluate(async () => { const n = ACES.G.run.map[11]; const m = await import('/src/run.js'); return { name: n.foe.name, idx: n.foe.idx, art: m.artOf(n.foe.idx) }; });
    out.push(r); await S.ctx.close();
  }
  console.log(JSON.stringify(out));
  require('fs').writeFileSync('site/lords.json', JSON.stringify(out));
  await b.close();
})();
