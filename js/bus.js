// The armored bus: it creeps along the whole street, stops where somebody shouts, and waits until they're on board. It only ever points north, so it's one straight box.
import { Geo, M, hex, shade } from './geo.js';
import { letters } from './town.js';
import { seeded } from './math.js';
// meters and seconds. wide, long: half of it. hits: how many blows it takes. patch: what one piece of wood gives back. hear: how far ahead of the stop you hear them. pack: how long they need (alone: when there's only one of you). hold: how long the end of the road takes. down: how long somebody on the ground has left
export const BUS = { wide: 1.35, long: 4.9, high: 3.1, fast: 1.5, hits: 240, patch: 24, mend: 40, hear: 16, pack: 30, alone: 22, hold: 60, down: 22, stops: 5, soul: 100, most: 3 };
export const TURRET = { z: -0.6, y: 2.86, belt: 120, back: 40, up: [0.8, BUS.long + 0.62] }; // the gun on the roof: where you stand, how many shots, how many you get back for everybody you save, and where the ladder is
export const ROLL = 0, STOP = 1, END = 2; // what the bus is doing
export const NONE = 0, CRY = 1, PACK = 2, COME = 3, IN = 4, LOST_ = 5, HURT = 6, WANT = 7; // what the one you came for is doing
// Some of them won't leave without something. Which stops, what it is, and what it has to do with your gun
export const WANTS = ['cat', 'guitar', 'pizza']; export const wants = (seed, n) => { const r = seed % 3; return n === r || seed % 2 && n === r + 2 ? (seed + n) % 3 : -1; }; // answers which one, or -1
export const COVER = { far: 14, gap: 0.85, slow: 1.5, hurt: 7, much: 13 }; // what they do with a gun: how far they dare, how often they fire, and what it does. slow and much: with a big one
export const DOOR = [-4.5, -3.35], MID = (DOOR[0] + DOOR[1]) / 2; // a folding door on each side, just ahead of the front wheels. Only the one facing the house opens
export const facing = home => home.door.x < 0 ? -1 : 1; // which side that is
export const gate = (b, s) => [s * (BUS.wide + 0.55), b.z + MID]; // where you get on
// How far a spot is from the bus, and the closest point on it
export function side(b, x, z) { const px = Math.max(-BUS.wide, Math.min(BUS.wide, x)), pz = Math.max(b.z - BUS.long, Math.min(b.z + BUS.long, z)); return { x: px, z: pz, d: Math.hypot(x - px, z - pz) }; }
export function shove(b, p, r) { // moves a round thing out of the bus
  const w = BUS.wide + r, l = BUS.long + r, z = p.z - b.z; if (Math.abs(p.x) >= w || Math.abs(z) >= l) return false; if (w - Math.abs(p.x) < l - Math.abs(z)) p.x = Math.sign(p.x || 1) * w; else p.z = b.z + Math.sign(z || 1) * l; return true;
}
export const boxOf = b => [-BUS.wide, 0.3, b.z - BUS.long, BUS.wide, BUS.high, b.z + BUS.long];
// Which houses somebody shouts from on this trip, in the order the bus gets there. homes: [{ room, door: { x, z } }]. The gray house is always one of them, and the one with the party nearly always
export function stopsOf(seed, homes) {
  const R = seeded(seed * 104729 + 7), l = homes.map((h, i) => ({ i, z: h.door.z, k: h.room.h > 4 ? -1 : h.room.frat ? R() * 0.45 : R() })).sort((a, b) => a.k - b.k), out = []; for (const q of l) if (out.length < BUS.stops && out.every(p => Math.abs(p.z - q.z) > 14)) out.push(q);
  return out.sort((a, b) => b.z - a.z).map(q => q.i);
}
export const LOOKS = [ // the ones who shout, in the order of T.SOULS in words.js
  { skin: 0xd8a888, top: 0x9a5a7a, legs: 0x4a4a5a, shoe: 0x6a4a3a, hair: 0xb8b0a8, alive: 1 }, { skin: 0xc99a78, top: 0x5a6a3a, legs: 0x6a5a44, shoe: 0x2a2624, hair: 0x5a4030, alive: 1 }, { skin: 0x9a6a4a, top: 0xb8a860, legs: 0x3a4252, shoe: 0x3a3028, hair: 0x2a2422, alive: 1, cap: 0x7a2a22 },
  { skin: 0xe0b498, top: 0x3a6a8a, legs: 0x2c2c34, shoe: 0x8a2a30, hair: 0xa8743a, alive: 1 }, { skin: 0x7a5038, top: 0xa8a49a, legs: 0x5a4a3a, shoe: 0x2a2a2a, hair: 0xd0ccc4, alive: 1 }, { skin: 0xd09a78, top: 0xc85a8a, legs: 0x3a5a7a, shoe: 0xd8d4cc, hair: 0x1f1a1a, alive: 1 }];
