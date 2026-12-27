// What stands in the way of the bus, and what's standing next to the houses: heaps in the road, and generators with a stereo. Numbers, places and shapes.
import { Geo, M, hex, shade } from './geo.js';
import { seeded } from './math.js';
import { BUS } from './bus.js';

// seconds of work for one person, how close you have to stand, how close a grenade has to land, half its width and length, and how far from it the bus stops
export const HEAP = { work: 11, near: 2.6, blast: 4.5, wide: 1.9, long: 0.95, room: 1.6, most: 2 };
// last: how long a tank lasts. far: from how far they come for it. hits: how many blows it takes. shy: closer to you than this, they'd still rather have you
export const GEN = { last: 60, far: 75, hits: 30, shy: 5, near: 2.1, most: 2 };
// Where the heaps lie: between two stops, wherever there's room. halts: where the bus stops anyway, from the start of the street to the end
export function heapsOf(seed, halts, avoid = []) {
  const R = seeded(seed * 50021 + 3), gaps = []; for (let i = 1; i < halts.length; i++) { const a = halts[i - 1] - BUS.long - 9, b = halts[i] + BUS.long + 7; if (a - b > 3) gaps.push([a, b]); }
  const out = []; for (const [a, b] of gaps.map(g => [R(), g]).sort((p, q) => p[0] - q[0]).map(q => q[1])) { if (out.length >= HEAP.most) break; for (let k = 0; k < 8; k++) { const z = b + (a - b) * (0.2 + R() * 0.6); if (avoid.some(q => Math.abs(q - z) < 7)) continue; out.push({ x: (R() - 0.5) * 0.5, z, kind: R() * 3 | 0 }); break; } } return out.sort((p, q) => q.z - p.z);
}
export const heapBox = h => [h.x - HEAP.wide, 0, h.z - HEAP.long, h.x + HEAP.wide, 1.15, h.z + HEAP.long];
export const genBox = q => [q.x - 0.5, 0, q.z - 0.42, q.x + 0.5, 0.85, q.z + 0.42];
export function bump(b, p, r) { // moves a round thing out of a box
  const x0 = b[0] - r, x1 = b[3] + r, z0 = b[2] - r, z1 = b[5] + r; if (p.x <= x0 || p.x >= x1 || p.z <= z0 || p.z >= z1) return false; const a = p.x - x0, c = x1 - p.x, d = p.z - z0, e = z1 - p.z, m = Math.min(a, c, d, e); if (m === a) p.x = x0; else if (m === c) p.x = x1; else if (m === d) p.z = z0; else p.z = z1; return true;
}
const rust = hex(0x6a3f2a), dark = hex(0x1b1c1f), steel = hex(0x8a9094), wood = hex(0x8a6a44), tire = (g, x, y, z) => { g.rod('y', y, y + 0.2, x, z, 0.33, dark, M.cloth, 14); g.rod('y', y + 0.201, y + 0.205, x, z, 0.17, hex(0x050505), 0, 12); };
export function heapMesh(kind) { // three kinds of everything nobody wanted to carry any further
  const g = new Geo(), W = HEAP.wide, L = HEAP.long, plank = (x, y, z, l, t, tilt, c = wood) => { const o = new Geo(); o.box(-l / 2, -0.025, -0.09, l / 2, 0.025, 0.09, c, M.floor); const c0 = Math.cos(tilt), s0 = Math.sin(tilt); for (let i = 0; i < o.v.length; i += 13) { const a = o.v[i], b = o.v[i + 1]; o.v[i] = a * c0 - b * s0; o.v[i + 1] = a * s0 + b * c0; const n = o.v[i + 3], m = o.v[i + 4]; o.v[i + 3] = n * c0 - m * s0; o.v[i + 4] = n * s0 + m * c0; } g.add(o, x, y, z, t); };
  if (kind === 0) { const c = hex(0x3f6a7a); g.box(-W, 0.22, -L + 0.1, W - 0.2, 0.72, L - 0.1, c, M.metal, 0.05); g.box(-W + 0.5, 0.72, -L + 0.2, W - 0.9, 1.12, L - 0.2, shade(c, 0.5), M.metal, 0.22); for (const x of [-1.25, 0.95]) for (const z of [-L + 0.12, L - 0.12]) g.rod('z', -z - 0.1, -z + 0.1, x, 0.3, 0.3, dark, M.cloth, 12); g.box(-W - 0.02, 0.3, -L + 0.2, -W + 0.05, 0.5, L - 0.2, steel, M.metal); g.box(0.6, 0.73, -0.4, 1.3, 0.78, 0.4, rust, M.metal); plank(0.2, 1.2, 0.1, 2.6, 0.4, 0.16); plank(-0.3, 1.14, -0.3, 2.2, -0.3, -0.1); tire(g, 1.45, 0.74, 0.1); }
  else if (kind === 1) { const c = hex(0x7a4a5a); g.box(-W, 0, -0.4, -0.1, 0.42, 0.45, c, M.cloth, 0.04); g.box(-W, 0.42, 0.18, -0.1, 0.92, 0.45, shade(c, 0.85), M.cloth, 0.06); g.box(0.1, 0, -0.75, 0.95, 1.12, -0.05, hex(0xd0d2cc), M.metal, 0.01); g.box(0.95, 0, -0.5, W, 0.7, 0.4, hex(0xa8804e), M.floor); g.box(1.1, 0.7, -0.35, 1.7, 1.05, 0.2, shade(hex(0xa8804e), 0.8), M.floor); tire(g, 0.5, 0, 0.55); tire(g, 0.5, 0.2, 0.55); tire(g, -1.2, 0.42, -0.1); plank(0.1, 0.98, 0.2, 3.1, 0.1, 0.08); plank(0.4, 0.66, 0.62, 2.4, 0.05, -0.2); }
  else { for (let k = 0; k < 7; k++) g.ball(-1.5 + k * 0.5, 0.22 + k % 2 * 0.1, (k % 3 - 1) * 0.3, 0.42, 0.34, 0.4, hex(k % 3 ? 0x2a2b2f : 0x3a3f36), M.cloth, 8, 5); g.box(-0.9, 0.3, -0.6, 0.5, 0.95, 0.35, hex(0x2f5a4a), M.metal, 0.02); g.box(-0.95, 0.95, -0.66, 0.55, 1.02, 0.4, hex(0x24483b), M.metal); tire(g, 1.2, 0.35, 0.2); tire(g, 1.15, 0.55, 0.15); plank(0.3, 1.08, 0.1, 2.9, -0.25, -0.12); plank(-0.8, 0.7, 0.55, 2, 0.2, 0.3); g.rod('x', -1.8, 1.7, 0.75, 0.75, 0.05, steel, M.metal, 7); }
  return g;
}
export function genMesh(on) { // a generator, a stereo tied to it, and a string of lights nobody took down
  const g = new Geo(), red = hex(0xa8342a), glow = on ? M.glow : M.plaster; g.box(-0.42, 0.1, -0.28, 0.42, 0.5, 0.28, red, M.metal, 0.03); g.box(-0.3, 0.5, -0.2, 0.1, 0.62, 0.2, dark, M.metal); g.rod('x', 0.42, 0.56, 0.32, 0.08, 0.05, steel, M.metal, 8); for (const x of [-0.46, 0.42]) for (const z of [-0.32, 0.28]) { g.box(x, 0, z, x + 0.04, 0.7, z + 0.04, steel, M.metal); } for (const z of [-0.32, 0.28]) g.box(-0.46, 0.66, z, 0.46, 0.7, z + 0.04, steel, M.metal); for (const x of [-0.46, 0.42]) g.box(x, 0.66, -0.32, x + 0.04, 0.7, 0.32, steel, M.metal);
  g.box(-0.4, 0.7, -0.18, 0.4, 1.12, 0.16, hex(0x24262b), M.metal); for (const x of [-0.24, 0.24]) { g.rod('z', -0.175, -0.16, x, 0.9, 0.13, hex(0x0a0a0c), M.cloth, 14); g.rod('z', -0.185, -0.17, x, 0.9, 0.05, steel, M.metal, 10); } g.box(-0.08, 1.0, 0.16, 0.08, 1.06, 0.166, on ? hex(0x7af0a0) : hex(0x2a3a30), glow); g.rod('y', 1.12, 1.5, 0.36, -0.1, 0.008, steel, M.metal, 5);
  g.rod('y', 0, 2.5, -0.62, 0, 0.03, steel, M.metal, 6); const col = [0xff5a4a, 0xffd24a, 0x5ad0ff, 0x7af07a, 0xff8ae0]; for (let k = 0; k < 11; k++) { const t = k / 10, x = -0.62 + t * 1.9, y = 2.45 - Math.sin(t * Math.PI) * 0.35 - t * 0.55; g.ball(x, y, 0, 0.045, 0.06, 0.045, on ? hex(col[k % 5]) : shade(hex(col[k % 5]), 0.35), glow, 6, 5); if (k < 10) { const u = (k + 1) / 10, X = -0.62 + u * 1.9, Y = 2.45 - Math.sin(u * Math.PI) * 0.35 - u * 0.55; g.quad([x, y + 0.05, 0.004], [X, Y + 0.05, 0.004], [X, Y + 0.06, 0.004], [x, y + 0.06, 0.004], dark); g.quad([X, Y + 0.05, 0.004], [x, y + 0.05, 0.004], [x, y + 0.06, 0.004], [X, Y + 0.06, 0.004], dark); } } g.rod('y', 0, 1.9, 1.28, 0, 0.025, steel, M.metal, 6);
  return g;
}
// A place for a generator: beside a house, on the ground, where nobody trips over it
export function gensOf(seed, homes, room) { // room(home): answers a function that knows whether there's room at a spot, and whether you can get there
  const R = seeded(seed * 15013 + 11), out = []; for (const h of homes.map(h => [R(), h]).sort((a, b) => a[0] - b[0]).map(q => q[1])) { if (out.length >= GEN.most) break; const r = h.room, d = h.door, l = [], free = room(h); if (out.some(q => Math.hypot(q.x - d.x, q.z - d.z) < 60)) continue;
    for (let x = r.x0 - 2.5; x < r.x1 + 2.6; x += 0.5) for (let z = r.z0 - 2.5; z < r.z1 + 2.6; z += 0.5) { const away = Math.max(r.x0 - x, x - r.x1, r.z0 - z, z - r.z1), D = Math.hypot(x - d.x, z - d.z); if (away < 0.9 || away > 2.5 || D < 3.2 || D > 11 || Math.abs(x) < 7 || !free(x, z)) continue; l.push([x, z]); } if (!l.length) continue; const [x, z] = l[R() * l.length | 0]; out.push({ x, z, yaw: d.ax === 'z' ? (d.out > 0 ? -Math.PI / 2 : Math.PI / 2) : d.out > 0 ? Math.PI : 0, home: homes.indexOf(h) }); } return out;
}
// The song: one bar of sixteen steps, over and over, with a different end every fourth time. Loud on purpose. [step, what, note]
export const SONG = { step: 0.125, bass: [40, 0, 0, 40, 0, 43, 0, 45, 40, 0, 0, 40, 0, 47, 45, 43], end: [40, 0, 40, 0, 45, 0, 47, 0, 50, 0, 47, 0, 45, 43, 42, 0], kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], lead: [0, 0, 64, 0, 0, 67, 0, 64, 0, 0, 71, 69, 0, 67, 0, 0] };
