// El armario: chico o chica, ropa, pelo y todos los colores
import { ROPA, DISFRAZ, PATRON, DIBUJO, CON_DIBUJO, PALETA, PIELES, PELOS, OJOS, Persona, limpiaLook, lookAzar, texturasListas } from './gente.js';

const X0 = 12.9, Z0 = 108.4, H2 = Math.PI / 2;
const VISTA = { sexo: [3.9, 1.2, 1.0, 34], todo: [3.35, 1.12, 0.93, 34], cuerpo: [1.15, 1.62, 1.6, 30], pelo: [1.15, 1.62, 1.6, 30], extras: [1.3, 1.62, 1.58, 30], arriba: [2.4, 1.36, 1.22, 32], abajo: [2.3, 0.85, 0.62, 32], pies: [1.6, 0.6, 0.18, 32] };
export function creaArmario({ scene, cam, W, snd, modoLuz, bulbL, damp }) {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, raiz = el('div', 'screen'); raiz.id = 'arm'; raiz.hidden = true; document.body.append(raiz);
  const A = { on: false, look: limpiaLook(null), tab: 'arriba', giro: 0, giroV: 0, p: null, dos: [], v: [...VISTA.todo], ab: 0, sh: 0 };
  const pone = (l, z = Z0) => { const p = new Persona(l); p.g.position.set(X0, 0, z); p.g.rotation.y = -H2; scene.add(p.g); return p; };
  const quita = () => { A.p?.quita(); A.p = null; for (const p of A.dos) p.quita(); A.dos = []; };
  const cambia = () => { A.look = limpiaLook(A.look); A.p?.look(A.look); if (A.p) A.p.g.rotation.y = -H2 + A.giro; snd.cloth?.({ x: X0, y: 1.2, z: Z0 }); pinta(); };

  // ---------- ¿chico o chica?
  function pregunta() {
    quita(); A.paso = 'sexo'; const a = limpiaLook({ ...lookAzar(1), s: 1, h: 1, hc: '#3a2418', a: [0, '#2f6fb0', '#f2f2ee', 0], d: 0, b: [0, '#35557f', '#d8d8d8', 0], z: [0, '#e8e8e6', '#f0f0ee', 0], g: [0], f: [0], p: '#d9a47f', c: 0, o: '#6a4420' }), b = limpiaLook({ ...a, s: 0, h: 7, hc: '#5e3a20', o: '#5a9a6a', a: [4, '#c8302a', '#f4f4f0', 0], d: 1 }); A.dos = [pone(a, Z0 - 0.5), pone(b, Z0 + 0.5)];
    const q = el('div'); q.id = 'armQ'; q.append(el('h2', '', '¿Chico o chica?')); const f = el('div', 'dos'); for (const [s, t] of [[1, 'Chico'], [0, 'Chica']]) { const x = el('button', 'big', t); x.onclick = () => { snd.click(1500); A.look = limpiaLook(s ? a : b); quita(); A.paso = 'ropa'; A.tab = 'arriba'; A.p = pone(A.look); A.giro = 0; pinta(); }; f.append(x); } q.append(f); raiz.replaceChildren(q);
  }
  // ---------- panel de ropa
  const TABS = [['cuerpo', 'Cuerpo'], ['pelo', 'Pelo'], ['arriba', 'Arriba'], ['abajo', 'Abajo'], ['pies', 'Pies'], ['extras', 'Extras']];
  function fila(t) { const d = el('div', 'fila'); d.append(el('label', '', t)); const c = el('div', 'chips'); d.append(c); return [d, c]; }
  function elige(o, t, l, v, f) { const [d, c] = fila(t); l.forEach((n, i) => { const b = el('button', i === v ? 'on' : '', n); b.onclick = () => { snd.click(1500); f(i); cambia(); }; c.append(b); }); o.append(d); }
  function colores(o, t, l, v, f) {
    const [d, c] = fila(t); c.classList.add('cols'); for (const h of l) { const b = el('button', 'sw' + (h === v ? ' on' : '')); b.style.background = h; b.setAttribute('aria-label', 'Color ' + h); b.onclick = () => { f(h); cambia(); }; c.append(b); }
    const m = el('span', 'mas' + (l.includes(v) ? '' : ' on')), i = el('input'); i.type = 'color'; i.value = v; i.setAttribute('aria-label', t + ': otro color'); let q = 0; i.oninput = () => { f(i.value); A.look = limpiaLook(A.look); clearTimeout(q); q = setTimeout(() => A.p?.look(A.look), 40); }; i.onchange = () => cambia(); m.append(i, el('span', '', 'Otro')); c.append(m); o.append(d);
  }
  function pinta() {
    const l = A.look, sc = raiz.querySelector('#armO')?.scrollTop || 0, p = el('div'); p.id = 'armP'; const t = el('div', 'tabs'); for (const [k, n] of TABS) { const b = el('button', k === A.tab ? 'on' : '', n); b.onclick = () => { snd.click(1200); A.tab = k; pinta(); raiz.querySelector('#armO').scrollTop = 0; }; t.append(b); }
    const o = el('div'); o.id = 'armO'; const n = (k) => ROPA[k].map((q) => q[1]);
    if (A.tab === 'cuerpo') { elige(o, 'Eres', ['Chica', 'Chico'], l.s, (i) => { l.s = i; }); elige(o, 'Cara', ['1', '2', '3', '4'], l.c, (i) => { l.c = i; }); colores(o, 'Piel', PIELES, l.p, (v) => { l.p = v; }); colores(o, 'Ojos', OJOS, l.o, (v) => { l.o = v; }); }
    else if (A.tab === 'pelo') { elige(o, 'Peinado', n('pelo'), l.h, (i) => { l.h = i; }); colores(o, 'Color del pelo', PELOS, l.hc, (v) => { l.hc = v; }); }
    else if (A.tab === 'arriba') { elige(o, 'Prenda', n('arriba'), l.a[0], (i) => { l.a[0] = i; }); colores(o, 'Color', PALETA, l.a[1], (v) => { l.a[1] = v; }); colores(o, 'Segundo color', PALETA, l.a[2], (v) => { l.a[2] = v; }); elige(o, 'Estampado', PATRON, l.a[3], (i) => { l.a[3] = i; }); if (CON_DIBUJO.includes(ROPA.arriba[l.a[0]][0])) elige(o, 'Dibujo', DIBUJO, l.d, (i) => { l.d = i; }); }
    else if (A.tab === 'abajo') { const m = ROPA.arriba[l.a[0]]; if (m[2]) o.append(el('p', 'aviso', `Llevas ${m[1].toLowerCase()}: no necesita nada más abajo. Cambia la prenda de arriba para elegir otra cosa.`)); else { elige(o, 'Prenda', n('abajo'), l.b[0], (i) => { l.b[0] = i; }); colores(o, 'Color', PALETA, l.b[1], (v) => { l.b[1] = v; }); colores(o, 'Segundo color', PALETA, l.b[2], (v) => { l.b[2] = v; }); elige(o, 'Estampado', PATRON.slice(0, 11), l.b[3], (i) => { l.b[3] = i; }); } }
    else if (A.tab === 'pies') { elige(o, 'Calzado', n('pies'), l.z[0], (i) => { l.z[0] = i; }); colores(o, 'Color', PALETA, l.z[1], (v) => { l.z[1] = v; }); colores(o, 'Calcetines', PALETA, l.z[2], (v) => { l.z[2] = v; }); }
    else { elige(o, 'Skin', DISFRAZ, l.k[0], (i) => { l.k[0] = i; }); if (l.k[0]) { colores(o, 'Color del cuerpo', ['#f0ae78', ...PALETA], l.k[1], (v) => { l.k[1] = v; }); colores(o, 'Color de los pinchos', ['#80593c', ...PALETA], l.k[2], (v) => { l.k[2] = v; }); } else { elige(o, 'En la cabeza', n('cabeza'), l.g[0], (i) => { l.g[0] = i; }); if (l.g[0]) { colores(o, 'Color', PALETA, l.g[1], (v) => { l.g[1] = v; }); colores(o, 'Segundo color', PALETA, l.g[2], (v) => { l.g[2] = v; }); if (['gorra', 'lana'].includes(ROPA.cabeza[l.g[0]][0])) elige(o, 'Estampado', PATRON.slice(0, 9), l.g[3], (i) => { l.g[3] = i; }); } elige(o, 'Gafas', n('gafas'), l.f[0], (i) => { l.f[0] = i; }); if (l.f[0]) colores(o, 'Montura', PALETA, l.f[1], (v) => { l.f[1] = v; }); } }
    const f = el('div', 'pie'), r = el('button', '', 'Al azar'), q = el('button', 'go', A.listo || 'Listo'); r.onclick = () => { snd.click(1700); A.look = { ...lookAzar(l.s), p: l.p, c: l.c, k: l.k }; cambia(); }; q.onclick = () => cierra(true); f.append(r, q); p.append(el('h2', '', A.titulo || 'Tu armario'), t, o, f); raiz.replaceChildren(p); o.scrollTop = sc;
  }
  // ---------- abrir y cerrar
  function abre({ look, preguntar = false, titulo, listo, fin }) { A.on = true; document.body.classList.add('vist'); A.fin = fin; A.titulo = titulo; A.listo = listo; A.look = limpiaLook(look); A.antes = A.look; A.giro = A.giroV = 0; A.v = [...(preguntar ? VISTA.sexo : VISTA.todo)]; A.ab = 0; A.paso = 'ropa'; A.tab = 'arriba'; for (const e of document.querySelectorAll('.screen')) e.hidden = e !== raiz; document.body.classList.remove('play'); document.exitPointerLock?.(); if (preguntar) pregunta(); else { quita(); A.p = pone(A.look); pinta(); } snd.creak?.({ x: 14.2, z: Z0 }); return A; }
  function cierra(ok) { if (!A.on) return; A.on = false; document.body.classList.remove('vist'); quita(); raiz.hidden = true; raiz.replaceChildren(); cam.clearViewOffset(); for (const l of bulbL) { l.lamp = null; l.f = 0; } puertas(0); const f = A.fin; A.fin = null; f?.(A.look, ok); }
  const puertas = (k) => { const P = W.H.arm?.p; if (!P) return; const e = k * k * (3 - 2 * k); P[0].rotation.y = -H2 - 1.95 * e; P[1].rotation.y = -H2 + 1.95 * e; };
  addEventListener('keydown', (e) => { if (A.on && e.key === 'Escape' && A.paso === 'ropa') { e.preventDefault(); cierra(true); } });
  { let x = null; raiz.addEventListener('pointerdown', (e) => { if (e.target === raiz || e.target.id === 'armQ') x = e.clientX; }); addEventListener('pointermove', (e) => { if (x === null || !A.on) return; A.giroV = (e.clientX - x) * 0.011; A.giro += A.giroV; x = e.clientX; }); addEventListener('pointerup', () => { x = null; }); }
  // ---------- cada cuadro: cámara, luces y persona
  A.paso_ = (dt) => {
    W.showZone(13, 108, false); modoLuz(true); A.ab = Math.min(1, A.ab + dt * 0.9); puertas(A.ab); A.giroV *= Math.exp(-dt * 5); if (Math.abs(A.giroV) > 1e-4) A.giro += A.giroV * dt * 20;
    raiz.classList.toggle('q', A.paso === 'sexo'); const V = A.paso === 'sexo' ? VISTA.sexo : (A.look.k[0] && ['pelo', 'cuerpo', 'extras', 'arriba'].includes(A.tab) ? VISTA.todo : VISTA[A.tab]) || VISTA.todo, k = damp(5, dt), al = A.p ? (A.look.s ? 1 : 0.95) : 1; for (let i = 0; i < 4; i++) A.v[i] += (V[i] * (i && i < 3 ? al : 1) - A.v[i]) * k; const w = innerWidth, h = innerHeight, est = w < 760, pa = A.paso === 'ropa' && !est ? Math.min(470, w * 0.44) : 0, fx = pa / 2, fy = A.paso === 'ropa' && est ? h * 0.25 : 0, le = est ? 1.25 : w / h < 1.3 ? 1.12 : 1;
    cam.position.set(X0 - A.v[0] * le, A.v[1], Z0 - 0.02); cam.rotation.set(Math.atan2(A.v[2] - A.v[1], A.v[0] * le), -H2, 0); cam.fov = A.v[3]; cam.setViewOffset(w, h, -fx, fy, w, h); cam.updateProjectionMatrix();
    A.sh -= dt; bulbL.forEach((l, i) => { const q = [[X0 - 2.2, 2.25, Z0 - 1.3, 9.5], [X0 - 2.6, 1.55, Z0 + 1.6, 5], [X0 + 0.4, 2.7, Z0 + 0.4, 2.6]][i]; if (!q) { l.intensity = 0; return; } if (l.lamp !== A) { l.lamp = A; l.position.set(q[0], q[1], q[2]); l.distance = 9; if (l.castShadow) l.shadow.needsUpdate = true; } l.intensity = q[3]; l.color.set(0xffdfba); if (l.castShadow && i < 2 && A.sh < 0) l.shadow.needsUpdate = true; }); if (A.sh < 0) A.sh = 0.09;
    if (A.p) { A.p.g.rotation.y = -H2 + A.giro; A.p.mueve(dt, {}); } A.dos.forEach((p) => p.mueve(dt, {}));
  };
  Object.assign(A, { abre, cierra, raiz, listas: texturasListas }); return A;
}