export const WHEELS = [[-1.18, -2.65], [1.18, -2.65], [-1.18, 2.3], [1.18, 2.3], [-1.18, 3.5], [1.18, 3.5]];
export function busMesh() { // bones: 0 the body, 1 to 6 the wheels
  const g = new Geo(), W = BUS.wide - 0.05, L = BUS.long - 0.1, c = hex(0x5b6348), d = shade(c, 0.62), st = hex(0x6a6e70), k = hex(0x17181a), rust = hex(0x7a4a2c), P = M.metal, lamp = hex(0xffe2a8); g.bone = 0;
  const [D0, D1] = DOOR, K = 0.3, no = hex(0x020202), glass = hex(0x1d2226), gold = hex(0xb8902c), TOP = 2.5; for (const [z0, z1] of [[-L, D0], [D1, L]]) { g.box(-W, 0.5, z0, W, 1.55, z1, c, P); g.box(-W + 0.04, 1.55, z0 + (z0 < D0 ? 0.06 : 0), W - 0.04, 2.15, z1 - (z1 > D1 ? 0.04 : 0), glass, P); g.box(-W, 2.15, z0, W, TOP, z1, c, P); g.box(-W + 0.12, 0.34, z0 + 0.2, W - 0.12, 0.5, z1 - 0.1, k, P); } g.box(-W, TOP, -L + 0.04, W, 2.85, L, c, P, 0.03);
  // the way in: nothing but black behind the doors, and one step up
  g.box(-K, 0.34, D0, K, TOP, D1, no); g.box(-W + 0.02, 0.34, D0, W - 0.02, 0.46, D1, no); g.box(-W + 0.02, TOP - 0.02, D0, W - 0.02, TOP, D1, no); for (const [z0, z1] of [[D0, D0 + 0.02], [D1 - 0.02, D1]]) g.box(-W + 0.02, 0.46, z0, W - 0.02, TOP, z1, no);
  for (const s of [-1, 1]) { const J = (z0, y0, z1, y1, o, col) => g.box(s > 0 ? W - 0.02 : -W - o, y0, z0, s > 0 ? W + o : -W + 0.02, y1, z1, col, P); J(D0 - 0.09, 0.4, D0, TOP + 0.1, 0.05, st); J(D1, 0.4, D1 + 0.09, TOP + 0.1, 0.05, st); J(D0 - 0.09, TOP, D1 + 0.09, TOP + 0.1, 0.06, st); J(D0, 0.34, D1, 0.45, 0.07, gold); }
  for (const s of [-1, 1]) { // plates over the windows, with slits between them
    const X = (a, b) => s > 0 ? [W - a, W + b] : [-W - b, -W + a]; for (let q = 0; q < 5; q++) { const z = D1 + 0.16 + q * 1.52, [x0, x1] = X(0.05, 0.05), tone = [st, d, st, rust, d, st][(q + (s > 0 ? 2 : 0)) % 6]; g.box(x0, 1.5, z, x1, 1.78, z + 1.4, tone, P); g.box(x0, 1.92, z, x1, 2.22, z + 1.4, shade(tone, 0.85), P); for (const y of [1.56, 2.16]) for (const e of [0.08, 1.28]) g.box(s > 0 ? x1 : x0 - 0.02, y, z + e, s > 0 ? x1 + 0.02 : x0, y + 0.05, z + e + 0.05, k, P); }
    const [a0, a1] = X(0.02, 0.09); g.box(a0, 0.42, -2.05, a1, 1.02, 1.65, d, P); g.box(a0, 0.98, D1 + 0.09, a1, 1.08, L - 0.2, gold, P); for (const [z0, z1] of [[-3.25, -2.05], [1.65, 4.15]]) g.box(a0, 1.02, z0, a1, 1.12, z1, k, P);
    g.rod('z', -L + 0.5, L - 0.4, s * (W - 0.12), 3.08, 0.03, k, P, 6); for (let z = -L + 0.5; z < L; z += 1.55) g.rod('y', 2.8, 3.08, s * (W - 0.12), z, 0.025, k, P, 6);
  }
  // the front: a ram, bars over the glass, and more lights than it needs
  g.box(-W - 0.05, 0.35, -L - 0.14, W + 0.05, 0.95, -L, st, P); { const A = [-W - 0.05, 0.3, -L - 0.14], B = [0, 0.3, -L - 0.75], C = [0, 1.15, -L - 0.5], D = [-W - 0.05, 1.15, -L - 0.12], F = v => [-v[0], v[1], v[2]]; g.quad(B, A, D, C, st, P); g.quad(F(A), F(B), F(C), F(D), shade(st, 0.85), P); g.tri(D, F(D), C, shade(st, 1.1), P); }
  for (let x = -W + 0.2; x < W; x += 0.27) g.box(x - 0.02, 1.56, -L - 0.02, x + 0.02, 2.14, -L + 0.05, st, P); for (const x of [-0.95, 0.95]) { g.rod('z', L, L + 0.05, x, 1.3, 0.16, lamp, M.glow, 10); g.box(x - 0.2, 1.1, -L - 0.03, x + 0.2, 1.5, -L, k, P); } for (const x of [-0.75, -0.25, 0.25, 0.75]) { g.box(x - 0.14, 2.88, -L + 0.12, x + 0.14, 3.1, -L + 0.3, k, P); g.box(x - 0.11, 2.91, -L + 0.1, x + 0.11, 3.07, -L + 0.12, lamp, M.glow); }
  g.box(-0.85, 2.3, -L - 0.01, 0.85, 2.72, -L + 0.05, k); { const t = new Geo(); letters(t, 'OUT OF TOWN', 0, 0, 0, 0.026, hex(0xffa030), M.glow); g.add(t, 0.74, 2.42, -L - 0.02, Math.PI); }
  // the roof: sandbags, a spare wheel, somebody's bicycle money
  for (let q = 0; q < 7; q++) for (const s of [-1, 1]) g.ball(s * 0.86, 2.95, -2.6 + q * 0.62, 0.26, 0.14, 0.33, shade(hex(0x9a8a66), 0.85 + (q * 7 + (s > 0 ? 3 : 0)) % 5 * 0.07), M.cloth, 7, 4); g.rod('y', 2.86, 3.06, 0, 2.9, 0.42, k, M.cloth, 14); g.box(-0.5, 2.86, 0.4, 0.5, 3.2, 1.6, hex(0x6a4a30), M.floor); g.box(-0.52, 3.04, 0.7, 0.52, 3.1, 0.78, k); g.box(-0.3, 2.86, -3.4, 0.35, 3.05, -2.9, hex(0x3f5a3a), P);
  // the ring the gun goes around on. You stand in the middle
  { const y = TURRET.y, z = TURRET.z, n = 16, r = 0.46; for (let k = 0; k < n; k++) { const a = k / n * 6.2832, e = (k + 1) / n * 6.2832, at = (q, s, h) => [Math.sin(q) * s, h, z - Math.cos(q) * s], lo = y + 0.82, hi = y + 0.88, c0 = shade(st, 0.8); g.quad(at(a, r + 0.05, lo), at(a, r + 0.05, hi), at(e, r + 0.05, hi), at(e, r + 0.05, lo), c0, P); g.quad(at(a, r + 0.05, hi), at(a, r - 0.03, hi), at(e, r - 0.03, hi), at(e, r + 0.05, hi), st, P); g.quad(at(e, r - 0.03, lo), at(e, r - 0.03, hi), at(a, r - 0.03, hi), at(a, r - 0.03, lo), c0, P); } for (let k = 0; k < 4; k++) { const a = 0.785 + k * 1.571; g.rod('y', y, y + 0.84, Math.sin(a) * r, z - Math.cos(a) * r, 0.028, hex(0x17181a), P, 6); } }
  // the back: shut for good, with a spare wheel, a ladder and directions
  g.box(-W + 0.1, 0.62, L, W - 0.1, 2.12, L + 0.05, st, P); g.box(-W + 0.22, 0.74, L + 0.05, W - 0.22, 2.0, L + 0.08, d, P); for (const y of [1.72, 1.86]) g.box(-0.9, y, L + 0.08, 0.35, y + 0.05, L + 0.09, k); g.rod('z', -L - 0.26, -L - 0.06, -0.3, 1.18, 0.4, k, M.cloth, 16); g.rod('z', -L - 0.28, -L - 0.24, -0.3, 1.18, 0.2, st, P, 8); g.box(-W, 0.36, L, W, 0.56, L + 0.16, st, P);
  for (const x of [0.6, 0.98]) g.rod('y', 0.6, 2.95, x, L + 0.16, 0.025, k, P, 6); for (let y = 0.8; y < 2.9; y += 0.32) g.rod('x', 0.6, 0.98, y, L + 0.16, 0.02, k, P, 6); for (const x of [-1.16, 1.16]) g.box(x - 0.09, 1.0, L + 0.04, x + 0.09, 1.32, L + 0.09, hex(0xa01810), M.glow);
  { const t = new Geo(), w = letters(t, 'DOOR IS ON THE SIDE', 0, 0, 0, 0.0155, hex(0xe8dcc0)); g.add(t, -0.35 - w / 2, 2.3, L + 0.012); } for (const s of [-1, 1]) { const t = new Geo(), w = letters(t, 'COUNTY RESCUE. PROBABLY', 0, 0, 0, 0.034, hex(0xe8dcc0)); if (s > 0) g.add(t, W + 0.012, 2.42, w / 2, Math.PI / 2); else g.add(t, -W - 0.012, 2.42, -w / 2, -Math.PI / 2); }
  WHEELS.forEach((_, i) => { g.bone = i + 1; g.rod('x', -0.17, 0.17, 0, 0, 0.5, k, M.cloth, 16); g.rod('x', -0.19, 0.19, 0, 0, 0.27, st, P, 8); for (let a = 0; a < 12; a++) { const t = a / 12 * 6.283; g.box(-0.16, Math.sin(t) * 0.49 - 0.04, Math.cos(t) * 0.49 - 0.04, 0.16, Math.sin(t) * 0.49 + 0.04, Math.cos(t) * 0.49 + 0.04, k, M.cloth); } });
  // the doors: two leaves a side. They lie along the side when shut, and fold in when open
  for (const [n, , f] of LEAVES) { g.bone = n; const h = (D1 - D0) / 2 - 0.01, B = (z0, y0, z1, y1, o, col, m = P) => g.box(-0.025 - o, y0, Math.min(z0 * f, z1 * f), 0.025 + o, y1, Math.max(z0 * f, z1 * f), col, m); B(0, 0.47, h, TOP - 0.03, 0, d); B(0.07, 0.56, h - 0.07, 0.94, 0.012, st); B(0, 0.98, h, 1.08, 0.014, gold); B(0.08, 1.2, h - 0.08, 2.3, 0.006, glass); for (const y of [1.36, 1.62, 1.88, 2.14]) B(0.05, y, h - 0.05, y + 0.09, 0.022, st); B(h - 0.03, 0.47, h, TOP - 0.03, 0.01, no, 0); }
  return g;
}
const LEAVES = [[7, -1, 1], [8, -1, -1], [9, 1, 1], [10, 1, -1]]; // bone, side, and which way it reaches from its hinge
const BODY = new Float32Array(12);
export function busBones(b, out, joint) { joint(BODY, 0, null, 0, 0, b.bob || 0, b.z, 0, 0, b.lean || 0); out.set(BODY, 0); WHEELS.forEach(([x, z], i) => joint(out, (i + 1) * 12, null, 0, x, 0.5, b.z + z, -(b.spin || 0), 0, 0)); for (const [n, s, f] of LEAVES) joint(out, n * 12, BODY, 0, s * (BUS.wide - 0.05), 0, f > 0 ? DOOR[0] : DOOR[1], 0, -s * f * 1.5 * (b.open?.[s] || 0), 0); for (let k = 11; k < 16; k++) out.set(BODY, k * 12); return out; }
