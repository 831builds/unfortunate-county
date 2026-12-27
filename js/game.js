// One player's view of the yard: walking, aiming, what you carry, and smooth pictures of everybody else.
// No screen, no fingers and no sound in here, so tests can play it.
import { clamp, lerp, smooth, wrapAngle, turnTo, joint, rayAt, TAU } from './math.js';
import { START, PICKUPS, YARD, push, rayWorld } from './level.js';
import { BONES, PAL, LOST, B, poseZombie, poseCrew, skin, hitBody, PARTS } from './body.js';
import { GUNS, ORDER, NADES } from './guns.js';
import { Sim, applyHit, unpackSnap, goodSnap, traits, WALK, BITE, DEAD, REST, FIGHT, OVER } from './sim.js';
import { Chair, SEATS } from './net.js';
import { Fx, Nade } from './fx.js';

const DOWN = 1, RELOAD = 2, TALK = 4, TOSS = 8, AWAY = 16; // what else a phone says about its player
const LEGS = LOST[4] | LOST[5], STEP = 0.1;

// Plays back what another phone sent, a little late, so uneven arrivals still look smooth.
export class Tape {
  constructor() { this.q = []; this.off = null; this.lag = 0.16; this.jit = 0; }
  push(t, now, v) { const o = now - t; this.off = this.off === null || o < this.off - 3 ? o : Math.min(o, this.off + 0.003); this.jit = Math.max(o - this.off, this.jit * 0.95); const l = this.q[this.q.length - 1]; if (l && t <= l.t) { if (t < l.t - 3) this.q = []; else return false; } this.gap = l ? lerp(this.gap || STEP, Math.min(1, t - l.t), 0.2) : STEP; this.lag = lerp(this.lag, clamp(this.gap + this.jit + 0.04, 0.12, 0.9), 0.15); this.q.push({ t, v }); if (this.q.length > 20) this.q.shift(); return true; }
  at(now) { const q = this.q; if (!q.length) return null; const aim = now - this.off - this.lag, dt = now - (this.was ?? now); this.was = now; this.clock = this.clock === undefined || Math.abs(aim - this.clock) > 1.2 ? aim : this.clock + dt * (1 + clamp((aim - this.clock) * 1.5, -0.3, 0.3)); while (q.length > 2 && q[1].t <= this.clock) q.shift(); const a = q[0], b = q[1] || a, k = b === a ? 0 : clamp((this.clock - a.t) / (b.t - a.t), 0, 1.25); return { a: a.v, b: b.v, k, over: Math.max(0, this.clock - b.t), since: Math.max(0, this.clock - a.t) }; }
}

export class Game {
  constructor(level, net = null, o = {}) {
    this.level = level; this.net = net; this.now = o.now || (() => performance.now() / 1000); this.chance = o.chance || Math.random; this.on = o.on || {}; this.fx = new Fx(level); this.sim = new Sim(level, this.chance); this.time = 0; this.views = new Map(); this.crew = {}; this.nades = []; this.pending = []; this.seq = Math.floor(Date.now() / 1000) % 1e8 * 10; this.cam = { x: 0, y: 1.62, z: 15, yaw: 0, pitch: 0, shift: 0.16 }; this.aspect = 0.48; this.turn = 1; this.round = 0; this.wave = 0; this.phase = REST; this.timer = 0; this.kills = [0, 0, 0, 0]; this.nextSend = 0; this.nextSnap = 0; this.view = {};
    this.sim.on = { bite: (i, hurt, id) => { const s = SEATS[i]; if (s === this.seat) this.bitten(hurt, id); else this.net?.send(s, ['b', hurt, id], true); } };
    this.gear(); this.place(); if (net) { this.chair = new Chair(net, { start: () => { this.sim.said = null; }, stop: () => { this.tape = null; } }); net.on.msg = (s, m) => this.hear(s, m); }
  }
  get seat() { return this.net?.seat || 'a'; }
  get slot() { return SEATS.indexOf(this.seat); }
  get host() { return !this.net?.code || this.chair.mine; }
  say(k, ...v) { this.on[k]?.(...v); }
  gear() { this.me = { ...this.me, hp: 100, down: false, gun: 'pistol', have: { pistol: 1 }, clip: { pistol: 12, shotgun: 6, rifle: 24 }, spare: { pistol: Infinity, shotgun: 18, rifle: 48 }, nades: NADES.start, reload: 0, cool: 0, calm: 0, up: 0, safe: 2, toss: 0, kick: 0, swap: 0 }; this.taken = {}; this.armed = false; }
  place() { const i = this.slot, m = this.me; m.x = START.x + [-0.8, 0.8, -2.2, 2.2][i]; m.z = START.z + [0, 0, 1, 1][i]; m.yaw = START.yaw; m.pitch = 0; m.phase = 0; m.pace = 0; }
  // Going from alone to a room, or into another one: the old zombies stay behind
  enter() { this.views.clear(); this.crew = {}; this.pending = []; this.nades = []; this.tape = null; this.round = 0; this.sim = Object.assign(new Sim(this.level, this.chance), { on: this.sim.on }); this.chair?.reset(); this.gear(); this.place(); }

