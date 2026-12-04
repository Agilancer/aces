const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); await p.goto((process.env.TRAILER_URL || 'http://localhost:8300/') + 'index.html'); await p.waitForFunction(() => window.READY === true);
  const c = await p.evaluate(() => window.cues()); require('fs').writeFileSync(process.argv[2], JSON.stringify(c, null, 0)); console.log(c.length, 'cues'); await b.close(); })();
