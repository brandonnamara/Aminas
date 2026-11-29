// Aminas: Light & Shadow — release build (Phase 22A). One command, no manual assembly:
//   node tools/build-release.js            → dist/  (release: D.DEV_TOOLS = false, developer-only files left out)
//   node tools/build-release.js --dev      → dist-dev/ (developer build with the same service worker, for testing)
//   options: --out DIR (another folder), --no-validate
// Steps: collect every file the game loads (the page's scripts and styles, the 3D module graph followed through its
// static and dynamic imports, the vendored three.js, portraits, models, icons, manifest), copy them, switch the release
// configuration, hash every file (SHA-256), derive the build id from those hashes, and write:
//   dist/build-info.js         window.AMINAS_BUILD = { id, files, bytes, dev }
//   dist/asset-inventory.json  every cached file: path, sha256, bytes, gzip bytes, group
//   dist/sw.js                 the service worker (tools/sw-template.js) with this build's inventory inlined
// Then run node tools/validate-release.js dist (the build runs it automatically and fails if it fails).
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), DEV = process.argv.includes('--dev');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const OUT = arg('--out') ? path.resolve(arg('--out')) : path.join(ROOT, DEV ? 'dist-dev' : 'dist');
const SALT = arg('--salt') || '';   // tests only: makes an otherwise identical build with a different id (an "update")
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
  if (p === 'src/data.js' && !DEV) { const s = buf.toString('utf8'); if (!/D\.DEV_TOOLS = true;/.test(s)) throw new Error('data.js: DEV_TOOLS switch not found'); buf = Buffer.from(s.replace('D.DEV_TOOLS = true;', 'D.DEV_TOOLS = false;')); }
  write(p, buf);
}

// 5. inventory and build id (the id is the hash of every path and file hash: any change makes a new build)
const inv = [...files.keys()].sort().map((p) => { const buf = fs.readFileSync(path.join(OUT, p)); return { path: p, sha256: crypto.createHash('sha256').update(buf).digest('hex'), bytes: buf.length, gzip: zlib.gzipSync(buf, { level: 9 }).length, group: files.get(p) }; });
// index.html and build-info.js are part of the build too: write them, then hash them with the rest
const pre = crypto.createHash('sha256').update(inv.map((a) => a.path + ':' + a.sha256).join('\n') + html + (DEV ? 'dev' : 'rel') + SALT).digest('hex').slice(0, 12);
const id = (DEV ? 'dev-' : '') + pre;
html = html.replace('<script src="src/data.js"></script>', '<script src="build-info.js"></script>\n  <script src="src/data.js"></script>');
if (!/build-info\.js/.test(html)) throw new Error('index.html: could not insert build-info.js before src/data.js');
const extra = [['index.html', Buffer.from(html), 'app']];
const bytes = inv.reduce((n, a) => n + a.bytes, 0);
extra.push(['build-info.js', Buffer.from('/* generated by tools/build-release.js */\nwindow.AMINAS_BUILD = ' + JSON.stringify({ id, files: inv.length + 2, bytes, dev: DEV }) + ';\n' + (SALT ? '/* ' + SALT + ' */\n' : '')), 'app']);
for (const [p, buf, g] of extra) { write(p, buf); inv.push({ path: p, sha256: crypto.createHash('sha256').update(buf).digest('hex'), bytes: buf.length, gzip: zlib.gzipSync(buf, { level: 9 }).length, group: g }); }
inv.sort((a, b) => (a.path < b.path ? -1 : 1));
const total = inv.reduce((n, a) => n + a.bytes, 0), gz = inv.reduce((n, a) => n + a.gzip, 0);
fs.writeFileSync(path.join(OUT, 'asset-inventory.json'), JSON.stringify({ build: id, dev: DEV, files: inv.length, bytes: total, gzipBytes: gz, threejs: '0.170.0', assets: inv }, null, 1));
const sw = fs.readFileSync(path.join(__dirname, 'sw-template.js'), 'utf8').replace(/__BUILD__/g, id).replace('__FILES__', inv.length).replace('__BYTES__', total)
  .replace('__ASSETS__', JSON.stringify(inv.map((a) => [a.path, a.sha256, a.bytes])));
fs.writeFileSync(path.join(OUT, 'sw.js'), sw);

const groups = {}; inv.forEach((a) => { const g = (groups[a.group] = groups[a.group] || { files: 0, bytes: 0, gzip: 0 }); g.files++; g.bytes += a.bytes; g.gzip += a.gzip; });
console.log((DEV ? 'developer' : 'release') + ' build ' + id + ': ' + inv.length + ' cached files, ' + (total / 1048576).toFixed(2) + ' MB (' + (gz / 1048576).toFixed(2) + ' MB gzip) → ' + rel(OUT));
Object.keys(groups).sort().forEach((g) => console.log('  ' + g.padEnd(8) + String(groups[g].files).padStart(4) + ' files ' + (groups[g].bytes / 1048576).toFixed(2).padStart(6) + ' MB  gzip ' + (groups[g].gzip / 1048576).toFixed(2) + ' MB'));
if (!process.argv.includes('--no-validate')) { const r = cp.spawnSync(process.execPath, [path.join(__dirname, 'validate-release.js'), OUT].concat(DEV ? ['--dev'] : []), { stdio: 'inherit' }); if (r.status) process.exit(r.status); }
