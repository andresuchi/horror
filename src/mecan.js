// Mecanismos del hospital: rejas plegables para frenar a la criatura y botones de verdad en el ascensor
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as TX from './textures.js';

// ---------- rejas: [x, z, a lo ancho en x]
export const REJAS = [[18, 10.5, 0], [36, 10.5, 0], [10.5, 18, 1], [25.5, 18, 1], [40.5, 18, 1], [18, 22.5, 0], [45, 22.5, 0], [10.5, 27, 1], [25.5, 27, 1], [40.5, 27, 1], [18, 34.5, 0], [36, 34.5, 0],
  [12, 136.5, 0], [30, 136.5, 0], [19.5, 141, 1], [37.5, 141, 1], [12, 148.5, 0], [42, 148.5, 0], [6, 202.5, 0], [48, 202.5, 0], [13.5, 207, 1], [40.5, 207, 1], [24, 214.5, 0], [48, 214.5, 0]];
const NB = 14, FILAS = [0.36, 0.92, 1.48, 2.04, 2.58], LC = 0.34, ALTO = 2.8, A0 = -1.41, D0 = 0.036, D1 = 0.2145;
export function buildRejas({ scene, mat, add }) {
  const m = new THREE.MeshStandardMaterial({ map: mat.metal.map, normalMap: mat.metal.normalMap, roughnessMap: mat.metal.roughnessMap, color: 0x57504a, roughness: 0.7, metalness: 0.4 });
  const unid = new THREE.CylinderGeometry(1, 1, 1, 8, 1), n = NB + (NB - 1) * 2 * FILAS.length, marco = mergeGeometries([[0, 2.94, 3, 0.09, 0.1], [0, 0.007, 3, 0.014, 0.075], [-1.47, 1.46, 0.06, 2.9, 0.1], [1.47, 1.46, 0.06, 2.9, 0.1]].map(([x, y, w, h, d]) => new THREE.BoxGeometry(w, h, d).translate(x, y, 0)));
  const poste = mergeGeometries([new THREE.BoxGeometry(0.05, ALTO, 0.05).translate(0, ALTO / 2 + 0.02, 0), new THREE.BoxGeometry(0.075, 0.24, 0.085).translate(0, 1.08, 0), new THREE.CylinderGeometry(0.009, 0.009, 0.2, 8).translate(0, 1.08, 0.085), new THREE.CylinderGeometry(0.009, 0.009, 0.2, 8).translate(0, 1.08, -0.085), ...[-1, 1].flatMap((s) => [-0.09, 0.09].map((y) => new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8).rotateX(Math.PI / 2).translate(0, 1.08 + y, s * 0.062)))].map((g) => g.toNonIndexed()));
  return REJAS.map(([x, z, hor], i) => {
    const g = new THREE.Group(), im = new THREE.InstancedMesh(unid, m, n), f = new THREE.Mesh(marco, m), p = new THREE.Mesh(poste, m); im.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.45, 0), 2.3); im.boundingBox = new THREE.Box3(new THREE.Vector3(-1.5, 0, -0.1), new THREE.Vector3(1.5, 3, 0.1));
    g.add(im, f, p); g.position.set(x, 0, z); g.rotation.y = hor ? 0 : Math.PI / 2; for (const o of [im, f, p]) o.castShadow = o.receiveShadow = true; add(g);
    const r = { i, x, z, hor, g, im, p, c: false, k: 0, tm: 0, rt: -1, tor: 0, col: hor ? { x0: x - 1.5, x1: x + 1.5, z0: z - 0.06, z1: z + 0.06 } : { x0: x - 0.06, x1: x + 0.06, z0: z - 1.5, z1: z + 1.5 } }; pon(r, 0); return r;
  });
}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Vector3(), EU = new THREE.Euler();
// recoloca barrotes y tijeras según lo cerrada que está (k 0 recogida, 1 cerrada); s es la sacudida de un golpe
function pon(r, s) {
  const d = D0 + (D1 - D0) * r.k, a = Math.asin(Math.min(1, d / LC)); let n = 0; const ruido = (i) => Math.sin(i * 12.9898 + r.i * 7.7) * r.tor;
  const px = (i, y) => A0 + i * d + s * Math.sin(i * 0.5) * Math.sin(Math.min(1, y / ALTO) * Math.PI) * 0.35 * (1 - Math.abs(i / NB - 0.5));
  for (let i = 0; i < NB; i++) { EU.set(ruido(i) * 0.1, 0, ruido(i + 3) * 0.05); M4.compose(V.set(px(i, 1.4), ALTO / 2 + 0.02, s * 0.05 + ruido(i + 5) * 0.07), Q.setFromEuler(EU), E.set(0.0158, ALTO, 0.0158)); r.im.setMatrixAt(n++, M4); }
  for (let i = 0; i < NB - 1; i++) for (const y of FILAS) for (const q of [1, -1]) { EU.set(0, 0, q * a + ruido(i) * 0.08); M4.compose(V.set(px(i + 0.5, y), y, q * 0.011 + s * 0.05 + ruido(i + 5) * 0.07), Q.setFromEuler(EU), E.set(0.0085, LC, 0.004)); r.im.setMatrixAt(n++, M4); }
  r.im.instanceMatrix.needsUpdate = true; r.p.position.x = Math.min(1.41, A0 + (NB - 1) * d + 0.03 + r.k * 0.01); r.p.position.z = s * 0.03;
}
// se mueve sola hacia su estado; devuelve true si ha cambiado algo (para refrescar sombras)
export function rejaVer(r, dt) {
  const q = r.c ? 1 : 0, ve = r.rap ? 5 : 1.9; let mv = false; if (r.k !== q) { r.k = q > r.k ? Math.min(q, r.k + dt * ve) : Math.max(q, r.k - dt * ve); mv = true; if (r.k === q) r.rap = 0; }
  if (r.tm > 0) { r.tm = Math.max(0, r.tm - dt); mv = true; } if (mv) { const k0 = r.k; r.k = k0 * k0 * (3 - 2 * k0); pon(r, r.tm > 0 ? Math.sin(r.tm * 62) * r.tm * 1.5 : 0); r.k = k0; } return mv;
}

