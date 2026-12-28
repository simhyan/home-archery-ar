// 사람 테두리: 묻어 온 거실 색을 빼고, 지금 세계의 빛을 가장자리에만 얇게 감는다
// 게임 폴더에 manedge.js 라는 이름으로 넣는다. 이 파일은 ar.js를 부르지 않는다(서로 부르면 순서가 꼬인다).
// 바꿔야 할 줄은 01-설계.md 의 "있던 코드에서 바꿀 줄"에 있다. three.js r188 기준.
import * as T from './lib/three.module.js';

// ───────── 손으로 맞추는 값은 모두 여기 ─────────
export const TUNE = {
  clean: 1,          // 0~1    경계를 영역 그림 대신 색으로 다시 재는 세기
  trim: 1,           // 0~1    섞여 든 벽 색을 빼는 세기
  wrap: 0.11,        // 0~.8   세계 색을 가장자리에 섞는 세기. 올리면 더 녹아들지만 안개처럼 뿌예진다
  key: 1,            // 0~1.6  해 쪽 테두리 빛의 세기(아래 WORLD의 k에 곱한다)
  rimIn: 0.50,       // .45~.6 이 값보다 바깥이면 빛이 가장 세다. 올리면 띠가 두꺼워진다
  rimOut: 0.90,      // .75~.9 이 값보다 안쪽이면 빛이 없다. 올리면 빛이 몸 안쪽으로 더 들어온다
  reach: 0.03,       // 0~.06  세계 색을 몸 바깥으로 얼마나 떨어진 곳에서 읽는지(화면 높이에 대한 비율)
  every: [8, 16, 24, 0], // 작은 배경 그림을 몇 장마다 다시 그리는지. power.lv 0·1·2·3 차례, 0이면 안 그린다
  tone: 1.25,         // 0~1.5  사람의 밝기와 색온도를 세계에 맞추는 세기(0이면 카메라 그대로)
  handBack: 0.05,    // .03~.15 손의 빛을 몸이 선 면보다 몇 m 뒤에 두는지
  handSize: 1.12,    // 1~1.4  손 뒤로 숨는 만큼 빛을 키우는 배율
};
// 세계마다: wrap 세계 색 감기 배율, k 해 쪽 빛 세기, c 그 빛의 색(화면에 보이는 색 그대로)
export const WORLD = {
  dino:   { wrap: 0.2, k: 0.07, c: [1.00, 0.95, 0.85], t: [1, 1, 1], s: 0, g: 0 }, // 진짜 거실이 배경이라 0.2배
  sea:    { wrap: 1.0, k: 0.45, c: [0.62, 0.95, 1.00], t: [0.80, 0.97, 1.07], s: 0.24, g: 0.05 },
  moon:   { wrap: 0.7, k: 1.15, c: [1.00, 0.98, 0.94], t: [0.95, 0.97, 1.02], s: 0.56, g: 0.26 },
  animal: { wrap: 1.0, k: 0.95, c: [1.00, 0.86, 0.62], t: [1.07, 0.98, 0.83], s: 0.36, g: 0.12 },
  magic:  { wrap: 0.9, k: 0.90, c: [1.00, 0.97, 0.72], t: [0.91, 0.96, 0.80], s: 0.32, g: 0.14 }, // 안개가 밝아 1로 두면 뿌연 띠가 다시 보인다
};
// 세계마다 사람에게 비치는 빛(선형 값, 1이면 카메라 그대로): A 하늘, G 땅에서 되비침, S 해, T 밝고 어두운 경계, H 공기 색과 진하기
export const RELIT = {
  dino:   { A: [1, 1, 1], G: [1, 1, 1], S: [0, 0, 0], T: [-0.2, 0.8], H: [0, 0, 0, 0], C: 0 },
  sea:    { A: [0.44, 0.86, 0.96], G: [0.28, 0.56, 0.62], S: [0.62, 0.98, 0.94], T: [-0.20, 0.90], H: [0.06, 0.45, 0.58, 0.17], C: 0.16, L: [0, 0], B: [0.02, 0.05, 0.06, 0.12] },
  moon:   { F: 0.28, A: [0.16, 0.17, 0.22], G: [0.33, 0.33, 0.34], S: [3.10, 3.12, 3.06], T: [-0.03, 0.68], H: [0, 0, 0, 0], C: 0.24, X: 0.70, L: [0, 0.005], B: [0.032, 0.033, 0.036, 0.26] },
  animal: { A: [0.36, 0.38, 0.44], G: [0.66, 0.46, 0.28], S: [3.05, 2.30, 1.42], T: [-0.36, 0.78], H: [0.93, 0.84, 0.70, 0.02], C: 0.23, L: [0, 0.006], B: [0.036, 0.029, 0.022, 0.26] },
  magic:  { X: 0.90, A: [0.36, 0.43, 0.36], G: [0.38, 0.42, 0.26], S: [2.80, 2.40, 1.45], T: [-0.34, 0.80], H: [0.80, 0.86, 0.62, 0.04], C: 0.23, L: [0.65, 0.005], B: [0.035, 0.045, 0.025, 0.22] },
};
const LOW_ROWS = 500, W = 64, H = 36; // 세로 줄 수가 이보다 적으면(480) 해 쪽 빛만 끈다. 작은 배경 그림의 크기

