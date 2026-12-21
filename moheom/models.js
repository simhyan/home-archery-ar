import * as THREE from 'three';

const pi = Math.PI, sides = [-1, 1];
const shared = new WeakSet();
const shapes = new Map(), paints = new Map(), maps = new Map();
function cached(cache, key, build) {
  if (!cache.has(key)) cache.set(key, build());
  return cache.get(key);
}

// Grayscale albedo detail keeps the same grain usable across different stains.
function texture(kind) {
  if (typeof document === 'undefined') return null;
  return cached(maps, kind, () => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    let seed = 721;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const grain = x + 2*Math.sin(y*.098 + x*.15) + Math.sin(y*.049);
      const n = Math.floor(kind === 'wood'
        ? 208 + 23*Math.sin(grain*2) + 13*Math.sin(grain*.54) + rand()*10
        : 176 + rand()*60 + 16*Math.sin(x*.25)*Math.cos(y*.2));
      ctx.fillStyle = 'rgb('+[n,n,n].join(',')+')';
      ctx.fillRect(x,y,1,1);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  });
}
function paint(color, metalness=0, roughness=.76, kind='') {
  return cached(paints, [color,metalness,roughness,kind].join(), () =>
    sharedPaint({color,metalness,roughness,map:kind ? texture(kind) : null}));
}
function sharedPaint(options) {
  const m=new THREE.MeshStandardMaterial(options);
  shared.add(m);
  return m;
}
function glow(color, emissiveIntensity=2) {
  return new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity,roughness:.28});
}
const gold = paint(0xffba48,.82,.29), bronze = paint(0xb67138,.72,.37),
  steel = paint(0xbacbd6,.85,.25), iron = paint(0x343e49,.78,.38),
  dark = paint(0x17151b), hide = paint(0x542c21), bone = paint(0xffedc5),
  ruby = paint(0xc31332,.16,.18);
const wood = (c=0xa4592b) => paint(c,0,.59,'wood');
const stone = (c=0x868580) => paint(c,.03,.95,'stone');
const moss = () => stone(0x648037);
function place(parent,obj,x=0,y=0,z=0) {
  obj.position.set(x,y,z);
  if (parent) parent.add(obj);
  return obj;
}
function group(p,...xyz) { return place(p,new THREE.Group(),...xyz); }
function mesh(p,g,m,...xyz) { return place(p,new THREE.Mesh(g,m),...xyz); }
function oval(p,m,x,y,z,w,h=w,d=w,n=10) {
  const o = mesh(p,cached(shapes,'s'+n,()=>new THREE.SphereGeometry(1,n,Math.ceil(n*.65))),m,x,y,z);
  o.scale.set(w,h,d);
  return o;
}
function lump(p,m,x,y,z,w,h,d,detail=0) {
  const o = mesh(p,cached(shapes,'r'+detail,()=>new THREE.DodecahedronGeometry(1,detail)),m,x,y,z);
  o.scale.set(w,h,d);
  return o;
}
function shaft(p,m,x,y,z,top,bottom,h,n=10) {
  return mesh(p,cached(shapes,['c',top,bottom,h,n].join(),
    ()=>new THREE.CylinderGeometry(top,bottom,h,n)),m,x,y,z);
}
function rod(p,m,a,b,r,t=r,n=7) {
  const start = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(start);
  const o = shaft(p,m,...start.addScaledVector(v,.5).toArray(),t,r,v.length(),n);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
  return o;
}
function ring(p,m,x,y,z,r,t,n=16) {
  return mesh(p,cached(shapes,['o',r,t,n].join(),()=>new THREE.TorusGeometry(r,t,5,n)),m,x,y,z);
}
function panel(p,m,x,y,z,points,d,b=.004) {
  const geo = cached(shapes,['p',d,b,...points].join(),()=>{
    const path = new THREE.Shape(points.map(([u,v])=>new THREE.Vector2(u,v)));
    const g = new THREE.ExtrudeGeometry(path,{depth:d,bevelEnabled:b>0,
      bevelSegments:1,bevelThickness:b,bevelSize:b});
    g.translate(0,0,-d/2);
    const uv = g.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*2,uv.getY(i)*.8);
    return g;
  });
  return mesh(p,geo,m,x,y,z);
}
function block(p,m,x,y,z,w,h,d,b=.006) {
  const a=w/2-b, c=h/2-b;
  return panel(p,m,x,y,z,[[-a,-c],[a,-c],[a,c],[-a,c]],d-2*b,b);
}
function turned(p,m,x,y,z,profile,n=14) {
  return mesh(p,cached(shapes,['l',n,...profile].join(),
    ()=>new THREE.LatheGeometry(profile.map(v=>new THREE.Vector2(...v)),n)),m,x,y,z);
}
function arc(r,start,end,n) {
  return Array.from({length:n+1},(_,i)=>{
    const a=start+(end-start)*i/n;
    return [r*Math.cos(a),r*Math.sin(a)];
  });
}

