// 발자국: 달 먼지·바닷모래·마른 흙에 디딘 자리가 남는다. 아래 사진의 색에 곱하기만 해서 흙의 결이 그대로 비친다
import { T, V3, scene, space, water, light, power, body, drop } from './ar.js';
const N = 56, W = 64, H = 128;
// 높낮이 그림: 0.5가 땅, 낮으면 눌린 자리, 높으면 둘레로 밀려 올라온 흙. kind 0 우주화(가로 골), 1 맨발·양말(뒤꿈치와 앞꿈치가 깊다)
function sole(kind) {
  const D = new Float32Array(W * H), o = new Uint8Array(W * H * 4), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (i + 0.5) / W * 2 - 1, y = (j + 0.5) / H * 2 - 1, cx = 0.10 * Math.sin((y + 0.2) * 1.6), hw = y > 0.02 ? 0.50 * Math.sqrt(Math.max(0, 1 - ((y - 0.26) / 0.56) ** 2)) : Math.max(0.33 * Math.sqrt(Math.max(0, 1 - ((y + 0.50) / 0.32) ** 2)), y > -0.62 && y < 0.1 ? 0.27 + 0.10 * sm(-0.3, 0.1, y) : 0), e = hw > 0.02 ? (Math.abs(x - cx) - hw) : 1, w = 0.018 * Math.sin(x * 19 + y * 7) + 0.014 * Math.sin(y * 31 + x * 11), inn = sm(0.06, -0.10, e + w), rim = hw > 0.02 ? Math.exp(-((((e + w) - 0.11) / 0.085) ** 2)) : 0;
    let d = kind ? 0.55 + 0.45 * Math.max(Math.exp(-(((y - 0.30) / 0.26) ** 2)), Math.exp(-(((y + 0.52) / 0.20) ** 2))) : 0.80 + 0.20 * (Math.sin(y * 34) > 0 ? 1 : -1) * sm(0.02, -0.12, e); D[j * W + i] = 0.5 - 0.40 * inn * d + 0.17 * rim; o[(j * W + i) * 4 + 3] = 255 * Math.min(1, inn + rim * 1.2);
  }
  for (let i = 0; i < W * H; i++) { o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = 255 * D[i]; } const t = new T.DataTexture(o, W, H, T.RGBAFormat); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const KIND = { moon: { t: 0, k: 0.62, dk: 0.40 }, sea: { t: 1, k: 0.42, dk: 0.22 }, animal: { t: 1, k: 0.24, dk: 0.13 } }, M4 = new T.Matrix4(), Q4 = new T.Quaternion(), UP = V3(0, 1, 0), P0 = V3(), S0 = V3();
