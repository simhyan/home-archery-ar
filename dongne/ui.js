// 터치 조작: 상황마다 다른 버튼 묶음, 가상 조이스틱, 핸들, 둘러보기, 두 손가락 확대, 버튼 배치 바꾸기
import {view,clamp} from './gfx.js';
const $=s=>document.querySelector(s),hyp=Math.hypot;
/* ---------- 고른 설정 (이 기기에 저장) ---------- */
export const SET={size:1,alpha:.8,look:1,steer:'button',haptic:true,fps:60,follow:true,pos:{},time:'flow',sky:'auto',fit:''};
try{const s=JSON.parse(localStorage.dn_set||'{}');for(const k in SET)if(typeof s[k]==typeof SET[k])SET[k]=s[k]}catch(e){}
SET.size=clamp(+SET.size||1,.7,1.4);SET.alpha=clamp(+SET.alpha||.8,.25,1);SET.look=clamp(+SET.look||1,.4,2.2);
export const saveSet=()=>{try{localStorage.dn_set=JSON.stringify(SET)}catch(e){}};
/* ---------- 그림 ---------- */
const P=(d,x='')=>`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d}"/>${x}</svg>`,IC={
 jump:P('M24 34V10M14 20 24 10l10 10M13 40h22'),run:P('M9 12l12 12L9 36M23 12l12 12-12 12'),crouch:P('M24 10v22M14 23l10 10 10-10M13 40h22'),
 punch:P('M12 22v-5a3.500 3.500 0 0 1 7 0v-2a3.500 3.500 0 0 1 7 0v2a3.500 3.500 0 0 1 7 0v3a3 3 0 0 1 5 2v7c0 6-4 10-10 10h-6c-6 0-10-4-10-10v-4a3 3 0 0 1 3-3h8'),
 grab:P('M15 26V13a2.500 2.500 0 0 1 5 0v9M20 22V9a2.500 2.500 0 0 1 5 0v13M25 22V11a2.500 2.500 0 0 1 5 0v13M30 24v-8a2.500 2.500 0 0 1 5 0v12c0 7-4 12-11 12-5 0-8-3-10-7l-4-8c-1-3 3-4 5-1l2 3'),
 door:P('M13 41V8h20v33M8 41h32M27 24v3'),car:P('M9 32V24l5-10h20l5 10v8zM9 24h30M13 32v5M35 32v5','<circle cx="15" cy="28" r="1.500"/><circle cx="33" cy="28" r="1.500"/>'),
 boat:P('M7 30h34l-5 9H13zM23 30V8l12 17H23M7 44c4-3 6 0 10 0s6-3 10 0 8 0 13-1'),out:P('M20 9H10v30h10M18 24h21M31 16l8 8-8 8'),buy:P('M10 16h28l-3 23H13zM17 16c0-9 14-9 14 0'),hand:P('M24 8a16 16 0 1 0 .01 0M20 33V16h6a5 5 0 0 1 0 10h-6'),
 horn:P('M8 20v8h7l13 9V11L15 20zM34 17c4 4 4 10 0 14'),eye:P('M5 24c9-15 29-15 38 0-9 15-29 15-38 0','<circle cx="24" cy="24" r="5.500"/>'),left:P('M31 9 14 24l17 15z'),right:P('M17 9l17 15-17 15z'),
 up:P('M24 40V12M12 23l12-12 12 12'),down:P('M24 8v28M12 25l12 12 12-12'),dive:P('M8 14c4-3 6 0 10 0s6-3 10 0 8 0 12-1M24 20v19M15 31l9 9 9-9'),surface:P('M8 12c4-3 6 0 10 0s6-3 10 0 8 0 12-1M24 41V20M15 28l9-9 9 9'),
 map:P('M7 12l11-4 12 5 11-4v27l-11 4-12-5-11 4zM18 8v27M30 13v27'),pause:P('M17 11v26M31 11v26'),lamp:P('M23 11c-11 0-15 6-15 13s4 13 15 13zM30 15h11M30 24h11M30 33h11'),
 gas:P('M17 6h14l4 36H13zM17 15h14M16 24h16M15 33h18'),brake:P('M9 13h30l-2 22H11zM10 20h28M11 28h26')};
