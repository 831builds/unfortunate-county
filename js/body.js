// People, living and otherwise: one skeleton of eleven bones, soft skin over it, and every movement worked out from numbers.
// The same bones are used to draw a zombie and to decide what a tap hit, so what you touch is what you hit.
import { Geo, M, hex, shade } from './geo.js';
import { joint, clamp, lerp, smooth, seeded } from './math.js';

export const BONES = 11, PAL = 16; // the drawing gets five extra: the stumps, which stay folded away until they're needed
export const B = { hips: 0, chest: 1, head: 2, uaL: 3, faL: 4, uaR: 5, faR: 6, thL: 7, shL: 8, thR: 9, shR: 10 };
export const PARTS = ['head', 'body', 'armL', 'armR', 'legL', 'legR'];
export const PART_OF = [1, 1, 0, 2, 2, 3, 3, 4, 4, 5, 5]; // which part each bone belongs to
export const LOST = [1, 0, 2, 4, 8, 16]; // a bit for each part that can come off
export const JOINT = [[0, 0.95, 0], [0, 1.12, 0], [0, 1.5, -0.01], [-0.205, 1.41, 0], [-0.235, 1.12, 0], [0.205, 1.41, 0], [0.235, 1.12, 0], [-0.1, 0.93, 0], [-0.105, 0.49, 0], [0.1, 0.93, 0], [0.105, 0.49, 0]];
const PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9];
const REST = JOINT.map((j, k) => PARENT[k] < 0 ? j : j.map((v, i) => v - JOINT[PARENT[k]][i]));
// A box around each bone, measured from its joint: what a shot is tested against
export const HULL = [[-0.18, -0.14, -0.13, 0.18, 0.2, 0.13], [-0.2, 0.02, -0.13, 0.2, 0.37, 0.13], [-0.1, 0.0, -0.13, 0.1, 0.31, 0.12], [-0.07, -0.3, -0.07, 0.06, 0.06, 0.07], [-0.055, -0.43, -0.07, 0.055, 0.03, 0.06], [-0.06, -0.3, -0.07, 0.07, 0.06, 0.07], [-0.055, -0.43, -0.07, 0.055, 0.03, 0.06], [-0.09, -0.46, -0.1, 0.09, 0.02, 0.1], [-0.075, -0.5, -0.17, 0.075, 0.04, 0.09], [-0.09, -0.46, -0.1, 0.09, 0.02, 0.1], [-0.075, -0.5, -0.17, 0.075, 0.04, 0.09]];

// --- what they wear ---
export const KINDS = [
  { name: 'bathrobe', skin: 0x8f9a78, top: 0x8fa8b8, legs: 0x8f9a78, shoe: 0x9a7a8a, hair: 0x4a4038, robe: 1 },
  { name: 'road crew', skin: 0x93a07c, top: 0xd8762a, legs: 0x3a4456, shoe: 0x4a3526, hair: 0x2c2622, vest: 1, hat: 0xe0b83a },
  { name: 'office', skin: 0xa0a58a, top: 0xc8ccc8, legs: 0x34363c, shoe: 0x1c1a1a, hair: 0x6a5a40, tie: 0x8a2a30 },
  { name: 'jogger', skin: 0x8a9a80, top: 0xa8406a, legs: 0x8a9a80, shoe: 0xd0d4d8, hair: 0x8a6a3a, shorts: 0x2a2c3a, band: 0xd8d070, bare: 1 },
  { name: 'fry cook', skin: 0x9aa384, top: 0xb03a30, legs: 0x4a4640, shoe: 0x201e1e, hair: 0x3a2a20, apron: 0xd0c8b4, visor: 0xb03a30 },
];
export const CREW = [ // the living
  { name: 'amber', skin: 0xc58c68, top: 0xc98a2c, legs: 0x3a4250, shoe: 0x4a3526, hair: 0x3a281c, pack: 0x5a4a30, alive: 1 },
  { name: 'teal', skin: 0x8a5a40, top: 0x2f8f88, legs: 0x4a4238, shoe: 0x2a2a2e, hair: 0x1c1614, pack: 0x3a4a40, alive: 1, cap: 0x1f5f5a },
  { name: 'coral', skin: 0xe0ac88, top: 0xc8564a, legs: 0x2e3a4a, shoe: 0x5a4030, hair: 0x9a5a2a, pack: 0x4a3a3a, alive: 1 },
  { name: 'violet', skin: 0xa87050, top: 0x7a5ab0, legs: 0x3a3a3e, shoe: 0x3a3028, hair: 0x241a18, pack: 0x3a3450, alive: 1, cap: 0x4a3478 },
];
export const TINT = ['#f0b040', '#46c8bc', '#f07a6a', '#a88af0'];

