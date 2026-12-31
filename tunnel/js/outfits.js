// 정점과 액세서리 치수는 머리 본을 원점으로 한 mm, 앞은 +Z.
// 이름·배치 순서는 반 명단과 동일하다. 1인칭 팔과 관전용 전신은 서로 다른 인스턴스다.
import {THREE as T} from './lib.js';
import {BI} from './charanim.js';

// 이름, 식별점, 장식, 옆머리 방향, 강조색, 머리색, 앞머리 쏠림·올림, 뒤 길이, 옆 볼륨, 안경
const designs=[
 ['한겨울','먹빛 잔머리와 검정 원형 뿔테','winter',1,0x83c7e8,0,0,0,1,1,'ink'],
 ['홍리안','와인색 단발과 작은 은빛 눈꽃 핀','snow',1,0xc7f7ff,0,0,0,1,1],
 ['류시온','짙은 청회색 머리와 얇은 사각 은테','clock',1,0x87d5ed,0x253452,-8,7,1,1,'steel'],
 ['고은채','청록색 녹음 헤드폰과 가는 흑단테','phones',1,0x3caea7,0x29293c,7,10,.92,.96,'oval'],
 ['전시우','겨자색 후드와 번개 자수 남색 캡','cap',1,0x344869,0x613b2c,13,12,.9,.94],
 ['김하람','꿀색 앞머리와 노란 줄무늬 리본','bow',-1,0xffbd52,0x914e2f,-20,8,.74,1.04],
 ['장하율','다홍 운동 헤어밴드와 잔갈색 머리','sport',1,0xe04d38,0x69372c,16,18,.91,.98],
 ['안다온','푸른 양갈래 끈과 진주 장식','ties',1,0x4b84df,0x4e445c,11,8,1.02,1],
 ['허준영','올려 쓸 수 있는 회색 고글','goggles',-1,0x9ecded,0x222943,-15,11,1,.94],
 ['박이든','쪽빛 머리에 달과 별을 단 반달 머리띠','moon',-1,0xecce8a,0x222f53,16,5,.78,1.05],
 ['조은결','방송부 산호색 헤드셋과 짧은 앞머리','mic',-1,0xc75e49,0x653529,17,15,.9,.97],
 ['신유찬','보라색 꽃핀 두 개와 커피색 양갈래','flowers',1,0xba83d9,0x7f4f43,-9,4,1.06,.99],
 ['노아인','자주색 베레모와 금색 별 배지','beret',1,0x8a344e,0x2b203d,-15,5,1.04,.97],
 ['차민서','연두색 넓은 머리띠와 옆으로 넘긴 앞머리','band',-1,0x9ed08a,0x84523a,-18,13,1.12,1.04],
 ['정다솔','녹색 트레이닝복과 흰 줄 운동 밴드','sport',-1,0x248667,0x253532,-17,18,.89,1.01],
 ['배소율','진주색 꽃다발 핀과 남보라 단발','blossom',-1,0xffddc9,0x40354f,12,6,.7,.98],
 ['윤도겸','회색 후드와 짙은 테 안경, 주황 이어컵','ear',1,0xeb8737,0x31394b,9,17,1,1,'square'],
 ['민재하','잿빛 긴 머리와 자두색 벨벳 리본','velvet',1,0x823053,0x957d8a,19,4,1.08,.98],
 ['유나래','밤색 머리와 살구색 둥근테, 교차핀','cross',-1,0xf5ae80,0x884732,-17,11,.82,1.06,'peach'],
 ['문가온','자주색 양갈래 매듭과 붉은 운동 밴드','knots',-1,0xc34e6d,0x452034,-14,10,.8,1],
 ['남지후','올리브색 등산모와 황동 잎사귀','field',-1,0x5e7145,0x77432a,12,7,.95,1.03],
 ['서라온','창백한 회보라색 머리와 금빛 타원 안경','pin',1,0xe5c286,0x967a8e,-14,12,1.05,.97,'gold'],
 ['권도윤','은회색 앞머리와 남색 이중 운동 밴드','double',1,0x2e405f,0x858b9b,23,16,.83,1.02],
 ['백건우','흑갈색 단발과 호박색 사각 안경, 노란 클립','clip',-1,0xe0a552,0x352530,19,14,.78,.97,'amber'],
 ['이채운','적갈색 앞머리와 흰색 테니스 바이저','visor',-1,0xe0e7ed,0x753527,9,16,.8,.96],
 ['양지안','밝은 청록 리본과 푸른빛 양갈래','ribbons',1,0x57c5c2,0x35465d,14,5,.78,.95],
 ['강서준','코발트 야구 모자와 흰 이중 자수','cap',-1,0x2958ac,0x4f2f28,-14,9,1.01,1],
 ['손예담','남보라 베레모와 은하수 핀','beret',-1,0x585187,0x362955,-13,11,.88,1.03],
 ['임로운','올리브색 각진 테와 초록 헤드폰','phones',-1,0x448e63,0x65472d,-18,11,.9,.94,'olive'],
 ['송태린','구릿빛 단발과 붉은 나비 리본','bow',1,0xb62e55,0xae563a,22,7,1.03,1.06]
];
export const studentStyles=designs.map(([name,label,item,side,accent,hair,sweep,lift,length,width,frame])=>
 Object.freeze({name,label,item,side,accent,hair,sweep,lift,length,width,frame}));

