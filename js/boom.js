// Things that blow up: cars (only in the gas tank or the engine) and red barrels. Where they stand, what they look like,
// and what a shot hits. Who gets hurt is decided by the phone that runs the zombies, in sim.js.
import { Geo, M, WIDE, hex, shade } from './geo.js';
import { jeepMesh, JEEP } from './jeep.js';
import { hitBox } from './level.js';
import { DOORS } from './doors.js';

export const BLAST = { car: 6.6, barrel: 5, hurt: { car: 95, barrel: 75, nade: 85 } }; // how far they reach, in meters, and what they cost a player right next to one. It drops to nothing at the edge, and a wall in between stops it
const car = (x, z, side, paint) => ({ kind: 'car', x, z, turn: side ? Math.PI / 2 : 0, side, paint, wide: BLAST.car }), barrel = (x, z) => ({ kind: 'barrel', x, z, turn: x * 7 + z, wide: BLAST.barrel });
export const RIGS = [car(13, 3, 0, 0x7a3430), car(-12.6, 12.2, 1, 0x3f5a6a), car(6.2, 25.5, 1, 0x8a7a4a), barrel(10.1, 1.2), barrel(18.9, -6.9), barrel(19.6, -7.4), barrel(-18.7, 5.2), barrel(-19.3, 5.7), barrel(-5.9, -19.4), barrel(18.7, 0.2), barrel(16.5, 19.6), barrel(-9.1, 14.6), barrel(33.4, 9.6), barrel(34.1, 10), barrel(60.8, -16.4), barrel(53.4, 15.5), barrel(52.8, 14.9), barrel(29, -9.4), { kind: 'jeep', x: 0, z: 0, turn: 0, wide: BLAST.car }].map((r, id) => ({ ...r, id }));
export const JEEPS = 1 << RIGS.findIndex(r => r.kind === 'jeep'); // the one you can drive
export const BARRELS = RIGS.reduce((m, r) => r.kind === 'barrel' ? m | 1 << r.id : m, 0);
const boxes = r => { if (r.kind === 'barrel') return [[r.x - 0.29, 0, r.z - 0.29, r.x + 0.29, 0.92, r.z + 0.29]]; const at = (w, a, b, y0, y1) => r.side ? [r.x + a, y0, r.z - w, r.x + b, y1, r.z + w] : [r.x - w, y0, r.z + a, r.x + w, y1, r.z + b]; return [at(0.88, -2.1, 2.1, 0, 0.88), at(0.7, -0.8, 1.2, 0.88, 1.36)]; };
export const rigBoxes = () => RIGS.filter(r => r.kind !== 'jeep').flatMap(r => boxes(r).map(b => Object.assign(b, { rig: r.id })));

