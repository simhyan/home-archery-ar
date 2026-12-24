// 병사의 옷을 진짜 모양으로 다시 짓는다: 주름이 파인 소매, 종아리에서 묶어 늘어진 바지, 조각조각 드리운 갑옷 치마와 골이 진 옷자락
// 원래 모형(a/army.bin)은 그대로 두고, 읽어 들일 때 그 자리의 세모를 빼고 새 모양을 얹는다. 그림 자리는 원래와 같이 앞뒤에서 비춘 그림을 쓴다
import * as THREE from 'three';
const TAU=Math.PI*2,sm=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)},cl=v=>Math.min(1,Math.max(0,v));
const h2=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
// 둘레로 이어지는 잡음: a 는 0~1 한 바퀴, n 칸
const ns=(a,l,n,sd)=>{const u=((a%1)+1)%1*n,i=Math.floor(u),j=Math.floor(l),f=u-i,g=l-j,F=f*f*(3-2*f),G=g*g*(3-2*g),q=(p,r)=>h2((p%n)+sd*17,r+sd*5);return(q(i,j)*(1-F)+q(i+1,j)*F)*(1-G)+(q(i,j+1)*(1-F)+q(i+1,j+1)*F)*G};
const ridge=(a,l,n,sd)=>{const v=1-Math.abs(ns(a,l,n,sd)*2-1);return v*v};
const lut=(T,v)=>{if(v<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(v<=T[i][0]){const t=(v-T[i-1][0])/(T[i][0]-T[i-1][0]);return T[i-1][1]+(T[i][1]-T[i-1][1])*(t*t*(3-2*t)*.6+t*.4)}return T[T.length-1][1]};
const bag=()=>({P:[],N:[],U:[],O:[],B:[],W:[],I:[]});
const uvAt=(x,y,back)=>[back?.75-.238094*x:.25+.238094*x,.380952*y+.219048];
// 격자 한 장. f(u,v) 는 {p:[x,y,z], o:그늘, b:[뼈,뼈], w:첫 뼈 무게, uv?}. 앞그림과 뒷그림의 경계에서는 꼭짓점을 나눈다
function sheet(B,nu,nv,f,wrap,out){const G=[],I=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)G.push(f(i/nu,j/nv));for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;I.push(out?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,b,a+1,b+1])}
  const N=new Float32Array(G.length*3),A=new THREE.Vector3(),C=new THREE.Vector3(),V=i=>G[i].p;for(const q of I)for(let k=0;k<6;k+=3){const[a,b,c]=[V(q[k]),V(q[k+1]),V(q[k+2])];A.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(C.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]));for(let m=0;m<3;m++){const o=q[k+m]*3;N[o]+=A.x;N[o+1]+=A.y;N[o+2]+=A.z}}
  if(wrap)for(let j=0;j<=nv;j++){const a=j*(nu+1)*3,b=a+nu*3;for(let c=0;c<3;c++)N[a+c]=N[b+c]=N[a+c]+N[b+c]}
  const M=new Map(),put=(i,back)=>{const k=i*2+back;if(M.has(k))return M.get(k);const g=G[i],n=B.P.length/3,l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;B.P.push(...g.p);B.N.push(N[i*3]/l,N[i*3+1]/l,N[i*3+2]/l);B.U.push(...(g.uv||uvAt(g.p[0],g.p[1],back)));B.O.push(g.o);B.B.push(...g.b);B.W.push(g.w);M.set(k,n);return n};
  for(const q of I){let z=0;for(const i of q)z+=N[i*3+2];const back=z<0?1:0;for(const i of q)B.I.push(put(i,back))}}
// ── 소매: 어깨에서 팔목까지. 팔꿈치에 주름이 몰리고 아래로 처지며 끝에서 조여 든다
function sleeve(B,s,al,k){const x0=.168,x1=al?.748:.552,sd=s>0?3:8,R=al?[[.168,.066],[.24,.072],[.36,.071],[.46,.076],[.56,.078],[.65,.072],[.705,.056],[.748,.043]]:[[.168,.062],[.23,.067],[.34,.066],[.43,.074],[.49,.070],[.525,.056],[.552,.050]];
  sheet(B,Math.round(26*k),Math.round((al?34:26)*k),(u,v)=>{const x=x0+(x1-x0)*v,a=u*TAU,ga=sm(x1-.13,x1-.02,x),el=Math.exp(-(((x-.475)/.075)**2)),sh=1-sm(.17,.30,x);
    const f1=ridge(u+x*1.15*(s>0?1:-1),x*8.5,5,sd),f2=ridge(u-x*1.7,x*15+3,7,sd+1),rg=.5+.5*Math.sin(x*(k<.7?70:112)+1.7*Math.sin(a*2+sd)+3*ns(u,x*9,4,sd+2)),h=cl(f1*(.62-.2*ga)+f2*.30+rg*(.10+.34*el+.40*ga));
    const down=Math.max(0,-Math.cos(a)),r=lut(R,x)+(h-.42)*(.026-.006*sh)*(1-.45*sm(x1-.03,x1,x))+down*(al?.026:.015)*Math.exp(-(((x-(al?.54:.42))/.13)**2));
    return{p:[s*x,1.440+Math.cos(a)*r,-.066+Math.sin(a)*r],uv:uvAt(s*x,1.440+Math.cos(a)*r*.55,Math.sin(a)<0),o:.30+.70*cl(h*1.15),b:s>0?[7,8]:[11,12],w:1-sm(.425,.525,x)}},true,s<0)}
