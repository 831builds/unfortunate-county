// Doors you can board shut. Wood comes from the piles, a hammer puts it up, and zombies take it down again.
export const WOOD = { most: 12, pile: 4, again: 40, hits: 8, nail: 0.35 }; // how many pieces you can carry, how many a pile gives, when it gives again (seconds), how many blows one board takes, and seconds per board
const door = (what, ax, at, a, b, h, out = 1, need = 4) => ({ what, ax, at, a, b, h, out, need });
export const DOORS = [
  door('the front door', 'x', -4, -0.65, 0.65, 2.15), door('the back door', 'x', -14, 3.2, 4.5, 2.15, -1), door('the shed', 'x', -8.46, 14.5, 16.5, 2.1, 1, 5),
  door('the hallway', 'x', -9, -3.3, -2, 2.15), door('the kitchen', 'z', 1.2, -7.3, -5.9, 2.15), door('the laundry room', 'z', 0.4, -11.6, -10.3, 2.15),
  door('the side entrance', 'z', 30, -6, -4.7, 2.15, -1), door('the first loading door', 'x', 2, 35, 39, 3.4, 1, 8), door('the entrance', 'x', 2, 42, 43.3, 2.15), door('the second loading door', 'x', 2, 47, 51, 3.4, 1, 8),
  door('the emergency exit', 'x', -20, 52, 53.3, 2.15, -1), door('the office', 'z', 54, -3.6, -2.3, 2.15, -1)].map((d, id) => ({ ...d, id, x: d.ax === 'x' ? (d.a + d.b) / 2 : d.at, z: d.ax === 'x' ? d.at : (d.a + d.b) / 2 }));
export const boards = hp => Math.ceil(hp / WOOD.hits), full = d => d.need * WOOD.hits;
const height = (d, k) => { const s = (d.h - 0.35) / d.need, order = d.need < 6 ? [1, 2, 0, 3, 4] : [2, 4, 0, 5, 1, 3, 6, 7]; return 0.3 + s * (order[k] + 0.5) * 1.02 - 0.06; }; // the first board goes at chest height
export const plank = (d, k) => { const w = 0.14, off = d.at + d.out * 0.14, y = height(d, k); return d.ax === 'x' ? [d.a - 0.14, y - w, off - 0.03, d.b + 0.14, y + w, off + 0.03] : [off - 0.03, y - w, d.a - 0.14, off + 0.03, y + w, d.b + 0.14]; };
export const shut = d => d.ax === 'x' ? [d.a - 0.05, 0, d.at - 0.16, d.b + 0.05, 2, d.at + 0.16] : [d.at - 0.16, 0, d.a - 0.05, d.at + 0.16, 2, d.b + 0.05];
const NOWHERE = [900, 0, 900, 900, 0, 900], put = (box, v) => { for (let i = 0; i < 6; i++) box[i] = v[i]; };

// One player's copy of the doors: the same boxes stop feet, bullets and views
export class Doors {
  constructor(level) { this.hp = DOORS.map(() => 0); this.feet = DOORS.map(d => Object.assign([...NOWHERE], { door: d.id })); this.wood = DOORS.map(d => Array.from({ length: d.need }, () => Object.assign([...NOWHERE], { door: d.id }))); level.walk.push(...this.feet); level.solids.push(...this.wood.flat()); }
  set(id, hp) { const d = DOORS[id], a = boards(this.hp[id]), b = boards(hp); this.hp[id] = hp; if (a === b) return 0; put(this.feet[id], b ? shut(d) : NOWHERE); this.wood[id].forEach((w, k) => put(w, k < b ? plank(d, k) : NOWHERE)); return b - a; }
  // where every board is, for the one shape that draws them all
  bones(id, out, joint, t = 0) { const d = DOORS[id], n = boards(this.hp[id]), bad = 1 - (this.hp[id] - (n - 1) * WOOD.hits) / WOOD.hits; for (let k = 0; k < 16; k++) { const o = k * 12; if (k >= n) { out.fill(0, o, o + 12); out[o + 7] = -50; continue; } const last = k === n - 1 ? bad : 0, tilt = Math.sin(id * 7 + k * 5) * (d.b - d.a > 3 ? 0.025 : 0.07) + last * 0.13, off = d.at + d.out * (0.14 + last * 0.05), y = height(d, k) - last * 0.05; joint(out, o, null, 0, d.ax === 'x' ? d.x : off, y, d.ax === 'x' ? off : d.z, 0, d.ax === 'x' ? 0 : Math.PI / 2, tilt); const L = d.b - d.a + 0.28; for (let r = 0; r < 3; r++) out[o + r * 4] *= L; } return out; }
}
