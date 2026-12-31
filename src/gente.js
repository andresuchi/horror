// Gente de verdad: cuerpos, ropa y pelo de MakeHuman (CC0), con todos los colores a elegir
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

let G = null, ini = null; // datos ya abiertos
export const hayGente = () => !!G;
const T3 = { i16: Int16Array, u16: Uint16Array, u8: Uint8Array, i8: Int8Array }, toma = (d) => new T3[d[2]](G.b, G.o + d[0], d[1]);
export function cargaGente() {
  return (ini ||= (async () => {
    const s = globalThis.PERSONAS; if (!s || typeof DecompressionStream === 'undefined') return false; globalThis.PERSONAS = null;
    const r = await (await fetch('data:application/octet-stream;base64,' + s)).blob(), b = await new Response(r.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), v = new DataView(b), n = v.getUint32(4, true), c = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n)));
    G = { b, o: 8 + n + ((4 - (n % 4)) % 4), c }; G.ids = Object.fromEntries(c.huesos.map((h, i) => [h[0], i])); return true;
  })().catch((e) => { console.warn('gente', e); return false; }));
}

// ---------- catálogo: lo que sale en el armario
export const ROPA = {
  arriba: [['camiseta', 'Camiseta'], ['ancha', 'Camiseta ancha'], ['larga', 'Manga larga'], ['camisa', 'Camisa'], ['sudadera', 'Sudadera'], ['jersey', 'Jersey de lana'], ['chaqueta', 'Chaqueta'], ['plumas', 'Plumas'], ['traje', 'Traje'], ['peto', 'Peto vaquero', 1], ['vestido', 'Vestido', 1],
    ['tirantes', 'Sin mangas'], ['camisac', 'Camisa de manga corta'], ['deporte', 'Camiseta deportiva'], ['polar', 'Forro polar'], ['chaleco', 'Chaleco acolchado'], ['cuero', 'Cazadora de cuero'], ['vaquera', 'Cazadora vaquera'], ['abrigo', 'Abrigo largo'], ['vestidol', 'Vestido largo', 1]],
  abajo: [['vaqueros', 'Vaqueros'], ['chandal', 'Chándal'], ['pantalon', 'Pantalón'], ['bermudas', 'Bermudas'], ['cortos', 'Vaqueros cortos'], ['falda', 'Falda'], ['vuelo', 'Falda de vuelo'], ['mallas', 'Mallas'],
    ['pana', 'Pantalón de lana'], ['cuerop', 'Pantalón de cuero'], ['futbol', 'Pantalón de deporte'], ['piratas', 'Piratas'], ['pijama', 'Pantalón de pijama'], ['faldavaq', 'Falda vaquera'], ['largaf', 'Falda larga']],
  pies: [['zapato2', 'Deportivas'], ['zapato1', 'Zapatos'], ['zapato3', 'Zapatos de vestir'], ['botas', 'Botas'],
    ['zapato5', 'Zapatillas de correr'], ['zapato6', 'Zapatillas de malla'], ['lona', 'Botines de lona'], ['agua', 'Botas de agua'], ['pantuflas', 'Pantuflas'], ['calcetin', 'Solo calcetines']],
  pelo: [['', 'Rapado'], ['short01', 'Corto'], ['short02', 'Corto liso'], ['short04', 'Con tupé'], ['short03', 'Media melena corta'], ['bob01', 'Melena con flequillo'], ['bob02', 'Melena recta'], ['long01', 'Largo'], ['ponytail01', 'Coleta'], ['braid01', 'Trenza'], ['afro01', 'Afro']],
  cabeza: [['', 'Nada'], ['gorra', 'Gorra'], ['lana', 'Gorro de lana'], ['noel', 'Gorro de Navidad'], ['fedora', 'Sombrero'], ['cascos', 'Cascos']],
  gafas: [['', 'Nada'], ['gafas', 'Gafas'], ['sol', 'Gafas de sol']],
};
export const DISFRAZ = ['Normal', 'El Protanto'];
export const PATRON = ['Liso', 'Rayas', 'Rayas verticales', 'Cuadros', 'Lunares', 'Estrellas', 'Camuflaje', 'Degradado', 'Corazones', 'Navidad', 'Rombos', 'Mitad y mitad', 'Mangas de otro color'];
export const DIBUJO = ['Ninguno', 'Michi', 'Calavera', 'Estrella', 'Corazón', 'Rayo', 'Sonrisa', 'Número', 'HORROR'];
// prendas que comparten patrón con otra pero son de otra tela
const CORTE = { deporte: 'camiseta', polar: 'sudadera', cuero: 'chaqueta', vaquera: 'chaqueta', pana: 'pantalon', cuerop: 'pantalon', futbol: 'bermudas', pijama: 'chandal', faldavaq: 'falda' };
const TEJ = { tirantes: 0, camisac: 5, deporte: 4, polar: 2, chaleco: 4, cuero: 3, vaquera: 1, abrigo: 6, vestidol: 5, pana: 2, cuerop: 3, futbol: 4, piratas: 4, pijama: 5, faldavaq: 1, largaf: 5, zapato5: 3, zapato6: 3, lona: 5, agua: 7, pantuflas: 2, calcetin: 2, camiseta: 0, ancha: 0, larga: 0, camisa: 5, sudadera: 0, jersey: 2, chaqueta: 5, plumas: 4, traje: 6, peto: 1, vestido: 5, vaqueros: 1, chandal: 0, pantalon: 6, bermudas: 6, cortos: 1, falda: 6, vuelo: 5, mallas: 4, culote: 0, zapato1: 3, zapato2: 3, zapato3: 3, botas: 3, gorra: 5, lana: 2, noel: 2, fedora: 6, cascos: 7, gafas: 7, sol: 7 };
const SEXOS = new Set(['tirantes', 'camisac', 'camiseta', 'camisa', 'vaqueros', 'chandal', 'gorra', 'lana', 'noel', 'cascos', 'gafas', 'sol']), CORTAS = new Set(['falda', 'vuelo', 'faldavaq', 'largaf']);
export const CON_DIBUJO = ['camiseta', 'ancha', 'larga', 'sudadera', 'jersey', 'vestido', 'tirantes', 'deporte', 'polar', 'vestidol'];
export const BASE = { s: 1, c: 0, p: '#d9a47f', o: '#5a7f9c', h: 1, hc: '#3a2418', a: [0, '#2f6fb0', '#f2f2ee', 0], d: 0, b: [0, '#35557f', '#d8d8d8', 0], z: [0, '#e8e8e6', '#f0f0ee', 0], g: [0, '#b8302a', '#f2efe6', 0], f: [0, '#1c1c1e', '#20242a', 0], k: [0, '#f0ae78', '#80593c'] };
const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d), ent = (v, n, d = 0) => (Number.isInteger(v) && v >= 0 && v < n ? v : d);
// lo que llega de otro jugador se revisa siempre
export function limpiaLook(l) {
  const q = l && typeof l === 'object' ? l : {}, r = { s: ent(q.s, 2, 1), c: ent(q.c, 4), p: hex(q.p, BASE.p), o: hex(q.o, BASE.o), h: ent(q.h, ROPA.pelo.length, 1), hc: hex(q.hc, BASE.hc), d: ent(q.d, DIBUJO.length) };
  for (const [k, n] of [['a', 'arriba'], ['b', 'abajo'], ['z', 'pies'], ['g', 'cabeza'], ['f', 'gafas']]) { const v = Array.isArray(q[k]) ? q[k] : []; r[k] = [ent(v[0], ROPA[n].length), hex(v[1], BASE[k][1]), hex(v[2], BASE[k][2]), ent(v[3], PATRON.length)]; } const k = Array.isArray(q.k) ? q.k : []; r.k = [ent(k[0], DISFRAZ.length), hex(k[1], BASE.k[1]), hex(k[2], BASE.k[2])]; return r;
}
const AL = (l) => l[(Math.random() * l.length) | 0];
export const PALETA = ['#f4f4f0', '#c9c9c4', '#8a8d90', '#4a4d52', '#1d1e21', '#7a1f1c', '#c8302a', '#e8642a', '#f0a02c', '#f4d03c', '#9cc53a', '#3f8f45', '#1f5a3a', '#2fa9a0', '#5ac4e8', '#2f6fb0', '#1f3a78', '#5a3a9c', '#9a4ac0', '#e07ab8', '#f4b8cc', '#8a5a34', '#c8a070', '#e8dcc0'];
export const PIELES = ['#f6d9c4', '#eec3a4', '#e0ac88', '#d9a47f', '#c08a62', '#a06a46', '#80503a', '#5f3a28', '#432818'], PELOS = ['#0f0d0c', '#2a1a12', '#3a2418', '#5e3a20', '#8a5a2c', '#b8843c', '#dcb868', '#efe0b4', '#8c2f16', '#c4501c', '#9a9a9a', '#e8e8e8', '#e060a0', '#6a3ac0', '#2a6ad8', '#28a870'], OJOS = ['#3a2210', '#6a4420', '#8a6a34', '#4a6a3a', '#5a9a6a', '#5a7f9c', '#3a78c8', '#8ab8d8', '#8a8f94', '#7a4ab0', '#b83030'];
export const lookAzar = (s = Math.random() < 0.5 ? 0 : 1) => { const c = () => AL(PALETA), n = (k) => (Math.random() * ROPA[k].length) | 0; return limpiaLook({ s, c: (Math.random() * 4) | 0, p: AL(PIELES), o: AL(OJOS), h: s ? AL([0, 1, 1, 2, 3, 4, 10]) : AL([4, 5, 6, 7, 7, 8, 9, 10]), hc: AL(PELOS.slice(0, 10)), a: [n('arriba'), c(), c(), Math.random() < 0.5 ? 0 : (Math.random() * PATRON.length) | 0], d: Math.random() < 0.35 ? 1 + ((Math.random() * (DIBUJO.length - 1)) | 0) : 0, b: [n('abajo'), c(), c(), 0], z: [n('pies'), c(), c(), 0], g: [Math.random() < 0.3 ? n('cabeza') : 0, c(), c(), 0], f: [Math.random() < 0.2 ? 1 : 0, c(), '#20242a', 0] }); };
// lo que lleva puesto: [pieza, colorA, colorB, patrón, dibujo]
function puesto(l) {
  const r = [], n = (k, i) => ROPA[k][i][0], pz = (id) => { id = CORTE[id] || id; return SEXOS.has(id) ? id + l.s : id; }, a = n('arriba', l.a[0]), b = n('abajo', l.b[0]), mono = !!ROPA.arriba[l.a[0]][2]; r.push([a, pz(a), ...l.a.slice(1), CON_DIBUJO.includes(a) ? l.d : 0]); if (!mono) r.push([b, pz(b), ...l.b.slice(1), 0]); if (a === 'vestido' || a === 'vestidol' || (!mono && CORTAS.has(b))) r.push(['culote', 'culote', '#1b1c1f', '#1b1c1f', 0, 0]);
  const z = n('pies', l.z[0]); r.push([z, z, ...l.z.slice(1), 0]); if (l.g[0]) { const g = n('cabeza', l.g[0]); r.push([g, pz(g), ...l.g.slice(1), 0]); } if (l.f[0]) { const g = n('gafas', l.f[0]); r.push([g, pz(g), ...l.f.slice(1), 0]); } return r;
}

