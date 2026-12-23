// 모험 0.3.0 — 배경 그리기: 땅, 풀, 나무, 바위, 돌벽, 물, 횃불. 그림 파일 없이 모두 코드로 만든다
import * as THREE from 'three';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { W, H } from './world.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const U = { uT: { value: 0 }, uHero: { value: new THREE.Vector3() }, uDet: { value: null }, uSto: { value: null }, uMapA: { value: null }, uMapB: { value: null }, vHi: { value: 1 } };

// ───────── 이어 붙는 무늬 (RGBA 네 가지를 한 장에)
const S = 512;
function lattice(n, seed) { const r = rng(seed), a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = r(); return a; }
function noiseAt(l, n, u, v) {   // u,v 0..1, 이어 붙음
  const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % n) + n) % n, y0 = ((yi % n) + n) % n, x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
  return (l[y0 * n + x0] * (1 - fx) + l[y0 * n + x1] * fx) * (1 - fy) + (l[y1 * n + x0] * (1 - fx) + l[y1 * n + x1] * fx) * fy;
}
function fbmField(ns, seed) {
  const ls = ns.map((n, i) => lattice(n, seed + i * 97)), o = new Float32Array(S * S); let lo = 9, hi = -9;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0, a = 1; for (let i = 0; i < ns.length; i++) { v += noiseAt(ls[i], ns[i], x / S, y / S) * a; a *= .55; } o[y * S + x] = v; if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let i = 0; i < o.length; i++) o[i] = (o[i] - lo) / (hi - lo); return o;
}
// 흩어진 조약돌: 가까운 점까지의 거리로 둥근 돌을 만든다
function pebbles(n, seed, size) {
  const r = rng(seed), pts = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) pts.push([(x + r()) / n, (y + r()) / n, size * (.35 + r() * .8) / n, r()]);
  const o = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, cx = Math.floor(u * n), cy = Math.floor(v * n); let b = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = pts[((cy + j + n) % n) * n + (cx + i + n) % n]; if (p[3] < .45) continue; let dx = Math.abs(u - p[0]), dy = Math.abs(v - p[1]); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const d = Math.hypot(dx, dy * 1.25) / p[2]; if (d < 1) b = Math.max(b, Math.sqrt(1 - d * d) * (.6 + p[3] * .4)); }
    o[y * S + x] = b;
  }
  return o;
}
// 돌 쌓기: 줄마다 어긋난 네모. 높이(모서리는 낮게)와 돌마다 다른 밝기를 돌려준다
function masonry(rows, cols, seed, rag, off) {
  const r = rng(seed), cuts = [], tone = [], n1 = lattice(32, seed + 5), n2 = lattice(8, seed + 9), h = new Float32Array(S * S), t = new Float32Array(S * S);
  for (let j = 0; j < rows; j++) { const c = []; for (let i = 0; i < cols; i++) c.push((i + (j % 2) * off + (r() - .5) * rag) / cols); cuts.push(c); tone.push(c.map(() => r())); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const wob = (noiseAt(n1, 32, x / S, y / S) - .5) * .012 + (noiseAt(n2, 8, x / S, y / S) - .5) * .014, v = ((y / S + wob) % 1 + 1) % 1, u = x / S + wob, j = Math.min(rows - 1, Math.floor(v * rows)), c = cuts[j];
    let k = -1, dl = 9, dr = 9; for (let i = 0; i < cols; i++) { const a = ((u - c[i]) % 1 + 1) % 1; if (a < dl) { dl = a; k = i; } const b = ((c[i] - u) % 1 + 1) % 1; if (b < dr) dr = b; }
    const fy = v * rows - j, d = Math.min(dl, dr, Math.min(fy, 1 - fy) / rows);
    h[y * S + x] = sstep(.002, .017, d); t[y * S + x] = tone[j][k];
  }
  return [h, t];
}
function pack(r, g, b, a) {
  const d = new Uint8Array(S * S * 4), q = v => clamp(v * 255, 0, 255) | 0;
  for (let i = 0; i < S * S; i++) { d[i * 4] = q(r[i]); d[i * 4 + 1] = q(g[i]); d[i * 4 + 2] = q(b[i]); d[i * 4 + 3] = q(a[i]); }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function makeTextures() {
  if (U.uDet.value) return;
  const cloud = fbmField([4, 8, 16, 32, 64], 11), fine = fbmField([32, 64, 128, 256], 23), peb = pebbles(20, 31, .62), peb2 = pebbles(44, 37, .55);
  const mix = new Float32Array(S * S); for (let i = 0; i < mix.length; i++) mix[i] = Math.max(peb[i], peb2[i] * .55);
  const dirt = fbmField([16, 32, 64, 128], 47);
  U.uDet.value = pack(fine, mix, dirt, cloud);
  const wall = masonry(6, 4, 61, .3, .5), flag = masonry(3, 3, 71, .35, .43);
  U.uSto.value = pack(wall[0], wall[1], flag[0], flag[1]);
}

// ───────── 지도에서 뽑은 값: 땅 종류(A)와 그늘·숲·물 깊이(B)
const GL = {
  common: `uniform float uT; uniform vec3 uHero; uniform float vHi; uniform sampler2D uDet, uSto, uMapA, uMapB;
    const vec2 MAP = vec2(${W}., ${H}.);
    float cloudSh(vec2 p){ float c = texture2D(uDet, (p + vec2(uT*.55, uT*.3)) * .021).a; return mix(.7, 1.06, smoothstep(.36, .56, c)); }
    vec3 grassCol(vec2 p, float dry){
      float a = texture2D(uDet, p*.045).a, b = texture2D(uDet, p*.17 + .37).a;
      vec3 c = mix(vec3(.105,.255,.035), vec3(.235,.40,.055), smoothstep(.25,.75,a));
      c = mix(c, vec3(.36,.43,.085), smoothstep(.55,.85,b)*.55);
      return mix(c, vec3(.33,.30,.11), dry*.75); }\n`,
};
const vary = (s, inst) => {
  s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    { vec4 wq = vec4(transformed, 1.); ${inst ? 'wq = instanceMatrix * wq;' : ''} vW = (modelMatrix * wq).xyz; }`);
  s.fragmentShader = 'varying vec3 vW;\n' + GL.common + s.fragmentShader; Object.assign(s.uniforms, U);
};
let T = null;
const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 'T' : T[y][x];
const isWet = c => c === '~' || c === '=';
// 어떤 칸 묶음까지의 거리(m). R칸 안에서만 찾는다
function distTo(px, pz, test, R = 2) {
  const cx = Math.floor(px), cy = Math.floor(pz); let d = R;
  for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) if (test(at(x, y), x, y)) { const dx = Math.max(x - px, 0, px - x - 1), dy = Math.max(y - pz, 0, pz - y - 1); d = Math.min(d, Math.hypot(dx, dy)); }
  return d;
}
let hN = null; const wob = (x, z) => { hN ||= lattice(64, 5); return noiseAt(hN, 64, x / 64 * .9, z / 64 * .9) - .5; };
const inRoom = (x, z) => distTo(x, z, q => q === '_', 2) < 1.9;
export function groundH(x, z) {
  const c = at(Math.floor(x), Math.floor(z)), n = wob(x * 1.7, z * 1.7);
  if (isWet(c)) return -.75 * sstep(.02, .75, distTo(x, z, q => !isWet(q)) + (n - .28) * (inRoom(x, z) ? 0 : .75));
  if (c === 'T') return (.34 + n * .3) * sstep(0, 1.1, distTo(x, z, q => q !== 'T' && q !== 'W' && q !== '#'));
  return 0;
}
function mapTextures(solidAt) {
  const a = new Uint8Array(W * H * 4), K = 4, b = new Uint8Array(W * K * H * K * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = T[y][x], i = (y * W + x) * 4; a[i] = c === ',' ? 255 : 0; a[i + 1] = c === 's' || c === '#' ? 255 : 0; a[i + 2] = c === '_' || c === 'W' || isWet(c) && inRoom(x + .5, y + .5) ? 255 : 0; a[i + 3] = c === 'T' ? 255 : 0; }
  for (let y = 0; y < H * K; y++) for (let x = 0; x < W * K; x++) {
    const px = (x + .5) / K, pz = (y + .5) / K, c = at(Math.floor(px), Math.floor(pz)), i = (y * W * K + x) * 4;
    const dw = distTo(px, pz, q => q === 'W', 2), dt = distTo(px, pz, q => q === 'T' || q === '#', 2), dh = distTo(px, pz, (q, X, Y) => solidAt(X, Y), 1);
    b[i] = 255 * (1 - .62 * Math.exp(-dw * 2.6)) * (1 - .42 * Math.exp(-dt * 2.2)) * (1 - .5 * Math.exp(-dh * 4.5));
    b[i + 1] = isWet(c) ? 255 : 255 * (1 - clamp(distTo(px, pz, isWet, 2) / 1.2, 0, 1));                 // 물가 젖은 띠
    b[i + 2] = isWet(c) ? 255 * clamp(distTo(px, pz, q => !isWet(q), 2) / 2, 0, 1) : 0;                 // 물 깊이
    b[i + 3] = 255 * sstep(24, 17, pz) * sstep(24, 30, px);                                            // 산 쪽은 마른 풀
  }
  const mk = (d, w, h) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  U.uMapA.value && U.uMapA.value.dispose(); U.uMapB.value && U.uMapB.value.dispose();
  U.uMapA.value = mk(a, W, H); U.uMapB.value = mk(b, W * K, H * K);
}

// ───────── 재질
const mats = {};
const once = (k, f) => mats[k] ||= f();
const groundMat = () => once('ground', () => {
  const m = new THREE.MeshStandardMaterial({ roughness: .95, envMapIntensity: .25 });
  m.onBeforeCompile = s => {
    vary(s, false);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      vec2 P = vW.xz; vec4 mB = texture2D(uMapB, P / MAP);
      vec2 wv = vec2(texture2D(uDet, P*.11).a, texture2D(uDet, P*.11 + .43).a) - .5; vec2 wf = vec2(texture2D(uDet, P*.33).b, texture2D(uDet, P*.33+.5).b) - .5;
      vec4 mA = texture2D(uMapA, (P + wv*1.5 + wf*.35) / MAP), mI = texture2D(uMapA, P / MAP);
      vec4 dA = texture2D(uDet, P*.42), dB = texture2D(uDet, P*.9 + .21), st = texture2D(uSto, P*.25);
      float gh = dA.b*.6 + dB.r*.4;
      float wP = smoothstep(.34,.62, mA.r + (gh-.5)*.4), wS = smoothstep(.36,.6, mA.g + (gh-.5)*.35), wF = smoothstep(.45,.55, mI.b), wT = smoothstep(.3,.8, mA.a + (gh-.5)*.5);
      vec3 gC = grassCol(P, mB.a) * (.62 + .55*dB.r) ;
      vec3 litter = mix(vec3(.085,.115,.03), vec3(.17,.12,.05), smoothstep(.35,.7,dA.b)) * (.6+.7*dB.r); gC = mix(gC, litter, wT*.85);
      float pb = dA.g; vec3 pC = mix(vec3(.35,.225,.115), vec3(.52,.37,.205), dA.b) * (.8+.35*dB.r); pC = mix(pC, vec3(.46,.37,.25)*(.7+.45*dB.a), smoothstep(.12,.4,pb)*smoothstep(.45,.75,texture2D(uDet,P*.13).a+.12*dA.b)*.8); pC *= .82+.3*texture2D(uDet,P*.07+.2).a;
      vec3 sC = mix(vec3(.30,.215,.125), vec3(.50,.385,.235), dA.b*.6+dB.r*.25+texture2D(uDet,P*.06).a*.3) * (.84+.26*dB.r); sC = mix(sC, vec3(.36,.30,.23)*(.7+.5*dB.a), smoothstep(.1,.35,dB.g)*smoothstep(.4,.7,texture2D(uDet,P*.15+.6).a)*.9); sC = mix(sC, gC, smoothstep(.62,.74,texture2D(uDet,P*.09+.15).a+(gh-.5)*.25)*.7);
      vec3 fC = mix(vec3(.135,.13,.155), vec3(.255,.245,.265), st.a) * (.72+.5*dA.r); fC = mix(fC, vec3(.20,.17,.13), smoothstep(.62,.8,dA.a)*.4); fC = mix(vec3(.045,.05,.04), fC, .25+.75*st.b);
      vec3 col = mix(gC, sC, wS); col = mix(col, pC, wP); col = mix(col, fC, wF);
      float under = smoothstep(-.02,-.22, vW.y); vec3 bed = mix(vec3(.42,.36,.22), vec3(.10,.17,.14), smoothstep(-.12,-.6,vW.y)) * (.7+.5*dB.r); bed = mix(bed, vec3(.33,.32,.28)*(.6+.6*dB.a), smoothstep(.12,.4,pb)*.8);
      float wet = mB.g*(1.-wF); vec3 mud = mix(vec3(.26,.19,.10), vec3(.40,.31,.18), dA.b); col = mix(col, mud, smoothstep(.72,1.0, wet + (gh-.5)*.5)*.92);
      col = mix(col, bed, under);
      col *= mix(mB.r, 1., under) * mix(cloudSh(P), 1., wF);
      diffuseColor.rgb = col;
      float hgt = 0.;`)
      .replace('#include <normal_fragment_maps>', `
      if (vHi > .5 && max(max(wP,wS),wF) > .05) { vec2 e = vec2(.028, 0.);
        #define HF(q) (mix(mix(texture2D(uDet,(q)*.42).b*.05 + texture2D(uDet,(q)*.9+.21).r*.035, texture2D(uDet,(q)*.42).g*.035 + texture2D(uDet,(q)*.42).b*.045, max(wP,wS*.8)), texture2D(uSto,(q)*.25).b*.05 + texture2D(uDet,(q)*.42).r*.014, wF))
        float h0 = HF(P); vec2 g = vec2(HF(P+e.xy)-h0, HF(P+e.yx)-h0) / e.x;
        normal = normalize(normal - (viewMatrix * vec4(g.x, 0., g.y, 0.)).xyz * .55); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .55, wF*st.b*.6);');
  };
  return m;
});
const stoneMat = () => once('stone', () => {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, envMapIntensity: .3 });
  m.onBeforeCompile = s => {
    vary(s, true); s.vertexShader = s.vertexShader.replace('varying vec3 vW;', 'varying vec3 vW; varying vec3 vN2;').replace('{ vec4 wq', 'vN2 = normal; { vec4 wq');
    s.fragmentShader = 'varying vec3 vN2;\n' + s.fragmentShader.replace('#include <map_fragment>', `
      float top = step(.7, abs(vN2.y)); vec2 q = top > .5 ? vW.xz*.36 : vec2(vW.x + vW.z, vW.y - .03) * .5;
      vec4 st = texture2D(uSto, q), d = texture2D(uDet, q*1.6); float hh = mix(st.r, st.b, top), tn = mix(st.g, st.a, top);
      vec3 c = mix(vec3(.23,.225,.255), vec3(.43,.41,.42), tn*.75 + d.b*.25) * (.72+.45*d.r); c = mix(c, vec3(.40,.34,.26), smoothstep(.6,.9,texture2D(uDet, vW.xz*.09).a)*.35);
      c = mix(vec3(.07,.065,.075), c, .2+.8*hh);
      float ms = smoothstep(.66,.84, texture2D(uDet, vW.xz*.19 + vW.y*.2).a + d.b*.2 - (1.-top)*smoothstep(.1,.7,vW.y)*.2); c = mix(c, vec3(.13,.21,.05)*(.6+.7*d.r), ms*.75);
      c *= vec3(1.03,1.,.95); c *= top > .5 ? .98 : mix(.42, 1., smoothstep(-.05,.75,vW.y));
      diffuseColor.rgb = c;`)
      .replace('#include <normal_fragment_maps>', `
      if (vHi > .5) { vec2 e = vec2(.012,0.);
        #define HS(p) (mix(texture2D(uSto,p).r, texture2D(uSto,p).b, top)*.05 + texture2D(uDet,(p)*1.6).b*.025)
        float h0 = HS(q); vec2 g = vec2(HS(q+e.xy)-h0, HS(q+e.yx)-h0) / (e.x*2.4);
        vec3 b = top > .5 ? vec3(g.x,0.,g.y) : vec3(abs(vN2.z)*g.x, g.y, abs(vN2.x)*g.x); normal = normalize(normal - (viewMatrix*vec4(b,0.)).xyz*.8); }`);
  };
  return m;
});
const rockMat = () => once('rock', () => {
  const m = new THREE.MeshStandardMaterial({ roughness: .92, envMapIntensity: .3 });
  m.onBeforeCompile = s => {
    vary(s, true); s.vertexShader = s.vertexShader.replace('varying vec3 vW;', 'varying vec3 vW; varying float vUp;').replace('{ vec4 wq', 'vUp = normalize(mat3(instanceMatrix)*objectNormal).y; { vec4 wq');
    s.fragmentShader = 'varying float vUp;\n' + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 q = vec2(vW.x + vW.y*.55, vW.z + vW.y*.8); vec4 d = texture2D(uDet, q*.5), d2 = texture2D(uDet, q*1.3);
      vec3 c = mix(vec3(.27,.245,.22), vec3(.52,.475,.42), d.b*.6 + d2.r*.4); c *= .8 + .25*sin(vW.y*13. + d.a*9.)*.35 + .1; c = mix(c, vec3(.5,.42,.27), smoothstep(.6,.85,d.a)*.35);
      float ms = smoothstep(.45,.85, vUp + d.b*.5 - .25) * smoothstep(.42,.62, texture2D(uDet, vW.xz*.1).a + .08); c = mix(c, vec3(.15,.23,.055)*(.6+.8*d2.r), ms*.8);
      diffuseColor.rgb = c * vColor * mix(.45,1.,smoothstep(0.,.55,vW.y)) * mix(.85,1.,cloudSh(vW.xz));`)
      .replace('#include <color_fragment>', '')
      .replace('#include <normal_fragment_maps>', `if (vHi > .5) { vec2 e = vec2(.02,0.); float h0 = texture2D(uDet,q*.9).b; vec2 g = vec2(texture2D(uDet,(q+e.xy)*.9).b-h0, texture2D(uDet,(q+e.yx)*.9).b-h0)/e.x*.045; normal = normalize(normal - (viewMatrix*vec4(g.x,0.,g.y,0.)).xyz); }`);
  };
  return m;
});
// 잎 뭉치 그림: 아래쪽 띠는 줄기용으로 꽉 찬 칸
function leafTex(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(kind === 'pine' ? 77 : 41);
  g.clearRect(0, 0, 256, 256);
  const n = kind === 'pine' ? 95 : 44;
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * (kind === 'pine' ? 88 : 84), x = 128 + Math.cos(a) * d, y = 112 + Math.sin(a) * d, v = (kind === 'pine' ? 165 : 188) + (i / n) * (kind === 'pine' ? 75 : 52) + r() * 12 | 0;
    g.save(); g.translate(x, y); g.rotate(kind === 'pine' ? a + (r() - .5) * .7 : r() * 6.283); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath();
    if (kind === 'pine') { g.moveTo(-20, -2.6); g.lineTo(20, 0); g.lineTo(-20, 2.6); } else { g.moveTo(-27, 0); g.quadraticCurveTo(-4, -23, 27, 0); g.quadraticCurveTo(-4, 23, -27, 0); }
    g.fill(); if (kind !== 'pine') { g.strokeStyle = `rgba(${v - 22},${v - 22},${v - 22},.6)`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-23, 0); g.lineTo(22, 0); g.stroke(); } g.restore();
  }
  g.fillStyle = '#fff'; g.fillRect(0, 226, 256, 30);
  // 투명한 곳에도 잎 색을 깔아 가장자리가 검게 번지지 않게
  const im = g.getImageData(0, 0, 256, 256), p = im.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 8) { p[i] = p[i + 1] = p[i + 2] = 175; }
  const t = new THREE.DataTexture(new Uint8Array(p.buffer), 256, 256, THREE.RGBAFormat); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const WIND = `{ vec4 o = instanceMatrix * vec4(0.,0.,0.,1.); float k = max(0., position.y-.3)*.05; transformed.x += (sin(uT*1.3 + o.x*.7 + o.z*.4) + sin(uT*3.7 + position.y*5. + o.x*2.)*.35)*k; transformed.z += cos(uT*1.1 + o.z*.8)*k*.6; }`;