/* 버튼: [그림, 이름, 크기, 오른쪽에서, 아래에서, 왼쪽 버튼인지] */
const DEF={act:['door','들어가기',74,30,204],jump:['jump','점프',80,24,22],run:['run','달리기',66,116,18],crouch:['crouch','웅크리기',58,112,96],punch:['punch','주먹',66,24,116],grab:['grab','붙잡기',58,196,22],
 gas:['gas','가속',84,24,24],brake:['brake','브레이크',74,124,20],hand:['hand','사이드',58,216,22],horn:['horn','경적',54,190,92],view:['eye','시점',54,118,108],lamp:['lamp','전조등',54,254,92],
 swim:['run','빠르게',70,112,22],dive:['dive','잠수',80,24,22],rise:['surface','위로',70,24,116],left:['left','왼쪽',86,26,26,1],right:['right','오른쪽',86,132,26,1]};
/* 상황마다 보이는 버튼 */
const MODE={fly:['view','act'],foot:['jump','run','crouch','punch','grab','act'],car:['left','right','gas','brake','hand','horn','lamp','view','act'],bike:['left','right','gas','brake','hand','horn','act'],boat:['gas','brake','horn','act'],surf:['gas','jump','act'],ride:['view','act'],swim:['swim','dive','rise','act'],room:['run','act'],wheel:['act'],none:[]};
const HOLD=new Set(['jump','run','gas','brake','hand','horn','swim','dive','rise','left','right']);
export const tc={x:0,y:0,wheel:0};for(const k of HOLD)tc[k]=0;
let H={},mode='none',edit=false,box,stick,nub,wheelEl;const B={};
const buzz=n=>{if(SET.haptic&&navigator.userActivation?.hasBeenActive!==false)try{navigator.vibrate?.(n)}catch(e){}};
/* 세로로 든 화면은 통째로 돌려 그리므로 손가락 자리도 같이 돌린다 */
const loc=e=>view.rot?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
/* ---------- 손가락 ----------
   손가락 번호마다 하는 일을 하나씩만 적어 둔다: 조이스틱, 핸들, 버튼, 둘러보기 */
const vis={};const F=new Map();let runLock=false;
const press=(k,on)=>{if(HOLD.has(k))tc[k]=on?1:0;B[k]?.classList.toggle('dn',!!on)};
function drop(id){const f=F.get(id);if(!f)return;F.delete(id);
 if(f.t=='stick'){tc.x=tc.y=0;nub.style.transform='';stick.style.transform='';stick.classList.remove('on');unlock()}
 else if(f.t=='wheel'){tc.wheel=0}
 else if(f.t=='btn'&&![...F.values()].some(o=>o.t=='btn'&&o.k==f.k)){if((f.k=='run'||f.k=='swim')&&performance.now()-f.at<240&&!f.was&&(tc.x||tc.y)){runLock=f.k;B[f.k].classList.add('lock')}else press(f.k,0);if(!runLock||runLock!=f.k)press(f.k,0)}}
const unlock=()=>{if(runLock){B[runLock]?.classList.remove('lock');const k=runLock;runLock=false;if(![...F.values()].some(o=>o.k==k))press(k,0)}};
/* 모두 떼기: 창을 벗어나거나 상황이 바뀌었을 때 버튼이 눌린 채 남지 않게 */
export function releaseAll(){for(const id of[...F.keys()])drop(id);unlock();tc.x=tc.y=tc.wheel=0;for(const k of HOLD)press(k,0)}
function moveStick(f,x,y){const r=56*zs();let dx=(x-f.cx)/r,dy=(y-f.cy)/r;const l=hyp(dx,dy);
 /* 멀리 끌면 받침이 따라온다 */if(l>1){if(l>1.35){f.cx+=(dx-dx/l*1.35)*r;f.cy+=(dy-dy/l*1.35)*r;place(f)}dx/=l;dy/=l}
 const q=Math.min(1,l),k=q<.12?0:(q-.12)/.88/(q||1);tc.x=clamp(dx*k,-1,1);tc.y=clamp(-dy*k,-1,1);nub.style.transform=`translate(${dx*44}px,${dy*44}px)`}
