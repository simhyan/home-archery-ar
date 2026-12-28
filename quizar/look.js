// 3D를 배경 사진에 붙이는 일 두 가지
//  1) plateLit: 작은 물건(조약돌·잎·돌)이 제가 놓인 자리의 땅 색과 밝기를 배경 사진에서 읽어 따라간다
//  2) Contact: 땅에 가까운 것(발·바퀴·돌·버섯)만 위에서 본 그림 한 장에 담아 번지게 한 뒤 바닥에 깐다(닿는 자리의 그늘)
import { T, scene, renderer, space, water, power, plateU, softShadow, bounceC, beat } from './ar.js';

const GLSL_AT = 'uniform sampler2D pLo; uniform vec4 pM; uniform vec3 pH; vec3 pAt(vec3 w){ vec3 r=w-cameraPosition; float A=max(-r.z,.1); return textureLod(pLo,vec2(pM.x+r.x/A*pM.z,pM.y+(r.y/A+pH.x)*pM.w),0.).rgb; }';
export { GLSL_AT };
// m: MeshStandardMaterial 계열. own: 0이면 땅과 같은 돌로, 1이면 제 빛깔을 두고 밝기만 따라간다. mean: 제 그림의 평균 밝기(그림이 없으면 0)
const DONE = new WeakSet();
export function plateLit(m, own = 0, mean = 0, gain = 1) {
  if (DONE.has(m)) return m; DONE.add(m); // 여럿이 함께 쓰는 재질은 한 번만
  const f = m.onBeforeCompile, k = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : f ? f.toString() : '', id = `pl-${own}-${mean}-${gain}-${k}`;
  m.onBeforeCompile = (s, r) => {
    f?.call(m, s, r); Object.assign(s.uniforms, plateU);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GLSL_AT} varying vec3 vPl;`).replace('#include <project_vertex>', `#include <project_vertex>
      { mat4 q_=modelMatrix;
      #ifdef USE_INSTANCING
        q_=modelMatrix*instanceMatrix;
      #endif
        vPl=pAt(vec3(q_[3].xyz)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float pOn,pA; varying vec3 vPl;').replace('#include <opaque_fragment>', `if(pOn>.5){
        const vec3 LW=vec3(.3,.6,.1); vec3 up_=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); float L0=.02;
        #if NUM_DIR_LIGHTS > 0
          L0+=dot(directionalLights[0].color,LW)*max(dot(up_,directionalLights[0].direction),0.)*.3183;
        #endif
        #ifdef USE_ENVMAP
          L0+=dot(getIBLIrradiance(up_),LW)*.3183;
        #endif
        vec3 gp=pow(vPl,vec3(2.2)); float al=max(${mean > 0 ? mean.toFixed(3) : 'dot(diffuseColor.rgb,LW)'},.03), sh=clamp(dot(outgoingLight,LW)/al/L0,.10,2.6);
        ${own ? `outgoingLight=diffuseColor.rgb*sh*clamp(dot(gp,LW)/pA,.42,1.6)*${gain.toFixed(2)};` : `outgoingLight=gp*mix(1.,sh,.92)*mix(vec3(1.),diffuseColor.rgb/max(dot(diffuseColor.rgb,LW),.03),.35)*${gain.toFixed(2)};`} }
      #include <opaque_fragment>`).replace('#include <tonemapping_fragment>', 'vec3 k_=gl_FragColor.rgb;\n#include <tonemapping_fragment>\nif(pOn>.5) gl_FragColor.rgb=k_;'); // 사진 색을 읽었으니 색 곡선을 다시 먹이지 않는다
  };
  m.customProgramCacheKey = () => id; m.needsUpdate = true; return m;
}

