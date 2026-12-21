// 야구·축구·농구 소리: 관중과 응원 북소리는 되풀이하고, 나머지는 한 파일에서 잘라 쓴다
const LOOP=18;
const AT={bat0:[.1,1.1],bat1:[1.3,.9],foul:[2.3,.9],glove:[3.3,.7],whoosh:[4.1,.6],throw:[4.8,.6],kick0:[5.5,.8],kick1:[6.4,.8],save:[7.3,.8],post:[8.2,1.6],net:[9.9,1.1],whistle:[11.1,1],whistle3:[12.2,2],bounce0:[14.3,.5],bounce1:[14.9,.5],rim0:[15.5,.8],rim1:[16.4,.8],board:[17.3,.8],swish:[18.2,1],buzzer:[19.3,1.7],beep:[21.1,.3],go:[21.5,.7],step0:[22.3,.25],step1:[22.65,.25],perfect:[23,1.2],fire:[24.3,1.5],win:[25.9,4.8],lose:[30.8,3],tick:[33.9,.15]};
// 함성: 실제 관중을 녹음한 소리. 큰 함성, 중간 함성, 짧은 환호, 아쉬움, 박수. 같은 것이 잇달아 나오지 않게 고른다
const CROWD={roar:[[.1,9.69],[9.95,8.49],[18.6,8.69]],cheer:[[27.45,5.49],[33.1,5.79],[39.05,5.39]],small:[[44.6,3.29],[48.05,3.79],[52,3.24]],ooh:[[55.4,3.49]],clap:[[59.05,4.09],[63.3,5.59]]},LOUD={roar:1.25,cheer:1,small:.75,ooh:1,clap:.6};
const MANY={bat:2,kick:2,bounce:2,rim:2,step:2};
export function createSportSound(getAc){
  let ac=null,fxBuf=null,chBuf=null,muBuf=null,raw=null,fx,mu,song=null,on=false,quiet=false,last={};try{quiet=localStorage.getItem('archery-music')==='off'}catch{}
  const get=n=>fetch(`snd/${n}.m4a?v=101`).then(r=>r.arrayBuffer()),load=()=>raw??=Promise.all([get('sport'),get('crowd'),get('cheers')]).catch(()=>{raw=null;return null});
  function init(){const a=getAc();if(!a||ac===a)return;ac=a;const out=ac.createDynamicsCompressor();out.threshold.value=-12;out.ratio.value=6;out.attack.value=.002;out.release.value=.18;out.connect(ac.destination);fx=ac.createGain();fx.connect(out);mu=ac.createGain();mu.gain.value=quiet?0:.5;mu.connect(out);
    load().then(l=>{if(!l)return;ac.decodeAudioData(l[0].slice(0),b=>fxBuf=b,()=>{});ac.decodeAudioData(l[1].slice(0),b=>{muBuf=b;if(on)music()},()=>{});ac.decodeAudioData(l[2].slice(0),b=>chBuf=b,()=>{})})}
  function music(){if(song||!muBuf)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=muBuf;s.loop=true;s.loopStart=.1;s.loopEnd=.1+LOOP;g.gain.value=0;s.connect(g).connect(mu);s.start(ac.currentTime+.05,.2);g.gain.setTargetAtTime(1,ac.currentTime+.05,.5);song={s,g}}
  let cries=[],was={};
  function cry(k,{gain=1,at=0}={}){if(!ac||!chBuf)return;const now=ac.currentTime+at,l=CROWD[k];cries=cries.filter(c=>{if(c.end<now)return false;c.g.gain.setTargetAtTime(0,now+.1,.5);return false}); // 앞 함성은 새 함성에 묻히게 줄인다
    let i=Math.floor(Math.random()*l.length);if(l.length>1&&i===was[k])i=(i+1)%l.length;was[k]=i;const[a,d]=l[i],s=ac.createBufferSource(),g=ac.createGain(),r=.97+Math.random()*.06;s.buffer=chBuf;s.playbackRate.value=r;g.gain.value=gain*LOUD[k];s.connect(g).connect(fx);s.start(now,a,d);cries.push({g,end:now+d/r});
    if(song&&k!=='clap'){const p=song.g.gain;p.setTargetAtTime(k==='roar'?1.9:1.4,now,.25);p.setTargetAtTime(1,now+(k==='roar'?4.5:2),1.6)}} // 함성이 나면 웅성거림도 함께 커졌다가 가라앉는다
  function play(k,{gain=1,rate=1,pan=0,at=0,gap=0}={}){if(CROWD[k])return cry(k,{gain,at});if(!ac||!fxBuf)return;if(k==='win')cry('roar',{at:at+.3});const now=ac.currentTime;if(gap&&now-(last[k]??-9)<gap)return;last[k]=now;const n=MANY[k],a=AT[n?k+Math.floor(Math.random()*n):k];if(!a)return;
    const s=ac.createBufferSource(),g=ac.createGain();s.buffer=fxBuf;s.playbackRate.value=rate*(n?.95+Math.random()*.1:1);g.gain.value=gain;let o=s.connect(g);if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));o=o.connect(p)}o.connect(fx);s.start(now+at,a[0],a[1])}
  return{init,load,play,start(){on=true;init();if(ac)music()},stop(d=1){on=false;if(!song)return;const l=song;song=null;l.g.gain.cancelScheduledValues(ac.currentTime);l.g.gain.setTargetAtTime(0,ac.currentTime,d/4);l.s.stop(ac.currentTime+d*1.5)},mute(q){quiet=q;if(mu)mu.gain.setTargetAtTime(q?0:.5,ac.currentTime,.1)}}}
