// 오목 규칙과 컴퓨터 상대. 화면과는 무관하다.
// 판은 15×15, 자리 번호는 y*15+x. 둔 순서대로 적은 배열 m 하나로 판을 나타낸다(짝수 번째가 흑).
export const N=15, CELLS=N*N;
const DIRS=[[1,0],[0,1],[1,1],[1,-1]], on=(x,y)=>x>=0&&y>=0&&x<N&&y<N;
export const boardOf=m=>{const b=new Int8Array(CELLS);m.forEach((i,k)=>b[i]=k%2+1);return b};
// i에 놓인 돌로 이어진 다섯 개 이상의 줄(없으면 null)
export function lineAt(b,i){const c=b[i],x=i%N,y=(i/N)|0;if(!c)return null;
  for(const[dx,dy]of DIRS){const l=[i];for(const s of[1,-1])for(let k=1;;k++){const X=x+dx*k*s,Y=y+dy*k*s;if(!on(X,Y)||b[Y*N+X]!==c)break;s>0?l.push(Y*N+X):l.unshift(Y*N+X)}if(l.length>=5)return l}
  return null}
// 그 방향에서 열린 3인가: 한 수 더 두면 양쪽이 빈 4가 되는 줄
function openThree(b,x,y,dx,dy,c){const at=k=>{const X=x+dx*k,Y=y+dy*k;return on(X,Y)?b[Y*N+X]:-1};
  for(let k=-3;k<=3;k++){if(!k||at(k)!==0)continue;
    let lo=0,hi=0;const own=q=>q===k||at(q)===c;while(own(lo-1))lo--;while(own(hi+1))hi++;
    if(hi-lo===3&&k>=lo&&k<=hi&&at(lo-1)===0&&at(hi+1)===0)return true}
  return false}
// 3-3: 열린 3이 한 번에 두 줄 이상 생기는 자리(다섯을 만드는 수는 괜찮다)
export function banned(b,i,c){if(b[i])return false;b[i]=c;const x=i%N,y=(i/N)|0;let n=0;for(const[dx,dy]of DIRS)if(openThree(b,x,y,dx,dy,c))n++;const r=n>1&&!lineAt(b,i);b[i]=0;return r}

