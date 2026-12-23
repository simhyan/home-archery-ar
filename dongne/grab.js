// 사람 붙잡아 들어 메고 던지기: 두 사람의 자세
import {THREE,clamp,lerp,PI} from './gfx.js';
import {turn,leg,arm,footFlex} from './limb.js';
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const T_LIFT=.85,T_THROW=.62,REL=.42;
/* 얼마나 들렸는지(e)와 몸 낮추기(d), 던지는 정도(w) */
const state=(ph,t)=>{if(ph==1){const u=t/T_LIFT;return{e:ss(.32,1,u),d:Math.sin(clamp(u/.8,0,1)*PI)*.2,g:ss(0,.22,u),w:0,r:0}}if(ph==2)return{e:1,d:0,g:1,w:0,r:0};const u=t/T_THROW;return{e:1,d:Math.sin(clamp(u/.42,0,1)*PI)*.13,g:1-ss(.6,1,u),w:ss(0,.26,u)*(1-ss(.3,.5,u)),r:ss(.28,.48,u)*(1-ss(.68,1,u))}};
const V=new THREE.Vector3;
/* 멘 사람. 걷는 다리는 그대로 두고 윗몸만 바꾼다. 서 있을 때는 다리도 버틴다 */
export function carry(b,ph,t,v){const s=state(ph,t),R=b.rest,Pv=b.b.Pelvis,still=1-clamp(v/.8,0,1);b.mvd=1;b.g.updateMatrixWorld(true);
 const pit=.55*s.d/.2*(1-s.e*.5)+.1*s.e-.3*s.w+.55*s.r,yw=-.55*s.w+.35*s.r,ro=.1*s.e*(1-s.r);
 if(still>.5||ph!=2){Pv.position.set(b.px+.02,R.pel-.03-s.d,b.pz);turn(b,'Pelvis',pit*.3,yw*.3,0);turn(b,'Spine',pit*.4,yw*.3,0);leg(b,'L',.17,R.ank,.2+.1*s.r,.25,0,1);leg(b,'R',-.18,R.ank+.05*s.r,-.2,-.25,0,1);footFlex(b,'L',-.1);footFlex(b,'R',-.1-s.r*.3)}
 turn(b,'Spine1',pit*.8,yw*.7,ro*.6);turn(b,'Spine2',pit,yw,ro);turn(b,'Neck',pit*.4,yw*.4,-ro*.5);turn(b,'Head',.05,yw*.2,-ro);
 /* 손: 허리를 잡고 → 어깨에 멘 다리를 감싸고 → 앞으로 뻗는다 */
 const h=s.g,mix=(a,c,k)=>a.map((q,i)=>lerp(q,c[i],k)),y=R.pel;let L=mix([.19,y+.18,.42],[.2,y+.42,.33],s.e),Q=mix([-.19,y+.18,.42],[ph==2?-.05:0,y+.36,.4],s.e);L=mix(L,[.22,y+.5,.62],s.r);Q=mix(Q,[-.2,y+.5,.62],s.r);
 if(h>.05){arm(b,'L',L[0],L[1],L[2],.8,-.5,-.3);if(ph!=2||still>.5)arm(b,'R',Q[0],Q[1],Q[2],-.8,-.5,-.3)}}
/* 들린 사람: 메는 사람 q의 자리에 붙는다. 버둥거린다 */
export function held(b,q,h,ph,t,T){const s=state(ph,t),e=s.e,R=b.rest,Pv=b.b.Pelvis,k=Math.sin(T*9),k2=Math.sin(T*7.3+1),out=s.r;b.mvd=1;b.blob.visible=e<.3;b.g.position.set(q.x,q.y+(q.gy||0),q.z);b.g.rotation.set(0,h+PI,0);b.i.rotation.set(0,0,0);b.i.position.set(0,0,0);
 const y=lerp(R.pel,R.pel+.62,e)+Math.sin(e*PI)*.08-s.d*.6-s.w*.05+out*.1,z=-lerp(.55,.02,e)-out*.6,x=-lerp(0,.2,e);b.b.Pelvis.position.set(b.px+x,y,b.pz+z);b.g.updateMatrixWorld(true);
 const w=.09*k*e;turn(b,'Pelvis',1.05*e,w,0);turn(b,'Spine',1.05*e,w,0);turn(b,'Spine1',1.5*e-.15*(1-e),w,.08*k2*e);turn(b,'Spine2',lerp(-.12,2.05,e)+.08*k*e,w,.12*k2*e);turn(b,'Neck',lerp(-.1,1.9,e),0,0);turn(b,'Head',lerp(-.1,1.7+.2*k2,e),.25*k,0);
 for(const[S,g,a]of[['L',1,k],['R',-1,-k]]){const fx=x+g*.12,fy=lerp(R.ank+(s.d>0?.06*Math.max(0,a):0),y-.66+.13*a,e),fz=lerp(z+.03,z-.36-.12*a,e);leg(b,S,fx,fy,fz,g*.2,-.4*e,1);footFlex(b,S,-.5*e);
  arm(b,S,...(e<.5?[g*.2+x*.5,R.pel+.42+.06*a,z+.42]:[x+g*(.24+.06*a),y-.42+.14*a,z+.42+.1*k2]),g,.1,-.6)}}
/* 물에 빠진 사람: 가슴까지 잠겨 팔을 젓는다 */
export function swim(b,T){const k=Math.sin(T*4.2),c=Math.cos(T*4.2),y=b.rest.pel;b.mvd=1;b.blob.visible=false;b.g.updateMatrixWorld(true);turn(b,'Spine1',.25,.12*k,0);turn(b,'Spine2',.3,.2*k,0);turn(b,'Head',-.1,0,0);for(const[S,g,a,q]of[['L',1,k,c],['R',-1,-k,-c]]){arm(b,S,g*(.35+.12*q),y+.47+.12*a,.38+.18*a,g,-.3,-.4);leg(b,S,g*.13,b.rest.ank+.18+.1*a,-.12+.2*q,g*.3,0,1)}}
