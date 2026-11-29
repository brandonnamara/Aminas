// Phase 21A: Resonance Mastery, Starlight and cosmetics at rule level (automated; forced battle results where the rules,
// not the fights, are under test; the fights themselves are in tools/p21a-sim.js). Run: node tests/mastery21a.test.js
const { load, ok, done, seeded } = require('./harness');
const c = load(), A = c.A, D = A.Data, R = A.Rules, W = A.World, S = A.State, F = A.SaveFile, C = R.C20, M = R.M21;
const clone = (o) => JSON.parse(JSON.stringify(o));
const ISL = ['starter', 'verdant', 'obsidian', 'celestial'], ALL = ISL.flatMap((i) => D.CAMPAIGN[i].dungeons);
const forceWin = (b) => { b.foes.forEach((f) => (f.hp = 0)); b.enemy.hp = 0; b.over = true; b.result = 'win'; return b; };
const forceLose = (b) => { b.party.forEach((f) => (f.hp = 0)); b.over = true; b.result = 'lose'; return b; };
const team = (s) => s.aminas.slice(0, 3).map((a) => a.uid);
function battle(s, id, from, how) { const r0 = R.startRun(s, id, team(s), { from }); if (!r0.ok) return null; return R.resolveBattle(s, (how || forceWin)(R.createBattle(s, seeded(5)))); }
function play(s, id) { const r0 = R.startRun(s, id, team(s), {}); if (!r0.ok) return { ok: false, reason: r0.reason }; let out; do { out = R.resolveBattle(s, forceWin(R.createBattle(s, seeded(5)))); } while (out.win && !out.cleared && s.run); return out; }
const newSave = () => { const s = S.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'Rowan', look: null }; ['lumifern', 'cannonis', 'emberix'].forEach((sp) => R.addAmina(s, sp, 5)); s.res.food = 500; s.rank = 25;
  ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: 1, state: 'built' }); }); s.flags.r1 = s.flags.r2 = true; return s; };
const scenes = (s) => { for (let k = 0; k < 6 && s.story.pendingScene; k++) R.sceneDone(s, s.story.pendingScene, 'seen'); };
// the campaign played in order, every battle won; levels set to 60 where a test needs it (only levels: no Mastery field)
function campaign(upto) {
  const s = newSave(); let n = 0;
  for (const iid of ISL) { for (const id of D.CAMPAIGN[iid].dungeons) { if (upto && n >= upto) return s; scenes(s); play(s, id); scenes(s); n++; }
    const nx = D.CAMPAIGN[iid].next; if (nx && R.islandBossDefeated(s, iid) && !W.islandUnlocked(s, nx)) W.unlockByBoss(s, nx); }
  return s;
}
const at60 = (s) => { s.aminas.forEach((a) => { a.lv = 60; a.xp = 0; }); return s; };
const base = campaign(), pre = campaign(39);

/* ================= 1. the formula ================= */
{
  const L = D.M21, costs = Array.from({ length: 20 }, (_, i) => L.cost(i + 1));
  ok(L.cost(1) === R.xpNeed(60) && L.cost(1) === 4816, 'rank 1 costs the XP of level 60 (4,816)');
  ok(costs.every((x, i) => !i || x > costs[i - 1]) && L.cost(20) === 18542 && costs.reduce((a, b) => a + b, 0) === 233576, 'each rank 15% dearer than the first, up to 18,542 for rank 20 (233,576 in all)');
  ok(L.starCost === 18542 && L.ranks === 20, 'after rank 20, a Resonance Star every 18,542 XP, without end');
  ok([1, 5, 6, 10, 11, 15, 16, 20].map(L.slRank).join() === '20,20,30,30,40,40,50,50' && L.slStar === 30, 'Starlight per rank 20 / 30 / 40 / 50 by band; 30 per Resonance Star');
  ok(L.wearRank.aura === 3 && L.wearRank.hue === 5 && L.decorPerIsland === 4, 'auras from rank 3, colour appearances from rank 5, decorations 4 per island');
}

