// 가게 안: 동네 바깥 먼 곳(북쪽 z=340)에 방을 지어 두고 문으로 드나든다. 방은 처음 들어갈 때 짓는다
import {THREE,scene,std,paintTex,PI} from './gfx.js';
import {solid} from './town.js';
import {body,animate,PF} from './models.js';
export const RW=10,RD=8,RH=3.1,RZ=340,FY=.17,roomX=k=>-140+k*40,indoor=q=>q.z>300;
const col=h=>new THREE.Color(h),won=v=>v.toLocaleString();
/* 가게 종류: 계산대에서 파는 것과 벽·바닥 색 */
export const KINDS=[
 {n:'치킨집',item:'치킨 한 마리',price:18000,heal:100,wall:'#efe3cf',low:'#8f2f22',floor:'#b9aa94',wood:'#7a4a2a',menu:[['후라이드','18,000'],['양념','19,000'],['반반','19,000']]},
 {n:'편의점',item:'삼각김밥',price:1500,heal:20,wall:'#f3f5f6',low:'#dfe5e8',floor:'#d9dde0',wood:'#e9ecee',menu:[['삼각김밥','1,500'],['컵라면','1,800'],['도시락','5,200']]},
 {n:'카페',item:'커피 한 잔',price:4500,heal:30,wall:'#e9dfd0',low:'#5a4334',floor:'#8c6f55',wood:'#6b4a33',menu:[['아메리카노','4,500'],['카페라테','5,000'],['조각 케이크','6,500']]},
 {n:'정육점',item:'불고기 한 근',price:12000,heal:70,wall:'#f4f1ee',low:'#b52d2d',floor:'#c9cdd0',wood:'#eef0f1',menu:[['불고기','12,000'],['삼겹살','15,000'],['한우 등심','48,000']]},
 {n:'약국',item:'약',price:5000,heal:60,wall:'#f3f7f5',low:'#cfe3d9',floor:'#dfe4e2',wood:'#f4f6f5',menu:[['감기약','5,000'],['파스','3,500'],['영양제','25,000']]},
 {n:'미용실',item:'머리 손질',price:15000,cut:1,wall:'#efe6e6',low:'#3a3336',floor:'#9a8f8c',wood:'#2f2a2c',menu:[['커트','15,000'],['펌','60,000'],['염색','50,000']]},
 {n:'국밥집',item:'국밥 한 그릇',price:9000,heal:80,wall:'#eadfc6',low:'#6e4a2c',floor:'#a08a6c',wood:'#5e3d22',menu:[['돼지국밥','9,000'],['순대국밥','9,000'],['수육','25,000']]},
 {n:'빵집',item:'빵',price:3000,heal:35,wall:'#f3e8d2',low:'#b98a52',floor:'#b89c78',wood:'#9a6d3e',menu:[['소금빵','3,000'],['단팥빵','2,500'],['식빵','4,800']]},
 {n:'하와이 호텔',item:'바다 보이는 방에서 쉬기',price:30000,heal:100,rest:1,w:18,d:13,h:4.6,wall:'#f6efe2',low:'#c99a62',floor:'#d8cbb4',wood:'#8a5a34',menu:[['바다 보이는 방','30,000'],['과일 주스','4,000'],['꽃목걸이','0']]}];

/* 상자를 한 덩어리로 모으는 통 */
function Bag(){const P=[],N=[],C=[],I=[];const v=new THREE.Vector3,a1=new THREE.Vector3,a2=new THREE.Vector3;
 const quad=(a,b,c,d,n,k)=>{a1.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);a2.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);v.crossVectors(a1,a2);const L=v.dot(a1.set(...n))<0?[a,d,c,b]:[a,b,c,d],i=P.length/3;for(const p of L){P.push(...p);N.push(...n);C.push(k.r,k.g,k.b)}I.push(i,i+1,i+2,i,i+2,i+3)};
 /* x,z 가운데, y 바닥 */
 const box=(x,y,z,w,h,d,k)=>{const x0=x-w/2,x1=x+w/2,y1=y+h,z0=z-d/2,z1=z+d/2;quad([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],[0,1,0],k);quad([x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],[0,-1,0],k);quad([x0,y,z1],[x1,y,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],k);quad([x0,y,z0],[x1,y,z0],[x1,y1,z0],[x0,y1,z0],[0,0,-1],k);quad([x1,y,z0],[x1,y,z1],[x1,y1,z1],[x1,y1,z0],[1,0,0],k);quad([x0,y,z0],[x0,y,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],k)};
 const geo=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);return g};return{quad,box,geo}}
