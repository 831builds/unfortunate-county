// The zombies' side of things. One phone in the group (the "host") runs this and tells the others what happened.
// If that phone leaves, the next one carries on from the last picture it got, so nothing starts over.
import { LEVEL, floorAt, GATES, START, flow, downhill, push, blockedCells, doorCells, cellOf, rayWorld } from './level.js';
import { DOORS, WOOD, LEAF, START_LEAF, boards, crosses, full, shut } from './doors.js';
import { JEEP, SPOTS, place, into, shove } from './jeep.js';
import { RIGS, BARRELS, JEEPS } from './boom.js';
import { LOST, KINDS } from './body.js';
import { NADES } from './guns.js';
import { clamp, turnTo, wrapAngle } from './math.js';

export const REST = 0, FIGHT = 1, OVER = 2;       // what the round is doing
export const WALK = 0, BITE = 1, DEAD = 2;        // what a zombie is doing
export const SEATS = ['a', 'b', 'c', 'd'], LOSTAT = 62; // left this far behind, a zombie takes a shortcut: it turns up at a gap closer to you
const LEGS = LOST[4] | LOST[5], ARMS = LOST[2] | LOST[3];
export const traits = id => { const s = Math.sin(id * 127.1) * 43758.5453, seed = s - Math.floor(s); return { seed, size: 0.95 + (seed * 7 % 1) * 0.13 }; }; // the same on every phone, so it never has to be sent

// What a hit does. Used by the host for real, and by the one who fired to show it right away. `hurt` comes from the table in guns.js.
// The head and each arm and leg take their own damage (z.d). The visible marks are bits in z.hurt, and BIG means the last blow was a big one.
export const HEAD = 12, BODY = 20, LIMB = 8, QUICK = { head: 10, body: 14 }, BIG = 64;
export const sound = fast => ({ hp: fast ? QUICK.body : BODY, top: fast ? QUICK.head : HEAD, d: [0, 0, 0, 0, 0, 0], hurt: 0, lost: 0 }); // one that nobody has shot yet
export function applyHit(z, part, hurt) {
  if (z.st === DEAD) return; if (hurt >= 14) z.hurt |= BIG; else z.hurt &= ~BIG;
  if (part === 1) z.hp -= hurt; else if (part === 0) { z.hurt |= 1; z.d[0] += hurt; z.hp -= hurt * 0.4; if (z.d[0] >= z.top - 0.01) { z.lost |= LOST[0]; z.hp = 0; } }
  else { const bit = LOST[part]; if (z.lost & bit) z.hp -= hurt * 0.5; else { z.hurt |= bit; z.d[part] += hurt; z.hp -= Math.min(hurt, LIMB) * 0.4; if (z.d[part] >= LIMB - 0.01) { z.lost |= bit; z.hp -= 3; } } }
  if (z.hp <= 0.01) z.st = DEAD;
}
const STEPS = 15; const packD = z => z.d.reduce((n, v, i) => i === 1 ? n : n * 16 + Math.min(STEPS, Math.round(v / (i ? LIMB : HEAD) * STEPS)), 0), openD = n => { const d = [0, 0, 0, 0, 0, 0]; for (const i of [5, 4, 3, 2, 0]) { d[i] = n % 16 / STEPS * (i ? LIMB : HEAD); n = Math.floor(n / 16); } return d; };
// On the street every third wave is a horde: a siren first, then time to find a house and board it up, then everybody at once
export const horde = n => !!LEVEL.HORDE && n > 0 && n % LEVEL.HORDE === 0, READY = 45, AFTER = 30;
export const hordeSize = (n, crew) => Math.min(60, Math.round(waveSize(n, crew) * 1.35) + 4);
const CROWD = 2; // this many at one door is enough
export const waveSize = (n, crew) => Math.min(40, Math.round((3 + n * 2) * (0.7 + 0.45 * crew)));

