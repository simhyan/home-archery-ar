/* 태블릿 두 대 잇기 (독립 스크립트, 몬스터 놀이 jw-ar.js가 씀). 끄기: ?duo=0
   - 초대 숫자 6자리(또는 그 숫자가 든 QR)로 서로를 찾음. 찾을 때만 공개 중계소(MQTT)에 암호로 감싼 연결 쪽지를 남김: 이름·기록·카메라 영상은 보내지 않음.
   - 이어지면 중계소를 닫고 태블릿끼리 바로(WebRTC 데이터) 주고받음. 글자 대화 기능 없음. 아무것도 저장하지 않음. */
(function(W){'use strict';
if(W.JWDuo||/[?&]duo=0\b/.test(location.search))return;
var HUB=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'];
var ICE=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}];
var enc=new TextEncoder(),dec=new TextDecoder();
function ok(){return !!(W.RTCPeerConnection&&W.WebSocket&&W.crypto&&crypto.subtle)}
function rid(n){var a=new Uint8Array(n||8);crypto.getRandomValues(a);return Array.from(a,function(x){return (x%36).toString(36)}).join('')}
/* ── 쪽지 중계: 여러 곳에 같이 보내고, 같은 쪽지는 한 번만 받음 ── */
function str(s){var b=enc.encode(s);return [b.length>>8,b.length&255].concat(Array.from(b))}
function pack(h,b){var n=b.length,l=[],d;do{d=n%128;n=Math.floor(n/128);l.push(n?d|128:d)}while(n);var o=new Uint8Array(1+l.length+b.length);o[0]=h;o.set(l,1);o.set(b,1+l.length);return o}
function hub(code,onMsg,onUp,onDown){var me=rid(10),seen={},ws=[],dead=false,key,topic,up=0,live=0,ping;
  function pub(o){if(!key||dead)return;o.f=me;o.i=rid(8);var iv=crypto.getRandomValues(new Uint8Array(12));
    crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,enc.encode(JSON.stringify(o))).then(function(c){c=new Uint8Array(c);var t=str(topic),b=new Uint8Array(t.length+12+c.length);b.set(t);b.set(iv,t.length);b.set(c,t.length+12);var p=pack(0x30,b);ws.forEach(function(w){if(w.up&&w.readyState===1)w.send(p)})}).catch(function(){})}
  function got(d){var i=1,n=0,s=1,x;do{x=d[i++];n+=(x&127)*s;s*=128}while(x&128);var tl=d[i]*256+d[i+1],body=d.slice(i+2+tl,i+n);if(body.length<30||body.length>20000)return;
    crypto.subtle.decrypt({name:'AES-GCM',iv:body.slice(0,12)},key,body.slice(12)).then(function(b){var o=JSON.parse(dec.decode(b));if(dead||!o||o.f===me||seen[o.i])return;seen[o.i]=1;if(o.to&&o.to!==me)return;onMsg(o)}).catch(function(){})}
  crypto.subtle.digest('SHA-256',enc.encode('jwqz-duo-1:'+code)).then(function(h){h=new Uint8Array(h);topic='jwqz1/'+Array.from(h.slice(0,10),function(x){return ('0'+x.toString(16)).slice(-2)}).join('');
    return crypto.subtle.digest('SHA-256',enc.encode('jwqz-key-1:'+code))}).then(function(k){return crypto.subtle.importKey('raw',k,'AES-GCM',false,['encrypt','decrypt'])}).then(function(k){key=k;if(dead)return;
    HUB.forEach(function(u){var w;try{w=new WebSocket(u,'mqtt')}catch(e){return}live++;w.binaryType='arraybuffer';ws.push(w);
      w.onopen=function(){w.send(pack(0x10,str('MQTT').concat([4,2,0,60],str('jwqz'+rid(12)))))};
      w.onmessage=function(e){var d=new Uint8Array(e.data),t=d[0]>>4;if(t===2&&!d[3])w.send(pack(0x82,[0,1].concat(str(topic),[0])));else if(t===9&&d[4]<3){w.up=true;if(!up++)onUp()}else if(t===3)got(d)};
      w.onclose=function(){live--;if(w.up){w.up=false;up--}if(!dead&&!live)onDown()}});
    ping=setInterval(function(){ws.forEach(function(w){if(w.up&&w.readyState===1)w.send(new Uint8Array([0xC0,0]))})},40000);if(!live)onDown()}).catch(function(){if(!dead)onDown()});
  return {me:me,pub:pub,stop:function(){dead=true;clearInterval(ping);ws.forEach(function(w){try{w.close()}catch(e){}})}}}
