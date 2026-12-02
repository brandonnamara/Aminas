// Phase 23B real-browser test (Chromium + Playwright, software WebGL; NOT a phone): Build Mode and placed buildings
// are drawn from the same approved models. Before 23B, Build Mode's catalogue pictures, building panels and the
// placement / movement ghost used the old 2D drawings, so the Hatchery, Berry Farm and habitats showed retired designs.
// Checks, for every building type in the catalogue: the catalogue picture, the ghost and the island draw the same model
// (the imported Tripo model of the current quality tier where the type has one, else its voxel model); the files per
// tier (High, Balanced, Battery saver; touch and desktop); upgrade levels; the 2D island fallback; that moving a
// building keeps its identity and data; Hide and Seek; and the adaptive resolution while the camera moves.
// Run: node tests/browser-buildmodels23b.test.js [shotsDir]   (part: ?1 audit, ?2 tiers and fallback, ?3 moves, H&S, panning)
const { chromium } = require('playwright'); const serve = require('./server'); const path = require('path'); const fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('FAIL  ' + m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const SHOTS = process.argv.slice(2).find((a) => !/^\?\d+$/.test(a)); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const PART = process.env.ONLY || (process.argv.find((a) => /^\?\d+$/.test(a)) || '?123').slice(1); // run-all passes the part as ONLY
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const waitFn = (page, fn, arg, timeout) => page.waitForFunction(fn, arg, { timeout: timeout || 60000 }).then((h) => (h.dispose(), true));

// A game with every restored structure built, rank high enough for the whole catalogue, and a Farm, a Fire habitat and
// a Water habitat placed on the Starter Island (plus a Glimmer Mine at level 2).
async function openGame(browser, ctxOpts, setup) {
  const errors = [];
  const page = await (await browser.newContext(Object.assign({ viewport: { width: 844, height: 390 } }, ctxOpts))).newPage(); page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const srv = await serve(); await page.goto(srv.url); await waitFn(page, () => window.A && A.UI && A.UI.showIsland);
  const ids = await page.evaluate((setup) => {
    A.Perf.reportSlow = () => {}; A.Perf.autoSaver = false; const s = A.State.newGame(), R = A.Rules, W = A.World; s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar.made = true;
    Object.assign(s.settings, setup || {}); s.settings.sfx = s.settings.music = false;
    Object.keys(s.buildings).forEach((id) => { const b = s.buildings[id]; if (b.state === 'ruined' && id !== 'reliquarygate') { b.state = 'built'; b.level = 1; s.struct[id] = true; } });
    s.rank = 40; s.res.gold = 900000; s.res.food = 90000; R.addAmina(s, 'lumifern', 8); const out = {};
    ['farm', 'hab_fire', 'hab_water', 'mine'].forEach((t) => { const sp = W.findSpot(s, 'starter', t, 0); if (!sp) return; const r = W.buildNew(s, 'starter', t, sp[0], sp[1], 0); out[t] = r.id || (r.building && r.building.id); });
    Object.values(s.buildings).forEach((b) => { if (b.state === 'constructing') { b.state = 'built'; b.level = Math.max(1, b.level); delete b.endAt; } });
    if (out.mine) s.buildings[out.mine].level = 2;
    R.drain(); A.State.state = s; A.State.save(); A.UI.showIsland(); return out; }, setup);
  return { page, errors, ids, srv, ev: (fn, arg) => page.evaluate(fn, arg) };
}
const tidy = (g) => g.ev(() => { A.UI.queue.length = 0; A.UI.busy = false; A.UI.closeAll(); document.querySelectorAll('.dlg,.toast').forEach((e) => e.remove()); });
const islandReady = (g, types) => waitFn(g.page, (types) => document.querySelector('#world.vox') && types.every((t) => ['ready', 'failed'].indexOf(A.ModelSlots.status(t).state) >= 0), types, 90000);

// in the page: the catalogue picture of a building ({ kind, file, filled }: filled = share of the picture with paint)
const PICTURE = async (b) => {
  const V = A.VoxIsland; let t = V.thumb(b); const t0 = performance.now();
  while (t && !t.src && performance.now() - t0 < 60000) { await new Promise((r) => setTimeout(r, 100)); t = V.thumb(b); }
  if (!t || !t.src) return { kind: null, why: t ? 'timeout' : 'no 3D' };
  const img = new Image(); img.src = t.src; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0, h = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) { n++; h = (h * 31 + d[i - 3] + d[i - 2] * 7 + d[i - 1] * 13) >>> 0; }
  return { kind: t.kind, file: t.file, filled: n / (d.length / 4), hash: h, key: t.key };
};

