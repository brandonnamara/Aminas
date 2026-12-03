// Phase 23B, on the exact generated release output (Node, no browser): the approved building models are in the
// release and in the right offline packs, byte for byte the files the game names; the output carries the Build Mode
// and moving-resolution changes; the 2D drawings remain only as the 2D island's fallback; the save schema and version
// are unchanged, so existing installs take this as a normal update. Run: node tests/release23b.test.js
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os'), crypto = require('crypto');
const { load, ok, done } = require('./harness');
const ROOT = path.join(__dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'aminas23b-'));
const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js'), '--out', TMP], { encoding: 'utf8' });
ok(r.status === 0 && /valid/.test(r.stdout), 'the release build is made and passes validation' + (r.status ? ': ' + (r.stdout + r.stderr).slice(-400) : ''));
const inv = JSON.parse(fs.readFileSync(path.join(TMP, 'asset-inventory.json'))), byPath = new Map(inv.assets.map((a) => [a.path, a]));
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

// every file each building model slot names (full, lite, saver) is shipped, in its pack, identical to the source
const c = load(['model-slots.js']), M = c.A.Data.BUILDING_MODELS;
const want = []; Object.keys(M).forEach((t) => [['url', 'full'], ['lite', 'lite'], ['saver', 'saver']].forEach(([k, pack]) => { if (M[t] && M[t][k]) want.push({ t, file: M[t][k], pack }); }));
const miss = want.filter((w) => { const a = byPath.get(w.file); return !a || a.pack !== w.pack || a.sha256 !== sha(path.join(ROOT, w.file)) || a.sha256 !== sha(path.join(TMP, w.file)); });
ok(want.length === 9 && miss.length === 0, 'the 9 approved model files (Hatchery, Berry Farm, Fire habitat at High, Balanced and Battery saver) are in the release, in the full, lite and saver packs, identical to the source' + (miss.length ? ': ' + JSON.stringify(miss) : ''));
const glbs = inv.assets.filter((a) => /\.glb$/.test(a.path)).map((a) => a.path).sort();
ok(glbs.length === 9 && glbs.every((p) => want.some((w) => w.file === p)), 'no other model file is shipped (no retired or prototype model can be picked up)');
ok(!inv.assets.some((a) => /^godot\/|^assets\/library\//.test(a.path)), 'the old Godot prototype assets and the reference voxel library are not in the release');

// the code the release carries
const rd = (p) => fs.readFileSync(path.join(TMP, p), 'utf8');
const world = rd('src/ui-world.js'), vox = rd('src/vox-island.js'), i3 = rd('src/3d/island3d.js'), hs = rd('src/3d/hideseek3d.js');
ok(/A\.VoxIsland\.thumb\(b\)/.test(world) && /UI\.thumb2d = function/.test(world) && /V\.ghost\(\{ type: b\.type/.test(world), 'Build Mode: catalogue pictures and the ghost come from the 3D island; the 2D drawing is the fallback (UI.thumb2d)');
ok(/V\.thumb = function/.test(vox) && /V\.ghost = function/.test(vox) && /function setGhost/.test(i3) && /function renderThumbs/.test(i3), 'the island renders the ghost and the pictures from its own models');
ok(/function moveFrame/.test(i3) && /movePr = \(\) => Math\.max\(1, Math\.round\(basePr\(\) \* 0\.7/.test(i3), 'the adaptive resolution while the camera moves is in the output');
ok(/import \* as MS from '\.\/modelslots\.js'/.test(hs) && /export function preload/.test(hs), 'Hide and Seek draws the imported building models too');
ok(byPath.has('src/3d/modelslots.js') && byPath.has('src/model-slots.js') && byPath.get('src/3d/island3d.js').pack === 'core', 'the model loader and slots ship in the core pack');

// a normal update: same schema and version as 23A, so an installed 23A copy updates in place and keeps its save
const bi = (() => { const s = rd('build-info.js'); return JSON.parse(s.slice(s.indexOf('=') + 1, s.indexOf(';\n'))); })();
ok(bi.schema === 6 && bi.version === '1.0.0-dev' && bi.channel === 'test' && bi.dev === false, 'save schema 6 as in Phase 23A; version 1.0.0-dev (Phase 24: the development identifier of 1.0.0, was 0.7.0-dev); channel test; not a developer build');
const c2 = load(), S = c2.A.State; const s = S.newGame(); s.phase = 'play'; s.starter = 'lumifern'; c2.A.Rules.addAmina(s, 'lumifern', 12); s.struct.hollow = true; s.buildings.hollow.state = 'built'; s.res.gold = 5000;
const W = c2.A.World, sp = W.findSpot(s, 'starter', 'farm', 1), bn = W.buildNew(s, 'starter', 'farm', sp[0], sp[1], 1), id = bn.id || (bn.building && bn.building.id);
S.state = s; S.save(); const before = JSON.parse(c2.localStorage.getItem(c2.A.Data.SAVE_KEY)).buildings[id]; const lr = S.load();
const after = S.state.buildings[id];
ok(lr !== false && after && after.type === 'farm' && after.x === before.x && after.y === before.y && after.rot === 1 && after.level === before.level && after.state === before.state, 'a saved Berry Farm (id, place, rotation, level, state) loads unchanged');
fs.rmSync(TMP, { recursive: true, force: true });
done('release 23B');
