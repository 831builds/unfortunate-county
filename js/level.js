// Where you are: which level is on, its boxes, what a shot touches, and the ways around things. The places themselves are in yard.js and street.js.
import { clamp, hitBox } from './math.js';
import { setRigs, rigBoxes } from './boom.js';
import { DOORS, setDoors } from './doors.js';
import { JEEP, rideOf } from './jeep.js';
import yard from './yard.js';
import street from './street.js';
import grove from './grove.js';
import acre from './acre.js';
import field from './field.js';
import river from './river.js';
import fair from './fair.js';
import timber from './timber.js';
import harbor from './harbor.js';
import { court, stash } from './arena.js';

export const LEVELS = { street, grove, acre, field, river, fair, timber, harbor, yard, court, stash }, DUELS = ['court', 'stash'], TOUR = ['street', 'grove', 'acre', 'field', 'river', 'fair', 'timber', 'harbor']; // TOUR: the order in which the bus goes through them
export const onward = id => TOUR[TOUR.indexOf(id) + 1] || (TOUR.includes(id) ? TOUR[0] : null), numberOf = id => TOUR.indexOf(id) + 1, codeOf = id => numberOf(id) || (DUELS.includes(id) ? 21 + DUELS.indexOf(id) : 0), placeOf = n => TOUR[n - 1] || DUELS[n - 21]; // what comes next. After the last one it starts again, and it gets worse
export const CELL = 0.5, DETOUR = 120; // DETOUR: a boarded door counts as this many extra steps, so they walk around when there's another way
export let LEVEL, EDGE, START, LAMPS, GATES, PICKUPS, ROOMS, NX, NZ, FAR; let lanes, HIGH = []; export let UPS = []; let LINK = null, HOMES = []; export const homes = () => HOMES; /* houses you can go into: { room, door: the one at the front } */ // these change together, and everybody who imports them sees the new ones
export function forget() { for (const k in LEVELS) if (LEVELS[k] !== LEVEL) LEVELS[k].forget?.(); } // a phone only has to remember the place it's in
export function useLevel(id) {
  LEVEL = LEVELS[id] || street; LEVEL.prepare?.(); ({ EDGE, START, LAMPS, GATES, PICKUPS, ROOMS } = LEVEL); FAR = LEVEL.FAR || 65000; NX = Math.ceil((EDGE.x1 - EDGE.x0) / CELL); NZ = Math.ceil((EDGE.z1 - EDGE.z0) / CELL);
  HIGH = LEVEL.HIGH || []; stack(LEVEL.UPS || []); lanes = [0, 1, 2, 3].map(() => new Int32Array(ALL)); setDoors(LEVEL.DOORS); HOMES = LEVEL.BUS ? ROOMS.map(room => ({ room, door: DOORS.find(d => d.what === 'the front door' && d.x > room.x0 - 0.6 && d.x < room.x1 + 0.6 && d.z > room.z0 - 0.6 && d.z < room.z1 + 0.6) })) : []; setRigs(LEVEL.RIGS); rideOf(LEVEL.id); JEEP.park = LEVEL.PARK; return LEVEL;
}
// solids stop shots and views, walk stops feet, free is walk without the gaps only zombies fit through
export function buildLevel(id) {
  if (id) useLevel(id); const l = LEVEL.build(), solids = [...l.solids, ...rigBoxes()], walk = [...solids.filter(s => s[1] < 1.1 && s[4] > 0.35 && !s.step), ...l.only]; for (const u of UPS) for (const s of solids) if (!s.step && s[1] < u.y + 1.1 && s[4] > Math.max(u.y, u.y1 ?? 0) + 0.35 && s[0] < u.x1 + 0.3 && s[3] > u.x0 - 0.3 && s[2] < u.z1 + 0.3 && s[5] > u.z0 - 0.3) walk.push(Object.assign(s.slice(), { lv: 1 })); // what stands upstairs only stops the ones upstairs
  const parts = (l.parts || [...[l.mesh, ...l.more, l.far].map(g => ({ g, reach: 999 })), { g: l.blades, reach: 999, grass: true }]).filter(p => p.g.i.length).map(p => { if (!(p.g.v instanceof Float32Array)) p.g.v = new Float32Array(p.g.v); return { ...p, box: size(p.g) }; });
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

// --- how high the ground is ---
// HIGH: porches, stairs, and floors with nothing under them. UPS: upper floors, with rooms below. { x0, z0, x1, z1, y, y1?, ax? } (y1: the height at the far end, for a sloping roof)
// Everybody carries their own height (y). It decides which floor they're on, and the floor decides the next y. STEP: how far below a floor you still count as being on it (halfway up the stairs)
export const STEP = 1.35; const tilt = (h, a, b, x, z) => a === b ? a : a + (b - a) * (h.ax === 'x' ? (x - h.x0) / (h.x1 - h.x0) : (z - h.z0) / (h.z1 - h.z0)), over = (h, x, z) => x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1;
export function floorAt(x, z, y = 0) { // y: where whoever is asking is now
  for (const h of HIGH) if (over(h, x, z)) { const v = tilt(h, h.y0, h.y1, x, z); if (y - v <= STEP || h.y0 !== h.y1) return v; } /* nothing is ever above a flight of stairs */ if (y > 1.2) for (const u of UPS) if (over(u, x, z) && y > u.y - 0.7) return u.y1 === undefined ? u.y : tilt(u, u.y, u.y1, x, z); return 0;
}
export const upAt = (x, z, y) => { if (y > 1.2) for (let i = 0; i < UPS.length; i++) { const u = UPS[i]; if (y > u.y - STEP && over(u, x, z)) return i + 1; } return 0; }; // which upper floor somebody is on, 0 for none
export const ground = (x, z, y) => { const k = upAt(x, z, y); return k ? UPS[k - 1] : null; };
export const landing = (x, z, up) => { if (up) for (const u of UPS) if (over(u, x, z)) return floorAt(x, z, Math.max(u.y, u.y1 ?? 0)); return floorAt(x, z); }; // the other way around: how high somebody is, knowing only whether they're upstairs
export const level2 = (a, b) => Math.abs((a.y || 0) - (b.y || 0)) < 1.5; // on the same floor, or nearly
// Upper floors get rows of their own in the map of ways, below the real one. LINK: where the stairs (or a window) lead from one to the other
let ALL = 0, SHUT = null; function stack(ups) {
  UPS = ups; const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let rows = NZ; for (const u of UPS) { u.j0 = Math.floor((u.z0 - EDGE.z0) / CELL); u.row = rows + 1; rows += Math.ceil((u.z1 - EDGE.z0) / CELL) - u.j0 + 2; } ALL = NX * rows; LINK = new Int32Array(ALL).fill(-1); SHUT = new Uint8Array(ALL).fill(1, NX * NZ); // SHUT: spots nobody can ever be at
  UPS.forEach(u => { const own = []; for (let i = Math.floor((u.x0 - EDGE.x0) / CELL); i <= (u.x1 - EDGE.x0) / CELL; i++) for (let j = u.j0; j <= (u.z1 - EDGE.z0) / CELL; j++) { const x = (i + 0.5) * CELL + EDGE.x0, z = (j + 0.5) * CELL + EDGE.z0; if (!over(u, x, z)) continue; const top = floorAt(x, z, Math.max(u.y, u.y1 ?? 0)), c = (u.row + j - u.j0) * NX + i; if (top > u.y - STEP) { SHUT[c] = 0; own.push([c, x, z, top]); } if (HIGH.some(h => over(h, x, z)) && floorAt(x, z) > u.y - STEP) SHUT[j * NX + i] = 1; } u.own = own; });
  for (const u of UPS) for (const [c, x, z, top] of u.own) if (LINK[c] < 0) for (const [a, b] of NEAR) { const X = x + a * CELL, Z = z + b * CELL, h = floorAt(X, Z, top), k = upAt(X, Z, h); if (k && UPS[k - 1] === u) continue; const n = cellOf(X, Z, h); if (n !== c && !SHUT[n] && LINK[n] < 0 && Math.abs(h - top) < 0.75) { LINK[c] = n; LINK[n] = c; break; } }
}

// --- bumping and seeing ---
export { hitBox };
export function push(walk, p, r, over = -1e9) { // moves a round thing out of every box it's in. over: how high its feet are, for somebody in the air or on top of something
  const lv = upAt(p.x, p.z, p.y || 0) ? 1 : 0, out = s => { if ((s.lv || 0) !== lv || s[4] <= over) return; const x = clamp(p.x, s[0], s[3]), z = clamp(p.z, s[2], s[5]); let dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz; if (d >= r * r) return; if (d > 1e-9) { d = Math.sqrt(d); p.x = x + dx / d * r; p.z = z + dz / d * r; } else { const a = p.x - s[0], b = s[3] - p.x, c = p.z - s[2], e = s[5] - p.z, m = Math.min(a, b, c, e); if (m === a) p.x = s[0] - r; else if (m === b) p.x = s[3] + r; else if (m === c) p.z = s[2] - r; else p.z = s[5] + r; } };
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
const flat = (x, z) => clamp(Math.floor((z - EDGE.z0) / CELL), 0, NZ - 1) * NX + clamp(Math.floor((x - EDGE.x0) / CELL), 0, NX - 1);
const upper = (u, x, z) => (u.row + Math.floor((z - EDGE.z0) / CELL) - u.j0) * NX + clamp(Math.floor((x - EDGE.x0) / CELL), 0, NX - 1);
export const cellOf = (x, z, y = 0) => { const c = flat(x, z); if (y > 1.2) { const k = upAt(x, z, y), q = k ? upper(UPS[k - 1], x, z) : -1; if (k && !SHUT[q]) return q; if (k) { const X = (Math.floor((x - EDGE.x0) / CELL) + 0.5) * CELL + EDGE.x0, Z = (Math.floor((z - EDGE.z0) / CELL) + 0.5) * CELL + EDGE.z0; for (const u of UPS) if (u !== UPS[k - 1] && over(u, X, Z) && Math.abs(u.y - UPS[k - 1].y) < 1) { const t = upper(u, x, z); if (!SHUT[t]) return t; } } /* between a window and the roof in front of it */ } if (SHUT[c]) for (const u of UPS) if (over(u, x, z)) { const q = upper(u, x, z); if (!SHUT[q]) return q; } return c; }; // halfway up the stairs, a spot belongs to the floor its middle is on
function grid(s, r, f) { for (let j = Math.max(0, Math.floor((s[2] - r - EDGE.z0) / CELL)); j <= Math.min(NZ - 1, Math.floor((s[5] + r - EDGE.z0) / CELL)); j++) for (let i = Math.max(0, Math.floor((s[0] - r - EDGE.x0) / CELL)); i <= Math.min(NX - 1, Math.floor((s[3] + r - EDGE.x0) / CELL)); i++) { const x = (i + 0.5) * CELL + EDGE.x0, z = (j + 0.5) * CELL + EDGE.z0; if (x > s[0] - r && x < s[3] + r && z > s[2] - r && z < s[5] + r) f(i, j, x, z); } }
export function cells(s, r, f) { if (s.lv !== 1) grid(s, r, (i, j) => f(j * NX + i)); if (s.lv) for (const u of UPS) if (s[0] - r < u.x1 && s[3] + r > u.x0 && s[2] - r < u.z1 && s[5] + r > u.z0) grid(s, r, (i, j, x, z) => { if (over(u, x, z)) f((u.row + j - u.j0) * NX + i); }); } // lv: 0 on the ground, 1 upstairs, 2 both
export function blockedCells(walk, r = 0.27) { const b = SHUT.slice(); for (const s of walk) cells(s, r, k => { b[k] = 1; }); return b; }
export function doorCells(boxes, r = 0.27) { const b = new Uint8Array(ALL); boxes.forEach((s, i) => cells(s, r, k => { b[k] = i + 1; })); return b; } // which door a spot belongs to
const COST = [0, DETOUR / 3 | 0, DETOUR, DETOUR * 1.6 | 0]; // extra steps for a way in: glass or a door that is only shut, boards, and boards with a crowd in front
export function flow(blocked, x, z, out = new Uint16Array(ALL), doors = null, shut = null, y = 0) { // steps to the player from everywhere. doors: which door a spot is in. shut: 0 for open, else which of the costs above
  out.fill(65535); const c = cellOf(x, z, y), all = ALL, near = lanes[0], at = [0, 0, 0, 0], end = [0, 0, 0, 0]; let a = 0, b = 1, next = 65536; out[c] = 0; near[0] = c; if (blocked[c]) for (const t of [c - NX - 1, c - NX + 1, c + NX - 1, c + NX + 1]) if (t >= 0 && t < all && !blocked[t]) { out[t] = 1; near[b++] = t; } /* squeezed into a corner */ // every cost has its own lane, and in each lane the steps only grow, so the nearest is always at the front of one of them. next: the nearest in lanes 1 to 3
  const look = () => { next = 65536; for (let k = 1; k < 4; k++) if (at[k] < end[k]) { const v = out[lanes[k][at[k]]]; if (v < next) next = v; } };
  while (a < b || next < 65536) { let q; if (a < b && out[near[a]] <= next) q = near[a++]; else { let k = 1; while (at[k] >= end[k] || out[lanes[k][at[k]]] !== next) k++; q = lanes[k][at[k]++]; look(); }
    const n = out[q] + 1, i = q % NX; if (n > FAR) continue; const here = doors && doors[q] && shut[doors[q] - 1]; for (let k = 0; k < 5; k++) { const t = k === 4 ? LINK[q] : k === 0 ? i > 0 ? q - 1 : -1 : k === 1 ? i < NX - 1 ? q + 1 : -1 : k === 2 ? q - NX : q + NX; if (t < 0 || t >= all || out[t] !== 65535 || blocked[t]) continue; const w = doors && doors[t] && !here ? shut[doors[t] - 1] : 0; if (w) { out[t] = n + COST[w]; lanes[w][end[w]++] = t; look(); } else { out[t] = n; near[b++] = t; } } }
  return out;
}
// Every spot somebody on foot can get to, doors and windows open. Where a jump may end: never outside of the level
let known = null; export function walkable(level) { if (known?.of === level.id && known.at === LEVEL) return known.map; const b = blockedCells(level.walk.filter(q => q.door === undefined), 0.33), map = new Uint8Array(ALL), q = [], add = c => { if (c >= 0 && c < ALL && !map[c] && !b[c]) { map[c] = 1; q.push(c); } }; for (const [x, z] of [[START.x, START.z], [START.x, START.z - 3], ...(LEVEL.BUS ? [[3.2, LEVEL.BUS.from], [-3.2, LEVEL.BUS.to + 6], [3.2, (LEVEL.BUS.from + LEVEL.BUS.to) / 2]] : [])]) add(cellOf(x, z)); while (q.length) { const c = q.pop(), i = c % NX; add(i > 0 ? c - 1 : -1); add(i < NX - 1 ? c + 1 : -1); add(c - NX); add(c + NX); add(LINK[c]); } known = { of: level.id, at: LEVEL, map }; return map; }
export function downhill(f, x, z, y = 0) { // which way to walk
  const c = cellOf(x, z, y), i = c % NX, j = (c / NX) | 0, J0 = clamp(Math.floor((z - EDGE.z0) / CELL), 0, NZ - 1), rows = ALL / NX; let best = f[c], bx = 0, bz = 0, tie = -1;
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const I = i + di, J = j + dj; if (I < 0 || J < 0 || I >= NX || J >= rows) continue; if (di && dj && (f[j * NX + I] === 65535 || f[J * NX + i] === 65535)) continue; const v = f[J * NX + I] + (di && dj ? 0.4 : 0); if (v < best) { best = v; bx = di; bz = dj; } }
  tie = LINK[c]; if (tie >= 0 && f[tie] < best) { const T = spotOf(tie); bx = T[0] - x; bz = T[1] - z; const l = Math.hypot(bx, bz) || 1; return [bx / l, bz / l]; }
  if (!bx && !bz) return null; const tx = (i + bx + 0.5) * CELL + EDGE.x0 - x, tz = (J0 + bz + 0.5) * CELL + EDGE.z0 - z, l = Math.hypot(tx, tz) || 1; return [tx / l, tz / l];
}
function spotOf(c) { const i = c % NX; let j = (c / NX) | 0; if (j >= NZ) { const u = UPS.find((q, k) => j >= q.row && (k + 1 === UPS.length || j < UPS[k + 1].row)); j = j - u.row + u.j0; } return [(i + 0.5) * CELL + EDGE.x0, (j + 0.5) * CELL + EDGE.z0]; } // the middle of a spot
useLevel('yard'); // the page picks the real one
