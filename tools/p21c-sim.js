// Phase 21C: Elite trials and Ascended rematches, simulated on the REAL rules (working tree) with the 21B trial-aware
// agent. Rule-level automated play; NOT real gameplay and NOT an iPhone. 4.5 s per turn, 12 s per battle, 30 s per run.
//  1. Elite: the 12 objectives for eight preparation profiles (newly level 60 with no gear; experienced; highly upgraded;
//     no rare equipment; imperfect play; two-Amina teams; a defensive team; other element mixes).
//  2. Ascended: the four bosses for the same profiles; turns, health left, and the largest charged hit as a share of a
//     healthy member's health (no unavoidable defeat: it must stay below 100% even unguarded).
//  3. The Waywarden's corrected Tactical Trial at level 60.
//  4. Economy: Mastery XP per minute and Starlight for Elite attempts and Ascended rematches, against Survival and the
//     21B activities, and the one-time Starlight against the shop.
// Run: node tools/p21c-sim.js   Env: N=4 (fights per cell per seed), SEEDS=11,22, OUT21C=path
process.env.P21B_LIB = '1';
const fs = require('fs'), path = require('path');
const X = require('./p21b-sim.js'), { profile, trialPolicy, fightWith, E, D, R, B, g, clone, seeded } = X;
const C = R.C21, M = R.M21;
const N = +(process.env.N || 4), SEEDS = (process.env.SEEDS || '11,22').split(',').map(Number), SECS = 4.5;
const OUT = process.env.OUT21C || path.join(__dirname, '..', 'docs', 'audit21c', 'sim.json');
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), pct = (a, b) => (b ? Math.round(100 * a / b) : 0);
const AB = (id) => D.ABILITIES[id];
['heartwood', 'v_elderroot', 'o_forge', 'c_threshold'].forEach((k, i) => { const v = (process.env.AHPS || '').split(',')[i]; if (v) D.C21.ascHp[k] = +v; });
if (process.env.EATK) D.C21.elite.tier.atk = +process.env.EATK; if (process.env.AATK) D.C21.ascTier.atk = +process.env.AATK; if (process.env.EHP) D.C21.elite.tier.hp = +process.env.EHP; if (process.env.AHP) D.C21.ascTier.hp = +process.env.AHP;
const SEC = process.env.SEC || '12345', PROFS = process.env.PROFS ? process.env.PROFS.split(',') : null;
const t0 = Date.now(), P = SEEDS.map(profile); console.log('profiles', Math.round((Date.now() - t0) / 1000), 's');

