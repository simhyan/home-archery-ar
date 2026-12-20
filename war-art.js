// 적막기(임진왜란) 그림을 코드로 그린다: 왜군 여덟 자세, 둘레 소품, 타격 효과, 손에 든 무기, 둘레 풍경
// 그림 파일을 내려받지 않으므로 바로 시작하고, 가까이에서도 선이 깨끗하다
const TAU=Math.PI*2;
export const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
// 짧게 쓰는 그리기 도구
function pen(g){const p={g,
  line(w,c,...q){g.beginPath();g.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=2)g.lineTo(q[i],q[i+1]);g.lineWidth=w;g.strokeStyle=c;g.lineCap=g.lineJoin='round';g.stroke()},
  poly(c,...q){g.beginPath();g.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=2)g.lineTo(q[i],q[i+1]);g.closePath();g.fillStyle=c;g.fill()},
  disc(c,x,y,r,ry=r,a=0){g.beginPath();g.ellipse(x,y,r,ry,a,0,TAU);g.fillStyle=c;g.fill()},
  box(c,x,y,w,h,r=0){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()},
  path(d,c,w=0){const q=new Path2D(d);if(w){g.lineWidth=w;g.strokeStyle=c;g.lineCap=g.lineJoin='round';g.stroke(q)}else{g.fillStyle=c;g.fill(q)}},
  at(x,y,a,f,s=1){g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);f();g.restore()}};return p}

// ---------- 왜군 ----------
// 발밑이 (0,0), 위가 -y. 키는 약 470
const SKIN='#f0c39a',DARK='#2b3036',WOOD='#7a5230',IRON='#b9c4cd';
const LOOK={
  sword:{c:'#4b6a8c',a:'#39506b',hat:'cone'},ninja:{c:'#3c3a55',a:'#55527a',hat:'hood'},gun:{c:'#5d7f53',a:'#456140',hat:'cone',flag:'#fff'},
  shield:{c:'#a8693f',a:'#7f4c2c',hat:'cone'},brute:{c:'#7a4b8f',a:'#5a3470',hat:'band',wide:1.3},ladder:{c:'#c08a35',a:'#94671f',hat:'cone'},rider:{c:'#a83a46',a:'#7c2832',hat:'cone',flag:'#ffd65c'},
  boss0:{c:'#c22f3e',a:'#8e1f2c',hat:'horn',cape:'#8e1f2c',flag:'#ffd65c',wide:1.16},boss1:{c:'#2f6fc2',a:'#1f4b8e',hat:'horn',cape:'#1f4b8e',flag:'#fff',wide:1.16},boss2:{c:'#4a4f5a',a:'#2b3036',hat:'horn',cape:'#c22f3e',flag:'#c22f3e',wide:1.16},boss3:{c:'#2f8a5f',a:'#1d6042',hat:'horn',cape:'#1d6042',flag:'#fff',wide:1.16},boss4:{c:'#e0a92c',a:'#a87812',hat:'horn',cape:'#8e1f2c',flag:'#c22f3e',wide:1.16}};
