'use strict';
/* ───────── 바탕 ───────── */
const $=s=>document.querySelector(s),stage=$('#stage');
const el=(cls,html,parent=stage,tag='div')=>{const e=document.createElement(tag);if(cls){if(cls[0]==='#')e.id=cls.slice(1);else e.className=cls}if(html!=null)e.innerHTML=html;parent.append(e);return e};
const won=n=>Math.round(n).toLocaleString('ko-KR');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const save=Object.assign({chips:START,sound:true,music:true,tip:true},(()=>{try{return JSON.parse(localStorage.getItem('cards.v1'))||{}}catch{return{}}})());
const store=()=>{try{localStorage.setItem('cards.v1',JSON.stringify(save))}catch{}};
let H=760,K=1,speed=1,session=0,game=null;
let asIs=false;$('#upNo').onclick=()=>{asIs=true;fit()};
function fit(){
  if(document.activeElement?.tagName==='INPUT'&&document.activeElement.type!=='range')return; // 글자판이 올라온 동안은 그대로
  const w=innerWidth,h=innerHeight;$('#up').hidden=!(navigator.maxTouchPoints>0&&w>h&&h<600&&!asIs);
  if(h/w>=620/360){K=w/360;H=Math.min(h/K,830)}else{H=740;K=h/H}
  stage.style.height=H+'px';
  stage.style.transform=`translate(${(w-360*K)/2}px,${Math.max(0,(h-H*K)/2)}px) scale(${K})`;
  if(game)game.relayout();
}
/* 나간 판의 남은 일은 영영 멈춘다 */
const gate=s=>s===session?undefined:new Promise(()=>{});
const wait=async(ms,s=session)=>{await new Promise(r=>setTimeout(r,ms*speed));await gate(s)};

const img=id=>`url("img/${id}.webp")`;
const CW=90;
const E_OUT='cubic-bezier(.22,1,.36,1)',E_HIT='cubic-bezier(.5,0,.9,.4)';
/* 남의 패는 번호표(k)만 온다. 무슨 패인지 알게 되는 순간 그림을 입힌다 */
function dress(e,c){
  if(!c.id||e.c.id===c.id)return e;e.c=c;const f=e.querySelector('.f');
  if(e.hw)e.querySelector('.m').textContent=c.m;
  if(e.hw||c.r>10&&c.r<14)f.style.backgroundImage=img(c.id);
  if(!e.hw){const t='♠♥♦♣'[c.s]+'\uFE0E';f.classList.add(c.s===1||c.s===2?'rd':'bk');f.innerHTML=`<b class="${c.r===10?'ten':''}">${rk(c.r)}<span>${t}</span></b>`+(c.r>10&&c.r<14?'':`<em>${t}</em>`)}
  return e;
}
function mkCard(c,x,y,w,up,hw=true){
  const e=el('card'+(hw?' hw':'')+(up?'':' down'),`<div class="in"><div class="f"></div><div class="b ${hw?'hwb':'pkb'}"></div></div><i class="m"></i><i class="x"></i>`);
  e.hw=hw;e.h0=hw?147.5:135;e.c={};dress(e,c);
  put(e,{x,y,w,z:50});return e;
}
/* 카드 놓기: x,y는 왼쪽 위, w는 보이는 너비 */
function put(e,p,ms=0,ease=E_OUT,delay=0){
  Object.assign(e,{px:p.x,py:p.y,pw:p.w});
  const k=p.w/CW;e.style.transition=ms?`transform ${ms*speed}ms ${ease} ${delay*speed}ms,opacity ${ms*speed}ms ${delay*speed}ms`:'none';
  e.style.transform=`translate(${p.x-(CW-p.w)/2}px,${p.y-(e.h0-e.h0*k)/2}px) rotate(${p.r||0}deg) scale(${k})`;
  if(p.z!=null)e.style.zIndex=p.z;
  if(p.o!=null)e.style.opacity=p.o;
}
const face=(e,up)=>e.classList.toggle('down',!up);
function ring(x,y){const r=el('ring');r.style.left=x-5+'px';r.style.top=y-5+'px';setTimeout(()=>r.remove(),340)}
function jolt(c='shake'){stage.classList.remove('shake','boom');void stage.offsetWidth;stage.classList.add(c)}
const buzz=v=>{try{save.sound&&navigator.vibrate&&navigator.userActivation?.hasBeenActive&&navigator.vibrate(v)}catch{}};
function stamp(t,sub,y=H*.36){const s=el('stamp',`<span class="gold">${t}</span>${sub?`<small>${sub}</small>`:''}`);s.style.top=y+'px';setTimeout(()=>s.remove(),1050)}
function countUp(e,to,ms=650,pre=''){
  const t0=performance.now();let last=0;
  const f=t=>{const k=clamp((t-t0)/ms,0,1),v=to*(1-(1-k)**3);e.textContent=pre+won(v);if(t-last>90&&k<1){last=t;SFX.tick(1+k*.6)}if(k<1&&e.isConnected)requestAnimationFrame(f);else e.textContent=pre+won(to)};
  requestAnimationFrame(f);
}
/* 칩 */
const CHIPS=[[10000,'c4'],[5000,'c3'],[2000,'c2'],[1000,'c1'],[500,'c0']];
function chipsFor(v){const o=[];for(const [n,c] of CHIPS)while(v>=n&&o.length<7){o.push(c);v-=n}return o.length?o:['c0']}
function flyChip(c,x0,y0,x1,y1,ms=300,delay=0){
  const e=el('chip '+c);e.style.left='0';e.style.top='0';e.style.zIndex=25;
  e.style.transform=`translate(${x0-10}px,${y0-10}px)`;e.mv=(x,y,ms,d=0)=>{e.style.transition=`transform ${ms*speed}ms cubic-bezier(.16,1,.3,1) ${d*speed}ms,opacity .2s`;e.style.transform=`translate(${x-10}px,${y-10}px) rotate(0deg)`};
  void e.offsetWidth;e.mv(x1,y1,ms,delay);return e;
}

/* 얼굴: 앞의 셋은 컴퓨터, 나머지는 사람 */
const AV=[['h1_gwang','25% 26%'],['h7_yul','50% 88%'],['h10_yul','4% 24%'],['h11_gwang','60% 25%'],['h2_yul','60% 40%'],['h6_yul','50% 30%'],['h3_gwang','50% 80%']];
const avStyle=a=>{const w=AV[a]||AV[3];return`background-image:${img(w[0]).replace(/"/g,"'")};background-position:${w[1]}`};

