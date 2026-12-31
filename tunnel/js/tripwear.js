// 여행 차림. 원본 VRM의 얼굴·머리·표정·손 본은 유지하고 두 벌의 사복 패턴을 학생 체형에 맞춘다.
import { THREE as T } from './lib.js';
import { BI } from './charanim.js';

// 명부 순서. H 후드 / J 바람막이, 몸판·소매, 바지 색, 가슴 자수 종류
const outfits=[
  ['H',0x294265,0x233352,0,0],['H',0xfff2d8,0xffba93,1,1],
  ['J',0x7aa6c8,0x263654,2,2],['H',0x56b1a5,0x30737b,3,3],
  ['H',0xe6ab42,0xdda349,2,0],['J',0xffb284,0x843843,3,3],
  ['J',0xe49071,0x473442,0,2],['H',0x9ac2e5,0xf4ecd3,2,1],
  ['H',0x737f93,0x48536a,1,4],['H',0x827ba6,0x454467,3,0],
  ['J',0xf6e2c9,0xa75842,1,3],['H',0xdab5db,0xf1cbd3,0,1],
  ['H',0x934a66,0x703a50,2,3],['H',0xb3c991,0x709274,3,4],
  ['J',0xa2b799,0x365f57,0,2],['H',0xf8d6ad,0xb88179,1,3],
  ['H',0xbcbec4,0xc4c4cc,0,4],['J',0xebbbc3,0x654456,3,1],
  ['H',0xdd9269,0xc37651,2,0],['J',0xc78492,0x613247,1,2],
  ['J',0xbec293,0x424c37,2,0],['H',0xd0c8d8,0xada3b9,3,3],
  ['H',0x596d94,0x2d415e,0,4],['J',0xead4a4,0x6d5245,2,2],
  ['J',0xf3eee0,0x406174,1,0],['H',0x9be2d9,0x468889,0,3],
  ['J',0x9db9ef,0x304285,3,2],['H',0x666093,0xb3abc9,1,0],
  ['H',0x447d70,0x28594c,2,4],['J',0xedb69e,0x8d4d51,0,1]
];
const denim=[0x293344,0x56647b,0x655949,0x343039];
const main=mesh=>Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
function part(mesh){
  const name=main(mesh)?.name||'';
  if(/Body_\d+_SKIN/i.test(name))return 'skin';
  if(/Tops_\d+_CLOTH/i.test(name))return 'top';
  if(/Bottoms_\d+_CLOTH/i.test(name))return 'bottom';
  if(/Shoes_\d+_CLOTH/i.test(name))return 'shoes';
  if(/AccessoryNeck/i.test(name))return 'ribbon';
}
const bone=(m,k)=>new T.Vector3().fromArray(m.restPos,BI[k]*3);
const blend=(x,a,b)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
const mix=(a,b,k)=>a+(b-a)*k;
const css=x=>'#'+x.toString(16).padStart(6,'0');

function tailor(source,target){
  // 한 벌 전체에 동일한 변형을 적용해야 목선·소맷부리·바지단과 피부의 경계가 벌어지지 않는다.
  const anchors=['leftFoot','leftLowerLeg','leftUpperLeg','leftUpperArm','neck','head'];
  const src=anchors.map(k=>bone(source,k)),dst=anchors.map(k=>bone(target,k));
  src.unshift(new T.Vector3(0,0,src[0].z));dst.unshift(new T.Vector3(0,0,dst[0].z));
  const hand=bone(source,'leftHand'),wrist=bone(target,'leftHand');
  const elbow=bone(source,'leftLowerArm'),bend=bone(target,'leftLowerArm');
  const ratio=wrist.x/hand.x;
  const palm=Math.max(.79,Math.min(1.2,bone(target,'leftMiddleProximal').distanceTo(wrist)/bone(source,'leftMiddleProximal').distanceTo(hand)));
  return p=>{
    const ax=Math.abs(p.x),sg=Math.sign(p.x);
    let k=1;while(k<src.length-1&&p.y>src[k].y)k++;
    const u=(p.y-src[k-1].y)/(src[k].y-src[k-1].y);
    const center=mix(src[k-1].z,src[k].z,u),offset=mix(dst[k-1].z,dst[k].z,u);
    let x=ax*ratio,y=mix(dst[k-1].y,dst[k].y,u),z=(p.z-center)*ratio+offset;
    const leg=(1-blend(p.y,src[2].y,src[3].y)) * blend(ax,0,.04);
    if(leg>0)x+=leg*(mix(dst[k-1].x,dst[k].x,u)-ratio*mix(src[k-1].x,src[k].x,u));
    const arm=blend(ax,.105,.238)*blend(p.y,hand.y-.19,hand.y-.09);
    if(arm>0){
      const low=ax>elbow.x, a=low?elbow:src[4],b=low?hand:elbow,A=low?bend:dst[4],B=low?wrist:bend;
      const t=Math.min(1,(ax-a.x)/(b.x-a.x));
      const width=mix(ratio,palm,blend(ax,hand.x-.07,hand.x));
      x=mix(x,mix(A.x,B.x,t)+Math.max(0,ax-hand.x)*palm,arm);
      y=mix(y,mix(A.y,B.y,t)+(p.y-mix(a.y,b.y,t))*width,arm);
      z=mix(z,mix(A.z,B.z,t)+(p.z-mix(a.z,b.z,t))*width,arm);
    }
    return p.set(x*sg,y,z);
  };
}

