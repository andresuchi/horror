import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { FXAAPass } from 'three/examples/jsm/postprocessing/FXAAPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { makeTextures, cookieTex, nameTex, paperTex, posterTex, bloodTex, bubbleTex, blot, foto } from './textures.js';
import { buildWorld, roomAt, rng, EXIT, SPAWN, MSPAWN, NAMES, PORTS, MAP, below, home, zoneOf, HOMESP, LOCKABLE, DEL } from './map.js';
import { LIFT, MIS, PISO, PIEZAS, FOTOS, pizarra, P2, SO } from './plantas.js';
import { STUP, STDN, PISO2, alt, LUZ, PASOS, HST, drawTV } from './house.js';
import { rejaVer, FBOT } from './mecan.js';
import { cargaGente, Persona, limpiaLook, lookAzar, texturasListas } from './gente.js';
import { creaArmario } from './armario.js';
import { PW, PH, CODE, TIPOS, newPuzzle, input, drawPuzzle } from './puzzles.js';
import { makeMonster, makeHuman, makeHands, animMonster, animHuman, makeCat, animCat } from './figure.js';
import { cargaGato, Gato } from './gato.js';
import { Temporal } from './temporal.js';
import { creaMimos } from './mimos.js';
import { Snd } from './audio.js';
import { Net, newCode } from './net.js';

const $ = (i) => document.getElementById(i), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), damp = (k, dt) => 1 - Math.exp(-k * dt);
const NF = 5, MAXP = 4, COL = ['#5a2323', '#2c4a5c', '#5c5128', '#35502f'], touch = matchMedia('(pointer: coarse)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('p9' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('p9' + k, JSON.stringify(v)); } catch {} } };
const cfg = { sens: store.get('sens', 1), vol: store.get('vol', 0.8), q: store.get('gfx', touch ? 0 : 4), mic: store.get('mic', false), chat: store.get('chat', true), directo: store.get('directo', false) };
const LIMITE = 7200; // dos horas para escapar
const PS = Object.fromEntries(PASOS.map((k, i) => [k, i])), PT = PASOS.length; // pasos de la casa; PT: ya se te ha llevado
const NOTES = [
  ['Turno de noche, 3 de noviembre', 'La paciente del 9 lleva once días sin cerrar los ojos. No parpadea. Cuando apago la luz del pasillo la oigo ponerse de pie.'],
  ['Informe de mantenimiento', 'Alguien ha arrancado los cinco fusibles del generador. Uno lo tiraron por la tapa de la alcantarilla. Los demás están en habitaciones cerradas, y las llaves, dentro de esos paneles que cada noche cambian solos.'],
  ['Nota del celador', 'No ve bien, pero OYE. Si corres, viene. Si hablas, viene. Agáchate y no te muevas cuando la tengas cerca.'],
  ['Hoja arrancada', 'Me metí en la taquilla y pasó de largo. A Ramiro lo vio entrar. Abrió la puerta despacio, como si le diera pena.'],
  ['Escrito en la pared, transcrito', 'cinco veces la misma cara en las paredes. cinco veces me mira. cuando vuelva la luz se enfadará. cuando vuelva la luz corre.'],
  ['Cuaderno de la matrona', 'Clara, la paciente del 9, baja al nido cada noche a buscar a su bebé. Aquí no hay ningún bebé suyo. Le dimos una muñeca y se calmó. Mientras nadie se la quite, duerme el hospital entero.'],
  ['Letras torcidas, a lápiz', 'la señora del 9 canta cuando se apaga la luz. si paras la caja de música viene a ver quién ha sido.'],
  ['Aviso a las enfermeras', 'Alguien ha roto la muñeca y ha escondido las piezas por toda la planta. Hay que montarla y acostarla en SU cuna. El número está en la pizarra de la escuela.'],
  ['Informe del sótano', 'Bajamos sus cosas al incinerador, pero nadie se atrevió a quemar las fotos. Mientras existan, vuelve.'],
  ['Fórmula', 'Un frasco rojo, uno verde y uno azul, a partes iguales. La dormirá menos de un minuto. Es lo único que la para.'],
  ['Cinta de seguridad, transcrita', 'Cámara 3: pasillo vacío. Cámara 4: pasillo vacío. Cámara 6: está mirando a la cámara. Cámara 6: está mirando a la cámara. Cámara 6: no hay nadie. Está detrás de'],
];
const NP = [5, 3, 3]; // notas de cada planta
const snd = new Snd(); snd.vol = cfg.vol;

// ---------- motor gráfico
{ const C = THREE.ShaderChunk, k = 'shadowmap_pars_fragment', a = C[k], i = a.indexOf('shadow = (', a.indexOf('float getShadow( sampler2DShadow')), j = a.indexOf('* 0.2;', i) + 6, f = 'interleavedGradientNoise( gl_FragCoord.xy ) * PI2';
  C[k] = (a.slice(0, i) + 'shadow = 0.0; for ( int i = 0; i < SOMN; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, SOMN, 0.6 ) * radius, shadowCoord.z ) ); shadow /= float( SOMN );' + a.slice(j)).replaceAll(f, 'fase()').replace('vec2 vogelDiskSample(', `float fase() {
#if defined( USE_FOG ) && defined( FOG_EXP2 )
  float q = floor( fract( fogDensity * 65536. ) * 64. + .5 ); if ( q > .5 && q < 63.5 ) return interleavedGradientNoise( gl_FragCoord.xy + 5.588238 * q ) * PI2;
#endif
  return .6;
}
vec2 vogelDiskSample(`).replace('for ( int i = 0; i < 5; i ++ )', 'for ( int i = 0; i < SOMN; i ++ )').replace('vogelDiskSample( i, 5, phi )', 'vogelDiskSample( i, SOMN, phi )').replace('shadow *= 0.2;', 'shadow /= float( SOMN );'); }
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct ) && ! defined( TECHO )'); // los techos de la casa solo reciben la luz rebotada: ni quemados ni con sombras raras
// texturas más nítidas cuando la imagen se suma en el tiempo
{ const C = THREE.ShaderChunk, r = (k, a, b) => { C[k] = C[k].replace(a, b); }; C.common = '#ifndef SESGO\n#define SESGO 0.\n#endif\n' + C.common; r('map_fragment', 'texture2D( map, vMapUv )', 'texture2D( map, vMapUv, SESGO )'); r('normal_fragment_maps', 'texture2D( normalMap, vNormalMapUv ).xyz', 'texture2D( normalMap, vNormalMapUv, SESGO ).xyz'); r('roughnessmap_fragment', 'texture2D( roughnessMap, vRoughnessMapUv )', 'texture2D( roughnessMap, vRoughnessMapUv, SESGO )'); }
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
// gráfica integrada: mismo aspecto, pero suavizado barato y resolución que se ajusta sola
const weak = (() => { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); return /Intel|UHD|Iris|Vega|Radeon(\(TM\))? Graphics|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Basic Render/i.test(n) && !/Arc\S* [AB]\d/i.test(n); })();
THREE.ShaderChunk.shadowmap_pars_fragment = `#define SOMN ${weak ? 5 : 12}\n` + THREE.ShaderChunk.shadowmap_pars_fragment;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.8; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x010203); scene.fog = new THREE.FogExp2(0x020405, 0.05);
const cam = new THREE.PerspectiveCamera(74, 1, 0.06, 70); cam.rotation.order = 'YXZ'; scene.add(cam);
const hemi = new THREE.HemisphereLight(0x6c86a8, 0x3a342c, 0.2); scene.add(hemi);
const spot = (int, ang, pen, col = 0xfff0d6) => { const l = new THREE.SpotLight(col, int, 30, ang, pen, 1.7); scene.add(l, l.target); return l; };
const flash = spot(0, 0.64, 0.4); flash.castShadow = true; flash.shadow.camera.near = 0.12; flash.shadow.bias = -0.0006; flash.shadow.normalBias = 0.02; flash.map = cookieTex(); flash.visible = false;
const bounce = new THREE.PointLight(0xb9c6d8, 0, 11, 1.25); scene.add(bounce);
const sombraFija = (l, n, b) => { if (!cfg.q) return l; l.castShadow = true; const h = l.shadow; h.autoUpdate = false; h.mapSize.set(n, n); h.bias = b; h.normalBias = 0.03; h.camera.near = 0.15; h.radius = weak ? 1.3 : 2.2; return l; };
const lampL = [0, 1, 2, 3].map(() => { const l = spot(0, 0.95, 0.9, 0xd8e6d2); l.distance = 9; return sombraFija(l, 1024, -0.0016); });
// en la casa, bombillas de techo que alumbran a todo alrededor
const bulbL = (weak ? [0, 1, 2] : [0, 1, 2, 3]).map(() => { const l = new THREE.PointLight(0xffcf96, 0, 13, 1.7); l.visible = false; scene.add(l); sombraFija(l, 1024, -0.0035); l.shadow.normalBias = 0.05; return l; });
const LZ = { b: 4.2, h: 2.1, a: 4.4, l: 0.8, x: 1 }; let casaLuz = false; const modoLuz = (c) => { if (c === casaLuz) return; casaLuz = c; for (const l of lampL) { l.visible = !c; l.lamp = null; l.f = 0; } for (const l of bulbL) { l.visible = c; l.lamp = null; l.f = 0; } bounce.visible = !c; };
const scareL = new THREE.PointLight(0xffd9c4, 0, 14, 1.6); scene.add(scareL);
const handL = new THREE.PointLight(0xffe6c8, 0, 0.7, 1.5); handL.position.set(0.02, 0.14, -0.02); cam.add(handL);
let aor, lowT = 0, hands, composer, bloom, fin, resScale = weak ? 0.8 : 1, W, monster, ghost, cat, torch, dust;
const grupo = (z) => (z < 76 ? 0 : zoneOf(z)); // la criatura cambia de planta, pero hospital y alcantarillas son lo mismo
// Oclusión ambiental: se calcula a media resolución con un dibujo de 4x4 y se difumina justo en 4x4 sin cruzar bordes, así no queda grano
const VSQ = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const AOC = { uniforms: { tDepth: { value: null }, pi: { value: new THREE.Matrix4() }, pm: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, tf: { value: 0 } }, defines: { NA: weak ? 10 : 16 }, vertexShader: VSQ, fragmentShader: `varying vec2 u;uniform sampler2D tDepth;uniform mat4 pi,pm;uniform vec2 px;uniform float tf;
  vec3 vp(vec2 q){q=(floor(q/px)+.5)*px;vec4 p=pi*vec4(q*2.-1.,texture2D(tDepth,q).r*2.-1.,1.);return p.xyz/p.w;}
  float b2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
  void main(){vec2 c=(floor(u/px+.02)+.5)*px;vec3 p=vp(c);float z=-p.z;if(z>45.||z<.3){gl_FragColor=vec4(1.,z,0.,1.);return;}
  vec3 r=vp(c+vec2(px.x,0.)),l=vp(c-vec2(px.x,0.)),a=vp(c+vec2(0.,px.y)),b=vp(c-vec2(0.,px.y));vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(a.z-p.z)<abs(p.z-b.z)?a-p:p-b;vec3 n=cross(dx,dy);n/=max(length(n),1e-12);
  float j=fract(b2(gl_FragCoord.xy*.5)*.25+b2(gl_FragCoord.xy)+tf),R=.42,o=0.;vec2 sc=vec2(pm[0][0],pm[1][1])*R/z*.5;
  for(int i=0;i<NA;i++){float k=(float(i)+j)/float(NA),f=float(i)*2.39996+j*6.2832;vec3 q=vp(c+vec2(cos(f),sin(f))*k*sc)-p;float d=length(q);o+=max(0.,dot(n,q/max(d,1e-4))-.12)*(1.-smoothstep(0.,R*1.6,d));}
  gl_FragColor=vec4(1.-min(.82,o/float(NA)*2.9),z,0.,1.);}` };
const AOB = { uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: VSQ, fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec2 px;
  void main(){vec2 c=texture2D(t,u).rg;float s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=texture2D(t,u+vec2(x,y)*px).rg;float k=max(0.,1.-abs(q.g-c.g)/(.03+c.g*.03))+1e-4;s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}` };
// se aplica la oclusión y se añaden los reflejos en suelo mojado y agua, a partir de la profundidad
const AOR = { uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, tAo: { value: null }, tR: { value: null }, tN: { value: null }, pi: { value: new THREE.Matrix4() }, pm: { value: new THREE.Matrix4() }, cw: { value: new THREE.Matrix4() }, vi: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, hx: { value: new THREE.Vector2() }, t: { value: 0 }, rc: { value: 0.1 }, sr: { value: 0 } }, vertexShader: VSQ,
  fragmentShader: `#define NR ${weak ? 17 : 26}
  #define RK ${weak ? '1.28' : '1.17'}
  varying vec2 u;uniform sampler2D tDiffuse,tDepth,tAo,tR,tN;uniform mat4 pi,pm,cw,vi;uniform vec2 px,hx;uniform float t,rc,sr;
  vec3 vp(vec2 q){vec4 p=pi*vec4(q*2.-1.,texture2D(tDepth,q).r*2.-1.,1.);return p.xyz/p.w;}
  float ao(float z){vec2 f=u/hx-.5,i=floor(f),r=f-i;float s=0.,w=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 o=vec2(x,y),q=texture2D(tAo,(i+o+.5)*hx).rg,b=mix(1.-r,r,o);float k=b.x*b.y*(max(0.,1.-abs(q.g-z)/(.04+z*.04))+.001);s+=q.r*k;w+=k;}return s/max(w,1e-5);}
  void main(){vec3 c=texture2D(tDiffuse,u).rgb,p=vp(u);float z=-p.z;if(z>45.||z<.3){gl_FragColor=vec4(c,1.);return;}
  vec3 r=vp(u+vec2(px.x,0.)),l=vp(u-vec2(px.x,0.)),a=vp(u+vec2(0.,px.y)),b=vp(u-vec2(0.,px.y));vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(a.z-p.z)<abs(p.z-b.z)?a-p:p-b;vec3 n=normalize(cross(dx,dy));c*=ao(z);
  vec3 w=(cw*vec4(p,1.)).xyz,wn=normalize(mat3(cw)*n);if(wn.y>.9&&w.y<.09&&w.y>-.2){bool wat=w.z>45.&&w.z<76.;float rg=wat?.05:texture2D(tR,vec2(w.x,-w.z)/3.).g;float g=w.z>76.&&w.z<124.?rc:wat?.75:(1.-smoothstep(.06,.42,rg))*.85;
    if(g>.02){vec3 tn=wat?texture2D(tN,w.xz/2.2+vec2(t*.02,t*.013)).xyz*2.-1.:vec3(0.);vec3 m=normalize(mat3(vi)*normalize(vec3(tn.x*.09,1.,tn.y*.09)));vec3 v=normalize(p),d=reflect(v,m);float fr=.06+.94*pow(1.-max(0.,dot(-v,m)),4.);float s=.16*(1.+.2*sr*fract(52.98*fract(dot(gl_FragCoord.xy+5.59*sr*64.,vec2(.0671,.00584))))),ps=.02;vec3 h=vec3(0.);float ok=0.;
      for(int i=0;i<NR;i++){vec3 q=p+d*s;vec4 e=pm*vec4(q,1.);if(e.w<=0.)break;vec2 f=e.xy/e.w*.5+.5;if(f.x<0.||f.x>1.||f.y<0.||f.y>1.)break;float dz=vp(f).z-q.z;if(dz>0.&&dz<.25+s*(RK-.95)){float A=ps,B=s;for(int k=0;k<4;k++){float M=.5*(A+B);vec3 q2=p+d*M;vec4 e2=pm*vec4(q2,1.);vec2 f2=e2.xy/e2.w*.5+.5;if(vp(f2).z>q2.z){B=M;f=f2;}else A=M;}vec2 ed=smoothstep(vec2(0.),vec2(.12),f)*(1.-smoothstep(vec2(.88),vec2(1.),f));h=texture2D(tDiffuse,f).rgb;ok=ed.x*ed.y;break;}ps=s;s*=RK;}
      c=mix(c,h,ok*g*min(1.,fr*1.5+.1));}}
  gl_FragColor=vec4(c,1.);}` };
const aoQ = {}; // materiales y lienzos de la oclusión
function aoPase(g, depth, w, h) {
  const q = aoQ; if (!q.a) { q.ma = new THREE.ShaderMaterial(AOC); q.mb = new THREE.ShaderMaterial(AOB); q.qa = new FullScreenQuad(q.ma); q.qb = new FullScreenQuad(q.mb); const o = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }; q.a = new THREE.WebGLRenderTarget(4, 4, o); q.b = new THREE.WebGLRenderTarget(4, 4, o); }
  const k = L.gfxAo || 0.5, W2 = Math.max(2, Math.round(w * k)), H2 = Math.max(2, Math.round(h * k)); if (q.a.width !== W2 || q.a.height !== H2) { q.a.setSize(W2, H2); q.b.setSize(W2, H2); }
  const U = q.ma.uniforms; U.tDepth.value = depth; U.pi.value.copy(cam.projectionMatrixInverse); U.pm.value.copy(cam.projectionMatrix); U.px.value.set(1 / w, 1 / h); U.tf.value = tem ? (tem.i * 0.618034) % 1 : 0; g.setRenderTarget(q.a); q.qa.render(g); q.mb.uniforms.t.value = q.a.texture; q.mb.uniforms.px.value.set(1 / W2, 1 / H2); g.setRenderTarget(q.b); q.qb.render(g); return q.b;
}
const FIN = { uniforms: { tDiffuse: { value: null }, t: { value: 0 }, fear: { value: 0 }, dark: { value: 0 }, hit: { value: 0 }, hid: { value: 0 }, lid: { value: 0 }, as: { value: 1 }, af: { value: 0.75 }, px: { value: new THREE.Vector2(0.001, 0.001) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t,fear,dark,hit,hid,as,lid,af;uniform vec2 px;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  void main(){vec2 c=u-.5;float r=dot(c,c);vec2 q=u+c*r*(.05+fear*.12*sin(t*9.));if(hit>0.)q.x+=(h(vec2(floor(u.y*42.),floor(t*28.)))-.5)*.014*hit;
  float a=(.0022+.012*fear+.008*hit)*r*4.;vec3 k=vec3(texture2D(tDiffuse,q+c*a).r,texture2D(tDiffuse,q).g,texture2D(tDiffuse,q-c*a).b);
  vec3 bl=(texture2D(tDiffuse,q+vec2(px.x,0.)).rgb+texture2D(tDiffuse,q-vec2(px.x,0.)).rgb+texture2D(tDiffuse,q+vec2(0.,px.y)).rgb+texture2D(tDiffuse,q-vec2(0.,px.y)).rgb)*.25;k=max(vec3(0.),k+clamp(k-bl,-.12,.12)*af);float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,.86-.35*fear);k=mix(k,k*vec3(.93,1.02,1.03),.6);
  float g=h(u*vec2(811.,617.)+fract(t*7.13));k+=(g-.5)*(.03+.05*fear)*(1.-l*.6);
  k*=1.-smoothstep(.12,.75,r*(1.25+fear*.8))*.85;k=mix(k,k*vec3(1.2,.62,.56),hit*.6);
  if(hid>0.){float bar=smoothstep(.2,.27,abs(fract(u.y*7.)-.5));float win=smoothstep(.16,.18,u.x)*smoothstep(.84,.82,u.x)*smoothstep(.14,.16,u.y)*smoothstep(.87,.85,u.y)*(1.-smoothstep(.012,.016,.028-abs(u.x-.5)));k*=mix(1.,.02+win*bar,hid);}
  if(lid>0.){float o=(1.-lid)*.62*(1.-c.x*c.x*1.9);k*=smoothstep(o+.015,o-.09,abs(c.y));}
  gl_FragColor=vec4(k*(1.-dark),1.);}` };
let qNow = cfg.q, tem = null, tA = null, tB = null;
// modos Hiper 10K y Ultra 120K: el dibujo (tA) va a su resolución y la suma (tem) y el acabado (tB) a la de la pantalla
const TEMP = { 4: 32, 5: 4096 };
function nitidez(on) { const v = on ? '-.85' : '0.', ya = new Set(); scene.traverse((o) => { for (const m of o.isMesh ? [o.material].flat() : []) { if (ya.has(m) || !m.map || !(m.isMeshStandardMaterial || m.isMeshBasicMaterial)) continue; ya.add(m); if ((m.defines?.SESGO ?? '0.') === v) continue; m.defines = { ...m.defines, SESGO: v }; m.needsUpdate = true; } }); }
function setupGfx() {
  const q = qNow, sz = [512, 1024, 2048, 4096, 2048, 4096][weak && q === 2 ? 1 : q], ms = q > 3 ? 0 : q === 3 ? 4 : q && !weak ? 2 : 0; tem?.dispose(); tem = q > 3 ? new Temporal(TEMP[q]) : null; tA?.dispose(); tB?.dispose(); tA = tB = null; L.gfxAo = q === 5 ? 1 : 0.5; if (flash.shadow.mapSize.x !== sz) { flash.shadow.mapSize.set(sz, sz); flash.shadow.map?.dispose(); flash.shadow.map = null; }
  if (composer && !composer.doble) composer.dispose(); const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: ms }); if (q >= 2) rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); composer = new EffectComposer(renderer, rt); composer.addPass(new RenderPass(scene, cam)); aor = null;
  if (q >= 2) { aor = new ShaderPass(AOR); const f = aor.render.bind(aor); aor.render = (g, wb, rb, ...x) => { const U = aor.uniforms, A = aoPase(g, rb.depthTexture, rb.width, rb.height); U.tAo.value = A.texture; U.hx.value.set(1 / A.width, 1 / A.height); U.tDepth.value = rb.depthTexture; U.tR.value = W.T.floor.roughnessMap; U.tN.value = W.T.water.normalMap; U.pi.value.copy(cam.projectionMatrixInverse); U.pm.value.copy(cam.projectionMatrix); U.cw.value.copy(cam.matrixWorld); U.vi.value.copy(cam.matrixWorldInverse); U.px.value.set(1 / rb.width, 1 / rb.height); U.t.value = tm % 500; { const q = home(cam.position.z) && HST[roomAt(cam.position.x, cam.position.z)]?.[3]?.[0]; U.rc.value += ((q === 'plank' ? 0.13 : q === 'htile' ? 0.2 : 0) - U.rc.value) * 0.12; } f(g, wb, rb, ...x); }; composer.addPass(aor); }
  if (tem) { // dos etapas: dibujar movido y sumar
    tA = composer; tA.renderToScreen = false; tB = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })); const p = { enabled: true, needsSwap: true, clear: false, renderToScreen: false, setSize() {}, dispose() {}, render: (g, wb) => tem.resuelve(g, tA.readBuffer.texture, tA.fondo, wb) }; tB.addPass(p); const f0 = aor.render; aor.render = (g, wb, rb, ...x) => { tA.fondo = rb.depthTexture; aor.uniforms.sr.value = (tem.i % 64) / 64; f0(g, wb, rb, ...x); };
    composer = { doble: 1, addPass: (x) => tB.addPass(x), render(dt) { const fg = scene.fog, d0 = fg.density; fg.density = Math.floor(d0 * 65536) / 65536 + (1 + (tem.i % 61)) / 4194304; tem.sigue([[monster, 0.85], [ghost, 0.85], [cat, 0.45], ...[...S.ps.values()].map((p) => [p.fig, 0.6])]); tem.antes(cam); tA.render(dt); tem.despues(cam); fg.density = d0; tB.render(dt); }, setPixelRatio() {}, setSize(w, h) { tA.setPixelRatio(1); tB.setPixelRatio(1); tA.setSize(w, h); tB.setSize(w, h); tem.tam(w, h, w, h, false); }, dispose() {} };
  }
  if (q) { bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.38, 0.7, 0.75); if (tem) { const f = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => f(Math.round(w / 2), Math.round(h / 2)); } composer.addPass(bloom); } composer.addPass(new OutputPass()); if (q && ms < 4 && !tem) composer.addPass(new FXAAPass()); fin = new ShaderPass(FIN); fin.uniforms.af.value = tem ? 1.05 : 0.75; composer.addPass(fin); resize();
}
function resize() { const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.updateProjectionMatrix(); if (tem) return resizeT(w, h); renderer.setPixelRatio(1); renderer.setSize(w, h); const pr = (qNow === 3 ? clamp(devicePixelRatio, 1.5, 2) : Math.min(devicePixelRatio, weak ? 1 : [1, 1.25, 1.5][qNow])) * resScale; const W2 = Math.max(2, Math.round(w * pr)), H2 = Math.max(2, Math.round(h * pr)); fin.uniforms.px.value.set(1 / W2, 1 / H2); composer.setPixelRatio(1); composer.setSize(W2, H2); }
// en los modos nuevos la pantalla va siempre a su resolución de verdad; lo que se ajusta es el dibujo de dentro
function resizeT(w, h) {
  const q5 = qNow === 5, dpr = devicePixelRatio || 1, po = Math.min(q5 && !weak ? Math.max(dpr * 1.35, 1.6) : Math.max(1, dpr), weak ? 1.5 : 2.5), pi = Math.min(po, (weak ? (q5 ? 1.2 : 1) : q5 ? Math.max(1.6, dpr * 1.35) : Math.max(1.25, dpr)) * resScale), t = [po, pi].flatMap((p) => [Math.max(2, Math.round(w * p)), Math.max(2, Math.round(h * p))]);
  if ($('c').width !== t[0] || $('c').height !== t[1]) { renderer.setPixelRatio(1); renderer.setSize(t[0], t[1], false); } $('c').style.width = w + 'px'; $('c').style.height = h + 'px'; fin.uniforms.px.value.set(1 / t[0], 1 / t[1]); tA.setPixelRatio(1); tB.setPixelRatio(1); tA.setSize(t[2], t[3]); tB.setSize(t[0], t[1]); tem.tam(t[2], t[3], t[0], t[1], q5 && !!renderer.extensions.has('OES_texture_float_linear') && !!renderer.extensions.has('EXT_color_buffer_float'));
}
addEventListener('resize', () => composer && resize());

const coneMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float d;varying vec3 n,v;void main(){d=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float d;varying vec3 n,v;void main(){float f=pow(abs(dot(n,v)),2.);gl_FragColor=vec4(vec3(1.,.93,.8)*f*d*d*d*.22,1.);}' });
const coneGeo = new THREE.CylinderGeometry(0.03, 2.1, 5, 96, 6, true).translate(0, -2.5, 0).rotateX(-Math.PI / 2);

function makeDust() {
  const n = 700, p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random() * 7; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Vector3() }, o: { value: new THREE.Vector3() }, d: { value: new THREE.Vector3() }, t: { value: 0 }, i: { value: 0 } },
    vertexShader: 'uniform vec3 c,o,d;uniform float t,i;varying float a;void main(){vec3 p=position+vec3(sin(t*.13+position.y*3.),-t*.045,cos(t*.11+position.x*3.))*.5;p=mod(p-c+3.5,7.)-3.5+c;vec3 q=p-o;float l=length(q);a=smoothstep(.87,.97,dot(q/l,d))*i*smoothstep(.25,.9,l)*(1.-smoothstep(2.,3.5,l));vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(5./-v.z,1.,5.);}',
    fragmentShader: 'varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.95,.85)*a*.33*smoothstep(.5,.1,r),1.);}' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); return pts;
}

// ---------- estado
const S = { mode: 'load', me: null, ps: new Map(), host: true, net: null, items: [], taken: new Set(), fuses: 0, powered: false, t: 0, mon: { x: 0, z: 0, r: 0, st: 5, sp: 0 }, code: '', pub: false, chased: 0, stats: {}, night: 1, plan: null, keys: 0, unl: 0, sol: 0, pos: 0, exit: false, hl: 0, hm: null, T: 0, ch: 1, ms: null, lift: { f: 0, to: 0, st: 4, t: 0 }, sed: 0 };
const L = { yaw: 0, pitch: 0, st: 1, fl: false, cr: false, sp: 0, bob: 0, foot: 0, eye: 1.65, noise: 0, fx: 0, fz: 0, flick: 1, fear: 0, spec: 0, hold: 0, lockT: 0, lean: 0, tired: false, scare: 0, hallu: 30, heart: 0 };
const keys = {}, joy = { x: 0, y: 0 }; let voices = new Map(), micAn = null, micBuf, micLvl = 0;
const newPlayer = (id, name, ci, look) => ({ id, name: name || 'Anónimo', ci, look: limpiaLook(look), x: SPAWN[ci][0], z: SPAWN[ci][1], tx: SPAWN[ci][0], tz: SPAWN[ci][1], yaw: 0, pitch: 0, ty: 0, fl: true, cr: 0, noise: 0, hid: -1, down: false, dead: false, esc: false, bleed: 0, sp: 0, aware: 0, foot: 0 });
const alive = (p) => !p.dead && !p.esc, up = (p) => alive(p) && !p.down;

// personas de verdad: su archivo se carga aparte; mientras llega (o si no se puede) se usan las figuras sencillas
let gente = false, AR = null, yo = null; const miLook = () => limpiaLook(store.get('look', null));
const personasP = (async () => { if (!globalThis.PERSONAS) await new Promise((ok) => { const s = document.createElement('script'); s.src = 'personas.js'; s.onload = s.onerror = ok; document.head.append(s); }); return cargaGente(); })();
function misManos() { if (!gente) return; const l = S.me?.look || miLook(); if (yo && yo.clave === JSON.stringify(l)) return; if (yo) yo.look(l); else { yo = new Persona(l, { brazos: true }); yo.g.rotation.y = Math.PI; cam.add(yo.g); yo.g.visible = false; } yo.oj = null; }
function nuevoLook(p, l) { p.look = limpiaLook(l); if (p === S.me) misManos(); else p.per?.look(p.look); }
// abre el armario; al cerrar se guarda, se ve en tus manos y se avisa a los demás
function abreArmario(o = {}) { return new Promise((ok) => { AR.abre({ look: miLook(), ...o, fin: (l) => { const v = o.pijama ? miLook() : null; store.set('look', v ? { ...l, a: v.a, b: v.b, z: v.z, g: v.g, f: v.f, d: v.d } : l); if (S.me) { S.me.look = l; act({ k: 'look', l }); } misManos(); ok(l); } }); }); }
async function primeraVez() { if (store.get('look', null)) return; if (!gente) { status('Preparando los personajes…', false); await Promise.race([personasP, new Promise((r) => setTimeout(r, 25000))]); status(''); if (!gente) return; } await abreArmario({ preguntar: true, listo: 'Jugar' }); }
function figure(p) {
  if (p.fig || p === S.me) return; if (gente) { p.per = new Persona(p.look); p.fig = p.per.g; p.tor = torch.clone(); p.tor.scale.setScalar(1); p.tor.visible = false; scene.add(p.tor); } else p.fig = makeHuman(W.T, COL[p.ci]); scene.add(p.fig); p.light = spot(0, 0.5, 0.5); p.light.castShadow = cfg.q > 0; p.light.shadow.mapSize.set(512, 512); p.light.shadow.bias = -0.001; p.light.shadow.camera.near = 0.3;
  p.cone = new THREE.Mesh(coneGeo, coneMat); scene.add(p.cone); p.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTex(p.name), transparent: true, depthWrite: false, opacity: 0.75 })); p.tag.scale.set(0.9, 0.225, 1); scene.add(p.tag); p.fig.position.set(p.x, 0, p.z);
}
function unfigure(p) { if (p.bub) { scene.remove(p.bub); p.bub = null; } if (!p.fig) return; scene.remove(p.fig, p.light, p.light.target, p.cone, p.tag); p.light.dispose(); p.fig = null; p.per?.quita(); p.per = null; if (p.tor) scene.remove(p.tor); p.tor = null; }

