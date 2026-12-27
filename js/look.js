// The picture test (look.html). It draws the same slow turn past the sun four ways, and the person says which ones look wrong. So a phone can name the cause of a glitch that no test here can see.
import { Gfx } from './gfx.js';
import { Gfx as Old } from './gfx-old.js'; // the renderer as it was before the gun fixes: hands drawn last, hard shadows on them, lamps that snap on and off
import { Scene } from './scene.js';
import { buildLevel } from './level.js';
import { Game } from './game.js';
const $ = i => document.getElementById(i), WAYS = [['old drawing, hurry on', Old, true], ['old drawing, hurry off', Old, false], ['new drawing, hurry on', Gfx, true], ['new drawing, hurry off', Gfx, false]], LONG = 14, SPOTS = [[0, 14], [-10, 9], [48, -6]], SUN = Math.atan2(-0.62, -0.5);
const level = buildLevel(), res = WAYS.map(w => ({ way: w[0], taps: [], n: 0, slow: 0, ms: 0 })); let k = -1, t0 = 0, last = 0, clock = 0, gl = null, gfx, scene, game, chip = '?', angle = 0;
function setup(i) { // a new canvas each time, because how it's shown is decided when it's made
  gl?.getExtension('WEBGL_lose_context')?.loseContext(); const old = $('view'), c = old.cloneNode(); old.replaceWith(c); const s = Math.min(devicePixelRatio || 1, Math.sqrt(1.15e6 / (innerWidth * innerHeight))); c.width = Math.round(innerWidth * s); c.height = Math.round(innerHeight * s);
  gl = c.getContext('webgl', { alpha: false, antialias: false, depth: true, stencil: false, powerPreference: 'high-performance', desynchronized: WAYS[i][2] }); if (!gl) throw new Error('no 3D here'); res[i].hurry = gl.getContextAttributes().desynchronized; res[i].size = c.width + 'x' + c.height; const d = gl.getExtension('WEBGL_debug_renderer_info'); chip = d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  gfx = new WAYS[i][1](gl); scene = new Scene(gfx, level); game = new Game(level, null, { now: () => clock }); game.sim.timer = 1e9; game.update(1 / 60, { x: 0, y: 0 }); k = i; t0 = last = 0;
}
function frame(t) {
  if (k < 0) return; requestAnimationFrame(frame); if (t - last < 10) return; const r = res[k]; if (!t0) { t0 = last = t; } const ms = t - last, at = (t - t0) / 1000; last = t; if (ms) { r.n++; r.ms += ms; if (ms > 25) r.slow++; }
  if (at > LONG) { if (k + 1 < WAYS.length) setup(k + 1); else return done(); return; }
  const part = LONG / SPOTS.length, i = Math.min(SPOTS.length - 1, Math.floor(at / part)), q = at % part / part, dt = Math.min(0.05, ms / 1000); clock += dt; game.update(dt, { x: 0, y: 0 }); const m = game.me; [m.x, m.z] = SPOTS[i]; m.hp = 100; angle = Math.sin((q * 1.25 - 0.25) * Math.PI * 1.2) * 62; m.yaw = SUN + angle * Math.PI / 180; m.pitch = Math.sin(q * 9) * 0.12; game.look(0);
  scene.draw(game, gl.canvas.width, gl.canvas.height, true); $('top').textContent = `Picture ${k + 1} of ${WAYS.length}`; const b = $('bad'), on = t < b.until; if (b.classList.contains('on') !== on) b.classList.toggle('on', on);
}
function done() { k = -1; $('bad').hidden = true; $('last').hidden = false; $('out').textContent = res.map((r, i) => `${i + 1}. ${r.taps.length ? r.taps.length + ' taps at ' + r.taps.join(' ') : 'fine'}\n   ${r.way}${r.hurry === WAYS[i][2] ? '' : ' (the browser said no)'}, ${Math.round(1000 * r.n / Math.max(1, r.ms))} fps, ${r.slow} slow, ${r.size}`).join('\n') + `\n${chip}\nversion ${document.documentElement.dataset.n || 'local'}`; }
$('go').onclick = () => { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); $('first').hidden = true; $('bad').hidden = false; setTimeout(() => { setup(0); requestAnimationFrame(frame); }, 400); };
$('bad').addEventListener('pointerdown', e => { e.preventDefault(); if (k < 0 || !t0) return; res[k].taps.push(Math.round(angle)); $('bad').until = performance.now() + 250; }); $('copy').onclick = () => navigator.clipboard?.writeText($('out').textContent).then(() => { $('copy').textContent = 'Copied'; }).catch(() => {});