function clearStage(){stage.innerHTML='';speed=1}
function hud(kind){
  const h=el('#hud',`<button data-a="out">나가기</button><div class="w num"><span class="chip c4"></span><span class="gold" id="wal"></span></div><button data-a="snd" aria-label="소리"></button><button data-a="guide">${kind==='gostop'?'점수표':'족보'}</button>`);
  const icon=()=>h.querySelector('[data-a=snd]').innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>${save.sound?'<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>':'<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
  icon();
  h.onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(!a)return;
    if(a==='snd'){save.sound=!save.sound;SFX.set(save.sound);store();icon();if(save.sound)SFX.startMusic(kind==='poker'?'poker':'gayo')}
    SFX.button();if(a==='guide')guide(kind);if(a==='out')leave()};
}
const wallet=g=>{const w=$('#wal');if(w)w.textContent=won(g.me);if(g.solo&&g.me!==save.chips){save.chips=g.me;store()}};
function leave(){
  const msg=ROOM.on?ROOM.leaveMsg():game.busy()?game.leaveMsg:'';if(!msg){quit();return}
  const s=el('#shade'),b=el('#ask','<p style="font-size:15px;margin:4px 0 2px">'+msg+'</p><div class="row"><button class="bt steel">계속하기</button><button class="bt red">나가기</button></div>');
  b.classList.add('steel');b.style.cssText='z-index:602;top:'+H*.36+'px';
  const [k,q]=b.querySelectorAll('button');s.onclick=k.onclick=()=>{SFX.button();s.remove();b.remove()};q.onclick=()=>{SFX.button();quit()};
}
/* 판을 펴고, 들어온 일을 차례로 보여 준다. 방장도 손님도 같은 길을 쓴다 */
function table(kind,n){
  session++;clearStage();document.body.className=kind;hud(kind);
  if(save.sound&&save.music)SFX.startMusic(kind==='poker'?'poker':'gayo');
  game=kind==='gostop'?gostopTable(n):betTable(kind,n);game.kind=kind;game.n=n;
}
let behind=()=>false;               // 밀린 일이 있으면 기다리지 않는다
function show(m){
  if(m.ev==='start'&&(!game||game.kind!==m.g.kind||game.n!==m.g.n))table(m.g.kind,m.g.n);
  if(!game)return Promise.resolve();
  return game.on(m);
}
let hub=null;
function quit(){hub?.stop();hub=null;session++;game=null;document.body.className='';SFX.stopMusic();clearStage();ROOM.quit()}
function solo(kind){
  SFX.init();SFX.button();if(save.chips<10000){save.chips=START;store()}
  const me={id:'me',me:true,name:'나',av:3,stack:save.chips};
  hub=makeHub({kind,solo:true,fill:()=>true,people:()=>[me],send(){},local:show,skip(){game?.skip?.()}});hub.run();
}

/* ───────── 족보 서랍 ───────── */
function guide(kind){
  const s=el('#shade'),g=el('#guide');g.classList.add('steel');s.onclick=()=>{s.remove();g.remove()};
  const row=(n,sub,cards,pt,me)=>`<div class="gr${me?' me':''}"><div>${n}${sub?`<small>${sub}</small>`:''}</div><span>${cards.map(c=>{if(c[0]==='h')return`<u style='background-image:${img(c)}'></u>`;const [q,n]=c.slice(1).split('_');return`<s class="${q==1||q==2?'rd':''}">${rk(+n)}<br>${'♠♥♦♣'[q]}\uFE0E</s>`}).join('')}</span>${pt?`<b>${pt}</b>`:''}</div>`;
  const now=game&&game.handKey?game.handKey():null;
  const C=t=>t.split(' ').map(x=>{const r={T:10,J:11,Q:12,K:13,A:14}[x[0]]||+x[0];return'c'+'shdc'.indexOf(x[1])+'_'+r}),Z=t=>t.split(' ').map(x=>'h'+x);
  let h='';
  if(kind==='poker')h='<h3>포커 족보 (센 순서)</h3>'+[['로열 플러시','As Ks Qs Js Ts'],['스트레이트 플러시','9h 8h 7h 6h 5h'],['포카드','Qs Qh Qd Qc 5d'],['풀하우스','Ks Kh Kd 8c 8s'],['플러시','Ad Jd 8d 6d 3d'],['스트레이트','9c 8d 7s 6h 5c'],['트리플','Js Jh Jd 9c 4s'],['투페어','Ah Ac 7s 7d Qh'],['원페어','Ts Th Ad 6c 3h'],['하이카드','As Jd 8c 5h 2s']].map(([n,c],i)=>row(n,'',C(c),'',now===9-i)).join('');
  if(kind==='dori')h='<h3>세 장으로 10이나 20 짓기</h3>'+Object.entries(DZ).map(([k,n])=>{const seen={};return row(n,'',k.split(',').map(m=>{const l=SD_DECK().filter(c=>c.m===+m);seen[m]=(seen[m]??-1)+1;return l[seen[m]].id}))}).join('')
    +'<h3>남은 두 장 (센 순서)</h3>'+[['삼팔광땡','3_gwang 8_gwang',100],['일삼·일팔광땡','1_gwang 8_gwang',90],['땡','10_yul 10_tti','땡','장땡부터 삥땡까지'],['끗','2_tti 7_tti','끗','두 달을 더한 끝자리. 9는 갑오, 0은 망통']].map(([n,c,r,s])=>row(n,s,Z(c),'',r===now)).join('')
    +'<h3>황</h3>'+row('못 지으면 황','그 판은 쉽니다. 모두 황이면 패를 다시 돌립니다.',[]);
  if(kind==='gostop')h='<h3>둘이면 7점, 셋이면 3점부터</h3>'+[['오광','1_gwang 3_gwang 8_gwang 11_gwang 12_gwang','15'],['사광','1_gwang 3_gwang 8_gwang 11_gwang','4'],['삼광','1_gwang 3_gwang 8_gwang','3','비광이 끼면 2점'],['고도리','2_yul 4_yul 8_yul','5'],['홍단','1_tti 2_tti 3_tti','3'],['청단','6_tti 9_tti 10_tti','3'],['초단','4_tti 5_tti 7_tti','3'],['열끗 5장','5_yul 6_yul','1','한 장마다 1점 더'],['띠 5장','1_tti 12_tti','1','한 장마다 1점 더'],['피 10장','1_pi1 2_pi1','1','한 장마다 1점 더'],['쌍피','11_ssang 12_ssang','','피 두 장으로 셈'],['국진','9_yul','','열끗과 쌍피 중 유리한 쪽']].map(([n,c,p,s])=>row(n,s,Z(c),p&&p+'점')).join('')
    +'<h3>두 배가 되는 때</h3>'+[['3고부터','고 할 때마다 두 배'],['흔들기·폭탄','같은 달 세 장'],['피박','진 쪽 피 7장 이하(셋이면 5장)'],['광박','진 쪽 광 없음'],['멍따','열끗 7장 이상'],['고박','고 한 쪽이 짐. 셋이면 혼자 다 냄'],['나가리','다음 판 두 배']].map(([n,s])=>row(n,s,[])).join('')
    +'<h3>상대 피 가져오기</h3>'+[['쪽','낸 패를 뒤집은 패로 먹기'],['따닥','네 장을 한 번에 먹기'],['쓸','바닥을 싹 비우기'],['뻑 먹기','쌓인 세 장 먹기, 내 뻑은 두 장']].map(([n,s])=>row(n,s,[])).join('');
  if(kind==='credit')h='<h3>그림 출처</h3>'+row('화투','Louie Mantia 원작, Marcus Richert·Mliu92 등이 고침. 위키미디어 공용, CC BY-SA 4.0. 크기와 파일 형식을 바꿈. 바꾼 그림도 같은 조건으로 쓸 수 있습니다.',['h1_gwang'])+row('트럼프','Dmitry Fomin. 위키미디어 공용, CC0',['c0_14'])+'<h3>칩</h3>'+row('놀이용 칩입니다','진짜 돈으로 사거나 바꿀 수 없습니다.',[]);
  g.innerHTML=h;const m=g.querySelector('.me');if(m)g.scrollTop=m.offsetTop-g.clientHeight/2;
}

