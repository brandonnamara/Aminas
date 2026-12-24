/* Aminas — Pixel Bestiary, the four-legged families: Emberix, Sylvaneer, Igniflare, Acinus, Cannonis, Zephyr, Aquaflora,
   Zeep. Each keeps its established colours, elements and story; the anatomy, the face and the coat are sculpted anew. */
(function (root) {
  'use strict';
  const V = root.A && root.A.Voxel, B = V && V.bestiary; if (!B || !B.quad) return;
  const { R, abs, sin, cos, PI, max, min, lerp, clamp, glow, mix3, add } = B.util, F = B.feet, lock = B.lock;

  /* ================================================================== EMBERIX — the frost-flame wolf (Fire) */
  const E = { fur: { base: '#e4ecf7', light: '#f1f6fc', pale: '#ffffff', shade: '#bccde6', deep: '#8ea6cc' }, dark: '#2b3a4a', sock: '#101a2c', blue: ['#3f7fe0', '#5a9cf4', '#8cc4ff'] };
  const EF = [glow('#2f6fe8', 0.75), glow('#1fa8f4', 0.85), glow('#6fe0ff', 0.9), glow('#e4fbff', 0.95)];
  const EYE_E = { K: E.sock, D: '#0f5f9c', G: glow('#18a4ee', 0.9), H: glow('#6fe0ff', 0.9), W: glow('#f0fdff', 0.9), P: '#081c36' };
  function wolfHead(S, at, slope, st) {
    const H = S.head(at, slope), f = E.fur, s = S.s, len = [8.2, 10.6, 11.6][st - 1];
    H.blob([-0.5, 0.3, 0], [4.9, 4.6, 4.8], (x, y) => (y < -2.2 ? f.pale : y > 2.7 ? f.shade : f.base), 2.8);
    H.wedge(2.2, len, [4.1, 1.9], [-4, -3.5], [2.6, -0.3], (x, y) => (y < -1.9 ? f.pale : y > 1.2 - (x - 2) * 0.24 ? f.shade : f.base), 3.6);
    H.fill([1.5, 1, -1.4, len - 1.4, 4, 1.4], (x, y, z) => abs(z) < 1.3, f.deep, 'paint');                         // the grey bridge between the eyes
    H.fill([len - 1.2, -1.9, -1.4, len + 0.9, 0.4, 1.4], (x, y, z) => abs(z) <= 1.15 && y >= -1.7 && y <= 0 && x >= len - 1, E.dark);
    B.lip(H, S, len - 5, len - 0.6, (x) => (x < len - 4 ? -2.2 : -2.9), '#5a6c88');
    H.cheeks([[2.6, -4, -5, 3.4, 4.2, 1], [3, -7.4, -4, 4, 5.8, 1], [1.8, -5, -3, 4.6, 5.2, 1], [1, -8.8, -2, 5, 6.8, 1], [-0.4, -5.2, -1, 4.9, 5.5, 1], [-1.2, -7.4, 0, 5, 6.2, 1]], (t, i) => (t > 0.66 ? f.pale : i % 2 ? f.light : f.shade));
    H.eye(0.8, 1.3, st === 1 ? ['KKKKK', 'KHWGK', 'KGHPK', '.KKK.'] : ['KKKKKK.', '.KHWGPK', '.KGHGPK', '..KKKK.'], EYE_E, f.shade, 'lid');
    H.brow(-1.4, 5.8, 2.8, 1.4, (t, q) => (q ? f.deep : E.dark), null, 2);
    S.joint('head', H.unit(-3.2, -2.8, 0), 'neck'); S.joint('mouth', H.unit(len, -2.4, 0), 'head');
    // ears: upright, blue within, their tips already alight
    const L = [6.6, 7.6, 8.4][st - 1];
    S.sym((sd, side) => { const a = H.unit(-1.8, 3.4, sd * 2.7); B.ear(S, sd, side, [a, [a[0] - L * 0.22, a[1] + L * 0.55, a[2] + sd * L * 0.12], [a[0] - L * 0.3, a[1] + L, a[2] + sd * L * 0.14]], [0.94, 0, sd * 0.34], B.point(2.7), (t, x, l) => (t > 0.86 ? EF[2] : t > 0.7 ? EF[1] : l === 1 && abs(x) < 0.62 ? E.blue[t < 0.35 ? 0 : 1] : l ? f.light : f.shade)); });
    return H;
  }
  B.line('emberix', (st) => {
    const m = new V.Model(), s = [1.2, 1.1, 1.06][st - 1], S = B.sculptor(m, s), f = E.fur, i = st - 1;
    const P = [{ hipX: -5.4, hipY: 11, shX: 4, shY: 11.6 }, { hipX: -8, hipY: 17, shX: 5.4, shY: 18.2 }, { hipX: -10, hipY: 19, shX: 6.4, shY: 20.8 }][i], k = [0.8, 0.95, 1.08][i], hide = B.tone(S, f, P.hipY * 0.62, P.hipY + 6 * k);
    const sock = P.hipY * 0.27, leg = (x, y, z) => { const e = y / s + (V.hash(x, 0, z, 4) - 0.5) * 1.6; return e < sock ? E.blue[0] : e < sock + 1.3 ? E.blue[1] : e < P.hipY * 0.6 ? f.base : f.light; };
    const q = B.quad(S, Object.assign(P, { rh: [5 * k, 5.3 * k, 4.5 * k], rc: [5.1 * k, 6 * k, 4.8 * k], waist: 4 * k, col: hide, legCol: leg, fl: [2.7 * k, 1.75 * k, 1.4 * k], bl: [4.1 * k, 2.3 * k, 1.6 * k, 1.4 * k], ank: 2.3 * k, bend: 2.6 * k, foot: (S2, x, z) => F.paw(S2, x, z, [E.blue[1], E.blue[2], '#cfe6ff'], 0.94 * k) }));
    const hd = [[9.4, 19.8, 0], [13.2, 30.4, 0], [15, 34.6, 0]][i];
    B.neck(S, [[P.shX + 0.4, P.shY + 1.6 * k, 0, 4.5 * k], [lerp(P.shX, hd[0], 0.55), lerp(P.shY, hd[1], 0.55), 0, 3.9 * k], [hd[0] - 2.4, hd[1] - 2.4, 0, 3.5 * k]], f.base);
    let H; S.part('head', () => { H = wolfHead(S, hd, 0.05, st); });
    S.part('chest', () => B.ruff(S, [P.shX + 3.4 * k, P.shY + 6.2 * k], [3, 4, 5][i], 4.1 * k, 4.4 * k, (r, j) => lock(r % 2 ? [f.light, f.pale] : [f.shade, f.base, f.pale]), { step: 2.7 * k, r: 1.25 * k }));
    S.part('neck', () => { for (let j = 0; j < [3, 5, 7][i]; j++) S.sym((sd) => S.tuft([hd[0] - 3 - j * 0.9, hd[1] + 0.4 - j * 2 * k, sd * 2.9 * k], [-0.9, -0.55, sd * 0.45], [3, 4, 5.6][i], 1.2 * k, lock([f.base, f.light, f.pale]))); });
    // the mane of blue fire: from the crown of the head down the nape, longer with each form
    S.part('head', () => B.flames(S, H.unit(0.8, 4.3, 0), H.unit(-3.8, 3.4, 0), [2, 3, 4][i], [-0.8, 1, 0], [5.4, 7.4, 11][i], [1.3, 1.6, 2.1][i], EF));
    S.part('neck', () => { const a = [hd[0] - 4, hd[1] + 0.6, 0], b = [P.shX - 1.2 * k, P.shY + 5.4 * k, 0]; B.flames(S, a, b, [4, 6, 8][i], [-1, 0.7, 0], (t) => [5.6, 9, 14][i] * (1 - t * 0.25), [1.4, 1.8, 2.4][i], EF); if (st > 1) S.sym((sd) => B.flames(S, add(a, [0, -1, sd * 2.2], 1), add(b, [1.5, -0.6, sd * 2.6], 1), [0, 5, 7][i], [-1, 0.25, sd * 0.6], [0, 7, 11.5][i], [0, 1.6, 2.2][i], EF)); if (st === 3) S.sym((sd) => B.flames(S, add(a, [1.6, -3.4, sd * 3], 1), add(b, [4, -3, sd * 3.6], 1), 5, [-0.8, -0.25, sd * 0.8], 7.5, 1.8, EF)); });
    if (st > 1) S.part('core', () => B.flames(S, [P.shX - 4.6 * k, P.shY + 4.6 * k, 0], [P.hipX, P.hipY + 4.8 * k, 0], [0, 4, 6][i], [-1, 0.55, 0], (t) => [0, 4, 7.5][i] * (1 - 0.35 * sin(t * PI)), [0, 1.3, 1.7][i], EF));
    if (st === 3) S.sym((sd, side) => { const L = q.legs[side]; S.part('shinF' + side, () => B.flames(S, [L.el[0] - 1.2, L.el[1] + 0.6, L.fz + sd * 0.8], [L.wr[0] - 1.6, L.wr[1] + 2.4, L.fz + sd * 0.8], 3, [-1, 0.6, sd * 0.4], 4.6, 1.05, EF)); S.part('shinB' + side, () => B.flames(S, [L.hk[0] - 1, L.hk[1] + 0.8, L.bz + sd * 0.8], [L.an[0] - 1.8, L.an[1] + 2.4, L.bz + sd * 0.8], 3, [-1, 0.7, sd * 0.4], 5, 1.05, EF)); });
    // the tail: a white brush that becomes a standing flame
    const T = [[[-9, 12.6, 0, 1.6], [-12.6, 13.6, 0, 2.4], [-15.4, 17.4, 0, 2.6], [-15.6, 21.6, 0, 1.9]], [[-12, 18.6, 0, 1.9], [-17, 18.4, 0, 3], [-21.6, 22, 0, 3.3], [-22.6, 28, 0, 2.4]], [[-14.6, 20.6, 0, 2.2], [-20.6, 19.4, 0, 3.6], [-27, 22.6, 0, 4.2], [-29, 30, 0, 3]]][i];
    const tl = B.tail(S, T, [22, 32, 38][i], (t, v) => (t > 0.86 ? EF[1] : t > 0.72 ? EF[0] : v < 0.3 ? f.shade : v > 0.75 ? f.pale : f.base));
    S.part('tail4', () => { const e = tl.at(0.92), z = [e[0], e[1], 0]; B.flame(S, z, [0.1, 1, 0], [7.6, 12, 18][i], [2, 2.7, 3.8][i], EF, 0.12, 0); B.flame(S, add(z, [-0.6, -1.4, 0], 1), [-0.75, 1, 0.3], [5, 8.4, 13][i], [1.4, 1.9, 2.7][i], EF, 0.14, 1); B.flame(S, add(z, [0.6, -1, 0], 1), [0.7, 1, -0.3], [4.2, 7, 11][i], [1.2, 1.6, 2.3][i], EF, 0.14, 0); });
    return m;
  }, [0.96, 1.05, 1.18]);

  /* ================================================================== SYLVANEER — the moss-coated stag (Nature) */
  const Y = { fur: { base: '#7d5030', light: '#9a6a40', pale: '#e8d6b6', shade: '#5f3a22', deep: '#44291a' }, moss: ['#5f9a2e', '#4c8226', '#77b23a', '#a9d85e'], horn: ['#6a4a30', '#8f6c48', '#c2a57a'], hoof: ['#33241a', '#e0ceae'] };
  const RUNE = glow('#7dff6a', 0.95), EYE_Y = { K: '#1f120a', D: '#2f6b22', G: glow('#58c43c', 0.85), H: glow('#a6ff7a', 0.9), W: glow('#f2ffe4', 0.9), P: '#10200c' }, SKY = [glow('#4fb8e8', 0.85), glow('#a8ecff', 0.95)];
  function stagHead(S, at, st) {
    const H = S.head(at, 0.12), f = Y.fur;
    H.blob([-0.6, 0.5, 0], [4.1, 3.9, 3.7], (x, y) => (y < -2 ? f.light : y > 2.4 ? f.shade : f.base), 2.6);
    H.wedge(1.4, 10.2, [3.4, 1.75], [-3.2, -3.2], [2.8, -0.2], (x, y) => (x > 7.4 ? f.pale : y < -1.7 ? f.pale : y > 1.3 - x * 0.12 ? f.shade : f.base), 3.4);
    H.fill([8.9, -2, -1.6, 11.2, 0.6, 1.6], (x, y, z) => x > 9 && abs(z) <= 1.4 && y > -1.5 && y < 0.3, '#2a1c16', 'paint');
    B.lip(H, S, 6.4, 10, (x) => (x < 7.4 ? -1.9 : -2.5), '#6a4a34');
    H.eye(0.6, 1.5, ['KKKKK.', 'KHWGPK', 'KGHGPK', '.KKKK.'], EYE_Y, f.shade, 'lid');
    H.brow(-0.8, 5.4, 2.6, 1.7, (t, q) => (q ? f.shade : f.deep), null, 2);
    H.cheeks([[1.2, -3.8, -3, 3, 3.5, 1], [0.6, -5.4, -2, 3.5, 4.4, 1], [-0.4, -4, -1, 3.6, 4, 1]], (t, i) => (t > 0.6 ? f.pale : f.light));
    S.joint('head', H.unit(-3, -2.6, 0), 'neck'); S.joint('mouth', H.unit(10.4, -2, 0), 'head');
    // ears stand out sideways, lined with pale fur
    const L = [6.4, 7.2, 7.6][st - 1];
    S.sym((sd, side) => { const a = H.unit(-2.2, 2.4, sd * 3); B.ear(S, sd, side, [a, [a[0] - L * 0.2, a[1] + L * 0.22, a[2] + sd * L * 0.55], [a[0] - L * 0.45, a[1] + L * 0.2, a[2] + sd * L]], [0.75, 0.2, sd * 0.2], B.leafy(1.9), (t, x, l) => (l === 1 && abs(x) < 0.6 ? f.pale : t > 0.8 ? Y.moss[2] : f.base)); });
    return H;
  }
  // antlers that are branches: a beam curving out and up, tines leaving its front, leaves or buds at every end
  function antlers(S, H, st) {
    const len = [8.5, 16, 23][st - 1], bark = (x, y, z, t) => (t > 0.75 ? Y.horn[2] : t > 0.35 ? Y.horn[1] : Y.horn[0]), leaf = (p, r, k) => { B.dome(p, [r * 0.5, r * 0.4, r * 0.5], k, -0.5, (b, d) => S.tuft(p, [d[0], d[1] * 0.7 + 0.25, d[2]], r * 1.5, 0.95, lock([Y.moss[0], Y.moss[2], Y.moss[3]]))); };
    S.sym((sd) => { const o = H.unit(-1.6, 3.8, sd * 1.5), pt = (a, b, c) => [o[0] + a * len, o[1] + b * len, o[2] + sd * c * len], beam = S.curve([pt(0, 0, 0), pt(-0.2, 0.32, 0.2), pt(-0.26, 0.64, 0.42), pt(-0.06, 1, 0.52)], 12), at2 = (t) => beam[R(t * 12)];
      S.limb(beam.map((p, i) => p.concat(lerp(1.3, 0.65, i / 12) * [0.9, 1.15, 1.45][st - 1])), bark);
      const tines = [[0.24, [1, 0.75, 0.05], 0.34], [0.5, [0.9, 0.95, 0.15], 0.36], [0.72, [-0.8, 0.8, 0.3], 0.3], [0.86, [0.7, 0.9, -0.25], 0.26], [0.36, [-0.7, 0.5, 0.8], 0.26], [0.62, [0.4, 0.6, 1], 0.24]].slice(0, [1, 3, 6][st - 1]);
      tines.forEach(([t, d, l], j) => { const b = at2(t), e = add(b, B.util.norm([d[0], d[1], d[2] * sd]), l * len); S.limb([b.concat([0.85, 0.95, 1.2][st - 1]), mix3(b, e, 0.55).concat([0.75, 0.85, 1][st - 1]), e.concat(0.55)], bark); if (st === 3) { S.limb([mix3(b, e, 0.7).concat(0.7), add(e, [0.1, 1, 0], 1.6).concat(0.4)], (x, y, z, q) => SKY[q > 0.6 ? 1 : 0]); leaf(mix3(b, e, 0.45), 2, 5); } else leaf(e, 1.5, 5); });
      const tip = beam[12]; if (st === 3) { S.limb([tip.concat(0.75), add(tip, [0.3, 1, -sd * 0.1], 3).concat(0.4)], (x, y, z, q) => SKY[q > 0.5 ? 1 : 0]); leaf(at2(0.92), 2.3, 7); } else leaf(tip, [1.8, 2.1][st - 1], 7); });
    // moss gathers at the roots
    B.leaves(S, [[H.unit(0.6, 4, 0), [0.5, 0.9, 0]], [H.unit(-0.4, 4.2, 1.6), [0.2, 0.8, 0.7]], [H.unit(-0.4, 4.2, -1.6), [0.2, 0.8, -0.7]], [H.unit(-2, 4, 0), [-0.8, 0.7, 0]], [H.unit(1.8, 3.6, 0.9), [0.9, 0.35, 0.5]], [H.unit(1.8, 3.6, -0.9), [0.9, 0.35, -0.5]]], 2.4, 1.05, Y.moss);
  }
  B.line('sylvaneer', (st) => {
    const m = new V.Model(), s = [1.14, 1.04, 1.0][st - 1], S = B.sculptor(m, s), f = Y.fur, i = st - 1, k = [0.82, 0.96, 1.1][i];
    const P = { hipX: [-6.4, -8.6, -10.4][i], hipY: [16, 20.4, 23.4][i], shX: [4.4, 5.6, 6.6][i], shY: [16.2, 20.8, 24.2][i] }, hide = B.tone(S, f, P.hipY * 0.7, P.hipY + 5.6 * k), leg = (x, y) => (y / s < 4.2 * k ? f.deep : y / s < P.hipY * 0.55 ? f.shade : f.base);
    const q = B.quad(S, Object.assign(P, { rh: [4.7 * k, 5 * k, 4 * k], rc: [4.6 * k, 5.6 * k, 4.1 * k], waist: 3.6 * k, col: hide, legCol: leg, fl: [2.3 * k, 1.4 * k, 1.1 * k], bl: [3.8 * k, 2.1 * k, 1.35 * k, 1.1 * k], ank: 3 * k, bend: 2.8 * k, elbow: P.shY * 0.46, hock: P.hipY * 0.42, foot: (S2, x, z) => F.hoof(S2, x, z, Y.hoof, 0.86 * k) }));
    const hd = [[10.6, 27.4, 0], [14, 35.6, 0], [16.2, 41, 0]][i];
    B.neck(S, [[P.shX + 0.6, P.shY + 1.4, 0, 3.9 * k], [lerp(P.shX, hd[0], 0.5), lerp(P.shY, hd[1], 0.52), 0, 3 * k], [hd[0] - 2, hd[1] - 2, 0, 2.6 * k]], (x, y, z) => (abs(z) < 1.4 && x > (P.shX + 2) * s ? f.light : f.base));
    let H; S.part('head', () => { H = stagHead(S, hd, st); antlers(S, H, st); });
    // throat fur, then the coat of moss: withers, spine, haunches; longer and heavier with age
    S.part('chest', () => B.ruff(S, [P.shX + 3 * k, P.shY + 5.4 * k], [2, 3, 5][i], 3.4 * k, [3, 4, 5.4][i], (r) => lock([f.light, f.pale]), { step: 2.4 * k, r: 1.1, n: 6 }));
    const cl = [], sp = []; S.sym((sd) => { for (let j = 0; j < 5; j++) cl.push([[P.shX + 2 - j * 1.7 * k, P.shY + 5.2 * k - j * 0.3, sd * 2.9 * k], [-0.4, -0.75, sd * 0.5]]); if (st > 1) for (let j = 0; j < 4; j++) cl.push([[P.shX + 1.4 - j * 1.8 * k, P.shY + 3 * k, sd * 4 * k], [-0.35, -0.95, sd * 0.25]]); });
    for (let j = 0; j < 8; j++) { const t = j / 7, x = lerp(P.shX - 2.6 * k, P.hipX - 2.4 * k, t), y = lerp(P.shY + 4.8 * k, P.hipY + 4.4 * k, t) - sin(t * PI) * 0.8; [-1, 0, 1].forEach((z) => sp.push([[x, y - abs(z) * 0.6, z * 2.1 * k], [-1, -0.15 - abs(z) * 0.55, z * 0.5]])); }
    S.part('chest', () => B.leaves(S, cl, [3.4, 4, 6][i], 1.25 * k, Y.moss)); S.part('core', () => B.leaves(S, sp, [3.2, 3.8, 5.4][i], 1.2 * k, Y.moss));
    if (st === 3) S.sym((sd) => S.part('core', () => B.leaves(S, [0, 1, 2, 3, 4].map((j) => [[P.shX - 3 - j * 2.6, P.hipY + 3.4, sd * 3.4], [-0.25, -1, sd * 0.3]]), 6, 1.2, Y.moss)));
    S.part('neck', () => { const n = []; for (let j = 0; j < [3, 4, 6][i]; j++) { const t = (j + 0.5) / 6; [-1, 1].forEach((sd) => n.push([[lerp(hd[0] - 3.6, P.shX - 0.4, t), lerp(hd[1] - 0.4, P.shY + 5, t), sd * 1.5 * k], [-0.9, -0.35, sd * 0.5]])); } B.leaves(S, n, [2.8, 3.6, 5][i], 1.15, Y.moss); });
    if (st === 3) S.sym((sd, side) => { S.part('hips', () => B.leaves(S, [0, 1, 2, 3].map((j) => [[P.hipX + 2.4 - j * 1.9, P.hipY + 2.6 - j * 0.2, sd * 4.2], [-0.4, -1, sd * 0.2]]), 4.6, 1.2, Y.moss)); [['shinF', q.legs[side].el, q.legs[side].wr], ['shinB', q.legs[side].hk, q.legs[side].an]].forEach(([n, a, b]) => S.part(n + side, () => B.leaves(S, [0.1, 0.4, 0.7].map((t) => [add(mix3(a, b, t), [-0.6, 0, sd * 0.6], 1), [-0.7, -0.8, sd * 0.5]]), 2.2, 0.9, Y.moss))); });
    // a stub of a tail, white beneath
    B.tail(S, [[P.hipX - 4 * k, P.hipY + 3 * k, 0, 1.4 * k], [P.hipX - 5.8 * k, P.hipY + 3.4 * k, 0, 1.6 * k], [P.hipX - 7 * k, P.hipY + 1.6 * k, 0, 1.5 * k], [P.hipX - 7.4 * k, P.hipY - 0.8 * k, 0, 0.8 * k]], 14, (t, v) => (v < 0.4 || t > 0.8 ? f.pale : Y.moss[t > 0.4 ? 2 : 0]));
    // the rune on its flank
    const G = { '#': RUNE }; S.sym((sd) => { B.mark(S, [P.hipX - [1.6, 3, 4][i], P.hipY + [1.4, 0.8, 0.4][i]], [['.###.', '#...#', '#.#.#', '#.###', '#....', '.###.'], ['..###..', '.#...#.', '#..#..#', '#.#.#.#', '#.##..#', '.#...#.', '..##...'], ['...###...', '..#...#..', '.#..#..#.', '#..###..#', '#.#.#.#.#', '#.##...#.', '.#....#..', '..####...']][i], G, sd); if (st === 1) [[0, 3], [-3, 2.6], [3, 2]].forEach(([dx, dy]) => B.mark(S, [dx, P.hipY + dy], ['##', '##'], { '#': f.pale }, sd)); });
    return m;
  }, [0.96, 1.05, 1.19]);

  /* ================================================================== IGNIFLARE — the fire dragon */
  const D = { fur: { base: '#bf2a1c', light: '#df4a2c', pale: '#ff8646', shade: '#931c18', deep: '#651214' }, belly: ['#f2cf98', '#dba968', '#c0854a'], obs: ['#2e2732', '#473d4c', '#6a5c6c'], claw: '#f0e2c8' };
  const DF = [glow('#e8420c', 0.8), glow('#ff8a14', 0.9), glow('#ffc93a', 0.95), glow('#fff3b8', 1)], EYE_D = { K: '#220808', D: '#a84a08', G: glow('#ff9a14', 0.9), H: glow('#ffd23a', 0.95), W: glow('#fff6c8', 0.95), P: '#2a0a04' };
  function dragonHead(S, at, slope, st) {
    const H = S.head(at, slope), f = D.fur, s = S.s, len = [8.4, 11.4, 12.8][st - 1];
    H.blob([-0.8, 0.5, 0], [4.8, 4.3, 4.6], (x, y) => (y > 2.8 ? f.deep : y > 0.4 ? f.base : f.shade), 3);
    H.wedge(1.8, len, [4.2, 2.7], [-1.9, -1.5], [3, 1], (x, y) => (y > 1.9 - (x - 2) * 0.12 ? f.light : f.base), 4);
    S.sym((sd) => { H.blob([len - 1.6, 1.4, sd * 1.5], [1.5, 1, 0.95], f.light, 3); H.fill([len - 1.2, 0.4, -4, len + 0.2, 1.6, 4], (x, y, z) => z * sd > 1 && z * sd < 2.2, D.obs[0], 'paint'); });       // nostrils
    // the lower jaw is its own part, shut, with teeth over it
    S.joint('jaw', H.unit(0.4, -2.2, 0), 'head'); S.part('jaw', () => H.wedge(0, len - 0.6, [3.8, 2.2], [-4.6, -3.4], [-1.6, -1.6], (x, y) => (y < -3 ? D.belly[1] : f.shade), 3.6));
    S.sym((sd) => { for (let j = 0; j < [2, 4, 5][st - 1]; j++) { const x = R((len - 1.4 - j * 1.7) * s); H.cell(x, R(-1.9 * s), sd, D.claw, 1); if (j < 2 && st > 1) H.cell(x, R(-1.9 * s) - 1, sd, D.claw, 1); } });
    B.lip(H, S, 1, len - 0.4, -1.6, f.deep);
    H.eye(0.8, 1.7, st === 1 ? ['KKKKK', 'KHWGK', 'KGHPK', '.KKK.'] : ['KKKKKK', '.KHWPK', '.KGHPK', '..KKK.'], EYE_D, f.shade, 'lid');
    H.brow(-1.6, 6, 3.4, 1.9, (t, q) => (q ? D.obs[1] : D.obs[0]), null, st === 1 ? 2 : 3);
    S.joint('head', H.unit(-3.4, -2.4, 0), 'neck'); S.joint('mouth', H.unit(len + 0.4, -1.8, 0), 'head');
    // horns of obsidian swept back; frills of spines behind the jaw
    const hl = [6, 11, 16.5][st - 1], hornC = lock([D.obs[0], D.obs[0], D.obs[1], D.obs[2]]);
    S.sym((sd) => { const a = H.unit(-2, 3.6, sd * 2.3), c = S.curve([a, add(a, [-0.5, 0.55, sd * 0.2], hl * 0.55), add(a, [-1, 0.78, sd * 0.34], hl)], 8); S.limb(c.map((p, i) => p.concat(lerp(1.6, 0.5, i / 8) * [0.9, 1.15, 1.45][st - 1])), hornC);
      for (let j = 0; j < [2, 3, 4][st - 1]; j++) S.tuft(H.unit(-3 + j * 0.3, 0.6 - j * 1.4, sd * 4), [-1, 0.25 - j * 0.3, sd * 0.75], [2.4, 3.8, 5][st - 1] * (1 - j * 0.12), 1, lock([f.deep, D.obs[0], D.obs[1]]));
      if (st > 1) S.tuft(H.unit(1.2, 3.8, sd * 2.4), [-0.6, 0.9, sd * 0.3], [0, 2.6, 4][st - 1], 0.95, hornC); });
    if (st === 3) { S.tuft(H.unit(len - 2.4, 2, 0), [-0.2, 1, 0], 2.8, 1, hornC); S.sym((sd) => S.tuft(H.unit(1, -4, sd * 2), [-0.3, -1, sd * 0.4], 2.6, 0.9, hornC)); }
    return H;
  }
  B.line('igniflare', (st) => {
    const m = new V.Model(), s = [1.2, 1.06, 0.98][st - 1], S = B.sculptor(m, s), f = D.fur, i = st - 1, k = [0.84, 1, 1.12][i];
    const P = { hipX: [-5, -8, -9.6][i], hipY: [9.4, 15.6, 18.6][i], shX: [3.8, 5.2, 6.2][i], shY: [9.8, 16.4, 19.8][i] };
    const scale = (x, y, z) => { const t = (y / s - P.hipY * 0.5) / (P.hipY * 0.5 + 6 * k), c = V.cells(x, y, z, 3 * s, 7); return t < 0.16 ? f.deep : t < 0.4 ? f.shade : t > 0.92 ? f.deep : st === 3 && c.edge < 0.4 && t > 0.45 && t < 0.8 ? DF[0] : c.id % 7 === 0 ? f.light : f.base; }, leg = (x, y) => (y / s < P.hipY * 0.24 ? f.deep : y / s < P.hipY * 0.5 ? f.shade : f.base);
    const q = B.quad(S, Object.assign(P, { rh: [4.8 * k, 5 * k, 4.6 * k], rc: [5 * k, 5.6 * k, 4.8 * k], waist: 4.4 * k, belly: 0.3, col: scale, legCol: leg, fl: [2.8 * k, 1.9 * k, 1.55 * k], bl: [4.4 * k, 2.5 * k, 1.8 * k, 1.5 * k], ank: 2.3 * k, bend: 2.4 * k, fz: 4 * k, foot: (S2, x, z) => F.claw(S2, x, z, [f.shade, f.base, D.claw], 0.96 * k) }));
    const hd = [[9.2, 17.8, 0], [14.6, 29.4, 0], [17.4, 35.6, 0]][i], nk = [[P.shX + 1, P.shY + 1.6, 0, 4.2 * k], [lerp(P.shX, hd[0], 0.42), lerp(P.shY, hd[1], 0.55), 0, 3.4 * k], [hd[0] - 3, hd[1] - 1.2, 0, 3.2 * k]], nc = S.curve(nk, 10);
    B.neck(S, nc, scale);
    // belly shields: broad steps from the throat to the chest
    S.part('neck', () => nc.forEach((p, j) => { if (j < 1) return; const a = nc[j], b = nc[max(0, j - 1)], tx = a[0] - b[0], ty = a[1] - b[1], L = Math.hypot(tx, ty) || 1; S.blob([p[0] + ty / L * p[3] * 0.72, p[1] - tx / L * p[3] * 0.72, 0], [p[3] * 0.62, 0.95 * k, p[3] * 0.72], D.belly[j % 2], 3); }));
    S.part('chest', () => { for (let j = 0; j < 4; j++) S.blob([P.shX + (4.4 - j * 0.42) * k, P.shY + (2.6 - j * 2.2) * k, 0], [1.6 * k, 1.25 * k, (3.4 - j * 0.2) * k], D.belly[j % 2], 3.2); });
    let H; S.part('head', () => { H = dragonHead(S, hd, st === 1 ? 0.06 : 0.14, st); });
    // spines from the nape to the tail
    const spine = lock([f.deep, D.obs[0], D.obs[1]]), row = (pt, a, b, n, L) => pt.forEach(([p, d], j) => S.tuft(p, d, L * (0.8 + 0.3 * sin(j * 1.7)), 1.05 * k, spine));
    S.part('neck', () => row(nc.slice(2, 10).filter((_, j) => j % 2 === 0 || st > 1).map((p) => [[p[0] - p[3] * 0.75, p[1] + p[3] * 0.5, 0], [-1, 0.6, 0]]), 0, 0, 0, [2.2, 3.8, 5.8][i]));
    S.part('core', () => row([0, 1, 2, 3, 4].map((j) => { const t = j / 4; return [[lerp(P.shX - 3 * k, P.hipX - 2 * k, t), lerp(P.shY, P.hipY, t) + 4 * k, 0], [-0.9, 0.8, 0]]; }), 0, 0, 0, [2, 3.4, 5][i]));
    // the tail, a fan of spikes and the flame it was born with
    const T = [[[-8.4, 9.8, 0, 2.6], [-13, 7.4, 0, 2.2], [-17.6, 8, 0, 1.6], [-20, 12.6, 0, 1]], [[-12, 15.6, 0, 3], [-18.6, 10.4, 0, 2.7], [-26, 9.6, 0, 2], [-31.4, 15.4, 0, 1.2]], [[-14, 18.6, 0, 3.4], [-21, 11.4, 0, 3.2], [-29.6, 9, 0, 2.6], [-37, 14.6, 0, 1.4]]][i];
    const tl = B.tail(S, T, [28, 42, 52][i], (t, v) => (v < 0.24 ? D.belly[1] : v > 0.8 ? f.deep : t > 0.75 ? f.light : f.base));
    [0.12, 0.3, 0.48, 0.66].forEach((t) => S.part(tl.part(t), () => { const p = tl.at(t); S.tuft([p[0], p[1] + p[3] * 0.7, 0], [-0.8, 0.8, 0], [1.8, 3, 3.8][i] * (1 - t * 0.4), 0.95, spine); }));
    S.part('tail4', () => { const e = tl.at(0.97), z = e.slice(0, 3); B.flame(S, z, [-0.1, 1, 0], [7.4, 9.6, 13][i], [2.1, 2.5, 3.2][i], DF, 0.14, 0); B.flame(S, z, [-0.85, 0.7, 0.35], [4.4, 6.6, 8.6][i], [1.3, 1.6, 2][i], DF, 0.14, 1); B.flame(S, z, [0.6, 0.9, -0.35], [4, 6, 8][i], [1.2, 1.5, 1.8][i], DF, 0.14, 0); if (st > 1) S.sym((sd) => S.tuft(z, [-0.4, 0.1, sd], 3.6 * k, 1, spine)); });
    // wings: obsidian leather, embers along the edge
    const web = [glow('#ff7a14', 0.75), '#a8301a', '#5a2024', '#38222c'], C = { arm: f.shade, bone: D.obs[1], tip: D.obs[2], claw: D.claw, web }, r = [P.shX - 2.6 * k, P.shY + 3.8 * k, 2.4 * k], w = (a) => a.map((v, j) => r[j] + v);
    S.sym((sd, side) => B.batWing(S, sd, side, [{ root: r, elbow: w([-2.6, 4.4, 2.4]), wrist: w([-2.8, 9.6, 4.6]), claw: w([-0.6, 9.6, 5.4]), tips: [w([-13, 7.4, 9.6]), w([-10.6, 2.8, 7.6]), w([-6.4, 0.8, 4.6])], body: w([-3.8, -0.4, 0.2]), w: 0.85 }, { root: r, elbow: w([-4, 7.4, 4]), wrist: w([-4.4, 17, 8.4]), claw: w([-1.2, 16.4, 9.6]), tips: [w([-24.6, 13.4, 19]), w([-21, 4.6, 14.4]), w([-12.8, 0.6, 8])], body: w([-6.4, -0.8, 0.2]) }, { root: r, elbow: w([-5.6, 10.4, 6.6]), wrist: w([-6, 25.4, 14]), claw: w([-1.4, 24.4, 15.6]), tips: [w([-29, 18, 35]), w([-31, 8, 26]), w([-22.6, 1.4, 15])], body: w([-8.6, -1, 0.2]), w: 1.2 }][i], C));
    return m;
  }, [0.96, 1.05, 1.2]);

  /* ================================================================== ACINUS — the berry-backed browser (Nature / Rock) */
  const N = { skin: { base: '#74a043', light: '#93ba58', pale: '#d3dc9c', shade: '#567d31', deep: '#3a5a22' }, rock: ['#7a5a42', '#8f6d50', '#69503c'], bone: '#d9c9a4', seam: '#3d2b1f', leaf: ['#4f8f2c', '#62a636', '#3f7624', '#8ccb4a'], red: ['#b32a30', '#d8434a', '#ffb0a8'], blue: ['#2c4fc4', '#4f7bf0', '#c4dcff'] };
  const EYE_N = { K: '#1c2410', D: '#8a5a10', G: glow('#e0a62a', 0.75), H: glow('#ffd766', 0.85), W: glow('#fff6d8', 0.9), P: '#1a1206' };
  function grazerHead(S, at, st) {
    const H = S.head(at, 0.1), f = N.skin;
    H.blob([-0.4, 0.2, 0], [4.8, 4.1, 5], (x, y) => (y < -2 ? f.pale : y > 2.2 ? f.shade : f.base), 3);
    H.wedge(1.6, 8.6, [4.7, 3.5], [-3.6, -3.3], [2.8, 1], (x, y) => (y < -1.8 ? f.pale : y > 1.5 ? f.light : f.base), 4);
    H.wedge(6.6, 9.6, [3.5, 2.7], [-3.4, -2.8], [0.9, 0.2], (x, y) => (y < -1.4 ? '#b9a982' : N.bone), 4);                 // a broad horn beak
    B.lip(H, S, 3.6, 9, (x) => (x < 5 ? -1 : -1.6), '#4a5a26'); S.sym((sd) => H.fill([8.6, -0.6, -3, 10, 0.8, 3], (x, y, z) => z * sd > 1 && z * sd < 2, '#5a4a34', 'paint'));
    H.eye(0.8, 1.2, st === 1 ? ['KKKKK', 'KHWPK', 'KGHPK', '.KKK.'] : ['KKKKKK', '.KHWPK', '.KGHPK', '..KKK.'], EYE_N, f.shade, 'lid');
    H.brow(-1.6, 5.6, 2.9, 1.7, (t, q) => (q ? N.rock[1] : N.rock[0]), null, st === 1 ? 2 : 3);
    // bony cheek flanges and a low frill of plates
    S.sym((sd) => { for (let j = 0; j < 2 + st; j++) S.tuft(H.unit(-1 - j * 0.9, -2.4 + j * 1.5, sd * 4.4), [-0.9, 0.05 + j * 0.16, sd * 0.7], [2, 2.8, 3.8][st - 1], 1.15, lock([N.rock[0], N.rock[1], N.bone])); });
    S.joint('head', H.unit(-3.6, -1.6, 0), 'neck'); S.joint('mouth', H.unit(9.6, -1.6, 0), 'head');
  }
  B.line('acinus', (st) => {
    const m = new V.Model(), s = [1.18, 1.06, 1.0][st - 1], S = B.sculptor(m, s), f = N.skin, i = st - 1, k = [0.86, 1, 1.16][i];
    const P = { hipX: -6.6 * k, hipY: 10.6 * k, shX: 4.8 * k, shY: 10.8 * k }, rock = B.plates(S, { size: 4.6 * k, seed: 5, cols: [N.rock[0], N.rock[1], N.rock[2], N.rock[1], N.bone], seam: N.seam, edge: 0.42 });
    const hide = (x, y, z) => (y / s < P.hipY * 0.52 ? f.pale : y / s < P.hipY * 0.66 ? f.shade : rock(x, y, z)), leg = (x, y, z) => (y / s > P.hipY * 0.62 ? rock(x, y, z) : y / s < P.hipY * 0.26 ? f.shade : f.base);
    B.quad(S, Object.assign(P, { rh: [6 * k, 6 * k, 6.2 * k], rc: [6 * k, 6 * k, 6.2 * k], waist: 6 * k, belly: 0.4, col: hide, legCol: leg, fl: [3.2 * k, 2.6 * k, 2.3 * k], bl: [4.4 * k, 3 * k, 2.5 * k, 2.3 * k], ank: 2.6 * k, bend: 1 * k, elb: 0.1, wrist: 0.3, fz: 4.8 * k, bz: 4.8 * k, stance: [1.2, -1, 1.2, -1], foot: (S2, x, z) => F.column(S2, x, z, [f.shade, N.bone], 0.95 * k) }));
    const hd = [[13.4, 13.4, 0], [15.6, 15.4, 0], [18.4, 18, 0]][i]; B.neck(S, [[P.shX + 1, P.shY + 1, 0, 4.8 * k], [hd[0] - 3, hd[1] - 0.6, 0, 3.9]], (x, y) => (y / s < hd[1] - 3 ? f.pale : f.base));
    S.part('head', () => grazerHead(S, hd, st));
    // plates of stone lapping over shoulders and flanks
    S.sym((sd) => { for (let r = 0; r < 2; r++) for (let j = 0; j < 5; j++) { const x = lerp(P.shX + 1.5, P.hipX - 2, j / 4) + (r ? 1.2 : 0), y = P.hipY + (3.4 - r * 2.8) * k; S.part(x > P.shX - 3 ? 'chest' : x < P.hipX + 2 ? 'hips' : 'core', () => S.tuft([x, y, sd * (5.2 + r * 0.7) * k], [-0.25, -1, sd * 0.35], 3 * k, 1.5 * k, lock([N.rock[(j + r) % 3], N.rock[1], N.bone]))); } });
    // the bush: a dome of leaves with berries bedded in it; the third form bears two colours and flowering vines
    const c = [-1.2 * k, P.hipY + [4.4, 5.4, 6.4][i], 0], q = [[6.4, 4.6, 5], [8.2, 6.6, 6.4], [10.6, 9, 8.4]][i];
    S.part('core', () => { S.blob(c, q, (x, y, z) => N.leaf[(V.hash(x >> 1, y >> 1, z >> 1, 3) * 3) | 0], 2.2);
      B.dome(c, q, [26, 40, 60][i], 0.02, (p, d) => S.tuft(add(p, d, -0.8), [d[0] * 0.8, d[1] * 0.5 - 0.35, d[2]], [2.4, 2.8, 3.2][i], 1.15, lock([N.leaf[2], N.leaf[0], N.leaf[1], N.leaf[3]])));
      B.dome(c, [q[0] * 1.06, q[1] * 1.1, q[2] * 1.06], [9, 15, 24][i], 0.12, (p, d, j) => { const b = st === 3 && j % 3 === 1 ? N.blue : N.red, r = [1.6, 1.8, 2.1][i] * (j % 2 ? 0.85 : 1); S.blob(p, [r, r, r], (x, y, z) => (y / s - p[1] > r * 0.45 ? b[1] : b[0]), 2.3); S.blob(add(p, [d[0] * 0.5, 0.75, d[2] * 0.5], r * 0.8), [0.55, 0.45, 0.55], b[2], 2); }); });
    if (st > 1) S.sym((sd, side) => { S.part('core', () => B.leaves(S, Array.from({ length: [0, 6, 9][i] }, (_, j) => [[lerp(P.shX, P.hipX, j / [0, 5, 8][i]), P.hipY + 3.6 * k, sd * 5.8 * k], [-0.15, -1, sd * 0.2]]), [0, 4.4, 6.4][i], 1.05, N.leaf)); });
    if (st === 3) S.sym((sd) => [[5, 7], [-2, 5.4], [-8, 7.4]].forEach(([x, y], j) => S.part(j === 0 ? 'chest' : j === 1 ? 'core' : 'hips', () => { const p = [x, y + 3, sd * 7.3]; B.dome(p, [1, 1, 1], 5, -0.9, (b, d) => S.tuft(p, [d[0], d[1], sd * 0.4], 1.9, 0.8, '#f4e9d7')); S.blob(p, [0.8, 0.8, 0.8], N.red[1], 2); })));
    B.tail(S, [[P.hipX - 5 * k, P.hipY - 0.4, 0, 3 * k], [P.hipX - 9 * k, P.hipY - 2.6 * k, 0, 2.4 * k], [P.hipX - 12.6 * k, P.hipY - 4 * k, 0, 1.8 * k], [P.hipX - 16 * k, P.hipY - 3 * k, 0, 1.2 * k]], 22, (t, v, x, y, z) => (v < 0.3 ? f.pale : v > 0.62 ? N.rock[(t * 9 | 0) % 3] : f.base));
    if (st > 1) S.part('tail4', () => { const e = [P.hipX - 16 * k, P.hipY - 3 * k, 0]; S.blob(e, [2.2 * k, 1.8 * k, 2 * k], N.leaf[0], 2.4); [0, 1, 2].forEach((j) => S.blob([e[0] + (j - 1) * 1.2, e[1] + 1.4 * k, (j - 1) * 1.1], [1.2, 1.2, 1.2], N.red[j % 2], 2)); });
    return m;
  });

  /* ================================================================== CANNONIS — the living artillery (Water / Rock) */
  const C = { skin: { base: '#2f7fe0', light: '#4ba0f4', pale: '#a9d8f6', shade: '#2263b8', deep: '#17447f' }, stone: ['#d9d3c4', '#c3b8a0', '#a99c84'], seam: '#1b3a66', pale: '#eef0ee', horn: '#cfc6b2', coral: ['#ff7a6a', '#ff9d7a', '#ffd0b0'], bore: [glow('#2fa8ff', 0.9), glow('#8fe0ff', 0.95), glow('#f0fcff', 1)] };
  const EYE_C = { K: '#0c1c38', D: '#1272b8', G: glow('#2fb4ff', 0.9), H: glow('#8fe6ff', 0.95), W: glow('#f2fdff', 0.95), P: '#071428' };
  function snapperHead(S, at, st) {
    const H = S.head(at, 0.08), f = C.skin, s = S.s;
    H.blob([-0.6, 0.3, 0], [4.8, 4.2, 4.9], (x, y) => (y < -1.8 ? f.pale : y > 2.4 ? f.shade : f.base), 3);
    H.wedge(1.4, 8, [4.6, 2.6], [-1.6, -1.2], [3.2, 0.8], (x, y) => (y > 1.6 - x * 0.1 ? f.light : f.base), 3.8);
    H.fill([6.4, -3.6, -2.4, 9.8, 1.6, 2.4], (x, y, z) => { const t = (x - 6.4) / 3.2; return abs(z) <= 2.3 - t * 1.1 && y <= 1.4 - t * 1.3 && y >= -1.4 - t * 2.1 - (x > 8.4 ? 0.4 : 0) && t <= 1; }, (x, y) => (y < -1.6 ? C.stone[1] : C.pale));          // the hooked beak
    S.joint('jaw', H.unit(0.2, -1.6, 0), 'head'); S.part('jaw', () => { H.wedge(-0.6, 7.4, [4.2, 2.2], [-4.4, -3.3], [-1.5, -1.5], (x, y) => (x > 5 ? C.stone[0] : y < -2.8 ? f.pale : f.shade), 3.6); });
    B.lip(H, S, 0.6, 6.2, -1.4, f.deep); S.sym((sd) => H.cell(R(7.2 * s), R(0.4 * s), sd, f.deep, 0));
    H.eye(0.4, 1.5, st === 1 ? ['KKKKK', 'KHWPK', 'KGHPK', '.KKK.'] : ['KKKKKK', '.KHWPK', '.KGHPK', '..KKK.'], EYE_C, f.shade, 'lid');
    H.brow(-2, 5.8, 3.1, 1.6, (t, q) => C.stone[q ? 0 : 2], null, st === 1 ? 2 : 3);
    S.sym((sd) => { for (let j = 0; j < 3; j++) S.tuft(H.unit(-2 - j * 0.4, 1.4 - j * 1.6, sd * 4.3), [-1, 0.2 - j * 0.14, sd * 0.55], [2.2, 3, 4][st - 1], 1.05, lock(st === 3 ? [f.base, f.light, f.pale] : [f.shade, C.stone[1], C.stone[0]])); });
    if (st === 3) B.fan(S, H.unit(-1.6, 3.4, 0), [[-0.4, 1, 0], [-0.9, 0.8, 0], [-1, 0.35, 0]], (j) => 6.4 - j * 0.6, 1.2, [1, 0.4, 0], (t) => (t > 0.7 ? '#d8f4ff' : t > 0.35 ? f.pale : f.light));
    S.joint('head', H.unit(-3.8, -1.2, 0), 'neck'); S.joint('mouth', H.unit(9, -2.6, 0), 'head');
  }
  B.line('cannonis', (st) => {
    const m = new V.Model(), s = [1.14, 1.0, 0.92][st - 1], S = B.sculptor(m, s), f = C.skin, i = st - 1, k = [0.92, 1.06, 1.2][i];
    const P = { hipX: -6.4 * k, hipY: 8.6 * k, shX: 5 * k, shY: 8.6 * k }, hide = (x, y, z) => (y / s < P.hipY * 0.5 ? C.stone[0] : f.shade), knob = B.plates(S, { size: 3.2 * k, seed: 9, cols: [f.base, f.light, f.base, C.stone[1]], seam: f.shade, edge: 0.4 }), leg = (x, y, z) => (y / s < P.hipY * 0.22 ? f.shade : knob(x, y, z));
    const q = B.quad(S, Object.assign(P, { rh: [5.4 * k, 4.4 * k, 6 * k], rc: [5.4 * k, 4.4 * k, 6 * k], waist: 4.4 * k, col: hide, legCol: leg, fl: [3.1 * k, 2.7 * k, 2.4 * k], bl: [3.6 * k, 3 * k, 2.6 * k, 2.4 * k], ank: 2.6 * k, bend: 0.8 * k, elb: 0.2, wrist: 0.5, fz: 5.8 * k, bz: 5.8 * k, stance: [1.4, -1, 1, -1], foot: (S2, x, z) => F.column(S2, x, z, [f.shade, C.pale], 1 * k) }));
    const hd = [[13.6, 9.6, 0], [15.8, 11, 0], [18, 12.6, 0]][i]; B.neck(S, [[P.shX + 1, P.shY + 0.4, 0, 3.9 * k], [hd[0] - 3, hd[1] - 0.4, 0, 3.6]], (x, y) => (y / s < hd[1] - 2.4 ? f.pale : f.base)); S.part('head', () => snapperHead(S, hd, st));
    // the shell: a high dome of scutes, stone and sea-blue, its rim flared and notched
    const c = [-1 * k, P.hipY + 1.6 * k, 0], r = [10.6 * k, 9 * k, 9.2 * k], scute = B.plates(S, { size: 5.6 * k, seed: 11 + st, cols: [C.stone[0], f.base, C.stone[1], f.light, C.stone[0], f.shade], seam: C.seam, edge: 0.5 });
    S.part('core', () => { const Q = S.w(c), W = r.map((v) => v * s); m.fill([Q[0] - W[0], Q[1], Q[2] - W[2], Q[0] + W[0], Q[1] + W[1], Q[2] + W[2]], (x, y, z) => y >= Q[1] && Math.pow(abs((x - Q[0]) / W[0]), 2.3) + Math.pow((y - Q[1]) / W[1], 2.1) + Math.pow(abs((z - Q[2]) / W[2]), 2.3) <= 1, scute);
      for (let j = 0; j < 22; j++) { const a = j / 22 * PI * 2; S.tuft([c[0] + cos(a) * r[0] * 0.94, c[1] + 0.6, sin(a) * r[2] * 0.94], [cos(a), -0.35, sin(a)], (j % 2 ? 1.6 : 2.3) * k, 1.35 * k, lock([C.stone[2], C.stone[1], C.stone[0]])); } });
    // the cannon: a stone collar grown out of the shell, ringed barrel, flared muzzle and a bore with the tide in it
    const a0 = [-4.4 * k, c[1] + 6 * k, 0], dir = B.util.norm([0.86, 0.5, 0]), L = [14.5, 18.5, 23][i], cr = [2.6, 3.0, 3.6][i], e0 = add(a0, dir, L); S.joint('cannon', a0, null); S.joint('muzzle', add(e0, dir, 1.4), 'cannon');
    S.part('cannon', () => { S.limb([add(a0, dir, -1).concat(cr * 1.6), add(a0, dir, 2.4).concat(cr * 1.2)], (x, y, z) => C.stone[(V.hash(x >> 1, y >> 1, z >> 1, 5) * 3) | 0]);
      const n = st + 2, bore = cr * 0.62; B.tube(S, add(a0, dir, 1), add(e0, dir, -1.2), cr * 1.08, cr * 0.96, (t) => ((t * n * 2 + 0.6 | 0) % 2 ? f.light : f.base));
      for (let j = 0; j < n; j++) { const p = add(a0, dir, lerp(3.4, L - 4.4, n > 1 ? j / (n - 1) : 0)); B.tube(S, p, add(p, dir, 1.3), cr * 1.34, cr * 1.34, C.stone[j % 2]); }
      // the muzzle: flared stone lips round a hollow bore, the tide glowing at the bottom of it and up its walls
      B.tube(S, add(e0, dir, -3), e0, cr * 1.2, cr * 1.5, (t) => (t > 0.66 ? C.stone[0] : C.stone[1]), 0); B.tube(S, add(e0, dir, -1.2), add(e0, dir, 1.4), cr * 1.5, cr * 1.6, (t, d) => (d < bore + 0.9 / s ? C.bore[0] : t > 0.5 ? C.pale : C.stone[0]), bore); B.tube(S, add(e0, dir, -1.6), add(e0, dir, -0.7), bore + 0.6, bore + 0.6, (t, d) => C.bore[d < bore * 0.45 ? 2 : 1]); });
    // vents that glow down the shell's side; coral on the second form, blade fins and shoulder guards on the third
    S.sym((sd) => S.part('core', () => [0, 1, 2].slice(0, st).forEach((j) => B.mark(S, [-6 * k + j * 4.6 * k, c[1] + 4.4 * k], ['###', '###'], { '#': C.bore[1] }, sd))));
    const coral = (b, d, l) => { const n = B.util.norm(d), e = add(b, n, l); S.limb([b.concat(1.1), e.concat(0.8)], (x, y, z, t) => C.coral[t > 0.75 ? 2 : t > 0.4 ? 1 : 0]); S.limb([mix3(b, e, 0.5).concat(0.8), add(e, [n[2] * 0.6 + 0.3, 0.3, -n[0] * 0.5 + 0.2], l * 0.36).concat(0.65)], (x, y, z, t) => C.coral[t > 0.6 ? 2 : 1]); };
    if (st > 1) S.part('core', () => B.dome(c, r, [0, 9, 8][i], 0.2, (p, d, j) => { if (d[0] > -0.75 && d[1] > 0.7) return; coral(add(p, d, -0.6), [d[0], d[1] + 0.5, d[2]], [0, 4, 4.4][i] * (j % 2 ? 0.75 : 1)); }));
    if (st === 3) { const fin = (t) => (t > 0.78 ? '#e2f7ff' : t > 0.4 ? f.pale : f.light);
      S.sym((sd, side) => { S.part('legF' + side, () => { S.blob([q.legs[side].top[0], P.shY + 0.6, sd * 7.6], [4.2, 2.9, 2.6], (x, y) => C.stone[y / s > P.shY + 1.4 ? 0 : 1], 2.6); S.tuft([q.legs[side].top[0] - 1, P.shY + 2.2, sd * 8.6], [-0.5, 1, sd * 0.7], 4.2, 1.3, lock([C.stone[1], C.stone[0], C.pale])); }); S.part('shinF' + side, () => B.fan(S, [q.legs[side].el[0] - 1.6, q.legs[side].el[1], sd * 7.4], [[-1, 0.7, sd * 0.4], [-1, 0.15, sd * 0.4]], 5.4, 1.1, [0.2, 1, 0], fin)); S.part('hips', () => B.fan(S, [P.hipX - 3, P.hipY + 1, sd * 6.4], [[-1, 0.75, sd * 0.5], [-1, 0.3, sd * 0.6], [-1, -0.1, sd * 0.6]], 8, 1.3, [0.2, 1, 0], fin)); });
      S.part('cannon', () => B.fan(S, add(a0, [-0.4, 3.2, 0], 1), [[-1, 1.1, 0], [-1, 0.6, 0], [-1, 0.15, 0]], 8, 1.4, [0.6, 1, 0], fin)); }
    B.tail(S, [[P.hipX - 4.6 * k, P.hipY - 0.6, 0, 2.6 * k], [P.hipX - 8 * k, P.hipY - 2 * k, 0, 2 * k], [P.hipX - 11 * k, P.hipY - 3.8 * k, 0, 1.4 * k], [P.hipX - 13.4 * k, P.hipY - 4.2 * k, 0, 0.8 * k]], 18, (t, v) => (v < 0.35 ? f.pale : (t * 8 | 0) % 2 ? f.base : f.shade));
    return m;
  });

  /* ================================================================== ZEPHYR — the storm warden, a griffin of the high winds (Wind) */
  const Z = { fur: { base: '#e6edfb', light: '#f3f7ff', pale: '#ffffff', shade: '#b9cbee', deep: '#8ea6da' }, ind: { base: '#3c5fd0', light: '#5c86ee', pale: '#8fb8ff', shade: '#2c459f', deep: '#223679' }, sky: ['#3dbbff', '#7fe0ff', '#c8f4ff'], gold: ['#e8ab35', '#ffd166', '#b57d1e'], beak: ['#f0b83c', '#ffd878', '#a86f18'] };
  const EYE_Z = { K: '#14204a', D: '#1a6fc0', G: glow('#29a8ff', 0.9), H: glow('#86e2ff', 0.95), W: glow('#f4fdff', 0.95), P: '#0a1536' }, ZG = [glow('#5fd0ff', 0.8), glow('#c4f4ff', 0.95)];
  function griffinHead(S, at, st) {
    const H = S.head(at, 0.1), f = Z.fur, s = S.s;
    H.blob([-0.6, 0.4, 0], [4.6, 4.4, 4.3], (x, y) => (y < -2.6 ? f.shade : y > 2.8 ? f.pale : f.light), 2.6);
    H.wedge(1.6, 6.4, [3.7, 2.4], [-3.1, -2.6], [2.9, 1.8], (x, y) => (y > 1 ? f.pale : f.base), 3.2);
    // the beak: deep, ridged and hooked, with a dark gape line
    H.fill([5, -5.2, -2.6, 11.4, 2.4, 2.6], (x, y, z) => { const t = (x - 5) / 6; if (t < 0 || t > 1) return false; const top = 2 - t * t * 3.4, bot = -1.4 - (t > 0.68 ? (t - 0.68) * 9 : 0), w = 2.35 * (1 - t * 0.62); return y <= top && y >= bot && abs(z) <= w; }, (x, y) => (y > 0.7 - (x - 5) * 0.32 ? Z.beak[1] : Z.beak[0]));
    S.joint('jaw', H.unit(2, -1.8, 0), 'head'); S.part('jaw', () => H.wedge(3, 9, [2.6, 1.3], [-3.1, -2.6], [-1.5, -1.6], Z.beak[2], 3)); B.lip(H, S, 3.6, 8.6, -1.5, '#6a4512'); S.sym((sd) => H.cell(R(6.2 * s), R(0.8 * s), sd, '#6a4512', 0));
    H.eye(-0.2, 1.8, st === 1 ? ['KKKKK', 'KHWPK', 'KGHPK', '.KKK.'] : ['KKKKKK', '.KHWPK', '.KGHPK', '..KKK.'], EYE_Z, f.shade, 'lid');
    H.brow(-2, 5, 3.3, 2, (t, q) => (q ? Z.gold[1] : Z.gold[0]), null, st === 1 ? 2 : 3);                                // a brow of gold: the start of its helm
    H.cheeks([[0.6, -5, -4, 2.8, 4, 1], [0.8, -7.4, -3, 3.4, 5, 1], [-0.4, -5, -2, 4, 4.6, 1], [-1, -7.4, -1, 4.4, 5.6, 1]], (t, i) => (t > 0.64 ? Z.sky[1] : t > 0.36 ? Z.sky[0] : f.light));
    S.joint('head', H.unit(-3, -2.8, 0), 'neck'); S.joint('mouth', H.unit(10.8, -2.4, 0), 'head'); S.joint('crest', H.unit(-1, 4.4, 0), 'head');
    // golden crest feathers swept back from the brow, and tufted ears
    const L = [6, 9.4, 13][st - 1]; S.sym((sd, side) => { const a = H.unit(-2, 3.4, sd * 2.1); B.ear(S, sd, side, [a, add(a, [-0.5, 0.62, sd * 0.22], L * 0.55), add(a, [-1, 0.86, sd * 0.34], L)], [0.3, 0, sd * 1], B.point(1.9), (t, x) => (t > 0.8 ? Z.gold[1] : abs(x) < 0.4 ? Z.gold[2] : Z.gold[0])); });
    for (let j = 0; j < [2, 3, 5][st - 1]; j++) S.tuft(H.unit(1.6 - j * 1.3, 4.2 - j * 0.12, 0), [-1, 1 - j * 0.12, ((j % 2) - 0.5) * 0.3], L * (0.5 + j * 0.08), 1.15, lock([Z.gold[2], Z.gold[0], Z.gold[1]]));
    return H;
  }
  B.line('zephyr', (st) => {
    const m = new V.Model(), s = [1.14, 1.0, 0.94][st - 1], S = B.sculptor(m, s), f = Z.fur, g = Z.ind, i = st - 1, k = [0.84, 1, 1.12][i];
    const P = { hipX: [-5.4, -8.4, -10][i], hipY: [12, 17.4, 20][i], shX: [4.2, 5.6, 6.6][i], shY: [12.6, 18.8, 21.8][i] }, col = (x, y, z) => { const e = x / s + (V.hash(x >> 1, y >> 1, z >> 1, 6) - 0.5) * 3, h = (y / s - P.hipY * 0.62) / (6 * k + P.hipY * 0.38); return e > -1 ? (h < 0.24 ? f.shade : h > 0.8 ? f.pale : f.base) : e > -3.4 ? Z.sky[0] : h < 0.24 ? g.deep : h < 0.5 ? g.shade : h > 0.85 ? g.light : g.base; };
    const leg = (x, y) => (x / s > -1 ? (y / s < P.shY * 0.3 ? Z.gold[2] : y / s < P.shY * 0.42 ? Z.gold[0] : y / s < P.shY * 0.56 ? g.base : f.base) : y / s < P.hipY * 0.26 ? g.shade : y / s < P.hipY * 0.5 ? g.base : g.light);
    const q = B.quad(S, Object.assign(P, { rh: [4.8 * k, 5.1 * k, 4.4 * k], rc: [5 * k, 5.9 * k, 4.9 * k], waist: 4 * k, col, legCol: leg, fl: [2.8 * k, 1.8 * k, 1.35 * k], bl: [4.2 * k, 2.3 * k, 1.55 * k, 1.35 * k], ank: 2.4 * k, bend: 2.7 * k, foot: (S2, x, z, front) => (front ? F.talon(S2, x + 0.4, z, [Z.gold[0], 0, Z.gold[2]], 0.98 * k) : F.paw(S2, x, z, [g.base, g.light, Z.sky[1]], 0.94 * k)) }));
    const hd = [[10.2, 22, 0], [14.4, 31.6, 0], [16.6, 37, 0]][i]; B.neck(S, [[P.shX + 0.6, P.shY + 1.6, 0, 4.5 * k], [lerp(P.shX, hd[0], 0.5), lerp(P.shY, hd[1], 0.55), 0, 3.6 * k], [hd[0] - 2.2, hd[1] - 2.2, 0, 3.3 * k]], f.light);
    S.part('head', () => griffinHead(S, hd, st));
    // breast feathers, and a mane of sky-blue plumes down the neck
    S.part('chest', () => B.ruff(S, [P.shX + 3.4 * k, P.shY + 6 * k], [3, 4, 5][i], 4.2 * k, [3.4, 4.2, 5.2][i], (r, j) => lock(r % 2 ? [f.light, f.pale] : [f.shade, f.base, f.pale]), { r: 1.35 * k, step: 2.6 * k }));
    S.part('neck', () => { for (let j = 0; j < [4, 6, 8][i]; j++) { const t = j / [3, 5, 7][i], b = [lerp(hd[0] - 3.6, P.shX - 1.8, t), lerp(hd[1] + 1.4, P.shY + 5, t), 0]; S.tuft(b, [-1, 0.45 - t * 0.3, 0], [4.4, 6.4, 9][i], 1.35 * k, lock([Z.ind.base, Z.sky[0], Z.sky[1]])); S.sym((sd) => S.tuft(add(b, [0.6, -1, sd * 1.9 * k], 1), [-1, 0.05, sd * 0.45], [3.6, 5.2, 7.4][i], 1.2 * k, lock(j % 2 ? [Z.sky[0], Z.sky[1]] : [Z.ind.light, Z.sky[0], Z.sky[2]]))); } });
    // golden armour: a gorget, shoulder plates, and with the third form bands on the forelegs
    S.part('chest', () => { S.blob([P.shX + 5.2 * k, P.shY + 1.4 * k, 0], [1.3, 2.6 * k, 2.4 * k], (x, y, z) => (abs(z) < 1 && abs(y / s - P.shY - 1.6 * k) < 1.1 ? ZG[1] : Z.gold[(y >> 1) % 2 ? 0 : 1]), 2.6); });
    S.sym((sd, side) => { S.part('legF' + side, () => { const t = q.legs[side].top; S.blob([t[0] + 0.4, t[1] + 1.4 * k, sd * 4.9 * k], [2.7 * k, 2.8 * k, 1.5 * k], (x, y) => (y / s > t[1] + 2.6 * k ? Z.gold[1] : Z.gold[0]), 2.8); if (st > 1) S.blob([t[0] + 0.5, t[1] - 1.8 * k, sd * 5 * k], [2.1 * k, 1.5 * k, 1.2 * k], Z.gold[2], 2.8); }); if (st === 3) { S.part('hips', () => S.blob([P.hipX + 1, P.hipY + 1.2, sd * 5.1 * k], [2.8, 2.6, 1.3], (x, y) => (y / s > P.hipY + 2 ? Z.gold[1] : Z.gold[0]), 2.8)); S.part('chest', () => S.tuft([P.shX, P.shY + 4.8, sd * 4.6], [-0.7, 0.8, sd * 0.6], 5, 1.3, lock([Z.gold[2], Z.gold[0], Z.gold[1]]))); } });
    // wings of the high air: gold leading arm, white coverts, sky then indigo flight feathers
    const r = [P.shX - 2.4 * k, P.shY + 4.2 * k, 2.6 * k], w = (a) => a.map((v, j) => r[j] + v), WC = { arm: Z.gold[0], cov: [f.pale, f.base], sec: Z.sky[0], pri: g.light, tip: st === 3 ? ZG[0] : g.shade, seam: g.base };
    S.sym((sd, side) => B.featherWing(S, sd, side, [{ root: r, elbow: w([-3, 5, 3]), wrist: w([-3.6, 10.6, 5.6]), tip: w([-12, 14.4, 9.6]), chord: [6, 9, 5], hang: [[-1, -0.35, 0.3], [-1, -0.1, 0.45]], n: 7 }, { root: r, elbow: w([-4, 7, 5]), wrist: w([-5, 16, 10]), tip: w([-19, 23, 19]), chord: [8, 14, 9], hang: [[-1, -0.45, 0.35], [-1, -0.18, 0.55]], n: 9 }, { root: r, elbow: w([-4.6, 9, 7]), wrist: w([-6, 21, 15]), tip: w([-24, 31, 29]), chord: [10, 18, 12], hang: [[-1, -0.5, 0.35], [-1, -0.22, 0.6]], n: 11 }][i], WC));
    const tl = B.tail(S, [[[-8.4, 13, 0, 1.6], [-12, 11.6, 0, 1.2], [-16, 12.4, 0, 1.1], [-18.6, 15.4, 0, 1]], [[-12, 18.6, 0, 1.9], [-17.6, 15.6, 0, 1.4], [-23.6, 16.6, 0, 1.3], [-27, 21, 0, 1.2]], [[-14, 21, 0, 2.2], [-21, 17, 0, 1.6], [-28.6, 18, 0, 1.5], [-32.6, 23.6, 0, 1.4]]][i], [22, 34, 42][i], (t) => (t > 0.7 ? Z.sky[0] : g.base));
    S.part('tail4', () => { const e = tl.at(0.95).slice(0, 3); B.fan(S, e, [[-1, 0.5, -0.75], [-1, 0.75, -0.4], [-1, 0.9, 0], [-1, 0.75, 0.4], [-1, 0.5, 0.75]], (j) => [5.4, 7.6, 10.4][i] * (j === 2 ? 1.15 : 1), 1.5, [0.2, 0.3, 1], (t, a) => (t > 0.82 ? (st === 3 ? ZG[1] : f.pale) : t > 0.5 ? Z.sky[1] : abs(a) < 0.3 ? g.base : Z.sky[0])); });
    return m;
  }, [0.96, 1.06, 1.2]);

  /* ================================================================== AQUAFLORA II and III — the reef dragon on its feet (Water) */
  const Q = { skin: { base: '#12a097', light: '#35c9b4', pale: '#8ff0d2', shade: '#0b7a7c', deep: '#0a4f72' }, belly: ['#eef6f2', '#c9e4de', '#9fc8c8'], navy: ['#0f3f86', '#1c5cae'], coral: ['#e8508a', '#ff7fae', '#ffc2d6'], cor2: ['#e8783a', '#ffa35a', '#ffd9a8'], cor3: ['#8a45c8', '#b476ec', '#e2c4ff'] };
  const EYE_Q = { K: '#062a3a', D: '#b02a5c', G: glow('#ff5f93', 0.85), H: glow('#ffa6c4', 0.9), W: glow('#fff0f6', 0.95), P: '#3a0820' }, MINT = glow('#7fffb8', 0.85);
  // branching coral: a stem that forks twice
  const coralTree = (S, b, d, l, r, c) => { const n = B.util.norm(d), e = add(b, n, l), col = (x, y, z, t) => c[t > 0.8 ? 2 : t > 0.4 ? 1 : 0]; S.limb([b.concat(r), e.concat(r * 0.7)], col); [[0.45, 1], [0.68, -1]].forEach(([t, g2]) => S.limb([mix3(b, e, t).concat(r * 0.75), add(mix3(b, e, t), B.util.norm([n[0] + n[2] * g2 * 0.7 + 0.15, n[1] + 0.25, n[2] - n[0] * g2 * 0.7 + g2 * 0.4]), l * 0.45).concat(r * 0.55)], col)); };
  B.reefHead = function (S, at, slope, st, parent) {
    const H = S.head(at, slope), f = Q.skin, s = S.s;
    H.blob([-0.6, 0.4, 0], [4.4, 3.9, 4], (x, y) => (y < -1.8 ? Q.belly[0] : y > 2.2 ? f.shade : f.base), 2.7);
    H.wedge(1.6, 9.6, [3.6, 2.4], [-1.8, -1.6], [2.7, 0.5], (x, y) => (y > 1.2 - x * 0.1 ? f.light : f.base), 3.4);
    S.joint('jaw', H.unit(0.6, -2, 0), 'head'); S.part('jaw', () => H.wedge(0, 9, [3.3, 1.9], [-3.8, -3.2], [-1.7, -1.7], (x, y) => Q.belly[y < -2.8 ? 1 : 0], 3.2)); B.lip(H, S, 1.4, 9, -1.7, f.deep);
    S.sym((sd) => H.fill([8, 0, -3, 9.4, 1.2, 3], (x, y, z) => z * sd > 0.9 && z * sd < 1.9, f.deep, 'paint'));
    H.eye(0.6, 1.4, st === 1 ? ['KKKKK', 'KHWPK', 'KGHPK', '.KKK.'] : ['KKKKKK', '.KHWPK', '.KGHPK', '..KKK.'], EYE_Q, f.shade, 'lid');
    H.brow(-1.8, 5.4, 2.9, 1.7, (t, q) => (q ? f.shade : f.deep), null, 2);
    // gill frills: pink rays behind the jaw
    S.sym((sd) => { for (let j = 0; j < 3 + (st > 2 ? 1 : 0); j++) S.tuft(H.unit(-1.6, 0.8 - j * 1.3, sd * 3.4), [-0.9, 0.4 - j * 0.3, sd * 0.8], [3, 3.8, 5.4][st - 1], 0.95, lock(j % 2 ? Q.coral : Q.cor3)); });
    // the crown of coral, three colours, taller with each form
    const L = [4.6, 6.4, 9][st - 1]; coralTree(S, H.unit(-0.6, 3.6, 0), [-0.35, 1, 0], L, [1.05, 1.15, 1.4][st - 1], Q.coral); S.sym((sd) => { coralTree(S, H.unit(-1, 3.2, sd * 1.9), [-0.45, 1, sd * 0.5], L * 0.85, [0.95, 1.05, 1.25][st - 1], sd > 0 ? Q.cor2 : Q.cor3); if (st > 1) coralTree(S, H.unit(-2.8, 2.6, sd * 2.4), [-0.8, 0.8, sd * 0.6], L * 0.65, 1, sd > 0 ? Q.cor3 : Q.coral); });
    S.joint('head', H.unit(-3, -1.6, 0), parent || 'neck'); S.joint('mouth', H.unit(9.8, -1.8, 0), 'head'); S.joint('crest', H.unit(-1, 4, 0), 'head');
    return H;
  };
  B.reef = Q; B.coralTree = coralTree; B.MINT = MINT;
  B.reefWalker = function (st) {
    const m = new V.Model(), s = [1, 1.02, 0.95][st - 1], S = B.sculptor(m, s), f = Q.skin, i = st - 1, k = [0, 1, 1.12][i];
    const P = { hipX: [0, -8, -9.8][i], hipY: [0, 16, 18.8][i], shX: [0, 5.4, 6.4][i], shY: [0, 16.6, 19.6][i] }, col = (x, y, z) => { const t = (y / s - P.hipY * 0.56) / (P.hipY * 0.44 + 5.6 * k), c = V.cells(x, y, z, 3 * s, 4).id % 9; return t < 0.2 ? Q.belly[1] : t < 0.36 ? f.shade : t > 0.86 ? f.deep : c === 0 ? f.light : f.base; }, leg = (x, y) => (y / s < P.hipY * 0.3 ? Q.navy[0] : y / s < P.hipY * 0.55 ? Q.navy[1] : f.shade);
    const q = B.quad(S, Object.assign(P, { rh: [5 * k, 5.2 * k, 4.6 * k], rc: [5 * k, 5.7 * k, 4.7 * k], waist: 4.5 * k, belly: 0.4, col, legCol: leg, fl: [2.7 * k, 1.85 * k, 1.5 * k], bl: [4.2 * k, 2.4 * k, 1.7 * k, 1.5 * k], ank: 2.4 * k, bend: 2.2 * k, foot: (S2, x, z) => { F.claw(S2, x, z, [Q.navy[1], f.base, Q.belly[0]], 0.94 * k); } }));
    const hd = [0, [13.6, 34.6, 0], [15.6, 41, 0]][i], nc = S.curve([[P.shX + 0.8, P.shY + 1.4, 0, 4.3 * k], [P.shX + 4.4 * k, P.shY + 8 * k, 0, 3.4 * k], [P.shX + 4 * k, P.shY + 14 * k, 0, 2.8 * k], [hd[0] - 2, hd[1] - 1.6, 0, 2.8 * k]], 14);
    B.neck(S, nc, (x, y, z) => (V.cells(x, y, z, 3 * s, 4).id % 8 === 0 ? f.light : f.base)); S.part('neck', () => nc.forEach((p, j) => { if (!j) return; const a = nc[j - 1], tx = p[0] - a[0], ty = p[1] - a[1], L = Math.hypot(tx, ty) || 1; S.blob([p[0] + ty / L * p[3] * 0.66, p[1] - tx / L * p[3] * 0.66, 0], [p[3] * 0.66, 1, p[3] * 0.74], Q.belly[j % 2], 3); }));
    S.part('chest', () => { for (let j = 0; j < 4; j++) S.blob([P.shX + (4.3 - j * 0.5) * k, P.shY + (2.6 - j * 2.2) * k, 0], [1.7 * k, 1.25 * k, (3.3 - j * 0.2) * k], Q.belly[j % 2], 3.2); });
    S.part('head', () => B.reefHead(S, hd, 0.12, st));
    // a sail of coral down the back, small nape frills, glowing spots along the flank
    S.part('core', () => { for (let j = 0; j < [0, 4, 6][i]; j++) { const t = j / [1, 3, 5][i]; coralTree(S, [lerp(P.shX - 2.6 * k, P.hipX - 1.6 * k, t), lerp(P.shY, P.hipY, t) + 4 * k, (j % 2 ? 1 : -1) * 0.7], [-0.55, 1, (j % 2 ? 1 : -1) * 0.25], [0, 5, 7.6][i] * (1 - abs(t - 0.4) * 0.5), [1, 1.05, 1.25][i], [Q.coral, Q.cor2, Q.cor3][j % 3]); } });
    S.part('neck', () => nc.filter((_, j) => j > 3 && j < 13 && j % 2 === 0).forEach((p, j) => S.tuft([p[0] - p[3] * 0.8, p[1] + 0.4, 0], [-1, 0.45, 0], [0, 3, 4.6][i], 1, lock([Q.coral, Q.cor3][j % 2]))));
    S.sym((sd) => { [[0, 2.4], [-3.4, 2], [-6.8, 2.6], [-10, 1.8]].forEach(([dx, dy]) => B.mark(S, [P.shX - 2 + dx, P.hipY + dy], ['##', '##'], { '#': MINT }, sd)); });
    // fins at elbow and hock
    const fin = (t) => (t > 0.76 ? Q.coral[2] : t > 0.4 ? f.pale : f.light); S.sym((sd, side) => { const L = q.legs[side]; S.part('shinF' + side, () => B.fan(S, [L.el[0] - 1.4, L.el[1] - 0.6, L.fz + sd * 0.5], [[-1, 0.8, sd * 0.45], [-1, 0.3, sd * 0.45]], [0, 3.8, 5.6][i], 1.1, [0.4, 1, 0], fin)); S.part('shinB' + side, () => B.fan(S, [L.hk[0] - 1.2, L.hk[1], L.bz + sd * 0.5], [[-1, 0.8, sd * 0.45], [-1, 0.25, sd * 0.45]], [0, 4, 6][i], 1.1, [0.4, 1, 0], fin)); });
    const tl = B.tail(S, [0, [[-12, 16, 0, 3], [-18.6, 11.8, 0, 2.5], [-26, 11.4, 0, 1.9], [-32, 16.4, 0, 1.2]], [[-14.4, 18.8, 0, 3.5], [-22, 13, 0, 3], [-31, 11.6, 0, 2.3], [-38.4, 17.6, 0, 1.4]]][i], [0, 42, 52][i], (t, v, x, y, z) => (v < 0.28 ? Q.belly[1] : v > 0.82 ? f.deep : V.cells(x, y, z, 3 * s, 4).id % 8 === 0 ? f.light : f.base));
    S.part('tail4', () => B.fan(S, tl.at(0.94).slice(0, 3), [[-0.9, 0.9, 0], [-1, 0.45, 0], [-0.35, 1, 0], [-1, 0, 0]], (j) => [0, 7.4, 10.6][i] * (j > 1 ? 0.8 : 1), 1.7, [0.5, 1, 0], fin));
    // the third form walks inside its own current: two ribbons of water circling it
    if (st === 3) { S.joint('aura', [-2, P.hipY, 0], null); S.part('aura', () => [[13.6, 15, 0.12, 0], [15.6, 25, -0.16, 2.2]].forEach(([r, y, tl2, a0]) => { const n = 150; for (let j = 0; j < n; j++) { const a = a0 + j / n * PI * 1.62, w = 1.15 * sin(PI * j / n) + 0.4; for (let h = -w; h <= w; h += 0.5 / s) { const p = S.w([-2 + cos(a) * r * 1.2, y + sin(a * 2 + a0) * 1.8 + cos(a) * r * tl2 + h, sin(a) * r]); if (!m.has(R(p[0]), R(p[1]), R(p[2]))) S.put(p[0], p[1], p[2], abs(h) > w - 0.55 / s ? glow('#bff4ff', 0.6) : { c: '#5fd4f0', t: 1 }); } } })); }
    return m;
  };

  // form I: a young reef serpent, reared up out of its own coil
  function reefSerpent() {
    const m = new V.Model(), s = 1.12, S = B.sculptor(m, s), f = Q.skin, hide = (x, y, z) => (V.cells(x, y, z, 3 * s, 4).id % 8 === 0 ? f.light : f.base), hd = [8.6, 28, 0];
    const body = S.curve([[-3, 3.4, 0, 4.1], [1.4, 5.8, 0, 4], [2.6, 10.6, 0, 3.8], [-0.6, 15.6, 0, 3.5]], 14), neck = S.curve([[-0.6, 15.6, 0, 3.5], [-1.4, 20.4, 0, 3.1], [1.4, 25, 0, 2.8], [hd[0] - 2, hd[1] - 1.2, 0, 2.7]], 14);
    const shields = (c) => c.forEach((p, j) => { if (!j) return; const a = c[j - 1], tx = p[0] - a[0], ty = p[1] - a[1], L = Math.hypot(tx, ty) || 1; S.blob([p[0] + ty / L * p[3] * 0.66, p[1] - tx / L * p[3] * 0.66, 0], [p[3] * 0.66, 1, p[3] * 0.74], Q.belly[j % 2], 3); });
    S.joint('neck', neck[0], null); S.part('core', () => { S.limb(body, hide); shields(body.slice(3)); }); B.neck(S, neck, hide); S.part('neck', () => shields(neck));
    S.part('head', () => B.reefHead(S, hd, 0.1, 1));
    S.part('neck', () => neck.filter((_, j) => j > 0 && j < 13 && j % 3 === 0).forEach((p, j) => coralTree(S, [p[0] - p[3] * 0.85, p[1], 0], [-1, 0.6, (j % 2 - 0.5) * 0.5], 3.6, 0.95, [Q.coral, Q.cor2, Q.cor3][j % 3])));
    S.part('core', () => body.filter((_, j) => j > 5 && j % 3 === 0).forEach((p, j) => coralTree(S, [p[0] - p[3] * 0.85, p[1] + 0.4, 0], [-1, 0.5, (j % 2 - 0.5) * 0.5], 3.8, 1, [Q.cor3, Q.coral, Q.cor2][j % 3])));
    S.sym((sd, side) => { S.joint('arm' + side, [2.6, 12, sd * 3.2], null); S.part('arm' + side, () => B.fan(S, [2.4, 12.4, sd * 3], [[0.2, 0.35, sd], [-0.2, -0.1, sd], [-0.5, -0.5, sd * 0.9]], 5.6, 1.5, [1, 0.1, 0.1], (t) => (t > 0.76 ? Q.coral[2] : t > 0.4 ? f.pale : f.light))); });
    // the coil it sits on, ending in a fluke
    const coil = (a0, a1, r0, r1, y0, y1, w0, w1, n) => Array.from({ length: n + 1 }, (_, j) => { const t = j / n, a = lerp(a0, a1, t), r = lerp(r0, r1, t); return [cos(a) * r * 1.1 - 1, lerp(y0, y1, t), sin(a) * r, lerp(w0, w1, t)]; });
    const c1 = coil(PI * 0.96, PI * 3.1, 3.4, 9, 3.2, 3, 3.9, 2.9, 30); S.part('core', () => S.limb(c1, (x, y, z) => (y / s < 1.4 ? Q.belly[1] : hide(x, y, z)))); const e = c1[30], d = B.util.norm([c1[30][0] - c1[28][0], 0, c1[30][2] - c1[28][2]]);
    B.tail(S, [e, [e[0] + d[0] * 4.4, 3, e[2] + d[2] * 4.4, 2.3], [e[0] + d[0] * 8.6 + 1.2, 4.6, e[2] + d[2] * 8.4, 1.7], [e[0] + d[0] * 11.4 + 3, 8, e[2] + d[2] * 11, 1.1]], 20, (t, v) => (v < 0.3 ? Q.belly[1] : f.base), null); S.part('tail4', () => { const p = [e[0] + d[0] * 11.4 + 3, 8, e[2] + d[2] * 11]; B.fan(S, p, [[0.6, 1, 0.5], [0.1, 1, -0.4], [0.9, 0.6, 0]], 5.6, 1.5, [1, 0, -0.6], (t) => (t > 0.76 ? Q.coral[2] : t > 0.4 ? f.pale : f.light)); });
    return m;
  }
  B.line('aquaflora', (st) => (st === 1 ? reefSerpent() : B.reefWalker(st)), [1.0, 1.06, 1.19]);

  /* ================================================================== ZEEP — the tiny shell of a lost machine age (Metal) */
  const X = { pl: ['#38424f', '#434f5e', '#2f3843'], dark: '#1c222b', edge: '#5d6c7e', cy: [glow('#12b4e0', 0.8), glow('#3fe0ff', 0.95), glow('#c8fbff', 1)], cry: [glow('#28bfe8', 0.75), glow('#7feaff', 0.9), glow('#e4feff', 1)] };
  B.line('zeep', (st) => {
    const m = new V.Model(), s = [1.16, 1.06, 0.98][st - 1], S = B.sculptor(m, s), i = st - 1, k = [0.86, 1, 1.16][i];
    const P = { hipX: -5.6 * k, hipY: 7.6 * k, shX: 4.8 * k, shY: 7.6 * k }, plate = B.plates(S, { size: 5 * k, seed: 4 + st, cols: X.pl, seam: X.cy[0], edge: 0.3 }), under = X.dark;
    // jointed machine legs: dark pistons in square plated boots
    const q = B.quad(S, Object.assign(P, { rh: [5 * k, 3.6 * k, 5.4 * k], rc: [5 * k, 3.6 * k, 5.4 * k], waist: 3.8 * k, n: 3.4, col: under, legCol: (x, y) => (abs(y / s - P.hipY * 0.55) < 0.6 ? X.cy[0] : X.pl[2]), fl: [2.5 * k, 1.8 * k, 1.7 * k], bl: [2.6 * k, 2 * k, 1.8 * k, 1.7 * k], ank: 2.6 * k, bend: 0.8 * k, elb: 0, wrist: 0.6, fz: 5.6 * k, bz: 5.6 * k, stance: [1, -0.8, 0.8, -0.8], foot: (S2, x, z, front, sd) => { S2.blob([x + 0.5, 1.7 * k, z], [2.6 * k, 1.8 * k, 2.3 * k], (xx, y) => (y / s < 0.9 ? X.dark : X.pl[1]), 6); S2.blob([x + 2.6 * k, 1.1 * k, z - 1 * k], [0.8 * k, 1.1 * k, 0.75 * k], X.edge, 5); S2.blob([x + 2.6 * k, 1.1 * k, z + 1 * k], [0.8 * k, 1.1 * k, 0.75 * k], X.edge, 5); S2.blob([x + 0.4, 2.4 * k, z + sd * 2.1 * k], [1.2, 0.45, 0.5], X.cy[1], 4); } }));
    // the shell: three bands of armour stepping up to an open crown over the core
    const c = [-0.8 * k, P.hipY + 0.6 * k, 0], rr = [9.6 * k, [7.4, 9, 11.2][i], 8.4 * k];
    S.part('core', () => { const Q0 = S.w(c), W = rr.map((v) => v * s); m.fill([Q0[0] - W[0], Q0[1], Q0[2] - W[2], Q0[0] + W[0], Q0[1] + W[1], Q0[2] + W[2]], (x, y, z) => { if (y < Q0[1]) return false; const h = (y - Q0[1]) / W[1], step = Math.floor(h * 4) / 4, w = Math.sqrt(max(0, 1 - step * step * 0.86)); return h <= 1 && Math.pow(abs((x - Q0[0]) / (W[0] * w)), 3) + Math.pow(abs((z - Q0[2]) / (W[2] * w)), 3) <= 1; }, (x, y, z) => { const h = (y - Q0[1]) / W[1] * 4, fr = h - Math.floor(h); return fr < 0.2 && h > 0.3 ? X.dark : h < 0.5 ? X.edge : plate(x, y, z); });
      // the core, seen through the crown, and circuit lines running down to the rim
      S.blob([c[0], c[1] + rr[1] * 0.98, 0], [3.2 * k, 1.8 * k, 3 * k], (x, y) => X.cy[y / s > c[1] + rr[1] + 0.8 * k ? 2 : 1], 2.6); for (let j = 0; j < 8; j++) { const a = j / 8 * PI * 2 + 0.2; S.blob([c[0] + cos(a) * 3.9 * k, c[1] + rr[1] * 0.97, sin(a) * 3.6 * k], [1.1 * k, 1.3 * k, 1.1 * k], X.edge, 5); } });
    S.sym((sd) => S.part('core', () => { B.mark(S, [-7.4 * k, c[1] + rr[1] * 0.62], [['###..', '..#..', '..###', '....#'], ['####...', '...#...', '...####', '......#', '......#'], ['#####....', '....#....', '....#####', '..#.....#', '..#######']][i], { '#': X.cy[1] }, sd); B.mark(S, [1.4 * k, c[1] + rr[1] * 0.44], [['..##', '.##.', '##..'], ['...##', '..##.', '.##..', '##...'], ['....###', '...##..', '..##...', '###....']][i], { '#': X.cy[1] }, sd); }));
    // crystals grown from the shell
    const cr = (b, d, l, r) => S.part('core', () => B.crystal(S, b, d, l, r, X.cry)); if (st > 1) { S.sym((sd) => { cr([c[0] - 3.6 * k, c[1] + rr[1] * 0.72, sd * 4 * k], [-0.5, 1, sd * 0.55], [0, 7.4, 10.4][i], [0, 1.5, 1.9][i]); cr([c[0] + 2.4 * k, c[1] + rr[1] * 0.76, sd * 4 * k], [0.35, 1, sd * 0.5], [0, 5.4, 8.6][i], [0, 1.3, 1.7][i]); }); cr([c[0] - 5.4 * k, c[1] + rr[1] * 0.74, 0], [-0.9, 0.9, 0], [0, 6.4, 9.6][i], [0, 1.4, 1.8][i]); }
    if (st === 3) { S.sym((sd) => { cr([c[0] - 6.4 * k, c[1] + 4, sd * 5.6 * k], [-0.8, 0.5, sd * 0.8], 6.6, 1.5); S.part('chest', () => { S.blob([P.shX + 1.4, P.shY + 3.6, sd * 6.6 * k], [3.4, 3, 2.2], (x, y) => (abs(y / s - P.shY - 3.4) < 0.6 ? X.cy[1] : X.pl[1]), 4.4); }); });
      // the quantum ring: plates of the shell held apart by the core's own field
      S.joint('halo', [c[0], c[1] + rr[1] + 6.4, 0], null); S.part('halo', () => { for (let j = 0; j < 6; j++) { const a = j / 6 * PI * 2; S.blob([c[0] + cos(a) * 9.4, c[1] + rr[1] + 6.6, sin(a) * 9.4], [2, 0.8, 2], (x, y, z) => (V.hash(x >> 1, y, z >> 1, 3) < 0.4 ? X.cy[1] : X.pl[1]), 5); } S.blob([c[0], c[1] + rr[1] + 6.8, 0], [1.9, 2.6, 1.9], X.cry[2], 1.3); }); }
    // the head: a square armoured helm, a slot of a visor with two hard bright pixels for eyes
    const hd = [[11.8, 8.6, 0], [13.6, 9.6, 0], [16, 11, 0]][i]; S.joint('neck', [P.shX + 3 * k, P.shY, 0], 'chest'); B.neck(S, [[P.shX + 2, P.shY, 0, 2.6 * k], [hd[0] - 2, hd[1] - 0.8, 0, 2.3 * k]], (x) => (x % 2 ? X.dark : X.edge));
    S.part('head', () => { const H = S.head(hd, 0.05), z = [0.92, 1, 1.12][i]; H.blob([0, 0.2, 0], [4.8 * z, 3.7 * z, 4.6 * z], (x, y) => (y > 2.4 * z ? X.pl[1] : y < -1.8 * z ? X.dark : X.pl[0]), 5); H.wedge(2, 6.8 * z, [3.8 * z, 2.7 * z], [-3.4 * z, -2.9 * z], [1.4 * z, -0.4 * z], (x, y) => (y < -2 * z ? X.dark : X.edge), 5);
      H.fill([-1, 0.2, -6, 6 * z, 2 * z, 6], (x, y, z2) => abs(z2) > 1.2, X.dark, 'paint'); H.eye(0.6 * z, 1.7 * z, ['KKKKKK', 'KGHWHK', 'KKKKKK'], { K: X.dark, G: X.cy[0], H: X.cy[1], W: X.cy[2] }, X.pl[1], 'lid'); H.brow(-2.4 * z, 5.6 * z, 2.5 * z, 2 * z, (t, q2) => (q2 ? X.edge : X.pl[1]), null, 2);
      S.sym((sd, side) => { S.joint('ear' + side, H.unit(-2, 2.6 * z, sd * 3.4 * z), 'head'); S.part('ear' + side, () => { S.limb([H.unit(-2, 2.6 * z, sd * 3.4 * z).concat(0.8), H.unit(-4.4 * z, 6.4 * z, sd * 4.6 * z).concat(0.6)], X.edge); S.blob(H.unit(-4.6 * z, 6.8 * z, sd * 4.7 * z), [1, 1, 1], X.cy[1], 3); }); }); B.lip(H, S, 2.6 * z, 6.4 * z, -1.9 * z, X.cy[0]);
      S.joint('head', H.unit(-3.8 * z, -1, 0), 'neck'); S.joint('mouth', H.unit(6.8 * z, -1.4, 0), 'head'); });
    B.tail(S, [[P.hipX - 4 * k, P.hipY, 0, 1.6 * k], [P.hipX - 7.4 * k, P.hipY - 0.6, 0, 1.4 * k], [P.hipX - 10 * k, P.hipY + 0.6, 0, 1.1 * k], [P.hipX - 12 * k, P.hipY + 3, 0, 1 * k]], 16, (t) => (t > 0.86 ? X.cy[1] : (t * 8 | 0) % 2 ? X.dark : X.edge));
    void q; return m;
  });
})(typeof window !== 'undefined' ? window : globalThis);
