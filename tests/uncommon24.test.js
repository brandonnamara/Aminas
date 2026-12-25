// The breeding roster (Node, rules level; NOT a phone): the ten elements, dual typing, the ordered breeding grid, the
// choice of egg, Pentric's late find, save compatibility, and that every form has a sculpture, a portrait and a voice.
// Run: node tests/uncommon24.test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const { load, ok, done, seeded, ROOT, PINS, roster } = require('./harness');
const c = load(); const A = c.A, D = A.Data, S = A.State, R = A.Rules, W = A.World, H = R.Hatch;
const clone = (o) => JSON.parse(JSON.stringify(o)), E = Object.keys(D.ELEMENTS), P = roster(D);
const play = () => { const st = S.fresh(); st.phase = 'play'; st.starter = 'lumifern'; W.validate(st); st.struct.hatchery = true; Object.assign(st.buildings.hatchery, { level: 5, state: 'built' }); st.res.gold = 50000; st.res.food = 50000; st.flags.r2 = true; return st; };

/* ---- elements and typing ---- */
ok(E.length === 10 && E.join() === [...new Set(E)].join() && ['light', 'dark', 'nature', 'fire', 'water', 'earth', 'wind', 'resonance', 'metal', 'electric'].every((e) => D.ELEMENTS[e]), 'ten elements; the nine element ids that saves hold are unchanged');
ok(['Light', 'Dark', 'Water', 'Grass', 'Fire', 'Metal', 'Ground', 'Electric', 'Air', 'Iridescent'].every((n) => E.some((e) => D.ELEMENTS[e].name === n)), 'they are shown as Light, Dark, Water, Grass, Fire, Metal, Ground, Electric, Air and Iridescent');
const base = { light: 'lumifern', dark: 'umbrit', water: 'kairyu', nature: 'acinus', fire: 'igniflare', metal: 'zeep', earth: 'terraflora', electric: 'pentric', wind: 'zephyr', resonance: 'aimza' };
ok(E.every((e) => D.BASE_FAMILY[e] === base[e] && D.LINES[base[e]].el === e), 'every element has the base family the brief names, and that family leads with it');
const types = { sylvaneer: 'nature/light', emberix: 'fire/dark', pyrokai: 'fire/water', pyrospark: 'fire/wind', lumi: 'light/metal', atem: 'resonance/metal', meta: 'resonance/metal', aimza: 'resonance/light/dark' };
ok(Object.keys(types).every((l) => D.LINES[l].els.join('/') === types[l]), 'the established combinations hold, Aimza as Iridescent/Light/Dark among them');
ok(D.ROSTER.filter((s) => s.els.length === 3).every((s) => s.line === 'aimza'), 'Aimza is the only one with three elements');
ok(D.ROSTER.every((s) => s.els[0] === s.el && new Set(s.els).size === s.els.length && s.els.every((e) => D.ELEMENTS[e]) && s.els.join() === D.LINES[s.line].els.join()), 'every form lists real elements once each, its primary first, the same through all three stages');

/* ---- the 90 ordered combinations ---- */
{
  let gaps = [], twice = [], fam = {};
  Object.values(D.LINES).forEach((l) => { if (l.els.length === 2) (fam[l.els.join('/')] = fam[l.els.join('/')] || []).push(l.id); });
  E.forEach((a) => E.forEach((b) => { if (a !== b) { const f = fam[a + '/' + b] || []; if (!f.length) gaps.push(a + '/' + b); if (f.length > 1) twice.push(a + '/' + b + '=' + f.join('+')); } }));
  ok(gaps.length === 0, 'all 90 ordered pairs of elements have a family (Light/Water is not Water/Light)');
  ok(twice.join() === 'resonance/metal=meta+atem' || twice.join() === 'resonance/metal=atem+meta', 'no pair was given two families; only Atem and Meta share Iridescent/Metal, as before');
  ok(P.added.length === 85 && P.added.filter((l) => l !== 'pentric').length === 84 && P.okNew, '84 new families of three forms, plus Pentric');
  const names = D.ROSTER.map((s) => s.name), lines = Object.values(D.LINES).map((l) => l.name.toLowerCase());
  ok(new Set(names).size === names.length && new Set(lines).size === lines.length, 'no two forms share a name and no family was entered twice');
}

