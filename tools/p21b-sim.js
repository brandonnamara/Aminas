// Phase 21B: advanced trials, Island Boss rematches and the endgame economy, simulated on the REAL rules (working tree,
// src/endgame21b.js included) with the 17C/20C scripted agent. Rule-level automated play; NOT real gameplay, NOT an
// iPhone. Time: 4.5 s per turn, 12 s per battle, 30 s per attempt (as tools/p21a-sim.js).
//  1. The trial matrix: every dungeon × Duo / Endurance / Tactical, attempted through R.E21.start and the game's own
//     resolve (so the trial rules, the tracker and the rewards are the ones the game runs). Teams from a completed
//     save (the 21A "upgraded" profile: three Aminas at 60, best gear, moves Lv 5) plus common lines at 60 without gear.
//  2. Duo achievability in detail (every dungeon, two pairs, two preparation levels) and The Two Keys with two Aminas.
//  3. Tactical Trial: natural charged moves per guardian fight, stalling needed, answer kinds used.
//  4. Island Boss rematches: level-60 teams, element mixes, gear, two-Amina teams, imperfect and basic-attack play.
//  5. Endgame economy: XP per minute, Mastery per hour and Starlight per hour for every endgame activity, the Survival
//     gap explained, and the effect of the one-time trial and rematch Starlight on the 3,260-Starlight shop.
// Run: node tools/p21b-sim.js   Env: SEEDS=11,22  N=4 (attempts per trial per seed)  OUT21B=path.json  QUICK=1
process.env.P21A_LIB = '1';
const fs = require('fs'), path = require('path');
const L = require('./p21a-sim.js'), { completedSave, measure, clone, g, D, R, A, seeded } = L;
const B = R.Battle, E = R.E21, M = R.M21;
const QUICK = !!process.env.QUICK, SEEDS = (process.env.SEEDS || (QUICK ? '11' : '11,22')).split(',').map(Number), N = +(process.env.N || (QUICK ? 2 : 4));
const SECS = 4.5, PER_BATTLE = 12, PER_RUN = 30;
const OUT = process.env.OUT21B || path.join(__dirname, '..', 'docs', 'audit21b', 'sim.json');
const ISL = ['starter', 'verdant', 'obsidian', 'celestial'], IDS = ISL.flatMap((i) => D.CAMPAIGN[i].dungeons);
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), pct = (a, b) => (b ? Math.round(100 * a / b) : 0);
const AB = (id) => D.ABILITIES[id];

/* ---------- the save: the 21A completed profile, plus common lines at 60 (no gear, moves Lv 5) ---------- */
const POOL = ['acinus', 'zeep', 'kairyu', 'gaiaroki', 'zephyr', 'umbrit', 'pyrokai', 'aquaflora', 'terraflora', 'lumi']; // none legendary
function profile(seed) {
  const s = completedSave(seed), st = s.st; M.announced(st);
  const extra = {}; POOL.forEach((ln) => { const sp = D.LINES[ln].ids[2], a = R.addAmina(st, sp, 60); R.moveSlots(a); a.mv = a.mv.map(() => 5); extra[ln] = a.uid; });
  return { st, trio: s.uids, extra, seed };
}

