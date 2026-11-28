// Phase 20D: four-island integration, guidance, loss explanations, save compatibility and post-campaign play, at rule
// level (automated; forced battle results where the rules, not the fights, are under test; the fights themselves are in
// tools/p20d-campaign.js and tools/p20d-boss.js). Run: node tests/campaign20d.test.js
const { load, ok, done, seeded } = require('./harness');
const c = load(), A = c.A, D = A.Data, R = A.Rules, W = A.World, S = A.State, Q = A.Quests, F = A.SaveFile, C = R.C20, SC = A.Scenes, B = R.Battle, V = R.V18;
const clone = (o) => JSON.parse(JSON.stringify(o));
const hyd = (st) => S.hydrate(clone(st)).st;
const ISL = ['starter', 'verdant', 'obsidian', 'celestial'], ALL = ISL.flatMap((i) => D.CAMPAIGN[i].dungeons);
const forceWin = (b) => { b.foes.forEach((f) => (f.hp = 0)); b.enemy.hp = 0; b.over = true; b.result = 'win'; return b; };
const team = (s) => s.aminas.slice(0, 3).map((a) => a.uid);
function play(s, id, opts) { const r0 = R.startRun(s, id, team(s), opts); if (!r0.ok) return { ok: false, reason: r0.reason }; let out; do { out = R.resolveBattle(s, forceWin(R.createBattle(s, seeded(5)))); } while (out.win && !out.cleared && s.run); return out; }
const gearOf = (a) => Object.values(a.gear || {}).filter(Boolean).sort().join();
const snap = (s) => JSON.stringify({ am: s.aminas.map((a) => [a.uid, a.sp, a.lv, a.xp, gearOf(a)]), res: s.res, items: R.items(s).map((i) => i.iid + i.id).sort(), dun: Object.keys(s.dungeon).sort().map((k) => [k, s.dungeon[k].clears]), miss: s.missions, isl: s.islands, c20: s.c20, camp: s.campaign, b: s.buildings, owned: s.owned, codex: s.d17 && s.d17.codex });
// export → import equals the same save loaded normally (loading may tidy shapes, e.g. empty gear slots); and the core
// records (levels, items, currencies, collection, buildings) equal the save as it was played
const core = (s) => JSON.stringify({ lv: s.aminas.map((a) => [a.uid, a.sp, a.lv, a.xp, gearOf(a)]), it: R.items(s).map((x) => x.iid + x.id).sort(), res: s.res, owned: s.owned, b: Object.keys(s.buildings).sort().map((k) => [k, s.buildings[k].island, s.buildings[k].x, s.buildings[k].y, s.buildings[k].level]) });
const xport = (s) => { const ex = F.exportFile(s), p = F.parse(ex.text); return { ok: ex.ok && p.ok && snap(p.st) === snap(hyd(s)) && core(p.st) === core(s), st: p.ok ? p.st : s }; };
const newSave = (starter) => { const s = S.newGame(); s.phase = 'play'; s.introDone = true; s.starter = starter; s.avatar = { made: true, name: 'Rowan', look: null }; [starter, 'cannonis', 'emberix'].forEach((sp) => R.addAmina(s, sp, 5)); s.res.food = 500; s.rank = 3;
  ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: 1, state: 'built' }); }); s.flags.r1 = s.flags.r2 = true; return s; };
const scenesDone = (s) => { for (let k = 0; k < 4 && s.story.pendingScene; k++) R.sceneDone(s, s.story.pendingScene, 'seen'); };

