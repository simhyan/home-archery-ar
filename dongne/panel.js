// 일시정지, 큰 지도, 설정, 옷 바꾸기 화면
import {view,clamp} from './gfx.js';
import {SET,saveSet,layout,editLayout,icon} from './ui.js';
import {quality,setQuality} from './gq.js';
const $=s=>document.querySelector(s),hyp=Math.hypot;let H={},el=null;export let panel='';
const loc=e=>view.rot?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
export function initPanel(h){H=h}
export function closePanel(){if(!panel)return;const was=panel;panel='';el?.remove();el=null;H.closed?.(was)}
function sheet(name,html){el?.remove();panel=name;el=document.createElement('div');el.className='pn '+name;el.innerHTML=html;$('#st').append(el);H.opened?.(name);return el}
/* ---------- 일시정지 ---------- */
export function pauseMenu(){const e=sheet('pause',`<div class="pbox"><h2>일시정지</h2><button data-a="go" class="main">계속하기</button><button data-a="map">지도</button><button data-a="set">설정</button><button data-a="car">내 차 부르기</button><button data-a="job">${H.jobT()}</button><button data-a="fit">옷 바꾸기</button><button data-a="snd">${H.sound()?'소리 끄기':'소리 켜기'}</button><button data-a="out">게임 나가기</button></div>`);
 e.onclick=v=>{const a=v.target.dataset?.a;if(a=='go')closePanel();else if(a=='map')bigMap();else if(a=='set')settings();else if(a=='job'){closePanel();H.job()}else if(a=='fit')wardrobe();else if(a=='car'){closePanel();H.car()}else if(a=='snd')v.target.textContent=H.toggleSound()?'소리 끄기':'소리 켜기';else if(a=='out'){closePanel();H.quit()}}}
/* ---------- 설정 ---------- */
const seg=(k,v,L)=>`<div class="seg" data-s="${k}">${L.map(([a,t])=>`<button data-v="${a}" aria-pressed="${String(v)==String(a)}">${t}</button>`).join('')}</div>`,rng=(k,v,a,b,s)=>`<input type="range" data-r="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${k}">`,row=(t,x)=>`<div class="row"><span>${t}</span>${x}</div>`;
export function settings(){const q=quality(),e=sheet('set',`<div class="pbox wide"><h2>설정</h2><div class="rows">
${row('그래픽',seg('gq',q=='2k'?'4k':q,[['480','낮음'],['720','중간'],['1080','높음'],['4k','울트라']]))}
${row('초당 장면',seg('fps',SET.fps,[[30,'30'],[60,'60']]))}
${row('시간',seg('time',SET.time,[['flow','흐름'],['morning','아침'],['day','낮'],['sunset','노을'],['night','밤']]))}
${row('날씨',seg('sky',SET.sky,[['auto','바뀜'],['clear','맑음'],['cloud','흐림'],['rain','비'],['fog','안개'],['storm','폭풍']]))}
${row('차 방향 조작',seg('steer',SET.steer,[['button','버튼'],['wheel','핸들']]))}
${row('버튼 크기',rng('size',SET.size,.7,1.4,.05))}
${row('버튼 진하기',rng('alpha',SET.alpha,.25,1,.05))}
${row('둘러보기 빠르기',rng('look',SET.look,.4,2.2,.1))}
${row('진동',seg('haptic',SET.haptic,[[true,'켜기'],[false,'끄기']]))}
${row('버튼 자리','<button data-a="edit" class="line">끌어서 옮기기</button>')}
</div><button data-a="ok" class="main">닫기</button></div>`);
 e.onclick=v=>{const t=v.target,a=t.dataset?.a;if(a=='ok')return closePanel();if(a=='edit'){closePanel();H.hold(true);editLayout(()=>H.hold(false));return}const s=t.closest?.('[data-s]');if(!s||t.dataset.v==null)return;const k=s.dataset.s,x=t.dataset.v;for(const b of s.children)b.setAttribute('aria-pressed',b==t);if(k=='gq')setQuality(x);else SET[k]=k=='fps'?+x:k=='haptic'?x=='true':x;saveSet();H.changed?.(k)};
 e.oninput=v=>{const k=v.target.dataset?.r;if(!k)return;SET[k]=+v.target.value;layout();saveSet()}}
