// Deathmatch: everybody against everybody, with zombies in between. The first to twenty wins, or whoever is ahead after eight minutes.
// Every phone decides about its own player: who hit you is told to you, and you tell everybody when it was enough. The host counts, brings the zombies and runs the computer players.
import { clamp, wrapAngle, turnTo } from './math.js';
import { LEVEL, floorAt, flow, downhill, push, rayWorld, upAt, landing, cellOf } from './level.js';
import { GUNS, ORDER } from './guns.js';
import { SEATS } from './net.js';
import { DEAD, REST, FIGHT, OVER } from './sim.js';
import { hitBody, B } from './body.js';

export const DUEL = { goal: 20, time: 480, back: 4, end: 14, safe: 2.5, zeds: 6, each: 2, recent: 8 }; // zeds: that many zombies at once, and `each` more for everybody who plays. recent: whoever hurt you this many seconds ago still gets the point
export const PRINT = { gap: 0.72, last: 10, far: 18.3 }; // bloody footprints: how far apart, how many seconds, and how long the trail gets (20 yards)
export const SKILL = [null, { aim: 0.3, wait: 1.05, pace: 2.7, rate: 0.5, turn: 3.2, zed: 0.45 }, { aim: 0.45, wait: 0.6, pace: 3.2, rate: 0.75, turn: 5, zed: 0.6 }, { aim: 0.64, wait: 0.3, pace: 3.6, rate: 1, turn: 8, zed: 0.8 }]; // the computer players: easy, medium, hard
// What a hit does to a person. [head, body, arm or leg], out of 100
const HURT = { pistol: [36, 17, 12], shotgun: [13, 10, 7], rifle: [32, 15, 11], magnum: [100, 52, 36], fifty: [75, 34, 24], smg: [16, 8.5, 6.5], hammer: [50, 34, 25], bat: [60, 40, 30], crowbar: [46, 32, 24], axe: [100, 70, 45], lever: [100, 62, 40], nailer: [22, 11, 8], chainsaw: [16, 13, 9] };
export function hurtOf(gun, part, force) { const g = GUNS[gun], h = HURT[gun]; if (!h) return force * 2; const k = part === 0 ? 0 : part === 1 ? 1 : 2, base = [g.head, g.body, g.limb][k] || 1; return Math.min(100, h[k] * force / base); }
const free = () => ({ f: [0, 0, 0, 0], d: [0, 0, 0, 0] });
export const fresh = () => ({ ...free(), rivals: [null, null, null, null] });

// --- the host: time, zombies, points ---
export function match(sim, dt, up, all) {
  const D = sim.duel; if (sim.phase === OVER) { if (sim.timer <= 0) { sim.fresh(sim.round + 1); sim.say('round'); } return; }
  if (sim.phase === REST) { if (sim.timer <= 0) { sim.phase = FIGHT; sim.wave = 1; sim.timer = DUEL.time; } return; }
  sim.left = 1; if (sim.timer <= 0 || Math.max(...D.f) >= DUEL.goal) { sim.phase = OVER; sim.timer = DUEL.end; sim.say('over'); return; }
  const hard = sim.mode & 1; if (up.length && (sim.gap = (sim.gap || 0) - dt) <= 0 && sim.living < DUEL.zeds + DUEL.each * all.length + hard * 4) { sim.wave = 1 + Math.min(4, Math.floor((DUEL.time - sim.timer) / 100)); sim.spawn(); sim.gap = 1.6 + sim.chance() * 2.2; }
}
export function frag(sim, dead, by) { const D = sim.duel; if (sim.phase !== FIGHT || !(dead >= 0 && dead < 4)) return; D.d[dead]++; if (by >= 0 && by < 4 && by !== dead) D.f[by]++; }
// The safest place to come back to: as far from everybody else as it gets
export function comeBack(others, chance = Math.random) { const S = LEVEL.DUEL.spawns.map(q => [q, Math.min(60, ...others.map(p => Math.hypot(p.x - q[0], p.z - q[1]))) + chance() * 7]).sort((a, b) => b[1] - a[1]); return S[0][0]; }

