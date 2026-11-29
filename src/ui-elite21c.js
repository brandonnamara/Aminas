/* Aminas — Phase 21C interface: Elite trials (dungeon screen, picker, trial list), Ascended rematches (a second tab on
   the rematch screen, its battle look and result card), the Tactical Trial's opening warning, the award aura in the
   shop, and the endgame achievements. Rules: src/elite21c.js. Nothing here shows before the campaign is complete. */
(function (root) {
  'use strict';
  const A = root.A, D = A.Data, R = A.Rules, S = A.State, Art = A.Art, Au = A.Audio, UI = A.UI, E = R && R.E21, C21 = R && R.C21, M = R && R.M21;
  if (!UI || !E || !C21 || !M) return;
  const { esc } = UI.h, I = Art.icon, st = () => S.state, $ = (s, r) => (r || document).querySelector(s);
  const T = D.E21.trials, C = D.C21;
  const SLI = '<span class="m21-sl" aria-hidden="true">✦</span>', sl = (n) => SLI + ' ' + (n | 0).toLocaleString('en-GB');
  const open = (ovEx, html) => (ovEx && ovEx.parentNode ? ((ovEx.innerHTML = html), ovEx) : UI.modal(html));
  const badge = (k) => '<span class="c21-badge ' + k + '">' + (k === 'asc' ? 'ASCENDED' : 'ELITE') + '</span>';

  /* ================================================================ Elite trials on the dungeon screen */
  const eliteHtml = (s, id) => {
    const x = C21.status(s, id); if (!x.open) return '';
    const run = s.run && s.run.d === id && s.run.e21 && s.run.e21.elite ? s.run.e21 : null, busy = !!s.run;
    const rows = x.list.map((t) => { const live = run && run.t === t.k;
      const btn = live || busy ? '' : '<button class="btn small' + (t.done ? '' : ' gold') + '" data-act="c21Start" data-id="' + id + '" data-t="' + t.k + '">' + (t.done ? 'Try again' : 'Begin') + '</button>';
      return '<li class="' + (t.done ? 'ok' : '') + (live ? ' live' : '') + '"><div class="e21-tl">' + (t.done ? I('check') : I(T[t.k].icon)) + '<b>' + esc(t.name) + '</b>' + btn + '</div><span class="muted">' + esc(t.desc) + '</span>' +
        (live ? '<div class="e21-state ' + (run.ok ? 'good' : 'bad') + '">' + (run.ok ? I('check') + ' In progress: ' + run.won.length + ' won, still eligible.' : I('warn') + ' ' + esc(E.whyText(run))) + ' <button class="btn small ghost" data-act="c21Restart">Restart the attempt</button></div>' : '') + '</li>'; }).join('');
    return '<div class="ch17 e21-box c21-box"><div class="ch17-t">' + badge('elite') + ' <b>Elite trials</b> <span class="muted">· every battle at a fixed level 60 · equipment allowed · each pays ' + sl(x.sl) + ' once</span></div><ul>' + rows + '</ul></div>';
  };
  const dun0 = UI.dungeons;
  UI.dungeons = function () { const ov = dun0.apply(this, arguments);
    try { const s = st(), id = UI.dSel, box = ov && $('#dg-main .dd-b', ov); if (box && id && C21.isElite(id) && E.open(s) && R.dungeonCleared(s, id) && !$('.c21-box', box)) { const h = eliteHtml(s, id), after = $('.e21-box', box); if (after) after.insertAdjacentHTML('afterend', h); else box.insertAdjacentHTML('beforeend', h); } } catch (e) { /* the screen still works */ }
    return ov; };
  UI.act('c21Start', (el) => {
    const s = st(), id = el.dataset.id, t = el.dataset.t, d = D.DUNGEONS[id];
    UI.pickTeam({ size: t === 'duo' ? 2 : 3, title: 'Elite ' + T[t].name + ' · ' + d.name, dungeon: id, from: T[t].from, go: 'Begin the Elite trial',
      extra: (sel) => { let more = '';
        if (t === 'tactic') { const a = E.answers(s, sel, id), names = { guard: 'Guard', soak: 'Soak', stun: 'Stun', switch: 'Switch to a resister' };
          more = '<p><b>' + esc(E.tacText(id)) + '</b></p><div class="e21-ans">' + ['guard', 'soak', 'stun', 'switch'].map((k) => '<span class="' + (a[k] ? 'good' : 'muted') + '">' + (a[k] ? I('check') : '·') + ' ' + names[k] + '</span>').join('') + '</div>' + (a.warn ? '<p class="bad">' + I('warn') + ' ' + esc(a.warn) + '</p>' : ''); }
        if (t === 'duo') more = '<p class="' + (sel.length <= 2 ? 'good' : 'bad') + '">' + (sel.length ? sel.length + ' of 2 chosen.' : 'Choose one or two Aminas.') + '</p>';
        if (t === 'endure') more = '<p class="bad">' + I('warn') + ' No health is restored after each win; only the springs between sections restore half. Healing moves and synergies work as usual.</p>';
        return '<div class="pp-syn e21-req c21-req">' + badge('elite') + ' <div><b>Elite ' + esc(T[t].name) + '</b> <span class="muted">· pays ' + sl(C.elite.sl) + (C21.eliteDone(s, id, t) ? ' (already earned)' : ' once') + '</span>' +
          '<ul class="e21-rules"><li>Every foe here fights at level 60, with the Celestial Crown’s strength. Their moves and mechanics are their own.</li><li>Your levels never change the foes. Equipment counts; a party weak to the dungeon’s element will struggle.</li>' + T[t].rules.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ul>' + more + '</div></div>'; },
      onGo: (sel) => { const r = C21.startElite(st(), id, t, sel); if (!r.ok) { UI.toast(r.text || 'This trial cannot begin.', 't'); return false; } S.save(); Au.play('tap'); UI.closeAll(); UI.nextEncounter(); return true; } });
  });
  UI.act('c21Restart', (el) => UI.confirm('Restart the attempt?', 'You leave the dungeon and begin the same Elite trial again with the same party.', 'Restart', () => {
    const s = st(), run = s.run, e = run && run.e21; if (!e) return; const id = run.d, t = e.t, uids = e.uids.slice(); R.abandonRun(s); const r = C21.startElite(s, id, t, uids); S.save();
    if (!r.ok) { UI.toast(r.text || 'It could not restart.', 't'); return; } UI.closeAll(); UI.nextEncounter(); }));
  // the battle line says "Elite"
  const live0 = E.live; E.live = function (s) { const l = live0.apply(this, arguments); if (l && s.run && s.run.e21 && s.run.e21.elite) l.name = 'Elite ' + l.name; return l; };

  /* ================================================================ the trial list: Elite marks on the four Island Boss rows */
  const tr0 = UI.e21Trials;
  UI.e21Trials = function (ovEx, iid) { const ov = tr0.apply(this, arguments);
    try { const s = st(); ov.querySelectorAll('.e21-row[data-id]').forEach((r) => { const id = r.dataset.id; if (!C21.isElite(id) || r.querySelector('.c21-cells')) return;
        const cells = '<span class="e21-cells c21-cells" title="Elite">' + D.E21.order.map((k) => '<span class="e21-c c21-c ' + (C21.eliteDone(s, id, k) ? 'on' : '') + '">' + I(T[k].icon) + '<em>E</em></span>').join('') + '</span>';
        const cs = r.querySelector('.e21-cells'); if (cs) cs.insertAdjacentHTML('afterend', cells); r.classList.add('c21-row'); });
      const lg = ov.querySelector('.e21-sheet p.muted.small-t'); if (lg && !ov.querySelector('.c21-legend')) lg.insertAdjacentHTML('afterend', '<p class="muted small-t c21-legend">' + badge('elite') + ' The four Island Boss dungeons also have Elite trials (marked E): every battle at a fixed level 60, ' + sl(C.elite.sl) + ' once each. ' + C21.eliteCount(s) + ' of 12 done.</p>'); } catch (e) { /* fine */ }
    return ov; };

  /* ================================================================ rematches: Standard | Ascended */
  const rm0 = UI.e21Rematch;
  UI.e21Rematch = function (ovEx, mode) {
    mode = mode || UI.c21Mode || 'std'; UI.c21Mode = mode;
    const tabs = '<div class="dtabs c21-tabs" role="tablist"><button class="dtab ' + (mode === 'std' ? 'on' : '') + '" role="tab" aria-selected="' + (mode === 'std') + '" data-act="c21Mode" data-mode="std">Standard</button><button class="dtab ' + (mode === 'asc' ? 'on' : '') + '" role="tab" aria-selected="' + (mode === 'asc') + '" data-act="c21Mode" data-mode="asc">Ascended <small>' + D.C21.elite.dungeons.filter((k) => C21.ascRec(st(), k).w > 0).length + '/4</small></button></div>';
    if (mode === 'std') { const ov = rm0.call(this, ovEx); const body = ov && $('.sh-body', ov); if (body && !$('.c21-tabs', body)) body.insertAdjacentHTML('afterbegin', tabs); return ov; }
    const s = st(), L = C21.ascList(s), auraOwned = M.owns(s, 'aura_ascendant'), won = L.filter((x) => x.record.w > 0).length;
    const cards = L.map((x) => { const r = x.record, isl = D.ISLANDS[x.island];
      const rec = r.w || r.l ? '<span class="e21-rec">' + r.w + ' won · ' + r.l + ' lost' + (r.best ? ' · best ' + r.best.turns + ' turns, ' + r.best.hp + '% health left' : '') + '</span>' : '<span class="e21-rec muted">Not yet attempted</span>';
      const reward = r.first ? '<small class="good">' + I('check') + ' ' + esc(x.title) + '</small>' : '<small class="e21-first">First win: ' + sl(x.sl) + ' and the title “' + esc(x.title) + '”</small>';
      return '<div class="e21-boss c21-asc' + (x.open ? '' : ' locked') + '" style="--ec:' + ((D.ELEMENTS[D.SPECIES[x.sp].el] || {}).color || '#ffd86b') + '"><div class="e21-bart">' + Art.portrait(x.sp) + '</div><div class="e21-bb"><small>' + esc(isl.name) + ' · ' + badge('asc') + '</small><b>' + esc(x.name) + '</b>' +
        '<span class="muted small-t">Level 60 · relentless: a charged move every second turn' + (x.moves.length ? ' · ' + x.moves.map(esc).join(', then ') : '') + (x.mech === 'barrier' ? ' · barriers' : x.mech === 'prism' ? ' · fast-shifting element' : x.mech === 'staged' ? ' · two stages, one battle' : '') + (x.field === 'steam' ? ' · steam' : '') + '</span>' +
        '<p class="e21-tip">' + I('info') + ' ' + esc(x.tip) + '</p>' + rec + '</div><div class="e21-ba">' + (x.open ? '<button class="btn gold" data-act="c21Asc" data-key="' + x.key + '">' + I('swords') + ' Challenge</button>' + reward : '<small class="muted">' + I('lock') + ' Defeat it in the campaign first</small>') + '</div></div>'; }).join('');
    const head = '<p class="muted small-t">Optional level-60 versions of the Island Bosses, stronger through tactics rather than health. Every charged move is announced a turn ahead and can be guarded. The standard rematches and the campaign encounters are unchanged.</p>' +
      '<div class="c21-prize">' + I('spark') + ' <span>Defeat all four: the <b>Ascendant Light</b> aura (' + (auraOwned ? 'earned' : won + ' of 4') + '). Each first win: a title and ' + sl(40) + '.</span></div>';
    const ov = open(ovEx, UI.sheet(I('boss') + ' Island Boss rematches', tabs + head + '<div class="e21-bosses">' + cards + '</div>', '<button class="btn ghost" data-act="e21Hub">' + I('back') + ' Back</button><button class="btn gold" data-act="close">Close</button>', 'wide e21-sheet'));
    ov._e21 = 'rematch'; return ov;
  };
  UI.act('c21Mode', (el) => UI.e21Rematch(el.closest('.overlay'), el.dataset.mode));
  UI.act('c21Asc', (el) => {
    const key = el.dataset.key, x = C21.ascList(st()).find((y) => y.key === key); if (!x || !x.open) return;
    UI.pickTeam({ size: 3, title: 'Ascended · ' + x.name, go: 'Begin', note: 'Level 60, relentless. ' + x.tip,
      onGo: (sel) => { const c = C21.ascCreate(st(), key, sel); if (!c.ok) { UI.toast(c.text || 'It cannot begin.', 't'); return false; } S.save(); UI.closeAll(); startAsc(key, c.b, sel); return true; } });
  });
  function startAsc(key, b, sel) {
    const x = C21.ascList(st()).find((y) => y.key === key), spec = C21.ascSpec(key);
    UI.startBattle({ kind: 'ascended', b, d: x.d, env: x.env, enc: { spec, battle: 9, dungeon: x.d }, label: 'Ascended · ' + x.name, intro: 'Ascended: ' + x.name + '.',
      retreat: { title: 'Leave the battle?', text: 'An unfinished Ascended battle is not recorded and pays nothing.', yes: 'Leave', fn: () => {}, after: () => { UI.showIsland(); setTimeout(() => UI.e21Rematch(null, 'asc'), 200); } },
      finish: (U) => { const out = C21.asc.resolve(st(), U.b); R.after(st()); S.save(); Au.play(out.win ? 'win' : 'lose'); ascResult(out, sel); } });
    const bt = $('#battle'); if (bt) { bt.classList.add('c21-ascended'); bt.insertAdjacentHTML('beforeend', '<div class="c21-motes" aria-hidden="true">' + '<i></i>'.repeat(8) + '</div>'); }
  }
  function ascResult(out, sel) {
    const RW = UI.Rewards, x = C.asc[out.rematch];
    const rows = out.xp.map((y, i) => '<div class="xprow' + (y.alive ? ' cheer' : ' down') + '" style="--i:' + i + '"><div class="art">' + Art.portrait(y.sp) + '</div><div class="grow"><b>' + esc(D.SPECIES[y.sp].name) + '</b> <span class="muted">' + (y.capped && !y.gained ? 'Level 60' : '+' + y.gained + ' xp') + (y.alive ? '' : ' (fainted: half)') + '</span>' + (y.mastery && UI.m21Row ? UI.m21Row(y.mastery) : '') + '</div></div>').join('');
    const first = out.first ? '<div class="v-unlock e21-won c21-won">' + I('crown') + '<div><small>First Ascended win</small><b>' + esc(D.E21.titles[x.title].name) + '</b><span>A new title, and ' + sl(out.sl) + ' Starlight, once.' + (out.aura ? ' All four: the <b>Ascendant Light</b> aura is yours.' : '') + '</span></div></div>' : '';
    const rec = out.win && out.now ? '<div class="v-note">' + I('star') + ' <span>' + out.now.turns + (out.now.turns === 1 ? ' turn, ' : ' turns, ') + out.now.hp + '% health left' + (out.record === 'best' ? ' · <b>a new personal best</b>' : '') + (out.tac && (out.tac.ok || out.tac.un) ? ' · charged moves answered ' + out.tac.ok + (out.tac.un ? ', ' + out.tac.un + ' unanswered' : '') : '') + '</span></div>' : '';
    const body = out.win ? '<div class="vcard vic v-isle c21-vic"><div class="v-banner"><span class="v-crest">' + I('boss') + '</span><small class="v-kick">' + badge('asc') + '</small><h1>' + esc(out.name) + ' defeated!</h1></div><div class="v-spoils">' + RW.group({ title: 'Spoils', list: [{ k: 'gold', n: out.gold }, { k: 'food', n: out.food }] }) + '</div>' + (out.starlight && UI.m21Starlight ? UI.m21Starlight(out) : '') + first + rec + '<div class="v-party">' + rows + '</div></div>'
      : '<div class="vcard defeat"><div class="v-banner"><span class="v-crest">' + I('el_dark') + '</span><small class="v-kick">' + badge('asc') + ' ' + esc(out.name) + '</small><h1>Not this time</h1></div><div class="v-kept"><div>' + I('check') + ' Nothing is lost.</div><div>' + I('info') + ' ' + (out.tac && out.tac.un ? out.tac.un + ' charged move' + (out.tac.un > 1 ? 's' : '') + ' landed unanswered. ' : '') + esc(x.tip) + '</div></div></div>';
    const ov = UI.modal(UI.sheet('Ascended result', body, '<button class="btn ghost" id="c21-back">Back to Ascended</button><button class="btn gold" id="c21-again">' + (out.win ? 'Again' : 'Try again') + '</button>', 'narrow res-sheet ' + (out.win ? 'r-isle c21-res' : 'r-defeat')), { dismiss: false });
    const xx = $('.x', ov); if (xx) xx.remove(); if (out.win && !UI.calm()) UI.sparkles($('.v-banner h1', ov), 36, ['#fff3c0', '#c9b8ff', '#ffd86b', '#ffffff']); if (out.win && RW.celebrate) RW.celebrate(ov);
    $('#c21-back', ov).onclick = () => { UI.close(ov); UI.leaveBattle(() => { UI.showIsland(); setTimeout(() => UI.e21Rematch(null, 'asc'), 200); }); };
    $('#c21-again', ov).onclick = () => { UI.close(ov); UI.leaveBattle(() => { const c = C21.ascCreate(st(), out.rematch, sel); if (c.ok) { S.save(); startAsc(out.rematch, c.b, sel); } else UI.showIsland(); }); };
    return ov;
  }

  /* ================================================================ the Tactical Trial opens ready: show its warning at once */
  const sb0 = UI.startBattle;
  UI.startBattle = function (ctx) { const r = sb0.apply(this, arguments);
    try { const U = UI.B, o = U && U.b && U.b.c21open; if (o && (o.charge || o.barrier) && UI.setTele) { let n = 0; const tick = () => { if (UI.B !== U || n++ > 80) return; if (U.busy) { setTimeout(tick, 150); return; }
        if (o.charge && U.b.enemy.charging) UI.setTele({ t: 'charge', move: U.b.enemy.move }); else if (o.barrier) UI.setTele({ t: 'barrierTell', name: U.b.enemy.name }); }; setTimeout(tick, 300); } } catch (e) { /* the battle still works */ }
    return r; };

  /* ================================================================ the hub, the shop, achievements */
  const hub0 = UI.endgame;
  UI.endgame = function () { const ov = hub0.apply(this, arguments);
    try { const s = st(); const t = ov && $('[data-go="trials"] small', ov); if (t) t.textContent = 'Duo, Endurance and Tactical, for all 40 dungeons · Elite on the four Island Boss dungeons'; const tg = ov && $('[data-go="trials"] .mc-tag', ov); if (tg) tg.textContent = E.count(s) + '/120 · E ' + C21.eliteCount(s) + '/12';
      const r = ov && $('[data-go="rematch"] small', ov); if (r) r.textContent = 'The four Island Bosses, as they fought, and Ascended at level 60'; const rt = ov && $('[data-go="rematch"] .mc-tag', ov); if (rt) rt.textContent = D.E21.rematch.filter((x) => E.rmRec(s, x.key).w > 0).length + '/4 · A ' + C.elite.dungeons.filter((k) => C21.ascRec(s, k).w > 0).length + '/4'; } catch (e) { /* fine */ }
    return ov; };
  const mas0 = UI.mastery;
  UI.mastery = function () { const ov = mas0.apply(this, arguments);
    try { const s = st(); ov.querySelectorAll('.m21-item[data-id]').forEach((b) => { const c = D.COSMETICS[b.dataset.id]; if (c && c.award && !M.owns(s, c.id)) { const p = b.querySelector('.m21-price'); if (p) p.outerHTML = '<span class="m21-req">' + I('boss') + 'Ascended ×4</span>'; } }); } catch (e) { /* fine */ }
    return ov; };
  /* ================================================================ test scenarios (developer builds only) */
  if (D.DEV_TOOLS && UI.devScenarios && UI.devScenarios.t21bTrials) { const SC = UI.devScenarios;
    SC.t21cElite = { label: '21C: Elite and Ascended (some done)', make: () => { const s = SC.t21bTrials.make(); s.e21.elite = { heartwood: { duo: Date.now() } }; s.e21.rmA = { heartwood: { w: 1, l: 1, tries: 2, first: Date.now(), best: { turns: 9, hp: 54, n: 3, faints: 0 } } }; s.e21.titles = {}; return s; } };
    SC.t21cAura = { label: '21C: Ascendant Light earned (all four Ascended)', make: () => { const s = SC.t21cElite.make(); D.C21.elite.dungeons.forEach((k) => { s.e21.rmA[k] = { w: 1, l: 0, tries: 1, first: Date.now(), best: { turns: 12, hp: 40, n: 3, faints: 0 } }; }); s.m21.own.aura_ascendant = Date.now(); s.aminas[2].cos = { aura: 'aura_ascendant' }; s.active = s.aminas[2].uid; return s; } };
  }
})(typeof window !== 'undefined' ? window : globalThis);
