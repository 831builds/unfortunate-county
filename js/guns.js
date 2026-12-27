// What you can hold. Everybody finds their own copy of a gun, so nobody has to argue about the shotgun.
import { Geo, M, hex, shade } from './geo.js';

// head, body, limb: what one bullet does there. A zombie's head takes 12, its body 20, an arm or a leg 8 (the fast ones 10, 14 and 8).
// good: how far it keeps its full force, in meters; weak: what is left of it at twice that distance and beyond.
// kickup: how much one shot spoils the next, 1 is the most. settle: seconds until the aim is steady again. loose: how far a shot can stray then. run: the same for walking. A single calm shot goes exactly where you tapped.
export const GUNS = {
  pistol: { name: 'Pistol', clip: 12, spare: 60, box: 36, gap: 0.17, reload: 1.15, head: 6, body: 4, limb: 3, good: 22, weak: 0.7, rays: 1, spread: 0, far: 60, kick: 0.6, kickup: 0.5, settle: 0.5, loose: 0.09, run: 0.025, note: 'The one you came with' },
  shotgun: { name: 'Shotgun', clip: 6, spare: 18, box: 12, gap: 0.62, reload: 1.9, head: 3, body: 3, limb: 2, good: 5, weak: 0.35, rays: 7, spread: 0.045, far: 22, kick: 1.5, kickup: 0, settle: 0.5, loose: 0, run: 0.02, long: true, note: 'Not a precision instrument' },
  rifle: { name: 'Rifle', clip: 24, spare: 48, box: 48, gap: 0.105, reload: 1.6, head: 12, body: 7, limb: 5, good: 60, weak: 1, rays: 1, spread: 0, far: 80, kick: 0.45, kickup: 0.3, settle: 0.5, loose: 0.06, run: 0.015, auto: true, long: true, note: 'Hold your finger down to keep firing' },
  magnum: { name: 'The Apology', clip: 6, spare: 18, box: 12, gap: 0.62, reload: 2.3, head: 30, body: 22, limb: 20, good: 70, weak: 1, rays: 1, spread: 0, far: 70, kick: 2.3, kickup: 1, settle: 1.1, loose: 0.2, run: 0.03, big: true, note: 'A revolver. Six very loud apologies' },
  fifty: { name: 'Paperweight .50', clip: 7, spare: 21, box: 14, gap: 0.42, reload: 1.5, head: 16, body: 10, limb: 9, good: 40, weak: 0.8, rays: 1, spread: 0, far: 70, kick: 1.9, kickup: 1, settle: 0.8, loose: 0.17, run: 0.03, big: true, note: 'A pistol that weighs as much as it looks' },
  smg: { name: 'Stapler', clip: 30, spare: 90, box: 60, gap: 0.075, reload: 1.4, head: 4, body: 2.5, limb: 2, good: 12, weak: 0.5, rays: 1, spread: 0, far: 40, kick: 0.28, kickup: 0.3, settle: 0.5, loose: 0.17, run: 0.04, auto: true, note: 'Small holes, many of them' },
  // things to swing. far: how far they reach. daze: how long it leaves them standing there
  hammer: { name: 'Hammer', melee: true, clip: 1, spare: 0, gap: 0.5, head: 6, body: 4, limb: 3, good: 9, weak: 1, rays: 1, spread: 0, far: 1.75, kick: 0.5, kickup: 0, settle: 0.5, loose: 0, run: 0, daze: 0.75, note: 'The one you came with. Also good for doors' },
  bat: { name: 'Bat', melee: true, clip: 1, spare: 0, gap: 0.62, head: 9, body: 6, limb: 4, good: 9, weak: 1, rays: 1, spread: 0, far: 2.2, kick: 0.7, kickup: 0, settle: 0.5, loose: 0, run: 0, daze: 1.2, note: 'Keeps them at a distance' },
  crowbar: { name: 'Crowbar', melee: true, clip: 1, spare: 0, gap: 0.42, head: 7, body: 5, limb: 4, good: 9, weak: 1, rays: 1, spread: 0, far: 1.9, kick: 0.5, kickup: 0, settle: 0.5, loose: 0, run: 0, daze: 0.7, note: 'Quick, and it opens things' },
  axe: { name: 'Axe', melee: true, clip: 1, spare: 0, gap: 0.95, head: 24, body: 11, limb: 12, good: 9, weak: 1, rays: 1, spread: 0, far: 2, kick: 0.9, kickup: 0, settle: 0.5, loose: 0, run: 0, daze: 0.9, note: 'Slow. Final' },
};
export const CARRY = 3; // guns at once, plus one thing to swing
export const force = (g, part, d) => (part === 0 ? g.head : part === 1 ? g.body : g.limb) * (d <= g.good ? 1 : 1 + (g.weak - 1) * Math.min(1, (d - g.good) / g.good));
export const ORDER = ['pistol', 'shotgun', 'rifle', 'magnum', 'fifty', 'smg', 'hammer', 'bat', 'crowbar', 'axe']; // phones name a gun by its place in this list, so new ones go at the end
export const NADES = { start: 2, most: 5, box: 3, fuse: 1.9, reach: 17, wide: 5.2 };

