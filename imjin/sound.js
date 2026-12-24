// 임진왜란의 소리: 효과음 묶음 한 파일과, 상황에 따라 겹쳐지는 음악 세 겹(긴장, 싸움, 위기), 둘레 소리
const LOOP=36.22642,WIND=24; // 되풀이 길이(초). 파일 앞뒤에 0.2초씩 겹쳐 담아 이음매가 들리지 않는다
const AT={shot0:[.2,.85],shot1:[1.2,.85],shot2:[2.2,.85],hit0:[3.2,.67],hit1:[4.02,.67],hit2:[4.84,.67],crit:[5.66,1.25],block0:[7.06,.7],block1:[7.91,.7],broke:[8.76,1.45],swing0:[10.36,.4],swing1:[10.91,.4],swing2:[11.46,.4],heavy:[12.01,.6],slash:[12.76,1.05],draw:[13.96,.65],loose:[14.76,.85],fly:[15.76,.5],die0:[16.41,.7],die1:[17.26,.74],die2:[18.15,.78],die3:[19.08,.82],yell0:[20.05,.65],yell1:[20.85,.65],yell2:[21.65,.65],brute:[22.45,.65],brutedie:[23.25,.9],laugh:[24.3,2.4],roar:[26.85,2.2],boar:[29.2,1.2],boardie:[30.55,1.3],toad:[32,1.1],toaddie:[33.25,.95],tongue:[34.35,.42],splat:[34.92,.7],step0:[35.77,.22],step1:[36.14,.22],step2:[36.51,.22],step3:[36.88,.22],thud:[37.25,.95],fall:[38.35,1.05],ash:[39.55,1.1],hurt:[40.8,1.25],heart:[42.2,1],reload:[43.35,1.22],empty:[44.72,.2],warn:[45.07,1.5],wave:[46.72,4.8],boss:[51.67,5.3],clear:[57.12,2.9],victory:[60.17,6.9],defeat:[67.22,5.9],tick:[73.27,.3],stinger:[73.72,2.7]};
const MANY={shot:3,hit:3,block:2,swing:3,die:4,yell:3,step:4};
import {impactSounds} from './impact.js';
import {synthSounds,warm,drumLoop} from './synth.js';
export function createSound(getAc){
  warm();let live=0,tap=null;const count={n:0,skip:0,max:0};const own={};   // 계산으로 만든 무기 소리
  let ac=null,buf={},raw=null,fx,mu,duck,layers=null,lv={calm:0,fight:0,boss:0},on=false,quiet=false,last={};
  try{quiet=localStorage.getItem('archery-music')==='off'}catch{}
  const fetchAll=()=>raw??=Promise.all(['sfx','calm','fight','boss','wind'].map(async n=>[n,await(await fetch(`snd/${n}.m4a`)).arrayBuffer()])).catch(()=>{raw=null;return[]});
  function init(){const a=getAc();if(!a||ac===a)return;ac=a;
    const out=ac.createDynamicsCompressor();out.threshold.value=-14;out.ratio.value=5;out.attack.value=.003;out.release.value=.18;{const lim=ac.createDynamicsCompressor();lim.threshold.value=-3;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.08;out.connect(lim).connect(ac.destination);tap={out,lim}}
    fx=ac.createGain();fx.gain.value=.95;fx.connect(out);duck=ac.createGain();duck.connect(out);mu=ac.createGain();mu.gain.value=quiet?0:.8;mu.connect(duck);
    impactSounds(a,(k,b)=>own[k]=b);synthSounds(a,(k,b)=>own[k]=b);drumLoop(a,LOOP).then(b=>{buf.drum=b;if(on)startLayers();else if(layers)addDrum()}).catch(()=>{});
    fetchAll().then(l=>l.forEach(([n,b])=>ac.decodeAudioData(b.slice(0),x=>{buf[n]=x;if(on)startLayers()},()=>{})))}
  // 쉼 없이 같은 자리에서 함께 돌아야 겹이 맞으므로 다 준비된 뒤 한 번에 켠다
  function startLayers(){if(layers){addDrum();return}if(!buf.calm||!buf.fight||!buf.boss||!buf.wind)return;const t=ac.currentTime+.05;layers={};
    for(const n of['calm','fight','boss','wind']){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.loop=true;s.loopStart=.1;s.loopEnd=.1+(n==='wind'?WIND:LOOP);g.gain.value=0;s.connect(g).connect(n==='wind'?fx:mu);s.start(t,.2);layers[n]={s,g}}
    Object.defineProperty(layers,'t0',{value:t});addDrum();layers.wind.g.gain.setTargetAtTime(.5,t,1);mix(lv)}
  function addDrum(){if(!layers||layers.drum||!buf.drum)return;const s=ac.createBufferSource(),g=ac.createGain(),t=ac.currentTime+.05,ph=((t-layers.t0)%LOOP+LOOP)%LOOP;s.buffer=buf.drum;s.loop=true;s.loopStart=.1;s.loopEnd=.1+LOOP;g.gain.value=0;s.connect(g).connect(mu);s.start(t,.1+(ph+.1)%LOOP);layers.drum={s,g}}
  function mix(v){lv=v;if(!layers)return;layers.drum?.g.gain.setTargetAtTime(Math.min(1,v.fight*.55+v.boss*.3)*.75,ac.currentTime,.5);for(const n in v)layers[n].g.gain.setTargetAtTime(v[n],ac.currentTime,v[n]?.35:1.1)}
  // pan: 왼쪽 -1 ~ 오른쪽 1, r: 떨어진 거리(m). 멀면 작고 둔하게
  function play(k,{pan=0,r=0,gain=1,rate=1,at=0,gap=0}={}){if(!ac||!buf.sfx&&!own[k])return;const now=ac.currentTime;if(gap&&now-(last[k]??-9)<gap)return;const eg=gain/(1+Math.max(0,r-1.5)*.16);
    // 한꺼번에 나는 소리를 제한한다: 작고 먼 소리부터 거른다
    count.n++;if(live>=36||live>=22&&eg<.30||live>=14&&eg<.12){count.skip++;return}last[k]=now;
    const n=MANY[k]||own[k],a=own[k]?[0,own[k].duration]:AT[n?k+Math.floor(Math.random()*n):k];if(!a)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=own[k]||buf.sfx;s.playbackRate.value=rate*(n?.94+Math.random()*.12:1);g.gain.value=gain/(1+Math.max(0,r-1.5)*.16);let o=g;s.connect(g);
    if(r>4){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=Math.max(1400,16000/(r*.75));g.connect(f);o=f}
    if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));o.connect(p);o=p}
    o.connect(fx);s.start(now+at,a[0],a[1]);live++;count.max=Math.max(count.max,live);s.onended=()=>live--}
  const dip=(v,d)=>{if(!ac)return;const g=duck.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(v,t,.03);g.setTargetAtTime(1,t+d,.5)};
  return{init,load:fetchAll,play,dip,mix(c,f,b){if(c!==lv.calm||f!==lv.fight||b!==lv.boss)mix({calm:c,fight:f,boss:b})},
    start(){on=true;init();startLayers()},
    stop(d=1.2){on=false;if(!layers)return;const l=layers;layers=null;lv={calm:0,fight:0,boss:0};for(const n in l){l[n].g.gain.cancelScheduledValues(ac.currentTime);l[n].g.gain.setTargetAtTime(0,ac.currentTime,d/4);l[n].s.stop(ac.currentTime+d*1.5)}},
    get quiet(){return quiet},toggle(){quiet=!quiet;try{localStorage.setItem('archery-music',quiet?'off':'on')}catch{}if(mu)mu.gain.setTargetAtTime(quiet?0:.8,ac.currentTime,.1);return quiet},
    get tap(){return tap},count,get state(){return{live,ready:!!buf.sfx,layers:!!layers,lv}}}}
