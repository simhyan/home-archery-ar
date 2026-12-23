// 경기장 모습(0.8.0): 한 명씩 서 있는 관중, 계단 관중석, 지붕, 하늘, 결이 보이는 잔디. 규칙과는 상관없고 보이는 것만 만든다
import * as THREE from 'three';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
// 해: 왼쪽 앞에서 낮게 비춘다. 왼쪽 관중석 지붕 그늘이 경기장 왼쪽을 덮는다
export const SUN = new THREE.Vector3(-.6, .6, .44).normalize();
// 옷을 나라 색으로 물들여도 되는 사람(나머지는 원래 옷)
const DYE = [0, 3, 4, 5, 6, 12, 13, 14, 15, 16, 17, 19];
const LIT = `uniform float uNi; vec3 lit(float row,float x,float k){ if(uNi>.5) return mix(vec3(.36,.41,.50),vec3(.15,.18,.25),row)*(.92+.08*sin(x*.8)); float e=1.-smoothstep(.46,.6,row+.03*sin(x*.35)); return mix(vec3(.36,.43,.58),vec3(1.08,.93,.75),e*k)+vec3(.04); }`;

export function makeSky(scene, night) {
  const [c, g] = canvas(1024, 512), q = g.createLinearGradient(0, 0, 0, 512); for (const [a, b] of night ? [[0, '#05070f'], [.3, '#0a1022'], [.46, '#1b2540'], [.5, '#2a3350'], [1, '#14161c']] : [[0, '#2f5b9c'], [.25, '#5d8bc4'], [.4, '#a5bfd9'], [.47, '#f0d3ab'], [.5, '#f6c48c'], [1, '#4a4a50']]) q.addColorStop(a, b); g.fillStyle = q; g.fillRect(0, 0, 1024, 512);
  const sx = 1024 * .11; if (!night) { const s = g.createRadialGradient(sx, 235, 4, sx, 235, 260); s.addColorStop(0, 'rgba(255,240,205,.95)'); s.addColorStop(.12, 'rgba(255,220,160,.6)'); s.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = s; g.fillRect(0, 0, 1024, 256); }
  let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;   // 엷은 구름
  if (!night) for (let i = 0; i < 26; i++) { const x = rnd() * 1024, y = 70 + rnd() * 150, w = 60 + rnd() * 150; for (let k = 0; k < 16; k++) { const px = x + (rnd() - .5) * w * 1.6, py = y + (rnd() - .5) * 16, r = 10 + rnd() * 26; for (const o of [-1024, 0, 1024]) { const s = g.createRadialGradient(px + o, py, 0, px + o, py, r); s.addColorStop(0, y > 170 ? 'rgba(255,214,170,.13)' : 'rgba(255,246,236,.11)'); s.addColorStop(1, 'rgba(255,240,225,0)'); g.fillStyle = s; g.fillRect(px + o - r, py - r, r * 2, r * 2); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, toneMapped: false })); scene.add(m); return { m, t };
}