// Allow hit flashes and pickup tints without affecting other instances.
function finish(g) {
  const local=new Map();
  g.traverse(o=>{
    if(o.isMesh && shared.has(o.material)){
      const original=o.material;
      o.material=cached(local,original,()=>original.clone());
    }
  });
  return g;
}

export function makeSlime() {
  const g=group();
  const body=turned(g,new THREE.MeshPhysicalMaterial({color:0x59dc39,roughness:.17,transparent:true,opacity:.62,depthWrite:false,
    clearcoat:.85,clearcoatRoughness:.12,emissive:0x163c04}),
    0,0,0,[[0,0],[.34,0],[.47,.045],[.51,.14],[.48,.29],[.41,.53],
      [.32,.67],[.19,.76],[.08,.79],[0,.8]],24);
  for(const s of sides) {
    oval(body,bone,s*.168,.438,.41,.102,.132,.067,14);
    oval(body,paint(0x10211c,0,.18),s*.154,.43,.468,.052,.078,.032);
    oval(body,bone,s*.154-.015,.462,.495,.014);
    oval(body,paint(0xb5ee53,0,.25),s*.33,.276,.348,.033,.019,.022);
  }
  const jelly=glow(0x98ed36,.48);
  jelly.transparent=true;
  jelly.opacity=.72;
  jelly.depthWrite=false;
  oval(body,jelly,0,.302,0,.37,.293,.354,16).renderOrder=-2;
  const air=glow(0xcaff91,.45);
  air.transparent=true;
  air.opacity=.68;
  air.depthWrite=false;
  for(const [x,y,z,r] of [[-.3,.208,.249,.055],[-.226,.156,.326,.022],
    [.29,.306,.273,.041],[.352,.363,.156,.021],[.117,.605,.274,.046],
    [.047,.652,.218,.019],[-.078,.231,.401,.034]])
    oval(body,air,x,y,z,r,r,r,8).renderOrder=-1;
  const glint=glow(0xf4ffdf,.65);
  oval(body,glint,-.184,.672,.262,.079,.031,.038).rotation.z=.49;
  oval(body,glint,-.272,.598,.243,.023);
  g.userData.body=body;
  return finish(g);
}

export function makeBat() {
  const g=group(), fur=paint(0x302838), membrane=paint(0x633e56);
  oval(g,fur,0,0,0,.076,.129,.064);
  oval(g,fur,0,.07,.026,.087,.074,.071);
  for(const s of sides) {
    rod(g,fur,[s*.045,.108,.02],[s*.086,.212,.006],.042,.003);
    oval(g,glow(0xff2211),s*.036,.077,.089,.017,.011,.009);
    rod(g,bone,[s*.02,.034,.084],[s*.018,.002,.086],.009,0);
    const wing=group(g,s*.055,.04,0);
    wing.scale.x=s;
    g.userData[s<0?'wingL':'wingR']=wing;
    panel(wing,membrane,0,0,0,[[0,0],[.14,.114],[.264,.089],[.395,.008],
      [.33,.002],[.28,-.039],[.256,-.086],[.204,-.061],[.159,-.071],
      [.118,-.13],[.076,-.098],[0,-.113]],.009,.001);
    rod(wing,fur,[0,0,0],[.14,.114,0],.021,.014);
    for(const [x,y] of [[.395,.008],[.256,-.086],[.118,-.13],[0,-.113]])
      rod(wing,fur,[.14,.114,.005],[x,y,.006],.011,.003);
  }
  return finish(g);
}

export function makeRock(radius=.105) {
  const g=group();
  const geo=cached(shapes,'rough',()=>{
    const a=new THREE.IcosahedronGeometry(1,1), pos=a.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const r=.91+.09*Math.sin(13*x+8*y-17*z);
      pos.setXYZ(i,r*x,r*y,r*z);
    }
    a.computeVertexNormals();
    return a;
  });
  mesh(g,geo,stone(0x796f65)).scale.set(radius,.86*radius,radius);
  return finish(g);
}

