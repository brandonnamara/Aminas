/* Aminas — Phase 21C: Elite trials, Ascended rematches, the Waywarden's Tactical Trial, prestige rewards and side-mode
   achievements (rules only; the interface is src/ui-elite21c.js). Loaded after src/endgame21b.js.

   ELITE TRIALS (12 objectives). Duo, Endurance and Tactical on the four Island Boss dungeons (the Heartwood, the Elder
   Root, the Forge and the Threshold), with every battle at a FIXED level-60 configuration: each foe's own species,
   moves and mechanics, at level 60 with the Celestial Crown's foe tier (×1.3 health, ×1.18 attack) and guardian health
   no higher than ×1.8. Nothing depends on the player's levels, and no level limit applies to the party. Equipment is
   allowed. Records are separate from the standard trials (st.e21.elite), with their own one-time Starlight.

   THE WAYWARDEN'S TACTICAL TRIAL (correction). Its campaign form has no charged move and 82 health, so a party above
   level 4 defeated it before it raised a barrier. In the Tactical Trial only it now stands at level 60 (the same fixed
   configuration as Elite) and charges Root Crush (an existing guardian move), keeping its two barriers. The objective is
   the standard one: answer every Root Crush it lands, and break each barrier with a special. The campaign encounter is
   unchanged, and completions of the earlier version stay recorded.

   ASCENDED REMATCHES. Optional level-60 versions of the four Island Bosses, selected separately from the standard
   rematches, with their own records. Stronger through tactics, not health: a faster-shifting prism (Heartwood Stag),
   a third barrier (Forest Crown), the Quench Pools' steam (Forge Heart), two barriers on each Key and harder hits
   (The Two Keys, still one continuous two-stage battle with health carried and a full restart on defeat). Every
   charged move keeps its warning and its counters.

   REWARDS (all cosmetic; no stats, items or currencies): Starlight once per Elite trial (25) and per first Ascended win
   (40); a title per Ascended boss; the "Ascendant Light" aura for all four Ascended bosses; the "Elite of the Four
   Isles" title and emblem for all 12 Elite trials; six side-mode achievements (records only). */
