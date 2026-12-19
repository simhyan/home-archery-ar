// 조준경: 가운데 동그라미 안만 확대해서 보여준다
import * as THREE from 'three';
const SEG=64, FAR_Z=1;
export function makeScope(){
  const group=new THREE.Group(),cam=new THREE.PerspectiveCamera(10,1,.02,260);
  const rt=new THREE.WebGLRenderTarget(800,800,{type:THREE.HalfFloatType,samples:4});
  // 뒤: 확대한 카메라 화면. 카메라 화면을 못 쓰면 뿌연 유리
  const bgGeo=new THREE.CircleGeometry(1,SEG),bg=new THREE.Mesh(bgGeo,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
    uniforms:{map:{value:null},on:{value:0}},
    vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D map;uniform float on;varying vec2 u;void main(){gl_FragColor=on>.5?vec4(texture2D(map,clamp(u,0.,1.)).rgb,1.):vec4(.86,.89,.88,.94);}'}));
  // 앞: 확대한 과녁과 화살
  const fg=new THREE.Mesh(new THREE.CircleGeometry(1,SEG),new THREE.MeshBasicMaterial({map:rt.texture,transparent:true,depthTest:false,depthWrite:false,
    blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,toneMapped:false}));
  const edge=(a,b,c,o)=>{const m=new THREE.Mesh(new THREE.RingGeometry(a,b,SEG),new THREE.MeshBasicMaterial({color:c,transparent:true,depthTest:false,depthWrite:false}));m.renderOrder=o;return m};
  bg.renderOrder=5;fg.renderOrder=6;group.add(bg,fg,edge(.975,1.05,'#101a20',7),edge(.965,.98,'#ffffff',8));
  group.position.z=-FAR_Z;group.visible=false;
  const col=new THREE.Color();

  // tex: {texture, uv(tx,ty)->[u,v]}  tx,ty = 화면 가운데에서 벗어난 각도(탄젠트)
  function setBackground(tex,radius,zoom){
    const m=bg.material;m.uniforms.on.value=tex?1:0;if(!tex)return;m.uniforms.map.value=tex.texture;
    const p=bgGeo.attributes.position,uv=bgGeo.attributes.uv;
    for(let i=0;i<p.count;i++){const[a,b]=tex.uv(p.getX(i)*radius/zoom,p.getY(i)*radius/zoom);uv.setXY(i,a,b)}uv.needsUpdate=true}

  function render(renderer,scene,head,quat,radius,zoom,hide){
    group.scale.setScalar(radius);
    cam.position.copy(head);cam.quaternion.copy(quat);cam.fov=2*Math.atan(radius/zoom)*180/Math.PI;cam.updateProjectionMatrix();
    const back=scene.background,was=hide.map(o=>o.visible),xr=renderer.xr.enabled,prev=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();renderer.getClearColor(col);
    hide.forEach(o=>o.visible=false);renderer.xr.enabled=false;renderer.setRenderTarget(rt);renderer.setClearColor(0x000000,0);renderer.clear();renderer.render(scene,cam);
    renderer.setRenderTarget(prev);renderer.xr.enabled=xr;renderer.setClearColor(col,alpha);scene.background=back;hide.forEach((o,i)=>o.visible=was[i])}
  return{group,setBackground,render}}
