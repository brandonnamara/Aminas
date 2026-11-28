// Phase 21A: Resonance Mastery and Starlight, simulated on the REAL game data (working tree) with the 17C/20C agent.
// Rule-level, scripted tactical play; NOT real gameplay and NOT an iPhone. Time is the agent's turn count × 4.5 s, as in
// every campaign simulation since 17C, plus 12 s per battle (its entry, result screen and rewards) and 30 s per run
// (choosing the dungeon and the party). Menus elsewhere, scenes and travel are not counted.
//  1. A completed four-island save (the "upgraded" 20D profile: three Aminas at level 60, best gear, moves Lv 5).
//  2. Every activity that awards battle XP, replayed from that save: the XP each level-60 member would have received
//     (today it is discarded at the cap), per battle and per minute. Activities that award no XP (Island Defence, PvP
//     practice, Hide & Seek) are listed as such.
//  3. Three Mastery structures, as hours of play to each milestone, for a player who repeats the best activity, and for
//     one who mixes activities ("varied": a round of every island's dungeons, Island Bosses and a Survival run).
//  4. Starlight: earning per hour, per structure, against the cosmetic prices (how long a full collection takes).
// Run: node tools/p21a-sim.js    Env: SEEDS=11,22  REPS=3  OUT21=path.json
process.env.P20C_LIB = '1'; process.env.P17B_LIB = '1';
const fs = require('fs'), path = require('path');
const S = require('./p20c-sim.js'), { g, D, R, A, W, seeded, mean } = S;
const SEEDS = (process.env.SEEDS || '11,22').split(',').map(Number), REPS = +(process.env.REPS || 3), SECS = 4.5, PER_BATTLE = 12, PER_RUN = 30;
const OUT = process.env.OUT21 || path.join(__dirname, '..', 'docs', 'audit21a', 'sim.json'); // (not argv: p20c-sim makes a directory of argv[2])
const ISL = ['starter', 'verdant', 'obsidian', 'celestial'];
const wearAll = (st, uids) => { const used = new Set(); uids.forEach((u) => ['weapon', 'armour', 'charm'].forEach((slot) => {
  const cand = R.items(st).filter((it) => D.ITEMS[it.id] && D.ITEMS[it.id].slot === slot && !used.has(it.iid) && !R.wearer(st, it.iid)).map((it) => ({ it, sc: Object.values(D.ITEMS[it.id].bonus || {}).reduce((a, b) => a + b, 0) })).sort((a, b) => b.sc - a.sc)[0];
  if (cand && R.equip(st, u, cand.it.iid).ok) used.add(cand.it.iid); })); };

// the XP a member would receive at the cap: R.addXp is called with the full amount (after the overlevel scale), and
// returns at once for a capped member. Recorded here, before any Mastery rule exists or applies.
let tap = null; const addXp0 = R.addXp;
R.addXp = function (st, inst, amt) { if (tap && inst.lv >= R.levelCap(st)) tap.xp += amt; return addXp0.apply(this, arguments); };
if (R.M21 && R.M21.gain) R.M21._simOff = true; // measure the raw stream, whatever this build does with it

function completedSave(seed) {
  const rng = seeded(seed); R.rng = rng;
  const st = A.State.newGame(); st.phase = 'play'; st.introDone = true; st.starter = 'lumifern'; ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate'].forEach((k) => (st.struct[k] = true)); st.flags.r1 = st.flags.r2 = true;
  const uids = ['lumifern', 'cannonis', 'emberix'].map((sp) => R.addAmina(st, sp, 3).uid), ag = S.agent(st, uids, 'all', rng);
  ISL.forEach((iid) => { wearAll(st, uids); if (iid === 'celestial') uids.forEach((u) => { const a = R.inst(st, u); R.moveSlots(a); a.mv = a.mv.map(() => 5); });
    D.CAMPAIGN[iid].dungeons.forEach((id) => { wearAll(st, uids); ag.clear(id); });
    const nx = D.CAMPAIGN[iid].next; if (nx && R.islandBossDefeated(st, iid) && !W.islandUnlocked(st, nx)) W.unlockByBoss(st, nx); });
  // keep feeding to the cap (the profile spends all its food); top up so every member is at 60 for the measurement
  uids.forEach((u) => { const a = R.inst(st, u); while (a.lv < 60) { st.res.food = Math.max(st.res.food, 99999); if (!R.feed(st, u, 'feast').ok) break; } });
  return { st, uids, complete: !!R.C20.complete(st), lv: uids.map((u) => R.inst(st, u).lv) };
}
const clone = (o) => JSON.parse(JSON.stringify(o));

