'use strict';
/* 규칙만 담은 파일. 화면은 io를 통해서만 만난다. */
const rnd=n=>Math.floor(Math.random()*n);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const sum=a=>a.reduce((x,y)=>x+y,0);

/* 낸 돈으로 본판과 곁판을 나눈다. ps: [{put,fold}] */
function makePots(ps){
  const lv=[...new Set(ps.filter(p=>!p.fold&&p.put>0).map(p=>p.put))].sort((a,b)=>a-b);
  const pots=[];let prev=0;
  for(const l of lv){
    const amt=sum(ps.map(p=>Math.max(0,Math.min(p.put,l)-prev)));
    const who=ps.map((p,i)=>i).filter(i=>!ps[i].fold&&ps[i].put>=l);
    const last=pots[pots.length-1];
    if(last&&last.who.length===who.length)last.amt+=amt;else pots.push({amt,who});
    prev=l;
  }
  const over=sum(ps.map(p=>Math.max(0,p.put-prev)));
  if(over&&pots.length)pots[pots.length-1].amt+=over;
  return pots;
}
/* 이긴 사람들에게 나눠 준다. 남는 잔돈은 앞자리부터. */
function payPots(ps,pickWinners){
  const won=ps.map(()=>0);
  for(const pot of makePots(ps)){
    const w=pot.who.length===1?pot.who:pickWinners(pot.who);
    const each=Math.floor(pot.amt/w.length);let rest=pot.amt-each*w.length;
    for(const i of w){won[i]+=each;if(rest>0){won[i]++;rest--}}
  }
  won.forEach((v,i)=>ps[i].stack+=v);
  return won;
}

/* ───────── 포커(텍사스 홀덤) ───────── */
const PK_NAMES=['하이카드','원페어','투페어','트리플','스트레이트','플러시','풀하우스','포카드','스트레이트 플러시','로열 플러시'];
const RANK_TXT={11:'J',12:'Q',13:'K',14:'A'};
const rk=r=>RANK_TXT[r]||String(r);
/* 카드 = {r:2~14, s:0~3}. 5~7장에서 가장 좋은 다섯 장을 숫자 하나로 */
function straightTop(mask){
  if(mask&(1<<14))mask|=2;
  for(let t=14;t>=5;t--){const m=31<<(t-4);if((mask&m)===m)return t}
  return 0;
}
function evalPoker(cs){
  const cnt=new Array(15).fill(0),sc=[0,0,0,0],sm=[0,0,0,0];let mask=0;
  for(const c of cs){cnt[c.r]++;sc[c.s]++;sm[c.s]|=1<<c.r;mask|=1<<c.r}
  const V=(cat,...k)=>{let v=cat;for(let i=0;i<5;i++)v=v*15+(k[i]||0);return v};
  const f=sc.findIndex(n=>n>=5);
  if(f>=0){const t=straightTop(sm[f]);if(t)return V(t===14?9:8,t)}
  const by={4:[],3:[],2:[],1:[]};
  for(let r=14;r>=2;r--)if(cnt[r])by[cnt[r]].push(r);
  const kick=(ex,n)=>{const o=[];for(let r=14;r>=2&&o.length<n;r--)if(cnt[r]&&!ex.includes(r))o.push(r);return o};
  if(by[4].length)return V(7,by[4][0],...kick([by[4][0]],1));
  if(by[3].length&&(by[3].length>1||by[2].length))return V(6,by[3][0],Math.max(by[3][1]||0,by[2][0]||0));
  if(f>=0){const o=[];for(let r=14;r>=2&&o.length<5;r--)if(sm[f]&(1<<r))o.push(r);return V(5,...o)}
  const st=straightTop(mask);if(st)return V(4,st);
  if(by[3].length)return V(3,by[3][0],...kick([by[3][0]],2));
  if(by[2].length>1)return V(2,by[2][0],by[2][1],...kick(by[2].slice(0,2),1));
  if(by[2].length)return V(1,by[2][0],...kick([by[2][0]],3));
  return V(0,...kick([],5));
}
const pkCat=v=>Math.floor(v/759375);
function pkName(v){
  const c=pkCat(v),a=Math.floor(v/50625)%15,b=Math.floor(v/3375)%15;
  if(c===0)return rk(a)+' 하이';
  if(c===1)return rk(a)+' 원페어';
  if(c===2)return rk(a)+'·'+rk(b)+' 투페어';
  if(c===3)return rk(a)+' 트리플';
  return PK_NAMES[c];
}
/* 족보를 이루는 카드 고르기(반짝임용) */
function pkBest(cs){
  const v=evalPoker(cs);if(cs.length<=5)return cs.slice();
  for(let i=0;i<cs.length;i++){const o=cs.filter((_,k)=>k!==i);if(evalPoker(o)===v)return pkBest(o)}
  return cs.slice(0,5);
}
const pkDeck=()=>{const d=[];for(let s=0;s<4;s++)for(let r=2;r<=14;r++)d.push({id:'c'+s+'_'+r,r,s});return d};
function pkEquity(hole,board,opp,n){
  const used=new Set([...hole,...board].map(c=>c.id)),d=pkDeck().filter(c=>!used.has(c.id));
  let w=0;const need=5-board.length,take=need+opp*2;
  for(let k=0;k<n;k++){
    for(let i=0;i<take;i++){const j=i+rnd(d.length-i);[d[i],d[j]]=[d[j],d[i]]}
    const b=board.concat(d.slice(0,need)),me=evalPoker(hole.concat(b));let tie=1,ok=true;
    for(let o=0;o<opp&&ok;o++){const v=evalPoker([d[need+o*2],d[need+o*2+1],...b]);if(v>me)ok=false;else if(v===me)tie++}
    if(ok)w+=1/tie;
  }
  return w/n;
}