// One player's copy of what is still standing
export class Rigs {
  constructor(level) { this.level = level; this.car = { ...JEEP.park }; this.inside = false; this.gone = 0; this.first = true; this.kept = new Map(); }
  set(id, gone) { // a barrel that is gone no longer stops anything. A wreck still does
    const bit = 1 << id; if (!!(this.gone & bit) === gone) return false; this.gone ^= bit; if (RIGS[id].kind === 'barrel') for (const l of [this.level.solids, this.level.walk]) for (let i = 0; i < l.length; i++) if (l[i].rig === id) l[i] = gone ? Object.assign([900, 0, 900, 900, 0, 900], { rig: id, was: l[i] }) : l[i].was || l[i]; return true;
  }
  // The real surface of a car or barrel near the end of a shot: { t, p, n, m, c, rig, live } or null. live: this sets it off
  // how far a shot gets before the car you can drive stops it
  stop(o, d, most) { if (this.inside || Math.hypot(o[0] - this.car.x, o[2] - this.car.z) > most + 3) return most; const q = this.at(o, d, 0, most, true); return q ? q.t : most; }
  at(o, d, t0, far = 0, only = false) {
    let best = null; for (const w of RIGS) {
      const jeep = w.kind === 'jeep'; if (only && !jeep || jeep && this.inside) continue; const r = jeep ? { ...w, x: this.car.x, z: this.car.z, turn: -this.car.yaw } : w; const gone = this.gone >> r.id & 1; if (gone && r.kind === 'barrel') continue; const X = o[0] + d[0] * t0 - r.x, Z = o[2] + d[2] * t0 - r.z; if (!only && X * X + Z * Z > 9) continue; const c = Math.cos(r.turn), s = Math.sin(r.turn), into = (x, z) => [x * c - z * s, x * s + z * c], [ox, oz] = into(o[0] - r.x, o[2] - r.z), [dx, dz] = into(d[0], d[2]), q = trace(rigMesh(r, gone), [ox, o[1], oz], [dx, d[1], dz], only ? 0 : Math.max(0, t0 - 0.4), only ? far : Math.min(t0 + 1.2, best ? best.t : 1e9)); if (!q) continue;
      const [lx, ly, lz] = q.at, n = q.n; best = { t: q.t, p: [o[0] + d[0] * q.t, o[1] + d[1] * q.t, o[2] + d[2] * q.t], n: [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c], m: q.m, c: q.c, rig: r.id, live: !gone && (r.kind === 'barrel' || inEngine(ly, lz) || inTank(ly, lz)), own: jeep ? { p: q.at, n } : null };
    } if (!only && this.doors) for (const l of this.doors.wood) for (const b of l) { if (b[0] > 800) continue; const t = hitBox(b, o, d, t0 + 1.2); if (t >= t0 + 1.2 || t < t0 - 0.4 || best && best.t <= t) continue; const x = DOORS[b.door].ax === 'x'; best = { t, p: o.map((v, i) => v + d[i] * t), n: x ? [0, 0, -Math.sign(d[2])] : [-Math.sign(d[0]), 0, 0], m: M.floor, c: hex(0xb08a54), rig: 'd' + b.door, live: false }; } return best;
  }
}
// On a car, measured from its middle: the engine is everything under the hood, the tank sits low behind the back seat, on both sides
const inEngine = (y, z) => z < -1.0 && y > 0.24 && y < 1, inTank = (y, z) => z > 0.7 && z < 1.95 && y > 0.24 && y < 0.88;
export function trace(g, o, d, lo, hi) {
  const v = g.v; let t = hi, b = -1, N = null; for (let k = 0; k < g.i.length; k += 3) {
    const [A, B, C] = [g.i[k] * WIDE, g.i[k + 1] * WIDE, g.i[k + 2] * WIDE], ux = v[B] - v[A], uy = v[B + 1] - v[A + 1], uz = v[B + 2] - v[A + 2], wx = v[C] - v[A], wy = v[C + 1] - v[A + 1], wz = v[C + 2] - v[A + 2], px = d[1] * wz - d[2] * wy, py = d[2] * wx - d[0] * wz, pz = d[0] * wy - d[1] * wx, det = ux * px + uy * py + uz * pz; if (det < 1e-9) continue;
    const sx = o[0] - v[A], sy = o[1] - v[A + 1], sz = o[2] - v[A + 2], U = (sx * px + sy * py + sz * pz) / det; if (U < 0 || U > 1) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, V = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (V < 0 || U + V > 1) continue; const a = (wx * qx + wy * qy + wz * qz) / det; if (a > lo && a < t) { t = a; b = A; N = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; }
  } if (b < 0) return null; const l = Math.hypot(...N); return { t, at: [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], n: N.map(e => e / l), m: v[b + 9], c: [v[b + 6], v[b + 7], v[b + 8]] };
}