export function bodyMesh(k, seed = 1) {
  const g = new Geo(), R = seeded(seed * 7919 + 13), dead = !k.alive, c = h => { const q = hex(h); if (!dead) return shade(q, 0.8); const l = q[0] * 0.3 + q[1] * 0.55 + q[2] * 0.15; return q.map(v => (v * 0.68 + l * 0.32) * 0.74); }, skin = c(k.skin), top = c(k.top), legs = c(k.legs), hair = c(k.hair), gore = hex(0x3e0f0c);
  const dirty = (q, lo = 0.62) => dead ? () => shade(q, lo + R() * (1.05 - lo)) : () => shade(q, 0.92 + R() * 0.12); // old clothes are patchy
  const blot = (q, much = 0.14) => dead ? () => R() < much ? shade(gore, 0.6 + R() * 0.8) : shade(q, 0.66 + R() * 0.38) : dirty(q);
  // hips, waist and chest are one piece that bends
  const lo = k.shorts ? c(k.shorts) : k.legs === k.skin ? top : legs, T = k.robe || k.vest || k.tie ? (s, col) => { const front = s > 0.66 && s < 0.84; return front ? k.robe ? shade(skin, 0.9) : k.vest ? hex(0x4a4c50) : col() : col(); } : (s, col) => col(), ct = blot(top);
  const ring = (y, rx, rz, w, q) => ({ y, rx, rz, c: q, a: B.hips, b: B.chest, w });
  const stripe = k.vest ? hex(0xe8ecd0) : null, tc = s => T(s, ct), sc = s => stripe || tc(s);
  g.loft([ring(0.845, 0.05, 0.05, 0, dirty(lo)), ring(0.855, 0.155, 0.105, 0, dirty(lo)), ring(0.92, 0.172, 0.12, 0, dirty(lo)), ring(0.985, 0.165, 0.115, 0, dirty(lo)), ring(0.99, 0.172, 0.12, 0, tc), ring(1.05, 0.162, 0.113, 0.25, tc), ring(1.1, 0.16, 0.11, 0.5, sc), ring(1.14, 0.163, 0.112, 0.7, sc), ring(1.145, 0.165, 0.113, 0.72, tc), ring(1.24, 0.183, 0.12, 1, tc), ring(1.33, 0.2, 0.124, 1, tc), ring(1.41, 0.19, 0.115, 1, tc), ring(1.46, 0.125, 0.09, 1, tc), ring(1.475, 0.075, 0.07, 1, tc)], 14, M.cloth);
  if (k.robe) { const q = blot(top, 0.08), r = (y, rx, rz) => ({ y, rx, rz, c: q, a: B.hips }); g.loft([r(0.56, 0.24, 0.2), r(0.7, 0.225, 0.18), r(0.9, 0.195, 0.145), r(1.0, 0.178, 0.126), r(1.04, 0.176, 0.124)], 14, M.cloth); g.loft([r(1.0, 0.18, 0.13), r(1.005, 0.187, 0.135), r(1.05, 0.187, 0.135), r(1.055, 0.18, 0.13)].map(q2 => ({ ...q2, c: shade(top, 0.55), w: 0.2, b: B.chest })), 12, M.cloth); }
  if (k.tie) { g.bone = B.chest; const t = c(k.tie); g.box(-0.022, 1.12, -0.135, 0.022, 1.42, -0.108, t, M.cloth, 0.3); g.box(-0.026, 1.4, -0.13, 0.026, 1.45, -0.085, shade(t, 0.8), M.cloth); g.box(0.06, 1.2, -0.135, 0.13, 1.29, -0.115, hex(0xe8e8e8), 0); }
  if (k.apron) { const q = blot(c(k.apron), 0.3); g.bone = B.chest; g.loft([{ y: 1.14, rx: 0.13, rz: 0.122, c: q }, { y: 1.38, rx: 0.1, rz: 0.128, c: q }], 10, M.cloth, 'y', 0.5); g.bone = B.hips; g.loft([{ y: 0.62, rx: 0.17, rz: 0.13, z: -0.03, c: q }, { y: 0.98, rx: 0.165, rz: 0.125, z: -0.01, c: q }], 10, M.cloth, 'y', 0.3); }
  if (k.vest) { g.bone = B.chest; for (const x of [-0.12, 0.12]) g.box(x - 0.025, 1.16, -0.135, x + 0.025, 1.43, -0.105, hex(0xe8ecd0), M.cloth); }
  if (k.pack) { g.bone = B.chest; const p = c(k.pack); g.loft([{ y: 1.06, z: 0.17, rx: 0.02, rz: 0.02, c: p }, { y: 1.07, z: 0.17, rx: 0.13, rz: 0.08, c: p }, { y: 1.3, z: 0.18, rx: 0.14, rz: 0.09, c: shade(p, 1.15) }, { y: 1.42, z: 0.16, rx: 0.1, rz: 0.06, c: p }, { y: 1.43, z: 0.16, rx: 0.01, rz: 0.01, c: p }], 10, M.cloth, 'y', 0.45); for (const x of [-0.11, 0.11]) g.box(x - 0.02, 1.12, -0.132, x + 0.02, 1.44, -0.1, shade(p, 0.8), M.cloth); g.box(-0.1, 1.02, 0.1, 0.1, 1.07, 0.26, hex(0x8a8a70), M.cloth); }
  // stumps, hidden until something comes off
  for (const [b, x, y, r] of [[B.chest, -0.178, 1.395, 0.05], [B.chest, 0.178, 1.395, 0.05], [B.hips, -0.098, 0.875, 0.068], [B.hips, 0.098, 0.875, 0.068], [B.chest, 0, 1.475, 0.052]]) if (dead) { g.bone = !x ? 11 : b === B.chest ? (x < 0 ? 12 : 13) : x < 0 ? 14 : 15; const s = Math.sign(x), leg = b === B.hips, nk = !x; g.ball(x + (leg || nk ? 0 : s * 0.012), y + (leg ? -0.012 : nk ? 0.012 : 0), 0, r, r, r, () => shade(gore, 0.6 + R()), M.gore, 8, 5); const bone = hex(0xd8cfb0); if (leg) g.rod('y', y - 0.105, y - 0.02, x, 0, 0.017, bone, 0, 6); else if (nk) g.rod('y', y, y + 0.055, 0, 0, 0.018, bone, 0, 6); else g.rod('y', y - 0.085, y, x + s * 0.024, 0, 0.013, bone, 0, 6); }
  // the head
  const hs = () => dead ? shade(skin, 0.78 + R() * 0.3) : skin, hr = (y, rx, rz, z = 0, q = hs) => ({ y, rx, rz, z, c: q, a: B.head });
  g.loft([{ y: 1.42, rx: 0.06, rz: 0.062, c: hs, a: B.chest }, { y: 1.47, rx: 0.053, rz: 0.056, c: hs, a: B.chest, b: B.head, w: 0.5 }, { y: 1.54, rx: 0.05, rz: 0.055, c: hs, a: B.head }], 9, M.skin);
  g.loft([hr(1.512, 0.012, 0.012, -0.055), hr(1.516, 0.04, 0.038, -0.048), hr(1.54, 0.058, 0.066, -0.03), hr(1.575, 0.07, 0.085, -0.016), hr(1.62, 0.077, 0.096, -0.006), hr(1.665, 0.081, 0.1, 0), hr(1.71, 0.08, 0.1, 0.004), hr(1.75, 0.068, 0.086, 0.006), hr(1.778, 0.042, 0.054, 0.007), hr(1.788, 0.004, 0.004, 0.007)], 12, M.skin);
  g.bone = B.head; const eye = dead ? hex(0xe8efa8) : hex(0xf0ece4);
  for (const s of [-1, 1]) { if (dead) g.ball(s * 0.033, 1.645, -0.078, 0.023, 0.02, 0.016, hex(0x2c2420), M.skin, 7, 4); g.ball(s * 0.033, 1.645, -0.086, 0.0135, 0.012, 0.012, eye, dead ? M.glow : 0, 7, 4); g.ball(s * 0.033, 1.644, -0.097, 0.0055, 0.0065, 0.004, dead ? hex(0x8a2a1a) : hex(0x2a1c14), 0, 6, 4); g.box(s * 0.033 - 0.022, 1.664, -0.099, s * 0.033 + 0.022, 1.674, -0.08, dead ? shade(skin, 0.5) : hair, M.skin); g.ball(s * 0.081, 1.635, 0.005, 0.012, 0.026, 0.018, shade(skin, 0.85), M.skin, 6, 4); }
  g.loft([hr(1.605, 0.018, 0.016, -0.09), hr(1.615, 0.017, 0.022, -0.092), hr(1.65, 0.009, 0.012, -0.09), hr(1.668, 0.002, 0.002, -0.088)], 7, M.skin); // nose
  if (dead) { g.ball(0.004, 1.562, -0.083, 0.031, 0.02, 0.016, hex(0x240808), M.gore, 8, 5); for (const x of [-0.018, -0.006, 0.007, 0.018]) { g.box(x - 0.004, 1.566, -0.1, x + 0.004, 1.578, -0.092, hex(0xcfc48c), 0); if (x !== -0.006) g.box(x - 0.004, 1.546, -0.099, x + 0.004, 1.556, -0.091, hex(0xb8ac78), 0); } g.box(-0.012, 1.515, -0.094, 0.02, 1.545, -0.082, gore, M.gore, 0.3); g.ball(0.05, 1.7, -0.066, 0.022, 0.016, 0.014, gore, M.gore, 6, 4); } else g.box(-0.02, 1.566, -0.1, 0.02, 1.572, -0.09, shade(skin, 0.55), M.skin);
  const hh = () => shade(hair, 0.7 + R() * 0.5); if (!k.hat) g.loft([hr(1.64, 0.083, 0.06, 0.045, hh), hr(1.69, 0.088, 0.09, 0.022, hh), hr(1.735, 0.085, 0.099, 0.009, hh), hr(1.775, 0.062, 0.078, 0.01, hh), hr(1.8, 0.03, 0.04, 0.01, hh), hr(1.806, 0.002, 0.002, 0.01, hh)], 11, M.leaf);
  if (k.hat) { const q = c(k.hat); g.loft([hr(1.695, 0.12, 0.14, -0.012, q), hr(1.705, 0.122, 0.142, -0.012, q), hr(1.712, 0.094, 0.112, 0.004, q), hr(1.76, 0.088, 0.106, 0.004, q), hr(1.805, 0.06, 0.075, 0.004, q), hr(1.82, 0.003, 0.003, 0.004, q)], 12, M.metal); g.box(-0.012, 1.74, -0.1, 0.012, 1.822, 0.1, shade(q, 0.85), M.metal, 0.4); }
  if (k.band) g.loft([hr(1.69, 0.086, 0.105, 0.002, c(k.band)), hr(1.715, 0.087, 0.106, 0.004, c(k.band))], 12, M.cloth);
  const peak = k.cap || k.visor; if (peak) { const q = c(peak); g.loft([hr(1.7, 0.09, 0.107, 0.004, q), hr(1.72, 0.09, 0.107, 0.004, q), hr(1.77, 0.074, 0.088, 0.008, q), hr(1.808, 0.03, 0.036, 0.008, q), hr(1.812, 0.002, 0.002, 0.008, q)], 12, M.cloth); g.loft([{ y: 1.7, rx: 0.07, rz: 0.065, z: -0.12, c: q, a: B.head }, { y: 1.712, rx: 0.068, rz: 0.062, z: -0.118, c: q, a: B.head }], 9, M.cloth); }
  // arms and legs, one piece each, soft at the elbow and knee
  for (const s of [-1, 1]) {
    const U = s < 0 ? B.uaL : B.uaR, F = U + 1, x = y => s * (0.205 + (1.41 - y) * 0.1), short = k.bare || k.apron, sl = blot(top, 0.1), sk = dead ? blot(skin, 0.1) : hs, cut = dead && R() < 0.5 ? 1.02 : 0.9, r = (y, q, w, col) => ({ y, x: x(y), rx: q, rz: q * 1.08, c: col, a: U, b: F, w });
    const sleeve = short ? 1.24 : cut, rr = [r(1.462, 0.01, 0, sl), r(1.455, 0.045, 0, sl), r(1.42, 0.064, 0, sl), r(1.34, 0.058, 0, sl)]; if (short) rr.push(r(sleeve, 0.06, 0, sl), r(sleeve - 0.002, 0.044, 0, sk), r(1.17, 0.042, 0.2, sk), r(1.12, 0.042, 0.5, sk), r(1.07, 0.041, 0.85, sk)); else rr.push(r(1.24, 0.052, 0, sl), r(1.17, 0.05, 0.2, sl), r(1.12, 0.049, 0.5, sl), r(1.07, 0.048, 0.85, sl), r(sleeve, 0.044, 1, sl), r(sleeve - 0.002, 0.036, 1, sk)); rr.push(r(0.86, 0.029, 1, sk), r(0.83, 0.028, 1, sk), r(0.82, 0.004, 1, sk)); g.loft(rr, 9, M.cloth);
    g.bone = F; const hx = x(0.78); g.ball(hx, 0.79, -0.004, 0.024, 0.048, 0.038, sk, M.skin, 8, 5); for (let q = 0; q < 4; q++) { const z = -0.032 + q * 0.019, bend = dead ? -0.012 * (q % 2) : 0; g.loft([{ y: 0.695 + (q % 3) * 0.008, x: hx - s * 0.012 + bend, z: z * 0.9, rx: 0.004, c: dead ? hex(0x3a3424) : sk, a: F }, { y: 0.72, x: hx - s * 0.006, z, rx: 0.0085, c: sk, a: F }, { y: 0.765, x: hx, z, rx: 0.01, c: sk, a: F }], 5, M.skin); } g.loft([{ y: 0.735, x: hx - s * 0.018, z: -0.05, rx: 0.007, c: sk, a: F }, { y: 0.79, x: hx - s * 0.006, z: -0.034, rx: 0.012, c: sk, a: F }], 5, M.skin);
    const Th = s < 0 ? B.thL : B.thR, Sh = Th + 1, lx = y => s * (0.098 + (0.93 - y) * 0.012), l = (y, q, w, col, dz = 0) => ({ y, x: lx(y), z: dz, rx: q * 0.94, rz: q, c: col, a: Th, b: Sh, w }), lg = blot(legs, 0.08), bare = k.legs === k.skin, hem = k.shorts ? 0.66 : bare ? 2 : dead && R() < 0.4 ? 0.3 : 0.1, up = k.shorts ? dirty(c(k.shorts)) : lg, col = y => y > hem || !k.shorts && y > 0.2 && hem < 0.2 ? up : bare || k.shorts ? dead ? blot(skin, 0.08) : hs : lg;
    const L = [l(0.95, 0.02, 0, up), l(0.94, 0.075, 0, up), l(0.88, 0.09, 0, up), l(0.76, 0.082, 0, up), l(0.66, 0.075, 0, up)]; if (k.shorts) L.push(l(0.658, 0.062, 0, sk)); L.push(l(0.56, 0.062, 0.12, col(0.56)), l(0.49, 0.059, 0.5, col(0.49), -0.004), l(0.42, 0.057, 0.88, col(0.42)), l(0.32, 0.056, 1, col(0.32), 0.01)); if (hem === 0.3) L.push(l(0.29, 0.058, 1, lg, 0.01), l(0.288, 0.042, 1, sk, 0.008)); L.push(l(0.18, hem === 0.1 ? 0.052 : 0.036, 1, hem === 0.1 ? lg : sk, 0.004), l(0.085, hem === 0.1 ? 0.056 : 0.034, 1, hem === 0.1 ? lg : sk)); g.loft(L, 10, M.cloth);
    g.bone = Sh; const sh = c(k.shoe), X = lx(0); g.loft([{ y: 0, x: X, z: -0.05, rx: 0.044, rz: 0.12, c: shade(sh, 0.4), a: Sh }, { y: 0.022, x: X, z: -0.05, rx: 0.046, rz: 0.124, c: shade(sh, 0.5), a: Sh }, { y: 0.024, x: X, z: -0.05, rx: 0.042, rz: 0.118, c: sh, a: Sh }, { y: 0.06, x: X, z: -0.03, rx: 0.041, rz: 0.09, c: sh, a: Sh }, { y: 0.1, x: X, z: 0.004, rx: 0.042, rz: 0.05, c: sh, a: Sh }, { y: 0.12, x: X, z: 0.006, rx: 0.036, rz: 0.044, c: sh, a: Sh }], 10, M.cloth);
  }
  return g;
}