/* 한 바퀴 베팅. 포커와 섯다가 함께 쓴다. */
async function betRound(g,first,io,legal,maxRaise){
  const n=g.ps.length,acted=new Array(n).fill(false);let i=first,raises=0;
  const live=()=>g.ps.filter(p=>!p.fold);
  for(let guard=0;guard<300;guard++){
    if(live().length<2)return;
    const p=g.ps[i];
    if(!p.fold&&p.stack>0&&(!acted[i]||p.bet<g.cur)){
      const need=g.cur-p.bet;
      const others=g.ps.some((q,k)=>k!==i&&!q.fold&&q.stack>0);
      if(need<=0&&!others)return;
      const L=legal(i,need,raises<maxRaise&&others);
      const a=await io.act(i,L);
      let kind=a.kind;
      if(kind==='fold'&&need<=0)kind='call';
      if(kind==='raise'&&!L.raise)kind='call';
      let added=0,label=a.label||'';
      const pay=v=>{v=Math.min(v,p.stack);p.stack-=v;p.bet+=v;p.put+=v;added+=v};
      if(kind==='fold'){p.fold=true;label='다이'}
      else if(kind==='call'){pay(need);label=need<=0?'체크':p.stack===0?'올인':'콜'}
      else{
        const to=Math.max(L.min,Math.min(L.max,Math.round(a.to)));
        const inc=to-g.cur;pay(to-p.bet);
        if(inc>=g.minRaise)g.minRaise=inc;
        if(p.bet>g.cur){g.cur=p.bet;raises++;for(let k=0;k<n;k++)acted[k]=false}
        label=p.stack===0?'올인':label||'레이즈';
      }
      acted[i]=true;
      await io.acted(i,{kind,label,added});
    }
    i=(i+1)%n;
    if(g.ps.every((q,k)=>q.fold||q.stack===0||(acted[k]&&q.bet>=g.cur)))return;
  }
  throw Error('베팅이 끝나지 않음');
}
/* 아무도 받지 않은 돈은 돌려준다 */
function refund(ps){
  const s=ps.map(p=>p.put).sort((a,b)=>b-a),i=ps.findIndex(p=>p.put===s[0]);
  if(s[0]>s[1]){const d=s[0]-s[1];ps[i].put-=d;ps[i].stack+=d;ps[i].bet=Math.max(0,ps[i].bet-d);return{i,d}}
  return null;
}

