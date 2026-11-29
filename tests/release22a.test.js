// Phase 22A: the release build, at file level (Node). Builds a release and a developer build into a temporary folder,
// validates both (tools/validate-release.js), and checks what they contain. Run: node tests/release22a.test.js
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os'), crypto = require('crypto');
const { ok, done } = require('./harness');
const ROOT = path.join(__dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'aminas22a-'));
const run = (args) => cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js')].concat(args), { encoding: 'utf8' });
const rd = (d, p) => fs.readFileSync(path.join(d, p), 'utf8');
const data0 = fs.readFileSync(path.join(ROOT, 'src/data.js'), 'utf8'), html0 = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const REL = path.join(TMP, 'rel'), DEVB = path.join(TMP, 'dev');
const r1 = run(['--out', REL]), r2 = run(['--dev', '--out', DEVB]);
ok(r1.status === 0 && /valid$/m.test(r1.stdout), 'the release build is made and passes validation in one command' + (r1.status ? ': ' + (r1.stdout + r1.stderr).slice(-600) : ''));
ok(r2.status === 0 && /valid$/m.test(r2.stdout), 'the developer build is made and passes validation' + (r2.status ? ': ' + (r2.stdout + r2.stderr).slice(-600) : ''));
ok(fs.readFileSync(path.join(ROOT, 'src/data.js'), 'utf8') === data0 && fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') === html0, 'building leaves the source files untouched');
const inv = JSON.parse(rd(REL, 'asset-inventory.json')), invD = JSON.parse(rd(DEVB, 'asset-inventory.json')), P = new Set(inv.assets.map((a) => a.path));
ok(/D\.DEV_TOOLS = false;/.test(rd(REL, 'src/data.js')) && /D\.DEV_TOOLS = true;/.test(rd(DEVB, 'src/data.js')), 'release: DEV_TOOLS false; developer build: true');
ok(['src/bench.js', 'src/voxel-proto15.js', 'src/voxel-proto15d.js', 'src/voxel-roster15-species.js', 'src/voxel-roster15.js'].every((p) => !P.has(p) && !rd(REL, 'index.html').includes(p)) && !inv.assets.some((a) => /portraits15\//.test(a.path)),
  'release: the prototype roster, its portraits and the benchmark harness are left out');
ok(invD.assets.some((a) => a.path === 'src/bench.js') && invD.assets.some((a) => /portraits15\//.test(a.path)), 'developer build keeps them');
ok(/^[0-9a-f]{12}$/.test(inv.build) && /^dev-[0-9a-f]{12}$/.test(invD.build), 'build ids: release ' + inv.build + ', developer ' + invD.build + ' (cache names cannot collide)');
// the inventory is complete: everything the page and its modules load
const need = ['index.html', 'build-info.js', 'manifest.webmanifest', 'src/vendor/three-0.170.0/build/three.module.min.js', 'src/vendor/three-0.170.0/examples/jsm/loaders/GLTFLoader.js', 'src/vendor/three-0.170.0/examples/jsm/utils/BufferGeometryUtils.js',
  'src/vendor/three-0.170.0/LICENSE', 'src/3d/runtime.js', 'src/3d/island3d.js', 'src/3d/hideseek3d.js', 'src/offline22a.js', 'src/offline22a.css', 'assets/models/farm.glb', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];
ok(need.every((p) => P.has(p)), 'the inventory holds the page, three.js (with its licence), the 3D modules, models, icons and the offline code: ' + need.filter((p) => !P.has(p)).join(', '));
ok(!inv.assets.some((a) => /^(tests|tools|docs|godot|dist)\//.test(a.path) || /\.md$/.test(a.path) && !/vendor/.test(a.path)), 'no tests, tools, documentation or Godot files are cached');
ok(inv.assets.every((a) => crypto.createHash('sha256').update(fs.readFileSync(path.join(REL, a.path))).digest('hex') === a.sha256), 'every inventory hash matches its file');
// the service worker
const sw = rd(REL, 'sw.js');
ok(sw.includes("const BUILD = '" + inv.build + "'") && !/clients\.claim\(/.test(sw.replace(/\/\*[\s\S]*?\*\//g, '')), 'sw.js carries this build and never claims open pages');
// Phase 22B: a build now has a core cache and detail-pack caches, and keeps the previous build on activation
ok(/for \(const n of added\) await caches\.delete\(n\)/.test(sw) && /if \(!n\.startsWith\(APP\) && !n\.startsWith\(PACK\)\) continue;/.test(sw) && /if \(!keep\.has\(b\)\) await caches\.delete\(n\)/.test(sw), 'sw.js deletes the caches it added when preparation fails, and on activation only other builds\' aminas-app and aminas-pack caches (keeping the previous build)');
ok(/req\.method !== 'GET'/.test(sw) && /u\.origin !== self\.location\.origin/.test(sw) && /if \(!key\) return;/.test(sw), 'sw.js answers only same-origin GETs for the game\'s own files; everything else goes to the network untouched');
ok(!/localStorage|indexedDB/.test(sw.replace(/\/\*[\s\S]*?\*\//g, '')), 'sw.js never touches player-save storage (its code; the header comment explains why)');
// the source tree: three.js no longer comes from a CDN
const srcJs = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? srcJs(d + '/' + e.name) : /\.js$/.test(e.name) ? [d + '/' + e.name] : []));
const cdn = srcJs('src').filter((p) => /cdn\.jsdelivr|unpkg|https:\/\/[^'"]*three/.test(fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')));
ok(cdn.length === 0, 'no game file imports three.js from a CDN' + (cdn.length ? ': ' + cdn.join(', ') : ''));
// a deliberately broken build is caught
fs.appendFileSync(path.join(REL, 'src/ui.js'), '\n// changed after the build\n');
const v = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/validate-release.js'), REL], { encoding: 'utf8' });
ok(v.status === 1 && /hash differs: src\/ui\.js/.test(v.stdout), 'validation catches a file changed after the build');
fs.rmSync(TMP, { recursive: true, force: true });
done('release 22A');