// --- how they move. Each call fills eleven bones, in the world. `z` is anything with x, y, z, yaw and the numbers below ---
//  phase: how far along the step is · pace: 0 standing, 1 walking, 2 running · seed · size · lost: parts that are gone
//  crawl, hit, fall: 0 to 1, already smoothed · at: seconds into the attack, or -1 · hx, hz: which way the last shot pushed
const A = new Float32Array(BONES * 3); // angles x, y, z for each bone
const put = (b, x, y = 0, z = 0) => { A[b * 3] = x; A[b * 3 + 1] = y; A[b * 3 + 2] = z; };
const add = (b, x, y = 0, z = 0) => { A[b * 3] += x; A[b * 3 + 1] += y; A[b * 3 + 2] += z; };
const mix = (b, k, x, y = 0, z = 0) => { A[b * 3] = lerp(A[b * 3], x, k); A[b * 3 + 1] = lerp(A[b * 3 + 1], y, k); A[b * 3 + 2] = lerp(A[b * 3 + 2], z, k); };
const { sin, cos, max, abs, PI } = Math;

function finish(out, z, y, rx, ry, rz, dx, dz) {
  const s = z.size || 1, c0 = cos(-z.yaw), s0 = sin(-z.yaw); joint(out, 0, null, 0, z.x + (dx * c0 + dz * s0), (z.y || 0) + y * s, z.z + (-dx * s0 + dz * c0), rx, -z.yaw + ry, rz);
  if (s !== 1) for (let i = 0; i < 12; i++) if (i % 4 !== 3) out[i] *= s;
  for (let b = 1; b < BONES; b++) { const r = REST[b], a = b * 3; joint(out, b * 12, out, PARENT[b] * 12, r[0], r[1], r[2], A[a], A[a + 1], A[a + 2]); }
  return out;
}

