// Rooms one of you has been in. As soon as you leave one, a little trash lies in every doorway of it, and you can walk right through it.
// When something is still in there, a yellow note stands on it. The host keeps track of who has been where, so it's the same for
// everybody and it survives a reload. What's left to take is your own business (everybody gets their own copy), so every phone
// looks at that for itself, and the note never lies to you.
import { LEVEL, floorAt } from './level.js';
import { Geo, M, hex, shade } from './geo.js';
import { sealsOf } from './seals.js';
import { seeded } from './math.js';

let of = null, list = [], front = [];
const inside = (r, p, by = 0) => p.x > r.x0 + by && p.x < r.x1 - by && p.z > r.z0 + by && p.z < r.z1 - by;
const near = (r, p) => Math.abs((p.y || 0) - r.y) < 1.7;
// Every room of the level: { x0, z0, x1, z1, y, home, way: { x, z, ax } }. The one behind the front door has no way. A shop or a barn is one big room
export function nooks() {
  if (of === LEVEL.build?.()) return list; of = LEVEL.build?.(); list = []; front = [];
  (of?.homes || []).forEach((h, i) => {  for (const r of h.nooks || [{ ...h.room, y: 0 }]) list.push({ ...r, home: i }); for (const d of h.doors) { if (!d.need || d !== h.doors[0] && !/door/.test(d.what)) continue; const out = (d.out || 1) * 0.5, x = d.ax === 'x' ? (d.a + d.b) / 2 : d.at + out, z = d.ax === 'x' ? d.at + out : (d.a + d.b) / 2; front.push({ x, z, ax: d.ax, y: floorAt(x, z, d.y || 0), room: h.room, home: i }); } });
  return list;
}
export const nookAt = p => nooks().findIndex(r => inside(r, p) && near(r, p));
// The host: marks what somebody has walked into. seen: one letter for every four rooms
export function look(seen, up) {
  const l = nooks(); if (!l.length) return seen; let out = null;
  for (const p of up) for (let i = 0; i < l.length; i++) { if (!inside(l[i], p, 0.3) || !near(l[i], p) || been(seen, i)) continue; out ||= [...seen.padEnd(Math.ceil(l.length / 4), '0')]; out[i >> 2] = (parseInt(out[i >> 2], 16) | 1 << (i & 3)).toString(16); seen = out.join(''); }
  return seen;
}
export const been = (seen, i) => !!(parseInt(seen[i >> 2] || '0', 16) >> (i & 3) & 1);
// Where the trash lies. left: the things that are still there for you, me: where you are. Answers { x, y, z, ax, k: which look, note: something is still in there }
export function done(seen, seed, left, me) {
  const l = nooks(), shut = sealsOf(seed), nailed = r => r.way && shut.some(s => Math.abs(s.y - r.y) < 1 && Math.hypot(s.x - r.way.x, s.z - r.way.z) < 0.4), out = [], open = new Set(), look = (i, n) => (i * 5 + n * 3 + seed) % LOOKS;
  l.forEach((r, i) => { if (nailed(r)) return; if (!been(seen, i)) { open.add(r.home); return; } if (!r.way) return; const note = left.some(p => inside(r, p, -0.05) && near(r, p)); if (note && me && inside(r, me, -0.05) && near(r, me)) return; /* you're still looking around */ [r.way, ...(r.more || [])].forEach((w, n) => out.push({ x: w.x, y: r.y + 0.03, z: w.z, ax: w.ax, k: look(i, n), note })); });
  front.forEach((f, i) => { if (open.has(f.home)) return; const note = left.some(p => inside(f.room, p, 0.1)); if (note && me && inside(f.room, me, 0.1)) return; out.push({ x: f.x, y: f.y, z: f.z, ax: f.ax, k: look(i, 1), note }); }); // the whole house
  return out;
}

