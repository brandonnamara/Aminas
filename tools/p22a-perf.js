// Phase 22A: loading, offline-cache and 3D figures, Phase 21C against the Phase 22A release build, in Chromium with
// software WebGL (SwiftShader) on localhost. NOT an iPhone, and localhost has no real network: three.js from the CDN
// (21C) goes through this machine's proxy, so 21C's cold load includes a real internet fetch; 22A's never does.
//   node tools/p22a-perf.js <21C worktree> → docs/audit22a/perf.json
// Per build, in a fresh browser profile: cold load (nothing cached) to the title screen and to the 3D island; warm load
// (HTTP cache; for 22A the offline copy) the same; for 22A the time to prepare offline play, the storage it takes
// (navigator.storage.estimate) and the bytes the page downloaded; then 10 island transitions (Sunlit → Verdant →
// Obsidian → Celestial …): draw calls, triangles, geometries, textures, JS heap and page nodes before and after.
'use strict';
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W21 = path.resolve(process.argv[2] || '/tmp/w21c'), ROOT = path.join(__dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'p22perf-'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
const { requestPath, resolveFile, refuse, listenLoopback } = require('../tests/safe-path'); // 127.0.0.1 only; 400/404 for unsafe requests (Stage 10B)
function serve(root) { let bytes = 0; const s = http.createServer((q, r) => { const p = requestPath(q.url); if (p === null) { refuse(r, { status: 400 }); return; } const x = resolveFile(root, p), f = x.file;
  if (x.status !== 200) { r.writeHead(404); return r.end(); } const b = fs.readFileSync(f); bytes += b.length;
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': p === '/sw.js' ? 'no-cache' : 'max-age=3600' }); r.end(b); });
  return listenLoopback(s).then((url) => ({ url, bytes: () => bytes, reset: () => (bytes = 0), close: () => s.close() })); }
(async () => {
  cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js'), '--out', path.join(TMP, 'rel')], { stdio: 'ignore' });
  const builds = [['21C (c88399f, dev build, three.js from the CDN)', W21, false], ['22A release (three.js local, offline copy)', path.join(TMP, 'rel'), true]];
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const out = { note: 'Chromium + SwiftShader on localhost; not an iPhone. 21C fetches three.js from cdn.jsdelivr.net through this machine\'s proxy; 22A from its own folder.', builds: {} };
  for (const [label, root, sw] of builds) {
    const srv = await serve(root), dir = fs.mkdtempSync(path.join(TMP, 'prof-'));
    const ctx = await chromium.launchPersistentContext(dir, { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
    const page = ctx.pages()[0] || await ctx.newPage(); page.setDefaultTimeout(180000); const cdp = await ctx.newCDPSession(page); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    const ev = (f, a) => page.evaluate(f, a);
    const heap = async () => { try { await cdp.send('HeapProfiler.collectGarbage'); } catch (e) { /* none */ } return ev(() => +(performance.memory.usedJSHeapSize / 1048576).toFixed(1)); };
    const mkSave = () => ev(() => { const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'Rowan', look: null }; ['lumifern', 'cannonis', 'emberix'].forEach((k) => A.Rules.addAmina(s, k, 20)); ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: 1, state: 'built' }); });
      ['verdant', 'obsidian', 'celestial'].forEach((k) => { s.islands[k] = { unlocked: true, obstacles: {}, unlockedAt: Date.now(), by: 'boss' }; }); s.settings.sfx = s.settings.music = false; s.settings.quality = 'high'; A.State.state = s; A.State.save(); });
    const load = async (first) => { srv.reset(); const t0 = Date.now(); await page.goto(srv.url, { waitUntil: 'load' }); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title'); const title = Date.now() - t0;
      if (first) await mkSave(); await ev(() => { A.Perf.reportSlow = () => {}; A.Perf.autoSaver = false; A.UI.showIsland(true); });
      await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 180000 }); const island = Date.now() - t0; return { titleMs: title, island3dMs: island, servedKB: Math.round(srv.bytes() / 1024) }; };
    const row = { cold: await load(true) };
    if (sw) { const t0 = Date.now(); await page.waitForFunction(() => A.Offline && (A.Offline.state === 'ready' || A.Offline.state === 'failed'), null, { timeout: 300000 });
      row.offlinePrep = { state: await ev(() => A.Offline.state), msAfterIsland: Date.now() - t0, servedKBTotal: Math.round(srv.bytes() / 1024) };
      row.storage = await ev(async () => { const e = await navigator.storage.estimate(); return { usageMB: +(e.usage / 1048576).toFixed(1), quotaMB: Math.round(e.quota / 1048576) }; }); }
    await sleep(1000); row.warm = await load(false);
    if (sw) row.warm.controlled = await ev(() => !!navigator.serviceWorker.controller);
    // ten island transitions
    const isl = ['verdant', 'obsidian', 'celestial', 'starter'];
    const snap = async () => Object.assign(await ev(() => { const s = A.VoxIsland.stats(); return { calls: s.calls, tris: s.triangles, geos: s.geometries, tex: s.textures, nodes: document.getElementsByTagName('*').length }; }), { heap: await heap() });
    row.transitions = { before: await snap(), ms: [] };
    for (let k = 0; k < 10; k++) { const t0 = Date.now(); await ev((i) => { A.UI.closeAll(); A.World.travel ? A.World.travel(A.State.state, i) : (A.State.state.currentIsland = i); A.UI.showIsland(true); }, isl[k % 4]);
      await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 120000 }).catch(() => {}); row.transitions.ms.push(Date.now() - t0); await sleep(300); }
    await ev(() => { A.State.state.currentIsland = 'starter'; A.UI.showIsland(true); }); await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 120000 }).catch(() => {}); await sleep(800);
    row.transitions.after = await snap(); const ms = row.transitions.ms.slice().sort((a, b) => a - b); row.transitions.medianMs = ms[5]; row.transitions.maxMs = ms[9];
    row.errors = errors; out.builds[label] = row; console.log(label, JSON.stringify(row));
    await ctx.close(); srv.close();
  }
  await browser.close(); fs.mkdirSync(path.join(ROOT, 'docs/audit22a'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'docs/audit22a/perf.json'), JSON.stringify(out, null, 1)); fs.rmSync(TMP, { recursive: true, force: true });
})().catch((e) => { console.error(e); process.exit(1); });
