// The zombies' side of things. One phone in the group (the "host") runs this and tells the others what happened.
// If that phone leaves, the next one carries on from the last picture it got, so nothing starts over.
import { GATES, flow, downhill, push, blockedCells, rayWorld, HALF } from './level.js';
import { LOST, KINDS } from './body.js';
import { NADES } from './guns.js';
import { clamp, turnTo, wrapAngle } from './math.js';

export const REST = 0, FIGHT = 1, OVER = 2;       // what the round is doing
export const WALK = 0, BITE = 1, DEAD = 2;        // what a zombie is doing
export const SEATS = ['a', 'b', 'c', 'd'];
const LEGS = LOST[4] | LOST[5], ARMS = LOST[2] | LOST[3];
export const traits = id => { const s = Math.sin(id * 127.1) * 43758.5453, seed = s - Math.floor(s); return { seed, size: 0.95 + (seed * 7 % 1) * 0.13 }; }; // the same on every phone, so it never has to be sent

// What a hit does. Used by the host for real, and by the one who fired to show it right away.
export function applyHit(z, part, hurt) {
  if (z.st === DEAD) return; if (part === 0) { z.lost |= LOST[0]; z.hp = 0; z.st = DEAD; return; }
  if (part === 1) z.hp -= hurt; else { const bit = LOST[part]; if (z.lost & bit) z.hp -= hurt; else if (z.hurt & bit || hurt >= 1.5) { z.lost |= bit; z.hp -= 1; } else { z.hurt |= bit; z.hp -= 0.4 * hurt; } }
  if (z.hp <= 0.01) z.st = DEAD;
}
export const waveSize = (n, crew) => Math.min(40, Math.round((3 + n * 2) * (0.7 + 0.45 * crew)));