// ---------- cuerpos
const FO = new Map(), ALTO = [1.7, 1.79];
function forma(s, c) {
  const k = s * 4 + c; if (FO.has(k)) return FO.get(k); const C = G.c, B = C.cuerpo[s], p = toma(B.p), n = p.length / 3, P = new Float32Array(p.length), top = B.cab[3] / 10, e = ALTO[s] / (top + 0.842);
  for (let i = 0; i < p.length; i++) P[i] = p[i] * C.esc; if (c) { const d = toma(B.caras[c - 1]), v = toma(C.cab); for (let i = 0; i < v.length; i++) for (let j = 0; j < 3; j++) P[v[i] * 3 + j] += d[i * 3 + j] * C.esc; }
  for (let i = 0; i < n; i++) { P[i * 3] *= e; P[i * 3 + 1] = (P[i * 3 + 1] + 0.842) * e; P[i * 3 + 2] *= e; }
  const J = C.huesos.map(([, , l]) => { const q = [0, 0, 0]; for (const i of l) for (let j = 0; j < 3; j++) q[j] += P[i * 3 + j] / l.length; return new THREE.Vector3(...q); }), r = { s, c, P, J, e, cab: new THREE.Vector3(B.cab[0] / 10 * e, (B.cab[1] / 10 + 0.842) * e, B.cab[2] / 10 * e) }; FO.set(k, r); return r;
}
// ---------- piezas: se amoldan al cuerpo elegido
const PZ = new Map();
function pieza(n, F, gorro) {
  const k = n + '|' + F.s + F.c + (gorro ? 'g' : ''); if (PZ.has(k)) return PZ.get(k); const C = G.c, d = C.piezas[n], P = F.P, HI = toma(C.pesos[0]), HW = toma(C.pesos[1]), pv = toma(d.pv), uv = toma(d.uv), f = toma(d.f), nv = pv.length; let V, N, SI, SW;
  if (d.cuerpo) { V = P; SI = HI; SW = HW; }
  else {
    const r = toma(d.r), w = toma(d.w), o = toma(d.o), m = d.n, es = d.esc.map((e, j) => (e ? Math.abs(P[e[0] * 3 + j] - P[e[1] * 3 + j]) / e[2] : 0.1 * F.e)); V = new Float32Array(m * 3); SI = new Uint8Array(m * 4); SW = new Uint8Array(m * 4); const id = [], pe = [];
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < 3; j++) V[i * 3 + j] = o[i * 3 + j] * C.esc * 10 * es[j]; id.length = pe.length = 0;
      for (let q = 0; q < 3; q++) { const a = r[i * 3 + q], x = w[i * 3 + q] / 8192; for (let j = 0; j < 3; j++) V[i * 3 + j] += P[a * 3 + j] * x; if (d.rig === undefined) { const y = Math.min(1, Math.max(0, x)); if (y > 0) for (let z = 0; z < 4; z++) { const h = HI[a * 4 + z], u = HW[a * 4 + z] * y; if (!u) continue; const g = id.indexOf(h); g < 0 ? (id.push(h), pe.push(u)) : (pe[g] += u); } } }
      if (d.rig !== undefined) { SI[i * 4] = d.rig; SW[i * 4] = 255; continue; } let t = 0; const or = id.map((_, q) => q).sort((a, b) => pe[b] - pe[a]).slice(0, 4); for (const q of or) t += pe[q]; let re = 255; or.forEach((q, z) => { const u = Math.round(pe[q] / t * 255); SI[i * 4 + z] = id[q]; SW[i * 4 + z] = u; re -= u; }); SW[i * 4] += re;
    }
    // con gorro, el pelo se aplasta dentro
    if (gorro) { const c = F.cab, e = F.e * 0.1, R = 0.9 * e; for (let i = 0; i < m; i++) { const x = V[i * 3] - c.x, y = V[i * 3 + 1] - c.y, z = V[i * 3 + 2] - c.z, l = Math.hypot(x, y, z), k = Math.min(1, Math.max(0, (y + 0.12 * e) / (0.3 * e))), M = R * 1.035; if (k > 0 && l > M) { const q = 1 + (M / l - 1) * k; V[i * 3] = c.x + x * q; V[i * 3 + 1] = c.y + y * q; V[i * 3 + 2] = c.z + z * q; } } }
  }
  const nn = V.length / 3; N = new Float32Array(V.length); for (let i = 0; i < f.length; i += 4) { const a = pv[f[i]] * 3, b = pv[f[i + 1]] * 3, c = pv[f[i + 2]] * 3, e = pv[f[i + 3]] * 3, x = V[c] - V[a], y = V[c + 1] - V[a + 1], z = V[c + 2] - V[a + 2], X = V[e] - V[b], Y = V[e + 1] - V[b + 1], Z = V[e + 2] - V[b + 2], p = y * Z - z * Y, q = z * X - x * Z, r = x * Y - y * X; for (const h of [a, b, c, e]) { N[h] += p; N[h + 1] += q; N[h + 2] += r; } }
  for (let i = 0; i < nn; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let j = 0; j < 3; j++) N[i * 3 + j] /= l; }
  const g = new THREE.BufferGeometry(), po = new Float32Array(nv * 3), no = new Int8Array(nv * 4), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) { const a = pv[i]; for (let j = 0; j < 3; j++) { po[i * 3 + j] = V[a * 3 + j]; no[i * 4 + j] = Math.round(N[a * 3 + j] * 127); } for (let j = 0; j < 4; j++) { si[i * 4 + j] = SI[a * 4 + j]; sw[i * 4 + j] = SW[a * 4 + j]; } }
  g.setAttribute('position', new THREE.BufferAttribute(po, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(uv), 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
  if (d.tl) g.setAttribute('tl', new THREE.BufferAttribute(new Int16Array(toma(d.tl)), 3)); const ix = new Uint16Array(f.length / 4 * 6); for (let i = 0, j = 0; i < f.length; i += 4) { const [a, b, c, e] = [f[i], f[i + 1], f[i + 2], f[i + 3]]; ix[j++] = a; ix[j++] = b; ix[j++] = c; ix[j++] = a; ix[j++] = c; ix[j++] = e; }
  const r = { g, ix, pv, si, sw, d }; if (d.cuerpo) { g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.4); } else g.setIndex(new THREE.BufferAttribute(ix, 1)); PZ.set(k, r); return r;
}
const BRAZO = () => (G.brz ||= new Set(['braz', 'ante', 'ante2', 'mano'].flatMap((b) => [G.ids[b + 'L'], G.ids[b + 'R']]).concat(Object.keys(G.ids).filter((k) => /^d\d\d[LR]$/.test(k)).map((k) => G.ids[k]))));
// índice de caras visibles: quita la piel tapada por la ropa y, en primera persona, deja solo los brazos
function caras(r, tapa, brazos, sinB) { // sinB: marcas que no se dibujan
  const { ix, pv, si, sw } = r, o = [], tl = sinB && r.g.attributes.tl; let br = null; if (brazos) { const B = BRAZO(); br = new Uint8Array(pv.length); for (let i = 0; i < pv.length; i++) { let w = 0; for (let j = 0; j < 4; j++) if (B.has(si[i * 4 + j])) w += sw[i * 4 + j]; br[i] = w > 150 ? 1 : 0; } }
  for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2]; if (tapa && tapa[pv[a]] && tapa[pv[b]] && tapa[pv[c]]) continue; if (br && !(br[a] && br[b] && br[c])) continue; if (tl && sinB.includes(tl.getZ(a))) continue; o.push(a, b, c); } return new Uint16Array(o);
}