/* ---------- the trial-aware player: the 17C tactical policy, plus answering charged moves deliberately ---------- */
// guard when it charges; otherwise switch in a resisting Amina; otherwise stun it while it charges; soak it the turn
// it starts charging; break barriers with specials (the base policy's scoring); and, when a Tactical objective still
// needs answers, hold back the finishing blow (guard, or switch) instead of defeating the guardian early. Holds are
// counted: they are the "prolonging" the brief asks about.
function trialPolicy(o) {
  const base = g.policy('tactical'); o = o || {};
  const dmgOf = (p, e, id) => { const ab = AB(id); if (!ab || !ab.power) return 0; let d = B.damage(p, e, ab, () => 1).dmg; if (e.shield > 0) d = Math.max(0, d - e.shield / (ab.cd > 0 ? 2 : 1)); return d; };
  const swTo = (b, pred) => b.party.findIndex((q, i) => i !== b.pi && q.hp > 0 && (!pred || pred(q)));
  return function (b) {
    const p = B.cur(b), e = b.enemy, legal = B.legal(b).filter((x) => x.ready), of = (k) => legal.find((x) => AB(x.id).type === k);
    const resists = (q) => !!(e.move && E.resists(e.move, q.el));
    if (b.pending) { const res = b.party.map((q, i) => ({ q, i })).filter((x) => x.q.hp > 0); const r = o.answer && e.charging ? res.find((x) => resists(x.q)) : null; return { t: 'sw', to: (r || res[0]).i }; }
    if (e.move && e.charging) {
      const gd = of('guard'); if (gd) return { t: 'ab', id: gd.id };
      if (o.answer) {
        if (!resists(p)) { const k = swTo(b, resists); if (k >= 0) return { t: 'sw', to: k }; }
        const faster = B.speed(p) >= B.speed(e);
        const sk = legal.find((x) => (AB(x.id).fx || {}).k === 'soak'); if (sk && faster && !e.held && !resists(p)) return { t: 'ab', id: sk.id };
        const sn = legal.find((x) => (AB(x.id).fx || {}).k === 'stun'); if (sn && faster && !resists(p)) return { t: 'ab', id: sn.id };
      }
    }
    const t = b.t21, q = o.req;
    if (o.answer && q && t && (o.fightHolds | 0) < 24) {
      const need = q.barrierOnly ? t.raised < (q.barriers || 1) : (t.ok < q.answers || (q.stages && !(t.stage[e.stage || 1] > 0)) || (e.charging && !t.cur));
      const best = legal.filter((x) => AB(x.id).power).map((x) => dmgOf(p, e, x.id)).reduce((m, x) => Math.max(m, x), 0);
      const wouldEnd = best * 1.4 >= e.hp; // a margin for the swift edge, counters and boosts the estimate leaves out
      // the barrier objective: never break a barrier with an ordinary move
      // a barrier is up, or announced for its next action
      if ((q.barrier || q.barrierOnly) && (e.shield > 0 || e.barrierDue)) { const sp = legal.filter((x) => AB(x.id).power && AB(x.id).cd > 0).sort((a, c) => dmgOf(p, e, c.id) - dmgOf(p, e, a.id))[0]; if (sp) return { t: 'ab', id: sp.id }; o.holds = (o.holds | 0) + 1; o.fightHolds = (o.fightHolds | 0) + 1; const k = swTo(b); if (k >= 0) return { t: 'sw', to: k }; const gd = of('guard'); if (gd) return { t: 'ab', id: gd.id }; }
      if (need && wouldEnd && e.charging && !(t.cur && t.cur.ans)) { o.holds = (o.holds | 0) + 1; o.fightHolds = (o.fightHolds | 0) + 1; const k = swTo(b, resists); if (k >= 0 && !resists(p)) return { t: 'sw', to: k }; const k2 = swTo(b); if (k2 >= 0) return { t: 'sw', to: k2 }; }
      if (need && wouldEnd && !e.charging) { o.holds = (o.holds | 0) + 1; o.fightHolds = (o.fightHolds | 0) + 1;
        // it starts charging this turn: be on an Amina whose guard will be ready (or that resists the move) when it lands
        if (e.chargeIn <= 0) { const ready = (q2) => q2.abil.some((id) => AB(id).type === 'guard' && !(q2.cd[id] > 1)); if (!ready(p) && !resists(p)) { const k0 = swTo(b, (q2) => ready(q2) || resists(q2)); if (k0 >= 0) return { t: 'sw', to: k0 }; } else { const weak0 = legal.filter((x) => AB(x.id).power).sort((a, c) => dmgOf(p, e, a.id) - dmgOf(p, e, c.id))[0]; if (weak0 && dmgOf(p, e, weak0.id) < e.hp) return { t: 'ab', id: weak0.id }; const k1 = swTo(b, (q2) => ready(q2) || resists(q2)); if (k1 >= 0) return { t: 'sw', to: k1 }; } }
        const k = swTo(b, (q2) => !(q2.abil.some((id) => AB(id).type === 'guard'))); if (k >= 0) return { t: 'sw', to: k }; const gd = of('guard'); if (gd && !(e.chargeIn <= 1)) return { t: 'ab', id: gd.id };
        const weak = legal.filter((x) => AB(x.id).power).sort((a, c) => dmgOf(p, e, a.id) - dmgOf(p, e, c.id))[0]; if (weak && dmgOf(p, e, weak.id) < e.hp) return { t: 'ab', id: weak.id }; }
    }
    return base(b);
  };
}
const imperfect = (rng) => { const base = trialPolicy({}), basic = g.policy('basic'); return (b) => (b.enemy.charging && rng() < 0.5) || (!b.enemy.charging && rng() < 0.25) ? basic(b) : base(b); };
function fightWith(b, pol) { let t = 0, turns = 0; while (!b.over && t++ < 400) { const a = pol(b); if (!a) { b.over = true; b.result = 'lose'; break; } B.act(b, a); if (!b.pending) turns++; } return turns; }