/* ================= 2. eligibility ================= */
{
  ok(C.complete(base) && M.eligible(base), 'a save that has cleared The Two Keys is eligible');
  ok(!C.complete(pre) && !M.eligible(pre), 'one dungeon short of the end: not eligible');
  // before completion: XP at the cap is discarded exactly as before (no hidden banking)
  const s = at60(clone(pre)); const out = battle(s, 'c_lens', 0);
  ok(out && out.win && !out.mastery && s.aminas.every((a) => !a.m21 && a.xp === 0) && !s.m21, 'before completion, a level-60 win stores nothing: no Mastery, no XP, no Starlight record');
  ok(out.xp.every((x) => x.capped && x.gained === 0), 'and the card still reads “max level” (XP discarded, as in 20D)');
  // the unlock: once, and nothing granted for the past
  const e = at60(clone(base));
  ok(M.pendingAnnounce(e) && !e.m21, 'an eligible save is announced once; nothing exists before the announcement');
  ok(M.announced(e) && !M.announced(e) && e.m21.seen && e.m21.sl === 0 && e.aminas.every((a) => !a.m21), 'announcing records it; a second call does nothing; no retroactive Mastery or Starlight');
  ok(!M.announced(at60(clone(pre))), 'a save that is not eligible is never announced');
  // an older completed save: the 20C repair recognises a Threshold clear without the flag
  const old = clone(base); delete old.c20.mastery; delete old.c20.done; S.sanitize(old);
  ok(M.eligible(old) && M.pendingAnnounce(old), 'an older save that cleared The Two Keys before the flag existed is recognised on load');
  const forged = clone(pre); forged.c20 = Object.assign({}, forged.c20, { done: 1, mastery: 'eligible' }); forged.m21 = { sl: 999, earned: 999, spent: 0, own: { aura_solar: 1 } }; forged.aminas[0].lv = 60; forged.aminas[0].m21 = { r: 9, x: 0, s: 0, t: 0 }; S.sanitize(forged);
  ok(!M.eligible(forged) && !forged.m21 && !forged.aminas[0].m21, 'a forged flag without the clear is removed on load, with any Mastery or Starlight it claims');
}

/* ================= 3. level-60 XP conversion ================= */
const elig = () => { const s = at60(clone(base)); M.announced(s); return s; };
{
  const s = elig(), spec = D.DUNGEONS.c_lens.battles[0], baseXp = Math.round((20 + spec.lv * 6) * (spec.boss ? 1.5 : 1)), k = R.xpScale(60, spec.lv), want = Math.round(baseXp * k);
  const out = battle(s, 'c_lens', 0);
  ok(out.mastery && out.mastery.length === 3 && out.mastery.every((g) => g.xp === want), 'a won battle: each level-60 Amina’s XP (' + want + ', after the overlevel scale) goes to its Mastery');
  ok(out.xp.every((x) => x.gained === 0 && x.capped && x.mastery && x.mastery.xp === want), 'levels and ordinary XP are untouched (still 60, 0 XP); the card gets the Mastery line');
  ok(s.aminas.slice(0, 3).every((a) => a.lv === 60 && a.xp === 0 && M.of(a).x === want && M.of(a).r === 0), 'the Mastery bar holds it (rank 0, ' + want + ' / ' + D.M21.cost(1) + ')');
  // a fainted member earns half, as for XP
  const s2 = elig(); R.startRun(s2, 'c_lens', team(s2), {}); const b = R.createBattle(s2, seeded(5)); forceWin(b); b.party[1].hp = 0; const o2 = R.resolveBattle(s2, b);
  ok(o2.mastery.find((g) => g.uid === b.party[1].uid).xp === Math.round(Math.round(baseXp / 2) * k), 'a member who fainted earns half, as with ordinary XP');
  // the overlevel scale: a low-level foe teaches a quarter
  const s3 = elig(), o3 = battle(s3, 'forgottenroad', 0), sp3 = D.DUNGEONS.forgottenroad.battles[0];
  ok(o3.mastery[0].xp === Math.round(Math.round(20 + sp3.lv * 6) * 0.25), 'a foe five or more levels below teaches 25% (the 17C scale): low-level farming is slow');
  // below 60: unchanged
  const s4 = elig(); s4.aminas[0].lv = 55; s4.aminas[0].xp = 0; const ref = clone(s4); delete ref.c20.mastery; delete ref.c20.done; delete ref.m21;
  const o4 = battle(s4, 'c_lens', 0), o4r = battle(ref, 'c_lens', 0);
  ok(s4.aminas[0].lv === ref.aminas[0].lv && s4.aminas[0].xp === ref.aminas[0].xp && !s4.aminas[0].m21 && o4.xp[0].gained === o4r.xp[0].gained, 'below level 60, XP and levels are exactly as without Mastery');
  // reaching 60 in a battle: only the overflow is Mastery
  const s5 = elig(), a5 = s5.aminas[0]; a5.lv = 59; a5.xp = R.xpNeed(59) - 20; const want59 = Math.round(baseXp * R.xpScale(59, spec.lv)); const o5 = battle(s5, 'c_lens', 0);
  ok(a5.lv === 60 && o5.mastery && o5.mastery.find((g) => g.uid === a5.uid).xp === want59 - 20, 'an Amina reaching 60 in a battle: the overflow past level 60 (' + (want59 - 20) + ' of ' + want59 + ') becomes Mastery, nothing more');
  // feeding and the developer shortcut never make Mastery
  const s6 = elig(); s6.res.food = 99999; const f6 = R.feed(s6, s6.aminas[0].uid, 'feast');
  ok(!f6.ok && !s6.aminas[0].m21, 'feeding at 60 is still refused: food never becomes Mastery');
  s6.aminas[1].lv = 59; s6.aminas[1].xp = 0; for (let i = 0; i < 400 && s6.aminas[1].lv < 60; i++) R.feed(s6, s6.aminas[1].uid, 'feast');
  ok(s6.aminas[1].lv === 60 && !s6.aminas[1].m21, 'feeding up to 60 leaves no Mastery overflow');
  R.addXp(s6, s6.aminas[0], 99999);
  ok(!s6.aminas[0].m21, 'XP given outside a won battle (the developer panel’s level button) is not Mastery');
}