/* ---- forms ---- */
const X = D.ROSTER.filter((s) => s.added);
ok(X.length === 255 && X.every((s) => D.SPECIES[s.id].name === D.LINES[s.line].name + ['', ' II', ' III'][s.stage - 1]), 'the new forms are named Name, Name II, Name III');
ok(X.every((s) => s.title && s.pers && s.ent && s.lore && s.lore.length > 20 && s.abil.length === 2 && s.abil.every((a) => D.ABILITIES[a]) && s.art.vox === s.line && s.art.st === s.stage), 'each has a title, a personality, a Codex text, Ent’s remark, two real moves and its own model');
ok(new Set(X.map((s) => s.lore)).size === 255 && new Set(X.map((s) => s.title)).size === 255, 'and none of those texts or titles is used twice');
ok(P.added.every((l) => { const f = D.LINES[l].ids.map((i) => D.SPECIES[i].stats); return ['hp', 'atk', 'def', 'spd'].every((k) => f[0][k] < f[1][k] && f[1][k] < f[2][k]); }), 'every stage is stronger than the one before in all four values');
{ const old = D.ROSTER.filter((s) => !s.added && !D.LINES[s.line].legendary), top = (st, k) => Math.max(...old.filter((s) => s.stage === st).map((s) => s.stats[k])), low = (st, k) => Math.min(...old.filter((s) => s.stage === st).map((s) => s.stats[k]));
  ok(X.every((s) => ['hp', 'atk', 'def', 'spd'].every((k) => s.stats[k] <= top(s.stage, k) && s.stats[k] >= low(s.stage, k))), 'and stays inside the range the original families already had (no power creep)'); }
ok(X.every((s) => (s.stage === 1 ? s.evo.lv === 12 : s.stage === 2 ? s.evo.lv === 22 : !s.evo)), 'they evolve at the usual levels');

/* ---- breeding: both families of a pair, nothing new to pay ---- */
{
  let bad = [], n = 0;
  E.forEach((a) => E.forEach((b) => {
    const want = a === b ? [base[a]] : [a + '/' + b, b + '/' + a].map((k) => Object.values(D.LINES).filter((l) => l.els.join('/') === k && !l.legendary).map((l) => l.ids[0])).reduce((x, y) => x.concat(y), []);
    want.forEach((w) => {
      const st = play(), x = R.addAmina(st, base[a], 6), y = R.addAmina(st, base[b], 6), g = st.res.gold, f = st.res.food, r = R.startBreed(st, x.uid, y.uid, 0, w); n++;
      if (!r.ok || r.sp !== w || st.eggs[0].sp !== w || st.res.gold !== g - 40 || st.res.food !== f - 25) bad.push(a + '+' + b + '→' + w);
      else { const h = R.hatch(st, st.eggs[0].readyAt, 0); if (!h.ok || h.inst.sp !== w || !st.owned[w]) bad.push('hatch ' + w); }
    });
  }));
  ok(n > 180 && bad.length === 0, 'two base-family parents can lay every family of their pair, whichever parent comes first, for the usual cost (' + n + ' eggs laid and hatched)' + (bad.length ? ' ' + bad.slice(0, 5) : ''));
}
{
  const st = play(), a = R.addAmina(st, 'lumifern', 6), b = R.addAmina(st, 'kairyu', 6), r0 = R.recipesFor('light', 'water').map((x) => x.sp);
  ok(r0.includes('pearlume') && r0.includes('luminaut') && R.recipesFor('water', 'light').map((x) => x.sp).join() === r0.join(), 'Light and Water parents hold both Pearlume and Luminaut; the order of the parents does not matter');
  const p1 = H.pair(st, a.uid, b.uid, 0, 'pearlume'), p2 = H.pair(st, a.uid, b.uid, 0, 'luminaut');
  ok(p1.ok && p2.ok && p1.outcome.sp === 'pearlume' && p2.outcome.sp === 'luminaut' && p1.secs === p2.secs, 'the Hatchery shows the egg that was picked; cost and time are the same for both');
  const before = JSON.stringify(st), no = R.startBreed(st, a.uid, b.uid, 0, 'sunflare'); ok(!no.ok && no.reason === 'incompat' && JSON.stringify(st) === before, 'a family of another pair cannot be asked for');
  R.startBreed(st, a.uid, b.uid, 0, 'pearlume'); R.startBreed(st, a.uid, b.uid, 1, 'luminaut');
  ok(Object.values(st.recipes).sort().join() === 'luminaut,pearlume' && H.book(st).known.length === 2, 'the recipe book keeps both as separate recipes');
}
{
  const st = play(), bad = Object.keys(PINS.pairings).filter((k) => { const [e1, e2] = k.split('+'), r = R.recipesFor(e1, e2 || e1)[0]; return !r || r.sp !== PINS.pairings[k]; });
  ok(bad.length === 0, 'with nothing picked, each of the 30 original pairings lays the egg it always did');
  st.flags.r2 = false; const a = R.addAmina(st, 'lumifern', 6), b = R.addAmina(st, 'aimza', 6); ok(R.breedCheck(st, a.uid, b.uid, 0, 'prismara').reason === 'locked', 'Iridescent families stay locked until the Spire wakes, like the pairing they belong to');
}

