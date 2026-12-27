// Builds shapes out of numbers. Every corner is 13 numbers: place (3), facing (3), color (3), material, two bones and how much the second one pulls.
// For things that never move, the last number is how much the wind moves that corner.
export const WIDE = 13;
export const M = { plain: 0, glow: 1, road: 2, grass: 3, siding: 4, shingle: 5, floor: 6, skin: 7, cloth: 8, metal: 9, plaster: 10, leaf: 11, dirt: 12, gore: 13, water: 14, tile: 15 };
export const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(v => v ** 2.2); // colors are mixed in linear light
export const shade = (c, k) => c.map(v => v * k);

export class Geo {
  constructor() { this.v = []; this.i = []; this.bone = 0; this.caps = false; } // caps: close the open ends of rounded bodies
  get n() { return this.v.length / WIDE; }
  put(p, n, c, m, a = this.bone, b = a, w = 0) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], m, a, b, w); return this.n - 1; }
  // four corners, counter clockwise seen from the front
  quad(a, b, c, d, col, m = 0, sway = 0) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, k = this.n;
    for (const p of [a, b, c, d]) this.put(p, n.map(q => q / l), col, m, this.bone, this.bone, sway);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  tri(a, b, c, col, m = 0) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, k = this.n; for (const p of [a, b, c]) this.put(p, n.map(q => q / l), col, m); this.i.push(k, k + 1, k + 2); }
  // a box from corner to corner. `t` pulls the top in (0.1 = 10% narrower)
  box(x0, y0, z0, x1, y1, z1, col, m = 0, t = 0) {
    const ax = (x1 - x0) * t / 2, az = (z1 - z0) * t / 2, X0 = x0 + ax, X1 = x1 - ax, Z0 = z0 + az, Z1 = z1 - az;
    this.quad([x0, y0, z1], [x1, y0, z1], [X1, y1, Z1], [X0, y1, Z1], col, m); this.quad([x1, y0, z0], [x0, y0, z0], [X0, y1, Z0], [X1, y1, Z0], col, m);
    this.quad([x1, y0, z1], [x1, y0, z0], [X1, y1, Z0], [X1, y1, Z1], col, m); this.quad([x0, y0, z0], [x0, y0, z1], [X0, y1, Z1], [X0, y1, Z0], col, m);
    this.quad([X0, y1, Z1], [X1, y1, Z1], [X1, y1, Z0], [X0, y1, Z0], col, m); this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, m);
  }
  // a rounded body: rings stacked along an axis ('y' unless told otherwise), smooth to look at. ring: { y, x, z, rx, rz, c, a, b, w, tilt }
  // The stack may be listed from the bottom up or from the top down. `tilt` leans a ring sideways, for shoulders.
  loft(rings, sides = 8, m = 0, axis = 'y', square = 0) {
    const at = this.n, S = sides, P = [], N = [], down = rings[rings.length - 1].y < rings[0].y;
    const turn = axis === 'y' ? p => p : axis === 'z' ? p => [p[0], p[2], -p[1]] : p => [p[1], -p[0], p[2]]; // the stack can lie down: towards -z, or along x
    for (const r of rings) for (let s = 0; s < S; s++) { const t = s / S * Math.PI * 2, c = Math.cos(t), d = Math.sin(t), q = square ? 1 / (Math.max(Math.abs(c), Math.abs(d)) * square + (1 - square)) : 1; const l = r.tilt || 0; P.push(turn([(r.x || 0) + c * r.rx * q * Math.cos(l), r.y + c * r.rx * q * Math.sin(l), (r.z || 0) + d * (r.rz ?? r.rx) * q])); N.push([0, 0, 0]); }
    const face = (a, b, c) => { if (down) { const t = b; b = c; c = t; } const u = P[b].map((v, i) => v - P[a][i]), v = P[c].map((q, i) => q - P[a][i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const k of [a, b, c]) for (let i = 0; i < 3; i++) N[k][i] += n[i]; this.i.push(at + a, at + b, at + c); };
    for (let r = 0; r < rings.length - 1; r++) for (let s = 0; s < S; s++) { const a = r * S + s, b = r * S + (s + 1) % S, c = a + S, d = b + S; face(a, c, b); face(b, c, d); }
    rings.forEach((r, k) => { for (let s = 0; s < S; s++) { const q = k * S + s; let n = N[q], l = Math.hypot(...n); if (l < 1e-9) { n = turn([0, k ? 1 : -1, 0]); l = 1; } this.put(P[q], n.map(v => v / l), typeof r.c === 'function' ? r.c(s / S, k) : r.c, r.m ?? m, r.a ?? this.bone, r.b ?? r.a ?? this.bone, r.w || 0); } });
    if (this.caps) for (const [k, up] of [[0, down], [rings.length - 1, !down]]) { const r = rings[k]; if (r.rx < 0.003) continue; const q = k * S, u = [0, 1, 2].map(i => P[q + (S >> 2)][i] - P[q][i]), v = [0, 1, 2].map(i => P[q + (S >> 1)][i] - P[q][i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = (up ? -1 : 1) * Math.hypot(...n), f = this.n; for (let s = 0; s < S; s++) this.put(P[q + s], n.map(e => e / l), typeof r.c === 'function' ? r.c(s / S, k) : r.c, r.m ?? m, r.a ?? this.bone, r.b ?? r.a ?? this.bone, r.w || 0); for (let s = 1; s < S - 1; s++) this.i.push(f, f + (up ? s + 1 : s), f + (up ? s : s + 1)); }
  }
  ball(x, y, z, rx, ry, rz, c, m = 0, sides = 7, rows = 5, bumpy = null) {
    const rings = []; for (let k = 0; k <= rows; k++) { const t = k / rows * Math.PI, q = Math.sin(t), e = bumpy ? 1 + (bumpy() - 0.5) * 0.3 : 1; rings.push({ x: x + (bumpy ? (bumpy() - 0.5) * rx * 0.25 : 0), z, y: y - Math.cos(t) * ry, rx: Math.max(1e-4, rx * q * e), rz: Math.max(1e-4, rz * q * e), c }); } this.loft(rings, sides, m);
  }
  rod(ax, a0, a1, u, v, r, c, m = 0, sides = 8, r2 = r) { // along 'x', 'y' or towards -z from a0 to a1, with the other two coordinates u and v
    const s = ax === 'y' ? { x: u, z: v } : ax === 'z' ? { x: u, z: v } : { x: -u, z: v }; // loft's own axes, before it lies down
    const e = 1e-4; this.loft([{ ...s, y: a0, rx: e, c }, { ...s, y: a0, rx: r, c }, { ...s, y: a1, rx: r2, c }, { ...s, y: a1, rx: e, c }], sides, m, ax);
  }
  add(o, dx = 0, dy = 0, dz = 0, turn = 0) { // another shape, moved and turned around the up axis
    const k = this.n, c = Math.cos(turn), s = Math.sin(turn), v = o.v; for (let i = 0; i < v.length; i += WIDE) { const x = v[i], z = v[i + 2], nx = v[i + 3], nz = v[i + 5]; this.v.push(x * c + z * s + dx, v[i + 1] + dy, -x * s + z * c + dz, nx * c + nz * s, v[i + 4], -nx * s + nz * c); for (let j = 6; j < WIDE; j++) this.v.push(v[i + j]); }
    for (const i of o.i) this.i.push(i + k);
  }
}
