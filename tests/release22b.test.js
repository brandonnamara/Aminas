// Phase 22B, at file and rule level (Node, no browser): quality packs and release channels in the build, the service
// worker's rules, the Vercel settings, the device-clock protection, the daily gem exchange across clock changes, and a
// save from a newer version. Run: node tests/release22b.test.js
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const { load, ok, done } = require('./harness');
const ROOT = path.join(__dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'aminas22b-'));
const run = (args) => cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js')].concat(args), { encoding: 'utf8' });
const rd = (d, p) => fs.readFileSync(path.join(d, p), 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

/* ---- the build: packs, channels, versions ---- */
const REL = path.join(TMP, 'rel'), DEVB = path.join(TMP, 'dev');
const r1 = run(['--out', REL]), r2 = run(['--dev', '--out', DEVB]);
ok(r1.status === 0 && r2.status === 0, 'release and developer builds are made and validated' + (r1.status || r2.status ? ': ' + (r1.stdout + r1.stderr + r2.stdout + r2.stderr).slice(-600) : ''));
const inv = JSON.parse(rd(REL, 'asset-inventory.json')), invD = JSON.parse(rd(DEVB, 'asset-inventory.json'));
const glb = inv.assets.filter((a) => /\.glb$/.test(a.path));
ok(glb.length > 0 && glb.every((a) => a.pack === (/-lite\.glb$/.test(a.path) ? 'lite' : /-saver\.glb$/.test(a.path) ? 'saver' : 'full')) && inv.assets.filter((a) => !/\.glb$/.test(a.path)).every((a) => a.pack === 'core'),
  'every model is in its detail pack (full, lite, saver); everything else is core');
const MB = (n) => (n / 1048576).toFixed(2) + ' MB';
console.log('  info  core ' + inv.core.files + ' files ' + MB(inv.core.bytes) + ' · lite ' + MB(inv.packs.lite.bytes) + ' · saver ' + MB(inv.packs.saver.bytes) + ' · full ' + MB(inv.packs.full.bytes) + ' · all ' + MB(inv.bytes) + ' (gzip ' + MB(inv.gzipBytes) + ')');
ok(inv.core.bytes + inv.packs.lite.bytes < inv.bytes * 0.6, 'a phone downloads the core and Standard detail only: ' + MB(inv.core.bytes + inv.packs.lite.bytes) + ' of ' + MB(inv.bytes));
const bi = (d) => { const s = rd(d, 'build-info.js'); return JSON.parse(s.slice(s.indexOf('=') + 1, s.indexOf(';\n'))); };
const B = bi(REL), BD = bi(DEVB);
ok(B.channel === 'test' && BD.channel === 'dev' && B.dev === false && BD.dev === true, 'channels: a release build is "test" by default, a developer build "dev"');
ok(B.schema === 6 && /^\d+\.\d+\.\d+(-[a-z0-9.]+)?$/.test(B.version) && B.packs && B.packs.lite && B.packs.full && B.packs.saver, 'build-info carries the save schema (' + B.schema + '), the version (' + B.version + ') and the packs');
const rc = run(['--out', path.join(TMP, 'rc'), '--channel', 'rc']), prod = run(['--out', path.join(TMP, 'prod'), '--channel', 'prod']), bad = run(['--out', path.join(TMP, 'x'), '--channel', 'beta']);
ok(rc.status === 2 && prod.status === 2 && bad.status !== 0, 'a release candidate or production build is refused without --approved; an unknown channel is refused');
const rcA = run(['--out', path.join(TMP, 'rcA'), '--channel', 'rc', '--approved', '--rc', '1']); // Phase 24: an rc build also names its number
ok(rcA.status === 0 && bi(path.join(TMP, 'rcA')).channel === 'rc' && bi(path.join(TMP, 'rcA')).id !== B.id, 'with --approved a release candidate is built, with its own build id');
const s1 = run(['--out', path.join(TMP, 's1'), '--salt', 'x']);
ok(s1.status === 0 && bi(path.join(TMP, 's1')).id !== B.id, '--salt makes a second build of the same code (for update tests) with a new id');

/* ---- the service worker ---- */
const sw = rd(REL, 'sw.js'), swc = strip(sw);
ok(!/__(BUILD|SCHEMA|ASSETS|CORE_FILES|CORE_BYTES|PACKS)__/.test(sw) && sw.includes("const BUILD = '" + B.id + "'") && sw.includes('SCHEMA = 6'), 'sw.js has every placeholder filled: this build, its schema, its files and packs');
ok(!/clients\.claim\(/.test(swc) && !/skipWaiting\(\)/.test(swc.replace(/activate-now[\s\S]*?skipWaiting\(\)/, '')), 'sw.js never claims open pages and calls skipWaiting only when the player asks (activate-now)');
ok(/matchAll\(\{ type: 'window'/.test(swc) && /activate-refused/.test(swc) && /windows/.test(swc), 'activate-now is refused while more than one game window is open');
ok(/n\.startsWith\(APP\) && !n\.startsWith\(PACK\)|!n\.startsWith\(APP\) && !n\.startsWith\(PACK\)/.test(swc) && /keep\.has\(b\)/.test(swc), 'on activation only the game\'s own app and pack caches of other builds are removed; the previous build is kept');
ok(/for \(const n of added\) await caches\.delete\(n\)/.test(swc) && /x-aminas-sha256/.test(swc) && /cache: 'reload'/.test(swc), 'a failed preparation deletes what it added; every file is checked by SHA-256 and fetched past the HTTP cache');
ok(/servingBuild/.test(swc) && /schema/.test(swc), 'if this build\'s files are damaged, the previous build serves only when its save schema is the same');
ok(!/localStorage|indexedDB/.test(swc), 'sw.js never touches player saves');

/* ---- Vercel ---- */
const vj = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const hdr = (src) => (vj.headers.find((h) => h.source === src) || { headers: [] }).headers.reduce((o, h) => ((o[h.key.toLowerCase()] = h.value), o), {});
ok(vj.buildCommand === 'node tools/build-release.js --channel test' && vj.outputDirectory === 'dist' && vj.framework === null, 'vercel.json: builds the test channel into dist, no framework');
ok(/no-cache/.test(hdr('/sw.js')['cache-control'] || '') && /no-cache/.test(hdr('/(index.html|build-info.js|asset-inventory.json)')['cache-control'] || '') && /no-cache/.test(hdr('/')['cache-control'] || '') && /noindex/.test(hdr('/(.*)')['x-robots-tag'] || ''), 'vercel.json: sw.js and index.html are never cached by the browser; nothing is indexed');
ok(/model\/gltf-binary/.test(hdr('/assets/models/(.*).glb')['content-type'] || '') && /manifest\+json/.test(JSON.stringify(vj)), 'vercel.json: models and the manifest are served with their proper types');

/* ---- rules: the clock, the daily exchange, newer saves ---- */
const c = load(), A = c.A, R = A.Rules, S = A.State, W = A.World, C = A.Clock;
ok(!!C && R.now() > 0 && Math.abs(R.now() - Date.now()) < 5000, 'the game\'s clock follows the device clock normally');
const st = S.newGame(); st.phase = 'play'; st.starter = 'lumifern'; R.addAmina(st, 'lumifern', 5); Object.keys(st.res).forEach((k) => (st.res[k] = 1e6)); st.struct.hollow = true; st.rank = 5; S.state = st;
const iid = st.currentIsland; let hab = null;
const type = 'farm';   // produces on its own (habitats produce per resident)
for (let y = 0; y < 40 && !hab; y++) for (let x = 0; x < 40 && !hab; x++) { const q = W.canPlace(st, iid, type, x, y, 0); if (q && (q === true || q.ok)) { const r = W.buildNew(st, iid, type, x, y, 0); if (r && r.ok) hab = Object.values(st.buildings).find((b) => b.type === type); } }
ok(!!hab, 'a farm to test production with');
const real = Date.now(); let dev = real; C.device = () => dev;
hab.state = 'built'; hab.level = 1; hab.last = real; hab.stock = 0; S.save(); ok(W.perMin(st, hab) > 0, 'it produces (' + W.perMin(st, hab) + ' a minute)');
const take = () => { W.tickProduction(st, R.now()); const n = W.stock(st, hab.id); if (n) W.collect(st, hab.id); return n; };
dev = real + 5 * 3600e3; const p1 = take();
dev = real + 60e3; const held = R.now() === real + 5 * 3600e3, p2 = take();
dev = real + 5 * 3600e3; const p3 = take();
ok(p1 > 0 && held && p2 === 0 && p3 === 0, 'clock forward five hours: production pays (' + p1 + '); set back, the game holds at the latest time seen; forward again pays nothing twice');
ok(C.held === 0 && st.clock.back >= 1, 'once the device catches up the clock is no longer held; the save notes the clock went back (' + st.clock.back + ')');
dev = real + 5 * 3600e3 - 80 * 3600e3; const corr = R.now() === dev;
ok(corr && st.clock.fixed >= 1 && C.held === 0, 'a device clock more than 72 hours behind is a real correction: the game follows it again');
dev = real + 5 * 3600e3 + 90e3; const p4 = take();
ok(p4 >= 0 && hab.last <= dev, 'after a correction production carries on normally');
// the daily gem exchange
dev = real; st.clock.hw = 0; C.mem = 0; const Es = R.Essence; st.essEx = null; const left0 = Es.exchangeLeft(st); Es.exchange(st, 'light', left0);
ok(left0 > 0 && Es.exchangeLeft(st) === 0, 'the daily gem exchange is used up (' + left0 + ' gems)');
dev = real - 4 * 864e5; R.now();
ok(Es.exchangeLeft(st) === 0, 'setting the clock back days (accepted as a correction) does not give the exchange back');
dev = real + 864e5; ok(Es.exchangeLeft(st) === left0, 'the next day it is available again');
const legacy = { day: '2020-1-1', gems: 30 }; st.essEx = legacy; ok(Es.exchangeLeft(st) === left0, 'a record from before 22B (no day number) still resets on a new day');
// newer saves
C.device = () => Date.now(); const K = A.Data.SAVE_KEY, LS = c.localStorage;
S.state = st; st.clock.hw = 0; S.save(); const mine = LS.getItem(K);
const newer = JSON.parse(mine); newer.schema = S.SCHEMA + 1; newer.futureThing = { x: 1 }; const nraw = JSON.stringify(newer); LS.setItem(K, nraw); const bak = LS.getItem(K + '-backup');
const lr = S.load();
ok(lr === false && S.blockedBy === S.SCHEMA + 1 && S.status.lastError === 'newer-save', 'a save from a newer version is not loaded and is reported as newer, not damaged');
ok(S.save() === false && LS.getItem(K) === nraw && LS.getItem(K + '-backup') === bak && LS.getItem(K + '-corrupt') == null, 'nothing is saved over it, it is not moved aside, the backup is untouched');
LS.setItem(K, mine); ok(S.load() !== false && !S.blockedBy, 'a save of this version loads normally again');
fs.rmSync(TMP, { recursive: true, force: true });
done('release 22B');