// gear and move levels for a profile, applied to a copy of the save
const GEAR = { none: null, uncommon: ['ironclub', 'reefplate', 'moonbead'], noRare: ['ironclub', 'basaltmail', 'moonbead'], epic: ['worldsplit', 'abyssplate', 'bloomcloak'] };
function prep(st, uids, o) {
  uids.forEach((u, i) => { const a = R.inst(st, u); const gr = R.gearOf(a); Object.keys(gr).forEach((k) => (gr[k] = null)); R.moveSlots(a); a.mv = a.mv.map(() => o.mv); a.lv = 60; });
  if (o.gear) uids.forEach((u) => o.gear.forEach((id) => { const it = R.grantItem(st, id, 'sim'); if (it) R.equip(st, u, it.iid); }));
}
const lines = (p, ls) => ls.map((l) => (['lumifern', 'cannonis', 'emberix'].indexOf(l) >= 0 ? p.trio[['lumifern', 'cannonis', 'emberix'].indexOf(l)] : p.extra[l]));
const PROF = {
  newly60: { label: 'Newly level 60: no gear, moves Lv 1', mv: 1, gear: GEAR.none, team: ['lumifern', 'cannonis', 'emberix'] },
  experienced: { label: 'Experienced: uncommon gear, moves Lv 3', mv: 3, gear: GEAR.uncommon, team: ['lumifern', 'cannonis', 'emberix'] },
  upgraded: { label: 'Highly upgraded: epic gear, moves Lv 5', mv: 5, gear: GEAR.epic, team: ['lumifern', 'cannonis', 'emberix'] },
  noRare: { label: 'No rare equipment: uncommon gear, moves Lv 5', mv: 5, gear: GEAR.noRare, team: ['lumifern', 'cannonis', 'emberix'] },
  imperfect: { label: 'Imperfect tactical play (experienced profile)', mv: 3, gear: GEAR.uncommon, team: ['lumifern', 'cannonis', 'emberix'], pol: 'imperfect' },
  duo: { label: 'Two Aminas (Lumifern + Cannonis), experienced', mv: 3, gear: GEAR.uncommon, team: ['lumifern', 'cannonis'] },
  defensive: { label: 'Defensive: Terraflora, Zeep, Acinus, experienced', mv: 3, gear: GEAR.uncommon, team: ['terraflora', 'zeep', 'acinus'] },
  basic: { label: 'Basic attacks only (experienced profile)', mv: 3, gear: GEAR.uncommon, team: ['lumifern', 'cannonis', 'emberix'], pol: 'basic' },
  oneGuard: { label: 'One guard: Terraflora, Lumifern, Emberix, experienced', mv: 3, gear: GEAR.uncommon, team: ['terraflora', 'lumifern', 'emberix'] },
  guardDuo: { label: 'Guard pair: Terraflora + Lumifern, experienced', mv: 3, gear: GEAR.uncommon, team: ['terraflora', 'lumifern'] },
  guardDuo2: { label: 'Guard pair: Zeep + Emberix, experienced', mv: 3, gear: GEAR.uncommon, team: ['zeep', 'emberix'] },
  swift: { label: 'Other elements: Zephyr, Umbrit, Kairyu, experienced', mv: 3, gear: GEAR.uncommon, team: ['zephyr', 'umbrit', 'kairyu'] },
};
const imperfect = (rng, o) => { const base = trialPolicy(o), basic = g.policy('basic'); return (b) => (b.enemy.charging && rng() < 0.5) || (!b.enemy.charging && rng() < 0.25) ? basic(b) : base(b); };
// one fight's charged hits: the largest as a share of the target's maximum health, guarded or not
function tracked(b, pol) { let turns = 0, maxHit = 0, maxUng = 0; while (!b.over && turns < 400) { const a = pol(b); if (!a) { b.over = true; b.result = 'lose'; break; } const ev = B.act(b, a); if (!b.pending) turns++;
  (ev || []).forEach((x) => { if (x.t === 'hit' && x.who === 'p' && x.big) { const mx = Math.max(1, (B.cur(b) || {}).hpMax || 1); const r = x.dmg / mx; maxHit = Math.max(maxHit, r); if (!x.guarded) maxUng = Math.max(maxUng, r); } }); }
  return { turns, maxHit, maxUng }; }

function eliteAttempt(p, id, t, pr, seed) {
  const st = clone(p.st), rng = seeded(seed); R.rng = rng; const uids = lines(p, pr.team).slice(0, t === 'duo' ? 2 : 3); prep(st, uids, pr);
  const s0 = C.startElite(st, id, t, uids); if (!s0.ok) return { ok: false, refused: s0.reason };
  const pc = { answer: t === 'tactic', req: E.tacReq(id) }, pol = pr.pol === 'basic' ? g.policy('basic') : pr.pol === 'imperfect' ? imperfect(seeded(seed + 7), pc) : trialPolicy(pc);
  let battles = 0, turns = 0, out = null, maxUng = 0;
  while (st.run) { const b = R.createBattle(st, rng); const f = tracked(b, pol); turns += f.turns; maxUng = Math.max(maxUng, f.maxUng); battles++; out = R.resolveBattle(st, b); if (!out.win) break; }
  const ex = (out && out.e21) || {};
  return { ok: !!ex.met, text: ex.met ? null : ex.text || (out && !out.win ? 'defeat at battle ' + (out.battle + 1) : 'other'), minutes: (turns * SECS + battles * 12 + 30) / 60, turns, maxUng, mastery: 0 };
}
function ascFight(p, key, pr, seed) {
  const st = clone(p.st), rng = seeded(seed); R.rng = rng; const uids = lines(p, pr.team); prep(st, uids, pr);
  const c = C.ascCreate(st, key, uids, rng); if (!c.ok) return { refused: c.reason };
  const pol = pr.pol === 'basic' ? g.policy('basic') : pr.pol === 'imperfect' ? imperfect(seeded(seed + 3), {}) : trialPolicy({}); const f = tracked(c.b, pol); const r = C.asc.resolve(st, c.b);
  const hp = c.b.party.reduce((n, q) => n + Math.max(0, q.hp), 0) / c.b.party.reduce((n, q) => n + q.hpMax, 0);
  return { win: r.win, turns: f.turns, hp, maxHit: f.maxHit, maxUng: f.maxUng, minutes: (f.turns * SECS + 32) / 60, mastery: (r.mastery || []).reduce((n, x) => n + x.xp, 0) / uids.length };
}
const many = (fn) => { const rs = []; P.forEach((p, si) => { for (let k = 0; k < N; k++) rs.push(fn(p, p.seed * 1000 + k * 17 + si)); }); return rs; };
const out = { note: 'Phase 21C simulation (tools/p21c-sim.js): rule-level, scripted agent, real rules; not real gameplay, not an iPhone.', profiles: {}, elite: {}, ascended: {}, waywarden: {}, economy: {} };
Object.keys(PROF).forEach((k) => (out.profiles[k] = PROF[k].label));