// ---------- objetos
const fuseG = (() => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 16), new THREE.MeshStandardMaterial({ color: 0xd8cfae, roughness: 0.3, emissive: 0x4a3410, emissiveIntensity: 0.7 })); g.add(a); for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.045, 16), new THREE.MeshStandardMaterial({ color: 0xc28a3a, roughness: 0.25, metalness: 0.4, emissive: 0x3a2000, emissiveIntensity: 0.5 })); c.position.y = s * 0.08; g.add(c); } g.rotation.z = Math.PI / 2; const o = new THREE.Group(); g.position.y = 0.04; o.add(g); return o; })();
let noteG; const nadaG = new THREE.Object3D(); // hueco de las antiguas pilas: así valen las partidas guardadas
function placeItems(seed) {
  for (const i of S.items) scene.remove(i.m); S.items = []; const r = rng(seed), us = S.plan.ms.usados, lista = (f) => { const l = W.spots.filter((s) => s.ok && !us.has(s) && f(zoneOf(s.z))); for (let i = l.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; }, sp = lista((z) => z < 2), open = (q) => !S.plan.locks.includes(q.room);
  const add = (l, k, s, n) => { l.splice(l.indexOf(s), 1); const m = { fuse: fuseG, bat: nadaG, note: noteG }[k].clone(); m.position.set(s.x, s.y, s.z); m.rotation.y = r() * 6; scene.add(m); S.items.push({ k, n, x: s.x, y: s.y, z: s.z, m, room: s.room }); };
  for (let i = 0; i < NF; i++) add(sp, 'fuse', sp.find((q) => (i ? (S.plan.locks[i - 1] ? q.room === S.plan.locks[i - 1] : q.room !== '.' && !below(q.z) && open(q) && !S.items.some((o) => o.room === q.room)) : below(q.z))) || sp.find((q) => !below(q.z) && open(q)), i); for (let i = 0; i < 8; i++) add(sp, 'bat', (i < 5 && sp.find(open)) || sp[0], i); for (let i = 0; i < NP[0]; i++) add(sp, 'note', (i < 4 && sp.find(open)) || sp[0], i);
  for (const [z, n0] of [[4, NP[0]], [5, NP[0] + NP[1]]]) { const l = lista((q) => q === z), fuera = (q) => q.room !== 'T'; for (let i = 0; i < 5; i++) add(l, 'bat', l.find(fuera), i); for (let i = 0; i < NP[z - 3]; i++) add(l, 'note', l.find(fuera), n0 + i); }
  W.doors.forEach((d) => setDoor(d, r() < 0.4 && !d.front && !d.gate && !d.locked, true));
}
// ---------- plan de cada noche: habitaciones con llave, paneles y pósteres (todo sale de la semilla)
function makePlan(seed, night) {
  const r = rng((seed ^ 0x5bd1e995) >>> 0), sh = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }, one = (a) => a[(r() * a.length) | 0];
  const hasSpot = (q) => W.spots.some((s) => s.ok && s.room === q), taken = [], free = (k, f) => W.mounts.filter((m) => m[k] && f(m) && taken.every((t) => Math.hypot(t.x - m.x, t.z - m.z) > 2.4)), grab = (a) => { const m = one(a); if (m) taken.push(m); return m; };
  const locks = sh(LOCKABLE).filter((q) => hasSpot(q) && W.mounts.some((m) => m.room === q && m.panel)).slice(0, Math.min(5, 1 + night)), used = new Set(), types = sh(TIPOS), easy = sh(['cables', 'luces', 'parejas', 'tuberias', 'laberinto'])[0], order = night === 1 ? [easy, ...types.filter((t) => t !== easy)] : types;
  const st = locks.map((q, i) => {
    let room = 'P'; if (i) { const back = locks.slice(0, i).filter((k) => !used.has(k)), op = sh(['E', 'F', 'H', 'S', ...[...LOCKABLE].filter((k) => !locks.includes(k))]).filter((k) => !used.has(k)); room = [...(back.length && r() < 0.45 ? [one(back)] : []), ...op].find((k) => free('panel', (m) => m.room === k).length) || 'P'; }
    used.add(room); return { room, m: grab(free('panel', (m) => m.room === room)), type: order[i % order.length], seed: (r() * 1e9) | 0, lv: night + (i >> 1) };
  });
  // cinco pósteres: uno cerca del principio, uno en las alcantarillas y el resto repartidos
  const at = [free('poster', (m) => m.room === '.' && m.z > 32.5 && m.z < 45 && m.x > 14 && m.x < 44)], n = sh([0, 1, 2, 3, 4]), pos = [grab(at[0])]; pos.push(grab(free('poster', (m) => m.room === 'S'))); pos.push(grab(free('poster', (m) => 'HFE'.includes(m.room)))); pos.push(grab(free('poster', (m) => m.z > 124 && 'UYVWZwnlq'.includes(m.room)))); pos.push(grab(free('poster', (m) => m.z > 170 && '1345678'.includes(m.room))));
  for (let i = 0; i < 5; i++) pos[i] ||= grab(free('poster', (m) => m.room === '.' && m.z < 45));
  // misiones de la planta 2 y del sótano: cada cosa en una sala distinta
  const usados = new Set(), sitio = (q) => { const l = W.spots.filter((s) => s.ok && s.room === q && s.z > 124 && !usados.has(s)), s = l.length ? one(l) : null; if (s) usados.add(s); return s; }, reparte = (salas, n) => { const o = []; for (const q of sh([...salas])) { if (o.length === n) break; const s = sitio(q); if (s) o.push(s); } return o; };
  const ms = { usados, tarjeta: reparte('UYWZw', 1)[0], muneca: reparte('UYVWZwnlq', 5), cuna: 1 + ((r() * 9) | 0), cajas: reparte('UYVWZwnlq', 4), frascos: reparte('235678', 3), fotos: reparte('1345678', 4), tipo: one(['cables', 'tuberias', 'radio', 'serie', 'simon']), seed: (r() * 1e9) | 0, m21: grab(free('panel', (m) => m.room === '1')), m22: grab(free('panel', (m) => m.room === '2')) };
  return { locks, st, pos: pos.map((m, i) => ({ m, n: n[i] })), night, ms };
}
const deLlave = (i) => (i === 30 ? 'DEL NIDO' : DEL[S.plan.locks[i]]), salaDe = (i) => NAMES[i === 30 ? 'T' : S.plan.locks[i]];
// quien coge algo es quien lo usa. Si se va o muere, puede usarlo cualquiera
const dueno = (k) => { const p = S.ps.get(S.due?.[k]); return p && alive(p) ? p : null; }, mio = (k, id = S.me.id) => { const p = dueno(k); return !p || p.id === id; }, deQuien = (k) => dueno(k)?.name || 'Tu amigo';
const llevas = (p) => { const l = []; for (const k in S.due) if (S.due[k] === p.id) { if (k[0] === 'k') { const i = +k.slice(1); if (!open(i)) l.push(i === 30 ? 'tarjeta' : 'llave ' + deLlave(i).toLowerCase()); } else if (k === 'muneca' && MIS[S.ms?.s] === 'cuna') l.push('muñeca'); else if (k === 'fotos' && MIS[S.ms?.s] === 'quemar') l.push('fotos'); else if (k === 'frascos' && MIS[S.ms?.s] === 'frascos' && (S.ms.b & 7) === 7) l.push('frascos'); } return l; };
const COSA = { cuna: 'muneca', quemar: 'fotos', frascos: 'frascos' }, misMia = (u, id = S.me.id) => u.id === 'frascos' && !u.pz || !COSA[u.id] || mio(COSA[u.id], id), casaMia = (u, id = S.me.id) => u.id !== 'michi' || !u.i || mio('comida', id);
const lockOf = (d) => d.lks.find((i) => !(S.unl >> i & 1)), has = (i) => S.keys >> i & 1, open = (i) => S.unl >> i & 1, bits = (v) => { let n = 0; for (; v; v &= v - 1) n++; return n; };
function syncLocks() { for (const d of W.doors) { d.locked = lockOf(d) !== undefined; if (d.locked && d.open) setDoor(d, false, true); } W.setLocks(); }
// paneles con pantalla propia: 0 a 5 los de las llaves, 9 el teclado de la salida, 10 el puzle de Michi
const panels = [], posters = [];
function panelAt(i, m, type, seed, lv, opt) {
  let p = panels[i]; if (!p) {
    const c = document.createElement('canvas'); c.width = PW; c.height = PH; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const g = new THREE.Group(), wood = i >= 10 && i < 20, fm = wood ? new THREE.MeshStandardMaterial({ ...W.T.oak, color: 0xc89060 }) : new THREE.MeshStandardMaterial({ ...W.T.metal, color: 0x5c625c }), b = (x, y, z, w, h, d, mt = fm) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    b(0, 0, 0.018, 1.1, 0.8, 0.036); for (const e of [-1, 1]) { b(e * 0.527, 0, 0.045, 0.054, 0.81, 0.05); b(0, e * 0.377, 0.045, 1.1, 0.054, 0.05); } if (!wood) { b(0.38, 0.92, 0.02, 0.045, 1.05, 0.04); b(-0.38, 0.92, 0.02, 0.03, 1.05, 0.03); } const led = new THREE.MeshBasicMaterial({ color: 0xff2010 }); if (!wood) b(0.46, 0.377, 0.072, 0.03, 0.02, 0.006, led);
    const mat = new THREE.MeshBasicMaterial({ map: t, color: 0x606060 }), q = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.7), mat); q.position.z = 0.04; g.add(q); scene.add(g); p = panels[i] = { c, x: c.getContext('2d'), t, g, mat, led, q };
  }
  Object.assign(p, { on: true, m, i, s: newPuzzle(type, rng(seed), lv, opt), win: null, ok: false }); p.g.position.set(m.x, m.y ?? 1.45, m.z); p.g.rotation.y = m.ry; p.g.scale.setScalar(m.k || 1); for (const o of p.g.children) o.visible = !m.bare || o === p.q; p.led.color.set(0xff2010); paint(p, 0); return p;
}
function paint(p, dt, use) { drawPuzzle(p.x, p.s, dt, use ? 1 : 0, keys, p.win); p.t.needsUpdate = true; }
function solved(p) { p.ok = true; if (!p.s.done) { p.s.done = true; p.s.dt = 3; } p.led.color.set(0x20ff50); paint(p, 0); }
function layPlan(seed) {
  const P = S.plan; for (const p of panels) if (p) p.on = false; for (const q of posters) q.visible = false; for (const d of W.doors) d.lks = d.home || d.gate ? [] : P.locks.map((q, i) => (d.a === q || d.b === q ? i : -1)).filter((i) => i >= 0).concat(d.a === 'T' || d.b === 'T' ? 30 : []);
  P.st.forEach((q, i) => { const p = panelAt(i, q.m, q.type, q.seed, q.lv); p.win = ['LLAVE ' + DEL[P.locks[i]], 'Ya puedes abrir esa puerta']; }); panelAt(9, { x: 4.6, z: 42.09, ry: 0 }, 'teclado', 1, 1).win = ['ABIERTO', 'Corre a la puerta']; if (S.hm) for (const [i, type, m, win] of W.H.pz) panelAt(i, m, type, seed + i, 1, { casa: 1 }).win = win;
  { const m = P.ms, lv = P.night; panelAt(20, { x: 23.91, z: P2 + 4.5, ry: -Math.PI / 2 }, m.tipo, m.seed, lv + 1).win = ['SÓTANO DESBLOQUEADO', 'Ya puedes bajar']; panelAt(21, m.m21, 'presion', m.seed + 1, lv + 1).win = ['HAY GAS', 'El incinerador se ha encendido']; panelAt(22, m.m22, 'balanza', m.seed + 2, lv + 1).win = ['SEDANTE LISTO', 'Si te coge, te salvará una vez']; layMis(); }
  P.pos.forEach((q, i) => { let o = posters[i]; if (!o) { o = posters[i] = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.79), new THREE.MeshStandardMaterial({ roughness: 0.92, color: 0xc4c4c4 })); o.receiveShadow = true; scene.add(o); } o.visible = true; o.position.set(q.m.x + Math.sin(q.m.ry) * 0.012, 1.58, q.m.z + Math.cos(q.m.ry) * 0.012); o.rotation.set(0, q.m.ry, (i % 3 - 1) * 0.03); face(i); });
}
function face(i) { const q = S.plan.pos[i], o = posters[i], seen = S.pos >> q.n & 1; o.material.map?.dispose(); o.material.map = posterTex(CODE[q.n], q.n, !!seen); o.material.needsUpdate = true; }
function setDoor(d, o, snap) { d.open = o; if (snap) d.ang = o ? 1.75 : 0; }

// ---------- partida
const snapSt = () => ({ seed: S.seed, due: { ...S.due }, t: S.t, T: S.T, taken: [...S.taken], doors: W.doors.map((d) => +d.open), powered: S.powered, lev: S.lev, night: S.night, keys: S.keys, unl: S.unl, sol: S.sol, pos: S.pos, exit: S.exit, hl: S.hl, lives: S.lives, ch: S.ch, ms: S.ms, lift: S.lift.st === 2 ? S.lift.to : S.lift.f, sed: S.sed, rj: W.rejas.reduce((a, g, i) => a | (g.c ? 1 << i : 0), 0), hm: S.hm && S.hm.s < PT ? S.hm : null });
let saveT = 0; const GUARDA = 8;
function guardar(dt) { if (!S.host || S.ps.size > 1 || S.net || S.mode !== 'play' || (saveT -= dt) > 0 || L.cin || !up(S.me) || L.scare > 0 || (S.lift.st > 0 && S.lift.st < 4)) return; saveT = 4; store.set('partida', { v: GUARDA, ...snapSt(), x: r2(S.me.x), z: r2(S.me.z), yaw: r2(L.yaw) }); }
function continuar() { const q = store.get('partida', null); if (q?.v !== GUARDA) return; begin(q.seed, q, false, q.night); L.cin = null; U0(); L.yaw = q.yaw || 0; S.me.x = q.x; S.me.z = q.z; W.slide(S.me, 0.27); say(S.hm ? 'TU CASA' : 'NOCHE ' + S.night, 'Sigues donde lo dejaste.'); hud(); }
const U0 = () => { L.cdark = 0; fin.uniforms.lid.value = 0; };
function verCont() { const q = store.get('partida', null), ok = q?.v === GUARDA; $('cont').hidden = !ok; if (ok) $('contS').textContent = q.hm ? `en casa · tarea ${q.hm.s + 1}` : `noche ${q.night} · ${q.ch > 3 ? 'la salida' : q.ch > 2 ? 'sótano' : q.ch > 1 ? 'planta 2' : q.taken.filter((i) => i < NF).length + ' fusibles'}`; }
function begin(seed, st, intro, night = 1) {
  if (AR?.on) AR.cierra(true); // si te estabas vistiendo, empiezas con lo que llevas
  agFuera(); S.mon.ag = null; S.due = { ...st?.due }; snd.stopSiren(); document.body.classList.remove('scare', 'pz'); S.mode = 'play'; S.sinM = false; L.pisa = null; S.t = st?.t || 0; S.T = st?.T || 0; limpiaSangre(); saveT = 6; S.seed = seed; S.night = night; S.taken = new Set(); S.fuses = 0; $('hoja').hidden = true; $('mapa').hidden = true; S.powered = false; S.lev = 0; S.chased = 0; S.stats = { t: 0 }; S.keys = st?.keys || 0; S.unl = st?.unl || 0; S.sol = st?.sol || 0; S.pos = st?.pos || 0; S.exit = !!st?.exit; S.lives = st?.lives ?? (night > 2 ? 1 : 2); S.agT = 0; S.ch = st?.ch || 1; S.ms = st?.ms || null; S.lento = 0; S.cj = 8; S.sed = st?.sed || 0; S.lift = { f: st?.lift || 0, to: st?.lift || 0, st: S.ch > 1 ? 0 : 4, t: 0 }; S.hm = st ? st.hm || null : intro ? { s: 0, b: 0, w: 0 } : null; intro = !!S.hm; S.hl = st?.hl ?? [...'fbkcdoae'].reduce((a, q) => a | 1 << LUZ.indexOf(q), 0);
  { const R = rng(seed ^ 0x5a5a), rj = st?.rj; W.rejas.forEach((g, i) => { g.c = rj !== undefined ? !!(rj >> i & 1) : R() < 0.22; g.k = g.c ? 0.9999 : 0.0001; g.rt = -1; g.tor = g.tm = g.rap = 0; }); W.setRejas(); }
  S.plan = makePlan(seed, night); L.pz = null; layPlan(seed); syncLocks(); placeItems(seed); for (let i = 0; i < 6; i++) if (S.sol >> i & 1) solved(panels[i]);
  if (st) { st.taken.forEach((i) => { S.taken.add(i); S.items[i].m.visible = false; if (S.items[i].k === 'fuse') S.fuses++; }); st.doors.forEach((o, i) => setDoor(W.doors[i], !!o && !W.doors[i].locked, true)); S.lev = st.lev || 0; if (st.powered) power(true); if (S.exit) solved(panels[9]); } misShow(); liftPuertas(true);
  misManos(); for (const p of S.ps.values()) { Object.assign(p, { x: SPAWN[p.ci][0], z: SPAWN[p.ci][1], tx: SPAWN[p.ci][0], tz: SPAWN[p.ci][1], hid: -1, down: false, dead: false, esc: false, bleed: 0, aware: 0, noise: 0, yaw: 0 }); figure(p); }
  Object.assign(L, { yaw: 0, pitch: 0, st: 1, fl: false, cr: false, fx: 0, fz: 0, eye: 1.65, scare: 0, liftS: 0, t0: 0.5, hallu: 28, spec: 0, tired: false, fear: 0, sp: 0, hold: 0, bk: null, bkT: 14, in: null, cin: null, write: null, cdark: 0, zx: false, ds: null, dsT: 0, pul: null, rjh: 0, rch: 0, keyT: 0, pzn: 0, idle: 0 }); for (let i = 0; i < 3; i++) W.levers[i].a = S.lev >> i & 1 ? 1 : 0; W.sheet.material.map = null; W.sheet.material.needsUpdate = true;
  S.mon = { x: MSPAWN.x, z: MSPAWN.z, tx: MSPAWN.x, tz: MSPAWN.z, r: 0, tr: 0, st: 5, sp: 0, path: [], wait: 0, calm: 0 }; ghost.visible = false; ghost.rotation.z = 0; W.exitSign.material.color.set(0x221111); W.exitDoor.children.forEach((c) => (c.visible = true));
  if (intro) { for (const p of S.ps.values()) { const [x, z] = HOMESP[p.ci]; p.x = p.tx = x; p.z = p.tz = z; p.vx = p.vz = undefined; } L.in = { t: 0, k: 0 }; L.yaw = 0.35; homeReset(seed); snd.calm(true); } else wakeUp(2);
  resT = -1.5; ema = 16; show(null); if (intro) setTimeout(() => L.in && S.hm?.s === 0 && say('TU CASA', 'Una noche tranquila. Haz las tareas antes de dormir.'), 600); else if (night > 1) setTimeout(() => say('NOCHE ' + night, 'Los paneles han cambiado. Ella también.'), 900); hud(); lock();
}
function power(quiet) { S.powered = true; W.gate.open = true; if (quiet) W.gate.ang = 1.75; else snd.slam(W.gate); if (!quiet || snd.ready) snd.power(); W.exitSign.material.color.set(0x40ff70); hud(); }
const SPAWN0 = { x: 28.5, z: 41 };
function act(a) { if (S.host) hostAct(S.me.id, a); else S.net.send({ t: 'a', a }); }
function ev(e) { S.net?.all({ t: 'e', e }); onEv(e); }
function hostAct(id, a) {
  if (a.k === 'chat') { const p = S.ps.get(id), t = limpia(a.t); if (p && t && tm - (p.ct ?? -9) > 0.6) { p.ct = tm; ev({ k: 'chat', p: id, t }); } return; }
  if (a?.k === 'look') { const p = S.ps.get(id); if (p) { nuevoLook(p, a.l); S.net?.all({ t: 'ros', ps: rosterOut() }); } return; }
  const p = S.ps.get(id); if (!p || S.mode !== 'play' || !a) return; if (a.k === 'cmd') return manda(p, String(a.c || ''), String(a.n ?? ''));
  if (a.k === 'door' && W.doors[a.i] && !W.doors[a.i].gate && !W.doors[a.i].front && !W.doors[a.i].locked && up(p)) ev({ k: 'door', i: a.i, o: !W.doors[a.i].open, by: id });
  else if (a.k === 'reja' && W.rejas[a.i] && up(p) && rejaLibre(W.rejas[a.i])) { const g = W.rejas[a.i]; ev({ k: 'reja', i: a.i | 0, o: g.c ? 0 : 1, p: id }); noiseAt(g.x, g.z, 12); }
  else if (a.k === 'take' && S.items[a.i] && !S.taken.has(a.i) && up(p)) ev({ k: 'take', i: a.i, p: id });
  else if (a.k === 'lev' && a.i >= 0 && a.i < 3 && S.fuses >= NF && !(S.lev >> a.i & 1) && up(p)) { ev({ k: 'lev', i: a.i | 0, p: id }); if (S.mon.st === 5) wake(); noiseAt(p.x, p.z, 60); if (S.lev === 7) { ev({ k: 'asc' }); const m = S.mon; m.st = 4; m.tm = 15; m.wait = 2.5; m.path = []; let b = W.randomCell(false); for (let i = 0; i < 30; i++) { const q = W.randomCell(false); if (dist(q, SPAWN0) > dist(b, SPAWN0)) b = q; } m.far = b; } }
  else if (a.k === 'hide' && up(p)) { if (a.i >= 0) { if (!W.lockers[a.i] || [...S.ps.values()].some((q) => q.hid === a.i)) return; p.seenHide = S.mon.st === 2 && S.mon.tg === id && S.mon.lost < 0.9; } ev({ k: 'hide', p: id, i: a.i >= 0 ? a.i : -1 }); }
  else if (a.k === 'dar' && up(p)) { const q = S.ps.get(a.p); if (q && q !== p && up(q) && dist(p, q) < 3.5 && llevas(p).length) ev({ k: 'dar', p: id, q: q.id }); }
  else if (a.k === 'libra' && S.mon.ag?.p === id && up(p)) { const m = S.mon, g = grupo(m.z); m.ag = null; m.st = 4; m.tm = 9; m.wait = 3; m.path = []; let b = null; for (let i = 0; i < 20; i++) { const q = g ? W.randomCell(g) : W.randomCell(); if (!b || dist(q, p) > dist(b, p)) b = q; } m.far = b; p.aware = 0; ev({ k: 'libra', p: id }); }
  else if (a.k === 'rev' && up(p)) { const q = S.ps.get(a.p); if (q?.down && !q.dead && dist(p, q) < 3.5) ev({ k: 'rev', p: q.id }); }
  else if (a.k === 'sol' && a.i >= 0 && a.i < S.plan.st.length && !(S.sol >> a.i & 1) && up(p)) ev({ k: 'sol', i: a.i | 0, p: id });
  else if (a.k === 'unl' && ((a.i >= 0 && a.i < S.plan.locks.length) || a.i === 30) && has(a.i) && mio('k' + a.i, id) && !open(a.i) && up(p)) { ev({ k: 'unl', i: a.i | 0, d: a.d | 0, p: id }); noiseAt(p.x, p.z, 7); }
  else if (a.k === 'pos' && a.i >= 0 && a.i < 5 && !(S.pos >> S.plan.pos[a.i].n & 1) && up(p)) ev({ k: 'pos', i: a.i | 0, p: id });
  else if (a.k === 'code' && S.powered && !S.exit) ev({ k: 'code', p: id }); else if (a.k === 'bad') noiseAt(p.x, p.z, a.i === 9 ? 70 : 13);
  else if (a.k === 'luz' && S.hm && a.i >= 0 && a.i < LUZ.length) ev({ k: 'luz', i: a.i | 0, o: S.hl >> a.i & 1 ? 0 : 1, p: id });
  else if (a.k === 'hm' && S.hm) { const u = W.H.use[a.i], b = hb(id); if (u && u.s === S.hm.s && !(b >> u.i & 1) && (b & u.need) === u.need && casaMia(u, id)) { ev({ k: 'hm', i: a.i | 0, p: id }); homeFin(); } }
  else if (a.k === 'puerta' && S.hm?.s === PS.puerta) ev({ k: 'puerta', p: id }); else if (a.k === 'skip' && S.hm && id === S.me.id) ev({ k: 'skip' });
  else if (a.k === 'lift' && up(p) && S.ch > 1 && S.lift.st === 0 && a.i >= 0 && a.i < 3 && a.i !== S.lift.f && (a.i < 2 || S.ch > 2)) ev({ k: 'lift', f: S.lift.f, to: a.i | 0, s: S.powered && !S.lento ? 1 : 0, r: (Math.random() * 1000) | 0 });
  else if (a.k === 'ms' && S.ms && up(p)) { const u = W.F.use[a.i], h = S.ms; if (u && u.s === h.s && !(h.b >> u.i & 1) && (h.b & u.need) === u.need && misMia(u, id)) { ev({ k: 'ms', i: a.i | 0, p: id }); if (u.id === 'valvulas' && u.i < 3) noiseAt(p.x, p.z, 24); if (u.id === 'cajas') noiseAt(p.x, p.z, 16); if (u.id === 'quemar') { const m = S.mon; if (m.st !== 5) { m.st = 4; m.tm = 16; m.wait = 2.5; m.path = []; let b = W.randomCell(grupo(m.z)); for (let i = 0; i < 30; i++) { const q = W.randomCell(grupo(m.z)); if (dist(q, p) > dist(b, p)) b = q; } m.far = b; } } } }
  else if (a.k === 'mal' && S.ms && MIS[S.ms.s] === 'cuna' && up(p)) { ev({ k: 'mal', i: a.i | 0, p: id }); noiseAt(p.x, p.z, 26); }
  else if (a.k === 'esc' && S.powered && S.exit && up(p)) ev({ k: 'esc', p: id });
}
function onEv(e) {
  const p = S.ps.get(e.p), me = S.me;
  if (e.k === 'door') { const d = W.doors[e.i]; d.open = e.o; d.turn = 0.4; e.slam ? snd.slam(d) : snd.creak(d); if (p === me && e.o) doorScare(d, 0.17); }
  else if (e.k === 'bang') snd.bang(W.doors[e.i], e.g);
  else if (e.k === 'reja') { const g = W.rejas[e.i]; g.c = !!e.o; g.tor = e.r ? 1 : 0; g.rap = e.r ? 1 : 0; g.rt = e.r ? S.t + 60 : -1; g.tm = e.r ? 0.5 : 0; W.setRejas(); if (e.r) { snd.rompe(g); snd.shriek({ x: g.x, y: 2, z: g.z }, 0.7); if (dist(g, me) < 12) { L.jolt = 0.4; say('HA ROTO LA REJA', 'Corre'); } } else { snd.reja(g, g.c); if (p === me) L.rch = 0.55; } if (!$('mapa').hidden) drawMap(); }
  else if (e.k === 'rejaG') { const g = W.rejas[e.i], d = dist(g, me); g.tm = 0.38; S.mon.gol = 0.55; snd.golpeReja(g, 0.7 + Math.min(0.5, e.n * 0.05)); if (d < 9) { L.jolt = Math.max(L.jolt || 0, 0.16); L.fear = Math.max(L.fear, 0.7); } if (e.n % 3 === 1) snd.growl({ x: S.mon.x, z: S.mon.z, y: 2 }, 0.9, true); if (e.n === 1 && d < 14) say('ESTÁ EN LA REJA', 'No aguantará mucho'); }
  else if (e.k === 'chat' && p) { if (cfg.chat) { chatLine(p.name, colTxt(p.ci), e.t); burbuja(p, e.t); if (p !== me) snd.beep(880, 0.05, 0.05); else if (S.ps.size === 1) eco(); } }
  else if (e.k === 'take') { const it = S.items[e.i]; S.taken.add(e.i); it.m.visible = false; if (it.k === 'fuse') { S.fuses++; if (S.fuses === NF) say('ACTIVA LAS 3 PALANCAS', 'Una roja, una verde y una naranja'); else say(`FUSIBLE ${S.fuses} DE ${NF}`, p && p !== me ? `Lo ha cogido ${p.name}` : ''); } if (p === me) { L.rch = 0.5; if (it.k === 'note') openNote(it.n); else snd.pick(); } hud(); }
  else if (e.k === 'lev') { S.lev |= 1 << e.i; const n = [0, 1, 2].filter((i) => S.lev >> i & 1).length, q = W.levers[e.i]; if (p === me) snd.lever(); else snd.slam({ x: q.x, z: q.z }); if (n < 3) say('PALANCA ' + ['ROJA', 'VERDE', 'NARANJA'][e.i], `${n} de 3`); hud(); }
  else if (e.k === 'asc') { S.ch = 2; S.ms = { s: 0, b: 0, w: 0 }; S.lives++; S.lift.st = 3; S.lift.t = 0; snd.power2({ x: 22.5, y: 2, z: 2 }); snd.liftDoor({ x: 22.5, y: 1, z: 3 }); say('EL ASCENSOR TIENE CORRIENTE', 'Ganas una vida extra. Sube a la planta 2'); misShow(); hud(); }
  else if (e.k === 'lift') { const q = S.lift; q.f = e.f; q.to = e.to; q.st = 1; q.t = 0; q.s = e.s; q.r = e.r; if (e.s) S.lento = 1; snd.liftDoor({ x: 22.5, y: 1, z: LIFT[q.f].z + 3 }); }
  else if (e.k === 'mi') misPaso(e.s); else if (e.k === 'ms') misEv(e, p);
  else if (e.k === 'mal') { const q = W.F.cunas[e.i - 1]; if (q) snd.baby({ x: q[0], y: 0.8, z: q[1] }); if (p === me) { L.jolt = 0.2; say('ESA NO ES SU CUNA', 'Llora más fuerte. Ella lo ha oído'); } }
  else if (e.k === 'llega') { if (grupo(me.z) === grupo(e.z)) { snd.metal({ x: 22.5, y: 2, z: LIFT[{ 0: 0, 4: 1, 5: 2 }[grupo(e.z)]].z + 2 }); snd.shriek({ x: e.x, y: 2, z: e.z }, 0.55); say('', grupo(e.z) === 5 ? 'Algo ha bajado por el hueco del ascensor.' : 'Algo ha subido por el hueco del ascensor.'); L.fear = Math.max(L.fear, 0.6); } }
  else if (e.k === 'sed' && p) { S.sed = Math.max(0, S.sed - 1); if (p === me) { if (L.pz) closePz(); L.ds = { k: 'cara', t: 0.36, yaw: L.yaw, lock: 1, sed: 1 }; ghost.visible = false; } else say(p.name.toUpperCase() + ' HA USADO EL SEDANTE', 'Tenéis 40 segundos'); hud(); }
  else if (e.k === 'power') { power(); say('SE HA ABIERTO UNA PUERTA', 'CORRE.'); }
  else if (e.k === 'hide' && p) { p.hid = e.i; if (p === me) { const k = W.lockers[e.i >= 0 ? e.i : L.lastLock]; if (e.i >= 0) { L.lastLock = e.i; me.x = k.x; me.z = k.z; L.yaw = k.ry + Math.PI; L.lockYaw = L.yaw; L.pitch = 0; L.wasFl = L.fl; L.fl = false; } else if (k) { me.x = k.fx; me.z = k.fz; L.fl = !!L.wasFl; } L.lockT = 0.4; } if (e.i >= 0 || p !== me) snd.metal({ x: p.x, z: p.z }); }
  else if (e.k === 'agarra' && p) {
    if (p === me) {
      if (L.pz) closePz(); closeNote(); chatOpen(false); $('mapa').hidden = true; L.ds = L.bk = L.pul = L.mano = null; L.rch = L.keyT = 0; ghost.rotation.z = 0; if (p.hid >= 0) { const k = W.lockers[p.hid]; me.x = k.fx; me.z = k.fz; L.fl = !!L.wasFl; } L.fx = L.fz = 0;
      L.cin = { k: 'agarre', t: 0, n: 0, y: L.yaw }; L.cdark = 0; $('say').classList.remove('on'); $('agN').textContent = `0 / ${AG_N}`; $('agB').style.transform = 'scaleX(0)'; $('ag').hidden = false; snd.shriek({ x: me.x, y: 1.6, z: me.z }, 0.8); if (navigator.vibrate) navigator.vibrate([80, 60, 160]);
    } else { S.mon.gol = AG_T + 0.5; snd.shriek({ x: p.x, z: p.z }, 0.6); say('HA AGARRADO A ' + p.name.toUpperCase(), 'Tiene 5 segundos para soltarse'); } p.hid = -1; }
  else if (e.k === 'dar' && p) { const q = S.ps.get(e.q), l = llevas(p); for (const k in S.due) if (S.due[k] === p.id) S.due[k] = e.q; if (p === me || q === me) snd.pick(); if (q === me) say(p.name.toUpperCase() + ' TE HA DADO:', l.join(', ')); else if (p === me) say('SE LO HAS DADO A ' + (q?.name || '').toUpperCase(), l.join(', ')); hud(); }
  else if (e.k === 'libra' && p) { S.mon.gol = 0; snd.shriek({ x: S.mon.x, y: 2, z: S.mon.z }, 0.9); if (p === me) { agFuera(); L.jolt = 0.35; L.st = 1; L.tired = false; say('¡CORRE!', 'Te has soltado. Está aturdida 3 segundos.'); } else say(p.name.toUpperCase() + ' SE HA SOLTADO', 'Ella está aturdida'); hud(); }
  else if (e.k === 'caught' && p) { S.mon.gol = 0; if (p === me) agFuera(); p.hid = -1; p.down = true; p.bleed = 60; sangre(p.x, p.z, 1); if (p === me) { if (L.pz) closePz(); $('mapa').hidden = true; startScare(); } else { snd.shriek({ x: p.x, z: p.z }, 0.9); say(p.name.toUpperCase() + ' HA CAÍDO', 'Tenéis 60 segundos para levantarlo'); } hud(); }
  else if (e.k === 'rev' && p) { p.down = false; if (p === me) { say('EN PIE', 'Muévete'); } hud(); }
  else if (e.k === 'dead' && p) { p.dead = true; p.down = true; sangre(p.x, p.z, 1.35); if (p === me) say('HAS MUERTO', 'Observas a los demás'); else say(p.name.toUpperCase(), 'ya no responde'); hud(); }
  else if (e.k === 'esc' && p) { p.esc = true; snd.slam(EXIT); if (p !== me) say(p.name.toUpperCase(), 'ha salido'); hud(); }
  else if (e.k === 'sol') { S.sol |= 1 << e.i; S.keys |= 1 << e.i; S.due['k' + e.i] = e.p; const q = panels[e.i]; if (L.pz?.p === q && p !== me) closePz(); solved(q); snd.keys(); if (p === me) L.keyT = 3.2; say('LLAVE ' + deLlave(e.i), p && p !== me ? `La tiene ${p.name}: la usa él` : S.ps.size > 1 ? 'La tienes tú' : ''); hud(); }
  else if (e.k === 'unl') { S.unl |= 1 << e.i; const d = W.doors[e.d], me2 = p === me; syncLocks(); snd.unlock(d); if (me2) { L.rch = 0.9; L.keyT = 0.9; } if (d && !d.locked) { d.turn = 0.9; setTimeout(() => { if (S.mode !== 'play') return; d.open = true; d.turn = 0.4; snd.creak(d); if (me2) doorScare(d, 0.45); }, 750); } say(salaDe(e.i), me2 ? 'Abierta' : `La ha abierto ${p?.name || 'alguien'}`); hud(); }
  else if (e.k === 'pos') { const q = S.plan.pos[e.i]; S.pos |= 1 << q.n; face(e.i); if (p === me) { snd.whisper({ x: q.m.x, z: q.m.z, y: 1.6 }); L.jolt = 0.12; } }
  else if (e.k === 'code') { S.exit = true; solved(panels[9]); snd.power(); say('LA SALIDA ESTÁ ABIERTA', 'CORRE.'); hud(); }
  else if (e.k === 'luz') { snd.click(1400); if (LUZ[e.i] === 'i' && !hecho('bombilla', 1)) { if (p === me) say('LA BOMBILLA ESTÁ FUNDIDA', ''); return; } S.hl = e.o ? S.hl | 1 << e.i : S.hl & ~(1 << e.i); }
  else if (e.k === 'hm') homeEv(e, p); else if (e.k === 'hp') homePaso(e.s);
  else if (e.k === 'puerta') { if (S.hm) S.hm.s = PT; if (L.pz) closePz(); L.write = null; $('hoja').hidden = true; closeNote(); if (L.in) { L.cin = { k: 'puerta', t: 0, n: 0, x: me.z > 102 ? 16.5 : me.x, z: me.z > 102 ? 90 : me.z, y: L.yaw }; W.front.open = true; W.front.turn = 0.4; snd.creak(W.front); } hud(); }
  else if (e.k === 'skip') { if (L.pz) closePz(); L.write = null; $('hoja').hidden = true; closeNote(); if (S.hm) wakeUp(1.4); }
  else if (e.k === 'hatch') { for (const [x, z] of [[e.x, e.z], [e.X, e.Z]]) if (below(z) === below(me.z)) { snd.metal({ x, z }); snd.growl({ x, z, y: 1 }, 0.7); } }
  else if (e.k === 'wake') { snd.shriek({ x: S.mon.x, z: S.mon.z }, 0.7); say('', e.m ? 'Algo se ha levantado en la morgue.' : 'Algo se ha despertado.'); }
  else if (e.k === 'spot') { snd.shriek({ x: e.x, z: e.z, y: 2 }, 0.75); if (e.t === me.id) { snd.sting(); L.jolt = 0.4; } }
  else if (e.k === 'otra') { S.lives = e.n; for (const [id, x, z] of e.p) { const q = S.ps.get(id); if (!q) continue; Object.assign(q, { down: false, dead: false, hid: -1, bleed: 0, aware: 0, x, z, tx: x, tz: z }); if (q !== me) continue; L.scare = 0; document.body.classList.remove('scare'); scareL.intensity = 0; ghost.visible = false; me.vx = undefined; L.cin = { k: 'despertar', t: 1.4, n: 0, ag: 1 }; L.cdark = 1; L.yaw = L.pitch = 0; L.cr = false; L.fl = false; L.bk = L.ds = null; L.bkT = 20; L.hallu = 30; } hud(); }
  else if (e.k === 'aviso') { if (!e.p || p === me) sistema(e.t); }
  else if (e.k === 'lleva') { if (L.pz) closePz(); closeNote(); L.ds = L.bk = L.pul = null; ghost.visible = false; if (e.f !== undefined) { S.lift = { f: e.f, to: e.f, st: 0, t: 0 }; liftPuertas(true); } for (const [id, x, z] of e.p) { const q = S.ps.get(id); if (!q) continue; Object.assign(q, { x, z, tx: x, tz: z, hid: -1, vx: undefined, vz: undefined }); if (q === me) { L.fx = L.fz = 0; L.wakeD = 1; L.pisa = null; if (L.cin?.k === 'despertar') { L.cin = null; U0(); } } } hud(); }
  else if (e.k === 'end') finish(e.win, e.late);
}
function finish(win, late) {
  if (S.mode === 'end') return; agFuera(); S.mon.ag = null; if (late && alive(S.me) && L.scare <= 0) startScare(); store.set('partida', null); chatOpen(false);
  S.mode = 'end'; snd.danger(0); snd.stopSiren(); const wait = L.scare > 0 ? L.scare * 1000 + 350 : 700, tm = `${Math.floor(S.t / 60)}:${String(Math.floor(S.t % 60)).padStart(2, '0')}`, ps = [...S.ps.values()];
  setTimeout(() => { if (S.mode !== 'end') return; document.exitPointerLock?.(); $('endT').textContent = win ? (S.me.esc ? 'HAS SALIDO' : 'HAN SALIDO SIN TI') : late ? 'SE ACABÓ EL TIEMPO' : 'ELLA NO DUERME'; if (win) store.set('noche', Math.max(store.get('noche', 0), S.night)); S.next = S.night + (win ? 1 : 0); const rec = store.get('noche', 0); $('endS').textContent = `Noche ${S.night} · ${bits(S.sol)} puzles · ${S.fuses} de ${NF} fusibles · ${tm}${rec ? ` · Récord: noche ${rec}` : ''}`; $('again').textContent = win ? `Siguiente noche (${S.next})` : 'Otra vez'; const l = $('endL'); l.replaceChildren(...ps.map((p) => { const d = document.createElement('div'); d.textContent = `${p.name} — ${p.esc ? 'escapó' : 'se queda en el Pabellón 9'}`; return d; })); $('again').hidden = !S.host; $('endW').hidden = S.host; show('end'); ghost.visible = false; }, wait);
}

