// The four people you can be. Everybody can do everything; each of them does one thing better.
import { CREW } from './body.js';
const PLAIN = { fast: 1, breath: 1, back: 1, nail: 1, fix: 1, patch: 1, wrap: 1, share: 0, up: 1, guns: 3, ammo: 1, wood: 12, bands: 3, nades: 5, start: {} };
export const PEOPLE = [
  { id: 'dot', icon: 'run', fast: 1.1, breath: 1.7, back: 1.35 }, // delivers papers, or did. Runs longer and faster
  { id: 'hank', icon: 'hammer', nail: 0.5, fix: 2, patch: 2, wood: 20, start: { wood: 6 } }, // boards, the bus and road blocks: all twice as quick
  { id: 'pilar', icon: 'band', wrap: 0.5, share: 45, up: 2, bands: 5, start: { bands: 2 } }, // a school nurse: her bandage does everybody near her, and she gets people up twice as fast
  { id: 'lou', icon: 'ammo', guns: 4, ammo: 1.5, nades: 8, start: { nades: 4 } }, // moves pianos. A fourth gun, and half again as much of everything
].map(p => ({ ...PLAIN, ...p }));
export const NEAR = 4.5; // how far a shared bandage reaches
export const who = n => PEOPLE[n] || PLAIN;
// What they look like. The shirt is the color of the seat, so you still know who is who
const WEAR = [
  { legs: 0x2c3040, skin: 0xb98260, shoe: 0xd8dce0, hair: 0x2a1c16, shorts: 0x2c3040, band: 0xe8e4d8, bare: 1, pack: 0 },
  { legs: 0x3d4a5c, skin: 0xd8a482, shoe: 0x5a4230, hair: 0x8c8880, vest: 1, hat: 0xe0b83a, pack: 0, belt: 1 },
  { legs: 0x3f6f78, skin: 0x9a6448, shoe: 0xe4e6e8, hair: 0x1c1512, long: 1, bag: 0xd8d4cc, pack: 0 },
  { legs: 0x4a4038, skin: 0x7a4e38, shoe: 0x2a2522, hair: 0x14100e, cap: 0x35302c, pack: 0x4a5236, bare: 1 },
];
export const deadOf = (n, seat, skin) => ({ ...lookOf(n, seat), skin, alive: 0, legs: WEAR[n]?.shorts ? skin : lookOf(n, seat).legs }); // the same person, a little later
export const lookOf = (n, seat) => { const w = WEAR[n]; return w ? { ...CREW[seat], cap: 0, ...w, legs: w.shorts ? w.skin : w.legs, alive: 1 } : CREW[seat]; };