export function makeGoblin() {
  const g=group(), skin=paint(0x859849), cloth=paint(0x993f26);
  shaft(g,cloth,0,.48,0,.18,.236,.4);
  shaft(g,hide,0,.455,0,.217,.226,.079);
  block(g,bronze,0,.455,.224,.088,.058,.018);
  for(let i=0;i<10;i++){
    const hem=group(g);
    hem.rotation.y=i*pi/5;
    panel(hem,cloth,0,.292,.222,[[-.07,.025],[.07,.025],[.041,-.045-(i%3)*.028]],.022,0);
  }
  oval(g,skin,0,.859,.025,.27,.232,.216,14);
  oval(g,skin,0,.746,.164,.185,.109,.128);
  lump(g,skin,0,.821,.251,.068,.075,.083);
  for(const s of sides){
    shaft(g,skin,s*.127,.197,0,.096,.076,.248);
    oval(g,hide,s*.13,.078,.036,.111,.078,.152);
    rod(g,skin,[s*.198,.867,0],[s*.454,1.043,-.055],.106,.006);
    rod(g,paint(0xad7055),[s*.23,.88,.066],[s*.389,1,.002],.054,.002);
    oval(g,paint(0xffcb53),s*.104,.877,.218,.062,.045,.03);
    oval(g,dark,s*.094,.872,.246,.017,.028,.009);
    rod(g,skin,[s*.034,.9,.245],[s*.193,.964,.175],.031,.052);
    rod(g,bone,[s*.112,.696,.256],[s*.127,.78,.289],.027,0);
    const arm=group(g,s*.226,.61,0);
    oval(arm,skin,0,0,0,.101);
    rod(arm,skin,[0,0,0],[s*.081,-.198,.01],.091,.065);
    rod(arm,hide,[s*.081,-.18,.01],[s*.086,-.294,.099],.082,.067);
    oval(arm,skin,s*.086,-.322,.119,.085,.083,.089);
    if(s<0){
      const rock=makeRock(.126).children[0];
      place(arm,rock,-.092,-.354,.215);
      Object.assign(g.userData,{arm,rock});
    }
  }
  return finish(g);
}

export function makeSword() {
  const g=group();
  shaft(g,hide,0,0,0,.02,.022,.18);
  for(let i=-3;i<=3;i++) shaft(g,bronze,0,i*.023,0,.022,.022,.003,8);
  lump(g,bronze,0,-.101,0,.036,.034,.03);
  panel(g,bronze,0,.107,0,[[-.154,.029],[-.127,-.007],[0,-.024],[.127,-.007],
    [.154,.029],[.064,.015],[0,.042],[-.064,.015]],.032,.006);
  panel(g,steel,0,.13,0,[[-.037,0],[.037,0],[.025,.558],[0,.68],[-.025,.558]],.009,.005);
  for(const s of sides)
    panel(g,iron,0,.157,s*.01,[[-.009,0],[.009,0],[.005,.476],[0,.524],[-.005,.476]],.002,0);
  lump(g,gold,0,.111,0,.038,.039,.03);
  return finish(g);
}

export function makeShield() {
  const g=group(), face=group(g);
  face.rotation.y=pi;
  const outline=[...arc(.291,pi,0,12).map(([x,y])=>[x,.08+y*.98]),
    [.291,-.082],[.219,-.252],[0,-.369],[-.219,-.252],[-.291,-.082]];
  panel(face,steel,0,0,0,outline,.046,.007);
  panel(face,wood(),0,0,.026,outline.map(([x,y])=>[x*.9,y*.92]),.019);
  for(const s of sides){
    for(const [x,y,h] of [[.066,.012,.574],[.194,.039,.411]])
      block(face,hide,s*x,y,.036,.004,h,.002,0);
    for(const y of [-.153,.153]) oval(face,steel,s*.193,y,.037,.014,.014,.009,7);
    rod(face,hide,[s*.096,0,-.018],[s*.096,0,-.094],.014);
  }
  rod(face,hide,[-.1,0,-.09],[.1,0,-.09],.018);
  ring(face,bronze,0,0,.039,.111,.012);
  oval(face,steel,0,0,.039,.103,.103,.078,14);
  return finish(g);
}