/* ---------- 옷 바꾸기: 화면 가운데 선 주인공을 보며 고른다 ---------- */
export function wardrobe(){const L=H.fits(),e=sheet('fit',`<div class="pbar"><button data-a="-1" aria-label="이전">${icon('left')}</button><b id="fitN"></b><button data-a="1" aria-label="다음">${icon('right')}</button><button data-a="ok" class="main">이 모습으로</button></div>`);let i=Math.max(0,L.indexOf(H.fit()));const t=()=>{e.querySelector('#fitN').textContent=`모습 ${i+1} / ${L.length}`};t();
 e.onclick=v=>{const a=v.target.closest?.('[data-a]')?.dataset.a;if(!a)return;if(a=='ok')return closePanel();i=(i+ +a+L.length)%L.length;H.setFit(L[i]);t()}}
/* ---------- 여러 가지 가운데 고르기: 차, 집, 층 ---------- */
export function choose(t,sub,L,cb){const e=sheet('shop',`<div class="pbox"><h2>${t}</h2><p>${sub}</p>${L.map((q,i)=>`<button data-i="${i}" ${q.off?'disabled':''}><span>${q.n}</span><b>${q.r||''}</b></button>`).join('')}<button data-a="ok" class="main">닫기</button></div>`);e.onclick=v=>{const b=v.target.closest?.('button');if(!b)return;if(b.dataset.a)return closePanel();closePanel();cb(+b.dataset.i)}}
/* ---------- 큰 지도: 끌기, 두 손가락 확대, 눌러서 갈 곳 찍기 ---------- */
export function bigMap(){const e=sheet('map',`<canvas id="bm"></canvas><div class="mtop"><b>지도</b><span>누르면 그곳까지 길을 안내합니다</span></div><div class="mbtn"><button data-a="+" aria-label="확대">+</button><button data-a="-" aria-label="축소">−</button><button data-a="me">내 자리</button><button data-a="pin">표시 지우기</button><button data-a="ok" class="main">닫기</button></div>`),c=e.querySelector('#bm'),g=c.getContext('2d'),W=view.w,Hh=view.h,dp=Math.min(devicePixelRatio||1,2);c.width=W*dp;c.height=Hh*dp;c.style.width=W+'px';c.style.height=Hh+'px';
 const M={x:H.me().x,z:H.me().z,k:clamp(Hh/330,.8,3)};const w2s=(x,z)=>[(x-M.x)*M.k+W/2,(z-M.z)*M.k+Hh/2],lim=()=>{M.k=clamp(M.k,.45,6);M.x=clamp(M.x,-560,790);M.z=clamp(M.z,-790,170)};
 const draw=()=>{lim();g.setTransform(dp,0,0,dp,0,0);H.drawMap(g,W,Hh,M,w2s)};draw();
 const F=new Map();let mv=0,t0=0;
 c.onpointerdown=v=>{const[x,y]=loc(v);if(!F.size){mv=0;t0=performance.now()}F.set(v.pointerId,{x,y});try{c.setPointerCapture(v.pointerId)}catch(_){}};
 c.onpointermove=v=>{const f=F.get(v.pointerId);if(!f)return;const[x,y]=loc(v),o=[...F.values()].find(q=>q!=f);if(o){const a=hyp(f.x-o.x,f.y-o.y),b=hyp(x-o.x,y-o.y);if(a>10)M.k*=b/a;mv=99}else{M.x-=(x-f.x)/M.k;M.z-=(y-f.y)/M.k;mv+=hyp(x-f.x,y-f.y)}f.x=x;f.y=y;draw()};
 c.onpointerup=v=>{const f=F.get(v.pointerId);F.delete(v.pointerId);if(!f||F.size||mv>9||performance.now()-t0>600)return;H.setPin((f.x-W/2)/M.k+M.x,(f.y-Hh/2)/M.k+M.z);draw()};c.onpointercancel=v=>F.delete(v.pointerId);c.onwheel=v=>{M.k*=v.deltaY<0?1.15:.87;draw()};
 e.querySelector('.mbtn').onclick=v=>{const a=v.target.dataset?.a;if(a=='ok')return closePanel();if(a=='+')M.k*=1.35;else if(a=='-')M.k/=1.35;else if(a=='me'){M.x=H.me().x;M.z=H.me().z}else if(a=='pin')H.setPin(null);else return;draw()}}
