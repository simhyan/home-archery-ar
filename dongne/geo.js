// 바다와 섬의 모양: 어디가 땅이고 물인지, 땅 높이가 얼마인지
const hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
/* 마을 크기: 길 번호는 서쪽 I0~동쪽 I1, 북쪽 J0~남쪽 J1. 블록 (i,j)의 가운데는 bc(i),bc(j) */
export const I0=-2,I1=4,J0=-1,J1=4,bc=i=>(i-1.5)*74,X0=(I0-2)*74,X1=148,Z0=(J0-2)*74,Z1=148;
const OLD=[['apt','shops','shops','park'],['shops','civic','shops','villa'],['villa','shops','school','shops'],['garage','villa','shops','apt']];
export const BLKS=[];OLD.forEach((r,j)=>r.forEach((t,i)=>BLKS.push([i,j,t])));
for(const[i,j,t]of[[-1,0,'fair'],[-2,0,'villa'],[-1,1,'market'],[-2,1,'lake'],[-1,2,'villa'],[-2,2,'field'],[-1,3,'site'],[-2,3,'apt'],[-2,-1,'shops'],[-1,-1,'villa'],[0,-1,'villa'],[1,-1,'hanok'],[2,-1,'shops'],[3,-1,'villa']])BLKS.push([i,j,t]);
const LM=new Map(BLKS.map(b=>[b[0]*100+b[1],b[2]]));
export const lay=(x,z)=>LM.get(cl(Math.round(x/74+1.5),I0,I1-1)*100+cl(Math.round(z/74+1.5),J0,J1-1));
const at=t=>{const b=BLKS.find(b=>b[2]==t);return[bc(b[0]),bc(b[1])]},HK=at('hanok'),LC=at('lake');
/* 언덕 한옥마을 두 단과 호수 다리의 높이 */
export const TH={a:1.5,b:3,br:v=>.17+1.35*Math.cos(cl(v/15.7,-1,1)*Math.PI/2)};
export function townH(x,z){let u=x-HK[0],v=z-HK[1];if(Math.abs(u)<=26&&Math.abs(v)<=26){const a=.17+TH.a,b=.17+TH.b;if(Math.abs(u)<3)return v>13?.17:v>9?a+(.17-a)*(v-9)/4:v>-3?a:v>-7?b+(a-b)*(v+7)/4:b;return v>11?.17:v>-5?a:b}
 u=x-LC[0];v=z-LC[1]+3;if(Math.abs(u)<1.6&&Math.abs(v)<15.7)return TH.br(v);if(Math.abs(v)<1&&u<0&&u>-6.2||Math.abs(v)<3.1&&u<-5.9&&u>-12.5)return TH.br(0);return .17}
