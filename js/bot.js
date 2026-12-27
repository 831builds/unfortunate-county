// Plays by itself, with the same moves a thumb can make. For tests, and for ?bot=1.
import { camera, project, wrapAngle, clamp } from './math.js';
import { DEAD } from './sim.js';
import { B } from './body.js';
export class Bot {
  constructor(game, o = {}) { this.g = game; this.vp = new Float32Array(16); this.next = 0; this.part = o.part; this.stay = o.stay; this.slow = o.slow || 0.4; this.range = o.range || 26; }
  step(dt) { // answers the joystick
    const g = this.g, m = g.me; let best = null, bd = 1e9; for (const v of g.views.values()) { if (v.st === DEAD) continue; const d = Math.hypot(v.x - m.x, v.z - m.z), open = g.sim.clear({ x: m.x, z: m.z }, v); const k = d + (open ? 0 : 15); if (k < bd) { bd = k; best = v; best.open = open; } }
    let stick = { x: Math.sin(g.time * 0.3) * 0.6, y: Math.cos(g.time * 0.41) * 0.6 }; const hurt = Object.values(g.crew).find(c => c.shown && c.isDown); if (hurt && !m.down) { const a = wrapAngle(Math.atan2(hurt.x - m.x, -(hurt.z - m.z)) - m.yaw); stick = { x: Math.sin(a), y: -Math.cos(a) }; if (Math.hypot(hurt.x - m.x, hurt.z - m.z) < 1.1) stick = { x: 0, y: 0 }; } else if (this.stay) stick = { x: 0, y: 0 };
    if (!best) return stick; const D = Math.hypot(best.x - m.x, best.z - m.z), want = Math.atan2(best.x - m.x, -(best.z - m.z)); m.yaw += clamp(wrapAngle(want - m.yaw), -dt * 4, dt * 4); if (D < 4 && !hurt && !this.stay) stick = { x: 0.3, y: 1 };
    if (g.time > this.next && D < this.range && best.open) { g.look(0); camera(this.vp, g.cam, g.aspect); const b = (this.part ?? (g.time * 7 | 0) % 3 ? this.part ?? B.head : B.chest) * 12, p = project(this.vp, best.bones[b + 3], best.bones[b + 7] + (b === 24 ? 0.13 : b === 12 ? 0.15 : -0.12), best.bones[b + 11]); if (p && Math.abs(p[0]) < 0.95 && Math.abs(p[1]) < 0.95) { this.next = g.time + this.slow; g.fire(g.aim(p[0], p[1])); } } return stick;
  }
}
