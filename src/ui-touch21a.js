/* Aminas — Phase 21A: comfortable tap areas without changing how anything looks.
   Most controls are cut-crystal shapes (clip-path) or clip their own sweep of light (overflow: hidden), and a browser
   never hit-tests outside a clip, so the usual invisible-margin trick (20D's .chipbtn::before) cannot work for them.
   Instead a tap that lands just outside a control is given to it, as mobile toolkits do ("touch slop"):
   - every control in the active layer (the top sheet or scene, or the HUD when none is open) has an effective area
     grown towards 44 × 44 CSS px, never further than half the gap to its nearest neighbour in that direction, so two
     areas never overlap;
   - a tap that hits a control directly always goes to it; only a tap on nothing tappable is redirected, to the one
     control whose effective area contains it;
   - taps on the island itself (buildings, Aminas, the ground) are never taken by HUD controls further than 8 px away.
   UI.tapAreas() returns the areas, for the tests and the developer panel.
   Phase 21B: purchases, confirmations, spending, releasing, resets, leaving and restarting need a direct hit (UI.tapRisky).
   Phase 21C: a control less than half visible (under a scrolling list's edge) is not given redirected taps either. */
(function (root) {
  'use strict';
  const A = root.A, UI = A && A.UI; if (!UI || typeof document === 'undefined') return;
  const TARGET = 44, WORLD_SLOP = 8;
  const SEL = 'button, [data-act], a[href], input[type="checkbox"], input[type="range"], select, [role="tab"]';
  const visible = (e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05 && cs.pointerEvents !== 'none'; };
  // the layer taps belong to: a story scene, else the topmost sheet, else the HUD (body, outside sheets and scenes)
  const layer = () => { const sc = document.querySelector('.scene'); if (sc) return sc; const ov = [...document.querySelectorAll('#modal-root .overlay')].filter((o) => !o.hidden && visible(o)); return ov[ov.length - 1] || document.body; };
  const controls = (rootEl) => [...rootEl.querySelectorAll(SEL)].filter((e) => !e.disabled && !e.closest('[hidden]') && !(rootEl === document.body && e.closest('.overlay, .scene, #modal-root')) && !e.matches('input[type="text"], textarea') && visible(e))
    .filter((e) => !e.parentElement || !e.parentElement.closest(SEL)); // a control inside a control: the outer one counts
  // a control scrolled out of its list is not tappable where it is drawn, so it gets no area
  // and one partly scrolled under a sheet's edge counts only where it can be seen (its box is clipped to the list)
  const clipOf = (e) => { let c = { left: 0, top: 0, right: innerWidth, bottom: innerHeight }; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p);
    if (/(auto|scroll|hidden)/.test(cs.overflowY + cs.overflowX)) { const q = p.getBoundingClientRect(); c = { left: Math.max(c.left, q.left), top: Math.max(c.top, q.top), right: Math.min(c.right, q.right), bottom: Math.min(c.bottom, q.bottom) }; } } return c; };
  const inView = (e, r) => { const c = clipOf(e), cx = r.left + r.width / 2, cy = r.top + r.height / 2; return cx >= c.left && cx <= c.right && cy >= c.top && cy <= c.bottom; };
  const clipped = (e, r) => { const c = clipOf(e); return { left: Math.max(r.left, c.left), top: Math.max(r.top, c.top), right: Math.min(r.right, c.right), bottom: Math.min(r.bottom, c.bottom), width: 0, height: 0, clip: c }; };
  // effective areas: each control grows towards 44 × 44; then any two areas that would overlap are cut back to meet
  // halfway across the gap between the two controls, so a point belongs to at most one area
  function areas(rootEl) {
    rootEl = rootEl || layer(); const W = innerWidth, H = innerHeight;
    const out = controls(rootEl).map((e) => ({ el: e, box: e.getBoundingClientRect() })).filter((a) => inView(a.el, a.box)).map((a) => {
      const cb = clipped(a.el, a.box); cb.width = cb.right - cb.left; cb.height = cb.bottom - cb.top; const c = cb.clip; a.full = a.box; a.box = cb;
      a.partial = cb.width * cb.height < 0.75 * a.full.width * a.full.height; // Phase 21C: a quarter or more hidden under a list's edge: direct hits only (one whose centre is hidden is not offered at all, above)
      const r = cb, gx = Math.max(0, (TARGET - a.full.width) / 2), gy = Math.max(0, (TARGET - a.full.height) / 2);
      return Object.assign(a, { left: Math.max(0, c.left, r.left - gx), right: Math.min(W, c.right, r.right + gx), top: Math.max(0, c.top, r.top - gy), bottom: Math.min(H, c.bottom, r.bottom + gy) }); });
    const over = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const a = out[i], b = out[j]; if (!over(a, b)) continue;
      const A_ = a.box, B_ = b.box, gapX = Math.max(B_.left - A_.right, A_.left - B_.right), gapY = Math.max(B_.top - A_.bottom, A_.top - B_.bottom);
      if (gapX < 0 && gapY < 0) { // the controls themselves overlap (a badge on a card): neither grows towards the other
        a.left = Math.max(a.left, A_.left); a.right = Math.min(a.right, A_.right); a.top = Math.max(a.top, A_.top); a.bottom = Math.min(a.bottom, A_.bottom);
        b.left = Math.max(b.left, B_.left); b.right = Math.min(b.right, B_.right); b.top = Math.max(b.top, B_.top); b.bottom = Math.min(b.bottom, B_.bottom); continue; }
      if (gapX >= gapY) { const m = A_.right <= B_.left ? (A_.right + B_.left) / 2 : (B_.right + A_.left) / 2; if (A_.right <= B_.left) { a.right = Math.min(a.right, m); b.left = Math.max(b.left, m); } else { b.right = Math.min(b.right, m); a.left = Math.max(a.left, m); } }
      else { const m = A_.bottom <= B_.top ? (A_.bottom + B_.top) / 2 : (B_.bottom + A_.top) / 2; if (A_.bottom <= B_.top) { a.bottom = Math.min(a.bottom, m); b.top = Math.max(b.top, m); } else { b.bottom = Math.min(b.bottom, m); a.top = Math.max(a.top, m); } } }
    out.forEach((a) => { a.w = a.right - a.left; a.h = a.bottom - a.top; });
    return out;
  }
  UI.tapAreas = areas;
  // Phase 21B: controls that spend, buy, destroy, confirm or leave are never reached by a redirected tap, only by a
  // direct hit on the control itself (they still take part in the areas above, so no neighbour grows into them)
  const RISKY = '#cf-yes, #m21-yes, #o16-yes, #sf-yes, #sf-undo-yes, .danger, ' + ['m21Buy', 'fBuy', 'fConfirm', 'fCraft', 'fMerge', 'gxConfirm', 'evoGo', 'hHatchNow', 'hUpgrade', 'hbConfirm', 'bmConfirm', 'upgrade', 'restore', 'removeObs', 'releaseAsk', 'resetAsk', 't20dRestore', 'dropRun', 'e21Restart', 'bRetreat', 'raidAttack', 'defRaid', 'claim', 'cxClaim', 'dClaim'].map((k) => '[data-act="' + k + '"]').join(', ');
  UI.tapRisky = (el) => !!(el && el.matches && el.matches(RISKY));
  const tappable = (t) => !!(t && t.closest && t.closest(SEL));
  document.addEventListener('click', (ev) => {
    if (!ev.isTrusted || ev.defaultPrevented || tappable(ev.target)) return; // a direct hit always wins
    const x = ev.clientX, y = ev.clientY; if (x == null || (x === 0 && y === 0)) return;
    const L = layer(), world = L === document.body && ev.target && ev.target.closest && ev.target.closest('#world, #iso, .world, canvas');
    const hit = areas(L).filter((a) => x >= a.left && x <= a.right && y >= a.top && y <= a.bottom)
      .filter((a) => !world || (x >= a.box.left - WORLD_SLOP && x <= a.box.right + WORLD_SLOP && y >= a.box.top - WORLD_SLOP && y <= a.box.bottom + WORLD_SLOP));
    if (hit.length !== 1 || UI.tapRisky(hit[0].el) || hit[0].partial) return; // Phase 21C: nor to a control mostly hidden under a list's edge (scroll it into view, or tap what shows) // none, more than one (never by construction), or a control that needs a direct hit
    ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
    UI.lastSlop = { at: Date.now(), act: hit[0].el.dataset.act || hit[0].el.id || hit[0].el.className };
    hit[0].el.click();
  }, true);
})(typeof window !== 'undefined' ? window : globalThis);
