/* Aminas — Phase 21A: the Resonance Mastery interface (rules in src/mastery21a.js).
   - a one-time announcement when Mastery opens (after the completion card, or on the next visit of an older save);
   - the Mastery screen: the level-60 Aminas and their ranks, the Starlight shop, the prestige ladder;
   - a style sheet per Amina (aura and colour appearance, free to change), with a live 3D preview;
   - Mastery on the result cards, the Amina page, the collection (a small rank mark), and the profile (title, emblem,
     Mastery statistics and its achievements);
   - Phase 21A equipment guidance: after a win that brings new gear that fits the party, the card says so.
   Levels and Mastery are kept apart everywhere: "Lv 60" is the level; Mastery is a star-and-rank mark of its own. */
(function (root) {
  'use strict';
  const A = root.A, D = A.Data, R = A.Rules, S = A.State, UI = A.UI, Au = A.Audio, M = R.M21;
  if (!UI || !M) return;
  const esc = UI.h.esc, I = A.Art.icon, st = () => S.state, $ = (q, el) => (el || document).querySelector(q);
  const fmt = (n) => (n | 0).toLocaleString('en-GB');
  const SLI = '<span class="sl-i" aria-hidden="true">✦</span>';
  const sl = (n) => '<span class="sl-n">' + SLI + fmt(n) + '</span>';
  const cosOf = (id) => D.COSMETICS[id];
  const portrait = (sp) => (A.Art.portrait ? A.Art.portrait(sp) : '');
  const nameOf = (a) => esc(D.SPECIES[a.sp].name);

  /* ---------------------------------------------------------------- looks for the 3D stage */
  UI.m21Look = function (uid) {
    const s = st(); if (!s || uid == null) return null; const inst = R.inst(s, uid); if (!inst) return null;
    const w = M.worn(s, inst); if (!w.aura && !w.hue) return null;
    return { aura: w.aura ? cosOf(w.aura).look : null, hue: w.hue ? cosOf(w.hue).look : null };
  };
  const lookOf = (aura, hue) => ({ aura: aura ? cosOf(aura).look : null, hue: hue ? cosOf(hue).look : null });

  /* ---------------------------------------------------------------- marks */
  // the rank mark: a star with the rank, framed by the Amina's prestige frame (none, bronze, silver, gold, prism)
  UI.m21Mark = function (inst, big) {
    const x = M.of(inst); if (!x.r && !x.x) return '';
    const f = M.frame(x.r);
    return '<span class="m21-mark' + (f ? ' f-' + f.key : '') + (big ? ' big' : '') + '" title="Mastery rank ' + x.r + (x.s ? ', ' + x.s + ' Resonance Star' + (x.s > 1 ? 's' : '') : '') + '"><i aria-hidden="true">✦</i>' + x.r + (x.s ? '<em>+' + x.s + '</em>' : '') + '</span>';
  };
  const bar = (x) => { const need = M.need(x.r); return '<div class="m21-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + need + '" aria-valuenow="' + x.x + '"><i style="width:' + Math.min(100, Math.round((x.x / need) * 100)) + '%"></i></div>'; };
  const nextTxt = (x) => (x.r < D.M21.ranks ? fmt(x.x) + ' / ' + fmt(M.need(x.r)) + ' to rank ' + (x.r + 1) : fmt(x.x) + ' / ' + fmt(M.need(x.r)) + ' to the next Resonance Star');

  /* ---------------------------------------------------------------- result cards */
  UI.m21Row = function (g) {
    if (!g) return '';
    const up = g.ranks.length ? ' · <b>Mastery rank ' + g.ranks[g.ranks.length - 1] + '!</b>' : g.stars ? ' · <b>Resonance Star!</b>' : '';
    return '<div class="lvlup m21-row">' + SLI + ' +' + fmt(g.xp) + ' Mastery' + up + '<span class="muted"> (' + (g.rank < D.M21.ranks ? 'rank ' + g.rank + ', ' : '') + fmt(g.x) + ' / ' + fmt(g.need) + ')</span></div>';
  };
  UI.m21Starlight = function (out) {
    const ups = (out.mastery || []).filter((g) => g.ranks.length || g.stars);
    return '<div class="v-unlock v-sl">' + '<span class="sl-big" aria-hidden="true">✦</span><div><small>Starlight</small><b>+' + fmt(out.starlight) + '</b><span>' +
      ups.map((g) => esc(D.SPECIES[g.sp].name) + (g.ranks.length ? ' reached Mastery rank ' + g.ranks[g.ranks.length - 1] : ' earned a Resonance Star')).join('; ') + '. Spend it in the Starlight shop.</span></div></div>';
  };
  UI.m21Survival = function (out) {
    return (out.starlight ? UI.m21Starlight(out) : '') + '<div class="v-party m21-sv">' + out.mastery.map((g) => '<div class="xprow cheer"><div class="art">' + portrait(g.sp) + '</div><div class="grow"><b>' + esc(D.SPECIES[g.sp].name) + '</b> <span class="muted">Lv 60</span>' + UI.m21Row(g) + '</div></div>').join('') + '</div>';
  };

  /* ---------------------------------------------------------------- the announcement */
  UI.m21Announce = function () {
    const s = st(); if (!M.pendingAnnounce(s)) return null;
    M.announced(s); S.save();
    const L = D.M21, body = '<div class="m21-intro"><div class="m21-crest" aria-hidden="true">✦</div><h2>Resonance Mastery</h2>' +
      '<p class="m21-lede">Your Aminas can still grow at level 60. Battle experience that used to stop at the cap now fills each Amina’s own <b>Mastery</b>.</p>' +
      '<ul class="m21-points">' +
      '<li><b>Mastery ranks, one Amina at a time.</b> Ranks 1 to ' + L.ranks + ', then Resonance Stars without end. Levels stay at 60.</li>' +
      '<li><b>Starlight for the whole sanctuary.</b> Every rank adds some. It buys auras, colour appearances, island decorations and titles in the Starlight shop.</li>' +
      '<li><b>Looks only.</b> Mastery and Starlight never change health, attack, defence or speed, and Starlight never turns into gold, gems, food or essence.</li>' +
      '<li><b>How to earn it.</b> Win battles with level-60 Aminas: dungeons, guardians, Island Bosses and Survival. Foes far below level 60 teach little, so the Celestial Crown and Survival teach most.</li>' +
      '</ul><p class="muted small-t">Experience from before today is not counted. Everything starts at rank 0.</p></div>';
    return UI.modal(UI.sheet(SLI + ' Mastery is open', body, '<button class="btn ghost" data-act="close">Later</button><button class="btn gold" data-act="m21Open">Open Mastery</button>', 'narrow m21-sheet'));
  };
  // shown when nothing else is on screen: after the completion card for a new completion, or on the next visit
  let tries = 0;
  const announceLater = () => setTimeout(() => {
    const s = st(); if (!s || !M.pendingAnnounce(s) || tries > 80) return; tries++;
    if (UI.screen !== 'island' || UI.sceneBox || UI.modalOpen() || document.querySelector('.dlg') || (s.c20 && s.c20.celebrate) || (s.story && s.story.pendingScene)) { announceLater(); return; }
    UI.m21Announce();
  }, 1100);
  const show0 = UI.showIsland;
  if (show0) UI.showIsland = function () { const r = show0.apply(this, arguments); tries = 0; announceLater(); return r; };

  /* ---------------------------------------------------------------- the Mastery screen */
  UI.m21 = { tab: 'aminas', cat: 'aura' };
  const header = (s) => { const x = M.summary(s);
    return '<div class="m21-top"><div class="m21-bal">' + SLI + '<div><b>' + fmt(x.sl) + '</b><small>Starlight</small></div></div>' +
      '<div class="m21-facts"><span><b>' + x.best + '</b><small>best rank</small></span><span><b>' + x.withRank + '</b><small>Aminas with Mastery</small></span><span><b>' + x.owned + ' / ' + x.total + '</b><small>cosmetics</small></span></div></div>'; };
  const tabs = (t) => '<div class="dtabs m21-tabs" role="tablist">' + [['aminas', 'Aminas'], ['shop', 'Starlight shop'], ['ladder', 'Rewards']].map(([k, n]) => '<button class="dtab ' + (t === k ? 'on' : '') + '" role="tab" aria-selected="' + (t === k) + '" data-act="m21Tab" data-tab="' + k + '">' + n + '</button>').join('') + '</div>';
  const locked = () => '<div class="m21-locked">' + I('lock') + '<div><b>Mastery opens when the main story is complete.</b><p>Finish the Celestial Crown’s Threshold and The Two Keys. Until then, levels are how your Aminas grow.</p></div></div>';

  function aminasTab(s) {
    const top = s.aminas.filter((a) => a.lv >= D.MAX_LEVEL).sort((a, b) => M.of(b).r - M.of(a).r || M.of(b).x - M.of(a).x || a.uid - b.uid);
    const below = s.aminas.length - top.length;
    const rows = top.map((a) => { const x = M.of(a), w = M.worn(s, a);
      const chips = [w.aura && cosOf(w.aura).name, w.hue && cosOf(w.hue).name].filter(Boolean).map((n) => '<span class="m21-chip">' + esc(n) + '</span>').join('');
      return '<div class="m21-amina" data-key="m' + a.uid + '"><div class="art">' + portrait(a.sp) + '</div><div class="grow"><div class="m21-name"><b>' + nameOf(a) + '</b> <span class="lvpill">Lv ' + a.lv + '</span> ' + (UI.m21Mark(a) || '<span class="m21-mark none">✦0</span>') + '</div>' +
        bar(x) + '<small class="muted">' + nextTxt(x) + (x.t ? ' · ' + fmt(x.t) + ' Mastery XP in all' : '') + '</small>' + (chips ? '<div class="m21-chips">' + chips + '</div>' : '') + '</div>' +
        '<button class="btn small" data-act="m21Style" data-uid="' + a.uid + '">' + I('spark') + 'Style</button></div>'; }).join('');
    return (top.length ? rows : '<p class="muted">No Amina is at level 60 yet. Mastery starts for each one when it reaches level 60.</p>') +
      (below ? '<p class="muted small-t">' + below + ' other Amina' + (below > 1 ? 's start' : ' starts') + ' Mastery on reaching level 60.</p>' : '');
  }
  const swatch = (c) => {
    if (c.cat === 'aura') { const hue = c.look.hue; return '<span class="m21-sw aura a-' + hue + '" aria-hidden="true">' + '<i></i>'.repeat(6) + '</span>'; }
    if (c.cat === 'hue') return '<span class="m21-sw hue h-' + c.id.slice(4) + '" aria-hidden="true"><i></i><i></i></span>';
    if (c.cat === 'decor') return '<span class="m21-sw decor d-' + c.building + '" aria-hidden="true">' + (UI.thumb ? UI.thumb({ type: c.building, level: 1, state: 'built', rot: 0 }) : I('island')) + '</span>';
    return '<span class="m21-sw title" style="--ec:' + c.emblem.color + '" aria-hidden="true">' + I(c.emblem.icon) + '</span>';
  };
  const usage = (s, c) => {
    if (!M.owns(s, c.id)) return '';
    if (c.cat === 'title') return M.title(s) && M.title(s).id === c.id ? 'Equipped' : 'Owned';
    if (c.cat === 'decor') { const n = Object.values(s.buildings).filter((b) => b.type === c.building && b.state !== 'stored').length; return n ? 'Owned · placed ' + n : 'Owned'; }
    const n = s.aminas.filter((a) => { const w = M.worn(s, a); return w[c.cat] === c.id; }).length; return n ? 'Owned · worn by ' + n : 'Owned';
  };
  function shopTab(s) {
    const cat = UI.m21.cat, m = M.rec(s);
    const chips = '<div class="fchips m21-cats">' + D.COSMETIC_CATS.map(([k, n]) => { const all = Object.values(D.COSMETICS).filter((c) => c.cat === k), own = all.filter((c) => M.owns(s, c.id)).length;
      return '<button class="fchip ' + (cat === k ? 'on' : '') + '" data-act="m21Cat" data-cat="' + k + '">' + n + ' <small>' + own + '/' + all.length + '</small></button>'; }).join('') + '</div>';
    const note = { aura: 'Auras are worn by one Amina at a time, from Mastery rank ' + D.M21.wearRank.aura + '. Shown in battle and in previews.', hue: 'A colour appearance changes only an Amina’s pale details and its brightness; its element colours stay. Worn from Mastery rank ' + D.M21.wearRank.hue + '.', decor: 'A decoration design is yours for good: place up to ' + D.M21.decorPerIsland + ' of it on each island, free, from the Build menu. No production, no bonus.', title: 'Titles show in your profile, with their emblem.' }[cat];
    const items = Object.values(D.COSMETICS).filter((c) => c.cat === cat).map((c) => { const own = M.owns(s, c.id), u = usage(s, c), ok = M.reqOk(s, c);
      return '<button class="m21-item' + (own ? ' own' : '') + (!own && m.sl < c.price ? ' short' : '') + '" data-act="m21Item" data-id="' + c.id + '">' + swatch(c) + '<b>' + esc(c.name) + '</b>' +
        (own ? '<span class="m21-own">' + I('check') + esc(u) + '</span>' : !ok ? '<span class="m21-req">' + I('lock') + 'Rank ' + c.req.rank + '</span>' : '<span class="m21-price">' + sl(c.price) + '</span>') + '</button>'; }).join('');
    return chips + '<p class="muted small-t">' + esc(note) + '</p><div class="m21-grid">' + items + '</div>';
  }
  function ladderTab(s) {
    const top = s.aminas.filter((a) => a.lv >= D.MAX_LEVEL);
    const rungs = D.M21.frames.map(([r, key, name]) => { const who = top.filter((a) => M.of(a).r >= r);
      return '<div class="m21-rung' + (who.length ? ' got' : '') + '"><span class="m21-mark f-' + key + ' big"><i aria-hidden="true">✦</i>' + r + '</span><div class="grow"><b>' + esc(name) + '</b><small>Mastery rank ' + r + ' · ' + sl(D.M21.slRank(r)) + ' on reaching it</small>' +
        (who.length ? '<small class="good">' + who.slice(0, 4).map(nameOf).join(', ') + (who.length > 4 ? ' and ' + (who.length - 4) + ' more' : '') + '</small>' : '') + '</div></div>'; }).join('') +
      '<div class="m21-rung' + (top.some((a) => M.of(a).s) ? ' got' : '') + '"><span class="m21-mark f-prism big"><i aria-hidden="true">✦</i>★</span><div class="grow"><b>Resonance Stars</b><small>After rank ' + D.M21.ranks + ', every ' + fmt(D.M21.starCost) + ' Mastery XP · ' + sl(D.M21.slStar) + ' each, without end</small></div></div>';
    const ach = R.Ach.list(s).filter((a) => /^m21_/.test(a.id)).map((a) => '<div class="ach' + (a.done ? ' done' : '') + '"><span class="ach-i">' + I(a.icon) + '</span><div class="grow"><b>' + esc(a.name) + '</b><small>' + esc(a.desc) + '</small>' + (a.done ? '<small class="good">Earned</small>' : '<div class="bar"><i style="width:' + Math.round((a.cur / a.goal) * 100) + '%"></i></div><small>' + a.cur + ' / ' + a.goal + '</small>') + '</div></div>').join('');
    const earn = '<div class="m21-earn"><h4>Where Mastery comes from</h4><ul>' +
      '<li><b>Survival</b> and <b>the Celestial Crown</b>: the fastest, because their foes are close to level 60.</li>' +
      '<li><b>Guardians and Island Bosses</b> again (“Fight the guardian again”).</li>' +
      '<li>Earlier islands: slower, because foes five or more levels below teach a quarter as much.</li>' +
      '<li>No Mastery from Island Defence, PvP practice, Hide &amp; Seek, feeding or the showcase.</li></ul>' +
      '<p class="muted small-t">Rank 1 takes ' + fmt(D.M21.cost(1)) + ' Mastery XP; each rank costs 15% more than the one before, up to ' + fmt(D.M21.cost(D.M21.ranks)) + ' for rank ' + D.M21.ranks + '. Starlight per rank: ' + [1, 6, 11, 16].map((r) => D.M21.slRank(r)).join(', ') + ' (ranks 1–5, 6–10, 11–15, 16–20).</p></div>';
    return '<div class="m21-ladder">' + rungs + '</div>' + earn + (ach ? '<div class="section-t">Mastery achievements</div><div class="ach-list">' + ach + '</div>' : '');
  }
  UI.mastery = function (tab, ovEx) {
    const s = st(); tab = tab || UI.m21.tab || 'aminas'; UI.m21.tab = tab;
    const inner = !M.eligible(s) ? locked() : header(s) + tabs(tab) + '<div class="m21-panel">' + (tab === 'shop' ? shopTab(s) : tab === 'ladder' ? ladderTab(s) : aminasTab(s)) + '</div>';
    const html = UI.sheet(SLI + ' Resonance Mastery', inner, '<button class="btn gold" data-act="close">Close</button>', 'wide m21-sheet');
    if (ovEx && ovEx.parentNode) { const b = $('.sh-body', ovEx), sc = b ? b.scrollTop : 0; ovEx.innerHTML = html; const b2 = $('.sh-body', ovEx); if (b2) b2.scrollTop = sc; return ovEx; }
    const ov = UI.modal(html); ov._m21 = true; return ov;
  };
  const redraw = () => { const ov = [...document.querySelectorAll('#modal-root .overlay')].find((o) => o._m21); if (ov) UI.mastery(UI.m21.tab, ov); };
  UI.act('m21Open', (el) => { const ov = el && el.closest('.overlay'); if (ov && ov.querySelector('.m21-intro')) UI.close(ov); UI.mastery(el && el.dataset.tab); });
  UI.act('m21Tab', (el) => UI.mastery(el.dataset.tab, el.closest('.overlay')));
  UI.act('m21Cat', (el) => { UI.m21.cat = el.dataset.cat; UI.mastery('shop', el.closest('.overlay')); });

  /* ---------------------------------------------------------------- one cosmetic: preview, buy, use */
  // the Amina a preview shows: the highest-ranked level-60 Amina (the companion if none)
  const previewInst = (s) => s.aminas.filter((a) => a.lv >= D.MAX_LEVEL).sort((a, b) => M.of(b).r - M.of(a).r)[0] || R.active(s) || s.aminas[0];
  UI.m21Item = function (id, ovEx) {
    const s = st(), c = cosOf(id); if (!c) return null;
    const own = M.owns(s, id), chk = M.canBuy(s, id), m = M.rec(s), pv = previewInst(s);
    const live = (c.cat === 'aura' || c.cat === 'hue') && pv && A.C3D && A.C3D.enabled();
    const prev = c.cat === 'aura' || c.cat === 'hue' ? '<div class="m21-prev"><div class="big art viewer3d m21-v ' + (c.cat === 'aura' ? 'a-' + c.look.hue : 'h-' + id.slice(4)) + '">' + (pv ? portrait(pv.sp) : '') + '</div><small class="muted">Preview on ' + (pv ? nameOf(pv) : 'your Amina') + (live ? ' · drag to turn' : '') + '</small></div>'
      : '<div class="m21-prev flat">' + swatch(c) + '</div>';
    const wearNote = c.cat === 'aura' || c.cat === 'hue' ? '<p class="muted small-t">Worn by an Amina at Mastery rank ' + D.M21.wearRank[c.cat] + ' or higher. Changing or removing it is free.</p>' : c.cat === 'decor' ? '<p class="muted small-t">A design: place up to ' + D.M21.decorPerIsland + ' on each island from the Build menu, free, and move or store them like any decoration.</p>' : '';
    const state = own ? '<p class="good">' + I('check') + ' ' + esc(usage(s, c)) + '</p>' : chk.ok ? '<p>' + sl(c.price) + ' · you have ' + sl(m.sl) + '</p>' : '<p class="' + (chk.reason === 'short' ? 'bad' : 'muted') + '">' + esc(chk.text) + (chk.reason === 'short' ? ' Win battles with level-60 Aminas to earn more.' : '') + '</p>';
    let acts = '<button class="btn ghost" data-act="m21Back">Back</button>';
    if (!own) acts += '<button class="btn gold' + (chk.ok ? '' : ' off') + '" data-act="m21Buy" data-id="' + id + '"' + (chk.ok ? '' : ' aria-disabled="true"') + '>' + SLI + ' Buy for ' + fmt(c.price) + '</button>';
    else if (c.cat === 'title') acts += M.title(s) && M.title(s).id === id ? '<button class="btn" data-act="m21Title" data-id="">Remove title</button>' : '<button class="btn gold" data-act="m21Title" data-id="' + id + '">Use this title</button>';
    else if (c.cat === 'decor') acts += '<button class="btn gold" data-act="m21Place" data-b="' + c.building + '">' + I('hammer') + 'Place one</button>';
    else acts += '<button class="btn gold" data-act="m21Wear" data-id="' + id + '">Choose who wears it</button>';
    const html = UI.sheet(esc(c.name), '<div class="m21-one">' + prev + '<div><p>' + esc(c.desc) + '</p>' + state + wearNote + '</div></div>', acts, 'narrow m21-sheet m21-item-sheet');
    let ov; if (ovEx && ovEx.parentNode) { UI.disposeViews(ovEx); ovEx.innerHTML = html; ov = ovEx; } else { ov = UI.modal(html, { onClose: () => UI.disposeViews(ov) }); }
    ov._m21item = id;
    if (live) UI.mountViewer(ov, $('.m21-v', ov), pv.sp, { cos: lookOf(c.cat === 'aura' ? id : null, c.cat === 'hue' ? id : null) });
    return ov;
  };
  UI.act('m21Item', (el) => UI.m21Item(el.dataset.id));
  UI.act('m21Back', (el) => { const ov = el.closest('.overlay'); UI.disposeViews(ov); UI.close(ov); redraw(); });
  // the purchase confirmation: names the item, the price and the balance after; one confirm only
  UI.act('m21Buy', (el) => {
    const id = el.dataset.id, c = cosOf(id), chk = M.canBuy(st(), id), ovItem = el.closest('.overlay');
    if (!chk.ok) { UI.toast(chk.text, 't'); Au.play('error'); return; }
    const ov = UI.modal(UI.sheet('Buy ' + esc(c.name) + '?', '<p>' + swatch(c) + ' <b>' + esc(c.name) + '</b> for ' + sl(c.price) + '.</p><p class="muted">You have ' + sl(M.rec(st()).sl) + '; ' + sl(chk.after) + ' will be left. Starlight cosmetics are yours for good, and changing or removing them later is free.</p>',
      '<button class="btn ghost" data-act="close">Cancel</button><button class="btn gold" id="m21-yes">' + SLI + ' Buy</button>', 'narrow m21-sheet'));
    $('#m21-yes', ov).onclick = () => { if (ov._done) return; ov._done = true;
      const r = M.buy(st(), id, true, c.price); UI.close(ov);
      if (!r.ok) { UI.toast(r.text || 'That did not work.', 't'); return; }
      S.save(); Au.play('ok'); UI.toast(c.name + ' is yours. ' + fmt(r.sl) + ' Starlight left.', 'n'); R.after(st());
      if (ovItem && ovItem.parentNode) UI.m21Item(id, ovItem); redraw(); };
  });
  UI.act('m21Title', (el) => { const r = M.setTitle(st(), el.dataset.id || null); if (!r.ok) return; S.save(); Au.play('tap'); const ov = el.closest('.overlay'); if (ov._m21item) UI.m21Item(ov._m21item, ov); redraw(); if (ov._profile && UI.profile) UI.profile('mastery', ov); });
  UI.act('m21Place', (el) => { const b = el.dataset.b, info = A.World.canBuildInfo(st(), b); if (!info.ok) { UI.toast(info.text, 't'); return; } UI.closeAll(); if (!UI.bm) UI.bm = { ghost: null }; if (UI.startPlace) UI.startPlace(b); });
  UI.act('m21Wear', (el) => { const id = el.dataset.id, c = cosOf(id), s = st();
    const list = s.aminas.filter((a) => a.lv >= D.MAX_LEVEL).sort((a, b) => M.of(b).r - M.of(a).r);
    const rows = list.map((a) => { const w = M.canWear(s, a.uid, id), on = M.worn(s, a)[c.cat] === id;
      return '<div class="m21-amina"><div class="art">' + portrait(a.sp) + '</div><div class="grow"><b>' + nameOf(a) + '</b> ' + (UI.m21Mark(a) || '') + (w.ok ? '' : '<br><small class="muted">' + esc(w.text) + '</small>') + '</div>' +
        (on ? '<button class="btn small" data-act="m21Put" data-uid="' + a.uid + '" data-slot="' + c.cat + '" data-id="">Remove</button>' : '<button class="btn small gold' + (w.ok ? '' : ' off') + '" data-act="m21Put" data-uid="' + a.uid + '" data-slot="' + c.cat + '" data-id="' + id + '"' + (w.ok ? '' : ' aria-disabled="true"') + '>Wear</button>') + '</div>'; }).join('');
    UI.modal(UI.sheet('Who wears ' + esc(c.name) + '?', rows || '<p class="muted">No Amina is at level 60 yet.</p>', '<button class="btn gold" data-act="close">Done</button>', 'narrow m21-sheet m21-who')); });
  UI.act('m21Put', (el) => { if (el.classList.contains('off')) { Au.play('error'); return; } const r = M.wear(st(), +el.dataset.uid, el.dataset.slot, el.dataset.id || null); if (!r.ok) { UI.toast(r.text || 'Not possible.', 't'); return; } S.save(); Au.play('tap');
    const ov = el.closest('.overlay'); if (ov.classList.contains('m21-who') || ov.querySelector('.m21-who')) { UI.close(ov); const id = el.dataset.id || [...document.querySelectorAll('#modal-root .overlay')].map((o) => o._m21item).filter(Boolean).pop(); if (id) $('[data-act="m21Wear"][data-id="' + id + '"]') && $('[data-act="m21Wear"][data-id="' + id + '"]').click(); } redraw(); });

  /* ---------------------------------------------------------------- one Amina's style (free to change) */
  UI.m21Style = function (uid, ovEx) {
    const s = st(), a = R.inst(s, uid); if (!a) return null; const x = M.of(a), w = M.worn(s, a);
    const opt = (slot) => { const own = Object.values(D.COSMETICS).filter((c) => c.cat === slot && M.owns(s, c.id)), need = D.M21.wearRank[slot], ok = x.r >= need;
      const btn = (id, name) => '<button class="fchip ' + ((w[slot] || '') === id ? 'on' : '') + (ok || !id ? '' : ' off') + '" data-act="m21Set" data-uid="' + uid + '" data-slot="' + slot + '" data-id="' + id + '" aria-pressed="' + ((w[slot] || '') === id) + '">' + esc(name) + '</button>';
      return '<div class="m21-slot"><h4>' + (slot === 'aura' ? 'Aura' : 'Colour appearance') + (ok ? '' : ' <small class="muted">from Mastery rank ' + need + '</small>') + '</h4><div class="fchips">' + btn('', 'None') + own.map((c) => btn(c.id, c.name)).join('') + '</div>' +
        (own.length ? '' : '<small class="muted">None owned yet: see the Starlight shop.</small>') + '</div>'; };
    const live = A.C3D && A.C3D.enabled();
    const body = '<div class="m21-one"><div class="m21-prev"><div class="big art viewer3d m21-v">' + portrait(a.sp) + '</div><small class="muted">' + (live ? 'Live preview · drag to turn' : 'Shown in battle and previews') + '</small></div><div>' +
      '<div class="m21-name"><b>' + nameOf(a) + '</b> <span class="lvpill">Lv ' + a.lv + '</span> ' + (UI.m21Mark(a, true) || '<span class="m21-mark none">✦0</span>') + '</div>' + bar(x) + '<small class="muted">' + nextTxt(x) + '</small>' +
      (M.frame(x.r) ? '<p class="small-t">Prestige: <b>' + esc(M.frame(x.r).name) + '</b>' + (x.s ? ' · ' + x.s + ' Resonance Star' + (x.s > 1 ? 's' : '') : '') + '</p>' : '') + opt('aura') + opt('hue') + '</div></div>';
    const html = UI.sheet('Style · ' + nameOf(a), body, '<button class="btn gold" data-act="close">Done</button>', 'narrow m21-sheet m21-style');
    let ov; if (ovEx && ovEx.parentNode) { ov = ovEx; const keep = $('.viewer3d.live', ov); if (keep) keep.remove(); ov.innerHTML = html; if (keep) $('.m21-v', ov).replaceWith(keep); } else ov = UI.modal(html, { onClose: () => { UI.disposeViews(ov); redraw(); } });
    ov._uid = uid;
    const v = (ov._views || []).find((r) => !r.dead);
    if (v && v.v) v.v.setCos(UI.m21Look(uid)); else if (live) UI.mountViewer(ov, $('.m21-v', ov), a.sp, { cos: UI.m21Look(uid) });
    ov.querySelector('.m21-v').className = 'big art viewer3d m21-v' + ((ov._views || []).some((r) => !r.dead) ? ' live' : '') + (w.aura ? ' a-' + cosOf(w.aura).look.hue : '') + (w.hue ? ' h-' + w.hue.slice(4) : '');
    return ov;
  };
  UI.act('m21Style', (el) => UI.m21Style(+el.dataset.uid));
  UI.act('m21Set', (el) => { if (el.classList.contains('off')) { Au.play('error'); UI.toast('Reach the Mastery rank shown first.', 't'); return; } const ov = el.closest('.overlay'), r = M.wear(st(), +el.dataset.uid, el.dataset.slot, el.dataset.id || null); if (!r.ok) { UI.toast(r.text || 'Not possible.', 't'); return; } S.save(); Au.play('tap'); UI.m21Style(+el.dataset.uid, ov); });

  /* ---------------------------------------------------------------- the Amina page: a Mastery line under the level */
  if (UI.P13 && UI.P13.head) { const head0 = UI.P13.head; UI.P13.head = function (s, inst) { const h = head0.apply(this, arguments); if (!inst || inst.lv < D.MAX_LEVEL || !M.eligible(s)) return h; const x = M.of(inst);
    return h + '<div class="m21-head">' + (UI.m21Mark(inst) || '<span class="m21-mark none">✦0</span>') + '<div class="grow"><small><b>Mastery</b> · ' + nextTxt(x) + '</small>' + bar(x) + '</div><button class="btn small" data-act="m21Style" data-uid="' + inst.uid + '">' + I('spark') + 'Style</button></div>'; }; }
  // the page's 3D viewer shows what this Amina wears
  const mv0 = UI.mountViewer;
  UI.mountViewer = function (ov, host, spId, o) { if (!(o && o.cos) && ov && ov._uid != null && !ov._m21item) o = Object.assign({}, o, { cos: UI.m21Look(ov._uid) }); return mv0.call(this, ov, host, spId, o); };

  /* ---------------------------------------------------------------- the collection: a small rank mark, and a door to Mastery */
  const col0 = UI.collection;
  if (col0) UI.collection = function () { const ov = col0.apply(this, arguments); try { const s = st(); if (ov && M.eligible(s)) {
    ov.querySelectorAll('.card[data-sp]').forEach((c) => { const best = s.aminas.filter((a) => a.sp === c.dataset.sp).sort((a, b) => M.of(b).r - M.of(a).r)[0]; if (best && M.of(best).r && !c.querySelector('.m21-mark')) c.insertAdjacentHTML('beforeend', UI.m21Mark(best).replace('m21-mark', 'm21-mark corner')); });
    const foot = ov.querySelector('.sh-foot'); if (foot && !foot.querySelector('[data-act="m21Open"]')) foot.insertAdjacentHTML('afterbegin', '<button class="btn ghost" data-act="m21Open">' + SLI + ' Mastery</button>'); } } catch (e) { /* the collection still works */ } return ov; };

  /* ---------------------------------------------------------------- the profile */
  const pf0 = UI.profile;
  if (pf0) UI.profile = function (tab, ovEx) {
    const s = st(), want = tab === 'mastery';
    const ov = pf0.call(this, want ? 'stats' : tab, ovEx);
    try {
      ov._tab = tab || 'stats';
      const t = M.title(s), head = ov.querySelector('.phead h2');
      if (head && t && !ov.querySelector('.m21-title')) head.insertAdjacentHTML('afterend', '<div class="m21-title" style="--ec:' + t.emblem.color + '"><span class="m21-emb">' + I(t.emblem.icon) + '</span>' + esc(t.name) + '</div>');
      const tabsEl = ov.querySelector('.dtabs');
      // the Mastery tab appears once Mastery is open; before that the profile is exactly as it was
      if (!M.eligible(s)) return ov;
      if (tabsEl && !tabsEl.querySelector('[data-tab="mastery"]')) tabsEl.insertAdjacentHTML('beforeend', '<button class="dtab" role="tab" aria-selected="false" data-act="pfTab" data-tab="mastery">Mastery</button>');
      if (want && tabsEl) { tabsEl.querySelectorAll('.dtab').forEach((b) => { const on = b.dataset.tab === 'mastery'; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
        const x = M.summary(s), stat = (l, v, sub) => '<div class="pst"><small>' + l + '</small><b>' + v + '</b>' + (sub ? '<em>' + sub + '</em>' : '') + '</div>';
        const titles = Object.values(D.COSMETICS).filter((c) => c.cat === 'title' && M.owns(s, c.id));
        const panel = !x.eligible ? locked() : '<div class="pstats">' + stat('Best Mastery rank', x.best) + stat('Aminas with Mastery', x.withRank) + stat('Mastered (rank 5+)', x.mastered) + stat('Ascendant (rank 20)', x.ascendant) + stat('Resonance Stars', x.stars) +
          stat('Starlight', fmt(x.sl), fmt(x.earned) + ' earned in all') + stat('Cosmetics', x.owned + ' / ' + x.total) + stat('Mastery achievements', R.Ach.list(s).filter((a) => /^m21_/.test(a.id) && a.done).length + ' / 5') + '</div>' +
          '<div class="section-t">Title</div><div class="fchips">' + '<button class="fchip ' + (x.title ? '' : 'on') + '" data-act="m21Title" data-id="">None</button>' + titles.map((c) => '<button class="fchip ' + (x.title && x.title.id === c.id ? 'on' : '') + '" data-act="m21Title" data-id="' + c.id + '">' + I(c.emblem.icon) + esc(c.name) + '</button>').join('') + '</div>' +
          (titles.length ? '' : '<p class="muted small-t">Titles are in the Starlight shop.</p>') + '<p class="muted small-t">Player Rank, Amina levels and Mastery are separate: Mastery never changes the other two.</p><button class="btn gold" data-act="m21Open">' + SLI + ' Open Mastery and the Starlight shop</button>';
        const pp = ov.querySelector('.ppanel'); if (pp) pp.innerHTML = panel; }
    } catch (e) { /* the profile still works */ }
    return ov;
  };

  /* ---------------------------------------------------------------- equipment guidance on the result card (21A) */
  // After a win that brings equipment, the card says when it fits an empty slot of the party, or would improve what an
  // Amina wears. Nothing is equipped for the player.
  const vic0 = UI.victory;
  if (vic0) UI.victory = function (out) {
    const ov = vic0.apply(this, arguments);
    try {
      const s = st(), G = R.Gear; const items = (out.items || []).filter((id) => D.ITEMS[id]);
      if (ov && items.length) {
        const party = (out.xp || []).map((x) => R.inst(s, x.uid)).filter(Boolean), tips = [];
        items.forEach((id) => { const slot = D.ITEMS[id].slot; party.forEach((a) => { if (tips.length >= 2 || tips.some((t) => t.id === id)) return; const g = R.gearOf(a)[slot];
          if (g == null) tips.push({ id, a, why: 'its empty ' + slot + ' slot' }); else if (G && G.wouldGive) { const w = G.wouldGive(s, a, id); const gain = w && Object.keys(w.diff).reduce((n, k) => n + (w.diff[k] || 0), 0); if (gain > 0) tips.push({ id, a, why: 'a better ' + slot + ' than it wears' }); } }); });
        if (tips.length) { const html = '<div class="v-note m21-gear">' + I('anvil') + ' ' + tips.map((t) => '<b>' + esc(D.ITEMS[t.id].name) + '</b> fits ' + nameOf(t.a) + ': ' + t.why).join('; ') + '. Equip it at the Old Forge when you are ready.</div>';
          const party = ov.querySelector('.v-party'); if (party) party.insertAdjacentHTML('beforebegin', html); }
      }
    } catch (e) { /* the card still works */ }
    return ov;
  };
})(typeof window !== 'undefined' ? window : globalThis);
