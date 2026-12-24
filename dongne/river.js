/* 도심을 가로지르는 한물강: 북쪽 바다에서 들어와 은행나무길 자리를 따라 흐른다 */
import {THREE,scene,std} from './gfx.js';
import {RV,RVD,DECK,EZ0} from './geo.js';
const col=h=>new THREE.Color(h);
export function buildRiver(K){const{B,solid,lamps,W}=K,X=RV.x,w=RV.w,st=col('#b3aa99'),st2=col('#8f8778'),tide=col('#5b5f4e'),cop=col('#d8d2c5'),mt=col('#2f3a42'),wood=col('#8a6a48');
 const zA=EZ0+.1,zB=RV.z1,L=zB-zA,zm=(zA+zB)/2,q=(p0,p1,p2,p3,n,k)=>B.solid.quad(p0,p1,p2,p3,n,[0,0,1,0,1,1,0,1],k);
 /* 둑: 돌벽, 젖은 띠, 덮개 */
 for(const s of[-1,1]){B.solid.box(X+s*(w+.2),-3.6,zm,.4,3.7,L,st);B.solid.box(X+s*(w+.05),-3.6,zm,.12,1.75,L,tide);B.solid.box(X+s*(w+.02),-1,zm,.1,.14,L,st2);for(let z=zA+1;z<zB;z+=2.96)B.solid.box(X+s*(w-.01),-3.5,z,.03,3.4,.04,st2)}
 /* 물길 끝: 길 밑으로 들어가는 어두운 굴 */B.solid.box(X,-3.6,zB+.1,w*2,3.4,.2,col('#0a0d0e'));
 /* 다리 */
 for(const b of RV.br){const lo=b==-370,hi=b==-148,z0=lo?EZ0-.3:b-11.5,z1=hi?zB+.05:b+11.5;
  B.solid.box(X,-.42,(z0+z1)/2,w*2,.1,z1-z0,st2);
  for(const s of[-1,1]){if(hi&&s>0)continue;const z=s<0?z0:z1,f=z+s*.16,n=14;/* 낮은 아치 얼굴 */for(let i=0;i<n;i++){const u=-1+2*i/n,v=-1+2*(i+1)/n,y=t=>-.42-.75*t*t*t*t,x=t=>X+t*w,a=[x(u),y(u),f],c=[x(v),y(v),f],d=[x(v),.17,f],e=[x(u),.17,f];s>0?q(a,c,d,e,[0,0,1],cop):q(c,a,e,d,[0,0,-1],cop);const g=[x(u),y(u),f-s*.6],h=[x(v),y(v),f-s*.6];s>0?q(g,h,c,a,[0,-1,0],st2):q(a,c,h,g,[0,-1,0],st2)}
   if(lo&&s<0)continue;B.solid.box(X,.12,z,w*2+.8,.12,.5,cop);
   /* 돌난간 */B.solid.box(X,1.0,z,w*2+.6,.12,.32,cop);for(let i=0;i<=20;i++)B.solid.box(X-w+i*.7,.24,z,.13,.78,.13,cop);for(const e of[-1,0,1]){B.solid.box(X+e*(w+.2),.15,z,.5,1.15,.5,cop);B.solid.box(X+e*(w+.2),1.3,z,.6,.1,.6,cop)}
   B.pave.top(X,.15,b+s*9.25,w*2+.02,4.5,W);B.solid.box(X,0,b+s*7.08,w*2+.02,.17,.28,col('#a5a198'));solid(X,z,w*2+1,.34,1.1);
   lamps.push([X,b+s*10.7,s>0?Math.PI:0])}}
 /* 둑길 난간과 막는 상자. 물속이나 나루에 있을 때는 상자를 지난다 */
 const rail=(x,a,b)=>{const n=Math.round((b-a)/2.05);for(let i=0;i<=n;i++)B.metal.box(x,.15,a+(b-a)*i/n,.07,1,.07,mt);for(const[y,h]of[[1.12,.07],[.78,.035],[.45,.035]])B.metal.box(x,y,(a+b)/2,h,h,b-a,mt)},
 wall=(x0,x1,z0,z1,lo=-1,hi=99)=>{const s=solid((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,1.1);s.y0=lo;s.y1=hi;return s};
 for(let i=0;i<3;i++){const a=RV.br[i]+11.5,b=RV.br[i+1]-11.5;for(const s of[-1,1]){const x=X+s*(w+.22),D=RVD.find(d=>d.s==s&&d.z>a&&d.z<b);
   if(!D){rail(x,a+.3,b-.3);continue}rail(x,a+.3,D.z);rail(x,D.z+1.6,b-.3);const xi=X+s*(w-RV.dw),xo=X+s*w,o=(p,r)=>p<r?[p,r]:[r,p];
   wall(...o(xi,xo+s*.25),a,D.z);wall(...o(xi,xo+s*.25),D.z+D.l,b);wall(...o(xo,xo+s*.25),D.z+1.6,D.z+D.l);wall(...o(xo+s*.05,xo+s*1),D.z+1.6,D.z+D.l,-99,-.2);
   /* 나루: 돌계단과 나무 마루 */const c=(xi+xo)/2;B.solid.box(c,-3.6,D.z+.8,RV.dw,3.77,1.6,st);for(let k=0;k<9;k++){const h=.17-(k+1)*(.17-DECK)/9;B.solid.box(c,-3.6,D.z+1.6+(k+.5)*.4,RV.dw,3.6+h,.4,k%2?st:cop)}
   const z0=D.z+5.2,z1=D.z+D.l;B.solid.box(c,DECK-.24,(z0+z1)/2,RV.dw,.2,z1-z0,col('#5c4630'));for(let z=z0+.12;z<z1;z+=.25)B.solid.box(c,DECK-.05,z,RV.dw,.05,.215,wood.clone().multiplyScalar(.86+.28*((z*7.3)%1)));for(const z of[z0+.3,(z0+z1)/2,z1-.3]){B.solid.box(xi+s*.12,-3.6,z,.24,2.75,.24,col('#4a3a28'));B.metal.box(xi+s*.12,DECK+.45,z,.3,.1,.3,col('#e9e4da'))}
   for(const y of[.62,1.02])B.metal.box(xi+s*.05,y,D.z+.8,.05,.05,1.6,mt);for(const z of[D.z+.05,D.z+1.55])B.metal.box(xi+s*.05,.15,z,.06,.92,.06,mt)}
  const D1=RVD.find(d=>d.z>a&&d.z<b);wall(X-w-(D1&&D1.s<0?-RV.dw:.25),X+w+(D1&&D1.s>0?-RV.dw:.25),a,b)}
 /* 물 */
 const g=new THREE.PlaneGeometry(w*2,L+3,1,1);g.rotateX(-Math.PI/2);g.translate(X,-2.17,zm-1.5);const m=new THREE.Mesh(g,std({key:'river',color:0x0f4a4c,roughness:.06,glsl:{color:'{vec2 p=vW.xz;float n=fbm(p*.2+vec2(0.,tm*.05));diffuseColor.rgb=mix(vec3(.010,.052,.050),vec3(.022,.088,.074),n)*(.9+.3*vn(p*.8+tm*.1));float e=smoothstep(1.3,.0,7.-abs(p.x+74.));float a=vn(p*1.3+tm*.3),b=vn(p*2.3-tm*.35);diffuseColor.rgb+=vec3(.010,.022,.019)*pow(1.-abs(a-b),9.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.50,.47),e*smoothstep(.45,.7,vn(p*2.6+vec2(tm*.4,tm*.2)))*.55);}',normal:'{vec2 p=vW.xz*vec2(1.7,1.2)+vec2(0.,tm*.45);float e=.12,a=vn(p+tm*.4)+.4*vn(p*2.7-tm*.6),b=vn(p+vec2(e,0.)+tm*.4)+.4*vn((p+vec2(e,0.))*2.7-tm*.6),c=vn(p+vec2(0.,e)+tm*.4)+.4*vn((p+vec2(0.,e))*2.7-tm*.6);normal=normalize((viewMatrix*vec4(normalize(vec3((a-b)*.7,1.,(a-c)*.7)),0.)).xyz);}',emis:'{vec3 v=normalize(vW-cameraPosition),r=reflect(v,inverseTransformDirection(normal,viewMatrix));float F=.03+.97*pow(1.-max(-v.y,0.),5.);/* 양옆 건물 불빛과 하늘이 비친다 */float hx=abs(r.x)/max(r.y,.04);float bl=smoothstep(.5,1.6,hx);float lit=pow(vn(vec2(vW.z*.3+r.z*.8,.5)),3.)*bl;totalEmissiveRadiance+=vec3(1.,.72,.38)*lit*min(F,.3)*wx.x*.9;}'}}));m.receiveShadow=true;scene.add(m)}