export function poseZombie(out, z, time) {
  const p = z.phase, w = clamp(z.pace, 0, 1), run = clamp(z.pace - 1, 0, 1), S = z.seed, s1 = sin(p), c1 = cos(p), lag = 0.25 + 0.5 * S, side = S > 0.5 ? 1 : -1, br = sin(time * 1.7 + S * 40);
  // the walk: one good leg, one it drags
  const good = 0.5 + run * 0.35, bad = lerp(0.42, 0.16, lag) + run * 0.5, L = side > 0 ? good : bad, Rr = side > 0 ? bad : good;
  put(B.thL, s1 * L * w + 0.06, 0, -0.04); put(B.shL, -(max(0, c1) * (0.22 + L * 0.75) + 0.12 + run * 0.35) * w - 0.05);
  put(B.thR, -s1 * Rr * w + 0.02, 0, 0.04); put(B.shR, -(max(0, -c1) * (0.22 + Rr * 0.75) + 0.1 + run * 0.35) * w - 0.05);
  const lean = -(0.12 + 0.1 * w + 0.2 * run); put(B.chest, lean * 0.9 + 0.05 * sin(p * 2) * w + 0.02 * br, 0.2 * s1 * w, side * (0.1 + 0.1 * S) - 0.07 * s1 * w);
  put(B.head, 0.22 - 0.12 * w + 0.07 * sin(p * 2 + 1) * w + 0.05 * sin(time * 0.9 + S * 20), 0.25 * sin(time * 0.6 + S * 60) - 0.12 * s1, -side * (0.12 + 0.35 * S * S) + 0.08 * sin(p + 0.6) * w);
  // arms: some reach with both, some with one, some have given up on arms
  const style = (S * 7.3) % 1, reach = 0.35 + w * 0.65, up = 1.32 + 0.1 * br, both = style < 0.55, one = !both && style < 0.85;
  put(B.uaL, (both || one && side < 0 ? up * reach + 0.1 * sin(p + 1) : -0.3 * s1 * w + 0.12), 0, -0.06 - 0.05 * br); put(B.faL, both || one && side < 0 ? 0.3 + 0.18 * sin(time * 2.1 + S * 9) : 0.25 + 0.15 * w);
  put(B.uaR, (both || one && side > 0 ? (up - 0.14) * reach + 0.1 * sin(p + 2.4) : 0.3 * s1 * w + 0.1), 0, 0.06 + 0.05 * br); put(B.faR, both || one && side > 0 ? 0.36 + 0.18 * sin(time * 1.8 + S * 5) : 0.22 + 0.15 * w);
  let y = 0.945 - 0.03 * w - 0.05 * run + 0.022 * abs(c1) * w - 0.012 * (1 - w) * (br + 1), rx = lean * 0.5, ry = -0.1 * s1 * w, rz = 0.06 * s1 * w * side, dx = 0.035 * s1 * w, dz = 0;
  if (z.at >= 0) { // the lunge: arms up and back, then down with everything behind them
    const t = z.at, wind = smooth(t / 0.28) * (1 - smooth((t - 0.28) / 0.14)), hit = smooth((t - 0.26) / 0.14) * (1 - smooth((t - 0.55) / 0.4)), k = clamp(wind + hit, 0, 1);
    mix(B.uaL, k, wind * 2.5 + hit * 1.15, 0, 0.12 * hit); mix(B.uaR, k, wind * 2.35 + hit * 1.05, 0, -0.12 * hit); mix(B.faL, k, 0.75 * wind + 0.28 * hit); mix(B.faR, k, 0.8 * wind + 0.3 * hit);
    add(B.chest, 0.28 * wind - 0.42 * hit); add(B.head, 0.12 * wind + 0.4 * hit); rx += 0.1 * wind - 0.2 * hit; dz -= 0.16 * hit; y -= 0.04 * hit; add(B.thL, 0.45 * hit); add(B.shL, -0.35 * hit); add(B.thR, -0.25 * hit);
  }
  if (z.crawl > 0) { // on the ground, pulling itself along
    const k = smooth(z.crawl), a = sin(p * 0.8), b2 = sin(p * 0.8 + PI); y = lerp(y, 0.17 + 0.015 * abs(a), k); rx = lerp(rx, -1.42, k); rz = lerp(rz, 0.1 * a, k); ry = lerp(ry, 0.12 * a, k); dz = lerp(dz, 0.35, k);
    mix(B.chest, k, 0.38 + 0.05 * a, 0.15 * a, 0.1 * a); mix(B.head, k, 0.85 + 0.06 * sin(time * 3), 0.1 * a, 0.12 * a); const g = z.at >= 0 ? sin(clamp(z.at / 0.7, 0, 1) * PI) * 0.7 : 0;
    mix(B.uaL, k, 2.35 + 0.55 * a - g, 0, 0.35); mix(B.faL, k, 0.5 - 0.45 * a); mix(B.uaR, k, 2.35 + 0.55 * b2 - g, 0, -0.35); mix(B.faR, k, 0.5 - 0.45 * b2); mix(B.thL, k, 0.02 + 0.1 * b2, 0, -0.16); mix(B.shL, k, -0.12 - 0.1 * max(0, b2)); mix(B.thR, k, 0.02 + 0.1 * a, 0, 0.16); mix(B.shR, k, -0.12 - 0.1 * max(0, a));
  }
  if (z.hit > 0) { const k = z.hit * (1 - z.crawl * 0.7), f = z.hx * sin(z.yaw) - z.hz * cos(z.yaw), r = z.hx * cos(z.yaw) + z.hz * sin(z.yaw); add(B.chest, -0.55 * f * k, -0.5 * r * k, -0.4 * r * k); add(B.head, -0.7 * f * k, 0, -0.5 * r * k); rx -= 0.12 * f * k; add(B.uaL, 0.35 * k, 0, -0.4 * k); add(B.uaR, 0.3 * k, 0, 0.45 * k); add(B.thL, -0.12 * k); }
  if (z.fall > 0) { // three ways down
    const t = z.fall, way = z.crawl > 0.5 ? 3 : (S * 13.7 | 0) % 3, k = way === 3 ? smooth(t * 2) : t < 0.55 ? (t / 0.55) ** 2.2 : 1, bounce = way === 3 ? 0 : t > 0.55 ? sin(clamp((t - 0.55) / 0.22, 0, 1) * PI) * 0.05 : 0, f = z.hx * sin(z.yaw) - z.hz * cos(z.yaw) > 0 ? 1 : 0, buckle = sin(clamp(t / 0.55, 0, 1) * PI), limp = smooth(t * 1.6);
    if (way === 3) { mix(B.head, k, 0.1, 0, 0.5); mix(B.uaL, k, 2.4, 0, 0.5); mix(B.uaR, k, 1.9, 0, -0.6); mix(B.chest, k, 0, 0, 0.05); y = lerp(y, 0.12, k); }
    else if (way === 2 || (way === 1 && f)) { y = lerp(y, 0.13, k) + bounce; rx = lerp(rx, -1.5, k); dz = lerp(dz, -0.35, k); mix(B.chest, limp, 0.05, 0.1, 0.05); mix(B.head, limp, 0.1, 0.9 * side, 0.1); mix(B.uaL, limp, 1.9 + S, 0, -0.5); mix(B.uaR, limp, 0.4, 0, 0.6); mix(B.faL, limp, 0.7); mix(B.faR, limp, 0.3); add(B.thL, 0.9 * buckle); add(B.shL, -1.4 * buckle); add(B.thR, 0.7 * buckle); add(B.shR, -1.3 * buckle); mix(B.thL, k, 0.05, 0, -0.18); mix(B.thR, k, 0.25, 0, 0.12); mix(B.shR, k, -0.5); mix(B.shL, k, -0.05); }
    else { y = lerp(y, 0.13, k) + bounce; rx = lerp(rx, 1.5, k); dz = lerp(dz, 0.45, k); mix(B.chest, limp, 0.06, 0, 0.06 * side); mix(B.head, limp, k > 0.95 ? 0.02 : -0.5, 0.7 * side, 0.1); mix(B.uaL, limp, 0.5 + 0.9 * buckle, 0, -1.15 - 0.2 * S); mix(B.uaR, limp, 0.2 + 1.1 * buckle, 0, 1.0); mix(B.faL, limp, 0.5); mix(B.faR, limp, 0.8); add(B.thL, 0.7 * buckle); add(B.shL, -0.9 * buckle); mix(B.thL, k, 0.35, 0, -0.2); mix(B.shL, k, -0.75); mix(B.thR, k, 0.02, 0, 0.25); mix(B.shR, k, -0.06); }
  }
  finish(out, z, y, rx, ry, rz, dx, dz); return out;
}