// --- on every phone ---
const say = (g, dead, by) => g.say('frag', dead, by);
export const people = g => { const l = []; SEATS.forEach((s, i) => { if (i === g.slot) l.push({ i, x: g.me.x, z: g.me.z, y: g.me.y || 0, down: g.me.down }); else { const c = g.crew[s]; if (c?.shown) l.push({ i, x: c.x, z: c.z, y: c.y || 0, down: c.isDown }); } }); return l; };
export function foe(g, o, d, most) { // which of the others a shot hits. Their number is one below zero and down from there
  let best = null, m = most; SEATS.forEach((s, i) => { const c = g.crew[s]; if (i === g.slot || !c?.shown || c.isDown || c.wheeling) return; const h = hitBody(c.bones, 0, o, d, m); if (h) { m = h.t; best = { ...h, id: -1 - i }; } }); return best;
}
export function wound(g, to, hurt, by) { // somebody hit somebody
  hurt = Math.round(hurt * 10) / 10; if (!(hurt > 0)) return; if (to === g.slot) return struck(g, hurt, by); const r = g.host && g.sim.duel?.rivals[to]; if (r) return hitRival(g, r, hurt, by);
  if (!g.net?.code) return; if (g.crew[SEATS[to]]?.bot) g.net.send(g.chair.host, ['pb', to, hurt], true); else g.net.send(SEATS[to], ['pv', hurt, by], true);
}
function struck(g, hurt, by) { const m = g.me; if (m.down || m.safe > 0 || g.phase !== FIGHT) return; g.foe = { by, t: g.time }; const c = g.crew[SEATS[by]]; g.bitten(hurt); if (c) g.say('struck', c, hurt); }
export function dying(g) { // your own: down, a few seconds of looking at the sky, and back
  const m = g.me; if (!m.down) { m.dead = 0; return; } if (!m.dead) { m.dead = g.time + DUEL.back; const by = g.foe && g.time - g.foe.t < DUEL.recent && g.foe.by !== g.slot ? g.foe.by : -1; g.foe = null; g.fx.stain(m.x, m.z, 0.9, 0.02 + (m.y || 0) * 1.004); g.net?.cast?.(['ko', by], true); if (g.host) frag(g.sim, g.slot, by); say(g, g.slot, by); }
  m.up = clamp(1 - (m.dead - g.time) / DUEL.back, 0, 1); if (g.time >= m.dead && g.phase !== OVER) { const [x, z, yaw] = comeBack(people(g).filter(p => p.i !== g.slot && !p.down), g.chance); g.gear(); Object.assign(g.me, { x, z, y: 0, see: 0, lift: 0, yaw, pitch: 0, hop: null, air: false, safe: DUEL.safe, dead: 0, vx: 0, vz: 0 }); g.say('gun', g.me.gun); g.say('reborn'); }
}
export function heard(g, s, m) { // what the others say about it
  const i = SEATS.indexOf(s), k = m[0]; if (k === 'pv' && Number.isFinite(m[1])) struck(g, clamp(m[1], 0, 100), Number.isInteger(m[2]) && m[2] >= 0 && m[2] < 4 && (m[2] === i || s === g.chair.host) ? m[2] : i);
  else if (k === 'pb' && g.host) { const r = g.sim.duel?.rivals[m[1]]; if (r && Number.isFinite(m[2])) hitRival(g, r, clamp(m[2], 0, 100), i); }
  else if (k === 'ko') { const by = Number.isInteger(m[1]) && m[1] >= 0 && m[1] < 4 ? m[1] : -1; if (g.host) frag(g.sim, i, by); gore(g, i); say(g, i, by); }
  else if (k === 'kb' && s === g.chair.host && Number.isInteger(m[1])) { gore(g, m[1]); say(g, m[1], m[2]); }
  else if (k === 'bf' && s === g.chair.host && SEATS[m[1]]) g.hear(SEATS[m[1]], ['f', ...m.slice(2)]);
}
function gore(g, i) { const c = g.crew[SEATS[i]]; if (!c?.shown) return; g.fx.blood(c.x, 1.2 + (c.y || 0), c.z, 0, 0, 18, 1.3); g.fx.stain(c.x, c.z, 0.9, 0.02 + (c.y || 0) * 1.004); }
// Everybody but you leaves bloody footprints, for ten seconds and twenty yards
export function prints(g) {
  const out = []; for (const s of SEATS) { const c = g.crew[s]; if (!c) continue; const l = c.trail ||= []; if (c.shown && !c.isDown && c.st !== IN) { const q = c.foot, d = q ? Math.hypot(c.x - q.x, c.z - q.z) : 9, ground = floorAt(c.x, c.z, c.y || 0); if (d > 3) c.foot = { x: c.x, z: c.z, k: 0 }; else if (d >= PRINT.gap) { const a = Math.atan2(c.x - q.x, -(c.z - q.z)), side = q.k % 2 ? 1 : -1; if ((c.y || 0) - ground < 0.25) l.push({ x: c.x + Math.cos(a) * 0.11 * side, z: c.z + Math.sin(a) * 0.11 * side, y: ground + 0.022, a: a + side * 0.12, t: g.time, d }); c.foot = { x: c.x, z: c.z, k: q.k + 1 }; } }
    let far = 0; for (let k = l.length - 1; k >= 0; k--) { far += l[k].d; if (far > PRINT.far || g.time - l[k].t > PRINT.last) { l.splice(0, k + 1); break; } } for (const p of l) out.push(p); }
  g.fx.prints = out; g.fx.now = g.time;
}
const IN = -1;

