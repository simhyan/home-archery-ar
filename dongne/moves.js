// 주인공 몸놀림: 웅크리기, 장애물 넘기, 자유형, 잠수
import {THREE,clamp,lerp,PI} from './gfx.js';
import {turn,leg,arm,footFlex} from './limb.js';
const V=THREE.Vector3,Q=THREE.Quaternion,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const FL=new V,FR=new V,qL=new Q,qR=new Q,qp=new Q;
/* 웅크리기: 걷는 발은 그대로 두고 골반을 낮춘 뒤 무릎을 굽힌다. w 0~1 */
export function crouch(b,w,v){if(w<.01)return;const R=b.rest,Pv=b.b.Pelvis;b.mvd=1;b.g.updateMatrixWorld(true);const f=(n,o,q)=>{b.i.worldToLocal(b.b[n].getWorldPosition(o));b.b[n].getWorldQuaternion(q)};f('L_Foot',FL,qL);f('R_Foot',FR,qR);
 const back=(o,q,n)=>{const e=b.b[n];e.parent.getWorldQuaternion(qp).invert();e.quaternion.copy(qp).multiply(q);e.updateMatrixWorld(true)};
 Pv.position.y-=.36*w;Pv.position.z=b.pz-.12*w;Pv.updateMatrixWorld(true);turn(b,'Pelvis',.34*w,0,0);turn(b,'Spine',.45*w,0,0);turn(b,'Spine1',.58*w,0,0);turn(b,'Spine2',.62*w,0,0);turn(b,'Neck',.3*w,0,0);turn(b,'Head',.05,0,0);
 /* 서 있을 때는 한 발을 앞에 둔다 */const st=(1-clamp(v/.7,0,1))*w;leg(b,'L',lerp(FL.x,.17,st),lerp(FL.y,R.ank,st),lerp(FL.z,.2,st),.35,0,1);leg(b,'R',lerp(FR.x,-.18,st),lerp(FR.y,R.ank+.07,st),lerp(FR.z,-.26,st),-.35,0,1);back(FL,qL,'L_Foot');back(FR,qR,'R_Foot');
 const s=Math.sin(b.ph*PI*2)*clamp(v/1.2,0,1)*.1,y=R.pel;arm(b,'L',.19,y-.24,.36+s,.3,-1,-.5);arm(b,'R',-.19,y-.24,.36-s,-.3,-1,-.5)}
/* 장애물 넘기: 두 손으로 짚고 다리를 옆으로 넘긴다. u 0~1, h 장애물 높이 */
export function vault(b,u,h){const R=b.rest,y=R.pel;b.mvd=1;b.g.updateMatrixWorld(true);const up=ss(.05,.35,u)*(1-ss(.62,.95,u)),lean=Math.sin(clamp(u*1.15,0,1)*PI);turn(b,'Pelvis',.55*lean,0,-.75*up);turn(b,'Spine',.6*lean,0,-.55*up);turn(b,'Spine1',.6*lean,0,-.3*up);turn(b,'Spine2',.5*lean,0,-.1*up);turn(b,'Head',-.1,0,0);
 const hold=ss(0,.18,u)*(1-ss(.55,.78,u)),gy=lerp(y+.15,y-.42,up),gz=lerp(.5,-.35,ss(.15,.75,u));arm(b,'L',lerp(.3,.16,hold),gy,lerp(.25,gz,hold),.9,.2,-.5);arm(b,'R',lerp(-.3,-.4,up),lerp(y+.1,y+.35,up),.3,-.9,-.2,-.5);
 leg(b,'L',lerp(.12,.62,up),lerp(R.ank,y-.12,up),lerp(-.15,.3,up),.3,.6,1);leg(b,'R',lerp(-.12,.45,up),lerp(R.ank,y-.3,up),lerp(.1,.45,up),.2,.6,1);footFlex(b,'L',-.4*up);footFlex(b,'R',-.4*up)}
/* 헤엄: v가 느리면 서서 발장구, 빠르면 몸을 눕혀 자유형. d는 잠긴 정도(0 수면, 1 물속) */
export function stroke(b,t,v,d,pitch){const R=b.rest,y=R.pel,f=Math.max(clamp((v-.4)/1.1,0,1),d*.85),k=t*PI*2;b.mvd=1;b.blob.visible=false;
 const L=lerp(.12,PI/2-.12,f)+pitch*f;b.i.rotation.set(L,0,0);b.i.position.set(0,lerp(0,1.02,f)-Math.sin(L)*0,-lerp(0,.95,f));b.g.updateMatrixWorld(true);
 const a=Math.sin(k),c=Math.cos(k);if(d>.5){/* 물속: 두 팔을 함께 젓는 평영과 돌핀 차기 */const p=(t%1+1)%1,pull=ss(.12,.5,p)*(1-ss(.62,.95,p)),kick=ss(.55,.8,p)*(1-ss(.85,1,p)),q=clamp(v/1.2,.25,1);turn(b,'Pelvis',.06-.12*kick,0,0);turn(b,'Spine1',.05*pull,0,0);turn(b,'Spine2',-.05,0,0);turn(b,'Neck',-.45,0,0);turn(b,'Head',-.75,0,0);
  for(const[S,g]of[['L',1],['R',-1]]){arm(b,S,g*lerp(.12,.6,pull*q),lerp(y+1.12,y+.42,pull*q),lerp(.06,.18,pull*q),g,-.1,-.6);leg(b,S,g*(.11+.16*pull*q),R.ank+.3*pull*q-.02,-.1-.28*pull*q+.12*kick,g*.9,0,.6);footFlex(b,S,-.75)}return}
 /* 물 위: 팔을 번갈아 앞으로 뻗어 당긴다 */const ro=.42*a*f;turn(b,'Pelvis',.05,ro*.5,0);turn(b,'Spine',.05,ro*.7,0);turn(b,'Spine1',.02,ro,0);turn(b,'Spine2',-.04,ro*1.15,0);turn(b,'Neck',-.35*f,-ro*.4,0);turn(b,'Head',-.62*f,-ro*.9+Math.max(0,a)*.35*f,0);
 for(const[S,g,p]of[['L',1,t],['R',-1,t+.5]]){const u=(p%1+1)%1,A=u*PI*2,rec=Math.sin(A)<0;/* 위로 지나가는 동안은 팔꿈치를 든다 */const up=Math.cos(A)*.62,fw=-Math.sin(A);const x=g*(.24+.1*Math.max(0,-fw)),yy=y+.52+up,zz=lerp(-.02,-.34,Math.max(0,fw))*1+Math.max(0,-fw)*.55;const sx=g*(.34+.12*Math.sin(k)),sy=y+.42+.1*a*g,sz=.4+.12*c*g;arm(b,S,lerp(sx,x,f),lerp(sy,yy,f),lerp(sz,zz,f),g,rec?.1:-.2,rec?-1:-.5);
  const kk=Math.sin(k*3+(g>0?0:PI));leg(b,S,g*.11,lerp(R.ank+.16+.1*kk,R.ank-.02,f),lerp(-.1+.16*kk,.02+.17*kk,f),g*.2,0,1);footFlex(b,S,-.75*f)}}
/* 숨쉬기와 무게 옮기기: 가만히 서 있을 때 */
export function breathe(b,t,w){if(w<.05||b.mvd)return;const q=Math.sin(t*1.7)*.012*w;b.i.position.y+=q*.35}
