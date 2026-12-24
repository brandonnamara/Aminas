// Pixel Bestiary: bakes portraits from the game's own 3D models (same mesh, material and light as the battle), so a card
// always matches the creature.  node tools/bestiary-bake.js [id,id,...|all]  -> assets/portraits/<id>.webp (320 px)
// Same framing as tools/voxel-bake.js: transparent, facing right, feet near the lower edge, a soft contact shadow.
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright'); const serve = require('../tests/server');
const OUT = process.env.OUT || path.join(__dirname, '../assets/portraits');
(async () => {
  const srv = await serve(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage(); page.setDefaultTimeout(300000); page.on('pageerror', (e) => console.log('pageerror', e.message));
  await page.goto(srv.url); await page.waitForFunction(() => window.A && A.UI && A.C3D);
  const arg = process.argv[2] || 'lumifern,solarbloom,aurelith,umbrit,duskmantle,eclipsar';
  const ids = arg === 'all' ? await page.evaluate(() => Object.keys(A.Data.SPECIES).filter((id) => A.Voxel.has(A.Data.SPECIES[id].art.vox))) : arg.split(',');
  await page.evaluate(async () => {
    const C = await import('/src/3d/creature3d.js'), SC = await import('/src/3d/showcase.js'); await import('/src/3d/roster.js'); await import('/src/3d/bestiary.js'); await import('/src/3d/bestiary-forms.js'); await import('/src/3d/uncommon.js');
    const THREE = C.THREE, N = 640, R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(N, N); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.setClearColor(0, 0);
    const scene = new THREE.Scene(); C.studioLights(scene, 'studio'); const cam = new THREE.PerspectiveCamera(20, 1, 0.1, 60);
    window.__bake = (id) => {
      const r = C.buildVoxel(A.Data.SPECIES[id]); scene.add(r.root); r.root.rotation.y = -(SC.VIEW_YAW[id] != null ? SC.VIEW_YAW[id] : -0.7); r.root.updateMatrixWorld(true);
      const pts = [], v = new THREE.Vector3(); r.root.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { if (o.isSkinnedMesh) o.getVertexPosition(i, v); else v.fromBufferAttribute(p, i); pts.push(v.applyMatrix4(o.matrixWorld).clone()); } });
      // fit the drawn shape, not its box: two passes of looking at where the blocks really land in the frame
      let ctr = new THREE.Vector3(0, 0.5, 0), d = 4;
      for (let k = 0; k < 5; k++) { cam.position.set(ctr.x, ctr.y + d * 0.16, ctr.z + d); cam.lookAt(ctr); cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; pts.forEach((p) => { v.copy(p).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }); const h = Math.tan(10 * Math.PI / 180) * d; ctr.x += (x0 + x1) / 2 * h; ctr.y += ((y0 + y1) / 2) * h; d *= Math.max(x1 - x0, y1 - y0) / 1.9; }
      cam.position.set(ctr.x, ctr.y + d * 0.16, ctr.z + d); cam.lookAt(ctr); cam.updateMatrixWorld(true); R.render(scene, cam);
      let x0 = 9, x1 = -9, y0 = 9; pts.forEach((p) => { v.copy(p).project(cam); y0 = Math.min(y0, v.y); if (p.y < 0.25) { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); } });
      const S = 320, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), base = S * (0.5 - y0 / 2), drop = Math.min(S - 6 - base, S), cx = S * (0.5 + (x0 + x1) / 4), rx = Math.max(40, S * (x1 - x0) / 4 * 1.05);
      g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(cx, S - 8 - rx * 0.1, rx, rx * 0.2, 0, 0, Math.PI * 2); g.fill(); g.imageSmoothingQuality = 'high'; g.drawImage(R.domElement, 0, drop, S, S);
      scene.remove(r.root); r.root.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); return cv.toDataURL('image/webp', 0.88); };
  });
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of ids) { const url = await page.evaluate((i) => window.__bake(i), id); const f = path.join(OUT, id + '.webp'); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log('baked', id, fs.statSync(f).size, 'bytes'); }
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
