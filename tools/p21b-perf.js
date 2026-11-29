// Phase 21B: performance of the endgame features in Chromium + SwiftShader (software WebGL) at 844×390, DPR 2. NOT an
// iPhone: compare rows with each other, never with a device. The four-island and battle comparison against Phase 21A
// comes from tests/browser-celestial20c.test.js (PERF_OUT) run on both commits under the same conditions; this tool
// measures what 21B adds:
//  - island companion auras: the island with no aura, with two Aminas wearing one, per quality tier, and the 2D island
//    (draw calls, triangles, page nodes, frame times while idle and while the camera moves, JS heap);
//  - the endgame menus: time from the call to the sheet being drawn (hub, trials, dungeon with trials, rematches);
//  - repeated rematches (12, The Two Keys among them) and repeated trial attempts (12: start, battle, leave) through the
//    battle screen: 3D battle resources (geometries, textures), page nodes and heap before and after;
//  - island transitions with auras worn (16 trips): geometries, textures, nodes;
//  - a long session: the above in sequence, heap and nodes at the start and the end.
// Run: node tools/p21b-perf.js → docs/audit21b/perf.json   Env: PERF21B_OUT=path
const { chromium } = require('playwright'); const serve = require('../tests/server'); const path = require('path'); const fs = require('fs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await serve(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); page.setDefaultTimeout(180000); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const ev = (fn, a) => page.evaluate(fn, a), until = (f, a, t) => page.waitForFunction(f, a, { timeout: t || 60000 });
  const tidy = () => ev(() => { A.UI.closeAll(); document.querySelectorAll('.toast,.dlg').forEach((x) => x.remove()); });
  const cdp = await ctx.newCDPSession(page); // heap readings follow a forced garbage collection, so they compare live memory
  const heap = async () => { try { await cdp.send('HeapProfiler.collectGarbage'); } catch (e) { /* not available */ } return ev(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null)); };
  const frames = (ms) => ev(async (dur) => { const dts = [], t0 = performance.now(); let p = 0; while (performance.now() - t0 < dur) { const n = await new Promise((r) => requestAnimationFrame(r)); if (p) dts.push(n - p); p = n; } dts.sort((a, b) => a - b); return { p50: +dts[dts.length >> 1].toFixed(1), p95: +dts[Math.floor(dts.length * 0.95)].toFixed(1), n: dts.length }; }, ms);
  const cam = () => ev(async () => { const dts = []; let p = 0; for (let k = 0; k < 6; k++) { A.UI.focusFoot(6 + k * 4, 8 + (k % 2) * 14, 2, 2, 0.8); const t0 = performance.now(); while (performance.now() - t0 < 300) { const n = await new Promise((r) => requestAnimationFrame(r)); if (p) dts.push(n - p); p = n; } } dts.sort((a, b) => a - b); return { p50: +dts[dts.length >> 1].toFixed(1), p95: +dts[Math.floor(dts.length * 0.95)].toFixed(1) }; });
  const island = () => ev(() => { const S1 = A.VoxIsland && A.VoxIsland.ready() ? A.VoxIsland.stats() : null; return { calls: S1 && S1.calls, tris: S1 && S1.triangles, geos: S1 && S1.geometries, tex: S1 && S1.textures, nodes: document.getElementsByTagName('*').length, auras: document.querySelectorAll('#objs .c21-aura').length, motes: document.querySelectorAll('#objs .c21-m').length }; });
  await page.goto(srv.url); await until(() => window.A && A.UI && A.UI.screen === 'title');
  await ev(() => { A.Perf.reportSlow = () => {}; A.Perf.autoSaver = false; const s = A.UI.devScenarios.t21bAura.make(); s.settings.sfx = false; s.settings.music = false; s.settings.quality = 'high'; Object.keys(s.m21.own).length; // keep the shop items of t21aShop's save
    Object.assign(s.e21 = s.e21 || {}, { done: {}, tries: {}, rm: {}, titles: {} }); s.aminas.forEach((a) => { if (a.lv >= 60 && !a.m21) a.m21 = { r: 6, x: 0, s: 0, t: 0 }; });
    A.State.state = s; A.State.sanitize(s); A.Perf.apply(); A.State.save(); A.UI.showIsland(true); });
  await until(() => A.VoxIsland && A.VoxIsland.ready(), null, 90000); await sleep(2500); await tidy();
  const out = { note: 'Phase 21B (tools/p21b-perf.js): Chromium + SwiftShader software WebGL, 844×390, DPR 2. Not an iPhone: relative numbers only.', aura: {}, menus: {}, rematches: {}, trials: {}, transitions: {}, session: {} };
  const s0 = { heap: await heap(), nodes: await ev(() => document.getElementsByTagName('*').length) };

  /* ---- 1. island companion auras ---- */
  const wear = (on) => ev((x) => { const s = A.State.state; if (x) { s.aminas[2].cos = { aura: 'aura_celestial', hue: 'hue_gilded' }; s.aminas[1].cos = { aura: 'aura_void' }; } else s.aminas.forEach((a) => delete a.cos); A.UI.showIsland(true); }, on);
  for (const tier of ['high', 'balanced', 'saver']) {
    await ev((t) => { const s = A.State.state.settings; s.batterySaver = t === 'saver'; s.quality = t === 'saver' ? 'auto' : t; A.Perf.apply(); }, tier);
    const row = {}; await wear(false); await until(() => A.VoxIsland.ready(), null, 60000).catch(() => {}); await sleep(2500); // settle at this tier first
    for (const on of (process.env.REV ? [true, false] : [false, true])) { await wear(on); await until(() => A.VoxIsland.ready(), null, 60000).catch(() => {}); await sleep(1500); await tidy();
      await ev(() => A.UI.focusFoot(12, 14, 2, 2, 0)); await sleep(1200); // the same view for every reading (the camera test below pans it)
      row[on ? 'withAuras' : 'without'] = Object.assign(await island(), { idle: await frames(2500), cam: await cam(), heap: await heap() }); }
    out.aura[tier] = row; console.log('aura', tier, JSON.stringify(row));
  }
  await ev(() => { const s = A.State.state.settings; s.batterySaver = false; s.quality = 'high'; s.island3d = false; A.Perf.apply(); });
  const flat = {}; for (const on of [false, true]) { await wear(on); await sleep(2000); await tidy(); flat[on ? 'withAuras' : 'without'] = Object.assign(await island(), { idle: await frames(2500), heap: await heap() }); }
  out.aura.twoD = flat; console.log('aura 2D', JSON.stringify(flat));
  await ev(() => { A.State.state.settings.island3d = true; A.Perf.apply(); }); await wear(true); await until(() => A.VoxIsland.ready(), null, 60000).catch(() => {}); await sleep(1500); await tidy();

  /* ---- 2. endgame menus: call → drawn ---- */
  const timeIt = (f) => ev(async (src) => { const fn = new Function(src); const t0 = performance.now(); fn(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const ms = performance.now() - t0; A.UI.closeAll(); return +ms.toFixed(1); }, f);
  for (const [k, f] of [['hub', 'A.UI.endgame()'], ['trials', "A.UI.e21Trials(null, 'celestial')"], ['dungeonWithTrials', "A.UI.dungeons(null, 'c_lens')"], ['rematches', 'A.UI.e21Rematch()'], ['achievements', 'A.UI.e21Ach()'], ['starlightShop', "A.UI.mastery('shop')"]]) {
    const v = []; for (let i = 0; i < 5; i++) v.push(await timeIt(f)); v.sort((a, b) => a - b); out.menus[k] = { medianMs: v[2], maxMs: v[4] }; }
  console.log('menus', JSON.stringify(out.menus));

  /* ---- 3. repeated rematches through the battle screen ---- */
  const c3 = () => ev(() => (A.C3D && A.C3D.stats ? A.C3D.stats() : null));
  const startRm = (key) => ev((k) => { const s = A.State.state, R = A.Rules; const c = R.E21.rmCreate(s, k, s.aminas.slice(0, 3).map((a) => a.uid)); if (!c.ok) return false;
    A.UI.closeAll(); const x = R.E21.rmList(s).find((y) => y.key === k); A.UI.startBattle({ kind: 'rematch', b: c.b, d: x.d, env: x.env, enc: { spec: R.E21.bossSpec(x.d), battle: 9 }, label: 'Rematch', retreat: { title: 'x', text: 'x', yes: 'x', fn: () => {} }, finish: (U) => { R.E21.rm.resolve(A.State.state, U.b); A.UI.leaveBattle(); } }); return true; }, key);
  const finishNow = () => ev(() => { const U = A.UI.B; if (!U) return; U.b.foes.forEach((f) => (f.hp = 0)); U.b.enemy.hp = 0; U.b.over = true; U.b.result = 'win'; U.over = true; U.ctx.finish(U); });
  const backToIsland = async () => { await until(() => A.UI.screen === 'island', null, 30000).catch(() => {}); await sleep(600); await tidy(); };
  const r0 = { c3: await c3(), nodes: await ev(() => document.getElementsByTagName('*').length), heap: await heap() }; const tl = [];
  const keys = ['heartwood', 'v_elderroot', 'o_forge', 'c_threshold'];
  for (let k = 0; k < 12; k++) { const t0 = Date.now(); await startRm(keys[k % 4]); await until(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.stage, null, 30000).catch(() => {}); await until(() => A.UI.B && !A.UI.B.busy, null, 30000).catch(() => {}); tl.push(Date.now() - t0); await sleep(400); await finishNow(); await backToIsland(); }
  const r1 = { c3: await c3(), nodes: await ev(() => document.getElementsByTagName('*').length), heap: await heap() };
  out.rematches = { n: 12, loadMs: { median: tl.slice().sort((a, b) => a - b)[6], max: Math.max(...tl) }, before: r0, after: r1 }; console.log('rematches', JSON.stringify(out.rematches));

  /* ---- 4. repeated trial attempts: start, first battle, leave ---- */
  const t0b = { c3: await c3(), nodes: await ev(() => document.getElementsByTagName('*').length), heap: await heap() }; const tt = [];
  const ids = ['c_lens', 'heartwood', 'o_forge', 'v_glow'];
  for (let k = 0; k < 12; k++) { const t0 = Date.now(); await ev((x) => { const s = A.State.state, R = A.Rules; if (s.run) R.abandonRun(s); const r = R.E21.start(s, x.id, x.t, s.aminas.slice(0, x.t === 'duo' ? 2 : 3).map((a) => a.uid)); A.UI.closeAll(); A.UI.startBattle(); return r.ok; }, { id: ids[k % 4], t: ['duo', 'endure', 'tactic'][k % 3] });
    await until(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.stage, null, 30000).catch(() => {}); await until(() => A.UI.B && !A.UI.B.busy, null, 30000).catch(() => {}); tt.push(Date.now() - t0); await sleep(300);
    await ev(() => { const U = A.UI.B; U.over = true; A.Rules.abandonRun(A.State.state); A.UI.endBattleStage(); A.UI.B = null; A.UI.showIsland(true); }); await backToIsland(); }
  const t1b = { c3: await c3(), nodes: await ev(() => document.getElementsByTagName('*').length), heap: await heap() };
  out.trials = { n: 12, loadMs: { median: tt.slice().sort((a, b) => a - b)[6], max: Math.max(...tt) }, before: t0b, after: t1b }; console.log('trials', JSON.stringify(out.trials));

  /* ---- 5. island transitions with auras worn ---- */
  await until(() => A.VoxIsland.ready(), null, 60000).catch(() => {}); await sleep(800);
  const x0 = await island(); const tx = Date.now(); let x1r = null;
  // round 1 visits each island (their models enter the 21A model cache once); rounds 2–4 must add nothing
  for (let k = 0; k < 4; k++) { for (const iid of ['starter', 'verdant', 'obsidian', 'celestial']) { await ev((i) => A.UI.travelTo(i), iid); await until(() => A.VoxIsland.ready(), null, 60000).catch(() => {}); await sleep(300); } if (k === 0) { await sleep(900); await tidy(); x1r = Object.assign(await island(), { heap: await heap() }); } }
  await sleep(900); await tidy(); const x1 = Object.assign(await island(), { heap: await heap() });
  out.transitions = { trips: 16, msPerTrip: Math.round((Date.now() - tx) / 16), before: x0, afterRound1: x1r, afterRound4: x1 }; console.log('transitions', JSON.stringify(out.transitions));
  out.session = { start: s0, end: { heap: await heap(), nodes: await ev(() => document.getElementsByTagName('*').length) }, errors };
  console.log('session', JSON.stringify(out.session));
  fs.mkdirSync(path.join(__dirname, '../docs/audit21b'), { recursive: true });
  fs.writeFileSync(process.env.PERF21B_OUT || path.join(__dirname, '../docs/audit21b/perf.json'), JSON.stringify(out, null, 1)); await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