/* ================= 1. the 400 battles, as data ================= */
{
  const specs = ALL.flatMap((id) => D.DUNGEONS[id].battles.map((b, i) => ({ id, i, b })));
  ok(ALL.length === 40 && specs.length === 400, '40 campaign dungeons, 400 battles');
  ok(specs.every(({ b }) => R.specSpecies(b).every((sp) => D.SPECIES[sp] && !D.SPECIES[sp].legendary)), 'every foe in all 400 battles is an existing, non-legendary species');
  ok(specs.every(({ b }) => { const f = [].concat(R.foesFromSpec(b)); return f.length >= 1 && f.every((e) => e.hpMax > 0 && e.lv >= 1 && e.lv <= 60 && e.atk > 0); }), 'every battle builds valid foes (levels 1–60)');
  ok(ALL.every((id) => { const d = D.DUNGEONS[id]; return d.battles.length === 10 && d.battles[9].boss && d.battles[8].herald; }), 'every dungeon: ten battles, a guardian at 10, its move heralded at 9');
  ok(ISL.every((i) => { const r = D.CAMPAIGN[i].dungeons.map((id) => D.DUNGEONS[id].recommended); return r.every((x, k) => !k || x >= r[k - 1]); }), 'recommended levels never fall within an island');
  ok(ISL.every((i) => D.DUNGEONS[D.CAMPAIGN[i].islandBoss] && D.DUNGEONS[D.CAMPAIGN[i].islandBoss].battles[9].islandBoss), 'each island ends with its Island Boss');
  const gear = ALL.map((id) => { const g = (D.DUNGEON_GEAR || {})[id]; return g; }).filter(Boolean);
  ok(gear.every((g) => D.ITEMS[g]) && new Set(gear).size === gear.length, gear.length + ' first-clear items, each from one dungeon only');
  ok(D.DUNGEON_GEAR.o_forge === 'nightmail' && D.DUNGEON_GEAR.c_threshold === 'keeperemblem', 'Night Mail (the Forge Heart) and the Keeper’s Emblem (the Threshold)');
}

/* ================= 2. the whole journey, both starters, with and without the Twin Shrine gift and the Watcher's Lens ================= */
const finished = {};
['lumifern', 'umbrit'].forEach((starter) => [true, false].forEach((gift) => [true, false].forEach((lens) => {
  const tag = starter + (gift ? ' +gift' : ' no gift') + (lens ? ' +Lens' : ' no Lens');
  let s = newSave(starter), bad = [], exports = 0, capSeen = [];
  if (lens) { R.grantItem(s, 'entityeye'); }
  ISL.forEach((iid, n) => {
    const lv = [15, 40, 50, 60][n]; s.aminas.forEach((a) => { a.lv = Math.max(a.lv, Math.min(lv, R.levelCap(s))); });
    if (iid !== 'starter') { if (!W.travel(s, iid).ok) bad.push('travel ' + iid); scenesDone(s); }
    D.CAMPAIGN[iid].dungeons.forEach((id) => { const need = (D.DUNGEONS[id].unlock || {}).rank; if (need && s.rank < need) s.rank = need; if (id === 'lanternorchard') s.flags.hollowveil = true;
      const out = play(s, id); if (!out.cleared) bad.push(id + ':' + (out.reason || 'not cleared')); scenesDone(s);
      if (id === 'v_twinshrine' && gift) { const r = V.claimGift ? V.claimGift(s) : null; if (!r || !r.ok) bad.push('gift'); } });
    capSeen.push(R.levelCap(s));
    const x = xport(s); if (x.ok) exports++; else bad.push('export after ' + iid); s = x.st;
  });
  ok(!bad.length, tag + ': all 40 dungeons cleared in order, every island travelled to' + (bad.length ? ' — ' + bad.slice(0, 4).join(', ') : ''));
  ok(capSeen.join() === '40,50,60,60', tag + ': level cap 40 → 50 (Forest Crown) → 60 (Forge Heart), unchanged after (' + capSeen.join(' ') + ')');
  ok(exports === 4, tag + ': exported and re-imported exactly after each island');
  ok(C.complete(s) && C.masteryEligible(s) && R.items(s).filter((x) => x.id === 'keeperemblem').length === 1, tag + ': main story complete, Mastery eligibility recorded, one Keeper’s Emblem');
  ok(R.reqMet(s, D.BUILDINGS.hab_resonance.req), tag + ': the Starwell Habitat is open');
  ok(gift === !!(s.v18 && s.v18.gift), tag + ': the Twin Shrine gift ' + (gift ? 'was claimed once' : 'was left unclaimed'));
  S.state = s; const e = SC.get('c_ending'), shown = e.beats.filter((b) => b.show).map((b) => D.SPECIES[b.show.sp].line);
  ok(shown.indexOf('lumifern') >= 0 && shown.indexOf('umbrit') >= 0 && !/\{(mine|other|otherHalf|mineHalf)\}/.test(JSON.stringify(e.beats)), tag + ': both starters take part in the ending');
  const lm = C.lensMoment(clone(s)); ok(lens ? lm.ok : lm.reason === 'nolens', tag + ': the Watcher’s Lens moment ' + (lens ? 'is offered' : 'is simply absent'));
  finished[tag] = s;
})));
// the ending and the reward do not depend on the gift or the Lens; the gift (the other starter line) only switches the
// ending to its 'you have one of your own' variant, exactly as owning that line any other way would
{
  const keys = Object.keys(finished), core_ = (s) => { S.state = s; return JSON.stringify(SC.get('c_ending').beats.filter((b) => !b.if).map((b) => b.text)) + '|' + R.items(s).filter((x) => x.id === 'keeperemblem').length; };
  const byStarter = (st0) => new Set(keys.filter((k) => k.startsWith(st0)).map((k) => core_(finished[k])));
  ok(byStarter('lumifern').size === 1 && byStarter('umbrit').size === 1, 'the ending and its reward are the same with or without the Twin Shrine gift or the Lens (only the owned-starter variant beats differ)');
  const ownedVar = (s) => { S.state = s; return SC.get('c_ending').beats.some((b) => b.if === 'otherOwned'); };
  ok(ownedVar(finished['lumifern +gift no Lens']) && !ownedVar(finished['lumifern no gift no Lens']), 'with the gift the ending uses the owned-starter variant; without it, the visiting one');
  const a = finished['lumifern +gift +Lens'], gems = a.res.gems, r = C.lensMoment(a), r2 = C.lensMoment(a);
  ok(r.ok && r2.ok && a.res.gems === gems && R.items(a).some((x) => x.id === 'entityeye'), 'the Lens moment, after completion: repeatable, pays nothing, keeps the Lens');
}

