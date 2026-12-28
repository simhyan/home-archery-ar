// 사람의 몸 덩어리: 영상에서 찾은 관절에 팔다리·몸통·머리를 끼워 맞춘 보이지 않는 몸.
// 하는 일 셋: ① 바뀐 세계의 땅과 물건에 두께 있는 그림자를 드리운다 ② 발이 닿는 자리에 그늘을 만든다(look.js의 Contact가 읽는다)
//            ③ 몸의 어느 쪽이 해를 보는지(면의 방향)를 작은 그림에 담아, manedge.js가 사람에게 그 세계의 빛을 입히게 한다
// 거실이 그대로 보이는 공룡 월드에서는 사람의 빛은 그대로 두고, 숲에서 드는 해가 만드는 그림자와 발밑 그늘만 더한다. 몸 좌표는 기기 안에서만 쓰고 저장하거나 보내지 않는다.
import { T, V3, scene, renderer, camera, body, pair, cal, power, standing, space, light, glow } from './ar.js';
import { edgeUniforms } from './manedge.js?v=23';

const RAD = 8, TR = 14; // 팔다리 둘레, 몸통 둘레의 점 수
// 팔다리: [시작 관절, 끝 관절, 시작 굵기, 끝 굵기](어른 키 1.7m의 m). 뒤에서 몸통 길이에 맞춰 늘이고 줄인다
const LIMB = [[11, 13, .056, .043], [12, 14, .056, .043], [13, 15, .043, .029], [14, 16, .043, .029], [23, 25, .086, .056], [24, 26, .086, .056], [25, 27, .057, .038], [26, 28, .057, .038]];
const HAND = [[15, 19], [16, 20]], FOOT = [[29, 31, 27], [30, 32, 28]], FEET = [27, 28, 29, 30, 31, 32], SOLE = [.082, .082, .038, .038, .032, .032]; // 발목·뒤꿈치·발끝이 바닥에서 떨어진 높이(m). 신발 굵기와 같아 신발 바닥이 땅에 닿는다
const CAPS = LIMB.length + HAND.length + FOOT.length + 1; // 마지막은 목
const CR = 6, VC = CAPS * CR * RAD, TS = 8, VT = TS * TR, HR = 7, HS = 10, VH = HR * HS, VN = VC + VT + VH;

