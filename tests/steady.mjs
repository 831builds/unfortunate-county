// Stands all over the map, turns past the sun in small steps and watches the gun and the hands: no part of them may jump from light to dark. usage: xvfb-run -a node tests/steady.mjs [0-3]   (a quarter of the map each)
import { createRequire } from 'node:module'; const req = createRequire('/home/user/tools/'); import assert from 'node:assert'; const D = new URL('../js/', import.meta.url).href;
const { Gfx } = await import(D+'gfx.js'), { Scene } = await import(D+'scene.js'), { buildLevel } = await import(D+'level.js'), { Game } = await import(D+'game.js'), { seeded } = await import(D+'math.js');
const W = 206, H = 390, gl = req('gl')(W, H, { preserveDrawingBuffer: true }), gfx = new Gfx(gl), level = buildLevel(), scene = new Scene(gfx, level); let clock = 0; const g = new Game(level, null, { now: () => clock, chance: seeded(7) }); g.aspect = W / H; g.sim.timer = 1e9;
const px = new Uint8Array(W * H * 4), read = () => { gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); return px.slice(); };
const put = gfx.sparks.bind(gfx); gfx.sparks = () => {};
const shot = () => { scene.draw(g, W, H, true); return read(); };

// Walks a grid over the map, turns through the sun in small steps, and counts gun and hand pixels that jump between two pictures that should look the same
const part = +process.argv[2] || 0, sun = Math.atan2(-0.62, -0.5), HANDS = g.hands.bind(g); let mask = null; const spots = []; for (let x = -30; x <= 76; x += 6) for (let z = -30; z <= 30; z += 6) spots.push([x + .5, z + .5]);
const row = []; let shotsN = 0, flick = 0;
const place = (X, Z, a) => { clock += 1 / 60; g.me.x = X; g.me.z = Z; g.me.phase = 0; g.me.pace = 0; g.me.yaw = sun + a * Math.PI / 180; g.me.pitch = 0; g.point = null; g.ay = g.ap = 0; g.look(0); };
g.update(1 / 60); place(0, 14, 0); { const b = shot(); g.hands = () => []; const c = shot(); g.hands = HANDS; mask = []; const hit = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) hit[i] = Math.abs(b[i * 4] - c[i * 4]) + Math.abs(b[i * 4 + 1] - c[i * 4 + 1]) > 20 ? 1 : 0; for (let v = 2; v < H - 2; v++) for (let u = 2; u < W - 2; u++) if (hit[v * W + u] && hit[v * W + u - 2] && hit[v * W + u + 2] && hit[(v - 2) * W + u] && hit[(v + 2) * W + u]) mask.push(v * W + u); }

for (let k = part; k < spots.length; k += 4) { const [X, Z] = spots[k]; let last = null, worst = 0, sum = 0, n = 0; for (let a = -70; a <= 70; a += 2) { place(X, Z, a); const b = shot(), cur = mask.map(i => b[i * 4] * .3 + b[i * 4 + 1] * .6 + b[i * 4 + 2] * .1); if (last) { let big = 0; for (let i = 0; i < cur.length; i++) if (Math.abs(cur[i] - last[i]) > 18) big++; big /= cur.length; sum += big > .04; n++; worst = Math.max(worst, big); } last = cur; } row.push([X, Z, worst, sum]); shotsN += n; flick += sum; }
assert.equal(flick, 0, 'jumps at ' + row.filter(r => r[3]).map(r => r.slice(0, 2)).join('  ')); console.log(`steady: all good, ${shotsN} small turns at ${row.length} places`); process.exit(0);