/* ── 둘 사이의 줄 ── cb: code(숫자) open() msg(o) close() fail(까닭) */
function gather(pc){return new Promise(function(r){if(pc.iceGatheringState==='complete')return r();var t=setTimeout(r,2500);pc.addEventListener('icegatheringstatechange',function(){if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})})}
function link(code,host,cb){var h,pc=null,ch=null,opened=false,over=false,last=0,timer=0,again=0,wait=0,peer='',since=0,answer=null,L;
  function stop(why){if(over)return;over=true;clearInterval(timer);clearInterval(again);clearTimeout(wait);if(h)h.stop();var p=pc,c=ch;setTimeout(function(){try{c&&c.close()}catch(e){}try{p&&p.close()}catch(e){}},opened?250:0);if(why==='me')return;if(opened)cb.close();else cb.fail(why)}
  function wire(c){ch=c;c.onopen=function(){if(over||opened)return;opened=true;clearInterval(again);clearTimeout(wait);h.stop();last=Date.now();timer=setInterval(function(){L.send({k:'.'});if(Date.now()-last>10000)stop('lost')},1000);cb.open()};
    c.onmessage=function(e){if(over)return;last=Date.now();if(typeof e.data!=='string'||e.data.length>8000)return;var o;try{o=JSON.parse(e.data)}catch(x){return}if(!o||typeof o!=='object'||o.k==='.')return;if(o.k==='bye')return stop('bye');cb.msg(o)};
    c.onclose=function(){if(ch===c&&opened)stop('lost')}}
  function fresh(){if(pc)try{pc.close()}catch(e){}pc=new RTCPeerConnection({iceServers:ICE});var p=pc;p.onconnectionstatechange=function(){if(p===pc&&p.connectionState==='failed'&&opened)stop('lost')};return p}
  function msg(o){if(over||opened)return;
    if(host&&o.t==='offer'&&typeof o.s==='string'){if(o.f===peer&&o.n===since){if(answer)h.pub({t:'answer',to:peer,n:since,s:answer});return}
      peer=o.f;since=o.n;answer=null;var p=fresh(),n=o.n;p.ondatachannel=function(e){if(p===pc)wire(e.channel)};
      p.setRemoteDescription({type:'offer',sdp:o.s}).then(function(){return p.createAnswer()}).then(function(a){return p.setLocalDescription(a)}).then(function(){return gather(p)}).then(function(){if(p!==pc||over)return;answer=p.localDescription.sdp;h.pub({t:'answer',to:o.f,n:n,s:answer})}).catch(function(e){console.warn('duo',e);peer=''})}
    else if(!host&&o.t==='answer'&&o.n===since&&pc&&pc.signalingState==='have-local-offer')pc.setRemoteDescription({type:'answer',sdp:o.s}).catch(function(e){console.warn('duo',e)})}
  function up(){if(over)return;if(host)return cb.code(code);var p=fresh();since=rid(6);wire(p.createDataChannel('jw'));
    p.createOffer().then(function(o){return p.setLocalDescription(o)}).then(function(){return gather(p)}).then(function(){if(over)return;var s=function(){if(p.signalingState==='have-local-offer')h.pub({t:'offer',n:since,s:p.localDescription.sdp})};s();again=setInterval(s,2500)}).catch(function(){stop('net')})}
  L={code:code,host:host,send:function(o){if(!over&&opened&&ch.readyState==='open'&&ch.bufferedAmount<60000)try{ch.send(JSON.stringify(o))}catch(e){}},close:function(){L.send({k:'bye'});stop('me')}};
  h=hub(code,msg,up,function(){if(!opened)stop('net')});wait=setTimeout(function(){stop(pc&&pc.remoteDescription?'path':host?'old':'none')},host?600000:22000);return L}