export function makeKnight() {
  const g=group(), wine=paint(0xa5263b);
  // Keep a cool reflected fill in the unlit facets without an environment map.
  const plate=new THREE.MeshStandardMaterial({color:0x3a4150,metalness:.85,
    roughness:.35,emissive:0x303848});
  const trim=new THREE.MeshStandardMaterial({color:0xe1a464,metalness:.56,
    roughness:.42,emissive:0x60351b});
  panel(g,wine,0,.897,.253,[[-.138,.05],[.138,.05],[.111,-.343],
    [.022,-.424],[-.009,-.365],[-.043,-.43],[-.132,-.379]],.019);
  cut(g,0,.703,.269,[[0,.125],[-.069,.022],[0,-.106],[.069,.022],[0,.125]],.019,trim);
  shaft(g,plate,0,1.403,0,.13,.15,.155,12);
  shaft(g,trim,0,1.361,0,.171,.234,.055,12).scale.z=.86;
  shaft(g,trim,0,1.458,0,.178,.172,.024,12);
  turned(g,plate,0,0,0,[[0,.688],[.316,.694],[.234,.953],[.32,1.213],
    [.269,1.313],[.154,1.355],[0,1.355]],12).scale.z=.76;
  shaft(g,hide,0,.94,0,.259,.264,.061).scale.z=.86;
  block(g,trim,0,.94,.269,.114,.065,.024);
  lump(g,bronze,0,1.21,.232,.072,.113,.028);
  turned(g,plate,0,1.431,0,[[0,0],[.154,.015],[.199,.124],[.167,.234],
    [.095,.312],[0,.318]],12);
  shaft(g,dark,0,1.555,0,.202,.2,.05,12);
  block(g,glow(0xff5028),0,1.554,.196,.245,.018,.014,.003);
  rod(g,bronze,[0,1.683,0],[0,1.775,-.02],.043,.028);
  panel(g,wine,0,1.744,0,[[0,0],[.019,.093],[-.099,.15],[-.256,.121],
    [-.381,-.066],[-.237,.004],[-.119,.044]],.063,.01).rotation.y=-pi/2;
  for(const s of sides){
    shaft(g,dark,s*.154,.606,0,.126,.102,.398,8);
    shaft(g,plate,s*.154,.313,0,.122,.088,.39,8);
    lump(g,plate,s*.154,.508,.068,.137,.149,.105);
    oval(g,iron,s*.154,.104,.057,.133,.104,.201,8);
    const a=group(g,s*.332,1.284,0);
    oval(a,plate,0,0,0,.186,.158,.186,9);
    shaft(a,trim,0,-.069,0,.183,.172,.024,9);
    shaft(a,plate,0,-.218,0,.097,.08,.253,8);
    shaft(g,trim,s*.154,.403,0,.126,.123,.029,8);
    rod(g,trim,[s*.013,1.59,.197],[s*.168,1.608,.114],.012,.018,6);
    rod(g,trim,[s*.02,1.177,.25],[s*.211,1.285,.15],.012,.022,6);
    const wrist=s<0?[0,-.514,.234]:[-.119,-.296,.3];
    const forearm=group(a,0,-.321,0);
    rod(forearm,plate,[0,0,0],[wrist[0],wrist[1]+.321,wrist[2]],.118,.085,8);
    lump(a,plate,...wrist,.099,.113,.092);
    if(s<0){
      g.userData.swordArm=a;
      const sword=place(a,makeSword(),0,-.51,.24);
      sword.rotation.x=1.22;
      sword.scale.setScalar(1.23);
    }else{
      g.userData.shieldArm=a;
      const shield=place(a,makeShield(),wrist[0],wrist[1],wrist[2]+.12);
      // game.js turns the arm during windup. Counter-rotate at the grip.
      shield.updateMatrix=function(){
        this.rotation.y=pi-a.rotation.y;
        this.position.x=wrist[0]-.12*Math.sin(a.rotation.y);
        this.position.z=wrist[2]+.12*Math.cos(a.rotation.y);
        THREE.Group.prototype.updateMatrix.call(this);
      };
      shield.scale.setScalar(1.33);
    }
  }
  return finish(g);
}

// A dark cut with a narrower luminous inlay, on a flat front facet.
function cut(p,x,y,z,points,width,light) {
  for(const mat of light ? [dark,light] : [dark]){
    const w=mat===dark ? width : width*.44;
    const vertices=[];
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1], [c,d]=points[i];
      const k=w/(2*Math.hypot(c-a,d-b)), u=(c-a)*k,v=(d-b)*k;
      const A=[a-u+v,b-v-u,0], B=[c+u+v,d+v-u,0];
      const C=[c+u-v,d+v+u,0], D=[a-u-v,b-v+u,0];
      vertices.push(...A,...B,...C,...A,...C,...D);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.computeVertexNormals();
    mesh(p,geo,mat,x,y,z+(mat===dark ? .002:.004));
  }
}

function crag(p,m,x,y,z,w,h,d,b) {
  const u=w/2-b, v=h/2-b;
  return panel(p,m,x,y,z,[[-u,-v*.56],[-u*.53,-v],[u*.76,-v*.91],
    [u,-v*.32],[u*.92,v*.71],[u*.38,v],[-u*.73,v*.86],[-u,v*.39]],d-2*b,b);
}

