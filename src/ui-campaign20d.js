/* Phase 20D: campaign polish (UI side).
   - The defeat screen names what went wrong (from R.lossWhy): the stage reached, the charged move that knocked an Amina
     out while it was not guarding, and what the save already has to close a level gap. The general tip remains for
     every other loss. */
(function (root) {
  const A = root.A, UI = A.UI;
  if (!UI || !UI.defeat) return;
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const def0 = UI.defeat;
  UI.defeat = function (out) {
    const ov = def0.apply(this, arguments);
    try {
      const w = out && out.why; if (!ov || !w || !w.tips || !w.tips.length) return ov;
      const tip = ov.querySelector('.v-tip span'); if (!tip) return ov;
      tip.innerHTML = w.tips.map((t) => '<span class="why20">' + esc(t) + '</span>').join(' ');
      ov.querySelector('.v-tip').classList.add('why');
    } catch (e) { /* the general tip stays */ }
    return ov;
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Phase 20D: the campaign-completion presentation. The 20C summary sheet becomes a journey card in the established
   amethyst-glass, gold and celestial style: the four islands in order with the guardian that closed each, the totals the
   save already holds, the Keeper's Emblem, and a short thank-you. It shows once after the ending (as before) and again
   from "Summary" on the island map or in the Journal; Continue always returns to normal play. No new lore. */
(function (root) {
  const A = root.A, D = A.Data, R = A.Rules, S = A.State, UI = A.UI, Au = A.Audio, C = R.C20;
  if (!UI || !UI.c20Complete || !C) return;
  const esc = UI.h.esc, I = A.Art.icon, st = () => S.state;
  UI.c20Complete = function (opts) {
    const s = st(); if (!C.complete(s)) return null;
    const isl = D.ISLAND_ORDER.filter((k) => D.CAMPAIGN[k] && D.CAMPAIGN[k].dungeons.length);
    const all = [].concat(...isl.map((k) => D.CAMPAIGN[k].dungeons)), cleared = all.filter((id) => R.dungeonCleared(s, id)).length;
    const battles = all.reduce((n, id) => n + D.DUNGEONS[id].battles.length, 0);
    const emblem = R.items(s).some((x) => x.id === 'keeperemblem'), kinds = R.ownedCount(s);
    const stops = isl.map((k, i) => { const b = D.DUNGEONS[D.CAMPAIGN[k].islandBoss].battles[9], done = R.islandBossDefeated(s, k);
      return '<li class="j20-stop' + (done ? ' done' : '') + '"><span class="j20-dot">' + (done ? I('check') : (i + 1)) + '</span><b>' + esc(D.ISLANDS[k].name) + '</b><small>' + esc(b.title) + '</small></li>'; }).join('');
    const emb = emblem && UI.itemIcon ? UI.itemIcon('keeperemblem') : I('crown');
    const body = '<div class="j20 c20-done' + (UI.calm && UI.calm() ? ' calm' : '') + '"><div class="j20-sky" aria-hidden="true">' + '<i></i>'.repeat(14) + '</div>' +
      '<div class="j20-crest">' + emb + '</div>' +
      '<h2 class="j20-title">The Keepers’ Door is whole</h2>' +
      '<p class="j20-lede">The main story of <i>Aminas: Light &amp; Shadow</i> is complete.</p>' +
      '<ol class="j20-path" aria-label="Your journey">' + stops + '</ol>' +
      '<div class="j20-stats">' +
        '<div><b>' + cleared + '<small>/' + all.length + '</small></b><span>campaign dungeons</span></div>' +
        '<div><b>' + battles + '</b><span>battles</span></div>' +
        '<div><b>' + kinds + '</b><span>kinds befriended</span></div>' +
        '<div><b>' + (emblem ? '1' : '0') + '</b><span>Keeper’s Emblem</span></div>' +
      '</div>' +
      (emblem ? '<p class="j20-quote">“Two keys. One purpose.”</p>' : '') +
      '<p class="j20-after">Nothing ends here. Every island, dungeon, quest and side mode is still yours.</p>' +
      '<p class="j20-thanks">Thank you for playing.</p></div>';
    if (!(opts && opts.replay)) Au && Au.play && Au.play('finalwin');
    return UI.modal(UI.sheet(I('crown') + ' Main story complete', body, '<button class="btn gold" data-act="close">Continue</button>', 'narrow c20-done-sheet j20-sheet'), { onClose: () => { if (!opts || !opts.replay) { const c = st().c20; if (c) delete c.celebrate; S.save && S.save(); } } });
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Phase 20D: development-preview test scenarios, for testing on a phone (Settings → Developer panel).
   Each one first keeps a copy of the current save on this device (the same text an export makes), then loads a ready-made
   save for the moment under test. "Restore my save" puts the kept copy back exactly. Nothing is sent anywhere. A first tap
   arms the button and a second tap within a few seconds does it (the preview cannot show browser confirm dialogs).
   The scenarios use the same rules as play: they record dungeon clears and island unlocks as a finished save has them. */
(function (root) {
  const A = root.A, D = A.Data, R = A.Rules, S = A.State, UI = A.UI, F = A.SaveFile;
  if (!UI || !UI.devPanel || !F) return;
  const KEY = 'aminas.p20d.backup';
  const ls = () => { try { return root.localStorage; } catch (e) { return null; } };
  const base = (lv, upto) => { const s = S.newGame(); s.phase = 'play'; s.introDone = true; s.avatar = { made: true, name: 'Tester', look: null }; s.starter = 'lumifern';
    ['aurelith', 'stormbringer', 'oceanfang'].forEach((sp) => R.addAmina(s, sp, lv)); R.addAmina(s, 'eclipsar', lv);
    ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate', 'forge'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: Math.max(1, s.buildings[k].level | 0), state: 'built' }); });
    ['verdant', 'obsidian', 'celestial'].forEach((k) => { s.islands[k] = { unlocked: true, obstacles: {}, unlockedAt: Date.now(), by: 'boss' }; });
    D.CAMPAIGN.starter.dungeons.concat(D.CAMPAIGN.verdant.dungeons, D.CAMPAIGN.obsidian.dungeons, D.CAMPAIGN.celestial.dungeons.slice(0, upto)).forEach((id) => { s.dungeon[id] = { clears: 1, next: 0, floors: 4 }; });
    s.campaign = s.campaign || {}; s.campaign.bosses = { starter: true, verdant: true, obsidian: true };
    D.QUESTS.forEach((q) => { if (!q.side && !/^m_c/.test(q.id)) s.missions[q.id] = 'claimed'; });
    s.story = s.story || {}; s.story.scenes = Object.assign({}, s.story.scenes, { o_arrival: 1, v_arrival: 1, o_heart: 1 }); s.flags.r1 = s.flags.r2 = s.flags.hollowveil = true;
    s.rank = 25; s.res.gold = 50000; s.res.food = 5000; s.res.gems = 100; s.currentIsland = 'celestial'; return s; };
  const SC = {
    t20dArrive: { label: 'Celestial Crown, just arrived (Lv 50)', make: () => { const s = base(50, 0); return s; } },
    t20dKeys: { label: 'Before The Two Keys (Lv 60)', make: () => { const s = base(60, 9); s.story.scenes.c_arrival = 1; s.story.scenes.c_mount = 'seen'; return s; } },
    t20dKeysLow: { label: 'Before The Two Keys (Lv 52, gear unworn)', make: () => { const s = base(52, 9); s.story.scenes.c_arrival = 1; ['ironclub', 'reefplate', 'moonstone', 'basaltmail'].forEach((id) => R.grantItem(s, id)); s.res.food = 15000; return s; } },
    t20dDone: { label: 'Campaign complete', make: () => { const s = base(60, 10); s.story.scenes.c_arrival = 1; s.story.scenes.c_mount = 'seen'; s.campaign.bosses.celestial = true; R.grantItem(s, 'keeperemblem'); R.grantItem(s, 'entityeye'); s.c20 = { seen: {}, done: Date.now(), mastery: 'eligible', celebrate: 1 }; return s; } },
    // Phase 21A: Mastery and the Starlight shop. Test saves are marked flags.dev, and their Starlight stays in them: Restore
    // brings back the player's own save exactly as it was.
    t21aOpen: { label: 'Mastery just opened (Lv 60, rank 0)', make: () => { const s = SC.t20dDone.make(); delete s.c20.celebrate; s.flags.dev = true; return s; } },
    t21aShop: { label: 'Mastery ranks 4 / 6 / 11, 900 Starlight', make: () => { const s = SC.t21aOpen.make(); const M = R.M21, at = [4, 6, 11, 0];
      s.aminas.forEach((a, i) => { if (at[i]) a.m21 = { r: at[i], x: Math.round(M.need(at[i]) * 0.4), s: 0, t: 0 }; }); s.m21 = { sl: 900, earned: 900, spent: 0, own: {}, log: [], seen: Date.now() }; return s; } },
    t21aAll: { label: 'Every cosmetic owned (one Amina rank 20)', make: () => { const s = SC.t21aShop.make(); s.aminas[2].m21 = { r: 20, x: 9000, s: 3, t: 0 }; Object.keys(D.COSMETICS).forEach((k) => { s.m21.own[k] = Date.now(); }); s.m21.earned = 5000; s.m21.spent = 3260; s.m21.sl = 1740; return s; } },
  };
  UI.devScenarios = SC; // for the automated browser tests (the developer build only)
  let armed = null, armT = 0;
  const arm = (k, el) => { if (armed === k && Date.now() - armT < 4000) { armed = null; return true; } armed = k; armT = Date.now(); if (el) { el.dataset.label = el.dataset.label || el.textContent; el.textContent = 'Tap again: your save is kept on this device first'; setTimeout(() => { if (el.isConnected && el.dataset.label) el.textContent = el.dataset.label; }, 4000); } return false; };
  const load = (s) => { S.state = s; S.sanitize(s); s.currentIsland = 'celestial'; R.drain && R.drain(); S.save(); UI.closeAll(); UI.showIsland(true); };
  const dev0 = UI.devPanel;
  UI.devPanel = function () {
    const r = dev0.apply(this, arguments);
    const ov = [...document.querySelectorAll('#modal-root .overlay')].pop(), at = ov && ov.querySelector('.row-actions');
    const store = ls(), has = !!(store && store.getItem(KEY));
    if (at) at.insertAdjacentHTML('afterend', '<div class="dev20d"><div class="section-t">Phase 20D and 21A test scenarios (this device only)</div><div class="row-actions">' +
      Object.keys(SC).map((k) => '<button class="btn small" data-act="t20d" data-k="' + k + '">' + SC[k].label + '</button>').join('') +
      '<button class="btn small gold" data-act="t20dRestore"' + (has ? '' : ' disabled') + '>Restore my save</button></div></div>');
    return r;
  };
  UI.act('t20d', (el) => { const k = el && el.dataset.k; if (!SC[k] || !arm(k, el)) return; const store = ls();
    if (store && !store.getItem(KEY)) { try { store.setItem(KEY, F.exportFile(S.state).text); } catch (e) { UI.toast && UI.toast('Could not keep a copy of your save, so nothing was changed.', 'w'); return; } }
    load(SC[k].make()); UI.toast && UI.toast('Test scenario loaded. Restore your own save from the Developer panel.', 'n'); });
  UI.act('t20dRestore', (el) => { if (!arm('restore', el)) return; const store = ls(), txt = store && store.getItem(KEY); if (!txt) return; const p = F.parse(txt); if (!p.ok) { UI.toast && UI.toast('The kept copy could not be read.', 'w'); return; }
    S.state = p.st; S.save(); store.removeItem(KEY); UI.closeAll(); UI.showIsland(true); UI.toast && UI.toast('Your own save is back.', 'g'); });
})(typeof window !== 'undefined' ? window : globalThis);
