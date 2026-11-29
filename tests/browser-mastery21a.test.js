// Phase 21A, real-browser checks (Chromium + Playwright, software WebGL, touch; NOT an iPhone):
//  1. The one-time Mastery announcement, and the Mastery screen it opens.
//  2. The Starlight shop: categories, previews, prices, ownership and equipped marks, the purchase confirmation, too
//     little Starlight; titles in the profile; the collection's rank marks.
//  3. Cosmetics in battle: the worn aura and colour appearance on the 3D stage, a switch to an Amina without them,
//     Reduce Motion (the aura holds still), Battery saver (fewer motes), the 2D fallback, and resource clean-up after
//     repeated changes in the preview and repeated battles.
//  4. The result card: the Mastery line and the Starlight banner after a real won battle.
//  5. Island decorations: placed on all four islands, drawn in 3D and 2D, draw calls unchanged.
//  6. Touch areas at five iPhone landscape sizes: before (the drawn box) and after (the effective area), no two areas
//     overlapping, and real taps just outside a control reaching it.
// Run: node tests/browser-mastery21a.test.js [shotsDir]   Env: ONLY=123456  AUDIT_OUT=file.json
const { chromium } = require('playwright'); const serve = require('./server'); const path = require('path'); const fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('FAIL  ' + m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const SHOTS = process.argv[2]; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ONLY = process.env.ONLY || '', on = (n) => !ONLY || ONLY.indexOf(String(n)) >= 0, report = { touch: {}, cleanup: {}, decor: {} };
(async () => {
  const srv = await serve(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] }); const errors = [];
  const newPage = async (vp, scen, o) => { o = o || {}; const ctx = await browser.newContext({ viewport: vp || { width: 844, height: 390 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); page.setDefaultTimeout(120000);
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(srv.url); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
    await page.evaluate(([k, o]) => { A.Perf.reportSlow = () => {}; A.Perf.autoSaver = false; const s = A.UI.devScenarios[k].make(); s.settings.sfx = false; s.settings.music = false; if (o.calm) s.settings.reduceMotion = true; if (o.saver) s.settings.batterySaver = true; if (o.flat) s.settings.creatures3d = false;
      A.State.state = s; A.State.sanitize(s); A.Perf.apply && A.Perf.apply(); A.State.save(); A.UI.showIsland(true); }, [scen, o]);
    await page.waitForFunction(() => !!document.querySelector('#world') && A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 90000 }).catch(() => {}); await sleep(1200);
    return { page, ctx, ev: (f, a) => page.evaluate(f, a) }; };
  const shot = async (page, n) => { if (!SHOTS) return; await sleep(400); await page.screenshot({ path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85 }); };
  const top = (ev) => ev(() => { const o = [...document.querySelectorAll('#modal-root .overlay')].pop(); return o ? o.textContent.replace(/\s+/g, ' ') : ''; });
  const clean = (ev) => ev(() => { A.UI.closeAll(); document.querySelectorAll('.toast,.dlg').forEach((x) => x.remove()); });

  /* ===== 1. the announcement ===== */
  if (on(1)) {
    const { page, ctx, ev } = await newPage(null, 't21aOpen');
    await page.waitForFunction(() => !!document.querySelector('.m21-intro'), null, { timeout: 20000 }).catch(() => {});
    const t = await top(ev); await shot(page, 'm21-announce');
    ok(/Mastery is open/.test(t) && /Looks only/.test(t) && /never change health, attack, defence or speed/.test(t) && /never turns into gold, gems, food or essence/.test(t), 'the announcement explains Mastery: ranks per Amina, Starlight, looks only, no conversion');
    ok(/not counted/.test(t) && /Levels stay at 60/.test(t), 'and that nothing earlier counts, and levels stay at 60');
    ok(await ev(() => !!(A.State.state.m21 && A.State.state.m21.seen)), 'it is recorded the moment it shows');
    await ev(() => document.querySelector('[data-act="m21Open"]').click()); await sleep(500);
    ok(/Resonance Mastery/.test(await top(ev)) && await ev(() => !document.querySelector('.m21-intro')), '“Open Mastery” opens the Mastery screen in its place');
    await page.reload(); await page.waitForFunction(() => window.A && A.UI && (A.UI.screen === 'title' || A.UI.screen === 'island')); await sleep(600);
    await ev(() => { if (A.UI.screen !== 'island') { A.State.load && A.State.load(); A.UI.showIsland(true); } }); await sleep(3500);
    ok(await ev(() => !document.querySelector('.m21-intro')), 'after a reload it does not show again');
    await ctx.close();
  }

  /* ===== 2. the shop, the profile, the collection ===== */
  if (on(2)) {
    const { page, ctx, ev } = await newPage(null, 't21aShop');
    await clean(ev); await ev(() => A.UI.mastery('aminas')); await sleep(500); await shot(page, 'm21-aminas');
    const am = await ev(() => [...document.querySelectorAll('.m21-amina')].map((r) => r.textContent.replace(/\s+/g, ' ')));
    ok(am.length === 4 && /✦11/.test(am[0]) && /Lv 60/.test(am[0]) && /to rank 12/.test(am[0]), 'the Aminas tab: level-60 Aminas by rank, level and rank shown apart (“Lv 60” and “✦11”), progress to the next rank');
    await ev(() => document.querySelector('[data-act="m21Tab"][data-tab="shop"]').click()); await sleep(400); await shot(page, 'm21-shop');
    const cats = await ev(() => [...document.querySelectorAll('[data-act="m21Cat"]')].map((b) => b.textContent.replace(/\s+/g, ' ')));
    ok(cats.length === 4 && /Auras 0\/6/.test(cats[0]) && /Colour appearances 0\/6/.test(cats[1]) && /Island decorations 0\/6/.test(cats[2]) && /Titles 0\/4/.test(cats[3]), 'four categories with owned counts: ' + cats.join(' · '));
    const tiles = await ev(() => [...document.querySelectorAll('.m21-item')].map((b) => ({ id: b.dataset.id, t: b.textContent.replace(/\s+/g, ' '), price: !!b.querySelector('.m21-price'), sw: !!b.querySelector('.m21-sw') })));
    // Phase 21C adds a sixth aura, the Ascendant Light, earned (all four Ascended bosses) and never priced
    const sold = tiles.filter((x) => x.id !== 'aura_ascendant'), award = tiles.find((x) => x.id === 'aura_ascendant');
    ok(tiles.length === 6 && sold.length === 5 && sold.every((x) => x.price && x.sw) && award && award.sw && !award.price && /Ascended ×4/.test(award.t), 'each item shows a preview swatch and its Starlight price (the earned Ascendant Light shows its requirement instead)');
    // one item: preview and buying
    await ev(() => document.querySelector('[data-act="m21Item"][data-id="aura_prismatic"]').click()); await page.waitForFunction(() => { const v = document.querySelector('.m21-v'); return v && v.classList.contains('live'); }, null, { timeout: 30000 }).catch(() => {}); await sleep(1500);
    await shot(page, 'm21-item-preview');
    const pv = await ev(() => { const o = [...document.querySelectorAll('#modal-root .overlay')].pop(), r = (o._views || []).find((x) => !x.dead); return { live: !!(r && r.v), cos: r && r.v && r.v.cosmetics ? r.v.cosmetics() : null, txt: o.textContent.replace(/\s+/g, ' ') }; });
    ok(pv.live && pv.cos && pv.cos.aura && /260/.test(pv.txt) && /you have/.test(pv.txt), 'the item sheet previews the aura in 3D on the player’s Amina, with its price and the balance');
    await ev(() => document.querySelector('[data-act="m21Buy"]').click()); await sleep(400); await shot(page, 'm21-confirm');
    const cf = await top(ev);
    ok(/Buy Prismatic Choir\?/.test(cf) && /260/.test(cf) && /640 will be left/.test(cf.replace(/✦/g, '')), 'the confirmation names the item, the price and the balance after (640)');
    await ev(() => document.querySelector('#m21-yes').click()); await sleep(600);
    const after = await ev(() => ({ sl: A.State.state.m21.sl, own: !!A.State.state.m21.own.aura_prismatic, txt: [...document.querySelectorAll('#modal-root .overlay')].pop().textContent }));
    ok(after.sl === 640 && after.own && /Owned/.test(after.txt), 'bought: 640 Starlight left, the sheet now says Owned');
    await ev(() => document.querySelector('[data-act="m21Wear"]').click()); await sleep(400);
    const who = await ev(() => [...document.querySelectorAll('.m21-who .m21-amina')].map((r) => ({ t: r.textContent.replace(/\s+/g, ' '), off: !!r.querySelector('.off') })));
    ok(who.length === 4 && who.filter((w) => w.off).length === 1 && /Needs Mastery rank 3/.test(who.find((w) => w.off).t), 'choosing a wearer: an Amina below rank 3 is shown, with why it cannot wear it');
    await ev(() => [...document.querySelectorAll('.m21-who [data-act="m21Put"]')].find((b) => !b.classList.contains('off')).click()); await sleep(500);
    await ev(() => { A.UI.closeAll(); A.UI.mastery('shop'); }); await sleep(400);
    ok(/Owned · worn by 1/.test(await ev(() => document.querySelector('[data-act="m21Item"][data-id="aura_prismatic"]').textContent)), 'the shop tile shows it is owned and worn by one Amina');
    // not enough Starlight
    await ev(() => { A.State.state.m21.sl = 10; A.State.state.m21.spent = A.State.state.m21.earned - 10; A.UI.closeAll(); A.UI.m21Item('aura_void'); }); await sleep(600); await shot(page, 'm21-short');
    const sh = await ev(() => ({ txt: [...document.querySelectorAll('#modal-root .overlay')].pop().textContent, off: document.querySelector('[data-act="m21Buy"]').classList.contains('off') }));
    ok(sh.off && /You need 210 more Starlight/.test(sh.txt) && /Win battles with level-60 Aminas/.test(sh.txt), 'too little Starlight: the button is off and the sheet says how much more, and how to earn it');
    await ev(() => document.querySelector('[data-act="m21Buy"]').click()); await sleep(300);
    ok(await ev(() => A.State.state.m21.sl === 10 && !A.State.state.m21.own.aura_void), 'tapping it anyway buys nothing');
    // titles in the profile
    await ev(() => { const s = A.State.state; s.m21.own.title_wayfinder = 1; s.m21.earned += 90; s.m21.spent += 90; A.UI.closeAll(); A.UI.profile('mastery'); }); await sleep(500);
    await ev(() => document.querySelector('[data-act="m21Title"][data-id="title_wayfinder"]').click()); await sleep(400); await shot(page, 'm21-profile');
    const pf = await ev(() => ({ title: (document.querySelector('.m21-title') || {}).textContent || '', panel: document.querySelector('.ppanel').textContent.replace(/\s+/g, ' ') }));
    ok(/Wayfinder of the Four Isles/.test(pf.title) && /Best Mastery rank\s*11/.test(pf.panel) && /Aminas with Mastery\s*3/.test(pf.panel) && /Player Rank, Amina levels and Mastery are separate/.test(pf.panel), 'the profile: the equipped title with its emblem, Mastery statistics, and Mastery kept apart from Player Rank and levels');
    ok(await ev(() => [...document.querySelectorAll('.dtab')].map((b) => b.dataset.tab).join() === 'stats,ach,cust,mastery'), 'the profile keeps its three tabs and adds Mastery');
    // the collection
    await ev(() => { A.UI.closeAll(); A.UI.collection(); }); await sleep(500); await shot(page, 'm21-collection');
    const col = await ev(() => ({ marks: document.querySelectorAll('.card .m21-mark.corner').length, btn: !!document.querySelector('.sh-foot [data-act="m21Open"]') }));
    ok(col.marks === 3 && col.btn, 'the collection marks the three ranked kinds with a small corner star and has a Mastery button');
    // the Amina page
    await ev(() => { A.UI.closeAll(); A.UI.detail(A.State.state.aminas[2].sp, { uid: A.State.state.aminas[2].uid }); }); await sleep(900); await shot(page, 'm21-detail');
    ok(/Mastery/.test(await ev(() => (document.querySelector('.m21-head') || {}).textContent || '')), 'the Amina page shows a Mastery line under its level, with a Style button');
    await ctx.close();
  }

  /* ===== 3. cosmetics in battle ===== */
  const battleWith = async (ev, page, cos) => { await ev((cos) => { const s = A.State.state, a = s.aminas[2]; s.m21.own.aura_celestial = 1; s.m21.own.hue_gilded = 1; s.m21.earned += 380; s.m21.spent += 380;
      A.Rules.M21.wear(s, a.uid, 'aura', cos ? 'aura_celestial' : null); A.Rules.M21.wear(s, a.uid, 'hue', cos ? 'hue_gilded' : null);
      A.UI.closeAll(); const r = A.Rules.startRun(s, 'c_lens', [a.uid, s.aminas[0].uid, s.aminas[1].uid], {}); A.UI.startBattle(); }, cos);
    await page.waitForFunction(() => A.UI.B && A.UI.B.stage && A.UI.B.stage.is3d && !A.UI.B.busy, null, { timeout: 40000 }).catch(() => {}); await sleep(800); };
  const leave = async (ev) => { await ev(() => { if (A.UI.B) A.UI.leaveBattle(); }); await sleep(900); await ev(() => { A.UI.closeAll(); }); };
  if (on(3)) {
    const { page, ctx, ev } = await newPage(null, 't21aShop');
    await battleWith(ev, page, true); await shot(page, 'm21-battle-aura');
    const c1 = await ev(() => A.UI.B.stage.cosmetics()); const t1 = await ev(() => A.UI.B.stage.cosmetics().ticks); await sleep(1200); const t2 = await ev(() => A.UI.B.stage.cosmetics().ticks);
    ok(c1.aura && c1.hue && c1.cloned > 0 && c1.motes === 14, 'in battle the lead wears its aura (14 motes) and its colour appearance (' + c1.cloned + ' colour buffers of its own)');
    ok(t2 > t1, 'the aura moves (it is animated on the battle’s own frame loop)');
    const calls = await ev(() => { const s = A.C3D.stats(); return s && s.calls; });
    // switch to an Amina with no cosmetics
    // switch (the player's own switch button) to an Amina that wears nothing
    await ev(() => { const B = A.UI.B; B.b.party.forEach((f) => { f.hpMax = f.hp = 99999; }); const i = B.b.party.findIndex((f, k) => k !== B.b.pi && f.hp > 0); const el = document.querySelector('[data-act="bSwitch"][data-i="' + i + '"]'); if (el) el.click(); });
    await page.waitForFunction(() => A.UI.B && A.UI.B.b && A.UI.B.b.party[A.UI.B.b.pi].uid !== A.State.state.aminas[2].uid && !A.UI.B.busy, null, { timeout: 30000 }).catch(() => {}); await sleep(800);
    const c2 = await ev(() => ({ cos: A.UI.B && A.UI.B.stage.cosmetics(), cur: A.UI.B && A.UI.B.b.party[A.UI.B.b.pi].uid, lead: A.State.state.aminas[2].uid }));
    ok(c2.cur !== c2.lead && !c2.cos.aura && !c2.cos.hue && c2.cos.cloned === 0, 'switching to an Amina without cosmetics removes the aura and the colour buffers');
    ok(calls == null || calls < 80, 'draw calls stay within the battle budget (' + calls + ')');
    await leave(ev);
    // clean-up: repeated battles with and without cosmetics, and repeated changes in the preview
    const g0 = await ev(() => A.C3D.stats());
    for (let k = 0; k < 4; k++) { await battleWith(ev, page, k % 2 === 0); await leave(ev); }
    const g1 = await ev(() => A.C3D.stats());
    for (let k = 0; k < 4; k++) { await battleWith(ev, page, k % 2 === 0); await leave(ev); }
    const g2 = await ev(() => A.C3D.stats());
    report.cleanup.battles = { before: g0, afterFour: g1, afterEight: g2 };
    ok(g2.geometries <= g1.geometries && g2.textures <= g1.textures, 'four more battles with cosmetics on and off add no geometry or texture (' + [g0.geometries, g1.geometries, g2.geometries].join(' → ') + ' geometries)');
    await ev(() => { A.UI.closeAll(); A.UI.m21Style(A.State.state.aminas[2].uid); }); await page.waitForFunction(() => { const v = document.querySelector('.m21-v'); return v && v.classList.contains('live'); }, null, { timeout: 30000 }).catch(() => {}); await sleep(1200);
    await shot(page, 'm21-style-preview');
    const cyc = async (n) => { for (let k = 0; k < n; k++) { await ev((k) => { const ids = ['aura_celestial', '', 'aura_prismatic', '']; const s = A.State.state, a = s.aminas[2]; A.Rules.M21.wear(s, a.uid, 'aura', ids[k % 4] || null); A.Rules.M21.wear(s, a.uid, 'hue', k % 2 ? null : 'hue_gilded'); A.UI.m21Style(a.uid, [...document.querySelectorAll('#modal-root .overlay')].pop()); }, k); await sleep(250); } };
    // cosmetic preview cost (software WebGL, relative only): frame intervals in the live preview without and with an aura and colour
    const frames = () => ev(async () => { const d = []; let p = 0; const t0 = performance.now(); while (performance.now() - t0 < 2000) { const n = await new Promise((r) => requestAnimationFrame(r)); if (p) d.push(n - p); p = n; } d.sort((a, b) => a - b); return { p50: +d[d.length >> 1].toFixed(1), p95: +d[Math.floor(d.length * 0.95)].toFixed(1) }; });
    await ev(() => { const s = A.State.state, a = s.aminas[2]; A.Rules.M21.wear(s, a.uid, 'aura', null); A.Rules.M21.wear(s, a.uid, 'hue', null); A.UI.m21Style(a.uid, [...document.querySelectorAll('#modal-root .overlay')].pop()); }); await sleep(600); const fNone = await frames();
    await ev(() => { const s = A.State.state, a = s.aminas[2]; A.Rules.M21.wear(s, a.uid, 'aura', 'aura_celestial'); A.Rules.M21.wear(s, a.uid, 'hue', 'hue_gilded'); A.UI.m21Style(a.uid, [...document.querySelectorAll('#modal-root .overlay')].pop()); }); await sleep(600); const fCos = await frames();
    report.cleanup.previewFrames = { none: fNone, withCosmetics: fCos }; console.log('  preview frames ' + JSON.stringify(report.cleanup.previewFrames));
    await cyc(8); const v1 = await ev(() => A.C3D.stats()); await cyc(16); const v2 = await ev(() => A.C3D.stats());
    report.cleanup.preview = { after8: v1, after24: v2 };
    ok(v2.geometries <= v1.geometries + 1 && v2.textures <= v1.textures, 'sixteen more cosmetic changes in the preview leave geometries and textures where they were (' + v1.geometries + ' → ' + v2.geometries + ')');
    await ctx.close();
    // Reduce Motion: the aura is placed once and holds still; Battery saver: fewer motes
    for (const [mode, o] of [['calm', { calm: true }], ['saver', { saver: true }]]) {
      const p2 = await newPage(null, 't21aShop', o); await battleWith(p2.ev, p2.page, true);
      const a = await p2.ev(() => A.UI.B.stage.cosmetics()); await sleep(1500); const b = await p2.ev(() => A.UI.B.stage.cosmetics());
      if (mode === 'calm') { ok(a.aura && a.ticks === 0 && b.ticks === 0, 'Reduce Motion: the aura is shown and holds still (no animation ticks)'); await shot(p2.page, 'm21-battle-calm'); }
      else ok(a.aura && a.motes === 8, 'Battery saver: the aura uses 8 motes instead of 14');
      await p2.ctx.close();
    }
    // the 2D fallback: no 3D stage; the preview is a static picture with the aura ring and filter
    const p3 = await newPage(null, 't21aShop', { flat: true });
    await p3.ev(() => { const s = A.State.state, a = s.aminas[2]; s.m21.own.aura_solar = 1; s.m21.earned += 150; s.m21.spent += 150; A.Rules.M21.wear(s, a.uid, 'aura', 'aura_solar'); A.UI.closeAll(); A.UI.m21Style(a.uid); }); await sleep(800); await shot(p3.page, 'm21-style-2d');
    const f = await p3.ev(() => { const v = document.querySelector('.m21-v'); return { live: v.classList.contains('live'), cls: v.className, ring: getComputedStyle(v, '::after').content }; });
    ok(!f.live && /a-solar/.test(f.cls) && f.ring !== 'none', '3D off: the style sheet shows the portrait with a static ring in the aura’s colours');
    await p3.ev(() => { A.UI.closeAll(); const s = A.State.state, a = s.aminas[2]; A.Rules.startRun(s, 'c_lens', [a.uid, s.aminas[0].uid, s.aminas[1].uid], {}); A.UI.startBattle(); }); await sleep(2500);
    ok(await p3.ev(() => A.UI.screen === 'battle' && !(A.UI.B.stage && A.UI.B.stage.is3d)), '3D off: battles still run on the 2D stage with a worn aura');
    await p3.ctx.close();
  }

  /* ===== 4. the result card ===== */
  if (on(4)) {
    const { page, ctx, ev } = await newPage(null, 't21aShop');
    await ev(() => { const s = A.State.state, a = s.aminas[0]; a.m21.x = A.Rules.M21.need(a.m21.r) - 50; A.UI.closeAll(); A.Rules.startRun(s, 'c_lens', [a.uid, s.aminas[1].uid, s.aminas[2].uid], {}); A.UI.startBattle(); });
    await page.waitForFunction(() => A.UI.B && A.UI.B.b && !A.UI.B.busy, null, { timeout: 40000 }).catch(() => {}); await sleep(600);
    await ev(() => { const b = A.UI.B.b; b.foes.forEach((f) => { f.hp = 1; f.shield = 0; }); b.party.forEach((f) => { f.hpMax = f.hp = 99999; }); });
    for (let i = 0; i < 8 && !(await ev(() => !!document.querySelector('.vcard'))); i++) { await ev(() => { const x = document.querySelector('[data-act="bAbility"]'); if (x) x.click(); }); await sleep(1500); }
    await page.waitForFunction(() => !!document.querySelector('.vcard'), null, { timeout: 30000 }).catch(() => {}); await sleep(800); await shot(page, 'm21-victory');
    const v = await ev(() => ({ rows: document.querySelectorAll('.m21-row').length, sl: (document.querySelector('.v-sl') || {}).textContent || '', txt: (document.querySelector('.vcard') || {}).textContent || '' }));
    ok(v.rows >= 3 && /Mastery/.test(v.txt), 'the result card: a Mastery line for each level-60 Amina');
    ok(/Starlight\s*\+20/.test(v.sl) && /reached Mastery rank 5/.test(v.sl), 'and a Starlight banner when a rank is reached (+20, rank 5)');
    ok(!/no more XP/.test(v.txt), 'it no longer says “no more XP” for an Amina whose XP now goes to Mastery');
    await ctx.close();
  }

  /* ===== 5. decorations on all four islands ===== */
  if (on(5)) {
    const { page, ctx, ev } = await newPage(null, 't21aAll');
    const res = {};
    for (const iid of ['starter', 'verdant', 'obsidian', 'celestial']) {
      await ev((i) => A.UI.travelTo(i), iid); await page.waitForFunction((i) => A.State.state.currentIsland === i && A.VoxIsland.ready(), iid, { timeout: 60000 }).catch(() => {}); await sleep(1500);
      const c0 = await ev(() => A.VoxIsland.stats());
      const placed = await ev((i) => { const s = A.State.state, W = A.World, out = []; ['sl_starlamp', 'sl_crystals', 'sl_moonbench', 'sl_banner', 'sl_lensarch', 'sl_orrery'].forEach((t) => { const sp = W.findSpot(s, i, t); const r = sp ? W.buildNew(s, i, t, sp[0], sp[1], 0) : { ok: false }; out.push(r.ok); }); W.tick(s); A.State.save(); A.UI.renderWorld && A.UI.renderWorld(true); A.VoxIsland.redraw && A.VoxIsland.redraw(); return out; }, iid);
      await sleep(2500);
      const c1 = await ev(() => A.VoxIsland.stats());
      // three more of each: copies share their design's instanced batch, so they add no draw calls
      await ev((i) => { const s = A.State.state, W = A.World; ['sl_starlamp', 'sl_crystals', 'sl_moonbench', 'sl_banner', 'sl_lensarch', 'sl_orrery'].forEach((t) => { for (let k = 0; k < 3; k++) { const sp = W.findSpot(s, i, t); if (sp) W.buildNew(s, i, t, sp[0], sp[1], 0); } }); W.tick(s); A.UI.renderWorld && A.UI.renderWorld(true); A.VoxIsland.redraw && A.VoxIsland.redraw(); }, iid); await sleep(2500);
      const c2 = await ev(() => A.VoxIsland.stats());
      const near = await ev(() => { const b = Object.values(A.State.state.buildings).find((x) => x.type === 'sl_orrery' && x.island === A.State.state.currentIsland); if (b && A.UI.focusFoot) A.UI.focusFoot(b.x, b.y, 2, 2, 1.1); return !!b; }); await sleep(1500);
      await shot(page, 'm21-decor-' + iid);
      res[iid] = { placed: placed.filter(Boolean).length, calls: [c0.calls, c1.calls, c2.calls], tris: [c0.triangles, c1.triangles, c2.triangles], count: await ev((i) => Object.values(A.State.state.buildings).filter((b) => b.island === i && /^sl_/.test(b.type) && b.state !== 'stored').length, iid) };
    }
    report.decor = res;
    ok(Object.values(res).every((r) => r.placed === 6), 'all six decorations placed on each of the four islands');
    ok(Object.values(res).every((r) => r.calls[1] <= r.calls[0] + 12 && r.calls[2] === r.calls[1] && r.count === 24), 'each design costs at most two draw calls (its solid and glow batch, like every decoration), and its other copies none: ' + Object.keys(res).map((k) => k + ' ' + res[k].calls.join('→')).join(', ') + ' (6 designs, then 24 decorations)');
    const flat = await ev(() => ['sl_starlamp', 'sl_crystals', 'sl_moonbench', 'sl_banner', 'sl_lensarch', 'sl_orrery'].every((t) => (A.IsoArt.building({ type: t, level: 1, state: 'built', rot: 0 }, A.State.state) || '').length > 200));
    ok(flat, 'each decoration has its 2D drawing for the 2D island');
    await ev(() => { A.State.state.settings.creatures3d = false; A.State.state.settings.island3d = false; A.UI.renderWorld && A.UI.renderWorld(true); }); await sleep(800); await shot(page, 'm21-decor-2d');
    await ctx.close();
  }

  /* ===== 6. touch areas ===== */
  if (on(6)) {
    const VPS = [['iPhone SE (1st)', 568, 320], ['iPhone 8 / SE', 667, 375], ['iPhone 13 mini / X', 812, 375], ['iPhone 14', 844, 390], ['iPhone 15 Pro Max', 932, 430]];
    const SCREENS = {
      'island HUD': async () => {},
      'dungeon selection': async (ev) => { await ev(() => A.UI.dungeons && A.UI.dungeons('celestial')); },
      'party picker': async (ev) => { await ev(() => A.UI.acts.enterDungeon({ dataset: { id: 'c_bellloft' }, closest: () => null })); },
      'equipment': async (ev) => { await ev(() => A.UI.forge('equip')); },
      'collection': async (ev) => { await ev(() => A.UI.collection()); },
      'profile': async (ev) => { await ev(() => A.UI.profile('mastery')); },
      'Mastery: Aminas': async (ev) => { await ev(() => A.UI.mastery('aminas')); },
      'Starlight shop': async (ev) => { await ev(() => A.UI.mastery('shop')); },
      'shop item': async (ev) => { await ev(() => A.UI.m21Item('aura_lunar')); },
      'style sheet': async (ev) => { await ev(() => A.UI.m21Style(A.State.state.aminas[2].uid)); },
      'build menu': async (ev) => { await ev(() => A.UI.acts.build({ dataset: {} })); await sleep(500); await ev(() => { const t = [...document.querySelectorAll('[data-act="catTab"]')].find((x) => /Decor/i.test(x.textContent)); if (t) t.click(); }); },
    };
    const MEAS = () => { const as = A.UI.tapAreas(); const kind = (e) => (e.matches('.x') ? 'close' : e.matches('.btn.small') ? 'small button' : e.matches('.btn') ? 'button' : e.matches('.fchip') ? 'chip' : e.matches('.dtab, [role="tab"]') ? 'tab' : e.matches('.m21-item') ? 'shop tile' : 'other');
      const over = []; for (let i = 0; i < as.length; i++) for (let j = i + 1; j < as.length; j++) { const a = as[i], b = as[j]; if (a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5) over.push((a.el.textContent || a.el.dataset.act || '').trim().slice(0, 20) + ' / ' + (b.el.textContent || b.el.dataset.act || '').trim().slice(0, 20)); }
      const rows = as.map((a) => ({ k: kind(a.el), bw: (a.full || a.box).width, bh: (a.full || a.box).height, w: a.w, h: a.h, n: (a.el.getAttribute('aria-label') || a.el.textContent || a.el.dataset.act || '').trim().replace(/\s+/g, ' ').slice(0, 24) }));
      return { rows, over }; };
    const all = { before: {}, after: {}, overlaps: 0, under: [] };
    for (const [vn, w, h] of VPS) {
      const { page, ctx, ev } = await newPage({ width: w, height: h }, 't21aShop'); report.touch[vn] = {};
      for (const sn of Object.keys(SCREENS)) {
        await clean(ev); await SCREENS[sn](ev); await sleep(700);
        const m = await ev(MEAS); report.touch[vn][sn] = { over: m.over, n: m.rows.length };
        all.overlaps += m.over.length;
        m.rows.forEach((r) => { const k = r.k; (all.before[k] = all.before[k] || []).push(Math.min(r.bw, r.bh)); (all.after[k] = all.after[k] || []).push(Math.min(r.w, r.h)); if (Math.min(r.w, r.h) < 40 && k !== 'other') all.under.push(vn + ' · ' + sn + ' · ' + r.n + ' ' + Math.round(r.w) + '×' + Math.round(r.h)); if (Math.min(r.w, r.h) < 44 && (k === 'chip' || k === 'tab')) (all.u44 = all.u44 || []).push(sn + ' · ' + k + ' · ' + r.n + ' ' + Math.round(r.w) + '×' + Math.round(r.h)); });
        if (SHOTS && (vn === 'iPhone SE (1st)') && ['Starlight shop', 'profile'].indexOf(sn) >= 0) await shot(page, 'touch-' + sn.replace(/\W+/g, '-').toLowerCase());
      }
      await ctx.close();
    }
    const pctl = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? Math.round(s[Math.floor((s.length - 1) * p)]) : null; };
    report.touch.summary = Object.keys(all.before).map((k) => ({ kind: k, n: all.before[k].length, beforeMin: pctl(all.before[k], 0), beforeMedian: pctl(all.before[k], 0.5), afterMin: pctl(all.after[k], 0), afterMedian: pctl(all.after[k], 0.5), afterP10: pctl(all.after[k], 0.1) }));
    report.touch.under = all.under.slice(0, 40); report.touch.underCount = all.under.length; report.touch.u44 = (all.u44 || []).slice(0, 80); console.log('  chips and tabs under 44: ' + JSON.stringify((all.u44 || []).reduce((m, x) => { const k = x.split(' · ').slice(0, 2).join(' · '); m[k] = (m[k] || 0) + 1; return m; }, {})));
    console.log('  touch ' + JSON.stringify(report.touch.summary));
    ok(all.overlaps === 0, 'no two tap areas overlap, on any screen at any of the five sizes');
    const btn = report.touch.summary.filter((x) => ['small button', 'button', 'chip', 'tab', 'close'].indexOf(x.kind) >= 0);
    ok(btn.every((x) => x.afterMedian >= 44), 'buttons, chips, tabs and close buttons: the median effective area reaches 44 px (' + btn.map((x) => x.kind + ' ' + x.beforeMedian + '→' + x.afterMedian).join(', ') + ')');
    console.log('  under 40 px after (limited by a neighbour, reported): ' + all.under.length + (all.under.length ? ' e.g. ' + all.under.slice(0, 5).join('; ') : ''));
    // real taps just outside a control's drawn edge
    const { page, ctx, ev } = await newPage({ width: 568, height: 320 }, 't21aShop');
    await clean(ev); await ev(() => A.UI.profile('stats')); await sleep(600);
    const tab = await ev(() => { const b = document.querySelector('.dtab[data-tab="ach"]'), r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.bottom + 4, h: r.height }; });
    const hitBefore = await ev((p) => { const e = document.elementFromPoint(p.x, p.y); return e ? (e.closest('[data-act]') || {}).className || e.tagName : null; }, tab);
    await page.touchscreen.tap(tab.x, tab.y); await sleep(600);
    ok(await ev(() => !!document.querySelector('.dtab.on[data-tab="ach"]')), 'a tap 4 px below the drawn edge of a tab (' + Math.round(tab.h) + ' px tall; the browser alone hits ' + hitBefore + ') opens that tab');
    await clean(ev); await ev(() => A.UI.mastery('shop')); await sleep(500);
    const ch = await ev(() => { const b = document.querySelector('[data-act="m21Cat"][data-cat="title"]'), r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top - 3 }; });
    await page.touchscreen.tap(ch.x, ch.y); await sleep(500);
    ok(await ev(() => !!document.querySelector('[data-act="m21Cat"][data-cat="title"].on')), 'a tap 3 px above a category chip selects it');
    await clean(ev); await sleep(400);
    const far = await ev(() => { const w = document.querySelector('#world'), r = w.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await ev(() => { window.__slop0 = A.UI.lastSlop && A.UI.lastSlop.at; }); await page.touchscreen.tap(far.x, far.y); await sleep(600);
    ok(await ev(() => !A.UI.lastSlop || A.UI.lastSlop.at === window.__slop0), 'a tap in the middle of the island is never redirected to a HUD button');
    await ctx.close();
  }

  console.log('  errors ' + JSON.stringify(errors.slice(0, 5)));
  ok(!errors.length, 'no page errors');
  if (process.env.AUDIT_OUT) fs.writeFileSync(process.env.AUDIT_OUT, JSON.stringify(report, null, 1));
  console.log('\nbrowser-mastery21a: ' + pass + ' passed, ' + fail + ' failed'); await browser.close(); srv.close && srv.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
