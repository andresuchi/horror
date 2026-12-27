// Cuerpos orgánicos: se modelan como campo de distancias (SDF), se convierten en malla y se les pone esqueleto.
import * as THREE from 'three';
import { fbm } from './textures.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const P = (bone, a, b, ra, rb = ra, col = null) => ({ bone, a, b, ra, rb, col });
function capsule(p, q) {
  const bx = q.b[0] - q.a[0], by = q.b[1] - q.a[1], bz = q.b[2] - q.a[2], px = p[0] - q.a[0], py = p[1] - q.a[1], pz = p[2] - q.a[2];
  const l = bx * bx + by * by + bz * bz; let t = l ? (px * bx + py * by + pz * bz) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (q.ra + (q.rb - q.ra) * t);
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

const memo = new Map();
function meshPart(part, boneNames) { if (!part.memo) return sdfMesh(part, boneNames); const k = JSON.stringify([part.prims, part.res, part.k]); let g = memo.get(k); if (!g) memo.set(k, (g = sdfMesh(part, boneNames))); return g; }
function sdfMesh(part, boneNames) {
  const { prims, carves = [], res, k = 0.05, disp } = part;
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const q of prims) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q.a[i] - q.ra, q.b[i] - q.rb); hi[i] = Math.max(hi[i], q.a[i] + q.ra, q.b[i] + q.rb); }
  const n = [0, 1, 2].map((i) => { lo[i] -= res * 3; hi[i] += res * 3; return Math.ceil((hi[i] - lo[i]) / res) + 1; });
  const f = (p) => {
    let d = 9; for (const q of prims) d = smin(d, capsule(p, q), q.k ?? k);
    if (d < 0.08) { for (const c of carves) { const e = (Math.hypot((p[0] - c.c[0]) / c.r[0], (p[1] - c.c[1]) / c.r[1], (p[2] - c.c[2]) / c.r[2]) - 1) * Math.min(...c.r); d = -smin(-d, e, 0.012); } if (disp) d += disp(p); }
    return d;
  };
  const [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), id = (x, y, z) => x + nx * (y + ny * z);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) V[id(x, y, z)] = f([lo[0] + x * res, lo[1] + y * res, lo[2] + z * res]);
  const vi = new Int32Array(V.length).fill(-1), pos = [], idx = [];
  const E = []; for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) E.push([i, i | b]);
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const c = []; let m = 0; for (let i = 0; i < 8; i++) { c[i] = V[id(x + (i & 1), y + ((i >> 1) & 1), z + (i >> 2))]; if (c[i] < 0) m++; }
    if (!m || m === 8) continue; let sx = 0, sy = 0, sz = 0, k2 = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; k2++; }
    vi[id(x, y, z)] = pos.length / 3; pos.push(lo[0] + (x + sx / k2) * res, lo[1] + (y + sy / k2) * res, lo[2] + (z + sz / k2) * res);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const s = V[id(x, y, z)] < 0, v = (a, b, c) => vi[id(a, b, c)];
    if (s !== V[id(x + 1, y, z)] < 0) quad(v(x, y - 1, z - 1), v(x, y, z - 1), v(x, y, z), v(x, y - 1, z), !s);
    if (s !== V[id(x, y + 1, z)] < 0) quad(v(x - 1, y, z - 1), v(x - 1, y, z), v(x, y, z), v(x, y, z - 1), !s);
    if (s !== V[id(x, y, z + 1)] < 0) quad(v(x - 1, y - 1, z), v(x, y - 1, z), v(x, y, z), v(x - 1, y, z), !s);
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), col = new Float32Array(N * 3), uv = new Float32Array(N * 2), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), e = res * 0.6;
  for (let i = 0; i < N; i++) {
    const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], g = [0, 1, 2].map((a) => { const u = [...p], w = [...p]; u[a] += e; w[a] -= e; return f(u) - f(w); }), l = Math.hypot(...g) || 1;
    nor.set([g[0] / l, g[1] / l, g[2] / l], i * 3); uv.set([p[0] * 1.6 + p[2] * 1.6, p[1] * 1.6], i * 2);
    skinTo(p, prims, boneNames, si, sw, i); col.set(part.color(p, nearest(p, prims)), i * 3);
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); G.setIndex(idx); return G;
}
const nearest = (p, prims) => { let b = null, d = 9; for (const q of prims) { const e = capsule(p, q); if (e < d) { d = e; b = q; } } return b; };
function skinTo(p, prims, names, si, sw, i) {
  const m = new Map(); for (const q of prims) { const d = Math.max(capsule(p, q), 0) + 0.012; m.set(q.bone, Math.max(m.get(q.bone) || 0, 1 / d ** 3)); }
  const s = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), t = s.reduce((a, b) => a + b[1], 0); s.forEach(([b, w], j) => { si[i * 4 + j] = names.indexOf(b); sw[i * 4 + j] = w / t; });
}
// convierte una geometría suelta (dientes, pelo, ojos) en rígida respecto a un hueso
function rigid(g, bone, names, color) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { c.set(color, i * 3); si[i * 4] = names.indexOf(bone); sw[i * 4] = 1; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g;
}
const JM = { hips: [null, [0, 1.16, 0]], spine: ['hips', [0, 1.36, 0]], chest: ['spine', [0, 1.6, -0.01]], neck: ['chest', [0, 1.93, 0.01]], head: ['neck', [0, 2.06, 0.05]], jaw: ['head', [0, 2.105, 0.06]],
  uaL: ['chest', [0.21, 1.86, 0]], faL: ['uaL', [0.27, 1.36, -0.01]], haL: ['faL', [0.3, 0.86, 0.03]], uaR: ['chest', [-0.21, 1.86, 0]], faR: ['uaR', [-0.27, 1.36, -0.01]], haR: ['faR', [-0.3, 0.86, 0.03]],
  thL: ['hips', [0.1, 1.1, 0]], shL: ['thL', [0.12, 0.6, 0.02]], ftL: ['shL', [0.12, 0.09, -0.02]], thR: ['hips', [-0.1, 1.1, 0]], shR: ['thR', [-0.12, 0.6, 0.02]], ftR: ['shR', [-0.12, 0.09, -0.02]] };