// 자세 n: 0~3 걷기, 4 치켜들기, 5 내리치기, 6 맞음. 머리 자리를 돌려준다
function soldier(g,kind,n){const L=LOOK[kind],p=pen(g),w=L.wide||1,bob=n===1||n===3?-8:0,hurt=n===6,up=n===4,hit=n===5;
  const lift=n===1?[38,0]:n===3?[0,38]:[0,0],sp=n===0?[-34,20]:n===2?[-20,34]:up||hit?[-52,52]:[-28,28];
  const hip=-176+bob+(hit?16:0),sh=-334+bob+(hit?22:0),hx=hurt?-18:hit?-10:0,hy=sh-56;
  const back=()=>{if(L.flag){p.line(7,WOOD,-30,sh+60,-34,sh-128);p.box(L.flag,-104,sh-128,70,104,3);p.disc(L.flag==='#fff'?'#c22f3e':L.flag==='#ffd65c'?'#8e1f2c':'#ffd65c',-69,sh-76,20)}
    if(L.cape)p.poly(L.cape,-66*w,sh+6,66*w,sh+6,96*w,hip+112,-96*w,hip+112)};
  back();
  // 다리: 바지, 각반, 짚신
  for(const s of[0,1]){const d=s?1:-1,x=sp[s],y=-lift[s],kx=(d*24+x)/2+d*7;p.line(44*w,L.a,d*24*w,hip,kx*w,hip*.52+y*.7);p.line(33*w,'#e8e3d6',kx*w,hip*.46+y*.7,x*w,-22+y);p.line(27*w,WOOD,(x-6)*w,-13+y,(x+d*10)*w,-13+y)}
  // 몸통 갑옷
  p.poly(L.c,-58*w,sh,58*w,sh,64*w,hip+6,-64*w,hip+6);p.poly(L.a,-64*w,hip+2,-2,hip+2,-6,hip+58,-74*w,hip+50);p.poly(L.a,2,hip+2,64*w,hip+2,74*w,hip+50,6,hip+58);
  g.globalAlpha=.4;for(const y of[.28,.52,.76])p.line(5,'#fff',(-58-6*y)*w+8,sh+(hip-sh)*y,(58+6*y)*w-8,sh+(hip-sh)*y);g.globalAlpha=1;p.box('#f4efe2',-65*w,hip-12,130*w,17,6);
  const arm=(s,ex,ey,x,y)=>{p.line(38*w,L.c,s*56*w,sh+18,ex,ey);p.line(29*w,L.c,ex,ey,x,y);p.disc(SKIN,x,y,17*w)};
  // 머리
  const head=()=>{const r=43;p.box(SKIN,hx*.6-15,hy+26,30,36,8);p.disc(SKIN,hx,hy,r,r+2);
    if(hurt){p.path(`M${hx-24} ${hy-8}l12 7l-12 7M${hx+24} ${hy-8}l-12 7l12 7`,DARK,5);p.disc('#7d2b2b',hx,hy+23,9,11)}
    else{p.disc(DARK,hx-16,hy+2,5.4,6.6);p.disc(DARK,hx+16,hy+2,5.4,6.6);p.line(6,DARK,hx-27,hy-17,hx-9,hy-10);p.line(6,DARK,hx+27,hy-17,hx+9,hy-10);if(up||hit)p.disc('#7d2b2b',hx,hy+24,13,9);else p.line(5,'#7d2b2b',hx-9,hy+23,hx+9,hy+23)}
    if(L.hat==='cone'){p.poly(DARK,hx-74,hy-14,hx,hy-72,hx+74,hy-14);p.disc('#4a525b',hx,hy-14,74,11);p.disc('#ffd65c',hx,hy-36,9)}
    if(L.hat==='hood'){g.save();g.beginPath();g.rect(hx-60,hy-60,120,48);g.rect(hx-60,hy+10,120,50);g.clip();p.disc(L.c,hx,hy,r+5,r+7);g.restore();p.poly('#c22f3e',hx+38,hy-18,hx+92,hy-34,hx+86,hy-4);p.line(9,'#c22f3e',hx-45,hy-15,hx+45,hy-15)}
    if(L.hat==='band'){p.path(`M${hx-44} ${hy-8}Q${hx-40} ${hy-54} ${hx} ${hy-50}Q${hx+40} ${hy-54} ${hx+44} ${hy-8}Q${hx} ${hy-30} ${hx-44} ${hy-8}Z`,DARK);p.disc(DARK,hx,hy-56,16);p.line(12,'#fff',hx-42,hy-17,hx+42,hy-17);p.disc('#c22f3e',hx,hy-18,8);p.path(`M${hx-26} ${hy+16}Q${hx} ${hy+64} ${hx+26} ${hy+16}Q${hx} ${hy+30} ${hx-26} ${hy+16}Z`,DARK)}
    if(L.hat==='horn'){p.path(`M${hx-48} ${hy-8}Q${hx-50} ${hy-62} ${hx} ${hy-62}T${hx+48} ${hy-8}L${hx+70} ${hy+34}L${hx+44} ${hy+30}L${hx+38} ${hy-12}H${hx-38}L${hx-44} ${hy+30}L${hx-70} ${hy+34}Z`,DARK);p.path(`M${hx-58} ${hy-112}Q${hx-52} ${hy-32} ${hx} ${hy-30}Q${hx+52} ${hy-32} ${hx+58} ${hy-112}Q${hx+34} ${hy-58} ${hx} ${hy-58}T${hx-58} ${hy-112}Z`,'#ffd65c');p.path(`M${hx-25} ${hy+14}Q${hx} ${hy+46} ${hx+25} ${hy+14}Q${hx} ${hy+24} ${hx-25} ${hy+14}Z`,DARK)}};
  const katana=(x,y,a,l=190,t=12)=>p.at(x,y,a,()=>{p.path(`M${-t/2} -18L${-t/2} ${-l}Q${t/2} ${-l-16} ${t} ${-l-24}L${t/2} -18Z`,IRON);p.line(2.5,'#fff',-t/4,-26,-t/4,-l+6);p.box('#d9a92c',-17,-23,34,9,4);p.box(DARK,-8,-14,16,52,6)});
  const spear=(x,y,a,l=300)=>p.at(x,y,a,()=>{p.line(12,WOOD,0,150,0,-l*.62);p.poly(IRON,-12,-l*.6,12,-l*.6,0,-l*.6-62)});
  const boss=L.hat==='horn';
  if(kind==='gun'){
    if(up||hit){arm(-1,-74,sh+60,-30,sh+26);arm(1,84,sh+52,40,sh+22);head();p.line(30,WOOD,30,sh+20,4,sh+24);p.disc('#5d6873',0,sh+22,23);p.disc('#15181c',0,sh+22,13);if(hit){p.at(0,sh+22,.2,()=>star(p,0,0,74,30,9,'#ffd65c'));p.disc('#fff',0,sh+22,26)}}
    else{head();if(!hurt)p.at(0,hip-58,-.42,()=>{p.line(19,WOOD,-30,0,112,0);p.line(11,DARK,-138,-5,70,-5);p.poly(WOOD,96,-10,140,-6,136,30,104,14)});arm(-1,-88,sh+78,hurt?-120:-58,hurt?sh+30:hip-26);arm(1,90,sh+80,hurt?118:54,hurt?sh+36:hip-70);if(hurt)p.at(120,sh+90,1.2,()=>{p.line(19,WOOD,-20,0,90,0);p.line(11,DARK,-120,-4,40,-4)})}}
  else if(kind==='shield'||kind==='shield2'){}
  else if(kind==='ladder'){const lad=(x,y,a)=>p.at(x,y,a,()=>{for(const s of[-30,30])p.line(14,WOOD,s,-230,s,200);for(let i=-200;i<200;i+=54)p.line(11,'#9a6c42',-30,i,30,i)});
    if(up){lad(10,sh-30,.5);arm(-1,-92,sh-20,-60,sh-78);arm(1,94,sh-10,74,sh-64);head()}else if(hit){head();lad(-20,hip-30,-1.1);arm(-1,-80,sh+80,-60,hip-40);arm(1,90,sh+86,40,hip-70)}else{lad(62,hip-60,hurt?.5:.16);head();arm(-1,-88,sh+80,hurt?-120:14,hurt?sh+30:hip-60);arm(1,96,sh+66,62,sh+86)}}
  else{const big=kind==='brute',l=big?260:boss?230:kind==='ninja'?120:190,t=big?22:boss?16:12;
    if(up){katana(58*w,sh-92,.42,Math.min(l,150),t);arm(1,104*w,sh-22,58*w,sh-92);if(big||boss)arm(-1,-70*w,sh-30,30*w,sh-76);else arm(-1,-90,sh+70,-104,sh+120);if(kind==='ninja')katana(-104,sh+120,-.7,l);head()}
    else if(hit){head();katana(-18,hip-30,-1.95,Math.min(l,170),t*1.15);arm(1,76*w,sh+80,-8,hip-38);arm(-1,-78*w,sh+84,-38,hip-20)}
    else if(hurt){katana(124*w,sh+20,1.2,Math.min(l,130),t);arm(1,104*w,sh+54,124*w,sh+20);arm(-1,-102*w,sh+60,-126*w,sh+22);head()}
    else{const sw=n===0?10:n===2?-10:0;katana(84*w,hip-44+sw,big?.35:.5,l,t);head();arm(1,98*w,sh+76,84*w,hip-44+sw);arm(-1,-98*w,sh+78,-82*w,hip-40-sw);if(kind==='ninja')katana(-82,hip-40-sw,-.6,l)}}
  return[hx,-hy]}