// ── 바지: 허벅지에서 무릎 아래까지 넉넉하다가 각반 위에서 묶여 불룩하게 늘어진다
function leg(B,s,k){const y0=.82,y1=.335,sd=s>0?21:27,R=[[.335,.057],[.350,.060],[.368,.073],[.41,.084],[.50,.080],[.60,.087],[.72,.098],[.82,.098]];
  sheet(B,Math.round(20*k),Math.round(22*k),(u,v)=>{const y=y0+(y1-y0)*v,a=u*TAU,ga=sm(.47,.36,y),kn=Math.exp(-(((y-.50)/.06)**2)),h=cl(ridge(u+y*1.3*s,y*7,5,sd)*.60+ridge(u-y*2.1,y*13,6,sd+1)*.26+(.5+.5*Math.sin(y*96+1.6*Math.sin(a*2+sd)+3*ns(u,y*8,4,sd+2)))*(.12+.30*kn+.42*ga));
    const r=lut(R,y)+(h-.42)*.030*(1-.7*sm(.36,.335,y))+.010*Math.max(0,-Math.cos(a))*Math.exp(-(((y-.42)/.05)**2)),x=.094+Math.sin(a)*r*.94;return{p:[s*Math.max(.004,x),y,-.012+.006*sm(.4,.8,y)+Math.cos(a)*r],o:(.30+.70*cl(h*1.15))*(1-.55*sm(.56,.70,y)),b:s>0?[14,15]:[17,18],w:sm(.44,.56,y)}},true,s<0)}
const hem=(a,y,g)=>{const lw=cl(g*(1-y))*(.62+.38*sm(.05,.55,Math.abs(Math.sin(a)))),L=Math.sin(a)>=0?14:17;return lw>.5?{b:[L,0],w:lw}:{b:[0,L],w:1-lw}};
// ── 조선 군사 옷자락: 허리띠 아래로 굵기가 고르지 않은 골이 깊어지며 떨어지고, 양옆이 트였다
function coat(B,k){const y0=.965,H=.45;sheet(B,Math.round(84*k),Math.round(13*k),(u,v)=>{const a=u*TAU,t=v,wv=u*TAU*10+2.6*Math.sin(a*2+1.1)+1.7*Math.sin(a*3+.4),n=ns(u,1.5+t*1.2,9,41),f=Math.pow(.5+.5*Math.sin(wv+t*.8*Math.sin(a*2)),1.35)*(.55+.75*n),am=Math.pow(t,.75)*.040,sl=Math.exp(-(((Math.abs(((a+Math.PI)%TAU)-Math.PI)-1.60)/.075)**2))*sm(.10,.35,t),
    rx=.170+.036*Math.pow(t,.8)+.022*t*t,rz=.134+.052*Math.pow(t,.8)+.020*t*t,r=(f-.45)*am-.030*sl*t,y=y0-H*v-.018*t*(f-.5)-.014*t*Math.sin(a*3+.7);
    return{p:[Math.sin(a)*(rx+r),y,Math.cos(a)*(rz+r)],o:(.26+.74*cl(f*1.05))*(1-.65*sl)*(.72+.28*sm(0,.16,t)),...hem(a,y,1.7)}},true)}
// ── 왜군 갑옷 치마: 따로 노는 일곱 조각, 조각마다 다섯 단이 기왓장처럼 겹친다
function tassets(B,k){const C=[0,.90,-.90,1.80,-1.80,2.69,-2.69],nv=k<.7?5:15,y0=.965,H=.300;for(const[q,c]of C.entries()){const w=.405-.02*h2(q,3),lag=.006*h2(q,9);sheet(B,k<.7?3:6,nv,(u,v)=>{const m=(u-.5)*2,a=c+m*w,s5=Math.min(4.999,v*5),row=v>=1?4:Math.floor(s5+1e-6),fr=v>=1?1:s5-row,t=v,rx=.176+.062*t,rz=.142+.070*t+lag,st=(k<.7?0:.0105*fr)+.005*(1-m*m),y=y0-H*v-.010*m*m*t;
    return{p:[Math.sin(a)*(rx+st),y,Math.cos(a)*(rz+st)],o:(k<.7?.85:.34+.66*sm(0,.55,fr))*(1-.4*sm(.86,1,Math.abs(m))),...hem(c||.3*0+.0001,y,2.2)}})}}
