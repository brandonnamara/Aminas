// Aminas — release build validation (Phase 22A). Run by tools/build-release.js; also on its own:
//   node tools/validate-release.js dist [--dev]      exits 1 on any failure and lists every problem
// Checks: inventory matches the files (paths, sizes, SHA-256); every page reference and module import resolves; no
// runtime network address remains; asset paths built in code resolve; the manifest is valid and its icons exist at the
// stated sizes; Apple home-screen tags are present; sw.js parses and carries exactly this inventory and build id; the
// three.js licence ships; the release switches are set and developer-only files are absent.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const OUT = path.resolve(process.argv[2] || 'dist'), DEV = process.argv.includes('--dev');
const problems = [], notes = [];
const bad = (m) => problems.push(m), ok = (c, m) => { if (!c) bad(m); return c; };
const read = (p) => fs.readFileSync(path.join(OUT, p));
const exists = (p) => fs.existsSync(path.join(OUT, p));

const inv = JSON.parse(read('asset-inventory.json'));
const info = (() => { const s = read('build-info.js').toString(); const m = s.match(/AMINAS_BUILD = (\{.*\});/); return m ? JSON.parse(m[1]) : null; })();
const listed = new Map(inv.assets.map((a) => [a.path, a]));

// 1. inventory ↔ files
for (const a of inv.assets) { if (!ok(exists(a.path), 'inventory lists a missing file: ' + a.path)) continue; const b = read(a.path);
  ok(b.length === a.bytes, 'size differs: ' + a.path); ok(crypto.createHash('sha256').update(b).digest('hex') === a.sha256, 'hash differs: ' + a.path); }
const walkAll = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walkAll(path.join(d, e.name)) : [path.relative(OUT, path.join(d, e.name)).split(path.sep).join('/')]));
const onDisk = walkAll(OUT), extras = onDisk.filter((p) => !listed.has(p) && !['sw.js', 'asset-inventory.json'].includes(p));
ok(extras.length === 0, 'files in the build but not in the inventory: ' + extras.join(', '));
const coreN = inv.assets.filter((a) => a.pack === 'core').length;
ok(info && info.id === inv.build && info.files === coreN && info.schema === inv.schema && info.channel === inv.channel, 'build-info.js does not match the inventory');
// Phase 22B: packs. Every model is in exactly one quality pack, nothing else is, and the packs match build-info
ok(inv.assets.every((a) => (/^assets\/models\/.*\.glb$/.test(a.path) ? a.pack !== 'core' : a.pack === 'core')), 'only building models belong to quality packs');
ok(['full', 'lite', 'saver'].every((k) => inv.packs[k] && info.packs[k] && info.packs[k].files === inv.packs[k].files && info.packs[k].bytes === inv.packs[k].bytes), 'the full, lite and saver packs exist and match build-info.js');
ok(/^\d+\.\d+\.\d+(-[a-z]+(\.\d+)?)?$/.test(inv.version || ''), 'a version string (' + inv.version + ')');

