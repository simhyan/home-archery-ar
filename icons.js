// 게임마다 쓰는 그림 문자. 몸은 머리(원)와 굵은 선으로만 그린다
// h 머리, l 굵은 선 [굵기, 점들], t 가는 선, d 채운 원, w 속이 빈 원, o 고리, k 바탕색 점, kr 바탕색 고리
const F={
arch:{h:[[45,15,8.5]],l:[[15,[43,34],[42,55]],[9,[46,31],[78,31]],[9,[40,31],[22,27],[37,25]],[10,[39,58],[33,76],[28,95]],[10,[46,58],[54,76],[62,95]]],t:[[4,'M78 4Q98 31 78 58'],[1.8,'M78 4L40 27L78 58'],[2.6,'M40 31H97']]},
prize:{d:[[33,20,9],[67,20,9],[50,33,21],[50,70,22],[26,62,8],[74,62,8],[34,90,9],[66,90,9]],k:[[42,31,2.8],[58,31,2.8],[50,38,3.4],[50,70,4]],kr:[[50,70,11,3.4]]},
siege:{h:[[46,24,8.5]],l:[[15,[46,43],[42,62]],[9,[42,41],[26,34],[22,16]],[9,[49,42],[64,52],[76,44]],[10,[39,65],[26,78],[16,96]],[10,[46,65],[60,78],[62,97]]],t:[[2.6,'M22 16Q30 0 46 -1'],[2.6,'M22 16Q38 12 47 5']],d:[[51,1,7]]},
omok:{t:[[2.6,'M10 14H90M10 32H90M10 50H90M10 68H90M10 86H90M14 10V90M32 10V90M50 10V90M68 10V90M86 10V90']],d:[[14,86,9.5],[32,68,9.5],[50,50,9.5],[68,32,9.5],[86,14,9.5]],w:[[32,32,8],[68,68,8],[50,86,8]]},
horse:{h:[[60,11,7.5]],l:[[17,[32,52],[62,50]],[12,[64,48],[79,30]],[9,[80,29],[93,38]],[7,[66,56],[84,62],[80,78]],[7,[60,58],[68,76],[56,86]],[7,[28,56],[14,68],[4,84]],[7,[34,58],[26,74],[36,88]],[5,[24,48],[8,46]],[11,[47,36],[56,25]],[6,[57,26],[70,36]],[7,[47,40],[58,48],[52,61]]]},
cannon:{l:[[20,[34,58],[72,32]],[8,[34,66],[8,88]]],d:[[92,18,7],[42,70,5]],o:[[42,70,18,7]],t:[[4,'M42 54V86M26 70H58']]},
baseball:{h:[[45,17,8.5]],l:[[15,[45,36],[42,56]],[9,[41,33],[54,42],[66,32]],[9,[49,33],[66,30]],[10,[38,59],[26,74],[20,94]],[10,[46,59],[64,70],[70,94]]],t:[[7,'M66 32L86 6']],d:[[90,48,5.5]]},
soccer:{h:[[42,13,8.5]],l:[[15,[42,32],[40,52]],[9,[37,30],[22,44]],[9,[47,30],[66,22]],[10,[36,55],[34,74],[22,94]],[10,[44,55],[64,62],[82,48]]],d:[[91,33,7.5]]},
basket:{h:[[38,27,8.5]],l:[[15,[38,45],[36,63]],[9,[43,42],[56,32],[58,15]],[9,[33,43],[22,56]],[10,[32,67],[20,80],[28,96]],[10,[40,67],[52,78],[46,96]]],d:[[65,8,8]],t:[[4,'M76 30H100'],[2.2,'M79 32L83 48H94L98 32M83 48L96 34M94 48L80 34']]}};
const C='currentColor',B='var(--bg,#fff)';
export function icon(k){const f=F[k];let s='';const o=(x,y,r,a)=>s+=`<circle cx="${x}" cy="${y}" r="${r}" ${a}/>`;
  for(const[w,...p]of f.l||[])s+=`<polyline points="${p.join(' ')}" stroke="${C}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  for(const[w,d]of f.t||[])s+=`<path d="${d}" stroke="${C}" stroke-width="${w}" fill="none" stroke-linejoin="round"/>`;
  for(const c of[...f.h||[],...f.d||[]])o(...c,`fill="${C}"`);
  for(const c of f.w||[])o(...c,`fill="${B}" stroke="${C}" stroke-width="2.6"`);
  for(const[x,y,r,w]of f.o||[])o(x,y,r,`fill="none" stroke="${C}" stroke-width="${w}"`);
  for(const[x,y,r,w]of f.kr||[])o(x,y,r,`fill="none" stroke="${B}" stroke-width="${w}"`);
  for(const c of f.k||[])o(...c,`fill="${B}"`);
  return`<svg viewBox="-4 -8 110 110" aria-hidden="true"><g transform="translate(6 0) skewX(-6)">${s}</g></svg>`}

// 적막기 무기: 돌팔매, 활, 승자총통, 비격진천뢰
const stone=(x,y,z,a)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${z})"><path d="M-13 3L-9 -9L3 -12L13 -4L11 8L-2 12Z" fill="#8c99a3"/><path d="M-9 -9L3 -12L13 -4L2 -2Z" fill="#b4bfc7"/></g>`;
const W=[`<path d="M20 12Q4 40 34 70M30 10Q52 34 62 60" stroke="#8a5a34" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M30 64Q44 88 66 58Q52 66 30 64Z" fill="#6a4526"/>${stone(50,58,1.15,0)}${stone(80,84,.95,30)}${stone(62,90,.75,70)}<circle cx="24" cy="11" r="6" fill="#8a5a34"/>`,
`<path d="M66 4Q52 8 58 22Q84 50 58 78Q52 92 66 96" fill="none" stroke="#8a5a34" stroke-width="7" stroke-linecap="round"/><path d="M68 40V60" stroke="#c22f3e" stroke-width="9"/><path d="M64 5L34 50L64 95" fill="none" stroke="#5d6873" stroke-width="1.8"/><path d="M34 50H92" stroke="#6a4526" stroke-width="3.4"/><path d="M92 50l-9 -6v12Z" fill="#5d6873"/><path d="M36 50l-10 -7h10l8 7l-8 7h-10Z" fill="#e8343f"/>`,
`<g transform="rotate(-28 50 50)"><rect x="-4" y="44" width="34" height="13" rx="5" fill="#8a5a34"/><rect x="26" y="40" width="62" height="21" rx="3" fill="#a8843c"/>${[30,44,58,72,84].map(x=>`<rect x="${x}" y="37" width="6" height="27" rx="2" fill="#7c5f26"/>`).join('')}<circle cx="37" cy="40" r="2.6" fill="#22262b"/></g><g fill="#3a4048"><circle cx="90" cy="14" r="4.2"/><circle cx="97" cy="26" r="4.2"/><circle cx="82" cy="6" r="4.2"/></g>`,
`<circle cx="46" cy="60" r="33" fill="#3a4048"/><path d="M22 46Q30 32 46 31" stroke="#77828c" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="50" y="24" width="20" height="13" rx="2" transform="rotate(26 60 30)" fill="#5d6873"/><path d="M64 26Q74 10 84 18" stroke="#8a5a34" stroke-width="4" fill="none"/><path d="M86 4L89 13L98 11L92 19L99 26L89 26L86 34L82 26L73 25L80 18L76 10L84 13Z" fill="#ffd21f"/><path d="M86 11L89 18L86 25L82 18Z" fill="#ff7a1a"/>`];
export const armIcon=i=>`<svg viewBox="-4 -2 108 104" aria-hidden="true">${W[i]}</svg>`;
