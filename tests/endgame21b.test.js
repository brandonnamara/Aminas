// Phase 21B: advanced trials, Island Boss rematches, endgame achievements, the cosmetic audit and save integrity, at
// rule level (automated). Forced battle results where the rules, not the fights, are under test; the charged-move
// tracker is tested on the battle engine's own events; whole fights are in tools/p21b-sim.js.
// Run: node tests/endgame21b.test.js
const { load, ok, done, seeded } = require('./harness');
const c = load(); c.Buffer = Buffer; c.unescape = unescape; c.escape = escape; const A = c.A, D = A.Data, R = A.Rules, W = A.World, S = A.State, C = R.C20, M = R.M21, E = R.E21, B = R.Battle;
const clone = (o) => JSON.parse(JSON.stringify(o));
const ISL = ['starter', 'verdant', 'obsidian', 'celestial'], ALL = ISL.flatMap((i) => D.CAMPAIGN[i].dungeons);
const forceWin = (b) => { b.foes.forEach((f) => (f.hp = 0)); b.enemy.hp = 0; b.over = true; b.result = 'win'; return b; };
const forceLose = (b) => { b.party.forEach((f) => (f.hp = 0)); b.over = true; b.result = 'lose'; return b; };
const team = (s, n) => s.aminas.slice(0, n || 3).map((a) => a.uid);
function play(s, id) { const r0 = R.startRun(s, id, team(s), {}); if (!r0.ok) return { ok: false }; let out; do { out = R.resolveBattle(s, forceWin(R.createBattle(s, seeded(5)))); } while (out.win && !out.cleared && s.run); return out; }
const newSave = () => { const s = S.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'Rowan', look: null }; ['lumifern', 'cannonis', 'emberix'].forEach((sp) => R.addAmina(s, sp, 5)); s.res.food = 500; s.rank = 25;
  ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: 1, state: 'built' }); }); s.flags.r1 = s.flags.r2 = true; return s; };
const scenes = (s) => { for (let k = 0; k < 6 && s.story.pendingScene; k++) R.sceneDone(s, s.story.pendingScene, 'seen'); };
function campaign(upto) { const s = newSave(); let n = 0;
  for (const iid of ISL) { for (const id of D.CAMPAIGN[iid].dungeons) { if (upto && n >= upto) return s; scenes(s); play(s, id); scenes(s); n++; } const nx = D.CAMPAIGN[iid].next; if (nx && R.islandBossDefeated(s, iid) && !W.islandUnlocked(s, nx)) W.unlockByBoss(s, nx); }
  scenes(s); return s; }
const at60 = (s) => { s.aminas.forEach((a) => { a.lv = 60; a.xp = 0; }); return s; };
const BASE = campaign(), PRE = campaign(39);
const elig = () => { const s = at60(clone(BASE)); M.announced(s); return s; };
const load2 = (s) => { const x = clone(s); S.sanitize(x); return x; }; // a save written and loaded again
// one battle of the run in progress: hurt (party at a share of health), forced win (or loss)
function step(s, o) { o = o || {}; const b = R.createBattle(s, seeded(o.seed || 3)); if (o.hurt != null) b.party.forEach((f) => (f.hp = Math.max(1, Math.round(f.hpMax * o.hurt)))); if (o.faint) b.party[0].hp = 0; if (o.t21 && b.t21) Object.assign(b.t21, o.t21); return R.resolveBattle(s, o.lose ? forceLose(b) : forceWin(Object.assign(b, { over: true }))); }
function finish(s) { let out; while (s.run) { out = step(s); if (!out.win) break; } return out; }

