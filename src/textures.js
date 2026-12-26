// Texturas PBR generadas por código: color + normales + rugosidad.
import * as THREE from 'three';

const H = new Float32Array(65536);
{ let s = 1234567; for (let i = 0; i < 65536; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; H[i] = (s >> 8) / 0x7fffff; } }
const h2 = (x, y, k) => H[((x * 374761 + y * 668265 + k * 9176) ^ (x * 31 + y * 1777)) & 65535];
// ruido de valor periódico (la textura se repite sin costuras)
export function noise(x, y, per, k = 0) {
  let xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % per) + per) % per, x1 = (x0 + 1) % per, y0 = ((yi % per) + per) % per, y1 = (y0 + 1) % per;
  const a = h2(x0, y0, k), b = h2(x1, y0, k), c = h2(x0, y1, k), d = h2(x1, y1, k);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm(u, v, per, oct, k = 0) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(u * per, v * per, per, k + i); n += a; a *= 0.5; per *= 2; }
  return s / n;
}
const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

function make(size, fn, strength) {
  const n = size * size, col = new Uint8Array(n * 4), rough = new Uint8Array(n * 4), nor = new Uint8Array(n * 4), hh = new Float32Array(n);
  const o = { r: 0, g: 0, b: 0, h: 0, q: 1 };
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    fn((x + 0.5) / size, (y + 0.5) / size, o);
    col[i * 4] = cl(o.r) * 255; col[i * 4 + 1] = cl(o.g) * 255; col[i * 4 + 2] = cl(o.b) * 255; col[i * 4 + 3] = 255;
    rough[i * 4 + 1] = cl(o.q) * 255; rough[i * 4 + 3] = 255; hh[i] = o.h;
  }
  const m = size - 1;
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const dx = (hh[y * size + ((x - 1) & m)] - hh[y * size + ((x + 1) & m)]) * strength;
    const dy = (hh[((y - 1) & m) * size + x] - hh[((y + 1) & m) * size + x]) * strength;
    const l = 1 / Math.hypot(dx, dy, 1);
    nor[i * 4] = (dx * l * 0.5 + 0.5) * 255; nor[i * 4 + 1] = (dy * l * 0.5 + 0.5) * 255; nor[i * 4 + 2] = (l * 0.5 + 0.5) * 255; nor[i * 4 + 3] = 255;
  }
  const t = (d, srgb) => {
    const q = new THREE.DataTexture(d, size, size);
    q.wrapS = q.wrapT = THREE.RepeatWrapping; q.magFilter = THREE.LinearFilter; q.minFilter = THREE.LinearMipmapLinearFilter;
    q.generateMipmaps = true; q.anisotropy = 16; if (srgb) q.colorSpace = THREE.SRGBColorSpace; q.needsUpdate = true; return q;
  };
  return { map: t(col, true), normalMap: t(nor), roughnessMap: t(rough) };
}

