// 숲버섯: 갓·주름살·자루를 곡선으로 빚어 만든다(받은 모형 없이 직접 만듦). 겉면 그림 shr_c·shr_n도 계산으로 그렸다.
import { T, V3 } from './ar.js';
const PI = Math.PI, AR = 44, TOP = 13, UND = 8, SA = 12, SR = 14;
const rand = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
let TX = null; const tex = () => TX ||= ['shr_c', 'shr_n'].map((f, i) => { const t = new T.TextureLoader().load(`a/tex/${f}.webp`); t.wrapS = T.RepeatWrapping; t.flipY = false; t.anisotropy = 8; t.colorSpace = i ? T.NoColorSpace : T.SRGBColorSpace; return t; });

// 한 포기의 모양: 키 1인 무리. n: 몇 송이
export function shroomGeo(seed, n = 5) {
  const R = rand(seed * 7919 + 13), P = [], N = [], UVs = [], I = []; for (let k = 0; k < 8; k++) R();
  const a = V3(), t = V3(), s = V3(), b = V3(), c = V3(), up = V3(0, 1, 0);
  // 격자를 더한다. f(i, j)는 [자리, u, v]
  const grid = (nx, ny, f) => {
    const o = P.length / 3, pos = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [p, uu, vv] = f(i, j); pos.push(p.clone()); P.push(p.x, p.y, p.z); UVs.push(uu, vv); }
    const w = nx + 1, nor = pos.map(() => V3()); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * w + i, A = q, B = q + 1, C = q + w, D = q + w + 1; for (const [x, y, z] of [[A, C, B], [B, C, D]]) { I.push(o + x, o + y, o + z); b.copy(pos[y]).sub(pos[x]).cross(c.copy(pos[z]).sub(pos[x])); nor[x].add(b); nor[y].add(b); nor[z].add(b); } }
    for (let j = 0; j <= ny; j++) { const x = nor[j * w], y = nor[j * w + nx]; x.add(y); y.copy(x); } return { nor, w, ny };
  };
  const push = G => G.nor.forEach(v => { v.normalize(); N.push(v.x, v.y, v.z); });
  for (let m = 0; m < n; m++) {
    const big = m === 0, h = big ? 1 : 0.34 + R() * 0.46, rc = (big ? 0.30 : 0.13 + h * 0.20) * (0.9 + R() * 0.25), an = m * 2.399 + R() * 0.8, off = big ? 0 : 0.05 + R() * 0.11, lean = (big ? 0.05 : 0.14 + R() * 0.26), bend = (R() - 0.5) * 0.12, yaw = R() * 6.28, bell = 0.62 + R() * 0.30, ph = [R() * 6.28, R() * 6.28, R() * 6.28, R() * 6.28], uo = R(), r0 = rc * (0.13 + R() * 0.035);
    const base = V3(Math.cos(an) * off, -0.03, Math.sin(an) * off), dir = V3(Math.cos(an) * lean, 0, Math.sin(an) * lean), hh = h - rc * bell * 0.55;
    const cv = u => a.set(base.x + dir.x * h * u * u + Math.cos(yaw) * bend * Math.sin(u * 3.1), base.y + hh * u, base.z + dir.z * h * u * u + Math.sin(yaw) * bend * Math.sin(u * 3.1));
    // 자루: 밑동이 도톰하고 위로 가늘어진다
    const st = grid(SA, SR, (i, j) => { const u = j / SR, p = cv(u).clone(); t.copy(cv(Math.min(1, u + 0.02))).sub(cv(Math.max(0, u - 0.02))).normalize(); s.crossVectors(t, V3(0, 0, 1)).normalize(); const q = c.crossVectors(t, s).clone(), th = i / SA * 2 * PI, r = r0 * (1 + 0.9 * Math.pow(1 - u, 5) + 0.12 * Math.sin(u * 7 + ph[0]) - 0.22 * u) * (1 + 0.07 * Math.sin(th * 3 + u * 5 + ph[1])); return [p.addScaledVector(s, Math.cos(th) * r).addScaledVector(q, Math.sin(th) * r), i / SA * 0.5 + uo, 0.995 - u * 0.265]; }); push(st);
    // 갓: 자루 끝의 방향으로 앉는다
    const top = cv(1).clone(); t.copy(cv(1)).sub(cv(0.9)).normalize().lerp(up, 0.35).normalize(); const Q = new T.Quaternion().setFromUnitVectors(up, t), hc = rc * bell, wav = (th, k) => ({ r: 1 + k * (0.045 * Math.sin(2 * th + ph[0]) + 0.030 * Math.sin(5 * th + ph[1]) + 0.012 * Math.sin(11 * th + ph[2])), y: k * rc * (0.065 * Math.sin(3 * th + ph[2]) + 0.035 * Math.sin(7 * th + ph[3])) });
    const cp = grid(AR, TOP, (i, j) => { const u = j / TOP, e = Math.pow(u, 0.86), th = i / AR * 2 * PI, k = e ** 3, w = wav(th, k), r = rc * Math.sin(e * PI * 0.53) * w.r, y = hc * (Math.cos(e * PI * 0.53) * 0.92 - 0.10 * e ** 6 + 0.10 * Math.exp(-e * e * 26)) + w.y; return [V3(Math.cos(th) * r, y, Math.sin(th) * r).applyQuaternion(Q).add(top), i / AR + uo, 0.004 + e * 0.452]; });
    const ud = grid(AR, UND, (i, j) => { const u = j / UND, th = i / AR * 2 * PI, k = (1 - u) ** 3, w = wav(th, k), R0 = rc * Math.sin(PI * 0.53), r = (R0 * w.r) * (1 - u) + r0 * 0.7 * u, y = hc * (Math.cos(PI * 0.53) * 0.92 - 0.10) + w.y + hc * 0.40 * Math.sin(u * PI * 0.5) - 0.006 * Math.sin(u * PI); return [V3(Math.cos(th) * r, y, Math.sin(th) * r).applyQuaternion(Q).add(top), i / AR + uo, 0.468 + u * 0.246]; });
    for (const v of cp.nor) if (v.lengthSq() < 1e-14) v.copy(t); push(cp); push(ud);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UVs, 2)); g.setIndex(I); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
