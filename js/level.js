// Where you are: which level is on, its boxes, what a shot touches, and the ways around things. The places themselves are in yard.js and street.js.
import { clamp, hitBox } from './math.js';
import { setRigs, rigBoxes } from './boom.js';
import { DOORS, setDoors } from './doors.js';
import { JEEP } from './jeep.js';
import yard from './yard.js';
import street from './street.js';

export const LEVELS = { street, yard };
export const CELL = 0.5, DETOUR = 120; // DETOUR: a boarded door counts as this many extra steps, so they walk around when there's another way
export let LEVEL, EDGE, START, LAMPS, GATES, PICKUPS, ROOMS, NX, NZ, FAR; let lanes, HIGH = [], HOMES = []; export const homes = () => HOMES; /* houses you can go into: { room, door: the one at the front } */ // these change together, and everybody who imports them sees the new ones
export function useLevel(id) {
  LEVEL = LEVELS[id] || street; LEVEL.prepare?.(); ({ EDGE, START, LAMPS, GATES, PICKUPS, ROOMS } = LEVEL); FAR = LEVEL.FAR || 65000; NX = Math.ceil((EDGE.x1 - EDGE.x0) / CELL); NZ = Math.ceil((EDGE.z1 - EDGE.z0) / CELL); lanes = [0, 1, 2, 3].map(() => new Int32Array(NX * NZ));
  HIGH = LEVEL.HIGH || []; setDoors(LEVEL.DOORS); HOMES = LEVEL.BUS ? ROOMS.map(room => ({ room, door: DOORS.find(d => d.what === 'the front door' && d.x > room.x0 - 0.6 && d.x < room.x1 + 0.6 && d.z > room.z0 - 0.6 && d.z < room.z1 + 0.6) })) : []; setRigs(LEVEL.RIGS); JEEP.park = LEVEL.PARK; return LEVEL;
}
// solids stop shots and views, walk stops feet, free is walk without the gaps only zombies fit through
export function buildLevel(id) {
  if (id) useLevel(id); const l = LEVEL.build(), solids = [...l.solids, ...rigBoxes()], walk = [...solids.filter(s => s[1] < 1.1 && s[4] > 0.35 && !s.step), ...l.only]; const parts = (l.parts || [...[l.mesh, ...l.more, l.far].map(g => ({ g, reach: 999 })), { g: l.blades, reach: 999, grass: true }]).filter(p => p.g.i.length).map(p => { if (!(p.g.v instanceof Float32Array)) p.g.v = new Float32Array(p.g.v); return { ...p, box: size(p.g) }; });
  return { id: LEVEL.id, parts, solids: new Boxes(solids), walk: new Boxes(walk), free: new Boxes(walk.filter(b => !b.crew)) };
}
function size(g) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9, h = 0; for (let i = 0; i < g.v.length; i += 13) { a = Math.min(a, g.v[i]); c = Math.max(c, g.v[i]); b = Math.min(b, g.v[i + 2]); d = Math.max(d, g.v[i + 2]); h = Math.max(h, g.v[i + 1]); } return [a, b, c, d, h]; }

// A big pile of boxes that knows which ones are near. Things that can change (barrels, boards) are kept apart in `loose`
const PLOT = 4; export class Boxes {
  constructor(list = [], from = null) {
    if (from) { this.still = from.still; this.map = from.map; this.loose = from.loose.slice(); return; } this.still = list.filter(b => b.rig === undefined && b.door === undefined); this.loose = list.filter(b => b.rig !== undefined || b.door !== undefined); this.map = new Map();
    for (const s of this.still) for (let i = Math.floor(s[0] / PLOT); i <= Math.floor(s[3] / PLOT); i++) for (let j = Math.floor(s[2] / PLOT); j <= Math.floor(s[5] / PLOT); j++) { const k = i * 4096 + j, l = this.map.get(k); l ? l.push(s) : this.map.set(k, [s]); }
  }
  slice() { return new Boxes(null, this); } push(...b) { this.loose.push(...b); }
  *[Symbol.iterator]() { yield* this.still; yield* this.loose; } filter(f) { return [...this].filter(f); } find(f) { return this.still.find(f) || this.loose.find(f); } some(f) { return !!this.find(f); }
  plot(i, j) { return this.map.get(i * 4096 + j); }
  around(x, z, r, f) { for (let i = Math.floor((x - r) / PLOT); i <= Math.floor((x + r) / PLOT); i++) for (let j = Math.floor((z - r) / PLOT); j <= Math.floor((z + r) / PLOT); j++) { const l = this.map.get(i * 4096 + j); if (l) for (const s of l) if (f(s)) return true; } for (const s of this.loose) if (f(s)) return true; return false; }
  swap(rig, gone) { const l = this.loose; for (let i = 0; i < l.length; i++) if (l[i].rig === rig) l[i] = gone ? Object.assign([900, 0, 900, 900, 0, 900], { rig, was: l[i] }) : l[i].was || l[i]; }
}

