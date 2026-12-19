// 경주 트랙의 모양: 곧은 길 둘과 반원 둘로 된 타원. 단위는 m, 바닥은 y=0.
// s: 출발선에서 달린 거리, x: 가운데에서 바깥쪽(+)·안쪽(-)으로 벗어난 거리. 위에서 볼 때 시계 반대 방향으로 돈다.
export const STRAIGHT=150, RADIUS=48, HALF=7.5, LAPS=2, LEN=2*STRAIGHT+2*Math.PI*RADIUS; // HALF: 달릴 수 있는 반폭
// 출발선(s=0)은 앞쪽(+z) 곧은 길의 가운데, +x 쪽으로 출발한다
export function at(s,x=0){s=((s%LEN)+LEN)%LEN;const h=STRAIGHT/2,a=Math.PI*RADIUS,r=RADIUS+x;
  if(s<h)return{x:s,z:r,yaw:-Math.PI/2};s-=h;
  if(s<a){const t=s/RADIUS;return{x:h+r*Math.sin(t),z:r*Math.cos(t),yaw:t-Math.PI/2}}s-=a;
  if(s<STRAIGHT)return{x:h-s,z:-r,yaw:Math.PI/2};s-=STRAIGHT;
  if(s<a){const t=s/RADIUS;return{x:-h-r*Math.sin(t),z:-r*Math.cos(t),yaw:t+Math.PI/2}}s-=a;
  return{x:-h+s,z:r,yaw:-Math.PI/2}}
// yaw: 물체의 앞(-z)이 달리는 방향을 보게 하는 y축 회전값
export const bend=s=>{s=((s%LEN)+LEN)%LEN;const h=STRAIGHT/2,a=Math.PI*RADIUS;return s>h&&s<h+a||s>h+a+STRAIGHT&&s<LEN-h?1:0};
