// Phase 20D: why do rarely-fed players need replays on the Celestial Crown? Rule-level simulation on the real game data
// (working tree), using the 20C campaign agent. Not real gameplay, not an iPhone.
// For the rarely-fed arrival saves it measures: the level gap to each dungeon's recommendation, unspent food, owned and
// worn gear, where each loss happened (battle number, foe, element matchup), and campaign variants that each change ONE
// thing: (a) as 20C; (b) wears the free first-clear gear it already owns; (c) one feeding of half its saved food on
// arrival; (d) both; (e) retries without replaying an earlier dungeon (is grinding compulsory, or just quicker?).
// Run: node tools/p20d-rarely.js [out.json]   Env: SEEDS=11,22
process.env.P20C_LIB = '1'; process.env.P17B_LIB = '1';
const fs = require('fs'), path = require('path');
const S = require('./p20c-sim.js'), { g, D, R, A, W, IDS, TRIO, seeded, mean } = S;
const SEEDS = (process.env.SEEDS || '11,22').split(',').map(Number);
const OUT = process.argv[2] || path.join(__dirname, '..', 'docs', 'audit20d', 'rarely.json');
const B = g.B;
// wear the best owned item in every slot for every member (the 20C sim passed it.uid; items have iid, so no gear was worn)
const wearAll = (st, uids) => { const used = new Set(); uids.forEach((u) => ['weapon', 'armour', 'charm'].forEach((slot) => {
  const cand = R.items(st).filter((it) => D.ITEMS[it.id] && D.ITEMS[it.id].slot === slot && !used.has(it.iid)).map((it) => ({ it, sc: Object.values(D.ITEMS[it.id].bonus || {}).reduce((a, b) => a + b, 0) })).sort((a, b) => b.sc - a.sc)[0];
  if (cand && R.equip(st, u, cand.it.iid).ok) used.add(cand.it.iid); })); return used.size; };
const feedHalfOnce = (st, uids) => { let budget = Math.floor(st.res.food / 2), n = 0; while (budget >= D.SNACKS.feast.food) { const low = uids.map((u) => R.inst(st, u)).sort((a, b) => a.lv - b.lv)[0]; if (low.lv >= R.levelCap(st)) break; const r = R.feed(st, low.uid, 'feast'); if (!r || !r.ok) break; budget -= D.SNACKS.feast.food; n++; } return n; };
// a campaign over the ten dungeons that records every lost battle
function island(save, v) {
  const st = JSON.parse(JSON.stringify(save.st)), rng = seeded(save.seed * 7 + 1); R.rng = rng; const uids = save.uids;
  let worn = 0, fed = 0; if (v.gear) worn = wearAll(st, uids); if (v.feed) fed = feedHalfOnce(st, uids);
  const evolve = () => uids.forEach((u) => { while (R.evoCheck(st, u).ok) R.evolve(st, u); });
  const lostAt = [], per = []; let battles = 0, turns = 0, losses = 0, grinds = 0, last = null;
  const play = (id, from) => { const sr = R.startRun(st, id, uids, { from }); if (!sr || sr.ok === false) return { win: false, refused: true }; let out; do { const idx = st.run.battle, b = R.createBattle(st, rng); const r = g.fight(b, 'tactical'); battles++; turns += r.turns; out = R.resolveBattle(st, b);
      if (!out.win) { const sp = D.DUNGEONS[id].battles[idx]; lostAt.push({ id, battle: idx + 1, boss: !!sp.boss, foe: sp.stages ? 'The Two Keys' : (sp.title || D.SPECIES[sp.sp].name), el: D.SPECIES[(sp.stages ? sp.stages[0] : sp).sp].el, lv: mean(uids.map((u) => R.inst(st, u).lv)) }); } } while (out.win && !out.cleared && st.run); return out; };
  IDS.forEach((id) => { const arrive = +mean(uids.map((u) => R.inst(st, u).lv)).toFixed(1); let fails = 0, guard = 0; const l0 = losses, g0 = grinds;
    while (!R.dungeonCleared(st, id) && guard++ < 300) { const out = play(id); if (out.refused) break; if (!out.win) { losses++; fails++; } evolve(); if (fails >= 2 && last && !v.noGrind) { play(last, 0); grinds++; evolve(); fails = 0; } }
    per.push({ id, rec: D.DUNGEONS[id].recommended, arrive, gap: +(D.DUNGEONS[id].recommended - arrive).toFixed(1), losses: losses - l0, grinds: grinds - g0 }); last = id; });
  return { worn, fed, losses, grinds, minutes: Math.round(turns * 4.5 / 60), end: +mean(uids.map((u) => R.inst(st, u).lv)).toFixed(1), per, lostAt, all: per.every((p) => R.dungeonCleared(st, p.id)) };
}
const out = { note: 'Phase 20D rarely-fed investigation (tools/p20d-rarely.js). Rule-level simulation with the 17C/20C agent; not real gameplay.', seeds: SEEDS, saves: [], variants: {} };
const saves = SEEDS.map((sd) => S.arrivalSave(S.PROFILES.rarelyFed, sd)), fedSaves = SEEDS.map((sd) => S.arrivalSave(S.PROFILES.fedRegularly, sd));
saves.forEach((s, i) => { const st = s.st, f = fedSaves[i].st; out.saves.push({ seed: s.seed, arrive: s.arrive, food: st.res.food, items: R.items(st).map((x) => x.id), worn: s.uids.map((u) => Object.values(R.gearOf(R.inst(st, u))).filter(Boolean).length), team: s.uids.map((u) => { const a = R.inst(st, u); return a.sp + ' ' + a.lv + ' (' + D.SPECIES[a.sp].el + ')'; }),
  fedArrive: fedSaves[i].arrive, fedFood: f.res.food, xp: s.uids.map((u) => R.inst(st, u).xp) }); });
const V = { asIs: {}, gear: { gear: 1 }, feedOnce: { feed: 1 }, gearAndFeed: { gear: 1, feed: 1 }, noGrind: { noGrind: 1 } };
Object.keys(V).forEach((k) => { const runs = saves.map((s) => island(s, V[k])); const m = (f) => +mean(runs.map(f)).toFixed(1);
  out.variants[k] = { worn: m((r) => r.worn), fed: m((r) => r.fed), losses: m((r) => r.losses), grinds: m((r) => r.grinds), minutes: m((r) => r.minutes), end: m((r) => r.end), all: runs.every((r) => r.all),
    gapPer: IDS.map((_, i) => m((r) => r.per[i].gap)), lossesPer: IDS.map((_, i) => m((r) => r.per[i].losses)), lostAt: runs.flatMap((r) => r.lostAt) };
  const c = out.variants[k]; console.log(k.padEnd(12), 'worn', c.worn, 'fed', c.fed, 'losses', c.losses, 'grinds', c.grinds, 'min', c.minutes, 'all', c.all, '| gap', c.gapPer.join(' '), '| losses', c.lossesPer.join(' ')); });
out.saves.forEach((s) => console.log('save', s.seed, 'arrive', s.arrive, 'food', s.food, '(fed save arrives', s.fedArrive, 'food', s.fedFood + ')', 'items', s.items.length, 'worn', s.worn.join('/'), s.team.join(', ')));
const L = out.variants.asIs.lostAt; console.log('losses as is:', L.map((l) => l.id.replace('c_', '') + '#' + l.battle + (l.boss ? '*' : '') + ' ' + l.foe + ' ' + l.el + ' @' + l.lv.toFixed(1)).join(' | '));
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log('→', OUT);
