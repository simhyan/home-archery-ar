/* 층이 있는 실내: 지하 주차장, 저택 차고. 계단은 실제로 걸어서 오르내린다 */
import {THREE,paintTex,PI} from './gfx.js';
import {kit} from './homes.js';
export const DOWN=[];
import {carMesh} from './models.js';
const text=(s,bg,fg,w=256,h=128,f=84)=>paintTex(w,h,g=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font=`400 ${f}px "Do Hyeon","Malgun Gothic",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(s,w/2,h/2+4,w-20)},{rep:false});
/* 기울어진 난간 손잡이: 네 면 */
export function slope(t,a,b,r,c){const{B,X,FY,RZ,col}=t,k=col(c),p=(q,u,v)=>[X+q[0]+(b[2]==a[2]?0:u),FY+q[1]+v,RZ+q[2]+(b[2]==a[2]?u:0)],n=(x,y)=>b[2]==a[2]?[0,y,x]:[x,y,0];for(const s of[1,-1]){B.quad(p(a,-r,s*r),p(a,r,s*r),p(b,r,s*r),p(b,-r,s*r),n(0,s),k);B.quad(p(a,r,s*r),p(a,-r,s*r),p(b,-r,s*r),p(b,r,s*r),n(0,s),k);B.quad(p(a,s*r,-r),p(a,s*r,r),p(b,s*r,r),p(b,s*r,-r),n(s,0),k);B.quad(p(a,s*r,r),p(a,s*r,-r),p(b,s*r,-r),p(b,s*r,r),n(s,0),k)}}
/* 유리 난간: x0,z0에서 x1,z1까지 */
export function rail(t,x0,z0,x1,z1,y=0){const{bx,steel}=t,L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/1.6)),v=x0==x1;for(let i=0;i<=n;i++)bx(x0+(x1-x0)*i/n,y,z0+(z1-z0)*i/n,.05,1.02,.05,steel);bx((x0+x1)/2,y+1.02,(z0+z1)/2,v?.07:L+.06,.05,v?L+.06:.07,'#8a6a48');for(const h of[.2,.45,.7])bx((x0+x1)/2,y+h,(z0+z1)/2,v?.02:L,.02,v?L:.02,steel)}
let sh;const shade=()=>sh??=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:paintTex(128,128,(g,w,h)=>{const i=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=Math.abs(x/63.5-1),b=Math.abs(y/63.5-1),f=u=>{u=Math.min(1,Math.max(0,(1-u)/.42));return u*u*(3-2*u)};i.data[(y*w+x)*4+3]=200*f(a)*f(b)}g.putImageData(i,0,0)},{rep:false})});
/* 방 안에 차 한 대 세우기 */
export function putCar(g,x,y,z,h,type,c){const v=carMesh(type,c),b=v.R?.e||{w:.9,l:2.2},two=!v.R,s=new THREE.Mesh(new THREE.PlaneGeometry(two?1:2.5,two?2.4:5.4),shade()),o=new THREE.Group;s.rotation.x=-PI/2;s.position.y=.012;o.add(v.g,s);o.position.set(x,y,z);o.rotation.y=h;g.add(o);return o}
const LINE='#e8e6dc';
/* ---------- 15 지하 주차장 ---------- */
export const LOT=Array.from({length:8},(_,i)=>[-11.2+i*3.2,20.9,PI]),GAR=[[-3.5,5.3,PI],[0,5.3,PI],[3.5,5.3,PI]];
DOWN.push({n:'지하 주차장',w:30,d:24,h:6.5,lh:3.2,fl:2,dy:3.5,free:1,lot:1,wall:'#c9ccc8',low:'#c9ccc8',floor:'#8d9490',wood:'#7a5a3e',menu:[],hi:'지하 주차장입니다. 계단으로 내려가면 내 차가 서 있습니다',
hgt:(x,z)=>z<2.8&&x>-3?x<3?3.5:x<10?3.5*(1-(x-3)/7):0:0,ceil:(x,z)=>z>2.8||x<-3?3.2:6.5,
make(t){const{bx,hard,P,g,X,RZ,FY,lm}=t,k=kit(t),sp=[],cc='#b9bdb9',yl='#e0a92a';
 /* 낮은 천장판과 계단실 벽 */bx(0,3.2,13.45,30,.3,21.1,cc);bx(-9,3.2,1.45,12,.3,2.9,cc);bx(3.5,0,2.86,13,6.5,.12,'#d5d7d2');hard(3.5,2.86,13,.12,9);bx(-3.06,0,1.4,.12,6.5,2.8,'#d5d7d2');hard(-3.06,1.4,.12,2.8,9);bx(12.5,3.2,2.86,5,3.3,.12,'#d5d7d2');
 /* 계단 */bx(0,0,1.4,6,3.5,2.8,'#a8aca7');for(let i=0;i<20;i++){const h=3.5-(i+1)*.175;if(h>.01)bx(3+i*.35+.175,0,1.4,.35,h,2.8,'#a8aca7');bx(3+i*.35+.32,h+.001,1.4,.05,.008,2.8,yl)}for(const z of[.12,2.7]){slope(t,[3,4.45,z],[10,.95,z],.03,'#c9ced2');for(let i=0;i<=5;i++)bx(3+i*1.4,3.5-i*.7,z,.04,.95,.04,'#c9ced2')}
 for(const x of[-1.6,5,11.5]){P(null,x,x>10?3.15+3.2:6.2,2.76,1.4,.12,PI,false,[3,2.9,2.6])}P(text('지하 1층','#17489c','#fff'),7.2,2.4,2.78,1.8,.9,PI,false,1.1);P(text('내 차','#0f5a44','#fff'),0,2.75,23.96,2.4,.8,PI,false,1.2);P(text('나가는 계단','#0b7a43','#fff',384,128,70),12.4,2.62,2.94,2.1,.55,0,false,1.2);
 /* 기둥: 노란 모서리 띠 */for(const x of[-8,-1.6,4.8,11.2])for(const z of[8.1,17.7]){bx(x,0,z,.62,3.2,.62,'#cfd2cd');bx(x,.12,z,.65,.9,.65,yl);bx(x,.42,z,.66,.14,.66,'#22262a');bx(x,.74,z,.66,.14,.66,'#22262a');hard(x,z,.62,.62,9)}
 /* 주차 금과 바퀴 막이 */for(let i=0;i<=8;i++)bx(-12.8+i*3.2,.002,20.9,.1,.006,5.6,LINE);for(let i=0;i<8;i++)bx(-11.2+i*3.2,0,23.35,1.8,.12,.18,yl);
 const Q=[['sedan','#d9dcdd'],['suv','#23282e'],null,['mini','#c98a2a'],['sedan','#5c2024'],['sports','#17489c']];for(let i=0;i<=6;i++)bx(-13.2+i*3.2,.002,6,.1,.006,5.2,LINE);Q.forEach((q,i)=>{if(!q)return;const x=-11.6+i*3.2;putCar(g,X+x,FY,RZ+6,i%2?0:PI,...q);hard(x,6,1.9,4.7,1.4)});
 /* 길 화살표 */for(const[x,s]of[[-6,1],[4,1]]){bx(x,.003,12.9,2.2,.006,.16,LINE);for(let i=0;i<5;i++)bx(x+1.1+i*.12,.003,12.9,.13,.006,.9-i*.18,LINE)}
 /* 배관, 셔터 */for(const[z,r,c]of[[10.2,.22,'#b23a2e'],[10.7,.14,'#9aa1a5'],[16,.3,'#aeb4b7']])bx(0,3.2-r-.08,z,30,r,r,c);bx(-14.9,0,12.9,.12,2.9,6,'#7d8589');for(let i=0;i<14;i++)bx(-14.82,.1+i*.2,12.9,.05,.03,6,'#5c6367');P(text('나가는 길','#e0a92a','#22262a',384,128,70),-14.78,3.02,12.9,2,.32,PI/2,false,1);
 for(const x of[-9,0,9])for(const z of[12.9,19.2]){bx(x,3.12,z,2.4,.08,.3,'#d9d9d6');P(null,x,3.115,z,2.3,.2,0,false,[3.2,3.3,3.2]).rotation.x=PI/2;lm(x,z,1.15,.1)}for(const x of[-7,3]){bx(x,3.12,5,2.4,.08,.3,'#d9d9d6');P(null,x,3.115,5,2.3,.2,0,false,[3.2,3.3,3.2]).rotation.x=PI/2;lm(x,5,1.15,.1)}
 k.lift(-9,sp);LOT.forEach(([x],i)=>sp.push({t:'mycar',i,x,z:18.1}));return sp},slots:LOT});
/* ---------- 16 저택 차고 ---------- */
DOWN.push({n:'차고',w:12,d:9,h:3.3,fl:2,free:1,home:1,wall:'#e6e3dc',low:'#d2cec4',floor:'#9a9c99',wood:'#7a5a3e',menu:[],hi:'차고입니다. 차 앞에 서면 타고 나갈 수 있습니다',
make(t){const{bx,hard,P,W2,RD,steel,dark}=t,sp=[];
 /* 셔터 문 */bx(0,0,RD-.05,11.2,2.7,.08,'#f1efe9');for(let i=0;i<9;i++)bx(0,.3+i*.3,RD-.1,11.2,.025,.03,'#c4c1b8');for(const x of[-1.75,1.75])bx(x,0,RD-.12,.16,2.8,.12,'#d9d5ca');
 for(let i=0;i<=3;i++)bx(-5.25+i*3.5,.002,5.6,.08,.006,5,'#e0a92a');
 /* 작업대와 공구 */bx(-4,.0,.42,3.2,.86,.6,'#3d4b57');bx(-4,.86,.42,3.3,.06,.7,'#8a6a48');hard(-4,.42,3.3,.7);bx(-4,1.2,.08,3.2,1.1,.05,'#c9a26a');for(let i=0;i<9;i++){const h=.22+(i*7%5)*.09;bx(-5.4+i*.34,2.18-h,.13,.06,h,.03,i%3?steel:'#b3161b');bx(-5.4+i*.34,2.18-h-.12,.14,.075,.14,.045,i%2?dark:'#d8382c')}bx(-4.8,.92,.45,.5,.24,.26,'#b3161b');bx(-3.3,.92,.42,.34,.16,.3,'#2f6f7c');
 bx(4.4,0,.4,2,.95,.6,'#b3161b');for(let i=0;i<4;i++)bx(4.4,.12+i*.21,.71,1.85,.02,.02,'#e9e4dc');bx(4.4,.95,.4,2.05,.04,.64,dark);hard(4.4,.4,2,.6);
 /* 타이어 더미와 선반 */for(let i=0;i<4;i++){const y=i*.23;bx(2.6,y,.5,.66,.21,.46,'#1b1d20');bx(2.6,y,.5,.46,.21,.66,'#1b1d20')}hard(2.6,.5,.7,.7);for(const y of[.9,1.5,2.1]){bx(-W2+.24,y,3.6,.42,.04,3,'#7d8589');for(let i=0;i<5;i++)bx(-W2+.24,y+.04,2.4+i*.58,.3,.2+(i*3%4)*.06,.4,['#8a6a48','#2f7fc4','#d9d5ca','#3f9e58','#e08a2c'][(i+y*10|0)%5])}
 GAR.forEach(([x],i)=>sp.push({t:'mycar',i,x,z:2.95}));return sp},slots:GAR});
