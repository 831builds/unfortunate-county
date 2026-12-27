// Keeps everybody on the newest version. A tiny file says which one that is, and it's read past every cache.
// On the start screen the new one loads by itself. During a game there's only a button, because nobody likes being updated mid-bite.
const BACK = 'county.back', TRIED = 'county.tried';
export class Fresh {
  // o: { v: this page's version, load: () => newest { v, n }, go: address => ..., at: the address now, store: session storage, idle: () => may the page reload by itself, tell: (newer or null) => ..., now }
  constructor(o) { Object.assign(this, o); this.next = 0; this.newer = null; this.now ||= () => Date.now(); }
  get(k) { try { return JSON.parse(this.store.getItem(k)); } catch { return null; } }
  set(k, v) { try { v === null ? this.store.removeItem(k) : this.store.setItem(k, JSON.stringify(v)); } catch { /* private window */ } }
  tick() { if (this.now() >= this.next) this.look(); }
  async look() {
    if (this.looking || !this.v) return; this.looking = true; this.next = this.now() + 60000; // once a minute
    try { const q = await this.load(); if (q && /^\d{6,16}$/.test(q.v) && +q.v > +this.v) { this.newer = { v: String(q.v), n: +q.n || 0 }; this.tell(this.newer); this.self(); } } catch { /* no network, next time */ } finally { this.looking = false; }
  }
  // By itself, only when nothing gets lost, and only once every two minutes for the same version: the old page can hang around on the server for a moment
  self() { const t = this.get(TRIED); if (this.newer && this.idle() && !(t && t.v === this.newer.v && this.now() - t.at < 120000)) this.load1(null); }
  load1(back) { if (!this.newer) return; this.gone = true; this.set(TRIED, { v: this.newer.v, at: this.now() }); this.set(BACK, back && { ...back, at: this.now() }); this.go(fresh(this.at(), this.newer.v)); }
  back() { const b = this.get(BACK); this.set(BACK, null); return b && this.now() - b.at < 90000 ? b : null; } // where you were before the update
}
// The same address with the version added, so no cache can answer with an old page. Everything else in it stays, the invite code too
export function fresh(at, v) { const u = new URL(at); u.searchParams.set('u', v); return u.href; }
export function clean(at) { const u = new URL(at); if (!u.searchParams.has('u')) return null; u.searchParams.delete('u'); return u.pathname + u.search + u.hash; }