/* ================= 4. ranks, Resonance Stars, Starlight ================= */
{
  const s = elig(), a = s.aminas[0], m0 = M.rec(s).sl;
  const g = M.gain(s, a, D.M21.cost(1) + D.M21.cost(2) + 10);
  ok(g.ranks.join() === '1,2' && M.of(a).r === 2 && M.of(a).x === 10 && g.sl === 40 && M.rec(s).sl === m0 + 40 && M.rec(s).earned === 40, 'two ranks at once: rank 2, 10 XP carried over, 40 Starlight');
  let total = 0; for (let r = 3; r <= 20; r++) total += D.M21.cost(r);
  const g2 = M.gain(s, a, total + D.M21.starCost * 2 + 5);
  ok(M.of(a).r === 20 && M.of(a).s === 2 && M.of(a).x === 15 && g2.stars === 2, 'up to rank 20, then two Resonance Stars');
  let sl = 0; for (let r = 1; r <= 20; r++) sl += D.M21.slRank(r);
  ok(M.rec(s).sl === sl + 60 && M.rec(s).earned === sl + 60, 'Starlight for ranks 1–20 (' + sl + ') plus 2 × 30 for the stars');
  ok(JSON.stringify(s.res) === JSON.stringify(elig().res), 'Starlight is not gold, gems, food or essence: the resources are unchanged');
  // duplicates of a species progress on their own
  const d = elig(); R.addAmina(d, d.aminas[0].sp, 60); const twins = d.aminas.filter((x) => x.sp === d.aminas[0].sp); M.gain(d, twins[0], 6000);
  ok(twins.length === 2 && M.of(twins[0]).r === 1 && M.of(twins[1]).r === 0 && !twins[1].m21, 'two of the same species: Mastery belongs to each Amina (by uid), not to the species');
  // evolution keeps it (the uid stays)
  const ev = elig(), spE = Object.values(D.SPECIES).find((x) => x.evo && x.evo.lv <= 60 && !x.legendary), ae = R.addAmina(ev, spE.id, 60); M.gain(ev, ae, 6000); const me0 = JSON.stringify(ae.m21);
  const er = R.evoCheck(ev, ae.uid).ok ? R.evolve(ev, ae.uid) : null; const ae2 = R.inst(ev, ae.uid);
  ok(er && ae2 && ae2.sp === spE.evo.to && JSON.stringify(ae2.m21) === me0, 'an Amina that evolves at 60 keeps its Mastery (' + spE.name + ' → ' + D.SPECIES[spE.evo.to].name + ', same uid)');
  // achievements: five added, none replaced
  ok(D.ACHIEVEMENTS.filter((x) => x.m21).length === 5 && D.ACHIEVEMENTS.filter((x) => !x.e21 && !x.c21).length === 24, 'five Mastery achievements added; the 19 earlier ones unchanged'); // Phase 21B adds its own (marked e21), counted in tests/endgame21b.test.js
  R.Ach.check(s, true); ok(s.ach.m21_first && s.ach.m21_attuned && s.ach.m21_ascendant && !s.ach.m21_chorus, 'they are earned from the Mastery record');
}