function star(p,x,y,R,r,n,c){const q=[];for(let i=0;i<n*2;i++){const a=i/n*Math.PI-Math.PI/2,k=i%2?r:R;q.push(x+Math.cos(a)*k,y+Math.sin(a)*k)}p.poly(c,...q)}
// 방패병: 대나무 묶음 방패 뒤에서 창을 든다. 방패가 부서지면 두 손으로 창을 잡는다
function pike(g,n,shield){const p=pen(g),up=n===4,hit=n===5,hurt=n===6,save=LOOK.sword;LOOK.sword={...LOOK.shield};let h;
  g.save();h=soldier(g,'none_',n);g.restore();LOOK.sword=save;const sh=-334,hip=-176;
  const sp=(x,y,a)=>p.at(x,y,a,()=>{p.line(13,WOOD,0,170,0,-200);p.poly(IRON,-13,-196,13,-196,0,-262)});
  const hand=(sx,ex,ey,x,y)=>{p.line(38,LOOK.shield.c,sx,sh+18,ex,ey);p.line(29,LOOK.shield.c,ex,ey,x,y);p.disc(SKIN,x,y,17)};
  if(up){sp(92,sh+4,.2);hand(56,112,sh+40,92,sh+4)}else if(hit){sp(40,hip-40,-2.2);hand(56,92,sh+80,40,hip-40)}else{sp(96,hip-50,hurt?.5:.06);hand(56,104,sh+72,96,hip-50)}
  if(shield){const x=hit?-40:-30,y=hip+30-(up?30:0)-(n===1||n===3?8:0);p.at(x,y,hurt?-.2:-.04,()=>{for(let i=0;i<6;i++){p.box(i%2?'#8fae4e':'#a3c25c',-84+i*28,-128,27,250,9);p.line(4,'#6f8c38',-82+i*28,-50+i%2*30,-60+i*28,-50+i%2*30)}for(const q of[-84,66])p.box('#e9d7a6',-90,q,180,17,6)})}
  else hand(-56,-92,sh+80,hit?0:up?-60:-40,hit?hip-70:up?sh+110:hip-40);
  return h}