export {Bag};
let matIn,matPic;
const mats=()=>{matIn??=std({vertexColors:true,key:'inside',roughness:.7,glsl:{color:'if(vW.y<.2){vec2 g=fract(vW.xz*1.667);float ln=step(.02,g.x)*step(.02,g.y);diffuseColor.rgb*=mix(.7,1.,ln)*(.93+.12*vn(floor(vW.xz*1.667)*7.3));}else diffuseColor.rgb*=.95+.1*fbm(vW.xz*2.+vW.y*3.);',rough:'if(vW.y<.2)roughnessFactor=.32;'}})};
/* 그림 붙은 판: lit=false면 스스로 빛난다(차림표, 불빛) */
function pan(g,t,x,y,z,w,h,ry,lit,k=1){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),lit?std({map:t,key:'inPic',roughness:.55}):new THREE.MeshBasicMaterial({map:t||null,color:new THREE.Color(k,k,k)}));if(!lit&&!t)m.material.color.setRGB(...(Array.isArray(k)?k:[k,k,k]));m.position.set(x,y,z);m.rotation.y=ry;g.add(m);return m}

/* ---------- 그림 ---------- */
const T={};
const rnd=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
function goods(key,bg,cols,o={}){return T[key]??=paintTex(512,256,(g,w,h)=>{const r=rnd(key.length*977+cols.length*31);g.fillStyle=bg;g.fillRect(0,0,w,h);const rows=o.rows||4,rh=h/rows;for(let y=0;y<rows;y++){g.fillStyle=o.shelf||'#8d8f92';g.fillRect(0,(y+1)*rh-7,w,7);let x=6;while(x<w-10){const kw=o.round?30+r()*14:12+r()*20,kh=o.round?rh*.42:(.45+r()*.4)*(rh-12),c=cols[Math.floor(r()*cols.length)],n=o.round?1:1+Math.floor(r()*4);for(let i=0;i<n&&x<w-kw-4;i++){g.fillStyle=c;if(o.round){g.beginPath();g.ellipse(x+kw/2,(y+1)*rh-9-kh/2,kw/2,kh/2,0,0,7);g.fill();g.fillStyle='#fff3';g.beginPath();g.ellipse(x+kw/2-4,(y+1)*rh-9-kh*.62,kw/4,kh/6,0,0,7);g.fill()}else if(o.bottle){g.fillRect(x+kw*.3,(y+1)*rh-7-kh-8,kw*.4,10);g.fillRect(x,(y+1)*rh-7-kh,kw,kh);g.fillStyle='#fff9';g.fillRect(x+2,(y+1)*rh-7-kh*.6,kw-4,kh*.25)}else{g.fillRect(x,(y+1)*rh-7-kh,kw,kh);g.fillStyle='#ffffffb0';g.fillRect(x+2,(y+1)*rh-7-kh*.72,kw-4,kh*.22)}x+=kw+2}x+=o.round?8:3+r()*10}}},{rep:false})}
const TEX={
 view:()=>T.view??=paintTex(512,464,(g,w,h)=>{let q=g.createLinearGradient(0,0,0,h*.55);q.addColorStop(0,'#3f8fd6');q.addColorStop(1,'#cfe9f3');g.fillStyle=q;g.fillRect(0,0,w,h);q=g.createLinearGradient(0,h*.52,0,h*.8);q.addColorStop(0,'#12617f');q.addColorStop(1,'#35c4bd');g.fillStyle=q;g.fillRect(0,h*.52,w,h*.3);g.fillStyle='#f0dcae';g.beginPath();g.moveTo(0,h*.84);g.quadraticCurveTo(w*.5,h*.74,w,h*.8);g.lineTo(w,h);g.lineTo(0,h);g.fill();g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.moveTo(0,h*.835);g.quadraticCurveTo(w*.5,h*.735,w,h*.795);g.stroke();for(const[x,s]of[[70,1],[430,1.2]]){g.strokeStyle='#5d4630';g.lineWidth=12*s;g.beginPath();g.moveTo(x,h);g.quadraticCurveTo(x+10,h*.7,x+26*s,h*.42);g.stroke();for(let i=0;i<9;i++){const a=i*.7;g.strokeStyle=i%2?'#2d6b2f':'#458a3a';g.lineWidth=11*s;g.beginPath();g.moveTo(x+26*s,h*.42);g.quadraticCurveTo(x+26*s+Math.cos(a)*60*s,h*.42+Math.sin(a)*40*s-30,x+26*s+Math.cos(a)*110*s,h*.42+Math.sin(a)*60*s+26);g.stroke()}}},{rep:false}),
 keys:()=>T.keys??=paintTex(512,300,(g,w,h)=>{g.fillStyle='#7a4a2a';g.fillRect(0,0,w,h);for(let y=0;y<5;y++)for(let x=0;x<9;x++){g.fillStyle='#50301b';g.fillRect(12+x*55,10+y*58,46,48);if((x*7+y*3)%4){g.fillStyle='#e6c26a';g.fillRect(32+x*55,20+y*58,6,20);g.beginPath();g.arc(35+x*55,18+y*58,8,0,7);g.fill()}}},{rep:false}),
 shop:()=>goods('shop','#eef1f3',['#d33','#28a','#fb0','#3a5','#f70','#fff','#83c','#e57','#2bb']),
 drink:()=>goods('drink','#dcefff',['#1f7ad1','#2aa05a','#e33','#f4a41c','#6b3aa8','#111','#f2f2f2'],{bottle:1,shelf:'#bcd3e6'}),
 med:()=>goods('med','#f6faf8',['#fff','#5b9','#8cc','#fc8','#9bd','#e88','#3a8'],{shelf:'#c7d6cf'}),
 bread:()=>goods('bread','#f1e3c6',['#c98a3c','#b06f2a','#d9a55a','#8f5a22','#e3bd7a'],{round:1,shelf:'#8c6236',rows:3}),
 meat:()=>goods('meat','#f6f3f1',['#b3202a','#c9343c','#a01822','#d85a5f','#8c1620'],{round:1,shelf:'#dfe6e8',rows:3})};
