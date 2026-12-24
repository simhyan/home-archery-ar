// 보석: 브릴리언트로 깎은 면 73개를 식으로 두고, 빛이 안으로 꺾여 들어가 여러 번 튕기다 나오는 길을 점마다 따라간다
import { T, light, clamp } from './ar.js';
const PL = (() => { const L = [], r = Math.PI / 180, add = (tilt, az, R, y0, down) => { const s = Math.sin(tilt * r), c = Math.cos(tilt * r) * (down ? -1 : 1); L.push(new T.Vector4(s * Math.cos(az * r), c, s * Math.sin(az * r), s * R + c * y0)); };
  L.push(new T.Vector4(0, 1, 0, 0.36)); for (let i = 0; i < 8; i++) { add(34.5, i * 45, 1, 0.03); add(23, i * 45 + 22.5, 0.62, 0.36); add(40.8, i * 45, 1, -0.03, 1); } for (let i = 0; i < 16; i++) { add(41, i * 22.5 + 11.25, 0.985, 0.03); add(42.4, i * 22.5 + 11.25, 0.985, -0.03, 1); add(90, i * 22.5 + 11.25, 0.985, 0); } return L; })();
const K = PL.length, geo = new T.LatheGeometry([[0, -0.92], [1.07, -0.04], [1.07, 0.08], [0.68, 0.38], [0, 0.38]].map(a => new T.Vector2(...a)), 16);
export const gemU = { pl: { value: PL }, lum: { value: 1 }, wm: { value: new T.Color(1, 1, 1) } };
const VS = `varying vec3 vP,vC,vT; varying mat3 vR; uniform vec3 tint; void main(){ mat4 m=modelMatrix; vT=tint;
  #ifdef USE_INSTANCING
    m=m*instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vT=instanceColor;
  #endif
  mat3 R=mat3(m); float s2=dot(R[0],R[0]); vP=position; vC=(transpose(R)*(cameraPosition-m[3].xyz))/s2; vR=R/sqrt(s2); gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.); }`;
const FS = `varying vec3 vP,vC,vT; varying mat3 vR; uniform vec4 pl[${K}]; uniform float lum; uniform vec3 wm;
  float bx(vec3 d,vec3 l,float a,float b){ return smoothstep(a,b,dot(d,normalize(l))); }
  vec3 env(vec3 o){ vec3 d=normalize(vR*o); float az=atan(d.x,-d.z); vec3 c=mix(vec3(.16,.13,.10),vec3(.50,.55,.62),smoothstep(-.7,.8,d.y)); c*=.30+.70*smoothstep(-.15,.15,sin(az*4.+1.)+.5*sin(az*9.)); c+=vec3(1.,.96,.88)*(bx(d,vec3(-.6,.75,.35),.90,.95)*5.+bx(d,vec3(.7,.55,.45),.95,.98)*3.5+bx(d,vec3(.1,.9,-.5),.93,.97)*3.)+vec3(.8,.9,1.)*(bx(d,vec3(.3,.1,.95),.96,.985)*2.6+bx(d,vec3(-.95,.05,-.2),.94,.97)*2.2+bx(d,vec3(.2,-.7,.7),.95,.98)*1.4); return c*wm*lum; }
  void main(){ vec3 rd=normalize(vP-vC), ro=vC, N=vec3(0.); float a=-1e6, b=1e6; for(int i=0;i<${K};i++){ float dn=dot(pl[i].xyz,rd), t=(pl[i].w-dot(pl[i].xyz,ro))/dn; if(dn<0.){ if(t>a){ a=t; N=pl[i].xyz; } } else b=min(b,t); }
    if(a>b) discard; vec3 p=ro+rd*a; float f=.10+.90*pow(1.-max(dot(-rd,N),0.),5.); vec3 col=env(reflect(rd,N))*f, tr=vec3(1.-f), ab=(1.-clamp(vT,0.,1.))*1.05+.02; rd=refract(rd,N,1./2.1);
    for(int j=0;j<5;j++){ float q=1e6; vec3 M=vec3(0.); for(int i=0;i<${K};i++){ float dn=dot(pl[i].xyz,rd); if(dn>1e-4){ float t=(pl[i].w-dot(pl[i].xyz,p))/dn; if(t<q){ q=t; M=pl[i].xyz; } } } q=max(q,0.); p+=rd*q; tr*=exp(-ab*q);
      vec3 g=refract(rd,-M,2.1); if(dot(g,g)>.01){ float k=.10+.90*pow(1.-clamp(dot(g,M),0.,1.),5.); vec3 r1=refract(rd,-M,2.04), r2=refract(rd,-M,2.17); vec3 e=env(g); vec3 h=vec3(dot(r1,r1)>.01?env(r1).r:e.r,e.g,dot(r2,r2)>.01?env(r2).b:e.b); col+=tr*(1.-k)*h; tr*=k; } else if(j==4) col+=tr*env(rd)*.6; rd=reflect(rd,-M); p-=M*1e-4; }
    col=1.-exp(-col*1.75); gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.); }`;