// Players. pitch: where they look · aim: 0 to 1 while they shoot · down: 0 to 1 · long: a gun for two hands
export function poseCrew(out, z, time) {
  const p = z.phase, w = clamp(z.pace, 0, 1.4), s1 = sin(p), c1 = cos(p), br = sin(time * 2 + z.seed * 9), k = 0.72;
  put(B.thL, s1 * k * w, 0, -0.05); put(B.shL, -(max(0, c1) * 1.15 + 0.25) * w - 0.04); put(B.thR, -s1 * k * w + 0.06, 0, 0.05); put(B.shR, -(max(0, -c1) * 1.15 + 0.25) * w - 0.08);
  const pit = clamp(z.pitch || 0, -0.9, 0.9), kick = z.kick || 0; put(B.chest, -0.1 * w + pit * 0.45 + 0.015 * br + kick * 0.1, -0.3 + 0.1 * s1 * w, 0); put(B.head, 0.04 + pit * 0.4 + 0.05 * w, 0.3 - 0.1 * s1 * w, 0);
  put(B.uaR, 1.0 + pit * 0.25 + kick * 0.25, 0.42, 0.04); put(B.faR, 0.55 - kick * 0.2 + 0.02 * br, 0.12, 0); put(B.uaL, 1.05 + pit * 0.25, -0.42, 0.05); put(B.faL, z.long ? 0.42 : 0.55, -0.4, 0);
  if (z.reload > 0) { const t = sin(z.reload * PI); mix(B.uaL, t, 0.5, -0.2, 0); mix(B.faL, t, 1.5, -0.4, 0); mix(B.faR, t, 1.0, 0.3, 0); add(B.head, -0.25 * t); }
  if (z.toss > 0) { const t = z.toss, a = sin(clamp(t, 0, 1) * PI); mix(B.uaL, a, 2.9 - t * 2.2, 0, -0.2); mix(B.faL, a, 0.9 - t * 0.7); }
  let y = 0.945 - 0.05 * w + 0.045 * abs(c1) * w, rx = -0.05 * w, ry = 0, rz = 0, dz = 0;
  if (z.down > 0) { const d = smooth(z.down); y = lerp(y, 0.2, d); rx = lerp(rx, 0.35, d); mix(B.thL, d, 1.45, 0, -0.25); mix(B.shL, d, -0.55); mix(B.thR, d, 1.3, 0, 0.2); mix(B.shR, d, -0.15); mix(B.chest, d, -0.15 + 0.03 * br, 0, 0.12); mix(B.head, d, -0.2 + 0.08 * br, 0, 0.2); mix(B.uaL, d, 2.6 + 0.25 * sin(time * 4), 0, -0.1); mix(B.faL, d, 0.3 + 0.3 * sin(time * 4 + 1)); mix(B.uaR, d, 0.2, 0, 0.35); mix(B.faR, d, 0.5); dz = lerp(0, 0.1, d); }
  return finish(out, z, y, rx, ry, rz, 0, dz);
}