LOOK.none_={...LOOK.shield};
// 기마병: 앞에서 본 말과 그 위의 창병
function rider(g,n){const p=pen(g),up=n===4,hit=n===5,hurt=n===6,coat='#8a5a38',dk='#5f3b22',b=n===1||n===3?-14:0;let h;
  const lf=n===0?[0,70]:n===1?[30,40]:n===2?[70,0]:n===3?[40,30]:up?[110,90]:[0,0];
  for(const s of[-1,1]){p.line(34,dk,s*40,-150,s*46,-60);p.line(24,dk,s*46,-60,s*44,-12)}
  g.save();g.translate(0,-176+b-(up?24:0));g.scale(.62,.62);h=soldier(g,'rider',up?4:hit?5:hurt?6:0);g.restore();
  p.disc(coat,0,-182+b,82,88);for(const s of[-1,1]){p.line(50,'#a83a46',s*62,-246+b,s*84,-150+b);p.line(26,DARK,s*84,-150+b,s*86,-128+b)}
  for(const s of[0,1]){const d=s?1:-1,l=lf[s];p.line(40,coat,d*32,-140+b,d*38,-78+b-l*.55);p.line(27,coat,d*38,-78+b-l*.55,d*34,-20-l);p.box(DARK,d*34-18,-20-l,36,20,6)}
  p.box('#ffd65c',-70,-214+b,140,14,7);
  const hy=-262+b+(hit?26:0);p.poly(coat,-40,hy+6,40,hy+6,46,-170+b,-46,-170+b);p.poly(dk,-32,hy-64,-12,hy-40,-34,hy-26);p.poly(dk,32,hy-64,12,hy-40,34,hy-26);p.path(`M-34 ${hy-40}Q0 ${hy-62} 34 ${hy-40}L26 ${hy+46}Q0 ${hy+66} -26 ${hy+46}Z`,coat);p.disc('#e7cbb0',0,hy+42,27,21);p.disc(dk,-10,hy+40,4,6);p.disc(dk,10,hy+40,4,6);p.disc('#15181c',-23,hy-12,6,8);p.disc('#15181c',23,hy-12,6,8);p.path(`M-8 ${hy-58}L0 ${hy+10}L8 ${hy-58}Z`,'#fff');p.line(7,'#c22f3e',-30,hy+14,30,hy+14);
  p.at(hit?30:104,-318+b,hit?-2.5:up?.1:.3,()=>{p.line(11,WOOD,0,120,0,-110);p.poly(IRON,-12,-106,12,-106,0,-166)});
  return[h[0]*.62,176-b+(up?24:0)+h[1]*.62]}
