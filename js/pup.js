// The good dog. It waits beside a house until somebody comes for it, and then it's theirs for the rest of the way, from level to level.
// Nothing ever happens to it. The zombies aren't interested, it can't be hurt, and that isn't going to change.
// The phone that runs the zombies knows whose dog it is. That person's phone decides where it goes.
import { wrapAngle, clamp, lerp, turnTo } from './math.js';
import { flow, downhill, cellOf, floorAt, homes, level2 } from './level.js';
import { DEAD } from './sim.js';
import { DOG, GULL } from './sorts.js';
import { GUNS } from './guns.js';
import { BONES, PAL, poseZombie, skin } from './body.js';
import { SEATS } from './net.js';
import { DOORS } from './doors.js';
export const PUP = { near: 2, hear: 24, nose: 17, wall: 9, every: 8, wide: 1.05, reach: 36, last: 3.5, rest: 35, far: 45, v: 6.4, behind: 2, late: 24 }; // meters and seconds. nose: how far it smells them. reach: what the compass shows for a moment after a bark. rest: between two trips for ammo
export const NAMES = ['Deputy', 'Gravy', 'Invoice', 'Toast', 'Kevin', 'Biscuit'];
export const SIT = 0, FOLLOW = 1, OUT = 2, BACK = 3, IN = 4; // what it's doing. IN: in the footwell of whatever you drive, or up on the bus with you
export const owner = v => v ? v % 5 - 1 : -1, nameOf = v => NAMES[(v / 5 | 0) % NAMES.length];
const make = q => ({ kind: DOG, seed: 0.31, phase: 0, pace: 0, at: -1, fall: 0, hit: 0, crawl: 0, size: 0.92, y: 0, yaw: 0, rests: 1, idle: 9, st: SIT, bones: new Float32Array(BONES * 12), pal: new Float32Array(PAL * 12), ...q });
export function pups(g, v, dt) { // v: whose it is and what it's called, as one number
  const at = g.road?.pup, who = owner(v); if (v !== g.pupWas) { if (v && g.pupWas === 0 && g.pup) g.say('pup', 'got', who, nameOf(v)); g.pupWas = v; if (!v) g.pup = null; } if (!v && !at || !g.ferry) { g.pup = null; return; }
  const m = g.me, mine = v && SEATS[who] === g.seat, d = g.pup ||= make(v ? { x: m.x, z: m.z, y: m.y, st: FOLLOW } : { x: at.x, z: at.z, yaw: at.yaw }); const x = d.x, z = d.z; d.v = v; d.name = nameOf(v); d.mine = mine;
  if (!v) { d.st = SIT; if (Math.hypot(d.x - at.x, d.z - at.z) > 0.1) Object.assign(d, { x: at.x, z: at.z, y: 0, yaw: at.yaw }); const l = Math.hypot(m.x - d.x, m.z - d.z); if (l < PUP.hear && g.time > (d.cry || 0) && !m.down) { d.cry = g.time + 4 + g.chance() * 4; g.say('pup', 'whine', d, !d.known); d.known = true; } if (l < 9) d.yaw = turnTo(d.yaw, Math.atan2(m.x - d.x, -(m.z - d.z)), dt * 4); }
  else if (mine) lead(g, d, dt); else { const q = d.to; if (q) { if (Math.hypot(q.x - d.x, q.z - d.z) > 7) Object.assign(d, { x: q.x, z: q.z, y: q.y }); const k = Math.min(1, dt * 9); d.x = lerp(d.x, q.x, k); d.z = lerp(d.z, q.z, k); d.y = lerp(d.y, q.y, k); d.yaw = turnTo(d.yaw, q.yaw, dt * 9); d.st = q.st; } else { const c = g.crew[SEATS[who]]; if (c?.shown) { d.x = c.x + 0.8; d.z = c.z + 0.8; d.y = c.y || 0; } d.st = FOLLOW; } }
  const go = Math.hypot(d.x - x, d.z - z), s = go < 1.5 ? go / Math.max(dt, 1e-3) : 0; d.pace = lerp(d.pace, clamp(s / 3, 0, 2), Math.min(1, dt * 9)); d.phase += s * dt * 3.4; d.idle = s > 0.3 ? 0 : (d.idle || 0) + dt; d.rests = clamp(d.rests + (d.idle > 1.6 && d.st < OUT ? dt * 3 : -dt * 5), 0, 1); d.at = -1; d.shown = d.st !== IN; if (d.shown) { poseZombie(d.bones, d, g.time); skin(d.pal, d.bones, 0, -1, DOG); }
}
const walk = (d, vx, vz, v, dt) => { d.x += vx * v * dt; d.z += vz * v * dt; d.yaw = turnTo(d.yaw, Math.atan2(vx, -vz), dt * 10); d.y = floorAt(d.x, d.z, d.y); };
function heel(g, d) { const m = g.me; d.x = m.x - Math.sin(m.yaw) * 1.6; d.z = m.z + Math.cos(m.yaw) * 1.6; if (g.sim.blocked[cellOf(d.x, d.z, m.y)]) { d.x = m.x; d.z = m.z; } d.y = m.y; d.trail = []; }
function lead(g, d, dt) { // it goes where you went, so it never has to think about walls
  const m = g.me, out = g.spot >= 0 || g.roof; d.rest = (d.rest ?? 12) - dt; const T = d.trail ||= [], e = T[T.length - 1]; if (out) { d.st = IN; d.has = false; T.length = 0; d.x = m.x; d.z = m.z; d.y = m.y; return; } if (d.st === IN || d.st === SIT) { if (d.st === IN) heel(g, d); d.st = FOLLOW; }
  if (!m.hop && !m.air && (!e || Math.hypot(e.x - m.x, e.z - m.z) > 0.35 || Math.abs(e.y - m.y) > 0.4)) T.push({ x: m.x, z: m.z, y: m.y });
  if (d.st === FOLLOW) {
    const far = Math.hypot(m.x - d.x, m.z - d.z); if (T.length > 90 || far > 18) heel(g, d); let long = 0; for (let i = 1; i < T.length; i++) long += Math.hypot(T[i].x - T[i - 1].x, T[i].z - T[i - 1].z); const q = T[0]; if (q && (long > PUP.behind || far > 3.2)) { const l = Math.hypot(q.x - d.x, q.z - d.z); if (l < 0.3) { d.y = q.y; T.shift(); } else { const v = Math.min(PUP.v, 1.6 + long * 1.4) * Math.min(1, l / dt / 6.4); walk(d, (q.x - d.x) / l, (q.z - d.z) / l, v, dt); } }
    if (g.time < (d.turn || 0)) d.yaw = turnTo(d.yaw, d.face, dt * 12); smell(g, d); if (d.rest <= 0) { d.rest = 6; fetch(g, d); } return;
  }
  d.late += dt; if (d.late > PUP.late || d.st === OUT && !d.map) { const has = d.has; heel(g, d); d.st = FOLLOW; d.has = false; d.rest = PUP.rest; if (has) g.fed(d.name); return; }
  if (d.st === BACK && (d.look = (d.look || 0) - dt) <= 0) { d.look = 0.8; d.map = flow(g.sim.blocked, m.x, m.z, d.map, null, null, m.y); }
  const to = d.st === OUT ? d.goal : m, l = Math.hypot(to.x - d.x, to.z - d.z); if (d.st === OUT && l < 0.7) { g.taken[to.id] = g.time + 45; d.has = true; d.st = BACK; d.look = 0; d.late = 0; return; } if (d.st === BACK && l < 1.7 && level2(d, m)) { d.has = false; d.st = FOLLOW; d.trail = []; d.rest = PUP.rest; g.fed(d.name); return; }
  const k = g.sim.doorAt[cellOf(d.x, d.z, d.y)]; if (k && !d.has && (g.doors.hp[k - 1] > 0 || DOORS[k - 1]?.leaf && g.doors.leaf[k - 1] > 0 && !DOORS[k - 1].glass)) { heel(g, d); d.st = FOLLOW; d.rest = 15; return; } // it can't do doors
  const w = l < 1 ? [(to.x - d.x) / l, (to.z - d.z) / l] : downhill(d.map, d.x, d.z, d.y); if (w) walk(d, w[0], w[1], PUP.v, dt); else if (d.late > 3) d.late = PUP.late;
}
function smell(g, d) { // somebody behind you, or on the other side of a wall
  if (g.time < (d.bark || 6)) return; const m = g.me; let best = null, bd = PUP.nose; for (const v of g.views.values()) { if (v.st === DEAD || v.kind === GULL) continue; const l = Math.hypot(v.x - m.x, v.z - m.z); if (l > bd || l < 1.5) continue; const off = Math.abs(wrapAngle(Math.atan2(v.x - m.x, -(v.z - m.z)) - m.yaw)); if (off > PUP.wide || l < PUP.wall && !g.sim.clear(m, v)) { bd = l; best = v; } } d.bark = g.time + (best ? PUP.every : 0.4); if (!best) return;
  d.face = Math.atan2(best.x - d.x, -(best.z - d.z)); d.turn = g.time + 1.2; g.net?.cast(['db'], true); bark(g);
}
export function bark(g) { if (!g.pup?.shown) return; g.nose = g.time + PUP.last; g.say('pup', 'bark', g.pup); }
function fetch(g, d) { // only when you're short, and only something on the ground floor that it can get to
  const m = g.me; if (m.down || m.y > 1 || !g.guns.some(k => GUNS[k].box && m.spare[k] < GUNS[k].box * 1.2)) return; const l = g.things.filter(p => p.what === 'ammo' && (p.y || 0) < 2.4 && g.lying(p)).map(p => [Math.hypot(p.x - m.x, p.z - m.z), p]).filter(q => q[0] > 3 && q[0] < PUP.far).sort((a, b) => a[0] - b[0]).slice(0, 2);
  for (const [, p] of l) { const map = flow(g.sim.blocked, p.x, p.z); if (map[cellOf(d.x, d.z, d.y)] === 65535) continue; d.map = map; d.goal = p; d.st = OUT; d.late = 0; d.has = false; g.say('pup', 'off', d, d.name); return; }
}
export function told(g, s, m) { // where somebody else's dog is
  if (SEATS[owner(g.pupWas)] !== s || !g.pup || g.pup.mine) return; g.pup.to = { x: m[1] / 50, z: m[2] / 50, yaw: m[3] / 100, y: clamp(m[4] / 50, 0, 8), st: clamp(m[5] | 0, 1, 4) }; g.pup.has = m[6] === 1;
}
export const tell = d => ['dg', Math.round(d.x * 50), Math.round(d.z * 50), Math.round(d.yaw * 100), Math.round(d.y * 50), d.st, d.has ? 1 : 0];
