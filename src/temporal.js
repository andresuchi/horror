// Imagen temporal: cada fotograma se dibuja movido una fracción de punto y se suma a los anteriores siguiendo la cámara.
// Así cada punto de la pantalla junta muchas muestras y el dibujo sale a más resolución de la que se calcula de golpe.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FS = `varying vec2 u;uniform sampler2D tC,tH,tD;uniform vec2 In,Out,J,pz;uniform mat4 ivp,pvp;uniform float K,ini,Wm;uniform vec4 En[6];uniform vec3 Ed[6];
  vec3 T(vec3 c){return 4.*c/(1.+4.*max(c.r,max(c.g,c.b)));}
  vec3 Y(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));} vec3 R(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
  vec3 H(vec2 p){vec2 q=p*Out,t=floor(q-.5)+.5,f=q-t,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),k=w1+w2,o=w2/k,a=(t-1.)/Out,b=(t+o)/Out,c=(t+2.)/Out;
    vec4 s=vec4(texture2D(tH,b).rgb,1.)*(k.x*k.y)+vec4(texture2D(tH,vec2(b.x,a.y)).rgb,1.)*(k.x*w0.y)+vec4(texture2D(tH,vec2(a.x,b.y)).rgb,1.)*(w0.x*k.y)+vec4(texture2D(tH,vec2(c.x,b.y)).rgb,1.)*(w3.x*k.y)+vec4(texture2D(tH,vec2(b.x,c.y)).rgb,1.)*(k.x*w3.y);return max(s.rgb/s.a,vec3(0.));}
  void main(){vec2 s=u*In+J,b=floor(s)+.5,pd=b;vec3 ac=vec3(0.),as=ac,m1=ac,m2=ac,mn=vec3(9.),mx=vec3(-9.);float ws=0.,wm=0.,zd=2.,wa=0.;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 e=b+vec2(x,y),t=clamp(e,vec2(.5),In-.5);vec3 c=Y(T(max(texture2D(tC,t/In).rgb,vec3(0.))));vec2 d=e-s;float w=exp(-dot(d,d)*K);ac+=c*w;ws+=w;wm=max(wm,w);float ww=exp(-dot(d,d)*1.25);as+=c*ww;wa+=ww;m1+=c;m2+=c*c;mn=min(mn,c);mx=max(mx,c);float z=texture2D(tD,t/In).r;if(z<zd){zd=z;pd=t;}}
    vec3 cur=ac/max(ws,1e-6);cur=clamp(cur,mn,mx);vec2 up=(pd-J)/In;vec4 w=ivp*vec4(up*2.-1.,zd*2.-1.,1.);w/=w.w;for(int i=0;i<6;i++){vec3 k=w.xyz-En[i].xyz;if(En[i].w>0.&&dot(k.xz,k.xz)<En[i].w&&k.y>.035){w.xyz-=Ed[i];break;}}vec4 q=pvp*w;vec2 v=q.w>0.?q.xy/q.w*.5+.5-up:vec2(9.);float dz=pz.y/(zd*2.-1.+pz.x);if(dz<.42)v=vec2(0.);vec2 h=u+v;
    vec3 mu=m1/9.,sg=sqrt(max(vec3(0.),m2/9.-mu*mu))*1.35,lo=min(max(mn,mu-sg),cur),hi=max(min(mx,mu+sg),cur),hs=Y(H(h)),hc=(lo+hi)*.5,he=(hi-lo)*.5+.0012,dv=hs-hc,ts=abs(dv/he);float mt=max(ts.x,max(ts.y,ts.z)),W=texture2D(tH,h).a;
    if(mt>1.){hs=hc+dv/mt;W*=mix(1.,.35,min(1.,(mt-1.)*.7));}W=min(W,Wm);if(ini>.5||h.x<0.||h.y<0.||h.x>1.||h.y>1.)W=0.;cur=mix(as/wa,cur,smoothstep(1.5,7.,W));float a=wm/(W+wm+1e-6);if(W<=0.)a=1.;gl_FragColor=vec4(clamp(R(mix(hs,cur,a)),vec3(0.),vec3(.9985)),W+wm);}`;
const CS = 'varying vec2 u;uniform sampler2D t;void main(){vec3 c=texture2D(t,u).rgb;gl_FragColor=vec4(.25*c/max(1.5e-3,1.-max(c.r,max(c.g,c.b))),1.);}';
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export class Temporal {
  constructor(maximo = 32) { const u = (v) => ({ value: v }); this.maximo = maximo; this.m = new THREE.ShaderMaterial({ uniforms: { tC: u(null), tH: u(null), tD: u(null), In: u(new THREE.Vector2()), Out: u(new THREE.Vector2()), J: u(new THREE.Vector2()), pz: u(new THREE.Vector2()), ivp: u(new THREE.Matrix4()), pvp: u(new THREE.Matrix4()), K: u(2), ini: u(1), Wm: u(14), En: u([0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4())), Ed: u([0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3())) }, vertexShader: VS, fragmentShader: FS, depthTest: false, depthWrite: false }); this.c = new THREE.ShaderMaterial({ uniforms: { t: u(null) }, vertexShader: VS, fragmentShader: CS, depthTest: false, depthWrite: false }); this.qm = new FullScreenQuad(this.m); this.qc = new FullScreenQuad(this.c); this.H = []; this.i = 0; this.quieto = 0; this.ini = 1; this.vp = new THREE.Matrix4(); this.vpA = new THREE.Matrix4(); this.pA = new THREE.Vector3(1e6, 0, 0); this.qA = new THREE.Quaternion(); }
  tam(iw, ih, ow, oh, real) {
    this.iw = iw; this.ih = ih; if (!this.H[0] || this.H[0].width !== ow || this.H[0].height !== oh || this.real !== real) { this.H.forEach((h) => h.dispose()); this.real = real; this.H = [0, 1].map(() => new THREE.WebGLRenderTarget(ow, oh, { type: real ? THREE.FloatType : THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false })); this.ini = 1; }
    const U = this.m.uniforms, r = Math.max(0.45, iw / ow); U.In.value.set(iw, ih); U.Out.value.set(ow, oh); U.K.value = 1.9 / (r * r);
  }
  // lo que se mueve solo (criatura, compañeros, Michi): se sigue también, para que no pierda nitidez
  sigue(lista) {
    const U = this.m.uniforms, m = (this.ant ||= new WeakMap()); let n = 0; for (const [o, r] of lista) { if (!o) continue; const p = m.get(o); if (o.visible && n < 6) { const d = U.Ed.value[n].set(0, 0, 0); if (p && p.v && p.p.distanceToSquared(o.position) < 0.25) d.subVectors(o.position, p.p); U.En.value[n++].set(o.position.x, o.position.y, o.position.z, r * r); } if (p) { p.p.copy(o.position); p.v = o.visible; } else m.set(o, { p: o.position.clone(), v: o.visible }); } for (; n < 6; n++) U.En.value[n].w = 0;
  }
  // mueve la cámara una fracción de punto antes de dibujar
  antes(cam) {
    cam.updateMatrixWorld(); const P = cam.projectionMatrix, e = P.elements, U = this.m.uniforms; this.vp.multiplyMatrices(P, cam.matrixWorldInverse); U.pvp.value.copy(this.vpA); U.ivp.value.copy(this.vp).invert(); U.pz.value.set(e[10], e[14]); let d = 0; for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(this.vp.elements[i] - this.vpA.elements[i])); this.quieto = d < 2e-5 ? this.quieto + 1 : 0; this.vpA.copy(this.vp);
    if (this.pA.distanceToSquared(cam.position) > 0.6 || Math.abs(this.qA.dot(cam.quaternion)) < 0.9) this.ini = 1; this.pA.copy(cam.position); this.qA.copy(cam.quaternion); this.i = (this.i % 4096) + 1; const jx = halton(this.i, 2) - 0.5, jy = halton(this.i, 3) - 0.5; U.J.value.set(jx, jy); this.s8 = e[8]; this.s9 = e[9]; e[8] -= (2 * jx) / this.iw; e[9] -= (2 * jy) / this.ih; cam.projectionMatrixInverse.copy(P).invert();
  }
  despues(cam) { const e = cam.projectionMatrix.elements; e[8] = this.s8; e[9] = this.s9; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
  resuelve(g, color, fondo, destino) {
    const U = this.m.uniforms, [a, b] = this.H; U.tC.value = color; U.tD.value = fondo; U.tH.value = a.texture; U.ini.value = this.ini; U.Wm.value = this.quieto > 2 ? this.maximo : 14; this.ini = 0; g.setRenderTarget(b); this.qm.render(g); this.H.reverse(); this.c.uniforms.t.value = b.texture; g.setRenderTarget(destino); this.qc.render(g);
  }
  dispose() { this.H.forEach((h) => h.dispose()); this.m.dispose(); this.c.dispose(); this.qm.dispose(); this.qc.dispose(); }
}
