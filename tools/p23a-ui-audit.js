// Phase 23A: landscape UI audit at representative iPhone sizes, in Chromium (NOT Safari, NOT an iPhone). The safe areas
// of a notch or Dynamic Island and the home indicator are simulated by setting the game's own safe-area variables
// (--sat/--sar/--sab/--sal, normally from env(safe-area-inset-*)). For each screen it checks:
//   - the page never scrolls sideways;
//   - no control (button, [data-act], input, select, a) sits inside a simulated unsafe strip (notch side, home indicator);
//   - tap sizes: the effective tap areas the game gives each control (UI.tapAreas, Phase 21A: a near-miss goes to the
//     nearest control, grown towards 44 × 44 px but never into a neighbour's area); how many are under 44 and 32 px;
//   - no control is pushed off-screen outside a scrolling container.
// Screenshots go to docs/audit23a/ui/. Run: node tools/p23a-ui-audit.js [--build <dir>]
'use strict';
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const ROOT = path.join(__dirname, '..'); const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SHOTS = path.resolve(ROOT, arg('--shots', 'docs/audit23a/ui')), OUT = path.resolve(ROOT, arg('--out', 'docs/audit23a/ui-audit.json'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// landscape CSS sizes; insets as iOS reports them in landscape (left/right for the notch side, bottom for the home indicator)
const DEVICES = [
  { id: 'iPhone SE (3rd gen)', w: 667, h: 375, sal: 0, sar: 0, sab: 0 },
  { id: 'iPhone 13 mini', w: 812, h: 375, sal: 50, sar: 50, sab: 21 },
  { id: 'iPhone 15', w: 852, h: 393, sal: 59, sar: 59, sab: 21 },
  { id: 'iPhone 15 Pro Max', w: 932, h: 430, sal: 59, sar: 59, sab: 21 },
];
let BUILD = arg('--build', null);
if (!BUILD) { BUILD = fs.mkdtempSync(path.join(os.tmpdir(), 'p23aui-')); const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/build-release.js'), '--dev', '--out', BUILD], { encoding: 'utf8' }); if (r.status) throw new Error(r.stdout + r.stderr); }
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(BUILD, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise((r) => srv.listen(0, r)); const url = 'http://localhost:' + srv.address().port + '/';
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const results = [], errors = [];
  for (const D of DEVICES) {
    const ctx = await browser.newContext({ viewport: { width: D.w, height: D.h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const page = await ctx.newPage(); page.setDefaultTimeout(120000); page.on('pageerror', (e) => errors.push(D.id + ': ' + e.message)); const ev = (f, a) => page.evaluate(f, a);
    await page.goto(url); await page.waitForFunction(() => window.A && A.UI && A.UI.screen === 'title');
    await ev((D) => { const s = document.documentElement.style; s.setProperty('--sal', D.sal + 'px'); s.setProperty('--sar', D.sar + 'px'); s.setProperty('--sab', D.sab + 'px'); s.setProperty('--sat', '0px'); }, D);
    await ev(() => { A.Perf.reportSlow = () => {}; const s = A.UI.devScenarios.t21cAura.make(); s.settings.sfx = s.settings.music = false; A.State.state = s; A.State.sanitize(s); A.State.save(); A.UI.showIsland(true); });
    await page.waitForFunction(() => A.VoxIsland && A.VoxIsland.ready()); await sleep(1200); await ev(() => { A.UI.closeAll(); A.UI.queue.length = 0; document.querySelectorAll('.toast').forEach((t) => t.remove()); });
    const check = async (screen, open) => {
      await ev(() => { A.UI.closeAll(); document.querySelectorAll('.toast').forEach((t) => t.remove()); }); if (open) { await ev(open); } await sleep(900);
      const r = await ev((D) => {
        const W = innerWidth, H = innerHeight, out = { sideways: document.documentElement.scrollWidth > W + 1 || document.body.scrollWidth > W + 1, inUnsafe: [], offscreen: [], under44: 0, under32: 0, controls: 0, small: [] };
        const top = [...document.querySelectorAll('#modal-root .overlay')].pop(); const scope = top || document.body;
        const els = [...scope.querySelectorAll('button, [data-act], input, select, a[href], [role=button]')];
        const scroller = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX) && (p.scrollHeight > p.clientHeight + 2 || p.scrollWidth > p.clientWidth + 2)) return p; } return null; };
        for (const el of els) {
          const b = el.getBoundingClientRect(), cs = getComputedStyle(el); if (b.width < 2 || b.height < 2 || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
          if (el.closest('[hidden], .hidden')) continue;
          const sc = scroller(el); let v = b; if (sc) { const s = sc.getBoundingClientRect(); if (b.bottom < s.top || b.top > s.bottom || b.right < s.left || b.left > s.right) continue;   // scrolled out of its list: reachable by scrolling
            v = { left: Math.max(b.left, s.left), right: Math.min(b.right, s.right), top: Math.max(b.top, s.top), bottom: Math.min(b.bottom, s.bottom), width: b.width, height: b.height }; }   // only the part the list shows can be touched
          out.controls++;
          const name = (el.id ? '#' + el.id : '') + (el.dataset.act ? '[' + el.dataset.act + ']' : '') + ' "' + (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24) + '"';
          const m = Math.min(b.width, b.height); if (m < 44) { out.under44++; if (m < 32) { out.under32++; if (out.small.length < 8) out.small.push(name + ' ' + Math.round(b.width) + '×' + Math.round(b.height)); } }
          if ((v.left < D.sal - 1 && v.right > 0) || (v.right > W - D.sar + 1 && v.left < W) || (v.bottom > H - D.sab + 1 && v.top < H)) out.inUnsafe.push(name + ' @' + Math.round(b.left) + ',' + Math.round(b.top) + ' ' + Math.round(b.width) + '×' + Math.round(b.height));
          if (!sc && (b.right > W + 1 || b.bottom > H + 1 || b.left < -1 || b.top < -1)) out.offscreen.push(name);
        }
        // effective tap areas (Phase 21A touch slop); risky controls (purchases, confirmations) need a direct hit, so their own box is their area
        out.eff44 = 0; out.eff32 = 0; out.effSmall = []; out.risky = 0;
        const areas = A.UI.tapAreas ? A.UI.tapAreas() : [];
        for (const a of areas) { const r = a.r || a.area || a; const el = a.el || a.e; const w = (r.right - r.left) || r.width, h = (r.bottom - r.top) || r.height; if (!(w > 0 && h > 0)) continue;
          const risky = el && A.UI.tapRisky && A.UI.tapRisky(el); let m = Math.min(w, h); if (risky) { const b = el.getBoundingClientRect(); m = Math.min(b.width, b.height); out.risky++; }
          const lab = el ? ((el.id ? '#' + el.id : '') + (el.dataset.act ? '[' + el.dataset.act + ']' : '') + ' "' + (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 20) + '" ' + Math.round(w) + '×' + Math.round(h) + (risky ? ' (direct hit)' : '')) : '?';
          if (m < 44) (out.effAll = out.effAll || []).push(lab); // 23B closeout: every area under 44 px, for review
          if (m < 44) { out.eff44++; if (m < 32) { out.eff32++; if (out.effSmall.length < 8 && el) out.effSmall.push(((el.id ? '#' + el.id : '') + (el.dataset.act ? '[' + el.dataset.act + ']' : '') + ' "' + (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 20) + '" ' + Math.round(w) + '×' + Math.round(h) + (risky ? ' (direct hit)' : ''))); } } }
        out.areas = areas.length; out.inUnsafe = out.inUnsafe.slice(0, 8); out.offscreen = out.offscreen.slice(0, 8); return out;
      }, D);
      r.device = D.id; r.screen = screen; results.push(r);
      await page.screenshot({ path: path.join(SHOTS, D.id.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '--' + screen.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '.jpg'), type: 'jpeg', quality: 70 });
      console.log(D.id.padEnd(20) + screen.padEnd(22) + ' areas ' + String(r.areas).padStart(3) + '  effective <44 ' + String(r.eff44).padStart(3) + '  <32 ' + String(r.eff32).padStart(2) + '  unsafe ' + r.inUnsafe.length + '  offscreen ' + r.offscreen.length + (r.sideways ? '  SIDEWAYS SCROLL' : ''));
    };
    await check('island HUD');
    await check('building controls', () => A.UI.enterBuild());
    await ev(() => { if (A.UI.bm) A.UI.exitBuild(); });
    await check('dungeon list', () => A.UI.dungeons(null, 'heartwood'));
    await check('endgame hub', () => A.UI.endgame());
    await check('collection', () => A.UI.collection());
    await check('creature details', () => A.UI.detail(A.State.state.aminas[0].sp));
    await check('equipment (Forge)', () => A.UI.forge());
    await check('cosmetic shop', () => A.UI.mastery('shop'));
    await check('settings', () => A.UI.settings());
    await check('moving your save', () => { A.UI.settings(); document.querySelector('[data-act="sv22Move"]').click(); });
    // a battle, its HUD, then dialogue
    await ev(() => { A.UI.closeAll(); const s = A.State.state; if (s.run) A.Rules.abandonRun(s); A.Rules.startRun(s, 'forgottenroad', s.aminas.slice(0, 3).map((a) => a.uid), {}); A.UI.nextEncounter(); });
    await sleep(1200); await ev(() => { const b = [...document.querySelectorAll('#modal-root .overlay button')].find((x) => /fight|begin|enter|battle/i.test(x.textContent) && !/back|leave/i.test(x.textContent)); if (b) b.click(); });
    await page.waitForFunction(() => A.UI.screen === 'battle' && A.UI.B && !A.UI.B.busy, null, { timeout: 60000 }).catch(() => {});
    await check('battle HUD', () => {});
    await ev(() => { const s = A.State.state; if (s.run) A.Rules.abandonRun(s); A.UI.B && (A.UI.B.over = true); A.UI.endBattleStage && A.UI.endBattleStage(); A.UI.B = null; A.UI.showIsland(true); });
    await page.waitForFunction(() => A.UI.screen === 'island', null, { timeout: 60000 }).catch(() => {}); await sleep(800);
    await ev(() => A.UI.playScene('v_confront', () => {})); await sleep(1500);
    await check('dialogue (story scene)', () => {});
    await ctx.close();
  }
  fs.writeFileSync(OUT, JSON.stringify({ note: 'Chromium landscape at iPhone CSS sizes with simulated safe areas; not Safari or an iPhone. Sizes are the control\'s own box; padding around it can make the effective target larger.', results, errors }, null, 1));
  console.log('errors: ' + (errors.length ? [...new Set(errors)].slice(0, 4).join(' | ') : 'none')); await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
