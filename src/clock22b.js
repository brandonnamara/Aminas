/* Aminas — Phase 22B: the device clock, offline.
   The game is fully local, so every timer (egg incubation, building and clearing work, habitat production, the Moon
   Shrine's daily moonlight, daily tasks, the daily gem exchange, seasonal events) follows the device clock. Existing
   protections are kept: daily tasks and the Moon Shrine's day never go backwards, habitat storage caps what any wait
   can pay, eggs are never further away than the longest incubation.
   Added here: the save remembers the latest time it has seen (st.clock.hw). If the device clock is later found
   behind it, the game's clock (R.now) holds at that time instead of going back, so turning the clock forward, taking
   what that pays, then turning it back cannot pay again from the earlier moment; timers simply wait until real time
   catches up. Time-zone and daylight-saving changes do not move this clock at all (it counts milliseconds since
   1970, the same everywhere), so they are never held back. A device clock more than 72 hours behind is taken as a
   real correction (a phone that had the wrong date) rather than held for days: the game then follows the device
   again and notes the correction. Moving the clock forward cannot be detected without a server; nothing here claims
   to prevent it. */
(function (root) {
  'use strict';
  const A = root.A, R = A.Rules, S = A.State; if (!R || !S) return;
  const HOLD = 72 * 3600e3;
  const C = (A.Clock = { HOLD, held: 0, corrections: 0 });
  const rec = (st) => { if (!st) return null; if (!st.clock || typeof st.clock !== 'object') st.clock = { hw: 0, back: 0, fixed: 0 }; return st.clock; };
  C.device = () => Date.now();
  // the game's time: the device's, held at the latest time this save has seen when the device is behind it
  // the latest time seen this session is kept beside the save (C.mem) and written into it when it is saved, so reading
  // the clock never changes the game's state
  C.mem = 0;
  C.now = function () {
    const t = C.device(), st = S.state; if (!st) return t;
    const c = st.clock && typeof st.clock === 'object' ? st.clock : null, hw = Math.max(c && c.hw > 0 ? c.hw : 0, C.mem);
    if (!(hw > 0) || t >= hw) { C.mem = t; C.held = 0; return t; }
    if (hw - t > HOLD) { const k = rec(st); k.hw = t; C.mem = t; k.fixed = (k.fixed | 0) + 1; C.corrections++; C.held = 0; return t; }   // a real correction
    if (!C.held) { const k = rec(st); k.back = (k.back | 0) + 1; }
    C.held = hw - t; return hw;
  };
  C.note = function () { const c = rec(S.state); if (!c) return; c.hw = Math.max(c.hw > 0 ? c.hw : 0, C.mem, C.held ? 0 : C.device()); };
  // R.now is the rules' clock (tests replace it to travel in time; they keep doing so)
  R.now = () => C.now();
  const save0 = S.save; S.save = function () { C.note(); return save0.apply(this, arguments); };
  // when a save is loaded, its latest time is kept; a save from before 22B starts from its last-saved time
  const load0 = S.load; S.load = function () { C.mem = 0; C.held = 0; const r = load0.apply(this, arguments); const st = S.state, c = rec(st); if (st && !(c.hw > 0) && st.lastSaved > 0) c.hw = Math.min(st.lastSaved, Date.now() + HOLD); return r; };
  // the Settings line, only while the clock is held back
  const UI = A.UI; if (!UI || !UI.settings) return;
  const s0 = UI.settings; UI.settings = function () { const ov = s0.apply(this, arguments);
    if (ov && C.held > 60000 && !ov.querySelector('.ck22')) { const sec = [...ov.querySelectorAll('.section-t')].find((x) => /Your save/.test(x.textContent));
      const h = Math.ceil(C.held / 3600e3); if (sec) sec.insertAdjacentHTML('beforebegin', '<p class="muted ck22" style="font-size:.78rem">This device\'s clock is about ' + h + ' hour' + (h === 1 ? '' : 's') + ' behind the last time the game saw. Timers wait until the clock catches up; nothing is lost.</p>'); }
    return ov; };
})(typeof window !== 'undefined' ? window : globalThis);
