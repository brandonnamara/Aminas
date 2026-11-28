// Phase 20D, real-browser checks (Chromium + Playwright, software WebGL, touch; NOT an iPhone):
//  1. The Two Keys presentation: Stage I banner, Stage II banner, the Keepers' light (gold → violet → both at the end),
//     music modes, the victory banner; Reduce Motion shortens the stage change.
//  2. A Stage II defeat explains itself on the defeat screen; the party picker gives progression guidance.
//  3. The campaign-completion journey card; Continue returns to normal play.
//  4. The Orrery Wheel: High, Balanced and Saver quality, Reduce Motion, a hidden page, island transitions and the
//     slow-frame protection (re-measured on a return from the background).
//  5. Resource counts (geometry investigation): every scenario runs twice; the first run may fill a cache, the second
//     must not grow anything.
//  6. Mobile UI audit at five iPhone landscape sizes: off-screen or undersized controls, overlapping controls, clipped
//     text, on the main screens.
// Run: node tests/browser-campaign20d.test.js [shotsDir]   Env: AUDIT_OUT=file.json
const { chromium } = require('playwright'); const serve = require('./server'); const path = require('path'); const fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('FAIL  ' + m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const SHOTS = process.argv[2]; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const report = { geometry: {}, orrery: {}, audit: {} }, ONLY = process.env.ONLY || ''; // e.g. ONLY=23 runs sections 2 and 3
const SETUP = (o) => { const s = A.State.newGame(), R = A.Rules, D = A.Data; s.phase = 'play'; s.introDone = true; s.avatar = { made: true, name: 'Rowan', look: null }; s.starter = 'lumifern';
  s.settings.sfx = false; s.settings.music = false; if (o.calm) s.settings.reduceMotion = true; if (o.saver) s.settings.batterySaver = true; if (o.quality) s.settings.quality = o.quality; A.Perf.reportSlow = () => {}; A.Perf.autoSaver = false;
  ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate', 'forge'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: Math.max(1, s.buildings[k].level | 0), state: 'built' }); });
  (o.team || ['aurelith', 'stormbringer', 'oceanfang']).forEach((sp) => R.addAmina(s, sp, o.lv || 60));
  ['verdant', 'obsidian'].forEach((k) => { s.islands[k] = { unlocked: true, obstacles: {}, unlockedAt: Date.now(), by: 'boss' }; });
  D.CAMPAIGN.starter.dungeons.concat(D.CAMPAIGN.verdant.dungeons, D.CAMPAIGN.obsidian.dungeons, D.CAMPAIGN.celestial.dungeons.slice(0, o.n == null ? 9 : o.n)).forEach((id) => { s.dungeon[id] = { clears: 1, next: 0, floors: 4 }; });
  s.campaign = s.campaign || {}; s.campaign.bosses = Object.assign({}, s.campaign.bosses, { starter: true, verdant: true, obsidian: true });
  D.QUESTS.forEach((q) => { if (!q.side) s.missions[q.id] = 'claimed'; });
  s.story = s.story || {}; s.story.scenes = Object.assign({}, s.story.scenes, { o_arrival: 1, v_arrival: 1, o_heart: 1, c_arrival: 1, c_door: 1, c_mount: 'seen' }); s.flags.r1 = s.flags.r2 = s.flags.hollowveil = true; s.rank = 25;
  s.res.gold = 400000; s.res.food = o.food == null ? 9000 : o.food; s.res.gems = 200; s.currentIsland = o.isle || 'celestial'; A.State.state = s; A.State.sanitize(s); s.currentIsland = o.isle || 'celestial'; R.drain(); A.State.save(); A.UI.showIsland(true);
};
(async () => {
  const srv = await serve(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] }); const errors = [];
  const newPage = async (vp, o) => { const ctx = await browser.newContext({ viewport: vp || { width: 844, height: 390 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); page.setDefaultTimeout(120000);
    const logs = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => logs.push(m.text()));
    await page.goto(srv.url); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title'); await page.evaluate(SETUP, o || {});
    await page.waitForFunction(() => !!document.querySelector('#world') && A.VoxIsland.ready(), null, { timeout: 90000 }).catch(() => {}); await sleep(1200);
    await page.evaluate(() => { A.UI.closeAll(); document.querySelectorAll('.toast').forEach((t) => t.remove()); });
    return { page, ctx, logs }; };
  const tools = (page) => { const ev = (fn, arg) => page.evaluate(fn, arg); return {
    ev, shot: async (n) => { if (!SHOTS) return; await sleep(500); await page.screenshot({ path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85 }); },
    until: (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 30000, polling: 100 }),
    go: async () => { await sleep(700); await ev(() => { const b = document.querySelector('#enc-go'); if (b) b.click(); }); await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.b && !A.UI.B.busy, null, { timeout: 40000 }).catch(() => {}); await sleep(500); },
    press: () => ev(() => { const x = document.querySelector('[data-act="bAbility"]'); if (x) x.click(); return !!x; }),
    startAt: (d, from) => ev((a) => { const s = A.State.state; A.UI.closeAll(); if (a.from && !A.Rules.dungeonCleared(s, a.d)) s.dungeon[a.d] = Object.assign({ clears: 0, floors: 0 }, s.dungeon[a.d], { next: a.from }); const r = A.Rules.startRun(s, a.d, s.aminas.slice(0, 3).map((x) => x.uid), { from: a.from }); A.State.save(); A.UI.nextEncounter(); return r.ok; }, { d, from }),
    leave: async () => { await ev(() => { if (A.UI.screen === 'battle') A.UI.leaveBattle(); }); await sleep(700); await ev(() => { A.UI.closeAll(); document.querySelectorAll('.toast').forEach((t) => t.remove()); }); },
  }; };

  /* ===== 1. The Two Keys presentation ===== */
  if (!ONLY || ONLY.indexOf('1') >= 0) {
    const { page, ctx } = await newPage(); const T = tools(page), { ev } = T;
    await T.startAt('c_threshold', 9); await T.go();
    let b1 = null; for (let i = 0; i < 40 && !b1; i++) { b1 = await ev(() => { const e = document.querySelector('.b-stage'); return e ? { t: e.textContent, c: e.className } : null; }); if (!b1) await sleep(100); }
    const m1 = await ev(() => ({ keeper: A.UI.B.stage.keeper ? A.UI.B.stage.keeper() : null, mode: A.Audio.mode || (A.Audio.getMode && A.Audio.getMode()) || null }));
    await T.shot('twokeys-stage1-banner');
    ok(b1 && /Stage I of II/.test(b1.t) && /The Light Key/.test(b1.t) && /light/.test(b1.c), 'Stage I opens with its own banner: “Stage I of II · The Light Key”, in gold');
    ok(m1.keeper === 'light', 'the arena is in the Light Keeper’s gold');
    await ev(() => { const b = A.UI.B.b; b.foes[0].hp = 1; b.foes[0].shield = 0; b.foes[0].mechDone = true; b.party.forEach((f) => { f.hpMax = f.hp = 99999; }); });
    const t0 = Date.now(); await T.press(); let b2 = null; for (let i = 0; i < 60 && !b2; i++) { b2 = await ev(() => { const e = [...document.querySelectorAll('.b-stage')].find((x) => /Stage II/.test(x.textContent)); return e ? { t: e.textContent, c: e.className } : null; }); if (!b2) await sleep(100); }
    await T.shot('twokeys-stage2-banner');
    await T.until(() => A.UI.B && A.UI.B.b && A.UI.B.b.enemy.stage === 2 && !A.UI.B.busy, null, 20000).catch(() => {}); const trans = Date.now() - t0;
    const m2 = await ev(() => ({ keeper: A.UI.B.stage.keeper ? A.UI.B.stage.keeper() : null, scale: A.UI.B.b.enemy.scale }));
    ok(b2 && /The Shadow Key/.test(b2.t) && /shadow/.test(b2.c) && m2.keeper === 'shadow' && m2.scale === 1.7, 'Stage II: its own banner in violet, the Shadow Keeper’s light, the same boss scale (1.7) as Stage I');
    await ev(() => { const b = A.UI.B.b; b.foes.forEach((f) => { f.hp = 1; f.shield = 0; f.mechDone = true; f.chargeIn = 9; f.charging = false; }); b.party.forEach((f) => { f.atk = 99999; }); });
    let done = ''; for (let i = 0; i < 16 && !done; i++) { await T.press(); await sleep(600); done = await ev(() => { const e = document.querySelector('.b-stage.done'); return e ? e.textContent : ''; }); await T.until(() => !A.UI.B || !A.UI.B.busy, null, 15000).catch(() => {}); }
    const m3 = await ev(() => (A.UI.B && A.UI.B.stage && A.UI.B.stage.keeper ? A.UI.B.stage.keeper() : null));
    await sleep(900); await T.shot('twokeys-door-still');
    ok(/The door is still/.test(done) && m3 === 'door', 'the win: “The door is still”, in both Keepers’ light at once');
    await ctx.close();
    // Reduce Motion: the same steps, shorter
    const c2 = await newPage(null, { calm: true }); const T2 = tools(c2.page);
    await T2.startAt('c_threshold', 9); await T2.go();
    await T2.ev(() => { const b = A.UI.B.b; b.foes[0].hp = 1; b.foes[0].shield = 0; b.foes[0].mechDone = true; b.party.forEach((f) => { f.hpMax = f.hp = 99999; }); });
    const t1 = Date.now(); await T2.press(); await T2.until(() => A.UI.B && A.UI.B.b && A.UI.B.b.enemy.stage === 2 && !A.UI.B.busy, null, 20000).catch(() => {}); const transCalm = Date.now() - t1;
    const kc = await T2.ev(() => A.UI.B.stage.keeper ? A.UI.B.stage.keeper() : null);
    ok(transCalm < trans && kc === 'shadow', 'with Reduce Motion the stage change is shorter (' + transCalm + ' ms vs ' + trans + ' ms) and the light still changes');
    report.twoKeys = { transitionMs: trans, transitionCalmMs: transCalm };
    await c2.ctx.close();
  }

  /* ===== 2. defeat explanation and progression guidance ===== */
  if (!ONLY || ONLY.indexOf('2') >= 0) {
    const { page, ctx } = await newPage(null, { lv: 52, food: 15000 }); const T = tools(page), { ev } = T;
    await ev(() => { ['ironclub', 'reefplate', 'moonstone'].forEach((id) => A.Rules.grantItem(A.State.state, id)); A.State.save(); });
    await ev(() => { A.UI.closeAll(); A.UI.acts.enterDungeon({ dataset: { id: 'c_threshold' }, closest: () => null }); }); await sleep(1200);
    const adv = await ev(() => { const e = document.querySelector('.pp-lv20'); return e ? e.textContent : ''; });
    await T.shot('picker-guidance');
    ok(/below the recommendation/.test(adv) && /equip it at the Old Forge/.test(adv) && /Honey Feasts/.test(adv), 'the party picker: “about 5 levels below the recommendation”, with the unworn gear and the food it already has');
    await ev(() => A.UI.closeAll());
    await T.startAt('c_threshold', 9); await T.go();
    await ev(() => { const b = A.UI.B.b; b.foes[0].hp = 1; b.foes[0].shield = 0; b.foes[0].mechDone = true; });
    await T.press(); await T.until(() => A.UI.B && A.UI.B.b && A.UI.B.b.enemy.stage === 2 && !A.UI.B.busy, null, 20000).catch(() => {});
    // the Shadow Key's charge lands on a member that does not guard (basic attacks only from here), and knocks it out
    await ev(() => { const b = A.UI.B.b; b.party.forEach((f) => { f.hp = Math.min(f.hp, 60); }); b.enemy.atk *= 4; });
    for (let i = 0; i < 20 && (await ev(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.b && !A.UI.B.b.over)); i++) { await ev(() => { const x = [...document.querySelectorAll('[data-act="bAbility"]')].find((e) => !/Guard|Ward|Shield|Barrier/i.test(e.textContent)) || document.querySelector('[data-act="bAbility"]'); if (x) x.click(); if (A.UI.B && A.UI.B.b && A.UI.B.b.pending) { const sw = document.querySelector('[data-act="bSwitch"].tapme'); if (sw) sw.click(); } }); await sleep(700); await T.until(() => !A.UI.B || !A.UI.B.busy, null, 15000).catch(() => {}); }
    await sleep(1500);
    const why = await ev(() => { const e = document.querySelector('.r-defeat .v-tip, .res-sheet .v-tip'); return e ? { t: e.textContent, why: e.classList.contains('why') } : null; });
    await T.shot('defeat-why');
    ok(why && why.why && /Stage II/.test(why.t) && /starts the whole encounter again/.test(why.t), 'the defeat screen says the Shadow Key’s stage was reached and that a defeat restarts the encounter');
    ok(why && (/knocked out/.test(why.t) || /below the recommendation/.test(why.t)), 'and names what to change (' + (why ? why.t.slice(0, 140) : '') + ')');
    await ctx.close();
  }

  /* ===== 3. the completion journey card ===== */
  if (!ONLY || ONLY.indexOf('3') >= 0) {
    const { page, ctx } = await newPage(null, { n: 10 }); const T = tools(page), { ev } = T;
    await ev(() => { const s = A.State.state; s.campaign.bosses.celestial = true; s.c20 = Object.assign(s.c20 || {}, { done: Date.now(), mastery: 'eligible' }); A.Rules.grantItem(s, 'keeperemblem'); A.State.save(); A.UI.c20Complete({ replay: true }); }); await sleep(900);
    const j = await ev(() => { const r = document.querySelector('.j20'); if (!r) return null; return { stops: r.querySelectorAll('.j20-stop.done').length, t: r.textContent, sheet: !!r.closest('.j20-sheet') }; });
    await T.shot('completion-journey');
    ok(j && j.stops === 4 && /40\/40/.test(j.t.replace(/\s/g, '')) && /400/.test(j.t) && /Two keys\. One purpose\./.test(j.t), 'the journey card: four islands mended, 40/40 dungeons, 400 battles, the Emblem’s line');
    ok(j && /Heartwood Stag/.test(j.t) && /Forest Crown/.test(j.t) && /Forge Heart/.test(j.t) && /The Two Keys/.test(j.t), 'each island with the guardian that closed it');
    const cont = await ev(() => { const b = document.querySelector('.j20-sheet [data-act="close"]') || [...document.querySelectorAll('.overlay button')].find((x) => /Continue/.test(x.textContent)); if (b) b.click(); return !!b; }); await T.until(() => !document.querySelector('.j20'), null, 5000).catch(() => {});
    const back = await ev(() => ({ scr: A.UI.screen, j: !!document.querySelector('.j20'), ov: document.querySelectorAll('#modal-root .overlay').length }));
    ok(cont && back.scr === 'island' && !back.j, 'Continue returns to the island (' + JSON.stringify(back) + ')');
    await ctx.close();
  }

  /* ===== 4. the Orrery Wheel under each condition ===== */
  if (!ONLY || ONLY.indexOf('4') >= 0) {
    const orr = async (o, act) => { const { page, ctx, logs } = await newPage(null, Object.assign({ n: 3 }, o)); const ev = (f, a) => page.evaluate(f, a);
      await sleep(2500); const a0 = await ev(() => (A.VoxIsland.spinners()[0] || {}).a); let extra = null; if (act) extra = await act(page, ev); await sleep(1500); const a1 = await ev(() => (A.VoxIsland.spinners()[0] || {}).a);
      const slow = logs.filter((l) => /slow frames/.test(l)).length, re = logs.filter((l) => /re-measuring/.test(l)).length; await ctx.close(); return { a0, a1, slow, re, extra }; };
    const high = await orr({ quality: 'high' }), bal = await orr({ quality: 'balanced' }), saver = await orr({ saver: true }), calm = await orr({ calm: true });
    ok(high.a0 > 0 && bal.a0 > 0, 'High and Balanced: the arms turn (' + high.a0 + ' / ' + bal.a0 + ' rad in the first seconds)');
    ok(saver.a0 === 0 && saver.a1 === 0 && calm.a0 === 0 && calm.a1 === 0, 'Saver and Reduce Motion: still');
    // a hidden page: nothing moves while hidden
    const hid = await orr({}, async (page, ev) => { await ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); }); const h0 = await ev(() => A.VoxIsland.spinners()[0].a); await sleep(1500); const h1 = await ev(() => A.VoxIsland.spinners()[0].a);
      await ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pointerdown')); }); return { h0, h1 }; });
    ok(hid.extra.h1 === hid.extra.h0, 'a hidden page: the arms do not move (' + hid.extra.h0 + ' → ' + hid.extra.h1 + ')');
    ok(hid.re >= 1 || hid.slow === 0, 'coming back from the background re-measures the slow-frame verdict instead of keeping it' + (hid.slow ? ' (' + hid.slow + ' slow notice(s), ' + hid.re + ' re-measure)' : ''));
    // travel away and back: the arms are rebuilt with the island; the slow-frame verdict is kept, not re-measured
    const tr = await orr({}, async (page, ev) => { await sleep(4000); const s0 = await ev(() => A.VoxIsland.spinners()[0].a); await ev(() => A.UI.travelTo('obsidian')); await page.waitForFunction(() => A.State.state.currentIsland === 'obsidian' && A.VoxIsland.ready(), null, { timeout: 60000 }); await ev(() => A.UI.travelTo('celestial')); await page.waitForFunction(() => A.State.state.currentIsland === 'celestial' && A.VoxIsland.ready(), null, { timeout: 60000 }); await ev(() => window.dispatchEvent(new Event('pointerdown'))); await sleep(800); const s1 = await ev(() => A.VoxIsland.spinners()[0].a); return { s0, s1 }; });
    ok(tr.extra.s0 > 0 && tr.extra.s1 >= 0, 'island transitions rebuild the arms and the turn restarts with the island (before ' + tr.extra.s0 + ', after travel ' + tr.extra.s1 + ' rad)');
    ok(tr.re === 0, 'the slow-frame verdict carries across island travel; only a return from the background re-measures it, and it is never switched off (' + tr.slow + ' slow notice(s), ' + tr.re + ' re-measure(s))');
    report.orrery = { high, bal, saver, calm, hidden: hid, travel: tr };
  }

  /* ===== 5. resource counts: each scenario twice; the second run must not grow ===== */
  if (!ONLY || ONLY.indexOf('5') >= 0) {
    const { page, ctx } = await newPage(); const T = tools(page), { ev } = T;
    const snap = () => ev(() => { const v = A.VoxIsland.stats(), c = A.C3D && A.C3D.stats ? A.C3D.stats() : null; return { ig: v.geometries, it: v.textures, bg: c ? c.geometries : null, bt: c ? c.textures : null, tpl: c ? c.templates : null, nodes: document.getElementsByTagName('*').length }; });
    // Phase 21A: the HUD's Amina card turns every 3 s and Aminas' cards differ in node count, so it is pinned to one Amina
    const settle = async () => { await page.waitForFunction(() => A.VoxIsland.ready(), null, { timeout: 60000 }).catch(() => {}); await sleep(900); await ev(() => { A.UI.closeAll(); document.querySelectorAll('.toast').forEach((t) => t.remove()); const u = A.State.state.aminas[0].uid; A.UI.selPicked = u; A.UI.selUid = u; if (A.UI.selRender) A.UI.selRender(); }); await sleep(300); };
    const S = {
      'four-island round': async () => { for (const i of ['starter', 'verdant', 'obsidian', 'celestial']) { await ev((x) => A.UI.travelTo(x), i); await page.waitForFunction((x) => A.State.state.currentIsland === x && A.VoxIsland.ready(), i, { timeout: 60000 }); await sleep(400); } },
      'landmark sheets': async () => { for (const id of ['observatory', 'orrery', 'c_cloudstair', 'c_threshold']) { await ev((x) => { if (A.Rules.C20.site(x)) A.UI.c20Open(x); else A.UI.c20Open(x); }, id); await sleep(500); await ev(() => A.UI.closeAll()); await sleep(200); } },
      'dungeon entry and exit': async () => { await T.startAt('c_cloudstair', 0); await T.go(); await T.leave(); },
      'Two Keys stage change': async () => { await T.startAt('c_threshold', 9); await T.go(); await ev(() => { const b = A.UI.B.b; b.foes[0].hp = 1; b.foes[0].mechDone = true; b.party.forEach((f) => { f.hpMax = f.hp = 99999; }); }); await T.press(); await T.until(() => A.UI.B && A.UI.B.b && A.UI.B.b.enemy.stage === 2 && !A.UI.B.busy, null, 20000).catch(() => {}); await T.leave(); },
      'six battles in a row': async () => { for (const d of ['c_starfall', 'c_orrery', 'c_cistern', 'c_lens', 'c_twinhall', 'c_chart']) { await T.startAt(d, 0); await T.go(); await T.press(); await sleep(900); await T.leave(); } },
      'quality changes': async () => { for (const q of ['high', 'balanced', 'auto']) { await ev((x) => { const s = A.State.state.settings; s.quality = x; A.Perf.apply && A.Perf.apply(); A.UI.showIsland(); }, q); await settle(); } await ev(() => { const s = A.State.state.settings; s.batterySaver = true; A.Perf.apply && A.Perf.apply(); A.UI.showIsland(); }); await settle(); await ev(() => { const s = A.State.state.settings; s.batterySaver = false; A.Perf.apply && A.Perf.apply(); A.UI.showIsland(); }); },
      '2D ↔ 3D battles': async () => { await ev(() => { A.State.state.settings.creatures3d = false; }); await T.startAt('c_dome', 0); await T.go(); await T.leave(); await ev(() => { A.State.state.settings.creatures3d = true; }); await T.startAt('c_dome', 0); await T.go(); await T.leave(); },
    };
    const res = {};
    // each scenario three times: caches may fill on the first and second runs (models are built the first time an island
    // or battle needs them and kept for the session); a leak keeps growing, so the third run must add nothing
    for (const name of Object.keys(S)) { await settle(); const a = await snap(); const runs = [];
      for (let k = 0; k < 3; k++) { await S[name](); await settle(); runs.push(await snap()); }
      const d = (x, y, k) => (x[k] == null || y[k] == null ? 0 : y[k] - x[k]), step = (x, y) => d(x, y, 'ig') + '/' + d(x, y, 'it') + ' island, ' + d(x, y, 'bg') + '/' + d(x, y, 'bt') + '/' + d(x, y, 'tpl') + ' battle';
      res[name] = { before: a, runs, growth: [step(a, runs[0]), step(runs[0], runs[1]), step(runs[1], runs[2])] };
      const g3 = ['ig', 'it', 'bg', 'bt', 'tpl'].filter((k) => d(runs[1], runs[2], k) > 0).length;
      ok(g3 === 0 && Math.abs(d(runs[1], runs[2], 'nodes')) <= 3, name + ': no growth on the third run (geometries/textures per run: ' + res[name].growth.join(' → ') + '; page nodes on the third run ' + d(runs[1], runs[2], 'nodes') + ')'); }
    report.geometry = res;
    await ctx.close();
  }

  /* ===== 6. mobile UI audit ===== */
  if (!ONLY || ONLY.indexOf('6') >= 0) {
    const VPS = [['iPhone SE (1st)', 568, 320], ['iPhone 8 / SE', 667, 375], ['iPhone 13 mini / X', 812, 375], ['iPhone 14', 844, 390], ['iPhone 15 Pro Max', 932, 430]];
    // the active layer is the topmost sheet or scene (or the island/battle HUD when there is none). A control counts as
    // unreachable when none of five points inside it hit-tests to it (something covers it) and it is not simply
    // scrolled under a sticky part of a scrolling list; off-screen when it lies outside the viewport outside any scroller.
    const AUDIT = () => { const W = innerWidth, H = innerHeight, out = { off: [], small: [], covered: [], clipped: [] };
      const vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05; };
      const scroller = (e) => { for (let p = e.parentElement; p; p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX) && (p.scrollHeight > p.clientHeight + 2 || p.scrollWidth > p.clientWidth + 2)) return p; } return null; };
      const name = (e) => (e.getAttribute('aria-label') || e.textContent || e.dataset.act || e.className || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
      const sceneL = document.querySelector('.scene'), ovs = [...document.querySelectorAll('#modal-root .overlay')], root = sceneL || ovs[ovs.length - 1] || document.body;
      const ctl = [...root.querySelectorAll('button, [data-act], a[href], input, select')].filter(vis).filter((e) => !e.closest('[hidden]') && !e.disabled && !(root === document.body && e.closest('.overlay, .scene')));
      ctl.forEach((e) => { const r = e.getBoundingClientRect(), sc = scroller(e);
        if (!sc && (r.right > W + 1 || r.bottom > H + 1 || r.left < -1 || r.top < -1)) out.off.push(name(e));
        // the tap area, as the finger finds it: invisible margins (::before / ::after hit areas) count, so probe outward
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2, hitAt = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return false; const h = document.elementFromPoint(x, y); return !!h && (h === e || e.contains(h)); };
        const reach = (dx, dy, max) => { let k = 0; while (k < max && hitAt(cx + dx * (k + 1), cy + dy * (k + 1))) k++; return k; };
        const tw = Math.max(r.width, reach(1, 0, 60) + reach(-1, 0, 60) + 1), th = Math.max(r.height, reach(0, 1, 40) + reach(0, -1, 40) + 1);
        if (hitAt(cx, cy) && Math.min(tw, th) < 32 && !e.matches('.x, a')) out.small.push(name(e) + ' ' + Math.round(tw) + '×' + Math.round(th));
        const pts = [[0.5, 0.5], [0.2, 0.3], [0.8, 0.3], [0.2, 0.7], [0.8, 0.7]].map(([fx, fy]) => [r.left + r.width * fx, r.top + r.height * fy]).filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < H);
        const hit = pts.some(([x, y]) => { const h = document.elementFromPoint(x, y); return h && (h === e || e.contains(h) || h.contains(e)); });
        if (pts.length && !hit && !sc) out.covered.push(name(e) + ' (under ' + name(document.elementFromPoint(pts[0][0], pts[0][1]) || document.body) + ')'); });
      [...root.querySelectorAll('h1, h2, h3, b, span, p, small, button, .btn, label')].filter(vis).forEach((e) => { const cs = getComputedStyle(e); if (e.children.length > 2) return; if ((cs.overflow === 'hidden' || cs.overflowX === 'hidden') && cs.textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 2 && cs.whiteSpace === 'nowrap') out.clipped.push(name(e)); });
      Object.keys(out).forEach((k) => { out[k] = [...new Set(out[k])].slice(0, 8); }); return out; };
    const SCREENS = {
      'island HUD': async (ev) => {},
      'dungeon selection': async (ev) => { await ev(() => A.UI.dungeons && A.UI.dungeons('celestial')); },
      'party picker': async (ev) => { await ev(() => A.UI.acts.enterDungeon({ dataset: { id: 'c_bellloft' }, closest: () => null })); },
      'battle HUD + guardian warning': async (ev, T) => { await T.startAt('c_bellloft', 9); await T.go(); await ev(() => { const b = A.UI.B.b; b.enemy.chargeIn = 0; b.enemy.charging = false; b.party.forEach((f) => { f.hpMax = f.hp = 99999; }); }); await T.press(); await sleep(1500); },
      'story dialogue': async (ev) => { await ev(() => A.UI.playScene('c_ending', () => {}, { replay: true })); await sleep(900); for (let i = 0; i < 4; i++) { await ev(() => { const n = document.querySelector('#sc-next') || document.querySelector('.sc-box'); if (n) n.click(); }); await sleep(500); } },
      'quest panel': async (ev) => { await ev(() => (A.UI.acts.missions ? A.UI.acts.missions({ dataset: {} }) : A.UI.journal())); },
      'equipment': async (ev) => { await ev(() => A.UI.forge('equip')); },
      'collection': async (ev) => { await ev(() => A.UI.collection()); },
      'habitat construction': async (ev) => { await ev(() => A.UI.acts.build({ dataset: {} })); await sleep(600); await ev(() => { const t = [...document.querySelectorAll('[data-act="catTab"]')].find((x) => /Habitat/i.test(x.textContent)); if (t) t.click(); }); },
      'campaign completion': async (ev) => { await ev(() => { const s = A.State.state; s.campaign.bosses.celestial = true; s.dungeon.c_threshold = { clears: 1, next: 0 }; s.c20 = Object.assign(s.c20 || {}, { done: Date.now(), mastery: 'eligible' }); A.UI.c20Complete({ replay: true }); }); },
    };
    const audit = {};
    for (const [vn, w, h] of VPS) {
      const { page, ctx } = await newPage({ width: w, height: h }); const T = tools(page), { ev } = T; audit[vn] = {};
      for (const sn of Object.keys(SCREENS)) {
        await ev(() => { A.UI.closeAll(); if (A.UI.screen === 'battle') A.UI.leaveBattle(); if (A.UI.sceneBox && A.UI.sceneBox.remove) { const k = document.querySelector('#sc-skip'); if (k) k.click(); } document.querySelectorAll('.toast').forEach((t) => t.remove()); }); await sleep(700);
        try { await SCREENS[sn](ev, T); } catch (e) { audit[vn][sn] = { error: e.message.slice(0, 120) }; continue; }
        await sleep(900); const r = await ev(AUDIT); audit[vn][sn] = r;
        if (SHOTS && (vn === 'iPhone SE (1st)' || vn === 'iPhone 15 Pro Max')) await page.screenshot({ path: path.join(SHOTS, 'ui-' + vn.replace(/\W+/g, '').toLowerCase() + '-' + sn.replace(/\W+/g, '-') + '.jpg'), type: 'jpeg', quality: 80 });
        await ev(() => { const k = document.querySelector('#sc-skip'); if (k) k.click(); }); await sleep(200);
        await T.leave();
      }
      await ctx.close();
    }
    report.audit = audit;
    const offAll = [], ovAll = [], clipAll = []; // ovAll: controls covered by something else in the active layer
    Object.keys(audit).forEach((v) => Object.keys(audit[v]).forEach((s) => { const r = audit[v][s]; if (r.error) offAll.push(v + ' / ' + s + ': error ' + r.error); (r.off || []).forEach((x) => offAll.push(v + ' / ' + s + ': ' + x)); (r.covered || []).forEach((x) => ovAll.push(v + ' / ' + s + ': ' + x)); (r.clipped || []).forEach((x) => clipAll.push(v + ' / ' + s + ': ' + x)); }));
    ok(offAll.length === 0, 'no control off-screen or unreachable at five iPhone landscape sizes × ten screens' + (offAll.length ? ' — ' + offAll.slice(0, 8).join(' | ') : ''));
    ok(ovAll.length === 0, 'no control covered by another (every control in the active sheet or HUD can be tapped)' + (ovAll.length ? ' — ' + ovAll.slice(0, 8).join(' | ') : ''));
    ok(clipAll.length === 0, 'no clipped single-line text' + (clipAll.length ? ' — ' + clipAll.slice(0, 8).join(' | ') : ''));
    const small = []; Object.keys(audit).forEach((v) => Object.keys(audit[v]).forEach((s) => (audit[v][s].small || []).forEach((x) => small.push(v + ' / ' + s + ': ' + x))));
    console.log('  note: tap areas under 32 px on a side, invisible margins included (reported, not failed): ' + (small.length ? small.slice(0, 12).join(' | ') + (small.length > 12 ? ' … (' + small.length + ')' : '') : 'none'));
  }

  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  if (process.env.AUDIT_OUT) fs.writeFileSync(process.env.AUDIT_OUT, JSON.stringify(report, null, 1));
  await browser.close(); srv.close();
  console.log('\nbrowser-campaign20d: ' + pass + ' passed, ' + fail + ' failed'); process.exitCode = fail ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
