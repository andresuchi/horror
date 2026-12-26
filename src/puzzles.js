// Puzles dibujados en paneles del propio escenario.
// Cada partida los genera de nuevo con su semilla, así que no se acaban nunca; el nivel sube cada noche.
import { portrait, picture } from './textures.js';

export const PW = 1000, PH = 700, CODE = '12387';
const F = '"Bahnschrift","DIN Condensed","Arial Narrow","Roboto Condensed",Arial,sans-serif', TAU = Math.PI * 2;
const seq = (n) => Array.from({ length: n }, (_, i) => i), cl = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = (r, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const near = (x, y, a, b, d) => Math.hypot(x - a, y - b) < d, inside = (x, y, b) => x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3];
const rr = (g, x, y, w, h, r = 8) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const circ = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const text = (g, t, x, y, s, c = '#ddd6c2', al = 'left', w = 400) => { g.font = `${w} ${s}px ${F}`; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y); };
const glow = (g, x, y, r, c, a = 0.6) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore(); };
const lerpA = (a, b, k) => a + (b - a) * k;

// ---------- fondos
const backs = {};
function back(st) {
  if (backs[st]) return backs[st]; const c = document.createElement('canvas'); c.width = PW; c.height = PH; const g = c.getContext('2d'), R = (a, b) => a + Math.random() * (b - a);
  const base = { metal: ['#343b36', '#1d211f'], papel: ['#c9bb95', '#9c8d68'], madera: ['#4a3422', '#2a1c12'], pizarra: ['#26302d', '#151b19'], casa: ['#f1e4c4', '#dcc89c'] }[st];
  const q = g.createLinearGradient(0, 0, PW * 0.4, PH); q.addColorStop(0, base[0]); q.addColorStop(1, base[1]); g.fillStyle = q; g.fillRect(0, 0, PW, PH);
  if (st === 'madera') for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${R(15, 40) | 0},${R(8, 22) | 0},6,${R(0.05, 0.3)})`; g.lineWidth = R(0.5, 3); const y = R(0, PH); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(300, y + R(-14, 14), 700, y + R(-14, 14), PW, y + R(-8, 8)); g.stroke(); }
  const dark = st === 'papel' || st === 'casa' ? '80,50,20' : '0,0,0'; for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < 0.6 ? `rgba(${dark},${R(0.02, 0.16)})` : `rgba(255,250,230,${R(0.01, 0.05)})`; g.fillRect(R(0, PW), R(0, PH), R(1, 3), R(1, 3)); }
  if (st !== 'casa') for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${st === 'metal' ? '90,46,18' : dark},${R(0.02, 0.14)})`; g.beginPath(); g.arc(R(0, PW), R(0, PH), R(3, 80) * R(0.2, 1), 0, TAU); g.fill(); }
  if (st === 'metal') { for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(200,205,195,${R(0.03, 0.14)})`; g.lineWidth = R(0.5, 1.6); const x = R(0, PW), y = R(0, PH), a = R(0, 6.28), l = R(10, 130); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.3); g.stroke(); } for (const [x, y] of [[24, 24], [PW - 24, 24], [24, PH - 24], [PW - 24, PH - 24]]) { circ(g, x, y, 11, '#0c0e0d'); circ(g, x - 1, y - 1, 9, '#7d837b'); g.strokeStyle = '#23261f'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 6, y - 4); g.lineTo(x + 5, y + 4); g.stroke(); } }
  const v = g.createRadialGradient(PW / 2, PH / 2, 260, PW / 2, PH / 2, 680); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, st === 'casa' ? 'rgba(90,50,10,.35)' : 'rgba(0,0,0,.62)'); g.fillStyle = v; g.fillRect(0, 0, PW, PH); return (backs[st] = c);
}
const button = (g, b, t, hot, s = 28) => { rr(g, b[0], b[1] + 4, b[2], b[3], 8); g.fillStyle = 'rgba(0,0,0,.6)'; g.fill(); rr(g, ...b, 8); const q = g.createLinearGradient(0, b[1], 0, b[1] + b[3]); q.addColorStop(0, hot ? '#d9cfb0' : '#8d8a7a'); q.addColorStop(1, hot ? '#a89c7a' : '#5b594e'); g.fillStyle = q; g.fill(); g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 2; g.stroke(); text(g, t, b[0] + b[2] / 2, b[1] + b[3] / 2 + 2, s, '#14130f', 'center', 700); };

// ---------- símbolos e iconos dibujados a mano (no dependen de ninguna fuente)
const COL = ['#e0382c', '#2f7be0', '#efc42e', '#36ab4c', '#eae6da', '#ee7d1e', '#9c4bd0'];
function sym(g, k, x, y, s, c) {
  g.fillStyle = c; g.beginPath();
  if (k === 0) { g.moveTo(x, y - s); g.lineTo(x + s, y + s * 0.8); g.lineTo(x - s, y + s * 0.8); } else if (k === 1) g.arc(x, y, s * 0.92, 0, TAU); else if (k === 2) g.rect(x - s * 0.82, y - s * 0.82, s * 1.64, s * 1.64);
  else if (k === 3) { g.moveTo(x, y - s * 1.1); g.lineTo(x + s * 0.85, y); g.lineTo(x, y + s * 1.1); g.lineTo(x - s * 0.85, y); } else if (k === 4) { const a = s * 0.34; g.rect(x - a, y - s, a * 2, s * 2); g.rect(x - s, y - a, s * 2, a * 2); }
  else if (k === 5) for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - TAU / 4, r = i % 2 ? s * 0.46 : s * 1.1; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } else { g.arc(x, y, s, 0.7, 5.4); g.arc(x + s * 0.42, y - s * 0.12, s * 0.78, 5.1, 1.05, true); }
  g.closePath(); g.fill();
}
function icon(g, k, x, y, s, c = '#1a1510') {
  g.save(); g.translate(x, y); g.scale(s / 50, s / 50); g.fillStyle = g.strokeStyle = c; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; const ln = (...p) => { g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); };
  if (k === 0) { g.beginPath(); g.moveTo(-44, 0); g.quadraticCurveTo(0, -42, 44, 0); g.quadraticCurveTo(0, 42, -44, 0); g.stroke(); circ(g, 0, 0, 13, c); }
  else if (k === 1) { g.beginPath(); g.arc(-22, 0, 16, 0, TAU); g.stroke(); ln([-6, 0], [42, 0], [42, 16]); ln([26, 0], [26, 13]); }
  else if (k === 2) sym(g, 6, 0, 0, 38, c);
  else if (k === 3) { g.fillRect(-12, -8, 24, 48); g.beginPath(); g.moveTo(0, -44); g.quadraticCurveTo(16, -22, 0, -12); g.quadraticCurveTo(-16, -22, 0, -44); g.fill(); }
  else if (k === 4) { g.lineWidth = 13; ln([-22, 22], [22, -22]); for (const [a, b] of [[-32, 20], [-20, 32], [32, -20], [20, -32]]) circ(g, a, b, 11, c); }
  else if (k === 5) { circ(g, 0, 8, 17, c); circ(g, 0, -14, 10, c); g.lineWidth = 4; for (const e of [-1, 1]) for (let i = 0; i < 4; i++) ln([e * 12, -4 + i * 7], [e * 32, -22 + i * 13], [e * 42, -8 + i * 15]); }
  else if (k === 6) { g.beginPath(); g.moveTo(0, -42); g.bezierCurveTo(12, -14, 28, 0, 28, 16); g.arc(0, 16, 28, 0, Math.PI); g.bezierCurveTo(-28, 0, -12, -14, 0, -42); g.fill(); }
  else if (k === 7) { g.beginPath(); g.arc(0, 0, 36, 0, TAU); g.stroke(); ln([0, -22], [0, 0], [16, 10]); }
  else if (k === 8) sym(g, 5, 0, 0, 38, c);
  else if (k === 9) { rr(g, -20, -4, 40, 42, 12); g.fill(); g.lineWidth = 9; for (let i = 0; i < 4; i++) ln([-15 + i * 10, 4], [-17 + i * 11.5, -34 + Math.abs(i - 1.5) * 6]); ln([-18, 18], [-36, 0]); }
  else if (k === 10) { rr(g, -26, -16, 52, 44, 5); g.fill(); g.beginPath(); g.arc(0, -16, 17, Math.PI, 0); g.stroke(); }
  else { g.beginPath(); g.moveTo(0, 14); g.quadraticCurveTo(-14, -4, -24, 10); g.quadraticCurveTo(-32, -4, -46, 6); g.quadraticCurveTo(-32, -28, -8, -14); g.lineTo(-8, -26); g.lineTo(0, -18); g.lineTo(8, -26); g.lineTo(8, -14); g.quadraticCurveTo(32, -28, 46, 6); g.quadraticCurveTo(32, -4, 24, 10); g.quadraticCurveTo(14, -4, 0, 14); g.fill(); }
  g.restore();
}
// teclado numérico compartido por el código de salida y las series
const PADK = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'];
const padB = (x, y, w, i) => [x + (i % 3) * (w + 12), y + ((i / 3) | 0) * (w * 0.8 + 12), w, w * 0.8];
const pad = (g, s, x, y, w) => PADK.forEach((k, i) => { const b = padB(x, y, w, i); button(g, b, k, inside(s.mx, s.my, b) || s.pk === k && s.T - s.pt < 0.15, k.length > 1 ? 30 : 38); });
const padHit = (x, y, X, Y, w) => PADK.find((k, i) => inside(x, y, padB(X, Y, w, i)));
const keyOf = (c) => (/^(Digit|Numpad)\d$/.test(c) ? c.slice(-1) : c === 'Backspace' || c === 'Delete' ? 'C' : c === 'Enter' || c === 'NumpadEnter' ? 'OK' : null);

const LY = (s, i) => 232 + (i + 0.5) * 430 / s.n;
const rot = (m) => ((m << 1) & 15) | (m >> 3), maskOf = (t, k) => { for (k &= 3; k--;) t = rot(t); return t; };

export const PUZ = {
  cables: {
    name: 'CUADRO DE CABLES', tip: 'Une cada cable con su símbolo. La tabla dice cuál es cuál.', st: 'metal',
    make(r, lv) { const n = Math.min(7, 4 + (lv >> 1)), map = shuffle(r, seq(7)), c = shuffle(r, seq(7)).slice(0, n); return { n, map, L: shuffle(r, c), R: shuffle(r, c.map((i) => map[i])), to: Array(n).fill(-1), dg: -1, sp: 0, tab: shuffle(r, seq(7)) }; },
    down(s, x, y) { for (let i = 0; i < s.n; i++) if (near(x, y, 170, LY(s, i), 46) || (s.to[i] >= 0 && near(x, y, 830, LY(s, s.to[i]), 46))) { s.to[i] = -1; s.dg = i; s.q.push('tick'); return; } },
    up(s, x, y) { if (s.dg < 0) return; for (let j = 0; j < s.n; j++) if (near(x, y, 830, LY(s, j), 62) && !s.to.includes(j)) { if (s.map[s.L[s.dg]] === s.R[j]) { s.to[s.dg] = j; s.q.push('ok'); if (s.to.every((q) => q >= 0)) s.done = true; } else { s.sp = 0.5; s.sy = LY(s, j); s.q.push('bad'); } } s.dg = -1; },
    draw(g, s, dt) {
      s.sp -= dt; s.tab.forEach((c, i) => { const x = 74 + i * 126; rr(g, x, 128, 112, 58, 6); g.fillStyle = 'rgba(8,10,9,.62)'; g.fill(); circ(g, x + 32, 157, 17, COL[c]); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 3; g.stroke(); sym(g, s.map[c], x + 80, 157, 15, '#d8d2bc'); });
      const wire = (i, X, Y) => { const y = LY(s, i), sag = 40 + Math.abs(X - 170) * 0.1; for (const [w, c, o] of [[21, 'rgba(0,0,0,.5)', 7], [17, COL[s.L[i]], 0], [5, 'rgba(255,255,255,.35)', -4]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(180, y + o); g.bezierCurveTo(180 + (X - 170) * 0.4, y + sag + o, X - (X - 170) * 0.4, Y + sag + o, X, Y + o); g.stroke(); } };
      for (let i = 0; i < s.n; i++) { const y = LY(s, i); for (const x of [170, 830]) { rr(g, x - 48, y - 27, 96, 54, 8); g.fillStyle = '#0d100e'; g.fill(); g.strokeStyle = '#6d7268'; g.lineWidth = 3; g.stroke(); } circ(g, 170, y, 19, COL[s.L[i]]); circ(g, 170, y, 8, 'rgba(0,0,0,.45)'); circ(g, 830, y, 21, '#2a2e2a'); circ(g, 830, y, 12, '#050605'); rr(g, 892, y - 25, 60, 50, 6); g.fillStyle = '#cfc6a6'; g.fill(); sym(g, s.R[i], 922, y, 15, '#1c1812'); }
      for (let i = 0; i < s.n; i++) if (s.to[i] >= 0) wire(i, 830, LY(s, s.to[i])); if (s.dg >= 0) { wire(s.dg, s.mx, s.my); circ(g, s.mx, s.my, 14, '#c9a24a'); }
      if (s.sp > 0) for (let i = 0; i < 12; i++) { g.strokeStyle = i % 2 ? '#fff3b0' : '#8fd0ff'; g.lineWidth = 3; const a = Math.random() * TAU, l = 30 + Math.random() * 70; g.beginPath(); g.moveTo(830, s.sy); g.lineTo(830 + Math.cos(a) * l * 0.5 + Math.random() * 14, s.sy + Math.sin(a) * l * 0.5); g.lineTo(830 + Math.cos(a) * l, s.sy + Math.sin(a) * l); g.stroke(); }
    },
  },
  luces: {
    name: 'PANEL DE LUCES', tip: 'Enciéndelas todas. Cada botón cambia también las de al lado.', st: 'metal',
    make(r, lv) { const m = lv < 3 ? 3 : lv < 7 ? 4 : 5, s = { m, on: Array(m * m).fill(1), v: Array(m * m).fill(1) }; do for (const i of shuffle(r, seq(m * m)).slice(0, Math.min(m * m - 1, 2 + lv))) this.tog(s, i); while (s.on.every(Boolean)); s.o = [...s.on]; return s; },
    tog(s, i) { const m = s.m, x = i % m, y = (i / m) | 0; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + a >= 0 && x + a < m && y + b >= 0 && y + b < m) s.on[x + a + (y + b) * m] ^= 1; },
    pos(s, i) { const d = 510 / s.m; return [500 + (i % s.m - (s.m - 1) / 2) * d, 402 + (((i / s.m) | 0) - (s.m - 1) / 2) * d, d * 0.36]; }, rb: [806, 604, 150, 56],
    down(s, x, y) { if (inside(x, y, this.rb)) { s.on = [...s.o]; s.q.push('tick'); return; } for (let i = 0; i < s.m * s.m; i++) { const [a, b, q] = this.pos(s, i); if (near(x, y, a, b, q * 1.15)) { this.tog(s, i); s.q.push('tick'); if (s.on.every(Boolean)) s.done = true; return; } } },
    draw(g, s, dt) { for (let i = 0; i < s.m * s.m; i++) { const [x, y, q] = this.pos(s, i); s.v[i] += (s.on[i] - s.v[i]) * Math.min(1, dt * 12); const v = s.v[i]; circ(g, x, y + 4, q * 1.16, 'rgba(0,0,0,.6)'); circ(g, x, y, q * 1.12, '#5e6259'); circ(g, x, y, q, '#0c0f0c'); const c = g.createRadialGradient(x - q * 0.3, y - q * 0.35, q * 0.1, x, y, q); c.addColorStop(0, `rgb(${60 + 195 * v | 0},${58 + 180 * v | 0},${44 + 96 * v | 0})`); c.addColorStop(1, `rgb(${22 + 200 * v | 0},${24 + 120 * v | 0},${20 + 10 * v | 0})`); circ(g, x, y, q * 0.86, c); if (v > 0.1) glow(g, x, y, q * 2.1, '#ffb63c', v * 0.42); } button(g, this.rb, 'EMPEZAR', inside(s.mx, s.my, this.rb), 24); },
  },
  cuadro: {
    name: 'CUADRO ROTO', tip: 'Ordena las piezas. Pulsa una junto al hueco para moverla.', st: 'madera',
    make(r, lv, o) { const n = lv >= 6 ? 4 : 3, t = seq(n * n); let b = n * n - 1, p = -1; for (let k = 0; k < (o?.casa ? 9 : 14 + lv * 8); k++) { const x = b % n, y = (b / n) | 0, c = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, d]) => [x + a, y + d]).filter(([a, d]) => a >= 0 && d >= 0 && a < n && d < n).map(([a, d]) => a + d * n).filter((i) => i !== p), i = c[(r() * c.length) | 0]; [t[b], t[i]] = [t[i], t[b]]; p = b; b = i; } if (t.every((q, i) => q === i)) { t[b] = t[b - 1]; t[b - 1] = n * n - 1; } const im = document.createElement('canvas'); im.width = im.height = 540; const g = im.getContext('2d'); o?.casa ? picture(g, 1, 540, 540) : portrait(g, 0, 0, 540, 540, 0); return { n, t, im, a: t.map((_, i) => [i % n, (i / n) | 0]), casa: o?.casa, fin: 0 }; },
    mv(s, i) { const n = s.n, b = s.t.indexOf(n * n - 1), dx = Math.abs(i % n - b % n), dy = Math.abs(((i / n) | 0) - ((b / n) | 0)); if (dx + dy !== 1) return; [s.t[b], s.t[i]] = [s.t[i], s.t[b]]; s.a[b] = [i % n, (i / n) | 0]; s.q.push('slide'); if (s.t.every((q, k) => q === k)) s.done = true; },
    down(s, x, y) { const d = 540 / s.n, c = Math.floor((x - 60) / d), w = Math.floor((y - 128) / d); if (c >= 0 && w >= 0 && c < s.n && w < s.n) this.mv(s, c + w * s.n); },
    key(s, k) { const n = s.n, b = s.t.indexOf(n * n - 1), x = b % n, y = (b / n) | 0, q = { ArrowLeft: [1, 0], KeyA: [1, 0], ArrowRight: [-1, 0], KeyD: [-1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] }[k]; if (q && x + q[0] >= 0 && x + q[0] < n && y + q[1] >= 0 && y + q[1] < n) this.mv(s, x + q[0] + (y + q[1]) * n); },
    draw(g, s, dt) {
      const n = s.n, d = 540 / n; g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(52, 120, 556, 556); if (s.done) s.fin = Math.min(1, s.fin + dt * 2.5);
      s.t.forEach((q, i) => { const a = s.a[i]; a[0] += (i % n - a[0]) * Math.min(1, dt * 16); a[1] += (((i / n) | 0) - a[1]) * Math.min(1, dt * 16); if (q === n * n - 1 && !s.done) return; const X = 60 + a[0] * d, Y = 128 + a[1] * d; g.globalAlpha = q === n * n - 1 ? s.fin : 1; g.drawImage(s.im, (q % n) * d, ((q / n) | 0) * d, d, d, X, Y, d, d); g.globalAlpha = 1; if (s.fin < 1) { g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 4; g.strokeRect(X + 2, Y + 2, d - 4, d - 4); g.strokeStyle = 'rgba(255,240,210,.22)'; g.lineWidth = 2; g.strokeRect(X + 5, Y + 5, d - 10, d - 10); } });
      if (s.done && !s.casa && s.fin >= 1 && !s.eye) { s.eye = 1; const c = s.im.getContext('2d'); portrait(c, 0, 0, 540, 540, 1); s.q.push('whisper'); }
      const ink = s.casa ? '#4a3018' : '#c9bfa4'; text(g, 'Así tiene que quedar', 790, 186, 25, ink, 'center'); g.save(); g.translate(790, 330); g.rotate(0.03); g.fillStyle = '#d8d0ba'; g.fillRect(-122, -118, 244, 262); g.drawImage(s.im, -110, -106, 220, 220); g.restore();
    },
  },
  simon: {
    name: 'SECUENCIA', tip: 'Mira el orden y repítelo.', st: 'metal',
    make(r, lv) { const n = Math.min(9, 3 + lv); return { seq: Array.from({ length: n }, () => (r() * 4) | 0), ph: 'pausa', w: 1, i: 0, lit: -1, lt: 0, sp: Math.max(0.3, 0.62 - lv * 0.04) }; },
    B: [[300, 262, '#c8322a', 330], [700, 262, '#2c72d2', 392], [300, 520, '#e0b528', 494], [700, 520, '#33a048', 587]], rb: [422, 364, 156, 54],
    hit(s, k) { if (s.ph !== 'juega') return; s.lit = k; s.lt = 0.28; if (s.seq[s.i] === k) { s.q.push(['tone', this.B[k][3]]); if (++s.i >= s.seq.length) s.done = true; } else { s.q.push('bad'); s.ph = 'pausa'; s.w = 1.3; s.i = 0; s.err = 1; } },
    down(s, x, y) { if (inside(x, y, this.rb)) { s.ph = 'pausa'; s.w = 0.5; s.i = 0; return; } this.B.forEach(([a, b], k) => { if (Math.abs(x - a) < 170 && Math.abs(y - b) < 112) this.hit(s, k); }); },
    key(s, k) { const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(k); if (i >= 0) this.hit(s, i); },
    draw(g, s, dt) {
      s.lt -= dt; if (s.lt <= 0) s.lit = -1; if (s.ph === 'pausa') { s.w -= dt; if (s.w <= 0) { s.ph = 've'; s.i = 0; s.w = 0; } } else if (s.ph === 've') { s.w -= dt; if (s.w <= 0) { if (s.i >= s.seq.length) { s.ph = 'juega'; s.i = 0; } else { s.lit = s.seq[s.i++]; s.lt = s.sp * 0.7; s.w = s.sp; s.q.push(['tone', this.B[s.lit][3]]); } } }
      this.B.forEach(([x, y, c], k) => { const on = s.lit === k || s.done; rr(g, x - 172, y - 110, 344, 224, 22); g.fillStyle = '#0a0c0a'; g.fill(); rr(g, x - 162, y - 104, 324, 206, 18); g.fillStyle = c; g.globalAlpha = on ? 1 : 0.34; g.fill(); g.globalAlpha = 1; const q = g.createLinearGradient(0, y - 104, 0, y + 102); q.addColorStop(0, 'rgba(255,255,255,.28)'); q.addColorStop(0.35, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = q; g.fill(); if (on) glow(g, x, y, 260, c, 0.6); });
      circ(g, 500, 391, 118, '#171a17'); g.strokeStyle = '#6d7268'; g.lineWidth = 5; g.stroke(); button(g, this.rb, 'REPETIR', inside(s.mx, s.my, this.rb), 24); s.seq.forEach((_, i) => circ(g, 500 + (i - (s.seq.length - 1) / 2) * 23, 446, 8, s.done || (s.ph === 'juega' && i < s.i) ? '#ffd35a' : '#3a3e38')); text(g, s.ph === 'juega' ? 'Te toca' : s.err && s.ph === 'pausa' ? 'No era así' : 'Mira', 500, 336, 28, '#d8d2bc', 'center');
    },
  },
  candado: {
    name: 'CANDADO', tip: 'Averigua las tres cifras con las pistas. No se repite ninguna.', st: 'pizarra',
    fb(c, q) { let p = 0, m = 0; for (let i = 0; i < 3; i++) if (q[i] === c[i]) p++; else if (c.includes(q[i])) m++; return [p, m]; },
    make(r, lv) {
      const all = []; for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) for (let c = 0; c < 10; c++) if (a !== b && b !== c && a !== c) all.push([a, b, c]); const code = all[(r() * all.length) | 0], ok = (q, [k, p, m]) => { const f = this.fb(q, k); return f[0] === p && f[1] === m; }, fit = (cs) => all.filter((q) => cs.every((c) => ok(q, c)));
      let cs = [], cand = all; for (let z = 0; z < 4000; z++) { const q = all[(r() * all.length) | 0], [p, m] = this.fb(code, q); if (p + m > 2 || p > 1 || (p + m === 0 && cs.some((c) => c[1] + c[2] === 0))) continue; const n = cand.filter((u) => ok(u, [q, p, m])); if (n.length < cand.length) { cs.push([q, p, m]); cand = n; } if (cand.length === 1 && cs.some((c) => c[1] + c[2] === 0)) break; if (cs.length > 6) { cs = []; cand = all; } }
      if (lv > 1) for (const c of [...cs]) { const n = cs.filter((q) => q !== c); if (n.length >= 4 && fit(n).length === 1) cs = n; } cs.sort((a, b) => b[1] * 3 + b[2] - a[1] * 3 - a[2]); return { code, cs: cs.slice(0, 7), d: [0, 0, 0], v: [0, 0, 0], op: 0, sh: 0 };
    },
    ob: [702, 592, 226, 62], x0: (i) => 722 + i * 94,
    set(s, i, d) { s.d[i] = (s.d[i] + d + 10) % 10; s.v[i] -= d; s.q.push('tick'); },
    down(s, x, y) { for (let i = 0; i < 3; i++) { if (near(x, y, this.x0(i), 356, 42)) this.set(s, i, 1); else if (near(x, y, this.x0(i), 540, 42)) this.set(s, i, -1); } if (inside(x, y, this.ob)) this.go(s); },
    go(s) { if (s.d.every((q, i) => q === s.code[i])) s.done = true; else { s.sh = 0.5; s.q.push('bad'); } }, key(s, k) { const d = keyOf(k); if (d === 'OK') this.go(s); },
    say: ([, p, m]) => (p + m === 0 ? 'Ninguna es correcta' : p === 1 && m === 1 ? 'Dos correctas: una en su sitio y otra no' : p === 1 ? 'Una correcta y en su sitio' : m === 1 ? 'Una correcta, pero mal colocada' : 'Dos correctas, pero mal colocadas'),
    draw(g, s, dt) {
      const h = Math.min(86, 530 / s.cs.length); s.cs.forEach((c, i) => { const y = 176 + i * h; c[0].forEach((q, j) => { rr(g, 52 + j * 58, y - 27, 50, 54, 6); g.fillStyle = 'rgba(225,220,200,.1)'; g.fill(); g.strokeStyle = 'rgba(225,220,200,.6)'; g.lineWidth = 2.5; g.stroke(); text(g, q, 77 + j * 58, y + 2, 38, '#eee8d4', 'center', 700); }); const f = c[1] + c[2] === 0; text(g, this.say(c), 240, y + 1, 25, f ? '#e08a7a' : c[1] ? '#a8d88a' : '#e8cf7a'); });
      s.sh -= dt; if (s.done) s.op = Math.min(1, s.op + dt * 3); g.save(); g.translate(s.sh > 0 ? Math.sin(s.sh * 60) * 9 : 0, 0); const cx = 816; g.strokeStyle = '#9a9c98'; g.lineWidth = 30; g.beginPath(); g.moveTo(cx - 72, 300 - s.op * 34); g.lineTo(cx - 72, 226 - s.op * 34); g.arc(cx, 226 - s.op * 34, 72, Math.PI, 0); g.lineTo(cx + 72, (s.op ? 240 : 300) - s.op * 34); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 6; g.beginPath(); g.arc(cx, 226 - s.op * 34, 80, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
      rr(g, 668, 296, 296, 374, 26); const q = g.createLinearGradient(668, 0, 964, 0); q.addColorStop(0, '#6a5224'); q.addColorStop(0.3, '#c9a24c'); q.addColorStop(0.7, '#a8843a'); q.addColorStop(1, '#574218'); g.fillStyle = q; g.fill(); g.strokeStyle = '#2c2110'; g.lineWidth = 4; g.stroke();
      for (let i = 0; i < 3; i++) { const x = this.x0(i); s.v[i] += (0 - s.v[i]) * Math.min(1, dt * 14); for (const [y, e] of [[356, -1], [540, 1]]) { circ(g, x, y, 33, inside(s.mx, s.my, [x - 36, y - 36, 72, 72]) ? '#f0dca0' : '#8a6c30'); sym(g, 0, x, y, e < 0 ? 15 : 0, '#20180a'); if (e > 0) { g.fillStyle = '#20180a'; g.beginPath(); g.moveTo(x, y + 15); g.lineTo(x + 15, y - 12); g.lineTo(x - 15, y - 12); g.fill(); } } rr(g, x - 38, 402, 76, 92, 8); g.fillStyle = '#15110a'; g.fill(); g.save(); g.clip(); for (const e of [-1, 0, 1]) text(g, (s.d[i] + e + 10) % 10, x, 451 + (e + s.v[i]) * -82, 66, '#f4ecd2', 'center', 700); g.restore(); } button(g, this.ob, 'ABRIR', inside(s.mx, s.my, this.ob), 34); g.restore();
    },
  },
  tuberias: {
    name: 'TUBERÍAS', tip: 'Gira las piezas para llevar el agua de un lado al otro.', st: 'metal',
    make(r, lv) {
      const w = lv < 2 ? 5 : lv < 5 ? 6 : 7, h = lv < 3 ? 4 : 5, a = (r() * h) | 0, b = (r() * h) | 0; let P = null; for (let z = 0; !P && z < 60; z++) { const v = new Set([a * w]), st = [a * w]; let n = 0; while (st.length && n++ < 900) { const c = st.at(-1); if (c === b * w + w - 1 && st.length >= w + 2) { P = [...st]; break; } const x = c % w, y = (c / w) | 0, o = shuffle(r, [[1, 0], [-1, 0], [0, 1], [0, -1]]).map(([p, q]) => [x + p, y + q]).filter(([p, q]) => p >= 0 && q >= 0 && p < w && q < h && !v.has(p + q * w)); if (!o.length || c === b * w + w - 1) st.pop(); else { const k = o[0][0] + o[0][1] * w; v.add(k); st.push(k); } } }
      const t = [], k = []; for (let i = 0; i < w * h; i++) { t.push(r() < 0.2 ? 7 : r() < 0.55 ? 3 : 5); k.push((r() * 4) | 0); } const D = (p, q) => (q === p + 1 ? 2 : q === p - 1 ? 8 : q > p ? 4 : 1); P.forEach((c, i) => { const m = (i ? D(c, P[i - 1]) : 8) | (i < P.length - 1 ? D(c, P[i + 1]) : 2); t[c] = m === 5 || m === 10 ? 5 : 3; const bad = [0, 1, 2, 3].filter((q) => maskOf(t[c], q) !== m); k[c] = r() < 0.8 ? bad[(r() * bad.length) | 0] : [0, 1, 2, 3].find((q) => maskOf(t[c], q) === m); });
      const s = { w, h, a, b, t, k, P, an: k.map((q) => q), f: 0, flow: [] }; s.flow = this.calc(s); if (s.flow.fin) { s.k[P[1]]++; s.flow = this.calc(s); } return s;
    },
    calc(s) { const { w, h } = s, m = s.t.map((t, i) => maskOf(t, s.k[i])), on = Array(w * h).fill(0), Q = []; if (m[s.a * w] & 8) { on[s.a * w] = 1; Q.push(s.a * w); } while (Q.length) { const c = Q.shift(), x = c % w, y = (c / w) | 0; for (const [b, o, dx, dy] of [[1, 4, 0, -1], [2, 8, 1, 0], [4, 1, 0, 1], [8, 2, -1, 0]]) { const X = x + dx, Y = y + dy; if (m[c] & b && X >= 0 && Y >= 0 && X < w && Y < h && !on[X + Y * w] && m[X + Y * w] & o) { on[X + Y * w] = on[c] + 1; Q.push(X + Y * w); } } } const e = s.b * w + w - 1; on.fin = on[e] && m[e] & 2; return on; },
    G(s) { const d = Math.min(760 / s.w, 540 / s.h); return [500 - d * s.w / 2, 398 - d * s.h / 2, d]; },
    down(s, x, y) { const [X, Y, d] = this.G(s), c = Math.floor((x - X) / d), q = Math.floor((y - Y) / d); if (c < 0 || q < 0 || c >= s.w || q >= s.h) return; s.k[c + q * s.w]++; s.q.push('valve'); s.flow = this.calc(s); if (s.flow.fin) { s.done = true; s.q.push('water'); } },
    draw(g, s, dt) {
      const [X, Y, d] = this.G(s), u = d / 100, wt = '#3f8f86'; const pipe = (m, on) => { for (const [w, c] of [[46, '#0a0d0b'], [38, on ? '#5a7a70' : '#6a6e64'], [28, on ? '#83a89a' : '#8d9084'], [18, on ? wt : '#2a2e2a']]) { g.strokeStyle = c; g.lineWidth = w * u; g.lineCap = 'butt'; g.lineJoin = 'round'; g.beginPath(); if (m === 3) { g.moveTo(0, -50 * u); g.quadraticCurveTo(0, 0, 50 * u, 0); } else { g.moveTo(0, -50 * u); g.lineTo(0, 50 * u); if (m === 7) { g.moveTo(0, 0); g.lineTo(50 * u, 0); } } g.stroke(); } if (on) { g.strokeStyle = 'rgba(190,240,225,.5)'; g.lineWidth = 4 * u; g.setLineDash([14 * u, 26 * u]); g.lineDashOffset = -s.T * 90 * u; g.stroke(); g.setLineDash([]); } g.fillStyle = on ? '#6d8f82' : '#7d8076'; for (const [b, x, y, w, h] of [[1, -26, -50, 52, 9], [2, 41, -26, 9, 52], [4, -26, 41, 52, 9]]) if (m & b) g.fillRect(x * u, y * u, w * u, h * u); };
      for (const [x, y, e] of [[X - d * 0.5, Y + (s.a + 0.5) * d, 0], [X + (s.w + 0.5) * d, Y + (s.b + 0.5) * d, 1]]) { g.save(); g.translate(x, y); g.rotate(Math.PI / 2); pipe(5, !e || s.flow.fin); g.restore(); text(g, e ? 'SALIDA' : 'AGUA', x, y - d * 0.42, 20, '#c9c2ac', 'center'); }
      for (let i = 0; i < s.w * s.h; i++) { s.an[i] += (s.k[i] - s.an[i]) * Math.min(1, dt * 15); const x = X + (i % s.w + 0.5) * d, y = Y + (((i / s.w) | 0) + 0.5) * d; g.fillStyle = 'rgba(0,0,0,.36)'; g.fillRect(x - d / 2 + 2, y - d / 2 + 2, d - 4, d - 4); if (Math.abs(s.mx - x) < d / 2 && Math.abs(s.my - y) < d / 2) { g.fillStyle = 'rgba(220,210,170,.13)'; g.fillRect(x - d / 2 + 2, y - d / 2 + 2, d - 4, d - 4); } g.save(); g.translate(x, y); g.rotate(s.an[i] * Math.PI / 2); pipe(s.t[i], s.flow[i] > 0); g.restore(); }
    },
  },
  laberinto: {
    name: 'LABERINTO', tip: 'Lleva la luz hasta la puerta. Usa WASD o arrastra.', st: 'pizarra', wasd: true,
    make(r, lv) { const w = Math.min(21, 11 + lv * 2), h = Math.min(15, 7 + lv * 2 - (lv > 2 ? 1 : 0)) | 1, o = Array(w * h).fill(0), v = new Set([0]), st = [0]; while (st.length) { const c = st.at(-1), x = c % w, y = (c / w) | 0, n = [[1, 0, 2, 8], [-1, 0, 8, 2], [0, 1, 4, 1], [0, -1, 1, 4]].filter(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < w && y + b < h && !v.has(x + a + (y + b) * w)); if (!n.length) { st.pop(); continue; } const [a, b, p, q] = n[(r() * n.length) | 0], k = x + a + (y + b) * w; o[c] |= p; o[k] |= q; v.add(k); st.push(k); } for (let i = 0; i < w; i++) { const x = 1 + ((r() * (w - 2)) | 0), y = (r() * h) | 0; if (r() < 0.4) { o[x + y * w] |= 2; o[x + 1 + y * w] |= 8; } } const s = { w, h, o, p: 0, x: 0, y: 0, cd: 0, dn: 0, e: 0, ex: 0, ey: 0, ec: 5, lv }; const D = this.dist(s, 0).map((q, i) => (i % w > w * 0.55 || ((i / w) | 0) > h * 0.6 ? q : -1)); s.g = D.indexOf(Math.max(...D)); s.e = s.g; s.ex = s.e % w; s.ey = (s.e / w) | 0; return s; },
    dist(s, a) { const D = Array(s.w * s.h).fill(-1), Q = [a]; D[a] = 0; for (let i = 0; i < Q.length; i++) { const c = Q[i]; for (const [b, d] of [[1, -s.w], [2, 1], [4, s.w], [8, -1]]) if (s.o[c] & b && D[c + d] < 0) { D[c + d] = D[c] + 1; Q.push(c + d); } } return D; },
    G(s) { const d = Math.min(900 / s.w, 540 / s.h); return [500 - d * s.w / 2, 398 - d * s.h / 2, d]; }, down(s) { s.dn = 1; }, up(s) { s.dn = 0; },
    draw(g, s, dt, K) {
      const { w, h } = s, [X, Y, d] = this.G(s); s.cd -= dt; if (s.cd <= 0 && !s.done) { const c = s.p, x = c % w, y = (c / w) | 0; let dx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), dy = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0); if (s.dn) { dx = (s.mx - X) / d - x - 0.5; dy = (s.my - Y) / d - y - 0.5; } const tr = (Math.abs(dx) > Math.abs(dy) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]]).filter(([a, b]) => Math.abs(a) + Math.abs(b) > 0.45); for (const [a, b] of tr) { const m = a > 0 ? 2 : a < 0 ? 8 : b > 0 ? 4 : 1; if (s.o[c] & m) { s.p += m === 2 ? 1 : m === 8 ? -1 : m === 4 ? w : -w; s.cd = 0.105; break; } } if (s.p === s.g) s.done = true; }
      const D = s.lv > 1 && !s.done ? this.dist(s, s.p) : null; if (D) { s.ec -= dt; if (s.ec <= 0) { s.ec = Math.max(0.3, 0.62 - s.lv * 0.03); for (const [b, e] of [[1, -w], [2, 1], [4, w], [8, -1]]) if (s.o[s.e] & b && D[s.e + e] === D[s.e] - 1) { s.e += e; break; } if (D[s.e] <= 0) { s.q.push('bad'); s.q.push('whisper'); s.p = 0; s.e = s.g; s.ec = 4; } } }
      s.x += (s.p % w - s.x) * Math.min(1, dt * 18); s.y += (((s.p / w) | 0) - s.y) * Math.min(1, dt * 18); s.ex += (s.e % w - s.ex) * Math.min(1, dt * 6); s.ey += (((s.e / w) | 0) - s.ey) * Math.min(1, dt * 6);
      g.fillStyle = '#060807'; g.fillRect(X - 6, Y - 6, d * w + 12, d * h + 12); const px = X + (s.x + 0.5) * d, py = Y + (s.y + 0.5) * d, gx = X + (s.g % w + 0.5) * d, gy = Y + (((s.g / w) | 0) + 0.5) * d, rv = s.done ? 1200 : d * 3.4; g.save(); g.beginPath(); g.rect(X - 6, Y - 6, d * w + 12, d * h + 12); g.clip(); const q = g.createRadialGradient(px, py, 0, px, py, rv); q.addColorStop(0, '#6d5a34'); q.addColorStop(0.5, '#3a3020'); q.addColorStop(1, '#060807'); g.fillStyle = q; g.fillRect(X, Y, d * w, d * h);
      g.lineCap = 'round'; g.lineWidth = Math.max(5, d * 0.13); for (let i = 0; i < w * h; i++) { const x = X + (i % w) * d, y = Y + ((i / w) | 0) * d, a = Math.hypot(x + d / 2 - px, y + d / 2 - py); if (a > rv) continue; g.strokeStyle = `rgba(214,200,160,${1 - a / rv})`; g.beginPath(); if (!(s.o[i] & 1)) { g.moveTo(x, y); g.lineTo(x + d, y); } if (!(s.o[i] & 8)) { g.moveTo(x, y); g.lineTo(x, y + d); } if (!(s.o[i] & 2)) { g.moveTo(x + d, y); g.lineTo(x + d, y + d); } if (!(s.o[i] & 4)) { g.moveTo(x, y + d); g.lineTo(x + d, y + d); } g.stroke(); }
      glow(g, gx, gy, d * (1.3 + 0.2 * Math.sin(s.T * 3)), '#58d080', 0.75); g.fillStyle = '#9be8b0'; g.fillRect(gx - d * 0.16, gy - d * 0.24, d * 0.32, d * 0.48); if (D) { const ex = X + (s.ex + 0.5) * d, ey = Y + (s.ey + 0.5) * d; glow(g, ex, ey, d * 0.9, '#e02818', 0.6); for (const e of [-1, 1]) circ(g, ex + e * d * 0.13, ey, d * 0.08, '#fff'); } glow(g, px, py, d * 1.2, '#ffd98a', 0.9); circ(g, px, py, d * 0.2, '#fff6dc'); g.restore();
    },
  },
  balanza: {
    name: 'BALANZA', tip: 'Pon pesas hasta igualar el frasco. Pulsa una para ponerla o quitarla.', st: 'madera',
    make(r, lv) { const n = Math.min(10, 6 + (lv >> 1)), w = shuffle(r, seq(12 + lv * 3)).slice(0, n).map((q) => q + 1).sort((a, b) => a - b), k = lv > 3 ? 4 : 3, T = shuffle(r, w).slice(0, k).reduce((a, b) => a + b, 0); return { w, tg: T, on: w.map(() => 0), a: -0.3, ok: 0, p: w.map((_, i) => [0, 0]) }; },
    tray(s, i) { return [500 + (i - (s.w.length - 1) / 2) * (880 / s.w.length), 628]; }, R: (q) => 19 + Math.sqrt(q) * 5.2,
    down(s, x, y) { if (s.ok > 0) return; for (let i = 0; i < s.w.length; i++) { const [a, b] = s.p[i]; if (Math.abs(x - a) < Math.max(34, this.R(s.w[i])) && y > b - 66 && y < b + 22) { s.on[i] ^= 1; s.q.push(s.on[i] ? 'clink' : 'tick'); return; } } },
    draw(g, s, dt) {
      const sum = s.w.reduce((a, q, i) => a + (s.on[i] ? q : 0), 0), ta = cl((sum - s.tg) / s.tg * 0.45, -0.24, 0.24); s.a += (ta - s.a) * Math.min(1, dt * 5); if (sum === s.tg) { s.ok += dt; if (s.ok > 0.8) s.done = true; } else s.ok = 0;
      const cx = 500, cy = 196, L = 262, ends = [-1, 1].map((e) => [cx + e * L * Math.cos(s.a), cy + e * L * Math.sin(s.a)]), br = (a, b) => { const q = g.createLinearGradient(a, 0, b, 0); q.addColorStop(0, '#6a5020'); q.addColorStop(0.4, '#d8b45c'); q.addColorStop(1, '#6a5020'); return q; }; g.fillStyle = br(482, 518); g.fillRect(488, cy, 24, 336); g.fillStyle = br(380, 620); rr(g, 380, 522, 240, 30, 10); g.fill(); g.strokeStyle = '#d8b45c'; g.lineWidth = 17; g.lineCap = 'round'; g.beginPath(); g.moveTo(...ends[0]); g.lineTo(...ends[1]); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; g.stroke(); circ(g, cx, cy, 21, '#8a6a2a'); circ(g, cx, cy, 11, '#f0d48a');
      const py = ends.map((e) => e[1] + 218); ends.forEach(([x, y], k) => { g.strokeStyle = '#a88a48'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 122, py[k]); g.lineTo(x, y); g.lineTo(x + 122, py[k]); g.stroke(); g.fillStyle = br(x - 130, x + 130); g.beginPath(); g.moveTo(x - 134, py[k]); g.quadraticCurveTo(x, py[k] + 58, x + 134, py[k]); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, py[k], 134, 9, 0, 0, TAU); g.fill(); });
      { const [x] = ends[0], y = py[0]; rr(g, x - 48, y - 112, 96, 112, 14); g.fillStyle = 'rgba(120,150,120,.55)'; g.fill(); g.strokeStyle = 'rgba(220,235,215,.6)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#4a7a4a'; g.fillRect(x - 43, y - 72, 86, 66); g.fillStyle = '#5a3a20'; g.fillRect(x - 38, y - 132, 76, 24); g.fillStyle = '#efe6cc'; g.fillRect(x - 40, y - 62, 80, 42); text(g, s.tg + ' g', x, y - 40, 33, '#1a1510', 'center', 700); }
      let u = 0; const on = s.w.map((_, i) => i).filter((i) => s.on[i]), tw = on.reduce((a, i) => a + this.R(s.w[i]) * 1.75, 0); s.w.forEach((q, i) => { const r = this.R(q); let t = this.tray(s, i); if (s.on[i]) { t = [ends[1][0] - tw / 2 * Math.min(1, 236 / tw) + (u + r * 0.87) * Math.min(1, 236 / tw), py[1]]; u += r * 1.75; } const p = s.p[i]; if (!p[0]) [p[0], p[1]] = t; p[0] += (t[0] - p[0]) * Math.min(1, dt * 12); p[1] += (t[1] - p[1]) * Math.min(1, dt * 12); const [x, y] = p; g.fillStyle = br(x - r, x + r); rr(g, x - r, y - r * 1.2 - 6, r * 2, r * 1.2 + 6, 5); g.fill(); g.strokeStyle = 'rgba(40,25,5,.8)'; g.lineWidth = 2; g.stroke(); circ(g, x, y - r * 1.2 - 14, 9, '#d8b45c'); text(g, q, x, y - r * 0.6 - 2, 24, '#1a1206', 'center', 700); });
      text(g, sum + ' g', ends[1][0], ends[1][1] - 34, 30, sum === s.tg ? '#8fe08a' : '#e8dfc4', 'center', 700);
    },
  },
  parejas: {
    name: 'PAREJAS', tip: 'Encuentra las cartas iguales.', st: 'papel',
    make(r, lv) { const [c, f] = lv < 2 ? [4, 3] : lv < 5 ? [5, 4] : [6, 4], n = c * f / 2, k = shuffle(r, seq(12)).slice(0, n); return { c, f, k: shuffle(r, [...k, ...k]), up: Array(n * 2).fill(0), ok: Array(n * 2).fill(0), v: Array(n * 2).fill(0), sel: [], w: 0 }; },
    B(s, i) { const w = Math.min(130, 860 / s.c - 14), h = Math.min(w * 1.26, 548 / s.f - 12); return [500 + (i % s.c - s.c / 2) * (w + 14) + 7, 400 + (((i / s.c) | 0) - s.f / 2) * (h + 12) + 6, w, h]; },
    down(s, x, y) { if (s.w > 0) return; for (let i = 0; i < s.k.length; i++) if (!s.up[i] && inside(x, y, this.B(s, i))) { s.up[i] = 1; s.sel.push(i); s.q.push('card'); if (s.sel.length === 2) { const [a, b] = s.sel; if (s.k[a] === s.k[b]) { s.ok[a] = s.ok[b] = 1; s.sel = []; s.q.push('ok'); if (s.ok.every(Boolean)) s.done = true; } else s.w = 0.85; } return; } },
    draw(g, s, dt) { if (s.w > 0) { s.w -= dt; if (s.w <= 0) { for (const i of s.sel) s.up[i] = 0; s.sel = []; } } s.k.forEach((k, i) => { const [x, y, w, h] = this.B(s, i); s.v[i] += (s.up[i] - s.v[i]) * Math.min(1, dt * 11); const a = Math.cos(s.v[i] * Math.PI), W = w * Math.abs(a), X = x + (w - W) / 2; rr(g, X + 3, y + 6, W, h, 9); g.fillStyle = 'rgba(0,0,0,.45)'; g.fill(); rr(g, X, y, W, h, 9); g.fillStyle = a > 0 ? '#3a1614' : s.ok[i] ? '#cfe0b4' : '#efe6cc'; g.fill(); g.strokeStyle = '#120a06'; g.lineWidth = 2.5; g.stroke(); if (W < 8) return; g.save(); g.translate(X + W / 2, y + h / 2); g.scale(W / w, 1); if (a > 0) { g.strokeStyle = 'rgba(214,180,120,.6)'; g.lineWidth = 3; g.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18); icon(g, 0, 0, 0, w * 0.27, 'rgba(214,180,120,.75)'); } else icon(g, k, 0, 0, w * 0.34, s.ok[i] ? '#38502a' : '#241a12'); g.restore(); }); },
  },
  serie: {
    name: 'SERIES', tip: '¿Qué número falta en cada fila?', st: 'pizarra',
    make(r, lv) {
      const I = (a, b) => a + ((r() * (b - a + 1)) | 0), G = [() => { const a = I(1, 12), k = I(2, 5 + lv); return seq(6).map((i) => a + k * i); }, () => { const k = I(2, 4 + lv), a = k * 5 + I(1, 20); return seq(6).map((i) => a - k * i); }, () => { const a = I(1, 4); return seq(6).map((i) => a * 2 ** i); }, () => { const a = I(1, 9), k = I(1, 3); let v = a; return seq(6).map((i) => (v += i ? k * i : 0)); }, () => { const a = I(1, 5), b = I(2, 7), o = [a, b]; while (o.length < 6) o.push(o.at(-1) + o.at(-2)); return o; }, () => { const a = I(1, 9), b = I(20, 40), k = I(1, 4), m = I(1, 4); return seq(6).map((i) => (i % 2 ? b - m * (i >> 1) : a + k * (i >> 1))); }];
      return { rows: shuffle(r, seq(Math.min(G.length, 3 + (lv >> 1)))).slice(0, 3).map((k) => { const v = G[k](); return { v, h: lv < 2 ? 5 : I(2, 5) }; }), c: 0, t: '', sh: 0 };
    },
    press(s, k) { s.pk = k; s.pt = s.T; if (k === 'C') s.t = ''; else if (k === 'OK') { if (!s.t) return; const q = s.rows[s.c]; if (+s.t === q.v[q.h]) { q.ok = 1; s.c++; s.t = ''; s.q.push('ok'); if (s.c >= 3) s.done = true; } else { s.t = ''; s.sh = 0.5; s.q.push('bad'); } } else if (s.t.length < 3) s.t += k; s.q.push('beep'); },
    down(s, x, y) { const k = padHit(x, y, 664, 190, 88); if (k && !s.done) this.press(s, k); }, key(s, c) { const k = keyOf(c); if (k && !s.done) this.press(s, k); },
    draw(g, s, dt) { s.sh -= dt; s.rows.forEach((q, i) => { const y = 230 + i * 152, cur = i === s.c; if (cur) { rr(g, 34, y - 58, 596, 116, 10); g.fillStyle = 'rgba(230,220,180,.09)'; g.fill(); } q.v.forEach((v, j) => { const x = 88 + j * 97 + (cur && s.sh > 0 ? Math.sin(s.sh * 60) * 7 : 0), h = j === q.h; if (h) { rr(g, x - 43, y - 38, 86, 76, 8); g.fillStyle = q.ok ? '#2c4a2a' : '#0b0e0c'; g.fill(); g.strokeStyle = q.ok ? '#8fe08a' : cur ? '#ffd35a' : '#6a6a5a'; g.lineWidth = 3; g.stroke(); } text(g, h ? (q.ok ? v : cur ? s.t || '?' : '?') : v, x, y + 2, 44, h ? (q.ok ? '#b8f0a8' : '#ffd98a') : '#ece6d2', 'center', 700); }); }); pad(g, s, 664, 190, 88); },
  },
  // la salida: 1 2 3 8 7, las cifras de los pósteres
  teclado: {
    name: 'SALIDA', tip: 'Escribe las cinco cifras de los pósteres, en orden.', st: 'metal',
    make() { return { t: '', sh: 0, seen: 0 }; },
    press(s, k) { if (s.done || s.sh > 0) return; s.pk = k; s.pt = s.T; if (k === 'C') s.t = ''; else if (k !== 'OK' && s.t.length < 5) s.t += k; s.q.push('beep'); if (s.t.length === 5) { if (s.t === CODE) s.done = true; else { s.sh = 0.9; s.q.push('bad'); } } },
    down(s, x, y) { const k = padHit(x, y, 604, 176, 104); if (k) this.press(s, k); }, key(s, c) { const k = keyOf(c); if (k) this.press(s, k); },
    draw(g, s, dt) { if (s.sh > 0) { s.sh -= dt; if (s.sh <= 0) s.t = ''; } const c = s.done ? '#7af08a' : s.sh > 0 ? '#ff5a48' : '#ffb84a'; rr(g, 48, 176, 508, 150, 12); g.fillStyle = '#070908'; g.fill(); g.strokeStyle = '#6d7268'; g.lineWidth = 4; g.stroke(); for (let i = 0; i < 5; i++) { const x = 108 + i * 97; text(g, s.t[i] ?? '–', x, 254, 96, s.t[i] ? c : '#3a3222', 'center', 700); } glow(g, 302, 250, 300, c, 0.16); text(g, 'Pósteres encontrados', 302, 392, 27, '#c9c2ac', 'center'); for (let i = 0; i < 5; i++) { const x = 72 + i * 97, on = s.seen >> i & 1; rr(g, x, 424, 72, 98, 4); g.fillStyle = on ? '#b5a985' : 'rgba(0,0,0,.45)'; g.fill(); g.strokeStyle = on ? '#241a12' : '#4a4e48'; g.lineWidth = 3; g.stroke(); text(g, on ? CODE[i] : '?', x + 36, 475, 58, on ? '#8c100c' : '#4a4e48', 'center', 700); } text(g, s.done ? 'ABIERTO' : s.sh > 0 ? 'CÓDIGO INCORRECTO' : s.seen === 31 ? 'Ya los tienes todos' : 'Busca los que faltan por las paredes', 302, 590, 28, c, 'center'); pad(g, s, 604, 176, 104); },
  },
};
export const TIPOS = ['cables', 'luces', 'cuadro', 'simon', 'candado', 'tuberias', 'laberinto', 'balanza', 'parejas', 'serie'];
export function newPuzzle(type, r, lv, o) { const s = PUZ[type].make(r, lv, o); s.type = type; s.q = []; s.T = 0; s.mx = 500; s.my = 420; s.o = s.o ?? null; s.opt = o || {}; return s; }
export const input = (s, k, ...a) => { if (!s.done) PUZ[s.type][k]?.(s, ...a); };
// dibuja un fotograma; mode: 0 en reposo, 1 en uso; win: texto del premio
export function drawPuzzle(g, s, dt, mode, keys, win) {
  const P = PUZ[s.type], casa = s.opt.casa; s.T += dt; if (s.done) s.dt = (s.dt || 0) + dt; g.save(); g.drawImage(back(casa ? 'casa' : P.st), 0, 0); const ink = casa || P.st === 'papel'; text(g, casa ? 'EL PUZLE DE MICHI' : P.name, 50, 56, 50, ink ? '#3a2614' : '#efe8d2', 'left', 700); text(g, P.tip, 50, 96, 25, ink ? '#5a4024' : '#a9a48f'); g.save(); P.draw(g, s, dt, keys || {}); g.restore();
  if (s.done && s.dt > 0.55 && win) { const a = cl((s.dt - 0.55) * 4, 0, 1); g.globalAlpha = a; g.fillStyle = 'rgba(4,8,5,.8)'; g.fillRect(0, 262, PW, 176); g.fillStyle = '#7af08a'; g.fillRect(0, 262, PW, 4); g.fillRect(0, 434, PW, 4); text(g, win[0], 500, 324, 62, '#c8ffc8', 'center', 700); text(g, win[1] || '', 500, 388, 31, '#e8e2ce', 'center'); g.globalAlpha = 1; }
  if (mode && !s.done && !s.touch) { const x = s.mx, y = s.my; g.fillStyle = '#fff8e0'; g.strokeStyle = '#14100a'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 38); g.lineTo(x + 9, y + 30); g.lineTo(x + 16, y + 45); g.lineTo(x + 23, y + 42); g.lineTo(x + 16, y + 27); g.lineTo(x + 28, y + 27); g.closePath(); g.fill(); g.stroke(); }
  if (!mode) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, PW, PH); } g.restore();
}