// v = 0 abajo. La pared cubre 3x3 m: azulejo hasta 1,35 m y pintura desconchada encima.
const wall = (u, v, o) => {
  const big = fbm(u, v, 4, 5, 1), fine = fbm(u, v, 32, 3, 9), drip = fbm(u, v * 0.25, 24, 3, 17);
  if (v < 0.45) {
    const tx = u * 20, ty = v * 20, fx = tx % 1, fy = ty % 1, id = h2(Math.floor(tx), Math.floor(ty), 5);
    const e = Math.min(fx, 1 - fx, fy, 1 - fy), tile = ss(0.02, 0.07, e), broken = id > 0.965 ? 1 : 0;
    const c = mix(0.58, 0.74, id) - fine * 0.08;
    o.r = mix(0.16, c * 0.93, tile); o.g = mix(0.14, c, tile); o.b = mix(0.11, c * 0.92, tile);
    o.h = tile * 0.9 + (id - 0.5) * 0.12; o.q = mix(0.95, 0.2 + fine * 0.25, tile);
    if (broken) { o.r = 0.27 + fine * 0.2; o.g = 0.24 + fine * 0.18; o.b = 0.2 + fine * 0.15; o.h = 0.2 + fine * 0.5; o.q = 0.95; }
    const g = ss(0.42, 0.7, big + (0.45 - v) * 0.5) * 0.75;
    o.r *= 1 - g * 0.62; o.g *= 1 - g * 0.7; o.b *= 1 - g * 0.8; o.q = mix(o.q, 0.75, g);
  } else {
    const peel = fbm(u, v, 6, 6, 31), p = ss(0.565, 0.58, peel), lip = ss(0.53, 0.575, peel) - p;
    o.r = mix(0.46, 0.5, fine); o.g = mix(0.53, 0.56, fine); o.b = mix(0.46, 0.48, fine); o.h = 0.65 + fine * 0.12 + lip * 0.35; o.q = 0.62;
    if (p > 0) { const c = 0.36 + fine * 0.26; o.r = mix(o.r, c, p); o.g = mix(o.g, c * 0.93, p); o.b = mix(o.b, c * 0.82, p); o.h = mix(o.h, 0.2 + fine * 0.35, p); o.q = 0.95; }
    if (v < 0.468) { o.r = 0.2; o.g = 0.25; o.b = 0.22; o.h = 1.1; o.q = 0.4; }
    const g = cl(ss(0.45, 0.75, drip * 0.6 + big * 0.5 + (v - 0.8) * 0.5)) * 0.8;
    o.r *= 1 - g * 0.6; o.g *= 1 - g * 0.68; o.b *= 1 - g * 0.78;
  }
  const ao = ss(0, 0.05, v) * ss(1, 0.93, v); o.r *= mix(0.35, 1, ao); o.g *= mix(0.35, 1, ao); o.b *= mix(0.35, 1, ao);
};
const floor = (u, v, o) => {
  const t = 6, tx = u * t, ty = v * t, fx = tx % 1, fy = ty % 1, ck = (Math.floor(tx) + Math.floor(ty)) & 1, id = h2(Math.floor(tx), Math.floor(ty), 3);
  const fine = fbm(u, v, 48, 3, 4), dirt = fbm(u, v, 5, 6, 8), wet = ss(0.56, 0.64, fbm(u, v, 3, 5, 55));
  const e = ss(0.004, 0.018, Math.min(fx, 1 - fx, fy, 1 - fy)), c = (ck ? 0.52 : 0.2) + (id - 0.5) * 0.07 + (fine - 0.5) * 0.1;
  o.r = c; o.g = c * 1.0; o.b = c * 0.88; o.h = e * 0.5 + fine * 0.12 + (id - 0.5) * 0.1; o.q = 0.42 + fine * 0.35;
  const cr = Math.abs(fbm(u, v, 7, 5, 77) - 0.5), crack = 1 - ss(0.002, 0.009, cr);
  const d = ss(0.4, 0.68, dirt) * 0.8; o.r *= 1 - d * 0.55; o.g *= 1 - d * 0.62; o.b *= 1 - d * 0.72; o.q = mix(o.q, 0.92, d);
  o.r *= 0.35 + 0.65 * e; o.g *= 0.35 + 0.65 * e; o.b *= 0.35 + 0.65 * e;
  if (crack > 0) { o.r *= 1 - crack * 0.7; o.g *= 1 - crack * 0.7; o.b *= 1 - crack * 0.7; o.h -= crack * 0.5; }
  o.q = mix(o.q, 0.07, wet); o.h = mix(o.h, 0.62, wet); const w = 1 - wet * 0.45; o.r *= w; o.g *= w; o.b *= w;
};
const ceil = (u, v, o) => {
  const t = 5, fx = (u * t) % 1, fy = (v * t) % 1, id = h2(Math.floor(u * t), Math.floor(v * t), 12), e = ss(0.01, 0.03, Math.min(fx, 1 - fx, fy, 1 - fy));
  const f = fbm(u, v, 64, 2, 2), s = fbm(u, v, 4, 5, 44), ring = ss(0.5, 0.56, s) * (1 - 0.5 * ss(0.58, 0.64, s));
  let c = 0.5 + f * 0.12; if (id > 0.93) { c = 0.04; }
  o.r = c * (1 - ring * 0.45) * (0.3 + 0.7 * e); o.g = c * (1 - ring * 0.6) * (0.3 + 0.7 * e); o.b = c * (1 - ring * 0.78) * (0.3 + 0.7 * e);
  o.h = e * 0.6 + f * 0.4 - (id > 0.93 ? 0.8 : 0); o.q = 0.95;
};
const metal = (u, v, o) => {
  const f = fbm(u, v * 0.25, 64, 3, 6), r = ss(0.54, 0.66, fbm(u, v, 5, 6, 21)), g = fbm(u, v, 24, 3, 2), c = 0.6 + f * 0.14;
  o.r = mix(c, 0.27 + g * 0.2, r); o.g = mix(c, 0.13 + g * 0.11, r); o.b = mix(c * 0.98, 0.06 + g * 0.05, r); o.h = r * (0.25 + g * 0.6) + f * 0.05; o.q = mix(0.36 + f * 0.15, 0.95, r);
};
const wood = (u, v, o) => {
  const w = fbm(u, v, 4, 4, 3), g = fbm(u * 0.125, v, 64, 3, 14), ring = 0.5 + 0.5 * Math.sin((v * 8 + w * 1.6) * 6.283 * 2), c = 0.2 + ring * 0.07 + g * 0.22;
  o.r = c * 1.25; o.g = c * 0.84; o.b = c * 0.55; o.h = g * 0.7; o.q = 0.55 + g * 0.35;
};
const cloth = (u, v, o) => {
  const we = (Math.sin(u * 804) * 0.5 + 0.5) * (Math.sin(v * 804) * 0.5 + 0.5), wr = fbm(u, v, 5, 4, 23), s = ss(0.52, 0.72, fbm(u, v, 3, 5, 61)), c = 0.66 + we * 0.07 + (wr - 0.5) * 0.25;
  o.r = c * (1 - s * 0.42); o.g = c * (0.95 - s * 0.55); o.b = c * (0.84 - s * 0.58); o.h = wr * 3 + we * 0.12; o.q = 0.95;
};
const skin = (u, v, o) => {
  const a = fbm(u, v, 8, 5, 71), f = fbm(u, v, 64, 3, 72), vein = 1 - ss(0.0, 0.035, Math.abs(fbm(u, v, 7, 4, 90) - 0.5)), c = 0.78 + (a - 0.5) * 0.35 + (f - 0.5) * 0.15;
  o.r = c * (1 - vein * 0.25); o.g = c * (0.97 - vein * 0.3); o.b = c * (0.95 - vein * 0.12); o.h = f * 0.8 + a * 0.5 + vein * 0.35; o.q = 0.35 + f * 0.3;
};
// ladrillo de alcantarilla: juntas hundidas, musgo y verdín que sube desde el agua
const brick = (u, v, o) => {
  const ty = v * 36, row = Math.floor(ty), tx = u * 12 + (row & 1) * 0.5, fx = tx % 1, fy = ty % 1, id = h2(Math.floor(tx) % 12, row, 7), f = fbm(u, v, 48, 4, 3), b = fbm(u, v, 5, 5, 15), w = f * 0.03;
  const e = ss(0.015 + w, 0.05 + w, Math.min(fx, 1 - fx)) * ss(0.05 + w * 2, 0.17 + w * 2, Math.min(fy, 1 - fy)), c = 0.23 + id * 0.17 + (f - 0.5) * 0.22;
  o.r = mix(0.13 + f * 0.09, c * 1.12, e); o.g = mix(0.12 + f * 0.08, c * 0.8, e); o.b = mix(0.1 + f * 0.07, c * 0.64, e); o.h = e * (0.7 + id * 0.35) + f * 0.4; o.q = 0.72 + f * 0.25;
  const sl = cl(ss(0.45, 0.7, b + (0.32 - v) * 0.75)), dr = ss(0.55, 0.68, fbm(u, v * 0.2, 18, 4, 41)) * 0.75, g = Math.max(sl, dr); o.r = mix(o.r, 0.07 + f * 0.05, g * 0.85); o.g = mix(o.g, 0.1 + f * 0.09, g * 0.85); o.b = mix(o.b, 0.045 + f * 0.03, g * 0.85); o.q = mix(o.q, 0.38 + f * 0.25, g); o.h += sl * f * 0.6;
};
const mud = (u, v, o) => { const f = fbm(u, v, 24, 5, 5), b = fbm(u, v, 4, 5, 19), c = 0.13 + f * 0.13; o.r = c; o.g = c * 0.92; o.b = c * 0.68; o.h = f * 1.4 + b; o.q = mix(0.75, 0.12, ss(0.45, 0.6, b)); };
// casa: papel pintado neutro (el color lo pone cada habitación), azulejo, tela limpia y roble
const paper = (u, v, o) => {
  const f = fbm(u, v, 64, 3, 3);
  if (v < 0.3) { const x = (u * 6) % 1, e = Math.min(x, 1 - x), pn = ss(0.09, 0.11, e) * ss(0.075, 0.085, v) * ss(0.26, 0.25, v), c = 0.86 - f * 0.05; o.r = c; o.g = c * 0.985; o.b = c * 0.95; o.h = 1 - pn * 0.45 + (v > 0.285 ? 0.5 : 0) + (v < 0.045 ? 0.35 : 0); o.q = 0.42; }
  else { const st = Math.sin(u * 6.283 * 24) > 0 ? 1 : 0, a = (u * 12) % 1 - 0.5, b = (v * 12) % 1 - 0.5, fl = ss(0.17, 0.13, Math.hypot(a, b) * (1 + 0.2 * Math.sin(Math.atan2(b, a) * 5))), c = 0.78 + st * 0.045 - fl * 0.11 - f * 0.05; o.r = c; o.g = c * 0.985; o.b = c * 0.955; o.h = 0.6 + f * 0.25 + fl * 0.08; o.q = 0.85; }
  const ao = ss(0, 0.02, v); o.r *= 0.65 + 0.35 * ao; o.g *= 0.65 + 0.35 * ao; o.b *= 0.65 + 0.35 * ao;
};
const htile = (u, v, o) => { const n = 15, tx = u * n, ty = v * n, fx = tx % 1, fy = ty % 1, id = h2(Math.floor(tx), Math.floor(ty), 8), e = ss(0.012, 0.045, Math.min(fx, 1 - fx, fy, 1 - fy)), f = fbm(u, v, 32, 3, 5), c = 0.86 + (id - 0.5) * 0.06 - f * 0.04; o.r = mix(0.52, c, e); o.g = mix(0.51, c, e); o.b = mix(0.49, c * 0.985, e); o.h = e * 0.9 + (id - 0.5) * 0.05; o.q = mix(0.9, 0.14 + f * 0.1, e); };
const fabric = (u, v, o) => { const we = (Math.sin(u * 804) * 0.5 + 0.5) * (Math.sin(v * 804) * 0.5 + 0.5), n = fbm(u, v, 6, 4, 23), f = fbm(u, v, 90, 2, 4), c = 0.72 + we * 0.12 + (n - 0.5) * 0.1 + (f - 0.5) * 0.1; o.r = c; o.g = c * 0.985; o.b = c * 0.96; o.h = n * 1.6 + we * 0.25 + f * 0.2; o.q = 0.93; };
const oak = (u, v, o) => { const w = fbm(u, v, 3, 4, 33), g = fbm(u * 0.0625, v, 128, 3, 34), k = 0.5 + 0.5 * Math.sin((v * 7 + w * 1.3) * 6.283 * 2), c = 0.62 + (k - 0.5) * 0.08 + (g - 0.5) * 0.26; o.r = c; o.g = c * 0.74; o.b = c * 0.48; o.h = g * 0.5; o.q = 0.36 + g * 0.25; };
const plank = (u, v, o) => { const ty = v * 20, row = Math.floor(ty), fy = ty % 1, tx = u * 2 + h2(row, 3, 4), fx = tx % 1, id = h2(Math.floor(tx) + row * 7, row, 9), g = fbm(u * 0.25 + id, v, 64, 4, 14), e = ss(0.01, 0.045, Math.min(fy, 1 - fy)) * ss(0.001, 0.005, Math.min(fx, 1 - fx)), c = (0.3 + id * 0.12 + (g - 0.5) * 0.26) * (0.35 + 0.65 * e); o.r = c * 1.3; o.g = c * 0.84; o.b = c * 0.5; o.h = e + g * 0.2; o.q = 0.3 + g * 0.3; };
const water = (u, v, o) => { o.r = o.g = o.b = 1; o.h = fbm(u, v, 9, 4, 66) * 1.8; o.q = 1; };
export const makeTextures = (hi) => ({
  paper: make(hi ? 1024 : 512, paper, 2), htile: make(512, htile, 2), fabric: make(512, fabric, 1.5), oak: make(512, oak, 1.4), plank: make(hi ? 1024 : 512, plank, 1.6), brick: make(hi ? 2048 : 1024, brick, hi ? 3.4 : 2.2), mud: make(512, mud, 2.5), water: make(512, water, 3),
  wall: make(hi ? 2048 : 1024, wall, hi ? 6.5 : 3.5), floor: make(hi ? 2048 : 1024, floor, hi ? 5.5 : 3), ceil: make(hi ? 1024 : 512, ceil, hi ? 5.5 : 3), metal: make(hi ? 1024 : 512, metal, hi ? 4.5 : 2.5),
  wood: make(hi ? 1024 : 512, wood, hi ? 3.6 : 2), cloth: make(512, cloth, 1.6), skin: make(hi ? 1024 : 512, skin, hi ? 4 : 2.2),
});

