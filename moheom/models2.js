import * as THREE from 'three';

const pi = Math.PI, sides = [-1, 1];
const shapes = new Map(), paints = new Map();
function cached(cache, key, build) {
  if (!cache.has(key)) cache.set(key, build());
  return cache.get(key);
}

let grain;
function timber(color) {
  if (typeof document === 'undefined') return paint(color);
  if (!grain) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    if (!ctx) return paint(color);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,64,64);
    ctx.strokeStyle = '#0002';
    for (let i=0; i<15; i++) {
      ctx.beginPath();
      for (let y=0; y<=64; y++)
        ctx.lineTo(i*4.5+2*Math.sin(i+y*pi/32),y);
      ctx.stroke();
    }
    grain = new THREE.CanvasTexture(c);
  }
  return cached(paints,'w'+color,()=>new THREE.MeshStandardMaterial({color,map:grain}));
}
function paint(color,metalness=0) {
  return cached(paints,[color,metalness].join(),()=>new THREE.MeshStandardMaterial({
    color,metalness,roughness:metalness ? .36 : .78
  }));
}
function glow(color,emissiveIntensity) {
  return new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity,roughness:.2});
}
const gold=paint(0xffc354,.52), bronze=paint(0xb47741,.48), iron=paint(0x384051,.55),
  dark=0x281d26, leather=0x603326, cream=0xffe8bc, skin=0xffbc87, red=0xd43838,
  stone=0x908f89, pale=0xc5bca6, slate=0x585965, blue=0x234887;
const wood = () => timber(0xad6133);
function place(p,o,x=0,y=0,z=0) {
  o.position.set(x,y,z);
  if (p) p.add(o);
  return o;
}
function group(p,...xyz) { return place(p,new THREE.Group(),...xyz); }
function mesh(p,g,m,...xyz) {
  const o = new THREE.Mesh(g,typeof m==='number' ? paint(m) : m);
  o.castShadow = true;
  return place(p,o,...xyz);
}
function box(p,m,x,y,z,w,h,d) {
  const o=mesh(p,cached(shapes,'box',()=>new THREE.BoxGeometry()),m,x,y,z);
  o.scale.set(w,h,d);
  return o;
}
// Ellipsoid radii. Eight meridians keep even the small faces inexpensive.
function oval(p,m,x,y,z,w,h=w,d=w) {
  const o=mesh(p,cached(shapes,'ball',()=>new THREE.SphereGeometry(1,18,13)),m,x,y,z);
  o.scale.set(w,h,d);
  return o;
}
function drum(p,m,x,y,z,r,h,t=r,n=12) {
  n = n===8 || n===12 ? 18 : n;
  const g=cached(shapes,['d',t/r,n].join(),()=>new THREE.CylinderGeometry(t/r,1,1,n));
  const o=mesh(p,g,m,x,y,z);
  o.scale.set(r,h,r);
  return o;
}
function disc(p,m,x,y,z,r,d) {
  const o=drum(p,m,x,y,z,r,d);
  o.rotation.x=pi/2;
  return o;
}
// Outline in local XY, extruded equally to either side of the face.
function relief(p,m,x,y,z,points,depth,bevel=0) {
  const g=cached(shapes,['r',points,depth,bevel].join(),()=>{
    const s=new THREE.Shape();
    points.forEach(([a,b],i)=>i ? s.lineTo(a,b) : s.moveTo(a,b));
    s.closePath();
    return new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:!!bevel,
      bevelSize:bevel,bevelThickness:bevel,bevelSegments:1}).translate(0,0,-depth/2);
  });
  return mesh(p,g,m,x,y,z);
}
function slab(p,m,y,w,h,d=w,b=.03) {
  const a=w/2-b,c=d/2-b;
  const o=relief(p,m,0,y,0,[[-a,-c],[a,-c],[a,c],[-a,c]],h-2*b,b);
  o.rotation.x=-pi/2;
  return o;
}