// ───────── 셰이더 ─────────
// ar.js의 U에 펼쳐 넣는다: const U = { ...water.W, ...space.W, ...edgeUniforms, map: … }
export const edgeUniforms = {
  wld: { value: null },                        // 작은 배경 그림
  tF: { value: null }, tB: { value: null },    // 둘레의 사람 색, 벽 색(ManEdge.fields가 새 영상마다 만든다)
  eA: { value: new T.Vector4(TUNE.clean, TUNE.trim, 0, TUNE.reach) }, // 색으로 경계 다시 재기, 벽 색 빼기, 세계 색 감기, 읽는 거리
  eR: { value: new T.Vector2(TUNE.rimIn, TUNE.rimOut) },
  eD: { value: new T.Vector2(0, 1) },          // 화면에서 해가 있는 쪽(오른쪽 +x, 위 +y)
  eK: { value: new T.Vector4(1, 1, 1, 0) },    // 해 색, 세기
  eT: { value: new T.Vector4(1, 1, 1, 0) }, eG: { value: 0 }, eX: { value: 1 }, // 사람에 곱하는 색과 해 쪽 명암, 대비
  eP: { value: new T.Vector2(1 / 1280, 1 / 720) }, // 카메라 영상 한 점의 크기
  nB: { value: null }, nK: { value: 0 }, hN: { value: 0 }, hG: { value: new T.Vector4(0, 0, 1, 0) }, hL: { value: new T.Vector3(.1, .35, 1) }, hS: { value: new T.Vector3(0, 1, 1) }, hC: { value: new T.Vector3(1, .62, .26) }, /* 금빛: 몸의 방향 그림이 있는지, 빛 아래 바닥의 화면 자리와 1m의 크기와 세기, 빛의 높이와 앞으로 나온 거리와 1/퍼지는 거리(ar.js의 glowStep이 채운다) */ // 몸 면의 방향을 담은 작은 그림(manbody.js), 있는지
  mA: { value: new T.Vector3(1, 1, 1) }, mG: { value: new T.Vector3(1, 1, 1) }, mS: { value: new T.Vector3(0, 0, 0) }, mD: { value: new T.Vector3(0, 1, 0) }, mT: { value: new T.Vector3(-.2, .8, 0) }, mW: { value: new T.Vector3(1, 1, 1) }, mL: { value: new T.Vector3(0, 0, 0) }, mB: { value: new T.Vector4(0, 0, 0, 0) }, mF: { value: .16 }, mH: { value: new T.Vector4(0, 0, 0, 0) }, eF: { value: [new T.Vector3(-9, 0, .1), new T.Vector3(-9, 0, .1)] }, eB: { value: [0, 0, 0, 0].map(() => new T.Vector4(-9, 0, .1, 0)) }, // eB: 두 사람 네 발의 화면 자리, 크기, 세기(땅에서 떨어지면 0).
  // 얼굴 자리와 크기, 하늘 빛, 땅에서 되비친 빛, 해, 해 방향, 밝고 어두운 경계의 너비와 세기, 공기 색
};
// 사람 영역 그림은 가로 512점뿐이라 신발·손가락·머리카락에서 2~4점씩 틀린다. 그래서 경계에서는 색을 믿는다:
// 확실한 안쪽의 색 F와 확실한 바깥의 색 B를 둘레에서 모아 두고, 이 점의 색이 둘 사이 어디쯤인지(p)를 재면 그것이 곧 "사람이 덮은 만큼"이다.
// manMat의 fragmentShader를 통째로 대신한다. LIFT와 SEA는 ar.js에 있는 글을 그대로 받는다.
export const manFrag = (LIFT, SEA) => `varying vec2 u,s; uniform sampler2D map,mask,wld,tF,tB;` + LIFT + SEA + ` uniform vec2 px,eR,eD,eP; uniform float dim; uniform vec4 eA,eK,eT,mH; uniform float eG,nK,eX,mF; uniform sampler2D nB; uniform vec3 mA,mG,mS,mD,mT,eF[2]; uniform vec4 eB[4]; uniform sampler2D nz; uniform vec3 hS; uniform vec3 hC; uniform vec3 mW,mL,hL; uniform vec4 mB,hG; uniform float hN;
  vec4 near(sampler2D t,vec2 q){ return textureLod(t,q,0.)+textureLod(t,q,1.)*.35+textureLod(t,q,2.)*.10+textureLod(t,q,3.)*.03; }
  void main(){
    float m=texture2D(mask,u).r, lo=m, hi=m, s_; vec2 o[8]; o[0]=vec2(1.,0.);o[1]=vec2(-1.,0.);o[2]=vec2(0.,1.);o[3]=vec2(0.,-1.);o[4]=vec2(.7,.7);o[5]=vec2(-.7,.7);o[6]=vec2(.7,-.7);o[7]=vec2(-.7,-.7);
    for(int i=0;i<4;i++){ s_=texture2D(mask,u+o[i]*px*4.).r; lo=min(lo,s_); hi=max(hi,s_); }
    if(hi<.04) discard;
    vec3 c=texture2D(map,u).rgb; float rim=0., al; vec2 N=vec2(0.);
    if(hi-lo>.08){
      float M=m, W=1.; for(int r=1;r<3;r++) for(int i=0;i<8;i++){ s_=texture2D(mask,u+o[i]*px*float(r)*1.7).r; float k=1./float(r); M+=s_*k; W+=k; N+=o[i]*s_; }
      M/=W; al=smoothstep(.36,.66,mix(m,M,.6)); float band=smoothstep(.08,.22,hi-lo);
      vec4 f=near(tF,u), b=near(tB,u);
      if(eA.x>0.&&f.a>.04&&b.a>.04){
        vec3 F=f.rgb/f.a, B=b.rgb/b.a, D=F-B, g=(c*2.+texture2D(map,u+o[4]*eP).rgb+texture2D(map,u+o[5]*eP).rgb+texture2D(map,u+o[6]*eP).rgb+texture2D(map,u+o[7]*eP).rgb)/6.; // 카메라 잡티를 누른 색
        float L=dot(D,D), p=clamp(dot(g-B,D)/max(L,1e-4),0.,1.), off=length(g-B-D*p), sure=smoothstep(.008,.045,L)*(1.-smoothstep(.10,.26,off))*eA.x; // 옷과 벽 색이 비슷하거나, 둘 다 아닌 색이면 영역 그림을 그대로 믿는다
        al=mix(al,smoothstep(.10,.88,p),sure*smoothstep(.05,.26,M)*(1.-smoothstep(.80,.97,M)));
        c=mix(c,clamp(c+(1.-p)*D,0.,1.),eA.y*sure*(1.-smoothstep(.88,.99,M))); // 섞여 든 벽 색만큼 사람 색 쪽으로 옮긴다. 옷 무늬는 남는다
      }
      float n=length(N); N/=max(n,1e-3); rim=(1.-smoothstep(eR.x,eR.y,M))*smoothstep(.6,2.4,n)*band;
    } else al=smoothstep(.36,.66,m);
    if(nK>.5&&al>.004){ float g_=textureLod(nB,s,3.).a+textureLod(nB,s,4.5).a*.6; al*=max(smoothstep(.002,.03,g_),smoothstep(.22,.42,textureLod(tF,u,4.).a)); } // 몸에서 멀리 떨어진 작은 조각은 잘못 찾은 것이다. 큰 덩어리(함께 있는 사람)는 남긴다
    if(al<.004) discard; c=up(c); vec3 n_=vec3(0.,0.,1.); float nk=0., fw_=0.; if(nK>.5){ vec4 q_=textureLod(nB,s,1.2)+textureLod(nB,s,2.4)*.10+textureLod(nB,s,4.2)*.01; if(q_.a>.0003){ n_=normalize(q_.rgb/q_.a*2.-1.); nk=mT.z; float wf=0., wh=0.; for(int i=0;i<4;i++) if(eB[i].x>-1.) wf=max(wf,smoothstep(2.6,.9,length((s-eB[i].xy-vec2(0.,eB[i].z*.7))*vec2(view.y,1.))/max(eB[i].z,.001))); for(int i=0;i<2;i++) wh=max(wh,smoothstep(1.35,.65,length((s-eF[i].xy)*vec2(view.y,1.))/eF[i].z)); n_=normalize(mix(n_,vec3(n_.x*.45,.22,.86),wf*.92)); n_=normalize(mix(n_,vec3(n_.x*mF,.32,.90),wh*.90)); fw_=wh; } }
    if(wet>.01){ float in_=smoothstep(edge(s)+.0025,edge(s)-.0025,s.y)*wet, w_=mix(.2*(.35+.65*s.y),.62*(.12+.88*smoothstep(-.15,.75,n_.y)),nk); float fc=1.; for(int i=0;i<2;i++) fc*=1.-.9*smoothstep(1.,.55,length((s-eF[i].xy)*vec2(view.y,1.))/eF[i].z); float cs=ca((s-.5)*vec2(view.y,1.)*2.2); cs=cs/(1.+cs*1.5); c=mix(c,c*mix(vec3(.84,.98,1.02),vec3(1.),nk)+c*cs*vec3(.75,1.,.95)*w_*1.25*fc,in_); } // 물결 빛은 위를 보는 면에 내려앉는다
    if(nk>.002){ // 이 세계의 빛: 하늘 빛과 땅에서 되비친 빛, 해가 보이는 쪽의 햇빛을 면의 방향대로 곱한다(얼굴과 몸의 모양은 그대로다)
      vec3 e_=clamp((c-.02)/.98,0.,1.); e_=mix(e_,e_*e_*(3.-2.*e_),eG); vec3 l_=pow(e_,vec3(2.2)); float k1_=min(nk,1.); l_*=mix(vec3(1.),mix(mW,vec3(dot(mW,vec3(.3,.6,.1))),fw_*.4)*exp(-mL.x*n_.x*.8),k1_); float ot_=0., oc_=0.; for(int i=1;i<9;i++){ float a_=smoothstep(.05,.95,textureLod(nB,s+eD*vec2(1./view.y,1.)*.022*float(i),2.6).a); ot_=max(ot_,1.-a_); oc_+=ot_*a_*.34; } oc_=smoothstep(0.,1.,oc_)*nk*(1.-fw_); float d_=smoothstep(mT.x,mT.y,dot(n_,mD))*(1.-.30*oc_); vec3 m_=mix(mG,mA,n_.y*.5+.5)+mS*d_; m_/=1.+max(0.,dot(m_,vec3(.3,.6,.1))-1.10)*.45; l_*=mix(vec3(1.),m_,nk); { float t_=(1.-smoothstep(.06,.30,dot(l_,vec3(.3,.6,.1))))*(1.-fw_); l_+=mS*d_*mL.z*t_*k1_*(.5+1.6*dot(e_,vec3(.333))); if(mL.y>.01){ vec2 p_=s*vec2(view.y,1.)*7.+n_.xy*.5+vec2(tm*.03,0.); float v_=smoothstep(.54,.72,textureLod(nz,p_*.0625,0.).g+.16*textureLod(nz,p_*.125,1.).r), w_=smoothstep(-.75,.35,dot(n_,mD)); l_*=mix(vec3(1.),vec3(.80,.82,.78)+vec3(1.55,1.45,1.00)*v_*w_,mL.y*k1_*(1.-.65*fw_)); } } l_=mix(vec3(dot(l_,vec3(.25,.65,.10))),l_,mix(1.,eX,nk)); { float fr_=pow(1.-clamp(n_.z,0.,1.),.85), sd_=smoothstep(.02,.70,dot(n_.xy,eD)); l_+=(l_*2.2+.035)*eK.rgb*eK.a*2.3*fr_*sd_*nk*(1.-fw_*.94)*(1.-oc_); } vec3 h_=max(l_-.62,0.); l_=min(l_,.62)+h_/(1.+h_*2.6); c=pow(max(l_,vec3(0.)),vec3(.4545)); c=mix(c,mH.rgb,mH.a*nk); c=mix(c,mB.rgb+c*(1.-mB.rgb),k1_);
    } else { // 면의 방향을 모를 때: 몸 전체에 고르게 곱하고, 큰 덩어리로 해 쪽은 밝게 반대쪽은 어둡게
      vec2 h=vec2(1./36.,1./20.); float a0=textureLod(tF,u+vec2(h.x,0.),3.).a-textureLod(tF,u-vec2(h.x,0.),3.).a, a1=textureLod(tF,u+vec2(0.,h.y),3.).a-textureLod(tF,u-vec2(0.,h.y),3.).a; vec2 g=vec2(a0,a1); g*=min(1.6,1./max(length(g),1e-3)); 
      float sd=clamp(dot(g,eD),-1.,1.); c*=eT.rgb*(1.+eT.w*sd*(sd>0.?.75:1.)); c=mix(c,c*c*(3.-2.*c),eG); }
    { float b_=0., f_=0.; for(int i=0;i<4;i++){ vec2 q_=(s-eB[i].xy)*vec2(view.y,1.)/max(eB[i].z,.001); float r_=length(q_); b_=max(b_,(1.-smoothstep(.20,1.,r_))*eB[i].w); f_=max(f_,(1.-smoothstep(.7,2.4,r_))*eB[i].w); } if(f_>.01&&mB.a>.01&&nk>.002){ float v_=textureLod(nz,s*vec2(view.y,1.)*5.6,2.).r; if(eA.z>.002) c=mix(c,texture2D(wld,clamp(s-vec2(0.,.05),0.,1.)).rgb*(.55+.9*dot(c,vec3(.3,.6,.1))),clamp(mB.a*f_*(.55+.8*v_),0.,.85)); al*=1.-smoothstep(.35,.75,f_)*smoothstep(.20,.75,-N.y)*smoothstep(.35,.70,rim+(v_-.5)*.9); } c*=(1.-.40*b_)*(1.-.60*rim*b_); rim*=1.-b_; } // 발이 땅에 닿은 자리의 그늘은 신발에도 진다
    if(hG.w>.002){ /* 발밑 고리의 금빛: 빛을 보는 면만, 옷과 살갗의 제 빛깔에 곱해 더한다. 얼굴은 약하게, 이미 밝은 곳은 남은 밝기만큼만 */
      vec3 hn_=vec3(0.,.1,.99); if(hN>.5){ vec4 hq_=textureLod(nB,s,2.2)+textureLod(nB,s,3.4)*.5+textureLod(nB,s,4.6)*.15; hn_=normalize(mix(hn_,normalize(normalize(hq_.rgb/max(hq_.a,.0003)*2.-1.)+vec3(0.,0.,hS.x>.01?.20:.45)),smoothstep(.0,.35,hq_.a))); }
      vec2 hp_=(s-hG.xy)*vec2(view.y,1.)*hG.z; vec3 hv_=vec3(-hp_.x,hL.x-hp_.y,hL.y); float hd_=max(length(hv_),.05), hf_=0.; for(int i=0;i<2;i++) hf_=max(hf_,smoothstep(1.45,.75,length((s-eF[i].xy)*vec2(view.y,1.))/eF[i].z));
      float hk_=hG.w*clamp((dot(hn_,hv_/hd_)+.40)/1.4,0.,1.)*exp(-hd_*hL.z)*exp(-max(abs(hp_.x)-.35,0.)*1.3)*(1.-.86*hf_); if(hS.x>.01){ hk_=0.; for(int i=0;i<2;i++){ vec3 v_=vec3((i<1?-hS.x:hS.x)-hp_.x,hv_.yz); float l_=max(length(v_),.05); hk_+=(i<1?hS.y:hS.z)*clamp((dot(hn_,v_/l_)+.20)/1.20,0.,1.)*exp(-l_*hL.z); } hk_*=hG.w*1.5*(1.-.86*hf_)*(1.-.8*rim); } vec3 hl_=pow(clamp(c,0.,1.),vec3(2.2)), ha_=(hl_*hC+vec3(.0085,.0042,.0006)*(hS.x>.01?.25:1.))*hk_; hl_+=(1.-hl_)*ha_/(1.+2.2*dot(ha_,vec3(.3,.6,.1))+dot(hl_,vec3(.3,.6,.1))); c=pow(hl_,vec3(.4545)); }
    c*=dim;
    if(rim>.002){ // 영상은 가로세로가 모두 뒤집혀 읽히므로, 사람 안쪽을 가리키는 N이 화면에서는 바깥쪽이 된다
      if(eA.z>.002) c=mix(c,c*.75+texture2D(wld,clamp(s+N*vec2(eA.w/view.y,eA.w),0.,1.)).rgb*.45,rim*eA.z);
      float k=max(dot(N,eD),0.); c+=(1.-c)*eK.rgb*min(k*k*rim*eK.a*.42,1.); // 남은 밝기만큼만 더해 하얗게 날아가지 않는다
    }
    gl_FragColor=vec4(c,al); }`;