class Shell { // 한 사람의 몸
  constructor() {
    const g = this.geo = new T.BufferGeometry(), I = []; this.pos = new Float32Array(VN * 3); this.nor = new Float32Array(VN * 3);
    const grid = (o, rows, cols) => { for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols; c++) { const a = o + r * cols + c, b = o + r * cols + (c + 1) % cols, d = a + cols, e = b + cols; I.push(a, d, b, b, d, e); } };
    for (let i = 0; i < CAPS; i++) grid(i * CR * RAD, CR, RAD); grid(VC, TS, TR); grid(VC + VT, HR, HS);
    g.setIndex(I); g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(this.nor, 3).setUsage(T.DynamicDrawUsage));
    /* 그림자만 지는 몸: 점의 자리만 따로 둔다. 면 방향도 물려 두어야 같은 셰이더를 쓴다(없으면 새로 번역한다) */
    this.sg = new T.BufferGeometry(); this.sp = new Float32Array(VN * 3); this.sk = this.sl = this.lift = 0; this.sg.setIndex(g.index); this.sg.setAttribute('position', new T.BufferAttribute(this.sp, 3).setUsage(T.DynamicDrawUsage)); this.sg.setAttribute('normal', g.attributes.normal);
    this.hc = V3(); this.up = V3(0, 1, 0); this.P = Array.from({ length: 33 }, () => V3()); this.dz = new Float32Array(33); this.fe = new Float32Array(6); this.seen = null;
  }
  // L: 영상 좌표 33개, Z: 몸이 선 면까지의 거리, wz: 앞뒤로 튀어나온 만큼(m, 카메라에서 멀어지는 쪽이 +)
  fit(L, Z, wz) {
    if (this.seen === L) return; this.seen = L; if (!this.hot) this.cz = null; const P = this.P, hip = wz ? (wz[23] + wz[24]) / 2 : 0;
    for (let i = 0; i < 33; i++) { const d = wz ? Math.max(-.42, Math.min(.42, (wz[i] - hip) * .7)) : 0; this.dz[i] += (d - this.dz[i]) * (this.hot ? .45 : 1); standing(L[i].x, L[i].y, Z + this.dz[i], P[i]); } this.plant(L, Z); this.hot = true;
    const ms = a1.copy(P[11]).add(P[12]).multiplyScalar(.5), mh = a2.copy(P[23]).add(P[24]).multiplyScalar(.5), T_ = Math.max(.12, ms.distanceTo(mh)), k = Math.min(1.35, Math.max(.45, T_ / .5)); this.k = k;
    let o = 0; for (const [a, b, ra, rb] of LIMB) o = this.cap(o, P[a], P[b], ra * k, rb * k);
    for (const [w, f] of HAND) { b1.copy(P[f]).sub(P[w]).multiplyScalar(1.5).add(P[w]); o = this.cap(o, P[w], b1, .031 * k, .036 * k); }
    for (const [h, t, an] of FOOT) { b1.copy(P[h]); b2.copy(P[t]).sub(b1); b2.multiplyScalar(1 + Math.min(.45, .075 * k / Math.max(.02, b2.length()))).add(b1); b2.y = P[t].y; o = this.cap(o, b1, b2, .040 * k, .036 * k); }
    // 머리: 두 귀와 코로 가운데를 잡는다
    const ear = b1.copy(P[7]).add(P[8]).multiplyScalar(.5), up = b2.copy(ms).sub(mh).normalize(), hc = b3.copy(ear).lerp(P[0], .25).addScaledVector(up, .022 * k); this.hc.copy(hc); this.up.copy(up); b4.copy(ms).addScaledVector(up, .02 * k); o = this.cap(o, b4, b5.copy(hc).addScaledVector(up, -.05 * k), .058 * k, .052 * k);
    // 몸통: 어깨에서 엉덩이까지 여덟 고리. 옆 너비는 어깨·골반에서, 앞뒤 두께는 몸통 길이에서
    const sx = b5.copy(P[12]).sub(P[11]), hx = b6.copy(P[24]).sub(P[23]), sw = Math.max(sx.length() * .5, .13 * k), hw = Math.max(hx.length() * .5, .09 * k); if (sx.lengthSq() < 1e-6) sx.set(1, 0, 0); if (hx.lengthSq() < 1e-6) hx.set(1, 0, 0); sx.normalize(); hx.normalize();
    for (let r = 0; r < TS; r++) { const [t, w, d, m] = RING[r]; c1.copy(ms).lerp(mh, t).addScaledVector(up, m * k); s1.copy(sx).lerp(hx, t).normalize(); f1.crossVectors(s1, up).normalize(); const W_ = (sw * (1 - t) + hw * t) * w + .035 * k * (t > .02 && t < 1.05 ? 1 : 0), D = d * k; for (let c = 0; c < TR; c++, o++) { const a = c / TR * 6.2832, x = Math.cos(a), y = Math.sin(a); this.put(o, c1.x + s1.x * x * W_ + f1.x * y * D, c1.y + s1.y * x * W_ + f1.y * y * D, c1.z + s1.z * x * W_ + f1.z * y * D, s1.x * x / W_ + f1.x * y / D + up.x * NUP[r] * 6, s1.y * x / W_ + f1.y * y / D + up.y * NUP[r] * 6, s1.z * x / W_ + f1.z * y / D + up.z * NUP[r] * 6); } }
    { s1.copy(P[8]).sub(P[7]); if (s1.lengthSq() < .0025 * k * k) s1.copy(sx); s1.normalize(); f1.crossVectors(s1, up).normalize(); const X = .080 * k, Y = .122 * k, Zr = .100 * k; for (let r = 0; r < HR; r++) { const v = (r / (HR - 1) - .5) * Math.PI * .98, cy = Math.sin(v), cr = Math.cos(v); for (let c = 0; c < HS; c++, o++) { const a = c / HS * 6.2832, x = Math.cos(a) * cr, z = Math.sin(a) * cr; this.put(o, hc.x + s1.x * x * X + up.x * cy * Y + f1.x * z * Zr, hc.y + s1.y * x * X + up.y * cy * Y + f1.y * z * Zr, hc.z + s1.z * x * X + up.z * cy * Y + f1.z * z * Zr, s1.x * x / X + up.x * cy / Y + f1.x * z / Zr, s1.y * x / X + up.y * cy / Y + f1.y * z / Zr, s1.z * x / X + up.z * cy / Y + f1.z * z / Zr); } } }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true; this.cast();
  }
  // 그림자용 몸: 해가 바로 옆에서 들면 두 팔과 몸통의 그림자가 한 줄로 겹쳐 막대가 된다. 발은 그대로 두고 무릎 위만 틀어(sk) 팔이 드러나게 하고, 앞뒤로 기울여(sl) 배경 사진의 바위 그림자처럼 옆으로 곧게 눕힌다
  cast() {
    const p = this.pos, q = this.sp, k = this.k, s = this.sk, l = this.sl, x0 = (this.P[23].x + this.P[24].x) / 2; q.set(p);
    if (s) { const P = this.P, D = P[29].z - P[30].z, u = Math.min(1, Math.max(0, (Math.abs(D) - .04) / .10)), m = .5 + .5 * Math.sign(D) * u * u * (3 - 2 * u), T_ = P[29].z * m + P[30].z * (1 - m), C = this.cz || [0, 0, 0], y0 = .045 * k; let py = y0; const Y = [27, 25, 23].map((j, n) => { const d = Math.max(-.45, Math.min(.45, T_ - (n ? (P[j].z + P[j + 1].z) / 2 : P[27].z * m + P[28].z * (1 - m)))); C[n] += (d - C[n]) * (this.cz ? .3 : 1); return py = Math.max(py + .05, (P[j].y + P[j + 1].y) / 2); }); this.cz = C; const lf = Math.min(1, this.lift / .05) * .8, fy = Y[0] + .07 * k;
      for (let i = 0; i < p.length; i += 3) { const y = p[i + 1], a = Math.min(1, Math.max(0, (y - .35 * k) / (.6 * k))), d = y <= y0 ? 0 : y < Y[0] ? C[0] * (y - y0) / (Y[0] - y0) : y < Y[1] ? C[0] + (C[1] - C[0]) * (y - Y[0]) / (Y[1] - Y[0]) : y < Y[2] ? C[1] + (C[2] - C[1]) * (y - Y[1]) / (Y[2] - Y[1]) : C[2]; if (lf > 0 && y < fy) q[i + 2] -= (p[i + 2] - T_) * lf; q[i + 2] += d + y * l + (p[i] - x0) * s * a * a * (3 - 2 * a); } }
    for (let c = (LIMB.length + HAND.length) * CR, e = c + FOOT.length * CR; c < e; c++) { const o = c * RAD * 3; let x = 0, z = 0; for (let i = 0; i < RAD; i++) { x += q[o + i * 3] / RAD; z += q[o + i * 3 + 2] / RAD; } for (let i = 0; i < RAD; i++) { q[o + i * 3] = x + (q[o + i * 3] - x) * .62; q[o + i * 3 + 2] = z + (q[o + i * 3 + 2] - z) * .62; } }
    this.sg.attributes.position.needsUpdate = true;
  }
  // 발: 화면에 보이는 자리에서 땅까지 이어 앞뒤를 정한다. 관절의 앞뒤 어림값은 몇 cm씩 흔들려서, 그대로 쓰면 발이 땅에서 떠 그늘이 끊긴다.
  // 두 발이 함께 솟으면(뛰기) 그만큼 띄우고, 한 발만 높이 들면 땅에 붙이지 않는다
  plant(L, Z) {
    let J = body.jump; if (this.peer) { const y = (standing(L[23].x, L[23].y, Z, g1).y + standing(L[24].x, L[24].y, Z, g2).y) / 2; if (!this.hot || Math.abs(y - this.hb) > .6) this.hb = y; this.hb += (y - this.hb) * (y > this.hb ? .03 : .12); J = y - this.hb; } /* 친구의 뛰기는 친구 엉덩이로 잰다 */
    const P = this.P, H = cal.h, k = this.k || 1, low = Math.min(standing(L[31].x, L[31].y, Z, g1).y, standing(L[32].x, L[32].y, Z, g2).y), lift = Math.max(0, Math.min(J - .04, low - .03)); this.lift = lift;
    for (let j = 0; j < 6; j++) {
      const i = FEET[j], y = lift + SOLE[j] * k; standing(L[i].x, L[i].y, Z, g1); if (g1.y > H - .15) continue;
      const e = Z * ((H - y) / (H - g1.y) - 1), a = Math.min(1, Math.max(0, (Math.abs(e) - .28) / .32)), w = 1 - a * a * (3 - 2 * a); // 땅에 닿으려면 옮겨야 할 앞뒤 거리. 28cm까지는 그대로, 60cm가 넘으면 든 발로 본다
      this.fe[j] += (e * w - this.fe[j]) * (this.hot ? .5 : 1); const t = 1 + this.fe[j] / Z; P[i].set(g1.x * t, H + (g1.y - H) * t, -Z * t);
    }
  }
  put(o, x, y, z, a, b, c) { const n = 1 / Math.max(1e-6, Math.hypot(a, b, c)), i = o * 3, p = this.pos, q = this.nor; p[i] = x; p[i + 1] = y; p[i + 2] = z; q[i] = a * n; q[i + 1] = b * n; q[i + 2] = c * n; }
  cap(o, A, B, ra, rb) { // 끝이 둥근 막대
    d1.copy(B).sub(A); const l = d1.length(); if (l < 1e-4) d1.set(0, 1, 0); else d1.divideScalar(l); u1.set(0, 0, 1); if (Math.abs(d1.z) > .9) u1.set(1, 0, 0); u1.addScaledVector(d1, -u1.dot(d1)).normalize(); v1.crossVectors(d1, u1);
    for (let r = 0; r < CR; r++) { const [e, h, w] = CAPR[r], R = e ? rb : ra, C = e ? B : A; for (let c = 0; c < RAD; c++, o++) { const a = c / RAD * 6.2832, x = Math.cos(a) * w, y = Math.sin(a) * w, nx = u1.x * x + v1.x * y + d1.x * h, ny = u1.y * x + v1.y * y + d1.y * h, nz = u1.z * x + v1.z * y + d1.z * h; this.put(o, C.x + nx * R, C.y + ny * R, C.z + nz * R, nx, ny, nz); } } return o;
  }
}
const g1 = V3(), g2 = V3(), a1 = V3(), a2 = V3(), b1 = V3(), b2 = V3(), b3 = V3(), b4 = V3(), b5 = V3(), b6 = V3(), c1 = V3(), s1 = V3(), f1 = V3(), d1 = V3(), u1 = V3(), v1 = V3();
const CAPR = [[0, -.99, .14], [0, -.62, .785], [0, 0, 1], [1, 0, 1], [1, .62, .785], [1, .99, .14]]; // 막대의 고리: [끝쪽인지, 축 방향, 둘레 방향]
const RING = [[0, .42, .055, .055], [0, .88, .082, .030], [.10, .98, .108, 0], [.32, .90, .122, 0], [.58, .92, .108, 0], [.82, 1.10, .112, 0], [1.02, 1.12, .116, 0], [1.16, .55, .085, 0]], NUP = [.9, .45, .12, 0, 0, 0, -.2, -1]; // 몸통 고리: [어깨0~엉덩이1, 너비, 두께, 위로]

