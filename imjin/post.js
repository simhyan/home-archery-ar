// 마무리 그림: 먼지 안개(깊이), 햇살, 빛 번짐, 가장자리 흐림, 색 보정
import * as THREE from 'three';
const VS=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export function makePost(r,hi){
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),sc=new THREE.Scene();quad.frustumCulled=false;sc.add(quad);
  const rt=(o={})=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false,...o});
  const main=rt({depthBuffer:true,samples:hi?4:2});main.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);const mid=rt(),B=[0,1,2,3,4].map(()=>rt()),C=[0,1,2,3].map(()=>rt());
  const mat=(f,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 v;\n'+f,uniforms:u,depthTest:false,depthWrite:false});
  const fog=mat(`uniform sampler2D a,d;uniform mat4 iv;uniform vec3 cp,S;uniform float t,dust,dens;uniform vec3 cA,cB;
    float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 c=texture2D(a,v).rgb;float z=texture2D(d,v).r;vec4 q=iv*vec4(v*2.-1.,z*2.-1.,1.);vec3 p=q.xyz/q.w;vec3 rd=p-cp;float L=length(rd);rd/=L;float s=max(0.,dot(rd,S));
      L=min(L,95.+max(0.,L-95.)*.16);vec3 fc=mix(cA,cB,pow(s,3.)*.85+.12)*(.80+.25*rd.y);
      if(z<.9999999){float f=(1.-exp(-max(0.,L-14.)*.0036*dens));float lo=exp(-max(0.,p.y+.2)*.42);float n=vn(p.xz*.10+vec2(t*.35,t*.12))*.65+vn(p.xz*.31-vec2(t*.5,0.))*.35;f+=lo*(1.-exp(-max(0.,L-4.)*.026))*(.12+.52*n*n)*dust*min(dens,1.2);c=mix(c,fc,clamp(f,0.,.93));}
      gl_FragColor=vec4(min(max(c,0.),vec3(60.)),1.);if(!(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b<999.))gl_FragColor=vec4(0.,0.,0.,1.);}`,{a:{value:main.texture},d:{value:main.depthTexture},iv:{value:new THREE.Matrix4()},cp:{value:new THREE.Vector3()},S:{value:new THREE.Vector3()},t:{value:0},dust:{value:1},dens:{value:1},cA:{value:new THREE.Vector3(.4,.385,.36)},cB:{value:new THREE.Vector3(1.02,.74,.44)}});
  const bright=mat(`uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);vec3 s=min(texture2D(a,v+o*p).rgb,vec3(14.));float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(.95,2.2,l)/(1.+l*.12);}gl_FragColor=vec4(c*.25,1.);}`,{a:{value:null},p:{value:new THREE.Vector2()}});
  const down=mat(`uniform sampler2D a;uniform vec2 p;void main(){vec4 c=texture2D(a,v)*4.;for(int i=0;i<4;i++)c+=texture2D(a,v+vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)*p);gl_FragColor=c/8.;}`,{a:{value:null},p:{value:new THREE.Vector2()}});
  const up=mat(`uniform sampler2D a,b;uniform vec2 p;void main(){vec4 c=vec4(0.);c+=texture2D(a,v+vec2(-2.,0.)*p)+texture2D(a,v+vec2(2.,0.)*p)+texture2D(a,v+vec2(0.,2.)*p)+texture2D(a,v+vec2(0.,-2.)*p);c+=2.*(texture2D(a,v+p)+texture2D(a,v-p)+texture2D(a,v+vec2(p.x,-p.y))+texture2D(a,v+vec2(-p.x,p.y)));gl_FragColor=texture2D(b,v)+c/12.*.85;}`,{a:{value:null},b:{value:null},p:{value:new THREE.Vector2()}});
  const fin=mat(`uniform sampler2D a,b,g;uniform vec2 sun;uniform float sv,rad,gray,flash,hurt,t,asp,dark;uniform vec2 rc;uniform float uExp,dof,foc,nr,fr;uniform sampler2D dz;uniform vec3 tint,cool;
    // 초점에서 벗어난 만큼 흐리게(장면 연출 때만)
    float coc(vec2 u){float z=texture2D(dz,u).r,L=nr*fr/(fr-z*(fr-nr));return clamp((L-foc-foc*.22)/(foc*1.6+3.),0.,1.)+clamp((foc*.62-L)/(foc*.5),0.,1.);}
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 d=v-rc;float e=length(d*vec2(asp,1.));vec3 c;
      if(rad>.004){float k=rad*smoothstep(.10,.75,e);c=vec3(0.);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);for(int i=0;i<10;i++)c+=texture2D(a,v-d*k*(float(i)+j)/10.).rgb;c/=10.;}else if(dof>.01){float k0=coc(v);c=texture2D(a,v).rgb;float w=1.,j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)*6.28;for(int i=0;i<22;i++){float f=sqrt((float(i)+.5)/22.),q=float(i)*2.39996+j;vec2 o=vec2(cos(q)/asp,sin(q))*f*.017*dof;float m=min(k0,1.)*.95+.05,s=coc(v+o);float ww=smoothstep(0.,.25,min(s,1.)-f*.55+.12)*step(f,max(k0,s)+.02);c+=min(texture2D(a,v+o).rgb,vec3(9.))*ww*m;w+=ww*m;}c/=w;}else c=texture2D(a,v).rgb;
      c+=texture2D(b,v).rgb*.30;
      if(sv>.01){vec2 q=(sun-v)/14.;vec3 r=vec3(0.);float w=1.;vec2 u=v;for(int i=0;i<14;i++){u+=q;r+=min(texture2D(g,u).rgb,vec3(1.6))*w;w*=.88;}c+=r*vec3(1.,.78,.48)*.045*sv;}
      c=aces(max(c,0.)*uExp);c=pow(c,vec3(1./2.2));
      float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.90);c=mix(c*cool,c*vec3(1.03,1.0,.96),smoothstep(.15,.7,l));c=mix(c,c*c*(3.-2.*c),.62);
      c*=tint;vec2 z=v-.5;c*=1.-dot(z,z)*.95;c*=1.-dark;
      if(gray>.001){float m=dot(c,vec3(.32,.56,.12));m=smoothstep(.04,.97,m);c=mix(c,vec3(m)*vec3(.95,1.,1.06),gray);}
      c=mix(c,vec3(.62,.03,.01),hurt*smoothstep(.25,.75,length(z)));c+=flash;c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.98,78.2)))*43758.5)-.5)*.018;
      gl_FragColor=vec4(c,1.);}`,{a:{value:mid.texture},b:{value:null},g:{value:null},sun:{value:new THREE.Vector2()},rc:{value:new THREE.Vector2(.5,.5)},sv:{value:0},uExp:{value:.74},tint:{value:new THREE.Vector3(1,1,1)},cool:{value:new THREE.Vector3(.93,.99,1.10)},rad:{value:0},gray:{value:0},flash:{value:0},hurt:{value:0},dark:{value:0},dof:{value:0},foc:{value:4},nr:{value:.12},fr:{value:900},dz:{value:main.depthTexture},t:{value:0},asp:{value:1}});
  const go=(m,t)=>{quad.material=m;r.setRenderTarget(t);r.render(sc,cam)};const sp=new THREE.Vector3();
  return{warm(){return Promise.all([fog,bright,down,up,fin].map(m=>{quad.material=m;return r.compileAsync(sc,cam)}))},u:fin.uniforms,f:fog.uniforms,main,
    size(w,h){main.setSize(w,h);mid.setSize(w,h);let a=w,b=h;for(let i=0;i<5;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);B[i].setSize(a,b);C[i]?.setSize(a,b)}fin.uniforms.asp.value=w/h},
    render(scene,c,S,t){r.setRenderTarget(main);r.render(scene,c);const f=fog.uniforms;f.iv.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse);f.cp.value.setFromMatrixPosition(c.matrixWorld);f.S.value.copy(S);f.t.value=t;go(fog,mid);
      bright.uniforms.a.value=mid.texture;bright.uniforms.p.value.set(.5/B[0].width,.5/B[0].height);go(bright,B[0]);
      for(let i=1;i<5;i++){down.uniforms.a.value=B[i-1].texture;down.uniforms.p.value.set(1/B[i-1].width,1/B[i-1].height);go(down,B[i])}
      let last=B[4];for(let i=3;i>=0;i--){up.uniforms.a.value=last.texture;up.uniforms.b.value=B[i].texture;up.uniforms.p.value.set(.5/last.width,.5/last.height);go(up,C[i]);last=C[i]}
      sp.copy(S).multiplyScalar(300).add(f.cp.value).project(c);const fu=fin.uniforms;fu.b.value=C[0].texture;fu.g.value=B[2].texture;fu.sun.value.set(sp.x*.5+.5,sp.y*.5+.5);const o=Math.max(Math.abs(sp.x),Math.abs(sp.y));fu.sv.value=sp.z<1?Math.max(0,1-Math.max(0,o-.9)/.7):0;fu.t.value=t%7;go(fin,null)}}}
