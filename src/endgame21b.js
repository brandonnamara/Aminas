/* Aminas — Phase 21B: advanced dungeon trials, Island Boss rematches and endgame achievements (rules only; the
   interface is src/ui-endgame21b.js).

   Everything here opens once the main campaign is complete (the 21A Mastery eligibility: st.c20.mastery ===
   'eligible'). Nothing scales enemies: every trial and rematch uses the dungeon's own battles, unchanged.

   ADVANCED TRIALS (three per dungeon, 120 in all). An attempt is an ordinary replay of a cleared dungeon, chosen with
   one trial before entry. The standard Flawless / One element / Answer the guardian challenges are untouched and still
   count on a full replay, whichever trial is chosen.
   - Duo Trial: at most two Aminas, all ten battles from battle 1. The party is fixed at entry (as for every run).
   - Endurance Trial: all ten battles from battle 1, without the after-battle mending (normally 40% of health after
     each win). The springs at the end of each section (+50%) stay: they are part of the dungeon. Every move works as
     usual, healing moves, drain, regen and the Twilight Pact included. A fainted Amina still gets up at 20% after a
     won battle, as always. The audit (docs/PHASE21B.md §4) found no other healing between battles: snacks only give
     XP (and are refused at level 60), no consumables exist, equipment cannot be changed in a run.
   - Tactical Trial: the guardian battle (battle 10). Answer every charged move it lands (at least one), none unanswered:
     an answer is a guard that takes the hit, a soak that makes it hold its charge, a stun that staggers it while it
     charges, or switching in an Amina that resists the move before it lands (not for moves that cannot be resisted).
     A guardian defeated while charging gives no answer. Encounter objectives: every barrier it raises must be broken
     by a special move (barrier guardians); The Two Keys: each Key answered at least once. The Waywarden has no charged
     move: its trial is to break both its barriers with special moves. (Two answers were tried first: a level-60 party
     defeats every pre-Celestial guardian before its second charge, so it would have to stall for 5–6 turns; one answer
     needs at most a turn or two of holding back, and long Celestial fights still need every one of several answered.)
   What ends an attempt (it can always be restarted): a defeat; leaving the dungeon; a battle interrupted by closing
   the game (the attempt is void, so a lost fight cannot be undone by reloading); for the Tactical Trial, a charged
   move that lands unanswered or a guardian that falls before the objective. Nothing else, and nothing hidden.

   Rewards: each trial pays Starlight once per dungeon (more on later islands). Every attempt pays Mastery XP with a
   gentler overlevel taper for level-60 Aminas (never below 75%, instead of 25%), like any battle otherwise. Titles for completing a trial on all
   40 dungeons, all 120, and all four rematches. No gold, gems, food, essence or stats come from trials.

   REMATCHES: the four Island Bosses as a single battle from the Endgame hub, with their campaign configuration. No
   story, no unlocks, no clear rewards or unique items (Night Mail, the Keeper's Emblem): a boss battle's gold, food
   and XP (Mastery with the gentler taper), a personal record, and Starlight for the first win against each.

   Save: st.e21 = { done: { dungeon: { duo, endure, tactic } }, tries: {...}, rm: { boss: record }, titles: { id },
   title, sl, log }; a trial run carries st.run.e21. Older saves get st.e21 only when they first use it. */