  // --- your own moves ---
  update(dt, stick = { x: 0, y: 0 }) {
    dt = Math.min(dt, 0.1); this.time += dt; const m = this.me; this.net?.tick(); this.chair?.tick(dt);
    const l = Math.hypot(stick.x, stick.y), k = l > 1 ? 1 / l : 1, v = m.down ? 0.55 : 3.5, fx = Math.sin(m.yaw), fz = -Math.cos(m.yaw), f = -stick.y * k, s = stick.x * k, slow = f < 0 ? 0.75 : 1, ox = m.x, oz = m.z; m.vx = lerp(m.vx || 0, (fx * f * slow - fz * s * 0.9) * v, Math.min(1, dt * 11)); m.vz = lerp(m.vz || 0, (fz * f * slow + fx * s * 0.9) * v, Math.min(1, dt * 11));
    if (this.phase !== OVER || !m.down) { m.x = clamp(m.x + m.vx * dt, -YARD + 2.4, YARD - 2.4); m.z = clamp(m.z + m.vz * dt, -YARD + 2.4, YARD - 2.4); push(this.level.walk, m, 0.33); } const go = Math.hypot(m.x - ox, m.z - oz) / Math.max(dt, 1e-3); m.pace = lerp(m.pace, clamp(go / 3.4, 0, 1.2), Math.min(1, dt * 10)); const was = m.phase; m.phase += go * dt * 3.1; if (Math.floor(was / Math.PI) !== Math.floor(m.phase / Math.PI) && go > 0.8 && !m.down) this.say('step', m);
    m.cool = Math.max(0, m.cool - dt); m.safe = Math.max(0, m.safe - dt); m.kick = Math.max(0, m.kick - dt * 6); m.toss = m.toss > 0 ? Math.max(0, m.toss - dt * 2.2) : 0; m.swap = Math.max(0, m.swap - dt * 4); m.calm += dt; if (!m.down && m.hp > 0 && m.calm > 6 && m.hp < 100) m.hp = Math.min(100, m.hp + dt * 6);
    if (m.reload > 0) { m.reload -= dt; if (m.reload <= 0) { const g = GUNS[m.gun], n = Math.min(g.clip - m.clip[m.gun], m.spare[m.gun]); m.clip[m.gun] += n; m.spare[m.gun] -= n; m.reload = 0; this.say('ready'); } }
    if (m.down) { const near = SEATS.some(s2 => s2 !== this.seat && this.crew[s2]?.shown && !this.crew[s2].isDown && Math.hypot(this.crew[s2].x - m.x, this.crew[s2].z - m.z) < 1.8); m.up = clamp(m.up + dt * (near ? 1 / 2.6 : -0.5), 0, 1); if (m.up >= 1) { m.down = false; m.hp = 45; m.up = 0; m.safe = 2.5; m.calm = 0; this.say('up'); } }
    this.grab(); this.zombies(dt); this.mates(dt); this.throws(dt); this.fx.step(dt); this.look(dt); this.talk();
  }
  steer(dx, dy) { const m = this.me; m.yaw = wrapAngle(m.yaw + dx); m.pitch = clamp(m.pitch + dy, -1.05, 0.95); }
  look(dt) { const m = this.me, c = this.cam, b = Math.sin(m.phase * 2) * 0.028 * m.pace, s = this.fx.shake; this.eye = lerp(this.eye ?? 1.62, m.down ? 0.62 : 1.62, Math.min(1, dt * 5)); c.x = m.x + Math.cos(m.yaw) * Math.sin(m.phase) * 0.018 * m.pace; c.z = m.z + Math.sin(m.yaw) * Math.sin(m.phase) * 0.018 * m.pace; c.y = this.eye + b + (s ? Math.sin(this.time * 71) * s * 0.05 : 0); c.yaw = m.yaw + (s ? Math.sin(this.time * 53) * s * 0.02 : 0); c.pitch = m.pitch + m.kick * 0.022 + (s ? Math.sin(this.time * 61) * s * 0.02 : 0); }
  bitten(hurt) { const m = this.me; if (m.down || m.safe > 0 || this.phase === OVER) return; m.hp -= hurt; m.calm = 0; this.fx.shake = Math.min(1, this.fx.shake + 0.7); this.say('ow', hurt); if (m.hp <= 0) { m.hp = 0; m.down = true; m.up = 0; m.reload = 0; this.armed = false; if (m.gun !== 'pistol') this.pick('pistol'); this.say('down'); } }
  pick(gun) { const m = this.me; if (!m.have[gun] || m.gun === gun || m.down && gun !== 'pistol') return; m.gun = gun; m.reload = 0; m.swap = 1; m.cool = 0.25; this.say('gun', gun); }
  reload() { const m = this.me, g = GUNS[m.gun]; if (m.reload > 0 || m.clip[m.gun] >= g.clip || m.spare[m.gun] <= 0) return false; m.reload = g.reload; this.say('reload', m.gun); return true; }
  grab() { // things on the ground and on tables. Everybody gets their own copy
    const m = this.me; if (m.down) return; for (const p of PICKUPS) { if (this.time < (this.taken[p.id] || 0) || Math.hypot(p.x - m.x, p.z - m.z) > 1.5) continue;
      if (p.what === 'gun') { m.have[p.id] = 1; m.clip[p.id] = GUNS[p.id].clip; this.taken[p.id] = Infinity; this.pick(p.id); this.say('got', p.id); }
      else if (p.what === 'crate') { if (m.nades >= NADES.most) continue; m.nades = Math.min(NADES.most, m.nades + NADES.box); this.taken[p.id] = this.time + 50; this.say('got', 'nades'); }
      else { const need = ORDER.filter(g => m.have[g] && GUNS[g].box && m.spare[g] < GUNS[g].spare * 2); if (!need.length) continue; for (const g of need) m.spare[g] += GUNS[g].box; this.taken[p.id] = this.time + 45; this.say('got', 'ammo'); } }
  }
  lying(p) { return this.time >= (this.taken[p.id] || 0); }

