// 둘이 하기: 방 번호로 두 휴대폰을 바로 잇는다
const PRE='uridongne-a5-';
export function createNet({onOpen,onJoin,onMsg,onLeave}){let peer=null,con=null,closed=true,beat=0,seen=0;const N={on:false,host:true,code:'',wait:false};
 const lib=()=>import('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/+esm').then(m=>m.Peer||m.default.Peer||m.default);
 const tx=m=>{try{if(con?.open)con.send(m)}catch(e){}};
 const gone=()=>{if(!con)return;const c=con;con=null;const was=N.on;N.on=false;clearInterval(beat);try{c.close()}catch(e){}if(N.host&&!closed)N.wait=true;if(was)onLeave()};
 const live=c=>{con=c;seen=performance.now();N.on=true;N.wait=false;clearInterval(beat);beat=setInterval(()=>{tx({t:'hi'});if(performance.now()-seen>12000)gone()},2000)};
 const hear=c=>{c.on('data',m=>{if(c!==con)return;seen=performance.now();if(m&&typeof m=='object'&&m.t!='hi')try{onMsg(m)}catch(e){console.warn(e)}});c.on('close',()=>c===con&&gone());c.on('error',()=>c===con&&gone())};
 N.open=async()=>{N.close();closed=false;N.host=true;const Peer=await lib();await new Promise((ok,no)=>{let n=0;const tm=setTimeout(()=>no({type:'timeout'}),15000),go=()=>{N.code=String(10000+Math.floor(Math.random()*90000));peer=new Peer(PRE+N.code);peer.on('open',()=>{clearTimeout(tm);ok()});peer.on('disconnected',()=>{if(!closed)setTimeout(()=>{try{if(!closed)peer.reconnect()}catch(e){}},1500)});peer.on('error',e=>{if(e.type=='unavailable-id'&&n++<4){peer.destroy();go()}else{clearTimeout(tm);no(e)}});
   peer.on('connection',c=>{c.on('open',()=>{if(con){c.send({t:'full'});setTimeout(()=>c.close(),600);return}live(c);hear(c);onJoin()})})};go()});N.wait=true;onOpen(N.code)};
 N.join=async code=>{N.close();closed=false;N.host=false;N.code=code;const Peer=await lib();await new Promise((ok,no)=>{const tm=setTimeout(()=>no({type:'timeout'}),15000);peer=new Peer();peer.on('error',e=>{clearTimeout(tm);no(e)});peer.on('open',()=>{const c=peer.connect(PRE+code,{reliable:true});c.on('open',()=>{clearTimeout(tm);live(c);hear(c);ok()})})})};
 N.close=()=>{closed=true;gone();N.wait=false;try{peer?.destroy()}catch(e){}peer=null;N.host=true;N.code=''};N.send=tx;return N}
