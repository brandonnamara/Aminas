/* Aminas — Pixel Bestiary: the nine Dark families of the breeding roster. */
(function (root) {
  'use strict';
  const V = root.A && root.A.Voxel, B = V && V.bestiary; if (!B || !B.catHead) return;
  const { R, abs, sin, cos, PI, max, min, lerp, clamp, norm, glow, mix3, add } = B.util, lock = B.lock, pal = B.pal, eyes = B.eyes, EY = B.EYE;
  const start = (s) => { const m = new V.Model(); return [m, B.sculptor(m, s)]; };
  const VIO = [glow('#7a2ff0', 0.8), glow('#b45cff', 0.9), glow('#ecc8ff', 0.95)];

  /* ================================================================== NOCTYRA — the crescent-marked panther (Dark / Light) */
  const NO = pal('#423a64', { light: '#564b7f', pale: '#6c62a0', shade: '#332952', deep: '#251d3e' }), MO = [glow('#e8e2ff', 0.85), glow('#ffffff', 1), glow('#ffe9a8', 0.9)], EYE_NO = eyes('#ffd84a', '#0c0818');
  B.line('noctyra', (st) => {
    const i = st - 1, [m, S] = start([1.22, 1.06, 1][i]), k = [0.8, 0.98, 1.12][i], hip = [[-6.2, 10.8], [-9.6, 15.6], [-11.6, 17.8]][i], sh = [[4.4, 11], [6.6, 16], [8, 18.4]][i], hd = [[10.4, 17.4, 0], [15, 23.4, 0], [18, 26.6, 0]][i];
    B.mammal(S, { k, fur: NO, hip, sh, head: hd, nk: 1, leg: 0.98, toe: [NO.base, NO.light, MO[0]], quad: { waist: 3.7 * k, belly: -0.6, bend: 3 * k } });
    S.part('head', () => { const H = B.catHead(S, hd, st, k * 1.08, NO, EYE_NO, { under: NO.light, gum: '#3a2c50', nose: [1.2, 0.7, -0.5, '#7a6aa8'], teeth: st > 1 ? ['#f4f0ff', 1, 1.7] : null, ears: { at: [-1.6, 3.2, 3], to: [[-0.4, 1.8, 0.5], [-0.7, 3.6, 0.8]], w: 2, in: '#6a5a98', tip: st === 3 ? MO[0] : null, tipAt: 0.84 } });
      // the crescent on the brow
      const c = H.unit(0.6 * k, 4.6 * k, 0); S.part('head', () => { for (let a = -1.2; a <= 1.2; a += 0.12) { const r = [1.7, 2.3, 3][i] * k, w = cos(a / 1.2 * PI / 2) * 0.9; for (let q = 0; q <= w; q += 0.4) { const p = S.w([c[0] - abs(a) * 0.4, c[1] + (1 - cos(a)) * r * 1.6 + q, c[2] + sin(a) * r]); S.put(p[0], p[1], p[2], MO[q > 0.5 ? 1 : 0]); } } }); if (st === 3) { S.joint('halo', H.unit(-5.4 * k, 2, 0), 'head'); S.part('halo', () => { const o = H.unit(-5.4 * k, 1.5, 0); for (let a = -2.1; a <= 2.1; a += 0.03) { const w = 3.6 * cos(a / 2.1 * PI / 2); for (let q = 0; q <= w; q += 0.5) { const g = 12 - q, p = S.w([o[0], o[1] - cos(a) * g + 5, sin(a) * g]); [0, 1].forEach((x) => S.put(p[0] - x, p[1], p[2], q < 0.6 ? MO[1] : MO[0])); } } }); } });
    // crescents along the flank, shoulder to thigh
    const cr = [['.GG', 'GG.', 'G..', 'GG.', '.GG'], ['..GG', '.GG.', 'WG..', 'WG..', '.GG.', '..GG'], ['..GGG', '.WG..', 'WW...', 'WW...', '.WG..', '..GGG']][i], K = { G: MO[0], W: MO[1] };
    S.sym((sd) => { const xs = [[-1], [-7, -0.6, 5], [-9, -2.6, 2.6, 7.4]][i]; xs.forEach((x, j) => B.mark(S, [x, lerp(hip[1], sh[1], (x - hip[0]) / (sh[0] - hip[0])) + 3.4 * k], cr, K, sd)); });
    const hx = hip[0], hy = hip[1], tl = B.tail(S, [[hx - 4 * k, hy + 1.6, 0, 1.5 * k], [hx - 10 * k, hy - 2, 0, 1.3 * k], [hx - 16 * k, hy + 1, 0, 1.2 * k], [hx - 18.6 * k, hy + 8 * k, 0, 1.1 * k]], 30, (t, v) => (t > 0.9 ? MO[1] : st > 1 && (t * 7 | 0) % 2 && t > 0.4 ? MO[0] : v > 0.7 ? NO.light : NO.base)); void tl;
    if (st > 1) S.part('chest', () => B.ruff(S, [sh[0] + 3.4 * k, sh[1] + 4.6 * k], [0, 2, 3][i], 3.6 * k, 3.6 * k, (r) => lock([NO.shade, NO.light, st === 3 ? MO[0] : NO.pale]), { step: 2.4 * k, r: 1.2 * k }));
    return m;
  }, [0.95, 1.05, 1.18]);

  /* ================================================================== ABYSSKIN — the anglerfish (Dark / Water) */
  const AB = pal('#413d81', { light: '#5650a3', pale: '#918cd5', shade: '#322d6c', deep: '#221e52' }), EYE_AB = eyes('#58e0ff', '#0a0818'), TH = '#e8f0f0';
  B.line('abysskin', (st) => {
    const i = st - 1, [m, S] = start([1.36, 1.14, 1.0][i]), s = S.s, k = [0.86, 1.1, 1.36][i], y = [10, 12.5, 15][i], hide = (x, yy, z) => { const h = V.hash(x >> 1, yy >> 1, z >> 1, 6); return h < 0.12 ? AB.deep : h > 0.88 ? AB.pale : yy / s > y + 4 * k ? AB.light : yy / s < y - 3 * k ? AB.shade : AB.base; };
    S.joint('chest', [-2, y, 0], null); const tr = B.swim(S, [[2, y, 0, 6 * k], [-4 * k, y + 0.4, 0, 5.4 * k], [-9.6 * k, y + 1, 0, 2.8 * k], [-13 * k, y + 1.4, 0, 1.6 * k]], { wide: 0.92, tall: 1.04, split: [0.55, 0.82], col: (t, u, q, x, yy, z) => hide(x, yy, z) });
    S.part('tail2', () => { const e = tr.at(1); [-1, -0.5, 0, 0.5, 1].forEach((a, j) => S.sheet([e, [e[0] - 3 * k, e[1] + a * 2.6 * k, 0], [e[0] - 6.4 * k, e[1] + a * 5.6 * k, 0]].map((p) => p.slice(0, 3)).reduce((q, p, n, l) => (n ? q.concat(S.curve([l[n - 1], p], 8)) : q), []), () => [0, 1, 0], () => 1.1 * k, 1, (t) => (t > 0.86 ? VIO[1] : j % 2 ? AB.shade : AB.light))); });
    // the head is mostly mouth: needle teeth on both jaws, a small hard eye above
    S.part('head', () => { const H = B.beastHead(S, [2.4 * k, y + 0.8 * k, 0], { k, fur: AB, parent: null, r: [6, 6.4, 6], n: 2.4, col: (x, yy, z) => hide(x * s + 60, yy * s + y * s, z * s), muz: [1.6, 8, 5.8, 4.4, -4.6, -3.4, 4.6, 1.6], mn: 2.8, muzCol: (x, yy, z) => hide(x * s + 60, yy * s + y * s, z * s), jaw: [1.06, 2.7, AB.shade], gum: '#5a2a7a', eye: [2, 3, EY.cub, EYE_AB], brow: [0.4, 6.4, 4.6, 3, AB.deep] });
      S.sym((sd) => { for (let j = 0; j < 4; j++) { const z = sd * (0.7 + j * 1.15) * k, a = H.unit(7.6 * k - j * j * 0.24 * k, -1 * k, z); S.tuft(a, [0.12, -1, 0], (j % 2 ? 2 : 3.2) * k, 0.55, TH); } });
      S.part('jaw', () => S.sym((sd) => { for (let j = 0; j < 4; j++) { const z = sd * (1.1 + j * 1.05) * k; S.tuft(H.unit(7.8 * k - j * j * 0.24 * k, -2.2 * k, z), [0.2, 1, 0], (j % 2 ? 2.8 : 1.8) * k, 0.55, TH); } }));
      // the lure
      const n = [1, 1, 3][i]; for (let q = 0; q < n; q++) { const sz = q ? (q === 1 ? 1 : -1) : 0, l = [6, 9, q ? 9 : 13][i], a = H.unit(0.6 * k - q * 1.4, 6 * k - (q ? 0.8 : 0), sz * 2.6 * k), c = B.tent(S, 'ant' + (q + 1), 'head', [a.concat(0.75 * k), [a[0] - l * 0.1, a[1] + l * 0.66, a[2] + sz * 1.6, 0.62 * k], [a[0] + l * 0.55, a[1] + l * 0.86, a[2] + sz * 2.8, 0.55 * k], [a[0] + l * 0.98, a[1] + l * 0.4, a[2] + sz * 3, 0.5 * k]], (x, yy, z, t) => (t > 0.7 ? VIO[0] : AB.base)); S.part('ant' + (q + 1), () => { const e = c[14], r = (q ? 1.4 : [1.6, 2.1, 2.6][i]); S.blob([e[0], e[1] - r * 0.8, e[2]], [r, r * 1.15, r], (x, yy) => (yy / s > e[1] - r * 0.5 ? VIO[2] : VIO[1]), 2.4); }); } });
    // side fins, a ragged dorsal, and glowing lateral spots
    S.sym((sd, side) => B.panelWing(S, sd, side, [-3.4 * k, y - 1.6 * k, 4.6 * k], [-5 * k, -0.6 * k, 4.8 * k], [1.2 * k, 2.4 * k, 0], B.finCol([AB.base, AB.shade, VIO[0]], 3), { name: 'fin', parent: null, th: 2 }));
    S.part('core', () => { S.row([-1.6 * k, y + 5.6 * k, 0], [-7 * k, y + 4.6 * k, 0], [3, 5, 7][i], [-0.7, 1, 0], [2.6, 4.4, 6][i], 0.9 * k, [lock([AB.shade, VIO[0]]), lock([AB.base, VIO[1]])]); if (st > 1) S.sym((sd) => B.mark(S, [-8 * k, y + 1], ['G.G.G.G', '.......', '.G.G.G.'], { G: VIO[1] }, sd)); });
    if (st === 3) S.sym((sd, side) => { for (let q = 0; q < 2; q++) { const a = [1.6 * k - q * 5, y - 5.4 * k, sd * 2.4 * k]; B.tent(S, 'tent' + side + (q + 1), null, [a.concat(0.9), [a[0] - 1, a[1] - 3, a[2] * 1.2, 0.7], [a[0] - 3.4, a[1] - 6, a[2] * 1.1, 0.5]], (x, yy, z, t) => (t > 0.75 ? VIO[1] : AB.shade)); } });
    return m;
  }, [0.95, 1.05, 1.2]);

  /* ================================================================== THORNSHADE — the thorn-quilled porcupine (Dark / Grass) */
  const TP = pal('#594d68', { light: '#726383', pale: '#c0a7c0', shade: '#453a56', deep: '#312943' }), TQ = [['#1e2a22', '#2f5a34', '#5fa03c', '#b6e06a'], ['#241c30', '#3a3050', '#4f8a3a', '#9ad058']], ROSE = [glow('#d8307a', 0.7), glow('#ff7ab4', 0.85)], EYE_TP = eyes('#8fe03c', '#0e0a14');
  B.line('thornshade', (st) => {
    const i = st - 1, [m, S] = start([1.3, 1.12, 1][i]), k = [0.88, 1.06, 1.24][i], hip = [[-5, 7.6], [-7.4, 9.6], [-8.8, 11.4]][i], sh = [[4, 7.4], [5.8, 9.2], [7, 11]][i], hd = [[9.6, 8.8, 0], [13.2, 11, 0], [15.6, 13.2, 0]][i];
    B.mammal(S, { k, fur: TP, fat: 1.12, leg: 0.96, hip, sh, head: hd, nk: 1.1, foot: 'claw', toe: [TP.shade, TP.base, '#c8b89a'], fk: 0.9, quad: { ank: 2 * k, bend: 1.4 * k } });
    S.part('head', () => B.beastHead(S, hd, { k: k * 0.98, fur: TP, r: [4.4, 4, 4], muz: [1.6, 6.8, 3.4, 2.1, -3.4, -3.2, 2.2, 0.2], under: TP.light, muzCol: (x, y) => (y < -0.4 * k ? TP.pale : TP.light), nose: [1.3, 0.8, -0.6, '#120e18'], jaw: [0.86, 1.2, TP.pale], lip: TP.deep, eye: [0.8, 1, st === 1 ? EY.cub : EY.calm, EYE_TP], brow: [-1.2, 4.6, 2.3, 1.7, TP.deep], ears: { at: [-1.6, 2.4, 3.2], to: [[-0.2, 1, 0.8], [-0.4, 1.8, 1.3]], shape: B.leafy(1.3 * k), in: '#8a6a7c' } }));
    // quills: short on the crown, long over the rump; roses open among them in the last form
    const l = [3.8, 7.8, 12.6][i], bk = [0.9, 0.7, 0.35][i]; S.joint('mane1', [sh[0] - 1, sh[1] + 3 * k, 0], 'chest'); S.joint('mane2', [hip[0] + 1, hip[1] + 3 * k, 0], 'hips');
    S.part('head', () => B.quills(S, [hd[0] - 0.6 * k, hd[1] + 2.6 * k, 0], [hd[0] - 3.4 * k, hd[1] + 2.4 * k, 0], 5, 3, l * 0.5, 0.75, TQ[0], { rad: 2.6 * k, back: 1 }));
    S.part('mane1', () => { [0, 1].forEach((q) => B.quills(S, [sh[0] + 2.4 * k, sh[1] + 3.6 * k, 0], [(sh[0] + hip[0]) / 2, sh[1] + 4 * k, 0], [6, 8, 9][i], [3, 4, 5][i], l * 0.82, 0.85 + i * 0.1, TQ[q], { rad: 4.2 * k, back: bk + q * 0.3, arc: 1.5 })); });
    S.part('mane2', () => { [0, 1].forEach((q) => B.quills(S, [(sh[0] + hip[0]) / 2 - 1, hip[1] + 4 * k, 0], [hip[0] - 3.6 * k, hip[1] + 2.6 * k, 0], [6, 8, 10][i], [4, 5, 6][i], l, 0.95 + i * 0.12, TQ[1 - q], { rad: 4.6 * k, back: bk + 0.35 + q * 0.3, arc: 1.55 })); });
    if (st > 1) S.part('mane2', () => { [[-1, 6, 3], [-5, 7, -3], [-3, 8.4, 0], [-7, 5, 3.6], [-4, 5, -5]].slice(0, st === 2 ? 2 : 5).forEach(([x, y, z], j) => { const u = [1, 1.15, 1.5][i], c = [hip[0] + 4 * k + x * k, hip[1] + y * k * u, z * k * u]; B.petals(S, { c, n: 6, len: [0, 2.6, 3.4][i] * k, w: [0, 1.3, 1.6][i] * k, open: 0.8, turn: j * 0.1, col: (t, a) => (t < 0.3 ? ROSE[1] : abs(a) > 0.7 ? '#7a1848' : ROSE[0]) }); }); });
    S.joint('tail', [hip[0] - 5 * k, hip[1] + 1, 0], 'hips'); S.part('tail', () => S.row([hip[0] - 5 * k, hip[1] + 2, -2], [hip[0] - 5 * k, hip[1] + 2, 2], 5, [-1, 0.1, 0], l * 0.7, 0.9, [lock(TQ[0]), lock(TQ[1])]));
    return m;
  }, [0.95, 1.02, 1.14]);

  /* ================================================================== ASHMAW — the ember hyena (Dark / Fire) */
  const AS = pal('#6b5e74', { light: '#82748b', pale: '#aa9cb0', shade: '#51455d', deep: '#382e46' }), EM = [glow('#7a22d8', 0.8), glow('#c04cff', 0.9), glow('#ffb8f4', 0.95)], EYE_AS = eyes('#d058ff', '#120a18');
  B.line('ashmaw', (st) => {
    const i = st - 1, [m, S] = start([1.22, 1.06, 0.99][i]), k = [0.84, 1, 1.14][i], hip = [[-5.6, 9.8], [-8.2, 14.4], [-9.8, 16.4]][i], sh = [[4.2, 12], [6, 18.8], [7.2, 22]][i], hd = [[10.8, 17, 0], [15.4, 24.4, 0], [18, 28.4, 0]][i], base = B.tone(S, AS, hip[1] * 0.62, sh[1] + 5 * k);
    const hide = B.spots(S, base, { size: 3.6 * k, r: 0.34, col: AS.deep, lo: hip[1] * 0.5 });
    const q = B.mammal(S, { k, fur: AS, hip, sh, head: hd, nk: 1.12, hide, sock: [AS.deep, 0.34, AS.shade], toe: [AS.deep, AS.shade, EM[0]], quad: { rh: [4.6 * k, 4.6 * k, 4.1 * k], rc: [5.2 * k, 6.4 * k, 4.8 * k] } }); void q;
    S.part('head', () => { const H = B.dogHead(S, hd, st, k * 1.08, AS, EYE_AS, { muz: [2, [6.6, 8, 8.8][i], 3.9, 2.6, -4.3, -4, 2.4, 0.2], muzCol: (x, y) => (y < 0.4 ? AS.deep : AS.shade), nose: [1.3, 0.9, -0.4, '#0e0a12'], jaw: [0.96, 1.7, AS.deep], gum: EM[1], teeth: ['#f0e8f4', [1, 2, 3][i], 1.5], cheek: [3, 0.7, [AS.light, AS.pale, AS.base]], ears: { at: [-1.6, 3, 3], to: [[-0.6, 2, 1.2], [-1, 3.9, 1.7]], shape: B.leafy(2 * k), in: '#7a5a78' } }); if (st > 1) S.part('head', () => B.flames(S, H.unit(-1, 4 * k, 0), H.unit(-4 * k, 3.4 * k, 0), 3, [-0.8, 1, 0], [0, 4, 6][i], 1.2, EM)); });
    // the mane stands up along the sloping back, its tips burning
    const l = [3.6, 5.6, 8][i], c = [AS.deep, AS.shade, EM[0], EM[1]]; S.part('neck', () => B.quills(S, [hd[0] - 3.2 * k, hd[1] + 2.6 * k, 0], [sh[0] - 0.4, sh[1] + 5 * k, 0], 3, [4, 5, 6][i], l, 1.15 * k, c, { rad: 1.4 * k, back: 0.7, arc: 0.6 })); S.part('core', () => B.quills(S, [sh[0] - 1.4, sh[1] + 5 * k, 0], [hip[0], hip[1] + 4.6 * k, 0], 3, [4, 5, 7][i], (t) => l * (1 - t * 0.45), 1.1 * k, c, { rad: 1.4 * k, back: 0.9, arc: 0.6 }));
    if (st === 3) S.sym((sd) => S.part('core', () => B.mark(S, [-6, hip[1] + 3], ['.G......G', '..GG..GG.', '...WGG...', '....G....', '...G.....'], { G: EM[1], W: EM[2] }, sd)));
    const tl = B.tail(S, [[hip[0] - 3.8 * k, hip[1] + 1.8, 0, 1.3 * k], [hip[0] - 7.4 * k, hip[1] - 1, 0, 1.8 * k], [hip[0] - 9.6 * k, hip[1] - 4 * k, 0, 1.9 * k], [hip[0] - 11.4 * k, hip[1] - 7 * k, 0, 0.8 * k]], 20, (t) => (t > 0.82 ? EM[1] : t > 0.66 ? EM[0] : AS.shade)); void tl;
    if (st > 1) B.motes(S, 'aura', [0, 7, 12][i], [-12, sh[1] + 6, -5, 8, sh[1] + 16, 5], [EM[1], EM[0], EM[2]], 0.3, 6, null);
    return m;
  }, [0.95, 1.04, 1.16]);

  /* ================================================================== NIGHTSOAR — the smoke-winged raven (Dark / Air) */
  const RA = pal('#3a375d', { light: '#4e4b7c', pale: '#6d6aa5', shade: '#2c284b', deep: '#1e1a39' }), SM = [glow('#6a5ab0', 0.4), glow('#9a8cd8', 0.5), glow('#cfc6f4', 0.6)], EYE_RA = eyes('#c8b8ff', '#08060e');
  B.line('nightsoar', (st) => {
    const i = st - 1, [m, S] = start([1.4, 1.14, 1.02][i]), s = S.s, k = [0.94, 1, 1.12][i], by = [8, 13, 15.6][i], coat = (x, y, z) => (V.hash(x >> 1, y >> 1, z >> 1, 3) < 0.14 ? RA.light : y / s < by - 2.6 * k ? RA.shade : RA.base);
    B.bird(S, { body: [[-5 * k, by - 0.6, 0, 3.6 * k], [-0.4, by + 1.4 * k, 0, 5 * k], [2.8 * k, by + 4 * k, 0, 4.5 * k]], col: coat, leg: [[-1, by - 2.4 * k, 2.8 * k, 2.6 * k], [0.8, by * 0.5, 3 * k, 1.3 * k], [-0.6, 1.8, 3.1 * k, 0.85 * k]], thigh: RA.shade, shank: '#3a3448', foot: [['#3a3448', '#3a3448', '#8a80a8'], 1 * k], stance: [1, -1], neck: [[3 * k, by + 5.4 * k, 0, 4 * k], [[3.6, 5.2, 6.2][i], by + [8, 9.4, 11.4][i], 0, 3.4 * k]] });
    const hd = [[4.6, 18.8, 0], [7, 25.2, 0], [8.4, 30, 0]][i]; S.part('head', () => { const H = B.birdHead(S, hd, { k: k * 0.98, r: [4.4, 3.9, 3.8], col: (x, y) => (y > 2 ? RA.light : RA.base), beak: { x: 3.1, len: [4.4, 6.2, 7][i], w: 1.7, y: -1, up: 2.3, low: 1.2, hook: 0.9, cols: ['#4a4460', '#35304a', '#1c182a', '#120e1c'] }, eye: [0, 1.3, st === 1 ? EY.cub : EY.keen, EYE_RA], lid: RA.shade, brow: [-1.8, 4, 2.5, 1.4, (t, q) => (q ? RA.light : RA.deep)] });
      S.row(H.unit(1.4 * k, 3.6 * k, 0), H.unit(-3 * k, 3 * k, 0), [3, 5, 6][i], [-0.9, 0.6, 0], [2.4, 4.4, 6.4][i], 1, [lock([RA.base, RA.light]), lock([RA.shade, RA.light, SM[1]])]); });
    S.part('neck', () => B.ruff(S, [[4, 5.4, 6.4][i] + 1, hd[1] - 3.4 * k], [2, 3, 4][i], 3 * k, 3.4 * k, (r) => lock([RA.shade, RA.light, r > 1 ? SM[0] : RA.base]), { step: 2 * k, r: 1 * k }));
    const P = [{ root: [1.4, by + 4.6, 4], elbow: [-1.4, by + 5.4, 5.6], wrist: [-3.8, by + 4.8, 6.2], tip: [-8.6, by + 3, 6.2], chord: [5.4, 5, 2.6], hang: [[-0.35, -1, 0.1], [-0.9, -0.5, 0.1]], n: 6 }, { root: [1.6, by + 6, 4], elbow: [-2, by + 13, 8], wrist: [-5, by + 16.4, 13.6], tip: [-14, by + 19, 20.6], chord: [8, 10, 5], hang: [[-0.6, -1, 0], [-1, -0.45, 0.2]], n: 8 }, { root: [1.8, by + 7, 4.4], elbow: [-2.4, by + 16.6, 10], wrist: [-6.4, by + 21, 17], tip: [-18, by + 25, 26.6], chord: [10, 12.6, 6.4], hang: [[-0.6, -1, 0], [-1, -0.45, 0.2]], n: 9 }][i];
    S.sym((sd, side) => { B.featherWing(S, sd, side, Object.assign({ notch: 1.5 }, P), { arm: RA.light, cov: [RA.light, RA.base], sec: RA.base, pri: RA.shade, tip: SM[0], seam: RA.deep }); if (st > 1) S.part('wingTip' + side, () => { for (let j = 0; j < [0, 9, 16][i]; j++) { const h = (q) => V.hash(j, q, 4, 13), t = h(1), a = mix3(P.wrist, P.tip, t); S.blob([a[0] - 6 - h(2) * P.chord[1] * 0.9, a[1] - 3 - h(3) * P.chord[1] * 0.7, sd * (a[2] + (h(4) - 0.4) * 3)], [0.9, 0.7, 0.9], SM[j % 3], 3); } }); });
    S.joint('tail', [-6.6 * k, by - 0.4, 0], 'hips'); S.part('tail', () => B.fan(S, [-6 * k, by, 0], [-0.4, -0.14, 0.14, 0.4].map((a) => [-1, -0.36, a]), [6, 9, 12][i], 1.25 * k, [0, 0, 1], (t) => (t > 0.84 ? SM[1] : t > 0.7 ? SM[0] : RA.shade)));
    return m;
  }, [0.95, 1.05, 1.2]);

  /* ================================================================== GRAVESCUR — the obsidian-clawed mole (Dark / Ground) */
  const MO2 = pal('#6e5968', { light: '#87707e', pale: '#aa929a', shade: '#584656', deep: '#413343' }), OB = ['#1c1826', '#322b46', '#6a5c9a'], PNK = ['#e08a8c', '#c46a72', '#f4b0ac'], EYE_G = eyes('#ff9a4a', '#120c12'), DIRT = ['#7a5638', '#5c3f2a', '#94704a'];
  B.line('gravescur', (st) => {
    const i = st - 1, [m, S] = start([1.36, 1.14, 1.02][i]), s = S.s, k = [0.92, 1.12, 1.32][i], y = [7.4, 9, 10.6][i], hip = [-5 * k, y], sh = [3.4 * k, y + 0.6], hd = [8.6 * k, y + 1.6 * k, 0];
    B.mammal(S, { k, fur: MO2, fat: 1.22, leg: 1, hip, sh, nk: 1, foot: 'claw', toe: [PNK[1], PNK[0], OB[0]], fk: 0.8, neck: [[sh[0], sh[1] + 1, 0, 5 * k], [hd[0] - 1, hd[1], 0, 4.4 * k]], head: hd, quad: { ank: 1.9 * k, bend: 1 * k, fz: 5.2 * k, fl: [3 * k, 2.5 * k, 2.2 * k], splay: 1.12, foot: (S2, x, z, fr, sd) => { if (!fr) return B.feet.claw(S2, x, z, [PNK[1], PNK[0], OB[1]], 0.9 * k);
      // digging hands: broad palms, five obsidian blades
      S2.blob([x + 1.2 * k, 1.9 * k, z + sd * 0.6], [2.8 * k, 1.8 * k, 2.9 * k], PNK[0], 2.8); const L = [3.6, 5, 6.6][i]; for (let j = -2; j <= 2; j++) { const b = [x + 3.2 * k - abs(j) * 0.4, 1.7 * k, z + sd * 0.6 + j * 1.25 * k]; S2.limb([b.concat(0.95 * k), [b[0] + L * 0.6, b[1] + 0.2, b[2] + j * 0.3, 0.8 * k], [b[0] + L, b[1] - 1.2 * k, b[2] + j * 0.4, 0.4]], (x1, y1, z1, t) => (t > 0.7 ? OB[2] : y1 / s > b[1] ? OB[1] : OB[0])); } } } });
    S.part('head', () => { const H = B.beastHead(S, hd, { k, fur: MO2, r: [4.4, 3.9, 4], muz: [1.4, 7.6, 3.3, 1.5, -3, -1.7, 1.8, 0.7], under: MO2.light, nose: null, jaw: [0.72, 1.1, MO2.light], lip: MO2.deep, eye: [1.2, 1.1, st === 1 ? EY.bead : EY.small, Object.assign({}, EYE_G, { W: st === 1 ? EYE_G.H : EYE_G.W })], brow: [0.2, 4.4, 1.9, 1.4, MO2.deep] });
      // the star of the nose
      const e = H.unit(8 * k, -0.4 * k, 0); S.blob([e[0] - 0.4, e[1], 0], [1.2 * k, 1.3 * k, 1.3 * k], PNK[1], 2.6); const n = [6, 8, 10][i]; for (let j = 0; j < n; j++) { const a = j / n * PI * 2; S.tuft([e[0] + 0.3, e[1] + sin(a) * k, cos(a) * k], [0.5, sin(a), cos(a)], [1.4, 2, 2.6][i], 0.62, PNK[j % 2 ? 0 : 2]); }
      if (st === 3) S.sym((sd) => B.crystal(S, H.unit(-0.6 * k, 3 * k, sd * 1.6 * k), [-0.5, 1, sd * 0.4], 5, 1.2, OB)); });
    // clods of the tunnel still on its back; obsidian through them later
    S.part('core', () => B.dome([-0.8 * k, y + 1, 0], [6.4 * k, 6 * k, 5.4 * k], [10, 16, 22][i], 0.25, (p, d, j) => { if (st > 1 && j % 3 === 0) B.crystal(S, p, [d[0] - 0.4, d[1] + 0.2, d[2]], [0, 4.4, 6.6][i], 1.2 * k, OB); else S.blob(p, [1.5 * k, 0.8 * k, 1.5 * k], DIRT[j % 3], 3); }));
    if (st === 3) S.sym((sd, side) => S.part('shinF' + side, () => S.blob([sh[0] + 1.4, y * 0.6, sd * 6 * k], [2.8, 2.2, 1.4], OB[1], 3)));
    S.joint('tail', [hip[0] - 5.4 * k, y - 1, 0], 'hips'); S.part('tail', () => S.limb([[hip[0] - 5 * k, y - 1, 0, 1 * k], [hip[0] - 9 * k, y - 0.6, 0, 0.6 * k]], PNK[1]));
    return m;
  }, [0.95, 1.0, 1.12]);

  /* ================================================================== DUSKVOLT — the lightning-rosette jaguar (Dark / Electric) */
  const DV = pal('#463e54', { light: '#5c526c', pale: '#7c718b', shade: '#352f43', deep: '#252133' }), YV = [glow('#ffd21f', 0.85), glow('#fff07a', 0.95), glow('#ffffff', 1)], EYE_DV = eyes('#ffe23a', '#0c0a10');
  B.line('duskvolt', (st) => {
    const i = st - 1, [m, S] = start([1.2, 1.05, 0.98][i]), k = [0.92, 1.12, 1.3][i], hip = [[-6, 10], [-9.2, 14.2], [-11, 16.4]][i], sh = [[4.6, 10.6], [6.8, 15.4], [8.4, 18.2]][i], hd = [[11.2, 15.8, 0], [16, 21.4, 0], [19.4, 25.2, 0]][i], base = B.tone(S, DV, hip[1] * 0.5, sh[1] + 6 * k);
    const hide = B.spots(S, base, { size: [4.4, 4.6, 5][i], r: 0.38, ring: true, col: (X, Y) => YV[V.hash(X, Y, 0, 6) < 0.35 ? 1 : 0], in: st === 3 ? '#5a4a1a' : DV.deep, lo: hip[1] * 0.45 });
    B.mammal(S, { k, fur: DV, fat: 1.04, leg: 1.1, hip, sh, head: hd, nk: 1.12, hide, sock: [DV.shade, 0.4, DV.base], toe: [DV.base, DV.light, YV[0]], fk: 1.02 });
    S.part('head', () => { const H = B.catHead(S, hd, st, k * 1.02, DV, EYE_DV, { r: [4.7, 4.3, 4.6], muz: [2, 6.6, 4, 3, -4.4, -4.1, 2.4, 0.5], under: DV.light, muzCol: (x, y) => (y < -1.2 * k ? DV.pale : DV.light), nose: [1.4, 0.8, -0.5, '#6a5a3a'], jaw: [0.94, 1.6, DV.pale], teeth: ['#fffbe8', [1, 1, 2][i], 1.8] }); S.sym((sd) => { for (let q = 0; q < [2, 3, 4][i]; q++) H.cell(R((-2.4 + q * 0.4) * S.s), R((-0.4 - q * 1) * S.s), sd, YV[0], 0); }); if (st === 3) S.sym((sd) => B.bolt(S, H.unit(-1.6 * k, 4 * k, sd * 1.8 * k), H.unit(-5.4 * k, 12.4 * k, sd * 5 * k), 5, 1.2, 1.4, 0.45, YV, sd)); });
    // arcs that leap from the shoulders and spine
    if (st > 1) S.part('core', () => { const n = [0, 3, 5][i]; for (let j = 0; j < n; j++) { const x = lerp(sh[0] - 1, hip[0] - 1, j / (n - 1)), y = lerp(sh[1], hip[1], j / (n - 1)) + 5 * k; B.bolt(S, [x, y, (j % 2 ? 1 : -1) * 1.2], [x - 3.4, y + [0, 4.6, 10][i] * (1 - j * 0.1), (j % 2 ? 1 : -1) * 2.6], 3, 0.8, 1, 0.45, YV, j); } });
    const hx = hip[0], hy = hip[1], T = B.tail(S, [[hx - 4.4 * k, hy + 1.4, 0, 1.7 * k], [hx - 9.6 * k, hy - 0.6, 0, 1.5 * k], [hx - 13.6 * k, hy + 3, 0, 1.4 * k], [hx - 14.6 * k, hy + 8.4 * k, 0, 1.2 * k]], 26, (t) => (t > 0.86 ? YV[1] : (t * 9 | 0) % 2 && t > 0.3 ? YV[0] : DV.base)); if (st > 1) S.part('tail4', () => { const e = T.at(1); B.bolt(S, e.slice(0, 3), [e[0] + 2, e[1] + [0, 5, 7.6][i], 0], 3, 1, 1.2, 0.45, YV, 0); });
    return m;
  }, [0.95, 1.05, 1.18]);

  /* ================================================================== UMBRAFANG — the armoured centipede (Dark / Metal) */
  const UM = ['#464153', '#5a546b', '#342e41', '#736c84'], ST = ['#8f95a8', '#b9bfce', '#5e6478'], EYE_U = eyes('#ff3c5a', '#0c0a10'), RD = [glow('#e0304c', 0.75), glow('#ff7a86', 0.9)];
  B.line('umbrafang', (st) => {
    const i = st - 1, [m, S] = start([1.3, 1.1, 1][i]), s = S.s, k = [0.92, 1.06, 1.24][i], n = [5, 6, 7][i], gap = 3.4 * k, y = 4.4 * k, x0 = -(n - 2) * gap * 0.62;
    const seg = (c, r, j, up) => { S.blob(c, [r[0] * 0.8, r[1] * 0.86, r[2] * 0.84], UM[2], 2.6); S.blob([c[0] - up[0] * 0.2, c[1] + 0.8 * k * up[1] + 0.3, c[2]], [r[0], r[1] * 0.8, r[2]], (x, yy, z) => (abs(z / s) > r[2] * 0.7 ? ST[j % 2] : x / s < c[0] - r[0] * 0.55 ? UM[2] : abs(z / s) < 0.7 && st > 1 ? RD[0] : UM[j % 2]), 3); };
    // the body: overlapping plates along the ground, rising into a reared front
    const P = S.curve([[x0 - gap * 1.2, y, 0], [x0 + gap, y + 0.2, 0], [x0 + gap * (n - 2.4), y + 0.6, 0], [x0 + gap * (n - 1) + 1, y + 5.4 * k, 0], [x0 + gap * (n - 1) + 0.6, y + [8.6, 13, 17][i], 0], [x0 + gap * (n - 1) + 3 * k, y + [12.4, 18.6, 24][i], 0]], 60); let acc = 0, last = P[0], j = 0; const segs = [];
    P.forEach((p, q) => { acc += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; if (acc >= gap * 0.98 || q === 0) { acc = 0; segs.push([p, q]); } }); const up = segs.findIndex(([p]) => p[1] > y + 1.8 * k), ground = segs.slice(0, up);
    S.joint('chest', [segs[up][0][0] - gap, y, 0], null); S.joint('neck', segs[up][0], null);
    segs.forEach(([p, q], b) => { const a = P[max(0, q - 2)], c = P[min(60, q + 2)], T = norm([c[0] - a[0], c[1] - a[1], 0]), w = b === 0 ? 0.78 : b >= up ? 1 - (b - up) * 0.05 : 0.92 + min(b, 3) * 0.03; S.part(b >= up ? 'neck' : 'core', () => { if (b < up) seg(p, [2.6 * k, 2.6 * k, 4.2 * k * w], b, [0, 1]); else { S.blob(p, [2.8 * k * w, 2.5 * k, 3.8 * k * w], UM[2], 2.6); S.blob([p[0] - 1 * k, p[1] + 0.2, 0], [2.4 * k * w, 2 * k, 4 * k * w], (x, yy, z) => (abs(z / s) > 2.9 * k * w ? ST[b % 2] : abs(z / s) < 0.7 && st > 1 ? RD[0] : UM[b % 2]), 3); S.blob([p[0] + 1.9 * k * w, p[1], 0], [1 * k, 1.4 * k, 2.5 * k * w], ST[2], 3); } }); if (st === 3 && b % 2 === 0 && b < segs.length - 1) S.part(b >= up ? 'neck' : 'core', () => S.tuft([p[0] - T[1] * 2.6 * k, p[1] + T[0] * 2.8 * k, 0], [-T[1] - 0.4, T[0] + 0.1, 0], 5, 1.2, lock([UM[2], ST[2], ST[1]]))); });
    // blade legs under every plate, and small ones held out from the raised front
    B.crawl(S, ground.slice(-9).map(([p], b) => ({ at: [p[0], y - 0.6 * k, 3.2 * k], knee: [p[0] + 0.6, y + 1.8 * k, 6.4 * k], tip: [p[0] + 0.2, 0.5, (b % 2 ? 8.6 : 9.4) * k], r: [1 * k, 0.85 * k, 0.45] })), () => [UM[1], (x, yy, z, t) => (t > 0.6 ? ST[1] : ST[2])]);
    S.sym((sd, side) => segs.slice(up + 1, -1).forEach(([p], b) => { S.joint('rib' + side + (b + 1), [p[0] + 1, p[1], sd * 3 * k], 'neck'); S.part('rib' + side + (b + 1), () => S.limb([[p[0] + 0.6, p[1], sd * 3 * k, 0.85 * k], [p[0] + 2.4 * k, p[1] + 0.4, sd * 6 * k, 0.75 * k], [p[0] + 5 * k, p[1] - 2 * k, sd * 5.6 * k, 0.42]], (x, yy, z, t) => (t > 0.55 ? ST[1] : UM[1]))); }));
    // head: a flat helmet, long feelers, curved fangs
    const e = segs[segs.length - 1][0], hd = [e[0] + 2.4 * k, e[1] + 2.4 * k, 0], f = { base: UM[1], light: UM[3], pale: ST[1], shade: UM[0], deep: UM[2] };
    S.part('head', () => { const H = B.beastHead(S, hd, { k: k * 1.02, fur: f, r: [4, 3, 4.4], n: 3, muz: [1, 4.8, 3.8, 2.6, -2.4, -2, 1.6, 0.4], under: UM[0], eye: [0.8, 0.8, EY.keen, EYE_U], brow: [-0.8, 4.8, 1.9, 1, ST[2]] }); S.sym((sd, side) => { const a = H.unit(3 * k, 2 * k, sd * 1.8 * k), L = [5.6, 8.6, 11.6][i]; B.tent(S, 'ant' + side, 'head', [a.concat(0.7), [a[0] + L * 0.3, a[1] + L * 0.6, a[2] + sd * L * 0.3, 0.6], [a[0] + L * 0.05, a[1] + L * 1.05, a[2] + sd * L * 0.7, 0.45]], (x, yy, z, t) => (t > 0.8 ? RD[1] : ST[2]));
      const g = H.unit(3.6 * k, -1.8 * k, sd * 2.8 * k), z = k * [0.9, 1.1, 1.35][i]; S.joint('jaw' + (sd > 0 ? '' : '2'), g, 'head'); S.part('jaw' + (sd > 0 ? '' : '2'), () => S.limb([g.concat(1.2 * z), [g[0] + 2.4 * z, g[1] - 0.8 * z, g[2] + sd * 0.8 * z, 1 * z], [g[0] + 4 * z, g[1] - 2.2 * z, g[2] - sd * 1.4 * z, 0.42]], (x, yy, z1, t) => (t > 0.72 ? RD[0] : t > 0.4 ? ST[1] : ST[2]))); }); });
    S.joint('tail', segs[0][0], 'core'); S.part('tail', () => S.sym((sd) => S.limb([[segs[0][0][0], y, sd * 1.8 * k, 1 * k], [segs[0][0][0] - 4 * k, y + 1.4 * k, sd * 3.6 * k, 0.8 * k], [segs[0][0][0] - 7.4 * k, y + 0.6, sd * 3 * k, 0.4]], (x, yy, z, t) => (t > 0.7 ? RD[0] : ST[2]))));
    return m;
  }, [0.95, 1.05, 1.18]);

  /* ================================================================== VOIDLOOM — the glitching-silk spider (Dark / Iridescent) */
  const VO = pal('#413266', { light: '#554381', pale: '#7b66af', shade: '#322550', deep: '#23183e' }), GX = B.PRISM;
  B.line('voidloom', (st) => {
    const i = st - 1, [m, S] = start([1.34, 1.14, 1][i]), s = S.s, k = [0.9, 1.06, 1.26][i], y = [7, 9, 10.6][i], fuzz = (x, yy, z) => { const h = V.hash(x >> 1, yy >> 1, z >> 1, 5); return h < 0.16 ? VO.light : h > 0.86 ? VO.deep : VO.base; };
    S.joint('chest', [1, y, 0], null); S.part('core', () => S.blob([1.4 * k, y, 0], [4 * k, 3.1 * k, 3.7 * k], fuzz, 2.4));
    // the abdomen, with a broken hourglass of colour
    const ab = [-6.4 * k, y + 2.4 * k, 0], rr = [5.2 * k, [4.6, 5, 5.4][i] * k, 4.9 * k]; S.joint('tail', [-2 * k, y + 0.6, 0], null); S.part('tail', () => { S.blob(ab, rr, fuzz, 2.3); const G = [['.AB.', 'ABCD', '.BC.', '..D.', '.AB.', 'CDAB', '.CD.'], ['.ABBC.', 'ABCCDA', '.BCDD.', '..DE..', '..EA..', '.ABCD.', 'BCDEFA', '.DEFA.'], ['..ABBC..', '.ABCCDA.', 'ABCDDEFA', '.CDDEFA.', '...EF...', '...FA...', '.ABCDEF.', 'BCDEFABC', '.DEFABC.', '..FABC..']][i]; const keys = {}; 'ABCDEF'.split('').forEach((c, j) => { keys[c] = GX[j]; }); S.sym((sd) => B.mark(S, [ab[0] - G[0].length / 2 / s, ab[1] + 3.4 * k], G, keys, sd));
      S.limb([[ab[0] - rr[0] * 0.8, ab[1] - 1.6, 0, 1.4 * k], [ab[0] - rr[0] * 1.2, ab[1] - 2.2, 0, 0.7 * k]], VO.deep); if (st > 1) B.quills(S, [ab[0] + 3 * k, ab[1] + 3.6 * k, 0], [ab[0] - 4 * k, ab[1] + 3 * k, 0], 3, [0, 4, 6][i], [0, 2.4, 4][i], 0.8, [VO.deep, VO.light, GX[1]], { rad: 2.6 * k }); });
    // eight legs, high-kneed, their joints lit
    const L = [[2.8, 5.4, 8.4, 11.6], [1.4, 1.8, 10, 12.6], [-0.2, -2.6, 9.8, 12.2], [-1.4, -6.4, 8, 10.4]]; B.crawl(S, L.map(([x, dx, kz, tz], j) => ({ at: [x * k + 1, y - 0.4, 2.8 * k], knee: [(x + dx * 0.6) * k + 1, y + [5, 6.4, 6.4, 5.2][j] * k, kz * 0.72 * k], tip: [(x + dx * 1.25) * k + 1, 0.5, tz * k], r: [1.15 * k, 0.95 * k, 0.45], joint: st > 1 ? GX[j % 6] : VO.pale })), (j) => [(x, yy, z, t) => (t > 0.5 && t < 0.72 ? VO.pale : VO.base), (x, yy, z, t) => (t > 0.86 ? GX[(j + 2) % 6] : t > 0.36 && t < 0.52 ? VO.pale : VO.shade)]);
    const hd = [5.4 * k, y + 0.6 * k, 0]; S.part('head', () => { const H = S.head(hd, 0); H.blob([0, 0, 0], [3.2 * k, 3 * k, 3.2 * k], (x, yy) => (yy > 1.4 * k ? VO.light : VO.base), 2.6); S.joint('head', H.unit(-2 * k, 0, 0), null); S.joint('mouth', H.unit(3 * k, -1.8 * k, 0), 'head');
      const E = eyes('#c86aff', '#0a0612'); H.eyeF(1, 1.2 * k, st === 1 ? EY.frontS : EY.front, E, VO.shade, 'lid'); S.sym((sd) => { [[2.1, 0.9], [0.4, 2.4]].forEach(([yy, z], j) => { const c = GX[(j * 2 + 1) % 6]; H.cellF(R((yy + 0.6) * k * s), sd * R((z + 0.9) * k * s), c, 0); }); });
      S.sym((sd, side) => { const g = H.unit(2.4 * k, -1.8 * k, sd * 1.1 * k), nm = 'jaw' + (sd > 0 ? '' : '2'); S.joint(nm, g, 'head'); S.part(nm, () => S.limb([g.concat(1.1 * k), [g[0] + 1 * k, g[1] - 2 * k, g[2], 0.9 * k], [g[0] + 0.8 * k, g[1] - 4 * k, g[2] - sd * 0.5, 0.42]], (x, yy, z, t) => (t > 0.6 ? '#e6dcf8' : VO.shade))); }); });
    // silk that will not stay in one piece: threads trailing from the spinnerets
    if (st > 1) [1, -1, 0].slice(0, st === 2 ? 2 : 3).forEach((sd, j) => { const a = [ab[0] - rr[0] * 1.1, ab[1] - 1.4, sd * 0.6], l = [0, 9, 13][i], c = S.curve([a, [a[0] - l * 0.4, a[1] + l * 0.32, sd * 3], [a[0] - l * 0.7, a[1] + l * 0.1, sd * 5], [a[0] - l, a[1] + l * 0.6, sd * 5.6]], 40); S.joint('tent' + (j + 1), a, 'tail'); S.part('tent' + (j + 1), () => c.forEach((p, q) => { if (V.hash(q >> 1, j, 3, 7) < 0.24) return; const w = S.w([p[0], p[1] + (V.hash(q >> 2, j, 9, 7) > 0.75 ? 1 : 0), p[2]]); S.put(w[0], w[1], w[2], (q >> 2) % 3 ? '#e6e0f6' : GX[(q >> 2) % 6]); })); });
    B.glitch(m, { amt: [0.012, 0.03, 0.045][i], slip: 0.55, seed: 21, keep: /^(lid|jaw|head|tent)/ });
    return m;
  }, [0.95, 1.02, 1.16]);
})(typeof window !== 'undefined' ? window : globalThis);