async function playPoker(g,io){ // g: {ps:[{name,stack,loose}], dealer, sb, bb}
  const n=g.ps.length,d=g.deck||shuffle(pkDeck());g.deck=d;g.board=[];g.stage=0;g.street='프리플랍';
  for(const p of g.ps){p.hole=[];p.put=0;p.bet=0;p.fold=p.stack<=0;p.out=p.fold}
  const next=i=>{do i=(i+1)%n;while(g.ps[i].out);return i};
  const alive=g.ps.filter(p=>!p.out).length;
  if(g.ps[g.dealer].out)g.dealer=next(g.dealer);
  const sb=alive===2?g.dealer:next(g.dealer),bb=next(sb);
  const blind=(i,v)=>{const p=g.ps[i];v=Math.min(v,p.stack);p.stack-=v;p.bet=v;p.put=v};
  blind(sb,g.sb);blind(bb,g.bb);g.cur=g.bb;g.minRaise=g.bb;
  await io.start(sb,bb);
  for(let k=0;k<2;k++){let i=sb;for(let c=0;c<alive;c++){g.ps[i].hole.push(d.pop());await io.deal(i);i=next(i)}}
  const legal=(i,need,can)=>{const p=g.ps[i],max=p.bet+p.stack,min=Math.min(max,g.cur+g.minRaise);
    return{need:Math.min(need,p.stack),raise:can&&max>g.cur,min,max,pot:sum(g.ps.map(q=>q.put))}};
  const live=()=>g.ps.filter(p=>!p.fold);
  let first=next(bb);
  for(let st=0;st<4;st++){
    g.stage=st;g.street=['프리플랍','플랍','턴','리버'][st];
    if(st){
      for(const p of g.ps)p.bet=0;
      g.cur=0;g.minRaise=g.bb;d.pop();
      for(let k=0;k<(st===1?3:1);k++)g.board.push(d.pop());
      await io.board(st);first=next(g.dealer);
    }
    const canAct=live().filter(p=>p.stack>0).length;
    if(canAct>1||(canAct===1&&live().some(p=>p.stack>0&&p.bet<g.cur)))await betRound(g,first,io,legal,4);
    if(live().length<2)break;
    await io.roundEnd(st);
  }
  const back=refund(g.ps);if(back)await io.refund(back);
  const show=live().length>1;
  const val=g.ps.map(p=>p.fold?-1:show?evalPoker(p.hole.concat(g.board)):1);
  const total=sum(g.ps.map(p=>p.put));
  const won=payPots(g.ps,who=>{const m=Math.max(...who.map(i=>val[i]));return who.filter(i=>val[i]===m)});
  const top=Math.max(...val),r={show,val,won,total,win:g.ps.map((_,i)=>i).filter(i=>val[i]===top)};
  await io.end(r);return r;
}
function pokerAI(g,i,L,sims){
  const p=g.ps[i],opp=g.ps.filter((q,k)=>k!==i&&!q.fold).length;
  const e=pkEquity(p.hole,g.board,opp,sims||160);
  const fair=1/(opp+1),odds=L.need/(L.pot+L.need||1),loose=p.loose||0,noise=(Math.random()-.5)*.08;
  const s=e+noise+loose*.04;
  const big=L.need/Math.max(1,p.stack+L.need);
  const size=f=>({kind:'raise',to:g.cur+Math.max(g.minRaise,Math.round((L.pot+L.need)*f/g.bb*2)*g.bb/2)});
  const strong=s>fair*1.9||s>.78;
  if(L.raise){
    if(strong&&Math.random()<.75){if(s>.88&&Math.random()<.18)return{kind:'raise',to:L.max};return size(.5+Math.random()*.4)}
    if(L.need===0&&s>fair*1.35&&Math.random()<.5)return size(.4+Math.random()*.25);
    if(L.need===0&&g.stage>0&&Math.random()<.07+loose*.06)return size(.5);
  }
  if(L.need<=0)return{kind:'call'};
  if(s>odds+.03+big*.14)return{kind:'call'};
  if(g.stage===0&&L.need<=g.bb&&s>fair*.8)return{kind:'call'};
  return{kind:'fold'};
}