// ── 어깨 드림: 끈으로 엮은 네 단. 위팔에 붙어 소매 위를 덮는다
function guard(B,s,k){const x0=.150,L=.215,nv=k<.7?4:12;sheet(B,k<.7?4:8,nv,(u,v)=>{const m=(u-.5)*2,s4=Math.min(3.999,v*4),row=v>=1?3:Math.floor(s4+1e-6),fr=v>=1?1:s4-row,x=x0+L*v,b=m*1.42,r=.082+(k<.7?0:.010*fr)+.010*v;return{p:[s*x,1.438+Math.cos(b)*r-.004,-.066+Math.sin(b)*r*1.05],o:.38+.62*sm(0,.5,fr),b:s>0?[7,7]:[11,11],w:1,uv:[(4.06+.88*u)/16,.010+.180*(1-v)]}},false,s<0)}

export function dress(n,g){const q=/^(spear|sword|gun|bow|ally|abow)([N01])$/.exec(n);if(!q)return g;const al=q[1]==='ally'||q[1]==='abow',lv=q[2],k=lv==='N'?.86:.38,p=g.attributes.position,uv=g.attributes.uv,bi=g.attributes.bi,bw=g.attributes.bw,U=i=>uv.getY(i)>.2,arm=b=>b===7||b===8||b===11||b===12;
  if(p.array instanceof Int16Array)return g;
  // 굵은 팔을 사람 팔로: 팔 축 둘레로 줄이고 손목에서는 그대로 둔다
  for(let i=0;i<p.count;i++){const x=Math.abs(p.getX(i));if(!U(i)||!arm(bi.getX(i))||x>.70)continue;const f=1-(lv==='1'?.17:.27)*sm(.17,.24,x)*(1-sm(.55,.70,x)*.62);p.setY(i,1.44+(p.getY(i)-1.44)*f);p.setZ(i,-.066+(p.getZ(i)+.066)*f)}
  if(lv==='1')return g;
  const x=g.index.array,o=[],xe=al?.70:.52,leg_=b=>b===14||b===15||b===17||b===18,has=i=>leg_(bi.getX(i))||(bw.getY(i)>.01&&leg_(bi.getY(i)));
  for(let t=0;t<x.length;t+=3){const v=[x[t],x[t+1],x[t+2]],a=v.every(i=>U(i)&&arm(bi.getX(i))&&Math.abs(p.getX(i))<xe),l=v.every(i=>{const b=bi.getX(i),c=uv.getX(i)*16;return(b===0||leg_(b))&&p.getY(i)>.345&&p.getY(i)<1.012&&Math.hypot(p.getX(i),p.getZ(i))<.30&&(U(i)||(c>=6&&c<7)||(c>=9&&c<10))})&&v.some(has);if(!a&&!l)o.push(...v)}
  const B=bag();for(const s of[1,-1]){sleeve(B,s,al,k);leg(B,s,k);if(q[1]==='spear'||q[1]==='sword')guard(B,s,k)}if(al)coat(B,k);else tassets(B,k);
  // 뒤에 붙인다
  const n0=p.count,m=B.O.length,put=(nm,s,f)=>{const a0=g.attributes[nm],a=new a0.array.constructor((n0+m)*s);a.set(a0.array.subarray(0,n0*s));for(let i=0;i<m;i++)f(a,(n0+i)*s,i);g.setAttribute(nm,new THREE.BufferAttribute(a,s,a0.normalized))};
  put('position',3,(a,j,i)=>{for(let c=0;c<3;c++)a[j+c]=B.P[i*3+c]});put('normal',3,(a,j,i)=>{for(let c=0;c<3;c++)a[j+c]=Math.round(B.N[i*3+c]*127)});put('uv',2,(a,j,i)=>{a[j]=Math.round(B.U[i*2]*65535);a[j+1]=Math.round(B.U[i*2+1]*65535)});put('ao1',1,(a,j,i)=>{a[j]=Math.round(cl(B.O[i])*255)});
  put('bi',2,(a,j,i)=>{a[j]=B.B[i*2];a[j+1]=B.B[i*2+1]});put('bw',2,(a,j,i)=>{const w=Math.round(cl(B.W[i])*255);a[j]=w;a[j+1]=255-w});for(const i of B.I)o.push(n0+i);g.setIndex(o);return g}
