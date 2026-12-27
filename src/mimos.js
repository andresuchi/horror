// Acariciar a Michi: la mano sigue al ratón por su lomo; de la cabeza a la cola le gusta, y al volver la mano se levanta sola
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export function creaMimos({ L, S, C, cam, keys, joy, W, snd, damp, wrap, touch, gato, acto, alto }) {
  const el = document.getElementById('mim'), ba = el.querySelector('i'), tx = el.querySelector('b'), ay = el.querySelector('span'), M = { on: false, u: 0.3, a: 0.2 }, T = { p: V(), n: V(), t: V(), d: V(), m: V(), c: V(), q: V(), mano: { m: V(), d: V(), a: V(), p: V(0.95, -1, 0.35), c: 'acaricia' }, iq: new THREE.Quaternion(), pos: V() };
  function abre(i) {
    const me = S.me, q = { x: C.x, z: C.z }; W.slide(q, 0.34); let dx = me.x - q.x, dz = me.z - q.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const p = { x: q.x + dx * 0.5, z: q.z + dz * 0.5 }; W.slide(p, 0.14);
    Object.assign(M, { on: true, i, t: 0, sal: 0, x: q.x, z: q.z, dx, dz, px: p.x, pz: p.z, u: 0.34, a: 0.35, tu: 0.34, ta: 0.35, vt: 0, lev: 1, ap: 0, k: 0, enc: 0, con: 0, r: Math.atan2(-dz * 0.9 + dx * 0.43, dx * 0.9 + dz * 0.43), look: 0, alza: 0, hecho: false, c0: cam.position.clone(), f0: cam.fov, sw: 0, st: 0, cr: L.cr });
    L.cin = { k: 'mimo', t: 0 }; L.fx = L.fz = 0; L.cr = true; C.path = []; C.act = null; C.run = false; C.mimo = M; tx.textContent = ''; ay.textContent = touch() ? 'Arrastra el dedo de la cabeza a la cola. Usar: dejarlo' : 'Mueve el ratón de la cabeza a la cola · E: dejarlo'; el.hidden = false; snd.meow(C, 1.12, 0.8);
  }
  const sale = () => { if (M.on && M.t > 0.6 && !M.sal) M.sal = 0.001; };
  function corta() { if (!M.on) return; M.on = false; el.hidden = true; L.mano = null; L.cr = M.cr; C.mimo = null; C.sit = 1; C.wait = 5; snd.ronr(0); const g = gato(); if (g) g.U.uPeina.value.w = 0; if (L.cin?.k === 'mimo') L.cin = null; cam.fov = 74; cam.updateProjectionMatrix(); }
  const raton = (x, y) => { if (!M.on || M.sal) return; M.tu = cl(M.tu + x * 0.00165, 0.13, 0.985); M.ta = cl(M.ta + y * 0.0042, -0.75, 1.15); };
  // cámara, mano y gustos del gato
  function paso(dt) {
    const g = gato(); if (!g || S.mode !== 'play') return corta(); M.t += dt; if (M.sal) M.sal += dt; const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joy.y; if (kx || ky) raton(kx * dt * 420, ky * dt * 260);
    const e = sm(0.05, 0.95, M.t) * (1 - sm(0, 0.6, M.sal)), v0 = M.u; M.vt += ((M.tu - (M.pu ?? M.tu)) / Math.max(dt, 0.004) - M.vt) * damp(12, dt); M.pu = M.tu; const vuelve = M.vt < -0.3 && !M.ap && M.u > 0.24; M.lev += ((vuelve || M.sal ? 1 : 0) - M.lev) * damp(vuelve ? 14 : 9, dt); M.u += (M.tu - M.u) * damp(15, dt); M.a += (M.ta - M.a) * damp(13, dt);
    const vu = (M.u - v0) / Math.max(dt, 0.004), llega = sm(0.75, 1.15, M.t), con = (M.con = cl(1 - M.lev * 1.25) * llega * (M.sal ? 0 : 1)), ras = M.u < 0.27 ? Math.min(0.75, Math.abs(M.vt) * 0.45) : 0, gus = (Math.max(0, vu) + ras) * con, mal = M.ap && vu < -0.35 ? con : 0; M.enc = cl(M.enc + Math.min(1.5, gus) * dt * 0.5 - dt * (gus > 0.05 ? 0 : 0.05) - mal * dt * 0.8); if (gus > 0.02) M.k = Math.min(1, M.k + Math.min(1.5, gus) * dt * 0.27); g.e.or += (mal - g.e.or) * damp(8, dt);
    snd.ronr(M.sal ? 0 : 0.12 + 0.88 * Math.max(M.enc, M.k * 0.6), C); if ((M.sw -= dt) < 0 && gus > 0.12) { M.sw = 0.13; snd.caricia(C, Math.min(1, gus)); }
    if (M.k >= 1 && !M.hecho) { M.hecho = true; if (M.i >= 0) acto(M.i); tx.textContent = 'Ronronea. Le encantas.'; } else if (!M.hecho) tx.textContent = mal > 0.4 ? 'Al revés no le gusta' : M.k > 0.05 ? 'Ronronea…' : ''; ba.style.transform = `scaleX(${M.k.toFixed(3)})`; el.style.opacity = e.toFixed(2);
    // cámara: baja a su altura y se mueve un poco con la mano
    const h0 = alto(), sx = -M.dz, sz = M.dx, du = (0.45 - M.u) * 0.1; T.pos.set(M.px + sx * du * 0.7, 0.47 + Math.sin(M.t * 1.1) * 0.004, M.pz + sz * du * 0.7); T.q.set(M.x + sx * (0.035 + du), 0.108, M.z + sz * (0.02 + du)); const yw = Math.atan2(-(T.q.x - T.pos.x), -(T.q.z - T.pos.z)), pi = Math.atan2(T.q.y - T.pos.y, Math.hypot(T.q.x - T.pos.x, T.q.z - T.pos.z)); if (!M.sal) { L.yaw += wrap(yw - L.yaw) * damp(5, dt); L.pitch += (pi - L.pitch) * damp(5, dt); } else L.pitch += (-0.12 - L.pitch) * damp(5, dt);
    const me = S.me; cam.position.set(me.x + (T.pos.x - me.x) * e, h0 + (T.pos.y - h0) * e, me.z + (T.pos.z - me.z) * e); cam.rotation.set(L.pitch, L.yaw, 0); cam.fov = 74 - 29 * e; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // dónde toca la mano
    g.g.updateMatrixWorld(true); const r = g.punto(M.u, M.a), mw = g.g.matrixWorld; T.p.copy(r.p).applyMatrix4(mw); T.n.copy(r.n).transformDirection(mw); T.t.copy(r.t).transformDirection(mw); T.d.set(-M.dx, 0, -M.dz).multiplyScalar(0.8).addScaledVector(T.t, -0.62); T.d.addScaledVector(T.n, -T.d.dot(T.n)).normalize().addScaledVector(T.n, -0.1 + M.lev * 0.12).normalize(); T.m.copy(T.p).addScaledVector(T.n, 0.029 + M.lev * 0.055).addScaledVector(T.d, -0.092);
    g.U.uMano.value.set(T.p.x, T.p.y, T.p.z, 0.05); g.U.uPeina.value.set(r.t.x, r.t.y, r.t.z, con); T.iq.copy(cam.quaternion).invert(); const q = llega * e, H = T.mano; cam.worldToLocal(T.m); H.m.set(0.3, -0.5, -0.12).lerp(T.m, q); H.d.copy(T.d).applyQuaternion(T.iq); H.a.copy(T.n).negate().applyQuaternion(T.iq); L.mano = M.t > 0.3 ? H : null;
    M.look = M.u < 0.3 ? 0 : cl(0.42 * (1 - M.enc), 0, 0.42); M.alza = M.u < 0.3 ? 0.1 : 0.16 * (1 - M.enc);
    if (M.sal > 0.62) corta();
  }
  return Object.assign(M, { abre, sale, corta, raton, paso });
}
