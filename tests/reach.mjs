// Can a person walk to every spot where a survivor might hide, from the road, without squeezing? A window doesn't count. usage: node tests/reach.mjs [level ...]
import assert from 'node:assert'; import { buildLevel, homes, flow, blockedCells, cellOf } from '../js/level.js'; import { Sim } from '../js/sim.js'; import { seeded } from '../js/math.js';
const ids = process.argv.slice(2); for (const id of ids.length ? ids : 'street grove acre field river fair timber harbor'.split(' ')) {
  const level = buildLevel(id), s = new Sim(level, seeded(1)), H = homes(), free = blockedCells(level.walk.filter(q => q.door === undefined), 0.34); let n = 0;
  H.forEach((h, i) => { const F = [0, 6, -6].map(d => flow(free, 3.4, h.door.z + d).slice()), l = s.spotsIn(i); assert(l.length, `${id}: nowhere to hide in house ${i}`); for (const [, x, z, y] of l) { n++; assert(F.some(f => f[cellOf(x, z, y)] < 65535), `${id}: house ${i}, ${x} ${z} ${y}`); } });
  console.log('ok ', id, n, 'spots');
}
