// Pins every creature's voxel model: node tools/pin-models.js  (writes tests/fixtures/bestiary-models.json)
// The model suites compare the game with this file, so a sculpt can never change by accident. Run it only after a
// deliberate change to a sculpt that has been looked at (tools/bestiary-shots.js), then bake that form's portrait again
// (tools/bestiary-bake.js).  blocks: position, colour and glow; parts: the same with the moving part of each block.
const fs = require('fs'), path = require('path'), crypto = require('crypto'); const { load } = require('../tests/harness');
const A = load().A, out = {}; const fnv = (s) => { let a = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { a ^= s.charCodeAt(i); a = Math.imul(a, 16777619) >>> 0; } return a.toString(16); };
Object.values(A.Data.SPECIES).forEach((s) => { const m = A.Voxel.model(s.art.vox, s.art.st), b = [], p = []; m.v.forEach((v, k) => { const r = k + ':' + v.c + ':' + (v.g || 0); b.push(r); p.push(r + ':' + (v.p || '')); });
  out[s.id] = { blocks: fnv(b.sort().join('|')) + '/' + b.length, parts: m.v.size + ':' + crypto.createHash('sha1').update(p.sort().join('|')).digest('hex').slice(0, 12) }; });
fs.writeFileSync(path.join(__dirname, '../tests/fixtures/bestiary-models.json'), '{\n' + Object.keys(out).map((k) => JSON.stringify(k) + ':' + JSON.stringify(out[k])).join(',\n') + '\n}\n');
console.log(Object.keys(out).length + ' models pinned');