// ---------- 컴퓨터 ----------
// 다섯 칸짜리 창마다 흑·백 돌 수를 세어 점수를 매긴다
const WIN=[],OF=Array.from({length:CELLS},()=>[]);
for(let y=0;y<N;y++)for(let x=0;x<N;x++)for(const[dx,dy]of DIRS){if(!on(x+dx*4,y+dy*4))continue;const w=[];for(let k=0;k<5;k++)w.push((y+dy*k)*N+x+dx*k);w.forEach(i=>OF[i].push(WIN.length));WIN.push(w)}
const VAL=[0,1,12,90,700,0], ATK=[1,14,110,900,1e6], DEF=[0,9,70,600,1e5], BIG=1e7;
const NEAR=Array.from({length:CELLS},(_,i)=>{const x=i%N,y=(i/N)|0,a=[];for(let Y=y-2;Y<=y+2;Y++)for(let X=x-2;X<=x+2;X++)if(on(X,Y)&&(X!==x||Y!==y))a.push(Y*N+X);return a});
class Brain{
  constructor(m){this.b=new Int8Array(CELLS);this.c=[null,new Int8Array(WIN.length),new Int8Array(WIN.length)];this.near=new Int16Array(CELLS);this.s=[0,0,0];this.n=0;m.forEach((i,k)=>this.put(i,k%2+1))}
  step(i,c,d){const me=this.c[c],op=this.c[3-c];for(const w of OF[i]){const a=me[w],o=op[w];if(!o)this.s[c]-=VAL[a];if(!a)this.s[3-c]-=VAL[o];me[w]=a+d;if(!o)this.s[c]+=VAL[a+d];if(!(a+d))this.s[3-c]+=VAL[o]}
    for(const q of NEAR[i])this.near[q]+=d;this.n+=d}
  put(i,c){this.b[i]=c;this.step(i,c,1)}
  take(i,c){this.b[i]=0;this.step(i,c,-1)}
  five(i,c){for(const w of OF[i])if(this.c[c][w]===4)return true;return false}
  fives(c){const r=[],me=this.c[c],op=this.c[3-c];for(let w=0;w<WIN.length;w++)if(me[w]===4&&!op[w])for(const i of WIN[w])if(!this.b[i]&&!r.includes(i))r.push(i);return r}
  worth(i,c){let v=0;const me=this.c[c],op=this.c[3-c];for(const w of OF[i]){if(!op[w])v+=ATK[me[w]];if(!me[w])v+=DEF[op[w]]}return v}
  moves(c,k){const r=[];for(let i=0;i<CELLS;i++)if(!this.b[i]&&this.near[i])r.push([i,this.worth(i,c)]);r.sort((p,q)=>q[1]-p[1]);
    const o=[];for(const e of r){if(o.length>=k)break;if(e[1]>250&&banned(this.b,e[0],c))continue;o.push(e)}return o}
  // 4를 잇달아 두어 이기는 길
  fours(c,d,end){if(this.fives(c).length)return this.fives(c)[0];if(!d||performance.now()>end)return-1;
    if(this.fives(3-c).length)return-1;
    const me=this.c[c],op=this.c[3-c],seen=new Set();
    for(let w=0;w<WIN.length;w++)if(me[w]===3&&!op[w])for(const i of WIN[w]){if(this.b[i]||seen.has(i))continue;seen.add(i);if(banned(this.b,i,c))continue;
      this.put(i,c);const f=this.fives(c);let ok=f.length>1;
      if(f.length===1){if(banned(this.b,f[0],3-c))ok=true;else{const z=f[0],lose=this.five(z,3-c);this.put(z,3-c);if(!lose){const t=this.fives(3-c);if(!t.length)ok=this.fours(c,d-1,end)>=0;
        else if(t.length===1&&!banned(this.b,t[0],c)){this.put(t[0],c);const g=this.fives(c);ok=g.length>1;this.take(t[0],c)}}this.take(z,3-c)}}
      this.take(i,c);if(ok)return i}
    return-1}
  search(c,d,a,z,end,ply){
    if(this.fives(c).length)return BIG-ply;
    const f=this.fives(3-c);if(f.length>1)return-BIG+ply+1;
    if(d<=0&&!f.length){return this.s[c]*1.25-this.s[3-c]}
    if(performance.now()>end){this.late=true;return 0}
    const l=f.length?(banned(this.b,f[0],c)?[]:[[f[0]]]):this.moves(c,ply<2?10:7);if(!l.length)return f.length?-BIG+ply+1:0;
    for(const[i]of l){this.put(i,c);const v=-this.search(3-c,d-1,-z,-a,end,ply+1);this.take(i,c);if(this.late)return 0;if(v>a)a=v;if(a>=z)break}
    return a}
}
// level: 0 쉬움, 1 보통, 2 어려움
export function think(m,level=1,ms=900){
  const c=m.length%2+1,B=new Brain(m),b=B.b,free=i=>!b[i]&&!banned(b,i,c),rnd=n=>Math.floor(Math.random()*n);
  if(!m.length)return 112;
  if(m.length===1){const l=NEAR[m[0]].filter(i=>Math.abs(i%N-m[0]%N)<2&&Math.abs(((i/N)|0)-((m[0]/N)|0))<2&&i%N>2&&i%N<12&&i>=45&&i<180);return l[rnd(l.length)]??112}
  const win=B.fives(c);if(win.length)return win[0];
  const stop=B.fives(3-c).filter(free);if(stop.length&&(level||Math.random()<.9))return stop[0];
  let l=B.moves(c,level?12:14);if(!l.length){const r=[];for(let i=0;i<CELLS;i++)if(free(i))r.push(i);return r.length?r[rnd(r.length)]:-1}
  if(!level){l=l.map(([i,v])=>[i,v*(.35+Math.random()*.9)]).sort((p,q)=>q[1]-p[1]);return l[0][0]}
  const end=performance.now()+ms;
  if(level>1){const w=B.fours(c,10,end-ms*.6);if(w>=0)return w}
  let best=l[0][0];
  for(let d=2;d<=(level>1?10:2);d+=level>1?1:2){let a=-1e9,pick=-1;const sc=[];
    for(const[i]of l){B.put(i,c);const v=-B.search(3-c,d-1,-1e9,-a,level>1?end:1e15,1);B.take(i,c);if(B.late)break;sc.push([i,v]);if(v>a){a=v;pick=i}}
    if(pick>=0&&!(B.late&&sc.length<2))best=pick;if(B.late||Math.abs(a)>BIG-100)break;
    l=[[best,0],...l.filter(e=>e[0]!==best)]}
  return best}
