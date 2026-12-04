// Render the trailer's frames: several pages at once, each a run of frames, PNGs into OUT.
const { chromium } = require('playwright'); const fs = require('fs');
const [,, out = 'frames', from = 0, to = 1800, workers = 4, scale = 1, every = 1] = process.argv;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--font-render-hinting=none'] });
  const all = []; for (let i = +from; i < +to; i += +every) all.push(i);
  const per = Math.ceil(all.length / workers), t0 = Date.now(); let done = 0;
  await Promise.all(Array.from({ length: +workers }, async (_, w) => {
    const mine = all.slice(w * per, (w + 1) * per); if (!mine.length) return;
    const p = await b.newPage({ viewport: { width: Math.round(1080 * scale), height: Math.round(1920 * scale) } });
    p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('PAGE', m.text()); });
    p.on('pageerror', e => console.log('PAGE EXC', e.message));
    await p.goto(`${process.env.TRAILER_URL || 'http://localhost:8300/'}index.html?scale=${scale}`); await p.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
    for (const i of mine) {
      await p.evaluate(i => window.renderFrame(i), i);
      await p.screenshot({ path: `${out}/${String(i).padStart(5, '0')}.png`, type: 'png' });
      if (++done % 100 === 0) console.log(done, 'frames', ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
    await p.close();
  }));
  console.log('rendered', done, 'in', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  await b.close();
})();
