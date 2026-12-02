// Phase 23B frame-drop helpers, injected into the live testing page in real Chrome (same script before and after).
window.__D = (() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const loaf = []; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => loaf.push({ t: e.startTime, d: e.duration, b: e.blockingDuration || 0, s: (e.scripts || []).map((x) => ({ d: Math.round(x.duration), f: (x.sourceFunctionName || '') + '@' + String(x.sourceURL || '').split('/').pop() + ':' + (x.invoker || '') })).sort((a, b) => b.d - a.d).slice(0, 3) }))).observe({ type: 'long-animation-frame', buffered: false }); } catch (e) {}
  // frames and long animation frames (>50 ms, main thread) during fn()
  const window_ = async (fn, after) => { const ts = [], t0 = performance.now(); let on = true; const f = (t) => { ts.push(t); if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); const n0 = loaf.length;
    const r = await fn(); await sleep(after || 1000); on = false; const d = ts.slice(1).map((x, i) => x - ts[i]).sort((a, b) => a - b), L = loaf.slice(n0);
    return { ms: Math.round(performance.now() - t0), frames: ts.length, fps: +((ts.length - 1) / ((ts[ts.length - 1] - ts[0]) / 1000)).toFixed(1), p95: +(d[Math.floor(d.length * 0.95)] || 0).toFixed(1), worst: +(d[d.length - 1] || 0).toFixed(1), over50: d.filter((x) => x > 50).length, longFrames: L.length, longMs: Math.round(L.reduce((a, x) => a + x.d, 0)), worstLong: L.sort((a, b) => b.d - a.d).slice(0, 3).map((x) => ({ d: Math.round(x.d), b: Math.round(x.b), s: x.s })), r }; };
  const islandReady = async () => { for (let i = 0; i < 240 && !(A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready()); i++) await sleep(250); };
  const battleReady = async () => { for (let i = 0; i < 240 && !(A.UI.screen === 'battle' && A.UI.B && A.UI.B.b && !A.UI.B.busy); i++) await sleep(100); };
  const tidy = () => { A.UI.closeAll(); A.UI.queue.length = 0; A.UI.busy = false; document.querySelectorAll('.toast,.dlg').forEach((x) => x.remove()); };
  const ids = {};
  return {
    setup() {
      A.Perf.reportSlow = () => {}; const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar = { made: true, name: 'Test', look: null };
      ['lumifern', 'cannonis', 'emberix', 'zeep'].forEach((k) => A.Rules.addAmina(s, k, 60));
      ['hollow', 'tidegate', 'moonshrine', 'hatchery', 'reliquarygate'].forEach((k) => { s.struct[k] = true; if (s.buildings[k]) Object.assign(s.buildings[k], { level: 1, state: 'built' }); });
      s.rank = 40; s.res.gold = 900000; s.res.food = 90000; const W = A.World;
      ['farm', 'hab_fire', 'hab_water'].forEach((t) => { const sp = W.findSpot(s, 'starter', t, 0); if (!sp) return; const r = W.buildNew(s, 'starter', t, sp[0], sp[1], 0); ids[t] = r.id || (r.building && r.building.id); });
      Object.values(s.buildings).forEach((b) => { if (b.state === 'constructing') { b.state = 'built'; b.level = Math.max(1, b.level); delete b.endAt; } });
      s.settings.sfx = s.settings.music = false; s.settings.quality = 'high'; s.settings.batterySaver = false; A.State.state = s; A.State.save(); return AMINAS_BUILD.id + ' ' + AMINAS_BUILD.channel + ' loaf:' + (typeof PerformanceLongAnimationFrameTiming !== 'undefined');
    },
    async island() { tidy(); A.UI.showIsland(true); await islandReady(); await sleep(2500); return 'ok'; },
    // the building models loaded again (from the browser's cache) and the island rebuilt, as after a quality change or first visit
    modelLoad: () => window_(async () => { ['hatchery', 'farm', 'hab_fire'].forEach((t) => A.ModelSlots.forget(t)); A.UI.showIsland(true); for (let i = 0; i < 200 && !['hatchery', 'farm', 'hab_fire'].every((t) => A.ModelSlots.status(t).state === 'ready'); i++) await sleep(50); return ['hatchery', 'farm', 'hab_fire'].map((t) => A.ModelSlots.status(t).url).join(' '); }, 1500),
    async battle(dungeon) { tidy(); const s = A.State.state; if (s.run) A.Rules.abandonRun(s); A.Rules.startRun(s, dungeon, s.aminas.slice(0, 3).map((a) => a.uid), {}); A.State.save();
      const enter = await window_(async () => { A.UI.nextEncounter(); for (let i = 0; i < 60 && !document.querySelector('#modal-root .overlay button'); i++) await sleep(100);
        const b = [...document.querySelectorAll('#modal-root .overlay button')].find((x) => /fight|begin|enter|battle/i.test(x.textContent) && !/back|leave/i.test(x.textContent)); if (b) b.click(); await battleReady(); return A.UI.screen; }, 1500);
      const leave = await window_(async () => { A.Rules.abandonRun(s); if (A.UI.B) { A.UI.B.over = true; A.UI.endBattleStage && A.UI.endBattleStage(); A.UI.B = null; } tidy(); A.UI.showIsland(true); await islandReady(); return A.UI.screen; }, 1500);
      return { enter, leave }; },
    async build() { tidy(); const out = {};
      out.catalogue = await window_(async () => { A.UI.enterBuild(); A.UI.catTab = 'habitat'; A.UI.catalog(); for (let i = 0; i < 100 && document.querySelector('.thumb3d.pend'); i++) await sleep(50); return document.querySelectorAll('.bcard').length; }, 800);
      A.UI.closeAll();
      out.selectFarm = await window_(async () => { A.UI.selectForMove(ids.farm); return !!A.UI.bm.ghost; }, 800);
      out.drag = await window_(async () => { const g = A.UI.bm.ghost, x0 = g.x, y0 = g.y; for (let i = 0; i < 60; i++) { A.UI.ghostTo(x0 + Math.round(Math.sin(i / 6) * 4), y0 + Math.round(Math.cos(i / 9) * 3)); await new Promise((r) => requestAnimationFrame(r)); } A.UI.ghostTo(x0, y0); return 60; }, 500);
      A.UI.exitBuild(); return out; },
    async pan(moveRes) { tidy(); if (A.Perf) A.Perf.moveRes = moveRes; document.dispatchEvent(new Event('visibilitychange')); await sleep(500);
      const c0 = A.UI.toWorld(innerWidth / 2, innerHeight / 2); let k = 0;
      const r = await window_(async () => { const t0 = performance.now(); while (performance.now() - t0 < 5000) { k++; A.UI.panTo(c0[0] + Math.sin(k / 8) * 140, c0[1] + Math.cos(k / 11) * 50); await new Promise((r) => requestAnimationFrame(r)); } return A.VoxIsland.moveRes ? A.VoxIsland.moveRes() : null; }, 600);
      r.rest = A.VoxIsland.moveRes ? A.VoxIsland.moveRes() : null; return r; },
    async cleanup() { A.State.save = () => false; const keys = Object.keys(localStorage); keys.forEach((k) => localStorage.removeItem(k)); for (const k of await caches.keys()) await caches.delete(k); const r = await navigator.serviceWorker.getRegistration(); if (r) await r.unregister(); return { removed: keys.length, caches: (await caches.keys()).length }; },
  };
})(); 'drop helpers ready: ' + AMINAS_BUILD.id;