function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const R = (a, b) => a + Math.random() * (b - a);
export const bloodTex = (drips) => canvas(512, 512, (g) => {
  const blob = (x, y, r, a) => { g.fillStyle = `rgba(${R(38, 62) | 0},${R(1, 5) | 0},${R(2, 5) | 0},${a})`; g.beginPath(); for (let i = 0; i <= 24; i++) { const t = i / 24 * 6.283, q = r * R(0.82, 1.15); g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); } g.fill(); };
  const cy = drips ? 150 : 256;
  for (let i = 0; i < 26; i++) { const t = R(0, 6.28), d = R(0, 90) * R(0.3, 1); blob(256 + Math.cos(t) * d, cy + Math.sin(t) * d * 0.8, R(14, 52), 0.9); }
  for (let i = 0; i < 150; i++) { const t = R(0, 6.28), d = R(80, 240); blob(256 + Math.cos(t) * d, cy + Math.sin(t) * d * (drips ? 0.55 : 1), R(1, 7) * (1 - d / 300) + 0.8, 0.9); }
  if (drips) for (let i = 0; i < 16; i++) { const x = R(170, 342), l = R(60, 320), w = R(2, 6); g.fillStyle = 'rgba(48,3,4,.88)'; g.fillRect(x, cy, w, l); g.beginPath(); g.arc(x + w / 2, cy + l, w * 0.9, 0, 7); g.fill(); }
});
export const dragTex = () => canvas(1024, 256, (g) => {
  for (let i = 0; i < 70; i++) { const y = R(60, 196); g.strokeStyle = `rgba(${R(35, 60) | 0},2,3,${R(0.15, 0.6)})`; g.lineWidth = R(1, 11); g.beginPath(); g.moveTo(R(0, 200), y); g.bezierCurveTo(330, y + R(-30, 30), 660, y + R(-30, 30), R(700, 1024), y + R(-24, 24)); g.stroke(); }
});
export const handTex = () => canvas(256, 256, (g) => {
  g.fillStyle = 'rgba(58,3,4,.9)'; g.beginPath(); g.ellipse(128, 118, 38, 42, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(58,3,4,.88)'; g.lineCap = 'round';
  [[-34, 60, -58, 28, 13], [-19, 84, -28, 24, 14], [0, 84, 0, 14, 14], [19, 84, 25, 24, 13], [36, 118, 68, 92, 15]].forEach(([a, b, c, d, w]) => { g.lineWidth = w; g.beginPath(); g.moveTo(128 + a, b); g.lineTo(128 + c, d); g.stroke(); });
  for (let i = 0; i < 6; i++) { g.lineWidth = R(2, 7); g.beginPath(); const x = R(98, 160); g.moveTo(x, 130); g.lineTo(x + R(-3, 3), R(170, 250)); g.stroke(); }
});
export const writeTex = (txt) => canvas(1024, 384, (g) => {
  let x = 40, size = Math.min(210, 1500 / txt.length); g.lineCap = 'round';
  for (const ch of txt) {
    g.save(); g.translate(x, 190 + R(-14, 14)); g.rotate(R(-0.09, 0.09)); g.font = `${size * R(0.92, 1.1)}px "Segoe Print","Chalkduster","Comic Sans MS",cursive`;
    for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(${R(50, 85) | 0},3,4,.6)`; g.fillText(ch, R(-3, 3), R(-3, 3)); }
    const w = g.measureText(ch).width; if (ch !== ' ') for (let k = 0; k < 2; k++) { g.fillStyle = 'rgba(62,3,4,.75)'; g.fillRect(R(w * 0.2, w * 0.8), -10, R(2, 5), R(30, 150)); }
    g.restore(); x += w;
  }
});
export const signTex = (txt) => canvas(512, 128, (g) => {
  g.fillStyle = '#b9b6a2'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#1b3a35'; g.fillRect(6, 6, 500, 116); g.fillStyle = '#c9c6b2';
  let s = 54; g.textAlign = 'center'; g.textBaseline = 'middle'; do { g.font = `600 ${s--}px "Arial Narrow",Arial,sans-serif`; } while (g.measureText(txt).width > 460); g.fillText(txt, 256, 66);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${R(20, 70) | 0},${R(15, 40) | 0},8,${R(0.03, 0.3)})`; g.beginPath(); g.arc(R(0, 512), R(0, 128), R(1, 14), 0, 7); g.fill(); }
});
export const cookieTex = () => canvas(512, 512, (g) => {
  const q = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  [[0, 255], [0.18, 250], [0.3, 170], [0.42, 128], [0.5, 142], [0.56, 92], [0.8, 52], [0.93, 20], [1, 0]].forEach(([p, v]) => q.addColorStop(p, `rgb(${v},${v},${v})`)); g.fillStyle = q; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(0,0,0,${R(0.02, 0.09)})`; g.lineWidth = R(1, 7); g.beginPath(); g.arc(256 + R(-8, 8), 256 + R(-8, 8), R(20, 240), 0, 7); g.stroke(); }
});
export const windowTex = () => canvas(256, 384, (g) => {
  const q = g.createLinearGradient(0, 0, 0, 384); q.addColorStop(0, '#5d7896'); q.addColorStop(1, '#1b2838'); g.fillStyle = q; g.fillRect(0, 0, 256, 384);
  for (let i = 0; i < 340; i++) { g.fillStyle = `rgba(8,12,16,${R(0.03, 0.22)})`; g.beginPath(); g.arc(R(0, 256), R(0, 384), R(2, 34), 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(200,225,255,.25)'; for (let i = 0; i < 16; i++) { g.lineWidth = R(0.4, 1.4); g.beginPath(); g.moveTo(150, 140); g.lineTo(R(-60, 320), R(-60, 440)); g.stroke(); }
});
export const paperTex = () => canvas(128, 180, (g) => { g.fillStyle = '#a89f86'; g.fillRect(0, 0, 128, 180); g.fillStyle = 'rgba(30,25,20,.6)'; for (let y = 20; y < 165; y += 9) g.fillRect(12, y, R(50, 104), 2); g.fillStyle = 'rgba(70,40,10,.25)'; g.beginPath(); g.arc(90, 130, 34, 0, 7); g.fill(); });
export const nameTex = (txt) => canvas(256, 64, (g) => { g.font = '600 30px Arial'; g.textAlign = 'center'; g.fillStyle = '#d8d8cf'; g.fillText(txt, 128, 40); });

// ---------- retrato de la paciente: ojos 0 cerrados, 1 abiertos en blanco
export function portrait(g, x, y, w, h, open) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + w / 2, y + h * 0.46); const s = Math.min(w, h) / 300; g.scale(s, s);
  let q = g.createRadialGradient(0, -20, 30, 0, 0, 290); q.addColorStop(0, '#756a55'); q.addColorStop(0.55, '#3d3529'); q.addColorStop(1, '#15110c'); g.fillStyle = q; g.fillRect(-400, -400, 800, 800);
  g.fillStyle = '#8d8776'; g.beginPath(); g.moveTo(-150, 230); g.quadraticCurveTo(-130, 120, -48, 104); g.lineTo(48, 104); g.quadraticCurveTo(130, 120, 150, 230); g.fill(); g.fillStyle = '#a99c84'; g.fillRect(-26, 62, 52, 52);
  g.fillStyle = '#0c0907'; g.beginPath(); g.ellipse(0, -22, 92, 112, 0, 0, 7); g.fill(); g.fillRect(-92, -22, 38, 190); g.fillRect(54, -22, 38, 190);
  q = g.createRadialGradient(-16, -26, 12, 0, -6, 98); q.addColorStop(0, '#cbbfa6'); q.addColorStop(0.7, '#978a72'); q.addColorStop(1, '#4b4233'); g.fillStyle = q; g.beginPath(); g.ellipse(0, -8, 60, 82, 0, 0, 7); g.fill();
  for (const e of [-1, 1]) { q = g.createRadialGradient(e * 25, -20, 2, e * 25, -20, 27); q.addColorStop(0, 'rgba(10,6,4,.95)'); q.addColorStop(1, 'rgba(10,6,4,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(e * 25, -20, 27, 24, 0, 0, 7); g.fill(); if (open) { g.fillStyle = '#efece0'; g.beginPath(); g.arc(e * 25, -20, 11, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(e * 25 + (e < 0 ? 3 : 0), -21, 2.6, 0, 7); g.fill(); } else { g.strokeStyle = '#1a120c'; g.lineWidth = 3; g.beginPath(); g.arc(e * 25, -27, 13, 0.5, 2.64); g.stroke(); } }
  g.strokeStyle = 'rgba(40,28,20,.65)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-3, -8); g.quadraticCurveTo(-9, 16, 3, 18); g.stroke();
  if (open) { g.fillStyle = '#080303'; g.beginPath(); g.ellipse(0, 46, 24, 21, 0, 0, 7); g.fill(); g.fillStyle = '#b8ab86'; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 6 - 3, 27 + Math.abs(i)); g.lineTo(i * 6 + 3, 27 + Math.abs(i)); g.lineTo(i * 6, 38 + (i & 1) * 4); g.fill(); } } else { g.strokeStyle = '#2c1a14'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-20, 42); g.quadraticCurveTo(0, 48, 20, 42); g.stroke(); }
  g.strokeStyle = 'rgba(8,6,5,.9)'; for (let i = 0; i < 46; i++) { const e = i % 2 ? 1 : -1, a = 38 + (i * 37 % 50); g.lineWidth = 1 + i % 3; g.beginPath(); g.moveTo(e * (i % 20), -126); g.quadraticCurveTo(e * (a + 22), -90, e * a, 20 + (i * 53 % 150)); g.stroke(); }
  g.restore();
}
const stain = (g, w, h, n, a = 0.16) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R(50, 90) | 0},${R(30, 55) | 0},${R(8, 24) | 0},${R(0.02, a)})`; g.beginPath(); g.arc(R(0, w), R(0, h), R(2, 60) * R(0.2, 1), 0, 7); g.fill(); } };
// póster con una cifra del código; n es su posición (0 a 4)
export const posterTex = (d, n, seen) => canvas(512, 724, (g) => {
  g.fillStyle = '#b5a985'; g.fillRect(0, 0, 512, 724); stain(g, 512, 724, 90); g.textAlign = 'center'; g.fillStyle = '#241a12'; g.font = '700 57px Georgia,serif'; g.fillText('DESAPARECIDA', 256, 72); g.font = '25px Georgia,serif'; g.fillText(seen ? 'Ya te ha visto ella a ti.' : '¿La ha visto usted?', 256, 106);
  portrait(g, 76, 126, 360, 404, seen); g.strokeStyle = '#241a12'; g.lineWidth = 5; g.strokeRect(76, 126, 360, 404);
  g.font = '900 430px Georgia,serif'; g.textBaseline = 'middle'; for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(${R(150, 185) | 0},${R(8, 20) | 0},8,.55)`; g.fillText(d, 256 + R(-5, 5), 346 + R(-5, 5)); } g.fillStyle = 'rgba(150,10,8,.8)'; for (let i = 0; i < 9; i++) { const x = R(170, 342), y = R(330, 440), l = R(50, 190); g.fillRect(x, y, R(3, 7), l); }
  g.font = '700 46px Georgia,serif'; for (let i = 0; i < 5; i++) { const x = 81 + i * 74; g.lineWidth = 4; g.strokeStyle = '#241a12'; if (i === n) { g.fillStyle = '#8c100c'; g.fillRect(x, 574, 54, 66); g.fillStyle = '#efe6cc'; g.fillText(d, x + 27, 609); } g.strokeRect(x, 574, 54, 66); } g.textBaseline = 'alphabetic'; g.fillStyle = '#241a12'; g.font = 'italic 25px Georgia,serif'; g.fillText('Hospital, habitación 9', 256, 690);
  const q = g.createRadialGradient(256, 362, 230, 256, 362, 470); q.addColorStop(0, 'rgba(20,12,4,0)'); q.addColorStop(1, 'rgba(20,12,4,.65)'); g.fillStyle = q; g.fillRect(0, 0, 512, 724);
});
export const plateTex = (txt, bg = '#7a1a14', fg = '#e8dcc0') => canvas(384, 128, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 384, 128); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(10, 10, 364, 108); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 62; do { g.font = `700 ${s--}px "Arial Narrow",Arial,sans-serif`; } while (g.measureText(txt).width > 330); g.fillText(txt, 192, 67); stain(g, 384, 128, 26, 0.3); });
// ---------- cuadros y dibujos de la casa
const sky = (g, w, h, a, b) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, w, h); }, circ = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export function drawCat(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#d9822b'; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(e * 62, -20); g.lineTo(e * 58, -92); g.lineTo(e * 14, -56); g.fill(); g.fillStyle = '#f2b7a0'; g.beginPath(); g.moveTo(e * 52, -40); g.lineTo(e * 50, -74); g.lineTo(e * 26, -56); g.fill(); g.fillStyle = '#d9822b'; } g.beginPath(); g.ellipse(0, 0, 72, 62, 0, 0, 7); g.fill(); g.strokeStyle = '#8c4710'; g.lineWidth = 8; g.lineCap = 'round'; for (const e of [-1, 0, 1]) { g.beginPath(); g.moveTo(e * 16, -56); g.lineTo(e * 13, -34); g.stroke(); } g.fillStyle = '#fbeede'; g.beginPath(); g.ellipse(0, 26, 34, 24, 0, 0, 7); g.fill(); for (const e of [-1, 1]) { circ(g, e * 27, -6, 15, '#fff'); circ(g, e * 27, -5, 12, '#4f9a3c'); g.fillStyle = '#0c0c0c'; g.beginPath(); g.ellipse(e * 27, -5, 4.5, 10, 0, 0, 7); g.fill(); circ(g, e * 27 + 4, -10, 3, '#fff'); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(e * 30, 24 + i * 5); g.lineTo(e * 88, 18 + i * 14); g.stroke(); } } g.fillStyle = '#d8697a'; g.beginPath(); g.moveTo(-8, 12); g.lineTo(8, 12); g.lineTo(0, 21); g.fill(); g.strokeStyle = '#7a3a28'; g.lineWidth = 3.5; g.beginPath(); g.arc(-9, 24, 9, 0, 2.6); g.stroke(); g.beginPath(); g.arc(9, 24, 9, 0.5, 3.14); g.stroke(); g.restore(); }
// Protanto, el mapi de cartón de Mapis Clicker
export function drawMapi(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#6b431d'; const b = (X, Y, w, h, c) => { g.fillStyle = c; g.fillRect(X, Y, w, h); g.strokeRect(X, Y, w, h); }; for (const e of [-1, 1]) { b(e > 0 ? 100 : -130, 0, 30, 34, '#efa968'); b(e > 0 ? 126 : -166, -16, 40, 62, '#f2ae70'); b(e * 42 - 26, 128, 52, 28, '#efa968'); } b(-100, -130, 200, 258, '#f5c491'); b(-100, -130, 200, 68, '#f8d2a8'); g.fillStyle = '#94714c'; g.beginPath(); g.moveTo(-46, -82); g.lineTo(-40, -148); g.lineTo(-20, -108); g.lineTo(0, -156); g.lineTo(20, -108); g.lineTo(40, -148); g.lineTo(46, -82); g.closePath(); g.fill(); g.stroke(); for (const e of [-1, 1]) { circ(g, e * 42, -4, 24, '#fff'); g.lineWidth = 4; g.beginPath(); g.arc(e * 42, -4, 24, 0, 7); g.stroke(); circ(g, e * 42 + 2, 0, 11, '#1d1238'); circ(g, e * 42 + 6, -4, 4, '#fff'); g.fillStyle = '#e39a55'; g.beginPath(); g.arc(e * 42, -4, 25, 3.3, 6.1); g.fill(); } g.fillStyle = '#6b1a2a'; g.beginPath(); g.moveTo(-40, 46); g.lineTo(40, 46); g.quadraticCurveTo(26, 76, 0, 76); g.quadraticCurveTo(-26, 76, -40, 46); g.fill(); g.lineWidth = 4; g.stroke(); g.fillStyle = '#ff8fa8'; g.beginPath(); g.ellipse(0, 70, 15, 7, 0, 0, 7); g.fill(); g.restore(); }
export function picture(g, i, w, h) {
  if (i === 0) { sky(g, w, h, '#6fb4e8', '#f6e3b8'); circ(g, w * 0.76, h * 0.26, h * 0.1, '#ffd85a'); for (const [a, c, k] of [[0.62, '#7fb56a', 1], [0.74, '#5d9a4c', 2.3], [0.88, '#467f3a', 4]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * a + Math.sin(x / w * 5 + k) * h * 0.06); g.lineTo(w, h); g.fill(); } g.fillStyle = '#e8d8b8'; g.fillRect(w * 0.22, h * 0.56, w * 0.17, h * 0.17); g.fillStyle = '#b0482e'; g.beginPath(); g.moveTo(w * 0.19, h * 0.56); g.lineTo(w * 0.305, h * 0.42); g.lineTo(w * 0.42, h * 0.56); g.fill(); g.fillStyle = '#6a4226'; g.fillRect(w * 0.285, h * 0.64, w * 0.045, h * 0.09); }
  else if (i === 1) { sky(g, w, h, '#a8cfd8', '#dfeee6'); drawCat(g, w / 2, h * 0.56, Math.min(w, h) / 210); }
  else if (i === 2) { g.fillStyle = '#fbf6e6'; g.fillRect(0, 0, w, h); g.lineCap = 'round'; circ(g, w * 0.86, h * 0.16, h * 0.09, '#ffcf3a'); g.strokeStyle = '#4a9a3a'; g.lineWidth = h * 0.03; g.beginPath(); g.moveTo(0, h * 0.9); g.lineTo(w, h * 0.9); g.stroke(); [[0.18, 0.62, '#2f64b0'], [0.38, 0.58, '#c23a6a'], [0.57, 0.42, '#d8862a'], [0.73, 0.34, '#8a4ab0']].forEach(([x, k, c]) => { const X = w * x, B = h * 0.89, T = B - h * k; g.strokeStyle = c; g.lineWidth = h * 0.022; g.beginPath(); g.moveTo(X, T + h * 0.14); g.lineTo(X, B - h * 0.12); g.lineTo(X - h * 0.05, B); g.moveTo(X, B - h * 0.12); g.lineTo(X + h * 0.05, B); g.moveTo(X - h * 0.09, T + h * 0.27); g.lineTo(X, T + h * 0.18); g.lineTo(X + h * 0.09, T + h * 0.27); g.stroke(); circ(g, X, T + h * 0.07, h * 0.065, '#f4c9a0'); circ(g, X - h * 0.02, T + h * 0.06, h * 0.008, '#222'); circ(g, X + h * 0.02, T + h * 0.06, h * 0.008, '#222'); g.strokeStyle = '#a03030'; g.lineWidth = h * 0.009; g.beginPath(); g.arc(X, T + h * 0.075, h * 0.03, 0.4, 2.7); g.stroke(); }); drawCat(g, w * 0.89, h * 0.79, h / 900); g.fillStyle = '#c23a3a'; g.font = `${h * 0.1}px "Comic Sans MS",cursive`; g.textAlign = 'center'; g.fillText('MI FAMILIA', w * 0.4, h * 0.13); }
  else if (i === 3) { sky(g, w, h, '#f7b267', '#f4845f'); circ(g, w * 0.5, h * 0.5, h * 0.15, '#ffe6a0'); g.fillStyle = '#2d5a7c'; g.fillRect(0, h * 0.58, w, h); g.strokeStyle = 'rgba(255,214,150,.6)'; for (let k = 0; k < 16; k++) { g.lineWidth = 2 + k * 0.3; g.beginPath(); const y = h * (0.6 + k * 0.025), a = w * (0.05 + k * 0.012); g.moveTo(w / 2 - a, y); g.lineTo(w / 2 + a, y); g.stroke(); } g.fillStyle = '#3a2418'; g.beginPath(); g.moveTo(w * 0.62, h * 0.66); g.lineTo(w * 0.84, h * 0.66); g.lineTo(w * 0.79, h * 0.74); g.lineTo(w * 0.66, h * 0.74); g.fill(); g.fillStyle = '#f6efe0'; g.beginPath(); g.moveTo(w * 0.72, h * 0.64); g.lineTo(w * 0.72, h * 0.34); g.lineTo(w * 0.84, h * 0.62); g.fill(); }
  else if (i === 4) { g.fillStyle = '#9c1f3c'; g.fillRect(0, 0, w, h); g.fillStyle = '#c04a63'; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; g.beginPath(); g.moveTo(w / 2, h * 0.56); g.lineTo(w / 2 + Math.cos(a) * w * 1.6, h * 0.56 + Math.sin(a) * w * 1.6); g.lineTo(w / 2 + Math.cos(a + 0.26) * w * 1.6, h * 0.56 + Math.sin(a + 0.26) * w * 1.6); g.fill(); } drawMapi(g, w / 2, h * 0.6, w / 460); g.textAlign = 'center'; g.font = `900 ${w * 0.17}px "Arial Black",Arial`; g.lineWidth = w * 0.03; g.strokeStyle = '#1d1238'; g.lineJoin = 'round'; for (const [q, y] of [['MAPIS', 0.14], ['CLICKER', 0.96]]) { g.save(); if (q.length > 5) { g.translate(w / 2, 0); g.scale(0.78, 0.86); g.translate(-w / 2, h * 0.15); } g.strokeText(q, w / 2, h * y); g.fillStyle = '#ffd84a'; g.fillText(q, w / 2, h * y); g.restore(); } }
  else if (i === 5) { sky(g, w, h, '#0b1238', '#2a1c58'); for (let k = 0; k < 130; k++) circ(g, (k * 97.3) % w, (k * 61.7) % h, 0.6 + (k % 4) * 0.6, 'rgba(255,255,255,.8)'); circ(g, w * 0.28, h * 0.28, w * 0.15, '#d98a4a'); g.strokeStyle = '#e8c890'; g.lineWidth = w * 0.018; g.beginPath(); g.ellipse(w * 0.28, h * 0.28, w * 0.25, w * 0.06, -0.35, 0, 7); g.stroke(); circ(g, w * 0.8, h * 0.72, w * 0.21, '#4a86c8'); circ(g, w * 0.74, h * 0.68, w * 0.07, '#6fb060'); g.save(); g.translate(w * 0.5, h * 0.56); g.rotate(0.6); g.fillStyle = '#f0ece0'; g.beginPath(); g.ellipse(0, 0, w * 0.06, h * 0.13, 0, 0, 7); g.fill(); g.fillStyle = '#c8302a'; g.beginPath(); g.moveTo(-w * 0.045, -h * 0.085); g.lineTo(0, -h * 0.15); g.lineTo(w * 0.045, -h * 0.085); g.fill(); circ(g, 0, -h * 0.03, w * 0.024, '#4aa0d0'); g.fillStyle = '#ffb030'; g.beginPath(); g.moveTo(-w * 0.03, h * 0.12); g.lineTo(0, h * 0.22); g.lineTo(w * 0.03, h * 0.12); g.fill(); g.restore(); }
  else if (i === 6) { sky(g, w, h, '#ece4d0', '#d8ccb0'); [['#b8452e', 0.3, 0.36, 0.2], ['#e0a030', 0.62, 0.3, 0.13], ['#2f6a78', 0.6, 0.62, 0.22], ['#1e2a30', 0.32, 0.72, 0.1]].forEach(([c, x, y, q]) => circ(g, w * x, h * y, w * q, c)); g.strokeStyle = '#1e2a30'; g.lineWidth = w * 0.012; g.beginPath(); g.moveTo(w * 0.1, h * 0.9); g.lineTo(w * 0.9, h * 0.12); g.moveTo(w * 0.1, h * 0.5); g.lineTo(w * 0.92, h * 0.55); g.stroke(); }
  else { sky(g, w, h, '#e8f0d8', '#c8dcb0'); g.fillStyle = '#4a8a3a'; for (let k = 0; k < 7; k++) { g.save(); g.translate(w * 0.5, h * 0.95); g.rotate((k - 3) * 0.26); g.beginPath(); g.ellipse(0, -h * 0.4, w * 0.05, h * 0.36, 0, 0, 7); g.fill(); g.restore(); } for (const [x, y, c] of [[0.3, 0.3, '#e0566a'], [0.55, 0.2, '#f0b040'], [0.72, 0.38, '#8a5ac0']]) { for (let k = 0; k < 6; k++) circ(g, w * x + Math.cos(k * 1.05) * w * 0.06, h * y + Math.sin(k * 1.05) * w * 0.06, w * 0.045, c); circ(g, w * x, h * y, w * 0.04, '#fff2b0'); } }
}
export const pictureTex = (i, w = 384, h = 288) => canvas(w, h, (g) => picture(g, i, w, h));
export const rawCanvas = canvas;
