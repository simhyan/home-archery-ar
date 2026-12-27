// 첫 화면과 방. 방장 폰이 판을 돌리고(hub.js), 손님 폰은 보내 온 일을 차례로 보여 준다.
import {fullOffer,goFull} from '../gq.js';
import {createNet} from '../net.js?v=103';
const Q=new URLSearchParams(location.search),GAMES={poker:['포커','텍사스 홀덤'],gostop:['고스톱','둘이면 맞고, 셋이면 고스톱'],dori:['도리짓고땡','짓고 두 장 승부']};
let kind=GAMES[Q.get('k')]?Q.get('k'):'poker',fill=true,people=[],rm=null,msg='',qrCv=null,playing=false,ids=0;
const R={on:false,leaveMsg:()=>net.isHost?'방장이 그만두면 모두의 판이 끝납니다.':'나가면 이 자리는 컴퓨터가 이어서 칩니다.',
  quit(){if(R.on&&net.isHost&&playing){playing=false;net.all({t:'over'});people=people.filter(p=>!p.away);people.forEach(p=>p.wait=false);tell()}else if(R.on&&playing)leave();front()}};
window.ROOM=R;
// 남의 폰에서 온 글은 꺾쇠를 떼고 쓴다
const clean=m=>JSON.parse(JSON.stringify(m),(k,v)=>typeof v==='string'?v.replace(/[<>&"'`]/g,'').slice(0,80):v);
const nameOf=v=>clean(String(v||'')).trim().slice(0,6);
const myName=()=>{try{return nameOf(localStorage.getItem('archery-n1'))}catch{return''}};
const unique=n=>{let s=n,k=2;while(people.some(p=>!p.away&&p.name===s))s=n.slice(0,5)+k++;return s};
const add=(id,n,me)=>{n=nameOf(n)||(me?'방장':'손님');const was=people.find(p=>p.away&&(p.id===id||p.name===n));if(was){people=people.filter(p=>p!==was)}
  const p={id,me:!!me,name:unique(n),av:3+ids++%4,stack:was?was.stack:START,wait:playing};people.push(p);return p};
const tell=()=>{rm={t:'rm',kind,fill,playing,names:people.filter(p=>!p.away).map(p=>p.name)};net.all(rm);if(!game)front()};

// 손님: 들어온 일을 줄 세워 하나씩
const q=[];let busy=false;
behind=()=>!net.isHost&&q.length>2;
async function pump(){if(busy)return;busy=true;
  while(q.length){const m=q.shift();const v=await Promise.race([show(m),new Promise(r=>drop=r)]);if(m.ask&&v!==undefined)net.send({t:'re',n:m.n,v})}
  busy=false}
let drop=()=>{};
const flush=()=>{q.length=0;drop()};

const net=createNet({pre:'homecardstouch-v1-',
  onOpen(){R.on=true;msg='';people=[];playing=false;if(net.isHost){add('host',myName(),true);tell();qr()}else front()},
  hello:()=>({name:myName()}),quiet:()=>playing?25000:60000, // 카톡에 다녀올 틈. 치는 중에는 판이 오래 멈추지 않게 짧게 둔다
  onWait(w){msg=w?'다시 연결하는 중':'';if(!game)front()},
  onMsg(from,m){
    if(net.isHost){
      let p=people.find(p=>p.id===from&&!p.away);
      if(m.t==='join'){if(p){hub?.miss(p);return void tell()}if(people.filter(p=>!p.away).length>3)return net.to(from,{t:'no',why:'방이 가득 찼습니다. 네 명까지 함께할 수 있습니다.'});add(from,m.name);SFX.chip();tell()}
      else if(p&&m.t==='re'&&hub)hub.reply(p,m.n,m.v);
      return}
    m=clean(m);
    if(m.t==='rm'){rm=m;if(GAMES[m.kind])kind=m.kind;if(!game)front()}
    else if(m.t==='ev'){if(!playing&&m.ev!=='start')return;playing=true;q.push(m);if(m.ev==='start'||q.length>2)game?.skip?.();pump()}
    else if(m.t==='over'){playing=false;flush();session++;game=null;document.body.className='';SFX.stopMusic();front()}
    else if(m.t==='no'){leave();msg=m.why;front()}},
  onLeave(id){const p=people.find(p=>p.id===id&&!p.away);if(!p)return;p.away=true;if(playing)hub?.left(p);else people=people.filter(x=>x!==p);tell()},
  onFail(why){leave();msg=why;if(!game)front()}});
function leave(){playing=false;flush();net.close();R.on=false;rm=null;qrCv=null;people=[];
  if(game){hub?.stop();hub=null;session++;game=null;document.body.className='';SFX.stopMusic()}}

const why=e=>({'peer-unavailable':'그 번호의 방이 없습니다. 번호를 확인해 주세요.',timeout:'연결되지 않았습니다. 두 폰을 같은 와이파이에 연결하고 다시 해 주세요.'}[e?.type]||'연결하지 못했습니다. 인터넷을 확인하고 다시 해 주세요.');
async function go(text,f){msg=text;front();document.querySelectorAll('#front button').forEach(b=>b.disabled=true);try{await f();msg=''}catch(e){net.close();R.on=false;msg=why(e);front()}}
const make=want=>go('방을 만드는 중',()=>net.open(want));
const join=(code,tries=1)=>go('방에 들어가는 중',async()=>{for(let k=1;;k++)try{return await net.join(code)}catch(e){net.close();if(k>=tries||e?.type!=='peer-unavailable')throw e;await new Promise(r=>setTimeout(r,1500))}});
async function qr(){try{const m=await import('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm'),g=m.default(0,'M');g.addData(location.origin+location.pathname+`?k=${kind}&room=${net.code}`);g.make();
  const n=g.getModuleCount(),c=document.createElement('canvas'),s=6,x=c.getContext('2d');c.width=c.height=(n+4)*s;x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';
  for(let a=0;a<n;a++)for(let b=0;b<n;b++)if(g.isDark(a,b))x.fillRect((b+2)*s,(a+2)*s,s,s);qrCv=c;if(!game)front()}catch{}}

// 폰은 세로로 크게
async function tall(){if(!(navigator.maxTouchPoints>0))return;try{await document.documentElement.requestFullscreen({navigationUI:'hide'});await screen.orientation.lock('portrait')}catch{}try{await navigator.wakeLock?.request('screen')}catch{}}
function start(){tall();playing=true;people.forEach(p=>p.wait=false);
  hub=makeHub({kind,fill:()=>fill,people:()=>people,send:(p,m)=>net.to(p.id,m),local:show,skip(){game?.skip?.()}});tell();hub.run()}

const PICS={gostop:[['h3_gwang',-13],['h8_gwang',2],['h1_gwang',16]],poker:[['c0_13',-14],['c1_14',1],['c3_14',15]],dori:[['h3_gwang',-9],['h8_gwang',10]]},TONE={gostop:['#1F6A58','#0B2A24'],poker:['#245A80','#0C2032'],dori:['#7E2A2C','#2A0D10']};
function front(){
  clearStage();const inRoom=R.on&&rm,own=inRoom&&net.isHost,f=el('#front');
  const B=(p,c,t,fn)=>{const b=el('bt '+c,t,p,'button');b.onclick=()=>{SFX.init();SFX.button();fn(b)};return b},row=()=>el('row','',f);
  const top=el('top','',f);B(top,'steel s','게임 목록',()=>{leave();location.href='../'});if(fullOffer())B(top,'steel s','전체화면',b=>goFull().then(ok=>{if(ok)b.remove()}));if(!inRoom)el('w num',`<span class="chip c4"></span><span class="gold">${won(save.chips)}</span>`,top);else el('w num',`<small>방 번호</small><span class="gold code">${net.code}</span>`,top);
  const cs=PICS[kind],ch=inRoom?104:150,cw=ch*(kind==='poker'?.667:.61),step=cw*(cs.length>2?.46:.62),x0=332-18-cw-step*(cs.length-1),dh=inRoom?128:184;
  const d=el('door','',f);d.style.cssText=`height:${dh}px;--a:${TONE[kind][0]};--b:${TONE[kind][1]}`;
  d.innerHTML='<div class="ft"></div>'+cs.map(([id,r],k)=>`<u style="left:${x0+k*step}px;top:${dh*.09+Math.abs(r)*.6}px;width:${cw}px;height:${ch}px;transform:rotate(${r}deg);background-image:url(img/${id}.webp)"></u>`).join('')+`<div class="fr"></div><strong class="gold">${GAMES[kind][0]}</strong><span>${GAMES[kind][1]}</span>`;
  if(!inRoom){
    B(row(),'go big','컴퓨터와 치기',()=>{tall();solo(kind)});
    const c=el('box steel','<b>각자 휴대폰으로 같이, 네 명까지</b>',f),i=el('','',c,'input');i.placeholder='이름';i.maxLength=6;i.value=myName();i.setAttribute('aria-label','이름');i.oninput=()=>{try{localStorage.setItem('archery-n1',i.value.trim())}catch{}};
    const code=Q.get('room')||'',mk=p=>B(p,code?'steel':'red','방 만들기',()=>make());
    if(!code)mk(el('row','',c));
    const r=el('row','',c),n=el('','',r,'input');n.placeholder='방 번호';n.inputMode='numeric';n.maxLength=5;n.value=code;n.setAttribute('aria-label','방 번호 5자리');
    B(r,code?'red':'steel','들어가기',()=>{const v=n.value.replace(/\D/g,'');if(v.length!==5){msg='방 번호 5자리를 넣어 주세요.';say.textContent=msg;return}join(v)});if(code)mk(el('row','',c));
    const say=el('say2',msg,c,'p');say.setAttribute('role','status');
  }else{
    if(own){const r=row();for(const k in GAMES)B(r,'steel s'+(k===kind?' on':''),GAMES[k][0],()=>{kind=k;tell()})}
    const c=el('box steel mates','',f);if(own&&qrCv){c.append(qrCv)}const l=el('','',c);
    rm.names.forEach((n,i)=>el('mate',`<i></i>${n}${i?'':' <small>방장</small>'}`,l));
    el('',own?'다른 폰으로 이 그림을 찍으면 들어옵니다.':rm.playing?'다음 판부터 함께합니다.':'방장이 시작하면 열립니다.',l,'p');
    if(own){if(kind!=='gostop')B(row(),'steel s'+(fill?' on':''),fill?'빈자리는 컴퓨터가 앉음':'사람끼리만',()=>{fill=!fill;tell()});
      const n=rm.names.length,t=kind==='gostop'&&n>3?'셋이 치고 한 사람은 돌아가며 쉽니다.':n<2?'아직 혼자입니다. 지금 시작하면 컴퓨터와 칩니다.':'';B(row(),'go big','시작',start);if(t)el('say2',t,f,'p')}
    B(row(),'steel s','방 나가기',()=>{leave();front()});
  }
  const ft=el('row foot','',f);[['sound','소리'],['music','음악'],['tip','도움']].forEach(([k,n])=>B(ft,'steel s'+(save[k]?' on':''),n+(save[k]?' 켬':' 끔'),()=>{save[k]=!save[k];store();SFX.set(save.sound);SFX.setMusic(save.music);front()}));
  B(ft,'steel s','족보',()=>guide(kind));B(ft,'steel s','출처',()=>guide('credit'));
}
// 손님 폰은 첫 손길에 소리를 켠다
addEventListener('pointerdown',()=>{SFX.init();if(game&&save.sound&&save.music)SFX.startMusic(kind==='poker'?'poker':'gayo');if(R.on&&!net.isHost)tall()},{once:true});
front();
// 우리집게임 방에서 다 함께 넘어온 때
if(Q.get('go')&&/^\d{5}$/.test(Q.get('room')||'')){const c=Q.get('room');history.replaceState(0,'',`?k=${kind}`+(Q.get('go')==='host'?'':'&room='+c));Q.get('go')==='host'?make(c):join(c,10)}
window.__room={net,get people(){return people},make,join,start,q};
