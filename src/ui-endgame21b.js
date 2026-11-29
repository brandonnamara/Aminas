/* Aminas — Phase 21B interface: the Endgame hub, advanced trials (dungeon screen, party picker, battle screen, result
   cards), Island Boss rematches, award titles in the profile. Rules: src/endgame21b.js.
   Everything here appears only once the main campaign is complete (R.E21.open); before that every screen is exactly
   as it was. Menus reuse the existing sheet, menu-card, chip and result-card styles. */
(function (root) {
  'use strict';
  const A = root.A, D = A.Data, R = A.Rules, S = A.State, Art = A.Art, Au = A.Audio, UI = A.UI, E = R && R.E21, M = R && R.M21;
  if (!UI || !E || !M) return;
  const { esc } = UI.h, I = Art.icon, st = () => S.state;
  const $ = (s, r) => (r || document).querySelector(s);
  const T = D.E21.trials, ISL = ['starter', 'verdant', 'obsidian', 'celestial'];
  const SLI = '<span class="m21-sl" aria-hidden="true">✦</span>', sl = (n) => SLI + ' ' + (n | 0).toLocaleString('en-GB');
  const open = (ovEx, html) => (ovEx && ovEx.parentNode ? ((ovEx.innerHTML = html), ovEx) : UI.modal(html));
  const card = (act, icon, title, sub, o) => { o = o || {}; return '<button class="mcard ' + (o.cls || '') + '" data-act="' + act + '"' + (o.go ? ' data-go="' + o.go + '"' : '') + ' data-hl="e21:' + (o.go || act) + '"><span class="mc-i">' + I(icon) + '</span><span class="mc-t"><b>' + title + '</b><small>' + sub + '</small></span>' + (o.tag ? '<span class="mc-tag">' + o.tag + '</span>' : '') + '</button>'; };
  const back = (act) => '<button class="btn ghost" data-act="' + act + '">' + I('back') + ' Back</button>';

  /* ================================================================ the Endgame hub */
  UI.endgame = function (ovEx) {
    const s = st();
    if (!E.open(s)) return UI.toast('The endgame opens when the main story is complete.', 't');
    const x = M.summary(s), done = E.count(s), rm = D.E21.rematch.filter((r) => E.rmRec(s, r.key).w > 0).length, sv = R.Survival.rec(s);
    const ach = R.Ach.list(s), achE = ach.filter((a) => /^(m21_|e21_|c21_)/.test(a.id)), cx = R.Codex ? R.Codex.counts(s) : null;
    const head = '<div class="e21-head"><div><small>Starlight</small><b>' + sl(x.sl) + '</b></div><div><small>Advanced trials</small><b>' + done + ' / 120</b></div><div><small>Rematches won</small><b>' + rm + ' / 4</b></div><div><small>Best Mastery</small><b>' + (x.best ? 'Rank ' + x.best : '—') + '</b></div></div>';
    const body = head + '<div class="mgrid e21-grid">' +
      card('e21Go', 'spark', 'Resonance Mastery', 'Each level-60 Amina’s own Mastery ranks and Resonance Stars', { go: 'mastery', tag: x.withRank ? x.withRank + ' ranked' : '' }) +
      card('e21Go', 'gem', 'Starlight shop', 'Auras, colour appearances, island decorations and titles', { go: 'shop', tag: x.owned + '/' + x.total }) +
      card('e21Go', 'gate', 'Advanced trials', 'Duo, Endurance and Tactical, for all 40 dungeons', { go: 'trials', tag: done + '/120', cls: 'main' }) +
      card('e21Go', 'boss', 'Island Boss rematches', 'The four Island Bosses, as they fought in the campaign', { go: 'rematch', tag: rm + '/4' }) +
      card('e21Go', 'heart', 'Survival', sv.run ? 'Run in progress · wave ' + sv.run.wave : 'Waves at your party’s level. Best: ' + sv.best, { go: 'survival' }) +
      card('e21Go', 'shield', 'Island Defence', 'Raids against the computer’s islands, and your own defence team', { go: 'defence' }) +
      card('e21Go', 'compass', 'Hide and Seek', 'Morph into the scenery, or be the Seeker (local bots)', { go: 'hideseek' }) +
      card('e21Go', 'book', 'Codex', cx ? cx.species + ' of ' + cx.total + ' species · ' + cx.lines + ' of ' + cx.linesTotal + ' families' : 'Codex milestones', { go: 'codex', tag: R.Codex && R.Codex.ready(s) ? R.Codex.ready(s) + ' ready' : '' }) +
      card('e21Go', 'star', 'Endgame achievements', achE.filter((a) => a.done).length + ' of ' + achE.length + ' earned', { go: 'ach' }) + '</div>';
    const ov = open(ovEx, UI.sheet(I('crown') + ' Beyond the Door', body, '<button class="btn gold" data-act="close">Close</button>', 'wide e21-sheet'));
    ov._e21 = 'hub'; return ov;
  };
  UI.act('e21Hub', (el) => UI.endgame(el && el.closest('.overlay')));
  UI.act('e21Go', (el) => {
    const g = el.dataset.go, ov = el.closest('.overlay');
    if (g === 'trials') return UI.e21Trials(ov); if (g === 'rematch') return UI.e21Rematch(ov); if (g === 'ach') return UI.e21Ach(ov);
    UI.closeAll();
    if (g === 'mastery') UI.mastery('aminas'); else if (g === 'shop') UI.mastery('shop'); else if (g === 'survival') UI.survival(); else if (g === 'defence') UI.defence();
    else if (g === 'hideseek') { UI.HS = null; UI.hideSeek(); } else if (g === 'codex') UI.missions(null, 'codex');
  });
  // the Battle hub gains a third card once the campaign is complete
  const hub0 = UI.battleHub;
  UI.battleHub = function (ovEx) {
    const ov = hub0.apply(this, arguments);
    try { const s = st(); if (E.open(s)) { const h = $('.hub2', ov); if (h && !$('[data-act="e21Hub"]', h)) { h.classList.add('e21-three'); h.insertAdjacentHTML('beforeend', '<button class="hubcard e21" data-act="e21Hub" data-hl="e21"><span class="hc-glyph">' + I('crown') + '</span><b>Endgame</b><small>Mastery, Starlight, advanced trials, rematches and achievements</small><span class="hc-meta">' + E.count(s) + ' / 120 trials</span></button>'); } } } catch (e) { /* the hub still works */ }
    return ov;
  };

  /* ================================================================ achievements (the endgame ones) */
  UI.e21Ach = function (ovEx) {
    const s = st(), list = R.Ach.list(s).filter((a) => /^(m21_|e21_|c21_)/.test(a.id));
    const rows = list.map((a) => '<div class="ach ' + (a.done ? 'done' : '') + '"><span class="ach-i">' + I(a.icon || 'star') + '</span><div class="grow"><b>' + esc(a.name) + '</b><small>' + esc(a.desc) + '</small>' + (a.done ? '' : '<div class="bar"><i style="width:' + Math.round(100 * a.cur / a.goal) + '%"></i></div>') + '</div><span class="ach-n">' + (a.done ? I('check') : a.cur + ' / ' + a.goal) + '</span></div>').join('');
    const titles = Object.keys(D.E21.titles).map((k) => { const t = D.E21.titles[k], own = E.ownsTitle(s, k); return '<div class="ach ' + (own ? 'done' : '') + '"><span class="ach-i" style="color:' + t.emblem.color + '">' + I(t.emblem.icon) + '</span><div class="grow"><b>' + esc(t.name) + '</b><small>Title · ' + esc(t.desc) + '</small></div><span class="ach-n">' + (own ? I('check') : '') + '</span></div>'; }).join('');
    return open(ovEx, UI.sheet(I('star') + ' Endgame achievements', '<p class="muted small-t">Achievements are records: they pay nothing. Older saves that already qualify are recorded when the game loads.</p><div class="ach-list">' + rows + '</div><div class="section-t">Award titles</div><div class="ach-list">' + titles + '</div>', back('e21Hub') + '<button class="btn gold" data-act="close">Close</button>', 'wide e21-sheet'));
  };

  /* ================================================================ advanced trials: the matrix */
  UI.e21Trials = function (ovEx, iid) {
    const s = st(); iid = iid || UI.e21Isle || 'celestial'; UI.e21Isle = iid;
    const chips = '<div class="fchips e21-isl">' + ISL.map((i) => '<button class="fchip ' + (i === iid ? 'on' : '') + '" data-act="e21Isle" data-id="' + i + '">' + esc(D.ISLANDS[i].short || D.ISLANDS[i].name) + ' <small>' + D.CAMPAIGN[i].dungeons.reduce((n, id) => n + D.E21.order.filter((k) => E.done(s, id, k)).length, 0) + '/30</small></button>').join('') + '</div>';
    const rows = D.CAMPAIGN[iid].dungeons.map((id) => { const d = D.DUNGEONS[id], st0 = E.status(s, id);
      return '<button class="e21-row" data-act="e21Dun" data-id="' + id + '"><span class="e21-n">' + d.index + '</span><span class="e21-t"><b>' + esc(d.name) + '</b><small>Recommended ' + d.recommended + ' · ' + esc(E.bossSpec(id).title || '') + '</small></span>' +
        '<span class="e21-cells">' + st0.list.map((x) => '<span class="e21-c ' + (x.done ? 'on' : '') + '" title="' + esc(x.name) + (x.done ? ': complete' : '') + '">' + I(T[x.k].icon) + '<em>' + esc(T[x.k].short) + '</em></span>').join('') + '</span><span class="e21-sl">' + sl(st0.sl) + '</span></button>'; }).join('');
    const legend = '<p class="muted small-t">Each trial pays Starlight once per dungeon (' + ISL.map((i) => esc(D.ISLANDS[i].short || D.ISLANDS[i].name) + ' ' + D.E21.sl[i]).join(', ') + '). Every attempt pays Mastery XP with a gentler overlevel taper (at least 75% for level-60 Aminas). Ordinary dungeon rewards and challenges are unchanged. Tap a dungeon to see its trials.</p>';
    const ov = open(ovEx, UI.sheet(I('gate') + ' Advanced trials', chips + legend + '<div class="e21-list">' + rows + '</div>', back('e21Hub') + '<button class="btn gold" data-act="close">Close</button>', 'wide e21-sheet'));
    ov._e21 = 'trials'; return ov;
  };
  UI.act('e21Isle', (el) => UI.e21Trials(el.closest('.overlay'), el.dataset.id));
  UI.act('e21Dun', (el) => { UI.closeAll(); UI.dungeons(null, el.dataset.id); });

  /* ================================================================ trials in the dungeon screen */
  const trialsHtml = (s, id) => {
    const x = E.status(s, id); if (!x.open) return '';
    const run = s.run && s.run.d === id && s.run.e21 ? s.run.e21 : null, busy = !!s.run;
    const rows = x.list.map((t) => { const live = run && run.t === t.k, rules = T[t.k].rules.map((r) => '<li>' + esc(r) + '</li>').join('');
      const btn = live ? '' : busy ? '' : '<button class="btn small' + (t.done ? '' : ' gold') + '" data-act="e21Start" data-id="' + id + '" data-t="' + t.k + '">' + (t.done ? 'Try again' : 'Begin') + '</button>';
      return '<li class="' + (t.done ? 'ok' : '') + (live ? ' live' : '') + '"><div class="e21-tl">' + (t.done ? I('check') : I(T[t.k].icon)) + '<b>' + esc(t.name) + '</b>' + btn + '</div><span class="muted">' + esc(t.desc) + '</span>' + (live ? '<div class="e21-state ' + (run.ok ? 'good' : 'bad') + '">' + (run.ok ? I('check') + ' In progress: ' + run.won.length + ' battle' + (run.won.length === 1 ? '' : 's') + ' won, still eligible.' : I('warn') + ' ' + esc(E.whyText(run))) + ' <button class="btn small ghost" data-act="e21Restart">Restart the attempt</button></div>' : '') +
        '<details><summary>Rules</summary><ul class="e21-rules">' + rules + '</ul></details></li>'; }).join('');
    return '<div class="ch17 e21-box"><div class="ch17-t">' + I('crown') + ' <b>Advanced trials</b> <span class="muted">· each pays ' + sl(x.sl) + ' once · choose one per attempt</span></div><ul>' + rows + '</ul></div>';
  };
  const dun0 = UI.dungeons;
  UI.dungeons = function (ovEx, focusId) {
    const ov = dun0.apply(this, arguments);
    try { const s = st(), id = UI.dSel, box = ov && $('#dg-main .dd-b', ov); if (box && id && E.open(s) && R.dungeonCleared(s, id) && !$('.e21-box', box)) { const h = trialsHtml(s, id); const after = $('.ch17', box); if (after) after.insertAdjacentHTML('afterend', h); else box.insertAdjacentHTML('beforeend', h); } } catch (e) { /* the dungeon screen still works */ }
    return ov;
  };
  // the party picker, with the trial's requirements and what this party can answer with
  UI.act('e21Start', (el) => {
    const s = st(), id = el.dataset.id, t = el.dataset.t, d = D.DUNGEONS[id];
    const ok = E.canStart(s, id, t, s.aminas.map((a) => a.uid)); if (!ok.ok && ok.reason !== 'duo') { UI.toast(ok.text, 't'); return; }
    UI.pickTeam({ size: t === 'duo' ? 2 : 3, title: T[t].name + ' · ' + d.name, dungeon: id, from: T[t].from, go: 'Begin the trial',
      extra: (sel) => {
        const rules = T[t].rules.map((r) => '<li>' + esc(r) + '</li>').join('');
        let more = '';
        if (t === 'tactic') { const a = E.answers(s, sel, id), names = { guard: 'Guard', soak: 'Soak', stun: 'Stun', switch: 'Switch to a resister' };
          more = '<p><b>' + esc(E.tacText(id)) + '</b></p><div class="e21-ans">' + ['guard', 'soak', 'stun', 'switch'].map((k) => '<span class="' + (a[k] ? 'good' : 'muted') + '">' + (a[k] ? I('check') : '·') + ' ' + names[k] + '</span>').join('') + '</div>' +
            (a.warn ? '<p class="bad">' + I('warn') + ' ' + esc(a.warn) + '</p>' : '') + (a.barrierWarn ? '<p class="bad">' + I('warn') + ' ' + esc(a.barrierWarn) + '</p>' : '') +
            (E.tacReq(id).barrierOnly ? (sel.some((u) => (R.inst(s, u) || {}).lv > 4) ? '<p class="bad">' + I('warn') + ' Any Amina above level 4 defeats the Waywarden in one blow, before it raises a barrier, so this party cannot meet the objective. Bring Aminas of level 3 or 4 (a newly hatched Amina, fed a little, will do).</p>' : '<p class="good">' + I('check') + ' A party of level 4 or lower: it will live long enough to raise its barriers.</p>') : '<p class="muted small-t">The guardian opens ready, its charged move already coming: answer it on your first turn, then strike. Defeating it before the move lands answers nothing.</p>'); }
        if (t === 'duo') more = '<p class="' + (sel.length <= 2 ? 'good' : 'bad') + '">' + (sel.length ? sel.length + ' of 2 chosen.' : 'Choose one or two Aminas.') + '</p>';
        return '<div class="pp-syn e21-req">' + I(T[t].icon) + ' <div><b>' + esc(T[t].name) + '</b> <span class="muted">· pays ' + sl(E.slFor(id)) + (E.done(s, id, t) ? ' (already earned: this attempt pays Mastery only)' : ' once') + '</span><ul class="e21-rules">' + rules + '</ul>' + more + '</div></div>';
      },
      onGo: (sel) => { const r = E.start(st(), id, t, sel); if (!r.ok) { UI.toast(r.text || 'This trial cannot begin.', 't'); return false; } S.save(); Au.play('tap'); UI.closeAll(); UI.nextEncounter(); return true; } });
  });
  UI.act('e21Restart', (el) => UI.confirm('Restart the attempt?', 'You leave the dungeon and begin the same trial again with the same party, from its first battle.', 'Restart', () => {
    const r = E.restart(st()); S.save(); if (!r.ok) { UI.toast(r.text || 'It could not restart.', 't'); const ov = el.closest('.overlay'); if (ov) UI.dungeons(ov); return; } UI.closeAll(); UI.nextEncounter(); }));

  /* ================================================================ the battle screen: a trial line under the label */
  const hudText = (s, b) => { const l = E.live(s); if (!l) return ''; let t = l.text; const t21 = b && b.t21; if (l.ok && l.t === 'tactic' && t21) t = 'Answered ' + t21.ok + (t21.raised ? ' · barriers broken ' + t21.broke + ' of ' + t21.raised : '');
    return '<span class="e21-hud ' + (l.ok ? 'ok' : 'off') + '" role="status">' + I(T[l.t].icon) + '<b>' + esc(l.name) + '</b> ' + esc(t) + '</span>'; };
  const sb0 = UI.startBattle;
  UI.startBattle = function (ctx) {
    const s = st(), trial = !ctx && s.run && s.run.e21;
    const r = sb0.apply(this, arguments);
    if (trial) { try { S.save(); /* the attempt's "battle in progress" note is saved: a reload mid-fight voids the attempt */ const bt = $('#battle'); if (bt && !$('.e21-hudw', bt)) bt.insertAdjacentHTML('beforeend', '<div class="e21-hudw">' + hudText(s) + '</div>'); } catch (e) { /* the battle still works */ } }
    return r;
  };
  const act0 = R.Battle.act;
  R.Battle.act = function (b) {
    const ev = act0.apply(this, arguments);
    try { if (b && b.e21run && UI.B && UI.B.b === b) { const h = $('#battle .e21-hud'); if (h) { const s = st(), was = h.classList.contains('ok'); h.outerHTML = hudText(s, b); if (was && b.e21run && !b.e21run.ok) { Au.play('no'); UI.toast(T[b.e21run.t].name + ': ' + E.whyText(b.e21run) + ' You can finish the battle or restart the attempt.', 't'); } } } } catch (e) { /* the battle still works */ }
    return ev;
  };
  // the encounter card names the trial in progress
  const ne0 = UI.nextEncounter;
  UI.nextEncounter = function () { const r = ne0.apply(this, arguments); try { const s = st(), l = E.live(s), ov = [...document.querySelectorAll('#modal-root .overlay')].pop(); if (l && ov && !$('.e21-hud', ov)) { const art = $('.enc-art', ov), b = $('.sh-body', ov), h = '<p class="e21-encline">' + hudText(s) + '</p>'; if (art) art.insertAdjacentHTML('afterend', h); else if (b) b.insertAdjacentHTML('afterbegin', h); } } catch (e) { /* fine */ } return r; };

  /* ================================================================ result cards */
  const resultNote = (out) => { const x = out.e21; if (!x) return '';
    if (x.met) return '<div class="v-unlock e21-won">' + I('crown') + '<div><small>' + esc(x.name) + ' complete</small><b>' + esc(D.DUNGEONS[x.d].name) + '</b><span>' + (x.fresh ? sl(x.sl) + ' Starlight, once.' : 'Already earned: Mastery XP only this time.') + (x.titles && x.titles.length ? ' New title: ' + x.titles.map((k) => '<b>' + esc(D.E21.titles[k].name) + '</b>').join(', ') + '.' : '') + '</span></div></div>';
    if (x.failed || x.met === false) return '<div class="v-note e21-fail">' + I('warn') + ' <b>' + esc(x.name) + ':</b> ' + esc(x.text || 'the attempt ended.') + ' <button class="btn small" data-act="e21Again" data-id="' + x.d + '" data-t="' + x.t + '">Try the trial again</button></div>';
    if (x.noMend) return '<div class="v-note">' + I('heart') + ' ' + esc(x.name) + ': no after-battle mending.' + (out.sectionDone ? ' The spring still restores half.' : '') + '</div>';
    return ''; };
  const vic0 = UI.victory;
  UI.victory = function (out) { const ov = vic0.apply(this, arguments); try { const h = resultNote(out); if (h && ov) { const p = $('.v-party', ov); if (p) p.insertAdjacentHTML('beforebegin', h); } } catch (e) { /* the card still works */ } return ov; };
  const def0 = UI.defeat;
  UI.defeat = function (out) { const ov = def0.apply(this, arguments); try { const h = resultNote(out); if (h && ov) { const k = $('.v-kept', ov); if (k) k.insertAdjacentHTML('afterend', h); } } catch (e) { /* the card still works */ } return ov; };
  UI.act('e21Again', (el) => { const id = el.dataset.id, t = el.dataset.t, ov = el.closest('.overlay'); if (ov) UI.close(ov); const s = st(); if (s.run) { R.abandonRun(s); S.save(); }
    UI.leaveBattle(() => { UI.showIsland(); setTimeout(() => { UI.dungeons(null, id); setTimeout(() => UI.acts.e21Start({ dataset: { id, t }, closest: () => null }), 120); }, 200); }); });

  /* ================================================================ Island Boss rematches */
  UI.e21Rematch = function (ovEx) {
    const s = st(), L = E.rmList(s);
    const cards = L.map((x) => { const r = x.record, isl = D.ISLANDS[x.island];
      const rec = r.w || r.l ? '<span class="e21-rec">' + r.w + ' won · ' + r.l + ' lost' + (r.best ? ' · best ' + r.best.turns + ' turns, ' + r.best.hp + '% health left' : '') + (r.duo ? ' · won with two' : '') + '</span>' : '<span class="e21-rec muted">No rematch yet</span>';
      return '<div class="e21-boss' + (x.open ? '' : ' locked') + '" style="--ec:' + ((D.ELEMENTS[D.SPECIES[x.sp].el] || {}).color || '#ffd86b') + '"><div class="e21-bart">' + Art.portrait(x.sp) + '</div><div class="e21-bb"><small>' + esc(isl.name) + ' · Island Boss</small><b>' + esc(x.name) + '</b>' +
        '<span class="muted small-t">Level ' + x.lv + ' · recommended ' + x.rec + (x.moves.length ? ' · charges ' + x.moves.map(esc).join(', then ') : '') + (x.mech === 'barrier' ? ' · barriers' : x.mech === 'prism' ? ' · shifting element' : x.mech === 'staged' ? ' · two stages, one battle' : '') + '</span>' +
        '<p class="e21-tip">' + I('info') + ' ' + esc(x.tip) + '</p>' + rec + '</div><div class="e21-ba">' + (x.open ? '<button class="btn gold" data-act="e21Rm" data-key="' + x.key + '">' + I('swords') + ' Rematch</button>' + (r.first ? '' : '<small class="e21-first">First win: ' + sl(x.sl) + '</small>') : '<small class="muted">' + I('lock') + ' Defeat it in the campaign first</small>') + '</div></div>'; }).join('');
    const ov = open(ovEx, UI.sheet(I('boss') + ' Island Boss rematches', '<p class="muted small-t">The Island Bosses as they fought in the campaign, unchanged. A rematch has no story scenes and unlocks nothing; it pays a boss battle’s gold, food and XP (Mastery with the gentler 75% taper), Starlight for the first win against each, and keeps your record. Unique campaign rewards are never given again.</p><div class="e21-bosses">' + cards + '</div>', back('e21Hub') + '<button class="btn gold" data-act="close">Close</button>', 'wide e21-sheet'));
    ov._e21 = 'rematch'; return ov;
  };
  UI.act('e21Rm', (el) => {
    const key = el.dataset.key, x = E.rmList(st()).find((y) => y.key === key); if (!x || !x.open) return;
    UI.pickTeam({ size: 3, title: 'Rematch · ' + x.name, go: 'Begin the rematch', note: 'Level ' + x.lv + ', recommended ' + x.rec + '. ' + x.tip,
      onGo: (sel) => { const c = E.rmCreate(st(), key, sel); if (!c.ok) { UI.toast(c.text || 'The rematch cannot begin.', 't'); return false; } S.save(); UI.closeAll(); startRematch(key, c.b, sel); return true; } });
  });
  function startRematch(key, b, sel) {
    const x = E.rmList(st()).find((y) => y.key === key), spec = E.bossSpec(x.d);
    UI.startBattle({ kind: 'rematch', b, d: x.d, env: x.env, enc: { spec, battle: 9, dungeon: x.d }, label: 'Rematch · ' + x.name,
      intro: 'Rematch: ' + x.name + '.',
      retreat: { title: 'Leave the rematch?', text: 'An unfinished rematch is not recorded and pays nothing.', yes: 'Leave', fn: () => {}, after: () => { UI.showIsland(); setTimeout(() => UI.e21Rematch(), 200); } },
      finish: (U) => { const out = E.rm.resolve(st(), U.b); R.after(st()); S.save(); Au.play(out.win ? 'win' : 'lose'); rmResult(out, sel); } });
  }
  function rmResult(out, sel) {
    const RW = UI.Rewards, x = E.rmDef(out.rematch);
    const rows = out.xp.map((y, i) => '<div class="xprow' + (y.alive ? ' cheer' : ' down') + '" style="--i:' + i + '"><div class="art">' + Art.portrait(y.sp) + '</div><div class="grow"><b>' + esc(D.SPECIES[y.sp].name) + '</b> <span class="muted">' + (y.capped && !y.gained ? 'Level 60' : '+' + y.gained + ' xp') + (y.alive ? '' : ' (fainted: half)') + '</span>' + (y.mastery && UI.m21Row ? UI.m21Row(y.mastery) : '') + '</div></div>').join('');
    const spoils = out.win ? RW.group({ title: 'Rematch spoils', list: [{ k: 'gold', n: out.gold }, { k: 'food', n: out.food }] }) : '';
    const first = out.first ? '<div class="v-unlock e21-won">' + I('crown') + '<div><small>First rematch win</small><b>' + esc(out.name) + '</b><span>' + sl(out.sl) + ' Starlight, once.' + (out.titles && out.titles.length ? ' New title: ' + out.titles.map((k) => '<b>' + esc(D.E21.titles[k].name) + '</b>').join(', ') + '.' : '') + '</span></div></div>' : '';
    const rec = out.win && out.now ? '<div class="v-note">' + I('star') + ' ' + out.now.turns + ' turns, ' + out.now.hp + '% health left' + (out.record === 'best' ? ' · <b>a new personal best</b>' : out.best ? ' · best: ' + out.best.turns + ' turns' : '') + (out.tac ? ' · charged moves answered ' + out.tac.ok + (out.tac.un ? ', ' + out.tac.un + ' unanswered' : '') : '') + '</div>' : '';
    const body = out.win ? '<div class="vcard vic v-isle"><div class="v-banner"><span class="v-crest">' + I('boss') + '</span><small class="v-kick">Rematch · ' + esc(D.ISLANDS[x.island].name) + '</small><h1>' + esc(out.name) + ' defeated!</h1></div><div class="v-spoils">' + spoils + '</div>' + (out.starlight && UI.m21Starlight ? UI.m21Starlight(out) : '') + first + rec + '<div class="v-party">' + rows + '</div></div>'
      : '<div class="vcard defeat"><div class="v-banner"><span class="v-crest">' + I('el_dark') + '</span><small class="v-kick">Rematch · ' + esc(out.name) + '</small><h1>Not this time</h1></div><div class="v-kept"><div>' + I('check') + ' Nothing is lost: a rematch is only a record.</div>' + (out.tac && out.tac.un ? '<div>' + I('info') + ' ' + out.tac.un + ' charged move' + (out.tac.un > 1 ? 's' : '') + ' landed unanswered. ' + esc(x.tip) + '</div>' : '<div>' + I('info') + ' ' + esc(x.tip) + '</div>') + '</div></div>';
    const ov = UI.modal(UI.sheet('Rematch result', body, '<button class="btn ghost" id="rm-back">Back to rematches</button><button class="btn gold" id="rm-again">' + (out.win ? 'Again' : 'Try again') + '</button>', 'narrow res-sheet ' + (out.win ? 'r-isle' : 'r-defeat')), { dismiss: false });
    const xx = $('.x', ov); if (xx) xx.remove(); if (out.win && !UI.calm()) UI.sparkles($('.v-banner h1', ov), 28); if (out.win && RW.celebrate) RW.celebrate(ov);
    $('#rm-back', ov).onclick = () => { UI.close(ov); UI.leaveBattle(() => { UI.showIsland(); setTimeout(() => UI.e21Rematch(), 200); }); };
    $('#rm-again', ov).onclick = () => { UI.close(ov); UI.leaveBattle(() => { const c = E.rmCreate(st(), out.rematch, sel); if (c.ok) { S.save(); startRematch(out.rematch, c.b, sel); } else UI.showIsland(); }); };
    return ov;
  }

  /* ================================================================ award titles in the profile */
  const pf0 = UI.profile;
  if (pf0) UI.profile = function (tab) {
    const ov = pf0.apply(this, arguments);
    try { const s = st(); if (tab === 'mastery' && E.open(s)) { const own = Object.keys(D.E21.titles).filter((k) => E.ownsTitle(s, k)), cur = M.title(s), row = ov && $('.ppanel .fchips', ov);
        if (row && own.length && !$('[data-e21t]', row)) row.insertAdjacentHTML('beforeend', own.map((k) => { const t = D.E21.titles[k]; return '<button class="fchip ' + (cur && cur.id === k ? 'on' : '') + '" data-e21t="1" data-act="m21Title" data-id="' + k + '">' + I(t.emblem.icon) + esc(t.name) + '</button>'; }).join(''));
        const pp = ov && $('.ppanel', ov); if (pp && !$('[data-act="e21Hub"]', pp)) pp.insertAdjacentHTML('beforeend', ' <button class="btn" data-act="e21Hub">' + I('crown') + ' Endgame hub</button>'); } } catch (e) { /* the profile still works */ }
    return ov;
  };

  /* ================================================================ test scenarios (developer builds only) */
  if (D.DEV_TOOLS && UI.devScenarios && UI.devScenarios.t21aShop) { const SC = UI.devScenarios;
    Object.assign(SC, {
      t21bTrials: { label: '21B: Endgame hub, some trials done', make: () => { const s = SC.t21aShop.make(); s.e21 = { done: {}, tries: {}, rm: { heartwood: { w: 2, l: 1, tries: 3, first: Date.now(), best: { turns: 3, hp: 96, n: 3, faints: 0 } } }, titles: {}, sl: 0, log: [] };
        D.CAMPAIGN.starter.dungeons.forEach((id) => { s.e21.done[id] = { duo: Date.now(), endure: Date.now() }; }); s.e21.done.c_lens = { tactic: Date.now() }; return s; } },
      t21bAura: { label: '21B: Companion wears an aura (rank 11)', make: () => { const s = SC.t21aShop.make(); ['aura_celestial', 'aura_void', 'hue_gilded'].forEach((k) => { s.m21.own[k] = Date.now(); }); s.m21.sl = 0; s.m21.spent = 900; s.aminas[2].cos = { aura: 'aura_celestial', hue: 'hue_gilded' }; s.aminas[1].cos = { aura: 'aura_void' }; s.active = s.aminas[2].uid; return s; } },
    }); }

  /* ================================================================ island companion auras */
  // An Amina wearing a Starlight aura shows a small version of it on the island too (companion, residents and roamers).
  // Island creatures are an SVG layer (in 3D and 2D alike), so the aura is a few pixel motes in that layer, drawn behind
  // the creature so its silhouette stays as it is, and animated by one shared CSS keyframe (no script per frame, no
  // emitter, no WebGL). Motes by quality: High 6, Balanced 4, Battery saver 0 (a faint glow at the feet only). Reduce
  // Motion stops them where they are (body.calm). They pause with the rest of the island when it rests, is covered by a
  // menu or the app is hidden (the existing body.perf-rest / perf-covered / perf-hidden rules). Records: M.worn, so an
  // aura only shows on an Amina that owns it and has the Mastery rank to wear it.
  const L = A.Life;
  E.islandAura = function (s, uid) {
    const inst = R.inst(s, uid); if (!inst) return null; const w = M.worn(s, inst); if (!w.aura) return null; const c = D.COSMETICS[w.aura]; if (!c || !c.look) return null;
    const P = A.Perf, saver = !!(P && P.saver && P.saver()), q = P && P.quality ? P.quality() : 'high';
    return { id: w.aura, hue: c.look.hue, prismatic: !!c.look.prismatic, dark: !!c.look.dark, n: saver ? 0 : q === 'balanced' ? 4 : 6 };
  };
  const PAL = { celestial: ['#ffe28a', '#8fe8ff'], solar: ['#ffd25a', '#ffb53a'], lunar: ['#e8e4ff', '#c9b8ff'], void: ['#4a2a7a', '#2a1650'], rainbow: ['#ff86d6', '#ffd86b', '#8fe6d6', '#9a78e6', '#7fc6ff', '#a8f07a'], ascend: ['#fff3c0', '#c9b8ff', '#ffd86b', '#e8e4ff'] }; // ascend: Phase 21C's award aura
  E.auraSvg = function (a) {
    const cols = PAL[a.hue] || PAL.celestial, X = [-54, 50, -44, 60, -62, 42], Y = [-16, -34, -58, -6, -42, -70]; // just outside the creature's outline
    let m = '<ellipse class="c21-glow" cx="0" cy="-2" rx="58" ry="17" fill="' + cols[0] + '"/>';
    for (let i = 0; i < a.n; i++) m += '<rect class="c21-m" x="' + (X[i] - 7) + '" y="' + (Y[i] - 7) + '" width="14" height="14" fill="' + cols[i % cols.length] + '"' + (a.dark ? ' stroke="#b89cff" stroke-width="2"' : '') + ' style="animation-delay:-' + (i * 0.53).toFixed(2) + 's"/>';
    return '<g class="c21-aura a-' + a.hue + (a.dark ? ' dark' : '') + '" data-aura="' + a.id + '" aria-hidden="true">' + m + '</g>';
  };
  if (L && L.markup) { const mk0 = L.markup; L.markup = function (a) { const html = mk0.apply(this, arguments);
    try { const s = st(); if (!s || !a || !E.open(s)) return html; const au = E.islandAura(s, a.uid); if (!au) return html; return html.replace('<g class="cr-mv">', '<g class="cr-mv">' + E.auraSvg(au)); } catch (e) { return html; } }; }
})(typeof window !== 'undefined' ? window : globalThis);