// ───────── 닿는 자리의 그늘 ─────────
const NX = 640, NZ = 384, WX = 13.6, WZ = 8.16; // 가로 13.6m × 앞뒤 8.2m를 2cm마다 한 점으로
let mainC = null; // 놀이 화면의 그늘(도감 무대의 것은 따로다)
export class Contact {
  constructor(sc = scene, o = {}) {
    this.sc = sc; this.wx = o.wx || WX; this.wz = o.wz || WZ; this.nx = o.nx || NX; this.nz = o.nz || NZ; this.t = 9; this.n = 1; this.layer = 5; this.flat = !!o.flat;
    const opt = { depthBuffer: false, stencilBuffer: false, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: T.UnsignedByteType };
    this.a = new T.WebGLRenderTarget(this.nx, this.nz, opt); this.b = new T.WebGLRenderTarget(this.nx, this.nz, opt);
    const U = this.U = { cx: { value: new T.Vector4(0, -4, this.wx / 2, this.wz / 2) }, hor: space.W.hor, dr: { value: 0 }, hi: { value: o.hi ?? 0.85 }, map: { value: this.a.texture }, k: { value: new T.Vector2(o.near ?? 0.62, o.wide ?? 0.5) }, col: { value: new T.Color(0.03, 0.022, 0.016) } };
    const m = this.mat = new T.MeshBasicMaterial({ side: T.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false, transparent: true, fog: false, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor });
    const lo = (o.lo ?? 0.09).toFixed(3), hi = (o.hi ?? 0.85).toFixed(3);
    m.onBeforeCompile = s => {
      s.uniforms.cx = U.cx; s.uniforms.hor = U.hor; s.uniforms.dr = U.dr; s.uniforms.hiU = U.hi;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 cx; uniform vec3 hor; uniform float dr; varying float vH;').replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w_=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          w_=instanceMatrix*w_;
        #endif
          w_=modelMatrix*w_; float z_=max(0.,-w_.z-hor.z); vH=w_.y+dr*hor.y*z_*z_; gl_Position=vec4((w_.x-cx.x)/cx.z,(w_.z-cx.y)/cx.w,.5,1.); }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH; uniform float hiU;').replace('#include <dithering_fragment>', `gl_FragColor=vec4(1.-smoothstep(${lo}*.15,${lo},vH),pow(1.-smoothstep(0.,hiU,max(vH,0.)),1.6),0.,1.);`);
    };
    m.customProgramCacheKey = () => 'contact' + lo + hi;
    this.cam = new T.OrthographicCamera(-this.wx / 2, this.wx / 2, this.wz / 2, -this.wz / 2, 0, 24); this.cam.rotation.x = -Math.PI / 2; this.cam.layers.set(this.layer);
    this.fs = new T.Scene(); this.fl = new T.Camera(); this.d = { value: new T.Vector2() }; this.src = { value: null };
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { map: this.src, d: this.d }, vertexShader: 'varying vec2 q; void main(){ q=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 q; uniform sampler2D map; uniform vec2 d; void main(){ float r=0.,g=0.,w=0.; for(int i=-6;i<=6;i++){ float f=float(i), k=exp(-f*f/13.); r+=texture2D(map,q+d*f*.75).r*k; g+=texture2D(map,q+d*f*3.6).g*k; w+=k; } gl_FragColor=vec4(r/w,g/w,0.,1.); }' })); q.frustumCulled = false; this.fs.add(q);
    this.g = new T.Mesh(new T.PlaneGeometry(this.wx, this.wz, 1, 40).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'uniform vec4 cx; uniform vec3 hor; uniform float dr; varying vec2 q; void main(){ vec4 w=modelMatrix*vec4(position,1.); q=vec2((w.x-cx.x)/cx.z,(w.z-cx.y)/cx.w)*.5+.5; float z=max(0.,-w.z-hor.z); w.y-=dr*hor.y*z*z; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec2 q; uniform sampler2D map; uniform vec2 k; uniform vec3 col; void main(){ vec4 t=texture2D(map,q); t.r=smoothstep(0.,.50,t.r); vec2 e=smoothstep(vec2(0.),vec2(.04),q)*smoothstep(vec2(1.),vec2(.96),q); float a=(1.-(1.-k.x*t.r)*(1.-k.y*t.g))*e.x*e.y; if(a<.004) discard; gl_FragColor=vec4(col,a); }' }));
    this.g.renderOrder = -4.5; this.g.frustumCulled = false; this.g.visible = false; sc.add(this.g); if (sc === scene) mainC = this;
  }
  mark() { this.sc.traverse(o => { if (o.isMesh && o.castShadow && !o.isInstancedMesh && !o.userData.lit && (o.layers.mask & 1)) o.layers.enable(this.layer); }); } // 그림자를 지는 것만 담는다
  // z: 그림 가운데의 앞뒤 자리(m, 앞이 +), y: 바닥 높이, on: 켤지
  step(dt, z, on = true, y = 0.0025) {
    this.g.visible = on && power.lv < 2; if (!this.g.visible) return; if ((this.t += dt) > 0.7) { this.t = 0; this.mark(); } if (this.sc === scene ? beat.s !== (power.lv ? 2 : 1) : this.n++ % (power.lv ? 3 : 2)) return; /* 놀이 화면에서는 그림자를 그린 다음 장에만 그린다 */
    const U = this.U, r = renderer, old = r.getRenderTarget(), cc = r.getClearColor(new T.Color()).clone(), ca = r.getClearAlpha(), au = r.shadowMap.needsUpdate, ov = this.sc.overrideMaterial, bg = this.sc.background; U.cx.value.y = z; if (!this.flat) U.hi.value = space.on && space.kind === 1 ? 2.6 : 0.85; U.dr.value = space.on && !this.flat ? 1 : 0; this.g.position.set(0, y, z); this.cam.position.set(0, 12, z); this.cam.updateMatrixWorld();
    r.shadowMap.needsUpdate = false; this.g.visible = false; this.sc.overrideMaterial = this.mat; this.sc.background = null; r.setClearColor(0, 0); r.setRenderTarget(this.a); r.clear(true, false, false); r.render(this.sc, this.cam); this.sc.overrideMaterial = ov; this.sc.background = bg;
    for (const [from, to, x, v] of [[this.a, this.b, 1 / this.nx, 0], [this.b, this.a, 0, 1 / this.nz]]) { this.src.value = from.texture; this.d.value.set(x, v); r.setRenderTarget(to); r.render(this.fs, this.fl); }
    r.setRenderTarget(old); r.setClearColor(cc, ca); r.shadowMap.needsUpdate = au; this.g.visible = true;
  }
}