// A few small things somebody dropped on the way out. There's a red one standing in each, so you know it from what lies around anyway
export const LOOKS = 7;
export function trashMesh(k, note) {
  const g = new Geo(), bag = hex(0x1c1e22), paper = hex(0xcfc9ba), box = hex(0xb08a58), red = hex(0xb8322a), tin = hex(0x9aa0a4), green = hex(0x3a6a44), white = hex(0xe0dccf), gold = hex(0xc89a3a), s = k % 2 ? 1 : -1, X = s * 0.3;
  const can = (x, z, c) => { g.rod('y', 0, 0.115, x, z, 0.033, c, M.metal, 9); g.rod('y', 0.115, 0.119, x, z, 0.027, tin, M.metal, 9); }, lying = (x, z, c, r = 0.033, l = 0.11, m = M.metal) => g.rod('x', x - l / 2, x + l / 2, r, z, r, c, m, 8), cup = (x, z) => { g.loft([{ y: 0, x, z, rx: 0.032, c: red }, { y: 0.11, x, z, rx: 0.044, c: red }, { y: 0.118, x, z, rx: 0.046, c: white }], 10, M.plaster); g.rod('y', 0.02, 0.17, x + 0.012, z, 0.005, white, M.plaster, 5); }, ball = (x, z, r = 0.036) => g.ball(x, r * 0.8, z, r, r * 0.8, r, paper, M.cloth, 6, 4), sheet = (x, z, a, w = 0.08, h = 0.11, c = paper) => { const u = Math.cos(a), v = Math.sin(a), P = (p, q) => [x + p * u + q * v, 0.006, z - p * v + q * u]; g.quad(P(-w, h), P(w, h), P(w, -h), P(-w, -h), c, M.cloth); }, crate = (x, z, w, h, d, a, c) => { const o = new Geo(); o.box(-w, 0, -d, w, h, d, c, M.floor); g.add(o, x, 0, z, a); };
  [() => { g.loft([{ y: 0, x: X, rx: 0.1, rz: 0.08, c: bag }, { y: 0.06, x: X, rx: 0.12, rz: 0.1, c: shade(bag, 1.4) }, { y: 0.13, x: X, rx: 0.07, rz: 0.06, c: bag }, { y: 0.16, x: X, rx: 0.018, c: shade(bag, 1.3) }, { y: 0.2, x: X, rx: 0.04, rz: 0.03, c: bag }], 8, M.metal); can(X - s * 0.2, 0.05, red); }, // a small bag
    () => { crate(X, 0, 0.13, 0.03, 0.13, 0.5, box); crate(X, 0, 0.125, 0.034, 0.125, 0.5, shade(box, 1.25)); cup(X - s * 0.24, -0.04); }, // pizza
    () => { can(X, 0.04, red); lying(X - s * 0.14, -0.03, tin); lying(X + s * 0.06, -0.09, green); }, // cans
    () => { cup(X, 0.02); ball(X - s * 0.13, -0.05); sheet(X + s * 0.06, -0.1, 0.7); }, // a drink
    () => { crate(X, 0, 0.09, 0.045, 0.14, 0.9, gold); crate(X, 0, 0.05, 0.047, 0.1, 0.9, white); can(X - s * 0.2, 0.03, red); }, // breakfast out of the box
    () => { lying(X, -0.05, shade(green, 0.7), 0.036, 0.2); g.rod('x', X + 0.1, X + 0.18, 0.036, -0.05, 0.013, shade(green, 0.7), M.metal, 7); cup(X - s * 0.05, 0.08); ball(X - s * 0.2, 0, 0.03); }, // a bottle
    () => { sheet(X, 0, 0.4, 0.13, 0.17, shade(paper, 0.9)); sheet(X - s * 0.1, -0.05, 1.3, 0.1, 0.13, white); can(X - s * 0.02, 0.03, red); }][k % LOOKS](); // the paper
  if (note) { const x = X + s * 0.17, z = 0.02, y = hex(0xffd23c), ink = hex(0x1c1a16), t = 0.05, F = (a, b, c, d, C, q) => { g.quad([a, b, z + q - b * t * 4], [c, b, z + q - b * t * 4], [c, d, z + q - d * t * 4], [a, d, z + q - d * t * 4], C, M.plain); g.quad([c, b, z - q - b * t * 4], [a, b, z - q - b * t * 4], [a, d, z - q - d * t * 4], [c, d, z - q - d * t * 4], C, M.plain); }; F(x - 0.09, 0.005, x + 0.09, 0.2, y, 0.002); F(x - 0.012, 0.08, x + 0.012, 0.17, ink, 0.005); F(x - 0.012, 0.035, x + 0.012, 0.06, ink, 0.005); } // there's still something in there
  return g;
}
