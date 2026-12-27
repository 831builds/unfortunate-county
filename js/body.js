// People, living and otherwise: one skeleton of eleven bones, soft skin over it, and every movement worked out from numbers.
// The same bones are used to draw a zombie and to decide what a tap hit, so what you touch is what you hit.
import { Geo, M, WIDE, hex, shade } from './geo.js';
import { dogMesh, poseDog, JOINT as DOGJ, HULL as DOGH } from './dog.js';
import { OUTFITS, wear, mark, dull, TOP, LEGS, HAIR, ACC, SKIN as SKINC, SHOE, TWO } from './outfits.js';
import { spec, DOG, BRUTE, GULL, four } from './sorts.js';
import { deerMesh, coonMesh, gullMesh, poseGull, JOINT as GULLJ, HULL as GULLH } from './wild.js';
import { LOOK, isBoss, poseBoss } from './bosses.js';
import { joint, clamp, lerp, smooth, seeded } from './math.js';

export const BONES = 11, PAL = 16; // the drawing gets five extra: the stumps, which stay folded away until they're needed
export const B = { hips: 0, chest: 1, head: 2, uaL: 3, faL: 4, uaR: 5, faR: 6, thL: 7, shL: 8, thR: 9, shR: 10 };
export const PARTS = ['head', 'body', 'armL', 'armR', 'legL', 'legR'];
export const PART_OF = [1, 1, 0, 2, 2, 3, 3, 4, 4, 5, 5]; // which part each bone belongs to
export const LOST = [1, 0, 2, 4, 8, 16]; // a bit for each part that can come off
export const JOINT = [[0, 0.95, 0], [0, 1.12, 0], [0, 1.5, -0.01], [-0.205, 1.41, 0], [-0.235, 1.12, 0], [0.205, 1.41, 0], [0.235, 1.12, 0], [-0.1, 0.93, 0], [-0.105, 0.49, 0], [0.1, 0.93, 0], [0.105, 0.49, 0]];
const PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9];
const rest = J => J.map((j, k) => PARENT[k] < 0 ? j : j.map((v, i) => v - J[PARENT[k]][i])), REST = rest(JOINT), DOGR = rest(DOGJ), GULLR = rest(GULLJ), jointsOf = kind => four(kind) ? DOGJ : kind === GULL ? GULLJ : JOINT;
// A box around each bone, measured from its joint: what a shot is tested against
export const HULL = [[-0.18, -0.14, -0.13, 0.18, 0.2, 0.13], [-0.2, 0.02, -0.13, 0.2, 0.37, 0.13], [-0.1, 0.0, -0.13, 0.1, 0.31, 0.12], [-0.07, -0.3, -0.07, 0.06, 0.06, 0.07], [-0.055, -0.43, -0.07, 0.055, 0.03, 0.06], [-0.06, -0.3, -0.07, 0.07, 0.06, 0.07], [-0.055, -0.43, -0.07, 0.055, 0.03, 0.06], [-0.09, -0.46, -0.1, 0.09, 0.02, 0.1], [-0.075, -0.5, -0.17, 0.075, 0.04, 0.09], [-0.09, -0.46, -0.1, 0.09, 0.02, 0.1], [-0.075, -0.5, -0.17, 0.075, 0.04, 0.09]];

// --- what they wear ---
export const KINDS = [
  { name: 'bathrobe', skin: SKINC, top: TOP, legs: SKINC, shoe: SHOE, hair: HAIR, robe: 1 },
  { name: 'road crew', skin: SKINC, top: TOP, legs: LEGS, shoe: SHOE, hair: HAIR, vest: 1, hat: ACC },
  { name: 'office', skin: SKINC, top: TOP, legs: LEGS, shoe: SHOE, hair: HAIR, tie: ACC },
  { name: 'jogger', skin: SKINC, top: TOP, legs: SKINC, shoe: SHOE, hair: HAIR, shorts: LEGS, band: ACC, bare: 1 },
  { name: 'fry cook', skin: SKINC, top: TOP, legs: LEGS, shoe: SHOE, hair: HAIR, apron: TWO, visor: ACC },
  // the special ones, in the order of sorts.js
  { name: 'toga', skin: SKINC, top: TOP, legs: SKINC, shoe: SHOE, hair: HAIR, robe: 1, toga: ACC, bare: 1, cone: [TWO, 0xe8d04a], cup: 1 },
  { name: 'party hat', skin: SKINC, top: TOP, legs: SKINC, shoe: SHOE, hair: HAIR, robe: 1, toga: ACC, bare: 1, cone: [TWO, 0x50d090], cup: 1 },
  { name: 'brute', skin: SKINC, top: TOP, legs: LEGS, shoe: SHOE, hair: HAIR, bare: 1, bulk: 1 },
  { name: 'screamer', skin: SKINC, top: TOP, legs: SKINC, shoe: SHOE, hair: HAIR, robe: 1, gown: 1, long: 1, gape: 1 },
  { name: 'mail carrier', skin: SKINC, top: TOP, legs: SKINC, shoe: 0x1c1a1a, hair: HAIR, shorts: LEGS, bare: 1, cap: LEGS, bag: 0x2e4468 },
  { name: 'dog' }, ...LOOK, { name: 'deer' }, { name: 'raccoon' }, { name: 'gull' }, ...OUTFITS, // from here on: what the ordinary ones wear. See outfits.js
];
export const CREW = [ // the living
  { name: 'amber', skin: 0xc58c68, top: 0xc98a2c, legs: 0x3a4250, shoe: 0x4a3526, hair: 0x3a281c, pack: 0x5a4a30, alive: 1 },
  { name: 'teal', skin: 0x8a5a40, top: 0x2f8f88, legs: 0x4a4238, shoe: 0x2a2a2e, hair: 0x1c1614, pack: 0x3a4a40, alive: 1, cap: 0x1f5f5a },
  { name: 'coral', skin: 0xe0ac88, top: 0xc8564a, legs: 0x2e3a4a, shoe: 0x5a4030, hair: 0x9a5a2a, pack: 0x4a3a3a, alive: 1 },
  { name: 'violet', skin: 0xa87050, top: 0x7a5ab0, legs: 0x3a3a3e, shoe: 0x3a3028, hair: 0x241a18, pack: 0x3a3450, alive: 1, cap: 0x4a3478 },
];
export const TINT = ['#f0b040', '#46c8bc', '#f07a6a', '#a88af0'];

