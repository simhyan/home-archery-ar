import {CELLS,boardOf,banned,lineAt} from './omok-rules.js';
// 점수와 차례 규칙. 방장 폰(또는 혼자 하는 폰)에서만 돌린다. 화면과는 무관하다.
export const SHOTS=3, ENDS=3, SET_ENDS=5, SET_WIN=6, TIME=30, ARROWS=10, CORKS=30, MAXP=4; // ARROWS: 풍선에서 한 사람이 쏘는 화살, CORKS: 인형 사격에서 쏘는 총알
// 시간으로 하는 방식과 그 길이(초)
export const timed=G=>G.rule==='time'||G.rule==='prize'||G.rule==='balloon'&&!G.ffa, cleared=G=>G.rule==='prize'&&G.hp.length>0&&G.hp.every(h=>h<=0);
export const RULE_NAMES={classic:'기본',balloon:'풍선',time:'30초',prize:'인형쏘기',siege:'임진왜란',omok:'오목',horse:'경마',cannon:'대포쏘기',baseball:'야구',soccer:'축구',basket:'농구'};
// 상품: 점수, 버티는 힘, 크기(m)
export const PRIZES=[{name:'음료수',pts:1,hp:1,w:.13,h:.27},{name:'선물 상자',pts:2,hp:1,w:.2,h:.24},{name:'오리',pts:3,hp:1,w:.19,h:.28},{name:'로봇',pts:4,hp:2,w:.23,h:.37},{name:'토끼 인형',pts:5,hp:2,w:.2,h:.42},{name:'펭귄 인형',pts:5,hp:2,w:.26,h:.36},{name:'고양이 인형',pts:6,hp:2,w:.24,h:.37},{name:'왕곰 인형',pts:10,hp:3,w:.32,h:.5}];
const KINDS={classic:1,balloon:1,time:1,prize:1,siege:1,omok:1,horse:1,cannon:1,baseball:1,soccer:1,basket:1};
const RC={horse:1,cannon:1,baseball:1,soccer:1,basket:1};
// 둘씩 겨루는 게임. 폰이 셋이나 넷이면 토너먼트로 한다
export const PAIR={omok:1,baseball:1,soccer:1,basket:1};
const num=v=>Number.isFinite(v)?v:0, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const sum=a=>a.reduce((t,s)=>t+s.n,0);
export const liveOf=G=>G.players.filter(p=>!p.off);
export const newGame=o=>({dist:0,phase:'lobby',round:0,turn:0,ends:0,wind:0,useWind:false,sets:true,map:0,setMode:false,size:'big',rule:'classic',lv:1,tr:null,
  seed:1,popped:[],hp:[],so:null,pend:null,win:[],note:'',last:null,players:[],...o});
const cleanName=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,6);
export function addPlayer(G,owner,name){const n=cleanName(name);G.players.push({owner,name:n||`${G.players.length+1}번`,named:!!n,shots:[],so:[],loot:[],bonus:0,sp:0,done:false,ready:false,off:false})}