const mk = c => new T.ShaderMaterial({ uniforms: { ...gemU, tint: { value: new T.Color(c) } }, vertexShader: VS, fragmentShader: FS, toneMapped: false, fog: false });
export const gemGeo = geo, gemMat = mk;
export function gemLight() { gemU.lum.value = clamp((light.lum ?? 0.4) * 2.2, 0.5, 1.1); if (light.warm) gemU.wm.value.copy(light.warm).lerp(new T.Color(1, 1, 1), 0.5); }

/* 보물상자 속: 금화 더미와 보석. x ±.40, z ±.185 안쪽에 가운데가 봉긋하게 쌓는다 */
export function hoard(gold) {
  let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, o = new T.Group(), H = (x, z) => 0.265 + 0.135 * Math.max(0, 1 - (x / 0.44) ** 2) * Math.max(0, 1 - (z / 0.25) ** 2) + 0.012 * Math.sin(x * 23 + 1) * Math.cos(z * 31), d = new T.Object3D(), n = new T.Vector3(), up = new T.Vector3(0, 1, 0), q = new T.Quaternion();
  const bed = new T.PlaneGeometry(0.88, 0.45, 24, 14).rotateX(-Math.PI / 2), p = bed.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)) - 0.012); bed.computeVertexNormals(); const bm = gold.clone(); bm.color.setHex(0x7a4a12); bm.roughness = 0.5; o.add(new T.Mesh(bed, bm));
  const coin = new T.LatheGeometry([[0, -0.0032], [0.027, -0.0032], [0.029, -0.0045], [0.0325, -0.0045], [0.034, -0.003], [0.034, 0.003], [0.0325, 0.0045], [0.029, 0.0045], [0.027, 0.0028], [0.0165, 0.0028], [0.0145, 0.004], [0, 0.0046]].map(a => new T.Vector2(...a)), 18), N = 230, C = new T.InstancedMesh(coin, gold, N), col = new T.Color();
  for (let i = 0; i < N; i++) { const x = (R() * 2 - 1) * 0.405, z = (R() * 2 - 1) * 0.19, e = 0.02; n.set(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize(); n.x += (R() - 0.5) * 0.9; n.z += (R() - 0.5) * 0.9 + 0.12; n.normalize(); d.position.set(x, H(x, z) + R() * 0.012, z); d.quaternion.setFromUnitVectors(up, n).multiply(q.setFromAxisAngle(up, R() * 6.28)); d.scale.setScalar(0.85 + R() * 0.3); d.updateMatrix(); C.setMatrixAt(i, d.matrix); C.setColorAt(i, col.setRGB(1, 0.9 + R() * 0.1, 0.8 + R() * 0.2)); }
  C.castShadow = false; C.receiveShadow = true; o.add(C); const J = [0x14c884, 0x2a7dff, 0xff2f55, 0xff9d1a, 0x9a55ff], M = 13, g = new T.InstancedMesh(geo, mk(0xffffff), M);
  for (let i = 0; i < M; i++) { const x = ((i + 0.5) / M * 2 - 1) * 0.36, z = (R() * 2 - 1) * 0.15 + 0.02; d.position.set(x, H(x, z) + 0.028, z); d.rotation.set((R() - 0.5) * 1.5, R() * 6.28, (R() - 0.5) * 1.5); d.scale.setScalar(0.028 + R() * 0.016); d.updateMatrix(); g.setMatrixAt(i, d.matrix); g.setColorAt(i, col.setHex(J[i % 5])); } o.add(g); return o; }