// 네 칸씩 두 줄에 여덟 자세를 그린다. 자세마다 머리 자리도 함께 돌려준다
export function drawFoe(name){const[c,g]=sheet(1536,1024),head=[];
  const one=n=>name==='rider'?rider(g,n):name==='shield'||name==='shield2'?pike(g,n,name==='shield'):soldier(g,name,n);
  for(let n=0;n<8;n++){g.save();g.beginPath();g.rect(n%4*384+2,(n>>2)*512+2,380,508);g.clip();g.translate(n%4*384+192,(n>>2)*512+500);
    if(n===7){g.translate(150,-58);g.rotate(-Math.PI/2+.06);g.scale(.66,.66);one(6)}else if(n===6){g.rotate(-.12);const h=one(6),s=Math.sin(-.12),k=Math.cos(-.12);head.push([(h[0]*k+h[1]*s)/512,(h[1]*k-h[0]*s)/512])}else{const h=one(n);head.push([h[0]/512,h[1]/512])}g.restore()}
  return{c,head}}

// ---------- 둘레 소품 ----------
// 칸: 0 붉은 깃발, 1 나무 울타리, 2 장독, 3 푸른 깃발, 4 풀, 5 바위, 6 소나무, 7 화로
export function drawProps(){const[c,g]=sheet(1536,1024),p=pen(g);
  const cell=(n,f)=>{g.save();g.translate(n%4*384+192,(n>>2)*512+500);f();g.restore()};
  const flag=(a,b)=>{p.line(13,WOOD,-84,0,-84,-470);p.disc('#ffd65c',-84,-474,12);p.path('M-78 -456Q0 -486 60 -450T160 -444L128 -376L160 -300Q100 -280 50 -306T-78 -300Z',a);p.disc(b,20,-380,36);p.path('M-78 -456Q0 -486 60 -450T160 -444M160 -300Q100 -280 50 -306T-78 -300',b,9)};
  cell(0,()=>flag('#e8343f','#ffd65c'));cell(3,()=>flag('#3a7bd5','#fff'));
  cell(1,()=>{for(let i=0;i<5;i++){const x=-150+i*75;p.poly(i%2?'#a67848':'#b88855',x-26,0,x-26,-420,x,-484,x+26,-420,x+26,0)}for(const y of[-330,-130])p.box(WOOD,-182,y,364,34,8)});
  cell(2,()=>{p.disc('#8a4f34',0,-200,168,196);p.box('#8a4f34',-96,-60,192,60,16);p.path('M-118 -300Q-170 -200 -118 -90','#b0704e',22);p.box('#6b3a25',-118,-424,236,44,18);p.disc('#a5623f',0,-432,112,42);p.disc('#6b3a25',0,-470,24,16)});
  cell(4,()=>{for(const[x,t,h,k]of[[-120,-178,300,0],[-70,-92,440,1],[-14,-4,488,0],[46,84,430,1],[104,176,320,0]])p.path(`M${x-34} 0Q${x-10} ${-h*.6} ${t} ${-h}Q${x+36} ${-h*.5} ${x+34} 0Z`,k?'#6fb544':'#86c957')});
  cell(5,()=>{p.poly('#a9b4bd',-180,0,-168,-210,-70,-430,60,-484,160,-300,184,-90,170,0);p.poly('#c9d2d9',-168,-210,-70,-430,60,-484,20,-260,-90,-180);p.poly('#8e9aa5',20,-260,160,-300,184,-90,170,0,60,0)});
  cell(6,()=>{p.path('M-20 0Q10 -160 -14 -330L22 -330Q44 -160 30 0Z',WOOD);for(const[x,y,w,h]of[[-60,-270,118,52],[70,-320,108,50],[-40,-390,122,54],[26,-444,92,44]]){p.disc('#3f8f5a',x,y,w,h);p.disc('#57ab70',x-10,y-12,w*.78,h*.6)}});
  cell(7,()=>{for(const s of[-1,0,1])p.line(17,DARK,s*30,-210,s*110,-6);p.path('M-130 -290H130L92 -190H-92Z',DARK);p.box('#5d6873',-140,-306,280,26,10);p.path('M-92 -300Q-130 -400 -50 -440Q-54 -390 -22 -390Q-30 -470 34 -486Q20 -430 62 -410Q84 -430 78 -452Q132 -380 92 -300Z','#ff8a2e');p.path('M-50 -300Q-70 -360 -14 -390Q-4 -350 16 -350Q22 -390 30 -398Q74 -350 50 -300Z','#ffd65c')});
  return c}