// U.lv: 빛나는 만큼(평소 0.3쯤, 손대면 1.5), hue: 빛깔
export function shroomMat(U, hue) {
  const [map, nm] = tex(), m = new T.MeshStandardMaterial({ map, normalMap: nm, normalScale: new T.Vector2(0.9, 0.9), roughness: 0.46, envMapIntensity: 0.85, side: T.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.lv = U.lv; s.uniforms.mx = U.mx || { value: .42 }; s.uniforms.hu = { value: V3(...hue) };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float lv,mx; uniform vec3 hu;').replace('#include <color_fragment>', `#include <color_fragment>
      float cp_=step(vMapUv.y,.462), st_=step(.717,vMapUv.y), gi_=1.-cp_-st_; { float l_=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,l_*hu*1.55,cp_*mx+gi_*mx*.6); diffuseColor.rgb*=mix(1.,.55+.45*smoothstep(1.,.90,vMapUv.y),st_); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.82,max(st_,gi_));')
      .replace('#include <opaque_fragment>', `{ vec3 V=normalize(vViewPosition); float e_=1.-abs(dot(normal,V)); vec3 D=diffuseColor.rgb;
        #if NUM_DIR_LIGHTS > 0
          float bk=max(dot(-normal,directionalLights[0].direction)*.7+.3,0.), rim_=smoothstep(.20,.46,vMapUv.y)*cp_; outgoingLight+=(D*.55+hu*.10)*directionalLights[0].color*.3183*bk*(rim_*.9+gi_*1.15); // 햇빛이 얇은 갓을 뚫고 나온다
        #endif
        outgoingLight+=hu*D*lv*(gi_*2.2+cp_*(.30+.9*e_*e_)*smoothstep(.10,.44,vMapUv.y)+st_*.12); outgoingLight+=hu*max(lv-.7,0.)*(cp_*.35+gi_*.5); }
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'shroom'; return m;
}
