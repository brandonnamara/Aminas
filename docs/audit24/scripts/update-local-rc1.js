// Phase 24 check (adapted from the 23A/23B scripts): the real Phase 23B release updated to the real Phase v1.0.0-rc.1 release, in Chromium as a
// phone on localhost (one origin, the server switched from one build to the other). Not Safari, not an iPhone.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const B22 = '/tmp/b7d8d536', B23 = '/tmp/rc1';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
let root = B22, served = 0, log = [];
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(root, p); log.push(p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } const b = fs.readFileSync(f); served += b.length; r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'cache-control': /^\/(sw\.js|index\.html|build-info\.js)$/.test(p) ? 'no-cache' : 'max-age=3600' }); r.end(b); });
let pass = 0, fail = 0; const ok = (c, m) => { (c ? pass++ : fail++); console.log((c ? '  ok  ' : 'FAIL  ') + m); };
(async () => {
  await new Promise((r) => srv.listen(0, r)); const url = 'http://localhost:' + srv.address().port + '/';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); page.setDefaultTimeout(180000); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const ev = (f, a) => page.evaluate(f, a); const title = () => page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
  const caches_ = () => ev(async () => (await caches.keys()).sort());
  await page.goto(url); await title(); await page.waitForFunction(() => A.Offline.state === 'ready' && A.Offline.packs.lite && A.Offline.packs.lite.state === 'ready');
  await page.reload(); await title();
  await ev(() => { const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'Rowan', look: null }; ['lumifern', 'cannonis', 'emberix'].forEach((k) => A.Rules.addAmina(s, k, 30)); ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: 1, state: 'built' }); }); s.res.gold = 4242; s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.save(); });
  ok(await ev(() => AMINAS_BUILD.id) === '6777d7701f3e', 'the Phase 23B release is installed and offline-ready (6777d7701f3e)');
  // the v1.0.0-rc.1 release appears on the server
  root = B23; served = 0; log = [];
  await ev(() => A.Offline.reg.update()); await page.waitForFunction(() => A.Offline.update && A.Offline.update.state === 'ready');
  const u = await ev(() => Object.assign({}, A.Offline.update)); const c1 = await caches_();
  ok(u.fetched === 8 && u.reused >= 190, 'the v1.0.0-rc.1 update downloads only what changed: ' + u.fetched + ' files fetched, ' + u.reused + ' copied from 23B (' + (served / 1024).toFixed(0) + ' KB served: ' + log.filter((p) => !/sw\.js/.test(p)).join(', ') + ')');
  ok(c1.includes('aminas-app-6777d7701f3e') && c1.includes('aminas-app-a3248c65c720') && c1.includes('aminas-pack-a3248c65c720-lite'), 'prepared beside the working version: ' + c1.join(', '));
  // restart to update from the island, saved first
  await ev(() => { A.Perf.reportSlow = () => {}; A.UI.acts.continue(); }); await page.waitForFunction(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready());
  const pre = await ev(() => { A.UI.closeAll(); A.State.save(); return localStorage.getItem(A.Data.SAVE_KEY); });
  await ev(() => A.UI.settings()); const nav = page.waitForNavigation({ timeout: 60000 }).catch(() => null); await ev(() => document.querySelector('[data-act="of22Update"]').click()); await nav; await title();
  const post = await ev(() => ({ id: AMINAS_BUILD.id, ch: AMINAS_BUILD.channel, dev: A.Data.DEV_TOOLS, devPanel: !!A.UI.devScenarios, devPanelFn: typeof A.UI.devPanel === 'function' ? String(A.UI.devPanel).length : 0, raw: localStorage.getItem(A.Data.SAVE_KEY) }));
  const x = JSON.parse(pre), y = JSON.parse(post.raw); const diff = Object.keys(Object.assign({}, x, y)).filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k]) && !['lastSaved', 'clock'].includes(k));
  ok(post.id === 'a3248c65c720' && diff.length === 0 && y.res.gold === 4242, 'Restart to update: now on v1.0.0-rc.1 (a3248c65c720), the save exactly as it was' + (diff.length ? ' (changed: ' + diff.join(', ') + ')' : ''));
  ok(post.ch === 'rc' && post.dev === false && post.devPanel === false, 'no developer shortcuts in v1.0.0-rc.1: channel rc, developer tools off, no developer scenarios');
  await new Promise((r) => setTimeout(r, 1500)); const c2 = await caches_();
  ok(c2.includes('aminas-app-6777d7701f3e') && c2.includes('aminas-app-a3248c65c720'), 'the 23B version is kept for recovery: ' + c2.join(', '));
  // offline on v1.0.0-rc.1
  await ctx.setOffline(true); await page.reload(); await title(); await ev(() => { A.Perf.reportSlow = () => {}; A.UI.acts.continue(); }); const isl = await page.waitForFunction(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready()).then(() => true).catch(() => false);
  ok(isl && await ev(() => AMINAS_BUILD.id) === 'a3248c65c720', 'offline: v1.0.0-rc.1 opens from its offline copy and draws the 3D island');
  // previous-version recovery: v1.0.0-rc.1's stored core damaged, offline: 23B (same save schema) opens with the save
  await ev(async () => { const k = await caches.open('aminas-app-a3248c65c720'); for (const r of (await k.keys()).slice(0, 5)) await k.delete(r); await k.delete(new URL('__aminas/ready.json', location.href).href); });
  await new Promise((r) => setTimeout(r, 11000)); await page.reload(); await title();
  const rec = await ev(() => ({ id: AMINAS_BUILD.id, gold: JSON.parse(localStorage.getItem(A.Data.SAVE_KEY)).res.gold }));
  ok(rec.id === '6777d7701f3e' && rec.gold === 4242, 'recovery: with v1.0.0-rc.1\'s stored files damaged, the kept 23B version opens instead, with the save (' + rec.id + ')');
  await ctx.setOffline(false);
  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 2).join(' | ') : ''));
  console.log('\n23B -> v1.0.0-rc.1 update: ' + pass + ' passed, ' + fail + ' failed'); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
