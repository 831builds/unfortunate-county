// Hold to talk. While you hold the button your microphone is open, and your voice goes to the others in small pieces over the same
// lines the game uses: straight from phone to phone where that works. Up to four people can talk at once. Nothing is stored.
import { ctx, duck } from './audio.js';
import { SEATS } from './net.js';

// The sound itself: 16 thousand steps a second, 4 bits each. Our own small packing, so any phone can play what any other phone sends.
export const RATE = 16000, PIECE = 1280; // one piece is 0.08 s
const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767], NEXT = [-1, -1, -1, -1, 2, 4, 6, 8];
const one = (st, n) => { const s = STEP[st.i]; let d = s >> 3; if (n & 4) d += s; if (n & 2) d += s >> 1; if (n & 1) d += s >> 2; st.p = Math.max(-32768, Math.min(32767, st.p + (n & 8 ? -d : d))); st.i = Math.max(0, Math.min(88, st.i + NEXT[n & 7])); return st.p; };
export function encode(f, st) { const b = new Uint8Array(3 + Math.ceil(f.length / 2)); b[0] = st.p & 255; b[1] = (st.p >> 8) & 255; b[2] = st.i; for (let k = 0; k < f.length; k++) { const v = Math.max(-1, Math.min(1, f[k])) * 32767, s = STEP[st.i]; let d = v - st.p, n = 0; if (d < 0) { n = 8; d = -d; } if (d >= s) { n |= 4; d -= s; } if (d >= s >> 1) { n |= 2; d -= s >> 1; } if (d >= s >> 2) n |= 1; one(st, n); b[3 + (k >> 1)] |= n << (k & 1 ? 4 : 0); } let t = ''; for (const c of b) t += String.fromCharCode(c); return btoa(t); }
export function decode(t) { const s = atob(t), a = s.charCodeAt(0) | s.charCodeAt(1) << 8, st = { p: a > 32767 ? a - 65536 : a, i: Math.min(88, s.charCodeAt(2)) }, o = new Float32Array(Math.max(0, s.length - 3) * 2); for (let k = 0; k < o.length; k++) o[k] = one(st, (s.charCodeAt(3 + (k >> 1)) >> (k & 1 ? 4 : 0)) & 15) / 32768; return o; }
export class Squeeze { constructor(from) { this.k = from / RATE; this.at = 0; this.sum = 0; this.n = 0; } push(f, out) { for (const v of f) { this.sum += v; this.n++; this.at++; if (this.at >= this.k) { this.at -= this.k; out.push(this.sum / this.n); this.sum = this.n = 0; } } } } // from whatever the phone records at down to our rate

