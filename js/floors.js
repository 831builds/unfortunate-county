// A house with two real floors: a hall with a flight of stairs, rooms on both sides of it, the same again upstairs, and a window you can climb out of onto the porch roof.
// Measures are the house's own: x to the right when you face it, z towards the street.
import { Geo, M, hex, shade } from './geo.js';
import { holed, gap, pane, Inside, TALL, THICK, nook, papered } from './rooms.js';

export const UP = 2.85, ROOM = 2.65, TOP = 2.46, WIDE = 1.3, RUN = 3.5; // where the floor upstairs is, how high the walls on it are, where the ceiling hangs (just under the roof), how wide and long the stairs are
// The same building, one floor up. Boxes above a floor find out by themselves that they only matter upstairs (buildLevel in level.js)
export const above = (S, y = UP) => Object.assign(Object.create(S), {
  g: new Geo(), f: new Geo(), h: new Geo(), spots: [], lamps: [], doors: [],
  ghost(x0, y0, z0, x1, y1, z1) { S.ghost(x0, y0 + y, z0, x1, y1 + y, z1); },
  sill(x0, y0, z0, x1, y1, z1) { const [a, b, c, d] = S.box(x0, z0, x1, z1); S.W.solids.push(Object.assign([a, y0 + y, b, c, y1 + y, d], { step: true })); S.W.only.push(Object.assign([a, y, b, c, y + 1, d], { crew: true, lv: 1 })); },
  feet(x0, z0, x1, z1) { const [a, b, c, d] = S.box(x0, z0, x1, z1); S.W.only.push(Object.assign([a, y, b, c, y + 1, d], { lv: 1 })); },
  block(x0, y0, z0, x1, y1, z1, c, m = 0, t = 0) { this.g.box(x0, y0, z0, x1, y1, z1, c, m, t); this.ghost(x0, y0, z0, x1, y1, z1); },
  done() { S.g.add(this.g, 0, y, 0, 0); S.f.add(this.f, 0, y, 0, 0); S.h.add(this.h, 0, y, 0, 0); S.spots.push(...this.spots.map(([k, x, z, h, r]) => [k, x, z, h + y, r])); S.lamps.push(...this.lamps.map(([x, h, z, ...q]) => [x, h + y, z, ...q])); S.doors.push(...this.doors.map(d => ({ ...d, y: (d.y || 0) + (d.glass ? 0 : y), lv: 1 }))); },
});
// Slopes and upper floors for level.js, turned with the house. y0 is the height at z0, y1 at z1
export function region(S, list, x0, z0, x1, z1, y0, y1) {
  const b = S.box(x0, z0, x1, z1), A = S.at(0, z0), C = S.at(0, z1), alongX = Math.abs(C[0] - A[0]) > 0.01, flip = alongX ? C[0] < A[0] : C[1] < A[1], q = { x0: b[0], z0: b[1], x1: b[2], z1: b[3] };
  if (list === S.W.high) Object.assign(q, { y0: flip ? y1 : y0, y1: flip ? y0 : y1, ax: alongX ? 'x' : 'z' }); else if (y1 === undefined) q.y = y0; else Object.assign(q, { y: flip ? y1 : y0, y1: flip ? y0 : y1, ax: alongX ? 'x' : 'z' }); list.push(q);
}
const more = { // rooms only bigger houses have
  party(I, [x0, z0, x1, z1], a) { // whatever this was, it's over
    const cx = (x0 + x1) / 2, w = a === 'w', far = w ? x0 : x1, rect = [x0, z0, x1, z1]; I.put('pong', cx - 1.2, z1 - 3.1, 0); I.put('pong', cx + 1.5, z0 + 2.6, 1); I.wall('sofa', rect, a, z1 - 2.4, 0x7a4a2e); I.wall('sofa', rect, a, z0 + 5.2, 0x3f4a5a); I.wall('tv', rect, 's', cx + (w ? -1.6 : 1.6), true); I.wall('fridge', rect, 'n', far + (w ? 0.6 : -0.6)); I.wall('shelf', rect, 'n', cx); I.floor('big', cx, (z0 + z1) / 2); I.floor('gun', cx + 2, z1 - 1); I.floor('floor', cx - 2, z0 + 1.2); I.lamp(cx, z1 - 2.8, [0.75, 0.28, 0.3], 7.5); I.lamp(cx, z0 + 2.8, [0.28, 0.4, 0.75], 7.5);
    const g = I.S.g, R = I.R, red = hex(0xb02a20), keg = hex(0x9aa0a4); for (let k = 0; k < 34; k++) { const x = x0 + 0.4 + R() * (x1 - x0 - 0.8), z = z0 + 0.4 + R() * (z1 - z0 - 0.8); if (R() < 0.5) g.rod('y', 0.03, 0.14, x, z, 0.034, red, M.plaster, 7, 0.046); else g.rod('x', x - 0.06, x + 0.06, 0.075, z, 0.042, red, M.plaster, 7); }
    for (const [x, z] of [[cx + 0.4, z0 + 0.6], [cx + 0.95, z0 + 0.55]]) { g.rod('y', 0.03, 0.62, x, z, 0.2, keg, M.metal, 12); g.rod('y', 0.2, 0.24, x, z, 0.21, shade(keg, 0.7), M.metal, 12); g.rod('y', 0.62, 0.78, x, z, 0.03, shade(keg, 0.6), M.metal, 6); I.S.ghost(x - 0.2, 0, z - 0.2, x + 0.2, 0.62, z + 0.2); }
  },
};
const fill = (I, [type, o], rect, a, b) => more[type] ? more[type](I, rect, a, o) : I.furnish(type, rect, a, b, o);
// One side of the hall: a wall with a way into each room, and walls between the rooms. rooms: from the street to the back, cut: where one ends and the next begins
function wing(I, S, { rooms, cut }, wall, out, B, blocked, high, trim, pl, pl2, y = 0, back = []) {
  const w = wall < out ? 'e' : 'w', t = 0.06, x0 = Math.min(wall + (w === 'e' ? t : 0), out), x1 = Math.max(wall - (w === 'w' ? t : 0), out), Z = [B, ...cut, -B], holes = [], cross = [];
  rooms.forEach((_, k) => { const hi = Z[k] - 0.15, lo = Z[k + 1] + 0.15, free = blocked ? [[Math.max(lo, blocked[1] + 0.1), hi], [lo, Math.min(hi, blocked[0] - 0.1)]] : [[lo, hi]], q = free.filter(([a, b]) => b - a > 1.3).sort((p, r) => (r[1] - r[0]) - (p[1] - p[0]))[0]; if (q) holes.push(gap(Math.max(q[0] + 0.65, Math.min(q[1] - 0.65, (q[0] + q[1]) / 2)))); else cross.push(k); });
  { let h = 0; rooms.forEach((_, k) => { if (cross.includes(k)) return; const [a, b] = holes[h++]; if ([k - 1, k + 1].some(q => cross.includes(q)) || k === rooms.length - 1 && back.some(([s, u]) => s !== 'b' || u > x0 && u < x1)) return; const r = S.box(x0, Z[k + 1], x1, Z[k]), d = S.box(wall, a, wall, b), flat = d[2] - d[0] > 0.5; (S.W.cells ||= []).push({ x0: r[0], z0: r[1], x1: r[2], z1: r[3], y, door: flat ? { ax: 'x', at: d[1], a: d[0], b: d[2] } : { ax: 'z', at: d[0], a: d[1], b: d[3] } }); }); } // rooms with one way in, which can be closed for good (seals.js)
  { let h = 0; const mid = (x0 + x1) / 2; rooms.forEach((_, k) => { const R = [x0, Z[k + 1], x1, Z[k]], q = !cross.includes(k) ? null : k < rooms.length - 1 && !cross.includes(k + 1) ? cut[k] : cut[k - 1]; if (q === null) { const [a, b] = holes[h++]; (S.nooks ||= []).push(nook(S, R, wall, (a + b) / 2, 'z', y)); } else if (q !== undefined) (S.nooks ||= []).push(nook(S, R, mid, q, 'x', y)); }); }
  holed(S, 'z', wall, -B, B, holes, pl, pl2, high, trim, 0.12); cut.forEach((z, k) => holed(S, 'x', z, x0, x1, cross.includes(k) || cross.includes(k + 1) ? [gap((x0 + x1) / 2)] : [], pl2, pl, high, trim, 0.12));
  rooms.forEach((r, k) => fill(I, r, [x0, Z[k + 1] + (k < rooms.length - 1 ? t : 0), x1, Z[k] - (k ? t : 0)], w === 'e' ? 'e' : 'w', k === 0 ? 's' : 'n'));
}
// o: like house() in kit.js. o.plan: { hall: [from, to], side: -1 stairs on the left of the hall or 1 on the right, l, r: the wings downstairs, ul, ur: upstairs, out: where the window over the porch is, back, wall, wall2, floor }
export function twoFloors(S, o, trim) {
  const { w, d, plan: p } = o, a = w / 2, b = d / 2, T = THICK, h = T / 2, A = a - T, B = b - T, [h0, h1] = p.hall, g = S.g, W = S.W, pl = papered(p.wall || 0xb9a583, p.raw ? null : w + d + S.x), pl2 = papered(p.wall2 || p.wall || 0x9fa898, p.raw ? null : w + d + S.x), sid = [o.paint, o.skin ?? M.siding], wood = hex(p.floor || 0x7b5535), white = hex(0xb8b09c), left = p.side < 0;
  const s0 = left ? h0 + 0.06 : h1 - 0.06 - WIDE, s1 = s0 + WIDE, f0 = B - 1.9, f1 = f0 - RUN, open = left ? s1 : s0, block = [f1, f0]; // the stairs start at f0, near the front door, and end at f1
  const I = new Inside(S, W.R, p.lit !== false); wing(I, S, p.l, h0, -A, B, left ? block : null, TALL - 0.01, trim, pl, pl2, 0, p.back); wing(I, S, p.r, h1, A, B, left ? null : block, TALL - 0.01, trim, pl2, pl, 0, p.back); I.lamp((left ? s1 + h1 : h0 + s0) / 2, 0.6, [0.6, 0.45, 0.28], 5.5);
  // the stairs: solid all the way down, a rail on the open side
  const N = 15, step = UP / N, tread = shade(wood, 0.9), rise = hex(0xcfcabc); for (let k = 0; k < N; k++) { const z1 = f0 - RUN * k / N, z0 = f0 - RUN * (k + 1) / N, y = step * (k + 1); g.box(s0, k ? y - step - 0.02 : 0, z0, s1, y - 0.03, z1, rise, M.plaster); g.box(s0, y - 0.03, z0, s1, y, z1 + 0.03, tread, M.floor); if (k) g.box(s0, 0, z0, s1, y - step, z1, shade(rise, 0.8), M.plaster); const q = S.box(s0, z0, s1, z1); W.solids.push(Object.assign([q[0], 0, q[1], q[2], y, q[3]], { step: true })); }
  region(S, W.high, s0, f1, s1, f0, UP, 0); S.feet(open - 0.05, f1, open + 0.05, f0); { const mid = f0 - RUN * 0.65; S.feet(s0, f1, s1, mid); } // nobody walks through them from underneath
  const rail = (G, x0, y0, z0, x1, y1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.16)), e = 0.022, ax = Math.abs(x1 - x0) > Math.abs(z1 - z0); for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t; G.box(x - e / 2, y, z - e / 2, x + e / 2, y + 0.86, z + e / 2, trim); } const u = [ax ? 0 : 0.035, 0, ax ? 0.035 : 0], P = (q, s, k) => [q[0] + u[0] * s, q[1] + k, q[2] + u[2] * s], c = [x0, y0 + 0.86, z0], q = [x1, y1 + 0.86, z1]; for (const s of [1, -1]) { const F = [P(c, s, 0), P(q, s, 0), P(q, s, 0.06), P(c, s, 0.06)]; G.quad(...F, wood, M.floor); G.quad(F[1], F[0], F[3], F[2], wood, M.floor); } const t = [P(c, 1, 0.06), P(q, 1, 0.06), P(q, -1, 0.06), P(c, -1, 0.06)]; G.quad(...t, wood, M.floor); G.quad(t[1], t[0], t[3], t[2], wood, M.floor); };
  rail(g, open, step, f0, open, UP, f1);
  // the floor upstairs, with a hole for the stairs, and the ceiling under it
  const parts = [[-A, -B, A, f1], [-A, f0, A, B], [-A, f1, s0, f0], [s1, f1, A, f0]]; for (const [x0, z0, x1, z1] of parts) { if (x1 - x0 < 0.02) continue; g.quad([x0, TALL, z0], [x1, TALL, z0], [x1, TALL, z1], [x0, TALL, z1], white, M.plaster); g.quad([x0, UP, z1], [x1, UP, z1], [x1, UP, z0], [x0, UP, z0], shade(wood, 0.95), M.floor); S.ghost(x0, TALL, z0, x1, UP, z1); }
  for (const [x0, z0, x1, z1] of [[s0, f1 - 0.02, s1, f1], [s0, f0, s1, f0 + 0.02], [s0 - 0.02, f1, s0, f0], [s1, f1, s1 + 0.02, f0]]) g.box(x0, TALL, z0, x1, UP, z1, trim); for (const [x0, z0, x1, z1] of [[-a - 0.02, b - 0.02, a + 0.02, b + 0.02], [-a - 0.02, -b - 0.02, a + 0.02, -b + 0.02], [-a - 0.02, -b, -a + 0.02, b], [a - 0.02, -b, a + 0.02, b]]) g.box(x0, TALL - 0.04, z0, x1, UP + 0.04, z1, trim);
  region(S, W.ups, -a, -b, a, b, UP);
  // upstairs
  const U = above(S), J = new Inside(U, W.R, p.lit !== false), wins = side => [...(o.wins?.[side] || []).filter(q => q[3] === 1).map(([u, wide, , , tall = 1.15]) => [u, wide, 2 - tall, 2, false]), ...(side === 'f' && p.out !== undefined ? [[p.out, 1.25, 0.32, 2, true]] : [])], holes = side => wins(side).map(([u, wide, lo, hi, c]) => [u - wide / 2, u + wide / 2, lo, hi, c]);
  holed(U, 'x', b - h, -a, a, holes('f'), sid, pl, ROOM, trim); holed(U, 'x', -b + h, -a, a, holes('b'), pl2, sid, ROOM, trim); holed(U, 'z', a - h, -b + T, b - T, holes('r'), sid, pl, ROOM, trim); holed(U, 'z', -a + h, -b + T, b - T, holes('l'), pl, sid, ROOM, trim); U.g.quad([-A, TOP, -B], [A, TOP, -B], [A, TOP, B], [-A, TOP, B], white, M.plaster);
  for (const [side, at] of [['f', b - h], ['b', -b + h], ['r', a - h], ['l', -a + h]]) for (const [u, wide, lo, hi, c] of wins(side)) U.doors.push({ ...pane(S, side, at, u, wide, lo, hi, c, UP), roof: c });
  wing(J, U, p.ul, h0, -A, B, left ? block : null, ROOM - 0.01, trim, pl2, pl, UP); wing(J, U, p.ur, h1, A, B, left ? null : block, ROOM - 0.01, trim, pl, pl2, UP); J.lamp((h0 + h1) / 2, f1 - 1, [0.6, 0.45, 0.28], 5.5); J.floor('floor', (left ? s1 + h1 : h0 + s0) / 2, B - 0.6);
  rail(U.g, open, 0, f1, open, 0, f0); rail(U.g, s0, 0, f0 + 0.03, s1, 0, f0 + 0.03); U.feet(open - 0.05, f1, open + 0.05, f0); U.feet(s0, f0, s1, f0 + 0.08); U.done();
}
// The roof of a porch, for whoever climbs out of the window above it. a, b: its sides, z0: the wall, z1: the edge
export function porchRoof(S, a, b, z0, z1, hi, lo) { region(S, S.W.ups, a, z0, b, z1, hi, lo); const U = above(S, lo), e = 0.12; U.feet(a, z0 + 0.1, a + e, z1); U.feet(b - e, z0 + 0.1, b, z1); U.feet(a, z1 - e, b, z1); const q = S.box(a, z0, b, z1); S.W.solids.push(Object.assign([q[0], lo - 0.12, q[1], q[2], lo + 0.04, q[3]], { step: true })); }
