// Texturas PBR generadas por código (solo cálculo: también corre dentro de un worker).
const H = new Float32Array(65536);
{ let s = 1234567; for (let i = 0; i < 65536; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; H[i] = (s >> 8) / 0x7fffff; } }
export const h2 = (x, y, k) => H[((x * 374761 + y * 668265 + k * 9176) ^ (x * 31 + y * 1777)) & 65535];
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
export const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a + (b - a) * t;

// calcula las filas y0..y1 (con una fila de más arriba y abajo para el relieve)
function make(size, fn, strength, y0 = 0, y1 = size) {
  const rows = y1 - y0, n = size * rows, col = new Uint8Array(n * 4), rough = new Uint8Array(n * 4), nor = new Uint8Array(n * 4), hh = new Float32Array(size * (rows + 2));
  const o = { r: 0, g: 0, b: 0, h: 0, q: 1 };
  for (let y = -1; y <= rows; y++) for (let x = 0; x < size; x++) {
    fn((x + 0.5) / size, (((y + y0 + size) % size) + 0.5) / size, o); hh[(y + 1) * size + x] = o.h; if (y < 0 || y >= rows) continue; const i = y * size + x;
    col[i * 4] = cl(o.r) * 255; col[i * 4 + 1] = cl(o.g) * 255; col[i * 4 + 2] = cl(o.b) * 255; col[i * 4 + 3] = 255;
    rough[i * 4 + 1] = cl(o.q) * 255; rough[i * 4 + 3] = 255;
  }
  const m = size - 1;
  for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < size; x++, i++) {
    const dx = (hh[(y + 1) * size + ((x - 1) & m)] - hh[(y + 1) * size + ((x + 1) & m)]) * strength;
    const dy = (hh[y * size + x] - hh[(y + 2) * size + x]) * strength;
    const l = 1 / Math.hypot(dx, dy, 1);
    nor[i * 4] = (dx * l * 0.5 + 0.5) * 255; nor[i * 4 + 1] = (dy * l * 0.5 + 0.5) * 255; nor[i * 4 + 2] = (l * 0.5 + 0.5) * 255; nor[i * 4 + 3] = 255;
  }
  return { size, col, rough, nor };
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
// nombre: [función, tamaño alto, tamaño bajo, relieve alto, relieve bajo], de más lenta a más rápida
export const TEX = { wall: [wall, 2048, 1024, 6.5, 3.5], floor: [floor, 2048, 1024, 5.5, 3], brick: [brick, 2048, 1024, 3.4, 2.2], metal: [metal, 1024, 512, 4.5, 2.5], skin: [skin, 1024, 512, 4, 2.2], ceil: [ceil, 1024, 512, 5.5, 3], wood: [wood, 1024, 512, 3.6, 2], plank: [plank, 1024, 512, 1.6, 1.6], paper: [paper, 1024, 512, 2, 2], cloth: [cloth, 512, 512, 1.6, 1.6], fabric: [fabric, 512, 512, 1.5, 1.5], oak: [oak, 512, 512, 1.4, 1.4], mud: [mud, 512, 512, 2.5, 2.5], htile: [htile, 512, 512, 2, 2], water: [water, 512, 512, 3, 3] };
export const raw = (n, hi, y0, y1) => { const [f, a, b, c, d] = TEX[n]; return make(hi ? a : b, f, hi ? c : d, y0, y1); };
