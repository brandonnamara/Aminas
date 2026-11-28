/* Aminas — Phase 21A: the Starlight decorations (voxel models for the island). Six decor buildings bought as designs in
   the Starlight shop (src/mastery21a.js): moonstone, brass, amethyst and the Keepers' gold and violet, in the Celestial
   Crown's family so they sit well on all four islands. 8 voxels per cell; x and z centred on 0; ground at y = 0.
   Each model is built once per rotation and cached (voxbuild.js), then baked into the island's merged meshes like every
   decoration: no lights, no transparency, no particles, no per-frame work. Glow voxels go to the shared glow mesh. */
import { B } from '../voxbuild.js';

const MOON = ['#e8e4fb', '#dcd6f4', '#f0ecff', '#d4cdf0'], MOOND = ['#bdb5e4', '#b0a8da', '#c6bfea'];
const BRASS = ['#c8a050', '#b8903f', '#d6b062'], BRASSD = ['#8a6a30', '#7a5c28'], GOLD = ['#ffd86b', '#ffe9a0'];
const AM = ['#a98cf0', '#8a6ad8', '#c9b8ff'], VIOLET = ['#8a6ad8', '#7a5ad8', '#9a7ae8'], LENS = ['#9fd8e8', '#b8e6f0', '#c8f0ff'];

// a slim brass lamp with a caged star (1 × 1)
B.sl_starlamp = (m) => {
  m.box(-2, 0, -2, 2, 1, 2, MOOND); m.box(-1, 1, -1, 1, 2, 1, MOON);
  m.box(0, 2, 0, 1, 14, 1, BRASS); m.box(-1, 14, -1, 2, 15, 2, BRASSD);
  // the cage: four brass bars round a glowing star
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => m.box(x, 15, z, x + 1, 19, z + 1, BRASS));
  m.glow(0, 16, 0, 1, 18, 1, GOLD[1]); m.put(0, 17, -1, GOLD[0], true); m.put(0, 17, 1, GOLD[0], true); m.put(-1, 17, 0, GOLD[0], true); m.put(1, 17, 0, GOLD[0], true);
  m.box(-1, 19, -1, 2, 20, 2, BRASS); m.put(0, 20, 0, BRASSD[0]);
};
// amethyst crystals in a moonstone ring (1 × 1)
B.sl_crystals = (m) => {
  m.disc(0, 0, 3.4, 0, 2, MOON); m.disc(0, 0, 2.5, 1, 2, '#4a3a6a');
  [[-1, -1, 6], [1, -1, 4], [-1, 1, 3], [1, 1, 5], [0, 0, 8]].forEach(([x, z, h], i) => {
    for (let y = 2; y < 2 + h; y++) m.put(x, y, z, y === 1 + h ? '#f0e8ff' : AM[(y + i) % 3], y >= h ? true : undefined); });
};
// a moonstone bench on brass feet (2 × 1)
B.sl_moonbench = (m) => {
  const W = m.W / 2;
  m.box(-W + 2, 0, -1, -W + 3, 3, 1, BRASS); m.box(W - 3, 0, -1, W - 2, 3, 1, BRASS);
  m.box(-W + 1, 3, -2, W - 1, 4, 2, MOON); m.box(-W + 1, 4, -2, W - 1, 7, -1, MOOND); m.box(-W + 1, 7, -2, W - 1, 8, -1, BRASS);
  m.put(0, 5, -2, AM[1], true);
};
// the Keepers' banner: one pole, two halves, gold and violet (1 × 1)
B.sl_banner = (m) => {
  m.box(-2, 0, -2, 2, 1, 2, MOOND); m.box(0, 1, 0, 1, 22, 1, BRASS); m.put(0, 22, 0, GOLD[0], true);
  m.box(1, 19, 0, 7, 20, 1, BRASSD);
  m.box(1, 10, 0, 4, 19, 1, GOLD); m.box(4, 10, 0, 7, 19, 1, VIOLET);
  m.put(2, 9, 0, GOLD[0]); m.put(5, 9, 0, VIOLET[1]); m.put(4, 14, 0, '#f0ecff');
};
// a brass arch holding a round lens (2 × 1)
B.sl_lensarch = (m) => {
  const W = m.W / 2;
  [-W + 2, W - 3].forEach((x) => { m.box(x - 1, 0, -1, x + 2, 1, 2, MOOND); m.box(x, 1, 0, x + 1, 15, 1, BRASS); });
  m.box(-W + 2, 15, 0, W - 2, 16, 1, BRASSD);
  // the lens: a ring of brass with glass inside, facing +z
  for (let a = 0; a < 20; a++) { const t = (a / 20) * Math.PI * 2; m.put(Math.round(Math.cos(t) * 4), 9 + Math.round(Math.sin(t) * 4), 0, BRASS); }
  for (let y = 6; y <= 12; y++) for (let x = -3; x <= 3; x++) if ((x * x + (y - 9) * (y - 9)) <= 9) m.put(x, y, 0, LENS[(x + y + 9) % 3]);
  m.put(-1, 10, 0, '#ffffff', true);
};
// a little orrery on a moonstone plinth: a gold sun and three planets on still arms (2 × 2)
B.sl_orrery = (m) => {
  m.box(-5, 0, -5, 5, 2, 5, MOOND); m.box(-4, 2, -4, 4, 4, 4, MOON); m.box(-4, 4, -4, 4, 5, 4, BRASS);
  m.box(0, 5, 0, 1, 13, 1, BRASS); m.ball(0.5, 14.5, 0.5, 1.8, 1.8, 1.8, GOLD, true);
  [[5, 0, '#c9b8ff'], [-3, 4, '#8fe6d6'], [1, -6, '#ff9ee0']].forEach(([x, z, c]) => {
    const n = Math.max(Math.abs(x), Math.abs(z)); for (let i = 1; i < n; i++) m.put(Math.round((x * i) / n), 13, Math.round((z * i) / n), BRASSD[0]);
    m.box(x, 12, z, x + 1, 14, z + 1, c); });
};