const WANT = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }, why = e => /NotAllowed|Security|Permission/i.test(e?.name || '') ? 'blocked' : /NotFound|Overconstrained/.test(e?.name || '') ? 'nomic' : 'busy';
// Asks for the microphone before anybody needs it, and closes it again at once. Answers '' when we may use it, or what went wrong
export async function allow() { const m = globalThis.navigator?.mediaDevices; if (!m?.getUserMedia) return 'nomic'; try { (await m.getUserMedia(WANT)).getTracks().forEach(t => t.stop()); return ''; } catch (e) { return why(e); } }
export async function allowed() { try { return (await navigator.permissions.query({ name: 'microphone' })).state === 'granted'; } catch { return false; } } // not every phone can say
const TAP = 'registerProcessor("tap", class extends AudioWorkletProcessor { process(i) { const c = i[0] && i[0][0]; if (c) this.port.postMessage(c.slice(0)); return true; } });';
export const phoneIO = {
  can: () => !!(globalThis.navigator?.mediaDevices?.getUserMedia && ctx()),
  async open(on) { // answers a function that closes the microphone again
    const s = await navigator.mediaDevices.getUserMedia(WANT), stop = () => s.getTracks().forEach(t => t.stop());
    try {
      const c = ctx(); if (c.state !== 'running') await c.resume(); const src = c.createMediaStreamSource(s), q = new Squeeze(c.sampleRate), end = c.createGain(); end.gain.value = 0; end.connect(c.destination); let node;
      if (c.audioWorklet) { if (!c.tapped) { const u = URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' })); await c.audioWorklet.addModule(u); c.tapped = true; } node = new AudioWorkletNode(c, 'tap'); node.port.onmessage = e => on(e.data, q); } else { node = c.createScriptProcessor(1024, 1, 1); node.onaudioprocess = e => on(e.inputBuffer.getChannelData(0), q); }
      src.connect(node); node.connect(end); return () => { try { src.disconnect(); node.disconnect(); end.disconnect(); if (node.port) node.port.onmessage = null; } catch { /* already gone */ } stop(); };
    } catch (e) { stop(); throw e; }
  },
  play(f, when) { const c = ctx(), b = c.createBuffer(1, f.length, RATE); b.getChannelData(0).set(f); const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 1.5; s.buffer = b; s.connect(g); g.connect(c.destination); const at = Math.max(c.currentTime + 0.01, when); s.start(at); return at + f.length / RATE; },
  now: () => ctx()?.currentTime || 0, awake: () => ctx()?.state === 'running',
};
export const toneIO = { ...phoneIO, can: () => true, async open(on) { let k = 0; const i = setInterval(() => { const f = new Float32Array(1600); for (let n = 0; n < f.length; n++, k++) f[n] = Math.sin(k * 0.17) * 0.4; on(f, null); }, 100); return () => clearInterval(i); } }; // for tests: a steady tone in place of a microphone

const LONGEST = 30; // seconds in one press
export class Voice {
  constructor(o) { this.o = o; this.io = o.io || phoneIO; this.state = 'off'; this.level = 0; this.from = {}; this.count = 0; this.heard = 0; } // o: { net, tell(text), now(), changed() }
  async press() {
    if (this.state !== 'off') return; if (!this.o.net()?.code) return this.o.tell('alone'); if (!this.io.can()) return this.o.tell('nomic');
    const me = this.run = {}, st = { p: 0, i: 0 }, buf = [], id = ++this.count; let n = 0, close = null, over = false; this.state = 'opening'; this.o.changed(); const net = this.o.net(), send = (f, last) => net.cast(['v', id, n++, f.length ? encode(f, st) : '', last ? 1 : 0], true);
    me.finish = () => { if (over) return; over = true; try { close?.(); } catch { /* closed */ } if (this.state === 'on') send(buf.splice(0), true); if (this.run === me) { this.run = null; this.state = 'off'; this.level = 0; this.o.changed(); this.hush(); } };
    try { close = await this.io.open((f, q) => { if (over || this.state !== 'on') return; q ? q.push(f, buf) : buf.push(...f); let m = 0; for (let i = 0; i < f.length; i += 8) m = Math.max(m, Math.abs(f[i])); this.level = Math.max(m, this.level * 0.8); while (buf.length >= PIECE) send(buf.splice(0, PIECE)); }); }
    catch (e) { over = true; if (this.run === me) { this.run = null; this.state = 'off'; this.o.changed(); } return this.o.tell(why(e)); }
    if (this.run !== me || me.let) { over = true; close(); if (this.run === me) { this.run = null; this.state = 'off'; this.o.changed(); } return this.o.tell('micready'); } // let go while the phone was still asking
    this.state = 'on'; this.since = this.o.now(); this.o.changed(); this.hush();
  }
  release() { const r = this.run; if (!r) return; r.let = true; if (this.state === 'on') r.finish(); }
  hear(s, m) { // ['v', which press, piece, sound, last]
    if (!SEATS.includes(s) || typeof m[3] !== 'string' || m[3].length > 4000) return; let h = this.from[s]; if (!h || h.id !== m[1]) h = this.from[s] = { id: m[1], at: 0, last: 0 }; h.last = this.o.now(); h.end = !!m[4]; if (m[3].length > 6) { try { const f = decode(m[3]); this.heard++; let v = 0; for (let i = 0; i < f.length; i += 16) v = Math.max(v, Math.abs(f[i])); h.level = v; if (this.io.awake()) { const now = this.io.now(); if (h.at < now) h.at = now + (this.o.net()?.links.get(s)?.open ? 0.14 : 0.45); if (h.at - now < 2) h.at = this.io.play(f, h.at); } } catch { /* a broken piece is skipped */ } } this.hush();
  }
  talking(s) { const h = this.from[s]; return !!h && this.o.now() - h.last < (h.end ? 0.3 : 1.2); }
  hush() { duck(this.state === 'on' || SEATS.some(s => this.talking(s))); }
  tick() { if (this.state === 'on' && (this.o.now() - this.since > LONGEST || !this.o.net()?.code)) this.release(); const t = SEATS.map(s => this.talking(s) ? s : '').join(''); if (t !== this.was) { this.was = t; this.hush(); this.o.changed(); } }
}