(async () => {
  const browser = await chromium.launch({ args: ARGS });

  if (PART.includes('1')) {
    /* ---- 1. the whole catalogue on a phone-sized touch screen (High is the light model on touch screens) ---- */
    const g = await openGame(browser, { deviceScaleFactor: 1, hasTouch: true, isMobile: true }, { quality: 'high' });
    await islandReady(g, ['hatchery', 'farm', 'hab_fire']); await sleep(800); await tidy(g);
    const types = await g.ev(() => Object.keys(A.Data.BUILDINGS));
    const slots = await g.ev(() => Object.keys(A.Data.BUILDING_MODELS).filter((k) => A.Data.BUILDING_MODELS[k]));
    ok(slots.join() === 'hatchery,farm,hab_fire', 'the approved imported models are the Hatchery, the Berry Farm and the Fire habitat (' + slots.join(', ') + ')');
    const rows = [];
    for (const type of types) {
      const r = await g.ev(async ([type, PIC]) => {
        const PICTURE = eval('(' + PIC + ')'); const d = A.Data.BUILDINGS[type], W = A.World, s = A.State.state;
        const expect = A.Data.BUILDING_MODELS[type] ? 'glb' : 'voxel';
        const pic = await PICTURE({ type, level: 1, state: 'built' });
        // the ghost, as the catalogue's "Build" puts it on the island
        A.UI.bm = { ghost: { type, x: 6, y: 6, rot: 0, isNew: true } }; A.UI.renderGhost();
        for (let i = 0; i < 300 && A.VoxIsland.ghostInfo() && A.VoxIsland.ghostInfo().kind !== expect && A.ModelSlots.status(type).state === 'loading'; i++) await new Promise((res) => setTimeout(res, 100));
        const gi = A.VoxIsland.ghostInfo(), gEl = document.querySelector('[data-ghost]');
        const twoD = gEl ? gEl.innerHTML.indexOf(A.IsoArt.building({ type, level: 1, rot: 0, state: 'built' }, s)) >= 0 : null;
        A.UI.bm = null; A.UI.renderGhost();
        return { type, name: d.name, cat: d.cat, expect, pic, ghost: gi, ghost3d: gEl ? gEl.dataset.ghost3d : null, twoD, status: A.ModelSlots.status(type).url || null };
      }, [type, PICTURE.toString()]);
      rows.push(r);
    }
    const bad = rows.filter((r) => r.pic.kind !== r.expect || !r.ghost || r.ghost.kind !== r.expect || r.ghost3d !== '1' || r.twoD !== false || !(r.pic.filled > 0.03) || !r.ghost.translucent || (r.expect === 'glb' && (r.pic.file !== r.status || r.ghost.file !== r.status || !/-lite\.glb$/.test(r.status))));
    ok(rows.length === types.length && bad.length === 0, 'every one of the ' + rows.length + ' building types: its catalogue picture and its ghost are drawn from the model the island uses (imported model for 3, voxel for ' + rows.filter((r) => r.expect === 'voxel').length + '), the ghost is translucent 3D and carries no 2D drawing' + (bad.length ? ': ' + JSON.stringify(bad.slice(0, 3)) : ''));
    // the island itself: the placed buildings are drawn from the same models
    const placed = await g.ev(() => { const s = A.State.state, ms = A.VoxIsland.models(); return Object.values(s.buildings).filter((b) => b.island === 'starter' && b.x != null && b.state !== 'stored' && b.state !== 'ruined').map((b) => ({ id: b.id, type: b.type, glb: ms.filter((m) => m.type === b.type).length, file: A.ModelSlots.status(b.type).url || null, slot: !!A.Data.BUILDING_MODELS[b.type] })); });
    const pb = placed.filter((p) => (p.slot ? p.glb < 1 : p.glb !== 0));
    const pic = (t) => (rows.find((r) => r.type === t) || {}).pic || {};
    ok(placed.length >= 6 && pb.length === 0 && placed.filter((p) => p.slot).every((p) => p.file === pic(p.type).file), 'the ' + placed.length + ' buildings on the island are drawn from the same models and files as their catalogue pictures (' + placed.map((p) => p.type + (p.slot ? ':glb' : ':voxel')).join(', ') + ')');
    // upgrade levels: voxel buildings change with their level (as on the island); imported models have one design
    const lv = await g.ev(async (PIC) => { const PICTURE = eval('(' + PIC + ')'); const out = {}; for (const t of ['mine', 'farm', 'forge']) { out[t] = []; for (const l of [1, 2, 3]) out[t].push(await PICTURE({ type: t, level: l, state: 'built' })); } return out; }, PICTURE.toString());
    ok(new Set(lv.mine.map((p) => p.hash)).size === 3 && new Set(lv.forge.map((p) => p.hash)).size === 3 && lv.mine.every((p) => p.kind === 'voxel'), 'upgrade levels: the Glimmer Mine and the Forge pictures change at levels 1, 2 and 3, as their island models do');
    ok(new Set(lv.farm.map((p) => p.hash)).size === 1 && lv.farm.every((p) => p.kind === 'glb'), 'the Berry Farm keeps its one approved imported design at every level (as on the island)');
    // the catalogue and the building panel show the 3D pictures
    await g.ev(() => { A.UI.enterBuild(); A.UI.catalog(); }); await waitFn(g.page, () => !document.querySelector('.thumb3d.pend'));
    const cat = await g.ev(() => ({ img: document.querySelectorAll('.bcard img.thumb3d').length, svg: document.querySelectorAll('.bcard svg.thumb').length, cards: document.querySelectorAll('.bcard').length }));
    ok(cat.cards > 0 && cat.img === cat.cards && cat.svg === 0, 'the Build catalogue shows the 3D pictures (' + cat.img + ' of ' + cat.cards + ' cards; no 2D drawing)');
    if (SHOTS) await g.page.screenshot({ path: path.join(SHOTS, 'after-catalogue-production.png') });
    await g.ev(() => { const t = [...document.querySelectorAll('.tabs [data-act], .seg [data-act], [data-act="catTab"]')].find((e) => /Habitat/i.test(e.textContent)); if (t) t.click(); });
    await sleep(300); await waitFn(g.page, () => !document.querySelector('.thumb3d.pend'));
    if (SHOTS) await g.page.screenshot({ path: path.join(SHOTS, 'after-catalogue-habitats.png') });
    await g.ev((id) => { A.UI.exitBuild(); A.UI.closeAll(); A.UI.buildingPanel(id); }, g.ids.hab_fire); await waitFn(g.page, () => !document.querySelector('.thumb3d.pend'));
    const panel = await g.ev(() => { const i = document.querySelector('.bp-art img.thumb3d'); return i ? i.dataset.model : (document.querySelector('.bp-art svg') ? 'svg' : null); });
    ok(panel === 'glb', 'the Fire habitat\'s building panel shows its imported model (' + panel + ')');
    if (SHOTS) await g.page.screenshot({ path: path.join(SHOTS, 'after-panel-fire-habitat.png') });
    await g.ev(() => A.UI.closeAll());
    // the ghosts of the three affected buildings, placed and moved
    for (const t of ['hatchery', 'farm', 'hab_fire', 'hab_water']) {
      const id = t === 'hatchery' ? 'hatchery' : g.ids[t];
      await g.ev((id) => { A.UI.enterBuild(); A.UI.selectForMove(id); }, id); await sleep(1500);
      const gi = await g.ev(() => A.VoxIsland.ghostInfo());
      ok(gi && gi.type === t && gi.kind === (t === 'hab_water' ? 'voxel' : 'glb'), 'moving the ' + t + ': the ghost is its own 3D model (' + (gi && gi.kind) + (gi && gi.file ? ', ' + gi.file : '') + ')');
      if (SHOTS) await g.page.screenshot({ path: path.join(SHOTS, 'after-move-' + t + '.png') });
      await g.ev(() => A.UI.exitBuild());
    }
    const gone = await g.ev(() => A.VoxIsland.ghostInfo()); ok(gone === null, 'leaving Build Mode removes the ghost from the 3D scene');
    fs.writeFileSync(path.join(SHOTS || require('os').tmpdir(), 'buildmodels23b-audit.json'), JSON.stringify(rows, null, 1));
    ok(g.errors.length === 0, 'no script errors (' + g.errors.slice(0, 2).join(' | ') + ')');
    await g.page.context().close(); g.srv.close();
  }

  if (PART.includes('2')) {
    /* ---- 2. quality tiers on a desktop screen (no touch): High full, Balanced lite, Battery saver saver ---- */
    for (const [label, setup, want] of [['High', { quality: 'high' }, /^assets\/models\/[a-z_]+\.glb$/], ['Balanced', { quality: 'balanced' }, /-lite\.glb$/], ['Battery saver', { quality: 'high', batterySaver: true }, /-saver\.glb$/]]) {
      const g = await openGame(browser, { deviceScaleFactor: 1 }, setup);
      await islandReady(g, ['hatchery', 'farm', 'hab_fire']); await sleep(600); await tidy(g);
      const r = await g.ev(async ([PIC, ids]) => { const PICTURE = eval('(' + PIC + ')'); const out = [];
        for (const t of ['hatchery', 'farm', 'hab_fire']) { const pic = await PICTURE({ type: t, level: 1, state: 'built' }); A.UI.enterBuild(); A.UI.selectForMove(t === 'hatchery' ? 'hatchery' : ids[t]);
          for (let i = 0; i < 100 && !(A.VoxIsland.ghostInfo() && A.VoxIsland.ghostInfo().kind === 'glb'); i++) await new Promise((res) => setTimeout(res, 100));
          const gi = A.VoxIsland.ghostInfo(); A.UI.exitBuild(); out.push({ t, pic: pic.file, ghost: gi && gi.file, island: A.ModelSlots.status(t).url, onIsland: A.VoxIsland.models().some((m) => m.type === t) }); }
        return out; }, [PICTURE.toString(), g.ids]);
      ok(r.every((x) => x.onIsland && want.test(x.island) && x.pic === x.island && x.ghost === x.island), label + ': catalogue picture, ghost and island use the same file for each imported model (' + r.map((x) => x.island.replace('assets/models/', '')).join(', ') + ')');
      ok(g.errors.length === 0, label + ': no script errors');
      await g.page.context().close(); g.srv.close();
    }
    /* ---- the 2D island (3D off): Build Mode uses the 2D drawings, as the island does ---- */
    const g = await openGame(browser, { deviceScaleFactor: 1, hasTouch: true, isMobile: true }, { voxIsland: false });
    await waitFn(g.page, () => A.UI.screen === 'island' && document.querySelector('#world .artg')); await sleep(600); await tidy(g);
    const f = await g.ev((id) => { A.UI.enterBuild(); A.UI.catalog(); const out = { svg: document.querySelectorAll('.bcard svg.thumb').length, img: document.querySelectorAll('.bcard .thumb3d').length }; A.UI.closeAll(); A.UI.selectForMove(id); const gEl = document.querySelector('[data-ghost]'); out.ghost3d = gEl && gEl.dataset.ghost3d; out.art = gEl ? gEl.innerHTML.length : 0; out.info = A.VoxIsland.ghostInfo(); out.vox = document.querySelector('#world').classList.contains('vox'); return out; }, g.ids.farm);
    ok(!f.vox && f.svg > 0 && f.img === 0 && f.ghost3d === '0' && f.art > 2000 && f.info === null, 'with the 3D island off, the catalogue and the ghost use the 2D drawings, matching the 2D island (' + f.svg + ' pictures)');
    if (SHOTS) await g.page.screenshot({ path: path.join(SHOTS, 'fallback-2d-move-farm.png') });
    ok(g.errors.length === 0, '2D island: no script errors');
    await g.page.context().close(); g.srv.close();
  }

  if (PART.includes('3')) {
    /* ---- 3. moving keeps everything; Hide and Seek; adaptive resolution while panning ---- */
    const g = await openGame(browser, { deviceScaleFactor: 2, viewport: { width: 560, height: 260 } }, { quality: 'high' });
    await islandReady(g, ['hatchery', 'farm', 'hab_fire']); await sleep(600); await tidy(g);
    const mv = await g.ev(async (id) => {
      const s = A.State.state, W = A.World, b = s.buildings[id], before = JSON.parse(JSON.stringify(b)), rate = W.perMin(s, b);
      A.UI.enterBuild(); A.UI.selectForMove(id); const g = A.UI.bm.ghost; const sp = W.findSpot(s, 'starter', 'farm', 0, null, id) || [b.x, b.y];
      // a blocked spot first (on the Hatchery): the ghost turns red, nothing is saved
      const h = s.buildings.hatchery; A.UI.ghostTo(h.x, h.y); const red = A.VoxIsland.ghostInfo(); A.UI.ghostRelease(); const afterBad = { x: b.x, y: b.y };
      A.UI.ghostTo(sp[0], sp[1]); const at = A.VoxIsland.ghostInfo(); A.UI.ghostRelease(); const moved = { x: b.x, y: b.y };
      A.UI.acts.bmCancel(); const back = { x: b.x, y: b.y }; A.UI.exitBuild(); A.State.save();
      const saved = JSON.parse(localStorage.getItem(A.Data.SAVE_KEY)).buildings[id];
      return { before, red: red && red.ok, afterBad, at, sp, moved, back, rate2: W.perMin(s, b), rate, saved, sz: W.size('farm', 0) }; }, g.ids.farm);
    ok(mv.red === false && mv.afterBad.x === mv.before.x && mv.afterBad.y === mv.before.y, 'a blocked spot: the 3D ghost turns red and the Farm stays where it was');
    ok(mv.moved.x === mv.sp[0] && mv.moved.y === mv.sp[1] && Math.abs(mv.at.x - (mv.sp[0] + mv.sz.w / 2)) < 1e-6 && Math.abs(mv.at.z - (mv.sp[1] + mv.sz.h / 2)) < 1e-6, 'a free spot: the ghost stands on its footprint and the move is saved there');
    ok(mv.back.x === mv.before.x && mv.back.y === mv.before.y && mv.saved.id === mv.before.id && mv.saved.type === 'farm' && mv.saved.level === mv.before.level && mv.saved.state === mv.before.state && mv.saved.x === mv.before.x && mv.saved.rot === mv.before.rot && mv.rate2 === mv.rate,
      'Cancel puts it back; its id, type, level, state, place, rotation and production rate are unchanged in the save');
    // 23B closeout: on a slow screen (software rendering at 2x) the habitat catalogue still shows only 3D pictures;
    // before the fix, pictures slower than 8 s fell back to the old 2D drawings
    await g.ev(() => { A.UI.enterBuild(); A.UI.catTab = 'habitat'; A.UI.catalog(); });
    await waitFn(g.page, () => !document.querySelector('.thumb3d.pend'), null, 300000);
    const slowCat = await g.ev(() => ({ cards: document.querySelectorAll('.bcard').length, img: document.querySelectorAll('.bcard img.thumb3d').length, svg: document.querySelectorAll('.bcard svg.thumb').length, fb: A.VoxIsland.thumbStats().fallbacks }));
    ok(slowCat.cards >= 9 && slowCat.img === slowCat.cards && slowCat.svg === 0 && slowCat.fb === 0, 'slow screen: all ' + slowCat.cards + ' habitat pictures are 3D, none fell back to the 2D drawing (' + JSON.stringify(slowCat) + ')');
    await g.ev(() => { A.UI.closeAll(); A.UI.exitBuild(); });
    // Hide and Seek draws the island's imported models too (genuine buildings and disguises share them)
    const hs = await g.ev(async () => { const M = await import(new URL('src/3d/hideseek3d.js', document.baseURI).href); const map = A.VoxIsland.mapData('starter'); await M.preload(map); const it = map.items.find((i) => i.k === 'b' && i.type === 'hatchery'); const v = map.items.find((i) => i.k === 'b' && i.type === 'mine');
      const md = M.modelFor(Object.assign({ src: 'b' }, it)), mv = M.modelFor(Object.assign({ src: 'b' }, v)); return { glb: !!(md && md.glb), file: md && md.file, island: A.ModelSlots.status('hatchery').url, parts: md && md.parts ? md.parts.length : 0, voxel: !!(mv && mv.geo && !mv.glb) }; });
    ok(hs.glb && hs.file === hs.island && hs.parts > 0 && hs.voxel, 'Hide and Seek: the Hatchery is drawn from the island\'s imported model and file (' + hs.file + '); voxel buildings stay voxel');
    // adaptive resolution: slow panning lowers the resolution while moving, full resolution returns at rest
    // pan continuously until `until` holds (or for ms); returns the pixel ratios seen and the frames drawn meanwhile
    const pan = (ms, until) => g.ev(([ms, until]) => new Promise((res) => { const stop = until ? new Function('m', 'return ' + until) : () => false; const c0 = A.UI.toWorld(innerWidth / 2, innerHeight / 2), t0 = performance.now(), seen = new Set(); const f = (t) => { A.UI.panTo(c0[0] + Math.sin((t - t0) / 300) * 100, c0[1]); const m = A.VoxIsland.moveRes(); seen.add(m.pr); if (t - t0 < ms && !stop(m)) requestAnimationFrame(f); else res([...seen]); }; requestAnimationFrame(f); }), [ms, until || null]);
    const r0 = await g.ev(() => A.VoxIsland.moveRes());
    await pan(90000, 'm.verdicts.length > 0'); await waitFn(g.page, () => A.UI.panning === 0 && !A.VoxIsland.moveRes().low, null, 30000);
    const v1 = await g.ev(() => A.VoxIsland.moveRes());
    const seen = await pan(60000, 'm.low'); const mid = await g.ev(() => ({ m: A.VoxIsland.moveRes(), w: document.querySelector('canvas.vox3d').width }));
    await waitFn(g.page, () => A.UI.panning === 0 && !A.VoxIsland.moveRes().low, null, 30000);
    const rest = await g.ev(() => ({ m: A.VoxIsland.moveRes(), w: document.querySelector('canvas.vox3d').width }));
    ok(r0.pr === 2 && r0.base === 2 && r0.moving === 1.4 && !r0.slow, 'at rest the island is drawn at full resolution (2×); the moving resolution would be 1.4×');
    ok(v1.slow && v1.verdicts.length >= 1 && v1.verdicts[0].medianMs > 20, 'software rendering pans slowly (median ' + (v1.verdicts[0] || {}).medianMs + ' ms a frame), so the island is marked slow while panning');
    ok(seen.indexOf(1.4) >= 0 && mid.m.low && mid.w === Math.round(560 * 1.4), 'while it pans, the island is drawn at 1.4× (' + mid.w + ' pixels wide)');
    ok(!rest.m.low && rest.m.pr === 2 && rest.w === 1120, 'when the camera stops, full resolution returns (' + rest.w + ' pixels wide)');
    // a device that pans at the page's frame rate never leaves full resolution (here: the page given a 0.1 fps frame
    // budget, so the same frames count as fast); and the lever can be switched off
    const fast = await g.ev(async () => { const d0 = A.Perf.displayMs; A.Perf.displayMs = () => 10000; document.dispatchEvent(new Event('visibilitychange')); return d0 ? 1 : 0; });
    const vfBefore = (await g.ev(() => A.VoxIsland.moveRes())).verdicts.length;
    const seenFast = await pan(90000, 'm.verdicts.length > ' + vfBefore); await waitFn(g.page, () => A.UI.panning === 0, null, 30000);
    const vf = await g.ev(() => A.VoxIsland.moveRes());
    ok(fast && seenFast.length === 1 && seenFast[0] === 2 && vf.verdicts.length > vfBefore && !vf.slow && vf.switches === mid.m.switches + 1, 'a device that keeps up while panning stays at full resolution throughout');
    await g.ev(() => { A.Perf.moveRes = false; document.dispatchEvent(new Event('visibilitychange')); A.Perf.displayMs = () => 1000 / 60; });
    const seenOff = await pan(6000); ok(seenOff.length === 1 && seenOff[0] === 2, 'with the lever off (A.Perf.moveRes = false) the resolution never changes');
    ok(g.errors.length === 0, 'no script errors (' + g.errors.slice(0, 2).join(' | ') + ')');
    await g.page.context().close(); g.srv.close();
  }
  await browser.close();
  console.log('\n' + (fail ? 'FAILED' : 'PASSED') + ': ' + pass + ' passed, ' + fail + ' failed (browser-buildmodels23b' + (PART !== '123' ? ' part ' + PART : '') + ')'); process.exitCode = fail ? 1 : 0;
})().catch((e) => { console.log('FAIL  crashed: ' + (e && e.stack || e)); process.exit(1); });
