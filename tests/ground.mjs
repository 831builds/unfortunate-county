// Things on the ground always do something, or say why not
import assert from 'node:assert'; import { buildLevel } from '../js/level.js'; import { Game } from '../js/game.js'; import { DROP } from '../js/sorts.js'; import { GUNS } from '../js/guns.js';
{ let r = 7; Math.random = () => (r = r * 16807 % 2147483647) / 2147483647; }
buildLevel('street'); const level = buildLevel('street'); let t = 0, heard = []; const on = new Proxy({}, { get: (_, k) => (...a) => heard.push([k, ...a]) }), g = new Game(level, null, { now: () => t, on }), run = (s = 0.2) => { for (let i = 0; i < s * 30; i++) { t += 1 / 30; g.me.safe = 9; g.sim.zs.clear(); g.update(1 / 30, { x: 0, y: 0 }); } }, said = k => heard.filter(e => e[0] === k), m = g.me; run(1);
Object.assign(m, { x: 2, z: 100, y: 0, hp: 100 }); g.things = []; run(); let no = 500; const lay = what => { heard = []; const p = { id: 'p' + ++no, no, what, x: m.x + 0.4, y: 0, z: m.z, turn: 0 }; g.things = [p]; g.glow(); return p; }, acts = () => g.acts().filter(a => /^trade/.test(a.id));
const guns = l => { m.have = Object.fromEntries(['bat', ...l].map(k => [k, 1])); m.gun = l[0]; m.last = l[1] || 'bat'; };
// a cop's pistol
guns(['smg']); let p = lay('sidearm'); run(); assert(m.have.pistol && said('parcel')[0][1] === 'sidearm' && !g.lying(p));
m.spare.pistol = 0; p = lay('sidearm'); run(); assert.equal(m.spare.pistol, DROP.shots); assert(!g.lying(p)); m.spare.pistol = 999; p = lay('sidearm'); run(2); assert(g.lying(p)); assert.deepEqual(said('nope'), [['nope', 'shots']], 'says it once'); assert.equal(acts().length, 0);
guns(['smg', 'shotgun', 'magnum']); assert.equal(g.guns.length, g.perk.guns); p = lay('sidearm'); run(); assert(g.lying(p)); assert.equal(acts().length, 1, 'a button when your hands are full'); assert.match(acts()[0].text, /istol/); g.act(acts()[0].id); run(); assert(m.have.pistol && !m.have.smg && m.gun === 'pistol' && !g.lying(p) && g.guns.length === 3); assert(g.sim.arms.some(a => a.gun !== undefined), 'the other one lies there for somebody else');
// a first aid kit
m.x += 9; m.hp = 100; m.bands = g.perk.bands; p = lay('kit'); run(); assert(g.lying(p) && said('nope')[0][1] === 'kit'); m.hp = 40; run(); assert(m.hp > 80 && !g.lying(p));
// a gun somebody put down, and you have one like it
g.sim.arms = []; run(); guns(['shotgun', 'smg']); m.clip.shotgun = 3; m.spare.shotgun = 5; assert(g.leave('shotgun')); m.have.shotgun = 1; m.clip.shotgun = 0; m.spare.shotgun = 0; heard = []; run(); assert.equal(acts().length, 0, 'not the moment you put it down'); const back = m.x; m.x = 2; run(); m.x = back; run(); assert.equal(m.spare.shotgun, 0, 'never by itself, it can be for a friend'); assert.equal(acts().length, 1); assert.equal(acts()[0].icon, 'ammo'); g.act(acts()[0].id); run(); assert.equal(m.spare.shotgun, 8); assert.equal(g.sim.arms.length, 0); assert(said('emptied').length === 1); void GUNS;
console.log('ok  everything on the ground does something or says why not');
