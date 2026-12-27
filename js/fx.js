// Everything that flies, bounces, bleeds or glows for a moment. Only for looks: each phone makes its own.
import { joint, clamp } from './math.js';
import { skin, bodyOf, corner, ONLY, PAL, B, PART_OF } from './body.js';
import { rayWorld, Surface, floorAt } from './level.js';
import { M, WIDE } from './geo.js';
import { BITS } from './boom.js';
import { DOORS } from './doors.js';

const R = Math.random, SOFT = 0, DOT = 1, SMOKE = 2, STAIN = 3, HOLE = 4, GLASS = 5, SHARDS = 6; // how a spark is drawn
export class Fx {
  constructor(level) { this.solids = level.solids; this.surface = new Surface(level); this.marks = []; this.wounds = []; this.bits = []; this.spurts = []; this.fires = []; this.most = 60; this.p = []; this.stains = []; this.loose = []; this.lines = []; this.lights = []; this.shake = 0; this.muzzle = 0; this.busy = 1; }
  spark(x, y, z, o) { if (this.p.length > 300) this.p.shift(); this.p.push({ x, y, z, vx: 0, vy: 0, vz: 0, t: 0, life: 0.5, r: 0.05, grow: 0, g: 0, c: [1, 1, 1], a: 1, k: DOT, ...o }); }
  blood(x, y, z, dx, dz, n = 8, hard = 1) { n = Math.round(n * this.busy); for (let i = 0; i < n; i++) { const s = 0.6 + R() * 2.4 * hard; this.spark(x, y, z, { vx: dx * s + (R() - 0.5) * 1.6, vy: R() * 2.4 * hard, vz: dz * s + (R() - 0.5) * 1.6, g: 9, life: 0.35 + R() * 0.4, r: 0.012 + R() * 0.024, c: [0.2 + R() * 0.1, 0.012, 0.01], stain: i % 3 === 0 }); } this.spark(x, y, z, { vx: dx * 0.7, vy: 0.3, vz: dz * 0.7, life: 0.28, r: 0.06, grow: 0.5, c: [0.2, 0.015, 0.012], a: 0.6, k: SMOKE }); }
  // A shot leaves a mark on whatever is there. o, d: from where, which way · t: how far it went. The oldest marks go first
  clean() { this.marks = []; this.wounds = []; this.stains = []; this.bits = []; this.fires = []; this.spurts = []; this.loose = []; }
  follow(car) { for (const m of this.marks) if (m.own) { const s = Math.sin(car.yaw), k = Math.cos(car.yaw), t = (v, o) => [v[0] * k - v[2] * s + (o ? car.x : 0), v[1], v[0] * s + v[2] * k + (o ? car.z : 0)]; m.p = t(m.own.p, 1); m.u = t(m.own.u); m.w = t(m.own.w); } } // marks on the car go where the car goes
  forget(rig) { this.marks = this.marks.filter(m => m.rig !== rig); this.fires = this.fires.filter(f => f.id !== rig); }
  mark(o, d, t, rigs, red, big = 1) { // red: blood that flew this far, and how wide it is
    let s = this.surface.at(o, d, t); const q = rigs?.at(o, d, t); if (q && (!s || q.t < s.t)) s = q; if (!s) return null; const [r, c] = LOOK[s.m] || [0.032, s.c.map(v => Math.min(0.6, v ** 0.45 * 0.62))], a = Math.abs(s.n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], u = side(s.n, a), w = side(s.n, u); while (this.marks.length >= this.most) this.marks.shift();
    this.marks.push({ p: s.p.map((v, i) => v + s.n[i] * (0.006 + this.marks.length % 5 * 0.0006)), u, w, r: red ? red * (0.7 + R() * 0.6) : r * big * (1.05 + R() * 0.35), c: red ? [0.13, 0.012, 0.01] : c, s: R(), k: red ? STAIN : HOLE, rig: s.rig }); if (s.own) { const n = s.own.n, U = side(n, Math.abs(n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]); this.marks[this.marks.length - 1].own = { p: s.own.p.map((v, i) => v + n[i] * 0.007), u: U, w: side(n, U) }; } return s;
  }
  hurt(view, [tri, u, v]) { // a wound, on the skin of a zombie. It moves with the limb, also when that comes off
    const g = bodyOf(view.kind), k = g.i[tri * 3]; if (k === undefined) return; const b = g.v[k * WIDE + 10], bone = b < 11 ? b : [B.chest, B.chest, B.chest, B.hips, B.hips][b - 11], part = PART_OF[bone]; while (this.wounds.length >= this.most * 0.8) this.wounds.shift(); this.wounds.push({ own: view, pal: view.pal, kind: view.kind, tri, u, v, part, r: [0.024, 0.036, 0.021, 0.021, 0.028, 0.028][part] * (0.85 + R() * 0.35), s: R() });
  }
  glass(d) { // a window goes
    const wide = d.b - d.a, x = d.ax === 'x'; for (let i = 0; i < 26 * this.busy; i++) { const u = (R() - 0.5) * wide, s = (R() - 0.5) * 3.4; this.spark(x ? d.x + u : d.x, d.y + d.lo + R() * (d.hi - d.lo), x ? d.z : d.z + u, { vx: x ? (R() - 0.5) * 1.4 : s, vz: x ? s : (R() - 0.5) * 1.4, vy: R() * 1.6 - 0.4, g: 9, life: 0.5 + R() * 0.7, r: 0.008 + R() * 0.02, c: R() < 0.3 ? [0.95, 1.0, 1.05] : [0.42, 0.52, 0.56] }); }
  }
  stain(x, z, r, y = 0.02 + floorAt(x, z) * 1.004, c = [0.12, 0.012, 0.01]) { if (this.stains.length > 58) this.stains.shift(); this.stains.push({ x, y: y + this.stains.length % 9 * 0.0012, z, r, s: R(), t: 0, c }); }
  dust(x, y, z, n = 5) { for (let i = 0; i < n; i++) this.spark(x, y, z, { vx: (R() - 0.5) * 2, vy: R() * 1.8, vz: (R() - 0.5) * 2, g: 7, life: 0.3 + R() * 0.25, r: 0.01 + R() * 0.012, c: [0.35, 0.27, 0.18] }); this.spark(x, y, z, { vy: 0.4, life: 0.45, r: 0.05, grow: 0.45, c: [0.3, 0.25, 0.2], a: 0.45, k: SMOKE }); }
  line(a, b, own) { this.lines.push({ a, b, t: 0, own }); }
  light(x, y, z, reach, c, life) { this.lights.push({ x, y, z, reach, c, life, t: 0 }); }
  // Blood that goes through and lands on the wall behind
  splash(o, d, t, size) { const p = o.map((v, i) => v + d[i] * t), far = rayWorld(this.solids, p, d, 3.2); if (far < 3.2) this.mark(p, d, far, null, size); }
  // A head, all at once. power: 0 to 1
  burst(view, power, dx, dz) {
    const b = view.bones, o = B.head * 12, x = b[o + 3] + b[o + 1] * 0.14, y = b[o + 7] + b[o + 5] * 0.14, z = b[o + 11] + b[o + 9] * 0.14, big = 0.6 + power; this.blood(x, y, z, dx, dz, 12 + 22 * power, 1.1 + power * 0.9); this.blood(x, y, z, 0, 0, 5 + 8 * power, 1.3); for (let i = 0; i < 2 + power * 3; i++) this.spark(x, y, z, { vx: dx * R() * 1.6 + (R() - 0.5) * 1.4, vy: R() * 1.2, vz: dz * R() * 1.6 + (R() - 0.5) * 1.4, life: 0.35 + R() * 0.3, r: 0.09 * big, grow: 0.8 * big, c: [0.26, 0.018, 0.014], a: 0.7, k: SMOKE });
    this.scatter('gibs', x, y, z, { n: power > 0.8 ? BITS : 9, push: [dx * (1.5 + 2.5 * power), 1.6 + power * 1.8, dz * (1.5 + 2.5 * power)], wild: 1.3 + 1.7 * power, low: 0.025, wet: true }); this.stain(x + dx * 0.4, z + dz * 0.4, 0.25 + 0.3 * power, 0.02 + floorAt(x, z, y - 0.6) * 1.004); for (let i = 0; i < 1 + power * 2; i++) { const a = Math.atan2(dx, dz) + (R() - 0.5) * 0.7, d = [Math.sin(a), (R() - 0.45) * 0.5, Math.cos(a)]; this.splash([x, y, z], d, 0, 0.14 + 0.2 * power); } this.spurt(view, 0);
  }
  spurt(view, part) { if (this.spurts.length > 7) this.spurts.shift(); this.spurts.push({ view, part, t: 0, next: 0 }); } // what's left keeps pumping for a moment
  scatter(kind, x, y, z, o) { // up to fourteen pieces, one draw call
    if (this.bits.length > 4) this.bits.shift(); const n = Math.max(4, Math.round((o.n || BITS) * (this.busy < 1 ? 0.7 : 1))), q = []; for (let i = 0; i < n; i++) q.push({ x: x + (R() - 0.5) * 0.08, y: y + (R() - 0.5) * 0.08, z: z + (R() - 0.5) * 0.08, vx: o.push[0] * (0.4 + R()) + (R() - 0.5) * 2 * o.wild, vy: o.push[1] * (0.4 + R()) + R() * o.wild * 0.6, vz: o.push[2] * (0.4 + R()) + (R() - 0.5) * 2 * o.wild, ax: (R() - 0.5) * 18, az: (R() - 0.5) * 18, rx: R() * 6, rz: R() * 6, ry: R() * 6 }); this.bits.push({ kind, x, z, t: 0, q, low: o.low, wet: o.wet, pal: new Float32Array(PAL * 12) });
  }
  // A car or a barrel goes off
  rig(r) {
    const car = r.kind === 'car', y = car ? 0.7 : 0.5; this.bang(r.x, 0, r.z, car ? 1.7 : 1.25); this.scatter(car ? 'scrap' : 'tin', r.x, y, r.z, { push: [0, car ? 6 : 5, 0], wild: car ? 4.5 : 4, low: 0.05 }); this.marks = this.marks.filter(m => m.rig !== r.id); if (this.fires.length > 3) this.fires.shift(); this.fires.push({ id: r.id, x: r.x, y: car ? 0.8 : 0.1, z: r.z, wide: car ? 0.9 : 0.35, long: r.side, t: 0, life: car ? 14 : 6, next: 0 });
  }
  bang(x, y, z, big = 1) {
    this.light(x, y + 0.5, z, 13 * big, [9, 5, 2], 0.42 * big); if (big > 1) for (let i = 0; i < 7 * this.busy; i++) this.spark(x + (R() - 0.5) * big, y + 0.4 + R() * 0.8, z + (R() - 0.5) * big, { vx: (R() - 0.5) * 3, vy: 2 + R() * 3.5, vz: (R() - 0.5) * 3, life: 0.45 + R() * 0.5, r: 0.5 * big, grow: 1.6, c: [1.4, 0.75 + R() * 0.2, 0.22], a: 1, hot: true, k: SMOKE }); this.spark(x, y + 0.4, z, { life: 0.16, r: 0.9 * big, grow: 9 * big, c: [1.2, 0.8, 0.4], k: SOFT });
    for (let i = 0; i < 20 * this.busy; i++) { const a = R() * 6.28, s = 2 + R() * 5; this.spark(x, y + 0.2, z, { vx: Math.cos(a) * s, vy: 2 + R() * 5, vz: Math.sin(a) * s, g: 11, life: 0.4 + R() * 0.6, r: 0.02 + R() * 0.03, c: R() < 0.5 ? [1.3, 0.6, 0.15] : [0.12, 0.09, 0.07] }); }
    for (let i = 0; i < 9 * this.busy; i++) this.spark(x + (R() - 0.5) * 1.2, y + 0.3 + R() * 0.6, z + (R() - 0.5) * 1.2, { vx: (R() - 0.5) * 2.4, vy: 0.8 + R() * 1.4, vz: (R() - 0.5) * 2.4, life: 0.9 + R() * 0.8, r: 0.35, grow: 1.1, c: i < 4 ? [0.4, 0.2, 0.09] : [0.09, 0.08, 0.08], a: 0.75, k: SMOKE }); this.p.sort((q, w) => !!q.hot - !!w.hot); /* fire in front of its own smoke */ this.stain(x, z, 1.5 * big, 0.02 + floorAt(x, z, y) * 1.004, [0.025, 0.02, 0.018]);
  }
  // an arm, a leg, a head: comes loose and lands somewhere
  part(mesh, view, part, dx, dz, hard = 1) {
    if (this.loose.length > 14) this.loose.shift(); const o = ONLY[part] * 12, b = view.bones, base = new Float32Array(132); for (let k = 0; k < 11; k++) for (let i = 0; i < 12; i++) base[k * 12 + i] = b[k * 12 + i];
    this.loose.push({ mesh, part, base, at: [b[o + 3], b[o + 7], b[o + 11]], x: b[o + 3], y: b[o + 7], z: b[o + 11], vx: dx * (1.4 + R()) * hard + (R() - 0.5), vy: (2 + R() * 1.6) * Math.sqrt(hard), vz: dz * (1.4 + R()) * hard + (R() - 0.5), ax: (R() - 0.5) * 14, az: (R() - 0.5) * 14, rx: 0, rz: 0, t: 0, pal: new Float32Array(PAL * 12), low: part === 0 ? 0.12 : 0.06 }); const l = this.loose[this.loose.length - 1]; for (const w of this.wounds) if (w.own === view && w.part === part) { w.own = l; w.pal = l.pal; }
  }
  step(dt) {
    this.shake = Math.max(0, this.shake - dt * 2.4); this.muzzle = Math.max(0, this.muzzle - dt);
    for (const s of this.p) { s.t += dt; s.vy -= s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.r += s.grow * dt; if (s.k === SMOKE) { s.vx *= 0.96; s.vz *= 0.96; } if (s.g && s.y < 6 && s.y < 0.015 + floorAt(s.x, s.z, s.y + 0.4)) { if (s.stain) this.stain(s.x, s.z, 0.06 + R() * 0.12, 0.02 + floorAt(s.x, s.z, s.y + 0.4) * 1.004); s.t = 99; } } this.p = this.p.filter(s => s.t < s.life);
    for (const s of this.spurts) { s.t += dt; if (s.t > s.next && (s.view.sunk || 0) < 0.1) { s.next = s.t + 0.05; const b = s.view.bones, up = !s.part, o = (up || s.part < 4 ? B.chest : B.hips) * 12, j = [[0, 0.36, 0], 0, [-0.19, 0.28, 0], [0.19, 0.28, 0], [-0.1, -0.05, 0], [0.1, -0.05, 0]][s.part], P = r => b[o + r * 4] * j[0] + b[o + r * 4 + 1] * j[1] + b[o + r * 4 + 2] * j[2] + b[o + r * 4 + 3], k = (1 - s.t / 1.5) * (0.6 + 0.4 * Math.sin(s.t * 16)), out = up ? [b[o + 1], b[o + 5], b[o + 9]] : [b[o] * Math.sign(j[0]), b[o + 4] * Math.sign(j[0]), b[o + 8] * Math.sign(j[0])]; for (let i = 0; i < 2 * this.busy; i++) this.spark(P(0), P(1), P(2), { vx: out[0] * 2.4 * k + (R() - 0.5) * 0.5, vy: out[1] * 3 * k + R() * 0.7, vz: out[2] * 2.4 * k + (R() - 0.5) * 0.5, g: 9, life: 0.7, r: 0.012 + R() * 0.014, c: [0.24, 0.014, 0.01], stain: R() < 0.12 }); } } this.spurts = this.spurts.filter(s => s.t < 1.5);
    for (const f of this.fires) { f.t += dt; if (f.t > f.next) { f.next = f.t + 0.045 / this.busy; const k = 1 - f.t / f.life, a = (R() - 0.5) * 2 * f.wide, b = (R() - 0.5) * f.wide * 0.8, smoke = R() < 0.2; this.spark(f.x + (f.long ? a : b), f.y + R() * 0.15, f.z + (f.long ? b : a), smoke ? { vy: 1.2 + R(), vx: 0.35, life: 1.5, r: 0.16, grow: 0.5, c: [0.05, 0.045, 0.045], a: 0.55 * k + 0.1, k: SMOKE } : { vy: 0.9 + R() * 1.3, vx: (R() - 0.5) * 0.4, vz: (R() - 0.5) * 0.4, life: 0.35 + R() * 0.35, r: 0.1 + 0.16 * k, grow: -0.12, c: [1.3, 0.75, 0.25], a: 0.95, hot: true, k: SMOKE }); } } this.fires = this.fires.filter(f => f.t < f.life);
    for (const b of this.bits) { b.t += dt; b.q.forEach((q, i) => { if (!q.still) { q.vy -= 12 * dt; const v = Math.hypot(q.vx, q.vz) * dt; if (v > 0.001 && q.y < 6 && rayWorld(this.solids, [q.x, Math.max(0.06, q.y), q.z], [q.vx * dt / v, 0, q.vz * dt / v], v + 0.05) < v + 0.04) { q.vx *= -0.3; q.vz *= -0.3; } q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rx += q.ax * dt; q.rz += q.az * dt; const low = b.low + floorAt(q.x, q.z, q.y + 0.4); if (q.y < low) { q.y = low; if (b.wet && !q.wet && i % 3 === 0) { q.wet = 1; this.stain(q.x, q.z, 0.05 + R() * 0.08, 0.02 + (low - b.low) * 1.004); } if (Math.abs(q.vy) < 1.4) q.still = true; q.vy *= -0.3; q.vx *= 0.5; q.vz *= 0.5; q.ax *= 0.4; q.az *= 0.4; } } joint(b.pal, i * 12, null, 0, q.x, q.y - Math.max(0, b.t - 9) * 0.1, q.z, q.rx, q.ry, q.rz); }); } if (this.bits.some(b => b.t > 11)) this.bits = this.bits.filter(b => b.t <= 11);
    for (const l of this.lines) l.t += dt; this.lines = this.lines.filter(l => l.t < 0.07); for (const l of this.lights) l.t += dt; this.lights = this.lights.filter(l => l.t < l.life); for (const s of this.stains) s.t += dt;
    for (const l of this.loose) { l.t += dt; if (!l.still) { l.vy -= 12 * dt; const v = Math.hypot(l.vx, l.vz) * dt; if (v > 0.001 && rayWorld(this.solids, [l.x, Math.max(0.1, l.y), l.z], [l.vx * dt / v, 0, l.vz * dt / v], v + 0.12) < v + 0.1) { l.vx *= -0.3; l.vz *= -0.3; } l.x += l.vx * dt; l.y += l.vy * dt; l.z += l.vz * dt; l.rx += l.ax * dt; l.rz += l.az * dt; const low = l.low + floorAt(l.x, l.z, l.y + 0.4); if (l.y < low) { l.y = low; if (!l.wet) { l.wet = 1; this.stain(l.x, l.z, 0.25 + R() * 0.15, 0.02 + (low - l.low) * 1.004); } if (Math.abs(l.vy) < 1.2) l.still = true; l.vy *= -0.32; l.vx *= 0.5; l.vz *= 0.5; l.ax *= 0.4; l.az *= 0.4; } } this.pose(l); } if (this.loose.some(l => l.t >= 14)) { this.wounds = this.wounds.filter(w => !(w.own.t >= 14 && w.own.base)); this.loose = this.loose.filter(l => l.t < 14); }
  }
  pose(l) { // turns the loose part around the place where it used to be attached
    const m = T1; joint(m, 0, null, 0, l.x, l.y - Math.max(0, l.t - 12) * 0.15, l.z, l.rx, 0, l.rz); const o = T2; for (let k = 0; k < 11; k++) for (let r = 0; r < 3; r++) { const a = m[r * 4], b = m[r * 4 + 1], c = m[r * 4 + 2], q = k * 12; for (let i = 0; i < 3; i++) o[q + r * 4 + i] = a * l.base[q + i] + b * l.base[q + 4 + i] + c * l.base[q + 8 + i]; o[q + r * 4 + 3] = a * (l.base[q + 3] - l.at[0]) + b * (l.base[q + 7] - l.at[1]) + c * (l.base[q + 11] - l.at[2]) + m[r * 4 + 3]; }
    skin(l.pal, o, 0, l.part);
  }
  brightest() { let best = null, v = 0; for (const l of this.lights) { const k = 1 - l.t / l.life; if (k * l.reach > v) { v = k * l.reach; best = [l, k]; } } return best; }
  // --- into the buffer, four corners each: place 3, corner 2, color 4, kind ---
  fill(d, most, cam, look, panes = true) {
    let n = 0; const rx = Math.cos(cam.yaw), rz = Math.sin(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch), ux = -Math.sin(cam.yaw) * sp, uy = cp, uz = Math.cos(cam.yaw) * sp;
    const quad = (x, y, z, ax, ay, az, bx, by, bz, r, g, b, a, k) => { if (n >= most) return; for (let i = 0; i < 4; i++) { const u = i === 0 || i === 3 ? -1 : 1, v = i < 2 ? -1 : 1, o = (n * 4 + i) * 10; d[o] = x + ax * u + bx * v; d[o + 1] = y + ay * u + by * v; d[o + 2] = z + az * u + bz * v; d[o + 3] = u; d[o + 4] = v; d[o + 5] = r; d[o + 6] = g; d[o + 7] = b; d[o + 8] = a; d[o + 9] = k; } n++; };
    for (const s of this.stains) { const r = s.r * Math.min(1, 0.4 + s.t * 3); quad(s.x, s.y, s.z, r, 0, 0, 0, 0, -r, s.c[0], s.c[1], s.c[2], 0.55 + s.s * 0.45, STAIN); }
    for (const m of this.marks) { const p = m.p, u = m.u, w = m.w, r = m.r; if ((p[0] - cam.x) * look[0] + (p[2] - cam.z) * look[2] < -1) continue; quad(p[0], p[1], p[2], u[0] * r, u[1] * r, u[2] * r, w[0] * r, w[1] * r, w[2] * r, m.c[0], m.c[1], m.c[2], m.k === STAIN ? 0.6 + m.s * 0.4 : m.s, m.k); }
    for (const q of this.wounds) { const g = bodyOf(q.kind), i = q.tri * 3; corner(g.v, g.i[i], q.pal, C0); corner(g.v, g.i[i + 1], q.pal, C1); corner(g.v, g.i[i + 2], q.pal, C2); for (let k = 0; k < 3; k++) { C1[k] -= C0[k]; C2[k] -= C0[k]; } const n = side(C1, C2, true), l = n[3]; if (l < 1e-8) continue; const a = side(n, C1), b = side(n, a), r = q.r, at = k => C0[k] + C1[k] * q.u + C2[k] * q.v + n[k] * 0.005; quad(at(0), at(1), at(2), a[0] * r, a[1] * r, a[2] * r, b[0] * r, b[1] * r, b[2] * r, 0.2, 0.012, 0.01, q.s, HOLE); }
    if (panes && this.doors) for (const w of DOORS) { if (!w.glass || Math.hypot(w.x - cam.x, w.z - cam.z) > 48 || (w.x - cam.x) * look[0] + (w.z - cam.z) * look[2] < -1.5) continue; const x = w.ax === 'x', h = (w.b - w.a) / 2, whole = this.doors.leaf[w.id]; quad(w.x, w.y + (w.lo + w.hi) / 2, w.z, x ? h : 0, 0, x ? 0 : h, 0, (w.hi - w.lo) / 2, 0, 0.5, 0.62, 0.7, whole ? 0.16 : (w.id * 0.37) % 1, whole ? GLASS : SHARDS); }
    for (const l of this.lines) { const a = l.a, b = l.b, k = l.t / 0.07, x0 = a[0] + (b[0] - a[0]) * k * 0.7, y0 = a[1] + (b[1] - a[1]) * k * 0.7, z0 = a[2] + (b[2] - a[2]) * k * 0.7, mx = (x0 + b[0]) / 2, my = (y0 + b[1]) / 2, mz = (z0 + b[2]) / 2, hx = (b[0] - x0) / 2, hy = (b[1] - y0) / 2, hz = (b[2] - z0) / 2; let sx = hy * look[2] - hz * look[1], sy = hz * look[0] - hx * look[2], sz = hx * look[1] - hy * look[0]; const w = 0.012 / (Math.hypot(sx, sy, sz) || 1); quad(mx, my, mz, sx * w, sy * w, sz * w, hx, hy, hz, 0.9 * (1 - k), 0.65 * (1 - k), 0.3 * (1 - k), 1, SOFT); }
    for (const s of this.p) { const k = 1 - s.t / s.life, a = s.k === SMOKE ? s.a * k : s.a * Math.min(1, k * 3), r = s.r; quad(s.x, s.y, s.z, rx * r, 0, rz * r, ux * r, uy * r, uz * r, s.c[0] * (s.hot ? 0.35 + 0.65 * k : 1), s.c[1] * (s.hot ? k : 1), s.c[2] * (s.hot ? k * k : 1), a, s.k); }
    return n;
  }
  near(d, cam, look) { // the flash at the end of your own gun
    if (this.muzzle <= 0 || !this.tip) return 0; const [x, y, z] = this.tip, k = this.muzzle / 0.06, keep = [this.stains, this.lines, this.p, this.marks, this.wounds]; this.stains = []; this.lines = []; this.marks = []; this.wounds = []; const r = this.big * (0.7 + 0.5 * k); this.p = [{ x, y, z, r, t: 0, life: 1, c: [1.3 * k, 0.85 * k, 0.4 * k], a: 1, k: SOFT }, { x: x + look[0] * 0.05, y: y + look[1] * 0.05, z: z + look[2] * 0.05, r: r * 0.45, t: 0, life: 1, c: [1.2 * k, 1.1 * k, 0.9 * k], a: 1, k: SOFT }]; const n = this.fill(d, 10, cam, look, false); [this.stains, this.lines, this.p, this.marks, this.wounds] = keep; return n;
  }
}
const C0 = [0, 0, 0], C1 = [0, 0, 0], C2 = [0, 0, 0];
const side = (a, b, size) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0], l = Math.hypot(x, y, z) || 1e-12; return size ? [x / l, y / l, z / l, l] : [x / l, y / l, z / l]; };
const earth = [0.075, [0.13, 0.09, 0.055]], LOOK = { [M.grass]: earth, [M.dirt]: earth, [M.road]: earth, [M.metal]: [0.024, [0.5, 0.51, 0.53]], [M.floor]: [0.034, [0.5, 0.38, 0.24]], [M.siding]: [0.036, [0.55, 0.5, 0.42]], [M.plaster]: [0.038, [0.52, 0.48, 0.42]], [M.cloth]: [0.028, [0.16, 0.14, 0.12]], [M.leaf]: [0.05, [0.2, 0.17, 0.08]] }; // how big, and the color of the torn edge
const T1 = new Float32Array(12), T2 = new Float32Array(132);

