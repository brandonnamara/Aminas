// Pixel Bestiary: renders creatures with the game's own 3D builder (software WebGL, NOT a phone) into one contact sheet
// and prints their model costs.  node tools/bestiary-shots.js out.png id,id,... [yaw,yaw,...] [clip@time] 
// env: CELL (px per picture, default 420), LOD=m (phone level), ABS=1 (one scale for all: compare sizes), COLS (columns, default 3),
// P15=1 (the Phase 15 refined models)
const { chromium } = require('playwright'); const serve = require('../tests/server'); const fs = require('fs'), path = require('path');
const [out, idArg, yawArg, poseArg] = process.argv.slice(2);
const ids = (idArg || 'lumifern,solarbloom,aurelith,umbrit,duskmantle,eclipsar').split(','), yaws = yawArg && yawArg !== '-' ? yawArg.split(',').map(Number) : [null];
const poses = (poseArg || 'idle@0').split(',').map((s) => { const [c, t] = s.split('@'); return { clip: c, t: +t || 0 }; });
(async () => {
  const srv = await serve(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: process.env.LOD === 'm' })).newPage(); page.setDefaultTimeout(300000);
  page.on('pageerror', (e) => console.log('pageerror', e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) console.log('console', m.text()); });
  await page.goto(srv.url); await page.waitForFunction(() => window.A && A.UI && A.C3D);
  const res = await page.evaluate(async ([ids, yaws, poses, CELL, ABS, P15, COLS]) => {
    const C = await import('/src/3d/creature3d.js'), SC = await import('/src/3d/showcase.js'); await import('/src/3d/roster.js');
    try { await import('/src/3d/bestiary.js'); await import('/src/3d/bestiary-forms.js'); await import('/src/3d/uncommon.js'); } catch (e) { console.error('bestiary: ' + e.message); }
    const THREE = C.THREE, D = A.Data, R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(CELL, CELL); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene(); C.studioLights(scene, 'studio'); const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
    const n = yaws.length * poses.length, cv = document.createElement('canvas'); cv.width = CELL * (ids.length > 1 && n === 1 ? Math.min(COLS, ids.length) : n); const cols = cv.width / CELL; cv.height = CELL * Math.ceil(ids.length * n / cols); const g = cv.getContext('2d'); let q = 0; const info = [];
    for (const id of ids) {
      const sp = D.SPECIES[id], t0 = performance.now(), r = C.buildVoxel(sp, P15 ? { proto: true } : undefined), ms = performance.now() - t0, v = C.validate(r.root, r.clips), m = A.Voxel.model((P15 && A.Proto15.voxFor(id)) || sp.art.vox, sp.art.st); let glow = 0; m.v.forEach((x) => { if (x.g > 0.5) glow++; });
      info.push([id, 'blocks', m.v.size, 'glow', glow, 'size', m.max.map((x, i) => x - m.min[i] + 1).join('x'), 'tris', v.info.tris, 'meshes', v.info.meshes, 'parts', Object.keys(m.pivots || {}).filter((p) => !/^lid/.test(p)).length, 'ms', Math.round(ms), v.ok ? 'ok' : JSON.stringify(v.errors)].join(' '));
      scene.add(r.root);
      for (const y of yaws) for (const ps of poses) {
        const mx = new THREE.AnimationMixer(r.root), cl = r.clips.find((c) => c.name === ps.clip); if (cl) { const a = mx.clipAction(cl); a.clampWhenFinished = true; a.setLoop(THREE.LoopOnce); a.play(); mx.setTime(ps.t); }
        r.root.rotation.y = y != null ? y : SC.VIEW_YAW[id] != null ? SC.VIEW_YAW[id] : -0.6; r.root.updateMatrixWorld(true);
        const box = new THREE.Box3(), vv = new THREE.Vector3(); r.root.traverse((o) => { if (!o.isMesh) return; const pos = o.geometry.attributes.position; for (let i = 0; i < pos.count; i += 3) { if (o.isSkinnedMesh) o.getVertexPosition(i, vv); else vv.fromBufferAttribute(pos, i); box.expandByPoint(vv.applyMatrix4(o.matrixWorld)); } });
        const sz = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3()), k = ABS ? 1.9 : Math.max(sz.y, sz.x) * 1.12, d = k / (2 * Math.tan(13 * Math.PI / 180)) + sz.z / 2;
        cam.position.set(ctr.x, ctr.y + d * 0.13, ctr.z + d); cam.lookAt(ctr); R.setClearColor(0x2a1440, 1); R.render(scene, cam); g.drawImage(R.domElement, (q % cols) * CELL, Math.floor(q / cols) * CELL); q++; mx.stopAllAction(); mx.uncacheRoot(r.root);
      }
      scene.remove(r.root); r.root.traverse((x) => { if (x.geometry) x.geometry.dispose(); });
    }
    return { info, url: cv.toDataURL('image/png') };
  }, [ids, yaws, poses, +process.env.CELL || 420, !!process.env.ABS, !!process.env.P15, +process.env.COLS || 3]);
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, Buffer.from(res.url.split(',')[1], 'base64')); res.info.forEach((l) => console.log(l));
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