  // --- aiming. A tap is measured the moment the finger lands, and fired when it turns out to be a tap ---
  aim(sx, sy) { // sx, sy: -1 to 1
    const g = GUNS[this.me.gun], c = { ...this.cam }, o = [c.x, c.y, c.z], out = []; const one = (x, y, assist) => { const d = rayAt(c, this.aspect, x, y), wall = Math.min(g.far, rayWorld(this.level.solids, o, d, g.far)); let best = this.target(o, d, wall); if (!best && assist) for (const r of [0.03, 0.06]) { for (let k = 0; k < 8 && !best; k++) { const a = k / 8 * TAU, e = rayAt(c, this.aspect, x + Math.cos(a) * r, y + Math.sin(a) * r * this.aspect), q = this.target(o, e, Math.min(g.far, rayWorld(this.level.solids, o, e, g.far))); if (q) { best = q; d[0] = e[0]; d[1] = e[1]; d[2] = e[2]; } } if (best) break; } const t = best ? best.t : wall; return { ...best, d, t, end: [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], wall: !best && wall < g.far }; }; // a finger is wider than an arm, so a near miss counts
    out.push(one(sx, sy, true)); for (let k = 1; k < g.rays; k++) { const a = k / (g.rays - 1) * TAU + 0.3, r = g.spread * (k % 2 ? 1 : 1.7) * 1.9; out.push(one(sx + Math.cos(a) * r, sy + Math.sin(a) * r * this.aspect, false)); } return { gun: this.me.gun, o, at: [sx, sy], rays: out };
  }
  target(o, d, most) { let best = null, m = most; for (const v of this.views.values()) { if (v.st === DEAD && v.fall > 0.25) continue; const h = hitBody(v.bones, v.lost, o, d, m); if (h) { m = h.t; best = { ...h, id: v.id }; } } return best; }
  fire(a) {
    const m = this.me; if (this.phase === OVER && m.down) return false; if (this.armed) return this.toss(a); if (m.cool > 0.05 || m.reload > 0) return false; const g = GUNS[m.gun]; if (a.gun !== m.gun) a = this.aim(...a.at);
    if (m.clip[m.gun] <= 0) { if (!this.reload()) { this.say('empty'); m.cool = 0.25; } return false; }
    m.clip[m.gun]--; m.cool = g.gap; m.kick = Math.min(1.6, m.kick + g.kick); this.point = { d: a.rays[0].d.slice(), t: 0 }; const sum = new Map(), first = a.rays[0]; for (const r of a.rays) { if (r.id !== undefined) { const far = g.rays > 1 ? clamp(1.35 - r.t / g.far, 0.35, 1) * 0.8 : g.hurt, k = r.id + ',' + r.part; sum.set(k, (sum.get(k) || 0) + far); this.fx.blood(...r.end, r.d[0], r.d[2], g.rays > 1 ? 4 : 9); } else if (r.wall) this.fx.dust(...r.end, g.rays > 1 ? 2 : 5); }
    const hits = [...sum].map(([k, h]) => [...k.split(',').map(Number), Math.round(h * 100) / 100]), dir = Math.round(Math.atan2(first.d[0], -first.d[2]) * 100) / 100; this.fx.muzzle = 0.06; this.fx.big = m.gun === 'shotgun' ? 0.2 : 0.12; this.shotEnd = first.end; this.fx.light(m.x + first.d[0], 1.5, m.z + first.d[2], 7, [2.6, 1.7, 0.8], 0.07);
    if (hits.length) { const seq = ++this.seq; this.pending.push({ seq, hits, dir, t: this.time }); if (this.host) this.sim.hits(this.slot, seq, hits, dir); else this.net.send(this.chair.host, ['h', seq, hits, dir], true); const parts = hits.map(h => h[1]); this.say('hit', parts.includes(0) ? 'head' : PARTS[parts[0]], hits); }
    this.say('shot', m.gun, m, true); this.net?.cast(['f', ORDER.indexOf(m.gun), ...first.end.map(v => Math.round(v * 20))], false); if (m.clip[m.gun] <= 0) this.reload(); return true;
  }
  toss(a) { const m = this.me; this.armed = false; if (m.nades <= 0 || m.down) return false; m.nades--; m.toss = 1; const e = a.rays[0].end, o = [m.x + Math.sin(m.yaw) * 0.35 - Math.cos(m.yaw) * 0.12, 1.5, m.z - Math.cos(m.yaw) * 0.35 - Math.sin(m.yaw) * 0.12], n = Nade.toward(o, e, NADES.reach); for (const k in n) n[k] = Math.round(n[k] * 100) / 100; this.nades.push(new Nade({ ...n, by: this.seat })); this.net?.cast(['n', n.x, n.y, n.z, n.vx, n.vy, n.vz], true); this.say('toss', m); return true; }
  throws(dt) { for (const n of this.nades) { if (!n.step(dt, this.level.solids, NADES.fuse)) { if (n.hit) { this.say('clink', n, n.hit); n.hit = 0; } continue; } n.done = true; this.fx.bang(n.x, n.y, n.z); const d = Math.hypot(n.x - this.me.x, n.z - this.me.z); this.fx.shake = Math.min(1.5, this.fx.shake + Math.max(0, 1.6 - d * 0.12)); this.say('bang', n); if (n.by === this.seat) { const seq = ++this.seq, x = Math.round(n.x * 100) / 100, z = Math.round(n.z * 100) / 100; if (this.host) this.sim.boom(this.slot, seq, x, z); else this.net.send(this.chair.host, ['x', seq, x, z], true); } } this.nades = this.nades.filter(n => !n.done); }