// The shape's corners are stored where they are when it stands straight, so each bone first takes its own joint back to zero.
// Bones of lost parts shrink to a point at the joint. `only` does the opposite: a loose arm or head, and nothing else.
export function skin(pal, bones, lost = 0, only = -1) {
  for (let b = 0; b < BONES; b++) {
    const o = b * 12, J = JOINT[b], part = PART_OF[b], gone = only < 0 ? lost & LOST[part] : part !== only;
    if (gone) { const root = only < 0 ? firstOf(b) * 12 : ONLY[only] * 12; for (let r = 0; r < 3; r++) { const i = o + r * 4; pal[i] = pal[i + 1] = pal[i + 2] = 0; pal[i + 3] = bones[root + r * 4 + 3]; } continue; }
    for (let r = 0; r < 3; r++) { const i = o + r * 4; pal[i] = bones[i]; pal[i + 1] = bones[i + 1]; pal[i + 2] = bones[i + 2]; pal[i + 3] = bones[i + 3] - bones[i] * J[0] - bones[i + 1] * J[1] - bones[i + 2] * J[2]; }
  }
  for (let k = 0; k < 5; k++) { const b = STUMP[k], o = b * 12, d = (11 + k) * 12, J = JOINT[b], on = only < 0 && lost & LOST[k ? k + 1 : 0]; for (let r = 0; r < 3; r++) { const i = o + r * 4, e = d + r * 4; if (on) { pal[e] = bones[i]; pal[e + 1] = bones[i + 1]; pal[e + 2] = bones[i + 2]; pal[e + 3] = bones[i + 3] - bones[i] * J[0] - bones[i + 1] * J[1] - bones[i + 2] * J[2]; } else { pal[e] = pal[e + 1] = pal[e + 2] = 0; pal[e + 3] = bones[i + 3]; } } }
  return pal;
}
const STUMP = [B.chest, B.chest, B.chest, B.hips, B.hips];
const firstOf = b => b === 4 || b === 6 || b === 8 || b === 10 ? b - 1 : b;
export const ONLY = [B.head, B.chest, B.uaL, B.uaR, B.thL, B.thR]; // the bone a loose part hangs from

