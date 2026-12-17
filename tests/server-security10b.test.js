// Stage 10B: security of the local servers used by the tests and developer tools (Node only; no browser, no game code).
//  1. request resolution (tests/safe-path.js), the rules every local server now uses
//  2. the shared test server (tests/server.js) over raw TCP, so paths reach it exactly as sent (a browser or fetch()
//     would normalise ".." first): valid files load; missing files and directories 404; "..", encoded "..", a similarly
//     named sibling folder and symbolic links leading outside 404 and never leak a byte; malformed encoding 400 and the
//     server keeps running
//  3. the shared server listens on IPv4 loopback only (lsof, plus connections to ::1 and this Mac's LAN addresses)
//  4. every independent server in the suites and developer tools binds 127.0.0.1, uses safe-path.js and no localhost URL
// Run: node tests/server-security10b.test.js
const fs = require('fs'), path = require('path'), os = require('os'), net = require('net'), cp = require('child_process');
const SP = require('./safe-path'), serve = require('./server');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m); } else { fail++; console.log('FAIL  ' + m); } };
const ROOT = path.join(__dirname, '..');

// a serving folder with neighbours it must never expose
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'aminas10b-'))), SITE = path.join(T, 'site');
const SECRET = 'TOP-SECRET-10B-' + process.pid;
const put = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
put(path.join(SITE, 'index.html'), '<!doctype html><html><body>site index</body></html>');
put(path.join(SITE, 'a.js'), 'console.log("a");\n');
put(path.join(SITE, 'sub/b.css'), 'body{color:#123}\n');
put(path.join(SITE, 'file with space.txt'), 'spaced\n');
put(path.join(SITE, 'été.txt'), 'unicode\n');
put(path.join(SITE, '..dots.txt'), 'leading dots inside the root\n');
fs.mkdirSync(path.join(SITE, 'sub/empty'), { recursive: true });
put(path.join(T, 'secret.txt'), SECRET + ' parent');
put(path.join(T, 'site-sibling/secret.txt'), SECRET + ' sibling');
put(path.join(T, 'outside/secret2.txt'), SECRET + ' outside dir');
fs.symlinkSync(path.join(SITE, 'a.js'), path.join(SITE, 'link-in.js'));              // inside -> inside: allowed
fs.symlinkSync(path.join(T, 'secret.txt'), path.join(SITE, 'link-out.txt'));         // inside -> outside file
fs.symlinkSync(path.join(T, 'outside'), path.join(SITE, 'link-dir'));                // inside -> outside folder
fs.symlinkSync('../site-sibling/secret.txt', path.join(SITE, 'link-rel.txt'));       // relative link to the sibling
fs.symlinkSync(path.join(SITE, 'nowhere.js'), path.join(SITE, 'link-broken.js'));    // dangling link

// raw HTTP/1.1 request; resolves { status, type, body } or { error }
const raw = (port, target) => new Promise((res) => { const c = net.connect({ host: '127.0.0.1', port }); let buf = Buffer.alloc(0);
  c.on('connect', () => c.write('GET ' + target + ' HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n'));
  c.on('data', (d) => (buf = Buffer.concat([buf, d]))); c.on('error', (e) => res({ error: e.code }));
  c.on('close', () => { const s = buf.toString('latin1'), i = s.indexOf('\r\n\r\n'), head = s.slice(0, i), m = /^HTTP\/1\.1 (\d+)/.exec(head);
    let body = buf.slice(Buffer.byteLength(s.slice(0, i + 4), 'latin1')); if (/transfer-encoding: chunked/i.test(head)) { const out = []; let k = 0; for (;;) { const e = body.indexOf('\r\n', k); const n = parseInt(body.slice(k, e).toString(), 16); if (!n) break; out.push(body.slice(e + 2, e + 2 + n)); k = e + 4 + n; } body = Buffer.concat(out); }
    res({ status: m ? +m[1] : 0, type: (/content-type: ([^\r\n]+)/i.exec(head) || [])[1], body: body.toString('utf8') }); }); c.setTimeout(5000, () => c.destroy()); });
const probe = (host, port) => new Promise((res) => { const c = net.connect({ host, port, timeout: 2000 }); c.on('connect', () => { c.destroy(); res('connected'); }); c.on('error', (e) => res(e.code)); c.on('timeout', () => { c.destroy(); res('timeout'); }); });

