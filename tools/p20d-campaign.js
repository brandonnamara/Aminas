// Phase 20D: the whole four-island campaign (40 dungeons, 400 battles), simulated from a new save with the 17C/20C
// agent on the real data (working tree). Rule-level, scripted policies; not real gameplay, not an iPhone.
// Both starters (Lumifern or Umbrit with Cannonis and Emberix), and the profiles:
//   rarelyFed       no feeding, wears nothing (the 20C profile, as a player who never opens the Forge)
//   rarelyFedGear   no feeding, wears the free gear it has earned at the start of each island (the 20D guidance)
//   fedRegularly    half its food each time, wears nothing
//   upgraded        all food, moves Lv 5, wears its best gear (the 20C sim's gear step never equipped anything: fixed)
//   completionist   half food, two replays of every Verdant and Obsidian dungeon, moves Lv 4, best gear (fixed)
// Run: node tools/p20d-campaign.js [out.json]   Env: SEEDS=11,22
process.env.P20C_LIB = '1'; process.env.P17B_LIB = '1';
const fs = require('fs'), path = require('path');
const S = require('./p20c-sim.js'), { g, D, R, A, W, seeded, mean } = S;
const SEEDS = (process.env.SEEDS || '11,22').split(',').map(Number), OUT = process.argv[2] || path.join(__dirname, '..', 'docs', 'audit20d', 'campaign.json');
const ISL = ['starter', 'verdant', 'obsidian', 'celestial'];
const wearAll = (st, uids) => { const used = new Set(); uids.forEach((u) => ['weapon', 'armour', 'charm'].forEach((slot) => {
  const cand = R.items(st).filter((it) => D.ITEMS[it.id] && D.ITEMS[it.id].slot === slot && !used.has(it.iid) && !R.wearer(st, it.iid)).map((it) => ({ it, sc: Object.values(D.ITEMS[it.id].bonus || {}).reduce((a, b) => a + b, 0) })).sort((a, b) => b.sc - a.sc)[0];
  const cur = R.gearOf(R.inst(st, u))[slot], curSc = cur && R.item(st, cur) ? Object.values(D.ITEMS[R.item(st, cur).id].bonus || {}).reduce((a, b) => a + b, 0) : -1;
  if (cand && cand.sc > curSc && R.equip(st, u, cand.it.iid).ok) used.add(cand.it.iid); })); };
const PROF = {
  rarelyFed: { feed: 'none' }, rarelyFedGear: { feed: 'none', wear: true }, fedRegularly: { feed: 'half' },
  upgraded: { feed: 'all', moves: 5, wear: true, starterReplays: true }, completionist: { feed: 'half', moves: 4, wear: true, replays: 2 },
};
function run(starter, pk, seed) {
  const prof = PROF[pk], rng = seeded(seed); R.rng = rng;
  const st = A.State.newGame(); st.phase = 'play'; st.introDone = true; st.starter = starter; ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate'].forEach((k) => (st.struct[k] = true)); st.flags.r1 = st.flags.r2 = true;
  const uids = [starter, 'cannonis', 'emberix'].map((sp) => R.addAmina(st, sp, 3).uid), ag = S.agent(st, uids, prof.feed, rng), per = {};
  ISL.forEach((iid) => { const s0 = ag.stats(), log = [];
    if (prof.wear) wearAll(st, uids);
    if (iid === 'celestial' && prof.moves) uids.forEach((u) => { const a = R.inst(st, u); R.moveSlots(a); a.mv = a.mv.map(() => prof.moves); });
    D.CAMPAIGN[iid].dungeons.forEach((id) => { if (prof.wear) wearAll(st, uids); ag.clear(id, log); });
    if (iid === 'starter' && prof.starterReplays) ['windstair', 'resonancescar', 'heartwood'].forEach((id) => { for (let k = 0; k < 3; k++) ag.replay(id); });
    if (prof.replays && (iid === 'verdant' || iid === 'obsidian')) D.CAMPAIGN[iid].dungeons.forEach((id) => { for (let k = 0; k < prof.replays; k++) ag.replay(id); });
    const nx = D.CAMPAIGN[iid].next; if (nx && R.islandBossDefeated(st, iid) && !W.islandUnlocked(st, nx)) W.unlockByBoss(st, nx);
    const s1 = ag.stats(); per[iid] = { cleared: log.filter((l) => l.cleared).length, losses: s1.losses - s0.losses, grinds: s1.grinds - s0.grinds, battles: s1.battles - s0.battles, minutes: s1.minutes - s0.minutes, arrive: log[0] && log[0].arrive, end: +mean(uids.map((u) => R.inst(st, u).lv)).toFixed(1), cap: R.levelCap(st), worn: uids.reduce((n, u) => n + Object.values(R.gearOf(R.inst(st, u))).filter(Boolean).length, 0),
      lossesPer: log.map((l) => l.losses) }; });
  return { per, all40: ISL.every((i) => per[i].cleared === 10), emblem: R.items(st).some((x) => x.id === 'keeperemblem'), complete: !!(R.C20 && R.C20.complete && R.C20.complete(st)), battles: ag.stats().battles };
}
const out = { note: 'Phase 20D whole-campaign simulation (tools/p20d-campaign.js). Rule-level; scripted agent; not real gameplay.', seeds: SEEDS, runs: {} };
['lumifern', 'umbrit'].forEach((starter) => Object.keys(PROF).forEach((pk) => {
  const rs = SEEDS.map((sd) => run(starter, pk, sd)), m = (f) => +mean(rs.map(f)).toFixed(1), k = starter + '/' + pk;
  out.runs[k] = { all40: rs.every((r) => r.all40), complete: rs.every((r) => r.complete), emblem: rs.every((r) => r.emblem), battles: m((r) => r.battles), islands: {} };
  ISL.forEach((i) => { out.runs[k].islands[i] = { arrive: m((r) => r.per[i].arrive), end: m((r) => r.per[i].end), cap: rs[0].per[i].cap, losses: m((r) => r.per[i].losses), grinds: m((r) => r.per[i].grinds), minutes: m((r) => r.per[i].minutes), worn: m((r) => r.per[i].worn), lossesPer: rs[0].per[i].lossesPer.map((_, j) => m((r) => r.per[i].lossesPer[j])) }; });
  const I = out.runs[k].islands; console.log(k.padEnd(24), 'all40', out.runs[k].all40, 'done', out.runs[k].complete, 'battles', out.runs[k].battles, '|', ISL.map((i) => i.slice(0, 3) + ' ' + I[i].arrive + '→' + I[i].end + ' L' + I[i].losses + ' G' + I[i].grinds + ' w' + I[i].worn).join(' | '));
}));
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log('→', OUT);
