// 선수 모습(0.8.0): 축구선수 몸통 하나에 서로 다른 머리 스물하나를 뼈대에 맞춰 붙인다. 나라별 유니폼, 땀, 흙, 표정도 여기서 칠한다
import * as THREE from 'three';
import { image, json, bytes, keep, pull } from './load.js?v=0.8.2';
import { clone as cloneSkin } from 'three/addons/utils/SkeletonUtils.js';
const V3 = THREE.Vector3, P = 'a/p/', HB = ['Head', 'Neck', 'Spine2', 'L_Clavicle', 'R_Clavicle', 'L_UpperArm', 'R_UpperArm', 'Spine1'];
// 나라마다 얼굴 묶음을 섞는 비율: w 밝은 피부, a 동아시아, l 갈색 피부, b 짙은 피부. 실제 선수를 본뜬 것이 아니라 여러 사람이 섞여 보이게 하는 값이다
const MIX = { KOR: 'a', JPN: 'a', BRA: 'bblllw', ARG: 'wwwll', FRA: 'bbbwwl', ENG: 'wwwbb', ESP: 'wwwl', GER: 'wwwwb', POR: 'wwllb', NED: 'wwwbb', ITA: 'wwww', BEL: 'wwbb', CRO: 'w', URU: 'wwwl', COL: 'lllbbw', MEX: 'lllw', USA: 'wwbbl', MAR: 'lllw', SEN: 'b', NGA: 'b', AUS: 'wwwwl', IRN: 'llw', KSA: 'llb', DEN: 'w', REF: 'wlb' };
const dark = c => { const k = new THREE.Color(c); return k.r * .3 + k.g * .59 + k.b * .11 < .4; };
export const BOOTS = ['#15171b', '#f3f3f3', '#e7402e', '#29c4d8', '#d8e21c', '#f07a1a'];