function face(p,y,hair,complexion=skin) {
  const head=group(p,0,y,0);
  oval(head,complexion,0,.17,0,.254,.235,.234);
  oval(head,hair,0,.265,-.038,.278,.205,.26);
  for (const s of sides) {
    oval(head,complexion,s*.243,.15,0,.05,.064,.045);
    oval(head,hair,s*.222,.246,.071,.055,.107,.082);
    oval(head,dark,s*.092,.151,.214,.023,.043,.017);
    oval(head,0xef8667,s*.144,.099,.175,.037,.016,.014);
  }
  oval(head,hair,-.073,.346,.151,.172,.078,.088).rotation.z=.32;
  oval(head,hair,.132,.333,.143,.102,.073,.077).rotation.z=-.48;
  return head;
}
function boots(p,x,y) {
  const leg=group(p,x,y,0);
  drum(leg,0x353249,0,-.09,0,.072,.18,.082,8);
  drum(leg,leather,0,.105-y,0,.079,.136,.088,8);
  oval(leg,leather,0,.065-y,.038,.086,.065,.126);
  drum(leg,0x94502c,0,.168-y,0,.094,.039,.094,8);
  return leg;
}
export function makeHero() {
  const g=group(), u=g.userData, body=u.body=group(g,0,.304,0);
  u.legL=boots(g,.095,.31);
  u.legR=boots(g,-.095,.31);
  drum(body,blue,0,.16,0,.201,.32,.17);
  box(body,cream,0,.194,.178,.086,.202,.021);
  drum(body,leather,0,.074,0,.205,.061,.201);
  box(body,gold,0,.074,.205,.081,.055,.018);
  slab(body,timber(0x914825),.163,.32,.29,.16,.035).position.z=-.212;
  box(body,0xc4793f,0,.232,-.29,.308,.108,.045);
  box(body,gold,0,.173,-.318,.048,.06,.016);
  for (const s of sides) {
    const arm=u[s>0?'armL':'armR']=group(body,s*.222,.259,0);
    oval(arm,cream,0,-.082,0,.088,.127,.091);
    drum(arm,leather,0,-.203,0,.067,.087,.071,8);
    oval(arm,skin,0,-.266,.013,.067,.071,.071);
    box(body,leather,s*.114,.226,.139,.035,.172,.036).rotation.z=-s*.14;
  }
  face(body,.376,0x603022);
  oval(body,red,0,.339,0,.222,.079,.218);
  box(body,red,-.106,.251,.181,.087,.191,.038).rotation.z=-.35;
  oval(body,0xff5541,-.078,.327,.19,.066,.055,.047);

  const sword=u.sword=group(u.armR,0,-.266,.014);
  disc(sword,leather,0,0,0,.028,.235);
  oval(sword,gold,0,0,-.125,.041);
  box(sword,gold,0,0,.111,.224,.052,.048);
  relief(sword,paint(0xcdeaff,.45),0,0,.143,
    [[-.047,0],[.047,0],[.041,.39],[0,.49],[-.041,.39]],.024,.007).rotation.x=pi/2;
  box(sword,0x8099b0,0,.02,.32,.012,.004,.325);
  const shield=u.shield=group(u.armL,.048,-.18,.113);
  shield.rotation.y=.49;
  disc(shield,bronze,0,0,0,.187,.054);
  disc(shield,wood(),0,0,.029,.16,.024);
  for (const s of sides) box(shield,leather,s*.066,0,.042,.009,.278,.005);
  oval(shield,gold,0,0,.044,.058,.058,.029);
  const bow=u.bow=group(u.armL,0,-.266,.032);
  bow.visible=false;
  for (const s of sides) {
    box(bow,wood(),0,s*.109,-.044,.034,.253,.035).rotation.x=-s*.4;
    box(bow,gold,0,s*.255,-.131,.029,.122,.027).rotation.x=-s*.87;
  }
  box(bow,cream,0,0,-.176,.007,.584,.007);
  return g;
}

