const http = require('http'), fs = require('fs'), path = require('path'); const { resolveRequest, refuse, listenLoopback } = require('./safe-path');
const ROOT = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary' };
// serves the repository (or `root`) on 127.0.0.1 at an ephemeral port; malformed URLs get 400, and paths outside the folder
// ("..", similarly named siblings, symbolic links leading out), directories and missing files 404 (Stage 10B: safe-path.js)
module.exports = (root) => new Promise((res) => { const base = root || ROOT; const s = http.createServer((q, r) => { const x = resolveRequest(base, q.url); if (refuse(r, x)) return; r.writeHead(200, { 'content-type': types[path.extname(x.file)] || 'application/octet-stream' }); fs.createReadStream(x.file).pipe(r); }); listenLoopback(s).then((url) => res({ url, close: () => s.close() })); });
