// Phase 20D: The Two Keys, audited on the real engine and data (working tree). Rule-level simulation with scripted
// policies, not real gameplay, not an iPhone. Each scenario is N fights of the full encounter (both stages):
//   teams: experienced tactical, imperfect tactical (misses the guard on half of the charged moves, never heals early),
//   the game's auto-battle, basic attacks only; levels from the 20C/20D arrival saves (rarely fed ~52, fed ~59, 60);
//   gear: none, the free first-clear gear, best gear; elements: the balanced trio, and an unfavourable trio.
// For every fight it records: the winner, the stage each loss happened in, the team's health entering Stage II, turns
// and damage per stage, every charged hit (warned? guarded? share of the target's health), and the cause of each loss.
// Run: node tools/p20d-boss.js [out.json]   Env: N=40
process.env.P17B_LIB = '1';
const fs = require('fs'), path = require('path');
const { Game, loadAt, seeded } = require('./p17b-sim.js');
const g = Game(loadAt(null), '20D'), D = g.D, R = g.R, B = g.B;
const N = +(process.env.N || 40), OUT = process.argv[2] || path.join(__dirname, '..', 'docs', 'audit20d', 'boss.json');
const SPEC = D.DUNGEONS.c_threshold.battles[9];
const BAL = ['lumifern', 'cannonis', 'emberix'];
// the least favourable trio: elements the Keys resist most / that they hit hardest
const els = Object.keys(D.ELEMENTS), lineOf = {}; Object.keys(D.LINES).forEach((l) => { const L = D.LINES[l]; if (!L.legendary && L.el && !lineOf[L.el]) lineOf[L.el] = l; });
const score = (el) => (R.elMult(el, 'light') + R.elMult(el, 'dark')) - (R.elMult('light', el) + R.elMult('dark', el));
// light and dark hit each other for ×1.5 both ways; metal hits light ×1.5. 'No advantage' brings neither; 'two lights'
// faces the Shadow Key's ×1.5 on two members.
const WORST = ['cannonis', 'emberix', 'gaiaroki'], LIGHTS = ['lumifern', 'lumi', 'emberix'], BEST = ['umbrit', 'zeep', 'lumifern'];
const gearFor = (party, kind) => { if (kind === 'none') return; // apply item bonuses directly to the fighters (the engine's own gear maths: percentages of base stats)
  const pick = kind === 'best' ? ['worldsplit', 'basaltmail', 'eclipseorb'] : ['ironclub', 'reefplate', 'moonstone'];
  party.forEach((p) => pick.forEach((id) => { const b = (D.ITEMS[id] || {}).bonus || {}; ['hp', 'atk', 'def', 'spd'].forEach((k) => { if (!b[k]) return; const key = k === 'hp' ? 'hpMax' : k; p[key] = Math.round(p[key] * (1 + b[k])); if (k === 'hp') p.hp = p.hpMax; }); })); };
const policy = (kind, rng) => { const base = g.policy(kind === 'imperfect' ? 'tactical' : kind), basic = g.policy('basic');
  if (kind !== 'imperfect') return base; return (b) => (b.enemy.charging && rng() < 0.5) || (!b.enemy.charging && rng() < 0.25) ? basic(b) : base(b); };