function fittedGeometry(src,dst,from,to,fit){
  const g=from.geometry.clone(),p=g.attributes.position,idx=g.attributes.skinIndex;
  const frame=from.matrixWorld,inv=to.matrixWorld.clone().invert(),v=new T.Vector3();
  const axes=new T.Matrix4().multiplyMatrices(inv,frame),norm=new T.Matrix3().getNormalMatrix(axes);
  // 원본의 번호를 그대로 옮기면 손목이나 후드가 전혀 다른 본을 따라간다.
  // 장식용 보조 본이 없는 모델에서는 가장 가까운 부모 휴머노이드 본을 쓴다.
  const bones=to.skeleton.bones;
  const remap=from.skeleton.bones.map(node=>{
    for(let b=node;b;b=b.parent){
      const i=src.boneIdx.indexOf(src.list.indexOf(b));
      if(i<0||dst.boneIdx[i]<0)continue;
      const j=bones.indexOf(dst.list[dst.boneIdx[i]]);
      if(j>=0)return j;
    }
    return bones.indexOf(dst.list[dst.boneIdx[BI.hips]]);
  });
  for(let i=0;i<idx.array.length;i++)idx.array[i]=Math.max(0,remap[idx.array[i]]??0);
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(frame);
    fit(v).applyMatrix4(inv);p.setXYZ(i,v.x,v.y,v.z);
  }
  g.attributes.normal?.applyNormalMatrix(norm);
  g.attributes.tangent?.transformDirection(axes);
  g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}

// UV 틀의 봉제선과 주머니는 살리고 색이 겹치는 학생도 소매 배색과 작은 자수로 구분한다.
function fabricMap(original,style){
  if(typeof document==='undefined'||!original?.image?.width)return null;
  const [pattern,base,sleeve,,icon]=style,hood=pattern==='H';
  const canvas=document.createElement('canvas'),size=Math.min(512,original.image.width);
  canvas.width=canvas.height=size;
  const q=canvas.getContext('2d');if(!q)return null;
  q.scale(size/1024,size/1024);q.drawImage(original.image,0,0,1024,1024);
  const rect=(x,y,w,h,col)=>{q.fillStyle=css(col);q.fillRect(x,y,w,h);};
  if(hood){
    q.globalCompositeOperation='multiply';
    rect(0,0,314,482,sleeve);rect(710,0,314,482,sleeve);
    rect(314,0,396,482,base);rect(0,482,1024,542,base);
    q.globalCompositeOperation='source-atop';
    if(icon===4||icon===2){
      q.globalAlpha=.67;
      for(const x of [0,716]){rect(x,265,305,18,0xfaf4e8);rect(x,296,305,6,0xfaf4e8);}
    }else if(icon===3){
      q.globalAlpha=.72;rect(95,699,839,51,sleeve);rect(95,758,839,7,sleeve);
    }
  }else{
    // 원단의 밝은 안감은 별도로 염색하고 겉감의 어두운 주름은 남긴다.
    q.globalCompositeOperation='screen';q.globalAlpha=.76;rect(0,0,1024,1024,sleeve);
    q.globalCompositeOperation='multiply';q.globalAlpha=.97;
    q.beginPath();q.moveTo(401,271);q.lineTo(501,309);q.lineTo(605,280);q.lineTo(641,623);q.lineTo(379,623);q.closePath();
    q.fillStyle=css(base);q.fill();
    q.globalCompositeOperation='destination-in';q.globalAlpha=1;q.drawImage(original.image,0,0,1024,1024);
  }
  q.globalCompositeOperation='source-atop';q.globalAlpha=.87;
  const dark=new T.Color(base).g<.31;
  q.strokeStyle=dark?'#f5e3bc':'#495e6a';q.fillStyle=dark?'#fbf3d6':'#475562';
  q.lineWidth=3;q.lineCap='round';q.lineJoin='round';
  q.translate(hood?592:448,hood?629:366);
  if(icon===0){
    q.beginPath();q.moveTo(-23,8);q.lineTo(-8,-11);q.lineTo(2,2);q.lineTo(9,-6);q.lineTo(22,8);q.closePath();q.stroke();
  }else if(icon===1){
    q.strokeStyle='#cb7957';
    for(let i=0;i<6;i++){
      q.beginPath();q.moveTo(0,0);q.lineTo(0,-18);q.moveTo(-5,-14);q.lineTo(0,-10);q.lineTo(5,-14);q.stroke();q.rotate(Math.PI/3);
    }
  }else if(icon===2){
    q.beginPath();q.arc(0,0,14,0,2*Math.PI);q.stroke();
    q.beginPath();q.moveTo(-12,8);q.lineTo(11,-9);q.stroke();
  }else if(icon===3){
    for(let i=-1;i<2;i++){q.beginPath();q.arc(10*i,0,3.4,0,2*Math.PI);q.fill();}
  }
  const map=new T.CanvasTexture(canvas);
  for(const k of ['flipY','colorSpace','wrapS','wrapT','minFilter','magFilter','anisotropy','channel'])map[k]=original[k];
  map.needsUpdate=true;
  return map;
}

