// 대포 싸움의 소리: 포성, 폭발, 힘 모으는 소리, 바퀴, 음악
const LOOP=29.09091;
const AT={fire0:[.2,1.6],fire1:[1.95,1.6],boom0:[3.7,2.2],boom1:[6.05,2.2],boom2:[8.4,2.2],big:[10.75,3.3],charge:[14.2,1.5],ready:[15.85,.65],hit0:[16.65,1.1],hit1:[17.9,1.1],crate:[19.15,1.2],heal:[20.5,1.7],chute:[22.35,1.2],fall:[23.7,1.1],gust:[24.95,2],ko:[27.1,2.7],back:[29.95,1.4],roll0:[31.5,.35],roll1:[32,.35],tick:[32.5,.4],go:[33.05,1.6],win:[34.8,4.7],lose:[39.65,2.8]};
const MANY={fire:2,boom:3,hit:2,roll:2};
export function createCannonSound(getAc){
  let ac=null,fxBuf=null,muBuf=null,raw=null,fx,mu,song=null,on=false,quiet=false,hum=null,last={};
  try{quiet=localStorage.getItem('archery-music')==='off'}catch{}
  const get=n=>fetch(`snd/${n}.m4a`).then(r=>r.arrayBuffer()),load=()=>raw??=Promise.all([get('cannon'),get('war')]).catch(()=>{raw=null;return null});
  function init(){const a=getAc();if(!a||ac===a)return;ac=a;const out=ac.createDynamicsCompressor();out.threshold.value=-12;out.ratio.value=6;out.attack.value=.002;out.release.value=.18;out.connect(ac.destination);
    fx=ac.createGain();fx.connect(out);mu=ac.createGain();mu.gain.value=quiet?0:.55;mu.connect(out);
    load().then(l=>{if(!l)return;ac.decodeAudioData(l[0].slice(0),b=>fxBuf=b,()=>{});ac.decodeAudioData(l[1].slice(0),b=>{muBuf=b;if(on)music()},()=>{})})}
  function music(){if(song||!muBuf)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=muBuf;s.loop=true;s.loopStart=.1;s.loopEnd=.1+LOOP;g.gain.value=0;s.connect(g).connect(mu);s.start(ac.currentTime+.05,.2);g.gain.setTargetAtTime(1,ac.currentTime+.05,.4);song={s,g}}
  function play(k,{gain=1,rate=1,pan=0,at=0,gap=0}={}){if(!ac||!fxBuf)return null;const now=ac.currentTime;if(gap&&now-(last[k]??-9)<gap)return null;last[k]=now;const n=MANY[k],a=AT[n?k+Math.floor(Math.random()*n):k];if(!a)return null;
    const s=ac.createBufferSource(),g=ac.createGain();s.buffer=fxBuf;s.playbackRate.value=rate*(n?.95+Math.random()*.1:1);g.gain.value=gain;let o=s.connect(g);if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));o=o.connect(p)}o.connect(fx);s.start(now+at,a[0],a[1]);return{s,g}}
  return{init,load,play,
    charge(v){if(v&&!hum)hum=play('charge');else if(!v&&hum){hum.g.gain.setTargetAtTime(0,ac.currentTime,.02);hum.s.stop(ac.currentTime+.12);hum=null}},
    start(){on=true;init();if(ac)music()},
    stop(d=1){on=false;this.charge(false);if(!song)return;const l=song;song=null;l.g.gain.cancelScheduledValues(ac.currentTime);l.g.gain.setTargetAtTime(0,ac.currentTime,d/4);l.s.stop(ac.currentTime+d*1.5)},
    mute(q){quiet=q;if(mu)mu.gain.setTargetAtTime(q?0:.55,ac.currentTime,.1)}}}
