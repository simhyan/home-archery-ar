'use strict';
/* 소리: 녹음 없이 그 자리에서 만든다. 수치는 제미나이 조사(조사_소리_제미나이.md)를 바탕으로 함 */
const SFX=(()=>{
  let ctx,master,mbus,rev,nBuf,on=true,vol=1;
  const j=(v,p=.08)=>v*(1+(Math.random()*2-1)*p);
  const init=()=>{
    if(!ctx){
      ctx=new(window.AudioContext||window.webkitAudioContext)();
      const comp=ctx.createDynamicsCompressor();comp.threshold.value=-7;comp.ratio.value=5;comp.knee.value=6;comp.attack.value=.002;comp.release.value=.12;
      const out=ctx.createGain();out.gain.value=.85;mbus=ctx.createGain();mbus.gain.value=.72;crowd();mbus.connect(ctx.destination);comp.connect(out).connect(ctx.destination);master=comp;
      nBuf=ctx.createBuffer(1,ctx.sampleRate*1.5,ctx.sampleRate);
      const d=nBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
      const len=Math.floor(ctx.sampleRate*.5),ir=ctx.createBuffer(2,len,ctx.sampleRate);
      for(let c=0;c<2;c++){const ch=ir.getChannelData(c);let lp=0;for(let i=0;i<len;i++){lp=lp*.65+(Math.random()*2-1)*.35;ch[i]=lp*Math.pow(1-i/len,2.8)}}
      rev=ctx.createConvolver();rev.buffer=ir;
      const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=260;rev.connect(hp).connect(master);
    }
    if(ctx.state==='suspended')ctx.resume();
    return ctx;
  };
  const route=(node,send,pan)=>{
    let out=node;
    if(pan){out=ctx.createStereoPanner();out.pan.value=pan;node.connect(out)}
    out.connect(master);
    if(send>0){const s=ctx.createGain();s.gain.value=send;out.connect(s).connect(rev)}
  };
  const env=(gn,now,a,d,g)=>{gn.gain.setValueAtTime(1e-4,now);gn.gain.linearRampToValueAtTime(g*vol,now+a/1000);gn.gain.exponentialRampToValueAtTime(1e-4,now+(a+d)/1000)};
  const noise=({t=0,type='bandpass',f0=2000,f1,Q=1.5,a=2,d=50,g=.25,send=.08,pan=0})=>{
    if(!on)return;const c=init(),now=c.currentTime+.012+t/1000,s=c.createBufferSource(),f=c.createBiquadFilter(),gn=c.createGain();
    s.buffer=nBuf;s.loop=true;f.type=type;f.Q.value=Q;f.frequency.setValueAtTime(f0,now);
    if(f1)f.frequency.exponentialRampToValueAtTime(f1,now+(a+d)/1000);
    env(gn,now,a,d,g);s.connect(f).connect(gn);route(gn,send,pan);s.start(now,Math.random()*.8);s.stop(now+(a+d)/1000+.02);
  };
  const osc=({t=0,w='sine',f0=440,f1,a=2,d=80,g=.25,lp,send=.1,pan=0})=>{
    if(!on)return;const c=init(),now=c.currentTime+.012+t/1000,o=c.createOscillator(),gn=c.createGain();
    o.type=w;o.frequency.setValueAtTime(f0,now);if(f1)o.frequency.exponentialRampToValueAtTime(f1,now+(a+d)/1000);
    env(gn,now,a,d,g);
    if(lp){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;o.connect(f).connect(gn)}else o.connect(gn);
    route(gn,send,pan);o.start(now);o.stop(now+(a+d)/1000+.02);
  };
  /* 관중: 야구·축구에서 쓰는 실제 녹음. [시작, 길이] */
  let cb=null,cries=[],crowdOn=false;
  const CROWD={roar:[[.1,9.69],[9.95,8.49],[18.6,8.69]],cheer:[[27.45,5.49],[33.1,5.79],[39.05,5.39]],ooh:[[55.4,3.49]]};
  function crowd(){if(crowdOn)return;crowdOn=true;fetch('../snd/cheers.m4a?v=101').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>cb=b).catch(()=>{crowdOn=false})}
  const cry=(k,g,t=0,rate=1)=>{
    if(!on||!cb)return;const now=ctx.currentTime+t,l=CROWD[k],[a,d]=l[rnd(l.length)],s=ctx.createBufferSource(),gn=ctx.createGain();
    s.buffer=cb;s.playbackRate.value=rate;gn.gain.value=g;s.connect(gn).connect(master);s.start(now,a,d);cries.push(gn);
    mbus.gain.setTargetAtTime(.22,now,.1);mbus.gain.setTargetAtTime(.72,now+d*.7,.8);
  };
  /* 다음 판이 시작되면 함성이 잦아든다 */
  const hush=()=>{if(!ctx)return;cries.forEach(g=>g.gain.setTargetAtTime(0,ctx.currentTime,.25));cries=[];mbus.gain.cancelScheduledValues(ctx.currentTime);mbus.gain.setTargetAtTime(.72,ctx.currentTime,.4)};
  const S={
    /* 휘리릭: 두 손으로 갈라 쥔 패가 겹쳐 떨어진다 */
    riffle(){let t=0;const n=26;for(let i=0;i<n;i++){const u=i/n,pan=i%2?.25:-.25;noise({t,f0:j(2500+u*1300,.1),Q:1.5,a:.5,d:j(17,.2),g:j(.3+.22*Math.sin(u*Math.PI),.15),pan,send:.05});osc({t,w:'triangle',f0:j(640+u*260,.1),f1:300,a:.5,d:13,g:.1,pan});t+=j(27-13*Math.sin(u*Math.PI),.18)}
      noise({t:t+20,f0:700,f1:3600,Q:.9,a:90,d:170,g:.4,send:.12});noise({t:t+250,f0:2300,Q:1.6,a:1,d:34,g:.5});osc({t:t+250,f0:230,f1:95,a:1,d:60,g:.36})},
    deal(pan=0){noise({f0:j(2100),f1:j(1350),Q:1.1,a:5,d:j(55,.1),g:j(.22,.1),pan});noise({t:j(48,.1),type:'highpass',f0:j(4200),Q:.7,a:1,d:14,g:.12,pan});osc({w:'triangle',f0:j(260),f1:170,d:25,g:.05,pan});noise({f0:j(1000),f1:j(3800),Q:1.2,a:22,d:j(46,.1),g:.2,pan})},
    flip(){const s=j(24,.16);noise({f0:j(950,.1),f1:j(2800,.1),Q:1.4,a:8,d:55,g:.2,send:.1});noise({t:s,f0:j(4800,.1),Q:2.2,a:1,d:18,g:.3,send:.1});osc({t:s,w:'triangle',f0:j(520,.1),f1:210,a:1,d:28,g:.14})},
    /* 착: 담요에 내리치는 소리. 갈라지는 높은 소리, 패의 딱딱한 몸통, 바닥 울림 */
    slap(f=1){noise({type:'highpass',f0:3400,Q:.7,a:.3,d:13,g:j(.8*f),send:.1});noise({f0:j(2300,.07),Q:1.8,a:.4,d:32,g:j(.95*f),send:.14});osc({w:'triangle',f0:j(1380,.07),f1:620,a:.4,d:32,g:.5*f,send:.12});osc({t:1,f0:j(225,.07),f1:70,a:.8,d:95,g:.85*f,send:.08});noise({type:'lowpass',f0:j(1000),Q:.8,a:2,d:70,g:.42*f,send:.1})},
    match(){const t=j(32,.15);noise({t,f0:1900,f1:1300,a:3,d:60,g:.2});osc({t,f0:659.3,d:95,g:.06,send:.18});osc({t,f0:987.8,d:80,g:.035,send:.18})},
    chip(pan=0){const r=j(1,.06);osc({f0:1850*r,a:.5,d:24,g:.13,send:.12,pan});osc({f0:3120*r,a:.5,d:17,g:.08,send:.12,pan});osc({f0:4600*r,a:.5,d:10,g:.04,pan});noise({f0:3400*r,Q:2.2,a:1,d:11,g:.2,pan});osc({t:j(14,.25),f0:320*r,f1:140,a:1,d:24,g:.16,pan})},
    sweep(n=10){noise({f0:900,f1:1900,Q:1.1,a:40,d:340,g:.18,send:.14});let t=10;for(let i=0;i<n;i++){const pan=-.45+.9*i/Math.max(1,n-1),r=j(1,.14),g=.09+.07*Math.sin(i/n*Math.PI);osc({t,f0:1850*r,a:.5,d:j(20,.2),g:g*.8,send:.15,pan});osc({t,f0:3100*r,a:.5,d:j(14,.2),g:g*.5,send:.15,pan});noise({t,f0:3300*r,Q:2,a:1,d:11,g:g*1.1,pan});t+=j(33,.4)}},
    knock(){[0,j(135,.09)].forEach((t,i)=>{const r=j(i?1.06:1,.05),g=i?.85:1;osc({t,f0:235*r,f1:115*r,a:1,d:58,g:.45*g,send:.15});osc({t,w:'triangle',f0:510*r,f1:310*r,a:1,d:28,g:.18*g,send:.15});noise({t,f0:950*r,Q:2,a:1,d:20,g:.22*g})})},
    button(){noise({f0:j(3800,.03),Q:3.2,a:.5,d:10,g:.22,send:.04});osc({w:'triangle',f0:j(980,.03),f1:420,a:.5,d:18,g:.18,send:.04})},
    fold(){noise({f0:2600,f1:900,Q:1.1,a:10,d:120,g:.16})},
    turn(){osc({f0:660,a:2,d:80,g:.09,send:.14});noise({f0:2800,Q:2.5,a:1,d:10,g:.06})},
    go(n=1){const s=2**(Math.min(n-1,5)/12);osc({f0:170,f1:68,d:110,g:.42,send:.14});osc({w:'triangle',f0:330*s,lp:1400,a:8,d:120,g:.2,send:.26});osc({t:75,w:'triangle',f0:495*s,lp:1600,a:8,d:280,g:.26,send:.26});osc({t:75,f0:990*s,a:4,d:240,g:.06,send:.3});noise({f0:1800,f1:3600,a:15,d:90,g:.16,send:.2})},
    stop(){osc({f0:190,f1:62,a:1,d:130,g:.48,send:.2});osc({w:'triangle',f0:523.3,a:3,d:420,g:.18,send:.34});osc({f0:784,a:3,d:380,g:.14,send:.34});osc({f0:1046.5,a:3,d:300,g:.1,send:.34});noise({f0:3200,Q:2.5,a:.5,d:24,g:.24,send:.22})},
    쪽(){noise({f0:2400,Q:2.5,a:1,d:25,g:.28,send:.22});osc({f0:420,f1:980,d:55,g:.3,send:.22});osc({t:60,w:'triangle',f0:880,a:3,d:160,g:.18,send:.24})},
    뻑(){noise({type:'lowpass',f0:750,Q:1.2,d:70,g:.32,send:.18});osc({w:'triangle',f0:185,f1:115,lp:620,a:5,d:150,g:.28,send:.16});osc({t:80,w:'triangle',f0:165,f1:138,a:3,d:220,g:.22,send:.2})},
    따닥(){[0,65].forEach(t=>{noise({t,f0:j(3000,.06),Q:3,a:.5,d:18,g:.4,send:.16});osc({t,f0:240,f1:95,a:1,d:45,g:.35,send:.16})});[659.3,880,1318.5].forEach((f,i)=>osc({t:90+i*35,w:'triangle',f0:f,d:200,g:.15,send:.24}))},
    쓸(){noise({f0:800,f1:4200,Q:1.3,a:25,d:260,g:.28,send:.26});[523.3,659.3,784,1046.5].forEach((f,i)=>osc({t:30+i*55,f0:f,d:220,g:.16,send:.3}))},
    폭탄(){osc({f0:165,f1:62,a:2,d:360,g:.45,send:.22});noise({type:'lowpass',f0:1800,f1:180,Q:.7,a:2,d:380,g:.36,send:.25});[12,67,122].forEach(t=>noise({t,f0:j(2400),Q:2,a:.5,d:24,g:.3}))},
    win(big){cry(big?'roar':'cheer',big?1.15:.95,.12);osc({f0:130.8,a:25,d:750,g:.22,send:.32});osc({w:'triangle',f0:261.6,a:25,d:680,g:.12,send:.34});osc({w:'triangle',f0:196,lp:900,a:20,d:700,g:.12,send:.3});[392,523.3,659.3,784,1046.5].forEach((f,i)=>{const t=i*64,l=i===4;osc({t,w:'triangle',f0:f,lp:1900,a:4,d:l?820:420,g:l?.26:.19,send:.38})});noise({t:310,type:'highpass',f0:6500,a:10,d:180,g:.08,send:.35})},
    lose(big){if(big){ // 쿵 내려앉고, 낮은 현이 미끄러지고, 관중이 탄식한다
        cry('ooh',1.35,.1,.96);cry('ooh',.6,.24,.85);
        [0,420].forEach((t,i)=>{osc({t,f0:i?62:82,f1:i?34:44,a:3,d:900,g:.6,send:.4});noise({t,type:'lowpass',f0:420,f1:90,Q:.8,a:2,d:420,g:.35,send:.4})});
        [[220,207.7],[261.6,246.9],[311.1,277.2],[110,82.4]].forEach(([a,b],i)=>osc({t:60+i*12,w:'sawtooth',f0:a,f1:b/2,lp:760,a:70,d:1900,g:.12,send:.45}));
        return}
      cry('ooh',.6,.1);[[392,0,260],[311.1,130,300],[261.6,270,520]].forEach(([f,t,d])=>osc({t,w:'triangle',f0:f,lp:1200,a:8,d,g:.18,send:.32}));osc({t:270,f0:130.8,f1:123.5,a:20,d:580,g:.2,send:.3})},
    tick(p=1){osc({w:'triangle',f0:1200*p,a:.5,d:22,g:.07})}
  };
  /* 소리마다 크기 맞추기 */
  const VOL={slap:1.5,riffle:1.5,flip:1.6,sweep:1.4,deal:3.4,match:1.2,knock:.7,stop:.8,turn:1.2};
  for(const k in S){const f=S[k];S[k]=(...a)=>{vol=VOL[k]||1;f(...a);vol=1}}
  /* 배경 음악: 화투판은 가야금처럼 뜯는 소리, 포커판은 느린 재즈 건반 */
  let mus=null,musOn=true,plucks={};
  const pluck=f=>{
    if(plucks[f])return plucks[f];
    const sr=ctx.sampleRate,n=Math.round(sr/f),len=Math.floor(sr*1.8),b=ctx.createBuffer(1,len,sr),d=b.getChannelData(0);
    let lp=0;for(let i=0;i<n;i++){lp=lp*.45+(Math.random()*2-1)*.55;d[i]=lp}
    for(let i=n;i<len;i++)d[i]=(d[i-n]+d[i-n+1])*.497;
    const fo=sr*.15|0;for(let i=0;i<fo;i++)d[len-1-i]*=i/fo;
    return plucks[f]=b;
  };
  const N=m=>440*2**((m-69)/12);
  const startMusic=kind=>{
    stopMusic();if(!on||!musOn)return;init();
    const out=ctx.createGain(),sg=ctx.createGain();out.gain.setValueAtTime(1e-4,ctx.currentTime);out.gain.linearRampToValueAtTime(kind==='poker'?.3:.26,ctx.currentTime+2);
    out.connect(mbus);sg.gain.value=.22;out.connect(sg).connect(rev);
    const me=mus={out,kind,timer:0,next:ctx.currentTime+.4,step:0,note:3};
    const tone=(t,f,g,d,w='sine',a=.02,lp=0)=>{const o=ctx.createOscillator(),gn=ctx.createGain();let src=o;if(lp){src=ctx.createBiquadFilter();src.type='lowpass';src.frequency.value=lp;o.connect(src)}o.type=w;o.frequency.value=f;gn.gain.setValueAtTime(1e-4,t);gn.gain.linearRampToValueAtTime(g,t+a);gn.gain.exponentialRampToValueAtTime(1e-4,t+d);src.connect(gn).connect(out);o.start(t);o.stop(t+d+.05)};
    const hiss=(t,g,d,f)=>{const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),gn=ctx.createGain();s.buffer=nBuf;b.type='bandpass';b.frequency.value=f;b.Q.value=.8;gn.gain.setValueAtTime(1e-4,t);gn.gain.linearRampToValueAtTime(g,t+.006);gn.gain.exponentialRampToValueAtTime(1e-4,t+d);s.connect(b).connect(gn).connect(out);s.start(t,Math.random());s.stop(t+d+.02)};
    const CH=[[50,[57,60,64,69]],[43,[53,59,64,69]],[48,[55,59,62,67]],[45,[55,61,64,69]]],SC=[50,52,55,57,59,62,64,67,69,71,74];
    const tick=()=>{
      if(mus!==me)return;
      while(me.next<ctx.currentTime+.6){
        const t=me.next,s=me.step++;
        if(kind==='poker'){
          const b=.78,[r,c]=CH[Math.floor(s/4)%4],q=s%4;
          tone(t,N([r,r+7,r+12,r+(Math.random()<.5?10:7)][q]),.3,b*.95,'triangle',.01,420);
          if(q===0||(q===2&&Math.random()<.45))c.forEach((m,i)=>{const x=t+(q?b*.66:0)+i*.012;tone(x,N(m),.075,2.2,'triangle',.008,1100);tone(x,N(m)*2,.01,.8)});
          hiss(t,.03,.16,8000);if(q%2)hiss(t+b*.66,.018,.08,8500);
          if(Math.random()<.28){const m=c[rnd(4)]+12;tone(t+b*(Math.random()<.5?0:.66),N(m),.05,1.1)}
          me.next+=b;
        }else{
          const b=.36,q=s%12;
          const hit=q===0?1:[3,4,6,9].includes(q)?.55:[7,10].includes(q)?.3:.06;
          if(Math.random()<hit&&s%48<44){
            if(s%48===36)me.note=[0,3,5][rnd(3)];else
            me.note=Math.max(0,Math.min(SC.length-1,me.note+rnd(5)-2+(me.note>7?-1:me.note<2?1:0)));
            const sr=ctx.createBufferSource(),g=ctx.createGain();sr.buffer=pluck(N(SC[me.note]));g.gain.value=q===0?.34:.24;
            sr.playbackRate.setValueAtTime(1,t);if(q===0&&Math.random()<.4){sr.playbackRate.setValueAtTime(1,t+.22);sr.playbackRate.linearRampToValueAtTime(1.02,t+.34);sr.playbackRate.linearRampToValueAtTime(1,t+.5)}
            sr.connect(g).connect(out);sr.start(t);
          }
          if(q===0||q===6){const o=ctx.createOscillator(),gn=ctx.createGain();o.frequency.setValueAtTime(q?150:125,t);o.frequency.exponentialRampToValueAtTime(70,t+.09);gn.gain.setValueAtTime(.26,t);gn.gain.exponentialRampToValueAtTime(1e-4,t+.22);o.connect(gn).connect(out);o.start(t);o.stop(t+.25)}if([4,10].includes(q))hiss(t,.03,.05,2600);
          me.next+=b*j(1,.015);
        }
      }
      me.timer=setTimeout(tick,200);
    };
    tick();
  };
  const stopMusic=()=>{if(!mus)return;const m=mus;mus=null;clearTimeout(m.timer);m.out.gain.cancelScheduledValues(ctx.currentTime);m.out.gain.setTargetAtTime(0,ctx.currentTime,.2);setTimeout(()=>m.out.disconnect(),1500)};
  document.addEventListener('visibilitychange',()=>{if(ctx)document.hidden?ctx.suspend():ctx.resume()});
  return{...S,init,hush,startMusic,stopMusic,
    special(n){({뻑:S.뻑,쪽:S.쪽,따닥:S.따닥,쓸:S.쓸,폭탄:S.폭탄}[n]||S.match)()},
    set(v){on=v;if(!v)stopMusic()},setMusic(v){musOn=v;if(!v)stopMusic()}};
})();