if (process.env.P21B_LIB) { module.exports = { profile, trialPolicy, fightWith, E, D, R, B, g, clone, seeded }; return; }
/* ---------- one trial attempt, through the game's rules ---------- */
function attempt(base, id, t, uids, seed, o) {
  o = o || {}; const st = clone(base), rng = seeded(seed); R.rng = rng;
  if (o.lv) uids.forEach((u) => { const a = R.inst(st, u); a.lv = o.lv; });
  if (o.bare) uids.forEach((u) => { const a = R.inst(st, u); Object.keys(R.gearOf(a)).forEach((k) => (R.gearOf(a)[k] = null)); a.mv = a.mv.map(() => 1); });
  const s0 = E.start(st, id, t, uids); if (!s0.ok) return { ok: false, refused: s0.reason };
  const pc = { answer: t === 'tactic', req: E.tacReq(id) }; const pol = o.pol === 'imperfect' ? imperfect(seeded(seed + 7)) : trialPolicy(pc);
  let battles = 0, turns = 0, out = null, hpLow = 1;
  while (st.run) { const b = R.createBattle(st, rng); turns += fightWith(b, pol); battles++; out = R.resolveBattle(st, b);
    if (st.run && st.run.hp) { const f = st.run.uids.map((u) => st.run.hp[u] / R.statsWithGear(st, R.inst(st, u)).hp); hpLow = Math.min(hpLow, mean(f)); }
    if (!out.win) break; }
  const ex = (out && out.e21) || {};
  return { ok: !!ex.met, why: ex.met ? null : (out && !out.win ? 'defeat' : (st.e21 && 'other') || 'other'), text: ex.text || null, battles, turns, minutes: (turns * SECS + battles * PER_BATTLE + PER_RUN) / 60, holds: pc.holds | 0, tac: ex.tac || null, sl: ex.sl | 0, hpLow: +hpLow.toFixed(2), lostAt: out && !out.win ? out.battle + 1 : null };
}
const summarise = (rs) => { const okN = rs.filter((r) => r.ok).length, why = {}; rs.filter((r) => !r.ok).forEach((r) => { const k = r.text || r.why || 'other'; why[k] = (why[k] || 0) + 1; });
  return { n: rs.length, success: pct(okN, rs.length), minutes: +mean(rs.map((r) => r.minutes)).toFixed(1), turns: +mean(rs.map((r) => r.turns)).toFixed(1), holds: +mean(rs.map((r) => r.holds)).toFixed(1), answers: +mean(rs.filter((r) => r.tac).map((r) => r.tac.ok)).toFixed(1), lowHp: +mean(rs.map((r) => r.hpLow)).toFixed(2), why }; };