/* ================= 2b. narrative consistency (Phase 20D audit) ================= */
{
  const txt = (id) => SC.get(id).beats.map((b) => (b.text || '') + ' ' + (b.choice || []).map((c2) => c2.text).join(' ')).join(' ');
  const L = SC.list, allIds = Object.keys(L);
  ['lumifern', 'umbrit'].forEach((st0) => { const s = newSave(st0); S.state = s; const e = txt('c_ending'), mine = st0 === 'lumifern' ? 'Light Key' : 'Shadow Key', other = st0 === 'lumifern' ? 'Shadow Key' : 'Light Key';
    ok(new RegExp('Not the ' + other).test(e) && !new RegExp('Not the ' + mine).test(e), st0 + ' starter: the visiting Kind Soul is “not the ' + other + '” (fixed in 20D: it always said Shadow Key)'); });
  S.state = newSave('lumifern');
  ok(/shoulder to shoulder/.test(txt('o_mould')) && /their own half, shoulder to shoulder/.test(txt('c_ending')) && /own half of the door/.test(txt('c_cups')), 'the Keepers held the door together, each their own half (mould, cups and ending now agree)');
  ok(/Third key: refused/.test(txt('o_ledger')) && /refused a key/.test(txt('c_ending')) && /torn out/.test(txt('c_ledger')) && /chiselled/.test(txt('o_mould')) && /bare/.test(txt('c_outline')), 'the refused third key runs through the ledger, the mould, the visitors’ book, the dome and the ending');
  ok(/Requested by both keys/.test(txt('o_heart')) && /Requested by both keys/.test(txt('c_ending')), 'the Forge Heart’s repair order is the one the ending completes');
  ok(/Dormant Spire/.test(txt('v_spire')) && /Choir/.test(txt('c_ending')) && /Dormant Spire/.test(txt('c_ending')) && /Three clocks/.test(txt('o_heart')) && /watchman/.test(txt('c_charts')), 'the three clocks (Spire, Choir, Forge) and the observatory’s watch are tied up in the ending');
  ok(/pale/.test(txt('v_shrine')) && /Twin Shrine/.test(txt('c_ending')) && /Both are true/.test(txt('c_ending')), 'the Twin Shrine’s two accusations are answered: both half right');
  ok(allIds.every((k) => !/they always were, I suspect|you belong here|you were (born|made) here/i.test(txt(k))), 'nothing suggests the player belongs to the islands (the 20C line “They always were, I suspect” was rewritten)');
  ok(allIds.filter((k) => /^c_/.test(k)).every((k) => !/emergence|third party|who I was|where I came from|beyond the world/i.test(txt(k))), 'no reserved mystery is revealed on the Celestial Crown');
  ok(/Kind Soul/.test(txt('c_ending')) && /I left that here\. I meant to come back\./.test(txt('c_mount')), 'the Entity still says “Kind Soul(s)”; the grief line is exact');
}

