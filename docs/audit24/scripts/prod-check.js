// Production verification of https://aminas-light-and-shadow.vercel.app — computer-based only (Node fetch + headless
// Chromium emulating an iPhone in landscape through the workspace proxy). NOT Safari, NOT an iPhone.
// Run: node prod-check.js [url]
const crypto = require('crypto'); const { chromium } = require('playwright');
const U = process.argv[2] || 'https://aminas-light-and-shadow.vercel.app/', ID = process.env.BUILD || '6e2f80f05471';
let pass = 0, fail = 0; const ok = (c, m) => { (c ? pass++ : fail++); console.log((c ? '  ok  ' : 'FAIL  ') + m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  /* ---------- HTTP level ---------- */
  console.log('# HTTPS, headers, files (Node fetch)');
  const http = await fetch(U.replace('https:', 'http:'), { redirect: 'manual' });
  const root = await fetch(U, { cache: 'no-store' }); const H = (r, k) => r.headers.get(k) || '';
  ok([301, 302, 307, 308].includes(http.status) && /^https:/.test(H(http, 'location')), 'HTTP redirects to HTTPS (' + http.status + ' → ' + H(http, 'location') + ')');
  ok(root.status === 200 && /max-age=\d{7,}/.test(H(root, 'strict-transport-security')), 'HTTPS 200 with HSTS (' + H(root, 'strict-transport-security') + ')');
  const html = await root.text();
  ok(/noindex/.test(H(root, 'x-robots-tag')), 'search engine indexing disabled: X-Robots-Tag "' + H(root, 'x-robots-tag') + '" on the page');
  const bi = await fetch(U + 'build-info.js', { cache: 'no-store' }); const bt = await bi.text(); const B = JSON.parse(bt.slice(bt.indexOf('{'), bt.lastIndexOf('}') + 1));
  ok(B.id === ID && B.version === '1.0.0' && B.channel === 'prod' && B.dev === false && B.schema === 6, 'serving build ' + B.id + ': version ' + B.version + ', channel ' + B.channel + ', developer tools ' + (B.dev ? 'ON' : 'off') + ', save schema ' + B.schema);
  const inv = await (await fetch(U + 'asset-inventory.json', { cache: 'no-store' })).json(); let good = 0; const bad = []; const robots = {};
  for (const a of inv.assets) { const r = await fetch(U + a.path); const b = Buffer.from(await r.arrayBuffer()); if (r.status === 200 && crypto.createHash('sha256').update(b).digest('hex') === a.sha256 && b.length === a.bytes) good++; else bad.push(a.path + ' ' + r.status); const k = /noindex/.test(H(r, 'x-robots-tag')) ? 'noindex' : 'missing'; robots[k] = (robots[k] || 0) + 1; }
  ok(inv.build === ID && good === inv.assets.length && inv.assets.length === 210, 'asset availability: ' + good + '/' + inv.assets.length + ' files served with the right SHA-256 and size' + (bad.length ? '; BAD ' + bad.slice(0, 5).join(', ') : ''));
  ok(!robots.missing, 'X-Robots-Tag noindex on every file (' + JSON.stringify(robots) + ')');
  const sw = await fetch(U + 'sw.js', { cache: 'no-store' });
  ok(sw.status === 200 && /no-store/.test(H(sw, 'cache-control')) && H(sw, 'service-worker-allowed') === '/' && /javascript/.test(H(sw, 'content-type')) && (await sw.text()).includes(ID), 'sw.js: never cached (' + H(sw, 'cache-control') + '), Service-Worker-Allowed "/", JavaScript, names the build');
  const mf = await fetch(U + 'manifest.webmanifest'); ok(/application\/manifest\+json/.test(H(mf, 'content-type')), 'manifest served as ' + H(mf, 'content-type'));
  const glb = await fetch(U + inv.assets.find((a) => /\.glb$/.test(a.path)).path, { method: 'HEAD' }); ok(/model\/gltf-binary/.test(H(glb, 'content-type')), 'models served as ' + H(glb, 'content-type'));
  ok(/nosniff/.test(H(root, 'x-content-type-options')) && /no-referrer/.test(H(root, 'referrer-policy')), 'nosniff and no-referrer');
  const priv = []; for (const p of ['tests/run-all.js', 'tools/build-release.js', 'docs/PHASE24.md', 'deploy/production/README.md', 'src/bench.js', 'src/voxel-proto15.js', '.git/config', '.git/HEAD', 'package.json', '.env', '.env.local', '.vercel/project.json', 'vercel.json', 'README.md', 'dist/index.html']) { const r = await fetch(U + p); if (r.status !== 404) priv.push(p + ' ' + r.status); }
  ok(priv.length === 0, 'developer and private paths are not served (15 checked, all 404)' + (priv.length ? ': ' + priv.join(', ') : ''));
  const auth = await fetch(U, { redirect: 'manual' }); ok(auth.status === 200 && !/vercel\.com\/login|sso-api/.test(H(auth, 'location')), 'public: no sign-in protection (200 without credentials)');

  /* ---------- browser ---------- */
  console.log('\n# A new player in headless Chromium as an iPhone (landscape, touch, iPhone user agent; not Safari)');
  const b = await chromium.launch({ ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const page = await ctx.newPage(); page.setDefaultTimeout(180000); const errs = [], ext = [];
  page.on('pageerror', (e) => errs.push(e.message)); page.on('request', (r) => { if (!r.url().startsWith(U) && !/^(data|blob):/.test(r.url())) ext.push(r.url()); });
  const ev = (f, a) => page.evaluate(f, a); const title = () => page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
  const t0 = Date.now(); await page.goto(U); await title();
  const t = await ev(() => ({ foot: [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /saves on this device only/.test(e.textContent)).map((e) => e.textContent.trim()), chip: !!document.querySelector('.o16-chip'), dev: A.Data.DEV_TOOLS, buildLabel: /build [0-9a-f]{12}/.test(document.querySelector('.title-wrap') ? document.querySelector('.title-wrap').textContent : ''), secure: isSecureContext, docTitle: document.title, newgame: !!document.querySelector('[data-act=newgame]') }));
  ok(t.foot.length === 1 && t.foot[0] === 'v1.0.0 · saves on this device only', 'title screen in ' + (Date.now() - t0) + ' ms; footer "' + t.foot.join(' | ') + '"');
  ok(t.dev === false && !t.chip && !t.buildLabel, 'developer-tool restrictions: D.DEV_TOOLS false, no opening-preview switch, no build label on the title screen');
  const devq = await (async () => { await page.goto(U + '?dev=1&debug=1&proto15=1#dev'); await title(); return ev(() => ({ dev: A.Data.DEV_TOOLS, chip: !!document.querySelector('.o16-chip'), proto: !!(A.Proto15 && A.Proto15.enabled && A.Proto15.enabled()), panel: !!document.querySelector('[data-act^=dev], .devpanel, .dev-panel') })); })();
  ok(!devq.dev && !devq.chip && !devq.proto && !devq.panel, 'developer switches in the address (?dev=1&debug=1&proto15=1#dev) do nothing');
  const inst = await ev(async () => { const l = document.querySelector('link[rel=manifest]'); const m = await (await fetch(l.href)).json(); const reg = await navigator.serviceWorker.getRegistration(); return { name: m.name, display: m.display, orient: m.orientation, start: m.start_url, scope: m.scope, icons: m.icons.length, iconsOk: (await Promise.all(m.icons.map((i) => fetch(new URL(i.src, l.href)).then((r) => r.ok)))).every(Boolean), apple: !!document.querySelector('link[rel="apple-touch-icon"]'), capable: !!document.querySelector('meta[name="apple-mobile-web-app-capable"],meta[name="mobile-web-app-capable"]'), swScope: reg && reg.scope, theme: !!document.querySelector('meta[name="theme-color"]') }; });
  ok(t.secure && inst.name === 'Aminas: Light & Shadow' && inst.display === 'standalone' && /landscape/.test(inst.orient) && inst.icons >= 4 && inst.iconsOk && inst.apple && inst.capable, 'installation requirements: secure context, manifest "' + inst.name + '" (' + inst.display + ', ' + inst.orient + ', ' + inst.icons + ' icons, all served), Apple touch icon and Home Screen tags');
  ok(inst.swScope === U, 'service worker registered with scope ' + inst.swScope);
  await page.waitForFunction(() => A.Offline.state === 'ready' && A.Offline.packs.lite && A.Offline.packs.lite.state === 'ready');
  const prep = await ev(async () => ({ caches: (await caches.keys()).sort(), mb: +((await navigator.storage.estimate()).usage / 1048576).toFixed(1) }));
  ok(prep.caches.includes('aminas-app-' + B.id) && prep.caches.includes('aminas-pack-' + B.id + '-lite'), 'offline preparation: ready in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s (' + prep.caches.join(', ') + '; ' + prep.mb + ' MB stored)');

  // new-player onboarding, through the real screens (the Phase 16A opening is off)
  await page.goto(U); await title(); await ev(() => { A.Perf.reportSlow = () => {}; });
  ok(await ev(() => !localStorage.getItem(A.Data.SAVE_KEY) && !document.querySelector('[data-act=continue]')), 'a first visit has no save and offers New game only');
  await page.click('[data-act=newgame]'); await page.waitForSelector('.avc.first'); await page.fill('#avc-name', 'Rowan'); await page.click('#avc-ok');
  await page.waitForSelector('.intro'); await page.click('[data-act=introSkip]');
  for (let i = 0; i < 60 && !(await page.$('[data-act=pickStarter]')); i++) { await ev(() => document.querySelectorAll('.dlg .dlg-skip').forEach((x) => x.click())); await sleep(250); }
  const starters = await ev(() => [...document.querySelectorAll('[data-act=pickStarter]')].map((e) => e.dataset.id || e.dataset.sp || ''));
  ok(starters.length >= 2, 'onboarding: name entry, intro, the first conversation, then the starter choice (' + starters.join(', ') + ')');
  await page.click('[data-act=pickStarter]');
  for (let i = 0; i < 80 && !(await ev(() => A.UI.screen === 'island' && !document.querySelector('[data-act=pickStarter]'))); i++) { await ev(() => { document.querySelectorAll('.dlg .dlg-skip').forEach((x) => x.click()); const c = document.querySelector('.overlay [data-act=confirm], .overlay .btn.gold'); if (c && /choose|confirm|yes|begin|start/i.test(c.textContent)) c.click(); }); await sleep(250); }
  for (let i = 0; i < 40; i++) { await ev(() => document.querySelectorAll('.dlg .dlg-skip').forEach((x) => x.click())); await sleep(150); }
  const ng = await ev(() => ({ screen: A.UI.screen, starter: A.State.state.starter, name: A.State.state.avatar && A.State.state.avatar.name, n: A.State.state.aminas.length }));
  ok(ng.screen === 'island' && ng.starter && ng.name === 'Rowan' && ng.n >= 1, 'onboarding ends on the island: ' + ng.name + ' with ' + ng.starter + ' (' + ng.n + ' Amina)');
  await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 120000 }); await sleep(3000);
  const isl = await ev(() => { const s = A.VoxIsland.stats(); return { calls: s.calls, tris: s.triangles || s.tris }; });
  ok(isl.calls > 20 && isl.tris > 10000, 'island rendering: the 3D voxel island draws (' + isl.calls + ' draw calls, ' + isl.tris + ' triangles)');
  await page.screenshot({ path: require('path').join(process.env.OUT_DIR || require('os').tmpdir(), 'prod-island.jpg'), type: 'jpeg', quality: 80 });
  // save creation and loading
  const saved = await ev(() => { A.UI.closeAll(); A.State.save(); const raw = localStorage.getItem(A.Data.SAVE_KEY); return { has: !!raw, len: raw ? raw.length : 0 }; });
  await page.reload(); await title();
  const cont = await ev(() => !!document.querySelector('[data-act=continue]')); await ev(() => A.UI.acts.continue()); await page.waitForFunction(() => A.UI.screen === 'island');
  const back = await ev(() => ({ name: A.State.state.avatar.name, starter: A.State.state.starter, n: A.State.state.aminas.length }));
  ok(saved.has && cont && back.name === 'Rowan' && back.starter === ng.starter && back.n === ng.n, 'save created (' + saved.len + ' characters) and loaded after a reload with Continue: ' + back.name + ', ' + back.starter);
  // battle rendering: the first dungeon's first battle. A day-one player must restore the Sunlit Hollow first (the first
  // task), so this uses a save one step on: the Hollow restored (the rest of the new player's save unchanged)
  await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 120000 }); await sleep(1500);
  const locked = await ev(() => { A.UI.closeAll(); A.UI.dungeons(null, A.Data.CAMPAIGN.starter.dungeons[0]); const t = document.querySelector('.overlay').textContent; A.UI.closeAll(); return /Restore the Sunlit Hollow/.test(t); });
  await ev(() => { const s = A.State.state; s.struct.hollow = true; if (s.buildings.hollow) Object.assign(s.buildings.hollow, { level: 1, state: 'built' }); A.State.save(); A.UI.showIsland(); });
  await page.waitForFunction(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 120000 }); await sleep(1500);
  for (let i = 0; i < 20; i++) { await ev(() => document.querySelectorAll('.dlg .dlg-skip').forEach((x) => x.click())); await sleep(150); }
  await ev(() => { A.UI.closeAll(); A.UI.dungeons(null, A.Data.CAMPAIGN.starter.dungeons[0]); });
  for (let i = 0; i < 30; i++) { await ev(() => document.querySelectorAll('.dlg .dlg-skip').forEach((x) => x.click())); await sleep(150); }
  let entered = 'no button';
  const clicks = []; for (let i = 0; i < 6 && !(await ev(() => !!(A.UI.B && A.UI.B.stage))); i++) {
    entered = await ev(() => { const top = [...document.querySelectorAll('#modal-root .overlay, .overlay')].pop(); const bs = top ? [...top.querySelectorAll('button')].filter((x) => !x.disabled && x.offsetParent) : []; const b = bs.find((x) => /^\s*(enter|fight|start|begin|continue|battle)/i.test(x.textContent.trim())) || bs.find((x) => /enter|fight/i.test(x.textContent)); if (!b) return 'no button: ' + bs.map((x) => x.textContent.trim().slice(0, 20)).join(' | '); b.click(); return b.textContent.trim(); });
    clicks.push(entered); await sleep(1500); await ev(() => document.querySelectorAll('.dlg .dlg-skip').forEach((x) => x.click()));
  } entered = clicks.join('" → "');
  for (let i = 0; i < 200 && !(await ev(() => !!(A.UI.B && A.UI.B.stage && !A.UI.B.busy))); i++) { await ev(() => document.querySelectorAll('.dlg .dlg-skip').forEach((x) => x.click())); await sleep(150); }
  const bat = await ev(() => { const B = A.UI.B, d = B && B.stage && B.stage.debug ? B.stage.debug() : null; return { on: !!(B && B.stage), is3d: !!(B && B.stage && B.stage.is3d), p: d && d.profiles && d.profiles.p, e: d && d.profiles && d.profiles.e, clips: d ? d.clips.p.length + d.clips.e.length : 0, arena: d && d.arena ? (d.arena.id || d.arena.kind || d.arena.name || 'yes') : null, moves: document.querySelectorAll('.abtn').length }; });
  ok(locked, 'on day one the first dungeon asks for the Sunlit Hollow to be restored first (the opening task)');
  ok(bat.on && bat.is3d && bat.p && bat.e && bat.clips > 0 && bat.arena && bat.moves >= 2, 'battle rendering: the first dungeon battle ("' + entered + '") draws in 3D: both creatures loaded (' + JSON.stringify(bat.p).slice(0, 40) + ' vs ' + JSON.stringify(bat.e).slice(0, 40) + ', ' + bat.clips + ' animation clips), arena ' + JSON.stringify(bat.arena).slice(0, 40) + ', ' + bat.moves + ' move buttons');
  await page.screenshot({ path: require('path').join(process.env.OUT_DIR || require('os').tmpdir(), 'prod-battle.jpg'), type: 'jpeg', quality: 80 });
  await ev(() => { try { A.UI.leaveBattle(() => {}); } catch (e) {} A.UI.closeAll(); A.UI.showIsland(); }); await page.waitForFunction(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready());
  // building-model consistency: catalogue picture, Build Mode ghost and island model come from one model per building
  const cons = await ev(async () => {
    const out = []; for (const type of Object.keys(A.Data.BUILDINGS)) {
      const expect = A.Data.BUILDING_MODELS[type] ? 'glb' : 'voxel', b = { type, level: 1, state: 'built' };
      if (expect === 'glb') for (let i = 0; i < 300 && A.ModelSlots.status(type).state === 'loading'; i++) await new Promise((r) => setTimeout(r, 100));
      let p = A.VoxIsland.thumb(b); const t1 = performance.now(); while (p && !p.src && performance.now() - t1 < 30000) { await new Promise((r) => setTimeout(r, 100)); p = A.VoxIsland.thumb(b); }
      A.UI.bm = { ghost: { type, x: 6, y: 6, rot: 0, isNew: true } }; A.UI.renderGhost(); await new Promise((r) => setTimeout(r, 120)); const g = A.VoxIsland.ghostInfo();
      out.push([type, expect, p && p.kind, g && g.kind]);
    } A.UI.bm = null; A.UI.renderGhost && A.UI.renderGhost(); return out; });
  const off = cons.filter(([, e, p, g]) => p !== e || g !== e);
  ok(cons.length === 29 && off.length === 0, 'building-model consistency: all ' + cons.length + ' buildings use the same model for the catalogue picture and the Build Mode ghost (' + cons.filter((c) => c[1] === 'glb').map((c) => c[0]).join(', ') + ' imported; the rest voxel)' + (off.length ? '; DIFFER ' + JSON.stringify(off.slice(0, 5)) : ''));
  // export a save file (download) and import it back
  const ex = await ev(() => { const f = A.SaveFile.exportFile(A.State.state); return { text: f.text || f.content || f.data || (typeof f === 'string' ? f : JSON.stringify(f)), name: f.name || (A.SaveFile.fileName && A.SaveFile.fileName(A.State.state)) }; });
  const imp = await ev((text) => { const p = A.SaveFile.parse(text); const before = A.State.state.avatar.name; A.State.state.avatar.name = 'Changed'; const r = A.SaveFile.apply(p); return { ok: p && p.ok !== false && r && r.ok !== false, name: A.State.state.avatar.name, before, undo: typeof A.SaveFile.undoImport === 'function' }; }, ex.text);
  ok(/"game":\s*"Aminas: Light & Shadow"/.test(ex.text) && imp.ok && imp.name === 'Rowan', 'save export (' + ex.name + ', ' + ex.text.length + ' characters) and import restore the save; Undo last import available: ' + imp.undo);
  // offline startup: network off, reload, Continue, 3D island
  await ev(() => { A.State.save(); }); await ctx.setOffline(true); await page.reload(); await title(); const offId = await ev(() => AMINAS_BUILD.id); await ev(() => { A.Perf.reportSlow = () => {}; A.UI.acts.continue(); });
  const offOk = await page.waitForFunction(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 120000 }).then(() => true).catch(() => false);
  await page.waitForFunction(() => A.VoxIsland.stats().calls > 0, null, { timeout: 20000 }).catch(() => {}); // the first counted frame
  const offS = await ev(() => ({ online: navigator.onLine, controlled: !!navigator.serviceWorker.controller, name: A.State.state.avatar.name, calls: A.VoxIsland.stats().calls }));
  ok(offOk && !offS.online && offS.controlled && offId === B.id && offS.name === 'Rowan' && offS.calls > 20, 'offline startup: with the network off the game opens (' + offId + ', controlled by the service worker), continues the save and draws the 3D island (' + offS.calls + ' draw calls)');
  await page.screenshot({ path: require('path').join(process.env.OUT_DIR || require('os').tmpdir(), 'prod-offline-island.jpg'), type: 'jpeg', quality: 80 }); await ctx.setOffline(false);
  ok(ext.length === 0, 'no request to any other site' + (ext.length ? ': ' + ext.slice(0, 3).join(', ') : ''));
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log('\nproduction ' + U + ' (' + B.id + '): ' + pass + ' passed, ' + fail + ' failed  [computer-based; not an iPhone, not Safari]'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('ERROR', e.stack || e.message); process.exit(1); });
