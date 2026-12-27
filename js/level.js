// The test yard: one house, one shed, a fence with holes in it. Built from boxes that also stop bullets and feet.
import { Geo, M, hex, shade } from './geo.js';
import { seeded, clamp, lerp } from './math.js';
import { rigBoxes } from './boom.js';
import { ROAD, SHED, ground, warehouse } from './town.js';
import { DOORS } from './doors.js';

export const YARD = 24, EDGE = { x0: ROAD.x0 - 5, x1: ROAD.x1 + 5, z0: ROAD.z0 - 5, z1: ROAD.z1 + 5 }, START = { x: 0, z: 15, yaw: 0 };
export const HOUSE = { x0: -7, x1: 7, z0: -14, z1: -4, h: 2.75 };
export const LAMPS = [ // x, y, z, reach, then a color. The four that matter most from where you stand are drawn
  [-3.4, 2.35, -6.4, 7.5, 0.62, 0.36, 0.17], [4.2, 2.35, -6.6, 6.5, 0.6, 0.44, 0.27], [0, 2.5, -2.7, 6, 0.7, 0.36, 0.14], [15.5, 2.2, -8.0, 7.5, 0.5, 0.7, 0.58],
  ...[[37, -2], [48, -2], [37.2, -13], [49, -11.5], [57.5, -13]].map(([x, z]) => [x, 4, z, 14, 0.95, 1.05, 1.1]), [58, 2.35, -2, 7, 0.6, 0.6, 0.5], ...[[24.5, 21], [66.9, 21], [34.6, 7.5], [-23.1, 23.2]].map(([x, z]) => [x, 4.7, z, 12, 0.8, 0.6, 0.32])];
export const GATES = [[13, 37], [-20, 37], [30, 37], [43, 37], [70, 37], [-38, 2], [-38, -20], [-38, 22], [-9, -38], [20, -38], [45, -38], [66, -38], [83, -1], [83, -20], [83, 20]]; // where they come from, outside the road
export const PICKUPS = [ // what lies where
  { id: 'shotgun', what: 'gun', x: 4.6, y: 0.8, z: -6.4, turn: 0.5 }, { id: 'rifle', what: 'gun', x: 16.6, y: 0.93, z: -11.4, turn: 1.3 },
  { id: 'nades1', what: 'crate', x: -2.6, y: 0.33, z: -2.9, turn: 0.2 }, { id: 'nades2', what: 'crate', x: 14.4, y: 0.02, z: -11.6, turn: 0.9 },
  { id: 'magnum', what: 'gun', x: -5.0, y: 0.52, z: -11.7, turn: 0.4 }, { id: 'fifty', what: 'gun', x: -14.0, y: 0.78, z: 6.6, turn: 0.7 }, { id: 'smg', what: 'gun', x: 8.5, y: 1.02, z: -1, turn: 0.9 },
  { id: 'bat', what: 'gun', x: 2.5, y: 0.2, z: -2.8, turn: 0.4 }, { id: 'axe', what: 'gun', x: -10.3, y: 0.1, z: -7.7, turn: 1.2 }, { id: 'crowbar', what: 'gun', x: 56.4, y: 0.98, z: -19.2, turn: 0.5 },
  ...[[-9.2, -7], [18.9, -10.2], [-11, 9.5], [48.4, -7.6], [59, -10.2], [31.6, 5.6]].map(([x, z], i) => ({ id: 'wood' + (i + 1), what: 'wood', x, y: 0.02, z, turn: i * 0.9 + 0.2 })),
  { id: 'ammo4', what: 'ammo', x: 58.2, y: 0.96, z: -19.2, turn: 0.3 }, { id: 'ammo5', what: 'ammo', x: 43.6, y: 0.03, z: -0.2, turn: 0.8 }, { id: 'nades3', what: 'crate', x: 60.6, y: 0.03, z: -5.2, turn: 0.4 },
  { id: 'ammo1', what: 'ammo', x: 2.0, y: 0.93, z: -8.55, turn: 0.1 }, { id: 'ammo2', what: 'ammo', x: -5.6, y: 0.5, z: -12.4, turn: 0.4 }, { id: 'ammo3', what: 'ammo', x: -14.5, y: 0.78, z: 7, turn: 1.1 }];

