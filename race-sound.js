// 말 경주의 소리: 말발굽, 박차, 부스터, 콧김, 관중, 바람, 두 겹 음악
const LOOP=29.09091;
const AT={hoof0:[.2,.4],hoof1:[.75,.4],hoof2:[1.3,.4],hoof3:[1.85,.4],spur0:[2.4,.75],spur1:[3.3,.75],boost:[4.2,2.4],neigh:[6.75,2],neigh2:[8.9,1.45],snort0:[10.5,.7],snort1:[11.35,.8],shoe:[12.3,1.2],full:[13.65,1.4],mud:[15.2,.6],bump:[15.95,.45],gate:[16.55,1.7],ready:[18.4,.6],go:[19.15,1.4],cheer:[20.7,3.8],win:[24.65,5.1],lose:[29.9,2.8]};
const MANY={hoof:4,spur:2,snort:2};
export function createRaceSound(getAc){
  let ac=null,buf={},raw=null,fx,mu,wind=null,layers=null,on=false,quiet=false,lv=0,last={};
  try{quiet=localStorage.getItem('archery-music')==='off'}catch{}
  const fetchAll=()=>raw??=Promise.all(['horse','race','last'].map(async n=>[n,await(await fetch(`snd/${n}.m4a`)).arrayBuffer()])).catch(()=>{raw=null;return[]});
  function init(){const a=getAc();if(!a||ac===a)return;ac=a;const out=ac.createDynamicsCompressor();out.threshold.value=-13;out.ratio.value=5;out.attack.value=.003;out.release.value=.16;out.connect(ac.destination);
    fx=ac.createGain();fx.gain.value=1;fx.connect(out);mu=ac.createGain();mu.gain.value=quiet?0:.7;mu.connect(out);
    const n=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=b*.97+(Math.random()*2-1)*.03;d[i]=b*6}
    const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=n;s.loop=true;f.type='bandpass';f.frequency.value=500;f.Q.value=.5;g.gain.value=0;s.connect(f).connect(g).connect(fx);s.start();wind={f,g};
    fetchAll().then(l=>l.forEach(([k,b])=>ac.decodeAudioData(b.slice(0),x=>{buf[k]=x;if(on)music()},()=>{})))}
  function music(){if(layers||!buf.race||!buf.last)return;const t=ac.currentTime+.05;layers={};for(const n of['race','last']){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.loop=true;s.loopStart=.1;s.loopEnd=.1+LOOP;g.gain.value=0;s.connect(g).connect(mu);s.start(t,.2);layers[n]={s,g}}layers.race.g.gain.setTargetAtTime(1,t,.4);layers.last.g.gain.setTargetAtTime(lv,t,.4)}
  return{init,load:fetchAll,
    play(k,{gain=1,rate=1,pan=0,at=0,gap=0}={}){if(!ac||!buf.horse)return;const now=ac.currentTime;if(gap&&now-(last[k]??-9)<gap)return;last[k]=now;const n=MANY[k],a=AT[n?k+Math.floor(Math.random()*n):k];if(!a)return;
      const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf.horse;s.playbackRate.value=rate*(n?.95+Math.random()*.1:1);g.gain.value=gain;let o=s.connect(g);if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));o=o.connect(p)}o.connect(fx);s.start(now+at,a[0],a[1])},
    blow(v){if(wind){wind.g.gain.setTargetAtTime(v*.5,ac.currentTime,.15);wind.f.frequency.setTargetAtTime(350+900*v,ac.currentTime,.2)}},
    last(v){if(v!==lv){lv=v;layers?.last.g.gain.setTargetAtTime(v,ac.currentTime,.6)}},
    start(){on=true;lv=0;init();if(ac)music()},
    stop(d=1){on=false;lv=0;if(wind)wind.g.gain.setTargetAtTime(0,ac.currentTime,.2);if(!layers)return;const l=layers;layers=null;for(const n in l){l[n].g.gain.cancelScheduledValues(ac.currentTime);l[n].g.gain.setTargetAtTime(0,ac.currentTime,d/4);l[n].s.stop(ac.currentTime+d*1.5)}},
    mute(q){quiet=q;if(mu)mu.gain.setTargetAtTime(q?0:.7,ac.currentTime,.1)}}}