// ---------- 타격 효과 ----------
// 칸: 0 별 터짐, 1 퍼지는 선, 2 금빛 별, 3 칼자국, 4 연기, 5 흙먼지, 6 불빛, 7 튀는 조각
export function drawFx(){const[c,g]=sheet(1024,512),p=pen(g),cell=(n,f)=>{g.save();g.translate(n%4*256+128,(n>>2)*256+128);f();g.restore()};
  const ray=(a,b,w,n,col,o=0)=>{for(let i=0;i<n;i++){const t=i/n*TAU+o;p.line(w,col,Math.cos(t)*a,Math.sin(t)*a,Math.cos(t)*b,Math.sin(t)*b)}};
  cell(0,()=>{star(p,0,0,112,52,9,'#fff');star(p,0,0,74,34,9,'#ffe9a0')});cell(1,()=>ray(62,108,13,9,'#fff'));cell(2,()=>{star(p,0,0,118,58,11,'#ffb52e');star(p,0,0,82,40,11,'#ffe27a')});
  cell(3,()=>p.path('M-104 52Q-20 -92 108 -60Q0 -50 -104 52Z','#fff'));
  const puff=(a,b)=>{for(const[x,y,r]of[[-46,18,46],[44,22,48],[0,-26,58],[2,36,46]])p.disc(a,x,y,r);for(const[x,y,r]of[[-40,6,32],[8,-38,40],[46,12,30]])p.disc(b,x,y,r)};
  cell(4,()=>puff('#dfe3ea','#fff'));cell(5,()=>puff('#e2cfa2','#f3e6c4'));cell(6,()=>{star(p,0,0,118,42,8,'#ff9a2e');star(p,0,0,74,32,8,'#fff3b8')});cell(7,()=>{ray(40,60,12,7,'#fff',.2);ray(78,96,15,7,'#ffe9a0',.65)});return c}