// How high the ground is at a spot. Nearly always 0. There's never one floor above another that you can both stand on, so this one number is enough for porches, stairs and what's at the top of them
export function floorAt(x, z) { for (const h of HIGH) if (x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1) return h.y0 === h.y1 ? h.y0 : h.y0 + (h.y1 - h.y0) * (h.ax === 'x' ? (x - h.x0) / (h.x1 - h.x0) : (z - h.z0) / (h.z1 - h.z0)); return 0; }
export const level2 = (a, b) => Math.abs(floorAt(a.x, a.z) - floorAt(b.x, b.z)) < 1.5; // on the same floor, or nearly

// --- bumping and seeing ---
export { hitBox };
export function push(walk, p, r) { // moves a round thing out of every box it's in
  const out = s => { const x = clamp(p.x, s[0], s[3]), z = clamp(p.z, s[2], s[5]); let dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz; if (d >= r * r) return; if (d > 1e-9) { d = Math.sqrt(d); p.x = x + dx / d * r; p.z = z + dz / d * r; } else { const a = p.x - s[0], b = s[3] - p.x, c = p.z - s[2], e = s[5] - p.z, m = Math.min(a, b, c, e); if (m === a) p.x = s[0] - r; else if (m === b) p.x = s[3] + r; else if (m === c) p.z = s[2] - r; else p.z = s[5] + r; } };
  for (let k = 0; k < 2; k++) walk.around(p.x, p.z, r, out); return p;
}
// What you can see is finer than the boxes that stop a shot. This finds the real surface near the end of a shot, for the mark it leaves.
export class Surface {
  constructor(level) { this.parts = level.parts.filter(p => !p.grass); }
  build(g) { // each triangle: a corner, two edges, middle and size. Made for one part at a time, the first time a shot lands there
    const n = g.i.length / 3, T = new Float32Array(n * 13), W = 13, v = g.v; for (let k = 0, t = 0; t < n; k += 3, t++) { const [a, b, c] = [0, 1, 2].map(j => g.i[k + j] * W), o = t * 13; for (let j = 0; j < 3; j++) { T[o + j] = v[a + j]; T[o + 3 + j] = v[b + j] - v[a + j]; T[o + 6 + j] = v[c + j] - v[a + j]; T[o + 9 + j] = (v[a + j] + v[b + j] + v[c + j]) / 3; } T[o + 12] = Math.max(...[a, b, c].map(p => Math.hypot(v[p] - T[o + 9], v[p + 1] - T[o + 10], v[p + 2] - T[o + 11]))); } return T;
  }
  at(o, d, t0) { // t0: how far the shot went. Answers { p, n, m, c } or null
    const lo = Math.max(0, t0 - 0.5), hi = t0 + 0.9, mid = (lo + hi) / 2, X = o[0] + d[0] * mid, Y = o[1] + d[1] * mid, Z = o[2] + d[2] * mid, R = (hi - lo) / 2; let best = -1, t = hi, from = null;
    for (const part of this.parts) { const B = part.box; if (X + R < B[0] || X - R > B[2] || Z + R < B[1] || Z - R > B[3]) continue; const T = part.T ||= this.build(part.g); for (let k = 0, q = 0, n = T.length / 13; k < n; k++, q += 13) {
      const mx = T[q + 9] - X, my = T[q + 10] - Y, mz = T[q + 11] - Z, r = T[q + 12] + R; if (mx * mx + my * my + mz * mz > r * r) continue; const ux = T[q + 3], uy = T[q + 4], uz = T[q + 5], wx = T[q + 6], wy = T[q + 7], wz = T[q + 8], px = d[1] * wz - d[2] * wy, py = d[2] * wx - d[0] * wz, pz = d[0] * wy - d[1] * wx, det = ux * px + uy * py + uz * pz; if (det < 1e-9) continue;
      const sx = o[0] - T[q], sy = o[1] - T[q + 1], sz = o[2] - T[q + 2], U = (sx * px + sy * py + sz * pz) / det; if (U < 0 || U > 1) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, V = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (V < 0 || U + V > 1) continue; const a = (wx * qx + wy * qy + wz * qz) / det; if (a > lo && a < t) { t = a; best = k; from = part; }
    } } if (best < 0) return null; const T = from.T, q = best * 13, n = [T[q + 4] * T[q + 8] - T[q + 5] * T[q + 7], T[q + 5] * T[q + 6] - T[q + 3] * T[q + 8], T[q + 3] * T[q + 7] - T[q + 4] * T[q + 6]], l = Math.hypot(...n), v = from.g.v, a = from.g.i[best * 3] * 13; return { p: [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], n: n.map(e => e / l), m: v[a + 9], c: [v[a + 6], v[a + 7], v[a + 8]] };
  }
}
export function rayWorld(solids, o, d, most) { // how far you can see or shoot from o towards d. Walks from plot to plot, nearest first
  let m = most; if (d[1] < 0) m = Math.min(m, -o[1] / d[1]); for (const s of solids.loose) m = hitBox(s, o, d, m); let i = Math.floor(o[0] / PLOT), j = Math.floor(o[2] / PLOT); const a = Math.abs(d[0]) > 1e-9, b = Math.abs(d[2]) > 1e-9, si = d[0] > 0 ? 1 : -1, sj = d[2] > 0 ? 1 : -1, di = a ? PLOT / Math.abs(d[0]) : 1e9, dj = b ? PLOT / Math.abs(d[2]) : 1e9; let ti = a ? ((i + (si > 0)) * PLOT - o[0]) / d[0] : 1e9, tj = b ? ((j + (sj > 0)) * PLOT - o[2]) / d[2] : 1e9;
  for (let k = 0; k < 400; k++) { const l = solids.plot(i, j); if (l) for (const s of l) m = hitBox(s, o, d, m); const t = Math.min(ti, tj); if (t >= m || t > 1e8) break; if (ti < tj) { i += si; ti += di; } else { j += sj; tj += dj; } } return m;
}