  // --- the zombies, from the one who runs them ---
  zombies(dt) {
    let s; if (this.host) { const players = SEATS.map(q => q === this.seat ? (this.away ? null : { x: this.me.x, z: this.me.z, down: this.me.down }) : this.crew[q]?.raw && !(this.crew[q].raw.flags & AWAY) && this.net.live(q, 4) ? this.crew[q].raw : null); this.sim.step(dt, players); s = { ...this.sim, zs: this.sim.zs.values() }; this.pending = []; }
    else { const p = this.tape?.at(this.now()); if (!p) return; const last = this.tape.q[this.tape.q.length - 1].v; s = last; this.pending = this.pending.filter(q => q.seq > last.acks[this.slot] && this.time - q.t < 2.5); const A = p.a, Bz = p.b, k = p.k; s = { ...last, zs: this.blend(last, A, Bz, k, p) }; }
    this.news(s); const seen = new Set(); for (const z of s.zs) { seen.add(z.id); let v = this.views.get(z.id); if (!v) { v = { id: z.id, kind: z.kind, ...traits(z.id), x: z.x, z: z.z, yaw: z.yaw, phase: z.id, pace: 0, lost: z.lost, hurt: z.hurt, hp: z.hp, st: z.st, at: -1, crawl: z.lost & LEGS ? 1 : 0, hit: 0, fall: z.st === DEAD ? 1 : 0, hx: 0, hz: 0, bones: new Float32Array(BONES * 12), pal: new Float32Array(PAL * 12) }; this.views.set(z.id, v); } this.show(v, z, dt); }
    for (const id of this.views.keys()) if (!seen.has(id)) this.views.delete(id);
  }
  *blend(last, a, b, k, p) { for (const z of last.zs) { const A = a.map.get(z.id), C = b.map.get(z.id), q = { ...z }; if (A && C) { q.x = lerp(A.x, C.x, k); q.z = lerp(A.z, C.z, k); q.yaw = A.yaw + wrapAngle(C.yaw - A.yaw) * k; q.at = C.st === BITE ? (A.st === BITE ? A.at + p.since : C.at + p.over) : 0; if (z.st !== DEAD) q.st = C.st === DEAD ? WALK : C.st; } for (const h of this.pending) for (const [id, part, hurt] of h.hits) if (id === z.id) { applyHit(q, part, hurt); q.hd = h.dir; } yield q; } }
  show(v, z, dt) {
    const dx = z.x - v.x, dz = z.z - v.z, D = Math.hypot(dx, dz), go = D < 2 ? D / Math.max(dt, 1e-3) : 0, hx = Math.sin(z.hd || 0), hz = -Math.cos(z.hd || 0); v.x = z.x; v.z = z.z; v.yaw = turnTo(v.yaw, z.yaw, dt * 9); v.pace = lerp(v.pace, z.st === WALK ? go < 1.5 ? clamp(go / 0.9, 0, 1) : 1 + clamp((go - 1.5) / 1.2, 0, 1) : 0, Math.min(1, dt * 7)); v.phase += go * dt * (z.lost & LEGS ? 6 : lerp(4.6, 3.3, clamp(v.pace - 1, 0, 1)));
    const off = z.lost & ~v.lost, hurt = z.hurt & ~v.hurt | (z.hp < v.hp - 0.05 ? 256 : 0); v.hp = z.hp; v.hurt = z.hurt; if (off || hurt) { v.hx = hx; v.hz = hz; v.hit = 1; } if (off) { for (let p = 0; p < 6; p++) if (off & LOST[p]) this.say('off', v, p, hx, hz); v.lost |= off; } if (z.lost !== v.lost && !off) v.lost = z.lost;
    if (z.st === DEAD && v.st !== DEAD) { v.hx = hx; v.hz = hz; this.say('dead', v); } if (z.st === BITE && v.st !== BITE) this.say('lunge', v); v.st = z.st; v.at = z.st === BITE ? z.at : -1; v.hit = Math.max(0, v.hit - dt * 3.2); v.crawl = clamp(v.crawl + (z.lost & LEGS ? dt * 2.2 : -dt), 0, 1); v.fall = z.st === DEAD ? Math.min(1, v.fall + dt * 1.25) : 0; v.age = z.st === DEAD ? (v.age || 0) + dt : 0; v.y = -Math.max(0, v.age - 5) * 0.25;
    poseZombie(v.bones, v, this.time); skin(v.pal, v.bones, v.lost);
  }
  news(s) { this.kills = s.kills; this.timer = s.timer; this.left = s.left; if (s.round !== this.round) { const first = !this.round; this.round = s.round; this.wave = s.wave; this.phase = s.phase; if (!first) { this.gear(); this.place(); this.views.clear(); this.say('again'); } } if (s.phase !== this.phase || s.wave !== this.wave) { const w = s.wave !== this.wave; this.phase = s.phase; this.wave = s.wave; this.say('phase', s.phase, s.wave, w); } }