// ---------- botones del ascensor: placa de acero, aro de luz y pulsador que se hunde
export const FBOT = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 1, 0, 2], BPOS = (f) => { const i = FBOT.indexOf(f); return i === 12 ? [0, -0.36 + 0.055] : [i % 2 ? 0.055 : -0.055, 0.265 - (i >> 1) * 0.095]; }; // de arriba abajo: planta 2, planta baja, sótano
export function buildBotones({ scene, lifts, add, LIFT }) {
  const acero = new THREE.MeshStandardMaterial({ color: 0x8c9090, roughness: 0.5, metalness: 0.45 }), osc = new THREE.MeshStandardMaterial({ color: 0x2a2d2e, roughness: 0.5, metalness: 0.4 }), torn = new THREE.CylinderGeometry(0.0065, 0.0065, 0.004, 10).rotateX(Math.PI / 2);
  const cifra = (t, c = '#17191a', b = '#9a9e9a') => { const r = TX.rawTexture(128, 128), g = r.g; g.fillStyle = b; g.fillRect(0, 0, 128, 128); const q = g.createRadialGradient(50, 44, 6, 64, 64, 74); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(255,255,255,.35)'; g.font = '700 66px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 65.5, 69); g.fillStyle = c; g.fillText(t, 64, 67); r.t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: r.t, roughness: 0.38, metalness: 0.25 }); };
  const placa = (() => { const r = TX.rawTexture(256, 96), g = r.g; g.fillStyle = '#8f9391'; g.fillRect(0, 0, 256, 96); g.strokeStyle = '#4a4e4c'; g.lineWidth = 3; g.strokeRect(4, 4, 248, 88); g.fillStyle = '#1c1f1e'; g.textAlign = 'center'; g.font = '700 25px Arial'; g.fillText('MÁX. 8 PERSONAS', 128, 40); g.font = '600 23px Arial'; g.fillText('630 kg', 128, 74); r.t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: r.t, roughness: 0.5, metalness: 0.3 }); })();
  const mats = [cifra('0'), cifra('2'), cifra('-1'), ...Array.from({ length: 10 }, (_, i) => cifra(String(i + 3)))], fl = cifra('▲▼'.slice(0, 1)), cap = new THREE.CylinderGeometry(0.0262, 0.0275, 0.016, 32).rotateX(Math.PI / 2), cara = new THREE.CircleGeometry(0.0258, 32).translate(0, 0, 0.0082), aroG = new THREE.TorusGeometry(0.0318, 0.0032, 10, 36), biselG = new THREE.TorusGeometry(0.0385, 0.0052, 10, 36), nada = new THREE.MeshStandardMaterial({ color: 0xc23a2c, roughness: 0.4 });
  const mk = (g, x, y, mm, e = 1.3) => { const b = new THREE.Group(), luz = new THREE.Mesh(aroG, new THREE.MeshBasicMaterial({ color: 0x1a1008 })), c = new THREE.Group(), l = new THREE.Mesh(cara, mm.clone()); c.add(new THREE.Mesh(cap, acero), l); c.position.z = 0.0145; b.add(new THREE.Mesh(biselG, osc), luz, c); b.position.set(x, y, 0.007); b.scale.set(e, e, 1); g.add(b); return { c, luz: luz.material, m: l.material, p: 0, h: 0 }; };
  for (const l of lifts) {
    const X = l.x, z = l.z - 3, g = new THREE.Group(); g.position.set(X + 1.133, 1.32, z + 2.12); g.rotation.y = -Math.PI / 2; const pl = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.96, 0.014), acero); pl.receiveShadow = true; g.add(pl); for (const e of [-1, 1]) for (const f of [-1, 1]) { const t = new THREE.Mesh(torn, osc); t.position.set(e * 0.108, f * 0.463, 0.009); g.add(t); }
    l.bt = {}; FBOT.forEach((f) => { const [a, b] = BPOS(f); l.bt[f] = mk(g, a, b, mats[f], 0.95); }); const al = mk(g, 0.055, -0.405, mats[0], 0.8); al.m.map = null; al.m.color.set(0xb8281c); al.m.needsUpdate = true; const ll = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 20).rotateX(Math.PI / 2), osc), ra = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.014, 0.002), nada); ll.position.set(-0.055, -0.405, 0.01); ra.position.set(-0.055, -0.405, 0.016); g.add(ll, ra); const pq = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.07), placa); pq.position.set(0, 0.385, 0.0085); g.add(pq); add(g);
    // botón de llamada, junto a la puerta
    const h = new THREE.Group(); h.position.set(X + 1.1, 1.17, z + 3.112); const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.012), acero); h.add(p2); for (const f of [-1, 1]) { const t = new THREE.Mesh(torn, osc); t.position.set(0, f * 0.1, 0.008); h.add(t); } l.call = mk(h, 0, 0, fl); add(h);
  }
}