export function buildLevel() {
  let g = new Geo(); const more = [], far = new Geo(), blades = new Geo(), solids = [], only = [], R = seeded(8310);
  // a solid thing: what you see and what you bump into are the same box
  const block = (x0, y0, z0, x1, y1, z1, c, m = 0, t = 0) => { g.box(x0, y0, z0, x1, y1, z1, c, m, t); solids.push([x0, y0, z0, x1, y1, z1]); };
  const ghost = (x0, y0, z0, x1, y1, z1) => solids.push([x0, y0, z0, x1, y1, z1]);
  // --- the ground ---
  const lawn = hex(0x57603a), path = hex(0x6e604c), road = hex(0x4a4b50);
  ground(g, R, { lawn, road, lot: hex(0x6b6a66) });
  const strip = (x0, z0, x1, z1, c, m) => g.quad([x0, 0.015, z1], [x1, 0.015, z1], [x1, 0.015, z0], [x0, 0.015, z0], c, m);
  strip(-0.9, -1.6, 0.9, 18, path, M.dirt); strip(10.6, -4, 15.4, 24, shade(path, 0.85), M.dirt); strip(0.9, 6, 10.6, 7.6, path, M.dirt);
  // --- the house: walls with real openings, so you can shoot out of a window ---
  const H = HOUSE, S = hex(0x9fb0a8), P = hex(0xb9a583), P2 = hex(0x8fa08c), trim = hex(0xe6dcc4), T = 0.2;
  const wall = (ax, at, from, to, holes, out, inn, high = H.h) => { // ax 'x': runs along x at z = at. holes: [from, to, bottom, top]
    const piece = (a, b, y0, y1) => { if (b - a < 0.02 || y1 - y0 < 0.02) return; const h = T / 2, outer = out, inner = inn; if (ax === 'x') { g.quad([a, y0, at + h], [b, y0, at + h], [b, y1, at + h], [a, y1, at + h], outer[0], outer[1]); g.quad([b, y0, at - h], [a, y0, at - h], [a, y1, at - h], [b, y1, at - h], inner[0], inner[1]); edges(a, y0, at - h, b, y1, at + h); } else { g.quad([at + h, y0, b], [at + h, y0, a], [at + h, y1, a], [at + h, y1, b], outer[0], outer[1]); g.quad([at - h, y0, a], [at - h, y0, b], [at - h, y1, b], [at - h, y1, a], inner[0], inner[1]); edges(at - h, y0, a, at + h, y1, b); } };
    const edges = (x0, y0, z0, x1, y1, z1) => { solids.push([x0, y0, z0, x1, y1, z1]); g.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], trim, 0); g.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], trim, 0); if (ax === 'x') { g.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], trim, 0); g.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], trim, 0); } else { g.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], trim, 0); g.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], trim, 0); } };
    let q = from; for (const [a, b, lo, hi] of holes) { piece(q, a, 0, high); piece(a, b, 0, lo); piece(a, b, hi, high); q = b; const w = 0.07, d = T / 2 + 0.03, bar = (p, r, y0, y1) => ax === 'x' ? g.box(p, y0, at - d, r, y1, at + d, trim, 0) : g.box(at - d, y0, p, at + d, y1, r, trim, 0); bar(a - w, a, Math.max(0, lo - w), hi + w); bar(b, b + w, Math.max(0, lo - w), hi + w); bar(a, b, hi, hi + w); if (lo > 0) { bar(a, b, lo - w, lo); bar((a + b) / 2 - 0.02, (a + b) / 2 + 0.02, lo, hi); } } piece(q, to, 0, high);
  };
  const sid = [S, M.siding], pl = [P, M.plaster], pg = [P2, M.plaster], win = (a, b) => [a, b, 0.95, 2.05], door = (a, b) => [a, b, 0, 2.15];
  wall('x', H.z1, H.x0, H.x1, [win(-5.4, -3.2), door(-0.65, 0.65), win(3.2, 5.4)], sid, pl); wall('x', H.z0, H.x0, H.x1, [win(-5, -3.2), door(3.2, 4.5)], pg, sid);
  wall('z', H.x1, H.z0, H.z1, [win(-11.8, -10.2), win(-7.6, -5.8)], sid, pl); wall('z', H.x0, H.z0, H.z1, [win(-12.4, -10.6), win(-7.2, -5.4)], pl, sid);
  wall('x', -9, H.x0, H.x1, [door(-3.3, -2)], pl, pg); wall('z', 1.2, -9, H.z1, [door(-7.3, -5.9)], pg, pl); wall('z', 0.4, H.z0, -9, [door(-11.6, -10.3)], pg, pg);
  g.quad([H.x0, 0.03, H.z1], [H.x1, 0.03, H.z1], [H.x1, 0.03, H.z0], [H.x0, 0.03, H.z0], hex(0x7b5535), M.floor); g.quad([H.x0, H.h, H.z0], [H.x1, H.h, H.z0], [H.x1, H.h, H.z1], [H.x0, H.h, H.z1], hex(0xb8b09c), M.plaster);
  const roof = hex(0x4b3a3c), e = 0.55, ry = H.h + 2.3, mz = (H.z0 + H.z1) / 2; // the roof
  g.quad([H.x0 - e, H.h - 0.12, H.z1 + e], [H.x1 + e, H.h - 0.12, H.z1 + e], [H.x1 + e, ry, mz], [H.x0 - e, ry, mz], roof, M.shingle); g.quad([H.x1 + e, H.h - 0.12, H.z0 - e], [H.x0 - e, H.h - 0.12, H.z0 - e], [H.x0 - e, ry, mz], [H.x1 + e, ry, mz], roof, M.shingle);
  g.quad([H.x1 + e, H.h - 0.2, H.z1 + e], [H.x0 - e, H.h - 0.2, H.z1 + e], [H.x0 - e, H.h - 0.2, H.z0 - e], [H.x1 + e, H.h - 0.2, H.z0 - e], trim, 0); g.box(H.x0 - e, H.h - 0.22, H.z1 + e - 0.02, H.x1 + e, H.h - 0.06, H.z1 + e + 0.05, trim); g.box(H.x0 - e, H.h - 0.22, H.z0 - e - 0.05, H.x1 + e, H.h - 0.06, H.z0 - e + 0.02, trim);
  g.tri([H.x1 + 0.1, H.h - 0.1, H.z1], [H.x1 + 0.1, H.h - 0.1, H.z0], [H.x1 + 0.1, ry - 0.15, mz], S, M.siding); g.tri([H.x0 - 0.1, H.h - 0.1, H.z0], [H.x0 - 0.1, H.h - 0.1, H.z1], [H.x0 - 0.1, ry - 0.15, mz], S, M.siding); solids.push([H.x0 - e, H.h - 0.1, H.z0 - e, H.x1 + e, H.h + 1.2, H.z1 + e]);
  block(4.9, H.h, -10.6, 5.9, ry + 1, -9.7, hex(0x8a4a3a), M.plaster); g.box(4.8, ry + 1, -10.7, 6, ry + 1.15, -9.6, hex(0x6a3a30), 0);
  // the porch
  const deck = hex(0x8a7358); g.box(-3.4, 0, -3.9, 3.4, 0.14, -1.6, deck, M.floor); g.box(-1.1, 0, -1.6, 1.1, 0.07, -1.2, deck, M.floor); for (const x of [-3.25, -1.2, 1.2, 3.25]) block(x - 0.07, 0, -1.8, x + 0.07, 2.5, -1.66, trim, 0); g.quad([-3.7, 2.42, -1.35], [3.7, 2.42, -1.35], [3.7, 2.86, -4], [-3.7, 2.86, -4], roof, M.shingle); g.quad([3.7, 2.38, -1.35], [-3.7, 2.38, -1.35], [-3.7, 2.8, -4], [3.7, 2.8, -4], trim, 0); g.box(-3.7, 2.34, -1.42, 3.7, 2.46, -1.3, trim, 0);
  for (const [a, b] of [[-3.25, -1.2], [1.2, 3.25]]) { g.box(a, 0.86, -1.78, b, 0.93, -1.68, trim); for (let x = a + 0.2; x < b - 0.1; x += 0.22) g.box(x, 0.14, -1.75, x + 0.05, 0.86, -1.71, trim); ghost(a, 0, -1.8, b, 0.93, -1.66); }
  g.box(-0.06, 2.42, -2.76, 0.06, 2.52, -2.64, hex(0xffc67a), M.glow); block(-3.1, 0.14, -3.2, -2.1, 0.32, -2.6, hex(0x6b5334), M.floor);
  // the door that used to be on its hinges
  { const d = new Geo(); d.box(-0.62, 0, -0.03, 0.62, 2.1, 0.03, hex(0x7a3530), M.floor); d.box(0.45, 1, 0.03, 0.53, 1.08, 0.09, hex(0xc49a3a), M.metal); g.add(d, 0.72, 0.03, -4.72, 1.35); ghost(0.6, 0, -5.3, 0.95, 2.1, -4.1); }
  // --- inside ---
  const couch = hex(0x6a4a5a), wood = hex(0x6b4a2e), white = hex(0xd8d4c8);
  block(-6.6, 0, -8.6, -4.2, 0.45, -7.7, couch, M.cloth, 0.03); block(-6.6, 0.45, -8.8, -4.2, 0.95, -8.45, shade(couch, 0.9), M.cloth, 0.05); for (const x of [-6.8, -4.3]) g.box(x, 0, -8.7, x + 0.22, 0.66, -7.7, shade(couch, 0.8), M.cloth, 0.05); g.box(-6.3, 0.45, -8.5, -5.8, 0.85, -8.2, hex(0xb8863a), M.cloth, 0.15);
  block(-6.2, 0, -4.9, -4.8, 0.5, -4.35, wood, M.floor); g.box(-5.95, 0.5, -4.8, -5.05, 1.12, -4.45, hex(0x202024), 0, 0.04); g.box(-5.88, 0.56, -4.82, -5.12, 1.05, -4.8, hex(0x9ab8c8), M.glow); // the TV is still on
  g.quad([-5.6, 0.045, -5.4], [-2.4, 0.045, -5.4], [-2.4, 0.045, -7.4], [-5.6, 0.045, -7.4], hex(0x7a3a34), M.cloth); block(-4.6, 0, -6.7, -3.4, 0.4, -6.1, wood, M.floor); g.rod('y', 0.4, 0.5, -3.8, -6.3, 0.04, white);
  block(3.6, 0.74, -7, 5.6, 0.8, -5.9, wood, M.floor); for (const [x, z] of [[3.7, -6.9], [5.5, -6.9], [3.7, -6], [5.5, -6]]) g.box(x - 0.04, 0, z - 0.04, x + 0.04, 0.74, z + 0.04, wood); ghost(3.7, 0, -6.9, 5.5, 0.8, -6); // the kitchen table
  block(1.35, 0, -8.88, 5.2, 0.9, -8.3, white, M.plaster); g.box(1.33, 0.9, -8.9, 5.22, 0.94, -8.26, hex(0x4a4a50), M.metal); block(5.6, 0, -8.88, 6.4, 1.8, -8.2, hex(0xc8ccc8), M.metal, 0.01); g.box(5.62, 1.1, -8.2, 6.38, 1.12, -8.18, hex(0x555a58)); g.box(1.35, 1.6, -8.88, 5.2, 2.3, -8.55, white, M.plaster); solids.push([1.35, 1.6, -8.88, 5.2, 2.3, -8.55]);
  { const c = new Geo(); c.box(-0.2, 0.42, -0.2, 0.2, 0.46, 0.2, wood); c.box(-0.2, 0.46, 0.16, 0.2, 0.95, 0.2, wood); for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) c.box(x - 0.02, 0, z - 0.02, x + 0.02, 0.42, z + 0.02, wood); g.add(c, 4.2, 0, -5.4, 0.3); g.add(c, 6.1, 0, -6.6, 1.9); { const k = new Geo(); k.box(-0.2, 0, -0.95, 0.2, 0.42, 0, wood); g.add(c, 2.4, 0.2, -4.6, 2.2); } }
  block(-6.7, 0, -13.7, -4.6, 0.5, -11.4, hex(0x5a6a80), M.cloth, 0.03); block(-6.75, 0, -13.85, -4.55, 1.1, -13.7, wood, M.floor); g.box(-6.4, 0.5, -13.6, -5.8, 0.66, -13.2, white, M.cloth, 0.2); g.box(-5.6, 0.5, -13.6, -5, 0.66, -13.2, white, M.cloth, 0.2); block(-1.2, 0, -13.85, 0.2, 2, -13.4, wood, M.floor); for (let y = 0.35; y < 1.9; y += 0.4) for (let x = -1.1; x < 0; x += 0.09) g.box(x, y, -13.42, x + 0.06, y + 0.2 + R() * 0.1, -13.36, hex([0x8a3a30, 0x3a5a6a, 0xb8963a, 0x4a6a40, 0x70506a][R() * 5 | 0]), 0);
  block(5.6, 0, -13.7, 6.8, 0.85, -12.9, hex(0xd8dcdc), M.metal, 0.02); g.rod('y', 0.85, 0.88, 6.2, -13.3, 0.25, hex(0x30343a), M.metal, 10); // the washer
  for (const [x, z] of [[-3.4, -6.4], [4.2, -6.6]]) { g.box(x - 0.01, 2.5, z - 0.01, x + 0.01, H.h, z + 0.01, hex(0x303030)); g.ball(x, 2.42, z, 0.13, 0.1, 0.13, hex(0xffd09a), M.glow, 8, 5); }
  // --- the shed ---
  const W = hex(0x8a5a48), sx0 = 13, sx1 = 18, sz0 = -13, sz1 = -8.4, sh = 2.4, thick = 0.12; const slab = (x0, z0, x1, z1, y0 = 0, y1 = sh) => block(x0, y0, z0, x1, y1, z1, W, M.siding);
  slab(sx0, sz0, sx1, sz0 + thick); slab(sx0, sz0, sx0 + thick, sz1); slab(sx1 - thick, sz0, sx1, sz1); slab(sx0, sz1 - thick, 14.5, sz1); slab(16.5, sz1 - thick, sx1, sz1); g.box(14.5, 2.1, sz1 - thick, 16.5, sh, sz1, W, M.siding); g.quad([sx0 - 0.3, 2.3, sz1 + 0.4], [sx1 + 0.3, 2.3, sz1 + 0.4], [sx1 + 0.3, 2.95, sz0 - 0.3], [sx0 - 0.3, 2.95, sz0 - 0.3], hex(0x5a5f64), M.metal); g.quad([sx1 + 0.3, 2.26, sz1 + 0.4], [sx0 - 0.3, 2.26, sz1 + 0.4], [sx0 - 0.3, 2.9, sz0 - 0.3], [sx1 + 0.3, 2.9, sz0 - 0.3], hex(0x4a4038), M.floor);
  for (const [a, b] of [[sx0, sx0 + 0.01], [sx1 - 0.01, sx1]]) g.quad(...(a === sx0 ? [[a, sh, sz0], [a, sh, sz1], [a, 2.42, sz1], [a, 2.9, sz0]] : [[b, sh, sz1], [b, sh, sz0], [b, 2.9, sz0], [b, 2.42, sz1]]), W, M.siding); g.quad([sx1, sh, sz0], [sx0, sh, sz0], [sx0, 2.9, sz0], [sx1, 2.9, sz0], W, M.siding);
  g.quad([sx0, 0.02, sz1], [sx1, 0.02, sz1], [sx1, 0.02, sz0], [sx0, 0.02, sz0], hex(0x6a645a), M.dirt); block(15.4, 0.84, -12.85, 17.85, 0.92, -11, hex(0x7a6040), M.floor); g.box(15.5, 0, -12.8, 15.6, 0.84, -11.1, wood); g.box(17.7, 0, -12.8, 17.8, 0.84, -11.1, wood); ghost(15.4, 0, -12.85, 17.85, 0.92, -11); g.box(15.35, 2.16, -8.42, 15.65, 2.24, -8.3, hex(0xbfffe0), M.glow);
  // --- things to hide behind. Cars and barrels are in boom.js, because they can go off ---
  solids.push(...rigBoxes());
  const crate = (x, z, s, t = 0) => { const k = new Geo(), c = hex(0x8a6e44), d = shade(c, 0.62); k.box(-s / 2, 0, -s / 2, s / 2, s, s / 2, c, M.floor); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(a * s / 2 - 0.05, -0.001, b * s / 2 - 0.05, a * s / 2 + 0.05, s + 0.02, b * s / 2 + 0.05, d, M.floor); g.add(k, x, t, z, 0); ghost(x - s / 2, t, z - s / 2, x + s / 2, t + s, z + s / 2); };
  crate(-7.5, 6, 1); crate(-6.4, 6.1, 0.9); crate(-7.2, 6, 0.8, 1); crate(8.5, -1, 1); crate(19.5, 8, 1.1); crate(-16, -9, 1.1); crate(-15, -9.3, 0.8); crate(7.5, 15, 1);
  { const c = hex(0x8a6a48); block(-15.6, 0.7, 6.1, -13.4, 0.76, 7.9, c, M.floor); for (const z of [5.5, 8.1]) g.box(-15.6, 0.4, z - 0.02, -13.4, 0.45, z + 0.32, c, M.floor); for (const x of [-15.2, -13.9]) { g.box(x, 0, 5.6, x + 0.1, 0.4, 5.75, c); g.box(x, 0, 8.2, x + 0.1, 0.4, 8.35, c); g.box(x, 0, 6.9, x + 0.1, 0.7, 7.1, c); } ghost(-15.6, 0, 6.1, -13.4, 0.76, 7.9); }
  g.rod('y', 0, 1.05, 2.2, 19.6, 0.05, wood); g.box(2.0, 1.05, 19.3, 2.4, 1.32, 19.9, hex(0x5a7080), M.metal, 0.1); g.box(2.4, 1.15, 19.75, 2.44, 1.42, 19.82, hex(0xb8322a), 0);
  { const c = hex(0x8c8478); g.rod('y', 0, 0.75, -11, -3, 0.75, c, M.plaster, 12); g.rod('y', 0.75, 0.76, -11, -3, 0.6, hex(0x07090a), 0, 12); for (const x of [-11.7, -10.3]) g.box(x - 0.05, 0.6, -3.05, x + 0.05, 2, -2.95, wood); g.box(-11.9, 2, -3.5, -10.1, 2.1, -2.5, roof, M.shingle, 0.5); ghost(-11.65, 0, -3.65, -10.35, 0.75, -2.35); } // a well. Nobody is down there. Probably.
  // --- the fence ---
  const F = hex(0xa89a80), Y = YARD - 2, post = (x, z, ax, gap) => { const h = 1.25 + R() * 0.12, l = R() < 0.06; if (l) return; const j = (R() - 0.5) * 0.03; ax === 'x' ? g.box(x + gap, 0, z - 0.015 + j, x + 0.17, h, z + 0.015 + j, F, M.floor) : g.box(x - 0.015 + j, 0, z + gap, x + 0.015 + j, h, z + 0.17, F, M.floor); };
  const run = (ax, at, a, b) => { for (let q = a; q < b - 0.1; q += 0.24) ax === 'x' ? post(q, at, 'x', 0) : post(at, q, 'z', 0); for (const y of [0.4, 0.95]) ax === 'x' ? g.box(a, y, at + 0.02, b, y + 0.07, at + 0.06, shade(F, 0.8), M.floor) : g.box(at + 0.02, y, a, at + 0.06, y + 0.07, b, shade(F, 0.8), M.floor); ax === 'x' ? ghost(a, 0, at - 0.06, b, 1.25, at + 0.06) : ghost(at - 0.06, 0, a, at + 0.06, 1.25, b); };
  run('x', Y, -Y, 10.8); run('x', Y, 15.2, Y); run('z', -Y, -Y, 0.2); run('z', -Y, 3.8, Y); run('x', -Y, -Y, -10.8); run('x', -Y, -7.2, Y); run('z', Y, -Y, -4.8); run('z', Y, -1.2, Y);
  const yard = g; { const w = new Geo(), old = g; g = w; warehouse({ g: w, wall, block, ghost, feet: (x0, z0, x1, z1) => only.push([x0, 0, z0, x1, 1, z1]), R }); g = old; more.push(w); }
  // --- trees and far hills ---
  const tree = (x, z, s) => { const c = shade(hex(0x4a5a2c), 0.7 + R() * 0.7), b = hex(0x4a3828); far.loft([{ x, z, y: 0, rx: 0.32 * s, c: b }, { x: x + 0.1, z, y: 1.2 * s, rx: 0.2 * s, c: b }, { x: x + 0.05, z: z + 0.1, y: 3.4 * s, rx: 0.12 * s, c: b }], 6, M.floor); if (R() < 0.55) for (let k = 0; k < 4; k++) far.loft([{ x, z, y: (1.5 + k * 1.15) * s, rx: (1.75 - k * 0.4) * s, c: shade(c, 0.75) }, { x, z, y: (1.7 + k * 1.15) * s, rx: (1.6 - k * 0.38) * s, c }, { x, z, y: (3.1 + k * 1.15) * s, rx: 0.05, c: shade(c, 1.2) }], 9, M.leaf); else for (let k = 0; k < 5; k++) far.ball(x + (R() - 0.5) * 2.2 * s, (3 + R() * 1.6) * s, z + (R() - 0.5) * 2.2 * s, (1.1 + R() * 0.5) * s, (0.9 + R() * 0.4) * s, (1.1 + R() * 0.5) * s, c, M.leaf, 8, 6, R); };
  for (let k = 0; k < 74; k++) { const e = 4 + R() * 20, u = R(), side = R() * 4 | 0, x = side < 2 ? lerp(ROAD.x0 - 20, ROAD.x1 + 20, u) : side === 2 ? ROAD.x0 - e : ROAD.x1 + e, z = side > 1 ? lerp(ROAD.z0 - 20, ROAD.z1 + 20, u) : side ? ROAD.z0 - e : ROAD.z1 + e; if (GATES.some(q => Math.hypot(q[0] - x, q[1] - z) < 3.4)) continue; tree(x, z, 1.1 + R() * 0.9); if (x > EDGE.x0 && x < EDGE.x1 && z > EDGE.z0 && z < EDGE.z1) ghost(x - 0.3, 0, z - 0.3, x + 0.3, 3, z + 0.3); }
  tree(-17, 14, 1.3); tree(18.5, -18.5, 1.2); tree(-18, -17, 1.4); for (const [x, z] of [[-17, 14], [18.5, -18.5], [-18, -17]]) ghost(x - 0.3, 0, z - 0.3, x + 0.3, 3, z + 0.3);
  // --- grass that moves ---
  const free = (x, z) => !(Math.abs(x) < 1.1 && z > -2 && z < 19) && !(x > 10.4 && x < 15.6 && z > -4) && !(x > 0.7 && x < 10.8 && z > 5.8 && z < 7.8) && !(x > -7.3 && x < 7.3 && z > -14.4 && z < -1.1) && !(x > 12.8 && x < 18.2 && z > -13.2 && z < -8.2) && z < 23.6 && z > -24.6 && x > -24.6 && x < 22.7 && Math.hypot(x + 11, z - 9.5) > 0.9 && Math.hypot(x + 9.2, z + 7) > 0.9;
  for (let k = 0; k < 5200; k++) { const x = (R() - 0.5) * 60, z = (R() - 0.5) * 60; if (!free(x, z)) continue; const edge = Math.min(Math.abs(Math.abs(x) - Y), Math.abs(Math.abs(z) - Y)) < 0.8 || Math.abs(x) > Y || Math.abs(z) > Y, h = (edge ? 0.35 : 0.13) + R() * (edge ? 0.4 : 0.16), a = R() * 3.14, w = 0.05 + R() * 0.06, c = Math.cos(a) * w, s = Math.sin(a) * w, lx = (R() - 0.5) * 0.16, lz = (R() - 0.5) * 0.16, col = shade(hex(0x6c7644), 0.7 + R() * 0.7), n = [0, 1, 0], q = blades.n; blades.put([x - c, 0, z - s], n, shade(col, 0.45), M.leaf); blades.put([x + c, 0, z + s], n, shade(col, 0.45), M.leaf); blades.put([x + lx, h, z + lz], n, col, M.leaf, 0, 0, h); blades.i.push(q, q + 1, q + 2); }
  return { mesh: g, more, far, blades, solids, walk: [...solids.filter(s => s[1] < 1.1 && s[4] > 0.35), ...only] };
}

