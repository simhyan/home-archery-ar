// 증강현실 합성 엔진: 카메라 영상 → 몸·사람 영역 → 바닥·거리·조명 추정 → 3D를 사람 앞뒤로 나누어 그리기
// 그리는 순서: ① 카메라 영상 ② 사람보다 먼 3D(그림자 포함) ③ 사람만 오려 덮기 ④ 사람보다 가까운 3D
import * as T from './lib/three.module.js';
import { openCamera } from './pose.js';
import { edgeUniforms, manFrag, ManEdge } from './manedge.js?v=23';
const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21', Q = new URLSearchParams(location.search);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, damp = (dt, tau) => 1 - Math.exp(-dt / tau);
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export class Euro { // 떨림은 줄이고 빠른 움직임은 그대로 두는 거르개(One-Euro)
  constructor(min = 1.5, beta = 8) { this.min = min; this.beta = beta; this.x = null; this.dx = 0; this.t = 0; }
  f(x, t) {
    if (this.x === null || t - this.t > 0.4) { this.x = x; this.dx = 0; this.t = t; return x; }
    const dt = Math.max(1e-3, t - this.t), a = c => { const r = 2 * Math.PI * c * dt; return r / (r + 1); }; this.t = t;
    this.dx += ((x - this.x) / dt - this.dx) * a(1); this.x += (x - this.x) * a(this.min + this.beta * Math.abs(this.dx)); return this.x;
  }
}