(async () => {
  // 1. resolution rules
  const R = (u) => SP.resolveRequest(SITE, u);
  ok(R('/').status === 200 && R('/').file === path.join(SITE, 'index.html') && R('/a.js?v=3').status === 200 && R('/sub/b.css').status === 200, 'resolve: "/" is index.html; files, query strings and subfolders resolve inside the root');
  ok(R('/file%20with%20space.txt').status === 200 && R('/%C3%A9t%C3%A9.txt').status === 200 && R('/..dots.txt').status === 200, 'resolve: encoded spaces, UTF-8 names and a file whose name starts with ".." inside the root are served');
  ok(R('/missing.js').status === 404 && R('/sub').status === 404 && R('/sub/').status === 404 && R('/sub/empty').status === 404, 'resolve: missing files and directories are 404');
  const esc = ['/../secret.txt', '/%2e%2e/secret.txt', '/%2E%2E%2Fsecret.txt', '/sub/../../secret.txt', '/..%2f..%2f' + path.basename(T) + '%2fsecret.txt', '/../site-sibling/secret.txt', '/%2e%2e/site-sibling/secret.txt', '/..\\secret.txt'];
  ok(esc.every((u) => R(u).status === 404 && !R(u).file), 'resolve: ' + esc.length + ' escapes ("..", encoded "..", encoded "/", the sibling "site-sibling") are 404');
  ok(!SP.inside(SITE, path.join(T, 'site-sibling', 'secret.txt')) && SP.inside(SITE, path.join(SITE, '..dots.txt')) && SP.inside(SITE, SITE) && !SP.inside(SITE, T), 'containment compares whole path segments ("site-sibling" is not inside "site"; "..dots.txt" is)');
  ok(R('/link-in.js').status === 200 && ['/link-out.txt', '/link-dir/secret2.txt', '/link-rel.txt', '/link-broken.js', '/link-dir'].every((u) => R(u).status === 404), 'resolve: a symbolic link to a file inside is served; links to a file, a folder or the sibling outside, and a dangling link, are 404');
  const bad = ['/%', '/%E0%A4%A', '/%zz', '/a%00.js', '/%C0'];
  ok(bad.every((u) => R(u).status === 400 && SP.requestPath(u) === null), 'resolve: malformed percent-encoding and NUL bytes are 400 (' + bad.join(' ') + ')');
  ok(SP.resolveFile(null, '/a.js').status === 404 && SP.resolveFile(path.join(T, 'gone'), '/a.js').status === 404, 'resolve: no root, or a root that does not exist, serves nothing');

  // 2. the shared server, over raw TCP
  const srv = await serve(SITE), port = +new URL(srv.url).port; const get = (t) => raw(port, t);
  const idx = await get('/'), a = await get('/a.js'), css = await get('/sub/b.css?x=1');
  ok(idx.status === 200 && /site index/.test(idx.body) && /text\/html/.test(idx.type) && a.status === 200 && a.body === fs.readFileSync(path.join(SITE, 'a.js'), 'utf8') && /text\/javascript/.test(a.type) && css.status === 200 && /text\/css/.test(css.type), 'server: index.html, a script and a stylesheet load with their content types and exact bytes');
  const sp = await get('/file%20with%20space.txt'), uni = await get('/%C3%A9t%C3%A9.txt'), li = await get('/link-in.js');
  ok(sp.status === 200 && sp.body === 'spaced\n' && uni.status === 200 && uni.body === 'unicode\n' && li.status === 200 && li.body === a.body, 'server: encoded names and an inside symbolic link load');
  const miss = await Promise.all(['/missing.js', '/sub', '/sub/', '/sub/empty'].map(get));
  ok(miss.every((x) => x.status === 404), 'server: missing files and directories are 404 (' + miss.map((x) => x.status).join(',') + ')');
  const escR = await Promise.all(esc.concat(['//etc/passwd', '/%2Fetc%2Fpasswd', '/link-out.txt', '/link-dir/secret2.txt', '/link-rel.txt', '/link-broken.js']).map(get));
  ok(escR.every((x) => x.status === 404 && x.body.indexOf(SECRET) < 0 && x.body.indexOf('root:') < 0), 'server: ' + escR.length + ' traversal, sibling, absolute-path and symbolic-link requests are 404 and leak nothing (' + [...new Set(escR.map((x) => x.status))].join(',') + ')');
  const badR = await Promise.all(bad.map(get));
  ok(badR.every((x) => x.status === 400), 'server: malformed encoding gets HTTP 400 (' + badR.map((x) => x.status).join(',') + ')');
  const after = await get('/a.js');
  ok(after.status === 200 && after.body === a.body, 'server: still serving after the malformed requests (no crash)');

  // 3. loopback only
  const lsof = cp.spawnSync('lsof', ['-nP', '-iTCP:' + port, '-sTCP:LISTEN'], { encoding: 'utf8' }).stdout.trim().split('\n').slice(1);
  ok(srv.url === 'http://127.0.0.1:' + port + '/' && port > 0 && lsof.length === 1 && /IPv4 .* TCP 127\.0\.0\.1:\d+ \(LISTEN\)/.test(lsof[0]), 'server: ephemeral port, URL ' + srv.url + ', one IPv4 listener on 127.0.0.1 (' + (lsof[0] || 'lsof gave nothing').replace(/\s+/g, ' ') + ')');
  const lan = Object.values(os.networkInterfaces()).flat().filter((x) => !x.internal && x.family === 'IPv4').map((x) => x.address);
  const refused = await Promise.all(['::1'].concat(lan).map(async (h) => [h, await probe(h, port)]));
  ok(refused.every(([, r]) => r !== 'connected'), 'server: not reachable on ::1 or this machine\'s network addresses (' + refused.map(([h, r]) => h + ' ' + r).join(', ') + ')');
  srv.close(); const dflt = await serve(), r0 = await raw(+new URL(dflt.url).port, '/index.html'), rEsc = await raw(+new URL(dflt.url).port, '/../' + path.basename(ROOT) + '-x/secret'); dflt.close();
  ok(r0.status === 200 && /<html/i.test(r0.body) && rEsc.status === 404, 'server: with no folder given it still serves the repository (as all 55 suites use it); a sibling-prefix request is 404');

  // 4. every other local server: loopback, safe-path.js, no localhost URL
  const own = ['tests/browser-offline22b.test.js', 'tests/browser-offline22a.test.js', 'tests/browser-offlineplay22b.test.js', 'tests/browser-memory23a.test.js', 'tests/release24.test.js'];
  const tools = ['tools/p22a-perf.js', 'tools/p22b-perf.js', 'tools/p23a-heap.js', 'tools/p23a-retainers.js', 'tools/p23a-saves.js', 'tools/p23a-startup.js', 'tools/p23a-ui-audit.js', 'tools/p23a-work.js'];
  const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  // a listen() whose host is missing or is not the IPv4 loopback literal (or safe-path.js's HOST constant, which is it)
  const wild = (s) => /\.listen\(\s*[\w.]+\s*(\)|,\s*(?!['"]127\.0\.0\.1['"]|HOST\b)\S)/.test(s);
  const check = (f) => { const s = src(f); return /require\('(\.\/|\.\.\/tests\/)safe-path'\)/.test(s) && /listenLoopback\(/.test(s) && !wild(s) && !/http:\/\/localhost/.test(s) && !/decodeURIComponent\(q\.url/.test(s); };
  const badOwn = own.filter((f) => !check(f)), badTools = tools.filter((f) => !check(f));
  ok(badOwn.length === 0, 'the 5 suites with their own servers bind 127.0.0.1 through safe-path.js and resolve requests with it' + (badOwn.length ? ': NOT ' + badOwn.join(', ') : ''));
  ok(badTools.length === 0, 'the 8 developer tools that serve files do the same' + (badTools.length ? ': NOT ' + badTools.join(', ') : ''));
  const vox = src('tools/voxelize-glb.js');
  ok(/srv\.listen\(0, '127\.0\.0\.1'/.test(vox) && !/http:\/\/localhost/.test(vox), 'tools/voxelize-glb.js (serves one fixed file) binds 127.0.0.1 and opens http://127.0.0.1');
  const all = fs.readdirSync(path.join(ROOT, 'tests')).map((f) => 'tests/' + f).concat(fs.readdirSync(path.join(ROOT, 'tools')).map((f) => 'tools/' + f)).filter((f) => /\.(js|mjs)$/.test(f) && f !== 'tests/server-security10b.test.js');
  const stray = all.filter((f) => { const s = src(f); return wild(s) || /'http:\/\/localhost:'/.test(s); });
  ok(stray.length === 0, 'no test or tool file (' + all.length + ' scanned) listens on all interfaces or builds a localhost URL' + (stray.length ? ': ' + stray.join(', ') : ''));

  fs.rmSync(T, { recursive: true, force: true });
  console.log('\n' + (fail ? 'FAILED' : 'PASSED') + ': ' + pass + ' passed, ' + fail + ' failed (server-security10b)'); process.exitCode = fail ? 1 : 0;
})().catch((e) => { console.log('FAIL  crashed: ' + (e && e.stack || e)); process.exit(1); });
