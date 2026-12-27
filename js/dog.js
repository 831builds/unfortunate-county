// The dogs: the same eleven bones as everybody else, standing on all four of them.
import { Geo, M, hex, shade } from './geo.js';
import { clamp, lerp, smooth, seeded } from './math.js';
export const JOINT = [[0, 0.52, 0.27], [0, 0.54, -0.06], [0, 0.63, -0.33], [-0.09, 0.47, -0.2], [-0.09, 0.26, -0.18], [0.09, 0.47, -0.2], [0.09, 0.26, -0.18], [-0.09, 0.47, 0.3], [-0.09, 0.26, 0.37], [0.09, 0.47, 0.3], [0.09, 0.26, 0.37]];
export const HULL = [[-0.13, -0.13, -0.3, 0.13, 0.12, 0.16], [-0.15, -0.17, -0.26, 0.15, 0.14, 0.06], [-0.11, -0.12, -0.33, 0.11, 0.17, 0.08], [-0.06, -0.24, -0.07, 0.05, 0.03, 0.07], [-0.05, -0.27, -0.08, 0.05, 0.02, 0.06], [-0.05, -0.24, -0.07, 0.06, 0.03, 0.07], [-0.05, -0.27, -0.08, 0.05, 0.02, 0.06], [-0.07, -0.24, -0.1, 0.05, 0.04, 0.12], [-0.05, -0.27, -0.09, 0.05, 0.02, 0.07], [-0.05, -0.24, -0.1, 0.07, 0.04, 0.12], [-0.05, -0.27, -0.09, 0.05, 0.02, 0.07]];
export function dogMesh() {
  const g = new Geo(); g.caps = true; const R = seeded(4242), fur = hex(0x4a3c30), dark = shade(fur, 0.55), gore = hex(0x3e0f0c), bone = hex(0xb8ac8c), f = (k = 1) => () => R() < 0.07 ? shade(gore, 0.9 + R() * 0.6) : shade(fur, k * (0.78 + R() * 0.35));
  const r = (z, y, rx, ry, w, c = f()) => ({ y: -z, z: y, rx, rz: ry, c, a: 0, b: 1, w }); // lying down: from the tail to the neck
  g.loft([r(0.42, 0.53, 0.03, 0.04, 0), r(0.38, 0.53, 0.085, 0.09, 0), r(0.29, 0.52, 0.112, 0.115, 0), r(0.16, 0.51, 0.1, 0.1, 0.2), r(0.05, 0.505, 0.108, 0.115, 0.6), r(-0.06, 0.5, 0.128, 0.15, 1), r(-0.17, 0.5, 0.13, 0.155, 1), r(-0.26, 0.53, 0.095, 0.115, 1), r(-0.33, 0.6, 0.07, 0.08, 1), r(-0.36, 0.63, 0.05, 0.055, 1)], 12, M.leaf, 'z');
  for (const s of [-1, 1]) for (let q = 0; q < 4; q++) { g.bone = 1; g.loft([{ y: 0.41, x: s * 0.118, z: -0.13 + q * 0.055, rx: 0.006, c: bone }, { y: 0.5, x: s * 0.13, z: -0.13 + q * 0.055, rx: 0.008, c: bone }, { y: 0.57, x: s * 0.108, z: -0.12 + q * 0.055, rx: 0.005, c: bone }], 5, 0); } // it has not been fed
  g.bone = 1; g.loft([{ y: 0.545, z: -0.335, rx: 0.085, rz: 0.075, c: hex(0xa02a22) }, { y: 0.58, z: -0.345, rx: 0.083, rz: 0.073, c: hex(0xa02a22) }], 12, M.cloth); g.rod('z', 0.42, 0.428, 0, 0.53, 0.02, hex(0xd8b84a), M.metal, 8); // a collar with a tag. It's a good tag
  // head: skull, muzzle, a jaw that hangs, ears
  const h = (z, y, rx, ry, c = f()) => ({ y: -z, z: y, rx, rz: ry, c, a: 2 }); g.loft([h(-0.31, 0.66, 0.05, 0.05), h(-0.34, 0.69, 0.082, 0.08), h(-0.4, 0.7, 0.09, 0.085), h(-0.46, 0.69, 0.075, 0.068), h(-0.5, 0.672, 0.048, 0.046), h(-0.58, 0.662, 0.042, 0.038), h(-0.63, 0.66, 0.034, 0.03, dark), h(-0.645, 0.66, 0.01, 0.01, dark)], 10, M.leaf, 'z');
  g.loft([h(-0.42, 0.61, 0.045, 0.02), h(-0.5, 0.592, 0.036, 0.016), h(-0.6, 0.575, 0.028, 0.012), h(-0.61, 0.575, 0.006, 0.006)], 8, M.leaf, 'z'); g.bone = 2; g.box(-0.03, 0.598, -0.6, 0.03, 0.63, -0.44, hex(0x2a0808), M.cloth);
  for (const x of [-0.028, -0.014, 0.014, 0.028]) for (const z of [-0.6, -0.56, -0.52]) { g.box(x - 0.004, 0.622, z - 0.004, x + 0.004, 0.642, z + 0.004, bone); g.box(x * 0.85 - 0.004, 0.59, z, x * 0.85 + 0.004, 0.606, z + 0.008, bone); }
  for (const s of [-1, 1]) { g.ball(s * 0.048, 0.718, -0.458, 0.015, 0.014, 0.012, hex(0xe8efa8), M.glow, 6, 4); g.loft([{ y: 0.745, x: s * 0.06, z: -0.375, rx: 0.028, rz: 0.012, c: dark }, { y: 0.8, x: s * 0.075, z: -0.37, rx: 0.02, rz: 0.009, c: dark }, { y: s > 0 ? 0.84 : 0.81, x: s * 0.085, z: -0.37, rx: 0.004, rz: 0.003, c: dark }], 6, M.leaf); } // one ear is shorter
  // legs, and what is left of the tail
  for (const s of [-1, 1]) for (const [U, z0, zk, zf, big] of [[s < 0 ? 3 : 5, -0.2, -0.18, -0.19, 0.9], [s < 0 ? 7 : 9, 0.3, 0.37, 0.33, 1.15]]) { const x = s * 0.09, l = (y, z, q, w) => ({ y, x, z, rx: q * 0.85, rz: q, c: f(0.95), a: U, b: U + 1, w }); g.loft([l(0.53, z0, 0.03, 0), l(0.5, z0, 0.06 * big, 0), l(0.42, z0 + (zk - z0) * 0.3, 0.056 * big, 0), l(0.32, zk - (zk - z0) * 0.3, 0.036, 0.2), l(0.26, zk, 0.03, 0.55), l(0.2, (zk + zf) / 2, 0.025, 1), l(0.06, zf, 0.021, 1), l(0.035, zf - 0.012, 0.028, 1), l(0.004, zf - 0.02, 0.032, 1)], 8, M.leaf); g.bone = U + 1; g.box(x - 0.026, 0, zf - 0.07, x + 0.026, 0.035, zf + 0.01, dark, M.leaf, 0.2); }
  g.loft([{ y: 0.56, z: 0.4, rx: 0.022, c: f(), a: 0 }, { y: 0.6, z: 0.47, rx: 0.018, c: f(), a: 0 }, { y: 0.655, z: 0.5, rx: 0.012, c: f(), a: 0 }, { y: 0.67, z: 0.5, rx: 0.006, c: bone, a: 0 }], 6, M.leaf);
  return g;
}
const { sin, cos, max, PI } = Math;
export function poseDog(put, mix, z, time) { // answers the hips: height, three turns, and how far forward
  const p = z.phase, w = clamp(z.pace, 0, 1), run = clamp(z.pace - 1, 0, 1), S = z.seed, br = sin(time * 3 + S * 30), a = lerp(0.45, 0.85, run) * w, ph = lerp(PI * 0.5, 0.5, run); // a trot uses the legs crosswise, a gallop in pairs
  const leg = (u, o, back) => { const t = p + o, s = sin(t), c = cos(t); put(u, s * a + (back ? 0.1 : 0)); put(u + 1, (back ? 0.2 : -0.1) + (back ? 1 : -1) * max(0, c) * (0.5 + 0.5 * run) * w); }; leg(3, 0, false); leg(5, lerp(PI, 0.5, run), false); leg(7, lerp(PI, PI + 0.3, run), true); leg(9, lerp(0, PI + ph, run), true);
  put(1, 0.05 * br * (1 - w) + 0.22 * sin(p + 0.8) * run, 0.06 * sin(p) * w); put(2, 0.12 + 0.05 * br - 0.1 * sin(p + 0.8) * run, 0.35 * sin(time * 1.3 + S * 40) * (1 - w), 0.12 * sin(time * 0.8 + S * 9)); let y = 0.52 + 0.045 * Math.abs(sin(p)) * w + 0.03 * sin(p * 1) * run, rx = -0.1 * sin(p + 0.3) * run, rz = 0, dz = 0;
  if (z.at >= 0) { const t = z.at, k = smooth(t / 0.2) * (1 - smooth((t - 0.2) / 0.2)), j = smooth((t - 0.22) / 0.16) * (1 - smooth((t - 0.5) / 0.4)); rx += 0.18 * k + 0.4 * j; y += 0.16 * j - 0.07 * k; dz -= 0.35 * j; mix(3, j, 1.2); mix(5, j, 1.1); mix(2, max(k, j), -0.25 * k + 0.35 * j); }
  if (z.hit > 0) { rz += 0.3 * z.hit * (S > 0.5 ? 1 : -1); }
  if (z.fall > 0) { const k = smooth(z.fall * 2.2), s = S > 0.5 ? 1 : -1; rz = lerp(rz, 1.5 * s, k); y = lerp(y, 0.13, k); rx = lerp(rx, 0, k); mix(3, k, 0.5); mix(5, k, 0.9); mix(7, k, -0.4); mix(9, k, -0.7); mix(4, k, -0.4); mix(6, k, -0.7); mix(8, k, 0.6); mix(10, k, 0.4); mix(2, k, -0.2, 0, -0.35 * s); }
  return [y, rx, rz, dz];
}
