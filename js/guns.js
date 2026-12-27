// What you can hold. Everybody finds their own copy of a gun, so nobody has to argue about the shotgun.
import { Geo, M, hex, shade } from './geo.js';

export const GUNS = {
  pistol: { name: 'Pistol', clip: 12, spare: Infinity, gap: 0.17, reload: 1.15, hurt: 1, rays: 1, spread: 0, far: 60, kick: 0.6, note: 'The one you came with' },
  shotgun: { name: 'Shotgun', clip: 6, spare: 18, box: 12, gap: 0.62, reload: 1.9, hurt: 1, rays: 7, spread: 0.045, far: 22, kick: 1.5, long: true, note: 'Not a precision instrument' },
  rifle: { name: 'Rifle', clip: 24, spare: 48, box: 48, gap: 0.105, reload: 1.6, hurt: 1, rays: 1, spread: 0.008, far: 80, kick: 0.45, auto: true, long: true, note: 'Hold your finger down to keep firing' },
  magnum: { name: 'The Apology', clip: 6, spare: 18, box: 12, gap: 0.62, reload: 2.3, hurt: 3, rays: 1, spread: 0, far: 70, kick: 2.3, big: true, note: 'A revolver. Six very loud apologies' },
  fifty: { name: 'Paperweight .50', clip: 7, spare: 21, box: 14, gap: 0.42, reload: 1.5, hurt: 2.4, rays: 1, spread: 0, far: 70, kick: 1.9, big: true, note: 'A pistol that weighs as much as it looks' },
  smg: { name: 'Stapler', clip: 30, spare: 90, box: 60, gap: 0.075, reload: 1.4, hurt: 0.6, rays: 1, spread: 0.012, far: 40, kick: 0.28, auto: true, note: 'Small holes, many of them' },
};
export const ORDER = ['pistol', 'shotgun', 'rifle', 'magnum', 'fifty', 'smg']; // phones name a gun by its place in this list, so new ones go at the end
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
  } else if (kind === 'nade') {
    g.loft([{ y: -0.045, rx: 0.012, c: green }, { y: -0.036, rx: 0.03, c: green }, { y: 0, rx: 0.038, c: green }, { y: 0.034, rx: 0.028, c: green }, { y: 0.045, rx: 0.012, c: green }], 9, M.metal); g.rod('y', 0.04, 0.066, 0, 0, 0.012, steel, M.metal, 6); g.box(-0.006, 0.05, 0, 0.006, 0.07, 0.045, brass, M.metal); g.box(-0.039, -0.005, -0.012, 0.039, 0.003, 0.012, hex(0xe8c23a), M.plain);
  } else if (kind === 'ammo') {
    g.box(-0.16, 0, -0.1, 0.16, 0.16, 0.1, hex(0x5a6238), M.metal, 0.03); g.box(-0.165, 0.13, -0.105, 0.165, 0.175, 0.105, hex(0x4a522e), M.metal); g.box(-0.05, 0.175, -0.012, 0.05, 0.2, 0.012, dark, M.metal); g.box(-0.1, 0.04, 0.095, 0.1, 0.1, 0.104, hex(0xe8c23a), M.plain);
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