const inv = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide }), NM = new T.ShaderMaterial({ vertexShader: 'varying vec3 n; void main(){ n=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 n; void main(){ gl_FragColor=vec4(normalize(n)*.5+.5,1.); }', toneMapped: false, side: T.DoubleSide });
export class ManBody {
  constructor() {
    this.S = [new Shell(), new Shell()]; this.S[1].peer = true; this.M = this.S.map(s => { const m = new T.Mesh(s.sg, inv); m.castShadow = true; m.frustumCulled = false; m.visible = false; m.renderOrder = -9; scene.add(m); return m; });
    this.ns = new T.Scene(); this.N = this.S.map(s => { const m = new T.Mesh(s.geo, NM); m.frustumCulled = false; this.ns.add(m); return m; }); this.rt = null; this.last = null;
  }
  mk() { this.rt ||= new T.WebGLRenderTarget(192, 108, { stencilBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, type: T.UnsignedByteType }); }
  warm() { this.mk(); const r = renderer, old = r.getRenderTarget(); r.setRenderTarget(this.rt); const p = r.compileAsync(this.ns, camera).catch(() => 0); r.setRenderTarget(old); return p; } /* 공룡 월드에서는 맞힌 순간에 처음 쓰이므로 첫 화면에서 미리 번역해 둔다 */
  // on: 바뀐 세계인지(그림자와 빛을 입힐지)
  step(on, relit = true, now = performance.now()) {
    const a = on && body.have && body.lm, b = a && pair.on && pair.lm && now - pair.seen < 1500; for (const s of this.S) { s.sk = space.moon ? .6 : 0; s.sl = space.moon ? light.dir.z / Math.max(.3, light.dir.y) : 0; } if (a) this.S[0].fit(body.lm, body.z, body.wz); else this.S[0].hot = false; if (b) this.S[1].fit(pair.lm, body.z, null); else this.S[1].hot = false;
    this.M[0].visible = this.N[0].visible = !!a; this.M[1].visible = this.N[1].visible = !!b;
    for (let i = 0; i < 2; i++) { const e = edgeUniforms.eF.value[i]; if (!(i ? b : a)) { e.x = -9; continue; } const s = this.S[i]; f0.copy(s.hc).project(camera); f2.copy(s.hc).addScaledVector(s.up, .15 * s.k).project(camera); e.set(f0.x * .5 + .5, f0.y * .5 + .5, Math.max(.02, Math.hypot((f2.x - f0.x) * camera.aspect, f2.y - f0.y) * .5)); }
    for (let i = 0; i < 4; i++) { const e = edgeUniforms.eB.value[i], s = this.S[i >> 1]; e.w = 0; if (!relit || !(i > 1 ? b : a)) continue; const t = s.P[31 + i % 2], up_ = t.y - SOLE[4] * (s.k || 1); f0.copy(t).lerp(s.P[29 + i % 2], .25); f0.y -= .03 * s.k; f2.copy(f0); f2.y += .15 * s.k; f0.project(camera); f2.project(camera); e.set(f0.x * .5 + .5, f0.y * .5 + .5, Math.max(.012, Math.abs(f2.y - f0.y) * .5), Math.max(0, 1 - Math.max(0, up_ - .02) / .10)); }
    if (!a || !(relit || glow.k > 0) || power.lv > 2) { edgeUniforms.hN.value = 0; edgeUniforms.nB.value = null; edgeUniforms.nK.value = 0; this.last = null; return; }
    this.mk();
    if (this.last !== body.lm) { this.last = body.lm; const r = renderer, old = r.getRenderTarget(), cc = r.getClearColor(keep), ca = r.getClearAlpha(), au = r.shadowMap.needsUpdate, n = camera.near, f = camera.far, l = camera.layers.mask; camera.near = .3; camera.far = 12; camera.updateProjectionMatrix(); camera.layers.set(0); r.shadowMap.needsUpdate = false; r.setClearColor(0, 0); r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(this.ns, camera); r.setRenderTarget(old); r.setClearColor(cc, ca); r.shadowMap.needsUpdate = au; camera.near = n; camera.far = f; camera.updateProjectionMatrix(); camera.layers.mask = l; }
    edgeUniforms.nB.value = this.rt.texture; edgeUniforms.nK.value = relit ? 1 : 0; edgeUniforms.hN.value = 1; /* 공룡 월드에서는 금빛이 도는 동안에만 방향 그림을 쓰고, 사람의 빛은 그대로 둔다 */
  }
}
const keep = new T.Color(), f0 = V3(), f2 = V3();
