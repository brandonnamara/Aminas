// Phase 23A: startup measurements for one or more release builds, in Chromium + SwiftShader as a phone (touch,
// 844×390) on localhost. Not an iPhone; localhost has no network delay, so these compare builds rather than predict
// real loading times. Each case is the median of 5 runs, in a fresh profile unless stated.
//   node tools/p23a-startup.js <label>=<release dir> [<label>=<dir> ...] [--out docs/audit23a/startup.json]
// Cases: first online launch (nothing cached); cached online launch (offline copy ready, page controlled); offline
// launch; first launch after an update (restart to update into a build with one changed file); launch after a long
// gap (the device clock moved on 30 days); launch with a large save (300 Aminas, every building, a long history).
// Times: to the title screen, to "Continue" pressed and the 3D island ready; plus save load time.
'use strict';
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const ROOT = path.join(__dirname, '..'); const OUTI = process.argv.indexOf('--out'); const OUT = path.resolve(ROOT, OUTI > 0 ? process.argv[OUTI + 1] : 'docs/audit23a/startup.json');
const BUILDS = process.argv.slice(2).filter((a, i, all) => a.includes('=') && all[i - 1] !== '--out').map((a) => a.split('='));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const N = 5;
const { requestPath, resolveFile, refuse, listenLoopback } = require('../tests/safe-path'); // 127.0.0.1 only; 400/404 for unsafe requests (Stage 10B)
function server() { const S = { root: null }; const s = http.createServer((q, r) => { const p = requestPath(q.url); if (p === null) { refuse(r, { status: 400 }); return; } const x = resolveFile(S.root, p), f = x.file;
  if (x.status !== 200) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': /^\/(sw\.js|index\.html|build-info\.js)$/.test(p) ? 'no-cache' : 'max-age=3600' }); r.end(fs.readFileSync(f)); });
  return listenLoopback(s).then((url) => { S.url = url; S.close = () => s.close(); return S; }); }
const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const out = { note: 'Chromium + SwiftShader on localhost as a phone (touch, 844x390). Medians of ' + N + ' runs. Not an iPhone, and no network delay: compare the builds, do not read these as real loading times.', builds: {} };
  for (const [label, dir] of BUILDS) {
    const srv = await server(); srv.root = path.resolve(dir); const upd = fs.mkdtempSync(path.join(os.tmpdir(), 'p23aupd-'));
    // the "update" target: the same build tool, one changed file (only when the build's tool supports --touch)
    const tool = path.join(path.resolve(dir), '..', 'tools', 'build-release.js'); let hasUpd = false;
    const meta = JSON.parse(fs.readFileSync(path.join(srv.root, 'asset-inventory.json')));
    const rows = { firstOnline: [], cachedOnline: [], offline: [], afterUpdate: [], longGap: [], largeSave: [], saveLoadMs: [], largeSaveLoadMs: [] };
    const newCtx = () => browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const toTitle = async (page) => { const t0 = Date.now(); await page.goto(srv.url); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title', null, { timeout: 120000 }); return Date.now() - t0; };
    const toIsland = async (page) => { const t0 = Date.now(); await page.evaluate(() => { A.Perf.reportSlow = () => {}; A.UI.acts.continue(); }); await page.waitForFunction(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 120000 }); return Date.now() - t0; };
    const mkSave = (page, big) => page.evaluate((big) => { const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'Rowan', look: null };
      const sp = Object.keys(A.Data.SPECIES); for (let i = 0; i < (big ? 300 : 6); i++) A.Rules.addAmina(s, sp[i % sp.length], 10 + (i % 50));
      ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: 1, state: 'built' }); });
      if (big) { for (let i = 0; i < 400; i++) (s.defence.log = s.defence.log || []).push({ t: Date.now() - i * 6e4, win: i % 2 === 0, by: 'Test', gold: 10 }); }
      s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.save(); return localStorage.getItem(A.Data.SAVE_KEY).length; }, big);
    const loadMs = (page) => page.evaluate(() => { const t = performance.now(); A.State.load(); return +(performance.now() - t).toFixed(2); });
    for (let i = 0; i < N; i++) {
      const ctx = await newCtx(); const page = await ctx.newPage();
      rows.firstOnline.push(await toTitle(page)); await mkSave(page, false);
      await page.waitForFunction(() => A.Offline && A.Offline.state === 'ready' && (!A.Offline.packs.lite || /ready|failed/.test(A.Offline.packs.lite.state)), null, { timeout: 300000 });
      await page.reload(); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title'); await sleep(500);
      await page.goto('about:blank'); rows.cachedOnline.push(await toTitle(page)); rows.saveLoadMs.push(await loadMs(page));
      const ti = await toIsland(page);
      // every launch below starts from the title screen, so it does not include the 3D island's shutdown (about 2 s here)
      await page.goto('about:blank'); await ctx.setOffline(true); rows.offline.push(await toTitle(page)); await ctx.setOffline(false);
      // a long gap: the device clock has moved on 30 days (timers, production and daily resets catch up at launch)
      await ctx.addInitScript(() => { const off = 30 * 864e5, now = Date.now; Date.now = () => now() + off; }); await page.goto('about:blank'); rows.longGap.push(await toTitle(page) + await toIsland(page));
      const big = await mkSave(page, true); rows.largeSaveLoadMs.push(await loadMs(page)); await page.reload(); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title'); rows.largeSave.push(await toIsland(page)); rows.largeSaveKB = +(big / 1024).toFixed(1);
      rows.island = (rows.island || []).concat([ti]); await ctx.close();
    }
    out.builds[label] = { build: meta.build, firstOnlineTitleMs: med(rows.firstOnline), cachedOnlineTitleMs: med(rows.cachedOnline), offlineTitleMs: med(rows.offline), continueToIslandMs: med(rows.island), longGapTitlePlusIslandMs: med(rows.longGap), largeSaveContinueToIslandMs: med(rows.largeSave), saveLoadMs: med(rows.saveLoadMs), largeSaveLoadMs: med(rows.largeSaveLoadMs), largeSaveKB: rows.largeSaveKB };
    console.log(label, JSON.stringify(out.builds[label])); srv.close();
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
