// Rooms nobody has to look into. In the big houses, a third of the empty rooms are nailed shut for good, other ones every time.
import { LEVEL, cells } from './level.js';
import { Geo, M, hex, shade } from './geo.js';
import { letters } from './town.js';
import { seeded } from './math.js';

export const SHARE = 1 / 3; let last = null;
const within = (r, p) => p.x > r.x0 - 0.1 && p.x < r.x1 + 0.1 && p.z > r.z0 - 0.1 && p.z < r.z1 + 0.1 && Math.abs((p.y || 0) - r.y) < 1.5;
// Worked out from the one number every phone has. Answers the doorways: { x, z, y, ax, box, room }
export function sealsOf(seed) {
  const all = LEVEL.CELLS || []; if (last?.seed === seed && last.of === LEVEL && last.all === all) return last.list; const R = seeded(seed * 33391 + 7), loot = LEVEL.scatter ? LEVEL.scatter(seed) : [], l = all.filter(r => !loot.some(p => within(r, p))); for (let i = l.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; }
  const list = l.slice(0, Math.round(l.length * SHARE)).map(r => { const d = r.door, w = 0.08, flat = d.ax === 'x'; return { x: flat ? (d.a + d.b) / 2 : d.at, z: flat ? d.at : (d.a + d.b) / 2, y: r.y, ax: d.ax, room: r, box: flat ? [d.a, r.y, d.at - w, d.b, r.y + 2.15, d.at + w] : [d.at - w, r.y, d.a, d.at + w, r.y + 2.15, d.b] }; }); last = { seed, of: LEVEL, all, list }; return list;
}
export const sealed = (seed, p) => sealsOf(seed).some(s => within(s.room, p));
const ply = hex(0x9a7a4e), old = hex(0x6b4a2e), red = hex(0xb02a20), pin = hex(0x2a2c30);
export function sealMesh() { // a sheet of plywood, four boards, and a note. The same from both sides
  const side = new Geo(), board = (x, y, l, t) => { const o = new Geo(), c = Math.cos(t), s = Math.sin(t); o.box(-l / 2, -0.09, 0.05, l / 2, 0.09, 0.085, shade(old, 0.85 + (y * 7 % 1) * 0.3), M.floor); for (const e of [-1, 1]) for (const v of [-0.04, 0.04]) o.box(e * (l / 2 - 0.08) - 0.012, v - 0.012, 0.085, e * (l / 2 - 0.08) + 0.012, v + 0.012, 0.092, pin, M.metal); for (let i = 0; i < o.v.length; i += 13) { const a = o.v[i], b = o.v[i + 1], n = o.v[i + 3], m = o.v[i + 4]; o.v[i] = a * c - b * s; o.v[i + 1] = a * s + b * c; o.v[i + 3] = n * c - m * s; o.v[i + 4] = n * s + m * c; } side.add(o, x, y, 0); };
  side.box(-0.65, 0.01, 0, 0.65, 2.15, 0.05, ply, M.floor, 0.02); board(0, 0.62, 1.95, 0.66); board(0, 0.62, 1.95, -0.66); board(0, 1.98, 1.44, 0.03); board(0, 0.12, 1.44, -0.02);
  const say = (t, y, s) => { const k = new Geo(), w = letters(k, t, 0, 0, 0, s, red, M.plain) - s; side.add(k, -w / 2, y, 0.056); }; say('NOTHING', 1.58, 0.023); say('IN HERE', 1.34, 0.023);
  const g = new Geo(); g.add(side, 0, 0, 0, 0); g.add(side, 0, 0, 0, Math.PI); return g;
}
export const nail = (map, seed, r = 0.27) => { for (const s of sealsOf(seed)) cells(Object.assign(s.box.slice(), { lv: s.y > 1 ? 1 : 0 }), r, k => { map[k] = 1; }); return map; }; // the same rooms, shut on a map of where one can walk
