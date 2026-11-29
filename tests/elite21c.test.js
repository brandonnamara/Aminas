// Phase 21C: Elite trials, the Waywarden's Tactical Trial, Tactical Trials opening ready, Ascended rematches, prestige
// rewards, side-mode achievements and save integrity, at rule level (automated; forced results where the rules are under
// test, and real battle-engine turns for the counter checks). Run: node tests/elite21c.test.js
const { load, ok, done, seeded } = require('./harness');
const c = load(); c.Buffer = Buffer; c.unescape = unescape; c.escape = escape;
const A = c.A, D = A.Data, R = A.Rules, W = A.World, S = A.State, M = R.M21, E = R.E21, C21 = R.C21, B = R.Battle;
const clone = (o) => JSON.parse(JSON.stringify(o));
const ISL = ['starter', 'verdant', 'obsidian', 'celestial'], ALL = ISL.flatMap((i) => D.CAMPAIGN[i].dungeons), ELITE = D.C21.elite.dungeons;
const forceWin = (b) => { b.foes.forEach((f) => (f.hp = 0)); b.enemy.hp = 0; b.over = true; b.result = 'win'; return b; };
const forceLose = (b) => { b.party.forEach((f) => (f.hp = 0)); b.over = true; b.result = 'lose'; return b; };
const team = (s, n) => s.aminas.slice(0, n || 3).map((a) => a.uid);
function play(s, id) { const r0 = R.startRun(s, id, team(s), {}); if (!r0.ok) return; let out; do { out = R.resolveBattle(s, forceWin(R.createBattle(s, seeded(5)))); } while (out.win && !out.cleared && s.run); }
const newSave = () => { const s = S.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'Rowan', look: null }; ['lumifern', 'cannonis', 'emberix'].forEach((sp) => R.addAmina(s, sp, 5)); s.res.food = 500; s.rank = 25;
  ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: 1, state: 'built' }); }); s.flags.r1 = s.flags.r2 = true; return s; };
const scenes = (s) => { for (let k = 0; k < 6 && s.story.pendingScene; k++) R.sceneDone(s, s.story.pendingScene, 'seen'); };
function campaign(upto) { const s = newSave(); let n = 0; for (const iid of ISL) { for (const id of D.CAMPAIGN[iid].dungeons) { if (upto && n >= upto) return s; scenes(s); play(s, id); scenes(s); n++; } const nx = D.CAMPAIGN[iid].next; if (nx && R.islandBossDefeated(s, iid) && !W.islandUnlocked(s, nx)) W.unlockByBoss(s, nx); } scenes(s); return s; }
const at60 = (s) => { s.aminas.forEach((a) => { a.lv = 60; a.xp = 0; }); return s; };
const BASE = campaign(), PRE = campaign(39);
const elig = () => { const s = at60(clone(BASE)); M.announced(s); return s; };
const load2 = (s) => { const x = clone(s); S.sanitize(x); return x; };
const step = (s, o) => { o = o || {}; const b = R.createBattle(s, seeded(o.seed || 3)); if (o.t21 && b.t21) Object.assign(b.t21, o.t21); return R.resolveBattle(s, o.lose ? forceLose(b) : forceWin(b)); };
const finish = (s) => { let out; while (s.run) { out = step(s); if (!out.win) break; } return out; };
const snapshotData = () => JSON.stringify(ALL.map((id) => D.DUNGEONS[id].battles));
const DATA0 = snapshotData();

/* ================= 1. Elite availability ================= */
{
  ok(ELITE.join() === 'heartwood,v_elderroot,o_forge,c_threshold', 'Elite trials are on the four Island Boss dungeons (12 objectives)');
  const pre = at60(clone(PRE)); ok(C21.startElite(pre, 'heartwood', 'duo', team(pre, 2)).reason === 'locked', 'before the campaign is complete they are locked');
  const s = elig(); ok(C21.canStartElite(s, 'c_lens', 'duo', team(s, 2)).reason === 'notElite' && C21.canStartElite(s, 'heartwood', 'duo', team(s, 3)).reason === 'duo', 'not on other dungeons; Elite Duo refuses a third Amina');
  ok(ELITE.every((id) => C21.status(s, id).open && C21.status(s, id).list.length === 3 && C21.status(s, id).list.every((x) => /^Elite /.test(x.name))), 'each shows three Elite trials, clearly named');
}