// 아홉 원본의 정수리·관자놀이 폭·코끝·윗옷 표면은 서로 달라 실측한 값을 쓴다.
const fit={
 shino:[222,116,102,123],shibu:[225,113,101,125],fumi:[220,119,105,97],
 sampa:[204,99,109,104],sampc:[202,102,108,95],hairf:[223,114,101,121],
 hairm:[232,121,110,92],twist:[223,118,99,144],dark:[225,113,101,121]
};
const clamp=t=>Math.min(1,Math.max(0,t));
const smooth=t=>{const v=clamp(t);return v*v*(3-2*v)};
const bonePosition=(md,k)=>new T.Vector3().fromArray(md.restPos,k*3);

// 머리카락으로만 구성된 메시에서 원본 웨이트·UV·외곽선은 그대로 보존한다.
// 다른 학생과 공유하는 재질/형상과 얼굴·눈썹·피부 텍스처는 절대 갱신하지 않는다.
function styleHair(c,s,keep,top){
 if(!s.hair)return;
 const {inst,model:md}=c,head=bonePosition(md,BI.head),vertex=new T.Vector3();
 const pigment=new T.Color(s.hair),materialCopies=new Map();
 function tinted(mt){
  if(mt.isOutline)return mt;
  if(materialCopies.has(mt))return materialCopies.get(mt);
  const copy=keep(mt.clone());
  // MToon의 광택과 음영 텍스처를 남기고 색조·반사광만 바꾼다.
  const tint=pigment.clone().multiplyScalar(3.1).addScalar(.59);
  copy.color?.multiply(tint);
  copy.shadeColorFactor?.multiply(tint);
  if(copy.emissive)copy.emissive.multiplyScalar(.34).add(pigment.clone().multiplyScalar(.17));
  copy.update?.(0);
  materialCopies.set(mt,copy);return copy;
 }
 for(let i=0;i<inst.meshes.length;i++){
  const mesh=inst.meshes[i],arr=Array.isArray(mesh.material)?mesh.material:[mesh.material];
  if(!arr.length||!arr.every(mt=>/_HAIR(?:_|\b)/i.test(mt.name)))continue;
  const shape=keep(mesh.geometry.clone()),p=shape.attributes.position;
  const frame=md.list[md.meshIdx[i]].matrixWorld,inv=frame.clone().invert();
  for(let j=0;j<p.count;j++){
   vertex.fromBufferAttribute(p,j).applyMatrix4(frame).sub(head).multiplyScalar(1000);
   let {x,y,z}=vertex;
   const front=smooth((z-48)/47)*smooth((y-32)/37)*smooth((193-y)/80)*smooth((107-Math.abs(x))/49);
   const side=smooth((Math.abs(x)-62)/43);
   x+=front*s.sweep+x*side*(s.width-1);
   y+=front*s.lift+Math.min(0,y-36)*(s.length-1);
   if(s.item==='cap'||s.item==='field'||s.item==='beret'){
    // 모자 아래로 뾰족한 잔머리가 뚫고 나오지 않도록 윗부분만 다듬는다.
    const k=smooth((y-99)/63);
    x*=1-k*.09;z*=1-k*.12;
    if(y>top-54)y=top-54+Math.min((y-top+54)*.54,42);
   }
   vertex.set(x,y,z).multiplyScalar(.001).add(head).applyMatrix4(inv);
   p.setXYZ(j,vertex.x,vertex.y,vertex.z);
  }
  p.needsUpdate=true;shape.computeBoundingBox();shape.computeBoundingSphere();
  mesh.geometry=shape;mesh.material=Array.isArray(mesh.material)?arr.map(tinted):tinted(arr[0]);
 }
}

