// Aminas: Light & Shadow — release build (Phase 22A). One command, no manual assembly:
//   node tools/build-release.js            → dist/  (release: D.DEV_TOOLS = false, developer-only files left out)
//   node tools/build-release.js --dev      → dist-dev/ (developer build with the same service worker, for testing)
//   options: --out DIR (another folder), --no-validate
// Steps: collect every file the game loads (the page's scripts and styles, the 3D module graph followed through its
// static and dynamic imports, the vendored three.js, portraits, models, icons, manifest), copy them, switch the release
// configuration, hash every file (SHA-256), derive the build id from those hashes, and write:
//   dist/build-info.js         window.AMINAS_BUILD = { id, files, bytes, packs, schema, version, channel, dev }
//   dist/asset-inventory.json  every cached file: path, sha256, bytes, gzip bytes, group, pack
// Phase 22B: files are split into the core game and graphics-quality packs (the building models for one detail
// level each): full (computers at High), lite (phones and tablets at every setting, computers at Balanced) and saver
// (Battery Saver). The core is always prepared for offline play; the page asks for the packs the device uses.
// Channels: --channel dev (developer build) | test (the default for a release build: the HTTPS testing deployment) |
// rc | prod (refused without --approved: the final version is the project owner's decision). An rc build also needs
// --rc <n>: it is stamped <version>-rc.<n>; a prod build is stamped <version> (Phase 24).
//   dist/sw.js                 the service worker (tools/sw-template.js) with this build's inventory inlined
// Then run node tools/validate-release.js dist (the build runs it automatically and fails if it fails).
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), DEV = process.argv.includes('--dev');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const OUT = arg('--out') ? path.resolve(arg('--out')) : path.join(ROOT, DEV ? 'dist-dev' : 'dist');
const SALT = arg('--salt') || '';   // tests only: makes an otherwise identical build with a different id (an "update")
// tests only: --touch a.js,b.js adds a comment to those files in the output, so an update test has files that really changed
const TOUCH = (arg('--touch') || '').split(',').filter(Boolean);
const CHANNEL = DEV ? 'dev' : arg('--channel') || 'test';
if (!['dev', 'test', 'rc', 'prod'].includes(CHANNEL)) throw new Error('unknown channel ' + CHANNEL);
if ((CHANNEL === 'rc' || CHANNEL === 'prod') && !process.argv.includes('--approved')) { console.error('A ' + CHANNEL + ' build needs the project owner\'s approval (--approved).'); process.exit(2); }
const packOf = (p) => (/^assets\/models\/.*-lite\.glb$/.test(p) ? 'lite' : /^assets\/models\/.*-saver\.glb$/.test(p) ? 'saver' : /^assets\/models\/.*\.glb$/.test(p) ? 'full' : 'core');
const SCHEMA = +(fs.readFileSync(path.join(ROOT, 'src/state.js'), 'utf8').match(/S\.SCHEMA = (\d+);/) || [])[1];
const VERSION = (fs.readFileSync(path.join(ROOT, 'src/data.js'), 'utf8').match(/D\.VERSION = '([^']+)';/) || [])[1];
if (!SCHEMA || !VERSION) throw new Error('could not read the save schema or the version');
// Phase 24: the version players see. The source keeps its development identifier (e.g. 1.0.0-dev), as do dev and test
// builds; a release candidate is <base>-rc.<n> (--rc n, required) and the release is <base>.
const BASE = VERSION.replace(/-.*$/, '');
const RC = arg('--rc');
if (CHANNEL === 'rc' && !/^\d+$/.test(RC || '')) { console.error('A release-candidate build needs its number: --rc 1'); process.exit(2); }
const LABEL = CHANNEL === 'rc' ? BASE + '-rc.' + RC : CHANNEL === 'prod' ? BASE : VERSION;
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

// Developer-only files left out of a release build. Each is inert when D.DEV_TOOLS is false (checked by
// tests/release22a.test.js and tests/browser-offline22a.test.js): the Phase 15 prototype roster (switch A.Proto15,
// developer builds only), its portraits, and the benchmark harness (already disabled by src/release21b.js).
const DEV_ONLY = ['src/bench.js', 'src/voxel-proto15.js', 'src/voxel-proto15d.js', 'src/voxel-roster15-species.js', 'src/voxel-roster15.js'];
const DEV_ONLY_DIRS = ['assets/portraits15/'];