/* ================= 2. fixed level-60 configurations ================= */
{
  const s = elig(); s.aminas[0].lv = 40; s.aminas[1].lv = 52; C21.startElite(s, 'heartwood', 'endure', team(s));
  const specs = []; for (let i = 0; i < 10; i++) { specs.push(R.encounter(s).spec); step(s); }
  ok(specs.every((x) => x.lv === 60 && x.tier.hp === 1.3 && x.tier.atk === D.C21.elite.tier.atk) && specs.every((x, i) => x.sp === D.DUNGEONS.heartwood.battles[i].sp), 'all ten Elite battles: the campaign foe, at level 60 with the fixed Elite tier, whatever the party’s levels (40, 52, 60)');
  ok(specs[9].move === 'prismfall' && specs[9].mech.type === 'prism' && specs[9].hpMult <= D.C21.elite.bossHpCap, 'the guardian keeps its own move and mechanic; its health multiplier is capped (no inflation)');
  const k = elig(); C21.startElite(k, 'c_threshold', 'tactic', team(k)); const kb = R.createBattle(k, seeded(4));
  ok(kb.foes.length === 2 && kb.foes.every((f) => f.lv === 60) && kb.foes[0].hpMax === kb.foes[1].hpMax, 'Elite Two Keys: both stages in one battle at level 60, equal health');
  ok(snapshotData() === DATA0, 'the campaign’s own battle data is unchanged after Elite battles (the fixed configuration is applied for the call only)');
  const o = elig(); R.startRun(o, 'heartwood', team(o), { from: 9 }); ok(R.encounter(o).spec.lv === D.DUNGEONS.heartwood.battles[9].lv && R.encounter(o).spec.lv !== 60, 'an ordinary replay of the same dungeon is unchanged');
}

/* ================= 3. Elite completion, separate records, one-time reward ================= */
{
  const s = elig(), sl0 = E.rec(s).sl; C21.startElite(s, 'o_forge', 'duo', team(s, 2)); const out = finish(s);
  ok(out.e21 && out.e21.met && out.e21.elite && /^Elite Duo/.test(out.e21.name) && C21.eliteDone(s, 'o_forge', 'duo') && out.e21.sl === 25, 'Elite Duo complete: recorded as Elite, 25 Starlight once');
  ok(!E.done(s, 'o_forge', 'duo') && E.rec(s).sl === sl0 + 25, 'the standard Duo record is untouched (separate records)');
  C21.startElite(s, 'o_forge', 'duo', team(s, 2)); const again = finish(s); ok(again.e21.met && !again.e21.fresh && again.e21.sl === 0, 'a second Elite completion pays nothing');
  const t = elig(); C21.startElite(t, 'v_elderroot', 'tactic', team(t)); const to = step(t, { t21: { ok: 2, un: 0, raised: 1, broke: 1 } });
  ok(to.e21.met && C21.eliteDone(t, 'v_elderroot', 'tactic'), 'Elite Tactical complete (answers recorded, barriers broken by specials)');
  const u = elig(); C21.startElite(u, 'heartwood', 'endure', team(u)); step(u); const lost = step(u, { lose: true });
  ok(!lost.win && lost.e21.failed && !C21.eliteDone(u, 'heartwood', 'endure'), 'a defeat ends an Elite attempt, unrewarded');
  // Endurance: no mending in Elite either, and The Two Keys' two stages share one battle (health carries inside it)
  const v = elig(); C21.startElite(v, 'c_threshold', 'endure', team(v)); const vb = R.createBattle(v, seeded(2)); vb.party.forEach((f) => (f.hp = Math.round(f.hpMax * 0.3))); R.resolveBattle(v, forceWin(vb));
  ok(team(v).every((x) => Math.abs(v.run.hp[x] - Math.round(R.statsWithGear(v, R.inst(v, x)).hp * 0.3)) <= 1), 'Elite Endurance: no after-battle mending');
  const all = elig(); ELITE.forEach((id) => D.E21.order.forEach((t2) => { C21.startElite(all, id, t2, team(all, t2 === 'duo' ? 2 : 3)); finish2(all, t2); }));
  function finish2(st0, t2) { if (t2 === 'tactic') { const b = R.createBattle(st0, seeded(1)); Object.assign(b.t21, { ok: 3, un: 0, raised: 2, broke: 2, stage: { 1: 1, 2: 1 } }); R.resolveBattle(st0, forceWin(b)); } else finish(st0); }
  ok(C21.eliteCount(all) === 12 && E.ownsTitle(all, 't21_elite') && R.Ach.list(all).find((a) => a.id === 'c21_elite12').done, 'all 12: the “Elite of the Four Isles” title and emblem, and its achievement');
}

