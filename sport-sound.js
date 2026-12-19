// 야구·축구·농구 소리: 관중과 응원 북소리는 되풀이하고, 나머지는 한 파일에서 잘라 쓴다
const LOOP=19.2;
const AT={bat0:[.1,1.1],bat1:[1.3,.9],foul:[2.3,.9],glove:[3.3,.7],whoosh:[4.1,.6],throw:[4.8,.6],kick0:[5.5,.8],kick1:[6.4,.8],save:[7.3,.8],post:[8.2,1.6],net:[9.9,1.1],whistle:[11.1,1],whistle3:[12.2,2],bounce0:[14.3,.5],bounce1:[14.9,.5],rim0:[15.5,.8],rim1:[16.4,.8],board:[17.3,.8],swish:[18.2,1],buzzer:[19.3,1.7],beep:[21.1,.3],go:[21.5,.7],step0:[22.3,.25],step1:[22.65,.25],perfect:[23,1.2],fire:[24.3,1.5],ooh:[25.9,2.2],cheer:[28.2,4],roar:[32.3,6],win:[38.4,4.8],lose:[43.3,3],tick:[46.4,.15]};
const MANY={bat:2,kick:2,bounce:2,rim:2,step:2};
export function createSportSound(getAc){
  let ac=null,fxBuf=null,muBuf=null,raw=null,fx,mu,song=null,on=false,quiet=false,last={};try{quiet=localStorage.getItem('archery-music')==='off'}catch{}
  const get=n=>fetch(`snd/${n}.m4a`).then(r=>r.arrayBuffer()),load=()=>raw??=Promise.all([get('sport'),get('crowd')]).catch(()=>{raw=null;return null});
  function init(){const a=getAc();if(!a||ac===a)return;ac=a;const out=ac.createDynamicsCompressor();out.threshold.value=-12;out.ratio.value=6;out.attack.value=.002;out.release.value=.18;out.connect(ac.destination);fx=ac.createGain();fx.connect(out);mu=ac.createGain();mu.gain.value=quiet?0:.5;mu.connect(out);
    load().then(l=>{if(!l)return;ac.decodeAudioData(l[0].slice(0),b=>fxBuf=b,()=>{});ac.decodeAudioData(l[1].slice(0),b=>{muBuf=b;if(on)music()},()=>{})})}
  function music(){if(song||!muBuf)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=muBuf;s.loop=true;s.loopStart=.1;s.loopEnd=.1+LOOP;g.gain.value=0;s.connect(g).connect(mu);s.start(ac.currentTime+.05,.2);g.gain.setTargetAtTime(1,ac.currentTime+.05,.5);song={s,g}}
  function play(k,{gain=1,rate=1,pan=0,at=0,gap=0}={}){if(!ac||!fxBuf)return;const now=ac.currentTime;if(gap&&now-(last[k]??-9)<gap)return;last[k]=now;const n=MANY[k],a=AT[n?k+Math.floor(Math.random()*n):k];if(!a)return;
    const s=ac.createBufferSource(),g=ac.createGain();s.buffer=fxBuf;s.playbackRate.value=rate*(n?.95+Math.random()*.1:1);g.gain.value=gain;let o=s.connect(g);if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));o=o.connect(p)}o.connect(fx);s.start(now+at,a[0],a[1])}
  return{init,load,play,start(){on=true;init();if(ac)music()},stop(d=1){on=false;if(!song)return;const l=song;song=null;l.g.gain.cancelScheduledValues(ac.currentTime);l.g.gain.setTargetAtTime(0,ac.currentTime,d/4);l.s.stop(ac.currentTime+d*1.5)},mute(q){quiet=q;if(mu)mu.gain.setTargetAtTime(q?0:.5,ac.currentTime,.1)}}}