// ───────── 모형 그림의 빛깔 고르기: 채도 sat, 빛깔 곱 mul, 어두운 골을 짙게 con ─────────
export function grade(m, sat = 1, mul = [1, 1, 1], con = 1) {
  if (m.userData.gr) return m; m.userData.gr = 1; const f = m.onBeforeCompile, k = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : f ? f.toString() : '', id = `gr${sat},${mul},${con}|${k}`;
  m.onBeforeCompile = (s, r) => { f?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `{ float l_=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=pow(max(mix(vec3(l_),diffuseColor.rgb,${sat.toFixed(3)}),0.),vec3(${con.toFixed(3)}))*vec3(${mul.map(x => x.toFixed(3))}); }\n#include <color_fragment>`); };
  m.customProgramCacheKey = () => id; m.needsUpdate = true; return m;
}

// ───────── 입안: 색 그림의 분홍 자리(입안과 잇몸)만 짙은 붉은 살로, 젖은 듯 반들거리게. grade와 hide를 다 지난 뒤에 얹어 채도가 깎이지 않는다 ─────────
export function mouth(m, rgb = [0.135, 0.031, 0.027], ro = 0.34) {
  if (m.userData.mo) return m; m.userData.mo = 1; const p = m.onBeforeCompile, k = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : p ? p.toString() : '', F = x => Number(x).toFixed(4);
  m.onBeforeCompile = (s, r) => { p?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', `#ifdef USE_MAP
  { vec3 t_=sqrt(max(sampledDiffuseColor.rgb,vec3(0.))); float o_=smoothstep(.065,.115,t_.r-t_.g); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${rgb.map(F).join(',')})*(t_.r+t_.g+t_.b)*.42,o_); roughnessFactor=mix(roughnessFactor,${F(ro)},o_); }
#endif
#include <lights_physical_fragment>`); };
  m.customProgramCacheKey = () => `mouth${rgb}${ro}|${k}`; m.needsUpdate = true; return m;
}

