// Online P2P con PeerJS: el anfitrión simula la partida. La voz va directa entre jugadores.
import { Peer } from 'peerjs';
const PRE = 'pabellon9es-', q = new URLSearchParams(location.search), sv = q.get('peer');
const OPT = sv ? { host: sv.split(':')[0], port: +sv.split(':')[1], path: '/', secure: false } : {};
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from({ length: 5 }, () => ALPHA[(Math.random() * ALPHA.length) | 0]).join('');
export class Net {
  constructor(h) { this.h = h; this.conns = new Map(); this.calls = new Map(); this.mic = null; this.closed = false; }
  _peer(id) {
    return new Promise((ok, no) => {
      const p = (this.peer = id ? new Peer(id, OPT) : new Peer(OPT)); const t = setTimeout(() => no(new Error('timeout')), 12000);
      p.on('open', (i) => { clearTimeout(t); this.id = i; ok(i); }); p.on('error', (e) => { clearTimeout(t); this.onErr?.(e); no(e); });
      p.on('disconnected', () => { if (!this.closed) setTimeout(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
      p.on('call', (c) => { c.answer(); c.on('stream', (s) => this.h.voice(c.peer, s)); });
    });
  }
  async host(code) {
    this.isHost = true; this.code = code; await this._peer(PRE + code);
    this.peer.on('connection', (c) => {
      c.on('data', (d) => { if (!d || typeof d !== 'object') return; c.last = performance.now(); if (d.t === 'hello') { if (this.conns.has(c.peer)) return; const r = this.h.canJoin(); if (r !== true) { c.send({ t: 'no', r }); setTimeout(() => c.close(), 400); return; } this.conns.set(c.peer, c); this.h.join(c.peer, String(d.name || '').slice(0, 14), d.look); } else if (this.conns.has(c.peer)) this.h.msg(c.peer, d); });
      const bye = () => this.drop(c.peer); c.on('close', bye); c.on('error', bye);
    });
    let lt = performance.now(); this.iv = setInterval(() => { const n = performance.now(); if (n - lt > 5000) for (const c of this.conns.values()) c.last = n; lt = n; this.all({ t: 'ping' }); for (const [id, c] of this.conns) if (n - c.last > 40000) { c.close(); this.drop(id); } }, 2000);
  }
  drop(id) { if (this.conns.delete(id)) { this.hang(id); this.h.leave(id); } }
  async join(code, name) {
    this.isHost = false; this.code = code; if (!this.peer) await this._peer(null);
    return new Promise((ok, no) => {
      let done = false; const fin = (e) => { if (!done) { done = true; clearTimeout(t); this.onErr = null; e ? no(e) : ok(); } }, t = setTimeout(() => { c.close(); fin(new Error('timeout')); }, 11000);
      this.onErr = (e) => fin(e); const c = this.peer.connect(PRE + code, { reliable: true });
      c.on('open', () => c.send({ t: 'hello', name, look: this.look })); c.on('data', (d) => { this.rx = performance.now(); if (d.t === 'no') return fin(new Error(d.r)); if (d.t === 'welcome') { this.up = c; clearInterval(this.iv); let lt = (this.rx = performance.now()); this.iv = setInterval(() => { const n = performance.now(); if (n - lt > 5000) this.rx = n; lt = n; if (n - this.rx > 40000 && !this.closed) return this.h.lost(); if (c.open) c.send({ t: 'ping' }); }, 2000); fin(); } this.h.msg('host', d); });
      c.on('close', () => { if (this.up === c && !this.closed) this.h.lost(); fin(new Error('closed')); });
    });
  }
  send(d) { if (this.up?.open) this.up.send(d); }
  all(d) { for (const c of this.conns.values()) if (c.open) c.send(d); }
  to(id, d) { const c = this.conns.get(id); if (c?.open) c.send(d); }
  // cada jugador con micro llama a todos los demás
  sync(ids) { if (this.mic && this.peer) for (const i of ids) if (i !== this.id && !this.calls.has(i)) this.calls.set(i, this.peer.call(i, this.mic)); }
  hang(i) { this.calls.get(i)?.close(); this.calls.delete(i); }
  close() { this.closed = true; clearInterval(this.iv); this.peer?.destroy(); }
}