/* ================= 5. exploit protection ================= */
{
  // a defeat, an abandoned run, an unfinished battle
  const s = elig(), o = battle(s, 'c_lens', 0, forceLose);
  ok(o && !o.win && !o.mastery && s.aminas.every((a) => !a.m21), 'a defeat pays no Mastery');
  const s2 = elig(); R.startRun(s2, 'c_lens', team(s2), {}); R.createBattle(s2, seeded(5)); R.abandonRun(s2);
  ok(s2.aminas.every((a) => !a.m21), 'an abandoned run pays nothing');
  const s3 = elig(); R.startRun(s3, 'c_lens', team(s3), {}); const b3 = R.createBattle(s3, seeded(5)); const o3 = R.resolveBattle(s3, b3);
  ok(o3.invalid && s3.aminas.every((a) => !a.m21), 'an unfinished battle cannot be paid');
  // reload: the paid battle is not paid again
  const s4 = elig(); battle(s4, 'c_lens', 0); const saved = F.exportFile(s4), back = F.parse(saved.text).st;
  ok(JSON.stringify(back.aminas.map((a) => a.m21)) === JSON.stringify(s4.aminas.map((a) => a.m21)) && back.run && back.run.battle === 1, 'export and import after a win: the same Mastery, and the run continues at the next battle (the won one is not paid again)');
  S.sanitize(back); S.sanitize(back);
  ok(JSON.stringify(back.aminas.map((a) => a.m21)) === JSON.stringify(s4.aminas.map((a) => a.m21)) && JSON.stringify(back.m21) === JSON.stringify(s4.m21), 'loading the same save again and again changes nothing');
  // practice battles and modes without XP
  const s5 = elig(); const P = R.PvP;
  if (P && P.createPractice) { P.setRoster(s5, s5.aminas.slice(0, 3).map((a) => a.uid).concat(s5.aminas.slice(0, 2).map((a) => a.uid)));
    const b5 = P.createPractice(s5, seeded(3), 1); if (b5) { forceWin(b5); P.resolvePractice(s5, b5); } }
  ok(s5.aminas.every((a) => !a.m21) && !(s5.m21 && s5.m21.earned), 'a PvP practice win pays no Mastery (practice battles pay no battle XP)');
  // first-clear rewards are not repeated by Mastery (it rides only on the XP pay-out)
  const s6 = elig(), items0 = R.items(s6).length; play(s6, 'c_threshold');
  ok(R.items(s6).length === items0 + (R.items(s6).length - items0) && R.items(s6).filter((x) => x.id === 'keeperemblem').length === 1, 'a Threshold replay with Mastery: still one Keeper’s Emblem');
  // clock: nothing depends on time
  const s7 = elig(), s8 = elig(); const now0 = R.now; R.now = () => 1; battle(s7, 'c_lens', 0); R.now = () => Date.now() + 1e12; battle(s8, 'c_lens', 0); R.now = now0;
  ok(JSON.stringify(s7.aminas.map((a) => M.of(a))) === JSON.stringify(s8.aminas.map((a) => M.of(a))), 'turning the clock back or forward changes nothing (no daily limits, no timers)');
  // Survival
  const s9 = elig(); R.Survival.start(s9, team(s9)); const ob = R.Survival.resolve(s9, forceWin(R.Survival.createBattle(s9, seeded(4))));
  ok(ob.win && ob.mastery && ob.mastery.length === 3, 'a won Survival wave pays Mastery (the same pay-out as dungeons)');
  const before = JSON.stringify(s9.aminas.map((a) => M.of(a))); R.Survival.cashOut(s9);
  ok(JSON.stringify(s9.aminas.map((a) => M.of(a))) === before, 'cashing out a Survival run pays no Mastery');
  // releasing a ranked Amina is refused (its Mastery could not be brought back)
  const s10 = elig(); R.addAmina(s10, s10.aminas[0].sp, 60); const tw = s10.aminas.filter((x) => x.sp === s10.aminas[0].sp)[1]; M.gain(s10, tw, 6000);
  const rc = R.Release.check(s10, tw.uid); ok(!rc.ok && rc.reasons.indexOf('mastery') >= 0, 'an Amina with a Mastery rank cannot be released by mistake');
}