// ---------- texturas
const TX = new Map(); let neutra = null;
async function abre(n) { const [o, l, w, h] = G.c.tex[n], b = await createImageBitmap(new Blob([new Uint8Array(G.b, G.o + o, l)], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); return { b, w, h }; }
function pixeles(b, x, y, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, x, y, w, h, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; }
const lista = (t, aniso = 8) => { t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t; };
function pon1() { return (neutra ||= lista(new THREE.DataTexture(new Uint8Array([128, 128, 128, 0]), 1, 1, THREE.RGBAFormat))); }
// cada webp gris trae cuatro mapas en cuartos (o dos, el pelo): se juntan en una textura de cuatro canales. Las filas van de arriba abajo, así que se da la vuelta a la v en el sombreador
function textura(n, tipo) {
  if (TX.has(n)) return TX.get(n); const [, , w, h] = G.c.tex[n], t = new THREE.DataTexture(new Uint8Array(w * h * 4).fill(128), w, h, THREE.RGBAFormat); TX.set(n, t); t.userData.p = abre(n).then(({ b }) => {
    const o = t.image.data; if (tipo === 'color') { o.set(pixeles(b, 0, 0, w, h)); t.colorSpace = THREE.SRGBColorSpace; } else if (tipo === 'pelo') { const l = pixeles(b, 0, 0, w, h), a = pixeles(b, w, 0, w, h); for (let i = 0; i < o.length; i += 4) { o[i] = o[i + 1] = o[i + 2] = l[i]; o[i + 3] = a[i]; } } else { const q = [pixeles(b, 0, 0, w, h), pixeles(b, w, 0, w, h), pixeles(b, 0, h, w, h), pixeles(b, w, h, w, h)]; for (let i = 0; i < o.length; i += 4) for (let j = 0; j < 4; j++) o[i + j] = q[j][i]; } b.close(); lista(t); t.onUpdate = () => { t.image = { data: null, width: w, height: h }; }; t.userData.ok = true; });
  t.flipY = false; return t;
}
// dibujos para el pecho
const DB = new Map();
function dibujo(i, col) {
  const k = i + col; if (DB.has(k)) return DB.get(k); const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), P2 = Math.PI * 2; g.translate(256, 256); g.fillStyle = g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'; const hueco = (f) => { g.globalCompositeOperation = 'destination-out'; f(); g.globalCompositeOperation = 'source-over'; }, circ = (x, y, r, s = 1) => { g.beginPath(); g.ellipse(x, y, r, r * s, 0, 0, P2); g.fill(); };
  if (i === 1) { circ(0, 30, 165, 0.86); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 158, 10); g.lineTo(s * 150, -190); g.lineTo(s * 40, -100); g.fill(); } hueco(() => { for (const s of [-1, 1]) circ(s * 68, 8, 30, 1.25); g.beginPath(); g.moveTo(-20, 66); g.lineTo(20, 66); g.lineTo(0, 88); g.fill(); g.lineWidth = 9; g.beginPath(); g.arc(-26, 92, 26, 0, Math.PI * 0.9); g.stroke(); g.beginPath(); g.arc(26, 92, 26, 0.3, Math.PI); g.stroke(); for (const s of [-1, 1]) for (const y of [66, 88, 110]) { g.beginPath(); g.moveTo(s * 86, y); g.lineTo(s * 190, y - 14 + (y - 88) * 0.6); g.stroke(); } }); g.lineWidth = 9; for (const s of [-1, 1]) { circ(s * 68, 12, 12, 1.7); for (const y of [66, 88, 110]) { g.beginPath(); g.moveTo(s * 160, y - 6 + (y - 88) * 0.4); g.lineTo(s * 215, y - 14 + (y - 88) * 0.8); g.stroke(); } } }
  else if (i === 2) { circ(0, -40, 160, 0.95); g.fillRect(-95, 60, 190, 105); hueco(() => { for (const s of [-1, 1]) circ(s * 66, -26, 46, 1.05); g.beginPath(); g.moveTo(0, 28); g.lineTo(-24, 74); g.lineTo(24, 74); g.fill(); for (let x = -57; x <= 57; x += 38) g.fillRect(x - 5, 104, 10, 70); }); }
  else if (i === 3) { g.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? 88 : 215; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }
  else if (i === 4) { g.beginPath(); g.moveTo(0, 190); g.bezierCurveTo(-290, 0, -190, -215, 0, -90); g.bezierCurveTo(190, -215, 290, 0, 0, 190); g.fill(); }
  else if (i === 5) { g.beginPath(); for (const [x, y] of [[40, -220], [-110, 30], [-15, 30], [-55, 220], [120, -50], [20, -50]]) g.lineTo(x, y); g.fill(); }
  else if (i === 6) { circ(0, 0, 195); hueco(() => { for (const s of [-1, 1]) circ(s * 66, -48, 25, 1.5); g.lineWidth = 24; g.beginPath(); g.arc(0, 20, 108, 0.25, Math.PI - 0.25); g.stroke(); }); }
  else if (i === 7) { g.font = '900 380px "Arial Black",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('9', 0, 20); }
  else if (i === 8) { g.font = '900 112px "Arial Black",Impact,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HORROR', 0, 0, 480); hueco(() => { for (let j = 0; j < 40; j++) circ(Math.sin(j * 91.7) * 240, Math.cos(j * 47.3) * 60, 2 + (j % 5) * 1.6); }); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.flipY = true; DB.set(k, t); return t;
}