// ───────── 화면과 3D ─────────
// 세계 배경(grd)과 3D가 같은 곡선으로 나가야 한 카메라로 찍은 것처럼 보인다. 진짜 거실과 사람에는 쓰지 않는다
const GRD = 'c=mix(c,c*c*(3.-2.*c),.30); return max(c-.018,0.)*1.018;', GRD3 = 'return mix(c,c*c*(3.-2.*c),.10);'; // GRD: 셈으로 그린 바다에만. GRD3: 3D 물건. 배경이 사진이 된 뒤로는 3D만 눌러 까맣게 떴다
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 grdLin(vec3 c){ ${GRD3} } vec3 CustomToneMapping( vec3 color ) { return pow(grdLin(pow(ACESFilmicToneMapping(color),vec3(1./2.2))),vec3(2.2)); }`);
/* 맞힌 순간의 금빛: 모든 3D 재질이 함께 읽는 값 하나(눈에서 본 빛의 자리 셋, 세기). Float32Array는 재질마다 베껴지지 않고 하나를 같이 쓴다. 세기가 0이면 셈하지 않는다 */
const wGlow = new Float32Array(4); T.ShaderLib.physical.uniforms.wGlow = { value: wGlow }; const wHue = new Float32Array([1, .60, .24]); T.ShaderLib.physical.uniforms.wHue = { value: wHue };
T.ShaderChunk.lights_physical_pars_fragment = 'uniform vec4 wGlow; uniform vec3 wHue;\n' + T.ShaderChunk.lights_physical_pars_fragment;
T.ShaderChunk.opaque_fragment = `#ifdef STANDARD
if(wGlow.w>0.){ vec3 glv_=wGlow.xyz+vViewPosition; float gld_=max(length(glv_),.05), glk_=wGlow.w*clamp((dot(normal,glv_/gld_)+.25)/1.25,0.,1.)*exp(-gld_*.42)*smoothstep(.15,.80,gld_)/(1.+1.4*dot(diffuseColor.rgb,vec3(.3,.6,.1)));
#ifdef USE_AOMAP
glk_*=mix(.5,1.,ambientOcclusion);
#endif
outgoingLight+=diffuseColor.rgb*wHue*glk_; }
#endif
` + T.ShaderChunk.opaque_fragment;
export const renderer = new T.WebGLRenderer({ canvas: document.querySelector('#gl'), antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('shot') });
renderer.autoClear = false; renderer.debug.checkShaderErrors = Q.has('shader') ? Q.get('shader') !== '0' : /^(localhost|127\.)/.test(location.hostname); /* 셰이더 검사는 만들 때만: 검사가 그리기를 멈춰 세운다 */ renderer.toneMapping = T.CustomToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
export const scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 16 / 9, 0.05, 40);
export const sun = new T.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 9; scene.add(sun, sun.target);
{ const c = sun.shadow.camera; c.left = c.bottom = -4.6; c.right = c.top = 4.6; c.near = 0.5; c.far = 22; }
// 그림자만 받는 투명한 바닥(실제 거실 바닥 자리에 놓인다)
// 잎·풀처럼 투명도로 오려 그리는 재질: 딱 자르면 가장자리가 계단이 된다. 이미 켜 둔 여러 점 그리기(MSAA)에 투명도를 태워 매끈하게 한다
{ const P = T.Material.prototype, d = Object.getOwnPropertyDescriptor(P, 'alphaTest'); if (d?.set) Object.defineProperty(P, 'alphaTest', { configurable: true, get: d.get, set(v) { d.set.call(this, v); if (v > 0 && this.isMeshStandardMaterial && !this.transparent) this.alphaToCoverage = true; } }); }
// 땅·벽·사진 속 물건에 지는 그림자만 곱게: 찍어 보는 점을 늘려 알갱이 무늬를 없애고, 물체에서 멀어질수록 번지게 하고, 풀·모래의 잔높이만큼 끝을 흐트러뜨린다
export const casters = { value: Array.from({ length: 4 }, () => V3(99, 99, 0)) }, fine = { value: 12 }, rough_ = { value: V3(0, 1, 1) }; // casters: 그림자를 지는 것의 자리(x, z)와 반지름, rough_: 잔높이(m)와 가로·세로 촘촘함
const SOFT = T.ShaderChunk.shadowmap_pars_fragment.replace(/vec2 radius = shadowRadius \* texelSize;\s*float phi = [^;]+;\s*shadow = \([\s\S]*?\) \* 0\.2;/, `float pn_=9.; for(int i=0;i<4;i++) pn_=min(pn_,max(0.,distance(Pw_,uCast[i].xy)-uCast[i].z)); vec2 radius=shadowRadius*texelSize*mix(.55,3.2,smoothstep(.05,2.5,pn_));
  float phi=interleavedGradientNoise(gl_FragCoord.xy)*PI2; shadowCoord.xyz+=vUp_*(vn_(Pw_*uRg.yz)*.65+vn_(Pw_*uRg.yz*2.3+7.)*.35)*uRg.x; shadow=0.; for(int i=0;i<uFine;i++) shadow+=texture(shadowMap,vec3(shadowCoord.xy+vogelDiskSample(i,uFine,phi)*radius,shadowCoord.z)); shadow/=float(uFine);`);
export const softShadow = (s, at) => { // s: onBeforeCompile이 준 셰이더, at: 이 점의 세계 좌표(vec3)를 주는 글
  s.uniforms.uCast = casters; s.uniforms.uFine = fine; s.uniforms.uRg = rough_; s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vUp_; void main() {\n#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0\n vUp_=(directionalShadowMatrix[0]*vec4(0.,1.,0.,0.)).xyz;\n#else\n vUp_=vec3(0.);\n#endif\n');
  s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', 'uniform vec3 uCast[4],uRg; uniform int uFine; varying vec3 vUp_; vec2 Pw_; float h2_(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float vn_(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2_(i),h2_(i+vec2(1.,0.)),f.x),mix(h2_(i+vec2(0.,1.)),h2_(i+vec2(1.,1.)),f.x),f.y); }\n' + SOFT);
  if (at) s.fragmentShader = s.fragmentShader.replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );', `Pw_=(${at}).xz; gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );`);
};
const ROUGH = { dino: [0, 1, 1], sea: [0.022, 9, 9], moon: [0.016, 22, 22], animal: [0.075, 44, 12], magic: [0.055, 48, 18] };
export const floor = new T.Mesh(new T.PlaneGeometry(20, 14, 1, 28).rotateX(-Math.PI / 2).translate(0, 0, -6), new T.ShadowMaterial({ opacity: 0.5, color: 0x120c08 })); floor.receiveShadow = true; floor.renderOrder = -5; floor.material.depthWrite = false; floor.material.blending = T.CustomBlending; scene.add(floor);

// ───────── 물속: 카메라 화면의 바닥과 벽 자리를 어림해 물빛·물결 빛무늬·햇살을 입힌다 ─────────
const texR = (u, srgb, done) => { const L = new T.TextureLoader(), again = n => () => n && setTimeout(() => L.load(u, x => { t.image = x.image; t.needsUpdate = true; done?.(x); }, undefined, again(n - 1)), 2500), t = L.load(u, x => { done?.(x); if (!t.userData.dead) renderer.initTexture(t); }, undefined, again(6)); t.addEventListener('dispose', () => t.userData.dead = 1); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.NoColorSpace; return t; };
export const water = { on: false, want: 0, lvl: 0, W: { wet: { value: 0 }, lvl: { value: 0 }, tm: { value: 0 }, open: { value: 0 }, view: { value: new T.Vector4(0.5, 1.77, 0, 1) }, cau: { value: null }, sand: { value: null }, uFar: { value: null }, uK: { value: null }, uIV: { value: null }, sd: { value: new T.Vector3(0, 1, 0) }, far: { value: 0 } } };
export const CAU = `uniform float wet,lvl,tm; uniform sampler2D cau; float ca(vec2 p){ p+=.035*sin(p.yx*3.1+tm*.6); float a=texture2D(cau,p*.62+vec2(tm*.021,tm*.013)).r, b=texture2D(cau,p.yx*vec2(-.47,.47)+vec2(tm*.016,-tm*.022)).r; return a*b*2.2+(a+b)*.3; }`;
const SEA = CAU + `vec3 grd(vec3 c){ c=clamp(c,0.,1.); ${GRD} } uniform float open; uniform vec4 view; uniform vec3 uK; uniform float uFar[24]; uniform sampler2D sand;
  float edge(vec2 s){ return lvl+.012*sin(s.x*9.+tm*2.1)+.007*sin(s.x*23.-tm*3.3)+.02*sin(s.x*2.+tm*.8)*step(lvl,1.04); }
  vec3 deep(vec3 d){ return mix(vec3(.012,.19,.34),vec3(.15,.67,.80),smoothstep(-.40,.50,d.y)); }
  vec3 sea(vec3 c,vec2 s){ vec2 q=(s-.5)*2.*view.x*vec2(view.y,1.); float cp=cos(view.z),sp=sin(view.z); vec3 d=vec3(q.x,q.y*cp-sp,-q.y*sp-cp); float fd=open>.5?60.:5.; 
    if(uK.z>.5){ float k=clamp((d.x/-d.z*uK.x/uK.y+.5)*24.-.5,0.,22.99); int i=int(k); fd=max(uK.z,mix(uFar[i],uFar[i+1],fract(k))); }
    float t=d.y<-.001?view.w/-d.y:1e4, on=smoothstep(fd+.12,fd-.02,t*-d.z); vec3 W=d*(fd/-d.z), P=d*min(t,90.); float dn=0.; if(open<.5&&on<1.){ float a=W.x+fd*.35, H=.20+.10*sin(a*1.9+.6)+.06*sin(a*4.3+2.)+.02*sin(a*11.), up=W.y+view.w; dn=smoothstep(H+.015,H-.03,up)*(1.-on); if(dn>0.){ P=mix(P,vec3(W.x,0.,-fd+up*2.2),step(on,.5)); on=max(on,dn); dn*=.55+.45*smoothstep(0.,H,up); } } float dist=length(mix(W,P,on)); vec3 w=deep(normalize(d));
    if(open>.5){ vec3 g=texture2D(sand,P.xz*.42).rgb, h=texture2D(sand,P.xz*.093+.3).rgb; c=pow(g,vec3(.62))*vec3(1.1,1.05,.92)*(.55+h.g*1.1); dist*=1.15; }
    else { vec2 p=P.xz; vec3 g=texture2D(sand,p*.42).rgb; float h=texture2D(sand,p*.11+.3).g, b=p.y*15.+p.x*3.+2.6*sin(p.x*1.3+h*9.)+1.7*sin(p.y*1.1-p.x*.7)+h*7., r=pow(.5+.5*sin(b),1.6), sl=cos(b)*(.35+.65*smoothstep(.28,.42,h)); vec3 f=pow(g,vec3(.52))*vec3(1.50,1.30,1.02)*(.84+.20*r+.26*sl*smoothstep(8.,2.,dist)); float hd=sin(p.x*1.1+2.)*sin(p.y*1.4+p.x*.5), hu=sin((p.x+.2)*1.1+2.)*sin((p.y-.14)*1.4+(p.x+.2)*.5); f*=1.+(hd-hu)*.55; f*=1.-.20*dn; c=mix(c,f*(.55+.75*dot(c,vec3(.3,.6,.1))),on*.93); }
    float k=ca(mix(vec2(W.x,W.y*.7),P.xz,on))*mix(.17+.2*smoothstep(.55,1.,s.y),open>.5?1.:.66,on)*exp(-dist*.1); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,.85+.35*on)*mix(vec3(.6,1.05,1.14),vec3(.80,1.05,1.04),on); c+=(c*.95+.05)*k*vec3(.92,1.,.97)*1.1;
    c=mix(c,w,open>.5&&on<.5?1.:min(open>.5?1.:.62,1.-exp(-dist*(open>.5?.155:.12)))); 
    float a=(s.x-.32)*view.y/(1.75-s.y), r=texture2D(cau,vec2(a*.42+tm*.004,.31+tm*.006)).r*.6+texture2D(cau,vec2(a*.21-tm*.005,.77)).r*.6+.25*sin(a*17.+tm*.35)*sin(a*29.-tm*.27); c+=vec3(.5,.86,.84)*max(0.,r-.12)*pow(clamp(s.y,0.,1.),1.6)*.2; return c; }
  vec3 dive(vec3 c,vec2 s){ if(wet<.01) return c; float e=edge(s), in_=smoothstep(e+.0025,e-.0025,s.y); c=mix(c,grd(sea(c,s)),in_*wet); float l=(1.-smoothstep(0.,.009,abs(s.y-e))) + .35*(1.-smoothstep(0.,.05,e-s.y))*step(s.y,e); return c+vec3(.65,.95,1.)*l*.55*wet*step(lvl,1.06); }`;
export function wetSkin(m, k = 1, soft = false) { // 물속 물체의 윗면에 일렁이는 빛무늬를 얹는다
  const f = m.onBeforeCompile, key = m.customProgramCacheKey?.call(m); m.onBeforeCompile = (s, R) => { f?.call(m, s, R); const W = water.W; Object.assign(s.uniforms, { wet: W.wet, lvl: W.lvl, tm: W.tm, cau: W.cau, uIV: W.uIV }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat4 uIV;' + CAU).replace('#include <opaque_fragment>', `{ vec3 wp=(uIV*vec4(-vViewPosition,1.)).xyz; float up=dot(normal,normalize(viewMatrix*vec4(.15,1.,.25,0.)).xyz); float c1=ca(wp.xz*2.7+wp.y*.7), cb=texture2D(cau,(wp.xz+wp.y*.3)*.62+vec2(tm*.018,tm*.011),2.6).r, c2=${soft ? 'smoothstep(.02,.46,cb*.55+texture2D(cau,(wp.zx-wp.y*.22)*.51-vec2(tm*.013,tm*.017),3.).r*.45)*.36' : '(1.-exp(-c1*2.1))*.86+cb*.16'}; outgoingLight*=mix(1.,${soft ? '.60+.42*smoothstep(-.9,.35,up)' : '.80+.20*smoothstep(-.6,.6,up)'},wet); outgoingLight+=(diffuseColor.rgb*1.15+.035)*vec3(.92,1.,.92)*c2*smoothstep(.16,.88,up)*${k.toFixed(2)}*wet; outgoingLight+=diffuseColor.rgb*vec3(.10,.16,.16)*${soft ? '.4' : '1.'}*smoothstep(.1,-.8,up)*wet; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'wet2' + k + (soft ? 's' : '') + (key || ''); m.needsUpdate = true; return m;
}
// ───────── 우주: 거실 벽이 빛나는 테두리로 열리며 은하수가 보이고, 바닥은 달 표면이 된다. 방의 귀퉁이는 남겨 진짜 거실임을 알게 한다 ─────────
export const space = { kind: 0, get moon() { return this.on && !this.kind; }, on: false, lvl: 0, m: 0.02, k: 0, zc: 3, W: { hor: { value: new T.Vector3(0.02, 0, 3) }, spc: { value: 0 }, gnd: { value: null }, sky: { value: null }, nz: { value: null }, pits: { value: null }, kind: { value: 0 }, pv: { value: new T.Vector3(1.745, -0.105, 0.873) }, shd: { value: new T.Vector4(0, 1, 1, 0) }, jgl: { value: 0 }, jl: { value: 1 }, jsk: { value: null }, plt: { value: null }, pls: { value: null }, plm: { value: new T.Vector4(.5, .6, .66, 1.17) }, plq: { value: new T.Vector4(.5, .6, .66, 1.17) }, plj: { value: new T.Vector4(.5, .6, .66, 1.17) } } };
// 세계마다 바탕 사진 한 장: 지평선이 위에서 몇 할 자리에 있는지(hy), 배율(k: 1이면 가로 90도), 해가 있는 쪽은 SUNS에 맞춘다
const PLATE = { moon: { f: 'pl_moon3', hy: 0.385, k: 0.66 }, animal: { f: 'pl_sav', hy: 0.388, k: 0.66 }, magic: { f: 'pl_mag', hy: 0.395, k: 0.66 }, sea: { f: 'pl_sea2', hy: 0.405, k: 0.66 }, dino: { f: 'pl_jun', hy: 0.47, k: 0.66 } }, plateEnv = {};
export const plateU = { pLo: { value: null }, pM: { value: new T.Vector4(0.5, 0.6, 0.66, 1.17) }, pH: space.W.hor, pOn: { value: 0 }, pA: { value: 0.2 } }, hooks = { pre: null }; const plateLo = {}, PA = { moon: 0.19, animal: 0.275, magic: 0.135, sea: 0.5 }; // pA: 사진 속 땅의 평균 밝기
const plateStep = () => { const w = worldNow(), t = w === 'dino' ? null : plateLo[w]; plateU.pOn.value = t ? 1 : 0; if (t) { plateU.pLo.value = t; plateU.pA.value = PA[w]; } plateU.pM.value.copy(w === 'sea' ? space.W.plq.value : space.W.plm.value); };
const plate = (w, slot, at) => { const P = PLATE[w]; space.W[at].value.set(P.cx ?? 0.5, 1 - P.hy, P.k, P.k * 16 / 9); if (space.W[slot].value?.userData.f === P.f) return; space.W[slot].value?.dispose(); space.W[slot].value = PRE[w] || plateTex(w); delete PRE[w]; };
const PRE = {}, plateTex = w => { const f = PLATE[w].f, t = texR(`a/tex/${f}.webp`, true, x => plateLight(w, x.image)); t.userData.f = f; t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.anisotropy = 1; return t; };
export const prePlate = w => { /* 다음 세계의 배경 그림을 미리 받아 둔다 */ if (w === 'dino') { space.W.nz.value ||= texR('a/tex/noise.png', true); needSand(); } const k = w === 'space' ? 'moon' : w, f = PLATE[k].f; if (PRE[k] || ['plt', 'pls', 'jsk'].some(s => space.W[s].value?.userData.f === f)) return; PRE[k] = plateTex(k); if (w === 'sea') water.W.cau.value ||= texR('a/tex/caustic.webp'); if (w === 'space') milky ||= texR('a/tex/milky.webp', true); };
const held = {}, hold = (k, on, t, dt) => { if (!on || t?.image) { held[k] = 0; return false; } return (held[k] = (held[k] || 0) + dt) < 8; }; /* 그림이 아직이면 세계를 열지 않고 기다린다. 안 그러면 빈 자리가 까맣게 보인다 */
function plateLight(w, img) { const c = document.createElement('canvas'); c.width = 32; c.height = 18; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, 32, 18); const p = x.getImageData(0, 0, 32, 18).data, L = new Float32Array(1728); let m = 0; for (let i = 0; i < 576; i++) for (let k = 0; k < 3; k++) { const v = (p[i * 4 + k] / 255) ** 2.2; L[i * 3 + k] = v; m += v * [0.3, 0.6, 0.1][k]; } plateEnv[w] = { L, m: m / 576 }; light.at = 0; { const h = document.createElement('canvas'), l = document.createElement('canvas'); h.width = 384; h.height = 216; l.width = 96; l.height = 54; for (const [a, s] of [[h, img], [l, h]]) { const y = a.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(s, 0, 0, a.width, a.height); } plateLo[w]?.dispose(); const t = plateLo[w] = new T.CanvasTexture(l); t.colorSpace = T.NoColorSpace; t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; } }
const SPACE = `uniform sampler2D plt,pls; uniform vec4 plm,plq,plj; vec4 plate(sampler2D t,vec4 m,float ax,float sl){ float v=m.y+sl*m.w; v=v<.02?.02*exp(v*50.-1.):v; return textureLod(t,vec2(m.x+ax*m.z,v),0.); }
  uniform float far; uniform vec3 hor,pv; uniform float spc,kind; uniform sampler2D gnd,sky,nz,pits,mask; uniform vec4 shd; uniform vec2 sc; uniform float jgl,jl; uniform sampler2D jsk;
  // 사람 모양 그대로의 그림자: 땅의 한 점에서 빛 쪽으로 가다 사람이 선 면을 지나면, 그 자리가 사람 영역인지 본다
  float manSh(vec3 P){ if(shd.w<.1) return 0.; float k=(-shd.w-P.z)/shd.z; if(k<=0.||k>3.2) return 0.; vec3 X=P+shd.xyz*k; float cp=cos(view.z),sp=sin(view.z), zc=-X.y*sp-X.z*cp; if(zc<.1) return 0.; vec2 q=vec2(X.x,X.y*cp-X.z*sp)/zc/(2.*view.x*vec2(view.y,1.)), m=vec2(.5-q.x*sc.x,.5-q.y*sc.y), w=vec2(.0022,.004)*(1.+k*2.4); if(m.x<0.||m.x>1.||m.y<0.||m.y>1.) return 0.;
    float a=texture2D(mask,m).r*.3+(texture2D(mask,m+w).r+texture2D(mask,m-w).r+texture2D(mask,m+vec2(w.x,-w.y)).r+texture2D(mask,m+vec2(-w.x,w.y)).r)*.175; return smoothstep(.25,.75,a)*smoothstep(3.2,1.2,k)*(1.-.45*smoothstep(.1,1.6,k)); }
  float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ return texture2D(nz,p*.03125).r; }
  float fb(vec2 p){ return texture2D(nz,p*.0625).g; }
  vec3 stars(vec3 d){ float c=cos(.55),q=sin(.55); vec3 e=vec3(d.x*c+d.y*q,-d.x*q+d.y*c,d.z); c=cos(.2);q=sin(.2); e=vec3(e.x,e.y*c+e.z*q,-e.y*q+e.z*c); vec2 a=vec2(atan(e.x,-e.z),asin(clamp(e.y,-1.,1.)));
    vec3 m=texture2D(sky,vec2(.5+a.x/6.2832,.5+a.y/3.1416)).rgb; float n=fb(a*2.6+4.), n2=fb(a*3.7+11.), band=exp(-a.y*a.y*5.);
    vec3 col=mix(vec3(.003,.005,.014),vec3(.010,.012,.034),smoothstep(.55,-.1,d.y))+pow(m*vec3(1.,.97,1.02),vec3(1.32))*.62; col+=vec3(.42,.20,.62)*pow(n,2.2)*band*.04+vec3(.05,.30,.55)*pow(n2,2.4)*(.35+band)*.11;
    vec2 g=a*vec2(46.,46.), i=floor(g), f=fract(g)-.5; float h=hh(i); vec2 o=(vec2(hh(i+3.1),hh(i+8.7))-.5)*.7; float r=length(f-o), z=step(.86,h)*(h-.86)/.14; float tw=.72+.28*sin(tm*(1.+h*3.)+h*90.);
    col+=mix(vec3(.7,.85,1.),vec3(1.,.86,.66),hh(i+5.))*(exp(-r*r*900.)*1.5+exp(-r*r*70.)*.16)*z*tw;
    for(int j=0;j<2;j++){ float T_=tm*.17+float(j)*.47, id=floor(T_)+float(j)*37., v=fract(T_)/.2; if(v<1.){ vec2 b=vec2(atan(d.x,-d.z),d.y), w=normalize(vec2(-.95,-.16-.12*hh(vec2(id,2.)))), o=vec2(hh(vec2(id,5.))*1.1-.1,.19+.12*hh(vec2(id,9.)))+w*v*.62, q=b-o; float l=dot(q,-w), p=length(q+w*l); col+=vec3(.85,.93,1.)*step(0.,l)*step(l,.4)*exp(-l*11.)*exp(-p*p*max(9e4-l*2e5,1e4))*smoothstep(0.,.15,v)*smoothstep(1.,.7,v)*1.5; } } // 가끔 떨어지는 별똥별
    return col; }
  float rdg(float x){ return 1.-abs(sin(x)); }
  float peak(float a){ return .058+(.052*rdg(a*2.7+.6)+.030*rdg(a*6.3+2.)+.012*rdg(a*15.+1.)+.005*rdg(a*41.+.3))*(.62+.38*sin(a*1.6+1.)); } // 멀리 겹친 산줄기
  float hill(float a){ float b=.5+.5*sin(a*2.3+2.2); return .034+.03*b*b*b+.006*abs(sin(a*7.+.7))+.013*sin(a*5.+1.)+.007*sin(a*13.+.4)+.003*sin(a*37.)+.0015*sin(a*83.+2.); }
  // 벽이 녹은 뒤의 바다: 모래 바닥이 끝없이 이어지다 물빛에 잠기고, 멀리 바위 그림자가 겹친다
  vec3 wide(vec2 s){ vec2 q=(s-.5)*2.*view.x*vec2(view.y,1.); float cp=cos(view.z),sp=sin(view.z); vec3 d=normalize(vec3(q.x,q.y*cp-sp,-q.y*sp-cp)); float A=max(-d.z,.05), ax=d.x/A, sl=d.y/A+hor.x;
    vec2 wb=vec2(sin(sl*31.+tm*1.05)+.6*sin(ax*23.-tm*.8+sl*11.),.7*sin(ax*29.+tm*.9))*.0011*smoothstep(-.30,.02,sl); vec3 c=plate(pls,plq,ax+wb.x,sl+wb.y).rgb; // 물결에 먼 곳이 아주 조금 일렁인다
    if(d.y<-.004){ vec3 P=d*min(view.w/-d.y,60.); float D=length(P), sh=manSh(P); c*=mix(vec3(1.),vec3(.44,.52,.58),sh); c+=c*(ca(P.xz)-.26)*.46*exp(-D*.15)*(1.-.75*sh)*smoothstep(.02,-.12,sl); } // 바닥에 움직이는 물결빛
    if(sl>.0){ vec2 p=vec2(ax,1.)/max(sl,.02)*.55; c+=vec3(.5,.82,.86)*(ca(p*.32)-.2)*smoothstep(.10,.34,sl)*.10; }
    float a=(s.x-.32)*view.y/(1.75-s.y), y=clamp(s.y,0.,1.), r=texture2D(cau,vec2(a*.42+tm*.004,.31+tm*.006)).r*.6+texture2D(cau,vec2(a*.21-tm*.005,.77)).r*.6+.25*sin(a*17.+tm*.35)*sin(a*29.-tm*.27); c+=vec3(.5,.88,.86)*(max(0.,r-.12)*pow(y,1.6)*.17+(exp(-pow((a-.18-.03*sin(tm*.13))*9.,2.))+.7*exp(-pow((a+.34+.03*sin(tm*.11))*7.,2.)))*pow(y,1.3)*.045); return c; }
  vec3 dive2(vec3 c,vec2 s){ if(wet<.01) return c; float e=edge(s), in_=smoothstep(e+.0025,e-.0025,s.y), m=open>.5?1.:smoothstep(0.,.35,far*1.75-length((s-vec2(.5,.42))*vec2(view.y,1.))); if(m<.999){ vec2 q_=(s-.5)*2.*view.x*vec2(view.y,1.); float cp_=cos(view.z), sp_=sin(view.z), A_=max(q_.y*sp_+cp_,.05), ax_=q_.x/A_, sl_=(q_.y*cp_-sp_)/A_+hor.x; m=max(m,smoothstep(.05,-.05,sl_+.115-.42*smoothstep(.42,.95,abs(ax_))+.022*sin(ax_*9.+1.)+.012*sin(ax_*23.))); } /* 바닥과 양옆 산호는 물이 차오를 때부터 보인다 */ vec3 a=vec3(0.); if(m<.999) a=sea(c,s); if(m>.001) a=mix(a,wide(s),m); c=mix(c,mix(grd(a),a,m),in_*wet); float l=(1.-smoothstep(0.,.009,abs(s.y-e)))+.35*(1.-smoothstep(0.,.05,e-s.y))*step(s.y,e); return c+vec3(.65,.95,1.)*l*.55*wet*step(lvl,1.06); }
  float crater(vec2 p){ return texture2D(nz,p*.125).b*2.-1.; }
  vec2 pit(vec2 p){ return texture2D(pits,vec2(p.x*.0625+.5,-p.y*.0833)).rg; } // 높이(m), 음영
  float nearPit(vec2 p){ return texture2D(pits,vec2(p.x*.0625+.5,-p.y*.0833)).b; } // 분화구 둘레 1m 안인가. 아니면 더듬지 않는다
  vec3 dig(vec3 P,vec3 d){ vec3 A=d*((view.w-.16)/-d.y), B=d*((view.w+.36)/-d.y), a=A, b=B; float hit=0.; if(max(nearPit(A.xz),max(nearPit((A.xz+B.xz)*.5),nearPit(B.xz)))<.02) return P; for(int i=1;i<=8;i++){ vec3 q=mix(A,B,float(i)*.125); if(q.y+view.w<pit(q.xz).r){ b=q; hit=1.; break; } a=q; } if(hit<.5) return B; for(int i=0;i<4;i++){ vec3 m=(a+b)*.5; if(m.y+view.w<pit(m.xz).r) b=m; else a=m; } return b; } // 시선을 따라가며 땅에 닿는 곳을 더듬는다
  vec3 moon(vec2 p,float t){ float g=texture2D(gnd,p*.30,mix(.4,2.2,smoothstep(2.,8.,t))).r, h=texture2D(gnd,p.yx*.071+.3,1.).r, k=(.70+.26*g)*(.62+.66*h); k*=1.+(crater(p*.62+2.)*.24+crater(p*1.7)*.12+crater(p*.21+5.)*.5*smoothstep(7.,12.,t))*smoothstep(26.,5.,t); vec2 L=vec2(.5,.3); k*=1.+clamp((fb(p*.5+L*.12)-fb(p*.5))*4.6+(fb(p*.17+L*.12)-fb(p*.17))*4.,-.42,.34)*smoothstep(24.,4.,t); return vec3(.60,.605,.645)*mix(min(k,1.14),.62,smoothstep(8.,30.,t)); }
  vec3 nt(sampler2D t,vec2 p,vec2 x,vec2 y){ float k=vn(p*1.7)*7., f=fract(k), i=floor(k); vec2 a=sin(vec2(3.1,7.3)*i), b=sin(vec2(3.1,7.3)*(i+1.)); vec3 A=textureGrad(t,p+a,x,y).rgb, B=textureGrad(t,p+b,x,y).rgb; return mix(A,B,smoothstep(.2,.8,f-.1*dot(A-B,vec3(1.)))); } // 같은 무늬가 되풀이되지 않게 자리를 어긋내 섞는다
  float land(vec2 p){ return fb(p*.55)*.62+fb(p*1.45+3.)*.26+vn(p*5.)*.07; }
  float clumpAt(vec2 p){ return sin(p.x*2.1+1.7)*sin(-p.y*1.7+p.x*.6); }
  vec3 field(vec2 p,float t){ vec2 q=p*.42, x=dFdx(q), y=dFdy(q); if(dot(x,x)+dot(y,y)>.05){ x=vec2(.05,0.); y=vec2(0.,.05); } float near=smoothstep(8.,2.5,t);
    vec3 g=nt(gnd,q,x,y); float lg=dot(g,vec3(.33)), h=land(p), cl=clumpAt(p); vec2 L=vec2(.55,-.35);
    vec3 d=textureGrad(sand,p*.5,x*1.2,y*1.2).rgb; float ld=dot(d,vec3(.33)), way=smoothstep(.02,.20,-cl*.5+(h-.47)*1.5+(ld-lg)*.7-.03);
    d*=kind>1.5?vec3(.80,.72,.60):vec3(1.72,1.34,.93); g*=kind>1.5?vec3(1.12,1.02,.86):vec3(1.02,1.0,.80); g*=mix(vec3(1.),kind>1.5?vec3(.72,.80,.60):vec3(.84,.88,.70),smoothstep(.0,.55,cl)); vec3 c=mix(g,d,way*(kind>1.5?.88:.72));
    float m=0.; if(near>.02) m=dot(mix(textureGrad(gnd,q+L*.006,x,y).rgb,textureGrad(sand,p*.5+L*.007,x*1.2,y*1.2).rgb,way),vec3(.33))-mix(dot(textureGrad(gnd,q,x,y).rgb,vec3(.33)),ld,way); // 잔 굴곡
    float M=land(p+L*.16)-h; c*=1.-clamp(m*1.7*near,-.35,.4)-clamp(M*5.2,-.34,.38); c*=.74+.55*smoothstep(.30,.62,h);
    if(kind>1.5){ float sunp=smoothstep(.52,.66,fb(p*.8+vec2(tm*.004,9.))+.16*vn(p*3.+tm*.02)); c*=mix(vec3(.80,.86,.84),vec3(1.42,1.33,1.08),sunp*near); }
    return c; }
  float eg(float y,float b){ return .60+.30*smoothstep(.62,1.02,y)+.034*sin(y*6.3+b*2.4+.8)+.018*sin(y*14.7+b*4.1)+.008*sin(y*37.+b*1.7); } // 구멍의 가장자리(portal.js의 eg와 같은 식)
  float edF(float z){ float a=min(1.2/view.y-.02,.93); return min(a+.13*smoothstep(0.,1.7,(uK.z>.5?uK.z:3.4)-z),.95); }
  vec3 jung(vec3 c,vec2 s){ if(jgl<.01) return c; float sd=abs(s.x-.5)*view.y, w=sd-eg(s.y,step(.5,s.x))-(1.-jgl)*.45; if(w<-.40) return c;
    vec2 a=(s-.5)*2.*view.x*vec2(view.y,1.); float cp=cos(view.z),sp=sin(view.z); vec3 d=normalize(vec3(a.x,a.y*cp-sp,-a.y*sp-cp)); float A=max(-d.z,.05), t=view.w/max(-d.y,1e-4), fd=3.4; if(uK.z>.5){ float k=clamp((d.x/A*uK.x/uK.y+.5)*24.-.5,0.,22.99); int i=int(k); fd=max(uK.z,mix(uFar[i],uFar[i+1],fract(k))); }
    float D=t*A, far=d.y>=0.?1.:smoothstep(fd-.10+.12*vn(d.xz*20.),fd+.05,D), in_=smoothstep(-.004,.004,w)*far;
    if(in_>0.){ vec3 n=plate(jsk,plj,d.x/A-sign(s.x-.5)*.36,d.y/A+hor.x).rgb; n*=mix(.42,1.,smoothstep(-.01,.10,w+.05*smoothstep(.5,.0,s.y))); c=mix(c,n*jl,in_); } // 실제 숲 사진. 구멍 가장자리는 벽 두께만큼 어둡다
    float nr=smoothstep(-.30,0.,w)*(1.-in_)*jgl; c*=mix(vec3(1.),vec3(.95,1.03,.88),nr*.8); c*=1.-.30*smoothstep(-.085,0.,w)*(1.-in_)*far*jgl; { float g_=s.x>.5?1.:-1., L_=clamp(.5+.62*g_*shd.x,0.,1.), wf=mix(sd-.5*view.y*edF(D)-(1.-jgl)*.45,w,far), rc=mix(.17,.32,L_)*mix(.72,1.,far), x_=1.+wf/rc; if(x_>0.){ vec2 p_=vec2(s.x*view.y,s.y), q_=vec2(p_.x*.8+p_.y*.6,p_.y*.8-p_.x*.6); float n_=.5*fb(q_*11.)+.5*vn(q_*vec2(52.,17.)), k_=smoothstep(.12,.78,x_+(n_-.5)*1.2)*smoothstep(0.,.35,x_)*mix(.30,.50,L_)*mix(.80,1.,far)*(1.-in_)*jgl; c*=mix(vec3(1.),vec3(.27,.23,.17),k_); } } return c+vec3(1.,.86,.5)*exp(-abs(w)*60.)*.16*far*jl*jgl*(1.-jgl); }
  vec3 warp(vec3 c,vec2 s){ if(spc<.001) return c; vec2 q=(s-vec2(.5,.52))*vec2(view.y,1.); float rr=length(q*vec2(.62,1.))+.2*(fb(q*2.6+3.)-.5)+.05*(vn(q*14.)-.5), R=spc*1.7, in_=smoothstep(R+.004,R-.004,rr); float L=dot(c,vec3(.3,.6,.1)); vec3 o=c;
    if(in_>0.){ vec2 a=(s-.5)*2.*view.x*vec2(view.y,1.); float cp=cos(view.z),sp=sin(view.z); vec3 d=normalize(vec3(a.x,a.y*cp-sp,-a.y*sp-cp)); float A=max(-d.z,.05), ax=d.x/A, sl=d.y/A+hor.x; vec4 n=plate(plt,plm,ax,sl); // hor.x: 지평선이 내려간 만큼
      if(kind<.5&&n.a<.996) n.rgb=mix(stars(normalize(vec3(ax,sl,-1.)))*.85,n.rgb,n.a);
      if(d.y<-.004) n.rgb*=mix(vec3(1.),kind<.5?vec3(.16):kind<1.5?vec3(.36,.38,.44):vec3(.40,.44,.42),manSh(d*(view.w/-d.y)));
      c=mix(c,n.rgb,in_); }
    c=mix(c,o*(kind>.5&&kind<1.5?vec3(1.03,.96,.86):vec3(.74,.8,.98)),(1.-in_)*min(1.,spc*3.)); float w=rr-R, live=smoothstep(0.,.06,spc)*(1.-smoothstep(1.4,1.7,R)); c+=((kind>1.5?vec3(.45,1.,.75):kind>.5?vec3(1.,.72,.3):vec3(.35,.62,1.))*exp(-abs(w)*64.)*.55+vec3(1.,.86,.62)*exp(-abs(w)*230.)*.85+(kind>1.5?vec3(.2,.7,.5):kind>.5?vec3(.8,.5,.2):vec3(.25,.4,.9))*exp(-max(w,0.)*10.)*.12*(1.-in_))*live*mix(.42,1.,smoothstep(.12,.45,s.y))*(.85+.15*sin(tm*1.7+q.x*9.)); return c; }`;