// ---------- 손에 든 무기: 왼쪽 칸은 들고 있는 모습, 오른쪽 칸은 막 쏜 모습 ----------
export function drawArm(k){const[c,g]=sheet(1024,683),p=pen(g);
  const sleeve=(x,y,a)=>p.at(x,y,a,()=>{p.poly('#f7f4ec',-46,20,46,20,84,420,-84,420);p.poly('#3a7bd5',-58,96,58,96,86,440,-86,440);p.box('#22335c',-58,84,116,24,8)});
  const fist=(x,y,a)=>p.at(x,y,a,()=>{p.box(SKIN,-42,-36,84,74,28);for(let i=0;i<3;i++)p.line(4,'#d69f72',-20+i*21,-28,-20+i*21,8);p.line(26,SKIN,-34,14,8,26)});
  const rock=(x,y,r)=>p.at(x,y,.2,()=>{p.poly('#8c99a3',-r,r*.2,-r*.7,-r*.7,r*.2,-r,r,-r*.3,r*.85,r*.6,-r*.1,r*.95);p.poly('#b9c3cb',-r*.7,-r*.7,r*.2,-r,r,-r*.3,r*.1,-r*.1)});
  for(const s of[0,1]){g.save();g.beginPath();g.rect(s*512+1,0,510,683);g.clip();g.translate(s*512,0);
    if(k===0){if(!s){p.path('M300 420Q230 330 214 258','#8a5a34',9);p.path('M318 414Q310 320 292 250','#8a5a34',9);p.path('M196 232Q252 330 312 226Q254 262 196 232Z','#6a4526');rock(254,222,44)}else{p.path('M300 420Q210 380 96 400','#8a5a34',9);p.path('M300 430Q220 420 130 440','#8a5a34',9);p.disc('#6a4526',84,404,30,17)}sleeve(330,470,-.12);fist(312,440,-.1)}
    if(k===1){p.path('M330 70Q262 100 292 190Q352 330 292 470Q262 560 330 590','#8a5a34',22);p.path('M330 70Q302 84 298 118M330 590Q302 576 298 542','#c22f3e',14);p.path(s?'M330 72L330 588':'M330 72L420 340L330 588','#e8e3d6',4);if(!s){p.line(11,WOOD,430,340,120,322);p.poly(IRON,126,304,70,318,126,338);p.poly('#e8343f',440,340,400,312,360,312,392,338,360,364,400,368)}sleeve(330,392,-.16);fist(318,342,-.05);if(!s){sleeve(452,384,.2);fist(440,342,.1)}}
    if(k===2){p.at(300,400,-.2,()=>{p.box('#8a5a34',-26,110,52,270,14);p.box('#b08d45',-44,-170,88,290,8);for(const y of[-176,-112,-48,16,80])p.box('#86682c',-52,y,104,24,8);p.disc('#5c4518',0,-170,42,14);p.disc('#1c1c22',0,-170,27,8);p.disc('#22262b',0,56,8)});if(s){p.at(262,196,.2,()=>star(p,0,-20,128,52,9,'#ff9a2e'));star(p,262,180,76,36,9,'#fff3b8')}sleeve(404,560,.1);fist(356,516,-.2)}
    if(k===3){if(!s){p.disc('#3a4048',270,300,118);p.path('M188 250Q216 198 278 198','#77828c',18);p.at(330,194,.5,()=>p.box('#5d6873',-34,-22,68,44,8));p.path('M348 172Q376 120 410 140','#8a5a34',12);star(p,416,132,38,17,8,'#ffb52e');star(p,416,132,20,10,8,'#fff3b8');sleeve(316,480,-.1);p.path('M196 380Q270 450 356 372L364 432Q280 500 206 440Z',SKIN);p.line(34,SKIN,372,390,390,300)}else{sleeve(330,470,-.1);p.box(SKIN,262,380,110,96,36);for(let i=0;i<4;i++)p.line(26,SKIN,276+i*28,392,258+i*34,310);p.line(28,SKIN,360,440,406,398)}}
    g.restore()}
  return c}