/* ================= 1. availability and gating ================= */
{
  ok(!E.open(PRE) && E.open(BASE) && E.open(elig()), 'trials and rematches open only after the main campaign is complete');
  const pre = at60(clone(PRE)); const r = E.canStart(pre, 'heartwood', 'duo', team(pre, 2));
  ok(!r.ok && r.reason === 'locked', 'before completion a trial is refused (locked), even for a cleared dungeon');
  ok(!E.rmOpen(pre, 'heartwood') && !E.rmCreate(pre, 'heartwood', team(pre)).ok, 'and so is a rematch');
  const s = elig();
  ok(ALL.length === 40 && ALL.every((id) => E.status(s, id).open && E.status(s, id).list.length === 3), 'all 40 dungeons offer all three trials (120 objectives)');
  ok(ALL.every((id) => E.status(s, id).list.every((x) => x.desc && x.desc.length > 20)), 'every trial has its requirement in words, before entry');
  ok(E.canStart(s, 'heartwood', 'duo', team(s, 3)).reason === 'duo' && E.canStart(s, 'heartwood', 'duo', team(s, 2)).ok && E.canStart(s, 'heartwood', 'duo', team(s, 1)).ok, 'Duo: three Aminas are refused before entry; one or two are accepted');
  ok(E.canStart(s, 'heartwood', 'nope', team(s)).reason === 'unknown' && E.canStart(s, 'heartwood', 'duo', []).reason === 'party', 'an unknown trial or an empty party is refused');
  E.start(s, 'heartwood', 'duo', team(s, 2)); ok(E.canStart(s, 'c_lens', 'endure', team(s)).reason === 'busy', 'only one run at a time');
  ok(s.run.uids.length === 2 && s.run.e21.t === 'duo' && s.run.start === 0, 'a Duo attempt is an ordinary full replay with two Aminas');
}

/* ================= 2. Duo Trial ================= */
{
  const s = elig(), id = 'c_twinhall', m0 = M.rec(s).sl, earned0 = M.rec(s).earned;
  ok(E.start(s, id, 'duo', team(s, 2)).ok, 'Duo attempt started');
  const mid = step(s); ok(mid.win && mid.e21 && !mid.e21.met && !mid.e21.failed && s.run.e21.won.length === 1, 'after battle 1: still eligible, one battle won, nothing paid yet');
  const out = finish(s);
  ok(out.cleared && out.e21 && out.e21.met && out.e21.fresh && out.e21.sl === E.slFor(id) && E.done(s, id, 'duo'), 'all ten battles won with two: complete, Starlight paid (' + E.slFor(id) + ')');
  const rk = (st0) => st0.m21.log.filter((x) => x.k === 'earn' && !x.why).reduce((n, x) => n + x.n, 0); // Starlight from Mastery ranks in the same battles
  ok(M.rec(s).sl === m0 + E.slFor(id) + rk(s) && M.rec(s).earned === earned0 + E.slFor(id) + rk(s) && E.rec(s).sl === E.slFor(id), 'paid into the 21A Starlight balance, counted as earned');
  ok(out.reward && out.reward.gold > 0 && out.challenges && out.challenges.met.flawless, 'the ordinary clear reward and the standard challenges still apply');
  E.start(s, id, 'duo', team(s, 2)); const again = finish(s);
  ok(again.e21.met && !again.e21.fresh && again.e21.sl === 0 && E.rec(s).sl === E.slFor(id) && s.m21.log.filter((x) => /^trial:/.test(x.why || '')).length === 1, 'a second completion pays no Starlight (one-time)');
  const sv = load2(s); ok(E.done(sv, id, 'duo') && M.rec(sv).sl === M.rec(s).sl, 'the completion and the balance survive saving and loading');
}

/* ================= 3. Endurance Trial ================= */
{
  const s = elig(), id = 'c_cistern';
  const norm = clone(s); R.startRun(norm, id, team(norm), {}); step(norm, { hurt: 0.3 });
  const mx = (st0, u) => R.statsWithGear(st0, R.inst(st0, u)).hp;
  ok(team(norm).every((u) => Math.abs(norm.run.hp[u] - Math.min(mx(norm, u), Math.round(mx(norm, u) * 0.3) + Math.round(mx(norm, u) * 0.4))) <= 1), 'an ordinary replay: 30% health after a win, +40% after-battle mending');
  E.start(s, id, 'endure', team(s)); const o1 = step(s, { hurt: 0.3 });
  ok(team(s).every((u) => Math.abs(s.run.hp[u] - Math.round(mx(s, u) * 0.3)) <= 1) && o1.e21.noMend, 'Endurance: no after-battle mending (health stays at 30%)');
  step(s, { hurt: 0.3 }); const o3 = step(s, { hurt: 0.3 });
  ok(o3.sectionDone && team(s).every((u) => Math.abs(s.run.hp[u] - Math.min(mx(s, u), Math.round(mx(s, u) * 0.3) + Math.round(mx(s, u) * 0.5))) <= 1), 'the spring at a section end still restores half');
  const o4 = step(s, { hurt: 0.5, faint: true }); const u0 = s.run.uids.find((u) => true);
  ok(o4.win && Math.abs(s.run.hp[team(s)[0]] - Math.round(mx(s, team(s)[0]) * 0.2)) <= 1, 'a fainted Amina still gets up at 20% after a won battle');
  const fin = finish(s); ok(fin.e21.met && E.done(s, id, 'endure'), 'all ten won: Endurance complete');
  // a defeat ends it, with the reason
  const s2 = elig(); E.start(s2, id, 'endure', team(s2)); step(s2); const lost = step(s2, { lose: true });
  ok(!lost.win && lost.e21 && lost.e21.failed && /defeated/.test(lost.e21.text) && !s2.run && !E.done(s2, id, 'endure'), 'a defeat ends the attempt and says why; nothing is awarded');
  ok(Object.keys(D.SNACKS).every((k) => !D.SNACKS[k].heal && !D.SNACKS[k].hp), 'audit: snacks give XP only (no healing to restrict)');
}