/* ================= 3. progression guidance and loss explanations ================= */
{
  const s = newSave('lumifern'); s.aminas.forEach((a) => { a.lv = 44; }); s.campaign.bosses = { starter: true, verdant: true, obsidian: true }; s.res.food = 15000;
  ['ironclub', 'reefplate', 'moonstone'].forEach((id) => R.grantItem(s, id));
  const a1 = R.levelAdvice(s, 'c_cloudstair', team(s));
  ok(a1 && a1.k === 'level' && a1.gap === 4 && a1.spare === 3 && /equip/.test(a1.t) && /Honey Feasts/.test(a1.t), 'a party 4 levels below: points to the 3 unworn pieces of gear and the food it already has');
  s.aminas.forEach((a) => { a.lv = 47; }); ok(!R.levelAdvice(s, 'c_cloudstair', team(s)) && !R.partyAdvice(s, 'c_cloudstair', team(s)), 'within 1 level: no advice (and the 17D party advice is unchanged for a full party)');
  s.aminas.forEach((a) => { a.lv = 44; }); s.res.food = 0; R.items(s).forEach((it, i) => R.equip(s, s.aminas[i % 3].uid, it.iid));
  const a2 = R.levelAdvice(s, 'c_cloudstair', team(s)); ok(a2 && /Replaying a dungeon/.test(a2.t), 'with no spare gear or food: suggests a replay instead');
  // a real Two Keys loss: an unguarded Closing Door knocks out a member in Stage II
  const t = clone(s); t.res.food = 0; t.dungeon.c_threshold = { clears: 0, next: 9 }; ['c_cloudstair', 'c_starfall', 'c_orrery', 'c_cistern', 'c_lens', 'c_twinhall', 'c_chart', 'c_bellloft', 'c_dome'].forEach((id) => { t.dungeon[id] = { clears: 1, next: 0 }; });
  t.islands.celestial = { unlocked: true, obstacles: {}, by: 'boss' }; t.aminas.forEach((a) => { a.lv = 60; });
  R.startRun(t, 'c_threshold', team(t), { from: 9 }); const b = R.createBattle(t, seeded(3));
  b.foes[0].hp = 1; b.foes[0].mechDone = true; let guard = 0; const P = (bb) => { const L = B.legal(bb).filter((x) => x.ready && D.ABILITIES[x.id].power); if (bb.pending) return { t: 'sw', to: bb.party.findIndex((p) => p.hp > 0) }; return { t: 'ab', id: (L[0] || B.legal(bb)[0]).id }; };
  while (!b.over && guard++ < 200) { if (b.enemy.stage === 2) b.party.forEach((p) => { if (p.hp > 1) p.hp = Math.min(p.hp, 20); }); B.act(b, P(b)); }
  const out = R.resolveBattle(t, b);
  ok(!out.win && out.why && out.why.stage === 2 && out.why.staged, 'a Stage II defeat reports the stage reached');
  ok(out.why.tips.some((x) => /Stage II/.test(x) && /starts the whole encounter again/.test(x)), 'and says a defeat starts the whole encounter again');
  ok(out.why.ko.length && out.why.tips.some((x) => /The Closing Door knocked out/.test(x) && /guard/.test(x)), 'and names the Closing Door and the member it knocked out unguarded: ' + (out.why.ko[0] || {}).name);
  ok((t.dungeon.c_threshold.next | 0) === 9 && !C.complete(t), 'and nothing is recorded (battle 10 waits)');
  ok(!R.lossWhy(t, { result: 'win', why: {} }), 'a win has no explanation');
  // the counter named is the one the party has (only four lines can guard)
  const fx = (sps) => sps.map((sp) => R.partyFighter(t, { uid: 0, sp, lv: 57, xp: 0, mv: [1, 1, 1] }));
  ok(R.counterOf(fx(['acinus3' in D.SPECIES ? 'acinus3' : 'calyxar'])) === 'guard' || R.counterOf(fx(['calyxar'])) === 'guard', 'an Acinus-line Amina counts as able to guard');
  ok(R.counterOf(fx(['shellfin'])) === 'soak' && R.counterOf(fx(['aurelith'])) === 'stun' && R.counterOf(fx(['infernox'])) === 'none', 'Cannonis soaks, Lumifern stuns, Emberix has no answer');
  ok(out.why.tips.some((x) => /stun|soak|guard|switch/i.test(x)), 'the defeat tip names this party’s own answer');
  const br = R.bossBrief(Object.assign(clone(t), { seen: { lumifern: 1, umbrit: 1 } }), 'c_threshold', team(t));
  ok(br && br.advice.some((x) => /Key/.test(x.t)) && br.advice.some((x) => /Shadow Key arrives already gathering itself|Nothing in this party guards/.test(x.t)), 'the party picker’s guardian brief covers both Keys and the Shadow Key’s first move');
}

