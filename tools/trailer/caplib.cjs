// Deterministic frame capture of the live game: Playwright's fake clock drives timers; every CSS animation/transition
// is paused and seeked to (virtual now - when it was first seen), so each frame is exactly 1/30 s apart.
const { chromium } = require('playwright');
const FPS = 30, DT = 1000 / FPS;
async function launch() { return chromium.launch({ args: ['--font-render-hinting=none', '--disable-gpu-vsync'] }); }
async function openGame(browser, url, { dsf = 2, w = 540, h = 960, setup } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') console.log('PAGE ERR', m.text()); });
  page.on('pageerror', e => console.log('PAGE EXC', e.message));
  await page.clock.install();
  await page.addInitScript(() => {
    window.__vt = 0; const seen = new WeakMap();
    window.__sync = (vt) => {
      window.__vt = vt;
      for (const a of document.getAnimations()) {
        let b = seen.get(a);
        if (b == null) { b = vt; seen.set(a, b); }
        try { a.pause(); a.currentTime = Math.max(0, vt - b); } catch (e) {}
      }
    };
    try { localStorage.setItem('aces_of_the_hollow_v1', JSON.stringify({ run: null, meta: { wins: 0, best: 0, mute: true, tips: { lay: 1, undo: 1, foe: 1, fsk: 1, skill: 1 } } })); } catch (e) {}
  });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: 0 });
  if (setup) await setup(page);
  await page.goto(url, { waitUntil: 'networkidle' });
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 0 });
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 50);   // the page clock moves only when runFor moves it
  return { ctx, page, cdp, vt: 0 };
}
/** Advance virtual time by ms without capturing (in frame steps so animations stay in step). */
async function advance(S, ms) {
  const n = Math.round(ms / DT);
  for (let i = 0; i < n; i++) { await S.page.clock.runFor(DT); S.vt += DT; await S.page.evaluate(v => window.__sync(v), S.vt); }
}
/** Capture n frames to dir/prefix_%05d.jpg (or png), advancing 1/30 s before each. */
async function frames(S, n, dir, start, { type = 'jpeg', quality = 92, each } = {}) {
  for (let i = 0; i < n; i++) {
    if (each) await each(i);
    await S.page.clock.runFor(DT); S.vt += DT;
    await S.page.evaluate(v => window.__sync(v), S.vt);
    const f = `${dir}/${String(start + i).padStart(5, '0')}.${type === 'png' ? 'png' : 'jpg'}`;
    await S.page.screenshot({ path: f, type, ...(type === 'jpeg' ? { quality } : {}), animations: 'allow', caret: 'initial' });
  }
  return start + n;
}
module.exports = { launch, openGame, advance, frames, FPS, DT };
/** Serve HD cards (tools/cardkit export at 3x) in place of the game's. */
async function hdCards(page) {
  const fs = require('fs'), path = require('path');
  await page.route('**/assets/cards/**', route => {
    const u = new URL(route.request().url()); const rel = u.pathname.split('/assets/cards/')[1];
    const f = path.join(process.cwd(), 'hdcards', rel);   // the work folder's HD export of the deck
    if (fs.existsSync(f)) route.fulfill({ path: f, contentType: 'image/webp' }); else route.continue();
  });
}
async function shot(S, file) { await S.page.screenshot({ path: file, type: 'jpeg', quality: 90 }); }
async function clickSel(S, sel) { const b = await S.page.locator(sel).first().boundingBox(); await S.page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }
module.exports.hdCards = hdCards; module.exports.shot = shot; module.exports.clickSel = clickSel;