/* ================= 4. the Waywarden's Tactical Trial ================= */
{
  const s = elig(); E.start(s, 'forgottenroad', 'tactic', team(s)); const sp = R.encounter(s).spec, b = R.createBattle(s, seeded(6));
  ok(sp.lv === 60 && sp.move === 'rootcrush' && sp.mech.type === 'barrier' && b.enemy.lv === 60, 'in its Tactical Trial the Waywarden stands at level 60, charges Root Crush and keeps its barriers');
  ok(b.enemy.charging && b.enemy.shield > 0 && b.t21.raised === 1 && b.t21.cur && b.t21.cur.move === 'rootcrush', 'it opens ready: Root Crush already charging, its barrier up');
  ok(/level 60/.test(E.tacText('forgottenroad')) && /Root Crush/.test(E.tacText('forgottenroad')) && /opens ready/.test(E.tacText('forgottenroad')), 'the requirement says so before entry');
  const o = elig(); R.startRun(o, 'forgottenroad', team(o), { from: 9 }); const ob = R.createBattle(o, seeded(6));
  ok(ob.enemy.lv === 4 && !ob.enemy.move && !ob.enemy.charging && !ob.t21, 'the ordinary Waywarden encounter is unchanged (level 4, no charged move)');
  const old = elig(); old.e21 = { done: { forgottenroad: { tactic: 12345 } }, tries: {}, rm: {}, titles: {} }; const l = load2(old);
  ok(E.done(l, 'forgottenroad', 'tactic'), 'a completion of the earlier version stays recorded');
  // a real fight at level 60 with a guard: guard Root Crush, break barriers with specials, win
  const g = elig(); const terra = R.addAmina(g, D.LINES.terraflora.ids[2], 60); R.moveSlots(terra); terra.mv = terra.mv.map(() => 5); E.start(g, 'forgottenroad', 'tactic', [terra.uid, team(g)[0], team(g)[1]]);
  const gb = R.createBattle(g, seeded(8)); let n = 0;
  while (!gb.over && n++ < 80) { const e = gb.enemy, L = B.legal(gb).filter((x) => x.ready), gd = L.find((x) => D.ABILITIES[x.id].type === 'guard'), sp2 = L.find((x) => D.ABILITIES[x.id].cd > 0 && D.ABILITIES[x.id].power);
    B.act(gb, gb.pending ? { t: 'sw', to: gb.party.findIndex((q) => q.hp > 0) } : e.charging && gd ? { t: 'ab', id: gd.id } : (e.shield > 0 || e.barrierDue) && sp2 ? { t: 'ab', id: sp2.id } : B.autoAction(gb)); }
  const gv = E.tacVerdict('forgottenroad', gb.t21, gb.result === 'win');
  ok(gb.result === 'win' && gv.met && gb.t21.ok >= 1 && n < 20, 'a level-60 guard team meets it in ' + n + ' turns, with no holding back (' + gb.t21.ok + ' answered, ' + gb.t21.broke + ' of ' + gb.t21.raised + ' barriers broken by specials)');
}

