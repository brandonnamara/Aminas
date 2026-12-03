// Verifies one generated release folder in place: node verify-artifact.js <dist> [<compare-dist>]
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm');
const D = path.resolve(process.argv[2]), CMP = process.argv[3] && path.resolve(process.argv[3]);
let pass = 0, fail = 0; const ok = (c, m) => { (c ? pass++ : fail++); console.log((c ? '  ok  ' : 'FAIL  ') + m); };
const walk = (d, b = '') => fs.readdirSync(path.join(d, b), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(d, path.join(b, e.name)) : [path.join(b, e.name).split(path.sep).join('/')]);
const files = walk(D), sha = (f, d = D) => crypto.createHash('sha256').update(fs.readFileSync(path.join(d, f))).digest('hex');
const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(D, 'build-info.js'), 'utf8'), ctx); const B = ctx.window.AMINAS_BUILD;
const inv = JSON.parse(fs.readFileSync(path.join(D, 'asset-inventory.json'), 'utf8')); const list = inv.assets;
ok(B.version === '1.0.0' && B.channel === 'prod' && B.dev === false && B.schema === 6, 'build-info: version ' + B.version + ', channel ' + B.channel + ', developer tools ' + (B.dev ? 'ON' : 'off') + ', save schema ' + B.schema + ', build ' + B.id);
const data = fs.readFileSync(path.join(D, 'src/data.js'), 'utf8');
ok(/D\.VERSION = '1\.0\.0';/.test(data) && /D\.DEV_TOOLS = false;/.test(data) && !/D\.DEV_TOOLS = true/.test(data), "src/data.js: D.VERSION = '1.0.0', D.DEV_TOOLS = false");
const bad = list.filter((e) => !fs.existsSync(path.join(D, e.path)) || sha(e.path) !== e.sha256 || fs.statSync(path.join(D, e.path)).size !== e.bytes);
ok(list.length === 210 && bad.length === 0, 'asset hashes: all ' + list.length + ' inventoried files match their SHA-256 and size' + (bad.length ? ' (bad: ' + bad.slice(0, 5).map((e) => e.path).join(', ') + ')' : ''));
const listed = new Set(list.map((e) => e.path)), extra = files.filter((f) => !listed.has(f));
ok(extra.join() === 'sw.js' || extra.sort().join() === ['asset-inventory.json', 'sw.js'].join() , 'no file outside the inventory except the generated service worker: ' + extra.join(', '));
const devPat = /(^|\/)(tests?|tools|docs|deploy|node_modules|\.git)\/|\.env|ui-dev|bench|\.map$|\.test\.js$|package(-lock)?\.json$|vercel\.json$|\.md$/i;
// reviewed: src/ui-dev8.js is the player-facing avatar/wallet interface built in the "Dev 8" phase (no developer tools in it);
// the vendored three.js README is its provenance notice beside the LICENSE, shipped on purpose (tools/build-release.js)
const reviewed = { 'src/ui-dev8.js': 1, 'src/vendor/three-0.170.0/README.md': 1 };
const dev = files.filter((f) => devPat.test(f) && !reviewed[f]); ok(dev.length === 0 && !/DEV_TOOLS/.test(fs.readFileSync(path.join(D, 'src/ui-dev8.js'), 'utf8')), 'no developer files (tests, tools, docs, deploy, .env, source maps, package files, developer panels): ' + (dev.join(', ') || 'none') + '; reviewed and kept: ' + Object.keys(reviewed).join(', '));
const text = files.filter((f) => /\.(js|css|html|json|webmanifest|txt)$/.test(f));
const secret = []; text.forEach((f) => { const t = fs.readFileSync(path.join(D, f), 'utf8'); [/-----BEGIN [A-Z ]*PRIVATE KEY/, /\b(sk|pk)_(live|test)_[0-9a-zA-Z]{10,}/, /\bgh[pousr]_[0-9A-Za-z]{20,}/, /\bAKIA[0-9A-Z]{16}\b/, /\bAIza[0-9A-Za-z_-]{30,}/, /\bxox[baprs]-[0-9A-Za-z-]{10,}/, /vercel_[0-9a-zA-Z]{20,}/i, /(api[_-]?key|client[_-]?secret|access[_-]?token|password)\s*[:=]\s*['"][^'"]{8,}/i, /brandonnamara|@gmail\.com|\/home\/claude/i].forEach((re) => { const m = t.match(re); if (m) secret.push(f + ': ' + m[0].slice(0, 40)); }); });
ok(secret.length === 0, 'no secrets, keys, tokens, private paths or account names in ' + text.length + ' text files' + (secret.length ? ': ' + secret.join(' | ') : ''));
const ext = []; text.filter((f) => !/LICENSE|licen[cs]e/i.test(f)).forEach((f) => { const t = fs.readFileSync(path.join(D, f), 'utf8'); for (const m of t.matchAll(/(?:src|href)\s*=\s*["'](https?:)?\/\/[^"']+|import\s*\(?\s*["']https?:\/\/[^"']+|fetch\(\s*["']https?:\/\/[^"']+|url\(\s*["']?https?:\/\/[^)"']+/g)) ext.push(f + ': ' + m[0].slice(0, 80)); });
ok(ext.length === 0, 'no external dependency: no script, style, import, fetch or url() to another site' + (ext.length ? ': ' + ext.slice(0, 5).join(' | ') : ''));
const three = files.filter((f) => /vendor\/three/.test(f)); ok(three.some((f) => /three\.module(\.min)?\.js$/.test(f)) && three.some((f) => /LICENSE/i.test(f)), 'three.js is local (' + three.filter((f) => /\.js$/.test(f)).length + ' files under vendor/three) with its LICENSE');
const lic = three.find((f) => /LICENSE/i.test(f)); ok(lic && /MIT License/.test(fs.readFileSync(path.join(D, lic), 'utf8')) && /three\.js authors/i.test(fs.readFileSync(path.join(D, lic), 'utf8')), 'licence notice: ' + lic + ' (MIT, "three.js authors")');
const idx = fs.readFileSync(path.join(D, 'index.html'), 'utf8'); const mfPath = (idx.match(/rel="manifest" href="([^"]+)"/) || [])[1]; const mf = mfPath && JSON.parse(fs.readFileSync(path.join(D, mfPath), 'utf8'));
ok(mf && mf.name === 'Aminas: Light & Shadow' && mf.display === 'standalone' && /landscape/.test(mf.orientation) && mf.start_url && mf.scope && mf.icons.length >= 4 && mf.icons.every((i) => fs.existsSync(path.join(D, path.dirname(mfPath), i.src))), 'manifest ' + mfPath + ': "' + (mf && mf.name) + '", ' + (mf && mf.display) + ', ' + (mf && mf.orientation) + ', start ' + (mf && mf.start_url) + ', scope ' + (mf && mf.scope) + ', ' + (mf && mf.icons.length) + ' icons present');
ok(/apple-touch-icon/.test(idx) && /apple-mobile-web-app-capable|mobile-web-app-capable/.test(idx), 'Home Screen tags and Apple touch icon in index.html');
const sw = fs.readFileSync(path.join(D, 'sw.js'), 'utf8'); ok(sw.includes(B.id) && sw.includes('aminas-app-') && /addEventListener\(['"]fetch/.test(sw) && list.every((e) => sw.includes(e.path)), 'service worker: names build ' + B.id + ', handles fetch, and lists all ' + list.length + ' files');
ok(!/three\.js authors/.test(idx) && files.filter((f) => /^src\/.*\.js$/.test(f)).every((f) => { const t = fs.readFileSync(path.join(D, f), 'utf8'); const lines = t.split('\n'); return lines.length > 3 || t.length < 4000; }), 'unminified: every game script keeps its source lines');
if (CMP) { const cl = walk(CMP).filter((f) => f !== 'vercel.json' && !f.startsWith('.')); const all = [...new Set([...cl, ...files])]; const differ = all.filter((f) => !fs.existsSync(path.join(D, f)) || !fs.existsSync(path.join(CMP, f)) || sha(f) !== sha(f, CMP)).sort();
  ok(differ.join() === ['asset-inventory.json', 'build-info.js', 'src/data.js', 'sw.js'].join(), 'against ' + path.basename(path.dirname(CMP)) + '/' + path.basename(CMP) + ': only ' + differ.join(', ') + ' differ (the version stamp and what records it)'); }
console.log('\nartifact ' + B.id + ': ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