function villager(color,hair,complexion=skin) {
  const g=group();
  for (const s of sides) {
    boots(g,s*.095,.308);
    oval(g,color,s*.206,.419,0,.083,.164,.105);
    oval(g,complexion,s*.214,.329,.089,.065);
  }
  drum(g,color,0,.413,0,.237,.426,.166);
  drum(g,leather,0,.365,0,.219,.069,.209);
  oval(g,cream,0,.598,0,.204,.054,.2);
  g.userData.head=face(g,.63,hair,complexion);
  return g;
}
export function makeElder() {
  const white=0xfff5dc,g=villager(0x527273,white),h=g.userData.head;
  drum(g,0x527273,0,.264,0,.28,.422,.191);
  drum(g,0xe4b15e,0,.092,0,.28,.033,.276);
  oval(h,white,0,.008,.169,.181,.187,.096);
  for (const s of sides) {
    oval(h,white,s*.085,.197,.218,.069,.021,.019).rotation.z=s*.14;
    oval(h,white,s*.064,.062,.249,.089,.038,.041).rotation.z=-s*.29;
  }
  oval(h,skin,0,.097,.254,.049,.041,.043);
  drum(g,wood(),-.302,.365,.147,.023,.73,.032,8);
  oval(g,bronze,-.302,.72,.147,.051);
  oval(g,skin,-.271,.411,.144,.061);
  return g;
}
export function makeMerchant() {
  const g=villager(0x933b54,leather,0xcc8050),h=g.userData.head;
  oval(g,0x933b54,0,.387,0,.314,.271,.28);
  oval(g,gold,0,.523,.245,.054,.054,.024);
  slab(g,0x47776c,.55,.68,.745,.386,.065).position.z=-.323;
  for (const s of sides) {
    box(g,leather,s*.193,.553,-.326,.067,.753,.393);
    oval(g,wood(),s*.346,.435,-.25,.105,.152,.134);
    oval(h,leather,s*.065,.077,.224,.093,.037,.033).rotation.z=s*.24;
  }
  drum(h,0xebad51,0,.323,0,.442,.064,.266,16);
  drum(h,0xd5943b,0,.404,0,.261,.132,.169);
  drum(h,red,0,.375,0,.26,.044,.233);
  return g;
}
export function makeKid() {
  const g=villager(0xffb629,0x873d25);
  g.scale.setScalar(.8/1.1);
  for (const s of sides) oval(g.userData.head,0x873d25,s*.26,.292,-.057,.099);
  oval(g,0x28bfb6,0,.597,0,.226,.073,.211);
  return g;
}

