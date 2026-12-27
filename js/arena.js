// The square ones, for deathmatch. No bus and no road to follow: a block with a fence around it, eight places to come back, and guns lying around.
// x: east, z: south, in meters. The middle is 0, 0.
import { strew } from './remains.js';
import { lawnMap } from './lawn.js';
import { GROUND } from './stretch.js';
import { hex, shade, M } from './geo.js';
import { seeded } from './math.js';
import { car, barrel } from './boom.js';
import { PLANS, HALLS, flip } from './homes.js';
import { World, house, mass, tree, pine, bush, fence, wreck, barrier, container, bus, mound, dumpster, bin, pole, wire, post } from './kit.js';

const PI = Math.PI, GUNS = ['shotgun', 'rifle', 'smg', 'magnum', 'fifty', 'lever', 'boomer', 'nailer', 'chainsaw', 'bat', 'axe', 'crowbar'], REST = [['ammo', 'ammo', 8], ['band', 'band', 4], ['food', 'food', 4], ['nades', 'crate', 3], ['armor', 'armor', 2]];
// o: { id, seed, H: half of a side, kind(x, z), lots: [x, z, q, plan, colors], make(tools), out: where things can lie outside, spawns: [x, z, yaw], lamps, cars, barrels, sky: [dark, wet, mist], wall }
function arena(o) {
  const H = o.H, ways = o.ways || [-0.62, 0.05, 0.62], EDGE = { x0: -H - 12, x1: H + 12, z0: -H - 12, z1: H + 12 }, START = { x: o.spawns[0][0], z: o.spawns[0][1], yaw: o.spawns[0][2] }, GATES = ways.flatMap(k => [[-H - 5, k * H], [H + 5, k * H], [k * H, -H - 5], [k * H, H + 5]]);
  const RIGS = [...o.cars.map(([x, z, q, c]) => car(x, z, q, c)), ...o.barrels.map(([x, z]) => barrel(x, z))]; let made = null;
  function build() {
    const R = seeded(o.seed), W = new World(R), S = 1, far = 60; // the ground: small squares inside, big ones behind the fence
    const X = []; for (let v = -H - far; v < -H; v += 10) X.push(v); for (let v = -H; v < H - 0.01; v += S) X.push(v); for (let v = H; v <= H + far; v += 10) X.push(v); const cuts = [...new Set([...X, ...(o.cuts || [])])].sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i++) for (let j = 0; j < cuts.length - 1; j++) { const a = cuts[i], b = cuts[i + 1], c = cuts[j], d = cuts[j + 1], x = (a + b) / 2, z = (c + d) / 2, k = o.kind(x, z), [col, m] = GROUND[k], t = k === 'lawn' ? 0.9 + R() * 0.2 : k === 'walk' ? 0.94 + R() * 0.1 : 1; W.base(x, z).quad([a, 0, d], [b, 0, d], [b, 0, c], [a, 0, c], shade(hex(col), t), m); }
    for (const [x, z, q, name, p = {}] of o.lots) { const plan = (PLANS[name] || HALLS[name])(), base = { paint: hex(0xd9d8d2), trim: hex(0xe4e2da), roof: hex(0x55585c), doorPaint: hex(0x7a2f28), ...plan }, c = { ...(p.flip ? flip(base) : base) }; for (const k of ['paint', 'trim', 'roof', 'doorPaint']) if (p[k] !== undefined) c[k] = hex(p[k]); for (const k of ['sign', 'rise', 'skin']) if (p[k] !== undefined) c[k] = p[k]; c.plan = { ...c.plan, ...(p.plan || {}) }; house(W, x, z, q, c).done(); }
    const gaps = ways.map(k => [k * H, 1.1]); for (const [ax, at] of [['x', -H], ['x', H], ['z', -H], ['z', H]]) { fence(W, ax, at, -H, H, { h: 2.3, ...o.wall, gaps }); for (const [u] of gaps) ax === 'x' ? W.hole(u - 0.7, at - 0.1, u + 0.7, at + 0.1) : W.hole(at - 0.1, u - 0.7, at + 0.1, u + 0.7); }
    for (let k = 0; k < 40; k++) { const a = R() * PI * 2, r = H * 1.45 + R() * 12, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) > H + 5 && !GATES.some(q => Math.hypot(q[0] - x, q[1] - z) < 5)) (R() < 0.4 ? pine : tree)(W, x, z, 0.9 + R() * 0.5, [0x4d6a2a, 0x7a6a24, 0x8a4a20][R() * 3 | 0], false); }
    o.make({ W, R, H, hex, shade, M, mass, tree, pine, bush, wreck, barrier, container, bus, mound, dumpster, bin, pole, wire, post });
    strew(W, H, 22, o.seed, [...o.cars, ...o.barrels, ...o.spawns]); return { parts: W.parts(), solids: W.solids, only: W.only, homes: W.homes, high: W.high, ups: W.ups, cells: W.cells, lawn: lawnMap(-H, -H, H, H, o.kind, (x, z) => W.grows(x, z) && !o.bare?.(x, z)) };
  }
  const level = { id: o.id, EDGE, START, LAMPS: o.lamps, GATES, PICKUPS: [], DOORS: [], RIGS, PARK: { x: H + 9, z: H + 9, yaw: 0 }, ROOMS: [], FAR: 420, HEAL: 60, FIRST: 6, SKY: o.sky, AGAIN: { ammo: 25, crate: 40, food: 30, band: 30, armor: 45, wood: 60 }, DUEL: { spawns: o.spawns },
    prepare() { if (made) return; made = build(); level.ROOMS = made.homes.map(h => h.room); level.HIGH = made.high; level.UPS = made.ups; level.DOORS = made.homes.flatMap(h => h.doors); level.LAMPS = [...o.lamps, ...made.homes.flatMap(h => h.lamps)]; }, build: () => made, forget() { made = null; }, lawn: () => made?.lawn,
    show: (t, c) => { c.x = Math.sin(t * 0.05) * H * 0.55; c.z = Math.cos(t * 0.05) * H * 0.55; c.y = 2.1; c.yaw = -t * 0.05 + 0.5; c.pitch = 0.02; },
    scatter(seed) { // one of every gun, and enough of the rest, somewhere else every match
      const S = made.homes.flatMap(h => h.spots).concat(o.out.map(([x, z, y = 0.05]) => ({ kind: 'out', x, y, z, turn: x }))), Q = seeded(seed * 7919 + 13), free = S.map(s => [Q(), s]).sort((a, b) => a[0] - b[0]).map(q => q[1]), out = []; const lay = (id, what) => { const i = free.findIndex(s => out.every(p => Math.hypot(p.x - s.x, p.z - s.z) > (what === 'gun' ? 2.5 : 1.2) || Math.abs(p.y - s.y) > 2)); if (i < 0) return; const s = free.splice(i, 1)[0]; out.push({ id, what, x: s.x, y: s.y, z: s.z, turn: s.turn + Q() }); };
      for (const g of GUNS) lay(g, 'gun'); for (const [id, what, n] of REST) for (let k = 0; k < n; k++) lay(`${id}_${k + 1}`, what); return out; } };
  return level;
}