export function makeGolem() {
  const g=group(), granite=stone(0x75786b), shale=stone(0x444a42);
  const head=group(g,0,2.634,0), eyes=[];
  // Reuse the chipped, flat-shaded icosahedron from the thrown rocks.
  function boulder(parent,mat,x,y,z,w,h,d,tilt){
    const rock=makeRock().children[0];
    rock.material=mat;
    rock.scale.set(w,h,d);
    rock.rotation.z=tilt;
    place(parent,rock,x,y,z);
  }
  const ember=glow(0xff831d,1.35), chalk=stone(0xada58f);
  const sigil=[[0,-.24],[0,-.12],[-.115,.02],[0,.16],[.115,.02],[0,-.12],[0,.23]];
  crag(head,granite,0,.246,.079,.94,.527,.787,.072);
  crag(head,shale,0,.044,.389,.54,.24,.32,.04);
  crag(head,chalk,0,.216,.532,.128,.287,.157,.022);
  block(head,dark,0,.24,.47,.764,.151,.07,.027);
  lump(head,moss(),-.19,.497,.008,.34,.076,.366);
  lump(g,shale,0,1.144,0,.822,.54,.551);
  crag(g,granite,0,1.99,0,1.63,1.298,1.17,.17);
  lump(g,shale,0,2.49,0,.78,.29,.49);
  shaft(g,shale,0,1.9,.611,.531,.531,.194,12).rotation.x=pi/2;
  ring(g,bronze,0,1.9,.711,.438,.044,12);
  const core=mesh(g,new THREE.SphereGeometry(.35,16,10),glow(0xff6508,3),0,1.9,.75);
  Object.assign(g.userData,{core,head,eyes});
  for(const s of sides){
    const side=group(head);
    side.scale.x=s;
    eyes.push(block(side,glow(0xff9b19,3),.199,.231,.51,.206,.059,.025,.009));
    crag(side,chalk,.217,.358,.484,.452,.165,.237,.031).rotation.z=.24;
    crag(side,granite,.265,.105,.459,.308,.161,.198,.028).rotation.z=.38;
    cut(head,s*.085,.04,.549,[[0,.038],[0,-.043]],.019);
    crag(g,shale,s*.447,.746,0,.525,.89,.594,.084);
    boulder(g,granite,s*.447,1.139,.187,.355,.338,.353,s*.46);
    lump(g,granite,s*.453,.757,.235,.298,.282,.201);
    block(g,granite,s*.477,.268,.117,.754,.536,.933,.112);
    cut(g,s*.477,.268,.584,[[-.1,.16],[0,.06],[-.035,.025],[.063,-.13]],.018);
    lump(g,moss(),s*.613,.491,.199,.25,.107,.328);
    const arm=group(g,s*1.064,2.332,0);
    if(s<0) g.userData.armR=arm;
    const heavy=s<0;
    lump(arm,shale,0,-.384,0,.364,.682,.367);
    boulder(arm,granite,-s*.257,.061,-.104,.367,.407,.462,-s*.42);
    boulder(arm,shale,s*.078,-.618,.013,.328,.32,.381,s*.25);
    const shoulder=group(arm,0,heavy ? .046:-.042,0);
    shoulder.rotation.z=-s*(heavy ? .24:.13);
    crag(shoulder,heavy?chalk:granite,0,0,0,heavy ? .91:.792,.735,.93,.102);
    cut(shoulder,0,0,.465,[[-.14,.19],[-.032,.08],[-.08,.015],[.13,-.176]],.025);
    cut(shoulder,0,0,.465,[[-.032,.08],[.084,.064],[.124,.11]],.014);
    boulder(shoulder,granite,-s*.15,.283,-.098,.262,heavy ? .245:.162,.31,s*.36);
    lump(shoulder,moss(),0,.294,0,.45,.139,.452);
    lump(shoulder,stone(0x829942),s*.135,.214,.368,.216,.116,.132);
    lump(shoulder,moss(),s*.218,.118,.399,.076,.158,.083);
    for(let i=-2;i<=2;i++){
      const leaf=panel(shoulder,paint(i%2?0x91ba49:0x567e35),s*.12,.35,.08+i*.04,
        [[0,0],[-.048,.11],[.016,heavy ? .299:.21],[.039,.093]],.009,0);
      leaf.rotation.z=i*.55;
      leaf.rotation.y=i*.42;
    }
    const fist=group(arm,s*.079,heavy?0:.076,.106);
    crag(fist,heavy?granite:chalk,0,-.929,0,heavy ? .779:.69,.86,.802,.092);
    cut(fist,0,-.929,.401,sigil,.058,ember);
    crag(fist,shale,0,-1.458,.066,.79,.55,.802,.08);
    for(let i=-1;i<=1;i++)
      crag(fist,i?granite:chalk,i*.231,-1.485+i*.028,.402,.235,.413,.259,.046);
    lump(fist,granite,-s*.293,-1.364,.29,.157,.203,.191);
    const plate=group(g,s*.242,1.9,1.19);
    g.userData[s<0?'plateL':'plateR']=plate;
    const shell=group(plate);
    shell.scale.x=s;
    panel(shell,granite,0,0,0,[[-.211,-.48],[.091,-.424],[.244,-.193],
      [.244,.193],[.091,.424],[-.211,.48]],.139,.03);
    block(shell,bronze,-.151,0,.104,.028,.762,.015,.005);
    cut(shell,.025,0,.1,sigil,.049,ember);
    cut(shell,0,0,.1,[[.16,.25],[.086,.202],[.096,.168],[.055,.14]],.014);
    lump(shell,moss(),.029,.419,.019,.193,.081,.127);
    block(g,shale,s*.593,1.914,.648,.239,.643,.318,.05);
  }
  return finish(g);
}

