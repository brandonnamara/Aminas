// Phase 23A: how much work does the game do in each state? Counts, over a fixed window, animation-frame callbacks, WebGL
// draw calls (every context), timer callbacks and localStorage writes, in Chromium + SwiftShader as a phone. The
// counters are wrappers installed before the game loads (measurement only).
//   node tools/p23a-work.js [--build <dir>] [--out docs/audit23a/work.json]
'use strict';
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const ROOT = path.join(__dirname, '..'); const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.join(ROOT, arg('--out', 'docs/audit23a/work.json')), WIN = +arg('--window', 5000);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let BUILD = arg('--build', null);
if (!BUILD) { BUILD = fs.mkdtempSync(path.join(os.tmpdir(), 'p23awork-')); const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js'), '--dev', '--out', BUILD], { encoding: 'utf8' }); if (r.status) throw new Error(r.stdout + r.stderr); }
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(BUILD, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise((r) => srv.listen(0, r)); const url = 'http://localhost:' + srv.address().port + '/';
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    const C = (window.__work = { raf: 0, draws: 0, timers: 0, intervals: 0, saves: 0, saveBytes: 0, layout: 0 });
    const raf = window.requestAnimationFrame; window.requestAnimationFrame = function (f) { return raf.call(window, (t) => { C.raf++; f(t); }); };
    const st = window.setTimeout; window.setTimeout = function (f, ms) { const a = [].slice.call(arguments, 2); return st.call(window, typeof f === 'function' ? function () { C.timers++; return f.apply(this, a); } : f, ms); };
    const si = window.setInterval; window.setInterval = function (f, ms) { const a = [].slice.call(arguments, 2); return si.call(window, typeof f === 'function' ? function () { C.intervals++; return f.apply(this, a); } : f, ms); };
    const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { C.saves++; C.saveBytes += String(v).length; return set.call(this, k, v); };
    for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!P) continue; for (const m of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = P.prototype[m]; if (o) P.prototype[m] = function () { C.draws++; return o.apply(this, arguments); }; } }
  });
  const page = await ctx.newPage(); page.setDefaultTimeout(150000); const ev = (f, a) => page.evaluate(f, a); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const measure = async (label, prep) => { if (prep) await prep(); await sleep(1500); const a = await ev(() => Object.assign({}, window.__work)); await sleep(WIN); const b = await ev(() => Object.assign({}, window.__work));
    const per = (k) => +((b[k] - a[k]) / (WIN / 1000)).toFixed(1); const r = { state: label, rafPerSec: per('raf'), drawsPerSec: per('draws'), timersPerSec: per('timers'), intervalsPerSec: per('intervals'), savesPerSec: per('saves'), saveKBPerSec: +((b.saveBytes - a.saveBytes) / 1024 / (WIN / 1000)).toFixed(2) };
    console.log(JSON.stringify(r)); return r; };
  const hidden = (h) => ev((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, h);
  await page.goto(url); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
  const rows = [await measure('title screen')];
  await ev(() => { A.Perf.reportSlow = () => {}; const s = A.UI.devScenarios.t21cAura.make(); s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.sanitize(s); A.State.save(); A.UI.showIsland(true); });
  await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready());
  rows.push(await measure('island, idle (just arrived)'));
  rows.push(await measure('island, idle after 20 s', () => sleep(20000)));
  rows.push(await measure('island, panning (camera moved back and forth)', async () => { await ev(() => { let f = 0; const c0 = A.UI.toWorld(innerWidth / 2, innerHeight / 2); window.__pan = setInterval(() => { f ^= 1; A.UI.panTo(c0[0] + (f ? 120 : -120), c0[1] + (f ? 40 : -40)); }, 420); }); }));
  await ev(() => clearInterval(window.__pan));
  rows.push(await measure('island, a sheet open (Collection)', () => ev(() => A.UI.collection())));
  await ev(() => A.UI.closeAll());
  rows.push(await measure('island, page hidden', () => hidden(true)));
  await hidden(false);
  rows.push(await measure('island, Battery Saver', () => ev(() => { A.State.state.settings.batterySaver = true; A.Perf.apply(); })));
  await ev(() => { A.State.state.settings.batterySaver = false; A.Perf.apply(); });
  rows.push(await measure('island, Reduce Motion', () => ev(() => { A.State.state.settings.reduceMotion = true; A.Perf.apply && A.Perf.apply(); document.body.classList.add('calm'); })));
  await ev(() => { A.State.state.settings.reduceMotion = false; document.body.classList.remove('calm'); });
  // a battle: the island behind it should be at rest
  await ev(() => { const s = A.State.state; if (s.run) A.Rules.abandonRun(s); A.Rules.startRun(s, 'forgottenroad', s.aminas.slice(0, 3).map((a) => a.uid), {}); A.UI.closeAll(); A.UI.nextEncounter(); });
  await sleep(1200); await ev(() => { const b = [...document.querySelectorAll('#modal-root .overlay button')].find((x) => /fight|begin|enter|battle/i.test(x.textContent) && !/back|leave/i.test(x.textContent)); if (b) b.click(); });
  await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && !A.UI.B.busy);
  rows.push(await measure('battle, waiting for the player'));
  rows.push(await measure('battle, page hidden', () => hidden(true)));
  await hidden(false);
  rows.push(await measure('battle, Battery Saver', () => ev(() => { A.State.state.settings.batterySaver = true; A.Perf.apply(); })));
  await ev(() => { A.State.state.settings.batterySaver = false; A.Perf.apply(); });
  const out = { note: 'Chromium + SwiftShader (software WebGL), phone viewport, developer build on localhost. Counts per second over ' + WIN / 1000 + ' s windows. Not an iPhone: absolute numbers differ on a GPU; the zeros and the differences between states are what matter.', rows, errors };
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