function place(f){const r=homeOf();stick.style.transform=`translate(${f.cx-r[0]}px,${f.cy-r[1]}px)`}
const homeOf=()=>[stick.offsetLeft+stick.offsetWidth/2,stick.offsetTop+stick.offsetHeight/2];
const wantStick=()=>mode=='foot'||mode=='swim'||mode=='room'||mode=='boat'||mode=='surf',wantWheel=()=>(mode=='car'||mode=='bike')&&SET.steer=='wheel';
function down(e){if(edit||!H.playing?.())return;const[x,y]=loc(e),b=e.target.closest?.('[data-k]');if(F.has(e.pointerId))drop(e.pointerId);
 if(b){e.preventDefault();const k=b.dataset.k,was=runLock==k;if(was)unlock();F.set(e.pointerId,{t:'btn',k,at:performance.now(),was,x,y});try{b.setPointerCapture(e.pointerId)}catch(_){}press(k,1);buzz(8);H.tap?.(k);return}
 if(e.target!=H.canvas&&!e.target.closest?.('#stickZone,#wheel'))return;
 const L=x<view.w*.42&&y>view.h*.34;
 if(e.target.closest?.('#wheel')){const r=wheelEl.getBoundingClientRect(),c=view.rot?[r.top+r.height/2,innerWidth-(r.left+r.width/2)]:[r.left+r.width/2,r.top+r.height/2];F.set(e.pointerId,{t:'wheel',c,a:Math.atan2(y-c[1],x-c[0]),s:0});return}
 if(L&&wantStick()&&![...F.values()].some(f=>f.t=='stick')){const f={t:'stick',cx:x,cy:y};F.set(e.pointerId,f);stick.classList.add('on');place(f);moveStick(f,x,y);return}
 F.set(e.pointerId,{t:'look',x,y})}
function move(e){const f=F.get(e.pointerId);if(!f)return;const[x,y]=loc(e);
 if(f.t=='stick')return moveStick(f,x,y);
 if(f.t=='wheel'){const a=Math.atan2(y-f.c[1],x-f.c[0]);let d=a-f.a;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;f.a=a;f.s=clamp(f.s+d,-2.2,2.2);tc.wheel=clamp(f.s/1.7,-1,1);return}
 const dx=x-f.x,dy=y-f.y;
 if(f.t=='look'){const o=[...F.values()].filter(q=>q.t=='look');if(o.length>1){const q=o[0]==f?o[1]:o[0],a=hyp(f.x-q.x,f.y-q.y);f.x=x;f.y=y;const b=hyp(f.x-q.x,f.y-q.y);if(a>20&&b>20)H.zoom?.(a/b);return}}
 else if(f.t=='btn'){/* 누른 채 끌면 둘러볼 수도 있다 */if(!['run','jump','swim','dive','rise','gas','brake'].includes(f.k))return;if(!f.mv&&hyp(dx,dy)<14)return;f.mv=1}
 f.x=x;f.y=y;H.look?.(dx,dy,.0055*SET.look)}
const up=e=>drop(e.pointerId);
/* ---------- 화면에 놓기 ---------- */
/* 아주 작은 화면(높이 370 아래)에서는 단추를 조금 줄여 겹치지 않게 한다 */
const zs=()=>SET.size*clamp(innerHeight/370,.8,1);
export function layout(){if(!box)return;box.style.setProperty('--us',zs());box.style.setProperty('--uo',SET.alpha);for(const k in DEF){const[,,s,x,y,l]=DEF[k],[ox,oy]=SET.pos[k]||[0,0],b=B[k];b.style.width=b.style.height=s*zs()+'px';b.style[l?'left':'right']=(l?x*zs()+ox:x*zs()-ox)+'px';b.style.bottom=y*zs()-oy+'px'}
 stick.style.width=stick.style.height=136*zs()+'px';refresh()}
export function setMode(m){if(m==mode)return;const old=new Set(MODE[mode]);mode=m;box.dataset.mode=m;const now=new Set(MODE[m]);
 for(const[id,f]of[...F])if(f.t=='btn'&&!now.has(f.k)||f.t=='stick'&&!wantStick()||f.t=='wheel'&&!wantWheel())drop(id);if(runLock&&!now.has(runLock))unlock();
 for(const k of old)if(!now.has(k))press(k,0);refresh()}