const out = { note: 'Phase 21B simulation (tools/p21b-sim.js): rule-level, scripted agent, real game rules; 4.5 s per turn, 12 s per battle, 30 s per attempt. Not real gameplay and not an iPhone.', seeds: SEEDS, attemptsPerSeed: N, matrix: {}, duo: {}, twoKeys: {}, tactical: {}, rematch: {}, economy: {} };
const t0 = Date.now(); const P = SEEDS.map(profile); console.log('profiles ready in', Math.round((Date.now() - t0) / 1000), 's');
const lines = (p, ls) => ls.map((l) => (l === 'lumifern' || l === 'cannonis' || l === 'emberix' ? p.trio[['lumifern', 'cannonis', 'emberix'].indexOf(l)] : p.extra[l]));
const many = (fn) => { const rs = []; P.forEach((p, si) => { for (let k = 0; k < N; k++) rs.push(fn(p, p.seed * 1000 + k * 17 + si)); }); return rs; };

/* ================= 1. the matrix: every dungeon × trial (post-campaign upgraded party; duo = Lumifern + Cannonis) ================= */
IDS.forEach((id) => {
  const row = {}; const d = D.DUNGEONS[id];
  row.duo = summarise(many((p, s) => attempt(p.st, id, 'duo', lines(p, ['lumifern', 'cannonis']), s)));
  row.endure = summarise(many((p, s) => attempt(p.st, id, 'endure', p.trio.slice(), s)));
  row.tactic = summarise(many((p, s) => attempt(p.st, id, 'tactic', p.trio.slice(), s)));
  row.tacticGuard = summarise(many((p, s) => attempt(p.st, id, 'tactic', lines(p, ['terraflora', 'zeep', 'lumifern']), s)));
  const mvs = (E.tacReq(id).moves || []), res = ['lumifern', 'cannonis', 'emberix'].concat(POOL).filter((l) => mvs.length && mvs.every((m) => E.resists(m, D.LINES[l].el)) && !['terraflora', 'acinus', 'zeep'].includes(l));
  row.tacticSwitch = res.length >= 1 ? Object.assign(summarise(many((p, s) => attempt(p.st, id, 'tactic', lines(p, [res[0], res[1] || 'lumifern', 'cannonis'].filter((x, i, a) => a.indexOf(x) === i).slice(0, 3)), s))), { team: [res[0], res[1] || 'lumifern', 'cannonis'] }) : { na: 'its move cannot be resisted' };
  out.matrix[id] = Object.assign({ name: d.name, island: d.island, rec: d.recommended, boss: E.bossSpec(id).title, req: E.tacText(id), sl: E.slFor(id) }, row);
  console.log(id.padEnd(15), 'duo', String(row.duo.success).padStart(3) + '%', 'end', String(row.endure.success).padStart(3) + '% low', row.endure.lowHp, 'tac', String(row.tactic.success).padStart(3) + '% ans', row.tactic.answers, 'holds', row.tactic.holds, '| guard team', row.tacticGuard.success + '%', 'switch team', row.tacticSwitch.na ? 'n/a' : row.tacticSwitch.success + '%', Object.keys(row.tactic.why).join('; ').slice(0, 90));
});