const leafMat = kind => once('leaf' + kind, () => {
  const m = new THREE.MeshLambertMaterial({ map: once('tex' + kind, () => leafTex(kind)), alphaTest: .42, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    vary(s, true); s.vertexShader = 'attribute vec4 aC; varying vec4 vC; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vC = aC; ' + WIND);
    s.fragmentShader = 'varying vec4 vC;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `diffuseColor.rgb *= mix(vC.rgb, vC.rgb * vColor, vC.a); diffuseColor.rgb *= mix(.85, 1., cloudSh(vW.xz)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.72,1.,1.12) + vec3(0.,.012,.012), vC.a*(1.-smoothstep(.45,.95,vC.g)));`)
      // 뒷면이라고 빛을 뒤집지 않는다: 잎 뭉치는 한 덩어리 공처럼 빛을 받는다
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  m.customProgramCacheKey = () => 'leaf'; return m;
});
const leafDepth = kind => once('dep' + kind, () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mats['tex' + kind], alphaTest: .42, side: THREE.DoubleSide }); return m; });

// ───────── 모양 만들기
const paintGeo = (g, r, gg, b, leaf) => { const n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([r, gg, b, leaf], i * 4); g.setAttribute('aC', new THREE.BufferAttribute(a, 4)); return g; };
function trunkGeo(h, r0, r1, seed) {
  const g = new THREE.CylinderGeometry(r1, r0, h, 8, 3).translate(0, h / 2, 0), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h, a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + (1 - y) ** 5 * (.3 + .28 * Math.sin(a * 3 + seed)); p.setXYZ(i, p.getX(i) * f + Math.sin(y * 3 + seed) * .03, p.getY(i), p.getZ(i) * f); uv.setXY(i, .5, .95); }
  g.computeVertexNormals(); return paintGeo(g.toNonIndexed(), .2, .125, .07, 0);
}
// 둥근 뭉치 하나를 잎 그림 조각들로 두른다
function puff(cx, cy, cz, r, n, size, rnd, out, ylo, yhi, squash = .85) {
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + .5) / n * 1.75, a = i * 2.39996 + rnd(), s = Math.sqrt(Math.max(0, 1 - y * y)), nrm = new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s);
    const g = new THREE.PlaneGeometry(size, size), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrm.clone().add(new THREE.Vector3(rnd() - .5, rnd() * .5, rnd() - .5).multiplyScalar(.9)).normalize());
    g.rotateZ(rnd() * 6.283).applyQuaternion(q).translate(cx + nrm.x * r * .8, cy + nrm.y * r * .8 * squash, cz + nrm.z * r * .8);
    const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) * .87);
    const N = g.attributes.normal, P = g.attributes.position, c = new Float32Array(16);
    for (let k = 0; k < 4; k++) {
      const v = new THREE.Vector3(P.getX(k) - cx, (P.getY(k) - cy) * 1.1 + r * .25, P.getZ(k) - cz).normalize(); N.setXYZ(k, v.x, v.y, v.z);
      const t = clamp((P.getY(k) - ylo) / (yhi - ylo), 0, 1), l = .46 + .68 * t * t + .12 * rnd(); c.set([l * (1 + t * .14), l, l * (1 - t * .25), 1], k * 4);
    }
    g.setAttribute('aC', new THREE.BufferAttribute(c, 4)); out.push(g.toNonIndexed());
  }
}
function roundTree(seed) {
  const r = rng(seed), out = [trunkGeo(1.05, .15, .085, seed)], n = 3 + (r() * 2 | 0);
  puff(0, 1.42, 0, .56, 34, .52, r, out, .8, 2);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r(), d = .36 + r() * .1; puff(Math.cos(a) * d, 1.1 + r() * .22, Math.sin(a) * d, .36 + r() * .08, 17, .44, r, out, .8, 2); }
  return mergeGeometries(out);
}
function pineTree(seed) {
  const r = rng(seed), out = [trunkGeo(1.2, .13, .05, seed)];
  for (let l = 0; l < 6; l++) { const y = .62 + l * .32, R = .68 * (1 - l / 6.6), n = 11 - l; for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + l * .9 + r() * .3, g = new THREE.PlaneGeometry(R * 1.25, R * 1.35), nn = new THREE.Vector3(Math.cos(a) * .72, .62, Math.sin(a) * .72).normalize();
    g.rotateX(-1.05).translate(0, 0, R * .55).rotateY(Math.PI / 2 - a).translate(0, y, 0); const uv = g.attributes.uv, c = new Float32Array(16), P = g.attributes.position;
    for (let k = 0; k < 4; k++) { uv.setY(k, uv.getY(k) * .87); g.attributes.normal.setXYZ(k, nn.x, nn.y, nn.z); const e = Math.hypot(P.getX(k), P.getZ(k)) / R, v = (.42 + .5 * clamp(e, 0, 1)) * (.78 + l * .07); c.set([v, v, v, 1], k * 4); }
    g.setAttribute('aC', new THREE.BufferAttribute(c, 4)); out.push(g.toNonIndexed()); } }
  return mergeGeometries(out);
}
export function bushGeo() {
  const r = rng(91), out = []; puff(0, .3, 0, .36, 20, .46, r, out, 0, .75, .8); puff(.2, .22, .12, .24, 9, .36, r, out, 0, .75); puff(-.2, .22, .08, .24, 9, .36, r, out, 0, .75);
  for (let i = 0; i < 6; i++) { const a = r() * 6.283, g = new THREE.IcosahedronGeometry(.032, 1).translate(Math.cos(a) * .3, .32 + r() * .22, Math.sin(a) * .3), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, .5, .95); out.push(paintGeo(g, .75, .06, .07, 0)); }
  return mergeGeometries(out);
}
export function makeBushes(n) { const m = new THREE.InstancedMesh(once('bushG', bushGeo), leafMat('round'), n); m.customDepthMaterial = leafDepth('round'); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }
function rockGeo(seed) {
  const r = rng(seed); let g = new THREE.IcosahedronGeometry(.62, 5); const p = g.attributes.position, v = new THREE.Vector3(), pl = [];
  for (let i = 0; i < 13; i++) { const n = new THREE.Vector3(r() - .5, (r() - .42) * .9, r() - .5).normalize(); pl.push([n, .4 + r() * .13]); }
  const nl = lattice(16, seed + 3);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const [n, d] of pl) { const e = v.dot(n) - d; if (e > 0) v.addScaledVector(n, -e * .93); } const k = 1 + (noiseAt(nl, 16, v.x * .5 + v.y * .3 + .5, v.z * .5 + v.y * .4 + .5) - .5) * .13; p.setXYZ(i, v.x * k, v.y * k * 1.02 + .33, v.z * k); }
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); return toCreasedNormals(mergeVertices(g, 1e-4), .55);
}
function tuftGeo(seed) {
  const r = rng(seed), P = [], N = [], C = [];
  for (let b = 0; b < 6; b++) {
    const a = r() * 6.283, d = r() * .13, x = Math.cos(a) * d, z = Math.sin(a) * d, f = r() * 6.283, w = .017 + r() * .012, h = .14 + r() * .13, lean = .05 + r() * .09, cx = Math.cos(f) * w, cz = Math.sin(f) * w, lx = -Math.sin(f) * lean, lz = Math.cos(f) * lean;
    const A = [x - cx, 0, z - cz], B = [x + cx, 0, z + cz], D = [x - cx * .75 + lx * .35, h * .55, z - cz * .75 + lz * .35], E = [x + cx * .75 + lx * .35, h * .55, z + cz * .75 + lz * .35], F = [x + lx, h, z + lz];
    for (const [q, t] of [[A, 0], [B, 0], [E, .55], [A, 0], [E, .55], [D, .55], [D, .55], [E, .55], [F, 1]]) { P.push(...q); N.push(lx * 1.5, 1, lz * 1.5); C.push(t); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(C, 1)); return g;
}
const PUSH = `{ vec4 o = instanceMatrix * vec4(0.,0.,0.,1.); float k = aH*aH; float g = sin(uT*1.6 + o.x*.55 + o.z*.35)*.5 + sin(uT*4.1 + o.x*2.3)*.18; transformed.x += g*k*.09; transformed.z += g*k*.035;
  vec2 dv = o.xz - uHero.xz; float dd = length(dv); float ps = (1.-smoothstep(.15,.62,dd))*aH; transformed.xz += dv/max(dd,.05)*ps*.17; transformed.y *= 1.-ps*.5; }`;
const grassMat = () => once('grass', () => {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    vary(s, true); s.vertexShader = 'attribute float aH; varying float vH; uniform float uT; uniform vec3 uHero;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vH = aH; ' + PUSH);
    s.fragmentShader = 'varying float vH;\n' + s.fragmentShader.replace('#include <color_fragment>', `vec4 mB = texture2D(uMapB, vW.xz/MAP); diffuseColor.rgb = grassCol(vW.xz, mB.a) * mix(.62, 1.65, vH) * vColor * mB.r * cloudSh(vW.xz); diffuseColor.r += vH*vH*.03;`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  return m;
});
const plainMat = () => once('plain', () => {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.uT; s.vertexShader = 'attribute vec4 aC; varying vec4 vC; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vC = aC; { vec4 o = instanceMatrix*vec4(0.,0.,0.,1.); transformed.x += sin(uT*1.7+o.x*.6+o.z*.4)*position.y*.12; }');
    s.fragmentShader = 'varying vec4 vC;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = mix(vC.rgb, vC.rgb*vColor, vC.a);');
  };
  return m;
});
const P0 = g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
function flowerGeo() {
  const out = [paintGeo(P0(new THREE.CylinderGeometry(.006, .009, .2, 4).translate(0, .1, 0)), .12, .28, .05, 0)];
  for (let i = 0; i < 6; i++) out.push(paintGeo(P0(new THREE.CircleGeometry(.034, 6).scale(1.5, 1, 1).translate(.045, 0, 0).rotateX(-1.35).rotateZ(.25).rotateY(i / 6 * 6.283).translate(0, .2, 0)), 1, 1, 1, 1));
  out.push(paintGeo(P0(new THREE.SphereGeometry(.024, 6, 5).translate(0, .213, 0)), .85, .5, .05, 0)); return mergeGeometries(out);
}
function reedGeo() {
  const out = [], r = rng(12);
  for (let i = 0; i < 6; i++) { const h = .45 + r() * .4, a = r() * 6.283, x = Math.cos(a) * r() * .16, z = Math.sin(a) * r() * .16, l = (r() - .5) * .3; out.push(paintGeo(P0(new THREE.ConeGeometry(.014, h, 3).translate(0, h / 2, 0).rotateZ(l).translate(x, 0, z)), .2, .32, .07, 0)); if (i < 2) out.push(paintGeo(P0(new THREE.CapsuleGeometry(.024, .1, 2, 6).translate(0, h * .92, 0).rotateZ(l).translate(x, 0, z)), .24, .11, .04, 0)); }
  return mergeGeometries(out);
}
function lilyGeo() {
  const out = [paintGeo(P0(new THREE.CircleGeometry(.24, 18, .3, 5.7).rotateX(-Math.PI / 2)), .12, .3, .07, 0)];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) out.push(paintGeo(P0(new THREE.ConeGeometry(.026, .12, 4).scale(1, 1, .5).translate(0, .06, 0).rotateZ(-.5 - j * .45).rotateY(i / 6 * 6.283 + j * .5).translate(.05, .01, .04)), 1, 1, 1, 1));
  return mergeGeometries(out);
}
function shroomGeo() { return mergeGeometries([paintGeo(P0(new THREE.CylinderGeometry(.022, .032, .12, 7).translate(0, .06, 0)), .8, .72, .58, 0), paintGeo(P0(new THREE.SphereGeometry(.075, 12, 6, 0, 6.3, 0, 1.6).scale(1, .75, 1).translate(0, .105, 0)), 1, 1, 1, 1), ...[0, 1.6, 3, 4.6].map(a => paintGeo(P0(new THREE.SphereGeometry(.012, 5, 4).translate(Math.cos(a) * .045, .148, Math.sin(a) * .045)), .95, .9, .8, 0))]); }
function fernGeo() {
  const out = [], r = rng(5); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + r() * .4, l = .26 + r() * .1; for (let k = 0; k < 5; k++) { const t = k / 5, w = .1 * (1 - t * .75); out.push(paintGeo(P0(new THREE.PlaneGeometry(w, l / 5 * .82).rotateX(-Math.PI / 2 + .75 - t * 1.25).translate(0, .05 + Math.sin(t * 2.3) * .17, .03 + t * l).rotateY(a)), .1 + t * .08, .24 + t * .13, .05, 0)); } }
  return mergeGeometries(out);
}