// 달의 큰 분화구 다섯 개: 높이와 음영을 한 번만 셈해 그림 한 장에 담는다(가로 16m, 앞으로 12m)
function bakePits() {
  const N = 384, PIT = [[-1.55, -3.7, 0.62, 0.20], [1.75, -2.35, 0.50, 0.17], [2.35, -5.0, 0.8, 0.26], [-3.6, -6.4, 1.25, 0.36], [4.4, -6.9, 1.35, 0.38]], H = new Float32Array(N * N), D = new Uint16Array(N * N * 4), F = T.DataUtils.toHalfFloat, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const pit = (x, z) => { let h = 0; PIT.forEach(([cx, cz, R, w], i) => { let r = Math.hypot(x - cx, z - cz) / R; if (r < 1.9) { r += 0.05 * Math.sin(Math.atan2(z - cz, x - cx) * 5 + i * 2); h += w * (r < 1 ? -0.95 + 1.33 * r * r * (0.6 + 0.4 * r * r) : 0.38 * Math.exp(-(r - 1) * (r - 1) * 9) * sm(1.9, 1.4, r)); } }); return h; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = pit(((i + 0.5) / N - 0.5) * 16, -(j + 0.5) / N * 12);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = ((i + 0.5) / N - 0.5) * 16, z = -(j + 0.5) / N * 12, h = H[j * N + i], gx = (pit(x + 0.03, z) - h) / 0.03, gz = (pit(x, z + 0.03) - h) / 0.03; let s = Math.min(1.55, Math.max(0.3, 1 + gx * 0.9 + gz * 0.5)); let sd = 0; for (let k = 1; k < 9; k++) sd = Math.max(sd, pit(x - 0.055 * k, z - 0.033 * k) - h - 0.045 * k); s *= 1 - sm(0, 0.06, sd) * 0.5; const o = (j * N + i) * 4; D[o] = F(h); D[o + 1] = F(1 + (s - 1) * sm(11.5, 9, -z) * sm(7.5, 6.5, Math.abs(x))); D[o + 2] = F(PIT.some(([cx, cz, R]) => Math.hypot(x - cx, z - cz) < R * 2 + 1) ? 1 : 0); }
  const t = new T.DataTexture(D, N, N, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.needsUpdate = true; return t;
}
const KN = ['moon', 'animal', 'magic']; let milky = null;
export function warp(on, now = false, kind = space.kind) { space.on = on; if (on) { space.kind = space.W.kind.value = kind; plate(KN[kind], 'plt', 'plm'); space.W.nz.value ||= texR('a/tex/noise.png', true); if (kind < 0.5) space.W.sky.value = milky ||= texR('a/tex/milky.webp', true); } if (now) { space.lvl = on ? 1 : 0; space.W.spc.value = space.lvl; } airStep(); }
// 공룡 월드: 공룡이 선 양옆의 벽이 안개 낀 숲으로 열린다. 가운데는 진짜 방 그대로 둔다
const rim = [-1, 1].map(() => { const l = new T.DirectionalLight(0xffffff, 0); scene.add(l, l.target); return l; }); // 해 말고 두 줄기: 세계마다 자리와 빛깔이 다르다(그림자 없음). 앞의 것은 땅에서 되비쳐 앞쪽을 채우고, 뒤의 것은 뒤에서 와 가장자리를 비춘다
const RIM = { // [자리, 빛깔, 세기] 둘씩. 공룡 월드는 양옆 숲에서 새어 드는 빛
  dino: [[-1.5, 1.7, -1.6, 0xe6f0a8, 1.5], [1.5, 1.7, -1.6, 0xe6f0a8, 1.5]], moon: [[0.7, -0.25, 1.4, 0xd9dcea, 0.55], [1.5, 0.75, -1.2, 0xffffff, 4.0]],
  animal: [[-0.5, 0.35, 1.3, 0xf6dfc0, 0.40], [-0.9, 0.75, -1.3, 0xffd09a, 7.0]], magic: [[-0.7, 0.5, 1.2, 0xc4e8d6, 0.45], [-0.6, 0.95, -1.4, 0xfff4c4, 6.0]], sea: [[0.3, -0.8, 1.0, 0x5fc7cf, 0.4], [-0.5, 1.3, -1.2, 0xa8f0ff, 1.6]] }, RC = new T.Color();
function rimStep(t) { const w = worldNow(), u = w === 'dino' ? space.W.jgl.value * space.W.jl.value : water.on ? Math.min(1, water.lvl) : space.W.spc.value; rim.forEach((l, i) => { const R = RIM[w][i], c = RC.set(R[3]); l.position.lerp(tmpR.set(R[0], R[1], R[2]), t); l.color.lerp(c, t); l.intensity = lerp(l.intensity, R[4] * u, t); }); }
const tmpR = V3(), worldNow = () => water.on ? 'sea' : space.on ? ['moon', 'animal', 'magic'][space.kind] : 'dino';
export const bounceC = { value: new T.Color(0, 0, 0) }; export const jungle = { want: false, pre: false }; function jungleStep(dt) { const W = space.W, on = jungle.want, pre = on || jungle.pre; if (pre) { plate('dino', 'jsk', 'plj'); W.nz.value ||= texR('a/tex/noise.png', true); needSand(); } jungle.k = clamp((jungle.k || 0) + (on ? hold('jsk', true, W.jsk.value, dt) ? 0 : dt / 1.8 : -dt / 0.5), 0, 1); const u = jungle.k; W.jgl.value = u * u * (3 - 2 * u); W.jl.value = clamp(light.lum * 2.4, 0.45, 1.02); bounceC.value.copy(light.warm).multiplyScalar(W.jgl.value * clamp(light.lum * 2.2, 0.35, 1)); if (!pre && !u && W.jsk.value) { W.jsk.value.dispose(); W.jsk.value = null; } }
function spaceStep(dt) { jungleStep(dt); { const s = space.W.shd.value, k = damp(dt, 1.2); s.set(lerp(s.x, light.dir.x, k), lerp(s.y, light.dir.y, k), lerp(s.z, light.dir.z, k), 0); } /* 넷째 값 0: 종이처럼 납작한 옛 사람 그림자(manSh)를 쓰지 않는다. 사람 그림자는 manbody.js의 몸이 드리운다 */ space.lvl = clamp(space.lvl + (space.on ? hold('plt', true, space.W.plt.value, dt) ? 0 : dt / 3 : -dt / 0.8), 0, 1); const u = space.lvl; space.W.spc.value = u * u * (3 - 2 * u);
  const h = camera.position.y || cal.h, zc = lerp(space.zc, body.have ? body.z + 0.25 : 3.2, damp(dt, 0.6)), a = Math.atan(0.22 * Math.tan(camera.fov * Math.PI / 360)), m = clamp(Math.tan(cal.pitch - a), 0.02, Math.max(0.02, 0.66 * h / zc)); space.zc = zc; space.m = lerp(space.m, m, damp(dt, 0.4)); space.k = space.m ** 2 / (4 * Math.max(0.1, h - space.m * zc)); space.W.hor.value.set(space.m, space.k, zc); }
const rdg = x => 1 - Math.abs(Math.sin(x)); export const hill = a => Math.max(0.058 + (0.052 * rdg(a * 2.7 + 0.6) + 0.030 * rdg(a * 6.3 + 2) + 0.012 * rdg(a * 15 + 1) + 0.005 * rdg(a * 41 + 0.3)) * (0.62 + 0.38 * Math.sin(a * 1.6 + 1)), hillNear(a)); const hillNear = a => 0.034 + 0.03 * (0.5 + 0.5 * Math.sin(a * 2.3 + 2.2)) ** 3 + 0.006 * Math.abs(Math.sin(a * 7 + 0.7)) + 0.013 * Math.sin(a * 5 + 1) + 0.007 * Math.sin(a * 13 + 0.4) + 0.003 * Math.sin(a * 37) + 0.0015 * Math.sin(a * 83 + 2); // 셰이더의 언덕과 같은 식
export const tilt = z => space.on ? -Math.atan(2 * space.k * Math.max(0, z - space.zc)) : 0;
export const drop = z => space.on ? -space.k * Math.max(0, z - space.zc) ** 2 : 0; // 달이 굽은 만큼 먼 것은 조금 낮게 선다
const needSand = () => water.W.sand.value ||= texR('a/tex/dirt.webp'); // 모래·흙 그림은 다섯 세계가 함께 쓴다
export function dive(on, now = false) { water.on = on; water.want = on ? 1 : 0; if (on && !water.W.cau.value) { water.W.cau.value = texR('a/tex/caustic.webp'); } if (on) { needSand(); plate('sea', 'pls', 'plq'); space.W.nz.value ||= texR('a/tex/noise.png', true); } if (now) { water.W.far.value = on ? 1 : 0; water.lvl = on ? 1.3 : 0; water.W.wet.value = on ? 1 : 0; } airStep(); }
const AIR = { sea: [0x147a98, 0.105], animal: [0xd2c4ac, 0.047], magic: [0xaeb78c, 0.052] }, FOGS = {}, airStep = () => { const w = worldNow(); scene.fog = fogOf(w); };
export const fogOf = w => AIR[w] ? FOGS[w] ||= new T.FogExp2(...AIR[w]) : null;
function waterStep(dt) { const W = water.W; W.tm.value += dt; if (water.on) { W.wet.value = 1; water.lvl = Math.min(1.3, water.lvl + (hold('sea', true, space.W.pls.value, dt) ? 0 : dt * 0.3 * water.want)); } else { water.lvl = Math.max(0, water.lvl - dt * 0.8); W.wet.value = water.lvl > 0 ? 1 : 0; } W.far.value = clamp(W.far.value + (water.on && water.lvl > 1.12 ? dt / 3.5 : water.on ? 0 : -dt), 0, 1); W.lvl.value = water.lvl * 1.02 - 0.05; W.uIV.value = camera.matrixWorld; W.view.value.set(Math.tan(camera.fov * Math.PI / 360), camera.aspect, cal.pitch, camera.position.y); }

// 화면 전체를 덮는 그림 두 장: 카메라 영상, 사람만 오린 것
const fsScene = new T.Scene(), manScene = new T.Scene(), flat = new T.Camera(), quad = new T.PlaneGeometry(2, 2);
const U = { ...water.W, ...space.W, ...edgeUniforms, map: { value: null }, mask: { value: null }, sc: { value: new T.Vector2(1, 1) }, px: { value: new T.Vector2(1 / 512, 1 / 288) }, dim: { value: 1 }, lift: { value: 1 } }, LIFT = 'uniform float lift; vec3 up(vec3 c){ return c*lift/(1.+(lift-1.)*c); }'; // lift: 방이 어두우면 카메라 노출을 올리듯 영상 전체를 밝게
const VS = 'varying vec2 u,s; uniform vec2 sc; void main(){ s=uv; u=vec2(.5-(uv.x-.5)*sc.x, .5-(uv.y-.5)*sc.y); gl_Position=vec4(position.xy,0.,1.); }';
const bgMat = new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: 'varying vec2 u,s; uniform sampler2D map; uniform float dim;' + LIFT + SEA + SPACE + 'void main(){ gl_FragColor=vec4(warp(dive2(jung(up(texture2D(map,u).rgb)*dim,s),s),s),1.); }', depthTest: false, depthWrite: false, toneMapped: false });
const manMat = new T.ShaderMaterial({ // 사람 영역 경계를 실제 영상의 색 경계(머리카락·옷)에 맞춰 다듬는다
  uniforms: U, vertexShader: VS, depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
  fragmentShader: manFrag(LIFT, SEA) // 거실 색 빼기와 세계 빛 감기는 manedge.js
});
const bgQ = new T.Mesh(quad, bgMat), manQ = new T.Mesh(quad, manMat); bgQ.frustumCulled = manQ.frustumCulled = false; fsScene.add(bgQ); manScene.add(manQ);
export const manEdge = new ManEdge(renderer, fsScene, flat, U);