/* ================= 2. Duo in detail: the hardest islands, minimal preparation, and the best pair ================= */
const PAIRS = { 'Lumifern + Cannonis (geared)': ['lumifern', 'cannonis'], 'Terraflora + Zeep (guards, no gear)': ['terraflora', 'zeep'], 'Kairyu + Gaiaroki (no gear)': ['kairyu', 'gaiaroki'] };
['obsidian', 'celestial'].forEach((iid) => D.CAMPAIGN[iid].dungeons.forEach((id) => {
  const r = {}; Object.keys(PAIRS).forEach((k) => { r[k] = summarise(many((p, s) => attempt(p.st, id, 'duo', lines(p, PAIRS[k]), s))).success; });
  r['Lumifern + Cannonis, no gear, moves Lv 1'] = summarise(many((p, s) => attempt(p.st, id, 'duo', lines(p, ['lumifern', 'cannonis']), s, { bare: true }))).success;
  out.duo[id] = r; console.log('duo', id.padEnd(14), JSON.stringify(r));
}));
/* level-matched (what an "At the Line" variant would be: party at the recommended level + 2, best gear kept) */
out.levelMatched = {}; IDS.forEach((id) => { const lv = Math.min(60, D.DUNGEONS[id].recommended + 2);
  out.levelMatched[id] = { lv, duo: summarise(many((p, s) => attempt(p.st, id, 'duo', lines(p, ['lumifern', 'cannonis']), s, { lv }))).success, endure: summarise(many((p, s) => attempt(p.st, id, 'endure', p.trio.slice(), s, { lv }))).success, tacticGuard: summarise(many((p, s) => attempt(p.st, id, 'tactic', lines(p, ['terraflora', 'zeep', 'lumifern']), s, { lv }))).success }; });
console.log('level-matched (rec+2): duo', Math.round(mean(IDS.map((id) => out.levelMatched[id].duo))) + '%', 'endure', Math.round(mean(IDS.map((id) => out.levelMatched[id].endure))) + '%', 'tactic(guard)', Math.round(mean(IDS.map((id) => out.levelMatched[id].tacticGuard))) + '%');
/* The Two Keys with two Aminas */
const KEYS = { 'Lumifern + Cannonis (geared, moves 5)': [['lumifern', 'cannonis'], {}], 'Lumifern + Cannonis, no gear, moves 1': [['lumifern', 'cannonis'], { bare: true }], 'Terraflora + Zeep (guards)': [['terraflora', 'zeep'], {}], 'Umbrit + Zeep (dark + metal)': [['umbrit', 'zeep'], {}], 'Lumifern + Cannonis · imperfect play': [['lumifern', 'cannonis'], { pol: 'imperfect' }] };
Object.keys(KEYS).forEach((k) => { const [ls, o] = KEYS[k]; const rs = many((p, s) => attempt(p.st, 'c_threshold', 'duo', lines(p, ls), s, o)); out.twoKeys[k] = summarise(rs); out.twoKeys[k].lostAtBattle = rs.filter((r) => r.lostAt).map((r) => r.lostAt); console.log('two keys duo', k.padEnd(40), out.twoKeys[k].success + '%', 'lost at', out.twoKeys[k].lostAtBattle.join(',')); });

/* ================= 3. Tactical: fights at the recommended level +3 (natural charges, no holding back needed?) ================= */
IDS.forEach((id) => { const d = D.DUNGEONS[id], lv = Math.min(60, d.recommended + 3);
  const nat = many((p, s) => attempt(p.st, id, 'tactic', p.trio.slice(), s, { lv }));
  out.tactical[id] = { atLevel: lv, success: summarise(nat).success, holds: +mean(nat.map((r) => r.holds)).toFixed(1), answers: +mean(nat.filter((r) => r.tac).map((r) => r.tac.ok)).toFixed(1), at60holds: out.matrix[id].tactic.holds, kinds: nat.reduce((m, r) => { Object.keys((r.tac && r.tac.kinds) || {}).forEach((k) => (m[k] = (m[k] || 0) + r.tac.kinds[k])); return m; }, {}) }; });
console.log('tactical at rec+3: mean success', Math.round(mean(IDS.map((id) => out.tactical[id].success))) + '%', 'holds', +mean(IDS.map((id) => out.tactical[id].holds)).toFixed(1), '| at 60 holds', +mean(IDS.map((id) => out.tactical[id].at60holds)).toFixed(1));

