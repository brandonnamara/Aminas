// Phase 20D: screenshots of the Celestial Crown's polish (whole island; the observatory before and after the ending).
// Chromium + software WebGL. Run: node tools/p20d-crown-shots.js [outDir]
const { chromium } = require('playwright'); const serve = require('../tests/server'); const path = require('path');
(async () => { const srv = await serve(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const shoot = async (name, n, done, focus) => { const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); page.on('pageerror', (e) => console.log('ERR', e.message));
    await page.goto(srv.url); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
    await page.evaluate((o) => { const s = A.State.newGame(), R = A.Rules, D = A.Data; s.phase = 'play'; s.introDone = true; s.avatar = { made: true, name: 'R', look: null }; s.starter = 'lumifern'; A.Perf.reportSlow = () => {}; A.Perf.autoSaver = false; R.addAmina(s, 'lumifern', 50);
      ['verdant', 'obsidian'].forEach((k) => { s.islands[k] = { unlocked: true, obstacles: {}, by: 'boss' }; }); D.CAMPAIGN.obsidian.dungeons.concat(D.CAMPAIGN.celestial.dungeons.slice(0, o.n)).forEach((id) => { s.dungeon[id] = { clears: 1, next: 0 }; });
      s.campaign.bosses = { starter: true, verdant: true, obsidian: true }; s.story.scenes = { c_arrival: 1 }; if (o.done) { s.campaign.bosses.celestial = true; s.c20 = { seen: {}, done: Date.now(), mastery: 'eligible' }; }
      s.currentIsland = 'celestial'; A.State.state = s; A.State.sanitize(s); s.currentIsland = 'celestial'; R.drain(); A.State.save(); A.UI.showIsland(true); }, { n, done });
    await page.waitForFunction(() => A.VoxIsland.ready(), null, { timeout: 90000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 2500));
    await page.evaluate(() => { A.UI.closeAll(); document.querySelectorAll('.toast,.qcard,.dlg').forEach((t) => t.remove()); });
    if (focus) { await page.evaluate((f) => { const o = A.Rules.C20.site(f[0]); A.UI.focusFoot(o.x, o.y, o.w, o.h, f[1]); }, focus); await new Promise((r) => setTimeout(r, 1800)); }
    await page.screenshot({ path: path.join((process.argv[2] || '/tmp/sh20d'), name + '.jpg'), type: 'jpeg', quality: 85 }); await page.context().close(); };
  await shoot('crown-whole', 5, false, null);
  await shoot('crown-observatory', 9, false, ['observatory', 1.4]);
  await shoot('crown-observatory-done', 10, true, ['observatory', 1.4]);
  await browser.close(); srv.close(); })();