  // --- the others ---
  hear(s, m) {
    const k = m[0], num = (...i) => i.every(q => Number.isFinite(m[q])); let c = this.crew[s] ||= { seat: s, seed: SEATS.indexOf(s) * 0.27, tape: new Tape(), x: 0, z: 0, yaw: 0, pitch: 0, phase: 0, pace: 0, kick: 0, down: 0, bones: new Float32Array(BONES * 12), pal: new Float32Array(PAL * 12), gunPal: new Float32Array(PAL * 12) };
    if (k === 'p' && num(1, 2, 3, 4, 5, 6, 7, 8)) { const p = { x: clamp(m[1] / 50, -30, 30), z: clamp(m[2] / 50, -30, 30), yaw: m[3] / 100, pitch: m[4] / 100, hp: clamp(m[5], 0, 100), flags: m[6], down: !!(m[6] & DOWN), gun: ORDER[m[7]] || 'pistol' }; if (c.tape.push(m[8] / 1000, this.now(), p)) c.raw = p; }
    else if (k === 's' && num(1, 2) && goodSnap(m[3])) { if (!this.chair.heard(s, m[1])) return; const v = unpackSnap(m[3]); v.map = new Map(v.zs.map(z => [z.id, z])); if (this.tapeOf !== s + m[1]) { this.tapeOf = s + m[1]; this.tape = null; } this.tape ||= new Tape(); if (this.tape.push(m[2] / 1000, this.now(), v)) this.sim.load(m[3]); } // kept, in case this phone has to take over
    else if (k === 'h' && num(1, 3) && Array.isArray(m[2])) { if (this.host) this.sim.hits(SEATS.indexOf(s), m[1], m[2].filter(q => Array.isArray(q) && q.length === 3 && q.every(Number.isFinite)), m[3]); }
    else if (k === 'x' && num(1, 2, 3)) { if (this.host) this.sim.boom(SEATS.indexOf(s), m[1], m[2], m[3]); } else if (k === 'b' && num(1)) { if (s === this.chair.host) this.bitten(clamp(m[1], 0, 40)); }
    else if (k === 'f' && num(1, 2, 3, 4)) { c.kick = 1; const g = ORDER[m[1]] || 'pistol', end = [m[2] / 20, m[3] / 20, m[4] / 20], tip = this.muzzleOf(c); this.fx.line(tip, end); this.fx.light(...tip, 6, [2.2, 1.4, 0.7], 0.07); this.fx.spark(...tip, { life: 0.06, r: 0.16, c: [1.2, 0.8, 0.4], k: 0 }); this.say('shot', g, c, false); }
    else if (k === 'n' && num(1, 2, 3, 4, 5, 6)) { this.nades.push(new Nade({ x: m[1], y: m[2], z: m[3], vx: m[4], vy: m[5], vz: m[6], by: s })); c.toss = 1; } else if (k === 'over' && num(1)) { if (s === this.chair.host && this.net.seat && SEATS.filter(q => q !== s && (q === this.seat || this.net.live(q)))[0] === this.seat) this.chair.claim(); }
    else if (k === 'v') this.say('voice', s, m);
  }
  muzzleOf(c) { const b = c.gunPal; return [b[3] - b[2] * 0.2, b[7] - b[6] * 0.2, b[11] - b[10] * 0.2]; }
  mates(dt) {
    for (const s of SEATS) { const c = this.crew[s]; if (!c) continue; c.shown = !!this.net?.live(s, 4) && !!c.raw && !(c.raw.flags & AWAY); if (!this.net?.links.has(s)) { delete this.crew[s]; continue; } const p = c.tape.at(this.now()); if (!p) continue; const { a, b } = p, k = Math.min(1, p.k), x = lerp(a.x, b.x, k), z = lerp(a.z, b.z, k), go = Math.hypot(x - c.x, z - c.z), v = go < 1.5 ? go / Math.max(dt, 1e-3) : 0; c.x = x; c.z = z; c.yaw = a.yaw + wrapAngle(b.yaw - a.yaw) * k; c.pitch = lerp(a.pitch, b.pitch, k); c.pace = lerp(c.pace, clamp(v / 3.4, 0, 1.2), Math.min(1, dt * 9)); const was = c.phase; c.phase += v * dt * 3.1; if (Math.floor(was / Math.PI) !== Math.floor(c.phase / Math.PI) && v > 0.8 && c.shown) this.say('step', c); c.kick = Math.max(0, c.kick - dt * 6); c.hp = b.hp; c.isDown = b.down; c.down = clamp(c.down + (b.down ? dt * 2.5 : -dt * 2), 0, 1); c.gun = b.gun; c.long = b.gun !== 'pistol'; c.talking = !!(b.flags & TALK); c.reload = b.flags & RELOAD ? Math.min(1, (c.reload || 0) + dt / 1.4) : 0; c.toss = Math.max(0, (c.toss || 0) - dt * 2.2); poseCrew(c.bones, c, this.time); skin(c.pal, c.bones); joint(HAND, 0, c.bones, B.faR * 12, 0.02, -0.36, -0.03, -Math.PI / 2 + 0.08, 0, 0); for (let i = 0; i < PAL; i++) c.gunPal.set(HAND, i * 12); }
  }
  talk() { // what this phone tells the others, ten times a second
    const n = this.net, t = this.now(); if (!n?.code || t < this.nextSend) return; this.nextSend = Math.max(t - STEP, this.nextSend) + STEP; const m = this.me, ms = Math.round(t * 1000); n.cast(['p', Math.round(m.x * 50), Math.round(m.z * 50), Math.round(m.yaw * 100), Math.round(m.pitch * 100), Math.round(m.hp), (m.down ? DOWN : 0) | (m.reload > 0 ? RELOAD : 0) | (this.talking ? TALK : 0) | (m.toss > 0 ? TOSS : 0) | (this.away ? AWAY : 0), ORDER.indexOf(m.gun), ms], false); if (this.chair.mine) n.cast(['s', this.chair.term, ms, this.sim.pack()], false);
  }
  hide(away) { // the phone was locked or another app came up: hand the zombies to somebody who is still looking
    this.away = away; if (!this.net?.code) return; this.nextSend = 0; this.talk(); if (away && this.chair.mine && SEATS.some(s => s !== this.seat && this.net.live(s))) this.net.cast(['over', this.chair.term], true);
  }

