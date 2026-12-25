// 여러 폰 연결(내리막 net.js를 옮겨 씀). 방장 폰에 다른 폰이 바로 붙는다
import { keep } from './load.js?v=0.31.0';
const PRE='gukdae-v1-';
export function createNet({onOpen,onMsg,onLeave,onFail,hello=()=>({}),pre=PRE}){
  let peer=null,host=false,conns=new Map(),up=null,code='',beat=0,closed=false,seen=0;
  const pid=Math.random().toString(36).slice(2,10);
  // 한 번 못 받은 모듈은 브라우저가 실패를 기억하기도 해서, 두 번째부터는 같은 판의 한 파일짜리를 받는다
  const CDN='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/';
  const lib=()=>keep('peerjs',n=>n?new Promise((ok,no)=>{const s=document.createElement('script');s.src=CDN+'dist/peerjs.min.js';s.onload=()=>window.Peer?ok(window.Peer):no(new Error('peerjs'));s.onerror=no;document.head.append(s)}):import(CDN+'+esm').then(m=>m.Peer||m.default.Peer||m.default),5);
  let turn=0;   // 받는 사이에 뒤로 가거나 다시 누르면 앞의 것은 그만둔다
  const tx=(c,m)=>{try{if(c.open)c.send(m)}catch{}};
  const drop=(id,c)=>{if(conns.get(id)!==c)return;conns.delete(id);try{c.conn.close()}catch{}onLeave(id)};
  const lost=()=>{if(!closed){close();onFail('연결이 끊겼습니다. 같은 번호로 다시 들어가 주세요.')}};
  const start=()=>{clearInterval(beat);beat=setInterval(()=>{const now=Date.now();
    if(host)for(const[id,c]of[...conns]){if(now-c.seen>15000)drop(id,c);else tx(c.conn,{t:'hi'})}
    else if(up){tx(up,{t:'hi'});if(now-seen>15000)lost()}},3000)};
  async function open(want=''){ // want: 다른 화면에서 쓰던 방 번호를 이어 쓴다
    closed=false;host=true;const my=++turn,Peer=await lib();if(my!==turn)return;
    await new Promise((ok,no)=>{let tries=0;const go=()=>{
      code=want&&!tries?want:String(10000+Math.floor(Math.random()*90000));peer=new Peer(pre+code);
      peer.on('open',ok);
      peer.on('disconnected',()=>{if(!closed)setTimeout(()=>{try{if(!closed)peer.reconnect()}catch{}},1500)});
      peer.on('error',e=>{if(e.type==='unavailable-id'&&tries++<4){peer.destroy();go()}else no(e)});
      peer.on('connection',c=>{let id=null,rec=null;
        c.on('data',m=>{if(!m||typeof m!=='object')return;
          if(m.t==='join'&&!id&&typeof m.pid==='string'){
            id=m.pid.slice(0,20);const old=conns.get(id);rec={conn:c,seen:Date.now()};conns.set(id,rec);
            if(old)try{old.conn.close()}catch{}
            onMsg(id,m);return}
          if(!id)return;rec.seen=Date.now();if(m.t!=='hi')onMsg(id,m)});
        c.on('close',()=>id&&drop(id,rec))})};go()});
    start();onOpen(code)}
  async function join(c){
    closed=false;host=false;code=c;const my=++turn,Peer=await lib();if(my!==turn)return;
    await new Promise((ok,no)=>{const tm=setTimeout(()=>no({type:'timeout'}),15000);peer=new Peer();
      peer.on('error',e=>{clearTimeout(tm);no(e)});
      peer.on('open',()=>{if(up)return;up=peer.connect(pre+c,{reliable:true});seen=Date.now();
        up.on('open',()=>{clearTimeout(tm);onOpen(code);tx(up,{...hello(),t:'join',pid});ok()});
        up.on('data',m=>{seen=Date.now();if(m&&typeof m==='object'&&m.t!=='hi')onMsg('host',m)});
        up.on('close',lost)})});
    start()}
  function close(){closed=true;turn++;clearInterval(beat);const p=peer;peer=null;up=null;conns.clear();host=false;code='';try{p?.destroy()}catch{}}
  return{pid,open,join,close,
    send:m=>up&&tx(up,m),
    all:(m,but)=>{for(const[id,c]of conns)if(id!==but)tx(c.conn,m)},
    to:(id,m)=>{const c=conns.get(id);if(c)tx(c.conn,m)},
    get isHost(){return host},get on(){return!!peer},get code(){return code}};
}
