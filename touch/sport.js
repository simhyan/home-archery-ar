// 야구·축구·농구가 함께 쓰는 뼈대: 경기장에 선 선수 그림, 공, 화면 위 표시, 두 사람이 번갈아 하는 대결의 진행과 통신.
// 방장 폰이 판정한다. 공격(던지기·차기)과 수비(치기·막기)는 각자 폰에서 시각을 재어 보내므로 통신이 조금 늦어도 공평하다.
import * as THREE from 'three';
import {capPR} from './gq.js';
import {createSportSound} from './sport-sound.js';
import {floodShadow} from './venue.js';
import {createBaseball} from './baseball.js';
import {createSoccer} from './soccer.js';
import {createBasket} from './basket.js';
export const SPORTS=['baseball','soccer','basket'];
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),num=v=>Number.isFinite(v)?v:0,r3=v=>Math.round(v*1000)/1000,mix=(a,b,k)=>a+(b-a)*k,ease=k=>k*k*(3-2*k);
export const gauss=(s=1)=>{let t=0;for(let i=0;i<6;i++)t+=Math.random();return(t-3)*1.41*s};
const MAKE={baseball:createBaseball,soccer:createSoccer,basket:createBasket},CLOCK=15;

export function createSport({imp,scene,camera,lights,getAc,buzz,send,popText,el}){
  const root=new THREE.Group();root.visible=false;scene.add(root);const snd=createSportSound(getAc),games={},tex={},cvs=el.cv,g2=cvs.getContext('2d');
  let cur=null,key='',me=0,count=1,level=1,isHost=true,round=-1,seats=null,on=false,hushed=false,photo=false;
  // ---------- 그림과 도구 ----------
  const loader=new THREE.TextureLoader(),loads={};
  const K={imp,THREE,camera,snd,buzz,tex,el,get me(){return me},get level(){return level},get photo(){return photo},get count(){return count},get net(){return el.net()},get tour(){return!!seats},name:i=>el.name(seats?seats[i]:i),pop:t=>popText(t),cpu:i=>isCpu(i),
    act:a=>deed('a',a),reply:d=>deed('d',d),post:m=>post(m),finish:r=>{if(isHost&&!ended){ended=true;send({t:'fin',r})}},
    // 선수: 8칸짜리 그림판. 늘 카메라를 보고 선다
    actor(name,tall,flood=false){const sheet=n=>{const t=tex[n].clone();t.needsUpdate=true;t.repeat.set(.25,.5);return t},ts={},u={uJ:{value:new THREE.Color()},uK:{value:0},uS:{value:1}};let t=ts[name]=sheet(name);const mt=new THREE.MeshBasicMaterial({map:t,transparent:true,alphaTest:.25,side:THREE.DoubleSide}),m=new THREE.Mesh(new THREE.PlaneGeometry(tall*.75,tall).translate(0,tall*(.5-12/512),0),mt);
      // 유니폼 색(살색 계열이 아닌 또렷한 색)과 살색을 사람마다 바꾼다
      mt.onBeforeCompile=q=>{Object.assign(q.uniforms,u);q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uJ;uniform float uK,uS;').replace('#include <map_fragment>',`#include <map_fragment>
        if(uK>0.||uS!=1.){vec3 c=pow(max(diffuseColor.rgb,0.),vec3(.4545));float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),d=hi-lo,st=d/max(hi,.001),h=d<.001?0.:hi==c.r?mod((c.g-c.b)/d,6.):hi==c.g?(c.b-c.r)/d+2.:(c.r-c.g)/d+4.;
          float warm=smoothstep(.1,.2,h)*(1.-smoothstep(.85,1.,h));diffuseColor.rgb=mix(diffuseColor.rgb,uJ*pow(clamp(hi/.55,0.,1.25),2.2),uK*(1.-warm)*smoothstep(.17,.3,st)*smoothstep(.03,.1,d));diffuseColor.rgb*=mix(1.,uS,warm*smoothstep(.16,.28,st));}`)};
      const sh=new THREE.Mesh(new THREE.CircleGeometry(tall*.22,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:K.blob(),transparent:true,depthWrite:false,opacity:.6})),o=new THREE.Group();o.add(sh,m);sh.position.y=.012;sh.scale.set(1.25,1,.7);if(flood)o.add(floodShadow(tall));
      const a={o,m,sh,c:-1,w:1,cell(c){if(a.c===c)return;a.c=c;t.offset.set((c%4)*.25,c<4?.5:0)},at(x,z,y=0){o.position.set(x,0,z);m.position.y=y;return a},face(){m.rotation.y=Math.atan2(camera.position.x-o.position.x,camera.position.z-o.position.z)},
        look({sheet:n=name,team=null,skin=1,w=1,h=1}){t=ts[n]??=sheet(n);mt.map=t;u.uK.value=team?1:0;if(team)u.uJ.value.set(team);u.uS.value=skin;a.w=w;m.scale.set(w,h,1);a.c=-1;return a}};a.cell(0);actors.push(a);return a},
    blob(){if(tex._blob)return tex._blob;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,32);q.addColorStop(0,'#000');q.addColorStop(.5,'#0009');q.addColorStop(1,'#0000');g.fillStyle=q;g.fillRect(0,0,64,64);return tex._blob=new THREE.CanvasTexture(c)},
    canvas(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep)}return t},
    // 바닥: 그린 그림에 잔디나 나무 결을 겹쳐 가까이서도 흐리지 않다
    ground(t,w,h,grain,size){const m=new THREE.MeshBasicMaterial({map:t,transparent:true});if(grain){tex[grain].wrapS=tex[grain].wrapT=THREE.RepeatWrapping;m.onBeforeCompile=s=>{s.uniforms.uG={value:tex[grain]};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vW;varying float vD;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;vD=-mvPosition.z;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vW;varying float vD;uniform sampler2D uG;').replace('#include <map_fragment>',`#include <map_fragment>\nfloat q=dot(texture2D(uG,vW/${size.toFixed(2)}).rgb,vec3(.333));diffuseColor.rgb*=mix(1.,.5+q*10.,1.-smoothstep(14.,75.,vD))*1.12;`)}}
      const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h).rotateX(-Math.PI/2),m);o.renderOrder=-5;return o},
    // 관중석: 둥글게 두른 그림
    bowl(name,R,H,y,rep,arc=Math.PI*2){const t=tex[name];t.wrapS=THREE.MirroredRepeatWrapping;t.repeat.set(rep,1);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;const m=new THREE.Mesh(new THREE.CylinderGeometry(R,R,H,64,1,true,Math.PI-arc/2,arc),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,depthWrite:false,fog:false}));m.position.y=y+H/2;m.renderOrder=-10;return m},
    ball(r,t){const m=new THREE.Mesh(new THREE.SphereGeometry(r,24,16),new THREE.MeshStandardMaterial({map:t,roughness:.55})),s=new THREE.Mesh(new THREE.CircleGeometry(r*1.7,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:K.blob(),transparent:true,depthWrite:false,opacity:.7})),tail=[];
      const o=new THREE.Group();o.add(m,s);for(let i=0;i<12;i++){const q=new THREE.Sprite(new THREE.SpriteMaterial({map:K.glow(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));tail.push(q);o.add(q)}
      const b={o,m,r,p:m.position,seen:true,hot:0,hist:[],put(x,y,z){m.position.set(x,y,z)},reset(){b.hist.length=0},
        step(dt,spin,min=0){const d=camera.position.distanceTo(m.position),k=Math.max(1,d*min/r);m.scale.setScalar(k);m.visible=b.seen;s.visible=b.seen&&m.position.y<9;s.position.set(m.position.x,.015,m.position.z);s.scale.setScalar(k*(1+m.position.y*.12));s.material.opacity=.75/(1+m.position.y*.6);m.rotateOnWorldAxis(AX,spin*dt);
          b.hist.unshift(m.position.clone());if(b.hist.length>13)b.hist.pop();tail.forEach((q,i)=>{const h=b.hist[i+1];q.visible=!!h&&b.seen;if(!h)return;q.position.copy(h);const a=1-i/12;q.scale.setScalar(r*k*2.6*a);q.material.opacity=(b.hot?.55:.2)*a*Math.min(1,h.distanceTo(m.position)/r/3);q.material.color.set(b.hot?b.hot:0xffffff)})}};return b},
    glow(){if(tex._glow)return tex._glow;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,1,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.35,'#fff9');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(0,0,64,64);return tex._glow=new THREE.CanvasTexture(c)},
    flash(p,size=1,color='#fff3c4'){const q=sparks.find(s=>s.t<=0)||sparks[0];q.s.position.copy(p);q.s.material.color.set(color);q.t=q.d=.28;q.z=size},
    // 흙먼지나 잔디 조각
    puff(x,y,z,n=10,color='#c9a77c',v=1.6){for(let i=0;i<n;i++){const q=bits[bi++%bits.length];q.p.set(x,y,z);q.v.set((Math.random()-.5)*v,Math.random()*v,(Math.random()-.5)*v);q.t=q.d=.5+Math.random()*.4;q.s.material.color.set(color)}},
    fov(min,wide){const a=camera.aspect,f=Math.max(min,2*Math.atan(Math.tan(wide*Math.PI/360)/a)*180/Math.PI);return Math.min(76,f)},
    cam(x,y,z,tx,ty,tz,fov,k=1){const c=K.c;if(k>=1){c.p.set(x,y,z);c.t.set(tx,ty,tz);c.f=fov}else{c.p.lerp(v1.set(x,y,z),k);c.t.lerp(v1.set(tx,ty,tz),k);c.f+=(fov-c.f)*k}},c:{p:new THREE.Vector3(0,2,5),t:new THREE.Vector3(),f:40},shake:0,
    px(x,y,z){v1.set(x,y,z).project(camera);return[(v1.x+1)/2*W,(1-v1.y)/2*H]},
    // 누른 자리가 z=평면의 어디인지
    onPlane(px,py,z){ray.setFromCamera(v2.set(px/innerWidth*2-1,1-py/innerHeight*2),camera);const o=ray.ray.origin,d=ray.ray.direction,t=(z-o.z)/d.z;return[o.x+d.x*t,o.y+d.y*t]},
    ring(x,y,r,color,w=4,a=1){r=Math.max(1,r);g2.globalAlpha=a;g2.lineWidth=w+3;g2.strokeStyle='#0008';g2.beginPath();g2.arc(x,y,r,0,7);g2.stroke();g2.lineWidth=w;g2.strokeStyle=color;g2.stroke();g2.globalAlpha=1},
    text(t,x,y,s,color='#fff',align='center'){g2.font=`900 ${s}px "Noto Sans KR","Malgun Gothic",sans-serif`;g2.textAlign=align;g2.lineWidth=s*.28;g2.lineJoin='round';g2.strokeStyle='#000b';g2.strokeText(t,x,y);g2.fillStyle=color;g2.fillText(t,x,y)},
    say(t){if(el.say.textContent!==t)el.say.textContent=t;el.say.hidden=!t},hud(h){if(el.top.dataset.h!==h){el.top.dataset.h=h;el.top.innerHTML=h}},bar(id){el.root.dataset.bar=id||''},esc:t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';')};
  const AX=new THREE.Vector3(1,0,0),v1=new THREE.Vector3(),v2=new THREE.Vector2(),ray=new THREE.Raycaster(),actors=[],sparks=[],bits=[];let bi=0,W=1,H=1,fx=null;
  function makeFx(){fx=new THREE.Group();root.add(fx);for(let i=0;i<5;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:K.glow(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));s.visible=false;fx.add(s);sparks.push({s,t:0,d:1,z:1})}
    for(let i=0;i<40;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:K.glow(),transparent:true,depthWrite:false}));s.visible=false;fx.add(s);bits.push({s,p:s.position,v:new THREE.Vector3(),t:0,d:1})}}
  const lamp=new THREE.Group();{const a=new THREE.DirectionalLight(0xffffff,2.6),b=new THREE.AmbientLight(0xffffff,1.5);a.position.set(2,8,6);lamp.add(a,b);root.add(lamp)}

  // ---------- 불러오기 ----------
  const use=k=>{if(MAKE[k])key=k};
  const need=k=>MAKE[k].ART,ready=()=>!!games[key];
  function load(p=()=>{}){const k=key;if(games[k]){p(1);return Promise.resolve()}if(loads[k]){loads[k].tell=p;return loads[k].job}const L=loads[k]={tell:p},A=need(k);let n=0;
    L.job=Promise.all([snd.load(),...A.map(async a=>{const t=await loader.loadAsync(a.includes('/')?`art/${a}.webp`:`art/sport/${a}.webp`);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;tex[a]=t;L.tell(Math.min(.98,++n/A.length))})]).then(()=>{if(!fx)makeFx();const G=MAKE[k](K);G.root=new THREE.Group();G.build(G.root);G.root.visible=false;root.add(G.root);games[k]=G;L.tell(1)}).catch(e=>{delete loads[k];throw e});return L.job}

  // ---------- 대결 진행 ----------
  let D=null,view=null,seq=0,T=0,phase='',A=null,R=null,hostT=0,cpuD=null,cpuA=0,busy=false,ended=false;const gone=new Set();
  // 토너먼트에서는 seats가 두 자리의 번호이고, isHost는 그 경기의 심판 폰인지를 뜻한다
  const isCpu=i=>(seats?el.bot(seats[i]):i>=count||el.off(i))||gone.has(i);
  const post=m=>{if(isHost)onInput(me,m);else send({t:'qi',r:round,...m})},all=m=>{if(el.net())send({t:'qs',r:round,...m})};
  const deed=(k,v)=>{if(busy&&k==='a'||!cur)return;if(k==='a')busy=true;post({k,s:seq,v})};
  function begin(r,host,n,i,lv,g,pair=null){use(g);stop(true);if(!games[key])return;seats=pair;cur=games[key];round=r;isHost=host;me=i;count=n;level=lv;on=true;hushed=ended=false;gone.clear();root.visible=cur.root.visible=true;for(const k in games)games[k].root.visible=games[k]===cur;D=view=A=R=null;seq=0;phase='';T=0;K.shake=0;el.root.dataset.g=key;
    snd.start(key);cur.begin(i,n);if(cur.duel){if(isHost)next(true);else post({k:'hi'})}else if(!isHost)post({k:'hi'});size()}
  function next(first){if(first)D=cur.fresh(round);else if(D.over)return end();cur.turn(D);seq++;hostT=0;cpuD=null;cpuA=isCpu(D.att)?1.5+Math.random()*1.3:0;const m={k:'t',s:seq,d:D};all(m);apply(m)}
  function end(){if(ended)return;ended=true;send({t:'fin',r:cur.rank(D)})}
  // 방장 폰에 들어온 것
  function onInput(i,m){if(!isHost||!on||m.r!=null&&m.r!==round)return;if(m.q){gone.add(i);return}if(m.k==='hi'){gone.delete(i);if(cur.duel&&D){all({k:'t',s:seq,d:D,late:1})}else cur.hello?.(all);return}
    if(!cur.duel)return cur.input(i,m,all);if(m.s!==seq)return;
    if(m.k==='a'&&phase==='t'&&i===D.att&&!isCpu(i)&&m.v)attack(m.v);else if(m.k==='d'&&phase==='a'&&i===D.def&&!R&&!isCpu(i))judge(m.v)}
  function attack(v){const a=cur.clean(D,v),m={k:'a',s:seq,a};hostT=0;all(m);apply(m);cpuD=isCpu(D.def)?cur.cpuDef(D,a,level):null}
  function judge(v){const d=JSON.parse(JSON.stringify(D)),r=cur.judge(d,A,v&&typeof v==='object'?v:null);D=d;const m={k:'r',s:seq,v:r,d};all(m);apply(m);hostT=0}
  // 모든 폰에서 그대로 따라 그린다
  function apply(m){if(m.k==='t'){if(m.late&&m.s===seq&&phase)return;seq=m.s;phase='t';T=0;A=R=null;busy=false;if(m.d)view=m.d;cur.onTurn(view,m.late)}else if(m.k==='a'){if(phase!=='t')return;phase='a';T=0;A=m.a;cur.onAct(A,view)}else if(m.k==='r'){R=m.v;R.next=m.d}}
  function onState(m){if(!on||m.r!==round||isHost)return;if(cur.duel)apply(m);else cur.state(m)}
  function hostStep(dt){hostT+=dt;if(phase==='t'){if(cpuA&&hostT>cpuA)attack(cur.auto(D,level));else if(hostT>(isCpu(D.att)?3:CLOCK))attack(cur.auto(D,0))}
    else if(phase==='a'&&!R){if(cpuD&&hostT>=cpuD.at)judge(cpuD.d);else if(!cpuD&&isCpu(D.def))cpuD=cur.cpuDef(D,A,level);else if(hostT>cur.len(A)+2.2)judge(null)}
    else if(phase==='a'&&R&&(cur.shown||0)>R.show){if(isHost)next()}}

  // ---------- 매 화면 ----------
  function size(){W=innerWidth;H=innerHeight;const d=Math.max(.4,Math.min(2,devicePixelRatio||1,capPR(W,H)));if(cvs.width!==Math.round(W*d)||cvs.height!==Math.round(H*d)){cvs.width=Math.round(W*d);cvs.height=Math.round(H*d)}g2.setTransform(d,0,0,d,0,0)}
  function update(dt,o){photo=o.photo;if(!on){if(root.visible&&!hushed)root.visible=false;return}lights.forEach(l=>l.visible=false);T+=dt;
    if(cur.duel&&isHost&&!hushed)hostStep(dt);if(cur.env)cur.env.visible=!photo;size();g2.clearRect(0,0,W,H);
    const p=R&&phase==='a'&&T>=cur.len(A)?R:null;cur.update(dt,{T,phase,a:A,r:p,pre:phase==='a'?R:null,d:view,host:isHost,commit(){if(R?.next)view=R.next},left:phase==='t'&&view&&view.att===me&&!isCpu(me)?CLOCK-T:99});
    const c=K.c;K.shake=Math.max(0,K.shake-dt*2.2);const s=K.shake*K.shake*.12;camera.position.copy(c.p).add(v1.set((Math.random()-.5)*s,(Math.random()-.5)*s,0));camera.up.set(0,1,0);camera.lookAt(c.t);if(Math.abs(camera.fov-c.f)>.01){camera.fov=c.f;camera.updateProjectionMatrix()}camera.updateMatrixWorld();
    for(const a of actors)a.face();for(const q of sparks){q.t-=dt;q.s.visible=q.t>0;if(q.t>0){const u=q.t/q.d;q.s.scale.setScalar(q.z*(1.5-u*.8));q.s.material.opacity=u}}
    for(const q of bits){q.t-=dt;q.s.visible=q.t>0;if(q.t>0){q.v.y-=5*dt;q.p.addScaledVector(q.v,dt);if(q.p.y<.03){q.p.y=.03;q.v.multiplyScalar(.5)}q.s.scale.setScalar(.07+.1*(1-q.t/q.d));q.s.material.opacity=q.t/q.d*.7}}
    if(!hushed)cur.draw(g2,W,H,{T,phase,a:A,r:p,d:view})}
  const hush=()=>{hushed=true;on=false;cur?.up?.(-1,-1,true);g2.clearRect(0,0,W,H);K.say('');K.bar('');snd.stop(1.2)};
  function stop(keep){on=false;round=-1;hushed=false;root.visible=false;g2.clearRect(0,0,W,H);K.say('');K.bar('');snd.stop(.3);if(!keep)lights.forEach(l=>l.visible=true)}
  const live=()=>on&&!hushed;
  return{root,snd,use,load,ready,begin,update,stop,hush,onInput,onState,get round(){return round},get on(){return on},get game(){return cur},get dbg(){return{D,view,phase,T,A,R,seq,isHost,ended}},K,
    down:(x,y)=>live()&&cur.down?.(x,y,{T,phase,a:A,d:view}),move:(x,y)=>live()&&cur.move?.(x,y),up:(x,y,c)=>live()&&cur.up?.(x,y,c,{T,phase,a:A,d:view}),press:k=>live()&&cur.press?.(k,{T,phase,a:A,d:view}),power:v=>live()&&cur.power?.(v,{T,phase,a:A,d:view}),
    over:w=>snd.play(w?'win':'lose'),leave(){if(!isHost)send({t:'qi',r:round,q:1});else if(on&&cur&&!ended)end()}}}