const made = new Map(); export function rigMesh(r, burnt) { const k = r.kind + (burnt ? 1 : 0) + (burnt ? '' : r.paint || ''); if (!made.has(k)) made.set(k, r.kind === 'car' ? carMesh(r.paint, burnt) : r.kind === 'jeep' ? burnt ? burn(jeepMesh()) : jeepMesh() : barrelMesh()); return made.get(k); }
function carMesh(paint, burnt) {
  const k = new Geo(), ash = hex(0x2a2624), c = burnt ? ash : hex(paint), gl = burnt ? hex(0x0c0b0b) : hex(0x232c34), t = hex(burnt ? 0x100f0f : 0x16171a), m = burnt ? M.dirt : M.metal, dent = burnt ? 0.16 : 0;
  const hull = [[-2.15, 0.3, 0.55, 0.76], [-2.1, 0.28, 0.78, 0.84], [-1.2, 0.26, 0.88 - dent * 0.6, 0.88], [1.1, 0.26, 0.9, 0.88], [1.95, 0.28, 0.86 - dent * 0.5, 0.85], [2.1, 0.34, 0.7, 0.78]]; for (let i = 0; i < hull.length - 1; i++) { const [z0, a0, b0, w0] = hull[i], [z1, a1, b1, w1] = hull[i + 1]; k.quad([w0, a0, z0], [w0, b0, z0], [w1, b1, z1], [w1, a1, z1], c, m); k.quad([-w0, b0, z0], [-w0, a0, z0], [-w1, a1, z1], [-w1, b1, z1], c, m); k.quad([-w1, b1, z1], [w1, b1, z1], [w0, b0, z0], [-w0, b0, z0], shade(c, burnt ? 0.7 : 1), m); }
  k.quad([-0.76, 0.3, -2.15], [-0.76, 0.55, -2.15], [0.76, 0.55, -2.15], [0.76, 0.3, -2.15], shade(c, 0.6), m); k.quad([-0.78, 0.7, 2.1], [-0.78, 0.34, 2.1], [0.78, 0.34, 2.1], [0.78, 0.7, 2.1], shade(c, 0.6), m);
  const cab = [[-0.95, 0.88, 0.8], [-0.35, 1.36 - dent, 0.64], [0.85, 1.38 - dent * 0.4, 0.64], [1.45, 0.9, 0.8]]; for (let i = 0; i < 3; i++) { const [z0, y0, w0] = cab[i], [z1, y1, w1] = cab[i + 1]; k.quad([-w1, y1, z1], [w1, y1, z1], [w0, y0, z0], [-w0, y0, z0], i === 1 ? c : gl, m); } k.quad([0.8, 0.88, -0.95], [0.64, 1.36 - dent, -0.35], [0.64, 1.38 - dent * 0.4, 0.85], [0.8, 0.9, 1.45], gl, m); k.quad([-0.8, 0.9, 1.45], [-0.64, 1.38 - dent * 0.4, 0.85], [-0.64, 1.36 - dent, -0.35], [-0.8, 0.88, -0.95], gl, m); for (const s of [-1, 1]) k.box(s < 0 ? -0.79 : 0.71, 0.88, 0.2, s < 0 ? -0.71 : 0.79, 1.2, 0.27, c, m, 0.2);
  for (const z of [-1.35, 1.3]) for (const s of [-1, 1]) { if (burnt && z < 0 && s > 0) continue; k.rod('x', s < 0 ? -0.9 : 0.66, s < 0 ? -0.66 : 0.9, 0.32, z, burnt ? 0.27 : 0.32, t, M.cloth, 12); k.rod('x', s < 0 ? -0.92 : 0.88, s < 0 ? -0.88 : 0.92, 0.32, z, 0.17, burnt ? ash : hex(0x8a8e92), m, 8); }
  if (!burnt) { for (const x of [-0.55, 0.55]) { k.box(x - 0.16, 0.5, -2.17, x + 0.16, 0.64, -2.08, hex(0xffe6b0), M.glow); k.box(x - 0.16, 0.55, 2.06, x + 0.16, 0.66, 2.12, hex(0x8a1a14), 0); } for (const s of [-1, 1]) k.rod('x', s < 0 ? -0.9 : 0.85, s < 0 ? -0.85 : 0.9, 0.72, 1.72, 0.07, hex(0xc9a83a), M.metal, 8); k.box(-0.6, 0.872, -1.98, 0.6, 0.884, -1.9, shade(c, 0.5), m); } return k;
}
const burn = g => { for (let i = 0; i < g.v.length; i += WIDE) { const l = (g.v[i + 6] + g.v[i + 7] + g.v[i + 8]) * 0.08; g.v[i + 6] = 0.02 + l; g.v[i + 7] = 0.017 + l * 0.9; g.v[i + 8] = 0.015 + l * 0.8; g.v[i + 9] = M.dirt; } return g; };
function barrelMesh() { const g = new Geo(), c = hex(0xa8281c), d = shade(c, 0.55); g.caps = true; g.loft([{ y: 0, rx: 0.27, c: d }, { y: 0.03, rx: 0.285, c }, { y: 0.3, rx: 0.28, c }, { y: 0.31, rx: 0.295, c: d }, { y: 0.34, rx: 0.295, c: d }, { y: 0.35, rx: 0.28, c }, { y: 0.58, rx: 0.28, c }, { y: 0.59, rx: 0.295, c: d }, { y: 0.62, rx: 0.295, c: d }, { y: 0.63, rx: 0.28, c }, { y: 0.88, rx: 0.285, c }, { y: 0.91, rx: 0.27, c: d }], 16, M.metal); g.rod('y', 0.91, 0.935, 0.12, 0.06, 0.035, hex(0x2a2a2c), M.metal, 8); for (const a of [0, 2.1, 4.2]) { const x = Math.cos(a), z = Math.sin(a), n = [x, 0, z], w = [-z * 0.09, x * 0.09], q = g.n; for (const [u, y] of [[-1, 0.38], [1, 0.38], [0, 0.55]]) g.put([x * 0.293 - u * w[0], y, z * 0.293 - u * w[1]], n, hex(0xe8c23a), M.plain); g.i.push(q, q + 1, q + 2); } return g; }

