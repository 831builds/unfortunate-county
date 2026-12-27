// Everything that flies, bounces, bleeds or glows for a moment. Only for looks: each phone makes its own.
import { joint, clamp } from './math.js';
import { skin, ONLY, PAL, B } from './body.js';
import { rayWorld } from './level.js';

const R = Math.random, SOFT = 0, DOT = 1, SMOKE = 2, STAIN = 3; // how a spark is drawn
export class Fx {
  constructor(level) { this.solids = level.solids; this.p = []; this.stains = []; this.loose = []; this.lines = []; this.lights = []; this.shake = 0; this.muzzle = 0; this.busy = 1; }
  spark(x, y, z, o) { if (this.p.length > 300) this.p.shift(); this.p.push({ x, y, z, vx: 0, vy: 0, vz: 0, t: 0, life: 0.5, r: 0.05, grow: 0, g: 0, c: [1, 1, 1], a: 1, k: DOT, ...o }); }
  blood(x, y, z, dx, dz, n = 8, hard = 1) { n = Math.round(n * this.busy); for (let i = 0; i < n; i++) { const s = 0.6 + R() * 2.4 * hard; this.spark(x, y, z, { vx: dx * s + (R() - 0.5) * 1.6, vy: R() * 2.4 * hard, vz: dz * s + (R() - 0.5) * 1.6, g: 9, life: 0.35 + R() * 0.4, r: 0.012 + R() * 0.024, c: [0.2 + R() * 0.1, 0.012, 0.01], stain: i % 3 === 0 }); } this.spark(x, y, z, { vx: dx * 0.7, vy: 0.3, vz: dz * 0.7, life: 0.28, r: 0.06, grow: 0.5, c: [0.2, 0.015, 0.012], a: 0.6, k: SMOKE }); }
  stain(x, z, r, y = 0.02) { if (this.stains.length > 44) this.stains.shift(); this.stains.push({ x, y: y + this.stains.length % 9 * 0.0012, z, r, s: R(), t: 0 }); }
  dust(x, y, z, n = 5) { for (let i = 0; i < n; i++) this.spark(x, y, z, { vx: (R() - 0.5) * 2, vy: R() * 1.8, vz: (R() - 0.5) * 2, g: 7, life: 0.3 + R() * 0.25, r: 0.01 + R() * 0.012, c: [0.35, 0.27, 0.18] }); this.spark(x, y, z, { vy: 0.4, life: 0.45, r: 0.05, grow: 0.45, c: [0.3, 0.25, 0.2], a: 0.45, k: SMOKE }); }
  line(a, b, own) { this.lines.push({ a, b, t: 0, own }); }
  light(x, y, z, reach, c, life) { this.lights.push({ x, y, z, reach, c, life, t: 0 }); }
  bang(x, y, z) {
    this.light(x, y + 0.5, z, 13, [9, 5, 2], 0.42); this.spark(x, y + 0.4, z, { life: 0.16, r: 0.9, grow: 9, c: [1.2, 0.8, 0.4], k: SOFT });
    for (let i = 0; i < 20 * this.busy; i++) { const a = R() * 6.28, s = 2 + R() * 5; this.spark(x, y + 0.2, z, { vx: Math.cos(a) * s, vy: 2 + R() * 5, vz: Math.sin(a) * s, g: 11, life: 0.4 + R() * 0.6, r: 0.02 + R() * 0.03, c: R() < 0.5 ? [1.3, 0.6, 0.15] : [0.12, 0.09, 0.07] }); }
    for (let i = 0; i < 9 * this.busy; i++) this.spark(x + (R() - 0.5) * 1.2, y + 0.3 + R() * 0.6, z + (R() - 0.5) * 1.2, { vx: (R() - 0.5) * 2.4, vy: 0.8 + R() * 1.4, vz: (R() - 0.5) * 2.4, life: 0.9 + R() * 0.8, r: 0.35, grow: 1.1, c: i < 4 ? [0.55, 0.26, 0.1] : [0.13, 0.11, 0.11], a: 0.75, k: SMOKE }); this.stain(x, z, 1.5);
  }
  // an arm, a leg, a head: comes loose and lands somewhere
  part(mesh, view, part, dx, dz, hard = 1) {
    if (this.loose.length > 14) this.loose.shift(); const o = ONLY[part] * 12, b = view.bones, base = new Float32Array(132); for (let k = 0; k < 11; k++) for (let i = 0; i < 12; i++) base[k * 12 + i] = b[k * 12 + i];
    this.loose.push({ mesh, part, base, at: [b[o + 3], b[o + 7], b[o + 11]], x: b[o + 3], y: b[o + 7], z: b[o + 11], vx: dx * (1.4 + R()) * hard + (R() - 0.5), vy: (2 + R() * 1.6) * Math.sqrt(hard), vz: dz * (1.4 + R()) * hard + (R() - 0.5), ax: (R() - 0.5) * 14, az: (R() - 0.5) * 14, rx: 0, rz: 0, t: 0, pal: new Float32Array(PAL * 12), low: part === 0 ? 0.12 : 0.06 });
  }
  step(dt) {
    this.shake = Math.max(0, this.shake - dt * 2.4); this.muzzle = Math.max(0, this.muzzle - dt);
    for (const s of this.p) { s.t += dt; s.vy -= s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.r += s.grow * dt; if (s.k === SMOKE) { s.vx *= 0.96; s.vz *= 0.96; } if (s.y < 0.015 && s.g) { if (s.stain) this.stain(s.x, s.z, 0.06 + R() * 0.12); s.t = 99; } } this.p = this.p.filter(s => s.t < s.life);
    for (const l of this.lines) l.t += dt; this.lines = this.lines.filter(l => l.t < 0.07); for (const l of this.lights) l.t += dt; this.lights = this.lights.filter(l => l.t < l.life); for (const s of this.stains) s.t += dt;
    for (const l of this.loose) { l.t += dt; if (!l.still) { l.vy -= 12 * dt; const v = Math.hypot(l.vx, l.vz) * dt; if (v > 0.001 && rayWorld(this.solids, [l.x, Math.max(0.1, l.y), l.z], [l.vx * dt / v, 0, l.vz * dt / v], v + 0.12) < v + 0.1) { l.vx *= -0.3; l.vz *= -0.3; } l.x += l.vx * dt; l.y += l.vy * dt; l.z += l.vz * dt; l.rx += l.ax * dt; l.rz += l.az * dt; if (l.y < l.low) { l.y = l.low; if (!l.wet) { l.wet = 1; this.stain(l.x, l.z, 0.25 + R() * 0.15); } if (Math.abs(l.vy) < 1.2) l.still = true; l.vy *= -0.32; l.vx *= 0.5; l.vz *= 0.5; l.ax *= 0.4; l.az *= 0.4; } } this.pose(l); } this.loose = this.loose.filter(l => l.t < 14);
  }
  pose(l) { // turns the loose part around the place where it used to be attached
    const m = T1; joint(m, 0, null, 0, l.x, l.y - Math.max(0, l.t - 12) * 0.15, l.z, l.rx, 0, l.rz); const o = T2; for (let k = 0; k < 11; k++) for (let r = 0; r < 3; r++) { const a = m[r * 4], b = m[r * 4 + 1], c = m[r * 4 + 2], q = k * 12; for (let i = 0; i < 3; i++) o[q + r * 4 + i] = a * l.base[q + i] + b * l.base[q + 4 + i] + c * l.base[q + 8 + i]; o[q + r * 4 + 3] = a * (l.base[q + 3] - l.at[0]) + b * (l.base[q + 7] - l.at[1]) + c * (l.base[q + 11] - l.at[2]) + m[r * 4 + 3]; }
    skin(l.pal, o, 0, l.part);
  }
  brightest() { let best = null, v = 0; for (const l of this.lights) { const k = 1 - l.t / l.life; if (k * l.reach > v) { v = k * l.reach; best = [l, k]; } } return best; }
  // --- into the buffer, four corners each: place 3, corner 2, color 4, kind ---
  fill(d, most, cam, look) {
    let n = 0; const rx = Math.cos(cam.yaw), rz = Math.sin(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch), ux = -Math.sin(cam.yaw) * sp, uy = cp, uz = Math.cos(cam.yaw) * sp;
    const quad = (x, y, z, ax, ay, az, bx, by, bz, r, g, b, a, k) => { if (n >= most) return; for (let i = 0; i < 4; i++) { const u = i === 0 || i === 3 ? -1 : 1, v = i < 2 ? -1 : 1, o = (n * 4 + i) * 10; d[o] = x + ax * u + bx * v; d[o + 1] = y + ay * u + by * v; d[o + 2] = z + az * u + bz * v; d[o + 3] = u; d[o + 4] = v; d[o + 5] = r; d[o + 6] = g; d[o + 7] = b; d[o + 8] = a; d[o + 9] = k; } n++; };
    for (const s of this.stains) { const r = s.r * Math.min(1, 0.4 + s.t * 3); quad(s.x, s.y, s.z, r, 0, 0, 0, 0, -r, 0.12, 0.012, 0.01, 0.55 + s.s * 0.45, STAIN); }
    for (const l of this.lines) { const a = l.a, b = l.b, k = l.t / 0.07, x0 = a[0] + (b[0] - a[0]) * k * 0.7, y0 = a[1] + (b[1] - a[1]) * k * 0.7, z0 = a[2] + (b[2] - a[2]) * k * 0.7, mx = (x0 + b[0]) / 2, my = (y0 + b[1]) / 2, mz = (z0 + b[2]) / 2, hx = (b[0] - x0) / 2, hy = (b[1] - y0) / 2, hz = (b[2] - z0) / 2; let sx = hy * look[2] - hz * look[1], sy = hz * look[0] - hx * look[2], sz = hx * look[1] - hy * look[0]; const w = 0.012 / (Math.hypot(sx, sy, sz) || 1); quad(mx, my, mz, sx * w, sy * w, sz * w, hx, hy, hz, 0.9 * (1 - k), 0.65 * (1 - k), 0.3 * (1 - k), 1, SOFT); }
    for (const s of this.p) { const k = 1 - s.t / s.life, a = s.k === SMOKE ? s.a * k : s.a * Math.min(1, k * 3), r = s.r; quad(s.x, s.y, s.z, rx * r, 0, rz * r, ux * r, uy * r, uz * r, s.c[0] * (s.k === DOT ? 1 : 1), s.c[1], s.c[2], a, s.k); }
    return n;
  }
  near(d, cam, look) { // the flash at the end of your own gun
    if (this.muzzle <= 0 || !this.tip) return 0; const [x, y, z] = this.tip, k = this.muzzle / 0.06, keep = [this.stains, this.lines, this.p]; this.stains = []; this.lines = []; const r = this.big * (0.7 + 0.5 * k); this.p = [{ x, y, z, r, t: 0, life: 1, c: [1.3 * k, 0.85 * k, 0.4 * k], a: 1, k: SOFT }, { x: x + look[0] * 0.05, y: y + look[1] * 0.05, z: z + look[2] * 0.05, r: r * 0.45, t: 0, life: 1, c: [1.2 * k, 1.1 * k, 0.9 * k], a: 1, k: SOFT }]; const n = this.fill(d, 10, cam, look); [this.stains, this.lines, this.p] = keep; return n;
  }
}
const T1 = new Float32Array(12), T2 = new Float32Array(132);