/* ================= 4. the charged-move tracker (Tactical) ================= */
{
  const fake = (stage) => { const b = { enemy: { stage: stage || 1 }, t21: E.trackNew() }; return b; };
  const T = (b, ev, pre) => E.track(b, null, ev, pre || { charging: true });
  let b = fake(); T(b, [{ t: 'charge', who: 'e', abName: 'X' }], { charging: false }); T(b, [{ t: 'hit', who: 'p', big: true, guarded: true }]);
  ok(b.t21.ok === 1 && b.t21.kinds.guard === 1 && b.t21.un === 0, 'a guard that takes the charged hit is an answer');
  b = fake(); T(b, [{ t: 'charge', who: 'e' }], { charging: false }); T(b, [{ t: 'hold', who: 'e' }]); T(b, [{ t: 'hit', who: 'p', big: true }]);
  ok(b.t21.ok === 1 && b.t21.kinds.soak === 1, 'a soak that makes it hold is an answer (even though the move lands a turn later)');
  b = fake(); T(b, [{ t: 'charge', who: 'e' }], { charging: false }); T(b, [{ t: 'stunned', who: 'e', stagger: true }]); T(b, [{ t: 'hit', who: 'p', big: true }]);
  ok(b.t21.ok === 1 && b.t21.kinds.stun === 1, 'a stun that staggers it while charging is an answer');
  b = fake(); T(b, [{ t: 'stunned', who: 'e', stagger: true }], { charging: false }); ok(b.t21.ok === 0, 'a stun when it is not charging is not');
  b = fake(); T(b, [{ t: 'charge', who: 'e' }], { charging: false }); T(b, [{ t: 'switch', who: 'p' }, { t: 'hit', who: 'p', big: true, eff: 'weak' }]);
  ok(b.t21.ok === 1 && b.t21.kinds.switch === 1, 'switching in an Amina that resists the move is an answer');
  b = fake(); T(b, [{ t: 'charge', who: 'e' }], { charging: false }); T(b, [{ t: 'switch', who: 'p' }, { t: 'hit', who: 'p', big: true, eff: 'normal' }]);
  ok(b.t21.ok === 0 && b.t21.un === 1, 'switching to an Amina that does not resist it is not');
  b = fake(); T(b, [{ t: 'charge', who: 'e', abName: 'Focal Ray' }], { charging: false }); T(b, [{ t: 'hit', who: 'p', big: true }]);
  ok(b.t21.un === 1 && b.t21.missed[0] === 'Focal Ray', 'an unanswered charged move is recorded by name');
  b = fake(); T(b, [{ t: 'charge', who: 'e' }], { charging: false }); T(b, [{ t: 'hit', who: 'e' }, { t: 'faint', who: 'e' }]);
  ok(b.t21.ok === 0 && b.t21.un === 0 && E.tacVerdict('c_lens', b.t21, true).why === 'fellEarly', 'defeating the guardian while it charges is not an answer (the trial is not met)');
  b = fake(); T(b, [{ t: 'barrier', who: 'e' }]); T(b, [{ t: 'shieldHit', who: 'e', broke: true, special: false }]); b.t21.ok = 1;
  ok(E.tacVerdict('v_elderroot', b.t21, true).why === 'plainbreak', 'barrier guardians: a barrier broken without a special move fails the objective');
  b = fake(); T(b, [{ t: 'barrier', who: 'e' }]); T(b, [{ t: 'shieldHit', who: 'e', broke: true, special: true }]); b.t21.ok = 1;
  ok(E.tacVerdict('v_elderroot', b.t21, true).met, '… broken with a special move (and the charge answered): met');
  // Phase 21C changed the Waywarden's Tactical Trial (level 60, Root Crush, its barriers): tests/elite21c.test.js
  ok(E.tacVerdict('forgottenroad', Object.assign(E.trackNew(), { ok: 1, raised: 0 }), true).why === 'nobarrier' && E.tacVerdict('forgottenroad', Object.assign(E.trackNew(), { ok: 0, raised: 2, broke: 2 }), true).why === 'fellEarly' && E.tacVerdict('forgottenroad', Object.assign(E.trackNew(), { ok: 1, raised: 2, broke: 2 }), true).met, 'the Waywarden: break the barriers it raises with specials, and answer its Root Crush (21C)');
  ok(E.tacVerdict('c_threshold', Object.assign(E.trackNew(), { ok: 2, stage: { 1: 2 } }), true).why === 'stage' && E.tacVerdict('c_threshold', Object.assign(E.trackNew(), { ok: 2, stage: { 1: 1, 2: 1 } }), true).met, 'The Two Keys: each Key must be answered');
  ok(E.tacVerdict('c_lens', Object.assign(E.trackNew(), { ok: 3, un: 1, missed: ['Focal Ray'] }), true).why === 'unanswered', 'any unanswered charged move fails, however many were answered');
  ok(E.tacReq('heartwood').moves.length && E.tacText('heartwood').indexOf('cannot be resisted') >= 0 && E.tacText('c_cloudstair').indexOf('cannot be resisted') >= 0, 'moves that cannot be resisted (and Wind) say that switching does not answer them');
  // on a real battle: the engine's own events, a guard team answering
  const s = elig(); const terra = R.addAmina(s, 'terraflora3', 60); E.start(s, 'c_lens', 'tactic', [terra.uid]); const rb = R.createBattle(s, seeded(9));
  ok(rb.t21 && rb.e21run && s.run.battle === 9, 'a Tactical attempt starts at the guardian, with the tracker on');
  let n = 0; while (!rb.over && n++ < 80) { const e = rb.enemy, g = R.Battle.legal(rb).find((x) => x.ready && D.ABILITIES[x.id].type === 'guard'); B.act(rb, e.charging && g ? { t: 'ab', id: g.id } : B.autoAction(rb)); }
  ok(rb.t21.ok + rb.t21.un >= 1, 'a real guardian fight records its charged moves (' + rb.t21.ok + ' answered, ' + rb.t21.un + ' not)');
  const a = E.answers(s, [terra.uid], 'c_lens'); ok(a.guard && !a.warn, 'the party picker reads the answers this party has (guard)');
  const a2 = E.answers(s, team(s, 1), 'heartwood'); ok(!a2.guard && !a2.soak && a2.warn !== undefined, 'and warns when a party has none, or only an unreliable one');
}