export class Prints {
  constructor() {
    this.T = [sole(0), sole(1)]; this.U = { map: { value: this.T[0] }, L: { value: V3(1, 0, 0) }, k: { value: new T.Vector2(1, 0.3) }, me: { value: new T.Vector2(99, 99) } }; this.a = new T.InstancedBufferAttribute(new Float32Array(N), 1); this.a.setUsage(T.DynamicDrawUsage);
    const g = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); g.setAttribute('al', this.a);
    this.m = new T.InstancedMesh(g, new T.ShaderMaterial({ uniforms: this.U, transparent: true, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.DstColorFactor, blendDst: T.SrcColorFactor,
      vertexShader: 'attribute float al; uniform vec2 me; varying vec2 q; varying vec4 r; varying float o; void main(){ q=uv; mat4 m=modelMatrix*instanceMatrix; o=al*smoothstep(.42,.75,length(m[3].xz-me)); r=vec4(normalize(m[0].xz),normalize(m[2].xz)); gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.); }',
      fragmentShader: 'varying vec2 q; varying vec4 r; varying float o; uniform sampler2D map; uniform vec3 L; uniform vec2 k; void main(){ vec4 t=texture2D(map,q); if(t.a*o<.01) discard; vec2 e=vec2(1./64.,1./128.); float gx=texture2D(map,q+vec2(e.x,0.)).r-texture2D(map,q-vec2(e.x,0.)).r, gy=texture2D(map,q+vec2(0.,e.y)).r-texture2D(map,q-vec2(0.,e.y)).r; vec2 w=r.xy*gx-r.zw*gy; float s=1.-dot(w,normalize(L.xz+1e-4))*k.x*3.2*(1.2-min(L.y,1.)*.5), d=clamp((.5-t.r)*2.4,0.,1.); float f=clamp(s,.42,1.55)*(1.-k.y*d); gl_FragColor=vec4(vec3(mix(1.,f,o)*.5),1.); }' }), N);
    this.m.frustumCulled = false; this.m.renderOrder = -4.8; this.m.visible = false; scene.add(this.m); this.n = 0; this.w = ''; this.F = [0, 1].map(() => ({ p: V3(99, 0, 0), t: 0, x: V3(99, 0, 0) })); this.G = new Map(); this.age = new Float32Array(N).fill(1e9);
  }
  clear() { this.a.array.fill(0); this.a.needsUpdate = true; this.n = 0; this.F.forEach(f => f.p.set(99, 0, 0)); this.G.clear(); this.last = []; }
  put(x, z, yaw, len = 0.27, wide = 0.115) { const i = this.n++ % N; P0.set(x, 0.0045 + drop(-z), z); this.m.setMatrixAt(i, M4.compose(P0, Q4.setFromAxisAngle(UP, yaw), S0.set(wide, 1, len))); this.m.instanceMatrix.needsUpdate = true; this.a.array[i] = 1; this.a.needsUpdate = true; for (let j = 1; j < 12; j++) { const q = (this.n - 1 - N + 12 - j + N * 4) % N; if (this.n > N - 12) this.a.array[q] = Math.min(this.a.array[q], 1 - j / 12); } }
  free(x, z) { for (const q of this.last ||= []) if (Math.hypot(q[0] - x, (q[1] - z) * 0.7) < 0.17) return false; this.last.push([x, z]); if (this.last.length > 14) this.last.shift(); return true; } // 같은 자리에 겹쳐 찍지 않는다
  // P: 몸 관절 33개(발뒤꿈치 29·30, 발끝 31·32), walkers: 발자국을 남기며 걷는 것들
  step(dt, world, P, walkers = []) {
    const K = KIND[world], on = !!K && (space.on || water.on) && power.lv < 3; if (world !== this.w) { this.w = world; this.clear(); if (K) this.U.map.value = this.T[K.t]; } this.m.visible = on; if (!on) return; this.U.L.value.copy(light.dir); this.U.k.value.set(K.k, K.dk); if (body.have) this.U.me.value.set(body.x, -body.z); else this.U.me.value.set(99, 99);
    if (P && body.have) for (let i = 0; i < 2; i++) { const f = this.F[i], h = P[29 + i], t = P[31 + i], y = Math.min(h.y, t.y), x = (h.x + t.x) / 2, z = (h.z + t.z) / 2, sp = Math.hypot(x - f.x.x, z - f.x.z) / Math.max(dt, 1e-3); f.x.set(x, y, z); if (y < 0.085 && sp < 0.5) f.t += dt; else f.t = 0; if (f.t > 0.10 && this.free(x, z)) { f.p.set(x, 0, z); let a = Math.atan2(t.x - h.x, t.z - h.z); if (Math.hypot(t.x - h.x, t.z - h.z) < 0.05) a = (i ? 1 : -1) * 0.18; this.put(x, z, a + Math.PI); } }
    for (const [o, step, wide, len, w] of walkers) { if (!o?.root?.visible) continue; const p = o.root.position; if (p.y > 0.05 + drop(-p.z)) continue; let g = this.G.get(o); if (!g) this.G.set(o, g = { p: p.clone(), s: 1 }); if (Math.hypot(p.x - g.p.x, p.z - g.p.z) > step) { g.p.copy(p); g.s = -g.s; const c = Math.cos(o.yaw), s = Math.sin(o.yaw); this.put(p.x + c * wide * g.s, p.z - s * wide * g.s, o.yaw + Math.PI, len, w); } }
  }
}