// A dead end with four homes around it. Everybody here knew each other, which didn't help
export const court = arena({ bare: (x, z) => Math.hypot(x, z) < 11.4, id: 'court', seed: 4021, H: 30, sky: [0.12, 0, 0], cuts: [-3.4, 3.4],
  kind: (x, z) => { const r = Math.hypot(x, z); if (Math.max(Math.abs(x), Math.abs(z)) > 30) return Math.abs(x) < 3.4 && z > 0 ? 'road' : 'lawn'; if (r < 10.4 || Math.abs(x) < 3.4 && z > 0) return 'road'; if (Math.abs(x) < 5 && z > 0) return 'walk'; if (z < 0 && z > -24 && x > 8 && x < 11.6 || x < 0 && x > -14 && z > 7.6 && z < 11 || x > 0 && x < 13 && z > 16 && z < 22) return 'drive'; return 'lawn'; },
  lots: [[0, -20.4, 0, 'mid', { paint: 0x8a9a6a, trim: 0xece6d6, roof: 0x4a4644, doorPaint: 0xb0402a }], [-20.6, -3, 1, 'flat', { paint: 0xc89a5a, trim: 0xf0e8d8, roof: 0x5a4a44, doorPaint: 0x2a5a6a }], [20.4, -1.5, 3, 'side', { paint: 0x6a7f98, trim: 0xe8e8e4, roof: 0x3f4448, doorPaint: 0xd0a02a }], [-18.4, 19, 1, 'small', { paint: 0xa85a4a, trim: 0xf0e8d8, roof: 0x4a4a4e, doorPaint: 0x3a5a3a }], [19.4, 20, 3, 'garage', { paint: 0xb8b2a0, trim: 0x5a5a58, roof: 0x55585c, sign: ['WE FIX MOST THINGS', 0, 2.9, 0.05, [0.5, 0.1, 0.06]] }]],
  cars: [[-3.2, -4.6, 1, 0x35506a], [6.4, 3.4, 0, 0x7a2430], [9.8, -12.5, 0, 0xc2c4c6], [-9.8, 9.3, 1, 0x4a5a44], [-1.9, 17.4, 0, 0xa85a2a]], barrels: [[2.6, 3.8], [-12.2, 12.8], [12.6, 11.2], [-9.6, -14.2], [25.8, 9.8], [-27, -14]],
  spawns: [[0, 26, 0], [-26.5, -26, 2.4], [26.5, -26, -2.4], [-27, 9.5, 1.57], [27.4, 9.6, -1.57], [0, -28, 3.14], [-10.8, 27, 0.6], [10, 27.4, -0.6]],
  out: [[0, 6.4], [-6.6, 0.4], [5.8, -6], [-13, -13], [13.4, -15.5], [-11.4, 13.6], [9, 13.4], [-26, -20], [26, -20], [27, 12], [-27, 12], [4.6, 27], [-4.8, 14.8], [-14, 27.6], [14, -27.5], [-13, -27.4]],
  lamps: [[-10.6, 5.2, -8.4, 13, 0.95, 0.66, 0.34], [10.6, 5.2, 8.6, 13, 0.95, 0.66, 0.34], [-4.4, 5.2, 24, 12, 0.95, 0.66, 0.34], [24, 5.2, -24, 11, 0.8, 0.55, 0.3], [-24, 5.2, -24, 11, 0.8, 0.55, 0.3]],
  make({ W, R, hex, shade, M, tree, bush, wreck, container, mound, dumpster, bin, pole, wire, post }) {
    container(W, -1.6, 29, 0.1, 0x7a3a2a, 0, 3.6); container(W, 1.6, 29.2, -0.06, 0x3a5a4a, 0, 3.6); wreck(W, 0.6, 0.2, 0.7, 0x5a6a4a, true); { const n = 56, road = hex(GROUND.road[0]), walk = hex(GROUND.walk[0]), at = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r]; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (i + 1) / n * PI * 2, m = (a + b) / 2, g = W.base(Math.sin(m) * 8, Math.cos(m) * 8), open = Math.abs(Math.sin(m) * 9.6) < 3.6 && Math.cos(m) > 0; g.tri(at(0, 0, 0.014), at(5, a, 0.014), at(5, b, 0.014), road, M.road); g.quad(at(5, a, 0.014), at(9.6, a, 0.014), at(9.6, b, 0.014), at(5, b, 0.014), road, M.road); if (open) { g.quad(at(9.6, a, 0.014), at(11.2, a, 0.014), at(11.2, b, 0.014), at(9.6, b, 0.014), road, M.road); continue; } g.quad(at(9.6, a, 0.015), at(9.78, a, 0.015), at(9.78, b, 0.015), at(9.6, b, 0.015), shade(walk, 0.7), GROUND.walk[1]); g.quad(at(9.78, a, 0.012), at(11.2, a, 0.012), at(11.2, b, 0.012), at(9.78, b, 0.012), shade(walk, i % 3 ? 1 : 0.93), GROUND.walk[1]); } } /* the turning circle, with a curb */ mound(W, -0.6, 8.6, 1.7, 1.1, 0.7, 0x8a7a5a); dumpster(W, 13, 27, 0.2); dumpster(W, -12.6, 6.4, 1.4, 0x3a6a4a); post(W, 4.4, 12, 0, 'LAST COURT', { h: 2.7, s: 0.05 }); post(W, -11.4, 2.2, PI / 2, 'NO OUTLET. REALLY', { c: 0xb8581e, h: 1.9, s: 0.034 });
    for (const [x, z, s, c] of [[-10.4, -10, 1.05, 0x6a7a2a], [11.4, -7.6, 1, 0x8a4a20], [-8.4, 16.6, 1.1, 0x4d6a2a], [8.4, 12, 0.95, 0x7a6a24], [-26, -22, 1.2, 0x4d6a2a], [26, -12, 1.1, 0x8a4a20], [-27, 28, 1, 0x7a6a24], [15, -26, 1.1, 0x4d6a2a], [-15.5, -26.5, 1, 0x8a4a20]]) tree(W, x, z, s, c);
    for (const [x, z, r] of [[-13, -9.4, 0.7], [-13, 3.6, 0.8], [12.8, 5.8, 0.8], [12.9, -9.2, 0.7], [-7.8, -13, 0.8], [7.4, -13, 0.7], [-12.2, 25, 0.8], [6.8, 24, 0.7], [-6.4, 21.5, 0.75], [25, 5.4, 0.8]]) bush(W, x, z, r);
    for (const [x, z] of [[-10.6, -8.4], [10.6, 8.6], [-4.4, 24], [24, -24], [-24, -24]]) pole(W, x, z, x < 0 ? 0.3 : -0.3, 5.4); for (const [x, z, t, c] of [[-11, -5, 0.3, 0x2a5a8a], [11.8, 2.8, 2, 0x3a6a4a], [5.2, 17, 1, 0x2a5a8a]]) bin(W, x, z, t, c);
    { const g = W.base(-24, -17), w = hex(0xb0a48c), r = hex(0x9a3a2a); for (const [x, z] of [[-25, -18.5], [-21.6, -18.5], [-25, -15.7], [-21.6, -15.7]]) W.block(x - 0.07, 0, z - 0.07, x + 0.07, 2.2, z + 0.07, w, M.floor); g.box(-25.3, 2.2, -18.8, -21.3, 2.3, -15.4, r, M.shingle); W.block(-24.4, 0, -17.6, -22.2, 0.78, -16.6, w, M.floor); } // a shelter with a table
    for (const [x, z, a] of [[-6.6, 6.8, 1.1], [7.2, -4.2, 1.1], [4.6, 13.4, 0.9], [-14.6, 28, 0.9]]) W.block(x - a / 2, 0, z - a / 2, x + a / 2, a * 0.82, z + a / 2, hex(0xa8804e), M.floor);
  } });

