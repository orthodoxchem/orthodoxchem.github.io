// 정점과 액세서리 치수는 머리 본을 원점으로 한 mm, 앞은 +Z.
// 이름·배치 순서는 반 명단과 동일하다. 1인칭 팔과 관전용 전신은 서로 다른 인스턴스다.
import {THREE as T} from './lib.js';
import {BI} from './charanim.js';

// 이름, 식별점, 장식, 옆머리 방향, 강조색, 머리색, 앞머리 쏠림·올림, 뒤 길이, 옆 볼륨, 안경
const designs=[
 ['한겨울','남색 후드와 검정 원형 뿔테','winter',1,0x83c7e8,0,0,0,1,1,'ink'],
 ['홍리안','와인색 단발, 은빛 눈꽃 핀과 살구색 후드 소매','snow',1,0xc7f7ff,0,0,0,1,1],
 ['류시온','짙은 청회색 머리와 얇은 사각 은테','clock',1,0x87d5ed,0x253452,-8,7,1,1,'steel'],
 ['고은채','청록색 녹음 헤드폰과 가는 흑단테','phones',1,0x3caea7,0x29293c,7,10,.92,.96,'oval'],
 ['전시우','겨자색 후드와 번개 자수 남색 캡','cap',1,0x344869,0x613b2c,13,12,.9,.94],
 ['김하람','꿀색 앞머리와 노란 줄무늬 리본','bow',-1,0xffbd52,0x914e2f,-20,8,.74,1.04],
 ['장하율','잔갈색 머리와 산호색 바람막이','sport',1,0xe04d38,0x69372c,16,18,.91,.98],
 ['안다온','진주빛 매듭을 단 푸른 머리끈','ties',1,0x4b84df,0x4e445c,11,8,1.02,1],
 ['허준영','회색 후드와 은빛 사각 안경','specs',-1,0x9ecded,0x222943,-15,11,1,.94,'steel'],
 ['박이든','쪽빛 머리와 작은 초승달 핀','moon',-1,0xecce8a,0x222f53,16,5,.78,1.05],
 ['조은결','방송부 산호색 헤드셋과 짧은 앞머리','mic',-1,0xc75e49,0x653529,17,15,.9,.97],
 ['신유찬','보라색 꽃핀 두 개와 커피색 양갈래','flowers',1,0xba83d9,0x7f4f43,-9,4,1.06,.99],
 ['노아인','자주색 베레모와 버건디 후드','beret',1,0x8a344e,0x2b203d,-15,5,1.04,.97],
 ['차민서','연두색 후드와 앞머리에 꽂은 작은 똑딱핀','band',-1,0x9ed08a,0x84523a,-18,13,1.12,1.04],
 ['정다솔','짙은 흑갈색 머리와 초록 배색 바람막이','sport',-1,0x248667,0x253532,-17,18,.89,1.01],
 ['배소율','진주색 꽃다발 핀과 남보라 단발','blossom',-1,0xffddc9,0x40354f,12,6,.7,.98],
 ['윤도겸','회색 후드와 짙은 테 안경, 주황 이어컵','ear',1,0xeb8737,0x31394b,9,17,1,1,'square'],
 ['민재하','잿빛 긴 머리와 자두색 벨벳 리본','velvet',1,0x823053,0x957d8a,19,4,1.08,.98],
 ['유나래','밤색 머리와 살구색 둥근테, 교차핀','cross',-1,0xf5ae80,0x884732,-17,11,.82,1.06,'peach'],
 ['문가온','자주색 양갈래 매듭과 분홍색 바람막이','knots',-1,0xc34e6d,0x452034,-14,10,.8,1],
 ['남지후','올리브색 등산모와 황동 잎사귀','field',-1,0x5e7145,0x77432a,12,7,.95,1.03],
 ['서라온','창백한 회보라색 머리와 금빛 타원 안경','pin',1,0xe5c286,0x967a8e,-14,12,1.05,.97,'gold'],
 ['권도윤','은회색 앞머리와 짙은 남색 후드 소매','double',1,0x2e405f,0x858b9b,23,16,.83,1.02],
 ['백건우','흑갈색 단발과 호박색 사각 안경, 노란 클립','clip',-1,0xe0a552,0x352530,19,14,.78,.97,'amber'],
 ['이채운','적갈색 앞머리와 아이보리 바람막이','visor',-1,0xe0e7ed,0x753527,9,16,.8,.96],
 ['양지안','밝은 청록 리본과 푸른빛 양갈래','ribbons',1,0x57c5c2,0x35465d,14,5,.78,.95],
 ['강서준','코발트 야구 모자와 흰 이중 자수','cap',-1,0x2958ac,0x4f2f28,-14,9,1.01,1],
 ['손예담','남보라 베레모와 연보라색 소매','beret',-1,0x585187,0x362955,-13,11,.88,1.03],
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

// 고정 반지름의 장식 대신 빗질이 끝난 옆머리의 실제 정점을 찾아 핀을 끼운다.
function hairContact(c,a,h,d){
 const {model,inst}=c,head=bonePosition(model,BI.head),p=new T.Vector3();
 let best=Infinity,at=[a,h,d];
 for(let i=0;i<inst.meshes.length;i++){
  const mesh=inst.meshes[i],m=mesh.material[0]||mesh.material;
  if(!mesh.visible||!/_HAIR(?:_|\b)/i.test(m.name))continue;
  const frame=model.list[model.meshIdx[i]].matrixWorld,pos=mesh.geometry.attributes.position;
  for(let j=0;j<pos.count;j++){
   p.fromBufferAttribute(pos,j).applyMatrix4(frame).sub(head).multiplyScalar(1000);
   const cost=(p.x-a)**2+(p.y-h)**2+.73*(p.z-d)**2;
   if(cost<best){best=cost;at=[p.x,p.y,p.z+1.6];}
  }
 }
 return at;
}

function accessory(b,s,eye,top,half,nose,actor){
 const {line,oval,box}=b,{side:d,accent:c,item}=s;
 const contact=(a,h,z)=>hairContact(actor,a,h,z);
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
 if(s.frame)glasses(b,s,eye,nose,half);
 switch(item){
  case 'winter':break;
  case 'clock':break;
  case 'snow':{
   const [x,y,z]=contact(d*half*.76,eye+55,84);
   for(let j=0;j<3;j++){
    const t=j*Math.PI/3;
    line([[x-16*Math.cos(t),y-16*Math.sin(t),z+4],[x+16*Math.cos(t),y+16*Math.sin(t),z+4]],1.9,c);
   }
   oval(x,y,z+3,5,5,4,ivory);
   break;
  }
  case 'phones':case 'mic':case 'ear':
   if(item!=='ear'){
    line(arc(-1,4),7.5,ink);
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
  // 운동복 대신 여행복을 입은 학생은 머리에 띠를 두르지 않는다.
  case 'sport':case 'double':case 'visor':case 'specs':break;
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
   oval(0,top-49,-12,half+7,39,125,ink);
   oval(d*12,top-23,-12,half+21,52,137,c,-d*.13);
   oval(d*14,top+25,-12,7,7,7,c);
   break;
  case 'band':case 'moon':{
   const [x,y,z]=contact(d*half*.74,eye+56,84);
   if(item==='moon'){
    line([[x+4,y+10,z],[x-6,y+6,z+1],[x-8,y-1,z+2],[x-4,y-8,z+1],[x+5,y-9,z]],3.2,c);
   }else{
    oval(x,y,z,18,5,3,0x596747,-.36,d*.53);
    oval(x-d,y,z+1.5,14,3,2,c,-.36,d*.53);
   }
   break;
  }
  case 'knots':case 'ties':case 'ribbons':
   for(const side of [-1,1]){
    const [x,y,z]=contact(side*(item==='ribbons'?144:114),eye+32,26);
    ribbon(x,y,z,item==='ties'?16:19,item!=='knots');
    if(item==='ties')oval(x,y-13,z+1,4.5,4.5,4,ivory);
   }
   break;
  case 'flowers':case 'blossom':{
   const [x,y,z]=contact(d*half*.74,eye+59,80);
   flower(x,y,z+1,13,c);
   const [a,h,q]=contact(x+d*13,y-17,z-9);
   flower(a,h,q+2,9,item==='flowers'?c:ivory);
   break;
  }
  case 'velvet':case 'bow':{
   const [x,y,z]=contact(d*half*.76,eye+69,82);
   ribbon(x,y,z,item==='velvet'?24:20);
   break;
  }
  case 'pin':case 'cross':case 'clip':{
   const [x,y,z]=contact(d*half*.72,eye+51,82);
   for(const k of [-1,1]){
    const slope=item==='cross'?k*.68:d*.43;
    box(x,y+(item==='cross'?0:k*4),z+2+k,32,4.5,4,k===1?c:ivory,slope,d*.52);
   }
   break;
  }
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
 const [top,half,nose]=fit[md.id]||fit.shino;
 const head=bonePosition(md,BI.head);
 const eye=inst.bones[BI.leftEye]?Math.round((md.restPos[BI.leftEye*3+1]-head.y)*1000):61;
 styleHair(c,s,keep,top);
 const group=attach(inst,'head'),b=parts();
 accessory(b,s,eye,top,half,nose,c);
 const item=b.attachTo(group,mat,keep,s.name+' · '+s.label);
 if(s.frame)c.glasses=item;
 c.style=s;
}