/* the Waywarden (no charged move): the highest party level at which its barriers can still be raised and broken */
out.tactical.waywarden = {}; [3, 4, 5, 6, 8, 10, 12, 16, 60].forEach((lv) => { const rs = many((p, s) => attempt(p.st, 'forgottenroad', 'tactic', p.trio.slice(), s, { lv, bare: true })); out.tactical.waywarden[lv] = summarise(rs).success; });
console.log('waywarden barrier trial by party level (no gear):', JSON.stringify(out.tactical.waywarden));
/* ================= 4. Island Boss rematches ================= */
function rematch(base, key, uids, seed, o) {
  o = o || {}; const st = clone(base), rng = seeded(seed); R.rng = rng;
  if (o.bare) uids.forEach((u) => { const a = R.inst(st, u); Object.keys(R.gearOf(a)).forEach((k) => (R.gearOf(a)[k] = null)); a.mv = a.mv.map(() => 1); });
  const c = E.rmCreate(st, key, uids, rng); if (!c.ok) return { refused: c.reason };
  const b = c.b, pol = o.pol === 'basic' ? g.policy('basic') : o.pol === 'imperfect' ? imperfect(seeded(seed + 3)) : trialPolicy({}); const turns = fightWith(b, pol); const r = E.rm.resolve(st, b);
  const hp = b.party.reduce((n, f) => n + Math.max(0, f.hp), 0) / b.party.reduce((n, f) => n + f.hpMax, 0);
  return { win: r.win, turns, hp, minutes: (turns * SECS + PER_BATTLE + 20) / 60, mastery: (r.mastery || []).reduce((n, x) => n + x.xp, 0) / uids.length, sl: r.sl };
}
const RM_TEAMS = {
  'Balanced trio · 60 · best gear · moves 5': [['lumifern', 'cannonis', 'emberix'], {}],
  'Balanced trio · 60 · no gear · moves 1': [['lumifern', 'cannonis', 'emberix'], { bare: true }],
  'Guard trio (Terraflora, Zeep, Acinus) · 60': [['terraflora', 'zeep', 'acinus'], {}],
  'Swift trio (Zephyr, Umbrit, Kairyu) · 60': [['zephyr', 'umbrit', 'kairyu'], {}],
  'Two Aminas (Lumifern + Cannonis, geared)': [['lumifern', 'cannonis'], {}],
  'Two Aminas, no gear, moves 1': [['lumifern', 'cannonis'], { bare: true }],
  'Imperfect play · balanced trio · no gear': [['lumifern', 'cannonis', 'emberix'], { bare: true, pol: 'imperfect' }],
  'Basic attacks only · balanced trio · no gear': [['lumifern', 'cannonis', 'emberix'], { bare: true, pol: 'basic' }],
  'Basic attacks only · balanced trio · best gear': [['lumifern', 'cannonis', 'emberix'], { pol: 'basic' }],
};
D.E21.rematch.forEach((x) => { out.rematch[x.key] = { name: E.bossSpec(x.d).title, lv: E.bossSpec(x.d).lv, rec: D.DUNGEONS[x.d].recommended, teams: {} };
  Object.keys(RM_TEAMS).forEach((k) => { const [ls, o] = RM_TEAMS[k]; const rs = []; P.forEach((p, si) => { for (let n = 0; n < N * 3; n++) rs.push(rematch(p.st, x.key, lines(p, ls), p.seed * 500 + n * 13 + si, o)); });
    const w = rs.filter((r) => r.win); out.rematch[x.key].teams[k] = { win: pct(w.length, rs.length), turns: +mean(rs.map((r) => r.turns)).toFixed(1), hpLeft: w.length ? Math.round(100 * mean(w.map((r) => r.hp))) : null, minutes: +mean(rs.map((r) => r.minutes)).toFixed(2) }; });
  console.log('rematch', x.key.padEnd(12), Object.keys(RM_TEAMS).map((k) => out.rematch[x.key].teams[k].win + '%/' + out.rematch[x.key].teams[k].turns + 't/' + out.rematch[x.key].teams[k].hpLeft + 'hp').join(' | ')); });