export function makeChest() {
  const g=group(), lid=group(g,0,.333,-.247);
  for(const s of sides){
    for(let i=0;i<3;i++)
      block(g,wood(i===1?0x934721:0xbb7138),0,.058+i*.109,s*.225,.772,.106,.041);
    block(g,wood(),s*.361,.164,0,.047,.323,.416);
    for(const z of sides) block(g,gold,s*.283,.17,z*.234,.052,.34,.032);
  }
  block(g,wood(),0,.032,0,.779,.064,.46);
  for(const s of sides) block(g,bronze,0,.31,s*.229,.792,.039,.043);
  const roof=arc(.241,pi,0,10).map(([x,y])=>[x,y*.87]);
  panel(lid,wood(),0,0,.247,roof,.768,.005).rotation.y=pi/2;
  for(const s of sides){
    panel(lid,gold,s*.283,0,.247,roof.map(([x,y])=>[x*1.025,y*1.032]),.049)
      .rotation.y=pi/2;
    for(const y of [.072,.263,.392]) oval(y>.33?lid:g,bronze,s*.283,
      y>.33?y-.333:y,y>.33?.486:.25,.013,.013,.008,7);
  }
  block(lid,gold,0,-.027,.503,.145,.151,.028,.012);
  oval(lid,dark,0,-.011,.52,.022,.023,.006);
  shaft(lid,dark,0,-.044,.52,.008,.017,.049,6).scale.z=.32;
  Object.assign(g.userData,{lid,glow:place(g,new THREE.PointLight(0xffbb44,0,3),0,.29,.096)});
  return finish(g);
}

function mist() {
  const m=glow(0xa0eaff,1.65);
  if(typeof document==='undefined') return m;
  const map=cached(maps,'mist',()=>{
    const c=document.createElement('canvas');
    c.width=128; c.height=192;
    const ctx=c.getContext('2d');
    if(!ctx) return null;
    for(let y=0;y<192;y++) for(let x=0;x<128;x++){
      const wave=Math.sin(y*.17+2*Math.sin(x*.092))+Math.cos(x*.21+y*.085);
      const v=Math.max(0,1-Math.abs(x-64)/61+wave*.124);
      ctx.fillStyle='rgb('+[25+180*v,87+141*v,189+62*v].map(Math.floor).join(',')+')';
      ctx.fillRect(x,y,1,1);
    }
    return new THREE.CanvasTexture(c);
  });
  m.map=m.emissiveMap=map;
  return m;
}

export function makeDoor() {
  const g=group();
  const portal=mesh(g,new THREE.PlaneGeometry(1.81,3.01,32,1),mist(),0,1.505,-.13);
  // Curve the top edge in the plane so that no light spills past the masonry.
  const pos=portal.geometry.attributes.position;
  for(let i=0;i<pos.count;i++) if(pos.getY(i)>0)
    pos.setY(i,.595+Math.sqrt(Math.max(0,.819025-pos.getX(i)**2)));
  const eye=mesh(g,new THREE.SphereGeometry(.25,16,10),stone(),0,3.7,.068);
  oval(eye,glow(0x39edff),0,0,.226,.125,.125,.043);
  oval(eye,dark,0,0,.268,.029,.091,.009);
  ring(g,bronze,0,3.7,.08,.272,.031);
  block(g,stone(),0,3.405,0,.434,.238,.36,.033);
  cut(g,0,3.199,.335,[[0,.115],[-.082,0],[0,-.119],[.082,0],[0,.115]],.028,bronze);
  lump(g,bronze,0,3.199,.349,.031,.054,.018);
  const lock=block(g,gold,0,1.5,.12,.392,.324,.134,.027);
  ring(lock,gold,0,.183,0,.122,.032);
  oval(lock,dark,0,.032,.068,.049,.049,.012);
  shaft(lock,dark,0,-.035,.069,.015,.034,.101).scale.z=.21;
  Object.assign(g.userData,{portal,eye,lock});
  for(const s of sides){
    for(let i=0;i<6;i++)
      block(g,stone(i%2?0x867f74:0x989386),s*1.1,.175+i*.35,0,.4,.348,.5+.03*Math.sin(i*4+s),.023+.009*(i%3));
    const slab=group(g,s*.45,0,0);
    g.userData[s<0?'slabL':'slabR']=slab;
    const leaf=group(slab);
    leaf.scale.x=s;
    for(let i=0;i<5;i++){
      const a=.18*i, b=a+.18;
      const top=x=>2.1+Math.sqrt(Math.max(0,.81-x*x));
      panel(leaf,wood(i%2?0x854224:0x985432),-.45,0,i===0||i===4?0:-.034,
        [[a+.004,.004],[b-.004,.004],[b-.004,top(b)],[a+.004,top(a)]],.083,.004);
    }
    for(const x of [-.274,.274])
      block(leaf,wood(0x67351e),x,1.038,.029,.046,2.063,.046,.009);
    for(const y of [.39,1.16,2.018]){
      panel(leaf,iron,0,y,.052,[[-.404,0],[-.315,.06],[.45,.06],[.45,-.06],[-.315,-.06]],.026);
      for(const x of [-.299,-.087,.125,.337])
        shaft(leaf,x<-.2?bronze:paint(0x899099,.5,.45),x,y,.074,.019,.033,.024,6).rotation.x=pi/2;
    }
    ring(leaf,bronze,-.151,1.247,.112,.078,.016,12);
    block(leaf,bronze,-.151,1.333,.087,.052,.052,.08);

  }
  for(let i=0;i<13;i++){
    const a=i*pi/13+.003,b=(i+1)*pi/13-.003;
    panel(g,stone(i%2?0x908b80:0xa29a89),0,2.1,0,
      [...arc(1.286,a,b,2),...arc(.915,b,a,2)],i===6?.64:.506+.024*Math.cos(i*3),.014);
  }
  return finish(g);
}

