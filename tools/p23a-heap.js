// Phase 23A: where does memory go during long play? Heap snapshots (Chrome DevTools Protocol) taken at fixed points in a
// repeated session, aggregated by constructor, so a cache that fills once can be told from memory that keeps growing.
// Chromium + SwiftShader, a phone viewport, the developer build of the working tree served on localhost (no network).
//   node tools/p23a-heap.js [--build <dir>] [--rounds 4] [--out docs/audit23a/heap.json]
// Each round: 10 Survival waves won on the battle screen (the foe left at 1 HP and finished by a real attack), back to
// the island, every island visited, a dungeon battle, the Starlight shop opened. A garbage collection is requested
// through the DevTools Protocol before each sample: for measurement only, never during play.
// No element handles are kept: waitForSelector's ElementHandles are held by DevTools and kept 22B's wave cards alive.
'use strict';
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const ROOT = path.join(__dirname, '..'); const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ROUNDS = +arg('--rounds', 4), OUT = path.join(ROOT, arg('--out', 'docs/audit23a/heap.json'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let BUILD = arg('--build', null);
if (!BUILD) { BUILD = fs.mkdtempSync(path.join(os.tmpdir(), 'p23aheap-')); const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js'), '--dev', '--out', BUILD], { encoding: 'utf8' }); if (r.status) throw new Error(r.stdout + r.stderr); }

// aggregate a .heapsnapshot by node name (constructor or closure name), counting objects and self size
function summarise(snap) {
  const m = snap.snapshot.meta, F = m.node_fields, nf = F.length, types = m.node_types[0], N = snap.nodes, S = snap.strings;
  const iT = F.indexOf('type'), iN = F.indexOf('name'), iS = F.indexOf('self_size'), iD = F.indexOf('detachedness');
  const by = new Map(); let total = 0, detached = 0;
  for (let i = 0; i < N.length; i += nf) {
    const t = types[N[i + iT]], size = N[i + iS]; total += size;
    if (iD >= 0 && N[i + iD] === 2) detached++;
    let key;
    if (t === 'object' || t === 'closure' || t === 'native') key = t + ':' + S[N[i + iN]].slice(0, 60);
    else key = t;   // strings, arrays, code, hidden, numbers... grouped by type
    const e = by.get(key) || [0, 0]; e[0]++; e[1] += size; by.set(key, e);
  }
  return { totalMB: +(total / 1048576).toFixed(2), detachedNodes: detached, by };
}
const diff = (a, b, n) => { const rows = []; const keys = new Set([...a.by.keys(), ...b.by.keys()]);
  for (const k of keys) { const x = a.by.get(k) || [0, 0], y = b.by.get(k) || [0, 0]; if (y[1] - x[1] || y[0] - x[0]) rows.push({ k, dCount: y[0] - x[0], dKB: +((y[1] - x[1]) / 1024).toFixed(1), count: y[0], kb: +(y[1] / 1024).toFixed(1) }); }
  return rows.sort((p, q) => Math.abs(q.dKB) - Math.abs(p.dKB)).slice(0, n); };

(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(BUILD, p);
    if (!f.startsWith(BUILD) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise((r) => srv.listen(0, r)); const url = 'http://localhost:' + srv.address().port + '/';
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage(); page.setDefaultTimeout(150000); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await ctx.addInitScript(() => { const live = (window.__tc = new Set()); const si = window.setInterval, ci = window.clearInterval; window.setInterval = function () { const id = si.apply(this, arguments); live.add(id); return id; }; window.clearInterval = function (id) { live.delete(id); return ci.apply(this, arguments); };
    let n = 0; const add = EventTarget.prototype.addEventListener, rm = EventTarget.prototype.removeEventListener; EventTarget.prototype.addEventListener = function (t, f, o) { if (this === window || this === document) window.__lc = ++n; return add.call(this, t, f, o); }; EventTarget.prototype.removeEventListener = function (t, f, o) { if (this === window || this === document) window.__lc = --n; return rm.call(this, t, f, o); }; });
  const cdp = await ctx.newCDPSession(page); const ev = (f, a) => page.evaluate(f, a);
  const click = (sel) => ev((q) => { const e = [...document.querySelectorAll('#modal-root .overlay')].pop(); const t = (e && e.querySelector(q)) || document.querySelector(q); if (t) { t.click(); return true; } return false; }, sel);
  const settled = () => page.waitForFunction(() => { const o = [...document.querySelectorAll('#modal-root .overlay')].pop(); return o && +getComputedStyle(o).opacity > 0.95; }, null, { timeout: 8000 }).catch(() => {});
  const islandReady = () => page.waitForFunction(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 120000 }).catch(() => {});
  const tidy = () => ev(() => { A.UI.closeAll(); A.UI.queue.length = 0; A.UI.busy = false; document.querySelectorAll('.dlg,.toast').forEach((x) => x.remove()); });
  const toIsland = async (i) => { await tidy(); await ev((i) => { if (A.UI.B) { A.UI.B.over = true; A.UI.endBattleStage && A.UI.endBattleStage(); A.UI.B = null; } A.UI.closeAll(); if (i) A.State.state.currentIsland = i; A.UI.showIsland(true); }, i); await islandReady(); };
  async function sample(label) {
    await sleep(1500); await cdp.send('HeapProfiler.collectGarbage'); await sleep(300); await cdp.send('HeapProfiler.collectGarbage');
    const m = await ev(() => { const r = A.VoxIsland && A.VoxIsland.stats ? A.VoxIsland.stats() : {}; const st = A.State.state, big = Object.keys(st).map((k) => [k, JSON.stringify(st[k] === undefined ? null : st[k]).length]).sort((x, y) => y[1] - x[1]).slice(0, 4).map((x) => x[0] + ':' + x[1]);
      return { heapMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(2), nodes: document.getElementsByTagName('*').length, geos: r.geometries, tex: r.textures, saveKB: +(JSON.stringify(st).length / 1024).toFixed(1), saveBig: big, perfEntries: performance.getEntries().length, listeners: (window.__lc || 0), timers: (window.__tc ? window.__tc.size : null) }; });
    const chunks = []; const h = (e) => chunks.push(e.chunk); cdp.on('HeapProfiler.addHeapSnapshotChunk', h);
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false, captureNumericValue: false }); cdp.off('HeapProfiler.addHeapSnapshotChunk', h);
    const s = summarise(JSON.parse(chunks.join(''))); m.snapshotMB = s.totalMB; m.detachedNodes = s.detachedNodes; m.label = label; console.log(JSON.stringify(m)); return Object.assign(m, { _s: s });
  }
  await page.goto(url); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
  await ev(() => { A.Perf.reportSlow = () => {}; const s = A.UI.devScenarios.t21cAura.make(); s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.sanitize(s); A.State.save(); A.UI.showIsland(true); });
  await islandReady(); const samples = [await sample('fresh page, island')];
  let waves = 0, battles = 0;
  for (let r = 1; r <= ROUNDS; r++) {
    await tidy(); await ev(() => A.UI.survival()); await settled(); await click('[data-act=svStart]'); await settled(); await page.waitForFunction(() => !!document.querySelector('#pp-go'), null, { timeout: 15000 }).catch(() => {}); await sleep(300); await click('#pp-go');
    await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.b && !A.UI.B.busy, null, { timeout: 60000 }).catch(() => {});
    for (let w = 0; w < 10; w++) {
      await page.waitForFunction(() => A.UI.B && !A.UI.B.busy, null, { timeout: 30000 }).catch(() => {}); await ev(() => { A.UI.B.b.enemy.hp = 1; }); await ev(() => { const b = document.querySelector('.abtn:not(.off):not(.swap)'); if (b) b.click(); });
      if (await page.waitForFunction(() => !!document.querySelector('#sv-next'), null, { timeout: 30000 }).then((h) => (h.dispose(), true)).catch(() => false)) { waves++; battles++; if (w < 9) { await ev(() => document.querySelector('#sv-next').click()); await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.b && !A.UI.B.b.over, null, { timeout: 30000 }).catch(() => {}); } }
    }
    await ev(() => { const s = document.querySelector('#sv-stop'); if (s) s.click(); }); await sleep(800);
    await toIsland('starter'); samples.push(await sample('after round ' + r + ' Survival (' + waves + ' waves)'));
    for (const i of ['verdant', 'obsidian', 'celestial', 'starter']) await toIsland(i);
    await ev(() => { A.UI.closeAll(); A.UI.mastery('shop'); }); await sleep(800); await tidy();
    samples.push(await sample('after round ' + r + ' islands + shop'));
  }
  const first = samples[0]._s, afterR1 = samples[2]._s, last = samples[samples.length - 1]._s;
  const out = { note: 'Chromium + SwiftShader, phone viewport, developer build on localhost. GC requested through DevTools before every sample (measurement only). Heap = performance.memory.usedJSHeapSize.', battles, errors,
    samples: samples.map((s) => { const c = Object.assign({}, s); delete c._s; return c; }),
    growthFreshToRound1: diff(first, afterR1, 40), growthRound1ToEnd: diff(afterR1, last, 40) };
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log('\nfresh -> after round 1 (top):'); out.growthFreshToRound1.slice(0, 25).forEach((r) => console.log('  ' + (r.dKB > 0 ? '+' : '') + r.dKB + ' KB  ' + (r.dCount > 0 ? '+' : '') + r.dCount + '  ' + r.k));
  console.log('\nround 1 -> end (top):'); out.growthRound1ToEnd.slice(0, 25).forEach((r) => console.log('  ' + (r.dKB > 0 ? '+' : '') + r.dKB + ' KB  ' + (r.dCount > 0 ? '+' : '') + r.dCount + '  ' + r.k));
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