// ---------- IA de la criatura (solo en el anfitrión)
const furia = () => (S.powered ? 5 : S.ch > 1 ? 1.5 + S.ch * 0.5 : S.fuses); // cuánto aprieta: sube con los fusibles y se calma un poco al cambiar de planta
function wake() { if (S.sinM) return; const m = S.mon, i = Math.floor(MSPAWN.x / 0.5) + Math.floor(MSPAWN.z / 0.5) * 108, mg = W.nav[i]; let b = { x: MSPAWN.x, z: MSPAWN.z }; if (!mg) { b = W.randomCell(false); const ps = [...S.ps.values()], f = (q) => Math.min(...ps.map((p) => dist(p, q))); for (let k = 0; k < 40; k++) { const q = W.randomCell(false); if (f(q) > f(b)) b = q; } } m.st = 0; m.x = b.x; m.z = b.z; m.path = []; m.wait = 1.5; m.repath = 0; ev({ k: 'wake', m: mg }); }
function noiseAt(x, z, rad) { const m = S.mon; if (m.st === 5 || m.st === 2 || m.st === 4 || grupo(m.z) !== grupo(z)) return; let d = Math.hypot(m.x - x, m.z - z); if (!W.sight(m.x, m.z, x, z)) d *= 1.25; if (below(m.z) !== below(z)) d += 9; if (d < rad) { const j = Math.min(3, d * 0.12); go(1, x + rand(-j, j), z + rand(-j, j)); } }
// rejas: si hay otro camino que no sea mucho más largo da la vuelta; si no, va a por la reja
const rejaLibre = (g) => { if (S.t < g.rt) return false; const cerca = (q) => Math.abs(g.hor ? q.z - g.z : q.x - g.x) < 0.5 && Math.abs(g.hor ? q.x - g.x : q.z - g.z) < 1.6; return g.c || (![...S.ps.values()].some((q) => cerca(q) && !q.dead && !q.esc) && !(S.mon.st !== 5 && cerca(S.mon))); };
const largo = (P, a) => { let s = 0; for (const n of P) { s += n.tp ? 8 : Math.hypot(n.x - a.x, n.z - a.z); a = n; } return s; };
function camino(X, Z) { const m = S.mon, a = W.path(m.x, m.z, X, Z, 1); if (!W.nRejas()) return a; const b = W.path(m.x, m.z, X, Z); return !a.length ? b : m.rd > 0 || largo(a, m) < largo(b, m) + 5 ? a : b; }
function golpeaReja(i) {
  const m = S.mon, g = W.rejas[i]; if (m.rj !== i) { m.rj = i; m.rn = 0; m.rm = 9 + ((Math.random() * 6) | 0) - Math.min(3, S.night - 1); } m.rn++; m.r = g.hor ? (m.z < g.z ? 0 : Math.PI) : (m.x < g.x ? 1 : -1) * Math.PI / 2; m.sp *= 0.2;
  if (m.rn > m.rm) { m.rj = -1; m.wait = 0.45; ev({ k: 'reja', i, o: 0, r: 1 }); return; }
  ev({ k: 'rejaG', i, n: m.rn }); m.wait = m.st === 2 ? rand(0.85, 1.1) : 1.5; if (m.rn === 4) { const t = m.path[m.path.length - 1], q = t ? W.path(m.x, m.z, t.x, t.z, 1) : []; if (q.length) { m.rd = rand(9, 15); m.path = q; m.repath = 0.3; } }
}
function go(st, x, z) { const m = S.mon; m.st = st; m.path = st ? camino(x, z) : W.path(m.x, m.z, x, z, 1); if (!st) { m.enc = m.path.length ? 0 : (m.enc || 0) + 1; if (m.enc > 4) { m.enc = 0; m.path = W.path(m.x, m.z, x, z); } } m.wait = st === 1 ? 0.35 : 0; m.calm = 0; m.lk = -1; }
function patrol() { const m = S.mon, g = grupo(m.z), c = [...S.ps.values()].filter((p) => up(p) && grupo(p.z) === g); let q = g ? W.randomCell(g) : W.randomCell(); if (c.length && Math.random() < (S.night === 1 ? 0.3 : 0.45) + furia() * 0.07) { const p = c[(Math.random() * c.length) | 0]; for (let i = 0; i < 30; i++) { q = W.randomCell(zoneOf(p.z)); const d = dist(q, p); if (d > 4 && d < 13) break; } } go(0, q.x, q.z); }
function hunt(p) { const m = S.mon; if (m.st !== 2) ev({ k: 'spot', x: m.x, z: m.z, t: p.id }); m.st = 2; m.tg = p.id; m.lost = 0; m.repath = 0; m.wait = 0.3; m.lx = p.x; m.lz = p.z; }
// te agarra: 5 segundos para pulsar E diez veces y soltarte; si no, te mata
const AG_N = 10, AG_T = 5;
function grab(p) { if (S.sed > 0) return mata(p); const m = S.mon; m.ag = { p: p.id, t: AG_T + (p === S.me ? 0 : 0.4) }; m.st = 2; m.tg = p.id; m.path = []; m.sp = 0; p.seenHide = false; ev({ k: 'agarra', p: p.id }); }
function agSim(dt) { const m = S.mon, p = S.ps.get(m.ag.p); if (!p || !up(p)) { m.ag = null; m.st = 3; m.n = 2; m.ax = m.x; m.az = m.z; m.lk = -1; m.path = []; m.wait = 0.5; return; } m.ag.t -= dt; m.sp = 0; if (m.ag.t <= 0) { m.ag = null; mata(p); } }
function agFuera() { if (L.cin?.k === 'agarre') { L.cin = null; ghost.visible = false; ghost.rotation.z = 0; scareL.intensity = 0; cam.fov = 74; cam.updateProjectionMatrix(); L.eat = true; } $('ag').hidden = true; }
function agPulsa() { const c = L.cin; if (c.ok || c.t >= AG_T) return; c.n++; c.emp = 1; $('agN').textContent = `${c.n} / ${AG_N}`; $('agB').style.transform = `scaleX(${c.n / AG_N})`; snd.thud({ x: S.me.x, z: S.me.z, y: 1.3 }); if (navigator.vibrate) navigator.vibrate(30); if (c.n >= AG_N) { c.ok = 1; act({ k: 'libra' }); } }
function agStep(dt, U, c) {
  c.emp = Math.max(0, (c.emp || 0) - dt * 7); const q = Math.min(1, c.t / AG_T), k = c.n / AG_N, d = clamp(0.56 - 0.24 * q + 0.16 * k + c.emp * 0.09, 0.3, 0.75); monster.visible = false; flash.intensity = bounce.intensity = 0; cam.fov += (66 - cam.fov) * damp(8, dt); cam.updateProjectionMatrix();
  faceCam(dt, c.y, d, { hunt: 1, reach: 1, mouth: 0.75 + q * 0.5 + Math.sin(c.t * 31) * 0.12, tilt: Math.sin(c.t * 17) * 0.2 + c.emp * 0.25 }, 0.42, 0.012 + 0.022 * q + c.emp * 0.02); U.hit.value = 0.12 + 0.25 * q; $('agT').style.transform = `scaleX(${1 - q})`; if ((c.gr = (c.gr ?? 0) - dt) < 0) { c.gr = 1.15; snd.growl({ x: S.me.x - Math.sin(c.y) * 0.5, z: S.me.z - Math.cos(c.y) * 0.5, y: 1.7 }, 0.9); }
}
function mata(p) { const m = S.mon, g = grupo(m.z), sed = S.sed > 0, azar = () => (g ? W.randomCell(g) : W.randomCell()); ev({ k: sed ? 'sed' : 'caught', p: p.id }); m.st = 4; m.tm = sed ? 40 : 12; m.wait = sed ? 1.4 : SCARE - 0.4; let b = azar(); for (let i = 0; i < 20; i++) { const q = azar(); if (dist(q, p) > dist(b, p)) b = q; } m.far = b; m.path = []; p.seenHide = false; }
function hostSim(dt) {
  const m = S.mon, ps = [...S.ps.values()], NB = Math.min(0.5, (S.night - 1) * 0.09); misHost(dt, ps); if (S.sinM) { if (m.st !== 5) { m.st = 5; m.path = []; } return hostRest(dt, ps); } if (m.ag) { agSim(dt); return hostRest(dt, ps); } if (m.st === 5) { if (S.t > 80 / S.night || S.fuses > 0 || S.unl) wake(); } else {
    cambiaPiso(dt, ps);
    m.wait -= dt; m.rd = Math.max(0, (m.rd || 0) - dt); let sp = 0;
    if (m.st !== 4) for (const p of ps) {
      if (!up(p) || p.hid >= 0 || grupo(p.z) !== grupo(m.z)) { p.aware = 0; continue; } const d = dist(m, p), rg = (p.cr ? 6 : 12) + (p.fl ? 6 : 0) + (S.powered ? 6 : 0), f = (Math.sin(m.r) * (p.x - m.x) + Math.cos(m.r) * (p.z - m.z)) / (d || 1);
      const see = d < rg && (f > 0.3 || d < 2.2) && W.sight(m.x, m.z, p.x, p.z);
      p.aware = clamp(p.aware + (see ? dt * (3.2 - 2.3 * d / rg) * (S.night === 1 ? 0.72 : 1) : -dt * 0.6), 0, 1.2); if (see && m.st === 2 && m.tg === p.id) { m.lost = 0; m.lx = p.x; m.lz = p.z; } if (p.aware > 0.75 && (m.st !== 2 || (m.tg !== p.id && see && d < dist(m, S.ps.get(m.tg) || p) * 0.6))) hunt(p); if (p.noise > 0) noiseAt(p.x, p.z, p.noise);
    }
    if (m.st === 0) { sp = 1.35 + furia() * 0.09 + NB; if (!m.path.length) { if (m.wait < -0.1 && m.idle) { m.idle = false; patrol(); } else if (!m.idle) { m.idle = true; m.wait = rand(1.2, 4); } } }
    else if (m.st === 1) { sp = 2.7; if (!m.path.length) { m.st = 3; m.n = 3 + ((Math.random() * 2) | 0); m.wait = 1.2; m.ax = m.x; m.az = m.z; } }
    else if (m.st === 3) {
      sp = 2; if (m.lk >= 0 && !m.path.length && m.wait <= 0) { const q = ps.find((p) => p.hid === m.lk), k = W.lockers[m.lk]; m.r = Math.atan2(k.x - m.x, k.z - m.z); if (!m.insp) { m.insp = true; m.wait = 2.6; } else { m.insp = false; m.lk = -1; if (q && (q.noise > 0 || Math.random() < 0.3)) { grab(q); return; } } }
      else if (!m.path.length && m.wait <= 0) { if (m.n-- <= 0) { m.st = 0; m.idle = false; } else { const near = W.lockers.map((k, i) => i).filter((i) => Math.hypot(W.lockers[i].fx - m.ax, W.lockers[i].fz - m.az) < 7); if (near.length && Math.random() < 0.4) { m.lk = near[(Math.random() * near.length) | 0]; const k = W.lockers[m.lk]; m.insp = false; m.path = camino(k.fx, k.fz); } else { m.lk = -1; let q; for (let i = 0; i < 40; i++) { q = W.randomCell(zoneOf(m.az)); if (Math.hypot(q.x - m.ax, q.z - m.az) < 7) break; } m.path = W.path(m.x, m.z, q.x, q.z, 1); } m.wait = rand(0.5, 1.6); } }
    } else if (m.st === 2) {
      const p = S.ps.get(m.tg); sp = (S.powered ? 4.4 : 3.75 + furia() * 0.08) + NB * 0.5; m.lost += dt;
      if (!p || !up(p)) { m.st = 3; m.n = 2; m.ax = m.x; m.az = m.z; m.path = []; m.lk = -1; }
      else if (p.hid >= 0) { const k = W.lockers[p.hid]; if (p.seenHide) { m.repath -= dt; if (m.repath <= 0) { m.repath = 0.5; m.path = camino(k.fx, k.fz); } if (Math.hypot(k.fx - m.x, k.fz - m.z) < 0.9 && W.reja(m.x, m.z, k.fx, k.fz) < 0) { grab(p); return; } } else go(1, m.lx, m.lz); }
      else { if (m.lost < 1.1) { m.lx = p.x; m.lz = p.z; } if (m.lost > 3.4 && !m.path.length || m.lost > 7) go(1, m.lx, m.lz); else { m.repath -= dt; if (m.repath <= 0) { m.repath = 0.22; m.path = camino(m.lx, m.lz); if (dist(m, p) < 2.2 && m.lost < 0.3 && W.reja(m.x, m.z, p.x, p.z) < 0) m.path = [{ x: p.x, z: p.z }]; } } if (dist(m, p) < 0.95 && W.sight(m.x, m.z, p.x, p.z) && W.reja(m.x, m.z, p.x, p.z) < 0) { grab(p); return; } }
    } else if (m.st === 4) { sp = 3; m.tm -= dt; if (!m.path.length && m.wait <= 0) { m.path = W.path(m.x, m.z, m.far.x, m.far.z, 1); if (!m.path.length) m.path = W.path(m.x, m.z, m.far.x, m.far.z); } if (m.tm <= 0) { m.st = 0; m.idle = false; m.path = []; } }
    let v = 0; if (m.wait <= 0 && m.path.length) {
      const n = m.path[0]; if (n.tp) { if (!m.tpw) { m.tpw = 1; m.wait = m.st === 2 ? 1.5 : 2.4; ev({ k: 'hatch', x: m.x, z: m.z, X: n.x, Z: n.z }); } else { m.tpw = 0; m.x = n.x; m.z = n.z; m.path.shift(); } m.sp *= 0.8; return hostRest(dt, ps); }
      if (W.nRejas()) { const X = n.x - m.x, Z = n.z - m.z, q = Math.hypot(X, Z) || 1, l = Math.min(q, 0.72) / q, i = W.reja(m.x, m.z, m.x + X * l, m.z + Z * l); if (i >= 0) { golpeaReja(i); return hostRest(dt, ps); } }
      for (const d of W.doors) if (!d.open && !d.gate && !d.home && !d.locked && Math.hypot(d.x - m.x, d.z - m.z) < 1.35) { const a = Math.atan2(n.x - m.x, n.z - m.z), f = Math.sin(a) * (d.x - m.x) + Math.cos(a) * (d.z - m.z); if (f > 0) { const h = m.st === 2, i = W.doors.indexOf(d); if (h && m.bd !== i) { m.bd = i; m.bn = 0; } if (h && m.bn < 3) { m.bn++; ev({ k: 'bang', i, g: 0.7 + m.bn * 0.25 }); m.wait = 0.52; } else { m.bd = -1; ev({ k: 'door', i, o: true, slam: h }); m.wait = h ? 0.12 : 0.9; } } }
      if (m.wait <= 0) { const dx = n.x - m.x, dz = n.z - m.z, d = Math.hypot(dx, dz), s = sp * dt; if (d <= s + 0.02) { m.x = n.x; m.z = n.z; m.path.shift(); } else { m.x += dx / d * s; m.z += dz / d * s; } if (d > 0.01) m.r += wrap(Math.atan2(dx, dz) - m.r) * Math.min(1, dt * (m.st === 2 ? 10 : 5)); v = sp; }
    } m.sp += (v - m.sp) * Math.min(1, dt * 8);
  }
  hostRest(dt, ps);
}
function hostRest(dt, ps) {
  for (const p of ps) if (p.down && !p.dead) { p.bleed -= dt; if (p.bleed <= 0) ev({ k: 'dead', p: p.id }); }
  if (S.agT > 0) { S.agT -= dt; if (S.agT <= 0) { const m = S.mon, used = []; ev({ k: 'otra', n: S.lives - 1, p: ps.filter((p) => !p.esc).map((p) => { let b = null, bs = -1; for (let i = 0; i < 60; i++) { const q = W.randomCell(grupo(p.z) > 3 ? grupo(p.z) : 0), c = Math.floor(q.x / 0.5) + Math.floor(q.z / 0.5) * 108; if (![1, -1, 108, -108, 109, 107, -109, -107].every((o) => W.nav[c + o])) continue; const sc = Math.min(dist(q, m), 30) + Math.min(10, ...used.map((u) => dist(u, q))) * 0.5; if (sc > bs) { bs = sc; b = q; } } b ||= { x: 28.5, z: 38.6 }; used.push(b); return [p.id, r2(b.x), r2(b.z)]; }) }); } return; }
  if (ps.length && !ps.some(up)) { if (S.lives > 0 && !ps.some((p) => p.esc)) S.agT = SCARE + 0.5; else ev({ k: 'end', win: ps.some((p) => p.esc) }); }
}
// si se queda sola en una planta, busca a los jugadores por el hueco del ascensor
function cambiaPiso(dt, ps) {
  const m = S.mon, g = grupo(m.z), v = ps.filter((p) => up(p) && !home(p.z)); if (!v.length || v.some((p) => grupo(p.z) === g)) { m.aw = 0; m.awM = 0; return; } m.awM ||= S.powered ? rand(9, 14) : (S.ms?.w ?? 99) < 5 && S.ms.b === 0 ? rand(45, 62) : rand(24, 40); if ((m.aw = (m.aw || 0) + dt) < m.awM || m.st === 4) return;
  const n = {}; for (const p of v) n[grupo(p.z)] = (n[grupo(p.z)] || 0) + 1; const to = +Object.keys(n).sort((a, b) => n[b] - n[a])[0], q0 = v.filter((p) => grupo(p.z) === to), lejos = (q) => Math.min(...q0.map((p) => dist(p, q) + (W.sight(p.x, p.z, q.x, q.z) ? -12 : 0))); let b = W.randomCell(to); for (let i = 0; i < 40; i++) { const q = W.randomCell(to); if (lejos(q) > lejos(b)) b = q; }
  Object.assign(m, { x: b.x, z: b.z, st: 0, path: [], wait: 1.2, idle: true, aw: 0, awM: 0, lk: -1, tpw: 0, calm: 0 }); ev({ k: 'llega', x: r2(b.x), z: r2(b.z) });
}
let snapT = 0;
const r2 = (v) => Math.round(v * 100) / 100;
function netTick(dt) {
  if (!S.net) return; snapT -= dt; if (snapT > 0) return; snapT = 0.066; const me = S.me;
  if (S.host) { if (S.mode === 'play') S.net.all({ t: 's', T: r2(S.t), C: r2(S.T), p: [...S.ps.values()].map((p) => [p.id, r2(p.x), r2(p.z), r2(p.yaw), r2(p.pitch), +p.fl, p.cr, r2(p.bleed), r2(p.sp)]), m: [r2(S.mon.x), r2(S.mon.z), r2(S.mon.r), S.mon.st, r2(S.mon.sp)] }); }
  else S.net.send({ t: 'p', x: r2(me.x), z: r2(me.z), y: r2(L.yaw), q: r2(L.pitch), f: +me.fl, c: +L.cr, n: r2(L.noise), s: r2(L.sp) });
}
const num = (v, a, b) => (Number.isFinite(v) ? clamp(v, a, b) : a);
function netMsg(id, d) {
  if (S.host) { const p = S.ps.get(id); if (!p) return; if (d.t === 'p') { p.tx = num(d.x, 0, 54); p.tz = num(d.z, 0, 223); p.x = p.tx; p.z = p.tz; p.ty = num(d.y, -1e4, 1e4); p.pitch = num(d.q, -1.6, 1.6); p.fl = !!d.f; p.cr = d.c ? 1 : 0; p.noise = num(d.n, 0, 16); p.sp = num(d.s, 0, 6); } else if (d.t === 'a') hostAct(id, d.a); return; }
  if (d.t === 'welcome') { S.ps.clear(); roster(d.ps, d.id); if (d.st) begin(d.st.seed, d.st, false, d.st.night); else lobby(); }
  else if (d.t === 'ros') { roster(d.ps); if (S.mode === 'lobby') lobby(); }
  else if (d.t === 'start') begin(d.seed, null, d.intro, d.night);
  else if (d.t === 'e') { if (S.mode === 'play') onEv(d.e); }
  else if (d.t === 's' && S.mode === 'play') { S.t = d.T; S.T = d.C; for (const [i, x, z, y, q, f, c, b, s] of d.p) { const p = S.ps.get(i); if (!p) continue; p.bleed = b; if (p === S.me) continue; p.tx = x; p.tz = z; p.ty = y; p.pitch = q; p.fl = !!f; p.cr = c; p.sp = s; } const m = S.mon; if (m.st === 5 && d.m[3] !== 5) { m.x = d.m[0]; m.z = d.m[1]; } [m.tx, m.tz, m.tr, m.st, m.sp] = d.m; }
}
function roster(list, myId) {
  const ids = new Set(list.map((p) => p.id)); for (const p of [...S.ps.values()]) if (!ids.has(p.id)) { unfigure(p); S.ps.delete(p.id); hushVoice(p.id); }
  for (const q of list) { if (S.ps.has(q.id)) { const p = S.ps.get(q.id), l = limpiaLook(q.l); if (p !== S.me && JSON.stringify(l) !== JSON.stringify(p.look)) nuevoLook(p, l); continue; } const p = newPlayer(q.id, q.name, q.ci, q.l); S.ps.set(q.id, p); if (q.id === myId) S.me = p; else if (S.mode === 'play') { figure(p); say(p.name.toUpperCase(), S.hm ? 'ha llegado a casa' : 'ha entrado en el hospital'); } } S.net.sync([...ids]); hud();
}
const rosterOut = () => [...S.ps.values()].map(({ id, name, ci, look }) => ({ id, name, ci, l: look }));
const hooks = {
  canJoin: () => (S.ps.size >= MAXP ? 'full' : S.mode === 'end' ? 'busy' : true),
  join(id, name, look) { const used = new Set([...S.ps.values()].map((p) => p.ci)), ci = [0, 1, 2, 3].find((i) => !used.has(i)), p = newPlayer(id, name, ci, look); S.ps.set(id, p); if (S.mode === 'play') { figure(p); say(p.name.toUpperCase(), S.hm ? 'ha llegado a casa' : 'ha entrado en el hospital'); } S.net.to(id, { t: 'welcome', id, ps: rosterOut(), st: S.mode === 'play' ? snapSt() : null }); S.net.all({ t: 'ros', ps: rosterOut() }); S.net.sync([...S.ps.keys()]); if (S.mode === 'lobby') lobby(); hud(); },
  leave(id) { const p = S.ps.get(id); if (!p) return; unfigure(p); S.ps.delete(id); hushVoice(id); if (S.mode === 'play') say(p.name.toUpperCase(), 'se ha desconectado'); S.net.all({ t: 'ros', ps: rosterOut() }); if (S.mode === 'lobby') lobby(); else if (S.mode === 'play' && S.hm) homeFin(); hud(); },
  msg: netMsg, lost() { toMenu('Se ha perdido la conexión con el anfitrión.'); },
  voice(id, st) { hushVoice(id); const a = new Audio(); a.srcObject = st; a.muted = true; a.play().catch(() => {}); snd.init(); const src = snd.c.createMediaStreamSource(st), g = snd.c.createGain(), pn = snd.panner({ x: 0, z: 0 }); g.gain.value = 1.8; src.connect(g).connect(pn); pn.connect(snd.m); const w = snd.c.createGain(); w.gain.value = 0.25; pn.connect(w).connect(snd.rev); voices.set(id, { a, src, pn }); },
};
function hushVoice(id) { const v = voices.get(id); if (v) { v.src.disconnect(); v.a.srcObject = null; voices.delete(id); } }

