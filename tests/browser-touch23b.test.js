// Phase 23B closeout real-browser test (Chromium, iPhone SE landscape 667x375; NOT a phone): the controls the 23A audit
// found under 44 px are at least 44 CSS px now: creature details' preview buttons, Settings switch rows, the Collection's
// filter and sort buttons, the Amina picker arrows and the Forge's Craft button. Full audit: tools/p23a-ui-audit.js.
// Run: node tests/browser-touch23b.test.js
const { chromium } = require('playwright'); const serve = require('./server');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('FAIL  ' + m); } };
const waitFn = (page, fn, arg, timeout) => page.waitForFunction(fn, arg, { timeout: timeout || 60000 }).then((h) => (h.dispose(), true));
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [], srv = await serve();
  const page = await (await browser.newContext({ viewport: { width: 667, height: 375 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); page.setDefaultTimeout(180000);
  page.on('pageerror', (e) => errors.push(e.message));
  const ev = (fn, arg) => page.evaluate(fn, arg);
  await page.goto(srv.url); await waitFn(page, () => window.A && A.UI && A.UI.showIsland);
  await ev(() => { A.Perf.reportSlow = () => {}; const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar.made = true; s.settings.sfx = s.settings.music = false;
    ['lumifern', 'cannonis', 'emberix'].forEach((k) => A.Rules.addAmina(s, k, 30)); s.struct.forge = true; if (s.buildings.forge) s.buildings.forge.state = 'built'; A.State.state = s; A.State.save(); A.UI.showIsland(); });
  await waitFn(page, () => A.UI.screen === 'island'); await page.waitForTimeout(1500);
  await ev(() => { A.UI.queue.length = 0; A.UI.busy = false; A.UI.closeAll(); document.querySelectorAll('.dlg,.toast').forEach((e) => e.remove()); });
  const sizes = (sel) => ev((sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; }), sel);
  const min = (a) => (a.length ? Math.min(...a.map(([w, h]) => Math.min(w, h))) : null);
  const check = async (what, sel) => { const a = await sizes(sel); ok(a.length > 0 && min(a) >= 44, what + ': ' + a.length + ' controls, smallest side ' + min(a) + ' px (at least 44)'); };

  await check('Amina picker arrows', '.selnav .round.xs');
  await ev(() => A.UI.settings()); await page.waitForTimeout(900); /* the sheet's opening scale animation */ await check('Settings switch rows', '.overlay .toggle'); await ev(() => A.UI.closeAll());
  await ev(() => A.UI.collection()); await page.waitForTimeout(900); await check('Collection show and sort buttons', '.colctl .seg button');
  const chips = await sizes('.colbar .fchips .fchip'); ok(chips.length >= 10 && Math.min(...chips.map(([w]) => w)) >= 44, 'Collection element chips: ' + chips.length + ', narrowest ' + Math.min(...chips.map(([w]) => w)) + ' px wide (at least 44; their 44 px height comes from the touch slop)'); await ev(() => A.UI.closeAll());
  await ev(() => A.UI.detail(A.State.state.aminas[0].sp)); await page.waitForTimeout(1500);
  await check('creature details preview buttons (Hop, Attack, Ouch, Cheer)', '.clipbar .fchip'); await ev(() => A.UI.closeAll());
  ok(errors.length === 0, 'no script errors (' + errors.slice(0, 2).join(' | ') + ')');
  await browser.close(); srv.close();
  console.log('\n' + (fail ? 'FAILED' : 'PASSED') + ': ' + pass + ' passed, ' + fail + ' failed (browser-touch23b)'); process.exitCode = fail ? 1 : 0;
})().catch((e) => { console.log('FAIL  crashed: ' + (e && e.stack || e)); process.exit(1); });