// Grenades bounce the same way on every phone, because every phone takes the same small steps from the same start.
export class Nade {
  constructor(o) { Object.assign(this, { t: 0, left: 0, spin: 0, ...o }); }
  step(dt, solids, fuse) {
    this.left += dt; const S = 1 / 60; while (this.left >= S) { this.left -= S; this.t += S; if (this.still) continue; this.vy -= 14 * S;
      for (const [k, v] of [['x', 'vx'], ['y', 'vy'], ['z', 'vz']]) { const old = this[k]; this[k] += this[v] * S; if (this.y < 0.05 || solids.around(this.x, this.z, 0.06, s => this.x > s[0] - 0.05 && this.x < s[3] + 0.05 && this.y > s[1] - 0.05 && this.y < s[4] + 0.05 && this.z > s[2] - 0.05 && this.z < s[5] + 0.05)) { this[k] = old; const hard = Math.abs(this[v]); this[v] *= -0.36; if (hard > 1) this.hit = hard; if (k === 'y') { this.vx *= 0.72; this.vz *= 0.72; if (hard < 0.7 && Math.hypot(this.vx, this.vz) < 0.4) this.still = true; } } } this.spin += Math.hypot(this.vx, this.vz) * S * 6; }
    return this.t >= fuse;
  }
  static toward(o, to, reach) { const dx = to[0] - o[0], dz = to[2] - o[2], d = Math.hypot(dx, dz) || 0.01, k = clamp(d, 0, reach) / d, T = 0.42 + d * k * 0.052; return { x: o[0], y: o[1], z: o[2], vx: dx * k / T, vz: dz * k / T, vy: ((k < 1 ? 0 : to[1]) + 0.05 - o[1] + 7 * T * T) / T }; }
}
