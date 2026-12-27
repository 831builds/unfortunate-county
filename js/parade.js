// Behind the menu: a few of them wander past the camera, so the street isn't empty before you even start. Nobody gets hurt here.
import { WALK } from './sim.js';
import { push, floorAt, ROOMS, EDGE } from './level.js';
const MANY = 5, NEAR = 3, FAR = 46;
export function parade(game, dt) {
  const c = game.cam, V = game.views, M = game.march ||= { id: 40000 + (game.chance() * 9000 | 0), l: [], wait: 0, old: 0 }, R = game.chance, fx = Math.sin(c.yaw), fz = -Math.cos(c.yaw), ahead = q => (q.x - c.x) * fx + (q.z - c.z) * fz;
  for (const id of V.keys()) if (!M.l.some(q => q.id === id)) V.delete(id); // what a game left behind
  M.l = M.l.filter(q => { q.t += dt; if (q.t > 2.5) { q.stuck = Math.hypot(q.x - q.ox, q.z - q.oz) < 0.5; q.t = 0; q.ox = q.x; q.oz = q.z; } const a = ahead(q), d = Math.hypot(q.x - c.x, q.z - c.z), stay = V.has(q.id) /* a game in between clears them all */ && a > 1.5 && d > NEAR && d < FAR && !q.stuck; if (!stay) V.delete(q.id); return stay; });
  if ((M.wait -= dt) <= 0 && M.l.length < MANY) for (let i = 0; i < 6; i++) { // far away, or anywhere the first time
    const a = c.yaw + (R() - 0.5) * 0.8, d = M.old < MANY ? 7 + M.old * 5 + R() * 4 : 24 + R() * 12, x = c.x + Math.sin(a) * d, z = c.z - Math.cos(a) * d, p = push(game.level.walk, { x, z, y: 0 }, 0.45); if (Math.hypot(p.x - x, p.z - z) > 0.02 || Math.abs(floorAt(x, z)) > 0.3 || x < EDGE.x0 + 1 || x > EDGE.x1 - 1 || z < EDGE.z0 + 1 || z > EDGE.z1 - 1 || ROOMS.some(r => x > r.x0 - 0.5 && x < r.x1 + 0.5 && z > r.z0 - 0.5 && z < r.z1 + 0.5) || M.l.some(q => Math.hypot(q.x - x, q.z - z) < 1.6)) continue;
    const q = { id: ++M.id, kind: M.id % 5, x, z, y: 0, yaw: c.yaw + Math.PI, st: WALK, at: 0, lost: 0, hurt: 0, hp: 20, hd: 0, side: (R() < 0.5 ? -1 : 1) * (0.9 + R() * 2.2), sp: 0.5 + R() * 0.45, t: 0, ox: x, oz: z }; M.l.push(q); V.set(q.id, game.newcomer(q)); M.old++; M.wait = M.old < MANY ? 0 : 1.5; break;
  }
  for (const q of M.l) { const to = Math.atan2(c.x - fz * q.side - q.x, -(c.z + fx * q.side - q.z)); q.yaw = to + Math.sin(game.time * 0.4 + q.id) * 0.25; q.x += Math.sin(q.yaw) * q.sp * dt; q.z -= Math.cos(q.yaw) * q.sp * dt; push(game.level.walk, q, 0.35); game.show(V.get(q.id), q, dt); }
}
