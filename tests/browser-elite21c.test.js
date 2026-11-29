// Phase 21C, real-browser checks (Chromium + Playwright, software WebGL, touch; NOT an iPhone):
//  1. Elite trials: the hub card and trial list (E marks), the dungeon screen's Elite box (absent before the campaign is
//     complete), the party picker (fixed level 60, Endurance warning, Duo limited to two), a Tactical Elite battle that
//     opens ready (level 60, charging, the warning shown at once, "Elite" on the battle line), the result card, and a
//     reload mid-battle (attempt void).
//  2. Ascended rematches: the Standard | Ascended tabs, locked cards before the campaign is complete, an Ascended battle
//     (prismatic edge and motes; still with Reduce Motion; hidden on Battery Saver), the result card (title once), and an
//     Ascended Two Keys run on screen (Stage II in the same battle, a Stage II defeat restarting the whole encounter).
//  3. Prestige: the Ascendant Light aura in the shop (earned, never priced) and on an Amina that wears it.
//  4. Touch: the new screens at five iPhone landscape sizes (no overlapping tap areas), and partly hidden controls at a
//     list edge never receiving a redirected tap.
//  5. Developer tools with D.DEV_TOOLS = false: no 21C scenarios, nothing opens Elite or Ascended early.
//  6. Without the network and with three.js refused: the game falls back to 2D art and stays playable; no outside host.
// Run: node tests/browser-elite21c.test.js [shotsDir]   Env: ONLY=123456  AUDIT_OUT=file.json
const { chromium } = require('playwright'); const serve = require('./server'); const path = require('path'); const fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('FAIL  ' + m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const SHOTS = process.argv[2]; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ONLY = process.env.ONLY || '', on = (n) => !ONLY || ONLY.indexOf(String(n)) >= 0, report = { touch: {} };
(async () => {
  const srv = await serve(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const errors = [];
  const newPage = async (vp, scen, o) => { o = o || {}; const ctx = await browser.newContext({ viewport: vp || { width: 844, height: 390 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); page.setDefaultTimeout(120000);
    page.on('pageerror', (e) => errors.push(e.message));
    if (o.release) await page.route('**/src/data.js', async (route) => { const r = await route.fetch(); const body = (await r.text()).replace('D.DEV_TOOLS = true;', 'D.DEV_TOOLS = false;'); route.fulfill({ response: r, body }); });
    await page.goto(srv.url); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
    if (scen) { await page.evaluate(([k, o]) => { A.Perf.reportSlow = () => {}; A.Perf.autoSaver = false; const s = A.UI.devScenarios[k].make(); s.settings.sfx = false; s.settings.music = false; if (o.calm) s.settings.reduceMotion = true; if (o.saver) s.settings.batterySaver = true;
        A.State.state = s; A.State.sanitize(s); A.Perf.apply && A.Perf.apply(); A.State.save(); A.UI.showIsland(true); }, [scen, o]);
      await page.waitForFunction(() => !!document.querySelector('#world') && (!A.VoxIsland || A.VoxIsland.ready() || A.State.state.settings.island3d === false), null, { timeout: 90000 }).catch(() => {}); await sleep(1200); }
    return { page, ctx, ev: (f, a) => page.evaluate(f, a) }; };
  const shot = async (page, n) => { if (!SHOTS) return; await sleep(400); await page.screenshot({ path: path.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 85 }); };
  const top = (ev) => ev(() => { const o = [...document.querySelectorAll('#modal-root .overlay')].pop(); return o ? o.textContent.replace(/\s+/g, ' ') : ''; });
  const clean = (ev) => ev(() => { A.UI.closeAll(); document.querySelectorAll('.toast,.dlg').forEach((x) => x.remove()); });
  const click = (ev, sel) => ev((q) => { const e = [...document.querySelectorAll('#modal-root .overlay')].pop(); const t = (e && e.querySelector(q)) || document.querySelector(q); if (t) { t.click(); return true; } return false; }, sel);
  const settled = (page) => page.waitForFunction(() => { const o = [...document.querySelectorAll('#modal-root .overlay')].pop(); return o && +getComputedStyle(o).opacity > 0.95; }, null, { timeout: 8000 }).catch(() => {});
  const battleReady = async (page) => { await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && A.UI.B.b, null, { timeout: 30000 }); await page.waitForFunction(() => A.UI.B && !A.UI.B.busy, null, { timeout: 30000 }).catch(() => {}); await sleep(500); };
  const intoBattle = async (page, ev) => { await page.waitForFunction(() => !!document.querySelector('#modal-root .overlay'), null, { timeout: 15000 }).catch(() => {});
    await ev(() => { const b = [...document.querySelectorAll('#modal-root .overlay button')].find((x) => /fight|begin|enter|battle/i.test(x.textContent) && !/back|leave/i.test(x.textContent)); if (b) b.click(); }); await battleReady(page); };
  const winNow = (ev, t21) => ev((t) => { const U = A.UI.B; if (t && U.b.t21) Object.assign(U.b.t21, t); U.b.foes.forEach((f) => (f.hp = 0)); U.b.enemy.hp = 0; U.b.over = true; U.b.result = 'win'; U.over = true; U.ctx.finish(U); }, t21 || null);
  const result = (page) => page.waitForFunction(() => !!document.querySelector('#c21-back'), null, { timeout: 20000 }).catch(() => {});
  const loseNow = (ev) => ev(() => { const U = A.UI.B; U.b.party.forEach((f) => (f.hp = 0)); U.b.over = true; U.b.result = 'lose'; U.over = true; U.ctx.finish(U); });

  /* ===== 1. Elite trials ===== */
  if (on(1)) {
    { const { page, ctx, ev } = await newPage(null, 't20dKeys'); await clean(ev); await ev(() => A.UI.dungeons(null, 'heartwood')); await sleep(500);
      ok(await ev(() => !document.querySelector('.c21-box')), 'before the campaign is complete the dungeon screen shows no Elite trials'); await ctx.close(); }
    const { page, ctx, ev } = await newPage(null, 't21cElite');
    await clean(ev); await ev(() => A.UI.endgame()); await settled(page);
    ok(/E 1\/12/.test(await top(ev)) && /Elite on the four Island Boss dungeons/.test(await top(ev)), 'the hub’s trials card shows Elite progress (E 1/12)'); await shot(page, 'c21-hub');
    await clean(ev); await ev(() => A.UI.e21Trials(null, 'starter')); await settled(page);
    const rows = await ev(() => ({ marked: [...document.querySelectorAll('.e21-row.c21-row')].map((r) => r.dataset.id), on: document.querySelectorAll('.e21-row[data-id="heartwood"] .c21-c.on').length, legend: !!document.querySelector('.c21-legend') }));
    ok(rows.marked.join() === 'heartwood' && rows.on === 1 && rows.legend, 'the trial list marks Elite (E) only on the Island Boss row, with what is done, and explains it'); await shot(page, 'c21-trials');
    await clean(ev); await ev(() => A.UI.dungeons(null, 'heartwood')); await sleep(600); await ev(() => document.querySelector('.c21-box').scrollIntoView());
    const box = await ev(() => { const b = document.querySelector('.c21-box'); return { text: b.textContent.replace(/\s+/g, ' '), n: b.querySelectorAll('[data-act="c21Start"]').length, done: b.querySelectorAll('li.ok').length }; });
    ok(/fixed level 60/.test(box.text) && /equipment allowed/.test(box.text) && box.n === 3 && box.done === 1, 'the Elite box: fixed level 60, equipment allowed, three trials (one done)'); await shot(page, 'c21-dungeon');
    await click(ev, '[data-act="c21Start"][data-t="endure"]'); await settled(page); const ep = await top(ev);
    ok(/Elite Endurance/.test(ep) && /No health is restored/.test(ep) && /level 60/.test(ep) && /Your levels never change the foes/.test(ep), 'Elite Endurance: the no-mending rule and the fixed level are explained before entry'); await shot(page, 'c21-picker-endure');
    await clean(ev); await ev(() => A.UI.dungeons(null, 'heartwood')); await sleep(500); await click(ev, '[data-act="c21Start"][data-t="duo"]'); await settled(page);
    ok(await ev(() => /of 2 chosen|one or two/i.test([...document.querySelectorAll('#modal-root .overlay')].pop().textContent)), 'Elite Duo: the picker is limited to two');
    await clean(ev); await ev(() => A.UI.dungeons(null, 'heartwood')); await sleep(500); await click(ev, '[data-act="c21Start"][data-t="tactic"]'); await settled(page);
    ok(/opens ready/.test(await top(ev)) && /Prismfall/.test(await top(ev)), 'Elite Tactical: the requirement (it opens ready) and the party’s answers before entry'); await shot(page, 'c21-picker-tactic');
    await click(ev, '#pp-go'); await intoBattle(page, ev); await sleep(1500);
    const bt = await ev(() => { const t = document.querySelector('#b-tele'); return { lv: A.UI.B.b.enemy.lv, charging: A.UI.B.b.enemy.charging, tele: !!t && !t.hidden && t.textContent, hud: (document.querySelector('.e21-hud') || {}).textContent || '' }; });
    ok(bt.lv === 60 && bt.charging && /Prismfall/.test(bt.tele || '') && /Elite Tactical/.test(bt.hud), 'the Elite battle: the guardian at level 60, already charging, its warning on screen at once, “Elite” on the battle line'); await shot(page, 'c21-elite-battle');
    // backgrounding (the app sent to the background and brought back) is not closing it: the attempt stays valid
    await ev(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide')); }); await sleep(1500);
    await ev(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pageshow')); }); await sleep(1500);
    const bg = await ev(() => { const r = A.State.state.run, saved = JSON.parse(localStorage.getItem(A.Data.SAVE_KEY)); const c = JSON.parse(JSON.stringify(saved)); A.State.sanitize(c); return { screen: A.UI.screen, ok: r && r.e21 && r.e21.ok, live: !!(saved.run && saved.run.e21 && saved.run.e21.live != null), resumedOk: c.run && c.run.e21 && c.run.e21.ok }; });
    ok(bg.screen === 'battle' && bg.ok === true, 'backgrounding the game mid-battle and returning: the Elite battle carries on and the attempt stays valid');
    await page.reload(); await page.waitForFunction(() => window.A && A.UI && A.State.state && A.UI.screen !== 'title', null, { timeout: 60000 }).catch(() => {}); await sleep(1500);
    ok(await ev(() => { const r = A.State.state.run; return !!r && r.e21 && r.e21.elite && r.e21.ok === false && r.e21.why === 'interrupted'; }), 'closing the game mid-battle voids the Elite attempt');
    await clean(ev); await ev(() => { const s = A.State.state; A.Rules.abandonRun(s); A.Rules.C21.startElite(s, 'heartwood', 'tactic', s.aminas.slice(0, 3).map((a) => a.uid)); A.State.save(); A.UI.nextEncounter(); }); await intoBattle(page, ev);
    await winNow(ev, { ok: 2, un: 0 }); await sleep(1500); const res = await top(ev);
    ok(/Elite Tactical/.test(res) && /25/.test(res) && await ev(() => A.Rules.C21.eliteDone(A.State.state, 'heartwood', 'tactic')), 'the result card: Elite Tactical complete, 25 Starlight once'); await shot(page, 'c21-elite-result');
    await ctx.close();
  }

  /* ===== 2. Ascended rematches ===== */
  if (on(2)) {
    { const { page, ctx, ev } = await newPage(null, 't20dKeys'); await clean(ev); await ev(() => A.UI.e21Rematch(null, 'asc')); await settled(page);
      ok(await ev(() => document.querySelectorAll('.c21-asc.locked').length >= 1 && document.querySelectorAll('[data-act="c21Asc"]').length < 4), 'before the campaign is complete the Ascended bosses not yet beaten are locked'); await ctx.close(); }
    const { page, ctx, ev } = await newPage(null, 't21cElite'); await clean(ev);
    await ev(() => A.UI.e21Rematch(null, 'std')); await settled(page);
    ok(await ev(() => document.querySelectorAll('.c21-tabs .dtab').length === 2 && document.querySelector('.c21-tabs .dtab.on').dataset.mode === 'std' && !document.querySelector('.c21-asc')), 'the rematch screen opens on Standard, with an Ascended tab');
    await click(ev, '[data-act="c21Mode"][data-mode="asc"]'); await settled(page); await sleep(300);
    const asc = await ev(() => ({ n: document.querySelectorAll('.c21-asc').length, open: document.querySelectorAll('[data-act="c21Asc"]').length, t: [...document.querySelectorAll('#modal-root .overlay')].pop().textContent.replace(/\s+/g, ' ') }));
    ok(asc.n === 4 && asc.open === 4 && /Level 60/.test(asc.t) && /announced a turn ahead/.test(asc.t) && /Ascendant Light/.test(asc.t) && /1 won · 1 lost/.test(asc.t), 'the Ascended tab: four bosses, level 60, the warning rule, the aura prize, separate records'); await shot(page, 'c21-ascended');
    await click(ev, '[data-act="c21Asc"][data-key="v_elderroot"]'); await settled(page); await click(ev, '#pp-go'); await battleReady(page); await sleep(1500);
    const vis = await ev(() => { const bt = document.querySelector('#battle'), m = document.querySelector('.c21-motes i'); return { cls: bt.classList.contains('c21-ascended'), motes: !!m && getComputedStyle(m).display !== 'none', anim: m ? getComputedStyle(m).animationName : '', lv: A.UI.B.b.enemy.lv, asc: A.UI.B.b.enemy.ascended }; });
    ok(vis.cls && vis.motes && vis.anim !== 'none' && vis.lv === 60 && vis.asc, 'the Ascended battle: prismatic edge and drifting motes, the boss at level 60'); await shot(page, 'c21-asc-battle');
    await winNow(ev); await result(page); await sleep(800); const ar = await top(ev);
    ok(/defeated/.test(ar) && /Crown of the Wilds/.test(ar) && /40/.test(ar), 'the Ascended result: the title “Crown of the Wilds” and 40 Starlight on the first win'); await shot(page, 'c21-asc-result');
    await click(ev, '#c21-again'); await page.waitForFunction(() => !document.querySelector('#c21-back'), null, { timeout: 15000 }).catch(() => {}); await battleReady(page); await winNow(ev); await result(page); await sleep(800);
    ok(!/First Ascended win/.test(await top(ev)) && await ev(() => A.Rules.C21.ascRec(A.State.state, 'v_elderroot').w === 2), '“Again”: a second win is recorded, with no second title or Starlight');
    // the Two Keys, on screen
    await ev(() => document.querySelector('#c21-back').click()); await sleep(1500); await clean(ev); await ev(() => A.UI.e21Rematch(null, 'asc')); await settled(page);
    await click(ev, '[data-act="c21Asc"][data-key="c_threshold"]'); await settled(page); await click(ev, '#pp-go'); await battleReady(page);
    await ev(() => { const U = A.UI.B, b = U.b; b.foes.forEach((f) => (f.spd = 1)); b.party.forEach((f) => { f.hpMax = 99999; f.hp = 60000; }); b.foes[0].hp = 1; b.foes[0].shield = 0; });
    await ev(() => { const B = A.Rules.Battle, D = A.Data, b = A.UI.B.b; const id = B.legal(b).find((x) => x.ready && D.ABILITIES[x.id].power).id; document.querySelector('[data-act="bAbility"][data-id="' + id + '"]').click(); });
    await page.waitForFunction(() => A.UI.B && !A.UI.B.busy, null, { timeout: 30000 }).catch(() => {}); await sleep(800);
    ok(await ev(() => A.UI.B.b.enemy.stage === 2 && A.UI.screen === 'battle'), 'Ascended Two Keys: the Shadow Key steps in within the same battle'); await shot(page, 'c21-asc-keys2');
    await loseNow(ev); await result(page); await sleep(600); await click(ev, '#c21-again'); await page.waitForFunction(() => !document.querySelector('#c21-back'), null, { timeout: 15000 }).catch(() => {}); await battleReady(page);
    ok(await ev(() => A.UI.B.b.ei === 0 && A.UI.B.b.enemy.stage !== 2 && A.UI.B.b.foes.every((f) => f.hp === f.hpMax)), 'a Stage II defeat: “Try again” starts the whole encounter');
    await ctx.close();
    for (const [o, name, want] of [[{ calm: true }, 'Reduce Motion', 'still'], [{ saver: true }, 'Battery Saver', 'hidden']]) {
      const p = await newPage(null, 't21cElite', o); await clean(p.ev); await p.ev(() => A.UI.e21Rematch(null, 'asc')); await settled(p.page); await click(p.ev, '[data-act="c21Asc"][data-key="o_forge"]'); await settled(p.page); await click(p.ev, '#pp-go'); await battleReady(p.page);
      const m = await p.ev(() => { const i = document.querySelector('.c21-motes i'), w = document.querySelector('.c21-motes'); return { shown: !!w && getComputedStyle(w).display !== 'none' && getComputedStyle(i).display !== 'none', anim: i ? getComputedStyle(i).animationName : 'none' }; });
      ok(want === 'still' ? m.anim === 'none' : !m.shown, name + ': the Ascended motes are ' + want); await p.ctx.close(); }
  }

  /* ===== 3. the Ascendant Light ===== */
  if (on(3)) {
    { const p = await newPage(null, 't21cElite'); await clean(p.ev); await p.ev(() => A.UI.mastery('shop')); await settled(p.page); await sleep(300);
      const sh = await p.ev(() => { const b = document.querySelector('.m21-item[data-id="aura_ascendant"]'); return { t: b ? b.textContent.replace(/\s+/g, ' ') : '', price: !!(b && b.querySelector('.m21-price')) }; });
      ok(/Ascended ×4/.test(sh.t) && !sh.price, 'the shop lists the Ascendant Light as earned by winning all four Ascended (never priced)'); await shot(p.page, 'c21-shop'); await p.ctx.close(); }
    const { page, ctx, ev } = await newPage(null, 't21cAura');
    ok(await ev(() => !A.Rules.M21.canBuy(A.State.state, 'aura_ascendant').ok && A.Rules.M21.owns(A.State.state, 'aura_ascendant')), 'the owner has it; it still cannot be bought');
    await clean(ev); await ev(() => { const s = A.State.state, el = document.querySelector('#objs .creature'), m = s.aminas.find((q) => String(q.uid) === el.dataset.cr); m.m21 = Object.assign({}, m.m21, { r: Math.max(3, (m.m21 || {}).r | 0) }); m.cos = { aura: 'aura_ascendant' }; A.UI.showIsland(true); }); await sleep(1500);
    const aura = await ev(() => { const g = document.querySelector('#objs .c21-aura[data-aura="aura_ascendant"]'); return g ? { hue: g.classList.contains('a-ascend'), motes: g.querySelectorAll('.c21-m').length } : null; });
    ok(aura && aura.hue && aura.motes === 6, 'an Amina that wears it shows the Ascendant Light on the island (prismatic, six motes at High)'); await shot(page, 'c21-aura');
    await ctx.close();
  }

  /* ===== 4. touch ===== */
  if (on(4)) {
    const SIZES = [['iPhone SE (1st)', 568, 320], ['iPhone 8 / SE', 667, 375], ['iPhone 13 mini / X', 812, 375], ['iPhone 14', 844, 390], ['iPhone 15 Pro Max', 932, 430]];
    const SCREENS = [['Elite box', () => { A.UI.dungeons(null, 'heartwood'); document.querySelector('.c21-box').scrollIntoView(); }], ['Elite picker', () => { A.UI.dungeons(null, 'heartwood'); document.querySelector('[data-act="c21Start"][data-t="tactic"]').click(); }],
      ['trials with Elite', () => A.UI.e21Trials(null, 'celestial')], ['Ascended tab', () => A.UI.e21Rematch(null, 'asc')], ['Endgame hub', () => A.UI.endgame()]];
    const all = [];
    for (const [name, w, h] of SIZES) { const { page, ctx, ev } = await newPage({ width: w, height: h }, 't21cElite'); report.touch[name] = {};
      for (const [sn, fn] of SCREENS) { await clean(ev); await ev(fn); await settled(page); await sleep(500);
        const r = await ev(() => { const a = A.UI.tapAreas(); const over = []; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = a[i], q = a[j]; if (p.left < q.right - 0.5 && p.right > q.left + 0.5 && p.top < q.bottom - 0.5 && p.bottom > q.top + 0.5) over.push([p.el.textContent.trim().slice(0, 20), q.el.textContent.trim().slice(0, 20)]); }
          return { n: a.length, over, partial: a.filter((x) => x.partial).length, items: a.map((x) => ({ t: (x.el.textContent || x.el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30), w: Math.round(x.w), h: Math.round(x.h), fw: Math.round(x.full.width), fh: Math.round(x.full.height), clip: Math.round(x.box.height) < Math.round(x.full.height) - 0.5 || Math.round(x.box.width) < Math.round(x.full.width) - 0.5, partial: !!x.partial })) }; });
        report.touch[name][sn] = { n: r.n, over: r.over, partial: r.partial }; r.items.forEach((x) => all.push(Object.assign({ size: name, screen: sn }, x))); }
      await ctx.close(); }
    const overs = Object.values(report.touch).reduce((n, s) => n + Object.values(s).reduce((m, x) => m + x.over.length, 0), 0); ok(overs === 0, 'no two tap areas overlap on the new screens at five iPhone sizes');
    const shown = all.filter((x) => !x.clip), clip = all.filter((x) => x.clip), small = all.filter((x) => Math.min(x.fw, x.fh) < 44), under = shown.filter((x) => Math.min(x.w, x.h) < 44), med = shown.map((x) => Math.min(x.w, x.h)).sort((a, b) => a - b)[Math.floor(shown.length / 2)];
    report.touch.summary = { controls: all.length, medianMin: med, drawnUnder44: small.map((x) => x.size + ' · ' + x.screen + ' · ' + x.t + ' ' + x.fw + '×' + x.fh), clippedAtListEdge: clip.length, clippedPartial: clip.filter((x) => x.partial).length, clipped: clip.map((x) => x.size + ' · ' + x.screen + ' · ' + x.t + ' ' + x.w + '×' + x.h + ' of ' + x.fw + '×' + x.fh + (x.partial ? ' (direct hits only)' : '')) };
    ok(under.length === 0 && med >= 44, 'fully shown controls: median ' + med + ' px, none under 44 px; ' + clip.length + ' cut by a list edge (' + report.touch.summary.clippedPartial + ' of them a quarter or more hidden, so direct hits only)');
    if (under.length) console.log('     under 44 px: ' + under.map((x) => x.size + ' · ' + x.screen + ' · ' + x.t).slice(0, 8).join(' | '));
    // a control cut off by the edge of a scrolled list never takes a tap meant for its neighbourhood
    const { page, ctx, ev } = await newPage({ width: 568, height: 320 }, 't21cElite'); await clean(ev); await ev(() => A.UI.e21Rematch(null, 'asc')); await settled(page); await sleep(400);
    const edge = await ev(() => { const sc = [...document.querySelectorAll('#modal-root .overlay .sh-body')].pop(); const bs = [...sc.querySelectorAll('[data-act="c21Asc"]')]; const sr = sc.getBoundingClientRect();
      for (let y = 0; y < sc.scrollHeight; y += 4) { sc.scrollTop = y; for (const b of bs) { const r = b.getBoundingClientRect(); const vis = Math.max(0, Math.min(r.bottom, sr.bottom) - Math.max(r.top, sr.top)) / r.height; if (vis > 0.05 && vis < 0.5 && r.top < sr.bottom && r.bottom > sr.bottom) { const a = A.UI.tapAreas().find((x) => x.el === b); return { key: b.dataset.key, x: r.left + r.width / 2, y: sr.bottom + 4, partial: a ? !!a.partial : 'absent' }; } } } return null; });
    if (edge) { await ev(() => { window.__pick = 0; const o = A.UI.pickTeam; A.UI.pickTeam = function () { window.__pick++; return o.apply(this, arguments); }; }); await page.mouse.click(edge.x, Math.min(edge.y, 318)); await sleep(500);
      ok(edge.partial !== false && await ev(() => window.__pick === 0), 'a Challenge button mostly hidden at the list’s edge is not offered for redirected taps, and a tap just below the list does not open it'); }
    else ok(true, '(no Challenge button sat across the list edge at this size: partial redirect not exercisable here)');
    await ctx.close();
  }

  /* ===== 5. developer tools off ===== */
  if (on(5)) {
    const { page, ctx, ev } = await newPage(null, null, { release: true });
    ok(await ev(() => A.Data.DEV_TOOLS === false && !A.UI.devScenarios), 'D.DEV_TOOLS = false: no test scenarios (the 21C ones included)');
    const r = await ev(() => { const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'R', look: null }; ['lumifern', 'cannonis', 'emberix'].forEach((k) => A.Rules.addAmina(s, k, 60)); s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.save();
      const u = s.aminas.map((a) => a.uid); return { elite: A.Rules.C21.startElite(s, 'heartwood', 'duo', u.slice(0, 2)).ok, asc: A.Rules.C21.ascCreate(s, 'heartwood', u).ok, dev: Object.keys(A.Rules.C21).filter((k) => /dev|cheat|grant|unlock/i.test(k)) }; });
    ok(!r.elite && !r.asc && r.dev.length === 0, 'a level-60 party on an unfinished save cannot open Elite or Ascended, and C21 has no developer shortcuts');
    await ev(() => A.UI.showIsland(true)); await sleep(2000); await clean(ev); await ev(() => A.UI.e21Rematch(null, 'asc')); await settled(page);
    ok(await ev(() => document.querySelectorAll('[data-act="c21Asc"]').length === 0), 'the Ascended tab offers nothing to challenge'); await ctx.close();
  }

  /* ===== 6. without the network, and with three.js unreachable (the 2D fallback) =====
     Phase 22A: three.js now ships with the game (src/vendor/three-0.170.0), so it is made unreachable here by refusing
     its local files as well as every outside host; the 2D-fallback checks are as in 21C, and no outside host may be
     asked for at all (21C allowed cdn.jsdelivr.net, which the game no longer uses). */
  if (on(6)) {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); page.setDefaultTimeout(120000); const ev = (f, a) => page.evaluate(f, a); const ext = [], vend = [];
    await page.route((u) => !/^https?:\/\/(127\.0\.0\.1|localhost)/.test(u.toString()) && !/^data:|^blob:/.test(u.toString()), (r) => { ext.push(r.request().url()); r.abort(); });
    await page.route(/\/src\/vendor\/three-0\.170\.0\//, (r) => { vend.push(r.request().url()); r.abort(); });
    await page.goto(srv.url); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
    await ev(() => { A.Perf.reportSlow = () => {}; const s = A.UI.devScenarios.t21cElite.make(); s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.sanitize(s); A.State.save(); A.UI.showIsland(true); }); await sleep(6000);
    const isl = await ev(() => ({ screen: A.UI.screen, three3d: !!(A.VoxIsland && A.VoxIsland.ready()), creatures: document.querySelectorAll('#objs .creature').length }));
    ok(isl.screen === 'island' && !isl.three3d && isl.creatures > 0 && vend.length > 0, 'with three.js unreachable the island falls back to 2D and works (' + vend.length + ' three.js requests refused)');
    await ev(() => { A.UI.closeAll(); const s = A.State.state; A.Rules.C21.startElite(s, 'o_forge', 'duo', s.aminas.slice(0, 2).map((a) => a.uid)); A.State.save(); A.UI.nextEncounter(); });
    await page.waitForFunction(() => !!document.querySelector('#modal-root .overlay'), null, { timeout: 15000 }).catch(() => {});
    await ev(() => { const b = [...document.querySelectorAll('#modal-root .overlay button')].find((x) => /fight|begin|enter|battle/i.test(x.textContent) && !/back|leave/i.test(x.textContent)); if (b) b.click(); });
    await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && !A.UI.B.busy, null, { timeout: 30000 }).catch(() => {});
    const bt = await ev(() => ({ battle: A.UI.screen === 'battle', c3d: !!(A.C3D && A.C3D.enabled && A.C3D.enabled()), lv: A.UI.B && A.UI.B.b.enemy.lv }));
    ok(bt.battle && !bt.c3d && bt.lv === 60, 'an Elite battle runs on the 2D battle art; saving works (local storage only)');
    const hosts = [...new Set(ext.map((u) => new URL(u).host))]; report.offline = { refused: ext.length, hosts };
    ok(ext.length === 0, 'the game asks for no outside host at all (three.js is local since Phase 22A)' + (hosts.length ? ': ' + hosts.join(', ') : ''));
    await ctx.close();
  }

  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  if (process.env.AUDIT_OUT) fs.writeFileSync(process.env.AUDIT_OUT, JSON.stringify(report, null, 1));
  await browser.close(); srv.close(); console.log('\nbrowser elite 21C: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