// 2. page references and module imports
const html = read('index.html').toString();
const refs = [...html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^"]+)"[^>]*>/g)].map((m) => m[1]);
for (const r of refs) { if (/^https?:/.test(r)) { bad('index.html loads from the network: ' + r); continue; } ok(listed.has(r), 'index.html refers to a file not in the build: ' + r); }
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
const js = inv.assets.filter((a) => a.path.endsWith('.js'));
const modules = js.filter((a) => /^src\/(3d|vendor)\//.test(a.path));   // ES modules; the rest are classic scripts
for (const a of modules) {
  const src = strip(read(a.path).toString());
  const specs = [...src.matchAll(/\bimport\s*(?:[\w*{}\s,$]+from\s*)?['"]([^'"]+)['"]/g), ...src.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1]);
  for (const s of specs) { if (!s.startsWith('.')) { bad(a.path + ' imports ' + s); continue; } const t = path.posix.normalize(path.posix.join(path.posix.dirname(a.path), s)); ok(listed.has(t), a.path + ' imports a file not in the build: ' + t); }
}
// 3. no runtime network addresses (XML namespaces are names, not requests; licence and notes are text)
const NS = /https?:\/\/www\.w3\.org\/[^'"\s)]*/g;
for (const a of inv.assets.filter((x) => /\.(js|css|html|webmanifest)$/.test(x.path))) {
  const s = strip(read(a.path).toString()).replace(NS, '');
  const hits = [...s.matchAll(/https?:\/\/[^\s'"`)<>]+/g)].map((m) => m[0]);
  if (hits.length) bad(a.path + ' still names a network address: ' + [...new Set(hits)].slice(0, 3).join(' '));
}
// asset paths written whole in code resolve (paths built from a prefix are checked by the portrait test below)
for (const a of js) { const s = strip(read(a.path).toString());
  for (const m of s.matchAll(/['"`]((?:assets|src)\/[\w\-/.]+\.(?:webp|glb|png|js|css))['"`]/g)) { const p = m[1]; if (/portraits15\//.test(p) && !DEV) continue; ok(listed.has(p), a.path + ' names ' + p + ', which is not in the build'); } }
// every portrait the repository has is in the build (the code builds 'assets/portraits/' + id + '.webp')
const SRC = path.join(__dirname, '..'), want = fs.readdirSync(path.join(SRC, 'assets/portraits')).filter((f) => f.endsWith('.webp'));
const missingP = want.filter((f) => !listed.has('assets/portraits/' + f)); ok(missingP.length === 0, 'portraits missing from the build: ' + missingP.join(', '));
notes.push(want.length + ' portraits');

// 4. manifest and icons
let man = null; try { man = JSON.parse(read('manifest.webmanifest')); } catch (e) { bad('manifest.webmanifest is not valid JSON'); }
if (man) {
  ok(man.name === 'Aminas: Light & Shadow', 'manifest name'); ok(man.short_name && man.short_name.length <= 12, 'manifest short_name (12 characters or fewer)');
  ok(man.id === './' && man.start_url === './' && man.scope === './', 'manifest id, start_url and scope are "./"');
  ok(man.display === 'standalone' && man.orientation === 'landscape', 'manifest display standalone, orientation landscape');
  ok(/^#[0-9a-f]{6}$/i.test(man.theme_color) && /^#[0-9a-f]{6}$/i.test(man.background_color), 'manifest colours');
  const png = (p) => { const b = read(p); return b.slice(1, 4).toString() === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null; };
  for (const i of man.icons || []) { if (!ok(listed.has(i.src), 'manifest icon not in the build: ' + i.src)) continue; const d = png(i.src), [w, h] = i.sizes.split('x').map(Number); ok(d && d[0] === w && d[1] === h, 'icon ' + i.src + ' is not ' + i.sizes); }
  const purposes = (man.icons || []).map((i) => i.purpose + ':' + i.sizes);
  ['any:192x192', 'any:512x512', 'maskable:512x512'].forEach((x) => ok(purposes.includes(x), 'manifest needs an icon ' + x));
}
ok(/<link rel="manifest" href="manifest\.webmanifest">/.test(html), 'index.html links the manifest');
ok(/<link rel="apple-touch-icon" href="icons\/apple-touch-icon\.png">/.test(html) && /name="apple-mobile-web-app-capable"/.test(html) && /name="apple-mobile-web-app-title"/.test(html), 'Apple home-screen tags');
ok(/<title>Aminas: Light &amp; Shadow<\/title>/.test(html), 'the page title is the game\'s name');

// 5. service worker
const sw = read('sw.js').toString();
const chk = cp.spawnSync(process.execPath, ['--check', path.join(OUT, 'sw.js')], { encoding: 'utf8' }); ok(chk.status === 0, 'sw.js does not parse: ' + chk.stderr);
const m = sw.match(/const ASSETS = (\[.*\]);/); const swAssets = m ? JSON.parse(m[1]) : [];
ok(sw.includes("const BUILD = '" + inv.build + "'"), 'sw.js build id differs from the inventory');
ok(swAssets.length === inv.files && swAssets.every((a) => listed.has(a[0]) && listed.get(a[0]).sha256 === a[1] && listed.get(a[0]).bytes === a[2] && listed.get(a[0]).pack === a[3]), 'sw.js inventory differs from asset-inventory.json');
ok(new RegExp('const BUILD = \'' + inv.build + '\', SCHEMA = ' + inv.schema + ';').test(sw), 'sw.js carries the save schema');
ok(!/skipWaiting/.test(sw.split("addEventListener('install'")[1].split("addEventListener('activate'")[0]), 'sw.js must not skip waiting on install');
ok(!/clients\.claim/.test(strip(sw)), 'sw.js must not claim open pages');

// 6. licence and release configuration
ok(listed.has('src/vendor/three-0.170.0/LICENSE') && /MIT License/.test(read('src/vendor/three-0.170.0/LICENSE').toString()), 'the three.js licence ships');
ok(/const t="170"/.test(read('src/vendor/three-0.170.0/build/three.module.min.js').toString().slice(0, 400)), 'three.js is revision 170');
const data = read('src/data.js').toString();
if (!DEV) {
  ok(/D\.DEV_TOOLS = false;/.test(data) && !/D\.DEV_TOOLS = true;/.test(data), 'release: D.DEV_TOOLS = false');
  ['src/bench.js', 'src/voxel-proto15.js', 'src/voxel-proto15d.js', 'src/voxel-roster15-species.js', 'src/voxel-roster15.js'].forEach((p) => ok(!exists(p) && !html.includes(p), 'release: developer-only ' + p + ' is excluded'));
  ok(!onDisk.some((p) => p.startsWith('assets/portraits15/')), 'release: prototype portraits are excluded');
  ok(info && !info.dev && !/^dev-/.test(info.id), 'release: build id and flags');
  ok(['test', 'rc', 'prod'].includes(info.channel), 'release: a test, rc or prod channel');
} else ok(info && info.dev && /^dev-/.test(info.id) && info.channel === 'dev', 'developer build: id starts with dev- and channel dev (its caches never share a name with a release)');
ok(!onDisk.some((p) => /^(tests|tools|docs|godot)\//.test(p)), 'no tests, tools, docs or godot folders');

const kb = (n) => (n / 1024).toFixed(0) + ' KB';
console.log('validate ' + path.basename(OUT) + ' (build ' + inv.build + '): ' + inv.files + ' files, ' + kb(inv.bytes) + ', gzip ' + kb(inv.gzipBytes) + '; ' + notes.join('; '));
if (problems.length) { console.log('FAILED, ' + problems.length + ' problem(s):'); problems.forEach((p) => console.log('  - ' + p)); process.exit(1); }
console.log('valid');
