// Doors and windows. A door with a leaf stands open until somebody shuts it, a window has glass until something goes through it, and both can be boarded.
// Wood comes from the piles, a hammer puts it up, and zombies take it down again.
export const WOOD = { most: 12, pile: 4, again: 40, hits: 12, nail: 0.35 }; // how many pieces you can carry, how many a pile gives, when it gives again (seconds), how many blows one board takes, and seconds per board
export const door = (what, ax, at, a, b, h, out = 1, need = 4) => ({ what, ax, at, a, b, h, out, need });
export let DOORS = [];
export const LEAF = 6; // blows a shut door takes before it flies open
export const window_ = (ax, at, a, b, lo, hi, out, climb, y = 0) => ({ what: 'the window', ax, at, a, b, lo, hi, h: hi, out, y, need: 3, glass: true, climb }); // lo, hi: from the floor. climb: wide enough to come in through
export const START_LEAF = d => d.glass ? 1 : 0; // glass starts whole, doors start open
// is this opening between two spots? For glass, which stops teeth but not bullets
export function crosses(d, x0, z0, x1, z1) { const [p, q, u, v] = d.ax === 'x' ? [z0, z1, x0, x1] : [x0, x1, z0, z1]; if ((p - d.at) * (q - d.at) > 0 || p === q) return -1; const k = (d.at - p) / (q - p), m = u + (v - u) * k; return m > d.a && m < d.b ? k : -1; }
export function setDoors(list) { DOORS = list.map((d, id) => ({ ...d, id, x: d.ax === 'x' ? (d.a + d.b) / 2 : d.at, z: d.ax === 'x' ? d.at : (d.a + d.b) / 2 })); }
export const boards = hp => Math.ceil(hp / WOOD.hits), full = d => d.need * WOOD.hits;
const height = (d, k) => { if (d.glass) return d.lo + (d.hi - d.lo) * ([1, 2, 0][k] + 0.5) / d.need; const s = (d.h - 0.35) / d.need, order = d.need < 6 ? [1, 2, 0, 3, 4] : [2, 4, 0, 5, 1, 3, 6, 7]; return 0.3 + s * (order[k] + 0.5) * 1.02 - 0.06; }; // the first board goes at chest height
export const plank = (d, k) => { const w = 0.14, off = d.at + d.out * 0.14, y = height(d, k) + (d.y || 0); return d.ax === 'x' ? [d.a - 0.14, y - w, off - 0.03, d.b + 0.14, y + w, off + 0.03] : [off - 0.03, y - w, d.a - 0.14, off + 0.03, y + w, d.b + 0.14]; };
export const shut = d => d.glass && !d.climb ? [900, 0, 900, 900, 0, 900] /* nobody walks through a small window, or one upstairs */ : d.ax === 'x' ? [d.a - 0.05, 0, d.at - 0.16, d.b + 0.05, 2, d.at + 0.16] : [d.at - 0.16, 0, d.a - 0.05, d.at + 0.16, 2, d.b + 0.05];
const NOWHERE = [900, 0, 900, 900, 0, 900], put = (box, v) => { for (let i = 0; i < 6; i++) box[i] = v[i]; };

// One player's copy of the doors: the same boxes stop feet, bullets and views
export class Doors {
  constructor(level) { this.hp = DOORS.map(() => 0); this.leaf = DOORS.map(() => 0); this.swing = DOORS.map(() => 1); this.feet = DOORS.map(d => Object.assign([...NOWHERE], { door: d.id, lv: d.lv || 0 })); this.wood = DOORS.map(d => Array.from({ length: d.need }, () => Object.assign([...NOWHERE], { door: d.id }))); level.walk.push(...this.feet); level.free.push(...this.feet); this.panel = DOORS.map(d => Object.assign([...NOWHERE], { door: d.id })); level.solids.push(...this.wood.flat(), ...this.panel.filter((p, i) => DOORS[i].leaf)); DOORS.forEach(d => this.turn(d.id, START_LEAF(d))); }
  // leaf: how many blows a shut door has left, or 1 for whole glass. 0 is open, or broken
  turn(id, v) { const d = DOORS[id]; this.leaf[id] = v; put(this.feet[id], v || boards(this.hp[id]) ? shut(d) : NOWHERE); if (d.leaf) { const y = d.y || 0; put(this.panel[id], v ? d.ax === 'x' ? [d.a, y, d.at - 0.03, d.b, y + d.h - 0.05, d.at + 0.03] : [d.at - 0.03, y, d.a, d.at + 0.03, y + d.h - 0.05, d.b] : NOWHERE); } }
  step(dt) { for (const d of DOORS) if (d.leaf) { const to = this.leaf[d.id] ? 0 : 1, s = this.swing[d.id]; if (s !== to) this.swing[d.id] = s < to ? Math.min(to, s + dt * 5) : Math.max(to, s - dt * 5); } }
  // where the door itself is: it hangs at one end and opens inwards
  hang(id, out, joint) { const d = DOORS[id], along = d.ax === 'x' ? d.hinge > 0 ? Math.PI : 0 : d.hinge > 0 ? Math.PI / 2 : -Math.PI / 2, inn = d.ax === 'x' ? d.out > 0 ? Math.PI / 2 : -Math.PI / 2 : d.out > 0 ? Math.PI : 0, diff = Math.atan2(Math.sin(inn - along), Math.cos(inn - along)), at = d.hinge > 0 ? d.b : d.a, off = d.at - d.out * 0.06; joint(out, 0, null, 0, d.ax === 'x' ? at : off, d.y || 0, d.ax === 'x' ? off : at, 0, along + diff * this.swing[id] * 1.04, 0); for (let k = 1; k < 16; k++) out.copyWithin(k * 12, 0, 12); return out; }
  set(id, hp) { const d = DOORS[id], a = boards(this.hp[id]), b = boards(hp); this.hp[id] = hp; if (a === b) return 0; put(this.feet[id], b || this.leaf[id] ? shut(d) : NOWHERE); this.wood[id].forEach((w, k) => put(w, k < b ? plank(d, k) : NOWHERE)); return b - a; }
  // where every board is, for the one shape that draws them all
  bones(id, out, joint, t = 0) { const d = DOORS[id], n = boards(this.hp[id]), bad = 1 - (this.hp[id] - (n - 1) * WOOD.hits) / WOOD.hits; for (let k = 0; k < 16; k++) { const o = k * 12; if (k >= n) { out.fill(0, o, o + 12); out[o + 7] = -50; continue; } const last = k === n - 1 ? bad : 0, tilt = Math.sin(id * 7 + k * 5) * (d.b - d.a > 3 ? 0.025 : 0.07) + last * 0.13, off = d.at + d.out * (0.14 + last * 0.05), y = height(d, k) - last * 0.05 + (d.y || 0); joint(out, o, null, 0, d.ax === 'x' ? d.x : off, y, d.ax === 'x' ? off : d.z, 0, d.ax === 'x' ? 0 : Math.PI / 2, tilt); const L = d.b - d.a + 0.28; for (let r = 0; r < 3; r++) out[o + r * 4] *= L; } return out; }
}