// 본 하나에 달리는 모든 부품을 정점 색상 한 벌로 합친다.
function parts(){
 const positions=[],normals=[],colors=[],indices=[];
 const rgb=new T.Color(),p=new T.Vector3(),n=new T.Vector3();
 function add(g,color,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  if(rx||ry||rz)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)));
  const base=positions.length/3;rgb.set(color);
  for(let i=0;i<g.attributes.position.count;i++){
   p.fromBufferAttribute(g.attributes.position,i);n.fromBufferAttribute(g.attributes.normal,i);
   positions.push(x+p.x,y+p.y,z+p.z);normals.push(n.x,n.y,n.z);colors.push(rgb.r,rgb.g,rgb.b);
  }
  if(g.index)for(const i of g.index.array)indices.push(i+base);
  else for(let i=0;i<g.attributes.position.count;i++)indices.push(i+base);
  g.dispose();
 }
 const oval=(x,y,z,a,b,d,col,rz=0,ry=0,rx=0)=>add(new T.SphereGeometry(1,16,10).scale(a,b,d),col,x,y,z,rx,ry,rz);
 const box=(x,y,z,a,b,d,col,rz=0,ry=0,rx=0)=>add(new T.BoxGeometry(a,b,d),col,x,y,z,rx,ry,rz);
 const line=(points,r,col,closed=false)=>{
  const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)),closed);
  add(new T.TubeGeometry(curve,Math.max(4,points.length*2),r,6,closed),col);
 };
 function attachTo(root,mat,keep,name,origin=new T.Vector3()){
  if(!indices.length||!root)return;
  const g=keep(new T.BufferGeometry());
  g.setIndex(indices);
  for(const [key,data] of [['position',positions],['color',colors],['normal',normals]])g.setAttribute(key,new T.Float32BufferAttribute(data,3));
  const mesh=new T.Mesh(g,mat);mesh.name=name;
  mesh.position.copy(origin);mesh.scale.setScalar(.001);mesh.matrixAutoUpdate=false;mesh.updateMatrix();
  mesh.frustumCulled=false;root.add(mesh);return mesh;
 }
 return {oval,box,line,attachTo};
}

const ink=0x242734,silver=0xbfcbd6,ivory=0xfff3de,gold=0xffcd7b;
const frames={
 ink:[0x1e202b,2.45,1,23],steel:[0x718595,1.42,.66,18],oval:[0x352c42,1.66,.94,21],
 square:[0x222536,2.76,.56,20],peach:[0xbb663e,2.03,1,25],gold:[0xc69150,1.51,1,19],
 amber:[0x8e4c23,2.35,.71,23],olive:[0x365440,2.12,.58,20]
};
function glasses(b,s,eye,nose,half){
 const [color,r,curve,h]=frames[s.frame],z=nose+7;
 const polar=v=>Math.sign(v)*Math.abs(v)**curve;
 for(const d of [-1,1]){
  const path=[];
  for(let j=0;j<28;j++){
   const t=j*Math.PI/14,x=polar(Math.cos(t)),y=polar(Math.sin(t));
   path.push([d*(37+31*x),eye+h*y-2,z-4*x]);
  }
  b.line(path,r,color,true);
  b.line([[68*d,eye+2,z-4],[79*d,eye+2,z-11],[d*(half-13),eye+3,37],[d*(half-14),eye-7,-12]],r*.79,color);
  b.oval(d*69,eye+3,z-3,r+1,r+1,r+.7,s.frame==='ink'?silver:gold);
 }
 b.line([[-6,eye+1,z+4],[0,eye+4,z+6],[6,eye+1,z+4]],r*.83,color);
}