/* 1. Elite */
if (SEC.indexOf('1') >= 0) D.C21.elite.dungeons.forEach((id) => { out.elite[id] = {};
  D.E21.order.forEach((t) => { out.elite[id][t] = {};
    Object.keys(PROF).filter((k) => !PROFS || PROFS.indexOf(k) >= 0).forEach((k) => { const isDuo = /^(duo|guardDuo)/.test(k); if (isDuo && t !== 'duo') return; if (t === 'duo' && ['newly60', 'experienced', 'upgraded', 'defensive', 'oneGuard'].indexOf(k) < 0 && !isDuo) return;
      const rs = many((p, s) => eliteAttempt(p, id, t, PROF[k], s)); const why = {}; rs.filter((r) => !r.ok).forEach((r) => (why[r.text] = (why[r.text] || 0) + 1));
      out.elite[id][t][k] = { success: pct(rs.filter((r) => r.ok).length, rs.length), minutes: +mean(rs.map((r) => r.minutes)).toFixed(1), maxUnguarded: Math.round(100 * Math.max(...rs.map((r) => r.maxUng))), why }; });
    console.log('elite', id.padEnd(12), t.padEnd(7), Object.keys(out.elite[id][t]).map((k) => k + ' ' + out.elite[id][t][k].success + '%').join(' | ')); }); });

/* 2. Ascended */
if (SEC.indexOf('2') >= 0) D.C21.elite.dungeons.forEach((key) => { out.ascended[key] = {};
  Object.keys(PROF).filter((k) => !PROFS || PROFS.indexOf(k) >= 0).forEach((k) => { const rs = many((p, s) => ascFight(p, key, PROF[k], s)); const w = rs.filter((r) => r.win);
    out.ascended[key][k] = { win: pct(w.length, rs.length), turns: +mean(rs.map((r) => r.turns)).toFixed(1), hpLeft: w.length ? Math.round(100 * mean(w.map((r) => r.hp))) : null, maxCharged: Math.round(100 * Math.max(...rs.map((r) => r.maxHit))), maxUnguarded: Math.round(100 * Math.max(...rs.map((r) => r.maxUng))), minutes: +mean(rs.map((r) => r.minutes)).toFixed(2) }; });
  console.log('ascended', key.padEnd(12), Object.keys(out.ascended[key]).map((k) => k + ' ' + out.ascended[key][k].win + '%/' + out.ascended[key][k].turns + 't/unguarded' + out.ascended[key][k].maxUnguarded + '%').join(' | ')); });

/* 3. the Waywarden */
if (SEC.indexOf('3') >= 0) ['newly60', 'experienced', 'upgraded', 'defensive', 'swift'].forEach((k) => { const rs = many((p, s) => { const st = clone(p.st), rng = seeded(s); R.rng = rng; const uids = lines(p, PROF[k].team); prep(st, uids, PROF[k]);
    if (!E.start(st, 'forgottenroad', 'tactic', uids).ok) return { ok: false }; const pc = { answer: true, req: E.tacReq('forgottenroad') }; const b = R.createBattle(st, rng); const f = tracked(b, trialPolicy(pc)); const o = R.resolveBattle(st, b); return { ok: !!(o.e21 && o.e21.met), turns: f.turns, text: o.e21 && o.e21.text }; });
  const why = {}; rs.filter((r) => !r.ok).forEach((r) => (why[r.text] = (why[r.text] || 0) + 1));
  out.waywarden[k] = { success: pct(rs.filter((r) => r.ok).length, rs.length), turns: +mean(rs.map((r) => r.turns)).toFixed(1), why }; });
console.log('waywarden', JSON.stringify(out.waywarden));

