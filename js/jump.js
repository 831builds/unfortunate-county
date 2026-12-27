// Jumping: onto cars and whatever else is lying around, through windows, and down from upstairs.
// The feet are at y + lift. y is the floor below, the way the rest of the game counts it, and lift is how far above it you are, in the air or on top of something.
import { DOORS } from './doors.js';
import { JEEPS } from './boom.js';
import { EDGE, cellOf, floorAt, push, upAt, walkable, rayWorld } from './level.js';
import { shove, onto } from './jeep.js';
import { bump } from './road.js';
import { shove as nudge } from './bus.js';
import { clamp } from './math.js';
export const JUMP = { up: 6, pull: 14, step: 0.32, reach: 1.35, far: 1.2, high: 2.05, hurts: 2.7, cost: 8 }; // up: how hard. pull: how fast it's over. step: this much more and you still make it onto something. far: how close to a spot on the ground you have to stay up there. high: no higher than this from the ground. hurts: from this high it costs you `cost`
const R = 0.33, RING = [[0, 0], ...[0.45, 0.85, JUMP.far].flatMap(r => [0, 1, 2, 3, 4, 5, 6, 7].map(k => [r * Math.cos(k * Math.PI / 4), r * Math.sin(k * Math.PI / 4), r]))];
export const Jumps = { // mixed into Game
  // Could somebody on foot be here?
  fine(x, z, y) { const map = walkable(this.level); for (const [a, b] of [[0, 0], [0.24, 0], [-0.24, 0], [0, 0.24], [0, -0.24]]) if (map[cellOf(x + a, z + b, y)]) return true; return false; },
  lands(p) { const q = push(this.level.walk, { x: p.x, z: p.z, y: p.y }, R); if (this.jeepHere()) shove(this.jeep, q, R); return Math.hypot(q.x - p.x, q.z - p.z) < 1.7 && this.fine(q.x, q.z, q.y) ? q : null; },
  jeepHere() { return !(this.rigs.gone & JEEPS); },
  top(x, z, y, feet) { // the highest thing right under you
    const lv = upAt(x, z, y) ? 1 : 0; let h = y; const at = s => { if ((s.lv || 0) === lv && s[4] <= feet && s[4] > h && x > s[0] - 0.16 && x < s[3] + 0.16 && z > s[2] - 0.16 && z < s[5] + 0.16) h = s[4]; }; this.level.walk.around(x, z, 0.4, at); this.level.solids.around(x, z, 0.4, s => { if (s.door === undefined && s[1] >= y + 1.1) at(Object.assign(s.slice(0, 6), { lv })); }); if (y < 1 && this.rigs.more) for (const b of this.rigs.more) at(b); if (y < 1 && this.jeepHere() && Math.abs(this.jeep.v) < 0.6) { const c = onto(this.jeep, x, z); if (c && c <= feet) h = Math.max(h, c); } return h;
  },
  footing(x, z, y, feet) { const r = RING.find(([a, b, r]) => this.fine(x + a, z + b, y) && (!r || rayWorld(this.level.solids, [x, feet + 0.4, z], [a / r, 0, b / r], r) >= r - 0.01)); return r ? { x: x + r[0], z: z + r[1] } : null; }, // the nearest spot on the ground you could step down to
  jump() {
    const m = this.me; if (m.down || m.hop || this.roof || this.spot >= 0) return false; if (m.air) { m.again = 0.14; return false; } if (this.through()) return true; if (m.lift > 0.2) { if (m.perch && Math.hypot(m.perch.x - m.x, m.perch.z - m.z) < 0.4) m.tries++; else { m.perch = { x: m.x, z: m.z }; m.tries = 0; } if (m.tries > 1) { const q = this.footing(m.x, m.z, m.y, m.y + m.lift); if (q) { m.tries = 0; this.hop(q.x, q.z, m.y, 0.5); m.hop.y0 = m.y; m.hop.sill = m.lift + 0.4; m.lift = 0; return true; } } } /* wedged in between things: the third try always gets you down */
    m.air = true; m.vy = JUMP.up; m.lift = m.lift || 0; m.peak = m.y + m.lift; m.from = { x: m.x, z: m.z, y: m.y }; if (!m.lift) m.home = m.from; this.say('jump'); return true;
  },
  through() { // a window right in front of you: out or in, whatever is on the other side
    const m = this.me; let best = null, near = JUMP.reach; for (const d of DOORS) { if (!d.glass || this.doors.hp[d.id] > 0 || Math.abs((d.y || 0) - m.y) > 0.8) continue; const flat = d.ax === 'x', u = flat ? m.x : m.z, off = (flat ? m.z : m.x) - d.at, far = Math.abs(off), look = (flat ? -Math.cos(m.yaw) : Math.sin(m.yaw)) * -Math.sign(off); if (far > near || u < d.a - 0.25 || u > d.b + 0.25 || look < 0.6) continue; near = far; best = [d, -Math.sign(off), flat, clamp(u, d.a + 0.35, d.b - 0.35)]; }
    if (!best) return false; const [d, s, flat, u] = best; for (const k of [0.85, 1.2, 1.6, 2]) { const p = flat ? { x: u, z: d.at + s * k } : { x: d.at + s * k, z: u }; p.y = floorAt(p.x, p.z, m.y); const q = this.lands(p); if (!q || Math.hypot(q.x - p.x, q.z - p.z) > 0.6) continue; this.crash(d); m.lift = 0; m.air = false; this.hop(q.x, q.z, p.y, 0.42 + k * 0.06); m.hop.sill = (d.lo || 0.9) + 0.1; m.hop.fall = m.y - p.y > 0.6; m.home = { x: m.x, z: m.z, y: m.y }; this.say('jump'); return true; } return false;
  },
  crash(d) { if (this.doors.leaf[d.id]) { this.smashed[d.id] = this.time + 2; this.doors.turn(d.id, 0); this.shatter(d); this.ask(['gl', d.id]); } }, // you go through the glass if it's still in there
  // One step in the air, or on top of something
  fly(dt, ox, oz) {
    const m = this.me, feet = m.y + m.lift, over = feet + (m.air ? JUMP.step : 0.06), go = (x, z) => {
      const p = { x, z, y: m.y }; push(this.level.walk, p, R, over); this.level.solids.around(p.x, p.z, R, s => { if (s.door === undefined && s[1] >= m.y + 1.1 && s[1] < feet + 0.9 && s[4] > over) bump(s, p, R - 0.08); }); /* what hangs or is stacked higher up */ if (this.jeepHere()) { const c = onto(this.jeep, p.x, p.z, 0.36); if (Math.abs(this.jeep.v) > 0.6 || c > over) shove(this.jeep, p, R); } if (this.ferry) nudge(this.ferry, p, R); if (this.rigs.more && m.y < 1) for (const b of this.rigs.more) if (!(b[4] <= over)) bump(b, p, R); p.x = clamp(p.x, EDGE.x0 + 2, EDGE.x1 - 2); p.z = clamp(p.z, EDGE.z0 + 2, EDGE.z1 - 2);
      p.y = floorAt(p.x, p.z, m.y); if (p.y > over) return null; p.top = this.top(p.x, p.z, p.y, over); if (p.top - p.y > JUMP.high && m.lift < p.top - p.y) return null; if (p.top - p.y > 0.25 ? !this.footing(p.x, p.z, p.y, p.top) : !this.lands(p)) return null; return p; };
    const p = go(m.x, m.z) || go(m.x, oz) || go(ox, m.z) || go(ox, oz) || { x: ox, z: oz, y: m.y, top: this.top(ox, oz, m.y, over) }; m.x = p.x; m.z = p.z; m.y = p.y; m.lift = Math.max(0, feet - p.y); const rest = Math.max(0, p.top - p.y); if (!m.air && m.lift > rest + 0.02) { m.air = true; m.vy = 0; m.peak = feet; } // walked off the edge
    if (m.air) { m.vy -= JUMP.pull * dt; m.lift += m.vy * dt; m.peak = Math.max(m.peak ?? 0, m.y + m.lift); if (m.lift <= rest) { const up = m.vy > 0; m.lift = rest; if (!up) this.settle(rest); } } else m.lift = rest;
  },
  settle(rest) { // the feet touch something
    const m = this.me, fell = (m.peak ?? 0) - m.y - rest; m.air = false; m.vy = 0; if (rest < 0.02) { m.lift = 0; const q = this.lands(m) || (m.home ? { ...m.home } : null); if (q) { m.x = q.x; m.z = q.z; m.y = floorAt(q.x, q.z, q.y); } }
    if (fell > 1.9) { this.fx.shake = Math.max(this.fx.shake, 0.5); this.say('land', m); } else this.say('step', m); if (fell > JUMP.hurts && m.hp > 1) { m.hp = Math.max(1, m.hp - JUMP.cost); m.calm = 0; this.say('ankle'); } m.peak = m.y; if (m.again > 0) { m.again = 0; this.jump(); }
  },
};
