// 바다 결 그림 둘을 시작할 때 한 번 계산해 만든다(받은 자료 없음)
// 물결: 바람 바다의 파도 분포를 역푸리에변환으로 풀어 기울기(r,g), 높이(b), 마루의 날카로움(a)을 담는다
// 거품: 터진 방울이 얽힌 그물. r은 넓이가 고르게 퍼지도록 줄 세운 값, g는 잔 방울
import * as THREE from 'three';
const N=256,HF=v=>THREE.DataUtils.toHalfFloat(v);
function fft(re,im,o,st){for(let i=1,j=0;i<N;i++){let b=N>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){const a=o+i*st,c=o+j*st;let t=re[a];re[a]=re[c];re[c]=t;t=im[a];im[a]=im[c];im[c]=t}}
  for(let L=2;L<=N;L<<=1){const h=L>>1,w=6.283185307/L;for(let k=0;k<h;k++){const c=Math.cos(w*k),s=Math.sin(w*k);for(let i=k;i<N;i+=L){const a=o+i*st,b=a+h*st,x=re[b]*c-im[b]*s,y=re[b]*s+im[b]*c;re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y}}}}
const inv=(re,im)=>{for(let i=0;i<N;i++)fft(re,im,i*N,1);for(let i=0;i<N;i++)fft(re,im,i,N);return re};
const rng=s=>()=>(s=s*16807%2147483647)/2147483647;
const tex=(a,f)=>{const t=new THREE.DataTexture(a,N,N,THREE.RGBAFormat,f);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t};
let W=null;
export function seaMaps(){if(W)return W;const r=rng(4242),F=[0,1,2,3].map(()=>[new Float64Array(N*N),new Float64Array(N*N)]);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const kx=x<N/2?x:x-N,ky=y<N/2?y:y-N,k=Math.hypot(kx,ky),i=y*N+x,g=Math.sqrt(-2*Math.log(r()+1e-9)),p=r()*6.2832;if(k<3||k>104)continue;
    const c=(kx*.76+ky*.65)/k,A=g*Math.pow(k,-2.05)*(.16+.84*Math.max(0,c)**2)*Math.min(1,(k-2)/3)*Math.exp(-((k/88)**4)),a=A*Math.cos(p),b=A*Math.sin(p);
    F[0][0][i]=-kx*b;F[0][1][i]=kx*a;F[1][0][i]=-ky*b;F[1][1][i]=ky*a;F[2][0][i]=a;F[2][1][i]=b;const q=k*Math.exp(-((k/34)**2));F[3][0][i]=a*q;F[3][1][i]=b*q}
  const R=F.map(([a,b])=>inv(a,b)),rms=a=>{let s=0;for(const v of a)s+=v*v;return Math.sqrt(s/a.length)},n=[0,0,rms(R[2]),rms(R[3])];n[0]=n[1]=Math.sqrt((rms(R[0])**2+rms(R[1])**2)/2);
  const w=new Uint16Array(N*N*4);for(let i=0;i<N*N;i++)for(let k=0;k<4;k++)w[i*4+k]=HF(R[k][i]/n[k]);
  // 거품 그물: 크기가 다른 세 겹 세포의 벽
  const cell=(m,sd)=>{const q=rng(sd),P=Array.from({length:m*m},()=>[q(),q()]);return(u,v)=>{u*=m;v*=m;const X=Math.floor(u),Y=Math.floor(v);let a=9,b=9;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const[c,d]=P[((Y+j+m)%m)*m+(X+i+m)%m],e=X+i+c-u,f=Y+j+d-v,l=Math.sqrt(e*e+f*f);if(l<a){b=a;a=l}else if(l<b)b=l}return b-a}},c1=cell(9,11),c2=cell(21,23),c3=cell(47,37),V=new Float32Array(N*N),B=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,h=R[2][i]/n[2],u=((x/N+R[0][i]/n[0]*.010)%1+1)%1,v=((y/N+R[1][i]/n[0]*.010)%1+1)%1,a=Math.exp(-c1(u,v)*7),b=Math.exp(-c2(u,v)*5),c=Math.exp(-c3(u,v)*3.5);V[i]=a*.46+b*.32+c*.16+h*.085;B[i]=c*.6+b*.4}
  const O=Array.from(V.keys()).sort((a,b)=>V[a]-V[b]),f=new Uint8Array(N*N*4);O.forEach((i,k)=>{f[i*4]=k/(N*N)*255;f[i*4+1]=Math.min(1,B[i])*255;f[i*4+2]=0;f[i*4+3]=255});
  return W={w:{value:tex(w,THREE.HalfFloatType)},f:{value:tex(f,THREE.UnsignedByteType)}}}