const files = new Map();      // relative path → group
const add = (p, g) => { if (!fs.existsSync(path.join(ROOT, p))) throw new Error('missing: ' + p); if (!files.has(p)) files.set(p, g); };
const skip = (p) => !DEV && (DEV_ONLY.includes(p) || DEV_ONLY_DIRS.some((d) => p.startsWith(d)));

// 1. the page: scripts and stylesheets in index.html
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const refs = [...html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^"]+)"[^>]*>/g)].map((m) => m[1]).filter((u) => !/^(https?:|data:|#)/.test(u));
for (const r of refs) if (!skip(r)) add(r, r.endsWith('.css') ? 'styles' : r.startsWith('icons/') || r.endsWith('.webmanifest') ? 'app' : 'code');
if (!DEV) for (const p of DEV_ONLY) html = html.replace(new RegExp('\\s*<script[^>]*src="' + p.replace(/[.]/g, '\\.') + '"[^>]*></script>'), '');

// 2. the 3D module graph: entry points loaded with import() by classic scripts, then every import they make
const ENTRIES = ['src/3d/runtime.js', 'src/3d/island3d.js', 'src/3d/hideseek3d.js'];
const seen = new Set();
function walk(p) {
  if (seen.has(p)) return; seen.add(p); add(p, p.startsWith('src/vendor/') ? 'library' : 'code');
  const src = fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
  const specs = [...src.matchAll(/\bimport\s*(?:[\w*{}\s,]+from\s*)?['"]([^'"]+)['"]/g), ...src.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1]);
  for (const s of specs) {
    if (/^https?:/.test(s)) throw new Error(p + ' imports from the network: ' + s);
    if (!s.startsWith('.')) throw new Error(p + ' has a bare import: ' + s);
    walk(rel(path.resolve(path.dirname(path.join(ROOT, p)), s)));
  }
}
ENTRIES.forEach(walk);

// 3. assets the code builds paths to at run time, the vendored licence, and the installable-app files
const dir = (d, g, re) => fs.readdirSync(path.join(ROOT, d)).filter((f) => !re || re.test(f)).sort().forEach((f) => { const p = d + f; if (!skip(p)) add(p, g); });
dir('assets/portraits/', 'images', /\.webp$/);
if (DEV) dir('assets/portraits15/', 'images', /\.webp$/);
dir('assets/models/', 'models', /\.glb$/);
['src/vendor/three-0.170.0/LICENSE', 'src/vendor/three-0.170.0/README.md'].forEach((p) => add(p, 'library'));
['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-192.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'].forEach((p) => add(p, 'app'));

// 4. copy, with the release switches
fs.rmSync(OUT, { recursive: true, force: true });
const write = (p, buf) => { const t = path.join(OUT, p); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.writeFileSync(t, buf); };
for (const p of files.keys()) {
  let buf = fs.readFileSync(path.join(ROOT, p));
  if (p === 'src/data.js' && !DEV) { const s = buf.toString('utf8'); if (!/D\.DEV_TOOLS = true;/.test(s)) throw new Error('data.js: DEV_TOOLS switch not found'); buf = Buffer.from(s.replace('D.DEV_TOOLS = true;', 'D.DEV_TOOLS = false;').replace("D.VERSION = '" + VERSION + "';", "D.VERSION = '" + LABEL + "';")); }
  if (TOUCH.includes(p)) buf = Buffer.concat([buf, Buffer.from('\n/* test build ' + (SALT || 'touched') + ' */\n')]);
  write(p, buf);
}
TOUCH.forEach((p) => { if (!files.has(p)) throw new Error('--touch: not in the build: ' + p); });

// 5. inventory and build id (the id is the hash of every path and file hash: any change makes a new build)
const inv = [...files.keys()].sort().map((p) => { const buf = fs.readFileSync(path.join(OUT, p)); return { path: p, sha256: crypto.createHash('sha256').update(buf).digest('hex'), bytes: buf.length, gzip: zlib.gzipSync(buf, { level: 9 }).length, group: files.get(p), pack: packOf(p) }; });
// index.html and build-info.js are part of the build too: write them, then hash them with the rest
const pre = crypto.createHash('sha256').update(inv.map((a) => a.path + ':' + a.sha256).join('\n') + html + (DEV ? 'dev' : 'rel') + CHANNEL + SALT).digest('hex').slice(0, 12);
const id = (DEV ? 'dev-' : '') + pre;
html = html.replace('<script src="src/data.js"></script>', '<script src="build-info.js"></script>\n  <script src="src/data.js"></script>');
if (!/build-info\.js/.test(html)) throw new Error('index.html: could not insert build-info.js before src/data.js');
const extra = [['index.html', Buffer.from(html), 'app']];
const coreInv = inv.filter((a) => a.pack === 'core'), bytes = coreInv.reduce((n, a) => n + a.bytes, 0);
const packs = {}; inv.filter((a) => a.pack !== 'core').forEach((a) => { const q = (packs[a.pack] = packs[a.pack] || { files: 0, bytes: 0, gzip: 0 }); q.files++; q.bytes += a.bytes; q.gzip += a.gzip; });
extra.push(['build-info.js', Buffer.from('/* generated by tools/build-release.js */\nwindow.AMINAS_BUILD = ' + JSON.stringify({ id, files: coreInv.length + 2, bytes, packs, schema: SCHEMA, version: LABEL, channel: CHANNEL, dev: DEV }) + ';\n' + (SALT ? '/* ' + SALT + ' */\n' : '')), 'app']);
for (const [p, buf, g] of extra) { write(p, buf); inv.push({ path: p, sha256: crypto.createHash('sha256').update(buf).digest('hex'), bytes: buf.length, gzip: zlib.gzipSync(buf, { level: 9 }).length, group: g, pack: 'core' }); }
inv.sort((a, b) => (a.path < b.path ? -1 : 1));
const total = inv.reduce((n, a) => n + a.bytes, 0), gz = inv.reduce((n, a) => n + a.gzip, 0);
const core = inv.filter((a) => a.pack === 'core'), coreBytes = core.reduce((n, a) => n + a.bytes, 0), coreGz = core.reduce((n, a) => n + a.gzip, 0);
fs.writeFileSync(path.join(OUT, 'asset-inventory.json'), JSON.stringify({ build: id, dev: DEV, channel: CHANNEL, version: LABEL, schema: SCHEMA, files: inv.length, bytes: total, gzipBytes: gz,
  core: { files: core.length, bytes: coreBytes, gzip: coreGz }, packs, threejs: '0.170.0', assets: inv }, null, 1));
const sw = fs.readFileSync(path.join(__dirname, 'sw-template.js'), 'utf8').replace(/__BUILD__/g, id).replace(/__SCHEMA__/g, String(SCHEMA)).replace('__CORE_FILES__', core.length).replace('__CORE_BYTES__', coreBytes)
  .replace('__PACKS__', Object.keys(packs).sort().map((k) => k + ' ' + packs[k].files + ' files ' + packs[k].bytes + ' bytes').join(', ')).replace('__ASSETS__', JSON.stringify(inv.map((a) => [a.path, a.sha256, a.bytes, a.pack])));
fs.writeFileSync(path.join(OUT, 'sw.js'), sw);

const groups = {}; inv.forEach((a) => { const g = (groups[a.group] = groups[a.group] || { files: 0, bytes: 0, gzip: 0 }); g.files++; g.bytes += a.bytes; g.gzip += a.gzip; });
console.log('core ' + core.length + ' files ' + (coreBytes / 1048576).toFixed(2) + ' MB (gzip ' + (coreGz / 1048576).toFixed(2) + '); packs ' + Object.keys(packs).sort().map((k) => k + ' ' + (packs[k].bytes / 1048576).toFixed(2) + ' MB').join(', '));
console.log((DEV ? 'developer' : CHANNEL) + ' build ' + id + ': ' + inv.length + ' cached files, ' + (total / 1048576).toFixed(2) + ' MB (' + (gz / 1048576).toFixed(2) + ' MB gzip) → ' + rel(OUT));
Object.keys(groups).sort().forEach((g) => console.log('  ' + g.padEnd(8) + String(groups[g].files).padStart(4) + ' files ' + (groups[g].bytes / 1048576).toFixed(2).padStart(6) + ' MB  gzip ' + (groups[g].gzip / 1048576).toFixed(2) + ' MB'));
if (!process.argv.includes('--no-validate')) { const r = cp.spawnSync(process.execPath, [path.join(__dirname, 'validate-release.js'), OUT].concat(DEV ? ['--dev'] : []), { stdio: 'inherit' }); if (r.status) process.exit(r.status); }