// --- the way around things: for each player, every spot knows which way is closer ---
export const cellOf = (x, z) => clamp(Math.floor((z - EDGE.z0) / CELL), 0, NZ - 1) * NX + clamp(Math.floor((x - EDGE.x0) / CELL), 0, NX - 1);
export function cells(s, r, f) { for (let j = Math.max(0, Math.floor((s[2] - r - EDGE.z0) / CELL)); j <= Math.min(NZ - 1, Math.floor((s[5] + r - EDGE.z0) / CELL)); j++) for (let i = Math.max(0, Math.floor((s[0] - r - EDGE.x0) / CELL)); i <= Math.min(NX - 1, Math.floor((s[3] + r - EDGE.x0) / CELL)); i++) { const x = (i + 0.5) * CELL + EDGE.x0, z = (j + 0.5) * CELL + EDGE.z0; if (x > s[0] - r && x < s[3] + r && z > s[2] - r && z < s[5] + r) f(j * NX + i); } }
export function blockedCells(walk, r = 0.27) { const b = new Uint8Array(NX * NZ); for (const s of walk) cells(s, r, k => { b[k] = 1; }); return b; }
export function doorCells(boxes, r = 0.27) { const b = new Uint8Array(NX * NZ); boxes.forEach((s, i) => cells(s, r, k => { b[k] = i + 1; })); return b; } // which door a spot belongs to
const COST = [0, DETOUR / 3 | 0, DETOUR, DETOUR * 1.6 | 0]; // extra steps for a way in: glass or a door that is only shut, boards, and boards with a crowd in front
export function flow(blocked, x, z, out = new Uint16Array(NX * NZ), doors = null, shut = null) { // steps to the player from everywhere. doors: which door a spot is in. shut: 0 for open, else which of the costs above
  out.fill(65535); const c = cellOf(x, z), all = NX * NZ, near = lanes[0], at = [0, 0, 0, 0], end = [0, 0, 0, 0]; let a = 0, b = 1, next = 65536; out[c] = 0; near[0] = c; // every cost has its own lane, and in each lane the steps only grow, so the nearest is always at the front of one of them. next: the nearest in lanes 1 to 3
  const look = () => { next = 65536; for (let k = 1; k < 4; k++) if (at[k] < end[k]) { const v = out[lanes[k][at[k]]]; if (v < next) next = v; } };
  while (a < b || next < 65536) { let q; if (a < b && out[near[a]] <= next) q = near[a++]; else { let k = 1; while (at[k] >= end[k] || out[lanes[k][at[k]]] !== next) k++; q = lanes[k][at[k]++]; look(); }
    const n = out[q] + 1, i = q % NX; if (n > FAR) continue; const here = doors && doors[q] && shut[doors[q] - 1]; for (let k = 0; k < 4; k++) { const t = k === 0 ? i > 0 ? q - 1 : -1 : k === 1 ? i < NX - 1 ? q + 1 : -1 : k === 2 ? q - NX : q + NX; if (t < 0 || t >= all || out[t] !== 65535 || blocked[t]) continue; const w = doors && doors[t] && !here ? shut[doors[t] - 1] : 0; if (w) { out[t] = n + COST[w]; lanes[w][end[w]++] = t; look(); } else { out[t] = n; near[b++] = t; } } }
  return out;
}
export function downhill(f, x, z) { // which way to walk
  const c = cellOf(x, z), i = c % NX, j = (c / NX) | 0; let best = f[c], bx = 0, bz = 0;
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const I = i + di, J = j + dj; if (I < 0 || J < 0 || I >= NX || J >= NZ) continue; if (di && dj && (f[j * NX + I] === 65535 || f[J * NX + i] === 65535)) continue; const v = f[J * NX + I] + (di && dj ? 0.4 : 0); if (v < best) { best = v; bx = di; bz = dj; } }
  if (!bx && !bz) return null; const tx = (i + bx + 0.5) * CELL + EDGE.x0 - x, tz = (j + bz + 0.5) * CELL + EDGE.z0 - z, l = Math.hypot(tx, tz) || 1; return [tx / l, tz / l];
}
useLevel('yard'); // the page picks the real one