/* ================= 5. economy ================= */
// Mastery XP per level-60 member per minute, for every endgame activity, through the real pay-out (with the gentler 75% taper
// where the game applies it). Starlight per hour: ranks (by the band each rank sits in, averaged over ranks 1–20) and
// separately the one-time trial and rematch Starlight.
L.R.M21._simOff = false; // let Mastery accrue so trial/rematch XP can be read from the result
const xpOf = (outRes) => ((outRes && outRes.mastery) || []).reduce((n, x) => n + x.xp, 0);
function activity(kind, ids, t, uids0, seed) { // trials and rematches: Mastery XP from the result cards
  const p = P[0], st = clone(p.st), rng = seeded(seed); R.rng = rng; let xp = 0, turns = 0, battles = 0, runs = 0, fails = 0; const uids = uids0(p);
  ids.forEach((id) => { if (kind === 'trial') { runs++; if (!E.start(st, id, t, uids).ok) return; const pol = trialPolicy({ answer: t === 'tactic', req: E.tacReq(id) });
      while (st.run) { const b = R.createBattle(st, rng); turns += fightWith(b, pol); battles++; const o = R.resolveBattle(st, b); xp += xpOf(o); if (!o.win) { fails++; break; } if (o.e21 && o.e21.met === false && o.e21.text) fails++; } }
    else { runs++; const c = E.rmCreate(st, id, uids, rng); if (!c.ok) return; turns += fightWith(c.b, trialPolicy({})); battles++; const o = E.rm.resolve(st, c.b); xp += xpOf(o); if (!o.win) fails++; } });
  const min = (turns * SECS + battles * PER_BATTLE + runs * (kind === 'trial' ? PER_RUN : 20)) / 60;
  return { xpPerMember: Math.round(xp / uids.length), minutes: +min.toFixed(1), battles, fails, xpPerMinute: Math.round(xp / uids.length / Math.max(0.1, min)) };
}
const ACT = {};
ISL.forEach((iid) => { ACT['replay:' + iid] = { label: 'Replay every ' + D.ISLANDS[iid].name + ' dungeon', fn: () => measure(P[0].st, P[0].trio, { kind: 'dungeon', ids: D.CAMPAIGN[iid].dungeons }, 4100) }; });
ACT.survival20 = { label: 'Survival to wave 20', fn: () => measure(P[0].st, P[0].trio, { kind: 'survival', maxWave: 20 }, 4200) };
ACT.survival40 = { label: 'Survival to wave 40', fn: () => measure(P[0].st, P[0].trio, { kind: 'survival', maxWave: 40 }, 4300) };
ISL.forEach((iid) => ['duo', 'endure', 'tactic'].forEach((t) => { ACT[t + ':' + iid] = { label: D.E21.trials[t].name + ' attempts, every ' + D.ISLANDS[iid].name + ' dungeon', fn: () => activity('trial', D.CAMPAIGN[iid].dungeons, t, (p) => (t === 'duo' ? p.trio.slice(0, 2) : p.trio.slice()), 4400) }; }));
D.E21.rematch.forEach((x) => { ACT['rematch:' + x.key] = { label: 'Rematch: ' + E.bossSpec(x.d).title + ' (×5)', fn: () => activity('rematch', [x.key, x.key, x.key, x.key, x.key], null, (p) => p.trio.slice(), 4500) }; });
// measure() taps raw XP before Mastery (and so without the trials' gentler taper): it is used for the ordinary activities only
const tapOn = () => { L.R.M21._simOff = true; }, tapOff = () => { L.R.M21._simOff = false; };
const avgCost = mean(Array.from({ length: 20 }, (_, i) => D.M21.cost(i + 1))), avgSl = mean(Array.from({ length: 20 }, (_, i) => D.M21.slRank(i + 1)));
Object.keys(ACT).forEach((k) => { const ordinary = /^(replay|survival)/.test(k); if (ordinary) tapOn(); else tapOff(); const r = ACT[k].fn(); tapOff();
  const rate = r.xpPerMinute || Math.round(r.xpPerMember / Math.max(0.1, r.minutes));
  out.economy[k] = { label: ACT[k].label, xpPerMinute: rate, minutes: r.minutes, losses: r.losses != null ? r.losses : r.fails, masteryRanksPerHour: +(rate * 60 / avgCost).toFixed(2), starlightPerHourPerMember: Math.round(rate * 60 / avgCost * avgSl), starlightPerHourParty: Math.round(rate * 60 / avgCost * avgSl * (/duo/.test(k) ? 2 : 3)) };
  console.log(k.padEnd(22), 'xp/min', String(rate).padStart(5), 'ranks/h', out.economy[k].masteryRanksPerHour, 'SL/h party', out.economy[k].starlightPerHourParty, 'losses', out.economy[k].losses); });
