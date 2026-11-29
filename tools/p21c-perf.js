// Phase 21C: performance of Elite trials, Ascended rematches and the Ascendant Light, in Chromium + SwiftShader (software
// WebGL) at 844×390, DPR 2. NOT an iPhone: compare rows with each other, never with a device. The four-island and battle
// comparison against Phase 21B comes from tests/browser-celestial20c.test.js (PERF_OUT) run on both commits under the
// same conditions; this tool measures what 21C adds:
//  - battles: a standard rematch, an Elite battle and an Ascended battle (prismatic edge and motes), at High and on
//    Battery Saver: 3D draw calls, triangles, geometries, textures, page nodes, frame times;
//  - The Two Keys (Ascended): the Stage II transition inside the battle (frames around it, resources after it);
//  - repeated sessions: 12 Ascended battles (The Two Keys among them) and 12 Elite attempts (start, first battle, leave),
//    resources, nodes and heap before and after;
//  - the Ascendant Light on the island against an existing aura, by tier and in the 2D island;
//  - the new menus (Elite box, Ascended tab): time from the call to the sheet being drawn;
//  - a long session: start and end heap and nodes.
// Run: node tools/p21c-perf.js → docs/audit21c/perf.json   Env: PERF21C_OUT=path
const { chromium } = require('playwright'); const serve = require('../tests/server'); const path = require('path'); const fs = require('fs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await serve(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); page.setDefaultTimeout(180000); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const ev = (fn, a) => page.evaluate(fn, a), until = (f, a, t) => page.waitForFunction(f, a, { timeout: t || 60000 });
  const tidy = () => ev(() => { A.UI.closeAll(); document.querySelectorAll('.toast,.dlg').forEach((x) => x.remove()); });
  const cdp = await ctx.newCDPSession(page);
  const heap = async () => { try { await cdp.send('HeapProfiler.collectGarbage'); } catch (e) { /* not available */ } return ev(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null)); };
  const frames = (ms) => ev(async (dur) => { const dts = [], t0 = performance.now(); let p = 0; while (performance.now() - t0 < dur) { const n = await new Promise((r) => requestAnimationFrame(r)); if (p) dts.push(n - p); p = n; } dts.sort((a, b) => a - b); return { p50: +dts[dts.length >> 1].toFixed(1), p95: +dts[Math.floor(dts.length * 0.95)].toFixed(1), max: +dts[dts.length - 1].toFixed(1), n: dts.length }; }, ms);
  const nodes = () => ev(() => document.getElementsByTagName('*').length);
  const c3 = () => ev(() => { const x = A.C3D && A.C3D.stats ? A.C3D.stats() : null; return x ? { calls: x.drawCalls, tris: x.triangles, geos: x.geometries, tex: x.textures, fps: x.c3dFps, target: x.targetFps, dpr: x.pixelRatio } : null; });
  const island = () => ev(() => { const S1 = A.VoxIsland && A.VoxIsland.ready() ? A.VoxIsland.stats() : null; return { calls: S1 && S1.calls, tris: S1 && S1.triangles, geos: S1 && S1.geometries, tex: S1 && S1.textures, nodes: document.getElementsByTagName('*').length, auras: document.querySelectorAll('#objs .c21-aura').length, motes: document.querySelectorAll('#objs .c21-m').length }; });
  const tier = (t) => ev((x) => { const s = A.State.state.settings; s.batterySaver = x === 'saver'; s.quality = x === 'saver' ? 'auto' : x; A.Perf.apply(); }, t);
  await page.goto(srv.url); await until(() => window.A && A.UI && A.UI.screen === 'title');
  await ev(() => { A.Perf.reportSlow = () => {}; A.Perf.autoSaver = false; const s = A.UI.devScenarios.t21cAura.make(); s.settings.sfx = false; s.settings.music = false; s.settings.quality = 'high';
    A.State.state = s; A.State.sanitize(s); A.Perf.apply(); A.State.save(); A.UI.showIsland(true); });
  await until(() => A.VoxIsland && A.VoxIsland.ready(), null, 90000); await sleep(2500); await tidy();
  const out = { note: 'Phase 21C (tools/p21c-perf.js): Chromium + SwiftShader software WebGL, 844×390, DPR 2. Not an iPhone: relative numbers only.', battles: {}, twoKeys: {}, ascSessions: {}, eliteSessions: {}, aura: {}, menus: {}, session: {} };
  const s0 = { heap: await heap(), nodes: await nodes() };
  const backToIsland = async () => { await until(() => A.UI.screen === 'island', null, 30000).catch(() => {}); await sleep(600); await tidy(); };
  const leave = () => ev(() => { const U = A.UI.B; if (!U) return; U.over = true; if (A.State.state.run) A.Rules.abandonRun(A.State.state); A.UI.endBattleStage(); A.UI.B = null; A.UI.showIsland(true); });
  const ready = async () => { await until(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.stage, null, 30000).catch(() => {}); await until(() => A.UI.B && !A.UI.B.busy, null, 30000).catch(() => {}); };
  const team = 'A.State.state.aminas.slice(0, 3).map((a) => a.uid)';
  const startStd = (k) => ev((x) => { const s = A.State.state, R = A.Rules; const c = R.E21.rmCreate(s, x.k, eval(x.team)); if (!c.ok) return false; A.UI.closeAll(); const y = R.E21.rmList(s).find((q) => q.key === x.k);
    A.UI.startBattle({ kind: 'rematch', b: c.b, d: y.d, env: y.env, enc: { spec: R.E21.bossSpec(y.d), battle: 9 }, label: 'Rematch', retreat: { title: 'x', text: 'x', yes: 'x', fn: () => {} }, finish: () => A.UI.leaveBattle() }); return true; }, { k, team });
  const startAsc = (k) => ev((x) => { A.UI.closeAll(); A.UI.e21Rematch(null, 'asc'); const b = document.querySelector('[data-act="c21Asc"][data-key="' + x + '"]'); b.click(); document.querySelector('#pp-go').click(); return true; }, k);
  const startElite = (x) => ev((o) => { const s = A.State.state, R = A.Rules; if (s.run) R.abandonRun(s); const r = R.C21.startElite(s, o.id, o.t, s.aminas.slice(0, o.t === 'duo' ? 2 : 3).map((a) => a.uid)); A.UI.closeAll(); A.UI.nextEncounter(); return r.ok; }, x);
  const enter = () => ev(() => { const b = [...document.querySelectorAll('#modal-root .overlay button')].find((x) => /fight|begin|enter|battle/i.test(x.textContent) && !/back|leave/i.test(x.textContent)); if (b) b.click(); });

  /* ---- 1. one battle of each kind, at High and on Battery Saver ---- */
  for (const t of ['high', 'saver']) { await tier(t); out.battles[t] = {};
    for (const [kind, go] of [['standardRematch', () => startStd('o_forge')], ['elite', async () => { await startElite({ id: 'o_forge', t: 'endure' }); await sleep(800); await enter(); }], ['ascended', () => startAsc('o_forge')]]) {
      await go(); await ready(); await sleep(1500);
      out.battles[t][kind] = Object.assign({ c3: await c3(), nodes: await nodes(), motes: await ev(() => { const w = document.querySelector('.c21-motes'); return w ? getComputedStyle(w).display !== 'none' : false; }) }, { frames: await frames(3000), heap: await heap() });
      await leave(); await backToIsland(); }
    console.log('battles', t, JSON.stringify(out.battles[t])); }
  await tier('high');

  /* ---- 2. the Two Keys (Ascended): the Stage II transition ---- */
  await startAsc('c_threshold'); await ready(); await sleep(1200); const k0 = await c3();
  const tr = await ev(async () => { const U = A.UI.B, b = U.b, D = A.Data, B = A.Rules.Battle; b.foes.forEach((f) => (f.spd = 1)); b.party.forEach((f) => { f.hpMax = 99999; f.hp = 60000; }); b.foes[0].hp = 1; b.foes[0].shield = 0;
    const id = B.legal(b).find((x) => x.ready && D.ABILITIES[x.id].power).id; const dts = []; let p = 0; const t0 = performance.now(); document.querySelector('[data-act="bAbility"][data-id="' + id + '"]').click();
    while (performance.now() - t0 < 6000) { const n = await new Promise((r) => requestAnimationFrame(r)); if (p) dts.push(n - p); p = n; if (b.enemy.stage === 2 && !U.busy && performance.now() - t0 > 1500) break; }
    dts.sort((a, c) => a - c); return { stage: b.enemy.stage, ms: Math.round(performance.now() - t0), p50: +dts[dts.length >> 1].toFixed(1), p95: +dts[Math.floor(dts.length * 0.95)].toFixed(1), max: +dts[dts.length - 1].toFixed(1) }; });
  out.twoKeys = { before: k0, transition: tr, after: await c3(), frames: await frames(2500) }; console.log('twoKeys', JSON.stringify(out.twoKeys)); await leave(); await backToIsland();

  /* ---- 3. repeated Ascended battles and Elite attempts ---- */
  const keys = ['heartwood', 'v_elderroot', 'o_forge', 'c_threshold'];
  { const a0 = { c3: await c3(), nodes: await nodes(), heap: await heap() }, tl = [];
    for (let k = 0; k < 12; k++) { const t0 = Date.now(); await startAsc(keys[k % 4]); await ready(); tl.push(Date.now() - t0); await sleep(400);
      await ev(() => { const U = A.UI.B; U.b.foes.forEach((f) => (f.hp = 0)); U.b.enemy.hp = 0; U.b.over = true; U.b.result = 'win'; U.over = true; U.ctx.finish(U); }); await until(() => !!document.querySelector('#c21-back'), null, 20000).catch(() => {}); await sleep(300);
      await ev(() => document.querySelector('#c21-back').click()); await backToIsland(); }
    await sleep(1500); out.ascSessions = { n: 12, loadMs: { median: tl.slice().sort((a, b) => a - b)[6], max: Math.max(...tl) }, before: a0, after: { c3: await c3(), nodes: await nodes(), heap: await heap() } }; console.log('ascSessions', JSON.stringify(out.ascSessions)); }
  { const e0 = { c3: await c3(), nodes: await nodes(), heap: await heap() }, tl = [];
    for (let k = 0; k < 12; k++) { const t0 = Date.now(); await startElite({ id: keys[k % 4], t: ['duo', 'endure', 'tactic'][k % 3] }); await sleep(600); await enter(); await ready(); tl.push(Date.now() - t0); await sleep(300); await leave(); await backToIsland(); }
    out.eliteSessions = { n: 12, loadMs: { median: tl.slice().sort((a, b) => a - b)[6], max: Math.max(...tl) }, before: e0, after: { c3: await c3(), nodes: await nodes(), heap: await heap() } }; console.log('eliteSessions', JSON.stringify(out.eliteSessions)); }

  // a second round of 12 Ascended battles: does memory keep climbing, or settle?
  { const tl = []; for (let k = 0; k < 12; k++) { await startAsc(keys[k % 4]); await ready(); await sleep(300); await ev(() => { const U = A.UI.B; U.b.foes.forEach((f) => (f.hp = 0)); U.b.enemy.hp = 0; U.b.over = true; U.b.result = 'win'; U.over = true; U.ctx.finish(U); });
      await until(() => !!document.querySelector('#c21-back'), null, 20000).catch(() => {}); await sleep(300); await ev(() => document.querySelector('#c21-back').click()); await backToIsland(); if (k === 5) tl.push(await heap()); }
    await sleep(1500); out.ascSessions.round2 = { heapAfter6: tl[0], after: { c3: await c3(), nodes: await nodes(), heap: await heap() } }; console.log('ascSessions round 2', JSON.stringify(out.ascSessions.round2)); }

  /* ---- 4. the Ascendant Light on the island ---- */
  const wear = (a) => ev((x) => { const s = A.State.state; s.aminas.forEach((m) => delete m.cos); const el = document.querySelector('#objs .creature'), m = el && s.aminas.find((q) => String(q.uid) === el.dataset.cr); // a creature drawn on this island
    if (x && m) { m.m21 = Object.assign({ r: 11, x: 0, s: 0, t: 0 }, m.m21, { r: Math.max(11, (m.m21 || {}).r | 0) }); A.Rules.M21.rec(s).own[x] = A.Rules.M21.rec(s).own[x] || Date.now(); m.cos = { aura: x }; } A.UI.showIsland(true); }, a);
  for (const t of ['high', 'balanced', 'saver']) { await tier(t); const row = {}; await wear(null); await until(() => A.VoxIsland.ready(), null, 60000).catch(() => {}); await sleep(2000);
    for (const a of [null, 'aura_celestial', 'aura_ascendant']) { await wear(a); await until(() => A.VoxIsland.ready(), null, 60000).catch(() => {}); await sleep(1500); await tidy(); await ev(() => A.UI.focusFoot(12, 14, 2, 2, 0)); await sleep(1000);
      row[a || 'none'] = Object.assign(await island(), { idle: await frames(2500), heap: await heap() }); }
    out.aura[t] = row; console.log('aura', t, JSON.stringify(row)); }
  await tier('high'); await ev(() => { A.State.state.settings.island3d = false; A.Perf.apply(); });
  { const row = {}; for (const a of [null, 'aura_ascendant']) { await wear(a); await sleep(2000); await tidy(); row[a || 'none'] = Object.assign(await island(), { idle: await frames(2500), heap: await heap() }); } out.aura.twoD = row; console.log('aura 2D', JSON.stringify(row)); }
  await ev(() => { A.State.state.settings.island3d = true; A.Perf.apply(); }); await wear('aura_ascendant'); await until(() => A.VoxIsland.ready(), null, 60000).catch(() => {}); await sleep(1500); await tidy();

  /* ---- 5. the new menus ---- */
  const timeIt = (f) => ev(async (src) => { const fn = new Function(src); const t0 = performance.now(); fn(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const ms = performance.now() - t0; A.UI.closeAll(); return +ms.toFixed(1); }, f);
  for (const [k, f] of [['dungeonWithElite', "A.UI.dungeons(null, 'heartwood')"], ['ascendedTab', "A.UI.e21Rematch(null, 'asc')"], ['standardRematches', "A.UI.e21Rematch(null, 'std')"], ['trialsWithElite', "A.UI.e21Trials(null, 'starter')"], ['hub', 'A.UI.endgame()'], ['starlightShop', "A.UI.mastery('shop')"]]) {
    const v = []; for (let i = 0; i < 5; i++) v.push(await timeIt(f)); v.sort((a, b) => a - b); out.menus[k] = { medianMs: v[2], maxMs: v[4] }; }
  console.log('menus', JSON.stringify(out.menus));
  out.session = { start: s0, end: { heap: await heap(), nodes: await nodes() }, errors }; console.log('session', JSON.stringify(out.session));
  fs.mkdirSync(path.join(__dirname, '../docs/audit21c'), { recursive: true });
  fs.writeFileSync(process.env.PERF21C_OUT || path.join(__dirname, '../docs/audit21c/perf.json'), JSON.stringify(out, null, 1)); await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
