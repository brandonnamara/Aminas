/* Aminas — Pixel Bestiary body kit: the anatomy the families share, on top of the sculptor in voxel-bestiary.js.
   B.quad    a standing four-legged body with real joints (shoulder, elbow, wrist; hip, hock, ankle)
   B.upright a standing two-legged figure (hips, knees, ankles; shoulders, elbows, wrists)
   B.bird    a perching bird; B.feet: paws, hooves, claws, columns, fists, talons
   B.batWing / B.featherWing, B.tail, B.ear, B.flame, B.leaves, B.crystal, B.plates
   Everything is in design units (see voxel-bestiary.js). A species file supplies the proportions, the colours, its own
   head and its own dressing; nothing here decides what a creature looks like. */
(function (root) {
  'use strict';
  const V = root.A && root.A.Voxel, K = V && V.kit, B = V && V.bestiary; if (!B) return;
  const R = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min;
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v) => max(0, min(1, v)), norm = K.norm, glow = K.glow;
  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], add = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  B.util = { R, abs, sin, cos, PI, max, min, lerp, clamp, norm, glow, mix3, add, cross };

  // colour by height, in calm bands: S.tone(palette, low, high) in design units; soft: no deep band
  B.tone = (S, p, lo, hi) => B.fur(p, lo * S.s, hi * S.s);
  // tapered lock whose tip pales: cols from root to tip
  B.lock = (cols) => (x, y, z, t) => cols[min(cols.length - 1, Math.floor(t * cols.length))];

  /* ---------------------------------------------------------------- feet: (S, x, z, colours, k) at the ankle's x */
  B.feet = {
    paw: (S, x, z, c, k) => { k = k || 1; S.blob([x + 0.6 * k, 1.5 * k, z], [2.5 * k, 1.7 * k, 2.1 * k], c[0], 2.8); for (let i = -1; i <= 1; i++) S.blob([x + 2.4 * k, 1.25 * k, z + i * 1.4 * k], [1.25 * k, 1.45 * k, 0.7 * k], c[i ? 1 : 2], 3); },
    claw: (S, x, z, c, k) => { k = k || 1; S.blob([x + 0.5 * k, 1.4 * k, z], [2.4 * k, 1.6 * k, 2.1 * k], c[0], 2.8); for (let i = -1; i <= 1; i++) { S.blob([x + 2 * k, 1.2 * k, z + i * 1.5 * k], [1.4 * k, 1.2 * k, 0.75 * k], c[1], 3); S.tuft([x + 2.9 * k, 1.1 * k, z + i * 1.6 * k], [1, -0.32, i * 0.12], 1.9 * k, 0.72 * k, c[2]); } },
    hoof: (S, x, z, c, k) => { k = k || 1; [-1, 1].forEach((i) => S.blob([x + 0.5 * k, 1.2 * k, z + i * 0.86 * k], [1.95 * k, 1.35 * k, 0.8 * k], c[0], 4)); S.blob([x + 0.1 * k, 2.7 * k, z], [1.5 * k, 0.7 * k, 1.4 * k], c[1], 3); },
    column: (S, x, z, c, k) => { k = k || 1; S.blob([x + 0.3 * k, 1.5 * k, z], [2.8 * k, 1.9 * k, 2.6 * k], c[0], 3); for (let i = -1; i <= 1; i++) S.blob([x + (i ? 2.5 : 2.9) * k, 0.9 * k, z + i * 1.55 * k], [0.95 * k, 1 * k, 0.72 * k], c[1], 4); },
    fist: (S, x, z, c, k) => { k = k || 1; S.blob([x + 0.5 * k, 1.8 * k, z], [2.2 * k, 1.9 * k, 2.1 * k], c[0], 3); for (let i = 0; i < 4; i++) S.blob([x + 2.1 * k, 1.3 * k, z + (i - 1.5) * 1.02 * k], [0.95 * k, 1.35 * k, 0.5 * k], c[1], 3.4); },
    foot: (S, x, z, c, k) => { k = k || 1; S.blob([x + 1 * k, 1.1 * k, z], [3 * k, 1.25 * k, 1.8 * k], c[0], 3); for (let i = 0; i < 4; i++) S.blob([x + 3.6 * k, 0.9 * k, z + (i - 1.5) * 0.92 * k], [0.95 * k, 0.95 * k, 0.45 * k], c[1], 3.4); },
    talon: (S, x, z, c, k) => { k = k || 1; [[1, 0], [0.86, 0.62], [0.86, -0.62], [-1, 0]].forEach(([dx, dz], i) => { const l = i === 3 ? 1.9 : 3; S.limb([[x, 1.1 * k, z, 0.95 * k], [x + dx * l * k, 0.8 * k, z + dz * l * k, 0.7 * k]], c[0]); S.tuft([x + dx * (l + 0.2) * k, 0.8 * k, z + dz * (l + 0.2) * k], [dx, -0.3, dz], 1.5 * k, 0.6 * k, c[2]); }); },
  };

  /* ---------------------------------------------------------------- four legs
     P: hipX hipY shX shY; rh, rc haunch and chest radii; waist; belly (its drop); fz, bz leg spacing; col the hide;
     fl [shoulder, elbow, wrist radii]; bl [thigh, knee, hock, ankle radii]; elbow, hock heights; bend (how far the hock
     sets back: 2.6 for a runner, 0.6 for a pillar); ank ankle height; stance [front L, front R, back L, back R] */
  B.quad = function (S, P) {
    const { hipX, hipY, shX, shY } = P, rh = P.rh || [5, 5.4, 4.7], rc = P.rc || [5.2, 6.1, 5], col = P.col, legC = P.legCol || col, fz0 = P.fz || rc[2] * 0.72, bz0 = P.bz || rh[2] * 0.8;
    const fl = P.fl || [2.9, 1.9, 1.5], bl = P.bl || [4.3, 2.5, 1.75, 1.5], elY = P.elbow || shY * 0.47, hkY = P.hock || hipY * 0.43, bend = P.bend == null ? 2.6 : P.bend, ank = P.ank || 2.4, st = P.stance || [1.6, -1.4, 1.6, -1.4], out = { legs: {} };
    S.joint('hips', [hipX + 2, hipY, 0], null); S.joint('chest', [shX - 3, shY, 0], null); S.joint('neck', P.neck || [shX + rc[0] * 0.3, shY + rc[1] * 0.58, 0], 'chest');
    S.part('core', () => S.limb([[hipX, hipY, 0, rh[1] * 0.88], [lerp(hipX, shX, 0.45), lerp(hipY, shY, 0.45) - (P.belly || 0), 0, P.waist || 4.2], [shX, shY, 0, rc[1] * 0.86]], col));
    S.part('hips', () => S.blob([hipX, hipY - 0.2, 0], rh, col, P.n || 2.3)); S.part('chest', () => S.blob([shX, shY - 0.4, 0], rc, col, P.n || 2.3));
    S.sym((sd, side) => {
      const fz = sd * fz0, bz = sd * bz0, x = shX + 0.6 + (sd > 0 ? st[0] : st[1]), top = [shX + 0.6 + (sd > 0 ? st[0] : st[1]) * 0.25, shY - rc[1] * 0.42, fz], el = [x - (P.elb == null ? 0.4 : P.elb), elY, fz * (P.splay || 1)], wr = [x + (P.wrist == null ? 0.7 : P.wrist), ank, fz * (P.splay || 1)];
      S.joint('legF' + side, [top[0], top[1] + 0.4, fz], 'chest'); S.joint('shinF' + side, el, 'legF' + side); S.joint('pawF' + side, wr, 'shinF' + side);
      S.part('legF' + side, () => S.limb([[top[0], top[1], fz, fl[0]], el.concat(fl[1])], legC)); S.part('shinF' + side, () => S.limb([el.concat(fl[1]), wr.concat(fl[2])], legC)); S.part('pawF' + side, () => P.foot(S, wr[0] - 0.2, wr[2], true, sd));
      const h = hipX + (sd > 0 ? st[2] : st[3]), hk = [h - bend + 0.4, hkY, bz], an = [h - bend * 0.35 + 0.1, ank, bz];
      S.joint('legB' + side, [h, hipY - rh[1] * 0.2, bz], 'hips'); S.joint('shinB' + side, hk, 'legB' + side); S.joint('pawB' + side, an, 'shinB' + side);
      S.part('legB' + side, () => { S.blob([h + 0.6, hipY - rh[1] * 0.46, bz * 0.95], [bl[0], hipY * 0.28 + bl[0] * 0.05, P.haunch || bl[0] * 0.6], legC, 2.3); S.limb([[h + bend * 0.75, lerp(hkY, hipY, 0.5), bz, bl[1]], hk.concat(bl[2])], legC); });
      S.part('shinB' + side, () => S.limb([hk.concat(bl[2]), an.concat(bl[3])], legC)); S.part('pawB' + side, () => P.foot(S, an[0], bz, false, sd));
      out.legs[side] = { top, el, wr, h, hk, an, fz: el[2], bz };
    });
    return out;
  };
  // a neck as one or more tapering lengths ending behind the skull; head joint is made by the head itself
  B.neck = (S, pts, col) => S.part('neck', () => S.limb(pts, col));

  /* ---------------------------------------------------------------- tails: four joints along a curve; col(t, q) with q up/down across it */
  B.tail = function (S, pts, n, col, parent) {
    const c = S.curve(pts, n), seg = [0, 0.26, 0.5, 0.75, 1].map((t) => R(t * n)), nm = ['tail', 'tail2', 'tail3', 'tail4'];
    nm.forEach((k, i) => S.joint(k, c[seg[i]], i ? nm[i - 1] : parent === undefined ? 'hips' : parent));
    nm.forEach((k, i) => S.part(k, () => { for (let j = seg[i]; j < seg[i + 1]; j++) { const a = c[j], b = c[j + 1], A1 = S.w(a), ra = max(0.5, a[3] * S.s); S.m.capsule(A1, S.w(b), ra, max(0.5, b[3] * S.s), (x, y, z) => col(j / n, clamp((y - A1[1]) / ra * 0.5 + 0.5), x, y, z)); } }));
    return { at: (t) => c[R(t * n)], part: (t) => nm[min(3, seg.findIndex((s, i) => R(t * n) <= seg[i + 1]))] };
  };

  /* ---------------------------------------------------------------- ears: a cupped leaf on two joints. col(t, x, layer): layer 2 is the inside */
  B.ear = function (S, sd, side, pts, face, half, col, parent) {
    const L = pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]), 0), n = max(6, R(L * S.s * 1.7)), c = S.curve(pts, n), k = R(n * 0.52);
    S.joint('ear' + side, pts[0], parent || 'head'); S.joint('earTip' + side, c[k], 'ear' + side);
    [[0, k, 'ear'], [k, n, 'earTip']].forEach(([i0, i1, nm]) => S.part(nm + side, () => S.sheet(c.slice(i0, i1 + 1), () => cross(face, [0, 1, 0]), (t) => half((i0 + t * (i1 - i0)) / n), 2, (t, x, l) => col((i0 + t * (i1 - i0)) / n, x, l))));
  };
  // a pointed ear shape: broad low, straight to the tip
  B.point = (w) => (t) => w * (t < 0.18 ? 0.8 + t * 1.1 : Math.pow(1 - (t - 0.18) / 0.84, 0.85)) + 0.15;
  B.leafy = (w) => (t) => w * Math.pow(sin(PI * clamp(0.1 + t * 0.86)), 0.75) + 0.1;

  /* ---------------------------------------------------------------- fire: a tongue that bends back on itself, hot at its heart */
  B.flame = function (S, b, d, len, r, cols, sway, seed) {
    const D = norm(d), q = norm(cross(D, abs(D[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])), w = (sway == null ? 0.16 : sway) * len * ((seed || 0) % 2 ? -1 : 1), up = (k) => len * k;
    const p = [b, add(add(b, D, len * 0.36), q, w), add(add(b, D, len * 0.72), q, -w * 0.5), add(add(b, D, len), q, w * 0.4)]; p[2] = [p[2][0], p[2][1] + up(0.05), p[2][2]]; p[3] = [p[3][0], p[3][1] + up(0.16), p[3][2]];
    S.limb([p[0].concat(r * 0.8), p[1].concat(r), p[2].concat(r * 0.58), p[3].concat(0.42 / S.s)], (x, y, z, t) => cols[min(cols.length - 1, Math.floor(t * cols.length))]);
  };
  // a crest of tongues from a to b
  B.flames = (S, a, b, n, dir, len, r, cols, o) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5, d = typeof dir === 'function' ? dir(t, i) : dir, l = (typeof len === 'function' ? len(t) : len) * (i % 2 ? 0.76 : 1); B.flame(S, mix3(a, b, t), [d[0], d[1], d[2] + ((i % 3) - 1) * ((o && o.fan) || 0.22)], l, r * (i % 2 ? 0.86 : 1), cols, 0.14, i); } };

  /* ---------------------------------------------------------------- leaves, berries, stones, crystals */
  B.leaves = (S, list, len, r, cols) => list.forEach(([b, d], i) => S.tuft(b, d, len * (0.84 + V.hash(i, 3, 1, 8) * 0.36), r, (x, y, z, t) => (t > 0.7 ? cols[3] : cols[i % 3])));
  // points spread evenly over the upper part of a dome: f(point, outward direction, index)
  B.dome = (c, r, n, low, f) => { for (let i = 0; i < n; i++) { const y = lerp(1, low, (i + 0.5) / n), a = i * 2.399963, q = Math.sqrt(max(0, 1 - y * y)), d = [cos(a) * q, y, sin(a) * q]; f([c[0] + d[0] * r[0], c[1] + d[1] * r[1], c[2] + d[2] * r[2]], d, i); } };
  B.crystal = (S, b, d, len, r, cols) => { const D = norm(d), e = add(b, D, len), k = add(b, D, len * 0.62); S.limb([b.concat(r * 0.8), k.concat(r)], (x, y, z, t) => cols[t < 0.5 ? 0 : 1]); S.limb([k.concat(r), e.concat(0.4 / S.s)], (x, y, z, t) => cols[t > 0.5 ? 2 : 1]); };
  // hide or rock in large plates with a seam: P { size, seed, cols, seam, edge, c } (sizes in design units)
  B.plates = (S, P) => (x, y, z) => { const c = V.cells(x, y, z, (P.size || 4) * S.s, P.seed || 3); return P.seam && c.edge < (P.edge || 0.5) ? (typeof P.seam === 'function' ? P.seam(x, y, z) : P.seam) : P.cols[c.id % P.cols.length]; };

  /* ---------------------------------------------------------------- wings. Points are given for the left (+z) side */
  // leather on a bone frame: arm, wrist, fingers, a scalloped web. C { arm, bone, tip, claw, web: [edge … depth] }
  B.batWing = function (S, sd, side, P, C, parent) {
    const z = (p) => [p[0], p[1], p[2] * sd], r = z(P.root), e = z(P.elbow), W = z(P.wrist), T = P.tips.map(z), bd = z(P.body), N = T.length - 1, w = P.w || 1;
    const webC = (q) => (r1, u) => { const k = r1 + (V.hash(R(r1 * 24), R(u * 18), q, 6) - 0.5) * 0.06, n = C.web.length; return k > 0.86 ? C.web[0] : k > 0.66 ? C.web[1] : k > 0.42 ? C.web[min(2, n - 1)] : C.web[n - 1]; };
    S.joint('wing' + side, r, parent === undefined ? 'chest' : parent); S.joint('wingTip' + side, W, 'wing' + side);
    const bone = (a, b, r0, r1) => S.m.capsule(S.w(a), S.w(b), r0 * w, r1 * w, (x, y, zz, t) => (t > 0.86 ? C.tip : C.bone));
    S.part('wing' + side, () => { S.m.capsule(S.w(r), S.w(e), 1.7 * w, 1.4 * w, C.arm); S.m.capsule(S.w(e), S.w(W), 1.45 * w, 1.25 * w, C.arm); bone(W, T[N], 1, 0.75); S.web(W, T[N], bd, 0.16, webC(1)); S.web(W, bd, r, 0, webC(2)); S.web(W, r, e, 0, () => C.web[C.web.length - 1]); });
    S.part('wingTip' + side, () => { for (let i = 0; i < N; i++) bone(W, T[i], i ? 1 : 1.25, 0.75); for (let i = 0; i < N; i++) S.web(W, T[i], T[i + 1], 0.2, webC(3 + i)); if (P.claw) S.m.capsule(S.w(W), S.w(z(P.claw)), 1.4 * w, 0.8, C.claw); });
  };
  // feathers: a leading arm root-elbow-wrist-tip, flight feathers hanging from it, a layer of coverts over them.
  // P { root, elbow, wrist, tip, chord: [root, wrist, tip lengths], hang: [dir at root, dir at tip], n feathers, notch }
  // C { arm, cov: [2], sec, pri, tip, seam }
  B.featherWing = function (S, sd, side, P, C, parent) {
    const z = (p) => [p[0], p[1], p[2] * sd], g = [P.root, P.elbow, P.wrist, P.tip].map(z), d0 = z(norm(P.hang[0])), d1 = z(norm(P.hang[1])), chord = (u) => (u < 0.6 ? lerp(P.chord[0], P.chord[1], u / 0.6) : lerp(P.chord[1], P.chord[2], (u - 0.6) / 0.4)), dir = (u) => norm(mix3(d0, d1, Math.pow(u, 1.15)));
    const lead0 = S.curve(g, 40), end = lead0.map((p, i) => add(p, dir(i / 40), chord(i / 40))), len = (c) => c.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - c[i][0], p[1] - c[i][1], p[2] - c[i][2]), 0);
    const N = Math.ceil(max(len(lead0), len(end)) * S.s * 1.5), lead = S.curve(g, N), ks = R(N * 0.62), n = P.n || 9, nt = P.notch == null ? 1 : P.notch;
    S.joint('wing' + side, g[0], parent === undefined ? 'chest' : parent); S.joint('wingTip' + side, lead[ks], 'wing' + side);
    for (let i = 0; i <= N; i++) { const u = i / N, b = lead[i], D = dir(u), L = chord(u), f = u * n, fr = f - Math.floor(f), e = abs(fr - 0.5) * 2, cut = 1 - nt * (0.1 + 0.34 * Math.pow(u, 1.6)) * Math.pow(e, 1.8), seam = fr < 0.16;
      const nv = norm(cross(D, norm([g[3][0] - g[0][0], g[3][1] - g[0][1], g[3][2] - g[0][2]]))), o = nv[2] * sd >= 0 ? 1 : -1, cv = 0.36 + 0.05 * (1 - Math.pow(abs((u * n * 1.6) % 1 - 0.5) * 2, 2));
      S.part(i < ks ? 'wing' + side : 'wingTip' + side, () => { const st = 0.56 / S.s; for (let r = 0; r <= L * cut; r += st) { const k = r / L, p = S.w(add(b, D, r)); const c = k > 0.84 ? C.tip : seam && k > 0.3 ? C.seam : k > 0.56 || u > 0.72 ? C.pri : C.sec; S.put(p[0], p[1], p[2], c); if (k < cv) S.put(p[0] + nv[0] * o, p[1] + nv[1] * o, p[2] + nv[2] * o, C.cov[k > cv * 0.55 ? 1 : 0]); } }); }
    S.part('wing' + side, () => { for (let i = 0; i < ks; i++) S.m.capsule(S.w(lead[i]), S.w(lead[i + 1]), lerp(1.6, 1.15, i / ks) * (P.w || 1), lerp(1.6, 1.15, (i + 1) / ks) * (P.w || 1), C.arm); });
    S.part('wingTip' + side, () => { for (let i = ks; i < N; i++) S.m.capsule(S.w(lead[i]), S.w(lead[i + 1]), lerp(1.15, 0.6, (i - ks) / (N - ks)) * (P.w || 1), 0.6, C.arm); });
  };
  // a flat fan of long feathers or fin rays from one root: dirs given one by one. col(t, a) with a -1..1 across a feather
  B.fan = (S, b, dirs, len, half, across, col) => dirs.forEach((d, i) => { const D = norm(d), l = typeof len === 'function' ? len(i) : len, n = Math.ceil(l * S.s * 1.6), pts = Array.from({ length: n + 1 }, (_, j) => add(b, D, l * j / n)); S.sheet(pts, () => across, (t) => half * (t < 0.75 ? 0.55 + t * 0.6 : 1 - Math.pow((t - 0.75) / 0.25, 2) * 0.7), 1, (t, a) => col(t, a, i)); });

  /* ---------------------------------------------------------------- two legs
     P.leg [hip, knee, ankle] and P.arm [shoulder, elbow, wrist], each [x, y, z, r] for the left side; P.legR / P.armR for
     another pose on the right; P.stance [L, R] steps the feet; col functions; foot(S, ankle, sd, side), hand(S, wrist, sd, side) */
  B.upright = function (S, P) {
    const z = (p, sd) => [p[0], p[1], p[2] * sd, p[3]], out = {};
    S.sym((sd, side) => {
      const L = ((sd < 0 && P.legR) || P.leg).map((p) => z(p, sd)), dx = P.stance ? P.stance[sd > 0 ? 0 : 1] : 0; L[1][0] += dx * 0.5; L[2][0] += dx;
      S.joint('leg' + side, L[0], null); S.joint('shin' + side, L[1], 'leg' + side); S.joint('foot' + side, L[2], 'shin' + side);
      S.part('leg' + side, () => S.limb([L[0], L[1]], P.legCol)); S.part('shin' + side, () => S.limb([L[1].slice(0, 3).concat((P.shinR || [])[0] || L[1][3]), L[2]], P.shinCol || P.legCol)); S.part('foot' + side, () => P.foot(S, L[2], sd, side));
      const A = ((sd < 0 && P.armR) || P.arm); if (!A) return; const a = A.map((p) => z(p, sd));
      S.joint('arm' + side, a[0], null); S.joint('fore' + side, a[1], 'arm' + side); S.joint('hand' + side, a[2], 'fore' + side);
      S.part('arm' + side, () => S.limb([a[0], a[1]], P.armCol || P.legCol)); S.part('fore' + side, () => S.limb([a[1].slice(0, 3).concat((P.foreR || [])[0] || a[1][3]), a[2]], P.foreCol || P.armCol || P.legCol)); if (P.hand) S.part('hand' + side, () => P.hand(S, a[2], sd, side));
      out[side] = { leg: L, arm: a };
    });
    return out;
  };
  // a mitt: palm, four fingers curled forward, a thumb
  B.hand = (S, w, sd, c, k, curl) => { k = k || 1; const g = curl == null ? 0.5 : curl; S.blob([w[0] + 0.3 * k, w[1] - 1.2 * k, w[2]], [1.3 * k, 1.5 * k, 1.25 * k], c[0], 3); for (let i = 0; i < 3; i++) S.limb([[w[0] + (i - 1) * 0.95 * k + 0.4 * k, w[1] - 2.2 * k, w[2], 0.58 * k], [w[0] + (i - 1) * 0.95 * k + (0.4 + g) * k, w[1] - 3.9 * k, w[2] - sd * 0.5 * k, 0.5 * k]], c[1] || c[0]); S.limb([[w[0] + 1.2 * k, w[1] - 1 * k, w[2] - sd * 0.4 * k, 0.55 * k], [w[0] + 2.1 * k, w[1] - 2.3 * k, w[2] - sd * 1 * k, 0.45 * k]], c[1] || c[0]); };

  // registering a line at the standard: three statures, soft occlusion between blocks
  B.line = (id, fn, stature) => { B.LINES[id] = fn; V.register(id, (st) => { const m = fn(st); m.ao = true; m.stature = Math.max(0.95, Math.min(1.2, (stature || [0.96, 1.05, 1.18])[st - 1])); return m; }); };
})(typeof window !== 'undefined' ? window : globalThis);
/* the finishing touches shared by several species files */
(function (root) {
  'use strict';
  const V = root.A && root.A.Voxel, B = V && V.bestiary; if (!B || !B.util) return; const { R, sin, cos, abs, max } = B.util;
  // chest fur in ragged layers. c [x, top y]; w half width; lock(row, i, a) -> colour function
  B.ruff = (S, c, rows, w, len, lock, o) => { o = o || {}; for (let r = 0; r < rows; r++) { const n = (o.n || 7) - (r > 2 ? r - 2 : 0); for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * (o.arc || 2.3) * (1 - r * 0.09); S.tuft([c[0] + cos(a) * 1.9 - 1.2 - (r ? 0 : 0.7), c[1] - r * (o.step || 2.8), sin(a) * (w - r * 0.35)], [0.35 + cos(a) * 0.35, -1, sin(a) * 0.5], len - (i % 2) * len * 0.2, o.r || 1.3, lock(r, i, a)); } } };
  // a mark drawn pixel by pixel on the flank: rows of letters at [x, y] (design units, top left), on the outermost blocks
  B.mark = (S, at, rows, keys, sd) => { const m = S.m, x0 = R(at[0] * S.s), y0 = R(at[1] * S.s); rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { if (r[i] === '.') continue; for (let q = R(16 * S.s); q > 0; q--) { const v = m.v.get((x0 + i) + ',' + (y0 - j) + ',' + (sd * q)); if (v) { const c = keys[r[i]]; v.c = c.c || c; v.g = c.g || 0; break; } } } }); };
  // the same on the front of the chest (x is the depth)
  B.crest = (S, at, rows, keys) => { const m = S.m, z0 = (rows[0].length - 1) / 2, y0 = R(at * S.s); rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { if (r[i] === '.') continue; for (let q = R(20 * S.s); q > -4; q--) { const v = m.v.get(q + ',' + (y0 - j) + ',' + R(i - z0)); if (v && !/^(head|ear|jaw|leg|shin|paw|lid|crown)/.test(v.p || '')) { const c = keys[r[i]]; v.c = c.c || c; v.g = c.g || 0; break; } } } }); };
  // a flat-ended tube from a to b; hollow: its inner radius. col(t along, d across, x, y, z)
  B.tube = (S, a, b, r0, r1, col, hollow) => { const A = S.w(a), E = S.w(b), D = [E[0] - A[0], E[1] - A[1], E[2] - A[2]], L = Math.hypot(D[0], D[1], D[2]) || 1, q = max(r0, r1) * S.s + 1, h = (hollow || 0) * S.s; D.forEach((v, i) => { D[i] = v / L; });
    S.m.fill([0, 1, 2].map((i) => Math.min(A[i], E[i]) - q).concat([0, 1, 2].map((i) => max(A[i], E[i]) + q)), (x, y, z) => { const v = [x - A[0], y - A[1], z - A[2]], t = v[0] * D[0] + v[1] * D[1] + v[2] * D[2]; if (t < -0.01 || t > L) return false; const d = Math.hypot(v[0] - D[0] * t, v[1] - D[1] * t, v[2] - D[2] * t); return d <= (r0 + (r1 - r0) * t / L) * S.s && d >= h; },
      typeof col === 'function' ? (x, y, z) => { const v = [x - A[0], y - A[1], z - A[2]], t = v[0] * D[0] + v[1] * D[1] + v[2] * D[2]; return col(t / L, Math.hypot(v[0] - D[0] * t, v[1] - D[1] * t, v[2] - D[2] * t) / S.s, x, y, z); } : col); };
  // a hard dark line along the jaw, drawn on the side of the face from x0 to x1 (units) at height y (number or function)
  B.lip = (H, S, x0, x1, y, c) => S.sym((sd) => { for (let x = R(x0 * S.s); x <= R(x1 * S.s); x++) H.cell(x, R((typeof y === 'function' ? y(x / S.s) : y) * S.s), sd, c, 0); });
})(typeof window !== 'undefined' ? window : globalThis);
/* birds: the body on its legs, and a head with a proper beak */
(function (root) {
  'use strict';
  const V = root.A && root.A.Voxel, B = V && V.bestiary; if (!B || !B.util) return; const { R, max, min, lerp } = B.util;
  /* P: body [[x,y,z,r]…] from rump to breast; col(x,y,z); leg [hip, knee, ankle] each [x,y,z,r] for the left side;
     thigh, shank colours; foot [colours, k]; stance [L, R]; neck [[x,y,z,r]…] or none */
  B.bird = (S, P) => {
    const a = P.body[0], b = P.body[P.body.length - 1]; S.joint('hips', a, null); S.joint('chest', [lerp(a[0], b[0], 0.6), lerp(a[1], b[1], 0.6), 0], null); S.part('core', () => S.limb(P.body, P.col));
    if (P.neck) { S.joint('neck', P.neck[0], null); S.part('neck', () => S.limb(P.neck, P.neckCol || P.col)); }
    if (P.leg) S.sym((sd, side) => { const L = P.leg.map((p) => [p[0], p[1], p[2] * sd, p[3]]), dx = P.stance ? P.stance[sd > 0 ? 0 : 1] : 0; L[1][0] += dx * 0.5; L[2][0] += dx; S.joint('leg' + side, L[0], null); S.joint('shin' + side, L[1], 'leg' + side); S.joint('foot' + side, L[2], 'shin' + side);
      S.part('leg' + side, () => S.limb([L[0], L[1]], P.thigh || P.col)); S.part('shin' + side, () => S.limb([L[1].slice(0, 3).concat(L[2][3] * 1.1), L[2]], P.shank)); S.part('foot' + side, () => (P.footFn ? P.footFn(S, L[2], sd) : B.feet.talon(S, L[2][0], L[2][2], P.foot[0], P.foot[1]))); });
  };
  /* o: k size; r [rx, ry, rz]; col; beak { x, len, w, y, up, low, hook, cols: [top, edge, tip, line] } all in units of k;
     eye [px, py, rows, keys], lid; brow [x0, x1, y0, y1, colour fn]; name for a second head */
  B.birdHead = (S, at, o) => {
    const H = S.head(at, o.slope || 0), k = o.k, r = o.r || [4.2, 4, 3.8], b = o.beak, nm = o.name || '';
    H.blob([0, 0, 0], r.map((v) => v * k), o.col, o.n || 2.4); if (o.dress) o.dress(H);
    const x0 = b.x * k, x1 = (b.x + b.len) * k, y = b.y * k, hk = (b.hook || 0) * k;
    S.joint('jaw' + nm, H.unit(x0 - 0.6 * k, y - 0.3 * k, 0), 'head' + nm);
    S.part('jaw' + nm, () => H.wedge(x0 - 1.2 * k, x0 + b.len * (b.jaw || 0.74) * k, [b.w * 0.86 * k, b.w * 0.34 * k], [y - (b.low + 0.2) * k, y - b.low * 0.5 * k - 0.4], [y, y], (x, yy) => (yy > y - 0.5 / S.s ? b.cols[3] : b.cols[1]), 3));
    H.wedge(x0 - 1.6 * k, x1, [b.w * k, b.w * 0.36 * k], [y, y - hk * 0.35], [y + b.up * k, y + b.up * 0.34 * k - hk * 0.2], (x, yy) => (x > x1 - b.len * 0.3 * k ? b.cols[2] : yy < y + b.up * 0.28 * k ? b.cols[1] : b.cols[0]), 3);
    if (hk) H.wedge(x1 - 1.5 * k, x1 + 0.35 * k, [b.w * 0.42 * k, b.w * 0.26 * k], [y - hk, y - hk], [y + b.up * 0.5 * k, y + b.up * 0.1 * k], b.cols[2], 3);
    if (o.nostril !== false) S.sym((sd) => H.cell(R((x0 + b.len * 0.18 * k) * S.s), R((y + b.up * 0.62 * k) * S.s), sd, b.cols[3], 0));
    if (o.eye) H.eye(o.eye[0] * k, o.eye[1] * k, o.eye[2], o.eye[3], o.lid, 'lid' + nm, 'head' + nm); if (o.eyeF) H.eyeF(o.eyeF[0], o.eyeF[1] * k, o.eyeF[2], o.eyeF[3], o.lid, 'lid' + nm, 'head' + nm);
    if (o.brow) H.brow(o.brow[0] * k, o.brow[1] * k, o.brow[2] * k, o.brow[3] * k, o.brow[4], null, o.brow[5] || 2);
    S.joint('head' + nm, H.unit(-r[0] * 0.5 * k, -r[1] * 0.8 * k, 0), o.parent === undefined ? 'neck' : o.parent); S.joint('mouth' + nm, H.unit(b.x * k + b.len * k * 0.8, y, 0), 'head' + nm); S.joint('crest' + nm, H.unit(-0.4 * k, r[1] * k, 0), 'head' + nm);
    return H;
  };
  // a ribbon through the air: width w0 -> w1, col(t, a); th blocks thick
  B.ribbon = (S, pts, half, across, col, th) => { const c = S.curve(pts, max(8, R(pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]), 0) * S.s * 1.6))); S.sheet(c, typeof across === 'function' ? across : () => across, typeof half === 'function' ? half : () => half, th || 1, col); return c; };
  // a ring of blocks. c centre; r radius; axis 'x' (faces forward), 'y' (lies flat); col(t); gap(t) true to leave out
  B.ring = (S, c, r, axis, col, w, gap) => { const n = Math.ceil(r * S.s * 7); for (let i = 0; i < n; i++) { const t = i / n, a = t * Math.PI * 2; if (gap && gap(t)) continue; const u = Math.cos(a) * r, v = Math.sin(a) * r, p = axis === 'y' ? [c[0] + u, c[1], c[2] + v] : [c[0], c[1] + v, c[2] + u]; const q = S.w(p), k = col(t); S.put(q[0], q[1], q[2], k); if (w > 1) { const g = axis === 'y' ? [c[0] + u * (1 + 0.8 / r / S.s), c[1], c[2] + v * (1 + 0.8 / r / S.s)] : [c[0], c[1] + v * (1 + 0.8 / r / S.s), c[2] + u * (1 + 0.8 / r / S.s)], e = S.w(g); S.put(e[0], e[1], e[2], k); } } };
  // a cut gem floating or set: two pyramids nose to nose
  B.gem = (S, c, h, r, cols) => { S.limb([[c[0], c[1] - h * 0.55, c[2], 0.3], [c[0], c[1], c[2], r]], cols[0]); S.limb([[c[0], c[1], c[2], r], [c[0], c[1] + h * 0.55, c[2], 0.3]], (x, y, z, t) => cols[t > 0.55 ? 2 : 1]); };
})(typeof window !== 'undefined' ? window : globalThis);