// What flies around afterwards. Many loose pieces in one shape, each on its own bone, so a whole burst is a single draw call
export const BITS = 14;
export function bitsMesh(kind) {
  const g = new Geo(); g.caps = true; const bone = hex(0xcfc4a0), meat = hex(0x5a100c), dark = hex(0x2c0706), wet = M.gore;
  if (kind === 'gibs') {
    const skin = hex(0x7d8a68); g.bone = 0; g.loft([{ y: -0.01, rx: 0.07, rz: 0.085, c: dark }, { y: 0, rx: 0.078, rz: 0.095, c: bone }, { y: 0.03, rx: 0.07, rz: 0.086, c: skin }, { y: 0.055, rx: 0.035, rz: 0.045, c: skin }, { y: 0.06, rx: 0.004, rz: 0.004, c: skin }], 9, M.skin);
    g.bone = 1; g.box(-0.05, -0.015, -0.04, 0.05, 0.015, 0.03, skin, M.skin, 0.2); for (let k = 0; k < 5; k++) g.box(-0.04 + k * 0.018, 0.012, -0.045, -0.028 + k * 0.018, 0.026, -0.034, bone, 0); g.box(-0.045, 0.014, -0.03, 0.045, 0.02, 0.028, meat, wet);
    for (const b of [2, 3]) { g.bone = b; g.ball(0, 0, 0, 0.017, 0.017, 0.017, hex(0xe8e4d0), M.skin, 8, 6); g.ball(0, 0, -0.012, 0.008, 0.008, 0.007, hex(0x7a2418), 0, 6, 4); g.rod('z', -0.045, -0.012, 0, 0, 0.004, meat, wet, 5); }
    for (let b = 4; b < 8; b++) { g.bone = b; g.box(-0.032, -0.006, -0.024, 0.032, 0.006, 0.024, bone, M.skin, 0.35); g.box(-0.024, -0.012, -0.018, 0.024, -0.005, 0.018, meat, wet); }
    for (let b = 8; b < BITS; b++) { g.bone = b; const s = 0.016 + (b % 3) * 0.008; g.ball(0, 0, 0, s * 1.4, s, s, b % 2 ? meat : dark, wet, 6, 4); g.ball(s, 0.004, s * 0.5, s * 0.8, s * 0.7, s * 0.9, meat, wet, 5, 3); }
  } else if (kind === 'planks') { const c = hex(0xb08a54); for (let b = 0; b < BITS; b++) { g.bone = b; const l = 0.12 + (b % 5) * 0.07; g.box(-l, -0.02, -0.05 - (b % 3) * 0.02, l, 0.02, 0.05, shade(c, 0.7 + (b % 4) * 0.12), M.floor, 0.2); }
  } else { // pieces of a car or a barrel
    const red = kind === 'tin', c = red ? hex(0x8a2418) : hex(0x3a3634), soot = hex(0x1a1716); for (let b = 0; b < BITS; b++) { g.bone = b; if (!red && b < 2) { g.rod('x', -0.12, 0.12, 0, 0, 0.3, hex(0x131314), M.cloth, 12); g.rod('x', -0.13, 0.13, 0, 0, 0.15, hex(0x5a5c5e), M.metal, 8); } else if (!red && b === 2) g.box(-0.6, -0.02, -0.45, 0.6, 0.02, 0.45, c, M.metal, 0.1); else if (red && !b) g.rod('y', -0.012, 0.012, 0, 0, 0.27, c, M.metal, 12); else { const s = 0.06 + (b % 4) * 0.045; g.box(-s, -0.012, -s * 0.7, s, 0.012, s * 0.6, b % 2 ? c : soot, M.metal, 0.4); g.box(-s * 0.4, 0, -s * 0.4, s, s * 0.35, -s * 0.3, soot, M.metal, 0.3); } }
  } return g;
}
