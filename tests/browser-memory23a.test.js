// Phase 23A: memory stability and resource clean-up over long sessions, in Chromium + SwiftShader as a phone (NOT an
// iPhone). Developer build of the working tree on localhost. Memory is sampled after a garbage collection requested
// through the DevTools Protocol (measurement only; the game itself never forces one). No ElementHandles are kept (22B's
// test held each Survival result card through waitForSelector handles, which was most of its "memory growth").
//   1. a 36-battle session (the 22B baseline length), played twice: a whole dungeon, Survival waves, the Island Boss,
//      The Two Keys with its stage change, Ascended rematches, cosmetics, the shop, building, backgrounding, all four
//      islands; sampled every 6 battles; the second pass must leave everything where the first left it
//   2. 100 battles of Survival (four runs of 25), sampled on the island after each run
//   3. hidden page, Reduce Motion, Battery Saver: no drawing while hidden, nothing animating under Reduce Motion,
//      the production refresh and companion carousel waiting while hidden (Phase 23A)
//   4. side modes repeated: Hide & Seek rounds and Island Defence tests; WebGL contexts, listeners and timers stay level
//   5. closing and reopening five times: memory back to the fresh-page level each time
// After a warm-up (the first battles fill the battle-model caches, the island tour fills the island-model cache, both
// bounded), resources must stay level: geometries and textures, window/document listeners, interval timers, page
// elements, detached elements; and the heap must not rise by more than 12 MB, the largest swing between two samples
// in the 100-wave study (docs/audit23a/heap-100.json).
// Run: node tests/browser-memory23a.test.js     Env: ONLY=12345
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('FAIL  ' + m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const ONLY = process.env.ONLY || '', on = (n) => !ONLY || ONLY.indexOf(String(n)) >= 0;
const ROOT = path.join(__dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'aminas23a-')), HEAP_SWING = 12;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
(async () => {
  const DV = path.join(TMP, 'dev'); { const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js'), '--dev', '--out', DV], { encoding: 'utf8' }); if (r.status) throw new Error(r.stdout + r.stderr); }
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(DV, p); if (!f.startsWith(DV) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise((r) => srv.listen(0, r)); const url = 'http://localhost:' + srv.address().port + '/';
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const errors = [], warnings = [];
  async function open() {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { const W = (window.__w = { intervals: new Set(), listeners: 0, raf: 0, draws: 0, contexts: 0 });
      const si = window.setInterval, ci = window.clearInterval; window.setInterval = function () { const id = si.apply(this, arguments); W.intervals.add(id); return id; }; window.clearInterval = function (id) { W.intervals.delete(id); return ci.apply(this, arguments); };
      const add = EventTarget.prototype.addEventListener, rm = EventTarget.prototype.removeEventListener; EventTarget.prototype.addEventListener = function (t, f, o) { if (this === window || this === document) W.listeners++; return add.call(this, t, f, o); }; EventTarget.prototype.removeEventListener = function (t, f, o) { if (this === window || this === document) W.listeners--; return rm.call(this, t, f, o); };
      const raf = window.requestAnimationFrame; window.requestAnimationFrame = function (f) { return raf.call(window, (t) => { W.raf++; f(t); }); };
      const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { const c = gc.apply(this, arguments); if (c && /webgl/.test(k) && !this.__counted) { this.__counted = 1; W.contexts++; } return c; };
      for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!P) continue; for (const m of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = P.prototype[m]; if (o) P.prototype[m] = function () { W.draws++; return o.apply(this, arguments); }; } } });
    const page = await ctx.newPage(); page.setDefaultTimeout(150000); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (/too many active webgl|context lost/i.test(m.text())) warnings.push(m.text()); });
    const cdp = await ctx.newCDPSession(page); const ev = (f, a) => page.evaluate(f, a);
    await page.goto(url); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
    const T = {
      ev, page, ctx, cdp,
      until: (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 30000, polling: 100 }).then((h) => (h.dispose(), true)).catch(() => false),
      click: (sel) => ev((q) => { const e = [...document.querySelectorAll('#modal-root .overlay')].pop(); const t = (e && e.querySelector(q)) || document.querySelector(q); if (t) { t.click(); return true; } return false; }, sel),
      tidy: () => ev(() => { A.UI.closeAll(); A.UI.queue.length = 0; A.UI.busy = false; document.querySelectorAll('.dlg,.toast').forEach((x) => x.remove()); }),
      scen: (k) => ev((k) => { A.Perf.reportSlow = () => {}; const s = A.UI.devScenarios[k].make(); s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.sanitize(s); A.State.save(); A.UI.showIsland(true); }, k),
      island: async (i) => { await T.tidy(); await ev((i) => { if (A.UI.B) { A.UI.B.over = true; A.UI.endBattleStage && A.UI.endBattleStage(); A.UI.B = null; } A.UI.closeAll(); if (i) A.State.state.currentIsland = i; A.UI.showIsland(true); }, i); return T.until(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready(), null, 120000); },
      battleReady: () => T.until(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.b && !A.UI.B.busy, null, 60000),
      startAt: (d, from) => ev((a) => { const s = A.State.state; A.UI.closeAll(); if (s.run) A.Rules.abandonRun(s); if (a.from && !A.Rules.dungeonCleared(s, a.d)) s.dungeon[a.d] = Object.assign({ clears: 0, floors: 0 }, s.dungeon[a.d], { next: a.from }); A.Rules.startRun(s, a.d, s.aminas.slice(0, 3).map((x) => x.uid), { from: a.from }); A.State.save(); A.UI.nextEncounter(); }, { d, from }),
      go: async () => { await sleep(700); await ev(() => { const b = document.querySelector('#enc-go') || [...document.querySelectorAll('#modal-root .overlay button')].find((x) => /fight|begin|enter|battle/i.test(x.textContent) && !/back|leave/i.test(x.textContent)); if (b) b.click(); }); return T.battleReady(); },
      // a battle won outright (every foe set to 0 HP; the game's own finish then runs: rewards, records, saving)
      win: async () => { await ev(() => { const U = A.UI.B; U.b.foes.forEach((f) => (f.hp = 0)); U.b.enemy.hp = 0; U.b.over = true; U.b.result = 'win'; U.over = true; U.ctx.finish(U); }); await sleep(900); },
      // Survival: the foe left at 1 HP and finished by a real attack; returns true when the wave card appears
      wave: async () => { await T.until(() => A.UI.B && !A.UI.B.busy, null, 30000); await ev(() => { A.UI.B.b.enemy.hp = 1; }); await ev(() => { const b = document.querySelector('.abtn:not(.off):not(.swap)'); if (b) b.click(); }); return T.until(() => !!document.querySelector('#sv-next'), null, 30000); },
      survival: async () => { await T.tidy(); await ev(() => A.UI.survival()); await T.until(() => !!document.querySelector('[data-act=svStart]')); await sleep(400); await T.click('[data-act=svStart]'); await T.until(() => !!document.querySelector('#pp-go')); await sleep(400); await T.click('#pp-go'); return T.battleReady(); },
      nextWave: async () => { await ev(() => document.querySelector('#sv-next').click()); return T.until(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.b && !A.UI.B.b.over && !A.UI.B.busy, null, 30000); },
      stopSurvival: async () => { await ev(() => { const s = document.querySelector('#sv-stop'); if (s) s.click(); }); await sleep(900); },
      hidden: (h) => ev((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, h),
      async sample(label, snapshot) {
        // three.js uploads a geometry the first time the camera sees it, so the renderer's geometry count depends on where the
        // camera has been; uploading everything in the scene first (21A diagnostics) makes samples comparable. Geometries
        // created and never disposed still count, so a leak would still show.
        await ev(() => { if (A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.uploadAll) A.VoxIsland.uploadAll(); });
        await sleep(1200); await cdp.send('HeapProfiler.collectGarbage'); await sleep(200); await cdp.send('HeapProfiler.collectGarbage');
        const m = await ev(() => { const s = A.VoxIsland && A.VoxIsland.stats ? A.VoxIsland.stats() : {}; return { heapMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(1), elements: document.getElementsByTagName('*').length, geos: s.geometries, tex: s.textures, listeners: window.__w.listeners, intervals: window.__w.intervals.size, contexts: window.__w.contexts, canvases: document.querySelectorAll('canvas').length, saveKB: +(localStorage.getItem(A.Data.SAVE_KEY).length / 1024).toFixed(1), items: (A.VoxIsland && A.VoxIsland.items || []).slice(), breakdown: A.VoxIsland && A.VoxIsland.breakdown ? A.VoxIsland.breakdown() : null,
          tags: (() => { const t = {}; document.querySelectorAll('#app *').forEach((e) => { const k = e.tagName.toLowerCase() + (e.classList[0] ? '.' + e.classList[0] : ''); t[k] = (t[k] || 0) + 1; }); return t; })() }; });
        if (snapshot) { let det = 0; const chunks = []; const h = (e) => chunks.push(e.chunk); cdp.on('HeapProfiler.addHeapSnapshotChunk', h); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); cdp.off('HeapProfiler.addHeapSnapshotChunk', h);
          const sn = JSON.parse(chunks.join('')), F = sn.snapshot.meta.node_fields, nf = F.length, iD = F.indexOf('detachedness'); for (let i = iD; i < sn.nodes.length; i += nf) if (sn.nodes[i] === 2) det++; m.detached = det; }
        m.label = label; const show = Object.assign({}, m); show.items = m.items.length; delete show.breakdown; delete show.tags; console.log('  info  ' + JSON.stringify(show)); return m;
      },
    };
    return T;
  }
  const level = (a, b, label, add) => {
    add = add || { geos: 0, elements: 0 };
    ok(b.geos - a.geos <= add.geos && b.geos >= a.geos && b.tex === a.tex, label + ': island geometries and textures level (' + a.geos + '/' + a.tex + ' → ' + b.geos + '/' + b.tex + (add.geos ? '; ' + add.geos + ' added by the decorations and buildings placed' : '') + ')');
    ok(b.listeners <= a.listeners + 2 && b.intervals <= a.intervals + 1, label + ': window/document listeners and interval timers level (' + a.listeners + '/' + a.intervals + ' → ' + b.listeners + '/' + b.intervals + ')');
    ok(b.elements - a.elements - add.elements <= 60, label + ': page elements not growing (' + a.elements + ' → ' + b.elements + (add.elements ? '; ' + add.elements + ' added by the decorations and buildings placed' : '') + ')');
    if (a.detached != null && b.detached != null) ok(b.detached <= a.detached + 10, label + ': detached elements level (' + a.detached + ' → ' + b.detached + ')');
    ok(b.heapMB - a.heapMB <= HEAP_SWING, label + ': JavaScript heap ' + a.heapMB + ' → ' + b.heapMB + ' MB (' + (b.heapMB - a.heapMB >= 0 ? '+' : '') + (b.heapMB - a.heapMB).toFixed(1) + '; limit +' + HEAP_SWING + ' MB, the largest swing between samples in the 100-wave study)');
  };
  const series = {};

  /* ===== 1. a 36-battle session, played twice ===== */
  // Pass 1 fills every cache and adds content (cosmetics bought, decorations and buildings placed). Pass 2 repeats the
  // same play (cosmetics changed rather than bought, no new building): from the end of pass 1 to the end of pass 2
  // everything must stay level.
  if (on(1)) {
    const T = await open(); await T.scen('t21cAura'); await T.island('starter');
    const S = [await T.sample('start (fresh page)')];
    async function pass(n) {
      let battles = 0; const done = { dungeon: 0, boss: 0, twokeys: 0, stage2: 0, asc: 0, waves: 0, cos: 0, shop: 0, build: 0, bg: 0 };
      const tick = async () => { battles++; if (battles % 6 === 0) S.push(await T.sample('pass ' + n + ', ' + battles + ' battles')); };
      // a whole dungeon, ten battles
      await T.startAt('forgottenroad', 0); await T.go();
      for (let b = 0; b < 10; b++) { if (!(await T.ev(() => A.UI.screen === 'battle' && A.UI.B && !A.UI.B.over))) { await T.tidy(); await T.ev(() => A.UI.nextEncounter()); await T.go(); } await T.win(); await tick(); }
      done.dungeon = await T.ev(() => (A.State.state.dungeon.forgottenroad || {}).clears || 0);
      // the Island Boss, twice; The Two Keys with its stage change, twice
      for (let k = 0; k < 2; k++) { await T.island('starter'); await T.startAt('heartwood', 9); if (await T.go()) { await T.win(); done.boss++; } await tick(); }
      for (let k = 0; k < 2; k++) {
        await T.island('celestial'); await T.startAt('c_threshold', 9); if (!(await T.go())) { await tick(); continue; }
        await T.ev(() => { const b = A.UI.B.b; b.foes[0].hp = 1; b.foes[0].shield = 0; b.foes[0].mechDone = true; b.party.forEach((f) => { f.hpMax = f.hp = 99999; }); });
        await T.ev(() => { const x = document.querySelector('[data-act="bAbility"]') || document.querySelector('.abtn:not(.off):not(.swap)'); if (x) x.click(); });
        if (await T.until(() => A.UI.B && A.UI.B.b && A.UI.B.b.enemy.stage === 2 && !A.UI.B.busy, null, 30000)) done.stage2++;
        await T.win(); done.twokeys++; await tick();
      }
      // Ascended rematches, four
      for (let k = 0; k < 4; k++) {
        await T.island('starter'); await T.tidy(); await T.ev(() => { const s = A.State.state; if (s.run) A.Rules.abandonRun(s); A.UI.e21Rematch(null, 'asc'); }); await sleep(700);
        await T.click('[data-act="c21Asc"][data-key="o_forge"]'); await T.until(() => !!document.querySelector('#pp-go')); await sleep(300); await T.click('#pp-go');
        if (await T.battleReady() && await T.ev(() => !!A.UI.B.b.enemy.ascended)) { await T.win(); done.asc++; await T.until(() => !!document.querySelector('#c21-back'), null, 20000); await T.click('#c21-back'); }
        await tick();
      }
      // Survival waves to 36
      await T.island('starter'); await T.survival();
      while (battles < 36) { if (await T.wave()) { done.waves++; await tick(); if (battles < 36) await T.nextWave(); } else break; }
      await T.stopSurvival();
      // cosmetics (bought in pass 1, changed in pass 2), the shop, building (pass 1), backgrounding
      await T.island('starter');
      for (let k = 0; k < 3; k++) {
        done.cos += await T.ev((buy) => { const s = A.State.state, M = A.Rules.M21; const a = s.aminas.find((x) => x.m21 && x.m21.r >= 3) || s.aminas[0];
          if (buy) { M.rec(s).sl += 400; const id = Object.keys(A.Data.COSMETICS).find((c) => !M.owns(s, c) && M.canBuy(s, c).ok); if (!id || !M.buy(s, id, true, M.canBuy(s, id).price).ok) return 0; const cat = A.Data.COSMETICS[id].cat; if (cat === 'aura' || cat === 'hue') M.wear(s, a.uid, cat, id); (window.__bought = window.__bought || []).push(id); A.State.save(); return 1; }
          // pass 2: what pass 1 bought is taken off and put back on (a change of cosmetics, nothing new bought)
          const wearable = Object.keys(A.Data.COSMETICS).filter((c) => M.owns(s, c) && /^(aura|hue)$/.test(A.Data.COSMETICS[c].cat) && M.canWear(s, a.uid, c).ok); if (!wearable.length) return 0;
          const id = wearable[(window.__ck = (window.__ck || 0) + 1) % wearable.length], cat = A.Data.COSMETICS[id].cat;
          const off = M.wear(s, a.uid, cat, null), on = M.wear(s, a.uid, cat, id); A.State.save(); return off.ok && on.ok ? 1 : 0; }, n === 1);
        await T.ev(() => { A.UI.closeAll(); A.UI.mastery('shop'); }); await sleep(600); done.shop++; await T.tidy(); }
      if (n === 1) for (let k = 0; k < 2; k++) done.build += await T.ev(() => { const s = A.State.state, W = A.World, iid = s.currentIsland; Object.keys(s.res).forEach((r) => (s.res[r] = 1e6)); const t = Object.keys(A.Data.BUILDINGS).find((b) => W.canBuildInfo(s, b, iid).ok); if (!t) return 0; for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const q = W.canPlace(s, iid, t, x, y, 0); if (q && (q === true || q.ok)) { const r = W.buildNew(s, iid, t, x, y, 0); if (r && r.ok) { A.State.save(); A.UI.afterAction(); return 1; } } } return 0; });
      for (let k = 0; k < 3; k++) { await T.hidden(true); await sleep(500); await T.hidden(false); await sleep(400); done.bg++; }
      for (const i of ['verdant', 'obsidian', 'celestial', 'starter']) await T.island(i);
      // the island in the same state at the end of each pass: construction finished, production collected (otherwise a
      // finished building or a full production bubble is counted as growth)
      await T.ev(() => { const s = A.State.state, W = A.World; W.buildingsOn(s, s.currentIsland).forEach((b) => { if (b.state === 'constructing' || b.state === 'upgrading') { b.state = 'built'; b.level = Math.max(1, b.level); } }); W.tickProduction(s, A.Rules.now()); W.buildingsOn(s, s.currentIsland).forEach((b) => { if (W.stock(s, b.id)) W.collect(s, b.id); }); A.State.save(); A.UI.closeAll(); A.UI.showIsland(true); });
      await T.until(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready(), null, 120000);
      // Phase 23B: and the imported models of the buildings on the island have finished loading (a Farm finished just
      // above has its model requested only now; sampled mid-load, its voxel stand-in was counted: failed regression run 1)
      await T.until(() => { const s = A.State.state; return A.World.buildingsOn(s, s.currentIsland).every((b) => !A.Data.BUILDING_MODELS[b.type] || b.state === 'ruined' || b.state === 'stored' || ['ready', 'failed'].indexOf(A.ModelSlots.status(b.type).state) >= 0); }, null, 120000);
      const end = await T.sample('end of pass ' + n, true); S.push(end);
      ok(battles >= 36 && done.dungeon >= 1 && done.boss === 2 && done.twokeys === 2 && done.stage2 === 2 && done.asc === 4 && done.cos === 3 && (n > 1 || done.build === 2), 'pass ' + n + ': 36 battles and the rest played: ' + JSON.stringify(Object.assign({ battles }, done)));
      return end;
    }
    const e1 = await pass(1), e2 = await pass(2); series.s36 = S;
    { const a1 = e1.items, a2 = e2.items, added = a2.filter((x) => !a1.includes(x)), gone = a1.filter((x) => !a2.includes(x)); console.log('  info  island items, end of pass 1 → pass 2: ' + a1.length + ' → ' + a2.length + (added.length ? '; new: ' + added.join(', ') : '') + (gone.length ? '; gone: ' + gone.join(', ') : '')); }
    { const d = {}; for (const k of new Set([...Object.keys(e1.tags), ...Object.keys(e2.tags)])) { const v = (e2.tags[k] || 0) - (e1.tags[k] || 0); if (v) d[k] = v; } console.log('  info  page elements by type, pass 1 → pass 2: ' + JSON.stringify(Object.entries(d).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 12))); console.log('  info  island breakdown, pass 1: ' + JSON.stringify(e1.breakdown).slice(0, 600)); console.log('  info  island breakdown, pass 2: ' + JSON.stringify(e2.breakdown).slice(0, 600)); }
    series.s36 = S.map((x) => Object.assign({}, x, { items: x.items.length, tags: undefined, breakdown: undefined }));
    console.log('  info  fresh page → end of pass 1 (caches filled, content added): heap ' + S[0].heapMB + ' → ' + e1.heapMB + ' MB, geometries ' + S[0].geos + ' → ' + e1.geos);
    level(e1, e2, 'pass 1 → pass 2 (36 more battles)');
    await T.ctx.close();
  }

  /* ===== 2. 100 battles ===== */
  if (on(2)) {
    const T = await open(); await T.scen('t21cAura'); await T.island('starter');
    // four Survival runs of 25 waves; sampled on the island after each run (like for like)
    let n = 0; const S = [];
    for (let run = 0; run < 4; run++) { await T.survival(); for (let w = 0; w < 25; w++) { if (!(await T.wave())) break; n++; if (w < 24) await T.nextWave(); }
      await T.stopSurvival(); await T.island('starter'); S.push(await T.sample(n + ' battles (on the island)', run === 0 || run === 3)); }
    series.s100 = S;
    ok(n === 100, '100 Survival battles on the battle screen (' + n + ')');
    // after the first run the battle caches are full: from there everything must stay level
    level(S[0], S[S.length - 1], '25 → 100 battles');
    const hs = S.map((x) => x.heapMB), mid = hs.slice(1).reduce((a, b) => a + b, 0) / (hs.length - 1); console.log('  info  heap after each 25 battles: ' + hs.join(', ') + ' MB');
    await T.ctx.close();
  }

  /* ===== 3. hidden page, Reduce Motion, Battery Saver ===== */
  if (on(3)) {
    const T = await open(); await T.scen('t21cAura'); await T.island('starter'); await sleep(1500);
    const window_ = async (ms) => { const a = await T.ev(() => ({ raf: window.__w.raf, draws: window.__w.draws })); await sleep(ms); const b = await T.ev(() => ({ raf: window.__w.raf, draws: window.__w.draws })); return { raf: b.raf - a.raf, draws: b.draws - a.draws }; };
    await T.hidden(true); await sleep(800); const h1 = await window_(3000);
    ok(h1.draws === 0 && h1.raf === 0, 'island, page hidden: nothing drawn and no animation frames for 3 s (' + JSON.stringify(h1) + ')');
    // the production refresh and the companion carousel wait while hidden (Phase 23A)
    const waits = await T.ev(async () => { let renders = 0, steps = 0; const r0 = A.UI.renderObjects, s0 = A.UI.selStep; A.UI.renderObjects = function () { renders++; return r0.apply(this, arguments); }; A.UI.selStep = function () { steps++; return s0.apply(this, arguments); };
      const iv = [...window.__w.intervals]; A.UI.selLast = 0; await new Promise((r) => setTimeout(r, 16500)); A.UI.renderObjects = r0; A.UI.selStep = s0; return { renders, steps }; });
    ok(waits.renders === 0 && waits.steps === 0, 'island, page hidden for 16 s: the 15-second production refresh and the companion carousel did no work (' + JSON.stringify(waits) + ')');
    const back = await T.ev(async () => { let renders = 0; const r0 = A.UI.renderObjects; A.UI.renderObjects = function () { renders++; return r0.apply(this, arguments); }; Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); await new Promise((r) => setTimeout(r, 300)); A.UI.renderObjects = r0; return renders; });
    ok(back >= 1, 'brought back: one catch-up refresh of production at once (' + back + ')');
    await T.ev(() => { A.State.state.settings.reduceMotion = true; A.Perf.apply && A.Perf.apply(); }); await sleep(1500); const rm = await window_(3000);
    ok(rm.raf <= 2, 'island, Reduce Motion: no ambient animation (' + JSON.stringify(rm) + ')');
    await T.ev(() => { A.State.state.settings.reduceMotion = false; A.Perf.apply && A.Perf.apply(); });
    await T.startAt('forgottenroad', 0); await T.go(); await sleep(800);
    await T.hidden(true); await sleep(800); const h2 = await window_(3000); await T.hidden(false);
    ok(h2.draws === 0 && h2.raf === 0, 'battle, page hidden: nothing drawn and no animation frames for 3 s (' + JSON.stringify(h2) + ')');
    const hp0 = await T.ev(() => { const e = A.UI.B.b.enemy; e.hpMax = e.hp = 99999; return e.hp; });
    await T.ev(() => { const b = document.querySelector('.abtn:not(.off):not(.swap)'); if (b) b.click(); });
    const hit = await T.until((h) => A.UI.B && A.UI.B.b.enemy.hp < h && !A.UI.B.busy, hp0, 30000);
    ok(hit, 'the battle carries on normally after the page comes back (an attack lands)');
    await T.ctx.close();
  }

  /* ===== 4. side modes repeated ===== */
  if (on(4)) {
    const T = await open(); await T.scen('t21cAura'); await T.island('starter');
    const hsRound = async () => { await T.tidy(); await T.ev(() => { A.UI.HS = null; A.UI.hideSeek(); }); if (!(await T.until(() => !!document.querySelector('.hs-lobby'), null, 20000))) return false; await T.click('[data-act=hsStart]'); await sleep(600); await T.click('[data-act=hsGo]');
      const r = await T.until(() => !!document.querySelector('.hsround .hs-act'), null, 120000); await T.click('[data-hs=leave]'); await sleep(400); await T.click('#cf-yes'); await sleep(900); await T.click('#hs-out'); await T.island('starter'); return r; };
    const defTest = async () => { await T.tidy(); return T.ev(() => { const s = A.State.state, P = A.Rules.PvP; P.setTeam(s, 'attack', s.aminas.slice(0, 3).map((a) => a.uid)); P.setTeam(s, 'defence', s.aminas.slice(1, 4).map((a) => a.uid)); A.UI.closeAll(); A.UI.defence(); const b = document.querySelector('[data-act=defTest]'); if (b) b.click(); return !!b; }); };
    let hs = 0, def = 0; hs += (await hsRound()) ? 1 : 0; def += (await defTest()) ? 1 : 0; await T.island('starter');
    const a = await T.sample('after one Hide & Seek round and one Island Defence test');
    for (let k = 0; k < 3; k++) { hs += (await hsRound()) ? 1 : 0; def += (await defTest()) ? 1 : 0; await sleep(800); }
    await T.island('starter'); const b = await T.sample('after three more of each');
    ok(hs === 4 && def === 4, 'four Hide & Seek rounds in 3D against computer players and four Island Defence tests (' + hs + ', ' + def + ')');
    ok(b.canvases <= a.canvases && b.contexts - a.contexts <= 3 && warnings.length === 0, 'WebGL: no canvases left behind (' + a.canvases + ' → ' + b.canvases + '), no "too many active contexts" or context-lost warnings (' + warnings.length + ')');
    ok(b.listeners <= a.listeners + 2 && b.intervals <= a.intervals + 1, 'listeners and interval timers level after the side modes (' + a.listeners + '/' + a.intervals + ' → ' + b.listeners + '/' + b.intervals + ')');
    ok(b.heapMB - a.heapMB <= HEAP_SWING, 'heap after the side modes ' + a.heapMB + ' → ' + b.heapMB + ' MB (limit +' + HEAP_SWING + ')');
    await T.ctx.close();
  }

  /* ===== 5. closing and reopening ===== */
  if (on(5)) {
    const T = await open(); await T.scen('t21aShop'); await T.island('starter'); const fresh = await T.sample('first launch, island'); const hs = [fresh.heapMB];
    for (let k = 0; k < 5; k++) { await T.survival(); for (let w = 0; w < 3; w++) { if (await T.wave() && w < 2) await T.nextWave(); } await T.stopSurvival();
      const sv = await T.ev(() => localStorage.getItem(A.Data.SAVE_KEY)); await T.page.reload(); await T.page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
      const same = await T.ev((raw) => { const a = JSON.parse(raw), b = JSON.parse(localStorage.getItem(A.Data.SAVE_KEY)); return a.aminas.length === b.aminas.length && JSON.stringify(a.survival) === JSON.stringify(b.survival) && JSON.stringify(a.res) === JSON.stringify(b.res); }, sv);
      await T.ev(() => { A.Perf.reportSlow = () => {}; A.UI.acts.continue(); }); await T.until(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready(), null, 120000);
      const m = await T.sample('reopened ' + (k + 1)); hs.push(m.heapMB); ok(same, 'reopen ' + (k + 1) + ': the save is intact');
    }
    series.reopen = hs; ok(Math.max(...hs) - fresh.heapMB <= 6, 'after each reopening memory is back to the first launch\'s level (' + hs.join(', ') + ' MB)');
    await T.ctx.close();
  }

  fs.mkdirSync(path.join(ROOT, 'docs/audit23a'), { recursive: true }); if (Object.keys(series).length && !ONLY) fs.writeFileSync(path.join(ROOT, 'docs/audit23a/memory-series.json'), JSON.stringify(series, null, 1));
  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + [...new Set(errors)].slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log('\nbrowser memory 23A: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