// ---------- materiales
const RUIDO = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.3)*.28+vn(p*4.3+3.1)*.17;}`;
const FTELA = `uniform sampler2D tG,tE;uniform vec3 cA,cB;uniform int pat,tej;uniform float hayE,brillo,ruda,kL;varying vec3 vTl;varying vec2 vG;
${RUIDO}
float li(float x,float a,float w){return smoothstep(a-w,a+w,x);}
float cor(vec2 p){p.y=-p.y;p.x=abs(p.x);if(p.y+p.x>1.)return sqrt(dot(p-vec2(.25,.75),p-vec2(.25,.75)))-.3535;return sqrt(min(dot(p-vec2(0.,1.),p-vec2(0.,1.)),dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);}
float est(vec2 p,float r){float a=atan(p.x,p.y),k=6.2832/5.;a=mod(a+k*.5,k)-k*.5;vec2 q=length(p)*vec2(cos(a),abs(sin(a)));vec2 e=vec2(r*.38*cos(k*.5)-r,r*.38*sin(k*.5));vec2 n=normalize(vec2(-e.y,e.x));return -dot(q-vec2(r,0.),n);}
vec3 patron(vec2 q,vec3 A,vec3 B,float fl){float w=max(fwidth(q.x),fwidth(q.y))*.8+1e-4;
 if(pat==1){float s=abs(fract(q.y/.62)-.5);return mix(A,B,li(s,.25,w/.62));}
 if(pat==2){float s=abs(fract(q.x/.34)-.5);return mix(A,B,li(s,.36,w/.34));}
 if(pat==3){vec2 f=abs(fract(q/.92)-.5),g=abs(fract(q/.92+.5)-.5);float a=li(f.x,.27,w),b=li(f.y,.27,w);vec3 c=mix(A,A*.32,(a+b)*.5);float l=max(1.-li(g.x,.018,w),1.-li(g.y,.018,w));return mix(c,B,l*.85);}
 if(pat==4){vec2 p=q/.5;p.x+=step(1.,mod(p.y,2.))*.5;p=fract(p)-.5;return mix(B,A,li(length(p),.24,w/.5));}
 if(pat==5){vec2 p=q/.85;p.x+=step(1.,mod(p.y,2.))*.5;vec2 i=floor(p);p=(fract(p)-.5);float a=(h21(i)-.5)*.9;p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;return mix(B,A,li(est(p,.33),0.,w));}
 if(pat==6){float n=fb(q*vec2(1.1,1.7)+3.),m=fb(q*vec2(1.4,2.1)+19.);vec3 c=mix(A,B,li(n,.52,.012));c=mix(c,(A+B)*.22,li(m,.6,.012));return mix(c,A*1.35,li(fb(q*1.9+41.),.68,.012));}
 if(pat==7)return mix(B,A,smoothstep(1.,5.6,q.y));
 if(pat==8){vec2 p=q/.62;p.x+=step(1.,mod(p.y,2.))*.5;p=(fract(p)-.5)*2.6+vec2(0.,.5);p.y=1.-p.y;return mix(B,A,li(cor(vec2(p.x,1.-p.y)-vec2(0.,1.-1.)),0.,w*3.));}
 if(pat==9){float y=q.y-3.9;vec2 g=floor(q/.09)*.09+.045;float b=0.;vec2 p=vec2(mod(g.x+.6,1.2)-.6,g.y-3.9);vec2 a=abs(p);if(abs(y)<.62){b=max(step(min(a.x,a.y),.05)*step(length(p),.5),step(abs(a.x-a.y),.05)*step(length(p),.42));}float z=step(abs(abs(g.y-3.9)-.76),.05);float d=step(mod(floor(g.x/.09)+floor(g.y/.09),2.),.5)*step(abs(abs(g.y-3.9)-.95),.1);vec2 g3=floor(q/.09);vec2 c3=floor(g3/9.),l3=mod(g3,9.)-4.;float s=step(.45,h21(c3))*step(abs(l3.x)+abs(l3.y),1.5)*step(1.25,abs(y));return mix(A,B,max(max(b,z),max(d,s)));}
 if(pat==10){vec2 p=q/vec2(.8,1.2);vec2 f=fract(p)-.5;float d=abs(f.x)+abs(f.y);float w2=w*1.4;vec3 c=mix(B,A,li(d,.5,w2));vec2 g=fract(p+.5)-.5;float l=abs(abs(g.x)-abs(g.y));return mix(c,mix(A,vec3(1.),.6),(1.-li(l,.012,w2))*.8);}
 if(pat==11)return mix(A,B,li(q.x*(fl>.5&&fl<1.5?1.:-1.),0.,w));
 if(pat==12&&fl>3.5&&fl<4.5)return B; return A;}
float hilo(vec2 q){vec2 p; // altura del tejido, de 0 a 1
 if(tej==1){p=q*vec2(95.,95.);return .5+.5*sin((p.x+p.y)*1.3)+.25*vn(p*.9);}
 if(tej==2){p=q*vec2(17.,21.);float c=fract(p.x)-.5;return (1.-abs(c)*1.7)*(.55+.45*sin((p.y+abs(c)*1.5)*6.2832))+vn(q*120.)*.25;}
 if(tej==3)return fb(q*26.)*.9+vn(q*90.)*.2;
 if(tej==4){p=q*120.;return .12*(sin(p.x)+sin(p.y));}
 if(tej==6){p=q*vec2(110.,110.);return .5+.3*sin(p.x+p.y)+.2*vn(p);}
 if(tej==7)return 0.;
 p=q*vec2(62.,74.);float c=fract(p.x)-.5;return (1.-abs(c)*1.6)*(.6+.4*sin((p.y+abs(c))*6.2832))+vn(p*1.7)*.35;}
float altura(vec2 q,float d){float f=fwidth(q.x)+fwidth(q.y),m=tej==2?.0016:tej==1?.0006:tej==3?.0006:tej==4?.0001:.00055,k=clamp(1.-f*(tej==2?9.:30.),0.,1.);float r=tej==3||tej==7||tej==2?0.:.005*(1.-abs(2.*fb(q*vec2(.55,.9)+vec2(0.,fb(q*.7)*1.4))-1.))*smoothstep(.0,.6,1.);return hilo(q)*m*k+r*d;}`;
const vtl = (s) => { s.vertexShader = 'attribute vec3 tl;varying vec3 vTl;varying vec2 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTl=vec3(tl.xy/2000.,tl.z);vG=vec2(uv.x,1.-uv.y);'); };
const BUMP = `vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float dt_=dot(sx,R1)*faceDirection;`;
function matTela(o) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), U = (m.userData.u = { tG: { value: o.t || pon1() }, tE: { value: o.e || pon1() }, hayE: { value: o.e ? 1 : 0 }, cA: { value: new THREE.Color(o.A) }, cB: { value: new THREE.Color(o.B) }, pat: { value: o.pat || 0 }, tej: { value: o.tej || 0 }, kL: { value: 1 }, brillo: { value: o.tej === 4 ? 0.42 : 0 }, ruda: { value: [0.92, 0.86, 1, 0.5, 0.56, 0.88, 0.8, 0.35][o.tej || 0] } });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); vtl(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FTELA)
      .replace('#include <map_fragment>', `vec4 gq=texture2D(tG,vG);float fl=floor(vTl.z+.5);vec2 q=vTl.xy;if(fl>4.5&&fl<5.5)gq=vec4(.5,.5,.5,0.);vec3 cc=fl>2.5&&fl<3.5?vec3(0.):fl>1.5&&fl<2.5?cB:patron(q,cA,cB,fl);if(fl>4.5&&fl<5.5)gq=vec4(.5,.5,.5,0.);float mk=gq.a;cc=mix(cc,mk>.75?cB:vec3(.86),fl>1.5&&fl<3.5?0.:smoothstep(.2,.5,mk));float det=gq.b*2.;
        if(tej==1&&(fl<1.5||fl>3.5)){float f=smoothstep(.95,2.1,det);cc=mix(cc*mix(.5,1.,smoothstep(.3,1.1,det)),mix(cc,vec3(.8,.86,.93),.5),f);float w=h21(floor(q*vec2(95.,48.)));cc*=.82+.36*w;}else cc*=mix(1.,det,tej==3?.9:.8);
        if(hayE>.5&&fl>.5&&fl<1.5){vec2 e=(q-vec2(0.,EY))/2.1+.5;if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){vec4 t=texture2D(tE,e);cc=mix(cc,t.rgb*(.86+.14*det),t.a*(.9+.1*h21(floor(q*60.))));}}
        if(tej==0||tej==5)cc*=(.88+.24*vn(q*vec2(40.,55.)))*(.95+.1*fb(q*6.));if(tej==2)cc*=.72+.42*clamp(hilo(q),0.,1.);
        diffuseColor.rgb=cc*kL;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fl>2.5&&fl<3.5?.06:ruda;')
      .replace('#include <normal_fragment_maps>', `{${BUMP} vec2 d1=dFdx(vG),d2=dFdy(vG);vec3 n2=vec3(gq.rg*2.-1.,1.);n2.xy*=1.15; vec3 T=sx*d2.y-sy*d1.y,B2=-sx*d2.x+sy*d1.x;float mx=inversesqrt(max(max(dot(T,T),dot(B2,B2)),1e-18));if(tej!=7){vec3 nn=normalize(normal+(T*n2.x-B2*n2.y)*mx*faceDirection*sign(d1.x*d2.y-d1.y*d2.x)); vec2 qx=q+dFdx(q),qy=q+dFdy(q);float dd=fl>1.5&&fl<3.5?.2:1.,h0=altura(q,dd),hx=altura(qx,dd)-h0,hy=altura(qy,dd)-h0;normal=normalize(abs(dt_)*nn-sign(dt_)*(hx*R1+hy*R2));}}`)
      .replace('#include <opaque_fragment>', `{float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);if(tej!=3&&tej!=7)outgoingLight+=reflectedLight.indirectDiffuse*fr*.5+reflectedLight.directDiffuse*fr*.25;}\n#include <opaque_fragment>`).replace(/\bEY\b/g, (o.ey ?? 4.35).toFixed(2));
  }; m.customProgramCacheKey = () => 'tela' + (o.ey ?? 4.35).toFixed(2); return m;
}
function matPiel(l, s) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.55 }), U = (m.userData.u = { tP: { value: textura('piel' + s, 'color') }, tC: { value: textura('cuero' + s, 'color') }, cP: { value: new THREE.Color(l.p) }, cH: { value: new THREE.Color(l.hc) }, kL: { value: 1 }, rel: { value: 1 }, dens: { value: l.h ? 0.9 : 0.42 } });
  m.onBeforeCompile = (q) => {
    Object.assign(q.uniforms, U); q.vertexShader = 'varying vec2 vG;varying vec3 vO;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=vec2(uv.x,1.-uv.y);vO=position;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tP,tC;uniform vec3 cP,cH;uniform float dens,kL,rel;varying vec2 vG;varying vec3 vO;\n' + RUIDO).replace('#include <map_fragment>', 'vec3 tp=texture2D(tP,vG).rgb*2.;float cu=texture2D(tC,vG).r*dens;vec3 cc=cP*pow(max(tp,vec3(0.)),vec3(1.18));cc*=.93+.14*fb(vG*260.);cc=mix(cc,cH*.55+cP*.05,smoothstep(.15,.85,cu)*.92);diffuseColor.rgb=cc*kL;')
      .replace('#include <roughnessmap_fragment>', 'float por=fb(vG*900.);float roughnessFactor=mix(.62,.46,por)+cu*.3;')
      .replace('#include <normal_fragment_maps>', `{${BUMP} float k=clamp(1.-(fwidth(vG.x)+fwidth(vG.y))*420.,0.,1.);if(k>0.){vec2 g=vG*900.;float h0=fb(g),hx=fb(g+dFdx(g))-h0,hy=fb(g+dFdy(g))-h0;normal=normalize(abs(dt_)*normal-sign(dt_)*(hx*R1+hy*R2)*.0005*rel*k);}}`)
      .replace('#include <opaque_fragment>', '{float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.5);outgoingLight+=reflectedLight.directDiffuse*vec3(.24,.05,.02)*fr+reflectedLight.indirectDiffuse*vec3(.25,.1,.06)*fr;}\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'piel'; return m;
}
function matPelo(l, n, suave, ceja) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62, side: THREE.DoubleSide, transparent: suave, depthWrite: !suave }), U = (m.userData.u = { tH: { value: textura(n, 'pelo') }, cH: { value: new THREE.Color(l.hc) }, os: { value: ceja || 1 } });
  m.onBeforeCompile = (q) => {
    Object.assign(q.uniforms, U); q.vertexShader = 'varying vec2 vG;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=vec2(uv.x,1.-uv.y);');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tH;uniform vec3 cH;uniform float os;varying vec2 vG;').replace('#include <map_fragment>', `vec4 th=texture2D(tH,vG);float al=th.a;${ceja ? 'if(al<.02)discard;diffuseColor.a=smoothstep(.02,.75,al);' : suave ? 'if(al<.02||al>.62)discard;diffuseColor.a=smoothstep(.02,.62,al);' : 'if(al<.55)discard;'}float lz=th.r*2.6;diffuseColor.rgb=cH*os*(.28+.72*lz)+cH*cH*max(lz-1.,0.)*.4;`)
      .replace('#include <opaque_fragment>', 'outgoingLight+=reflectedLight.directDiffuse*pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),2.)*.35;\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'pelo' + +!!suave + +!!ceja; return m;
}
function matOjos(l) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.08 }), U = (m.userData.u = { tO: { value: textura('ojos', 'color') }, cO: { value: new THREE.Color(l.o) } });
  m.onBeforeCompile = (q) => { Object.assign(q.uniforms, U); q.vertexShader = 'varying vec2 vG;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=vec2(uv.x,1.-uv.y);'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tO;uniform vec3 cO;varying vec2 vG;').replace('#include <map_fragment>', 'vec3 t=texture2D(tO,vG).rgb;float d=min(distance(vG,vec2(.7035,.2955)),distance(vG,vec2(.2925,.7045)));float ir=smoothstep(.1185,.108,d);float g=dot(t,vec3(.33));vec3 iris=cO*(g*3.4+.1)+g*g*.35;diffuseColor.rgb=mix(t*vec3(.93,.92,.92),iris,ir);'); }; m.customProgramCacheKey = () => 'ojos'; return m;
}