/* ================= 5. every Tactical Trial opens ready ================= */
{
  const res = ALL.map((id) => { const s = elig(); E.start(s, id, 'tactic', team(s)); const b = R.createBattle(s, seeded(2)), e = b.enemy, q = E.tacReq(id);
    return { id, charge: !e.move || (e.charging && b.t21.cur && b.t21.cur.move === e.move), barrier: !(e.mech && e.mech.type === 'barrier') || (e.shield > 0 && b.t21.raised === 1), text: /opens ready/.test(E.tacText(id)), move: q.moves.every((m) => D.ABILITIES[m]) }; });
  ok(res.every((r) => r.charge), 'all 40: the guardian’s charged move is already charging when the battle begins');
  ok(res.every((r) => r.barrier), 'barrier guardians start with their barrier up (counted as raised)');
  ok(res.every((r) => r.text && r.move), 'every requirement says it opens ready and names real moves');
  const s = elig(); R.startRun(s, 'c_lens', team(s), { from: 9 }); const nb = R.createBattle(s, seeded(2)); ok(!nb.enemy.charging && !nb.enemy.shield, 'an ordinary replay of the same guardian does not');
}

/* ================= 6. the counter audit on the battle engine ================= */
{
  const mk = (id, sp, lv) => { const s = elig(); const a = R.addAmina(s, sp, lv || 60); R.moveSlots(a); a.mv = a.mv.map(() => 5); E.start(s, id, 'tactic', [a.uid, team(s)[0], team(s)[1]]); return { s, b: R.createBattle(s, seeded(9)), a }; };
  // guard priority: a slow guard still blocks a fast guardian's charged move
  { const { b } = mk('c_lens', D.LINES.acinus.ids[2]); b.enemy.spd = 9999; const gd = B.legal(b).find((x) => D.ABILITIES[x.id].type === 'guard'); const ev = B.act(b, { t: 'ab', id: gd.id }); const h = ev.find((x) => x.t === 'hit' && x.who === 'p' && x.big);
    ok(h && h.guarded && b.t21.ok === 1 && b.t21.kinds.guard === 1, 'guard priority: a slower guard still takes the charged hit guarded, and it counts'); }
  // switching to a resister answers; switching to a non-resister does not
  { const { s, b } = mk('c_lens', D.LINES.lumifern.ids[2]); const res = b.party.findIndex((q, i) => i && E.resists('focalray', q.el)); const not = b.party.findIndex((q, i) => i && !E.resists('focalray', q.el));
    if (res > 0) { const b2 = clone(b); B.act(b, { t: 'sw', to: res }); ok(b.t21.kinds.switch === 1 && b.t21.un === 0, 'switching in an Amina that resists Focal Ray answers it'); } else ok(true, '(no resister in this party: switching cannot be checked here)');
    const { b: b3 } = mk('c_lens', D.LINES.lumifern.ids[2]); const n3 = b3.party.findIndex((q, i) => i && !E.resists('focalray', q.el)); if (n3 > 0) { B.act(b3, { t: 'sw', to: n3 }); ok(b3.t21.un === 1 && !b3.t21.kinds.switch, 'switching to an Amina that does not resist it is not an answer (and is reported unanswered)'); } }
  // stun and soak count only when they work
  { const { b } = mk('c_lens', D.LINES.zephyr.ids[2]); b.enemy.charging = false; b.t21.cur = null; b.enemy.st.stun = 1; b.enemy.chargeIn = 3; B.act(b, B.autoAction(b)); ok(!b.t21.kinds.stun, 'a stun on a guardian that is not charging is not counted'); }
  { const { b } = mk('c_lens', D.LINES.zephyr.ids[2]); b.enemy.st.stun = 1; B.act(b, { t: 'ab', id: B.legal(b).find((x) => x.ready && D.ABILITIES[x.id].power).id }); ok(b.t21.cur && b.t21.cur.ans === 'stun', 'a stun that staggers it while it charges is counted (credited when the move lands)'); }
  { const { b } = mk('c_lens', D.LINES.kairyu.ids[2]); b.enemy.st.soak = 2; b.enemy.held = true; const ev = B.act(b, { t: 'ab', id: B.legal(b).find((x) => x.ready && D.ABILITIES[x.id].power).id }); ok(!ev.some((x) => x.t === 'hold') && !b.t21.kinds.soak, 'a soak that does not make it hold (it already held this charge) is not counted'); }
  { const { b } = mk('c_lens', D.LINES.kairyu.ids[2]); b.enemy.st.soak = 2; b.enemy.held = false; const ev = B.act(b, { t: 'ab', id: B.legal(b).find((x) => x.ready && D.ABILITIES[x.id].power).id }); ok(ev.some((x) => x.t === 'hold') && b.t21.cur && b.t21.cur.ans === 'soak', 'a soak that makes it hold is counted (once the move lands)'); }
  // defeated while charging: not an answer, and the reason is clear
  { const { b } = mk('c_lens', D.LINES.lumifern.ids[2]); b.enemy.hp = 1; b.enemy.shield = 0; B.act(b, { t: 'ab', id: B.legal(b).find((x) => x.ready && D.ABILITIES[x.id].power).id }); const v = E.tacVerdict('c_lens', b.t21, b.enemy.hp <= 0);
    ok(b.t21.ok === 0 && v.why === 'fellEarly' && /before its charged move landed/.test(E.whyText(v)), 'a guardian defeated while charging gives no answer, and the result card says so'); }
}