// ---------- interfaz
function show(id) { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; $('hud').hidden = !(id === null || id === 'pause' || id === 'note'); document.body.classList.toggle('play', id === null); }
let sayT; function say(a, b) { $('sayA').textContent = a; $('sayB').textContent = b; $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), 4200); }
// en pantalla sale qué hacer, nunca dónde: hay que buscarlo
const SIN_PISTA = /^(Falta: |Faltan: |Tienes la llave|Tiene que|Espera un poco)|tiene la llave/;
function goalTxt() { const [a, b] = metaTxt(); return [a, SIN_PISTA.test(b) ? b.split(' en: ')[0].replace('. Ábrela', '') : '']; }
function metaTxt() {
  if (L.cin || !S.plan) return ['', '']; if (S.hm) return homeTxt();
  if (S.powered && zoneOf(S.me.z) > 3) return ['VUELVE A LA PLANTA BAJA', 'En el ascensor. ¡Corre!']; if (S.ch > 1 && !S.powered && S.ms) return misTxt();
  if (S.exit) return ['SAL DE AQUÍ', 'La puerta del final está abierta']; if (S.powered) return ['SAL DE AQUÍ', ''];
  if (S.fuses >= NF) return ['ACTIVA LAS 3 PALANCAS', 'Roja: generador · Verde: alcantarillas · Naranja: morgue'];
  const P = S.plan, k = P.locks.findIndex((q, i) => has(i) && !open(i)), n = P.st.findIndex((q, i) => !has(i) && (!P.locks.includes(q.room) || open(P.locks.indexOf(q.room)))), left = P.locks.slice(0, 4).filter((q, i) => open(i) && !S.taken.has(i + 1));
  const kk = P.locks.findIndex((q, i) => has(i) && !open(i) && mio('k' + i)), sub = kk >= 0 ? `Tienes la llave ${DEL[P.locks[kk]].toLowerCase()}` : k >= 0 ? `${deQuien('k' + k)} tiene la llave ${DEL[P.locks[k]].toLowerCase()}` : '';
  return [`CONSIGUE LOS FUSIBLES: ${S.fuses} DE ${NF}`, sub];
}
function hud() {
  if (!S.me) return; const lv = !S.hm && S.fuses >= NF, box = (n, f) => Array.from({ length: n }, (_, i) => { const e = document.createElement('i'); f(e, i); return e; });
  $('fus').replaceChildren(...(S.hm || L.cin || S.powered || S.ch > 1 ? [] : lv ? box(3, (e, i) => { const c = ['#e0301f', '#2fc050', '#f08a1c'][i]; e.className = 'lv'; e.style.borderColor = c; if (S.lev >> i & 1) e.style.background = c; }) : box(NF, (e, i) => { if (i < S.fuses) e.className = 'on'; })));
  const [a, b] = goalTxt(); $('obj').textContent = a; $('objs').textContent = b; document.body.classList.toggle('home', !!(S.hm || L.cin));
  $('vid').textContent = S.hm && S.hm.s < PT ? `Tarea ${S.hm.s + 1} de ${PT}` : S.hm || L.cin ? '' : `Noche ${S.night} · ${S.lives ? (S.lives === 1 ? '1 vida extra' : S.lives + ' vidas extra') : 'última vida'}${S.sed ? ` · ${S.sed} ${S.sed > 1 ? 'sedantes' : 'sedante'}` : ''}`; $('team').replaceChildren(...[...S.ps.values()].filter((p) => p !== S.me).map((p) => { const d = document.createElement('div'); d.textContent = p.name + (p.esc ? ' · fuera' : p.dead ? ' · muerto' : p.down ? ' · CAÍDO' : llevas(p).length ? ' · ' + llevas(p).join(', ') : ''); if (p.down || p.dead) d.className = 'bad'; return d; })); if (!$('mapa').hidden) drawMap(); micVer();
}
// ---------- chat: T abre, Intro envía
const limpia = (s) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120).replace(/(https?:\/\/|www\.)\S*/gi, '···').replace(/\S+@\S+/g, '···').replace(/\S+\.(com|es|net|org|gg|io|me|tv|ly)\b\S*/gi, '···').replace(/(?:\d[\s.-]?){7,}/g, '···'), colTxt = (ci) => ['#8fc7ff', '#ffb27a', '#a5e08a', '#f2a3d0'][ci] || '#d8d2be';
function chatLine(name, color, txt) { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = name; b.style.color = color; d.append(b, ' ' + txt); $('chL').append(d); while ($('chL').children.length > 8) $('chL').firstChild.remove(); setTimeout(() => d.classList.add('old'), 10000); }
function chatOpen(on) { const i = $('chI'); if (!on) { if (!L.chat) return; L.chat = false; i.hidden = true; i.blur(); document.body.classList.remove('chat'); return; } if (S.mode !== 'play' || L.write || L.chat) return; if (!cfg.chat) return say('', 'El chat está apagado en los ajustes.'); L.chat = true; for (const k in keys) keys[k] = false; if (L.note) closeNote(); i.hidden = false; i.value = ''; document.body.classList.add('chat'); i.focus(); }
function chatSend() { const t = limpia($('chI').value); chatOpen(false); if (t[0] === '/') comando(t.slice(1)); else if (t) act({ k: 'chat', t }); }
// ---------- comandos: se escriben en el chat empezando por /
const sistema = (t) => chatLine('Comandos', '#e8c66a', t), sinT = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const AYUDA = ['/saltar: pasa la misión actual', '/nivel 1 a 4: hospital, planta 2, sótano o salida', '/noche 2: empieza esa noche', '/puertas: abre las cerradas con llave', '/mujer: la quita o la devuelve', '/vida: revive a los caídos y da una vida', '/luz: más o menos luz · /correr: sin cansarte', '/ir inicio o /ir nombre de un amigo · /atascado: te saca de donde estés'];
function comando(t) {
  const [c0, ...r] = sinT(t).split(' '), n = r.join(' '), me = S.me; if (S.mode !== 'play' || !me) return; const c = { ayuda: 'ayuda', comandos: 'ayuda', help: 'ayuda', skip: 'saltar', siguiente: 'saltar', level: 'nivel', monstruo: 'mujer', bicho: 'mujer', salir: 'atascado', tp: 'ir' }[c0] || c0;
  if (c === 'ayuda' || !c) return AYUDA.forEach(sistema);
  if (c === 'luz') { LZ.x = LZ.x > 1 ? 1 : 2.4; return sistema(LZ.x > 1 ? 'Más luz' : 'Luz normal'); }
  if (c === 'correr') { L.inf = !L.inf; return sistema(L.inf ? 'Ya no te cansas' : 'Te cansas como antes'); }
  if (c === 'atascado') { if (L.pz) closePz(); L.ds = L.pul = null; saca(me, true); return sistema('Te he sacado'); }
  if (c === 'ir') { if (S.hm) return sistema('En la casa no se puede. Prueba /saltar'); if (!n || n === 'inicio') { saca(me, true, true); return sistema('Estás en recepción'); } const q = [...S.ps.values()].find((p) => p !== me && !p.esc && sinT(p.name).startsWith(n)); if (!q) return sistema('No encuentro a «' + n + '»'); if (q.hid >= 0) { const k = W.lockers[q.hid]; me.x = k.fx; me.z = k.fz; } else { me.x = q.tx ?? q.x; me.z = q.tz ?? q.z; } L.wakeD = 1; L.pisa = null; return sistema('Estás con ' + q.name); }
  if (['saltar', 'nivel', 'noche', 'puertas', 'mujer', 'vida'].includes(c)) return act({ k: 'cmd', c, n }); sistema('No existe /' + c0 + '. Escribe /ayuda');
}
// a un sitio seguro: en la misma planta si se puede
function saca(me, ya, casa) { const z = zoneOf(me.z), [x, y] = S.hm ? (z === 3 ? [30.7, 113.2] : HOMESP[me.ci]) : z === 4 && !casa ? [22.5, P2 + 10.5] : z === 5 && !casa ? [22.5, SO + 10.5] : SPAWN[me.ci]; me.x = x; me.z = y; me.vx = undefined; L.fx = L.fz = 0; L.fy = 0; L.salto = 1; L.wakeD = 1; L.pisa = null; }
// los decide el anfitrión, para que todos vean lo mismo
const nivelDe = () => (S.hm ? 0 : S.powered || S.ch > 3 ? 4 : S.ch > 2 ? 3 : S.ch > 1 ? 2 : 1);
function lleva(z, f) { ev({ k: 'lleva', f, p: [...S.ps.values()].filter((p) => !p.esc).map((p) => [p.id, r2(21.6 + (p.ci % 2) * 1.8), r2(z + (p.ci >> 1) * 1)]) }); if (S.mon.st !== 5) Object.assign(S.mon, { st: 4, tm: 15, wait: 2.5, path: [], far: W.randomCell(grupo(S.mon.z)) }); }
function salta(p) {
  if (S.mon.ag) return 'Ahora no: suéltate primero'; if (S.hm) { ev({ k: 'skip' }); return 'Hospital'; }
  if (S.ch < 2 && !S.powered) {
    if (S.fuses < NF) { S.items.forEach((q, i) => { if (q.k === 'fuse' && !S.taken.has(i)) ev({ k: 'take', i, p: p.id }); }); return 'Ya están los fusibles'; }
    for (const i of [0, 1, 2]) if (!(S.lev >> i & 1)) ev({ k: 'lev', i, p: p.id }); ev({ k: 'asc' }); if (S.mon.st === 5) wake(); return 'El ascensor funciona';
  }
  if (S.powered) { if (!S.exit) { ev({ k: 'code', p: p.id }); return 'La salida está abierta'; } ev({ k: 'lleva', f: S.lift.f, p: [...S.ps.values()].filter((q) => !q.esc).map((q) => [q.id, 6 + q.ci * 0.9, 43.5]) }); return 'Estáis en la puerta de salida'; }
  const h = S.ms, id = MIS[h.s]; if (id === 'sube') { lleva(P2 + 10.5, 1); ev({ k: 'mi', s: h.s }); return 'Planta 2'; } if (id === 'baja') { lleva(SO + 10.5, 2); ev({ k: 'mi', s: h.s }); return 'Sótano'; }
  if (id === 'cuna' && !open(30) && S.plan) { const d = W.doors.findIndex((q) => q.locked && lockOf(q) === 30); ev({ k: 'unl', i: 30, d, p: p.id }); }
  for (let k = 0; k < 9 && S.ms.s === h.s && MIS[S.ms.s] === id; k++) { const i = W.F.use.findIndex((u) => u.s === S.ms.s && !(S.ms.b >> u.i & 1) && (S.ms.b & u.need) === u.need); if (i < 0) { ev({ k: 'mi', s: S.ms.s }); break; } ev({ k: 'ms', i, p: p.id }); } closeNote(); return 'Misión pasada';
}
function manda(p, c, n) {
  if (tm - (p.cmT ?? -9) < 0.7) return; p.cmT = tm; const di = (t) => ev({ k: 'aviso', t: (S.ps.size > 1 ? p.name + ': ' : '') + t }), solo = (t) => ev({ k: 'aviso', p: p.id, t });
  if (c === 'saltar') di(salta(p));
  else if (c === 'nivel') { const q = +({ hospital: 1, sotano: 3, salida: 4 }[n] || n); if (!(q >= 1 && q <= 4)) return solo('Escribe /nivel 1, 2, 3 o 4'); if (nivelDe() >= q && !(q === 4 && !S.exit)) return solo('Ya has pasado por ahí. Para volver a empezar usa /noche ' + S.night); if (S.mon.ag) return solo('Ahora no: suéltate primero');
    const falta = () => nivelDe() < q || (q === 2 && MIS[S.ms?.s] === 'sube') || (q === 3 && MIS[S.ms?.s] === 'baja') || (q === 4 && !S.exit); for (let k = 0; k < 30 && falta(); k++) salta(p); if (q === 4) salta(p); di(['', 'Hospital', 'Planta 2', 'Sótano', 'La salida'][q]); }
  else if (c === 'noche') { const q = Math.round(+n); if (!(q >= 1 && q <= 20)) return solo('Escribe /noche y un número del 1 al 20'); const seed = (Math.random() * 1e9) | 0; S.net?.all({ t: 'start', seed, intro: false, night: q }); begin(seed, null, false, q); }
  else if (c === 'puertas') { if (S.hm) return solo('En la casa no hay puertas con llave'); S.plan.locks.forEach((_, i) => { if (!open(i)) ev({ k: 'unl', i, d: W.doors.findIndex((d) => d.locked && lockOf(d) === i), p: p.id }); }); di('Todas las puertas con llave están abiertas'); }
  else if (c === 'mujer') { if (S.mon.ag) return solo('Ahora no: suéltate primero'); S.sinM = !S.sinM; if (S.sinM) { S.mon.st = 5; S.mon.path = []; } else if (!S.hm) wake(); di(S.sinM ? 'La mujer se ha ido' : 'La mujer ha vuelto'); }
  else if (c === 'vida') { S.agT = 0; ev({ k: 'otra', n: S.lives + 1, p: [...S.ps.values()].filter((q) => q.down && !q.esc).map((q) => [q.id, r2(q.x), r2(q.z)]) }); di('Una vida más'); }
}
function burbuja(p, t) { if (!p.fig) return; if (!p.bub) { p.bub = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); p.bub.scale.set(1.5, 0.5625, 1); p.bub.center.set(0.5, 0); scene.add(p.bub); } p.bub.material.map?.dispose(); p.bub.material.map = bubbleTex(t); p.bub.material.needsUpdate = true; p.bubT = Math.min(9, 4 + t.length * 0.06); }
// si juegas solo, alguien contesta
const MAMA = ['¿Ya has cenado, cariño?', 'Acuérdate de Michi.', 'Hoy llegamos tarde. Un beso.', 'Cinco minutos de tele y a la cama.', 'No abras a nadie, ¿vale?', 'Te quiero mucho.', 'Lávate bien los dientes.'], ECO = ['te oigo', 'no estás solo', 'detrás de ti', 'sigue escribiendo', 'yo también estuve en la cama 9', 'no hagas ruido', 'no corras', 'ya sé dónde estás', 'mira arriba', 'quédate conmigo', 'ella soy yo'];
function eco() { const casa = !!S.hm; setTimeout(() => { if (S.mode !== 'play' || S.ps.size > 1 || !!S.hm !== casa) return; if (casa) { chatLine('Mamá', '#f4a9c0', MAMA[(Math.random() * MAMA.length) | 0]); snd.beep(988, 0.06, 0.06); } else { chatLine('???', '#e0402f', ECO[(Math.random() * ECO.length) | 0]); snd.whisper({ x: S.me.x + Math.sin(L.yaw), z: S.me.z + Math.cos(L.yaw), y: 1.6 }); L.hallu = Math.min(L.hallu, 5); L.jolt = 0.1; } }, rand(2200, 6500)); }
// ---------- sangre: charco que crece, salpicaduras en suelo y paredes, y gotas
const goreM = [], goreG = new THREE.PlaneGeometry(1, 1); let goreN = 0, goreT = null, gotas = null;
function limpiaSangre() { for (const o of goreM) o.visible = false; goreN = 0; if (gotas) gotas.visible = false; $('sangre').classList.remove('on'); }
function mancha(x, y, z, s, ry, grow, wall) {
  goreT ||= [bloodTex(0), bloodTex(0), bloodTex(1), bloodTex(1)]; const i = goreN++ % 80; let o = goreM[i]; if (!o) { o = goreM[i] = new THREE.Mesh(goreG, new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.42, polygonOffset: true, polygonOffsetFactor: -2 - i * 0.1, map: goreT[0] })); o.receiveShadow = true; o.renderOrder = 1; scene.add(o); }
  o.material.map = goreT[(wall ? 2 : 0) + ((Math.random() * 2) | 0)]; o.rotation.order = 'YXZ'; o.position.set(x, y + (wall ? 0 : i * 0.00022), z); if (wall) o.rotation.set(0, ry, 0); else o.rotation.set(-Math.PI / 2, 0, rand(0, 6.28)); o.userData = { s, t: 0, grow }; o.scale.setScalar(grow ? s * 0.15 : s); o.visible = true;
}
function sangre(x, z, k = 1) {
  const y = below(z) ? 0.09 : 0.012; mancha(x, y, z, 2.3 * k, 0, 1); for (let i = 0; i < 9; i++) { const a = rand(0, 6.28), d = rand(0.5, 2.2), X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (W.sight(x, z, X, Z)) mancha(X, y, Z, rand(0.2, 0.85), 0); }
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let d = 0.2; d < 1.9; d += 0.05) if (!W.sight(x, z, x + dx * d, z + dz * d)) { const c = W.cols.find((q) => q.wall && x + dx * (d + 0.04) > q.x0 - 0.05 && x + dx * (d + 0.04) < q.x1 + 0.05 && z + dz * (d + 0.04) > q.z0 - 0.05 && z + dz * (d + 0.04) < q.z1 + 0.05); if (c) mancha(dx > 0 ? c.x0 - 0.014 : dx < 0 ? c.x1 + 0.014 : x + rand(-0.4, 0.4), rand(1.1, 1.5), dz > 0 ? c.z0 - 0.014 : dz < 0 ? c.z1 + 0.014 : z + rand(-0.4, 0.4), rand(1.1, 1.8), Math.atan2(-dx, -dz), 0, 1); break; }
  if (!gotas) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(140 * 3), 3)); gotas = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x5a0305, size: 0.045, transparent: true })); gotas.frustumCulled = false; gotas.userData = { v: new Float32Array(140 * 3), t: 9 }; scene.add(gotas); }
  const p = gotas.geometry.attributes.position.array, v = gotas.userData.v; for (let i = 0; i < 140; i++) { const a = rand(0, 6.28), s = rand(0.4, 3); p.set([x, rand(0.9, 1.5), z], i * 3); v.set([Math.sin(a) * s, rand(0.5, 3.2), Math.cos(a) * s], i * 3); } gotas.userData.t = 0; gotas.visible = true; if (S.me && Math.hypot(S.me.x - x, S.me.z - z) < 3.2) { $('sangre').classList.add('on'); clearTimeout(sangre.h); sangre.h = setTimeout(() => $('sangre').classList.remove('on'), 3500); } if (S.me && dist(S.me, { x, z }) < 14) snd.gore();
}
// salpicadura en la pantalla (solo en los bordes, para no tapar el juego)
function pintaSangre() {
  const c = document.createElement('canvas'), w = (c.width = 1280), h = (c.height = 720), g = c.getContext('2d'); for (let i = 0; i < 46; i++) { const e = i % 4, k = Math.pow(Math.random(), 1.7) * 210, x = e === 0 ? k : e === 1 ? w - k : Math.random() * w, y = e === 2 ? k * 0.8 : e === 3 ? h - k * 0.7 : Math.random() * h, r = rand(12, 92) * (1 - k / 300); g.fillStyle = `rgba(${rand(70, 120) | 0},${rand(0, 6) | 0},${rand(0, 8) | 0},${rand(0.55, 0.92).toFixed(2)})`; blot(g, x, y, r, 0.24, 15); for (let j = 0; j < 9; j++) { const a = rand(0, 6.28), q = r * rand(1.1, 2.6); g.beginPath(); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, rand(1.5, 8), 0, 7); g.fill(); } if (Math.random() < 0.5) { const l = rand(40, 230), q = rand(3, 10); g.fillRect(x, y, q, l); g.beginPath(); g.arc(x + q / 2, y + l, q * 0.85, 0, 7); g.fill(); } }
  $('sangre').style.backgroundImage = `url(${c.toDataURL('image/png')})`;
}
function sangreStep(dt) {
  for (const o of goreM) if (o.visible && o.userData.grow && o.userData.t < 7) { const u = o.userData; u.t += dt; o.scale.setScalar(u.s * (0.15 + 0.85 * (1 - Math.pow(1 - Math.min(1, u.t / 7), 3)))); }
  if (gotas?.visible) { const u = gotas.userData, p = gotas.geometry.attributes.position; u.t += dt; for (let i = 0; i < 140; i++) { if (p.array[i * 3 + 1] < 0.02) continue; u.v[i * 3 + 1] -= 9.8 * dt; for (let k = 0; k < 3; k++) p.array[i * 3 + k] += u.v[i * 3 + k] * dt; } p.needsUpdate = true; if (u.t > 1.6) gotas.visible = false; }
}
// ---------- gritos lejanos de mujer por el hospital
function gritosStep(dt) {
  const me = S.me; if (S.hm || L.in || L.cin || L.scare > 0 || S.mode !== 'play' || home(me.z)) { L.grT = Math.max(L.grT ?? 0, 9); return; } if ((L.grT -= dt) > 0) return; L.grT = rand(26, 62) / (1 + 0.12 * (S.night - 1)); const a = rand(0, 6.28), d = rand(9, 21); const q = { x: me.x + Math.sin(a) * d, z: me.z + Math.cos(a) * d, y: 1.7 }; zoneOf(me.z) === 4 && Math.random() < 0.38 ? snd.baby(q, 0.9) : snd.woman(q); L.fear = Math.max(L.fear, 0.35);
}
// ---------- reloj de la partida
function relojStep() {
  const q = Math.max(0, Math.ceil(LIMITE - S.T)); if (q === L.rel) return; const m = Math.floor(q / 60); if (L.rel && q % 60 === 0 && [60, 30, 10, 5, 1].includes(m)) say(m === 60 ? 'QUEDA 1 HORA' : m === 1 ? 'QUEDA 1 MINUTO' : `QUEDAN ${m} MINUTOS`, S.hm ? '' : 'Date prisa'); L.rel = q; $('rel').textContent = S.mode === 'play' && !S.hm && !L.cin ? `Quedan ${Math.floor(q / 3600)}:${String(m % 60).padStart(2, '0')}:${String(q % 60).padStart(2, '0')}` : ''; $('rel').classList.toggle('bad', q < 600);
}
function openNote(n, k) { snd.paper(); const q = Array.isArray(n) ? n : NOTES[n], c = $('noteC'); c.hidden = k === undefined; if (k !== undefined) foto(c.getContext('2d'), k, c.width, c.height); $('noteT').textContent = q[0]; $('noteB').textContent = q[1]; $('note').hidden = false; L.note = true; }
function closeNote() { if (L.note) { L.note = false; $('note').hidden = true; } }
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const noFull = () => { const m = 'Aquí Claude no deja ampliar. Abre horror.html en Chrome o Edge.'; if (S.mode === 'play') say('SIN PANTALLA COMPLETA', m); else status(m); };
function full(tell) { const e = document.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen, no = () => tell && noFull(); if (fsEl()) return; if (!f || !(document.fullscreenEnabled ?? document.webkitFullscreenEnabled)) return no(); try { f.call(e, { navigationUI: 'hide' })?.catch?.(no); } catch { no(); } }
// ---------- plano: M
const MZ = [[0, 45, 0, 54], [45, 76, 0, 54], [77, 94, 0, 39], [104, 121, 0, 39], [126, 156, 0, 54], [192, 222, 0, 54]];
function drawMap() {
  const c = $('mapa'), g = c.getContext('2d'), z = zoneOf(S.me.z), [z0, z1, x0, x1] = MZ[z], w = 1080, k = w / (x1 - x0), h = Math.round((z1 - z0) * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const X = (x) => (x - x0) * k, Y = (y) => (y - z0) * k, P = S.plan, tx = (s, x, y, z2, col, a = 'center') => { g.font = `600 ${z2}px Bahnschrift,"Arial Narrow",Arial`; g.textAlign = a; g.fillStyle = col; g.fillText(s, x, y); };
  g.fillStyle = '#16140f'; g.fillRect(0, 0, w, h); const cell = (x, y) => MAP[y]?.[x] || '#', lk = (q) => { const i = q === 'T' && z === 4 ? 30 : P.locks.indexOf(q); return i >= 0 && !open(i) ? i : -1; };
  for (let y = z0 / 3 | 0; y < z1 / 3; y++) for (let x = x0 / 3; x < x1 / 3; x++) { const q = cell(x, y); if (q === '#' || q === 'y') continue; g.fillStyle = q === '.' || q === 's' ? '#2c2a22' : lk(q) >= 0 ? '#3a1512' : '#3d3a2f'; g.fillRect(X(x * 3), Y(y * 3), 3 * k + 1, 3 * k + 1); }
  g.strokeStyle = '#a79f86'; g.lineWidth = 3; g.beginPath(); for (let y = (z0 / 3 | 0) - 1; y < z1 / 3; y++) for (let x = x0 / 3 - 1; x < x1 / 3; x++) { const a = cell(x, y); if (a !== cell(x + 1, y) && !(a + cell(x + 1, y)).includes('y')) { g.moveTo(X(x * 3 + 3), Y(y * 3)); g.lineTo(X(x * 3 + 3), Y(y * 3 + 3)); } if (a !== cell(x, y + 1) && !(a + cell(x, y + 1)).includes('y')) { g.moveTo(X(x * 3), Y(y * 3 + 3)); g.lineTo(X(x * 3 + 3), Y(y * 3 + 3)); } } g.stroke();
  for (const d of W.doors) { if (d.z < z0 || d.z > z1) continue; g.fillStyle = d.gate ? (S.powered ? '#5fd07a' : '#c8402c') : d.locked ? '#e0402c' : '#16140f'; const l = (d.locked || d.gate ? 1.5 : 1.3) * k; d.hor ? g.fillRect(X(d.x) - l / 2, Y(d.z) - 4, l, 8) : g.fillRect(X(d.x) - 4, Y(d.z) - l / 2, 8, l); }
  for (const q of W.rejas) { if (q.z < z0 || q.z > z1) continue; const rota = S.t < q.rt, l = 2.9 * k; g.fillStyle = rota ? '#8a3226' : q.c ? '#e8e2cc' : '#5d5849'; if (q.c) { for (let i = 0; i < 6; i++) q.hor ? g.fillRect(X(q.x) - l / 2 + i * l / 5.2, Y(q.z) - 7, 4, 14) : g.fillRect(X(q.x) - 7, Y(q.z) - l / 2 + i * l / 5.2, 14, 4); q.hor ? g.fillRect(X(q.x) - l / 2, Y(q.z) - 1.5, l, 3) : g.fillRect(X(q.x) - 1.5, Y(q.z) - l / 2, 3, l); } else for (const e of [0, 0.86]) q.hor ? g.fillRect(X(q.x) - l / 2 + e * l, Y(q.z) - 5, l * 0.14, 10) : g.fillRect(X(q.x) - 5, Y(q.z) - l / 2 + e * l, 10, l * 0.14); }
  const R = {}; for (let y = z0 / 3 | 0; y < z1 / 3; y++) for (let x = x0 / 3; x < x1 / 3; x++) { const q = cell(x, y); if ('#.sy'.includes(q)) continue; const o = (R[q] ||= [0, 0, 0]); o[0] += x * 3 + 1.5; o[1] += y * 3 + 1.5; o[2]++; } for (const q in R) { const [a, b, n] = R[q], f = Math.min(24, (z > 1 ? 21 : 19)); tx(NAMES[q], X(a / n), Y(b / n), q === 'L' ? 13 : f, lk(q) >= 0 ? '#f0897a' : '#ded6bc'); if (lk(q) >= 0) tx(has(lk(q)) ? 'TIENES LA LLAVE' : 'CERRADO', X(a / n), Y(b / n) + 21, 16, has(lk(q)) ? '#ffd35a' : '#c8564a'); }
  if (z < 2) { P.st.forEach((q, i) => { if (has(i) || lk(q.room) >= 0 || q.m.z < z0 || q.m.z > z1) return; const x = X(q.m.x + Math.sin(q.m.ry) * 0.8), y = Y(q.m.z + Math.cos(q.m.ry) * 0.8); g.fillStyle = '#5ab4ff'; g.fillRect(x - 11, y - 8, 22, 16); tx('PANEL', x, y - 13, 16, '#9ad2ff'); }); for (const [a, b] of PORTS) { const q = z ? b : a; g.strokeStyle = '#8fc07a'; g.lineWidth = 3; g.beginPath(); g.arc(X(q[0]), Y(q[1]), 9, 0, 7); g.stroke(); } if (S.fuses >= NF && !S.powered) W.levers.forEach((q, i) => { if (S.lev >> i & 1 || q.z < z0 || q.z > z1) return; g.fillStyle = ['#ff4a38', '#3fdc66', '#ff9a2c'][i]; g.beginPath(); g.arc(X(q.x), Y(q.z), 10, 0, 7); g.fill(); }); if (!z) tx('SALIDA', X(5.6), Y(43.9), 20, S.exit ? '#7af08a' : '#c8b88a'); }
  if (z > 3) misMapa(z, g, X, Y, tx);
  for (const p of S.ps.values()) { if (zoneOf(p.z) !== z || !alive(p)) continue; const x = X(p.x), y = Y(p.z), a = p === S.me ? L.yaw : p.yaw; g.save(); g.translate(x, y); g.rotate(-a); g.fillStyle = p === S.me ? '#fff6d8' : p.down ? '#ff5a48' : '#8fd0ff'; g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.fill(); g.restore(); if (p !== S.me) tx(p.name, x, y - 20, 17, '#bfe2ff'); }
}
function toggleMap() { $('mapa').hidden = true; } // ya no hay mapa
function lock() { if (!touch && S.mode === 'play') try { $('c').requestPointerLock()?.catch?.(() => {}); } catch {} }
function lobby() { S.mode = 'lobby'; $('code').textContent = S.pub ? 'SALA PÚBLICA' : S.code; $('copy').hidden = S.pub; $('plist').replaceChildren(...Array.from({ length: MAXP }, (_, i) => { const p = [...S.ps.values()][i], d = document.createElement('li'); d.textContent = p ? p.name + (p === S.me ? ' (tú)' : '') : 'vacío'; if (!p) d.className = 'empty'; return d; })); $('start').hidden = !S.host; $('waitHost').hidden = S.host; show('lobby'); }
function toMenu(msg = '') { agFuera(); MIM.corta(); if (AR?.on) AR.cierra(true); L.pz = null; L.ds = null; L.in = L.cin = L.write = L.pul = null; S.hm = null; L.tv = false; $('hoja').hidden = true; closeNote(); $('mapa').hidden = true; $('mk').hidden = true; document.body.classList.remove('pz', 'home'); ghost.rotation.z = 0; S.net?.close(); S.net = null; for (const p of S.ps.values()) unfigure(p); for (const i of [...voices.keys()]) hushVoice(i); S.ps.clear(); S.me = null; S.mode = 'menu'; S.host = true; chatOpen(false); $('chL').replaceChildren(); limpiaSangre(); verCont(); snd.danger(0); snd.stopSiren(); S.powered = false; document.exitPointerLock?.(); status(msg); show('menu'); menuScene(); try { history.replaceState(null, '', location.pathname + location.search); } catch {} }
function status(m, err = true) { $('st').textContent = m; $('st').className = err ? 'err' : ''; }
const ERR = { full: 'La sala está llena.', busy: 'Esa partida está terminando. Prueba en unos segundos.', timeout: 'No hay respuesta. Puede que una red bloquee la conexión directa; prueba con otra wifi o datos móviles.', 'peer-unavailable': 'No existe ninguna sala con ese código.' };
const errMsg = (e) => ERR[e?.type] || ERR[e?.message] || 'No se ha podido conectar con el servidor de salas. Revisa tu conexión.';
const myName = () => { const n = $('name').value.trim().slice(0, 14) || 'Paciente ' + ((Math.random() * 90 + 10) | 0); store.set('name', $('name').value.trim()); return n; };
async function getMic() { if (!cfg.mic) return null; if (S.micS?.getAudioTracks()[0]?.readyState === 'live') return S.micS; try { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); S.micS = s; { micAn = snd.c.createAnalyser(); micAn.fftSize = 512; micBuf = new Float32Array(512); snd.c.createMediaStreamSource(s).connect(micAn); } return s; } catch { status('Sin permiso de micrófono: juegas sin voz.'); return null; } }
// V: enciende y apaga el micro en plena partida (la primera vez pide permiso)
async function micro() {
  if (L.micP) return; if (!S.micS) { L.micP = true; const old = cfg.mic; cfg.mic = true; const s = await getMic(); L.micP = false; if (!s) { cfg.mic = old; return say('SIN MICRÓFONO', 'Dale permiso en el navegador, junto a la dirección de la página'); } store.set('mic', true); $('mic').checked = true; } else for (const t of S.micS.getAudioTracks()) t.enabled = !t.enabled;
  if (S.net && !S.net.mic) { S.net.mic = S.micS; S.net.sync([...S.ps.keys()]); } snd.click(micOn() ? 2200 : 1200); say(micOn() ? 'MICRO ENCENDIDO' : 'MICRO APAGADO', micOn() ? 'Te oyen todos. Ella también' : ''); micVer();
}
const micOn = () => !!S.micS?.getAudioTracks()[0]?.enabled; function micVer() { const e = $('mic2'); e.textContent = micOn() ? 'Micro encendido · V' : S.ps.size > 1 || S.micS ? 'Micro apagado · V para hablar' : ''; e.className = micOn() ? 'on' : ''; }
let busy = false; const guard = (f) => async () => { if (busy) return; busy = true; full(); snd.init(); document.body.classList.add('busy'); try { await f(); } finally { busy = false; document.body.classList.remove('busy'); } };
async function hostRoom(code, pub, name) { const n = new Net(hooks); n.look = miLook(); S.net = n; n.mic = await getMic(); await n.host(code); S.host = true; S.code = code; S.pub = pub; S.ps.clear(); const me = newPlayer(n.id, name, 0, miLook()); S.ps.set(n.id, me); S.me = me; lobby(); }
async function joinRoom(code, name, net) { const n = net || new Net(hooks); n.look = miLook(); S.net = n; S.host = false; S.code = code; if (!n.mic) n.mic = await getMic(); await n.join(code, name); }
const fail = (e) => { S.net?.close(); S.net = null; S.host = true; S.mode = 'menu'; status(errMsg(e)); };
function bind() {
  addEventListener('contextmenu', (e) => { if (!e.target.matches?.('input[type=text]')) e.preventDefault(); });
  $('name').value = store.get('name', ''); const h = location.hash.slice(1).toUpperCase(); if (/^[A-Z0-9]{5}$/.test(h)) { $('jc').value = h; status('Invitación a la sala ' + h + '. Pulsa Entrar.', false); }
  $('chI').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); chatSend(); } else if (e.key === 'Escape') chatOpen(false); }); $('chI').addEventListener('blur', () => chatOpen(false)); for (const e of document.querySelectorAll('.chOn')) { e.checked = cfg.chat; e.onchange = () => { cfg.chat = e.checked; store.set('chat', cfg.chat); document.querySelectorAll('.chOn').forEach((o) => (o.checked = cfg.chat)); if (!cfg.chat) $('chL').replaceChildren(); }; }
  $('cont').onclick = guard(async () => { S.host = true; S.net = null; await getMic(); S.ps.clear(); S.me = newPlayer('solo', myName(), 0, miLook()); S.ps.set('solo', S.me); continuar(); });
  $('solo').onclick = guard(async () => { await primeraVez(); S.host = true; S.net = null; await getMic(); S.ps.clear(); S.me = newPlayer('solo', myName(), 0, miLook()); S.ps.set('solo', S.me); begin((Math.random() * 1e9) | 0, null, !cfg.directo); });
  $('pj').onclick = () => { snd.init(); if (gente && !AR.on) abreArmario({ preguntar: !store.get('look', null) }).then(() => { show('menu'); menuScene(); }); }; $('pj2').onclick = () => { if (gente && !AR.on) abreArmario().then(() => { if (S.mode === 'lobby') lobby(); }); };
  $('create').onclick = guard(async () => { await primeraVez(); status('Creando sala…', false); try { await hostRoom(newCode(), false, myName()); status(''); } catch (e) { fail(e); } });
  $('join').onclick = guard(async () => { const c = $('jc').value.trim().toUpperCase(); if (c.length !== 5) return status('El código tiene 5 letras o números.'); await primeraVez(); status('Entrando…', false); try { S.pub = false; await joinRoom(c, myName()); status(''); } catch (e) { fail(e); } });
  $('jc').onkeydown = (e) => { if (e.key === 'Enter') $('join').click(); };
  $('quick').onclick = guard(async () => { await primeraVez(); const name = myName(); status('Buscando gente…', false); S.pub = true; let hole = 0, net = new Net(hooks); for (let i = 1; i <= 5; i++) { try { await joinRoom('PUBL' + i, name, net); status(''); return; } catch (e) { if (e.type === 'peer-unavailable') { hole ||= i; break; } if (!['full', 'busy', 'timeout', 'closed'].includes(e.message)) return fail(e); } } net.close(); if (!hole) return fail({ message: 'full' }); try { await hostRoom('PUBL' + hole, true, name); status(''); } catch (e) { S.net?.close(); if (e.type !== 'unavailable-id') return fail(e); try { S.pub = true; await joinRoom('PUBL' + hole, name); status(''); } catch (e2) { fail(e2); } } });
  $('copy').onclick = async () => { const u = location.protocol.startsWith('http') ? location.origin + location.pathname + '#' + S.code : S.code; try { await navigator.clipboard.writeText(u); $('copy').textContent = 'Copiado'; } catch { $('copy').textContent = u; } setTimeout(() => ($('copy').textContent = 'Copiar invitación'), 2500); };
  const start = (intro, night = 1) => { if (!S.host) return; full(); const seed = (Math.random() * 1e9) | 0; S.net?.all({ t: 'start', seed, intro, night }); begin(seed, null, intro, night); }; $('start').onclick = () => start(!cfg.directo); $('directo').checked = cfg.directo; $('directo').onchange = (e) => { cfg.directo = e.target.checked; store.set('directo', cfg.directo); }; $('again').onclick = () => start(false, S.next || S.night || 1);
  for (const b of document.querySelectorAll('[data-menu]')) b.onclick = () => toMenu();   document.addEventListener('click', (e) => { if (S.mode !== 'play' && (e.target === $('c') || e.target.classList?.contains('screen'))) full(true); }); for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { if (fsEl() && $('pause').hidden && !document.pointerLockElement) lock(); });
  $('resume').onclick = () => { full(); show(null); lock(); };
  // Esc: en pantalla completa el juego se queda la tecla, así la pausa no saca de la pantalla completa (dejándola pulsada sí sale)
  let escMia = false; for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, async () => { escMia = false; if (!fsEl()) return void navigator.keyboard?.unlock?.(); try { await navigator.keyboard.lock(['Escape', 'KeyW']); escMia = !!fsEl(); } catch {} });
  const pausaTecla = (e) => { if ($('pause').hidden) { e.preventDefault(); if (document.pointerLockElement) document.exitPointerLock(); else if (!touch) { for (const k in keys) keys[k] = false; show('pause'); } } else if (escMia || e.code === 'KeyP') { e.preventDefault(); show(null); lock(); } };
  addEventListener('beforeunload', (e) => { if (S.mode === 'play') { e.preventDefault(); e.returnValue = ''; } });
  for (const [i, k, f] of [['sens', 'sens', () => {}], ['vol', 'vol', (v) => snd.volume(v)]]) for (const e of document.querySelectorAll('.' + i)) { e.value = cfg[k]; e.oninput = () => { cfg[k] = +e.value; store.set(k, cfg[k]); f(cfg[k]); document.querySelectorAll('.' + i).forEach((o) => (o.value = e.value)); }; }
  for (const e of document.querySelectorAll('.qual')) { e.value = cfg.q; e.onchange = () => { cfg.q = +e.value; store.set('gfx', cfg.q); nitidez(cfg.q > 3); resScale = weak ? 0.8 : 1; capT = 0; qNow = cfg.q; lowT = 0; document.querySelectorAll('.qual').forEach((o) => (o.value = e.value)); setupGfx(); }; }
  $('mic').checked = cfg.mic; $('mic').onchange = () => { cfg.mic = $('mic').checked; store.set('mic', cfg.mic); };
  addEventListener('keydown', (e) => { if (S.mode !== 'play' || AR?.on || e.target.tagName === 'INPUT') return; if (e.code === 'Enter' && $('pause').hidden) full(true); if (['Space', 'Tab', 'KeyT'].includes(e.code) || e.ctrlKey && !['KeyR', 'F5'].includes(e.code)) e.preventDefault(); if (e.code === 'Escape' || e.code === 'KeyP' && !L.write) { if (!e.repeat) pausaTecla(e); return; } if (e.key === '/') { e.preventDefault(); if (!e.repeat) down('Barra'); return; } if (!e.repeat) down(e.code); keys[e.code] = true; }); addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && S.mode === 'play' && !touch) { for (const k in keys) keys[k] = false; if (!AR?.on) show('pause'); } else if (document.pointerLockElement && S.mode === 'play') show(null); });
  $('c').addEventListener('webglcontextlost', () => { $('ld').textContent = 'La tarjeta gráfica se ha reiniciado. Pulsa F5: tu partida está guardada.'; show('load'); S.mode = 'load'; });
  const turn = (x, y, k) => { if (MIM.on) return MIM.raton(x, y); if (S.mode !== 'play' || L.scare > 0 || L.cin || L.write || L.pz || L.pul || L.ds?.lock) return; L.yaw -= x * k * cfg.sens; L.pitch = clamp(L.pitch - y * k * cfg.sens, -1.45, 1.45); };
  let drag = false; document.addEventListener('pointerlockerror', () => { if (!L.nolock) { L.nolock = true; say('', 'Arrastra con el ratón para mirar.'); } }); $('c').addEventListener('mousedown', (e) => { if (S.mode !== 'play') return; if (MIM.on) { if (e.button === 2) return MIM.sale(); MIM.ap = 1; drag = true; if (!document.pointerLockElement && !L.nolock) lock(); return; } if (L.pz) { if (e.button === 2) return closePz(); if (!document.pointerLockElement) { pzAbs(e.clientX, e.clientY); if (!L.nolock) lock(); } pzIn('down'); return; } if (L.write) { typeKey(); return; } if (L.note) { closeNote(); lock(); return; } if (!$('mapa').hidden) { toggleMap(false); return; } if (document.pointerLockElement) { if (e.button === 0) { down('KeyE'); if (!L.eat) keys.KeyE = keys.clk = true; } return; } if (e.button === 2) return; drag = true; lock(); });
  addEventListener('mouseup', () => { drag = false; MIM.ap = 0; if (keys.clk) keys.KeyE = keys.clk = false; if (L.pz) pzIn('up'); }); addEventListener('mousemove', (e) => { if (L.pz && S.mode === 'play') { if (document.pointerLockElement) pzRel(e.movementX, e.movementY); else pzAbs(e.clientX, e.clientY); pzIn('move'); return; } if (document.pointerLockElement || drag) turn(e.movementX, e.movementY, 0.0022); });
  if (touch) { document.body.classList.add('touch'); const T = new Map(); $('c').addEventListener('touchstart', (e) => { e.preventDefault(); closeNote(); if (!$('mapa').hidden) toggleMap(false); if (L.pz) { const t = e.changedTouches[0]; pzAbs(t.clientX, t.clientY); pzIn('down'); return; } if (L.write) typeKey(); for (const t of e.changedTouches) T.set(t.identifier, { l: t.clientX < innerWidth * 0.42, x: t.clientX, y: t.clientY, px: t.clientX, py: t.clientY }); }, { passive: false }); $('c').addEventListener('touchmove', (e) => { e.preventDefault(); if (L.pz) { const t = e.changedTouches[0]; pzAbs(t.clientX, t.clientY); pzIn('move'); return; } for (const t of e.changedTouches) { const q = T.get(t.identifier); if (!q) continue; if (MIM.on) { MIM.raton((t.clientX - q.px) * 2.4, (t.clientY - q.py) * 2.4); q.px = t.clientX; q.py = t.clientY; continue; } if (q.l) { joy.x = clamp((t.clientX - q.x) / 55, -1, 1); joy.y = clamp((t.clientY - q.y) / 55, -1, 1); } else turn(t.clientX - q.px, t.clientY - q.py, 0.0052); q.px = t.clientX; q.py = t.clientY; } }, { passive: false }); const end = (e) => { if (L.pz) pzIn('up'); for (const t of e.changedTouches) { if (T.get(t.identifier)?.l) joy.x = joy.y = 0; T.delete(t.identifier); } }; $('c').addEventListener('touchend', end); $('c').addEventListener('touchcancel', end); for (const b of document.querySelectorAll('#tb button')) { b.ontouchstart = (e) => { e.preventDefault(); down(b.dataset.k); keys[b.dataset.k] = true; }; b.ontouchend = (e) => { e.preventDefault(); keys[b.dataset.k] = false; }; } }
}
function down(k) {
  const me = S.me; if (L.cin?.k === 'agarre') { if (k === 'KeyE') { L.eat = true; agPulsa(); } return; } if (k === 'KeyT' && !L.write) return chatOpen(true); if (k === 'Barra' && !L.write && !L.pz) { chatOpen(true); if (L.chat) $('chI').value = '/'; return; } if (k === 'KeyV' && !L.write) return void micro(); if (L.pz) { if (k === 'KeyE') { L.eat = true; closePz(); } else input(L.pz.p.s, 'key', k); return; } if (L.write) { if (k !== 'Escape') typeKey(); return; } if (MIM.on && k === 'KeyE') { L.eat = true; return MIM.sale(); } if (L.cin || L.ds?.lock) return; if (L.note && k === 'KeyE') { closeNote(); L.eat = true; return; } if (k === 'KeyE' && !$('mapa').hidden) toggleMap(false);
  if (!alive(me)) { if (k === 'KeyE' || k === 'Space') L.spec++; return; } if (k === 'KeyC' && up(me)) L.cr = !L.cr;
  if (k === 'KeyE' && me.hid >= 0 && L.lockT <= 0) { L.eat = true; act({ k: 'hide', i: -1 }); }
}
// ---------- paneles: te acercas a la pantalla y usas el cursor
const PZD = 0.83, pzFov = () => 2 * Math.atan(Math.max(0.385, 0.545 / cam.aspect) / PZD), pzK = () => (2 * PZD * Math.tan(pzFov() / 2) * 1000) / innerHeight;
function openPz(i) { const p = panels[i]; if (!p || p.ok || L.pz || L.ds) return; L.pz = { p, i, t: 0, x: S.me.x, z: S.me.z, y: L.yaw, q: L.pitch }; p.s.touch = touch; L.fx = L.fz = 0; L.cr = false; document.body.classList.add('pz'); $('say').classList.remove('on'); snd.click(1200); if (!L.pzTip && !touch) { L.pzTip = 1; } }
function closePz() { const z = L.pz; if (!z) return; pzIn('up'); L.pz = null; document.body.classList.remove('pz'); L.yaw = z.p.m.ry; L.pitch = 0; L.eat = true; paint(z.p, 0); L.lockT = 0.25; }
function pzRel(x, y) { const s = L.pz.p.s, k = pzK() * Math.min(1.6, 0.8 + cfg.sens * 0.3); s.mx = clamp(s.mx + x * k, 0, PW); s.my = clamp(s.my + y * k, 0, PH); }
function pzAbs(x, y) { const s = L.pz.p.s, k = pzK(); s.mx = clamp((x - innerWidth / 2) * k + PW / 2, 0, PW); s.my = clamp((y - innerHeight / 2) * k + PH / 2, 0, PH); }
function pzIn(k) { const s = L.pz?.p.s; if (s && L.pz.t > 0.25) input(s, k, s.mx, s.my); }
const pzSnd = { tick: () => snd.click(2400), ok: () => snd.note(880), bad: () => { snd.buzz(); L.pzn = 0.5; act({ k: 'bad', i: L.pz?.i }); }, slide: () => snd.click(900), whisper: () => snd.whisper({ x: S.me.x + Math.sin(L.yaw), z: S.me.z + Math.cos(L.yaw), y: 1.6 }), valve: () => snd.metal({ x: S.me.x, z: S.me.z }), water: () => snd.pour(null, 0.7), clink: () => snd.click(3100), card: () => snd.paper(), beep: () => snd.beep(), scrub: () => snd.scrub() };
function pzStep(dt) {
  const z = L.pz, s = z.p.s, k = Math.min(1, (z.t += dt * 3.2)), e = k * k * (3 - 2 * k), m = z.p.m, nx = Math.sin(m.ry), nz = Math.cos(m.ry), D = 0.85 * (m.k || 1); if (touch) { keys.KeyA = joy.x < -0.4; keys.KeyD = joy.x > 0.4; keys.KeyW = joy.y < -0.4; keys.KeyS = joy.y > 0.4; }
  S.me.x = z.x + (m.x + nx * D - z.x) * e; S.me.z = z.z + (m.z + nz * D - z.z) * e; L.yaw = z.y + wrap(m.ry - z.y) * e; L.pitch = z.q * (1 - e); z.e = e; paint(z.p, dt, 1); z.p.mat.color.setScalar(z.i >= 10 && z.i < 20 ? 0.42 + e * 0.08 : 0.36 + e * 0.24); while (s.q.length) { const q = s.q.shift(); Array.isArray(q) ? snd.note(q[1]) : pzSnd[q]?.(); }
  if (s.done && !z.sent) { z.sent = 1; z.end = 0; if (z.i >= 10 && z.i < 20) { act({ k: 'hm', i: W.H.use.findIndex((u) => u.pz === z.i) }); snd.good(); } else if (z.i >= 20) act({ k: 'ms', i: W.F.use.findIndex((u) => u.pz === z.i) }); else if (z.i === 9) act({ k: 'code' }); else act({ k: 'sol', i: z.i }); } if (z.sent && (z.end += dt) > 2.1) closePz();
}

