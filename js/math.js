// Small vector and matrix helpers. A "bone" is 12 numbers: three rows of a 3x4 matrix, so it goes to the graphics chip as three vec4s.
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, k) => a + (b - a) * k;
export const TAU = Math.PI * 2;
export const wrapAngle = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
export const turnTo = (a, b, most) => a + clamp(wrapAngle(b - a), -most, most);
export const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// out[o..o+12] = parent[p..p+12] * translate(x, y, z) * rotateY(ry) * rotateX(rx) * rotateZ(rz)
export function joint(out, o, parent, p, x, y, z, rx = 0, ry = 0, rz = 0) {
  const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  const m00 = c * e + d * b * f, m01 = -c * f + d * b * e, m02 = d * a;
  const m10 = a * f, m11 = a * e, m12 = -b;
  const m20 = -d * e + c * b * f, m21 = d * f + c * b * e, m22 = c * a;
  for (let r = 0; r < 3; r++) {
    const i = p + r * 4, A = parent ? parent[i] : +(r === 0), B = parent ? parent[i + 1] : +(r === 1), C = parent ? parent[i + 2] : +(r === 2), D = parent ? parent[i + 3] : 0, k = o + r * 4;
    out[k] = A * m00 + B * m10 + C * m20;
    out[k + 1] = A * m01 + B * m11 + C * m21;
    out[k + 2] = A * m02 + B * m12 + C * m22;
    out[k + 3] = A * x + B * y + C * z + D;
  }
}

// Column-major 4x4 for the camera. `shift` moves the horizon up the screen (0.2 = a fifth of half a screen) without tilting the view.
export function camera(out, cam, aspect, near = 0.05, far = 160) {
  const { tanX, tanY } = lens(aspect), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch);
  // right, up and back directions of the camera. Yaw 0 looks along -z, and a bigger yaw turns right.
  const rx = cy, rz = sy, bx = -sy * cp, by = -sp, bz = cy * cp, ux = sy * sp * -1, uy = cp, uz = cy * sp;
  const fx = 1 / tanX, fy = 1 / tanY, a = (far + near) / (near - far), b = 2 * far * near / (near - far), s = cam.shift || 0;
  const row = (X, Y, Z) => [X, Y, Z, -(X * cam.x + Y * cam.y + Z * cam.z)];
  const R = row(rx, 0, rz), U = row(ux, uy, uz), B = row(bx, by, bz);
  for (let i = 0; i < 4; i++) {
    out[i * 4] = R[i] * fx;
    out[i * 4 + 1] = U[i] * fy - s * B[i];
    out[i * 4 + 2] = B[i] * a + (i === 3 ? b : 0);
    out[i * 4 + 3] = -B[i];
  }
  return out;
}
// How wide the view is. Upright phones get a wide enough side to side view, and big screens don't get a fish eye.
export function lens(aspect) {
  let tanX = Math.tan(27 * Math.PI / 180), tanY = tanX / aspect;
  const most = Math.tan(47 * Math.PI / 180), least = Math.tan(33 * Math.PI / 180);
  if (tanY > most) { tanY = most; tanX = tanY * aspect; } else if (tanY < least) { tanY = least; tanX = tanY * aspect; }
  return { tanX, tanY };
}
// From a point on the screen (-1 to 1, up is positive) to a direction in the world
export function rayAt(cam, aspect, sx, sy, out = [0, 0, 0]) {
  const { tanX, tanY } = lens(aspect), s = cam.shift || 0, X = sx * tanX, Y = (sy - s) * tanY;
  const siny = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch);
  let x = cy * X - siny * sp * Y + siny * cp, y = cp * Y + sp, z = siny * X + cy * sp * Y - cy * cp;
  const l = Math.hypot(x, y, z); out[0] = x / l; out[1] = y / l; out[2] = z / l; return out;
}
// The other way round: where a point in the world shows on the screen, or null when it's behind you
export function project(vp, x, y, z) {
  const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; if (w < 0.05) return null;
  return [(vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w, (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w, w];
}
// Seeded chance, the same on every phone
export const seeded = s => () => { s = Math.imul(s ^ s >>> 15, s | 1); s ^= s + Math.imul(s ^ s >>> 7, s | 61); return ((s ^ s >>> 14) >>> 0) / 4294967296; };
// Boxes: x0, y0, z0, x1, y1, z1
export function hitBox(s, o, d, most) { // how far along the ray, or `most` if it misses
  let a = 0, b = most; for (let i = 0; i < 3; i++) { const q = 1 / (d[i] || 1e-12); let t0 = (s[i] - o[i]) * q, t1 = (s[i + 3] - o[i]) * q; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } if (t0 > a) a = t0; if (t1 < b) b = t1; if (a > b) return most; } return a;
}