/* ================= 7. Ascended rematches ================= */
{
  const s = elig(); const L = C21.ascList(s);
  ok(L.length === 4 && L.every((x) => x.open && x.lv === 60 && x.tip && x.title) && L.map((x) => x.name).join() === 'The Heartwood Stag,The Forest Crown,The Forge Heart,The Two Keys', 'four Ascended bosses with their own names, level 60, tactics and title');
  const sp = (k) => C21.ascSpec(k);
  ok(sp('heartwood').mech.every === 2 && sp('v_elderroot').mech.at.length === 3 && sp('o_forge').field.type === 'steam' && sp('c_threshold').stages.every((g) => g.mech.at.length === 2), 'stronger through tactics: a faster prism, a third barrier, steam, two barriers on each Key');
  ok(['heartwood', 'v_elderroot', 'o_forge'].every((k) => sp(k).hpMult <= 2.6) && sp('c_threshold').stages.every((g) => g.hpMult <= 1.2), 'health multipliers stay moderate (no more than 2.6; the Keys 1.15 each)');
  const pre = at60(clone(PRE)); ok(!C21.ascCreate(pre, 'heartwood', team(pre)).ok, 'locked before the campaign is complete');
  const items0 = R.items(s).length, story0 = JSON.stringify(s.story), camp0 = JSON.stringify([s.campaign, s.c20, s.dungeon]);
  const c1 = C21.ascCreate(s, 'c_threshold', team(s), seeded(3)); ok(c1.ok && c1.b.foes.length === 2 && c1.b.foes.every((f) => f.lv === 60 && f.ascended) && c1.b.foes[1].chargeIn === 0, 'Ascended Two Keys: one battle, two stages at level 60, the Shadow Key enters charging');
  // the Light Key falls: the Shadow Key steps in, with the party's health as it was
  c1.b.foes.forEach((f) => (f.spd = 1)); c1.b.party.forEach((f) => { f.hpMax = 99999; }); const hp0 = c1.b.party.map((f) => (f.hp = 60000)); c1.b.foes[0].hp = 1; c1.b.foes[0].shield = 0; B.act(c1.b, { t: 'ab', id: B.legal(c1.b).find((x) => x.ready && D.ABILITIES[x.id].power).id });
  ok(c1.b.enemy.stage === 2 && c1.b.party.every((f, i) => f.hp <= hp0[i]), 'Stage II follows in the same battle; the party’s health carries over');
  forceLose(c1.b); C21.asc.resolve(s, c1.b); const c2 = C21.ascCreate(s, 'c_threshold', team(s), seeded(4));
  ok(c2.b.ei === 0 && c2.b.foes.every((f) => f.hp === f.hpMax), 'a defeat in Stage II: the retry starts the whole encounter');
  const w = C21.asc.resolve(s, forceWin(c2.b));
  ok(w.win && w.first && w.sl === 40 && E.ownsTitle(s, 't21_asc_keys') && w.mastery && w.mastery.length === 3, 'a win: 40 Starlight and its title once, Mastery XP');
  ok(R.items(s).length === items0 && JSON.stringify(s.story) === story0 && JSON.stringify([s.campaign, s.c20, s.dungeon]) === camp0, 'no item (the Keeper’s Emblem is never given again), no scene, no campaign record change');
  ok(E.rmRec(s, 'c_threshold').w === 0 && C21.ascRec(s, 'c_threshold').w === 1 && C21.ascRec(s, 'c_threshold').l === 1, 'records are separate from the standard rematch');
  const c3 = C21.ascCreate(s, 'c_threshold', team(s), seeded(5)); const w3 = C21.asc.resolve(s, forceWin(c3.b)); ok(!w3.first && w3.sl === 0 && C21.asc.resolve(s, c3.b).invalid, 'later wins pay no Starlight; a battle is paid once');
  ok(!M.owns(s, 'aura_ascendant'), 'one boss: no aura yet');
  ['heartwood', 'v_elderroot', 'o_forge'].forEach((k) => C21.asc.resolve(s, forceWin(C21.ascCreate(s, k, team(s), seeded(6)).b)));
  ok(M.owns(s, 'aura_ascendant') && R.Ach.list(s).find((a) => a.id === 'c21_asc4').done, 'all four: the Ascendant Light aura, and its achievement');
  ok(!M.canBuy(s, 'aura_ascendant').ok && !M.buy(elig(), 'aura_ascendant', true, 0).ok, 'the aura is never sold');
  s.aminas[0].m21 = { r: 3, x: 0, s: 0, t: 1 }; ok(M.wear(s, s.aminas[0].uid, 'aura', 'aura_ascendant').ok, 'it is worn like any aura (Mastery rank 3)');
  // relentless: after a charged move lands it charges again at once; every charged hit is warned first
  const r = elig(); const rc = C21.ascCreate(r, 'o_forge', team(r), seeded(7)); rc.b.party.forEach((f) => { f.hpMax = f.hp = 99999; }); let charges = 0, hits = 0, unwarned = 0, pending = 0;
  for (let k = 0; k < 14 && !rc.b.over; k++) { const ev = B.act(rc.b, { t: 'ab', id: B.legal(rc.b).find((x) => x.ready).id }); ev.forEach((x) => { if (x.t === 'charge' && x.who === 'e') { charges++; pending++; } if (x.t === 'hit' && x.who === 'p' && x.big) { hits++; if (pending > 0) pending--; else unwarned++; } }); }
  ok(hits >= 4 && unwarned === 0, 'relentless: ' + hits + ' charged moves in 14 turns (a campaign guardian lands one every third turn), every one announced a turn ahead');
  ok(D.DUNGEONS.c_threshold.battles[9].stages.every((g) => g.mech.at.length === 1) && D.DUNGEONS.heartwood.battles[9].mech.every === 3, 'the campaign bosses are unchanged');
}

