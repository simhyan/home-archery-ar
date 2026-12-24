// 기관총 사격: 쏘기, 맞히기, 총구 화염, 예광탄, 탄피, 달아오름, 반동
import * as THREE from 'three';
import {buildGun,GUNS} from './guns.js';
import {H} from './field.js';
export {GUNS};
const rnd=(a=1,b=0)=>b+Math.random()*(a-b),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const VN=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
export function makeGunplay(X){
  const{scene,G,hero,fx,cam,say,at,buzz,hi}=X,cache={},get=(i,n=0)=>cache[i+'_'+n]??=(()=>{const g=buildGun(i);g.visible=false;g.matrixAutoUpdate=false;scene.add(g);return g})();
  for(let i=0;i<5;i++)get(i);get(4,1);
  const S=hero.gun={i:0,ammo:GUNS.map(g=>g.mag),t:0,rl:0,heat:0,spin:0,kick:0,ky:0,flash:0,fire:false,inf:false,shots:0,aim:0,last:9};
  // ── 총구 화염: 불꽃 원뿔 셋을 엇갈려 세우고, 앞에서 보는 별 모양 하나
  const flashes=[0,1].map(()=>{const g=new THREE.Group(),u={k:{value:0},s:{value:0},c:{value:V(6,3,1)}},side=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:VN+`varying vec2 v;uniform float k,s;uniform vec3 c;void main(){float x=v.y,y=abs(v.x-.5)*2.;float n=vn(vec2(x*7.-s*3.,v.x*9.+s*17.));float w=(.16+.75*sqrt(x)*(1.-x))*(.55+.9*n);float a=smoothstep(w,w*.25,y)*(1.-smoothstep(.45,1.,x+n*.25));float core=smoothstep(w*.55,0.,y)*(1.-smoothstep(.1,.62,x));gl_FragColor=vec4((c*a+vec3(9.,8.,6.)*core)*k,min(1.,a+core)*k);}`}),
      star=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,vertexShader:side.vertexShader,fragmentShader:VN+`varying vec2 v;uniform float k,s;uniform vec3 c;void main(){vec2 p=v*2.-1.;float r=length(p),a=atan(p.y,p.x);float sp=pow(abs(cos(a*2.5+s*9.)),7.)*.75+pow(abs(cos(a*3.5+s*5.)),16.)*.45+.22;sp*=.7+.6*vn(vec2(a*3.,s*31.));float f=smoothstep(sp,sp*.12,r);float g=exp(-r*r*7.);gl_FragColor=vec4((c*(f*.8+g*.7)+vec3(9.,8.,6.)*pow(g,3.))*k,min(1.,f+g)*k);}`});
    const p=new THREE.PlaneGeometry(1,1).translate(0,.5,0).rotateX(Math.PI/2);for(let i=0;i<3;i++){const m=new THREE.Mesh(p,side);m.rotation.z=i*Math.PI/3;m.scale.set(.42,.42,1.15);g.add(m)}const m=new THREE.Mesh(new THREE.PlaneGeometry(.95,.95),star);m.position.z=.06;g.add(m);g.userData={u,star:m};g.visible=false;g.traverse(o=>{o.frustumCulled=false;o.renderOrder=8});scene.add(g);return g});
  const light=new THREE.PointLight('#ffb060',0,16,1.6);light.position.set(0,-50,0);scene.add(light);
  // ── 예광탄
  const TN=90,tg=new THREE.InstancedBufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));tg.setIndex([0,1,2,2,1,3]);const ta=new THREE.InstancedBufferAttribute(new Float32Array(TN*4),4),tb=new THREE.InstancedBufferAttribute(new Float32Array(TN*4),4),tc=new THREE.InstancedBufferAttribute(new Float32Array(TN*3),3);for(const[n,a]of[['iA',ta],['iB',tb],['iC',tc]]){a.setUsage(THREE.DynamicDrawUsage);tg.setAttribute(n,a)}
  const tm=new THREE.Mesh(tg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,vertexShader:`attribute vec4 iA,iB;attribute vec3 iC;varying vec2 v;varying vec3 c;void main(){v=vec2(position.x,position.y);c=iC;vec3 a=(viewMatrix*vec4(iA.xyz,1.)).xyz,b=(viewMatrix*vec4(iB.xyz,1.)).xyz;vec3 p=mix(a,b,position.y);vec3 d=normalize(b-a);vec3 s=normalize(cross(d,-p));float w=max(iA.w,-p.z*.0022);p+=s*position.x*w;gl_Position=projectionMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec2 v;varying vec3 c;void main(){float e=1.-abs(v.x);float a=pow(v.y,1.6)*smoothstep(1.,.96,v.y);gl_FragColor=vec4((c*e*e+vec3(7.)*pow(e,6.)*v.y)*a,a*e);}`}));tm.frustumCulled=false;tm.renderOrder=7;scene.add(tm);const TR=[];
  const tracer=(a,b,c,w=.028,sp=210,len=6.5)=>{if(TR.length>=TN)TR.shift();const d=V().subVectors(b,a),L=d.length();TR.push({a:a.clone(),d:d.normalize(),L,p:0,c,w,sp,len})};
  // ── 탄피
  const CN=hi?120:70,cg=new THREE.CylinderGeometry(.0085,.0095,.05,7),cs=new THREE.InstancedMesh(cg,new THREE.MeshStandardMaterial({color:'#e0a040',metalness:1,roughness:.28}),CN),C=[];cs.frustumCulled=false;cs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);cs.count=0;scene.add(cs);
  const q1=new THREE.Quaternion(),eu=new THREE.Euler(),M=new THREE.Matrix4(),one=V(1,1,1),va=V(),vb=V(),vc=V(),ray=V(),org=V();
  const casing=(p,r,big)=>{if(C.length>=CN)C.shift();const f=V(0,0,1).applyAxisAngle(V(0,1,0),hero.aimY||hero.ry);C.push({x:p.x,y:p.y,z:p.z,vx:r.x*rnd(3.4,2)+f.x*rnd(.4,-.9)+hero.vx*.6,vy:rnd(3.6,2.2),vz:r.z*rnd(3.4,2)+f.z*rnd(.4,-.9)+hero.vz*.6,a:rnd(6),b:rnd(6),va:rnd(28,-28),vb:rnd(28,-28),t:0,s:big?2.3:1.25,n:0})};
  // ── 겨누는 곳: 화면 한가운데에서 나간 줄. 적 가까이면 살짝 끌어당긴다
  S.target=V(0,1,0);S.lock=null;
  function aim(range,touch){cam.getWorldDirection(ray);org.copy(cam.position);let best=null,bs=touch?.15:.055;const hd=(hero.x-org.x)*ray.x+(hero.z-org.z)*ray.z;
    for(const u of G.foes){if(u.dead||u.st==='dead')continue;const y=u.y+u.h+(u.cav?1.7:1.15)*u.s;va.set(u.x-org.x,y-org.y,u.z-org.z);const l=va.length();if(l<hd+.3||l>range+hd)continue;const a=va.dot(ray)/l;if(a<.95)continue;const s=Math.acos(Math.min(1,a))-Math.min(.09,.42/l)+l*.0006-(u.T.big?.03:0)-(u===S.lock?.012:0);if(s<bs){bs=s;best=u}}
    S.lock=best;if(best)S.target.set(best.x,best.y+best.h+(best.cav?1.7:1.2)*best.s,best.z);else{// 땅에 닿는 곳
      let l=range+hd;for(let d=hd+2;d<range+hd;d+=1.5){va.copy(ray).multiplyScalar(d).add(org);if(va.y<H(va.x,va.z)+.05){l=d;break}}S.target.copy(ray).multiplyScalar(l).add(org)}return best}
  // 한 발이 지나가며 맞히는 적들
  function trace(a,d,L,def,mul){const hits=[];for(const u of G.foes){if(u.st==='dead'||u.dead&&u.h<=.05)continue;const x=u.x-a.x,z=u.z-a.z,t=x*d.x+z*d.z;if(t<.2||t>L)continue;const dx=x-d.x*t,dz=z-d.z*t,r=(u.cav?.95:u.T.big?.6:.46)*u.s;if(dx*dx+dz*dz>r*r)continue;const y=a.y+d.y*t-(u.y+u.h);if(y<-.3||y>(u.cav?2.9:2.1)*u.s)continue;hits.push([t,u])}hits.sort((p,q)=>p[0]-q[0]);return hits}
  const zap=(p,q)=>{let a=p.clone();const n=5;for(let i=1;i<=n;i++){const b=p.clone().lerp(q,i/n);if(i<n)b.add(V(rnd(.5,-.5),rnd(.5,-.5),rnd(.5,-.5)));if(TR.length>=TN)TR.shift();const d=V().subVectors(b,a);TR.push({a:a.clone(),d:d.clone().normalize(),L:d.length(),p:0,c:[2,4.5,9],w:.035,sp:0,len:9,life:.09});a=b}};
  function shoot(def,g,muz,mul=1,aimP=S.target){const d=V().subVectors(aimP,muz);const L0=d.length()||1;d.divideScalar(L0);const sp=def.spread*(S.aim>.5?.35:1)*(1+Math.min(1,S.heat)*.5);d.x+=rnd(sp,-sp);d.y+=rnd(sp,-sp)*.7;d.z+=rnd(sp,-sp);d.normalize();const L=def.range;let gl=L;for(let t=2;t<L;t+=1.2)if(muz.y+d.y*t<H(muz.x+d.x*t,muz.z+d.z*t)+.04){gl=t;break}
    const hits=trace(muz,d,Math.min(L,gl+1),def),pierce=def.gold?4:S.i===2?2:3;let end=gl,n=0;for(const[t,u]of hits){n++;const k=t>26?.75:1;const y=u.dead?0:X.hurt(u,def.dmg*mul*k*(G.awake>0?1.6:1)*rnd(1.1,.9)*(u.T.big?.62:1),d.x,d.z,def.push*(u.hp<=def.dmg?1.9:1),u.hp<=def.dmg*mul&&rnd()<.55?rnd(7.5,3.5):0,hero,true);if(u.dead&&u.h>0&&u.t>.1){u.kx+=d.x*1.5;u.kz+=d.z*1.5;u.vy=Math.max(u.vy,1.2)}
      const px=muz.x+d.x*t,py=muz.y+d.y*t,pz=muz.z+d.z*t;fx.spark(px,py,pz,(u.T.big?8:hi?7:5)+3*(G.grow?.T.g||0),-d.x*.35,-d.z*.35,S.i===2||S.i===3?0:1,6);if(n===1){fx.flash(px,py,pz,def.gold?1.1:.85,def.fl,.08);if(def.burn&&rnd()<.3)fx.S.add({x:px,y:py,z:pz,vx:0,vy:1.4,vz:0,L:.45,s:.5,gs:.4,a:.7,c:[2.6,1.2,.4],k:2,r:0,in:.1})}
      if(rnd()<.85)fx.D.add({x:px,y:py,z:pz,vx:d.x*1.4,vy:.5,vz:d.z*1.4,dr:2,L:.75,s:.26,gs:1.3,a:.42,c:[.60,.48,.36],k:0,r:rnd(6)});
      G.hitM=1;if(u.dead)G.hitM=1.6;if(n>=pierce||u.T.big){end=t;break}}
    const e=V(muz.x+d.x*end,muz.y+d.y*end,muz.z+d.z*end);tracer(muz,e,def.tr,(def.gold?.075:S.i===3?.10:.055)*(1+.45*(G.grow?.T.g||0)),S.i===3?130:210,S.i===3?6:9);
    if(n){say('thunk',{gain:.35,gap:.05,rate:rnd(1.2,.9)});G.stop=Math.max(G.stop,S.i===3?.05:0)}
    else if(end<L-1){// 땅에 박히면 흙이 튄다
      const y=H(e.x,e.z);if(rnd()<.7)fx.dust(e.x,y,e.z,2,.8,.9);for(let i=0;i<3;i++)fx.D.add({x:e.x,y:y+.05,z:e.z,vx:rnd(1.6,-1.6),vy:rnd(4.5,2),vz:rnd(1.6,-1.6),g:14,L:rnd(.6,.35),s:rnd(.07,.03),a:.95,c:[.24,.18,.12],k:3,r:rnd(6),pw:8});if(rnd()<.35)fx.spark(e.x,y+.1,e.z,2,0,0,1,5)}
    X.props?.(muz,d,end,def.dmg*mul);
    if(def.chain&&n){let from=hits[0][1],seen=new Set([from]);for(let k=0;k<def.chain;k++){let b=null,bd=30;for(const u of G.foes){if(u.dead||u.st==='dead'||seen.has(u))continue;const q=(u.x-from.x)**2+(u.z-from.z)**2;if(q<bd){bd=q;b=u}}if(!b)break;seen.add(b);zap(V(from.x,from.y+from.h+1.2,from.z),V(b.x,b.y+b.h+1.2,b.z));const l=Math.sqrt(bd)||1;X.hurt(b,def.dmg*.75*mul,(b.x-from.x)/l,(b.z-from.z)/l,2,0,hero,true);b.flash=1.3;fx.spark(b.x,b.y+1.2,b.z,4,0,0,0,5);from=b}if(rnd()<.4)say('zap',{gain:.35,gap:.06})}
    if(def.blast){fx.boom(e.x,Math.max(H(e.x,e.z)+.2,e.y),e.z,.62,[1.2,3.2,6]);fx.ring(e.x,e.z,def.blast*1.6,'#8fe0ff',.4);for(const u of G.foes){if(u.st==='dead')continue;const x=u.x-e.x,z=u.z-e.z,q=Math.hypot(x,z);if(q<def.blast)X.hurt(u,def.dmg*.7*mul*(1-q/def.blast*.4),x/(q||1),z/(q||1),9,rnd(8,5),hero,true)}X.shock(e.x,e.z,def.blast+3);G.shake=Math.max(G.shake,.5);say('boom2',at({x:e.x,z:e.z},{gain:.7}))}
    return n}
  function muzzle(k,g,def){const f=flashes[k],u=f.userData.u;f.visible=true;f.matrixAutoUpdate=false;const s=(S.i===3?1.75:def.gold?1.5:1)*rnd(1.2,.8)*(S.aim>.5?.6:1.05)*(1+.14*(G.grow?.T.g||0));f.matrix.copy(g.matrixWorld).multiply(M.makeTranslation(...def.muz)).multiply(M.makeRotationZ(rnd(6))).multiply(M.makeScale(s,s,s*rnd(1.3,.8)));f.matrixWorldNeedsUpdate=true;u.k.value=1.25;u.s.value=rnd(10);u.c.value.set(...def.fl);f.userData.t=.062}
  function pull(def,g,k=0,mul=1,tgt){g.updateMatrixWorld(true);const muz=V(...def.muz).applyMatrix4(g.matrixWorld);shoot(def,g,muz,mul,tgt);muzzle(k,g,def);
    const r=vc.set(-1,0,0).transformDirection(g.matrixWorld);casing(vb.copy(g.userData.eject).applyMatrix4(g.matrixWorld),r,S.i===3);
    light.position.copy(muz);light.color.setRGB(Math.min(1,def.fl[0]/8),Math.min(1,def.fl[1]/8),Math.min(1,def.fl[2]/8));light.intensity=S.i===3?95:46;
    if(rnd()<.55){const d=va.set(0,0,1).transformDirection(g.matrixWorld);fx.D.add({x:muz.x+d.x*.25,y:muz.y,z:muz.z+d.z*.25,vx:d.x*rnd(3,1.2),vy:rnd(.7,.2),vz:d.z*rnd(3,1.2),dr:2.4,L:rnd(1.1,.5),s:.16,gs:.95,a:.26,c:[.72,.70,.68],k:0,r:rnd(6),vr:rnd(1,-1),in:.08})}
    S.shots++;S.kick=Math.min(2.2,S.kick+def.kick);S.ky+=rnd(.5,-.5)*def.kick;S.heat=Math.min(1.25,S.heat+(S.i===3?.09:1.15/def.mag*(def.gold?9:1.5)));G.shake=Math.max(G.shake,S.i===3?.62:.2+.05*def.kick);say(def.snd,{gain:S.i===3?1:.62,rate:rnd(1.05,.96)});if(S.i!==1||S.shots%2)say('shell',{gain:.12,at:.35,rate:rnd(1.3,.8),gap:.09});if(S.shots%4===0)buzz(S.i===3?30:9)}
  function reload(){const d=GUNS[S.i];if(S.rl>0||S.ammo[S.i]>=d.mag||S.inf)return;S.rl=d.reload;S.rl0=d.reload;say('reload',{gain:.8,rate:1.22/Math.max(1,d.reload)})}
  const API={S,get,flashes,light,tracer,zap,pull,aim,reload,
    swap(i){if(i===S.i||i>3||i<0)return;S.i=i;S.rl=0;S.t=.22;S.heat*=.4;say('draw',{gain:.6,rate:1.2})},
    // want: 방아쇠를 당기고 있나, g: 손에 든 총
    tick(dt,want,g,ready){const d=GUNS[S.i];S.last+=dt;S.t-=dt;S.spin+=((want&&ready?1:0)-S.spin)*(1-Math.exp(-(want?9:2.2)*dt));if(d.spin)g.userData.bar.rotation.z+=S.spin*34*dt;
      if(S.rl>0){S.rl-=dt;if(S.rl<=0){S.ammo[S.i]=d.mag;S.rl=0;say('reloaded',{gain:.6})}}
      else if(want&&ready){if(S.ammo[S.i]<=0){reload()}else if(!d.spin||S.spin>.55){let n=0;while(S.t<=0&&n<3){n++;S.t+=1/(d.rate*(G.awake>0?1.4:1));if(!S.inf)S.ammo[S.i]--;S.last=0;pull(d,g);if(S.ammo[S.i]<=0)break}}}
      if(S.t<0)S.t=0;g.userData.heat.value=S.heat},
    after(dt){S.heat=Math.max(0,S.heat-dt*(S.last>.25?.38:.05));S.kick*=Math.exp(-13*dt);S.ky*=Math.exp(-9*dt);light.intensity*=Math.exp(-38*dt);if(light.intensity<.5)light.intensity=0;for(const f of flashes)if(f.visible){f.userData.t-=dt;f.userData.u.k.value=Math.min(1.25,Math.max(0,f.userData.t/.045));if(f.userData.t<=0)f.visible=false}
      // 뜨거운 총열에서 오르는 연기
      if(S.heat>.45&&S.last>.12&&hero.mode==='gun'&&Math.random()<dt*22){const g=get(S.i),p=va.set(...GUNS[S.i].muz).applyMatrix4(g.matrixWorld);fx.D.add({x:p.x,y:p.y,z:p.z,vx:.15,vy:rnd(1,.5),vz:0,dr:.6,L:rnd(1.6,.8),s:.05,gs:.5,a:.3,c:[.8,.79,.78],k:0,r:rnd(6),vr:rnd(1,-1),in:.1})}
      let n=0;for(let i=TR.length-1;i>=0;i--){const o=TR[i];if(o.life!=null){o.life-=dt;if(o.life<0)TR.splice(i,1)}else{o.p+=o.sp*dt;if(o.p-o.len>o.L)TR.splice(i,1)}}
      for(const o of TR){const e=o.life!=null?o.L:Math.min(o.L,o.p+3),s=o.life!=null?0:Math.max(0,Math.min(e,o.p-o.len));ta.setXYZW(n,o.a.x+o.d.x*s,o.a.y+o.d.y*s,o.a.z+o.d.z*s,o.w);tb.setXYZW(n,o.a.x+o.d.x*e,o.a.y+o.d.y*e,o.a.z+o.d.z*e,0);tc.setXYZ(n,...o.c);n++}tg.instanceCount=n;tm.visible=n>0;ta.needsUpdate=tb.needsUpdate=tc.needsUpdate=true;
      n=0;for(let i=C.length-1;i>=0;i--)if((C[i].t+=dt)>3.2)C.splice(i,1);for(const o of C){const fl=H(o.x,o.z)+.012;if(o.n<4){o.vy-=11*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.a+=o.va*dt;o.b+=o.vb*dt;if(o.y<fl){o.y=fl;o.vy*=-.38;o.vx*=.5;o.vz*=.5;o.va*=.4;o.vb*=.3;o.n++;if(o.n>2){o.b=Math.PI/2;o.n=4}}}q1.setFromEuler(eu.set(o.b,o.a,0,'YXZ'));cs.setMatrixAt(n++,M.compose(va.set(o.x,o.y,o.z),q1,vb.setScalar(o.s)))}cs.count=n;cs.visible=n>0;cs.instanceMatrix.needsUpdate=true}};
  return API}