(function (root) {
  'use strict';
  const A = root.A, D = A.Data, R = A.Rules, B = R && R.Battle, M = R && R.M21;
  if (!R || !M || !B) return;
  const now = () => (R.now ? R.now() : Date.now()) || 1;
  const ISL = ['starter', 'verdant', 'obsidian', 'celestial'];
  const IDS = () => ISL.flatMap((i) => (D.CAMPAIGN[i] ? D.CAMPAIGN[i].dungeons : []));

  /* ================================================================ data */
  D.E21 = {
    trials: {
      duo: { name: 'Duo Trial', short: 'Duo', icon: 'paw', from: 0, need: 'all',
        desc: 'Clear all ten battles with two Aminas or fewer.',
        rules: ['Bring one or two Aminas. The party cannot change during the attempt.', 'Every battle from battle 1 to the guardian.', 'Combat works exactly as usual.'] },
      endure: { name: 'Endurance Trial', short: 'Endurance', icon: 'heart', from: 0, need: 'all',
        desc: 'Clear all ten battles without the after-battle mending.',
        rules: ['Health is not restored after each win (normally 40%). The springs between sections still restore half.', 'Healing moves, drain, regen and team synergies all work as usual.', 'A fainted Amina still gets up at 20% after a won battle.'] },
      tactic: { name: 'Tactical Trial', short: 'Tactical', icon: 'shield', from: 9, need: 'boss',
        desc: 'Answer every charged move the guardian lands, and meet its own objective.',
        rules: ['Starts at the guardian (battle 10).', 'An answer: a guard that takes the hit, a soak that makes it hold, a stun while it charges, or switching in an Amina that resists the move.', 'Every charged move it lands must be answered. Defeating it while it charges is not an answer.'] },
    },
    order: ['duo', 'endure', 'tactic'],
    // Starlight once per dungeon and trial, by island (tools/p21b-sim.js: about a third of the 21A shop in all)
    sl: { starter: 3, verdant: 6, obsidian: 10, celestial: 16 },
    // the Island Boss rematches: their campaign battles, unchanged
    rematch: [
      { key: 'heartwood', d: 'heartwood', island: 'starter', sl: 20, tip: 'Its element shifts every three turns, and Prismfall cannot be resisted: guard it, soak it or stun it while it charges. Bring more than one element.' },
      { key: 'v_elderroot', d: 'v_elderroot', island: 'verdant', sl: 30, tip: 'Two barriers, at two-thirds and one-third health: specials crack them twice as fast. Crown of Thorns is Nature: guard it, soak it, or switch in a Fire, Wind or Metal Amina.' },
      { key: 'o_forge', d: 'o_forge', island: 'obsidian', sl: 40, tip: 'Two barriers again, and Heart of the Forge is Earth: guard, soak or stun it, or switch in a Nature or Wind Amina before it lands.' },
      { key: 'c_threshold', d: 'c_threshold', island: 'celestial', sl: 60, tip: 'One battle, two Keys: your health carries from the Light Key to the Shadow Key, which enters already charging Closing Door (it cannot be resisted). A defeat starts the whole encounter again.' },
    ],
    // award titles (not sold; shown in the profile like the 21A titles)
    titles: {
      t21_pair: { name: 'Pairbound', emblem: { icon: 'paw', color: '#ffb8d2' }, desc: 'Every Duo Trial (all 40 dungeons).', need: (st) => E.count(st, 'duo') >= IDS().length },
      t21_unmended: { name: 'The Unmended', emblem: { icon: 'heart', color: '#ff8a7a' }, desc: 'Every Endurance Trial (all 40 dungeons).', need: (st) => E.count(st, 'endure') >= IDS().length },
      t21_answer: { name: 'The Answer', emblem: { icon: 'shield', color: '#9fe8ff' }, desc: 'Every Tactical Trial (all 40 dungeons).', need: (st) => E.count(st, 'tactic') >= IDS().length },
      t21_trials: { name: 'Ascendant of the Trials', emblem: { icon: 'crown', color: '#ffd86b' }, desc: 'All 120 advanced trials.', need: (st) => E.count(st) >= IDS().length * 3 },
      t21_undaunted: { name: 'Undaunted', emblem: { icon: 'boss', color: '#c9b8ff' }, desc: 'Win a rematch against all four Island Bosses.', need: (st) => D.E21.rematch.every((x) => E.rmRec(st, x.key).w > 0) },
    },
    // trial attempts and rematches: the 17C overlevel taper never goes below 75% for a level-60 Amina (Mastery only:
    // ordinary XP below 60 is unchanged). Removing the taper entirely (1) is documented as a proposal, not applied.
    taperFloor: 0.75,
  };
  const T = D.E21.trials;

  /* ================================================================ state */
  const E = (R.E21 = {});
  E.open = (st) => M.eligible(st);
  E.rec = function (st) {
    const e = (st.e21 = st.e21 && typeof st.e21 === 'object' ? st.e21 : {});
    ['done', 'tries', 'rm', 'titles'].forEach((k) => { if (!e[k] || typeof e[k] !== 'object' || Array.isArray(e[k])) e[k] = {}; });
    e.sl = Math.max(0, e.sl | 0); if (!Array.isArray(e.log)) e.log = [];
    return e;
  };
  const log = (e, x) => { e.log.push(Object.assign({ at: now() }, x)); if (e.log.length > 40) e.log.splice(0, e.log.length - 40); };
  E.done = (st, id, t) => !!(st.e21 && st.e21.done && st.e21.done[id] && st.e21.done[id][t]);
  E.count = (st, t) => IDS().reduce((n, id) => n + (t ? (E.done(st, id, t) ? 1 : 0) : D.E21.order.filter((k) => E.done(st, id, k)).length), 0);
  E.slFor = (id) => D.E21.sl[(D.DUNGEONS[id] || {}).island] || 0;
  E.totalSl = () => IDS().reduce((n, id) => n + E.slFor(id) * D.E21.order.length, 0) + D.E21.rematch.reduce((n, x) => n + x.sl, 0);

  // Starlight from a trial or a first rematch win: into the 21A balance, as earned (the 21A repair keeps it consistent)
  E.paySl = function (st, n, why) {
    if (!(n > 0) || !M.eligible(st)) return 0;
    const m = M.rec(st), e = E.rec(st); m.sl += n; m.earned += n; e.sl += n;
    m.log.push({ at: now(), k: 'earn', n, why }); if (m.log.length > 40) m.log.splice(0, m.log.length - 40);
    R.emit('starlight', { n, why });
    return n;
  };

  /* ================================================================ the Tactical requirement, per guardian */
  E.bossSpec = (id) => { const d = D.DUNGEONS[id]; return d && d.battles[d.battles.length - 1]; };
  E.tacReq = function (id) {
    const b = E.bossSpec(id); if (!b) return null;
    if (b.stages) return { answers: b.stages.length, none: true, stages: b.stages.length, barrier: false, moves: b.stages.map((s) => s.move).filter(Boolean) };
    if (!b.move) return { answers: 0, none: true, barrier: true, barrierOnly: true, barriers: (b.mech && b.mech.at || []).length, moves: [] };
    return { answers: 1, none: true, barrier: !!(b.mech && b.mech.type === 'barrier'), moves: [b.move] };
  };
  E.tacText = function (id) {
    const q = E.tacReq(id), b = E.bossSpec(id); if (!q) return '';
    if (q.barrierOnly) return 'It has no charged move. Break both of its barriers with special moves, then win. (Bring Aminas of level 4 or lower: anything stronger defeats it before it raises a barrier.)';
    const mv = q.moves.map((m) => D.ABILITIES[m].name).join(' and ');
    let t = 'Answer every ' + mv + ' it lands (at least one); none may land unanswered.';
    if (q.stages) t = 'Answer each Key’s charged move (' + mv + ') every time it lands; none may land unanswered.';
    if (q.barrier) t += ' Break each barrier it raises with a special move (it announces each one a turn ahead).';
    const neutral = q.moves.every((m) => D.ABILITIES[m].neutral || (D.COMBAT17 && D.COMBAT17.tailwind && D.ABILITIES[m].el === 'wind'));
    if (neutral) t += ' (It cannot be resisted, so switching does not answer it.)';
    return t + (b.mech && b.mech.type === 'echo' ? ' An unanswered move would ring an echo, so answer the first.' : '');
  };
  // can switching in an Amina of this element answer the move? (never for moves that cannot be resisted, nor for Wind,
  // which the 17B rules never let be resisted)
  E.resists = (moveId, el) => { const ab = D.ABILITIES[moveId]; if (!ab || ab.neutral) return false; if (D.COMBAT17 && D.COMBAT17.tailwind && ab.el === 'wind') return false; return R.elMult(ab.el, el) < 0.99; };
  // what this party can answer with (shown before entry; never blocks)
  E.answers = function (st, uids, id) {
    const q = E.tacReq(id), b = E.bossSpec(id), out = { guard: false, soak: false, stun: false, switch: false, special: false };
    const els = b && b.stages ? b.stages.map((s) => s.move) : b && b.move ? [b.move] : [];
    (uids || []).map((u) => R.inst(st, u)).filter(Boolean).forEach((a) => {
      const f = R.partyFighter(st, a);
      f.abil.forEach((k) => { const ab = D.ABILITIES[k]; if (!ab) return; if (ab.type === 'guard') out.guard = true; if (ab.fx && ab.fx.k === 'soak') out.soak = true; if (ab.fx && ab.fx.k === 'stun') out.stun = true; if (ab.cd > 0 && ab.power) out.special = true; });
      if (uids.length > 1 && els.some((m) => E.resists(m, f.el))) out.switch = true;
    });
    const kinds = ['guard', 'soak', 'stun', 'switch'].filter((k) => out[k]);
    const warn = q && q.barrierOnly ? (out.special ? null : 'Nobody in this party has a special move to break its barriers.') : !kinds.length ? 'This party has no way to answer its charged move (no guard, soak or stun, and nobody who resists it).' : kinds.length === 1 && (kinds[0] === 'stun' || kinds[0] === 'soak') ? 'This party’s only answer is a ' + kinds[0] + ', which does not always land. A guard is the surest answer.' : null;
    return Object.assign(out, { kinds, warn, barrierWarn: q && q.barrier && !out.special ? 'Nobody in this party has a special move for its barriers.' : null });
  };

  /* ================================================================ the counter tracker (Tactical Trial and rematch records) */
  // Runs on the battle's own events. One charge = from its 'charge' event to the hit it lands (or the guardian falling).
  E.trackNew = (b) => ({ cur: null, ok: 0, un: 0, kinds: {}, stage: {}, raised: 0, broke: 0, plain: 0, missed: [] });
  E.track = function (b, action, ev, pre) {
    const t = b.t21; if (!t) return;
    for (const x of ev) {
      if (x.t === 'charge' && x.who === 'e') t.cur = { stage: (b.enemy && b.enemy.stage) || 1, ans: null, sw: false, move: x.move, name: x.abName };
      else if (x.t === 'switch' && t.cur) t.cur.sw = true;
      else if (x.t === 'hold' && x.who === 'e' && t.cur) t.cur.ans = t.cur.ans || 'soak';
      else if (x.t === 'stunned' && x.who === 'e' && t.cur && pre.charging) t.cur.ans = t.cur.ans || 'stun';
      else if (x.t === 'barrier' && x.who === 'e') t.raised++;
      else if (x.t === 'shieldHit' && x.who === 'e' && x.broke) { if (x.special) t.broke++; else t.plain++; }
      else if (x.t === 'hit' && x.who === 'p' && x.big) {
        const c = t.cur || { stage: (b.enemy && b.enemy.stage) || 1, ans: null, sw: false, name: '' };
        const ans = x.guarded ? 'guard' : c.ans || (c.sw && x.eff === 'weak' ? 'switch' : null);
        if (ans) { t.ok++; t.kinds[ans] = (t.kinds[ans] | 0) + 1; t.stage[c.stage] = (t.stage[c.stage] | 0) + 1; }
        else { t.un++; t.missed.push(c.name || (D.ABILITIES[x.abil] || {}).name || 'its charged move'); }
        t.cur = null;
      } else if (x.t === 'faint' && x.who === 'e') t.cur = null; // defeated while charging: no answer
    }
  };
  // the verdict for one guardian battle (won or not)
  E.tacVerdict = function (id, t, won) {
    const q = E.tacReq(id); if (!q || !t) return { met: false, why: 'none' };
    if (t.un > 0) return { met: false, why: 'unanswered', move: t.missed[0] };
    if (!won) return { met: false, why: 'defeat' };
    if (q.barrier && (t.raised < 1 || t.broke < t.raised)) return { met: false, why: t.raised < 1 ? 'nobarrier' : 'plainbreak' };
    if (q.stages) { for (let i = 1; i <= q.stages; i++) if (!(t.stage[i] > 0)) return { met: false, why: 'stage', stage: i }; }
    if (t.ok < q.answers) return { met: false, why: 'fellEarly', got: t.ok, need: q.answers };
    return { met: true };
  };
  const act0 = B.act;
  B.act = function (b, action) {
    if (!b || !b.t21) return act0.apply(this, arguments);
    const pre = { charging: !!(b.enemy && b.enemy.charging) }, ev = act0.apply(this, arguments);
    try { E.track(b, action, ev, pre); } catch (e) { /* tracking must never break a battle */ }
    // a Tactical attempt is over the moment a charged move lands unanswered (shown on the battle screen at once)
    const run = b.e21run; if (run && run.t === 'tactic' && run.ok && b.t21.un > 0) { run.ok = false; run.why = 'unanswered'; run.move = b.t21.missed[0]; }
    return ev;
  };

  /* ================================================================ starting, tracking and ending an attempt */
  E.why = {
    locked: 'Advanced trials open once the main story is complete.', uncleared: 'Clear this dungeon first.', busy: 'Finish or leave the run in progress first.',
    party: 'Choose at least one Amina.', duo: 'The Duo Trial allows two Aminas at most.', unknown: 'That trial does not exist.',
    defeat: 'The party was defeated, which ends the attempt.', left: 'The party left the dungeon, which ends the attempt.',
    interrupted: 'A battle was interrupted (the game closed mid-fight), so this attempt no longer counts. Restart it to try again.',
    unanswered: 'A charged move landed unanswered.', fellEarly: 'The guardian fell before its charged move was answered.',
    nobarrier: 'The guardian fell before raising a barrier to break.', plainbreak: 'A barrier was broken without a special move.',
    stage: 'One of the Keys’ charged moves was never answered.', changed: 'The party changed during the attempt.',
  };
  E.whyText = (x) => { if (!x) return ''; const base = E.why[x.why] || 'The attempt ended.'; return x.why === 'unanswered' && x.move ? x.move + ' landed unanswered.' : x.why === 'fellEarly' && x.got != null ? (x.got ? 'The guardian fell after ' + x.got + ' answer' + (x.got === 1 ? '' : 's') + ' (' + x.need + ' needed).' : 'The guardian fell before its charged move landed, so nothing was answered. It opens ready: answer the charged move on your first turn (guard, or switch to a resister), then strike.') : x.why === 'stage' && x.stage ? (x.stage === 1 ? 'The Light Key' : 'The Shadow Key') + '’s charged move was never answered.' : base; };
  E.canStart = function (st, id, t, uids) {
    if (!E.open(st)) return { ok: false, reason: 'locked', text: E.why.locked };
    if (!T[t]) return { ok: false, reason: 'unknown', text: E.why.unknown };
    if (!D.DUNGEONS[id] || !R.dungeonCleared(st, id)) return { ok: false, reason: 'uncleared', text: E.why.uncleared };
    if (st.run) return { ok: false, reason: 'busy', text: E.why.busy };
    const raw = (uids || []).filter((u, i, a) => R.inst(st, u) && a.indexOf(u) === i);
    if (!raw.length) return { ok: false, reason: 'party', text: E.why.party };
    if (t === 'duo' && raw.length > 2) return { ok: false, reason: 'duo', text: E.why.duo };
    return { ok: true, uids: raw.slice(0, 3) };
  };
  E.start = function (st, id, t, uids) {
    const c = E.canStart(st, id, t, uids); if (!c.ok) return c;
    const r = R.startRun(st, id, c.uids, { from: T[t].from }); if (!r || !r.ok) return Object.assign({ ok: false }, r || {});
    st.run.e21 = { t, ok: true, why: null, won: [], uids: st.run.uids.slice(), at: now(), live: null };
    const e = E.rec(st); e.tries[id] = e.tries[id] || {}; e.tries[id][t] = (e.tries[id][t] | 0) + 1;
    R.emit('trialStart', { d: id, t });
    return { ok: true, battle: r.battle };
  };
  E.status = function (st, id) {
    const open = E.open(st) && R.dungeonCleared(st, id), run = st.run && st.run.d === id && st.run.e21 ? st.run.e21 : null;
    return { open, sl: E.slFor(id), run: run ? { t: run.t, ok: run.ok, why: run.why, text: run.ok ? null : E.whyText(run), won: run.won.length } : null,
      list: D.E21.order.map((k) => ({ k, name: T[k].name, desc: k === 'tactic' ? E.tacText(id) : T[k].desc, done: E.done(st, id, k), tries: ((st.e21 && st.e21.tries[id]) || {})[k] | 0 })) };
  };
  // a run in progress: what the battle screen shows
  E.live = function (st) {
    const run = st && st.run && st.run.e21; if (!run) return null; const t = T[run.t]; if (!t) return null;
    return { t: run.t, name: t.name, ok: run.ok, text: run.ok ? (run.t === 'duo' ? 'Two Aminas at most · ' + run.won.length + ' of 10 won' : run.t === 'endure' ? 'No after-battle mending · ' + run.won.length + ' of 10 won' : 'Answer the guardian') : E.whyText(run) };
  };

  // battle start: the attempt notes the battle it is fighting (cleared when it resolves). A save taken mid-fight and
  // reloaded therefore shows an interrupted battle, and the attempt is void (see the repair).
  const cb0 = R.createBattle;
  R.createBattle = function (st) {
    const b = cb0.apply(this, arguments), run = st && st.run, e = run && run.e21;
    if (e && b) { e.live = run.battle; b.e21run = e; if (D.DUNGEONS[run.d].battles[run.battle].boss) b.t21 = E.trackNew(b); }
    return b;
  };
  // the gentler taper: only for level-60 Aminas (whose ordinary XP is discarded anyway), only while paying a trial or
  // rematch battle, so ordinary levelling below 60 is unchanged everywhere
  let fullRate = false;
  const xs0 = R.xpScale;
  R.xpScale = function (memberLv, foeLv) { const k = xs0.apply(this, arguments); return fullRate && memberLv >= D.MAX_LEVEL ? Math.max(k, D.E21.taperFloor || 0) : k; };
  E._withFull = (f) => { const was = fullRate; fullRate = true; try { return f(); } finally { fullRate = was; } };

  const rb0 = R.resolveBattle;
  R.resolveBattle = function (st, b) {
    const run = st && st.run, e = run && run.e21;
    if (!e || !b || !b.over) return rb0.apply(this, arguments);
    const id = run.d, idx = run.battle, d = D.DUNGEONS[id], spec = d.battles[idx];
    const party = (b.party || []).map((f) => ({ uid: f.uid, hp: f.hp }));
    const tac = spec.boss && b.t21 ? E.tacVerdict(id, b.t21, b.result === 'win') : null;
    e.live = null;
    const out = E._withFull(() => rb0.apply(this, arguments));
    if (!out || out.invalid) return out;
    const ex = { t: e.t, name: T[e.t].name, d: id };
    if (!out.win) { e.ok = false; e.why = e.why || 'defeat'; ex.failed = true; ex.text = E.whyText(e); out.e21 = ex; R.emit('trialEnd', { d: id, t: e.t, ok: false }); return out; }
    if (e.won.indexOf(idx) < 0) e.won.push(idx);
    if (e.t === 'endure' && st.run && st.run === run) {
      // no after-battle mending: health as the battle ended it (a fainted Amina gets up at 20%), plus a spring
      party.forEach((p) => { const inst = R.inst(st, p.uid); if (!inst) return; const mx = R.statsWithGear(st, inst).hp; let v = p.hp > 0 ? p.hp : Math.round(mx * 0.2); if (out.sectionDone) v += Math.round(mx * 0.5); run.hp[p.uid] = Math.max(1, Math.min(mx, v)); });
      ex.noMend = true;
    }
    if (e.t === 'tactic' && spec.boss) { ex.tac = { ok: b.t21 ? b.t21.ok : 0, un: b.t21 ? b.t21.un : 0, kinds: b.t21 ? Object.assign({}, b.t21.kinds) : {} }; if (e.ok && tac && !tac.met) { e.ok = false; Object.assign(e, { why: tac.why, move: tac.move, got: tac.got, stage: tac.stage }); } }
    const finished = e.t === 'tactic' ? spec.boss : out.cleared;
    if (finished) {
      const need = e.t === 'tactic' ? [d.battles.length - 1] : d.battles.map((_, i) => i);
      const same = e.uids.length === run.uids.length && run.uids.every((u) => e.uids.indexOf(u) >= 0) && !(e.t === 'duo' && run.uids.length > 2);
      if (!same && e.ok) { e.ok = false; e.why = 'changed'; }
      const met = e.ok && need.every((i) => e.won.indexOf(i) >= 0) && (e.t !== 'tactic' || (tac && tac.met)) && (e.t === 'tactic' || (run.start | 0) === 0);
      ex.met = met; ex.text = met ? null : E.whyText(e);
      if (met) Object.assign(ex, E.complete(st, id, e.t));
      if (st.run === run) st.run = null; // a Tactical attempt ends at the guardian (battle 10 is the last anyway)
      R.emit('trialEnd', { d: id, t: e.t, ok: met });
    } else if (!e.ok) { ex.failed = true; ex.text = E.whyText(e); }
    out.e21 = ex;
    return out;
  };
  // one-time reward for a trial: Starlight by island, once per dungeon and trial; titles when a set is complete
  E.complete = function (st, id, t) {
    const e = E.rec(st); e.done[id] = e.done[id] || {}; const fresh = !e.done[id][t];
    let sl = 0; if (fresh) { e.done[id][t] = now(); sl = E.paySl(st, E.slFor(id), 'trial:' + id + ':' + t); log(e, { k: 'trial', d: id, t, sl }); }
    const titles = E.awardTitles(st);
    if (fresh) R.emit('trialDone', { d: id, t, sl });
    return { fresh, sl, titles };
  };
  E.awardTitles = function (st) { const e = E.rec(st), got = []; Object.keys(D.E21.titles).forEach((k) => { if (!e.titles[k] && D.E21.titles[k].need(st)) { e.titles[k] = now(); got.push(k); R.emit('titleEarned', { id: k }); } }); return got; };
  const ab0 = R.abandonRun;
  R.abandonRun = function (st) { const e = st && st.run && st.run.e21; if (e) { e.ok = false; e.why = e.why || 'left'; R.emit('trialEnd', { d: st.run.d, t: e.t, ok: false, left: true }); } return ab0.apply(this, arguments); };
  // restart: leave the current attempt and begin the same trial again with the same party
  E.restart = function (st) {
    const run = st.run, e = run && run.e21; if (!e) return { ok: false, reason: 'none' };
    const id = run.d, t = e.t, uids = e.uids.slice(); R.abandonRun(st); return E.start(st, id, t, uids);
  };

  /* ================================================================ Island Boss rematches */
  E.rmDef = (key) => D.E21.rematch.find((x) => x.key === key) || null;
  E.rmRec = (st, key) => { const r = st && st.e21 && st.e21.rm && st.e21.rm[key]; return { w: (r && r.w) | 0, l: (r && r.l) | 0, best: (r && r.best) || null, duo: !!(r && r.duo), first: (r && r.first) || null }; };
  E.rmOpen = (st, key) => { const x = E.rmDef(key); return !!(x && E.open(st) && R.dungeonCleared(st, x.d) && R.islandBossDefeated(st, x.island)); };
  E.rmList = (st) => D.E21.rematch.map((x) => { const d = D.DUNGEONS[x.d], sp = E.bossSpec(x.d);
    return { key: x.key, d: x.d, island: x.island, name: sp.title, sp: sp.stages ? sp.stages[0].sp : sp.sp, lv: sp.lv, rec: d.recommended, tip: x.tip, sl: x.sl, open: E.rmOpen(st, x.key), record: E.rmRec(st, x.key), env: sp.env || d.env,
      moves: (sp.stages ? sp.stages.map((s) => s.move) : [sp.move]).filter(Boolean).map((m) => D.ABILITIES[m].name), mech: sp.stages ? 'staged' : sp.mech ? sp.mech.type : null }; });
  E.rmCreate = function (st, key, uids, rng) {
    const x = E.rmDef(key); if (!x) return { ok: false, reason: 'unknown' };
    if (!E.rmOpen(st, key)) return { ok: false, reason: 'locked', text: E.why.locked };
    if (st.run) return { ok: false, reason: 'busy', text: E.why.busy };
    uids = (uids || []).filter((u, i, a) => R.inst(st, u) && a.indexOf(u) === i).slice(0, 3); if (!uids.length) return { ok: false, reason: 'party', text: E.why.party };
    const spec = E.bossSpec(x.d), party = uids.map((u) => R.partyFighter(st, R.inst(st, u)));
    R.specSpecies(spec).forEach((sp) => { st.seen[sp] = true; });
    const b = B.create(party, R.foesFromSpec(spec), { rng: rng || R.rng });
    b.rm21 = { key, uids: uids.slice(), lv: spec.lv, resolved: false }; b.t21 = E.trackNew(b);
    const e = E.rec(st); const r = (e.rm[key] = e.rm[key] || {}); r.tries = (r.tries | 0) + 1;
    return { ok: true, b };
  };
  E.rm = {};
  // resolved once per battle; only a finished battle pays (leaving mid-fight pays nothing and records nothing more)
  E.rm.resolve = function (st, b) {
    if (!b || !b.rm21 || !b.over || b.rm21.resolved) return { invalid: true };
    b.rm21.resolved = true;
    const x = E.rmDef(b.rm21.key), e = E.rec(st), r = (e.rm[x.key] = e.rm[x.key] || {}), spec = E.bossSpec(x.d), lv = b.rm21.lv;
    const out = { rematch: x.key, name: spec.title, win: b.result === 'win', xp: [], gold: 0, food: 0, sl: 0, first: false, record: null, tac: b.t21 ? { ok: b.t21.ok, un: b.t21.un, kinds: Object.assign({}, b.t21.kinds) } : null };
    if (!out.win) { r.l = (r.l | 0) + 1; st.stats.losses++; R.emit('rematchEnd', { key: x.key, win: false }); return out; }
    r.w = (r.w | 0) + 1; st.stats.wins++;
    const baseXp = Math.round((20 + lv * 6) * 1.5);
    E._withFull(() => b.party.forEach((f) => { const inst = R.inst(st, f.uid); if (!inst) return; const alive = f.hp > 0, k = R.xpScale(inst.lv, lv);
      const g = R.addXp(st, inst, Math.round((alive ? baseXp : Math.round(baseXp / 2)) * k));
      out.xp.push({ uid: f.uid, sp: inst.sp, gained: g.gained, capped: !!g.capped, levels: g.levels || [], evolved: g.evolved, evoReady: g.evoReady, alive, scaled: k < 1 ? k : null, gap: k < 1 ? inst.lv - lv : 0 }); }));
    out.gold = 10 + lv * 3 + 20; out.food = 10; R.addRes(st, { gold: out.gold, food: out.food });
    const hpL = b.party.reduce((n, f) => n + Math.max(0, f.hp), 0) / Math.max(1, b.party.reduce((n, f) => n + f.hpMax, 0));
    const now1 = { turns: b.turn | 0, hp: Math.round(hpL * 100), n: b.party.length, faints: b.party.filter((f) => f.hp <= 0).length };
    const best = r.best; if (!best || now1.turns < best.turns || (now1.turns === best.turns && now1.hp > best.hp)) { r.best = now1; out.record = 'best'; }
    if (b.party.length <= 2) r.duo = true;
    if (!r.first) { r.first = now(); out.first = true; out.sl = E.paySl(st, x.sl, 'rematch:' + x.key); log(e, { k: 'rematch', key: x.key, sl: out.sl }); }
    out.titles = E.awardTitles(st); out.now = now1; out.best = r.best;
    R.emit('rematchEnd', { key: x.key, win: true, first: out.first });
    return out;
  };
  if (M._wrapPay) M._wrapPay(E.rm, 'resolve');

  /* ================================================================ award titles in the profile (21A titles stay as they are) */
  E.ownsTitle = (st, id) => !!(st && st.e21 && st.e21.titles && st.e21.titles[id] && D.E21.titles[id]);
  const setT0 = M.setTitle, title0 = M.title;
  M.setTitle = function (st, id) {
    if (id && D.E21.titles[id]) { if (!E.ownsTitle(st, id)) return { ok: false, reason: 'notOwned' }; E.rec(st).title = id; if (st.m21) st.m21.title = null; return { ok: true }; }
    if (st.e21) st.e21.title = null; return setT0.apply(this, arguments);
  };
  M.title = function (st) { const t = st && st.e21 && st.e21.title; if (t && E.ownsTitle(st, t)) return Object.assign({ id: t, cat: 'title', award: true }, D.E21.titles[t]); return title0.apply(this, arguments); };

  /* ================================================================ achievements (added; none replaced) */
  const best = (st) => M.bestRank(st), stars = (st) => (st.aminas || []).reduce((n, a) => n + M.of(a).s, 0);
  const shopOwned = (st) => Object.keys(D.COSMETICS).filter((k) => M.owns(st, k)).length;
  if (D.ACHIEVEMENTS && R.Ach) D.ACHIEVEMENTS.push(
    { id: 'e21_bonded', name: 'Bonded', desc: 'Reach Mastery rank 5 with any Amina.', goal: 5, cur: best, icon: 'spark', e21: true },
    { id: 'e21_star', name: 'First Star', desc: 'Earn a Resonance Star (beyond Mastery rank 20).', goal: 1, cur: stars, icon: 'star', e21: true },
    { id: 'e21_stars10', name: 'Constellation', desc: 'Earn 10 Resonance Stars across your Aminas.', goal: 10, cur: stars, icon: 'star', e21: true },
    { id: 'e21_ascend3', name: 'Three Ascendants', desc: 'Three Aminas at Mastery rank 20.', goal: 3, cur: (st) => (st.aminas || []).filter((a) => M.of(a).r >= D.M21.ranks).length, icon: 'crown', e21: true },
    { id: 'e21_wardrobe', name: 'Every Light', desc: 'Own all ' + Object.keys(D.COSMETICS).length + ' Starlight shop cosmetics.', goal: Object.keys(D.COSMETICS).length, cur: shopOwned, icon: 'gem', e21: true },
    { id: 'e21_codex', name: 'The Whole Codex', desc: 'Befriend every species that can be found.', goal: 1, cur: (st) => { const c = R.Codex && R.Codex.counts(st); return c && c.total && c.species >= c.total ? 1 : 0; }, icon: 'book', e21: true },
    { id: 'e21_lines', name: 'Every Family', desc: 'Complete every evolution line in the Codex.', goal: 1, cur: (st) => { const c = R.Codex && R.Codex.counts(st); return c && c.linesTotal && c.lines >= c.linesTotal ? 1 : 0; }, icon: 'paw', e21: true },
    { id: 'e21_trial1', name: 'Beyond the Door', desc: 'Complete an advanced trial.', goal: 1, cur: (st) => E.count(st), icon: 'gate', e21: true },
    { id: 'e21_trial30', name: 'Seasoned Challenger', desc: 'Complete 30 advanced trials.', goal: 30, cur: (st) => E.count(st), icon: 'gate', e21: true },
    { id: 'e21_trial120', name: 'Every Trial', desc: 'Complete all 120 advanced trials.', goal: 120, cur: (st) => E.count(st), icon: 'crown', e21: true },
    { id: 'e21_rm1', name: 'Old Rivals', desc: 'Win an Island Boss rematch.', goal: 1, cur: (st) => D.E21.rematch.filter((x) => E.rmRec(st, x.key).w > 0).length, icon: 'boss', e21: true },
    { id: 'e21_rm4', name: 'Undaunted', desc: 'Win a rematch against all four Island Bosses.', goal: 4, cur: (st) => D.E21.rematch.filter((x) => E.rmRec(st, x.key).w > 0).length, icon: 'boss', e21: true },
    { id: 'e21_keys2', name: 'Two Against Two', desc: 'Win The Two Keys rematch with two Aminas or fewer.', goal: 1, cur: (st) => (E.rmRec(st, 'c_threshold').duo ? 1 : 0), icon: 'gate', e21: true });

  /* ================================================================ save repair */
  // Runs on every load and import, after the 21A repair. It grants nothing: it keeps the record's shape, drops entries
  // for dungeons or trials that do not exist, removes titles whose condition is not met, and voids a trial attempt that
  // was interrupted mid-battle or is otherwise impossible (the run itself continues as an ordinary replay).
  E.repair = function (st) {
    if (!st) return;
    const elig = M.eligible(st);
    if (st.e21 != null) {
      if (!elig || typeof st.e21 !== 'object') delete st.e21;
      else { const e = E.rec(st);
        Object.keys(e.done).forEach((id) => { const x = e.done[id]; if (!D.DUNGEONS[id] || IDS().indexOf(id) < 0 || !x || typeof x !== 'object') { delete e.done[id]; return; } Object.keys(x).forEach((k) => { if (!T[k] || !x[k]) delete x[k]; else x[k] = +x[k] || 1; }); });
        Object.keys(e.tries).forEach((id) => { if (!D.DUNGEONS[id] || typeof e.tries[id] !== 'object') delete e.tries[id]; });
        Object.keys(e.rm).forEach((k) => { const r = e.rm[k]; if (!E.rmDef(k) || !r || typeof r !== 'object') { delete e.rm[k]; return; } r.w = Math.max(0, r.w | 0); r.l = Math.max(0, r.l | 0); r.tries = Math.max(r.w + r.l, r.tries | 0); if (!r.w) { delete r.first; delete r.best; delete r.duo; } });
        Object.keys(e.titles).forEach((k) => { if (!D.E21.titles[k] || !D.E21.titles[k].need(st)) delete e.titles[k]; });
        if (e.title && !E.ownsTitle(st, e.title)) e.title = null;
        e.sl = Math.min(e.sl, E.totalSl());
      }
    }
    const run = st.run, x = run && run.e21;
    if (x) {
      if (!elig || typeof x !== 'object' || !T[x.t]) delete run.e21;
      else {
        x.won = Array.isArray(x.won) ? x.won.filter((i, k, a) => i >= 0 && i < 10 && a.indexOf(i) === k && i < run.battle) : [];
        x.uids = Array.isArray(x.uids) ? x.uids : run.uids.slice();
        if (x.live != null) { x.live = null; if (x.ok) { x.ok = false; x.why = 'interrupted'; } }
        if (x.ok && (x.uids.length !== run.uids.length || !run.uids.every((u) => x.uids.indexOf(u) >= 0) || (x.t === 'duo' && run.uids.length > 2))) { x.ok = false; x.why = 'changed'; }
        if (x.ok && x.t !== 'tactic' && (run.start | 0) !== 0) { x.ok = false; x.why = 'changed'; }
      }
    }
  };
  if (A.State && A.State.sanitize) { const san0 = A.State.sanitize; A.State.sanitize = function (st) { const r = san0.apply(this, arguments); try { E.repair(st); } catch (e) { /* a repair must never block loading */ } return r; }; }
})(typeof window !== 'undefined' ? window : globalThis);