(function (root) {
  'use strict';
  const A = root.A, D = A.Data, R = A.Rules, E = R && R.E21, M = R && R.M21, B = R && R.Battle;
  if (!R || !E || !M || !B) return;
  const now = () => (R.now ? R.now() : Date.now()) || 1;
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ================================================================ data */
  D.C21 = {
    elite: { dungeons: ['heartwood', 'v_elderroot', 'o_forge', 'c_threshold'], lv: 60, tier: { hp: 1.3, atk: 1.3 }, bossHpCap: 1.8, sl: 25, repeatRate: 0.75 },
    ascTier: { hp: 1.3, atk: 1.8 },
    // guardian health multipliers for Ascended (the campaign's are 2.2 / 2.25 / 1.75 / 0.95 per Key): set so a
    // prepared party's fight lasts about 8–14 turns (tools/p21c-sim.js)
    ascHp: { heartwood: 2.6, v_elderroot: 1.9, o_forge: 1.7, c_threshold: 1.15 },
    ascAtk: { heartwood: 2.5 }, // the Heartwood Stag is a second-stage form, weaker at level 60 than the other three
    waywarden: { d: 'forgottenroad', move: 'rootcrush' },
    asc: {
      heartwood: { sl: 40, title: 't21_asc_heartwood', make: (s) => Object.assign(s, { hpMult: C.ascHp.heartwood, mech: { type: 'prism', every: 2, els: s.mech.els.slice() } }),
        tip: 'Its element now shifts every two turns, and Prismfall cannot be resisted: guard it, soak it or stun it while it charges. Bring several elements and watch the colour.' },
      v_elderroot: { sl: 40, title: 't21_asc_elderroot', make: (s) => Object.assign(s, { hpMult: C.ascHp.v_elderroot, mech: { type: 'barrier', at: [0.75, 0.5, 0.25], amt: 0.18 } }),
        tip: 'Three barriers now, at three-quarters, half and a quarter health: keep a special ready for each (it announces them a turn ahead). Crown of Thorns is Nature: guard, soak, or switch in Fire, Wind or Metal.' },
      o_forge: { sl: 40, title: 't21_asc_forge', make: (s) => Object.assign(s, { hpMult: C.ascHp.o_forge, field: { type: 'steam', every: 3, n: 1 } }),
        tip: 'Its barriers, and now steam from the quench vents every third turn, slowing both sides (it is braced while charging; a heal clears the steam). Heart of the Forge is Earth: guard, soak, stun, or switch in Nature or Wind.' },
      c_threshold: { sl: 40, title: 't21_asc_keys', make: (s) => { s.stages.forEach((g) => { g.mech = { type: 'barrier', at: [0.66, 0.33], amt: 0.2 }; g.hpMult = C.ascHp.c_threshold; }); return s; },
        tip: 'Still one battle: your health carries from the Light Key to the Shadow Key, which enters charging Closing Door (it cannot be resisted: guard it, or switch in a healthy Amina). Each Key now raises two barriers and hits harder. A defeat restarts the whole encounter.' },
    },
    side: { defHeld: 5, raids: 25, hsSeek: 3, hsHide: 3, hsFull: 15 },
  };
  const C = D.C21;
  // the award aura (not sold: earned by defeating all four Ascended bosses). It is a cosmetic like any other, so wearing it
  // follows the 21A rules (Mastery rank 3), and the shop lists it as earned rather than priced.
  D.COSMETICS.aura_ascendant = { id: 'aura_ascendant', cat: 'aura', name: 'Ascendant Light', price: 0, award: true, look: { hue: 'ascend', prismatic: true }, desc: 'White-gold and violet light, turning slowly. Earned by defeating all four Ascended Island Bosses; it cannot be bought.' };
  D.SHOP_COSMETICS = () => Object.keys(D.COSMETICS).filter((k) => !D.COSMETICS[k].award);
  // award titles (shown with the 21B ones)
  const C21 = (R.C21 = {});
  Object.assign(D.E21.titles, {
    t21_asc_heartwood: { name: 'Heartwood Ascendant', emblem: { icon: 'paw', color: '#a8f07a' }, desc: 'Defeat the Ascended Heartwood Stag.', need: (st) => C21.ascRec(st, 'heartwood').w > 0 },
    t21_asc_elderroot: { name: 'Crown of the Wilds', emblem: { icon: 'crown', color: '#7fd89a' }, desc: 'Defeat the Ascended Forest Crown.', need: (st) => C21.ascRec(st, 'v_elderroot').w > 0 },
    t21_asc_forge: { name: 'Forgeborn', emblem: { icon: 'anvil', color: '#ff9a5a' }, desc: 'Defeat the Ascended Forge Heart.', need: (st) => C21.ascRec(st, 'o_forge').w > 0 },
    t21_asc_keys: { name: 'Keeper of Both Doors', emblem: { icon: 'gate', color: '#e8e4ff' }, desc: 'Defeat The Two Keys, Ascended.', need: (st) => C21.ascRec(st, 'c_threshold').w > 0 },
    t21_elite: { name: 'Elite of the Four Isles', emblem: { icon: 'star', color: '#ffd86b' }, desc: 'All 12 Elite trials.', need: (st) => C21.eliteCount(st) >= 12 },
  });
  C21.awardAura = function (st) {
    if (!M.eligible(st) || M.owns(st, 'aura_ascendant')) return false;
    if (!C.elite.dungeons.every((k) => C21.ascRec(st, k).w > 0)) return false;
    const m = M.rec(st); m.own.aura_ascendant = now(); R.emit('cosmeticAwarded', { id: 'aura_ascendant' }); return true;
  };
  // purchases: the award aura is never sold
  const canBuy0 = M.canBuy;
  M.canBuy = function (st, id) { const c = D.COSMETICS[id]; if (c && c.award) return { ok: false, reason: 'award', text: M.owns(st, id) ? 'You already have this.' : 'Earned by defeating all four Ascended Island Bosses; it cannot be bought.' }; return canBuy0.apply(this, arguments); };

  /* ================================================================ fixed level-60 configurations */
  // a battle spec at the Elite configuration: the same foe, its moves and mechanics, at level 60 with the Celestial tier
  C21.eliteSpec = function (spec, tier) {
    const s = clone(spec), L = C.elite;
    const fix = (x) => { x.lv = L.lv; x.tier = Object.assign({}, tier || L.tier); if (x.boss && x.hpMult) x.hpMult = Math.min(x.hpMult, L.bossHpCap); };
    fix(s); if (s.stages) s.stages.forEach(fix);
    s.e21c = 'elite'; return s;
  };
  C21.isElite = (id) => C.elite.dungeons.indexOf(id) >= 0;
  // the Waywarden in its Tactical Trial: level 60, Root Crush, its own two barriers
  C21.waySpec = function (spec) { const s = C21.eliteSpec(spec); s.move = C.waywarden.move; s.hpMult = Math.min(s.hpMult || 1.3, 1.5); s.e21c = 'waywarden'; return s; };
  // which spec the run in progress fights at this battle (null: the campaign's own)
  C21.specFor = function (st, id, idx) {
    const run = st && st.run, e = run && run.e21, d = D.DUNGEONS[id]; if (!e || !d || !d.battles[idx]) return null;
    if (e.elite && C21.isElite(id)) return C21.eliteSpec(d.battles[idx]);
    if (e.t === 'tactic' && id === C.waywarden.d && d.battles[idx].boss) return C21.waySpec(d.battles[idx]);
    return null;
  };
  const enc0 = R.encounter;
  R.encounter = function (st) { const enc = enc0.apply(this, arguments); if (enc) { const s = C21.specFor(st, enc.dungeon, enc.battle); if (s) enc.spec = s; } return enc; };
  // TACTICAL TRIALS OPEN READY (all 40, and Elite): the guardian's charged move is already charging when the battle
  // begins (shown with the usual warning), and a barrier guardian starts with its barrier up. A stronger party answers
  // on its first turn instead of holding back until the guardian gets round to charging. The objective is unchanged:
  // every charged move it lands answered, each barrier broken by a special. The Shadow Key already enters charging.
  const cb0 = R.createBattle;
  R.createBattle = function (st) {
    const b = cb0.apply(this, arguments), run = st && st.run, e21 = run && run.e21;
    if (b && e21 && e21.t === 'tactic' && b.t21) {
      const e = b.enemy; b.c21open = { charge: false, barrier: false };
      if (e.move) { e.charging = true; e.chargeIn = 0; e.held = false; b.t21.cur = { stage: e.stage || 1, ans: null, sw: false, move: e.move, name: (D.ABILITIES[e.move] || {}).name }; b.c21open.charge = true; }
      if (e.mech && e.mech.type === 'barrier') { e.shield = e.shieldMax = Math.max(1, Math.round(e.hpMax * (e.mech.amt || 0.2))); b.t21.raised++; b.c21open.barrier = true; }
    }
    return b;
  };
  // the Waywarden's requirement and text everywhere they are read (picker, tracker, verdict)
  const bs0 = E.bossSpec;
  E.bossSpec = function (id) { const s = bs0.apply(this, arguments); return id === C.waywarden.d && s ? C21.waySpec(s) : s; };
  const tr0 = E.tacReq;
  E.tacReq = function (id) { if (id === C.waywarden.d) return { answers: 1, none: true, barrier: true, moves: [C.waywarden.move] }; return tr0.apply(this, arguments); };
  const tt0 = E.tacText;
  E.tacText = function (id) { const t = tt0.apply(this, arguments), q = E.tacReq(id); const open = 'It opens ready: its charged move is already charging' + (q.barrier ? ' and its barrier is up' : '') + ', so answer first, then strike. ';
    return (id === C.waywarden.d ? 'In this trial the Waywarden stands at level 60 and charges Root Crush. ' : '') + open + t; };

  /* ================================================================ Elite trials */
  C21.eliteRec = (st) => { const e = E.rec(st); if (!e.elite || typeof e.elite !== 'object') e.elite = {}; if (!e.eliteTries || typeof e.eliteTries !== 'object') e.eliteTries = {}; return e; };
  C21.eliteDone = (st, id, t) => !!(st.e21 && st.e21.elite && st.e21.elite[id] && st.e21.elite[id][t]);
  C21.eliteCount = (st) => C.elite.dungeons.reduce((n, id) => n + D.E21.order.filter((t) => C21.eliteDone(st, id, t)).length, 0);
  C21.canStartElite = function (st, id, t, uids) {
    if (!C21.isElite(id)) return { ok: false, reason: 'notElite', text: 'Elite trials are on the four Island Boss dungeons.' };
    return E.canStart(st, id, t, uids);
  };
  C21.startElite = function (st, id, t, uids) {
    const c = C21.canStartElite(st, id, t, uids); if (!c.ok) return c;
    const r = E.start(st, id, t, uids); if (!r.ok) return r;
    st.run.e21.elite = true; const e = C21.eliteRec(st); e.tries[id][t] = Math.max(0, (e.tries[id][t] | 0) - 1); // counted as an Elite try instead
    e.eliteTries[id] = e.eliteTries[id] || {}; e.eliteTries[id][t] = (e.eliteTries[id][t] | 0) + 1;
    return r;
  };
  C21.status = function (st, id) {
    return { open: E.open(st) && C21.isElite(id) && R.dungeonCleared(st, id), sl: C.elite.sl,
      list: D.E21.order.map((k) => ({ k, name: 'Elite ' + D.E21.trials[k].name, desc: k === 'tactic' ? E.tacText(id) : D.E21.trials[k].desc, done: C21.eliteDone(st, id, k), tries: ((st.e21 && st.e21.eliteTries && st.e21.eliteTries[id]) || {})[k] | 0 })) };
  };
  // resolving an Elite (or Waywarden) battle: the rules see the fixed configuration for the length of the call, so XP,
  // gold and the tracker use the level the foe actually fought at; the campaign data is restored at once
  let eliteCtx = false, repeatCtx = false;
  // an Elite trial already completed pays Mastery at the approved 75% floor when it is run again (first attempts pay in
  // full): repeat Elite runs then earn less Mastery per minute than Survival, the activity meant to lead for it.
  // Only level-60 members (Mastery) are affected; ordinary XP below level 60 is unchanged.
  const xs1 = R.xpScale;
  R.xpScale = function (memberLv) { const k = xs1.apply(this, arguments); return repeatCtx && memberLv >= D.MAX_LEVEL ? Math.min(k, C.elite.repeatRate) : k; };
  const rb0 = R.resolveBattle;
  R.resolveBattle = function (st, b) {
    const run = st && st.run, s = run && C21.specFor(st, run.d, run.battle);
    if (!s) return rb0.apply(this, arguments);
    const d = D.DUNGEONS[run.d], i = run.battle, orig = d.battles[i], was = eliteCtx, rw = repeatCtx; d.battles[i] = s; eliteCtx = !!run.e21.elite; repeatCtx = eliteCtx && C21.eliteDone(st, run.d, run.e21.t);
    let out; try { out = rb0.apply(this, arguments); } finally { d.battles[i] = orig; eliteCtx = was; repeatCtx = rw; }
    if (out && out.e21 && run.e21.elite) { out.e21.elite = true; out.e21.name = 'Elite ' + out.e21.name; }
    return out;
  };
  // one-time Elite reward, separate from the standard record (which an Elite run never writes)
  const cmp0 = E.complete;
  E.complete = function (st, id, t) {
    if (!eliteCtx) return cmp0.apply(this, arguments);
    const e = C21.eliteRec(st); e.elite[id] = e.elite[id] || {}; const fresh = !e.elite[id][t]; let sl = 0;
    if (fresh) { e.elite[id][t] = now(); sl = E.paySl(st, C.elite.sl, 'elite:' + id + ':' + t); R.emit('eliteDone', { d: id, t, sl }); }
    return { fresh, sl, titles: E.awardTitles(st), elite: true };
  };

  /* ================================================================ Ascended rematches */
  C21.ascSpec = function (key) { const x = C.asc[key], d = D.DUNGEONS[key]; if (!x || !d) return null; const s = C21.eliteSpec(d.battles[d.battles.length - 1], Object.assign({}, C.ascTier, C.ascAtk[key] ? { atk: C.ascAtk[key] } : {})); x.make(s); s.e21c = 'ascended'; s.ascended = true; return s; };
  C21.ascRec = (st, key) => { const r = st && st.e21 && st.e21.rmA && st.e21.rmA[key]; return { w: (r && r.w) | 0, l: (r && r.l) | 0, best: (r && r.best) || null, duo: !!(r && r.duo), first: (r && r.first) || null, tries: (r && r.tries) | 0 }; };
  C21.ascList = (st) => E.rmList(st).map((x) => { const s = C21.ascSpec(x.key), a = C.asc[x.key];
    return Object.assign({}, x, { asc: true, lv: 60, hpMult: s.stages ? s.stages[0].hpMult : s.hpMult, tip: a.tip, sl: a.sl, title: D.E21.titles[a.title].name, record: C21.ascRec(st, x.key), open: x.open,
      mech: s.stages ? 'staged' : s.mech ? s.mech.type : null, field: s.field ? s.field.type : null }); });
  C21.ascCreate = function (st, key, uids, rng) {
    if (!C.asc[key]) return { ok: false, reason: 'unknown' };
    if (!E.rmOpen(st, key)) return { ok: false, reason: 'locked', text: E.why.locked };
    if (st.run) return { ok: false, reason: 'busy', text: E.why.busy };
    uids = (uids || []).filter((u, i, a) => R.inst(st, u) && a.indexOf(u) === i).slice(0, 3); if (!uids.length) return { ok: false, reason: 'party', text: E.why.party };
    const spec = C21.ascSpec(key), party = uids.map((u) => R.partyFighter(st, R.inst(st, u)));
    const foes = R.foesFromSpec(spec); (Array.isArray(foes) ? foes : [foes]).forEach((f) => { f.ascended = true; });
    const b = B.create(party, foes, { rng: rng || R.rng });
    b.rm21 = { key, uids: uids.slice(), lv: 60, resolved: false, asc: true }; b.t21 = E.trackNew(b);
    const e = E.rec(st); e.rmA = e.rmA && typeof e.rmA === 'object' ? e.rmA : {}; const r = (e.rmA[key] = e.rmA[key] || {}); r.tries = (r.tries | 0) + 1;
    return { ok: true, b };
  };
  // RELENTLESS (every Ascended boss): as soon as a charged move lands it starts the next charge, so a warned charged move
  // comes every second turn instead of every third. Each is still announced a turn ahead; guard recharges in exactly two
  // turns, so a guard is always ready for it.
  const act0 = B.act;
  B.act = function (b) { const ev = act0.apply(this, arguments);
    if (b && b.enemy && b.enemy.ascended && b.enemy.hp > 0 && !b.over) { const e = b.enemy; if ((ev || []).some((x) => x.t === 'use' && x.who === 'e' && x.boss)) { if (!e.charging && e.chargeIn > 0) e.chargeIn = 0; } }
    return ev; };
  C21.asc = {};
  C21.asc.resolve = function (st, b) {
    if (!b || !b.rm21 || !b.rm21.asc || !b.over || b.rm21.resolved) return { invalid: true };
    b.rm21.resolved = true;
    const key = b.rm21.key, e = E.rec(st), r = (e.rmA[key] = e.rmA[key] || {}), spec = C21.ascSpec(key), a = C.asc[key];
    const out = { rematch: key, asc: true, name: spec.title, win: b.result === 'win', xp: [], gold: 0, food: 0, sl: 0, first: false, record: null, aura: false, tac: b.t21 ? { ok: b.t21.ok, un: b.t21.un, kinds: Object.assign({}, b.t21.kinds) } : null };
    if (!out.win) { r.l = (r.l | 0) + 1; st.stats.losses++; R.emit('ascendedEnd', { key, win: false }); return out; }
    r.w = (r.w | 0) + 1; st.stats.wins++;
    const baseXp = Math.round((20 + 60 * 6) * 1.5);
    E._withFull(() => b.party.forEach((f) => { const inst = R.inst(st, f.uid); if (!inst) return; const alive = f.hp > 0, k = R.xpScale(inst.lv, 60);
      const g = R.addXp(st, inst, Math.round((alive ? baseXp : Math.round(baseXp / 2)) * k));
      out.xp.push({ uid: f.uid, sp: inst.sp, gained: g.gained, capped: !!g.capped, levels: g.levels || [], evolved: g.evolved, evoReady: g.evoReady, alive }); }));
    out.gold = 10 + 60 * 3 + 20; out.food = 10; R.addRes(st, { gold: out.gold, food: out.food });
    const hpL = b.party.reduce((n, f) => n + Math.max(0, f.hp), 0) / Math.max(1, b.party.reduce((n, f) => n + f.hpMax, 0));
    const now1 = { turns: b.turn | 0, hp: Math.round(hpL * 100), n: b.party.length, faints: b.party.filter((f) => f.hp <= 0).length };
    if (!r.best || now1.turns < r.best.turns || (now1.turns === r.best.turns && now1.hp > r.best.hp)) { r.best = now1; out.record = 'best'; }
    if (b.party.length <= 2) r.duo = true;
    if (!r.first) { r.first = now(); out.first = true; out.sl = E.paySl(st, a.sl, 'ascended:' + key); }
    out.titles = E.awardTitles(st); out.aura = C21.awardAura(st); out.now = now1; out.best = r.best;
    R.emit('ascendedEnd', { key, win: true, first: out.first });
    return out;
  };
  if (M._wrapPay) M._wrapPay(C21.asc, 'resolve');

  /* ================================================================ side modes: counted from this update on */
  // Island Defence: held defences (and flawless ones) from simulateDefence; raid wins from the 17D counter (kept since
  // Phase 17D, so older saves count them). Hide & Seek: only rounds played to their end (not skipped, not left).
  C21.side = (st) => { const c = (st.c21 = st.c21 && typeof st.c21 === 'object' ? st.c21 : {}); ['held', 'flawless', 'seek', 'hide', 'full'].forEach((k) => { c[k] = Math.max(0, c[k] | 0); }); return c; };
  if (R.PvP && R.PvP.simulateDefence) { const sd0 = R.PvP.simulateDefence; R.PvP.simulateDefence = function (st) { const r = sd0.apply(this, arguments); if (r && r.ok && st) { const c = C21.side(st); if (r.held) { c.held++; if (r.defendersLeft === D.PVP.defenceSize) c.flawless++; } } return r; }; }
  // older saves: the defence log's last ten entries are real defences, so they count (nothing beyond what the log shows)
  C21.seedFromLog = function (st) { const log = st && st.defence && Array.isArray(st.defence.log) ? st.defence.log : []; const held = log.filter((x) => x && x.kind === 'defence' && x.win).length; if (held) { const c = C21.side(st); if (!c.seeded) { c.held = Math.max(c.held, held); c.seeded = 1; } } };
  const HS = R.HideSeek;
  if (HS) {
    const fin0 = HS.finish; HS.finish = function (m) { if (m && !m.over) m.skipped = true; return fin0.apply(this, arguments); };
    const lv0 = HS.leave; HS.leave = function (m) { if (m && !m.over) m.leftEarly = true; return lv0.apply(this, arguments); };
    const sum0 = HS.summary; HS.summary = function (m, you) { const sm = sum0.apply(this, arguments);
      try { const st = A.State && A.State.state; if (st && m && !m._c21 && m.over && !m.skipped && !m.leftEarly && !m.left) { m._c21 = 1; const c = C21.side(st); c.full++; if (sm.youWon && sm.youSeek) c.seek++; if (sm.youWon && !sm.youSeek) c.hide++; sm.counted21c = true; } } catch (e) { /* records never block results */ }
      return sm; };
  }

  /* ================================================================ achievements (added; none replaced) */
  const raids = (st) => (st.d17 && st.d17.c && st.d17.c.raid) | 0, sd = (st) => st.c21 || {};
  if (D.ACHIEVEMENTS && R.Ach) D.ACHIEVEMENTS.push(
    { id: 'c21_elite1', name: 'Elite', desc: 'Complete an Elite trial.', goal: 1, cur: (st) => C21.eliteCount(st), icon: 'star', c21: true },
    { id: 'c21_elite12', name: 'Elite of the Four Isles', desc: 'Complete all 12 Elite trials.', goal: 12, cur: (st) => C21.eliteCount(st), icon: 'crown', c21: true },
    { id: 'c21_asc1', name: 'Ascended', desc: 'Defeat an Ascended Island Boss.', goal: 1, cur: (st) => C.elite.dungeons.filter((k) => C21.ascRec(st, k).w > 0).length, icon: 'boss', c21: true },
    { id: 'c21_asc4', name: 'Above the Four Isles', desc: 'Defeat all four Ascended Island Bosses.', goal: 4, cur: (st) => C.elite.dungeons.filter((k) => C21.ascRec(st, k).w > 0).length, icon: 'boss', c21: true },
    { id: 'c21_held', name: 'Held the Line', desc: 'Hold your island in ' + C.side.defHeld + ' Island Defence simulations.', goal: C.side.defHeld, cur: (st) => sd(st).held | 0, icon: 'shield', c21: true, side: true },
    { id: 'c21_flawless', name: 'Not One Fell', desc: 'Hold your island with all three defenders still standing.', goal: 1, cur: (st) => sd(st).flawless | 0, icon: 'shield', c21: true, side: true },
    { id: 'c21_raids', name: 'Raider of the Isles', desc: 'Win ' + C.side.raids + ' Island Defence raids (counted since Phase 17D).', goal: C.side.raids, cur: raids, icon: 'swords', c21: true, side: true },
    { id: 'c21_seek', name: 'Keen Eyes', desc: 'Win ' + C.side.hsSeek + ' full rounds of Hide & Seek as the Seeker.', goal: C.side.hsSeek, cur: (st) => sd(st).seek | 0, icon: 'compass', c21: true, side: true },
    { id: 'c21_hide', name: 'Unseen', desc: 'Stay hidden through ' + C.side.hsHide + ' full rounds of Hide & Seek.', goal: C.side.hsHide, cur: (st) => sd(st).hide | 0, icon: 'star', c21: true, side: true },
    { id: 'c21_hsfull', name: 'Regular at the Hollow', desc: 'Play ' + C.side.hsFull + ' full rounds of Hide & Seek (rounds skipped or left do not count).', goal: C.side.hsFull, cur: (st) => sd(st).full | 0, icon: 'compass', c21: true, side: true });
  // the 21B "Every Light" achievement counts the shop's cosmetics only (the award aura is not sold)
  const wd = D.ACHIEVEMENTS.find((a) => a.id === 'e21_wardrobe'); if (wd) { wd.goal = D.SHOP_COSMETICS().length; wd.cur = (st) => D.SHOP_COSMETICS().filter((k) => M.owns(st, k)).length; }
  const sum0m = M.summary; M.summary = function (st) { const x = sum0m.apply(this, arguments); x.owned = D.SHOP_COSMETICS().filter((k) => M.owns(st, k)).length + (M.owns(st, 'aura_ascendant') ? 1 : 0); x.total = D.SHOP_COSMETICS().length; return x; };

  /* ================================================================ save repair */
  // After the 21B repair: keeps shapes, drops what cannot exist, never grants. The award aura stays only when all four
  // Ascended wins are on record; an Elite flag on a run outside the four dungeons voids that attempt.
  C21.repair = function (st) {
    if (!st) return;
    const elig = M.eligible(st);
    if (st.e21 && typeof st.e21 === 'object') {
      const e = st.e21;
      if (e.elite != null) { if (typeof e.elite !== 'object') e.elite = {}; Object.keys(e.elite).forEach((id) => { const x = e.elite[id]; if (!C21.isElite(id) || !x || typeof x !== 'object') { delete e.elite[id]; return; } Object.keys(x).forEach((k) => { if (!D.E21.trials[k] || !x[k]) delete x[k]; else x[k] = +x[k] || 1; }); }); }
      if (e.rmA != null) { if (typeof e.rmA !== 'object') e.rmA = {}; Object.keys(e.rmA).forEach((k) => { const r = e.rmA[k]; if (!C.asc[k] || !r || typeof r !== 'object') { delete e.rmA[k]; return; } r.w = Math.max(0, r.w | 0); r.l = Math.max(0, r.l | 0); r.tries = Math.max(r.w + r.l, r.tries | 0); if (!r.w) { delete r.first; delete r.best; delete r.duo; } }); }
      Object.keys(e.titles || {}).forEach((k) => { if (!D.E21.titles[k] || !D.E21.titles[k].need(st)) delete e.titles[k]; });
      if (e.title && !E.ownsTitle(st, e.title)) e.title = null;
    }
    if (st.m21 && st.m21.own && st.m21.own.aura_ascendant && !(elig && C.elite.dungeons.every((k) => C21.ascRec(st, k).w > 0))) {
      delete st.m21.own.aura_ascendant; (st.aminas || []).forEach((a) => { if (a.cos && a.cos.aura === 'aura_ascendant') { delete a.cos.aura; if (!Object.keys(a.cos).length) delete a.cos; } });
    }
    const run = st.run, x = run && run.e21; if (x && x.elite && (!C21.isElite(run.d) || !elig)) { delete x.elite; if (x.ok) { x.ok = false; x.why = 'changed'; } }
    if (st.c21 != null) { if (typeof st.c21 !== 'object') delete st.c21; else C21.side(st); }
    C21.seedFromLog(st);
  };
  if (A.State && A.State.sanitize) { const san0 = A.State.sanitize; A.State.sanitize = function (st) { const r = san0.apply(this, arguments); try { C21.repair(st); } catch (e) { /* a repair must never block loading */ } return r; }; }
})(typeof window !== 'undefined' ? window : globalThis);
