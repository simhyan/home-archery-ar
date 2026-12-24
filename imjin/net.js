// 여러 폰 연결. 방장 폰이 점수와 차례를 관리하고, 다른 폰은 방장 폰에 바로 연결된다.
const PRE='homearchery-v29-';
export function createNet({onOpen,onMsg,onLeave,onFail,hello=()=>({}),pre=PRE}){
  let peer=null,host=false,conns=new Map(),up=null,code='',beat=0,closed=false,seen=0;
  const pid=Math.random().toString(36).slice(2,10);
  const lib=()=>import('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/+esm').then(m=>m.Peer||m.default.Peer||m.default);
  const tx=(c,m)=>{try{if(c.open)c.send(m)}catch{}};
  const drop=(id,c)=>{if(conns.get(id)!==c)return;conns.delete(id);try{c.conn.close()}catch{}onLeave(id)};
  const lost=()=>{if(!closed){close();onFail('연결이 끊겼습니다. 같은 번호로 다시 들어가 주세요.')}};
  const start=()=>{clearInterval(beat);beat=setInterval(()=>{const now=Date.now();
    if(host)for(const[id,c]of[...conns]){if(now-c.seen>15000)drop(id,c);else tx(c.conn,{t:'hi'})}
    else if(up){tx(up,{t:'hi'});if(now-seen>15000)lost()}},3000)};
  async function open(want=''){ // want: 다른 화면에서 쓰던 방 번호를 이어 쓴다
    closed=false;host=true;const Peer=await lib();
    await new Promise((ok,no)=>{let tries=0;const go=()=>{
      code=want?want:String(10000+Math.floor(Math.random()*90000));peer=new Peer(pre+code);
      peer.on('open',ok);
      peer.on('disconnected',()=>{if(!closed)setTimeout(()=>{try{if(!closed)peer.reconnect()}catch{}},1500)});
      peer.on('error',e=>{if(e.type==='unavailable-id'&&tries++<(want?9:4)){peer.destroy();setTimeout(go,want?1500:0)}else no(e)});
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
    closed=false;host=false;code=c;const Peer=await lib();
    await new Promise((ok,no)=>{const tm=setTimeout(()=>no({type:'timeout'}),15000);peer=new Peer();
      peer.on('error',e=>{clearTimeout(tm);no(e)});
      peer.on('open',()=>{if(up)return;up=peer.connect(pre+c,{reliable:true});seen=Date.now();
        up.on('open',()=>{clearTimeout(tm);onOpen(code);tx(up,{...hello(),t:'join',pid});ok()});
        up.on('data',m=>{seen=Date.now();if(m&&typeof m==='object'&&m.t!=='hi')onMsg('host',m)});
        up.on('close',lost)})});
    start()}
  function close(){closed=true;clearInterval(beat);const p=peer;peer=null;up=null;conns.clear();host=false;code='';try{p?.destroy()}catch{}}
  return{pid,open,join,close,
    send:m=>up&&tx(up,m),
    all:(m,but)=>{for(const[id,c]of conns)if(id!==but)tx(c.conn,m)},
    to:(id,m)=>{const c=conns.get(id);if(c)tx(c.conn,m)},
    get isHost(){return host},get on(){return!!peer},get code(){return code}};
}
