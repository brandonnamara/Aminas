// Phase 24 final: the Obsidian Reach level-cap record (st.o19.cap) — the one save field that changed during the live
// release-candidate update. Node, rules level (NOT a phone). It establishes, with representative legacy and current saves:
// - what the field is: the last level cap the player has been TOLD about (so "Level cap raised" is shown once). The cap
//   itself is R.levelCap(st), worked out from the Island Bosses defeated; it never reads st.o19.cap;
// - its default: absent on a new save; the first quiet visit to the island (or a cap-raising victory) writes the current
//   cap, with no notice when nothing was raised; the load repair clamps a stored value to 40..60;
// - that no value of it, legitimate or corrupt, changes a level, XP, the cap, feeding, campaign records or Mastery.
// Run: node tests/save24-o19cap.test.js
const { load, ok, done } = require('./harness');
const c = load(); const A = c.A, D = A.Data, S = A.State, R = A.Rules, O = R.O19, P = R.Prog;
const clone = (o) => JSON.parse(JSON.stringify(o));
const fresh = () => { const s = S.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'Rowan', look: null }; return s; };
const beat = (s, ...ids) => { s.campaign = s.campaign || {}; s.campaign.bosses = s.campaign.bosses || {}; ids.forEach((i) => (s.campaign.bosses[i] = true)); return s; };
const roundTrip = (st) => { S.state = st; S.save(); S.load(); return S.state; };
// levels, XP, Mastery, the cap and the campaign record must match exactly. Rank and food are compared as "not lower": the
// load also awards achievements a hand-made save has already earned, which can add Player Rank (unrelated to o19).
const progress = (st) => ({ lv: st.aminas.map((a) => [a.uid, a.lv, a.xp, a.m21 || null]), cap: R.levelCap(st), next: R.nextCap(st), bosses: (st.campaign && st.campaign.bosses) || {} });
const notLower = (a, b) => b.rank >= a.rank && b.res.food >= a.res.food;

/* ---------- 1. what the field is ---------- */
ok(S.newGame().o19 && JSON.stringify(S.newGame().o19) === '{"seen":{}}', 'a new save starts with st.o19 = { seen: {} }: no cap record yet');
{
  // R.levelCap never reads st.o19.cap: for every boss combination, every stored value gives the same cap as none
  const values = [undefined, null, 0, 40, 50, 60, 999, -5, 'abc', '55'], combos = [[], ['verdant'], ['verdant', 'obsidian'], ['verdant', 'obsidian', 'celestial']], expect = [40, 50, 60, 60];
  const bad = [];
  combos.forEach((cb, i) => values.forEach((v) => { const s = beat(fresh(), ...cb); if (v === undefined) delete s.o19.cap; else s.o19.cap = v; if (R.levelCap(s) !== expect[i] || JSON.stringify(R.nextCap(s)) !== JSON.stringify(R.nextCap(beat(fresh(), ...cb)))) bad.push(cb.join('+') + '=' + v); }));
  ok(bad.length === 0, 'the level cap comes only from the Island Bosses defeated (40, 50, 60): 40 stored values × 4 boss states give the same cap and next cap as no record' + (bad.length ? ' (differs: ' + bad.join(', ') + ')' : ''));
}

/* ---------- 2. default and when it is written ---------- */
{
  const s = fresh(); const r = roundTrip(clone(s));
  ok(r.o19.cap === undefined, 'storing and loading a new save does not write it (the load repair leaves an absent record absent)');
  ok(O.capNotice(r) === null && r.o19.cap === 40, 'the first check on a new save writes the current cap (40) and announces nothing');
  ok(O.capNotice(r) === null && r.o19.cap === 40, 'checking again changes nothing');
  // exactly what the live update showed: a save whose record was absent gains { cap: 40 } and nothing else
  const before = clone(s); delete before.o19.cap; const after = clone(before); O.capNotice(after);
  const changed = Object.keys(Object.assign({}, before, after)).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]));
  ok(changed.join() === 'o19' && JSON.stringify(after.o19) === '{"seen":{},"cap":40}', 'the live-update observation reproduced: only o19 changes, from {"seen":{}} to {"seen":{},"cap":40}');
}