// 확실한 사람 색과 확실한 벽 색을 작은 그림 두 장에 나눠 담는다(색 × 믿음, 믿음). 밉맵이 곧 "더 넓은 둘레의 평균"이 된다
const FIELD = `precision highp float; in vec2 u; uniform sampler2D map,mask; uniform vec2 px; layout(location=0) out vec4 oF; layout(location=1) out vec4 oB;
  void main(){ float m=texture(mask,u).r, a=m, b=m; for(int i=0;i<4;i++){ vec2 d=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.); a=min(a,texture(mask,u+d*px*1.2).r); b=max(b,texture(mask,u+d*px*2.2).r); }
    vec3 c=(texture(map,u+px*vec2(.5,.5)).rgb+texture(map,u+px*vec2(-.5,.5)).rgb+texture(map,u+px*vec2(.5,-.5)).rgb+texture(map,u-px*.5).rgb)*.25; float f=smoothstep(.86,.97,a), g=1.-smoothstep(.03,.12,b); oF=vec4(c*f,f); oB=vec4(c*g,g); }`;

// ───────── 한 장마다 하는 일 ─────────
export const worldOf = (water, space) => water.on ? 'sea' : space.on ? ['moon', 'animal', 'magic'][space.kind] || 'moon' : 'dino';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), OFF = /[?&]edge=(\w+)/.exec(globalThis.location?.search || '')?.[1]; // ?edge=0 모두 끔, ?edge=clean 색 빼기만, ?edge=wrap 빛만