// ───────── 몸 ─────────
const HFOV = clamp(+Q.get('fov') || 64, 40, 100); // 휴대폰 뒤 카메라의 가로 화각(가로 16:9 영상 기준 어림값, ?fov=로 바꾼다)
export const cal = { A: 16 / 9, fy: 0, h: 1.1, pitch: (+Q.get('pitch') || 0) * Math.PI / 180, z: 3, ok: false, floorY: null, tilt: null };
const setFy = () => { cal.fy = 0.5 / (Math.tan(HFOV * Math.PI / 360) / (16 / 9)); }; setFy();
export const body = { have: false, since: 0, seen: -1e9, z: 3, x: 0, lm: null, w: {}, s: 0, hip: 0, hipBase: 0, jump: 0, feetSeen: false, height: 1.65, speed: 0 };
export const hands = [0, 1].map(k => ({ k, on: false, seen: -1e9, p: V3(), v: V3(), sx: 0, sy: 0, fx: new Euro(1.8, 9), fy: new Euro(1.8, 9), px: 0, py: 0, t: 0 }));
export const feet = [0, 1].map(k => ({ k, on: false, seen: -1e9, p: V3(), fx: new Euro(1.2, 4), fy: new Euro(1.2, 4) }));
// 영상 좌표(가로는 높이 단위, 거울 방향) → 카메라에서 z만큼 떨어진 곳의 3D 자리
export function unproject(x, y, z, out = V3()) { const X = (x - cal.A / 2) / cal.fy * z, Y = -(y - 0.5) / cal.fy * z, c = Math.cos(cal.pitch), s = Math.sin(cal.pitch); return out.set(X, cal.h + Y * c - z * s, -(z * c + Y * s)); }
export function standing(x, y, Z, out = V3()) { const Y = -(y - 0.5) / cal.fy, c = Math.cos(cal.pitch), s = Math.sin(cal.pitch), k = Z / Math.max(0.2, c + Y * s); return out.set((x - cal.A / 2) / cal.fy * k, cal.h + (Y * c - s) * k, -Z); } // 영상의 한 점을, 앞으로 Z만큼 떨어져 똑바로 선 면 위의 자리로 바꾼다
function onFloor(x, y, out) { const p = unproject(x, y, 1, V3()), d = p.sub(camera.position); if (d.y > -0.02) return false; const t = -cal.h / d.y; out.copy(camera.position).addScaledVector(d, t); return t < 12; }
const dist = p => { const c = Math.cos(cal.pitch), s = Math.sin(cal.pitch); return -p.z * c - (p.y - cal.h) * s; }; // 카메라 축을 따라 잰 거리
const FIT = [11, 12, 23, 24, 25, 26, 27, 28], fz = new Euro(0.5, 0.6), fxB = new Euro(1, 3);
function onBody(o, now) {
  const A = cal.A, L = o.lm.map(a => ({ x: (1 - a[0]) * A, y: a[1], v: a[2] })), t = now / 1000, W = o.wl.map(a => ({ x: -a[0], y: a[1] }));
  if (Math.min(L[11].v, L[12].v) < 0.4) return;
  // 실제 크기(m)로 어림한 뼈대를 영상의 뼈대에 겹쳐 사람까지의 거리를 잰다
  const I = FIT.filter(i => L[i].v > 0.55 && L[i].y < 1.02 && L[i].y > -0.02), use = I.length >= 4 ? I : [11, 12, 23, 24]; let mx = 0, my = 0, wx = 0, wy = 0; for (const i of use) { mx += L[i].x; my += L[i].y; wx += W[i].x; wy += W[i].y; } const n = use.length; mx /= n; my /= n; wx /= n; wy /= n;
  let ab = 0, bb = 0; for (const i of use) { const a = L[i].x - mx, b = L[i].y - my, c = W[i].x - wx, d = W[i].y - wy; ab += a * c + b * d; bb += c * c + d * d; } const s = ab / Math.max(bb, 1e-4); if (!(s > 0.05)) return;
  if (!body.have) { body.have = true; body.since = now; fz.x = null; cal.floorY = null; } body.seen = now; body.lm = L; body.s = s; { const c = Math.cos(cal.pitch), n = Math.sin(cal.pitch); body.wz = o.wl.map(a => a[2] * c - a[1] * n); } // 관절마다 앞뒤로 튀어나온 만큼(m, 멀어지는 쪽이 +)
  const z = clamp(fz.f(cal.fy / s, t), 0.6, 9); body.d = z;
  // 바닥: 발뒤꿈치·발끝 가운데 가장 낮은 곳. 발이 안 보이면 골반 아래로 다리 길이만큼
  const F = [27, 28, 29, 30, 31, 32].filter(i => L[i].v > 0.5 && L[i].y < 0.995), hip = (L[23].y + L[24].y) / 2; body.feetSeen = F.length > 1;
  const yf = body.feetSeen ? Math.max(...F.map(i => L[i].y)) + 0.008 : hip + s * 0.93, c = Math.cos(cal.pitch), sn = Math.sin(cal.pitch), yh = -(hip - 0.5) / cal.fy, Z = body.z = Math.max(0.5, z * (c + yh * sn)), Yf = -(yf - 0.5) / cal.fy, h = clamp(Z * (sn - Yf * c) / Math.max(0.2, c + Yf * sn), 0.15, 3.6);
  if (cal.floorY === null) cal.h = h; else { const up = h < cal.h - 0.05, k = up ? 0.012 : 0.1; cal.h += (h - cal.h) * k; } cal.floorY = yf; if (!cal.ok) { cal.ok = true; ground.ok = false; } // 뛰어올랐을 때 바닥이 따라 올라가지 않게 위로는 천천히만
  body.x = fxB.f(standing((L[11].x + L[12].x + L[23].x + L[24].x) / 4, hip, Z).x, t);
  const hy = standing(L[23].x, hip, Z).y; body.hip = hy; if (!body.hipBase || Math.abs(hy - body.hipBase) > 0.6) body.hipBase = hy; body.hipBase += (hy - body.hipBase) * (hy > body.hipBase ? 0.03 : 0.12); body.jump = hy - body.hipBase;
  for (const [k, a] of Object.entries({ head: 0, ls: 11, rs: 12, le: 13, re: 14, lw: 15, rw: 16, lh: 23, rh: 24, lk: 25, rk: 26, la: 27, ra: 28 })) (body.w[k] ||= V3(), standing(L[a].x, L[a].y, Z, body.w[k]));
  limbs(L, hands, feet, Z, t, now);
}
// 손과 발의 자리(문제를 푸는 사람과 옆 사람이 함께 쓴다)
function limbs(L, hands, feet, Z, t, now) {
  for (let k = 0; k < 2; k++) {
    const w = L[15 + k], e = L[13 + k], H = hands[k]; if (w.v > 0.45 && e.v > 0.3) { const x = H.fx.f(w.x + (w.x - e.x) * 0.35, t), y = H.fy.f(w.y + (w.y - e.y) * 0.35, t), d = t - H.t, p = standing(x, y, Z); if (d > 0 && d < 0.3) H.v.lerp(p.clone().sub(H.p).divideScalar(Math.max(d, 0.015)), 0.6); else H.v.set(0, 0, 0); H.p.copy(p); H.px = x; H.py = y; H.t = t; H.seen = now; }
    const a = L[27 + k], q = L[31 + k], f = feet[k]; if (a.v > 0.5 && q.v > 0.4 && q.y < 1) { if (onFloor(f.fx.f((a.x + q.x) / 2, t), f.fy.f(Math.max(a.y, q.y), t), f.p)) f.seen = now; }
  }
}
// 옆에 선 친구: 두 번째 몸 인식이 준 자리. 문제를 푸는 사람과 같은 거리에 서 있다고 본다
const pH = () => [0, 1].map(k => ({ k, peer: true, on: false, seen: -1e9, p: V3(), v: V3(), fx: new Euro(1.8, 9), fy: new Euro(1.8, 9), px: 0, py: 0, t: 0 }));
export const pair = { on: false, since: 0, seen: -1e9, x: 0, sh: 1.2, head: 1.5, hands: pH(), feet: [0, 1].map(k => ({ k, on: false, seen: -1e9, p: V3(), fx: new Euro(1.2, 4), fy: new Euro(1.2, 4) })) };
function onPeer(l, now, ts) {
  if (!body.have || !cal.ok) return; const L = l.map(a => ({ x: (1 - a[0]) * cal.A, y: a[1], v: a[2] })), Z = body.z, ft = [27, 28, 29, 30, 31, 32].filter(i => L[i].v > 0.6 && L[i].y < 0.98); if (ft.length > 1 && body.feetSeen) { const i = ft.reduce((a, b) => L[b].y > L[a].y ? b : a), p = V3(); if (!onFloor(L[i].x, L[i].y, p) || -p.z - Z > 1) return; } /* 1m 넘게 뒤에 있는 사람은 구경꾼이라 세지 않는다 */ if (now - pair.seen > 1500) { pair.since = now; pair.x = NaN; } pair.seen = now; pair.lm = L;
  const x = standing((L[11].x + L[12].x + L[23].x + L[24].x) / 4, (L[23].y + L[24].y) / 2, Z).x, sh = standing(L[11].x, (L[11].y + L[12].y) / 2, Z).y, hd = standing(L[0].x, L[0].y, Z).y + 0.16, k = Number.isNaN(pair.x) ? 1 : 0.25; pair.x = k === 1 ? x : lerp(pair.x, x, k); pair.sh = lerp(pair.sh, sh, k); pair.head = lerp(pair.head, hd, k); pair.hands.forEach(h => { if (h.raw) h.p.copy(h.raw); }); limbs(L, pair.hands, pair.feet, Z, ts / 1000, now); pair.hands.forEach(h => (h.raw ||= V3()).copy(h.p));
}
function bodyStep(now) { pair.on = body.have && now - pair.seen < 1500 && (pair.on || now - pair.since > 1200); for (const h of pair.hands) h.on = pair.on && now - h.seen < 700; for (const f of pair.feet) f.on = pair.on && now - f.seen < 800; if (body.have && (now - gotAt < 4000 ? gotAt : now) - body.seen > 700) body.have = false; for (const h of hands) h.on = body.have && now - h.seen < 280; for (const f of feet) f.on = body.have && now - f.seen < 350; }