// ---------- la persona: esqueleto, mallas y movimiento
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), EU = new THREE.Euler(), UNO = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const base = (M, u, h) => { v4.copy(h).addScaledVector(u, -h.dot(u)).normalize(); v5.crossVectors(u, v4); return M.makeBasis(u, v4, v5); };
const lerp = (a, b, k) => a + (b - a) * k, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sua = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// el Protanto: cuerpo de caja con tapa, tres pinchos delante, brazos y piernas de bloque
export const CUBO = { PH: 0.98, PF: 0.66 }; const PA = 0.8, PH = 0.98, PF = 0.66; let GC = null;
function caraTx(tapa, cara) { // en grises: el color lo pone cada uno
  const c = document.createElement('canvas'); c.width = 512; c.height = cara ? 640 : 512; const g = c.getContext('2d'), w = 512, h = c.height, q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fff'); q.addColorStop(0.55, '#f2f2f2'); q.addColorStop(1, '#8a837c'); g.fillStyle = q; g.fillRect(0, 0, w, h); const e = g.createRadialGradient(w * 0.42, h * 0.36, 60, w / 2, h / 2, w * 0.85); e.addColorStop(0, 'rgba(255,255,255,.35)'); e.addColorStop(1, 'rgba(70,40,20,.42)'); g.fillStyle = e; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(60,30,10,.06)'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 1.5); }
  if (tapa) { const y = h * tapa, k = g.createLinearGradient(0, 0, w, 0); k.addColorStop(0, 'rgba(255,255,255,.75)'); k.addColorStop(1, 'rgba(255,250,240,.4)'); g.fillStyle = k; g.fillRect(0, 0, w, y); g.fillStyle = '#4d382b'; g.fillRect(0, y - 5, w, 10); }
  g.strokeStyle = '#4d382b'; g.lineWidth = cara ? 20 : 34; g.strokeRect(0, 0, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const PL = '#f0ae78', nx = (g) => (g.index ? g.toNonIndexed() : g), tinta = (g, c) => { const q = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) q.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return nx(g); };
function geoCubo() {
  if (GC) return GC; const C = PF / 2, k = (g, x, y, z) => g.translate(x, y, z), caja = (w, h, d, q = 0.018) => new RoundedBoxGeometry(w, h, d, 3, q), pin = [], bor = [], det = [];
  for (const [x, h, a] of [[-0.115, 0.27, 0.07], [0, 0.33, 0], [0.115, 0.27, -0.07]]) for (const b of [0, 1]) { const g = nx(k(new THREE.ConeGeometry(0.071 + b * 0.014, h + b * 0.05, 20, 1), 0, h / 2 - (b ? 0.004 : 0), 0).rotateZ(a)); k(g, x, PH / 2 - 0.15, C + 0.012); (b ? bor : pin).push(g); }
  const mitad = (R, f) => { const q = new THREE.Shape(); q.moveTo(-R, 0); q.lineTo(R, 0); q.bezierCurveTo(R * 0.72, -R * f, -R * 0.72, -R * f, -R, 0); return q; }, plano = (q, z, e, c) => tinta(k(new THREE.ExtrudeGeometry(q, { depth: e, bevelEnabled: false, curveSegments: 24 }), 0, 0, C + z), c);
  for (const s of [-1, 1]) { const x = s * 0.17, y = 0.02, o = (R, sy, z, dx, dy, dz, c, ...a) => det.push(tinta(k(new THREE.SphereGeometry(R, 30, 22, ...a).scale(1, sy, z), x + dx, y + dy, C + dz), c)); o(0.1, 1.1, 0.16, 0, 0, 0, '#5a3820'); o(0.088, 1.11, 0.27, 0, 0, 0.002, '#fbfaf8'); o(0.0905, 1.115, 0.3, 0, 0, 0.002, '#f09a55', 0, Math.PI * 2, 0, Math.PI * 0.44); o(0.041, 1.12, 0.32, -0.004, -0.02, 0.019, '#23123f'); o(0.015, 1, 0.5, -0.016, -0.034, 0.029, '#ffffff'); }
  for (const g of [plano(mitad(0.172, 0.92), 0, 0.006, '#5a3820'), plano(mitad(0.155, 0.88), 0, 0.0085, '#6e1d2e')]) det.push(k(g, 0, -0.2, 0)); det.push(tinta(k(new THREE.SphereGeometry(0.05, 22, 14).scale(1, 0.42, 0.12), 0, -0.278, C + 0.009), '#ff8a94'));
  const cu = caja(PA, PH, PF, 0.022); return (GC = { cu, br: k(caja(0.1, 0.13, 0.13), 0.04, 0, 0), ma: k(caja(0.15, 0.25, 0.2), 0.155, 0, 0), pi: caja(0.21, 0.42, 0.24), fa: caja(0.075, 0.24, 0.075, 0.012), fm: caja(0.115, 0.14, 0.115, 0.014), pin: mergeGeometries(pin), bor: mergeGeometries(bor.map((g) => g)), det: mergeGeometries(det), tx: [caraTx(0.265, 1), caraTx(0, 0)] });
}
function cubo(l) {
  const A = geoCubo(), G2 = new THREE.Group(), T = [], M = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.75, ...o }); T.push(m); return m; }, lis = M({ color: l.k[1], map: A.tx[1] }), con = M({ color: l.k[1], map: A.tx[0] }), pon = (p, g, m) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
  pon(G2, A.cu, [con, con, M({ color: l.k[1] }), lis, con, con]); pon(G2, A.pin, M({ color: l.k[2], roughness: 0.6 })); pon(G2, A.bor, M({ color: 0x35200f, side: THREE.BackSide })).castShadow = false; pon(G2, A.det, M({ vertexColors: true, roughness: 0.28 }));
  const br = [1, -1].map((s) => { const b = new THREE.Group(); b.position.set(s * PA / 2, -0.01, 0); b.rotation.y = s < 0 ? Math.PI : 0; pon(b, A.br, lis); pon(b, A.ma, con); G2.add(b); return b; }), pi = [1, -1].map((s) => { const b = new THREE.Group(), q = pon(b, A.pi, lis); q.position.set(s * 0.09, 0.13, 0.03); return b; }); return { g: G2, br, pi, T };
}
export class Persona {
  constructor(look, { brazos = false } = {}) { this.brazos = brazos; this.g = new THREE.Group(); this.g.userData.persona = this; this.mallas = []; this.f = 0; this.t = Math.random() * 9; this.vel = 0; this.ag = 0; this.ca = 0; this.hab = 0; this.pa = 2; this.pis = [{}, {}]; this.look(look); }
  look(l) {
    l = limpiaLook(l); this.l = l; const F = (this.F = forma(l.s, l.c)), H = G.c.huesos, I = (this.I = G.ids); for (const m of this.mallas) { this.g.remove(m); if (!m.userData.fija) m.material.dispose(); if (m.userData.geo) m.geometry.dispose(); } this.mallas = []; this.sinCubo();
    if (!this.B) { this.B = H.map((h) => { const b = new THREE.Bone(); b.name = h[0]; return b; }); H.forEach((h, i) => (h[1] < 0 ? this.g : this.B[h[1]]).add(this.B[i])); }
    H.forEach((h, i) => { this.B[i].position.copy(F.J[i]); if (h[1] >= 0) this.B[i].position.sub(F.J[h[1]]); this.B[i].quaternion.identity(); }); const inv = F.J.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)); if (this.sk) { this.sk.boneInverses.forEach((m, i) => m.copy(inv[i])); } else this.sk = new THREE.Skeleton(this.B, inv);
    this.W = H.map(() => new THREE.Quaternion()); this.P = H.map(() => new THREE.Vector3()); this.medidas(); const cu = !!l.k[0], li = cu ? [] : puesto(l), largo = li.some((q) => ['vaqueros', 'chandal', 'pantalon', 'mallas', 'peto'].includes(CORTE[q[0]] || q[0])), tapa = new Uint8Array(19160), ca = ROPA.cabeza[l.g[0]][0], go = ['gorra', 'lana', 'noel', 'fedora'].includes(ca), BZ = this.brazos;
    const malla = (geo, mat, o = {}) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(this.sk, UNOM); m.castShadow = !o.sinSombra && !BZ; m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.6); m.frustumCulled = !BZ; m.userData.geo = !!o.geo; if (o.orden) m.renderOrder = o.orden; this.g.add(m); this.mallas.push(m); return m; };
    const soloBrazos = (r) => { const ix = caras(r, null, true); if (!ix.length) return null; const g = r.g.clone(); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g; };
    for (const [id, n, A, B2, pat, d] of li) { const r = pieza(n, F), e = r.d; if (e.tapa) { const b = toma(e.tapa); for (let i = 0; i < 19158; i++) if (b[i >> 3] >> (i & 7) & 1) tapa[i] = 1; } let g = r.g, pr = BZ; if (id === 'gafas' && !BZ) { g = r.g.clone(); g.setIndex(new THREE.BufferAttribute(caras(r, null, false, [3]), 1)); pr = 1; } if (e.suela && largo && !BZ) { g = r.g.clone(); g.setIndex(new THREE.BufferAttribute(caras(r, null, false, [2, 6]), 1)); pr = 1; } if (BZ) { if (e.rig !== undefined || e.suela || !(g = soloBrazos(r))) continue; } const mt = malla(g, matTela({ t: e.tx ? textura(e.tx) : null, A, B: B2, pat, tej: TEJ[id], e: d ? dibujo(d, B2) : null, ey: id === 'vestido' || id === 'vestidol' || (SEXOS.has(id) && !l.s) ? 3.45 : 4.55 }), { geo: pr }).material; if (id === 'culote') { mt.polygonOffset = true; mt.polygonOffsetFactor = 2; mt.polygonOffsetUnits = 2600; } }
    if (cu) { // el Protanto no lleva cuerpo debajo
      const q = (this.cubo = cubo(l)), pg = (b, o) => { this.B[I[b]].add(o); (q.ex ||= []).push(o); };
      if (!BZ) { pg('cadera', q.g); q.g.position.set(-F.J[I.cadera].x, 0.36 + PH / 2 - F.J[I.cadera].y, -F.J[I.cadera].z); for (const [i, s] of ['L', 'R'].entries()) { q.pi[i].position.y = 0.08 - F.J[I['pie' + s]].y; pg('pie' + s, q.pi[i]); } }
      else { const A = geoCubo(); for (const s of 'LR') for (const [h, g, d, x] of [['ante2', A.fa, this.M[s].f, 0.03], ['mano', A.fm, this.M[s].de, 0.055]]) { const m = new THREE.Mesh(g, q.T[h === 'mano' ? 1 : 0]); m.frustumCulled = false; m.receiveShadow = true; m.quaternion.setFromUnitVectors(Y, d); m.position.copy(d).multiplyScalar(x); pg(h + s, m); } }
    } else if (!BZ) { const cb = pieza('cuerpo', F), g = cb.g.clone(); g.setIndex(new THREE.BufferAttribute(caras(cb, tapa), 1)); malla(g, matPiel(l, l.s), { geo: 1 }); malla(pieza('ojos', F).g, matOjos(l), { sinSombra: 1 }); const ce = l.s ? [5, 1][l.c % 2] : [1, 10][l.c % 2]; malla(pieza('ceja' + ce, F).g, matPelo(l, 'ceja' + ce, true, 0.55), { sinSombra: 1, orden: 2 }); const pe = l.s ? 1 : 3; malla(pieza('pest' + pe, F).g, matPelo({ hc: '#0c0a09' }, 'pest' + pe, true, 1), { sinSombra: 1, orden: 2 }); const h = ROPA.pelo[l.h][0]; if (h) { const g2 = pieza(h, F, go).g; malla(g2, matPelo(l, h, false)); malla(g2, matPelo(l, h, true), { sinSombra: 1, orden: 1 }); } }
    else { const cb = pieza('cuerpo', F), g = cb.g.clone(); g.setIndex(new THREE.BufferAttribute(caras(cb, tapa, true), 1)); malla(g, matPiel(l, l.s), { geo: 1 }); }
    this.clave = JSON.stringify(l); return this;
  }
  sinCubo() { if (!this.cubo) return; for (const m of this.cubo.T) m.dispose(); for (const o of this.cubo.ex || []) o.removeFromParent(); this.cubo = null; }
  // medidas y ejes de reposo para doblar brazos, piernas y dedos
  medidas() {
    const J = this.F.J, I = this.I, D = (a, b) => new THREE.Vector3().subVectors(J[I[b]], J[I[a]]), n = (v) => v.clone().normalize(); this.M = {}; for (const s of 'LR') {
      const u = D('braz' + s, 'ante' + s), f = D('ante' + s, 'mano' + s), h = new THREE.Vector3().crossVectors(u, f).normalize(), t = D('muslo' + s, 'pierna' + s), p = D('pierna' + s, 'pie' + s), hp = new THREE.Vector3().crossVectors(n(t), Z).normalize(), de = D('mano' + s, 'd31' + s), pa = new THREE.Vector3().crossVectors(D('mano' + s, 'd21' + s), D('mano' + s, 'd51' + s)).normalize().multiplyScalar(s === 'L' ? -1 : 1);
      const M = (this.M[s] = { a: u.length(), b: f.length(), u: n(u), f: n(f), h, ta: t.length(), tb: p.length(), t: n(t), p: n(p), hp, de: n(de), pa, mu: base(new THREE.Matrix4(), n(u), h).transpose(), mf: base(new THREE.Matrix4(), n(f), h).transpose(), mt: base(new THREE.Matrix4(), n(t), hp).transpose(), mp: base(new THREE.Matrix4(), n(p), hp).transpose(), mm: base(new THREE.Matrix4(), n(de), pa).transpose(), dd: [] });
      for (let d = 1; d < 6; d++) { const a = n(D(`d${d}1${s}`, `d${d}3${s}`)), e = new THREE.Vector3().crossVectors(a, pa).normalize(); if (d === 1) { const q = n(D('mano' + s, 'd21' + s)); e.crossVectors(a, v1.copy(pa).multiplyScalar(0.55).add(v2.copy(q).multiplyScalar(-0.2)).add(v3.copy(D('d21' + s, 'd51' + s)).normalize())).normalize(); } M.dd.push(e); }
    } this.alto = J[I.cadera].y;
  }
  // giro y sitio de un hueso a partir de su padre
  hu(n, q) { const i = this.I[n], p = G.c.huesos[i][1]; this.W[i].copy(this.W[p]); if (q) this.W[i].multiply(q); this.P[i].copy(this.B[i].position).applyQuaternion(this.W[p]).add(this.P[p]); return i; }
  sitio(n) { const i = this.I[n], p = G.c.huesos[i][1]; return this.P[i].copy(this.B[i].position).applyQuaternion(this.W[p]).add(this.P[p]); }
  ik(s, ini, a, b, meta, polo, na, nb, ma, mb) { // dos huesos: dobla hacia el polo
    const o = this.sitio(ini), d = v1.subVectors(meta, o); let L = cl(d.length(), Math.abs(a - b) + 0.01, a + b - 0.0015); d.normalize(); const c = cl((a * a + L * L - b * b) / (2 * a * L), -1, 1), p = v2.copy(polo).addScaledVector(d, -polo.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize(); return { o, d, p, c, s: Math.sqrt(1 - c * c), L };
  }
  brazo(s, meta, polo, de, pa) { // muñeca en meta, codo hacia polo, dedos hacia de y palma hacia pa
    const M = this.M[s], I = this.I, r = this.ik(s, 'braz' + s, M.a, M.b, meta, polo), u = new THREE.Vector3().copy(r.d).multiplyScalar(r.c).addScaledVector(r.p, r.s), h = new THREE.Vector3().crossVectors(r.p, r.d).normalize(), iu = I['braz' + s], ia = I['ante' + s], i2 = I['ante2' + s], im = I['mano' + s];
    this.W[iu].setFromRotationMatrix(m2.multiplyMatrices(base(m1, u, h), M.mu)); const co = this.P[ia].copy(r.o).addScaledVector(u, M.a), f = new THREE.Vector3().copy(r.o).addScaledVector(r.d, r.L).sub(co).normalize(); this.W[ia].setFromRotationMatrix(m2.multiplyMatrices(base(m1, f, h), M.mf));
    this.W[im].setFromRotationMatrix(m2.multiplyMatrices(base(m1, de, pa), M.mm)); qa.copy(this.W[ia]).invert().multiply(this.W[im]); let tw = 2 * Math.atan2(qa.x * M.f.x + qa.y * M.f.y + qa.z * M.f.z, qa.w); if (tw > Math.PI) tw -= 2 * Math.PI; else if (tw < -Math.PI) tw += 2 * Math.PI; qc.copy(this.W[ia]); this.W[i2].copy(qc).multiply(qb.setFromAxisAngle(M.f, tw * 0.66)); this.W[ia].multiply(qb.setFromAxisAngle(M.f, tw * 0.24)); this.P[i2].copy(this.B[i2].position).applyQuaternion(qc).add(co); this.P[im].copy(this.B[im].position).applyQuaternion(this.W[i2]).add(this.P[i2]); this.fijo ||= new Set(); return this;
  }
  dedos(s, c, ab = 0) { const M = this.M[s]; for (let d = 1; d < 6; d++) for (let k = 1; k < 4; k++) { const a = c[d - 1] * (d === 1 ? [0.55, 0.6, 0.8][k - 1] : [0.95, 1.1, 0.75][k - 1]); qa.setFromAxisAngle(M.dd[d - 1], a); if (k === 1 && d > 1) qa.multiply(qb.setFromAxisAngle(M.pa, (d - 3.4) * ab * (s === 'L' ? -1 : 1))); this.hu(`d${d}${k}${s}`, qa); } }
  pierna(s, meta, polo, pie, punta = 0) {
    const M = this.M[s], I = this.I, r = this.ik(s, 'muslo' + s, M.ta, M.tb, meta, polo), u = new THREE.Vector3().copy(r.d).multiplyScalar(r.c).addScaledVector(r.p, r.s), h = new THREE.Vector3().crossVectors(u, r.p.lengthSq() ? r.p : Z).normalize(), it = I['muslo' + s], ip = I['pierna' + s], ie = I['pie' + s];
    this.W[it].setFromRotationMatrix(m2.multiplyMatrices(base(m1, u, h), M.mt)); const ro = this.P[ip].copy(r.o).addScaledVector(u, M.ta), f = new THREE.Vector3().copy(r.o).addScaledVector(r.d, r.L).sub(ro).normalize(); this.W[ip].setFromRotationMatrix(m2.multiplyMatrices(base(m1, f, h), M.mp)); this.P[ie].copy(ro).addScaledVector(f, M.tb); this.W[ie].copy(pie); this.hu('punta' + s, qc.setFromAxisAngle(X, punta));
  }
  aplica() { const H = G.c.huesos; for (let i = 0; i < H.length; i++) { const p = H[i][1]; if (p < 0) { this.B[i].quaternion.copy(this.W[i]); this.B[i].position.copy(this.P[i]); } else this.B[i].quaternion.copy(this.W[p]).invert().multiply(this.W[i]); } }
  // cuerpo entero, visto por los demás
  mueve(dt, { speed = 0, crouch = 0, down = 0, pitch = 0, giro = 0, linterna = 0, habla = 0, pose = null, mira = 0 } = {}) {
    const F = this.F, J = F.J, I = this.I, e = F.e * 0.1 / 0.1; this.t += dt; const k = 1 - Math.exp(-dt * 10); this.vel += (speed - this.vel) * k; this.ag += (crouch - this.ag) * k; this.ca += (down - this.ca) * (1 - Math.exp(-dt * 5)); this.li = (this.li || 0) + (linterna - (this.li || 0)) * k; this.hab += (habla - this.hab) * (1 - Math.exp(-dt * 25)); this.gi = (this.gi || 0) + (giro - (this.gi || 0)) * k;
    const V = this.vel, cor = sua(2.8, 4.2, V), zan = lerp(0.62, 1.0, cor) * cl(V / 1.6, 0.3, 1.25), mv = cl(V / 0.7), ag = this.ag, t = this.t; this.f = (this.f + dt * V / (zan * 2 * 0.98)) % 1; const f = this.f * Math.PI * 2, S = Math.sin, Co = Math.cos, res = S(t * 1.5) * 0.5 + 0.5;
    const hy = J[I.cadera].y - ag * 0.33 * F.e - mv * (0.004 + cor * 0.03) + (Co(f * 2) * (0.014 + cor * 0.022)) * mv - 0.012, hx = S(f) * 0.018 * mv + (1 - mv) * S(t * 0.45) * 0.008; const C0 = I.cadera; this.P[C0].set(J[C0].x + hx, hy, J[C0].z - ag * 0.06); this.W[C0].setFromEuler(EU.set(0.03 * mv + cor * 0.1 + ag * 0.3, -S(f) * 0.1 * mv + this.gi * 0.25, -Co(f) * 0.035 * mv, 'YXZ'));
    const inc = cor * 0.07 + ag * 0.16 + res * 0.008; this.hu('col1', qa.setFromEuler(EU.set(inc, S(f) * 0.06 * mv, Co(f) * 0.025 * mv, 'YXZ'))); this.hu('col2', qa.setFromEuler(EU.set(inc, S(f) * 0.07 * mv + this.gi * 0.2, 0, 'YXZ'))); this.hu('pecho', qa.setFromEuler(EU.set(inc * 0.6 - 0.03, S(f) * 0.07 * mv + this.gi * 0.25, 0, 'YXZ'))); const cx = -(inc * 2.6 + 0.03 * mv + cor * 0.1 + ag * 0.3), gy = -S(f) * 0.1 * mv + mira + this.gi * 0.3; this.hu('cuello', qa.setFromEuler(EU.set(cx * 0.45 - pitch * 0.35, gy * 0.45, 0, 'YXZ'))); this.hu('cabeza', qa.setFromEuler(EU.set(cx * 0.5 - pitch * 0.45 + S(t * 0.6) * 0.012, gy * 0.55 + S(t * 0.37) * 0.04 * (1 - mv), S(t * 0.5) * 0.012, 'YXZ')));
    this.cara(dt); const mS = this.gS || (this.gS = [new THREE.Vector3(), new THREE.Vector3()]);
    for (const [s, sg, i] of [['L', 1, 0], ['R', -1, 1]]) {
      // pierna: apoyo hacia atrás, vuelo hacia delante levantando el pie
      const fa = (this.f + i * 0.5) % 1, ap = lerp(0.6, 0.38, cor), po = J[I['pie' + s]]; let z, y = 0, pe = 0, pu = 0; const lar = zan * 0.5 * mv * (cor > 0.5 ? 0.9 : 1);
      if (fa < ap) { const u = fa / ap; z = lerp(lar, -lar, u); pe = u < 0.18 ? -0.28 * (1 - u / 0.18) : u > 0.62 ? 0.62 * sua(0.62, 1, u) : 0; y = u > 0.62 ? 0.075 * sua(0.62, 1, u) : 0; pu = u > 0.62 ? -0.55 * sua(0.62, 1, u) : 0; } else { const u = (fa - ap) / (1 - ap), v = u * u * (3 - 2 * u); z = lerp(-lar, lar, v); y = (S(Math.PI * Math.min(1, u * 1.06)) * lerp(0.1, 0.27, cor) + 0.075 * (1 - u)) ; pe = lerp(0.62 + cor * 0.5, -0.28, sua(0, 0.85, u)); }
      const mt = v3.set(po.x * lerp(0.66, 0.5, mv) + sg * (0.02 + ag * 0.05), po.y + y * mv, po.z + z + (sg * 0.03 + ag * sg * 0.12) * (1 - mv)); this.pierna(s, new THREE.Vector3().copy(mt), v4.set(sg * (0.1 + ag * 0.25), 0, 1), qb.setFromEuler(EU.set(pe * mv, sg * lerp(0.16, 0.05, mv), 0, 'YXZ')).clone(), pu * mv);
      // brazo: balanceo contrario a la pierna, o linterna por delante
      this.hu('clav' + s, qa.setFromEuler(EU.set(0, 0, sg * (res * 0.012 - 0.15), 'YXZ'))); const h = this.sitio('braz' + s).clone(), M = this.M[s], q = this.W[I.pecho], bal = S(f + (i ? 0 : Math.PI)) * mv, fl = lerp(0.24, 1.45, cor), an = bal * lerp(0.42, 0.85, cor) - 0.03 + ag * 0.35, me = new THREE.Vector3(sg * (0.1 + ag * 0.05) + sg * cor * -0.05, -Co(an), S(an)).multiplyScalar(M.a * 0.99), fd = new THREE.Vector3(-sg * (0.02 + cor * 0.32) + sg * 0.03, -Co(an + fl + Math.max(0, bal) * 0.3), S(an + fl + Math.max(0, bal) * 0.3)).normalize(); me.addScaledVector(fd, M.b); let meta = me.applyQuaternion(q).add(h), polo = new THREE.Vector3(sg * 0.35, -0.1, -1).applyQuaternion(q), de = fd.clone().add(v1.set(sg * -0.02, -0.12, 0.05)).normalize(), pa = new THREE.Vector3(-sg, 0, 0.12 + 0.15 * (1 - cor)), cu = [0.3 + cor * 0.3, 0.34 + cor * 0.8, 0.4 + cor * 0.8, 0.46 + cor * 0.8, 0.5 + cor * 0.8]; de.applyQuaternion(q); pa.applyQuaternion(q);
      if (this.cubo) { const b = this.cubo.br[i]; b.rotation.z = -0.06 + S(t * 1.6 + i) * 0.035 + Math.abs(bal) * 0.12; b.rotation.y = (i ? Math.PI : 0) - bal * 0.45; const y = 1 - ag * 0.62, c = this.cubo.pi[i].children[0]; c.scale.y = y; c.position.y = 0.21 * y - 0.08; c.position.z = 0.03 - sg * ag * 0.13; }
      if (s === 'R' && this.li > 0.01) { const l = this.li, dy = pitch, c = Math.cos(dy), m = new THREE.Vector3(-0.13, -0.18 + S(dy) * 0.34 + S(f * 2) * 0.008 * mv, 0.34 * c + 0.05).applyQuaternion(qa.setFromAxisAngle(Y, 0)).add(h); m.y = lerp(m.y, h.y - 0.2 + S(dy) * 0.34, 0.6); meta.lerp(m, l); polo.lerp(v1.set(-0.7, -1, -0.2), l); de.lerp(v1.set(-0.55, 0.42 * c + 0.1, 0.6), l).normalize(); pa.lerp(v1.set(-0.5, -0.35, -0.5), l).normalize(); cu = cu.map((x, j) => lerp(x, [0.75, 1.12, 1.18, 1.2, 1.22][j], l)); }
      if (pose?.[s]) { const p = pose[s], l = p.k ?? 1; meta.lerp(v1.copy(p.m), l); polo.lerp(p.p ? v1.copy(p.p) : v1.set(sg * 0.6, -1, -0.3), l); de.lerp(v1.copy(p.d), l).normalize(); pa.lerp(v1.copy(p.a), l).normalize(); cu = cu.map((x, j) => lerp(x, p.c[j], l)); }
      this.brazo(s, meta, polo, de, pa); this.dedos(s, cu, 0.05);
    }
    this.aplica(); const d = this.ca; this.B[C0].parent.children[0]; if (d > 0.001) { // caída: boca arriba, un poco de lado
      const g = this.B[C0]; qa.setFromAxisAngle(X, -Math.PI / 2 * d); qb.setFromAxisAngle(Y, 0.18 * d); g.quaternion.premultiply(qa).multiply(qb); g.position.applyQuaternion(qa); g.position.y += (this.cubo ? 0.36 : 0.13) * d; g.position.z += 0.5 * d; }
  }
  cara(dt) { // parpadeo, mirada y boca al hablar
    this.pa -= dt; if (this.pa < 0) this.pa = 1.8 + Math.random() * 3.6; const c = this.pa < 0.16 ? 1 - Math.abs(this.pa - 0.08) / 0.08 : 0; this.mx = this.mx || 0; if (Math.random() < dt * 0.5) this.mx = (Math.random() - 0.5) * 0.3; this.mxx = (this.mxx || 0) + (this.mx - (this.mxx || 0)) * Math.min(1, dt * 18); for (const s of 'LR') { this.hu('ojo' + s, qa.setFromEuler(EU.set(0, this.mxx, 0))); this.hu('par' + s, qa.setFromAxisAngle(X, c * 0.5)); } this.hu('boca', qa.setFromAxisAngle(X, 0.13 * this.hab * (0.55 + 0.45 * Math.sin(this.t * 19)))); }
  luz(k) { for (const m of this.mallas) { const u = m.material.userData.u; if (u?.kL) u.kL.value = k; if (u?.rel) u.rel.value = 0.22; } }
  quita() { for (const m of this.mallas) { m.material.dispose(); if (m.userData.geo) m.geometry.dispose(); } this.sinCubo(); this.sk?.dispose(); this.g.removeFromParent(); }
}
const UNOM = new THREE.Matrix4();
export const texturasListas = () => Promise.all([...TX.values()].map((t) => t.userData.p));