/* ---- Pentric ---- */
{
  const st = play(), i = D.AREAS.windbluff.steps.findIndex((s) => s[0] === 'find' && s[1] === 'pentric'); ok(i >= 0 && P.added.filter((l) => D.SPECIES[l].src.some((s) => s.t === 'area')).join() === 'pentric', 'Pentric is found by exploring Wind Bluff; it is the first Electric Amina, and the only new family found in the wild');
  const last = i === D.AREAS.windbluff.steps.length - 1; ok(last, 'it comes after the finds that were already there, so they keep their order');
  st.stats.explores.windbluff = 40; ['pyrospark', 'zephyr'].forEach((k) => R.addAmina(st, k, 5)); const un = R.areaUnlocked; R.areaUnlocked = () => true; const r = R.explore(st, 'windbluff'); 
  ok(r.type === 'find' && r.find.sp === 'pentric', 'a save that had already explored all of Wind Bluff still finds it');
  const bf = R.befriend(st); ok(bf.ok && bf.inst.sp === 'pentric' && R.explore(st, 'windbluff').type === 'res', 'and only once'); R.areaUnlocked = un;
}

/* ---- battle ---- */
{
  const B = R.Battle, foe = (id, lv) => ({ sp: id, lv }); let crashed = [], idle = [];
  X.forEach((s, i) => { try { const b = B.create([B.fighter(s.id, 20)], [B.fighter(X[(i * 7 + 3) % X.length].id, 20)], { rng: seeded(i + 1) }); let t = 0; while (!b.over && t++ < 120) { const m = B.legal(b).filter((x) => x.ready); B.act(b, { t: 'ab', id: m[t % m.length].id }); } if (!b.over) idle.push(s.id); [b.party[0], b.enemy].forEach((f) => { if (!Number.isFinite(f.hp)) crashed.push(s.id + ' hp'); }); } catch (e) { crashed.push(s.id + ': ' + e.message); } });
  ok(crashed.length === 0 && idle.length <= 5, 'all 255 new forms fight a whole battle with their own moves' + (crashed.length ? ' ' + crashed.slice(0, 3) : '') + (idle.length ? ' (' + idle.length + ' ran to the 120-turn limit)' : ''));
  ok(D.TYPING.defence === 'primary' && ['water', 'wind'].every((e) => R.typeMult('electric', { el: e, els: [e] }) > 1) && R.typeMult('earth', { el: 'electric', els: ['electric'] }) > 1 && R.typeMult('water', D.SPECIES.pyrokai) === R.typeMult('water', D.SPECIES.igniflare), 'Electric is strong against Water and Air, Ground against Electric; a hit is judged against the primary element, as before');
}