/* ---------- 3. representative legacy and current saves ---------- */
// a) a v0.1 save (schema 1, before Obsidian Reach existed): migrates with the default record, nothing lowered
{
  const v01 = { schema: 1, phase: 'play', starter: 'lumifern', introDone: true, res: { gold: 50, food: 20, gems: 1 }, rank: 2, rankXp: 0, aminas: [{ uid: 1, sp: 'lumifern', lv: 4, xp: 3, hp: 30 }], nextUid: 2, flags: {}, struct: { hollow: true } };
  const h = S.hydrate(clone(v01)).st;
  ok(h.schema === 6 && h.o19 && h.o19.cap === undefined && h.aminas[0].lv === 4 && h.aminas[0].xp === 3 && R.levelCap(h) === 40, 'a schema-1 save migrates to 6 with the default record; level 4 and its XP kept; cap 40');
}
// b) a save from before staged caps (Phase 18 era): Aminas above 40 without the Forest Crown are never lowered
{
  const s = fresh(); const a = R.addAmina(s, 'lumifern', 55); a.xp = 0; const b = R.addAmina(s, 'cannonis', 40); b.xp = 0; delete s.o19; delete s.capSeen; s.capSeen = 50; // the v45 preview's top-level record
  const r = roundTrip(clone(s)), ra = r.aminas.find((x) => x.sp === 'lumifern');
  ok(ra.lv === 55 && R.levelCap(r) === 40 && r.o19 && JSON.stringify(r.o19) === '{"seen":{}}' && r.capSeen === undefined, 'a pre-19B save: a level-55 Amina stays 55 under the 40 cap; o19 is created empty; the old top-level capSeen is removed');
  const out = R.addXp(r, ra, 5000);
  ok(out.capped && ra.lv === 55 && ra.xp === 0, 'XP for an Amina above the cap is refused, never taken away (still level 55)');
  ok(O.capNotice(r) === null && r.o19.cap === 40 && ra.lv === 55, 'its first cap check writes 40 and announces nothing; still level 55');
}
// c) a Phase 19B/19C save that beat the Forest Crown before the notice existed (record absent): told once about 50
{
  const s = beat(fresh(), 'verdant'); R.addAmina(s, 'lumifern', 50); delete s.o19.cap; const r = roundTrip(clone(s));
  ok(R.levelCap(r) === 50 && O.capNotice(r) === 50 && r.o19.cap === 50 && O.capNotice(r) === null, 'a 19B-era save with the Forest Crown beaten and no record: cap 50, announced once, then recorded as 50');
}
// d) a current end-of-campaign save with the record at 60
{
  const s = beat(fresh(), 'verdant', 'obsidian', 'celestial'); const a = R.addAmina(s, 'lumifern', 60); a.xp = 0; s.o19.cap = 60; s.o19.seen = { forge: 5 };
  const p0 = progress(s), r = roundTrip(clone(s));
  ok(r.o19.cap === 60 && r.o19.seen.forge === 5 && JSON.stringify(progress(r)) === JSON.stringify(p0) && notLower(s, r) && O.capNotice(r) === null, 'an end-of-campaign save (cap 60, a place visited): kept exactly, no notice');
  const e = clone(r); delete e.o19.cap; const pe = progress(e); ok(O.capNotice(e) === 60 && JSON.stringify(progress(e)) === JSON.stringify(pe), 'with its record missing it only shows the "cap 60" notice once more; nothing else changes');
}
// e) values a save can hold through older builds, hand editing or damage: clamped by the load repair, harmless
{
  const cases = [[999, 60], [-5, 40], ['abc', 40], [0, 40], ['55', 55], [45.5, 45.5], [null, null]];
  const got = cases.map(([v, want]) => { const s = beat(fresh(), 'verdant'); s.o19.cap = v; const r = roundTrip(clone(s)); return [v, r.o19.cap, want, R.levelCap(r)]; });
  const bad = got.filter(([, g, w, cap]) => g !== w || cap !== 50);
  ok(bad.length === 0, 'stored values are clamped to 40..60 on load (999→60, -5→40, "abc"→40, 0→40, "55"→55; null is left unset) and the cap stays 50' + (bad.length ? ' ' + JSON.stringify(bad) : ''));
  // a record ABOVE the real cap (only possible by editing): the cap is still 50 and only a notice is skipped later
  const s = beat(fresh(), 'verdant'); const a = R.addAmina(s, 'lumifern', 49); a.xp = 0; s.o19.cap = 60; const r = roundTrip(clone(s)), ra = r.aminas[r.aminas.length - 1];
  ok(R.levelCap(r) === 50 && O.capNotice(r) === null, 'a record above the real cap (60 with only the Forest Crown) does not raise the cap: still 50');
  R.addXp(r, ra, R.xpNeed(49) * 3); ok(ra.lv === 50 && ra.xp === 0, 'its Amina still levels normally to 50 and stops there');
  beat(r, 'obsidian'); ok(R.levelCap(r) === 60 && O.capNotice(r) === null && (R.addXp(r, ra, R.xpNeed(50)), ra.lv === 51), 'after the Forge Heart the cap rises to 60 and the Amina grows (the only effect: the "raised" notice is not repeated)');
  // a record BELOW the real cap: a notice appears once; nothing else
  const t = beat(fresh(), 'verdant', 'obsidian'); t.o19.cap = 40; const tp = progress(t); ok(O.capNotice(t) === 60 && JSON.stringify(progress(t)) === JSON.stringify(tp), 'a record below the real cap only brings back the notice once');
}

