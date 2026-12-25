/* Aminas — the Pixel Bestiary standard: realistic animals built entirely from three-dimensional pixels.
   This file holds the shared sculpting kit (A.Voxel.bestiary) and the two starter lines, Lumifern (a rabbit that grows
   into a sun-winged beast) and Umbrit (a fox that grows into a moon-winged one), all three forms of each, sculpted to
   the approved Pixel Bestiary sheet. Loaded after the older sculpts: registering a line here replaces its old builder,
   so the battle, the viewer, cards, portraits and island critters all use the same model.
   The rules of the standard:
   - anatomy first: skull, muzzle, cheeks, neck, shoulders, haunches, paired limbs with elbows and hocks;
   - faces are drawn pixel by pixel: a socket cut into the skull, a heavy angular brow over it, a small hard-edged eye,
     a snout of the species' own shape. No glossy round eyes, lashes, blush or human smiles;
   - broad, calm colour areas in the model; the variation from block to block comes from the 3D material (creature3d.js),
     so it costs no triangles;
   - every part that should move is its own part with a joint where the animal has one.
   Coordinates: x forward (the creature faces +x), y up, z to its left. Sizes below are in design units; `s` scales them
   to blocks. */
(function (root) {
  'use strict';
  const A = root.A, V = A && A.Voxel, K = V && V.kit; if (!V || !K) return;
  V.EARLIER = Object.assign({}, V.SPECIES);   // the sculpts before this standard: only the older prototypes (developer switch A.Proto15) are still made from them
  const R = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min;
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v) => max(0, min(1, v));
  const add = K.add, norm = K.norm, glow = K.glow;
  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const B = (V.bestiary = {});

  /* ================================================================== the sculpting kit */
  // S(m, s): a sculptor for model m at scale s. All positions and sizes are in design units.
  B.sculptor = function (m, s) {
    const S = { m, s };
    const w = (p) => [p[0] * s, p[1] * s, p[2] * s];
    S.w = w;
    S.part = (name, fn) => { const was = m.part; m.part = name; try { fn(); } finally { m.part = was; } };
    S.joint = (name, at, parent, o) => m.pivot(name, w(at), parent || null, o);
    S.sym = (fn) => { fn(1, 'L'); fn(-1, 'R'); };
    // superellipsoid: n = 2 round, 3+ blocky and angular
    S.blob = (c, r, col, n, mode) => { const C = w(c), Q = w(r), e = n || 2.4;
      m.fill([C[0] - Q[0], C[1] - Q[1], C[2] - Q[2], C[0] + Q[0], C[1] + Q[1], C[2] + Q[2]], (x, y, z) => Math.pow(abs((x - C[0]) / Q[0]), e) + Math.pow(abs((y - C[1]) / Q[1]), e) + Math.pow(abs((z - C[2]) / Q[2]), e) <= 1, col, mode); };
    // a limb: tapered capsules through a list of [x, y, z, radius]; col(x, y, z, t) with t along the whole limb
    S.limb = (pts, col, mode) => { const n = pts.length - 1; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1];
      m.capsule(w(a), w(b), a[3] * s, b[3] * s, typeof col === 'function' ? (x, y, z, t) => col(x, y, z, (i + t) / n) : col, mode); } };
    // a smooth curve through points of any length (radius and other values interpolate with it)
    S.curve = (pts, n) => { const out = [], N = pts.length; for (let i = 0; i <= n; i++) { const u = (i / n) * (N - 1), k = min(N - 2, Math.floor(u)), t = u - k, p0 = pts[max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[min(N - 1, k + 2)];
      out.push(p1.map((_, a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t))); } return out; };
    // one lock of fur, a leaf, a feather: a tapered spike lying along dir
    S.tuft = (b, d, len, r, col, mode) => { const p = w(b), dir = norm(d); m.capsule(p, add(p, dir, len * s), r * s, max(0.42, r * s * 0.22), col, mode); };
    // a row of locks from a to b, lengths alternating so the edge is ragged like fur
    S.row = (a, b, n, dir, len, r, cols) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5, d = typeof dir === 'function' ? dir(t) : dir; S.tuft(mix3(a, b, t), d, len * (i % 2 ? 0.78 : 1), r, cols[i % cols.length]); } };
    // a thin curved sheet along a curve: pts [x,y,z], side(t) the direction across it, half(t) its half width (units),
    // th its thickness in blocks; col(t, a, b) with a -1..1 across and b the layer from its face (0 = the inner face)
    S.sheet = (pts, side, half, th, col) => { const n = pts.length - 1; for (let i = 0; i <= n; i++) { const t = i / n, p = w(pts[i]), q = w(pts[min(n, i + 1)]), o = w(pts[max(0, i - 1)]), tan = norm([q[0] - o[0], q[1] - o[1], q[2] - o[2]]);
      let sv = side(t); const dt = sv[0] * tan[0] + sv[1] * tan[1] + sv[2] * tan[2]; sv = norm([sv[0] - tan[0] * dt, sv[1] - tan[1] * dt, sv[2] - tan[2] * dt]); const nv = cross(tan, sv), h = half(t) * s; if (h <= 0) continue;
      const na = max(1, Math.ceil(h * 2)); for (let j = -na; j <= na; j++) { const a = j / na; for (let b = 0; b < th; b++) { const c = col(t, a, b); if (c == null) continue; const x = p[0] + sv[0] * a * h + nv[0] * b, y = p[1] + sv[1] * a * h + nv[1] * b, z = p[2] + sv[2] * a * h + nv[2] * b;
        S.put(x, y, z, c); } } } };
    S.put = (x, y, z, c) => { if (typeof c === 'string') m.set(x, y, z, c, 0); else if (c.t) m.glass(x, y, z, c.c); else m.set(x, y, z, c.c, c.g); };
    // a flat triangle fan sheet (bat wings): from the wrist W to the edge a-b, its edge drawn in by sag; col(r, q)
    S.web = (W, a, b, sag, col) => { const o = w(W), p = w(a), q = w(b), L = max(Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]), Math.hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2])), E = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), nr = Math.ceil(L * 1.8), nq = Math.ceil(E * 1.8);
      for (let i = 0; i <= nq; i++) { const u = i / nq, lim = 1 - sag * 4 * u * (1 - u), e = mix3(p, q, u); for (let j = 0; j <= nr; j++) { const r = j / nr; if (r > lim) break; const c = col(r / lim, u); if (c == null) continue; const v = mix3(o, e, r); if (!m.has(R(v[0]), R(v[1]), R(v[2]))) S.put(v[0], v[1], v[2], c); } } };

    /* ---- heads. A head has its own upright grid, tipped by a slope (whole blocks per column), so eyes and brows stay
       crisp however low it hangs. at: skull centre; test and colour functions get design units local to the skull. */
    S.head = (at, slope) => {
      const O = w(at).map(R), H = { at, slope: slope || 0 }, dip = (lx) => R((slope || 0) * lx);
      H.world = (x, y, z) => [O[0] + R(x * s), O[1] + R(y * s) - dip(R(x * s)), O[2] + R(z * s)];
      H.unit = (x, y, z) => [at[0] + x, at[1] + y - (slope || 0) * x, at[2] + z];   // for S.tuft and joints, in body units
      H.fill = (bb, test, col, mode) => { for (let x = Math.floor(bb[0] * s); x <= Math.ceil(bb[3] * s); x++) for (let y = Math.floor(bb[1] * s); y <= Math.ceil(bb[4] * s); y++) for (let z = Math.floor(bb[2] * s); z <= Math.ceil(bb[5] * s); z++) {
        if (!test(x / s, y / s, z / s)) continue; const X = O[0] + x, Y = O[1] + y - dip(x), Z = O[2] + z, h = m.has(X, Y, Z); if ((mode === 'paint' && !h) || (mode === 'under' && h)) continue; if (mode === 'carve') { m.set(X, Y, Z, null); continue; }
        const c = typeof col === 'function' ? col(x / s, y / s, z / s) : col; if (c != null) S.put(X, Y, Z, c); } };
      H.blob = (c, r, col, n, mode) => { const e = n || 3; H.fill([c[0] - r[0], c[1] - r[1], c[2] - r[2], c[0] + r[0], c[1] + r[1], c[2] + r[2]], (x, y, z) => Math.pow(abs((x - c[0]) / r[0]), e) + Math.pow(abs((y - c[1]) / r[1]), e) + Math.pow(abs((z - c[2]) / r[2]), e) <= 1, col, mode); };
      // a tapering muzzle from x0 to x1: half widths, bottoms and tops at both ends, squared-off edges
      H.wedge = (x0, x1, hw, bot, top, col, n) => { const e = n || 4; H.fill([x0, min(bot[0], bot[1]), -max(hw[0], hw[1]), x1, max(top[0], top[1]), max(hw[0], hw[1])], (x, y, z) => { const k = clamp((x - x0) / (x1 - x0)), h = lerp(hw[0], hw[1], k), b = lerp(bot[0], bot[1], k), t = lerp(top[0], top[1], k); return Math.pow(abs(z / h), e) + Math.pow(abs((y - (b + t) / 2) / ((t - b) / 2)), e) <= 1; }, col); };
      H.side = (lx, ly, sd) => { const X = O[0] + lx, Y = O[1] + ly - dip(lx); for (let d = R(12 * s); d >= 0; d--) if (m.has(X, Y, O[2] + sd * d)) return d; return -1; };
      // a cell on the side of the face, given in whole blocks from the skull centre; out: how far proud (+) or sunk (-)
      H.cell = (lx, ly, sd, c, out) => { const d = H.side(lx, ly, sd); if (d < 0) return; S.put(O[0] + lx, O[1] + ly - dip(lx), O[2] + sd * (d + (out || 0)), c); };
      /* the eye: rows of letters (top row first; the last letter is nearest the nose), cut into a socket.
         keys maps a letter to a colour or {c,g}; '.' leaves the fur. The socket floor is as deep as the shallowest cell,
         so the brow and cheek stand proud of it. Lids are hidden blocks that a blink draws over the eye. */
      H.eye = (px, py, rows, keys, lid, lidPart, parent) => S.sym((sd, side) => { const W = rows[0].length, x0 = R(px * s), y0 = R(py * s); let floor = 1e9; const cells = [];
        rows.forEach((r, j) => { for (let i = 0; i < W; i++) { if (r[i] === '.') continue; const lx = x0 + i, ly = y0 - j, d = H.side(lx, ly, sd); if (d < 0) continue; cells.push([lx, ly, r[i], d]); floor = min(floor, d); } });
        const cap = cells.map((c) => c[3]).sort((a, b) => a - b)[Math.floor(cells.length * 0.3)]; floor = max(floor, cap - 1);
        let top = -1e9, sx = 0; cells.forEach(([lx, ly, k, d]) => { const X = O[0] + lx, Y = O[1] + ly - dip(lx), f = min(floor, d); for (let q = d; q > f; q--) m.set(X, Y, O[2] + sd * q, null); S.put(X, Y, O[2] + sd * f, keys[k]); top = max(top, Y); sx += X; m.hide(lidPart + side, X, Y, O[2] + sd * (f + 1), lid); });
        if (cells.length) m.pivot(lidPart + side, [sx / cells.length, top + 1, O[2] + sd * (floor + 1)], parent || 'head', { lid: true }); });
      /* the same for a face that looks straight ahead (apes, golems, masks): the front of the head at a height and a side */
      H.front = (ly, lz) => { for (let lx = R(16 * s); lx >= -R(6 * s); lx--) if (m.has(O[0] + lx, O[1] + ly - dip(lx), O[2] + lz)) return lx; return null; };
      H.cellF = (ly, lz, c, out) => { const lx = H.front(ly, lz); if (lx != null) S.put(O[0] + lx + (out || 0), O[1] + ly - dip(lx), O[2] + lz, c); };
      // rows run from the outer corner to the nose; pz: blocks between the eye and the middle of the face
      H.eyeF = (pz, py, rows, keys, lid, lidPart, parent) => S.sym((sd, side) => { const W = rows[0].length, y0 = R(py * s); let floor = 1e9; const cells = [];
        rows.forEach((r, j) => { for (let i = 0; i < W; i++) { if (r[i] === '.') continue; const lz = sd * (pz + W - 1 - i), lx = H.front(y0 - j, lz); if (lx == null) continue; cells.push([lx, y0 - j, lz, r[i]]); floor = min(floor, lx); } });
        const cap = cells.map((c) => c[0]).sort((a, b) => a - b)[Math.floor(cells.length * 0.35)]; floor = max(floor, cap - 1); let top = -1e9, sz = 0;
        cells.forEach(([lx, ly, lz, k]) => { const f = min(floor, lx), Y = O[1] + ly - dip(lx), Z = O[2] + lz; for (let q = lx; q > f; q--) m.set(O[0] + q, Y, Z, null); S.put(O[0] + f, Y, Z, keys[k]); top = max(top, Y); sz += Z; m.hide(lidPart + side, O[0] + f + 1, Y, Z, lid); });
        if (cells.length) m.pivot(lidPart + side, [O[0] + floor + 1, top + 1, sz / cells.length], parent === undefined ? 'head' : parent, { lid: true }); });
      H.browF = (z0, z1, y0, y1, col, thick, out) => S.sym((sd) => { for (let lz = z0; lz <= z1; lz++) { const t = (lz - z0) / max(1, z1 - z0), y = R(lerp(y0, y1, t) * s); for (let q = 0; q < (thick || 2); q++) for (let o = 1; o <= (out || 1); o++) H.cellF(y + q, sd * lz, typeof col === 'function' ? col(t, q) : col, o === 1 ? 1 : 1); } });
      // a line drawn across the front of the face: f(lz) -> height in units
      H.lipF = (w, f, c) => { for (let lz = -w; lz <= w; lz++) H.cellF(R((typeof f === 'function' ? f(lz) : f) * s), lz, c, 0); };
      // the brow: a slab standing proud of the face from x0 to x1 (units), its height sloping from y0 to y1
      H.brow = (x0, x1, y0, y1, col, under, thick) => S.sym((sd) => { for (let lx = R(x0 * s); lx <= R(x1 * s); lx++) { const t = (lx - x0 * s) / ((x1 - x0) * s), y = R(lerp(y0, y1, t) * s); for (let q = 0; q < (thick || 2); q++) { H.cell(lx, y + q, sd, typeof col === 'function' ? col(t, q) : col, 1); } if (under) H.cell(lx, y - 1, sd, under, 0); } });
      // cheek fur: stepped rows of blocks swept back from the jaw, each its own length
      H.cheeks = (rows, col) => S.sym((sd) => rows.forEach(([x0, x1, y, z0, z1, h], i) => { H.fill([min(x0, x1), y, -9, max(x0, x1), y + (h || 1.2), 9], (x, yy, z) => { if (yy < y || yy > y + (h || 1.2) || x < min(x0, x1)) return false; const t = clamp((x - x0) / (x1 - x0)), zz = lerp(z0, z1, t), th = lerp(1.3, 0.55, t); return z * sd > 0 && abs(abs(z) - zz) <= th; }, (x, yy, z) => col(clamp((x - x0) / (x1 - x0)), i)); }));
      return H;
    };
    return S;
  };
  // fur: a base colour with a lighter back, a darker underside and a few quiet patches (two-block clusters)
  B.fur = (p, lo, hi) => (x, y, z) => { const t = clamp((y - lo) / (hi - lo)) + (V.hash(x >> 2, 0, z >> 2, 21) - 0.5) * 0.12; return t < 0.14 ? p.deep : t < 0.4 ? p.shade : t > 0.86 ? p.light : p.base; };

  /* ================================================================== LUMIFERN — the light rabbit */
  const L = { fur: { base: '#e2b698', light: '#eecdb4', pale: '#fae6d6', shade: '#c8947a', deep: '#9c6c54' }, leaf: ['#7f9a16', '#97b324', '#657d10', '#aec83a'], pink: ['#dc6a82', '#c8526c', '#ea8c9e'], gold: '#ffab14', goldD: '#d97f0a', goldL: '#ffd35c', brow: '#6b3f1f', sock: '#2c160c' };
  const EYE_L = { K: L.sock, B: '#4a2a14', D: '#2f7a12', G: glow('#3f9c14', 0.8), H: glow('#7fdc2c', 0.8), W: glow('#e8ffc4', 0.8), P: '#0e2408' };
  const goldG = (c) => glow(c || '#c9962a', 0.7);

  // the rabbit's skull: short blunt muzzle, heavy brow, stepped cheek fur, a pink nose set into the tip
  function rabbitHead(S, at, st) {
    const H = S.head(at, 0), f = L.fur, { m, s } = S;
    const skin = (x, y, z) => (y > 3.4 ? f.light : y < -2.6 ? f.pale : f.base);
    H.blob([-0.4, 0.4, 0], [5.4, 5, 5], skin, 2.7);
    H.wedge(2, 8.8, [4.9, 2.6], [-4.4, -4.1], [3.3, 0.4], (x, y) => (y < -2.2 ? f.pale : y > 1 ? f.light : f.base), 3.4);
    H.cheeks([[1.5, -4.6, -5, 3.9, 4.4, 1], [2.2, -7.6, -4, 4.7, 6.2, 1], [1.2, -5.2, -3, 5, 5.4, 1], [1.4, -9.4, -2, 5.4, 7.2, 1], [-0.4, -5.6, -1, 5.1, 5.7, 1], [-0.8, -8.2, 0, 5.3, 6.8, 1], [-1.4, -5.6, 1, 5, 5.6, 1]], (t, i) => (t > 0.72 ? f.pale : i % 2 ? f.light : f.base));
    // nose, the split lip under it and a short straight mouth line
    H.fill([7.4, -1.4, -2, 11, 1, 2], (x, y, z) => y > -1.3 && abs(z) <= (y > -0.4 ? 1.5 : 0.6), (x, y, z) => (y > -0.4 ? L.pink[2] : L.pink[1]), 'paint');
    H.fill([7.9, -3.2, -1, 11, -1.2, 1], (x, y, z) => abs(z) < 0.5 && y > -2.7 && y < -1.2, '#7a4a3a', 'paint');
    S.sym((sd) => { for (let x = 6.4; x <= 9; x += 0.5) H.cell(R(x * s), R((-2.7 + (x < 7.2 ? 0.6 : 0)) * s), sd, '#8a5a48', 0); });
    // brow and eye
    const eye = st === 1 ? ['KKKKKK', 'KHWGPK', 'KGHGPK', 'KDGGPK', '.KKKK.'] : st === 2 ? ['KKKKKKK', 'KHWWGPK', 'KGHWGPK', 'KDGGPPK', '.KKKKK.'] : ['KKKKKKK', 'KHWWGPK', 'KGHHGPK', '.DGGPK.'];
    H.eye(st === 3 ? 0.4 : 0.8, 1.5, eye, EYE_L, f.shade, 'lid');
    H.brow(-0.8, 6.6, st === 1 ? 2.5 : 2.7, 1.9, (t, q) => (q ? f.light : L.brow), null, 2);
    S.joint('head', H.unit(-3.5, -4, 0), 'neck'); S.joint('mouth', H.unit(9.2, -2.4, 0), 'head');
    return H;
  }
  // rabbit ears: a cupped leaf of fur, rose inside, dipped in leaf green; two joints so the tips can trail
  function rabbitEar(S, sd, side, pts, face, wid, tip, n, arch) {
    const c = S.curve(pts, n), f = L.fur, k1 = R(n * 0.5), half = (t) => wid * Math.pow(sin(PI * clamp(0.1 + t * 0.86)), 0.7);
    S.joint('ear' + side, pts[0], 'head'); S.joint('earTip' + side, c[k1], 'ear' + side);
    const col = (t, a, b) => { const edge = abs(a) > 1 - 1.15 / max(1.2, half(t) * S.s), g = t + (V.hash(R(t * 12), R(a * 3), 1, 5) - 0.5) * 0.12 + (a > 0 ? 0.05 : -0.02);
      if (g > tip || (arch && g > 0.3 && (b === 2 || (edge && a * sd * arch > 0)))) return L.leaf[V.hash(R(t * 10), R(a * 2), 2, 5) < 0.3 ? 3 : 1];
      if (b === 0 && !edge) return t < 0.12 ? L.pink[1] : L.pink[0]; if (b === 0) return f.pale; return b === 2 ? f.shade : f.light; };
    [[0, k1, 'ear' + side], [k1, n, 'earTip' + side]].forEach(([i0, i1, name]) => S.part(name, () => S.sheet(c.slice(i0, i1 + 1), () => cross(face, [0, 1, 0]).map((v, i) => v + [0.0, 0.0, 0][i]), (t) => half((i0 + t * (i1 - i0)) / n), 3, (t, a, b) => col((i0 + t * (i1 - i0)) / n, a, b === 0 ? 2 : b === 2 ? 0 : 1))));
  }
  // the golden sprig on the brow: a few hard-edged leaves; taller and branching with each form
  function crown(S, H, st) {
    S.joint('crown', H.unit(2.6, 4.6, 0), 'head');
    S.part('crown', () => {
      const G = (a, b, r) => { const p = S.w(H.unit(a[0], a[1], a[2])), q = S.w(H.unit(b[0], b[1], b[2])); S.m.capsule(p, q, r * S.s, 0.45, (x, y, z, t) => (t > 0.7 ? L.goldL : V.hash(x, y, z, 2) < 0.3 ? L.goldD : L.gold)); };
      G([4.4, 2.6, 0], [3.4, 5.2, 0], 1.1);
      S.sym((sd) => { G([4, 3.6, sd * 0.8], [2.4, 5.6, sd * 3.2], 0.85); G([3.4, 4.6, sd * 2], [0.4, 5.8, sd * 4.4], 0.75); G([3.2, 4.8, sd * 1.4], [2.4, 7.6 + st * 0.4, sd * 2.6], 0.7); });
      G([3.6, 4.6, 0], [2.8, 8 + st * 0.8, 0], 0.8);
      if (st === 3) { const pts = [[2.8, 8, 0], [1.6, 11, 0.8], [2.2, 13.4, -0.4], [0.6, 16.4, 0.4]]; for (let i = 0; i < 3; i++) G(pts[i], pts[i + 1], 0.95); G([1.8, 10.5, 0.5], [3.8, 13.6, 1.6], 0.75); G([2, 12.6, 0], [0, 13.8, -2], 0.7); S.sym((sd) => G([2.4, 6.4, sd * 1.8], [0.6, 10.4, sd * 3.4], 0.8)); }
    });
  }
  // the sun it wears: a round boss in a ring of rays, standing on the chest
  function sun(S, c, r, rays) {
    const C = S.w(c), Q = r * S.s;
    S.m.fill([C[0] - 1, C[1] - Q * 2.4, C[2] - Q * 2.4, C[0] + 2, C[1] + Q * 2.4, C[2] + Q * 2.4], (x, y, z) => { const dy = y - C[1], dz = z - C[2], d = Math.hypot(dy, dz); if (d <= Q) return x <= C[0] + (d < Q * 0.72 ? 2 : 1); const a = Math.atan2(dz, dy) / (2 * PI) * rays, k = abs(a - R(a)) * 2 * PI / rays * d; return x <= C[0] && d < Q * (R(a) % 2 ? 1.9 : 2.3) && k < max(0.55, (1 - (d - Q) / (Q * 1.4)) * 0.42 * Q); },
      (x, y, z) => { const d = Math.hypot(y - C[1], z - C[2]); return d < Q * 0.72 ? goldG('#d98a10') : d <= Q ? L.goldD : L.gold; });
  }
  // a leaf-cloak over neck, shoulders and spine
  const leafy = (S, list, len, r) => list.forEach(([b, d], i) => S.tuft(b, d, len * (0.85 + V.hash(i, 3, 1, 8) * 0.35), r, (x, y, z, t) => (t > 0.72 ? L.leaf[3] : L.leaf[i % 2])));
  // gauze wings: a rim and veins of light, thin amber panes between
  function gauze(S, name, parent, rootP, dir, across, len, wid, tipLeaf) {
    const D = norm(dir), n = R(len * S.s * 1.7), pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(add(add(rootP, D, len * t), [0, 1, 0], -1.6 * t * t * len * 0.06)); }
    S.joint(name, rootP, parent);
    const half = (t) => wid * Math.pow(sin(PI * clamp(0.02 + Math.pow(t, 1.25) * 0.94)), 0.8) + 0.3 + t * 0.3;
    // veins: a strong main one, side veins leaving it at a slant, and nothing else, so the panes stay clear
    const vein = (t, v, h) => abs(v - h * 0.16) < 0.3 || (h > 2.6 && t > 0.2 && t < 0.9 && ((t * len * S.s - abs(v - h * 0.16) * 1.1) % (len * S.s * 0.24)) < 0.5);
    S.part(name, () => S.sheet(pts, () => across, half, 1, (t, a) => { const h = half(t) * S.s, v = a * h;
      if (tipLeaf && t > 0.94) return L.leaf[1];
      if (h - abs(v) < 0.62 || t > 0.975) return goldG(); if (vein(t, v, h)) return goldG('#b06a10');
      return { c: t < 0.4 ? '#f0a45c' : t < 0.7 ? '#d8906a' : '#b98088', t: 1 }; }));
  }
  // a tail that curls: fur outside, leaf and gold on the inside of the curl; four joints
  function curlTail(S, pts, centre, n, inner) {
    const c = S.curve(pts, n), f = L.fur, cc = S.w(centre), seg = [0, 0.27, 0.52, 0.76, 1].map((t) => R(t * n)), names = ['tail', 'tail2', 'tail3', 'tail4'];
    names.forEach((nm, k) => S.joint(nm, c[seg[k]], k ? names[k - 1] : 'hips'));
    names.forEach((nm, k) => S.part(nm, () => { for (let i = seg[k]; i < seg[k + 1]; i++) { const a = c[i], b = c[i + 1], A1 = S.w(a), ra = a[3] * S.s, t = i / n, dA = Math.hypot(A1[0] - cc[0], A1[1] - cc[1]);
      S.m.capsule(A1, S.w(b), ra, b[3] * S.s, (x, y, z) => { const q = (dA - Math.hypot(x - cc[0], y - cc[1])) / ra, h = V.hash(x >> 2, y >> 2, z >> 2, 13); if (inner && q > 0.3 && t > 0.08) return q > 0.62 && t > 0.42 ? '#e8b33a' : L.leaf[h < 0.4 ? 0 : 1]; return q < -0.45 ? f.pale : q < -0.1 ? f.light : f.base; }); } }));
  }
  // golden thorn-vines on the legs of the third form: a zigzag standing one block proud
  function vine(S, part, pts) { S.part(part, () => { for (let i = 0; i < pts.length - 1; i++) S.m.capsule(S.w(pts[i]), S.w(pts[i + 1]), 0.6, 0.5, (x, y, z, t) => (t > 0.8 ? L.goldL : L.gold)); }); }

  // the standing rabbit-beast of forms II and III
  function lumifernBeast(st) {
    const m = new V.Model(), big = st === 3, s = big ? 0.98 : 1.06, S = B.sculptor(m, s), f = L.fur, fur = (lo, hi) => B.fur(f, lo * s, hi * s);
    const hipY = big ? 19 : 17.5, shY = big ? 20.5 : 18.5, hipX = big ? -10 : -8, shX = big ? 6.5 : 5.5;
    S.joint('hips', [hipX + 2, hipY, 0], null); S.joint('chest', [shX - 3, shY, 0], null); S.joint('neck', [shX + 1.5, shY + 3.5, 0], 'chest');
    // trunk: deep chest, tucked waist, strong haunches
    S.part('core', () => S.limb([[hipX, hipY, 0, 5], [-2, hipY + 0.3, 0, 4.3], [shX, shY, 0, 5.5]], fur(12, 26)));
    S.part('hips', () => S.blob([hipX, hipY - 0.2, 0], [5.2, 5.6, 4.9], fur(12, 25), 2.3));
    S.part('chest', () => { S.blob([shX, shY - 0.4, 0], [5.4, 6.2, 5.2], fur(12, 27), 2.3); });
    // legs: shoulder, elbow, wrist / hip, knee, hock; green paws with three toes
    const paw = (x, z, oy) => { const y = oy || 0; S.blob([x + 0.7, y + 1.5, z], [2.6, 1.7, 2.2], L.leaf[1], 2.8); for (let i = -1; i <= 1; i++) { S.blob([x + 2.5, y + 1.2, z + i * 1.45], [1.3, 1.4, 0.72], i ? L.leaf[1] : L.leaf[3], 3); } };
    S.sym((sd, side) => {
      const fz = sd * 3.7, bz = sd * 3.9, fF = sd > 0 ? 1.6 : -1.4, bF = sd > 0 ? 1.6 : -1.4, lift = !big && sd > 0, x0 = shX + 0.8 + fF, x1 = x0 + 1.1;
      S.joint('legF' + side, [x0, shY - 3, fz], 'chest'); const el = lift ? [x0 + 2.8, 10.6, fz] : [x0 - 0.3, 9, fz], wr = lift ? [x0 + 5.4, 7.6, fz] : [x1 - 0.4, 2.6, fz]; S.joint('shinF' + side, el, 'legF' + side);
      S.part('legF' + side, () => S.limb([[x0 - 0.6, shY - 2.6, fz, 2.9], el.concat(1.95)], fur(3, 22)));
      S.part('shinF' + side, () => S.limb([el.concat(1.95), wr.concat(1.55)], fur(1, 14))); S.joint('pawF' + side, wr, 'shinF' + side); S.part('pawF' + side, () => paw(wr[0] - 0.2, fz, lift ? wr[1] - 3.4 : 0));
      const h0 = hipX + bF * 0.4, k = h0 + 2.6, hk = h0 - 2.8 + bF * 0.4, ft = h0 - 0.6 + bF * 0.5;
      S.joint('legB' + side, [h0, hipY - 1, bz], 'hips'); S.joint('shinB' + side, [hk + 0.6, 7.6, bz], 'legB' + side);
      S.part('legB' + side, () => { S.blob([h0 + 0.6, hipY - 2.4, bz * 0.95], [4.4, 5.4, 2.7], fur(8, 24), 2.3); S.limb([[k, 12.6, bz, 2.5], [hk + 0.8, 7.6, bz, 1.75]], fur(3, 20)); });
      S.part('shinB' + side, () => { S.limb([[hk + 0.6, 7.6, bz, 1.75], [ft - 0.6, 2.4, bz, 1.5]], fur(1, 13)); }); S.joint('pawB' + side, [ft - 0.6, 2.4, bz], 'shinB' + side); S.part('pawB' + side, () => paw(ft - 0.6, bz));
    });
    // neck, and the head carried high
    const hd = big ? [shX + 7.6, shY + 17.6, 0] : [shX + 5.6, shY + 13.2, 0];
    S.part('neck', () => S.limb([[shX + 0.6, shY + 2, 0, 4.7], [lerp(shX, hd[0], 0.55), lerp(shY, hd[1], 0.55), 0, 3.6], [hd[0] - 2.4, hd[1] - 3, 0, 3.4]], f.base));
    let H; S.part('head', () => { H = rabbitHead(S, hd, st); });
    crown(S, H, st);
    if (!big) S.sym((sd, side) => rabbitEar(S, sd, side, [H.unit(-1.6, 3.6, sd * 3), H.unit(-4.6, 9.5, sd * 5), H.unit(-8.6, 15.5, sd * 7.4), H.unit(-13.6, 20, sd * 9)], [0.92, 0.1, sd * 0.5], 3.9, 0.66, 44));
    else S.sym((sd, side) => rabbitEar(S, sd, side, [H.unit(-1.8, 3.4, sd * 3), H.unit(-5.4, 8.6, sd * 7), H.unit(-10.6, 9.6, sd * 12), H.unit(-15, 4.4, sd * 15.4), H.unit(-18.4, -1.6, sd * 17), H.unit(-22, -3, sd * 17.4), H.unit(-23.4, 0.4, sd * 16.8)], [0.8, -0.1, sd * 0.35], 3.5, 0.72, 70, 1));
    // chest ruff: ragged layers, paler towards the tips
    const lock = (c) => (x, y, z, t) => (t > 0.62 ? f.pale : t > 0.28 ? f.light : c), rows = big ? 5 : 4;
    S.part('chest', () => { for (let r = 0; r < rows; r++) { const y = shY + (big ? 8.4 : 6.4) - r * 2.9, x = shX + 3.6 - r * 0.1 + (r === 0 ? -0.6 : 0.5), n = 7 - (r > 2 ? r - 2 : 0); for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.3 * (1 - r * 0.09); S.tuft([x + cos(a) * 1.9 - 1.2, y, sin(a) * (4.5 - r * 0.35)], [0.35 + cos(a) * 0.35, -1, sin(a) * 0.5], (big ? 5 : 4.2) - (i % 2) * 0.9, 1.35, lock(r % 2 ? f.base : f.shade)); } } });
    // the leaf cloak: collar, shoulders, then down the spine to the tail
    const cl = []; S.sym((sd) => { for (let i = 0; i < 5; i++) cl.push([[shX + 2.6 - i * 1.6, shY + 6.2 - i * 0.7, sd * (3.6 + (i % 2) * 0.6)], [-0.25 - i * 0.1, -0.9, sd * 0.45]]); for (let i = 0; i < 5; i++) cl.push([[shX + 1.2 - i * 1.9, shY + 3.6 - i * 0.5, sd * (4.7 - i * 0.15)], [-0.5, -0.85, sd * 0.28]]); if (big) for (let i = 0; i < 4; i++) cl.push([[shX + 3 - i * 2, shY + 0.6 - i * 0.2, sd * 5.2], [-0.3, -1, sd * 0.15]]); });
    S.part('chest', () => leafy(S, cl, big ? 4.6 : 4, 1.25));
    const sp = []; for (let i = 0; i < 8; i++) { const x = lerp(shX - 3.5, hipX - 2.5, i / 7), y = lerp(shY + 4.6, hipY + 4.3, i / 7) - sin(i / 7 * PI) * 0.7; [-1, 0, 1].forEach((k) => sp.push([[x, y - abs(k) * 0.5, k * 2], [-1, -0.28 - abs(k) * 0.3, k * 0.4]])); }
    S.part('core', () => leafy(S, sp, 3.7, 1.15));
    S.part('chest', () => sun(S, [shX + (big ? 6.6 : 6.2), shY + (big ? 1.8 : 1.6), 0], big ? 2.7 : 1.9, big ? 12 : 8));
    if (big) { // the mane behind the jaw
      S.part('neck', () => { for (let i = 0; i < 6; i++) S.sym((sd) => S.tuft([hd[0] - 4 - i * 0.9, hd[1] + 1.5 - i * 2.5, sd * 2.7], [-1, -0.25, sd * 0.35], 6, 1.3, i % 2 ? L.leaf[1] : lock(f.base))); });
      // thorn-vines of gold
      S.sym((sd, side) => { const z = sd * 6.1, zz = sd * 5.9, x = shX + (sd > 0 ? 1.6 : 0.1); vine(S, 'shinF' + side, [[x - 2, 8, zz * 0.96], [x + 0.4, 6.6, zz * 1.02], [x - 0.6, 5.2, zz], [x + 2.4, 8.4, zz * 0.8]]); vine(S, 'legF' + side, [[x - 2.2, 15.6, z], [x, 13.8, z * 1.02], [x - 0.8, 12.2, z], [x + 1.4, 14.6, z * 0.98]]); vine(S, 'legB' + side, [[hipX - 2, 20, sd * 6.6], [hipX + 1, 18, sd * 6.9], [hipX + 0.4, 15.6, sd * 6.8], [hipX + 3.4, 17, sd * 6.5]]); vine(S, 'shinB' + side, [[hipX - 3.6, 6.6, sd * 5.8], [hipX - 1.4, 5.2, sd * 5.9], [hipX - 0.4, 7.4, sd * 5.6]]); });
    } else S.sym((sd, side) => vine(S, 'legB' + side, [[hipX + 2.4, 20, sd * 6.2], [hipX + 0.6, 18.4, sd * 6.7], [hipX - 0.2, 16.2, sd * 6.7], [hipX - 1.6, 14.6, sd * 6.5]]));
    // wings: II wears one pair of gauze wings, III two broad pairs
    const back = [shX - 3.4, shY + 4.6];
    S.sym((sd, side) => { const at = [back[0], back[1], sd * 2.4];
      if (!big) { gauze(S, 'wing' + side, 'chest', at, [-0.8, 1.2, sd * 0.5], [0.8, 0.8, sd * 0.05], 22, 3.9); gauze(S, 'wingB' + side, 'chest', [back[0] - 1, back[1] - 0.4, sd * 2.4], [-1, 0.34, sd * 0.6], [0.1, 1, sd * 0.1], 14, 2.3); }
      else { gauze(S, 'wing' + side, 'chest', at, [-0.62, 0.72, sd * 1.0], [0.3, 1, -sd * 0.45], 31, 5.4, true); gauze(S, 'wingB' + side, 'chest', [back[0] - 1.4, back[1] - 0.8, sd * 2.6], [-0.8, 0.06, sd * 1.0], [0.1, 1, sd * 0.1], 26, 4.2, true); } });
    if (!big) curlTail(S, [[hipX - 3, hipY + 1.4, 0, 3], [hipX - 8, hipY - 1.6, 0, 3.4], [hipX - 13.6, hipY - 1.2, 0, 3.9], [hipX - 17.6, hipY + 4, 0, 4.1], [hipX - 15.6, hipY + 9.6, 0, 3.6], [hipX - 10.8, hipY + 9.6, 0, 2.7], [hipX - 9.6, hipY + 6.4, 0, 1.7]], [hipX - 12.4, hipY + 4.6, 0], 40, true);
    else curlTail(S, [[hipX - 3, hipY + 0.6, 0, 3.4], [hipX - 7, hipY - 7, 0, 4], [hipX - 13.6, hipY - 11.6, 0, 4.9], [hipX - 21, hipY - 9, 0, 5.4], [hipX - 24, hipY - 1, 0, 5], [hipX - 20, hipY + 5, 0, 3.9], [hipX - 14.4, hipY + 3.4, 0, 2.5], [hipX - 14, hipY - 0.6, 0, 1.4]], [hipX - 17, hipY - 2.4, 0], 52, true);
    return m;
  }

  // form I: a young rabbit sitting on its haunches, a leaf collar and a round tail
  function lumifernKit() {
    const m = new V.Model(), s = 1.12, S = B.sculptor(m, s), f = L.fur, fur = (lo, hi) => B.fur(f, lo * s, hi * s);
    S.joint('hips', [-4.6, 6, 0], null); S.joint('chest', [2.6, 7.6, 0], null); S.joint('neck', [3.4, 11, 0], 'chest');
    S.part('core', () => S.limb([[-5, 6.4, 0, 5.4], [0, 8.2, 0, 4.9], [3.4, 9, 0, 4.4]], fur(0, 15)));
    S.part('chest', () => S.blob([3.2, 8.4, 0], [4.1, 5.4, 4.3], fur(2, 15), 2.3));
    S.sym((sd, side) => {
      S.joint('legB' + side, [-5.2, 6, sd * 4.4], 'hips'); S.part('legB' + side, () => { S.blob([-4.2, 5.4, sd * 4.6], [4.8, 5, 2.7], (x, y, z) => (y > 8 * s ? f.light : f.base), 2.4); S.limb([[-5.6, 1.5, sd * 5.2, 1.6], [0.2, 1.4, sd * 5.4, 1.6]], f.light); for (let i = -1; i <= 1; i++) S.blob([1.6, 1.2, sd * 5.4 + i * 1.1], [1.2, 1.3, 0.6], i ? f.light : f.pale, 3); });
      const x = 4.8 + (sd > 0 ? 0.5 : -0.4), z = sd * 2.8; S.joint('legF' + side, [x - 0.6, 7.6, z], 'chest'); S.part('legF' + side, () => { S.limb([[x - 0.8, 7.8, z, 2.3], [x + 0.2, 2.2, z, 1.75]], fur(-2, 10)); S.blob([x + 1, 1.3, z], [2.5, 1.5, 2.1], f.light, 2.8); for (let i = -1; i <= 1; i++) S.blob([x + 2.8, 1.1, z + i * 1.25], [1.1, 1.2, 0.6], i ? f.light : f.pale, 3); });
    });
    S.part('neck', () => S.limb([[3.2, 11, 0, 3.8], [5, 14, 0, 3.6]], f.base));
    let H; S.part('head', () => { H = rabbitHead(S, [6.4, 17.6, 0], 1); }); crown(S, H, 1);
    S.sym((sd, side) => rabbitEar(S, sd, side, [H.unit(-1.6, 3.4, sd * 2.8), H.unit(-3.4, 8.6, sd * 4.6), H.unit(-6.6, 13.2, sd * 7), H.unit(-10.6, 16, sd * 9)], [0.92, 0.1, sd * 0.5], 3.6, 0.6, 36));
    const lock = (c) => (x, y, z, t) => (t > 0.6 ? f.pale : t > 0.28 ? f.light : c);
    S.part('chest', () => { for (let r = 0; r < 3; r++) { const n = 6 - r; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.2; S.tuft([4.6 + cos(a) * 1.9 - r * 0.1, 12.4 - r * 2.3, sin(a) * (4 - r * 0.4)], [0.35 + cos(a) * 0.3, -1, sin(a) * 0.45], 3.6 - (i % 2) * 0.7, 1.2, lock(r % 2 ? f.base : f.shade)); } } });
    const cl = []; S.sym((sd) => { for (let i = 0; i < 5; i++) cl.push([[4.8 - i * 1.6, 13 - i * 0.6, sd * (3.5 + (i % 2) * 0.5)], [-0.2 - i * 0.12, -0.9, sd * 0.45]]); for (let i = 0; i < 4; i++) cl.push([[1.8 - i * 1.9, 12 - i * 0.6, sd * (3 - i * 0.2)], [-0.9, -0.45, sd * 0.35]]); }); for (let i = 0; i < 4; i++) cl.push([[0.6 - i * 2, 13 - i * 0.7, 0], [-1, -0.25, 0]]);
    S.part('chest', () => leafy(S, cl, 4.4, 1.35));
    S.joint('tail', [-9.6, 7.4, 0], 'hips');
    S.part('tail', () => { S.limb([[-8.6, 6.8, 0, 2.6], [-11.6, 9, 0, 3]], f.shade); S.blob([-12.8, 11.4, 0], [5, 5.6, 4.7], (x, y, z) => (y > 13.4 * s ? f.light : y < 8.4 * s ? f.shade : f.base), 2.2); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; S.tuft([-12.8 + cos(a) * 3.6, 11.4 + sin(a) * 4, 0], [cos(a), sin(a), 0], 2.4, 1.3, i % 2 ? f.light : f.base); } });
    return m;
  }

  /* ================================================================== UMBRIT — the shadow fox */
  const U = { fur: { base: '#6a42b2', light: '#8a60d6', pale: '#a982ea', shade: '#533096', deep: '#3a1e70' }, lav: ['#c78ff0', '#dcb4fb', '#a86be0', '#eed6ff'], mag: ['#c41cff', '#8f14d8', '#5c12a4', '#3b0f7c'], nose: '#17131f', sock: '#12072c', moon: '#c9b8e6' };
  const EYE_U = { K: U.sock, D: '#5c12a4', G: glow('#8a22d8', 0.9), H: glow('#b566ff', 0.9), W: glow('#f4e2ff', 0.9), P: '#1a0838' };
  const moonC = () => glow('#cbc3da', 0.7);
  // a crescent standing proud of a surface: facing 'x' (chest) or drawn on the brow
  function crescent(S, C, r, open, col) { const Q = r * S.s, c = S.w(C); S.m.fill([c[0] - 1, c[1] - Q, c[2] - Q, c[0] + 1, c[1] + Q, c[2] + Q], (x, y, z) => { const dy = y - c[1], dz = z - c[2]; return x >= c[0] - 1 && x <= c[0] + 1 && dy * dy + dz * dz <= Q * Q && (dy - open[0] * Q) ** 2 + (dz - open[1] * Q) ** 2 > (Q * 0.78) ** 2; }, col); }

  // the fox's skull: a long straight muzzle, dark mask over a pale jaw, a slab of a brow, great ears
  function foxHead(S, at, slope, st) {
    const H = S.head(at, slope), f = U.fur, { s } = S;
    const mask = (x, y, z) => (y < -1.9 ? U.lav[y < -3 ? 1 : 0] : y > 1.4 - x * 0.12 ? f.base : f.shade);
    H.blob([-0.6, 0.4, 0], [5.4, 4.8, 5.1], (x, y, z) => (y < -2.4 ? U.lav[0] : y > 2.6 ? f.light : f.base), 2.8);
    H.wedge(2, 13.6, [4.7, 1.45], [-4.2, -3.6], [3.4, -1.1], mask, 3.6);
    H.fill([2, 1.4, -2, 9, 4, 2], (x, y, z) => abs(z) < 1.6 - x * 0.1, f.light, 'paint');       // the lit bridge of the nose
    H.fill([12.6, -2.8, -1.4, 14.6, -0.4, 1.4], (x, y, z) => x >= 12.8 && x <= 14.4 && abs(z) <= 1.0 && y >= -2.5 && y <= -0.8, U.nose);
    S.sym((sd) => { for (let x = 6; x <= 13; x += 0.6) H.cell(R(x * s), R(-3.1 * s), sd, U.lav[2], 0); });
    H.cheeks([[3.4, -4.4, -5, 3.4, 4.4, 1], [4, -7.8, -4, 4.2, 6, 1], [2.8, -5, -3, 4.8, 5.4, 1], [2, -9.8, -2, 5.2, 7.2, 1], [0.4, -5.6, -1, 5.1, 5.7, 1], [-0.6, -8.4, 0, 5.3, 6.8, 1], [-1.6, -5.6, 1, 5, 5.6, 1]], (t, i) => (i === 6 ? (t > 0.5 ? f.light : f.base) : t > 0.66 ? U.lav[3] : i % 2 ? U.lav[1] : U.lav[0]));
    const eye = st === 1 ? ['KKKKK.', 'KHWGPK', 'KGWHPK', '.KGGK.'] : ['KKKKKK.', 'KGHWWPK', '.KGHWPK', '..KGGK.'];
    H.eye(0.6, 1.4, eye, EYE_U, f.shade, 'lid');
    H.brow(-1.6, 6.8, 3.0, 1.2, (t, q) => (q ? f.light : f.base), null, 2);
    // the moon on its brow: drawn pixel by pixel, standing on the forehead and leaning back with it
    ['..##...', '.##....', '##.....', '##.....', '.##..##', '..####.'].forEach((r, j, a) => { for (let i = 0; i < 7; i++) if (r[i] === '#') { const y = a.length - 1 - j; for (let q = 0; q < 1; q++) { const p = H.world((3.4 * s - y * 0.4 - q) / s, (3.8 * s + y) / s, 0); S.put(p[0], p[1], p[2] + 3 - i, moonC()); } } });
    S.joint('head', H.unit(-3.4, -2.6, 0), 'neck'); S.joint('mouth', H.unit(13.4, -2.8, 0), 'head'); S.joint('crest', H.unit(4.2, 4.6, 0), 'head');
    // the ears: broad, cupped, magenta within, on their own joints
    const len = [13, 15, 16.5][st - 1], wid = [3.7, 4.1, 4.3][st - 1], n = R(len * s * 1.7);
    S.sym((sd, side) => { const a = H.unit(-2.6, 3.2, sd * 3.1), b = [a[0] - len * 0.3, a[1] + len * 0.55, a[2] + sd * len * 0.13], c = [a[0] - len * 0.44, a[1] + len, a[2] + sd * len * 0.16], pts = S.curve([a, b, c], n), k = R(n * 0.55), half = (t) => wid * (t < 0.18 ? 0.78 + t * 1.2 : Math.pow(1 - (t - 0.18) / 0.86, 0.8)) + 0.2;
      S.joint('ear' + side, a, 'head'); S.joint('earTip' + side, pts[k], 'ear' + side);
      const col = (t, x, l) => { const edge = abs(x) > 1 - 1.3 / max(1.3, half(t) * s); if (l === 0) return f.base; if (l === 1) return f.light; if (edge || t > 0.84) return t > 0.88 ? f.pale : f.light; return t < 0.26 ? U.mag[0] : t < 0.45 ? U.mag[1] : t < 0.62 ? U.mag[2] : U.mag[3]; };
      [[0, k, 'ear'], [k, n, 'earTip']].forEach(([i0, i1, nm]) => S.part(nm + side, () => S.sheet(pts.slice(i0, i1 + 1), () => cross([0.88, 0, sd * 0.55], [0, 1, 0]), (t) => half((i0 + t * (i1 - i0)) / n), 3, (t, x, l) => col((i0 + t * (i1 - i0)) / n, x, l)))); });
    return H;
  }
  // a fox's brush: a great curve that pales to lavender at its lifted tip
  function brush(S, pts, n, pale) {
    const c = S.curve(pts, n), f = U.fur, seg = [0, 0.27, 0.52, 0.76, 1].map((t) => R(t * n)), names = ['tail', 'tail2', 'tail3', 'tail4'];
    names.forEach((nm, k) => S.joint(nm, c[seg[k]], k ? names[k - 1] : 'hips'));
    names.forEach((nm, k) => S.part(nm, () => { for (let i = seg[k]; i < seg[k + 1]; i++) { const a = c[i], b = c[i + 1], A1 = S.w(a), t = i / n; S.m.capsule(A1, S.w(b), a[3] * S.s, b[3] * S.s, (x, y, z) => { const h = V.hash(x >> 1, y >> 1, z >> 1, 17), q = t + (h - 0.5) * 0.09 + clamp((y - A1[1]) / (a[3] * S.s)) * 0.06; return q > pale + 0.26 ? U.lav[3] : q > pale + 0.13 ? U.lav[1] : q > pale + 0.04 ? U.lav[0] : q > pale - 0.04 ? f.pale : q > pale - 0.2 ? f.light : y < A1[1] - a[3] * S.s * 0.45 ? f.shade : f.base; }); } }));
  }
  // bat wings on a real frame: arm, wrist, three fingers, a scalloped web lit magenta at its edge; folds at the wrist
  function batWing(S, sd, side, P) {
    const f = U.fur, z = (p) => [p[0], p[1], p[2] * sd], r = z(P.root), e = z(P.elbow), W = z(P.wrist), T = P.tips.map(z), bd = z(P.body);
    const webC = (q) => (r1, u) => { const h = V.hash(R(r1 * 24), R(u * 18), q, 6), k = r1 + (h - 0.5) * 0.06; return k > 0.86 ? U.mag[0] : k > 0.68 ? U.mag[1] : k > 0.45 ? U.mag[2] : U.mag[3]; };
    S.joint('wing' + side, r, 'chest'); S.joint('wingTip' + side, W, 'wing' + side);
    const bone = (a, b, r0, r1) => S.m.capsule(S.w(a), S.w(b), r0, r1, (x, y, zz, t) => (t > 0.86 ? U.lav[1] : t > 0.7 ? U.lav[2] : t > 0.45 ? f.pale : f.light));
    S.part('wing' + side, () => { S.m.capsule(S.w(r), S.w(e), 1.7, 1.4, f.base); S.m.capsule(S.w(e), S.w(W), 1.45, 1.25, f.light); const k = T.length - 1; bone(W, T[k], 1.0, 0.75); S.web(W, T[k], bd, 0.16, webC(1)); S.web(W, bd, r, 0, webC(2)); S.web(W, r, e, 0, () => U.mag[3]); });
    S.part('wingTip' + side, () => { for (let i = 0; i < T.length - 1; i++) bone(W, T[i], i ? 1.0 : 1.25, 0.75); for (let i = 0; i < T.length - 1; i++) S.web(W, T[i], T[i + 1], 0.2, webC(3 + i)); const c = z(P.claw); S.m.capsule(S.w(W), S.w(c), 1.4, 0.8, (x, y, zz, t) => (t > 0.3 ? U.lav[1] : U.lav[0])); });
  }
  const foxPaw = (S, x, z) => { S.blob([x + 0.6, 1.5, z], [2.5, 1.7, 2.1], U.lav[0], 2.8); for (let i = -1; i <= 1; i++) S.blob([x + 2.4, 1.25, z + i * 1.4], [1.25, 1.45, 0.7], i ? U.lav[1] : U.lav[3], 3); };
  // pale fur breaking down the front of a leg in steps
  const flash = (S, pts) => pts.forEach(([p, d, l]) => S.tuft(p, d, l, 1.05, (x, y, z, t) => (t > 0.5 ? U.lav[1] : U.lav[0])));

  // form I: a cub stalking with its nose to the ground, brush held high
  function umbritCub() {
    const m = new V.Model(), s = 1.12, S = B.sculptor(m, s), f = U.fur, fur = (lo, hi) => B.fur(f, lo * s, hi * s);
    S.joint('hips', [-6.6, 12, 0], null); S.joint('chest', [2.4, 10.6, 0], null); S.joint('neck', [5.4, 11, 0], 'chest');
    S.part('core', () => S.limb([[-7, 12.2, 0, 4.7], [-1.6, 11.9, 0, 4.4], [3.4, 11, 0, 4.6]], fur(5, 17)));
    S.part('hips', () => S.blob([-7, 11.8, 0], [4.8, 5, 4.5], fur(5, 17), 2.3)); S.part('chest', () => S.blob([3.4, 10.4, 0], [4.6, 5, 4.6], fur(4, 16), 2.3));
    S.sym((sd, side) => {
      const z = sd * 3.7, x = 3.6 + (sd > 0 ? 1.2 : -1), h = -8 + (sd > 0 ? -0.8 : 1.2);
      S.joint('legF' + side, [x - 0.6, 9, z], 'chest'); S.joint('shinF' + side, [x - 1.4, 5.4, z], 'legF' + side);
      S.part('legF' + side, () => S.limb([[x - 0.4, 9.6, z, 2.9], [x - 1.4, 5.4, z, 2]], fur(0, 14))); S.part('shinF' + side, () => { S.limb([[x - 1.4, 5.4, z, 2], [x - 0.2, 2.2, z, 1.7]], fur(-2, 9)); }); S.joint('pawF' + side, [x - 0.2, 2.2, z], 'shinF' + side); S.part('pawF' + side, () => foxPaw(S, x - 0.4, z));
      S.joint('legB' + side, [h + 1, 11, z], 'hips'); S.joint('shinB' + side, [h - 1.4, 5.4, z], 'legB' + side);
      S.part('legB' + side, () => { S.blob([h + 1.2, 9.6, z], [3.9, 4.6, 2.5], fur(3, 16), 2.3); S.limb([[h + 1.6, 7.6, z, 2.4], [h - 1.4, 5.4, z, 1.8]], fur(0, 12)); }); S.part('shinB' + side, () => { S.limb([[h - 1.4, 5.4, z, 1.8], [h - 0.4, 2.2, z, 1.6]], fur(-2, 9)); }); S.joint('pawB' + side, [h - 0.4, 2.2, z], 'shinB' + side); S.part('pawB' + side, () => foxPaw(S, h - 0.6, z));
    });
    S.part('neck', () => S.limb([[4.4, 11.4, 0, 4.3], [9, 10, 0, 3.9]], f.base));
    S.part('head', () => foxHead(S, [12, 9.2, 0], 0.32, 1));
    S.part('neck', () => { for (let i = 0; i < 4; i++) S.sym((sd) => S.tuft([6.8 - i * 0.7, 13.6 - i * 2.2, sd * 3.4], [-1, -0.2, sd * 0.4], 3.2, 1.2, i % 2 ? f.light : f.pale)); });
    brush(S, [[-10, 13.4, 0, 2.6], [-14.6, 13.6, 0, 3.7], [-19, 16.4, 0, 4.5], [-20.2, 22, 0, 4.4], [-16.6, 26.6, 0, 3.7], [-11.6, 26.6, 0, 2.7], [-9.8, 23.8, 0, 1.4]], 40, 0.42);
    return m;
  }
  // forms II and III: the grown fox, chest out, moon-winged
  function umbritBeast(st) {
    const m = new V.Model(), big = st === 3, s = 1.06, S = B.sculptor(m, s), f = U.fur, fur = (lo, hi) => B.fur(f, lo * s, hi * s);
    const hipY = big ? 19 : 17.5, shY = big ? 20.5 : 18.8, hipX = big ? -9.5 : -7.6, shX = big ? 6 : 5;
    S.joint('hips', [hipX + 2, hipY, 0], null); S.joint('chest', [shX - 3, shY, 0], null); S.joint('neck', [shX + 1.5, shY + 3.5, 0], 'chest');
    S.part('core', () => S.limb([[hipX, hipY, 0, 4.7], [-1.6, hipY + 0.4, 0, 4.1], [shX, shY, 0, 5.2]], fur(12, 25)));
    S.part('hips', () => S.blob([hipX, hipY - 0.2, 0], [4.9, 5.3, 4.6], fur(12, 24), 2.3)); S.part('chest', () => S.blob([shX, shY - 0.4, 0], [5.1, 6.1, 4.9], fur(12, 26), 2.3));
    S.sym((sd, side) => {
      const fz = sd * 3.5, bz = sd * 3.7, x = shX + 0.8 + (sd > 0 ? 2.4 : -1), h = hipX + (sd > 0 ? 1.8 : -1.4);
      S.joint('legF' + side, [shX + 0.6, shY - 3, fz], 'chest'); S.joint('shinF' + side, [x, 9, fz], 'legF' + side);
      S.part('legF' + side, () => { S.limb([[shX + 0.6, shY - 2.6, fz, 2.8], [x, 9, fz, 1.85]], fur(2, 22)); flash(S, [[[x + 1, 12.6, fz + sd * 1.1], [0.1, -1, 0], 3.6], [[x + 0.2, 11.2, fz + sd * 1.7], [0.15, -1, 0], 3.4], [[x + 1.7, 10.6, fz], [0.05, -1, 0], 3]]); });
      S.part('shinF' + side, () => { S.limb([[x, 9, fz, 1.85], [x + 0.9, 2.5, fz, 1.45]], fur(-1, 13)); }); S.joint('pawF' + side, [x + 0.9, 2.5, fz], 'shinF' + side); S.part('pawF' + side, () => foxPaw(S, x + 0.8, fz));
      const hk = h - 2.6;
      S.joint('legB' + side, [h, hipY - 1, bz], 'hips'); S.joint('shinB' + side, [hk + 0.4, 7.4, bz], 'legB' + side);
      S.part('legB' + side, () => { S.blob([h + 0.6, hipY - 2.6, bz * 0.95], [4.2, 5.2, 2.5], fur(8, 23), 2.3); S.limb([[h + 2, 12.4, bz, 2.5], [hk + 0.4, 7.4, bz, 1.75]], fur(3, 19)); flash(S, [[[hk + 1.6, 9.8, bz + sd * 1.1], [-0.6, -1, 0], 2.8], [[hk + 2.8, 9.2, bz + sd * 0.8], [-0.5, -1, 0], 2.6]]); });
      S.part('shinB' + side, () => { S.limb([[hk + 0.4, 7.4, bz, 1.75], [h - 1, 2.4, bz, 1.6]], fur(0, 12)); }); S.joint('pawB' + side, [h - 1, 2.4, bz], 'shinB' + side); S.part('pawB' + side, () => foxPaw(S, h - 1, bz));
    });
    const hd = big ? [shX + 6.4, shY + 14, 0] : [shX + 5, shY + 11.6, 0];
    S.part('neck', () => S.limb([[shX + 0.6, shY + 2, 0, 4.6], [hd[0] - 2.6, hd[1] - 2.6, 0, 3.6]], f.base));
    S.part('head', () => foxHead(S, hd, 0.06, st));
    // mane, shoulder and chest fur: dark over the back, breaking into lavender down the front
    const dark = (i) => (x, y, z, t) => (t > 0.7 ? f.pale : t > 0.35 ? f.light : i % 2 ? f.base : f.shade), pale = (x, y, z, t) => (t > 0.66 ? U.lav[3] : t > 0.3 ? U.lav[1] : U.lav[0]);
    S.part('neck', () => { const n = big ? 8 : 5; for (let i = 0; i < n; i++) S.sym((sd) => { S.tuft([hd[0] - 3.4 - i * 0.75, hd[1] + 1 - i * 1.8, sd * 3.1], [-1, -0.3, sd * 0.45], big ? 6.6 : 3.4, big ? 1.5 : 1.2, dark(i)); S.tuft([hd[0] - 1.6 - i * 0.4, hd[1] - 2.6 - i * 1.6, sd * 3.6], [-0.5, -0.9, sd * 0.35], big ? 5.4 : 3.2, big ? 1.4 : 1.15, dark(i + 1)); }); });
    S.part('chest', () => { const rows = big ? 5 : 4; for (let r = 0; r < rows; r++) { const y = shY + (big ? 7.6 : 6.2) - r * 2.8, n = 8 - (r > 2 ? r - 1 : 0); for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.7 * (1 - r * 0.08), edge = abs(a) > 0.95 - r * 0.02; S.tuft([shX + 3.2 + cos(a) * 1.8 + (r ? 0.3 : -0.5), y, sin(a) * (4.4 - r * 0.32)], [0.3 + cos(a) * 0.3, -1, sin(a) * 0.45], (big ? 4.8 : 4.1) - (i % 2) * 0.9, 1.3, big ? (r > 3 || abs(a) > 0.95 ? pale : dark(i)) : edge ? dark(i) : pale); } } });
    if (big) S.part('chest', () => { // the moon and star it wears
      S.m.part = 'chest'; crescent(S, [shX + 7.2, shY + 4.4, 0], 3.2, [0.42, 0.0], moonC()); const c = S.w([shX + 7, shY - 1.6, 0]), q = 2.2 * s; S.m.fill([c[0] - 1, c[1] - q, c[2] - q, c[0] + 1, c[1] + q, c[2] + q], (x, y, z) => { const a = abs(y - c[1]), b = abs(z - c[2]); return Math.sqrt(a / q) + Math.sqrt(b / q) <= 1.12; }, moonC()); });
    const rt = [shX - 3, shY + 4.4, 2.6];
    S.sym((sd, side) => batWing(S, sd, side, big
      ? { root: rt, elbow: [rt[0] - 5, rt[1] + 8, 8], wrist: [rt[0] - 6.4, rt[1] + 19, 14], claw: [rt[0] - 2.6, rt[1] + 17.4, 15.4], tips: [[rt[0] - 23, rt[1] + 5, 33], [rt[0] - 23.6, rt[1] + 1.4, 22], [rt[0] - 16, rt[1] - 1.6, 12.6]], body: [rt[0] - 7, rt[1] - 0.8, 2.8] }
      : { root: rt, elbow: [rt[0] - 4, rt[1] + 6, 5.4], wrist: [rt[0] - 4.6, rt[1] + 15.6, 9], claw: [rt[0] - 1.4, rt[1] + 14.4, 10.4], tips: [[rt[0] - 22, rt[1] + 9, 18], [rt[0] - 17.4, rt[1] + 1.8, 13], [rt[0] - 10.4, rt[1] - 0.6, 7.6]], body: [rt[0] - 5.6, rt[1] - 0.6, 2.8] }));
    if (!big) brush(S, [[hipX - 3, hipY + 0.6, 0, 2.7], [hipX - 8, hipY - 4.6, 0, 3.8], [hipX - 14.4, hipY - 6, 0, 4.9], [hipX - 20, hipY - 1.6, 0, 4.8], [hipX - 19.6, hipY + 4.6, 0, 3.9], [hipX - 14.6, hipY + 6.6, 0, 2.8], [hipX - 11.8, hipY + 4.2, 0, 1.4]], 44, 0.5);
    else brush(S, [[hipX - 3, hipY + 0.4, 0, 3.2], [hipX - 8, hipY - 6.6, 0, 4.6], [hipX - 15.6, hipY - 10.6, 0, 6.2], [hipX - 23.6, hipY - 8, 0, 6.4], [hipX - 26, hipY + 0.4, 0, 5.2], [hipX - 21, hipY + 5.4, 0, 3.7], [hipX - 15.6, hipY + 4.4, 0, 2.2], [hipX - 14, hipY + 1.6, 0, 1.2]], 54, 0.48);
    return m;
  }

  B.LINES = { lumifern: (st) => (st === 1 ? lumifernKit() : lumifernBeast(st)), umbrit: (st) => (st === 1 ? umbritCub() : umbritBeast(st)) };
  Object.keys(B.LINES).forEach((id) => V.register(id, (st) => { const m = B.LINES[id](st); m.ao = true; m.stature = [0.96, 1.04, 1.19][st - 1]; return m; }));
})(typeof window !== 'undefined' ? window : globalThis);