const JH = { hips: [null, [0, 0.95, 0]], spine: ['hips', [0, 1.08, 0]], chest: ['spine', [0, 1.24, 0]], neck: ['chest', [0, 1.46, 0]], head: ['neck', [0, 1.55, 0.01]], jaw: ['head', [0, 1.57, 0.03]],
  uaL: ['chest', [0.19, 1.41, 0]], faL: ['uaL', [0.24, 1.14, 0]], haL: ['faL', [0.26, 0.9, 0.02]], uaR: ['chest', [-0.19, 1.41, 0]], faR: ['uaR', [-0.24, 1.14, 0]], haR: ['faR', [-0.26, 0.9, 0.02]],
  thL: ['hips', [0.1, 0.9, 0]], shL: ['thL', [0.11, 0.48, 0.01]], ftL: ['shL', [0.11, 0.08, -0.01]], thR: ['hips', [-0.1, 0.9, 0]], shR: ['thR', [-0.11, 0.48, 0.01]], ftR: ['shR', [-0.11, 0.08, -0.01]] };

function hands(J, s, r, mk) {
  return ['L', 'R'].map((L) => {
    const g = L === 'L' ? 1 : -1, h = J['ha' + L][1], b = 'ha' + L, pr = [P('fa' + L, [h[0], h[1] + 0.12, h[2] - 0.01], h, r * 1.5, r * 1.35), P(b, h, [h[0], h[1] - 0.07 * s, h[2]], r * 1.5, r * 1.9)];
    for (let i = 0; i < 4; i++) { const z = h[2] + (i - 1.5) * 0.021 * (0.7 + s * 0.3), y = h[1] - 0.08 * s, l = [0.8, 1, 0.96, 0.74][i] * 0.09 * s; pr.push(P(b, [h[0], y, z], [h[0] + g * 0.008, y - l, z * 1.02], r * 0.62, r * 0.5), P(b, [h[0] + g * 0.008, y - l, z * 1.02], [h[0] - g * 0.02, y - l * 1.95, z * 1.05], r * 0.5, r * 0.22)); }
    pr.push(P(b, [h[0], h[1] - 0.02, h[2] + 0.02], [h[0] - g * 0.01, h[1] - 0.09 * s, h[2] + 0.06], r * 0.7, r * 0.35)); return { prims: pr, res: mk.res, k: 0.012, color: mk.color };
  });
}
// globo ocular lechoso, con derrames y una pupila mínima; el izquierdo mira a otro lado
function eyeball(s, names) {
  const r = 0.0185, g = new THREE.SphereGeometry(r, 40, 30), n = g.attributes.position.count, P = g.attributes.position; rigid(g, 'head', names, [1, 1, 1]); const c = g.attributes.color, d = new THREE.Vector3(s < 0 ? 0.24 : -0.03, s < 0 ? 0.2 : -0.02, 1).normalize(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).normalize(); const a = Math.acos(Math.min(1, v.dot(d))), red = Math.max(0, 1 - Math.abs(fbm(v.x + 2, v.y + 2, 7, 3, 44) - 0.5) * 16) * Math.min(1, a * 1.1), sh = (0.06 + 0.94 * Math.max(0, v.z * 1.15 - 0.15) ** 2.2) * (v.y > 0.25 ? 1 - (v.y - 0.25) * 1.1 : 1) * 0.62; a < 0.17 ? c.setXYZ(i, 0, 0, 0) : a < 0.5 ? c.setXYZ(i, 0.3 * sh, 0.34 * sh, 0.3 * sh) : c.setXYZ(i, 0.62 * sh, 0.56 * sh * (1 - red * 0.85), 0.47 * sh * (1 - red * 0.88)); }
  return g.translate(s * 0.041, 2.196, 0.105);
}
let cache = {};
export function monsterGeo() {
  if (cache.m) return cache.m; const J = JM, names = Object.keys(J), pale = [0.46, 0.44, 0.41];
  const shade = (p, q) => { const b = fbm(p[0] * 0.7 + 3, p[1] * 0.7 + p[2] * 0.4 + 3, 8, 4, 33), blood = Math.max(0, Math.min(1, (b - 0.56) * 9)), dk = q.bone.startsWith('ha') || q.bone.startsWith('ft') ? 0.4 : 1, c = pale.map((v) => v * dk * (0.75 + b * 0.5)); const g2 = Math.hypot((p[0] - 0.03) / 0.03, (p[1] - 1.69) / 0.1, (p[2] - 0.11) / 0.06), wound = Math.max(0, Math.min(1, (1.25 - g2) * 3)), br = Math.max(0, Math.min(1, (fbm(p[0] + 4, p[1] * 0.8 + p[2] + 4, 5, 3, 77) - 0.5) * 5)); const o = [c[0] * (1 - blood * 0.62) * (1 - br * 0.45), c[1] * (1 - blood * 0.93) * (1 - br * 0.55), c[2] * (1 - blood * 0.93) * (1 - br * 0.3)]; return [o[0] * (1 - wound) + 0.09 * wound, o[1] * (1 - wound) + 0.004 * wound, o[2] * (1 - wound) + 0.004 * wound]; };
  const body = [P('hips', [-0.07, 1.14, 0], [0.07, 1.14, 0], 0.07), P('spine', [0, 1.18, -0.01], [0, 1.48, -0.01], 0.05, 0.056), P('chest', [0, 1.56, 0], [0, 1.78, 0.0], 0.112, 0.112), P('chest', [-0.06, 1.62, 0.01], [-0.08, 1.8, 0], 0.09), P('chest', [0.06, 1.62, 0.01], [0.08, 1.8, 0], 0.09), P('chest', [-0.2, 1.87, 0], [0.2, 1.87, 0], 0.04), P('neck', [0, 1.84, 0], [0, 2.08, 0.04], 0.045, 0.038)];
  for (const [L, g] of [['L', 1], ['R', -1]]) body.push(P('ua' + L, [g * 0.21, 1.87, 0], [g * 0.27, 1.37, -0.01], 0.038, 0.026), P('ua' + L, [g * 0.225, 1.76, 0.01], [g * 0.245, 1.55, 0.01], 0.034), P('fa' + L, [g * 0.27, 1.37, -0.01], [g * 0.3, 0.86, 0.03], 0.032, 0.02), P('fa' + L, [g * 0.278, 1.27, 0], [g * 0.287, 1.1, 0.01], 0.032, 0.026),
    P('th' + L, [g * 0.09, 1.12, 0], [g * 0.12, 0.62, 0.02], 0.05, 0.034), P('sh' + L, [g * 0.12, 0.62, 0.025], [g * 0.12, 0.1, -0.02], 0.042, 0.026), P('sh' + L, [g * 0.12, 0.5, -0.015], [g * 0.12, 0.34, -0.02], 0.04, 0.028), P('ft' + L, [g * 0.12, 0.05, -0.05], [g * 0.14, 0.03, 0.16], 0.034, 0.024));
  const ribs = (p) => { let d = 0; if (p[1] > 1.38 && p[1] < 1.82 && Math.abs(p[0]) < 0.175) { const w = Math.sin((p[1] - 1.38) / 0.44 * Math.PI); d += Math.sin(p[1] * 118 + Math.abs(p[0]) * 26) * 0.0125 * w * Math.min(1, (0.175 - Math.abs(p[0])) * 25) * (p[2] > -0.05 ? 1 : 0.6); } if (p[2] < -0.05 && Math.abs(p[0]) < 0.035) d -= (0.5 + 0.5 * Math.sin(p[1] * 105)) * 0.026; return d + (fbm(p[0] + 2, p[1] + p[2] + 2, 14, 3, 5) - 0.5) * 0.014; };
  const hd = [P('head', [0, 2.21, 0.015], [0, 2.2, 0.075], 0.098, 0.082), P('head', [0, 2.245, 0.02], [0, 2.255, 0.06], 0.092), P('head', [-0.055, 2.165, 0.1], [0.055, 2.165, 0.1], 0.03), P('head', [-0.05, 2.232, 0.118], [0.05, 2.232, 0.118], 0.019), P('head', [-0.03, 2.12, 0.118], [0.03, 2.12, 0.118], 0.02),
    P('jaw', [-0.056, 2.1, 0.03], [-0.02, 2.01, 0.105], 0.022, 0.02), P('jaw', [0.056, 2.1, 0.03], [0.02, 2.01, 0.105], 0.022, 0.02), P('jaw', [-0.02, 2.005, 0.112], [0.02, 2.005, 0.112], 0.022), P('neck', [0, 1.93, 0.01], [0, 2.1, 0.03], 0.043, 0.045)];
  const carves = [{ c: [-0.041, 2.196, 0.143], r: [0.031, 0.034, 0.052] }, { c: [0.041, 2.196, 0.143], r: [0.029, 0.039, 0.052] }, { c: [0, 2.062, 0.125], r: [0.05, 0.05, 0.09] }, { c: [-0.009, 2.152, 0.15], r: [0.008, 0.02, 0.03] }, { c: [0.009, 2.15, 0.15], r: [0.0085, 0.022, 0.03] }, { c: [-0.066, 2.096, 0.09], r: [0.03, 0.0085, 0.05] }, { c: [0.07, 2.102, 0.085], r: [0.034, 0.0095, 0.055] }, { c: [-0.083, 2.13, 0.09], r: [0.02, 0.042, 0.04] }, { c: [0.083, 2.13, 0.09], r: [0.02, 0.042, 0.04] }, { c: [0.03, 2.285, 0.115], r: [0.006, 0.045, 0.02] }];
  const face = (p, q) => { let c = shade(p, q); for (let i = 0; i < 7; i++) { const v = carves[i], d = Math.hypot((p[0] - v.c[0]) / v.r[0], (p[1] - v.c[1]) / v.r[1], (p[2] - v.c[2]) / v.r[2]), m = Math.max(0, Math.min(1, (d - 1) * (i < 2 ? 1.25 : 1.5))), k = i > 4 ? [0.13, 0.006, 0.005] : [0.022, 0.003, 0.003]; c = c.map((x, j) => x * m + k[j] * (1 - m)); } { const v = 1 - Math.min(1, Math.abs(fbm(p[0] * 2.2 + 3, p[1] * 2.2 + 3, 9, 4, 12) - 0.5) * 26); c = c.map((x, j) => x * (1 - v * [0.72, 0.8, 0.55][j])); } const s = Math.max(0, 1 - Math.abs(Math.abs(p[0]) - 0.04) / 0.014) * (p[1] < 2.18 && p[2] > 0.06 ? 0.85 : 0); return [c[0] * (1 - s * 0.8), c[1] * (1 - s * 0.95), c[2] * (1 - s * 0.95)]; };
  const parts = [meshPart({ prims: body, carves: [{ c: [0.03, 1.69, 0.12], r: [0.022, 0.085, 0.045] }], res: 0.0145, k: 0.06, disp: ribs, color: shade }, names), meshPart({ prims: hd, carves, res: 0.0065, k: 0.028, color: face, disp: (p) => (fbm(p[0] * 3 + 2, p[1] * 3 + p[2] + 2, 10, 3, 8) - 0.5) * 0.008 }, names), ...hands(J, 2.65, 0.016, { res: 0.0095, color: shade }).map((h) => meshPart(h, names))];
  for (let i = 0; i < 26; i++) { const up = i % 2, a = ((i >> 1) / 12 - 0.5) * 2.3, g = new THREE.ConeGeometry(0.0036 + Math.random() * 0.0016, 0.02 + Math.random() ** 2 * 0.036, 6).rotateZ((Math.random() - 0.5) * 0.45).rotateX((Math.random() - 0.5) * 0.4); if (up) g.rotateX(Math.PI); g.translate(Math.sin(a) * 0.035, up ? 2.098 : 2.03, 0.083 + Math.cos(a) * 0.04); parts.push(rigid(g, up ? 'head' : 'jaw', names, [0.42, 0.33, 0.17].map((v) => v * (0.45 + Math.random() * 0.6)))); }
  // garganta negra y tiras de carne que se estiran al abrir la mandíbula
  const stretch = (g, y0, y1, col) => { rigid(g, 'head', names, col); const a = g.attributes, h = names.indexOf('head'), j = names.indexOf('jaw'); for (let i = 0; i < a.position.count; i++) { const w = Math.max(0, Math.min(1, (y1 - a.position.getY(i)) / (y1 - y0))); a.skinIndex.setXYZW(i, h, j, 0, 0); a.skinWeight.setXYZW(i, 1 - w, w, 0, 0); } return g; };
  const throat = stretch(new THREE.SphereGeometry(1, 18, 16).scale(0.045, 0.06, 0.02).translate(0, 2.062, 0.078), 2.02, 2.1, [0.004, 0, 0]);
  for (let i = 0; i < 15; i++) { const s = i % 2 ? 1 : -1, o = Math.random(), x = s * (0.034 + o * 0.024), z = 0.12 - o * 0.055, r = 0.0012 + Math.random() * 0.0032; parts.push(stretch(new THREE.CylinderGeometry(r * 1.5, r, 0.1, 6, 8).rotateZ((Math.random() - 0.5) * 0.25).translate(x, 2.06, z), 2.02, 2.1, [0.15, 0.012, 0.01])); }
  parts.push(stretch(new THREE.CapsuleGeometry(0.013, 0.06, 5, 12).rotateX(1.2).scale(1.1, 0.7, 1).translate(0.004, 2.03, 0.1), 2, 2.06, [0.07, 0.008, 0.012]));
  const hair = []; for (let i = 0; i < 460; i++) {
    const a = Math.random() * 6.283, front = Math.cos(a), face = false; if (front > 0.5) continue; const el = 0.35 + Math.random() * 1.1, len = 0.3 + Math.random() * 0.55, r0 = Math.cos(el) * 0.1, pts = [], y0 = 2.245 + Math.sin(el) * 0.09, wv = Math.random() * 6;
    for (let j = 0; j <= 6; j++) { const t = j / 6, rr = Math.min(0.118 + (face ? 0.03 : 0), r0 + Math.sqrt(t) * 0.12) + t * 0.05; pts.push(new THREE.Vector3(Math.sin(a) * rr + Math.sin(t * 7 + wv) * 0.012 * t, y0 - Math.pow(t, 1.25) * len, 0.035 + Math.cos(a) * rr * 1.06 + Math.cos(t * 6 + wv) * 0.012 * t)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 9, 0.0014 + Math.random() * 0.0028, 3); const ps = g.attributes.position; hair.push(rigid(g, 'head', names, [0.018, 0.015, 0.014]));
  }
  const eyes = [...[-1, 1].map((s) => eyeball(s, names)), throat];
  // camisón hecho jirones
  const gw = new THREE.CylinderGeometry(0.17, 0.29, 0.98, 44, 26, true); gw.translate(0, 1.32, 0); const gp = gw.attributes.position, gi = new Uint16Array(gp.count * 4), gs = new Float32Array(gp.count * 4), gc = new Float32Array(gp.count * 3);
  for (let i = 0; i < gp.count; i++) {
    let x = gp.getX(i), y = gp.getY(i), z = gp.getZ(i); const a = Math.atan2(x, z), t = (1.81 - y) / 0.98, f = 1 + Math.sin(a * 9 + y * 3) * 0.09 * t + Math.sin(a * 4) * 0.05; x *= f * (t < 0.12 ? 1.05 : 1); z *= f * 0.82; gp.setXYZ(i, x, y, z);
    skinTo([x, y, z], body.filter((q) => /hips|spine|chest|th/.test(q.bone)), names, gi, gs, i); const s = fbm(a / 6.283 + 1, y, 6, 4, 50), bl = Math.max(0, Math.min(1, (s - 0.5) * 7)); gc.set([0.32 - bl * 0.2, 0.31 - bl * 0.29, 0.27 - bl * 0.25], i * 3);
  }
  gw.setAttribute('skinIndex', new THREE.BufferAttribute(gi, 4)); gw.setAttribute('skinWeight', new THREE.BufferAttribute(gs, 4)); gw.setAttribute('color', new THREE.BufferAttribute(gc, 3)); gw.computeVertexNormals();
  return cache.m = { skin: mergeGeometries(parts), hair: mergeGeometries(hair), eyes: mergeGeometries(eyes), cloth: gw };
}
function humanGeo(jacket) {
  const key = 'h' + jacket; if (cache[key]) return cache[key]; const J = JH, names = Object.keys(J), jc = new THREE.Color(jacket).toArray(), jeans = [0.06, 0.075, 0.12], sk = [0.34, 0.21, 0.15], boot = [0.05, 0.04, 0.035];
  const body = [P('hips', [-0.07, 0.94, 0], [0.07, 0.94, 0], 0.105, 0.105, jeans), P('spine', [0, 1.0, 0], [0, 1.18, 0], 0.125, 0.13, jc), P('chest', [-0.06, 1.24, 0], [-0.08, 1.38, 0], 0.115, 0.1, jc), P('chest', [0.06, 1.24, 0], [0.08, 1.38, 0], 0.115, 0.1, jc), P('chest', [-0.17, 1.41, 0], [0.17, 1.41, 0], 0.066, 0.066, jc), P('chest', [-0.06, 1.47, -0.05], [0.06, 1.47, -0.05], 0.05, 0.05, jc), P('chest', [0, 1.35, -0.13], [0, 1.1, -0.14], 0.1, 0.11, [0.05, 0.05, 0.045])];
  for (const [L, g] of [['L', 1], ['R', -1]]) body.push(P('ua' + L, [g * 0.19, 1.41, 0], [g * 0.24, 1.14, 0], 0.062, 0.05, jc), P('fa' + L, [g * 0.24, 1.14, 0], [g * 0.26, 0.92, 0.02], 0.05, 0.04, jc), P('th' + L, [g * 0.09, 0.9, 0], [g * 0.11, 0.5, 0.01], 0.088, 0.062, jeans), P('sh' + L, [g * 0.11, 0.48, 0.01], [g * 0.11, 0.14, -0.01], 0.062, 0.052, jeans), P('ft' + L, [g * 0.11, 0.06, -0.04], [g * 0.12, 0.05, 0.12], 0.053, 0.045, boot));
  const hair = [0.045, 0.03, 0.02], hd = [P('head', [0, 1.65, 0], [0, 1.645, 0.03], 0.09, 0.078, sk), P('head', [0, 1.69, -0.015], [0, 1.69, 0.02], 0.09, 0.085, hair), P('head', [0, 1.58, 0.05], [0, 1.6, 0.05], 0.042, 0.05, sk), P('head', [0, 1.648, 0.1], [0, 1.62, 0.115], 0.01, 0.014, sk), P('neck', [0, 1.42, 0], [0, 1.58, 0.01], 0.055, 0.052, sk), P('head', [-0.09, 1.65, 0.01], [0.09, 1.65, 0.01], 0.022, 0.022, sk)];
  const carves = [{ c: [-0.034, 1.657, 0.118], r: [0.02, 0.013, 0.024] }, { c: [0.034, 1.657, 0.118], r: [0.02, 0.013, 0.024] }, { c: [0, 1.59, 0.115], r: [0.026, 0.004, 0.025] }];
  const color = (p, q) => { const v = 0.8 + fbm(p[0] + 2, p[1] + p[2] + 2, 16, 3, 7) * 0.4; let m = 1; for (const c of carves) { const d = Math.hypot((p[0] - c.c[0]) / c.r[0], (p[1] - c.c[1]) / c.r[1], (p[2] - c.c[2]) / c.r[2]); if (d < 1.2) m = 0.25; } return (q.col || sk).map((c) => c * v * m); };
  const g = mergeGeometries([meshPart({ prims: body, res: 0.022, k: 0.05, color, disp: (p) => Math.sin(p[1] * 46 + p[0] * 21 + Math.sin(p[2] * 30) * 2) * 0.0035 }, names), meshPart({ prims: hd, carves, res: 0.0095, k: 0.028, color }, names), ...hands(J, 0.95, 0.015, { res: 0.0095, color }).map((h) => meshPart(h, names))]);
  return cache[key] = g;
}
function skeleton(J, names) {
  const B = {}; for (const n of names) { const b = new THREE.Bone(); b.name = n; const [par, p] = J[n], q = par ? J[par][1] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); b.userData.y = b.position.y; B[n] = b; if (par) B[par].add(b); }
  B[names[0]].updateMatrixWorld(true); return { B, sk: new THREE.Skeleton(names.map((n) => B[n])) };
}
function assemble(J, list) {
  const names = Object.keys(J), g = new THREE.Group(), { B, sk } = skeleton(J, names); g.add(B[names[0]]);
  for (const [geo, mat, shadow] of list) { const m = new THREE.SkinnedMesh(geo, mat); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = shadow; g.add(m); m.bind(sk, new THREE.Matrix4()); }
  g.userData = { B, phase: 0 }; return g;
}
export function makeMonster(T) {
  const G = monsterGeo(), skin = new THREE.MeshStandardMaterial({ ...T.skin, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), hair = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32 }), eye = new THREE.MeshBasicMaterial({ vertexColors: true }), cloth = new THREE.MeshStandardMaterial({ map: T.cloth.map, normalMap: T.cloth.normalMap, vertexColors: true, side: THREE.DoubleSide, roughness: 0.95 });
  cloth.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRag;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRag=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRag;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat ra=atan(vRag.x,vRag.z);float up=1.63+.13*sin(ra+.7)+.03*sin(ra*11.);float rg=.93+.12*sin(ra*5.)+.09*sin(ra*13.+2.)+.05*sin(ra*37.);if(vRag.y<rg||sin(ra*7.+vRag.y*11.)*sin(vRag.y*17.+ra*3.)>.8||vRag.y>up)discard;'); };
  return assemble(JM, [[G.skin, skin, true], [G.hair, hair, true], [G.eyes, eye, false], [G.cloth, cloth, true]]);
}
export function makeHuman(T, color) {
  const g = assemble(JH, [[humanGeo(color), new THREE.MeshStandardMaterial({ vertexColors: true, normalMap: T.cloth.normalMap, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.85 }), true]]);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.018, 0.2, 12), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 })); t.position.set(0, -0.1, 0.05); g.userData.B.haR.add(t); g.userData.torch = t; return g;
}
const L = (b, ax, v, k) => { b.rotation[ax] += (v - b.rotation[ax]) * k; };
export function animMonster(g, dt, t, { speed = 0, hunt = 0, look = 0, mouth = 0, reach = 0, tilt = null }) {
  const B = g.userData.B, u = g.userData, k = Math.min(1, dt * 11); u.phase += dt * (speed * (hunt ? 2.25 : 2.6)); const p = u.phase, w = Math.min(1, speed / 1.2), s = Math.sin(p), a = (hunt ? 0.95 : 0.42) * w, tw = Math.pow(Math.max(0, Math.sin(t * 1.7) * Math.sin(t * 2.9 + 1)), 6), j = tw * Math.sin(t * 61);
  L(B.thL, 'x', -0.12 * hunt - s * a, k); L(B.thR, 'x', -0.12 * hunt + s * a, k); L(B.shL, 'x', 0.12 + Math.max(0, Math.cos(p)) * a * 1.35, k); L(B.shR, 'x', 0.12 + Math.max(0, -Math.cos(p)) * a * 1.35, k); L(B.ftL, 'x', 0.05, k); L(B.ftR, 'x', 0.05, k);
  B.hips.position.y = B.hips.userData.y - 0.03 - 0.12 * hunt + Math.abs(Math.cos(p)) * 0.05 * w; L(B.hips, 'z', s * 0.08 * w, k); L(B.hips, 'y', s * 0.14 * w, k);
  L(B.spine, 'x', 0.16 + 0.32 * hunt, k); L(B.chest, 'x', 0.16 + 0.22 * hunt + Math.sin(t * 1.4) * 0.03, k); L(B.chest, 'z', -s * 0.1 * w + 0.07 + j * 0.12, k); L(B.neck, 'x', 0.15 - 0.4 * hunt, k); L(B.head, 'x', -0.3 - 0.2 * hunt, k); L(B.head, 'z', 0.38 * (1 - hunt) + j * 0.7, Math.min(1, dt * 26)); L(B.head, 'y', look + j * 0.6, k);
  L(B.uaL, 'x', hunt ? -1.25 + s * 0.3 : s * 0.25, k); L(B.uaR, 'x', hunt ? -1.4 - s * 0.3 : -s * 0.25 - 0.05, k); L(B.uaL, 'z', 0.03 + hunt * 0.2, k); L(B.uaR, 'z', -0.03 - hunt * 0.2, k); L(B.faL, 'x', -0.25 - hunt * 0.5, k); L(B.faR, 'x', -0.3 - hunt * 0.4 + j * 0.4, k); L(B.haL, 'x', 0.35 * Math.sin(t * 2.3) - hunt * 0.4, k); L(B.haR, 'x', 0.35 * Math.sin(t * 2.9) - hunt * 0.4, k); L(B.jaw, 'x', 0.05 + mouth * 0.55 + hunt * 0.22, Math.min(1, dt * 18)); B.jaw.position.y = B.jaw.userData.y - Math.max(0, mouth - 0.6) * 0.055;
  if (!reach) { L(B.faL, 'z', 0, k); L(B.faR, 'z', 0, k); }
  if (tilt !== null) L(B.head, 'z', tilt, Math.min(1, dt * 9)); if (reach) { const q = Math.min(1, dt * 14); L(B.uaL, 'x', -0.75 + j * 0.15, q); L(B.uaR, 'x', -0.7, q); L(B.uaL, 'z', 0.42, q); L(B.uaR, 'z', -0.42, q); L(B.faL, 'x', -2.4, q); L(B.faR, 'x', -2.35, q); L(B.faL, 'z', -0.25, q); L(B.faR, 'z', 0.25, q); L(B.haL, 'x', 0.75 + Math.sin(t * 13) * 0.12, q); L(B.haR, 'x', 0.75 + Math.sin(t * 15) * 0.12, q); }
}
export function animHuman(g, dt, { speed = 0, crouch = 0, down = 0, pitch = 0, suelo = 0 }) {
  const B = g.userData.B, u = g.userData, k = Math.min(1, dt * 12); u.phase += dt * speed * 2.9; const p = u.phase, a = Math.min(0.85, speed * 0.2), s = Math.sin(p);
  L(g, 'x', down ? -Math.PI / 2 : 0, Math.min(1, dt * 6)); u.dy = (u.dy || 0) + ((down ? 0.16 : 0) - (u.dy || 0)) * k; g.position.y = suelo + u.dy;
  L(B.thL, 'x', -s * a - crouch * 1.15, k); L(B.thR, 'x', s * a - crouch * 1.15, k); L(B.shL, 'x', 0.08 + Math.max(0, Math.cos(p)) * a * 1.3 + crouch * 1.75, k); L(B.shR, 'x', 0.08 + Math.max(0, -Math.cos(p)) * a * 1.3 + crouch * 1.75, k);
  B.hips.position.y += (B.hips.userData.y - crouch * 0.36 - B.hips.position.y) * k; L(B.spine, 'x', crouch * 0.35 + a * 0.12, k); L(B.head, 'x', -pitch * 0.7 - crouch * 0.3, k);
  L(B.uaL, 'x', down ? -0.4 : s * a, k); L(B.uaL, 'z', 0.08 + down * 0.7, k); L(B.uaR, 'z', -0.05 - down * 0.9, k); L(B.uaR, 'x', down ? -0.2 : -0.55, k); L(B.faR, 'x', down ? 0 : -0.95 - pitch * 0.8, k); L(B.faL, 'x', -0.25, k);
}

