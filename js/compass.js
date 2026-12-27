// The little compass at the top: a black circle. Up is where you look, the middle is you. Zombies close by are red dots, the others in your crew are green triangles on the rim, however far they are.
import { DEAD } from './sim.js';
import { SEATS } from './net.js';
export const NEAR = 22, SIZE = 80; // how far the dots reach in meters, and how big it is on the screen
const R = 29, TAU = Math.PI * 2;
// Everything on it, as numbers: dots from -1 to 1 (x right, y down), arrows as an angle, clockwise from straight ahead
export function spots(game) {
  const { me, cam } = game, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), dots = [], arrows = [], turn = (x, z) => { const dx = x - me.x, dz = z - me.z; return [dx * c + dz * s, -(dx * s - dz * c), Math.hypot(dx, dz)]; };
  for (const v of game.views.values()) { if (v.st === DEAD) continue; const [x, y, d] = turn(v.x, v.z); if (d <= NEAR) dots.push({ x: x / NEAR, y: y / NEAR }); }
  for (const seat of SEATS) { const m = game.crew[seat]; if (!m?.shown) continue; const [x, y, d] = turn(m.x, m.z); arrows.push({ seat, a: d < 0.3 ? 0 : Math.atan2(x, -y) }); }
  return { dots, arrows };
}
export function draw(x, q, k = 1) { // x: a flat canvas, k: dots per point
  x.setTransform(k, 0, 0, k, SIZE / 2 * k, SIZE / 2 * k); x.clearRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE); const circle = (X, Y, r) => { x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); };
  x.fillStyle = '#000c'; circle(0, 0, R); x.fillStyle = '#ff3626'; for (const d of q.dots) circle(d.x * (R - 3), d.y * (R - 3), 2.7); x.fillStyle = '#fff'; circle(0, 0, 2.4); // you
  x.fillStyle = '#4fe06a'; for (const a of q.arrows) { x.save(); x.rotate(a.a); x.beginPath(); x.moveTo(0, -R - 9.5); x.lineTo(6, -R - 1.5); x.lineTo(-6, -R - 1.5); x.closePath(); x.fill(); x.restore(); }
}