// ---------- brazos en primera persona. Los sitios se dan en el espacio de la cámara (x derecha, y arriba, -z delante)
const CU = { linterna: [0.7, 1.05, 1.12, 1.16, 1.2], senala: [0.95, 0.06, 1.35, 1.42, 1.45], coge: [0.35, 0.35, 0.42, 0.5, 0.55], llave: [0.55, 0.85, 1.2, 1.3, 1.35], acaricia: [0.12, 0.12, 0.1, 0.14, 0.2], suelta: [0.3, 0.42, 0.5, 0.56, 0.6] };
Persona.prototype.ojo = function () { const J = this.F.J, I = this.I; return (this.oj ||= new THREE.Vector3(0, J[I.brazL].y + 0.17, J[I.brazL].z + 0.03)); };
Persona.prototype.aCam = function (v, dir) { const o = this.ojo(); return dir ? v.set(-v.x, v.y, -v.z) : v.set(-v.x + 0, v.y + o.y, -v.z + o.z); };
// e.L y e.R: { m: muñeca, d: dedos, a: palma, p: codo, c: nombre del gesto o curvas }
Persona.prototype.primera = function (dt, e) {
  const I = this.I, J = this.F.J, H = G.c.huesos; this.t += dt; this.W[0].identity(); this.P[0].copy(J[0]); for (const n of ['col1', 'col2', 'pecho', 'cuello', 'cabeza', 'boca', 'ojoL', 'ojoR', 'parL', 'parR']) this.hu(n);
  for (const s of 'LR') { const q = e[s], sg = s === 'L' ? 1 : -1, cur = (this.cur ||= {}); this.hu('clav' + s, qa.setFromEuler(EU.set(0, sg * -(q?.hombro || 0), 0))); const g = !q || q.fuera; for (const n of [...'12345'].flatMap((d) => [1, 2, 3].map((k) => `d${d}${k}${s}`))) if (!this.W[I[n]]) return; const m = q ? this.aCam(v3.copy(q.m)).clone() : new THREE.Vector3(sg * 0.3, J[I['braz' + s]].y - 0.6, 0.1), de = q ? this.aCam(v3.copy(q.d), 1).clone().normalize() : new THREE.Vector3(0, -1, 0), pa = q ? this.aCam(v3.copy(q.a), 1).clone().normalize() : new THREE.Vector3(-sg, 0, 0), po = q?.p ? this.aCam(v3.copy(q.p), 1).clone() : new THREE.Vector3(sg * 0.6, -1, -0.4); this.brazo(s, m, po, de, pa); const c = (typeof q?.c === 'string' ? CU[q.c] : q?.c) || CU.suelta, k = (cur[s] ||= [...c]), z = 1 - Math.exp(-dt * 14); for (let i = 0; i < 5; i++) k[i] += (c[i] - k[i]) * z; this.dedos(s, k, q?.ab ?? 0.04); }
  this.aplica();
};
// punta de un dedo en el espacio del modelo, para que toque justo donde debe
Persona.prototype.punta = function (n = 'd23R', largo = 0.024) { const i = this.I[n], a = this.P[i], b = this.P[this.I[n.replace('3', '2')] ?? i]; return v1.copy(a).sub(v2.copy(this.P[this.I[n.slice(0, 2) + '2' + n.slice(3)]])).normalize().multiplyScalar(largo).add(a); };
