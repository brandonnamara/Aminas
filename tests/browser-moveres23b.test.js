// Phase 23B closeout real-browser test (Chromium + Playwright, software WebGL at 2x; NOT a phone): the moving resolution
// restores the full selected resolution after camera movement and after placing a building, without flicker (no
// resolution changes at rest, at most one down and one up per movement), without resource growth over repeated
// movements, and without changing touch coordinates; and the player's setting switches it off.
// Run: node tests/browser-moveres23b.test.js
const { chromium } = require('playwright'); const serve = require('./server');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('FAIL  ' + m); } };
const waitFn = (page, fn, arg, timeout) => page.waitForFunction(fn, arg, { timeout: timeout || 60000 }).then((h) => (h.dispose(), true));

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [], srv = await serve();
  const page = await (await browser.newContext({ viewport: { width: 560, height: 260 }, deviceScaleFactor: 2 })).newPage(); page.setDefaultTimeout(300000);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const ev = (fn, arg) => page.evaluate(fn, arg);
  await page.goto(srv.url); await waitFn(page, () => window.A && A.UI && A.UI.showIsland);
  const farm = await ev(() => { A.Perf.reportSlow = () => {}; A.Perf.autoSaver = false; const s = A.State.newGame(), W = A.World; s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar.made = true; s.settings.quality = 'high'; s.settings.sfx = s.settings.music = false;
    s.struct.hollow = true; s.buildings.hollow.state = 'built'; s.res.gold = 90000; A.Rules.addAmina(s, 'lumifern', 12); const sp = W.findSpot(s, 'starter', 'farm', 0); const r = W.buildNew(s, 'starter', 'farm', sp[0], sp[1], 0); const id = r.id || (r.building && r.building.id);
    Object.values(s.buildings).forEach((b) => { if (b.state === 'constructing') { b.state = 'built'; delete b.endAt; } }); A.Rules.drain(); A.State.state = s; A.State.save(); A.UI.showIsland(); return id; });
  await waitFn(page, () => document.querySelector('#world.vox') && A.ModelSlots.status('farm').state !== 'loading' && A.ModelSlots.status('hatchery').state !== 'loading', null, 120000);
  await ev(() => { A.UI.queue.length = 0; A.UI.busy = false; A.UI.closeAll(); document.querySelectorAll('.dlg,.toast').forEach((e) => e.remove()); });

  // every frame: the canvas width (the drawing-buffer resolution); a change of resolution shows as a change of width
  await ev(() => { const cv = document.querySelector('canvas.vox3d'); window.__w = []; const f = () => { window.__w.push([performance.now(), cv.width]); requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const changes = (t0, t1) => ev(([t0, t1]) => { const w = window.__w.filter(([t]) => t >= t0 && (!t1 || t <= t1)); let n = 0; for (let i = 1; i < w.length; i++) if (w[i][1] !== w[i - 1][1]) n++; return { n, frames: w.length, widths: [...new Set(w.map((x) => x[1]))] }; }, [t0, t1 || 0]);
  const now = () => ev(() => performance.now());
  // one continuous movement: until `until` holds (or ms), then `extra` ms more without a pause
  const pan = (ms, until, extra) => ev(([ms, until, extra]) => new Promise((res) => { const stop = until ? new Function('m', 'return ' + until) : () => false; const c0 = A.UI.toWorld(innerWidth / 2, innerHeight / 2), t0 = performance.now(); let tEnd = 0;
    const f = (t) => { A.UI.panTo(c0[0] + Math.sin((t - t0) / 300) * 60, c0[1]); if (!tEnd && (t - t0 >= ms || stop(A.VoxIsland.moveRes()))) tEnd = t + (extra || 0); if (!tEnd || t < tEnd) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); }), [ms, until || null, extra || 0]);
  const rest = () => waitFn(page, () => A.UI.panning === 0 && !A.UI.dragging && !A.VoxIsland.moveRes().low, null, 60000);
  const gpu = async () => { await ev(() => A.VoxIsland.uploadAll()); return ev(() => { const s = A.VoxIsland.stats(); return { geometries: s.geometries, textures: s.textures, programs: s.programs }; }); };
  const FULL = 1120, LOW = Math.round(560 * 1.4);

  // the island is judged slow (software rendering) during a first movement
  await pan(120000, 'm.verdicts.length > 0'); await rest();
  const v = await ev(() => A.VoxIsland.moveRes());
  ok(v.slow && v.base === 2 && v.moving === 1.4, 'software rendering pans slowly, so the moving resolution applies (2x at rest, 1.4x while moving)');

  // 1. after camera movement: down once, up once, and nothing at rest
  const base0 = await gpu(); let t0 = await now();
  await pan(60000, 'm.low', 3000); await rest(); const tRest = await now(); await page.waitForTimeout(3000); const t1 = await now();
  const c1 = await changes(t0, t1), cRest = await changes(tRest + 50, t1), w1 = await ev(() => document.querySelector('canvas.vox3d').width);
  if (c1.n !== 2) console.log('    widths', JSON.stringify(await ev(([a, b]) => window.__w.filter(([t]) => t >= a && t <= b).map((x) => x[1]).filter((w, i, arr) => i === 0 || w !== arr[i - 1]), [t0, t1])));
  ok(c1.n === 2 && c1.widths.length === 2 && c1.widths.indexOf(FULL) >= 0 && c1.widths.indexOf(LOW) >= 0, 'one movement: the resolution changes exactly twice (' + FULL + ' -> ' + LOW + ' -> ' + FULL + ' pixels wide; ' + c1.frames + ' frames watched)');
  ok(w1 === FULL && cRest.n === 0, 'after the camera stops: full selected resolution (' + w1 + ' pixels wide) and no change at all over the next 3 s (no flicker)');

  // 2. repeated movements: no resource growth, back to full resolution after each
  const ends = [];
  for (let i = 0; i < 12; i++) { await pan(60000, 'm.low', 800); await rest(); ends.push(await ev(() => document.querySelector('canvas.vox3d').width)); }
  const base1 = await gpu();
  ok(ends.every((w) => w === FULL), '12 more movements: full resolution after every one (' + [...new Set(ends)].join(', ') + ')');
  ok(base1.geometries === base0.geometries && base1.textures === base0.textures && base1.programs === base0.programs, 'no graphics resource growth over 13 movements (geometries ' + base0.geometries + ' -> ' + base1.geometries + ', textures ' + base0.textures + ' -> ' + base1.textures + ', shader programs ' + base0.programs + ' -> ' + base1.programs + ')');

  // 3. building placement: dragging the ghost lowers the resolution like panning; dropping it restores full resolution
  t0 = await now();
  const place = await ev(async (id) => { A.UI.enterBuild(); A.UI.selectForMove(id); const g = A.UI.bm.ghost, x0 = g.x, y0 = g.y, prs = new Set(); A.UI.dragging = true;
    for (let i = 0; i < 400 && !A.VoxIsland.moveRes().low; i++) { A.UI.ghostTo(x0 + (i % 2), y0); await new Promise((r) => requestAnimationFrame(r)); prs.add(A.VoxIsland.moveRes().pr); }
    for (let i = 0; i < 6; i++) { A.UI.ghostTo(x0 + (i % 2), y0); await new Promise((r) => requestAnimationFrame(r)); prs.add(A.VoxIsland.moveRes().pr); }
    A.UI.ghostTo(x0, y0); A.UI.dragging = false; A.UI.ghostRelease(); return { prs: [...prs], at: [A.State.state.buildings[id].x, A.State.state.buildings[id].y], was: [x0, y0] }; }, farm);
  await rest(); await page.waitForTimeout(2000); const t2 = await now();
  const c3 = await changes(t0, t2), w3 = await ev(() => ({ w: document.querySelector('canvas.vox3d').width, m: A.VoxIsland.moveRes() }));
  ok(place.prs.indexOf(1.4) >= 0 && w3.w === FULL && !w3.m.low && c3.n === 2, 'placing a building: the ghost drag draws at 1.4x, and after it is dropped the island is back at full resolution (' + w3.w + ' wide; ' + c3.n + ' changes)');
  ok(place.at[0] === place.was[0] && place.at[1] === place.was[1], 'the building was dropped where the ghost was (' + place.at + ')');
  await ev(() => A.UI.exitBuild()); await rest();

  // 4. touch coordinates: identical at the moving and the full resolution, camera unchanged (the drag held still)
  // the notifications and overlays must be the same for both probes, so a toast fading out between them cannot change
  // which element a point reaches: clear them first, and hold new toasts back until both probes are done (then shown;
  // Stage 10A). Each probe records the toasts, dialogues, open sheets and dialogue queue, which must match.
  await ev(() => { A.UI.queue.length = 0; A.UI.busy = false; A.UI.closeAll(); document.querySelectorAll('#toast-root > *, .dlg, .toast').forEach((e) => e.remove()); window.__toast23 = A.UI.toast; window.__held23 = []; A.UI.toast = function () { window.__held23.push([].slice.call(arguments)); }; });
  await pan(60000, 'm.low'); await ev(() => { A.UI.dragging = true; }); // a finger held still: stays at the moving resolution
  await waitFn(page, () => A.UI.panning === 0, null, 30000); await page.waitForTimeout(800); // the camera's glide has finished
  // a 7 x 4 grid of screen points: the island cell each maps to, the element a tap there reaches, and whether the 3D
  // model covers it (the occlusion lookup the tap code uses)
  const probe = () => ev(() => { const out = { pr: A.VoxIsland.moveRes().pr, w: document.querySelector('canvas.vox3d').width, pts: [], overlay: JSON.stringify({ toasts: document.querySelectorAll('#toast-root > *, .toast').length, dlg: document.querySelectorAll('.dlg').length, overlays: document.querySelectorAll('.overlay').length, queue: A.UI.queue.length }) };
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const x = Math.round(innerWidth * (i + 0.5) / 7), y = Math.round(innerHeight * (j + 0.5) / 4), e = document.elementFromPoint(x, y), b = e && e.closest ? e.closest('[data-bid],[data-hit],[data-oid],[data-act]') : null;
      out.pts.push({ x, y, world: A.UI.toWorld(x, y).map((n) => +n.toFixed(4)).join(','), target: b ? (b.dataset.bid || b.dataset.hit || b.dataset.oid || b.dataset.act) : (e ? e.tagName : null), occ: A.VoxIsland.occludedAt(x, y) }); }
    return out; });
  const lo = await probe(); await ev(() => { A.UI.dragging = false; }); await rest(); const hi = await probe();
  const held = await ev(() => { A.UI.toast = window.__toast23; const n = window.__held23.length; window.__held23.forEach((a) => A.UI.toast.apply(A.UI, a)); return n; }); // toasts held back are shown now
  ok(lo.pr === 1.4 && hi.pr === 2 && lo.w === LOW && hi.w === FULL && lo.overlay === hi.overlay, 'probed at 1.4x (' + lo.w + ' wide) and at 2x (' + hi.w + ' wide) with the camera unchanged and the same notifications and overlays (' + lo.overlay + (lo.overlay === hi.overlay ? '' : ' vs ' + hi.overlay) + '; ' + held + ' toast(s) held until after)');
  const sameWorld = lo.pts.every((p, k) => p.world === hi.pts[k].world), sameTarget = lo.pts.filter((p, k) => p.target !== hi.pts[k].target), occDiff = lo.pts.filter((p, k) => p.occ !== hi.pts[k].occ);
  ok(sameWorld && sameTarget.length === 0, 'touch coordinates: all 28 screen points map to the same island position and reach the same control or building at both resolutions (' + lo.pts.filter((p) => p.target).length + ' on a target)');
  // the cover mask is drawn at the current resolution, so a model's outline can move by up to one moving-resolution
  // pixel (under 1 CSS px at 1.4x); any point that differs must lie on an outline (mixed cover within 2 CSS px at full resolution)
  const edge = await ev((pts) => pts.map((p) => { const v = []; for (const dx of [-2, 0, 2]) for (const dy of [-2, 0, 2]) v.push(A.VoxIsland.occludedAt(p.x + dx, p.y + dy)); return v.some(Boolean) && !v.every(Boolean); }), occDiff);
  ok(edge.every(Boolean), 'the 3D-model cover lookup used by taps agrees at ' + (28 - occDiff.length) + ' of 28 points; ' + (occDiff.length ? occDiff.length + ' on a model outline (cover mixed within 2 CSS px)' : 'none differ') + (edge.every(Boolean) ? '' : ': ' + JSON.stringify(occDiff)));

  // 5. the player's setting (Settings: Smoother camera movement) switches it off; on by default for saves without it
  const ui = await ev(() => { A.UI.settings(); const b = document.querySelector('[data-act="setMoveRes"]'), on0 = b && b.classList.contains('on'); b.click(); const b2 = document.querySelector('[data-act="setMoveRes"]'); const out = { on0, on1: b2.classList.contains('on'), saved: A.State.state.settings.moveRes, rect: b2.getBoundingClientRect().height }; A.UI.closeAll(); return out; });
  ok(ui.on0 === true && ui.on1 === false && ui.saved === false, 'Settings shows "Smoother camera movement" on by default; tapping it turns it off and saves the choice');
  t0 = await now(); await pan(8000); await rest(); const cOff = await changes(t0, await now());
  ok(cOff.n === 0 && cOff.widths.length === 1 && cOff.widths[0] === FULL, 'with the setting off, panning stays at full resolution (no change in ' + cOff.frames + ' frames)');
  await ev(() => { A.UI.settings(); document.querySelector('[data-act="setMoveRes"]').click(); A.UI.closeAll(); });
  ok(await ev(() => A.State.state.settings.moveRes === true), 'tapping it again turns it back on');

  // Build Mode pictures where a browser will not copy the 3D canvas (a Safari risk that cannot be checked here): the
  // picture is read back from the drawing buffer instead, and is not empty
  const rb = await ev(async () => { const d0 = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (src) { if (src && src.classList && src.classList.contains('vox3d')) return; return d0.apply(this, arguments); };
    let t = A.VoxIsland.thumb({ type: 'mine', level: 3, state: 'built' }); for (let i = 0; i < 600 && !t.src; i++) { await new Promise((r) => setTimeout(r, 100)); t = A.VoxIsland.thumb({ type: 'mine', level: 3, state: 'built' }); }
    CanvasRenderingContext2D.prototype.drawImage = d0; const img = new Image(); img.src = t.src; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return { filled: n / (d.length / 4), stats: A.VoxIsland.thumbStats() }; });
  ok(rb.stats.readBack >= 1 && rb.stats.blank === 0 && rb.filled > 0.03, 'if copying the 3D canvas gives an empty picture, the picture is read back from the drawing buffer (' + Math.round(rb.filled * 100) + '% painted, ' + rb.stats.readBack + ' read back)');
  ok(errors.length === 0, 'no script errors (' + errors.slice(0, 2).join(' | ') + ')');
  await browser.close(); srv.close();
  console.log('\n' + (fail ? 'FAILED' : 'PASSED') + ': ' + pass + ' passed, ' + fail + ' failed (browser-moveres23b)'); process.exitCode = fail ? 1 : 0;
})().catch((e) => { console.log('FAIL  crashed: ' + (e && e.stack || e)); process.exit(1); });
