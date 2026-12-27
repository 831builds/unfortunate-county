// Four phones in one yard.
//
// Firebase only makes the introductions: who has which of the four seats, and the few messages two phones need to find each
// other. After that they talk straight to each other, which is quick and costs the database nothing. When two phones can't
// reach each other directly (some networks don't allow it), what they say goes through the database instead, four times a second.
//
// `fb` holds the Firebase functions and `rtc` the browser's direct connections. Both are passed in, so tests run the same code.
export const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const SEATS = ['a', 'b', 'c', 'd'];
export const BUILD = 25; // goes up when an old and a new version could no longer play together
const TOP = 'county', KNOCK = 'countyknock';
const rand = n => { const b = new Uint32Array(n); globalThis.crypto.getRandomValues(b); return [...b].map(q => ABC[q % 32]).join(''); };
export const newCode = () => rand(6);
export const cleanCode = t => { const s = String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, 'Q').replace(/[I1]/g, 'L').replace(/0/g, 'Q'); return /^[A-HJ-NP-Z2-9]{6}$/.test(s) ? s : null; };
export const readLink = h => cleanCode((/[#&?]g=([A-Za-z0-9]+)/.exec(String(h || '')) || [])[1]);
export const cleanName = t => String(t || '').normalize('NFKC').replace(/[^\p{L}\p{N} .'!-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
export const denied = e => /permission.denied/i.test((e?.code || '') + ' ' + (e?.message || ''));
const FRESH = 25000, STALE = 60000, BEAT = 10, ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];

export class Net {
  constructor(fb, o = {}) { this.fb = fb; this.rtc = o.rtc; this.ice = o.ice || ICE; this.now = o.now || (() => performance.now() / 1000); this.wait = o.wait || (ms => new Promise(r => setTimeout(r, ms))); this.on = {}; this.links = new Map(); this.sid = rand(8); this.offs = []; this.code = null; this.seat = null; this.info = {}; this.stat = { direct: 0, relayed: 0 }; this.noDirect = o.noDirect; this.key = o.key || rand(8); } // key: a random word this browser keeps, so your kills find you again
  say(k, ...v) { this.on[k]?.(...v); }
  r(p) { return this.fb.ref(this.db, p); }
  room(p) { return this.r(`${TOP}/${this.code}/${p}`); }
  serverNow() { return Date.now() + (this.skew || 0); }
  async start(cfg, emu) {
    const F = this.fb, app = F.initializeApp(cfg); this.db = F.getDatabase(app); this.auth = F.getAuth(app);
    if (emu) { F.connectDatabaseEmulator(this.db, emu.host, emu.port); F.connectAuthEmulator(this.auth, emu.auth, { disableWarnings: true }); }
    if (this.auth.authStateReady) await this.auth.authStateReady(); if (!this.auth.currentUser) await F.signInAnonymously(this.auth); this.uid = this.auth.currentUser.uid;
    F.onValue(this.r('.info/serverTimeOffset'), s => { this.skew = s.val() || 0; }); F.onValue(this.r('.info/connected'), s => { this.online = s.val() === true; this.nextBeat = 0; this.beating = null; this.say('online', this.online); });
  }
  // --- the four seats ---
  async upTo(s, what = () => this.online) { for (let t = 0; !what(); t += 100) { if (t >= s * 1000) throw new Error('net'); await this.wait(100); } } // the database never says it can't: it just waits
  async knock(code) { for (let i = 0; ; i++) { try { return await this.fb.set(this.r(`${KNOCK}/${this.uid}`), { c: code, at: this.fb.serverTimestamp() }); } catch (e) { if (!denied(e) || i > 2) throw e; await this.wait(1300); } } }
  async join(code, make = false) { // throws 'empty' when nobody is there (unless you're making it), 'full' when four people are
    this.leave(); await this.upTo(8); let in2 = false, bad = null; this.knock(code).then(() => { in2 = true; }, e => { bad = e; in2 = true; }); await this.upTo(10, () => in2); if (bad) throw bad; const read = async p => (await this.fb.get(this.r(`${TOP}/${code}/${p}`))).val() || {};
    for (let round = 0; round < 4; round++) {
      const [seats, on] = await Promise.all([read('seat'), read('on')]), now = this.serverNow(), here = SEATS.filter(s => seats[s] && now - (on[s] || 0) < STALE);
      if (!make && !here.some(s => seats[s] !== this.uid)) throw new Error('empty'); const mine = SEATS.find(s => seats[s] === this.uid), pick = mine || SEATS.find(s => !seats[s]) || SEATS.find(s => now - (on[s] || 0) > STALE + 500); if (!pick) throw new Error('full');
      try { await this.fb.update(this.r(`${TOP}/${code}`), { ['seat/' + pick]: this.uid, ['on/' + pick]: this.fb.serverTimestamp() }); return this.sit(code, pick, here.filter(s => s !== pick && now - on[s] < FRESH)); } catch (e) { if (!denied(e)) throw e; } // somebody was quicker
    }
    throw new Error('full');
  }
  async sit(code, seat, others) {
    const F = this.fb; this.code = code; this.seat = seat; this.expect = others; this.satAt = this.now(); this.sid = rand(8); this.mates = {}; const read = new Set(); /* the database can hand over the same letter twice */ const w = (p, f) => this.offs.push(F.onValue(this.room(p), s => f(s.val()), () => this.kicked('gone')));
    await F.set(this.room('box/' + seat), null).catch(() => {}); if (this.code !== code) return seat; await F.set(this.room('me/' + seat), this.card()); if (this.code !== code) return seat;
    w('seat/' + seat, v => { if (v !== this.uid) this.kicked('gone'); }); w('me/' + seat, v => { try { if (v && JSON.parse(v).s !== this.sid) this.kicked('elsewhere'); } catch { /* not ours */ } });
    for (const s of SEATS) if (s !== seat) { w('me/' + s, v => this.meet(s, v)); w('on/' + s, v => { this.seen ||= {}; this.seen[s] = v || 0; }); }
    this.offs.push(F.onChildAdded(this.room('box/' + seat), c => { if (read.has(c.key)) return; read.add(c.key); const v = c.val(); F.remove(this.room(`box/${seat}/${c.key}`)).catch(() => {}); this.mail(v); }, () => {})); this.nextBeat = 0; return seat;
  }
  card() { return JSON.stringify({ n: this.info.name || '', s: this.sid, v: BUILD, k: this.key, u: this.info.n || 0, l: this.info.level || '' }); } // l: which level they're in. Empty while somebody who just came in doesn't know yet
  rename(name) { this.info.name = name; if (this.code) this.fb.set(this.room('me/' + this.seat), this.card()).catch(() => {}); }
  meet(s, v) { // somebody sat down, changed their name, came back or left
    let q = null; try { q = v && JSON.parse(v); } catch { /* unreadable */ } const old = this.links.get(s); if (!q || typeof q.s !== 'string') { if (old) { old.close(); this.links.delete(s); } delete this.mates[s]; return this.say('mates'); }
    this.mates[s] = { name: cleanName(q.n), v: +q.v || 0, n: +q.u || 0, level: String(q.l || '').slice(0, 12), sid: q.s, key: /^[A-Z2-9]{8}$/.test(q.k) ? q.k : q.s }; if (q.v === BUILD) this.link(s, q.s); this.say('mates');
  }
  link(s, sid) { let l = this.links.get(s); if (l && l.sid === sid) return l; l?.close(); l = new Link(this, s, sid); this.links.set(s, l); this.say('link', s); return l; }
  kicked(why) { if (!this.code) return; this.forget(); this.say('out', why); }
  forget() { this.offs.forEach(f => f()); this.offs = []; for (const l of this.links.values()) l.close(); this.links.clear(); this.code = this.seat = null; this.mates = {}; this.seen = {}; }
  leave() { if (!this.code) return; const F = this.fb, s = this.seat, p = k => this.room(k + '/' + s), gone = ['me', 'box', 'on'].map(p), seat = p('seat'); this.cast(['bye'], true); this.forget(); Promise.allSettled(gone.map(q => F.set(q, null))).then(() => F.set(seat, null)).catch(() => {}); }
  // --- mail between two phones, through the database: introductions, and everything else while there is no direct line ---
  post(to, kind, body) { const l = this.links.get(to); if (!this.code || !l) return Promise.resolve(); return this.fb.set(this.fb.push(this.room('box/' + to)), { f: this.seat, m: JSON.stringify([this.sid, l.sid, kind, body]) }).catch(() => {}); }
  mail(v) { let q; try { q = JSON.parse(v.m); } catch { return; } if (!Array.isArray(q) || q[1] !== this.sid || !SEATS.includes(v.f) || v.f === this.seat) return; const l = this.links.get(v.f); if (l && l.sid === q[0]) l.mail(q[2], q[3]); else if (!l) { this.link(v.f, q[0]).mail(q[2], q[3]); } }
  send(s, msg, sure) { this.links.get(s)?.send(msg, sure); }
  cast(msg, sure) { for (const l of this.links.values()) l.send(msg, sure); }
  heard(s, m) { if (Array.isArray(m)) { if (m[0] === 'bye') { const l = this.links.get(s); if (l) l.last = -99; } this.say('msg', s, m); } }
  live(s, most = 3) { const l = this.links.get(s); return !!l && this.now() - l.last < (l.open ? most : most + 2.5); }
  tick() {
    if (!this.code) return; const t = this.now(); for (const l of this.links.values()) l.tick(t);
    if (this.online && t >= (this.nextBeat || 0) && !this.beating) { this.nextBeat = t + BEAT; const b = this.beating = { t }, end = () => { if (this.beating === b) this.beating = null; }; this.fb.set(this.room('on/' + this.seat), this.fb.serverTimestamp()).then(end, end); }
    if (this.beating && t - this.beating.t > 8 || !this.online && t > (this.retry || 0)) { this.beating = null; this.retry = t + 8; this.fb.goOffline(this.db); this.fb.goOnline(this.db); } // the line went quiet: a new one
  }
}

// One other phone. Tries for a direct line; until there is one (or when there can't be), messages are bundled through the database.
class Link {
  constructor(net, seat, sid) { this.net = net; this.seat = seat; this.sid = sid; this.last = this.any = -99; // `last`: heard from the player. `any`: heard from the phone, which still answers while it's locked
     this.open = false; this.try = 0; this.nextTry = 0; this.queue = []; this.fresh = {}; this.nextPost = 0; this.first = net.seat < seat; this.waiting = []; this.ping = null; if (!this.first) this.nextTry = Infinity; }
  tick(t) {
    if (this.dead) return; if (!this.open && this.first && t >= this.nextTry && !this.net.noDirect && this.net.rtc) { if (this.try < 5) this.dial(); else this.nextTry = Infinity; }
    if (this.open && t - this.any > 6 && t - this.openAt > 6) { this.hang(); if (this.first) { this.nextTry = t + 1; this.try = Math.min(this.try, 3); } } // it went quiet
    if (!this.open && t >= this.nextPost && (this.queue.length || Object.keys(this.fresh).length)) { this.nextPost = t + 0.25; let size = 0, n = 0; while (n < this.queue.length && size < 9000) size += this.queue[n++].length; const all = [...this.queue.splice(0, n), ...Object.values(this.fresh)]; this.fresh = {}; this.net.stat.relayed += all.length; this.net.post(this.seat, 'r', '[' + all.join() + ']'); }
    if (this.open && t > (this.nextPing || 0)) { this.nextPing = t + 2; this.send(['pi', Math.round(t * 1000)], false); }
  }
  pc(k) { // a new attempt
    this.hang(); const n = this.net, pc = this.conn = new n.rtc({ iceServers: n.ice }); this.k = k; this.waiting = []; const out = []; let timer = null; const flush = () => { timer = null; if (out.length && this.conn === pc) n.post(this.seat, 'c', [k, out.splice(0)]); };
    pc.onicecandidate = e => { if (e.candidate) { out.push({ candidate: e.candidate.candidate, sdpMid: e.candidate.sdpMid, sdpMLineIndex: e.candidate.sdpMLineIndex }); timer ||= setTimeout(flush, 120); } };
    pc.onconnectionstatechange = () => { if (this.conn === pc && /failed|closed/.test(pc.connectionState)) { this.hang(); if (this.first) this.nextTry = n.now() + 3; } };
    this.sure = pc.createDataChannel('sure', { negotiated: true, id: 1, ordered: true }); this.quick = pc.createDataChannel('quick', { negotiated: true, id: 2, ordered: false, maxRetransmits: 0 });
    for (const ch of [this.sure, this.quick]) { ch.onmessage = e => { if (this.conn === pc) this.take(e.data); }; ch.onopen = () => { if (this.conn === pc && this.sure.readyState === 'open' && this.quick.readyState === 'open') this.opened(); }; ch.onclose = () => { if (this.conn === pc) { this.hang(); if (this.first) this.nextTry = n.now() + 1; } }; } return pc;
  }
  async dial() { this.try++; this.nextTry = this.net.now() + 9 + this.try * 5; const k = this.try + '' + rand(3), pc = this.pc(k); try { await pc.setLocalDescription(await pc.createOffer()); if (this.conn === pc) this.net.post(this.seat, 'o', [k, pc.localDescription.sdp]); } catch { if (this.conn === pc) this.hang(); } }
  async mail(kind, b) {
    if (this.dead) return; if (kind === 'r') { let q; try { q = JSON.parse(b); } catch { return; } if (Array.isArray(q)) for (const m of q) this.got(m); return; } if (this.net.noDirect || !this.net.rtc || !Array.isArray(b)) return; const [k, d] = b;
    try {
      if (kind === 'o' && !this.first) { const pc = this.pc(k); await pc.setRemoteDescription({ type: 'offer', sdp: d }); await this.late(pc); await pc.setLocalDescription(await pc.createAnswer()); if (this.conn === pc) this.net.post(this.seat, 'a', [k, pc.localDescription.sdp]); }
      else if (kind === 'a' && k === this.k && this.conn) { const pc = this.conn; await pc.setRemoteDescription({ type: 'answer', sdp: d }); await this.late(pc); }
      else if (kind === 'c' && k === this.k && this.conn && Array.isArray(d)) { if (this.conn.remoteDescription && !this.waiting.length) for (const c of d) await this.conn.addIceCandidate(c); else this.waiting.push(...d); }
      else if (kind === 'c' && !this.first && k !== this.k) (this.early ||= {})[k] = [...(this.early[k] || []), ...d].slice(-40);
    } catch { /* this attempt fails, the next one starts by itself */ }
  }
  async late(pc) { const c = [...this.waiting.splice(0), ...(this.early?.[this.k] || [])]; if (this.early) delete this.early[this.k]; for (const q of c) if (this.conn === pc) await pc.addIceCandidate(q); }
  opened() { if (this.open) return; this.open = true; this.openAt = this.net.now(); this.try = 0; if (this.first) this.nextTry = Infinity; for (const m of this.queue.splice(0)) this.sure.send(m); this.fresh = {}; this.net.say('link', this.seat); }
  hang() { const c = this.conn; this.conn = null; this.open = false; if (c) { try { this.sure.onclose = this.quick.onclose = c.onconnectionstatechange = null; c.close(); } catch { /* gone */ } this.net.say('link', this.seat); } }
  close() { this.dead = true; this.hang(); }
  send(msg, sure) {
    if (this.dead) return; const s = JSON.stringify(msg); if (this.open) { const ch = sure ? this.sure : this.quick; if (sure || ch.bufferedAmount < 20000) { try { ch.send(s); this.net.stat.direct++; } catch { /* closing */ } } return; }
    if (sure) { this.queue.push(s); if (this.queue.length > 90) this.queue.shift(); } else if (msg[0] !== 'f') this.fresh[msg[0]] = s; // on the slow road only the newest position counts
  }
  take(d) { let m; try { m = JSON.parse(d); } catch { return; } this.got(m); }
  got(m) { if (this.dead || !Array.isArray(m)) return; this.any = this.net.now(); if (m[0] === 'pi') return this.send(['po', m[1]], false); if (m[0] === 'po') { this.ping = Math.round(this.net.now() * 1000 - m[1]); return; } this.last = this.any; this.net.heard(this.seat, m); }
}

// Who runs the zombies. One phone does; when it goes quiet, the lowest seat still here takes over with a higher number, and higher always wins.
export class Chair {
  constructor(net, o) { this.net = net; this.o = o; this.reset(); }
  reset() { this.host = null; this.term = 0; this.quiet = 0; }
  get mine() { return !!this.net.seat && this.host === this.net.seat; }
  claim() { this.host = this.net.seat; this.term++; this.quiet = 0; this.o.start?.(this.term); }
  heard(seat, term) { // a picture of the zombies came in: is it from the one we should believe?
    if (seat === this.host && term === this.term) { this.quiet = 0; return true; } if (term < this.term || term === this.term && this.host && seat > this.host) return false;
    const was = this.mine; this.host = seat; this.term = term; this.quiet = 0; if (was) this.o.stop?.(); return true;
  }
  tick(dt) {
    const n = this.net; if (!n.code || this.mine) return; this.quiet += dt; const live = SEATS.filter(s => s === n.seat || n.live(s)), first = live[0] === n.seat;
    if (this.host) { const next = live.filter(s => s !== this.host || this.quiet < 6)[0]; if (this.quiet > (n.links.get(this.host)?.open ? 2.5 : 5) && !(n.live(this.host, 2) && this.quiet < 6) && next === n.seat) this.claim(); return; }
    const others = n.expect || [], met = live.length > 1; if (!others.length && !met) this.claim(); else if (this.quiet > (met ? 5 : 12) && first) this.claim(); // just arrived: first wait to hear from whoever is already playing
  }
}
