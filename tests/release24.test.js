// Phase 24, on the exact generated release-candidate and release outputs (Node, plus one Chromium page; NOT a phone):
// version identifiers per channel, no provisional or development labels on the candidate's title screen, diagnostics
// kept in Settings, the release switches, licence notices, manifest and icons, service worker, hashes, no other-site
// dependencies and no secrets. Run: node tests/release24.test.js
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os'), crypto = require('crypto'), http = require('http');
const { ok, done } = require('./harness');
const ROOT = path.join(__dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'aminas24-'));
const build = (args) => cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js'), ...args], { encoding: 'utf8' });
const SRC_VERSION = (fs.readFileSync(path.join(ROOT, 'src/data.js'), 'utf8').match(/D\.VERSION = '([^']+)';/) || [])[1];
ok(SRC_VERSION === '1.0.0-dev', 'the source keeps its development identifier (' + SRC_VERSION + ')');

// channels: rc and prod need the owner's approval; rc needs its number
const noAp = build(['--channel', 'rc', '--rc', '1', '--out', path.join(TMP, 'x')]), noRc = build(['--channel', 'rc', '--approved', '--out', path.join(TMP, 'y')]);
ok(noAp.status === 2 && noRc.status === 2 && /approval/.test(noAp.stderr) && /--rc 1/.test(noRc.stderr), 'an rc build is refused without --approved and without its number (--rc)');
const RC = path.join(TMP, 'rc'), PROD = path.join(TMP, 'prod'), TEST = path.join(TMP, 'test');
const r1 = build(['--channel', 'rc', '--approved', '--rc', '1', '--out', RC]), r2 = build(['--channel', 'prod', '--approved', '--out', PROD]), r3 = build(['--channel', 'test', '--out', TEST]);
ok(r1.status === 0 && r2.status === 0 && r3.status === 0 && [r1, r2, r3].every((r) => /valid/.test(r.stdout)), 'release-candidate, release and testing builds are made and pass validation');
const info = (d) => { const s = fs.readFileSync(path.join(d, 'build-info.js'), 'utf8'); return JSON.parse(s.slice(s.indexOf('=') + 1, s.indexOf(';\n'))); };
const inv = (d) => JSON.parse(fs.readFileSync(path.join(d, 'asset-inventory.json')));
const ver = (d) => (fs.readFileSync(path.join(d, 'src/data.js'), 'utf8').match(/D\.VERSION = '([^']+)';/) || [])[1];
const bRc = info(RC), bProd = info(PROD), bTest = info(TEST);
ok(bRc.version === '1.0.0-rc.1' && ver(RC) === '1.0.0-rc.1' && inv(RC).version === '1.0.0-rc.1' && bRc.channel === 'rc', 'the candidate is v1.0.0-rc.1 everywhere: build info, the game\'s version and the inventory');
ok(bProd.version === '1.0.0' && ver(PROD) === '1.0.0' && bProd.channel === 'prod', 'the release build is v1.0.0');
ok(bTest.version === '1.0.0-dev' && ver(TEST) === '1.0.0-dev' && bTest.channel === 'test', 'testing builds keep the development identifier (1.0.0-dev)');
ok([bRc, bProd, bTest].every((b) => b.schema === 6 && b.dev === false), 'all three: save schema 6 (unchanged) and developer tools off');