export function makeHouse() {
  const g=group(), beam=timber(0x673726);
  slab(g,stone,.135,2.71,.27);
  box(g,cream,0,.945,0,2.59,1.55,2.59);
  relief(g,cream,0,1.71,0,[[-1.31,0],[1.31,0],[0,1.105]],2.59);
  for (const s of sides) {
    for (const t of sides) box(g,beam,s*1.282,.933,t*1.282,.148,1.69,.148);
    box(g,beam,0,1.67,s*1.311,2.7,.154,.11);
    box(g,beam,0,2.17,s*1.31,.13,.91,.1);
    // Overlapping courses, staggered end tiles.
    const roof=group(g,0,2.86,0);
    roof.rotation.z=-s*.674;
    for (let row=0;row<5;row++) {
      const x=s*(.19+row*.346);
      for (let j=0;j<6+row%2;j++) {
        const l=Math.max(0,j-.5*(row%2)),r=Math.min(6,j+1-.5*(row%2));
        const tile=slab(roof,[0xa63a28,0xb84530,0xc4553a,0xad4a34,0x96382b][(row*7+j*5+(s>0?2:0)+(row*j)%3)%5],
          -.018*row,.408,.147,(r-l)*.5-.006,.023);
        tile.position.x=x;
        tile.position.z=(l+r)*.25-1.5;
      }
    }
  }
  drum(g,0x913428,0,2.855,0,.133,3,.133,8).rotation.x=pi/2;
  box(g,stone,.864,2.44,-.69,.394,.92,.418);
  box(g,pale,.864,2.915,-.69,.502,.17,.504);
  box(g,dark,.864,3.001,-.69,.318,.008,.318);
  box(g,beam,-.49,.757,1.334,.957,1.514,.104);
  for (let i=0;i<5;i++) box(g,wood(),-.802+i*.156,.683,1.395,.15,1.366,.048);
  oval(g,gold,-.244,.686,1.443,.062,.062,.05);
  box(g,beam,.653,.989,1.33,.84,.78,.102);
  box(g,0xffbd58,.653,.989,1.386,.696,.636,.025);
  box(g,beam,.653,.989,1.412,.06,.67,.04);
  box(g,beam,.653,.989,1.412,.712,.06,.04);
  box(g,wood(),.653,.591,1.389,.961,.09,.202);
  disc(g,beam,0,2.12,1.365,.233,.062);
  disc(g,0xffbf59,0,2.12,1.401,.155,.026);
  return g;
}
export function makeSign() {
  const g=group();
  box(g,timber(leather),0,.45,0,.113,.9,.115);
  relief(g,wood(),0,.658,.093,[[-.423,-.15],[.284,-.15],[.45,0],[.284,.15],[-.423,.15]],.086,.014);
  for (const s of sides) disc(g,iron,-.347,.658+s*.087,.152,.024,.016);
  box(g,cream,0,.658,.154,.354,.047,.009);
  for (const s of sides) box(g,cream,.148,.658+s*.049,.155,.179,.042,.011).rotation.z=-s*.71;
  return g;
}
function pillar(height) {
  const g=group();
  slab(g,slate,.082,.734,.164);
  slab(g,pale,.19,.612,.092);
  drum(g,stone,0,height/2,0,.313,height-.28,.265,8).rotation.y=pi/8;
  slab(g,slate,height-.116,.552,.131);
  slab(g,pale,height-.044,.63,.088);
  return g;
}
function jewel(p,m,y,w,h) {
  const o=mesh(p,cached(shapes,'oct',()=>new THREE.OctahedronGeometry()),m,0,y,0);
  o.scale.set(w,h,w);
  o.rotation.y=pi/4;
  return o;
}
export function makeStatue() {
  const g=pillar(.872);
  drum(g,bronze,0,.891,0,.162,.078,.246);
  for (const s of sides) {
    box(g,bronze,s*.153,.502,.239,.038,.433,.049);
    drum(g,pale,s*.229,.954,0,.067,.198,.008,6);
  }
  jewel(g,0x35bfff,.495,.096,.147).position.z=.263;
  g.userData.flame=jewel(g,glow(0x239fff,1.6),1.13,.157,.17);
  g.userData.light=place(g,new THREE.PointLight(0x359aff,0,6),0,1.18,0);
  return g;
}
export function makeGem(colorHex) {
  const g=group(),m=glow(colorHex,.6);
  m.flatShading=true;
  const geo=cached(shapes,'cut',()=>new THREE.LatheGeometry(
    [[0,-.25],[.201,.049],[.201,.092],[.109,.25],[0,.25]].map(a=>new THREE.Vector2(...a)),8));
  g.userData.gem=mesh(g,geo,m,0,.5,0);
  return g;
}
export function makeHeartPiece() {
  const g=group(),m=glow(0xf2183b,.32);
  m.transparent=true;
  m.opacity=.86;
  m.flatShading=true;
  relief(g,m,0,.45,0,[[-.12,-.155],[.092,-.085],[.138,.012],[.118,.103],
    [.049,.155],[-.035,.155],[-.12,.084],[-.079,.016]],.093,.02);
  return g;
}
export function makeEyeSwitch() {
  const g=pillar(1.4);
  oval(g,slate,0,.991,.165,.41,.316,.157);
  oval(g,cream,0,.991,.26,.346,.23,.12);
  g.userData.eye=oval(g,glow(0xffcc19,1),0,.991,.353,.158,.175,.074);
  oval(g,dark,0,.991,.42,.052,.122,.022);
  g.userData.lid=oval(g,stone,0,.991,.303,.376,.272,.18);
  g.userData.lid.visible=false;
  return g;
}
export function makePushBlock() {
  const g=group();
  slab(g,stone,.48,.96,.96,.96,.065);
  for (let i=0;i<4;i++) {
    const side=group(g,0,.48,0);
    side.rotation.y=i*pi/2;
    for (const s of sides) {
      box(side,slate,s*.1,.056,.479,.297,.071,.006).rotation.z=-s*.72;
      box(side,pale,0,s*.332,.48,.723,.042,.01);
    }
    box(side,slate,0,-.091,.479,.086,.312,.006);
    box(side,slate,0,.48,.245,.396,.006,.043);
  }
  box(g,pale,0,.961,0,.232,.006,.232).rotation.y=pi/4;
  return g;
}
export function makePlate() {
  const g=group();
  slab(g,iron,.01,.8,.02,.8,.007);
  for (let i=0;i<4;i++) {
    const edge=group(g);
    edge.rotation.y=i*pi/2;
    box(edge,bronze,.034,.03,.366,.732,.042,.068);
  }
  g.userData.top=slab(g,paint(pale).clone(),.038,.642,.044,.642,.012);
  return g;
}

