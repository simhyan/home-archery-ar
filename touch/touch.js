// 터치 조작에 쓰는 것들: 설정(조준 빠르기, 발사 버튼 자리, 진동, 화면 방향), 잠깐 멈춤, 처음 한 번 보여 주는 조작 안내
const $=id=>document.getElementById(id), KEY='touch-set', SEEN='touch-seen';
const read=(k,d)=>{try{return{...d,...JSON.parse(localStorage.getItem(k)||'{}')}}catch{return{...d}}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
export const set=read(KEY,{sens:1,side:0,vib:1,tall:0});
export const SENS=[.62,1,1.55];
const OPTS=[['sens','조준 빠르기',['느리게','보통','빠르게']],['side','발사 버튼',['왼쪽','오른쪽']],['vib','진동',['끄기','켜기']],['tall','화면 방향',['가로','세로']]];
const apply=()=>document.body.classList.toggle('right',!!set.side);apply();

// 게임마다 손가락을 둘 곳. 앞이 '#'이면 그 단추, 배열이면 화면에서의 자리(비율)와 미는 방향(1 좌우, 2 위로)
const AIM=[.66,.5,1], HINT={
  arch:[['#fire','누르면 당기고\n떼면 쏩니다'],[AIM,'밀어서 조준']],
  prize:[['#fire','누르면 겨누고\n떼면 쏩니다'],[AIM,'밀어서 조준']],
  siege:[['#atk','누르고 있으면\n계속 쏩니다'],[AIM,'밀어서 둘러보기'],['#ammo','장전'],['#bomb','폭탄']],
  omok:[[[.5,.5,0],'둘 자리를 누르기'],['#omPut','여기를 눌러 두기']],
  horse:[['#rcSteer','밀어서 방향 잡기'],['#rcGas','누르고 있으면\n달리기',1],['#rcJump','빛날 때\n누르기',1]],
  cannon:[[[.5,.4,1],'밀어서 방향과 힘'],['#cnMove','움직이기'],['#cnFire','쏘기']],
  baseball:[['#spPow','초록 칸에서 누르기'],['#spHit','초록 칸에서 누르기'],[[.58,.62,1],'밀어서 겨눌 곳 옮기기']],
  soccer:[[[.5,.66,2],'찰 때는 공에서 골대로 밀기\n막을 때는 공이 올 곳 누르기']],
  basket:[[[.5,.5,1],'누른 채 끌어서 맞추고\n떼면 던지기']]};

// on: {pause(v) 멈추거나 이어 하기, again(), quit(), net() 여럿이 하는 중인지, game() 지금 게임, quiet() 음악이 꺼졌는지, music(), changed(key)}
export function createTouch(on){
  const sheet=$('sheet'),coach=$('coach');let play=false,hints=false;
  function rows(){const box=$('shOpts');box.textContent='';
    const add=(name,names,now,pick)=>{const r=document.createElement('div'),s=document.createElement('span'),g=document.createElement('div');r.className='sRow';s.textContent=name;g.className='sSeg';g.setAttribute('role','group');g.setAttribute('aria-label',name);
      names.forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-pressed',i===now);b.onclick=()=>{pick(i);rows()};g.append(b)});r.append(s,g);box.append(r)};
    const aims=['arch','prize','siege'].includes(on.game());
    for(const[k,name,names]of OPTS){if(play&&(k==='sens'||k==='side')&&!aims)continue;add(name,names,+set[k],i=>{set[k]=i;write(KEY,set);apply();on.changed(k)})}
    add('음악',['끄기','켜기'],on.quiet()?0:1,i=>{if((i===0)!==on.quiet())on.music()})}
  // inGame: 게임 중에 연 것(잠깐 멈춤), 아니면 설정만
  function open(inGame){play=inGame;hints=false;coach.hidden=true;const net=inGame&&on.net();$('shT').textContent=!inGame?'설정':net?'메뉴':'잠깐 멈춤';$('shN').hidden=!net;$('shGo').textContent=inGame?'계속하기':'닫기';
    $('shAgain').hidden=!inGame||net;$('shQuit').hidden=$('shHow').hidden=!inGame;rows();sheet.hidden=false;if(inGame)on.pause(true)}
  function shut(){if(sheet.hidden)return;sheet.hidden=true;if(play)on.pause(false)}
  $('shGo').onclick=shut;$('shAgain').onclick=()=>{sheet.hidden=true;on.pause(false);on.again()};$('shQuit').onclick=()=>{sheet.hidden=true;on.pause(false);on.quit()};$('shHow').onclick=()=>{sheet.hidden=true;guide(true)};
  sheet.onclick=e=>{if(e.target===sheet)shut()};
  // 조작 안내: 게임을 멈추고, 손가락 둘 곳에 동그라미와 짧은 글을 얹는다
  function guide(force){const g=on.game(),seen=read(SEEN,{});if(!HINT[g]||!force&&seen[g]){if(force)on.pause(false);return false}
    seen[g]=1;write(SEEN,seen);on.pause(true);hints=true;coach.textContent='';coach.hidden=false;const W=innerWidth,H=innerHeight;
    for(const[at,text,left]of HINT[g]){let x,y,drag=0,w=92,h=92,box=false;
      if(typeof at==='string'){const b=$(at.slice(1))?.getBoundingClientRect();if(!b?.width)continue;box=true;x=b.left+b.width/2;y=b.top+b.height/2;w=b.width+14;h=b.height+14}
      else{x=at[0]*W;y=at[1]*H;drag=at[2];if(set.side&&at===AIM)x=W-x}
      const d=document.createElement('div'),t=document.createElement('p');d.className='spot'+(box?' box':' d'+drag);d.style.cssText=`left:${x-w/2}px;top:${y-h/2}px;width:${w}px;height:${h}px`;if(!box)d.append(document.createElement('i'));t.textContent=text;coach.append(d,t);
      const tw=t.offsetWidth,th=t.offsetHeight;let ty=left?y-th/2:y-h/2-th-12;if(ty<14)ty=y+h/2+12;t.style.left=left?x-w/2-tw-12+'px':Math.max(10,Math.min(W-tw-10,x-tw/2))+'px';t.style.top=ty+'px'}
    const b=document.createElement('button');b.className='main';b.id='coachGo';b.textContent='시작';coach.append(b);
    // 글이 서로 겹치면 위로 밀어 올린다
    const ps=[...coach.querySelectorAll('p')];ps.forEach((p,i)=>{for(let n=0;n<6;n++){const a=p.getBoundingClientRect(),o=ps.slice(0,i).map(q=>q.getBoundingClientRect()).find(q=>a.left<q.right+6&&a.right>q.left-6&&a.top<q.bottom+4&&a.bottom>q.top-4);if(!o)break;p.style.top=o.top-a.height-8+'px'}});return true}
  coach.onclick=()=>{if(!hints)return;hints=false;coach.hidden=true;on.pause(false)};
  return{open,shut,guide,get shown(){return!sheet.hidden||!coach.hidden},hide(){sheet.hidden=coach.hidden=true;hints=false}}}
