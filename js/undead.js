// Nobody came for you. So you get up by yourself, and you're one of them until somebody makes it to the bus.
// Each phone runs its own player here too: it says when it has turned, when it swings and who it swings at. The one who gets hit works out what that does.
import { clamp, wrapAngle } from './math.js';
import { OVER, DEAD } from './sim.js';
import { gate, END } from './bus.js';
import { floorAt } from './level.js';
import { DOORS } from './doors.js';
import { SEATS } from './net.js';
export const TURN = { after: 20, soon: 8, v: 3, gap: 1.1, reach: 1.7, hurt: 6, least: 12, push: 5, flop: 4, wide: 0.55, back: 60 }; // seconds, meters, health. least: friends can't finish you off
export const well = c => !!c?.shown && !c.isDown && !c.turned; // on their feet, and still themselves
export const ZSKIN = 0x7f9068;
const score = g => g.ferry ? (g.ferry.saved || 0) + (g.ferry.lost || 0) : g.wave;
export function turning(g, dt) {
  const m = g.me; m.lunge = Math.max(0, (m.lunge || 0) - dt / 0.8); m.flop = Math.max(0, (m.flop || 0) - dt); if (!m.down) { m.low = 0; m.turned = false; return; } if (g.phase === OVER || g.world?.DUEL) return;
  const last = g.ferry?.st === END; /* the last stand: everybody is needed */ if (m.turned) { if (score(g) > m.since || last) return back(g); if (m.y > 1.5 && !m.hop) { const d = DOORS.find(q => q.roof && Math.abs(m.y - q.y) < 1.5 && Math.hypot(q.x - m.x, q.z - m.z) < 6 && g.outside(q)); if (d) g.drop(d); } /* nobody stays up on a porch roof */ return; } if (last) return;
  if (!SEATS.some(s => s !== g.seat && well(g.crew[s]))) return; if (!(m.up > 0)) m.low = (m.low || 0) + dt; if (m.low < TURN.after) return;
  m.turned = true; m.since = score(g); m.up = 0; m.hp = 0; m.cool = 0.6; m.flop = 0; if (g.spot >= 0) g.ask(['ot']); g.say('turned');
}
function back(g) { // somebody got on the bus, and there's room for one more
  const m = g.me; Object.assign(m, { down: false, turned: false, hp: TURN.back, up: 0, low: 0, safe: 4, calm: 0, flop: 0, lunge: 0, cool: 0.4 }); if (g.ferry) { const [x, z] = gate(g.ferry, m.x < 0 ? -1 : 1); m.x = x * 1.15; m.z = z; m.y = m.see = floorAt(x, z); m.lift = 0; m.hop = null; m.air = false; } g.say('back');
}
export function claw(g) { // a tap, when you're one of them
  const m = g.me; if (m.cool > 0 || m.flop > 0 || g.phase === OVER) return false; m.cool = TURN.gap; m.lunge = 1; g.net?.cast(['uz'], false); g.say('growl', m, 1);
  let best = null, bd = TURN.reach; for (const s of SEATS) { const c = g.crew[s]; if (!well(c) || c.riding || Math.abs((c.y || 0) - m.y) > 1) continue; const d = Math.hypot(c.x - m.x, c.z - m.z); if (d < bd && (d < 0.5 || Math.abs(wrapAngle(Math.atan2(c.x - m.x, -(c.z - m.z)) - m.yaw)) < 0.9)) { bd = d; best = s; } }
  if (best) { g.net.send(best, ['ub'], true); g.say('gotcha', best); return true; }
  const near = DOORS.filter(d => (g.doors.hp[d.id] > 0 || g.doors.leaf?.[d.id]) && Math.abs((d.y || 0) - m.y) < 1).map(d => [Math.hypot(d.x - m.x, d.z - m.z), d]).filter(q => q[0] < 1.8).sort((a, b) => a[0] - b[0])[0]; if (near) g.ask(['ud', near[1].id]); return true; // or whatever door is in the way
}
export function clawed(g, s, c) { // a friend, in a manner of speaking
  const m = g.me; if (!c.turned || !c.shown || m.down || g.time < (c.clawed || 0) || Math.hypot(c.x - m.x, c.z - m.z) > TURN.reach + 1.2) return; c.clawed = g.time + TURN.gap * 0.8; const l = Math.hypot(m.x - c.x, m.z - c.z) || 1; if (m.hp > TURN.least + TURN.hurt) g.bitten(TURN.hurt); m.vx = (m.vx || 0) + (m.x - c.x) / l * TURN.push; m.vz = (m.vz || 0) + (m.z - c.z) / l * TURN.push; g.fx.shake = Math.min(1, g.fx.shake + 0.4); g.say('clawed', s);
}
export function flop(g, s) { const m = g.me; if (!m.turned || m.flop > 0) return; m.flop = TURN.flop; m.lunge = 0; g.say('flop', s); } // shot by a friend, or something went off next to you. It isn't even a scratch, but down you go
export function strike(g, o, rays) { // your shot, against whoever isn't themselves right now
  for (const s of SEATS) { const c = g.crew[s]; if (!c?.shown || !c.turned || c.flop) continue; for (const r of rays) { const h = Math.hypot(r.d[0], r.d[2]) || 1e-6, t = ((c.x - o[0]) * r.d[0] + (c.z - o[2]) * r.d[2]) / (h * h); if (!(t > 0) || t > r.t + 0.3 || Math.hypot(o[0] + r.d[0] * t - c.x, o[2] + r.d[2] * t - c.z) > 0.36) continue; const y = o[1] + r.d[1] * t - (c.y || 0); if (y < 0 || y > 1.85) continue; g.net.send(s, ['us'], true); g.fx.blood(c.x, (c.y || 0) + y, c.z, r.d[0], r.d[2], 8); break; } }
}
export function crowded(g, dt) { for (const s of SEATS) { const c = g.crew[s], m = g.me; if (!c?.shown || !c.turned || c.flop || m.down || g.spot >= 0 || g.roof || m.hop || Math.abs((c.y || 0) - (m.y + (m.lift || 0))) > 1) continue; const x = m.x - c.x, z = m.z - c.z, d = Math.hypot(x, z); if (d < TURN.wide && d > 0.01) { const k = Math.min(1, dt * 14) * (TURN.wide - d) / d; m.x += x * k; m.z += z * k; } } } // you can't just walk through them
export function lurch(c, b, dt) { // how the others see one of them
  c.at = c.at >= 0 ? c.at + dt : -1; if (c.at > 1.15) c.at = -1; c.fall = clamp((c.fall || 0) + (c.flop ? dt * 1.7 : -dt * 1.4), 0, 1); c.kind = c.crawl = c.hit = c.hx = c.hz = c.yell = c.duck = 0; if (c.flop) c.at = -1;
}
