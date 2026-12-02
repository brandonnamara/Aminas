// Phase 23A: who keeps detached page elements alive? Plays two Survival sessions, takes a heap snapshot, and for detached
// SVG elements prints the shortest retaining path back to a GC root (strong edges only).
//   node tools/p23a-retainers.js [--build <dir>] [--sessions 2]
'use strict';
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const ROOT = path.join(__dirname, '..'); const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let BUILD = arg('--build', null);
if (!BUILD) { BUILD = fs.mkdtempSync(path.join(os.tmpdir(), 'p23aret-')); const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js'), '--dev', '--out', BUILD], { encoding: 'utf8' }); if (r.status) throw new Error(r.stdout + r.stderr); }
function analyse(snap) {
  const m = snap.snapshot.meta, NF = m.node_fields, EF = m.edge_fields, nf = NF.length, ef = EF.length, ntypes = m.node_types[0], etypes = m.edge_types[0];
  const N = snap.nodes, E = snap.edges, S = snap.strings, iT = NF.indexOf('type'), iN = NF.indexOf('name'), iE = NF.indexOf('edge_count'), iD = NF.indexOf('detachedness');
  const eT = EF.indexOf('type'), eN = EF.indexOf('name_or_index'), eTo = EF.indexOf('to_node');
  const count = N.length / nf, firstEdge = new Uint32Array(count + 1);
  for (let i = 0, e = 0; i < count; i++) { firstEdge[i] = e; e += N[i * nf + iE] * ef; } firstEdge[count] = E.length;
  // reverse strong edges
  const rev = Array.from({ length: count }, () => []);
  for (let i = 0; i < count; i++) for (let e = firstEdge[i]; e < firstEdge[i + 1]; e += ef) {
    const t = etypes[E[e + eT]]; if (t === 'weak' || t === 'shortcut') continue;
    const to = E[e + eTo] / nf; const nm = (t === 'element' || t === 'hidden') ? '[' + E[e + eN] + ']' : S[E[e + eN]]; rev[to].push([i, t + ':' + nm]); }
  const name = (i) => ntypes[N[i * nf + iT]] + ' ' + S[N[i * nf + iN]].slice(0, 80);
  const detached = [], kinds = {}; for (let i = 0; i < count; i++) if (N[i * nf + iD] === 2) { detached.push(i); const k = S[N[i * nf + iN]].slice(0, 50); kinds[k] = (kinds[k] || 0) + 1; }
  console.log('detached kinds: ' + JSON.stringify(Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 15)));
  const paths = new Map();
  for (const start of detached.slice(0, 60)) {
    // BFS up the retainers until a non-detached, non-internal holder; report the chain
    const prev = new Map([[start, null]]); const q = [start]; let hit = null;
    while (q.length && !hit) { const x = q.shift(); for (const [y, how] of rev[x]) { if (prev.has(y)) continue; prev.set(y, [x, how]); const nm = S[N[y * nf + iN]]; const ty = ntypes[N[y * nf + iT]];
        if (ty === 'synthetic' || /^Window \/|^system \/ NativeContext|^\(Document DOM trees\)|^\(Global handles\)|^\(Handle scope\)/.test(nm) || (ty === 'native' && /^(HTMLDocument|Window|DOMWindow|LocalDOMWindow)/.test(nm))) { hit = y; break; } q.push(y); } if (prev.size > 400000) break; }
    if (!hit) continue; const chain = []; let c = hit; while (c != null && c !== start) { const p = prev.get(c); chain.push(name(c) + ' --' + p[1] + '-->'); c = p[0]; } chain.push(name(start));
    const key = chain.slice(0, 9).join('\n     '); paths.set(key, (paths.get(key) || 0) + 1);
  }
  return { detachedRoots: detached.length, paths: [...paths.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12) };
}
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(BUILD, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise((r) => srv.listen(0, r)); const url = 'http://localhost:' + srv.address().port + '/';
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); const page = await ctx.newPage(); page.setDefaultTimeout(150000);
  const cdp = await ctx.newCDPSession(page); const ev = (f, a) => page.evaluate(f, a);
  const click = (sel) => ev((q) => { const e = [...document.querySelectorAll('#modal-root .overlay')].pop(); const t = (e && e.querySelector(q)) || document.querySelector(q); if (t) { t.click(); return true; } return false; }, sel);
  await page.goto(url); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
  await ev(() => { A.Perf.reportSlow = () => {}; const s = A.UI.devScenarios.t21cAura.make(); s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.sanitize(s); A.State.save(); A.UI.showIsland(true); });
  await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready());
  for (let r = 0; r < +arg('--sessions', 2); r++) {
    await ev(() => { A.UI.closeAll(); A.UI.survival(); }); await sleep(900); await click('[data-act=svStart]'); await page.waitForSelector('#pp-go'); await sleep(400); await click('#pp-go');
    await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && !A.UI.B.busy);
    for (let w = 0; w < 5; w++) { await page.waitForFunction(() => A.UI.B && !A.UI.B.busy, null, { timeout: 30000 }).catch(() => {}); await ev(() => { A.UI.B.b.enemy.hp = 1; }); await ev(() => { const b = document.querySelector('.abtn:not(.off):not(.swap)'); if (b) b.click(); });
      if (await page.waitForSelector('#sv-next', { timeout: 30000 }).then(() => true).catch(() => false) && w < 4) { await ev(() => document.querySelector('#sv-next').click()); await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.b && !A.UI.B.b.over, null, { timeout: 30000 }).catch(() => {}); } }
    await ev(() => { const s = document.querySelector('#sv-stop'); if (s) s.click(); }); await sleep(800);
    await ev(() => { A.UI.closeAll(); A.UI.queue.length = 0; A.UI.busy = false; if (A.UI.B) { A.UI.B.over = true; A.UI.endBattleStage && A.UI.endBattleStage(); A.UI.B = null; } A.UI.showIsland(true); }); await sleep(2500);
  }
  await cdp.send('HeapProfiler.collectGarbage'); const chunks = []; cdp.on('HeapProfiler.addHeapSnapshotChunk', (e) => chunks.push(e.chunk)); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
  const res = analyse(JSON.parse(chunks.join(''))); console.log('detached element roots: ' + res.detachedRoots); res.paths.forEach(([k, n]) => console.log('\n' + n + '×  ' + k));
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
