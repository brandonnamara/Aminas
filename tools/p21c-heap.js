// Phase 21C: does memory keep climbing over repeated Ascended battles? 30 Ascended battles (three rounds of 10) and 10
// standard rematches through the battle screen, a forced garbage collection before each reading. Chromium + SwiftShader;
// not an iPhone. Run: node tools/p21c-heap.js
const { chromium } = require('playwright'); const serve = require('../tests/server'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => { const srv = await serve(); const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
 const ctx = await br.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); page.setDefaultTimeout(120000); await page.goto(srv.url); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
 const cdp = await ctx.newCDPSession(page); const ev = (f, a) => page.evaluate(f, a);
 const probe = async () => { await cdp.send('HeapProfiler.collectGarbage'); return ev(() => ({ heap: Math.round(performance.memory.usedJSHeapSize / 1048576), q: A.Rules.q.length, lis: A.Rules.listeners.length, save: JSON.stringify(A.State.state).length, ls: (localStorage.getItem(Object.keys(localStorage)[0]) || '').length, perf: A.Perf && A.Perf.samples ? A.Perf.samples.length : null })); };
 await ev(() => { A.Perf.reportSlow = () => {}; const s = A.UI.devScenarios.t21cAura.make(); s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.sanitize(s); A.State.save(); A.UI.showIsland(true); }); await sleep(5000);
 console.log('start', JSON.stringify(await probe()));
 for (let r = 0; r < 3; r++) { for (let k = 0; k < 10; k++) { await ev((key) => { A.UI.closeAll(); A.UI.e21Rematch(null, 'asc'); document.querySelector('[data-act="c21Asc"][data-key="' + key + '"]').click(); document.querySelector('#pp-go').click(); }, ['heartwood', 'o_forge'][k % 2]);
     await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && !A.UI.B.busy); await sleep(300); await ev(() => { const U = A.UI.B; U.b.foes.forEach((f) => (f.hp = 0)); U.b.enemy.hp = 0; U.b.over = true; U.b.result = 'win'; U.over = true; U.ctx.finish(U); });
     await page.waitForFunction(() => !!document.querySelector('#c21-back')); await ev(() => document.querySelector('#c21-back').click()); await page.waitForFunction(() => A.UI.screen === 'island'); await sleep(500); }
   console.log('after', (r + 1) * 10, JSON.stringify(await probe())); }
 // the same with standard (21B) rematches
 for (let k = 0; k < 10; k++) { await ev(() => { const s = A.State.state, R = A.Rules; const c = R.E21.rmCreate(s, 'o_forge', s.aminas.slice(0, 3).map((a) => a.uid)); A.UI.closeAll(); const y = R.E21.rmList(s).find((q) => q.key === 'o_forge');
     A.UI.startBattle({ kind: 'rematch', b: c.b, d: y.d, env: y.env, enc: { spec: R.E21.bossSpec(y.d), battle: 9 }, label: 'Rematch', retreat: { title: 'x', text: 'x', yes: 'x', fn: () => {} }, finish: () => A.UI.leaveBattle() }); });
   await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && !A.UI.B.busy); await sleep(300); await ev(() => { const U = A.UI.B; U.b.foes.forEach((f) => (f.hp = 0)); U.b.enemy.hp = 0; U.b.over = true; U.b.result = 'win'; U.over = true; U.ctx.finish(U); }); await page.waitForFunction(() => A.UI.screen === 'island'); await sleep(500); }
 console.log('after 10 standard', JSON.stringify(await probe()));
 await br.close(); srv.close(); })();