// ───────── 빛 읽기: 카메라 화면의 밝기와 색으로 3D의 조명과 반사를 맞춘다 ─────────
export const light = { lum: 0.35, warm: new T.Color(1, 1, 1), dir: V3(-0.5, 1, 0.55).normalize(), strength: 1, room: 0.3, at: -1e9 };
const EW = 64, EH = 32, envD = new Float32Array(EW * EH * 4), envT = new T.DataTexture(envD, EW, EH, T.RGBAFormat, T.FloatType); envT.mapping = T.EquirectangularReflectionMapping; envT.minFilter = envT.magFilter = T.LinearFilter; envT.wrapS = T.RepeatWrapping;
const pmrem = new T.PMREMGenerator(renderer), envOld = new Float32Array(EW * EH * 4); let envRT = null, last = null, envAt = 0; renderer.domElement.addEventListener('webglcontextrestored', () => { envAt = light.at = -1e9; }); /* 그래픽 연결이 되살아나면 그려 둔 빛 그림이 비어 있으니 다음 장에 바로 다시 만든다 */
// 세계마다 해는 하나: 방향, 채우는 빛, 해 세기, 그림자 끝의 부드러움. 거실의 창문이나 전등이 달과 초원을 비추지 않게 한다
pmrem._setSize = function () { this._cubeSize = 128; }; /* 바탕이 64x32점뿐이라 한 면 256점은 넘친다. 128점이면 셈이 3분의 1. three.js 안쪽 함수라 판을 올리면 다시 볼 것 */
const SUNS = { moon: [V3(0.80, 0.74, 0.12).normalize(), 0.10, 4.2, 1.6], animal: [V3(-0.66, 0.66, -0.34).normalize(), 0.42, 3.3, 3.0], magic: [V3(-0.56, 0.80, -0.34).normalize(), 0.34, 3.2, 7], sea: [V3(-0.34, 1, -0.10).normalize(), 0.95, 1.5, 10], dino: [null, 0.62, 2.3, 8] };
const sunOf = () => SUNS[worldNow()], PLUM = { moon: 0.17, animal: 0.21, magic: 0.2, sea: 0.16 }; // PLUM: 사진마다 밝기가 달라도 3D가 받는 둘레 빛의 평균은 같게
function readLight(px, now, force) {
  { const w = worldNow(); if (force || light.w !== w) { light.w = w; light.no = 0; light.at = -1e9; } } if (!force && now - light.at < (PHONE && light.no > 6 ? 4000 : 1600)) return; light.at = now; light.no = (light.no | 0) + 1;
  const lin = new Float32Array(32 * 18 * 3); let sr = 0, sg = 0, sb = 0, cx = 0, cw = 0, up = 0, dn = 0;
  for (let i = 0; i < 576; i++) { const r = (px[i * 4] / 255) ** 2.2, g = (px[i * 4 + 1] / 255) ** 2.2, b = (px[i * 4 + 2] / 255) ** 2.2; lin[i * 3] = r; lin[i * 3 + 1] = g; lin[i * 3 + 2] = b; sr += r; sg += g; sb += b; const l = r * 0.3 + g * 0.6 + b * 0.1, y = i / 32 | 0; { const w = l ** 4 * (y >= 9 && l > 0.45 ? 5 : y >= 11 ? 0 : 1); cx += w * (31 - i % 32); cw += w; } y < 9 ? up += l : dn += l; }
  { const r = (sr * 0.3 + sg * 0.6 + sb * 0.1) / 576; light.room = last === null ? r : lerp(light.room, r, 0.5); U.lift.value = clamp(Math.sqrt(0.07 / Math.max(light.room, 1e-3)), 1, 2.8); }
  const PE = plateEnv[worldNow()]; if (PE && !(worldNow() === 'dino')) { const g = PLUM[worldNow()] / PE.m; sr = sg = sb = 0; for (let i = 0; i < 576; i++) { const j = i * 3; for (let c = 0; c < 3; c++) lin[j + c] = lin[j + c] * 0.05 + PE.L[j + c] * g; sr += lin[j]; sg += lin[j + 1]; sb += lin[j + 2]; } }
  else if (space.on && space.kind) { const K = space.kind === 1 ? [128, 116, 98, 0.62, 0.62, 0.66, 0.4, 0.35, 0.22] : [124, 126, 110, 0.56, 0.6, 0.5, 0.24, 0.3, 0.18]; sr = sr * 0.25 + K[0]; sg = sg * 0.25 + K[1]; sb = sb * 0.25 + K[2]; for (let i = 0; i < 576; i++) { const y = 1 - (i / 32 | 0) / 17, j = i * 3, s = clamp((y - 0.35) * 5, 0, 1); for (let c = 0; c < 3; c++) lin[j + c] = lin[j + c] * 0.05 + lerp(K[6 + c], K[3 + c], s) * 0.8; } }
  else if (space.moon) { sr = sr * 0.3 + 92; sg = sg * 0.3 + 95; sb = sb * 0.32 + 112; for (let i = 0; i < 576; i++) { const y = 1 - (i / 32 | 0) / 17, j = i * 3; lin[j] = lin[j] * 0.04 + (y < 0.4 ? 0.34 : 0.03); lin[j + 1] = lin[j + 1] * 0.04 + (y < 0.4 ? 0.345 : 0.036); lin[j + 2] = lin[j + 2] * 0.04 + (y < 0.4 ? 0.37 : 0.075); } }
  else if (water.on) { sr = sr * 0.45 + 6; sg = sg * 0.9 + 60; sb = sb * 0.95 + 74; for (let i = 0; i < 576; i++) { const y = 1 - (i / 32 | 0) / 17, j = i * 3; lin[j] = lin[j] * 0.35 + 0.02; lin[j + 1] = lin[j + 1] * 0.6 + 0.05 + y * 0.2; lin[j + 2] = lin[j + 2] * 0.65 + 0.09 + y * 0.24; } } const m = [sr / 576, sg / 576, sb / 576], lum = m[0] * 0.3 + m[1] * 0.6 + m[2] * 0.1, k = last === null ? 1 : 0.35; last = 1;
  light.lum = lerp(light.lum, lum, k); const mx = Math.max(...m, 1e-3); light.warm.lerp(new T.Color(m[0] / mx, m[1] / mx, m[2] / mx), k);
  const bx = cw > 0 ? cx / cw / 31 - 0.5 : -0.2; light.dir.lerp(V3((clamp(bx * 2.4, -0.9, 0.9) || -0.3) * (water.on ? 0.4 : 1), 1.05, 0.5).normalize(), k).normalize(); // 밝은 창·전등이나 바닥에 든 햇빛이 있는 쪽에서 빛이 온다
  if (sunOf()[0]) light.dir.copy(sunOf()[0]); light.strength = clamp(0.8 + (up - dn) / 288 * 1.5, 0.6, 1.4);
  const gain = clamp(0.62 / Math.max(light.lum, 0.05), 1.5, 5) * clamp(light.lum * 2.6, 0.5, 1.15), d = V3(), hx = Math.PI * HFOV / 360, hy = hx * 0.6;
  const wc = [light.warm.r, light.warm.g, light.warm.b];
  for (let y = 0; y < EH; y++) for (let x = 0; x < EW; x++) {
    const el = (0.5 - (y + 0.5) / EH) * Math.PI, a = ((x + 0.5) / EW - 0.5) * 2 * Math.PI, i = ((EH - 1 - y) * EW + x) * 4; d.set(Math.cos(el) * Math.cos(a), Math.sin(el), Math.cos(el) * Math.sin(a)); const az = Math.atan2(d.x, -d.z);
    let u = 0.5 + az / (2 * hx) * 0.5; u = Math.abs(((u % 2) + 2) % 2 - 1); const v = clamp(0.5 - el / (2 * hy), 0, 1), xi = Math.min(31, (1 - u) * 32 | 0), yi = Math.min(17, v * 18 | 0), j = (yi * 32 + xi) * 3; // 영상 밖의 방은 보이는 부분을 거울처럼 이어 어림한다
    const lobe = Math.max(0, d.dot(light.dir)) ** 24 * 7 * light.strength, sky = Math.max(0, d.y) * 0.35, hl = Math.max(lin[j], lin[j + 1], lin[j + 2]) > 0.7 ? 2.6 : 1;
    for (let c = 0; c < 3; c++) envD[i + c] = lin[j + c] * gain * hl * 0.75 + (0.1 + sky + lobe) * wc[c] * clamp(light.lum * 3.4, 0.55, 1.25); envD[i + 3] = 1;
  }
  { /* 비치는 빛 그림은 한 번 만드는 데 그래픽 칩을 크게 쓴다. 세계가 바뀌었거나 앞에 만든 것과 4% 넘게 달라졌을 때만(적어도 20초에 한 번은) 다시 만든다 */ let d = 0, s = 0; for (let i = 0; i < envD.length; i++) if ((i & 3) < 3) { d += Math.abs(envD[i] - envOld[i]); s += envOld[i]; } if (force || !envRT || light.no < 2 || now - envAt > 20000 || d > s * 0.04) { envOld.set(envD); envAt = now; envT.needsUpdate = true; envRT = pmrem.fromEquirectangular(envT, envRT); } } scene.environment = envRT.texture; if (envNow !== envRT.texture) { envNow = envRT.texture; shiny.forEach(m => { m.envMap = envNow; m.needsUpdate = true; }); } { const b = space.moon ? 2.1 : 0.95; shiny.forEach(m => m.envMapIntensity = m.userData.env * b); }
}
const shiny = []; let envNow = null; export const ownEnv = (m, k) => { m.userData.env = k; shiny.push(m); if (envNow) { m.envMap = envNow; m.needsUpdate = true; } return m; }; // 재질의 envMapIntensity는 그림을 직접 물려야 듣는다(장면 전체 그림에는 안 듣는다)
export function studioLight(rgb = [0.55, 0.62, 0.5]) { const p = new Uint8ClampedArray(32 * 18 * 4); for (let i = 0; i < 576; i++) { const y = (i / 32 | 0) / 17, k = 1.25 - y * 0.85; for (let c = 0; c < 3; c++) p[i * 4 + c] = 255 * rgb[c] * k; } last = null; readLight(p, performance.now(), true); }
const SEAC = new T.Color(0.74, 0.98, 1), SUNC = [new T.Color(1, 0.97, 0.92), new T.Color(1, 0.86, 0.66), new T.Color(1, 0.94, 0.82)]; function lightStep(dt) {
  const t = damp(dt, 0.6), P = body.have ? V3(body.x * 0.5, 0, -body.z - (space.on ? 1.4 : 0.4)) : V3(0, 0, -3.6); sun.target.position.lerp(P, t); sun.position.copy(sun.target.position).addScaledVector(light.dir, 10); const R = space.on ? 6.8 : 4.2, c = sun.shadow.camera; if (c.right !== R) { c.left = c.bottom = -R; c.right = c.top = R; c.updateProjectionMatrix(); }
  sun.intensity = lerp(sun.intensity, 2.6 * light.strength * clamp(light.lum * 3.2, 0.5, 1.2) * sunOf()[2], t); scene.environmentIntensity = lerp(scene.environmentIntensity, sunOf()[1], t); sun.shadow.radius = Math.max(1.2, sunOf()[3] * Math.min(1, sun.shadow.mapSize.x / 2048 * 1.3)); rimStep(t); rough_.value.fromArray(ROUGH[worldNow()] || ROUGH.dino); fine.value = power.lv ? 6 : PHONE ? 8 : 12; sun.color.lerp(water.on ? SEAC : space.on ? SUNC[space.kind] : light.warm, t); floor.material.opacity = water.on ? 0.44 : space.moon ? 0.76 : space.on ? (space.kind === 1 ? 0.66 : 0.78) : 0.46;
}

