/* Aminas — Phase 21A: Resonance Mastery, Starlight and cosmetic progression (rules only; the interface is
   src/ui-mastery21a.js).

   Mastery opens once, when the main campaign is complete (st.c20.mastery === 'eligible', set by the first chain-valid
   clear of The Two Keys; older saves that cleared it are recognised by the 20C repair). From then on, battle XP that a
   level-60 Amina earns in a won battle fills its own Mastery bar instead of being discarded. Nothing is retroactive:
   XP discarded before the unlock is gone, and the level cap stays 60.

   What Mastery is NOT: no stat of any kind (health, attack, defence, speed, damage), no ordinary XP stored anywhere,
   no food conversion (feeding is still refused at 60), no daily limit. It feeds only cosmetic things:
   - per Amina, prestige marks on its card (a star, then frames at ranks 5, 10, 15 and 20, then Resonance Stars);
   - for the save, Starlight: an account-wide currency that buys only cosmetics (auras, colour appearances, island
     decorations, titles). It never converts into gold, gems, food or essence, and nothing in the game sells it.

   Which battles count: exactly those that already pay battle XP, through the one function that pays it
   (partyAfterWin): won dungeon battles (first runs, replays, "fight the guardian again") and won Survival waves.
   Island Defence, PvP practice, Hide & Seek, the showcase's practice battles, feeding and the developer panel pay no
   battle XP, so they pay no Mastery. The 17C overlevel scale applies before Mastery sees the XP (a foe five or more
   levels below pays 25%), so farming low-level dungeons is the slowest way to earn it.

   Save: per Amina inst.m21 = { r: rank, x: XP into the next rank, s: Resonance Stars, t: lifetime Mastery XP } and
   inst.cos = { aura, hue }; per save st.m21 = { sl: balance, earned, spent, own: { id: when }, title, seen, log }.
   Older saves gain these fields only when Mastery opens; nothing is granted on load. */
