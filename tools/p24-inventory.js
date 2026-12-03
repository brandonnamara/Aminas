// Phase 24: the release-scope inventory, counted from the game's own data and rules (Node; no game code changed).
// node tools/p24-inventory.js [--out file.json]
const { load } = require('../tests/harness'); const path = require('path'), fs = require('fs');
const c = load(); const A = c.A, D = A.Data, R = A.Rules;
const out = {};
const dk = Object.keys(D.DUNGEONS), camp = dk.filter((k) => D.DUNGEONS[k].playable !== false);
out.islands = Object.keys(D.ISLANDS).map((k) => ({ id: k, name: D.ISLANDS[k].name, dungeons: dk.filter((d) => D.DUNGEONS[d].island === k).length }));
out.dungeons = { total: dk.length, playable: camp.length, perIsland: D.DUNGEONS_PER_ISLAND, battlesPerDungeon: D.BATTLES_PER_DUNGEON };
out.battles = dk.reduce((n, k) => n + (D.DUNGEONS[k].battles || []).length, 0);
const sp = Object.keys(D.SPECIES); out.speciesDefined = sp.length;
out.speciesLegacy = Object.keys(D.LEGACY || {}).length;
out.lines = Object.keys(D.LINES || {}).length;
out.speciesObtainable = sp.filter((k) => R.obtainable(k)).length;
out.codexTotal = R.Codex && R.Codex.counts ? R.Codex.counts(A.State.newGame()).total : null;
out.speciesByObtain = (() => { const r = {}; sp.forEach((k) => { const s = D.SPECIES[k]; const key = s.obtain || s.how || (s.legendary ? 'legendary' : 'normal'); r[key] = (r[key] || 0) + 1; }); return r; })();
out.e21 = D.E21 ? Object.keys(D.E21) : null; out.c21 = D.C21 ? Object.keys(D.C21) : null; out.m21 = D.M21 ? Object.keys(D.M21) : null;
out.advancedTrials = { kinds: Object.keys(D.E21.trials), perDungeon: Object.keys(D.E21.trials).length, total: Object.keys(D.E21.trials).length * dk.length };
out.rematches = D.E21.rematch ? (Array.isArray(D.E21.rematch) ? D.E21.rematch.length : Object.keys(D.E21.rematch).length) : null;
out.rematchBosses = D.E21.rematch.map((x) => x.d);
out.eliteTrials = { dungeons: D.C21.elite.dungeons, kinds: ['duo', 'endure', 'tactic'].filter((k) => R.C21.isElite && D.E21.trials[k]), total: D.C21.elite.dungeons.length * 3, level: D.C21.elite.lv };
out.ascended = { bosses: Object.keys(D.C21.asc || {}), total: Object.keys(D.C21.asc || {}).length };
out.mastery = { ranks: D.M21.ranks, resonanceStarXp: D.M21.starCost, starlightPerStar: D.M21.slStar };
out.achievements = D.ACHIEVEMENTS.length;
out.modes = { explorationAreas: Object.keys(D.AREAS).length, survival: !!D.SURVIVAL && !!R.Survival, islandDefence: !!D.PVP && !!R.PvP, hideAndSeek: !!D.HIDESEEK && !!R.HideSeek, breeding: !!D.BREED && !!R.Hatch, forge: !!D.FORGE && !!R.Forge, gearTiers: Object.keys(D.GEAR_TIERS).length, campaignEnding: typeof R.C20.complete === 'function', masteryAfterCampaign: typeof R.C20.masteryEligible === 'function', levelCap: D.MAX_LEVEL };
out.cosmetics = (() => { const r = {}; Object.values(D.COSMETICS).forEach((x) => { r[x.cat] = (r[x.cat] || 0) + 1; }); return { total: Object.keys(D.COSMETICS).length, byCat: r }; })();
out.buildings = Object.keys(D.BUILDINGS).length;
if (process.argv.includes('--out')) fs.writeFileSync(path.resolve(process.argv[process.argv.indexOf('--out') + 1]), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
