// 성장: 쓴 만큼 총·칼·말·비기가 저마다 세진다. 싸우는 동안에는 글 대신 불꽃과 빛으로 알린다
import * as THREE from 'three';
const NEED=[0,120,320,640,1100,1800,2700,3900,5400,7200],K=['g','s','m','u'],NM={g:'총',s:'무기',m:'말',u:'비기'};
export const level=x=>{let l=1;while(l<10&&x>=NEED[l])l++;return l},part=x=>{const l=level(x);return l>9?1:(x-NEED[l-1])/(NEED[l]-NEED[l-1])};
const rnd=(a=1,b=0)=>b+Math.random()*(a-b);
export const rows=(xp,old)=>K.map(k=>{const a=old?old[k]:xp[k],l=level(xp[k]),up=old&&l>level(a);return`<div class="gr${up?' up':''}"><b>${NM[k]}</b><s><i style="--a:${up?0:part(a)};--b:${part(xp[k])}"></i></s><u>${l}</u></div>`}).join('');
export function makeGrow(X){const{G,CFG,hero,fx,say,trail}=X,xp=CFG.gr={g:0,s:0,m:0,u:0,...CFG.gr},L={},T={};let old={...xp};
  const BL=['#6fb4ff','#7ff0ff','#ffb040','#ffe9b0'],W={xp,L,T,old:()=>old};
  const set=()=>{for(const k of K){L[k]=level(xp[k]);T[k]=L[k]>9?3:L[k]>6?2:L[k]>3?1:0}W.mul={g:1+.045*(L.g-1),s:1+.05*(L.s-1),m:1+.06*(L.m-1),u:1+.05*(L.u-1)};W.reach=1+.025*(L.s-1);W.ki=1+.035*(L.u-1);W.dash=1+.02*(L.m-1);trail.m.material.uniforms.c.value.set(BL[T.s]);trail.m.material.uniforms.w.value=1+.22*T.s};
  W.src=shot=>G.ult||G.dragon>0||G.awake>0?'u':shot?'g':hero.ride?'m':'s';
  W.kill=(k,big)=>{const a=L[k];xp[k]+=big?25:1;if(xp[k]>=NEED[a]&&a<10){set();up(k)}};
  // 단계가 오르는 순간: 빛기둥과 고리
  function up(k){const c={g:[5,2.6,.7],s:[1.4,3.4,6],m:[5,1.6,.4],u:[2,5,4]}[k],y=hero.y;say('gong',{gain:.55,rate:1.35});say('broke',{gain:.35,rate:1.3});fx.ring(hero.x,hero.z,6,'#ffe2a0',.7);X.glow?.();
    for(let i=0;i<46;i++){const a=rnd(6.28),r=rnd(1.25,.5);fx.S.add({x:hero.x+Math.sin(a)*r,y:y+rnd(.8),z:hero.z+Math.cos(a)*r,vx:Math.cos(a)*1.4,vy:rnd(7,2.5),vz:-Math.sin(a)*1.4,L:rnd(1.1,.5),s:rnd(.09,.035),st:.05,a:.95,c,k:1})}}
  // 칼끝과 말발굽의 불꽃
  W.blade=(a,b)=>{const t=T.s;if(!t)return;for(let i=0;i<t;i++)if(Math.random()<.55){const q=rnd(1,.35);fx.S.add({x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q,z:a.z+(b.z-a.z)*q,vx:rnd(1.2,-1.2),vy:rnd(1.8,.2),vz:rnd(1.2,-1.2),L:rnd(.5,.2),s:t>1?rnd(.34,.14):rnd(.06,.03),gs:-.3,a:.8,c:t>1?[3,1.3,.35]:[1.2,3.4,5],k:t>1?2:1,r:rnd(6)})}};
  W.hoof=(S,dt)=>{const t=T.m;if(!t||S.sp<6||S.h>.2)return;const n=(S.boost>0?34:12)*t*dt;for(let i=0;i<n||Math.random()<n-i&&i<1;i++){const s=rnd(.45,-.45),f=rnd(.8,-1.1),sn=Math.sin(S.ry),c=Math.cos(S.ry);fx.S.add({x:S.x+sn*f+c*s,y:hero.y+.06,z:S.z+c*f-sn*s,vx:-sn*rnd(2.4,.4)+rnd(.6,-.6),vy:rnd(1.8,.5),vz:-c*rnd(2.4,.4)+rnd(.6,-.6),L:rnd(.6,.25),s:rnd(.55,.2)*(S.boost>0?1.5:1),gs:-.5,a:.62,c:t>2?[1.2,2.4,5]:[2.8,1.15,.3],k:2,r:rnd(6),in:.1})}};
  W.start=()=>{old={...xp};set()};W.html=()=>rows(xp,old);set();return W}