// ---------- jugador local
const v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
const LIBRE = { door: 1, lock: 1, unl: 1, reja: 1, lift: 1, port: 1, esc: 1 };
function pick() {
  const me = S.me, fx = -Math.sin(L.yaw) * Math.cos(L.pitch), fy = Math.sin(L.pitch), fz = -Math.cos(L.yaw) * Math.cos(L.pitch), rm = roomAt(me.x, me.z); let best = null, bs = 0.8;
  const t = (x, y, z, o, R = 2.2, bias = 0) => { const dx = x - me.x, dy = y - L.eye, dz = z - me.z, d = Math.hypot(dx, dy, dz); if (d > R) return; if (!L.in && !LIBRE[o.k] && !o.no && !W.alcanza(me.x, me.z, x, z)) return; const s = (dx * fx + dy * fy + dz * fz) / (d || 1) + bias; if (s > bs) { bs = s; best = o; } };
  if (L.in) {
    const h = S.hm, b = hb(me.id), v = (x, y, z, o, R = 2.3, bias = 0) => { const dx = me.x - x, dz = me.z - z, d = Math.hypot(dx, dz) || 1; if (d < R + 0.5 && W.sight(me.x, me.z, x + dx / d * 0.14, z + dz / d * 0.14)) t(x, y, z, o, R, bias); };
    W.H.use.forEach((u, i) => { if (u.s === h.s && !(b >> u.i & 1) && (b & u.need) === u.need && (!u.w || h.w >= u.w)) v(u.x, u.y, u.z, casaMia(u) ? { k: 'hm', i, txt: u.txt, h: u.h } : { txt: 'La comida la tiene ' + deQuien('comida'), no: 1 }, 2.4, 0.09); }); if (h.s === PS.puerta) t(16.5, 1.2, 92.95, { k: 'puerta', i: 0, txt: 'Abrir la puerta', h: 0 }, 2.4, 0.06);
    W.H.sw.forEach(([x, y, z, q]) => v(x, y, z, { k: 'luz', i: q, txt: (S.hl >> q & 1 ? 'Apagar' : 'Encender') + ' la luz', h: 0 }, 2.3)); if (gente && h.s !== PS.dientes) v(14.2, 1.2, 108.4, { k: 'armario', i: 0, txt: 'Abrir el armario', h: 0 }, 2.3); if (cat.visible && h.s !== PS.escondite) v(cat.position.x, 0.25, cat.position.z, { k: 'gato', i: 0, txt: 'Acariciar a Michi', h: 0 }, 2);
    W.doors.forEach((d, i) => { if (d.home && !d.front) t(d.x, 1.15, d.z, { k: 'door', i, txt: d.open ? 'Cerrar' : 'Abrir', h: 0 }, 2); }); return best;
  }
  for (const p of panels) if (p?.on && !p.ok && (p.i !== 9 || S.powered) && p.i < 10) t(p.m.x, 1.45, p.m.z, { k: 'pz', i: p.i, txt: p.i === 9 ? 'Usar el teclado' : 'Usar el panel', h: 0 }, 2.5, 0.04);
  S.items.forEach((it, i) => { if (it.k !== 'bat' && !S.taken.has(i) && it.room === rm) t(it.x, it.y + 0.04, it.z, { k: 'take', i, txt: { fuse: 'Coger fusible', note: 'Leer nota' }[it.k], h: 0 }, 2.3, 0.06); });
  W.doors.forEach((d, i) => { if (d.home || d.gate && d.open || Math.abs(d.z - me.z) > 3 || Math.abs(d.x - me.x) > 3) return; if (d.gate) { t(d.x, 1.2, d.z, { txt: 'Cerrada. Activa las 3 palancas', no: 1 }, 2.4); return; } if (d.locked) { const q = d.lks.find((j) => has(j) && !open(j)); t(d.x, 1.2, d.z, q !== undefined && !mio('k' + q) ? { txt: `La ${q === 30 ? 'tarjeta' : 'llave'} la tiene ${deQuien('k' + q)}`, no: 1 } : q !== undefined ? { k: 'unl', i: q, d: i, txt: q === 30 ? 'Abrir con la tarjeta' : 'Abrir con la llave ' + deLlave(q).toLowerCase(), h: 0.8 } : { k: 'lock', i, txt: lockOf(d) === 30 ? 'Necesitas la tarjeta de la enfermera' : 'Necesitas la llave ' + deLlave(lockOf(d)).toLowerCase(), h: 0 }, 2.3); return; } t(d.x, 1.2, d.z, { k: 'door', i, txt: d.open ? 'Cerrar' : 'Abrir', h: 0 }, 2); }); W.lockers.forEach((d, i) => { if (roomAt(d.fx, d.fz) === rm) t(d.x, 1.3, d.z, { k: 'hide', i, txt: 'Esconderse', h: 0.25 }, 2); });
  W.rejas.forEach((g, i) => { if (Math.abs(g.z - me.z) > 3 || Math.abs(g.x - me.x) > 3) return; const x = g.hor ? clamp(me.x, g.x - 1.1, g.x + 1.1) : g.x, z = g.hor ? g.z : clamp(me.z, g.z - 1.1, g.z + 1.1); t(x, 1.2, z, S.t < g.rt ? { txt: 'La reja está rota', no: 1 } : { k: 'reja', i, txt: g.c ? 'Abrir la reja' : 'Cerrar la reja', h: 0 }, 2.1, -0.03); });
  PORTS.forEach((q, i) => { t(q[0][0], 0.1, q[0][1], S.powered ? { txt: 'La tapa está atascada', no: 1 } : { k: 'port', i, txt: 'Bajar a la alcantarilla', h: 0.7 }, 2.4, 0.08); t(q[1][0], 1.5, q[1][1], { k: 'port', i: i + 10, txt: 'Subir a ' + q[2].toLowerCase(), h: 0.7 }, 2.2); });
  W.levers.forEach((q, i) => { if (!(S.lev >> i & 1)) t(q.x, 1.4, q.z, S.fuses >= NF ? { k: 'lev', i, txt: 'Bajar la palanca ' + ['roja', 'verde', 'naranja'][i], h: 1.2 } : { txt: `Faltan ${NF - S.fuses} fusibles`, no: 1 }, 2.4); }); t(EXIT.x, 1.3, EXIT.z, S.exit ? { k: 'esc', txt: 'SALIR', h: 0.6 } : { txt: S.powered ? 'Cerrada' : 'Sin corriente no abre', no: 1 }, 2.6);
  if (S.ms) misPick(t, rm); liftPick(t); if (!L.rjh && best?.k === 'reja') { L.rjh = 1; if (!store.get('rejas', false)) { store.set('rejas', true); say('REJAS', 'Ciérralas para frenarla: las golpeará hasta romperlas'); } }
  for (const p of S.ps.values()) if (p !== me && p.down && alive(p)) t(p.x, 0.3, p.z, { k: 'rev', p: p.id, txt: 'Levantar a ' + p.name, h: 4 }, 2.8, 0.15); else if (p !== me && up(p) && p.hid < 0) { const l = llevas(me); if (l.length) t(p.x, 1.3, p.z, { k: 'dar', p: p.id, txt: `Dar a ${p.name}: ${l.join(', ')}`, h: 0.6 }, 1.9, -0.12); } return best;
}
function climb(i) { const me = S.me, dn = i < 10, P = PORTS[i % 10], q = P[dn ? 1 : 0]; snd.metal({ x: me.x, z: me.z }); me.x = q[0]; me.z = q[1] + 0.55; W.slide(me, 0.27); L.fx = L.fz = 0; L.wakeD = 1; L.bk = null; ghost.visible = false; for (let k = 0; k < 4; k++) setTimeout(() => snd.foot(null, false, false, dn && k === 3), k * 170); say(dn ? 'ALCANTARILLAS' : P[2], dn ? 'El agua hace ruido a cada paso.' : ''); }
function local(dt) {
  const me = S.me; L.lockT -= dt; if (micAn) { micAn.getFloatTimeDomainData(micBuf); let s = 0; for (const v of micBuf) s += v * v; const r = Math.sqrt(s / 512); micLvl += ((r > 0.025 ? Math.min(15, r * 130) : 0) - micLvl) * 0.3; }
  let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, mz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joy.y; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  const free = !AR?.on && up(me) && me.hid < 0 && L.scare <= 0 && !L.note && !L.cin && !L.write && !L.pz && !L.pul && !L.ds?.lock; if (!free) mx = mz = 0; const moving = l > 0.1 && free; let run = moving && (keys.ShiftLeft || keys.ShiftRight || (touch && joy.y < -0.97)) && !L.tired && mz < 0.3; if (run && L.cr) L.cr = false;
  L.st = L.inf ? 1 : clamp(L.st + (run ? -dt / 6.5 : dt / (moving ? 11 : 7)), 0, 1); if (L.st <= 0) { L.tired = true; } if (L.st > 0.3) L.tired = false;
  const cuesta = home(me.z) && alt(me.x, me.z) !== 0 ? 0.74 : 1, sp = (L.cr ? 1.25 : run ? 4.75 : 2.45) * cuesta, s = Math.sin(L.yaw), c = Math.cos(L.yaw), k = damp(11, dt); L.fx += ((mx * c + mz * s) * sp - L.fx) * k; L.fz += ((-mx * s + mz * c) * sp - L.fz) * k;
  const ox = me.x, oz = me.z; if (me.hid < 0) { const n = Math.max(1, Math.ceil(Math.hypot(L.fx, L.fz) * dt / 0.1)); for (let i = 0; i < n; i++) { me.x += L.fx * dt / n; me.z += L.fz * dt / n; if (up(me)) W.slide(me, 0.27); } const q = roomAt(me.x, me.z); if (!q || q === '#') { if (L.pisa && dist(L.pisa, me) < 3) { me.x = L.pisa.x; me.z = L.pisa.z; } else saca(me); L.fx = L.fz = 0; } else (L.pisa ||= { x: 0, z: 0 }, L.pisa.x = me.x, L.pisa.z = me.z); } let alto = 0; if (home(me.z)) { alto = alt(me.x, me.z); if (me.z < 100 && alto > 1.6) { me.z += PISO2; alto -= 3; } else if (me.z > 100 && alto < -1.6) { me.z -= PISO2; alto += 3; } } if (Math.abs(alto - (L.fy || 0)) > 2.5) { L.fy = alto; L.salto = 1; } L.fy = (L.fy || 0) + (alto - (L.fy || 0)) * damp(18, dt); const oz2 = Math.abs(me.z - oz) > 20 ? me.z - Math.sign(me.z - oz) * PISO2 : me.z, v = dt > 0 ? Math.min(6, Math.hypot(me.x - ox, oz2 - oz) / dt) : 0; L.sp += ((free ? v : 0) - L.sp) * damp(12, dt); L.bob += v * dt * (run ? 1.55 : 1.9); L.foot += v * dt;
  const step = run ? 1.45 : L.cr ? 0.85 : 0.95; if (L.foot > step) { L.foot = 0; if (!L.cr || below(me.z)) snd.foot(null, run, false, below(me.z)); }
  let n = 0; if (free && v > 0.4) n = below(me.z) ? (L.cr ? 2.5 : run ? 16 : 7) : L.cr ? 0 : run ? 13 : 4.2; if (L.hold > 0 && L.act?.k === 'lev') n = 11; if (L.pzn > 0) { L.pzn -= dt; n = Math.max(n, 11); } if (micAn && alive(me)) n = Math.max(n, micLvl > 1.5 ? micLvl : 0); L.noise = n;
  if (L.in) homeStep(dt); if (L.pz) pzStep(dt); if (L.pul) pulStep(dt); if ((me.z > 42 && me.z < 45) !== L.zx) { L.zx = !L.zx; hud(); if (L.zx && S.powered) L.bkT = Math.min(L.bkT, 2.5); } L.rch = Math.max(0, L.rch - dt); L.keyT = Math.max(0, L.keyT - dt); if (!$('mapa').hidden && (L.mpT = (L.mpT || 0) - dt) < 0) { L.mpT = 0.12; drawMap(); }
  const cand = free ? pick() : null; if (!keys.KeyE) { L.eat = false; L.hold = 0; } if (!cand || cand.k !== L.act?.k || cand.i !== L.act?.i) L.hold = 0; L.act = cand;
  if (cand && !cand.no && keys.KeyE && !L.eat) { L.hold += dt;  if (L.hold >= cand.h) { L.eat = true; L.hold = 0; if (cand.k !== 'pz' && cand.k !== 'pos' && cand.k !== 'lift') L.rch = Math.max(L.rch, 0.45);
    if (cand.k === 'port') climb(cand.i); else if (cand.k === 'pz') openPz(cand.i); else if (cand.k === 'lock') { snd.rattle(W.doors[cand.i]); L.jolt = 0.08; say('CERRADO CON LLAVE', cand.txt); } else if (cand.k === 'gato') petCat(); else if (cand.k === 'armario') { L.rch = 0; abreArmario().then(volver); } else if (cand.k === 'lift') pulsa(cand); else if (cand.k === 'hm' && homeLocal(cand.i)) { /* se abre la nota, la hoja o el puzle */ } else if (cand.k === 'ms' && W.F.use[cand.i].pz) openPz(W.F.use[cand.i].pz);
    else if (cand.k === 'esc' && !L.ds && Math.random() < 0.75) { snd.creak(EXIT); L.ds = { k: 'cara', t: 0, yaw: Math.PI / 2, lock: 1, exit: 1 }; ghost.visible = false; } else if (cand.k === 'hide' && Math.random() < 0.08 && doorScare({ x: W.lockers[cand.i].x, z: W.lockers[cand.i].z, lk: 1 }, 1)) { /* estaba dentro */ } else act({ k: cand.k, i: cand.i, p: cand.p, d: cand.d }); } }
  const pr = L.pz ? (touch ? { txt: 'Usar: dejar el panel', no: 1 } : { txt: 'Dejar el panel' }) : me.hid >= 0 ? { txt: 'Salir de la taquilla' } : L.note ? { txt: 'Cerrar nota' } : cand; $('pr').hidden = !pr; if (pr) { $('prT').textContent = pr.txt; $('prK').hidden = !!pr.no || touch; $('prB').style.width = cand?.h && !L.pz ? (L.hold / cand.h) * 100 + '%' : 0; }
  $('stm').style.opacity = L.st < 0.99 ? 1 : 0; $('stmB').style.width = L.st * 100 + '%'; $('down').hidden = !(me.down && !me.dead && L.scare <= 0 && S.ps.size > 1); if (me.down) $('downT').textContent = Math.max(0, Math.ceil(me.bleed));
  me.yaw = L.yaw; me.pitch = L.pitch; me.fl = L.fl && up(me); me.cr = +L.cr; me.noise = L.noise; me.sp = L.sp; if (!S.host && me.down) me.bleed -= dt;
}
function hallucinate(dt) {
  const me = S.me; if (L.cin || L.ds) return; if (L.in || L.pz && !ghost.visible) { ghost.visible = false; return; } if (!up(me)) { ghost.visible = false; L.bk = null; return; } if (L.scare <= 0 && blinkStep(dt)) return;
  if (ghost.visible && L.scare <= 0) { const g = ghost.position, dx = g.x - cam.position.x, dz = g.z - cam.position.z, d = Math.hypot(dx, dz), look = (dx * -Math.sin(L.yaw) + dz * -Math.cos(L.yaw)) / d; ghost.rotation.y = Math.atan2(-dx, -dz); animMonster(ghost, dt, S.t, { mouth: 0.3 }); L.gt += dt; if (look > 0.93 && W.sight(me.x, me.z, g.x, g.z)) L.gl += dt; if (L.gl > 0.55 || d < 4 || L.gt > 14) { if (L.gl > 0.3) { L.blk = 0.45; snd.sting(); snd.whisper({ x: me.x + Math.sin(L.yaw), z: me.z + Math.cos(L.yaw), y: 1.6 }); L.fear = Math.max(L.fear, 0.7); } ghost.visible = false; } }
  if (S.mon.st === 2 || L.scare > 0) return; L.hallu -= dt * (1 + S.fuses * 0.12); if (L.hallu > 0) return; L.hallu = rand(17, 42);
  const beh = { x: me.x + Math.sin(L.yaw) * 1.6 + rand(-1, 1), z: me.z + Math.cos(L.yaw) * 1.6 + rand(-1, 1), y: 1.6 }, far = { x: me.x + rand(-11, 11), z: me.z + rand(-11, 11), y: 1.2 }, r = Math.random();
  if (r < 0.34 && me.hid < 0) { for (let i = 0; i < 160; i++) { const q = W.randomCell(zoneOf(me.z)), d = dist(q, me); if (d < 6.5 || d > 15) continue; const f = ((q.x - me.x) * -Math.sin(L.yaw) + (q.z - me.z) * -Math.cos(L.yaw)) / d; if (f < 0.35 || f > 0.985 || !W.sight(me.x, me.z, q.x, q.z)) continue; ghost.position.set(q.x, 0, q.z); ghost.visible = true; L.gt = L.gl = 0; return; } L.hallu = 5; }
  else if (r < 0.5) snd.whisper(beh); else if (r < 0.62) snd.slam(far); else if (r < 0.72) snd.metal(far); else if (r < 0.8) snd.laugh(far); else if (r < 0.9) { for (let i = 0; i < 5; i++) setTimeout(() => snd.foot({ x: beh.x + Math.sin(L.yaw) * (3 - i * 0.6), z: beh.z + Math.cos(L.yaw) * (3 - i * 0.6), y: 0.1 }, true), i * 330); } else { L.blk = 2.2; snd.spark(beh); }
}