/* 마을 바깥 난간까지의 네모 */
export const EX0=X0-13.2,EX1=161.2,EZ0=Z0-13.2,EZ1=161.2,inTown=(x,z)=>x>EX0&&x<EX1&&z>EZ0&&z<EZ1;
export const IX=500,SEA=-2.2,HILL={x:IX+36,z:-52,r:40,h:21};
/* 화산(가운데, 자락 반지름, 높이, 분화구 테두리)과 폭포 언덕(언덕 가운데, 웅덩이 자리) */
export const VOL={x:IX+150,z:-20,r:74,h:54,rim:12},FALL={x:596,z:22,r:15,h:14,px:573.5,pz:22,pr:8.3,wy:.2};
/* 물가에서 안쪽으로 들어온 거리. 물 쪽은 음수. 옛 섬과 화산 섬을 부드럽게 이었다 */
const b1=(x,z)=>{const u=x-IX,a=Math.atan2(z,u);return 100+10*Math.sin(2*a+.6)+7*Math.sin(3*a+2)+4*Math.sin(5*a+1)-hyp(u,z)},b2=(x,z)=>{const u=x-VOL.x,v=z-VOL.z,a=Math.atan2(v,u);return 98+6*Math.sin(3*a+.5)+4*Math.sin(5*a+2)-hyp(u,v)};
export const inland=(x,z)=>{const a=b1(x,z),b=b2(x,z),h=Math.max(24-Math.abs(a-b),0)/24;return Math.max(a,b)+h*h*6};
export const ISGL=`float isD(vec2 p){vec2 q=p-vec2(500.,0.);float a=atan(q.y,q.x),d=100.+10.*sin(2.*a+.6)+7.*sin(3.*a+2.)+4.*sin(5.*a+1.)-length(q);q=p-vec2(${VOL.x}.,${VOL.z}.);a=atan(q.y,q.x);float e=98.+6.*sin(3.*a+.5)+4.*sin(5.*a+2.)-length(q),h=max(24.-abs(d-e),0.)/24.;return max(d,e)+h*h*6.;}
 /* 용암 줄기 한가운데서 떨어진 거리 */
 float lavaD(vec2 p){vec2 q=p-vec2(${VOL.x}.,${VOL.z}.);float r=length(q),a=atan(q.y,q.x),w=.12*sin(r*.11)+.05*sin(r*.31);return min(abs(a-.5-w),abs(a+.75-w*1.4+.04*sin(r*.2)))*r-1.1-r*.017;}
`;
export const lavaD=(x,z)=>{const u=x-VOL.x,v=z-VOL.z,r=hyp(u,v),a=Math.atan2(v,u),w=.12*Math.sin(r*.11)+.05*Math.sin(r*.31);return Math.min(Math.abs(a-.5-w),Math.abs(a+.75-w*1.4+.04*Math.sin(r*.2)))*r-1.1-r*.017};
/* 물 위로 걷는 길 [x0,x1,z0,z1,높이] : 동네 선착장(내려가는 곳, 뜬 다리), 섬 선착장, 물 위 방갈로 길 */
export const DECK=-1.3,WALKS=[[160.4,162.2,-2.7,2.7,.17],[162,172,-1.5,1.5,s=>.17+(DECK-.17)*cl((s-162)/10,0,1)],[171.8,200,-2,2,DECK],[374,414,-1.7,1.7,DECK],[508.6,511.4,86,136,DECK],[499,508.7,103,105,DECK],[511.3,521,103,105,DECK],[499,508.7,125,127,DECK],[511.3,521,125,127,DECK]];
export const VILLAS=[[496.5,104],[523.5,104],[496.5,126],[523.5,126]];
/* 보트가 못 지나는 물건 [x0,x1,z0,z1] */
const BLOCK=[...WALKS.map(w=>w.slice(0,4)),...VILLAS.map(([x,z])=>[x-4.6,x+4.6,z-4.6,z+4.6])];
function raw0(x,z){const d=inland(x,z);let h=d<22?SEA+.1*d:.5*ss(22,42,d);if(d>4)h+=.09*Math.sin(x*.31)*Math.sin(z*.27+1)*ss(4,18,d);const q=hyp(x-HILL.x,z-HILL.z)/HILL.r;if(q<1){const k=1-q*q;h+=HILL.h*k*k*(1+.12*Math.sin(x*.4)*Math.cos(z*.35))}
 const u=x-VOL.x,v=z-VOL.z,r=hyp(u,v);if(r<VOL.r){const a=Math.atan2(v,u),R=Math.max(r,VOL.rim),t=1-R/VOL.r;h+=VOL.h*(.35*t+.65*t*t)+2.4*Math.sin(a*8+R*.07)*ss(0,.25,t)*(1-t)*ss(VOL.rim+1,26,r)+1.2*Math.sin(a*19-R*.2)*ss(0,.3,t)*(1-t)*ss(VOL.rim+3,30,r);if(r<VOL.rim)h-=10*ss(VOL.rim,5.5,r)}
 {const dx=x-FALL.x,e=hyp(dx>0?dx*.5:dx,z-FALL.z);h+=FALL.h*ss(0,3.4,FALL.r-e)*(1-.6*ss(4,30,dx))}
 {const e=hyp(x-FALL.px,z-FALL.pz)/FALL.pr;if(e<1)h=Math.min(h,.5)-1.35*(1-ss(.76,1,e))}
 return h}
/* 땅 그물. 눈에 보이는 땅과 발이 닿는 높이가 똑같도록 둘 다 이 그물을 쓴다 */
export const GRID={x0:IX-125,z0:-134,D:2.2,nx:182,nz:120},gridH=(()=>{const{x0,z0,D,nx,nz}=GRID,H=new Float32Array((nx+1)*(nz+1));for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)H[j*(nx+1)+i]=raw0(x0+i*D,z0+j*D);return H})();
export function rawH(x,z){const{x0,z0,D,nx,nz}=GRID,u=(x-x0)/D,v=(z-z0)/D,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=nx||j>=nz)return raw0(x,z);const f=u-i,g=v-j,k=j*(nx+1)+i,a=gridH[k],b=gridH[k+1],c=gridH[k+nx+1],d=gridH[k+nx+2];return f+g<1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g)}
/* 훌라 공연장 마루 */
export const STAGE=[478,488,38,45,1];
/* ---------- 서핑 파도 ----------
   바닷가 한 점에서 바다 쪽(c,s)으로 뻗은 축을 따라 파도 셋이 밀려온다 */
