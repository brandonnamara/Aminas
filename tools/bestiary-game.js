// Pixel Bestiary: screenshots of creatures in the running game at iPhone-landscape size (Chromium, software WebGL; NOT a
// phone), with a throwaway save.  node tools/bestiary-game.js outDir player,player2,... foe  (writes detail, battle, party, island)
const { chromium } = require('playwright'); const serve = require('../tests/server'); const path = require('path'), fs = require('fs');
const [dir, idArg, foe] = process.argv.slice(2), ids = (idArg || 'lumifern,solarbloom,aurelith,umbrit,duskmantle,eclipsar').split(',');
(async () => {
  fs.mkdirSync(dir, { recursive: true }); const srv = await serve(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); page.setDefaultTimeout(120000); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load|GL Driver/.test(m.text())) errs.push(m.text()); });
  await page.goto(srv.url); await page.waitForFunction(() => window.A && A.UI && A.UI.showIsland && A.C3D && A.Showcase);
  await page.evaluate((ids) => { A.Perf.reportSlow = () => {}; A.Perf.autoSaver = false; const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'lumifern'; s.avatar.made = true; s.settings.creatures3d = true; s.settings.quality = 'balanced'; s.settings.sfx = false; s.settings.music = false; ids.forEach((id) => A.Rules.addAmina(s, id, 20)); A.State.save(); A.UI.showIsland(); }, ids);
  await page.waitForSelector('#world'); await page.waitForTimeout(1500); await page.evaluate(() => A.UI.closeAll()); await page.screenshot({ path: path.join(dir, 'island.png') });
  for (const id of ids) {
    await page.evaluate((id) => { const inst = A.State.state.aminas.find((a) => a.sp === id); A.UI.closeAll(); A.UI.detail(id, { uid: inst.uid }); }, id);
    await page.waitForSelector('.viewer3d.live canvas'); await page.waitForTimeout(700); await page.screenshot({ path: path.join(dir, 'detail-' + id + '.png') });
  }
  for (const id of ids) {
    const f2 = foe && foe !== 'pair' ? foe : ids[(ids.indexOf(id) + 3) % ids.length];
    await page.evaluate(async ({ id, foe }) => { const Bt = A.Rules.Battle, f = Bt.fighter(id, 30), e = Bt.fighter(foe, 30); [f, e].forEach((x) => { x.hpMax *= 50; x.hp = x.hpMax; }); f.spd = 999; e.atk = 1; if (A.UI.B) A.UI.leaveBattle(() => {}); A.UI.closeAll();
      A.UI.startBattle({ kind: 'test', b: Bt.create([f], e, {}), d: 'reliquary', label: 't', finish: () => {} }); for (let i = 0; i < 200 && !(A.UI.B.stage && A.UI.B.stage.is3d && !A.UI.B.busy); i++) await new Promise((r) => setTimeout(r, 100)); }, { id, foe: f2 });
    await page.waitForTimeout(900); await page.screenshot({ path: path.join(dir, 'battle-' + id + '.png') });
    const st = await page.evaluate(async () => { const M = await A.C3D.load(); const b = M.bench(12, {}); return b; }); console.log(id, 'vs', f2, JSON.stringify(st));
  }
  console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'no script errors'); await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
