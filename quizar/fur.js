// 짧은 털: 살갗 위로 얇은 겹을 여러 장 띄우고 가닥 자리만 남긴다. 겹마다 가닥이 가늘어져 끝이 뾰족해진다
import * as T from './lib/three.module.js';
// m: 털을 입힐 Mesh, o: { n 겹, len 길이(모형 키에 대한 비율), den 가닥 촘촘함, tip 끝 밝기, root 뿌리 어둡기, bald(p) 글: 0이면 털 없음 }
export function fur(m, o = {}) {
  const n = o.n ?? 12, g = m.geometry; g.computeBoundingBox(); const s = g.boundingBox.getSize(new T.Vector3()), S = Math.max(s.x, s.y, s.z), L = S * (o.len ?? 0.022), D = (o.den ?? 95) / S, base = m.material, out = [];
  for (let i = 1; i <= n; i++) {
    const h = i / n, k = base.clone(), f = base.onBeforeCompile, key = base.customProgramCacheKey?.call(base) || ''; k.userData = { ...base.userData }; k.transparent = false; k.side = T.FrontSide; if (o.soft) { k.normalMap = null; k.aoMap = null; } // soft: 멀리 있는 작은 짐승은 살갗의 주름을 읽지 않고 무늬를 뭉근하게 본다
    k.onBeforeCompile = (x, R) => { f?.call(k, x, R); x.uniforms.fH = { value: h };
      x.vertexShader = x.vertexShader.replace('#include <common>', '#include <common>\nuniform float fH; varying vec3 vFp;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvFp=position; { vec3 dn_=normalize(vec3(${(o.lay ?? [0, -1, 0]).map(v => v.toFixed(3)).join()})); vec3 q_=normalize(normal+dn_*${(o.droop ?? 0.75).toFixed(2)}*fH); transformed+=q_*${L.toExponential(5)}*fH; }`);
      x.fragmentShader = x.fragmentShader.replace('#include <common>', `#include <common>\nuniform float fH; varying vec3 vFp; vec3 h3_(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }`).replace('#include <map_fragment>', `#include <map_fragment>
        ${o.soft ? `diffuseColor.rgb=diffuse*mix(textureLod(map,vMapUv,${o.soft.toFixed(1)}).rgb,textureLod(map,vMapUv,${(o.soft + 1).toFixed(1)}).rgb,.5);` : ''}
        { vec3 q_=vFp*vec3(${D.toExponential(5)},${(D * 0.8).toExponential(5)},${D.toExponential(5)}), c_=floor(q_); float a_=0.; for(int i=0;i<8;i++){ vec3 o_=vec3(i&1,(i>>1)&1,(i>>2)&1)+floor(q_-.5)-c_, r_=h3_(c_+o_+17.); float l_=.45+.55*r_.z, d_=length(q_-c_-o_-(.2+.6*r_)); a_=max(a_,step(d_,.62*(1.-fH/l_*.88))*step(fH,l_)); } if(a_<.5) discard; diffuseColor.rgb*=mix(${(o.root ?? 0.55).toFixed(2)},${(o.tip ?? 1.28).toFixed(2)},fH); }`); };
    k.customProgramCacheKey = () => 'fur1' + key + L.toFixed(5) + (o.droop ?? '') + (o.den ?? '') + (o.tip ?? '') + (o.root ?? '') + 's' + (o.soft ?? ''); const c = new T.Mesh(g, k); c.name = 'fur'; c.castShadow = false; c.receiveShadow = true; c.frustumCulled = false; out.push(c);
  }
  out.forEach(c => m.add(c)); return out;
}