/* ---------- 4. no legitimate progression can be lost ---------- */
{
  // every boss state × every record value: levels, XP, cap, next cap, bosses, food and rank identical before and after
  // storing, loading and the cap check; and feeding previews the same
  const bad = [], after = {};
  [[], ['verdant'], ['verdant', 'obsidian'], ['verdant', 'obsidian', 'celestial']].forEach((cb) => [undefined, 40, 50, 60, 999, 'x'].forEach((v) => {
    const s = beat(fresh(), ...cb); [12, 39, 40, 47, 50, 58, 60].forEach((lv, i) => { const a = R.addAmina(s, ['lumifern', 'cannonis', 'emberix', 'zeep'][i % 4], lv); a.xp = lv < 60 ? Math.min(7, R.xpNeed(lv) - 1) : 0; }); s.res.food = 400;
    if (v === undefined) delete s.o19.cap; else s.o19.cap = v;
    const p0 = progress(s), feed0 = P && P.feedPreview ? s.aminas.map((a) => JSON.stringify(P.feedPreview(s, a, 'snack'))) : null;
    const r = roundTrip(clone(s)); O.capNotice(r); O.capNotice(r);
    const feed1 = feed0 ? r.aminas.map((a) => JSON.stringify(P.feedPreview(r, a, 'snack'))) : null;
    if (JSON.stringify(progress(r)) !== JSON.stringify(p0) || !notLower(s, r) || JSON.stringify(feed0) !== JSON.stringify(feed1)) bad.push(cb.join('+') + '/' + v);
    const key = cb.join('+'); after[key] = after[key] || []; after[key].push(JSON.stringify({ p: progress(r), rank: r.rank, food: r.res.food }));
  }));
  const varies = Object.keys(after).filter((k) => new Set(after[k]).size !== 1);
  ok(varies.length === 0, 'for each boss state the loaded save is identical whatever the record held (absent, 40, 50, 60, 999 or junk)' + (varies.length ? ' (varies: ' + varies.join(', ') + ')' : ''));
  ok(bad.length === 0, '24 saves (4 boss states × 6 record values, 7 Aminas from level 12 to 60): store, load and the cap check change no level, XP, Mastery, cap or campaign record, and lower no rank or food; feeding previews are the same' + (bad.length ? ' (changed: ' + bad.join(', ') + ')' : ''));
}
done('o19 cap record 24');