// ---------- ascensor: el anfitrión lo manda y cada pantalla hace el mismo viaje
const CIERRA = 1.5, ABRE = 1.5, VIAJE = 6.5, VLENTO = 12.5, LX = 22.5;
const enCabina = (p, i) => p.x > 21.1 && p.x < 23.9 && p.z > LIFT[i].z && p.z < LIFT[i].z + 2.98;
function liftSim(dt) {
  const q = S.lift, me = S.me; if (S.hm || q.st === 0 || q.st === 4) return; const t0 = q.t; q.t += dt; const D = q.s ? VLENTO : VIAJE, at = (x) => t0 < x && q.t >= x, yo = enCabina(me, q.f), z = LIFT[q.f].z;
  if (q.st === 1 && q.t >= CIERRA) { q.st = 2; q.t = 0; if (yo) snd.liftMotor(q.s ? 3 : D); const m = S.mon; if (S.host && m.st !== 5 && enCabina(m, q.f)) { m.x = LX; m.z = z + 4.5; m.path = []; } }
  else if (q.st === 2) {
    if (q.s && yo) { if (at(3)) { snd.slam({ x: LX, y: 2.6, z: z + 1.5 }); L.jolt = 0.5; } if (at(3.1)) say('', 'Se ha parado.'); for (const k of [4.6, 5.3, 5.8]) if (at(k)) { snd.bang({ x: LX + rand(-0.6, 0.6), y: 2.7, z: z + 1.5 }, 0.9); L.jolt = 0.25; } if (at(6.7) && up(me) && !L.ds && L.scare <= 0) { L.ds = { k: 'techo', t: 0, yaw: L.yaw, lock: 1 }; ghost.visible = false; } if (at(8.4)) snd.liftMotor(D - 8.4); }
    if (at(D / 2)) { if (yo) { me.z += LIFT[q.to].z - z; me.vx = undefined; L.bk = null; if (!L.ds) ghost.visible = false; } q.f = q.to; }
    if (q.t >= D) { q.st = 3; q.t = 0; const p = { x: LX, y: 2.2, z: LIFT[q.f].z + 3 }; snd.ding(p); snd.liftDoor(p); }
  } else if (q.st === 3 && q.t >= ABRE) { q.st = 0; q.t = 0; if (yo) { say(LIFT[q.f].n, ''); if (!q.s) doorScare({ x: LX, z: z + 3, hor: 1, force: ['corre', 'espaldas', 'corre', 'cara'][q.r % 4] }, 0.34); } hud(); }
  liftPuertas();
}
function liftPuertas(ya) { const q = S.lift; let c = ya; for (const l of W.lifts) { l.o = l.i !== q.f ? 0 : q.st === 0 ? 1 : q.st === 1 ? 1 - q.t / CIERRA : q.st === 3 ? q.t / ABRE : 0; const a = l.o > 0.55; if (a !== l.open || ya) { l.open = a; l.locked = !a; c = true; } } if (c) W.setLocks(); }
function liftVer(dt) {
  const q = S.lift, me = S.me, z = zoneOf(cam.position.z); if (S.hm || z === 1 || z === 2 || z === 3) return; for (const l of W.lifts) { const o = clamp(l.o || 0, 0, 1), k = o * o * (3 - 2 * o); if (l.k !== k) { l.k = k; l.hojas.forEach((m, i) => (m.position.x = LX + (i ? 1 : -1) * (0.378 + k * 0.735))); for (const o2 of lampL) if (o2.lamp && Math.hypot(o2.lamp.x - LX, o2.lamp.z - l.z) < 9) o2.shadow.needsUpdate = true; } const on = S.ch > 1, cerca = Math.abs(cam.position.z - l.z) < 9; if (cerca) { const ver = (b, lit, no) => { b.h = Math.max(0, b.h - dt); b.p += ((b.h > 0 ? 1 : 0) - b.p) * damp(b.h > 0 ? 34 : 14, dt); b.c.position.z = 0.0145 - b.p * 0.0075; b.luz.color.setHex(!on ? 0x0b0705 : lit ? 0xffa32e : no ? 0x3a0d06 : 0x3c3524); b.m.emissive?.setHex(on && lit ? 0x3a2206 : 0); }; for (const f of FBOT) ver(l.bt[f], q.st && q.st < 4 ? q.to === f : q.f === f, f === 2 && S.ch < 3); ver(l.call, q.st && q.st < 4 && q.to === l.i, false); } }
  const d = q.st === 2 || q.st === 1 ? Math.sign([0, 1, -1][q.to] - [0, 1, -1][q.f]) : 0, on = S.ch > 1, key = on + '|' + q.f + '|' + d + '|' + (d ? (tm * 3 | 0) % 3 : 0) + '|' + (S.ch > 2); if (key !== L.liftK) {
    L.liftK = key; const g = W.ind.g; g.fillStyle = '#0a0605'; g.fillRect(0, 0, 160, 96); if (on) { g.fillStyle = '#ff5a26'; g.font = '700 74px "Consolas","Courier New",monospace'; g.textAlign = 'center'; g.fillText(LIFT[q.f].c, d ? 58 : 80, 74); if (d) { const y = 48 - d * ((tm * 3 | 0) % 3) * 9 + d * 8; g.beginPath(); g.moveTo(112, y + d * 14); g.lineTo(130, y - d * 14); g.lineTo(148, y + d * 14); g.fill(); } } W.ind.t.needsUpdate = true;
  }
  // luz de la cabina y traqueteo
  let v = 1; if (q.st === 2) { v = Math.sin(tm * 41) * Math.sin(tm * 13) > 0.72 ? 0.25 : 0.9; if (q.s && q.t > 3 && q.t < 8.4) v = q.t > 6.6 ? 0 : Math.random() < 0.12 ? 0.5 : 0.03; if (enCabina(me, q.f) && !L.cin) { const m = q.s && q.t > 3 && q.t < 8.4 ? 0 : 1; cam.position.y += Math.sin(tm * 47) * 0.0025 * m; cam.position.x += Math.sin(tm * 31) * 0.0018 * m; if (q.s && q.t > 3) L.fear = Math.max(L.fear, 0.5); } } L.liftV = v;
}
function liftPick(t) {
  const me = S.me, q = S.lift; LIFT.forEach((l, i) => {
    if (Math.abs(me.z - l.z) > 9 || Math.abs(me.x - LX) > 5) return; if (me.z < l.z + 2.95) { if (q.st) return; if (q.f !== i) return t(23.6, 1.32, l.z + 2.12, { k: 'lift', i, l: i, b: i, txt: 'Llamar al ascensor', h: 0 }, 2.6, 0.06); [1, 0, 2].forEach((f, k) => { if (f !== i) t(23.6, 1.5 - k * 0.18, l.z + 2.12, f === 2 && S.ch < 3 ? { txt: 'Sótano: bloqueado', no: 1 } : { k: 'lift', i: f, l: i, b: f, txt: 'Pulsar ' + LIFT[f].c + ': ' + ['planta baja', 'planta 2', 'sótano'][f], h: 0 }, 2.5, 0.06); }); return; }
    const o = S.ch < 2 ? { txt: 'Ascensor sin corriente', no: 1 } : q.st ? { txt: 'El ascensor está en marcha', no: 1 } : q.f !== i ? { k: 'lift', i, l: i, b: -1, txt: 'Llamar al ascensor', h: 0 } : null; if (o) { t(23.6, 1.17, l.z + 3.12, o, 2.4, 0.05); t(LX, 1.3, l.z + 3.05, o, 2.4, 0.02); }
  });
}
// pulsar un botón de verdad: te acercas, estiras el dedo, el botón se hunde y se enciende
function pulsa(c) { const l = W.lifts[c.l], q = c.b < 0, x = q ? LX + 1.1 : LX + 1.103, y = q ? 1.17 : 1.32 + 0.18 - FBOT.indexOf(c.b) * 0.18, z = q ? l.z + 0.142 : l.z - 0.88, me = S.me; L.pul = { t: 0, c, x, y, z, b: q ? l.call : l.bt[c.b], x0: me.x, z0: me.z, a0: L.yaw, p0: L.pitch, X: q ? x - 0.1 : x - 0.62, Z: q ? z + 0.62 : z - 0.02, a: q ? 0.13 : -Math.PI / 2 + 0.17 }; L.fx = L.fz = 0; }
function pulStep(dt) {
  const u = L.pul, me = S.me, t0 = u.t; u.t += dt; const k = sm(0, 0.42, u.t); me.x = u.x0 + (u.X - u.x0) * k; me.z = u.z0 + (u.Z - u.z0) * k; L.yaw = u.a0 + wrap(u.a - u.a0) * k; L.pitch = u.p0 + (Math.atan2(u.y - L.eye, 0.66) * 0.72 - u.p0) * k;
  if (t0 < 0.5 && u.t >= 0.5) { u.b.h = 0.2; snd.boton({ x: u.x, y: u.y, z: u.z }); act({ k: 'lift', i: u.c.i }); } if (u.t > 0.86 || !up(me) || L.scare > 0) L.pul = null;
}
// ---------- misiones de la planta 2 y del sótano
const MI = Object.fromEntries(MIS.map((k, i) => [k, i])); let MFULL = null, pizN = -1;
const mhecho = (id, i) => { const h = S.ms; return !!h && (h.s > MI[id] || (h.s === MI[id] && !!(h.b >> i & 1))); };
const misToca = (pz) => { const h = S.ms, u = W.F.use.find((e) => e.pz === pz); return !!h && h.s === u.s && (h.b & u.need) === u.need; };
const faltan = (id, n) => 'Faltan en: ' + [...new Set(W.F.use.filter((u) => u.id === id && u.i < n && !(S.ms.b >> u.i & 1)).map((u) => (NAMES[roomAt(u.x, u.z)] || '').toLowerCase()))].join(', ');
// menos cosas que buscar en cada planta
const MENOS = { muneca: 3, cajas: 2, valvulas: 2, fotos: 2 };
const MTXT = {
  sube: () => ['COGE EL ASCENSOR A LA PLANTA 2', 'Al fondo del pasillo, entre el quirófano y el archivo'], tarjeta: () => { const a = roomAt(W.F.uT.x, W.F.uT.z), _ = 0; return ['BUSCA LA TARJETA DE LA ENFERMERA', `Está en: ${NAMES[a].toLowerCase()}`]; },
  muneca: (b, n) => [`MONTA LA MUÑECA DE CLARA: ${n(31)} DE 3`, faltan('muneca', 3)], cuna: () => (!mio(open(30) ? 'muneca' : 'k30') ? [`${deQuien(open(30) ? 'muneca' : 'k30').toUpperCase()} TIENE LA ${open(30) ? 'MUÑECA' : 'TARJETA'}`, open(30) ? 'Tiene que acostarla en su cuna' : 'Tiene que abrir el nido'] : open(30) ? ['ACUESTA A LA MUÑECA EN SU CUNA', 'El número está en la pizarra de la escuela'] : ['ABRE EL NIDO', 'Con la tarjeta de la enfermera, en el primer pasillo']),
  cajas: (b, n) => [`PARA LAS CAJAS DE MÚSICA: ${n(15)} DE 2`, faltan('cajas', 2) + '. Sigue la música'], panel: () => ['DESBLOQUEA EL SÓTANO', 'Resuelve el panel que hay junto al ascensor'], baja: () => ['BAJA AL SÓTANO', 'En el ascensor'],
  valvulas: (b, n) => (n(7) < 2 ? [`ABRE LAS VÁLVULAS ROJAS: ${n(7)} DE 2`, faltan('valvulas', 2)] : ['REGULA LA PRESIÓN DEL GAS', 'En el panel de calderas']), frascos: (b, n) => (n(7) < 3 ? [`BUSCA LOS FRASCOS: ${n(7)} DE 3`, faltan('frascos', 3)] : ['MEZCLA EL SEDANTE', 'En el panel del laboratorio']),
  fotos: (b, n) => [`BUSCA LAS FOTOS DE CLARA: ${n(15)} DE 2`, faltan('fotos', 2)], quemar: () => !mio('fotos') ? [`${deQuien('fotos').toUpperCase()} TIENE LAS FOTOS`, 'Tiene que quemarlas en el incinerador'] : ['QUEMA LAS FOTOS', 'En el horno del incinerador'], salir: () => ['SAL DEL HOSPITAL', ''],
}, MBIEN = { sube: 'PLANTA 2', tarjeta: 'TIENES LA TARJETA', muneca: 'MUÑECA MONTADA', cuna: 'YA DUERME', cajas: 'SILENCIO', panel: 'SÓTANO DESBLOQUEADO · VIDA EXTRA', baja: 'SÓTANO', valvulas: 'EL HORNO TIENE GAS', frascos: 'TIENES UN SEDANTE', fotos: 'TIENES TODAS LAS FOTOS' };
function misTxt() { const h = S.ms, id = MIS[h.s], z = PISO[h.s], t = MTXT[id](h.b, (m) => bits(h.b & m)); if (z > 3 && zoneOf(S.me.z) !== z && id !== 'sube' && id !== 'baja') return [t[0], `Coge el ascensor ${z === 4 ? 'a la planta 2' : 'al sótano'}`]; return t; }
function layMis() { // reparte las cosas según la semilla
  const F = W.F, q = S.plan.ms, R = rng(q.seed), pon = (u, g, s, dy = 0.004) => { u.x = s.x; u.y = s.y + 0.05; u.z = s.z; g.position.set(s.x, s.y + dy, s.z); g.rotation.y = R() * 6; };
  for (const u of F.use) if (!u.pz && u.i >= (MENOS[u.id] ?? 9)) u.s = -1; F.uP.need = 3; F.valv[2].g.visible = false; F.valv[2].g.userData.off = 1;
  MFULL ||= MIS.map((_, s) => F.use.filter((u) => u.s === s).reduce((a, u) => a | 1 << u.i, 0)); pon(F.uT, F.tarjeta, q.tarjeta); q.muneca.forEach((s, i) => pon(F.uM[i], F.pieza[i], s)); q.frascos.forEach((s, i) => pon(F.frascos[i].u, F.frascos[i].g, s)); q.fotos.forEach((s, i) => pon(F.fotos[i].u, F.fotos[i].g, s, 0.012));
  F.cajas.forEach((k, i) => { const s = q.cajas[i]; pon(k.u, k.g, s); k.b.position.set(s.x, s.y + 0.095, s.z); k.t = i * 0.21; k.n = i * 4; }); const [x, z] = F.cunas[q.cuna - 1]; F.uC.x = x; F.uC.z = z; F.muneca.position.set(x, 0.56, z + 0.06); F.muneca.rotation.y = 0;
  for (const [u, m] of [[F.uP, q.m21], [F.uB, q.m22]]) { u.x = m.x + Math.sin(m.ry) * 0.06; u.z = m.z + Math.cos(m.ry) * 0.06; }
}
function misShow() {
  const h = S.ms; for (const e of W.F.v) { if (e.h && e.h[1] >= (MENOS[e.h[0]] ?? 9) || W.F.cajas.some((k, i) => i >= MENOS.cajas && (k.g === e.o || k.b === e.o))) { vis(e.o, false); continue; } let v = (!e.d || mhecho(...e.d)) && (!e.h || !mhecho(...e.h)); if (v && !e.d && e.h && (!h || h.s < MI[e.h[0]])) v = false; vis(e.o, v); } W.F.valv.forEach((v, i) => { v.a = mhecho('valvulas', i) ? 9.4 : 0; });
  for (const u of W.F.use) if (u.pz && mhecho(u.id, u.i) && panels[u.pz]?.on && !panels[u.pz].ok) solved(panels[u.pz]); const n = h && h.s >= MI.cuna ? S.plan.ms.cuna : 0; if (n !== pizN) { pizN = n; pizarra(W.F.board, n); }
}
function misPick(t, rm) {
  const h = S.ms, z = zoneOf(S.me.z); if (z < 4) return; W.F.use.forEach((u, i) => { if (u.s !== h.s || h.b >> u.i & 1 || (h.b & u.need) !== u.need || zoneOf(u.z) !== z || (!u.pz && roomAt(u.x, u.z) !== rm)) return; t(u.x, u.y, u.z, misMia(u) ? { k: 'ms', i, txt: u.txt, h: u.h } : { txt: 'Lo tiene ' + deQuien(COSA[u.id]), no: 1 }, 2.5, u.pz ? 0.04 : 0.08); });
  if (MIS[h.s] === 'cuna' && rm === 'T' && mio('muneca')) W.F.cunas.forEach(([x, z2], i) => { if (i + 1 !== S.plan.ms.cuna) t(x, 0.75, z2, { k: 'mal', i: i + 1, txt: 'Acostar a la muñeca', h: 1.2 }, 2.5, 0.08); });
}
function misEv(e, p) {
  const h = S.ms, u = W.F.use[e.i], me = p === S.me; if (!h || !u || u.s !== h.s) return; const at = { x: u.x, y: u.y, z: u.z }, quien = p && !me ? p.name : ''; h.b |= 1 << u.i; h.w = 0; if (!me && u.pz && L.pz?.i === u.pz) closePz(); if (me) L.rch = 0.5; const n = bits(h.b), fin = h.b === MFULL[h.s];
  if (p) { if (u.id === 'tarjeta') S.due.k30 = p.id; else if (!u.pz && (u.id === 'muneca' || u.id === 'fotos' || u.id === 'frascos')) S.due[u.id] = p.id; } if (u.id === 'tarjeta') S.keys |= 1 << 30; if (['tarjeta', 'muneca', 'frascos'].includes(u.id) && !u.pz) me ? snd.pick() : 0; if (u.id === 'muneca' && !fin) { say(`MUÑECA: ${n} DE 3`, quien ? `La pieza la ha encontrado ${quien}` : PIEZAS[u.i][0].toUpperCase() + PIEZAS[u.i].slice(1)); if (me) setTimeout(() => S.mode === 'play' && snd.laugh({ x: S.me.x + rand(-4, 4), y: 1.2, z: S.me.z + rand(-4, 4) }), 900); }
  else if (u.id === 'cuna') { snd.baby(at, 0.5); } else if (u.id === 'cajas') { snd.click(500); if (!fin) say(`CAJAS DE MÚSICA: ${n} DE 2`, quien ? 'La ha parado ' + quien : ''); } else if (u.id === 'valvulas' && !u.pz) { snd.valve(at); if (n < 2) say(`VÁLVULAS: ${n} DE 2`, quien ? 'La ha abierto ' + quien : ''); } else if (u.id === 'frascos' && !u.pz) say(`FRASCOS: ${n} DE 3`, quien ? 'Lo ha encontrado ' + quien : ''); else if (u.id === 'fotos') { if (me) openNote(FOTOS[u.i], u.i); else if (!fin) say(`FOTOS: ${n} DE 2`, 'La ha encontrado ' + quien); } else if (u.id === 'quemar') snd.flame(at);
  if (fin) misPaso(h.s); else { misShow(); hud(); }
}
function misPaso(s) {
  const h = S.ms; if (!h || h.s !== s) return; const id = MIS[s]; h.s = s + 1; h.b = 0; h.w = 0; if (id === 'panel') { S.ch = 3; S.lives++; } if (id === 'frascos') S.sed += S.ps.size > 2 ? 2 : 1; misShow();
  if (id === 'quemar') { S.ch = 4; S.lives++; power(); snd.scream(); L.jolt = 0.6; say('ELLA LO HA SENTIDO', 'Vida extra. Sube en el ascensor y corre a la salida'); hud(); return; } snd.note(330); setTimeout(() => S.ms === h && h.s === s + 1 && say('✓ ' + MBIEN[id], misTxt()[0]), id === 'fotos' ? 300 : 700); hud();
}
// lo que decide el anfitrión: llegar a una planta y el ruido de las cajas de música
function misHost(dt, ps) {
  const h = S.ms; if (!h) return; const id = MIS[h.s]; if ((id === 'sube' || id === 'baja') && S.lift.st === 0 && ps.some((p) => up(p) && zoneOf(p.z) === PISO[h.s])) ev({ k: 'mi', s: h.s });
  if (id === 'cajas' && (S.cj = (S.cj ?? 8) - dt) < 0) { S.cj = rand(9, 15); const l = W.F.cajas.filter((k, i) => i < MENOS.cajas && !(h.b >> i & 1)), k = l[(Math.random() * l.length) | 0]; if (k) noiseAt(k.u.x, k.u.z, 40); }
}
function misVer(dt) {
  const F = W.F, z = zoneOf(cam.position.z), me = S.me, h = S.ms; if (h) h.w += dt; if (z < 4 || !me) return; const d = (x, q) => Math.hypot(cam.position.x - x, cam.position.z - q);
  if (z === 4) {
    const a = d(43.4, P2 + 4.6), b = d(50.6, P2 + 2.4); F.vt = (F.vt || 0) + ((a < 6 ? 0.9 : 0.1) - (F.vt || 0)) * damp(0.7, dt); F.tiovivo.rotation.y += F.vt * dt; if (a < 8 && (F.ct = (F.ct || 0) - dt * (0.4 + F.vt)) < 0) { F.ct = 1.9; snd.squeak({ x: 43.4, y: 1.5, z: P2 + 4.6 }); } F.vc = (F.vc || 0) + ((b < 5.5 ? 1 : 0.12) - (F.vc || 0)) * damp(0.5, dt); F.fc = (F.fc || 0) + dt * 3.1; F.caballo.rotation.order = 'YXZ'; F.caballo.rotation.x = Math.sin(F.fc) * 0.17 * F.vc; if (b < 7 && F.vc > 0.35 && (F.cc = (F.cc || 0) - dt) < 0) { F.cc = 1.01; snd.squeak({ x: 50.6, y: 0.4, z: P2 + 2.4 }, 0.7); }
    if (h && MIS[h.s] === 'cajas') F.cajas.forEach((k, i) => { if (i >= MENOS.cajas || h.b >> i & 1) return; k.b.rotation.y += dt * 2.6; if ((k.t -= dt) < 0) { k.t = 0.43; const q = d(k.u.x, k.u.z); if (q < 30) snd.boxAt({ x: k.u.x, y: k.u.y, z: k.u.z }, k.n++, i); else k.n++; } });
  } else {
    F.valv.forEach((v) => { v.r = (v.r || 0) + (v.a - (v.r || 0)) * damp(2.2, dt); v.g.rotation.order = 'YXZ'; v.g.rotation.z = v.r; }); F.moni.color.setScalar(0.62 + 0.08 * Math.sin(tm * 31) + (Math.random() < 0.02 ? 0.5 : 0));
    if (mhecho('valvulas', 3)) { F.fuego.forEach((m, i) => m.scale.set((Math.sin(tm * (3 + i) + i * 5) > 0 ? 1 : -1) * (0.9 + 0.2 * Math.sin(tm * 8 + i)), 0.7 + 0.42 * Math.abs(Math.sin(tm * (5 + i) + i * 2)), 1)); const q = d(46, SO + 2.6); if (q < 17 && L.scare <= 0 && !L.ds && !L.cin) { scareL.position.set(...F.hornoPos); scareL.intensity = 7 + Math.sin(tm * 11) + Math.sin(tm * 17.3) * 1.2; } if (q < 12 && (F.hf = (F.hf || 0) - dt) < 0) { F.hf = 0.7; snd.crackle({ x: 46, y: 1.2, z: SO + 2 }); } }
  }
}
function misMapa(z, g, X, Y, tx) {
  const h = S.ms, pt = (x, q, c, t) => { g.fillStyle = c; g.beginPath(); g.arc(X(x), Y(q), 9, 0, 7); g.fill(); tx(t, clamp(X(x), 48, 1032), Y(q) - 14, 16, c); }; if (!h) return; const id = MIS[h.s];
  for (const u of W.F.use) { if (u.s !== h.s || h.b >> u.i & 1 || (h.b & u.need) !== u.need || zoneOf(u.z) !== z) continue; if (u.pz) pt(u.x, u.z, '#5ab4ff', 'PANEL'); else if (id === 'valvulas') pt(u.x, u.z, '#ff5a48', 'VÁLVULA'); else if (id === 'quemar') pt(u.x, u.z, '#ff9a2c', 'HORNO'); }
}
// ---------- la casa: tareas tranquilas, compartidas por todos
const FRASE = 'JUGAR CON MIS AMIGOS'; let FULL = null, PERB = null; // PERB: lo que tiene que hacer cada jugador por su cuenta
const CARTAS = [
  ['Nota de mamá', 'Papá y yo salimos a cenar. Volvemos a medianoche. Ya está todo recogido: solo dale de comer a Michi, hazle unos mimos, lávate los dientes y a la cama. Y si llaman a la puerta, no abras: nosotros tenemos llave. Te quiero.'],
  ['Mamá al teléfono', '«Hola, cariño. ¿Todo bien? Esto se alarga: volveremos a medianoche. Enciende la chimenea, que hace frío, y pon la tele un rato. Y si llaman a la puerta, no abras. Nosotros tenemos llave. Un beso.»']];
const mios = (id) => S.hm?.q?.[id] || 0, hb = (id) => (S.hm ? S.hm.b | mios(id) : 0), listo = (id) => { const p = PERB[S.hm.s]; return !!p && (mios(id) & p) === p; };
const hecho = (id, i) => { const h = S.hm; if (!h) return false; if (PS[id] === undefined) return true; if (h.s !== PS[id]) return h.s > PS[id]; return typeof i === 'string' ? [...S.ps.values()].some((p) => (2 + p.ci) % 4 === +i[1] && mios(p.id) & 1) : !!(h.b >> i & 1); };
const TAREA = {
  nota: () => ['LEE LA NOTA DE MAMÁ', 'Está en la nevera de la cocina'],
  michi: (b) => ['DALE DE COMER A MICHI', b & 1 ? 'Llena su cuenco, en la cocina' : 'Su comida está en la despensa de la cocina'],
  ropa: (b, n) => (n(63) < 6 ? [`RECOGE LA ROPA SUCIA: ${n(63)} DE 6`, 'Está tirada por la planta de arriba'] : ['PON LA LAVADORA', !(b & 64) ? 'Está en el lavadero, abajo' : b & 128 ? 'Dale al botón' : 'Echa el detergente']),
  compra: (b, n) => [`COGE LO DE LA CENA: ${n(15)} DE 4`, 'Pan, queso y huevos en la cocina. Tomates en el comedor'],
  cocinar: (b) => (!(b & 1) ? ['CORTA LAS VERDURAS', 'En la encimera de la cocina'] : !(b & 2) ? ['ENCIENDE EL FUEGO', 'La sartén ya está puesta'] : S.hm.w < 12 ? ['LA CENA SE ESTÁ HACIENDO', 'Espera un poco…'] : ['LA CENA ESTÁ LISTA', 'Apaga el fuego']),
  mesa: (b, n) => ['PON LA MESA' + (b & 1 ? `: ${n(30)} DE 4 PLATOS` : ''), b & 1 ? 'En la mesa del comedor' : 'Los platos están encima del armario del comedor'],
  cenar: () => ['A CENAR', 'En la mesa del comedor'], fregar: (b, n) => (n(15) < 4 ? [`RECOGE LOS PLATOS: ${n(15)} DE 4`, 'En la mesa del comedor'] : ['FRIEGA LOS PLATOS', 'En el fregadero de la cocina']),
  basura: (b) => (b & 1 ? ['TIRA LA BASURA', 'El cubo verde está en el garaje'] : ['SACA LA BASURA', 'La bolsa está en una esquina de la cocina']),
  bombilla: (b) => ['CAMBIA LA BOMBILLA DEL GARAJE', b & 1 ? 'Mira arriba, encima del coche' : 'Hay una nueva en el trastero, arriba'],
  plantas: (b, n) => (!(b & 1) ? ['RIEGA LAS PLANTAS', 'La regadera está en el garaje'] : !(b & 2) ? ['LLENA LA REGADERA', 'En el fregadero de la cocina'] : [`RIEGA LAS PLANTAS: ${n(28)} DE 3`, 'Salón, recibidor y despacho']),
  telefono: () => ['SUENA EL TELÉFONO', 'Está en el recibidor'],
  fuego: (b, n) => (n(7) < 3 ? [`COGE LEÑA: ${n(7)} DE 3 TRONCOS`, 'En el garaje, detrás del coche'] : !(b & 8) ? ['COGE LAS CERILLAS', 'En la isla de la cocina'] : ['ENCIENDE LA CHIMENEA', b & 16 ? 'Con las cerillas' : 'Pon la leña. Está en el salón']),
  tele: (b) => (!(b & 1) ? ['BUSCA EL MANDO DE LA TELE', 'Puede estar en el sofá, la cocina, la librería, el despacho o el lavadero'] : !(b & 2) ? ['ENCIENDE LA TELE', 'En el salón'] : ['VE LOS DIBUJOS', 'Siéntate en el sofá']),
  tender: (b, n) => (b & 1 ? [`TIENDE LA ROPA: ${n(126)} DE 6`, 'En el tendedero, al fondo del lavadero'] : ['LA LAVADORA HA TERMINADO', 'Saca la ropa, en el lavadero']),
  libros: (b, n) => (n(15) < 4 ? [`RECOGE LOS LIBROS: ${n(15)} DE 4`, 'Están por el suelo de la planta baja'] : ['ORDENA LA ESTANTERÍA', 'En el despacho']),
  juguetes: (b, n) => (n(63) < 6 ? [`RECOGE LOS JUGUETES: ${n(63)} DE 6`, 'Están repartidos por la planta de arriba'] : ['GUARDA LOS JUGUETES EN EL BAÚL', 'En el cuarto de juegos, arriba']),
  mimos: () => ['ACARICIA A MICHI', 'Acércate y pasa la mano despacio'], arcade: () => ['JUEGA A LA RECREATIVA', 'Coge 15 estrellas. En el cuarto de juegos'],
  escondite: (b, n) => [`BUSCA A MICHI: ${n(7)} DE 3`, S.hm.w > 45 ? 'Está en ' + hueco(n(7))[3] : `Escucha: maúlla en la planta de ${hueco(n(7))[1] > 100 ? 'arriba' : 'abajo'}`],
  mochila: (b, n) => (n(15) < 4 ? [`PREPARA LA MOCHILA: ${n(15)} DE 4`, [['El libro de mates está en el despacho', 1], ['El estuche, en el cuarto de tu hermana', 2], ['El bocadillo, en la cocina', 4], ['El agua, en el comedor', 8]].find((q) => !(b & q[1]))[0]] : ['METE TODO EN LA MOCHILA', 'En tu cuarto, arriba']),
  dientes: (b) => (b & 1 ? ['PONTE EL PIJAMA', 'En el armario de tu cuarto, arriba'] : ['LÁVATE LOS DIENTES', 'En el baño, arriba']), reloj: () => ['PON EL DESPERTADOR A LAS 8', 'En la mesilla de tu cuarto, arriba'],
  hoja: () => ['ESCRIBE EN LA HOJA LO QUE HAY MAÑANA', 'En el escritorio de tu cuarto, arriba'], puerta: () => ['TOCAN A LA PUERTA', 'Baja y ve a abrir'],
}, BIEN = { nota: 'NOTA LEÍDA', michi: 'MICHI ESTÁ CONTENTO', ropa: 'LAVADORA EN MARCHA', compra: 'YA ESTÁ TODO', cocinar: 'QUÉ BIEN HUELE', mesa: 'MESA PUESTA', cenar: 'QUÉ RICO', fregar: 'PLATOS LIMPIOS', basura: 'BASURA FUERA', bombilla: 'YA HAY LUZ', plantas: 'PLANTAS REGADAS', telefono: 'VUELVEN A MEDIANOCHE', fuego: 'QUÉ CALENTITO', tele: 'QUÉ A GUSTO', arbol: 'QUÉ BONITO', tender: 'ROPA TENDIDA', libros: 'LIBROS ORDENADOS', juguetes: 'TODO RECOGIDO', mimos: 'MICHI TE QUIERE', arcade: 'NUEVO RÉCORD', escondite: 'MICHI SE RINDE', mochila: 'MOCHILA LISTA', dientes: 'CASI A DORMIR', reloj: 'A LAS 8 EN PIE' };
const homeTxt = () => { const h = S.hm; if (h.s >= PT) return ['', '']; if (PERB && S.ps.size > 1 && listo(S.me.id)) { const f = [...S.ps.values()].filter((p) => !listo(p.id)).map((p) => p.name); if (f.length) return ['ESPERA A LOS DEMÁS', (f.length > 1 ? 'Faltan: ' : 'Falta: ') + f.join(', ')]; } const b = hb(S.me.id); return TAREA[PASOS[h.s]](b, (m) => bits(b & m)); };
// dónde se esconde Michi cada vez (sale de la semilla)
const hueco = (i) => { const H = W.H.hides, q = S.seed || 0, a = q % 5; return i === 1 ? H.h[(q >> 3) % 5] : H.u[i ? (a + 1 + ((q >> 6) % 4)) % 5 : a]; };
const vis = (o, v) => { o.userData.off = !v; o.visible = v && des(o.userData.z ?? o.position.z) !== null; };
function homeShow() { // coloca los objetos según lo que ya está hecho
  const s = S.hm.s; for (const e of W.H.v) { let v = !e.d || hecho(...e.d); if (v && e.h) v = e.h === 'come' ? !L.ate : !hecho(...e.h); if (v && !e.d && PS[e.h[0]] > s + 7) v = false; vis(e.o, v); }
  W.H.plants.forEach((p, i) => { const q = hecho('plantas', i + 2); vis(p.dry, !q); vis(p.ok, q); }); L.tv = hecho('tele', 1); W.H.tv.m.color.set(L.tv ? 0xd0d0d0 : 0x000000); for (const u of W.H.use) if (u.pz && hecho(u.id, u.i) && panels[u.pz]?.on && !panels[u.pz].ok) solved(panels[u.pz]);
}
function homeReset(seed) {
  FULL ||= PASOS.map((_, s) => W.H.use.filter((u) => u.s === s).reduce((a, u) => a | 1 << u.i, 0)); PERB ||= PASOS.map((_, s) => W.H.use.filter((u) => u.s === s && u.per).reduce((a, u) => a | 1 << u.i, 0)); { const c = W.H.use.find((u) => u.id === 'cenar'); [c.x, c.z] = W.H.platos[(2 + S.me.ci) % 4]; } const q = seed % 5, [x, y, z, a] = W.H.remSpots[q], u = W.H.use.find((e) => e.id === 'tele' && e.i === 0); S.rem = q; u.x = x; u.y = y + 0.03; u.z = z; const m = W.H.o.mando; m.position.set(x, y, z); m.rotation.y = a; for (const e of W.H.use) if (e.id === 'escondite') [e.x, e.z] = hueco(e.i);
  if (S.host && S.ps.size === 1 && S.hm.q) { const q = Object.values(S.hm.q)[0]; S.hm.q = q ? { [S.me.id]: q } : {}; } L.ate = S.hm.s > PS.michi; if (S.hm.s >= PS.puerta) paintSheet(); homeShow(); cat.visible = true; Object.assign(C, { x: 12.6, z: 88.6, r: 1, path: [], wait: 2, sit: 1, fl: 2, act: null, mt: 1.5 });
}
// lo que se abre solo en tu pantalla; devuelve true si todavía no cuenta como hecho
function homeLocal(i) {
  const u = W.H.use[i]; if (u.nota !== undefined) { openNote(CARTAS[u.nota]); act({ k: 'hm', i }); return true; } if (u.pz) { openPz(u.pz); return true; }
  if (u.sofa) { L.cin = { k: 'sofa', t: 0, x: S.me.x, z: S.me.z, y: L.yaw, q: L.pitch }; L.fx = L.fz = 0; act({ k: 'hm', i }); return true; }
  if (u.mimo) { mimar(i); return true; } if (u.id === 'dientes' && u.i === 1 && gente) { L.rch = 0; const l = miLook(), c = l.a[1]; abreArmario({ pijama: true, titulo: 'Tu pijama', listo: 'Ponérmelo', look: { ...l, a: [3, c, '#f4f4f0', 5], d: 0, b: [2, c, '#f4f4f0', 5], g: [0], f: [0], z: [0, '#f4f4f0', c, 0] } }).then(() => { act({ k: 'hm', i }); volver(); }); return true; }
  if (u.hoja) { L.write = { n: 0, i }; $('hoja').hidden = false; $('hojaT').textContent = ''; snd.paper(); return true; } return false;
}
const FX = {
  grain: (p) => { snd.grain(p); C.act = { x: 23.05, z: 79.94, r: 1.4, t: 7 }; snd.meow(C, 1.1); }, cesta: (p) => snd.cloth(p), pour: (p) => snd.pour(p, 1.1), click: () => snd.click(1700), nevera: (p) => snd.fridge(p), plato: (p) => snd.plate(p), bite: () => snd.bite(), tapa: (p) => snd.thud(p), rosca: (p) => { snd.click(900); setTimeout(() => snd.power2(p), 250); },
  tronco: (p) => snd.log(p), cerilla: (p) => snd.match(p), bolas: (p) => { for (let i = 0; i < 5; i++) setTimeout(() => snd.plate(p, 1.5 + i * 0.1), i * 130); }, cremallera: () => snd.zip(), good: () => snd.good(), michi: () => { snd.purr(C); snd.meow(C, 1.2); },
};
function homeEv(e, p) {
  const h = S.hm, u = W.H.use[e.i], me = p === S.me, at = { x: u?.x, y: u?.y, z: u?.z }; if (!h || !u) return; if (u.s === h.s) { if (u.per) (h.q ||= {})[e.p] = mios(e.p) | 1 << u.i; else h.b |= 1 << u.i; if (u.id === 'michi' && !u.i && p) S.due.comida = p.id; h.w = 0; } if (!me && u.pz && L.pz?.i === u.pz) closePz(); if (me && !u.mimo) L.rch = 0.5; if (me && u.hoja) paintSheet();
  if (u.fx && (me || !u.per)) FX[u.fx](at); else if (me && !u.pz && !u.hoja && !u.sofa && u.nota === undefined) snd.pick(); if (u.id === 'bombilla' && u.i) S.hl |= 1 << LUZ.indexOf('i'); if (u.id === 'escondite') { C.mt = 2.5; if (h.b !== FULL[h.s]) say(`¡PILLADO! ${bits(h.b)} DE 3`, 'Se ha vuelto a esconder'); }
  if (h.b === FULL[h.s]) homePaso(h.s, u.nota !== undefined ? 400 : 800); else { homeShow(); hud(); if (me && u.per && listo(e.p) && S.ps.size > 1 && !L.cin) setTimeout(() => { if (S.hm === h && listo(S.me.id)) say(...goalTxt()); }, 900); }
}
// se pasa a la tarea siguiente; si es de las de cada uno, lo decide el anfitrión cuando todos han acabado
function homePaso(s, t = 800) {
  const h = S.hm; if (!h || h.s !== s) return; const old = PASOS[s]; h.s++; h.b = 0; h.q = {}; h.w = 0; if (L.write) { L.write = null; $('hoja').hidden = true; } if (old === 'hoja') { paintSheet(); if (L.in) L.in.t = 2.6; } else setTimeout(() => { if (S.hm === h && h.s === s + 1) { snd.good(); say('✓ ' + BIEN[old], homeTxt()[0]); } }, L.cin?.k === 'sofa' ? 10300 : t); homeShow(); hud();
}
function homeFin() { const h = S.hm, per = h && PERB?.[h.s]; if (!per) return; const sh = FULL[h.s] & ~per; if ((h.b & sh) === sh && [...S.ps.values()].every((p) => listo(p.id))) ev({ k: 'hp', s: h.s }); }
function paintSheet() { const c = document.createElement('canvas'); c.width = 256; c.height = 362; const x = c.getContext('2d'); x.fillStyle = '#f4f0e4'; x.fillRect(0, 0, 256, 362); x.fillStyle = '#25304a'; x.font = '26px "Segoe Print",cursive'; ['Mañana:', '', 'JUGAR', 'CON MIS', 'AMIGOS'].forEach((q, i) => x.fillText(q, 28, 60 + i * 44)); const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; W.sheet.material.map = T; W.sheet.material.needsUpdate = true; }
function typeKey() {
  const w = L.write; if (w.done) return; do w.n++; while (FRASE[w.n - 1] === ' ' && w.n < FRASE.length); $('hojaT').textContent = FRASE.slice(0, w.n); snd.pencil();
  if (w.n >= FRASE.length) { w.done = true; setTimeout(() => { if (L.write !== w) return; L.write = null; $('hoja').hidden = true; L.eat = true; if (S.hm?.s === PS.hoja) act({ k: 'hm', i: w.i }); }, 1500); }
}
// Michi: te sigue, se sienta, ronronea
const C = { x: 0, z: 0, r: 0, path: [], wait: 0, sit: 1, fl: 2, act: null, sp: 0, ft: 0, y: 0 };
// mimos: mientras la mano está con él, ronronea
const volver = () => { if (S.mode === 'play') { show(null); lock(); L.eat = true; } };
let michi = null, MIM = { on: false, corta() {} };
function animaGato(dt, o) { if (!michi) return animCat(cat, dt, tm, o); const d = Math.hypot(cam.position.x - cat.position.x, cam.position.y - cat.position.y, cam.position.z - cat.position.z); michi.capas(michi.max * (d < 1.1 ? 1 : d < 2.2 ? 0.7 : d < 4.5 ? 0.42 : 0.25)); if (cat.visible) michi.mueve(dt, o); }
function mimar(i) { if (michi && yo) return MIM.abre(i); petCat(); L.rch = 2.2; const h = S.hm; setTimeout(() => { if (S.mode === 'play' && S.hm === h) act({ k: 'hm', i }); }, 2300); }
function petCat() { if (michi && yo) return MIM.abre(-1); snd.purr(C); setTimeout(() => snd.meow(C, 1.15), 900); C.wait = 3.5; C.path = []; C.sit = 1; C.r = Math.atan2(S.me.x - C.x, S.me.z - C.z); L.pet = 1.2; }
function catStep(dt) {
  const me = S.me; { const u = (W.H.uMi ||= W.H.use.find((q) => q.mimo)); u.x = C.x; u.z = C.z; } if (!L.in || !S.hm || S.hm.s >= PT) { cat.visible = false; return; }
  if (S.hm.s === PS.escondite) { const q = hueco(bits(S.hm.b)); Object.assign(C, { x: q[0], z: q[1], r: q[2], fl: zoneOf(q[1]), path: [], sit: 1, sp: 0, act: null, wait: 1.5 }); if ((C.mt -= dt) < 0) { C.mt = rand(2.6, 4.4); snd.meow(C, 1.08, 4); } cat.position.set(C.x, 0.006, C.z); cat.rotation.y = C.r; cat.visible = zoneOf(C.z) === zoneOf(cam.position.z); animaGato(dt, { speed: 0, sit: 1, look: 0, eat: 0 }); return; } if (C.mimo) { const m = C.mimo, k = damp(4.5, dt); C.x += (m.x - C.x) * k; C.z += (m.z - C.z) * k; C.r += wrap(m.r - C.r) * k; cat.position.set(C.x, 0.004, C.z); cat.rotation.y = C.r; cat.visible = true; animaGato(dt, { tum: 1, enc: m.enc, mano: { u: m.u, k: m.con, a: m.a }, look: m.look, alza: m.alza }); return; } const mf = zoneOf(me.z); if (C.fl !== mf) { if ((C.ft += dt) > 4 && !C.act) { const q = mf === 3 ? [18.9, 113.4] : [18.9, 92.2]; C.x = q[0]; C.z = q[1]; C.fl = mf; C.path = []; C.wait = 0.2; C.ft = 0; snd.meow(C); } } else C.ft = 0;
  const d = dist(C, me); C.wait -= dt; if (S.hm.s === PS.mimos && d < 1.7 && C.fl === mf && !C.act) { C.path = []; C.sit = 1; C.wait = Math.max(C.wait, 0.8); } let sp = 0; if (C.act) { const a = C.act, q = Math.hypot(a.x - C.x, a.z - C.z); if (q > 0.3 && !a.on) { if (!C.path.length) C.path = W.path(C.x, C.z, a.x, a.z); if (!C.path.length) { C.x = a.x; C.z = a.z; } } else { a.on = 1; C.x += (a.x - C.x) * damp(5, dt); C.z += (a.z - C.z) * damp(5, dt); C.r += wrap(a.r - C.r) * damp(6, dt); a.t -= dt; if (a.t <= 0) { C.act = null; L.ate = true; homeShow(); C.wait = 0; snd.meow(C); } } }
  else if (C.fl === mf && C.wait <= 0 && !C.path.length) { C.wait = rand(2, 5); if (d > 2.4 || Math.random() < 0.4) { const a = Math.random() * 6.28, R = d > 2.4 ? 1.2 : 2; C.path = W.path(C.x, C.z, me.x + Math.sin(a) * R, me.z + Math.cos(a) * R); C.run = d > 5; } else { C.sit = Math.random() < 0.75 ? 1 : 0; if (Math.random() < 0.3) snd.meow(C); } }
  if (C.path.length) { const n = C.path[0], dx = n.x - C.x, dz = n.z - C.z, q = Math.hypot(dx, dz); sp = C.act || C.run ? 2.6 : 1.15; if (!C.act && d < 0.75) C.path = []; else if (q < sp * dt + 0.03) { C.path.shift(); } else { C.x += dx / q * sp * dt; C.z += dz / q * sp * dt; C.r += wrap(Math.atan2(dx, dz) - C.r) * damp(9, dt); } if (!C.path.length) { C.sit = 1; C.run = false; } }
  C.sp += (sp - C.sp) * damp(9, dt); const dg = des(C.z); cat.position.set(C.x, 0.006 + (dg || 0) * 3, C.z - (dg || 0) * PISO2); cat.rotation.y = C.r; cat.visible = dg !== null; const look = clamp(wrap(Math.atan2(me.x - C.x, me.z - C.z) - C.r), -1.1, 1.1); animaGato(dt, { speed: C.sp, sit: C.sit, look: C.act ? 0 : look * (d < 5 ? 0.8 : 0), eat: C.act?.on ? 1 : 0 });
}
let tvT = 0;
function homeStep(dt) {
  const h = L.in, m = S.hm, s = m.s, me = S.me, abajo = me.z < 100, each = (k, q, f) => { if ((h[k] = (h[k] ?? 0) - dt) < 0) { h[k] = q; f(); } }; m.w = (m.w || 0) + dt; h.t -= dt; h.mb = (h.mb ?? 1) - dt; h.tk = (h.tk ?? 1) - dt; if (h.tk <= 0) { h.tk = 1; if (!L.cin && abajo) snd.tick(); if (s === PS.cocinar || s === PS.escondite) hud(); } if (s < PS.puerta && h.mb <= 0) { snd.box(h.k++); h.mb = h.k % 8 ? 0.55 : 3.2; }
  if (L.tv && abajo && s < PT) { if ((tvT -= dt) < 0) { tvT = 0.066; drawTV(W.H.tv.g, tm); W.H.tv.t.needsUpdate = true; } if ((h.tn = (h.tn ?? 0) - dt) < 0) { h.tn = 0.27; snd.toon(); } }
  // lavadora, sartén y teléfono
  if (hecho('ropa', 8) && s < PS.tender) { W.H.tambor.rotation.x += dt * 5; if (abajo) each('lv', 1.05, () => snd.wash({ x: 35.4, y: 0.5, z: 86.4 })); } else if (s === PS.tender && !(m.b & 1)) each('lv', 3.6, () => { for (const q of [0, 260, 520]) setTimeout(() => S.hm === m && snd.beep3({ x: 35.4, y: 0.9, z: 86.4 }), q); });
  if (s === PS.cocinar && m.b & 2) each('sz', 0.45, () => snd.sizzle({ x: 18.24, y: 1, z: 78.5 })); if (s === PS.telefono) each('ph', 3.2, () => snd.ring({ x: 15.35, y: 0.9, z: 85.8 })); if (hecho('fuego', 5) && abajo && s < PT) each('cr', rand(0.3, 1.1), () => snd.crackle({ x: 11.4, y: 0.4, z: 92.4 }));
  if (S.host && S.ps.size > 1 && PERB[s] && m.w > 150 && [...S.ps.values()].some((p) => listo(p.id))) ev({ k: 'hp', s }); // si alguien se ha quedado parado, se sigue sin él
  if (s === PS.puerta && !L.cin && h.t <= 0) { h.kn = (h.kn || 0) + 1; const far = me.z > 100; snd.knock(far ? { x: 31.2, y: -1.5, z: 113.2 } : { x: 16.5, y: 1.3, z: 93.2 }, Math.min(1.7, 0.6 + h.kn * 0.25)); h.t = Math.max(2.4, 5.5 - h.kn * 0.5); if (h.kn === 1) say('TOC, TOC, TOC', 'Alguien llama a la puerta.'); if (h.kn === 2) L.tv = false, W.H.tv.m.color.set(0x000000), snd.click(700); if (h.kn > 2) L.jolt = 0.12; }
}
// al mirarla de cerca, la cara del póster cambia sola: el juego no dice nada
let miraT = 0;
function posterStep(dt) {
  if ((miraT -= dt) > 0 || S.mode !== 'play' || S.hm || L.cin || L.pz || !S.plan) return; miraT = 0.4; const me = S.me, fx = -Math.sin(L.yaw) * Math.cos(L.pitch), fy = Math.sin(L.pitch), fz = -Math.cos(L.yaw) * Math.cos(L.pitch);
  if (up(me)) S.plan.pos.forEach((q, i) => { if (S.pos >> q.n & 1) return; const dx = q.m.x - me.x, dy = 1.58 - L.eye, dz = q.m.z - me.z, d = Math.hypot(dx, dy, dz); if (d < 2.4 && (dx * fx + dy * fy + dz * fz) / d > 0.9 && W.alcanza(me.x, me.z, q.m.x, q.m.z)) act({ k: 'pos', i }); });
}
function markStep() {}
function wakeUp(from = 0) { const me = S.me, [x, z] = SPAWN[me.ci]; me.x = x; me.z = z; me.vx = undefined; L.in = null; S.hm = null; L.tv = false; for (let i = 10; i < 20; i++) if (panels[i]) panels[i].on = false; cat.visible = false; $('mk').hidden = true; L.cin = { k: 'despertar', t: from, n: 0 }; L.cdark = 1; L.fx = L.fz = 0; L.yaw = L.pitch = 0; L.cr = false; L.scareless = 1; ghost.visible = false; setDoor(W.front, false, true); snd.calm(false); hud(); }
const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
function cinStep(dt, U) {
  const c = L.cin, me = S.me, t0 = c.t; c.t += dt; const t = c.t, at = (x) => t0 < x && t >= x; L.cdark = 0; U.lid.value = 0;
  if (c.k === 'agarre') agStep(dt, U, c); else if (c.k === 'mimo') MIM.paso(dt);
  else if (c.k === 'puerta') {
    const k = sm(0, 1, t); if (t < 4.5) { me.x = c.x + (16.5 - c.x) * k; me.z = c.z + (91.3 - c.z) * k; L.yaw = c.y + wrap(Math.PI - c.y) * k; L.pitch *= 1 - k; cam.position.set(me.x, 1.65, me.z); cam.rotation.set(L.pitch + 0.02 * Math.sin(t), L.yaw, 0); }
    if (at(1.7)) { S.hl = 0; snd.spark({ x: 17.3, z: 88.6 }); snd.click(700); } if (at(2.2)) snd.breath({ x: 16.5, y: 2, z: 96 }); if (at(3.9)) snd.scream(); if (at(5.15)) { snd.thud({ x: me.x, z: me.z }); snd.drag(4.4); }
    if (t > 2.1 && t < 3.55) { ghost.visible = true; const near = t > 2.95; ghost.position.set(16.5, 0, near ? 94 : 96.3); ghost.rotation.y = Math.PI; animMonster(ghost, dt, tm, { tilt: near ? 0.8 : -0.3, mouth: near ? 0.5 : 0.1 }); scareL.position.set(16.9, 1.1, ghost.position.z - 0.9); scareL.intensity = near ? 0.55 : 0.22; if (t > 2.8 && t < 2.98) ghost.visible = false; }
    else if (t >= 3.55 && t < 3.9) ghost.visible = false;
    else if (t >= 3.9 && t < 5) { const d = 0.5 - Math.min(1, (t - 3.9) * 7) * 0.28; faceCam(dt, Math.PI, d, { hunt: 1, reach: 1, mouth: 1.2 + Math.sin(t * 37) * 0.13, tilt: Math.sin(t * 29) * 0.18 }, 0.5, 0.045); U.hit.value = t < 4.1 ? 1 : 0.25; }
    else if (t >= 5 && t < 5.4) { L.cdark = 1; ghost.visible = false; }
    else if (t >= 5.4) { const q = t - 5.4, z = 89.6 + q * 1.35; me.x = 16.5; me.z = z; cam.position.set(16.5 + Math.sin(q * 3.7) * 0.05, 0.34 + Math.abs(Math.sin(q * 3.7)) * 0.05, z); cam.rotation.set(0.3 + Math.sin(q * 3.7) * 0.05, Math.PI + Math.sin(q * 1.9) * 0.12, 0.2 + Math.sin(q * 3.7) * 0.06); ghost.visible = true; ghost.position.set(16.5, 0, z + 1.55); ghost.rotation.y = 0; animMonster(ghost, dt, tm, { speed: 1.35, look: 2.75, tilt: 0.25, mouth: 0.6 }); scareL.position.set(16.85, 0.9, z + 0.75); scareL.intensity = 0.42 + 0.1 * Math.sin(t * 11); L.cdark = sm(8.6, 9.5, t); U.lid.value = 0.35 * sm(6.5, 9, t); }
    if (t > 9.6) wakeUp(0);
  } else if (c.k === 'sofa') {
    const k = sm(0, 1.1, t), o = sm(8.9, 9.9, t), f = 1.12 - 0.03 * Math.sin(t * 0.9); me.x = c.x + (8.25 - c.x) * k - 0.95 * o; me.z = c.z + (88.5 - c.z) * k; L.yaw = c.y + wrap(Math.PI / 2 - c.y) * k; L.pitch = c.q * (1 - k); cam.position.set(me.x, 1.65 + (f - 1.65) * (k - o), me.z); cam.rotation.set(L.pitch, L.yaw, 0); cam.fov = 74 - 30 * (k - o); cam.updateProjectionMatrix(); if (t > 9.95) { L.cin = null; L.eye = 1.65; hud(); }
  } else {
    if (at(0.5) || at(1.5)) snd.heart(0.7); if (at(2.4)) snd.drip({ x: me.x + 1, z: me.z - 2, y: 0 }); if (at(6.2)) snd.metal({ x: me.x - 9, z: me.z - 5 });
    L.cdark = t < 1.9 ? 1 : 0; const lid = 1 - Math.max(sm(1.9, 2.5, t) * (1 - sm(2.6, 3.1, t)) * 0.45, sm(3.4, 4, t) * (1 - sm(4.1, 4.5, t)) * 0.75, sm(4.7, 5.4, t)); U.lid.value = lid < 0.01 ? 0 : lid; U.fear.value = 0.4;
    const s = sm(8.7, 10.4, t), y = sm(5.4, 6.2, t) * 1.05 - sm(6.8, 7.9, t) * 2.1 + sm(8.5, 9.4, t) * 1.05; L.yaw = y; cam.position.set(me.x, 0.24 + 1.41 * s, me.z + 0.4 * (1 - s)); cam.rotation.set(0.62 * (1 - s) - Math.sin(s * Math.PI) * 0.5, y, (1 - s) * (0.42 + y * 0.25)); if (at(8.8)) snd.foot(null, false); if (at(10)) snd.foot(null, false);
    if (t > 10.5) { L.cin = null; L.yaw = L.pitch = 0; L.eye = 1.65; hud(); if (c.ag) { say('TE HA DEJADO VIVIR', S.lives ? `Estás en ${(NAMES[roomAt(me.x, me.z)] || 'el pasillo').toLowerCase()}. ${S.lives === 1 ? 'Te queda 1 vida' : `Te quedan ${S.lives} vidas`}.` : 'La próxima vez no despertarás.'); } else say(`CONSIGUE LOS FUSIBLES: ${S.fuses} DE ${NF}`, touch ? '' : 'Mayús correr · C agacharse'); U.lid.value = 0; }
  }
}
// pega la cara de la criatura delante de la cámara
function faceCam(dt, yaw, d, o, light, shake) { const fx = -Math.sin(yaw), fz = -Math.cos(yaw); ghost.visible = true; cam.rotation.set(rand(-1, 1) * shake, yaw + rand(-1, 1) * shake, rand(-1, 1) * shake); ghost.rotation.y = yaw; animMonster(ghost, Math.max(dt, 0.03), tm, o); ghost.position.set(0, 0, 0); ghost.updateMatrixWorld(true); v3.set(0, 0.09, 0.03).applyMatrix4(ghost.userData.B.head.matrixWorld); ghost.position.set(cam.position.x + fx * (d + 0.09) - v3.x, cam.position.y + 0.02 - v3.y, cam.position.z + fz * (d + 0.09) - v3.z); const l = Math.max(0.04, d * 0.42); scareL.position.set(cam.position.x + fx * l - fz * 0.1, cam.position.y - 0.17 - d * 0.18, cam.position.z + fz * l + fx * 0.1); scareL.intensity = light * (1.1 + d * 2.6); }