export class ManEdge {
  // renderer: ar.js의 renderer, bg: fsScene(배경을 그리는 장면), flat: 그 장면의 카메라
  constructor(renderer, bg, flat, U) {
    this.U = U; this.sees = ''; this.r = renderer; this.bg = bg; this.flat = flat; this.rt = null; this.n = 0; this.key = ''; this.fresh = false;
    this.now = { wrap: 0, k: 0, c: new T.Vector3(1, 1, 1), t: new T.Vector3(1, 1, 1), s: 0, g: 0, m: 0 }; this.v = new T.Vector3(); this.q = new T.Quaternion(); this.to = new T.Vector3(); this.b4 = new T.Vector4(); this.room = { c: new T.Vector3(1, 1, 1), x: 0 };
  }
  // man: 이번 장에 사람을 오려 그리는지, rows: 세로 줄 수, lv: power.lv, camera: 3D 카메라, sun: light.dir, world: worldOf(…), open: 세계가 열린 정도 0~1
  step({ dt, man, rows, lv, camera, sun, world, open = 1 }) {
    const E = edgeUniforms, S = this.now, P = WORLD[world] || WORLD.dino, off = OFF === '0', every = TUNE.every[clamp(lv | 0, 0, TUNE.every.length - 1)];
    E.eA.value.set(off || OFF === 'wrap' ? 0 : TUNE.clean, off || OFF === 'wrap' ? 0 : TUNE.trim, 0, TUNE.reach); E.eR.value.set(TUNE.rimIn, Math.max(TUNE.rimIn + 0.05, TUNE.rimOut));
    if (man) this.fields(); if (!man) { this.fresh = false; this.n = 0; S.wrap = S.k = 0; E.eK.value.w = 0; return; } // 사람이 없으면 아무것도 그리지 않는다
    // 세계가 바뀌면 배경 그림을 바로 다시 그리고, 세기와 색은 0.4초에 걸쳐 옮겨 간다
    const lit = !off && OFF !== 'clean', t = 1 - Math.exp(-Math.max(0, dt) / 0.4), amt = world === 'dino' ? 1 : clamp(open, 0, 1), wrap = lit && every ? TUNE.wrap * P.wrap * amt : 0, k = lit && lv < 2 && rows > LOW_ROWS ? TUNE.key * P.k * amt : 0;
    if (world !== this.key) { this.key = world; this.n = 0; }
    S.wrap += (wrap - S.wrap) * t; S.k += (k - S.k) * t; S.c.lerp(this.to.fromArray(P.c), t); if (!every) S.wrap = 0;
    { const q = off || OFF === 'clean' ? 0 : TUNE.tone * (world === 'dino' ? 1 : clamp(open, 0, 1)); S.t.lerp(this.to.set(1 + (P.t[0] - 1) * q, 1 + (P.t[1] - 1) * q, 1 + (P.t[2] - 1) * q), t); S.s += (P.s * q - S.s) * t; S.g += (P.g * q - S.g) * t; E.eT.value.set(S.t.x, S.t.y, S.t.z, S.s); E.eG.value = S.g;
      const R = RELIT[world] || RELIT.dino, u = this.lit ? t : 1; this.lit = true; E.mA.value.lerp(this.to.fromArray(R.A), u); E.mG.value.lerp(this.to.fromArray(R.G), u); E.mS.value.lerp(this.to.fromArray(R.S), u); E.mD.value.copy(sun); { const L = R.L || [0, 0], B = R.B || [0, 0, 0, 0], v = E.mL.value, r = this.room, o = Math.min(1, q), w = 1 - Math.exp(-Math.max(0, dt) / 1.2); E.mW.value.lerp(r.c, w); v.x += (r.x - v.x) * w; v.y += (L[0] * o - v.y) * u; v.z += (L[1] * o - v.z) * u; E.mB.value.lerp(this.b4.set(B[0] * o, B[1] * o, B[2] * o, B[3] * o), u); } S.m += ((world === 'dino' ? 0 : q) - S.m) * t; E.eX.value += ((R.X ?? 1) - E.eX.value) * u; E.mT.value.set(R.T[0], R.T[1], S.m); E.mF.value += ((R.F ?? .16) - E.mF.value) * u; /* 얼굴에 옆빛이 드는 정도 */ E.mH.value.set(...R.H); if (E.nK.value > 0.5) E.eG.value = R.C * q; }
    if (S.wrap > 0.002 || wrap > 0) { if (this.n <= 0) { this.draw(); this.n = amt < 1 ? Math.min(3, every) : every; } this.n--; }
    // 해의 방향을 화면 위의 방향으로 바꾼다. 해가 카메라 쪽에 있으면 테두리 빛은 약해진다
    const v = this.v.copy(sun).applyQuaternion(this.q.copy(camera.quaternion).invert()), len = Math.hypot(v.x, v.y); if (len > 0.05) E.eD.value.set(v.x / len, v.y / len);
    E.eA.value.z = this.fresh ? S.wrap : 0; E.eK.value.set(S.c.x, S.c.y, S.c.z, S.k * (1 - 0.65 * clamp(v.z / 0.6, 0, 1)));
  }
  fields() { // 새 영상이 왔을 때만 다시 만든다
    const U = this.U, a = U.map.value, b = U.mask.value, k = a.id + ':' + a.version + ':' + b.id + ':' + b.version; if (k === this.sees) return; this.sees = k; const w = a.image?.videoWidth || a.image?.width || 1280, h = a.image?.videoHeight || a.image?.height || 720; edgeUniforms.eP.value.set(1 / w, 1 / h);
    this.mk(); const r = this.r, old = r.getRenderTarget(); r.setRenderTarget(this.fb); r.render(this.fs, this.flat); r.setRenderTarget(old); edgeUniforms.tF.value = this.fb.textures[0]; edgeUniforms.tB.value = this.fb.textures[1];
  }
  warm() { this.mk(); const r = this.r, old = r.getRenderTarget(); r.setRenderTarget(this.fb); const p = r.compileAsync(this.fs, this.flat); r.setRenderTarget(old); return p; }
  mk() {
    const U = this.U; if (!this.fb) {
      this.fb = new T.WebGLRenderTarget(256, 144, { count: 2, depthBuffer: false, stencilBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, type: T.UnsignedByteType });
      this.fs ||= new T.Scene().add(this.fq = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { map: U.map, mask: U.mask, px: U.px }, vertexShader: 'out vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FIELD, depthTest: false, depthWrite: false, toneMapped: false }))); this.fq.frustumCulled = false;
    }
  }
  draw() {
    if (!this.rt) {
      // 색 값을 바꾸지 않고 화면에 나갈 값 그대로 담는다(RGBA8). colorSpace와 isXRRenderTarget은 "화면에 그릴 때와 같은 프로그램을 쓰라"는 표시다.
      // 이것이 없으면 three.js가 아주 긴 배경 셰이더를 한 벌 더 만들어 처음 한 번 화면이 멈칫한다. 표시가 안 통하는 판이라도 색은 같다.
      this.rt = new T.WebGLRenderTarget(W, H, { depthBuffer: false, stencilBuffer: false, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: T.UnsignedByteType, format: T.RGBAFormat, internalFormat: 'RGBA8', colorSpace: this.r.outputColorSpace });
      this.rt.isXRRenderTarget = true;
    }
    const r = this.r, old = r.getRenderTarget(); r.setRenderTarget(this.rt); r.clear(true, false, false); r.render(this.bg, this.flat); r.setRenderTarget(old); edgeUniforms.wld.value = this.rt.texture; this.fresh = true;
  }
  rest() { this.fb?.dispose(); this.fb = null; this.sees = ''; edgeUniforms.tF.value = edgeUniforms.tB.value = null; this.rt?.dispose(); this.rt = null; edgeUniforms.wld.value = null; this.fresh = false; this.n = 0; this.key = ''; this.now.wrap = this.now.k = 0; edgeUniforms.eA.value.z = edgeUniforms.eK.value.w = 0; } // 카메라를 끄거나 놀이를 나갈 때
}

// ───────── 손의 빛을 손 뒤로 ─────────
// p: 손 자리, eye: 카메라 자리, deep: 카메라에서 p까지의 깊이(depthOf(p)), split: 사람 앞뒤를 가르는 깊이(body.d), out: 빛을 놓을 자리.
// 그냥 z에서 0.05를 빼면 카메라가 아래를 볼 때 높이 든 손의 빛이 다시 손 앞으로 나온다. 그래서 눈과 손을 잇는 줄을 따라 뒤로 민다. 화면에서 보이는 자리는 그대로다.
// 돌려주는 값: 멀어진 만큼 크기에 곱할 배율
export function behindHand(p, eye, deep, split, out) {
  const k = split > 0 && deep > 0.2 ? clamp((Math.max(split, deep) + TUNE.handBack) / deep, 1, 1.6) : 1;
  out.copy(p).sub(eye).multiplyScalar(k).add(eye); return k * TUNE.handSize;
}