// ---------- 둘레 풍경 ----------
// 가로 360도, 세로는 눈높이 아래 24도부터 위 40도까지. m 0 성안 마당, 1 성벽에서 본 바다
export const PANO=[-24,40],GRASS='#a9d46a',YARD='#eadfbf',SKY='#a9ddf5';
export function drawPano(m){const W=4096,H=728,[c,g]=sheet(W,H),p=pen(g),Y=e=>(PANO[1]-e)/(PANO[1]-PANO[0])*H,X=a=>(a/360+.5)*W;let seed=m?11:5;const R=()=>(seed=seed*16807%2147483647)/2147483647;
  const s=g.createLinearGradient(0,0,0,Y(0));s.addColorStop(0,SKY);s.addColorStop(1,'#e3f5fc');g.fillStyle=s;g.fillRect(0,0,W,H);
  for(let i=0;i<13;i++){const x=R()*W,y=Y(14+R()*18),k=.7+R()*.7;for(const[a,b,r]of[[-70,0,34],[-24,-20,46],[34,-12,40],[78,4,28]])p.disc('#fff',x+a*k,y+b*k,r*k);p.box('#fff',x-104*k,y,210*k,32*k,16*k)}
  const hills=(e,h,col,st)=>{g.beginPath();g.moveTo(0,Y(e));let k=0;const n=Math.round(W/st),a=[...Array(n)].map(()=>.35+R()*.65);for(let i=0;i<=n;i++){const x=i*st,y=Y(e+h*a[i%n]);g.quadraticCurveTo(x-st/2,Y(e+h*(a[i%n]*.5+.5)),x,y);k=x}g.lineTo(k,Y(e-3));g.lineTo(0,Y(e-3));g.fillStyle=col;g.fill()};
  const roof=(x,y,w,h)=>{p.box('#f7f1e0',x-w*.4,y-h*.5,w*.8,h*.5);for(const i of[-.3,-.1,.1,.3])p.box('#a0522d',x+i*w-5,y-h*.5,10,h*.5);p.box('#2f9a7c',x-w*.42,y-h*.54,w*.84,h*.07);p.path(`M${x-w*.56} ${y-h*.56}Q${x-w*.4} ${y-h*.64} ${x-w*.3} ${y-h}H${x+w*.3}Q${x+w*.4} ${y-h*.64} ${x+w*.56} ${y-h*.56}Q${x} ${y-h*.46} ${x-w*.56} ${y-h*.56}Z`,'#4d5966');p.box('#39434e',x-w*.32,y-h*1.04,w*.64,h*.08,6)};
  const ship=(x,y,k)=>p.at(x,y,0,()=>{p.poly('#6b4a32',-64,0,70,0,50,26,-46,26);p.box('#8a6245',-36,-20,66,20);p.line(5,WOOD,0,-20,0,-104);p.box('#fff',-38,-100,76,62,3);for(const q of[-13,13])p.line(3,'#d3dde4',q,-98,q,-40);p.disc('#e8343f',0,-69,11)},k);
  if(m){hills(0,9,'#b6def0',330);hills(0,5,'#8ccbe9',250);const sea=g.createLinearGradient(0,Y(.2),0,Y(-7));sea.addColorStop(0,'#58bde8');sea.addColorStop(1,'#2aa5dd');g.fillStyle=sea;g.fillRect(0,Y(.2),W,Y(-7)-Y(.2));
    for(let i=0;i<70;i++){const x=R()*W,y=Y(-.6-R()*5.5);p.line(3,'#bfe6f7',x,y,x+30+R()*60,y)}
    [[-64,-1,.6],[-41,-2.4,.9],[-27,-1.1,.6],[-15,-3,1.1],[-4,-1.3,.7],[9,-2.6,1],[20,-1.1,.6],[33,-3,1.15],[48,-1.6,.7],[66,-2.4,.9]].forEach(([a,e,k])=>ship(X(a),Y(e),k));
    g.fillStyle='#f5ecd2';g.fillRect(0,Y(-5.9),W,60);g.fillStyle=GRASS;g.beginPath();g.moveTo(0,Y(-7));for(let i=0;i<=32;i++)g.lineTo(i/32*W,Y(-7+Math.sin(i/32*TAU*4)*.35));g.lineTo(W,H);g.lineTo(0,H);g.fill();
    g.fillStyle='#e9dcb4';g.beginPath();g.moveTo(X(-2.6),Y(-6.7));g.lineTo(X(2.6),Y(-6.7));g.lineTo(X(7),H);g.lineTo(X(-7),H);g.fill()}
  else{hills(0,13,'#b6def0',360);hills(0,9,'#8fd0a8',270);hills(0,5.5,'#6fb98a',190);
    for(let i=0;i<9;i++){const a=-168+i*42+(i%2)*6;roof(X(a),Y(1.2),330+i%3*50,190)}
    for(let i=0;i<40;i++){const x=R()*W,r=24+R()*22;p.line(11,WOOD,x,Y(.5),x,Y(3.4));p.disc('#4fa06a',x,Y(4.2),r*1.3,r);p.disc('#6fbd84',x-6,Y(4.8),r,r*.6)}
    const t=Y(2.1),b=Y(-4.5);g.fillStyle='#d5dce0';g.fillRect(0,t,W,b-t);for(let r=0;r<3;r++)for(let x=-(r%2)*45;x<W;x+=90)p.box((x/45+r)%3?'#eef1f3':'#dfe5e8',x+2,t+6+r*25,86,21,5);p.box('#4d5966',0,t-13,W,19,0);for(let x=0;x<W;x+=32)p.disc('#39434e',x+16,t+6,9);
    g.fillStyle=YARD;g.fillRect(0,b,W,H-b);g.fillStyle='#d9cba4';g.fillRect(0,b,W,7)}
  return c}