/* ───────── 포커·도리짓고땡 판 ───────── */
function betTable(kind,N){
  const S=session,pk=kind==='poker',XS=[[],[180],[96,264],[62,180,298]][N-1],seats=[],chips=[],els=new Map(),says={},amts={};
  const g={ps:[...Array(N)].map(()=>({hole:[],stack:0,put:0,bet:0})),board:[],dealer:0,me:0};
  let running=false,resolveAsk=null,myEq=null,shown=false,asked=false,made=null;const sel=new Set();const E=c=>{const e=els.get(c.k);return e&&dress(e,c)},nm=i=>i?g.ps[i].name:'나';
  const ow=pk?38:34,mw=pk?86:62,oh=ow*(pk?1.5:1.639),mh=mw*(pk?1.5:1.639);
  const L=()=>{const act=H-158,my=act-mh-(pk?10:6),top=48,oy=top+46,by=oy+(pk?oh:oh*2+4)+30,mid=(by+20+my-18)/2;return{act,my,top,oy,by,mid,bw:60,board:mid-32}};
  const seatC=i=>i?{x:XS[i-1],y:L().top+21}:{x:52,y:L().my+mh-30};
  const betC=i=>i?{x:XS[i-1],y:L().by+6}:{x:180,y:L().my-34};
  const potC=()=>({x:180,y:pk?L().board-20:L().mid-8});
  const cardPos=(i,k)=>{const l=L(),n=g.ps[i].hole.length;
    if(!pk){const a=XS[i-1],up=k<3;return i?{x:(up?a-44:a-30)+(k-(up?0:3))*27,y:l.oy+(up?0:oh+4),w:ow,z:30+k}:{x:g.laid?13+k*61+(up?0:25):17+k*66,y:l.my-(sel.has(k)?16:0),w:mw,z:80+k}}
    if(!i)return{x:180-(n>1?mw-8:mw/2)+(k?mw-16:0)+(n>1?8:0),y:l.my+(k?3:0),w:mw,r:n>1?(k?4:-4):0,z:80+k};
    const c=XS[i-1];return{x:c-ow+5+k*(ow-10),y:l.oy,w:ow,r:k?4:-4,z:30+k}};
  g.ps.forEach((_,i)=>{
    const s=el('seat steel',i?'<div class="av"></div><div><b></b><span class="gold num"></span></div>':'');
    if(!i)s.style.display='none';seats.push(s);
  });
  const tb=el('tb','<div></div>');
  const pot=el('#pot','');pot.className='num';const potT=el('gold','',pot,'span');
  const dl=el('dl','선');const mine=el('#mine','<b></b><small class="st num"></small><div class="bar"><i></i></div><small class="eq"></small>');
  const act=el('#act');
  const say=(i,t,c='',ms=0)=>{clearSay(i);const s=says[i]=el('say '+c,t),l=L();s.style.left=(i?XS[i-1]:118)+'px';s.style.top=(i?l.oy+(pk?oh+2:oh*2+8):l.my-38)+'px';if(ms)setTimeout(()=>s.remove(),ms)};
  const clearSay=i=>{if(says[i]){says[i].remove();delete says[i]}};
  const refresh=()=>{
    const l=L();tb.style.top=l.oy+oh*.45+'px';tb.style.height=l.my+mh*.62-l.oy-oh*.45+'px';g.ps.forEach((p,i)=>{if(i){const s=seats[i];s.style.left=XS[i-1]-56+'px';s.style.top=l.top+'px';if(s.who!==p.name+p.av){s.who=p.name+p.av;s.querySelector('b').textContent=p.name;s.querySelector('.av').style.cssText=avStyle(p.av)}s.querySelector('span').textContent=won(p.stack);s.classList.toggle('off',!!p.fold&&running)}});
    const t=sum(g.ps.map(p=>p.put||0));potT.textContent=t?won(t):'';pot.style.top=(pk?l.board-38:l.mid-40)+'px';
    const d=g.dealer;dl.style.left=(d?XS[d-1]+36:pk?272:12)+'px';dl.style.top=(d?l.top+32:pk?l.my+mh-24:l.my-30)+'px';
    mine.style.left='264px';mine.style.top=l.my+(pk?16:-58)+'px';
    for(let i=0;i<N;i++){const b=g.ps[i].bet,c=betC(i);if(!amts[i])amts[i]=el('amt num','');amts[i].textContent=b&&running?won(b):'';amts[i].style.left=c.x+'px';amts[i].style.top=(i?c.y+11:c.y-9)+'px';if(!i)amts[i].style.left='222px'}
    wallet(g);
  };
  const info=()=>{
    const p=g.ps[0],b=mine.querySelector('b'),e=mine.querySelector('.eq'),bar=mine.querySelector('.bar'),st=mine.querySelector('.st');st.textContent='';
    let n='';
    if(p.hole&&p.hole.length)n=pk?pkName(evalPoker(p.hole.concat(g.board))):p.made&&g.laid?dzRank(p.hole[3],p.hole[4]).name:made?made.name:'';
    b.textContent=n;const ok=save.tip&&myEq!=null&&!p.fold;bar.style.display=ok?'':'none';e.textContent=ok?'승률 '+Math.round(myEq*100)+'%':p.fold&&running?'쉬는 중':'';
    bar.firstChild.style.width=(myEq||0)*100+'%';
  };
  const calcEq=()=>{const p=g.ps[0],o=g.ps.filter((q,i)=>i&&!q.fold).length;if(p.fold||!o||!p.hole.length||!pk&&!(g.laid&&p.made)){myEq=null;return}myEq=pk?pkEquity(p.hole,g.board,o,600):dzEquity(g,0,600)};
  const addChips=(i,v)=>{const a=seatC(i),b=betC(i);chipsFor(v).slice(0,5).forEach((c,k)=>{const x=b.x-(i?0:0)+rnd(26)-13,y=b.y-k*2.5+rnd(4);const e=flyChip(c,a.x,a.y,x,y,300,k*25);e.style.zIndex=25+k;e.at=i;chips.push(e);setTimeout(()=>S===session&&SFX.chip((a.x-180)/300),(180+k*35)*speed)})};
  const heap=()=>{const c=potC();chips.filter(e=>e.at!=='pot').forEach((e,k)=>{e.at='pot';e.cls=e.className.slice(-1);});['0','1','2','3','4'].forEach((t,q)=>chips.filter(e=>e.at==='pot'&&e.cls===t).forEach((e,k)=>{const col=Math.floor(k/7);e.mv(c.x+(pk?(q<2?-122+q*25:72+(q-2)*25):(q-2)*27)+col*9,c.y+(pk?8:26)-(k%7)*3.4+col*7,320,k*12);e.style.zIndex=12+k%7+col*8}))};
  const btn=(row,cls,html,fn)=>{const b=el('bt '+cls,html,row,'button');b.onclick=()=>{SFX.button();fn(b)};return b};
  const done=a=>{act.innerHTML='';const r=resolveAsk;resolveAsk=null;r&&r(a)};
  const human=Lg=>new Promise(r=>{
    resolveAsk=r;act.innerHTML='';seats[0].classList.add('now');SFX.turn();buzz(15);
    const need=Lg.need,callT=need<=0?'체크':need>=g.ps[0].stack?'올인':'콜';
    if(pk){
      let to=Lg.min;const bar=el('','',act),rg=el('','',bar,'input');rg.type='range';rg.setAttribute('aria-label','레이즈 금액');
      const r1=el('row','',act),r2=el('row','',act);let rb;
      const step=500;rg.min=Lg.min;rg.max=Lg.max;rg.step=step;
      const set=v=>{to=v>=Lg.max-step/2?Lg.max:clamp(Math.round(v/step)*step,Lg.min,Lg.max);rg.value=to;rg.style.setProperty('--p',(Lg.max>Lg.min?(to-Lg.min)/(Lg.max-Lg.min)*100:100)+'%');
        if(rb)rb.innerHTML=(to===Lg.max?'올인':g.cur?'레이즈':'베팅')+`<small class="num">${won(to-g.ps[0].bet)}</small>`;
        [...r1.children].forEach(b=>b.classList.toggle('on',+b.dataset.v===to))};
      const tot=Lg.pot+need;[['최소',Lg.min],['반',g.cur+tot*.5],['판돈',g.cur+tot],['올인',Lg.max]].forEach(([n,v])=>{v=v===Lg.max?v:clamp(Math.round(v/step)*step,Lg.min,Lg.max);const b=btn(r1,'s steel',n,()=>set(v));b.dataset.v=v});
      rg.oninput=()=>set(+rg.value);
      btn(r2,'red','다이',()=>done({kind:'fold'}));btn(r2,'steel',callT+(need>0?`<small class="num">${won(need)}</small>`:''),()=>done({kind:'call'}));
      rb=btn(r2,'go','',()=>done({kind:'raise',to,label:g.cur?'레이즈':'베팅'}));set(Lg.min);
      if(!Lg.raise){bar.style.visibility=r1.style.visibility='hidden';rb.disabled=true;rb.innerHTML='레이즈'}
    }else{
      const r1=el('row','',act),r2=el('row','',act),my=g.ps[0].bet;
      const R=(n,to,ok)=>{const b=btn(r1,'s steel',ok?`${n}<small class="num">${won(to-my)}</small>`:n,()=>done({kind:'raise',to,label:n}));b.disabled=!ok};
      R('따당',Lg.ddadang,Lg.raise&&Lg.ddadang>0);R('하프',Lg.half,Lg.raise);R('올인',Lg.max,Lg.raise);if(!Lg.raise)r1.style.visibility='hidden';
      btn(r2,'red','다이',()=>done({kind:'fold'}));btn(r2,'go',callT+(need>0?`<small class="num">${won(need)}</small>`:''),()=>done({kind:'call'})).style.flex=1.8;
    }
  });
  const place=(ms=0)=>{g.ps.forEach((p,i)=>(p.hole||[]).forEach((c,k)=>{const e=E(c);if(e&&!e.gone)put(e,cardPos(i,k),ms)}));(g.board||[]).forEach((c,k)=>{const e=E(c);if(e)put(e,{x:18+k*65,y:L().board,w:60,z:40+k},ms)})};
  const gone=(e,ms=260)=>{e.gone=true;put(e,{x:160,y:L().mid-30,w:34,r:rnd(120)-60,z:10,o:0},ms);setTimeout(()=>e.remove(),ms+80)};
  const io={
    async start(){
      running=true;shown=false;made=null;sel.clear();SFX.hush();SFX.riffle();myEq=null;els.forEach(e=>e.remove());els.clear();chips.forEach(c=>c.remove());chips.length=0;act.innerHTML='';Object.keys(says).forEach(clearSay);
      refresh();info();
      g.ps.forEach((p,i)=>p.put&&addChips(i,p.put));await wait(420);if(!pk){heap();refresh();await wait(200)}
    },
    async deal(i){
      const p=g.ps[i],k=p.hole.length-1,c=p.hole[k],e=mkCard(c,160,L().mid-30,ow,false,!pk);els.set(c.k,e);void e.offsetWidth;
      SFX.deal(i?(XS[i-1]-180)/236:0);
      p.hole.forEach((q,n)=>put(E(q),cardPos(i,n),260));
      if(!i){setTimeout(()=>{if(S===session){face(e,true);SFX.flip()}},230*speed)}
      await wait(pk?i?85:190:i?62:110);if(!i&&pk&&k===1){await wait(160);calcEq();info()}
    },
    /* 짓기: 세 장을 골라 10이나 20을 만든다 */
    async make(){
      await wait(260);const p=g.ps[0],W=p.out||p.hole.length<5?[]:dzWays(p.hole);
      p.hole.forEach(c=>E(c).classList.toggle('mon',!!save.tip));
      if(!asked)return;
      SFX.turn();buzz(15);
      const t=el('make','',act),r2=el('row','',act);
      const v=await new Promise(done=>{
        const pick=()=>[...sel].map(k=>p.hole[k]),end=w=>{made=w;done(w.tri.map(c=>c.id))};
        btn(r2,'steel','저절로 짓기',()=>end(W[0]));
        const b=btn(r2,'go','짓기',()=>{const c=pick(),w=W.find(w=>w.tri.every(x=>c.includes(x)));if(w)end(w)});
        const draw=()=>{const c=pick(),n=sum(c.map(x=>x.m)),ok=c.length===3&&n%10===0;b.disabled=!ok;
          t.innerHTML=c.length?`<b class="num">${c.map(x=>x.m).join(' + ')}${c.length>1?' = '+n:''}</b> ${ok?`<span class="gold">${dzName(c)}</span>`:c.length===3?'10이나 20이 아닙니다':''}`:'세 장을 골라 10이나 20을 만드세요';
          p.hole.forEach((x,k)=>{const e=E(x);e.classList.toggle('ok',sel.has(k));put(e,cardPos(0,k),130)})};
        p.hole.forEach((x,k)=>{const e=E(x);e.classList.add('tap');e.onclick=()=>{if(sel.has(k))sel.delete(k);else{if(sel.size>2)sel.delete([...sel][0]);sel.add(k)}SFX.flip();draw()}});draw();
      });
      p.hole.forEach(x=>{const e=E(x);e.classList.remove('tap','ok');e.onclick=null});sel.clear();place(160);act.innerHTML=ROOM.on?'<div class="make">다른 사람이 짓기를 기다립니다</div>':'';info();
      return v;
    },
    async laid(){
      act.innerHTML='';sel.clear();
      for(let k=0;k<N;k++){const i=(g.dealer+k)%N,p=g.ps[i];if(!p.hole.length)continue;
        if(p.made){const h=p.hole.slice(0,3);p.hole.forEach((c,q)=>put(E(c),cardPos(i,q),200));await wait(120);h.forEach(c=>face(E(c),true));await wait(130);SFX.slap(1.1);jolt();say(i,h.every(c=>c.id)?dzName(h):'지음','res')}
        else{SFX.뻑();say(i,'황','hot');if(i)p.hole.forEach(c=>gone(E(c)));else p.hole.forEach(c=>E(c).classList.add('dim'))}
        refresh();await wait(330)}
      calcEq();info();await wait(500);
    },
    async board(st){
      const n=g.board.length,from=st===1?0:n-1;
      for(let k=from;k<n;k++){const e=mkCard(g.board[k],150,-60,44,false,false);els.set(g.board[k].k,e);void e.offsetWidth;put(e,{x:18+k*65,y:L().board,w:60,z:40+k},260);SFX.deal();await wait(80)}
      await wait(200);for(let k=from;k<n;k++){face(E(g.board[k]),true);SFX.flip();await wait(st===1?90:200)}
      await wait(220);calcEq();info();refresh();
    },
    async act(i,Lg){
      seats.forEach((s,k)=>s.classList.toggle('now',k===i));
      clearSay(i);if(asked)return human(Lg).then(async a=>{await gate(S);return a});
    },
    async acted(i,a){
      seats.forEach(s=>s.classList.remove('now'));
      if(a.added)addChips(i,a.added);else if(a.kind==='call')SFX.knock();
      if(a.kind==='fold'){SFX.fold();g.ps[i].hole.forEach(c=>{const e=E(c);if(i)gone(e);else e.classList.add('dim')})}
      say(i,a.label,a.kind==='raise'||a.label==='올인'?'hot':'');refresh();
      if(a.kind==='fold'){calcEq()}info();await wait(a.kind==='raise'?520:330);
    },
    async roundEnd(){await wait(260);if(chips.some(c=>c.at!=='pot'))SFX.sweep(6);heap();g.ps.forEach(p=>p.bet=0);refresh();Object.keys(says).forEach(clearSay);pot.classList.remove('bump');void pot.offsetWidth;pot.classList.add('bump');await wait(380)},
    async refund(){refresh();await wait(120)},
    async note(t){say1(t)},
    async refill(i){if(!i){refresh();act.innerHTML='';stamp('칩 충전',won(START));await wait(1100)}},
    async again(why){
      SFX.뻑();stamp('다시!',why+', 판돈은 그대로');await wait(1300);Object.keys(says).forEach(clearSay);
      els.forEach(e=>gone(e));els.clear();shown=false;made=null;await wait(350);SFX.riffle();
    },
    async end(r){
      seats.forEach(s=>s.classList.remove('now'));speed=Math.min(speed,.8);heap();
      if(r.show){await reveal();
        const ids=new Set(r.win.flatMap(i=>pk?pkBest(g.ps[i].hole.concat(g.board)).map(c=>c.k):g.ps[i].hole.slice(3).map(c=>c.k)));
        els.forEach((e,id)=>{if(!e.gone){e.classList.toggle('win',ids.has(id));if(!ids.has(id))e.classList.add('dim')}});
      }
      const me=r.won[0],put0=g.ps[0].put,mineWin=r.win.includes(0);
      r.win.forEach(i=>{say(i,r.show?(pk?pkName(r.val[i]):r.ev[i].name):'이김','win')});
      if(mineWin){SFX.win(me-put0>=15000||r.show&&(pk?pkCat(r.val[0])>=4:r.ev[0].r>=31));buzz([20,40,60]);if(r.show&&(pk?pkCat(r.val[0])>=4:r.ev[0].r>=31))stamp(pk?PK_NAMES[pkCat(r.val[0])]:r.ev[0].name,'',pk?L().board-10:L().mid-60)}else if(put0)SFX.lose(!g.ps[0].fold||put0>=10000);
      await wait(500);const w=r.win[0];SFX.sweep(12);chips.forEach((c,k)=>{const t=seatC(r.win[k%r.win.length]);c.mv(r.win[k%r.win.length]?t.x:180,r.win[k%r.win.length]?t.y:L().my+60,460,k*22);setTimeout(()=>c.style.opacity=0,(430+k*22)*speed)});
      running=false;g.ps.forEach(p=>{p.put=0;p.bet=0});refresh();await wait(700);
      const net=me-put0,rs=el('res steel',`<h2><span class="${net<0?'bad':'gold'}">${mineWin?(r.win.length>1?'나눠 가짐':'이겼습니다'):put0?'다음 기회에':'쉬었습니다'}</span><span class="num ${net>=0?'gold':'bad'}"></span></h2><p>${r.show?r.win.map(i=>nm(i)+' <em>'+(pk?pkName(r.val[i]):r.ev[i].name)+'</em>').join(', '):nm(w)+(w?' 혼자 남음':'만 남음')}</p>`,act);
      countUp(rs.querySelector('.num'),Math.abs(net),600,net<0?'-':net>0?'+':'');
      const row=el('row','',rs);await nextHand(res=>btn(row,'go','다음 판',res));await gate(S);return true;
    }
  };
  async function reveal(){
    if(shown)return;shown=true;Object.keys(says).forEach(clearSay);
    for(let i=1;i<N;i++){const p=g.ps[i];if(p.fold)continue;p.hole.forEach(c=>face(E(c),true));SFX.flip();await wait(220);say(i,pk?pkName(evalPoker(p.hole.concat(g.board))):dzRank(p.hole[3],p.hole[4]).name,'res');await wait(pk?260:420)}
    await wait(260);
  }
  return{
    busy:()=>running&&!g.ps[0].fold&&g.ps[0].put>0,leaveMsg:'나가면 이 판에 건 칩은 잃습니다.',
    relayout(){refresh();place();},
    handKey(){const p=g.ps[0];if(!p.hole||!p.hole.length)return null;if(pk)return pkCat(evalPoker(p.hole.concat(g.board)));const w=p.hole.length<5?null:p.made?dzRank(p.hole[3],p.hole[4]):made;return w?w.r>40?w.r:w.r>30?'땡':'끗':null},
    skip(){this.next?.()},
    on(m){Object.assign(g,m.g);asked=m.ask;speed=behind()?.2:g.fast?.45:1;return io[m.ev](...m.a)},
  };
}
/* 결과를 보고 다음 판을 누를 때까지. 여럿이면 남을 기다린다고 알려 준다 */
async function nextHand(make){
  if(behind())return;const me=game;
  await new Promise(res=>{const b=make(()=>{if(ROOM.on){b.disabled=true;b.textContent='기다리는 중'}res()});me.next=res});me.next=null;
}
const say1=t=>{const e=el('tip note',t);e.style.top='50px';setTimeout(()=>e.remove(),2200)};

