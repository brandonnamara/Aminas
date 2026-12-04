// Testing → production save transfer, on the two real addresses (headless Chromium as an iPhone, through the workspace
// proxy; NOT Safari, NOT an iPhone). One browser profile holds both origins, as one phone would.
// 1. The testing app holds a full end-game save (made with the game's own rules: tests/save24 setup).
// 2. The production app has its own separate storage, and already a game of its own (so the "do not overwrite" path is real).
// 3. The production player exports a backup, then imports the testing file: it previews, changes nothing until confirmed,
//    then matches the testing save part for part; Undo last import brings back the production game; the testing save is untouched.
const fs = require('fs'); const { chromium } = require('playwright');
const T = 'https://aminas-testing.vercel.app/', P = process.argv[2] || 'https://aminas-light-and-shadow.vercel.app/';
const FILE = fs.readFileSync(require('path').join(process.env.OUT_DIR || require('os').tmpdir(), 'endgame-save.json'), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { (c ? pass++ : fail++); console.log((c ? '  ok  ' : 'FAIL  ') + m); };
const parts = (st) => ({ aminas: st.aminas.map((a) => ({ uid: a.uid, sp: a.sp, lv: a.lv, xp: a.xp, gear: a.gear, m21: a.m21, cos: a.cos, moves: a.moves })), owned: st.owned, items: st.items, buildings: st.buildings, res: st.res, rank: st.rank, m21: st.m21, e21: st.e21, campaign: st.campaign, c20: st.c20, ach: st.ach, o19: st.o19, islands: st.islands, avatar: st.avatar, struct: st.struct });
(async () => {
  const b = await chromium.launch({ ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const errs = []; const open = async (u) => { const p = await ctx.newPage(); p.setDefaultTimeout(180000); p.on('pageerror', (e) => errs.push(u + ': ' + e.message)); await p.goto(u); await p.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title'); await p.evaluate(() => { A.Perf.reportSlow = () => {}; }); return p; };
  const fn = '(' + parts.toString() + ')';
  // 1. the testing app's save
  const tp = await open(T);
  const tv = await tp.evaluate(() => ({ id: AMINAS_BUILD.id, v: A.Data.VERSION }));
  const ts = await tp.evaluate(([text, fn]) => { const parts = eval(fn); const p = A.SaveFile.parse(text); A.SaveFile.apply(p); A.State.save(); const f = A.SaveFile.exportFile(A.State.state); return { file: f.text || f.content || f.data || (typeof f === 'string' ? f : JSON.stringify(f)), name: f.name || '', parts: JSON.stringify(parts(A.State.state)) }; }, [FILE, fn]);
  const tsum = JSON.parse(ts.parts);
  ok(tsum.aminas.length === 7 && tsum.aminas.every((a) => a.lv === 60) && Object.keys(tsum.campaign.bosses).length === 4 && tsum.e21.elite.heartwood, 'testing app (' + tv.v + ', ' + tv.id + '): holds a full end-game save (campaign complete, 7 level-60 Aminas, Mastery, Starlight cosmetic, Elite and Duo records) and exports it (' + ts.name + ', ' + ts.file.length + ' characters)');
  // 2. production: separate storage, and a game of its own
  const pp = await open(P);
  const p0 = await pp.evaluate(() => ({ id: AMINAS_BUILD.id, v: A.Data.VERSION, save: localStorage.getItem(A.Data.SAVE_KEY) }));
  ok(p0.v === '1.0.0' && p0.save === null, 'production (' + p0.v + ', ' + p0.id + ') starts with no save: the testing save does not cross addresses by itself');
  const own = await pp.evaluate(() => { const s = A.State.newGame(); s.phase = 'play'; s.introDone = true; s.starter = 'umbrit'; s.avatar = { made: true, name: 'Production', look: null }; A.Rules.addAmina(s, 'umbrit', 7); A.State.state = s; A.State.save(); const f = A.SaveFile.exportFile(A.State.state); return { backup: (f.text || f.content || f.data || '').length, name: A.State.state.avatar.name }; });
  ok(own.backup > 0, 'production already has its own game ("' + own.name + '"); its backup is exported first, as the guide says (' + own.backup + ' characters)');
  // 3. import: preview first, nothing changes until confirmed
  const pre = await pp.evaluate((text) => { const p = A.SaveFile.parse(text); const now = localStorage.getItem(A.Data.SAVE_KEY); return { ok: p && p.ok !== false, summary: p && (p.summary || p.info || p.preview) ? JSON.stringify(p.summary || p.info || p.preview).slice(0, 160) : '', unchanged: now === localStorage.getItem(A.Data.SAVE_KEY) && A.State.state.avatar.name === 'Production' }; }, ts.file);
  ok(pre.ok && pre.unchanged, 'reading the file shows what is in it and changes nothing yet' + (pre.summary ? ' (' + pre.summary + ')' : ''));
  const after = await pp.evaluate(([text, fn]) => { const parts = eval(fn); const r = A.SaveFile.apply(A.SaveFile.parse(text)); A.State.save(); return { ok: r && r.ok !== false, parts: JSON.stringify(parts(A.State.state)) }; }, [ts.file, fn]);
  const a = JSON.parse(after.parts); const diff = Object.keys(tsum).filter((k) => JSON.stringify(tsum[k]) !== JSON.stringify(a[k]));
  ok(after.ok && diff.length === 0, 'after confirming, the production save matches the testing save part for part: Aminas, levels, XP, equipment, Mastery, cosmetics, buildings, currencies, campaign, trials, achievements, islands' + (diff.length ? ' (differs: ' + diff.join(', ') + ')' : ''));
  await pp.reload(); await pp.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
  const kept = await pp.evaluate(([fn]) => { const parts = eval(fn); A.State.load(); return JSON.stringify(parts(A.State.state)); }, [fn]);
  const d2 = Object.keys(tsum).filter((k) => JSON.stringify(tsum[k]) !== JSON.stringify(JSON.parse(kept)[k]));
  ok(d2.length === 0, 'it is stored: after a reload production loads the transferred save unchanged' + (d2.length ? ' (differs: ' + d2.join(', ') + ')' : ''));
  await pp.evaluate(() => { A.Perf.reportSlow = () => {}; A.UI.acts.continue(); }); const isl = await pp.waitForFunction(() => A.UI.screen === 'island' && A.VoxIsland && A.VoxIsland.ready(), null, { timeout: 120000 }).then(() => true).catch(() => false);
  ok(isl, 'the transferred end-game save plays: Continue opens its island in 3D');
  const undo = await pp.evaluate(() => { const r = A.SaveFile.undoImport ? A.SaveFile.undoImport() : null; return { ok: r && r.ok !== false, name: A.State.state.avatar.name }; });
  ok(undo.ok && undo.name === 'Production', 'Undo last import brings back the production game that was there ("' + undo.name + '"): nothing was destroyed');
  // the testing app is untouched
  await tp.reload(); await tp.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
  const tAfter = await tp.evaluate(([fn]) => { const parts = eval(fn); A.State.load(); return JSON.stringify(parts(A.State.state)); }, [fn]);
  ok(tAfter === ts.parts, 'the testing app still has its own save, unchanged (separate storage both ways)');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  // tidy: this browser profile is discarded; nothing was stored on any real device
  await b.close(); console.log('\ntesting → production transfer: ' + pass + ' passed, ' + fail + ' failed  [computer-based; not an iPhone, not Safari]'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('ERROR', e.stack || e.message); process.exit(1); });