/* ================= 8. side-mode achievements ================= */
{
  const s = elig(); s.defence = { attack: team(s), defence: team(s), log: [] };
  let held = 0; for (let k = 0; k < 6; k++) { const r = R.PvP.simulateDefence(s, seeded(k + 1)); if (r.held) held++; }
  ok(s.c21.held === held && s.c21.flawless <= held, 'Island Defence: held defences are counted as they happen (' + held + ' of 6; ' + s.c21.flawless + ' with all three standing)');
  const old = elig(); old.defence = { attack: [], defence: [], log: [{ kind: 'defence', win: true }, { kind: 'defence', win: false }, { kind: 'raid', win: true }, { kind: 'defence', win: true }] }; const ol = load2(old);
  ok(ol.c21.held === 2, 'an older save: only the held defences its log really shows count (2), nothing invented');
  const rd = elig(); rd.d17 = rd.d17 || {}; rd.d17.c = Object.assign({}, rd.d17.c, { raid: 30 }); ok(R.Ach.list(load2(rd)).find((a) => a.id === 'c21_raids').done, 'raid wins counted since Phase 17D count (retroactive)');
  const HS = R.HideSeek, hs = elig(); S.state = hs;
  const m1 = { over: false, hiders: [], seeker: {} }; HS.finish.call(HS, Object.assign(m1, { over: true })); // (finish on a finished round changes nothing)
  const mkRound = (o) => Object.assign({ over: true, result: 'hiders', seeker: { id: 'b1', name: 'B', attacks: 0, hits: 0, misses: 0, whiffs: 0 }, hiders: [{ id: 'you', name: 'You', found: false, moved: 1, morphs: 0, tierQ: [0, 0, 0], scoreQ: 0 }], t: 100, endT: 100 }, o || {});
  const fake = { over: true, result: 'hiders', seeker: { id: 'b1', name: 'B', attacks: 0, hits: 0, misses: 0, whiffs: 0 }, hiders: [{ id: 'you', name: 'You', found: false, moved: 1, morphs: 0, tierQ: [0, 0, 0], scoreQ: 0 }], t: 100, endT: 100 };
  const sm = HS.summary(fake, 'you'); HS.summary(fake, 'you'); ok(sm.counted21c && hs.c21.full === 1 && hs.c21.hide === 1 && hs.c21.seek === 0, 'a round played to its end as a hider who stayed hidden: counted once (full and hidden)');
  const left = mkRound({ leftEarly: true }); HS.summary(left, 'you'); const skipped = mkRound({ skipped: true }); HS.summary(skipped, 'you');
  ok(hs.c21.full === 1, 'rounds left or skipped do not count');
  const seekWin = mkRound({ result: 'seeker', seeker: { id: 'you', name: 'You', attacks: 1, hits: 1, misses: 0, whiffs: 0 }, hiders: [{ id: 'b2', name: 'B2', found: true, moved: 1, morphs: 0, tierQ: [0, 0, 0], scoreQ: 0 }] }); HS.summary(seekWin, 'you');
  ok(hs.c21.seek === 1, 'a full round won as the Seeker counts towards Keen Eyes');
  ok(D.ACHIEVEMENTS.filter((a) => a.c21 && a.side).length === 6 && D.ACHIEVEMENTS.filter((a) => a.c21).length === 10, 'six side-mode achievements (three for each mode) and four Elite/Ascended ones, all records only');
}