/* ================= 6. the Starlight shop and wearing ================= */
{
  const s = elig(), a = s.aminas[0]; M.gain(s, a, D.M21.cost(1) + D.M21.cost(2) + D.M21.cost(3)); // rank 3, 60 Starlight
  ok(M.rec(s).sl === 60, '60 Starlight from ranks 1–3');
  const SHOP = Object.values(D.COSMETICS).filter((x) => !x.award); // Phase 21C adds an award aura (not sold), tested in tests/elite21c.test.js
  ok(SHOP.length === 21 && D.COSMETIC_CATS.every(([k]) => Object.values(D.COSMETICS).some((x) => x.cat === k)), '21 cosmetics in four categories (5 auras, 6 colour appearances, 6 decorations, 4 titles)');
  ok(['aura', 'hue', 'decor', 'title'].map((k) => SHOP.filter((x) => x.cat === k).length).join() === '5,6,6,4', 'the counts are 5 / 6 / 6 / 4');
  ok(!M.buy(s, 'title_kindsoul').ok && M.buy(s, 'title_kindsoul').reason === 'confirm', 'a purchase needs the confirmation');
  ok(M.buy(s, 'title_kindsoul', true, 50).reason === 'changed', 'a purchase at a price the sheet did not show is refused');
  ok(M.buy(s, 'aura_solar', true).reason === 'short' && M.rec(s).sl === 60, 'not enough Starlight: refused, nothing spent');
  const r = M.buy(s, 'title_kindsoul', true, 60);
  ok(r.ok && M.rec(s).sl === 0 && M.rec(s).spent === 60 && M.owns(s, 'title_kindsoul'), 'bought: 60 spent, owned for good');
  ok(M.buy(s, 'title_kindsoul', true, 60).reason === 'owned', 'nothing is bought twice');
  ok(M.setTitle(s, 'title_kindsoul').ok && M.title(s).id === 'title_kindsoul' && M.setTitle(s, null).ok && !M.title(s), 'a title is worn and removed freely');
  ok(!M.setTitle(s, 'title_resonant').ok, 'a title not owned cannot be worn');
  // auras need rank 3 on the wearer; colour appearances rank 5
  M.gain(s, a, 30000); s.m21.own.aura_solar = 1; s.m21.own.hue_gilded = 1; s.m21.earned += 350; s.m21.spent += 350; // as if bought
  const b = s.aminas[1];
  ok(M.wear(s, b.uid, 'aura', 'aura_solar').reason === 'rank' && M.wear(s, a.uid, 'aura', 'aura_solar').ok, 'an aura needs Mastery rank 3 on the Amina wearing it');
  ok(M.of(a).r >= 5 && M.wear(s, a.uid, 'hue', 'hue_gilded').ok && M.worn(s, a).hue === 'hue_gilded', 'a colour appearance from rank 5');
  ok(M.wear(s, a.uid, 'aura', 'aura_lunar').reason === 'notOwned', 'only owned cosmetics can be worn');
  const sl0 = M.rec(s).sl; M.wear(s, a.uid, 'aura', null); M.wear(s, a.uid, 'aura', 'aura_solar'); M.wear(s, a.uid, 'aura', null);
  ok(M.rec(s).sl === sl0 && !M.worn(s, a).aura && M.owns(s, 'aura_solar'), 'removing and wearing again costs nothing; the aura stays owned');
  ok(M.wear(s, a.uid, 'aura', 'hue_gilded').reason === 'invalid', 'a cosmetic goes only in its own slot');
  // stats: none
  const st0 = JSON.stringify(R.statsWithGear(s, a)); M.wear(s, a.uid, 'aura', 'aura_solar'); M.gain(s, a, 50000);
  ok(JSON.stringify(R.statsWithGear(s, a)) === st0, 'no stat changes: health, attack, defence and speed are the same with any rank and any cosmetic');
  const f = R.partyFighter(s, a, {}), f2 = R.partyFighter(clone(s), Object.assign({}, a, { m21: undefined, cos: undefined }), {});
  ok(['hpMax', 'atk', 'def', 'spd'].every((k) => f[k] === f2[k]), 'and the battle fighter is identical with or without Mastery and cosmetics');
}

