/* Aminas — Pixel Bestiary movement: how the approved four-legged forms breathe, look about, shift their weight and fight.
   Used by the Lumifern and Umbrit lines, and by any later sculpt that names its parts the same way (src/voxel-bestiary.js):
   hips, chest, neck, head, earL/R, earTipL/R, legF/BL/R with shinF/BL/R, tail…tail4, wing/wingB/wingTip L/R, lidL/R.
   The feet stay planted: the body moves over them and a two-bone solver bends elbows and hocks to match, so breathing,
   weight shifts, crouches and falls read as an animal's and never as a model sliding about.
   The contracts of showcase.js hold: the same clip names and lengths, contact at 0.34 s (attack) and 0.40 s (special),
   every clip but defeat ends at rest, blink is an overlay that only moves eyelids. */
import { CLIP_HOOKS } from './creature3d.js';
import { kit, blinks, VIEW_YAW, LIVING } from './showcase.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2, Z3 = [0, 0, 0], O3 = [1, 1, 1];
export const clamp = (v, a, b) => Math.max(a == null ? 0 : a, Math.min(b == null ? 1 : b, v));
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
// a value read from sparse keys [[t, v], …], eased between them; v may be a number or a list
export const at = (keys, t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [a, x] = keys[i - 1], [b, y] = keys[i], k = ease((t - a) / (b - a || 1)); return Array.isArray(x) ? x.map((v, j) => v + (y[j] - v) * k) : x + (y - x) * k; } return keys[keys.length - 1][1]; };

/* ---------------------------------------------------------------- legs */
// what each leg measures: joint, elbow or hock, and ankle
function legsOf(m) {
  const P = m.pivots, out = [];
  ['FL', 'FR', 'BL', 'BR'].forEach((k) => { const a = P['leg' + k], b = P['shin' + k], c = P['paw' + k]; if (!a || !b || !c) return;
    const H = a.at, K = b.at, F = c.at, v1 = [K[0] - H[0], K[1] - H[1]], v2 = [F[0] - K[0], F[1] - K[1]];
    out.push({ k, H, F, L1: Math.hypot(v1[0], v1[1]), L2: Math.hypot(v2[0], v2[1]), a1: Math.atan2(v1[1], v1[0]), a2: Math.atan2(v2[1], v2[0]), side: Math.sign(v1[0] * v2[1] - v1[1] * v2[0]) || 1, len: H[1] }); });
  return out;
}
const wrap = (a) => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
// joint turns that put the sole at (its rest place + step) while the body has moved by (bx, by)
export function reach(L, bx, by, step) {
  const tx = L.F[0] - bx + step[0] - L.H[0], ty = L.F[1] - by + step[1] - L.H[1], d = clamp(Math.hypot(tx, ty), Math.abs(L.L1 - L.L2) + 0.6, L.L1 + L.L2 - 0.02), base = Math.atan2(ty, tx);
  const A = Math.acos(clamp((L.L1 * L.L1 + d * d - L.L2 * L.L2) / (2 * L.L1 * d), -1, 1)), u = base - L.side * A, kx = cos(u) * L.L1, ky = sin(u) * L.L1, ex = cos(base) * d, ey = sin(base) * d, w = Math.atan2(ey - ky, ex - kx);
  const r1 = wrap(u - L.a1), r2 = wrap(w - L.a2); return [r1, wrap(r2 - r1), -r2 * (1 - 0.6 * clamp(step[1] / (L.len * 0.25)))];   // the paw stays flat on the ground, and follows the leg once it is lifted
}

