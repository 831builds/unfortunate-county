// Turns the state of the game into one picture.
import { bodyMesh, KINDS, CREW, PAL } from './body.js';
import { gunMesh } from './guns.js';
import { PICKUPS } from './level.js';
import { SEATS } from './net.js';
import { joint } from './math.js';
export class Scene {
  constructor(gfx, level) { this.g = gfx; gfx.level(level); this.dead = KINDS.map((k, i) => gfx.mesh(bodyMesh(k, i + 1))); this.crew = CREW.map((k, i) => gfx.mesh(bodyMesh(k, i + 20))); this.things = Object.fromEntries(['pistol', 'shotgun', 'rifle', 'nade', 'ammo', 'crate'].map(k => [k, gfx.mesh(gunMesh(k))])); this.arms = CREW.map(k => gfx.mesh(gunMesh('arm', k))); this.pals = PICKUPS.map(() => new Float32Array(PAL * 12)); }
  draw(game, w, h, hands = true) {
    const g = this.g, bodies = [], T = this.things, t = game.time; for (const v of game.views.values()) bodies.push([this.dead[v.kind], v.pal, v.x, v.z]);
    SEATS.forEach((s, i) => { const c = game.crew[s]; if (!c?.shown) return; bodies.push([this.crew[i], c.pal, c.x, c.z], [T[c.gun], c.gunPal, c.x, c.z]); });
    PICKUPS.forEach((p, i) => { if (!game.lying(p)) return; const m = M; joint(m, 0, null, 0, p.x, p.y + (p.what === 'gun' ? 0.09 + Math.sin(t * 2 + i) * 0.03 : 0), p.z, 0, p.turn + (p.what === 'gun' ? t * 0.8 : 0), 0); for (let k = 0; k < PAL; k++) this.pals[i].set(m, k * 12); bodies.push([T[p.what === 'gun' ? p.id : p.what], this.pals[i], p.x, p.z]); });
    for (const l of game.fx.loose) bodies.push([l.mesh, l.pal, l.x, l.z]); for (const n of game.nades) { const p = new Float32Array(PAL * 12); joint(M, 0, null, 0, n.x, n.y, n.z, n.spin, n.spin * 0.4, 0); for (let k = 0; k < PAL; k++) p.set(M, k * 12); bodies.push([T.nade, p, n.x, n.z]); }
    const hand = !hands ? [] : game.hands([]).map(([k, p]) => [k === 'arm' ? this.arms[game.slot] : T[k], p]); const b = game.fx.brightest(); if (b) { g.flash = [b[0].x, b[0].y, b[0].z, b[0].reach]; g.flashC = b[0].c.map(v => v * b[1]); } else g.flash = [0, 0, 0, 0];
    game.aspect = w / h; g.frame({ cam: game.cam, w, h, time: t, bodies, hand, fx: game.fx, torch: 0.9 });
  }
  loose(game, v, part, hx, hz) { game.fx.part(this.dead[v.kind], v, part, hx, hz, 1.2); }
}
const M = new Float32Array(12);
