const crypto = require('crypto'); const U = 'https://aminas-testing.vercel.app/';
(async () => { const inv = await (await fetch(U + 'asset-inventory.json', { cache: 'no-store' })).json(); let ok = 0, bad = [];
  for (const a of inv.assets) { const r = await fetch(U + a.path); const b = Buffer.from(await r.arrayBuffer()); const h = crypto.createHash('sha256').update(b).digest('hex');
    if (r.status === 200 && h === a.sha256 && b.length === a.bytes) ok++; else bad.push(a.path + ' ' + r.status); }
  const extra = []; for (const p of ['tests/run-all.js', 'tools/build-release.js', 'docs/PHASE22B.md', 'src/bench.js', 'src/voxel-proto15.js', '.git/config', 'package.json', '.env.local', 'vercel.json']) { const r = await fetch(U + p); if (r.status !== 404) extra.push(p + ' ' + r.status); }
  console.log('build ' + inv.build + ': ' + ok + '/' + inv.assets.length + ' files match their SHA-256 and size' + (bad.length ? '; MISMATCH ' + bad.slice(0, 5).join(', ') : ''));
  console.log('developer/private paths served: ' + (extra.length ? extra.join(', ') : 'none (all 404)')); })();