// ───────── 카메라와 일꾼 ─────────
export const cam = document.querySelector('#cam'); let worker = null, useMain = false, ready = false, busy = false, tracking = false, vtex = null, live = null, mtex = null, onFrame = null; export const stat = { ms: 0, fps: 0, lag: 0, model: '', worker: false, frame: 16, scale: 1 };
let source = null; // 시험용 영상(캔버스나 비디오)을 카메라 대신 쓸 때
export function setSource(s) { source = s; }
export async function loadTracker() {
  let lite = Q.has('pose') ? Q.get('pose') === 'lite' : PHONE; try { if (!Q.has('pose')) lite ||= localStorage.getItem('jqwar_pose') === 'lite'; } catch {} stat.asked = lite;
  if (typeof Worker !== 'undefined' && !Q.has('main')) try {
    worker = new Worker('./worker.js?v=21'); await new Promise((ok, no) => { const to = setTimeout(() => no(new Error('늦음')), 120000); worker.onerror = e => { clearTimeout(to); no(e); }; worker.onmessage = e => { clearTimeout(to); e.data.ready ? ok() : no(new Error(e.data.fail)); }; worker.postMessage({ lib: LIB, lite }); });
    worker.onmessage = e => { busy = false; again?.(); got(e.data); }; worker.onerror = e => console.error(e); stat.worker = true; ready = true; return;
  } catch (e) { console.warn('따로 도는 인식이 안 돼 화면 쪽에서 합니다', e); worker?.terminate(); worker = null; }
  useMain = true; await new Promise((ok, no) => { const s = document.createElement('script'); s.src = './worker.js?v=21'; s.onload = ok; s.onerror = no; document.head.append(s); }); await self.QWT.init(LIB, lite); ready = true;
}
export async function startCamera(back) { if (!source) { await openCamera(cam, { hd: true, back, light: PHONE && Q.get('cam') !== '1080', fps: PHONE ? 30 : 0 }); try { const s = cam.srcObject.getVideoTracks()[0].getSettings(); stat.cam = `${s.width}x${s.height} ${Math.round(s.frameRate || 0)}장`; } catch {} } const v = source || cam; cal.A = (v.videoWidth || v.width) / (v.videoHeight || v.height); cal.pitch = Q.has('pitch') ? +Q.get('pitch') * Math.PI / 180 : source ? 0 : cal.tilt || 0; cal.ok = ground.ok = false; resize(); if (!source) { vtex?.dispose(); vtex = new T.VideoTexture(cam); vtex.flipY = false; vtex.generateMipmaps = false; vtex.minFilter = vtex.magFilter = T.LinearFilter; U.map.value = vtex; } if (!tracking) { tracking = true; pump(); } } // 몸 인식 첫 장이 늦어도 내 모습은 바로 보인다
export function stopCamera() { ground.ok = false; manEdge.rest(); const s = cam.srcObject; if (s) { s.getTracks().forEach(t => t.stop()); cam.srcObject = null; } tracking = false; body.have = false; }
let again = null; async function pump() { // 새 영상이 올 때마다 일꾼이 쉬고 있으면 넘긴다. 화면에는 인식이 끝난 그 장면을 보여 줘서 사람 테두리와 3D가 어긋나지 않게 한다
  let lastT = -1, wait = 0, seen = performance.now(), cutAt = 0, tok = 0, slim = 0; stat.kick = stat.recut = stat.replay = 0; const step = async cap => {
    if (!tracking) return; if (busy) { wait = cap; return; } wait = 0; const v = source || cam, w = v.videoWidth || v.width, h = v.videoHeight || v.height;
    if (w && ready && !busy) { busy = true; try { if (worker) { const my = ++tok; const c0 = cutAt = performance.now(); const bmp = await createImageBitmap(v); if (my !== tok) { bmp.close(); return; } stat.cut = lerp(stat.cut || 0, performance.now() - c0, 0.05); cutAt = 0; worker.postMessage({ bmp, w, h, ts: performance.now(), cap }, [bmp]); } else { const o = self.QWT.run(v, w, h, performance.now()); o.cap = cap; o.vid = v; busy = false; got(o); } } catch (e) { busy = false; cutAt = 0; } }
  };
  again = () => { if (wait) step(performance.now() - wait > 45 ? performance.now() : wait); }; // 일하는 동안 새 장면이 왔으면 쉬지 않고 바로 이어서 본다
  if (!source && cam.requestVideoFrameCallback) { const f = (now, m) => { if (!tracking) return; seen = performance.now(); { const p = m.presentedFrames, q = stat.pl; stat.pf = (stat.pf || 0) + (p > q ? p - q : 1); stat.pl = p; } /* 영상을 새로 붙이면 이 수가 처음부터 다시 세어질 수 있어 늘어난 만큼만 쌓는다 */ step(m.captureTime && now - m.captureTime < 500 ? m.captureTime : now); cam.requestVideoFrameCallback(f); }; cam.requestVideoFrameCallback(f);
    const id = setInterval(() => { // 새 장면 소식이 끊기거나 한 장 떠내기가 안 끝나면 스스로 다시 잇는다. 안 그러면 몸 인식이 영영 멈춘다
      if (!tracking) return clearInterval(id); if (document.hidden) { seen = performance.now(); return; } const now = performance.now(); if (cutAt && now - cutAt > 1500) { tok++; cutAt = 0; busy = false; stat.recut++; }
      if (cam.videoWidth < 16) { slim ||= now; if (now - slim > 3000) { slim = now; stat.replay++; const s = cam.srcObject; cam.srcObject = null; cam.srcObject = s; cam.play().catch(() => {}); } return; } slim = 0; if (now - seen > 300 && !busy && cam.readyState > 1) { stat.kick++; step(now); } }, 33); }
  else { const f = () => { if (!tracking) return; const now = performance.now(); if (now - lastT > 30) { lastT = now; step(now); } requestAnimationFrame(f); }; f(); }
}
let gotAt = 0;
function got(o) {
  const now = performance.now(); if (o.err) console.error(o.err); if (!tracking) { o.bmp?.close(); return; }
  if (gotAt) stat.fps = lerp(stat.fps || 30, 1000 / Math.max(1, now - gotAt), 0.1); gotAt = now; stat.ms = lerp(stat.ms || o.ms, o.ms || 0, 0.1); stat.lag = lerp(stat.lag || now - o.cap, now - o.cap, 0.1); stat.model = o.model; stat.gn = (stat.gn || 0) + 1; if (o.dg) stat.dg = o.dg; if (o.wm) stat.wm = o.wm; if (o.pc) stat.pc = o.pc; stat.n = o.n || 0; stat.sg = lerp(stat.sg || 0, o.sg || 0, 0.05);
  if (o.model === 'lite' && !stat.asked) { stat.asked = true; try { localStorage.setItem('jqwar_pose', 'lite'); } catch {} }
  if (o.bmp) { const A = o.bmp.width / o.bmp.height; if (Math.abs(A - cal.A) > 0.01) { cal.A = A; cal.ok = ground.ok = false; resize(); } if (!vtex || vtex.isVideoTexture || vtex.image?.width !== o.bmp.width || vtex.image?.height !== o.bmp.height) { vtex?.dispose(); vtex = new T.Texture(); vtex.flipY = false; vtex.generateMipmaps = false; vtex.minFilter = vtex.magFilter = T.LinearFilter; vtex.colorSpace = T.NoColorSpace; } const prev = vtex.image; vtex.image = o.bmp; vtex.needsUpdate = true; prev?.close?.(); }
  else if (o.vid) { if (!vtex || vtex.image !== o.vid) { vtex = new T.VideoTexture(o.vid); vtex.flipY = false; vtex.generateMipmaps = false; vtex.minFilter = vtex.magFilter = T.LinearFilter; } vtex.needsUpdate = true; }
  U.map.value = vtex; stat.fresh = true; stat.at = now; if (o.light) readLight(o.light, now);
  if (o.mask) { if (!mtex || mtex.image.width !== o.mw || mtex.image.height !== o.mh) { mtex?.dispose(); mtex = new T.DataTexture(o.mask, o.mw, o.mh, T.RedFormat, T.UnsignedByteType); mtex.minFilter = mtex.magFilter = T.LinearFilter; mtex.unpackAlignment = 1; U.px.value.set(1 / o.mw, 1 / o.mh); } mtex.image.data = o.mask; mtex.needsUpdate = true; U.mask.value = mtex; live = now; }
  if (o.lm) onBody(o, now); if (o.l2) onPeer(o.l2, now, o.t2 || o.ts || now); if (pair.on) pair.hands.forEach(h => { if (h.raw) h.p.copy(h.raw).addScaledVector(h.v, clamp((o.ts || now) / 1000 - h.t, 0, 0.22) * 0.8); }); /* 옆 사람 손은 조금 앞의 장면에서 찾은 것이라, 지금 장면까지 움직였을 만큼 옮겨 놓는다 */ if (o.grid) { readFloor(o.grid, o); readMan(o.grid, o); } onFrame?.();
}
// ───────── 실제 바닥이 어디까지 이어지는지: 발밑 색에서 위로 훑다가 벽·가구를 만나는 곳을 찾는다 ─────────
const gU = water.W.uK = U.uK = { value: V3(1, 1, 0) }; export const ground = { far: new Float32Array(24).fill(9), ok: false }; water.W.uFar = U.uFar = { value: ground.far }; bgMat.uniforms = manMat.uniforms = U;
function readFloor(g, o) {
  if (!body.have || !cal.ok) return; const W = 96, H = 54, at = (x, y) => { const i = (y * W + x) * 4; return [g[i], g[i + 1], g[i + 2]]; }, man = (x, y) => o.mask && o.mask[Math.min(o.mh - 1, y / H * o.mh | 0) * o.mw + Math.min(o.mw - 1, x / W * o.mw | 0)] > 60;
  const hor = 0.5 - Math.tan(cal.pitch) * cal.fy, top = Math.max(0, Math.ceil((hor + 0.03) * H)), raw = [];
  for (let c = 0; c < 24; c++) { const x = 95 - (c * 4 + 2); let m = null, y = H - 1, miss = 0, last = H; for (; y > top; y--) { if (man(x, y)) { continue; } const a = at(x, y); if (!m) { m = a; continue; } const s = a[0] + a[1] + a[2] + 12, t = m[0] + m[1] + m[2] + 12, d = Math.abs(a[0] / s - m[0] / t) + Math.abs(a[1] / s - m[1] / t) + Math.abs(a[2] / s - m[2] / t), l = Math.abs(Math.log(s / t)); if (d > 0.055 || l > 0.5) { if (++miss > 1) break; } else { miss = 0; last = y; const k = 0.3; m = m.map((v, i) => v + (a[i] - v) * k); } } raw.push(last > H - 3 ? 1 : last / H); }
  for (let c = 0; c < 24; c++) { const n = [raw[Math.max(0, c - 1)], raw[c], raw[Math.min(23, c + 1)]].sort((a, b) => a - b)[1], p = V3(); let z = 9; if (n < 1 && onFloor(cal.A * (c + 0.5) / 24, n, p)) z = Math.min(9, -p.z); else if (n >= 1) z = body.z; ground.far[c] = ground.ok ? lerp(ground.far[c], z, 0.25) : z; } ground.ok = true;
}
/* 방 빛 재기: 작은 그림(96x54)에서 벽 색(색온도), 사람의 밝은 쪽 값(노출), 몸통 좌우의 밝기 기울기를 재어 둔다. manedge.js가 그만큼 되돌린 뒤 세계의 빛을 입힌다. 기기 안에서만 쓴다 */
const roomH = new Uint16Array(64);
function readMan(g, o) {
  if (!o.mask || !body.have) return; const W = 96, H = 54, K = U.lift.value, h = roomH.fill(0), S = [], lum = i => (g[i] * 0.299 + g[i + 1] * 0.587 + g[i + 2] * 0.114) / 255; let r = 0, v = 0, b = 0, n = 0, tot = 0;
  for (let y = 0; y < H; y++) for (let x = 0, a = -1; x <= W; x++) {
    const i = (y * W + x) * 4, m = x < W ? o.mask[Math.min(o.mh - 1, (y + 0.5) / H * o.mh | 0) * o.mw + Math.min(o.mw - 1, (x + 0.5) / W * o.mw | 0)] : 0;
    if (x < W && m < 20) { r += (g[i] / 255) ** 2.2; v += (g[i + 1] / 255) ** 2.2; b += (g[i + 2] / 255) ** 2.2; n++; }
    if (m > 225) { const l = lum(i); h[Math.min(63, l * K / (1 + (K - 1) * l) * 64 | 0)]++; tot++; if (a < 0) a = x; continue; }
    if (a < 0) continue; const w = x - a, c = (x + a - 1) / 2; if (w > 4 && w < 30) { let p = 0, q = 0; for (let j = a; j < x; j++) { const t = (j - c) / (w / 2); if (Math.abs(t) > 0.85) continue; p += t * Math.log(lum((y * W + j) * 4) + 0.03); q += t * t; } if (q > 0.2) S.push(-2.2 * p / q); } a = -1; /* 영상은 거울처럼 뒤집혀 보이므로 기울기의 부호를 바꾼다 */
  }
  if (n < 300 || tot < 60) return; let c = 0, i = 63; while ((c += h[i]) < tot * 0.1 && i > 0) i--; const ex = clamp((0.59 / ((i + 0.5) / 64)) ** 1.1, 0.88, 1.22), a = (r + v + b) / 3, f = x => clamp((a / Math.max(x, 1e-4)) ** 0.25, 0.90, 1.12), R = f(r), G = f(v), B = f(b), M = manEdge.room;
  M.c.set(R, G, B).multiplyScalar(ex / (R * 0.3 + G * 0.6 + B * 0.1)); M.x = S.length > 5 ? clamp(S.sort((p, q) => p - q)[S.length >> 1], -0.35, 0.35) : 0;
}
// 벽이나 가구 위에는 바닥 그림자를 드리우지 않는다
floor.material.onBeforeCompile = m => { softShadow(m, 'vWp'); // 그림자 받는 바닥: 땅의 굽이를 따르고, 거실이 남아 있을 때만 벽 뒤를 자른다(정글 구멍 안쪽은 남긴다)
  Object.assign(m.uniforms, { uFar: { value: ground.far }, uK: gU, hor: space.W.hor, spc: space.W.spc, sea: water.W.far, jgl: space.W.jgl, view: water.W.view });
  m.vertexShader = m.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec4 vCp; uniform vec3 hor; uniform float spc;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float z=max(0.,-transformed.z-hor.z); transformed.y-=step(.01,spc)*hor.y*z*z; }').replace('#include <fog_vertex>', '#include <fog_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz; vCp=gl_Position;'); // 이 바닥은 옮기거나 돌리지 않으므로 transformed가 곧 세계 좌표다
  m.fragmentShader = m.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp; varying vec4 vCp; uniform float uFar[24]; uniform vec3 uK; uniform vec4 view; uniform float spc,sea,jgl; float eg(float y,float b){ return .60+.30*smoothstep(.62,1.02,y)+.034*sin(y*6.3+b*2.4+.8)+.018*sin(y*14.7+b*4.1)+.008*sin(y*37.+b*1.7); }`).replace('#include <tonemapping_fragment>', `if(uK.z>.5&&vWp.z<-.05&&max(spc,sea)<.98){ float c=clamp((-vWp.x/vWp.z*uK.x/uK.y+.5)*24.-.5,0.,22.99); int i=int(c); vec2 s=vCp.xy/vCp.w*.5+.5; float f=max(uK.z,mix(uFar[i],uFar[i+1],fract(c)))+.70*jgl*smoothstep(-.42,-.10,abs(s.x-.5)*view.y-eg(s.y,step(.5,s.x))), k=smoothstep(f+.04,f-.42,-vWp.z); k=max(k,jgl*smoothstep(-.012,.012,abs(s.x-.5)*view.y-eg(s.y,step(.5,s.x)))); gl_FragColor.a*=max(k,max(spc,sea)); }\n#include <tonemapping_fragment>`); };