/* ================= 7. decorations ================= */
{
  const s = elig(); M.rec(s); const iid = 'celestial';
  const d = D.BUILDINGS.sl_starlamp;
  ok(['sl_starlamp', 'sl_crystals', 'sl_moonbench', 'sl_banner', 'sl_lensarch', 'sl_orrery'].every((k) => D.BUILDINGS[k] && D.BUILDINGS[k].cat === 'decor' && !D.BUILDINGS[k].produces && D.CATALOG.indexOf(k) >= 0), 'six decorations in the Build catalogue: decor, no production');
  ok(!W.canBuildInfo(s, 'sl_starlamp', iid).ok && W.canBuildInfo(s, 'sl_starlamp', iid).reason === 'locked' && /Starlight shop/.test(W.canBuildInfo(s, 'sl_starlamp', iid).text), 'locked until its design is bought (and says so)');
  s.m21.own.decor_starlamp = 1; s.m21.earned = 80; s.m21.spent = 80;
  ok(W.canBuildInfo(s, 'sl_starlamp', iid).ok, 'owned: it can be placed');
  const spots = []; const g0 = s.res.gold;
  for (let k = 0; k < 5; k++) { const sp = W.findSpot ? W.findSpot(s, iid, 'sl_starlamp') : null; const r = sp ? W.buildNew(s, iid, 'sl_starlamp', sp[0], sp[1], 0) : { ok: false }; spots.push(r.ok); }
  ok(spots.slice(0, 4).every(Boolean) && !spots[4] && W.canBuildInfo(s, 'sl_starlamp', iid).reason === 'limit', 'four on an island, then the limit');
  ok(s.res.gold === g0 && JSON.stringify(s.res) === JSON.stringify(elig().res), 'placing them is free: no resource changes');
  W.tick(s);
  const mine = Object.values(s.buildings).filter((b) => b.type === 'sl_starlamp');
  ok(mine.every((b) => b.state === 'built' && !W.def(b).produces), 'they are built at once and produce nothing');
  ok(['starter', 'verdant', 'obsidian'].every((i) => W.canBuildInfo(s, 'sl_starlamp', i).ok), 'the same design works on all four islands');
  const st1 = W.store(s, mine[0].id); ok(st1.ok && mine[0].state === 'stored', 'stored like any decoration');
  // repair: a decoration whose design is not owned is stored, not deleted; more than four are stored
  const forged = clone(s); delete forged.m21.own.decor_starlamp; S.sanitize(forged);
  ok(Object.values(forged.buildings).filter((b) => b.type === 'sl_starlamp').every((b) => b.state === 'stored'), 'on load, decorations of a design not owned are stored (nothing deleted)');
  const extra = clone(s); const t = Object.values(extra.buildings).find((b) => b.type === 'sl_starlamp' && b.state === 'stored'); Object.assign(t, { island: iid, x: 1, y: 1, state: 'built' });
  const nb = 'b' + extra.nextBid++; extra.buildings[nb] = Object.assign({}, t, { id: nb, x: 2, y: 2 }); S.sanitize(extra);
  ok(Object.values(extra.buildings).filter((b) => b.type === 'sl_starlamp' && b.island === iid && b.state !== 'stored').length <= 4, 'more than four on one island after an edit: the extras are stored');
}