function accessory(b,s,eye,top,half,nose){
 const {line,oval,box}=b,{side:d,accent:c,item}=s;
 // 작은 장식은 앞머리 표면까지의 깊이가 고정되지 않는다. 머리 모양별 관자놀이 곡면에 맞춘다.
 const depth={snow:78,bow:d<0?80:91,velvet:86,flowers:72,blossom:71,moon:82,clip:68,pin:75};
 const z=depth[item]??(nose-17),x=d*(half*.78),y=eye+58;
 const stripe=0xffedd0;
 const arc=(height,span=0)=>[[-half-span,eye+11,0],[-half-4-span,eye+65,1],[-.77*half,top-25+height,5],[0,top+height,9],[half*.77,top-25+height,5],[half+4+span,eye+65,1],[half+span,eye+11,0]];
 function ribbon(a,h,q,size,tails=true){
  for(const sign of [-1,1]){
   oval(a+sign*size*.53,h+size*.12,q,size*.71,size*.49,size*.257,c,sign*.24);
   oval(a+sign*size*.59,h+size*.12,q+size*.211,size*.35,size*.083,size*.052,stripe,sign*.24);
   if(tails)box(a+sign*size*.29,h-size*.65,q-size*.04,size*.34,size*1.24,size*.13,c,sign*.36);
  }
  oval(a,h,q+size*.14,size*.36,size*.35,size*.244,c);
  oval(a,h,q+size*.33,size*.153,size*.153,size*.11,gold);
 }
 function flower(a,h,q,size,color){
  for(let i=0;i<5;i++){
   const t=i*2*Math.PI/5;
   oval(a+Math.sin(t)*size*.52,h+Math.cos(t)*size*.52,q,size*.34,size*.56,size*.18,color,-t);
  }
  oval(a,h,q+size*.14,size*.37,size*.37,size*.18,gold);
 }
 function star(a,h,q,size,color){
  const starShape=new T.Shape();
  for(let i=0;i<10;i++){
   const angle=i*Math.PI/5,r=size*(i%2?.5:1);
   starShape[i?'lineTo':'moveTo'](Math.sin(angle)*r,Math.cos(angle)*r);
  }
  starShape.closePath();
  const path=starShape.getPoints().map(v=>[a+v.x,h+v.y,q]);
  path.pop();line(path,Math.max(1.45,size*.129),color,true);
 }
 function sweatband(color,wide){
  const points=[];
  for(let j=0;j<32;j++){
   const t=j*Math.PI/16;
   points.push([(half+6)*Math.sin(t),eye+59+5*Math.cos(t),Math.cos(t)*(item==='double'?152:item==='knots'?126:item==='goggles'?150:140)-5]);
  }
  line(points,wide,color,true);
  line(points.map(([x,y,z])=>[x*1.065,y+wide*.23,z*1.075]),2.5,ivory,true);
 }
 if(s.frame)glasses(b,s,eye,nose,half);
 switch(item){
  case 'winter':break;
  case 'clock':break;
  case 'snow':
   for(let j=0;j<3;j++){
    const t=j*Math.PI/3;
    line([[x-16*Math.cos(t),y-16*Math.sin(t),z+4],[x+16*Math.cos(t),y+16*Math.sin(t),z+4]],1.9,c);
   }
   oval(x,y,z+6,5,5,4,ivory);
   break;
  case 'phones':case 'mic':case 'ear':
   if(item!=='ear'){
    line(arc(5,8),9,ink);line(arc(11,14),4.5,c);
   }
   for(const side of [-1,1]){
    const a=side*(half+7),h=eye-8;
    oval(a,h,2,28,56,47,ink);oval(a+side*13,h,2,23,48,43,c);
    oval(a+side*24,h,2,14,36,31,ink);oval(a+side*30,h,2,11,20,20,c);
    box(a+side*8,h+32,11,13,35,21,silver);
   }
   if(item==='mic'){
    line([[d*(half+9),eye-27,23],[d*109,eye-49,78],[d*59,eye-51,121]],3,ink);
    oval(d*56,eye-51,121,13,9,8,ink);
   }
   break;
  case 'sport':case 'double':case 'knots':case 'visor':
   sweatband(c,item==='double'?15:11);
   if(item==='double')line([[-85,eye+52,110],[0,eye+52,159],[85,eye+52,110]],3.6,0xe85353);
   if(item==='visor')oval(0,eye+54,125,119,8,81,c,0,0,.12);
   if(item==='knots')for(const side of [-1,1])ribbon(side*116,eye+12,24,24);
   break;
  case 'cap':case 'field':{
   const brim=item==='field',height=top-54;
   oval(0,height,0,half+16,86,144,c);
   oval(0,height-27,brim?3:122,brim?half+49:half+8,9,brim?176:91,c,0,0,brim?.04:.12);
   oval(0,height+84,0,10,6,10,ivory);
   for(const side of [-1,1])line([[side*72,height-19,117],[side*66,height+32,118],[side*38,height+72,65],[0,height+86,0]],1.65,ivory);
   if(brim)for(const side of [-1,1])oval(side*9,height+6,144,7,15,3,gold,-side*.76);
   else if(d>0)line([[4,height+23,140],[-9,height+2,145],[8,height+1,145],[-4,height-19,141]],3.7,gold);
   else for(const side of [-1,1])box(side*7,height,146,7,33,3,ivory,-.32);
   break;
  }
  case 'beret':
   oval(0,top-41,-12,half+8,47,132,ink);
   oval(d*18,top-9,-14,half+26,61,145,c,-d*.15);
   oval(d*19,top+51,-14,7,9,7,c);
   star(d*66,top-23,126,17,d>0?gold:silver);
   break;
  case 'band':case 'moon':
   line(arc(5),item==='band'?13:6,c);
   if(item==='moon'){
    line([[x+7,y+19,z],[x-12,y+14,z],[x-17,y-1,z],[x-8,y-17,z],[x+7,y-17,z]],5.7,c);
    star(x+8,y,z+2,9,ivory);
   }else ribbon(x,y+30,z,20,false);
   break;
  case 'goggles':
   sweatband(ink,8);
   for(const side of [-1,1]){
    const a=side*50;
    oval(a,eye+73,125,49,29,19,ink,0,side*.35);
    oval(a,eye+73,134,42,23,14,0x427991,0,side*.35);
    oval(a-7,eye+81,147,21,3,2,c,.19,side*.35);
   }
   break;
  case 'ties':case 'ribbons':
   for(const side of [-1,1]){
    const a=side*(item==='ties'?119:153),h=eye+47;
    ribbon(a,h,item==='ties'?28:3,item==='ties'?23:31);
    if(item==='ties')oval(a,h-29,27,7,8,7,ivory);
   }
   break;
  case 'flowers':case 'blossom':
   flower(x,y,z+7,20,c);flower(x+d*18,y-20,z-12,13,ivory);break;
  case 'velvet':case 'bow':
   ribbon(x,y+23,z+3,item==='velvet'?37:31);break;
  case 'pin':case 'cross':case 'clip':
   for(const k of [-1,1]){
    const slope=item==='cross'?k*.68:d*.43;
    box(x,y+(item==='cross'?0:k*6),z+9+k*2,42,5.5,5,k===1?c:ivory,slope,d*.52);
   }
   if(item==='pin')star(x,y-20,z+7,12,gold);
   break;
 }
}

