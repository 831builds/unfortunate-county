// Thick grass, but only where you are. One square of blades follows you around: when you walk, the cells you left behind
// are filled again up ahead. So a lawn costs the same in every level, and there's never a whole lawn in memory.
import { hex, shade, M } from './geo.js';
import { seeded } from './math.js';
const CELL = 2, N = 10, BLADES = 108, W = 13, STEP = 0.5, SETS = 6; export const REACH = 14;

// Where grass grows, as a small map: 0 no, 1 green, 2 dry. Made once with the level
export function lawnMap(x0, z0, x1, z1, kind, grows) {
  const w = Math.ceil((x1 - x0) / STEP), h = Math.ceil((z1 - z0) / STEP), d = new Uint8Array(w * h), what = (x, z) => { const k = kind(x, z); return k === 'lawn' ? 1 : k === 'dry' ? 2 : 0; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = x0 + (i + 0.5) * STEP, z = z0 + (j + 0.5) * STEP, k = what(x, z); if (k && what(x - 0.24, z) && what(x + 0.24, z) && what(x, z - 0.24) && what(x, z + 0.24) && grows(x, z)) d[j * w + i] = k; }
  return { x0, z0, w, h, at: (x, z) => { const i = Math.floor((x - x0) / STEP), j = Math.floor((z - z0) / STEP); return i < 0 || j < 0 || i >= w || j >= h ? 0 : d[j * w + i]; } };
}

let sets = null; // a few patterns of blades that repeat, turned around, so filling a cell is only copying
function patterns() {
  const R = seeded(77); return Array.from({ length: SETS }, () => Array.from({ length: BLADES }, (_, k) => { const a = R() * Math.PI, w = 0.022 + R() * 0.026, clump = k % 4, h = 0.08 + R() * 0.14; return { x: R() * CELL, z: R() * CELL, c: Math.cos(a) * w, s: Math.sin(a) * w, h, dx: (R() - 0.5) * 0.14, dz: (R() - 0.5) * 0.14, tone: 0.75 + R() * 0.65, clump }; }));
}
const GREEN = [null, hex(0x556b34), hex(0x8a7f4e)], BLOOM = [[0.85, 0.6, 0.03], [0.8, 0.78, 0.7], [0.5, 0.24, 0.66], [0.85, 0.6, 0.03]]; // dandelions mostly. Nobody has sprayed anything in a while

export class Lawn {
  constructor(gl) {
    this.gl = gl; this.cells = new Array(N * N).fill(null); this.data = new Float32Array(BLADES * 3 * W); this.m = { n: N * N * BLADES * 3, v: gl.createBuffer(), i: gl.createBuffer() }; sets ||= patterns();
    const I = new Uint16Array(this.m.n); let q = 0; for (let b = 0; b < BLADES; b++) for (let c = 0; c < N * N; c++) for (let k = 0; k < 3; k++) I[q++] = (c * BLADES + b) * 3 + k; // one blade from every cell, then the next: half the list is half as thick, everywhere
    gl.bindBuffer(gl.ARRAY_BUFFER, this.m.v); gl.bufferData(gl.ARRAY_BUFFER, N * N * BLADES * 3 * W * 4, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.m.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
  }
  clear() { this.cells.fill(null); this.any = 0; }
  // Fills whatever the square has moved on to, at most `most` cells a picture. Says whether there's any grass to draw
  follow(map, cam, look, most = 10) {
    if (!map) return false; if (this.map !== map) { this.map = map; this.clear(); most = N * N; }
    const l = Math.hypot(look[0], look[2]) || 1, i0 = Math.floor((cam.x + look[0] / l * 6) / CELL) - N / 2, j0 = Math.floor((cam.z + look[2] / l * 6) / CELL) - N / 2, gl = this.gl; let bound = false;
    for (let j = j0; j < j0 + N && most > 0; j++) for (let i = i0; i < i0 + N && most > 0; i++) {
      const at = ((i % N) + N) % N + (((j % N) + N) % N) * N, c = this.cells[at]; if (c && c.i === i && c.j === j) continue;
      const n = this.fill(map, i, j), had = c ? c.n : 0; this.any = (this.any || 0) + (n ? 1 : 0) - (had ? 1 : 0); this.cells[at] = { i, j, n }; most--;
      if (n || had || !c) { if (!bound) { gl.bindBuffer(gl.ARRAY_BUFFER, this.m.v); bound = true; } gl.bufferSubData(gl.ARRAY_BUFFER, at * BLADES * 3 * W * 4, this.data); }
    }
    return this.any > 0;
  }
  fill(map, i, j) {
    const d = this.data, h = ((i * 73856093) ^ (j * 19349663)) >>> 0, P = sets[h % SETS], fx = h >> 4 & 1, fz = h >> 5 & 1; let o = 0, n = 0;
    for (const b of P) {
      const x = i * CELL + (fx ? CELL - b.x : b.x), z = j * CELL + (fz ? CELL - b.z : b.z), k = map.at(x, z), thick = Math.sin(x * 0.9 + z * 0.35) + Math.sin(z * 0.7 - x * 0.5 + 2), tall = k && (b.clump || thick > -0.2) ? b.h * (0.85 + 0.25 * thick) * (k === 2 ? 1.4 : 1) : 0; if (tall <= 0.02) { d.fill(0, o, o + 3 * W); for (let q = 0; q < 3; q++) d[o + q * W + 1] = -5; o += 3 * W; continue; } n++;
      const c = GREEN[k], put = (X, Y, Z, s, w) => { d[o] = X; d[o + 1] = Y; d[o + 2] = Z; d[o + 3] = 0; d[o + 4] = 1; d[o + 5] = 0; d[o + 6] = c[0] * s; d[o + 7] = c[1] * s; d[o + 8] = c[2] * s; d[o + 9] = M.grass; d[o + 10] = d[o + 11] = 0; d[o + 12] = w; o += W; };
      if (k === 1 && b.tone > 1.2 && Math.sin(x * 0.61 + z * 0.23) + Math.sin(z * 0.83 - x * 0.37) > 0.5) { const f = BLOOM[(h >> 7) & 3], y = tall * 0.8 + 0.03, r = 0.017 + b.h * 0.035, t = b.dx * 40, a = Math.cos(t) * r, e = Math.sin(t) * r, set = (X, Z, s) => { put(X, y, Z, 1, y); d[o - W + 6] = f[0] * s; d[o - W + 7] = f[1] * s; d[o - W + 8] = f[2] * s; }; set(x + a, z + e, 1.4); set(x - a * 0.5 + e * 0.87, z - e * 0.5 - a * 0.87, 1.15); set(x - a * 0.5 - e * 0.87, z - e * 0.5 + a * 0.87, 0.9); continue; }
      put(x - b.c, 0, z - b.s, 0.8, 0); put(x + b.c, 0, z + b.s, 0.8, 0); put(x + b.dx, tall, z + b.dz, b.tone * 1.55, tall);
    }
    return n;
  }
}