export async function loadMen({ gltf, tex, step, phone, maxAni }) {
  const s1 = phone ? '1' : '', [glb, idx, bin, kc, km, kn] = await Promise.all([keep('body', async n => gltf.parseAsync(await (await pull(P + 'body.glb?v=0.8.2', n)).arrayBuffer(), ''), Infinity, true).then(step), json(P + 'heads.json?v=0.8.2', Infinity, true).then(step), bytes(P + 'heads.bin?v=0.8.2', Infinity, true).then(step), tex(P + `kit_c${s1}.webp`, 1), tex(P + 'kit_m.webp'), tex(P + `kit_n${s1}.webp`)]);
  for (const t of [kc, km, kn]) { t.flipY = false; t.needsUpdate = true; }
  const src = glb.scene; src.updateMatrixWorld(true); const J = n => src.getObjectByName('Bip01_' + n).getWorldPosition(new V3());
  const jKnee = J('L_Calf').y, jNeck = J('Neck').y, jWaist = J('Pelvis').y + .07, jSpZ = J('Spine2').z, jSh = J('L_UpperArm'); let kitScale = 1, skeleton = null;
  // 몸통 꼭짓점마다: 가만히 선 자리(x, y, z)와 어느 부위인지(팔, 다리, 발, 손)
  src.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; o.skeleton.update(); skeleton = o.skeleton; kitScale = 1 / o.getWorldScale(new V3()).x;
    const g = o.geometry, n = g.attributes.position.count, p = new V3(), a = new Float32Array(n * 4), b = new Float32Array(n * 3), JI = g.attributes.skinIndex, W = g.attributes.skinWeight;
    for (let i = 0; i < n; i++) { o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld); let arm = 0, leg = 0, foot = 0, hand = 0; for (let k = 0; k < 4; k++) { const nm = o.skeleton.bones[JI.getComponent(i, k)]?.name || '', w = W.getComponent(i, k); if (/Hand|Finger/.test(nm)) hand += w; else if (/UpperArm|Forearm/.test(nm)) arm += w; else if (/Thigh|Calf/.test(nm)) leg += w; else if (/Foot|Toe/.test(nm)) foot += w; } a.set([arm, leg, foot, hand], i * 4); b.set([p.x, p.y, p.z - jSpZ], i * 3); }
    g.setAttribute('kA', new THREE.BufferAttribute(a, 4)); g.setAttribute('kB', new THREE.BufferAttribute(b, 3)); });
  // 머리: 몸통과 같은 뼈대를 함께 쓴다. 꼭짓점은 이미 가만히 선 자리로 옮겨 두었으므로 묶는 행렬만 넣는다
  const bindM = new THREE.Matrix4().multiplyMatrices(skeleton.bones[0].matrixWorld, skeleton.boneInverses[0]).invert();
  const bi = HB.map(n => skeleton.bones.findIndex(b => b.name === 'Bip01_' + n)), heads = idx.map(h => ({ g: h.g, skin: h.skin, eye: h.eye, parts: h.p.map(q => { const G = new THREE.BufferGeometry(), n = q.n, at = (T, o, c) => new T(bin, o, c);
    G.setAttribute('position', new THREE.BufferAttribute(at(Float32Array, q.pos, n * 3), 3)); G.setAttribute('normal', new THREE.BufferAttribute(at(Int8Array, q.nor, n * 4), 4, true)); G.setAttribute('uv', new THREE.BufferAttribute(at(Int16Array, q.uv, n * 2), 2, true));
    const ji = at(Uint8Array, q.ji, n * 4), j2 = new Uint8Array(n * 4); for (let i = 0; i < n * 4; i++) j2[i] = bi[ji[i]]; G.setAttribute('skinIndex', new THREE.BufferAttribute(j2, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(at(Uint8Array, q.jw, n * 4), 4, true)); G.setIndex(new THREE.BufferAttribute(at(Uint16Array, q.ix, q.ni), 1));
    if (q.mo) { G.morphTargetsRelative = true; const S = at(Int16Array, q.mo, n * 3 * 4), F = new Float32Array(S.length); for (let i = 0; i < F.length; i++) F[i] = S[i] / 32767 * q.ms; G.morphAttributes.position = [0, 1, 2, 3].map(k => new THREE.BufferAttribute(F.subarray(k * n * 3, (k + 1) * n * 3), 3)); }
    return { hair: !!q.hair, G }; }) }));
  const htl = new THREE.TextureLoader(), cache = {}, small = async (u, col) => { const t = await image(htl, u, 9); t.anisotropy = maxAni; if (col) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; if (phone) { const c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(t.image, 0, 0, 512, 512); t.image = c; } t.needsUpdate = true; return t; };
  const headTex = i => cache[i] || (cache[i] = Promise.all([small(P + `h${i}_c.webp`, 1), phone ? null : small(P + `h${i}_n.webp`), heads[i].parts.some(q => q.hair) ? small(P + `h${i}_a.webp`, 1) : null]).catch(e => { delete cache[i]; throw e; }));   // 끝내 못 받으면 다음 경기 때 다시 받는다
  // 얼굴 그림이 오기 전에는 머리가 빠져 보이지 않게 그 사람 살색으로 칠해 둔다
  const plain = heads.map(h => { const t = new THREE.DataTexture(new Uint8Array([...[0.364,0.143,0.064].map((v, q) => Math.min(255, v * h.skin[q] * 255)), 255]), 1, 1); t.needsUpdate = true; return t; });
  // 등번호 묶음(0~99)
  const nc = document.createElement('canvas'); nc.width = nc.height = 2048; const ng = nc.getContext('2d'); ng.fillStyle = '#000'; ng.fillRect(0, 0, 2048, 2048); ng.fillStyle = '#fff'; ng.font = '900 176px "Arial Narrow", Arial, sans-serif'; ng.textAlign = 'center'; ng.textBaseline = 'middle';
  for (let i = 0; i < 100; i++) ng.fillText(String(i), 102.4 + 204.8 * (i % 10), 109 + 204.8 * (i / 10 | 0), 170);
  const numT = new THREE.CanvasTexture(nc); numT.anisotropy = maxAni; numT.flipY = false;
  const uT = { value: 0 }, uSun = { value: new V3(0, 1, 0) }, NZ = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));} float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n`;
  // 살갗 속으로 번지는 빛: 그늘로 넘어가는 자리가 붉게 물든다
  const SSS = `{ float nl=dot(normal,normalize((viewMatrix*vec4(uSun,0.)).xyz)), rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),4.); totalEmissiveRadiance+=kSkin*diffuseColor.rgb*(vec3(.20,.055,.025)*smoothstep(-.40,.02,nl)*(1.-smoothstep(.02,.45,nl))+vec3(.07,.05,.045)*rim); }`;
  const bodyMat = U => { const m = new THREE.MeshStandardMaterial({ map: kc, normalMap: kn, roughness: .8, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.FrontSide }); m.normalScale.set(1.15, 1.15); m.customProgramCacheKey = () => 'body8';
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uM: { value: km }, uNums: { value: numT }, uT, uSun });
      s.vertexShader = 'uniform float uKs,uT,uV,uMus,uHem;uniform vec2 uLeg;attribute vec4 kA;attribute vec3 kB;varying vec4 vA;varying vec3 vB;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vA=kA; vB=kB; float y=kB.y, skn=kA.y*step(y,${(jKnee + .12).toFixed(3)})+kA.x;
        /* 근육: 사람마다 굵기가 다르고, 디딜 때 종아리와 허벅지가 불거진다 */
        float calf=exp(-pow((y-${(jKnee - .14).toFixed(3)})/.09,2.))*smoothstep(.03,-.05,kB.z), thi=exp(-pow((y-${(jKnee + .14).toFixed(3)})/.12,2.));
        float lo=uMus*(skn*.7+(1.-kA.z-kA.w)*.3)+kA.y*(calf+thi*.7)*.007*(kB.x>0.?uLeg.x:uLeg.y);
        /* 밑단과 소매와 바지 끝은 바람을 받아 뒤로 밀리고 떨린다 */
        float tor=1.-smoothstep(.2,.6,kA.x+kA.y*step(y,.80)+kA.z+kA.w), hem=tor*smoothstep(1.12,.84,y)*step(.82,y), sh=kA.y*smoothstep(.80,.58,y)*step(.565,y), sl=kA.x*smoothstep(.26,.38,abs(kB.x))*step(1.2,y);
        float fl=(hem+sh*.8+sl*.5)*uV; lo+=fl*(.004+.010*sin(uT*16.+y*24.+kB.x*21.+kB.z*17.+uHem));
        transformed+=normal*lo*uKs; transformed.z-=(hem*.030+sh*.018)*uV*uKs;`);
      s.fragmentShader = NZ + `uniform sampler2D uM,uNums;uniform vec3 uC1,uC2,uShort,uSock,uBoot,uSkin,uNumC,uGlove,uSun;uniform float uPat,uNum,uGk,uWet,uMud,uHem;varying vec4 vA;varying vec3 vB;float kCl,kSkin,kWet;\n` + s.fragmentShader.replace('#include <map_fragment>', `
        { vec4 T=texture2D(map,vMapUv); vec3 M=texture2D(uM,vMapUv).rgb, base=T.rgb; float y=vB.y, ax=abs(vB.x);
          float tr=min(M.r,M.g), ts=min(M.b,M.r), cs=saturate(M.b), ch=saturate(M.r-ts)*(1.-cs), cg=saturate(M.g); kCl=max(max(M.r,M.g),M.b);
          vec3 c1=uC1; float isS=step(M.g,M.r);
          if(uPat>.5&&uPat<1.5) c1=mix(uC1,uC2,smoothstep(-.06,.06,sin((vB.x/.13+.25)*6.2832))*step(vA.x,.5)); else if(uPat>1.5&&uPat<2.5) c1=mix(uC1,uC2,abs(step(.5,fract(vB.x/.2))-step(.5,fract(y/.2)))); else if(uPat>2.5) c1=mix(uC1,uC2,step(1.24,y)*step(y,1.31)*step(vA.x,.5));
          float top=step(M.g,M.r+.001)*step(.3,M.r); vec3 col=mix(uShort,c1,step(.5,M.r)); col=mix(col,uC2,smoothstep(.25,.75,tr));
          if(M.b>.4){ col=uSock; float t=y-.385; col=mix(col,uC2,step(-.022,t)*step(t,.012)); }
          if(M.r>.5&&M.b<.4&&vA.x<.45){
            if(vB.z<-.02&&uNum<99.5){ vec2 uv=vec2(.5-vB.x/.27,1.-(y-1.05)/.27); if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){ float row=floor((uNum+.5)/10.); uv=(clamp(uv,.02,.98)+vec2(uNum-row*10.,row))/10.; col=mix(col,uNumC,texture2D(uNums,uv).r); } }
            else if(uNum<99.5){ vec2 uv=vec2(.5+(vB.x+.0)/.10,1.-(y-1.24)/.10); if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){ float row=floor((uNum+.5)/10.); uv=(clamp(uv,.02,.98)+vec2(uNum-row*10.,row))/10.; col=mix(col,uNumC,texture2D(uNums,uv).r); } } }
          if(M.g>.5&&M.r<.4&&vB.z>.03&&abs(vB.x-.105)<.035&&abs(y-.665)<.035&&uNum<99.5){ vec2 uv=vec2(.5+(vB.x-.105)/.07,.5-(y-.665)/.07); float row=floor((uNum+.5)/10.); uv=(clamp(uv,.02,.98)+vec2(uNum-row*10.,row))/10.; col=mix(col,dot(uShort,vec3(.33))>.4?vec3(.03):vec3(.9),texture2D(uNums,uv).r); }
          if(!gl_FrontFacing) col*=.30;   /* 옷 안쪽 */
          float boot=step(.5,vA.z)*step(kCl,.5); kSkin=(1.-boot)*(1.-smoothstep(.3,.6,kCl)); float glove=uGk*smoothstep(.35,.6,vA.w)*kSkin; float slv=uGk*smoothstep(.45,.5,vA.x+vA.w)*kSkin*(1.-glove);
          float sh=base.g/.8; vec3 cloth=col*mix(pow(sh,1.7),1.,.12)*1.02;
          vec3 skin=base*uSkin; float lum=dot(base,vec3(.3,.59,.11)); vec3 bt=lum<.12?vec3(.02):uBoot*(.35+lum*.9);
          diffuseColor.rgb=mix(mix(skin,cloth,smoothstep(.3,.6,kCl)),bt,boot); diffuseColor.rgb=mix(diffuseColor.rgb,uC1*.9,slv); diffuseColor.rgb=mix(diffuseColor.rgb,uGlove*(.55+.45*n3(vB*90.)),glove); kSkin*=(1.-glove)*(1.-slv); kCl=max(kCl,max(slv,glove*.6)*(1.-boot));
          /* 땀: 가슴, 등골, 겨드랑이부터 젖어 짙어진다 */
          float nz=n3(vB*13.+uHem)*.6+n3(vB*31.)*.4, sp=exp(-pow(vB.x/.11,2.))*smoothstep(1.0,1.35,y)+exp(-pow((ax-.17)/.05,2.))*smoothstep(1.18,1.3,y)*.9; kWet=kCl*step(.4,M.r)*smoothstep(.42,.8,sp*uWet*1.25+nz*.45*uWet); diffuseColor.rgb*=1.-.42*kWet;
          /* 흙과 풀물: 넘어지고 미끄러질 때마다 무릎, 엉덩이, 양말부터 묻는다 */
          float mz=n3(vB*vec3(24.,15.,24.)+uHem*3.)*.55+n3(vB*70.)*.45, zone=smoothstep(.75,.3,y)*.35+exp(-pow((y-.52)/.1,2.))*.5+exp(-pow((y-.80)/.12,2.))*step(vB.z,.02)*.6; float md=smoothstep(.62,.95,mz+(zone-.55)*uMud*1.1+(uMud-1.)*.25)*min(1.,uMud*1.6); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.10,.065,.03),vec3(.07,.10,.02),n3(vB*9.)),md*.72);
          /* 천의 결: 가까이서만 보인다 */
          if(kCl>.5){ vec2 w=vMapUv*1100.; float fw=max(fwidth(w.x),fwidth(w.y)); diffuseColor.rgb*=1.-.16*clamp(1.3-fw*1.4,0.,1.)*(sin(w.x*3.14159)*sin(w.y*3.14159)*.5+.5)*(1.-boot); } }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.88,.5,kWet),mix(.55,.36,uWet)+.18*n3(vB*60.),kSkin); if(vA.z>.5&&kCl<.5) roughnessFactor=.34;')
        .replace('#include <emissivemap_fragment>', SSS); };
    return m; };
  const headMat = (i, U, hair) => { const m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0, side: hair ? THREE.DoubleSide : THREE.FrontSide, alphaTest: hair ? .38 : 0, map: hair ? kc : plain[i] }); if (!hair && !phone) { m.normalMap = kn; m.normalScale.set(0, 0); } m.visible = !hair;
    headTex(i).then(([c, n, a]) => { m.map = hair ? a : c; if (!hair && n) { m.normalMap = n; m.normalScale.set(.95, .95); } m.visible = true; }, () => { });
    m.customProgramCacheKey = () => 'head8' + hair; const E = heads[i].eye, UE = { uE0: { value: new V3(...E[0]) }, uE1: { value: new V3(...E[1]) } };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U, UE, { uT, uSun });
      s.vertexShader = 'uniform float uT,uV,uHem;varying vec3 vB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;' + (hair ? 'float tip=smoothstep(.07,.17,length(position-vec3(0.,1.66,.02))); transformed+=vec3(sin(uT*9.+position.y*30.+uHem)*.004,abs(sin(uT*10.+uHem))*.006,-.010)*tip*uV;' : ''));
      s.fragmentShader = NZ + 'uniform vec3 uE0,uE1,uSun,uHair;uniform float uWet;varying vec3 vB;float kSkin;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float L=dot(diffuseColor.rgb,vec3(.3,.59,.11)), sat=(diffuseColor.r-diffuseColor.b)/max(diffuseColor.r,.001), hr=${hair ? '1.' : 'smoothstep(1.60,1.64,vB.y)*(1.-smoothstep(.045,.10,L))'}, eye=1.-smoothstep(.0125,.0145,min(distance(vB,uE0),distance(vB,uE1)));
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uHair,hr*(1.-eye)); kSkin=(1.-hr)*(1.-eye); float pore=n3(vB*900.), bead=smoothstep(.70,.80,n3(vB*260.))*uWet*kSkin;`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(${hair ? '.72' : '.80'},mix(.50,.30,uWet)+.16*pore-.12*bead,kSkin); roughnessFactor=mix(roughnessFactor,.07,eye);`)
        .replace('#include <emissivemap_fragment>', SSS); };
    return m; };
  const skins = [[1, 1, 1], [.96, .93, .9], [1.05, 1.02, 1], [.9, .86, .82]], hairs = [[1, 1, 1], [1.7, 1.25, .85], [.7, .7, .72], [2.1, 1.7, 1.2]];
  let used = {};
  // 얼굴 고르기: 한 팀 안에서는 같은 얼굴이 되도록 늦게 되풀이된다
  function pick(id, team, i) { const mix = MIX[id] || 'wlb', k = mix[(i * 7 + id.charCodeAt(1)) % mix.length], l = heads.map((h, n) => n).filter(n => heads[n].g === k); let best = l[0], bv = 1e9; for (let q = 0; q < l.length; q++) { const n = l[(q + i * 5 + id.charCodeAt(0)) % l.length], v = (used[team + ':' + n] || 0) * 10 + (used[n] || 0) + q * .01; if (v < bv) { bv = v; best = n; } } used[team + ':' + best] = (used[team + ':' + best] || 0) + 1; used[best] = (used[best] || 0) + 1; return best; }
  function make(kit, num, gk, team, i) {
    const man = cloneSkin(src), C = h => new THREE.Color(h), k = gk ? [kit.gk, '#111318', kit.gk, kit.gk, 0] : kit.k, r = n => { const v = Math.sin((i + 1) * 127.1 + num * 311.7 + kit.seed * 74.7 + n * 19.19) * 43758.5453; return v - Math.floor(v); };
    const hi = pick(kit.id || 'KOR', team, i), H = heads[hi], rep = used[team + ':' + hi] - 1, tn = skins[Math.min(3, rep)], sk = H.skin.map((v, q) => v * tn[q]), hc = H.g === 'b' ? hairs[0] : hairs[Math.floor(r(3) * 1.5) + (rep & 1)] || hairs[0];
    const U = { uKs: { value: kitScale }, uPat: { value: k[4] }, uNum: { value: num }, uGk: { value: gk ? 1 : 0 }, uV: { value: 0 }, uMus: { value: (r(1) - .35) * .011 }, uHem: { value: r(2) * 6.28 }, uLeg: { value: new THREE.Vector2() }, uWet: { value: .1 }, uMud: { value: 0 }, uHair: { value: C(0xffffff).setRGB(...hc) },
      uC1: { value: C(k[0]) }, uC2: { value: C(k[1]) }, uShort: { value: C(k[2]) }, uSock: { value: C(k[3]) }, uBoot: { value: C(BOOTS[(num * 5 + i) % BOOTS.length]) }, uSkin: { value: C(0xffffff).setRGB(...sk) }, uNumC: { value: C(dark(k[0]) ? '#ffffff' : '#12151c') }, uGlove: { value: C('#eef0f3') } };
    const mats = []; let bm = null; man.traverse(o => { if (o.isSkinnedMesh) bm = o; }); bm.material = bodyMat(U); mats.push(bm.material); bm.castShadow = bm.receiveShadow = true; bm.frustumCulled = false;
    let face = null;
    for (const q of H.parts) { const m = new THREE.SkinnedMesh(q.G, headMat(hi, U, q.hair)); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = !q.hair; mats.push(m.material); man.add(m); m.bind(bm.skeleton, bindM); if (!q.hair) { face = m; m.material.color.setRGB(...tn); } }
    const wide = .97 + r(5) * .075; man.scale.set(man.scale.x * wide, man.scale.y, man.scale.z * (.97 + r(6) * .07));
    return { man, mats, U, face, tall: gk ? 1 : .955 + r(4) * .095, blink: r(7) * 4, head: hi };
  }
  return { src, make, uT, uSun, reset: () => { used = {}; }, ready: () => Promise.all(Object.values(cache)), heads };
}