/* ================= 5. Tactical completion, failures, and the run ending at the guardian ================= */
{
  const s = elig(), id = 'c_dome';
  E.start(s, id, 'tactic', team(s)); const o = step(s, { t21: { ok: 2, un: 0, kinds: { guard: 2 } } });
  ok(o.e21 && o.e21.met && E.done(s, id, 'tactic') && !s.run && o.partial, 'two answers, none unanswered: complete (a boss-only replay: no clear reward, as for “fight the boss again”)');
  E.start(s, 'c_bellloft', 'tactic', team(s)); const f = step(s, { t21: { ok: 1, un: 1, missed: ['Bell Toll'] } });
  ok(f.e21 && f.e21.met === false && /Bell Toll landed unanswered/.test(f.e21.text) && !E.done(s, 'c_bellloft', 'tactic'), 'an unanswered move: not met, and the card names the move');
}

/* ================= 6. ending an attempt: leaving, reloading mid-fight, shortcuts ================= */
{
  const s = elig(), id = 'v_glow'; E.start(s, id, 'duo', team(s, 2)); step(s);
  const mid = load2(s); ok(mid.run && mid.run.e21 && mid.run.e21.ok && mid.run.e21.won.length === 1, 'saved and loaded between battles: still eligible, progress kept');
  const out = finish(mid); ok(out.e21.met && E.done(mid, id, 'duo'), 'and it completes after the reload');
  const s2 = elig(); E.start(s2, id, 'duo', team(s2, 2)); R.createBattle(s2, seeded(1)); // the battle begins (the game saves here)
  const re = load2(s2); ok(re.run.e21.ok === false && re.run.e21.why === 'interrupted' && re.run.e21.live === null, 'a save taken mid-battle and loaded again: the attempt is void (a lost fight cannot be undone by reloading)');
  const end = finish(re); ok(end.cleared && !end.e21.met && /interrupted/.test(end.e21.text) && !E.done(re, id, 'duo'), 'the run goes on as an ordinary replay; the trial is not awarded, and says why');
  const s3 = elig(); E.start(s3, id, 'endure', team(s3)); R.abandonRun(s3); ok(!s3.run && !E.done(s3, id, 'endure'), 'leaving the dungeon ends the attempt');
  const s4 = elig(); E.start(s4, id, 'duo', team(s4, 2)); step(s4); s4.run.battle = 9; const sk = step(s4);
  ok(sk.cleared && sk.e21 && !sk.e21.met && !E.done(s4, id, 'duo'), 'a shortcut that skips battles (the developer panel’s “next fight”) never completes a trial: every battle must be won');
  const s5 = elig(); E.start(s5, id, 'duo', team(s5, 2)); s5.run.uids.push(team(s5)[2]); s5.run.hp[team(s5)[2]] = 100; const ch = load2(s5);
  ok(ch.run.e21.ok === false && ch.run.e21.why === 'changed', 'a party edited to three in the save: the attempt is void on load');
  const s6 = elig(); E.start(s6, id, 'duo', team(s6, 2)); const r6 = E.restart(s6); ok(r6.ok && s6.run.e21.ok && s6.run.e21.won.length === 0 && s6.run.battle === 0, 'restart: the same trial and party from the first battle');
  const forged = elig(); forged.e21 = { done: { nowhere: { duo: 1 }, v_glow: { duo: 1, bogus: 1 } }, titles: { t21_pair: 1, bogus: 1 }, title: 't21_pair', sl: 999999, tries: {}, rm: { nope: {} } };
  const fx = load2(forged); ok(!fx.e21.done.nowhere && fx.e21.done.v_glow.duo && !fx.e21.done.v_glow.bogus && !fx.e21.titles.t21_pair && !fx.e21.titles.bogus && !fx.e21.title && !fx.e21.rm.nope && fx.e21.sl <= E.totalSl(), 'forged records are cleaned on load: unknown dungeons and trials, titles not earned, impossible totals');
  const pre = at60(clone(PRE)); pre.e21 = { done: { v_glow: { duo: 1 } } }; ok(!load2(pre).e21, 'a save that is not complete cannot carry trial records');
}