export class Sim {
  constructor(level, chance = Math.random) { this.solids = level.solids; this.walk = level.free; this.blocked = blockedCells(level.free.filter(b => b.door === undefined)); this.doorAt = doorCells(DOORS.map(shut)); this.chance = chance; this.on = {}; this.fields = {}; this.zs = new Map(); this.acks = [0, 0, 0, 0]; this.kills = [0, 0, 0, 0]; this.owners = [0, 0, 0, 0]; this.away = []; this.absent = [0, 0, 0, 0]; this.turn = 0; this.fresh(1); }
  fresh(round) { this.round = round; this.seed = 1 + Math.floor(this.chance() * 9e5); /* what decides where the loot is */ this.zs.clear(); this.wave = 0; this.phase = REST; this.timer = LEVEL.FIRST || 6; this.left = 0; this.blown = 0; this.fuses = []; this.doors = DOORS.map(() => 0); this.leaf = DOORS.map(START_LEAF); this.park(); this.nextId ||= 1; }
  park() { this.car = { ...JEEP.park, v: 0, steer: 0, hurt: 0, seats: [0, 0, 0, 0] }; } // seats: who sits where, counted from 1
  where(r) { return r.kind === 'jeep' ? this.car : r; }
  // Kills belong to a person, not to a seat: they last through new rounds, and wait for you when you drop out. keys: who sits where, or null
  seats(keys) { keys.forEach((k, i) => { const was = this.owners[i]; if (!k || was === k) return; if (was) { this.away = this.away.filter(q => q[0] !== was); if (this.kills[i]) this.away.push([was, this.kills[i]]); if (this.away.length > 12) this.away.shift(); } const seat = this.owners.indexOf(k); if (seat >= 0) { this.away.push([k, this.kills[seat]]); this.owners[seat] = this.kills[seat] = 0; } /* came back in another chair */ const mine = this.away.find(q => q[0] === k); this.away = this.away.filter(q => q[0] !== k); this.kills[i] = mine ? mine[1] : was ? 0 : this.kills[i]; this.owners[i] = k; if (was) this.acks[i] = 0; }); }
  say(k, ...v) { this.on[k]?.(...v); }
  rest() { return horde(this.wave + 1) ? READY : horde(this.wave) ? AFTER : LEVEL.REST || 9; }
  // a horde comes as a crowd, from two sides
  crowdGate() { if (!this.swarm || this.swarm.n-- <= 0) this.swarm = { n: 5 + this.chance() * 5 | 0, g: this.gate() }; return this.swarm.g; }
  gate() { // they come from where you are, but never right next to anybody
    const near = this.targets?.length ? this.targets[Math.floor(this.chance() * this.targets.length)] : { x: START.x, z: START.z }, far = GATES.map(q => [q, Math.hypot(q[0] - near.x, q[1] - near.z)]).filter(q => (this.targets || []).every(p => Math.hypot(q[0][0] - p.x, q[0][1] - p.z) > 17)).sort((a, b) => a[1] - b[1]); return [near, (far[Math.floor(this.chance() * Math.min(5, far.length))] || [GATES[0]])[0]];
  }
  spawn() {
    const big = horde(this.wave), [near, g] = big ? this.crowdGate() : this.gate(), wide = big ? 7 : 4;
    const id = this.nextId++, run = big && this.chance() < 0.35, fast = run || this.wave > 2 && this.chance() < (big ? 0.5 : Math.min(0.45, (this.wave - 2) * 0.09)); /* in a horde, a third of them outrun you unless you sprint */ if (this.nextId > 9999) this.nextId = 1;
    this.zs.set(id, { id, kind: Math.floor(this.chance() * KINDS.length), x: g[0] + (this.chance() - 0.5) * wide, z: g[1] + (this.chance() - 0.5) * wide, yaw: Math.atan2(near.x - g[0], g[1] - near.z), ...sound(fast), st: WALK, at: 0, hd: 0, sp: run ? 3.6 + this.chance() * 0.3 : fast ? 2.5 + this.chance() * 0.4 : 0.95 + this.chance() * 0.55 + Math.min(0.5, this.wave * 0.06), stun: 0, gone: 0 });
  }
  // players: four places, each { x, z, down } or null
  step(dt, players) {
    dt = Math.min(dt, 0.1); const up = players.filter(p => p && !p.down), all = players.filter(Boolean); this.timer -= dt; this.targets = up; this.ride(dt, players);
    for (const f of this.fuses) f.t -= dt; for (const f of this.fuses.filter(q => q.t <= 0)) this.detonate(f.id, f.seat); this.fuses = this.fuses.filter(f => f.t > 0);
    if (this.phase === OVER) { if (this.timer <= 0) { this.fresh(this.round + 1); this.say('round'); } }
    else if (all.length && !up.length) { this.phase = OVER; this.timer = 7; this.say('over'); }
    else if (this.phase === REST) { if (this.timer <= 0) { this.wave++; this.phase = FIGHT; if (this.wave % 3 === 1 && this.wave > 1) this.blown &= ~BARRELS; /* fresh barrels. Nobody asks who brings them */ if (this.blown & JEEPS) { this.blown &= ~JEEPS; this.park(); } /* and a new car */ this.left = (horde(this.wave) ? hordeSize : waveSize)(this.wave, all.length); this.swarm = null; this.timer = 0; this.say('wave', this.wave); } }
    else { if (this.left > 0 && this.timer <= 0 && this.living < Math.min(24, (horde(this.wave) ? 16 : 10) + all.length * 4)) { this.spawn(); this.left--; this.timer = (0.45 + this.chance() * 1.1) * (horde(this.wave) ? 0.35 : 1); } if (!this.left && !this.living) { this.phase = REST; this.timer = this.rest(); this.say('clear', this.wave); } }
    this.think = (this.think || 0) - dt; if (this.think <= 0) { this.think = 0.09; const i = this.turn = (this.turn + 1) % 4, p = players[i], at = this.crowds(), closed = this.doors.map((v, i) => { const c = v ? 2 : this.leaf[i] ? 1 : 0; return c && at[i] >= CROWD ? c + 1 : c; }); /* a door with a crowd in front costs more, so the rest look for another way in */ players.forEach((q, k) => { if (!q || q.down) delete this.fields[k]; else if (k === i || !this.fields[k]) this.fields[k] = flow(this.blocked, q.x, q.z, this.fields[k], this.doorAt, closed); }); } // one player's map at a time, so no frame gets all the work
    const list = [...this.zs.values()]; for (const z of list) {
      if (z.st === DEAD) { z.gone += dt; if (z.gone > 7) this.zs.delete(z.id); continue; }
      let best = -1, bd = 1e9; players.forEach((p, i) => { if (!p || p.down) return; const d = Math.hypot(p.x - z.x, p.z - z.z) + (i === z.who ? -1.5 : 0); if (d < bd) { bd = d; best = i; } }); z.who = best; if (best >= 0 && (bd > LOSTAT || bd > 40 && this.fields[best]?.[cellOf(z.x, z.z)] === 65535)) { const [, g] = this.gate(); if (Math.hypot(g[0] - players[best].x, g[1] - players[best].z) < bd - 15) { z.x = g[0] + this.chance() - 0.5; z.z = g[1] + this.chance() - 0.5; z.st = WALK; z.at = z.door = 0; } } z.stun = Math.max(0, z.stun - dt);
      const crawl = !!(z.lost & LEGS); if (best < 0) { z.st = WALK; continue; } const p = players[best], dx = p.x - z.x, dz = p.z - z.z, d = Math.hypot(dx, dz), reach = crawl ? 1.15 : 1.25;
      if (z.st === BITE && z.door) { const was = z.at, D = DOORS[z.door - 1]; z.at += dt; z.yaw = turnTo(z.yaw, D.ax === 'x' ? (z.z > D.at ? 0 : Math.PI) : z.x > D.at ? -Math.PI / 2 : Math.PI / 2, dt * 5); if (was < 0.42 && z.at >= 0.42) { if (this.doors[D.id] > 0) this.doors[D.id]--; else if (this.leaf[D.id] > 0) this.leaf[D.id]--; } if (z.at > 1.15 && this.stuck(D.id) && d < 14 && this.chance() < 0.85) z.at = 0; /* stays at it */ if (z.at > 1.15 || !this.stuck(D.id)) { z.st = WALK; z.at = 0; z.door = 0; } continue; }
      if (z.st === BITE) { const was = z.at; z.at += dt; z.yaw = turnTo(z.yaw, Math.atan2(dx, -dz), dt * 3); if (was < 0.42 && z.at >= 0.42 && d < reach + 0.35 && this.clear(z, p)) this.say('bite', best, (z.lost & ARMS) === ARMS ? 4 : crawl ? 7 : 11, z.id); if (z.at > 1.15) { z.st = WALK; z.at = 0; } continue; }
      if (d < reach && z.stun <= 0 && this.clear(z, p)) { z.st = BITE; z.at = 0; continue; }
      let v = d < 2.2 && this.clear(z, p) ? [dx / d, dz / d] : this.fields[best] && downhill(this.fields[best], z.x, z.z) || [dx / (d || 1), dz / (d || 1)]; let vx = v[0], vz = v[1]; { const k = this.doorAt[cellOf(z.x + vx * 0.55, z.z + vz * 0.55)]; if (k && this.stuck(k - 1) && z.stun <= 0) { let n = 0; for (const q of list) if (q.door === k && q.st === BITE) n++; if (n > CROWD) { z.yaw = turnTo(z.yaw, Math.atan2(vx, -vz), dt * 4); continue; } /* no room: waits, or finds another way in */ z.st = BITE; z.at = 0; z.door = k; continue; } } // a boarded door: hit it until it gives
      for (const q of list) { if (q === z || q.st === DEAD) continue; const ex = z.x - q.x, ez = z.z - q.z, e = ex * ex + ez * ez; if (e < 0.55 && e > 1e-6) { const l = Math.sqrt(e), k = (0.74 - l) * 1.5 / l; vx += ex * k; vz += ez * k; } }
      const l = Math.hypot(vx, vz) || 1, go = z.sp * (DOORS[this.doorAt[cellOf(z.x, z.z)] - 1]?.glass ? 0.4 : 1) * /* climbing takes a while */ (crawl ? 0.5 : 1) * (z.stun > 0 ? 0.15 : 1); z.yaw = turnTo(z.yaw, Math.atan2(vx, -vz), dt * (crawl ? 2.2 : 4)); const face = Math.max(0.15, Math.cos(wrapAngle(Math.atan2(vx, -vz) - z.yaw))); z.x += vx / l * go * face * dt; z.z += vz / l * go * face * dt; push(this.walk, z, 0.27); if (!(this.blown & JEEPS) && Math.abs(this.car.v) < 3) shove(this.car, z, 0.27);
    }
  }
  clear(a, b) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), y = floorAt(a.x, a.z), dy = floorAt(b.x, b.z) - y, l = Math.hypot(d, dy); if (d < 2.5 && Math.abs(dy) > 1.5) return false; /* one of you is upstairs */ if (d < 2.5 && this.pane(a, b)) return false; return d < 0.3 || rayWorld(this.solids, [a.x, y + 1.0, a.z], [dx / l, dy / l, dz / l], l) >= l - 0.05; }
  get living() { let n = 0; for (const z of this.zs.values()) if (z.st !== DEAD) n++; return n; }
  // a shot somebody fired. list: [[zombie, part, how much]]
  hits(seat, seq, list, dir, daze = 0) {
    if (seq <= this.acks[seat]) return; this.acks[seat] = seq;
    for (const [id, part, hurt] of list.slice(0, 40)) { const z = this.zs.get(id); if (!z || z.st === DEAD || !(part >= 0 && part < 6) || !(hurt > 0)) continue; applyHit(z, part, Math.min(60, hurt)); z.hd = dir; z.stun = Math.max(z.stun, Math.max(Math.min(1.5, daze), Math.min(0.4, 0.12 + hurt * 0.03))); if (z.st === DEAD) { z.gone = 0; this.kills[seat]++; } else if (z.st === BITE && hurt >= 3 && z.at < 0.4) { z.st = WALK; z.at = 0; } }
  }
  boom(seat, seq, x, z0) { // a grenade
    if (seq <= this.acks[seat]) return; this.acks[seat] = seq; this.blast(seat, x, z0, NADES.wide, 0.6); this.light(seat, x, z0, 3.4);
  }
  detonate(id, seat) { // a car or a barrel, once
    const r = RIGS[id]; if (!r || this.blown >> id & 1) return false; this.blown |= 1 << id; const { x, z } = this.where(r); if (r.kind === 'jeep') { this.car.v = 0; this.car.seats = [0, 0, 0, 0]; } this.blast(seat, x, z, r.wide, r.kind === 'barrel' ? 1 : 1.5); this.light(seat, x, z, r.wide * 0.85); return true;
  }
  shotAt(id, seat) { if (RIGS[id]?.kind !== 'jeep') return this.detonate(id, seat); if (this.blown >> id & 1) return false; return ++this.car.hurt >= JEEP.hits ? this.detonate(id, seat) : false; } // the one you drive takes a few

  // --- doors: seat puts one more board up, or takes them all down. The answer is how many pieces of wood go back
  board(id, seat) { const d = DOORS[id]; if (!d) return 0; if (this.doors[id] >= full(d)) return 1; if (d.leaf && !this.leaf[id]) this.leaf[id] = LEAF; this.doors[id] = Math.min(full(d), this.doors[id] + WOOD.hits); return 0; }
  crowds() { const at = DOORS.map(() => 0); for (const z of this.zs.values()) if (z.st === BITE && z.door) at[z.door - 1]++; return at; } // how many are busy at each door
  stuck(id) { return this.doors[id] + this.leaf[id] > 0; } // boarded, shut, or behind glass
  swing(id) { if (DOORS[id]?.leaf && !this.doors[id]) this.leaf[id] = this.leaf[id] ? 0 : LEAF; }
  smash(id) { if (DOORS[id]?.glass) this.leaf[id] = 0; }
  pane(a, b) { return DOORS.some(d => d.glass && this.leaf[d.id] && Math.abs(floorAt(a.x, a.z) - d.y) < 1.5 && Math.abs(d.x - a.x) + Math.abs(d.z - a.z) < 5 && crosses(d, a.x, a.z, b.x, b.z) >= 0); } // whole glass between two spots
  unboard(id) { const n = boards(this.doors[id] || 0); if (n) this.doors[id] = 0; return n; }

  // --- the car: who sits in it, and who shouldn't have been standing there
  getIn(seat, at) { const c = this.car; if (this.blown & JEEPS || c.seats.includes(seat + 1) || at && Math.hypot(at.x - c.x, at.z - c.z) > 4.5) return; const k = c.seats.indexOf(0); if (k >= 0) c.seats[k] = seat + 1; }
  getOut(seat) { const s = this.car.seats, k = s.indexOf(seat + 1); if (k < 0) return; s[k] = 0; if (!k) { const n = s.findIndex((v, i) => i && v); if (n > 0) { s[0] = s[n]; s[n] = 0; } } } // the wheel goes to the next one in the car, so it's never left without a driver
  ride(dt, players) {
    const c = this.car; players.forEach((p, i) => { this.absent[i] = p ? 0 : this.absent[i] + dt; if (this.absent[i] > 2.5 || p?.down) this.getOut(i); }); if (!c.seats[0]) c.v = 0; if (Math.abs(c.v) < 2.2 || this.blown & JEEPS) return;
    for (const z of this.zs.values()) { if (z.st === DEAD) continue; const [x, y] = into(c, z.x, z.z); if (Math.abs(x) > JEEP.wide + 0.3 || Math.abs(y) > JEEP.long + 0.35) continue; const dir = c.v > 0 ? c.yaw : c.yaw + Math.PI; z.hd = wrapAngle(dir + clamp(x, -1, 1) * 0.7); z.door = 0; if (Math.abs(c.v) >= JEEP.kill) { for (const p of [2, 3, 4, 5]) if (this.chance() < 0.4) z.lost |= LOST[p]; if (this.chance() < 0.3) z.lost |= LOST[0]; z.hurt |= BIG; z.hp = 0; z.st = DEAD; z.gone = 0; this.kills[Math.max(0, c.seats[0] - 1)]++; } else if (z.stun < 0.5) { applyHit(z, 4 + (this.chance() * 2 | 0), 6); z.stun = 1; if (z.st === DEAD) { z.gone = 0; this.kills[Math.max(0, c.seats[0] - 1)]++; } } const q = place(c, Math.sign(x || 1) * (JEEP.wide + 0.45), y); if (z.st !== DEAD) { z.x = q[0]; z.z = q[1]; push(this.walk, z, 0.27); } }
  }
  light(seat, x, z, reach) { for (const r of RIGS) { const w = this.where(r), d = Math.hypot(w.x - x, w.z - z); if (d < reach + (r.kind !== 'barrel' ? 1.2 : 0) && !(this.blown >> r.id & 1) && !this.fuses.some(f => f.id === r.id)) this.fuses.push({ id: r.id, seat, t: 0.1 + d * 0.05 }); } }
  blast(seat, x, z0, wide, y) {
    for (const d of DOORS) if (d.glass && Math.hypot(d.x - x, d.z - z0) < wide * 1.4) this.leaf[d.id] = 0;
    for (const z of this.zs.values()) { if (z.st === DEAD) continue; const dx = z.x - x, dz = z.z - z0, d = Math.hypot(dx, dz); if (d > wide || d > 0.5 && rayWorld(this.solids, [x, y, z0], [dx / d, 0, dz / d], d) < d - 0.1) continue; z.hd = Math.atan2(dx, -dz); z.stun = 1; const near = 1 - d / wide; if (near > 0.45) { for (const p of [0, 2, 3, 4, 5]) if (this.chance() < (p ? near : near * 0.6)) z.lost |= LOST[p]; z.hurt |= BIG; z.hp = 0; z.st = DEAD; } else { applyHit(z, 4 + (this.chance() * 2 | 0), 9); applyHit(z, 1, 8); } if (z.st === DEAD) { z.gone = 0; this.kills[seat]++; } }
  }
  // the whole picture as a short list of numbers
  pack() { return [this.round, this.wave, this.phase, Math.round(this.timer * 10), this.left, this.acks, this.kills, [...this.zs.values()].map(z => [z.id, z.kind, Math.round(z.x * 50), Math.round(z.z * 50), Math.round(wrapAngle(z.yaw) * 50), Math.round(z.hp * 5), z.st, Math.round((z.st === DEAD ? z.gone : z.at) * 50), z.lost, z.hurt, Math.round(z.hd * 20), Math.round(z.sp * 20), packD(z), z.top]), this.blown, this.owners, this.away, packDoors(this.doors, this.leaf), [Math.round(this.car.x * 50), Math.round(this.car.z * 50), Math.round(this.car.yaw * 100), Math.round(this.car.v * 20), this.car.hurt, ...this.car.seats], this.seed]; }
  load(a) { const s = unpackSnap(a); this.seed = s.seed; this.round = s.round; this.wave = s.wave; this.phase = s.phase; this.timer = s.timer; this.left = s.left; this.acks = s.acks.slice(); this.kills = s.kills.slice(); this.blown = s.blown; this.owners = s.owners.slice(); this.away = s.away.map(q => q.slice()); this.fuses = []; this.doors = s.doors.slice(); this.leaf = s.leaf.slice(); this.car = { ...s.car, steer: 0, seats: s.car.seats.slice() }; this.zs.clear(); for (const z of s.zs) { this.zs.set(z.id, { ...z, at: z.st === BITE ? z.at : 0, gone: z.st === DEAD ? z.at : 0, stun: 0 }); this.nextId = Math.max(this.nextId, z.id + 1); } }
}
// only the doors and windows that aren't the way they started: which one, blows left on the door itself, and on its boards
const packDoors = (hp, leaf) => hp.flatMap((v, i) => v || leaf[i] !== START_LEAF(DOORS[i]) ? [i * 1000 + leaf[i] * 100 + v] : []);
function openDoors(l) { const doors = DOORS.map(() => 0), leaf = DOORS.map(START_LEAF); for (const v of l) { const i = v / 1000 | 0; doors[i] = v % 100; leaf[i] = (v / 100 | 0) % 10; } return { doors, leaf }; }
export function unpackSnap(a) { return { round: a[0], wave: a[1], phase: a[2], timer: a[3] / 10, left: a[4], acks: a[5], kills: a[6], zs: a[7].map(q => ({ id: q[0], kind: clamp(q[1] | 0, 0, KINDS.length - 1), x: q[2] / 50, z: q[3] / 50, yaw: q[4] / 50, hp: q[5] / 5, st: q[6], at: q[7] / 50, lost: q[8], hurt: q[9], hd: q[10] / 20, sp: q[11] / 20, d: openD(q[12]), top: q[13] })), blown: a[8], owners: a[9], away: a[10], ...openDoors(a[11]), car: { x: a[12][0] / 50, z: a[12][1] / 50, yaw: a[12][2] / 100, v: a[12][3] / 20, hurt: a[12][4], seats: a[12].slice(5) }, seed: a[13] }; }
export const goodSnap = a => Array.isArray(a) && a.length === 14 && Number.isFinite(a[13]) && Array.isArray(a[11]) && a[11].length <= DOORS.length && a[11].every(v => Number.isInteger(v) && v >= 0 && v < DOORS.length * 1000) && Array.isArray(a[12]) && a[12].length === 9 && a[12].every(Number.isFinite) && Number.isFinite(a[8]) && Array.isArray(a[9]) && a[9].length === 4 && Array.isArray(a[10]) && a[10].length <= 12 && a[10].every(q => Array.isArray(q) && q.length === 2 && Number.isFinite(q[1])) && [0, 1, 2, 3, 4].every(i => Number.isFinite(a[i])) && [5, 6].every(i => Array.isArray(a[i]) && a[i].length === 4 && a[i].every(Number.isFinite)) && Array.isArray(a[7]) && a[7].length <= 80 && a[7].every(z => Array.isArray(z) && z.length === 14 && z.every(Number.isFinite));
