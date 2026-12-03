// Phase 24 final (Chromium emulating a phone; NOT an iPhone): reproduces the save change seen in the live release-candidate
// update. A save whose level-cap record (st.o19.cap) is absent gains { cap: <current cap> } about 1.2 s after the island
// becomes calm: the game checks whether to announce a raised cap, finds none, and records the cap it has now shown. No
// notice appears and nothing else in the save changes. The live check had taken its "before" copy within that 1.2 s.
// Run: node tests/browser-o19cap24.test.js
const { chromium } = require('playwright'); const serve = require('./server');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('FAIL  ' + m); } };
const waitFn = (page, fn, arg, timeout) => page.waitForFunction(fn, arg, { timeout: timeout || 60000 }).then((h) => (h.dispose(), true));
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [], srv = await serve();
  const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); page.setDefaultTimeout(180000);
  page.on('pageerror', (e) => errors.push(e.message));
  const ev = (fn, arg) => page.evaluate(fn, arg);
  await page.goto(srv.url); await waitFn(page, () => window.A && A.UI && A.UI.showIsland);
  const diff = (a, b) => { const x = JSON.parse(a), y = JSON.parse(b); return Object.keys(Object.assign({}, x, y)).filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k]) && !['lastSaved', 'clock'].includes(k)); };
  // the second save's Island Bosses were beaten before the record existed (a Phase 19B-era save): it is told once
  for (const [label, bosses, cap, notice] of [['a new-game save (no Island Boss)', [], 40, false], ['a save past the Forest Crown and Forge Heart, record absent', ['verdant', 'obsidian'], 60, true]]) {
    const pre = await ev((bosses) => { A.Perf.reportSlow = () => {}; const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar.made = true; s.settings.sfx = s.settings.music = false;
      A.Rules.addAmina(s, 'lumifern', 30); s.campaign = s.campaign || {}; s.campaign.bosses = s.campaign.bosses || {}; bosses.forEach((b) => (s.campaign.bosses[b] = true));
      s.o19 = { seen: {} }; if (s.story) s.story.pendingScene = null; if (s.story) { s.story.scenes = s.story.scenes || {}; s.story.scenes.o_arrival = 1; }
      A.State.state = s; A.State.save(); A.State.load(); delete A.State.state.o19.cap; A.State.save(); window.__toasts = []; if (!A.UI.toast.__rec) { const t0 = A.UI.toast; A.UI.toast = function (m) { window.__toasts.push(String(m)); return t0.apply(this, arguments); }; A.UI.toast.__rec = true; } // recorded once, not re-wrapped per save
      A.UI.showIsland(); return localStorage.getItem(A.Data.SAVE_KEY); }, bosses);
    await waitFn(page, () => A.UI.screen === 'island');
    const early = await ev(() => A.State.state.o19.cap);
    // a one-off remark (rank, island) may open first; the player taps Skip, as on a phone, and the check follows once calm
    let got = false, skipped = 0; for (let i = 0; i < 60 && !got; i++) { await page.waitForTimeout(500); const r = await ev(() => { const b = document.querySelector('.dlg .dlg-skip'); if (b) b.click(); return [A.State.state.o19.cap != null, !!b]; }); got = r[0]; if (r[1]) skipped++; }
    const post = await ev(() => { A.State.save(); return { raw: localStorage.getItem(A.Data.SAVE_KEY), cap: A.State.state.o19.cap, level: A.Rules.levelCap(A.State.state), toasts: window.__toasts.filter((t) => /cap/i.test(t)) }; });
    const d = diff(pre, post.raw).filter((k) => !(k === 'story' && skipped)); // a skipped remark is recorded as heard (story.used)
    ok(early === undefined && got && post.cap === cap && post.level === cap, label + ': the record is absent on arrival and becomes ' + post.cap + ' (the current cap, ' + post.level + ') once the island is calm');
    if (notice) { await page.waitForTimeout(3000); ok(await ev(() => window.__toasts.filter((t) => /cap/i.test(t)).length) === 1, label + ': not repeated'); }
    ok((notice ? post.toasts.length === 1 && /raised to 60/.test(post.toasts[0]) : post.toasts.length === 0) && d.join() === 'o19', label + ': ' + (notice ? 'the notice "' + post.toasts[0] + '" once' : 'no "level cap raised" notice') + '; o19 is the only part of the save that changed (' + d.join(', ') + (skipped ? '; plus the skipped remark recorded as heard' : '') + ')');
  }
  ok(errors.length === 0, 'no script errors (' + errors.slice(0, 2).join(' | ') + ')');
  await browser.close(); srv.close();
  console.log('\nbrowser o19 cap 24: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('ERROR', e.message); process.exit(1); });