/* ================= 7. Mastery: the gentler taper, only where it applies ================= */
{
  const s = elig(), id = 'c_cloudstair', spec = D.DUNGEONS[id].battles[0], base = Math.round(20 + spec.lv * 6), k = R.xpScale(60, spec.lv);
  const norm = clone(s); R.startRun(norm, id, team(norm), {}); const o1 = R.resolveBattle(norm, forceWin(R.createBattle(norm, seeded(2))));
  E.start(s, id, 'endure', team(s)); const o2 = step(s);
  ok(o1.mastery[0].xp === Math.round(base * k) && o2.mastery[0].xp === Math.round(base * Math.max(k, 0.75)), 'Celestial battle 1 at level 60: ' + o1.mastery[0].xp + ' Mastery XP in a replay (taper ' + k + '), ' + o2.mastery[0].xp + ' in a trial (never below 75%)');
  ok(R.xpScale(60, spec.lv) === k, 'outside a trial the 17C taper is unchanged');
  const low = elig(); low.aminas[2].lv = 40; low.aminas[2].xp = 0; E.start(low, 'heartwood', 'endure', team(low)); const o3 = step(low); const x3 = o3.xp.find((x) => x.uid === low.aminas[2].uid);
  ok(x3.gained === Math.round(Math.round(20 + D.DUNGEONS.heartwood.battles[0].lv * 6) * R.xpScale(40, D.DUNGEONS.heartwood.battles[0].lv)), 'an Amina below 60 levels exactly as in any replay (the floor is for Mastery only)');
}