// --- what did the shot hit? Answers { t, bone, part } for the closest bone, or null ---
export function hitBody(bones, lost, o, d, most, fat = 0.012) {
  let best = null, m = most; const cx = bones[3] - o[0], cy = bones[7] - o[1], cz = bones[11] - o[2], al = max(0, cx * d[0] + cy * d[1] + cz * d[2]), ax = cx - d[0] * al, ay = cy - d[1] * al, az = cz - d[2] * al; if (ax * ax + ay * ay + az * az > 1.9) return null; // nowhere near
  for (let b = 0; b < BONES; b++) {
    if (lost & LOST[PART_OF[b]]) continue; const q = b * 12, h = HULL[b], s2 = bones[q] ** 2 + bones[q + 4] ** 2 + bones[q + 8] ** 2, x = o[0] - bones[q + 3], y = o[1] - bones[q + 7], z = o[2] - bones[q + 11]; let a = 0, e = m, ok = true;
    for (let i = 0; i < 3 && ok; i++) { const R0 = bones[q + i], R1 = bones[q + 4 + i], R2 = bones[q + 8 + i], p = (x * R0 + y * R1 + z * R2) / s2, v = (d[0] * R0 + d[1] * R1 + d[2] * R2) / s2, inv = 1 / (v || 1e-12); let t0 = (h[i] - fat - p) * inv, t1 = (h[i + 3] + fat - p) * inv; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } if (t0 > a) a = t0; if (t1 < e) e = t1; if (a > e) ok = false; }
    if (ok && a < m) { m = a; best = { t: a, bone: b, part: PART_OF[b] }; }
  }
  return best;
}