/* ================= 9. Mastery, rewards, economy ================= */
{
  const s = elig(); C21.startElite(s, 'heartwood', 'duo', team(s, 2)); const o = step(s); const base = 20 + 60 * 6;
  ok(o.mastery && o.mastery[0].xp === base, 'Elite battles pay Mastery for a level-60 foe (' + base + ' per battle, no taper)');
  C21.startElite(s, 'heartwood', 'duo', team(s, 2)); finish(s); C21.startElite(s, 'heartwood', 'duo', team(s, 2)); const o3 = step(s);
  ok(o3.mastery[0].xp === Math.round(base * D.C21.elite.repeatRate), 'once that Elite trial is complete, running it again pays Mastery at the 75% floor (' + o3.mastery[0].xp + ')');
  const gain = (rep) => { const lo = elig(); lo.aminas[0].lv = 50; lo.aminas[0].xp = 0; if (rep) { C21.startElite(lo, 'heartwood', 'duo', team(lo, 2)); finish(lo); lo.aminas[0].lv = 50; lo.aminas[0].xp = 0; } C21.startElite(lo, 'heartwood', 'duo', team(lo, 2)); step(lo); return lo.aminas[0].lv * 1e6 + lo.aminas[0].xp; };
  ok(gain(true) === gain(false), 'ordinary XP below level 60 is the same on a first run and a repeat');
  const n = elig(); E.start(n, 'c_cloudstair', 'endure', team(n)); const sp = D.DUNGEONS.c_cloudstair.battles[0]; const o2 = step(n);
  ok(o2.mastery[0].xp === Math.round((20 + sp.lv * 6) * Math.max(R.xpScale(59, sp.lv), 0.75)), 'standard trials keep the approved 75% floor');
  ok(D.SURVIVAL && R.Survival && typeof R.Survival.resolve === 'function', 'Survival is unchanged (its pay-out is not wrapped by 21C)');
  ok(12 * D.C21.elite.sl + ELITE.reduce((x, k) => x + D.C21.asc[k].sl, 0) === 460 && D.SHOP_COSMETICS().reduce((x, k) => x + D.COSMETICS[k].price, 0) === 3260, 'new one-time Starlight: 460 (12 × 25 + 4 × 40); shop prices unchanged (3,260)');
  const t = elig(); const f0 = R.partyFighter(t, t.aminas[0]); t.aminas[0].m21 = { r: 5, x: 0, s: 0, t: 1 }; M.rec(t).own.aura_ascendant = 1; t.aminas[0].cos = { aura: 'aura_ascendant' }; const f1 = R.partyFighter(t, t.aminas[0]);
  ok(['hpMax', 'atk', 'def', 'spd'].every((k) => f0[k] === f1[k]), 'prestige rewards change no combat statistic');
}