// 잔디: 깎은 방향에 따라 보는 쪽에서 밝기가 달라지는 줄, 얼룩, 골문 앞 닳은 자리, 전광판 빛
export function grassMat(keep, F, grassC, grassN, board) {
  const m = keep(new THREE.MeshLambertMaterial({ map: grassC, normalMap: grassN })); m.normalScale.set(.55, .55);
  const U = { uHL: { value: F.L / 2 }, uHW: { value: F.W / 2 }, uGw: { value: F.gw }, uB: { value: board }, uOff: { value: 0 } }; m.userData.u = U; m.customProgramCacheKey = () => 'pitch7';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = 'varying vec3 vW;uniform float uHL,uHW,uGw,uOff;uniform sampler2D uB;\n' + s.fragmentShader.replace('#include <map_fragment>', `
      vec3 V0=normalize(cameraPosition-vW); float ax=abs(vW.x), az=abs(vW.z);
      float d1=dot(texture2D(map,vMapUv).rgb,vec3(.4,.5,.1)), mc=dot(texture2D(map,vMapUv*.031+.11,6.5).rgb,vec3(.4,.5,.1));
      float inside=step(ax,uHL+3.)*step(az,uHW+3.), n=floor(uHL/2.9+.5), st=sin(vW.x/uHL*n*3.14159), w=fwidth(vW.x/uHL*n*3.14159);
      float stripe=clamp(st/max(w,.12),-1.,1.)*inside;
      float sheen=stripe*(.042+.075*V0.z*(1.-V0.y))+(sin(vW.x*.9+sin(vW.z*.7)*1.6)*sin(vW.z*1.1+sin(vW.x*.5)*1.9))*.022;   /* 줄마다 풀이 누운 쪽이 반대라 보는 쪽에 따라 더 갈린다 */
      const float m0=0.2596; vec3 g=mix(vec3(.040,.092,.020),vec3(.100,.186,.042),clamp(.5+(d1-m0)*3.4,0.,1.));
      g*=1.+sheen*1.55; g*=1.+(mc/m0-1.)*1.3;
      vec2 gm=vec2((ax-uHL+2.2)/3.4,vW.z/(uGw*.62)), cs=vW.xz/2.2; float wear=(exp(-dot(gm,gm))*.75+exp(-dot(cs,cs))*.3)*smoothstep(-.06,.08,d1-m0+(mc-m0)*2.);
      g=mix(g,vec3(.115,.105,.040),clamp(wear,0.,.55)*inside);
      float gz=1.-V0.y; g=mix(g,vec3(.10,.19,.05),gz*gz*gz*gz*.2);
      g=mix(g,g*vec3(.62,.7,.66),1.-inside);
      diffuseColor.rgb=g;
      vec3 led=vec3(0.); { float dz=vW.z+uHW+4.4, dx=uHL+4.9-ax; if(dz>0.&&dz<6.) led+=textureLod(uB,vec2(vW.x/64.+uOff,.5),5.).rgb*exp(-dz*.85)*step(ax,uHL+4.); if(dx>0.&&dx<6.) led+=textureLod(uB,vec2(vW.z/64.+uOff,.5),5.).rgb*exp(-dx*.85)*smoothstep(uHW*.38,uHW*.42,az)*step(az,uHW*.76); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=led*(.10+.5*d1);'); };
  return m;
}

export function makeStadium({ field, keep, F, kit, names, fans, fansM, phone, maxAni, night }) {
  const HL = F.L / 2, HW = F.W / 2, uNi = { value: night ? 1 : 0 }, U = { uNi, uSide: { value: 0 }, uOoh: { value: 0 }, uT: { value: 0 }, uJoy: { value: 0 }, uA: { value: fans }, uM: { value: fansM }, c0: { value: new THREE.Color(kit[0].k[0]) }, c1: { value: new THREE.Color(kit[1].k[0]) } };
  const add = m => (field.add(m), m), ctex = (c, rep = true) => { const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAni; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  let sd = 4321; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  // 사람 한 명 = 네모 한 장. 자세 네 가지(서 있기, 손뼉, 만세, 머리 감싸기)를 저마다 다른 때에 바꾼다
  const fanMat = k => keep(new THREE.ShaderMaterial({ uniforms: { ...U, uK: { value: k } }, side: THREE.DoubleSide, vertexShader: `attribute vec4 iP,iC; uniform float uT,uJoy,uK,uSide,uOoh; varying vec2 vU; varying vec3 vL; varying float vD; ${LIT}
    float hs(float n){return fract(sin(n*12.9898)*43758.5453);}
    void main(){ float ph=iC.z, k=floor(uT*mix(.35,1.6,uJoy)+ph*7.), r=hs(k+ph*91.), mine=uSide<.5||(iC.y>.5&&iC.y<2.5?abs(iC.y-uSide)<.5:fract(ph*77.)<.6)?1.:0., pose=uJoy>.35?(mine>.5?(r<.62?2.:r<.85?1.:0.):(r<.45?3.:0.)):uOoh>fract(ph*57.)?3.:(r<.16?1.:r>.985?2.:0.); if(iC.y>2.5) pose=0.;
      float id=iC.x*4.+pose, b=uJoy*mine*abs(sin(uT*(5.5+2.*ph)+ph*30.))*.22; vec3 p=iP.xyz; float s=.89+.17*fract(ph*13.);
      p.x+=position.x*1.52*s*(fract(ph*31.)<.5?-1.:1.)+sin(uT*.8+ph*40.)*.03*uv.y; p.y+=position.y*2.42*s+(iC.y>2.5?0.:b);
      vU=vec2((mod(id,16.)+.03+uv.x*.94)/16.,1.-(floor(id/16.)+1.-uv.y)/5.); vL=iP.w<0.?mix(vec3(.5,.56,.68),vec3(1.2,1.05,.86),uK)*(1.-.35*uNi):lit(iP.w,iP.x,uK)*(.66+.44*fract(ph*53.)); vD=iC.y;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform sampler2D uA,uM; uniform vec3 c0,c1; varying vec2 vU; varying vec3 vL; varying float vD; void main(){ vec4 t=texture2D(uA,vU); if(t.a<.42) discard; float l=dot(t.rgb,vec3(.35,.5,.15)), m=texture2D(uM,vU).r;
      vec3 c=t.rgb*1.7; if(vD>.5) c=mix(c,(vD<1.5?c0:vD<2.5?c1:vec3(.95,.42,.03))*(.36+1.35*sqrt(l)),m); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.86); gl_FragColor=vec4(c*vL,1.);${OUT} }` }));
  const mats = [fanMat(.12), fanMat(1), fanMat(.35)], quad = new THREE.PlaneGeometry(1, 1); quad.translate(0, .5, 0);
  // 의자가 놓인 계단
  const seat = (() => { const [c, g] = canvas(256, 64); g.fillStyle = '#5d626b'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#3c4048'; g.fillRect(0, 44, 256, 20); for (let i = 0; i < 16; i++) { g.fillStyle = i % 5 ? '#274a86' : '#2f5698'; g.fillRect(i * 16 + 2, 12, 12, 22); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(i * 16 + 2, 12, 12, 3); } return ctex(c); })();
  const seatMat = k => keep(new THREE.ShaderMaterial({ uniforms: { uNi, uS: { value: seat }, uK: { value: k } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D uS;uniform float uK;varying vec2 vU;${LIT} void main(){ gl_FragColor=vec4(texture2D(uS,vec2(vU.x*.1,vU.y)).rgb*lit(vU.y/ROWS.,vU.x,uK)*.8,1.);${OUT} }`.replace('ROWS', '34') }));
  // 뒷벽: 기둥과 불 켜진 통로 창
  const back = (() => { const [c, g] = canvas(512, 256); g.fillStyle = '#3a4250'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 4; i++) { const x = i * 128; const q = g.createLinearGradient(0, 60, 0, 170); q.addColorStop(0, '#ffe9bd'); q.addColorStop(1, '#a98a5c'); g.fillStyle = q; g.fillRect(x + 14, 70, 100, 84); g.fillStyle = '#2a303b'; g.fillRect(x + 46, 70, 4, 84); g.fillRect(x + 80, 70, 4, 84); g.fillRect(x, 0, 12, 256); g.fillStyle = 'rgba(20,24,32,.55)'; for (let k = 0; k < 5; k++) { const px = x + 20 + ((k * 37 + i * 23) % 88); g.beginPath(); g.arc(px, 124, 5, 0, 7); g.fill(); g.fillRect(px - 6, 128, 12, 26); } } g.fillStyle = '#4c5666'; g.fillRect(0, 160, 512, 10); return ctex(c); })();
  // 앞 난간: 전광판 바로 뒤라 글씨는 넣지 않는다(겹쳐서 어지럽다). 윗단에만 나라 색 띠
  const front = (() => { const [c, g] = canvas(2048, 64); g.fillStyle = '#20262f'; g.fillRect(0, 0, 2048, 64); g.font = '900 38px Arial, "Malgun Gothic", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = [[kit[0], names[0]], [kit[1], names[1]], [kit[0], names[0] + ' 화이팅'], [kit[1], names[1]]]; L.forEach(([k], i) => { g.fillStyle = k.k[0]; g.globalAlpha = .7; g.fillRect(i * 512, 0, 512, 12); g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,.05)'; for (let x = 0; x < 512; x += 64) g.fillRect(i * 512 + x, 14, 2, 50); }); return ctex(c); })();
  const wallM = keep(new THREE.MeshLambertMaterial({ map: back, emissive: 0xffffff, emissiveMap: back, emissiveIntensity: night ? .8 : .35 })), frontM = keep(new THREE.MeshLambertMaterial({ map: front })), roofM = keep(new THREE.MeshLambertMaterial({ color: 0x8b94a3, emissive: 0x2a3140, side: THREE.DoubleSide })), beamM = keep(new THREE.MeshLambertMaterial({ color: 0xc3cad4 })), lampM = keep(new THREE.MeshBasicMaterial({ color: 0xfff3d6, toneMapped: false })), conc = keep(new THREE.MeshLambertMaterial({ color: 0x6b717b })), hide = keep(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
  const ribM = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(kit[0].k[0]).multiplyScalar(.6), toneMapped: false }));
  const R = 34, D = 30;
  function stand(len, rise, x, z, ry, roof, k) {
    const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; add(G); const put = (g, m, X, Y, Z, rx = 0) => { const o = new THREE.Mesh(g, m); o.position.set(X, Y, Z); o.rotation.x = rx; G.add(o); return o; };
    const step = rise / R, dz = D / R, y0 = 1.6, seats = seatMat(k); seats.side = THREE.DoubleSide; const sl = Math.hypot(rise, D), sg = new THREE.PlaneGeometry(len, sl), uv = sg.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * len, uv.getY(i) * R); put(sg, seats, 0, y0 + rise / 2 - .1, -D / 2, -Math.PI / 2 + Math.atan2(rise, D));
    const fg = new THREE.BoxGeometry(len, 1.6, .4); { const a = fg.attributes.uv; for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) * len / 51.2); } put(fg, frontM, 0, .8, 0); put(new THREE.BoxGeometry(len, .1, .5), beamM, 0, 1.65, 0); put(new THREE.BoxGeometry(len, .7, .3), ribM, 0, y0 + rise * .47 + .55, -D * .47);
    const wh = 9, bg = new THREE.PlaneGeometry(len, wh); { const a = bg.attributes.uv; for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) * len / 18); } put(bg, wallM, 0, y0 + rise + wh / 2, -D - .3); put(new THREE.BoxGeometry(len, rise + wh, .5), conc, 0, (rise + wh) / 2 + y0, -D - .8);
    if (roof) { const ty = rise + 9.5, w = D * .84; put(new THREE.BoxGeometry(len, .35, w), roofM, 0, ty, -D * .6, .07); const n = Math.round(len / 9), b = new THREE.InstancedMesh(new THREE.BoxGeometry(.3, .9, w), beamM, n), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) b.setMatrixAt(i, M.makeRotationX(.07).setPosition(-len / 2 + (i + .5) * len / n, ty - .6, -D * .6)); G.add(b);
      const nl = Math.round(len / 3), l = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, .4, .25), lampM, nl); for (let i = 0; i < nl; i++) l.setMatrixAt(i, M.makeTranslation(-len / 2 + (i + .5) * len / nl, ty - 1.4, -D * .19)); G.add(l); put(new THREE.BoxGeometry(len, 1, .3), beamM, 0, ty - .7, -D * .18); }
    // 관중: 통로와 가운데 복도는 비우고 앉힌다. 원정 응원석은 한쪽에 모은다
    const P = [], C = [], gap = phone ? .78 : .64, away = len * .28; for (let r = 0; r < R; r++) { if (r === 15 || r === 16) continue; for (let u = -len / 2 + .6; u < len / 2 - .5; u += gap) { const a = ((u % 14) + 14) % 14; if (a < 1.3 || rnd() < .05) continue; const team = u > away ? 2 : 1, dye = rnd() < .62; P.push(u + (rnd() - .5) * .22, y0 + step * (r + .35), -dz * (r + .5) + rnd() * .3, (r + .5) / R); C.push(dye ? DYE[rnd() * DYE.length | 0] : rnd() * 20 | 0, dye ? team : 0, rnd(), 0); } }
    for (let u = -len / 2 + 6; u < len / 2 - 5; u += 11) { P.push(u + rnd() * 2, 0, 1.4 + rnd(), -1); C.push([0, 6, 13, 15, 16][rnd() * 5 | 0], 3, rnd(), 0); }   // 경기장 안전 요원
    const fg2 = new THREE.InstancedBufferGeometry(); fg2.index = quad.index; fg2.attributes.position = quad.attributes.position; fg2.attributes.uv = quad.attributes.uv; fg2.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(P), 4)); fg2.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(C), 4)); fg2.instanceCount = P.length / 4; fg2.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, rise / 2, -D / 2), Math.hypot(len / 2, D / 2, rise / 2) + 2);
    const f = new THREE.Mesh(fg2, mats[k > .8 ? 1 : k > .2 ? 2 : 0]); f.raycast = () => { }; G.add(f); return G;
  }
  const d = 8; stand(F.L + 2 * (d + D), 19, 0, -HW - d, 0, true, 1); const near = stand(F.L + 2 * (d + D), 13, 0, HW + d + 2, Math.PI, false, .12); stand(F.W + 2 * d, 19, -HL - d, 0, Math.PI / 2, true, .12); stand(F.W + 2 * d, 19, HL + d, 0, -Math.PI / 2, true, 1);
  // 왼쪽 지붕이 드리우는 그늘(보이지 않고 그림자만 만든다). 경기장 왼쪽 약 18m가 그늘이 된다
  if (!night) { const y = 28, over = SUN.x / SUN.y * y, w = 60, edge = -HL + 17 + over, m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, F.W + 120), hide)); m.rotation.x = -Math.PI / 2; m.position.set(edge - w / 2, y, SUN.z / SUN.y * y); m.castShadow = true; m.frustumCulled = false; }
  // 벤치 두 개(카메라 맞은편): 둥근 투명 지붕과 의자
  const glass = keep(new THREE.MeshLambertMaterial({ color: 0xbcd2e6, transparent: true, opacity: .38, side: THREE.DoubleSide, depthWrite: false })), chair = keep(new THREE.MeshLambertMaterial({ color: 0x1d2736 }));
  for (const s of [-1, 1]) { const G = new THREE.Group(); G.position.set(s * 10, 0, -HW - 6.2); add(G); const h = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 7, 14, 1, true, Math.PI, Math.PI / 2 * 1.15), glass); h.rotation.z = Math.PI / 2; h.position.set(0, .25, .55); G.add(h); const b = new THREE.InstancedMesh(new THREE.BoxGeometry(.52, .95, .5), chair, 9), M = new THREE.Matrix4(); for (let i = 0; i < 9; i++) b.setMatrixAt(i, M.makeTranslation(-3 + i * .75, .5, -.35)); G.add(b); }
  let joy = 0, ooh = 0; return { near, react(k) { ooh = Math.max(ooh, k); }, tick(dt, on, side = 0) { ooh = Math.max(0, ooh - dt * .55); U.uOoh.value = Math.min(.85, ooh); if (on) U.uSide.value = side; U.uT.value = (U.uT.value + dt) % 1000; joy += ((on ? 1 : 0) - joy) * Math.min(1, (on ? 5 : .8) * dt); U.uJoy.value = joy; } };
}