// ---------- manos: la izquierda lleva la linterna; la derecha abre, coge y enseña la llave
// tus brazos de verdad, con tu piel y tus mangas. Los sitios van en el espacio de la cámara
const VM = { a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), tip: new THREE.Vector3(), obj: new THREE.Vector3(), wL: new THREE.Vector3(), dL: new THREE.Vector3(), aL: new THREE.Vector3(), pL: new THREE.Vector3(), wR: new THREE.Vector3(), dR: new THREE.Vector3(), aR: new THREE.Vector3(), pR: new THREE.Vector3() };
function misBrazos(dt, show, e, br, b, s, c) {
  const U = hands.userData, u = L.pul, g = yo.g; U.L.children[0].visible = U.R.children[0].visible = U.P.visible = false; const Li = false, dcha = e > 0.02 || !!u || !!L.mano; g.visible = show && (Li || dcha); if (!g.visible) return;
  g.userData.k = (g.userData.k ?? 0.2) + ((L.in ? 0.85 : 0.15) - (g.userData.k ?? 0.2)) * damp(4, dt); yo.luz(g.userData.k); const z = damp(10, dt); L.esc = (L.esc ?? 0.5) + ((u || L.mano ? 1 : 0.5) - (L.esc ?? 0.5)) * z; const k = L.esc, o = yo.ojo(); hands.scale.setScalar(k); g.scale.setScalar(k); g.position.set(0, -o.y * k, o.z * k);
  // izquierda: la linterna
  const t = U.L.position, cx = Math.cos(U.L.rotation.x), izq = Li ? { m: VM.wL.set(t.x - 0.045, t.y - 0.05, t.z + 0.1), d: VM.dL.set(0.66, 0.08 + U.L.rotation.x * 0.6, -0.72), a: VM.aL.set(0.42, 0.88, 0.06), p: VM.pL.set(-0.7, -1, 0.25), c: 'linterna' } : null;
  // derecha: coger, girar la llave, señalar o lo que toque
  let der = null; if (L.mano) der = L.mano; else if (u) { const q = sm(0.08, 0.5, u.t) - sm(0.62, 0.86, u.t), h = (sm(0.47, 0.53, u.t) - sm(0.6, 0.7, u.t)) * 0.0075; cam.updateMatrixWorld(); VM.obj.set(u.x + (u.c.b < 0 ? 0 : h), u.y, u.z - (u.c.b < 0 ? h : 0)); cam.worldToLocal(VM.obj); const w = (u.w ||= new THREE.Vector3(0.02, -0.03, 0.17)); der = { m: VM.wR.set(0.3, -0.5, -0.12).lerp(VM.a.copy(VM.obj).add(w), q), d: VM.dR.set(-0.1, 0.12, -1), a: VM.aR.set(-0.12, -1, -0.12), p: VM.pR.set(0.9, -1, 0.3), c: 'senala' }; }
  else if (e > 0.02) { const q = L.rx, y = L.kx * (1 - q); der = { m: VM.wR.set(0.3, -0.52, -0.1).lerp(VM.a.set(0.1 - q * 0.03 + s * 0.01 * b, -0.17 + q * 0.03 + br, -0.34 - q * 0.17), e), d: VM.dR.set(-0.22 - y * 0.2, 0.16, -1), a: VM.aR.set(-0.55 + q * 0.2, -0.8, -0.12), p: VM.pR.set(0.9, -1, 0.3), c: L.kx > q ? 'llave' : 'coge' }; }
  yo.primera(dt, { L: izq, R: der });
  if (u && u.t > 0.2 && u.t < 0.6) { const p = yo.punta('d23R', 0.02); VM.tip.set(-p.x, p.y - o.y, -(p.z - o.z)); u.w.add(VM.b.copy(VM.obj).sub(VM.tip).multiplyScalar(u.t > 0.44 ? 0.9 : 0.35 * sm(0.2, 0.45, u.t))); if (u.t > 0.44) yo.primera(0, { L: izq, R: { ...der, m: VM.wR.copy(VM.obj).add(u.w) } }); }
  if (U.key.visible) { U.R.visible = true; const a = yo.P[yo.I.d13R], p = yo.P[yo.I.d23R]; if (U.key.parent !== hands) hands.add(U.key); U.key.position.set(-(a.x + p.x) / 2, (a.y + p.y) / 2 - o.y, -((a.z + p.z) / 2 - o.z)).add(VM.c.set(-0.006, 0.012, -0.03)); U.key.rotation.set(0.1, 0.15, L.kx * 0.25 + Math.sin(tm * 2.2) * 0.03); }
}
// la linterna de un compañero, bien cogida en su mano
function enMano(p) { const q = p.per, i = q.I.manoR, m = v3.set(0, 0, 0).copy(q.P[q.I.d31R]).lerp(q.P[q.I.d11R], 0.35); m.applyAxisAngle(ARR, p.fig.rotation.y).add(p.fig.position); p.tor.position.copy(m); p.tor.rotation.order = 'YXZ'; p.tor.rotation.set(p.pitch, p.yaw, 0); }
const ARR = new THREE.Vector3(0, 1, 0);
function handsStep(dt, show, on) {
  const U = hands.userData, k = damp(12, dt), b = Math.min(1, L.sp / 2.4), s = Math.sin(L.bob * Math.PI), c = Math.cos(L.bob * Math.PI * 2), run = L.sp > 3.4 ? 1 : 0; L.rx = (L.rx || 0) + ((L.rch > 0.08 ? 1 : 0) - (L.rx || 0)) * damp(L.rch > 0 ? 13 : 8, dt); L.kx = (L.kx || 0) + ((L.keyT > 0.1 ? 1 : 0) - (L.kx || 0)) * damp(7, dt);
  hands.visible = show; L.sw ??= [0, 0]; L.sw[0] += (clamp(wrap(L.yaw - (L.py ?? L.yaw)) * 1.6, -0.09, 0.09) - L.sw[0]) * k; L.sw[1] += (clamp((L.pitch - (L.pp ?? L.pitch)) * 1.6, -0.07, 0.07) - L.sw[1]) * k; L.py = L.yaw; L.pp = L.pitch; const br = Math.sin(tm * 1.5) * 0.003;
  L.lh = (L.lh ?? 1) + ((L.fl ? (L.pul ? 0.55 : 0) : 1) - (L.lh ?? 1)) * damp(9, dt); L.rn = (L.rn || 0) + (run - (L.rn || 0)) * damp(8, dt);
  U.L.position.set(-0.17 + s * 0.012 * b + L.sw[0] * 0.5, -0.165 + c * 0.007 * b + br - L.lh * 0.09, -0.43 + L.lh * 0.04); U.L.rotation.set(0.05 + L.sw[1] - L.lh * 0.35, -0.1 + L.sw[0], 0.1 + s * 0.02 * b); U.L.visible = false;
  const e = Math.max(L.rx, L.kx), q = L.rx; U.R.visible = e > 0.02; U.R.position.set(0.17 - q * 0.075 - L.kx * 0.03 + s * 0.012 * b + L.sw[0] * 0.5, -0.4 + e * 0.27 - q * 0.02 + c * 0.008 * b + br - L.rn * 0.03 * e, -0.36 - q * 0.2 - L.kx * 0.05); U.R.rotation.set(0.5 - e * 0.42 + L.sw[1], 0.1 + L.sw[0] + L.kx * 0.35 * (1 - q), q * -0.35 + L.kx * 0.25 * (1 - q) + Math.sin(tm * 2.2) * 0.03 * L.kx); U.key.visible = L.kx > 0.04; U.skin.color.setScalar(L.in ? 0.95 : 0.16);
  const u = L.pul, P = U.P; P.visible = !!u && show; if (P.visible) { cam.updateMatrixWorld(); const a = sm(0.1, 0.5, u.t) - sm(0.62, 0.86, u.t), h = (sm(0.47, 0.53, u.t) - sm(0.6, 0.7, u.t)) * 0.0075; v3.set(u.x + (u.c.b < 0 ? 0 : h), u.y, u.z - (u.c.b < 0 ? h : 0)); cam.worldToLocal(v3); P.position.set(0.24 + (v3.x - 0.02 - 0.24) * a, -0.4 + (v3.y + 0.004 + 0.4) * a, -0.2 + (v3.z + 0.079 + 0.2) * a); P.rotation.set((1 - a) * 0.5, 0, (1 - a) * -0.3); }
  if (yo) misBrazos(dt, show, e, br, b, s, c);
  U.lens.material.color.setScalar(on ? 2.2 * L.flick : 0.03); handL.intensity = show ? 0.036 + (on ? 0.055 * L.flick : 0) + (S.powered ? 0.006 : 0) + (L.in ? 0.05 : 0) + L.kx * 0.012 : 0;
}
// ---------- a veces, al abrir una puerta, está delante
function doorScare(d, chance) {
  const me = S.me; if (L.in || L.ds || L.cin || L.scare > 0 || L.bk || S.mon.st === 2 || !up(me) || me.hid >= 0 || (tm < L.dsT && !d.force) || Math.random() > chance) return false;
  const nx = d.lk ? 0 : d.hor ? 0 : Math.sign(me.x - d.x) || 1, nz = d.lk ? 0 : d.hor ? Math.sign(me.z - d.z) || 1 : 0, yaw = d.lk ? Math.atan2(me.x - d.x, me.z - d.z) : Math.atan2(nx, nz); let far = 0; if (!d.lk) while (far < 7.5 && W.sight(d.x - nx * 0.5, d.z - nz * 0.5, d.x - nx * (far + 0.9), d.z - nz * (far + 0.9))) far += 0.4;
  const q = Math.random(), k = d.force || d.lk ? d.force || 'cara' : q < 0.46 ? 'cara' : q < 0.66 ? 'techo' : q < 0.83 && far > 2.2 ? 'espaldas' : far > 4.5 ? 'corre' : 'cara'; L.ds = { k, t: 0, d, nx, nz, yaw, far, lock: k === 'cara' || k === 'techo' }; L.dsT = tm + rand(28, 50); ghost.visible = false; return true;
}
function doorStep(dt, U) {
  const c = L.ds, me = S.me, t0 = c.t; c.t += dt; const t = c.t, at = (x) => t0 < x && t >= x, end = (blk = 0.7) => { ghost.visible = false; ghost.rotation.z = 0; scareL.intensity = 0; U.hit.value = 0; L.ds = null; L.blk = blk; L.bkT = Math.max(L.bkT, 9); if (c.exit) act({ k: 'esc' }); else if (c.sed) { say('LE HAS CLAVADO EL SEDANTE', 'Tienes 40 segundos. Corre'); L.jolt = 0.3; } else snd.whisper({ x: me.x + Math.sin(L.yaw), z: me.z + Math.cos(L.yaw), y: 1.6 }); };
  if (c.k === 'cara' || c.k === 'techo') {
    const a = c.exit ? 0.75 : 0.42, g = damp(12, dt); L.yaw += wrap(c.yaw - L.yaw) * g; L.pitch += (0 - L.pitch) * g; if (at(a)) { snd.jump(); if (navigator.vibrate) navigator.vibrate([80, 40, 500]); } if (t < a) return; const q = t - a, len = c.exit ? 1.5 : 1.15; if (q > len) return end();
    const d2 = 0.62 - Math.min(1, q * 9) * 0.3 - clamp((q - 0.75) / 0.4, 0, 1) * 0.12, o = { hunt: 1, reach: 1, mouth: 1.25 + Math.sin(tm * 39) * 0.14, tilt: Math.sin(tm * 31) * 0.2 };
    if (c.k === 'cara') faceCam(dt, L.yaw, d2, o, 0.5, 0.05); else { ghost.rotation.order = 'YXZ'; cam.rotation.set(rand(-1, 1) * 0.045, L.yaw + rand(-1, 1) * 0.045, rand(-1, 1) * 0.05); ghost.visible = true; ghost.rotation.set(0, L.yaw, Math.PI); animMonster(ghost, Math.max(dt, 0.03), tm, { ...o, reach: 0 }); ghost.position.set(0, 0, 0); ghost.updateMatrixWorld(true); v3.set(0, 0.09, 0.03).applyMatrix4(ghost.userData.B.head.matrixWorld); const fx = -Math.sin(L.yaw), fz = -Math.cos(L.yaw), dd = d2 + 0.12; ghost.position.set(cam.position.x + fx * dd - v3.x, cam.position.y + 0.02 - v3.y, cam.position.z + fz * dd - v3.z); scareL.position.set(cam.position.x + fx * dd * 0.4, cam.position.y - 0.2, cam.position.z + fz * dd * 0.4); scareL.intensity = 0.9; }
    U.hit.value = q < 0.2 ? 1 : 0.25; L.fear = 1; return;
  }
  L.ae = Math.min(L.ae ?? 1, 0.4); const { d, nx, nz } = c; if (c.k === 'espaldas') { // de espaldas; gira solo la cabeza
    if (t < 0.3) return; if (!ghost.visible) { const f = Math.min(c.far, 2.6); ghost.position.set(d.x - nx * f, 0, d.z - nz * f); ghost.visible = true; ghost.rotation.set(0, Math.atan2(-nx, -nz), 0); snd.breath({ x: ghost.position.x, y: 2, z: ghost.position.z }); } const q = t - 0.3, near = Math.hypot(ghost.position.x - me.x, ghost.position.z - me.z); if (at(1.7)) for (let i = 0; i < 5; i++) setTimeout(() => snd.click(700 + i * 150), i * 70); animMonster(ghost, dt, tm, { tilt: 0.1 + sm(1.4, 2.2, q) * 0.5, look: sm(1.4, 2.3, q) * 2.8, mouth: sm(2, 2.5, q) * 0.7 }); L.fear = Math.max(L.fear, 0.6);
    if (near < 1.25 || q > 2.9) { snd.sting(); if (near < 1.9) { c.k = 'cara'; c.t = 0.3; c.lock = 1; c.yaw = L.yaw; ghost.visible = false; } else end(0.9); } return;
  }
  // corre hacia ti desde el fondo
  if (t < 0.35) return; if (!ghost.visible) { c.gx = d.x - nx * c.far; c.gz = d.z - nz * c.far; ghost.visible = true; snd.shriek({ x: c.gx, y: 2, z: c.gz }, 0.9); } const dx = me.x - c.gx, dz = me.z - c.gz, q = Math.hypot(dx, dz), v = t < 0.75 ? 0 : 7.5; c.gx += dx / q * v * dt; c.gz += dz / q * v * dt; ghost.position.set(c.gx, 0, c.gz); ghost.rotation.set(0, Math.atan2(dx, dz), 0); animMonster(ghost, dt, tm, { speed: v, hunt: 1, mouth: 1 }); if ((c.st = (c.st || 0) + v * dt) > 1.3) { c.st = 0; snd.thud(ghost.position); } L.fear = 1; if (q < 1.35) { c.k = 'cara'; c.t = 0.36; c.lock = 1; c.yaw = Math.atan2(-dx, -dz); ghost.visible = false; } else if (t > 3) end();
}
// ---------- aparece y desaparece mientras caminas
function blinkStep(dt) {
  const me = S.me; if (L.bk) { const b = L.bk; b.t -= dt; if (b.on) { ghost.rotation.y = Math.atan2(me.x - ghost.position.x, me.z - ghost.position.z); animMonster(ghost, dt, tm, { mouth: b.i === b.d.length ? 1.1 : 0.35, tilt: b.tilt, reach: b.i === b.d.length && b.d.length > 1 ? 1 : 0 }); } if (b.t > 0) return true;
    if (b.on) { ghost.visible = false; b.on = false; L.blk = 0.09; b.t = 0.28; if (b.i >= b.d.length) L.bk = null; return true; }
    const fx = -Math.sin(L.yaw), fz = -Math.cos(L.yaw); let ok = false; for (let d = b.d[b.i]; d > 1.7 && !ok; d -= 0.4) for (const o of [0, 0.5, -0.5]) { const x = me.x + fx * d - fz * o, z = me.z + fz * d + fx * o; if (W.nav[Math.floor(x / 0.5) + Math.floor(z / 0.5) * 108] && W.sight(me.x, me.z, x, z)) { ghost.position.set(x, 0, z); ok = true; break; } }
    b.i++; if (!ok) { L.bk = null; L.bkT = 3; return false; } const last = b.i === b.d.length; ghost.visible = true; b.on = true; L.ae = Math.min(L.ae ?? 1, clamp(Math.hypot(ghost.position.x - me.x, ghost.position.z - me.z) / 5, 0.1, 1) ** 1.5); b.tilt = rand(-0.8, 0.8); b.t = last ? rand(0.4, 0.65) : rand(0.3, 0.45); L.fear = Math.max(L.fear, 0.6); if (last && b.d.length > 1) { snd.sting(); snd.shriek({ x: ghost.position.x, z: ghost.position.z, y: 2 }, 0.45); L.jolt = 0.25; } else if (b.i === 1) { snd.breath({ x: ghost.position.x, z: ghost.position.z, y: 1.9 }); if (last) snd.sting(); } return true; }
  if (ghost.visible || S.mon.st === 2 || L.scare > 0 || me.hid >= 0) return false; if (L.sp > 0.8) L.bkT -= dt; if (L.bkT <= 0) { L.bkT = rand(13, 32); L.bk = { d: Math.random() < 0.35 ? [7.5, 4.6, 2.3] : [rand(2.8, 6.5)], i: 0, t: 0, on: false }; } return false;
}