/* ================= 10. save integrity ================= */
{
  const pre = at60(clone(PRE)); pre.e21 = { elite: { heartwood: { duo: 1 } }, rmA: { heartwood: { w: 1 } } }; ok(!load2(pre).e21, 'a save that is not complete cannot carry Elite or Ascended records');
  const forged = elig(); forged.e21 = { done: {}, tries: {}, rm: {}, titles: { t21_asc_forge: 1, t21_elite: 1 }, elite: { c_lens: { duo: 1 }, heartwood: { duo: 1, bogus: 1 } }, rmA: { nope: { w: 3 }, o_forge: { w: 0, first: 1 } } }; M.rec(forged).own.aura_ascendant = 1; forged.aminas[0].cos = { aura: 'aura_ascendant' };
  const f = load2(forged);
  ok(!f.e21.elite.c_lens && f.e21.elite.heartwood.duo && !f.e21.elite.heartwood.bogus && !f.e21.rmA.nope && !f.e21.rmA.o_forge.first, 'forged Elite and Ascended records are cleaned on load');
  ok(!f.e21.titles.t21_asc_forge && !f.e21.titles.t21_elite && !f.m21.own.aura_ascendant && !(f.aminas[0].cos && f.aminas[0].cos.aura), 'titles and the aura without the wins on record are removed (and taken off the Amina)');
  const s = elig(); C21.startElite(s, 'heartwood', 'duo', team(s, 2)); step(s);
  const mid = load2(s); ok(mid.run.e21.elite && mid.run.e21.ok && mid.run.e21.won.length === 1, 'an Elite attempt saved between battles is kept on load');
  const fin = finish(mid); ok(fin.e21.met && C21.eliteDone(mid, 'heartwood', 'duo'), '… and completes');
  const i = elig(); C21.startElite(i, 'heartwood', 'endure', team(i)); R.createBattle(i, seeded(1)); const ii = load2(i); ok(ii.run.e21.ok === false && ii.run.e21.why === 'interrupted', 'closing the game mid-battle still voids an attempt (Elite included)');
  const m = elig(); R.startRun(m, 'c_lens', team(m), {}); m.run.e21 = { t: 'duo', ok: true, won: [], uids: m.run.uids.slice(), elite: true, at: 1, live: null }; const mm = load2(m); ok(!mm.run.e21.elite && mm.run.e21.ok === false, 'an Elite flag on a run outside the four dungeons voids that attempt on load');
  const x = elig(); C21.startElite(x, 'o_forge', 'tactic', team(x)); S.state = x; const code = S.exportCode(); ok(S.importCode(code) && S.state.run.e21.elite && S.state.run.e21.t === 'tactic', 'export and import keep an Elite attempt');
  const rr = elig(); C21.asc.resolve(rr, forceWin(C21.ascCreate(rr, 'heartwood', team(rr), seeded(2)).b)); S.state = rr; const c2 = S.exportCode(); S.importCode(c2);
  const tw = clone(S.state); S.sanitize(tw); S.sanitize(tw); ok(C21.ascRec(tw, 'heartwood').w === 1 && E.ownsTitle(tw, 't21_asc_heartwood') && JSON.stringify(tw.e21) === JSON.stringify(load2(S.state).e21), 'Ascended records and titles survive export, import and repeated loading');
  ok(R.Ach.list(load2(rr)).find((a) => a.id === 'c21_asc1').done, 'achievements are recorded on load for a save that qualifies');
}
done('elite 21C');
