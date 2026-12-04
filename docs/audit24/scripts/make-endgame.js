// Builds the full end-game save from tests/save24.test.js (campaign complete, level 60, Mastery, Starlight, a worn
// cosmetic, Duo and Elite trial records) with the game's own rules, and writes its export file.
const { load, seeded } = require(require('path').join(__dirname, '../../../tests/harness'));
const c = load(); const A = c.A, D = A.Data, S = A.State, R = A.Rules, M = R.M21, E = R.E21, C21 = R.C21, F = A.SaveFile;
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
// endgame progress: Mastery from replays, Starlight, an advanced trial, an Elite trial, a rematch, a cosmetic
for (let i = 0; i < 6; i++) play(s, 'forgottenroad');
E.start(s, 'forgottenroad', 'duo', team(s, 2)); finish(s);
C21.startElite(s, 'heartwood', 'endure', team(s)); finish(s);
{ const m = M.rec(s); m.sl += 2000; m.earned += 2000; } // enough Starlight to buy a cosmetic (test only; kept consistent: earned >= spent)
const cos = Object.keys(D.COSMETICS).find((k) => D.COSMETICS[k].cat === 'aura' && !D.COSMETICS[k].award);
const bought = M.buy(s, cos, true);
{ const a0 = s.aminas[0], need = D.M21.wearRank.aura; if (!a0.m21 || a0.m21.r < need) a0.m21 = { r: need, x: 0, s: 0, t: Math.max((a0.m21 && a0.m21.t) || 0, 1) }; } // the rank wearing needs (test only)
const worn = M.wear(s, s.aminas[0].uid, 'aura', cos);
s.avatar.name = 'Rowan'; s.res.gold = 123456;
S.state = s; S.save(); S.load(); const f = F.exportFile(S.state); const text = f.text || f.content || f.data || (typeof f === 'string' ? f : JSON.stringify(f));
require('fs').writeFileSync(require('path').join(process.env.OUT_DIR || require('os').tmpdir(), 'endgame-save.json'), text);
const st = S.state; console.log(JSON.stringify({ bytes: text.length, aminas: st.aminas.length, lv60: st.aminas.filter((a) => a.lv === 60).length, bosses: Object.keys(st.campaign.bosses), cos: cos, worn: worn && worn.ok, elite: !!(st.e21.elite && st.e21.elite.heartwood), duo: !!(st.e21.done && st.e21.done.forgottenroad), gold: st.res.gold, rank: st.rank, ach: Object.keys(st.ach || {}).length, o19: st.o19 }));