(function (root) {
  'use strict';
  const A = root.A, D = A.Data, R = A.Rules, W = A.World, C = R.C20;
  if (!R || !C || !W) return;

  /* ================================================================ data */
  // Ranks 1–20: each costs the XP of level 60 (4,816), 15% more per rank after the first (ranks 20: 18,542; all twenty:
  // 233,576). After rank 20, every 18,542 XP is a Resonance Star, without end (repeatable prestige).
  const BASE = R.xpNeed(60);
  D.M21 = {
    base: BASE, step: 0.15, ranks: 20,
    cost: (r) => Math.round(BASE * (1 + 0.15 * (r - 1))), // XP for rank r (1..20)
    starCost: Math.round(BASE * (1 + 0.15 * 19)),
    // Starlight for reaching rank r, and for each Resonance Star
    slRank: (r) => (r <= 5 ? 20 : r <= 10 ? 30 : r <= 15 ? 40 : 50), slStar: 30,
    // a wearable cosmetic needs this Mastery rank on the Amina wearing it (a sign of the bond, not a paywall)
    wearRank: { aura: 3, hue: 5 },
    decorPerIsland: 4,
    frames: [[1, 'star', 'Resonant star'], [5, 'bronze', 'Resonant frame'], [10, 'silver', 'Attuned frame'], [15, 'gold', 'Radiant frame'], [20, 'prism', 'Ascendant frame']],
  };
  // The cosmetic catalogue. Prices from tools/p21a-sim.js (docs/audit21a/sim.json): the first title in about an hour of
  // ordinary post-campaign play, the whole collection in a few dozen hours across several Aminas.
  // aura: battle pixel-aura palettes (one instanced mesh, the boss aura's own system). hue: a colour appearance that
  // changes only the Amina's neutral (low-saturation) voxels and lifts or deepens the rest without moving their hue, so
  // its element still reads at a glance. decor: a reusable design, placed free up to 4 per island. title: shown in the
  // profile with its emblem.
  D.COSMETICS = {
    aura_celestial: { cat: 'aura', name: 'Celestial Drift', price: 180, look: { hue: 'celestial' }, desc: 'Pale gold and sky-cyan motes rise and turn, like the observatory’s lenses catching dawn.' },
    aura_solar: { cat: 'aura', name: 'Solar Crown', price: 150, look: { hue: 'solar' }, desc: 'Warm sun-gold sparks climb in a slow crown.' },
    aura_lunar: { cat: 'aura', name: 'Lunar Hush', price: 150, look: { hue: 'lunar' }, desc: 'Moon-silver and lavender motes drift up without a sound.' },
    aura_prismatic: { cat: 'aura', name: 'Prismatic Choir', price: 260, look: { hue: 'rainbow', prismatic: true }, desc: 'Every colour of the Choir, turning in order. The aura Island Bosses wear, made gentle.' },
    aura_void: { cat: 'aura', name: 'Quiet Void', price: 220, look: { hue: 'void', dark: true }, desc: 'Small deep-violet cubes, darker than the night around them, rise and fade.' },
    hue_gilded: { cat: 'hue', name: 'Gilded Trim', price: 200, look: { neutral: '#e8c36a', mix: 0.55, l: 0.02 }, desc: 'Pale and white details turn to soft gold. Element colours stay as they are.' },
    hue_moonsilver: { cat: 'hue', name: 'Moonsilver', price: 160, look: { neutral: '#c9c6e8', mix: 0.5, l: 0.03 }, desc: 'Pale details take a cool silver-lavender sheen.' },
    hue_frost: { cat: 'hue', name: 'Frostglass', price: 160, look: { neutral: '#bfeaf2', mix: 0.5, l: 0.04 }, desc: 'Pale details turn to clear ice-blue glass.' },
    hue_rosegold: { cat: 'hue', name: 'Rose Gold', price: 180, look: { neutral: '#efb7a0', mix: 0.5, l: 0.02 }, desc: 'Pale details warm to rose gold.' },
    hue_starlit: { cat: 'hue', name: 'Starlit', price: 140, look: { l: 0.06, s: -0.04, glow: '#9fe8ff', gi: 0.08 }, desc: 'A little brighter all over, with the faintest starlight glow.' },
    hue_dusk: { cat: 'hue', name: 'Duskglass', price: 140, look: { l: -0.06, s: 0.08 }, desc: 'Deeper, richer colours, as at the hour the observatory opens.' },
    decor_starlamp: { cat: 'decor', name: 'Star-Lamp', price: 80, building: 'sl_starlamp', desc: 'A slim brass lamp with a caged star. It hums at night.' },
    decor_crystals: { cat: 'decor', name: 'Amethyst Garden', price: 100, building: 'sl_crystals', desc: 'A bed of amethyst crystals in a moonstone ring.' },
    decor_moonbench: { cat: 'decor', name: 'Moonstone Bench', price: 120, building: 'sl_moonbench', desc: 'A pale bench with gold feet, for watching the sky.' },
    decor_banner: { cat: 'decor', name: 'Keepers’ Banner', price: 140, building: 'sl_banner', desc: 'A banner in two halves, gold and violet, on one pole.' },
    decor_lensarch: { cat: 'decor', name: 'Lens Arch', price: 160, building: 'sl_lensarch', desc: 'A brass arch holding a round glass lens up to the light.' },
    decor_orrery: { cat: 'decor', name: 'Little Orrery', price: 220, building: 'sl_orrery', desc: 'A table orrery on a moonstone plinth. Its arms stay where the Keepers left them.' },
    title_kindsoul: { cat: 'title', name: 'Friend of Kind Souls', price: 60, emblem: { icon: 'paw', color: '#8fe6d6' }, desc: 'A title for your profile.' },
    title_wayfinder: { cat: 'title', name: 'Wayfinder of the Four Isles', price: 90, emblem: { icon: 'compass', color: '#ffd86b' }, desc: 'A title for your profile.' },
    title_doorkeeper: { cat: 'title', name: 'Keeper of the Quiet Door', price: 150, emblem: { icon: 'gate', color: '#c9b8ff' }, desc: 'A title for your profile.' },
    title_resonant: { cat: 'title', name: 'Resonant', price: 200, emblem: { icon: 'spark', color: '#ff9ee0' }, req: { rank: 10 }, desc: 'A title for your profile. Needs an Amina at Mastery rank 10.' },
  };
  Object.keys(D.COSMETICS).forEach((k) => { D.COSMETICS[k].id = k; });
  D.COSMETIC_CATS = [['aura', 'Auras'], ['hue', 'Colour appearances'], ['decor', 'Island decorations'], ['title', 'Titles']];

  // the decorations: decor buildings with no production, free to place once their design is owned
  const L0 = { cost: {}, time: 0 };
  [['sl_starlamp', 1, 1], ['sl_crystals', 1, 1], ['sl_moonbench', 2, 1], ['sl_banner', 1, 1], ['sl_lensarch', 2, 1], ['sl_orrery', 2, 2]].forEach(([id, w, h]) => {
    const c = Object.values(D.COSMETICS).find((x) => x.building === id);
    D.BUILDINGS[id] = { id, name: c.name, cat: 'decor', w, h, canMove: true, canStore: true, canRotate: true, req: { cos: c.id }, maxCount: D.M21.decorPerIsland, art: id, desc: c.desc + ' A Starlight design: place up to ' + D.M21.decorPerIsland + ' on each island, free.', levels: [L0], starlight: true };
    if (D.CATALOG.indexOf(id) < 0) D.CATALOG.push(id);
  });

  /* ================================================================ state */
  const M = (R.M21 = {});
  M.eligible = (st) => !!(st && C.masteryEligible(st));
  M.rec = function (st) {
    const m = (st.m21 = st.m21 && typeof st.m21 === 'object' ? st.m21 : {});
    m.sl = Math.max(0, m.sl | 0); m.earned = Math.max(0, m.earned | 0); m.spent = Math.max(0, m.spent | 0);
    m.own = m.own && typeof m.own === 'object' ? m.own : {}; m.log = Array.isArray(m.log) ? m.log : [];
    return m;
  };
  M.of = function (inst) { const x = inst && inst.m21; return { r: (x && x.r) | 0, x: (x && x.x) | 0, s: (x && x.s) | 0, t: (x && x.t) | 0 }; };
  const capped = (st, inst) => inst.lv >= D.MAX_LEVEL && R.levelCap(st) >= D.MAX_LEVEL;
  M.need = (r) => (r < D.M21.ranks ? D.M21.cost(r + 1) : D.M21.starCost); // XP to the next rank (or star) from rank r
  M.frame = (r) => { let f = null; D.M21.frames.forEach((x) => { if (r >= x[0]) f = { rank: x[0], key: x[1], name: x[2] }; }); return f; };
  const log = (m, e) => { m.log.push(Object.assign({ at: R.now() || 1 }, e)); if (m.log.length > 40) m.log.splice(0, m.log.length - 40); };

  // Mastery XP for one Amina. Only called from inside a won battle's XP pay-out (see the wrapper below).
  M.gain = function (st, inst, amt) {
    if (!M.eligible(st) || !inst || !capped(st, inst) || !(amt > 0)) return null;
    const m = M.rec(st), cur = M.of(inst), out = { uid: inst.uid, sp: inst.sp, xp: Math.round(amt), ranks: [], stars: 0, sl: 0, from: cur.r };
    cur.x += Math.round(amt); cur.t += Math.round(amt);
    while (cur.x >= M.need(cur.r)) {
      cur.x -= M.need(cur.r);
      if (cur.r < D.M21.ranks) { cur.r++; out.ranks.push(cur.r); out.sl += D.M21.slRank(cur.r); }
      else { cur.s++; out.stars++; out.sl += D.M21.slStar; }
    }
    inst.m21 = cur; out.rank = cur.r; out.x = cur.x; out.need = M.need(cur.r); out.starsTotal = cur.s;
    if (out.sl) { m.sl += out.sl; m.earned += out.sl; log(m, { k: 'earn', n: out.sl, uid: inst.uid, r: cur.r, s: cur.s }); }
    out.ranks.forEach((r) => R.emit('masteryRank', { uid: inst.uid, sp: inst.sp, rank: r }));
    if (out.stars) R.emit('masteryStar', { uid: inst.uid, sp: inst.sp, stars: cur.s });
    if (out.sl) R.emit('starlight', { n: out.sl, uid: inst.uid });
    return out;
  };

  // The XP pay-out: R.addXp is the only place battle XP lands. Mastery takes the share a capped Amina would have lost,
  // but only while a won battle is being paid (dungeon or Survival) — never feeding or developer shortcuts.
  let paying = null;
  const addXp0 = R.addXp;
  R.addXp = function (st, inst, amt) {
    const before = inst ? inst.lv : 0, xp0 = inst ? inst.xp : 0;
    const r = addXp0.apply(this, arguments);
    if (paying && !M._simOff && inst && amt > 0 && M.eligible(st) && capped(st, inst)) {
      // the part not used by ordinary levels: all of it for an Amina already at 60; the overflow for one that reached
      // 60 in this battle (ordinary XP below 60 is untouched)
      let left = amt;
      if (before < D.MAX_LEVEL) { let need = 0; for (let l = before; l < D.MAX_LEVEL; l++) need += R.xpNeed(l); left = Math.max(0, amt - (need - xp0)); }
      const g = left > 0 ? M.gain(st, inst, left) : null;
      if (g) { paying.push(g); r.mastery = g; }
    }
    return r;
  };
  // wrap the two battle pay-outs: the gains are attached to the result for the victory screen
  const wrapPay = (obj, key, attach) => { const f0 = obj[key]; if (!f0) return;
    obj[key] = function (st) { const outer = paying; paying = []; let out; try { out = f0.apply(this, arguments); } finally { const got = paying; paying = outer; if (out && got.length) attach(out, got); } return out; }; };
  const attach = (out, got) => {
    out.mastery = got; out.starlight = got.reduce((n, g) => n + g.sl, 0);
    (out.xp || []).forEach((x) => { const g = got.find((y) => y.uid === x.uid); if (g) x.mastery = g; });
  };
  wrapPay(R, 'resolveBattle', attach);
  if (R.Survival) wrapPay(R.Survival, 'resolve', attach);
  // Phase 21B: the Island Boss rematch pays battle XP through its own resolve; it is wrapped the same way (exported
  // for that one use, so the rule "Mastery only inside a won battle's pay-out" stays in this file)
  M._wrapPay = (obj, key) => wrapPay(obj, key, attach);

  /* ================================================================ unlock */
  // shown once: st.m21.seen. A save that completes the campaign gets it after the completion card; an older completed
  // save gets it on its next visit. The record is created here, never before eligibility.
  M.pendingAnnounce = (st) => M.eligible(st) && !(st.m21 && st.m21.seen);
  M.announced = function (st) { if (!M.eligible(st)) return false; const m = M.rec(st); if (m.seen) return false; m.seen = R.now() || 1; return true; };

  /* ================================================================ Starlight shop */
  M.owns = (st, id) => !!(st.m21 && st.m21.own && st.m21.own[id]);
  M.bestRank = (st) => (st.aminas || []).reduce((n, a) => Math.max(n, M.of(a).r), 0);
  M.reqOk = (st, c) => !(c.req && c.req.rank && M.bestRank(st) < c.req.rank);
  M.canBuy = function (st, id) {
    const c = D.COSMETICS[id];
    if (!c) return { ok: false, reason: 'unknown', text: 'That is not in the shop.' };
    if (!M.eligible(st)) return { ok: false, reason: 'locked', text: 'Starlight opens when the main story is complete.' };
    if (M.owns(st, id)) return { ok: false, reason: 'owned', text: 'You already have this.' };
    if (!M.reqOk(st, c)) return { ok: false, reason: 'req', text: 'Needs an Amina at Mastery rank ' + c.req.rank + '.' };
    const m = M.rec(st);
    if (m.sl < c.price) return { ok: false, reason: 'short', short: c.price - m.sl, text: 'You need ' + (c.price - m.sl) + ' more Starlight.' };
    return { ok: true, price: c.price, after: m.sl - c.price };
  };
  // confirm must be true (only the confirmation button sends it); price is the price the sheet showed, so a purchase
  // whose price or balance changed meanwhile is refused rather than charging something else
  M.buy = function (st, id, confirm, price) {
    if (confirm !== true) return { ok: false, reason: 'confirm' };
    const c = M.canBuy(st, id); if (!c.ok) return c;
    if (price != null && price !== c.price) return { ok: false, reason: 'changed', text: 'The price changed. Please check again.' };
    const m = M.rec(st); m.sl -= c.price; m.spent += c.price; m.own[id] = R.now() || 1; log(m, { k: 'buy', n: c.price, id });
    R.emit('cosmeticBought', { id, price: c.price });
    return { ok: true, id, price: c.price, sl: m.sl };
  };

  /* ================================================================ wearing */
  M.canWear = function (st, uid, id) {
    const inst = R.inst(st, uid), c = D.COSMETICS[id];
    if (!inst || !c || (c.cat !== 'aura' && c.cat !== 'hue')) return { ok: false, reason: 'invalid' };
    if (!M.owns(st, id)) return { ok: false, reason: 'notOwned', text: 'Buy it in the Starlight shop first.' };
    const need = D.M21.wearRank[c.cat], r = M.of(inst).r;
    if (r < need) return { ok: false, reason: 'rank', need, text: 'Needs Mastery rank ' + need + ' on this Amina (it is rank ' + r + ').' };
    return { ok: true };
  };
  // id null removes; wearing again or removing never costs anything
  M.wear = function (st, uid, slot, id) {
    const inst = R.inst(st, uid); if (!inst || (slot !== 'aura' && slot !== 'hue')) return { ok: false, reason: 'invalid' };
    if (id) { const c = D.COSMETICS[id]; if (!c || c.cat !== slot) return { ok: false, reason: 'invalid' }; const w = M.canWear(st, uid, id); if (!w.ok) return w; }
    inst.cos = Object.assign({}, inst.cos || {}); if (id) inst.cos[slot] = id; else delete inst.cos[slot];
    if (!Object.keys(inst.cos).length) delete inst.cos;
    R.emit('cosmeticWorn', { uid, slot, id: id || null });
    return { ok: true };
  };
  M.worn = function (st, inst) { // what an Amina shows; anything not owned (or below its rank) is simply not shown
    const out = {}; if (!inst || !inst.cos) return out;
    ['aura', 'hue'].forEach((k) => { const id = inst.cos[k]; if (id && D.COSMETICS[id] && M.owns(st, id) && M.of(inst).r >= D.M21.wearRank[k]) out[k] = id; });
    return out;
  };
  M.setTitle = function (st, id) {
    if (id && (!D.COSMETICS[id] || D.COSMETICS[id].cat !== 'title' || !M.owns(st, id))) return { ok: false, reason: 'notOwned' };
    const m = M.rec(st); m.title = id || null; return { ok: true };
  };
  M.title = (st) => { const t = st && st.m21 && st.m21.title; return t && D.COSMETICS[t] && M.owns(st, t) ? D.COSMETICS[t] : null; };

  /* ================================================================ profile summary */
  M.summary = function (st) {
    const ms = (st.aminas || []).map((a) => M.of(a));
    const owned = Object.keys(D.COSMETICS).filter((k) => M.owns(st, k)).length;
    return { eligible: M.eligible(st), sl: (st.m21 && st.m21.sl) | 0, earned: (st.m21 && st.m21.earned) | 0, best: ms.reduce((n, x) => Math.max(n, x.r), 0),
      withRank: ms.filter((x) => x.r >= 1).length, mastered: ms.filter((x) => x.r >= 5).length, ascendant: ms.filter((x) => x.r >= D.M21.ranks).length,
      stars: ms.reduce((n, x) => n + x.s, 0), owned, total: Object.keys(D.COSMETICS).length, title: M.title(st) };
  };

  /* ================================================================ requirements (decorations) */
  const reqMet0 = R.reqMet;
  R.reqMet = function (st, req) { if (req && req.cos && !M.owns(st, req.cos)) return false; return reqMet0.call(this, st, req && req.cos ? Object.assign({}, req, { cos: undefined }) : req); };
  const reqText0 = W.reqText;
  W.reqText = function (req) { if (req && req.cos && D.COSMETICS[req.cos]) return 'Unlock this design in the Starlight shop (' + D.COSMETICS[req.cos].price + ' Starlight).'; return reqText0.apply(this, arguments); };
  const unmet0 = W.unmetReq;
  W.unmetReq = function (st, req) { if (req && req.cos && !M.owns(st, req.cos)) return { cos: req.cos }; return unmet0.apply(this, arguments); };

  /* ================================================================ protections */
  // a released Amina's Mastery could not be brought back, so an Amina with a Mastery rank is protected (like a favourite)
  const Rel = R.Release || (R.Essence && R.Essence.Release);
  if (Rel && Rel.check) { const chk0 = Rel.check; Rel.check = function (st, uid) { const c = chk0.apply(this, arguments); const inst = R.inst(st, uid); if (c && inst && M.of(inst).r >= 1) { c.reasons = (c.reasons || []).concat('mastery'); c.reason = c.reason || 'mastery'; c.ok = false; } return c; }; }

  /* ================================================================ achievements (added; none replaced) */
  if (D.ACHIEVEMENTS && R.Ach) D.ACHIEVEMENTS.push(
    { id: 'm21_first', name: 'First Resonance', desc: 'Reach Mastery rank 1 with any Amina.', goal: 1, cur: (st) => M.bestRank(st), icon: 'spark', m21: true },
    { id: 'm21_attuned', name: 'Attuned', desc: 'Reach Mastery rank 10 with any Amina.', goal: 10, cur: (st) => M.bestRank(st), icon: 'spark', m21: true },
    { id: 'm21_ascendant', name: 'Ascendant', desc: 'Reach Mastery rank 20 with any Amina.', goal: 20, cur: (st) => M.bestRank(st), icon: 'crown', m21: true },
    { id: 'm21_chorus', name: 'A Whole Chorus', desc: 'Five Aminas at Mastery rank 5.', goal: 5, cur: (st) => (st.aminas || []).filter((a) => M.of(a).r >= 5).length, icon: 'paw', m21: true },
    { id: 'm21_collector', name: 'Collector of Light', desc: 'Own 10 Starlight cosmetics.', goal: 10, cur: (st) => Object.keys(D.COSMETICS).filter((k) => M.owns(st, k)).length, icon: 'gem', m21: true });

  /* ================================================================ save repair */
  // Runs on every load and import. It never grants anything: it removes what a save cannot have (forged ranks before
  // eligibility, cosmetics that do not exist, a balance that disagrees with what was earned and spent), and stores
  // decorations beyond the per-island limit instead of deleting them.
  M.repair = function (st) {
    if (!st || !Array.isArray(st.aminas)) return;
    const elig = M.eligible(st);
    st.aminas.forEach((a) => {
      if (a.m21) { const x = M.of(a); if (!elig || a.lv < D.MAX_LEVEL) delete a.m21; else { x.r = Math.min(D.M21.ranks, Math.max(0, x.r)); x.x = Math.max(0, Math.min(M.need(x.r) - 1, x.x)); x.s = x.r >= D.M21.ranks ? Math.max(0, x.s) : 0; x.t = Math.max(x.t, 0); a.m21 = x; } }
      if (a.cos) { Object.keys(a.cos).forEach((k) => { const c = D.COSMETICS[a.cos[k]]; if ((k !== 'aura' && k !== 'hue') || !c || c.cat !== k) delete a.cos[k]; }); if (!Object.keys(a.cos).length) delete a.cos; }
    });
    if (st.m21) {
      if (!elig) { delete st.m21; } else {
        const m = M.rec(st);
        Object.keys(m.own).forEach((k) => { if (!D.COSMETICS[k]) delete m.own[k]; });
        if (m.spent > m.earned) m.spent = m.earned; // cannot have spent more than ever earned
        m.sl = Math.max(0, Math.min(m.sl, m.earned - m.spent)); // the balance can never exceed what was earned and not spent
        if (m.title && !m.own[m.title]) m.title = null;
      }
    }
    // decorations: a design not owned cannot stand on an island (stored, so nothing is lost if the design returns);
    // more than the limit on one island are stored
    const per = {};
    Object.keys(st.buildings || {}).forEach((id) => { const b = st.buildings[id], d = b && D.BUILDINGS[b.type]; if (!d || !d.starlight || b.state === 'stored') return;
      const k = b.island + '|' + b.type; per[k] = (per[k] || 0) + 1;
      if (!M.owns(st, d.req.cos) || per[k] > d.maxCount) { b.residents = []; b.island = null; b.x = b.y = null; b.state = 'stored'; b.stock = 0; } });
  };
  if (A.State && A.State.sanitize) { const san0 = A.State.sanitize; A.State.sanitize = function (st) { const r = san0.apply(this, arguments); try { M.repair(st); } catch (e) { /* a repair must never block loading */ } return r; }; }
})(typeof window !== 'undefined' ? window : globalThis);