function fight(team, lv, kind, gear, seed) {
  const rng = seeded(seed); R.rng = rng; const party = g.party(team, lv); gearFor(party, gear);
  const b = B.create(party, R.foesFromSpec(SPEC), { rng }); const P = policy(kind, seeded(seed + 999));
  const st = { 1: { turns: 0, taken: 0, dealt: 0 }, 2: { turns: 0, taken: 0, dealt: 0 } }; let stage = 1, entry = null, charges = [], warned = {}, t = 0, lastCause = null;
  while (!b.over && t++ < 500) { const a = P(b); if (!a) break; const res = g.B.act(b, a); const ev = Array.isArray(res) ? res : (res && res.ev) || [];
    st[stage].turns++;
    ev.forEach((e) => {
      if (e.t === 'foeIn') { stage = 2; entry = (e.party || []).reduce((s, [h, m]) => s + h, 0) / (e.party || []).reduce((s, [h, m]) => s + m, 0); }
      if (e.t === 'charge' && e.who === 'e') warned[stage] = (warned[stage] || 0) + 1;
      if (e.t === 'hit') { if (e.who === 'p' || e.who === 'party' || e.who === 0 || e.who === 'pl') {} }
      if (e.t === 'hit' && e.big) { charges.push({ stage, guarded: !!e.guarded, warned: (warned[stage] || 0) > 0, dmg: e.dmg }); warned[stage] = Math.max(0, (warned[stage] || 0) - 1); lastCause = e.guarded ? 'charged move (guarded)' : 'charged move (not guarded)'; }
      else if (e.t === 'hit' && e.dmg > 0) lastCause = lastCause && /charged/.test(lastCause) && e.t === 'hit' ? 'attrition after a charged move' : 'attrition';
    }); }
  const lostStage = b.result === 'win' ? null : stage;
  const hpLeft = b.party.reduce((s, p) => s + Math.max(0, p.hp), 0) / b.party.reduce((s, p) => s + p.hpMax, 0);
  return { win: b.result === 'win', lostStage, entry, turns1: st[1].turns, turns2: st[2].turns, charges, hpLeft, cause: b.result === 'win' ? null : lastCause };
}
function scenario(name, team, lv, kind, gear) {
  const fs_ = []; for (let s = 0; s < N; s++) fs_.push(fight(team, lv, kind, gear, 7000 + s));
  const w = fs_.filter((f) => f.win), ch = fs_.flatMap((f) => f.charges), reached2 = fs_.filter((f) => f.entry != null);
  const bucket = (lo, hi) => { const x = reached2.filter((f) => f.entry >= lo && f.entry < hi); return x.length ? Math.round(100 * x.filter((f) => f.win).length / x.length) + '% of ' + x.length : '—'; };
  const causes = {}; fs_.filter((f) => !f.win).forEach((f) => { const k = 'Stage ' + f.lostStage + ': ' + (f.cause || 'attrition'); causes[k] = (causes[k] || 0) + 1; });
  const r = { name, team: team.join('+'), lv, kind, gear, win: Math.round(100 * w.length / N), reachStage2: Math.round(100 * reached2.length / N), lostInStage1: fs_.filter((f) => f.lostStage === 1).length, lostInStage2: fs_.filter((f) => f.lostStage === 2).length,
    turns: { s1: +(fs_.reduce((a, f) => a + f.turns1, 0) / N).toFixed(1), s2: +(reached2.reduce((a, f) => a + f.turns2, 0) / Math.max(1, reached2.length)).toFixed(1) },
    entryHp: reached2.length ? +(reached2.reduce((a, f) => a + f.entry, 0) / reached2.length).toFixed(2) : null, winByEntryHp: { '<40%': bucket(0, 0.4), '40–70%': bucket(0.4, 0.7), '≥70%': bucket(0.7, 1.01) },
    winMarginHp: w.length ? +(w.reduce((a, f) => a + f.hpLeft, 0) / w.length).toFixed(2) : null, charged: ch.length, unwarned: ch.filter((c) => !c.warned).length, guardedShare: ch.length ? Math.round(100 * ch.filter((c) => c.guarded).length / ch.length) : null, causes };
  console.log(name.padEnd(34), ('win ' + r.win + '%').padEnd(9), 'S2 reached', (r.reachStage2 + '%').padEnd(5), 'lost S1/S2', r.lostInStage1 + '/' + r.lostInStage2, '| turns', r.turns.s1 + '/' + r.turns.s2, '| entry HP', r.entryHp, '| margin', r.winMarginHp, '| unwarned charged hits', r.unwarned, '/', r.charged);
  return r;
}
const out = { note: 'Phase 20D Two Keys audit (tools/p20d-boss.js): rule-level simulation of the full two-stage encounter, ' + N + ' fights per scenario; not real gameplay.', teams: { balanced: BAL, noAdvantage: WORST, twoLights: LIGHTS, favourable: BEST }, spec: { hpMult: SPEC.stages.map((s) => s.hpMult), lv: SPEC.lv, tier: SPEC.tier }, scenarios: [] };
const S = (...a) => out.scenarios.push(scenario(...a));
S('Experienced tactical · fed (59)', BAL, 59, 'tactical', 'none');
S('Experienced tactical · rec 57', BAL, 57, 'tactical', 'none');
S('Experienced tactical · rarely fed (52)', BAL, 52, 'tactical', 'none');
S('Experienced tactical · rarely fed + free gear', BAL, 52, 'tactical', 'free');
S('Imperfect tactical · rec 57', BAL, 57, 'imperfect', 'none');
S('Imperfect tactical · rarely fed (52)', BAL, 52, 'imperfect', 'none');
S('Imperfect tactical · 60', BAL, 60, 'imperfect', 'none');
S('Auto-battle · rec 57', BAL, 57, 'auto', 'none');
S('Auto-battle · 60', BAL, 60, 'auto', 'none');
S('Basic attacks · 60', BAL, 60, 'basic', 'none');
S('Basic attacks · 60 + best gear', BAL, 60, 'basic', 'best');
S('Highly upgraded tactical · 60 + best gear', BAL, 60, 'tactical', 'best');
S('No-advantage trio (water/fire/earth) · tactical 57', WORST, 57, 'tactical', 'none');
S('No-advantage trio · imperfect 57', WORST, 57, 'imperfect', 'none');
S('No-advantage trio · rarely fed (52) tactical', WORST, 52, 'tactical', 'none');
S('Two Light members · imperfect 57', LIGHTS, 57, 'imperfect', 'none');
S('Favourable trio (dark/metal/light) · imperfect 57', BEST, 57, 'imperfect', 'none');
S('Experienced tactical · 55', BAL, 55, 'tactical', 'none');
S('Experienced tactical · 54', BAL, 54, 'tactical', 'none');
S('Imperfect tactical · 55', BAL, 55, 'imperfect', 'none');
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log('→', OUT);