/* ───────── 화투 ───────── */
const HW=[];
{const G=[1,3,8,11,12],Y=[2,4,5,6,7,8,9,10,12],T=[1,2,3,4,5,6,7,9,10,12];
 for(let m=1;m<=12;m++){
  const a=[];if(G.includes(m))a.push('gwang');if(Y.includes(m))a.push('yul');if(T.includes(m))a.push('tti');
  if(m===11||m===12)a.push('ssang');let k=1;while(a.length<4)a.push('pi'+k++);
  for(const t of a)HW.push({id:'h'+m+'_'+t,m,t:t.startsWith('pi')||t==='ssang'?'pi':t,v:t==='ssang'?2:t.startsWith('pi')?1:0});
 }}

/* ───────── 섯다 ───────── */
const SD_DECK=()=>HW.filter(c=>c.m<=10&&c.t!=='pi');
const SD_PAIR={'1,2':[19,'알리'],'1,4':[18,'독사'],'1,9':[17,'구삥'],'1,10':[16,'장삥'],'4,10':[15,'장사'],'4,6':[14,'세륙']};
function sdEval(a,b){
  if(a.m>b.m)[a,b]=[b,a];
  const g=a.t==='gwang'&&b.t==='gwang',k=a.m+','+b.m,kk=(a.m+b.m)%10;
  if(g&&k==='3,8')return{r:100,name:'삼팔광땡'};
  if(g&&(k==='1,3'||k==='1,8'))return{r:90,name:(k==='1,3'?'일삼':'일팔')+'광땡'};
  if(a.m===b.m)return{r:30+a.m,name:['','삥','이','삼','사','오','육','칠','팔','구','장'][a.m]+'땡'};
  if(k==='3,7'&&a.t==='gwang'&&b.t==='yul')return{r:0,name:'땡잡이',sp:'ddaeng'};
  if(k==='4,7'&&a.t==='yul'&&b.t==='yul')return{r:1,name:'암행어사',sp:'amhaeng'};
  if(k==='4,9')return a.t==='yul'&&b.t==='yul'?{r:3,name:'멍텅구리 구사',sp:'mgusa'}:{r:3,name:'구사',sp:'gusa'};
  if(SD_PAIR[k])return{r:SD_PAIR[k][0],name:SD_PAIR[k][1]};
  return{r:kk,name:kk===9?'갑오':kk===0?'망통':kk+'끗'};
}
function sdWinners(E,top){
  if(top===90){const a=E.filter(e=>e.sp==='amhaeng');if(a.length)return a.map(e=>e.i)}
  if(top>30&&top<40){const a=E.filter(e=>e.sp==='ddaeng');if(a.length)return a.map(e=>e.i)}
  return E.filter(e=>e.r===top).map(e=>e.i);
}
/* who: 남은 사람들. 다시 판이면 {again:true} */
function sdJudge(hands,who){
  const E=who.map(i=>({i,...sdEval(...hands[i])})),top=Math.max(...E.map(e=>e.r));
  if(E.some(e=>e.sp==='mgusa')&&top<40)return{again:true,why:'멍텅구리 구사'};
  if(E.some(e=>e.sp==='gusa')&&top<=19)return{again:true,why:'구사'};
  return{win:sdWinners(E,top),E};
}
async function playSeotda(g,io){ // g:{ps,dealer,ante}
  const n=g.ps.length;g.round=0;g.again=0;
  for(const p of g.ps){p.hole=[];p.put=0;p.bet=0;p.out=p.fold=p.stack<=0}
  const next=(i,k)=>{do i=(i+1)%n;while(g.ps[i][k]);return i};
  if(g.ps[g.dealer].out)g.dealer=next(g.dealer,'out');
  for(const p of g.ps)if(!p.out){const v=Math.min(g.ante,p.stack);p.stack-=v;p.put=v}
  await io.start();
  const live=()=>g.ps.filter(p=>!p.fold);
  const legal=(i,need,can)=>{const p=g.ps[i],pot=sum(g.ps.map(q=>q.put)),max=p.bet+p.stack;
    const half=g.cur+Math.max(g.ante,Math.ceil((pot+need)/2/100)*100);
    return{need:Math.min(need,p.stack),raise:can&&max>g.cur,min:Math.min(max,g.cur+g.ante),max,pot,half:Math.min(max,half),ddadang:g.cur>0?Math.min(max,g.cur*2):0}};
  const bet=async()=>{
    for(const p of g.ps)p.bet=0;g.cur=0;g.minRaise=g.ante;
    if(live().filter(p=>p.stack>0).length>1)await betRound(g,g.ps[g.dealer].fold?next(g.dealer,'fold'):g.dealer,io,legal,2);
    if(live().length>1)await io.roundEnd(g.round);
  };
  const dealOne=async()=>{let i=g.dealer;for(let c=0;c<n;c++){if(!g.ps[i].fold){g.ps[i].hole.push(g.deck.pop());await io.deal(i)}i=(i+1)%n}};
  let show=true;
  for(;;){
    g.deck=g.rig?g.rig():shuffle(SD_DECK());
    for(const p of g.ps)p.hole=[];
    g.round=0;await dealOne();
    if(!g.again)await bet();
    if(live().length>1){g.round=1;await dealOne();await bet()}
    if(live().length<2){show=false;break}
    const j=sdJudge(g.ps.map(p=>p.hole),g.ps.map((_,i)=>i).filter(i=>!g.ps[i].fold));
    if(!j.again||g.again>=5)break;
    g.again++;await io.again(j.why);
  }
  const back=refund(g.ps);if(back)await io.refund(back);
  const total=sum(g.ps.map(p=>p.put));
  const ev=g.ps.map(p=>p.hole.length===2?sdEval(...p.hole):null);
  const pick=who=>{const E=who.map(i=>({i,...ev[i]}));return sdWinners(E,Math.max(...E.map(e=>e.r)))};
  const won=payPots(g.ps,pick);
  const who=g.ps.map((_,i)=>i).filter(i=>!g.ps[i].fold);
  const r={show,won,total,ev,win:show?pick(who):who};
  await io.end(r);return r;
}
/* 내가 아는 카드만 빼고 무작위로 겨뤄 본 승률 */
function sdEquity(hole,opp,n){
  const d=SD_DECK().filter(c=>!hole.some(h=>h.id===c.id));let w=0;
  for(let k=0;k<n;k++){
    shuffle(d);let q=0;const H=[hole.length===2?hole:[hole[0],d[q++]]];
    for(let o=0;o<opp;o++)H.push([d[q++],d[q++]]);
    const j=sdJudge(H,H.map((_,i)=>i));
    if(j.again)w+=1/(opp+1);else if(j.win.includes(0))w+=1/j.win.length;
  }
  return w/n;
}
function seotdaAI(g,i,L){
  const p=g.ps[i],opp=g.ps.filter((q,k)=>k!==i&&!q.fold).length,e=sdEquity(p.hole,opp,220);
  const fair=1/(opp+1),odds=L.need/(L.pot+L.need||1),loose=p.loose||0,s=e+(Math.random()-.5)*.1+loose*.05,big=L.need/Math.max(1,p.stack+L.need);
  if(L.raise){
    if((s>fair*1.7||s>.8)&&Math.random()<.75)return{kind:'raise',to:L.half,label:'하프'};
    if(s>fair*1.3&&Math.random()<.4)return L.ddadang?{kind:'raise',to:L.ddadang,label:'따당'}:{kind:'raise',to:L.half,label:'하프'};
    if(L.need===0&&Math.random()<.08+loose*.06)return{kind:'raise',to:L.half,label:'하프'};
  }
  if(L.need<=0)return{kind:'call'};
  return s>odds+.02+big*.12?{kind:'call'}:{kind:'fold'};
}

