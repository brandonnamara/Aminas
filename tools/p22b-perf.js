// Phase 22B: download, storage, loading and 3D figures, the Phase 22A release build against the Phase 22B release build,
// in Chromium with software WebGL (SwiftShader) on localhost, as a phone (touch, 844×390). NOT an iPhone; localhost has
// no real network, so times are this machine's, useful only to compare the two builds.
//   node tools/p22b-perf.js <22A worktree> → docs/audit22b/perf.json
// Per build, in a fresh profile: sizes (all files, gzip, what a phone downloads); cold load to the title and the 3D
// island; time to prepare offline play and the storage it takes; a warm (offline-copy) load; an offline load; an update
// prepared beside the working version (storage with both present, bytes downloaded); for 22B the time to download the
// other detail packs; 10 island transitions (draw calls, triangles, geometries, textures, heap, page nodes); and the
// frames drawn in 20 seconds on the island at rest.
'use strict';
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os'); const zlib = require('zlib');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W22A = path.resolve(process.argv[2] || '/tmp/w22a'), ROOT = path.join(__dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'p22bperf-'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
const { requestPath, resolveFile, refuse, listenLoopback } = require('../tests/safe-path'); // 127.0.0.1 only; 400/404 for unsafe requests (Stage 10B)
function serve() { const S = { root: null, bytes: 0 }; const s = http.createServer((q, r) => { const p = requestPath(q.url); if (p === null) { refuse(r, { status: 400 }); return; } const x = resolveFile(S.root, p), f = x.file;
  if (x.status !== 200) { r.writeHead(404); return r.end(); } const b = fs.readFileSync(f); S.bytes += b.length;
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': /^\/(sw\.js|index\.html|build-info\.js)$/.test(p) ? 'no-cache' : 'max-age=3600' }); r.end(b); });
  return listenLoopback(s).then((url) => { S.url = url; S.close = () => s.close(); return S; }); }
const build = (tool, out, args) => { const r = cp.spawnSync(process.execPath, [tool, '--out', out].concat(args || []), { encoding: 'utf8' }); if (r.status) throw new Error(r.stdout + r.stderr); return JSON.parse(fs.readFileSync(path.join(out, 'asset-inventory.json'))); };
const sizes = (dir, inv) => { let raw = 0, gz = 0; const by = { core: [0, 0], lite: [0, 0], full: [0, 0], saver: [0, 0] };
  for (const a of inv.assets) { const b = fs.readFileSync(path.join(dir, a.path)), g = zlib.gzipSync(b, { level: 9 }).length; raw += b.length; gz += g; const k = a.pack || (/-lite\.glb$/.test(a.path) ? 'lite' : /-saver\.glb$/.test(a.path) ? 'saver' : /\.glb$/.test(a.path) ? 'full' : 'core'); by[k][0] += b.length; by[k][1] += g; }
  const mb = (n) => +(n / 1048576).toFixed(2); return { allMB: mb(raw), allGzipMB: mb(gz), coreMB: mb(by.core[0]), coreGzipMB: mb(by.core[1]), liteMB: mb(by.lite[0]), fullMB: mb(by.full[0]), saverMB: mb(by.saver[0]), phoneDownloadMB: inv.packs ? mb(by.core[0] + by.lite[0]) : mb(raw), phoneDownloadGzipMB: inv.packs ? mb(by.core[1] + by.lite[1]) : mb(gz) }; };
(async () => {
  // 22A: two builds of the same code (the second with one comment added in the worktree, so it is a real update)
  const A1 = path.join(TMP, 'a1'), A2 = path.join(TMP, 'a2'), B1 = path.join(TMP, 'b1'), B2 = path.join(TMP, 'b2');
  const tA = path.join(W22A, 'tools/build-release.js'), tB = path.join(ROOT, 'tools/build-release.js');
  const invA = build(tA, A1); const uiA = path.join(W22A, 'src/ui.js'), uiA0 = fs.readFileSync(uiA); fs.appendFileSync(uiA, '\n// perf update build\n'); build(tA, A2); fs.writeFileSync(uiA, uiA0);
  const invB = build(tB, B1); build(tB, B2, ['--salt', 'perf-update', '--touch', 'src/ui.js']);   // the same one-file change as the 22A update
  const builds = [['22A release (1f7baf0)', A1, A2, invA, false], ['22B release', B1, B2, invB, true]];
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const out = { note: 'Chromium + SwiftShader on localhost as a phone (touch, 844x390, DPR 2); not an iPhone. Times are this machine\'s and only compare the two builds. Storage is Chromium\'s navigator.storage.estimate(), which includes overhead; Safari may count differently.', builds: {} };
  for (const [label, root, root2, inv, packs] of builds) {
    const srv = await serve(); srv.root = root; const dir = fs.mkdtempSync(path.join(TMP, 'prof-'));
    const ctx = await chromium.launchPersistentContext(dir, { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
    const page = ctx.pages()[0] || await ctx.newPage(); page.setDefaultTimeout(240000); const cdp = await ctx.newCDPSession(page); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    const ev = (f, a) => page.evaluate(f, a);
    const heap = async () => { try { await cdp.send('HeapProfiler.collectGarbage'); } catch (e) { /* none */ } return ev(() => +(performance.memory.usedJSHeapSize / 1048576).toFixed(1)); };
    const usage = () => ev(async () => +((await navigator.storage.estimate()).usage / 1048576).toFixed(1));
    const mkSave = () => ev(() => { const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'Rowan', look: null }; ['lumifern', 'cannonis', 'emberix'].forEach((k) => A.Rules.addAmina(s, k, 20)); ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: 1, state: 'built' }); });
      ['verdant', 'obsidian', 'celestial'].forEach((k) => { s.islands[k] = { unlocked: true, obstacles: {}, unlockedAt: Date.now(), by: 'boss' }; }); s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.save(); });
    const load = async (first) => { srv.bytes = 0; const t0 = Date.now(); await page.goto(srv.url, { waitUntil: 'load' }); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title'); const title = Date.now() - t0;
      if (first) await mkSave(); await ev(() => { A.Perf.reportSlow = () => {}; A.Perf.autoSaver = false; A.UI.showIsland(true); });
      await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 240000 }); return { titleMs: title, island3dMs: Date.now() - t0, servedKB: Math.round(srv.bytes / 1024) }; };
    const row = { sizes: sizes(root, inv), cold: await load(true) };
    { const t0 = Date.now(); await page.waitForFunction((p) => A.Offline && (A.Offline.state === 'failed' || A.Offline.state === 'ready' && (!p || A.Offline.packs.lite && /ready|failed/.test(A.Offline.packs.lite.state))), packs, { timeout: 400000 });
      row.offlinePrep = { state: await ev(() => A.Offline.state), msAfterIsland: Date.now() - t0, servedMBTotal: +(srv.bytes / 1048576).toFixed(2) }; await sleep(1500); row.storageOneVersionMB = await usage(); }
    await sleep(500); row.warm = await load(false); row.warm.controlled = await ev(() => !!navigator.serviceWorker.controller);
    await ctx.setOffline(true); row.offline = await load(false); await ctx.setOffline(false);
    // ten island transitions, then 20 s at rest
    const isl = ['verdant', 'obsidian', 'celestial', 'starter'];
    const snap = async () => Object.assign(await ev(() => { const s = A.VoxIsland.stats(); return { calls: s.calls, tris: s.triangles, geos: s.geometries, tex: s.textures, nodes: document.getElementsByTagName('*').length }; }), { heap: await heap() });
    row.transitions = { before: await snap(), ms: [] };
    for (let k = 0; k < 10; k++) { const t0 = Date.now(); await ev((i) => { A.UI.closeAll(); A.State.state.currentIsland = i; A.UI.showIsland(true); }, isl[k % 4]);
      await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 120000 }).catch(() => {}); row.transitions.ms.push(Date.now() - t0); await sleep(300); }
    await ev(() => { A.State.state.currentIsland = 'starter'; A.UI.showIsland(true); }); await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 120000 }).catch(() => {}); await sleep(800);
    row.transitions.after = await snap(); const ms = row.transitions.ms.slice().sort((a, b) => a - b); row.transitions.medianMs = ms[5]; row.transitions.maxMs = ms[9];
    row.idleFrames20s = await ev(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 20000) requestAnimationFrame(f); else res(n); }; requestAnimationFrame(f); }));
    // other detail packs (22B)
    if (packs) { const t0 = Date.now(); srv.bytes = 0; await ev(() => A.Offline.setKeepAll(true)); await page.waitForFunction(() => ['full', 'saver'].every((p) => A.Offline.packs[p] && /ready|failed/.test(A.Offline.packs[p].state)), null, { timeout: 400000 });
      row.allPacks = { ms: Date.now() - t0, downloadedMB: +(srv.bytes / 1048576).toFixed(2), storageMB: await usage() }; await ev(() => A.Offline.setKeepAll(false)); }
    // an update prepared beside the working version
    srv.root = root2; srv.bytes = 0; const t1 = Date.now(); await ev(() => navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {}));
    const got = await page.waitForFunction(() => A.Offline && A.Offline.update && /ready|failed/.test(A.Offline.update.state || ''), null, { timeout: 400000 }).then(() => true).catch(() => false);
    if (!got) await page.waitForFunction(() => navigator.serviceWorker.getRegistration().then((r) => !!(r && r.waiting)), null, { timeout: 400000, polling: 1000 }).catch(() => {});
    await sleep(1500); row.update = { ms: Date.now() - t1, downloadedMB: +(srv.bytes / 1048576).toFixed(2), storageBothMB: await usage(), state: await ev(() => A.Offline.update ? A.Offline.update.state : A.Offline.state) };
    row.errors = errors; out.builds[label] = row; console.log(label, JSON.stringify(row));
    await ctx.close(); srv.close();
  }
  await browser.close(); fs.mkdirSync(path.join(ROOT, 'docs/audit22b'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'docs/audit22b/perf.json'), JSON.stringify(out, null, 1)); fs.rmSync(TMP, { recursive: true, force: true });
})().catch((e) => { console.error(e); process.exit(1); });
