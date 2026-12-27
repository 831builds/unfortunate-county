// The guns nobody made as guns: a chainsaw, a nail gun, a leaf blower and a T-shirt cannon. Two of them lie somewhere in every level.
import { M, hex, shade } from './geo.js';
import { seeded } from './math.js';
// quiet: no flash and no bright line. odd: survivors won't take one, they have standards. air: it pushes instead of hurting
export const WEIRD = {
  chainsaw: { clip: 90, spare: 90, box: 90, gap: 0.1, reload: 1.7, head: 3, body: 2.6, limb: 3.4, good: 9, weak: 1, rays: 1, spread: 0, far: 2.15, kick: 0.16, kickup: 0, settle: 0.5, loose: 0, run: 0, auto: true, long: true, quiet: true, odd: true, near: true, daze: 0.3 },
  nailer: { clip: 40, spare: 80, box: 60, gap: 0.13, reload: 1.3, head: 4, body: 2.6, limb: 2.6, good: 9, weak: 0.4, rays: 1, spread: 0, far: 20, kick: 0.3, kickup: 0.22, settle: 0.4, loose: 0.1, run: 0.03, auto: true, quiet: true, odd: true, daze: 0.35 },
  blower: { clip: 60, spare: 60, box: 60, gap: 0.2, reload: 1.2, head: 0, body: 0, limb: 0, good: 9, weak: 1, rays: 1, spread: 0, far: 7, kick: 0.08, kickup: 0, settle: 0.5, loose: 0, run: 0, auto: true, long: true, quiet: true, odd: true, air: true, near: true },
  tees: { clip: 1, spare: 14, box: 8, gap: 0.4, reload: 0.95, head: 9, body: 7, limb: 5, good: 14, weak: 0.6, rays: 1, spread: 0, far: 32, kick: 1.5, kickup: 0, settle: 0.5, loose: 0, run: 0.02, long: true, quiet: true, odd: true, daze: 3.5 },
};
export const BLOW = { far: 8, cone: 0.8, push: 0.62 }; // how far the air gets, how wide (the cosine), and how much one puff moves a zombie right in front of it, in meters
export const WGRIP = { chainsaw: [0, 0.07, -0.08], nailer: [-0.022, -0.055, 0.035], blower: [-0.02, 0.06, 0.02], tees: [0, -0.02, -0.26] }, WLEFT = { chainsaw: [-0.02, 0.075, -0.05], nailer: [-0.034, -0.06, 0.035], blower: [-0.03, 0.08, 0.0], tees: [-0.02, -0.05, -0.3] }, WTIP = { chainsaw: [0, 0.03, -0.6], nailer: [0, 0.045, -0.2], blower: [0, 0.0, -0.78], tees: [0, 0.05, -0.62] };
export function strew(seed, homes, lay) { // two of the four, in two different houses
  const R = seeded(seed * 611 + 5), mix = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; }, at = mix(homes); mix(Object.keys(WEIRD)).slice(0, 2).forEach((g, i) => { for (let k = 0; k < at.length; k++) if (lay(at[(k + i * 2) % at.length], ['gun', 'big', 'floor'], g, 'gun')) break; });
}
const dark = hex(0x1d2024), steel = hex(0x8a9096);
export function weirdMesh(kind, g) {
  if (kind === 'chainsaw') {
    const c = hex(0xd8622a); g.box(-0.055, -0.03, -0.1, 0.05, 0.085, 0.13, c, M.metal, 0.12); g.box(-0.058, -0.035, -0.02, -0.05, 0.06, 0.1, dark, M.metal); g.box(-0.012, 0.0, -0.6, 0.012, 0.06, -0.08, steel, M.metal); g.rod('x', -0.012, 0.012, 0.03, -0.6, 0.03, steel, M.metal, 12);
    for (let i = 0; i < 17; i++) for (const y of [0.063, -0.005]) g.box(-0.009, y - 0.006, -0.6 + i * 0.03, 0.009, y + 0.007, -0.584 + i * 0.03, dark, M.metal, 0.3); g.rod('x', -0.07, 0.06, 0.125, -0.06, 0.012, dark, M.cloth, 8); for (const x of [-0.065, 0.055]) g.rod('y', 0.04, 0.125, x, -0.06, 0.011, dark, M.cloth, 6);
    g.box(-0.02, -0.04, 0.12, 0.02, -0.015, 0.26, dark, M.cloth); g.box(-0.02, 0.05, 0.12, 0.02, 0.075, 0.26, dark, M.cloth); g.box(-0.02, -0.04, 0.24, 0.02, 0.075, 0.27, dark, M.cloth); g.box(-0.05, 0.085, 0.02, 0.02, 0.1, 0.09, hex(0xe8e0c8), M.plain); // a sticker that says who to call
  } else if (kind === 'nailer') {
    const c = hex(0xe0b020); g.box(-0.024, 0.02, -0.13, 0.024, 0.075, 0.07, c, M.metal, 0.12); g.box(-0.018, -0.045, -0.17, 0.018, 0.075, -0.12, dark, M.metal, 0.1); g.rod('z', 0.165, 0.2, 0, 0.045, 0.01, steel, M.metal, 8); g.box(-0.012, -0.12, -0.15, 0.012, -0.04, -0.03, steel, M.metal, 0.1); g.box(-0.013, -0.13, -0.155, 0.013, -0.1, -0.02, dark, M.metal);
    g.loft([{ y: -0.12, z: 0.045, rx: 0.018, rz: 0.03, c: dark }, { y: -0.02, z: 0.02, rx: 0.017, rz: 0.027, c: dark }, { y: 0.03, z: 0.01, rx: 0.018, rz: 0.03, c }], 8, M.cloth, 'y', 0.5); g.box(-0.028, -0.17, 0.0, 0.028, -0.115, 0.095, dark, M.metal, 0.1); g.box(-0.02, 0.075, -0.09, 0.02, 0.09, 0.03, dark, M.metal, 0.2);
  } else if (kind === 'blower') {
    const c = hex(0x3a7a4a); g.box(-0.075, -0.07, -0.08, 0.075, 0.07, 0.14, c, M.metal, 0.2); g.rod('x', -0.085, 0.085, 0, 0.03, 0.055, dark, M.metal, 12); g.rod('z', 0.06, 0.3, 0, 0, 0.042, dark, M.metal, 10); g.rod('z', 0.28, 0.68, 0, 0, 0.036, shade(dark, 1.5), M.metal, 10); g.box(-0.055, -0.024, -0.78, 0.055, 0.024, -0.66, dark, M.metal);
    g.box(-0.016, 0.11, -0.06, 0.016, 0.135, 0.12, dark, M.cloth); for (const z of [-0.05, 0.11]) g.box(-0.014, 0.06, z - 0.01, 0.014, 0.12, z + 0.01, dark, M.cloth); g.box(-0.05, -0.04, 0.14, 0.05, 0.05, 0.19, dark, M.metal, 0.1);
  } else { // tees
    const w = hex(0xe8e4d8), r = hex(0xb83a3a); g.caps = true; g.rod('z', -0.04, 0.6, 0, 0.05, 0.05, w, M.metal, 14); for (const z of [0.06, 0.3, 0.52]) g.rod('z', z, z + 0.05, 0, 0.05, 0.053, r, M.metal, 14); g.rod('z', 0.55, 0.605, 0, 0.05, 0.041, hex(0xe0b04a), M.cloth, 10); g.rod('z', -0.16, 0.26, 0, -0.06, 0.036, r, M.metal, 10); g.rod('z', 0.26, 0.3, 0, -0.06, 0.018, steel, M.metal, 8);
    g.loft([{ y: -0.15, z: 0.06, rx: 0.015, rz: 0.024, c: dark }, { y: -0.03, z: 0.035, rx: 0.015, rz: 0.026, c: dark }], 8, M.cloth, 'y', 0.4); g.box(-0.014, -0.02, 0.06, 0.014, 0.07, 0.24, dark, M.cloth);
  } return g;
}
export function teeMesh(g) { // a shirt, size XL, lying flat around zero. It gets draped over whatever it hits
  const c = hex(0xe0b04a), d = hex(0x8a3a34); g.box(-0.2, -0.012, -0.24, 0.2, 0.012, 0.26, c, M.cloth, 0.06); for (const s of [-1, 1]) g.box(s > 0 ? 0.18 : -0.34, -0.012, -0.24, s > 0 ? 0.34 : -0.18, 0.012, -0.08, c, M.cloth, 0.05); g.box(-0.11, 0.012, -0.1, 0.11, 0.016, 0.04, d, M.cloth); for (let k = 0; k < 3; k++) g.box(-0.08, 0.016, -0.08 + k * 0.035, 0.08 - k * 0.03, 0.019, -0.062 + k * 0.035, hex(0xe8e4d8), M.cloth); return g;
}
export function hoodMesh(g) { // the same shirt once it's over somebody's head
  const c = hex(0xe0b04a); g.caps = true; g.loft([{ y: -0.08, rx: 0.17, rz: 0.17, c }, { y: 0.06, rx: 0.135, rz: 0.15, c }, { y: 0.2, rx: 0.12, rz: 0.14, c }, { y: 0.3, rx: 0.09, rz: 0.11, c }, { y: 0.335, rx: 0.02, rz: 0.02, c }], 12, M.cloth); g.box(-0.1, 0.05, -0.165, 0.1, 0.16, -0.135, hex(0x8a3a34), M.cloth); for (const s of [-1, 1]) g.box(s > 0 ? 0.12 : -0.27, -0.02, -0.05, s > 0 ? 0.27 : -0.12, 0.05, 0.06, shade(c, 0.85), M.cloth, 0.1); return g;
}