/* ---------------------------------------------------------------- the clips */
export function beastClips(root, m, cfg) {
  const k = kit(root), { P, S, L, clip, wave, pair } = k, dip = cfg.dip == null ? 1 : cfg.dip, legs = legsOf(m), out = [], has = k.has;
  const u = legs.length ? legs[0].len / 18 : (m.max[1] - m.min[1]) / 40;                      // one design unit, in blocks
  const gait = legs.map((l) => reach(l, 0, 0, Z3));                                            // rest correction: 0 at rest
  // a head carried low already (the stalking cub) dips only a little further
  const R = (name, keys, mirror) => k.R(name, dip < 1 && (name === 'neck' || name === 'head') ? keys.map(([t, e]) => [t, [e[0], e[1], e[2] < 0 ? e[2] * dip : e[2]]]) : keys, mirror);
  // stand(D, f, n): f(t) -> { b: [x, y, z] body offset in units, s: { FL: [dx, dy], … } steps, r: roll }
  const stand = (D, f, n) => { const ts = Array.from({ length: n + 1 }, (_, i) => D * i / n), fr = ts.map(f), tr = [P('core', ts.map((t, i) => [t, (fr[i].b || Z3).map((v) => v * u)]))];
    legs.forEach((l, j) => { const a = [], c = [], e = []; ts.forEach((t, i) => { const b = fr[i].b || Z3, st = (fr[i].s && fr[i].s[l.k]) || Z3, q = reach(l, b[0] * u, b[1] * u, [st[0] * u, st[1] * u]); a.push([t, [(b[2] || 0) * u / l.len, 0, q[0] - gait[j][0]]]); c.push([t, [0, 0, q[1] - gait[j][1]]]); e.push([t, [0, 0, q[2] - gait[j][2]]]); });
      tr.push(R('leg' + l.k, a), R('shin' + l.k, c), R('paw' + l.k, e)); }); return tr; };
  const ears = (keys, tip) => [].concat(pair('earL', 'earR', keys), pair('earTipL', 'earTipR', tip || keys.map(([t, e]) => [t, e.map((v) => v * 0.6)])));
  const lids = (keys) => [L('lidL', keys), L('lidR', keys)];
  // a tail that follows itself: every joint does what the one before it did a moment earlier
  const tail = (D, n, f, lag) => ['tail', 'tail2', 'tail3', 'tail4'].map((nm, i) => R(nm, wave(D, n, (p) => f(((p - i * lag) % 1 + 1) % 1, i))));
  const tailK = (keys, k2) => ['tail', 'tail2', 'tail3', 'tail4'].map((nm, i) => R(nm, keys.map(([t, e], j) => [j === 0 || j === keys.length - 1 ? t : Math.min(keys[keys.length - 1][0] - 0.01 * (4 - i), t + i * 0.035), e.map((v) => v * Math.pow(k2 || 0.75, i))])));
  // wings. up(+) lifts them, back(+) sweeps them; gauze pairs beat a little apart, bat wings bend at the wrist after the arm
  const up = (e) => [-e[0], e[1], e[2]];
  const wingsW = (D, n, f) => { const lagged = (d) => wave(D, n, (p) => up(f(((p - d) % 1 + 1) % 1))); return cfg.wings === 'bat' ? [].concat(pair('wingL', 'wingR', lagged(0)), pair('wingTipL', 'wingTipR', lagged(0.12).map(([t, e]) => [t, [e[0] * 0.8, e[1] * 0.8, 0]]))) : cfg.wings ? [].concat(pair('wingL', 'wingR', lagged(0)), pair('wingBL', 'wingBR', lagged(0.1).map(([t, e]) => [t, e.map((v) => v * 0.8)]))) : []; };
  const wingsK = (raised) => { const keys = raised.map(([t, e]) => [t, up(e)]); return (cfg.wings === 'bat' ? [].concat(pair('wingL', 'wingR', keys), pair('wingTipL', 'wingTipR', keys.map(([t, e]) => [t, [e[0] * 0.7, e[1] * 0.7, 0]]))) : cfg.wings ? [].concat(pair('wingL', 'wingR', keys), pair('wingBL', 'wingBR', keys.map(([t, e]) => [t, e.map((v) => v * 0.75)]))) : []); };
  // wing axes: x+ on the left wing raises it (it stands out to +z and up); y+ sweeps it back
  const W = cfg.wings === 'bat' ? 1 : 0.8, sly = cfg.temper === 'sly', big = cfg.stage === 3, sit = !legs.length;

  /* idle: the breath runs through chest, neck and wings; the weight goes from one side to the other and back; a look
     about with the ears leading the head; the tail keeps its own slow time */
  { const D = cfg.idle, breathe = 2, look = cfg.look || 0.3;
    const lookK = [[0, 0], [D * 0.28, 0], [D * 0.36, look], [D * 0.52, look * 0.94], [D * 0.6, -look * 0.35], [D * 0.74, -look * 0.35], [D * 0.84, 0], [D, 0]];
    const nose = sly ? [[0, 0], [D * 0.36, -0.05], [D * 0.44, 0.09], [D * 0.5, 0.01], [D * 0.56, 0.08], [D * 0.66, 0], [D, 0]] : [[0, 0], [D * 0.34, 0.1], [D * 0.52, 0.08], [D * 0.62, -0.06], [D * 0.74, -0.04], [D * 0.86, 0], [D, 0]];
    out.push(clip('idle', D, [
      stand(D, (t) => { const p = t / D, br = 0.5 - 0.5 * cos(p * TAU * breathe); return { b: [0.35 * sin(p * TAU), -0.28 * br - 0.22 * (0.5 - 0.5 * cos(p * TAU * 2)), 0.75 * sin(p * TAU)] }; }, 24),
      S('chest', wave(D, 16, (p) => { const b = 0.5 - 0.5 * cos(p * TAU * breathe); return sit ? [1 + 0.022 * b, 1 + 0.012 * b, 1 + 0.03 * b] : [1 + 0.014 * b, 1, 1 + 0.03 * b]; })),
      sit ? S('hips', wave(D, 16, (p) => { const b = 0.5 - 0.5 * cos(p * TAU * breathe - 0.7); return [1, 1 + 0.01 * (b - 0.12), 1 + 0.015 * (b - 0.12)]; }).map(([t, e], i, a) => (i === 0 || i === a.length - 1 ? [t, O3] : [t, e]))) : null,
      R('neck', wave(D, 24, (p) => [0, at(lookK, p * D) * 0.35, 0.035 * sin(p * TAU * breathe) + at(nose, p * D) * 0.5])),
      R('head', wave(D, 24, (p) => [at(lookK, p * D) * (sly ? 0.3 : 0.22), at(lookK, p * D) * 0.75, at(nose, p * D) - 0.02 * sin(p * TAU * breathe)])),
      // each ear on its own: a flick, and a turn towards what it hears just before the head follows
      R('earL', [[0, Z3], [D * 0.18, Z3], [D * 0.2, [0.1, 0.32, -0.08]], [D * 0.25, [0.02, 0.1, 0]], [D * 0.32, [0.08, 0.2, -0.05]], [D * 0.5, [0.06, 0.12, 0]], [D * 0.9, Z3], [D, Z3]]),
      R('earR', [[0, Z3], [D * 0.42, Z3], [D * 0.45, [0.06, 0.25, 0.12]], [D * 0.48, Z3], [D * 0.5, [0.04, 0.2, 0.1]], [D * 0.55, Z3], [D * 0.7, [0.05, 0.18, -0.06]], [D * 0.85, Z3], [D, Z3]], true),
      R('earTipL', wave(D, 16, (p) => [0.05 * sin(p * TAU * 2), 0, 0.07 * sin(p * TAU * 2 - 0.6)]).map(([t, e]) => [t, [e[0], 0, e[2] - 0.07 * sin(-0.6)]])), R('earTipR', wave(D, 16, (p) => [0.05 * sin(p * TAU * 2), 0, 0.06 * sin(p * TAU)]), true),
      tail(D, 24, (p, i) => { const a = (sly ? 0.2 : 0.13) * (0.55 + i * 0.3); return [0, a * (sin(p * TAU)), 0.05 * (1 + i * 0.4) * (sin(p * TAU * 2))]; }, 0).map((t) => t),
      cfg.wings === 'bat' ? wingsW(D, 24, (p) => [0.1 * sin(p * TAU * breathe), 0.07 * sin(p * TAU * breathe), 0]).filter(Boolean).map((t) => t)
        : wingsW(D, 48, (p) => { const burst = Math.max(0, sin(p * TAU * 2 - 0.4)) ** 4; return [0.05 * sin(p * TAU * breathe) + 0.1 * burst * sin(p * TAU * 16), 0, 0]; }) ].map(rest))); }
  out.push(blinks(k, ['lidL', 'lidR'].filter(has), cfg.blink || 5.4, [[1.7, 3.9, 4.12]]));

  /* ready: sinks onto its haunches, ears back, then leans in with the ears pricked */
  out.push(clip('ready', 0.75, [
    stand(0.75, (t) => ({ b: at([[0, Z3], [0.24, [-1.4, -2.4, 0]], [0.5, [0.8, -0.9, 0]], [0.75, Z3]], t) }), 12),
    R('neck', [[0, Z3], [0.24, [0, 0, -0.2]], [0.5, [0, 0, 0.06]], [0.75, Z3]]), R('head', [[0, Z3], [0.24, [0, 0, 0.16]], [0.5, [0, 0, 0]], [0.75, Z3]]),
    sit ? S('body', [[0, O3], [0.22, [1.04, 0.93, 1.04]], [0.48, [0.98, 1.04, 0.98]], [0.75, O3]]) : null,
    ears([[0, Z3], [0.2, [0, 0, 0.5]], [0.45, [0, 0, -0.1]], [0.75, Z3]]), wingsK([[0, Z3], [0.24, [0.3 * W, 0, 0]], [0.5, [-0.1, 0, 0]], [0.75, Z3]]), tailK([[0, Z3], [0.24, [0, 0, -0.16]], [0.5, [0, 0.14, 0.06]], [0.75, Z3]]) ]));

  /* attack: gathers itself, springs, strikes at 0.34 s with the forelegs thrown out, lands and steps back */
  const paws = (t, up) => { const f = at([[0, [0, 0]], [0.16, [-0.6, 0]], [0.34, [6.4, up]], [0.5, [2.6, 0.6]], [0.62, [0.4, 0]], [0.9, [0, 0]]], t), b = at([[0, [0, 0]], [0.16, [0.8, 0]], [0.34, [-5.2, 1.4]], [0.52, [-1.2, 0.4]], [0.64, [0, 0]], [0.9, [0, 0]]], t); return { FL: f, FR: [f[0] * 0.8, f[1] * 0.75], BL: b, BR: [b[0] * 0.85, b[1]] }; };
  out.push(clip('attack', 0.9, [
    P('rig', [[0, Z3], [0.16, [0, 0, -0.1]], [0.34, [0, sit ? 0.14 : 0.1, 0.42]], [0.5, [0, 0, 0.3]], [0.9, Z3]], true),
    R('rig', [[0, Z3], [0.16, [-0.1, 0, 0]], [0.28, [-0.16, 0, 0]], [0.36, [0.16, 0, 0]], [0.55, [0.04, 0, 0]], [0.9, Z3]]),
    stand(0.9, (t) => ({ b: at([[0, Z3], [0.16, [-2.2, -3.4, 0]], [0.32, [1.2, 0.2, 0]], [0.5, [0.8, -2, 0]], [0.9, Z3]], t), s: paws(t, 5) }), 18),
    sit ? S('body', [[0, O3], [0.16, [1.06, 0.9, 1.06]], [0.3, [0.95, 1.08, 0.95]], [0.4, [1.05, 0.93, 1.05]], [0.9, O3]]) : null,
    sit ? pair('legFL', 'legFR', [[0, Z3], [0.16, [0, 0, -0.25]], [0.34, [0, 0, 1.0]], [0.5, [0, 0, 0.3]], [0.9, Z3]]) : null, sit ? pair('legBL', 'legBR', [[0, Z3], [0.16, Z3], [0.34, [0, 0, -0.45]], [0.52, Z3], [0.9, Z3]]) : null,
    R('neck', [[0, Z3], [0.16, [0, 0, 0.2]], [0.34, [0, 0, -0.3]], [0.5, [0, 0, -0.1]], [0.9, Z3]]), R('head', [[0, Z3], [0.16, [0, 0, -0.12]], [0.3, [0, 0, 0.24]], [0.37, [0, 0, -0.16]], [0.9, Z3]]),
    ears([[0, Z3], [0.16, [0, 0, 0.5]], [0.36, [0, 0, 0.75]], [0.6, [0, 0, 0.2]], [0.9, Z3]]), tailK([[0, Z3], [0.16, [0, 0, -0.3]], [0.36, [0, 0, 0.4]], [0.6, [0, 0.12, 0]], [0.9, Z3]]),
    wingsK([[0, Z3], [0.18, [0.55 * W, 0, 0]], [0.34, [-0.55 * W, 0.25, 0]], [0.55, [0.15, 0, 0]], [0.9, Z3]]), lids([[0, 0], [0.12, 0.35], [0.36, 0.35], [0.5, 0], [0.9, 0]]) ]));

  /* special: rears up with its wings thrown open, then comes down and lets it go at 0.40 s */
  const rear = (t) => { const f = at([[0, [0, 0]], [0.12, [0, 0]], [0.28, [3.2, 7]], [0.4, [1.6, 0]], [1.1, [0, 0]]], t); return { FL: f, FR: [f[0] * 0.7, f[1] * 0.85] }; };
  out.push(clip('special', 1.1, [
    P('rig', [[0, Z3], [0.28, [0, 0.05, -0.05]], [0.4, [0, 0.02, 0.14]], [0.7, [0, 0, 0.04]], [1.1, Z3]], true), R('rig', [[0, Z3], [0.1, [0.04, 0, 0]], [0.28, [-0.34, 0, 0]], [0.4, [0.1, 0, 0]], [0.6, [0.02, 0, 0]], [1.1, Z3]]),
    stand(1.1, (t) => ({ b: at([[0, Z3], [0.1, [-0.6, -1.6, 0]], [0.28, [-0.6, -0.2, 0]], [0.42, [1, -2.8, 0]], [0.7, [0.3, -0.8, 0]], [1.1, Z3]], t), s: rear(t) }), 22),
    sit ? pair('legFL', 'legFR', [[0, Z3], [0.28, [0, 0, 0.8]], [0.4, Z3], [1.1, Z3]]) : null, sit ? S('body', [[0, O3], [0.28, [0.97, 1.07, 0.97]], [0.42, [1.06, 0.93, 1.06]], [1.1, O3]]) : null,
    R('neck', [[0, Z3], [0.28, [0, 0, 0.28]], [0.42, [0, 0, -0.26]], [0.75, [0, 0, -0.06]], [1.1, Z3]]), R('head', [[0, Z3], [0.28, [0, 0, 0.2]], [0.42, [0, 0, 0.1]], [1.1, Z3]]),
    ears([[0, Z3], [0.26, [0.12, 0, -0.22]], [0.42, [0, 0, 0.5]], [0.7, [0, 0, 0.15]], [1.1, Z3]]), tailK([[0, Z3], [0.28, [0, 0, -0.34]], [0.45, [0, 0, 0.25]], [1.1, Z3]]),
    wingsK([[0, Z3], [0.27, [0.7 * W, -0.2, 0]], [0.42, [-0.6 * W, 0.3, 0]], [0.66, [0.2, 0, 0]], [1.1, Z3]]) ]));

  /* hurt: eyes screwed shut, head snapped away, ears flat; the heavy one throws it back onto its hocks */
  out.push(clip('hit', 0.55, [
    P('rig', [[0, Z3], [0.08, [0, 0, -0.13]], [0.55, Z3]], true), R('rig', [[0, Z3], [0.08, [-0.08, 0, 0.05]], [0.55, Z3]]), stand(0.55, (t) => ({ b: at([[0, Z3], [0.1, [-1.6, -2, 0.4]], [0.55, Z3]], t) }), 10),
    R('neck', [[0, Z3], [0.08, [0, 0.15, 0.22]], [0.55, Z3]]), R('head', [[0, Z3], [0.08, [0.2, 0.42, -0.2]], [0.3, [0.05, 0.1, -0.1]], [0.55, Z3]]), ears([[0, Z3], [0.08, [0, 0, 0.7]], [0.3, [0, 0, 0.4]], [0.55, Z3]]),
    tailK([[0, Z3], [0.1, [0, -0.2, 0.3]], [0.55, Z3]]), wingsK([[0, Z3], [0.1, [-0.35, 0.3, 0]], [0.55, Z3]]), lids([[0, 0], [0.05, 1], [0.3, 1], [0.4, 0], [0.55, 0]]) ]));
  out.push(clip('hitBig', 0.8, [
    P('rig', [[0, Z3], [0.1, [0, 0.08, -0.3]], [0.32, [0, 0, -0.2]], [0.8, Z3]], true), R('rig', [[0, Z3], [0.1, [-0.24, 0.28, 0.1]], [0.35, [-0.04, 0.06, 0]], [0.8, Z3]]), stand(0.8, (t) => ({ b: at([[0, Z3], [0.1, [-1.4, -0.6, 0.6]], [0.3, [-1.6, -4.4, 0.4]], [0.8, Z3]], t), s: { FL: at([[0, [0, 0]], [0.1, [2.6, 3.4]], [0.28, [1, 0]], [0.8, [0, 0]]], t), FR: at([[0, [0, 0]], [0.1, [2, 2.4]], [0.28, [0.6, 0]], [0.8, [0, 0]]], t) } }), 16),
    R('neck', [[0, Z3], [0.1, [0, 0.2, 0.4]], [0.32, [0, 0, -0.25]], [0.8, Z3]]), R('head', [[0, Z3], [0.1, [0.3, 0.5, 0]], [0.32, [0.1, 0.1, -0.2]], [0.8, Z3]]), ears([[0, Z3], [0.1, [0.1, 0, 0.85]], [0.5, [0, 0, 0.45]], [0.8, Z3]]),
    tailK([[0, Z3], [0.12, [0, -0.35, 0.4]], [0.8, Z3]]), wingsK([[0, Z3], [0.12, [0.5 * W, 0.2, 0]], [0.34, [-0.4 * W, 0.2, 0]], [0.8, Z3]]), lids([[0, 0], [0.06, 1], [0.5, 1], [0.6, 0], [0.8, 0]]) ]));

  /* heal: shuts its eyes, lifts its face, then shakes itself from the ears down to the tail */
  out.push(clip('heal', 0.9, [
    stand(0.9, (t) => ({ b: at([[0, Z3], [0.3, [-0.4, -0.7, 0]], [0.9, Z3]], t) }), 9), R('neck', [[0, Z3], [0.28, [0, 0, 0.14]], [0.9, Z3]]), R('head', [[0, Z3], [0.26, [0, 0, 0.2]], [0.42, [0.3, 0.1, 0]], [0.5, [-0.3, -0.1, 0]], [0.58, [0.24, 0.08, 0]], [0.66, [-0.14, -0.04, 0]], [0.9, Z3]]),
    ears([[0, Z3], [0.26, [0, 0, -0.1]], [0.44, [0.3, 0, 0.1]], [0.54, [-0.2, 0, 0.1]], [0.64, [0.14, 0, 0]], [0.9, Z3]]), tailK([[0, Z3], [0.42, [0, 0.16, 0]], [0.56, [0, -0.16, 0]], [0.9, Z3]]), wingsK([[0, Z3], [0.4, [0.25 * W, 0, 0]], [0.52, [-0.12, 0, 0]], [0.64, [0.12, 0, 0]], [0.9, Z3]]), lids([[0, 0], [0.18, 1], [0.6, 1], [0.76, 0], [0.9, 0]]) ]));
  /* guard: down on its elbows behind its wings, chin tucked, eyes narrowed */
  out.push(clip('guard', 0.7, [
    P('rig', [[0, Z3], [0.2, [0, 0, -0.05]], [0.5, [0, 0, -0.05]], [0.7, Z3]], true), stand(0.7, (t) => ({ b: at([[0, Z3], [0.2, [-1.2, -4.6, 0]], [0.5, [-1.2, -4.6, 0]], [0.7, Z3]], t) }), 14), sit ? S('body', [[0, O3], [0.2, [1.05, 0.9, 1.05]], [0.5, [1.05, 0.9, 1.05]], [0.7, O3]]) : null,
    R('neck', [[0, Z3], [0.2, [0, 0, -0.24]], [0.5, [0, 0, -0.24]], [0.7, Z3]]), R('head', [[0, Z3], [0.2, [0, 0, 0.1]], [0.5, [0, 0, 0.1]], [0.7, Z3]]), ears([[0, Z3], [0.2, [0, 0, 0.7]], [0.5, [0, 0, 0.7]], [0.7, Z3]]),
    tailK([[0, Z3], [0.2, [0, 0.3, 0]], [0.5, [0, 0.3, 0]], [0.7, Z3]]), wingsK([[0, Z3], [0.2, [-0.45 * W, -0.5, 0]], [0.5, [-0.45 * W, -0.5, 0]], [0.7, Z3]]), lids([[0, 0], [0.2, 0.5], [0.5, 0.5], [0.7, 0]]) ]));

  /* victory: Lumifern bounds twice and holds its head high; Umbrit settles its feet and calls to the moon */
  if (sly) out.push(clip('victory', 1.6, [
    stand(1.6, (t) => ({ b: at([[0, Z3], [0.2, [-0.4, -2.6, 0]], [0.45, [-1.4, -0.5, 0]], [1.1, [-1.4, -0.6, 0]], [1.35, [0.3, -0.8, 0]], [1.6, Z3]], t), s: { FR: at([[0, [0, 0]], [1.12, [0, 0]], [1.24, [1.8, 2.6]], [1.36, [0.4, 0]], [1.6, [0, 0]]], t) } }), 24),
    P('rig', [[0, Z3], [0.12, [0, -0.005, 0]], [0.24, [0, 0.09, 0]], [0.36, Z3], [1.6, Z3]], true), R('rig', [[0, Z3], [0.45, [-0.12, 0, 0]], [1.1, [-0.12, 0, 0]], [1.35, Z3], [1.6, Z3]]),
    R('neck', [[0, Z3], [0.2, [0, 0, -0.2]], [0.5, [0, 0, 0.42]], [1.08, [0, 0, 0.38]], [1.35, [0, 0, -0.05]], [1.6, Z3]]), R('head', [[0, Z3], [0.2, [0, 0, -0.1]], [0.5, [0, 0, 0.62 + (cfg.headUp || 0)]], [0.7, [0.04, 0.05, 0.56 + (cfg.headUp || 0)]], [0.9, [-0.04, -0.05, 0.62 + (cfg.headUp || 0)]], [1.08, [0, 0, 0.54]], [1.35, [0, 0, 0]], [1.6, Z3]]),
    ears([[0, Z3], [0.5, [0, 0, 0.55]], [1.08, [0, 0, 0.55]], [1.3, [0, 0, -0.08]], [1.6, Z3]]), tailK([[0, Z3], [0.3, [0, 0.2, -0.1]], [0.6, [0, -0.24, -0.1]], [0.9, [0, 0.24, -0.1]], [1.2, [0, -0.16, 0]], [1.6, Z3]]),
    wingsK([[0, Z3], [0.45, [0.5, -0.15, 0]], [0.8, [0.36, -0.1, 0]], [1.08, [0.5, -0.15, 0]], [1.32, [-0.2, 0.1, 0]], [1.6, Z3]]), lids([[0, 0], [0.42, 0.9], [1.05, 0.9], [1.2, 0], [1.6, 0]]) ]));
  else { const hop = (t) => { const f = (a, b) => (t > a && t < b ? sin((t - a) / (b - a) * PI) : 0); return f(0.12, 0.42) * 0.8 + f(0.56, 0.9); };
    out.push(clip('victory', 1.6, [
      P('rig', wave(1.6, 32, (p) => [0, 0.2 * hop(p * 1.6), 0]), true), R('rig', [[0, Z3], [0.12, [0.04, 0, 0]], [0.26, [-0.16, 0, 0]], [0.42, [0.05, 0, 0]], [0.56, [0.03, 0, 0]], [0.72, [-0.2, 0.5, 0]], [0.9, [0.04, 0.55, 0]], [1.12, [0, 0.5, 0]], [1.4, Z3], [1.6, Z3]]),
      stand(1.6, (t) => { const h = hop(t); return { b: [0, at([[0, 0], [0.1, -2.8], [0.2, 0], [0.38, 0], [0.48, -3.2], [0.62, 0], [0.86, 0], [0.96, -2.8], [1.2, 0], [1.6, 0]], t), 0], s: { FL: [2.4 * h, 4.4 * h], FR: [1.6 * h, 5 * h], BL: [-3 * h, 0.8 * h], BR: [-2.4 * h, 0.8 * h] } }; }, 32),
      sit ? S('body', [[0, O3], [0.08, [1.06, 0.9, 1.06]], [0.24, [0.95, 1.07, 0.95]], [0.46, [1.07, 0.89, 1.07]], [0.7, [0.95, 1.08, 0.95]], [0.94, [1.06, 0.91, 1.06]], [1.15, O3], [1.6, O3]]) : null, sit ? pair('legFL', 'legFR', wave(1.6, 32, (p) => [0, 0, 0.7 * hop(p * 1.6)])) : null, sit ? pair('legBL', 'legBR', wave(1.6, 32, (p) => [0, 0, -0.5 * hop(p * 1.6)])) : null,
      R('neck', [[0, Z3], [0.26, [0, 0, 0.12]], [0.48, [0, 0, -0.12]], [0.72, [0, 0, 0.14]], [0.96, [0, 0, -0.08]], [1.15, [0, 0, 0.16]], [1.4, [0, 0, 0.12]], [1.6, Z3]]), R('head', [[0, Z3], [0.96, [0, 0, 0.06]], [1.15, [0.14, 0, 0.14]], [1.4, [0.12, 0, 0.1]], [1.6, Z3]]),
      ears([[0, Z3], [0.2, [0, 0, 0.5]], [0.42, [0, 0, -0.3]], [0.66, [0, 0, 0.6]], [0.92, [0, 0, -0.34]], [1.12, [0.05, 0, 0.06]], [1.6, Z3]], [[0, Z3], [0.26, [0, 0, 0.5]], [0.48, [0, 0, -0.4]], [0.72, [0, 0, 0.6]], [0.98, [0, 0, -0.42]], [1.2, [0, 0, 0.1]], [1.6, Z3]]),
      tailK([[0, Z3], [0.24, [0, 0.2, 0.2]], [0.46, [0, -0.2, -0.15]], [0.72, [0, 0.2, 0.22]], [0.96, [0, -0.15, -0.16]], [1.6, Z3]]), wingsW(1.6, 48, (p) => { const e = Math.max(0, sin(clamp(p * 1.35) * PI)); return [0.5 * W * e * sin(p * TAU * (big ? 4 : 6)), 0, 0]; }), lids([[0, 0], [1.05, 0], [1.15, 0.75], [1.42, 0.75], [1.52, 0], [1.6, 0]]) ])); }

  /* defeat: the legs go, one end after the other; it lies down on its side of the ground, wings and ears fallen */
  out.push(clip('defeat', 1.2, [
    R('rig', [[0, Z3], [0.4, [0.05, 0, 0.02]], [1.2, [0.02, 0.1, 0.12]]]), P('rig', [[0, Z3], [0.3, [0, 0, -0.05]], [1.2, [0, sit ? -0.03 : -0.02, -0.02]]], true),
    stand(1.2, (t) => ({ b: at([[0, Z3], [0.25, [-0.8, -1.6, 0]], [0.6, [-0.4, -7, 0.4]], [0.85, [0, -cfg.fall, 0.6]], [0.95, [0, -cfg.fall + 0.5, 0.6]], [1.1, [0, -cfg.fall, 0.6]], [1.2, [0, -cfg.fall, 0.6]]], t), s: { FL: at([[0, [0, 0]], [0.5, [1, 0.4]], [0.85, [4.5, 0]], [1.2, [4.5, 0]]], t), FR: at([[0, [0, 0]], [0.6, [1, 0.3]], [0.9, [3, 0]], [1.2, [3, 0]]], t), BL: at([[0, [0, 0]], [0.8, [2.4, 0]], [1.2, [2.4, 0]]], t), BR: at([[0, [0, 0]], [0.8, [1.8, 0]], [1.2, [1.8, 0]]], t) } }), 24),
    sit ? S('body', [[0, O3], [0.3, [0.98, 1.03, 0.98]], [1.2, [1.06, 0.82, 1.06]]]) : null,
    R('neck', [[0, Z3], [0.3, [0, 0, 0.12]], [0.95, [0, 0.15, sit ? -0.5 : -0.85]], [1.2, [0, 0.15, sit ? -0.46 : -0.8]]]), R('head', [[0, Z3], [0.3, [0, 0, 0.08]], [1.0, [0.12, 0.1, cfg.chin]], [1.2, [0.16, 0.1, cfg.chin]]]),
    ears([[0, Z3], [0.5, [0, 0, 0.3]], [1.0, [0.45, 0, 0.75]], [1.2, [0.5, 0, 0.7]]]), tailK([[0, Z3], [0.7, [0, 0.1, 0.2]], [1.2, [0, 0.16, 0.12]]]), wingsK([[0, Z3], [0.4, [0.2, 0, 0]], [1.0, [-0.75 * W, 0.4, 0]], [1.2, [-0.7 * W, 0.4, 0]]]), lids([[0, 0], [0.3, 0.4], [0.9, 1], [1.2, 1]]) ]));

  /* move: a trot, diagonal pairs of legs; the sitting kit hops like the young rabbit it is */
  { const D = 0.8, env = (p) => ease(Math.min(p, 1 - p) * 7), step = (p) => { p = (p % 1 + 1) % 1; return p < 0.5 ? [4 - 16 * p, 0] : [-4 + 16 * (p - 0.5), 3.6 * sin((p - 0.5) * TAU)]; };
    out.push(clip('move', D, [
      sit ? P('rig', wave(D, 12, (p) => [0, 0.12 * Math.abs(sin(p * TAU)), 0]), true) : P('rig', wave(D, 12, (p) => [0, 0.012 * (1 - cos(p * TAU * 2)), 0]), true),
      stand(D, (t) => { const p = t / D, e = env(p), a = step(p * 1 + 0.25).map((v) => v * e), b = step(p * 1 + 0.75).map((v) => v * e); return { b: [0, -0.7 * e, 0], s: { FL: a, BR: a, FR: b, BL: b } }; }, 24),
      sit ? S('body', wave(D, 12, (p) => [1 + 0.05 * sin(p * TAU * 2) * -1, 1 + 0.05 * sin(p * TAU * 2), 1])) : null,
      R('neck', wave(D, 12, (p) => [0, 0, 0.05 * sin(p * TAU * 2)])), ears(wave(D, 12, (p) => [0, 0, 0.12 * (1 - cos(p * TAU * 2))])), tail(D, 12, (p, i) => [0, 0.08 * sin(p * TAU), 0.06 * sin(p * TAU * 2)], 0), wingsW(D, 24, (p) => [0.3 * W * sin(p * TAU * 2), 0, 0]) ].map(rest))); }
  return out;

  // waves with a phase lag do not start at zero; take their starting pose out, so every clip begins and ends at rest
  function rest(t) { if (Array.isArray(t)) return t.map(rest); if (!t || !/\.quaternion$/.test(t.name)) return t; const n = k.n[t.name.split('.')[0]], v = t.values, Q = n.quaternion.clone().set(v[0], v[1], v[2], v[3]); if (Q.angleTo(n.quaternion) < 1e-5) return t;
    const inv = n.quaternion.clone().multiply(Q.clone().invert()), q = Q.clone(); for (let i = 0; i < v.length; i += 4) { q.set(v[i], v[i + 1], v[i + 2], v[i + 3]).premultiply(inv); v[i] = q.x; v[i + 1] = q.y; v[i + 2] = q.z; v[i + 3] = q.w; } return t; }
}