// the exact candidate output
const I = inv(RC), files = new Set(I.assets.map((a) => a.path));
const bad = I.assets.filter((a) => { const f = path.join(RC, a.path); return !fs.existsSync(f) || crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') !== a.sha256 || fs.statSync(f).size !== a.bytes; });
ok(I.assets.length === I.files && bad.length === 0, 'all ' + I.files + ' files match the inventory\'s SHA-256 and size' + (bad.length ? ': ' + bad.slice(0, 3).map((a) => a.path) : ''));
const all = (dir, out = []) => { fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => { const p = path.join(dir, e.name); if (e.isDirectory()) all(p, out); else out.push(path.relative(RC, p).split(path.sep).join('/')); }); return out; };
const onDisk = all(RC), extra = onDisk.filter((p) => !files.has(p) && !['asset-inventory.json', 'build-info.js', 'sw.js'].includes(p)); // the three generated files
ok(extra.length === 0, 'nothing in the output outside the inventory' + (extra.length ? ': ' + extra.slice(0, 5) : ''));
// src/3d/proto15.js and src/3d/roster15.js stay: the battle runtime imports them statically (hit accents and the hit
// material), and their prototype features only run
// behind the developer switch A.Proto15, which a release cannot turn on (checked below in the running candidate)
const devFiles = onDisk.filter((p) => /^(tests|tools|docs|godot|dist|node_modules)\/|\.(map|md)$|bench|proto15|roster15|\.env|vercel\.json|package(-lock)?\.json|portraits15/.test(p) && p !== 'src/vendor/three-0.170.0/README.md' && p !== 'src/3d/proto15.js' && p !== 'src/3d/roster15.js');
ok(devFiles.length === 0 && !files.has('src/bench.js') && !files.has('src/voxel-proto15.js'), 'no tests, tools, docs, prototype roster, prototype portraits, benchmark, source maps, environment or package files' + (devFiles.length ? ': ' + devFiles.slice(0, 5) : ''));
const dataJs = fs.readFileSync(path.join(RC, 'src/data.js'), 'utf8');
ok(/D\.DEV_TOOLS = false;/.test(dataJs) && !/D\.DEV_TOOLS = true;/.test(dataJs), 'developer tools switched off in the candidate');
const code = onDisk.filter((p) => /\.(js|html|css|webmanifest)$/.test(p) && !/^src\/vendor\//.test(p)).map((p) => [p, fs.readFileSync(path.join(RC, p), 'utf8')]);
const ext = code.filter(([, s]) => /(src|href)\s*=\s*["']https?:\/\/|import\s*\(\s*["']https?:\/\/|fetch\(\s*["']https?:\/\//.test(s)).map(([p]) => p);
ok(ext.length === 0, 'no script, style, import or fetch from another site in the game code' + (ext.length ? ': ' + ext : ''));
const secret = code.filter(([, s]) => /-----BEGIN [A-Z ]*PRIVATE KEY|ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|vercel_[A-Za-z0-9]{20,}|xox[bap]-/.test(s)).map(([p]) => p);
ok(secret.length === 0, 'no key, token or credential patterns' + (secret.length ? ': ' + secret : ''));
ok(code.filter(([, s]) => /provisional title/i.test(s)).length === 0, 'the words "provisional title" appear nowhere in the candidate');
// licences: three.js (MIT) ships its licence with the library
const lic = path.join(RC, 'src/vendor/three-0.170.0/LICENSE');
ok(files.has('src/vendor/three-0.170.0/LICENSE') && /MIT License/.test(fs.readFileSync(lic, 'utf8')) && /three\.js authors/.test(fs.readFileSync(lic, 'utf8')), 'the three.js MIT licence notice ships with the library (the only third-party code)');
const vend = fs.readdirSync(path.join(ROOT, 'src/vendor')); ok(vend.length === 1 && vend[0] === 'three-0.170.0', 'the vendor folder holds only three.js r170 (' + vend.join(', ') + ')');
// manifest, icons, service worker
const man = JSON.parse(fs.readFileSync(path.join(RC, 'manifest.webmanifest'), 'utf8'));
const iconsOk = man.icons.every((i) => files.has(i.src.replace(/^\.\//, '')));
ok(man.name === 'Aminas: Light & Shadow' && man.short_name === 'Aminas' && man.display === 'standalone' && /landscape/.test(man.orientation) && man.start_url === './' && man.scope === './' && man.icons.length === 4 && iconsOk, 'manifest: "Aminas: Light & Shadow", standalone, landscape, start and scope ./, 4 icons that ship');
const idx = fs.readFileSync(path.join(RC, 'index.html'), 'utf8');
ok(/apple-touch-icon/.test(idx) && files.has('icons/apple-touch-icon.png') && /<title>Aminas: Light &amp; Shadow<\/title>|<title>Aminas: Light & Shadow<\/title>/.test(idx), 'page title, Apple touch icon and Home Screen tags present');
const sw = fs.readFileSync(path.join(RC, 'sw.js'), 'utf8');
ok(fs.existsSync(path.join(RC, 'sw.js')) && /aminas-app-/.test(sw) && sw.includes(bRc.id) && /asset-inventory\.json|build-info/.test(sw), 'the service worker ships at the root (scope /) with its versioned caches');
ok(I.packs && ['lite', 'saver', 'full'].every((k) => I.packs[k] && I.packs[k].files === 3), 'offline packs: lite, saver and full, three models each, plus the core');

// the candidate's title screen and Settings, in a browser
(async () => {
  const { chromium } = require('playwright');
  const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(RC, p); if (!f.startsWith(RC) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise((res) => srv.listen(0, res));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const errors = [];
  const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:' + srv.address().port + '/'); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title' && document.querySelector('.title-foot')).then((h) => h.dispose());
  const t = await page.evaluate(() => ({ foot: document.querySelector('.title-foot').textContent, dev: !!(A.Data.DEV_TOOLS), scen: !!A.UI.devScenarios, v: A.Data.VERSION, proto: !!(A.Proto15 && A.Proto15.on && A.Proto15.on()) }));
  ok(t.foot === 'v1.0.0-rc.1 · saves on this device only' && t.v === '1.0.0-rc.1', 'title screen: "' + t.foot + '" (no provisional or build label)');
  ok(!t.dev && !t.scen && !t.proto, 'no developer tools, developer shortcuts or Phase 15 prototypes in the running candidate');
  const st = await page.evaluate(() => { const s = A.State.newGame(); s.phase = 'play'; s.starter = 'lumifern'; s.introDone = true; s.avatar.made = true; A.State.state = s; A.UI.settings(); const v = document.querySelector('[data-act="verTap"]'); const out = v ? v.textContent : ''; A.UI.closeAll(); return out; });
  ok(/v1\.0\.0-rc\.1 · save schema 6/.test(st) && new RegExp('rc build ' + bRc.id).test(st), 'Settings keeps the diagnostics: "' + st.replace(/\s+/g, ' ').trim() + '"');
  ok(errors.length === 0, 'no script errors (' + errors.slice(0, 2).join(' | ') + ')');
  await browser.close(); srv.close(); fs.rmSync(TMP, { recursive: true, force: true });
  done('release 24');
})().catch((e) => { console.log('FAIL  crashed: ' + (e && e.stack || e)); process.exit(1); });