export function makePillarTorch() {
  const g=group();
  for(let i=0;i<6;i++){
    const r=i===0||i===5 ? .35:.299+.006*Math.cos(i*3);
    turned(g,stone(i%2?0x938d80:0x827f76),0,i*.5,0,
      [[0,0],[r-.029,0],[r,.026+i*.004],[r,.451+i*.003],[r-.029,.498],[0,.498]],12);
  }
  for(const y of [.47,2.528])
    shaft(g,stone(0xb1a695),0,y,0,.337,.337,.045,12);
  for(let i=0;i<10;i++){
    const stud=group(g);
    stud.rotation.y=(i+.5)*pi/5;
    lump(stud,bronze,0,2.1,.31,.029,.03,.025);
  }
  shaft(g,iron,0,2.1,0,.321,.321,.121,12);
  rod(g,iron,[0,2.1,.269],[0,2.1,.567],.043);
  rod(g,iron,[0,1.837,.264],[0,2.1,.531],.025);
  turned(g,iron,0,2.046,.55,[[0,0],[.069,0],[.156,.222],[.161,.246],[0,.246]]);
  shaft(g,bronze,0,2.261,.55,.164,.157,.031);
  const mat=glow(0xff690b,2.4);
  Object.assign(mat,{blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:.84});
  const flame=turned(g,mat,0,2.282,.55,[[0,0],[.105,.015],[.128,.129],[.062,.246],[0,.463]],11);
  flame.rotation.z=-.115;
  turned(flame,glow(0xffce52),0,0,0,[[0,0],[.071,.02],[.078,.1],[0,.297]],8);
  Object.assign(g.userData,{flame,light:place(g,new THREE.PointLight(0xff862f,6,9),0,2.483,.606)});
  return finish(g);
}

export function makeCrystal(colorHex) {
  const g=group();
  turned(g,stone(),0,0,0,[[0,0],[.361,0],[.361,.111],[.248,.174],
    [.182,.644],[.287,.713],[.287,.809],[.19,.839],[0,.839]],8);
  for(const y of [.154,.735]) shaft(g,bronze,0,y,0,.292,.292,.033,8);
  const m=glow(colorHex,.15);
  m.flatShading=true;
  m.metalness=.22;
  g.userData.gem=turned(g,m,0,1.4,0,[[0,-.35],[.173,-.084],[.153,.167],[0,.35]],6);
  return finish(g);
}

export function makeRockWall() {
  const g=group(), rocks=[];
  for(let j=0;j<4;j++){
    const count=j%2?4:3, w=2.6/count;
    for(let i=0;i<count;i++){
      const x=(i+.5)*w-1.3;
      const rock=lump(g,stone([0x807a71,0x706d67,0x989084][(i+j)%3]),
        x,.377+j*.68,0,w*.59,.423,.454,1);
      rocks.push(rock);
      // Inset the fracture stripes onto the front facets with a ray per vertex.
      const ray=new THREE.Raycaster(), v=new THREE.Vector3(0,0,-1);
      rock.updateMatrixWorld();
      const positions=[];
      for(const [u,y] of [[-.31,.68],[-.06,.31],[-.19,.2],[.12,-.16],[.03,-.32],[.26,-.73]]){
        for(const offset of [-.026,.026]){
          ray.set(new THREE.Vector3(x+(u+offset)*rock.scale.x,rock.position.y+y*.423,1),v);
          const hit=ray.intersectObject(rock,false)[0];
          positions.push(u+offset,y,(hit ? hit.point.z/.454 : .8)+.026);
        }
      }
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      const index=[];
      for(let k=0;k<10;k+=2) index.push(k,k+2,k+1,k+1,k+2,k+3);
      geo.setIndex(index);
      geo.computeVertexNormals();
      mesh(rock,geo,dark);
      if((i+j)%2) rock.rotation.z=pi;
    }
  }
  g.userData.rocks=rocks;
  return finish(g);
}

