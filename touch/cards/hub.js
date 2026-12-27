'use strict';
/* 판을 돌리는 쪽. 혼자면 내 폰, 여럿이면 방장 폰에서만 돈다.
   규칙(engine)이 부르는 일을 사람마다 자기 자리가 0번이 되게 돌려서 보낸다. 남의 패는 번호표(k)만 보낸다. */
const START=100000;
const BOTS=[{name:'두루미',av:0,loose:0},{name:'멧돼지',av:1,loose:2.4},{name:'사슴',av:2,loose:1.1}];
const PT=500;                       // 고스톱 1점
const isCard=x=>x&&typeof x==='object'&&typeof x.id==='string'&&(x.id[0]==='h'||x.id[0]==='c');
const num=v=>typeof v==='number'&&isFinite(v)?v:0;

/* H: {kind, solo, fill(), people():[{id,me,name,av,stack,away,wait}], send(p,m), local(m), skip()} */
function makeHub(H){
  const bots=BOTS.map(b=>({...b,bot:true,stack:START})),waits=new Map();
  let alive=true,n=0,K=new Map(),G=null,act=[],all=[],open=false,dealerP=null,firstP=null,carry=1,rest=-1;
  const gate=()=>alive?undefined:new Promise(()=>{});
  const nap=async ms=>{await new Promise(r=>setTimeout(r,ms*speed));await gate()};
  const key=c=>{let k=K.get(c.id);if(!k){do k=1+rnd(2e9);while([...K.values()].includes(k));K.set(c.id,k)}return k};
  const pack=x=>isCard(x)?{...x,k:key(x)}:Array.isArray(x)?x.map(pack):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([a,b])=>[a,pack(b)])):x;
  const here=p=>!p.bot&&!p.away&&!p.wait;

  function view(p){
    const N=act.length,i=act.indexOf(p),v=Math.max(0,i),spec=i<0,at=j=>(j+v)%N,to=j=>j<0?j:(j-v+N)%N;
    const hide=(cs,see)=>cs.map((c,k)=>see===true||k<see?pack(c):{k:key(c)});
    const base={kind:H.kind,n:N,spec,solo:!!H.solo,me:p.stack};
    const ps=act.map((_,j)=>{const a=act[at(j)],q=G.ps[at(j)],o={name:a.name,av:a.av},mine=!spec&&j===0;
      if(H.kind==='gostop')return{...o,hand:hide(q.hand,mine||open===at(j)),got:pack(q.got),go:q.go,shake:q.shake,bonus:q.bonus};
      return{...o,stack:q.stack,put:q.put,bet:q.bet,fold:q.fold,made:!!q.made,hole:hide(q.hole,mine||open===true&&!q.fold||(G.laid&&q.made?3:0))}});
    if(H.kind==='gostop')return{...base,ps,deck:hide(G.deck,false),floor:G.floor.map(s=>({cards:pack(s.cards)})),first:to(G.first),carry:G.carry};
    return{...base,me:spec?p.stack:G.ps[i].stack,ps,laid:!!G.laid,dealer:to(G.dealer),board:pack(G.board||[]),cur:G.cur||0,minRaise:G.minRaise||0,stage:G.stage||0,bb:G.bb||0,fast:act.every((a,j)=>!here(a)||G.ps[j].fold)};
  }
  /* 부르는 일에 든 자리 번호를 보는 사람 기준으로 돌린다 */
  function args(ev,a,p){
    const N=act.length,v=Math.max(0,act.indexOf(p)),to=j=>j<0?j:(j-v+N)%N,rot=x=>x.map((_,j)=>x[(j+v)%N]);
    if(ev==='end'){const r=pack(a[0]);r.win=Array.isArray(r.win)?r.win.map(to):to(r.win);
      for(const k of['won','val','ev','pays','paid'])if(r[k])r[k]=rot(r[k]);
      if(r.ev)r.ev=r.ev.map((e,j)=>r.show&&!G.ps[(j+v)%N].fold?e:null);
      if(r.muls)r.muls=r.muls.map(m=>m.length>2?[m[0],m[1],to(m[2])]:m);return[r]}
    if(['start','board','roundEnd','again','note','make','laid'].includes(ev))return pack(a);
    if(ev==='refund')return[];
    return[to(a[0]),...pack(a.slice(1))];
  }
  function cast(ev,a=[],ask=null){ // ask: 대답할 사람들
    const id=++n;let mine=null;
    for(const p of all){if(!here(p))continue;const q=!!ask&&ask.includes(p),m={n:id,ev,ask:q,a:q||!['act','move','pick','go'].includes(ev)?args(ev,a,p):args(ev,[a[0]],p),g:view(p)};
      if(p.me)mine=m;else H.send(p,{t:'ev',...m})}
    return{id,local:mine?H.local(mine):Promise.resolve()};
  }
  const tell=(ev,...a)=>cast(ev,a).local.then(gate);
  const answer=(p,id)=>new Promise(r=>waits.set(id+p.id,{p,r}));
  /* 한 사람에게 묻는다. 컴퓨터이거나 나간 사람이면 ai가 대신 고른다 */
  async function ask(ev,i,a,ok,ai,slow){
    const p=act[i];let v;
    if(here(p)){const c=cast(ev,[i,...a],[p]);v=ok(await(p.me?c.local:answer(p,c.id)));await gate()}
    else{cast(ev,[i]);const t=performance.now();v=ai();await nap(Math.max(0,slow-(performance.now()-t)))}
    return v==null?ai():v;
  }
  const LABEL=['레이즈','베팅','따당','하프','올인'];
  const betIo={
    start:()=>{K=new Map();open=false;all.forEach(p=>p.wait=false);return tell('start')},
    deal:i=>tell('deal',i),board:s=>tell('board',s),
    act:(i,L)=>ask('act',i,[L],v=>v&&['fold','call','raise'].includes(v.kind)?{kind:v.kind,to:num(v.to),label:LABEL.includes(v.label)?v.label:''}:null,()=>(H.kind==='poker'?pokerAI:doriAI)(G,i,L),480+rnd(520)),
    /* 짓기는 모두 한꺼번에 한다 */
    async make(){
      const who=act.filter((p,i)=>here(p)&&!G.ps[i].out&&dzWays(G.ps[i].hole).length),c=cast('make',[],who),t=nap(900);
      const v=await Promise.all(act.map(p=>who.includes(p)?p.me?c.local:answer(p,c.id):null));await t;await gate();return v;
    },
    laid:()=>tell('laid'),
    acted:(i,a)=>tell('acted',i,a),roundEnd:()=>tell('roundEnd'),refund:()=>tell('refund'),
    async again(why){open=true;await tell('again',why);open=false;K=new Map()},
    end:r=>{open=r.show;return finish(r)},
  };
  const gsIo={
    start:()=>{K=new Map();open=false;HW.forEach(key);all.forEach(p=>p.wait=false);return tell('start')},
    move:(i,o)=>ask('move',i,[{bomb:o.bomb,shake:o.shake}],v=>{if(!v)return null;
      if(v.kind==='flip')return o.flip?{kind:'flip'}:null;if(v.kind==='bomb')return o.bomb.includes(v.m)?{kind:'bomb',m:v.m}:null;
      const c=G.ps[i].hand.find(c=>c.id===v.id);return c?{kind:'card',card:c,shake:o.shake.includes(c.m)}:null},()=>gostopAI(G,i,o),520+rnd(420)),
    pick:(i,s)=>ask('pick',i,[s.map(x=>({cards:x.cards}))],v=>v===0||v===1?v:null,()=>gostopPickAI(G,i,s),200),
    shake:(i,cs)=>tell('shake',i,cs),bomb:(i,cs)=>tell('bomb',i,cs),play:(i,c)=>tell('play',i,c),flip:(i,f,_,c)=>tell('flip',i,f,c&&{m:c.m}),
    settle:(i,x)=>tell('settle',i,x),
    go:(i,_,f)=>ask('go',i,[f],v=>typeof v==='boolean'?v:null,()=>gostopGoAI(G,i),700),
    went:(i,k)=>tell('went',i,k),
    end(r){if(r.special==='총통')open=r.win;
      if(r.win>=0){r.paid=r.pays.map((v,i)=>i===r.win?0:-(act[i].bot?v*PT:Math.min(v*PT,act[i].stack)));r.paid[r.win]=-sum(r.paid);act.forEach((p,i)=>p.stack+=r.paid[i])}
      else r.paid=act.map(()=>0);
      return finish(r)},
  };
  async function finish(r){
    const ps=all.filter(here);G.ps.forEach((q,i)=>{if(H.kind!=='gostop')act[i].stack=q.stack});
    const c=cast('end',[r],ps),A=ps.map(p=>p.me?c.local:answer(p,c.id));
    await Promise.race([Promise.all(A),...(H.solo||ps.length<2?[]:[new Promise(r=>setTimeout(r,13000))])]);await gate();waits.clear();H.skip();
  }
  function seats(){
    const P=H.people().filter(p=>!p.away);all=P;
    if(H.kind==='gostop'){
      if(P.length>3){rest=(rest+1)%P.length;return P.filter((_,i)=>i!==rest)}
      return P.length>1?P.slice():[...P,H.solo?bots[rnd(3)]:bots[0]];
    }
    return P.length<2||H.fill()?[...P,...bots.slice(0,4-P.length)]:P.slice();
  }
  return{
    reply(p,id,v){const w=waits.get(id+p.id);if(w){waits.delete(id+p.id);w.r(v)}},
    miss(p){for(const[k,w]of[...waits])if(w.p===p){waits.delete(k);w.r(null)}}, // 다시 이어진 사람: 못 받았을 수 있는 물음은 컴퓨터가 답한다
    left(p){for(const[k,w]of[...waits])if(w.p===p){waits.delete(k);w.r(null)}if(G)cast('note',[p.name+' 나감'])},
    stop(){alive=false},
    async run(){
      let foe=null;
      for(;;){
        act=seats();if(H.kind==='gostop'&&H.solo){foe=foe||act[1];act=[act[0],foe]}
        const next=p=>act[(act.indexOf(p)+1)%act.length];
        for(const p of act)if(p.bot&&p.stack<20000)p.stack=START;
        if(H.kind==='gostop'){
          G={ps:act.map(()=>({})),first:act.includes(firstP)?act.indexOf(firstP):rnd(act.length),carry};
          const r=await playGostop(G,gsIo);carry=r.win<0?Math.min(8,carry*2):1;firstP=r.win<0?act[G.first]:act[r.win];
        }else{
          G={ps:act.map(p=>({stack:p.stack,loose:p.loose||0})),dealer:act.includes(dealerP)?act.indexOf(dealerP):rnd(act.length),sb:500,bb:1000,ante:1000,board:[]};
          await(H.kind==='poker'?playPoker:playDori)(G,betIo);dealerP=next(act[G.dealer]);
        }
        await gate();
        for(const p of act)if(!p.bot&&p.stack<(H.kind==='gostop'?5000:1000)){p.stack=START;const i=act.indexOf(p);if(G.ps[i].stack!=null)G.ps[i].stack=START;await tell('refill',i)}
      }
    },
  };
}
