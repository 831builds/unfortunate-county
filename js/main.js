// Puts everything on the page: the picture, the fingers, the buttons and the rooms.
import { Gfx, Pace } from './gfx.js';
import { Scene } from './scene.js';
import { buildLevel } from './level.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { Net, SEATS, newCode, cleanCode, cleanName, readLink, denied } from './net.js';
import { Voice, phoneIO, toneIO } from './voice.js';
import { online } from './online.js';
import { GUNS, ORDER } from './guns.js';
import { TINT, B } from './body.js';
import { REST, FIGHT, OVER, DEAD } from './sim.js';
import * as audio from './audio.js';
import * as W from './words.js';
import { Bot } from './bot.js';

const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), who = Q.get('who'), now = () => performance.now() / 1000;
const keep = { get(k, d) { try { const v = localStorage.getItem('county.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('county.' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const coarse = matchMedia('(pointer: coarse)').matches, iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, asApp = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
const level = buildLevel(), canvas = $('view'); let gfx, scene, pace, game, net = null, voice = null, mode = 'front', bot = null, wide = 0, tall = 0, sayTo = 0, waiting = false; // `waiting`: the host is still sending invites, so nothing comes yet

// --- the picture ---
function graphics() {
  const o = { alpha: false, antialias: false, depth: true, stencil: false, powerPreference: 'high-performance', desynchronized: true }, gl = canvas.getContext('webgl', o) || canvas.getContext('experimental-webgl', o); if (!gl && Q.has('blind')) { gfx = { draws: 0 }; pace = new Pace(gfx); fit(true); return true; } if (!gl) { broken('This browser can\'t draw 3D pictures. Try another one.'); return false; }
  gfx = new Gfx(gl); scene = new Scene(gfx, level); pace = new Pace(gfx); fit(true); return true;
}
function broken(t) { $('broken').hidden = false; $('broken').textContent = t; }
function fit(force) { // big enough to look good, small enough for an older phone
  const w = innerWidth, h = innerHeight; if (!force && w === wide && h === tall) return; wide = w; tall = h; const base = Math.min(devicePixelRatio || 1, Math.sqrt(1.15e6 / (w * h))), k = base * pace.scale; canvas.width = Math.max(2, Math.round(w * k)); canvas.height = Math.max(2, Math.round(h * k)); input.size(w, h);
}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gfx = null; }); canvas.addEventListener('webglcontextrestored', () => graphics());

// --- what happens in the game, as sound and words ---
const place = p => { const dx = p.x - game.me.x, dz = p.z - game.me.z, d = Math.hypot(dx, dz); return { pan: d < 0.3 ? 0 : (dx * Math.cos(game.me.yaw) + dz * Math.sin(game.me.yaw)) / d * 0.8, far: Math.min(1, 1.6 / (1 + d * 0.16)) }; };
const say = (t, s = 3) => { const e = $('say'); e.textContent = t; e.classList.add('on'); sayTo = now() + s; };
let marked = [0, 0]; const mark = head => { const m = $('mark'); m.className = ''; void m.offsetWidth; m.style.left = marked[0] + 'px'; m.style.top = marked[1] + 'px'; m.className = 'on' + (head ? ' head' : ''); };
const buzz = n => { try { navigator.vibrate?.(n); } catch { /* no motor */ } }, crowd = () => net?.code && SEATS.some(s => s !== net.seat && net.live(s, 6));
const on = {
  shot: (g, at, mine) => audio.play(g, mine ? { far: 0.75 } : { ...place(at), far: place(at).far * 0.7 }), step: at => audio.play('step', at === game.me ? { far: 0.6 } : place(at)), empty: () => audio.play('empty'), reload: () => audio.play('reload'), ready: () => audio.play('ready'), gun: () => audio.play('ready', { far: 0.5 }),
  hit: part => { mark(part === 'head'); audio.play(part === 'head' ? 'head' : 'thud', { far: 0.7 }); }, off: (v, part, x, z) => { const b = v.bones, o = [B.head, B.chest, B.uaL, B.uaR, B.thL, B.thR][part] * 12; game.fx.blood(b[o + 3], b[o + 7], b[o + 11], x, z, 14, 1.4); scene?.loose(game, v, part, x, z); audio.play('rip', place(v)); }, dead: v => { audio.play('thud', place(v)); setTimeout(() => game.fx.stain(v.x + v.hx * 0.6, v.z + v.hz * 0.6, 0.55), 650); }, lunge: v => audio.play('lunge', place(v)),
  ow: () => { audio.play('bite'); buzz(60); }, down: () => { audio.play('down'); buzz([90, 60, 160]); say(crowd() ? W.DOWN.crew : W.DOWN.alone, 6); }, up: () => { audio.play('up'); say('Up again. Act natural.'); }, toss: () => audio.play('toss'), clink: (n, h) => audio.play('clink', { ...place(n), far: place(n).far * Math.min(1, h / 5) }), bang: n => { audio.play('bang', place(n)); buzz(40); }, got: k => { audio.play('got'); say(W.GOT[k]); buttons(); }, again: () => { say('Take two.'); buttons(); },
  phase: (p, w, fresh) => { if (p === FIGHT && fresh) { audio.play('wave'); say(W.wave(w), 4); } else if (p === REST && w) { audio.play('clear'); say(W.CLEAR[(w - 1) % W.CLEAR.length], 4); } else if (p === OVER) say(crowd() ? W.DOWN.all : W.DOWN.alone, 6); }, voice: (s, m) => voice?.hear(s, m),
};
const input = new Input({ aim: (x, y) => game.aim(x, y), fire: a => { if (mode !== 'play') return; marked = [(a.at[0] + 1) / 2 * wide, (1 - a.at[1]) / 2 * tall]; game.fire(a); }, turn: (x, y) => { if (mode === 'play') game.steer(x, y); }, auto: () => mode === 'play' && !!GUNS[game.me.gun].auto && !game.armed });
input.speed = keep.get('turning', 1); game = new Game(level, null, { on });

// --- the buttons on the screen ---
const text = (e, t) => { if (e.textContent !== t) e.textContent = t; }, cls = (e, c, v) => { if (e.classList.contains(c) !== v) e.classList.toggle(c, v); };
function buttons() { for (const b of document.querySelectorAll('.gun')) { b.hidden = !game.me.have[b.dataset.gun] || Object.keys(game.me.have).length < 2; cls(b, 'on', game.me.gun === b.dataset.gun); } }
function press(id, f) { const e = typeof id === 'string' ? $(id) : id; e.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); audio.wake(); f(ev); }); e.addEventListener('click', ev => { if (ev.detail === 0) f(ev); }); } // answers the finger going down, and the keyboard
press('menu', () => pause()); press('ammo', () => game.reload()); press('nade', () => { const m = game.me; if (m.nades > 0 && !m.down) { game.armed = !game.armed; audio.play('tick'); if (game.armed) say('Tap where it should go.', 2); } }); for (const b of document.querySelectorAll('.gun')) press(b, () => { game.armed = false; game.pick(b.dataset.gun); buttons(); });
{ const m = $('mic'); let held = null; m.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio.wake(); held = e.pointerId; try { m.setPointerCapture(held); } catch { /* gone */ } voice ? voice.press() : say(W.VOICE.alone); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) m.addEventListener(k, e => { if (e.pointerId === held) { held = null; voice?.release(); } }); }
function hud() {
  const m = game.me, g = GUNS[m.gun], t = now(); if (sayTo && t > sayTo) { $('say').classList.remove('on'); sayTo = 0; }
  text($('wave'), !game.wave ? game.timer > 60 ? 'Nothing comes until the host starts' : `They arrive in ${Math.max(0, Math.ceil(game.timer))}` : game.phase === REST ? `Next wave in ${Math.max(0, Math.ceil(game.timer))}` : game.phase === OVER ? `You made it to wave ${game.wave}` : `Wave ${game.wave} · ${game.left + [...game.views.values()].filter(v => v.st !== DEAD).length} left`);
  const hp = $('hp'); hp.firstChild.style.width = Math.ceil(m.down ? m.up * 100 : m.hp) + '%'; cls(hp, 'bad', m.hp < 35 && !m.down); $('hurt').style.opacity = m.down ? 0.85 : Math.max(0, 1 - m.hp / 70) * 0.8 + (m.calm < 0.25 ? 0.35 : 0);
  const sp = m.spare[m.gun], s = m.reload > 0 ? 'Reloading' : `${m.clip[m.gun]} / ${sp === Infinity ? '∞' : sp}`; text($('ammo'), s); cls($('ammo'), 'low', m.clip[m.gun] <= g.clip / 4); text($('nade').querySelector('b'), String(m.nades)); cls($('nade'), 'none', !m.nades); cls($('nade'), 'on', !!game.armed);
  const st = $('stick'), k = input.stick; st.style.display = k ? 'block' : 'none'; if (k) { st.style.left = k.x + 'px'; st.style.top = k.y + 'px'; const l = Math.max(1, Math.hypot(k.dx, k.dy)); st.firstChild.style.transform = `translate(${k.dx / l * 42}px, ${k.dy / l * 42}px)`; }
  const mic = $('mic'); cls(mic, 'alone', !crowd()); cls(mic, 'on', voice?.state === 'on'); cls(mic, 'opening', voice?.state === 'opening'); mic.style.setProperty('--l', Math.min(1, (voice?.level || 0) * 2).toFixed(2)); if (t > hud.crew) { hud.crew = t + 0.25; mates(); if (game.me.gun !== hud.gun) { hud.gun = game.me.gun; buttons(); } }
} hud.crew = 0;
function mates() {
  const box = $('crew'); if (!net?.code) { if (box.firstChild) box.replaceChildren(); return; } const list = SEATS.filter(s => net.mates[s]); while (box.children.length > list.length) box.lastChild.remove(); while (box.children.length < list.length) { const d = document.createElement('div'); d.innerHTML = '<i></i><span></span><em><b></b></em>'; box.append(d); }
  list.forEach((s, i) => { const d = box.children[i], c = game.crew[s], q = net.mates[s], here = c?.shown; d.className = 'mate' + (c?.isDown && here ? ' down' : '') + (voice?.talking(s) ? ' talk' : '') + (here ? '' : ' gone'); d.firstChild.style.background = TINT[SEATS.indexOf(s)]; text(d.children[1], (q.name || 'Somebody') + (q.v !== 1 ? ' (needs to reload the page)' : here ? c.isDown ? ' is down' : '' : c?.raw ? ' is away' : ' is joining')); d.children[2].firstChild.style.width = (here ? c.hp : 0) + '%'; });
}

