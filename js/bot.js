// Plays by itself, with the same moves a thumb can make. For tests, and for ?bot=1.
import { camera, project, wrapAngle, clamp } from './math.js';
import { DEAD, LEGS } from './sim.js';
import { GUNS } from './guns.js';
import { flow, downhill, rayWorld } from './level.js';
import { B } from './body.js';
import { BRUTE, DOG, GULL } from './sorts.js';
function seen(g, v) { const c = g.cam, dx = v.x - c.x, dy = (v.y || 0) + (v.kind === DOG ? 0.6 : 1.55) - c.y, dz = v.z - c.z, l = Math.hypot(dx, dy, dz); return l < 14 && rayWorld(g.level.solids, [c.x, c.y, c.z], [dx / l, dy / l, dz / l], l) >= l - 0.3; } // the head, over a sill or between two boards
export class Bot {
  constructor(game, o = {}) { this.g = game; this.vp = new Float32Array(16); this.next = 0; this.part = o.part; this.stay = o.stay; this.slow = o.slow || 0.4; this.range = o.range || 26; }
  step(dt) { // answers the joystick
    const g = this.g, m = g.me; let best = null, bd = 1e9; for (const v of g.views.values()) { if (v.st === DEAD || v.kind === GULL) continue; const d = Math.hypot(v.x - m.x, v.z - m.z), open = g.sim.clear({ x: m.x, z: m.z }, v) || seen(g, v); const k = d + (open ? 0 : 15); if (k < bd) { bd = k; best = v; best.open = open; } }
    const has = k => GUNS[k].air || GUNS[k].near && bd > 2.4 ? 0 : m.clip[k] + m.spare[k], armed = g.carried.filter(k => !GUNS[k].melee && has(k) > 0), swing = g.carried.find(k => GUNS[k].melee); if (GUNS[m.gun].melee ? armed.length && bd > 3 : !has(m.gun)) g.pick(armed[0] || swing);
    let stick = { x: Math.sin(g.time * 0.3) * 0.6, y: Math.cos(g.time * 0.41) * 0.6 }; const hurt = Object.values(g.crew).find(c => c.shown && c.isDown); if (hurt && !m.down) { const a = wrapAngle(Math.atan2(hurt.x - m.x, -(hurt.z - m.z)) - m.yaw); stick = { x: Math.sin(a), y: -Math.cos(a) }; if (Math.hypot(hurt.x - m.x, hurt.z - m.z) < 1.1) stick = { x: 0, y: 0 }; } else if (this.stay) stick = { x: 0, y: 0 };
    if (!hurt && !this.stay && !m.down && has('pistol') < 45 && bd > 5) { if (!(g.time < (this.plan || 0))) { this.plan = g.time + 0.5; const at = g.things.filter(p => p.what === 'ammo' && g.lying(p)).sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0]; this.goal = at && Math.hypot(at.x - m.x, at.z - m.z) > 1.2 ? at : null; if (at) this.map = flow(g.sim.blocked, at.x, at.z, this.map); } const w = this.goal && downhill(this.map, m.x, m.z, m.y); if (w) { const a = wrapAngle(Math.atan2(w[0], -w[1]) - m.yaw); return { x: Math.sin(a), y: -Math.cos(a) }; } }
    { const w = g.warn, x = w && (w.v ? w.v.x : w.x), z = w && (w.v ? w.v.z : w.z); if (w && !m.down && Math.hypot(m.x - x, m.z - z) < w.r + 0.4) { if (w.v && w.t > w.last - 0.22) g.jump(); const a = wrapAngle(Math.atan2(m.x - x, -(m.z - z)) - m.yaw); if (w.t > 0.25) return { x: Math.sin(a), y: -Math.cos(a) }; } } /* somebody would step aside */
    if (!best) return stick; const D = Math.hypot(best.x - m.x, best.z - m.z), want = Math.atan2(best.x - m.x, -(best.z - m.z)); m.yaw += clamp(wrapAngle(want - m.yaw), -dt * 4, dt * 4); const sw = GUNS[m.gun].melee; if (sw && !hurt) { const a = wrapAngle(want - m.yaw); stick = D > 1.45 ? { x: Math.sin(a), y: -Math.cos(a) } : { x: 0.2, y: 0.5 }; } else if (D < (GUNS[m.gun].near ? 1.2 : 4) && !hurt && !this.stay) stick = { x: 0.3, y: 1 };
    if (g.time > this.next && D < (sw || GUNS[m.gun].near ? 1.9 : Math.min(this.range, GUNS[m.gun].far)) && best.open) { g.look(0); camera(this.vp, g.cam, g.aspect); const b = (best.kind === BRUTE && !(best.lost & LEGS) ? B.shL : this.part ?? (g.time * 7 | 0) % 3 ? this.part ?? B.head : B.chest) * 12, p = project(this.vp, best.bones[b + 3], best.bones[b + 7] + (b === 24 ? 0.13 : b === 12 ? 0.15 : -0.12), best.bones[b + 11]); if (p && Math.abs(p[0]) < 0.95 && Math.abs(p[1]) < 0.95) { this.next = g.time + this.slow; g.fire(g.aim(p[0], p[1])); } } return stick;
  }
}