export class Sim {
  constructor(level, chance = Math.random) { this.solids = level.solids; this.walk = level.walk; this.blocked = blockedCells(level.walk); this.chance = chance; this.on = {}; this.fields = {}; this.zs = new Map(); this.acks = [0, 0, 0, 0]; this.fresh(1); }
  fresh(round) { this.round = round; this.zs.clear(); this.wave = 0; this.phase = REST; this.timer = 6; this.left = 0; this.kills = [0, 0, 0, 0]; this.nextId ||= 1; }
  say(k, ...v) { this.on[k]?.(...v); }
  spawn() {
    const g = GATES[Math.floor(this.chance() * GATES.length)], id = this.nextId++, fast = this.wave > 2 && this.chance() < Math.min(0.45, (this.wave - 2) * 0.09); if (this.nextId > 9999) this.nextId = 1;
    this.zs.set(id, { id, kind: Math.floor(this.chance() * KINDS.length), x: g[0] + (this.chance() - 0.5) * 4, z: g[1] + (this.chance() - 0.5) * 4, yaw: Math.atan2(g[2] - g[0], g[1] - g[3]), hp: fast ? 3 : 4, hurt: 0, lost: 0, st: WALK, at: 0, hd: 0, sp: fast ? 2.5 + this.chance() * 0.4 : 0.95 + this.chance() * 0.55 + Math.min(0.5, this.wave * 0.06), stun: 0, gone: 0 });
  }
  // players: four places, each { x, z, down } or null
  step(dt, players) {
    dt = Math.min(dt, 0.1); const up = players.filter(p => p && !p.down), all = players.filter(Boolean); this.timer -= dt;
    if (this.phase === OVER) { if (this.timer <= 0) { this.fresh(this.round + 1); this.say('round'); } }
    else if (all.length && !up.length) { this.phase = OVER; this.timer = 7; this.say('over'); }
    else if (this.phase === REST) { if (this.timer <= 0) { this.wave++; this.phase = FIGHT; this.left = waveSize(this.wave, all.length); this.timer = 0; this.say('wave', this.wave); } }
    else { if (this.left > 0 && this.timer <= 0 && this.living < Math.min(24, 10 + all.length * 4)) { this.spawn(); this.left--; this.timer = 0.45 + this.chance() * 1.1; } if (!this.left && !this.living) { this.phase = REST; this.timer = 9; this.say('clear', this.wave); } }
    this.think = (this.think || 0) - dt; if (this.think <= 0) { this.think = 0.35; players.forEach((p, i) => { if (p && !p.down) this.fields[i] = flow(this.blocked, clamp(p.x, -HALF + 1, HALF - 1), clamp(p.z, -HALF + 1, HALF - 1), this.fields[i]); else delete this.fields[i]; }); }
    const list = [...this.zs.values()]; for (const z of list) {
      if (z.st === DEAD) { z.gone += dt; if (z.gone > 7) this.zs.delete(z.id); continue; }
      let best = -1, bd = 1e9; players.forEach((p, i) => { if (!p || p.down) return; const d = Math.hypot(p.x - z.x, p.z - z.z) + (i === z.who ? -1.5 : 0); if (d < bd) { bd = d; best = i; } }); z.who = best; z.stun = Math.max(0, z.stun - dt);
      const crawl = !!(z.lost & LEGS); if (best < 0) { z.st = WALK; continue; } const p = players[best], dx = p.x - z.x, dz = p.z - z.z, d = Math.hypot(dx, dz), reach = crawl ? 1.15 : 1.25;
      if (z.st === BITE) { const was = z.at; z.at += dt; z.yaw = turnTo(z.yaw, Math.atan2(dx, -dz), dt * 3); if (was < 0.42 && z.at >= 0.42 && d < reach + 0.35 && this.clear(z, p)) this.say('bite', best, (z.lost & ARMS) === ARMS ? 4 : crawl ? 7 : 11, z.id); if (z.at > 1.15) { z.st = WALK; z.at = 0; } continue; }
      if (d < reach && z.stun <= 0 && this.clear(z, p)) { z.st = BITE; z.at = 0; continue; }
      let v = d < 2.2 && this.clear(z, p) ? [dx / d, dz / d] : this.fields[best] && downhill(this.fields[best], z.x, z.z) || [dx / (d || 1), dz / (d || 1)]; let vx = v[0], vz = v[1];
      for (const q of list) { if (q === z || q.st === DEAD) continue; const ex = z.x - q.x, ez = z.z - q.z, e = ex * ex + ez * ez; if (e < 0.55 && e > 1e-6) { const l = Math.sqrt(e), k = (0.74 - l) * 1.5 / l; vx += ex * k; vz += ez * k; } }
      const l = Math.hypot(vx, vz) || 1, go = z.sp * (crawl ? 0.5 : 1) * (z.stun > 0 ? 0.15 : 1); z.yaw = turnTo(z.yaw, Math.atan2(vx, -vz), dt * (crawl ? 2.2 : 4)); const face = Math.max(0.15, Math.cos(wrapAngle(Math.atan2(vx, -vz) - z.yaw))); z.x += vx / l * go * face * dt; z.z += vz / l * go * face * dt; push(this.walk, z, 0.27);
    }
  }
  clear(a, b) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); return d < 0.3 || rayWorld(this.solids, [a.x, 1.0, a.z], [dx / d, 0, dz / d], d) >= d - 0.05; }
  get living() { let n = 0; for (const z of this.zs.values()) if (z.st !== DEAD) n++; return n; }
  // a shot somebody fired. list: [[zombie, part, how much]]
  hits(seat, seq, list, dir) {
    if (seq <= this.acks[seat]) return; this.acks[seat] = seq;
    for (const [id, part, hurt] of list.slice(0, 40)) { const z = this.zs.get(id); if (!z || z.st === DEAD || !(part >= 0 && part < 6) || !(hurt > 0)) continue; applyHit(z, part, Math.min(9, hurt)); z.hd = dir; z.stun = 0.3; if (z.st === DEAD) { z.gone = 0; this.kills[seat]++; } else if (z.st === BITE && hurt >= 1 && z.at < 0.4) { z.st = WALK; z.at = 0; } }
  }
  boom(seat, seq, x, z0) { // a grenade
    if (seq <= this.acks[seat]) return; this.acks[seat] = seq;
    for (const z of this.zs.values()) { if (z.st === DEAD) continue; const dx = z.x - x, dz = z.z - z0, d = Math.hypot(dx, dz); if (d > NADES.wide || d > 0.5 && rayWorld(this.solids, [x, 0.6, z0], [dx / d, 0, dz / d], d) < d - 0.1) continue; z.hd = Math.atan2(dx, -dz); z.stun = 1; const near = 1 - d / NADES.wide; if (near > 0.45) { for (const p of [2, 3, 4, 5]) if (this.chance() < near) z.lost |= LOST[p]; z.hp = 0; z.st = DEAD; } else { applyHit(z, 4 + (this.chance() * 2 | 0), 2); applyHit(z, 1, 1.5); } if (z.st === DEAD) { z.gone = 0; this.kills[seat]++; } }
  }
  // the whole picture as a short list of numbers
  pack() { return [this.round, this.wave, this.phase, Math.round(this.timer * 10), this.left, this.acks, this.kills, [...this.zs.values()].map(z => [z.id, z.kind, Math.round(z.x * 50), Math.round(z.z * 50), Math.round(wrapAngle(z.yaw) * 50), Math.round(z.hp * 5), z.st, Math.round((z.st === DEAD ? z.gone : z.at) * 50), z.lost, z.hurt, Math.round(z.hd * 20), Math.round(z.sp * 20)])]; }
  load(a) { const s = unpackSnap(a); this.round = s.round; this.wave = s.wave; this.phase = s.phase; this.timer = s.timer; this.left = s.left; this.acks = s.acks.slice(); this.kills = s.kills.slice(); this.zs.clear(); for (const z of s.zs) { this.zs.set(z.id, { ...z, at: z.st === BITE ? z.at : 0, gone: z.st === DEAD ? z.at : 0, stun: 0 }); this.nextId = Math.max(this.nextId, z.id + 1); } }
}
export function unpackSnap(a) { return { round: a[0], wave: a[1], phase: a[2], timer: a[3] / 10, left: a[4], acks: a[5], kills: a[6], zs: a[7].map(q => ({ id: q[0], kind: clamp(q[1] | 0, 0, KINDS.length - 1), x: q[2] / 50, z: q[3] / 50, yaw: q[4] / 50, hp: q[5] / 5, st: q[6], at: q[7] / 50, lost: q[8], hurt: q[9], hd: q[10] / 20, sp: q[11] / 20 })) }; }
export const goodSnap = a => Array.isArray(a) && a.length === 8 && [0, 1, 2, 3, 4].every(i => Number.isFinite(a[i])) && [5, 6].every(i => Array.isArray(a[i]) && a[i].length === 4 && a[i].every(Number.isFinite)) && Array.isArray(a[7]) && a[7].length <= 80 && a[7].every(z => Array.isArray(z) && z.length === 12 && z.every(Number.isFinite));