const SA=2.42,SC=Math.cos(SA),SS=Math.sin(SA),SB=(()=>{let q=60;while(inland(IX+SC*q,SS*q)>0)q+=.25;return[IX+SC*q,SS*q]})();
export const SURF={c:SC,s:SS,x:SB[0],z:SB[1],n:3,gap:36,v:6.2,amp:2.5};
/* 파도 높이와 기울기: [높이, x쪽 기울기, z쪽 기울기, 물가까지 거리] */
export function wave(x,z,t){const u=x-SURF.x,w=z-SURF.z,s=u*SC+w*SS,l=-u*SS+w*SC;if(s<-10||s>104||Math.abs(l)>42)return null;let H=0,g=0,Q=99;const L=SURF.n*SURF.gap,E=ss(41,26,Math.abs(l));for(let k=0;k<SURF.n;k++){const p=98-((t*SURF.v+k*SURF.gap)%L+L)%L-3*Math.cos(l*.05),q=s-p,W=q>0?8:3.1,A=SURF.amp*ss(96,58,p)*ss(-6,16,p)*E,h=A*Math.exp(-q*q/W/W);if(Math.abs(q)<Math.abs(Q))Q=q;H+=h;g+=-2*q/W/W*h}return[H,g*SC,g*SS,s,Q]}
const deckAt=(x,z)=>{for(const w of WALKS)if(x>=w[0]&&x<=w[1]&&z>=w[2]&&z<=w[3])return typeof w[4]=='function'?w[4](x):w[4];return null};
export const isSea=x=>x>161.2,isle=x=>x>300;
/* 섬과 선착장의 땅 높이 */
export function seaH(x,z){const k=deckAt(x,z);if(x>STAGE[0]&&x<STAGE[1]&&z>STAGE[2]&&z<STAGE[3])return STAGE[4];if(k!=null)return isle(x)?Math.max(k,rawH(x,z)):k;return isle(x)?Math.max(-3,rawH(x,z)):SEA}
/* 걸어 다닐 수 있는가 */
export function dry(x,z){if(inTown(x,z))return true;if(isle(x)&&inland(x,z)>-4)return true;return deckAt(x,z)!=null}
/* 가장 가까운 땅 */
export function shoreAt(x,z){let bx=cl(x,EX0+1.2,160),bz=cl(z,EZ0+1.2,160),m=hyp(x-bx,z-bz);for(const w of WALKS){const a=cl(x,w[0]+.4,w[1]-.4),b=cl(z,w[2]+.4,w[3]-.4),d=hyp(x-a,z-b);if(d<m){m=d;bx=a;bz=b}}
 if(x>260){let d=inland(x,z);if(d>=1)return[x,z,0];if(1-d<m*1.6){let a=x,b=z;for(let k=0;k<9&&d<1;k++){const e=.6,gx=inland(a+e,b)-inland(a-e,b),gz=inland(a,b+e)-inland(a,b-e),l=hyp(gx,gz)||1,q=1.05-d;a+=gx/l*q;b+=gz/l*q;d=inland(a,b)}const q=hyp(a-x,b-z);if(q<m){m=q;bx=a;bz=b}}}return[bx,bz,m]}
const box=(x,z,a,b,c,d)=>{const dx=Math.max(a-x,x-b),dz=Math.max(c-z,z-d);return dx>0&&dz>0?hyp(dx,dz):Math.max(dx,dz)};
/* 물 위에서 가장 가까운 땅까지 거리. k가 1이면 부드러운 모래밭 */
export function water(x,z){let d=box(x,z,EX0-.8,162,EZ0-.8,162),k=0;for(const w of BLOCK){const q=box(x,z,...w);if(q<d)d=q}if(x>330){const q=-inland(x,z)*.92;if(q<d){d=q;k=1}}for(const q of[830-x,x+450,280-z,z+360])if(q<d){d=q;k=2}return[d,k]}