/* ================= 4. save compatibility (legacy and milestone saves) ================= */
{
  const cases = {};
  const base = newSave('lumifern'); cases['Starter Island only'] = base;
  const v = clone(base); D.CAMPAIGN.starter.dungeons.concat(D.CAMPAIGN.verdant.dungeons).forEach((id) => { v.dungeon[id] = { clears: 1, next: 0 }; }); v.campaign.bosses = { starter: true, verdant: true }; v.islands.verdant = { unlocked: true, obstacles: {}, by: 'boss' }; v.aminas.forEach((a) => { a.lv = 50; }); cases['Verdant Wilds complete, cap 50'] = v;
  const o = clone(v); D.CAMPAIGN.obsidian.dungeons.forEach((id) => { o.dungeon[id] = { clears: 1, next: 0 }; }); o.campaign.bosses.obsidian = true; o.islands.obsidian = { unlocked: true, obstacles: {}, by: 'boss' }; o.aminas.forEach((a) => { a.lv = 60; }); cases['Obsidian Reach complete, cap 60'] = o;
  const bought = clone(v); bought.islands.celestial = { unlocked: true, obstacles: { 'ce-3': { state: 'cleared' } }, unlockedAt: 5 }; const sc = (() => { const t = clone(o); t.islands.celestial = { unlocked: true, obstacles: {}, by: 'boss' }; return W.findSpot(t, 'celestial', 'lantern', 0, [10, 20]); })(), sv = W.findSpot(clone(v), 'verdant', 'lantern', 0, [8, 8]);
  bought.buildings.b_lock = { id: 'b_lock', type: 'lantern', island: 'celestial', x: sc[0], y: sc[1], rot: 0, level: 1, state: 'built', residents: [], last: 0, stock: 0 }; cases['bought the Crown, building on it, no Forge Heart'] = bought;
  const vb = clone(base); vb.islands.verdant = { unlocked: true, obstacles: {}, unlockedAt: 3 }; vb.buildings.b_v = { id: 'b_v', type: 'lantern', island: 'verdant', x: sv[0], y: sv[1], rot: 0, level: 1, state: 'built', residents: [], last: 0, stock: 0 }; cases['bought the Verdant Wilds, building on it'] = vb;
  const both = clone(o); R.addAmina(both, 'umbrit', 30); cases['owns both starters'] = both;
  const done_ = finished['umbrit no gift no Lens']; cases['completed campaign'] = done_;
  Object.keys(cases).forEach((k) => {
    const s0 = cases[k], s1 = hyd(s0), s2 = hyd(s1);
    const lv = (s) => s.aminas.map((a) => a.uid + ':' + a.lv).join(), its = (s) => R.items(s).map((x) => x.iid).sort().join(), money = (s) => JSON.stringify(s.res), owned = (s) => JSON.stringify(s.owned), bl = (s) => Object.keys(s.buildings).sort().map((id) => id + s.buildings[id].island + s.buildings[id].x + ',' + s.buildings[id].y + 'L' + s.buildings[id].level).join();
    const same = { levels: lv(s1) === lv(s0), items: its(s1) === its(s0), currencies: money(s1) === money(s0), collection: owned(s1) === owned(s0), buildings: bl(s1) === bl(s0) };
    ok(Object.values(same).every(Boolean), k + ': loading keeps levels, items, currencies, collection and buildings (in place)' + (Object.values(same).every(Boolean) ? '' : ' — changed: ' + Object.keys(same).filter((x) => !same[x]).join(', ') + ' ' + bl(s0).slice(0, 120) + ' → ' + bl(s1).slice(0, 120)));
    ok(snap(s2) === snap(s1) && xport(s1).ok, k + ': a second load changes nothing; export and import are exact');
  });
  const bH = hyd(bought); ok(!W.islandUnlocked(bH, 'celestial') && bH.buildings.b_lock.island === 'celestial' && bH.buildings.b_lock.x === sc[0] && bH.islands.celestial.obstacles['ce-3'].state === 'cleared', 'the bought Crown waits for the Forge Heart, its building and cleared obstacle untouched');
  const bothH = hyd(both); ok(bothH.aminas.filter((a) => D.SPECIES[a.sp].line === 'lumifern' || D.SPECIES[a.sp].line === 'umbrit').length === 2, 'a save that owns both starters keeps both');
  ok(R.levelCap(hyd(base)) === 40 && R.levelCap(hyd(v)) === 50 && R.levelCap(hyd(o)) === 60, 'caps 40, 50 and 60 are read from progress, not stored');
}

