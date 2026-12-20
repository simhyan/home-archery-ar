// 타격감 묶음: 무기 소리(계산으로 합성), 진동, 잠깐 멈춤·흔들림·번쩍임. 지금은 적막기와 vibe.html이 쓴다

// ---------- 진동 ----------
// 웹에서는 세기를 못 바꾸고 길이와 쉼만 바꿀 수 있다(밀리초: 떨림, 쉼, 떨림...). 무기마다 세 가지 가운데 vibe.html에서 고른다
export const VIBES=[
  {name:'돌팔매',p:[[28],[18,24,18],[45]]},
  {name:'활',p:[[45],[30,20,50],[70]]},
  {name:'승자총통',p:[[90,30,45],[140],[60,20,60,20,80]]},
  {name:'비격진천뢰',p:[[180,40,120,40,70],[300],[100,30,100,30,100,30,160]]}];
const KEY='siege-vibe';
export const picks=()=>{try{const a=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(a))return VIBES.map((v,i)=>v.p[a[i]]?a[i]:0)}catch{}return VIBES.map(()=>0)};
export const setPick=(i,n)=>{const a=picks();a[i]=n;try{localStorage.setItem(KEY,JSON.stringify(a))}catch{}};
// 센 진동이 도는 동안에는 약한 진동이 끊지 못하게 한다(새 진동은 앞 진동을 지우기 때문)
export function makeVibe(buzz){let until=0,cur=0,mine=picks();
  const go=(lv,p)=>{const now=performance.now();if(now<until&&lv<cur)return false;p=Array.isArray(p)?p:[p];cur=lv;until=now+p.reduce((a,b)=>a+b,0);buzz(p);return true};
  return{go,arm:w=>go([1,2,3,4][w],VIBES[w].p[mine[w]]),reload(){mine=picks();until=0}}}

// ---------- 멈춤, 흔들림, 번쩍임 ----------
// 세기 0~4: 스침, 약함, 보통, 강함, 폭발
const STOP=[0,.02,.045,.06,.11],SHAKE=[0,.12,.4,.95,1.6];
export function makePunch(host){
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,flash=document.createElement('div');flash.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 55%,#fff8dc,#ffe9a8 55%,#ffb54a)';flash.setAttribute('aria-hidden','true');host.prepend(flash);
  let stop=0,amp=0,lit=0,t=0,cv=null;const clear=()=>{stop=amp=lit=0;flash.style.opacity=0;if(cv)cv.style.transform=''};
  return{clear,get amp(){return amp},get stopped(){return stop>0},
    hit(lv,light=0){stop=Math.max(stop,STOP[lv]);amp=Math.max(amp,SHAKE[lv]);lit=Math.max(lit,calm?light*.3:light)},
    // 그림이 흐르는 빠르기를 돌려준다(멈춤이면 거의 0). AR에서는 카메라 화면을 못 흔드니 무기와 번쩍임만 쓴다
    tick(dt,renderer){t+=dt;const k=stop>0?.06:1;stop=Math.max(0,stop-dt);if(lit>0){lit=Math.max(0,lit-dt*4.5);flash.style.opacity=lit}
      if(amp){amp*=Math.exp(-dt*8);if(amp<.02)amp=0;cv=renderer.domElement;cv.style.transform=amp&&!calm&&!renderer.xr.isPresenting?`translate(${(Math.sin(t*73)*amp*9).toFixed(1)}px,${(Math.cos(t*61)*amp*8).toFixed(1)}px) rotate(${(Math.sin(t*47)*amp*.3).toFixed(2)}deg) scale(${(1+amp*.035).toFixed(3)})`:''}
      return k}}}

// ---------- 소리 ----------
// 폰 스피커는 낮은 소리를 거의 못 내므로, 낮은 울림을 눌러 찌그러뜨려 배음이 들리게 한다
const LEN={gun:1.4,boom:2.4,fuse:.75,tok:.22,puk:.32,thump:.34};
function synth(k,sr){const n=Math.floor(LEN[k]*sr),o=new Float32Array(n),E=Math.exp,S=Math.sin,TAU=Math.PI*2;let ph=0,l1=0,l2=0,l3=0,hp=0,seed=k.charCodeAt(0)*977+k.length;
  const rnd=()=>(seed=seed*16807%2147483647)/1073741823.5-1,lp=f=>1-E(-TAU*f/sr),chips=Array.from({length:26},()=>[.22+(rnd()*.5+.5)**1.6*1.6,.3+(rnd()*.5+.5)*.7,600+(rnd()*.5+.5)*2600]);
  for(let i=0;i<n;i++){const t=i/sr,w=rnd();hp=w-l3;l3+=(w-l3)*.35;let v=0;
    if(k==='gun'){ph+=TAU*(52+150*E(-t/.045))/sr;l1+=(w-l1)*lp(350+3600*E(-t/.07));l2+=(w-l2)*lp(420);v=Math.tanh(3.2*(hp*.9*E(-t/.014)+l1*1.5*E(-t/.13)+S(ph)*1.1*E(-t/.2)))*.92+l2*1.5*E(-t/.42)*Math.min(1,t/.05)}
    else if(k==='boom'){ph+=TAU*(36+120*E(-t/.09))/sr;l1+=(w-l1)*lp(160+3000*E(-t/.16));l2+=(w-l2)*lp(260);v=Math.tanh(3.6*(hp*.8*E(-t/.02)+l1*1.7*E(-t/.28)+S(ph)*1.25*E(-t/.45)))*.95+l2*2.2*E(-t/.8)*Math.min(1,t/.08);
      for(const[a,g,f]of chips){const d=t-a;if(d>0&&d<.06)v+=S(TAU*f*d)*g*.13*E(-d/.012)}}
    else if(k==='fuse'){v=hp*(.16+.3*(t/LEN.fuse)**2)*(.55+.45*S(t*190+S(t*61)*4))}
    else if(k==='tok'){l1+=(w-l1)*lp(900);ph+=TAU*(95+130*E(-t/.02))/sr;v=Math.tanh(1.9*(S(TAU*790*t)*.6*E(-t/.02)+S(TAU*1330*t)*.42*E(-t/.013)+S(TAU*2260*t)*.28*E(-t/.008)+l1*1.2*E(-t/.022)+S(ph)*.85*E(-t/.055)))*.85}
    else if(k==='puk'){l1+=(w-l1)*lp(1500);ph+=TAU*(78+120*E(-t/.03))/sr;v=Math.tanh(2.3*(hp*.5*E(-t/.006)+l1*1.5*E(-t/.03)+S(ph)*.95*E(-t/.07)))*.88+S(TAU*310*t)*.22*E(-t/.1)*S(TAU*23*t)}
    else{l1+=(w-l1)*lp(650);ph+=TAU*(58+95*E(-t/.04))/sr;v=Math.tanh(2.6*(l1*1.6*E(-t/.045)+S(ph)*1.1*E(-t/.1)))*.9}
    o[i]=v*Math.min(1,t/.0008)*Math.min(1,(n-i)/(sr*.02))}
  let pk=0;for(const v of o)pk=Math.max(pk,Math.abs(v));for(let i=0;i<n;i++)o[i]*=.95/pk;return o}
// 한꺼번에 만들면 화면이 멈칫하므로 하나씩 쉬어 가며 만든다
export async function impactSounds(ac,put){for(const k in LEN){await new Promise(r=>setTimeout(r));const a=synth(k,ac.sampleRate),b=ac.createBuffer(1,a.length,ac.sampleRate);b.copyToChannel(a,0);put(k,b)}}
