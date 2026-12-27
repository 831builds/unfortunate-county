// The special ones: what sets each of them apart, and who comes to which stop. Numbers only, their shapes are in body.js and dog.js.
export const TOGA = 5, HATS = 6, BRUTE = 7, SCREAM = 8, MAIL = 9, DOG = 10, DEER = 19, COON = 20, GULL = 21; // places in KINDS. 11 to 18 are the big ones, see bosses.js
export const four = kind => kind === DOG || kind === DEER || kind === COON; // on all fours
export const PLAIN = 5; // the first five are nobody special
// size: how much bigger. hp, top, limb: what the body, the head and an arm or a leg take. hurt: what a blow costs you. bulk: how much wider a shot can hit it. bus: what a blow does to the bus. whole: nothing comes off but the head. sp: speed in meters a second, from and to
const NORMAL = { size: 1, limb: 8, hurt: 11, bulk: 1, bus: 1, reach: 0 };
const SPEC = {
  [BRUTE]: { size: 1.3, hp: 80, top: 46, limb: 22, hurt: 20, bulk: 1.5, bus: 3, reach: 0.4, sp: [0.95, 1.1], armor: 0.35 }, // armor: what gets through to the head and body while it still has both legs
  [SCREAM]: { size: 0.98, hp: 12, top: 8, limb: 8, hurt: 9, bulk: 1, bus: 1, reach: 0, sp: [1.7, 2.0] },
  [MAIL]: { size: 1, hp: 22, top: 12, limb: 8, hurt: 11, bulk: 1, bus: 1, reach: 0, sp: [1.9, 2.1] }, // still in a hurry
  [DOG]: { size: 1, hp: 7, top: 5, limb: 8, hurt: 6, bulk: 1.25, bus: 0, reach: -0.1, sp: [3.9, 4.5], whole: true },
  [DEER]: { size: 1.72, hp: 18, top: 9, limb: 9, hurt: 16, bulk: 1.15, bus: 1, reach: 0.25, sp: [5, 5.6], whole: true }, // it doesn't stop for traffic, or for you
  [COON]: { size: 0.62, hp: 4, top: 3, limb: 5, hurt: 4, bulk: 1.5, bus: 0, reach: -0.25, sp: [3.2, 3.8], whole: true },
  [GULL]: { size: 1.15, hp: 3, top: 2, limb: 3, hurt: 0, bulk: 1.9, bus: 0, reach: 0, sp: [5, 5], whole: true },
  [TOGA]: { ...NORMAL, hp: 17, top: 11, sp: [1.1, 1.6] }, [HATS]: { ...NORMAL, hp: 17, top: 11, sp: [1.1, 1.6] },
};
for (const [i, o] of [[0, {}], [1, { sp: [1.7, 1.8] }], [2, {}], [3, { bulk: 1.9, size: 1.45, sp: [1.7, 1.8] }], [4, { bulk: 1.5 }], [5, { bulk: 1.5, size: 1.45 }], [6, { bulk: 1.5, size: 1.5 }], [7, { size: 1.6 }]]) SPEC[11 + i] = { size: 1.55, hp: 170, top: 130, limb: 99, hurt: 22, bulk: 1.2, bus: 4, reach: 0.65, sp: [1.45, 1.55], whole: true, boss: true, ...o }; // the one at the end of each level, see bosses.js
export const huge = kind => kind === BRUTE || kind > DOG && kind < DEER; // doors are only a suggestion
export const spec = kind => SPEC[kind] || NORMAL;
export const party = kind => kind === TOGA || kind === HATS;
export const YELL = { far: 17, wind: 1.7, last: 9, again: 13, more: 5, fast: 1.45 }; // she sees you from this far, takes this long to get it out, and for this many seconds everything on the street comes running
export const PARCEL = { most: 8, last: 150 };
export const DROPS = { cop: 1, nurse: 2 }, DROP = { often: 0.5, shots: 12, heal: 50 }; // what some of them had on them: a pistol, a first aid kit
// What a package holds: always some ammo, and one more thing
export const inside = id => ['band', 'nades', 'armor', 'wood', 'food'][id * 7 % 5];
// Who comes along with the crowd at stop n (1 is the first). Kinds in the order they show up
export function guests(n, trip, crew, chance) {
  const out = [], add = (k, m = 1) => { for (let i = 0; i < m; i++) out.push(k); }, crowd = m => { for (let i = 0; i < m; i++) out.push(chance() < 0.5 ? TOGA : HATS); }, hard = trip + (crew > 2 ? 1 : 0), pack = (crew > 1 ? 3 : 2) + hard;
  if (n === 1) { crowd(4); add(MAIL); } else if (n === 2) { add(DOG, pack); add(SCREAM); } else if (n === 3) { add(BRUTE); crowd(5 + hard); add(MAIL); } else if (n === 4) { add(SCREAM); add(DOG, pack + 1); add(BRUTE, hard ? 2 : 1); } else { add(MAIL); add(DOG, pack); add(BRUTE, 1 + hard); add(SCREAM); crowd(5 + hard); }
  return out.slice(-24);
}
export const worth = kind => kind === BRUTE ? 4 : 1; // how many ordinary ones it replaces
// Somebody walking the street by themselves, while the bus rolls
export const stray = (n, chance, woods) => { const r = chance(); if (woods && r > 0.82) return DEER; return r < 0.09 ? MAIL : n > 0 && r < 0.2 ? DOG : n > 1 && r < 0.26 ? SCREAM : r < 0.36 ? HATS : -1; };