// Grenades bounce the same way on every phone, because every phone takes the same small steps from the same start.
export class Nade {
  constructor(o) { Object.assign(this, { t: 0, left: 0, spin: 0, ...o }); }
  step(dt, solids, fuse) {
    this.left += dt; const S = 1 / 60; while (this.left >= S) { this.left -= S; this.t += S; if (this.still) continue; this.vy -= 14 * S;
      for (const [k, v] of [['x', 'vx'], ['y', 'vy'], ['z', 'vz']]) { const old = this[k]; this[k] += this[v] * S; if (this.y < 0.05 || solids.some(s => this.x > s[0] - 0.05 && this.x < s[3] + 0.05 && this.y > s[1] - 0.05 && this.y < s[4] + 0.05 && this.z > s[2] - 0.05 && this.z < s[5] + 0.05)) { this[k] = old; const hard = Math.abs(this[v]); this[v] *= -0.36; if (hard > 1) this.hit = hard; if (k === 'y') { this.vx *= 0.72; this.vz *= 0.72; if (hard < 0.7 && Math.hypot(this.vx, this.vz) < 0.4) this.still = true; } } } this.spin += Math.hypot(this.vx, this.vz) * S * 6; }
    return this.t >= fuse;
  }
  static toward(o, to, reach) { const dx = to[0] - o[0], dz = to[2] - o[2], d = Math.hypot(dx, dz) || 0.01, k = clamp(d, 0, reach) / d, T = 0.42 + d * k * 0.052; return { x: o[0], y: o[1], z: o[2], vx: dx * k / T, vz: dz * k / T, vy: ((k < 1 ? 0 : to[1]) + 0.05 - o[1] + 7 * T * T) / T }; }
}
