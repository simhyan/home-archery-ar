/* 부모님 확인 (독립 스크립트): 둘이 하기처럼 바깥 서버와 이어지는 놀이는 부모님이 켜기 전에는 한 번도 바깥에 닿지 않음.
   JWParent.ok() 켜져 있는지 · JWParent.ask(다음) 알림과 어른 확인을 보여 주고 켜지면 다음(true), 그만두면 다음(false) · JWParent.off() 다시 끄기.
   허락은 이 기기에만 저장. 결투장 창(iframe)도 parent.JWParent로 같이 씀 */
(function(W){'use strict';
if(W.JWParent)return;var D=document,K='jw_parent_net_v1',root=null,mem=false,miss=0,hold=0;
function ok(){try{var v=JSON.parse(localStorage.getItem(K)||'null');return !!(v&&v.on===1)}catch(e){return mem}}
function set(v){mem=v;try{v?localStorage.setItem(K,JSON.stringify({on:1,at:Date.now()})):localStorage.removeItem(K)}catch(e){}}
var CSS='#jwPar{position:fixed;inset:0;z-index:2147483646;background:#2b5a86cc;display:flex;align-items:center;justify-content:center;padding:12px;font-family:Jua,"Malgun Gothic",sans-serif;color:#23405f;user-select:none;-webkit-user-select:none}#jwPar *{box-sizing:border-box}#jwPar button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}#jwPar button:active{transform:translateY(3px)}#jwPar button:focus-visible{outline:4px solid #1f6feb;outline-offset:2px}'+
'#jwPar .pc{width:min(820px,100%);max-height:100%;overflow:auto;background:#fff;border-radius:32px;padding:22px 28px;box-shadow:0 14px 40px #0005}#jwPar h2{margin:0 0 8px;font-size:32px;line-height:1.25;text-align:center;word-break:keep-all}#jwPar p{margin:8px 0;font-size:21px;line-height:1.5;word-break:keep-all}#jwPar ul{margin:6px 0;padding:0;list-style:none}#jwPar li{font-size:19px;line-height:1.45;padding:9px 14px;border-radius:16px;background:#eef7ff;margin:7px 0;word-break:keep-all}#jwPar li b{color:#1766b3;font-weight:400}#jwPar li.no{background:#eefbe9}#jwPar li.no b{color:#1d7a3a}'+
'#jwPar .go{display:flex;gap:12px;margin-top:14px}#jwPar .go button{flex:1;min-height:70px;border:0;border-radius:24px;font-size:24px;background:#e4eefa}#jwPar .go .y{background:#ffc233;box-shadow:0 5px 0 #d99310;color:#4a2b00}'+
'#jwPar .row{display:flex;gap:24px;align-items:center;justify-content:center;flex-wrap:wrap}#jwPar .q{font-size:44px;text-align:center;line-height:1.3;white-space:nowrap}#jwPar .a{display:inline-block;min-width:120px;height:66px;border-radius:18px;border:4px solid #8cc4f5;background:#f5fbff;line-height:58px;padding:0 10px}#jwPar .key{display:grid;grid-template-columns:repeat(4,72px);gap:9px}#jwPar .key button{height:60px;border:0;border-radius:18px;background:#e4eefa;font-size:28px;padding:0}#jwPar .key .y{background:#ffc233;color:#4a2b00;font-size:22px}#jwPar .m{min-height:30px;text-align:center;color:#c2410c}'+
'@media(max-height:520px){#jwPar .pc{padding:12px 20px}#jwPar h2{font-size:25px}#jwPar p,#jwPar li{font-size:16px;margin:3px 0;line-height:1.35}#jwPar li{padding:4px 12px}#jwPar .go{margin-top:8px}#jwPar .go button{min-height:50px}#jwPar .key button{height:50px}}@media(max-width:480px){#jwPar .pc{padding:16px}#jwPar h2{font-size:26px}#jwPar p,#jwPar li{font-size:18px}#jwPar .go button{font-size:20px}#jwPar .key{grid-template-columns:repeat(4,62px)}}';
function ask(cb){if(ok())return cb(true);if(root)return;var s=D.getElementById('jwParCss');if(!s){s=D.createElement('style');s.id='jwParCss';s.textContent=CSS;D.head.append(s)}
  root=D.createElement('div');root.id='jwPar';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');D.body.append(root);
  var x=0,y=0,t='',esc=function(e){if(e.key==='Escape')end(false)};
  function end(v){D.removeEventListener('keydown',esc,true);root&&root.remove();root=null;cb(v)}
  D.addEventListener('keydown',esc,true);
  ['pointerdown','touchstart','keydown'].forEach(function(n){root.addEventListener(n,function(e){e.stopPropagation()})});
  function first(){root.innerHTML='<div class="pc"><h2>👨‍👩‍👧 부모님을 불러 주세요!</h2><p style="text-align:center">친구 태블릿과 이어서 노는 놀이예요. 부모님이 읽고 켜 주시면 할 수 있어요.</p>'+
    '<ul><li><b>무엇이 바깥으로 나가나요?</b> 두 기기를 찾는 데 쓰는 숫자 여섯 자리, 기기의 인터넷 주소, 놀이 움직임. 결투장에서는 아이가 지은 짧은 별명도 친구에게 보여요.</li>'+
    '<li><b>어디를 거치나요?</b> 두 기기를 이어 주는 바깥 서버(PeerJS, EMQX, HiveMQ, Mosquitto, 구글, 클라우드플레어)를 거쳐요.</li>'+
    '<li class="no"><b>보내지 않는 것</b> 학습 기록, 카메라 화면, 사진, 목소리. 글자로 이야기하는 기능은 없어요.</li>'+
    '<li class="no"><b>누구와 하나요?</b> 숫자나 QR을 서로 알려 준 친구하고만 이어져요. 모르는 사람을 찾아 주지 않아요. 아이에게 “아는 친구하고만 하자”고 말해 주세요.</li></ul>'+
    '<div class="go"><button data-x="no">안 할래요</button><button class="y" data-x="next">부모님이 읽었어요</button></div></div>'}
  function second(m){x=12+Math.floor(Math.random()*8)*1+Math.floor(Math.random()*7)*10;if(x%10<2)x+=3;y=6+Math.floor(Math.random()*4);t='';
    root.innerHTML='<div class="pc"><h2>어른 확인</h2><p style="text-align:center">부모님이 직접 답을 눌러 주세요.</p><div class="row"><div class="q">'+x+' × '+y+' =<br><span class="a"></span></div><div class="key">'+['1','2','3','⌫','4','5','6','0','7','8','9','켜기'].map(function(k){return '<button data-k="'+k+'"'+(k==='켜기'?' class="y"':k==='⌫'?' aria-label="지우기"':'')+'>'+k+'</button>'}).join('')+'</div></div><p class="m">'+(m||'')+'</p><div class="go"><button data-x="no">안 할래요</button></div></div>'}
  root.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var a=b.dataset.x,k=b.dataset.k;if(a==='no')return end(false);if(a==='next')return second();if(!k)return;
    if(k==='⌫')t=t.slice(0,-1);else if(k==='켜기'){var left=Math.ceil((hold-Date.now())/1000);if(left>0){root.querySelector('.m').textContent=left+'초 뒤에 다시 해 주세요.';return}if(!t)return;if(+t===x*y){miss=0;set(true);return end(true)}if(++miss>=3){miss=0;hold=Date.now()+30000}return second('답이 달라요. 새 문제로 다시 해 주세요.')}else if(t.length<4)t+=k;
    root.querySelector('.a').textContent=t});
  first()}
W.JWParent={ok:ok,ask:ask,off:function(){set(false)}};
})(window);
