// 바다와 섬의 모양: 어디가 땅이고 물인지, 땅 높이가 얼마인지
const hyp=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const IX=500,SEA=-2.2,HILL={x:IX+36,z:-52,r:40,h:21};
/* 물가에서 안쪽으로 들어온 거리. 물 쪽은 음수 */
export const inland=(x,z)=>{const u=x-IX,a=Math.atan2(z,u);return 100+10*Math.sin(2*a+.6)+7*Math.sin(3*a+2)+4*Math.sin(5*a+1)-hyp(u,z)};
export const ISGL='float isD(vec2 p){vec2 q=p-vec2(500.,0.);float a=atan(q.y,q.x);return 100.+10.*sin(2.*a+.6)+7.*sin(3.*a+2.)+4.*sin(5.*a+1.)-length(q);}\n';
/* 물 위로 걷는 길 [x0,x1,z0,z1,높이] : 동네 선착장(내려가는 곳, 뜬 다리), 섬 선착장, 물 위 방갈로 길 */
export const DECK=-1.3,WALKS=[[160.4,162.2,-2.7,2.7,.17],[162,172,-1.5,1.5,s=>.17+(DECK-.17)*cl((s-162)/10,0,1)],[171.8,200,-2,2,DECK],[374,414,-1.7,1.7,DECK],[508.6,511.4,86,136,DECK],[499,508.7,103,105,DECK],[511.3,521,103,105,DECK],[499,508.7,125,127,DECK],[511.3,521,125,127,DECK]];
export const VILLAS=[[496.5,104],[523.5,104],[496.5,126],[523.5,126]];
/* 보트가 못 지나는 물건 [x0,x1,z0,z1] */
const BLOCK=[...WALKS.map(w=>w.slice(0,4)),...VILLAS.map(([x,z])=>[x-4.6,x+4.6,z-4.6,z+4.6])];
export function rawH(x,z){const d=inland(x,z);let h=d<22?SEA+.1*d:.5*ss(22,42,d);if(d>4)h+=.09*Math.sin(x*.31)*Math.sin(z*.27+1)*ss(4,18,d);const q=hyp(x-HILL.x,z-HILL.z)/HILL.r;if(q<1){const k=1-q*q;h+=HILL.h*k*k*(1+.12*Math.sin(x*.4)*Math.cos(z*.35))}return h}
const deckAt=(x,z)=>{for(const w of WALKS)if(x>=w[0]&&x<=w[1]&&z>=w[2]&&z<=w[3])return typeof w[4]=='function'?w[4](x):w[4];return null};
export const isSea=x=>x>161.2,isle=x=>x>300;
/* 섬과 선착장의 땅 높이 */
export function seaH(x,z){const k=deckAt(x,z);if(k!=null)return isle(x)?Math.max(k,rawH(x,z)):k;return isle(x)?Math.max(-3,rawH(x,z)):SEA}
/* 걸어 다닐 수 있는가 */
export function dry(x,z){if(Math.abs(x)<161.2&&Math.abs(z)<161.2)return true;if(isle(x)&&inland(x,z)>-4)return true;return deckAt(x,z)!=null}
/* 가장 가까운 땅 */
export function shoreAt(x,z){let bx=cl(x,-160,160),bz=cl(z,-160,160),m=hyp(x-bx,z-bz);for(const w of WALKS){const a=cl(x,w[0]+.4,w[1]-.4),b=cl(z,w[2]+.4,w[3]-.4),d=hyp(x-a,z-b);if(d<m){m=d;bx=a;bz=b}}
 if(x>260){const u=x-IX,r=hyp(u,z)||1,d=inland(x,z),k=(r+d-1)/r;if(d<1&&1-d<m){m=1-d;bx=IX+u*k;bz=z*k}else if(d>=1)return[x,z,0]}return[bx,bz,m]}
const box=(x,z,a,b,c,d)=>{const dx=Math.max(a-x,x-b),dz=Math.max(c-z,z-d);return dx>0&&dz>0?hyp(dx,dz):Math.max(dx,dz)};
/* 물 위에서 가장 가까운 땅까지 거리. k가 1이면 부드러운 모래밭 */
export function water(x,z){let d=box(x,z,-162,162,-162,162),k=0;for(const w of BLOCK){const q=box(x,z,...w);if(q<d)d=q}if(x>330){const q=-inland(x,z)*.92;if(q<d){d=q;k=1}}for(const q of[690-x,x+300,280-z,z+280])if(q<d){d=q;k=2}return[d,k]}
