// Phase 23A: save-system audit. Counts localStorage writes (by key), bytes written and time spent serialising for
// each action, in Chromium (phone viewport, developer build on localhost). The counters wrap Storage.setItem and
// JSON.stringify before the game loads (measurement only).
//   node tools/p23a-saves.js [--build <dir>] [--out docs/audit23a/saves.json]
'use strict';
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const ROOT = path.join(__dirname, '..'); const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.join(ROOT, arg('--out', 'docs/audit23a/saves.json'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let BUILD = arg('--build', null);
if (!BUILD) { BUILD = fs.mkdtempSync(path.join(os.tmpdir(), 'p23asave-')); const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js'), '--dev', '--out', BUILD], { encoding: 'utf8' }); if (r.status) throw new Error(r.stdout + r.stderr); }
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(BUILD, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise((r) => srv.listen(0, r)); const url = 'http://localhost:' + srv.address().port + '/';
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { const C = (window.__sv = { writes: {}, bytes: 0, ms: 0 }); const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { const t = performance.now(); const r = set.call(this, k, v); C.ms += performance.now() - t; C.writes[k] = (C.writes[k] || 0) + 1; C.bytes += String(v).length; return r; };
    const js = JSON.stringify; window.__sv.strMs = 0; JSON.stringify = function () { const t = performance.now(); const r = js.apply(JSON, arguments); window.__sv.strMs += performance.now() - t; return r; }; });
  const page = await ctx.newPage(); page.setDefaultTimeout(150000); const ev = (f, a) => page.evaluate(f, a); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const reset = () => ev(() => { window.__sv.writes = {}; window.__sv.bytes = 0; window.__sv.ms = 0; window.__sv.strMs = 0; });
  const read = () => ev(() => ({ writes: window.__sv.writes, total: Object.values(window.__sv.writes).reduce((a, b) => a + b, 0), kb: +(window.__sv.bytes / 1024).toFixed(1), storageMs: +window.__sv.ms.toFixed(1), stringifyMs: +window.__sv.strMs.toFixed(1), saveKB: +(localStorage.getItem(A.Data.SAVE_KEY).length / 1024).toFixed(1) }));
  const rows = []; const step = async (label, fn, wait) => { await reset(); await fn(); await sleep(wait || 1500); const r = Object.assign({ action: label }, await read()); console.log(JSON.stringify(r)); rows.push(r); };
  const enter = async () => { await sleep(1000); await ev(() => { const b = [...document.querySelectorAll('#modal-root .overlay button')].find((x) => /fight|begin|enter|battle/i.test(x.textContent) && !/back|leave/i.test(x.textContent)); if (b) b.click(); }); await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && !A.UI.B.busy, null, { timeout: 60000 }).catch(() => {}); };
  const win = () => ev(() => { const U = A.UI.B; U.b.foes.forEach((f) => (f.hp = 0)); U.b.enemy.hp = 0; U.b.over = true; U.b.result = 'win'; U.over = true; U.ctx.finish(U); });
  await page.goto(url); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
  await ev(() => { A.Perf.reportSlow = () => {}; const s = A.UI.devScenarios.t21cAura.make(); s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.sanitize(s); A.State.save(); A.UI.showIsland(true); });
  await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready()); await sleep(2000);
  await step('island, 20 s idle', () => sleep(18500), 0);
  await step('island to island (Verdant)', async () => { await ev(() => { A.UI.closeAll(); A.State.state.currentIsland = 'verdant'; A.UI.showIsland(true); }); await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready()); });
  await ev(() => { A.UI.closeAll(); A.State.state.currentIsland = 'starter'; A.UI.showIsland(true); }); await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready()); await sleep(1500);
  await step('dungeon: start a run and enter its first battle', async () => { await ev(() => { const s = A.State.state; if (s.run) A.Rules.abandonRun(s); A.Rules.startRun(s, 'forgottenroad', s.aminas.slice(0, 3).map((a) => a.uid), {}); A.State.save(); A.UI.closeAll(); A.UI.nextEncounter(); }); await enter(); });
  await step('a battle turn (one attack)', async () => { await ev(() => { const b = document.querySelector('.abtn:not(.off):not(.swap)'); if (b) b.click(); }); await page.waitForFunction(() => A.UI.B && !A.UI.B.busy, null, { timeout: 30000 }).catch(() => {}); });
  await step('battle won (rewards)', win, 2500);
  await step('the dungeon\'s last battle won (dungeon complete)', async () => { await ev(() => { const s = A.State.state; s.run.battle = 9; A.State.save(); A.UI.closeAll(); A.UI.queue.length = 0; A.UI.busy = false; A.UI.nextEncounter(); }); await enter(); await reset(); await win(); }, 3000);
  await ev(() => { A.UI.closeAll(); A.UI.queue.length = 0; A.UI.busy = false; if (A.UI.B) { A.UI.B.over = true; A.UI.endBattleStage && A.UI.endBattleStage(); A.UI.B = null; } A.UI.showIsland(true); }); await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready()); await sleep(1500);
  await step('placing a building', () => ev(() => { const s = A.State.state, W = A.World, iid = s.currentIsland; Object.keys(s.res).forEach((k) => (s.res[k] = 1e6)); const t = Object.keys(A.Data.BUILDINGS).find((k) => W.canBuildInfo(s, k, iid).ok); for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const q = W.canPlace(s, iid, t, x, y, 0); if (q && (q === true || q.ok)) { const r = W.buildNew(s, iid, t, x, y, 0); A.UI.afterAction(); return; } } }));
  await step('buying a cosmetic (Starlight)', () => ev(() => { const s = A.State.state, M = A.Rules.M21; M.rec(s).sl += 500; const id = Object.keys(A.Data.COSMETICS).find((k) => !M.owns(s, k) && M.canBuy(s, k).ok); M.buy(s, id, true, M.canBuy(s, id).price); A.UI.afterAction(); }));
  await step('equipping an item', () => ev(() => { const s = A.State.state, F = A.Rules.Forge; const it = (s.gear || s.items || []).find ? (s.gear || []).find((g) => !g.on) : null; if (F.equip && it) F.equip(s, it.uid, s.aminas[0].uid); A.UI.afterAction(); }));
  await step('a new day (daily reset)', () => ev(() => { const d = A.Clock.device; A.Clock.device = () => d() + 864e5; A.Rules.Daily && A.Rules.Daily.sync(A.State.state); A.UI.afterAction(); }));
  await step('page hidden (going to the background)', () => ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide')); }));
  const out = { note: 'Chromium, phone viewport, developer build, the t21cAura save (a finished campaign with endgame records). Writes counted per localStorage key; bytes are characters written; times are this machine\'s.', rows, errors };
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