// --- bumping and seeing ---
export function push(walk, p, r) { // moves a round thing out of every box it's in
  for (let k = 0; k < 2; k++) for (const s of walk) { const x = clamp(p.x, s[0], s[3]), z = clamp(p.z, s[2], s[5]); let dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz; if (d >= r * r) continue; if (d > 1e-9) { d = Math.sqrt(d); p.x = x + dx / d * r; p.z = z + dz / d * r; } else { const a = p.x - s[0], b = s[3] - p.x, c = p.z - s[2], e = s[5] - p.z, m = Math.min(a, b, c, e); if (m === a) p.x = s[0] - r; else if (m === b) p.x = s[3] + r; else if (m === c) p.z = s[2] - r; else p.z = s[5] + r; } }
  return p;
}
export function hitBox(s, o, d, most) { // how far along the ray, or `most` if it misses
  let a = 0, b = most; for (let i = 0; i < 3; i++) { const q = 1 / (d[i] || 1e-12); let t0 = (s[i] - o[i]) * q, t1 = (s[i + 3] - o[i]) * q; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } if (t0 > a) a = t0; if (t1 < b) b = t1; if (a > b) return most; } return a;
}
// What you can see is finer than the boxes that stop a shot. This finds the real surface near the end of a shot, for the mark it leaves.
export class Surface {
  constructor(level) { this.from = [level.mesh, ...level.more, level.far]; }
  build() { // each triangle: a corner, two edges, middle and size
    let n = 0; for (const g of this.from) n += g.i.length / 3; const T = this.T = new Float32Array(n * 13), W = 13, V = [], src = this.src = new Int32Array(n * 2); let t = 0;
    this.from.forEach((g, q) => { for (let k = 0; k < g.i.length; k += 3, t++) { const [a, b, c] = [0, 1, 2].map(j => g.i[k + j] * W), o = t * 13, v = g.v; for (let j = 0; j < 3; j++) { T[o + j] = v[a + j]; T[o + 3 + j] = v[b + j] - v[a + j]; T[o + 6 + j] = v[c + j] - v[a + j]; T[o + 9 + j] = (v[a + j] + v[b + j] + v[c + j]) / 3; } T[o + 12] = Math.max(...[a, b, c].map(p => Math.hypot(v[p] - T[o + 9], v[p + 1] - T[o + 10], v[p + 2] - T[o + 11]))); src[t * 2] = q; src[t * 2 + 1] = a; } }); this.n = n;
  }
  at(o, d, t0) { // t0: how far the shot went. Answers { p, n, m, c } or null
    if (!this.T) this.build(); const T = this.T, lo = Math.max(0, t0 - 0.5), hi = t0 + 0.9, mid = (lo + hi) / 2, X = o[0] + d[0] * mid, Y = o[1] + d[1] * mid, Z = o[2] + d[2] * mid, R = (hi - lo) / 2; let best = -1, t = hi;
    for (let k = 0, q = 0; k < this.n; k++, q += 13) {
      const mx = T[q + 9] - X, my = T[q + 10] - Y, mz = T[q + 11] - Z, r = T[q + 12] + R; if (mx * mx + my * my + mz * mz > r * r) continue; const ux = T[q + 3], uy = T[q + 4], uz = T[q + 5], wx = T[q + 6], wy = T[q + 7], wz = T[q + 8], px = d[1] * wz - d[2] * wy, py = d[2] * wx - d[0] * wz, pz = d[0] * wy - d[1] * wx, det = ux * px + uy * py + uz * pz; if (det < 1e-9) continue;
      const sx = o[0] - T[q], sy = o[1] - T[q + 1], sz = o[2] - T[q + 2], U = (sx * px + sy * py + sz * pz) / det; if (U < 0 || U > 1) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, V = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (V < 0 || U + V > 1) continue; const a = (wx * qx + wy * qy + wz * qz) / det; if (a > lo && a < t) { t = a; best = k; }
    } if (best < 0) return null; const q = best * 13, n = [T[q + 4] * T[q + 8] - T[q + 5] * T[q + 7], T[q + 5] * T[q + 6] - T[q + 3] * T[q + 8], T[q + 3] * T[q + 7] - T[q + 4] * T[q + 6]], l = Math.hypot(...n), v = this.from[this.src[best * 2]].v, a = this.src[best * 2 + 1]; return { p: [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], n: n.map(e => e / l), m: v[a + 9], c: [v[a + 6], v[a + 7], v[a + 8]] };
  }
}
export function rayWorld(solids, o, d, most) { let m = most; if (d[1] < 0) m = Math.min(m, -o[1] / d[1]); for (const s of solids) m = hitBox(s, o, d, m); return m; }