/* ---------------------------------------------------------------- the two starter lines */
export const BEASTS = {
  lumifern:   { stage: 1, temper: 'proud', idle: 3.6, look: 0.34, fall: 0, chin: 0.2 },
  solarbloom: { stage: 2, temper: 'proud', idle: 4.0, look: 0.3, wings: 'gauze', fall: 11.5, chin: 0.45 },
  aurelith:   { stage: 3, temper: 'proud', idle: 4.8, look: 0.24, wings: 'gauze', fall: 12.5, chin: 0.45, blink: 6.4 },
  umbrit:     { stage: 1, temper: 'sly', idle: 3.6, look: 0.3, fall: 5.2, chin: 0.22, headUp: 0.1, dip: 0.12 },
  duskmantle: { stage: 2, temper: 'sly', idle: 4.0, look: 0.34, wings: 'bat', fall: 11.5, chin: 0.45 },
  eclipsar:   { stage: 3, temper: 'sly', idle: 4.8, look: 0.28, wings: 'bat', fall: 12.5, chin: 0.45, blink: 6.4 },
};
// (the older prototype sculpts behind the developer switch keep the clips they had)
Object.keys(BEASTS).forEach((id) => { const was = CLIP_HOOKS[id]; CLIP_HOOKS[id] = (root, profile, base, m) => (m && m.ao && m.pivots ? beastClips(root, m, BEASTS[id]) : was ? was(root, profile, base, m) : base); });
// the viewer opens on the approved sheet's three-quarter view
Object.assign(VIEW_YAW, { lumifern: -0.85, solarbloom: -0.95, aurelith: -0.7, umbrit: -0.95, duskmantle: -0.95, eclipsar: -0.75 });
Object.assign(LIVING, {
  lumifern: { rate: 0.8, base: 0.94, amp: 0.08, ground: null }, solarbloom: { rate: 0.8, base: 0.86, amp: 0.14, ground: null }, aurelith: { rate: 0.7, base: 0.84, amp: 0.18, ground: null },
  umbrit: { rate: 0.9, base: 0.92, amp: 0.1, ground: 'pool', col: '#1a1030' }, duskmantle: { rate: 0.8, base: 0.9, amp: 0.12, ground: 'pool', col: '#1a1030' }, eclipsar: { rate: 0.7, base: 0.88, amp: 0.16, ground: 'pool', col: '#1a1030' },
});
