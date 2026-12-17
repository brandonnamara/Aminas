// Stage 10B: request handling shared by the local test servers and the developer tools' servers (never part of the game
// or of a release build). It maps a request URL to a file inside a serving folder, or refuses it:
//   400  malformed percent-encoding (decodeURIComponent would throw) or a NUL byte in the path
//   404  anything outside the folder: "..", encoded "..", a similarly named sibling folder ("<root>-x"), or a symbolic
//        link whose target lies outside; also directories and missing files
//   200  a regular file inside the folder (symbolic links are allowed only when they resolve inside it)
// listenLoopback() binds a server to IPv4 loopback on an ephemeral port and gives back the matching URL.
const fs = require('fs'), path = require('path');
const HOST = '127.0.0.1';

// true when `f` is `root` itself or lies below it (compares whole path segments, so "/a/root-x" is not inside "/a/root")
function inside(root, f) { const rel = path.relative(root, f); return rel === '' || (rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel)); }

// the decoded request path ('/' becomes '/index.html'), or null when the URL cannot be decoded safely
function requestPath(url) {
  let p; try { p = decodeURIComponent(String(url == null ? '/' : url).split('?')[0]); } catch (e) { return null; }
  if (p.indexOf('\0') >= 0) return null;
  return p === '/' ? '/index.html' : p;
}

// { status: 200, file } for a servable file inside `root`, otherwise { status: 404 }
function resolveFile(root, p) {
  if (!root || typeof p !== 'string') return { status: 404 };
  const base = path.resolve(root), f = path.join(base, p);
  if (!inside(base, f)) return { status: 404 };
  let real, realBase; try { realBase = fs.realpathSync(base); real = fs.realpathSync(f); } catch (e) { return { status: 404 }; }
  if (!inside(realBase, real)) return { status: 404 };
  let st; try { st = fs.statSync(real); } catch (e) { return { status: 404 }; }
  return st.isFile() ? { status: 200, file: f } : { status: 404 };
}

// both steps: { status: 400 } | { status: 404, path } | { status: 200, path, file }
function resolveRequest(root, url) {
  const p = requestPath(url); if (p === null) return { status: 400, path: null };
  const r = resolveFile(root, p); r.path = p; return r;
}

// answers a refused request (400 or 404); returns true when it did
function refuse(res, r) { if (r.status === 200) return false; if (r.status === 400) { res.writeHead(400, { 'content-type': 'text/plain' }); res.end('bad request'); } else { res.writeHead(404); res.end(); } return true; }

const listenLoopback = (srv) => new Promise((res) => srv.listen(0, HOST, () => res('http://' + HOST + ':' + srv.address().port + '/')));

module.exports = { HOST, inside, requestPath, resolveFile, resolveRequest, refuse, listenLoopback };
