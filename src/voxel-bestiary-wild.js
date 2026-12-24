/* Aminas — Pixel Bestiary menagerie: the anatomy the breeding roster is built from, on top of the body kit.
   B.pal, B.eyes, B.EYE     colours and pixel eyes
   B.beastHead, B.mammal    any four-legged animal: skull, muzzle, jaw, ears, brow; body, socks, neck
   B.mane, B.panel          a ring of locks; a flat shaped sheet (insect wings, fins, fans, discs)
   B.crawl, B.swim, B.serpent, B.tent, B.petals   many legs; a tapering swimmer; a coiled snake; one hanging limb; petals
   B.glitch                 the Iridescent look: fragments that have slipped out of place
   Everything is in design units; joint names are the ones the movement engine reads (3d/bestiary-forms.js). */
(function (root) {
  'use strict';
  const V = root.A && root.A.Voxel, B = V && V.bestiary; if (!B || !B.util) return;
  const { R, abs, sin, cos, PI, max, min, lerp, clamp, norm, glow, mix3, add, cross } = B.util, F = B.feet;
  const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mixH = (a, b, t) => { const p = hx(a), q = hx(b); return '#' + p.map((v, i) => R(lerp(v, q[i], t)).toString(16).padStart(2, '0')).join(''); };
  B.mixH = mixH;
  // a coat from one colour; any tone can be given by hand
  B.pal = (base, o) => Object.assign({ base, light: mixH(base, '#fff4e4', 0.2), pale: mixH(base, '#fffaf2', 0.6), shade: mixH(base, '#1c1030', 0.24), deep: mixH(base, '#140a22', 0.48) }, o || {});
  // hard-edged pixel eyes: K socket, D dark iris, G iris, H bright iris, W glint, P pupil
  B.eyes = (c, k) => ({ K: k || '#161020', D: mixH(c, '#100820', 0.5), G: glow(c, 0.85), H: glow(mixH(c, '#ffffff', 0.4), 0.9), W: glow('#ffffff', 0.9), P: mixH(c, '#04020a', 0.86) });
  B.EYE = { cub: ['KKKKK', 'KHWGK', 'KGHPK', '.KKK.'], keen: ['KKKKKK.', '.KHWGPK', '.KGHGPK', '..KKKK.'], calm: ['KKKKKK', 'KHWGPK', 'KGHGPK', '.KKKK.'], slit: ['KKKKKK', 'KHPWGK', '.KPGGK', '..KKK.'], round: ['.KKKK.', 'KHWGGK', 'KGGPGK', 'KDGGGK', '.KKKK.'], small: ['KKKK', 'KWGK', 'KGPK', '.KK.'], heavy: ['KKKKKK', 'KGHWPK', '.KKKK.'], bead: ['KKK', 'KWK', 'KKK'], front: ['KKKK', 'KHWK', 'KGPK', '.KKK'], frontS: ['KKK', 'KWK', 'KGK'], frontW: ['KKKKK', 'KGHWK', '.KGPK'] };

  /* ---------------------------------------------------------------- a head. Sizes in units of k
     r skull; muz [x0, x1, w0, w1, bot0, bot1, top0, top1]; nose [half width, half height, y, colour]; jaw [length share, depth, colour];
     eye [x, y, rows, keys]; brow [x0, x1, y0, y1, colour, thick]; cheek [rows, spread, colours]; ears { at, to: [mid, tip], w, shape, face, in, tip, tipAt } */
  B.beastHead = (S, at, o) => {
    const k = o.k || 1, H = S.head(at, o.slope || 0), f = o.fur, r = (o.r || [4.6, 4.3, 4.2]).map((v) => v * k), under = o.under || f.light, nm = o.name || '';
    H.blob([-0.5 * k, 0.3 * k, 0], r, o.col || ((x, y) => (y < -2.1 * k ? under : y > 2.5 * k ? o.top || f.shade : f.base)), o.n || 2.7);
    const M = (o.muz || [2, 8, 3.6, 1.8, -3.8, -3.3, 2.2, -0.2]).map((v) => v * k), [x0, x1, w0, w1, b0, b1, t0, t1] = M, Jw = o.jaw, jd = Jw ? Jw[1] * k : 0;
    H.wedge(x0, x1, [w0, w1], [b0 + jd, b1 + jd], [t0, t1], o.muzCol || ((x, y) => (y < b0 * 0.45 ? under : y > t0 * 0.55 - (x - x0) * 0.2 ? o.top || f.shade : f.base)), o.mn || 3.5);
    if (Jw) { const jl = x0 + (x1 - x0) * Jw[0]; S.joint('jaw' + nm, H.unit(x0 - 0.4 * k, b0 + jd, 0), 'head' + nm); S.part('jaw' + nm, () => { H.wedge(x0 - 1.4 * k, jl, [w0 * 0.92, w1 * 0.9], [b0 - 0.2 * k, b1 + 0.1 * k], [b0 + jd - 0.4 / S.s, b1 + jd - 0.4 / S.s], (x, y) => (y > b1 + jd - 1.1 / S.s ? o.gum || (o.teeth ? '#6a2c40' : o.lip || f.deep) : Jw[2] || under), 3.4); if (o.teeth) S.sym((sd) => { for (let i = 0; i < o.teeth[1]; i++) S.tuft(H.unit(jl - 0.6 * k - i * 1.5 * k, b1 + jd - 0.3 * k, sd * w1 * 0.8), [0.1, 1, 0], o.teeth[2] || 1.2, 0.42, o.teeth[0]); }); }); }
    if (o.teeth) S.sym((sd) => { for (let i = 0; i < o.teeth[1]; i++) S.tuft(H.unit(x1 - (1.1 + i * 1.7) * k, b1 + jd + 0.2 * k, sd * w1 * (0.86 + i * 0.05)), [0.1, -1, 0], (o.teeth[2] || 1.4) * (i ? 0.8 : 1.3), 0.5, o.teeth[0]); });
    if (o.nose) { const [nw, nh, ny, nc] = o.nose; H.fill([x1 - 1.3 * k, (ny - nh) * k, -nw * k, x1 + 1.2 * k, (ny + nh) * k, nw * k], (x, y, z) => abs(z) <= nw * k && abs(y - ny * k) <= nh * k && x >= x1 - 1.1 * k, nc, 'paint'); }
    if (o.lip) B.lip(H, S, x0 + (x1 - x0) * 0.35, x1 - 0.4 * k, (x) => lerp(b0, b1, clamp((x - x0) / (x1 - x0))) + (jd || 0.9 * k), o.lip);
    if (o.cheek) { const [n, sp, cc] = o.cheek, rows = [[2.4, -4, -4.4, 3.2, 3.9], [2.6, -6.6, -3.4, 3.8, 5.3], [1.6, -4.6, -2.4, 4.2, 4.8], [0.8, -7.4, -1.4, 4.4, 6], [-0.4, -4.8, -0.4, 4.3, 4.9], [-1, -6.4, 0.6, 4.3, 5.5]].slice(0, n); H.cheeks(rows.map((q) => [q[0] * k, q[1] * k * sp, q[2] * k, q[3] * k, q[4] * k * (0.8 + sp * 0.2), 1 * k]), (t, i) => (t > 0.66 ? cc[1] : cc[0] && i % 2 ? cc[0] : cc[2] || cc[0])); }
    if (o.dress) o.dress(H, k);
    if (o.eye) H.eye(o.eye[0] * k, o.eye[1] * k, o.eye[2], o.eye[3], o.lid || f.shade, 'lid' + nm, 'head' + nm);
    if (o.eyeF) H.eyeF(o.eyeF[0], o.eyeF[1] * k, o.eyeF[2], o.eyeF[3], o.lid || f.shade, 'lid' + nm, 'head' + nm);
    if (o.brow) { const b = o.brow; H.brow(b[0] * k, b[1] * k, b[2] * k, b[3] * k, typeof b[4] === 'function' ? b[4] : (t, q) => (q ? f.shade : b[4]), null, b[5] || 2); }
    S.joint('head' + nm, H.unit(-r[0] * 0.62, -r[1] * 0.62, 0), o.parent === undefined ? 'neck' : o.parent); S.joint('mouth' + nm, H.unit(x1 + 0.3 * k, b1 + 1.4 * k, 0), 'head' + nm); S.joint('crest' + nm, H.unit(-0.5 * k, r[1] + 0.2 * k, 0), 'head' + nm);
    if (o.ears) { const e = o.ears; S.sym((sd, side) => { const a = H.unit(e.at[0] * k, e.at[1] * k, sd * e.at[2] * k), pt = (p) => [a[0] + p[0] * k, a[1] + p[1] * k, a[2] + sd * p[2] * k], fc = e.face || [0.92, 0, 0.36];
      B.ear(S, sd, side, [a].concat(e.to.map(pt)), [fc[0], fc[1], sd * fc[2]], e.shape || B.point((e.w || 2.4) * k), e.col || ((t, x, l) => (e.tip && t > (e.tipAt || 0.74) ? e.tip : l === 1 && abs(x) < 0.62 ? e.in || f.pale : l ? f.light : f.shade)), 'head' + nm); }); }
    return H;
  };

  /* a four-legged body in the animal's own proportions. hip, sh: [x, height]; k: thickness; fat, leg: body and limb weight;
     sock [colour, share of the height, edge colour]; foot a B.feet name, toe its colours; head: where the skull goes (for the neck) */
  B.mammal = (S, o) => {
    const k = o.k || 1, f = o.fur, ft = (o.fat || 1) * k, lg = (o.leg || 1) * k, [hX, hY] = o.hip, [sX, sY] = o.sh, hide = o.hide || B.tone(S, f, hY * 0.62, hY + 6 * ft), sk = o.sock, s = S.s, X = (a, q) => a.map((v) => v * q);
    const legC = o.legCol || (sk ? (x, y, z) => { const e = y / s + (V.hash(x, 0, z, 4) - 0.5) * 1.5, h = hY * sk[1]; return e < h ? sk[0] : e < h + 1.2 ? sk[2] || sk[0] : e < hY * 0.6 ? f.base : f.light; } : hide);
    const q = B.quad(S, Object.assign({ hipX: hX, hipY: hY, shX: sX, shY: sY, rh: X([5, 5.3, 4.5], ft), rc: X([5.1, 6, 4.8], ft), waist: 4 * ft, col: hide, legCol: legC, fl: X([2.7, 1.75, 1.4], lg), bl: X([4.1, 2.3, 1.6, 1.4], lg), ank: 2.3 * k, bend: 2.6 * k, foot: (S2, x, z, fr) => F[o.foot || 'paw'](S2, x, z, o.toe || [f.shade, f.base, f.light], (o.fk || 0.94) * lg) }, o.quad || {}));
    if (o.head) { const h = o.head, nk = (o.nk || 1) * k; B.neck(S, o.neck || [[sX + 0.4, sY + 1.6 * k, 0, 4.5 * nk], [lerp(sX, h[0], 0.55), lerp(sY, h[1], 0.55), 0, 3.9 * nk], [h[0] - 2.2 * k, h[1] - 2.2 * k, 0, 3.4 * nk]], o.neckCol || f.base); }
    q.hide = hide; return q;
  };

  // a mane or collar: rows of locks standing out round a centre. o: { c, r, rows, n, len, w, back, step, arc:[from,to], cols: [[root…tip], …] }
  B.mane = (S, o) => { const c = o.c, a0 = (o.arc || [0, 1])[0] * PI * 2, a1 = (o.arc || [0, 1])[1] * PI * 2; for (let j = 0; j < o.rows; j++) for (let i = 0; i < o.n; i++) { const a = lerp(a0, a1, (i + (j % 2) * 0.5) / (o.n - (o.arc ? 1 : 0))), d = [-(o.back || 0.5) - j * 0.12, cos(a), sin(a)], q = o.r * (1 + j * 0.04); S.tuft([c[0] - j * (o.step || 2), c[1] + cos(a) * q * (o.ry || 1) - j * (o.drop || 0.4), c[2] + sin(a) * q], d, (typeof o.len === 'function' ? o.len(j, a) : o.len) * (i % 2 ? 0.82 : 1), o.w || 1.4, B.lock(o.cols[(i + j) % o.cols.length])); } };

  /* a flat shaped sheet: root + U*u + W*v for u 0..1 and v -1..1; col(u, v) gives a colour or nothing; bend(u, v) lifts it
     along its normal (units); th thickness in blocks; split: [u, part name, joint parent] hands the outer share to another part */
  B.panel = (S, root, U, W, col, o) => { o = o || {}; const nu = Math.ceil(Math.hypot(U[0], U[1], U[2]) * S.s * 1.45), nv = Math.ceil(Math.hypot(W[0], W[1], W[2]) * S.s * 1.45), N = norm(cross(U, W)), th = o.th || 1;
    const run = (a, b) => { for (let i = a; i <= b; i++) for (let j = -nv; j <= nv; j++) { const u = i / nu, v = j / nv, c = col(u, v); if (c == null) continue; const g = o.bend ? o.bend(u, v) : 0; for (let t = 0; t < th; t++) { const e = g + t / S.s, p = S.w([root[0] + U[0] * u + W[0] * v + N[0] * e, root[1] + U[1] * u + W[1] * v + N[1] * e, root[2] + U[2] * u + W[2] * v + N[2] * e]); S.put(p[0], p[1], p[2], typeof c === 'object' && c.length ? c[t % c.length] : c); } } };
    if (!o.split) { run(0, nu); return; } const k = R(nu * o.split[0]), u = o.split[0]; run(0, k); S.joint(o.split[1], [root[0] + U[0] * u, root[1] + U[1] * u, root[2] + U[2] * u], o.split[2]); S.part(o.split[1], () => run(k + 1, nu)); };
  // a pair of panel wings: root for the left side; U, W mirrored. name defaults to wing / wingTip
  B.panelWing = (S, sd, side, root, U, W, col, o) => { o = o || {}; const z = (p) => [p[0], p[1], p[2] * sd], nm = o.name || 'wing'; S.joint(nm + side, z(root), o.parent === undefined ? 'chest' : o.parent); S.part(nm + side, () => B.panel(S, z(root), z(U), z(W), col, { th: o.th, bend: o.bend ? (u, v) => o.bend(u, v) * sd * -1 : null, split: o.tip ? [o.tip, (o.tipName || 'wingTip') + side, nm + side] : null })); };
  // outlines for panels: a rounded leaf, a disc, a tapering blade (all return true inside)
  B.inLeaf = (u, v, p) => abs(v) <= Math.pow(sin(PI * clamp(0.06 + u * 0.9)), p || 0.6);
  B.inDisc = (u, v) => (u * 2 - 1) ** 2 + v * v <= 1;

  /* many legs: list of { at, knee, tip, r: [a, b, c] } for the left side, one joint pair each (legL1, shinL1 …) */
  B.crawl = (S, list, col, o) => S.sym((sd, side) => list.forEach((l, i) => { const z = (p) => [p[0], p[1], p[2] * sd], n = side + (i + 1), r = l.r || [1.3, 1, 0.5], C = typeof col === 'function' && col.length < 3 ? col(i, sd) : col; S.joint('leg' + n, z(l.at), (o && o.parent) || null); S.joint('shin' + n, z(l.knee), 'leg' + n); S.part('leg' + n, () => S.limb([z(l.at).concat(r[0]), z(l.knee).concat(r[1])], C.length === 2 && Array.isArray(C) ? C[0] : C)); S.part('shin' + n, () => { S.limb([z(l.knee).concat(r[1]), (l.mid ? z(l.mid) : mix3(z(l.knee), z(l.tip), 0.5)).concat((r[1] + r[2]) / 2), z(l.tip).concat(r[2])], C.length === 2 && Array.isArray(C) ? C[1] : C); if (l.joint) S.blob(z(l.knee), [r[1] * 1.25, r[1] * 1.25, r[1] * 1.25], l.joint, 2.4); }); }));

  /* a swimmer's trunk: elliptical slices along a curve [x, y, z, r]; wide, tall: cross-section; split: list of shares where a new
     tail joint begins (tail, tail2 …). col(t, up -1..1, side -1..1, x, y, z) */
  B.swim = (S, pts, o) => { const L = pts.slice(1).reduce((q, p, i) => q + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]), 0), n = Math.ceil(L * S.s * 1.3), c = S.curve(pts, n), cut = (o.split || []).map((t) => R(t * n)), wd = o.wide || 1, hi = o.tall || 1, names = o.names || ['tail', 'tail2', 'tail3', 'tail4', 'tail5'], s = S.s;
    let part = o.part || 'core'; cut.forEach((k, i) => S.joint(names[i], c[k], i ? names[i - 1] : o.parent === undefined ? null : o.parent));
    for (let i = 0; i <= n; i++) { const j = cut.indexOf(i); if (j >= 0) part = names[j]; const p = S.w(c[i]), r = max(0.4, c[i][3] * s), a = c[max(0, i - 1)], b = c[min(n, i + 1)], T = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), sv = norm(cross(T, [0, 1, 0])), up = cross(sv, T), t = i / n, wz = r * (typeof wd === 'function' ? wd(t) : wd), hy = r * (typeof hi === 'function' ? hi(t) : hi), ew = o.n || 2.3;
      S.part(part, () => { for (let u = -Math.ceil(wz); u <= Math.ceil(wz); u += 0.8) for (let v = -Math.ceil(hy); v <= Math.ceil(hy); v += 0.8) { const d = Math.pow(abs(u) / wz, ew) + Math.pow(abs(v) / hy, ew); if (d > 1.02) continue; const x = p[0] + sv[0] * u + up[0] * v, y = p[1] + sv[1] * u + up[1] * v, z = p[2] + sv[2] * u + up[2] * v; const q = o.col(t, v / hy, u / wz, R(x), R(y), R(z)); if (q != null) S.put(x, y, z, q); } }); }
    return { at: (t) => c[R(t * n)], n }; };

  // one hanging limb with its own joint (tentacles, ribbons, feelers): name tent1, antL …
  B.tent = (S, name, parent, pts, col, o) => { const c = S.curve(pts, (o && o.n) || 14); S.joint(name, pts[0], parent === undefined ? null : parent); S.part(name, () => S.limb(c, col)); return c; };

  /* a snake: a flat coil on the ground, a raised neck, a tail. o: { R coil radius, r thickness, turns, neck: pts, tail: pts, col(t, up), belly } */
  B.serpent = (S, o) => { S.joint('coil', [0, o.r, 0], null); const s = S.s; const n = R(70 * o.turns), low = (y, y0, rr) => (y / s - y0) / rr;
    S.part('coil', () => { let q = null; for (let i = 0; i <= n; i++) { const t = i / n, a = (o.start || 0) + t * o.turns * PI * 2, rr = o.r * lerp(0.82, 1, t), rad = lerp(o.R, o.R * (o.inner || 0.3), t * t), p = [cos(a) * rad + (o.off || 0), rr + t * o.turns * o.r * (o.rise || 1), sin(a) * rad, rr]; if (q) S.limb([q, p], (x, y, z) => o.col(t, low(y, p[1], rr), x, y, z)); q = p; } });
    S.joint('neck', o.neck[0], 'coil'); S.part('neck', () => { const c = S.curve(o.neck, 26); for (let i = 0; i < 26; i++) { const a = c[i], b = c[i + 1], T = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); S.limb([a, b], (x, y, z) => { const fx = ((x / s - a[0]) * T[1] - (y / s - a[1]) * T[0]) / a[3]; return o.neckCol(i / 26, fx, x, y, z); }); } });
    if (o.tail) return B.tail(S, o.tail, o.tn || 26, (t, v, x, y, z) => o.col(1 - t, v * 2 - 1, x, y, z), 'coil'); };

  // petals or leaves round a centre: each a cupped sheet. o: { c, n, len, w, open (0 up .. 1 flat .. 1.4 hanging), cols: fn(t, a), th, turn, part (name prefix: one joint each), parent, axis }
  B.petals = (S, o) => { for (let i = 0; i < o.n; i++) { const a = (i / o.n + (o.turn || 0)) * PI * 2, out = [cos(a), 0, sin(a)], side = [-sin(a), 0, cos(a)], op = o.open, L = o.len * (o.vary && i % 2 ? o.vary : 1), P = [0, 0.33, 0.66, 1].map((t) => { const g = op * PI / 2 * (0.55 + 0.6 * t); return [o.c[0] + out[0] * (o.r0 || 0) + out[0] * sin(g) * L * t, o.c[1] + cos(g) * L * t, o.c[2] + out[2] * (o.r0 || 0) + out[2] * sin(g) * L * t]; }), n = Math.ceil(L * S.s * 1.6);
      const go = () => S.sheet(S.curve(P, n), () => side, (t) => o.w * Math.pow(sin(PI * clamp(0.14 + t * 0.8)), o.pw || 0.7), o.th || 2, (t, q, b) => o.col(t, q, b, i)); if (o.part) { const nm = o.part + (i + 1); S.joint(nm, P[0], o.parent === undefined ? null : o.parent); S.part(nm, go); } else go(); } };

  // zigzag lightning from a to b
  B.bolt = (S, a, b, n, amp, r0, r1, cols, seed) => { const D = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), q = norm(cross(D, abs(D[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1])), P = []; for (let i = 0; i <= n; i++) { const t = i / n, w = i && i < n ? amp * (i % 2 ? 1 : -1) * ((seed || 0) % 2 ? -1 : 1) : 0; P.push(add(mix3(a, b, t), q, w).concat(lerp(r0, r1, t))); } S.limb(P, (x, y, z, t) => cols[min(cols.length - 1, Math.floor(t * cols.length))]); return P; };

  /* the Iridescent look. Clusters of the finished surface turn prismatic, and some slip out of place and hang beside the body.
     o: { amt share recoloured, slip share that floats, seed, cols, keep: regexp of parts left alone, far } */
  B.PRISM = ['#ff5fc8', '#9a6bff', '#46c8ff', '#4cf0b0', '#ffe25a', '#ff8a5c'].map((c) => glow(c, 0.7)); B.PRISM_SOFT = ['#ffc2ea', '#cdbcff', '#b4eaff', '#bdf8de', '#fff2b0', '#ffd2ba'];
  B.glitch = (m, o) => { const cols = o.cols || B.PRISM, sd = o.seed || 7, keep = o.keep || /^(lid|jaw)/, adds = [], g = o.size || 2, put = m.part; m.v.forEach((v, key) => { if (keep.test(v.p || 'core') || v.t) return; const [x, y, z] = key.split(',').map(Number), X = Math.floor(x / g), Y = Math.floor(y / g), Z = Math.floor(z / g), h = V.hash(X, Y, Z, sd); if (h > o.amt) return; if (m.has(x, y, z + 1) && m.has(x, y, z - 1) && m.has(x + 1, y, z) && m.has(x - 1, y, z) && m.has(x, y + 1, z)) return; if (o.eyes && o.eyes(x, y, z)) return;
      const c = cols[Math.floor(V.hash(X, Y, Z, sd + 1) * cols.length)]; v.c = c.c || c; v.g = c.g || 0; if (h < o.amt * (o.slip == null ? 0.3 : o.slip)) { const q = 2 + Math.floor(V.hash(X, Y, Z, sd + 2) * (o.far || 3)), dz = z >= 0 ? 1 : -1, up = V.hash(X, Y, Z, sd + 3) > 0.6 ? 1 : 0; adds.push([x, y + up * q, z + (up ? 0 : dz * q), v]); } });
    adds.forEach(([x, y, z, v]) => { if (m.has(x, y, z) || y < 1) return; m.part = v.p || 'core'; m.set(x, y, z, v.c, v.g); }); m.part = put; };
  // a scatter of small floating cubes (dust, spores, sparks) riding on one part
  B.motes = (S, part, n, box, cols, size, seed, parent) => { if (parent !== undefined) S.joint(part, [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, 0], parent); S.part(part, () => { for (let i = 0; i < n; i++) { const h = (q) => V.hash(i, q, seed || 5, 11), p = S.w([lerp(box[0], box[3], h(1)), lerp(box[1], box[4], h(2)), lerp(box[2], box[5], h(3))]).map(R), z = 1 + (h(4) < (size || 0.3) ? 1 : 0), c = cols[Math.floor(h(5) * cols.length)]; for (let a = 0; a < z; a++) for (let b = 0; b < z; b++) for (let d = 0; d < z; d++) if (!S.m.has(p[0] + a, p[1] + b, p[2] + d)) S.put(p[0] + a, p[1] + b, p[2] + d, c); } }); };
})(typeof window !== 'undefined' ? window : globalThis);
/* heads and coats several families share */
(function (root) {
  'use strict';
  const V = root.A && root.A.Voxel, B = V && V.bestiary; if (!B || !B.beastHead) return;
  const { R, abs, sin, cos, PI, max, min, lerp, clamp, mix3, add } = B.util, EY = B.EYE;
  // a cat: short square muzzle, wide cheeks, small round or pointed ears. o adds to or replaces beastHead's options
  B.catHead = (S, at, st, k, f, eye, o) => B.beastHead(S, at, Object.assign({ k, fur: f, r: [4.5, 4.2, 4.3], muz: [2, 6.4, 3.7, 2.6, -4, -3.8, 2.4, 0.4], nose: [1.2, 0.7, -0.5, '#4a2a34'], jaw: [0.88, 1.3], lip: f.deep, eye: [0.7, 1.4, st === 1 ? EY.cub : EY.slit, eye], brow: [-1.4, 5, 2.7, 1.5, f.deep], cheek: [st === 1 ? 2 : 3, 0.7, [f.light, f.pale, f.base]], teeth: st > 1 ? ['#ffffff', 1, 1.4] : null, ears: { at: [-1.6, 3.1, 3], to: [[-0.3, 1.5, 0.5], [-0.5, 2.9, 0.8]], shape: B.leafy(1.6 * k), in: f.pale } }, o || {}));
  // a dog-shaped head: long muzzle, upright pointed ears
  B.dogHead = (S, at, st, k, f, eye, o) => B.beastHead(S, at, Object.assign({ k, fur: f, r: [4.7, 4.4, 4.5], muz: [2.2, [8, 9.6, 10.4][st - 1], 3.8, 1.8, -3.9, -3.5, 2.4, -0.4], nose: [1.1, 0.8, -0.9, '#1c1420'], jaw: [0.88, 1.3], lip: f.deep, eye: [0.8, 1.3, st === 1 ? EY.cub : EY.keen, eye], brow: [-1.3, 5.6, 2.7, 1.3, f.deep], cheek: [4, 0.9, [f.light, f.pale, f.shade]], teeth: st > 1 ? ['#ffffff', 2, 1.3] : null, ears: { at: [-1.8, 3.3, 2.6], to: [[-1.2, 3.6, 0.8], [-1.9, 6.6, 1]], w: 2.5 } }, o || {}));
  // patches on the hide: each cell of the pattern keeps a dark ring round its own middle (rosettes) or a solid spot
  B.spots = (S, coat, o) => { const sz = o.size * S.s; return (x, y, z, t) => { const X = Math.floor(x / sz), Y = Math.floor(y / sz), Z = z >= 0 ? 0 : 1, jx = V.hash(X, Y, Z, 31) * sz * 0.4, jy = V.hash(X, Y, Z, 32) * sz * 0.4, d = Math.hypot(x - (X + 0.3) * sz - jx, (y - (Y + 0.3) * sz - jy) * 1.15) / sz; if (o.lo != null && y / S.s < o.lo) return coat(x, y, z, t); if (o.ring ? d < o.r && d > o.r * 0.5 && V.hash(x, y, Z, 33) > 0.16 : d < o.r) return typeof o.col === 'function' ? o.col(X, Y) : o.col; if (o.ring && o.in && d <= o.r * 0.5) return o.in; return coat(x, y, z, t); }; };
  // small upright quills or blades spread over a back: from a to b, spreading to both sides
  B.quills = (S, a, b, rows, n, len, r, cols, o) => { o = o || {}; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const t = (i + (j % 2) * 0.5) / n, u = rows > 1 ? j / (rows - 1) * 2 - 1 : 0, p = mix3(a, b, t), an = u * (o.arc || 1.25), l = (typeof len === 'function' ? len(t, u) : len) * (0.86 + V.hash(i, j, 3, 9) * 0.28); S.tuft([p[0], p[1] + cos(an) * (o.rad || 3) * 0.55, p[2] + sin(an) * (o.rad || 3)], [-(o.back == null ? 0.8 : o.back), cos(an), sin(an)], l, r, B.lock(cols)); } };
  // a slim leaf-shaped fin for panels, its rays drawn darker. c: [membrane, ray, edge]
  B.finCol = (c, rays, p) => (u, v) => { const h = Math.pow(sin(PI * clamp(0.12 + u * 0.76)), p || 0.7); if (abs(v) > h) return null; return abs(v) > h * 0.8 || u > 0.9 ? c[2] : R(v * (rays || 4) * 2) % 2 ? c[1] : c[0]; };
  // half of a tail fin (a crescent): used twice, up and down
  B.fluke = (S, at, len, wid, col, o) => { o = o || {}; [1, -1].forEach((q) => { const d = o.flat ? [-0.75, 0.05, q] : [-0.75, q, 0], P = [at, [at[0] + d[0] * len * 0.4, at[1] + d[1] * len * 0.55, at[2] + d[2] * len * 0.55], [at[0] + d[0] * len * 1.1, at[1] + d[1] * len, at[2] + d[2] * len]]; S.sheet(S.curve(P, R(len * S.s * 1.8)), () => [1, 0, 0], (t) => wid * (1 - t * 0.75), o.th || 2, (t, a, b) => (typeof col === 'function' ? col(t, a, b) : t > 0.8 ? col[1] : col[0])); }); };
})(typeof window !== 'undefined' ? window : globalThis);