export function createTripwear(models,keep){
  const shapes=new Map(),materials=new Map();
  const donors=[models.hairm,models.sampc];
  function clothes(src,key,source,style,id){
    if(key==='skin'||key==='shoes')return source;
    const cache=src.id+'/'+key+'/'+(key==='top'?id:style[3]);
    if(materials.has(cache))return materials.get(cache);
    const clone=m=>{
      if(m.isOutline)return m;
      const mt=m.clone();keep(mt);mt.name=m.name;
      if(key==='top'){
        const map=fabricMap(m.map,style);
        if(map){keep(map);mt.map=map;if(m.shadeMultiplyTexture)mt.shadeMultiplyTexture=map;}
        else {
          const dye=new T.Color(style[1]);mt.color?.multiply(dye);mt.shadeColorFactor?.multiply(dye);
        }
      }else{
        const dye=new T.Color(denim[style[3]]).multiplyScalar(42);
        mt.color?.multiply(dye);mt.shadeColorFactor?.multiply(dye);
      }
      mt.update?.(0);mt.needsUpdate=true;
      return mt;
    };
    const result=Array.isArray(source)?source.map(clone):clone(source);
    materials.set(cache,result);return result;
  }
  return function dress(inst,id){
    const style=outfits[id],dst=inst.model;
    if(!style||!dst)return;
    const src=donors[style[0]==='H'?0:1]||donors.find(Boolean);
    if(!src)return;
    const source=new Map();
    for(const i of src.meshIdx){
      const mesh=src.list[i],key=part(mesh);
      if(key)source.set(key,mesh);
    }
    const slots=new Map();
    for(const [i,m] of inst.meshes.entries()){
      const key=part(m);if(!key)continue;
      if(key==='ribbon'||slots.has(key)){m.visible=false;continue;}
      slots.set(key,{mesh:m,ref:dst.list[dst.meshIdx[i]]});
    }
    // 원피스 원본에는 바지 메시가 없다. 같은 스켈레톤에 별도 바지 메시 하나만 붙인다.
    if(!slots.has('bottom')&&slots.has('top')){
      const {mesh:shirt,ref}=slots.get('top'),mesh=shirt.clone(false);
      mesh.name='TravelPants';mesh.userData.tripFrame=ref.matrixWorld;
      shirt.parent.add(mesh);inst.meshes.push(mesh);
      slots.set('bottom',{mesh,ref});
    }
    const fit=tailor(src,dst);
    for(const [key,{mesh,ref}] of slots){
      const from=source.get(key);if(!from||!ref)continue;
      const cache=src.id+'/'+dst.id+'/'+key;
      if(!shapes.has(cache)){
        const shape=src===dst?from.geometry:fittedGeometry(src,dst,from,ref,fit);
        if(src!==dst)keep(shape);
        shapes.set(cache,shape);
      }
      mesh.geometry=shapes.get(cache);mesh.material=clothes(src,key,from.material,style,id);
      mesh.renderOrder=from.renderOrder;mesh.visible=true;
    }
  };
}

