// The car you can drive. The one at the wheel moves it on their own phone and tells the others.
import { Geo, M, hex, shade } from './geo.js';
import { clamp, wrapAngle, lerp } from './math.js';
import { RIDES, RIDE_OF } from './rides.js';
const CAR = { fast: 14, back: 4.5, pull: 7.5, brake: 15, turn: 0.62, base: 2.4, wide: 0.92, long: 1.95, hits: 3, hurt: 40, kill: 6, keep: 0.84, heavy: 0.3, shoves: 0, ends: [-1.15, 0, 1.15], round: 0.9, sound: 1, engine: [-9, -1, 0.24, 1], tank: [0.7, 1.95, 0.24, 0.88], top: b => b < -0.72 ? 1 : 1.16 }; export const JEEP = { kind: 'car', ...CAR, park: { x: 0, z: 0, yaw: 0 } }; // meters and seconds. hits: shots in the tank or engine before it goes. hurt: what that costs the people inside. kill: the speed that ends a zombie
const SEATS = [[-0.42, -0.02], [0.42, -0.02], [-0.42, 1.02], [0.42, 1.02]]; export const SPOTS = SEATS.slice(); // where people sit: across, along. The first one drives
// Every level has one thing to drive. This makes it the right one
export function rideOf(level) { const kind = RIDE_OF[level] || 'car', r = RIDES[kind]; JEEP.kind = kind; Object.assign(JEEP, r || CAR); SPOTS.splice(0, 4, ...(r ? r.seats : SEATS)); WHEELS.splice(0, 4, ...(r ? r.wheels : ROUND)); RIM.splice(0, 3, ...(r ? r.rim : [-0.42, 1.02, -0.5])); }
export const rideMesh = () => JEEP.kind === 'car' ? jeepMesh() : RIDES[JEEP.kind].mesh();
export const place = (c, x, z) => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); return [c.x + x * k - z * s, c.z + x * s + z * k]; };
export const into = (c, x, z) => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), a = x - c.x, b = z - c.z; return [a * k + b * s, -a * s + b * k]; };
export function onto(c, x, z, more = 0.12) { const [a, b] = into(c, x, z); return Math.abs(a) < JEEP.wide + more && Math.abs(b) < JEEP.long + more ? JEEP.top(b) : 0; } // how high you stand on it: the hood, or the seats
export function shove(c, p, r) { // moves a round thing out of the car
  const [x, z] = into(c, p.x, p.z), w = JEEP.wide + r, l = JEEP.long + r; if (Math.abs(x) >= w || Math.abs(z) >= l) return false; const a = w - Math.abs(x), b = l - Math.abs(z), q = a < b ? place(c, Math.sign(x || 1) * w, z) : place(c, x, Math.sign(z || 1) * l); p.x = q[0]; p.z = q[1]; return true;
}
// stick: -1 to 1 both ways, up is forward. Pushing it sideways still drives, so one thumb is enough
export function drive(c, stick, dt, walk, push) {
  const l = Math.min(1, Math.hypot(stick.x, stick.y)), back = stick.y > 0.45 * l && l > 0.2, gas = l < 0.15 ? 0 : back ? -l : l, want = gas > 0 ? gas * JEEP.fast * (1 - 0.35 * Math.abs(stick.x / (l || 1))) : gas * JEEP.back, slow = gas === 0 ? 5 : want * c.v < 0 || Math.abs(want) < Math.abs(c.v) ? JEEP.brake : JEEP.pull; c.v += clamp(want - c.v, -slow * dt, slow * dt);
  c.steer = lerp(c.steer || 0, clamp(stick.x, -1, 1) * JEEP.turn / (1 + Math.abs(c.v) * 0.1), Math.min(1, dt * 8)); c.yaw = wrapAngle(c.yaw + clamp(c.v * Math.tan(c.steer) / JEEP.base, -2.1, 2.1) * dt); c.x += Math.sin(c.yaw) * c.v * dt; c.z -= Math.cos(c.yaw) * c.v * dt;
  let hit = 0; for (const at of JEEP.ends) { const [x, z] = place(c, 0, at), p = push(walk, { x, z }, JEEP.round), dx = p.x - x, dz = p.z - z, m = Math.hypot(dx, dz); if (m < 1e-4) continue; c.x += dx; c.z += dz; const s = Math.sin(c.yaw), k = Math.cos(c.yaw), side = dx * k + dz * s, along = dx * s - dz * k; c.yaw = wrapAngle(c.yaw - side * at * 0.5); hit = Math.max(hit, -along * Math.sign(c.v || 1) / m); }
  if (hit > 0.05) { const was = Math.abs(c.v); c.v *= hit > 0.6 ? -0.18 : 1 - hit * 0.12; return hit > 0.6 ? was : 0; } return 0; // how hard it hit something
}
function jeepMesh() { // bones: 0 the body, 1 to 4 the wheels, 5 the steering wheel
  const g = new Geo(), c = hex(0xb8622a), d = shade(c, 0.6), k = hex(0x1b1c1f), st = hex(0x50555a), seat = hex(0x3a3028), P = M.metal; g.bone = 0;
  g.box(-0.72, 0.36, -1.85, 0.72, 0.5, 1.85, k, P); // floor
  g.box(-0.74, 0.5, -1.92, 0.74, 0.95, -0.72, c, P, 0.06); g.box(-0.6, 0.95, -1.8, 0.6, 0.985, -0.82, d, P, 0.05); // hood
  g.box(-0.72, 0.5, -1.97, 0.72, 0.92, -1.9, d, P); for (let x = -0.3; x <= 0.31; x += 0.12) g.box(x - 0.025, 0.56, -1.985, x + 0.025, 0.86, -1.965, k); for (const x of [-0.55, 0.55]) { g.rod('z', 1.96, 2.0, x, 0.74, 0.1, hex(0xfff0c0), M.glow, 10); g.box(x - 0.07, 0.6, 1.9, x + 0.07, 0.72, 1.94, hex(0xa01810), M.glow); }
  for (const s of [-1, 1]) { const q = (a, b) => s > 0 ? [a, b] : [-b, -a], [x0, x1] = q(0.72, 0.8); g.box(x0, 0.45, -0.72, x1, 0.82, 0.62, c, P); g.box(x0, 0.45, 0.62, x1, 0.95, 1.9, c, P); const [f0, f1] = q(0.7, 0.95); for (const z of [-1.28, 1.28]) { g.box(f0, 0.74, z - 0.48, f1, 0.8, z + 0.48, k, M.cloth); g.box(f0, 0.6, z + 0.44, f1, 0.8, z + 0.5, k, M.cloth); } const [r0, r1] = q(0.78, 0.9); g.box(r0, 0.3, -0.7, r1, 0.36, 0.7, st, P); }
  g.box(-0.8, 0.45, 1.84, 0.8, 0.95, 1.92, c, P); g.rod('z', -2.12, -1.92, 0, 0.78, 0.3, k, M.cloth, 14); g.rod('z', -2.14, -2.1, 0, 0.78, 0.15, st, P, 8); // the spare wheel
  g.box(-0.78, 0.4, -2.06, 0.78, 0.52, -1.95, st, P); g.box(-0.74, 0.9, -0.76, 0.74, 1.0, -0.6, d, P); // bumper and dashboard
  for (const s of [-1, 1]) { g.box(s * 0.7 - 0.025, 0.95, -0.74, s * 0.7 + 0.025, 1.46, -0.7, k, P); g.rod('y', 0.5, 1.72, s * 0.68, 0.5, 0.035, k, P, 6); g.rod('y', 0.5, 1.72, s * 0.68, 1.6, 0.035, k, P, 6); g.rod('z', -1.62, -0.48, s * 0.68, 1.72, 0.035, k, P, 6); } g.box(-0.72, 1.44, -0.745, 0.72, 1.49, -0.695, k, P); for (const z of [0.5, 1.6]) g.rod('x', -0.7, 0.7, 1.72, z, 0.035, k, P, 6);
  for (const [x, z] of SEATS) { g.box(x - 0.24, 0.5, z - 0.22, x + 0.24, 0.66, z + 0.26, seat, M.cloth, 0.06); g.box(x - 0.23, 0.62, z + 0.2, x + 0.23, 1.18, z + 0.32, seat, M.cloth, 0.1); }
  [[-0.82, -1.28], [0.82, -1.28], [-0.82, 1.28], [0.82, 1.28]].forEach(([x], i) => { g.bone = i + 1; g.rod('x', -0.13, 0.13, 0, 0, 0.36, k, M.cloth, 14); g.rod('x', -0.14, 0.14, 0, 0, 0.19, hex(0x9a9ea2), P, 6); for (let a = 0; a < 12; a++) { const t = a / 12 * 6.283; g.box(-0.12, Math.sin(t) * 0.35 - 0.03, Math.cos(t) * 0.35 - 0.03, 0.12, Math.sin(t) * 0.35 + 0.03, Math.cos(t) * 0.35 + 0.03, k, M.cloth); } });
  g.bone = 5; for (let a = 0; a < 10; a++) { const t = a / 10 * 6.283, x = Math.cos(t) * 0.17, y = Math.sin(t) * 0.17; g.box(x - 0.045, y - 0.045, -0.015, x + 0.045, y + 0.045, 0.015, k, M.cloth); } g.box(-0.17, -0.015, -0.01, 0.17, 0.015, 0.01, k, M.cloth); return g;
}
const ROUND = [[-0.82, -1.28, 0.36], [0.82, -1.28, 0.36], [-0.82, 1.28, 0.36], [0.82, 1.28, 0.36]]; export const WHEELS = ROUND.slice(), RIM = [-0.42, 1.02, -0.5];
export function jeepBones(c, out, joint) { const b = BODY; joint(b, 0, null, 0, c.x, (c.bob || 0), c.z, c.dip || 0, -c.yaw, c.lean || 0); out.set(b, 0); WHEELS.forEach(([x, z, r], i) => joint(out, (i + 1) * 12, b, 0, x, r - (c.bob || 0), z, -(c.spin || 0) * 0.36 / r, i < 2 ? -(c.steer || 0) : 0, 0)); joint(out, 60, b, 0, ...RIM, -0.45, 0, -(c.steer || 0) * 3); for (let k = 6; k < 16; k++) out.set(b, k * 12); if (JEEP.kind === 'lift') joint(out, 72, b, 0, 0, c.fork || 0, 0, 0, 0, 0); return out; }
const BODY = new Float32Array(12);