// --- fingers, mouse and keys ---
canvas.addEventListener('pointerdown', e => { e.preventDefault(); audio.wake(); if (mode !== 'play' || e.button > 0) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* gone */ } hint(); input.down(e.pointerId, e.clientX, e.clientY, now(), e.pointerType === 'mouse'); });
canvas.addEventListener('pointermove', e => { const l = e.getCoalescedEvents?.() || []; for (const q of l.length ? l : [e]) input.move(e.pointerId, q.clientX, q.clientY, (q.timeStamp || e.timeStamp) / 1000); }); canvas.addEventListener('pointerup', e => input.up(e.pointerId, now())); canvas.addEventListener('pointercancel', e => input.up(e.pointerId, now(), true));
for (const k of ['touchstart', 'touchmove', 'touchend']) document.addEventListener(k, e => { if (e.target === canvas || mode === 'play' && !e.target.closest?.('.sheet') || e.touches.length > 1) e.cancelable && e.preventDefault(); }, { passive: false }); // no pull to reload, no swipe back, no zoom
for (const k of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(k, e => e.preventDefault());
const KEY = { KeyW: 'ahead', ArrowUp: 'ahead', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' }; addEventListener('keydown', e => { if (mode !== 'play' || e.repeat || e.target.tagName === 'INPUT') return; const k = KEY[e.code]; if (k) { input.keys.add(k); e.preventDefault(); } else if (e.code === 'KeyR') game.reload(); else if (e.code === 'KeyG') game.armed = game.me.nades > 0 && !game.armed; else if (/^Digit[123]$/.test(e.code)) game.pick(ORDER[+e.code[5] - 1]); else if (e.code === 'KeyT') voice?.press(); else if (e.code === 'Escape') pause(); }); addEventListener('keyup', e => { if (KEY[e.code]) input.keys.delete(KEY[e.code]); if (e.code === 'KeyT') voice?.release(); });
let hintStep = keep.get('taught', 0) ? 9 : 0, hintT = 0; const HINTS = ['Hold your thumb down here to walk.', 'Drag your other thumb to look around.', 'Tap a zombie where it should hurt.'];
function hint() { /* fingers down count as trying */ } function teach(dt) { const e = $('hint'); if (hintStep > 2) { if (e.textContent) { e.textContent = ''; keep.set('taught', 1); } return; } text(e, HINTS[hintStep]); const did = [Math.hypot(input.walk.x, input.walk.y) > 0.3, [...input.touches.values()].some(f => f.drag), game.me.clip.pistol < 12 || game.kills[game.slot] > 0][hintStep]; hintT += did ? dt : 0; if (hintT > (hintStep === 2 ? 0.1 : 0.5)) { hintStep++; hintT = 0; } }

// --- getting in and out ---
const note = t => text($('note'), t || ''), lock = v => { for (const b of $('front').querySelectorAll('button')) b.disabled = v; };
const myName = () => cleanName($('name').value) || $('name').placeholder; { const n = keep.get('name', ''); $('name').value = n; $('name').placeholder = W.NAMES[Math.random() * W.NAMES.length | 0]; $('name').addEventListener('change', () => { const v = cleanName($('name').value); $('name').value = v; keep.set('name', v); }); }
async function connect() { // one connection for the whole visit
  if (net?.uid) return net; const c = await online(), n = new Net(c.fb, { rtc: globalThis.RTCPeerConnection, noDirect: Q.has('relay') }); await n.start(c.cfg); net = n; const old = game; game = new Game(level, net, { on }); game.time = old.time; voice = new Voice({ io: Q.has('tone') ? toneIO : phoneIO, net: () => net, now, tell: k => say(W.VOICE[k] || k, 4), changed: () => { game.talking = voice?.state === 'on'; } });
  net.on.out = why => { if (mode !== 'front') { leave(); note(W.WHY[why] || W.WHY.gone); } }; net.on.mates = () => { mates(); roster(); }; return net;
}
const reason = e => W.WHY[e.message] || (denied(e) ? W.WHY.rules : /auth|identity/i.test(e.code || '') && !/network/i.test(e.code) ? W.WHY.rules : W.WHY.net);
async function enter(code, make) {
  audio.wake(); big(); lock(true); note(make ? 'Opening the gate...' : 'Knocking...'); try { await connect(); net.info.name = myName(); await net.join(code, make); history.replaceState(null, '', location.pathname + location.search + '#g=' + code); play(); if (make && !Q.has('go')) { waiting = true; pause(); } }
  catch (e) { console.warn(e); note(reason(e)); if (e.message === 'empty') { const b = $('joinlink'); b.hidden = false; b.textContent = `Open ${code} yourself and wait`; b.onclick = () => enter(code, true); } } finally { lock(false); }
}
function play() { mode = 'play'; $('front').hidden = $('pause').hidden = true; $('hud').hidden = false; note(''); game.enter(); game.me.name = myName(); input.clear(); buttons(); history.pushState({ in: 1 }, ''); awake(); if (Q.has('bot')) bot = new Bot(game, { slow: 0.55, range: 18, stay: Q.get('bot') === 'stay' }); say(net?.code ? 'You have a few seconds. Get to know the lawn.' : 'You have a few seconds. The shotgun is in the kitchen.', 5); }
function leave() { voice?.release(); net?.leave(); mode = 'front'; bot = null; $('front').hidden = false; $('pause').hidden = $('hud').hidden = true; waiting = false; $('hurt').style.opacity = 0; $('joinlink').hidden = true; history.replaceState(null, '', location.pathname + location.search); input.clear(); game.enter(); note(''); }
function roster() { const on = !!net?.code; $('room').hidden = !on; if (!on) { text($('back'), 'Back to it'); return; } text($('showcode'), net.code); const l = SEATS.filter(s => net.mates[s]).map(s => net.mates[s].name || 'Somebody'); text($('who'), l.length ? `Here: you, ${l.join(', ')}.` : 'Just you so far. Send the link to up to three people.'); text($('back'), !waiting ? 'Back to it' : l.length ? 'Start' : 'Start without them'); }
function pause() { if (mode !== 'play') return; mode = 'pause'; input.clear(); voice?.release(); roster(); $('hud').hidden = true; $('pause').hidden = false; $('pause').scrollTop = 0; const f = $('full'); f.hidden = !canFull() || !!document.fullscreenElement; text($('pausename'), waiting ? 'Your game is open' : 'Paused, sort of'); text($('still'), waiting ? 'Nothing comes over the fence until you start.' : net?.code ? 'The others keep playing, and the zombies know where you are.' : 'The zombies are waiting politely.'); }
function resume() { mode = 'play'; waiting = false; $('hud').hidden = false; $('pause').hidden = true; input.clear(); awake(); }
const canFull = () => !asApp && !!(document.fullscreenEnabled && document.documentElement.requestFullscreen); function big() { if (canFull() && coarse && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('portrait').catch(() => {})).catch(() => {}); }
let sentry = null; async function awake() { try { if (!sentry || sentry.released) sentry = await navigator.wakeLock?.request('screen'); } catch { /* the phone may dim, that's all */ } }
$('solo').onclick = () => { audio.wake(); big(); if (net?.code) net.leave(); play(); }; $('host').onclick = () => enter(newCode(), true); $('join').onsubmit = e => { e.preventDefault(); const c = cleanCode($('code').value); $('code').blur(); c ? enter(c, false) : note(W.WHY.code); }; $('back').onclick = () => { audio.wake(); big(); resume(); }; $('quit').onclick = leave; $('full').onclick = () => { big(); document.documentElement.requestFullscreen?.().catch(() => {}); $('full').hidden = true; };
$('share').onclick = async () => { const url = location.origin + location.pathname + '#g=' + net.code, b = $('share'); try { if (navigator.share && coarse) return await navigator.share({ title: 'Unfortunate County', text: `Come help with the zombies. Code ${net.code}`, url }); await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; } catch (e) { if (e?.name === 'AbortError') return; b.textContent = url; } setTimeout(() => { b.textContent = 'Invite with a link'; }, 2500); };
$('speed').value = input.speed; $('speed').oninput = e => { input.speed = +e.target.value; keep.set('turning', input.speed); }; $('sound').value = keep.get('sound', 0.8); audio.volume(keep.get('sound', 0.8)); $('sound').oninput = e => { audio.volume(+e.target.value); keep.set('sound', +e.target.value); }; $('showfps').checked = keep.get('fps', false); $('showfps').onchange = e => { keep.set('fps', e.target.checked); $('stats').hidden = !e.target.checked; }; $('stats').hidden = !(keep.get('fps', false) || Q.has('stats'));
addEventListener('popstate', () => { if (mode === 'play') { history.pushState({ in: 1 }, ''); pause(); } else if (mode === 'pause') { history.pushState({ in: 1 }, ''); resume(); } }); // the phone's back button opens the menu
addEventListener('beforeunload', e => { if (mode !== 'front' && net?.code && !who) e.preventDefault(); }); addEventListener('pagehide', () => net?.leave()); addEventListener('hashchange', link);
document.addEventListener('visibilitychange', () => { const h = document.hidden; if (h) { input.clear(); voice?.release(); } else { audio.wake(); awake(); } if (mode !== 'front' && net?.code) game.hide(h); });
function link() { const c = readLink(location.hash), b = $('joinlink'); if (mode !== 'front' || !c) return; b.hidden = false; b.textContent = `Join game ${c}`; b.onclick = () => enter(c, false); $('host').classList.remove('big'); }
link(); if (iphone && !asApp) $('tip').textContent = 'For full screen on an iPhone: Share, then Add to Home Screen, and open it from there.';

// --- every picture ---
let last = performance.now(), drew = 0, statT = 0; const heavy = { sim: 0, draw: 0 };
function frame(t) {
  requestAnimationFrame(frame); if (t - last < 10) return; const ms = t - last; last = t; if (!gfx) return; fit(); const dt = Math.min(0.1, ms / 1000), a = performance.now();
  if (mode === 'front') { game.time += dt; const s = game.time * 0.05, c = game.cam; c.x = Math.sin(s) * 6 - 2; c.z = 13 + Math.cos(s * 0.7) * 2; c.y = 1.9; c.yaw = -Math.sin(s) * 0.35 + 0.1; c.pitch = 0.02; }
  else if (mode === 'play' || net?.code) { input.tick(now()); if (!game.sim.wave && game.host) { if (waiting) game.sim.timer = 99; else if (game.sim.timer > 60) game.sim.timer = 10; } const walk = mode === 'play' ? bot ? bot.step(dt) : input.walk : { x: 0, y: 0 }; game.update(dt, walk); if (Q.has('talk')) { const on2 = Math.floor(now() / 4) % 2 === 0; if (on2 && voice?.state === 'off') voice.press(); else if (!on2) voice?.release(); } } voice?.tick();
  const b = performance.now(); if (scene) { scene.g.shadows = pace.level < 2; scene.draw(game, canvas.width, canvas.height, mode !== 'front'); } if (mode !== 'front') { hud(); if (mode === 'play') teach(dt); } heavy.sim += b - a; heavy.draw += performance.now() - b; drew++; if (pace.frame(ms)) fit(true);
  if (!$('stats').hidden && t > statT) { statT = t + 500; $('stats').textContent = `${pace.fps} fps  ${canvas.width}x${canvas.height}  step ${pace.level}\nwork ${(heavy.sim / drew).toFixed(1)} + ${(heavy.draw / drew).toFixed(1)} ms  ${gfx.draws} draws` + (Q.has('stats') && !net?.code ? `\nfacing ${Math.round(game.me.yaw * 57.3)}` : '') + (Q.has('stats') && net?.code ? `\nseat ${net.seat}  host ${game.chair.host || '?'}${game.host ? ' (me)' : ''}  term ${game.chair.term}\n` + SEATS.filter(s => net.links.has(s)).map(s => { const l = net.links.get(s), c = game.crew[s]; return `${s}: ${l.open ? 'direct ' + (l.ping ?? '?') + ' ms' : 'through database'}${c?.shown ? ` at ${c.x.toFixed(1)}, ${c.z.toFixed(1)}` : ' not seen'}${voice?.talking(s) ? ' TALKING' : ''}`; }).join('\n') + `\nme ${game.me.x.toFixed(1)}, ${game.me.z.toFixed(1)} hp ${Math.round(game.me.hp)} facing ${Math.round(game.me.yaw * 57.3)}\nwave ${game.wave} zombies ${[...game.views.values()].filter(v => v.st !== DEAD).map(v => v.id).slice(0, 8).join(' ')}\nkills ${game.kills.join(' ')}  voice pieces heard ${voice?.heard || 0}` : ''); heavy.sim = heavy.draw = drew = 0; }
}
try { if (graphics()) requestAnimationFrame(frame); } catch (e) { console.error(e); broken('Something went wrong while drawing the yard. Reload the page to try again.'); }
if (Q.get('go')) { const c = cleanCode(Q.get('go')); setTimeout(async () => { if (c) { await enter(c, who === '1'); for (let i = 0; i < 8 && !net?.code; i++) { await new Promise(r => setTimeout(r, 1500)); await enter(c, false); } } else play(); }, who ? +who * 700 : 100); } // for tests