// ---------- manos en primera persona (espacio de cámara, -z hacia delante)
export function makeHands(T) {
  const names = ['w'], sk = [0.4, 0.25, 0.18], sl = [0.07, 0.05, 0.045], q = (a, b, ra, rb = ra, col = sk) => P('w', a, b, ra, rb, col), chain = (pts, r) => pts.slice(1).map((p, i) => q(pts[i], p, r * (1 - i * 0.09), r * (1 - (i + 1) * 0.09)));
  const color = (p, c) => { const v = 0.72 + fbm(p[0] * 3 + 2, p[1] * 3 + p[2] * 2 + 2, 16, 4, 7) * 0.5, d = Math.max(0, Math.min(1, (fbm(p[0] * 2 + 4, p[1] * 2 + p[2] + 4, 9, 4, 21) - 0.53) * 8)); return c.col.map((x, i) => x * v * (1 - d * [0.45, 0.62, 0.66][i])); };
  const skin = new THREE.MeshStandardMaterial({ ...T.skin, color: 0x6a6a6a, vertexColors: true, map: null, roughness: 0.85, normalScale: new THREE.Vector2(0.45, 0.45) }), dark = new THREE.MeshStandardMaterial({ color: 0x2b2c2f, roughness: 0.4, metalness: 0.35 }), grip = new THREE.MeshStandardMaterial({ color: 0x120f0d, roughness: 0.85 }), steel = new THREE.MeshStandardMaterial({ color: 0x3c3e42, roughness: 0.42, metalness: 0.4 }), lens = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const hand = (prims) => new THREE.Mesh(meshPart({ memo: 1, prims, res: 0.0042, k: 0.011, color, disp: (p) => (p[2] > 0.17 ? Math.sin(p[2] * 150 + p[0] * 60) * 0.0025 : 0) }, names), skin), add = (g, geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; };
  const L0 = new THREE.Group(), l = [q([-0.035, -0.062, 0.12], [-0.1, -0.17, 0.4], 0.026, 0.036), q([-0.05, -0.088, 0.19], [-0.11, -0.19, 0.46], 0.04, 0.052, sl), q([-0.027, -0.03, 0.062], [-0.027, -0.03, 0], 0.021), q([-0.03, -0.04, 0.08], [-0.035, -0.06, 0.12], 0.024)];
  [0.052, 0.029, 0.006, -0.017].forEach((z, i) => l.push(...chain([[-0.032, -0.02, z], [-0.008, -0.036, z - 0.002], [0.027, -0.021, z - 0.004], [0.029, 0.008, z - 0.005], [0.012, 0.026, z - 0.005]], i === 3 ? 0.0098 : 0.0112))); l.push(...chain([[-0.034, -0.006, 0.055], [-0.032, 0.02, 0.022], [-0.012, 0.033, -0.022]], 0.0125));
  const cy = (ra, rb, h) => new THREE.CylinderGeometry(ra, rb, h, 28).rotateX(-Math.PI / 2); L0.add(hand(l)); add(L0, cy(0.021, 0.021, 0.2), dark, 0, 0, 0); add(L0, cy(0.034, 0.022, 0.05), dark, 0, 0, -0.12); add(L0, cy(0.035, 0.035, 0.022), dark, 0, 0, -0.155); const le = add(L0, new THREE.CircleGeometry(0.03, 24).rotateY(Math.PI), lens, 0, 0, -0.167); for (let i = 0; i < 6; i++) add(L0, new THREE.TorusGeometry(0.0212, 0.0012, 6, 28), grip, 0, 0, -0.06 - i * 0.006); add(L0, new THREE.CapsuleGeometry(0.004, 0.008, 4, 8).rotateX(Math.PI / 2), steel, 0, 0.0215, -0.045);
  const R0 = new THREE.Group(), r = [q([0.012, -0.05, 0.1], [0.075, -0.15, 0.4], 0.026, 0.036), q([0.028, -0.078, 0.18], [0.09, -0.18, 0.46], 0.04, 0.052, sl), q([0.022, -0.012, 0.032], [0.022, -0.042, 0.07], 0.0205), q([-0.002, -0.018, 0.044], [0.004, -0.046, 0.076], 0.019), q([0.012, -0.036, 0.07], [0.012, -0.05, 0.1], 0.024)];
  r.push(...chain([[0.023, -0.002, 0.026], [0.024, 0.014, -0.014], [0.014, 0.01, -0.044], [0.003, -0.006, -0.062]], 0.0106), ...chain([[-0.008, -0.014, 0.048], [-0.02, -0.01, 0.012], [-0.014, -0.014, -0.026], [-0.003, -0.018, -0.052]], 0.0122), ...chain([[0.03, -0.014, 0.028], [0.035, -0.006, -0.012], [0.023, -0.028, -0.032], [0.007, -0.038, -0.01]], 0.0109), ...chain([[0.031, -0.03, 0.033], [0.035, -0.03, -0.003], [0.021, -0.05, -0.019], [0.005, -0.055, 0.004]], 0.0104), ...chain([[0.027, -0.046, 0.04], [0.029, -0.05, 0.008], [0.017, -0.066, -0.004], [0.004, -0.066, 0.016]], 0.0095)); R0.add(hand(r));
  // mano que señala: para pulsar botones
  const P0 = new THREE.Group(); P0.add(hand([...r.slice(0, 5), ...chain([[0.022, -0.004, 0.028], [0.0235, 0.004, -0.016], [0.0225, 0.0025, -0.045], [0.02, -0.001, -0.07]], 0.0103), ...chain([[-0.008, -0.016, 0.048], [-0.016, -0.02, 0.016], [-0.004, -0.034, -0.008]], 0.0118), ...chain([[0.03, -0.014, 0.028], [0.035, -0.004, -0.008], [0.026, -0.028, -0.022], [0.012, -0.036, 0.002]], 0.0106), ...chain([[0.031, -0.03, 0.033], [0.036, -0.026, 0.001], [0.026, -0.047, -0.012], [0.01, -0.052, 0.01]], 0.0102), ...chain([[0.027, -0.046, 0.04], [0.03, -0.047, 0.012], [0.021, -0.064, 0.002], [0.007, -0.064, 0.02]], 0.0094)])); P0.traverse((o) => { o.frustumCulled = false; });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb8933f, roughness: 0.3, metalness: 0.4, emissive: 0x1a1002 }), key = new THREE.Group(); { const t = (geo, x, y, z) => { const o = new THREE.Mesh(geo, brass); o.position.set(x, y, z); key.add(o); }; t(new THREE.TorusGeometry(0.0125, 0.0035, 8, 22).rotateY(Math.PI / 2), 0, 0, 0.012); t(new THREE.CylinderGeometry(0.0036, 0.0036, 0.062, 12).rotateX(Math.PI / 2), 0, 0, -0.034); t(new THREE.CylinderGeometry(0.0056, 0.0056, 0.005, 14).rotateX(Math.PI / 2), 0, 0, -0.008); for (const [z, h] of [[-0.05, 0.015], [-0.06, 0.011]]) t(new THREE.BoxGeometry(0.0032, h, 0.005), 0, -h / 2, z); } key.position.set(-0.001, -0.011, -0.062); key.visible = false; R0.add(key);
  const g = new THREE.Group(); g.add(L0, R0); g.scale.setScalar(0.5); g.traverse((o) => { o.frustumCulled = false; }); g.userData = { L: L0, R: R0, P: P0, key, lens: le, skin }; return g;
}

