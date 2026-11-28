/* Phase 20D: campaign polish (rules side, no DOM).
   1. Progression guidance in the party picker. When the chosen party is clearly below a dungeon's recommended level,
      it says what the save already has to close the gap: unworn gear that fits an empty slot, and food for Honey Feasts.
      (The 20D investigation found that a rarely-fed save arrives on the Celestial Crown with ~15,000 food unspent and
      ~30 pieces of free first-clear gear unworn; wearing that gear alone removed every loss and replay in simulation.)
   2. Why a battle was lost. The engine already reports every event; this keeps a small tally per battle (charged hits
      taken unguarded, the Aminas a charged move knocked out, the stage reached) and turns it into one specific tip on
      the defeat screen, instead of the general one.
   Nothing here changes a number in combat, the XP formula, enemy levels or rewards. */
(function (root) {
  const A = root.A, D = A.Data, R = A.Rules, B = R.Battle;

  /* ---------- 1. progression guidance ---------- */
  const SLOTS = ['weapon', 'armour', 'charm'];
  // pieces of unworn gear that could fill an empty slot on one of these Aminas
  R.spareGear = function (st, uids) {
    const free = R.items(st).filter((it) => D.ITEMS[it.id] && !R.wearer(st, it.iid));
    let n = 0; const left = {}; SLOTS.forEach((sl) => { left[sl] = free.filter((it) => D.ITEMS[it.id].slot === sl).length; });
    uids.forEach((u) => { const a = R.inst(st, u); if (!a) return; const gear = R.gearOf(a); SLOTS.forEach((sl) => { if (!gear[sl] && left[sl] > 0) { left[sl]--; n++; } }); });
    return n;
  };
  R.levelAdvice = function (st, id, uids) {
    const d = D.DUNGEONS[id]; if (!d || !uids.length) return null;
    const avg = uids.reduce((m, u) => m + ((R.inst(st, u) || {}).lv || 0), 0) / uids.length, gap = d.recommended - avg;
    if (gap < 2) return null;
    const spare = R.spareGear(st, uids), feasts = Math.floor(((st.res && st.res.food) || 0) / D.SNACKS.feast.food), capped = uids.every((u) => (R.inst(st, u) || {}).lv >= R.levelCap(st));
    const bits = [];
    if (spare > 0) bits.push('Your bag has gear for ' + spare + ' empty slot' + (spare === 1 ? '' : 's') + ' on this party: equip it at the Old Forge.');
    if (feasts >= 3 && !capped) bits.push('You have ' + Math.floor(st.res.food).toLocaleString('en-GB') + ' food: a few Honey Feasts close the gap quickly.');
    if (!bits.length) bits.push('Replaying a dungeon you have cleared also earns experience.');
    return { k: 'level', gap: Math.round(gap), spare, feasts, t: 'This party is about ' + Math.round(gap) + ' level' + (Math.round(gap) === 1 ? '' : 's') + ' below the recommendation. ' + bits.join(' ') };
  };
  // (shown in the party picker as its own line, beside the Phase 17D party advice, which is unchanged)

  /* ---------- 2. why a battle was lost ---------- */
  const act0 = B.act;
  B.act = function (b) {
    const before = b.party.map((p) => p.hp), r = act0.apply(this, arguments), ev = Array.isArray(r) ? r : (r && r.ev) || [];
    const w = b.why || (b.why = { unguarded: 0, guarded: 0, ko: [], stage: 1 });
    let big = null; ev.forEach((e) => { if (e.t === 'hit' && e.big && e.who === 'p' && e.dmg > 0) { if (e.guarded) w.guarded++; else { w.unguarded++; big = e; } } if (e.t === 'foeIn' && e.stage) w.stage = e.stage; });
    if (big) b.party.forEach((p, i) => { if (before[i] > 0 && p.hp <= 0) w.ko.push({ name: p.name, move: (D.ABILITIES[b.enemy.move] || {}).name || 'a charged move', el: (D.ABILITIES[b.enemy.move] || {}).el }); });
    return r;
  };
  // the best answer a party has to a charged move: guard, then soak, then stun (stun only works on a charging guardian)
  R.counterOf = function (fighters) { const has = (pred) => (fighters || []).some((f) => f && f.hp > 0 !== false && (f.abil || []).some((id) => D.ABILITIES[id] && pred(D.ABILITIES[id])));
    return has((x) => x.type === 'guard') ? 'guard' : has((x) => x.fx && x.fx.k === 'soak') ? 'soak' : has((x) => x.fx && x.fx.k === 'stun' && !x.boss) ? 'stun' : 'none'; };
  // the party picker's guardian brief, for a guardian in stages: name both charged moves, and this party's answer
  const brief0 = R.bossBrief;
  if (brief0) R.bossBrief = function (st, id, uids) { const r = brief0.apply(this, arguments), d = D.DUNGEONS[id], boss = d && d.battles[d.battles.length - 1];
    if (!r || !boss || !boss.stages) return r;
    const names = boss.stages.map((x) => D.ABILITIES[x.move].name).join(' and '), party = (uids || []).map((u) => R.inst(st, u)).filter(Boolean).map((a) => R.partyFighter(st, a)), c = R.counterOf(party);
    const els = boss.stages.map((x) => D.SPECIES[x.sp].el), hits = party.filter((f) => els.some((e) => R.elMult(f.el, e) > 1.01)).length;
    const keep = (r.advice || []).filter((x) => !/weakness|resisted by it|guard when it charges|Soak it to hold back|No guard or soak move/.test(x.t));
    const counter = { guard: { k: 'good', t: 'You can guard ' + names + '. The Shadow Key arrives already gathering itself: guard straight away.' },
      soak: { k: 'good', t: 'You can soak a Key before it gathers itself. The Shadow Key arrives already gathering itself, so bring a healthy Amina into Stage II.' },
      stun: { k: 'tip', t: 'You can try to stun a Key while it gathers itself. The Shadow Key arrives already gathering itself, so bring a healthy Amina into Stage II.' },
      none: { k: 'bad', t: 'Nothing in this party guards or soaks against ' + names + '. Switch a healthy Amina in before each lands.' } }[c];
    r.advice = (r.known ? [hits ? { k: 'good', t: hits + ' of your party ' + (hits === 1 ? 'hits' : 'hit') + ' one of the Keys hard.' } : { k: 'bad', t: 'Nobody in your party hits either Key hard.' }] : []).concat(keep, [counter]);
    return r; };
  R.lossWhy = function (st, b) {
    if (!b || b.result === 'win' || !b.why) return null;
    const w = b.why, e = b.enemy || {}, tips = [], staged = e.stages > 1;
    if (staged) tips.push(w.stage >= 2 ? 'You reached Stage II, the ' + e.name.replace(/^The /, '') + '. A defeat in either stage starts the whole encounter again, so bring a healthy team into Stage II.' : 'The ' + e.name.replace(/^The /, '') + ' held. Stage II follows when it falls, in the same battle.');
    // the counter this party actually has (only a few lines can guard; soaking and stunning answer charged moves too)
    const c = R.counterOf(b.party);
    const how = { guard: 'When a foe starts gathering itself, guard: a guard takes three-quarters of the hit.', soak: 'Soak a foe before it starts gathering itself and its charged move is held back.', stun: 'A charging guardian can be stunned: try your stunning move while it gathers itself, or switch a healthy Amina in before the move lands.',
      none: 'Nobody in this party can guard or soak. Switch a healthy Amina in before a charged move lands, or bring one that can guard (the Acinus, Sylvaneer, Terraflora and Zeep lines) or soak (Cannonis, Kairyu, Aquaflora).' }[c];
    if (w.ko.length) { const k = w.ko[w.ko.length - 1]; tips.push(k.move + ' knocked out ' + k.name + (c === 'guard' ? ' while it was not guarding. ' : '. ') + how); }
    else if (w.unguarded >= 2 && w.guarded === 0) tips.push('Every charged move landed in full. ' + how);
    if (staged && !w.ko.length) tips.push('Light and Dark Aminas hit the Keys hard, but the other Key hits them hard too.');
    const d = st.run && D.DUNGEONS[st.run.d], uids = (st.run && st.run.uids) || [];
    const lvA = d && R.levelAdvice(st, st.run.d, uids); if (lvA) tips.push(lvA.t);
    return tips.length ? { stage: w.stage, staged, ko: w.ko.slice(-3), unguarded: w.unguarded, guarded: w.guarded, tips: tips.slice(0, 2) } : null;
  };
  const res0 = R.resolveBattle;
  R.resolveBattle = function (st, b) { const why = b && b.result !== 'win' ? R.lossWhy(st, b) : null; const out = res0.apply(this, arguments); if (out && !out.win && why) out.why = why; return out; };
})(typeof window !== 'undefined' ? window : globalThis);