function menuTex(K){return T['m'+K.n]??=paintTex(512,160,(g,w,h)=>{g.fillStyle='#1d1f22';g.fillRect(0,0,w,h);g.fillStyle='#ffd65a';g.font='400 40px "Do Hyeon","Malgun Gothic",sans-serif';g.textBaseline='middle';g.textAlign='left';g.fillText(K.n,18,30);g.fillStyle='#ffffff30';g.fillRect(16,54,w-32,2);g.font='400 26px "Do Hyeon","Malgun Gothic",sans-serif';K.menu.forEach(([a,b],i)=>{const y=78+i*30;g.fillStyle='#f4f1ea';g.textAlign='left';g.fillText(a,20,y);g.textAlign='right';g.fillStyle='#ffd65a';g.fillText(b+'원',w-20,y)})},{rep:false})}
const exitTex=()=>T.exit??=paintTex(256,64,(g,w,h)=>{g.fillStyle='#0c7a43';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='700 34px "Malgun Gothic",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('나가는 곳',w/2,h/2+2)},{rep:false});

/* ---------- 방 짓기 ---------- */
const ROOMS={};
export function room(k){if(ROOMS[k])return ROOMS[k];mats();const K=KINDS[k],RW=K.w||10,RD=K.d||8,RH=K.h||3.1,X=roomX(k),g=new THREE.Group(),B=Bag(),W2=RW/2,C=s=>col(s);
 const bx=(x,y,z,w,h,d,c)=>B.box(X+x,FY+y,RZ+z,w,h,d,typeof c=='string'?C(c):c),hard=(x,z,w,d,h=1)=>solid(X+x,RZ+z,w,d,h),P=(t,x,y,z,w,h,ry,lit,kk)=>pan(g,t,X+x,FY+y,RZ+z,w,h,ry,lit,kk);
 const wall=C(K.wall),low=C(K.low),wood=C(K.wood),dark=C('#2a2c2f'),steel=C('#b9bec2');
 /* 바닥, 천장, 벽 */
 bx(0,-.3,RD/2,RW+.6,.3,RD+.6,K.floor);bx(0,RH,RD/2,RW+.6,.3,RD+.6,'#f2f1ed');
 for(const[x,z,w,d]of[[0,-.15,RW+.6,.3],[0,RD+.15,RW+.6,.3],[-W2-.15,RD/2,.3,RD],[W2+.15,RD/2,.3,RD]]){bx(x,0,z,w,RH,d,wall);hard(x,z,w,d,9)}
 for(const[x,z,w,d]of[[0,.02,RW,.04],[0,RD-.02,RW,.04],[-W2+.02,RD/2,.04,RD],[W2-.02,RD/2,.04,RD]]){bx(x,0,z,w,1,d,low);bx(x,1,z,w+(w>d?0:.03),.06,d+(w>d?.03:0),low.clone().multiplyScalar(.75))}
 /* 천장 등 */
 for(const x of[-3,0,3])for(const z of[2,5.6]){bx(x,RH-.06,z,1.5,.06,.42,'#d9d9d6');P(null,x,RH-.065,z,1.4,.32,0,false,[3.2,3,2.6]).rotation.x=PI/2}
 /* 문: 밖이 환한 유리문 */
 bx(0,0,.06,2.3,2.5,.1,dark);P(null,-.52,1.17,.12,.96,2.2,0,false,[1.25,1.4,1.55]);P(null,.52,1.17,.12,.96,2.2,0,false,[1.25,1.4,1.55]);bx(-.06,.95,.14,.03,.5,.04,steel);bx(.06,.95,.14,.03,.5,.04,steel);P(exitTex(),0,2.72,.06,.9,.22,0,false,1.3);
 bx(0,0,.75,2,.012,1.1,'#3b3d40');
 /* 계산대와 차림표 */
 const cx=2.3,cz=RD-2.1;bx(cx,0,cz,3.8,.98,.75,wood);bx(cx,.98,cz,3.9,.05,.85,wood.clone().multiplyScalar(1.25));hard(cx,cz,3.8,.75);bx(cx+1.2,1.03,cz,.42,.3,.36,dark);bx(cx+1.2,1.33,cz-.05,.36,.22,.05,'#30343a');
 P(menuTex(K),cx,2.35,RD-.05,3.4,1.06,PI,false,1.15);
 const table=(x,z,c=wood)=>{bx(x,.7,z,1.1,.05,.75,c.clone().multiplyScalar(1.15));bx(x,0,z,.09,.7,.09,dark);bx(x,0,z,.5,.03,.5,dark);hard(x,z,1,.7);for(const s of[-1,1]){bx(x,0,z+s*.72,.42,.44,.4,c);bx(x,.44,z+s*.9,.42,.42,.05,c)}};
 const rack=(x,z,len,t)=>{bx(x,0,z,.5,1.55,len,'#c9cdd0');hard(x,z,.5,len,1.5);P(t,x+.255,.8,z,len-.1,1.45,PI/2,true);P(t,x-.255,.8,z,len-.1,1.45,-PI/2,true);bx(x,1.55,z,.56,.04,len+.06,'#9da2a6')};
 const back=(t,x,w)=>{bx(x,0,RD-.25,w,2.05,.4,'#d5d8da');P(t,x,1.05,RD-.455,w-.12,1.9,PI,true)};
 if(k==0){for(const[x,z]of[[-3.5,2],[-3.5,4.8],[-1.6,2.9],[-1.6,5.3]])table(x,z);bx(3.4,0,RD-.55,1.6,.95,.7,steel);bx(3.4,.95,RD-.55,1.5,.45,.6,'#8d9296');bx(1.4,0,RD-.55,1.4,.95,.7,steel);P(null,3.4,1.9,RD-.2,1.4,.5,PI,false,[2.4,1.2,.4])}
 else if(k==1){rack(-3.4,3.6,3.6,TEX.shop());rack(-1.5,3.6,3.6,TEX.shop());bx(-W2+.3,0,RD/2+.3,.55,2.2,5.6,'#e3e7ea');hard(-W2+.3,RD/2+.3,.55,5.6,2.2);P(TEX.drink(),-W2+.59,1.15,RD/2+.3,5.4,2,PI/2,false,1.25);back(TEX.shop(),-1.6,3.6);bx(3.9,0,2.6,.7,1.1,1.6,'#e94f37');hard(3.9,2.6,.7,1.6)}
 else if(k==2){for(const[x,z]of[[-3.5,2],[-3.5,4.8],[-1.2,3.4]])table(x,z);bx(cx-.9,1.03,cz,.5,.42,.45,'#a8acb0');bx(cx-.2,1.03,cz,.3,.3,.3,'#e8e4da');for(const[x,z]of[[-3.5,2],[-3.5,4.8],[-1.2,3.4]]){bx(x,2.15,z,.03,.95,.03,dark);P(null,x,2.13,z,.3,.3,0,false,[3,2.2,1.2]).rotation.x=PI/2;bx(x,2.13,z,.34,.16,.34,'#2b2420')}bx(-W2+.25,0,6.9,.4,1.1,1.8,wood);P(TEX.bread(),3.4,1.5,RD-.045,1.3,.7,PI,true)}
 else if(k==3){bx(-1.9,0,cz,4.2,.95,.9,'#f1f3f4');hard(-1.9,cz,4.2,.9);P(TEX.meat(),-1.9,.955,cz,4.,.8,0,true).rotation.x=-PI/2;bx(-1.9,.95,cz-.42,4.2,.42,.04,'#cfe6ee');P(TEX.meat(),-2,1.75,RD-.045,3.4,1.3,PI,true);for(const x of[-3.4,-1.9,-.4])P(null,x,2.4,cz,.5,.14,0,false,[3,.9,.8]).rotation.x=PI/2;bx(-W2+.45,0,2.4,.8,1.9,1.5,'#dfe5e8');hard(-W2+.45,2.4,.8,1.5,1.9)}
 else if(k==4){back(TEX.med(),-2.2,4.6);back(TEX.med(),4.25,1.2);rack(-3,3,2.6,TEX.med());bx(-W2+.35,0,5.6,.5,.45,2.2,'#5e9c7e');bx(-W2+.12,.45,5.6,.08,.45,2.2,'#5e9c7e');hard(-W2+.35,5.6,.5,2.2);P(null,0,2.55,.06,.2,.5,0,false,[.3,2.4,1.1]);P(null,0,2.55,.065,.5,.2,0,false,[.3,2.4,1.1])}
 else if(k==5){for(const z of[1.9,3.9,5.9]){P(null,-W2+.05,1.55,z,1.1,1.3,PI/2,false,[.95,1.02,1.08]);bx(-W2+.2,.85,z,.36,.05,1.3,wood);bx(-W2+1.3,0,z,.16,.45,.16,steel);bx(-W2+1.3,.45,z,.56,.12,.56,dark);bx(-W2+1.62,.57,z,.08,.6,.52,dark);hard(-W2+1.3,z,.6,.6);bx(-W2+.03,.86,z,.04,1.4,1.2,'#d8c9a8')}bx(-.4,0,RD-.55,3,.42,.8,'#6d5560');bx(-.4,.42,RD-.2,3,.5,.14,'#6d5560');hard(-.4,RD-.5,3,.8);bx(3.9,0,2.4,.5,1.5,1.4,wood);hard(3.9,2.4,.5,1.4,1.5);P(TEX.med(),3.64,.85,2.4,1.3,1.2,-PI/2,true)}
 else if(k==6){for(const[x,z]of[[-3.6,1.9],[-3.6,4.3],[-3.6,6.6],[-1.3,2.6],[-1.3,5.4]])table(x,z);bx(3.5,0,RD-.55,1.4,.8,.7,steel);bx(3.5,.8,RD-.55,.7,.55,.6,'#3a3c3e');bx(1.6,0,RD-.55,1.2,.8,.7,steel);bx(1.6,.8,RD-.55,.6,.45,.5,'#3a3c3e');bx(W2-.06,1.3,2.8,.04,1.2,2.6,'#fffdf2');for(let i=0;i<4;i++)bx(W2-.09,1.5,1.9+i*.6,.02,.8,.3,'#7b1f12')}
 else if(k==8){/* 호텔 로비: 소파, 야자 화분, 바다 보이는 창, 등나무 전등 */
  const sofa=(x,z,ry,c)=>{const s=ry?1:0,w=s?.95:2.3,d=s?2.3:.95;bx(x,.12,z,w,.34,d,c);bx(x+(s?ry*.4:0),.4,z+(s?0:.4),s?.2:2.3,.5,s?2.3:.2,c);bx(x,.46,z,w*.86,.1,d*.86,'#fbf6ea');hard(x,z,w,d,.8)},low2=(x,z)=>{bx(x,.36,z,1.2,.06,.8,wood);for(const a of[-.5,.5])bx(x+a,0,z,.07,.36,.6,dark);hard(x,z,1.1,.7,.5);bx(x,.42,z,.22,.2,.22,'#f4f1ea');bx(x,.62,z,.3,.14,.3,'#f2417a')};
  bx(-4.6,.005,5,6.4,.02,5.4,'#2f8f93');bx(-4.6,.012,5,5.7,.02,4.7,'#efe3cb');sofa(-4.6,7,0,'#2f8f93');sofa(-7,5,-1,'#e8dcc4');sofa(-2.2,5,1,'#e8dcc4');low2(-4.6,5.1);
  const pot=(x,z,s=1)=>{bx(x,0,z,.6*s,.55*s,.6*s,'#b86a42');bx(x,.5*s,z,.12,1.3*s,.12,'#7a5a3a');for(let i=0;i<9;i++){const a=i*.7,L=.85*s;for(let q=0;q<4;q++)bx(x+Math.cos(a)*L*(q+.5)/4,1.75*s+.34*s*Math.sin((q+.6)/4*2.6)-(i%2)*.15,z+Math.sin(a)*L*(q+.5)/4,.3*s,.03,.3*s,i%2?'#3f7f3a':'#5a9a46')}hard(x,z,.6*s,.6*s,1)};
  pot(-8.2,1.2,1.25);pot(8.2,1.2,1.25);pot(-8.2,11.9,1.4);pot(7.9,6.2,1.1);
  /* 바다가 보이는 큰 창 */for(const z of[3.2,7,10.6]){P(TEX.view(),-W2+.06,2.15,z,3.2,2.9,PI/2,false,1.1);for(const q of[-1.6,0,1.6])bx(-W2+.1,.7,z+q,.08,2.95,.09,'#fbf6ea');bx(-W2+.1,2.2,z,.07,.07,3.2,'#fbf6ea');bx(-W2+.1,.62,z,.14,.09,3.4,'#fbf6ea')}
  for(const[x,z]of[[-4.6,5.1],[0,3],[4.6,5.4],[2.3,9.6]]){bx(x,3.72,z,.04,.9,.04,dark);bx(x,3.3,z,.95,.42,.95,'#c9a064');P(null,x,3.29,z,.8,.8,0,false,[3,2.2,1.2]).rotation.x=PI/2}
  for(const x of[-3,3]){bx(x,0,.9,.5,RH,.5,'#fbf6ea');hard(x,.9,.5,.5,4)}
  sofa(6.4,4.6,1,'#e2a273');sofa(4,4.6,-1,'#e2a273');low2(5.2,4.6);
  back(TEX.keys(),6.6,3.4);bx(cx-1,1.03,cz,.3,.34,.3,'#f4f1ea');bx(cx-1,1.36,cz,.5,.22,.5,'#ffcf33')}
 else{rack(-3.4,3.6,3.6,TEX.bread());rack(-1.5,3.2,2.8,TEX.bread());back(TEX.bread(),-2,4.4);bx(-.2,0,cz,1,.98,.75,'#f1f3f4');P(TEX.bread(),-.2,.99,cz,.9,.7,0,true).rotation.x=-PI/2;bx(3.9,0,2.4,.7,.8,1.6,wood);hard(3.9,2.4,.7,1.6);P(TEX.bread(),3.9,.81,2.4,.6,1.5,0,true).rotation.x=-PI/2}
 const m=new THREE.Mesh(B.geo(),matIn);m.frustumCulled=false;g.add(m);g.visible=false;scene.add(g);
 /* 점원 */
 const b=body(PF[(k*5+2)%PF.length]);b.idle='idle';b.g.position.set(X+cx,FY,RZ+RD-1.15);b.g.rotation.y=PI;b.g.visible=false;b.blob.visible=false;for(const s of b.sk)s.castShadow=false;
 return ROOMS[k]={k,K,g,b,door:{x:X,z:RZ+.8},buy:{x:X+cx,z:RZ+cz-1.05}}}
let shown=null;
/* 지금 있는 방만 보이게 하고 점원을 움직인다 */
export function roomStep(r,dt){if(shown!=r){if(shown){shown.g.visible=shown.b.g.visible=false}shown=r;if(r){r.g.visible=r.b.g.visible=true}}if(r)animate(r.b,0,dt)}
export const buyText=K=>`${K.item} ${won(K.price)}원`;