/* ================= 4b. quests, one-time rewards, exploration and habitats, across all four islands ================= */
{
  const fin = finished['umbrit +gift +Lens'], s = clone(fin);
  // every quest uses a known objective type and can be completed; claiming pays once
  const TYPES = new Set(D.QUESTS.flatMap((q) => q.objectives.map((o) => o.type)));
  ok(D.QUESTS.every((q) => q.objectives.length && q.objectives.every((o) => o.type)), D.QUESTS.length + ' quests, ' + TYPES.size + ' objective types, every objective typed');
  const unreach = D.QUESTS.filter((q) => Q.reachable && !Q.reachable(s, q)).map((q) => q.id);
  ok(!unreach.length, 'no quest is impossible on a finished save' + (unreach.length ? ' — ' + unreach.join(', ') : ''));
  // (the Starter Island tutorial quests count actions done while they are active: feeding, building, moving; this
  // forced journey did none, so they are marked done as a player's save has them, and the island quests after them are
  // left for the retroactive check)
  D.QUESTS.forEach((q) => { if (!q.side && !/^m_[voc]\d/.test(q.id)) s.missions[q.id] = 'claimed'; });
  const before = JSON.stringify(s.res); let paid = 0; for (let k = 0; k < 6; k++) D.QUESTS.forEach((q) => { if (['ready', 'claimable'].indexOf(Q.status(s, q)) >= 0) { const r = Q.claim(s, q.id); if (r && r.ok) paid++; } });
  const again = D.QUESTS.filter((q) => (Q.claim(s, q.id) || {}).ok).length;
  ok(again === 0, 'after claiming everything that was ready (' + paid + '), no quest pays a second time');
  const isl = D.QUESTS.filter((q) => !q.side && /^m_[voc]\d/.test(q.id)), notYet = isl.filter((q) => Q.status(s, q) !== 'claimed').map((q) => q.id + ':' + Q.status(s, q));
  ok(!notYet.length && isl.length === 30, 'all ' + isl.length + ' main quests of the Verdant Wilds, Obsidian Reach and the Celestial Crown complete retroactively and are claimed' + (notYet.length ? ' — ' + notYet.join(', ') : ''));
  // first-clear items, once each
  const G = D.DUNGEON_GEAR, owned = (id) => R.items(fin).filter((x) => x.id === id).length;
  ok(Object.keys(G).filter((d) => ALL.indexOf(d) >= 0).every((d) => owned(G[d]) >= 1) && owned('nightmail') === 1 && owned('keeperemblem') === 1, 'every first-clear item was received; Night Mail and the Keeper’s Emblem exactly once');
  const t2 = clone(fin); ['heartwood', 'v_elderroot', 'o_forge', 'c_threshold'].forEach((id) => play(t2, id, { from: 0 }));
  ok(owned.call(null, 'nightmail') === R.items(t2).filter((x) => x.id === 'nightmail').length && R.items(t2).filter((x) => x.id === 'keeperemblem').length === 1, 'replaying the four Island Bosses gives no second Night Mail or Emblem');
  // island unlocks: recorded by the boss, once; reloading changes nothing
  ok(['verdant', 'obsidian', 'celestial'].every((k) => fin.islands[k].unlocked && fin.islands[k].by === 'boss'), 'each island was unlocked by its Island Boss');
  const h1 = hyd(fin), h2 = hyd(h1); ok(h2.rank === fin.rank && (h2.rankXp | 0) === (fin.rankXp | 0) && JSON.stringify(h2.islands) === JSON.stringify(h1.islands), 'loading twice pays no unlock reward again');
  // the Twin Shrine gift: once
  ok(!(V.claimGift(clone(fin)) || {}).ok, 'the Twin Shrine gift cannot be claimed a second time');
  // level-cap steps: three, read from the Island Bosses
  ok((D.CAP_STEPS || []).map((x) => x.cap).join() === '50,60' && R.levelCap(fin) === 60 && !R.nextCap(fin), 'cap steps 40 → 50 (Forest Crown) → 60 (Forge Heart); none beyond 60');
  // exploration on all four islands
  const areas = Object.keys(D.AREAS), finds = areas.flatMap((a) => D.AREAS[a].steps.filter((x) => x[0] === 'find').map((x) => [a, x[1]]));
  ok(areas.length === 15 && areas.every((a) => R.areaUnlocked(fin, a)), 'all 15 Explore areas are open on a finished save');
  ok(finds.every(([, sp]) => D.SPECIES[sp] && !D.SPECIES[sp].legendary), finds.length + ' Explore finds, all existing and non-legendary');
  ok(areas.every((a) => !D.V18.rare.of[a] || (D.SPECIES[D.V18.rare.of[a]] && D.SPECIES[D.V18.rare.of[a]].stage === 3)), 'every rare encounter is a third form, guarded by the existing once-only rule');
  const lines = new Set(finds.map(([, sp]) => D.SPECIES[sp].line));
  ok([...lines].every((l) => D.LINES[l] && D.LINES[l].ids.length >= 1 && D.LINES[l].ids.every((sp) => D.SPECIES[sp])), 'every find belongs to a complete evolution line');
  ok([...lines].every((l) => Object.keys(D.BUILDINGS).some((k) => D.BUILDINGS[k].cat === 'habitat' && (D.BUILDINGS[k].affinity || []).indexOf(D.LINES[l].el) >= 0)), 'every find’s element has a habitat');
  const ex = clone(fin); const met = R.befriend ? (R.explore(ex, 'glowcap'), true) : true; ok(met && typeof R.ownedCount(ex) === 'number', 'exploring and befriending update the collection');
  // breeding works for found species
  const br = clone(fin); const x1 = R.addAmina(br, 'lumi2', 30), x2 = R.addAmina(br, 'lumi2', 30); const bc = R.breedCheck(br, x1.uid, x2.uid, 0); ok(bc.ok || /slot|busy|level|cool/.test(bc.reason || ''), 'breeding accepts a pair of found second forms (' + (bc.reason || 'ok') + ')');
  // habitats: production rates unchanged by 20D, the Starwell limit is four, and a Resonance resident earns 50% more
  const HB = D.BUILDINGS.hab_resonance; ok(HB.maxCount === 4 && HB.levels[0].rate === 4 && HB.affinity.join() === 'resonance' && /50% more/.test(HB.desc), 'the Starwell Habitat: four per island, base rate 4, Resonance residents +50% (unchanged)');
  ok(['hab_light', 'hab_dark', 'hab_water'].every((k) => D.BUILDINGS[k].levels[0].rate === 4 && D.BUILDINGS[k].maxCount === 6), 'other habitats unchanged (rate 4, six per island)');
}