// --- the computer players. They live with whoever runs the zombies, and everybody else sees them like anybody ---
export function seatRivals(g) { // sits them down where nobody is, and gets them up when somebody comes
  const D = g.sim.duel, on = g.sim.mode >> 1; SEATS.forEach((s, i) => { const human = i === g.slot || !!g.net?.mates?.[s]; if (human || !on) { if (D.rivals[i]) { D.rivals[i] = null; D.f[i] = D.d[i] = 0; } return; } if (D.rivals[i] && D.rivals[i].round !== g.sim.round) back(D.rivals[i], g); /* a new match */ if (!D.rivals[i]) { const taken = SEATS.map((q, k) => k === g.slot ? g.who : D.rivals[k]?.who ?? g.crew[q]?.who), who = [0, 1, 2, 3].find(w => !taken.includes(w)) ?? i; D.f[i] = D.d[i] = 0; D.rivals[i] = back({ i, who }, g); } });
}
function back(r, g) { const [x, z, yaw] = comeBack(people(g).filter(p => p.i !== r.i && !p.down), g.sim.chance); return Object.assign(r, { round: g.sim.round, x, z, y: 0, yaw, pitch: 0, hp: 100, down: false, gun: 'pistol', clip: 12, cool: 0, calm: 0, safe: DUEL.safe, aim: 0, foe: -1, think: 0, side: 1, turn: 0, stuck: 0, want: null, map: null, armor: 0, looked: false }); }
function hitRival(g, r, hurt, by) {
  if (r.down || r.safe > 0 || g.sim.phase !== FIGHT) return; r.hp -= hurt; r.calm = 0; if (by >= 0) r.by = { by, t: g.time }; if (by >= 0 && r.foe !== by && g.sim.chance() < 0.6) { r.foe = by; r.aim = 0; r.think = 0.8; }
  if (r.hp <= 0) { const k = r.by && g.time - r.by.t < DUEL.recent ? r.by.by : -1; r.hp = 0; r.down = true; r.dead = g.time + DUEL.back; r.by = null; frag(g.sim, r.i, k); g.net?.cast?.(['kb', r.i, k], true); gore(g, r.i); say(g, r.i, k); }
}
export const bitRival = (g, i, hurt) => { const r = g.sim.duel?.rivals[i]; if (r) hitRival(g, r, hurt * 0.7, -1); };
export function blast(g, x, z, y, reach, most, by) { // something went off: the computer players feel it too
  if (!g.host || !g.sim.duel) return; for (const r of g.sim.duel.rivals) { if (!r || r.down) continue; const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz); if (d >= reach || Math.abs((r.y || 0) - y) > 2) continue; if (d > 0.4 && rayWorld(g.level.solids, [r.x, (r.y || 0) + 1.1, r.z], [dx / d, 0, dz / d], d - 0.2) < d - 0.25) continue; hitRival(g, r, most * (1 - d / reach), by); }
}
const EYE = 1.6;
function sees(sim, a, b) { const dx = b.x - a.x, dy = (b.y || 0) + 1.25 - (a.y || 0) - EYE, dz = b.z - a.z, l = Math.hypot(dx, dy, dz); return l < 0.5 || rayWorld(sim.solids, [a.x, (a.y || 0) + EYE, a.z], [dx / l, dy / l, dz / l], l) >= l - 0.35; }
export function rivals(g, dt) {
  const sim = g.sim, D = sim.duel, K = SKILL[sim.mode >> 1]; if (!K) return; const all = people(g), R = sim.chance;
  for (const r of D.rivals) {
    if (!r) continue; if (r.down) { if (g.time >= r.dead && sim.phase !== OVER) back(r, g); continue; } r.safe = Math.max(0, r.safe - dt); r.cool -= dt; r.calm += dt; if (r.calm > 6 && r.hp < 60) r.hp = Math.min(60, r.hp + dt * 6); if (sim.phase !== FIGHT) continue;
    // who
    if ((r.think -= dt) <= 0) { r.think = 0.28 + R() * 0.2; const l = all.filter(p => p.i !== r.i && !p.down).map(p => ({ p, d: Math.hypot(p.x - r.x, p.z - r.z) })).sort((a, b) => a.d - b.d), eye = l.find(q => q.d < 34 && sees(sim, r, q.p)), was = r.foe; r.seen = !!eye; r.foe = eye ? eye.p.i : l[0]?.p.i ?? -1; if (r.foe !== was || !eye) r.aim = 0; r.zed = null; let zd = r.seen && eye.d < 6 ? 2.2 : 7; for (const z of sim.zs.values()) { if (z.st === DEAD) continue; const d = Math.hypot(z.x - r.x, z.z - r.z); if (d < zd && sim.clear(r, z)) { zd = d; r.zed = z.id; } }
      if (!r.looked && r.gun === 'pistol' && !r.want) { r.looked = true; const things = LEVEL.scatter(sim.seed).filter(p => p.what === 'gun' && HURT[p.id] && !GUNS[p.id].melee && p.id !== 'chainsaw').sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z)), p = things[R() * 2 | 0]; if (p) { r.want = p; r.map = flow(sim.blocked, p.x, p.z, r.map || undefined, null, null, p.y > 2 ? 3 : 0); r.wantT = g.time + 22; } } }
    if (r.want) { if (Math.hypot(r.want.x - r.x, r.want.z - r.z) < 1.5) { r.gun = r.want.id; r.clip = GUNS[r.gun].clip; r.want = null; } else if (g.time > r.wantT) r.want = null; }
    // where to
    const T = all.find(p => p.i === r.foe), z = r.zed !== null ? sim.zs.get(r.zed) : null, G = GUNS[r.gun], d = T ? Math.hypot(T.x - r.x, T.z - r.z) : 99, near = r.gun === 'shotgun' ? 7 : 12; let mx = 0, mz = 0, aim = null;
    if (z && z.st !== DEAD) aim = z; else if (T && r.seen) aim = T;
    if ((r.turn -= dt) <= 0) { r.turn = 0.5 + R() * 1.1; r.side = R() < 0.5 ? -1 : 1; }
    if (r.want && r.map && !(r.seen && d < 9)) { const w = downhill(r.map, r.x, r.z, r.y); if (w) [mx, mz] = w; else r.want = null; }
    else if (T && !r.seen) { const f = sim.fields[T.i], w = f && downhill(f, r.x, r.z, r.y); if (w) [mx, mz] = w; }
    else if (T) { const ux = (T.x - r.x) / (d || 1), uz = (T.z - r.z) / (d || 1), go = d > near ? 0.8 : d < 4 ? -0.8 : 0; mx = ux * go - uz * r.side * 0.8; mz = uz * go + ux * r.side * 0.8; }
    if (z && z.st !== DEAD) { const e = Math.hypot(z.x - r.x, z.z - r.z); if (e < 3) { mx -= (z.x - r.x) / (e || 1) * 1.2; mz -= (z.z - r.z) / (e || 1) * 1.2; } }
    const l = Math.hypot(mx, mz), v = K.pace * (r.seen ? 0.75 : 1) * Math.min(1, l), ox = r.x, oz = r.z, door = l > 0.01 ? sim.doorAt[cellOf(r.x + mx / l * 0.6, r.z + mz / l * 0.6, r.y)] : 0; if (door && sim.stuck(door - 1)) { r.knock = (r.knock || 0) - dt; if (r.knock <= 0) { r.knock = 0.5; if (sim.doors[door - 1]) sim.doors[door - 1]--; else sim.leaf[door - 1] = 0; } } /* shut: it opens it, or gets through it */ else if (l > 0.01) { r.x += mx / l * v * dt; r.z += mz / l * v * dt; push(sim.walk, r, 0.3); r.x = clamp(r.x, -LEVEL.EDGE.x1 + 12.4, LEVEL.EDGE.x1 - 12.4); r.z = clamp(r.z, -LEVEL.EDGE.z1 + 12.4, LEVEL.EDGE.z1 - 12.4); } r.y = floorAt(r.x, r.z, r.y); const gone = Math.hypot(r.x - ox, r.z - oz);
    if (l > 0.2 && gone < v * dt * 0.25) { r.stuck += dt; if (r.stuck > 0.5) { r.side = -r.side; r.x += (R() - 0.5) * 0.3; r.z += (R() - 0.5) * 0.3; push(sim.walk, r, 0.3); } if (r.stuck > 2.5) { r.want = null; r.stuck = 0; } } else r.stuck = Math.max(0, r.stuck - dt * 2);
    // which way to look, and when to pull
    const yaw = aim ? Math.atan2(aim.x - r.x, -(aim.z - r.z)) : l > 0.05 ? Math.atan2(mx, -mz) : r.yaw; r.yaw = turnTo(r.yaw, yaw, dt * K.turn * (1 + 0.5 * R())); if (!aim) { r.pitch *= 0.9; continue; } const e = Math.hypot(aim.x - r.x, aim.z - r.z), up = (aim.y || 0) + 1.2 - (r.y || 0) - 1.5; r.pitch = Math.atan2(up, Math.max(0.5, e)); r.aim += dt; if (r.aim < (aim === z ? K.wait * 0.5 : K.wait) || Math.abs(wrapAngle(yaw - r.yaw)) > 0.2 || r.cool > 0 || e > G.far) continue;
    if (r.clip <= 0) { r.clip = G.clip; r.cool = G.reload * 1.2; if (r.gun !== 'pistol' && R() < 0.3) { r.gun = 'pistol'; r.clip = 12; r.looked = false; } continue; }
    r.clip--; r.cool = Math.max(G.gap, G.auto ? 0.12 : 0.34) / K.rate * (0.8 + R() * 0.5); if (G.auto && R() < 0.2) r.cool += 0.45; const run = T && aim === T ? Math.min(1, (r.lastT?.i === T.i ? Math.hypot(T.x - r.lastT.x, T.z - r.lastT.z) / Math.max(0.05, g.time - r.lastT.t) : 0) / 4) : 0; if (T) r.lastT = { i: T.i, x: T.x, z: T.z, t: g.time };
    const far = Math.max(0.25, 1 - Math.max(0, e - 5) / (r.gun === 'shotgun' ? 16 : 34)), hit = R() < (aim === z ? K.zed : K.aim * far * (1 - 0.35 * run)), side = hit ? 0 : (R() < 0.5 ? -1 : 1) * (0.45 + R() * 0.7), end = [aim.x + Math.cos(yaw) * side, (aim.y || 0) + (hit ? 1.2 : 0.7 + R() * 1.2), aim.z + Math.sin(yaw) * side];
    if (hit) { const head = R() < (aim === z ? 0.4 : 0.05 + 0.09 * (sim.mode >> 1)); if (aim === z) sim.hits(r.i, sim.acks[r.i] + 1, [[z.id, head ? 0 : 1, (head ? G.head : G.body) * (G.rays > 1 ? 4 : 1)]], yaw); else wound(g, T.i, hurtOf(r.gun, head ? 0 : R() < 0.7 ? 1 : 3, (head ? G.head : G.body) * (G.rays > 1 ? 3.5 : 1)), r.i); }
    const shot = ['f', ORDER.indexOf(r.gun), ...end.map(q => Math.round(q * 20))]; g.hear(SEATS[r.i], shot); g.net?.cast?.(['bf', r.i, ...shot.slice(1)], false);
  }
}
// What the others need to know about them, in the same shape as what a phone tells about itself
export const packRivals = l => l.filter(Boolean).map(r => [r.i, Math.round(r.x * 50), Math.round(r.z * 50), Math.round(r.yaw * 100), Math.round(r.pitch * 100), Math.ceil(r.hp), (r.down ? 1 : 0) | (upAt(r.x, r.z, r.y) ? 32 : 0), ORDER.indexOf(r.gun), r.who]);
export const openRivals = l => l.map(q => ({ i: q[0], x: q[1] / 50, z: q[2] / 50, y: landing(q[1] / 50, q[2] / 50, q[6] & 32), yaw: q[3] / 100, pitch: q[4] / 100, hp: q[5], down: !!(q[6] & 1), gun: ORDER[q[7]] || 'pistol', who: q[8] }));
export const goodRivals = l => Array.isArray(l) && l.length <= 4 && l.every(q => Array.isArray(q) && q.length === 9 && q.every(Number.isFinite) && q[0] >= 0 && q[0] < 4 && Number.isInteger(q[0]));
export function takeOver(list, round, time = 0) { const out = [null, null, null, null]; for (const q of list) out[q.i] = { round, i: q.i, who: q.who, x: q.x, z: q.z, y: q.y, yaw: q.yaw, pitch: q.pitch, hp: q.hp, down: q.down, dead: time + 2, gun: q.gun, clip: GUNS[q.gun].clip, cool: 0, calm: 0, safe: 0, aim: 0, foe: -1, think: 0, side: 1, turn: 0, stuck: 0, want: null, map: null, looked: false, zed: null }; return out; } // somebody else runs them now
export function show(g, list, time) { // puts them in everybody's crew
  const here = new Set(); for (const q of list) { if (q.i === g.slot) continue; const s = SEATS[q.i]; here.add(s); if (g.crew[s] && !g.crew[s].bot) { if (g.net?.links?.has(s)) continue; delete g.crew[s]; } const c = g.newMate(s); c.bot = true; c.who = q.who; const p = { x: q.x, z: q.z, y: q.y, lift: 0, yaw: q.yaw, pitch: q.pitch, hp: q.hp, flags: q.down ? 1 : 0, down: q.down, gun: q.gun }; if (c.tape.push(time, g.now(), p)) c.raw = p; }
  for (const s of SEATS) if (g.crew[s]?.bot && !here.has(s)) delete g.crew[s];
}