/* ================= 8. Island Boss rematches ================= */
{
  const s = elig(), ids = D.E21.rematch.map((x) => x.key);
  ok(ids.join() === 'heartwood,v_elderroot,o_forge,c_threshold' && E.rmList(s).every((x) => x.open && x.tip && x.rec), 'four rematches (Heartwood Stag, Forest Crown, Forge Heart, The Two Keys), each with level and tactics');
  const items0 = R.items(s).map((i) => i.id).sort().join(), story0 = JSON.stringify(s.story), bosses0 = JSON.stringify(s.campaign), c20 = JSON.stringify(s.c20), clears0 = s.dungeon.o_forge.clears;
  const m0 = M.rec(s).sl; const cr = E.rmCreate(s, 'o_forge', team(s), seeded(4)); ok(cr.ok && cr.b.rm21 && cr.b.t21 && !s.run, 'a rematch is one battle, not a dungeon run');
  const w = E.rm.resolve(s, forceWin(cr.b));
  ok(w.win && w.gold > 0 && w.food > 0 && w.first && w.sl === 40 && M.rec(s).sl === m0 + 40 && w.mastery && w.mastery.length === 3, 'a win: gold, food, Mastery XP, and the first win’s Starlight (40)');
  ok(R.items(s).map((i) => i.id).sort().join() === items0 && JSON.stringify(s.story) === story0 && JSON.stringify(s.campaign) === bosses0 && JSON.stringify(s.c20) === c20 && s.dungeon.o_forge.clears === clears0, 'no item (Night Mail is never given again), no story scene, no unlock, no campaign record changes');
  ok(E.rm.resolve(s, cr.b).invalid, 'a battle is paid once (a second resolve is refused)');
  const c2 = E.rmCreate(s, 'o_forge', team(s), seeded(5)); const w2 = E.rm.resolve(s, forceWin(c2.b)); ok(w2.win && !w2.first && w2.sl === 0 && E.rmRec(s, 'o_forge').w === 2, 'later wins: no more Starlight, the record counts them');
  const c3 = E.rmCreate(s, 'o_forge', team(s), seeded(6)); const l3 = E.rm.resolve(s, forceLose(c3.b)); ok(!l3.win && E.rmRec(s, 'o_forge').l === 1 && !l3.gold, 'a loss: recorded, nothing paid');
  const c4 = E.rmCreate(s, 'o_forge', team(s), seeded(7)); ok(c4.ok && E.rmRec(s, 'o_forge').w === 2, 'a rematch left unfinished pays and records nothing (only resolve does)');
  const k = E.rmCreate(s, 'c_threshold', team(s), seeded(8)); ok(k.ok && k.b.foes.length === 2 && k.b.foes[0].hpMax === k.b.foes[1].hpMax && k.b.foes[1].chargeIn === 0, 'The Two Keys rematch: both stages in one battle, equal health, the Shadow Key enters charging');
  forceLose(k.b); E.rm.resolve(s, k.b); const k2 = E.rmCreate(s, 'c_threshold', team(s), seeded(9));
  ok(k2.b.ei === 0 && k2.b.foes.every((f) => f.hp === f.hpMax), 'a defeat in either stage: the retry starts the whole encounter again');
  const keys = E.rmCreate(s, 'c_threshold', team(s, 2), seeded(10)); const kw = E.rm.resolve(s, forceWin(keys.b));
  ok(kw.win && E.rmRec(s, 'c_threshold').duo && R.Ach.list(s).find((a) => a.id === 'e21_keys2').done, 'won with two Aminas: recorded (the “Two Against Two” achievement)');
  ok(D.DUNGEONS.c_threshold.battles[9].stages.length === 2 && D.DUNGEONS.o_forge.battles[9].hpMult === 1.75, 'the campaign boss configurations are unchanged');
}