// ───────── 살갗: 살갗 사진 한 장(평균을 회색으로 맞춘 것)을 모형의 처음 자세 좌표에 세 방향으로 입혀, 빛깔·굴곡·거칠기를 함께 준다 ─────────
//  n: 가장 긴 쪽에 사진이 몇 번 들어가는지, bump: 굴곡(m), alb: 빛깔에 섞는 만큼, map: 원래 그림의 주름을 굴곡으로 쓰는 만큼(m), ro: 거칠기, cav: 골의 그늘
const HT = {}, hideTex = f => HT[f] ||= (() => { const t = new T.TextureLoader().load(`a/tex/${f}.webp`, x => renderer.initTexture(x)); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.colorSpace = T.NoColorSpace; return t; })();
/* 각진 모형을 매끈하게: 면마다 넷으로 나누고 새 점을 둥근 자리에 놓는다(뼈 무게도 함께 나눔). 같은 자리의 점은 방향을 모아서 쓰므로 이음매가 벌어지지 않는다 */
export function smoothMesh(G, times = 1, al = 0.75) {
  for (; times > 0; times--) {
    const P = G.attributes.position, N0 = G.attributes.normal, n = P.count, I = G.index ? Array.from(G.index.array) : Array.from({ length: n }, (_, i) => i), A = Object.entries(G.attributes).filter(([k]) => k !== 'tangent'), N = new Float32Array(n * 3), key = new Map(), of = new Int32Array(n);
    for (let i = 0; i < n; i++) { const k = P.getX(i) + ',' + P.getY(i) + ',' + P.getZ(i); let j = key.get(k); if (j === undefined) key.set(k, j = i); of[i] = j; N[j * 3] += N0.getX(i); N[j * 3 + 1] += N0.getY(i); N[j * 3 + 2] += N0.getZ(i); }
    for (let i = 0; i < n; i++) if (of[i] === i) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; }
    const E = new Map(), pair = [], mid = (a, b) => { const k = a < b ? a * n + b : b * n + a; let m = E.get(k); if (m === undefined) { E.set(k, m = n + pair.length); pair.push(a < b ? [a, b] : [b, a]); } return m; }, J = []; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], x = mid(a, b), y = mid(b, c), z = mid(c, a); J.push(a, x, z, x, b, y, z, y, c, x, y, z); }
    const H = new T.BufferGeometry(), t = n + pair.length, S = A.find(([k]) => k === 'skinIndex')?.[1], W = A.find(([k]) => k === 'skinWeight')?.[1], get = (a, i, c) => a.getComponent(i, c);
    for (const [k, a] of A) { const z = a.itemSize, o = k === 'skinIndex' ? new Uint16Array(t * z) : new Float32Array(t * z); for (let i = 0; i < n; i++) for (let c = 0; c < z; c++) o[i * z + c] = get(a, i, c); if (k !== 'skinIndex' && k !== 'skinWeight') pair.forEach(([p, q], m) => { for (let c = 0; c < z; c++) o[(n + m) * z + c] = (get(a, p, c) + get(a, q, c)) / 2; }); H.setAttribute(k, new T.BufferAttribute(o, z)); }
    const p1 = H.attributes.position.array, n1 = H.attributes.normal.array, s1 = H.attributes.skinIndex?.array, w1 = H.attributes.skinWeight?.array;
    pair.forEach(([a, b], m) => { const o = (n + m) * 3, x = p1[o], y = p1[o + 1], z = p1[o + 2]; let dx = 0, dy = 0, dz = 0; for (const v of [a, b]) { const h = of[v] * 3, d = (x - p1[v * 3]) * N[h] + (y - p1[v * 3 + 1]) * N[h + 1] + (z - p1[v * 3 + 2]) * N[h + 2]; dx -= d * N[h] / 2; dy -= d * N[h + 1] / 2; dz -= d * N[h + 2] / 2; } p1[o] += dx * al; p1[o + 1] += dy * al; p1[o + 2] += dz * al; const l = Math.hypot(n1[o], n1[o + 1], n1[o + 2]) || 1; n1[o] /= l; n1[o + 1] /= l; n1[o + 2] /= l;
      if (S) { const M = {}; for (const v of [a, b]) for (let c = 0; c < 4; c++) { const w = get(W, v, c); if (w > 0) M[get(S, v, c)] = (M[get(S, v, c)] || 0) + w; } const L = Object.entries(M).sort((x, y) => y[1] - x[1]).slice(0, 4), s = L.reduce((x, y) => x + y[1], 0) || 1; L.forEach(([j, w], c) => { s1[(n + m) * 4 + c] = +j; w1[(n + m) * 4 + c] = w / s; }); } });
    H.setIndex(t > 65535 ? new T.BufferAttribute(new Uint32Array(J), 1) : new T.BufferAttribute(new Uint16Array(J), 1)); H.boundingBox = G.boundingBox; H.boundingSphere = G.boundingSphere; H.userData = G.userData; G = H;
  }
  return G;
}
/* 블렌더에서 비늘·주름·그늘을 구워 넣은 살갗(그늘 그림이 함께 들어 있음): 구운 그늘이 바로 받는 빛도 조금 눌러 깊은 주름이 산다 */
export const isBaked = m => !!(m.aoMap && m.normalMap);
export function baked(m, env = 0.85, dk = 0.5, nk = 1) {
  if (m.userData.bk) return m; m.userData.bk = 1; m.metalness = 0; m.roughness = 1; m.envMapIntensity = env; m.normalScale.setScalar(nk); for (const t of [m.map, m.normalMap, m.aoMap]) if (t) t.anisotropy = 8; const p = m.onBeforeCompile, k = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (s, r) => { p?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>\n#ifdef USE_AOMAP\n{ float k_=mix(1.,smoothstep(0.,.85,ambientOcclusion),${dk.toFixed(2)}); reflectedLight.directDiffuse*=k_; reflectedLight.directSpecular*=k_; }\n#endif`); }; m.customProgramCacheKey = () => 'baked' + dk + '|' + k; return m;
}
export function bounce(m, [x, y, z, a]) {
  if (m.userData.bn) return m; m.userData.bn = 1; const p = m.onBeforeCompile, k = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : p ? p.toString() : '', F = v => Number(v).toFixed(3);
  m.onBeforeCompile = (s, r) => { p?.call(m, s, r); s.uniforms.uBn = bounceC; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uBn;').replace('#include <opaque_fragment>', `{ vec3 bl=normalize((viewMatrix*vec4(${F(x)},${F(y)},${F(z)},0.)).xyz); float bk=clamp(dot(normal,bl)*.62+.38,0.,1.); bk*=bk;
#ifdef USE_AOMAP
 bk*=mix(.45,1.,ambientOcclusion);
#endif
 outgoingLight+=diffuseColor.rgb*uBn*bk*${F(a)}; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `bn${[x, y, z, a]}|${k}`; m.needsUpdate = true; return m;
}
export const hideOn = { value: 1 }; // 절약할 때 0
export function hide(m, g, f, o = {}) {
  if (m.userData.hd) return m; m.userData.hd = 1; g.computeBoundingBox(); const b = g.boundingBox, L = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z), v = { n: 5, bump: 0.004, alb: 0.7, map: 0, ro: 0.62, cav: 0.5, ...o }, F = x => Number(x).toFixed(5);
  const p = m.onBeforeCompile, k = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : p ? p.toString() : '', U = { hT: { value: hideTex(f) }, hS: { value: v.n / L }, hQ: hideOn }, id = `hide${JSON.stringify(v)}|${k}`;
  m.onBeforeCompile = (s, r) => {
    p?.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float hS; varying vec3 vHp,vHn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHp=position*hS; vHn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D hT; uniform float hQ; varying vec3 vHp,vHn; float hL_=.5,hM_=.5;')
      .replace('#include <color_fragment>', `if(hQ>.5){ vec3 w_=pow(abs(normalize(vHn)),vec3(4.)); w_/=w_.x+w_.y+w_.z; vec3 a_=texture2D(hT,vHp.zy).rgb*w_.x+texture2D(hT,vHp.xz).rgb*w_.y+texture2D(hT,vHp.xy).rgb*w_.z; hL_=dot(a_,vec3(.333)); hM_=dot(diffuseColor.rgb,vec3(.333)); diffuseColor.rgb*=mix(vec3(1.),a_*2.,${F(v.alb)})*mix(1.,smoothstep(.08,.52,hL_),${F(v.cav)}); }\n#include <color_fragment>`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${v.baked ? 'roughnessFactor=clamp(roughnessFactor+(.5-hL_)*.22,.2,1.);' : `roughnessFactor=clamp(${F(v.ro)}+(.5-hL_)*.55,.25,1.);`}`)
      .replace('#include <clearcoat_normal_fragment_begin>', `if(hQ>.5){ float h_=hL_*${F(v.bump)}+hM_*${F(v.map)}; vec2 d_=vec2(dFdx(h_),dFdy(h_))*mix(1.,.28,smoothstep(2.4,7.,max(length(dFdx(vHp)),length(dFdy(vHp)))*512.)); vec3 x_=dFdx(-vViewPosition), y_=dFdy(-vViewPosition), p_=cross(y_,normal), q_=cross(normal,x_); float t_=dot(x_,p_)*faceDirection; vec3 g_=sign(t_)*(d_.x*p_+d_.y*q_); normal=normalize(abs(t_)*normal-g_); }\n#include <clearcoat_normal_fragment_begin>`); // 다른 요철을 다 입힌 뒤에 얹는다
  };
  m.customProgramCacheKey = () => id; m.needsUpdate = true; return m;
}

// ───────── 배경 사진의 깊이: 사진 속 풀·바위·나무뿌리·산호가 그 뒤에 선 동물을 가리고, 그 위에도 그림자가 진다 ─────────
//  pd_<이름>.webp의 값은 "그 점에 보이는 물건의 밑동이 지평선보다 얼마나 아래인가"다(깊이그리기.py). 땅의 굽이까지 풀어 실제 거리로 바꾼 뒤, 색 대신 깊이만 적는다
const DEEP = { sea: 'pf_sea2', animal: 'pf_sav', magic: 'pf_mag', moon: 'pd_moon3' }; // pf_: 빨강 = 가리는 정도(풀잎·가지 모양 그대로 옅어진다), 초록 = 밑동(테두리그리기.py). pd_: 밑동만
export class PlateDepth {
  constructor() {
    this.U = { cM: mainC ? mainC.U.map : { value: null }, cX: mainC ? mainC.U.cx : { value: new T.Vector4(0, 0, 1, 1) }, cK: { value: new T.Vector3() }, pd: { value: null }, pm: plateU.pM, hor: space.W.hor, view: water.W.view, crv: { value: 0 }, far_: { value: .98 }, sf: { value: 0 }, cut: { value: .5 }, er: { value: 0 }, plt: { value: null }, skip: { value: 0 } }; this.key = '';
    const make = fore => { const m = new T.ShadowMaterial({ color: 0x120c08, opacity: 0.6, fog: false }); m.transparent = !!fore; if (!fore) m.blending = T.CustomBlending; m.depthWrite = !fore; m.toneMapped = false; m.customProgramCacheKey = () => 'plate' + fore; // fore 0: 깊이와 그림자만 적는다. 1: 3D를 다 그린 뒤 풀잎·가지를 사진 색 그대로 그 위에 옅게 덮는다(발목에 풀이 겹친다)
    m.onBeforeCompile = s => { Object.assign(s.uniforms, this.U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;').replace('#include <fog_vertex>', 'vS=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vS; uniform sampler2D pd; uniform vec4 pm,view; uniform vec3 hor; uniform float crv,far_,sf,cut,er,skip; uniform sampler2D plt; uniform mat4 projectionMatrix; float K_, H_; float zOf(float S){ float z=H_/S; if(K_>0.&&z>hor.z){ float b=2.*K_*hor.z+S, D=b*b-4.*K_*(K_*hor.z*hor.z+H_); z=D>0.?(b-sqrt(D))/(2.*K_):50.; } return z; } uniform sampler2D cM; uniform vec4 cX; uniform vec3 cK;').replace('#include <shadowmask_pars_fragment>', `
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
          uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ]; vec4 myC[ NUM_DIR_LIGHT_SHADOWS ];
          #define vDirectionalShadowCoord myC
        #endif
        #include <shadowmask_pars_fragment>`).replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );', `
        vec2 q=(vS-.5)*2.*view.x*vec2(view.y,1.); float cp=cos(view.z), sp=sin(view.z); vec3 d=vec3(q.x,q.y*cp-sp,-q.y*sp-cp); float A=max(-d.z,.05); vec2 uv=vec2(pm.x+d.x/A*pm.z,pm.y+(d.y/A+hor.x)*pm.w);
        vec4 pt=texture2D(pd,uv+vec2(0.,er)); vec2 co=sf>.5?vec2(pt.r,pt.g*.9):vec2(step(.0134,pt.r),pt.r*.9); ${fore ? 'if(skip>1.5||co.x<.02||(skip<.5&&co.x>=cut)||co.y<.012||uv.y<.015) discard;' : 'if(co.x<cut||co.y<.012||uv.y<.015) discard;'} // co: 가리는 정도, 밑동의 기울기
        K_=hor.y*crv; H_=view.w; float S=co.y+hor.x, sg=-(d.y/A), z=zOf(S), h0=max(0.,z*(S-sg)), zg=sg>.004?zOf(sg):1e3; z=min(z,zg*.995); vec3 P=vec3(d.x/A*z,view.w+d.y/A*z,-z); float fz=far_*${fore ? '.996' : '1.'}; vec4 cl=projectionMatrix*viewMatrix*vec4(d.x/A*z*fz,view.w+d.y/A*z*fz,-z*fz,1.); float zn=cl.z/cl.w, on_=step(-1.,zn), ct_=0.; if(zn>1.) discard; ${fore ? 'if(zn<-1.) discard; ' : ''}gl_FragDepth=clamp(zn*.5+.5,0.,1.); // h0: 땅에서 솟은 높이. 이번 차례의 거리에 들지 않으면 색을 칠하지 않는다
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
          float ed_=1.; if(sf>.5&&pt.b>.012){ float j_=.5+h2_(gl_FragCoord.xy); ed_=smoothstep(.5,1.,(textureLod(pd,uv+vec2(.0075*j_,er),0.).r+textureLod(pd,uv+vec2(-.0075*j_,er),0.).r+textureLod(pd,uv+vec2(.015*j_,er),0.).r+textureLod(pd,uv+vec2(-.015*j_,er),0.).r)*.25); } /* 풀밭의 가장자리로 갈수록 맨땅의 그림자와 같아지게 한다 */ float z0; { float Sb=pt.b*.9+hor.x, zb=zOf(Sb), hb=max(0.,zb*(Sb-sg)), fz_=(dot(textureLod(plt,uv,0.).rgb,vec3(.33))-.42)*.16*smoothstep(.0,.05,pt.b); if(sf<.5||pt.b<.012){ zb=z; hb=h0; fz_=0.; } z0=mix(sg>hor.x+.02?zg:z,min(zb,zg*.995),smoothstep(.10,.35,hb)); z0+=ed_*fz_*clamp(z0*z0/(view.w*9.),.6,5.); } /* 그림자는 고르게 다듬은 자리에서 읽고, 풀 결만큼만 끝을 흐트러뜨린다 */ float sm_=0.; { float soft=(sf>.5&&pt.b>.012)?.022*ed_:0.; if(soft>0.&&skip<3.){ for(int i=0;i<3;i++){ float zz=z0*(1.+soft*(float(i)-1.)); myC[0]=directionalShadowMatrix[0]*vec4(d.x/A*zz,view.w+d.y/A*zz,-zz,1.); sm_+=getShadowMask()*.3333; } } else { myC[0]=directionalShadowMatrix[0]*vec4(d.x/A*z0,view.w+d.y/A*z0,-z0,1.); sm_=getShadowMask(); } } // 키 큰 풀과 바위는 제 자리에서, 낮은 것은 땅에서 그림자를 읽는다. 풀밭에서는 앞뒤 세 자리를 섞어 가는 그림자가 풀 위로 번지게 한다
          vec2 cq=(vec2(d.x/A*z0,-z0)-cX.xy)/cX.zw*.5+.5, ce=smoothstep(vec2(0.),vec2(.04),cq)*smoothstep(vec2(1.),vec2(.96),cq); vec4 ct=texture2D(cM,cq); ct_=(1.-(1.-cK.x*smoothstep(0.,.5,ct.r))*(1.-cK.y*ct.g))*ce.x*ce.y*cK.z*(1.-smoothstep(.06,.40,sf>.5&&pt.b>.012?h0*.45:h0)); // 풀밭에 선 짐승의 발밑 그늘(Contact의 그림을 함께 쓴다). 키 큰 덤불에는 지지 않는다
        #else
          float sm_=1.;
        #endif
        Pw_=P.xz; gl_FragColor = vec4( color, opacity * ( 1.0 - sm_ ) * ( 1.0 - .4 * smoothstep(.18,.60,h0) ) ); gl_FragColor.a = ( 1.0 - ( 1.0 - gl_FragColor.a ) * ( 1.0 - ct_ ) ) * on_; ${fore ? 'gl_FragColor=vec4(mix(textureLod(plt,uv,0.).rgb,linearToOutputTexel(vec4(color,1.)).rgb,gl_FragColor.a),smoothstep(.02,.86,co.x)*(skip>.5?smoothstep(.55,.28,h0):1.));' : ''}`); if (fore) s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', ''); softShadow(s); }; return m; }; const m = this.m = make(0);
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2), m); this.q.frustumCulled = false; this.q.receiveShadow = true; this.q.renderOrder = -20; this.q.visible = false; scene.add(this.q);
    const F = this.fore = new T.Mesh(this.q.geometry, make(1)); F.frustumCulled = false; F.receiveShadow = true; F.renderOrder = 40; F.visible = false; F.onBeforeRender = (r, s, c) => { this.U.skip.value = c.far < 29 ? 1 : this.thin ? 0 : 2; F.material.uniformsNeedUpdate = true; }; scene.add(F); // 0: 사람보다 먼 3D 위에 옅은 잎만. 1: 사람보다 가까운 풀과 돌이 발과 정강이를 덮는다(허벅지 위로는 덮지 않는다). 2: 안 그림
  }
  // op: 그림자 진하기(땅과 같게)
  step(op) {
    const w = water.on && water.W.far.value > 0.6 ? 'sea' : space.on && space.W.spc.value > 0.6 ? ['moon', 'animal', 'magic'][space.kind] : ''; if (w !== this.key) { this.key = w; this.U.pd.value?.dispose(); this.U.pd.value = null; if (w) { const t = new T.TextureLoader().load(`a/tex/${DEEP[w]}.webp`, () => { if (this.key === w) this.U.pd.value = t; else t.dispose(); }); t.colorSpace = T.NoColorSpace; t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; } }
    hideOn.value = power.lv < 2 ? 1 : 0; this.q.visible = !!this.U.pd.value && power.lv < 3; this.U.crv.value = space.on ? 1 : 0; this.U.far_.value = w === 'sea' ? 1.45 : w === 'animal' ? .945 : .98; { const sf = w === 'animal' || w === 'magic', on = sf && power.lv < 2; this.U.sf.value = w && w !== 'moon' ? 1 : 0; this.U.cut.value = on ? 0.86 : 0.5; this.thin = sf; this.U.plt.value = w === 'sea' ? space.W.pls.value : space.W.plt.value; this.fore.visible = !!w && power.lv < 2 && this.q.visible && !!this.U.plt.value && (w === 'sea' ? water.W.far.value : space.W.spc.value) > 0.98; } this.U.er.value = w === 'moon' ? 0.0048 : 0; this.ridge ||= ridge(this.U); this.ridge.visible = w === 'moon' && !!space.W.plt.value && power.lv < 3; this.m.color.setHex(w === 'magic' ? 0x0b0e07 : w === 'sea' ? 0x07161c : w === 'animal' ? 0x1d1208 : 0x120c08); if (mainC) this.U.cK.value.set(mainC.U.k.value.x, mainC.U.k.value.y, mainC.g.visible ? 1 : 0); this.m.opacity = op * (w === 'sea' ? 0.55 : 1); this.fore.material.color.copy(this.m.color); this.fore.material.opacity = this.m.opacity;
  }
}

// 달의 능선: 뒤의 행성은 점 단위로 잘려 계단이 지므로, 사진이 가진 부드러운 가장자리(투명도)로 능선 둘레만 한 번 더 덮는다. 앞의 물건은 깊이로 가려진다
function ridge(U) {
  const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { plt: space.W.plt, pm: U.pm, hor: U.hor, view: U.view, spc: space.W.spc }, transparent: true, depthWrite: false, toneMapped: false, fog: false, vertexShader: 'varying vec2 vS; void main(){ vS=position.xy*.5+.5; vec4 c=projectionMatrix*vec4(0.,0.,-22.,1.); gl_Position=vec4(position.xy,c.z/c.w,1.); }',
    fragmentShader: 'varying vec2 vS; uniform sampler2D plt; uniform vec4 pm,view; uniform vec3 hor; uniform float spc; void main(){ vec2 q=(vS-.5)*2.*view.x*vec2(view.y,1.); float cp=cos(view.z), sp=sin(view.z); vec3 d=vec3(q.x,q.y*cp-sp,-q.y*sp-cp); float A=max(-d.z,.05), sl=d.y/A+hor.x; if(sl<.0||sl>.34) discard; vec4 n=textureLod(plt,vec2(pm.x+d.x/A*pm.z,pm.y+sl*pm.w),0.); float a=n.a*smoothstep(.96,1.,spc); if(a<.004) discard; gl_FragColor=vec4(n.rgb,a); }' }));
  m.frustumCulled = false; m.renderOrder = -3; m.visible = false; scene.add(m); return m;
}

// 배경 사진의 한 점(가로 1344, 세로 756 기준)이 땅의 어디인지: 버섯·수정처럼 가만히 선 것을 사진 속 뿌리나 바위 옆에 꼭 맞춰 세운다
export function plateOn(px, py, z, o = new T.Vector3()) { /* 사진의 한 점을 지나는 눈길이 앞으로 z만큼 간 곳: 바위 윗면처럼 땅에서 솟은 자리의 높이를 얻는다 */ const M = plateU.pM.value, h = water.W.view.value.w || 1.5; return o.set((px / 1344 - M.x) / M.z * z, h - (Math.max(0.004, (M.y - (1 - py / 756)) / M.w) + space.W.hor.value.x) * z, -z); }
export function plateAt(px, py, o = new T.Vector3()) {
  const M = plateU.pM.value, h = water.W.view.value.w || 1.5, m = space.W.hor.value.x, K = space.on ? space.W.hor.value.y : 0, zc = space.W.hor.value.z, V = Math.max(0.004, (M.y - (1 - py / 756)) / M.w), S = V + m; let z = h / S;
  if (K > 0 && z > zc) { const b = 2 * K * zc + S, D = b * b - 4 * K * (K * zc * zc + h); z = D > 0 ? (b - Math.sqrt(D)) / (2 * K) : 40; } return o.set((px / 1344 - M.x) / M.z * z, K > 0 ? -K * Math.max(0, z - zc) ** 2 : 0, -z);
}
