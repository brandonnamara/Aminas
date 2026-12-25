// The breeding roster in a real browser (Chromium + Playwright, SwiftShader software WebGL; NOT a phone).
// Pentric and the 84 new families, all 255 forms: built by the game's own renderer, validated, blinking, moving with
// their own clips on the battle contract, growing from stage to stage; then a battle, the detail viewer, the egg
// choice and the Collection in the running game.  Run: node tests/browser-uncommon24.test.js
// It can be split and run side by side: ONLY=1, 2 or 3 (a third of the families each) and ONLY=4 (the running game).
const { chromium } = require('playwright'); const serve = require('./server');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('FAIL  ' + m); } };
const ONLY = process.env.ONLY || '1234', PINNED = require('./fixtures/bestiary-models.json'), PINS = require('./fixtures/roster-pins.json'), FAM = Object.keys(PINS.added);
const CLIPS = ['idle', 'blink', 'ready', 'attack', 'special', 'hit', 'hitBig', 'heal', 'guard', 'victory', 'defeat', 'move'];
const DUR = { ready: 0.75, attack: 0.9, special: 1.1, hit: 0.55, hitBig: 0.8, heal: 0.9, guard: 0.7, victory: 1.6, defeat: 1.2, move: 0.8 };

(async () => {
  const srv = await serve(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }); const errors = [], missing = [];
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), page = await ctx.newPage(); page.setDefaultTimeout(300000);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource|sw\.js|GL Driver/i.test(m.text())) errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400 && /portraits|src\//.test(r.url())) missing.push(r.url()); });
  await page.goto(srv.url); await page.waitForFunction(() => window.A && A.UI && A.UI.showIsland && A.C3D && A.Showcase);

  /* ================= 1 to 3. the models ================= */
  for (const sec of ['1', '2', '3']) { if (ONLY.indexOf(sec) < 0) continue; const third = Math.ceil(FAM.length / 3), fam = FAM.slice((sec - 1) * third, sec * third);
    const F = await page.evaluate(async (fam) => {
      const C = await import('/src/3d/creature3d.js'); await import('/src/3d/runtime.js'); const T = C.THREE, out = {};
      const h = (str) => { let a = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { a ^= str.charCodeAt(i); a = Math.imul(a, 16777619) >>> 0; } return a.toString(16); };
      for (const l of fam) for (const id of A.Data.LINES[l].ids) {
        const sp = A.Data.SPECIES[id], t0 = performance.now(), m = A.Voxel.model(sp.art.vox, sp.art.st), r = C.buildVoxel(sp), ms = performance.now() - t0, v = C.validate(r.root, r.clips), clip = (n) => r.clips.find((c) => c.name === n), rows = [];
        m.v.forEach((x, k) => rows.push(k + ':' + x.c + ':' + (x.g || 0)));
        const pz = (c) => { const t = c && c.tracks.find((x) => x.name === 'rig.position'); if (!t) return null; let b = -1e9, bt = 0; for (let i = 0; i < t.times.length; i++) if (t.values[i * 3 + 2] > b) { b = t.values[i * 3 + 2]; bt = t.times[i]; } return bt; };
        const sig = {}; ['idle', 'move', 'attack', 'special', 'hit', 'victory', 'defeat'].forEach((n) => { const c = clip(n); sig[n] = c ? h(c.tracks.map((t) => t.name + ':' + Array.from(t.values).map((x) => x.toFixed(2)).join(',')).join('|')) : ''; });
        let skinned = 0, other = 0; r.root.traverse((o) => { if (o.isSkinnedMesh) skinned++; else if (o.isMesh) other++; });
        const nan = r.clips.filter((c) => c.tracks.some((t) => Array.from(t.values).some((x) => !Number.isFinite(x)))).map((c) => c.name);
        // which parts really move, apart from eyelids and markers
        const mx = new T.AnimationMixer(r.root), bones = []; r.root.traverse((o) => { if (o.isBone && o.name !== 'core' && !/^(lid|mouth|muzzle)/.test(o.name)) bones.push(o); });
        const rest = bones.map((b) => [b.quaternion.clone(), b.position.clone(), b.scale.clone()]), key = (b) => b.quaternion.toArray().concat(b.position.toArray(), b.scale.toArray()).map((x) => x.toFixed(3)).join(','), rest0 = bones.map(key), mv = {};
        [['idle', 1.3], ['move', 0.3], ['attack', 0.3], ['special', 0.36], ['hit', 0.18], ['heal', 0.4], ['guard', 0.3], ['victory', 0.5], ['defeat', 1.15]].forEach(([n, t]) => { mx.stopAllAction(); bones.forEach((b, i) => { b.quaternion.copy(rest[i][0]); b.position.copy(rest[i][1]); b.scale.copy(rest[i][2]); }); mx.clipAction(clip(n)).reset().play(); mx.setTime(t); mv[n] = bones.filter((b, i) => key(b) !== rest0[i]).length; });
        const hid = m.hid ? [...m.hid.values()].map((x) => x.p || '') : [], sz = new T.Box3().setFromObject(r.root).getSize(new T.Vector3());
        out[id] = { line: l, stage: sp.stage, blocks: h(rows.sort().join('|')) + '/' + rows.length, n: rows.length, glass: [...m.v.values()].some((x) => x.t), lids: hid.filter((p) => /^lid/.test(p)).length, lidsIn2D: [...m.v.values()].some((x) => /^lid/.test(x.p || '')), ok: v.ok, errors: v.errors, tris: v.info.tris, high: v.info.height || sz.y, skinned, other, ms: Math.round(ms), bones: bones.length, mv, nan, sig,
          clips: r.clips.map((c) => c.name), dur: Object.fromEntries(r.clips.map((c) => [c.name, +c.duration.toFixed(3)])), atk: pz(clip('attack')), sp: pz(clip('special')), blink: (clip('blink') || { tracks: [] }).tracks.map((t) => t.name) };
        r.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
      return out; }, fam);
    const ids = Object.keys(F), all = (fn, msg) => { const b = ids.filter((id) => !fn(F[id], id)); ok(!b.length, 'families ' + fam[0] + ' to ' + fam[fam.length - 1] + ': ' + msg + (b.length ? '  NOT: ' + b.slice(0, 6).map((id) => id + ' ' + JSON.stringify([F[id].errors, F[id].tris, F[id].skinned, F[id].atk, F[id].sp, F[id].mv, F[id].ms]).slice(0, 200)).join('; ') : '')); };
    ok(ids.length === fam.length * 3, fam.length + ' families, ' + ids.length + ' forms built by the game’s renderer');
    all((f, id) => f.blocks === PINNED[id].blocks, 'every form is exactly the approved sculpt, block for block');
    all((f) => f.ok && !f.nan.length, 'all validate: rig, size, feet on the ground, centred, face to the front, every clip back at rest');
    all((f) => f.tris <= 20000, 'within the budget of 20,000 triangles (largest ' + Math.max(...ids.map((id) => F[id].tris)) + ')');
    all((f) => f.other === 0 && f.skinned >= 1 && f.skinned <= (f.glass ? 3 : 2), 'one skinned mesh each, plus glow, plus glass where it has any');
    all((f) => f.ms < 1500, 'each is sculpted and built without a stall (slowest ' + Math.max(...ids.map((id) => F[id].ms)) + ' ms here)');
    all((f) => CLIPS.every((c) => f.clips.includes(c)) && Object.keys(DUR).every((c) => Math.abs(f.dur[c] - DUR[c]) < 0.011) && Math.abs(f.atk - 0.34) < 0.01 && Math.abs(f.sp - 0.4) < 0.01, 'the full clip set on the battle contract: attacks land at 0.34 s, specials at 0.40 s');
    all((f) => f.lids > 0 && !f.lidsIn2D && f.blink.length && f.blink.every((t) => /^lid.*\.scale$/.test(t)), 'all have eyelids, hidden in 2D, and the blink moves nothing else');
    all((f) => f.bones >= 3 && Object.keys(f.mv).every((c) => f.mv[c] >= 2), 'their parts move in every clip, not only the whole body');
    ok(['idle', 'move', 'attack', 'special', 'hit', 'victory', 'defeat'].every((k) => new Set(ids.map((id) => F[id].sig[k])).size === ids.length), 'no animation is shared: every form has its own idle, gait, attack, special, hit, victory and defeat' + ['idle', 'move', 'attack', 'special', 'hit', 'victory', 'defeat'].map((k) => { const at = {}; ids.forEach((id) => (at[F[id].sig[k]] = at[F[id].sig[k]] || []).push(id)); return Object.values(at).filter((x) => x.length > 1).map((x) => ' ' + k + ' ' + x.join('=')).join(''); }).join(''));
    const by = fam.map((l) => [l, l + '2', l + '3'].map((id) => F[id])), odd = (fn) => fam.filter((l, i) => !fn(...by[i]));
    const o1 = odd((a, b, c) => a.dur.idle < b.dur.idle && b.dur.idle < c.dur.idle); ok(!o1.length, 'later forms breathe with more weight (idle I < II < III)' + o1.map((x) => ' ' + x).join(''));
    const o2 = odd((a, b, c) => a.high < b.high && b.high < c.high && c.high >= a.high * 1.12); ok(!o2.length, 'each stage stands taller, the third at least an eighth taller than the first' + o2.map((x) => ' ' + x + ' ' + [x, x + '2', x + '3'].map((id) => F[id].high.toFixed(2)).join('/')).join(''));
    const o3 = odd((a, b, c) => c.n > b.n && c.n > a.n && b.n > a.n * 0.95 && a.blocks !== b.blocks); ok(!o3.length, 'and is a sculpture of its own, not the same one scaled: the third form has the most blocks' + o3.map((x) => ' ' + x + ' ' + [x, x + '2', x + '3'].map((id) => F[id].n).join('/')).join(''));
  }

  /* ================= 4. in the running game ================= */
  if (ONLY.indexOf('4') >= 0) {
    await page.evaluate(() => { A.Perf.reportSlow = () => {}; A.Perf.autoSaver = false; const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.avatar.made = true; s.starter = 'lumifern'; s.flags.r2 = true; s.settings.creatures3d = true; s.settings.sfx = true; s.res.food = s.res.gold = 9000; s.struct.hatchery = true; Object.assign(s.buildings.hatchery, { level: 3, state: 'built' });
      ['lumifern', 'kairyu', 'pentric', 'stormcrest3'].forEach((id, i) => A.Rules.addAmina(s, id, 12 + i)); A.Rules.drain(); if (A.UI.queue) A.UI.queue.length = 0; A.State.save(); A.UI.showIsland(); A.Audio.unlock(); A.Audio.setPrefs({ sfx: true, music: false }); });
    await page.waitForSelector('#world'); await page.waitForTimeout(800); await page.evaluate(() => A.UI.closeAll());
    const fight = (ps, es) => page.evaluate(async ({ ps, es }) => { const Bt = A.Rules.Battle, f = Bt.fighter(ps, 30), e = Bt.fighter(es, 30); [f, e].forEach((x) => { x.hpMax *= 50; x.hp = x.hpMax; }); f.spd = 999; e.atk = 1; const played = []; const m0 = A.Audio.monster; A.Audio.monster = function (sp, cue, o) { const r = m0.call(this, sp, cue, o); played.push(sp + ':' + cue + (r ? '' : '-skipped')); return r; };
      if (A.UI.B) A.UI.leaveBattle(() => {}); A.UI.closeAll(); A.UI.startBattle({ kind: 'test', b: Bt.create([f], e, { rng: () => 0.5 }), d: 'heartwood', label: 't', finish: () => {} });
      const nap = (ms) => new Promise((r) => setTimeout(r, ms)); for (let i = 0; i < 120 && !(A.UI.B.stage && A.UI.B.stage.is3d && !A.UI.B.busy); i++) await nap(100); const M = await A.C3D.load(); let draws = 0;
      for (const id of A.Data.SPECIES[ps].abil) { for (let i = 0; i < 120 && A.UI.B.busy; i++) { draws = Math.max(draws, M.stats().drawCalls); await nap(100); } const b = document.querySelector('.abtn.ready[data-id="' + id + '"]'); if (b) b.click(); await nap(500); }
      for (let i = 0; i < 120 && A.UI.B.busy; i++) { draws = Math.max(draws, M.stats().drawCalls); await nap(100); } const d = A.UI.B.stage.debug(); A.Audio.monster = m0; const o = { is3d: !!A.UI.B.stage.is3d, draws, log: d.log.filter((x) => /^move/.test(x)), played, moves: A.Data.SPECIES[ps].abil }; A.UI.leaveBattle(() => {}); return o; }, { ps, es });
    for (const [a, b] of [['pentric', 'zapshoal'], ['stormcrest3', 'forgadon3'], ['voidloom3', 'chromex3'], ['nightbriar2', 'mirageel2']]) { const r = await fight(a, b);
      ok(r.is3d && r.moves.every((m) => r.log.includes('move:p:' + m)) && r.log.some((x) => /^move:e:/.test(x)) && r.played.includes(a + ':attack') && r.draws > 0 && r.draws <= 85, a + ' against ' + b + ': both moves play in 3D, the foe answers, it has a voice, ' + r.draws + ' draws at most' + (r.moves.every((m) => r.log.includes('move:p:' + m)) ? '' : ' ' + JSON.stringify(r).slice(0, 400))); }
    await page.evaluate(() => { A.UI.closeAll(); A.UI.showIsland(); }); await page.waitForTimeout(500);
    await page.evaluate(() => { const i = A.State.state.aminas.find((a) => a.sp === 'pentric'); A.UI.closeAll(); A.UI.detail('pentric', { uid: i.uid }); }); await page.waitForSelector('.viewer3d.live canvas');
    ok(await page.evaluate(() => /Pentric/.test(document.querySelector('.overlay').textContent) && /Electric/.test(document.querySelector('.overlay').textContent)), 'the detail screen shows Pentric live in 3D, as Electric');
    await page.evaluate(() => { const s = A.State.state; A.UI.closeAll(); A.UI.hSel = [s.aminas[0].uid, s.aminas[1].uid]; A.UI.hSlot = 0; A.UI.hatchery(); });
    ok((await page.$$('.hx-choice')).length === 3, 'Light and Water parents offer three eggs: the original recipe and both families');
    await page.click('.hx-choice[data-sp="luminaut"]'); ok(await page.evaluate(() => document.querySelector('.hx-choice.on').dataset.sp === 'luminaut' && !/Luminaut/.test(document.querySelector('.overlay').textContent)), 'tapping one picks it; its name stays a mystery until it has hatched once');
    await page.click('[data-act="hStart"]'); await page.click('[data-act="hbConfirm"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => A.State.state.eggs.length === 1 && A.State.state.eggs[0].sp === 'luminaut'), 'and that is the egg that is laid');
    const col = await page.evaluate(async () => { A.UI.closeAll(); A.UI.collection(); await new Promise((r) => setTimeout(r, 600)); const im = [...document.querySelectorAll('.overlay .card img')]; return { cards: document.querySelectorAll('.overlay .card').length, lazy: im.every((x) => x.loading === 'lazy'), chips: document.querySelectorAll('.colbar .fchip').length, oneRow: new Set([...document.querySelectorAll('.colbar .fchip')].map((x) => Math.round(x.getBoundingClientRect().top))).size === 1 }; });
    ok(col.cards === 318 && col.lazy, 'the Collection lists all 318 forms and loads a portrait only when its card comes near');
    ok(col.chips === 11 && col.oneRow, 'with its ten element filters on one line of a phone held sideways');
  }
  ok(errors.length === 0 && missing.length === 0, 'no script errors and no missing files' + errors.concat(missing).slice(0, 3).map((x) => ' | ' + x).join(''));
  await browser.close(); srv.close(); console.log((fail ? 'FAILED' : 'PASSED') + ': ' + pass + ' passed, ' + fail + ' failed (browser-uncommon24)'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('ERROR ' + e.message); process.exit(1); });
