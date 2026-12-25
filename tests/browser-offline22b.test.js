// Phase 22B, real-browser checks (Chromium + Playwright on http://127.0.0.1, a secure origin; NOT Safari, NOT an
// iPhone). Builds are made into a temporary folder and served by a small server that can swap builds, fail, corrupt,
// delay or drop files. Sections (ONLY=…):
//  1. quality packs: a phone prepares the core game and Standard detail only; a computer the core and High detail;
//     "keep every detail level" downloads the rest; a corrupted pack fails alone; offline, Battery Saver without its
//     pack uses a stored model; a computer offline cannot pick High detail it does not have, and is told why
//  2. updates: found, downloaded beside the working version (unchanged files copied, not downloaded), "update ready";
//     refused during a dungeon run, with a sheet open, and with a second game window; "Later"; "Restart to update"
//     from the island saves first and comes back on the new version; the previous version is kept, a third build
//     removes the oldest; storage measured with two and three versions present
//  3. recovery: connection lost, a server error, a corrupted file, a missing file, storage full, the browser closed
//     mid-download; the working version stays playable offline every time; the current version's core damaged: the
//     kept previous version (same save schema) serves the page
//  4. saves through versions: a new game, a finished campaign with Mastery, Stars, Starlight, cosmetics, buildings,
//     trial, Elite and Ascended records and achievements, through a successful, a failed and an interrupted update;
//     a save from a newer version is left untouched by an older one
//  5. Safari and Home Screen: two separate storages; export in one, import in the other and back; the file checked
//     before anything changes; a damaged file refused; overwrite confirmation; the undo copy
// Run: node tests/browser-offline22b.test.js        Env: ONLY=12345
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('FAIL  ' + m); } };
const { requestPath, resolveFile, refuse, listenLoopback } = require('./safe-path'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const ONLY = process.env.ONLY || '', on = (n) => !ONLY || ONLY.indexOf(String(n)) >= 0;
// files an update build really changes (unchanged files are copied from the working version, never downloaded)
const TOUCHED = ['src/ui.js', 'src/rules.js', 'src/world.js', 'src/ui2.js'];
const ROOT = path.join(__dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'aminas22b-'));
const build = (args) => { const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js')].concat(args), { encoding: 'utf8' }); if (r.status) throw new Error(r.stdout + r.stderr); return JSON.parse(fs.readFileSync(path.join(args[args.indexOf('--out') + 1], 'asset-inventory.json'))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.md': 'text/plain' };
function server() {
  const S = { root: null, log: [], fault: {}, delay: 0, served: 0, held: [], onHold: null };
  const srv = http.createServer(async (q, r) => {
    const p = requestPath(q.url); if (p === null) { refuse(r, { status: 400 }); return; } S.log.push(p); // Stage 10B: safe-path.js
    if (S.delay) await sleep(typeof S.delay === 'function' ? S.delay(p) : S.delay);
    const x = resolveFile(S.root, p), f = x.file, rel = p.slice(1), ft = S.fault[rel] || (S.fault['*glb'] && /\.glb$/.test(rel) ? S.fault['*glb'] : null);
    if (ft === 'drop') { q.socket.destroy(); return; }
    // 'hold': keep this request outstanding (no response) until the test cuts the connection (Stage 10A)
    if (ft === 'hold') { const h = { path: rel, socket: q.socket, res: r, answered: false }; r.on('finish', () => (h.answered = true)); S.held.push(h); if (S.onHold) { const f = S.onHold; S.onHold = null; f(h); } return; }
    if (ft === 500) { r.writeHead(500); return r.end('server error'); }
    if (ft === 404 || x.status !== 200) { r.writeHead(404); return r.end(); }
    let body = fs.readFileSync(f); if (ft === 'corrupt') { body = Buffer.from(body); body[body.length - 1] ^= 0xff; }
    S.served += body.length;
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': /^(sw\.js|index\.html|build-info\.js)$/.test(rel) ? 'no-cache' : 'max-age=60' }); r.end(body);
  });
  return listenLoopback(srv).then((url) => { S.url = url; S.close = () => srv.close(); return S; }); // 127.0.0.1 only (Stage 10B)
}
(async () => {
  const V1 = path.join(TMP, 'v1'), V2 = path.join(TMP, 'v2'), V3 = path.join(TMP, 'v3'), DV = path.join(TMP, 'dev');
  const inv1 = build(['--out', V1]), inv2 = build(['--out', V2, '--salt', 'update-2', '--touch', TOUCHED.join()]), inv3 = build(['--out', V3, '--salt', 'update-3', '--touch', TOUCHED.join()]), invD = build(['--dev', '--out', DV]);
  ok(inv1.core.files > 0 && inv1.packs.lite && inv1.packs.full && inv1.packs.saver && inv1.build !== inv2.build && inv2.build !== inv3.build, 'three release builds of the same code (an update and a second update for the tests), with a core and three packs');
  const srv = await server(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [], external = [];
  async function ctxNew(o) {
    o = o || {}; const ctx = await browser.newContext(Object.assign({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, serviceWorkers: 'allow' }, o.desktop ? { hasTouch: false, isMobile: false, viewport: { width: 1280, height: 720 } } : {}, o.ctx || {}));
    await ctx.route((u) => !u.toString().startsWith(srv.url) && !/^(data|blob):/.test(u.toString()), (r) => { external.push(r.request().url()); r.abort(); });
    const page = await ctx.newPage(); page.setDefaultTimeout(150000); page.on('pageerror', (e) => errors.push(e.message));
    return { ctx, page, ev: (f, a) => page.evaluate(f, a) };
  }
  const toTitle = (page) => page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title', null, { timeout: 150000 }).catch(async (e) => {
    const d = await page.evaluate(() => ({ url: location.href, screen: window.A && A.UI && A.UI.screen, build: window.AMINAS_BUILD && AMINAS_BUILD.id, ctl: !!navigator.serviceWorker.controller, off: window.A && A.Offline && A.Offline.state, body: document.body ? document.body.innerText.slice(0, 200) : '' })).catch((x) => String(x));
    console.log('  info  the title screen did not appear: ' + JSON.stringify(d) + ' errors: ' + errors.slice(-3).join(' | ')); throw e; });
  const waitState = (page, want, t) => page.waitForFunction((w) => A.Offline && w.indexOf(A.Offline.state) >= 0, want, { timeout: t || 150000 }).then(() => true).catch(() => false);
  const waitPack = (page, p, want, t) => page.waitForFunction(([p, w]) => A.Offline && A.Offline.packs[p] && w.indexOf(A.Offline.packs[p].state) >= 0, [p, want], { timeout: t || 150000 }).then(() => true).catch(() => false);
  const waitUpd = (page, want, t) => page.waitForFunction((w) => A.Offline && A.Offline.update && w.indexOf(A.Offline.update.state) >= 0, want, { timeout: t || 150000 }).then(() => true).catch(() => false);
  const cacheBytes = (ev) => ev(async () => { let n = 0; for (const k of await caches.keys()) { if (!/^aminas-/.test(k)) continue; const c = await caches.open(k); for (const r of await c.keys()) { const x = await c.match(r); n += (await x.arrayBuffer()).byteLength; } } return n; });
  const cacheInfo = (ev) => ev(async () => { const n = await caches.keys(); const out = {}; for (const k of n) out[k] = (await (await caches.open(k)).keys()).length; return out; });
  // Chromium looks for a new version by itself a second or two after a page opens, so a failed update is often tried a
  // second time. Wait until every attempt is over (failed, nothing installing, and still so 2.5 s later) before looking at
  // what was kept: then the check covers each attempt, instead of catching the next one half way through.
  const allFailed = (page) => page.evaluate(async () => { const over = () => A.Offline.update && A.Offline.update.state === 'failed' && !A.Offline.reg.installing; let t0 = 0; const end = Date.now() + 90000;
    while (Date.now() < end) { if (!over()) t0 = 0; else if (!t0) t0 = Date.now(); else if (Date.now() - t0 > 2500) return true; await new Promise((r) => setTimeout(r, 50)); } return false; });
  const settled = (page) => page.waitForFunction(() => A.Offline && (!A.Offline.reg || !A.Offline.reg.installing), null, { timeout: 120000 }).catch(() => {});
  const newSave = (ev) => ev(() => { const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'Rowan', look: null }; A.Rules.addAmina(s, 'lumifern', 5); s.res.food = 500; ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: 1, state: 'built' }); }); s.flags.r1 = s.flags.r2 = true; s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.save(); });
  const saveRaw = (ev) => ev(() => localStorage.getItem(A.Data.SAVE_KEY));
  const VOLATILE = ['lastSaved', 'clock'];
  const diffKeys = (a, b) => { const x = JSON.parse(a), y = JSON.parse(b); return [...new Set(Object.keys(x).concat(Object.keys(y)))].filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k])); };
  const same = (a, b) => diffKeys(a, b).every((k) => VOLATILE.includes(k));
  const island = async (page, ev) => { await ev(() => { A.Perf.reportSlow = () => {}; A.UI.showIsland(true); }); return page.waitForFunction(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 120000 }).then(() => true).catch(() => false); };
  // a farm on the island (its building model is the one quality packs carry)
  const farm = (ev) => ev(() => { const s = A.State.state, W = A.World, iid = s.currentIsland; Object.keys(s.res).forEach((k) => (s.res[k] = 1e6));
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const c = W.canPlace(s, iid, 'farm', x, y, 0); if (c && (c === true || c.ok)) { const r = W.buildNew(s, iid, 'farm', x, y, 0); if (r && r.ok) { const b = s.buildings[r.id] || Object.values(s.buildings).find((q) => q.type === 'farm'); if (b) { b.state = 'built'; b.level = Math.max(1, b.level); } A.State.save(); return true; } } } return false; });
  const modelState = (page) => page.evaluate(async () => { const m = await import(new URL('src/3d/modelslots.js', document.baseURI).href); return (m.signature() || '').split('|').filter(Boolean); });

  /* ===== 1. quality packs ===== */
  if (on(1)) {
    srv.root = V1; srv.fault = {}; srv.delay = 0;
    { const { ctx, page, ev } = await ctxNew(); srv.served = 0; srv.log = []; await page.goto(srv.url); await toTitle(page);
      ok(await waitState(page, ['ready']) && await waitPack(page, 'lite', ['ready']), 'a phone: the core game, then Standard detail, ready offline');
      await sleep(1500); const ci = await cacheInfo(ev), names = Object.keys(ci).sort();
      ok(names.join() === ['aminas-app-' + inv1.build, 'aminas-meta', 'aminas-pack-' + inv1.build + '-lite'].sort().join() && ci['aminas-app-' + inv1.build] === inv1.core.files + 1 && ci['aminas-pack-' + inv1.build + '-lite'] === inv1.packs.lite.files + 1,
        'a phone stores the core (' + inv1.core.files + ' files) and Standard detail (' + inv1.packs.lite.files + ') only: ' + names.join(', '));
      const glbs = [...new Set(srv.log.filter((p) => /\.glb$/.test(p)))];
      ok(glbs.length && glbs.every((p) => /-lite\.glb$/.test(p)), 'it downloads no High-detail or Battery Saver model (' + glbs.join(', ') + ')');
      const txt = await ev(() => { A.UI.closeAll(); A.UI.settings(); const s = document.querySelector('.sh-body .of22-slot'); return s ? s.textContent.replace(/\s+/g, ' ') : ''; });
      const tx = txt.replace(/\s+/g, '');
      ok(/Coregamereadyoffline/.test(tx) && /StandarddetailthisdeviceReadyoffline/.test(tx) && /Highdetail\(computers\)Notdownloaded\([\d.]+MB\)Download/.test(tx) && /BatterySaverdetailNotdownloaded\([\d.]+MB\)/.test(tx) && /Keepeverydetailleveloffline\([\d.]+MBmore\)/.test(tx),
        'Settings: core ready, this device\'s pack ready, the others "not downloaded" with their sizes and a Download button, "keep every detail level" with the extra size' + ' [' + txt.slice(0, 300) + ']');
      // keep every detail level: the rest arrives, verified
      await ev(() => A.Offline.setKeepAll(true));
      ok(await waitPack(page, 'full', ['ready']) && await waitPack(page, 'saver', ['ready']), '"Keep every detail level offline" downloads High detail and Battery Saver detail too');
      await ev(() => A.Offline.setKeepAll(false));
      await ctx.close(); }
    { const { ctx, page, ev } = await ctxNew({ desktop: true }); srv.log = []; await page.goto(srv.url); await toTitle(page);
      ok(await waitState(page, ['ready']) && await waitPack(page, 'full', ['ready']), 'a computer at High: the core game and High detail');
      await sleep(1000); const names = Object.keys(await cacheInfo(ev)).sort(); ok(!names.some((n) => /-lite$|-saver$/.test(n)), 'nothing else is stored on the computer: ' + names.join(', '));
      // offline, choosing Balanced is fine (High detail is stored); offline with only High detail stored, Battery Saver uses High detail's file
      await newSave(ev); await farm(ev); await ctx.setOffline(true); await page.reload(); await toTitle(page);
      ok(await island(page, ev), 'offline on the computer: the island in 3D');
      await ev(() => { A.State.state.settings.batterySaver = true; A.Perf.apply(); A.UI.showIsland(true); }); await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 90000 }).catch(() => {}); await sleep(2500);
      const sig = await modelState(page); ok(sig.some((x) => /^farm:assets\/models\/farm\.glb:ready$/.test(x)), 'offline, Battery Saver without its pack: the farm uses the stored High-detail model instead (' + sig.join(' ') + ')');
      // a computer offline cannot switch to a detail level it does not have
      await ev(() => { A.State.state.settings.batterySaver = false; A.Perf.apply(); A.State.state.settings.quality = 'balanced'; });
      const g = await ev(() => { const ok1 = A.Offline.packs.full.state === 'ready'; A.Offline.packs.full.state = 'absent'; let toast = ''; const t0 = A.UI.toast; A.UI.toast = (m) => { toast = m; }; A.UI.acts.setSeg({ dataset: { k: 'quality', v: 'high' } }); A.UI.toast = t0; A.Offline.packs.full.state = ok1 ? 'ready' : 'absent'; return { q: A.State.state.settings.quality, toast }; });
      ok(g.q === 'balanced' && /High detail is not stored/.test(g.toast), 'offline without High detail stored, choosing High keeps Balanced and says why');
      await ctx.setOffline(false); await ctx.close(); }
    // a pack that fails its check fails alone; the core stays ready
    srv.fault = { 'assets/models/farm-lite.glb': 'corrupt' };
    { const { ctx, page, ev } = await ctxNew(); await page.goto(srv.url); await toTitle(page);
      ok(await waitState(page, ['ready']) && await waitPack(page, 'lite', ['failed']), 'a corrupted Standard-detail model: that pack fails, the core game stays ready');
      await sleep(800); ok(!(await cacheInfo(ev))['aminas-pack-' + inv1.build + '-lite'], 'nothing of the failed pack is kept');
      // offline with no pack at all: the island still draws, with its built-in buildings
      await newSave(ev); await farm(ev); await ctx.setOffline(true); await page.reload(); await toTitle(page);
      ok(await island(page, ev), 'offline with no detail pack stored: the 3D island still draws (built-in building models)');
      await ctx.setOffline(false); await ctx.close(); }
    srv.fault = {};
  }

  /* ===== 2. updates ===== */
  if (on(2)) {
    srv.root = V1; srv.fault = {}; srv.delay = 0;
    const { ctx, page, ev } = await ctxNew(); await page.goto(srv.url); await toTitle(page); await newSave(ev);
    await waitState(page, ['ready']); await waitPack(page, 'lite', ['ready']); await page.reload(); await toTitle(page); await ev(() => A.State.save()); const sv = await saveRaw(ev);
    const est1 = await ev(async () => (await navigator.storage.estimate()).usage);
    // a new version appears on the server
    srv.root = V2; srv.served = 0;
    await ev(async () => (await new Promise((r) => { const t = setInterval(() => { if (A.Offline.reg) { clearInterval(t); r(A.Offline.reg); } }, 50); })).update());
    ok(await waitUpd(page, ['downloading', 'ready']), 'an update is found and downloads beside the working version');
    ok(await waitUpd(page, ['ready']), 'the update is ready');
    const u = await ev(() => Object.assign({}, A.Offline.update)); const est2 = await ev(async () => (await navigator.storage.estimate()).usage);
    ok(u.fetched <= TOUCHED.length + 3 && u.fetched >= TOUCHED.length && u.reused >= inv2.core.files - TOUCHED.length - 3, 'unchanged files are copied from the working version, not downloaded (' + u.fetched + ' downloaded, ' + u.reused + ' copied, ' + srv.served + ' bytes served)');
    const ci = await cacheInfo(ev);
    ok(ci['aminas-app-' + inv1.build] && ci['aminas-app-' + inv2.build] === inv2.core.files + 1 && ci['aminas-pack-' + inv2.build + '-lite'] === inv2.packs.lite.files + 1, 'the new version prepared its core and the same detail pack, beside the working one');
    // not during a run, not with a sheet open, not with two windows
    await island(page, ev);
    const r1 = await ev(() => { const s = A.State.state; A.Rules.startRun(s, A.Data.CAMPAIGN.starter.dungeons[0], [s.aminas[0].uid], {}); const r = A.Offline.applyUpdate(); A.Rules.abandonRun(s); return r; });
    ok(!r1.ok && /dungeon or trial/.test(r1.why), 'refused during a dungeon or trial run ("' + r1.why + '")');
    const r2 = await ev(() => { A.UI.closeAll(); const ov = A.UI.collection(); const open = !!document.querySelector('#modal-root .overlay'); const r = open ? A.Offline.applyUpdate() : { ok: false, why: 'the collection did not open' }; A.UI.closeAll(); return Object.assign({ open }, r); });
    ok(r2.open && !r2.ok && /Close any open window/.test(r2.why), 'refused while a sheet (the collection) is open');
    const r3 = await ev(() => { A.UI.screen = 'battle'; const r = A.Offline.safe(); A.UI.screen = 'island'; return r; });
    ok(!r3.ok, 'refused during a battle');
    const p2 = await ctx.newPage(); await p2.goto(srv.url); await p2.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title', null, { timeout: 120000 });
    await ev(() => { A.UI.closeAll(); A.UI.settings(); }); await ev(() => document.querySelector('[data-act="of22Update"]').click());
    await page.waitForFunction(() => A.Offline.update && /other Aminas windows/.test(A.Offline.update.refused || ''), null, { timeout: 15000 }).catch(() => {});
    ok(await ev((b) => window.AMINAS_BUILD.id === b && /other Aminas windows/.test(A.Offline.update.refused || ''), inv1.build), 'with a second game window open the update is refused, and the player is told to close it');
    await p2.close(); await sleep(500);
    // "Later" keeps it waiting; a reload keeps the working version
    await ev(() => A.Offline.later()); await page.reload(); await toTitle(page);
    await waitUpd(page, ['ready'], 30000); await page.waitForFunction(() => A.Offline.update && !!A.Offline.update.build, null, { timeout: 30000 }).catch(() => {});
    ok(await ev((b) => window.AMINAS_BUILD.id === b && A.Offline.update && A.Offline.update.state === 'ready', inv1.build), '"Later": the game stays on the working version, with the update still ready');
    // restart to update, from the island, with one window: saved first, back on the new version
    await island(page, ev); await ev(() => { A.State.state.res.gold = 4321; A.UI.closeAll(); A.UI.settings(); }); const pre1 = await ev(() => { A.State.save(); return localStorage.getItem(A.Data.SAVE_KEY); });
    const nav = page.waitForNavigation({ timeout: 60000 }).catch(() => null); await ev(() => document.querySelector('[data-act="of22Update"]').click()); await nav; await toTitle(page);
    const after = await ev(() => ({ b: window.AMINAS_BUILD.id, gold: JSON.parse(localStorage.getItem(A.Data.SAVE_KEY)).res.gold, ctl: !!navigator.serviceWorker.controller }));
    const post1 = await saveRaw(ev);
    ok(after.b === inv2.build && after.gold === 4321 && after.ctl && same(pre1, post1), '"Restart to update" saves first, restarts and comes back on the new version, with the save exactly as it was' + (same(pre1, post1) ? '' : ' (changed: ' + diffKeys(pre1, post1).join(', ') + ')'));
    await sleep(1000); const ci2 = await cacheInfo(ev);
    ok(ci2['aminas-app-' + inv1.build] && ci2['aminas-app-' + inv2.build], 'the previous version is kept beside the new one');
    // a third version: the oldest is removed once it takes over
    srv.root = V3; await ev(async () => (await new Promise((r) => { const t = setInterval(() => { if (A.Offline.reg) { clearInterval(t); r(A.Offline.reg); } }, 50); })).update()); await waitUpd(page, ['ready']); const est3 = await ev(async () => (await navigator.storage.estimate()).usage);
    await island(page, ev); await ev(() => { A.UI.closeAll(); A.UI.settings(); }); const pre2 = await ev(() => { A.State.save(); return localStorage.getItem(A.Data.SAVE_KEY); }); const nav3 = page.waitForNavigation({ timeout: 60000 }).catch(() => null); await ev(() => document.querySelector('[data-act="of22Update"]').click()); await nav3; await toTitle(page); await sleep(1500);
    const ci3 = Object.keys(await cacheInfo(ev)).sort();
    ok(!ci3.some((n) => n.indexOf(inv1.build) >= 0) && ci3.some((n) => n === 'aminas-app-' + inv2.build) && ci3.some((n) => n === 'aminas-app-' + inv3.build), 'after a second update only the new and the previous version remain (' + ci3.join(', ') + ')');
    const est4 = await ev(async () => (await navigator.storage.estimate()).usage), cb4 = await cacheBytes(ev);
    console.log('  info  storage (Chromium estimate): one version ' + (est1 / 1048576).toFixed(1) + ' MB, update prepared ' + (est2 / 1048576).toFixed(1) + ' MB, three present ' + (est3 / 1048576).toFixed(1) + ' MB, after the second update ' + (est4 / 1048576).toFixed(1) + ' MB (Chromium frees removed caches lazily); bytes actually stored after the second update: ' + (cb4 / 1048576).toFixed(1) + ' MB (two versions)');
    { const post2 = await saveRaw(ev); ok(same(pre2, post2), 'the second update leaves the save exactly as it was too' + (same(pre2, post2) ? '' : ' (changed: ' + diffKeys(pre2, post2).join(', ') + ')')); }
    // offline on the new version
    await ctx.setOffline(true); await page.reload(); await toTitle(page);
    ok(await ev((b) => window.AMINAS_BUILD.id === b, inv3.build) && await island(page, ev), 'offline after updating: the new version opens and draws the 3D island');
    await ctx.setOffline(false); await ctx.close();
  }

  /* ===== 3. recovery ===== */
  if (on(3)) {
    const prep = async (o) => { srv.root = V1; srv.fault = {}; srv.delay = 0; const c = await ctxNew(o); await c.page.goto(srv.url); await toTitle(c.page); await newSave(c.ev); await waitState(c.page, ['ready']); await waitPack(c.page, 'lite', ['ready']); await c.page.reload(); await toTitle(c.page); return c; };
    const stillWorks = async (c, label) => { await c.ctx.setOffline(true); await c.page.reload(); await toTitle(c.page); const r = await c.ev((b) => window.AMINAS_BUILD.id === b && A.State.hasSave(), inv1.build); const i = r && await island(c.page, c.ev); await c.ctx.setOffline(false); ok(r && i, label + ': the working version still opens offline, with the save and the 3D island'); };
    const failUpd = async (c) => { await c.ev(async () => (await new Promise((r) => { const t = setInterval(() => { if (A.Offline.reg) { clearInterval(t); r(A.Offline.reg); } }, 50); })).update().catch(() => {})); const f = await waitUpd(c.page, ['failed'], 120000); await settled(c.page); return f && await allFailed(c.page); };
    for (const [label, fault] of [['a server error (500)', { 'src/ui.js': 500 }], ['a corrupted file', { 'src/rules.js': 'corrupt' }], ['a missing file (404)', { 'src/world.js': 404 }]]) {
      const c = await prep(); srv.root = V2; srv.fault = fault;
      const f = await failUpd(c), ci = Object.keys(await cacheInfo(c.ev));
      ok(f && !ci.some((n) => n.indexOf(inv2.build) >= 0) && /could not be prepared/.test(await c.ev(() => A.Offline.updateText()[0])), label + ' during an update: it fails, nothing of it is kept, "Update could not be prepared"');
      srv.fault = {}; await stillWorks(c, label); await c.ctx.close();
    }
    // connection lost: one file the update must download (a changed file, never copied from the working version) is held
    // outstanding by the server; with it still pending, the connection goes: offline, and that request's socket is cut.
    // The check requires that interruption to have happened (the update not yet ready, the held file never answered,
    // the update reported failed) before it looks at what was kept (Stage 10A: an update now downloads only its few
    // changed files and could finish before a timed cut)
    { const c = await prep(); const need = TOUCHED[0]; srv.held = []; const held = new Promise((r) => (srv.onHold = r)); srv.root = V2; srv.fault = { [need]: 'hold' };
      await c.ev(async () => (await new Promise((r) => { const t = setInterval(() => { if (A.Offline.reg) { clearInterval(t); r(A.Offline.reg); } }, 50); })).update().catch(() => {}));
      const h = await Promise.race([held, sleep(60000).then(() => null)]); const stateAtCut = await c.ev(() => A.Offline.update && A.Offline.update.state);
      srv.fault = { [need]: 'drop' }; await c.ctx.setOffline(true); srv.held.forEach((x) => x.socket.destroy()); // the connection is lost; a retry would fail too
      const failed = await waitUpd(c.page, ['failed'], 60000); const why = failed ? await c.ev(() => A.Offline.update.why || '') : ''; await settled(c.page); await allFailed(c.page);
      // the failure must be the cut download itself (a network error), not a server reply, a size/hash check or storage
      const netFail = !!why && !/^(HTTP |size |hash |missing |storage full)/.test(why);
      const cut = !!h && h.path === need && stateAtCut !== 'ready' && srv.held.every((x) => !x.answered) && netFail, kept = Object.keys(await cacheInfo(c.ev)).filter((n) => n.indexOf(inv2.build) >= 0);
      console.log('  info  interruption: ' + (h ? need + ' outstanding when the connection went (update ' + stateAtCut + '), never answered: ' + srv.held.every((x) => !x.answered) : 'the held download never started') + '; update ' + (failed ? 'failed (' + why + ')' : 'did NOT fail: ' + JSON.stringify(await c.ev(() => A.Offline.update))) + '; new-version caches kept: ' + (kept.join(', ') || 'none'));
      ok(cut && failed && kept.length === 0, 'connection lost mid-update: nothing of the new version is kept');
      await c.ctx.setOffline(false); srv.fault = {}; srv.held = []; srv.delay = 0; srv.root = V1; await stillWorks(c, 'connection lost'); await c.ctx.close(); }
    // storage full (Chromium's quota for the site set just above what one version needs)
    { const c = await prep(); const cdp = await c.ctx.newCDPSession(c.page); const used = await c.ev(async () => (await navigator.storage.estimate()).usage);
      await cdp.send('Storage.overrideQuotaForOrigin', { origin: srv.url.replace(/\/$/, ''), quotaSize: used + 400000 }).catch(() => null);
      srv.root = V2; const f = await failUpd(c); const u = await c.ev(() => Object.assign({}, A.Offline.update));
      ok(f && u.quota === true && /short of storage/.test(await c.ev(() => A.Offline.updateText()[1])), 'storage full during an update: it fails, and says the device is short of storage');
      await cdp.send('Storage.overrideQuotaForOrigin', { origin: srv.url.replace(/\/$/, '') }).catch(() => null);
      srv.root = V1; await stillWorks(c, 'storage full'); await c.ctx.close(); }
    // the browser closed mid-download, then reopened: it starts again and completes
    { const dir = fs.mkdtempSync(path.join(TMP, 'profile-')); srv.root = V1; srv.fault = {}; srv.delay = 30;
      let ctx = await chromium.launchPersistentContext(dir, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
      let page = ctx.pages()[0] || await ctx.newPage(); await page.goto(srv.url); await toTitle(page);
      await page.waitForFunction(() => A.Offline && A.Offline.state === 'preparing' && A.Offline.done > 10, null, { timeout: 60000 }).catch(() => {});
      await ctx.close(); srv.delay = 0;
      ctx = await chromium.launchPersistentContext(dir, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
      page = ctx.pages()[0] || await ctx.newPage(); await page.goto(srv.url); await toTitle(page);
      ok(await waitState(page, ['ready']), 'the browser closed while preparing offline play: on reopening it starts again and completes');
      await ctx.close(); }
    // the current version's core damaged after it took over: the previous version (same save schema) serves the page
    { const c = await prep(); srv.root = V2; await c.ev(async () => (await new Promise((r) => { const t = setInterval(() => { if (A.Offline.reg) { clearInterval(t); r(A.Offline.reg); } }, 50); })).update()); await waitUpd(c.page, ['ready']); await island(c.page, c.ev); await c.ev(() => { A.UI.closeAll(); A.UI.settings(); });
      const nav = c.page.waitForNavigation({ timeout: 60000 }).catch(() => null); await c.ev(() => document.querySelector('[data-act="of22Update"]').click()); await nav; await toTitle(c.page);
      await c.ev(async (b) => { const k = await caches.open('aminas-app-' + b); for (const r of (await k.keys()).slice(0, 5)) await k.delete(r); await k.delete(new URL('__aminas/ready.json', location.href).href); }, inv2.build);
      await c.ctx.setOffline(true); await sleep(11000); await c.page.reload(); await toTitle(c.page);
      ok(await c.ev((b) => window.AMINAS_BUILD.id === b && A.State.hasSave(), inv1.build), 'the new version\'s stored files damaged, offline: the kept previous version (same save schema) opens instead, with the save');
      await c.ctx.setOffline(false); await c.ctx.close(); }
    srv.fault = {}; srv.delay = 0;
  }

  /* ===== 4. saves through versions ===== */
  if (on(4)) {
    const D1 = DV, D2 = path.join(TMP, 'dev2'); const invD2 = build(['--dev', '--out', D2, '--salt', 'dev-update', '--touch', 'src/ui2.js']);
    const scen = ['t20dKeys', 't20dDone', 't21aShop', 't21aAll', 't21bTrials', 't21cElite', 't21cAura'];
    srv.root = D1; srv.fault = {};
    const { ctx, page, ev } = await ctxNew(); await page.goto(srv.url); await toTitle(page); await waitState(page, ['ready']);
    const avail = await ev((l) => l.filter((k) => A.UI.devScenarios && A.UI.devScenarios[k]), scen);
    const snaps = {};
    for (const k of avail) snaps[k] = await ev((k) => { const s = A.UI.devScenarios[k].make(); A.State.state = s; A.State.sanitize(s); A.State.save(); return localStorage.getItem(A.Data.SAVE_KEY); }, k);
    const checkAll = async (label) => { let bad = []; for (const k of avail) { const now = await ev((raw) => { localStorage.setItem(A.Data.SAVE_KEY, raw); A.State.load(); A.State.save(); return localStorage.getItem(A.Data.SAVE_KEY); }, snaps[k]); if (!same(snaps[k], now)) bad.push(k + ':' + diffKeys(snaps[k], now).join('/')); } ok(bad.length === 0, label + ': ' + avail.length + ' saves (' + avail.join(', ') + ') load and save unchanged' + (bad.length ? ' — changed: ' + bad.join(' ') : '')); };
    await checkAll('version 1');
    // a failed update, an interrupted update, then a successful one
    srv.root = D2; srv.fault = { 'src/ui2.js': 'corrupt' }; await ev(async () => (await new Promise((r) => { const t = setInterval(() => { if (A.Offline.reg) { clearInterval(t); r(A.Offline.reg); } }, 50); })).update().catch(() => {})); await waitUpd(page, ['failed'], 120000); await settled(page);
    await checkAll('after a failed update');
    srv.fault = {}; srv.delay = 40; await ev(async () => (await new Promise((r) => { const t = setInterval(() => { if (A.Offline.reg) { clearInterval(t); r(A.Offline.reg); } }, 50); })).update().catch(() => {})); await page.waitForFunction(() => A.Offline.update && A.Offline.update.done > 5, null, { timeout: 60000 }).catch(() => {}); await ctx.setOffline(true); await waitUpd(page, ['failed'], 60000); await settled(page); await ctx.setOffline(false); srv.delay = 0;
    await checkAll('after an interrupted update');
    await ev(async () => (await new Promise((r) => { const t = setInterval(() => { if (A.Offline.reg) { clearInterval(t); r(A.Offline.reg); } }, 50); })).update()); await waitUpd(page, ['ready']); await ev((raw) => { localStorage.setItem(A.Data.SAVE_KEY, raw); A.State.load(); A.UI.showIsland(true); }, snaps[avail[avail.length - 1]]);
    await page.waitForFunction(() => A.UI.screen === 'island', null, { timeout: 60000 }).catch(() => {}); await sleep(1500); await ev(() => { A.UI.closeAll(); A.UI.settings(); });
    const nav = page.waitForNavigation({ timeout: 60000 }).catch(() => null); const why = await ev(() => { const b = document.querySelector('[data-act="of22Update"]'); const pre = { safe: A.Offline.safe(), upd: Object.assign({}, A.Offline.update), btn: !!b, ctl: !!navigator.serviceWorker.controller }; if (b) b.click(); return pre; });
    if (!(await nav)) console.log('  info  no restart: ' + JSON.stringify(why) + ' now ' + JSON.stringify(await ev(() => A.Offline.update)));
    await toTitle(page);
    ok(await ev((b) => window.AMINAS_BUILD.id === b, invD2.build) && await ev(() => A.State.hasSave()), 'the update took over (developer builds of the same code; the first page had no controller, so the browser activated the update at once and "Restart to update" simply restarts)');
    await checkAll('after a successful update');
    // the records that matter, read back on the new version from the last scenario
    const rec = await ev(() => { A.State.load(); const s = A.State.state; return { m21: !!s.m21, stars: s.m21 && s.m21.stars, sl: s.m21 && s.m21.sl, own: s.m21 && Object.keys(s.m21.own || {}).length, b: Object.keys(s.buildings || {}).length, e21: !!s.e21, elite: s.e21 && Object.keys(s.e21.elite || {}).length, rmA: s.e21 && Object.keys(s.e21.rmA || {}).length, ach: Object.keys(s.ach || {}).length }; });
    ok(rec.m21 && rec.own > 0 && rec.b > 5 && rec.e21 && rec.elite >= 1 && rec.rmA >= 1 && rec.ach > 5, 'Mastery, Starlight (' + rec.sl + '), cosmetics (' + rec.own + '), buildings (' + rec.b + '), Elite (' + rec.elite + ') and Ascended (' + rec.rmA + ') records and achievements (' + rec.ach + ') are there on the new version');
    // a save from a newer version: left exactly as it is
    const nw = await ev(() => { A.State.save = () => false;   // this page (about to be replaced) must not save over the test file as it unloads
      const s = JSON.parse(localStorage.getItem(A.Data.SAVE_KEY)); s.schema = A.State.SCHEMA + 1; const raw = JSON.stringify(s); localStorage.setItem(A.Data.SAVE_KEY, raw); const bak = localStorage.getItem(A.Data.SAVE_KEY + '-backup'); return { raw, bak }; });
    await page.reload(); await toTitle(page);
    const nv = await ev(() => { const t = (document.querySelector('.sv22-newer') || {}).textContent || ''; A.State.save(); try { A.UI.acts.continue(); } catch (e) { /* */ } return { t, raw: localStorage.getItem(A.Data.SAVE_KEY), bak: localStorage.getItem(A.Data.SAVE_KEY + '-backup'), corrupt: localStorage.getItem(A.Data.SAVE_KEY + '-corrupt'), screen: A.UI.screen }; });
    ok(/newer version/.test(nv.t) && nv.raw === nw.raw && nv.bak === nw.bak && !nv.corrupt && nv.screen === 'title', 'a save from a newer version: the title says so, Continue does not open it, nothing is saved over it, moved aside or replaced by the backup' + ' ' + JSON.stringify({ t: nv.t.slice(0, 80), same: nv.raw === nw.raw, bak: nv.bak === nw.bak, corrupt: !!nv.corrupt, screen: nv.screen }));
    await ctx.close();
  }

  /* ===== 5. Safari and the Home Screen app: separate storage, moving a save ===== */
  if (on(5)) {
    srv.root = DV; srv.fault = {};
    const safari = await ctxNew(), home = await ctxNew();   // two contexts: two separate storages, as on an iPhone
    await safari.page.goto(srv.url); await toTitle(safari.page); await home.page.goto(srv.url); await toTitle(home.page);
    await safari.ev(() => { const s = A.UI.devScenarios.t21aShop.make(); A.State.state = s; A.State.sanitize(s); A.State.save(); });
    ok(!(await home.ev(() => A.State.hasSave())), 'a save made in one (Safari) is not visible in the other (the Home Screen app)');
    const file = await safari.ev(() => A.SaveFile.exportFile().text);
    const g = await safari.ev(() => { A.UI.closeAll(); A.UI.settings(); const t = document.querySelector('.sv22') ? document.querySelector('.sv22').textContent : ''; document.querySelector('[data-act="sv22Move"]').click(); const m = [...document.querySelectorAll('#modal-root .overlay')].pop().textContent; return { t, m }; });
    ok(/Last exported/.test(g.t) && /Export save file/.test(g.m) && /Import save file/.test(g.m) && /never share or copy saves by themselves/.test(g.m), 'Settings says where this save lives and when it was last exported; "Moving your save" explains export then import');
    // import into the other: checked first, nothing changes until confirmed
    const imp = await home.ev((txt) => { const p = A.SaveFile.parse(txt); const before = localStorage.getItem(A.Data.SAVE_KEY); return { ok: p.ok, name: p.summary && p.summary.name, unchanged: localStorage.getItem(A.Data.SAVE_KEY) === before, applied: A.SaveFile.apply(p).ok, has: A.State.hasSave() }; }, file);
    ok(imp.ok && imp.unchanged && imp.applied && imp.has, 'the Home Screen app reads the file, shows what is in it (' + imp.name + '), changes nothing until applied, then has the save');
    const back = await home.ev(() => { const s = A.State.state || JSON.parse(localStorage.getItem(A.Data.SAVE_KEY)); A.State.load(); A.State.state.res.gold = 777; A.State.save(); return A.SaveFile.exportFile().text; });
    const imp2 = await safari.ev((txt) => { const p = A.SaveFile.parse(txt); const r = A.SaveFile.apply(p); A.State.load(); return { ok: r.ok, gold: A.State.state.res.gold, undo: !!A.SaveFile.recovery() }; }, back);
    ok(imp2.ok && imp2.gold === 777 && imp2.undo, 'and back into Safari: the newer progress arrives, and the replaced save is kept for "Undo last import"');
    const badf = await safari.ev((txt) => { const a = A.SaveFile.parse('{ not a save'), b = A.SaveFile.parse(txt.slice(0, Math.floor(txt.length / 2))), c = (() => { const env = JSON.parse(txt); env.save.res.gold = 99999999; return A.SaveFile.parse(JSON.stringify(env)); })(); return [a.ok, b.ok, c.ok, a.msg || '', c.msg || '']; }, back);
    ok(!badf[0] && !badf[1] && !badf[2], 'damaged, cut-short and edited (gold changed) files are refused (' + badf[3] + ' / ' + badf[4] + ')');
    // the overwrite confirmation on screen
    const conf = await safari.ev((txt) => { A.UI.closeAll(); A.UI.sfOffer(A.SaveFile.parse(txt), null); const o = [...document.querySelectorAll('#modal-root .overlay')].pop(); return o ? o.textContent.replace(/\s+/g, ' ') : ''; }, back);
    ok(/replace|Replace|overwrite/.test(conf) && /Undo|undo|kept/.test(conf), 'importing over an existing save asks for confirmation first and says the current save is kept');
    await safari.ctx.close(); await home.ctx.close();
  }

  ok(external.length === 0, 'no request left localhost (' + external.length + ')');
  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + [...new Set(errors)].slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log('\nbrowser offline 22B: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
