// Phase 21B, real-browser checks (Chromium + Playwright, software WebGL, touch; NOT an iPhone):
//  1. The Endgame hub: hidden before the campaign is complete, then a third Battle-hub card; every card opens its screen.
//  2. Advanced trials: the matrix, the dungeon screen's trials, the party picker (Duo limited to two, requirements and the
//     party's answers shown before entry), the battle-screen line, leaving, a reload mid-battle (attempt void, then
//     restart), and the result cards (complete, with Starlight once; failed, with the reason and "try again").
//  3. Island Boss rematches: the screen, a Two Keys rematch through the battle screen (two stages, no story, no unlock),
//     the result card, "Again", and leaving a rematch unrecorded.
//  4. Island companion auras: shown only on Aminas that wear one, motes by quality tier, still with Reduce Motion, paused
//     with the island, also in the 2D island, and no change to the 3D island's draw calls.
//  5. Touch: the new menus at five iPhone landscape sizes (effective areas, no overlaps), and redirected taps never
//     reaching a purchase, confirmation or destructive control.
//  6. Developer tools with D.DEV_TOOLS = false: no panel, no scenarios, no shortcuts, no diagnostics.
// Run: node tests/browser-endgame21b.test.js [shotsDir]   Env: ONLY=123456  AUDIT_OUT=file.json
const { chromium } = require('playwright'); const serve = require('./server'); const path = require('path'); const fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('FAIL  ' + m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const SHOTS = process.argv[2]; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ONLY = process.env.ONLY || '', on = (n) => !ONLY || ONLY.indexOf(String(n)) >= 0, report = { touch: {}, aura: {}, release: {} };
(async () => {
  const srv = await serve(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] }); const errors = [];
  const newPage = async (vp, scen, o) => { o = o || {}; const ctx = await browser.newContext({ viewport: vp || { width: 844, height: 390 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); page.setDefaultTimeout(120000);
    page.on('pageerror', (e) => errors.push(e.message));
    if (o.release) await page.route('**/src/data.js', async (route) => { const r = await route.fetch(); const body = (await r.text()).replace('D.DEV_TOOLS = true;', 'D.DEV_TOOLS = false;'); route.fulfill({ response: r, body }); });
    await page.goto(srv.url + (o.query || '')); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
    if (scen) { await page.evaluate(([k, o]) => { A.Perf.reportSlow = () => {}; A.Perf.autoSaver = false; const s = A.UI.devScenarios[k].make(); s.settings.sfx = false; s.settings.music = false; if (o.calm) s.settings.reduceMotion = true; if (o.saver) s.settings.batterySaver = true; if (o.quality) s.settings.quality = o.quality; if (o.no3d) s.settings.island3d = false;
        A.State.state = s; A.State.sanitize(s); A.Perf.apply && A.Perf.apply(); A.State.save(); A.UI.showIsland(true); }, [scen, o]);
      await page.waitForFunction(() => !!document.querySelector('#world') && (!A.VoxIsland || A.VoxIsland.ready() || A.State.state.settings.island3d === false), null, { timeout: 90000 }).catch(() => {}); await sleep(1200); }
    return { page, ctx, ev: (f, a) => page.evaluate(f, a) }; };
  const shot = async (page, n) => { if (!SHOTS) return; await sleep(400); await page.screenshot({ path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85 }); };
  const top = (ev) => ev(() => { const o = [...document.querySelectorAll('#modal-root .overlay')].pop(); return o ? o.textContent.replace(/\s+/g, ' ') : ''; });
  const clean = (ev) => ev(() => { A.UI.closeAll(); document.querySelectorAll('.toast,.dlg').forEach((x) => x.remove()); });
  const click = (ev, sel) => ev((q) => { const e = [...document.querySelectorAll('#modal-root .overlay')].pop(); const t = (e && e.querySelector(q)) || document.querySelector(q); if (t) { t.click(); return true; } return false; }, sel);
  const intoBattle = async (page, ev) => { await page.waitForFunction(() => !!document.querySelector('#modal-root .overlay'), null, { timeout: 15000 }).catch(() => {});
    await ev(() => { const b = [...document.querySelectorAll('#modal-root .overlay button')].find((x) => /fight|begin|enter|battle/i.test(x.textContent) && !/back|leave/i.test(x.textContent)); if (b) b.click(); });
    await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.b, null, { timeout: 30000 }); await page.waitForFunction(() => A.UI.B && !A.UI.B.busy, null, { timeout: 30000 }).catch(() => {}); await sleep(500); };
  // ends the battle on screen the way the game does (the foe at 0, then the screen's own finish)
  const winNow = (ev, t21) => ev((t) => { const U = A.UI.B; if (t && U.b.t21) Object.assign(U.b.t21, t); U.b.foes.forEach((f) => (f.hp = 0)); U.b.enemy.hp = 0; U.b.over = true; U.b.result = 'win'; U.over = true; U.ctx.finish(U); }, t21 || null);

  /* ===== 1. the Endgame hub ===== */
  if (on(1)) {
    { const { page, ctx, ev } = await newPage(null, 't20dKeys'); await clean(ev); await ev(() => A.UI.battleHub()); await sleep(300);
      ok(await ev(() => document.querySelectorAll('.hubcard').length === 2 && !document.querySelector('[data-act="e21Hub"]')), 'before the campaign is complete: the Battle hub is unchanged (no Endgame card)');
      await ev(() => A.UI.endgame()); ok(await ev(() => !document.querySelector('.e21-sheet')), 'and the hub cannot be opened'); await ctx.close(); }
    const { page, ctx, ev } = await newPage(null, 't21bTrials'); await clean(ev); await ev(() => A.UI.battleHub()); await sleep(300); await shot(page, 'e21-battlehub');
    ok(await ev(() => document.querySelectorAll('.hubcard').length === 3 && !!document.querySelector('[data-act="e21Hub"]')), 'campaign complete: a third card, Endgame');
    await click(ev, '[data-act="e21Hub"]'); await sleep(400); await shot(page, 'e21-hub'); const t = await top(ev);
    ok(/Beyond the Door/.test(t) && /Starlight/.test(t) && /21 \/ 120/.test(t) && /1 \/ 4/.test(t), 'the hub: Starlight, trials done (21 / 120), rematches won (1 / 4), best Mastery');
    const cards = await ev(() => [...document.querySelectorAll('.e21-sheet [data-act="e21Go"]')].map((b) => b.dataset.go));
    ok(cards.join() === 'mastery,shop,trials,rematch,survival,defence,hideseek,codex,ach', 'nine entries: Mastery, Starlight shop, trials, rematches, Survival, Island Defence, Hide & Seek, Codex, achievements');
    const opens = {}; for (const g of cards) { await clean(ev); await ev(() => A.UI.endgame()); await sleep(150); await click(ev, '[data-go="' + g + '"]'); await sleep(700); opens[g] = (await top(ev)).slice(0, 60); await ev(() => { if (A.UI.HS && A.UI.HS.leave) try { A.UI.HS = null; } catch (e) {} }); }
    ok(/Resonance Mastery/.test(opens.mastery) && /Resonance Mastery/.test(opens.shop) && /Advanced trials/.test(opens.trials) && /rematches/.test(opens.rematch) && /Survival/.test(opens.survival) && /Defence/.test(opens.defence) && /Hide/.test(opens.hideseek) && /Codex|Milestones|Tasks/i.test(opens.codex) && /achievements/.test(opens.ach), 'each one opens its screen: ' + JSON.stringify(opens).slice(0, 160));
    await clean(ev); await ev(() => A.UI.e21Ach()); await sleep(300); await shot(page, 'e21-achievements');
    ok(/Old Rivals/.test(await top(ev)) && /Pairbound/.test(await top(ev)), 'the endgame achievements and the award titles are listed');
    await clean(ev); await ev(() => A.UI.profile('mastery')); await sleep(300); ok(await ev(() => !!document.querySelector('.ppanel [data-act="e21Hub"]')), 'the profile’s Mastery tab links to the hub');
    await ctx.close();
  }

  /* ===== 2. advanced trials ===== */
  if (on(2)) {
    const { page, ctx, ev } = await newPage(null, 't21bTrials'); await clean(ev);
    await ev(() => A.UI.e21Trials(null, 'starter')); await sleep(300); await shot(page, 'e21-matrix-starter');
    ok(await ev(() => document.querySelectorAll('.e21-row').length === 10 && document.querySelectorAll('.e21-row .e21-c.on').length === 20), 'the matrix: ten dungeons, the 20 Starter trials of this save marked complete');
    await ev(() => A.UI.e21Trials(document.querySelector('.e21-sheet').closest('.overlay'), 'celestial')); await sleep(300);
    ok(await ev(() => document.querySelectorAll('.e21-row .e21-c.on').length === 1), 'Celestial Crown: the one Tactical Trial done (The Focal Lens)');
    await ev(() => document.querySelector('[data-act="e21Dun"][data-id="c_cloudstair"]').click()); await sleep(800);
    const box = await ev(() => { const b = document.querySelector('.e21-box'); return b ? { rows: b.querySelectorAll('li[class]').length + b.querySelectorAll(':scope > ul > li').length, txt: b.textContent } : null; });
    ok(box && /Duo Trial/.test(box.txt) && /Endurance Trial/.test(box.txt) && /Tactical Trial/.test(box.txt) && /16 once/.test(box.txt), 'the dungeon screen lists the three trials with their requirement and Starlight');
    await ev(() => { document.querySelector('.e21-box').scrollIntoView(); }); await shot(page, 'e21-dungeon-trials');
    // Duo: the picker allows two
    await ev(() => document.querySelector('[data-act="e21Start"][data-t="duo"]').click()); await sleep(600);
    await ev(() => { const cs = [...document.querySelectorAll('[data-pp]')]; const sel = () => document.querySelectorAll('[data-pp].sel').length; cs.forEach((c) => { if (c.classList.contains('sel')) c.click(); }); cs.slice(0, 3).forEach((c) => c.click()); });
    await sleep(300); await shot(page, 'e21-duo-picker');
    ok(await ev(() => document.querySelectorAll('[data-pp].sel').length === 2 && /2 of 2 chosen/.test(document.querySelector('.e21-req').textContent)), 'Duo: the picker takes two at most, and says so');
    ok(/Two Aminas|two Aminas|one or two/.test(await top(ev)) && /cannot change during the attempt/.test(await top(ev)), 'the Duo rules are shown before entry');
    await ev(() => document.querySelector('#pp-go').click()); await sleep(800);
    ok(await ev(() => !!document.querySelector('.e21-encline')), 'the encounter card names the trial');
    await intoBattle(page, ev); await shot(page, 'e21-battle-duo');
    ok(await ev(() => { const h = document.querySelector('.e21-hudw .e21-hud'); return !!h && /Duo Trial/.test(h.textContent) && /0 of 10 won/.test(h.textContent) && A.UI.B.b.party.length === 2; }), 'the battle screen shows the trial and its progress; two Aminas fight');
    // leaving ends the attempt
    await ev(() => document.querySelector('[data-act="bRetreat"]').click()); await sleep(400); await ev(() => document.querySelector('#cf-yes').click()); await sleep(1500);
    ok(await ev(() => !A.State.state.run), 'leaving the battle (and the dungeon) ends the attempt');
    // Tactical: the answers panel
    await clean(ev); await ev(() => A.UI.dungeons(null, 'heartwood')); await sleep(600);
    await ev(() => document.querySelector('[data-act="e21Start"][data-t="tactic"]').click()); await sleep(600); const tp = await top(ev);
    ok(/Prismfall/.test(tp) && /cannot be resisted/.test(tp) && /Guard/.test(tp) && /Soak/.test(tp) && /Stun/.test(tp), 'Tactical: the requirement for this guardian and the party’s answers, before entry');
    await shot(page, 'e21-tactic-picker');
    await ev(() => document.querySelector('#pp-go').click()); await sleep(800); await intoBattle(page, ev);
    ok(await ev(() => !!A.UI.B.b.t21 && A.State.state.run.e21.live === 9), 'a Tactical attempt starts at the guardian; the battle in progress is noted in the save');
    // a reload mid-battle voids the attempt
    await page.reload(); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title'); await ev(() => { A.State.load(); A.UI.showIsland(true); }); await sleep(2500); await clean(ev);
    ok(await ev(() => A.State.state.run && A.State.state.run.e21 && A.State.state.run.e21.ok === false && A.State.state.run.e21.why === 'interrupted'), 'reloaded mid-battle: the attempt is void (a lost fight cannot be undone by reloading)');
    await ev(() => A.UI.dungeons(null, 'heartwood')); await sleep(500); const it = await top(ev);
    ok(/interrupted/.test(it) && /Restart the attempt/.test(it), 'the dungeon screen says why, and offers a restart'); await shot(page, 'e21-interrupted');
    await ev(() => document.querySelector('[data-act="e21Restart"]').click()); await sleep(300); await ev(() => document.querySelector('#cf-yes').click()); await sleep(900);
    ok(await ev(() => A.State.state.run && A.State.state.run.e21.ok && A.State.state.run.battle === 9), 'restart: the same trial, from the guardian, eligible again');
    // result cards: a completed Tactical Trial, then a failed one
    await intoBattle(page, ev); const sl0 = await ev(() => A.State.state.m21.sl);
    await winNow(ev, { ok: 2, un: 0, kinds: { guard: 2 } }); await sleep(1500); await shot(page, 'e21-result-complete'); const rc = await top(ev);
    ok(/Tactical Trial complete/.test(rc) && /3 Starlight, once/.test(rc), 'the result card: trial complete, Starlight once (' + rc.match(/Tactical Trial complete[^.]*\./) + ')');
    ok(await ev((x) => A.State.state.m21.sl >= x + 3 && A.Rules.E21.done(A.State.state, 'heartwood', 'tactic'), sl0), 'and it is recorded');
    await clean(ev); await ev(() => { A.UI.endBattleStage && A.UI.endBattleStage(); A.UI.B = null; A.UI.showIsland(true); }); await sleep(800); await clean(ev);
    await ev(() => { A.Rules.E21.start(A.State.state, 'v_glow', 'tactic', A.State.state.aminas.slice(0, 3).map((a) => a.uid)); A.State.save(); A.UI.nextEncounter(); }); await intoBattle(page, ev);
    await winNow(ev, { ok: 1, un: 1, missed: ['Ember Canopy'] }); await sleep(1500); await shot(page, 'e21-result-failed'); const rf = await top(ev);
    ok(/Ember Canopy landed unanswered/.test(rf) && /Try the trial again/.test(rf), 'a failed attempt: the card names the move that landed unanswered, and offers to try again');
    await ctx.close();
  }

  /* ===== 3. Island Boss rematches ===== */
  if (on(3)) {
    const { page, ctx, ev } = await newPage(null, 't21bTrials'); await clean(ev); await ev(() => A.UI.e21Rematch()); await sleep(400); await shot(page, 'e21-rematch');
    const cards = await ev(() => [...document.querySelectorAll('.e21-boss')].map((c) => c.textContent.replace(/\s+/g, ' ')));
    ok(cards.length === 4 && /Heartwood Stag/.test(cards[0]) && /Forest Crown/.test(cards[1]) && /Forge Heart/.test(cards[2]) && /Two Keys/.test(cards[3]), 'four Island Bosses: the Heartwood Stag, the Forest Crown, the Forge Heart, The Two Keys');
    ok(cards.every((c) => /Level \d+ · recommended \d+/.test(c)) && /2 won · 1 lost · best 3 turns/.test(cards[0]) && /two stages, one battle/.test(cards[3]) && /First win: ✦ 60/.test(cards[3]), 'each with level, recommendation, tactics and a personal record (this save: 2 won, 1 lost at the Heartwood Stag)');
    const before = await ev(() => JSON.stringify([A.State.state.story.pendingScene || null, A.State.state.c20, A.State.state.campaign, A.Rules.items(A.State.state).length]));
    await ev(() => document.querySelector('[data-act="e21Rm"][data-key="c_threshold"]').click()); await sleep(600); await ev(() => document.querySelector('#pp-go').click());
    await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.b, null, { timeout: 30000 }); await page.waitForFunction(() => A.UI.B && !A.UI.B.busy, null, { timeout: 30000 }).catch(() => {}); await sleep(800); await shot(page, 'e21-rematch-keys');
    ok(await ev(() => A.UI.B.ctx.kind === 'rematch' && A.UI.B.b.foes.length === 2 && /Rematch · The Two Keys/.test(document.querySelector('.b-label').textContent) && !A.State.state.run), 'The Two Keys rematch: both stages in one battle, labelled a rematch, no dungeon run');
    await winNow(ev); await sleep(1500); await shot(page, 'e21-rematch-result'); const rr = await top(ev);
    ok(/The Two Keys defeated/.test(rr) && /First rematch win/.test(rr) && /60 Starlight, once/.test(rr), 'the result card: the first win’s Starlight (60), the record');
    ok(await ev((b) => JSON.stringify([A.State.state.story.pendingScene || null, A.State.state.c20, A.State.state.campaign, A.Rules.items(A.State.state).length]) === b, before), 'no story scene, no completion change, no campaign record, no item (the Keeper’s Emblem is not given again)');
    await ev(() => document.querySelector('#rm-again').click()); await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.b && !A.UI.B.b.over && A.UI.B.ctx.kind === 'rematch', null, { timeout: 30000 }); await sleep(1500);
    ok(await ev(() => A.UI.B.b.foes.every((f) => f.hp === f.hpMax)), '“Again” starts a fresh encounter (both Keys at full health)');
    const w0 = await ev(() => A.Rules.E21.rmRec(A.State.state, 'c_threshold').w);
    await page.waitForFunction(() => A.UI.B && !A.UI.B.busy, null, { timeout: 30000 }).catch(() => {}); await ev(() => document.querySelector('[data-act="bRetreat"]').click()); await sleep(400); await ev(() => document.querySelector('#cf-yes').click()); await sleep(1200);
    ok(await ev((w) => A.Rules.E21.rmRec(A.State.state, 'c_threshold').w === w && A.Rules.E21.rmRec(A.State.state, 'c_threshold').l === 0, w0), 'leaving a rematch records nothing and pays nothing');
    await ctx.close();
  }

  /* ===== 4. island companion auras ===== */
  if (on(4)) {
    const count = (ev) => ev(() => [...document.querySelectorAll('#objs .creature')].map((c) => ({ uid: +c.dataset.cr, aura: c.querySelector('.c21-aura') ? c.querySelector('.c21-aura').dataset.aura : null, motes: c.querySelectorAll('.c21-m').length })));
    const { page, ctx, ev } = await newPage(null, 't21bAura', { quality: 'high' }); await clean(ev); await sleep(800); await shot(page, 'e21-aura-island');
    const cr = await count(ev), want = await ev(() => A.State.state.aminas.filter((a) => A.Rules.M21.worn(A.State.state, a).aura).map((a) => a.uid));
    const shown = cr.filter((c) => c.aura);
    ok(shown.length >= 1 && shown.every((c) => want.indexOf(c.uid) >= 0) && cr.filter((c) => !c.aura).every((c) => want.indexOf(c.uid) < 0), 'auras show only on Aminas that wear one they own, at the Mastery rank to wear it (' + shown.map((c) => c.aura).join(', ') + ')');
    ok(shown.every((c) => c.motes === 6), 'High quality: six motes each');
    const order = await ev(() => { const g = document.querySelector('#objs .creature .c21-aura'); const mv = g && g.parentNode; return mv && mv.classList.contains('cr-mv') && mv.firstElementChild === g; });
    ok(order, 'drawn behind the creature (first in its group), so its silhouette is unchanged');
    const anim = await ev(() => { const m = document.querySelector('.c21-m'); return m ? getComputedStyle(m).animationName : null; }); ok(anim === 'c21rise', 'one shared CSS keyframe animates the motes (no script per frame)');
    const calls = await ev(() => A.VoxIsland && A.VoxIsland.stats ? A.VoxIsland.stats().calls : null);
    await ev(() => { const s = A.State.state; s.aminas.forEach((a) => delete a.cos); A.UI.showIsland(true); }); await sleep(2500);
    const calls2 = await ev(() => A.VoxIsland && A.VoxIsland.stats ? A.VoxIsland.stats().calls : null), n2 = await ev(() => document.querySelectorAll('#objs .c21-aura').length);
    ok(n2 === 0 && calls === calls2, 'removing the auras: none drawn; the 3D island’s draw calls are the same with and without them (' + calls + ' / ' + calls2 + ')');
    report.aura.drawCalls = [calls, calls2];
    await ev(() => A.UI.modal(A.UI.sheet('x', 'y', ''))); await sleep(400); await ev(() => A.Perf.apply());
    await ctx.close();
    for (const [o, n, label] of [[{ quality: 'balanced' }, 4, 'Balanced: four motes'], [{ saver: true }, 0, 'Battery saver: no motes, only a faint glow at the feet']]) {
      const p2 = await newPage(null, 't21bAura', o); await clean(p2.ev); await sleep(500); const c2 = (await count(p2.ev)).filter((c) => c.aura); ok(c2.length >= 1 && c2.every((c) => c.motes === n), label); report.aura[label] = c2.map((c) => c.motes); await p2.ctx.close(); }
    { const p3 = await newPage(null, 't21bAura', { calm: true }); await clean(p3.ev); await sleep(400); const a3 = await p3.ev(() => { const m = document.querySelector('.c21-m'); return m ? getComputedStyle(m).animationName : 'none-found'; });
      ok(a3 === 'none', 'Reduce Motion: the motes hold still'); await p3.ctx.close(); }
    { const p4 = await newPage(null, 't21bAura', { quality: 'high' }); await clean(p4.ev); await p4.ev(() => A.UI.battleHub()); await sleep(300); await p4.ev(() => A.Perf.apply());
      const ps = await p4.ev(() => { const m = document.querySelector('#world .c21-m'); return m ? getComputedStyle(m).animationPlayState : null; }); ok(ps === 'paused', 'a menu over the island pauses them, with the rest of the island'); await p4.ctx.close(); }
    { const p5 = await newPage(null, 't21bAura', { quality: 'high', no3d: true }); await clean(p5.ev); await sleep(600); const c5 = (await count(p5.ev)).filter((c) => c.aura);
      ok(c5.length >= 1 && (await p5.ev(() => !A.VoxIsland || !A.VoxIsland.ready() || A.State.state.settings.island3d === false)), 'the 2D island shows them too'); await shot(p5.page, 'e21-aura-2d'); await p5.ctx.close(); }
  }

  /* ===== 5. touch: the new menus, and redirected taps ===== */
  if (on(5)) {
    const SIZES = [['iPhone SE (1st)', 568, 320], ['iPhone 8 / SE', 667, 375], ['iPhone 13 mini / X', 812, 375], ['iPhone 14', 844, 390], ['iPhone 15 Pro Max', 932, 430]];
    const SCREENS = [['Endgame hub', () => A.UI.endgame()], ['advanced trials', () => A.UI.e21Trials(null, 'celestial')], ['dungeon trials', () => { A.UI.dungeons(null, 'c_cloudstair'); const b = document.querySelector('.e21-box'); if (b) b.scrollIntoView(); }],
      ['trial party picker', () => { A.UI.dungeons(null, 'c_cloudstair'); document.querySelector('[data-act="e21Start"][data-t="tactic"]').click(); }], ['rematches', () => A.UI.e21Rematch()], ['endgame achievements', () => A.UI.e21Ach()], ['Starlight shop', () => A.UI.mastery('shop')], ['profile', () => A.UI.profile('mastery')]];
    const all = [];
    for (const [name, w, h] of SIZES) {
      const { page, ctx, ev } = await newPage({ width: w, height: h }, 't21bTrials'); report.touch[name] = {};
      for (const [sn, fn] of SCREENS) { await clean(ev); await ev(fn); await page.waitForFunction(() => { const o = [...document.querySelectorAll('#modal-root .overlay')].pop(); return o && +getComputedStyle(o).opacity > 0.95 && (!o.querySelector('.sheet') || +getComputedStyle(o.querySelector('.sheet')).opacity > 0.95); }, null, { timeout: 8000 }).catch(() => {}); await sleep(500);
        const r = await ev(() => { const a = A.UI.tapAreas(); const over = []; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = a[i], q = a[j]; if (p.left < q.right - 0.5 && p.right > q.left + 0.5 && p.top < q.bottom - 0.5 && p.bottom > q.top + 0.5) over.push([p.el.textContent.trim().slice(0, 20), q.el.textContent.trim().slice(0, 20)]); }
          return { n: a.length, over, items: a.map((x) => ({ t: (x.el.textContent || x.el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30), w: Math.round(x.w), h: Math.round(x.h), bw: Math.round(x.full.width), bh: Math.round(x.full.height) })) }; });
        report.touch[name][sn] = { n: r.n, over: r.over }; r.items.forEach((x) => all.push(Object.assign({ size: name, screen: sn }, x))); }
      await ctx.close(); }
    const overs = Object.values(report.touch).reduce((n, s) => n + Object.values(s).reduce((m, x) => m + x.over.length, 0), 0);
    ok(overs === 0, 'no two tap areas overlap on any new or followed-up screen at five iPhone sizes');
    const effMin = all.map((x) => Math.min(x.w, x.h)).sort((a, b) => a - b), med = effMin[Math.floor(effMin.length / 2)], under = all.filter((x) => Math.min(x.w, x.h) < 44);
    report.touch.summary = { controls: all.length, medianMin: med, under: under.map((x) => x.size + ' · ' + x.screen + ' · ' + x.t + ' ' + x.w + '×' + x.h + ' (drawn ' + x.bw + '×' + x.bh + ')') };
    ok(med >= 44, 'effective tap areas: median ' + med + ' px on the shorter side (' + all.length + ' controls)');
    console.log('     under 44 px: ' + under.length + (under.length ? ' — ' + report.touch.summary.under.slice(0, 8).join(' | ') : ''));
    // redirected taps never reach purchases, confirmations or destructive controls
    const { page, ctx, ev } = await newPage(null, 't21aShop'); await clean(ev);
    await ev(() => A.UI.m21Item('title_kindsoul')); await sleep(400); await ev(() => document.querySelector('[data-act="m21Buy"]').click()); await sleep(400);
    const yes = await ev(() => { const b = document.querySelector('#m21-yes').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.bottom + 6, risky: A.UI.tapRisky(document.querySelector('#m21-yes')) }; });
    const sl0 = await ev(() => A.State.state.m21.sl); await page.mouse.click(yes.x, yes.y); await sleep(500);
    ok(yes.risky && await ev((x) => A.State.state.m21.sl === x && !!document.querySelector('#m21-yes'), sl0), 'a tap just below the purchase confirmation is not redirected to it (nothing bought)');
    await clean(ev); await ev(() => A.UI.confirm('Leave?', 'test', 'Leave', () => { window.__left = 1; })); await sleep(300);
    const cy = await ev(() => { const b = document.querySelector('#cf-yes').getBoundingClientRect(); return { x: b.right + 5, y: b.top + b.height / 2 }; }); await page.mouse.click(cy.x, cy.y); await sleep(300);
    ok(await ev(() => !window.__left), 'a tap beside a confirmation button is not redirected to it');
    const risky = await ev(() => ['m21Buy', 'fBuy', 'releaseAsk', 'resetAsk', 'dropRun', 'e21Restart', 'bRetreat', 'evoGo', 'hUpgrade'].every((k) => { const b = document.createElement('button'); b.dataset.act = k; return A.UI.tapRisky(b); }));
    ok(risky, 'buying, crafting, releasing, resetting, leaving, restarting, evolving and upgrading all need a direct hit');
    await clean(ev); await ev(() => A.UI.mastery('shop')); await sleep(400);
    const nb = await ev(() => { const t = document.querySelector('.m21-tabs .dtab[data-tab="aminas"]'); const b = t.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.bottom + 3, below: document.elementFromPoint(b.left + b.width / 2, b.bottom + 3) === t }; }); await page.mouse.click(nb.x, nb.y); await sleep(400);
    ok(!nb.below && await ev(() => A.UI.m21.tab === 'aminas'), 'a tap just under the “Aminas” tab (outside its drawn box) opens that tab');
    await ctx.close();
  }

  /* ===== 6. developer tools off (a release build) ===== */
  if (on(6)) {
    const { page, ctx, ev } = await newPage(null, null, { release: true });
    ok(await ev(() => A.Data.DEV_TOOLS === false && !A.UI.devScenarios && document.body.classList.contains('release')), 'D.DEV_TOOLS = false: no test scenarios; the page is marked a release build');
    await ev(() => { const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'R', look: null }; A.Rules.addAmina(s, 'lumifern', 5); s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.save(); A.UI.showIsland(true); }); await sleep(2500); await clean(ev);
    const g0 = await ev(() => ({ gold: A.State.state.res.gold, c20: JSON.stringify(A.State.state.c20 || null) }));
    await ev(() => { A.UI.settings ? A.UI.settings() : (A.UI.acts.settings && A.UI.acts.settings({ closest: () => null, dataset: {} })); }); await sleep(500);
    const st = await ev(() => ({ bench: [...document.querySelectorAll('[data-act="benchAsk"]')].some((b) => getComputedStyle(b).display !== 'none'), ver: !!document.querySelector('[data-act="verTap"]') }));
    for (let i = 0; i < 8; i++) await ev(() => { const v = document.querySelector('[data-act="verTap"]'); if (v) A.UI.acts.verTap(v); });
    await sleep(400); const panel = await ev(() => /Developer testing panel/.test(document.body.textContent));
    ok(!st.bench && !panel, 'Settings: no Performance test; seven taps on the version line open no developer panel');
    await ev(() => { ['res', 'gold100k', 'lv', 'all', 'dboss', 'dclear', 'timers'].forEach((k) => A.UI.acts.dev({ dataset: { k }, closest: () => null })); A.UI.acts.t20d({ dataset: { k: 't21aAll' }, closest: () => null }); A.UI.acts.t20d({ dataset: { k: 't21aAll' }, closest: () => null }); });
    await sleep(400); ok(await ev((g) => A.State.state.res.gold === g.gold && JSON.stringify(A.State.state.c20 || null) === g.c20 && A.State.state.aminas.length === 1 && A.State.state.aminas[0].lv === 5 && !A.State.state.e21, g0), 'resource grants, level and dungeon shortcuts, test scenarios: all do nothing');
    ok(await ev(() => { A.UI.acts.showcase(); A.UI.acts.benchAsk(); A.UI.acts.lpScene(); return !/Monster showcase|Performance test|Living-pixel/.test(document.body.textContent); }), 'the showcase, the performance test and the living-pixel scene cannot be opened');
    await ctx.close();
    const q = await newPage(null, null, { release: true, query: '?scene=livingpixel&dev18&p15=1&p16=1' }); await sleep(800);
    ok(await q.ev(() => A.UI.screen === 'title' && (!A.Proto15 || !A.Proto15.enabled()) && !(A.Onboard16 && A.Onboard16.enabled && A.Onboard16.enabled())), 'the URL switches (?scene=livingpixel, ?dev18, ?p15, ?p16) do nothing in a release build');
    await q.ctx.close();
    const d = await newPage(null, null, {}); ok(await d.ev(() => A.Data.DEV_TOOLS === true && !!A.UI.devScenarios && !!A.UI.devScenarios.t21bTrials), 'the developer build keeps its panel and scenarios (including 21B’s)'); await d.ctx.close();
  }

  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  if (process.env.AUDIT_OUT) fs.writeFileSync(process.env.AUDIT_OUT, JSON.stringify(report, null, 1));
  console.log('\nbrowser endgame21b: ' + pass + ' passed, ' + fail + ' failed'); process.exitCode = fail ? 1 : 0;
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exitCode = 1; process.exit(1); });