// ---------- Michi, el gato de casa
const JC = { root: [null, [0, 0.2, -0.1]], chest: ['root', [0, 0.21, 0.07]], neck: ['chest', [0, 0.235, 0.13]], head: ['neck', [0, 0.285, 0.185]], t1: ['root', [0, 0.225, -0.17]], t2: ['t1', [0, 0.27, -0.26]], t3: ['t2', [0, 0.35, -0.31]],
  fl: ['chest', [0.034, 0.17, 0.1]], fl2: ['fl', [0.036, 0.09, 0.1]], fr: ['chest', [-0.034, 0.17, 0.1]], fr2: ['fr', [-0.036, 0.09, 0.1]], bl: ['root', [0.036, 0.18, -0.12]], bl2: ['bl', [0.044, 0.1, -0.1]], br: ['root', [-0.036, 0.18, -0.12]], br2: ['br', [-0.044, 0.1, -0.1]] };
export function makeCat(T) {
  const names = Object.keys(JC), O = [0.5, 0.19, 0.045], D = [0.24, 0.07, 0.014], C2 = [0.72, 0.62, 0.48];
  const pr = [P('root', [0, 0.198, -0.13], [0, 0.2, -0.02], 0.06, 0.056), P('chest', [0, 0.2, -0.02], [0, 0.208, 0.095], 0.056, 0.052), P('root', [0, 0.18, -0.06], [0, 0.18, 0.02], 0.05), P('neck', [0, 0.215, 0.11], [0, 0.272, 0.172], 0.043, 0.036), P('head', [0, 0.297, 0.196], [0, 0.297, 0.205], 0.046), P('head', [-0.018, 0.281, 0.22], [0.018, 0.281, 0.22], 0.023), P('head', [0, 0.279, 0.226], [0, 0.279, 0.24], 0.016, 0.013), P('head', [0, 0.32, 0.19], [0, 0.312, 0.225], 0.03, 0.022)];
  for (const s of [1, -1]) { const L = s > 0 ? 'l' : 'r'; pr.push(P('head', [s * 0.026, 0.327, 0.192], [s * 0.037, 0.366, 0.186], 0.0175, 0.003), P('f' + L, [s * 0.032, 0.18, 0.098], [s * 0.036, 0.09, 0.098], 0.026, 0.0155), P('f' + L + '2', [s * 0.036, 0.09, 0.098], [s * 0.036, 0.02, 0.104], 0.0155, 0.0125), P('f' + L + '2', [s * 0.036, 0.013, 0.102], [s * 0.036, 0.012, 0.122], 0.0145, 0.0125), P('b' + L, [s * 0.034, 0.185, -0.125], [s * 0.044, 0.1, -0.095], 0.043, 0.021), P('b' + L + '2', [s * 0.044, 0.1, -0.095], [s * 0.044, 0.055, -0.145], 0.0185, 0.0125), P('b' + L + '2', [s * 0.044, 0.055, -0.145], [s * 0.044, 0.016, -0.135], 0.0125, 0.0115), P('b' + L + '2', [s * 0.044, 0.013, -0.135], [s * 0.044, 0.012, -0.112], 0.0145, 0.0125)); }
  pr.push(P('t1', [0, 0.215, -0.165], [0, 0.27, -0.26], 0.0185, 0.0155), P('t2', [0, 0.27, -0.26], [0, 0.35, -0.31], 0.0155, 0.0145), P('t3', [0, 0.35, -0.31], [0, 0.44, -0.295], 0.0145, 0.009));
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), cl = (v) => Math.max(0, Math.min(1, v));
  const color = (p, q) => { const n = fbm(p[0] * 3 + 4, p[1] * 3 + p[2] * 2 + 4, 14, 4, 51), leg = /^[fb][lr]/.test(q.bone), tail = q.bone[0] === 't', hd = q.bone === 'head'; let st = tail ? Math.sin((p[1] + p[2] * -1) * 95) : leg ? Math.sin(p[1] * 130) * 0.7 : hd ? (p[1] > 0.315 ? Math.sin(p[0] * 330 + 1.57) : -1) : Math.sin(p[2] * 92 + Math.abs(p[0]) * 26 + n * 5); let c = mix(O, D, cl(st * 2.2 + n * 1.3 - 0.75) * 0.85); let w = cl((0.172 - p[1]) * 34) * (leg || tail ? 0 : 1); if (hd) w = cl((0.288 - p[1]) * 90) * cl((p[2] - 0.205) * 60); if (q.bone === 'neck' || q.bone === 'chest') w = Math.max(w, cl((p[2] - 0.115) * 30) * cl((0.225 - p[1]) * 40)); if (leg && p[1] < 0.034) w = 1; c = mix(c, C2, w); return c.map((v) => v * (0.78 + n * 0.44)); };
  const G = [meshPart({ memo: 1, prims: pr, res: 0.0062, k: 0.03, color, disp: (p) => (fbm(p[0] * 6 + 2, p[1] * 6 + p[2] * 4 + 2, 22, 3, 12) - 0.5) * 0.005, carves: [{ c: [0.034, 0.342, 0.2], r: [0.008, 0.016, 0.008] }, { c: [-0.034, 0.342, 0.2], r: [0.008, 0.016, 0.008] }] }, names)];
  for (const s of [-1, 1]) { const e = new THREE.SphereGeometry(0.0085, 20, 16); rigid(e, 'head', names, [0.35, 0.55, 0.12]); const A = e.attributes, v = new THREE.Vector3(); for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i).normalize(); if (v.z > 0.3 && Math.abs(v.x) < 0.3 && Math.abs(v.y) < 0.82) A.color.setXYZ(i, 0.002, 0.002, 0.002); else if (v.z < 0.45 || Math.hypot(v.x, v.y) > 0.86) A.color.setXYZ(i, 0.02, 0.01, 0.005); } G.push(e.translate(s * 0.0195, 0.3015, 0.2375)); for (let i = 0; i < 4; i++) G.push(rigid(new THREE.CylinderGeometry(0.0006, 0.0003, 0.075, 4).rotateZ(Math.PI / 2).translate(s * 0.038, 0, 0).rotateZ(s * (i - 1.5) * 0.13).rotateY(s * 0.35).translate(s * 0.012, 0.279, 0.238), 'head', names, [0.8, 0.78, 0.72])); }
  G.push(rigid(new THREE.SphereGeometry(0.0055, 12, 10).scale(1.15, 0.75, 0.8).translate(0, 0.2855, 0.253), 'head', names, [0.62, 0.2, 0.18]));
  const geo = mergeGeometries(G.map((x) => (x.index ? x.toNonIndexed() : x))), g = assemble(JC, [[geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, normalMap: T.cloth.normalMap, normalScale: new THREE.Vector2(0.35, 0.35) }), true]]); g.userData.sit = 0; return g;
}
export function animCat(g, dt, t, { speed = 0, sit = 0, look = 0, eat = 0 }) {
  const B = g.userData.B, u = g.userData, k = Math.min(1, dt * 9); u.phase += dt * (speed > 2 ? speed * 5.2 : 3 + speed * 5) * Math.min(1, speed * 4); u.sit += ((speed > 0.1 ? 0 : sit) - u.sit) * Math.min(1, dt * 4); const S = u.sit, p = u.phase, a = Math.min(0.75, speed * 0.42), run = speed > 2 ? 1 : 0, w = (o) => Math.sin(p + o) * a, lift = (o) => Math.max(0, Math.cos(p + o)) * a * 1.3;
  B.root.position.y = B.root.userData.y - S * 0.115 + Math.abs(Math.sin(p)) * 0.012 * Math.min(1, speed) - eat * 0.02; L(B.root, 'x', -0.74 * S + eat * 0.22, k); L(B.chest, 'x', -0.1 * S, k); L(B.neck, 'x', 0.42 * S + eat * 0.75, k); L(B.head, 'x', 0.36 * S + eat * 0.35 + (eat ? Math.sin(t * 9) * 0.1 : 0), k); L(B.head, 'y', look, k); L(B.head, 'z', Math.sin(t * 0.7) * 0.07, k);
  for (const [b, o] of [['fl', 0], ['fr', run ? 0.6 : Math.PI]]) { L(B[b], 'x', w(o) + 0.84 * S - eat * 0.22, k); L(B[b + '2'], 'x', lift(o), k); } for (const [b, o] of [['bl', run ? 2.6 : Math.PI + 0.5], ['br', run ? 3.2 : 0.5]]) { L(B[b], 'x', w(o) - 0.42 * S - eat * 0.22, k); L(B[b + '2'], 'x', lift(o) * 0.8 + 0.95 * S, k); }
  const q = Math.sin(t * 1.6) * 0.25; L(B.t1, 'x', 0.85 * S + 0.1 * Math.sin(t * 0.9), k); L(B.t1, 'y', q * 0.7 + S * 0.5, k); L(B.t2, 'x', 0.5 * S, k); L(B.t2, 'y', q + S * 0.7, k); L(B.t3, 'x', -0.15 - 0.3 * Math.sin(t * 1.1), k); L(B.t3, 'z', q, k);
}