// ---------- el susto: se acerca en silencio, se apaga todo, embiste, retrocede, vuelve y te traga
const SCARE = 5.6;
function startScare() {
  const me = S.me; if (L.ds) { L.ds = null; ghost.rotation.z = 0; } L.scare = SCARE; L.fl = false; closeNote(); L.sy = L.yaw; L.sroom = 0; L.bite = 0; document.body.classList.add('scare');
  for (const o of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.5, -2.5, 3.14]) { const y = L.yaw + o; let q = 0; while (q < 2.1 && W.sight(me.x, me.z, me.x - Math.sin(y) * (q + 0.35), me.z - Math.cos(y) * (q + 0.35))) q += 0.15; if (q > L.sroom + 0.25) { L.sroom = q; L.sy = y; } if (q >= 2) break; }
  L.sroom = clamp(L.sroom, 0.55, 1.75); snd.scare(); if (navigator.vibrate) navigator.vibrate([60, 500, 60, 400, 0, 500, 1300, 250, 1200]);
}
function scareStep(dt, U) {
  L.scare -= dt; const t = SCARE - L.scare, fx = -Math.sin(L.sy), fz = -Math.cos(L.sy); let d = 0.5, mouth = 0.1, reach = 0, tilt = 0.35, light = 0, shake = 0, dk = 0, hit = 0, dy = 0.02, hunt = 0, fov = 74, hx = 0;
  if (t < 1.6) { const k = t / 1.6; d = L.sroom - (L.sroom - Math.min(0.95, L.sroom)) * k; tilt = 0.15 + k * 0.75; mouth = k * 0.35; light = 0.32 * Math.min(1, t * 3) * (t > 1.1 && t < 1.18 ? 0.1 : 1); fov = 74 - k * 22; shake = 0.002; }
  else if (t < 2) { dk = 1; d = 0.4; reach = 1; mouth = 1.3; hunt = 1; }
  else if (t < 3.15) { const k = Math.min(1, (t - 2) * 7); d = 0.72 - k * 0.53; reach = 1; hunt = 1; mouth = 1.15 + Math.sin(t * 37) * 0.14; tilt = Math.sin(t * 29) * 0.2; light = 0.5; shake = 0.045; hit = t < 2.25 ? 1 : 0.25; fov = 82; }
  else if (t < 3.6) { const k = (t - 3.15) / 0.45; d = 0.19 + Math.sin(k * Math.PI * 0.5) * 0.32; reach = 1; hunt = 1; mouth = 0.5 + k * 0.4; tilt = -0.75 * k; light = 0.34; shake = 0.008; fov = 70; }
  else if (t < 4.75) { const k = t - 3.6, e = clamp((t - 4.3) / 0.45, 0, 1); d = 0.51 - Math.min(1, k * 8) * 0.33 - e * 0.09; reach = 1; hunt = 1; mouth = 1.5 + Math.sin(t * 41) * 0.12; tilt = Math.sin(t * 33) * 0.16 * (1 - e); light = 0.5 * (1 - e * 0.5); shake = 0.055; hit = k < 0.25 ? 1 : 0.3; fov = 84; dy = 0.02 + e * 0.1; dk = clamp((t - 4.62) * 9, 0, 1); }
  else if (t < 5.12 || t > 5.36) { dk = 1; mouth = 0.25; tilt = -0.5; }
  else { d = 0.2; mouth = 0.28; tilt = -0.5; light = 0.2; fov = 64; shake = 0.003; }
  monster.visible = false; ghost.visible = true; cam.position.y = 1.5; cam.rotation.set(rand(-1, 1) * shake, L.sy + rand(-1, 1) * shake, rand(-1, 1) * shake * 1.3); cam.fov = t < 1.6 ? fov : cam.fov + (fov - cam.fov) * 0.35; cam.updateProjectionMatrix();
  ghost.rotation.y = L.sy; animMonster(ghost, Math.max(dt, t > 1.6 ? 0.03 : 0.001), tm, { hunt, mouth, reach, tilt, look: hx }); ghost.position.set(0, 0, 0); ghost.updateMatrixWorld(true); v3.set(0, 0.09, 0.03).applyMatrix4(ghost.userData.B.head.matrixWorld); ghost.position.set(cam.position.x + fx * (d + 0.09) - v3.x, cam.position.y + dy - v3.y, cam.position.z + fz * (d + 0.09) - v3.z);
  const lz = Math.max(0.04, d * 0.42); scareL.position.set(cam.position.x + fx * lz - fz * 0.1, cam.position.y - 0.17 - d * 0.18, cam.position.z + fz * lz + fx * 0.1); scareL.intensity = light * (1.1 + d * 2.6); U.hit.value = hit; L.sfear = t < 1.6 ? 0.25 : 0.55; L.sdark = dk;
  if (L.scare <= 0) { ghost.visible = false; scareL.intensity = 0; U.hit.value = 0; document.body.classList.remove('scare'); if (S.mode === 'play') L.wakeD = 1; }
}
// ---------- cuadro
let T0 = 0, tm = 0, mt = 0, mLast = 0, ema = 16, resT = 0, cpuE = 4, capT = 0, upT = 0, upN = 0; const tcol = new THREE.Color(), qd = new THREE.Vector3(0, 0, -1), dq = new THREE.Quaternion(), tq = new THREE.Quaternion();
function sim(dt) { if (S.mode === 'play') { if (S.host) { S.T += dt; if (S.T > LIMITE && !S.agT) ev({ k: 'end', win: [...S.ps.values()].some((p) => p.esc), late: 1 }); } guardar(dt); if (S.host && !S.hm && [...S.ps.values()].some((p) => !home(p.z))) S.t += dt; liftSim(dt); local(dt); if (S.host) hostSim(dt); } netTick(dt); }
// qué se mueve cerca de una luz: si cambia de sitio, su sombra se vuelve a dibujar
const huella = (x, z, R) => { let h = 0; const s = (o, v) => { if (!v) return; const p = o.position; if (Math.hypot(p.x - x, p.z - z) < R) h += (Math.round(p.x * 40) * 73 + Math.round(p.z * 40) * 151 + Math.round(p.y * 40) * 17 + Math.round((o.rotation?.y || 0) * 12) * 7) % 1e6 + 1; }; s(monster, monster?.visible); s(ghost, ghost?.visible); for (const p of S.ps.values()) if (p.fig && p !== S.me) { s(p.fig, p.fig.visible); if (p.fig.visible && p.sp > 0.3 && Math.hypot(p.fig.position.x - x, p.fig.position.z - z) < R) h += tm * 60 | 0; } return h; };
function lampsUpdate(dt, cx, cz, N) {
  const casa = home(cz) && !!L.in; modoLuz(casa); const pool = casa ? bulbL : lampL; N ??= pool.length; const near = [], zn = zoneOf(cz); W.lamps.forEach((l, i) => {
    let v = 0, can = false; if (l.home !== undefined) { can = !!S.hm && !!(S.hl >> l.home & 1); v = can ? 1 : 0; } else if (l.lift !== undefined) { can = S.ch > 1 && l.lift === S.lift.f; v = can ? L.liftV ?? 1 : 0; W.lifts[l.lift].lz.material.color.setScalar(0.02 + v * 1.6); } else if (S.powered) { can = true; v = 0.55 + 0.45 * Math.sin(tm * 3.4 + l.x * 0.12); } else if (l.on || S.mode === 'play') { can = true; const a = Math.sin(tm * 1.3 + i * 9) * Math.sin(tm * 0.71 + i * 4); v = a > 0.35 ? (Math.sin(tm * 47 + i) * Math.sin(tm * 31 + i * 2) > 0 ? 1 : 0.08) : a < -0.72 ? 0.03 : 0.85; if (S.mode === 'play' && S.mon.st !== 5 && Math.hypot(S.mon.x - l.x, S.mon.z - l.z) < 7) v *= Math.random() < 0.18 ? 1 : 0.03; if (!l.on) v *= LZ.l; }
    l.v = v; if (l.home === undefined && l.lift === undefined) { tcol.set(S.powered ? 0xff1a0c : zn === 5 ? 0xffd09a : 0xd9efd6).multiplyScalar(v * 2.4 + 0.004); W.lampMesh.setColorAt(i, tcol); } if (!can) return; const d = des(l.z); if (d === null) return; { const X = l.x - cx, Z = l.z - d * PISO2 - cz, D = Math.hypot(X, Z, d * 3), q = ((i + (tm * 60 | 0)) % 9 === 0 || l.vs === undefined) ? (l.vs = d ? 1 : W.sight(cx, cz, l.x, l.z) ? 1 : 0) : l.vs; near.push([D - (pool.some((o) => o.lamp === l) ? 1.6 : 0) - (q ? 5 : 0) + (S.mode === 'play' ? 2.5 * (X * Math.sin(L.yaw) + Z * Math.cos(L.yaw)) / (D + 1) : 0), l]); } }); W.lampMesh.instanceColor.needsUpdate = true; if (S.hm || L.in) W.H.shade.forEach((a, i) => { for (const m of a) m.emissiveIntensity += ((S.hl >> i & 1 && S.hm ? 1.15 : 0.015) - m.emissiveIntensity) * damp(18, dt); for (const m of W.H.halo[i]) m.color.setScalar(a[0].emissiveIntensity * 0.34); });
  // cada luz se queda con su lámpara mientras siga entre las más cercanas; al cambiar, se apaga y se enciende poco a poco para que no dé saltos
  near.sort((a, b) => a[0] - b[0]); const want = near.slice(0, N).filter((q) => q[0] < 24).map((q) => q[1]);
  for (const o of pool) if (o.lamp) { const si = want.includes(o.lamp); o.f = clamp((o.f || 0) + (si ? dt / 0.3 : -dt / 0.22), 0, 1); if (!si && o.f <= 0) o.lamp = null; }
  for (const l of want) if (!pool.some((o) => o.lamp === l)) { const o = pool.find((q, i) => !q.lamp && i < N); if (!o) break; o.lamp = l; o.f = L.t0 > 0 ? 1 : 0; o.shadow.needsUpdate = true; o.py = NaN; }
  for (const o of pool) {
    const l = o.lamp; if (!l) { o.intensity = 0; continue; } const d = des(l.z) || 0, y = (casa ? 2.6 : l.y || 2.8) + d * 3, z = l.z - d * PISO2; if (o.position.x !== l.x || o.position.y !== y || o.position.z !== z) { o.position.set(l.x, y, z); o.target?.position.set(l.x, y - 2.8, z); o.shadow.needsUpdate = true; }
    const lf = l.lift !== undefined; if (!casa) o.color.set(lf ? 0xe8eee0 : S.powered ? 0xff2a14 : zn === 5 ? 0xffc88c : zn === 4 ? 0xcfdcf0 : 0xcfe4cf); o.intensity = l.v * (casa ? (LUZ[l.home] === 'k' ? 9.5 : 16) : lf ? 8 : S.powered ? 22 : zn > 3 ? 27 : 24) * o.f; if (o.castShadow && o.intensity > 0.3) { const h = huella(l.x, z, o.distance * 0.8); if (h !== o.hu) { o.hu = h; o.shadow.needsUpdate = true; } }
  }
}
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - T0) / 1000, c0 = performance.now(); T0 = now; const dt = Math.min(0.05, raw); tm += dt; step(dt); composer.render(dt); cpuE += (performance.now() - c0 - cpuE) * 0.06;
  // si la gráfica no llega, baja la resolución lo justo (y solo si el freno es la gráfica); la calidad es lo último que toca
  if (raw < 0.5) {
    if (resT >= 0) ema += (raw * 1000 - ema) * 0.07; resT += raw; capT = Math.max(0, capT - raw); if (resT > 1.2) {
      resT = 0; const o = resScale, busy = cpuE < ema * 0.62, low = weak ? 0.5 : 0.6; if (ema > 20.5 && busy) { if (resScale <= low + 0.005) { if (ema > 30 && qNow > 0 && ++lowT > 3) { qNow = qNow === 4 ? 2 : qNow - 1; resScale = weak ? 0.65 : 0.8; lowT = 0; setupGfx(); } } else { resScale = Math.max(low, resScale * clamp(Math.sqrt(16 / ema), 0.72, 0.94)); capT = 25; } } else { lowT = 0; if (ema < 17.4 && !capT) { resScale = Math.min(1, resScale * 1.05); if (resScale === 1 && qNow < cfg.q && upN < 2 && ++upT > 12) { upT = 0; upN++; qNow = qNow === 2 && cfg.q > 3 ? 4 : qNow + 1; resScale = weak ? 0.8 : 0.9; setupGfx(); } } }
      if (Math.abs(o - resScale) > 0.005) resize();
    }
  }
}
// cerca de la escalera se ven las dos plantas, cada una en su sitio; `des` dice cuánto hay que mover lo de la otra
const dosPisos = (x, z) => home(z) && (z < 100 ? x > 15 && x < 21 && z > 84 : x > 15.5 && x < 23.5 && z > 111);
const des = (z) => { const q = zoneOf(z), c = zoneOf(cam.position.z); return q === c ? 0 : L.dos && q === 3 && c === 2 ? 1 : L.dos && q === 2 && c === 3 ? -1 : null; }; // 1: está arriba, -1: está abajo, null: no se ve
function pisos() { const c = zoneOf(cam.position.z), a = !!S.me && !!L.in && dosPisos(cam.position.x, cam.position.z); L.dos = a; W.planta[1].position.set(0, a && c === 2 ? 3.02 : 0, a && c === 2 ? -PISO2 : 0); W.planta[0].position.set(0, a && c === 3 ? -3.02 : 0, a && c === 3 ? PISO2 : 0); return W.showZone(cam.position.x, cam.position.z, a); }
function step(dt) {
  sim(dt); const me = S.me, U = fin.uniforms; U.t.value = tm % 100; let fear = 0, dark = 0; const play = S.mode === 'play' || (S.mode === 'end' && me);
  for (let i = 0; i < 3; i++) { const q = W.levers[i], on = S.lev >> i & 1; q.a += (on - q.a) * damp(9, dt); q.piv.rotation.x = q.a * 1.35 - 0.05; q.lamp.material.color.set(q.c).multiplyScalar(on ? 2.4 : 0.25 + 0.2 * Math.sin(tm * 3)); q.mat.emissiveIntensity = on ? 0.5 : 0.12; }
  if (!casaLuz) for (const g of W.rejas) if (rejaVer(g, dt)) for (const o of lampL) if (o.lamp && Math.hypot(o.lamp.x - g.x, o.lamp.z - g.z) < 9) o.shadow.needsUpdate = true;
  for (const d of W.doors) { d.turn = Math.max(0, d.turn - dt); for (let i = 0; i < 2; i++) d.lev[i].rotation.z += ((d.turn > 0 ? 0.75 : 0) - d.lev[i].rotation.z) * damp(d.turn > 0 ? 26 : 9, dt); const g = d.open ? (d.turn > 0.28 ? d.ang : 1.75) : 0, a0 = d.ang; d.ang += (g - d.ang) * damp(d.open ? 5 : 8, dt); d.g.rotation.y = d.base + d.ang; if (Math.abs(d.ang - a0) > 0.0015) for (const o of casaLuz ? bulbL : lampL) if (o.lamp && Math.hypot(o.lamp.x - d.x, o.lamp.z - d.z) < 11) o.shadow.needsUpdate = true; }
  const M = S.mon; if (play) {
    if (!S.host && M.tx !== undefined) { const k = damp(11, dt); if (Math.abs(M.tz - M.z) > 6) { M.x = M.tx; M.z = M.tz; } M.x += (M.tx - M.x) * k; M.z += (M.tz - M.z) * k; M.r += wrap(M.tr - M.r) * k; }
    let view = me, tp = false; if (!alive(me) && L.scare <= 0) { const o = [...S.ps.values()].filter((p) => p !== me && alive(p)); if (o.length) { view = o[L.spec % o.length]; tp = true; $('pr').hidden = false; $('prT').textContent = 'Viendo a ' + view.name + ' · cambiar'; $('prB').style.width = 0; } }
    const eyeT = me.down ? 0.3 : me.hid >= 0 ? 1.6 : L.cr ? 0.95 : 1.65; L.eye += (eyeT - L.eye) * damp(me.down ? 4 : 9, dt);
    if (me.hid >= 0) { L.yaw = L.lockYaw + clamp(wrap(L.yaw - L.lockYaw), -0.7, 0.7); L.pitch = clamp(L.pitch, -0.5, 0.4); }
    const b = Math.min(1, L.sp / 2.4), br = Math.sin(tm * 1.5) * 0.008 * (1 + (1 - L.st) * 2.5); L.jolt = Math.max(0, (L.jolt || 0) - dt);
    if (tp) { cam.position.set(view.x, (view.cr ? 0.95 : view.down ? 0.4 : 1.65) + (home(view.z) ? alt(view.x, view.z) : 0), view.z); cam.rotation.set(view.pitch, view.yaw, 0); } else { const oz = me.hid >= 0 ? 0.42 : 0; cam.position.set(me.x + Math.cos(L.bob * Math.PI / 1.0) * 0.022 * b * Math.cos(L.yaw) - Math.sin(L.yaw) * oz, L.eye + (L.fy || 0) + Math.abs(Math.sin(L.bob * Math.PI)) * 0.042 * b + br, me.z - Math.cos(L.yaw) * oz); cam.rotation.set(L.pitch + br * 0.4 + rand(-1, 1) * L.jolt * 0.05, L.yaw + rand(-1, 1) * L.jolt * 0.05, (me.down ? 0.55 : 0) + Math.sin(L.bob * Math.PI) * 0.0055 * b); }
    const fov = 74 + (L.sp > 3.4 ? 6 : 0); cam.fov += (fov - cam.fov) * damp(5, dt); if (L.pz) { const z = L.pz, m = z.p.m, e = z.e || 0; const D = PZD * (m.k || 1); v3.set(m.x + Math.sin(m.ry) * D, m.y ?? 1.45, m.z + Math.cos(m.ry) * D); cam.position.lerp(v3, e); cam.rotation.set(L.pitch, L.yaw, 0); cam.fov = 74 + (pzFov() * 180 / Math.PI - 74) * e; } cam.updateProjectionMatrix(); if (!panels.busy) for (const p of panels) if (p) { p.g.visible = p.on && (!p.m.tmp || p === L.pz?.p) && zoneOf(p.m.z) === zoneOf(cam.position.z); if (p !== L.pz?.p) p.mat.color.setScalar(p.i >= 10 && p.i < 20 ? 0.42 : (p.i === 9 && !S.powered) || (p.i > 19 && !misToca(p.i)) ? 0.03 : p.ok ? 0.16 : 0.34 + 0.06 * Math.sin(tm * 2 + p.i)); }
    monster.visible = M.st !== 5 && zoneOf(M.z) === zoneOf(cam.position.z); monster.position.set(M.x, 0, M.z); monster.rotation.y = M.r; const md = zoneOf(M.z) !== zoneOf(cam.position.z) ? 99 : Math.hypot(M.x - cam.position.x, M.z - cam.position.z), ms = W.sight(M.x, M.z, cam.position.x, cam.position.z);
    M.gol = Math.max(0, (M.gol || 0) - dt); if (M.st !== 5) { animMonster(monster, dt, tm, M.gol > 0 ? { speed: 0, hunt: 1, look: Math.sin(tm * 9) * 0.25, mouth: 1.15, reach: 1, tilt: Math.sin(tm * 23) * 0.16 } : { speed: M.sp, hunt: M.st === 2 ? 1 : 0, look: M.st === 2 ? 0 : Math.sin(tm * 0.8) * 0.6, mouth: M.st === 2 ? 0.8 : 0.15 }); mt += M.sp * dt; if (mt > (M.st === 2 ? 1.35 : 0.85)) { mt = 0; if (md < 26) snd.thud({ x: M.x, z: M.z, y: 0.1 }, !ms); } mLast -= dt; if (mLast <= 0) { mLast = M.st === 2 ? 1.6 : rand(3, 6); if (md < 20) M.st === 2 || Math.random() < 0.4 ? snd.growl({ x: M.x, z: M.z, y: 2 }, M.st === 2 ? 0.8 : 0.45, !ms) : snd.breath({ x: M.x, z: M.z, y: 2 }, !ms); } fear = clamp(1 - md / (ms ? 13 : 7), 0, 1); if (M.st === 2 && md < 22) fear = Math.max(fear, 0.45); }
    const hunted = M.st === 2 && md < 24 && S.mode === 'play'; snd.danger(hunted && L.scare <= 0 ? 0.13 + 0.2 * clamp(1 - md / 16, 0, 1) : 0); L.heart -= dt; if (fear > 0.12 && L.heart <= 0 && L.scare <= 0) { snd.heart(0.25 + fear * 0.7); L.heart = 1.05 - fear * 0.6; }
    hallucinate(dt);
    for (const p of S.ps.values()) { if (p === me) continue; const k = damp(13, dt); if (!S.host) { if (Math.abs(p.tz - p.z) > 6) { p.x = p.tx; p.z = p.tz; } p.x += (p.tx - p.x) * k; p.z += (p.tz - p.z) * k; } p.yaw += wrap(p.ty - p.yaw) * k; const f = p.fig; if (!f) continue; p.vx ??= p.x; p.vz ??= p.z; if (Math.abs(p.z - p.vz) > 6) { p.vx = p.x; p.vz = p.z; } p.vx += (p.x - p.vx) * k; p.vz += (p.z - p.vz) * k; const ds = des(p.vz), oy = (ds || 0) * 3 + (home(p.vz) ? alt(p.vx, p.vz) : 0), oz = -(ds || 0) * PISO2; p.oy = oy; p.oz = oz; f.position.set(p.vx, oy, p.vz + oz); f.rotation.order = 'YXZ'; if (p.per) { p.by ??= p.yaw; const q = wrap(p.yaw - p.by); if (p.sp > 0.3 || p.gira) { p.by += q * damp(p.sp > 0.3 ? 9 : 6, dt); if (Math.abs(q) < 0.08) p.gira = 0; } else if (Math.abs(q) > 0.75) p.gira = 1; f.rotation.y = p.by + Math.PI; } else f.rotation.y = p.yaw + Math.PI; const vis = !p.esc && p.hid < 0 && !(tp && p === view) && L.cin?.k !== 'puerta' && ds !== null; f.visible = vis; if (p.per) { const li = p.fl && up(p) && !home(p.vz); if (vis) { p.per.mueve(dt, { speed: p.sp, crouch: p.cr, down: +p.down, pitch: p.pitch, giro: wrap(p.yaw - p.by), linterna: li ? 1 : 0, habla: p.bubT > 0 || (p.voz || 0) > 0.02 ? 1 : 0 }); if (p.tor) { p.tor.visible = p.per.li > 0.4 && !p.down; if (p.tor.visible) enMano(p); } } else if (p.tor) p.tor.visible = false; } else animHuman(f, dt, { speed: p.sp, crouch: p.cr, down: +p.down, pitch: p.pitch, suelo: oy }); const on = p.fl && up(p) && p.hid < 0 && !p.esc && !home(p.vz); p.light.intensity = on ? 80 : 0; p.light.visible = !p.esc; const h = p.cr ? 0.85 : 1.25, dx = -Math.sin(p.yaw) * Math.cos(p.pitch), dy = Math.sin(p.pitch), dz = -Math.cos(p.yaw) * Math.cos(p.pitch); p.light.position.set(p.vx + dx * 0.35, h, p.vz + dz * 0.35); if (p.tor?.visible) p.light.position.set(p.tor.position.x + dx * 0.19, p.tor.position.y + dy * 0.19, p.tor.position.z + dz * 0.19); p.light.target.position.set(p.light.position.x + dx * 5, p.light.position.y + dy * 5, p.light.position.z + dz * 5); p.cone.visible = on && !(tp && p === view); p.cone.position.copy(p.light.position); p.cone.lookAt(p.light.target.position); p.tag.visible = vis && p.id !== view.id; p.tag.position.set(p.vx, (p.down ? 0.75 : p.cr ? 1.5 : 1.98) + oy, p.vz + oz); if (p.sp > 0.4 && !p.cr) { p.foot += p.sp * dt; if (p.foot > (p.sp > 3 ? 1.45 : 0.95)) { p.foot = 0; if (zoneOf(p.vz) === zoneOf(cam.position.z) || (p.vz < 76 && cam.position.z < 76)) snd.foot({ x: p.vx, z: p.vz, y: 0.1 }, p.sp > 3, below(p.vz) !== below(cam.position.z), below(p.vz)); } } }
    L.blk = Math.max(0, (L.blk || 0) - dt); let fk = 1; if (L.blk > 0) fk = Math.random() < 0.35 ? 0.7 : 0; else if (M.st !== 5 && md < 7.5 && Math.random() < (1 - md / 7.5) * 0.35) fk = rand(0, 0.5); L.flick += (fk - L.flick) * 0.6;
    const on = me.fl && L.scare <= 0 && !(L.ds?.lock && L.ds.t > 0.4); flash.intensity = 0; dq.copy(cam.quaternion); if (tq.lengthSq() < 0.5) tq.copy(dq); tq.slerp(dq, damp(15, dt)); qd.set(0, 0, -1).applyQuaternion(tq); flash.position.copy(cam.position).add(v3.set(-0.09, -0.085, -0.33).applyQuaternion(cam.quaternion)); v4.copy(cam.position).addScaledVector(qd, 7).add(v3.set(Math.sin(tm * 0.9) * 0.05, Math.cos(tm * 1.25) * 0.06, 0)); flash.target.position.copy(v4);
    let hd = 9; for (let q = 0.45; q < 9; q += 0.3) { const x = cam.position.x + qd.x * q, z = cam.position.z + qd.z * q, y = cam.position.y + qd.y * q; if (y < 0.05 || y > 2.95 || W.cols.some((c) => y < c.h && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) || !W.sight(cam.position.x, cam.position.z, x, z)) { hd = q; break; } } { let near = hd; for (const o of [monster, ghost, ...[...S.ps.values()].map((p) => p.fig)]) if (o?.visible) { const dx = o.position.x - cam.position.x, dz = o.position.z - cam.position.z, d = Math.hypot(dx, dz); if ((dx * qd.x + dz * qd.z) / (d || 1) > 0.88) near = Math.min(near, d); } if (W.nRejas()) { const f = 9, i = W.reja(cam.position.x, cam.position.z, cam.position.x + qd.x * f, cam.position.z + qd.z * f); if (i >= 0) { const g = W.rejas[i], e = g.hor ? Math.abs((g.z - cam.position.z) / (qd.z || 1e-3)) : Math.abs((g.x - cam.position.x) / (qd.x || 1e-3)); near = Math.min(near, e * 1.5); } } L.ae = (L.ae ?? 1) + (Math.min(1, 0.036 * Math.max(0.16, near - 0.3) ** 1.7 + 0.001) - (L.ae ?? 1)) * damp(near < (L.nr ?? 9) ? 9 : 4, dt); L.nr = near; flash.intensity *= L.ae; } bounce.position.set(cam.position.x - qd.x * 0.35, cam.position.y + 0.55, cam.position.z - qd.z * 0.35); bounce.intensity = L.scare > 0 || L.ds?.lock && L.ds.t > 0.4 ? 0 : LZ.b * LZ.x * (0.25 + 0.75 * L.flick);
    const D = dust.material.uniforms; D.c.value.copy(cam.position); D.o.value.copy(flash.position); D.d.value.copy(qd); D.t.value = tm; D.i.value = on ? L.flick : 0;
    flash.shadow.autoUpdate = flash.intensity > 0.5; snd.listener(cam.position.x, cam.position.y, cam.position.z, -Math.sin(cam.rotation.y), -Math.cos(cam.rotation.y));
    if (L.scare > 0) {
      scareStep(dt, U); fear = L.sfear; dark = L.sdark;
    } else if (L.ds) { doorStep(dt, U); dark = Math.max(L.wakeD || 0, 0); } else { const f = L.in && !L.cin; scareL.intensity = f && zoneOf(cam.position.z) === 2 && hecho('fuego', 5) ? 2.4 + Math.sin(tm * 11) * 0.3 + Math.sin(tm * 17.3) * 0.35 + Math.sin(tm * 5.1) * 0.25 : 0; if (f) scareL.position.set(...W.H.firePos); U.hit.value = me.down && !me.dead ? 0.3 + 0.2 * Math.sin(tm * 3) : 0; L.wakeD = Math.max(0, (L.wakeD || 0) - dt * 0.6); dark = Math.max(L.wakeD, me.down && !tp ? 0.35 : 0); if (S.mode === 'end' && !me.esc && !S.ps.size) dark = 1; }
    if (MIM.on && L.cin?.k !== 'mimo') MIM.corta(); if (L.cin) cinStep(dt, U); posterStep(dt); dark = Math.max(dark, L.cdark * (L.cin ? 1 : 0)); handsStep(dt, (!L.cin || MIM.on) && !L.pz && !tp && up(me) && me.hid < 0 && L.scare <= 0 && !L.ds?.lock && S.mode === 'play', on); sangreStep(dt); gritosStep(dt); relojStep(); liftVer(dt); misVer(dt); for (const p of S.ps.values()) if (p.bub) { p.bubT -= dt; p.bub.visible = p.bubT > 0 && !!p.fig?.visible; p.bub.position.set(p.vx ?? p.x, (p.down ? 0.75 : 2.12) + (p.oy || 0), (p.vz ?? p.z) + (p.oz || 0)); } if (L.in) { catStep(dt); if (zoneOf(cam.position.z) === 2) { W.H.fire.forEach((m, i) => { m.scale.set((Math.sin(tm * (3 + i) + i * 5) > 0 ? 1 : -1) * (0.9 + 0.2 * Math.sin(tm * 9 + i)), 0.75 + 0.4 * Math.abs(Math.sin(tm * (6 + i) + i * 2)), 1); });  } } markStep(); L.t0 = Math.max(0, (L.t0 || 0) - dt); if (pisos() || L.salto) { if (!L.in) L.t0 = 0.15; L.salto = 0; for (const o of [...lampL, ...bulbL]) o.shadow.needsUpdate = true; }
    if (S.mode === 'play' && !AR?.on) lampsUpdate(dt, cam.position.x, cam.position.z); U.hid.value += ((me.hid >= 0 && L.scare <= 0 ? 1 : 0) - U.hid.value) * damp(12, dt);
  } else if (AR?.on) { hands.visible = false; if (yo) yo.g.visible = false; handL.intensity = 0; cat.visible = ghost.visible = monster.visible = false; torch.visible = false; for (const p of panels) if (p) p.g.visible = false; flash.intensity = bounce.intensity = scareL.intensity = 0; dust.material.uniforms.i.value = 0; U.hid.value = U.hit.value = U.lid.value = 0; } else { // escena del menú
    modoLuz(false); if (yo) yo.g.visible = false;    hands.visible = false; handL.intensity = 0; cat.visible = false; W.showZone(4, 34); for (const p of panels) if (p) p.g.visible = false; const a = Math.sin(tm * 0.9) * Math.sin(tm * 0.37 + 1); cam.position.set(3.2 + Math.sin(tm * 0.11) * 0.12, 1.5 + Math.sin(tm * 0.6) * 0.012, 34.5); cam.rotation.set(0.01 + Math.sin(tm * 0.23) * 0.008, -Math.PI / 2 + Math.sin(tm * 0.17) * 0.02 + (innerWidth > 800 ? 0.2 : 0), 0); cam.fov = 44; cam.updateProjectionMatrix(); flash.intensity = bounce.intensity = scareL.intensity = 0; ghost.visible = true; monster.visible = false; ghost.position.set(14.8, 0, 34.7); ghost.rotation.y = -Math.PI / 2; animMonster(ghost, dt, tm, { mouth: 0.1, look: Math.sin(tm * 0.4) * 0.25 }); lampsUpdate(dt, 13, 34.5, 3); const v = a > 0.3 ? (Math.random() < 0.5 ? 1 : 0.05) : a < -0.45 ? 0 : 0.9; { const o = lampL[3]; o.lamp = null; o.f = 1; o.angle = 1.02; o.distance = 9; if (o.position.x !== 13.5 || o.position.z !== 34.5) { o.position.set(13.5, 2.8, 34.5); o.target.position.set(13.5, 0, 34.5); o.shadow.needsUpdate = true; } o.intensity = 60 * v; o.color.set(0xcfe4cf); } dust.material.uniforms.i.value = 0; U.hid.value = U.hit.value = U.lid.value = 0;
  }
  for (const [id, v] of voices) { const p = S.ps.get(id); if (!p) continue; const q = play && alive(p) && alive(me) ? [p.x, 1.6, p.z] : [cam.position.x, cam.position.y, cam.position.z - 0.5]; v.pn.positionX.value = q[0]; v.pn.positionY.value = q[1]; v.pn.positionZ.value = q[2]; }
  const hm = play && home(cam.position.z), hq = hm ? LUZ.indexOf(roomAt(cam.position.x, cam.position.z)) : -1, hs = hm && S.hm ? (S.hl >> hq & 1 ? 1 : 0.17 * Math.min(3, bits(S.hl))) : 0, lo = play && below(cam.position.z), z4 = play && zoneOf(cam.position.z) > 3 ? zoneOf(cam.position.z) : 0; hemi.intensity += ((L.cin?.k === 'despertar' ? 4.5 : hm ? 0.13 + hs * 0.86 : play && me.hid >= 0 ? 3 : play ? LZ.x * (S.powered ? (z4 ? 1.9 : 1.3) : lo ? LZ.a : z4 === 5 ? 4.6 : LZ.h) * (0.45 + 0.55 * Math.min(1, L.flick)) : 0.2) - hemi.intensity) * damp(5, dt);
  hemi.color.set(hm ? (hs > 0.5 ? 0xffe0bc : 0x7f8fb0) : S.powered && play ? 0xb04a3c : lo ? 0x6f8f62 : z4 === 5 ? 0x9a8468 : z4 === 4 ? 0x7f94bc : 0x6c86a8); hemi.groundColor.set(hm ? (hs > 0.5 ? 0xe0c8a8 : 0x4a4a50) : 0x3a342c); scene.fog.density += ((hm ? 0.012 : lo ? 0.085 : z4 === 5 ? 0.062 : 0.05) - scene.fog.density) * damp(3, dt); W.water.normalMap.offset.set(tm * 0.02 % 1, tm * 0.013 % 1); if (lo && Math.random() < dt * 0.9) snd.drip({ x: cam.position.x + rand(-9, 9), z: cam.position.z + rand(-9, 9), y: 0.1 });
  if (AR?.on) { AR.paso_(dt); hands.visible = false; if (yo) yo.g.visible = false; hemi.intensity = 0.95; hemi.color.set(0xffe6c8); hemi.groundColor.set(0xd8c0a0); scene.fog.density = 0.01; dark = 0; fear = 0; L.fear = 0; }
  L.fear += (fear - L.fear) * damp(4, dt); U.fear.value = L.fear * 0.8; U.dark.value = dark;
}
function menuScene() { for (const d of W.doors) setDoor(d, false, true); for (const i of S.items) i.m.visible = false; }

// ---------- arranque
(async () => {
  const say = async (t) => { performance.mark('carga ' + t); $('ld').textContent = t; await new Promise((r) => setTimeout(r, 30)); };
  try {
    await say('Levantando el hospital…'); const T = makeTextures(cfg.q >= 2, weak ? 4 : 8); await new Promise((r) => setTimeout(r, 60)); W = buildWorld(scene, T); W.T = T; noteG = new THREE.Group(); { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: paperTex(), emissive: 0x2a2618, side: THREE.DoubleSide })); m.position.y = 0.008; noteG.add(m); }
    for (const s of W.spots) { const i = W.near(s.x, s.z); s.ok = i >= 0 && Math.hypot((i % 108) * 0.5 + 0.25 - s.x, Math.floor(i / 108) * 0.5 + 0.25 - s.z) < 1.55; }
    await say('Despertándola…'); monster = makeMonster(T); ghost = makeMonster(T); hands = makeHands(T); cam.add(hands, hands.userData.P); hands.visible = hands.userData.P.visible = false; torch = hands.userData.L.clone(); torch.children.slice(0, 1).forEach((o) => torch.remove(o)); torch.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); torch.position.set(33, 1.185, 38.3); torch.rotation.set(0, 1.16, 0); torch.scale.setScalar(1); { const l = new THREE.Mesh(new THREE.CircleGeometry(0.031, 24).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0xfff0c8 })); l.position.z = -0.1675; torch.add(l); } torch.visible = false; cat = makeCat(T); cat.visible = false; scene.add(cat); personasP.then(cargaGato).then((si) => { if (!si) return; michi = new Gato(weak ? 12 : 20); scene.remove(cat); cat = michi.g; cat.visible = false; scene.add(cat); MIM = creaMimos({ L, S, C, cam, keys, joy, W, snd, damp, wrap, touch: () => touch, gato: () => michi, acto: (i) => act({ k: 'hm', i }), alto: () => L.eye ?? 1.65 }); }); scene.add(monster, ghost); monster.visible = false; dust = makeDust(); setupGfx(); pintaSangre(); await say('Revelando fotografías…'); await T.ready; await say('Encendiendo las luces…'); try { renderer.setRenderTarget(composer.renderTarget1); const c = renderer.compileAsync(scene, cam); renderer.setRenderTarget(null); await c; } catch {}
    // un vistazo a cada zona en pequeño: sube las texturas ahora y no a mitad de partida
    if (cfg.q > 3) nitidez(true); { composer.setSize(128, 72); monster.visible = ghost.visible = hands.visible = cat.visible = true; for (const [x, z, a] of [[13, 34.5, 1.5], [22, 10.5, -1.5], [30, 63, 0], [6, 90, -1], [16, 112.5, 1.5], [22.5, 136.5, 1.57], [22.5, 203, -1.57], [28.5, 40, 0]]) { cam.position.set(x, 1.6, z); cam.rotation.set(0, a, 0); W.showZone(x, z, home(z)); modoLuz(home(z)); renderer.shadowMap.needsUpdate = true; composer.render(0.016); await new Promise((q) => setTimeout(q)); } monster.visible = ghost.visible = hands.visible = cat.visible = false; resize(); }
    AR = creaArmario({ scene, cam, W, snd, modoLuz, bulbL, damp }); performance.mark('carga menú'); bind(); S.mode = 'menu'; verCont(); show('menu'); menuScene();
    personasP.then((ok) => { gente = ok; if (!ok) return; document.body.classList.add('gente'); misManos(); for (const p of S.ps.values()) if (p.fig) { unfigure(p); figure(p); } });
    const bg = () => { if (document.hidden && (S.mode === 'play' || S.mode === 'lobby' || S.mode === 'end')) sim(0.1); }; try { const wk = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),100)']))); wk.onmessage = bg; wk.onerror = () => setInterval(bg, 100); } catch { setInterval(bg, 100); }
    if (new URLSearchParams(location.search).has('debug')) window.__sim = sim, window.G = { comando, manda, salta, nivelDe, PORTS, roomAt, NAMES, grafica: () => [qNow, +resScale.toFixed(2), +ema.toFixed(1), +cpuE.toFixed(1)], get michi() { return michi; }, get MIM() { return MIM; }, mimar, misShow, mhecho, misTxt, micro, LIFT, MIS, zoneOf, homeShow, homeTxt, hecho, voices, S, L, W, cam, startScare, typeKey, wakeUp, hands, handL, step, keys, renderer, get AR() { return AR; }, get yo() { return yo; }, get gente() { return gente; }, miLook, abreArmario, Persona, limpiaLook, lookAzar, texturasListas, composer, LZ, anim: animMonster, hostAct, act, begin, scene, monster, ghost, cat, C, torch, flash, hemi, panels, posters, lampL, makePlan, syncLocks, doorScare, openPz, closePz, input, goalTxt, drawMap, toggleMap, pick, setDoor, hud, lockOf, has, open, alt, dosPisos, bulbL, THREE, get composerNow() { return composer; }, setScale(s) { resScale = s; resize(); } };
    requestAnimationFrame((n) => { T0 = n; resT = -1.5; ema = 16; frame(n); });
  } catch (e) { console.error(e); $('ld').textContent = 'Tu navegador no puede arrancar el juego en 3D. Activa la aceleración por hardware o prueba con Chrome, Edge o Firefox. (' + e.message + ')'; }
})();