function planks(p,w,h,n) {
  for (let i=0;i<n;i++) box(p,timber(i%2?0x613728:0x77452e),
    w*((i+.5)/n-.5),h/2,0,w/n-.006,h,.159);
  for (const s of sides) box(p,iron,0,h*(.5+s*.374),.085,w,.099,.055);
}
export function makeGate() {
  const g=group(), doors=g.userData.doors=group(g);
  planks(doors,3,2.4,12);
  for (const s of sides) {
    box(doors,iron,s*1.417,1.2,.101,.166,2.4,.092);
    box(doors,iron,s*.698,1.2,.092,.107,2.07,.062).rotation.z=s*.601;
    for (let j=0;j<7;j++) disc(doors,bronze,s*1.417,.15+j*.35,.15,.047,.036);
  }
  box(doors,iron,0,1.242,.143,2.732,.377,.106);
  g.userData.sockets=[-.724,0,.724].map(x=>{
    disc(doors,bronze,x,1.242,.209,.262,.098);
    return disc(doors,paint(0x171728).clone(),x,1.242,.26,.198,.032);
  });
  return g;
}
export function makeLockedDoor() {
  const g=group(), door=g.userData.door=group(g);
  for (const s of sides) for (let i=0;i<5;i++)
    slab(g,i%2?stone:pale,.144+i*.288,.159,.286,.303,.017).position.x=s*.42;
  slab(g,pale,1.52,1,.16,.34);
  planks(door,.674,1.432,5);
  disc(door,gold,0,.785,.118,.243,.078);
  disc(door,dark,0,.844,.164,.083,.021);
  relief(door,dark,0,.785,.165,[[-.083,-.151],[.083,-.151],[.03,.046],[-.03,.046]],.021);
  return g;
}
export function makeBars() {
  const g=group(),door=g.userData.door=group(g);
  for (let i=-2;i<=2;i++) {
    drum(door,iron,i*.213,.858,0,.045,1.484,.045,8);
    drum(door,iron,i*.213,.104,0,.069,.208,0,6).rotation.x=pi;
  }
  for (const y of [.391,1.26,1.536]) box(door,iron,0,y,0,1,.128,.116);
  return g;
}

export function makePot() {
  const g=group(), clay=0xba5131;
  drum(g,clay,0,.119,0,.132,.238,.237);
  drum(g,clay,0,.313,0,.237,.15,.137);
  drum(g,cream,0,.245,0,.239,.047,.226);
  drum(g,clay,0,.41,0,.136,.089,.13);
  drum(g,0xda7444,0,.465,0,.162,.066);
  drum(g,dark,0,.498,0,.12,.004);
  return g;
}
export function makeCrackedRock() {
  const g=group();
  // Carry the fracture over the lip onto the horizontal crown.
  drum(g,stone,0,.38,0,.5,.76,.5,8).rotation.y=pi/8;
  drum(g,stone,0,.93,0,.5,.34,.331,8).rotation.y=pi/8;
  const fault=[[-.16,.38],[-.047,.086],[-.119,.083],[.095,-.356],
    [.006,-.016],[.136,.013],[-.074,.38]];
  for (let i=0;i<2;i++) {
    const side=group(g);
    side.rotation.y=-i*pi/2;
    relief(side,dark,0,.38,.462,fault,.008);
    const slope=group(side,0,.76,.462);
    slope.rotation.x=-Math.atan(.169*Math.cos(pi/8)/.34);
    relief(slope,dark,0,0,0,[[-.16,0],[-.074,0],[.066,.181],
      [.007,.21],[.093,.375],[.024,.375],[-.095,.18],[-.042,.155]],.009);
    relief(side,dark,0,1.101,.304,[[.024,0],[.093,0],[.019,.206],
      [.101,.243],[-.07,.496],[.012,.269],[-.071,.234]],.006).rotation.x=-pi/2;
  }
  return g;
}
const sparkle=glow(0xffbf21,1.55);
export function makeTreasureMarker() {
  const g=group();
  const points=Array.from({length:8},(_,i)=>{
    const a=i*pi/4,r=i%2?.054:.15;
    return [r*Math.cos(a),r*Math.sin(a)];
  });
  relief(g,sparkle,0,.3,0,points,.032).rotation.x=-pi/4;
  return g;
}