// Self storage. People pay every month so they don't have to decide
const quarter = [[13.4, -21, 1, 0x3a6a8a], [21, -21, 0, 0xa8552a], [20.8, -11.6, 0, 0x4a6a4a], [13.8, -13, 0, 0x8a3a34], [6.4, -16.4, 1, 0xb89a3a]];
export const stash = arena({ id: 'stash', seed: 7703, H: 28, sky: [0.92, 0.55, 0.12], wall: { kind: 'wire', h: 2.6 },
  kind: (x, z) => Math.max(Math.abs(x), Math.abs(z)) > 28 ? 'dry' : Math.max(Math.abs(x), Math.abs(z)) < 8.4 ? 'slab' : 'drive',
  lots: [[0, 0, 0, 'mid', { paint: 0x9aa0a4, trim: 0xd0702a, roof: 0x3a3e44, doorPaint: 0xd0702a, sign: ['STASH AND GO', 0, 5.6, 0.075, [0.75, 0.3, 0.06]] }]],
  cars: [[-23.6, 3.4, 0, 0xc2c4c6], [10.8, 1.6, 0, 0x23282e], [3, 24.6, 1, 0x7a2430], [-10.2, -9.2, 1, 0x9a8a5a]], barrels: [[-9.8, 5.2], [9.4, -7.4], [24.8, -4.6], [-24.6, -8.8], [10.4, 23.8], [-6.2, 12.4], [5.6, -24.6]],
  spawns: [[0, 25.6, 0], [0, -25.4, 3.14], [25.6, 0.4, -1.57], [-25.6, -1.4, 1.57], [25, 25, -0.8], [-25, -25, 2.36], [-25, 25, 0.8], [25, -25, -2.36]],
  out: [[17.4, -16.6], [-17.4, 16.6], [17.4, 16.6], [-17.4, -16.6], [10.2, -13], [-10.2, 13], [24.6, 10.8], [-24.6, -11.6], [11, 24.8], [-11, -24.8], [9.8, 9.8], [-9.8, -5], [24.6, -14], [-24.4, 14], [2, -12.4], [-3, 14.8]],
  lamps: [[10.4, 5.2, -10.2, 14, 0.9, 1, 1.05], [-10.4, 5.2, 10.2, 14, 0.9, 1, 1.05], [24.4, 5.2, 18, 13, 0.95, 0.66, 0.34], [-24.4, 5.2, -18, 13, 0.95, 0.66, 0.34], [18, 5.2, 24.6, 13, 0.95, 0.66, 0.34], [-18, 5.2, -24.6, 13, 0.95, 0.66, 0.34]],
  make({ W, hex, M, container, wreck, dumpster, bin, pole, post, barrier }) {
    for (let k = 0; k < 4; k++) { const c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k]; quarter.forEach(([x, z, q, col], i) => { const X = x * c - z * s, Z = x * s + z * c, t = (q + k) % 2 ? PI / 2 : 0, paint = [0x3a6a8a, 0xa8552a, 0x4a6a4a, 0x8a3a34, 0xb89a3a, 0x5a5a62, 0xb0aca0][(i * 3 + k * 2) % 7]; container(W, X, Z, t, paint); if (i === 1 || i === 3 && k % 2) container(W, X, Z, t, col, 2.52); }); }
    for (const [x, z] of [[10.4, -10.2], [-10.4, 10.2], [24.4, 18], [-24.4, -18], [18, 24.6], [-18, -24.6]]) pole(W, x, z, x > 0 ? -0.3 : 0.3, 5.4); dumpster(W, -9.6, -13.4, 0.2); dumpster(W, 24.4, 6.6, 1.5, 0x3a6a4a); dumpster(W, -23.6, 9.6, 0, 0x8a4a2a); wreck(W, 9.6, 14.4, 0.9, 0x5a4a6a, true); post(W, -4, 26.6, 0, 'YOUR UNIT IS FINE', { c: 0xb8581e, h: 2.2, s: 0.04 });
    for (const [x, z, a] of [[8.8, 6.2, 1.15], [9.9, 6.8, 0.8], [-8.9, -7.2, 1.15], [-16.8, 9.6, 1], [16.8, -9, 1], [2.6, -20.4, 1.1], [-2.2, 20.6, 1.1], [24.8, -8.6, 1], [-13.6, -8.2, 0.9]]) W.block(x - a / 2, 0, z - a / 2, x + a / 2, a * 0.82, z + a / 2, hex(0xa8804e), M.floor); for (const [x, z, t] of [[-20, 1.2, 1.57], [12.6, 19.4, 0]]) barrier(W, x, z, t); for (const [x, z, t] of [[8.9, 9, 1], [-8.8, 3.2, 0]]) bin(W, x, z, t, 0x2a5a8a);
  } });