const materials=new WeakMap();
export function dressStudent(c,idx,attach,disposables){
 const s=studentStyles[idx];
 if(!s||!c||c.me||c.style)return;
 const {inst,model:md}=c;
 if(!inst?.bones[BI.head])return;
 const keep=o=>{disposables.push(o);return o};
 let mat=materials.get(disposables);
 if(!mat){
  mat=keep(new T.MeshLambertMaterial({vertexColors:true}));
  materials.set(disposables,mat);
 }
 const [top,half,nose,cloth]=fit[md.id]||fit.shino;
 const head=bonePosition(md,BI.head);
 const eye=inst.bones[BI.leftEye]?Math.round((md.restPos[BI.leftEye*3+1]-head.y)*1000):61;
 styleHair(c,s,keep,top);
 const group=attach(inst,'head'),b=parts();
 accessory(b,s,eye,top,half,nose);
 const item=b.attachTo(group,mat,keep,s.name+' · '+s.label);
 if(s.frame)c.glasses=item;
 if(inst.bones[BI.upperChest]&&['winter','clock','cross','ear','clip','sport','double','mic'].includes(s.item)){
  const badge=parts(),at=head.clone().sub(bonePosition(md,BI.upperChest));
  at.add(new T.Vector3(.083,-.184,.001*(cloth+8)));
  if(s.item==='clock'){
   badge.oval(0,0,0,20,20,6,silver,0,.21,.25);
   badge.oval(0,1,4,16,16,4,ink,0,.21,.25);
   badge.line([[-8,2,10],[0,0,11],[3,11,9]],1.6,s.accent);
  }else{
   badge.box(0,0,0,69,26,5,ink,0,.23,.24);
   badge.box(0,0,2,65,22,5,ivory,0,.23,.24);
   badge.box(22,0,6,14,17,3,s.accent,0,.23,.24);
   for(const dx of [-20,-9,2])badge.box(dx,1,7-dx*.22,7,9,2,ink,0,.23,.24);
  }
  badge.attachTo(attach(inst,'upperChest'),mat,keep,s.name+' · 반 배지',at);
 }
 c.style=s;
}