// ───────── 물
const waterMat = () => once('water', () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { ...U, uSun: { value: new THREE.Vector3(.38, .82, .34).normalize() }, uIn: { value: 0 } },
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: `varying vec3 vW; uniform vec3 uSun; uniform float uIn; ${GL.common}
    float wh(vec2 p){ return texture2D(uDet, p*.16 + vec2(uT*.018, uT*.011)).a + texture2D(uDet, p*.27 - vec2(uT*.021, -uT*.016)).b*.55; }
    void main(){
      vec2 P = vW.xz; float n = texture2D(uDet, P*.33).b - .5, dep = texture2D(uMapB, (P + (texture2D(uDet,P*.11).a-.5)*.3)/MAP).b*2.;
      if (texture2D(uMapB, P/MAP).b < .004) discard;
      vec2 e = vec2(.09,0.); float h = wh(P); vec3 N = normalize(vec3((h-wh(P+e.xy))*.9, 1., (h-wh(P+e.yx))*.9)); vec3 V = normalize(cameraPosition - vW);
      float fr = pow(1.-max(dot(N,V),0.), 3.); float dd = smoothstep(0.,1.5,dep);
      vec3 c = mix(vec3(.10,.42,.40), vec3(.018,.135,.23), dd);
      c = mix(c, vec3(.55,.78,.95), .10 + fr*.6);
      float ca = 1.-abs(texture2D(uDet, P*.24+vec2(uT*.03,0.)).a + texture2D(uDet, P*.31-vec2(0.,uT*.027)).a - 1.)*9.; c += vec3(.35,.55,.45)*max(ca,0.)*max(ca,0.)*(1.-dd*.75)*.38;
      vec3 R = reflect(-uSun, N); float sp = pow(max(dot(R, normalize(V+vec3(0.,.2,-.3))),0.), 160.); c += vec3(1.,.95,.8)*sp*.7;
      float band = dep + n*.16, w1 = smoothstep(.13,.05,band), w2 = smoothstep(.05,0.,abs(band - .3 - sin(uT*.9 + n*5.)*.07))*.55; float fo = clamp(max(w1, w2*smoothstep(.38,.55,texture2D(uDet,P*.6+uT*.01).b)),0.,1.);
      c = mix(c, vec3(.9,.97,1.), fo*.82); float rm = smoothstep(.4,.6, texture2D(uMapA, P/MAP).b); c = mix(c, c*vec3(.42,.52,.55), rm); c *= mix(cloudSh(P), 1., rm);
      gl_FragColor = vec4(c, mix(mix(.55,.93,dd), .95, fo));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));

// ───────── 불꽃과 빛
const flameMat = () => once('flame', () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, uDet: U.uDet },
  vertexShader: 'varying vec2 vU; varying float vS; void main(){ vU = uv; vec4 o = instanceMatrix*vec4(0.,0.,0.,1.); vS = o.x*3.1+o.z*1.7; vec4 v = viewMatrix*o; v.xy += position.xy; v.z += .25; gl_Position = projectionMatrix*v; }',
  fragmentShader: `varying vec2 vU; varying float vS; uniform float uT; uniform sampler2D uDet;
    void main(){ vec2 p = (vU-.5)*2.; float gl = exp(-dot(p,p)*5.)*.30*(.9+.1*sin(uT*9.+vS)); vec2 q = vec2(p.x, p.y+.12)*vec2(3.4,2.1); float n = texture2D(uDet, vec2(q.x*.05+vS, q.y*.09-uT*.4)).b-.5; q.x += n*(q.y+1.)*.42;
      float w = (1.-smoothstep(-1.,1.15,q.y))*.95; float f = smoothstep(w, w*.35, abs(q.x)) * smoothstep(-1.05,-.75,q.y) * step(q.y,1.2);
      vec3 c = mix(vec3(1.1,.26,.03), vec3(1.2,.75,.22), smoothstep(.6,0.,abs(q.x)+max(q.y,0.)*.6)); vec3 o = c*f + vec3(1.,.45,.13)*gl*(1.-smoothstep(.6,1.,length(p))); gl_FragColor = vec4(o, 1.);
      #include <colorspace_fragment>
    }` }));
// 켤 수 있는 불빛은 많아도 실제 조명은 가까운 셋만 쓴다(조명이 많으면 폰이 뜨거워진다)
const pool = []; let lampList = [];
export function initLights(scene) { for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0xffa04a, 0, 6.5, 1.6); scene.add(l); pool.push(l); } }
export function adoptLights(root) {   // 모형에 든 조명을 떼어 목록에 넣는다. ud.light·ud.glow의 intensity는 그대로 쓸 수 있다
  const f = []; root.traverse(o => { if (o.isPointLight) f.push(o); }); for (const l of f) { l.userData.pos = l.position.clone(); l.userData.root = root; root.remove(l); if (l.parent) l.parent.remove(l); lampList.push(l); }
}
const lv = new THREE.Vector3();
function updLights(cx, cz, dt) {
  const c = []; for (const l of lampList) { if (l.intensity <= 0) continue; const r = l.userData.root; if (r) { lv.copy(l.userData.pos).applyEuler(r.rotation).add(r.position); if (!r.parent) continue; } else lv.copy(l.position); const d = Math.hypot(lv.x - cx, lv.z - cz); if (d < 11) c.push([d, l, lv.x, lv.y, lv.z]); }
  c.sort((a, b) => a[0] - b[0]); const d4 = c[3] ? c[3][0] : 11;
  pool.forEach((p, i) => { const e = c[i]; if (!e) { p.intensity = 0; return; } p.position.set(e[2], e[3], e[4]); p.color.copy(e[1].color); p.distance = Math.max(5, e[1].distance || 6); p.intensity = e[1].intensity * sstep(0, 1.2, d4 - e[0]) * (e[1].userData.fire ? .88 + .12 * Math.sin(U.uT.value * 11 + e[2] * 3) * Math.sin(U.uT.value * 7.3 + e[4]) : 1); });
}

// ───────── 떠다니는 꽃가루와 먼지
let motes = null;
function makeMotes(scene) {
  const n = 70, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  motes = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, uC: { value: new THREE.Vector2() }, uPx: { value: 1 }, uIn: { value: 0 } },
    vertexShader: 'uniform float uT,uPx; uniform vec2 uC; varying float vA; void main(){ vec3 b = vec3(20.,3.2,15.); vec3 p = position*b + vec3(uT*.35, sin(uT*.5+position.x*40.)*.25, uT*.13+cos(uT*.4+position.z*30.)*.3); p.xz = uC + mod(p.xz-uC, b.xz) - b.xz*.5; vA = .35+.65*sin(uT*1.3+position.y*50.); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize = uPx*(.6+position.y)*1.5/gl_Position.w*10.; }',
    fragmentShader: 'uniform float uIn; varying float vA; void main(){ float d = length(gl_PointCoord-.5)*2.; float a = pow(max(0.,1.-d),2.)*max(vA,0.); gl_FragColor = vec4(mix(vec3(1.,.95,.6), vec3(1.,.7,.4), uIn)*a*.55, 1.); }' }));
  motes.frustumCulled = false; scene.add(motes);
}

// ───────── 한 번에 짓기
let grassSets = [], density = 1;
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), SC = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
const mat = (x, y, z, ry, sx, sy = sx, sz = sx, rx = 0, rz = 0) => M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), SC.set(sx, sy, sz));
function inst(root, geo, m, list, o = {}) {   // list: [행렬, 색]
  if (!list.length) return null; const im = new THREE.InstancedMesh(geo, m, list.length);
  list.forEach(([a, c], i) => { im.setMatrixAt(i, a); im.setColorAt(i, c); }); im.castShadow = !!o.cast; im.receiveShadow = o.recv !== false; if (o.depth) im.customDepthMaterial = o.depth; im.computeBoundingSphere(); root.add(im); return im;
}
export function buildLand(root, scene, tiles, objs) {
  T = tiles; makeTextures(); lampList = []; grassSets = []; if (!motes) makeMotes(scene);
  const house = new Set(), busy = new Set(); for (const o of objs) { if (o.k === 'house') { for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) house.add((o.y + y) * W + o.x + x); } else if (['pot', 'chest', 'sign', 'statue', 'eye', 'npc', 'rock', 'block', 'gem'].includes(o.k)) busy.add(o.y * W + o.x); }
  mapTextures((x, y) => house.has(y * W + x) || busy.has(y * W + x));
  const r = rng(2024), CH = 10, SUB = 4, free = c => c === '.' || c === ',' || c === '_' || c === 's' || c === '=' || c === '~';
  const trees = once('trees', () => ({ round: [roundTree(3), roundTree(17), roundTree(29)], pine: [pineTree(7), pineTree(19)] })), rocks = once('rocks', () => [rockGeo(3), rockGeo(8), rockGeo(21)]), tufts = once('tufts', () => [tuftGeo(3), tuftGeo(9)]);
  const wallL = [], capL = [], boxG = once('wallG', () => new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0)), capG = once('capG', () => new THREE.BoxGeometry(1.1, .13, 1.1).translate(0, .065, 0));
  const fl = [], reeds = [], lily = [], shroom = [], fern = [], flames = [], brk = [];
  const wild = C => C;
  for (let cy = 0; cy < H; cy += CH) for (let cx = 0; cx < W; cx += CH) {
    // 땅 조각
    const n = CH * SUB, pos = new Float32Array((n + 1) ** 2 * 3), nor = new Float32Array((n + 1) ** 2 * 3), idx = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = cx + i / SUB, z = cy + j / SUB, k = (j * (n + 1) + i) * 3, h = groundH(x, z), e = .12; pos[k] = x; pos[k + 1] = h; pos[k + 2] = z; const nx = groundH(x - e, z) - groundH(x + e, z), nz = groundH(x, z - e) - groundH(x, z + e), l = Math.hypot(nx, 2 * e, nz); nor[k] = nx / l; nor[k + 1] = 2 * e / l; nor[k + 2] = nz / l; }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, d = a + n + 1; idx.push(a, d, a + 1, a + 1, d, d + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); const gm = new THREE.Mesh(g, groundMat()); gm.receiveShadow = true; root.add(gm);
    const tl = { round: [[], [], []], pine: [[], []] }, rl = [[], [], []], gl = [[], []];
    for (let y = cy; y < cy + CH; y++) for (let x = cx; x < cx + CH; x++) {
      const t = T[y][x], low = free(at(x, y - 1)), mtn = y < 24 && x > 26;
      if (t === 'T') {
        let edge = 9; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (free(at(x + a, y + b)) || at(x + a, y + b) === 'W') edge = Math.min(edge, Math.max(Math.abs(a), Math.abs(b)));
        if (edge > 1 && r() < .38) { if (r() < .5) fern.push([mat(x + r(), .3, y + r(), r() * 6, 1.6 + r()).clone(), new THREE.Color(1, 1, 1)]); continue; }
        const sz = (low ? .8 : edge > 1 ? 1.45 : 1.08) * (.88 + r() * .3), px = x + .5 + (r() - .5) * .34, pz = y + .5 + (r() - .5) * .34, pine = r() < (mtn ? .72 : x < 27 && y < 40 ? .2 : .06), v = pine ? r() * 2 | 0 : r() * 3 | 0, h = groundH(px, pz) - .04;
        const m = mat(px, h, pz, r() * 6.283, sz * (pine ? 1.05 : 1), sz * (.92 + r() * .2), sz * (pine ? 1.05 : 1), (r() - .5) * .08, (r() - .5) * .08).clone();
        const lake = x > 53 && y > 19, c = pine ? new THREE.Color().setHSL(.36 + r() * .05, .42 + r() * .1, .19 + r() * .06) : r() < .06 ? new THREE.Color().setHSL(.1 + r() * .04, .75, .42) : new THREE.Color().setHSL((lake ? .22 : .25) + r() * .065, .55 + r() * .15, (lake ? .33 : .285) + r() * .09);
        tl[pine ? 'pine' : 'round'][v].push([m, c]);
      } else if (t === '#') {
        const h = low ? .85 + r() * .2 : 1.1 + r() * .4; rl[r() * 3 | 0].push([mat(x + .5, -.06, y + .5, r() * 6.283, .98 + r() * .16, h, .98 + r() * .16, (r() - .5) * .3, (r() - .5) * .3).clone(), new THREE.Color().setHSL(.09, .1, .8 + r() * .2)]);
      } else if (t === 'W') {
        const h = low ? .62 : 1.45, c = new THREE.Color(1, 1, 1); wallL.push([mat(x + .5, 0, y + .5, 0, 1, h, 1).clone(), c]); capL.push([mat(x + .5, h, y + .5, 0, 1).clone(), c]);
        if (low && at(x, y - 1) === '_' && at(x, y + 1) === '_' && x % 6 === 2) { flames.push([mat(x + .5, 1.12, y + .5, 0, 1).clone(), c]); brk.push([mat(x + .5, .84, y + .5, 0, 1.5, 1, 1.5).clone(), c]); const l = new THREE.PointLight(0xff9440, 8, 7); l.position.set(x + .5, 1.9, y + 1.1); l.userData.fire = true; lampList.push(l); }
        if (!low && at(x, y + 1) === '_' && (x * 7 + y) % 5 === 1) { flames.push([mat(x + .5, 1.12, y + 1.2, 0, 1).clone(), c]); brk.push([mat(x + .5, .86, y + 1.12, 0, 1).clone(), c]); const l = new THREE.PointLight(0xff9440, 9, 6.5); l.position.set(x + .5, 1.35, y + 1.9); l.userData.fire = true; lampList.push(l); }
      } else if (t === '.' && !house.has(y * W + x)) {
        const lush = Math.exp(-distTo(x + .5, y + .5, q => q === 'T' || q === '~', 2) * .8), N = 13 + lush * 13 | 0, b = busy.has(y * W + x);
        for (let i = 0; i < N; i++) { const px = x + r(), pz = y + r(); if (distTo(px, pz, q => q === ',' || q === 's' || q === '_', 1) < .12 + r() * .3 || distTo(px, pz, isWet, 1) < .2 + r() * .15) continue; const s = (b ? .55 : .7 + lush * .55) * (.7 + r() * .55); gl[i & 1].push([mat(px, -.01, pz, r() * 6.283, s, s, s).clone(), new THREE.Color().setScalar(.82 + r() * .36)]); }
        if (r() < .13 && !b) { const fx = x + .2 + r() * .6, fz = y + .2 + r() * .6, k = 3 + r() * 4 | 0, col = [0xfff6ec, 0xffc928, 0xff6f9f, 0x7f9bff, 0xf2502e][r() * 5 | 0]; for (let i = 0; i < k; i++) fl.push([mat(fx + (r() - .5) * .8, 0, fz + (r() - .5) * .8, r() * 6, .85 + r() * .5).clone(), new THREE.Color(col)]); }
        else if (r() < .05 && lush > .4 && !b) for (let i = 0; i < 3; i++) shroom.push([mat(x + r(), 0, y + r(), r() * 6, .7 + r() * .7).clone(), new THREE.Color(r() < .6 ? 0xd2331f : 0xc98a4a)]);
        else if (r() < .06 && lush > .4 && !b) fern.push([mat(x + r(), 0, y + r(), r() * 6, .8 + r() * .5).clone(), new THREE.Color(1, 1, 1)]);
      } else if (t === '~' && at(x, y - 1) !== '_' && at(x, y + 1) !== '_') {
        const d = distTo(x + .5, y + .5, q => !isWet(q), 2), side = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => at(x + a, y + b) === '.');
        const br = objs.some(o => (o.bridge || []).some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 2));
        if (d <= .5 && side && !br && r() < .38) for (let i = 0; i < 2; i++) reeds.push([mat(x + .5 + side[0] * .4 + (r() - .5) * .6 * !side[0], -.18, y + .5 + side[1] * .4 + (r() - .5) * .6 * !side[1], r() * 6, .8 + r() * .5).clone(), new THREE.Color(1, 1, 1)]);
        else if (d < 2 && !br && r() < .16) for (let i = 0; i < 3; i++) lily.push([mat(x + r(), -.105, y + r(), r() * 6, .55 + r() * .6).clone(), new THREE.Color(r() < .5 ? 0xffd9e8 : 0xfff6ea)]);
      }
    }
    for (const k of ['round', 'pine']) tl[k].forEach((l, i) => inst(root, trees[k][i], leafMat(k), l, { cast: true, depth: (leafMat(k), leafDepth(k)) }));
    rl.forEach((l, i) => inst(root, rocks[i], rockMat(), l, { cast: true }));
    gl.forEach((l, i) => { for (let q = l.length - 1; q > 0; q--) { const w = r() * (q + 1) | 0; [l[q], l[w]] = [l[w], l[q]]; } const m = inst(root, tufts[i], grassMat(), l); if (m) { m.userData.full = l.length; m.count = l.length * density | 0; grassSets.push(m); } });
  }
  inst(root, boxG, stoneMat(), wallL, { cast: true }); inst(root, capG, stoneMat(), capL, { cast: true });
  inst(root, once('flG', flowerGeo), plainMat(), fl); inst(root, once('reG', reedGeo), plainMat(), reeds, { cast: true }); inst(root, once('liG', lilyGeo), plainMat(), lily); inst(root, once('shG', shroomGeo), plainMat(), shroom); inst(root, once('feG', fernGeo), plainMat(), fern);
  inst(root, once('brG', () => mergeGeometries([new THREE.CylinderGeometry(.07, .04, .22, 8), new THREE.TorusGeometry(.075, .014, 5, 12).rotateX(Math.PI / 2).translate(0, .1, 0), new THREE.BoxGeometry(.05, .05, .16).translate(0, -.05, -.07)])), once('brM', () => new THREE.MeshStandardMaterial({ color: 0x3a2c22, roughness: .6, metalness: .5 })), brk, { cast: true });
  const f = inst(root, once('fmG', () => new THREE.PlaneGeometry(1.5, 1.5)), flameMat(), flames, { recv: false }); if (f) f.renderOrder = 5;
  const w = new THREE.Mesh(once('waG', () => new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2)), waterMat()); w.position.set(W / 2, -.13, H / 2); w.renderOrder = 1; root.add(w);
}
export function clearLand(root) { const keep = new Set(Object.values(mats).flatMap(m => m && m.isBufferGeometry ? [m] : m && m.round ? [...m.round, ...m.pine] : Array.isArray(m) ? m : [])); for (const o of root.children) { if (o.isInstancedMesh) o.dispose(); else if (o.isMesh && !keep.has(o.geometry)) o.geometry.dispose(); } root.clear(); }
export function setDensity(d) { density = d; U.vHi.value = d > .5 ? 1 : 0; for (const m of grassSets) m.count = m.userData.full * d | 0; }
export function plankGeo() { const g = []; for (let i = 0; i < 4; i++) g.push(new THREE.BoxGeometry(.225, .09, 1.02).translate(-.375 + i * .25, (i % 2) * .012, 0)); g.push(new THREE.BoxGeometry(1.02, .08, .08).translate(0, .07, .44), new THREE.BoxGeometry(1.02, .08, .08).translate(0, .07, -.44)); return mergeGeometries(g); }
export function update(time, hero, cx, cz, indoor, dt, px) {
  U.uT.value = time; U.uHero.value.set(hero.x, 0, hero.z); if (motes) { motes.material.uniforms.uC.value.set(cx, cz); motes.material.uniforms.uPx.value = px; motes.material.uniforms.uIn.value = indoor; }
  if (mats.water) mats.water.uniforms.uIn.value = indoor; updLights(cx, cz, dt);
}

export function mergeStatic(root) {
  root.updateMatrixWorld(true); const by = new Map(), inv = root.matrixWorld.clone().invert(), out = new THREE.Group(); out.userData = root.userData;
  root.traverse(o => { if (!o.isMesh) return; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(g); });
  for (const [m, l] of by) { const e = new THREE.Mesh(mergeGeometries(l), m); e.castShadow = e.receiveShadow = true; out.add(e); }
  out.scale.copy(root.scale); return out;
}
// 성 안 붉은 융단
export function makeRug(w, h) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256 * h / w | 0; const g = c.getContext('2d'), Hh = c.height, r = rng(4);
  g.fillStyle = '#6d1420'; g.fillRect(0, 0, 256, Hh); g.fillStyle = '#c08a35'; g.fillRect(14, 14, 228, Hh - 28); g.fillStyle = '#4f0d18'; g.fillRect(20, 20, 216, Hh - 40); g.fillStyle = '#7d1826'; g.fillRect(34, 34, 188, Hh - 68);
  g.strokeStyle = '#c99a48'; g.lineWidth = 3; for (let y = 90; y < Hh - 60; y += 104) { g.save(); g.translate(128, y); g.rotate(Math.PI / 4); g.strokeRect(-27, -27, 54, 54); g.fillStyle = '#a3772f'; g.fillRect(-11, -11, 22, 22); g.restore(); for (const s of [-1, 1]) { g.beginPath(); g.arc(128 + s * 66, y + 52, 9, 0, 7); g.stroke(); } }
  for (let i = 0; i < Hh * 40; i++) { g.fillStyle = r() < .5 ? 'rgba(0,0,0,.09)' : 'rgba(255,220,170,.06)'; g.fillRect(r() * 256, r() * Hh, 3, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 1, envMapIntensity: .15, polygonOffset: true, polygonOffsetFactor: -2 })); m.receiveShadow = true; return m;
}

// 그림자 지도에는 화면에 닿을 수 있는 조각만 넣는다
export function cullShadows(root, x, z) { for (const o of root.children) if (o.isInstancedMesh && o.customDepthMaterial && o.boundingSphere && o.frustumCulled) { const b = o.boundingSphere; o.castShadow = Math.abs(b.center.x - x) < b.radius + 9 && Math.abs(b.center.z - z) < b.radius + 7; } }