export function floorBehind(x, z) { if (!ground.ok) return body.have ? body.z + 0.5 : 9; const c = clamp(((x / z * cal.fy + cal.A / 2) / cal.A) * 24 | 0, 0, 23); return ground.far[c]; } // 그 방향으로 바닥이 끝나는 거리
// 휴대폰 기울기(안드로이드는 허락 없이 읽힌다): 카메라가 아래를 얼마나 보는지. 못 읽으면 수평으로 본다
addEventListener('deviceorientation', e => { if (e.beta === null) return; const r = Math.PI / 180, back = cam.srcObject?.getVideoTracks?.()[0]?.getSettings?.().facingMode !== 'user', p = Math.asin(Math.cos(e.beta * r) * Math.cos(e.gamma * r)) * (back ? 1 : -1); if (Math.abs(p) < 0.7) { cal.tilt = cal.tilt === null ? p : lerp(cal.tilt, p, 0.05); if (tracking && !source) cal.pitch = cal.tilt; } });

// ───────── 그리기와 화질 자동 조절 ─────────
const Lay = { W: 1, H: 1 }; export const layout = Lay; const PHONE = matchMedia('(pointer: coarse)').matches, WEAK = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4, SLOW = +Q.get('slow') || 0; export const power = { lv: 0 }; // lv: 느린 기기에서 덜어 내는 단계(1 그림자 작게, 2 풀 반만, 3 더 낮은 화질)
let rows = +Q.get('rows') || (PHONE ? WEAK ? 600 : 720 : Math.min(1080, innerHeight * Math.min(devicePixelRatio || 1, 2))), capRows = PHONE ? WEAK ? 600 : 720 : 2160, fsum = 0, fn = 0, coolAt = 0;
export function resize() {
  const W = innerWidth, H = innerHeight; Lay.W = W; Lay.H = H; const max = H * Math.max(devicePixelRatio || 1, 1); rows = Math.min(rows, Math.max(max, 720)); renderer.setPixelRatio(rows / H); renderer.setSize(W, H, false); stat.rows = Math.round(rows);
  const a = W / H, A = cal.A, s = Math.max(1, a / A); Lay.vis = 1 / s; U.sc.value.set(a >= A ? 1 : a / A, 1 / s); // 화면을 꽉 채우고 넘치는 쪽을 자른다
  camera.aspect = a; camera.fov = 2 * Math.atan(0.5 / cal.fy / s) * 180 / Math.PI; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
function quality(ms, now) { // 버벅이면 그리는 점 수·그림자를 줄이고, 여유가 있으면 화면이 가진 만큼 올린다
  if (SLOW) ms = SLOW * ((rows / 720) ** 2 * 0.7 + 0.3) * [1, 0.88, 0.78, 0.72][power.lv]; else if (Q.has('rows') || Q.has('raf') || ms > 200) return; if (PHONE) ms = Math.min(ms, 100); fsum += ms; fn++; if (fsum < 2500) return; const m = fsum / fn; fsum = fn = 0; stat.frame = m; const max = Math.min(capRows, innerHeight * (devicePixelRatio || 1)), slow = PHONE ? 44 : 36;
  if (PHONE) { if (m > slow && power.lv < 2 && now > coolAt) { power.lv++; coolAt = now + 15000; if (power.lv > 1) shadow(512); } } else if (m > slow && rows > 540) { capRows = rows * 0.85; rows = Math.max(540, rows * 0.8); coolAt = now + 15000; if (rows <= 720) shadow(1024); resize(); } else if (m > slow && power.lv < 3) { power.lv++; coolAt = now + 60000; shadow(512); if (power.lv === 3) { rows = capRows = 432; resize(); } } else if (m < 18 && rows < max * 0.99 && now > coolAt) { rows = Math.min(max, rows * 1.25); coolAt = now + 5000; resize(); }
}
function shadow(n) { if (sun.shadow.mapSize.x === n) return; sun.shadow.mapSize.set(n, n); sun.shadow.map?.dispose(); sun.shadow.map = null; } sun.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048);
export const beat = { s: 0 }; let shade = 0, lit = -1; /* beat: 그림자 차례. look.js의 발밑 그늘이 같은 장에 겹치지 않게 본다 */ function lights() { if (lit === scene.children.length) return; lit = scene.children.length; scene.traverse(o => { if (o.isLight) o.layers.enableAll(); }); }
const holeM = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }); // 돌판 자리에는 사람 앞의 공룡도 그리지 않는다
export const onTop = o => o.traverse(m => { m.layers.set(1); if (m.isMesh && !m.material.transparent && !m.material.alphaTest) m.layers.enable(3); }), underFoot = o => o.traverse(m => m.layers.set(2));
const tmpV = V3(), tmpB = new T.Sphere();
// 마지막 한 겹: 사람·3D·배경이 한 렌즈로 찍힌 것처럼 옅은 공기와 빛줄기, 가장자리 어두움, 고운 잡티를 온 화면에 함께 얹는다. 공룡 월드는 진짜 방이라 하지 않는다
// a 해 쪽에서 번지는 공기, r 빛줄기(빛깔 셋과 세기), p 해가 있는 화면 자리, v 가장자리 어두움
const LENS = { sea: { a: [0.16, 0.60, 0.68, 0.075], r: [0.60, 0.96, 0.94, 0.12], p: [0.30, 1.22], v: 0.24 }, moon: { a: [0, 0, 0, 0], r: [0, 0, 0, 0], p: [1.3, 1.1], v: 0.26 }, animal: { a: [1.0, 0.80, 0.52, 0.085], r: [1.0, 0.86, 0.60, 0.05], p: [0.10, 1.12], v: 0.17 }, magic: { a: [0.90, 0.96, 0.66, 0.07], r: [1.0, 0.96, 0.72, 0.10], p: [0.36, 1.16], v: 0.24 } };
export const lens = { on: true, U: { lA: { value: new T.Vector4() }, lR: { value: new T.Vector4() }, lP: { value: V3(0, 1, 1.78) }, lV: { value: new T.Vector2(0, 0.05) }, tm: water.W.tm } }, lensScene = new T.Scene();
{ const q = new T.Mesh(quad, new T.ShaderMaterial({ uniforms: lens.U, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.SrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, vertexShader: 'varying vec2 s; void main(){ s=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 s; uniform vec4 lA,lR; uniform vec3 lP; uniform vec2 lV; uniform float tm; void main(){ vec2 c=(s-.5)*vec2(lP.z,1.); float v=1.-lV.x*smoothstep(.34,1.10,length(c)); vec3 add=vec3(0.); float k=0.;
    if(lA.a+lR.a>.001){ vec2 q=(s-lP.xy)*vec2(lP.z,1.); float d=length(q), a=atan(q.x,-q.y), f=smoothstep(1.75,.10,d), r=(.5+.5*sin(a*19.+tm*.10+1.4*sin(a*7.-tm*.06)))*(.5+.5*sin(a*37.-tm*.08+2.)); r=r*r*1.7+.12*r; add=lA.rgb*lA.a*f+lR.rgb*lR.a*r*f*smoothstep(1.55,.55,d); k=(lA.a*f+lR.a*r*f*.6)*.75; }
    float g=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233))+mod(tm,7.)*91.7)*43758.5453)-.5; gl_FragColor=vec4(add*v,(1.-k)*v*(1.-lV.y*.5+g*lV.y)); }` })); q.frustumCulled = false; lensScene.add(q); }
// 카메라 바로 앞의 풀: 두 귀퉁이에 초점이 흐린 채 걸려 깊이를 준다. 가운데의 사람은 가리지 않는다. [그림, 너비, 높이, 빛깔]
const FORE = { animal: ['fg_sav', 0.33, 0.40, [0.74, 0.70, 0.62]], magic: ['fg_mag', 0.30, 0.36, [0.62, 0.66, 0.52]] }, near_ = { k: '', a: 0, M: [] };
function nearStep(w, k) {
  const P = FORE[w]; if (!near_.M.length) { if (!P) return; for (const s of [-1, 1]) { const m = new T.Mesh(quad, new T.ShaderMaterial({ uniforms: { t: { value: null }, b: { value: new T.Vector4() }, c: { value: V3(1, 1, 1) }, o: { value: 0 }, tm: water.W.tm }, side: T.DoubleSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 s; uniform vec4 b; void main(){ s=uv; gl_Position=vec4(b.xy+uv*b.zw,0.,1.); }', fragmentShader: `varying vec2 s; uniform sampler2D t; uniform vec3 c; uniform float o,tm; void main(){ vec2 q=s; q.x+=sin(tm*${s < 0 ? '.9' : '.75'}+q.y*2.)*.014*q.y*q.y; vec4 a=texture2D(t,q); gl_FragColor=vec4(a.rgb*c,a.a*o); }` })); m.frustumCulled = false; m.renderOrder = -1; m.visible = false; lensScene.add(m); near_.M.push(m); } }
  const [L, R] = near_.M; if (!P) { L.visible = R.visible = false; return; } if (near_.k !== w) { near_.k = w; const t = new T.TextureLoader().load(`a/tex/${P[0]}.webp`); t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; L.material.uniforms.t.value?.dispose(); L.material.uniforms.t.value = R.material.uniforms.t.value = t; }
  for (const m of [L, R]) { const U_ = m.material.uniforms; m.visible = k > 0.6; U_.o.value = clamp((k - 0.6) * 2.5, 0, 1); U_.c.value.set(...P[3]); } L.material.uniforms.b.value.set(-1.02, -1.02, P[1] * 2, P[2] * 2); R.material.uniforms.b.value.set(1.02, -1.02, -P[1] * 1.8, P[2] * 1.7);
}
function lensStep() { const w = worldNow(), P = LENS[w]; if (!P || !lens.on || power.lv > 1 || OFFL) return; const k = w === 'sea' ? clamp(water.W.far.value, 0, 1) : space.W.spc.value, U_ = lens.U; nearStep(w, k); if (k < 0.01) return; U_.lA.value.set(P.a[0], P.a[1], P.a[2], P.a[3] * k); U_.lR.value.set(P.r[0], P.r[1], P.r[2], P.r[3] * k); U_.lP.value.set(P.p[0], P.p[1], camera.aspect); U_.lV.value.set(P.v * k, 0.028 * k); renderer.render(lensScene, flat); }
const OFFL = Q.get('lens') === '0'; // ?lens=0 이면 끈다
// 톱니 다듬기: 다 그린 화면을 한 번 베껴, 밝기가 갑자기 바뀌는 자리만 그 결을 따라 섞는다. 비늘·갈기·가는 부품의 자글거림까지 잡는다. 글자와 단추는 따로 그려져 걸리지 않는다. ?aa=0 이면 끈다
const OFFA = Q.get('aa') === '0', aaU = { t: { value: null }, p: { value: new T.Vector2() } }, aaScene = new T.Scene(), aaS = new T.Vector2();
{ const q = new T.Mesh(quad, new T.ShaderMaterial({ uniforms: aaU, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 s; void main(){ s=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 s; uniform sampler2D t; uniform vec2 p; const vec3 L=vec3(.299,.587,.114); void main(){ vec3 c=texture2D(t,s).rgb; float m=dot(c,L), a=dot(texture2D(t,s+vec2(-.5,.5)*p).rgb,L), b=dot(texture2D(t,s+vec2(.5,.5)*p).rgb,L), d=dot(texture2D(t,s+vec2(-.5,-.5)*p).rgb,L), e=dot(texture2D(t,s+vec2(.5,-.5)*p).rgb,L); float lo=min(m,min(min(a,b),min(d,e))), hi=max(m,max(max(a,b),max(d,e)));
    if(hi-lo<max(.045,hi*.11)){ gl_FragColor=vec4(c,1.); return; } vec2 g=vec2(-((a+b)-(d+e)),(a+d)-(b+e)); float r=max((a+b+d+e)*.03125,.0078); g=clamp(g/(min(abs(g.x),abs(g.y))+r),-6.,6.)*p; vec3 A=.5*(texture2D(t,s-g*.1667).rgb+texture2D(t,s+g*.1667).rgb), B=A*.5+.25*(texture2D(t,s-g*.5).rgb+texture2D(t,s+g*.5).rgb); float k=dot(B,L); gl_FragColor=vec4(k<lo||k>hi?A:B,1.); }` })); q.frustumCulled = false; aaScene.add(q); }
