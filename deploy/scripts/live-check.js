// Live check of https://aminas-testing.vercel.app as a phone (touch, landscape), in headless Chromium through the workspace proxy.
const { chromium } = require('playwright');
const U = 'https://aminas-testing.vercel.app/';
(async () => {
  const b = await chromium.launch({ ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const page = await ctx.newPage(); page.setDefaultTimeout(180000); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const ext = []; page.on('request', (r) => { if (!r.url().startsWith(U) && !/^(data|blob):/.test(r.url())) ext.push(r.url()); });
  const ev = (f, a) => page.evaluate(f, a); const out = {};
  const t0 = Date.now(); await page.goto(U); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title'); out.titleMs = Date.now() - t0;
  out.manifest = await ev(async () => { const m = await (await fetch(document.querySelector('link[rel=manifest]').href)).json(); return { name: m.name, display: m.display, orientation: m.orientation, start: m.start_url, scope: m.scope, icons: m.icons.length }; });
  out.apple = await ev(() => ({ capable: (document.querySelector('meta[name="apple-mobile-web-app-capable"]') || document.querySelector('meta[name="mobile-web-app-capable"]') || {}).content, touchIcon: !!document.querySelector('link[rel="apple-touch-icon"]'), title: document.title }));
  await page.waitForFunction(() => A.Offline.state === 'ready' && A.Offline.packs.lite && /ready|failed/.test(A.Offline.packs.lite.state)); out.readyMs = Date.now() - t0;
  out.state = await ev(async () => ({ offline: A.Offline.state, packs: Object.fromEntries(Object.entries(A.Offline.packs).map(([k, v]) => [k, v.state])), caches: await caches.keys(), usageMB: +((await navigator.storage.estimate()).usage / 1048576).toFixed(1), build: AMINAS_BUILD.id, channel: AMINAS_BUILD.channel, settings: (A.Offline.text ? A.Offline.text() : null) }));
  await ctx.setOffline(true); await page.reload(); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
  await ev(() => { A.Perf.reportSlow = () => {}; const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'Test', look: null }; A.Rules.addAmina(s, 'lumifern', 5); ['hollow','tidegate','moonshrine','hatchery','reliquarygate'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: 1, state: 'built' }); }); s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.save(); A.UI.showIsland(true); });
  await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready()); await page.waitForTimeout(4000);
  out.offline = await ev(async () => { const st = A.VoxIsland.stats(); const m = await import(new URL('src/3d/modelslots.js', document.baseURI).href); return { online: navigator.onLine, controlled: !!navigator.serviceWorker.controller, island3d: A.VoxIsland.ready(), calls: st.calls, tris: st.triangles, models: (m.signature() || '').split('|').filter(Boolean) }; });
  await page.screenshot({ path: require('path').join(process.env.OUT_DIR || require('os').tmpdir(), 'live-offline-island.jpg'), type: 'jpeg', quality: 80 });
  await ev(() => { A.State.state = A.State.state; A.UI.showIsland(false); }); // a 2D island check: the fallback
  await page.waitForTimeout(1500); out.fallback2d = await ev(() => ({ screen: A.UI.screen, canvas2d: !!document.querySelector('#island canvas, .island canvas, canvas') }));
  out.externalRequests = ext; out.errors = errs; console.log(JSON.stringify(out, null, 1)); await b.close();
})().catch((e) => { console.error('ERROR', e.message); process.exit(1); });