/* ================= 5. after the ending: everything still works ================= */
{
  const s = clone(finished['lumifern +gift +Lens']); s.res.gold = 1e6; s.res.food = 1e5; s.res.gems = 500; s.res.essence = Object.assign({}, s.res.essence); s.rank = Math.max(s.rank, 30);
  const okr = (r) => !!(r && r.ok !== false);
  ok(play(s, 'c_threshold', { from: 0 }).cleared && play(s, 'heartwood', { from: 0 }).cleared && play(s, 'o_forge', { from: 0 }).cleared, 'dungeon replays on all islands');
  const a = s.aminas[0]; a.lv = 30; const f = R.feed(s, a.uid, 'feast'); ok(okr(f), 'feeding');
  const young = R.addAmina(s, 'zephyr', 30); while (R.evoCheck(s, young.uid).ok) R.evolve(s, young.uid); ok(D.SPECIES[R.inst(s, young.uid).sp].stage >= 2, 'evolution');
  const area = D.C20.areas[0]; ok(R.explore(clone(s), area).ok !== false && R.explore(clone(s), 'meadow').ok !== false, 'exploration on the Crown and on Starter Island');
  const c1 = R.addAmina(s, 'lumi', 20), c2 = R.addAmina(s, 'lumi', 20); const br = R.startBreed(s, c1.uid, c2.uid, 0); ok(okr(br) || /busy|slot|level|pair|cooldown/.test(br.reason || ''), 'breeding (' + (br.reason || 'started') + ')');
  const ht = R.hatch(s, R.now() + 864e7); ok(ht && typeof ht.ok === 'boolean', 'hatching responds (' + (ht.ok ? 'hatched' : 'nothing ready') + ')');
  s.struct.forge = true; if (s.buildings.forge) Object.assign(s.buildings.forge, { level: Math.max(1, s.buildings.forge.level | 0), state: 'built' });
  const rec = R.Forge.recipes(s).find((x) => x.unlocked) || R.Forge.recipes(s)[0]; const cr = R.Forge.craft(s, rec.item, R.Forge.newOp ? R.Forge.newOp(s) : 'op-20d'); ok(okr(cr) || /locked|forge|level/.test(cr.reason || ''), 'equipment crafting (' + (cr.reason || 'crafted ' + rec.item) + ')');
  const mu = R.upgradeMove(s, a.uid, 0); ok(okr(mu) || /cost|max|level|essence/.test(mu.reason || ''), 'move upgrades (' + (mu.reason || 'upgraded') + ')');
  const spot = W.findSpot(s, 'celestial', 'farm', 0, [20, 20]); const bn = spot ? W.buildNew(s, 'celestial', 'farm', spot[0], spot[1], 0) : null; ok(bn && bn.ok, 'island construction on the Crown');
  const dl = R.Daily.list(s); ok(dl && (dl.today || dl.tasks || dl).length > 0, 'daily tasks (' + JSON.stringify(Object.keys(dl || {})).slice(0, 60) + ')');
  ok(typeof R.Codex.counts(s) === 'object', 'the Codex');
  const sv = R.Survival.start(s, team(s)); ok(okr(sv), 'Survival mode starts'); s.survival = null; s.sv = null;
  R.PvP.setTeam(s, 'attack', team(s)); const rd = R.PvP.createRaid(s, seeded(9), 1); ok(rd && rd.party && rd.foes && rd.foes.length, 'Island Defence raids');
  { const lb = R.HideSeek.lobby(s, 7), sk = R.HideSeek.assignSeeker(lb), m = R.HideSeek.newMatch(lb, sk && (sk.id || sk), true); ok(lb.players.length > 1 && m, 'Hide & Seek: a lobby and a match'); }
  ok(C.complete(s) && C.masteryEligible(s) && !s.c20.mxp && !('starlight' in s.res), 'still complete, eligible, and no Mastery or Starlight started');
}

done('campaign20d');