/* ───────── 고스톱(맞고) ───────── */
function gsScore1(cs,gukPi){
  const gw=cs.filter(c=>c.t==='gwang'),yu=cs.filter(c=>c.t==='yul'&&!(gukPi&&c.m===9)),tt=cs.filter(c=>c.t==='tti');
  const pi=sum(cs.map(c=>c.v))+(gukPi&&cs.some(c=>c.id==='h9_yul')?2:0);
  const L=[],has=(a,ms)=>ms.every(m=>a.some(c=>c.m===m));
  let gp=0;
  if(gw.length===5)L.push(['오광',gp=15]);
  else if(gw.length===4)L.push(['사광',gp=4]);
  else if(gw.length===3)L.push(gw.some(c=>c.m===12)?['비삼광',gp=2]:['삼광',gp=3]);
  if(has(yu,[2,4,8]))L.push(['고도리',5]);
  if(yu.length>=5)L.push(['열끗 '+yu.length+'장',yu.length-4]);
  if(has(tt,[1,2,3]))L.push(['홍단',3]);
  if(has(tt,[6,9,10]))L.push(['청단',3]);
  if(has(tt,[4,5,7]))L.push(['초단',3]);
  if(tt.length>=5)L.push(['띠 '+tt.length+'장',tt.length-4]);
  if(pi>=10)L.push(['피 '+pi+'장',pi-9]);
  return{pt:sum(L.map(x=>x[1])),list:L,gw:gw.length,yu:yu.length,tt:tt.length,pi,gp,pp:Math.max(0,pi-9),gukPi:!!gukPi};
}
/* 국진은 열끗과 쌍피 중 점수가 큰 쪽으로 저절로 쓴다 */
function gsScore(cs){
  const a=gsScore1(cs,false);
  if(!cs.some(c=>c.id==='h9_yul'))return a;
  const b=gsScore1(cs,true);return b.pt>a.pt?b:a;
}
/* 둘이면 맞고(7점), 셋이면 고스톱(3점). pays: 자리마다 낼 점수 */
const gsNeed=g=>g.ps.length>2?3:7;
function gsFinal(g,w){
  const n=g.ps.length,W=g.ps[w],s=gsScore(W.got);
  let pt=s.pt,mul=1;const L=s.list.map(x=>x.slice()),M=[],pays=new Array(n).fill(0);
  if(W.go){pt+=W.go;L.push([W.go+'고',W.go])}
  const X=(name,k)=>{mul*=k;M.push([name,k])};
  if(W.go>=3)X(W.go+'고',2**(W.go-2));
  if(W.shake)X('흔들기·폭탄',2**W.shake);
  if(s.yu>=7)X('멍따',2);
  if(g.carry>1)X('나가리 이월',g.carry);
  let bak=-1;
  g.ps.forEach((O,i)=>{if(i===w)return;let k=1;
    if(s.pp>0&&gsScore1(O.got,true).pi<(n>2?6:8)){k*=2;M.push(['피박',2,i])}
    if(s.gp>0&&!O.got.some(c=>c.t==='gwang')){k*=2;M.push(['광박',2,i])}
    if(O.go>0){if(n===2){k*=2;M.push(['고박',2,i])}else if(bak<0||O.goAt>g.ps[bak].goAt)bak=i}
    pays[i]=pt*mul*k});
  if(bak>=0){pays[bak]=sum(pays);pays.forEach((_,i)=>{if(i!==bak)pays[i]=0});M.push(['독박',0,bak])}
  return{base:pt,mul,total:sum(pays),pays,list:L,muls:M};
}
async function gsPick(g,me,slots,io){
  const [a,b]=slots.map(s=>s.cards[0]);
  if(a.t===b.t&&a.v===b.v)return slots[0];
  return slots[await io.pick(me,slots)];
}
function gsOptions(g,i){
  const h=g.ps[i].hand,q={},F={};
  h.forEach(c=>q[c.m]=(q[c.m]||0)+1);
  g.floor.forEach(s=>F[s.cards[0].m]=(F[s.cards[0].m]||0)+s.cards.length);
  const three=Object.keys(q).filter(m=>q[m]===3).map(Number);
  return{bomb:three.filter(m=>F[m]===1),shake:three.filter(m=>!F[m]),flip:g.ps[i].bonus>0,F};
}
async function playGostop(g,io){ // g:{ps:[{},{}] 또는 셋,first,carry}
  const N=g.ps.length,need=gsNeed(g);
  for(let t=0;;t++){
    const d=g.rig&&t===0?g.rig():shuffle(HW.slice());
    g.deck=d;g.ps.forEach(p=>{p.hand=[];p.got=[];p.go=0;p.goPt=0;p.shake=0;p.bonus=0;p.ppuk=0;p.goAt=0});
    g.floor=[];
    for(let k=0;k<(N>2?7:10);k++)for(const p of g.ps)p.hand.push(d.pop());
    const f=[],by={};for(let k=0;k<(N>2?6:8);k++)f.push(d.pop());
    f.forEach(c=>(by[c.m]=by[c.m]||[]).push(c));
    if(Object.values(by).some(a=>a.length===4))continue;
    const seen=new Set();
    for(const c of f){if(by[c.m].length===3){if(!seen.has(c.m)){seen.add(c.m);g.floor.push({cards:by[c.m],own:-1})}}else g.floor.push({cards:[c],own:-1})}
    break;
  }
  g.turn=g.first;
  await io.start();
  const finish=async r=>{await io.end(r);return r};
  const flat=(win,name,b)=>({win,special:name,base:b,mul:g.carry,total:b*g.carry*(N-1),pays:g.ps.map((_,i)=>i===win?0:b*g.carry),list:[[name,b]],muls:g.carry>1?[['나가리 이월',g.carry]]:[]});
  for(let t=0;t<N;t++){const w=(g.first+t)%N;
    const q={};g.ps[w].hand.forEach(c=>q[c.m]=(q[c.m]||0)+1);
    if(Object.values(q).includes(4))return finish(flat(w,'총통',N>2?3:10));
  }
  const left=p=>p.hand.length+p.bonus;
  for(let guard=0;guard<60;guard++){
    const me=g.turn,p=g.ps[me],os=g.ps.map((_,k)=>g.ps[(me+k)%N]).slice(1);
    if(g.ps.every(q=>left(q)===0))break;
    const last=left(p)===1&&os.every(q=>left(q)===0);
    const mv=await io.move(me,gsOptions(g,me));
    let steal=0;const take=[],tags=[];
    const on=m=>g.floor.filter(s=>s.cards[0].m===m);
    const cnt=m=>sum(on(m).map(s=>s.cards.length));
    const grab=slots=>{for(const s of slots){take.push(...s.cards);g.floor.splice(g.floor.indexOf(s),1)}};
    const pile=s=>{if(s.cards.length===3&&s.own>=0){steal+=s.own===me?2:1;tags.push(s.own===me?'자뻑':'뻑 먹기')}};
    let card=null,n=0,chosen=null;
    if(mv.kind==='flip')p.bonus--;
    else if(mv.kind==='bomb'){
      const cs=p.hand.filter(c=>c.m===mv.m),s=on(mv.m);
      p.hand=p.hand.filter(c=>c.m!==mv.m);p.shake++;p.bonus+=2;
      await io.bomb(me,cs,s[0]);
      grab(s);take.push(...cs);steal++;tags.push('폭탄');
    }else{
      card=mv.card;n=cnt(card.m);
      if(mv.shake){p.shake++;await io.shake(me,p.hand.filter(c=>c.m===card.m))}
      p.hand.splice(p.hand.indexOf(card),1);
      const s=on(card.m);
      if(n===2)chosen=await gsPick(g,me,s,io);
      await io.play(me,card,chosen||s[0]||null);
    }
    const f=g.deck.pop();
    await io.flip(me,f,card&&f.m===card.m?null:on(f.m)[0]||null,card);
    if(card&&f.m===card.m){
      if(n===0){take.push(card,f);if(!last){steal++;tags.push('쪽')}}
      else if(n===1){const s=on(card.m)[0];s.cards.push(card,f);s.own=me;p.ppuk++;tags.push('뻑')}
      else{grab(on(card.m));take.push(card,f);if(!last){steal++;tags.push('따닥')}}
    }else{
      if(card){
        if(n===0)g.floor.push({cards:[card],own:-1});
        else{const s=n===2?chosen:on(card.m)[0];pile(s);grab([s]);take.push(card)}
      }
      const k=cnt(f.m);
      if(k===0)g.floor.push({cards:[f],own:-1});
      else{const s=k===2?await gsPick(g,me,on(f.m),io):on(f.m)[0];pile(s);grab([s]);take.push(f)}
    }
    p.got.push(...take);
    if(!g.floor.length&&take.length&&!last){steal++;tags.push('쓸')}
    const stolen=[];
    for(const o of os)for(let k=0;k<steal;k++){
      const c=o.got.filter(c=>c.v>0).sort((a,b)=>a.v-b.v)[0];if(!c)break;
      o.got.splice(o.got.indexOf(c),1);p.got.push(c);stolen.push(c);
    }
    await io.settle(me,{take,stolen,tags});
    if(p.ppuk===3)return finish(flat(me,'세 번 뻑',need));
    const sc=gsScore(p.got);
    if(sc.pt>=need&&sc.pt>p.goPt){
      const go=left(p)>0&&await io.go(me,sc,gsFinal(g,me));
      if(!go)return finish({win:me,...gsFinal(g,me)});
      p.go++;p.goPt=sc.pt;p.goAt=guard+1;await io.went(me,p.go);
    }
    g.turn=(me+1)%N;
  }
  return finish({win:-1});
}
/* 카드 한 장의 값어치: 내가 모으는 것과 상대가 노리는 것을 함께 본다 */
const GS_SETS=[['gwang',[1,3,8,11,12],3],['yul',[2,4,8],5],['tti',[1,2,3],3],['tti',[6,9,10],3],['tti',[4,5,7],3]];
function gsValue(c,mine,his){ // his: 상대마다 먹은 패
  let v=c.t==='gwang'?5:c.t==='yul'?2:c.t==='tti'?2.2:c.v===2?4:1.7;
  if(c.id==='h9_yul')v=4;
  for(const [t,ms,pt] of GS_SETS)if(c.t===t&&ms.includes(c.m)){
    const a=mine.filter(x=>x.t===t&&ms.includes(x.m)).length,b=Math.max(...his.map(h=>h.filter(x=>x.t===t&&ms.includes(x.m)).length));
    if(t==='gwang'||!b)v+=a*pt*.55;
    if(t==='gwang'||!a)v+=b*pt*.5;
  }
  return v;
}
function gostopAI(g,i,o){
  const p=g.ps[i],his=g.ps.filter(q=>q!==p).map(q=>q.got),V=c=>gsValue(c,p.got,his);
  if(o.bomb.length)return{kind:'bomb',m:o.bomb[0]};
  const seen=m=>[...p.hand,...p.got,...his.flat()].filter(c=>c.m===m).length+(o.F[m]||0);
  let best=null;
  for(const c of p.hand){
    const s=g.floor.filter(x=>x.cards[0].m===c.m),n=o.F[c.m]||0;let v;
    if(n===0){v=-V(c)*.5-(4-seen(c.m))*.9;if(seen(c.m)===4)v+=1.2;if(o.shake.includes(c.m))v+=3}
    else if(n===3)v=V(c)+sum(s[0].cards.map(V))+3;
    else{v=V(c)+Math.max(...s.map(x=>V(x.cards[0])));if(n===1&&seen(c.m)<4)v-=.5}
    v+=Math.random()*.6;
    if(!best||v>best.v)best={v,c};
  }
  if(o.flip&&(!best||best.v<0))return{kind:'flip'};
  return{kind:'card',card:best.c,shake:o.shake.includes(best.c.m)};
}
const gostopPickAI=(g,i,s)=>{const V=k=>gsValue(s[k].cards[0],g.ps[i].got,g.ps.filter((_,q)=>q!==i).map(q=>q.got));return V(0)>=V(1)?0:1};
function gostopGoAI(g,i){
  const p=g.ps[i],left=p.hand.length+p.bonus,three=g.ps.length>2;let risk=left<3?.25:0;
  for(const e of g.ps)if(e!==p){const es=gsScore(e.got);
    risk+=es.pt*(three?.2:.13)+(e.go?.4:0)+(es.pi>=8?.12:0);
    for(const [t,ms] of GS_SETS){const a=e.got.filter(x=>x.t===t&&ms.includes(x.m)).length;if(a===2&&!g.ps.some(q=>q!==e&&q.got.some(x=>x.t===t&&ms.includes(x.m))))risk+=.18}}
  return left>=2&&risk<.42+Math.random()*.12;
}
