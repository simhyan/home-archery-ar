// 공룡 월드의 구멍 난 벽: 가장자리를 따라 입체 고사리와 덩굴이 벽을 타고 자라고, 숲의 빛줄기가 거실로 들어온다.
// 구멍의 모양(eg)은 ar.js의 배경 셰이더 jung()과 같은 식이어야 한다.
import { T, V3, scene, clamp, water, light, power, softShadow, nearSkip, warmUp } from './ar.js';
const TW = { value: 0 }, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const eg = (y, b) => 0.60 + 0.30 * sm(0.62, 1.02, y) + 0.034 * Math.sin(y * 6.3 + b * 2.4 + 0.8) + 0.018 * Math.sin(y * 14.7 + b * 4.1) + 0.008 * Math.sin(y * 37 + b * 1.7);
// 화면의 구멍 가장자리(b: 0 왼쪽, 1 오른쪽 / y: 아래 0 ~ 위 1 / w: 숲 쪽이 +)에 있는 벽 위의 점. lift만큼 벽에서 떼어 놓는다
function at(b, y, w, lift, o) {
  const v = water.W.view.value, K = water.W.uK.value, F = water.W.uFar.value, cp = Math.cos(v.z), sp = Math.sin(v.z), sd = eg(y, b) + w, qx = (b ? 1 : -1) * sd * 2 * v.x, qy = (y - 0.5) * 2 * v.x, dy = qy * cp - sp, A = Math.max(qy * sp + cp, 0.05);
  let fd = 3.4; if (K.z > 0.5) { const k = clamp((qx / A * K.x / K.y + 0.5) * 24 - 0.5, 0, 22.99), i = k | 0; fd = Math.max(K.z, F[i] + (F[i + 1] - F[i]) * (k - i)); } fd = Math.min(fd, 7) - lift;
  o.set(qx / A * fd, v.w + dy / A * fd, -fd); o.on = sd < v.y / 2 + 0.16 && o.y > -0.02; return o;
}
const P = V3(), N = V3(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), M = new T.Matrix4(), S = V3(), UP = V3(0, 1, 0), C = new T.Color();
const back = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 b=projectionMatrix*vec4(mvPosition.xy,mvPosition.z-3.0,1.); gl_Position.z=b.z/b.w*gl_Position.w; }'); }; /* 자리는 그대로 두고 깊이만 뒤로 민다. 사람 앞·뒤로 나눠 그릴 때 민 깊이 하나로만 어느 쪽인지 정해져 두 번 그려지지 않는다 */
const sway = (m, a) => { m.onBeforeCompile = s => { s.uniforms.tW = TW; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tW; varying float vR;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec3 o=instanceMatrix[3].xyz; float k=dot(position,position); vR=smoothstep(0.,${a > 0.05 ? '.10' : '.5'},k); transformed.x+=k*${a.toFixed(3)}*(sin(tW*1.3+o.x*5.+o.y*3.)+.4*sin(tW*2.9+position.y*7.+o.y*9.)); transformed.z+=k*${(a * 0.7).toFixed(3)}*sin(tW*1.1+o.y*6.+1.); }`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vR;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.30,1.,vR);'); back(s); }; m.customProgramCacheKey = () => 'portal' + a; return m; };

function ivyGeo() { // 덩굴잎: 가운데 줄기에서 양옆이 접히고 끝이 말린 잎
  const g = new T.PlaneGeometry(1, 1.25, 4, 4).rotateX(-Math.PI / 2).translate(0, 0, 0.62), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), u = z / 1.25; p.setY(i, 0.55 * Math.abs(x) - 0.42 * u * u + 0.05 * Math.sin(x * 14 + z * 5) + 0.12 * u); } g.computeVertexNormals(); return g;
}
function vines(L) { // 덩굴 가닥을 한 모양으로 묶어 한 번에 그린다. 마디 차례로 엮어 두어 자랄 때 모든 가닥이 함께 뻗는다
  const n = L[0].attributes.position.count, c = L[0].index.count, S = c / 60, I = new Uint16Array(L.length * c), G = new T.BufferGeometry(); let o = 0; for (let a = 0; a < c; a += S) L.forEach((g, j) => { for (let i = 0; i < S; i++) I[o++] = g.index.array[a + i] + j * n; });
  for (const [k, z] of [['position', 3], ['normal', 3], ['uv', 2]]) { const A = new Float32Array(L.length * n * z); L.forEach((g, j) => A.set(g.attributes[k].array, j * n * z)); G.setAttribute(k, new T.BufferAttribute(A, z)); } G.setIndex(new T.BufferAttribute(I, 1)); return G;
}
function ivyTex() { // 담쟁이잎: 다섯 갈래로 뾰족하게 갈라지고, 잎맥 사이가 짙은 잎
  const c = document.createElement('canvas'); c.width = 384; c.height = 480; const x = c.getContext('2d'), R = Math.random; x.translate(192, 0); const O = [0, 78], tip = [[0, 470], [138, 330], [182, 176]], L = [[0, 40], [44, 14], [104, 22], [128, 74], [182, 176], [128, 214], [112, 236], [138, 330], [74, 330], [46, 356], [0, 470]];
  const edge = q => { x.beginPath(); x.moveTo(...L[0]); const go = (P, m) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], w = (R() - 0.5) * 7; x.quadraticCurveTo(m * ((a[0] + b[0]) / 2 + w) * q, (a[1] + b[1]) / 2 + w, m * b[0] * q, b[1]); } }; go(L, 1); go([...L].reverse(), -1); x.closePath(); }; edge(1); x.save(); x.clip();
  const g = x.createRadialGradient(0, 90, 10, 0, 190, 330); g.addColorStop(0, '#a9b88a'); g.addColorStop(0.35, '#75875a'); g.addColorStop(1, '#5c6f47'); x.fillStyle = g; x.fillRect(-192, 0, 384, 480);
  for (let i = 0; i < 2600; i++) { x.fillStyle = ['#dfe8b414', '#1f2c1420', '#8fa06a18', '#39491f1c'][R() * 4 | 0]; x.beginPath(); x.ellipse((R() - 0.5) * 384, R() * 480, 1 + R() * 11, 1 + R() * 7, R() * 3, 0, 7); x.fill(); }
  x.lineCap = 'round'; const line = (a, b, w, col, bow) => { const m = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * bow, (a[1] + b[1]) / 2 - (b[0] - a[0]) * bow]; for (const [k, cc] of [[2.6, '#2a381c55'], [1, col]]) { x.lineWidth = w * k; x.strokeStyle = cc; x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(...m, ...b); x.stroke(); } };
  for (const s of [-1, 1]) for (const [k, t] of tip.entries()) { if (!k && s < 0) continue; const T_ = [t[0] * s, t[1]], bow = k ? s * 0.06 : 0.01; line(O, T_, 6.5 - k, '#d9e2b0', bow); const dx = T_[0] - O[0], dy = T_[1] - O[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l; for (let i = 1; i < 9; i++) for (const e of [-1, 1]) { const u = i / 9.5, a = [O[0] + dx * u, O[1] + dy * u], q = l * 0.30 * (1 - u * 0.75), b = [a[0] + (ux * 0.72 - uy * e * 0.7) * q, a[1] + (uy * 0.72 + ux * e * 0.7) * q]; line(a, b, 2.4 - u, '#c3cf98', e * 0.08); } }
  x.restore(); edge(0.985); x.lineWidth = 5; x.strokeStyle = '#8b8a5388'; x.stroke();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t;
}
const SH = `varying vec2 q; varying float h; uniform float t,a; uniform vec3 c; void main(){ float u=q.x*2.-1., e=exp(-u*u*3.4)-.034, s=.62+.38*sin(q.x*21.+t*.23+h)*sin(q.x*9.-t*.17); float d=smoothstep(1.,.72,q.y)*smoothstep(0.,.55,q.y); gl_FragColor=vec4(c*e*s*d*a,1.); }`;
export class Portal {
  // fern: glb('fern')이 준 장면. 고사리 두 모양을 되풀이해 심는다
  constructor(fern) {
    this.F = []; fern.traverse(m => { if (!m.isMesh) return; const mat = sway(m.material.clone(), 0.10); mat.side = T.DoubleSide; const I = new T.InstancedMesh(m.geometry, mat, 22); I.frustumCulled = false; I.castShadow = I.receiveShadow = true; I.count = 0; I.setColorAt(0, C.set(0xffffff)); scene.add(I); this.F.push(I); });
    this.leaf = new T.InstancedMesh(ivyGeo(), sway(new T.MeshStandardMaterial({ map: ivyTex(), alphaTest: 0.5, side: T.DoubleSide, roughness: 0.42, envMapIntensity: 0.9 }), 0.02), 900); this.leaf.frustumCulled = false; this.leaf.castShadow = true; this.leaf.count = 0; this.leaf.setColorAt(0, C.set(0xffffff)); scene.add(this.leaf);
    this.wall = new T.Mesh(new T.PlaneGeometry(1, 1, 33, 26), new T.ShadowMaterial({ color: 0x1c130b, opacity: 0.42, depthWrite: false })); this.wall.material.onBeforeCompile = s => { back(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvWq=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq;').replace('#include <tonemapping_fragment>', 'gl_FragColor.a*=smoothstep(.02,.30,vWq.y);\n#include <tonemapping_fragment>'); softShadow(s, 'vWq'); s.fragmentShader = s.fragmentShader.replace('mix(.55,3.2,smoothstep(.05,2.5,pn_))', '1.15'); }; this.wall.receiveShadow = true; this.wall.frustumCulled = false; this.wall.renderOrder = -5; this.wall.visible = false; scene.add(this.wall);
    this.stemM = new T.MeshStandardMaterial({ color: 0x2a2316, roughness: 0.95 }); this.stemM.onBeforeCompile = back; this.stemM.customProgramCacheKey = () => 'portalstem'; this.stem = []; this.seed = new T.Mesh(new T.PlaneGeometry(0.001, 0.001), this.stemM); this.seed.visible = false; this.seed.castShadow = true; this.seed.frustumCulled = false; scene.add(this.seed);
    this.U = { t: TW, a: { value: 0 }, c: { value: new T.Color(1, 0.93, 0.70) } }; const sg = new T.PlaneGeometry(1, 1).translate(0, -0.5, 0), sh = new T.ShaderMaterial({ uniforms: this.U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, vertexShader: 'varying vec2 q; varying float h; void main(){ q=uv; h=modelMatrix[3].x*7.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: SH });
    this.ray = [0, 1, 2, 3].map(() => { const m = new T.Mesh(sg, sh); m.visible = false; m.renderOrder = 3; scene.add(m); return m; }); this.key = ''; this.k = -1; this.L = []; this.show(false); nearSkip.list = () => [this.wall, ...this.F, this.leaf, ...this.stem];
  }
  all() { return [this.wall, ...this.F, this.leaf, ...this.stem, ...this.ray, this.seed]; }
  show(v) { [this.wall, ...this.F, this.leaf, ...this.stem, ...this.ray].forEach(m => m.visible = v); }
  sow() { // 자리와 모양을 정한다. 자랄 때는 grow가 크기만 바꾼다
    let r = 77; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, half = power.lv > 1 ? 0.5 : 1; this.L = [[], [], []]; this.stem.forEach(m => { scene.remove(m); m.geometry.dispose(); }); this.stem = []; const tubes = [];
    for (const b of [0, 1]) {
      const s = b ? -1 : 1; // 벽 가운데 쪽
      const n = Math.round(13 * half); for (let i = 0; i < n; i++) { const y = 0.10 + (i + R() * 0.8) / n * 0.98, o = at(b, y, 0.004 + (R() - 0.5) * 0.03, 0.03 + R() * 0.05, V3()); if (!o.on) { R(); R(); R(); R(); continue; } const low = 1 - sm(0.3, 0.75, y); N.set(s * (0.25 + R() * 0.5) * (R() < 0.3 ? -1 : 1), 0.18 + low * 0.55 + (R() - 0.5) * 0.7, 0.75).normalize(); this.L[i % 2].push({ p: o, q: new T.Quaternion().setFromUnitVectors(UP, N).multiply(Q2.setFromAxisAngle(UP, R() * 6.28)).clone(), s: (0.46 + R() * 0.34) * -o.z / 3.2, d: 0.15 + R() * 0.5, c: 0.72 + R() * 0.38 }); }
      for (let j = 0; j < 5; j++) { // 벽을 타고 뻗는 덩굴
        const y0 = 0.02 + R() * 0.25, y1 = 0.62 + R() * 0.45, out = -0.012 - Math.pow(j / 4, 1.5) * 0.070, ph = R() * 6.28, pts = []; for (let i = 0; i <= 26; i++) { const u = i / 26, y = y0 + (y1 - y0) * u, w = out * (0.35 + 0.65 * Math.sin(u * 3.0 + 0.1)) + 0.018 * Math.sin(u * 11 + ph) + 0.008 * Math.sin(u * 27 + ph * 2), o = at(b, y, w, 0.02 + 0.012 * Math.sin(u * 19 + ph), V3()); if (o.on) pts.push(o.clone()); } if (pts.length < 6) continue;
        const cv = new T.CatmullRomCurve3(pts), g = new T.TubeGeometry(cv, 60, (0.0066 + R() * 0.0054) * -pts[0].z / 3.2, 6); tubes.push(g);
        const c = Math.round((86 - j * 8) * half); for (let i = 0; i < c; i++) { const u = (i + R()) / c, o = cv.getPoint(u), t = cv.getTangent(u); N.set((R() - 0.5) * 0.9, (R() - 0.5) * 0.7 + 0.25, 1).normalize(); Q.setFromUnitVectors(UP, N); Q2.setFromAxisAngle(UP, Math.atan2(t.x, -t.y) + (R() < 0.5 ? -1 : 1) * (0.7 + R() * 0.9)); o.x += (R() - 0.5) * 0.05; o.y += (R() - 0.5) * 0.05; o.z += 0.012 + R() * 0.045; this.L[2].push({ p: o, q: Q.clone().multiply(Q2), s: (0.024 + Math.pow(R(), 1.7) * 0.050) * -o.z / 3.2, d: 0.1 + u * 0.55, c: 0.7 + R() * 0.5, h: R() }); }
      }
    }
    if (tubes.length) { const g = vines(tubes), m = new T.Mesh(g, this.stemM); m.frustumCulled = false; m.castShadow = true; m.userData.n = g.index.count; scene.add(m); this.stem.push(m); }
    for (const b of [0, 1]) for (let i = 0; i < (half < 1 ? 2 : 4); i++) { const v = water.W.view.value, K = water.W.uK.value, kz = K.z > 0.5 ? K.z : 3.4, z1 = -at(b, 0.2, 0.02, 0.15, P).z, z0 = kz - 0.45, z = z0 + Math.max(z1 - z0, 0.3) * (i + R() * 0.6) / (half < 1 ? 2 : 4), D = z * Math.cos(v.z) + v.w * Math.sin(v.z), x = (b ? 1 : -1) * D * v.x * v.y * (Math.min(Math.min(1.2 / v.y - 0.02, 0.93) + 0.13 * sm(0, 1.7, kz - z), 0.95) + 0.02 + R() * 0.10); N.set((b ? -1 : 1) * (0.25 + R() * 0.4), 1, 0.35 + R() * 0.4).normalize(); this.L[i % 2].push({ p: V3(x, 0.02 + R() * 0.03, -z), q: new T.Quaternion().setFromUnitVectors(UP, N).multiply(Q2.setFromAxisAngle(UP, R() * 6.28)).clone(), s: (0.40 + R() * 0.24) * z / 3.9, d: 0.30 + R() * 0.4, c: 0.8 + R() * 0.4 }); }
    { const p = this.wall.geometry.attributes.position; for (let j = 0; j <= 26; j++) for (let i = 0; i <= 33; i++) { const b = i > 16 ? 1 : 0, u = b ? (33 - i) / 16 : i / 16; at(b, 1.06 - j / 26 * 1.06, 0.03 - 0.36 * u, 0.006, P); p.setXYZ(j * 34 + i, P.x, Math.max(0, P.y), P.z); } p.needsUpdate = true; this.wall.geometry.computeVertexNormals(); } // 벽을 따라 놓은 그림자받이: 왼쪽 구멍 둘레에서 벽 가운데를 지나 오른쪽까지
    this.k = -1;
  }
  grow(k) { // k: 0 닫힘 ~ 1 다 자람
    const F = [...this.F, this.leaf]; this.L.forEach((L, j) => { const I = F[j]; if (!I) return; let c = 0; for (const e of L) { if (c >= I.instanceMatrix.count) break; const u = clamp((k * 1.35 - e.d) / 0.55, 0, 1), s = e.s * (1 - Math.pow(1 - u, 3)) * (1 + 0.12 * Math.sin(u * 3.14)); if (s < 1e-3) continue; I.setMatrixAt(c, M.compose(e.p, e.q, S.setScalar(s))); e.h === undefined ? C.setRGB(e.c * 0.62, e.c * 0.70, e.c * 0.50) : C.setHSL(0.245 + e.h * 0.06, 0.40 + e.h * 0.1, 0.055 + e.c * e.c * 0.085); I.setColorAt(c, C); c++; } I.count = c; I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; });
    this.stem.forEach(m => m.geometry.setDrawRange(0, Math.floor(m.userData.n * clamp(k * 1.2, 0, 1) / 30) * 30));
    this.ray.forEach((m, i) => { const b = i % 2, o = at(b, 1.0, i < 2 ? 0.05 : 0.16, 0.5 + i * 0.12, P), s = b ? -1 : 1; m.position.set(o.x, o.y + 0.35, o.z); m.rotation.set(0, 0, s * (0.52 + (i > 1 ? 0.16 : 0))); m.scale.set((i < 2 ? 0.62 : 0.9) * -o.z / 3.2, 3.2 * -o.z / 3.2, 1); });
  }
  keyOf() { const W = water.W, F = W.uFar.value, z = W.uK.value.z; return [...W.view.value.toArray().map(x => x * 40), z * 5, ...[1, 3, 5, 18, 20, 22].map(i => z > 0.5 ? Math.min(F[i], 7) * 2 : 0), power.lv > 1 ? 9 : 0]; }
  moved() { return !this.key || this.keyOf().some((x, i) => Math.abs(x - this.key[i]) > 0.95); } // 반올림 경계에서 흔들릴 때마다 다시 심지 않게, 심은 때와 견주어 한 칸 가까이 달라졌을 때만
  update(dt, k, on, pre) { // k: 구멍이 열린 정도, pre: 열리기 전에 미리 심어 둘 때
    TW.value += dt; const v = on && k > 0.01; if (v !== this.vis) { this.vis = v; this.show(v); } if (!v) { if (pre && this.moved()) { this.wait = (this.wait || 0) + dt; if (!this.key || this.wait > 1.2) { const first = !this.key; this.key = this.keyOf(); this.wait = 0; this.sow(); this.grow(0.5); this.show(false); if (first) warmUp.push(this.all()); } } else this.wait = 0; return; } /* 연습하는 동안 바닥 어림이 바뀌면 보이기 전에 다시 심어 둔다. 미리 그리기는 장면 전체를 한 번 더 그리므로 첫 번에만 */
    if (this.moved()) { this.wait = (this.wait || 0) + dt; if (!this.key || this.wait > 0.8) { this.key = this.keyOf(); this.wait = 0; this.sow(); this.show(true); } } else this.wait = 0;
    if (Math.abs(k - this.k) > 0.004 || (k === 1 && this.k !== 1)) { this.k = k; this.grow(k); }
    const l = clamp((light.lum ?? 0.4) * 2.2, 0.35, 1); this.U.a.value = power.lv > 1 ? 0 : 0.10 * sm(0.5, 1, k) * l; this.ray.forEach(m => m.visible = power.lv < 2);
  }
}
