// Phase 23A, on the exact generated release output (Node, no browser): the build is reproducible, validated, carries
// the Phase 23A background-work changes, keeps the save schema and version of Phase 22B, ships no developer tools,
// and is not minified (the minification trial was not adopted; see docs/PHASE23A.md). Run: node tests/release23a.test.js
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os'), crypto = require('crypto');
const { load, ok, done } = require('./harness');
const ROOT = path.join(__dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'aminas23a-'));
const run = (args) => cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js')].concat(args), { encoding: 'utf8' });
const A1 = path.join(TMP, 'a'), A2 = path.join(TMP, 'b');
const r1 = run(['--out', A1]), r2 = run(['--out', A2]);
ok(r1.status === 0 && r2.status === 0 && /valid/.test(r1.stdout), 'two release builds are made and pass validation' + (r1.status ? ': ' + (r1.stdout + r1.stderr).slice(-400) : ''));
const inv1 = JSON.parse(fs.readFileSync(path.join(A1, 'asset-inventory.json'))), inv2 = JSON.parse(fs.readFileSync(path.join(A2, 'asset-inventory.json')));
ok(inv1.build === inv2.build && JSON.stringify(inv1.assets) === JSON.stringify(inv2.assets), 'the build is reproducible: the same source gives the same build id and the same files (' + inv1.build + ')');
let bad = 0; for (const a of inv1.assets) { const b = fs.readFileSync(path.join(A1, a.path)); if (crypto.createHash('sha256').update(b).digest('hex') !== a.sha256 || b.length !== a.bytes) bad++; }
ok(bad === 0, 'every file of the generated output matches its SHA-256 and size in the inventory (' + inv1.assets.length + ' files)');
const bi = (() => { const s = fs.readFileSync(path.join(A1, 'build-info.js'), 'utf8'); return JSON.parse(s.slice(s.indexOf('=') + 1, s.indexOf(';\n'))); })();
ok(bi.schema === 6 && bi.version === '1.0.0-dev' && bi.channel === 'test' && bi.dev === false, 'save schema 6 as in Phase 22B; version 1.0.0-dev (Phase 24: the development identifier of 1.0.0, was 0.7.0-dev); channel test; not a developer build');
const data = fs.readFileSync(path.join(A1, 'src/data.js'), 'utf8');
ok(/DEV_TOOLS\s*=\s*false/.test(data) && !fs.existsSync(path.join(A1, 'src/bench.js')) && !fs.existsSync(path.join(A1, 'src/voxel-proto15.js')) && !fs.existsSync(path.join(A1, 'tests')) && !fs.existsSync(path.join(A1, 'tools')) && !fs.existsSync(path.join(A1, 'docs')) && !fs.existsSync(path.join(A1, 'vercel.json')),
  'developer tools are off; benchmark, prototype roster, tests, tools, docs and the Vercel settings are not in the output');
ok(fs.existsSync(path.join(A1, 'src/vendor/three-0.170.0/LICENSE')) && /MIT/.test(fs.readFileSync(path.join(A1, 'src/vendor/three-0.170.0/LICENSE'), 'utf8')), 'the three.js MIT licence is included');
const world = fs.readFileSync(path.join(A1, 'src/ui-world.js'), 'utf8'), v07 = fs.readFileSync(path.join(A1, 'src/ui-v07.js'), 'utf8');
ok(/!UI\.dragging && !document\.hidden\) \{ W\.tickProduction/.test(world) && /if \(document\.hidden\) \{ UI\.selLast = Date\.now\(\); return; \}/.test(v07), 'the output carries the Phase 23A changes: the production refresh and the companion carousel wait while the page is hidden');
const js = inv1.assets.filter((a) => /^src\/.*\.js$/.test(a.path) && !/vendor/.test(a.path));
ok(js.every((a) => /\n/.test(fs.readFileSync(path.join(A1, a.path), 'utf8').slice(0, 2000))), 'the game\'s code is shipped unminified (readable on device), as decided after the minification trial');
const man = JSON.parse(fs.readFileSync(path.join(A1, 'manifest.webmanifest'), 'utf8'));
ok(man.display === 'standalone' && man.orientation === 'landscape' && man.icons.every((i) => fs.existsSync(path.join(A1, i.src.replace(/^\.?\//, '')))), 'the manifest is valid and every icon it names is in the output');
// a Phase 22B save loads unchanged in this code (the schema has not changed)
const c = load(), S = c.A.State; const s = S.newGame(); s.phase = 'play'; s.starter = 'lumifern'; c.A.Rules.addAmina(s, 'lumifern', 12); S.state = s; S.save(); const raw = c.localStorage.getItem(c.A.Data.SAVE_KEY);
const s22 = JSON.parse(raw); delete s22.clock; c.localStorage.setItem(c.A.Data.SAVE_KEY, JSON.stringify(s22)); const lr = S.load();
ok(lr !== false && S.state.schema === 6 && S.state.aminas.length === 1 && S.state.aminas[0].sp === 'lumifern', 'a save in the Phase 22B format loads in Phase 23A without a migration');
fs.rmSync(TMP, { recursive: true, force: true });
done('release 23A');