/* 3b. standard Tactical Trials, now opening ready: all 40 at level 60 (guard team, the balanced trio, a swift team) */
if (SEC.indexOf('5') >= 0) { out.tactical = {}; const ALL = ['starter', 'verdant', 'obsidian', 'celestial'].flatMap((i) => D.CAMPAIGN[i].dungeons);
  const T3 = { guard: ['terraflora', 'zeep', 'lumifern'], trio: ['lumifern', 'cannonis', 'emberix'], swift: ['zephyr', 'umbrit', 'kairyu'] };
  ALL.forEach((id) => { out.tactical[id] = {}; Object.keys(T3).forEach((k) => { const rs = many((p, sd) => { const st = clone(p.st), rng = seeded(sd); R.rng = rng; const uids = lines(p, T3[k]); prep(st, uids, PROF.experienced);
      if (!E.start(st, id, 'tactic', uids).ok) return { ok: false }; const pc = { answer: true, req: E.tacReq(id) }, holds0 = 0; const b = R.createBattle(st, rng); const f = tracked(b, trialPolicy(pc)); const o = R.resolveBattle(st, b); return { ok: !!(o.e21 && o.e21.met), turns: f.turns, holds: pc.holds | 0, text: o.e21 && o.e21.text }; });
    const why = {}; rs.filter((r) => !r.ok).forEach((r) => (why[r.text] = (why[r.text] || 0) + 1));
    out.tactical[id][k] = { success: pct(rs.filter((r) => r.ok).length, rs.length), turns: +mean(rs.map((r) => r.turns)).toFixed(1), holds: +mean(rs.map((r) => r.holds)).toFixed(1), why }; }); });
  const agg = (k) => Math.round(mean(ALL.map((id) => out.tactical[id][k].success))), full = (k) => ALL.filter((id) => out.tactical[id][k].success === 100).length;
  console.log('standard tactical (opens ready): guard', agg('guard') + '% (' + full('guard') + '/40 at 100%), trio', agg('trio') + '%, swift', agg('swift') + '%, holds per fight (guard)', +mean(ALL.map((id) => out.tactical[id].guard.holds)).toFixed(2)); }
/* 4. economy: Mastery XP per member per minute (through the real pay-out), and one-time Starlight */
R.M21._simOff = false;
function econ(kind, key, t, pr) { const p = P[0], st = clone(p.st), rng = seeded(8800); R.rng = rng; const uids = lines(p, pr.team).slice(0, t === 'duo' ? 2 : 3); prep(st, uids, pr); const runs = [];
  for (let k = 0; k < 4; k++) { let xp = 0, turns = 0, battles = 0, won = false;
    if (kind === 'elite') { if (!C.startElite(st, key, t, uids).ok) break; const pol = trialPolicy({ answer: t === 'tactic', req: E.tacReq(key) }); while (st.run) { const b = R.createBattle(st, rng); turns += fightWith(b, pol); battles++; const o = R.resolveBattle(st, b); xp += (o.mastery || []).reduce((n, x) => n + x.xp, 0); if (!o.win) break; if (o.e21 && o.e21.met) won = true; } }
    else { const c = C.ascCreate(st, key, uids, rng); if (!c.ok) break; turns += fightWith(c.b, trialPolicy({})); battles++; const o = C.asc.resolve(st, c.b); won = o.win; xp += (o.mastery || []).reduce((n, x) => n + x.xp, 0); }
    runs.push({ xp: xp / uids.length, min: (turns * SECS + battles * 12 + 30) / 60, won }); }
  const rate = (rs) => rs.length ? Math.round(rs.reduce((n, r) => n + r.xp, 0) / Math.max(0.1, rs.reduce((n, r) => n + r.min, 0))) : null;
  return { firstXpPerMinute: rate(runs.slice(0, 1)), repeatXpPerMinute: rate(runs.slice(1)), minutes: +(runs.reduce((n, r) => n + r.min, 0) / Math.max(1, runs.length)).toFixed(1), failures: runs.filter((r) => !r.won).length + '/' + runs.length }; }
const PR = PROF.oneGuard; // a prepared team with one common guard Amina (Terraflora)
if (SEC.indexOf('4') >= 0) D.C21.elite.dungeons.forEach((id) => ['duo', 'endure', 'tactic'].forEach((t) => { out.economy['elite:' + t + ':' + id] = econ('elite', id, t, PR); }));
if (SEC.indexOf('4') >= 0) D.C21.elite.dungeons.forEach((key) => { out.economy['ascended:' + key] = econ('asc', key, null, PR); });
Object.keys(out.economy).forEach((k) => console.log('econ', k.padEnd(26), JSON.stringify(out.economy[k])));
const shop = D.SHOP_COSMETICS().reduce((n, k) => n + D.COSMETICS[k].price, 0), newSl = 12 * D.C21.elite.sl + D.C21.elite.dungeons.reduce((n, k) => n + D.C21.asc[k].sl, 0);
out.economy.starlight = { shop, before21c: 1200, added21c: newSl, total: 1200 + newSl, shareOfShop: Math.round(100 * (1200 + newSl) / shop) };
console.log('starlight', JSON.stringify(out.economy.starlight));
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log('→', OUT, Math.round((Date.now() - t0) / 1000), 's');
