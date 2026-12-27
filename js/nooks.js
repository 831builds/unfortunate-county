// Rooms one of you has been in. When there's nothing left in one, a little trash lies in its doorway. You can walk right through it.
// The host keeps track of who has been where, so it's the same for everybody and it survives a reload. What's left to take is
// your own business (everybody gets their own copy), so every phone looks at that for itself, and the trash never lies to you.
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
  (of?.homes || []).forEach((h, i) => { const d = h.doors[0]; for (const r of h.nooks || [{ ...h.room, y: 0 }]) list.push({ ...r, home: i }); const out = (d.out || 1) * 0.5, x = d.ax === 'x' ? (d.a + d.b) / 2 : d.at + out, z = d.ax === 'x' ? d.at + out : (d.a + d.b) / 2; front.push({ x, z, ax: d.ax, y: floorAt(x, z, d.y || 0), room: h.room }); });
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
// Where the trash lies. left: the things that are still there for you. Answers { x, y, z, ax, k }
export function done(seen, seed, left) {
  const l = nooks(), shut = sealsOf(seed), nailed = r => r.way && shut.some(s => Math.abs(s.y - r.y) < 1 && Math.hypot(s.x - r.way.x, s.z - r.way.z) < 0.4), out = [], open = new Set();
  l.forEach((r, i) => { if (nailed(r)) return; if (!been(seen, i) || left.some(p => inside(r, p, -0.05) && near(r, p))) { open.add(r.home); return; } if (r.way) out.push({ x: r.way.x, y: r.y + 0.03, z: r.way.z, ax: r.way.ax, k: i }); });
  front.forEach((f, i) => { if (!open.has(i) && !left.some(p => inside(f.room, p, 0.1))) out.push({ x: f.x, y: f.y, z: f.z, ax: f.ax, k: i + 1 }); }); // the whole house
  return out;
}

// A bag that gave up, cans, a pizza box, paper. Low enough to step over
export function trashMesh(k) {
  const g = new Geo(), R = seeded(k * 71 + 5), bag = hex(0x1c1e22), paper = hex(0xcfc9ba), box = hex(0xb08a58), red = hex(0xa8342a), tin = hex(0x9aa0a4), green = hex(0x4a6a3a), s = k % 2 ? 1 : -1;
  g.loft([{ y: 0, x: s * 0.2, rx: 0.2, rz: 0.15, c: bag }, { y: 0.07, x: s * 0.21, rx: 0.23, rz: 0.17, c: shade(bag, 1.4) }, { y: 0.15, x: s * 0.18, z: 0.02, rx: 0.15, rz: 0.12, c: bag }, { y: 0.2, x: s * 0.16, z: 0.01, rx: 0.035, rz: 0.03, c: shade(bag, 1.3) }, { y: 0.25, x: s * 0.14, rx: 0.06, rz: 0.04, c: bag }], 9, M.metal);
  { const o = new Geo(); o.box(-0.16, 0, -0.16, 0.16, 0.035, 0.16, box, M.floor); o.box(-0.155, 0.035, -0.15, 0.155, 0.04, 0.15, shade(box, 1.25), M.floor); o.rod('y', 0.04, 0.043, 0, 0, 0.11, red, M.plain, 10); g.add(o, -s * 0.2, 0, 0.02, 0.5 + k); }
  for (let i = 0; i < 3; i++) { const x = (R() - 0.5) * 0.8, z = (R() - 0.5) * 0.34; g.rod(i % 2 ? 'x' : 'z', (i % 2 ? x : -z) - 0.055, (i % 2 ? x : -z) + 0.055, i % 2 ? 0.034 : x, i % 2 ? z : 0.034, 0.033, [tin, red, green][(i + k) % 3], M.metal, 8); }
  for (let i = 0; i < 6; i++) { const x = (R() - 0.5) * 0.95, z = (R() - 0.5) * 0.42, r = 0.03 + R() * 0.025; if (i < 3) g.ball(x, r, z, r, r * 0.9, r, shade(paper, 0.85 + R() * 0.3), M.cloth, 6, 4, R); else { const a = R() * 6, c = Math.cos(a), t = Math.sin(a), at = (u, v) => [x + u * c + v * t, 0.006 + i * 0.002, z - u * t + v * c]; g.quad(at(-0.09, 0.12), at(0.09, 0.12), at(0.09, -0.12), at(-0.09, -0.12), shade(paper, 0.7 + R() * 0.35), M.cloth); } }
  return g;
}