  // --- the gun in your hands: where it is and where it points ---
  hands(out) {
    const m = this.me, c = this.cam; if (this.point) { this.point.t += 1 / 60; if (this.point.t > 0.9) this.point = null; } const base = T0; joint(base, 0, null, 0, c.x, c.y, c.z, c.pitch, -c.yaw, 0); let ay = 0, ap = 0; if (this.point) { const d = this.point.d, x = d[0] * base[0] + d[1] * base[4] + d[2] * base[8], y = d[0] * base[1] + d[1] * base[5] + d[2] * base[9], z = d[0] * base[2] + d[1] * base[6] + d[2] * base[10]; ay = Math.atan2(-x, -z); ap = Math.atan2(y, Math.hypot(x, z)); if (Math.abs(ay) > 0.75) { ay = ap = 0; this.point = null; } } this.ay = lerp(this.ay || 0, ay, this.point && this.point.t < 0.1 ? 0.85 : 0.18); this.ap = lerp(this.ap || 0, ap, this.point && this.point.t < 0.1 ? 0.85 : 0.18);
    const long = m.gun !== 'pistol', w = Math.sin(m.phase) * 0.012 * m.pace, u = Math.abs(Math.cos(m.phase)) * 0.012 * m.pace, low = Math.max(m.swap, m.toss * 1.2, m.down ? 0.1 : 0), g = GUNS[m.gun], r = m.reload > 0 ? 1 - m.reload / g.reload : 0, dip = Math.sin(clamp(r, 0, 1) * Math.PI), near = this.aspect > 0.7 ? 0.05 : 0; joint(G, 0, base, 0, 0.105 + near + w + dip * 0.02, (long ? -0.33 : -0.315) + u - low * 0.3 - dip * 0.05, (long ? -0.43 : -0.5) + m.kick * 0.05, this.ap * 0.92 + 0.06 + m.kick * 0.16 - dip * 0.55, this.ay * 0.92 + 0.06, dip * 0.5); const put = (mesh, M) => { const p = new Float32Array(PAL * 12); for (let i = 0; i < PAL; i++) p.set(M, i * 12); out.push([mesh, p]); };
    put(m.gun, G); joint(H, 0, G, 0, 0.004, long ? -0.045 : -0.05, long ? 0.075 : 0.05, 0.5, 0.12, 0); put('arm', H); const h = LEFT[m.gun], back = m.reload > 0 ? Math.sin(clamp(r * 1.15, 0, 1) * Math.PI) : 0; joint(H, 0, G, 0, h[0] - back * 0.05, h[1] - 0.012 - back * 0.16, h[2] + 0.02 + back * 0.12, (long ? 0.85 : 0.6) + back * 0.3, long ? -0.5 : -0.7, -0.25); put('arm', H);
    if (m.toss > 0.35) { const k = (1 - m.toss) / 0.65; joint(H, 0, base, 0, -0.16 + k * 0.08, -0.12 - k * 0.25, -0.36 - k * 0.25, 1.1 - k * 1.6, -0.2, 0); put('arm', H); if (k < 0.35) { joint(H, 0, H, 0, 0, 0.03, -0.05); put('nade', H); } } if (this.armed) { joint(H, 0, base, 0, -0.15, -0.3 + Math.sin(this.time * 3) * 0.004, -0.42, 0.7, -0.35, 0); put('arm', H); joint(T0, 0, H, 0, 0, 0.055, -0.04); put('nade', T0); }
    const t = TIP[m.gun]; this.fx.tip = [0, 1, 2].map(i => G[i * 4] * t[0] + G[i * 4 + 1] * t[1] + G[i * 4 + 2] * t[2] + G[i * 4 + 3]); if (this.shotEnd) { this.fx.line(this.fx.tip, this.shotEnd, true); this.shotEnd = null; } return out;
  }
}
const HAND = new Float32Array(12), T0 = new Float32Array(12), G = new Float32Array(12), H = new Float32Array(12);
const LEFT = { pistol: [-0.03, -0.055, 0.03], shotgun: [-0.01, -0.02, -0.33], rifle: [-0.01, -0.02, -0.32] }, TIP = { pistol: [0, 0.038, -0.2], shotgun: [0, 0.05, -0.66], rifle: [0, 0.042, -0.62] };
