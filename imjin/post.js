// 마무리 그림: 맞닿은 곳 그늘(480은 빼고), 먼지 안개(깊이), 햇살, 빛 번짐, 가장자리 흐림, 색 보정, 계단 다듬기(480~1080)
// 햇살 줄기를 작은 그림(가로세로 4분의 1)에 따로 그려 한 번만 읽고, 마지막에 계단 가장자리를 다듬은 뒤 필름 알갱이를 넣는다
import * as THREE from 'three';
import {NZ,STM} from './land.js';
const VS=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
// lv: 지금 화질 글자를 돌려주는 함수(또는 글자). 480·720·1080 은 계단 다듬기, 720 부터 맞닿은 곳 그늘
export function makePost(r,hi,lv='720'){const LVL=()=>typeof lv==='function'?lv():lv,SM=()=>!/^[24]k$/.test(LVL()),AO=hi?(LVL()==='1080'?8:12):LVL()==='480'?0:6;
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),sc=new THREE.Scene();quad.frustumCulled=false;sc.add(quad);
  const rt=(o={})=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false,...o});
  const main=rt({depthBuffer:true,samples:hi?4:2});main.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);const LT={type:THREE.UnsignedInt101111Type,format:THREE.RGBFormat},mid=rt(LT),B=[0,1,2,3,4].map(()=>rt(LT)),C=[0,1,2,3].map(()=>rt(LT)),ray=rt(LT),aot=AO?rt({format:THREE.RGFormat}):null,F8=new THREE.WebGLRenderTarget(4,4,{depthBuffer:false});
  const mat=(f,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 v;\n'+f,uniforms:u,depthTest:false,depthWrite:false});
  const fog=mat(`${AO?`#define AOC
uniform sampler2D ao;uniform vec2 ap;uniform float nr,fr;`:''}uniform highp sampler2D uNz;uniform sampler2D a,d;uniform mat4 iv;uniform vec3 cp,S;uniform float t,dust,dens,air,stm;uniform vec3 cA,cB;
    float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uNz,(i+f+.5)/256.,0.).r;}
    void main(){vec3 c=texture2D(a,v).rgb;float z=texture2D(d,v).r;vec4 q=iv*vec4(v*2.-1.,z*2.-1.,1.);vec3 p=q.xyz/q.w;vec3 rd=p-cp;float L=length(rd);rd/=L;float s=max(0.,dot(rd,S));
      
#ifdef AOC
      // 반 크기 그늘을 깊이가 비슷한 이웃끼리만 섞어 읽는다. 해를 바로 받는 밝은 곳에는 약하게
      if(z<.9999&&L<70.){float D=nr*fr/(fr-z*(fr-nr)),w=1e-4,q0=0.;for(int i=0;i<4;i++){vec2 o=(vec2(float(i%2),float(i/2))*2.-1.)*ap;vec2 g=texture2D(ao,v+o).rg;float k=1./(.02+abs(g.y*100.-D)/D);q0+=g.x*k;w+=k;}
        float lu=dot(c,vec3(.3,.55,.15));c*=mix(1.,q0/w,(1.-smoothstep(45.,70.,L))*mix(1.,.55,smoothstep(.25,1.1,lu)));}
#endif
      L=min(L,95.+max(0.,L-95.)*.16);vec3 fc=mix(cA,cB,pow(s,4.)*.75+.08)*(.80+.25*rd.y);
      // 먹구름이 덮이면 먼 산과 숲도 함께 어두워지고 푸르스름해진다
      if(stm>.01&&z<.9999999){float sk=stm*smoothstep(14.,60.,L);c*=mix(vec3(1.),vec3(.34,.40,.50),sk);fc=mix(fc,vec3(.085,.105,.135),stm*.85);}
      if(z<.9999999){float f=(1.-exp(-max(0.,L-24.)*.0034*dens));float lo=exp(-max(0.,p.y+.2)*.42);float n=vn(p.xz*.10+vec2(t*.35,t*.12))*.65+vn(p.xz*.31-vec2(t*.5,0.))*.35;float dn=smoothstep(.36,.80,n);f+=lo*(1.-exp(-max(0.,L-5.)*.026))*(.05+.60*dn*dn)*dust*min(dens,1.2);c=mix(c,fc,clamp(f,0.,.93));}
      // 햇살 줄기: 해 방향으로 비스듬히 기운 빛 자리를 시선 따라 세 번 짚는다
      if(air>.01){vec2 k=S.xz/max(S.y,.3);float b=0.,m=min(L,70.);for(int i=0;i<3;i++){vec3 o=cp+rd*m*(.22+.32*float(i));b+=smoothstep(.50,.74,vn((o.xz-k*o.y)*.15+t*.02))*exp(-max(0.,o.y)*.07);}c+=cB*b*.034*air*(1.-exp(-m*.035))*(.35+1.3*s*s);}
      gl_FragColor=vec4(min(max(c,0.),vec3(60.)),1.);if(!(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b<999.))gl_FragColor=vec4(0.,0.,0.,1.);}`,{...(AO?{ao:{value:aot.texture},ap:{value:new THREE.Vector2()},nr:{value:.12},fr:{value:900}}:{}),uNz:NZ,a:{value:main.texture},d:{value:main.depthTexture},iv:{value:new THREE.Matrix4()},cp:{value:new THREE.Vector3()},S:{value:new THREE.Vector3()},t:{value:0},air:{value:1},stm:STM,dust:{value:1},dens:{value:1},cA:{value:new THREE.Vector3(.4,.385,.36)},cB:{value:new THREE.Vector3(1.02,.74,.44)}});
  const bright=mat(`uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);vec3 s=min(texture2D(a,v+o*p).rgb,vec3(14.));float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(.95,2.2,l)/(1.+l*.12);}gl_FragColor=vec4(c*.25,1.);}`,{a:{value:null},p:{value:new THREE.Vector2()}});
  const down=mat(`uniform sampler2D a;uniform vec2 p;void main(){vec4 c=texture2D(a,v)*4.;for(int i=0;i<4;i++)c+=texture2D(a,v+vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)*p);gl_FragColor=c/8.;}`,{a:{value:null},p:{value:new THREE.Vector2()}});
  const up=mat(`uniform sampler2D a,b;uniform vec2 p;void main(){vec4 c=vec4(0.);c+=texture2D(a,v+vec2(-2.,0.)*p)+texture2D(a,v+vec2(2.,0.)*p)+texture2D(a,v+vec2(0.,2.)*p)+texture2D(a,v+vec2(0.,-2.)*p);c+=2.*(texture2D(a,v+p)+texture2D(a,v-p)+texture2D(a,v+vec2(p.x,-p.y))+texture2D(a,v+vec2(-p.x,p.y)));gl_FragColor=texture2D(b,v)+c/12.*.85;}`,{a:{value:null},b:{value:null},p:{value:new THREE.Vector2()}});
  const fin=mat(`uniform sampler2D a,b,g;uniform float sv,rad,gray,flash,hurt,t,asp,dark,gr;uniform vec2 rc;uniform float uExp,dof,foc,nr,fr;uniform sampler2D dz;uniform vec3 tint,cool;
    // 초점에서 벗어난 만큼 흐리게(장면 연출 때만)
    float coc(vec2 u){float z=texture2D(dz,u).r,L=nr*fr/(fr-z*(fr-nr));return clamp((L-foc-foc*.22)/(foc*1.6+3.),0.,1.)+clamp((foc*.62-L)/(foc*.5),0.,1.);}
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 d=v-rc;float e=length(d*vec2(asp,1.));vec3 c;
      if(rad>.004){float k=rad*smoothstep(.10,.75,e);c=vec3(0.);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);for(int i=0;i<10;i++)c+=texture2D(a,v-d*k*(float(i)+j)/10.).rgb;c/=10.;}else if(dof>.01){float k0=coc(v);c=texture2D(a,v).rgb;float w=1.,j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)*6.28;for(int i=0;i<22;i++){float f=sqrt((float(i)+.5)/22.),q=float(i)*2.39996+j;vec2 o=vec2(cos(q)/asp,sin(q))*f*.017*dof;float m=min(k0,1.)*.95+.05,s=coc(v+o);float ww=smoothstep(0.,.25,min(s,1.)-f*.55+.12)*step(f,max(k0,s)+.02);c+=min(texture2D(a,v+o).rgb,vec3(9.))*ww*m;w+=ww*m;}c/=w;}else c=texture2D(a,v).rgb;
      c+=texture2D(b,v).rgb*.30;
      if(sv>.01)c+=texture2D(g,v).rgb*vec3(1.,.88,.66)*.026*sv;
      c=aces(max(c,0.)*uExp);c=pow(c,vec3(1./2.2));
      float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.02);c=mix(c*cool,c*vec3(1.03,1.0,.96),smoothstep(.15,.7,l));c=mix(c,c*c*(3.-2.*c),.62);
      c*=tint;vec2 z=v-.5;c*=1.-dot(z,z)*.52;c*=1.-dark;
      if(gray>.001){float m=dot(c,vec3(.32,.56,.12));m=smoothstep(.04,.97,m);c=mix(c,vec3(m)*vec3(.95,1.,1.06),gray);}
      c=mix(c,vec3(.62,.03,.01),hurt*smoothstep(.25,.75,length(z)));c+=flash;c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.98,78.2)))*43758.5)-.5)*gr;
      gl_FragColor=vec4(c,1.);}`,{a:{value:mid.texture},b:{value:null},g:{value:ray.texture},gr:{value:.018},rc:{value:new THREE.Vector2(.5,.5)},sv:{value:0},uExp:{value:.74},tint:{value:new THREE.Vector3(1,1,1)},cool:{value:new THREE.Vector3(.93,.99,1.10)},rad:{value:0},gray:{value:0},flash:{value:0},hurt:{value:0},dark:{value:0},dof:{value:0},foc:{value:4},nr:{value:.12},fr:{value:900},dz:{value:main.depthTexture},t:{value:0},asp:{value:1}});
  // 햇살 줄기: 해 쪽으로 열네 번 짚는다. 번진 그림이라 작게 그려도 차이가 없다
  const rayM=mat(`uniform sampler2D g;uniform vec2 sun;void main(){vec2 q=(sun-v)/14.,u=v;vec3 r=vec3(0.);float w=1.;for(int i=0;i<14;i++){u+=q;r+=min(textureLod(g,u,0.).rgb,vec3(1.6))*w;w*=.88;}gl_FragColor=vec4(r,1.);}`,{g:{value:null},sun:{value:new THREE.Vector2()}});
  // 계단 다듬기: 밝기 차이가 큰 가장자리만 찾아 그 결을 따라 반 칸 안쪽으로 밀어 읽는다. 알갱이는 그 뒤에
  const edge=mat(`uniform sampler2D a;uniform vec2 p;uniform float t;
    float Y(vec2 u){return dot(textureLod(a,u,0.).rgb,vec3(.299,.587,.114));}
    void main(){vec3 c=textureLod(a,v,0.).rgb;float m=dot(c,vec3(.299,.587,.114)),n=Y(v+vec2(0.,p.y)),s=Y(v-vec2(0.,p.y)),e=Y(v+vec2(p.x,0.)),w=Y(v-vec2(p.x,0.)),hi=max(m,max(max(n,s),max(e,w))),lo=min(m,min(min(n,s),min(e,w))),rg=hi-lo;
      if(rg>max(.0833,hi*.166)){float ne=Y(v+p),sw=Y(v-p),nw=Y(v+vec2(-p.x,p.y)),se=Y(v+vec2(p.x,-p.y));
        float eh=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*e),ev=abs(nw+ne-2.*n)+2.*abs(w+e-2.*m)+abs(sw+se-2.*s);bool hz=eh>=ev;
        float l1=hz?s:w,l2=hz?n:e,g1=abs(l1-m),g2=abs(l2-m),st=hz?p.y:p.x;if(g1>=g2)st=-st;float av=.5*((g1>=g2?l1:l2)+m),gs=.25*max(g1,g2);
        vec2 u=v+(hz?vec2(0.,st*.5):vec2(st*.5,0.)),q=hz?vec2(p.x,0.):vec2(0.,p.y),u1=u-q,u2=u+q;float d1=Y(u1)-av,d2=Y(u2)-av;bool r1=abs(d1)>=gs,r2=abs(d2)>=gs;float k=1.5;
        for(int i=0;i<6;i++){if(r1&&r2)break;if(!r1){u1-=q*k;d1=Y(u1)-av;r1=abs(d1)>=gs;}if(!r2){u2+=q*k;d2=Y(u2)-av;r2=abs(d2)>=gs;}k=i<3?2.:4.;}
        float a1=hz?v.x-u1.x:v.y-u1.y,a2=hz?u2.x-v.x:u2.y-v.y,of=.5-min(a1,a2)/(a1+a2);bool ok=((a1<a2?d1:d2)<0.)!=(m<av);if(!ok)of=0.;
        float sb=clamp(abs((2.*(n+s+e+w)+ne+nw+se+sw)/12.-m)/rg,0.,1.);sb=(3.-2.*sb)*sb*sb;of=max(of,sb*sb*.40);
        c=textureLod(a,v+(hz?vec2(0.,of*st):vec2(of*st,0.)),0.).rgb;}
      c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.98,78.2)))*43758.5)-.5)*.018;gl_FragColor=vec4(c,1.);}`,{a:{value:F8.texture},p:{value:new THREE.Vector2()},t:{value:0}});
  // 맞닿은 곳 그늘: 깊이만 보고 둘레 45cm 안에서 가리는 만큼 어둡게. r 그늘, g 깊이/100
  const aoM=AO?mat(`uniform highp sampler2D d;uniform vec2 p;uniform float nr,fr,th,asp;
    vec3 P(vec2 u){float z=textureLod(d,u,0.).r,L=nr*fr/(fr-z*(fr-nr));return vec3((u*2.-1.)*vec2(th*asp,th)*L,-L);}
    void main(){vec3 o=P(v);if(-o.z>75.){gl_FragColor=vec4(1.,.75,0.,1.);return;}
      vec3 x1=P(v+vec2(p.x,0.))-o,x2=o-P(v-vec2(p.x,0.)),y1=P(v+vec2(0.,p.y))-o,y2=o-P(v-vec2(0.,p.y)),dx=abs(x1.z)<abs(x2.z)?x1:x2,dy=abs(y1.z)<abs(y2.z)?y1:y2,n=normalize(cross(dx,dy));
      float R=min(.45,.05-.055*o.z),R2=R*R,rp=min(.10,R/(-o.z*th*2.)),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;
      if(rp>p.y*1.5)for(int i=0;i<${AO};i++){float f=(float(i)+.5+j*.5)/${AO}.,a=(float(i)*.618034*2.+j)*6.28318;vec3 q=P(v+vec2(cos(a)/asp,sin(a))*rp*f)-o;float vv=dot(q,q),vn=dot(q,n)-.027*R-.0016*-o.z,k=max(R2-vv,0.);s+=k*k*k*max(vn/(.06*R2+vv),0.);}
      gl_FragColor=vec4(max(mix(.62,.18,smoothstep(1.5,7.,-o.z)),1.-s*${(5*1.15/AO).toFixed(4)}/(R2*R2*R2)*R),-o.z*.01,0.,1.);}`,{d:{value:main.depthTexture},p:{value:new THREE.Vector2()},nr:{value:.12},fr:{value:900},th:{value:.53},asp:{value:1}}):null;
  const go=(m,t)=>{quad.material=m;r.setRenderTarget(t);r.render(sc,cam)};const sp=new THREE.Vector3();
  let aoF=1;return{aoOff(v){aoF=!v},warm(){return Promise.all([fog,bright,down,up,fin,rayM,edge,...(aoM?[aoM]:[])].map(m=>{quad.material=m;return r.compileAsync(sc,cam)}))},u:fin.uniforms,f:fog.uniforms,main,
    size(w,h){main.setSize(w,h);mid.setSize(w,h);let a=w,b=h;for(let i=0;i<5;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);B[i].setSize(a,b);C[i]?.setSize(a,b)}fin.uniforms.asp.value=w/h;ray.setSize(Math.max(2,w>>2),Math.max(2,h>>2));const on=SM();F8.setSize(on?w:4,on?h:4);edge.uniforms.p.value.set(1/w,1/h);
      if(aoM){const k=Math.min(.5,540/h),x=Math.max(2,Math.round(w*k)),y=Math.max(2,Math.round(h*k));aot.setSize(x,y);aoM.uniforms.p.value.set(1/x,1/y);aoM.uniforms.asp.value=w/h;fog.uniforms.ap.value.set(.75/x,.75/y)}},
    render(scene,c,S,t){r.setRenderTarget(main);r.render(scene,c);const f=fog.uniforms;f.iv.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse);f.cp.value.setFromMatrixPosition(c.matrixWorld);f.S.value.copy(S);f.t.value=t;if(aoM){const q=aoM.uniforms;q.nr.value=f.nr.value=c.near;q.fr.value=f.fr.value=c.far;q.th.value=1/c.projectionMatrix.elements[5];if(aoF)go(aoM,aot);else{r.setRenderTarget(aot);const o=r.getClearAlpha();r.setClearColor(0xffffff,1);r.clear();r.setClearColor(0,o)}}go(fog,mid);
      bright.uniforms.a.value=mid.texture;bright.uniforms.p.value.set(.5/B[0].width,.5/B[0].height);go(bright,B[0]);
      for(let i=1;i<5;i++){down.uniforms.a.value=B[i-1].texture;down.uniforms.p.value.set(1/B[i-1].width,1/B[i-1].height);go(down,B[i])}
      let last=B[4];for(let i=3;i>=0;i--){up.uniforms.a.value=last.texture;up.uniforms.b.value=B[i].texture;up.uniforms.p.value.set(.5/last.width,.5/last.height);go(up,C[i]);last=C[i]}
      sp.copy(S).multiplyScalar(300).add(f.cp.value).project(c);const fu=fin.uniforms;fu.b.value=C[0].texture;const o=Math.max(Math.abs(sp.x),Math.abs(sp.y));fu.sv.value=sp.z<1?Math.max(0,1-Math.max(0,o-.9)/.7):0;fu.t.value=t%7;
      if(fu.sv.value>.01){rayM.uniforms.g.value=B[2].texture;rayM.uniforms.sun.value.set(sp.x*.5+.5,sp.y*.5+.5);go(rayM,ray)}
      if(SM()){fu.gr.value=.004;go(fin,F8);edge.uniforms.t.value=t%7;go(edge,null)}else{fu.gr.value=.018;go(fin,null)}}}}