// one activity, from a copy of the save: returns per member XP, battles, minutes, wins, losses
function measure(base, uids, act, seed) {
  const st = clone(base), rng = seeded(seed); R.rng = rng; tap = { xp: 0 }; let battles = 0, turns = 0, losses = 0;
  let runs = 0; const play = (id, from) => { runs++; const sr = R.startRun(st, id, uids, { from }); if (!sr || sr.ok === false) return null; let out;
    do { const b = R.createBattle(st, rng); const r = g.fight(b, 'tactical'); battles++; turns += r.turns; out = R.resolveBattle(st, b); if (!out.win) losses++; } while (out.win && !out.cleared && st.run); return out; };
  if (act.kind === 'dungeon') act.ids.forEach((id) => play(id, 0));
  else if (act.kind === 'guardian') act.ids.forEach((id) => play(id, 9));
  else if (act.kind === 'survival') { runs++; const SV = R.Survival; SV.start(st, uids); let out; do { const b = SV.createBattle(st, rng); const r = g.fight(b, 'tactical'); battles++; turns += r.turns; out = SV.resolve(st, b); if (out.win === false) losses++; } while (out && out.win && out.next && out.next <= act.maxWave); if (SV.rec(st).run) SV.cashOut(st); }
  const xp = tap.xp / uids.length; tap = null;
  return { xpPerMember: Math.round(xp), battles, minutes: +((turns * SECS + battles * PER_BATTLE + runs * PER_RUN) / 60).toFixed(1), losses };
}

if (process.env.P21A_LIB) { module.exports = { completedSave, measure, clone, S, g, D, R, A, W, seeded }; return; }
const ACTS = {};
ISL.forEach((iid) => { const ds = D.CAMPAIGN[iid].dungeons;
  ACTS['replay:' + iid] = { kind: 'dungeon', ids: ds, label: 'Replay every ' + D.ISLANDS[iid].name + ' dungeon (10 × 10 battles)' };
  ACTS['guardians:' + iid] = { kind: 'guardian', ids: ds.filter((id) => !D.DUNGEONS[id].battles[9].islandBoss), label: D.ISLANDS[iid].name + ': fight each guardian again (battle 10 only)' };
  ACTS['islandBoss:' + iid] = { kind: 'guardian', ids: [D.CAMPAIGN[iid].islandBoss], label: D.ISLANDS[iid].name + ': the Island Boss again (battle 10 only)' }; });
ACTS['replay:celestial:last3'] = { kind: 'dungeon', ids: D.CAMPAIGN.celestial.dungeons.slice(7), label: 'Celestial Crown: the last three dungeons' };
ACTS.survival20 = { kind: 'survival', maxWave: 20, label: 'Survival, to wave 20 (or a defeat)' };
ACTS.survival40 = { kind: 'survival', maxWave: 40, label: 'Survival, to wave 40 (or a defeat)' };

const out = { note: 'Phase 21A Mastery and Starlight simulation (tools/p21a-sim.js). Rule-level; scripted tactical agent on a completed save; 4.5 s per turn; not real gameplay, not an iPhone.', seeds: SEEDS, reps: REPS, saves: [], activities: {}, noXp: ['Island Defence raids', 'PvP practice', 'Hide & Seek', 'Explore', 'feeding (refused at level 60)'] };
const saves = SEEDS.map((sd) => completedSave(sd));
saves.forEach((s) => out.saves.push({ complete: s.complete, levels: s.lv }));
Object.keys(ACTS).forEach((k) => { const rs = []; saves.forEach((s, i) => { for (let r = 0; r < REPS; r++) rs.push(measure(s.st, s.uids, ACTS[k], SEEDS[i] * 100 + r)); });
  const m = (f) => +mean(rs.map(f)).toFixed(1), xp = m((r) => r.xpPerMember), min = m((r) => r.minutes);
  out.activities[k] = { label: ACTS[k].label, xpPerMember: Math.round(xp), battles: m((r) => r.battles), minutes: min, losses: m((r) => r.losses), xpPerMinute: Math.round(xp / Math.max(0.1, min)), xpPerBattle: Math.round(xp / Math.max(1, m((r) => r.battles))) };
  console.log(k.padEnd(26), 'xp/member', String(Math.round(xp)).padStart(6), 'battles', String(out.activities[k].battles).padStart(5), 'min', String(min).padStart(5), 'xp/min', String(out.activities[k].xpPerMinute).padStart(5), 'losses', out.activities[k].losses); });

