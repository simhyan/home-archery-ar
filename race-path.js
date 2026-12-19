// 경주 트랙의 모양: 꼭짓점을 둥글게 깎아 이은 길. 곧은 길과 왼쪽·오른쪽으로 굽은 길이 섞여 있다. 단위는 m, 바닥은 y=0.
// s: 출발선에서 달린 거리, x: 가운데에서 오른쪽(+, 바깥)·왼쪽(-, 안쪽)으로 벗어난 거리. 위에서 볼 때 시계 반대 방향으로 돈다.
export const HOME=75, RADIUS=48, HALF=7.5, LAPS=2; // HOME: 관람석 앞 곧은 길의 반 길이(z=RADIUS), HALF: 달릴 수 있는 반폭
const CORNERS=[[123,48,48],[121,-64,24],[62,-58,22],[52,-130,23],[-46,-122,24],[-28,-52,22],[-132,-66,24],[-123,48,45]]; // x, z, 굽은 반지름
// 조각: 곧은 길 {s,len,x,z,yaw,k:0}, 굽은 길 {…,k:±1/반지름, cx,cz,r}. k가 +면 왼쪽으로 굽는다
export const PARTS=[];
{const n=CORNERS.length,C=CORNERS.map((b,i)=>{const a=CORNERS[(i+n-1)%n],c=CORNERS[(i+1)%n],d=(p,q)=>{const x=q[0]-p[0],z=q[1]-p[1],l=Math.hypot(x,z);return[x/l,z/l]},u=d(a,b),v=d(b,c),th=Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]);return{b,u,v,th,t:b[2]*Math.tan(Math.abs(th)/2)}});
  let s=0;const line=(x0,z0,x1,z1,u)=>{const len=Math.hypot(x1-x0,z1-z0);PARTS.push({s,len,x:x0,z:z0,yaw:Math.atan2(-u[0],-u[1]),k:0});s+=len};
  C.forEach((c,i)=>{const p=C[(i+n-1)%n],[bx,bz,r]=c.b,x1=bx-c.u[0]*c.t,z1=bz-c.u[1]*c.t;line(i?p.b[0]+p.v[0]*p.t:0,i?p.b[1]+p.v[1]*p.t:RADIUS,x1,z1,c.u);
    const left=c.th<0?1:-1,len=Math.abs(c.th)*r;PARTS.push({s,len,x:x1,z:z1,yaw:Math.atan2(-c.u[0],-c.u[1]),k:left/r,r,cx:x1+left*c.u[1]*r,cz:z1-left*c.u[0]*r});s+=len;
    if(i===n-1)line(bx+c.v[0]*c.t,bz+c.v[1]*c.t,0,RADIUS,c.v)})}
export const LEN=PARTS.at(-1).s+PARTS.at(-1).len;
const wrap=s=>((s%LEN)+LEN)%LEN;
const part=s=>{let i=PARTS.length-1;while(i&&PARTS[i].s>s)i--;return PARTS[i]};
// yaw: 물체의 앞(-z)이 달리는 방향을 보게 하는 y축 회전값
export function at(s,x=0){s=wrap(s);const p=part(s),d=s-p.s,yaw=p.yaw+p.k*d,fx=-Math.sin(yaw),fz=-Math.cos(yaw);let X,Z;
  if(p.k){const q=p.k>0?p.r:-p.r;X=p.cx-fz*q;Z=p.cz+fx*q}else{X=p.x+fx*d;Z=p.z+fz*d}return{x:X-fz*x,z:Z+fx*x,yaw}}
export const curve=s=>part(wrap(s)).k;            // 얼마나 굽었는지(+ 왼쪽, - 오른쪽)
export const bend=s=>curve(s)?1:0;
// 어떤 자리에서 길 가운데까지의 거리(바깥이 +)와 가장 가까운 s
export function near(x,z){let best=1e9,d=0,S=0;for(const p of PARTS){let t;if(p.k){const left=p.k>0?1:-1,vx=x-p.cx,vz=z-p.cz,sx=p.x-p.cx,sz=p.z-p.cz;let a=Math.atan2(sz*vx-sx*vz,sx*vx+sz*vz)*left;const full=p.len/p.r;if(a<0)a=a+2*Math.PI-full<-a?0:a+2*Math.PI;if(a>full)a=a-full<2*Math.PI-a?full:0;t=a*p.r}else t=Math.max(0,Math.min(p.len,(x-p.x)*-Math.sin(p.yaw)+(z-p.z)*-Math.cos(p.yaw)));
    const q=at(p.s+Math.min(t,p.len-1e-6)),ex=x-q.x,ez=z-q.z,l=Math.hypot(ex,ez);if(l<best){best=l;S=p.s+t;d=ex*Math.cos(q.yaw)-ez*Math.sin(q.yaw)>=0?l:-l}}return[d,S]}
