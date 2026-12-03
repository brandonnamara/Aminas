// Phase 24: save compatibility for the release (Node, rules level; NOT a phone). A complete end-game save (campaign
// finished, level-60 team, Resonance Mastery, Starlight, a cosmetic bought and worn, an advanced trial, an Elite trial,
// a rematch, achievements) keeps every part through: storing and loading, the save-file export and import, and the
// game's repair pass. Older schemas (1 to 5) still migrate to 6; a save from a newer game is refused and left alone.
// Run: node tests/save24.test.js
const { load, ok, done, seeded } = require('./harness');
const c = load(); const A = c.A, D = A.Data, S = A.State, R = A.Rules, M = R.M21, E = R.E21, C21 = R.C21, F = A.SaveFile;
const clone = (o) => JSON.parse(JSON.stringify(o));
const forceWin = (b) => { b.foes.forEach((f) => (f.hp = 0)); b.enemy.hp = 0; b.over = true; b.result = 'win'; return b; };
const team = (s, n) => s.aminas.slice(0, n || 3).map((a) => a.uid);
const scenes = (s) => { for (let k = 0; k < 6 && s.story.pendingScene; k++) R.sceneDone(s, s.story.pendingScene, 'seen'); };
function play(s, id) { const r0 = R.startRun(s, id, team(s), {}); if (!r0.ok) return r0; let out; do { out = R.resolveBattle(s, forceWin(R.createBattle(s, seeded(5)))); } while (out.win && !out.cleared && s.run); return out; }
const finish = (s) => { let out; while (s.run) { out = R.resolveBattle(s, forceWin(R.createBattle(s, seeded(3)))); if (!out.win) break; } return out; };

// the whole campaign, forced wins
const W = A.World, s = S.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'Rowan', look: null };
['lumifern', 'cannonis', 'emberix', 'zeep'].forEach((k) => R.addAmina(s, k, 5)); s.res.food = 500; s.rank = 25;
['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: 1, state: 'built' }); }); s.flags.r1 = s.flags.r2 = true;
for (const iid of ['starter', 'verdant', 'obsidian', 'celestial']) { for (const id of D.CAMPAIGN[iid].dungeons) { scenes(s); play(s, id); scenes(s); } const nx = D.CAMPAIGN[iid].next; if (nx && R.islandBossDefeated(s, iid) && !W.islandUnlocked(s, nx)) W.unlockByBoss(s, nx); }
scenes(s);
s.aminas.forEach((a) => { a.lv = 60; a.xp = 0; }); M.announced(s);
ok(R.C20 && M.eligible(s), 'a save with the whole campaign completed (all 40 dungeons) and Resonance Mastery open');
// endgame progress: Mastery from replays, Starlight, an advanced trial, an Elite trial, a rematch, a cosmetic
for (let i = 0; i < 6; i++) play(s, 'forgottenroad');
E.start(s, 'forgottenroad', 'duo', team(s, 2)); finish(s);
C21.startElite(s, 'heartwood', 'endure', team(s)); finish(s);
{ const m = M.rec(s); m.sl += 2000; m.earned += 2000; } // enough Starlight to buy a cosmetic (test only; kept consistent: earned >= spent)
const cos = Object.keys(D.COSMETICS).find((k) => D.COSMETICS[k].cat === 'aura' && !D.COSMETICS[k].award);
const bought = M.buy(s, cos, true);
{ const a0 = s.aminas[0], need = D.M21.wearRank.aura; if (!a0.m21 || a0.m21.r < need) a0.m21 = { r: need, x: 0, s: 0, t: Math.max((a0.m21 && a0.m21.t) || 0, 1) }; } // the rank wearing needs (test only)
const worn = M.wear(s, s.aminas[0].uid, 'aura', cos);
const parts = (st) => ({ aminas: st.aminas.map((a) => ({ uid: a.uid, sp: a.sp, lv: a.lv, gear: a.gear, m21: a.m21, cos: a.cos, moves: a.moves })), owned: st.owned, items: st.items, buildings: st.buildings, res: st.res, rank: st.rank, m21: st.m21, e21: st.e21, ach: st.ach, c20: st.c20, campaign: st.campaign, dungeon: st.dungeon, islands: st.islands, forge: st.forge, essence: st.essence, eggs: st.eggs, story: st.story && st.story.scenes, avatar: st.avatar, settings: st.settings });
const P = parts(s);
ok(P.m21 && Object.keys(P.m21.own || {}).length >= 1 && bought && bought.ok && worn && worn.ok && s.aminas[0].cos && s.aminas[0].cos.aura === cos, 'it owns and wears a Starlight cosmetic (' + cos + ')');
ok(s.aminas.some((a) => a.m21 && (a.m21.t > 0 || a.m21.r > 0)), 'its level-60 Aminas have Resonance Mastery progress');
ok(P.e21 && P.e21.done && P.e21.done.forgottenroad && P.e21.done.forgottenroad.duo, 'it has an advanced-trial record (Duo, Forgotten Road)');
ok(P.e21 && P.e21.elite && P.e21.elite.heartwood && P.e21.elite.heartwood.endure, 'it has an Elite-trial record (Endurance, Heartwood)');
ok(P.campaign && P.campaign.bosses && Object.keys(P.campaign.bosses).length === 4 && P.c20 && P.c20.done && P.c20.mastery === 'eligible', 'campaign completion is recorded (all four island bosses, the ending, Mastery open)');

// 1. store and load (localStorage). The first load may only ADD things: defaults for fields a save made this way has
// not filled in yet (empty gear slots, the default avatar look) and achievements already earned. Nothing is removed
// or changed. That loaded save is then the reference for every later step.
const losses = (a, b, p, out) => { if (a === undefined || a === null || JSON.stringify(a) === JSON.stringify(b)) return out; if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) { Object.keys(a).forEach((k) => losses(a[k], b[k], p + '.' + k, out)); return out; } if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) { a.forEach((x, i) => losses(x, b[i], p + '.' + i, out)); return out; } out.push(p); return out; };
S.state = s; S.save(); const raw = c.localStorage.getItem(D.SAVE_KEY);
ok(S.load() !== false && S.state.schema === 6, 'stored and loaded: schema 6');
const first = parts(S.state), lost = losses(P, first, 'save', []);
ok(lost.length === 0, 'nothing lost or changed by storing and loading (only defaults and earned achievements added): collection, equipment, buildings, currencies, Mastery, cosmetics, trial records, campaign' + (lost.length ? ' (changed: ' + lost.slice(0, 6).join(', ') + ')' : ''));
ok(Object.keys(first.ach || {}).length >= 5, 'achievements are recorded (' + Object.keys(first.ach || {}).length + ' earned)');
S.save(); S.load(); const after = parts(S.state);
const diff = Object.keys(first).filter((k) => JSON.stringify(first[k]) !== JSON.stringify(after[k]));
ok(diff.length === 0, 'a second store and load changes nothing at all' + (diff.length ? ' (changed: ' + diff.join(', ') + ')' : ''));
const rep = clone(S.state); M.repair(rep); E.repair(rep); C21.repair(rep);
const d2 = Object.keys(first).filter((k) => JSON.stringify(first[k]) !== JSON.stringify(parts(rep)[k]));
ok(d2.length === 0, 'the repair pass changes nothing in a valid end-game save' + (d2.length ? ' (changed: ' + d2.join(', ') + ')' : ''));