/* ================= 8. save migration and integrity ================= */
{
  const fresh = newSave(); S.sanitize(fresh);
  ok(!fresh.m21 && !M.eligible(fresh) && !M.pendingAnnounce(fresh), 'a new save: no Mastery record, not eligible');
  const p = at60(clone(pre)); S.sanitize(p); ok(!p.m21 && p.aminas.every((a) => !a.m21), 'a level-60 save before completion: nothing added');
  const old = at60(clone(base)); S.sanitize(old); ok(M.eligible(old) && !old.m21 && old.aminas.every((a) => !a.m21), 'a completed save from 20D: eligible, starts at rank 0, nothing retroactive');
  // a full record survives export and import, and loading repeatedly
  const s = elig(); M.gain(s, s.aminas[0], 40000); M.gain(s, s.aminas[1], 12000); s.m21.own.aura_lunar = 1; s.m21.own.decor_crystals = 1; s.m21.earned += 250; s.m21.spent = 250; // as if both were bought M.wear(s, s.aminas[0].uid, 'aura', 'aura_lunar'); M.setTitle(s, null);
  const ex = F.exportFile(s), im = F.parse(ex.text);
  const pick = (x) => JSON.stringify({ m: x.m21, a: x.aminas.map((y) => [y.uid, y.m21 || null, y.cos || null]) });
    ok(ex.ok && im.ok && pick(im.st) === pick(s), 'export → import: ranks, Starlight, owned cosmetics and what each Amina wears, all identical');
  const im2 = F.parse(F.exportFile(im.st).text); ok(pick(im2.st) === pick(s), 'and a second round trip');
  // a balance that does not add up is corrected downwards, never upwards
  const bad = clone(s); bad.m21.sl = 99999; S.sanitize(bad); ok(bad.m21.sl === bad.m21.earned - bad.m21.spent, 'a balance above what was earned and not spent is corrected on load');
  const bad2 = clone(s); bad2.m21.spent = bad2.m21.earned + 500; S.sanitize(bad2); ok(bad2.m21.spent <= bad2.m21.earned && bad2.m21.sl >= 0, 'spent can never exceed earned');
  const bad3 = clone(s); bad3.m21.own.not_a_thing = 1; bad3.aminas[0].cos = { aura: 'hue_gilded', wings: 'x' }; S.sanitize(bad3);
  ok(!bad3.m21.own.not_a_thing && !bad3.aminas[0].cos, 'unknown cosmetics and wrong slots are removed on load');
  const bad4 = clone(s); bad4.aminas[0].m21 = { r: 99, x: 1e9, s: -4, t: -1 }; S.sanitize(bad4); const x4 = M.of(bad4.aminas[0]);
  ok(x4.r === 20 && x4.x < M.need(20) && x4.s === 0 && x4.t === 0, 'impossible Mastery values are clamped (rank ≤ 20, progress below the next step)');
  // interrupted reward presentation: the reward is in the save before the card is drawn
  const s5 = elig(); const o5 = battle(s5, 'c_lens', 0); const ex5 = F.parse(F.exportFile(s5).text).st;
  ok(o5.mastery && JSON.stringify(ex5.aminas.map((a) => a.m21)) === JSON.stringify(s5.aminas.map((a) => a.m21)), 'the Mastery from a win is saved with the battle result, so closing the game on the result card loses nothing');
  // legacy island records and buildings untouched
  const leg = clone(base); const isl0 = JSON.stringify(leg.islands), b0 = JSON.stringify(leg.buildings); S.sanitize(leg);
  ok(JSON.stringify(leg.islands) === isl0 && JSON.stringify(leg.buildings) === b0, 'island ownership and buildings are untouched by the Mastery repair');
}

done('mastery21a');
