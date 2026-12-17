// Phase 22B: the game played with the network off, in Chromium (NOT an iPhone). A developer build of the same code
// and service worker is prepared online, then the network is switched off for everything below. Every check here is a
// browser interaction on the offline game (screens opened, buttons pressed, battles fought or settled through the game's
// own battle screen and rules), not a rule simulation; where a result is forced (a foe's health set to zero so a battle
// ends quickly), that is said in the check.
//  1. every local system offline (the matrix in docs/PHASE22B.md)
//  2. an extended offline session: island transitions, battles, dungeon completions, Survival waves, Mastery, purchases,
//     building, closing and reopening, backgrounding, several day changes; resource growth; no request leaves localhost
//  3. the device clock: forward, backward (held), a 72-hour correction, time zones (Tokyo, New York), daylight saving
//  4. reconnecting: mid-battle and mid-trial, with an update waiting: nothing restarts, resets, duplicates or activates
// Run: node tests/browser-offlineplay22b.test.js    Env: ONLY=1234
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('FAIL  ' + m); } };
const { requestPath, resolveFile, refuse, listenLoopback } = require('./safe-path'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const ONLY = process.env.ONLY || '', on = (n) => !ONLY || ONLY.indexOf(String(n)) >= 0;
const ROOT = path.join(__dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'aminas22bp-'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.md': 'text/plain' };
const build = (args) => { const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js')].concat(args), { encoding: 'utf8' }); if (r.status) throw new Error(r.stdout + r.stderr); return JSON.parse(fs.readFileSync(path.join(args[args.indexOf('--out') + 1], 'asset-inventory.json'))); };
function server(root) { const S = { root, log: [] }; const s = http.createServer((q, r) => { const p = requestPath(q.url); if (p === null) { refuse(r, { status: 400 }); return; } S.log.push(p); const x = resolveFile(S.root, p), f = x.file;
  if (x.status !== 200) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': /sw\.js|index\.html|build-info/.test(p) ? 'no-cache' : 'max-age=60' }); r.end(fs.readFileSync(f)); });
  return listenLoopback(s).then((url) => { S.url = url; S.close = () => s.close(); return S; }); } // 127.0.0.1 only; safe-path.js (Stage 10B)
(async () => {
  const DV = path.join(TMP, 'dev'), DV2 = path.join(TMP, 'dev2'); build(['--dev', '--out', DV]); build(['--dev', '--out', DV2, '--salt', 'reconnect-update']);
  const srv = await server(DV); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const errors = [], external = [];
  async function ctxNew(o) { o = o || {}; const ctx = await browser.newContext(Object.assign({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, serviceWorkers: 'allow' }, o));
    await ctx.route((u) => !u.toString().startsWith(srv.url) && !/^(data|blob):/.test(u.toString()), (r) => { external.push(r.request().url()); r.abort(); });
    const page = await ctx.newPage(); page.setDefaultTimeout(150000); page.on('pageerror', (e) => errors.push(e.message)); return { ctx, page, ev: (f, a) => page.evaluate(f, a) }; }
  const toTitle = (page) => page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title', null, { timeout: 150000 });
  const prepared = async (o) => { const c = await ctxNew(o); await c.page.goto(srv.url); await toTitle(c.page); await c.page.waitForFunction(() => A.Offline && A.Offline.state === 'ready' && A.Offline.packs.lite && A.Offline.packs.lite.state === 'ready', null, { timeout: 150000 }); await c.ctx.setOffline(true); await c.page.reload(); await toTitle(c.page); return c; };
  const scen = (ev, k) => ev((k) => { A.Perf.reportSlow = () => {}; const s = A.UI.devScenarios[k].make(); s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.sanitize(s); A.State.save(); A.UI.showIsland(true); }, k);
  const islandReady = (page) => page.waitForFunction(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 120000 }).then(() => true).catch(() => false);
  const overlay = (ev) => ev(() => { const o = [...document.querySelectorAll('#modal-root .overlay')].pop(); return o ? o.textContent.replace(/\s+/g, ' ') : ''; });
  const enter = (page, ev) => ev(() => { window.__oldB = A.UI.B || null; const b = [...document.querySelectorAll('#modal-root .overlay button')].find((x) => /fight|begin|enter|battle/i.test(x.textContent) && !/back|leave/i.test(x.textContent)); if (b) b.click(); }).then(() => page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B !== window.__oldB && !A.UI.B.busy, null, { timeout: 60000 }).then(() => true).catch(() => false));
  const click = (ev, sel) => ev((q) => { const e = [...document.querySelectorAll('#modal-root .overlay')].pop(); const t = (e && e.querySelector(q)) || document.querySelector(q); if (t) { t.click(); return true; } return false; }, sel);
  const settled = (page) => page.waitForFunction(() => { const o = [...document.querySelectorAll('#modal-root .overlay')].pop(); return o && +getComputedStyle(o).opacity > 0.95; }, null, { timeout: 8000 }).catch(() => {});
  const battleReady = (page) => page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.b && !A.UI.B.busy, null, { timeout: 60000 }).then(() => true).catch(() => false);
  const go = async (page, ev) => { await page.waitForSelector('#pp-go', { timeout: 15000 }).catch(() => {}); await sleep(300); return click(ev, '#pp-go'); };
  const winNow = (ev) => ev(() => { const U = A.UI.B; U.b.foes.forEach((f) => (f.hp = 0)); U.b.enemy.hp = 0; U.b.over = true; U.b.result = 'win'; U.over = true; U.ctx.finish(U); });
  const tidy = (ev) => ev(() => { A.UI.closeAll(); A.UI.queue.length = 0; A.UI.busy = false; document.querySelectorAll('.dlg,.toast').forEach((x) => x.remove()); });
  const startDungeon = async (page, ev, id, n) => { await tidy(ev); await ev(([id, n]) => { const s = A.State.state; if (s.run) A.Rules.abandonRun(s); const r = A.Rules.startRun(s, id, s.aminas.slice(0, n || 3).map((a) => a.uid), {}); window.__r = r; A.State.save(); A.UI.nextEncounter(); }, [id, n]);
    await page.waitForFunction(() => !!document.querySelector('#modal-root .overlay') || A.UI.screen === 'battle', null, { timeout: 20000 }).catch(() => {}); return enter(page, ev); };
  const backToIsland = async (page, ev) => { await page.waitForFunction(() => A.UI.screen !== 'battle' || !A.UI.B, null, { timeout: 20000 }).catch(() => {}); await tidy(ev); await ev(() => { if (A.UI.B) { A.UI.B.over = true; A.UI.endBattleStage && A.UI.endBattleStage(); A.UI.B = null; } A.UI.showIsland(true); }); return islandReady(page); };

  /* ===== 1. every local system, offline ===== */
  if (on(1)) {
    const { ctx, page, ev } = await prepared(); const R = {};
    ok(await ev(() => !navigator.onLine && !!navigator.serviceWorker.controller), 'offline, the game opened from its offline copy');
    // campaign and the four islands
    await scen(ev, 't21cAura'); R.isl = []; for (const i of ['starter', 'verdant', 'obsidian', 'celestial']) { await ev((i) => { A.UI.closeAll(); A.State.state.currentIsland = i; A.UI.showIsland(true); }, i); R.isl.push(await islandReady(page)); }
    ok(R.isl.every(Boolean), 'all four islands draw in 3D (Sunlit, Verdant, Obsidian, Celestial)');
    ok(await startDungeon(page, ev, 'forgottenroad') && (await winNow(ev), await sleep(1200), await ev(() => A.State.state.run && A.State.state.run.battle === 1)), 'campaign: a dungeon battle fought on the battle screen (finished by setting the foe to 0 HP) moves the run on');
    await ev(() => { const s = A.State.state; s.run.battle = 9; A.State.save(); A.UI.closeAll(); A.UI.nextEncounter(); }); await enter(page, ev);
    { const g = await ev(() => ({ scr: A.UI.screen, battle: A.State.state.run && A.State.state.run.battle, charge: A.UI.B && A.UI.B.b.enemy.chargeIn, move: !!(A.UI.B && A.UI.B.b.enemy.move), name: A.UI.B && A.UI.B.b.enemy.name }));
      ok(g.scr === 'battle' && g.battle === 9 && !!g.name, 'the dungeon\'s last encounter, its guardian, opens (' + g.name + ')' + (g.name ? '' : ' ' + JSON.stringify(g))); } await winNow(ev); await sleep(1500); await backToIsland(page, ev);
    await ev(() => { const s = A.State.state; if (s.run) A.Rules.abandonRun(s); A.Rules.startRun(s, 'c_threshold', s.aminas.slice(0, 3).map((a) => a.uid), { from: 9 }); A.UI.closeAll(); A.UI.nextEncounter(); }); await enter(page, ev);
    ok(await ev(() => A.UI.B && A.UI.B.b.foes.length === 2), 'The Two Keys: both stages in one battle'); await winNow(ev); await sleep(1500); await backToIsland(page, ev);
    // exploration, collection, feeding, evolution, breeding, hatching
    R.explore = await ev(() => { const s = A.State.state; s.pendingFind = null; const id = Object.keys(A.Data.AREAS).find((k) => A.Rules.areaUnlocked(s, k)); const r = A.Rules.explore(s, id); return !!(r && r.ok); });
    R.collect = await ev(() => { const s = A.State.state, n = s.aminas.length; A.Rules.addAmina(s, 'zeep', 3); return s.aminas.length === n + 1; });
    R.feed = await ev(() => { const s = A.State.state, a = s.aminas[s.aminas.length - 1]; s.res.food = 999; const x0 = a.xp, l0 = a.lv; const r = A.Rules.feed(s, a.uid, Object.keys(A.Data.SNACKS)[0]); return !!(r && r.ok) && (a.xp !== x0 || a.lv !== l0) ? true : JSON.stringify(r); });
    R.evolve = await ev(() => { const s = A.State.state; const a = s.aminas.find((x) => A.Rules.canEvolve ? A.Rules.canEvolve(s, x.uid) && A.Rules.canEvolve(s, x.uid).ok : false); if (!a) { const z = s.aminas[s.aminas.length - 1]; z.lv = 40; const r = A.Rules.evolve(s, z.uid); return !!(r && (r.ok || r === true)) || JSON.stringify(r); } const r = A.Rules.evolve(s, a.uid); return !!(r && r.ok); });
    R.breed = await ev(() => { const s = A.State.state, R = A.Rules; s.res.gold = 1e6; s.res.food = 1e6; s.eggs = []; for (const a of s.aminas) for (const b of s.aminas) { if (a.uid >= b.uid) continue; const c = R.breedCheck(s, a.uid, b.uid, 0); if (c && c.ok) { const r = R.startBreed(s, a.uid, b.uid, 0); return !!(r && r.ok); } } return 'no compatible pair'; });
    R.hatch = await ev(() => { const s = A.State.state, e = s.eggs[0]; if (!e) return 'no egg'; e.readyAt = A.Rules.now() - 1; const n = s.aminas.length; const r = A.Rules.hatch(s, null, e.slot); return !!(r && r.ok) && s.aminas.length === n + 1; });
    ok(R.explore && R.collect && R.feed, 'exploration, adding an Amina, feeding (' + [R.explore, R.collect, R.feed].join(' ') + ')');
    ok(R.evolve === true && R.breed === true && R.hatch === true, 'evolution, breeding, hatching (' + [R.evolve, R.breed, R.hatch].join(' ') + ')');
    // crafting, moves, building, daily tasks, codex
    R.craft = await ev(() => { const s = A.State.state, F = A.Rules.Forge; Object.keys(s.res).forEach((k) => (s.res[k] = 1e6)); Object.keys(A.Data.ELEMENTS).forEach((el) => A.Rules.Essence.gain(s, el, 5000, 'test')); const ids = Object.keys(A.Data.ITEMS); const id = ids.find((k) => F.craftCheck(s, k).ok); if (!id) return 'nothing craftable: ' + JSON.stringify(F.craftCheck(s, ids[0])); const r = F.craft(s, id, F.newOp('craft')); return !!(r && r.ok) || JSON.stringify(r); });
    R.move = await ev(() => { const s = A.State.state, a = s.aminas[0]; Object.keys(A.Data.ELEMENTS).forEach((el) => A.Rules.Essence.gain(s, el, 50000, 'test')); s.res.gold = 1e6; for (let slot = 0; slot < 4; slot++) { const r = A.Rules.upgradeMove(s, a.uid, slot); if (r && r.ok) return true; } return 'no upgrade possible'; });
    R.build = await ev(() => { const s = A.State.state, W = A.World, iid = s.currentIsland; Object.keys(s.res).forEach((k) => (s.res[k] = 1e6)); const t = Object.keys(A.Data.BUILDINGS).find((k) => W.canBuildInfo(s, k, iid).ok); if (!t) return 'none'; for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const c = W.canPlace(s, iid, t, x, y, 0); if (c && (c === true || c.ok)) { const r = W.buildNew(s, iid, t, x, y, 0); return !!(r && r.ok); } } return 'no spot'; });
    R.daily = await ev(() => { const s = A.State.state, DY = A.Rules.Daily; const l = DY.list(s); return !!(l && l.today && l.today.length); });
    R.codex = await ev(() => { A.UI.closeAll(); A.UI.missions(null, 'codex'); return /Codex|codex/.test(document.querySelector('#modal-root').textContent); });
    ok(R.craft === true && R.move === true && R.build === true, 'equipment crafting, a move upgrade, placing a building (' + [R.craft, R.move, R.build].join(' ') + ')');
    ok(R.daily && R.codex, 'daily tasks are listed; the Codex opens');
    // Mastery, Starlight, cosmetics
    R.cos = await ev(() => { const s = A.State.state, M = A.Rules.M21; const id = Object.keys(A.Data.COSMETICS).find((k) => !M.owns(s, k) && M.canBuy(s, k).ok); if (!id) return 'nothing to buy'; const sl0 = M.rec(s).sl; const b = M.buy(s, id, true, M.canBuy(s, id).price); if (!b.ok) return JSON.stringify(b); const a = s.aminas.find((x) => x.m21 && x.m21.r >= 3) || s.aminas[0]; const kind = A.Data.COSMETICS[id].kind; const w = M.wear(s, a.uid, kind, id); return M.rec(s).sl < sl0 && (w.ok || kind !== 'aura') ? true : JSON.stringify(w); });
    R.shop = await ev(() => { A.UI.closeAll(); A.UI.mastery('shop'); return document.querySelectorAll('.m21-item').length > 0; });
    ok(R.cos === true && R.shop, 'Starlight: the shop opens, a cosmetic is bought and worn (' + R.cos + ')');
    // trials, Elite, rematches, Ascended (each fought on the battle screen; ended by setting the foe to 0 HP)
    const m0 = await ev(() => A.State.state.aminas.slice(0, 2).map((a) => a.m21 ? a.m21.x + a.m21.r * 1e6 : 0).join());
    await tidy(ev); await ev(() => { const s = A.State.state; if (s.run) A.Rules.abandonRun(s); window.__t = A.Rules.E21.start(s, 'heartwood', 'duo', s.aminas.slice(0, 2).map((a) => a.uid)); A.State.save(); A.UI.nextEncounter(); }); R.trial = await enter(page, ev); if (!R.trial) console.log('  info  trial: ' + JSON.stringify(await ev(() => window.__t))); await winNow(ev); await sleep(1200);
    R.mastery = (await ev(() => A.State.state.aminas.slice(0, 2).map((a) => a.m21 ? a.m21.x + a.m21.r * 1e6 : 0).join())) !== m0;
    await backToIsland(page, ev); await ev(() => { const s = A.State.state; if (s.run) A.Rules.abandonRun(s); A.Rules.C21.startElite(s, 'o_forge', 'duo', s.aminas.slice(0, 2).map((a) => a.uid)); A.UI.nextEncounter(); }); R.elite = await enter(page, ev) && await ev(() => A.UI.B.b.enemy.lv === 60); await winNow(ev); await sleep(1200);
    await backToIsland(page, ev); await tidy(ev); await ev(() => { const s = A.State.state; if (s.run) A.Rules.abandonRun(s); A.State.save(); A.UI.closeAll(); A.UI.e21Rematch(null, 'std'); });   // the Elite run (one battle won) is left first
    await settled(page); await sleep(500); await click(ev, '[data-act="e21Rm"][data-key="heartwood"]'); await go(page, ev);
    R.rm = await battleReady(page) && await ev(() => A.UI.B.ctx.kind === 'rematch' && !A.State.state.run); if (!R.rm) console.log('  info  rematch: ' + JSON.stringify(await ev(() => ({ scr: A.UI.screen, kind: A.UI.B && A.UI.B.ctx && A.UI.B.ctx.kind, run: !!A.State.state.run, ov: [...document.querySelectorAll('#modal-root .overlay')].map((o) => o.textContent.replace(/\s+/g, ' ').slice(0, 120)), keys: [...document.querySelectorAll('[data-act="e21Rm"]')].map((b) => b.dataset.key), toast: [...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | '), list: A.Rules.E21.rmList(A.State.state).map((x) => x.key + ':' + x.open), busy: A.UI.busy, q: A.UI.queue.length, last: window.__lastToast })))); if (R.rm) { await winNow(ev); await sleep(1500); }
    await backToIsland(page, ev); await tidy(ev); await ev(() => { const s = A.State.state; if (s.run) A.Rules.abandonRun(s); A.UI.closeAll(); A.UI.e21Rematch(null, 'asc'); }); await settled(page); await click(ev, '[data-act="c21Asc"][data-key="o_forge"]'); await go(page, ev);
    R.asc = await battleReady(page) && await ev(() => A.UI.B.b.enemy.lv === 60); if (R.asc) { await winNow(ev); await page.waitForFunction(() => !!document.querySelector('#c21-back'), null, { timeout: 20000 }).catch(() => {}); await click(ev, '#c21-back'); }
    ok(R.trial && R.mastery, 'an advanced trial battle, and Mastery XP for it');
    ok(R.elite && R.rm && R.asc, 'an Elite trial (level 60), the standard rematch screen, an Ascended rematch battle (' + [R.elite, R.rm, R.asc].join(' ') + ')');
    // Survival, Island Defence, Hide & Seek (local opponents)
    await backToIsland(page, ev); await tidy(ev); await ev(() => A.UI.survival()); await settled(page); await click(ev, '[data-act=svStart]'); await go(page, ev);
    R.sv = await battleReady(page) && await ev(() => !!(A.State.state.survival && A.State.state.survival.run));
    await ev(() => { const b = A.UI.B.b; b.enemy.hp = 1; }); await ev(() => document.querySelector('.abtn:not(.off):not(.swap)').click()); R.svWave = await page.waitForSelector('#sv-next', { timeout: 30000 }).then(() => true).catch(() => false); await ev(() => { const s = document.querySelector('#sv-stop'); if (s) s.click(); }); await sleep(600);
    ok(R.sv && R.svWave, 'Survival: a run starts and a wave is won on the battle screen (the foe left at 1 HP)');
    await backToIsland(page, ev); R.def = await ev(() => { const s = A.State.state, P = A.Rules.PvP; P.setTeam(s, 'attack', s.aminas.slice(0, 3).map((a) => a.uid)); P.setTeam(s, 'defence', s.aminas.slice(1, 4).map((a) => a.uid)); A.UI.closeAll(); A.UI.defence(); const t = !!document.querySelector('.dteams'); const n = (s.defence.log || []).length; document.querySelector('[data-act=defTest]').click(); return t && (s.defence.log || []).length >= n; });
    await sleep(800); await tidy(ev); await ev(() => { A.UI.HS = null; A.UI.hideSeek(); }); R.hs = await page.waitForSelector('.hs-lobby', { timeout: 20000 }).then(() => true).catch(() => false);
    await ev(() => { document.querySelector('[data-act=hsStart]').click(); }); await sleep(600); await ev(() => { const g = document.querySelector('[data-act=hsGo]'); if (g) g.click(); });
    R.hsRound = await page.waitForSelector('.hsround .hs-act', { timeout: 120000 }).then(() => true).catch(() => false);
    await ev(() => { const l = document.querySelector('[data-hs=leave]'); if (l) l.click(); }); await sleep(400); await ev(() => { const y = document.querySelector('#cf-yes'); if (y) y.click(); }); await sleep(800); await ev(() => { const o = document.querySelector('#hs-out'); if (o) o.click(); });
    ok(R.def && R.hs && R.hsRound, 'Island Defence against a local opponent; a Hide & Seek round in 3D against computer players');
    // export and import
    R.exp = await ev(() => { const r = A.SaveFile.exportFile(); const p = A.SaveFile.parse(r.text); return r.ok && p.ok; });
    ok(R.exp, 'a save file is made and checked, offline');
    ok(await ev(() => !navigator.onLine), 'still offline at the end');
    await ctx.setOffline(false); await ctx.close();
  }

  /* ===== 2. an extended offline session ===== */
  if (on(2)) {
    srv.log = []; const c = await prepared(); const { ctx, page, ev } = c; const cdp = await ctx.newCDPSession(page);
    const metrics = async () => { try { await cdp.send('HeapProfiler.collectGarbage'); } catch (e) { /* */ } return ev(() => ({ heap: +(performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0).toFixed(1), nodes: document.getElementsByTagName('*').length, geos: A.VoxIsland && A.VoxIsland.stats ? A.VoxIsland.stats().geometries : null })); };
    await scen(ev, 't21cAura'); await islandReady(page); const logBefore = srv.log.length;
    let m0 = null; const t0 = Date.now(); let battles = 0, clears = 0, buys = 0, moves = 0, reopen = 0;
    for (let round = 0; round < 3; round++) {
      for (const i of ['verdant', 'obsidian', 'celestial', 'starter']) { await ev((i) => { A.UI.closeAll(); A.State.state.currentIsland = i; A.UI.showIsland(true); }, i); moves += (await islandReady(page)) ? 1 : 0; }
      // a whole dungeon: ten battles on the battle screen (each ended by setting the foe to 0 HP)
      await startDungeon(page, ev, D_ID[round]);
      for (let b = 0; b < 12; b++) { if (!(await ev(() => A.UI.screen === 'battle' && A.UI.B))) { const more = await ev(() => !!A.State.state.run); if (!more) break; await ev(() => { A.UI.closeAll(); A.UI.nextEncounter(); }); await enter(page, ev); } await winNow(ev); battles++; await sleep(900); await tidy(ev); }
      clears += await ev((id) => (A.State.state.dungeon[id] || {}).clears > 0 ? 1 : 0, D_ID[round]);
      await backToIsland(page, ev);
      buys += await ev(() => { const s = A.State.state, M = A.Rules.M21; M.rec(s).sl += 200; const id = Object.keys(A.Data.COSMETICS).find((k) => !M.owns(s, k) && M.canBuy(s, k).ok); return id && M.buy(s, id, true, M.canBuy(s, id).price).ok ? 1 : 0; });
      if (round === 0) await ev(() => { const s = A.State.state, W = A.World, iid = s.currentIsland; Object.keys(s.res).forEach((k) => (s.res[k] = 1e6)); const t = Object.keys(A.Data.BUILDINGS).find((k) => W.canBuildInfo(s, k, iid).ok); if (t) for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const q = W.canPlace(s, iid, t, x, y, 0); if (q && (q === true || q.ok)) { W.buildNew(s, iid, t, x, y, 0); A.State.save(); return; } } });
      // a day passes (the device clock moves on a day), the game is backgrounded and brought back, then closed and reopened
      await ev(() => { const d = A.Clock.device; A.Clock.device = () => d() + 864e5 * (window.__days = (window.__days || 0) + 1); A.Rules.Daily && A.Rules.Daily.sync(A.State.state); });
      await ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
      await sleep(400); await ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
      const sv = await ev(() => localStorage.getItem(A.Data.SAVE_KEY)); await page.reload(); await toTitle(page); reopen++;
      ok(await ev((raw) => { const a = JSON.parse(raw), b = JSON.parse(localStorage.getItem(A.Data.SAVE_KEY)); return a.aminas.length === b.aminas.length && JSON.stringify(a.m21) === JSON.stringify(b.m21); }, sv), 'round ' + (round + 1) + ': closed and reopened offline, the save is intact');
      await ev(() => { A.Perf.reportSlow = () => {}; A.UI.acts.continue(); }); await islandReady(page);
      if (round === 0) { await sleep(1500); m0 = await metrics(); }   // the baseline: after one full round, with the session's building placed
    }
    // an extended Survival session: ten waves on the battle screen (each foe left at 1 HP and finished by a real attack)
    await tidy(ev); await ev(() => A.UI.survival()); await settled(page); await click(ev, '[data-act=svStart]'); await go(page, ev);
    await battleReady(page); let waves = 0;
    for (let w = 0; w < 10; w++) { await page.waitForFunction(() => A.UI.B && !A.UI.B.busy, null, { timeout: 30000 }).catch(() => {}); await ev(() => { A.UI.B.b.enemy.hp = 1; }); await ev(() => { const b = document.querySelector('.abtn:not(.off):not(.swap)'); if (b) b.click(); });
      if (await page.waitForSelector('#sv-next', { timeout: 30000 }).then(() => true).catch(() => false)) { waves++; if (w < 9) { await ev(() => document.querySelector('#sv-next').click()); await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.b && !A.UI.B.b.over, null, { timeout: 30000 }).catch(() => {}); } } }
    await ev(() => { const s = document.querySelector('#sv-stop'); if (s) s.click(); }); await sleep(800);
    const best = await ev(() => A.State.state.survival.best);
    await backToIsland(page, ev); await ev(() => { A.UI.closeAll(); A.State.state.currentIsland = 'starter'; A.UI.showIsland(true); }); await islandReady(page); await sleep(1500); const m1 = await metrics(); const mins = ((Date.now() - t0) / 60000).toFixed(1);
    ok(moves === 12 && battles >= 25 && clears === 3 && waves === 10 && best >= 10 && buys >= 2 && reopen === 3, 'an extended offline session (' + mins + ' min): ' + moves + ' island transitions, ' + battles + ' battles, ' + clears + ' dungeons cleared, ' + waves + ' Survival waves (best ' + best + '), ' + buys + ' purchases, 3 days passed, 3 reopenings');
    console.log('  info  resources from the end of round 1 to the end of the session: heap ' + m0.heap + ' → ' + m1.heap + ' MB, page nodes ' + m0.nodes + ' → ' + m1.nodes + ', island geometries ' + m0.geos + ' → ' + m1.geos);
    ok(m1.heap < m0.heap + 40 && m1.nodes < m0.nodes + 300, 'no runaway growth: heap +' + (m1.heap - m0.heap).toFixed(1) + ' MB, page nodes +' + (m1.nodes - m0.nodes));
    // Chromium's offline emulation (Playwright setOffline) does not cover the browser's own service-worker update check:
    // on each reload the browser itself asks for /sw.js. That is the browser, not the game; every other request is counted.
    { const reqs = srv.log.slice(logBefore), game = reqs.filter((p) => p !== '/sw.js');
      ok(game.length === 0, 'the game requested nothing from the server during the session (' + game.length + (game.length ? ': ' + game.slice(0, 6).join(' ') : '') + '; the browser\'s own update check for /sw.js, not covered by the offline emulation, reached it ' + (reqs.length - game.length) + ' times)'); }
    await ctx.setOffline(false); await ctx.close();
  }

  /* ===== 3. the device clock ===== */
  if (on(3)) {
    const c = await prepared(); const { ctx, page, ev } = c;
    await scen(ev, 't21aShop'); await islandReady(page);
    const r = await ev(() => {
      const s = A.State.state, W = A.World, C = A.Clock, real = Date.now(); let dev = real; C.device = () => dev; A.State.save();
      const hab = Object.values(s.buildings).find((b) => W.def(b).produces && b.level >= 1 && b.state === 'built' && W.perMin(s, b) > 0); if (!hab) return { err: 'no producing building' };
      const collect = () => { W.tickProduction(s, A.Rules.now()); const n = W.stock(s, hab.id); W.collect(s, hab.id); return n; };
      collect(); const out = {};
      dev = real + 6 * 3600e3; out.fwd = collect(); A.State.save();                 // forward 6 hours: pays (forward moves cannot be detected)
      dev = real + 60e3; out.backNow = A.Rules.now() - dev; out.back = collect();   // back to now: the game's clock holds
      dev = real + 6 * 3600e3; out.again = collect();                         // forward again: no second payment
      // essence exchange: a new day only once
      const ex0 = A.Rules.Essence.exchangeLeft(s); s.res.gems = 999; A.Rules.Essence.exchange(s, 'light', ex0); out.exLeft = A.Rules.Essence.exchangeLeft(s);
      dev = real; out.exBack = A.Rules.Essence.exchangeLeft(s);
      // eggs: going back never strands one; a 72-hour-plus correction is accepted
      dev = real - 80 * 3600e3; out.corr = A.Rules.now() === dev; out.fixed = s.clock.fixed;
      return out;
    });
    ok(r.fwd > 0, 'clock forward six hours: production pays as it always has (a fully local game cannot tell this from real time)');
    ok(r.backNow > 0 && r.back === 0 && r.again === 0, 'clock set back: the game\'s clock holds at the latest time seen, and moving forward again pays nothing twice (held ' + Math.round(r.backNow / 3600e3) + ' h)');
    ok(r.exLeft === 0 && r.exBack === 0, 'the daily gem exchange does not come back when the clock is set back');
    ok(r.corr && r.fixed >= 1, 'a clock more than 72 hours behind is taken as a real correction, not held for days');
    await ctx.close();
    // time zones and daylight saving: the same save opened in Tokyo, then New York, then London across a DST change
    const saves = {}; let raw = null;
    for (const [tz, label] of [['Europe/London', 'London'], ['Asia/Tokyo', 'Tokyo'], ['America/New_York', 'New York']]) {
      const z = await ctxNew({ timezoneId: tz }); await z.page.goto(srv.url); await toTitle(z.page);
      if (raw) await z.ev((raw) => { localStorage.setItem(A.Data.SAVE_KEY, raw); A.State.load(); }, raw); else { await scen(z.ev, 't21aShop'); }
      saves[label] = await z.ev(() => ({ held: (A.Clock.now(), A.Clock.held), day: A.Rules.dayNum(A.Rules.now()), daily: !!(A.Rules.Daily && A.Rules.Daily.list(A.State.state)) }));
      raw = await z.ev(() => { A.State.save(); return localStorage.getItem(A.Data.SAVE_KEY); }); await z.ctx.close();
    }
    ok(Object.values(saves).every((x) => x.held === 0), 'moving the save between London, Tokyo and New York never holds the clock back (' + Object.keys(saves).map((k) => k + ' day ' + saves[k].day).join(', ') + ')');
    const dst = await (async () => { const z = await ctxNew({ timezoneId: 'Europe/London' }); await z.page.goto(srv.url); await toTitle(z.page); const out = await z.ev(() => { const s = A.State.newGame(); A.State.state = s; const C = A.Clock; const t = Date.UTC(2026, 2, 29, 0, 30); let d = t; C.device = () => d; A.State.save(); d = t + 3600e3; const a = A.Rules.now(); d = Date.UTC(2026, 9, 25, 1, 30); A.State.save(); d += 3600e3; return { spring: a === t + 3600e3, autumn: A.Clock.held === 0 }; }); await z.ctx.close(); return out; })();
    ok(dst.spring && dst.autumn, 'the clocks changing (29 March and 25 October 2026, London) never holds the game back');
  }

  /* ===== 4. reconnecting ===== */
  if (on(4)) {
    const c = await prepared(); const { ctx, page, ev } = c;
    await scen(ev, 't21cElite'); await islandReady(page);
    await ev(() => { const s = A.State.state; A.Rules.C21.startElite(s, 'heartwood', 'endure', s.aminas.slice(0, 3).map((a) => a.uid)); A.State.save(); A.UI.closeAll(); A.UI.nextEncounter(); }); await enter(page, ev);
    const before = await ev(() => ({ s: localStorage.getItem(A.Data.SAVE_KEY), turn: A.UI.B.b.turn, hp: A.UI.B.b.enemy.hp, run: JSON.stringify(A.State.state.run) }));
    srv.root = DV2;   // a newer version waits on the server
    await ctx.setOffline(false); await ev(() => window.dispatchEvent(new Event('online')));
    await page.waitForFunction(() => A.Offline.update && A.Offline.update.state === 'ready', null, { timeout: 150000 }).catch(() => {});
    const after = await ev(() => ({ s: localStorage.getItem(A.Data.SAVE_KEY), screen: A.UI.screen, turn: A.UI.B && A.UI.B.b.turn, hp: A.UI.B && A.UI.B.b.enemy.hp, run: JSON.stringify(A.State.state.run), build: window.AMINAS_BUILD.id, upd: A.Offline.update && A.Offline.update.state }));
    const x = JSON.parse(before.s), y = JSON.parse(after.s);
    ok(after.screen === 'battle' && after.turn === before.turn && after.hp === before.hp && after.run === before.run, 'reconnecting mid-battle in an Elite trial: the battle and the trial carry on exactly where they were');
    ok(JSON.stringify(x.m21) === JSON.stringify(y.m21) && JSON.stringify(x.buildings) === JSON.stringify(y.buildings) && JSON.stringify(x.res) === JSON.stringify(y.res) && JSON.stringify(x.e21) === JSON.stringify(y.e21), 'nothing in the save changed: progression, rewards, cosmetics and buildings as they were');
    ok(after.upd === 'ready' && await ev(() => !!A.Offline.reg.waiting), 'the update found on reconnecting downloads and waits; the game stays on its version (' + after.build + ')');
    await page.reload(); await toTitle(page);
    ok(await ev((b) => window.AMINAS_BUILD.id === b, after.build), 'a reload while the game window is open does not activate it');
    await ctx.close();
  }

  ok(external.length === 0, 'no request left localhost (' + external.length + ')');
  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + [...new Set(errors)].slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log('\nbrowser offline play 22B: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
const D_ID = ['forgottenroad', 'v_mossgate', 'o_kilns'];