function shut(cb){if(W.JWParent&&JWParent.ok())return null;setTimeout(function(){cb.fail('ask')},0);return {send:function(){},close:function(){}}}/* 부모님이 켜기 전에는 바깥에 닿지 않음 */
function host(cb){var q=shut(cb);if(q)return q;var a=new Uint32Array(1);crypto.getRandomValues(a);return link(String(100000+a[0]%900000),true,cb)}
function join(code,cb){return shut(cb)|| link(String(code),false,cb)}
/* ── QR (바이트 방식, 오류 정정 L, 4~5판) ── */
var EX=[],LG=[];(function(){for(var i=0,x=1;i<255;i++){EX[i]=x;LG[x]=i;x<<=1;if(x>255)x^=285}for(i=255;i<512;i++)EX[i]=EX[i-255]})();
function rs(d,n){var g=[1],i,j,r;for(i=0;i<n;i++){var t=g.concat([0]);for(j=0;j<g.length;j++)t[j+1]^=EX[LG[g[j]]+i];g=t}r=d.concat(new Array(n).fill(0));for(i=0;i<d.length;i++){var c=r[i];if(c)for(j=0;j<g.length;j++)r[i+j]^=EX[LG[g[j]]+LG[c]]}return r.slice(d.length)}
function matrix(text){var b=Array.from(enc.encode(text)),v=b.length<=78?4:5,cap=v===4?80:108,ec=v===4?20:26,N=17+4*v,bits=[],i,j,k;if(b.length>106)throw Error('qr');
  function put(x,n){for(var q=n-1;q>=0;q--)bits.push(x>>q&1)}put(4,4);put(b.length,8);b.forEach(function(x){put(x,8)});put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
  var d=[];for(i=0;i<bits.length;i+=8)d.push(parseInt(bits.slice(i,i+8).join(''),2));for(i=0;d.length<cap;i++)d.push(i%2?17:236);var all=d.concat(rs(d,ec)),S=[];all.forEach(function(x){for(var q=7;q>=0;q--)S.push(x>>q&1)});
  var M=[],F=[];for(i=0;i<N;i++){M.push(new Array(N).fill(0));F.push(new Array(N).fill(false))}
  function set(y,x,c){if(y>=0&&x>=0&&y<N&&x<N){M[y][x]=c?1:0;F[y][x]=true}}
  [[3,3],[3,N-4],[N-4,3]].forEach(function(c){for(var y=-4;y<=4;y++)for(var x=-4;x<=4;x++){var m=Math.max(Math.abs(x),Math.abs(y));set(c[0]+y,c[1]+x,m!==2&&m!==4)}});
  for(i=8;i<N-8;i++){set(6,i,i%2===0);set(i,6,i%2===0)}for(i=-2;i<=2;i++)for(j=-2;j<=2;j++)set(N-7+i,N-7+j,Math.max(Math.abs(i),Math.abs(j))!==1);
  function fmt(mk){var x=8|mk,r=x;for(var q=0;q<10;q++)r=r<<1^(r>>9)*1335;var f=(x<<10|r)^21522,g=function(n){return f>>n&1};for(q=0;q<=5;q++)set(q,8,g(q));set(7,8,g(6));set(8,8,g(7));set(8,7,g(8));for(q=9;q<15;q++)set(8,14-q,g(q));for(q=0;q<8;q++)set(8,N-1-q,g(q));for(q=8;q<15;q++)set(N-15+q,8,g(q));set(N-8,8,1)}fmt(0);
  var pos=[],upw=true;for(var r=N-1;r>0;r-=2){if(r===6)r=5;for(k=0;k<N;k++)for(j=0;j<2;j++){var y=upw?N-1-k:k;if(!F[y][r-j])pos.push([y,r-j])}upw=!upw}
  var mask=[function(y,x){return (y+x)%2},function(y){return y%2},function(y,x){return x%3},function(y,x){return (y+x)%3},function(y,x){return ((y>>1)+Math.floor(x/3))%2},function(y,x){return y*x%2+y*x%3},function(y,x){return (y*x%2+y*x%3)%2},function(y,x){return ((y+x)%2+y*x%3)%2}],best=null,bs=1e9;
  mask.forEach(function(f,n){pos.forEach(function(p,q){M[p[0]][p[1]]=(S[q]||0)^(f(p[0],p[1])===0?1:0)});fmt(n);var s=0,dk=0,y,x,a,run;for(a=0;a<2;a++)for(y=0;y<N;y++)for(x=run=1;x<N;x++){if((a?M[x][y]===M[x-1][y]:M[y][x]===M[y][x-1])){run++;if(run===5)s+=3;else if(run>5)s++}else run=1}
    for(y=0;y<N;y++)for(x=0;x<N;x++){dk+=M[y][x];if(y&&x&&M[y][x]===M[y-1][x]&&M[y][x]===M[y][x-1]&&M[y][x]===M[y-1][x-1])s+=3}s+=Math.floor(Math.abs(dk/N/N-.5)*20)*10;if(s<bs){bs=s;best=M.map(function(q){return q.slice()})}});return best}
function qr(text,px){var m=matrix(text),n=m.length+8,k=Math.max(4,Math.floor((px||360)/n)),c=document.createElement('canvas'),x=c.getContext('2d');c.width=c.height=n*k;x.fillStyle='#fff';x.fillRect(0,0,n*k,n*k);x.fillStyle='#000';m.forEach(function(r,y){r.forEach(function(v,i){if(v)x.fillRect((i+4)*k,(y+4)*k,k,k)})});return c}
function url(code){var l=location;return (/^https?:$/.test(l.protocol)&&!/^(localhost|appassets)/.test(l.hostname)?l.origin+l.pathname.replace(/index\.html$/,''):'https://simhyan.github.io/home-archery-ar/quiz-test/')+'?join='+code}
function read(t){var m=/[?&]join=(\d{6})\b/.exec(t)||/^\s*(\d{6})\s*$/.exec(t);return m?m[1]:''}
W.JWDuo={ok:ok,host:host,join:join,qr:qr,url:url,read:read};
})(window);
