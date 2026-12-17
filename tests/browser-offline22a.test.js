// Phase 22A, real-browser checks of the release build and the offline foundation (Chromium + Playwright on
// http://127.0.0.1, which browsers treat as a secure origin; NOT Safari and NOT an iPhone):
//  1. release build: no external requests (every non-local host refused), local three.js drives the 3D island and a
//     3D battle, the manifest and icons, the page title and Apple tags, no developer tools or URL switches
//  2. offline preparation: download → preparing → ready, only after every file is cached and verified; the Settings
//     status; one quiet toast
//  3. offline start after preparation: the network switched off, the game reopens from its cache with 3D, the save
//     loads, the 2D fallback works
//  4. offline gameplay smoke (developer build of the same code and service worker, for its test scenarios): dungeon
//     entry, a battle won, an Amina added, a building placed, Mastery XP, the Starlight shop, export and import
//  5. failures: a file served wrong (hash check), a missing file, the connection lost mid-preparation and recovered,
//     a slow connection, no connection on a first launch
//  6. updates and saves: a new build prepared beside a working one; a failed new build leaves the working one in
//     charge; no activation while a game window is open; saves untouched by every cache operation
//  7. launch: the existing title screen, a one-line offline status, the portrait prompt (safe-area insets need a device)
// Run: node tests/browser-offline22a.test.js     Env: ONLY=1234567  SHOTS22A=dir
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('FAIL  ' + m); } };
const { requestPath, resolveFile, refuse, listenLoopback } = require('./safe-path'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const ONLY = process.env.ONLY || '', on = (n) => !ONLY || ONLY.indexOf(String(n)) >= 0;
const ROOT = path.join(__dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'aminas22a-'));
const build = (args) => { const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js')].concat(args), { encoding: 'utf8' }); if (r.status) throw new Error(r.stdout + r.stderr); return JSON.parse(fs.readFileSync(path.join(args[args.indexOf('--out') + 1], 'asset-inventory.json'))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.md': 'text/plain' };
// a static server whose folder can be swapped, and which can be told to fail, corrupt, delay or drop files
function server() {
  const S = { root: null, log: [], miss: [], fault: {}, delay: 0 };
  const srv = http.createServer(async (q, r) => {
    const p = requestPath(q.url); if (p === null) { refuse(r, { status: 400 }); return; } S.log.push(p); // Stage 10B: safe-path.js
    if (S.delay) await sleep(S.delay);
    const x = resolveFile(S.root, p), f = x.file, rel = p.slice(1), ft = S.fault[rel];
    if (ft === 'drop') { q.socket.destroy(); return; }
    if (ft === 404 || x.status !== 200) { S.miss.push(p); r.writeHead(404); return r.end(); }
    let body = fs.readFileSync(f); if (ft === 'corrupt') { body = Buffer.from(body); body[body.length - 1] ^= 0xff; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': rel === 'sw.js' ? 'no-cache' : 'max-age=60' }); r.end(body);
  });
  return listenLoopback(srv).then((url) => { S.url = url; S.close = () => srv.close(); return S; }); // 127.0.0.1 only (Stage 10B)
}
(async () => {
  const REL = path.join(TMP, 'rel'), DEVB = path.join(TMP, 'dev'), REL2 = path.join(TMP, 'rel2');
  const inv = build(['--out', REL]), invDev = build(['--dev', '--out', DEVB]), inv2 = build(['--out', REL2, '--salt', 'update-test', '--touch', 'src/ui.js']);   // Phase 22B: unchanged files are copied, not downloaded, so the update changes ui.js for the failure test
  ok(inv.build !== inv2.build && inv.files === inv2.files, 'two builds of the same code with different ids (an update for the tests): ' + inv.build + ', ' + inv2.build);
  const srv = await server(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [], external = [];
  async function ctxNew(o) {
    o = o || {}; const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, serviceWorkers: 'allow' });
    await ctx.route((u) => !u.toString().startsWith(srv.url) && !/^(data|blob):/.test(u.toString()), (r) => { external.push(r.request().url()); r.abort(); });
    const page = await ctx.newPage(); page.setDefaultTimeout(120000); page.on('pageerror', (e) => errors.push(e.message));
    return { ctx, page, ev: (f, a) => page.evaluate(f, a) };
  }
  const state = (ev) => ev(() => (A.Offline ? A.Offline.state : 'none'));
  const waitState = (page, want, t) => page.waitForFunction((w) => A.Offline && w.indexOf(A.Offline.state) >= 0, want, { timeout: t || 120000 }).then(() => true).catch(() => false);
  const cacheInfo = (ev) => ev(async () => { const n = await caches.keys(); const out = {}; for (const k of n) out[k] = (await (await caches.open(k)).keys()).length; return out; });
  const toTitle = (page) => page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title', null, { timeout: 120000 });
  const newSave = (ev) => ev(() => { const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'Rowan', look: null }; A.Rules.addAmina(s, 'lumifern', 5); s.res.food = 500; ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: 1, state: 'built' }); }); s.flags.r1 = s.flags.r2 = true; s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.save(); return localStorage.getItem(A.Data.SAVE_KEY).length; });
  // the game itself re-saves when a page is hidden or closed, which refreshes its save time: compare everything else
  const VOLATILE = ['lastSaved', 'clock'];   // Phase 22B: the save also records the latest time it has seen (clock.hw)
  // Phase 22B: the game's own caches: a build's core (aminas-app-<build>), its detail packs (aminas-pack-<build>-<pack>), and aminas-meta
  const gameCaches = (ci) => Object.keys(ci).filter((n) => /^aminas-(app|pack)-/.test(n)).sort();
  const diffKeys = (a, b) => { const x = JSON.parse(a), y = JSON.parse(b); return [...new Set(Object.keys(x).concat(Object.keys(y)))].filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k])); };
  const saveRaw = (ev) => ev(() => localStorage.getItem(A.Data.SAVE_KEY));

  /* ===== 1. the release build ===== */
  if (on(1)) {
    srv.root = REL; srv.log = []; srv.miss = []; const { ctx, page, ev } = await ctxNew(); await page.goto(srv.url); await toTitle(page);
    const rel = await ev(() => ({ title: document.title, dev: A.Data.DEV_TOOLS, scen: !!A.UI.devScenarios, p15: !!A.Proto15, bench: !!A.Bench, build: window.AMINAS_BUILD && window.AMINAS_BUILD.id,
      man: !!document.querySelector('link[rel="manifest"][href="manifest.webmanifest"]'), apple: !!document.querySelector('link[rel="apple-touch-icon"]') && !!document.querySelector('meta[name="apple-mobile-web-app-capable"]'),
      fit: /viewport-fit=cover/.test(document.querySelector('meta[name="viewport"]').content) }));
    ok(rel.title === 'Aminas: Light & Shadow' && rel.man && rel.apple && rel.fit, 'the page: its title, manifest link, Apple home-screen tags, safe-area viewport');
    ok(rel.dev === false && !rel.scen && !rel.p15 && !rel.bench && rel.build === inv.build, 'release configuration: DEV_TOOLS false, no test scenarios, no prototype or benchmark code, build ' + rel.build);
    const man = await ev(async () => { const m = await (await fetch('manifest.webmanifest')).json(); const ic = []; for (const i of m.icons) { const b = await (await fetch(i.src)).blob(); const bm = await createImageBitmap(b); ic.push(i.sizes === bm.width + 'x' + bm.height); }
      const at = await (await fetch('icons/apple-touch-icon.png')).blob(); const ab = await createImageBitmap(at); return { m, icons: ic.every(Boolean) && ic.length === 4, apple: ab.width === 180 }; });
    ok(man.m.name === 'Aminas: Light & Shadow' && man.m.display === 'standalone' && man.m.orientation === 'landscape' && man.icons && man.apple, 'the manifest loads; its four icons and the 180 px Apple icon decode at their stated sizes');
    // URL switches and hidden taps of developer builds do nothing
    for (const q of ['?dev18', '?scene=livingpixel', '?p15=1', '?p16=1']) { await page.goto(srv.url + q); await toTitle(page); }
    const sw2 = await ev(() => ({ p15: !!A.Proto15, onboard: !!(A.Onboard16 && A.Onboard16.enabled && A.Onboard16.enabled()), scen: !!A.UI.devScenarios }));
    const taps = await ev(() => { A.UI.closeAll(); A.UI.settings(); const n0 = document.querySelectorAll('#modal-root .overlay').length, v = document.querySelector('[data-act="verTap"]'); for (let i = 0; i < 8; i++) v && v.click();
      const ovs = [...document.querySelectorAll('#modal-root .overlay')]; return { more: ovs.length - n0, dev: ovs.some((o) => /Developer|Test scenario|scenarios/i.test(o.textContent)), acts: A.Data.DEV_ACTS.filter((k) => A.UI.acts[k] && !/^\(\) => \{\}$|function \(\) \{\}/.test(String(A.UI.acts[k]))).length }; });
    ok(!sw2.p15 && !sw2.onboard && !sw2.scen && taps.more === 0 && !taps.dev, 'developer URL switches (?dev18, ?scene, ?p15, ?p16) and eight taps on the version line open nothing (no developer panel)');
    // local three.js: the 3D island and a 3D battle, with every outside host refused
    await page.goto(srv.url); await toTitle(page); await newSave(ev); await ev(() => { A.Perf.reportSlow = () => {}; A.UI.showIsland(true); });
    const isl = await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 90000 }).then(() => true).catch(() => false);
    const three = srv.log.filter((p) => /vendor\/three-0\.170\.0/.test(p));
    ok(isl && three.some((p) => /three\.module\.min\.js$/.test(p)), 'the 3D island renders with three.js 0.170.0 from the game\'s own folder (' + [...new Set(three)].length + ' vendor files)');
    await ev(() => { const s = A.State.state; A.UI.closeAll(); window.__run = A.Rules.startRun(s, A.Data.CAMPAIGN.starter.dungeons[0], [s.aminas[0].uid], {}); A.UI.nextEncounter(); });
    await page.waitForFunction(() => !!document.querySelector('#modal-root .overlay'), null, { timeout: 20000 }).catch(() => {});
    await ev(() => { const b = [...document.querySelectorAll('#modal-root .overlay button')].find((x) => /fight|begin|enter|battle/i.test(x.textContent) && !/back|leave/i.test(x.textContent)); if (b) b.click(); });
    const b3 = await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.stage && A.C3D && A.C3D.stats && A.C3D.stats() && A.C3D.stats().drawCalls > 0, null, { timeout: 60000 }).then(() => true).catch(() => false);
    ok(b3, 'a 3D battle draws (three.js local)' + (b3 ? '' : ': ' + JSON.stringify(await ev(() => ({ run: window.__run, scr: A.UI.screen, c3: A.C3D && A.C3D.stats && A.C3D.stats(), ov: (document.querySelector('#modal-root .overlay') || {}).textContent }))).slice(0, 300)));
    ok(srv.miss.length === 0, 'no request for a missing file (no 404s) while loading, the 3D island and a 3D battle' + (srv.miss.length ? ': ' + [...new Set(srv.miss)].slice(0, 4).join(' ') : ''));
    ok(external.length === 0, 'no request left localhost (' + external.length + ' refused' + (external.length ? ': ' + external.slice(0, 2).join(' ') : '') + ')');
    await ctx.close();
  }

  /* ===== 2 and 3. offline preparation, then an offline start ===== */
  if (on(2) || on(3)) {
    srv.root = REL; const { ctx, page, ev } = await ctxNew(); const seen = [];
    await page.exposeFunction('__of22', (s) => seen.push(s));
    await page.addInitScript(() => { const t = setInterval(() => { if (window.A && A.Offline && A.Offline.on) { clearInterval(t); window.__of22(A.Offline.state); A.Offline.on((o) => window.__of22(o.state + (o.state === 'preparing' ? ':' + o.done + '/' + o.total : ''))); } }, 5); });
    await page.goto(srv.url); await toTitle(page); await newSave(ev);
    const ready = await waitState(page, ['ready']) && await page.waitForFunction(() => A.Offline.packs.lite && A.Offline.packs.lite.state === 'ready', null, { timeout: 150000 }).then(() => true).catch(() => false); const st = await ev(async () => ({ ok: await A.Offline.verify(), total: A.Offline.total }));
    const ci = await cacheInfo(ev), name = 'aminas-app-' + inv.build;
    ok(ready && st.ok && ci[name] === inv.core.files + 1 && gameCaches(ci).join() === [name, 'aminas-pack-' + inv.build + '-lite'].join() && Object.keys(ci).length === 3, 'offline preparation completes and verifies: ' + inv.core.files + ' core files and the marker in "' + name + '", the phone\'s detail pack, the small aminas-meta record, nothing else (' + Object.keys(ci).join(', ') + ')');
    const order = seen.map((s) => s.split(':')[0]); const iReady = order.indexOf('ready'), iPrep = order.indexOf('preparing');
    ok(iPrep >= 0 && iReady > iPrep && seen.filter((s) => /^preparing:/.test(s)).length >= 2, 'the states go preparing (with file counts) before ready: ' + [...new Set(order)].join(' → '));
    const set1 = await ev(() => { A.UI.closeAll(); A.UI.settings(); const r = document.querySelector('.of22-row'); return r ? r.dataset.of22 + ' | ' + r.textContent : ''; });
    ok(/^ready \| Core game ready offline/.test(set1), 'Settings shows "Core game ready offline" (' + set1.slice(0, 60) + ')');
    const sv = await saveRaw(ev);
    if (on(3)) {
      await ctx.setOffline(true); srv.log = [];
      await page.reload(); await toTitle(page);
      const off = await ev(() => ({ onLine: navigator.onLine, ctl: !!navigator.serviceWorker.controller, build: window.AMINAS_BUILD.id, has: A.State.hasSave() }));
      // Phase 22B: Chromium's offline emulation does not cover the browser's own update check for /sw.js on a reload (seen intermittently)
      const gameReq = srv.log.filter((p) => p !== '/sw.js');
      ok(!off.onLine && off.ctl && off.build === inv.build && off.has && gameReq.length === 0, 'with the network off the game reopens from its offline copy (no request from the game reached the server) and finds the save' + (off.ctl && off.has && !gameReq.length ? '' : ' ' + JSON.stringify(off) + ' ' + srv.log.slice(0, 5).join(' ')));
      const sv2 = await saveRaw(ev); const dk = diffKeys(sv, sv2); ok(dk.every((k) => VOLATILE.includes(k)), 'the save is the same after preparing offline play and reopening (differs only in ' + (dk.join(', ') || 'nothing') + ')');
      await ev(() => { A.Perf.reportSlow = () => {}; A.UI.acts.continue ? A.UI.acts.continue() : A.UI.showIsland(true); });
      const isl = await page.waitForFunction(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 90000 }).then(() => true).catch(() => false);
      ok(isl, 'offline: the 3D island renders (three.js from the cache)');
      await ev(() => { A.State.state.settings.voxIsland = false; A.State.state.settings.creatures3d = false; A.Perf.apply && A.Perf.apply(); A.UI.showIsland(true); }); await sleep(1500);
      ok(await ev(() => A.UI.screen === 'island' && !!document.querySelector('#world') && !(A.VoxIsland && A.VoxIsland.ready())), 'offline: the 2D island works with 3D switched off');
      await ctx.setOffline(false);
    }
    await ctx.close();
  }

  /* ===== 4. offline gameplay smoke (developer build: same code and service worker, plus test scenarios) ===== */
  if (on(4)) {
    srv.root = DEVB; const { ctx, page, ev } = await ctxNew(); await page.goto(srv.url); await toTitle(page);
    ok(await waitState(page, ['ready']), 'developer build prepares offline play too (its caches are named aminas-app-dev-…, apart from release ones)');
    await ctx.setOffline(true); await page.reload(); await toTitle(page);
    await ev(() => { A.Perf.reportSlow = () => {}; const s = A.UI.devScenarios.t21cElite.make(); s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.sanitize(s); A.State.save(); A.UI.showIsland(true); });
    await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 90000 }).catch(() => {}); await sleep(800);
    const r = {};
    r.dungeon = await ev(() => { A.UI.closeAll(); A.UI.dungeons(null, 'heartwood'); return !!document.querySelector('.c21-box'); });
    await ev(() => { const s = A.State.state; A.UI.closeAll(); A.Rules.C21.startElite(s, 'heartwood', 'endure', s.aminas.slice(0, 3).map((a) => a.uid)); A.State.save(); A.UI.nextEncounter(); });
    await page.waitForFunction(() => !!document.querySelector('#modal-root .overlay'), null, { timeout: 15000 }).catch(() => {});
    await ev(() => { const b = [...document.querySelectorAll('#modal-root .overlay button')].find((x) => /fight|begin|enter|battle/i.test(x.textContent) && !/back|leave/i.test(x.textContent)); if (b) b.click(); });
    await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && !A.UI.B.busy, null, { timeout: 30000 }).catch(() => {});
    const m0 = await ev(() => A.State.state.aminas.slice(0, 3).map((a) => (a.m21 ? a.m21.x + a.m21.r * 1e6 : 0)).join());
    await ev(() => { const U = A.UI.B; U.b.foes.forEach((f) => (f.hp = 0)); U.b.enemy.hp = 0; U.b.over = true; U.b.result = 'win'; U.over = true; U.ctx.finish(U); }); await sleep(1500);
    r.battle = await ev(() => !!A.State.state.run && A.State.state.run.battle === 1);
    r.mastery = (await ev(() => A.State.state.aminas.slice(0, 3).map((a) => (a.m21 ? a.m21.x + a.m21.r * 1e6 : 0)).join())) !== m0;
    await ev(() => { A.UI.closeAll(); const s = A.State.state; A.Rules.abandonRun(s); A.UI.B = null; A.UI.showIsland(true); }); await sleep(1200);
    r.collect = await ev(() => { const s = A.State.state, n = s.aminas.length; A.Rules.addAmina(s, 'zeep', 3); A.State.save(); return A.State.state.aminas.length === n + 1; });
    r.build = await ev(() => { const s = A.State.state, W = A.World, D = A.Data, iid = s.currentIsland; Object.keys(s.res).forEach((k) => (s.res[k] = 1e6));
      const t = Object.keys(D.BUILDINGS).find((k) => W.canBuildInfo(s, k, iid).ok); if (!t) return 'no buildable type';
      for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const c = W.canPlace(s, iid, t, x, y, 0); if (c && (c === true || c.ok)) { const out = W.buildNew(s, iid, t, x, y, 0); A.State.save(); return !!(out && out.ok) || JSON.stringify(out); } } return 'no free spot'; });
    r.shop = await ev(() => { A.UI.closeAll(); A.UI.mastery('shop'); return document.querySelectorAll('.m21-item').length > 0; });
    r.exportImport = await ev(async () => { const F = A.SaveFile, s = A.State.state; const file = F.make ? F.make(s) : F.exportFile(s); const txt = typeof file === 'string' ? file : file.text || JSON.stringify(file); const p = F.parse(txt); return !!(p && p.ok); });
    ok(r.dungeon && r.battle && r.mastery, 'offline: an Elite dungeon opens, a battle is won, Mastery XP is paid');
    ok(r.collect && r.shop, 'offline: an Amina joins the collection; the Starlight shop opens');
    ok(r.build === true, 'offline: a building is placed on the island' + (r.build === true ? '' : ' (' + r.build + ')'));
    ok(r.exportImport, 'offline: a save file is made and read back (export and import checks)');
    await ctx.setOffline(false); await ctx.close();
  }

  /* ===== 5. failures ===== */
  if (on(5)) {
    // a file served wrong: the hash check refuses it; nothing is kept; the game itself still runs online
    srv.root = REL; srv.fault = { 'assets/portraits/zeep.webp': 'corrupt' };
    { const { ctx, page, ev } = await ctxNew(); await page.goto(srv.url); await toTitle(page);
      const f = await waitState(page, ['failed']); await page.waitForFunction(() => A.Offline.reg && !A.Offline.reg.installing, null, { timeout: 60000 }).catch(() => {});
      const ci = await cacheInfo(ev); const t = await ev(() => A.Offline.text()[0]);
      ok(f && Object.keys(ci).length === 0 && /failed/.test(t), 'a file that fails its SHA-256 check: preparation fails, no partial cache is kept, "Offline preparation failed"' + (f && !Object.keys(ci).length ? '' : ' ' + JSON.stringify({ f, ci, t, why: await ev(() => A.Offline.why) })));
      ok(await ev(() => A.UI.screen === 'title' && !!A.Data), 'the game keeps running online after the failure'); await ctx.close(); }
    srv.fault = { 'assets/portraits/pyrohawk.webp': 404 };   // Phase 22B: a core file (a High-detail model is not downloaded on a phone at all)
    { const { ctx, page, ev } = await ctxNew(); await page.goto(srv.url); await toTitle(page);
      const f = await waitState(page, ['failed']); await page.waitForFunction(() => A.Offline.reg && !A.Offline.reg.installing, null, { timeout: 60000 }).catch(() => {}); const ci = await cacheInfo(ev);
      ok(f && Object.keys(ci).length === 0, 'a missing file (404): preparation fails cleanly' + (f && !Object.keys(ci).length ? '' : ' ' + JSON.stringify({ f, ci, st: await state(ev), why: await ev(() => A.Offline.why) }))); await ctx.close(); }
    // the connection lost mid-preparation, then back: it tries again and completes
    srv.fault = {}; srv.delay = 25;
    { const { ctx, page, ev } = await ctxNew(); await page.goto(srv.url); await toTitle(page);
      await page.waitForFunction(() => A.Offline && A.Offline.state === 'preparing' && A.Offline.done > 5, null, { timeout: 60000 }).catch(() => {});
      await ctx.setOffline(true); const f = await waitState(page, ['failed', 'offline'], 60000); const st1 = await state(ev);
      await page.waitForFunction(() => A.Offline.reg && !A.Offline.reg.installing, null, { timeout: 60000 }).catch(() => {});   // the worker has finished failing
      ok(f && Object.keys(await cacheInfo(ev)).length === 0, 'connection lost while preparing: it stops (' + st1 + ') and keeps no partial copy');
      srv.delay = 0; await ctx.setOffline(false); await ev(() => window.dispatchEvent(new Event('online')));
      ok(await waitState(page, ['ready'], 120000), 'connection back: preparation runs again and completes');
      await ctx.close(); }
    // a slow connection (80 ms a file): slower, still complete
    srv.delay = 80;
    { const { ctx, page } = await ctxNew(); const t0 = Date.now(); await page.goto(srv.url); await toTitle(page); const ok1 = await waitState(page, ['ready'], 300000);
      ok(ok1, 'a slow connection (80 ms a file): preparation completes in ' + Math.round((Date.now() - t0) / 1000) + ' s'); await ctx.close(); }
    srv.delay = 0;
    // no connection and nothing prepared: the browser cannot open the game, and nothing pretends otherwise
    { const { ctx, page } = await ctxNew(); await ctx.setOffline(true); const e = await page.goto(srv.url).then(() => null).catch((x) => x.message);
      ok(!!e && /ERR_INTERNET_DISCONNECTED/.test(e), 'first launch with no connection and nothing prepared: the browser\'s own offline error (a web app cannot start before its files arrive)'); await ctx.close(); }
  }

  /* ===== 6. updates and saves ===== */
  if (on(6)) {
    srv.root = REL; srv.fault = {}; const { ctx, page, ev } = await ctxNew(); await page.goto(srv.url); await toTitle(page); await newSave(ev);
    await waitState(page, ['ready']); await page.waitForFunction(() => A.Offline.packs.lite && A.Offline.packs.lite.state === 'ready', null, { timeout: 150000 }).catch(() => {}); await page.reload(); await toTitle(page); await ev(() => A.State.save());   // the save as the game itself writes it after loading it
    const sv = await saveRaw(ev);
    ok(await ev(() => !!navigator.serviceWorker.controller), 'build 1 is in charge after a reopen');
    // a new build whose preparation fails: build 1 stays in charge, its cache untouched
    srv.root = REL2; srv.fault = { 'src/ui.js': 'corrupt' };
    await ev(async () => (await new Promise((r) => { const t = setInterval(() => { if (A.Offline.reg) { clearInterval(t); r(A.Offline.reg); } }, 50); })).update().catch(() => {})); await page.waitForFunction(() => A.Offline.update && A.Offline.update.state === 'failed', null, { timeout: 120000 }).catch(() => {}); await page.waitForFunction(() => A.Offline.reg && !A.Offline.reg.installing, null, { timeout: 60000 }).catch(() => {}); await sleep(500);
    const ci1 = await cacheInfo(ev);
    ok(gameCaches(ci1).join() === ['aminas-app-' + inv.build, 'aminas-pack-' + inv.build + '-lite'].join() && ci1['aminas-app-' + inv.build] === inv.core.files + 1, 'a new build that fails to prepare: the working build\'s caches are untouched and no second build\'s cache is left (' + JSON.stringify(ci1) + ')');
    await ctx.setOffline(true); await page.reload(); await toTitle(page);
    ok(await ev((b) => window.AMINAS_BUILD.id === b && A.State.hasSave(), inv.build), '… and the game still opens offline on the working build, with the save');
    await ctx.setOffline(false);
    // a new build that prepares correctly: stored beside build 1, not activated while the game is open
    srv.fault = {}; await ev(async () => (await new Promise((r) => { const t = setInterval(() => { if (A.Offline.reg) { clearInterval(t); r(A.Offline.reg); } }, 50); })).update().catch(() => {}));
    const upd = await page.waitForFunction(() => A.Offline.update && A.Offline.update.state === 'ready', null, { timeout: 150000 }).then(() => true).catch(() => false); await sleep(500); const ci2 = await cacheInfo(ev);
    ok(upd && ci2['aminas-app-' + inv.build] && ci2['aminas-app-' + inv2.build] === inv2.core.files + 1, 'a new build prepares beside the working one ("update ready")' + (upd ? '' : ' ' + JSON.stringify(ci2)));
    await page.reload(); await toTitle(page);
    ok(await ev((b) => window.AMINAS_BUILD.id === b, inv.build), 'while a game window stays open, the new build does not take over (even across a reload)');
    { const dk = diffKeys(sv, await saveRaw(ev)); ok(dk.every((k) => VOLATILE.includes(k)), 'the save is unchanged through the failed and the prepared update (differs only in ' + (dk.join(', ') || 'nothing') + ')'); }
    // every window closed, then reopened: the new build takes over, old caches are removed, the save is kept
    const p2 = await ctx.newPage(); await page.close(); await sleep(500); await p2.goto(srv.url); await p2.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title', null, { timeout: 120000 });
    await p2.waitForFunction((b) => navigator.serviceWorker.controller && window.AMINAS_BUILD.id === b, inv2.build, { timeout: 30000 }).catch(() => {});
    if ((await p2.evaluate(() => window.AMINAS_BUILD.id)) !== inv2.build) { await p2.reload(); await p2.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title', null, { timeout: 120000 }); }
    const after = await p2.evaluate(async () => ({ build: window.AMINAS_BUILD.id, caches: await caches.keys(), save: localStorage.getItem(A.Data.SAVE_KEY), keys: Object.keys(localStorage).filter((k) => /^aminas/.test(k)).sort() }));
    ok(after.build === inv2.build && after.caches.filter((n) => /^aminas-(app|pack)-/.test(n)).sort().join() === ['aminas-app-' + inv.build, 'aminas-app-' + inv2.build, 'aminas-pack-' + inv.build + '-lite', 'aminas-pack-' + inv2.build + '-lite'].sort().join(), 'with every game window closed the new build takes over on the next launch; the previous build is kept as a fallback (Phase 22B), nothing else (' + after.caches.join(', ') + ')');
    ok(diffKeys(sv, after.save).every((k) => VOLATILE.includes(k)) && after.keys.indexOf('aminas-light-shadow-save-v1') >= 0, 'the save survives the update untouched (' + after.keys.join(', ') + ')');
    await ctx.close();
  }

  /* ===== 7. launch experience (release build): title, the readiness line, portrait, safe areas ===== */
  if (on(7)) {
    srv.root = REL; srv.fault = {}; srv.delay = 0; const SH = process.env.SHOTS22A;
    for (const [w, h, name] of [[844, 390, 'landscape'], [390, 844, 'portrait']]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: SH ? 2 : 1, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); page.setDefaultTimeout(120000); page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(srv.url); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title', null, { timeout: 120000 });
      if (name === 'landscape') {
        await page.waitForFunction(() => A.Offline && A.Offline.state === 'ready', null, { timeout: 120000 }).catch(() => {}); await sleep(400);
        const t = await page.evaluate(() => ({ title: document.title, line: (document.querySelector('.title-wrap .of22-row') || {}).textContent || '', menu: document.querySelectorAll('.title-wrap .menu .btn').length, rot: getComputedStyle(document.querySelector('#rotate')).display }));
        ok(t.title === 'Aminas: Light & Shadow' && /Core game ready offline/.test(t.line) && t.menu >= 3 && t.rot === 'none', 'landscape launch: the existing title screen, its menu, and a one-line offline status under it');
        if (SH) await page.screenshot({ path: path.join(SH, 'p22-title.jpg'), type: 'jpeg', quality: 85 });
        await page.evaluate(() => { A.UI.settings(); }); await sleep(700); await page.evaluate(() => { const r = document.querySelector('.sh-body .of22-slot'), b = r && r.closest('.sh-body'); if (b) b.scrollTop = r.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - 30; }); await sleep(800); if (SH) await page.screenshot({ path: path.join(SH, 'p22-settings.jpg'), type: 'jpeg', quality: 85 });
      } else {
        const r = await page.evaluate(() => ({ rot: getComputedStyle(document.querySelector('#rotate')).display, txt: document.querySelector('#rotate').textContent, app: getComputedStyle(document.querySelector('#app')).visibility }));
        ok(r.rot === 'flex' && /rotate/i.test(r.txt) && r.app === 'hidden', 'portrait: the existing "Please rotate" screen covers the game (the manifest asks for landscape too)');
        if (SH) await page.screenshot({ path: path.join(SH, 'p22-portrait.jpg'), type: 'jpeg', quality: 85 });
      }
      await ctx.close();
    }
  }

  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + [...new Set(errors)].slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log('\nbrowser offline 22A: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