/* ================= 9. achievements and titles ================= */
{
  const add = D.ACHIEVEMENTS.filter((a) => a.e21);
  ok(add.length === 13 && D.ACHIEVEMENTS.filter((a) => !a.e21 && !a.c21).length === 24, '13 endgame achievements added to the existing framework; the 24 earlier ones unchanged');
  ['e21_bonded', 'e21_star', 'e21_ascend3', 'e21_wardrobe', 'e21_codex', 'e21_trial1', 'e21_rm4'].forEach((k) => ok(!!add.find((a) => a.id === k), 'achievement ' + k + ' exists'));
  const s = elig(); s.aminas[0].m21 = { r: 20, x: 0, s: 2, t: 999999 }; s.aminas[1].m21 = { r: 5, x: 0, s: 0, t: 1 };
  s.e21 = { done: { v_glow: { duo: 1 } }, tries: {}, rm: { heartwood: { w: 1, l: 0, first: 1 } }, titles: {} };
  const x = load2(s), got = x.ach || {};
  ok(got.e21_bonded && got.e21_star && got.e21_trial1 && got.e21_rm1 && !got.e21_trial30 && !got.e21_ascend3, 'retroactive: a save that already qualifies records them on load (no reward attached)');
  ok(Object.keys(x.ach).every((k) => typeof x.ach[k] === 'number'), 'achievements are records only: no currency is attached');
  const t = elig(); D.CAMPAIGN.starter.dungeons.concat(D.CAMPAIGN.verdant.dungeons, D.CAMPAIGN.obsidian.dungeons, D.CAMPAIGN.celestial.dungeons).forEach((id) => { E.complete(t, id, 'duo'); });
  ok(E.ownsTitle(t, 't21_pair') && !E.ownsTitle(t, 't21_trials'), 'all 40 Duo Trials: the title “Pairbound” (not yet “Ascendant of the Trials”)');
  ok(M.setTitle(t, 't21_pair').ok && M.title(t).name === 'Pairbound' && M.title(t).award, 'an award title can be worn in the profile');
  ok(M.setTitle(t, null).ok && !M.title(t) && !M.setTitle(t, 't21_unmended').ok, 'and removed; a title not earned is refused');
  const sl0 = M.rec(t).earned; E.complete(t, 'v_glow', 'duo'); ok(M.rec(t).earned === sl0, 'completing a trial already done pays nothing');
  ok(E.totalSl() === 1200 && Math.round(100 * E.totalSl() / Object.values(D.COSMETICS).filter((c2) => !c2.award).reduce((n, c2) => n + c2.price, 0)) === 37, 'all one-time trial and rematch Starlight: 1,200, about 37% of the 3,260-Starlight shop');
}