/* ---- saves ---- */
{
  // a save from before the roster: nothing in it knows the new elements or families
  const st = play(); P.ids.forEach((id, i) => { if (i % 3 === 0) R.addAmina(st, id, 7 + (i % 9)); }); st.recipes = { 'fire+light': 'igniflare', 'light+water': 'kairyu' }; st.eggs = [{ slot: 0, sp: 'igniflare', parents: ['lumifern', 'pyrokai'], startedAt: 1, readyAt: 2 }];
  if (st.essence) { delete st.essence.electric; st.essence.fire = 33; st.essence.metal = 7; } const raw = clone(st), m = S.hydrate(clone(raw)).st;
  const strip = (l) => l.map((a) => [a.uid, a.sp, a.lv, a.xp].join()).join('|');
  ok(m && strip(m.aminas) === strip(raw.aminas) && m.recipes['fire+light'] === 'igniflare' && m.eggs[0].sp === 'igniflare', 'an older save keeps every Amina, its levels, its recipes and its egg');
  ok(R.Essence.get(m, 'fire') === 33 && R.Essence.get(m, 'metal') === 7 && R.Essence.get(m, 'electric') === 0 && R.Essence.gain(m, 'electric', 5) === 5, 'essences are kept; Electric Essence starts at 0 and can be earned');
  ok(S.SCHEMA === 6, 'the save format did not have to change');
  // every form, stored and read again
  const s2 = play(); let full = 0; X.forEach((s) => { if (R.addAmina(s2, s.id, 5)) full++; }); const t = S.hydrate(clone(s2)).st;
  ok(full >= 20 && t.aminas.length === s2.aminas.length && t.aminas.every((a) => D.SPECIES[a.sp]) && strip(t.aminas) === strip(s2.aminas), 'new families are stored and read back by id (' + full + ' in one save)');
}

/* ---- every form has a sculpture, a portrait and a voice ---- */
{
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), files = [...html.matchAll(/src="(src\/voxel[^"?]*\.js|src\/data\.js|src\/roster[^"?]*\.js)/g)].map((m) => m[1]);
  const v = vm.createContext({ console, Math }); v.window = v; v.globalThis = v; files.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), v, { filename: f }));
  const V = v.A.Voxel, none = []; D.ROSTER.forEach((s) => { const m = V.SPECIES[s.art.vox] && V.model(s.art.vox, s.art.st); if (!m || !m._vis || m._vis.length < 60) none.push(s.id); });
  ok(D.ROSTER.length === 318 && none.length === 0, 'all 318 forms have a sculpted model' + (none.length ? ' missing: ' + none.slice(0, 6) : ''));
  const noPic = D.ROSTER.filter((s) => { try { return fs.statSync(path.join(ROOT, 'assets/portraits', s.id + '.webp')).size < 2000; } catch (e) { return true; } }).map((s) => s.id);
  ok(noPic.length === 0, 'and a portrait of it' + (noPic.length ? ' missing: ' + noPic.slice(0, 6) : ''));
  const au = fs.readFileSync(path.join(ROOT, 'src/audio.js'), 'utf8'), mv = fs.readFileSync(path.join(ROOT, 'src/3d/uncommon.js'), 'utf8');
  const rec = P.added.map((l) => (au.match(new RegExp('^    ' + l + ': \\{ (base: .*) \\},$', 'm')) || [])[1]);
  ok(rec.every(Boolean) && new Set(rec).size === 85, 'each new family has its own voice');
  ok(P.added.every((l) => new RegExp("family\\('[^']*\\b" + l + '\\b').test(mv)), 'and its own way of moving');
}
done('uncommon24');
