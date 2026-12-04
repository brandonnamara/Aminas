// Phase 23B (adapted from the 23A script): installed-application update on the real testing origin. The persistent profile had the live 22B build
// installed (offline-ready, with a save) before 23A existed; this reopens it now that 23A is deployed at the same address.
// Headless Chromium emulating a phone through the workspace proxy. Not Safari, not an iPhone.
const { chromium } = require('playwright'); const U = 'https://aminas-testing.vercel.app/'; const fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { (c ? pass++ : fail++); console.log((c ? '  ok  ' : 'FAIL  ') + m); };
(async () => {
  const ctx = await chromium.launchPersistentContext(require('path').join(process.env.OUT_DIR || require('os').tmpdir(), 'phone-profile'), { ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}), viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = ctx.pages()[0] || await ctx.newPage(); page.setDefaultTimeout(240000); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const ev = (f, a) => page.evaluate(f, a); const title = () => page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
    const t0 = Date.now(); await page.goto(U); await title();
  const opened = await ev(() => ({ id: AMINAS_BUILD.id, controlled: !!navigator.serviceWorker.controller }));
  ok(opened.id === '7d0f813d9d9f' && opened.controlled, 'the installed 23B closeout deployment (7d0f813d9d9f) opens from its offline copy (' + opened.id + ', ' + (Date.now() - t0) + ' ms to the title)');
  const t1 = Date.now(); const got = await page.waitForFunction(() => A.Offline.update && A.Offline.update.state === 'ready', null, { timeout: 240000 }).then(() => true).catch(() => false);
  const u = await ev(() => Object.assign({}, A.Offline.update));
  ok(got && u.fetched <= 3, 'it finds the v1.0.0-rc.1 update on the testing address and prepares it beside it in ' + ((Date.now() - t1) / 1000).toFixed(1) + ' s: ' + u.fetched + ' files downloaded, ' + u.reused + ' copied');
  const same = (a, b) => { const x = JSON.parse(a), y = JSON.parse(b); return Object.keys(Object.assign({}, x, y)).filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k]) && !['lastSaved', 'clock'].includes(k)); };
  await ev(() => { A.Perf.reportSlow = () => {}; A.UI.acts.continue(); }); await page.waitForFunction(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready());
  const pre = await ev(() => { A.UI.closeAll(); A.State.save(); return localStorage.getItem(A.Data.SAVE_KEY); });
  await ev(() => A.UI.settings()); const nav = page.waitForNavigation({ timeout: 90000 }).catch(() => null); const t2 = Date.now(); await ev(() => document.querySelector('[data-act="of22Update"]').click()); await nav; await title();
  const post = await ev(() => ({ id: AMINAS_BUILD.id, ch: AMINAS_BUILD.channel, raw: localStorage.getItem(A.Data.SAVE_KEY), foot: (document.querySelector('.title-foot, .ver, footer') || {}).textContent || '' }));
  const d = same(pre, post.raw);
  ok(post.id === 'a3248c65c720' && d.length === 0, 'Restart to update: now on v1.0.0-rc.1 (' + post.id + ') in ' + ((Date.now() - t2) / 1000).toFixed(1) + ' s, the save exactly as it was' + (d.length ? ' (changed: ' + d.join(', ') + ')' : '') + '; footer "' + post.foot.trim().slice(-30) + '"');
  await new Promise((r) => setTimeout(r, 1500)); const cs = await ev(async () => (await caches.keys()).sort());
  ok(cs.includes('aminas-app-a3248c65c720') && cs.includes('aminas-app-7d0f813d9d9f'), 'caches: the candidate and the kept closeout: ' + cs.join(', '));
  await ctx.setOffline(true); await page.reload(); await title(); await ev(() => { A.Perf.reportSlow = () => {}; A.UI.acts.continue(); });
  const off = await page.waitForFunction(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 120000 }).then(() => true).catch(() => false);
  ok(off && await ev(() => AMINAS_BUILD.id) === 'a3248c65c720', 'offline after the update: the candidate opens and draws the 3D island');
  await ctx.setOffline(false);
  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 2).join(' | ') : ''));
  console.log('\ninstalled-app update on the testing address: ' + pass + ' passed, ' + fail + ' failed'); await ctx.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('ERROR', e.message); process.exit(1); });
