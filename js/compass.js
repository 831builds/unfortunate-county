// The little compass at the top: a black circle. Up is where you look, the middle is you. Zombies close by are red dots, the others in your crew are green triangles on the rim, however far they are.
import { DEAD, FIGHT, FEW } from './sim.js';
import { LOST_ } from './bus.js';
import { huge, GULL } from './sorts.js';
import { PUP } from './pup.js';
import { SEATS } from './net.js';
export const NEAR = 22, SIZE = 80; // how far the dots reach in meters, and how big it is on the screen
const R = 29, TAU = Math.PI * 2;
// In a deathmatch it doesn't show the others: that's what the footprints are for
// Everything on it, as numbers: dots from -1 to 1 (x right, y down), arrows as an angle, clockwise from straight ahead
export function spots(game) {
  const { me, cam } = game, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), dots = [], arrows = [], turn = (x, z) => { const dx = x - me.x, dz = z - me.z; return [dx * c + dz * s, -(dx * s - dz * c), Math.hypot(dx, dz)]; };
  const NOSE = game.nose > game.time ? PUP.reach : NEAR; let left = 0; for (const v of game.views.values()) if (v.st !== DEAD && v.kind !== GULL) left++; const few = game.phase === FIGHT && !game.left && left <= FEW; // the last ones are always on it, at the rim when they're far
  for (const v of game.views.values()) { if (v.st === DEAD) continue; const [x, y, d] = turn(v.x, v.z), k = Math.max(NOSE, d); if (d <= NOSE || few) dots.push({ x: x / k, y: y / k, big: huge(v.kind) || few && v.kind !== GULL }); }
  if (!game.world?.DUEL) for (const seat of SEATS) { const m = game.crew[seat]; if (!m?.shown) continue; const [x, y, d] = turn(m.x, m.z); if (m.turned && d <= NEAR) dots.push({ x: x / NEAR, y: y / NEAR, big: false }); arrows.push({ seat, a: d < 0.3 ? 0 : Math.atan2(x, -y) }); }
  const b = game.ferry, who = game.soul, mark = (x0, z0) => { const [x, y, d] = turn(x0, z0), k = Math.min(1, d / NEAR) / (d || 1); return { x: x * k, y: y * k }; }; // the bus and the one you came for: always on it, at the rim when they're far
  const guns = Math.sin(game.time * 6) > 0 ? game.things.filter(p => p.arm && Math.hypot(p.x - me.x, p.z - me.z) < NEAR).map(p => { const [x, y] = turn(p.x, p.z); return { x: x / NEAR, y: y / NEAR }; }) : [];
  return { pup: game.pup?.shown && (game.pup.v || game.pup.known) && (!game.pup.v || game.pup.st > 1) ? mark(game.pup.x, game.pup.z) : null, guns, dots, arrows, bus: b ? mark(0, b.z) : null, soul: who?.shown && who.st !== LOST_ ? { ...mark(who.x, who.z), loud: who.crying > 0 } : null, jam: game.held && game.heaps?.some(h => !h.gone) ? mark(...(h => [h.x, h.z])(game.jam)) : null, job: game.job?.known && game.job.by !== 9 && (game.job.by < 0 || game.job.by === SEATS.indexOf(game.seat)) ? mark(...(game.job.by < 0 ? [game.job.x, game.job.z] : [game.job.to.x, game.job.to.z])) : null, want: game.want && game.want.by < 0 ? mark(game.want.x, game.want.z) : null };
}
export function draw(x, q, k = 1) { // x: a flat canvas, k: dots per point
  x.setTransform(k, 0, 0, k, SIZE / 2 * k, SIZE / 2 * k); x.clearRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE); const circle = (X, Y, r) => { x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); };
  x.fillStyle = '#000c'; circle(0, 0, R); x.fillStyle = '#ff3626'; for (const d of q.dots) circle(d.x * (R - 3), d.y * (R - 3), d.big ? 4.6 : 2.7); x.fillStyle = '#fff'; circle(0, 0, 2.4); // you
  x.fillStyle = '#ffcf4a'; for (const g of q.guns) x.fillRect(g.x * (R - 3) - 2.4, g.y * (R - 3) - 2.4, 4.8, 4.8); // guns somebody left, blinking
  if (q.bus) { x.fillStyle = '#7fc4ff'; x.fillRect(q.bus.x * (R - 4) - 3, q.bus.y * (R - 4) - 5, 6, 10); } if (q.soul) { x.fillStyle = '#ffd23c'; circle(q.soul.x * (R - 1), q.soul.y * (R - 1), q.soul.loud ? 6.5 : 4.5); x.fillStyle = '#14131c'; x.fillRect(q.soul.x * (R - 1) - 0.8, q.soul.y * (R - 1) - 2.6, 1.6, 3.2); x.fillRect(q.soul.x * (R - 1) - 0.8, q.soul.y * (R - 1) + 1.4, 1.6, 1.4); }
  if (q.pup) { x.fillStyle = '#e8b87a'; circle(q.pup.x * (R - 2), q.pup.y * (R - 2), 3.6); x.fillRect(q.pup.x * (R - 2) - 4, q.pup.y * (R - 2) - 5.4, 2.6, 4); x.fillRect(q.pup.x * (R - 2) + 1.4, q.pup.y * (R - 2) - 5.4, 2.6, 4); } // the dog, with ears
  if (q.jam) { x.fillStyle = '#ff9a3c'; x.save(); x.translate(q.jam.x * (R - 3), q.jam.y * (R - 3)); x.fillRect(-6, -2.5, 12, 5); x.restore(); } // what the bus is waiting for
  if (q.job) { x.fillStyle = '#b58aff'; x.save(); x.translate(q.job.x * (R - 2), q.job.y * (R - 2)); x.rotate(TAU / 8); x.fillRect(-3.6, -3.6, 7.2, 7.2); x.restore(); } // the side job: what it is, then where it goes
  if (q.want) { x.fillStyle = '#ff8ad8'; x.save(); x.translate(q.want.x * (R - 2), q.want.y * (R - 2)); x.rotate(TAU / 8); x.fillRect(-3.6, -3.6, 7.2, 7.2); x.restore(); } // what somebody won't leave without
  x.fillStyle = '#4fe06a'; for (const a of q.arrows) { x.save(); x.rotate(a.a); x.beginPath(); x.moveTo(0, -R - 9.5); x.lineTo(6, -R - 1.5); x.lineTo(-6, -R - 1.5); x.closePath(); x.fill(); x.restore(); }
}
