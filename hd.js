// 4K 수준 화질: 무늬를 몇 배로 크게 그릴지(HK)와 지금 화면 배율(Q). 메모리가 적은 폰은 무늬를 그대로 둔다
const mem=navigator.deviceMemory||8;
export const HK=mem>=4?2:1;
// 무늬 그림판: 보이는 크기는 w×h 그대로 두고 속만 촘촘하게 그린다(한 변 max까지)
export function hiCanvas(w,h,max=3072){const k=Math.max(1,Math.min(HK,max/Math.max(w,h))),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const g=c.getContext('2d');g.scale(c.width/w,c.height/h);return{c,g,k}}
export const Q={pr:1};