// the proposal (not applied): no taper at all in trials and rematches (taperFloor 1)
out.economy.proposalNoTaper = {}; { const keep = D.E21.taperFloor; D.E21.taperFloor = 1;
  ['duo:celestial', 'endure:celestial', 'tactic:celestial', 'endure:verdant', 'rematch:o_forge', 'rematch:c_threshold'].forEach((k) => { const r = ACT[k].fn(); out.economy.proposalNoTaper[k] = { xpPerMinute: r.xpPerMinute, masteryRanksPerHour: +(r.xpPerMinute * 60 / avgCost).toFixed(2) }; console.log('proposal (no taper)', k.padEnd(20), 'xp/min', r.xpPerMinute); });
  D.E21.taperFloor = keep; }
// why Survival is ahead: foe level against level 60, and the overlevel scale
const cel = D.CAMPAIGN.celestial.dungeons.flatMap((id) => D.DUNGEONS[id].battles), k60 = cel.map((x) => R.xpScale(59, x.lv)); // 59: outside the trials' taper floor
out.economy.survivalGap = { celestialFoeLevels: [Math.min(...cel.map((x) => x.lv)), Math.max(...cel.map((x) => x.lv))], meanTaperAt60: +mean(cel.map((x) => (60 - x.lv >= 5 ? 0.25 : 60 - x.lv >= 3 ? D.XP17.scale[60 - x.lv] : 1))).toFixed(2), survivalFoeLevel: 'party average − 3 + 0.6 × wave, up to the cap: level 60 from wave 5 for a level-60 party (no taper)', note: 'Celestial foes are levels 49–60; at level 60 most are 3+ levels below and pay 25–75%. Survival foes are at the party level from wave 5, so they pay 100%, and its fights are short.' };
// Starlight: what the one-time trial and rematch rewards add to the 21A shop
out.economy.starlight = { shop: Object.values(D.COSMETICS).reduce((n, c) => n + c.price, 0), trialsTotal: IDS.reduce((n, id) => n + E.slFor(id) * 3, 0), rematchTotal: D.E21.rematch.reduce((n, x) => n + x.sl, 0), byIsland: D.E21.sl };
out.economy.starlight.oneTimeTotal = out.economy.starlight.trialsTotal + out.economy.starlight.rematchTotal;
out.economy.starlight.shareOfShop = Math.round(100 * out.economy.starlight.oneTimeTotal / out.economy.starlight.shop);
// time to finish every trial once (successful attempts only, at the simulated success rates and attempt lengths)
out.economy.starlight.hoursAllTrials = +(IDS.reduce((n, id) => n + ['duo', 'endure', 'tactic'].reduce((m, t) => { const x = out.matrix[id][t]; return m + x.minutes / Math.max(0.05, x.success / 100); }, 0), 0) / 60).toFixed(1);
console.log('starlight one-time', out.economy.starlight.oneTimeTotal, '=', out.economy.starlight.shareOfShop + '% of the shop; every trial once ≈', out.economy.starlight.hoursAllTrials, 'h');
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log('→', OUT, 'in', Math.round((Date.now() - t0) / 1000), 's');