/* ---------- the three structures ---------- */
const A_ = out.activities;
const best = Object.keys(A_).reduce((b, k) => (A_[k].xpPerMinute > A_[b].xpPerMinute ? k : b), Object.keys(A_)[0]);
const varied = ['replay:starter', 'replay:verdant', 'replay:obsidian', 'replay:celestial', 'islandBoss:starter', 'islandBoss:verdant', 'islandBoss:obsidian', 'islandBoss:celestial', 'survival20'];
const vXp = varied.reduce((n, k) => n + A_[k].xpPerMember, 0), vMin = varied.reduce((n, k) => n + A_[k].minutes, 0);
const RATE = { best: A_[best].xpPerMinute * 60, varied: Math.round(vXp / vMin * 60), casual: Math.round(A_['replay:celestial:last3'].xpPerMinute * 60 * 0.7) }; // casual: the last three Celestial dungeons, with a further 30% of the time in menus, the island and scenes
out.rates = { bestActivity: best, xpPerHour: RATE, note: 'XP per level-60 member per hour of play (battle turns, result screens, run set-up); casual: the last three Celestial dungeons with a further 30% of the time spent elsewhere' };
const BASE = R.xpNeed(60);
const STRUCT = {
  finite20: { label: 'A. Finite: 20 ranks, each the cost of level 60 (the 20A design)', cost: () => BASE, ranks: 20, after: null },
  long50: { label: 'B. Long curve: 50 ranks, each 4% dearer than the last, a cosmetic every 5', cost: (r) => Math.round(BASE * (1 + 0.04 * (r - 1))), ranks: 50, after: null },
  hybrid: { label: 'C. Chosen: 20 ranks, each 15% dearer than the last (4,816 → 18,542), then repeatable Resonance Stars at 18,542', cost: (r) => (D.M21 ? D.M21.cost(r) : Math.round(BASE * (1 + 0.15 * (r - 1)))), ranks: 20, after: D.M21 ? D.M21.starCost : Math.round(BASE * 3.85) },
};
out.structures = {};
const hours = (xp, rate) => +(xp / rate).toFixed(1);
Object.keys(STRUCT).forEach((k) => { const s = STRUCT[k]; let cum = 0; const at = {};
  for (let r = 1; r <= s.ranks; r++) { cum += s.cost(r); if ([1, 3, 5, 10, 15, 20, 30, 40, 50].indexOf(r) >= 0) at[r] = { xp: cum, best: hours(cum, RATE.best), varied: hours(cum, RATE.varied), casual: hours(cum, RATE.casual) }; }
  out.structures[k] = { label: s.label, total: cum, at, afterFinal: s.after ? { xpPerStar: s.after, hoursPerStarVaried: hours(s.after, RATE.varied) } : null };
  console.log(k.padEnd(9), 'total xp', cum, '| hours (varied) to 5/10/20:', [5, 10, 20].map((r) => at[r] && at[r].varied).join(' / '), s.ranks >= 50 ? '| 50: ' + at[50].varied : ''); });

/* ---------- Starlight ---------- */
// earning: per rank by rank band (a member's rank-ups), plus per Resonance Star; a party of three earns for three
const SL = { rank: (r) => (D.M21 ? D.M21.slRank(r) : 20), star: D.M21 ? D.M21.slStar : 30 };
const slHours = (h, rate) => { // Starlight earned in h hours by a party of three, under the hybrid structure
  const s = STRUCT.hybrid; let xp = rate * h, r = 0, sl = 0; while (r < s.ranks && xp >= s.cost(r + 1)) { xp -= s.cost(r + 1); r++; sl += SL.rank(r); } if (r >= s.ranks) sl += Math.floor(xp / s.after) * SL.star; return { rank: r, starlight: sl * 3 }; };
out.starlight = { perRank: '20 (ranks 1–5), 30 (6–10), 40 (11–15), 50 (16–20); 30 per Resonance Star', party: 3, byHours: {}, note: 'one party of three, all starting at rank 0; rotating in fresh level-60 Aminas earns faster, because early ranks are cheaper' };
[1, 2, 5, 10, 20, 40].forEach((h) => { out.starlight.byHours[h] = { varied: slHours(h, RATE.varied), casual: slHours(h, RATE.casual) }; });
console.log('starlight (varied, party of 3):', Object.keys(out.starlight.byHours).map((h) => h + 'h ' + out.starlight.byHours[h].varied.starlight).join(' | '));
// prices: read from the game data when this build has the catalogue
if (D.COSMETICS) { const items = Object.values(D.COSMETICS), total = items.reduce((n, c) => n + (c.price || 0), 0);
  out.catalogue = { items: items.length, total, byCat: {} };
  items.forEach((c) => { const b = (out.catalogue.byCat[c.cat] = out.catalogue.byCat[c.cat] || { n: 0, min: 1e9, max: 0, sum: 0 }); b.n++; b.min = Math.min(b.min, c.price); b.max = Math.max(b.max, c.price); b.sum += c.price; });
  // hours (varied, casual) until the whole catalogue is affordable
  let h = 0; while (slHours(h, RATE.varied).starlight < total && h < 400) h += 0.5; out.catalogue.hoursAllVaried = h;
  h = 0; while (slHours(h, RATE.casual).starlight < total && h < 600) h += 0.5; out.catalogue.hoursAllCasual = h;
  h = 0; const cheapest = Math.min(...items.map((c) => c.price)); while (slHours(h, RATE.casual).starlight < cheapest && h < 50) h += 0.25; out.catalogue.hoursFirstCasual = h;
  console.log('catalogue', items.length, 'items,', total, 'Starlight; all of it in', out.catalogue.hoursAllVaried, 'h varied /', out.catalogue.hoursAllCasual, 'h casual; first item in', out.catalogue.hoursFirstCasual, 'h casual'); }
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log('→', OUT);
