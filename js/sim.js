// The zombies' side of things. One phone in the group (the "host") runs this and tells the others what happened.
// If that phone leaves, the next one carries on from the last picture it got, so nothing starts over.
import { LEVEL, floorAt, homes, GATES, START, flow, downhill, push, blockedCells, doorCells, cellOf, cells, rayWorld } from './level.js';
import { DOORS, WOOD, LEAF, START_LEAF, boards, crosses, full, shut } from './doors.js';
import { BUS, ROLL, STOP, END, NONE, CRY, PACK, COME, IN, LOST_, HURT, MID, facing, gate, boxOf, side, shove as nudge, stopsOf } from './bus.js';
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
// On the street the bus sets the pace: every stop is a wave. crew: how many of you, trip: how often the bus has made it before
export const swarm = (n, crew, trip = 0) => Math.min(60, Math.round((5 + n * 3) * (0.7 + 0.45 * crew) * (1 + 0.3 * trip)));
const GREED = 4; // no more than this many bother with the bus at once
const CROWD = 2; // this many at one door is enough
export const waveSize = (n, crew) => Math.min(40, Math.round((3 + n * 2) * (0.7 + 0.45 * crew)));

const inside = (r, p) => !!r && p.x > r.x0 - 0.3 && p.x < r.x1 + 0.3 && p.z > r.z0 - 0.3 && p.z < r.z1 + 0.3;
export class Sim {
  constructor(level, chance = Math.random) { this.solids = level.solids; this.walk = level.free; this.blocked = blockedCells(level.free.filter(b => b.door === undefined)); this.doorAt = doorCells(DOORS.map(shut)); this.chance = chance; this.on = {}; this.fields = {}; this.zs = new Map(); this.acks = [0, 0, 0, 0]; this.kills = [0, 0, 0, 0]; this.owners = [0, 0, 0, 0]; this.away = []; this.absent = [0, 0, 0, 0]; this.turn = 0; this.fresh(1); }
  fresh(round) { this.round = round; this.seed = 1 + Math.floor(this.chance() * 9e5); /* what decides where the loot is */ this.zs.clear(); this.wave = 0; this.phase = REST; this.timer = LEVEL.FIRST || 6; this.left = 0; this.blown = 0; this.fuses = []; this.doors = DOORS.map(() => 0); this.leaf = DOORS.map(START_LEAF); this.park(); this.nextId ||= 1; const b = this.bus;
    this.bus = LEVEL.BUS ? { z: LEVEL.BUS.from, hp: BUS.hits, st: ROLL, n: 0, saved: 0, lost: 0, trip: b ? b.won ? b.trip + 1 : b.trip : 0, won: 0, t: 0, v: 0, wait: 0 } : null; this.soul = LEVEL.BUS ? { st: NONE, x: 0, z: 0, yaw: 0, hp: BUS.soul, t: 0, who: -1, home: 0 } : null; this.angry = false; this.rode = null; }
  park() { this.car = { ...JEEP.park, v: 0, steer: 0, hurt: 0, seats: [0, 0, 0, 0] }; } // seats: who sits where, counted from 1
  where(r) { return r.kind === 'jeep' ? this.car : r; }
  // Kills belong to a person, not to a seat: they last through new rounds, and wait for you when you drop out. keys: who sits where, or null
  seats(keys) { keys.forEach((k, i) => { const was = this.owners[i]; if (!k || was === k) return; if (was) { this.away = this.away.filter(q => q[0] !== was); if (this.kills[i]) this.away.push([was, this.kills[i]]); if (this.away.length > 12) this.away.shift(); } const seat = this.owners.indexOf(k); if (seat >= 0) { this.away.push([k, this.kills[seat]]); this.owners[seat] = this.kills[seat] = 0; } /* came back in another chair */ const mine = this.away.find(q => q[0] === k); this.away = this.away.filter(q => q[0] !== k); this.kills[i] = mine ? mine[1] : was ? 0 : this.kills[i]; this.owners[i] = k; if (was) this.acks[i] = 0; }); }
  say(k, ...v) { this.on[k]?.(...v); }
  // they come as a crowd, from two sides
  crowdGate() { if (!this.swarm || this.swarm.n-- <= 0) this.swarm = { n: 5 + this.chance() * 5 | 0, g: this.gate() }; return this.swarm.g; }
  gate() { // they come from where you are, but never right next to anybody
    const near = this.targets?.length ? this.targets[Math.floor(this.chance() * this.targets.length)] : { x: START.x, z: START.z }, far = GATES.map(q => [q, Math.hypot(q[0] - near.x, q[1] - near.z)]).filter(q => (this.targets || []).every(p => Math.hypot(q[0][0] - p.x, q[0][1] - p.z) > 17)).sort((a, b) => a[1] - b[1]); return [near, (far[Math.floor(this.chance() * Math.min(5, far.length))] || [GATES[0]])[0]];
  }
  spawn() {
    const big = this.angry, [near, g] = big ? this.crowdGate() : this.gate(), wide = big ? 7 : 4;
    const id = this.nextId++, run = big && this.chance() < Math.min(0.33, this.wave * 0.07), fast = run || this.wave > 2 && this.chance() < Math.min(0.45, (this.wave - 2) * (big ? 0.12 : 0.09)); /* on the later stops, some of them outrun you unless you sprint */ if (this.nextId > 9999) this.nextId = 1;
    this.zs.set(id, { id, kind: Math.floor(this.chance() * KINDS.length), x: g[0] + (this.chance() - 0.5) * wide, z: g[1] + (this.chance() - 0.5) * wide, yaw: Math.atan2(near.x - g[0], g[1] - near.z), ...sound(fast), st: WALK, at: 0, hd: 0, sp: run ? 3.6 + this.chance() * 0.3 : fast ? 2.5 + this.chance() * 0.4 : 0.95 + this.chance() * 0.55 + Math.min(0.5, this.wave * 0.06), stun: 0, gone: 0 });
  }
  // players: four places, each { x, z, down } or null
  step(dt, players) {
    dt = Math.min(dt, 0.1); const up = players.filter(p => p && !p.down), all = players.filter(Boolean); this.timer -= dt; this.targets = up; this.ride(dt, players); this.pave(); if (this.bus) this.tour(dt, players, up, all);
    for (const f of this.fuses) f.t -= dt; for (const f of this.fuses.filter(q => q.t <= 0)) this.detonate(f.id, f.seat); this.fuses = this.fuses.filter(f => f.t > 0);
    if (this.phase === OVER) { if (this.timer <= 0) { this.fresh(this.round + 1); this.say('round'); } }
    else if (all.length && !up.length) { this.phase = OVER; this.timer = 7; this.say('over'); }
    else if (this.bus) { if (this.left > 0 && (this.gap = (this.gap || 0) - dt) <= 0 && this.living < Math.min(24, (this.angry ? 14 : 2) + all.length * (this.angry ? 5 : 1))) { this.spawn(); this.left--; this.gap = this.bus.st === END ? BUS.hold * 0.75 / swarm(this.bus.n - 1, all.length, this.bus.trip) * (0.5 + this.chance()) /* a stream of them, not one big wall */ : this.angry ? 0.2 + this.chance() * 0.5 : 5 + this.chance() * 4; } }
    else if (this.phase === REST) { if (this.timer <= 0) { this.wave++; this.phase = FIGHT; if (this.wave % 3 === 1 && this.wave > 1) this.blown &= ~BARRELS; /* fresh barrels. Nobody asks who brings them */ if (this.blown & JEEPS) { this.blown &= ~JEEPS; this.park(); } /* and a new car */ this.left = waveSize(this.wave, all.length); this.timer = 0; this.say('wave', this.wave); } }
    else { if (this.left > 0 && this.timer <= 0 && this.living < Math.min(24, 10 + all.length * 4)) { this.spawn(); this.left--; this.timer = 0.45 + this.chance() * 1.1; } if (!this.left && !this.living) { this.phase = REST; this.timer = 9; this.say('clear', this.wave); } }
    this.think = (this.think || 0) - dt; if (this.think <= 0) { this.think = 0.09; const i = this.turn = (this.turn + 1) % 4, p = players[i], at = this.crowds(), closed = this.doors.map((v, i) => { const c = v ? 2 : this.leaf[i] ? 1 : 0; return c && at[i] >= CROWD ? c + 1 : c; }); /* a door with a crowd in front costs more, so the rest look for another way in */ players.forEach((q, k) => { if (!q || q.down) delete this.fields[k]; else if (k === i || !this.fields[k]) this.fields[k] = flow(this.blocked, q.x, q.z, this.fields[k], this.doorAt, closed); }); } // one player's map at a time, so no frame gets all the work
    const list = [...this.zs.values()], S = this.soul, B = this.bus, helps = S && [CRY, PACK, COME].includes(S.st) ? players.map(p => p && inside(homes()[S.home]?.room, p)) : []; const last = B?.st === END; let greedy = 0; for (const z of list) if (z.st !== DEAD && z.on === 5) greedy++; for (const z of list) {
      if (z.st === DEAD) { z.gone += dt; if (z.gone > 7) this.zs.delete(z.id); continue; }
      let best = -1, bd = 1e9; players.forEach((p, i) => { if (!p || p.down) return; let d = Math.hypot(p.x - z.x, p.z - z.z); if (helps[i]) d -= 60; else if (d < 5) d -= 70; /* right in front of them */ if (i === z.who) d -= 1.5; if (d < bd) { bd = d; best = i; } }); /* whoever is in the house with them comes first */ if (best >= 0) bd = Math.hypot(players[best].x - z.x, players[best].z - z.z); z.who = best; if (best >= 0 && (bd > LOSTAT || bd > 40 && this.fields[best]?.[cellOf(z.x, z.z)] === 65535)) { const [, g] = this.gate(); if (Math.hypot(g[0] - players[best].x, g[1] - players[best].z) < bd - 15) { z.x = g[0] + this.chance() - 0.5; z.z = g[1] + this.chance() - 0.5; z.st = WALK; z.at = z.door = 0; } } z.stun = Math.max(0, z.stun - dt);
      const crawl = !!(z.lost & LEGS); if (best < 0) { z.st = WALK; continue; } let p = players[best], on = 0; if (B && !z.door) { if (z.st === BITE && z.on) { on = z.on; p = on === 4 ? S : side(B, z.x, z.z); } else if (S && (S.st === PACK || S.st === COME) && Math.hypot(S.x - z.x, S.z - z.z) < Math.min(5, bd - 0.4) && this.clear(z, S)) { on = 4; p = S; } /* the one you're saving, when they're the closest */ else if (B.hp > 0 && bd > (last ? 4 : 9) && (z.on === 5 || greedy < (last ? 3 + all.length : GREED))) { const q = side(B, z.x, z.z); if (q.d < (last ? 14 : 4.5) && (q.d < 4.5 || this.clear(z, q))) { if (z.on !== 5) greedy++; on = 5; p = q; } } /* the bus, only if it's right there and none of you is. At the end of the road, more of them */ } z.on = on; const dx = p.x - z.x, dz = p.z - z.z, d = Math.hypot(dx, dz), reach = crawl ? 1.15 : 1.25;
      if (z.st === BITE && z.door) { const was = z.at, D = DOORS[z.door - 1]; z.at += dt; z.yaw = turnTo(z.yaw, D.ax === 'x' ? (z.z > D.at ? 0 : Math.PI) : z.x > D.at ? -Math.PI / 2 : Math.PI / 2, dt * 5); if (was < 0.42 && z.at >= 0.42) { if (this.doors[D.id] > 0) this.doors[D.id]--; else if (this.leaf[D.id] > 0) this.leaf[D.id]--; } if (z.at > 1.15 && this.stuck(D.id) && d < 14 && this.chance() < 0.85) z.at = 0; /* stays at it */ if (z.at > 1.15 || !this.stuck(D.id)) { z.st = WALK; z.at = 0; z.door = 0; } continue; }
      if (z.st === BITE) { const was = z.at; z.at += dt; z.yaw = turnTo(z.yaw, Math.atan2(dx, -dz), dt * 3); if (was < 0.42 && z.at >= 0.42 && d < reach + 0.35 && (on === 5 || this.clear(z, p))) { const hurt = (z.lost & ARMS) === ARMS ? 4 : crawl ? 7 : 11; if (on === 5) this.dent(1); else if (on === 4) this.maul(hurt); else this.say('bite', best, hurt, z.id); } if (z.at > 1.15) { z.st = WALK; z.at = 0; } continue; }
      if (d < reach && z.stun <= 0 && (on === 5 || this.clear(z, p))) { z.st = BITE; z.at = 0; continue; }
      let v = on || d < 2.2 && this.clear(z, p) ? [dx / d, dz / d] : this.fields[best] && downhill(this.fields[best], z.x, z.z) || [dx / (d || 1), dz / (d || 1)]; let vx = v[0], vz = v[1]; { const k = this.doorAt[cellOf(z.x + vx * 0.55, z.z + vz * 0.55)]; if (k && this.stuck(k - 1) && z.stun <= 0) { let n = 0; for (const q of list) if (q.door === k && q.st === BITE) n++; if (n > CROWD) { z.yaw = turnTo(z.yaw, Math.atan2(vx, -vz), dt * 4); continue; } /* no room: waits, or finds another way in */ z.st = BITE; z.at = 0; z.door = k; continue; } } // a boarded door: hit it until it gives
      for (const q of list) { if (q === z || q.st === DEAD) continue; const ex = z.x - q.x, ez = z.z - q.z, e = ex * ex + ez * ez; if (e < 0.55 && e > 1e-6) { const l = Math.sqrt(e), k = (0.74 - l) * 1.5 / l; vx += ex * k; vz += ez * k; } }
      const l = Math.hypot(vx, vz) || 1, go = z.sp * (DOORS[this.doorAt[cellOf(z.x, z.z)] - 1]?.glass ? 0.4 : 1) * /* climbing takes a while */ (crawl ? 0.5 : 1) * (z.stun > 0 ? 0.15 : 1); z.yaw = turnTo(z.yaw, Math.atan2(vx, -vz), dt * (crawl ? 2.2 : 4)); const face = Math.max(0.15, Math.cos(wrapAngle(Math.atan2(vx, -vz) - z.yaw))); z.x += vx / l * go * face * dt; z.z += vz / l * go * face * dt; push(this.walk, z, 0.27); if (!(this.blown & JEEPS) && Math.abs(this.car.v) < 3) shove(this.car, z, 0.27); if (B) nudge(B, z, 0.27);
    }
  }
  // --- the bus and the one who shouts ---
  tour(dt, players, up, all) {
    const b = this.bus, s = this.soul, L = LEVEL.BUS, H = homes(), size = n => swarm(n, all.length || 1, b.trip); this.stops ||= []; if (this.stops.seed !== this.seed) { this.stops = stopsOf(this.seed, H); this.stops.seed = this.seed; } if (this.phase === OVER) return void (b.v = 0);
    if (b.hp <= 0) { b.v = 0; this.phase = OVER; this.timer = 9; this.say('over'); return; }
    if (b.st === ROLL) { const h = H[this.stops[b.n]], to = h ? Math.max(L.to, Math.min(L.from, h.door.z - MID)) : L.to; if (this.timer > 0) { b.v = 0; return; } /* the driver is still finishing something */ b.wait -= dt; b.v = b.wait > 0 || !up.length ? 0 : BUS.fast; b.z = Math.max(to, b.z - b.v * dt); if (!this.left && !this.angry) this.left = 1;
      if (h && s.st !== CRY && b.z - to < BUS.hear) { this.hide(this.stops[b.n]); this.say('cry'); } if (b.z <= to + 0.01) { b.v = 0; b.st = h ? STOP : END; b.t = h ? 0 : BUS.hold; this.wave = ++b.n; this.phase = FIGHT; this.swarm = null; if (h) this.left = 2; else { this.angry = true; this.left = size(b.n - 1); } } }
    else if (b.st === END) { b.v = 0; b.t -= dt; if (b.t < 20 && this.left < 1 && this.living < 6) this.left = 3; if (b.t <= 0) { b.won = 1; b.t = 0; this.phase = OVER; this.timer = 16; this.angry = false; for (const z of this.zs.values()) if (z.st !== DEAD) { z.hp = 0; z.st = DEAD; z.gone = 0; } } }
    else { b.t += dt; if (s.st === CRY && b.t > 60 && !this.angry) this.rouse(size(b.n)); /* take too long and the whole street has heard them too */ }
    const room = H[s.home]?.room, fit = up.filter(p => inside(room, p)); if (s.st === CRY || s.st === PACK) { const p = up.find(q => Math.hypot(q.x - s.x, q.z - s.z) < 2.6 && this.clear(q, s)); if (p) s.yaw = turnTo(s.yaw, Math.atan2(p.x - s.x, s.z - p.z), dt * 5); if (s.st === CRY && p && b.st === STOP) { s.st = PACK; s.t = BUS.pack; this.rouse(size(b.n)); } if (s.st === PACK && fit.length && (s.t -= dt) <= 0) { s.st = COME; s.t = 0; } }
    else if (s.st === COME) this.follow(dt, players, room);
    else if (s.st === HURT) { const p = up.some(q => Math.hypot(q.x - s.x, q.z - s.z) < 1.8 && this.clear(q, s)); s.help = Math.max(0, (s.help || 0) + (p ? dt : -dt * 0.5)); if (!p) s.t -= dt; if (s.help > 2.6) { s.st = COME; s.hp = 45; s.help = 0; } else if (s.t <= 0) { s.st = LOST_; b.lost++; this.done(2); } }
  }
  pave() { // where the bus or a parked car stands, nobody walks: they go around it
    const b = this.bus, c = this.car, P = this.paved ||= { z: 1e9, x: 1e9, y: 1e9, a: 0, cells: [] }, car = !(this.blown & JEEPS) && !c.seats[0] && Math.abs(c.v) < 0.2, base = this.base ||= this.blocked.slice(); if ((!b || Math.abs(P.z - b.z) < (b.v ? 0.25 : 0.01)) && P.car === car && (!car || Math.hypot(P.x - c.x, P.y - c.z) + Math.abs(wrapAngle(P.a - c.yaw)) < 0.05)) return;
    for (const k of P.cells) this.blocked[k] = base[k]; P.cells = []; const lay = k => { P.cells.push(k); this.blocked[k] = 1; }; if (b) { cells(boxOf(b), 0.02, lay); P.z = b.z; } P.car = car; if (car) { for (let u = -JEEP.wide; u <= JEEP.wide; u += 0.12) for (let w = -JEEP.long; w <= JEEP.long; w += 0.12) lay(cellOf(...place(c, u, w))); P.x = c.x; P.y = c.z; P.a = c.yaw; }
  }
  rouse(n) { this.angry = true; this.left = n; this.swarm = null; this.gap = 2.5; this.say('rouse'); }
  hide(i) { // somebody waits in this house, as far from the front door as they could get, on a spot you can walk to
    const s = this.soul, { room: r, door } = homes()[i], f = flow(this.wide ||= blockedCells(this.walk.filter(q => q.door === undefined), 0.36), door.x + (door.ax === 'z' ? door.out : 0) * 0.8, door.z + (door.ax === 'x' ? door.out : 0) * 0.8), l = []; for (let x = r.x0 + 0.7; x < r.x1 - 0.6; x += 0.5) for (let z = r.z0 + 0.7; z < r.z1 - 0.6; z += 0.5) { const v = f[cellOf(x, z)]; if (v < 400 && (r.h < 4 || floorAt(x, z) > 3)) l.push([v, x, z]); } l.sort((a, b) => b[0] - a[0]); const q = l[Math.floor(this.chance() * l.length * 0.35)] || [0, door.x, door.z]; Object.assign(s, { st: CRY, x: q[1], z: q[2], yaw: Math.atan2(door.x - q[1], q[2] - door.z), hp: BUS.soul, t: 0, help: 0, who: (this.seed + this.bus.n) % 6, home: i, pace: 0 });
  }
  follow(dt, players, room) { // stays close to whoever is nearest, and runs for the bus once it's in reach
    const s = this.soul, b = this.bus, [bx, bz] = gate(b, facing(homes()[s.home])), out = !inside(room, s), far = Math.hypot(s.x - bx, s.z - bz); if (far < 0.6) { s.st = IN; b.saved++; b.hp = Math.min(BUS.hits, b.hp + BUS.mend); this.done(4); return; } let best = -1, bd = 1e9; players.forEach((p, i) => { if (!p || p.down) return; const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd) { bd = d; best = i; } });
    let v = null, go = 0; if (out && far < 24) { if (this.rode?.z !== b.z) this.rode = { z: b.z, f: flow(this.blocked, bx, bz) }; v = far < 1.4 ? [(bx - s.x) / far, (bz - s.z) / far] : downhill(this.rode.f, s.x, s.z); go = 3.3; } else if (best >= 0 && bd > 1.7) { v = this.fields[best] && downhill(this.fields[best], s.x, s.z); go = bd > 5 ? 3.5 : 2.9; } if (!v) return;
    const k = this.doorAt[cellOf(s.x + v[0] * 0.55, s.z + v[1] * 0.55)]; if (k && this.stuck(k - 1)) { if (this.doors[k - 1]) return; this.leaf[k - 1] = 0; } if (DOORS[this.doorAt[cellOf(s.x, s.z)] - 1]?.glass) go *= 0.4; s.yaw = turnTo(s.yaw, Math.atan2(v[0], -v[1]), dt * 7); s.x += v[0] * go * dt; s.z += v[1] * go * dt; push(this.walk, s, 0.27); nudge(b, s, 0.2); if (!(this.blown & JEEPS)) shove(this.car, s, 0.27);
  }
  done(wait) { const b = this.bus; b.st = ROLL; b.t = 0; b.wait = wait; this.phase = REST; this.timer = 0; this.left = 0; this.angry = false; this.blown &= ~BARRELS; /* fresh barrels. Nobody asks who brings them */ if (this.blown & JEEPS) { this.blown &= ~JEEPS; this.park(); } /* and a new car */ this.say('clear', this.wave); } // the bus rolls on, whatever is still chasing you
  dent(n) { this.bus.hp = Math.max(0, this.bus.hp - n); }
  maul(n) { const s = this.soul; if (s.st !== PACK && s.st !== COME) return; s.hp -= n; if (s.hp <= 0) { s.hp = 0; s.st = HURT; s.t = BUS.down; s.help = 0; } }
  patch() { const b = this.bus; if (!b || b.hp <= 0 || b.hp >= BUS.hits - 4) return false; b.hp = Math.min(BUS.hits, b.hp + BUS.patch); return true; } // one piece of wood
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
  pack() { return [this.round, this.wave, this.phase, Math.round(this.timer * 10), this.left, this.acks, this.kills, [...this.zs.values()].map(z => [z.id, z.kind, Math.round(z.x * 50), Math.round(z.z * 50), Math.round(wrapAngle(z.yaw) * 50), Math.round(z.hp * 5), z.st, Math.round((z.st === DEAD ? z.gone : z.at) * 50), z.lost, z.hurt, Math.round(z.hd * 20), Math.round(z.sp * 20), packD(z), z.top]), this.blown, this.owners, this.away, packDoors(this.doors, this.leaf), [Math.round(this.car.x * 50), Math.round(this.car.z * 50), Math.round(this.car.yaw * 100), Math.round(this.car.v * 20), this.car.hurt, ...this.car.seats], this.seed, ...this.packBus()]; }
  packBus() { const b = this.bus, s = this.soul; return b ? [[Math.round(b.z * 50), b.hp, b.st, b.n, b.saved, b.lost, b.trip, b.won, Math.round(b.t * 10), Math.round(b.v * 20), Math.round(Math.max(0, b.wait) * 10), this.angry ? 1 : 0], [s.st, Math.round(s.x * 50), Math.round(s.z * 50), Math.round(wrapAngle(s.yaw) * 50), Math.round(s.hp), Math.round(s.t * 10), s.who, s.home, Math.round((s.help || 0) * 10)]] : [[], []]; }
  load(a) { const s = unpackSnap(a); this.seed = s.seed; this.round = s.round; this.wave = s.wave; this.phase = s.phase; this.timer = s.timer; this.left = s.left; this.acks = s.acks.slice(); this.kills = s.kills.slice(); this.blown = s.blown; this.owners = s.owners.slice(); this.away = s.away.map(q => q.slice()); this.fuses = []; this.doors = s.doors.slice(); this.leaf = s.leaf.slice(); if (this.bus && s.bus) { Object.assign(this.bus, s.bus); Object.assign(this.soul, s.soul); this.angry = s.angry; } this.car = { ...s.car, steer: 0, seats: s.car.seats.slice() }; this.zs.clear(); for (const z of s.zs) { this.zs.set(z.id, { ...z, at: z.st === BITE ? z.at : 0, gone: z.st === DEAD ? z.at : 0, stun: 0 }); this.nextId = Math.max(this.nextId, z.id + 1); } }
}
// only the doors and windows that aren't the way they started: which one, blows left on the door itself, and on its boards
const packDoors = (hp, leaf) => hp.flatMap((v, i) => v || leaf[i] !== START_LEAF(DOORS[i]) ? [i * 1000 + leaf[i] * 100 + v] : []);
function openDoors(l) { const doors = DOORS.map(() => 0), leaf = DOORS.map(START_LEAF); for (const v of l) { const i = v / 1000 | 0; doors[i] = v % 100; leaf[i] = (v / 100 | 0) % 10; } return { doors, leaf }; }
export function unpackSnap(a) { return { round: a[0], wave: a[1], phase: a[2], timer: a[3] / 10, left: a[4], acks: a[5], kills: a[6], zs: a[7].map(q => ({ id: q[0], kind: clamp(q[1] | 0, 0, KINDS.length - 1), x: q[2] / 50, z: q[3] / 50, yaw: q[4] / 50, hp: q[5] / 5, st: q[6], at: q[7] / 50, lost: q[8], hurt: q[9], hd: q[10] / 20, sp: q[11] / 20, d: openD(q[12]), top: q[13] })), blown: a[8], owners: a[9], away: a[10], ...openDoors(a[11]), car: { x: a[12][0] / 50, z: a[12][1] / 50, yaw: a[12][2] / 100, v: a[12][3] / 20, hurt: a[12][4], seats: a[12].slice(5) }, seed: a[13], ...openBus(a[14], a[15]) }; }
const openBus = (b, s) => b.length ? { bus: { z: b[0] / 50, hp: b[1], st: b[2], n: b[3], saved: b[4], lost: b[5], trip: b[6], won: b[7], t: b[8] / 10, v: b[9] / 20, wait: b[10] / 10 }, angry: !!b[11], soul: { st: s[0], x: s[1] / 50, z: s[2] / 50, yaw: s[3] / 50, hp: s[4], t: s[5] / 10, who: s[6], home: s[7], help: s[8] / 10 } } : { bus: null, soul: null, angry: false };
export const goodSnap = a => Array.isArray(a) && a.length === 16 && (a[14]?.length === 12 && a[15]?.length === 9 || a[14]?.length === 0 && a[15]?.length === 0) && [...a[14], ...a[15]].every(Number.isFinite) && Number.isFinite(a[13]) && Array.isArray(a[11]) && a[11].length <= DOORS.length && a[11].every(v => Number.isInteger(v) && v >= 0 && v < DOORS.length * 1000) && Array.isArray(a[12]) && a[12].length === 9 && a[12].every(Number.isFinite) && Number.isFinite(a[8]) && Array.isArray(a[9]) && a[9].length === 4 && Array.isArray(a[10]) && a[10].length <= 12 && a[10].every(q => Array.isArray(q) && q.length === 2 && Number.isFinite(q[1])) && [0, 1, 2, 3, 4].every(i => Number.isFinite(a[i])) && [5, 6].every(i => Array.isArray(a[i]) && a[i].length === 4 && a[i].every(Number.isFinite)) && Array.isArray(a[7]) && a[7].length <= 80 && a[7].every(z => Array.isArray(z) && z.length === 14 && z.every(Number.isFinite));