// 2. export to a save file and import it (how a save moves from the testing app to the production app)
const file = F.exportFile(S.state); const text = file.text || file.content || file.data || (typeof file === 'string' ? file : JSON.stringify(file));
const parsed = F.parse(text);
ok(parsed && parsed.ok !== false && parsed.st, 'the save exports to a file that parses back (' + (file.name || F.fileName(S.state)) + ')');
const env = JSON.parse(text);
ok(env.game === 'Aminas: Light & Shadow' && env.schema === 6 && typeof env.gameVersion === 'string', 'the file names the game, the schema (6) and the game version (' + env.gameVersion + ')');
const fresh = load(); fresh.A.State.state = fresh.A.State.newGame(); const imp = fresh.A.SaveFile.apply(fresh.A.SaveFile.parse(text));
const got = parts(fresh.A.State.state);
const d3 = Object.keys(first).filter((k) => JSON.stringify(first[k]) !== JSON.stringify(got[k]));
ok(imp && imp.ok !== false && d3.length === 0, 'imported into a fresh copy of the game (as on a new address): everything identical' + (d3.length ? ' (changed: ' + d3.join(', ') + ')' : ''));
ok(!!fresh.localStorage.getItem(fresh.A.Data.SAVE_KEY), 'the imported save is stored');

// 3. older schemas still migrate; a newer save is refused and not overwritten
const v01 = { schema: 1, phase: 'play', starter: 'lumifern', introDone: true, res: { gold: 50, food: 20, gems: 1 }, rank: 2, rankXp: 0, aminas: [{ uid: 1, sp: 'lumifern', lv: 4, xp: 0, hp: 30 }], nextUid: 2, flags: {}, struct: { hollow: true } };
let m1 = null; try { m1 = S.migrate ? S.migrate(clone(v01)) : null; } catch (e) { m1 = { err: e.message }; }
const h1 = S.hydrate(clone(v01));
ok(h1 && h1.from === 1 && h1.st.schema === 6 && h1.st.aminas[0].lv === 4, 'a v0.1 save (schema 1) still migrates through every step to schema 6');
const newer = JSON.parse(raw); newer.schema = 7; let refused = false; try { S.hydrate(clone(newer)); } catch (e) { refused = /newer version/.test(e.message); }
ok(refused, 'a save from a newer game (schema 7) is refused, never downgraded');
const e7 = JSON.parse(text); e7.save.schema = 7; delete e7.checksum; const p7 = F.parse(JSON.stringify(e7));
ok(p7 && p7.ok === false && p7.reason === 'newer-schema', 'importing a save file from a newer game is refused (' + (p7 && p7.reason) + ')');
done('save 24');
