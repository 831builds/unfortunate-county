// Fingers. The screen has a line two thirds of the way down (LINE), and what a finger does depends on which side of it it lands. Below: it walks, and a joystick appears right under it.
// Above: it turns the view when it drags, and shoots where it landed when it only taps. A drag never fires. Either one keeps doing its thing when it slides across the line. A mouse has no line. A muted finger is one that holds a button: it can still turn the view, but never walks or shoots.
const LINE = 0.665, SLOP = 9, RING = 54, HOLD = 0.17; // how far a tap may wander, the size of the joystick (both in screen points), and when a held finger starts automatic fire
// Turning: a slow drag aims, a quick swipe turns around. The boost grows with the finger's speed, counted in screen widths a second.
const TURN = 2.4, CALM = 0.45, FAST = 2.6, BOOST = 3.5, SMOOTH = 0.02; // radians for one screen width, the speeds where the boost starts and is full, how many times further then, and how quickly it reacts (seconds)
export const boost = v => 1 + (BOOST - 1) * Math.min(1, Math.max(0, (v - CALM) / (FAST - CALM)));
export class Input {
  constructor(o) { this.o = o; this.w = 400; this.h = 800; this.touches = new Map(); this.stick = null; this.keys = new Set(); this.speed = 1; }
  size(w, h) { this.w = w; this.h = h; }
  get low() { return this.h * LINE; } // the walking part starts here
  spot(x, y) { return [x / this.w * 2 - 1, 1 - y / this.h * 2]; }
  down(id, x, y, t, mouse = false, mute = false) { const f = { id, mute, x, y, x0: x, y0: y, t0: t, vt: t, v: 0, way: 0, drag: false, aim: this.o.aim(...this.spot(x, y)) }; this.touches.set(id, f); if (!mouse && !mute && y > this.low) { if (this.stick) f.idle = true; /* one thumb walks, a second one down there does nothing */ else { f.walk = true; this.stick = { id, x, y, dx: 0, dy: 0 }; } } }
  move(id, x, y, t = Infinity) { // no time given: counts as slow
    const f = this.touches.get(id); if (!f) return; const dx = x - f.x, dy = y - f.y; f.x = x; f.y = y; const far = Math.hypot(x - f.x0, y - f.y0); f.far = Math.max(f.far || 0, far);
    if (f.walk) { const s = this.stick; let a = x - s.x, b = y - s.y; const l = Math.hypot(a, b); if (l > RING * 1.35) { s.x += a * (1 - RING * 1.35 / l); s.y += b * (1 - RING * 1.35 / l); a = x - s.x; b = y - s.y; } s.dx = a / RING; s.dy = b / RING; return; }
    if (f.idle) return; const wide = Math.min(this.w, 520); f.way += Math.hypot(dx, dy) / wide; const dt = t - f.vt; if (dt >= 0.004) { f.v += (f.way / dt - f.v) * (1 - Math.exp(-dt / SMOOTH)); f.way = 0; f.vt = t; } // several moves can carry the same time
    if (f.auto) return; if (!f.drag) { if (far < SLOP) return; f.drag = true; return; } const k = TURN / wide * this.speed, b = boost(f.v); this.o.turn(dx * k * b, -dy * k * (1 + (b - 1) * 0.3)); // looking up and down gets less of it, or every swipe ends in the sky
  }
  up(id, t, gone = false) {
    const f = this.touches.get(id); if (!f) return; this.touches.delete(id); if (f.walk) this.stick = null; if (gone || f.walk || f.idle || f.mute || f.auto || f.drag || (f.far || 0) >= SLOP) return; this.o.fire(f.aim);
  }
  clear() { this.touches.clear(); this.stick = null; this.keys.clear(); }
  tick(t) { // a finger held still keeps an automatic gun going, and can then slide to follow somebody
    if (!this.o.auto()) return; for (const f of this.touches.values()) if (!f.walk && !f.idle && !f.mute && !f.drag && t - f.t0 > HOLD) { f.auto = true; this.o.fire(this.o.aim(...this.spot(f.x, f.y))); }
  }
  get walk() { const s = this.stick, k = this.keys, dead = v => Math.hypot(v.x, v.y) < 0.16 ? { x: 0, y: 0 } : v; if (s) return dead({ x: s.dx, y: s.dy }); return { x: (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0), y: (k.has('back') ? 1 : 0) - (k.has('ahead') ? 1 : 0) }; }
}