/* ================= 10. cosmetic integration audit (all 21) ================= */
{
  const PRICES = { aura_celestial: 180, aura_solar: 150, aura_lunar: 150, aura_prismatic: 260, aura_void: 220, hue_gilded: 200, hue_moonsilver: 160, hue_frost: 160, hue_rosegold: 180, hue_starlit: 140, hue_dusk: 140, decor_starlamp: 80, decor_crystals: 100, decor_moonbench: 120, decor_banner: 140, decor_lensarch: 160, decor_orrery: 220, title_kindsoul: 60, title_wayfinder: 90, title_doorkeeper: 150, title_resonant: 200 };
  ok(Object.keys(D.COSMETICS).filter((k) => !D.COSMETICS[k].award).length === 21 && Object.keys(PRICES).every((k) => D.COSMETICS[k] && D.COSMETICS[k].price === PRICES[k]), 'all 21 cosmetics at their 21A prices (3,260 in all)');
  const s = elig(); const m = M.rec(s); m.sl = m.earned = 5000; s.aminas[0].m21 = { r: 10, x: 0, s: 0, t: 1 }; s.aminas[1].m21 = { r: 3, x: 0, s: 0, t: 1 };
  const bought = Object.keys(D.COSMETICS).filter((k) => M.buy(s, k, true, D.COSMETICS[k].price).ok);
  ok(bought.length === 21 && M.rec(s).sl === 5000 - 3260 && Object.keys(D.COSMETICS).every((k) => !M.buy(s, k, true, D.COSMETICS[k].price).ok), 'each bought once at its price; buying again is refused (ownership is permanent)');
  const a0 = s.aminas[0].uid, a1 = s.aminas[1].uid, a2 = s.aminas[2].uid;
  ok(M.wear(s, a1, 'aura', 'aura_solar').ok && !M.wear(s, a1, 'hue', 'hue_frost').ok && !M.wear(s, a2, 'aura', 'aura_solar').ok, 'aura from Mastery rank 3, colour appearance from rank 5 (rank 3 cannot wear a colour; rank 0 neither)');
  ok(M.wear(s, a0, 'hue', 'hue_frost').ok && M.wear(s, a0, 'aura', 'aura_void').ok && M.wear(s, a0, 'aura', null).ok && !M.worn(s, s.aminas[0]).aura && M.rec(s).sl === 5000 - 3260, 'wearing, changing and removing are free');
  const f0 = R.partyFighter(s, s.aminas[0]), bare = clone(s); delete bare.aminas[0].cos; const f1 = R.partyFighter(bare, bare.aminas[0]);
  ok(['hpMax', 'atk', 'def', 'spd'].every((k) => f0[k] === f1[k]) && f0.abil.join() === f1.abil.join(), 'cosmetics never change combat statistics or moves');
  ok(Object.keys(D.BUILDINGS).filter((k) => D.BUILDINGS[k].starlight).every((k) => !D.BUILDINGS[k].produces && D.BUILDINGS[k].maxCount === 4), 'decorations produce nothing; four per design per island');
  const iid = s.currentIsland; const spots = []; for (let k = 0; k < 5; k++) { const sp = W.findSpot(s, iid, 'sl_orrery'); const r = sp ? W.buildNew(s, iid, 'sl_orrery', sp[0], sp[1], 0) : { ok: false }; spots.push(r.ok); }
  ok(spots.slice(0, 4).every(Boolean) && !spots[4], 'the fifth Little Orrery on one island is refused');
  const placed = Object.values(s.buildings).find((b) => b.type === 'sl_orrery' && b.state !== 'stored'); const clash = W.buildNew(s, iid, 'sl_starlamp', placed.x, placed.y, 0);
  ok(!clash.ok, 'collision: a decoration cannot be placed on an occupied cell');
  ok(M.setTitle(s, 'title_resonant').ok && M.title(s).id === 'title_resonant', 'a shop title is worn in the profile');
  // transitions: a battle and a trip change nothing about owned, worn or placed cosmetics
  M.wear(s, a0, 'aura', 'aura_celestial'); const snap = JSON.stringify([s.m21.own, s.aminas[0].cos, Object.values(s.buildings).filter((b) => /^sl_/.test(b.type)).map((b) => [b.island, b.x, b.y, b.state])]);
  R.startRun(s, 'heartwood', team(s), {}); R.resolveBattle(s, forceWin(R.createBattle(s, seeded(3)))); R.abandonRun(s);
  const to = ['verdant', 'obsidian', 'celestial', 'starter'].find((i) => i !== s.currentIsland && W.islandUnlocked(s, i)); if (to) W.travel(s, to);
  const after = load2(s); ok(JSON.stringify([after.m21.own, after.aminas[0].cos, Object.values(after.buildings).filter((b) => /^sl_/.test(b.type)).map((b) => [b.island, b.x, b.y, b.state])]) === snap, 'after a battle, a trip to another island and a save/load: every cosmetic owned, worn and placed exactly as before');
  ok(M.title(after).id === 'title_resonant', 'the profile title too');
}

/* ================= 11. side modes stay open after the campaign ================= */
{
  const s = elig();
  ok(R.Survival.start(s, team(s)).ok && R.Survival.rec(s).run, 'Survival starts on a completed save'); R.Survival.cashOut(s);
  ok(R.Daily.unlocked(s) && D.PVP && s.aminas.length >= D.PVP.defenceSize, 'Island Defence has a team to field (three Aminas); daily tasks still run');
  ok(!!(A.HideSeek || R.HideSeek || A.HS || R.HS), 'Hide & Seek rules are loaded');
}

/* ================= 12. export and import ================= */
{
  const s = elig(); E.start(s, 'v_glow', 'duo', team(s, 2)); step(s); S.state = s; const code = S.exportCode(); ok(S.importCode(code), 'a save with a trial in progress exports and imports');
  const im = S.state; ok(im.run && im.run.e21 && im.run.e21.ok && im.run.e21.won.length === 1 && M.eligible(im), 'the import keeps the attempt (between battles) and the Mastery state');
  const tw = clone(im); S.sanitize(tw); S.sanitize(tw); ok(JSON.stringify(tw.e21) === JSON.stringify(load2(im).e21) && tw.run.e21.ok, 'loading repeatedly changes nothing further');
}
done('endgame 21B');