export function makeArrow() {
  const g=group();
  rod(g,wood(0xd4934b),[0,0,.35],[0,0,-.278],.006);
  rod(g,steel,[0,0,-.252],[0,0,-.35],.02,0,4);
  for(let i=0;i<3;i++){
    const vane=group(g);
    vane.rotation.z=i*2*pi/3;
    panel(vane,i?bone:ruby,0,0,.217,[[0,0],[.066,.024],[.116,.024],[.102,0]],.002,0)
      .rotation.y=-pi/2;
  }
  return finish(g);
}

export function makeBow() {
  const g=group();
  shaft(g,hide,0,0,0,.019,.019,.182);
  for(const s of sides){
    const limb=group(g);
    limb.scale.y=s;
    panel(limb,wood(0xca8042),0,0,0,[[-.017,.074],[-.031,.162],[-.004,.279],
      [.053,.377],[.059,.41],[.042,.446],[.056,.446],[.079,.409],[.074,.369],
      [.024,.274],[.013,.167],[.019,.074]],.024,.003).rotation.y=-pi/2;
    shaft(g,bronze,0,s*.093,0,.024,.024,.026);
    rod(g,bronze,[0,s*.421,.061],[0,s*.443,.051],.013,.011);
  }
  const string=mesh(g,cached(shapes,'bowstring',()=>new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.442,0),
      new THREE.Vector3(.023,0,0),new THREE.Vector3(0,.442,0)]),2,.0016,5,false)),bone,0,0,.055);
  const arrow=place(g,makeArrow(),.023,0,-.295);
  Object.assign(g.userData,{string,arrow});
  return finish(g);
}

export function makeBomb() {
  const g=group();
  oval(g,paint(0x23232b,.52,.31),0,0,0,.14,.14,.14,20);
  shaft(g,bronze,0,.14,0,.034,.045,.043);
  rod(g,hide,[0,.152,0],[.016,.207,0],.009);
  rod(g,hide,[.016,.207,0],[.062,.224,0],.009);
  g.userData.spark=lump(g,glow(0xff7513,4),.062,.224,0,.019,.024,.018);
  return finish(g);
}

export function makeHeart() {
  const g=group();
  const half=[[0,.064],[.025,.091],[.056,.101],[.084,.096],[.104,.076],
    [.111,.046],[.106,.016],[.087,-.013],[.051,-.05],[0,-.097]];
  panel(g,new THREE.MeshPhysicalMaterial({color:0xe31132,roughness:.2,clearcoat:1}),
    0,0,0,[...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])],.045,.013);
  return finish(g);
}

export function makeCoin() {
  const g=group();
  shaft(g,gold,0,0,0,.099,.099,.017,28).rotation.x=pi/2;
  for(const s of sides){
    ring(g,gold,0,0,s*.009,.089,.007,24);
    panel(g,gold,0,0,s*.011,[[0,.063],[.02,.014],[.053,0],[.02,-.014],
      [0,-.063],[-.02,-.014],[-.053,0],[-.02,.014]],.006,.002);
  }
  return finish(g);
}

export function makeKey() {
  const g=group();
  ring(g,gold,0,.144,0,.068,.013,24);
  ring(g,bronze,0,.144,0,.044,.005);
  lump(g,ruby,0,.144,0,.034,.047,.019);
  shaft(g,gold,0,-.074,0,.015,.015,.302);
  for(const y of [.062,.033,-.124]) shaft(g,gold,0,y,0,.026,.026,.015);
  panel(g,gold,0,-.207,0,[[0,0],[.074,0],[.074,.023],[.049,.023],
    [.049,.045],[.066,.045],[.066,.06],[0,.06]],.021,.003);
  return finish(g);
}

export function makeCrown() {
  const g=group();
  turned(g,gold,0,0,0,[[.142,0],[.16,0],[.167,.067],[.151,.067],[.142,0]],24);
  for(let i=0;i<8;i++){
    const point=group(g);
    point.rotation.y=i*pi/4;
    const h=i%2?.133:.181;
    panel(point,gold,0,0,.151,[[-.062,.058],[0,h],[.062,.058]],.013,.004);
    lump(point,i%2?paint(0x189e94,.2,.19):ruby,0,.063,.166,.022,.034,.012);
    oval(point,gold,0,h,.151,.011,.011,.011,7);
  }
  return finish(g);
}