// What got them: a rib or three on show, or a bandage that didn't help. Not on everybody
function scars(g, k, wrap, gore, R) {
  const r = R(), bone = hex(0xb8ac8c), s = R() < 0.5 ? 0.6 : 0.84; if (r < 0.4) { wrap(1.1, 1.27, s, s + 0.085, () => shade(gore, 0.6 + R() * 0.7), { grow: 0.02, m: M.gore }); for (let i = 0; i < 3; i++) wrap(1.125 + i * 0.045, 1.143 + i * 0.045, s + 0.01, s + 0.078, bone, { grow: 0.026, m: M.metal }); }
  else if (r < 0.62) { const w = hex(0x8a8474); for (let i = 0; i < 3; i++) g.loft([{ y: 1.0 + i * 0.045, x: -(0.205 + (0.41 - i * 0.045) * 0.1), rx: 0.05, c: w, a: 4 }, { y: 1.04 + i * 0.045, x: -(0.205 + (0.37 - i * 0.045) * 0.1), rx: 0.052, c: shade(w, 0.8), a: 4 }], 8, M.cloth); }
}
export function bodyMesh(k, seed = 1) {
  if (k.name === 'dog') return dogMesh(); if (k.name === 'deer') return deerMesh(); if (k.name === 'raccoon') return coonMesh(); if (k.name === 'gull') return gullMesh();
  const g = new Geo(); g.caps = true; const R = seeded(seed * 7919 + 13), dead = !k.alive, c = h => h < 0 ? mark(-h) : dead ? dull(hex(h)) : shade(hex(h), 0.8), skin = c(k.skin), top = c(k.top), legs = c(k.legs), hair = c(k.hair), gore = hex(0x3e0f0c);
  const dirty = q => dead ? () => shade(q, 0.86 + R() * 0.16) : () => shade(q, 0.92 + R() * 0.12); // old clothes are patchy
  const blot = (q, much = 0.14) => dead ? () => R() < much * 0.4 ? shade(gore, 0.9 + R() * 0.6) : shade(q, 0.84 + R() * 0.18) : dirty(q);
  const hs = () => dead ? shade(skin, 0.86 + R() * 0.18) : skin;
  // hips, waist and chest are one piece that bends
  const lo = k.shorts ? c(k.shorts) : k.legs === k.skin ? top : legs, ct = blot(top);
  const ring = (y, rx, rz, w, q) => ({ y, rx, rz, c: q, a: B.hips, b: B.chest, w });
  const T = [ring(0.845, 0.05, 0.05, 0, dirty(lo)), ring(0.855, 0.155, 0.105, 0, dirty(lo)), ring(0.92, 0.172, 0.12, 0, dirty(lo)), ring(0.985, 0.165, 0.115, 0, dirty(lo)), ring(0.99, 0.172, 0.12, 0, ct), ring(1.05, 0.162, 0.113, 0.25, ct), ring(1.1, 0.16, 0.11, 0.5, ct), ring(1.145, 0.165, 0.113, 0.72, ct), ring(1.24, 0.182, 0.12, 1, ct), ring(1.33, 0.192, 0.124, 1, ct), ring(1.4, 0.172, 0.112, 1, ct), ring(1.445, 0.122, 0.088, 1, ct), ring(1.472, 0.07, 0.066, 1, ct)];
  g.loft(T, 18, M.cloth);
  // Something worn on top: a sheet that follows the body a finger's width out, so it bends with it and never sticks out like a board. s: around, 0.75 is the front
  const wrap = (y0, y1, s0, s1, col, o = {}) => {
    const V = o.on || T, ys = [y0, ...V.map(q => q.y).filter(y => y > y0 + 0.004 && y < y1 - 0.004), y1], n = Math.max(2, Math.ceil((s1 - s0) * 28)), at = g.n, grow = o.grow ?? 0.009;
    for (const y of ys) { let i = V.findIndex(q => q.y >= y - 1e-9); if (i < 1) i = 1; const p = V[i - 1], q = V[i], f = clamp((y - p.y) / (q.y - p.y || 1), 0, 1), rx = lerp(p.rx, q.rx, f) + grow, rz = lerp(p.rz, q.rz, f) + grow, w = lerp(p.w || 0, q.w || 0, f), e = 1 - (o.taper || 0) * (y1 - y) / (y1 - y0), mid = (s0 + s1) / 2; for (let j = 0; j <= n; j++) { const t = (mid + (s0 + (s1 - s0) * j / n - mid) * e) * PI * 2, x = cos(t), z = sin(t), l = Math.hypot(x / rx, z / rz); g.put([x * rx, y, z * rz], [x / rx / l, 0, z / rz / l], typeof col === 'function' ? col() : col, o.m ?? M.cloth, B.hips, B.chest, w); } }
    for (let i = 0; i < ys.length - 1; i++) for (let j = 0; j < n; j++) { const p = at + i * (n + 1) + j, q = p + n + 1; g.i.push(p, q, p + 1, p + 1, q, q + 1); if (o.both) g.i.push(p, p + 1, q, p + 1, q + 1, q); }
  };
  if (k.robe) { const q = blot(top, 0.08), r = (y, rx, rz) => ({ y, rx, rz, c: q, a: B.hips }); g.loft([r(0.56, 0.24, 0.2), r(0.7, 0.225, 0.18), r(0.9, 0.195, 0.145), r(1.0, 0.178, 0.126), r(1.04, 0.176, 0.124)], 16, M.cloth); if (k.toga) { const q = c(k.toga); wrap(1.13, 1.462, 0.78, 1.12, hs, { m: M.skin, grow: 0.006 }); wrap(1.18, 1.46, 0.52, 0.8, ct, { grow: 0.016 }); for (let i = 0; i < 15; i++) wrap(1.04 + i * 0.027, 1.085 + i * 0.027, 0.915 - i * 0.021, 0.955 - i * 0.021, q, { grow: 0.021 }); wrap(1.0, 1.04, 0, 1, q, { grow: 0.024 }); } else { wrap(1.2, 1.44, 0.7, 0.8, hs, { taper: 0.9, m: M.skin, grow: 0.007 }); if (!k.gown) wrap(1.005, 1.055, 0, 1, shade(top, 0.55), { grow: 0.022 }); } if (k.gown) g.loft([r(0.3, 0.25, 0.22), r(0.42, 0.245, 0.205), r(0.57, 0.232, 0.19)], 16, M.cloth); }
  if (k.bag) { const q = c(k.bag); for (let i = 0; i < 15; i++) wrap(1.02 + i * 0.028, 1.062 + i * 0.028, 0.585 + i * 0.021, 0.615 + i * 0.021, shade(q, 0.8), { grow: 0.015 }); g.bone = B.hips; g.box(-0.35, 0.72, -0.15, -0.19, 1.0, 0.15, q, M.cloth, 0.1); g.box(-0.365, 0.86, -0.155, -0.33, 1.01, 0.155, shade(q, 0.7), M.cloth); for (const [y, z] of [[1.02, -0.08], [1.05, 0], [1.03, 0.07]]) g.box(-0.29, 0.98, z - 0.03, -0.24, y, z + 0.03, hex(0xd8d0bc), M.cloth); wrap(1.27, 1.33, 0.8, 0.86, hex(0xd8d0bc), { grow: 0.012 }); }
  if (k.vest) { const lite = hex(0xc9cfa8), grey = hex(0x4a4c50); wrap(0.995, 1.44, 0.725, 0.775, grey, { grow: 0.007 }); for (const q of [0.645, 0.825, 0.145, 0.325]) wrap(1.15, 1.43, q, q + 0.03, lite); wrap(1.09, 1.14, 0.775, 1.725, lite); }
  if (k.tie) { const t = c(k.tie); wrap(1.11, 1.425, 0.728, 0.772, t, { taper: -0.25 }); wrap(1.425, 1.462, 0.725, 0.775, shade(t, 0.8), { grow: 0.013 }); wrap(1.245, 1.3, 0.815, 0.86, shade(top, 0.75), { grow: 0.007 }); }
  if (k.apron) { const q = blot(c(k.apron), 0.3); wrap(1.02, 1.36, 0.665, 0.835, q, { taper: -0.25 }); wrap(1.0, 1.03, 0, 1, shade(c(k.apron), 0.7), { grow: 0.012 }); wrap(0.6, 1.02, 0.57, 0.93, q, { both: true, on: [{ y: 0.6, rx: 0.215, rz: 0.18 }, { y: 0.8, rx: 0.2, rz: 0.158 }, { y: 0.95, rx: 0.178, rz: 0.13 }, { y: 1.02, rx: 0.17, rz: 0.12, w: 0.12 }] }); }
  if (k.pack) { g.bone = B.chest; const p = c(k.pack); g.loft([{ y: 1.06, z: 0.17, rx: 0.02, rz: 0.02, c: p }, { y: 1.07, z: 0.17, rx: 0.13, rz: 0.08, c: p }, { y: 1.3, z: 0.18, rx: 0.14, rz: 0.09, c: shade(p, 1.15) }, { y: 1.42, z: 0.16, rx: 0.1, rz: 0.06, c: p }, { y: 1.43, z: 0.16, rx: 0.01, rz: 0.01, c: p }], 10, M.cloth, 'y', 0.45); for (const q of [0.655, 0.81]) wrap(1.06, 1.45, q, q + 0.035, shade(p, 0.8)); g.box(-0.1, 1.02, 0.1, 0.1, 1.07, 0.26, hex(0x8a8a70), M.cloth); }
  // stumps, hidden until something comes off
  for (const [b, x, y, r] of [[B.chest, -0.178, 1.395, 0.05], [B.chest, 0.178, 1.395, 0.05], [B.hips, -0.098, 0.875, 0.068], [B.hips, 0.098, 0.875, 0.068], [B.chest, 0, 1.475, 0.052]]) if (dead) { g.bone = !x ? 11 : b === B.chest ? (x < 0 ? 12 : 13) : x < 0 ? 14 : 15; const s = Math.sign(x), leg = b === B.hips, nk = !x; g.ball(x + (leg || nk ? 0 : s * 0.012), y + (leg ? -0.012 : nk ? 0.012 : 0), 0, r, r, r, () => shade(gore, 0.6 + R()), M.gore, 8, 5); const bone = hex(0xd8cfb0); if (leg) g.rod('y', y - 0.105, y - 0.02, x, 0, 0.017, bone, 0, 6); else if (nk) g.rod('y', y, y + 0.055, 0, 0, 0.018, bone, 0, 6); else g.rod('y', y - 0.085, y, x + s * 0.024, 0, 0.013, bone, 0, 6); }
  // the head
  const hr = (y, rx, rz, z = 0, q = hs) => ({ y, rx, rz, z, c: q, a: B.head });
  g.loft([{ y: 1.42, rx: 0.06, rz: 0.062, c: hs, a: B.chest }, { y: 1.47, rx: 0.053, rz: 0.056, c: hs, a: B.chest, b: B.head, w: 0.5 }, { y: 1.54, rx: 0.05, rz: 0.055, c: hs, a: B.head }], 9, M.skin);
  g.loft([hr(1.512, 0.012, 0.012, -0.055), hr(1.516, 0.04, 0.038, -0.048), hr(1.54, 0.058, 0.066, -0.03), hr(1.575, 0.07, 0.085, -0.016), hr(1.62, 0.077, 0.096, -0.006), hr(1.665, 0.081, 0.1, 0), hr(1.71, 0.08, 0.1, 0.004), hr(1.75, 0.068, 0.086, 0.006), hr(1.778, 0.042, 0.054, 0.007), hr(1.788, 0.004, 0.004, 0.007)], 12, M.skin);
  g.bone = B.head; const eye = dead ? hex(0xe8efa8) : hex(0xf0ece4);
  for (const s of [-1, 1]) { if (dead) g.ball(s * 0.033, 1.645, -0.078, 0.023, 0.02, 0.016, hex(0x2c2420), M.skin, 7, 4); g.ball(s * 0.033, 1.645, -0.086, 0.0135, 0.012, 0.012, eye, dead ? M.glow : 0, 7, 4); g.ball(s * 0.033, 1.644, -0.097, 0.0055, 0.0065, 0.004, dead ? hex(0x8a2a1a) : hex(0x2a1c14), 0, 6, 4); g.box(s * 0.033 - 0.022, 1.664, -0.099, s * 0.033 + 0.022, 1.674, -0.08, dead ? shade(skin, 0.5) : hair, M.skin); g.ball(s * 0.081, 1.635, 0.005, 0.012, 0.026, 0.018, shade(skin, 0.85), M.skin, 6, 4); }
  g.loft([hr(1.605, 0.018, 0.016, -0.09), hr(1.615, 0.017, 0.022, -0.092), hr(1.65, 0.009, 0.012, -0.09), hr(1.668, 0.002, 0.002, -0.088)], 7, M.skin); // nose
  if (k.gape) g.ball(0, 1.548, -0.078, 0.036, 0.05, 0.03, hex(0x140404), M.cloth, 9, 6); if (dead) { g.ball(0.002, 1.562, -0.086, 0.032, 0.021, 0.018, hex(0x240808), M.cloth, 9, 5); for (const x of [-0.018, -0.006, 0.007, 0.018]) { g.box(x - 0.0045, 1.569, -0.106, x + 0.0045, 1.58, -0.092, hex(0xa89c68), 0); if (x !== -0.006) g.box(x - 0.004, 1.547, -0.103, x + 0.004, 1.555, -0.091, hex(0x8c8258), 0); } { const at = [[0.048, 1.7, -0.072], [-0.05, 1.7, -0.07], [0.066, 1.6, -0.052], [-0.062, 1.58, -0.055], [0.01, 1.715, -0.088], null][R() * 6 | 0]; if (at) { g.ball(at[0] * 0.95, at[1], at[2] * 0.97, 0.022, 0.018, 0.008, shade(gore, 1.4), M.gore, 7, 4); g.ball(at[0] * 0.98, at[1] + 0.002, at[2] * 1.02, 0.012, 0.009, 0.006, hex(0x1a0606), M.gore, 6, 4); } } } else g.box(-0.02, 1.566, -0.1, 0.02, 1.572, -0.09, shade(skin, 0.55), M.skin);
  const hh = () => shade(hair, 0.7 + R() * 0.5); const under = [hr(1.6, 0.076, 0.05, 0.05, hh), hr(1.64, 0.084, 0.064, 0.045, hh), hr(1.69, 0.087, 0.088, 0.02, hh)]; const lid = k.sunhat || k.tall || k.shako || k.police || k.beanie || k.nightcap || k.santa || k.sailor || k.wester || k.helmet || k.hoodie || k.mohawk || k.afro; if (k.bald || k.mohawk || k.afro) g.loft([hr(1.6, 0.074, 0.05, 0.05, hh), hr(1.63, 0.081, 0.06, 0.047, hh), hr(1.66, 0.078, 0.056, 0.046, hh)], 14, M.leaf); else if (k.cap || k.visor || k.hat || lid) g.loft([...under.slice(0, 2), hr(1.7, 0.08, 0.08, 0.016, hh)], 14, M.leaf); else g.loft([...under, hr(1.735, 0.085, 0.099, 0.009, hh), hr(1.775, 0.062, 0.078, 0.01, hh), hr(1.8, 0.03, 0.04, 0.01, hh), hr(1.806, 0.002, 0.002, 0.01, hh)], 14, M.leaf);
  if (k.long) { const f = (y, x, z, rx, rz, w = 0) => ({ y, x, z, rx, rz, c: hh, a: B.head, b: B.chest, w }); g.loft([f(1.16, 0, 0.15, 0.09, 0.02, 1), f(1.3, 0, 0.15, 0.12, 0.035, 0.9), f(1.45, 0, 0.12, 0.115, 0.045, 0.5), f(1.6, 0, 0.075, 0.1, 0.05), f(1.72, 0, 0.05, 0.092, 0.06)], 10, M.leaf); for (const s of [-1, 1]) g.loft([f(1.22, s * 0.1, -0.1, 0.018, 0.022, 0.9), f(1.4, s * 0.1, -0.075, 0.026, 0.034, 0.5), f(1.6, s * 0.082, -0.045, 0.026, 0.05), f(1.74, s * 0.05, -0.045, 0.03, 0.05)], 7, M.leaf); }
  if (k.cone) { const [p, q] = k.cone.map(c), n = 6, up = i => { const t = i / n, d = 0.075 * (1 - t) + 0.004; return { y: 1.785 + t * 0.24, x: 0.02 + t * 0.05, z: 0.01 + t * 0.01, rx: d, rz: d, a: B.head }; }; for (let i = 0; i < n; i++) g.loft([{ ...up(i), c: i % 2 ? q : p }, { ...up(i + 1), c: i % 2 ? q : p }], 12, M.cloth); g.ball(0.072, 2.03, 0.02, 0.022, 0.022, 0.022, q, M.cloth, 7, 5); }
  if (k.hat) { const q = c(k.hat); g.loft([hr(1.695, 0.12, 0.14, -0.012, q), hr(1.705, 0.122, 0.142, -0.012, q), hr(1.712, 0.094, 0.112, 0.004, q), hr(1.76, 0.088, 0.106, 0.004, q), hr(1.805, 0.06, 0.075, 0.004, q), hr(1.82, 0.003, 0.003, 0.004, q)], 12, M.metal); g.box(-0.012, 1.74, -0.1, 0.012, 1.822, 0.1, shade(q, 0.85), M.metal, 0.4); }
  if (k.band) g.loft([hr(1.688, 0.092, 0.111, 0.01, c(k.band)), hr(1.716, 0.092, 0.111, 0.01, c(k.band))], 14, M.cloth);
  const peak = k.cap || k.visor; if (peak) { const q = c(peak); g.loft([hr(1.688, 0.094, 0.115, 0.01, q), hr(1.72, 0.095, 0.115, 0.01, q), hr(1.77, 0.08, 0.097, 0.01, q), hr(1.805, 0.045, 0.055, 0.01, q), hr(1.816, 0.004, 0.004, 0.01, q)], 14, M.cloth); g.loft([{ y: 1.7, rx: 0.07, rz: 0.065, z: -0.12, c: q, a: B.head }, { y: 1.712, rx: 0.068, rz: 0.062, z: -0.118, c: q, a: B.head }], 9, M.cloth); }
  // arms and legs, one piece each, soft at the elbow and knee
  for (const s of [-1, 1]) {
    const U = s < 0 ? B.uaL : B.uaR, F = U + 1, x = y => s * (0.205 + (1.41 - y) * 0.1), short = k.tank || (k.bare ?? !!k.apron), sk = dead ? blot(skin, 0.1) : hs, sl = k.tank ? sk : blot(top, 0.1), cut = dead && R() < 0.5 ? 1.02 : 0.9, r = (y, q, w, col) => ({ y, x: x(y), rx: q, rz: q * 1.08, c: col, a: U, b: F, w });
    const sleeve = short ? 1.24 : cut, top3 = (y, X, q, rz, tilt, w) => ({ y, x: s * X, rx: q, rz, tilt: s * tilt, c: sl, a: B.chest, b: U, w }), rr = [top3(1.385, 0.12, 0.052, 0.07, 1.5, 0), top3(1.396, 0.17, 0.06, 0.071, 1.15, 0.35), top3(1.382, 0.207, 0.062, 0.069, 0.6, 0.85), r(1.33, 0.057, 0, sl)]; rr[3].tilt = s * 0.12; if (short) rr.push(r(sleeve, 0.06, 0, sl), r(sleeve - 0.002, 0.044, 0, sk), r(1.17, 0.042, 0.2, sk), r(1.12, 0.042, 0.5, sk), r(1.07, 0.041, 0.85, sk)); else rr.push(r(1.24, 0.052, 0, sl), r(1.17, 0.05, 0.2, sl), r(1.12, 0.049, 0.5, sl), r(1.07, 0.048, 0.85, sl), r(sleeve, 0.044, 1, sl), r(sleeve - 0.002, 0.036, 1, sk)); rr.push(r(0.86, 0.029, 1, sk), r(0.83, 0.028, 1, sk), r(0.82, 0.004, 1, sk)); g.loft(rr, 9, M.cloth);
    g.bone = F; const hx = x(0.78); if (!dead) { g.ball(hx - s * 0.004, 0.775, -0.008, 0.032, 0.046, 0.042, sk, M.skin, 9, 6); g.ball(hx - s * 0.02, 0.775, -0.044, 0.014, 0.03, 0.014, sk, M.skin, 6, 4); } else { g.ball(hx, 0.79, -0.004, 0.024, 0.048, 0.038, sk, M.skin, 8, 5); for (let q = 0; q < 4; q++) { const z = -0.032 + q * 0.019, bend = dead ? -0.012 * (q % 2) : 0; g.loft([{ y: 0.695 + (q % 3) * 0.008, x: hx - s * 0.012 + bend, z: z * 0.9, rx: 0.004, c: dead ? hex(0x3a3424) : sk, a: F }, { y: 0.72, x: hx - s * 0.006, z, rx: 0.0085, c: sk, a: F }, { y: 0.765, x: hx, z, rx: 0.01, c: sk, a: F }], 5, M.skin); } g.loft([{ y: 0.735, x: hx - s * 0.018, z: -0.05, rx: 0.007, c: sk, a: F }, { y: 0.79, x: hx - s * 0.006, z: -0.034, rx: 0.012, c: sk, a: F }], 5, M.skin); }
    if (k.cup && s > 0) { const red = hex(0xb81e1a), X = hx - 0.045; g.loft([{ y: 0.69, x: X, z: -0.055, rx: 0.026, c: red, a: F }, { y: 0.79, x: X, z: -0.055, rx: 0.038, c: red, a: F }, { y: 0.8, x: X, z: -0.055, rx: 0.04, c: hex(0xd8d4cc), a: F }], 10, M.metal); g.ball(X, 0.797, -0.055, 0.034, 0.004, 0.034, hex(0x8a5a1a), M.cloth, 8, 3); }
    const Th = s < 0 ? B.thL : B.thR, Sh = Th + 1, lx = y => s * (0.098 + (0.93 - y) * 0.012), l = (y, q, w, col, dz = 0) => ({ y, x: lx(y), z: dz, rx: q * 0.94, rz: q, c: col, a: Th, b: Sh, w }), lg = blot(legs, 0.08), bare = k.legs === k.skin, hem = k.shorts ? 0.66 : bare ? 2 : dead && R() < 0.4 ? 0.3 : 0.1, up = k.shorts ? dirty(c(k.shorts)) : lg, col = y => y > hem || !k.shorts && y > 0.2 && hem < 0.2 ? up : bare || k.shorts ? dead ? blot(skin, 0.08) : hs : lg;
    const L = [l(0.95, 0.02, 0, up), l(0.94, 0.075, 0, up), l(0.88, 0.09, 0, up), l(0.76, 0.082, 0, up), l(0.66, 0.075, 0, up)]; if (k.shorts) L.push(l(0.658, 0.062, 0, sk)); L.push(l(0.56, 0.062, 0.12, col(0.56)), l(0.49, 0.059, 0.5, col(0.49), -0.004), l(0.42, 0.057, 0.88, col(0.42)), l(0.32, 0.056, 1, col(0.32), 0.01)); if (hem === 0.3) L.push(l(0.29, 0.058, 1, lg, 0.01), l(0.288, 0.042, 1, sk, 0.008)); L.push(l(0.18, hem === 0.1 ? 0.052 : 0.036, 1, hem === 0.1 ? lg : sk, 0.004), l(0.085, hem === 0.1 ? 0.056 : 0.034, 1, hem === 0.1 ? lg : sk)); g.loft(L, 10, M.cloth);
    g.bone = Sh; const sh = c(k.shoe), X = lx(0); g.loft([{ y: 0, x: X, z: -0.05, rx: 0.044, rz: 0.12, c: shade(sh, 0.4), a: Sh }, { y: 0.022, x: X, z: -0.05, rx: 0.046, rz: 0.124, c: shade(sh, 0.5), a: Sh }, { y: 0.024, x: X, z: -0.05, rx: 0.042, rz: 0.118, c: sh, a: Sh }, { y: 0.06, x: X, z: -0.03, rx: 0.041, rz: 0.09, c: sh, a: Sh }, { y: 0.1, x: X, z: 0.004, rx: 0.042, rz: 0.05, c: sh, a: Sh }, { y: 0.12, x: X, z: 0.006, rx: 0.036, rz: 0.044, c: sh, a: Sh }], 10, M.cloth);
  }
  if (k.top < 0) wear(k, g, { wrap, c, blot, hr, hh, R });
  if (k.bulk) { const v = g.v, arm = y => 0.205 + (1.41 - y) * 0.1; for (let i = 0; i < v.length; i += WIDE) { const a = v[i + 10], b = v[i + 11], w = v[i + 12], S = Math.sign(v[i]), y = v[i + 1]; if (a === B.head || b === B.head) { if (y > 1.5) { v[i] *= 0.95; v[i + 2] = v[i + 2] * 0.95 - 0.05; } else { v[i] *= 1.7; v[i + 2] *= 1.5; } } else if (a > 10) { v[i] *= 1.3; } else if (a >= B.uaL && a <= B.faR || b >= B.uaL && b <= B.faR && b !== a) { const c0 = arm(y), k1 = a === B.chest ? 1.35 + 0.3 * w : 1.75; v[i] = S * (c0 + 0.055 + (Math.abs(v[i]) - c0) * k1); v[i + 2] *= k1; } else if (a >= B.thL) { const c0 = 0.098 + (0.93 - y) * 0.012, k1 = y > 0.13 ? 1.5 : 1.25; v[i] = S * (c0 + 0.045 + (Math.abs(v[i]) - c0) * k1); v[i + 2] *= k1; } else { const belly = Math.exp(-(((y - 1.08) / 0.12) ** 2)); v[i] *= 1.5 + 0.08 * belly; v[i + 2] = v[i + 2] * (1.55 + 0.25 * belly) - 0.03 * belly; } } } // twice the width of anybody else // what they wear grows with them
  if (dead && !k.bulk && k.top < 0) scars(g, k, wrap, gore, R); if (k.belly) { const v = g.v; for (let i = 0; i < v.length; i += WIDE) { const a = v[i + 10], y = v[i + 1]; if (a !== B.hips && a !== B.chest || y > 1.42 || y < 0.75 || Math.abs(v[i]) > 0.24 && a === B.chest) continue; const f = k.belly * Math.exp(-(((y - 1.06) / 0.15) ** 2)); v[i] *= 1 + 0.2 * f; v[i + 2] = v[i + 2] * (1 + 0.42 * f) - 0.035 * f; } }
  if (k.gear) k.gear(g);
  return g;
}