// 같은 seed면 모든 폰에서 같은 순서가 나오는 난수
function dice(seed){let a=(seed*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
// 선반 3줄에 상품 3개씩. 위로 갈수록 좋은 상품
export function shelf(seed){const rnd=dice(seed),pick=a=>a[Math.floor(rnd()*a.length)],mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const rows=[mix([0,1,2]),mix([3,pick([4,5]),pick([1,2,3])]),mix([7,6,pick([4,5,6])])];return rows.flatMap((r,row)=>r.map((k,i)=>({k,row,x:(i-1)*.58})))}
// 풍선: 30초 동안 한 사람이 10발씩. 폰이 여러 대면(G.ffa) 다 같이 동시에 쏜다. 작은 풍선일수록 점수가 높고 빠르다
export const rush=G=>G.rule==='balloon';
export function balloons(seed){const rnd=dice(seed),kinds=[...Array(8).fill([.2,5]),...Array(7).fill([.155,7]),...Array(5).fill([.11,10])];
  for(let i=kinds.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[kinds[i],kinds[j]]=[kinds[j],kinds[i]]}
  return kinds.map(([r,n],i)=>({r,n,x:(i%5-2)*.5+(rnd()-.5)*.2,y:((i/5|0)-1.5)*.55+.25+(rnd()-.5)*.15,z:.1+(i*7%4)*.3,
    ax:.34+rnd()*.16,ay:.14+rnd()*.12,w:(rnd()<.5?-1:1)*(1.7+rnd()*.7+(n-5)*.12),v:1.3+rnd()*1.1,p:rnd()*6.28}))}
// 어느 순간(t초) 풍선이 있는 자리
export const floatAt=(b,t)=>(t/=2,[b.x+b.ax*Math.sin(b.w*t+b.p),b.y+b.ay*Math.sin(b.v*t+b.p*2),b.z]);

const idx=(G,p)=>G.players.indexOf(p);
function setTurn(G,i){G.turn=i;G.wind=G.useWind?+((Math.random()<.5?-1:1)*(.5+Math.random()*2.5)).toFixed(1):0}
function tops(G){const a=liveOf(G),m=Math.max(...a.map(p=>sum(p.shots)));return a.filter(p=>sum(p.shots)===m).map(p=>idx(G,p))}
function finish(G,win){for(const p of G.players)if(p.away)p.off=false;G.phase='result';G.win=win;G.so=null;G.pend=null}
function refill(G){G.seed=1+Math.floor(Math.random()*1e6);G.popped=[];stock(G)}
const stock=G=>{G.hp=G.rule==='prize'?shelf(G.seed).map(p=>PRIZES[p.k].hp):[]};
function start(G){G.players=liveOf(G);G.players.forEach(p=>Object.assign(p,{away:false,shots:[],so:[],loot:[],bonus:0,sp:0,done:false}));
  G.setMode=!!G.sets&&G.players.length===2&&!timed(G)&&!rush(G);G.ends=0;G.so=G.pend=G.last=null;G.win=[];G.note='';refill(G);G.phase='play';G.round++;G.turn=0;G.sg=G.rc=G.tr=G.om=null;
  if(PAIR[G.rule]&&G.players.length>2)return startTour(G);
  G.om=G.rule==='omok'?{m:[],line:null,first:(G.round+1)%2}:null;if(G.om)return omTurn(G);if(rush(G))return setTurn(G,0);advance(G)}
// ---------- 토너먼트 ----------
// tr.m: 경기 0과 1은 준결승, 2는 결승. p는 겨루는 두 자리, w는 이긴 자리, s는 두 자리의 점수, ff는 상대가 나가서 이긴 경기
// 자리 번호가 사람 수와 같으면 컴퓨터다. 컴퓨터는 늘 둘째 칸에 둔다. 심판은 방장이 있으면 방장, 아니면 앞사람의 폰이다
export const isBot=(G,i)=>i>=G.players.length;
export const judgeOf=(G,m)=>m.p.find(i=>G.players[i]?.owner==='host')??m.p[0];
function match(G,k,p,n=0){if(isBot(G,p[0]))p=[p[1],p[0]];const id=G.round*1000+k*100+n*2+(Math.random()<.5?1:0);return{id,k,p,n,w:null,s:null,ff:false,om:G.rule==='omok'?{m:[],line:null,first:id%2}:null}}
function startTour(G){const a=[0,1,2,3];for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}G.tr={out:[],m:[match(G,0,a.slice(0,2)),match(G,1,a.slice(2))]};G.wind=0}
// 비기면 처음부터 한 판 더
const rematch=(G,m)=>{G.tr.m[m.k]=match(G,m.k,m.p,m.n+1)};
// 나간 사람의 경기를 정리하고, 준결승이 모두 끝나면 결승을 만든다
function settle(G){const T=G.tr,dead=i=>!isBot(G,i)&&(G.players[i].off||T.out.includes(i));
  for(let go=true;go;){go=false;for(const m of T.m)if(m.w==null&&m.p.some(dead)){m.w=dead(m.p[0])?m.p[1]:m.p[0];m.ff=true}
    if(T.m.length<3&&T.m.every(m=>m.w!=null)){T.m.push(match(G,2,T.m.map(m=>m.w)));go=true}}
  if(T.m[2]?.w!=null)finish(G,[T.m[2].w])}
// 오목: 앞의 두 사람이 두고 나머지는 구경한다. 판마다 먼저 두는 사람이 바뀐다
const omTurn=G=>{G.turn=(G.om.first+G.om.m.length)%2;G.wind=0};
function endOf(G){G.ends++;G.phase='break';G.note='';const a=liveOf(G);
  if(G.setMode){const s=a.map(p=>sum(p.shots.slice(-SHOTS)));
    if(s[0]===s[1]){a.forEach(p=>p.sp++);G.note=`${G.ends}세트는 비겼습니다.`}else{const w=a[s[0]>s[1]?0:1];w.sp+=2;G.note=`${G.ends}세트는 ${w.name} 승.`}
    const w=a.find(p=>p.sp>=SET_WIN);if(w)return finish(G,[idx(G,w)]);
    if(G.ends>=SET_ENDS){G.pend=a.map(p=>idx(G,p));G.note='동점입니다. 한 발로 승부합니다.'}return}
  if(G.ends>=ENDS){const t=tops(G);if(t.length>1){G.pend=t;G.note='동점입니다. 한 발로 승부합니다.'}else finish(G,t)}}
function advance(G){if(G.tr)return settle(G);if(G.rule==='siege'||RC[G.rule])return;if(G.rule==='omok'){const p=G.players;if(p.length<2||p[0].off||p[1].off)finish(G,p[0]&&!p[0].off?[0]:p[1]&&!p[1].off?[1]:[]);return}const a=liveOf(G),P=G.players;if(!a.length)return;
  if(rush(G)&&G.ffa){if(a.every(p=>p.done)||G.popped.length>=balloons(G.seed).length)finish(G,tops(G));else if(a.length<2)finish(G,[idx(G,a[0])]);return} // 바람은 한 판 내내 같다
  if(G.setMode&&a.length<2)return finish(G,[idx(G,a[0])]);
  if(timed(G)){const c=P[G.turn];if(c&&!c.off&&!c.done)return setTurn(G,G.turn);const n=a.find(p=>!p.done);if(!n)return finish(G,tops(G));stock(G);G.popped=[];return setTurn(G,idx(G,n))} // 다음 사람도 똑같은 선반에서 시작한다
  if(G.so){const w=G.so.who.filter(i=>!P[i].off);if(w.length<2)return finish(G,w.length?w:tops(G));
    const l=w.find(i=>P[i].so.length<G.so.n);if(l!=null)return setTurn(G,l);
    // 점수가 높은 쪽, 점수가 같으면 가운데에 더 가까운 쪽
    const key=i=>{const s=P[i].so[G.so.n-1];return s.n*100-s.d},m=Math.max(...w.map(key)),t=w.filter(i=>m-key(i)<1e-6);
    if(t.length===1)return finish(G,t);G.so={who:t,n:G.so.n+1};return setTurn(G,t[0])}
  const n=a.map(p=>p.shots.length),m=Math.min(...n);
  if(m===Math.max(...n)&&m===(G.ends+1)*SHOTS)return endOf(G);
  setTurn(G,idx(G,a.find(p=>p.shots.length===m)))}

function drop(G,me,tryStart){me.off=true;me.ready=false;if(G.phase==='lobby'){G.players=liveOf(G);tryStart()}else if(G.phase==='play')advance(G);
  else if(G.phase==='break'){if(G.pend)G.pend=G.pend.filter(i=>!G.players[i].off);if(G.setMode||G.pend&&G.pend.length<2||liveOf(G).length<2)finish(G,G.pend?.length?G.pend:tops(G))}return{}}
// 돌려주는 값: {reply}=그 사람에게만 답, {relay:true}=다른 폰에 그대로 전달, {}=판이 바뀜, null=무시
export function reduce(G,from,m,{multi=false,host='me'}={}){
  G.ffa=multi&&rush(G);
  const me=G.players.find(p=>p.owner===from),cur=multi&&rush(G)&&me&&!me.off?me:G.players[G.turn],myTurn=G.phase==='play'&&cur&&cur.owner===from;
  const tryStart=()=>{const a=liveOf(G);if(G.phase==='lobby'&&a.length&&a.every(p=>p.ready)&&(!multi&&G.rule!=='omok'||a.length>1))start(G)};
  if(m.t==='join'){
    if(me){me.off=false;return{}}
    if(G.phase!=='lobby'&&G.phase!=='result')return{reply:{t:'no',why:'이미 시작한 방입니다. 이번 판이 끝나면 들어오세요.'}};
    if(liveOf(G).length>=MAXP)return{reply:{t:'no',why:`한 방에 ${MAXP}명까지 할 수 있습니다.`}};
    G.phase='lobby';G.players=liveOf(G);addPlayer(G,from,m.name);G.players.forEach((p,i)=>{if(!p.named)p.name=`${i+1}번`});return{}}
  if(!me)return null;
  switch(m.t){
    case'ready':G.players.filter(p=>p.owner===from).forEach(p=>p.ready=!!m.v);if(!m.v&&G.phase==='result')G.phase='lobby';tryStart();return{};
    case'opt':if(from!==host||G.phase!=='lobby'&&G.phase!=='result')return null;
      if(m.size==='big'||m.size==='small')G.size=m.size;if(KINDS[m.rule]&&G.phase==='lobby'){G.rule=m.rule;G.ffa=multi&&rush(G)}if('map'in m&&G.phase==='lobby')G.map=m.map===1?1:0;if('d'in m&&G.phase==='lobby')G.dist=clamp(Math.round(num(m.d)),0,70);if('lv'in m)G.lv=clamp(Math.round(num(m.lv)),0,2);if('wind'in m)G.useWind=!!m.wind;if('sets'in m)G.sets=!!m.sets;return{};
    case'put':if(G.tr){const k=G.players.indexOf(me),q=G.phase==='play'&&G.tr.m.find(x=>x.w==null&&x.p.includes(k)),o=q&&q.om;if(!o||!Number.isInteger(m.i)||m.i<0||m.i>=CELLS)return null;
        const c=o.m.length%2+1,s=q.p[(o.first+o.m.length)%2];if(m.cpu?!isBot(G,s)||m.id!==q.id:s!==k)return null;const b=boardOf(o.m);if(b[m.i]||banned(b,m.i,c))return null;
        o.m.push(m.i);b[m.i]=c;o.line=lineAt(b,m.i);if(o.line){q.w=s;settle(G)}else if(o.m.length>=CELLS)rematch(G,q);return{}}
      {if(!myTurn||G.rule!=='omok'||!Number.isInteger(m.i)||m.i<0||m.i>=CELLS)return null;const o=G.om,b=boardOf(o.m),c=o.m.length%2+1;if(b[m.i]||banned(b,m.i,c))return null;
      o.m.push(m.i);b[m.i]=c;o.line=lineAt(b,m.i);if(o.line)finish(G,[G.turn]);else if(o.m.length>=CELLS)finish(G,[]);else omTurn(G);return{}}
    case'undo':{if(multi||G.rule!=='omok'||G.phase!=='play')return null;const n=G.players.some(p=>p.owner==='cpu')?2:1;if(!myTurn||G.om.m.length<n)return null;G.om.m.splice(-n);omTurn(G);return{}}
    case'shot':case'aim':return myTurn?{relay:true}:null;
    case'land':{if(!myTurn||cur.done||cleared(G))return null;
      let n=clamp(Math.round(num(m.n)),0,10),p=m.p?{x:num(m.p.x),y:num(m.p.y)}:null,b=null,got=null,hit=false;
      if(G.rule==='balloon'){const list=balloons(G.seed);b=Number.isInteger(m.b)&&list[m.b]&&!G.popped.includes(m.b)?m.b:null;n=b==null?0:list[b].n;p=null;
        if(b!=null)G.popped.push(b)}
      if(G.rule==='prize'){n=0;p=null;const i=m.b;if(Number.isInteger(i)&&G.hp[i]>0){hit=true;G.hp[i]-=m.f===2?2:1;if(G.hp[i]<=0){got=shelf(G.seed)[i].k;n=PRIZES[got].pts;cur.loot.push(got)}}}
      const s={n,x:!!m.x&&n===10,p,d:p?Math.hypot(p.x,p.y):9};G.last={i:idx(G,cur),id:(G.last?.id||0)+1,got,hit,...s};
      (G.so?cur.so:cur.shots).push(s);if(rush(G)&&(cur.shots.length>=ARROWS||G.popped.length>=balloons(G.seed).length))cur.done=true;if(G.rule==='prize'&&cur.shots.length>=CORKS&&!cleared(G))cur.done=true;
      // 다 떨어뜨리면 남은 시간 1초에 1점. 차례는 그 폰이 timeup을 보내면 넘어간다
      if(cleared(G)){cur.bonus=clamp(Math.ceil(num(m.tl)),0,TIME);cur.shots.push({n:cur.bonus,x:false,p:null,d:9})}advance(G);return{}}
    case'timeup':if(G.ffa&&G.phase==='play'){if(from!==host)return null;finish(G,tops(G));return{}}if(!myTurn||!timed(G))return null;cur.done=true;advance(G);return{};
    case'next':if(G.phase!=='break')return null;if(G.pend){G.so={who:G.pend,n:1};G.pend=null}G.note='';refill(G);G.phase='play';G.round++;advance(G);return{};
    case'over':{if(from!==host||G.rule!=='siege'||G.phase!=='play')return null; // 적 막기가 끝남(방장만 알린다)
      const a=Array.isArray(m.p)?m.p:[];G.sg={win:!!m.win,quit:!!m.quit,wave:clamp(num(m.wave),0,99),life:clamp(num(m.life),0,99),coins:clamp(num(m.coins),0,999),p:G.players.map((_,i)=>[0,1,2].map(k=>num(a[i]?.[k])))};finish(G,[]);return{}}
    case'fin':{if(from!==host||!RC[G.rule]||G.tr||G.phase!=='play'||!Array.isArray(m.r))return null; // 말 경주나 대포 싸움이 끝남(방장만 알린다): [번호, 시간이나 점수, 쓰러뜨린 수] 순위대로
      G.rc=m.r.slice(0,4).map(a=>[clamp(num(a?.[0]),0,3),num(a?.[1]),num(a?.[2])]);finish(G,G.rc.length?[G.rc[0][0]]:[]);return{}}
    case'mfin':{const q=G.phase==='play'&&G.tr?.m.find(x=>x.id===m.id&&x.w==null);if(!q||q.om||G.players[judgeOf(G,q)]!==me||!Array.isArray(m.r))return null; // 토너먼트 한 경기가 끝남(그 경기의 심판 폰이 알린다)
      const s=[0,1].map(i=>{const a=m.r.find(x=>Array.isArray(x)&&x[0]===i);return[clamp(num(a?.[1]),0,999),clamp(num(a?.[2]),0,999)]});if(s[0][0]===s[1][0])rematch(G,q);else{q.s=s;q.w=q.p[s[0][0]>s[1][0]?0:1];settle(G)}return{}}
    case'quit':if(!G.tr&&(G.phase==='play'||G.phase==='break')&&G.rule!=='siege'&&!RC[G.rule]&&!me.off){me.away=true;return drop(G,me,tryStart)} // 방에는 남아 있고 이번 판만 빠진다
      if(!G.tr||G.phase!=='play')return null;G.tr.out.push(G.players.indexOf(me));settle(G);return{}; // 경기 중에 첫 화면으로 나감
    case'again':if(G.phase!=='result')return null;start(G);return{};
    case'leave':me.away=false;return drop(G,me,tryStart);
  }return null}
