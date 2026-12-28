// 털색 굽기: 털색 값(유전자에서 나온 것)을 말 몸의 그림 한 장으로 그린다
import * as THREE from 'three';
export const rngOf=s=>{s=(s|0)||1;return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export const lin=h=>new THREE.Color(h);
const NOISE=`float h1(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 h3(vec3 p){return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.5+vn(p*2.1+3.1)*.28+vn(p*4.3+7.7)*.15+vn(p*8.7+1.3)*.07;}
vec3 cell(vec3 x){vec3 n=floor(x),f=fract(x);float a=9.,b=9.,id=0.;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 g=vec3(i,j,k),o=h3(n+g),r=g+o*.86+.07-f;float d=dot(r,r);if(d<a){b=a;a=d;id=o.x;}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}`;
const U=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{value:v}]));
const NUM=['ptA','gray','gdap','flea','roan','dun','tob','frame','sab','spl','leo','leoS','wht','sooty','dap','mealy'],COL=['body','top','bel','pt','muz','skin'];
let mat,scene,cam,dil,dilScene,R;
export function initBake(renderer,D){R=renderer;
 const g=new THREE.BufferGeometry(),A=(n,a,s,nn)=>g.setAttribute(n,new THREE.BufferAttribute(a,s,nn));A('position',D.P,3);A('nrm',D.N,3);A('flow',D.T,3);A('uv',D.U,2);A('msk',D.C,4,true);g.setIndex(new THREE.BufferAttribute(D.I.slice(0,D.ih),1));
 const u={legs:new THREE.Vector4,face:new THREE.Vector4,bald:0,seed:new THREE.Vector3};for(const k of NUM)u[k]=0;for(const k of COL)u[k]=new THREE.Color;
 mat=new THREE.ShaderMaterial({side:2,depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:U(u),
 vertexShader:`attribute vec3 nrm,flow;attribute vec4 msk;varying vec3 p,n,fl;varying vec4 m;void main(){p=position;n=nrm;fl=flow;m=msk;gl_Position=vec4(uv*2.-1.,0.,1.);}`,
 fragmentShader:`varying vec3 p,n,fl;varying vec4 m;uniform vec3 body,top,bel,pt,muz,skin,seed;uniform float ptA,gray,gdap,flea,roan,dun,tob,frame,sab,spl,leo,leoS,wht,sooty,dap,mealy,bald;uniform vec4 legs,face;${NOISE}
 const vec3 WH=vec3(.56,.55,.54);
 void main(){vec3 N=normalize(n),s=p+seed;float y=p.y,z=p.z,ax=abs(p.x);
  float lg=smoothstep(1.02,.86,y),hind=step(z,-.3),nz=fb(s*9.),nf=fb(s*34.),n2=fb(s*3.2);
  float head=smoothstep(.98,1.12,z)*smoothstep(1.4,1.55,y),neck=smoothstep(.45,.7,z)*smoothstep(1.35,1.55,y);
  float strand=vn(vec3(dot(s,vec3(1,.2,0))*420.,dot(s,vec3(0,1,-.45))*420.,dot(s,fl)*60.));
  /* 몸통 바탕: 등은 짙게, 배는 옅게 */
  float up=smoothstep(1.15,1.62,y+(n2-.5)*.25)*(1.-head)*(.45+.55*max(N.y,0.));
  float under=smoothstep(.15,-.75,N.y)*smoothstep(.75,1.,y)+smoothstep(.16,.0,ax)*lg*smoothstep(.55,.95,y)*.6;
  vec3 c=mix(body,top,clamp(up*(.55+sooty*1.1)+sooty*.35*smoothstep(.35,.75,n2),0.,1.));
  c=mix(c,bel,clamp(under*(.45+mealy*.5),0.,1.));c*=.93+.16*nz;c*=.96+.08*strand;
  /* 사과무늬 */
  vec3 dw=s+.050*vec3(vn(s*13.),vn(s*16.+5.),vn(s*16.+9.))+.012*vec3(nf,nz,nf);vec3 dv=cell(dw*vec3(18.5,18.5,16.));float ring=smoothstep(mix(.42,.62,dv.z),.12,dv.x+(nz-.5)*.22+(nf-.5)*.22)*smoothstep(.0,.22,dv.y-dv.x)*(.35+.65*dv.z)*smoothstep(.26,.56,fb(s*4.+2.)+.06);float barrel=smoothstep(.95,1.2,y)*(1.-head)*(1.-smoothstep(.55,.95,z)*.75)*smoothstep(1.8,1.55,y);
  c=mix(c,mix(c*.80,c*1.22+.006,ring),dap*barrel);
  /* 검은 다리 끝 */
  float ph=(hind>.5?.66:.60)+(nz-.5)*.22+(nf-.5)*.08;float pm=smoothstep(ph+.16,ph-.10,y);c=mix(c,pt*(.9+.2*strand),pm*ptA);
  c=mix(c,pt,smoothstep(2.10,2.17,y)*ptA*.75);
  /* 던: 등줄, 다리 줄 */
  if(dun>0.){float ds=smoothstep(.028+.006*nz,.014,ax)*step(.35,N.y)*(1.-head);ds=max(ds,smoothstep(.03,.015,ax)*smoothstep(-.86,-.95,z)*step(1.3,y));
   float br=smoothstep(.15,.5,sin((y+.6*ax+.03*n2)*95.))*smoothstep(.50,.58,y)*smoothstep(.95,.8,y)*smoothstep(.35,.6,nz);float fm=head*smoothstep(1.95,1.75,y)*.35;
   float wb=smoothstep(.06,.0,abs(z-.36+(ax-.1)*.25))*smoothstep(1.35,1.55,y)*smoothstep(1.8,1.7,y)*.5;c=mix(c,pt*1.2,clamp(ds+br*.6+fm+wb,0.,1.)*dun);}
  /* 주둥이, 눈가 */
  float mz=m.r*smoothstep(1.75,1.62,y),ey=m.r*smoothstep(1.75,1.8,y)*smoothstep(1.95,1.93,y);c=mix(c,muz,smoothstep(.2,1.05,mz+head*smoothstep(1.66,1.56,y)*.35)*.92);c=mix(c,muz*.8,smoothstep(.2,.9,ey));
  if(mealy>0.)c=mix(c,bel*1.05,mealy*head*smoothstep(1.74,1.66,y)*smoothstep(.75,.2,m.r));
  if(roan>0.){float rm=(1.-head*.92)*smoothstep(.62,.86,y)*(1.-smoothstep(.75,1.02,z)*.7);float hr=vn(vec3(s.x*260.,s.y*150.,s.z*90.))*.6+vn(s*70.)*.4;c=mix(c,WH*.9,roan*rm*smoothstep(.36,.66,hr+(nz-.5)*.5)*.74);}
  if(gray>0.){float slow=lg*.95*smoothstep(1.0,.6,y)+smoothstep(-.5,-.9,z)*.16*(1.-lg)-head*.35-neck*.1+(n2-.5)*.35;float g=clamp(gray*1.35-slow*(1.-gray)*1.1,0.,1.);vec3 gc=mix(c*.75+.02,WH,g);
   gc=mix(gc,mix(gc*vec3(.56,.59,.65),min(gc*1.12+.02,WH),ring),gdap*(barrel*.9+.1)*(1.-head*.9)*(1.-smoothstep(.75,1.,gray)));gc=mix(gc,muz*.9,smoothstep(.2,.9,m.r)*.9);gc=mix(gc,gc*vec3(.62,.64,.68),smoothstep(1.72,1.58,y)*head*.8*(1.-m.r));
   vec3 fv=cell(s*52.);gc=mix(gc,body*.9,flea*smoothstep(.30,.12,fv.x)*step(.62,fv.z));c=gc*(.97+.06*strand);}
  /* 흰 무늬 */
  float w=wht>0.?1.:0.;
  if(tob>0.){float t=vn(s*vec3(2.1,1.7,2.3)+11.)*.72+vn(s*4.6+5.)*.28+(fb(s*16.)-.5)*.05;float b=smoothstep(.505,.492,t+(.52-tob)*.5)*(1.-head);b*=smoothstep(.10,.16,length((vec2(z,y)-vec2(-.50,1.24))*vec2(1.,.9)));w=max(w,max(b,smoothstep(.80+.1*n2,.77+.1*n2,y)));}
  if(frame>0.){float side=smoothstep(.25,.55,abs(N.x))*smoothstep(1.66,1.5,y+(nz-.5)*.2)*smoothstep(.98,1.10,y);float t=fb(s*vec3(2.,3.4,2.6)+4.);w=max(w,smoothstep(.47,.50,t+(frame-.5)*.3+(nf-.5)*.10)*side*(1.-head));}
  if(sab>0.){float t=y+(fb(s*7.)-.5)*.75+(nf-.5)*.22;float lim=mix(.75,1.22,sab);float b=smoothstep(lim+.03,lim-.03,t)*(1.-head);float sp=smoothstep(.56,.60,fb(s*13.))*smoothstep(lim+.35,lim,t)*(1.-head);w=max(w,max(b,sp*.9));}
  if(spl>0.){float lim=mix(.62,1.12,spl)+(n2-.5)*.18;w=max(w,smoothstep(lim+.012,lim-.012,y)*(1.-head));}
  if(leo>0.){float ex=mix(-.62,1.6,leo);float t=z*.9-(y-1.5)*.25+(fb(s*5.)-.5)*.35;float bk=smoothstep(ex+.05,ex-.10,t)*mix(1.,smoothstep(.55,.9,y),.9)*(1.-head*smoothstep(1.,.8,leo));bk=max(bk,step(.97,leo)*(1.-smoothstep(.65,.5,y)*.5));
   vec3 sv=cell(s*vec3(9.5,9.5,8.2)+n2*.5);float r=mix(.20,.40,sv.z);float sp=smoothstep(r+.05,r-.03,sv.x+(nz-.5)*.10)*step(.22,sv.z);vec3 sw=cell(s*21.+3.);sp=max(sp,smoothstep(.30,.22,sw.x+(nz-.5)*.1)*step(.80,sw.z))*leoS;w=max(w,bk*(1.-sp));w=max(w,smoothstep(.60,.72,fb(s*60.))*.35*(1.-bk)*leo);}
  float L=p.x>0.?(hind>.5?legs.z:legs.x):(hind>.5?legs.w:legs.y);if(L>0.){float lim=L+(nz-.5)*.10+(nf-.5)*.05+(hind>.5?.02:0.);w=max(w,smoothstep(lim+.012,lim-.016,y));}
  /* 얼굴: v 이마에서 코로, u 옆으로 */
  if(head>.0){vec2 q=vec2(y-1.985,z-1.185);float v=dot(q,vec2(-.90,.44)),fr=dot(N,normalize(vec3(0.,.42,.9)));float u=(p.x+(nz-.5)*.018+.006*sin(v*23.+seed.x*9.));float fw=smoothstep(.12,.35,fr);
   float st=smoothstep(1.12,.62,length(vec2(u/.026,(v-.055)/.044))/max(face.x,.01)+(nf-.5)*.9+(nz-.5)*.5)*step(.01,face.x);
   float wd=face.y*(1.+.25*sin(v*11.+seed.y*7.))*mix(1.,.8,smoothstep(.1,.3,v));float bl=smoothstep(wd+.004,wd-.004,abs(u)+(nf-.5)*.012)*smoothstep(-.02,.03,v)*smoothstep(face.z+.02,face.z-.02,v)*step(.002,face.y);
   float sn=smoothstep(1.1,.9,length(vec2(u/.022,(v-.43)/.035))/max(face.w,.01)+(nf-.5)*.3)*step(.01,face.w);
   float bd=bald*smoothstep(-.35,-.15,fr+(nz-.5)*.2-.35*(1.-bald))*smoothstep(2.05,1.98,y);w=max(w,max(max(st,max(bl,sn))*fw,bd)*head);}
  w=clamp(w,0.,1.);
  vec3 wc=WH*(.95+.06*strand)*(.97+.06*nz);wc=mix(wc,skin,smoothstep(.25,.95,m.r)*.85);wc=mix(wc,skin*1.08,head*smoothstep(1.60,1.53,y)*.4);
  c=mix(c,wc,w);c*=1.-.14*w*(1.-w)*4.;
  float er=smoothstep(1.99,2.025,y)*smoothstep(1.03,1.07,z),ma=max(m.a,er*.82);c=mix(c,skin*vec3(1.05,1.25,1.25),er*smoothstep(.03,.05,ax)*smoothstep(.85,.45,m.a)*.25);c*=mix(vec3(.30,.24,.22),vec3(1.),smoothstep(.0,.75,ma))*mix(.80,1.04,smoothstep(.50,.97,ma));
  float gloss=(1.-.75*smoothstep(.2,.9,m.r))*mix(1.,.72,w)*(.82+.3*nz);
  gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),.25+.75*clamp(gloss,0.,1.));}`});
 scene=new THREE.Scene();const M=new THREE.Mesh(g,mat);M.frustumCulled=false;scene.add(M);cam=new THREE.Camera();
 dil=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{t:{value:null},px:{value:new THREE.Vector2}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec4 c=texture2D(t,u);if(c.a<.2){for(float r=1.;r<13.;r+=2.){vec4 s=vec4(0.);for(float a=0.;a<6.28;a+=.785){vec4 k=texture2D(t,u+vec2(cos(a),sin(a))*r*px);if(k.a>.2)s+=vec4(k.rgb,1.);}if(s.a>.5){c=vec4(s.rgb/s.a,.6);break;}}}gl_FragColor=c;}`});
 dilScene=new THREE.Scene();const Q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),dil);Q.frustumCulled=false;dilScene.add(Q)}
export async function warmBake(){const a=new THREE.WebGLRenderTarget(4,4,{depthBuffer:false}),t=R.getRenderTarget();R.setRenderTarget(a);const p=[R.compileAsync(scene,cam),R.compileAsync(dilScene,cam)];R.setRenderTarget(t);await Promise.all(p).catch(()=>0);a.dispose()} /* 털 굽는 셰이더를 미리 번역한다: 안 그러면 숲을 준비할 때 3초 멈춘다 */
export function bakeCoat(c,size=1024){const u=mat.uniforms,r=rngOf(c.seed||5);
 for(const k of COL)u[k].value.copy(lin(c[k]));for(const k of NUM)u[k].value=c[k]||0;
 u.legs.value.set(...(c.legs||[0,0,0,0]));u.face.value.set(...(c.face||[0,0,0,0]));u.bald.value=c.bald||0;u.seed.value.set(r()*9,r()*9,r()*9);
 const a=new THREE.WebGLRenderTarget(size*2,size,{generateMipmaps:false,depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}),b=new THREE.WebGLRenderTarget(size*2,size,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:8});
 const t=R.getRenderTarget(),cc=R.getClearColor(new THREE.Color),ca=R.getClearAlpha(),ac=R.autoClear,xs=R.shadowMap.enabled,st=R.getScissorTest();R.shadowMap.enabled=false;R.autoClear=false;R.setScissorTest(false);R.setClearColor(0,0);
 R.setRenderTarget(a);R.clear();R.render(scene,cam);dil.uniforms.t.value=a.texture;dil.uniforms.px.value.set(.5/size,1/size);R.setRenderTarget(b);R.clear();R.render(dilScene,cam);
 R.setRenderTarget(t);R.setClearColor(cc,ca);R.autoClear=ac;R.shadowMap.enabled=xs;R.setScissorTest(st);a.dispose();for(const S of[scene,dilScene])for(const m of S.children){m.geometry.dispose();m.material.dispose()}b.texture.addEventListener('dispose',()=>b.dispose());return b}