/* ───────── 고스톱 판 ───────── */
function gostopTable(N){
  const S=session,R=1.639,g={ps:[...Array(N)].map(()=>({hand:[],got:[],bonus:0})),first:0,carry:1},els=new Map(),slot={},cnts=[],three=N>2;
  const E=c=>{const e=els.get(c.k);return e&&dress(e,c)},nm=i=>i||g.spec?g.ps[i].name:'나';
  let running=false,onTap=null,flips=[],turnMine=false,asked=false,turn=-1;
  const pl=g.ps.map(()=>el('pl')),act=el('#act');act.style.display='none';
  const mat=el('mat'),dc=el('cnt num','');
  const L=()=>{const X=clamp(H-640,0,190),cw=26+Math.min(8,X/18),ch=cw*R,hw=62,hh=hw*R,rs=Math.min(106,70+X*.27),yh=H-8-hh-rs,yc=yh-43-ch,ow=three?20+X/32:cw,oh=ow*R,yn=i=>three?45+(i-1)*(37+oh):46,yo=i=>yn(i)+(three?24:32),f0=yo(N-1)+oh+14,f1=yc-6,fw=Math.min(56,(f1-f0-10)/3/R),fh=fw*R;return{cw,ch,ow,oh,hw,hh,rs,yh,yc,yn,yo,f0,f1,fw,fh,st:(f1-f0-fh)/2}};
  const SL=[[135,0],[225,0],[135,2],[225,2],[45,0],[315,0],[45,2],[315,2],[108,1],[252,1],[38,1],[322,1]];
  const slotOf=m=>{if(slot[m]==null){const used=new Set(Object.values(slot));slot[m]=SL.findIndex((_,i)=>!used.has(i))}return SL[slot[m]]};
  const fpos=(m,k,n)=>{const l=L(),[cx,row]=slotOf(m),d=n>2?13:17;return{x:clamp(cx-l.fw/2+(k-(n-1)/2)*d,4,356-l.fw),y:l.f0+row*l.st+(k%2?3:0),w:l.fw,r:[-2,2,-1,3][k%4],z:100+row*10+k}};
  const deckPos=k=>{const l=L();const s=Math.min(k,9);return{x:180-l.fw/2-s*.3,y:l.f0+l.st-s*.7,w:l.fw,z:90+k}};
  const onFloor=m=>g.floor.filter(s=>s.cards[0].m===m).flatMap(s=>s.cards);
  const KIND=['gwang','yul','tti','pi'],KN=['광','열','띠','피'];
  function layout(ms=0,ease=E_OUT){
    const l=L();mat.style.top=l.f0-9+'px';mat.style.height=l.f1-l.f0+14+'px';
    g.deck.forEach((c,k)=>{const e=E(c);face(e,false);put(e,deckPos(Math.min(k,g.deck.length-1)),ms,ease)});
    dc.textContent=g.deck.length||'';dc.style.left='180px';dc.style.transform='translateX(-50%)';dc.style.top=l.f0+l.st+l.fh+1+'px';
    const ms2=new Set(g.floor.map(s=>s.cards[0].m));for(const m in slot)if(!ms2.has(+m))delete slot[m];
    ms2.forEach(m=>{const cs=onFloor(m);cs.forEach((c,k)=>{const e=E(c);face(e,true);e.classList.remove('mon','ok','tap');delete e.dataset.x;put(e,fpos(m,k,cs.length),ms,ease)})});
    /* 상대 손 */
    for(let i=1;i<N;i++){const h=g.ps[i].hand,w=three?14:18;h.forEach((c,k)=>{const e=E(c);face(e,false);put(e,{x:352-w-(h.length-1-k)*(three?8:10),y:l.yn(i)+1,w,z:20+k},ms,ease)})}
    hand(ms);
    cnts.forEach(c=>c.remove());cnts.length=0;
    for(let i=0;i<N;i++){
      const y=i?l.yo(i):l.yc,w1=i?l.ow:l.cw,h1=w1*R,got=g.ps[i].got,WX=[[8,74],[88,84],[178,78],[262,90]];
      KIND.forEach((t,q)=>{const cs=got.filter(c=>c.t===t),n=cs.length,[x0,w]=WX[q],st=n>1?Math.min(14,(w-w1)/(n-1)):0;
        cs.forEach((c,k)=>{const e=E(c);face(e,true);e.classList.remove('mon','ok','tap');delete e.dataset.x;put(e,{x:x0+k*st,y,w:w1,z:(i?22:60)+k},ms,ease)});
        if(n){const b=el('cnt num',KN[q]+' '+(t==='pi'?sum(cs.map(c=>c.v)):n));b.style.left=x0+1+'px';b.style.top=y+h1-9+'px';cnts.push(b)}});
    }
    info();
  }
  function hand(ms=0){
    const l=L(),p=g.ps[0],h=p.hand.slice().sort((a,b)=>a.m-b.m||KIND.indexOf(a.t)-KIND.indexOf(b.t)),o=turnMine?gsOptions(g,0):null;
    const F={};g.floor.forEach(s=>F[s.cards[0].m]=1);
    while(flips.length>p.bonus)flips.pop().remove();
    while(flips.length<p.bonus){const e=mkCard({},180,l.f0+l.st,l.fw,false);e.dataset.x='뒤집기';e.flip=1;flips.push(e)}
    const all=[...h.map(c=>E(c)),...flips],n=all.length,r1=n>5?Math.ceil(n/2):n;
    all.forEach((e,k)=>{
      const row=k<r1?0:1,cnt=row?n-r1:r1,q=row?k-r1:k,x=180-(cnt*66-4)/2+q*66,c=e.c,ok=turnMine&&save.tip&&!e.flip&&F[c.m];
      if(!e.flip){face(e,!!h[k].id);e.classList.toggle('mon',save.tip&&!!h[k].id);e.classList.toggle('ok',!!ok);
        const x2=o&&o.bomb.includes(c.m)?'폭탄':o&&o.shake.includes(c.m)?'흔들기':'';if(x2)e.dataset.x=x2;else delete e.dataset.x;e.querySelector('.x').textContent=x2}
      else e.querySelector('.x').textContent='뒤집기';
      e.classList.toggle('tap',turnMine);
      put(e,{x,y:(n>5?l.yh+row*l.rs:l.yh+l.rs*.55)-(ok?7:0),w:l.hw,z:150+row*20+q},ms);
      e.onclick=()=>onTap&&onTap(e);
    });
  }
  const NEAR=[['고도리','yul',[2,4,8]],['홍단','tti',[1,2,3]],['청단','tti',[6,9,10]],['초단','tti',[4,5,7]]];
  function info(){
    const l=L();
    for(let i=0;i<N;i++){
      const p=g.ps[i],os=g.ps.filter(q=>q!==p),s=gsScore(p.got),tag=[];
      if(p.go)tag.push(`<em class="red">${p.go}고</em>`);
      const mul=2**p.shake*(p.go>=3?2**(p.go-2):1)*g.carry;if(mul>1)tag.push(`<em class="red">×${mul}</em>`);
      const gw=p.got.filter(c=>c.t==='gwang').length;if(gw===2&&sum(os.map(o=>o.got.filter(c=>c.t==='gwang').length))<3)tag.push('<em class="hot">광 2/3</em>');
      for(const [n,t,ms] of NEAR){const a=p.got.filter(c=>c.t===t&&ms.includes(c.m)).length,b=os.some(o=>o.got.some(c=>c.t===t&&ms.includes(c.m)));if(a===3)tag.push(`<em>${n}</em>`);else if(a===2&&!b)tag.push(`<em class="hot">${n} 2/3</em>`)}
      pl[i].innerHTML=(i||g.spec?`<div class="av" style="${avStyle(p.av)}"></div>${p.name}`:'나')+`<span class="pt gold num">${s.pt}점</span>`+tag.slice(0,i?2:4).join('');
      pl[i].classList.toggle('now',i===turn);pl[i].style.left='10px';pl[i].style.top=(i?l.yn(i)-(three?2:0):l.yh-36)+'px';
    }
  }
  const hit=(p,f=1)=>{const l=L();ring(p.x+l.fw/2,p.y+l.fh/2);SFX.slap(f);jolt()};
  async function slap(e,p,f=1){e.classList.remove('ok','tap','mon');delete e.dataset.x;put(e,{...p,w:p.w*1.22,y:p.y-26,z:240},170,E_OUT);face(e,true);await wait(170);put(e,{...p,z:p.z},95,E_HIT);await wait(90);hit(p,f);e.style.zIndex=p.z}
  const io={
    async start(){
      running=true;turnMine=false;turn=-1;wallet(g);act.style.display='none';act.innerHTML='';els.forEach(e=>e.remove());els.clear();flips.forEach(e=>e.remove());flips=[];for(const k in slot)delete slot[k];
      SFX.hush();SFX.riffle();
      const all=[...g.deck,...g.floor.flatMap(s=>s.cards),...g.ps.flatMap(p=>p.hand)];
      const hold=g.floor,hs=g.ps.map(p=>p.hand),half=three?4:5;
      all.forEach((c,k)=>{const e=mkCard(c,0,0,60,false);els.set(c.k,e);put(e,deckPos(Math.min(k,20)))});
      info();await wait(250);
      /* 다섯 장씩 나누어 준다 */
      g.floor=[];g.ps.forEach(p=>p.hand=[]);
      for(let r=0;r<2;r++){g.ps.forEach((p,i)=>p.hand=hs[i].slice(0,r?10:half));g.floor=hold.slice(0,r?hold.length:Math.ceil(hold.length/2));const d=g.deck;g.deck=[];layout(300);g.deck=d;for(let k=0;k<4;k++){SFX.deal();await wait(62)}await wait(150)}
      layout(260);await wait(320);
      if(g.carry>1){stamp('×'+g.carry,'지난 판이 이어집니다');await wait(900)}
      if(save.tip){const t=el('tip',g.spec?'이번 판은 쉬면서 구경합니다':g.first?nm(g.first)+' 먼저':'내가 먼저');t.style.top=L().f0+L().st-22+'px';setTimeout(()=>t.remove(),900)}
      await wait(350);
    },
    async move(i,o){
      turn=i;info();if(!asked)return;
      turnMine=true;hand(160);SFX.turn();
      return new Promise(r=>{onTap=async e=>{onTap=null;turnMine=false;buzz(12);
        const c=e.c;let mv;
        if(e.flip)mv={kind:'flip'};else if(o.bomb.includes(c.m))mv={kind:'bomb',m:c.m};else mv={kind:'card',id:c.id};
        if(e.flip){flips.splice(flips.indexOf(e),1);e.remove()}
        await gate(S);r(mv)}});
    },
    async pick(i,slots){
      if(!asked)return;
      const t=el('tip','먹을 패를 고르세요');t.style.top=L().yc-22+'px';t.style.zIndex=340;
      const l=L(),es=slots.map(s=>E(s.cards[0])),y=l.f0+l.st-10;
      const sh=el('#shade');sh.style.zIndex=300;
      es.forEach((e,k)=>{e.bak={x:e.px,y:e.py,w:e.pw,z:e.style.zIndex};put(e,{x:k?194:92,y,w:74,z:330},200);e.classList.add('tap','ok')});
      const k=await new Promise(r=>es.forEach((e,k)=>e.onclick=()=>{SFX.button();r(k)}));
      await gate(S);t.remove();sh.remove();es.forEach(e=>{e.classList.remove('tap','ok');e.onclick=null;put(e,e.bak,180)});return k;
    },
    async shake(i,cs){SFX.go(1);cs.forEach((c,k)=>{const e=E(c);e.sv={x:e.px,y:e.py,w:e.pw,z:e.style.zIndex};put(e,{x:72+k*74,y:L().f0+L().st-20,w:68,z:260,r:(k-1)*6},220);face(e,true)});stamp('흔들기','두 배',L().f1-96);await wait(1050);if(i||g.spec)cs.forEach(c=>face(E(c),false));cs.forEach(c=>{const e=E(c);put(e,e.sv,200)});await wait(180)},
    async bomb(i,cs){
      const m=cs[0].m;cs.forEach((c,k)=>{const e=E(c);e.classList.remove('ok','tap','mon');delete e.dataset.x;put(e,{x:72+k*74,y:L().f0+L().st-20,w:70,z:260+k,r:(k-1)*8},240);face(e,true)});await wait(420);
      cs.forEach((c,k)=>put(E(c),fpos(m,k+1,4),130,E_HIT));await wait(125);hit(fpos(m,1,4),1.2);jolt('boom');SFX.폭탄();buzz([40,30,80]);stamp('폭탄','두 배, 피 한 장');hand(200);await wait(800);
    },
    async play(i,c){const n=onFloor(c.m).length,p=fpos(c.m,n,n+1);turnMine=false;hand(200);if(!i)buzz(18);await slap(E(c),p,n?1.1:.8);if(n)SFX.match();await wait(170)},
    async flip(i,f,card){
      const e=E(f),l=L(),n=onFloor(f.m).length+(card&&card.m===f.m?1:0),p=fpos(f.m,n,n+1);
      e.style.zIndex=245;put(e,{...deckPos(0),y:l.f0+l.st-14,w:l.fw*1.2,z:245},150);face(e,true);SFX.flip();await wait(300);
      put(e,{...p,w:p.w*1.15,y:p.y-18,z:245},150);await wait(150);put(e,p,90,E_HIT);await wait(85);hit(p,.9);if(n)SFX.match();await wait(200);
    },
    async settle(i,x){
      const big=x.tags.filter(t=>t!=='폭탄')[0];
      if(big){SFX.special(big);if(big!=='뻑')buzz([15,30,30]);stamp(big==='뻑 먹기'||big==='자뻑'?big:big+'!',x.stolen.length?`${nm(i)}, 피 ${x.stolen.length}장 가져옴`:'');await wait(650)}
      x.take.forEach((c,k)=>E(c).style.zIndex=230+k);
      layout(340);if(x.take.length)SFX.deal();await wait(x.take.length?360:140);
    },
    async go(i,f){
      if(!asked)return;
      SFX.쓸();const sh=el('#shade');sh.style.zIndex=345;
      const b=el('#ask',`<h3 class="gold num">${f.total}점</h3><p>${[...f.list.map(x=>x[0]),...f.muls.map(mulT)].join(', ')}</p><div class="row"><button class="bt go">스톱<small class="num">+${won(f.total*PT)}</small></button><button class="bt red">${g.ps[0].go+1}고<small>${g.ps[0].go>=2?'두 배 더':'한 점 더'}</small></button></div>`);
      b.classList.add('steel');b.style.top=L().f0+L().st-40+'px';
      const r=await new Promise(r=>{const [s,g2]=b.querySelectorAll('button');s.onclick=()=>r(false);g2.onclick=()=>r(true)});await gate(S);b.remove();sh.remove();return r;
    },
    async note(t){say1(t)},
    async refill(i){if(!i&&!g.spec){wallet(g);act.innerHTML='';stamp('칩 충전',won(START));await wait(1100)}},
    async went(i,n){SFX.go(n);buzz(40);stamp(n+'고!',i||g.spec?nm(i):'');jolt();info();await wait(900)},
    async end(r){
      turnMine=false;running=false;turn=-1;hand(150);info();const w=r.win,mine=!g.spec,net=mine?r.paid[0]:0,won1=mine&&w===0;
      if(w<0){SFX.뻑();stamp('나가리','다음 판 두 배')}
      else{if(!r.special)SFX.stop();stamp(r.special||'스톱!',won1?'':nm(w));if(r.special==='총통')g.ps[w].hand.forEach(c=>face(E(c),true))}
      await wait(950);wallet(g);
      if(net<0)SFX.lose(true);else if(w>=0&&mine&&won1)SFX.win(r.paid[0]>=10000);else if(w>=0)SFX.win();
      if(won1){buzz([20,40,60]);for(let k=0;k<12;k++){const c=flyChip(['c4','c1','c3'][k%3],180+rnd(120)-60,90,180+rnd(160)-80,L().yh+40+rnd(60),520,k*28);c.style.zIndex=260;setTimeout(()=>c.remove(),1100)}SFX.sweep(12)}
      act.style.display='';act.innerHTML='';
      const v=mine?net:w<0?0:r.paid[w],rs=el('res steel',w<0?`<h2><span class="gold">비겼습니다</span></h2><p>아무도 ${gsNeed(g)}점을 못 냈습니다. 다음 판은 두 배입니다.</p>`:`<h2><span class="${won1?'gold':'bad'}">${won1?'이겼습니다':nm(w)+' 승리'}</span><span class="num ${won1?'gold':'bad'}"></span></h2><p>${r.list.map(x=>x[0]+' <em>'+x[1]+'</em>').join(', ')}${r.muls.length?'<br>'+r.muls.map(m=>'<em>'+mulT(m)+'</em>').join(', '):''}<br>모두 <em>${won(r.total)}점</em>, 1점에 ${PT}칩</p>`,act);
      if(w>=0)countUp(rs.querySelector('h2 .num'),Math.abs(v),700,v<0?'-':v>0?'+':'');
      const row=el('row','',rs);await nextHand(q=>{const b=el('bt go','다음 판',row,'button');b.onclick=()=>{SFX.button();q()};return b});await gate(S);return true;
    }
  };
  const mulT=m=>(three&&m[2]!=null?nm(m[2])+' ':'')+m[0]+(m[1]?' ×'+m[1]:'');
  return{busy:()=>running,leaveMsg:'이 판을 그만둘까요?',relayout(){if(g.deck)layout()},skip(){this.next?.()},
    on(m){Object.assign(g,m.g);asked=m.ask;speed=behind()?.2:1;return io[m.ev](...m.a)}};
}

/* ───────── 시작 ───────── */
SFX.set(save.sound);SFX.setMusic(save.music);
const PRE=[];                       // 그림을 미리 받아 쥐고 있는다
for(const id of[...HW.map(c=>c.id),...[0,1,2,3].flatMap(s=>[11,12,13].map(r=>`c${s}_${r}`))]){const i=new Image();i.src=`img/${id}.webp`;PRE.push(i)}
addEventListener('resize',fit);document.addEventListener('focusout',()=>setTimeout(fit,250));fit();