const steel = hex(0x3c4148), dark = hex(0x1d2024), wood = hex(0x7a4a28), brass = hex(0xc49a3a), green = hex(0x46543a), glove = hex(0x2c2f35);
// Each gun points along -z with the grip at zero. `tip` is where the flash comes out, `hand` where the left hand goes.
export function gunMesh(kind, who) {
  const g = new Geo();
  if (kind === 'pistol') {
    g.box(-0.016, 0.018, -0.17, 0.016, 0.056, 0.035, steel, M.metal, 0.12); g.box(-0.014, 0, -0.15, 0.014, 0.02, 0.03, dark, M.metal); g.rod('z', 0.12, 0.178, 0, 0.038, 0.009, dark, M.metal);
    g.loft([{ y: -0.1, z: 0.03, rx: 0.015, rz: 0.024, c: dark }, { y: -0.09, z: 0.028, rx: 0.017, rz: 0.026, c: dark }, { y: 0.01, z: 0.006, rx: 0.015, rz: 0.025, c: dark }], 8, M.cloth, 'y', 0.5);
    g.box(-0.004, -0.028, -0.052, 0.004, -0.022, -0.012, dark, M.metal); g.box(-0.004, -0.028, -0.056, 0.004, 0.004, -0.05, dark, M.metal); g.box(-0.003, 0.055, -0.16, 0.003, 0.064, -0.15, hex(0xff7a3a), M.glow); g.box(-0.01, 0.055, 0.015, -0.004, 0.063, 0.025, dark, M.metal); g.box(0.004, 0.055, 0.015, 0.01, 0.063, 0.025, dark, M.metal);
    g.tip = [0, 0.038, -0.19]; g.hand = [-0.012, -0.05, 0.02];
  } else if (kind === 'shotgun') {
    g.rod('z', 0.1, 0.62, 0, 0.05, 0.013, steel, M.metal); g.rod('z', 0.1, 0.52, 0, 0.022, 0.012, dark, M.metal); g.box(-0.02, 0.004, -0.12, 0.02, 0.066, 0.08, dark, M.metal, 0.15);
    g.loft([{ y: 0.24, z: 0.018, rx: 0.02, rz: 0.018, c: wood }, { y: 0.25, rx: 0.024, rz: 0.023, c: wood, z: 0.018 }, { y: 0.42, rx: 0.024, rz: 0.023, c: wood, z: 0.018 }, { y: 0.43, rx: 0.018, rz: 0.018, c: wood, z: 0.018 }], 8, M.cloth, 'z');
    g.loft([{ y: -0.36, rx: 0.018, rz: 0.055, z: -0.05, c: dark }, { y: -0.35, rx: 0.02, rz: 0.058, z: -0.05, c: wood }, { y: -0.16, rx: 0.017, rz: 0.034, z: -0.012, c: wood }, { y: -0.06, rx: 0.016, rz: 0.026, z: 0.015, c: wood }], 8, M.cloth, 'z');
    g.box(-0.003, 0.064, -0.61, 0.003, 0.072, -0.6, brass, M.glow); g.tip = [0, 0.05, -0.65]; g.hand = [0, 0.0, -0.33];
  } else if (kind === 'rifle') {
    g.box(-0.02, 0.0, -0.2, 0.02, 0.07, 0.1, green, M.metal, 0.1); g.rod('z', 0.2, 0.56, 0, 0.042, 0.011, dark, M.metal); g.rod('z', 0.5, 0.58, 0, 0.042, 0.016, steel, M.metal); g.box(-0.019, 0.015, -0.42, 0.019, 0.066, -0.2, dark, M.metal, 0.2);
    g.loft([{ y: -0.15, z: -0.075, rx: 0.011, rz: 0.026, c: steel }, { y: -0.07, z: -0.055, rx: 0.012, rz: 0.028, c: steel }, { y: 0.01, z: -0.05, rx: 0.012, rz: 0.028, c: steel }], 8, M.metal, 'y', 0.6); g.loft([{ y: -0.1, z: 0.05, rx: 0.014, rz: 0.022, c: dark }, { y: 0.01, z: 0.03, rx: 0.014, rz: 0.024, c: dark }], 8, M.cloth, 'y', 0.4);
    g.box(-0.016, -0.03, 0.24, 0.016, 0.066, 0.27, dark, M.cloth); g.box(-0.012, 0.02, 0.1, 0.012, 0.05, 0.25, dark, M.metal); g.box(-0.012, 0.07, -0.1, 0.012, 0.1, -0.02, dark, M.metal); g.box(-0.007, 0.078, -0.015, 0.007, 0.094, -0.012, hex(0x59e0c8), M.glow); g.tip = [0, 0.042, -0.6]; g.hand = [0, 0.005, -0.32];
  } else if (kind === 'magnum') { // a long revolver
    const s = hex(0x6a7078), w = hex(0x5a3018); g.rod('z', 0.06, 0.3, 0, 0.05, 0.0135, s, M.metal, 10); g.box(-0.006, 0.062, -0.295, 0.006, 0.071, -0.06, s, M.metal); g.box(-0.008, 0.022, -0.27, 0.008, 0.04, -0.06, s, M.metal, 0.1); g.box(-0.014, 0.008, -0.075, 0.014, 0.068, 0.03, s, M.metal, 0.1); g.rod('z', -0.004, 0.06, 0, 0.036, 0.029, shade(s, 0.7), M.metal, 6);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + 0.52; g.rod('z', 0.055, 0.062, Math.cos(a) * 0.018, 0.036 + Math.sin(a) * 0.018, 0.005, dark, 0, 6); } g.box(-0.004, 0.05, 0.028, 0.004, 0.078, 0.042, s, M.metal); g.box(-0.003, 0.07, -0.292, 0.003, 0.083, -0.278, hex(0xff5a3a), M.glow);
    g.loft([{ y: -0.105, z: 0.062, rx: 0.017, rz: 0.028, c: w }, { y: -0.06, z: 0.046, rx: 0.016, rz: 0.022, c: w }, { y: -0.02, z: 0.026, rx: 0.015, rz: 0.022, c: w }, { y: 0.02, z: 0.018, rx: 0.013, rz: 0.018, c: s }], 9, M.cloth); g.box(-0.004, -0.024, -0.03, 0.004, -0.018, 0.012, s, M.metal); g.box(-0.004, -0.024, -0.034, 0.004, 0.01, -0.028, s, M.metal);
  } else if (kind === 'fifty') { // a slab of a pistol
    const s = hex(0x8c8270); g.box(-0.02, 0.026, -0.235, 0.02, 0.07, 0.045, s, M.metal, 0.18); g.box(-0.0165, 0, -0.215, 0.0165, 0.028, 0.04, shade(s, 0.6), M.metal); g.box(-0.013, 0.068, -0.225, 0.013, 0.078, 0.02, shade(s, 0.75), M.metal, 0.3); g.rod('z', 0.2, 0.246, 0, 0.048, 0.0115, dark, M.metal, 8); for (let k = 0; k < 4; k++) g.box(-0.0205, 0.034, 0.012 + k * 0.008, 0.0205, 0.062, 0.016 + k * 0.008, dark, M.metal);
    g.loft([{ y: -0.115, z: 0.04, rx: 0.019, rz: 0.031, c: dark }, { y: -0.1, z: 0.037, rx: 0.02, rz: 0.032, c: dark }, { y: 0.005, z: 0.012, rx: 0.018, rz: 0.03, c: dark }], 8, M.cloth, 'y', 0.6); g.box(-0.004, -0.03, -0.062, 0.004, -0.024, -0.014, dark, M.metal); g.box(-0.004, -0.03, -0.067, 0.004, 0.004, -0.06, dark, M.metal); g.box(-0.003, 0.077, -0.22, 0.003, 0.087, -0.208, hex(0x7affb0), M.glow); g.box(-0.012, 0.077, 0.006, -0.005, 0.087, 0.016, dark, M.metal); g.box(0.005, 0.077, 0.006, 0.012, 0.087, 0.016, dark, M.metal);
  } else if (kind === 'smg') { // short, square, no manners
    const s = hex(0x34383c); g.box(-0.02, 0.004, -0.2, 0.02, 0.066, 0.07, s, M.metal, 0.1); g.rod('z', 0.2, 0.285, 0, 0.038, 0.013, dark, M.metal, 8); g.box(-0.006, 0.066, -0.05, 0.006, 0.084, -0.03, dark, M.metal); g.box(-0.003, 0.066, -0.19, 0.003, 0.082, -0.182, hex(0xffd23a), M.glow); g.box(-0.013, -0.17, -0.105, 0.013, 0.006, -0.068, dark, M.metal); g.box(0.02, 0.04, -0.12, 0.032, 0.05, -0.105, dark, M.metal);
    g.loft([{ y: -0.1, z: 0.035, rx: 0.015, rz: 0.024, c: dark }, { y: 0.01, z: 0.016, rx: 0.015, rz: 0.025, c: dark }], 8, M.cloth, 'y', 0.5); g.box(-0.016, 0.02, 0.07, -0.01, 0.028, 0.2, dark, M.metal); g.box(0.01, 0.02, 0.07, 0.016, 0.028, 0.2, dark, M.metal); g.box(-0.018, -0.03, 0.195, 0.018, 0.035, 0.208, dark, M.metal);
  } else if (kind === 'hammer') { // things to swing: the grip is at zero, the handle goes up, the business end looks away from you
    g.loft([{ y: -0.09, rx: 0.017, rz: 0.021, c: wood }, { y: 0.02, rx: 0.014, rz: 0.018, c: wood }, { y: 0.26, rx: 0.012, rz: 0.015, c: wood }], 8, M.floor); g.box(-0.018, 0.24, -0.055, 0.018, 0.285, 0.03, steel, M.metal, 0.1); g.rod('z', 0.055, 0.085, 0, 0.262, 0.024, steel, M.metal, 10); for (const s of [-1, 1]) g.box(s * 0.012 - 0.006, 0.25, 0.03, s * 0.012 + 0.006, 0.272, 0.1, steel, M.metal);
  } else if (kind === 'bat') {
    const c = hex(0xb98a50); g.caps = true; g.loft([{ y: -0.13, rx: 0.022, c }, { y: -0.115, rx: 0.022, c }, { y: -0.105, rx: 0.013, c: dark }, { y: 0.12, rx: 0.014, c: dark }, { y: 0.13, rx: 0.015, c }, { y: 0.42, rx: 0.031, c }, { y: 0.66, rx: 0.034, c }, { y: 0.69, rx: 0.02, c }], 10, M.floor);
  } else if (kind === 'crowbar') {
    const c = hex(0x9a2a20); g.loft([{ y: -0.16, rx: 0.012, c }, { y: 0.42, rx: 0.012, c }, { y: 0.47, z: -0.015, rx: 0.012, c }, { y: 0.49, z: -0.05, rx: 0.012, c }, { y: 0.47, z: -0.085, rx: 0.011, c }], 6, M.metal); g.box(-0.013, 0.425, -0.1, 0.013, 0.475, -0.083, steel, M.metal, 0.4); g.box(-0.015, -0.2, -0.008, 0.015, -0.15, 0.008, steel, M.metal);
  } else if (kind === 'axe') {
    g.loft([{ y: -0.16, z: 0.012, rx: 0.016, rz: 0.024, c: wood }, { y: 0.05, rx: 0.013, rz: 0.019, c: wood }, { y: 0.56, z: -0.005, rx: 0.013, rz: 0.019, c: wood }], 8, M.floor); g.box(-0.016, 0.45, -0.04, 0.016, 0.55, 0.045, hex(0x8a2620), M.metal); g.quad([-0.004, 0.41, -0.17], [-0.016, 0.45, -0.03], [-0.016, 0.55, -0.03], [-0.004, 0.59, -0.17], steel, M.metal); g.quad([0.016, 0.45, -0.03], [0.004, 0.41, -0.17], [0.004, 0.59, -0.17], [0.016, 0.55, -0.03], steel, M.metal); g.quad([0.004, 0.41, -0.17], [-0.004, 0.41, -0.17], [-0.004, 0.59, -0.17], [0.004, 0.59, -0.17], hex(0xc8ccd0), M.metal); g.quad([-0.004, 0.59, -0.17], [-0.016, 0.55, -0.03], [0.016, 0.55, -0.03], [0.004, 0.59, -0.17], steel, M.metal); g.quad([-0.016, 0.45, -0.03], [-0.004, 0.41, -0.17], [0.004, 0.41, -0.17], [0.016, 0.45, -0.03], steel, M.metal);
  } else if (kind === 'wood') { // a pile of planks, for doors
    const c = hex(0xb08a54); for (let y = 0; y < 5; y++) for (let k = 0; k < 4; k++) { const e = ((y * 7 + k * 3) % 5) * 0.03, f = 0.85 + ((y * 3 + k * 5) % 4) * 0.08, a = -0.42 + k * 0.215; if (y === 4 && k > 1) continue; g.box(a, y * 0.07 + 0.08, -0.85 + e, a + 0.19, y * 0.07 + 0.14, 0.85 - e, shade(c, f), M.floor); } for (const z of [-0.55, 0.55]) g.box(-0.45, 0, z - 0.05, 0.45, 0.08, z + 0.05, shade(c, 0.5), M.floor);
  } else if (kind === 'boards') { // eight boards, one bone each, one meter long until a door stretches them
    const c = hex(0xb08a54); for (let b = 0; b < 8; b++) { g.bone = b; const f = shade(c, 0.8 + (b * 5 % 4) * 0.1); g.box(-0.5, -0.13, -0.022, 0.5, 0.13, 0.022, f, M.floor); for (const x of [-0.46, 0.44]) for (const y of [-0.07, 0.05]) g.box(x, y, -0.03, x + 0.015, y + 0.03, 0.03, hex(0x3a3a3c), M.metal); } g.bone = 0;
  } else if (kind === 'nade') {
    g.loft([{ y: -0.045, rx: 0.012, c: green }, { y: -0.036, rx: 0.03, c: green }, { y: 0, rx: 0.038, c: green }, { y: 0.034, rx: 0.028, c: green }, { y: 0.045, rx: 0.012, c: green }], 9, M.metal); g.rod('y', 0.04, 0.066, 0, 0, 0.012, steel, M.metal, 6); g.box(-0.006, 0.05, 0, 0.006, 0.07, 0.045, brass, M.metal); g.box(-0.039, -0.005, -0.012, 0.039, 0.003, 0.012, hex(0xe8c23a), M.plain);
  } else if (kind === 'ammo') {
    g.box(-0.16, 0, -0.1, 0.16, 0.16, 0.1, hex(0x5a6238), M.metal, 0.03); g.box(-0.165, 0.13, -0.105, 0.165, 0.175, 0.105, hex(0x4a522e), M.metal); g.box(-0.05, 0.175, -0.012, 0.05, 0.2, 0.012, dark, M.metal); g.box(-0.1, 0.04, 0.095, 0.1, 0.1, 0.104, hex(0xe8c23a), M.plain);
  } else if (kind === 'food') { // two cans of something
    for (const [x, z, c, h] of [[-0.05, 0, 0xb0402a, 0.12], [0.06, 0.03, 0x3a6a8a, 0.1]]) { g.rod('y', 0, h, x, z, 0.042, steel, M.metal, 12); g.rod('y', 0.015, h - 0.015, x, z, 0.0435, hex(c), M.plaster, 12); g.box(x - 0.02, 0.03, z + 0.04, x + 0.02, h - 0.035, z + 0.046, hex(0xe8e0c8), M.plain); }
  } else if (kind === 'band') { // a white box with a red cross
    g.box(-0.13, 0, -0.09, 0.13, 0.11, 0.09, hex(0xe4e2dc), M.plaster, 0.03); g.box(-0.06, 0.11, -0.017, 0.06, 0.114, 0.017, hex(0xc02a20), M.plain); g.box(-0.017, 0.11, -0.06, 0.017, 0.114, 0.06, hex(0xc02a20), M.plain); g.box(-0.04, 0.11, 0.075, 0.04, 0.135, 0.09, dark, M.metal);
  } else if (kind === 'armor') { // a vest, lying on its back
    const c = hex(0x3a4436); g.box(-0.23, 0, -0.28, 0.23, 0.09, 0.24, c, M.cloth, 0.12); for (const x of [-0.19, 0.09]) g.box(x, 0.03, -0.4, x + 0.1, 0.08, -0.26, c, M.cloth, 0.1); for (const x of [-0.17, -0.05, 0.07]) g.box(x, 0.085, 0.02, x + 0.1, 0.13, 0.17, shade(c, 1.3), M.cloth, 0.12); g.box(-0.1, 0.088, -0.18, 0.1, 0.1, -0.1, hex(0xb8b49c), M.plain);
  } else if (kind === 'crate') {
    const c = hex(0x6d5a38); g.box(-0.2, 0, -0.13, 0.2, 0.13, 0.13, c, M.floor); g.box(-0.21, 0, -0.14, -0.17, 0.15, 0.14, hex(0x4e4026), M.floor); g.box(0.17, 0, -0.14, 0.21, 0.15, 0.14, hex(0x4e4026), M.floor);
    const n = gunMesh('nade'); for (const [x, z] of [[-0.1, -0.05], [0, 0.04], [0.1, -0.04]]) g.add(n, x, 0.16, z, x * 9);
  } else if (kind === 'arm') { // the sleeve and hand you see at the bottom of the screen, reaching along -z
    const s = [who?.top ?? 0xc98a2c, who?.skin ?? 0xc58c68].map((h, i) => shade(hex(h), i ? 0.5 : 0.42)); g.loft([{ y: -0.5, rx: 0.062, c: s[0] }, { y: -0.2, rx: 0.053, c: s[0] }, { y: -0.07, rx: 0.045, c: s[0] }, { y: -0.068, rx: 0.036, c: s[0] }], 9, M.cloth, 'z');
    g.loft([{ y: -0.09, rx: 0.03, rz: 0.028, c: s[1], m: M.cloth }, { y: -0.05, rx: 0.03, rz: 0.027, c: s[1], m: M.cloth }, { y: -0.03, rx: 0.037, rz: 0.034, c: glove }, { y: 0.01, rx: 0.042, rz: 0.04, c: glove }, { y: 0.045, rx: 0.038, rz: 0.036, c: glove }, { y: 0.065, rx: 0.02, rz: 0.02, c: glove }], 9, M.cloth, 'z');
    for (const k of [0, 1, 2, 3]) g.ball(-0.034, 0.026 - k * 0.019, -0.025, 0.016, 0.011, 0.024, glove, M.cloth, 6, 4);
  }
  return g;
}