// --- the way around things: for each player, every spot knows which way is closer ---
export const CELL = 0.5, NX = Math.ceil((EDGE.x1 - EDGE.x0) / CELL), NZ = Math.ceil((EDGE.z1 - EDGE.z0) / CELL), DETOUR = 120; // DETOUR: a boarded door counts as this many extra steps, so they walk around when there's another way
export const cellOf = (x, z) => clamp(Math.floor((z - EDGE.z0) / CELL), 0, NZ - 1) * NX + clamp(Math.floor((x - EDGE.x0) / CELL), 0, NX - 1);
function cells(s, r, f) { for (let j = Math.max(0, Math.floor((s[2] - r - EDGE.z0) / CELL)); j <= Math.min(NZ - 1, Math.floor((s[5] + r - EDGE.z0) / CELL)); j++) for (let i = Math.max(0, Math.floor((s[0] - r - EDGE.x0) / CELL)); i <= Math.min(NX - 1, Math.floor((s[3] + r - EDGE.x0) / CELL)); i++) { const x = (i + 0.5) * CELL + EDGE.x0, z = (j + 0.5) * CELL + EDGE.z0; if (x > s[0] - r && x < s[3] + r && z > s[2] - r && z < s[5] + r) f(j * NX + i); } }
export function blockedCells(walk, r = 0.27) { const b = new Uint8Array(NX * NZ); for (const s of walk) cells(s, r, k => { b[k] = 1; }); return b; }
export function doorCells(boxes, r = 0.27) { const b = new Uint8Array(NX * NZ); boxes.forEach((s, i) => cells(s, r, k => { b[k] = i + 1; })); return b; } // which door a spot belongs to
const queue = new Int32Array(NX * NZ), slow = new Int32Array(NX * NZ);
export function flow(blocked, x, z, out = new Uint16Array(NX * NZ), doors = null, shut = null) { // steps to the player from everywhere. doors: which door a spot is in. shut: which doors are boarded
  out.fill(65535); let a = 0, b = 0, p = 0, w = 0, c = cellOf(x, z); out[c] = 0; queue[b++] = c; const all = NX * NZ;
  while (a < b || p < w) { const q = p < w && (a >= b || out[slow[p]] < out[queue[a]]) ? slow[p++] : queue[a++], n = out[q] + 1, i = q % NX, here = doors && doors[q] && shut[doors[q] - 1]; for (let k = 0; k < 4; k++) { const t = k === 0 ? i > 0 ? q - 1 : -1 : k === 1 ? i < NX - 1 ? q + 1 : -1 : k === 2 ? q - NX : q + NX; if (t < 0 || t >= all || out[t] !== 65535 || blocked[t]) continue; if (doors && doors[t] && shut[doors[t] - 1] && !here) { out[t] = n + DETOUR; slow[w++] = t; } else { out[t] = n; queue[b++] = t; } } }
  return out;
}
export function downhill(f, x, z) { // which way to walk
  const c = cellOf(x, z), i = c % NX, j = (c / NX) | 0; let best = f[c], bx = 0, bz = 0;
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const I = i + di, J = j + dj; if (I < 0 || J < 0 || I >= NX || J >= NZ) continue; if (di && dj && (f[j * NX + I] === 65535 || f[J * NX + i] === 65535)) continue; const v = f[J * NX + I] + (di && dj ? 0.4 : 0); if (v < best) { best = v; bx = di; bz = dj; } }
  if (!bx && !bz) return null; const tx = (i + bx + 0.5) * CELL + EDGE.x0 - x, tz = (j + bz + 0.5) * CELL + EDGE.z0 - z, l = Math.hypot(tx, tz) || 1; return [tx / l, tz / l];
}