// The five zombies' shapes, made once and shared by the drawing and by the search for where a bullet went in
const made = []; export const bodyOf = kind => made[kind] ||= bodyMesh(KINDS[kind], kind + 1);
// One corner of a shape, where it is right now
export function corner(v, k, pal, out) { const o = k * WIDE, a = v[o + 10] * 12, b = v[o + 11] * 12, w = v[o + 12], x = v[o], y = v[o + 1], z = v[o + 2]; for (let r = 0; r < 3; r++) { const i = r * 4; out[r] = (pal[a + i] * x + pal[a + i + 1] * y + pal[a + i + 2] * z + pal[a + i + 3]) * (1 - w) + (pal[b + i] * x + pal[b + i + 1] * y + pal[b + i + 2] * z + pal[b + i + 3]) * w; } return out; }
// Where on the skin does this shot go in? Answers [triangle, u, v], which stays true however the body moves, or null
export function wound(kind, pal, o, d, bone) {
  const g = bodyOf(kind), v = g.v, n = g.n, P = SKIN.length >= n * 3 ? SKIN : SKIN = new Float32Array(n * 3 + 900), c = [0, 0, 0]; for (let k = 0; k < n; k++) { corner(v, k, pal, c); P[k * 3] = c[0] - o[0]; P[k * 3 + 1] = c[1] - o[1]; P[k * 3 + 2] = c[2] - o[2]; }
  let best = null, t = 1e9, near = null, miss = 0.02; for (let k = 0; k < g.i.length; k += 3) {
    const a = g.i[k] * 3, b = g.i[k + 1] * 3, e = g.i[k + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, wx = P[e] - ax, wy = P[e + 1] - ay, wz = P[e + 2] - az, px = d[1] * wz - d[2] * wy, py = d[2] * wx - d[0] * wz, pz = d[0] * wy - d[1] * wx, det = ux * px + uy * py + uz * pz; if (det < 1e-9) continue; // edge on, facing away, or gone
    const U = -(ax * px + ay * py + az * pz) / det, qx = -(ay * uz - az * uy), qy = -(az * ux - ax * uz), qz = -(ax * uy - ay * ux), V = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (U >= 0 && V >= 0 && U + V <= 1) { const T = (wx * qx + wy * qy + wz * qz) / det; if (T > 0 && T < t) { t = T; best = [k / 3, U, V]; } }
    else if (!best && (v[g.i[k] * WIDE + 10] === bone || v[g.i[k] * WIDE + 11] === bone)) { const x = ax + (ux + wx) / 3, y = ay + (uy + wy) / 3, z = az + (uz + wz) / 3, al = x * d[0] + y * d[1] + z * d[2], m = x * x + y * y + z * z - al * al; if (m < miss) { miss = m; near = [k / 3, 0.33, 0.33]; } }
  } return best || near; // a near miss counts as a hit, so it marks the closest skin
}
let SKIN = new Float32Array(0);

// --- how they move. Each call fills eleven bones, in the world. `z` is anything with x, y, z, yaw and the numbers below ---
//  phase: how far along the step is · pace: 0 standing, 1 walking, 2 running · seed · size · lost: parts that are gone
//  crawl, hit, fall: 0 to 1, already smoothed · at: seconds into the attack, or -1 · hx, hz: which way the last shot pushed
const A = new Float32Array(BONES * 3); // angles x, y, z for each bone
const put = (b, x, y = 0, z = 0) => { A[b * 3] = x; A[b * 3 + 1] = y; A[b * 3 + 2] = z; };
const add = (b, x, y = 0, z = 0) => { A[b * 3] += x; A[b * 3 + 1] += y; A[b * 3 + 2] += z; };
const mix = (b, k, x, y = 0, z = 0) => { A[b * 3] = lerp(A[b * 3], x, k); A[b * 3 + 1] = lerp(A[b * 3 + 1], y, k); A[b * 3 + 2] = lerp(A[b * 3 + 2], z, k); };
const { sin, cos, max, abs, PI } = Math;

function finish(out, z, y, rx, ry, rz, dx, dz, R = REST) {
  const s = z.size || 1, c0 = cos(-z.yaw), s0 = sin(-z.yaw); joint(out, 0, null, 0, z.x + (dx * c0 + dz * s0), (z.y || 0) + y * s, z.z + (-dx * s0 + dz * c0), rx, -z.yaw + ry, rz);
  if (s !== 1) for (let i = 0; i < 12; i++) if (i % 4 !== 3) out[i] *= s;
  for (let b = 1; b < BONES; b++) { const r = R[b], a = b * 3; joint(out, b * 12, out, PARENT[b] * 12, r[0], r[1], r[2], A[a], A[a + 1], A[a + 2]); }
  return out;
}

// Heavy ones and thin ones: every part gets wider around its own bone, the belly most of all. build: 0 is the usual, up to 1.3 for heavy, below 0 for thin
const WIDER = [[B.hips, 0.24, 0.42], [B.chest, 0.17, 0.36], [B.head, 0.05, 0.05], [B.uaL, 0.16, 0.16], [B.uaR, 0.16, 0.16], [B.faL, 0.1, 0.1], [B.faR, 0.1, 0.1], [B.thL, 0.2, 0.2], [B.thR, 0.2, 0.2], [B.shL, 0.12, 0.12], [B.shR, 0.12, 0.12]];
function widen(out, k, S) { { const o = B.head * 12, a = 0.93 + (S * 31.7) % 1 * 0.14, h = 0.96 + (S * 57.3) % 1 * 0.11; for (let r = 0; r < 12; r += 4) { out[o + r] *= a; out[o + r + 1] *= h; } } for (const [b, x, z] of WIDER) { const o = b * 12, a = 1 + x * k, c = 1 + z * k; for (let r = 0; r < 12; r += 4) { out[o + r] *= a; out[o + r + 2] *= c; } } }
export function poseZombie(out, z, time) {
  if (z.kind === GULL) { A.fill(0); const [y, rx, rz, dz] = poseGull(put, z, time); return finish(out, z, y, rx, 0, rz, 0, dz, GULLR); }
  if (four(z.kind)) { A.fill(0); const [y, rx, rz, dz] = poseDog(put, mix, z, time); return finish(out, z, y, rx, 0, rz, 0, dz, DOGR); }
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
  let bent = 0; if (z.build !== undefined) { // everybody died in their own way
    const q = (S * 13.7) % 1, tw = max(0, sin(time * 0.7 + S * 50) - 0.55) * 2; if (q < 0.13) add(B.head, 0.12, 0, side * 0.62); /* the neck didn't make it */ else if (q < 0.27) { add(B.chest, -0.3); add(B.head, 0.38); bent = 0.04; } else if (q < 0.4) { add(B.head, sin(time * 31) * 0.1 * tw, sin(time * 23) * 0.22 * tw, 0); add(B.chest, 0, sin(time * 27) * 0.06 * tw); } else if (q < 0.5) { mix(B.uaL, 0.8, 0.1, 0, -0.1); mix(B.uaR, 0.8, 0.1, 0, 0.1); add(B.head, -0.35); add(B.chest, 0.08); } /* half asleep */ else if (q < 0.6) { add(B.chest, 0, 0.35 * side); add(B.head, 0, -0.3 * side); } /* sideways */
  }
  let y = 0.945 - bent - 0.03 * w - 0.05 * run + 0.022 * abs(c1) * w - 0.012 * (1 - w) * (br + 1), rx = lean * 0.5, ry = -0.1 * s1 * w, rz = 0.06 * s1 * w * side, dx = 0.035 * s1 * w, dz = 0;
  if (z.at >= 0) { // the lunge: arms up and back, then down with everything behind them
    const t = z.at, wind = smooth(t / 0.28) * (1 - smooth((t - 0.28) / 0.14)), hit = smooth((t - 0.26) / 0.14) * (1 - smooth((t - 0.55) / 0.4)), k = clamp(wind + hit, 0, 1);
    mix(B.uaL, k, wind * 2.5 + hit * 1.15, 0, 0.12 * hit); mix(B.uaR, k, wind * 2.35 + hit * 1.05, 0, -0.12 * hit); mix(B.faL, k, 0.75 * wind + 0.28 * hit); mix(B.faR, k, 0.8 * wind + 0.3 * hit);
    add(B.chest, 0.28 * wind - 0.42 * hit); add(B.head, 0.12 * wind + 0.4 * hit); rx += 0.1 * wind - 0.2 * hit; dz -= 0.16 * hit; y -= 0.04 * hit; add(B.thL, 0.45 * hit); add(B.shL, -0.35 * hit); add(B.thR, -0.25 * hit);
  }
  if (z.kind === BRUTE) { add(B.uaL, 0.1, 0, -0.32); add(B.uaR, 0.1, 0, 0.32); add(B.chest, -0.12); add(B.head, 0.1); if (z.duck > 0) { rx -= 0.35 * z.duck; add(B.chest, -0.3 * z.duck); add(B.head, 0.5 * z.duck); y -= 0.12 * z.duck; } }
  if (isBoss(z.kind)) { add(B.uaL, 0, 0, -0.12); add(B.uaR, 0, 0, 0.12); if (z.duck > 0) { rx -= 0.4 * z.duck; add(B.head, 0.5 * z.duck); y -= 0.14 * z.duck; } if (z.move) { const q = poseBoss(z, mix, add, S); y += q[0]; rx += q[1]; dz += q[2]; } }
  if (z.yell > 0) { const k = z.yell, t = sin(time * 34) * 0.05 * k; mix(B.uaL, k, -0.5 + t, 0, -0.75); mix(B.uaR, k, -0.5 - t, 0, 0.75); mix(B.faL, k, 0.35); mix(B.faR, k, 0.35); mix(B.chest, k, 0.32 + t); mix(B.head, k, 0.55 + t, 0, t); rx = lerp(rx, 0.05, k); }
  if (z.kind === BRUTE - 1 || z.kind === BRUTE - 2) { rz += 0.09 * sin(time * 1.9 + S * 20); mix(B.uaR, 0.8 * (z.at >= 0 ? 0 : 1), 1.05 + 0.08 * br, 0.2, 0.1); mix(B.faR, 0.8 * (z.at >= 0 ? 0 : 1), 0.62); } // swaying, and the cup stays level
  if (z.crawl > 0) { // on the ground, pulling itself along
    const k = smooth(z.crawl), a = sin(p * 0.8), b2 = sin(p * 0.8 + PI); y = lerp(y, 0.17 + 0.015 * abs(a), k); rx = lerp(rx, -1.42, k); rz = lerp(rz, 0.1 * a, k); ry = lerp(ry, 0.12 * a, k); dz = lerp(dz, 0.35, k);
    mix(B.chest, k, 0.38 + 0.05 * a, 0.15 * a, 0.1 * a); mix(B.head, k, 0.85 + 0.06 * sin(time * 3), 0.1 * a, 0.12 * a); const g = z.at >= 0 ? sin(clamp(z.at / 0.7, 0, 1) * PI) * 0.7 : 0;
    mix(B.uaL, k, 2.35 + 0.55 * a - g, 0, 0.35); mix(B.faL, k, 0.5 - 0.45 * a); mix(B.uaR, k, 2.35 + 0.55 * b2 - g, 0, -0.35); mix(B.faR, k, 0.5 - 0.45 * b2); mix(B.thL, k, 0.02 + 0.1 * b2, 0, -0.16); mix(B.shL, k, -0.12 - 0.1 * max(0, b2)); mix(B.thR, k, 0.02 + 0.1 * a, 0, 0.16); mix(B.shR, k, -0.12 - 0.1 * max(0, a));
  }
  if (z.hit > 0) { const k = z.hit * (1 - z.crawl * 0.7), f = z.hx * sin(z.yaw) - z.hz * cos(z.yaw), r = z.hx * cos(z.yaw) + z.hz * sin(z.yaw); add(B.chest, -0.4 * f * k, -0.5 * r * k, -0.4 * r * k); add(B.head, -0.35 * f * k, 0, -0.5 * r * k); rx -= 0.12 * f * k; add(B.uaL, 0.35 * k, 0, -0.4 * k); add(B.uaR, 0.3 * k, 0, 0.45 * k); add(B.thL, -0.12 * k); }
  if (z.fall > 0) { // three ways down
    const t = z.fall, way = z.crawl > 0.5 ? 3 : (S * 13.7 | 0) % 3, k = way === 3 ? smooth(t * 2) : t < 0.55 ? (t / 0.55) ** 2.2 : 1, bounce = way === 3 ? 0 : t > 0.55 ? sin(clamp((t - 0.55) / 0.22, 0, 1) * PI) * 0.05 : 0, f = z.hx * sin(z.yaw) - z.hz * cos(z.yaw) > 0 ? 1 : 0, buckle = sin(clamp(t / 0.55, 0, 1) * PI), limp = smooth(t * 1.6);
    if (way === 3) { mix(B.head, k, 0.1, 0, 0.5); mix(B.uaL, k, 2.4, 0, 0.5); mix(B.uaR, k, 1.9, 0, -0.6); mix(B.chest, k, 0, 0, 0.05); y = lerp(y, 0.12, k); }
    else if (way === 2 || (way === 1 && f)) { y = lerp(y, 0.13, k) + bounce; rx = lerp(rx, -1.5, k); dz = lerp(dz, -0.35, k); mix(B.chest, limp, 0.05, 0.1, 0.05); mix(B.head, limp, 0.1, 0.9 * side, 0.1); mix(B.uaL, limp, 1.9 + S, 0, -0.5); mix(B.uaR, limp, 0.4, 0, 0.6); mix(B.faL, limp, 0.7); mix(B.faR, limp, 0.3); add(B.thL, 0.9 * buckle); add(B.shL, -1.4 * buckle); add(B.thR, 0.7 * buckle); add(B.shR, -1.3 * buckle); mix(B.thL, k, 0.05, 0, -0.18); mix(B.thR, k, 0.25, 0, 0.12); mix(B.shR, k, -0.5); mix(B.shL, k, -0.05); }
    else { y = lerp(y, 0.13, k) + bounce; rx = lerp(rx, 1.5, k); dz = lerp(dz, 0.45, k); mix(B.chest, limp, 0.06, 0, 0.06 * side); mix(B.head, limp, k > 0.95 ? 0.02 : -0.5, 0.7 * side, 0.1); mix(B.uaL, limp, 0.5 + 0.9 * buckle, 0, -1.15 - 0.2 * S); mix(B.uaR, limp, 0.2 + 1.1 * buckle, 0, 1.0); mix(B.faL, limp, 0.5); mix(B.faR, limp, 0.8); add(B.thL, 0.7 * buckle); add(B.shL, -0.9 * buckle); mix(B.thL, k, 0.35, 0, -0.2); mix(B.shL, k, -0.75); mix(B.thR, k, 0.02, 0, 0.25); mix(B.shR, k, -0.06); }
  }
  finish(out, z, y, rx, ry, rz, dx, dz); if (z.build) widen(out, z.build, z.seed); return out;
}

// Players. pitch: where they look · aim: 0 to 1 while they shoot · down: 0 to 1 · long: a gun for two hands
export function poseCrew(out, z, time) {
  const p = z.phase, w = clamp(z.pace, 0, 1.4), s1 = sin(p), c1 = cos(p), br = sin(time * 2 + z.seed * 9), k = 0.72;
  put(B.thL, s1 * k * w, 0, -0.05); put(B.shL, -(max(0, c1) * 1.15 + 0.25) * w - 0.04); put(B.thR, -s1 * k * w + 0.06, 0, 0.05); put(B.shR, -(max(0, -c1) * 1.15 + 0.25) * w - 0.08);
  const pit = clamp(z.pitch || 0, -0.9, 0.9), kick = z.kick || 0; put(B.chest, -0.1 * w + pit * 0.45 + 0.015 * br + kick * 0.1, -0.3 + 0.1 * s1 * w, 0); put(B.head, 0.04 + pit * 0.4 + 0.05 * w, 0.3 - 0.1 * s1 * w, 0);
  put(B.uaR, 1.0 + pit * 0.25 + kick * 0.25, 0.42, 0.04); put(B.faR, 0.55 - kick * 0.2 + 0.02 * br, 0.12, 0); put(B.uaL, 1.05 + pit * 0.25, -0.42, 0.05); put(B.faL, z.long ? 0.42 : 0.55, -0.4, 0);
  if (z.free) z.free(p, c1, s1, w); if (z.reload > 0) { const t = sin(z.reload * PI); mix(B.uaL, t, 0.5, -0.2, 0); mix(B.faL, t, 1.5, -0.4, 0); mix(B.faR, t, 1.0, 0.3, 0); add(B.head, -0.25 * t); }
  if (z.melee) { const t = z.swing || 0, a = t > 0.72 ? (1 - t) / 0.28 : t / 0.72; put(B.uaR, lerp(0.75, 2.5, t > 0.72 ? a : a * a), 0.3 - 0.5 * (1 - a) * +(t > 0), 0.1); put(B.faR, lerp(1.35, 0.5, t > 0.72 ? 0 : 1 - a), 0.1, 0); put(B.uaL, 0.35, -0.1, -0.12); put(B.faL, 1.1, -0.2, 0); if (t > 0) add(B.chest, -0.25 * (1 - a), 0.5 * (1 - a) - 0.2 * a); }
  if (z.toss > 0) { const t = z.toss, a = sin(clamp(t, 0, 1) * PI); mix(B.uaL, a, 2.9 - t * 2.2, 0, -0.2); mix(B.faL, a, 0.9 - t * 0.7); }
  let y = 0.945 - 0.05 * w + 0.045 * abs(c1) * w, rx = -0.05 * w, ry = 0, rz = 0, dz = 0;
  if (z.sit) { y = z.sit; rx = 0; if (z.stand) { put(B.thL, 0.08, 0, -0.1); put(B.thR, 0.02, 0, 0.1); put(B.shL, -0.12); put(B.shR, -0.08); } else { put(B.thL, 1.42, 0.06, -0.07); put(B.thR, 1.42, -0.06, 0.07); put(B.shL, -1.0); put(B.shR, -1.0); } put(B.chest, 0.02 + 0.01 * br, z.twist || 0, 0); }
  if (z.down > 0) { const d = smooth(z.down); y = lerp(y, 0.2, d); rx = lerp(rx, 0.35, d); mix(B.thL, d, 1.45, 0, -0.25); mix(B.shL, d, -0.55); mix(B.thR, d, 1.3, 0, 0.2); mix(B.shR, d, -0.15); mix(B.chest, d, -0.15 + 0.03 * br, 0, 0.12); mix(B.head, d, -0.2 + 0.08 * br, 0, 0.2); mix(B.uaL, d, 2.6 + 0.25 * sin(time * 4), 0, -0.1); mix(B.faL, d, 0.3 + 0.3 * sin(time * 4 + 1)); mix(B.uaR, d, 0.2, 0, 0.35); mix(B.faR, d, 0.5); dz = lerp(0, 0.1, d); }
  return finish(out, z, y, rx, ry, rz, 0, dz);
}

// Somebody without a gun. wave: 0 to 1, both arms up and shouting. scared: hands near the face
export function poseSoul(out, z, time) {
  z.free = (p, c1, s1, w) => { const a = z.wave || 0, k = sin(time * 9 + 1), f = z.scared || 0; put(B.uaR, lerp(lerp(-s1 * 0.8 * w + 0.1, 1.5, f), 2.75 + 0.25 * k, a), lerp(0, 0.5 * f, 1 - a), 0.14); put(B.faR, lerp(lerp(0.3 + 0.7 * w, 1.7, f), 0.45 + 0.35 * k, a), 0, 0); put(B.uaL, lerp(lerp(s1 * 0.8 * w + 0.1, 1.45, f), 2.7 - 0.25 * k, a), lerp(0, -0.5 * f, 1 - a), -0.14); put(B.faL, lerp(lerp(0.3 + 0.7 * w, 1.75, f), 0.45 - 0.35 * k, a), 0, 0); if (f) add(B.chest, -0.22 * f, 0, 0); }; return poseCrew(out, z, time);
}
// Two hands on a gun. The gun is placed first, in front of the chest and pointing where they look, and both arms are bent to reach it.
export function holdGun(out, z, gun, hand) {
  const long = z.long, t = z.reload > 0 ? sin(clamp(z.reload, 0, 1) * PI) : 0, kick = z.kick || 0;
  if (z.melee) { joint(gun, 0, out, B.faR * 12, 0.0, -0.36, -0.02, -PI / 2 + 0.25, 0, 0); return; } // it sits in the fist and goes where the fist goes
  if ((z.down || 0) > 0.4) { joint(gun, 0, out, B.faR * 12, 0.02, -0.36, -0.03, -PI / 2 + 0.08, 0, 0); return; }
  joint(H0, 0, null, 0, out[15], out[19] + 0.27, out[23], clamp(z.pitch || 0, -0.9, 0.9) * 0.9, -z.yaw, 0);
  joint(gun, 0, H0, 0, long ? 0.16 : 0.05, long ? -0.075 : -0.05, (long ? -0.35 : -0.43) + kick * 0.04, kick * 0.14 - t * 0.35, 0, t * 0.25);
  reach(out, B.uaR, spot(gun, 0.012, -0.045, 0.035), z, 1); if (z.toss > 0) return;
  const l = spot(gun, hand[0], hand[1] - 0.015, hand[2]), far = spot(H0, -0.08, -0.34, -0.22); for (let i = 0; i < 3; i++) l[i] = lerp(l[i], far[i], t); reach(out, B.uaL, l, z, -1);
}
export function holdRim(out, z, l, r) { reach(out, B.uaL, l, z, -1); reach(out, B.uaR, r, z, 1); } // two hands on a steering wheel
const H0 = new Float32Array(12), spot = (m, x, y, z) => [0, 1, 2].map(i => m[i * 4] * x + m[i * 4 + 1] * y + m[i * 4 + 2] * z + m[i * 4 + 3]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function reach(out, b, T, z, side) { // shoulder, elbow, hand: the elbow hangs down and a bit out
  const o = b * 12, S = [out[o + 3], out[o + 7], out[o + 11]], L1 = 0.292, L2 = 0.335, D = T.map((v, i) => v - S[i]), d = clamp(Math.hypot(...D), 0.12, L1 + L2 - 0.004), u = unit(D), right = [cos(z.yaw), 0, sin(z.yaw)], P = [right[0] * side * 0.45, -1, right[2] * side * 0.45], pu = dot(P, u), p = unit(P.map((v, i) => v - u[i] * pu)), a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(max(0, L1 * L1 - a * a));
  const U = unit(u.map((v, i) => v * a + p[i] * h)), F = unit(T.map((v, i) => v - S[i] - U[i] * L1)); let X = cross(U, F); X = Math.hypot(...X) < 0.02 ? unit(cross(U, u.map((v, i) => v - p[i]))) : unit(X);
  const set = (q, dir, at) => { const Y = dir.map(v => -v), Z = cross(X, Y); for (let i = 0; i < 3; i++) { out[q + i * 4] = X[i]; out[q + i * 4 + 1] = Y[i]; out[q + i * 4 + 2] = Z[i]; out[q + i * 4 + 3] = at[i]; } }; set(o, U, S); const E = S.map((v, i) => v + U[i] * L1); set(o + 12, F, E);
}

// The shape's corners are stored where they are when it stands straight, so each bone first takes its own joint back to zero.
// Bones of lost parts shrink to a point at the joint. `only` does the opposite: a loose arm or head, and nothing else.
export function skin(pal, bones, lost = 0, only = -1, kind = 0) {
  const JOINT = jointsOf(kind);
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
export function hitBody(bones, lost, o, d, most, fat = 0.012, kind = 0) {
  if (kind === GULL) fat = 0.34; /* a small thing in the air, and a thumb */ const H = four(kind) ? DOGH : kind === GULL ? GULLH : HULL, bulk = spec(kind).bulk;
  let best = null, m = most; const cx = bones[3] - o[0], cy = bones[7] - o[1], cz = bones[11] - o[2], al = max(0, cx * d[0] + cy * d[1] + cz * d[2]), ax = cx - d[0] * al, ay = cy - d[1] * al, az = cz - d[2] * al; if (ax * ax + ay * ay + az * az > (bulk > 1 ? 3.6 : 1.9)) return null; // nowhere near
  for (let b = 0; b < BONES; b++) {
    if (lost & LOST[PART_OF[b]]) continue; const q = b * 12, h = H[b], K = PART_OF[b] ? bulk : 1, x = o[0] - bones[q + 3], y = o[1] - bones[q + 7], z = o[2] - bones[q + 11]; let a = 0, e = m, ok = true;
    for (let i = 0; i < 3 && ok; i++) { const R0 = bones[q + i], R1 = bones[q + 4 + i], R2 = bones[q + 8 + i], s2 = R0 * R0 + R1 * R1 + R2 * R2, p = (x * R0 + y * R1 + z * R2) / s2, v = (d[0] * R0 + d[1] * R1 + d[2] * R2) / s2, inv = 1 / (v || 1e-12); const g = i === 1 ? 1 : K; let t0 = (h[i] * g - fat - p) * inv, t1 = (h[i + 3] * g + fat - p) * inv; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } if (t0 > a) a = t0; if (t1 < e) e = t1; if (a > e) ok = false; }
    if (ok && a < m) { m = a; best = { t: a, bone: b, part: PART_OF[b] }; }
  }
  return best;
}