function aaStep() { if (OFFA || PHONE || power.lv > 0) return; renderer.getDrawingBufferSize(aaS); if (!aaU.t.value || aaU.t.value.image.width !== aaS.x || aaU.t.value.image.height !== aaS.y) { aaU.t.value?.dispose(); aaU.t.value = new T.FramebufferTexture(aaS.x, aaS.y); aaU.t.value.minFilter = aaU.t.value.magFilter = T.LinearFilter; aaU.p.value.set(1 / aaS.x, 1 / aaS.y); } renderer.copyFramebufferToTexture(aaU.t.value); renderer.render(aaScene, flat); }
export const warmScreens = () => Promise.all([...[manScene, lensScene].map(s => renderer.compileAsync(s, flat)), manEdge.warm(), renderer.compileAsync(new T.Mesh(quad, holeM), camera, scene)]).catch(e => console.warn(e)); /* 사람이 처음 보일 때 멈칫하지 않게 */
let inDraw = 0, drawNo = 0; { const P = T.Skeleton.prototype, u = P.update; P.update = function () { if (inDraw) { if (this._dn === drawNo) return; this._dn = drawNo; } u.call(this); }; }
/* 금빛 한 줄기: 고리와 보물상자가 한 장마다 shine으로 자리와 세기를 더하면, 그 합을 사람(manedge.js의 hG·hL)과 3D 재질(wGlow)과 바닥 판(glowPool)에 함께 넘긴다. 아무도 부르지 않으면 저절로 0이다 */
export const glowHue = V3(1, .66, .28), glowLR = new T.Vector2(1, 1), glow = { k: 0, S: [0, 0, 0, 0, 0, 0] }, shine = (x, y, z, k, r, sep = 0) => { const S = glow.S; if (!(k > 0)) return; S[0] += x * k; S[1] += y * k; S[2] += z * k; S[3] += r * k; S[4] += k; S[5] += sep * k; };
export const glowPool = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -60, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.DstColorFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { k: { value: 0 }, sp: { value: 0 }, zf: { value: 9 }, hu: { value: glowHue }, lr: { value: glowLR } }, vertexShader: 'varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; uniform float k,sp,zf; uniform vec3 hu; uniform vec2 lr; float lo(vec2 p){ float d=dot(p,p); return (.55*pow(.03/(d+.03),1.2)+.45*exp(-d*3.4)); } void main(){ float d=length(q), f=exp(-d*d*3.2); if(sp>.01){ vec2 p=q*1.9; p.y+=.08; f=(lo(p-vec2(sp,0.))*lr.y+lo(p+vec2(sp,0.))*lr.x)*smoothstep(0.,.35,p.y-.08+zf); } gl_FragColor=vec4(hu*f*smoothstep(1.,.7,d)*k,1.); }' })); glowPool.scale.setScalar(1.9); glowPool.renderOrder = -4.2; glowPool.frustumCulled = false; glowPool.visible = false; scene.add(glowPool); /* 바닥 색에 곱해 더하므로 나뭇결과 흙이 그대로 비친다 */
const glA = V3(), glB = V3(); function glowStep() {
  const S = glow.S, n = S[4], k = glow.k = n > 0.003 ? Math.min(1, n) : 0; glowPool.visible = k > 0; if (!k) { S.fill(0); wGlow[3] = 0; edgeUniforms.hG.value.w = 0; return; }
  const x = S[0] / n, y = S[1] / n, z = S[2] / n, r = S[3] / n, sp = S[5] / n; S.fill(0); edgeUniforms.hS.value.set(sp, glowLR.x, glowLR.y); wHue[0] = glowHue.x; wHue[1] = glowHue.y * .909; wHue[2] = glowHue.z * .857; edgeUniforms.hC.value.set(glowHue.x, glowHue.y * .94, glowHue.z * .93); { const u = glowPool.material.uniforms; u.sp.value = sp; u.zf.value = space.on || water.on || !sp ? 9 : Math.min(glowLR.x > 0 ? floorBehind(x - sp, -z) : 9, glowLR.y > 0 ? floorBehind(x + sp, -z) : 9) + z - 0.10; } glA.set(x + (sp > 0 ? sp * (glowLR.y - glowLR.x) / Math.max(.01, glowLR.x + glowLR.y) : 0), y, z).applyMatrix4(camera.matrixWorldInverse); wGlow[0] = glA.x; wGlow[1] = glA.y; wGlow[2] = glA.z; wGlow[3] = k * 1.9 * (sp > 0 ? Math.max(glowLR.x, glowLR.y) : 1); glowPool.position.set(x, 0.011, z); glowPool.material.uniforms.k.value = k * (sp > 0 ? 0.95 : 0.22);
  glA.set(x, 0, -body.z).project(camera); glB.set(x, 1, -body.z).project(camera); edgeUniforms.hG.value.set(glA.x * 0.5 + 0.5, glA.y * 0.5 + 0.5, 1 / Math.max(0.02, (glB.y - glA.y) * 0.5), k * 12); edgeUniforms.hL.value.set(y, z + body.z, 1 / Math.max(0.2, r));
}
export const warmUp = []; const wV = new T.Vector4();
function warmDraw(L) {
  const hid = []; for (const o of L) o?.traverse(m => { if (!m.visible) { hid.push(m); m.visible = true; } }); renderer.getViewport(wV); renderer.setViewport(0, 0, 1, 1); camera.layers.enableAll(); sun.shadow.camera.layers.mask = 0x40000001; renderer.shadowMap.needsUpdate = true;
  try { renderer.render(scene, camera); } finally { hid.forEach(m => m.visible = false); renderer.setViewport(wV); shade = 0; }
}
export const nearSkip = { list: () => [] }; /* 늘 사람 뒤에 있어 사람 앞쪽을 그릴 때 건너뛸 것들 */
/* 겹친 잎: 깊이만 먼저 싸게 그려 두고, 빛 셈은 맨 앞에 보이는 잎에서만 한다. 그림은 같고 그래픽 칩의 일만 준다. 셰이더 번역이 끝날 때까지는 예전처럼 그린다. ?pre=0 이면 끈다 */
T.ShaderChunk.clipping_planes_pars_vertex = 'invariant gl_Position;\n' + T.ShaderChunk.clipping_planes_pars_vertex; /* 두 번 그려도 깊이가 똑같게 */
export const ahead = { on: Q.get('pre') !== '0', L: [], n: 0, M: new WeakMap() };
function aheadOf(m) { const q = m.clone(), a = '#include <alphatest_fragment>'; q.onBeforeCompile = (h, r) => { m.onBeforeCompile(h, r); h.fragmentShader = h.fragmentShader.replace(a, a + '\n gl_FragColor = vec4(0., 0., 0., diffuseColor.a); if (diffuseColor.a >= 0.) return;'); }; q.customProgramCacheKey = () => 'ahead' + m.customProgramCacheKey(); q.colorWrite = false; return { m, q, ok: false }; }
function aheadList() {
  if (!ahead.on || space.on || water.on) { ahead.L.length = 0; ahead.n = 0; return; } /* plants가 쓰는 때(안개가 없을 때)에만 번역한다. 다른 세계의 안개로 번역해 두면 공룡 월드에서 그리다 말고 다시 번역하느라 멈칫한다 */
  if (ahead.n++ % 20) return; ahead.L.length = 0; let made = false;
  scene.traverse(o => { const m = o.material; if (!o.isMesh || !m || !m.isMeshStandardMaterial || !(m.alphaTest > 0) || !m.alphaToCoverage || m.transparent || !m.depthWrite || !(o.layers.mask & 1)) return; let e = ahead.M.get(m); if (!e) { if (made) return; made = true; ahead.M.set(m, e = aheadOf(m)); o.material = e.q; try { renderer.compileAsync(o, camera, scene).then(() => { e.ok = true; }).catch(() => 0); } finally { o.material = m; } } if (e.ok) { o.layers.enable(29); ahead.L.push([o, e]); } });
}
function plants(draw) {
  const L = ahead.L.filter(([o, e]) => o.material === e.m); if (!ahead.on || space.on || water.on || !L.length) return draw(); /* 다른 세계는 잎이 적게 겹쳐 이득이 없다 */ for (const [o, e] of L) o.material = e.q; camera.layers.set(29); renderer.render(scene, camera); camera.layers.set(0);
  for (const [o, e] of L) { o.material = e.m; e.m.depthFunc = T.EqualDepth; e.m.depthWrite = false; } try { draw(); } finally { for (const [, e] of L) { e.m.depthFunc = T.LessEqualDepth; e.m.depthWrite = true; } }
}
export function frame(dt, now, ms) {
  scene.matrixWorldAutoUpdate = true; inDraw = 0;
  gU.value.set(cal.fy, cal.A, ground.ok ? body.z + 0.45 : 0); bodyStep(now); waterStep(dt); spaceStep(dt); plateStep(); { const w_ = space.on || water.on; floor.material.transparent = !w_; floor.renderOrder = w_ ? -19.5 : -5; } /* 바뀐 세계에서는 배경 깊이(-20) → 바닥 그림자 → 버섯 빛(-19) → 3D 차례. 공룡 월드는 흙 그림 위에 그림자가 져야 해서 예전 차례 그대로 */ lightStep(dt); quality(ms, now); camera.position.set(0, lerp(camera.position.y || cal.h, cal.h, damp(dt, 0.25)), 0); camera.rotation.set(-cal.pitch, 0, 0); camera.updateMatrixWorld(); glowStep();
  const man = body.have && body.lm && U.mask.value && body.seen - live < 700;
  manEdge.step({ dt, man, rows, lv: power.lv, camera, sun: light.dir, world: worldNow(), open: water.on ? clamp(water.lvl, 0, 1) : space.on ? space.W.spc.value : 1 }); // 작은 그림은 화면을 지우기 전에 그려야 휴대폰에서 싸다
  hooks.pre?.(dt); lights(); scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false; inDraw = 1; drawNo++; if (warmUp.length) warmDraw(warmUp.shift()); aheadList();
  if ((beat.s = shade = (shade + 1) % (power.lv ? 4 : 2)) === 1) { sun.shadow.camera.layers.mask = 0x40000001; camera.layers.set(31); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); }
  renderer.clear(); if (U.map.value) renderer.render(fsScene, flat);
  const split = man ? body.d : 0.05;
  const cut = (n, f, layer) => { camera.near = n; camera.far = f; camera.updateProjectionMatrix(); camera.layers.set(layer); const go = () => renderer.render(scene, camera); if (layer) go(); else plants(go); };
  cut(Math.max(0.05, split), 30, 0); renderer.clearDepth(); cut(0.05, 30, 2); renderer.clearDepth(); cut(Math.max(0.05, split), 30, 1); // 먼 것 → 발판 → 보기 돌판(공룡 머리에 가려지지 않게)
  if (man) { renderer.render(manScene, flat); renderer.clearDepth(); const gl = renderer.getContext(); gl.depthRange(0, 0); scene.overrideMaterial = holeM; cut(0.05, 30, 3); scene.overrideMaterial = null; gl.depthRange(0, 1); const hid = nearSkip.list().filter(o => o.visible); hid.forEach(o => o.visible = false); cut(0.05, split, 0); hid.forEach(o => o.visible = true); renderer.clearDepth(); cut(0.05, split, 1); }
  camera.layers.enableAll(); aaStep(); lensStep(); scene.matrixWorldAutoUpdate = true; inDraw = 0;
}
export const project = p => { tmpV.copy(p).project(camera); return { x: (tmpV.x + 1) / 2 * Lay.W, y: (1 - tmpV.y) / 2 * Lay.H }; };
export const viewAt = z => { const h = z / Math.cos(cal.pitch) / cal.fy * Lay.vis; return { h, w: h * Lay.W / Lay.H, y: cal.h - Math.tan(cal.pitch) * z }; }; // z만큼 떨어진 곳에서 화면에 담기는 크기(m)
export const depthOf = dist;
export { T, V3, U, Q, bgMat };
