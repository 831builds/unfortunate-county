// Turns the state of the game into one picture.
import { bodyMesh, bodyOf, KINDS, CREW, PAL } from './body.js';
import { gunMesh } from './guns.js';
import { rayWorld } from './level.js';
import { SUN } from './gfx.js';
import { busMesh, LOOKS, BUS } from './bus.js';
import { RIGS, rigMesh, bitsMesh } from './boom.js';
import { ORDER } from './guns.js';
import { DOORS } from './doors.js';
import { Geo, M as MAT, hex, shade } from './geo.js';
import { SEATS } from './net.js';
import { BIG } from './sim.js';
import { joint } from './math.js';
function leafMesh(c, w, h) { // a door, hanging at x = 0
  const g = new Geo(); g.box(0.01, 0.03, -0.022, w - 0.01, h, 0.022, c, MAT.plaster); for (const s of [0, 1]) for (const [a, b] of [[0.18, 0.92], [1.1, h - 0.18]]) for (const z of [-0.034, 0.022]) g.box(0.12 + s * (w / 2 - 0.07), a, z, w / 2 - 0.04 + s * (w / 2 - 0.08), b, z + 0.012, shade(c, 0.8), MAT.plaster); for (const z of [-0.08, 0.022]) g.box(w - 0.14, 0.98, z, w - 0.07, 1.05, z + 0.058, hex(0xb89a50), MAT.metal); return g;
}
export class Scene {
  constructor(gfx, level) { this.g = gfx; this.dead = KINDS.map((k, i) => gfx.mesh(bodyOf(i))); this.crew = CREW.map((k, i) => gfx.mesh(bodyMesh(k, i + 20))); this.things = Object.fromEntries([...ORDER, 'nade', 'ammo', 'crate', 'wood', 'boards', 'food', 'band', 'armor', 'parcel'].map(k => [k, gfx.mesh(gunMesh(k))])); this.arms = CREW.map(k => gfx.mesh(gunMesh('arm', k))); this.bits = Object.fromEntries(['gibs', 'tin', 'scrap', 'planks'].map(k => [k, gfx.mesh(bitsMesh(k))])); this.souls = LOOKS.map((k, i) => gfx.mesh(bodyMesh(k, i + 40))); this.up = new Map(); this.change(level); }
  change(level) { this.g.level(level); this.sunny = undefined; this.pals = []; this.leafPals = DOORS.map(d => d.leaf && new Float32Array(PAL * 12)); this.leafs = new Map(); this.doorPals = DOORS.map(() => new Float32Array(PAL * 12)); this.rigPals = RIGS.map(r => { const p = new Float32Array(PAL * 12); joint(M, 0, null, 0, r.x, 0, r.z, 0, r.turn, 0); for (let k = 0; k < PAL; k++) p.set(M, k * 12); return p; }); }
  rig(r, gone) { const g = rigMesh(r, gone); if (!this.up.has(g)) this.up.set(g, this.g.mesh(g)); return this.up.get(g); }
  draw(game, w, h, hands = true) {
    const g = this.g, bodies = [], T = this.things, t = game.time; for (const v of game.views.values()) bodies.push([this.dead[v.kind], v.pal, v.x, v.z]);
    SEATS.forEach((s, i) => { const c = game.crew[s]; if (!c?.shown) return; bodies.push([this.crew[i], c.pal, c.x, c.z]); if (!c.wheeling) bodies.push([T[c.gun], c.gunPal, c.x, c.z]); });
    if (game.spot >= 0) { const c = game.self; bodies.push([this.crew[game.slot], c.pal, c.x, c.z]); if (!c.wheeling) bodies.push([T[c.gun], c.gunPal, c.x, c.z]); } DOORS.forEach((d, i) => { if (game.doors.hp[i] > 0) bodies.push([T.boards, game.doors.bones(i, this.doorPals[i], joint), d.x, d.z]); });
    DOORS.forEach((d, i) => { if (!d.leaf || Math.hypot(d.x - game.cam.x, d.z - game.cam.z) > 50) return; const k = d.leaf.join() + (d.b - d.a).toFixed(2); if (!this.leafs.has(k)) this.leafs.set(k, g.mesh(leafMesh(d.leaf, d.b - d.a, d.h - 0.07))); bodies.push([this.leafs.get(k), game.doors.hang(i, this.leafPals[i], joint), d.x, d.z]); });
    game.things.forEach((p, i) => { if (!game.lying(p) || Math.hypot(p.x - game.cam.x, p.z - game.cam.z) > 40) return; this.pals[i] ||= new Float32Array(PAL * 12); const m = M, kind = p.what === 'gun' ? game.lies[p.id] || p.id : p.what; joint(m, 0, null, 0, p.x, p.y + (p.what === 'gun' ? 0.09 + Math.sin(t * 2 + i) * 0.03 : 0), p.z, 0, p.turn + (p.what === 'gun' ? t * 0.8 : 0), 0); for (let k = 0; k < PAL; k++) this.pals[i].set(m, k * 12); bodies.push([T[kind], this.pals[i], p.x, p.z]); });
    if (game.ferry) { const b = game.ferry, c = game.cam, s = game.soul; { this.bus ||= g.mesh(busMesh()); bodies.push([this.bus, b.pal, Math.sin(c.yaw) > 0 ? BUS.wide : -BUS.wide, b.z - Math.sign(Math.cos(c.yaw)) * BUS.long]); } if (s?.shown) bodies.push([this.souls[s.who % LOOKS.length], s.pal, s.x, s.z]); }
    for (const r of RIGS) { const gone = !!(game.rigs.gone >> r.id & 1); if (r.kind === 'jeep') bodies.push([this.rig(r, gone), game.jeepPal, game.jeep.x, game.jeep.z]); else if (!gone || r.kind === 'car') bodies.push([this.rig(r, gone), this.rigPals[r.id], r.x, r.z]); } for (const b of game.fx.bits) bodies.push([this.bits[b.kind], b.pal, b.x, b.z]);
    for (const l of game.fx.loose) bodies.push([l.mesh, l.pal, l.x, l.z]); for (const n of game.nades) { const p = new Float32Array(PAL * 12); joint(M, 0, null, 0, n.x, n.y, n.z, n.spin, n.spin * 0.4, 0); for (let k = 0; k < PAL; k++) p.set(M, k * 12); bodies.push([T.nade, p, n.x, n.z]); }
    const hand = !hands ? [] : game.hands([]).map(([k, p]) => [k === 'arm' ? this.arms[game.slot] : T[k], p]); const b = game.fx.brightest(); if (b) { g.flash = [b[0].x, b[0].y, b[0].z, b[0].reach]; g.flashC = b[0].c.map(v => v * b[1]); } else g.flash = [0, 0, 0, 0];
    game.aspect = w / h; { const c = game.cam, sun = rayWorld(game.level.solids, [c.x, c.y - 0.2, c.z], SUN, 40) >= 40 ? 1 : 0; this.sunny = this.sunny === undefined ? sun : this.sunny + (sun - this.sunny) * Math.min(1, Math.max(0, t - (this.sunT || t)) * 5); this.sunT = t; } // one soft answer for the hands: are you in the sun?
    g.frame({ sunny: this.sunny, cam: game.cam, w, h, time: t, bodies, hand, fx: game.fx, torch: 0.9 });
  }
  loose(game, v, part, hx, hz) { if (!part) return game.fx.burst(v, v.hurt & BIG ? 1 : 0.45, hx, hz); game.fx.part(this.dead[v.kind], v, part, hx, hz, 1.2); game.fx.spurt(v, part); } // heads burst, arms and legs fly
}
const M = new Float32Array(12);