function refresh(){const now=new Set(MODE[mode]);if(wantWheel()){now.delete('left');now.delete('right')}for(const k in B)B[k].hidden=!(now.has(k)&&vis[k]!==false);stick.hidden=!wantStick();wheelEl.hidden=!wantWheel()}
/* 쓸 수 없는 버튼은 숨긴다. label이 바뀌면 이름과 그림도 바꾼다 */
export function show(k,on,label,icon){const b=B[k];if(!b)return;if(vis[k]!==!!on){vis[k]=!!on;if(!on)for(const[id,f]of[...F])if(f.t=='btn'&&f.k==k)drop(id);refresh()}if(label&&b._l!=label){b._l=label;b.lastChild.textContent=label}if(icon&&b._i!=icon){b._i=icon;b.firstChild.outerHTML=IC[icon]}}
export const icon=k=>IC[k]||'';
export function initTouch(hooks){H=hooks;box=$('#touch');box.innerHTML='<div id="stickZone"></div><div id="stick"><i></i></div><div id="wheel"><svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="68"/><path d="M14 86c30-14 42-10 50 8s-2 38-4 52M146 86c-30-14-42-10-50 8s2 38 4 52M60 84h40"/></svg></div>';
 stick=$('#stick');nub=$('#stick i');wheelEl=$('#wheel');for(const k in DEF){const b=document.createElement('button');b.type='button';b.dataset.k=k;b.innerHTML=IC[DEF[k][0]]+`<span>${DEF[k][1]}</span>`;b.hidden=true;box.append(b);B[k]=b}
 for(const t of[box,H.canvas])t.addEventListener('pointerdown',e=>{if(e.pointerType=='mouse'&&!H.touch())return;down(e)});
 addEventListener('pointermove',move);for(const k of['pointerup','pointercancel'])addEventListener(k,up);
 /* 안전장치: 화면에 손가락이 하나도 없으면 모두 뗀 것이다 */
 for(const k of['touchend','touchcancel'])addEventListener(k,e=>{if(!e.touches.length&&F.size)releaseAll()},{passive:true});
 for(const k of['blur','pagehide','orientationchange'])addEventListener(k,releaseAll);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll()});addEventListener('contextmenu',e=>e.preventDefault());layout()}
/* 핸들은 손을 떼면 스르르 돌아온다 */
let wa=0;export function uiStep(dt){if(!wheelEl||wheelEl.hidden)return;wa+=(tc.wheel*110-wa)*Math.min(1,dt*(tc.wheel?22:9));wheelEl.firstChild.style.transform=`rotate(${wa.toFixed(1)}deg)`}
export const steering=()=>tc.right-tc.left+tc.wheel;
/* ---------- 버튼 자리 옮기기 ---------- */
export function editLayout(done){edit=true;releaseAll();const M=mode,sheet=document.createElement('div');sheet.id='edBar';let g='foot';const G=[['foot','걷기'],['car','운전'],['boat','보트'],['swim','수영']];
 sheet.innerHTML='<b>버튼을 끌어서 옮기세요</b>'+G.map(([k,t])=>`<button data-g="${k}">${t}</button>`).join('')+'<button data-g="reset">처음대로</button><button data-g="ok" class="ok">저장</button>';
 const old={...vis},put=()=>{for(const k in vis)delete vis[k];mode=g;box.dataset.mode=g;refresh();for(const b of sheet.querySelectorAll('button'))b.classList.toggle('on',b.dataset.g==g)};put();box.classList.add('edit');$('#st').append(sheet);let d=null;
 const dn=e=>{const b=e.target.closest?.('[data-k]');if(!b)return;const[x,y]=loc(e);d={k:b.dataset.k,x,y,o:SET.pos[b.dataset.k]||[0,0],id:e.pointerId}},mv=e=>{if(!d||d.id!=e.pointerId)return;const[x,y]=loc(e),b=B[d.k],q=SET.pos[d.k]=[d.o[0]+x-d.x,d.o[1]+y-d.y];layout();/* 화면 밖으로는 못 나간다 */const W=box.offsetWidth,Hh=box.offsetHeight;q[0]+=clamp(b.offsetLeft,4,W-b.offsetWidth-4)-b.offsetLeft;q[1]+=clamp(b.offsetTop,4,Hh-b.offsetHeight-4)-b.offsetTop;layout()},en=e=>{if(d?.id==e.pointerId)d=null};
 box.addEventListener('pointerdown',dn);addEventListener('pointermove',mv);addEventListener('pointerup',en);addEventListener('pointercancel',en);
 sheet.onclick=e=>{const k=e.target.dataset?.g;if(!k)return;if(k=='reset'){SET.pos={};layout();return}if(k!='ok'){g=k;put();return}saveSet();edit=false;box.classList.remove('edit');sheet.remove();box.removeEventListener('pointerdown',dn);removeEventListener('pointermove',mv);removeEventListener('pointerup',en);removeEventListener('pointercancel',en);for(const q in vis)delete vis[q];Object.assign(vis,old);mode=M;box.dataset.mode=M;refresh();done?.()}}
export const fingers=()=>F.size;

addEventListener('resize',()=>layout());
