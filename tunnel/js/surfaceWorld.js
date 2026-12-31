// 2부의 독립 Three 장면. 본편 렌더러와 이미 읽은 학생 리그를 빌리고, 장면의
// 표지·가구·풍경은 묶어서 그린다. 학생의 재질이나 원본 텍스처는 폐기하지 않는다.
import {names} from './surfaceStory.js';
import {instantiate} from './vrmrig.js';
import {newPose,sampleClip,aimBone,rotX,rotY,rotZ,BI,setWorldRot} from './charanim.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const rand=i=>{const v=Math.sin(i*77.2+4.15)*7924.34; return v-Math.floor(v)};
const skyColors={
 hatch:['#0f203b','#966580','#ffca95'],lodge:['#1e2947','#72819b','#ffd89c'],
 viaduct:['#404b63','#9ba6bf','#e6dcce'],dome:['#080d29','#374569','#71dfce'],
 port:['#203b56','#b06666','#ffbd8b'],east:['#201d40','#5b5487','#e4b29a'],
 glass:['#0e3945','#62908a','#cce8d1'],photo:['#488daa','#a8d0da','#ffdeb0']
};
const labels={hatch:'02   남쪽 산장   ↗',lodge:'산악 대피소',socks:'급식실   /   관리동',viaduct:'일출 전망대',dome:'천체관측실',soup:'재배단지   /   식당',glass:'온실   03',port:'선착장',cabin:'07    관람차',subway:'환승 통로',relay:'가족 찾기',east:'동쪽 관측소',mirror:'공명 시험실',spring:'2학년 3반'};
export function createSurfaceWorld(engine,chars){
 const T=engine.THREE,R=engine.renderer,PI=Math.PI;
 let scene,cam,key='',actors=[],owned=[],moving=[],points=[],node,state,view,clock=0;
 let X=0,Z=0,yaw=0,pitch=0,move=0;
 function keep(item){owned.push(item);return item}
 function clear(){
  for(const a of actors){
   const {rig,parent,pos,rot,size,visible,phone}=a,o=rig.root;
   o.removeFromParent(); if(parent)parent.add(o);o.position.copy(pos);o.quaternion.copy(rot);o.scale.copy(size);o.visible=visible;
   if(a.offset)rig.hipsOffset.copy(a.offset);
   if(a.c.phone)a.c.phone.visible=phone;
   if(a.dressing)a.dressing.visible=false;
   for(const mood of ['aa','blink','joy','sorrow'])rig.setExpression(mood,0);
   rig.flushExpressions();rig.commit();
  }
  actors=[];moving=[];points=[];for(const item of owned)item.dispose();owned=[];scene=null;key='';
 }
 function reset(){X=Z=yaw=pitch=0;move=0}
 function look(x,y){yaw=clamp(yaw+x,-.94,.94);pitch=clamp(pitch+y,-.46,.38)}
 function walk(x,z){if(node?.world==='photo')return;X=clamp(X+x,-1.5,1.5);Z=clamp(Z+z,-.85,1.6);move+=Math.abs(x)+Math.abs(z);}
 // 단역은 학생의 리그를 빼앗지 않고 원본 VRM의 골격과 애니메이션을 공유한다.
 // 학생 텍스처는 그대로 두며 얼어붙은 사람의 반투명 재질도 이 장면에만 속한다.
 function guest(id){
  const spec={
   31:['hairf',1.146,0xcc402e,0xefad4a,'봄이'],
   32:['shino',1.684,0x54283e,0x6c9fa9,'여름'],
   33:['dark',1.668,0x38506f,0x8bc3df,'봄이 엄마'],
   34:['hairm',1.776,0x334656,0x51869b,'오 선생님'],
   35:['sampc',1.75,0x3c4e69,0x98b8cb,'차장']
  }[id];
  if(!spec||!chars?._models)return null;
  const [model,height,hair,suit,name]=spec,md=chars._models[model]||Object.values(chars._models)[0];
  if(!md)return null;
  const rig=keep(instantiate(md,{hide:md.def.hide||[]})),ice=id>=33;
  const copies=new Map();
  for(const mesh of rig.meshes){
   const source=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
   if(!copies.has(source)){
    const cloth=/_CLOTH|_TOPS|_OUTFIT/i.test(source.name),locks=/_HAIR/i.test(source.name);
    const color=locks?hair:cloth?suit:0xffffff;
    let mat=source;
    if(ice){
     mat=keep(new T.MeshPhongMaterial({map:source.map||null,color:locks?0x6489ac:0xa6dfef,
      emissive:0x326676,specular:0xc5efff,shininess:76,transparent:true,opacity:locks?.72:.61,
      side:source.side,alphaTest:.09,depthWrite:true}));
    }else if(locks||cloth){
     mat=keep(source.clone());
     mat.color?.multiply(new T.Color(color).addScalar(.17));
     mat.emissive?.multiplyScalar(.27).add(new T.Color(color).multiplyScalar(locks?.055:.083));
     mat.update?.(0);
    }
    copies.set(source,mat);
   }
   const material=copies.get(source);
   if(ice){mesh.material=material;mesh.renderOrder=2;}
   else mesh.material=Array.isArray(mesh.material)?[material,...mesh.material.slice(1)]:material;
  }
  function mount(bone){
   const k=BI[bone],joint=rig.bones[k];if(!joint)return null;
   const socket=new T.Group();socket.quaternion.fromArray(md.B,k*4).invert();joint.add(socket);return socket;
  }
  const piece=(parent,shape,color,x,y,z,rx=0,rz=0)=>{
   if(!parent){shape.dispose();return;}
   const m=new T.Mesh(keep(shape),keep(new T.MeshLambertMaterial({color})));
   m.position.set(x,y,z);m.rotation.set(rx,0,rz);parent.add(m);return m;
  };
  const knit=(a,b,d)=>new T.SphereGeometry(1,18,12).scale(a,b,d);
  if(id===31){
   // 움직일 때에도 모자와 방울이 머리 본을 따라간다.
   rig.bones[BI.head].scale.setScalar(1.126);
   const socket=mount('head');
   piece(socket,knit(.121,.086,.135),0xcb3c32,0,.168,-.008);
   piece(socket,new T.TorusGeometry(.121,.016,7,32),0xf8dbb3,0,.154,-.003,Math.PI/2).scale.y=1.07;
   piece(socket,knit(.036,.033,.036),0xffebcf,-.018,.268,-.011);
  }
  if(id===31||id===32||id===33){
   const neck=mount('neck');
   const scarf=id===31?0xe44d39:id===32?0xa72e41:0x89cce2;
   const trim=piece(neck,new T.TorusGeometry(.087,.034,10,25),scarf,0,-.011,.006,Math.PI/2);
   if(trim)trim.scale.set(1.09,1.01,1.09);
   piece(neck,knit(.033,.111,.023),scarf,-.056,-.108,.115,-.174,-.119);
   if(id!==32){
    // 봄이와 엄마의 신발 안쪽에 같은 하트가 달려 있다.
    const foot=mount('rightFoot');
    for(const d of [-1,1])piece(foot,knit(.009,.017,.004),0xe43b54,.027+d*.007,-.033,.137,0,-d*.59);
   }
  }
  return {model:md,inst:rig,mscale:height/md.height,guest:true,ice,name};
 }
 function actor(id,x,z,yawAngle,base=0){
  const c=id>=31?guest(id):id===0?chars?._hostBody:chars?._chars?.[id],rig=c?.inst;
  if(!rig?.root||!chars._clips?.idle||(!rig.applyClip&&!rig.applyPose))return false;
  const o=rig.root;
  actors.push({id,c,rig,x,z,yawAngle,base,offset:rig.hipsOffset?.clone(),pose:newPose(),talk:0,attention:0,parent:o.parent,pos:o.position.clone(),rot:o.quaternion.clone(),size:o.scale.clone(),visible:o.visible,phone:c.phone?.visible});
  rig.hipsOffset?.set(0,0,0);scene.add(o);o.visible=true;o.scale.setScalar(c.mscale||1);o.position.set(x,base,z);o.rotation.set(0,yawAngle,0);
  if(c.phone)c.phone.visible=false;
  rig.applyClip?.(chars._clips.idle,id*.12);rig.commit();
  return true;
 }
 function build(n,s){
  const kitchen=n.world==='port'&&n.day==='30일',w=kitchen?'lodge':n.world,photo=w==='photo',early=w==='spring'||photo;
  const inside=['lodge','socks','soup','subway','relay','cabin','mirror','spring'].includes(w),plants=['glass','soup'].includes(w);
  const home=w==='lodge'||w==='socks'||w==='spring',station=w==='subway'||w==='relay',lab=w==='dome'||w==='mirror'||w==='east';
  const palette=skyColors[w]||skyColors[early?'photo':plants?'glass':home?'lodge':'dome'];
  scene=new T.Scene();cam=new T.PerspectiveCamera(54,1,.05,230);cam.rotation.order='YXZ';
  scene.background=new T.Color(palette[1]);scene.fog=new T.FogExp2(palette[1],inside?.043:.021);
  if(engine.scene?.environment){scene.environment=engine.scene.environment;scene.environmentIntensity=.16;}
  scene.add(new T.HemisphereLight(inside?0xffe5c6:0xe7f0ff,0x575376,inside?1.6:1.8));
  const sun=new T.DirectionalLight(inside?0xffcc97:0xffe5cb,2.15);sun.position.set(-4,8,6);scene.add(sun);
  const rim=new T.DirectionalLight(0x77d6ff,1.35);rim.position.set(3,6,-7);scene.add(rim);
  if(inside){const lamp=new T.PointLight(home?0xffb560:0x84e4f2,9,10);lamp.position.set(.3,2.8,1);scene.add(lamp);}
  const shape={},batches={},dummy=new T.Object3D();
  const geo=t=>shape[t]||(shape[t]=keep(t==='c'?new T.CylinderGeometry(.5,.5,1,12):t==='o'?new T.SphereGeometry(.5,12,8):t==='d'?new T.DodecahedronGeometry(.5,0):t==='p'?new T.ConeGeometry(.5,1,7):t==='r'?new T.TorusGeometry(.47,.028,6,32):new T.BoxGeometry(1,1,1)));
  function draw(t,x,y,z,a,b,d,col,rz=0,ry=0,rx=0,lit=false){
   const group=t+Number(lit);
   if(!batches[group])batches[group]={t,lit,items:[]};
   dummy.position.set(x,y,z);dummy.scale.set(a,b,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
   batches[group].items.push([dummy.matrix.clone(),new T.Color(col)]);
  }
  const box=(...a)=>draw('b',...a),orb=(...a)=>draw('o',...a),tube=(...a)=>draw('c',...a);
  const glow=(x,y,z,a,b,d,col,rz=0,ry=0)=>draw('b',x,y,z,a,b,d,col,rz,ry,0,true);
  function rod(x,y,z,X,Y,Z,r,col){
   const d=new T.Vector3(X-x,Y-y,Z-z),length=d.length();
   if(length<1e-6)return;
   dummy.position.set((x+X)/2,(y+Y)/2,(z+Z)/2);
   dummy.scale.set(r,length,r);
   dummy.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
   dummy.updateMatrix();
   (batches.c0??={t:'c',items:[]}).items.push([dummy.matrix.clone(),new T.Color(col)]);
  }
  function flush(){for(const {items,t,lit} of Object.values(batches)){
   const mat=keep(lit?new T.MeshBasicMaterial({toneMapped:false}):new T.MeshLambertMaterial());
   const mesh=new T.InstancedMesh(geo(t),mat,items.length);keep(mesh);
   items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});scene.add(mesh);
  }}
  function texture(width,height,fn){
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
   fn(canvas.getContext('2d'),width,height);
   const t=keep(new T.CanvasTexture(canvas));t.colorSpace=T.SRGBColorSpace;return t;
  }
  function plane(x,y,z,a,b,map,transparent=true){
   const mat=keep(new T.MeshBasicMaterial({map,transparent,toneMapped:false,depthWrite:!transparent}));
   const p=new T.Mesh(keep(new T.PlaneGeometry(a,b)),mat);p.position.set(x,y,z);scene.add(p);return p;
  }
  const shade=texture(128,128,g=>{
   const c=g.createRadialGradient(64,64,0,64,64,63);
   c.addColorStop(0,'rgba(18,20,37,.72)');c.addColorStop(.55,'rgba(22,25,49,.32)');c.addColorStop(1,'rgba(27,31,58,0)');
   g.fillStyle=c;g.fillRect(0,0,128,128);
  });
  function contact(x,y,z,a,b){
   const p=plane(x,y,z,a,b,shade);
   p.rotation.x=-PI/2;
  }
  function board(x,y,z,a,b,text,col='#12363e'){
   const tex=texture(768,144,g=>{g.fillStyle=col;g.fillRect(0,0,768,144);g.strokeStyle='#d8dfc9';g.lineWidth=4;g.strokeRect(6,6,756,132);g.fillStyle='#ffedc8';g.textAlign='center';g.textBaseline='middle';g.font='700 67px "Malgun Gothic",sans-serif';g.fillText(text,384,75,710);});
   plane(x,y,z,a,b,tex,false);
  }
  const sky=texture(1536,768,(g,a,b)=>{
   const grad=g.createLinearGradient(0,0,0,b);palette.forEach((v,i)=>grad.addColorStop([.17,.385,.55][i],v));g.fillStyle=grad;g.fillRect(0,0,a,b);
   for(let i=0;i<68;i++){
    const x=rand(i+11)*a,y=(.33+.175*rand(i+59))*b;
    g.fillStyle=early?'rgba(250,244,234,.13)':'rgba(253,193,163,.057)';
    g.beginPath();g.ellipse(x,y,16+rand(i+14)*175,1.5+rand(i+99)*8,-.068,0,2*PI);g.fill();
   }
   if(!early)for(let i=0;i<510;i++){g.fillStyle='rgba(255,254,211,'+(rand(i)*.66)+')';g.fillRect(rand(i+4)*a,rand(i+776)*b*.65,rand(i+78)*2,2);}
   if(!early&&w!=='hatch')for(let j=0;j<3;j++){
    g.beginPath();for(let i=0;i<=a;i+=8)g.lineTo(i,200+Math.sin(i*.006+j*.5)*45+j*11);
    g.strokeStyle='rgba(133,241,211,0.15)';g.lineWidth=12+j*6;g.stroke();
   }
  });
  const bg=plane(0,10,-93,360,150,sky,false);bg.material.fog=false;
  if(!early&&!station){
   const moontex=texture(512,512,g=>{
    const aura=g.createRadialGradient(244,246,45,244,246,238);aura.addColorStop(0,'#fdf4dc');aura.addColorStop(.5,'rgba(255,188,126,.35)');aura.addColorStop(1,'rgba(248,139,91,0)');
    g.fillStyle=aura;g.fillRect(0,0,512,512);
    g.beginPath();g.arc(245,249,127,.41*PI,1.55*PI);
    for(let i=0;i<25;i++)g.lineTo(257-64*Math.sin(i/25*PI)+rand(i)*20,124+i*10);
    g.closePath();g.fillStyle='#f8e7c7';g.fill();g.strokeStyle='#ff9751';g.lineWidth=5;g.stroke();
    g.save();g.clip();for(let i=0;i<95;i++){g.beginPath();g.arc(132+rand(i)*150,131+rand(i+100)*246,1+rand(i+777)*18,0,2*PI);g.fillStyle='rgba(92,103,138,.14)';g.fill();}g.restore();
    for(let i=0;i<77;i++){g.save();g.translate(265+rand(i)*155,145+rand(i+87)*206);g.rotate(i);g.fillStyle=i%3?'#fac78e':'#ffedd2';const side=rand(i+80)**4*31+2;g.fillRect(0,0,side,side);g.restore();}
   });
   const p=plane(w==='hatch'?8:-13,15,-48,17,17,moontex);p.material.fog=false;p.rotation.z=.28;
  }
  const snow=0xd9e4ed,metal=0x324353,wood=0x815443,red=0xbf432e,gold=0xffc166,mint=0x81ede3;
  for(let i=0;i<19;i++){
   const x=i*5-45,h=6+rand(i+8)*12;
   draw('p',x,h/2-3,-42-rand(i+43)*7,16,h,17,0x394c66);
   draw('p',x,h*.84-3,-42-rand(i+43)*7,6,h*.34,6,snow);
  }
  box(0,-.15,-4,110,.3,95,w==='port'?0x3c7183:early?0x7c9c78:snow);
  if(w!=='port'){
   for(let i=0;i<43;i++){
    // 철도·교각·발전 설비와 겹치지 않도록 배경은 고가 뒤편에만 둔다.
    const x=rand(i+811)*46-23,z=-17-rand(i+804)*18,h=1.6+rand(i+766)*5;
    if(w==='hatch'&&i<22){
     // 산비탈의 두 줄짜리 마을. 지붕 사이로 보이는 네모난 창은 사람 키의 절반 정도다.
     const a=(i%11-5)*4.55+Math.floor(i/11)*2.2,b=-23-Math.floor(i/11)*7-rand(i+80)*1.3;
     const floors=(i%4===1?2:1),H=2.82*floors;
     box(a,H/2,b,3.61,H,3.8,[0x736171,0x88736d,0x555b70,0x71544d][i%4]);
     for(const dir of [-1,1]){
      box(a+dir*.99,H+.38,b,2.25,.19,4.23,metal,-dir*.422);
      box(a+dir*.99,H+.495,b,2.26,.074,4.24,snow,-dir*.422);
     }
     box(a+1.15,H+.81,b-.6,.36,1.39,.48,0x524252);
     for(let j=-1;j<=1;j++)for(let k=0;k<floors;k++){
      const dx=a+j*1.06,dy=1.44+2.82*k;
      box(dx,dy,b+1.913,.81,1.21,.11,0x213041);
      if(rand(i+j*48+k*19)>.51)glow(dx,dy,b+1.98,.67,1.07,.032,gold);
     }
    }else{
     if(w==='hatch'&&z<-18.9)continue;
     tube(x,h*.2,z,.16,h*.45,.16,wood);
     for(let k=0;k<3;k++)draw('p',x,h*(.41+k*.21),z,h*(.5-k*.1),h*.5,h*(.48-k*.1),k%2?0x396157:0x254d48);
     if(!early)draw('p',x,h*.96,z,h*.19,h*.31,h*.19,snow);
    }
   }
  }
  if(w==='hatch'||w==='viaduct'){
   // 눈밭이 평면으로 보이지 않게 눈더미와 이어진 발자국으로 바닥을 잡는다.
   for(let i=0;i<57;i++){
    const a=rand(i)*27-13.5,b=-4.4-rand(i+92)*4;
    draw('d',a,-.21,b,1.5+rand(i+41)*2.7,.62+rand(i+33)*1.31,2.3,i%4?snow:0xb2c8d5);
    if(i%5===0)for(let j=-1;j<=1;j++)rod(a,.22,b,a+.115*j,.73+.17*rand(i+j),b-.16,.026,0x665146);
   }
   for(let i=0;i<16;i++){
    const a=-1.15-i*.113+(i%2)*.236,b=1.13-i*.42;
    orb(a,-.009,b,.118,.025,.256,0xb6c7dc,.02,-.23);
   }
   for(let j=0;j<9;j++){
    const x=(j-4)*2.65,z=-6.3;
    tube(x,.56,z,.105,1.19,.105,0x66747d);
    orb(x,1.174,z,.168,.084,.165,snow);
    for(const h of [.42,.98])box(x,h,z,2.66,.071,.069,metal);
   }
  }
  function train(z,raised,carColor){
   box(0,raised-.3,z,48,.42,3.8,metal);
   if(raised>1){
    box(0,raised-.71,z,48,.43,3.69,0x525e70);
    box(0,raised-.48,z+1.906,48,.078,.067,0xb6b4aa);
    for(let j=-3;j<=3;j++){
     const a=j*6.52+2.7;
     box(a,.85,z,1.16,1.79,3.16,0x596372);
     box(a,raised-1.04,z,3.23,.381,3.5,0x6c7c88);
     box(a,.154,z,2.18,.308,3.64,0x737984);
    }
   }
   for(let k=-2;k<=2;k++){
    const x=k*8.2;
    box(x,raised+1.5,z,7.97,2.6,2.7,carColor);
    box(x,raised+2.79,z,8, .24,2.74,snow);
    box(x,raised+.58,z,8,.135,2.74,0x994944);
    box(x,raised+.75,z,7.964,.052,2.744,0x496178);
    box(x,raised+2.49,z,7.97,.084,2.74,0x496178);
    box(x,raised+.272,z,7.86,.2,2.746,0x435b68);
    box(x+4.091,raised+1.45,z,.24,2.23,2.29,0x202638);
    for(const d of [-1,1]){
     const a=x+2.47*d;
     box(a,raised+2.954,z,1.75,.198,1.75,0x748493);
     box(a,raised+3.055,z,1.86,.08,1.81,snow);
     box(a,raised+.153,z,1.97,.303,2.405,metal);
     for(const side of [-1,1]){
      draw('c',a+.637*side,raised+.164,z+1.261,.51,.186,.51,0x273139,0,0,PI/2);
      draw('c',a+.637*side,raised+.164,z+1.356,.226,.072,.226,0x737a82,0,0,PI/2);
     }
     if(raised>1){
      box(a,raised-.136,z+1.915,4.12,.076,.075,0x96a8af);
     }
    }
    for(let i=-3;i<4;i++){
     const X=x+i*1.04;
     if(i===0){box(X,raised+1.31,z+1.38,.88,2.24,.1,metal);glow(X,raised+1.86,z+1.45,.71,.72,.03,0x93c1cd);}
     else{box(X,raised+1.85,z+1.36,.89,.86,.06,0x172c43);box(X,raised+1.87,z+1.397,.754,.709,.017,0x334c64);
      box(X,raised+1.623,z+1.419,.703,.237,.019,0x25364a);
      if(early||station||rand(i+k)>.52)glow(X-.107,raised+2.155,z+1.418,.505,.04,.026,gold);
      box(X-.12,raised+1.97,z+1.415,.061,.38,.016,0x48607a,-.35);}
    }

   }
  }
  // 첫 열차는 여전히 터널 안이다. 앞선 열차는 2장 전망대에서 처음 발견한다.
  if(w==='viaduct'){
   train(-11,2.3,0xa5bac2);
   const windows=[2.08,5.08,7.16];
   for(const [j,a] of windows.entries()){
    if(j<2)board(a-.04,4.203,-9.541,.554,.218,'2 - '+(j+1),'#387068');
    if(j===2)for(const d of [-1,1]){
     const h=d<0?4.24:4.16;
     orb(a+d*.157,h,-9.557,.173,.21,.038,0x182435);
     orb(a+d*.157,h-.214,-9.557,.253,.311,.037,0x182435);
    }
    if(n.id==='seats')points.push(new T.Vector3(a,4.701,-9.51));
   }
  }
  if(w==='photo')train(-5,0,0xb1cace);
  if(station)train(-8,0,0x6d979a);
  if(home||inside||plants||lab||w==='port'){
   const floor=home?0x905f43:w==='port'?0x805c48:0x485661;
   for(let i=-9;i<=10;i++)box(0,-.038,i*.74,14,.08,.725,floor+(i%2)*0x080607);
   for(let i=-3;i<=3;i++)box(i*2,0,-1,.017,.01,12,0x263842);
  }
  if(inside||plants){
   for(const dir of [-1,1]){box(dir*6,1.75,-.8,.36,3.5,12,home?wood:metal);box(dir*5.79,1.32,-.8,.08,.085,12,0xe5ae7e);}
   if(!plants)box(0,3.96,-.3,12,.24,13,home?0x3c2c28:0x1d303b);
   for(let i=0;i<6;i++){const x=-5+i*2;
    box(x,1.83,-5,.19,3.8,.22,home?wood:metal);box(x,3.77,-1,.16,.25,9,home?wood:metal);
    if(!plants){tube(x,3.35,-1.4,.025,.91,.025,metal);draw('p',x,3.03,-1.4,.64,.38,.64,home?0xe68c41:0x35788a);glow(x,2.81,-1.4,.36,.055,.36,home?gold:mint);}
   }
   box(0,.53,-5,12,1.06,.22,home?wood:metal);box(0,2.93,-5,12,.2,.24,metal);
   if((home&&w!=='spring')||w==='soup'){
    for(const x of [-3.6,3.6]){box(x,1.24,-3.8,1.57,2.45,.76,0x56392b);
     for(let h=0;h<4;h++){box(x,.41+h*.5,-3.38,1.6,.05,.23,0xc99962);for(let i=0;i<5;i++)tube(x-.55+i*.28,.61+h*.5,-3.37,.2,.31,.2,[0xb78151,0xcfaa74,0x689995][(i+h)%3]);}}
   }
   if(home&&w!=='spring'){
    for(const x of [-2.35,2.35]){
     box(x,.407,-3.92,.66,.782,.66,wood);
     for(const h of [.118,.698])box(x,h,-3.92,.686,.073,.693,0x492f28);
     board(x,.427,-3.58,.46,.156,'비축용','#764f31');
    }
    box(-1.63,.681,-3.92,.824,1.343,.719,0x363338);
    box(-1.63,.765,-3.542,.611,.652,.04,0x181927);
    tube(-1.63,2.56,-3.92,.22,2.48,.22,metal);
    for(let j=-2;j<=2;j++)orb(-1.63+j*.096,.531,-3.487,.111,.27+rand(j)*.523,.067,j%2?0xfe914d:0xf5cb68,j*.095);
    const fire=new T.PointLight(0xff8433,3,5);fire.position.set(-1.63,.826,-3.165);scene.add(fire);
    moving.push(t=>fire.intensity=3.2+.4*Math.sin(t*8)+.24*Math.cos(t*11));
   }
   if(station){
    for(const d of [-1,1]){
     for(let j=0;j<4;j++){
      const x=d*(1.72+.474*j);
      box(x,.44,-3.385,.442,.068,.45,0x4e8998);box(x,.719,-3.562,.442,.56,.067,0x467e88);
      tube(x,.202,-3.33,.069,.415,.069,metal);
     }
     for(let j=0;j<11;j++)box(d*(.218+.493*j),.009,-4.26,.482,.022,.311,0xe8b053);
    }
    for(const x of [-3.5,3.5])for(let i=0;i<3;i++){box(x,1.7,1.3-2.4*i,.41,3.5,.4,0x62717a);glow(x,1.23,1.51-2.4*i,.4,.13,.02,gold);}
    for(let i=0;i<9;i++)box(0,.01,-4.72+i*.58,.075,.02,.4,gold);
   }
  }
  if(plants){
   for(let i=0;i<7;i++){const z=-6+i*1.4;for(const dir of [-1,1])box(dir*2.9,4.28,z,6.1,.11,.15,metal,-dir*.31);}
   for(const x of [-4.5,-2.75,2.75,4.5])for(let i=0;i<7;i++){
    if(w==='soup'&&i<2)continue;
    const z=-4.3+i*.93;box(x,.431,z,.96,.86,.89,0x92593d);
    for(let j=-2;j<=2;j++)orb(x+j*.1,1.06+.13*rand(i+j),z,.28,.8,.21,j%2?0x618e50:0x88b66a,-j*.46);
    orb(x+.12,1.1,z+.2,.18,.17,.18,0xc93c1f);
   }
  }
  if(w==='port'){
   for(let j=0;j<105;j++){
    const a=rand(j+28)*33-16.5,b=-8-rand(j+5)*21;
    glow(a,.012,b,.35+rand(j),.018,.053,j%4===0?0xf0bea1:0x568b9b);
   }
   for(let i=-11;i<=11;i++)glow(i*2,.024,-7-rand(i)*15,1.68,.012,.058,i%3?0x668997:gold);
   tube(-4.3,2.5,-9,1.6,6.1,1.6,0xe0dfd4);
   for(const y of [1,3.8,5.6])tube(-4.3,y,-9,1.68,.7,1.68,red);
   for(const x of [-4.3,-3.9])glow(x,6.26,-8.3,.35,.74,.21,gold);
   draw('p',-4.3,7,-9,2.4,.98,2.4,red);
   for(const x of [-1.59,2.13,6.7]){
    tube(x,1.87,-10,.09,5,.09,metal);orb(x,.473,-10,3.28,1.068,1.45,0x6f4036);
    box(x-.18,1.184,-10,1.111,.612,.927,0xd6cec3);
    box(x-.18,1.534,-10,1.29,.073,1.084,0x356474);
    for(const d of [-1,1]){
     glow(x-.18+d*.251,1.3,-9.528,.376,.216,.036,0xedcd84);
     rod(x,3.819,-10,x+d*1.285,.892,-10,.022,metal);
    }
    box(x+.296,3.951,-10,.528,.258,.052,red);
   }
   for(let i=-3;i<=3;i++)tube(i*1.9,.5,-4,.19,1.11,.19,0x5d4337);
   box(0,.91,-4,13,.13,.13,wood);
  }
  if(w==='cabin'){
   for(let i=1;i<=2;i++)draw('r',2,5.1,-11,8.4*i/2,8.4*i/2,3,0xe28252);
   for(let i=0;i<12;i++){const t=i*PI/6;if(i<6)box(2,5.1,-11,.07,7.94,.1,0xe4ac73,t);
    const a=2+4*Math.sin(t),b=4.8+4*Math.cos(t);
    box(a,b,-11,.92,1,.83,i%2?0x934050:0x2c7789);
    box(a,b+.13,-10.563,.729,.43,.046,0x1d334a);
    box(a,b+.553,-11,1.022,.069,.905,snow);
    glow(a,b+.429,-10.541,.511,.041,.012,gold);}
   box(0,.197,-1.533,3.26,.389,.533,0xb35c47);box(0,.731,-1.809,3.26,.67,.131,0xd37b51);
   for(const x of [-1.645,1.645])box(x,1.284,-1.82,.114,2.576,.172,red);
   box(0,2.541,-1.82,3.384,.119,.134,red);
   for(const d of [-1,1]){
    rod(2,5.1,-11,2+d*2.14,-.2,-11,.239,metal);
    for(let i=0;i<3;i++)box(d*(.276+.537*i),.437,-1.509,.513,.088,.523,0x8e483f);
   }
  }
  if(lab){
   for(const x of [-5.1,5.1]){
    const z=w==='mirror'?-9.44:-6;
    tube(x,1.25,z,3.5,2.5,3.5,0x718897);orb(x,2.52,z,3.54,3.39,3.54,0x9caeb9);
    box(x,3.25,z+1,.34,1.57,1,metal,.31);glow(x,1.9,z+1.78,1.3,.11,.02,mint);}
   if(w!=='mirror'){
    const x=1.427;
    for(const d of [-1,0,1])rod(x,1.97,-4.48,x+d*.769,.024,-4.48+(d===0?.567:-.337),.056,metal);
    rod(x-.63,1.49,-4.48,x+.86,2.559,-4.48,.4,0xbdcace);
    rod(x+.741,2.472,-4.48,x+.958,2.627,-4.48,.463,metal);
    rod(x-.83,1.348,-4.48,x-.59,1.523,-4.48,.149,metal);
   }
   for(let i=0;i<4;i++){const x=(i-1.5)*1.54;
    box(x,.64,-2.7,1.1,1.35,.87,0x293b51);box(x,.99,-2.25,.81,.3,.06,0x0e1824);
    glow(x,1,-2.2,.63,.05,.03,[0xff8298,0x83dfec,0x6faeff,0xeeb647][i]);
    tube(x,1.53,-2.7,.09,.75,.09,0x7b8792);
    draw('r',x,2.03,-2.7,.84,.84,.7,0xcaa87e);
    const shard=new T.Mesh(geo('d'),keep(new T.MeshBasicMaterial({color:[0xe96196,0x88e6ff,0x7893ff,0xf9c265][i]})));scene.add(shard);shard.position.set(x,2.03,-2.7);shard.scale.set(.28,.54,.21);
    moving.push(t=>{shard.rotation.y=t*.7+i;shard.position.y=2.03+Math.sin(t+i)*.055+(node.id==='rise'&&i===0?(state.sliders[1]||0)*.13:0);});
   }
  }
  if(w==='spring'){
   for(let j=-2;j<=2;j++){box(j*1.72,.67,-3.44,1.5,.1,.74,0xaf8160);for(const d of [-1,1])box(j*1.72+d*.58,.32,-3.44,.07,.65,.54,metal);}
   box(0,2.15,-4.81,6.14,2.4,.17,0x183d36);
   const blackboard=texture(1024,384,g=>{
    g.fillStyle='#294944';g.fillRect(0,0,1024,384);
    g.lineWidth=5;g.strokeStyle='#edcf92';g.strokeRect(21,21,982,342);
    g.fillStyle='#f3eed9';g.font='bold 56px "Malgun Gothic",sans-serif';g.fillText('첫 수업   •   내일의 급식',96,125);
    g.font='36px "Malgun Gothic",sans-serif';g.fillStyle='#b5e0cf';g.fillText('2학년 3반',96,207);g.fillText('먹고 싶은 메뉴를 한 가지씩 적어 주세요',96,295);
    for(let j=0;j<1100;j++){g.fillStyle='rgba(234,247,217,.15)';g.fillRect(rand(j)*1024,rand(j+29)*384,2,2);}
   });
   plane(0,2.15,-4.713,5.96,2.24,blackboard,false);
   box(0,.98,-4.63,6.15,.084,.256,wood);
   for(let i=-2;i<=2;i++){
    const x=i*1.72;
    box(x,.43,-2.73,.51,.06,.482,wood);box(x,.792,-2.51,.51,.293,.073,wood);
    for(const d of [-1,1])tube(x+d*.21,.446,-2.501,.038,.896,.038,metal);
    box(x-.263,.733,-3.397,.361,.021,.297,0xfff5dc,0,.189);
    box(x+.006,.744,-3.42,.028,.022,.254,0xec9849,0,-.2);
   }
  }
  if(labels[w]){
   const atHatch=w==='hatch',offset=inside?-3.62:atHatch?-3.32:3.53;
   const z=inside?-4.76:atHatch?-2.98:-4.1,h=inside?2.82:atHatch?1.96:2.38;
   if(!inside){
    tube(offset,(h+.29)/2,z-.1,.104,h+.29,.104,wood);
    orb(offset,h+.287,z-.102,.15,.113,.15,snow);
    orb(offset,.012,z-.08,.86,.21,.59,snow);
   }
   box(offset,h,z-.051,1.733,.37,.09,home?wood:metal);
   if(!inside)box(offset,h+.196,z-.057,1.75,.041,.137,snow);
   board(offset,h,z+.005,1.69,.323,kitchen?(s.memory.crop==='seeds'?'중간 휴게소':'순덕의 부엌'):labels[w]);
  }
  // 물표면과 달빛이 움직이는 종이컵. 열린 위쪽과 말린 입술을 한 단면으로 만든다.
  function cup(x,y,z,s){
   const cream=0xfff0d6;
   contact(x,y+.003,z,.48*s,.41*s);
   const profile=[[0,0],[.095,0],[.135,.302],[.125,.302],[.087,.012],[0,.012]];
   const paper=new T.Mesh(keep(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),48)),keep(new T.MeshLambertMaterial({color:cream,side:T.DoubleSide})));
   paper.position.set(x,y,z);paper.scale.setScalar(s);scene.add(paper);
   const ring=(h,d,t,c)=>draw('r',x,y+h*s,z,d*s,d*s,t*s,c,0,0,PI/2);
   ring(.302,.285,.31,cream);ring(.014,.204,.18,cream);
   ring(.103,.235,.51,0x388f9c);ring(.127,.24,.15,0x388f9c);
   const water=texture(256,256,g=>{
    const c=g.createLinearGradient(0,0,30,245);
    c.addColorStop(0,'#204562');c.addColorStop(.55,'#539dbb');c.addColorStop(.95,'#b9edf0');
    g.fillStyle=c;g.fillRect(0,0,256,256);
    g.fillStyle='#fff1c8';
    for(let i=-11;i<=11;i++){
     const len=42*Math.sqrt(1-i*i/135);
     g.fillRect(130-len+Math.sin(i*1.4)*6,122+i*4,len,3.8);
     if(i%3)g.fillRect(143+rand(i)*32,119+i*4,rand(i+2)*17,3.9);
    }
    g.strokeStyle='#fffceb';g.lineWidth=4;
    for(let j=0;j<4;j++){g.beginPath();g.arc(128,128,115-j*12,j*1.6,j*1.6+.9);g.stroke();}
   });
   const disk=new T.Mesh(keep(new T.CircleGeometry(.123*s,48)),keep(new T.MeshBasicMaterial({map:water,toneMapped:false})));
   disk.position.set(x,y+.282*s,z);scene.add(disk);
   moving.push(t=>disk.rotation.set(-PI/2+.043*Math.sin(t*3.4),.033*Math.cos(t*2),Math.sin(t*3)*.16));
  }
  // 운동화의 뒤축부터 앞코까지 단면을 이어 고무 밑창과 천 갑피를 따로 만든다.
  function sneaker(x,y,z,s,heart=false){
   const sole=0xeadac3,lace=0xffe7c8,canvas=heart?0x526987:0xb52c26;
   const sections=[[-.28,.01,.125],[-.269,.066,.187],[-.233,.108,.213],[-.173,.113,.205],[-.092,.101,.19],[-.052,.097,.206],[.015,.104,.166],[.088,.115,.125],[.16,.12,.094],[.239,.092,.089],[.279,.043,.059],[.284,.008,.054]];
   contact(x,y+.002,z,.9*s,.42*s);
   function layer(isUpper){
    const verts=[],faces=[];
    sections.forEach(([u,r,h],i)=>{
     const lift=Math.max(0,u-.15)*.24;
     const pts=isUpper?[[0,.041],[-.95,.045],[-.88,h*.84],[-.62,h],[0,h*1.06],[.62,h],[.88,h*.84],[.95,.045],[0,.041]]:
      [[0,0],[-.9,0],[-1,.008],[-1,.046],[-.9,.055],[.9,.055],[1,.046],[1,.008],[.9,0],[0,0]];
     pts.forEach(([v,a],j)=>{
      const k=verts.length/3,l=pts.length;
      verts.push(u,a+lift,v*r);
      if(i&&j)faces.push(k-1,k-l-1,k,k-l-1,k-l,k);
     });
    });
    const g=keep(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(faces);g.computeVertexNormals();
    const shoe=new T.Mesh(g,keep(new T.MeshLambertMaterial({color:isUpper?canvas:sole,side:T.DoubleSide})));
    shoe.position.set(x,y,z);shoe.scale.setScalar(s);scene.add(shoe);
   }
   layer(false);layer(true);
   const O=(a,b,c,r,h,d,color)=>orb(x+a*s,y+b*s,z+c*s,r*s,h*s,d*s,color);
   const L=(a,b,c,d,e,f,r=.011,C=lace)=>rod(x+a*s,y+b*s,z+c*s,x+d*s,y+e*s,z+f*s,r*s,C);
   O(-.169,.213,0,.184,.047,.165,0xd9b197);O(-.169,.226,0,.156,.031,.137,0x301c25);
   O(-.068,.206,0,.087,.055,.127,heart?0x445070:0x90241d);
   for(let j=0;j<5;j++){
    const a=-.06+j*.038,b=.218-j*.021;
    for(const d of [-1,1]){
     O(a,b,.061*d,.023,.014,.023,0xb29b84);
     L(a,b+.003,.061*d,a+.028,b-.01,-.061*d);
    }
   }
   for(const d of [-1,1]){
    L(-.06,.228,.009,-.113,.262,d*.083);L(-.113,.262,d*.083,-.045,.254,d*.098);L(-.045,.254,d*.098,-.06,.228,.009);
    L(-.06,.228,.009,-.034,.189,.09);L(-.034,.189,.09,.013,.06,.132);L(.013,.06,.132,.055,.011,.17);
   }
   L(-.223,.151,.092,-.074,.083,.099,.024);L(-.074,.083,.099,.065,.119,.102,.022);
   for(let j=0;j<10;j++)L(-.224+j*.043,.035,.108,-.204+j*.043,.035,.108,.005,0x975847);
   for(let j=0;j<18;j++){const a=.14+rand(j)*.1;O(a,.019+rand(j+20)*.05,.12-(a-.16)*.41,.013,.009,.006,0x84664e);}
   if(heart)for(const d of [-1,1])orb(x+(-.188+d*.018)*s,y+.112*s,z+.112*s,.048*s,.077*s,.022*s,red,-.61*d);
  }
  function provisions(x,y,z){
   contact(x,y+.002,z,.93,.55);
   orb(x,y+.138,z,.65,.31,.38,0x836749);
   box(x,y+.139,z,.45,.261,.337,0xab8552);
   for(const d of [-1,1]){
    tube(x+.212*d,y+.253,z,.107,.294,.107,0x95c7c8);
    tube(x+.212*d,y+.416,z,.074,.052,.074,0x4f91b8);
    box(x+.136*d,y+.139,z+.18,.045,.268,.024,0x443f31);
   }
   draw('r',x,y+.287,z,.31,.225,.75,0x463d30);
   box(x,y+.139,z+.183,.135,.112,.022,snow);
   box(x,y+.139,z+.199,.027,.085,.013,red);box(x,y+.139,z+.199,.08,.029,.013,red);
  }
  function person(x,z,k,scale=1,ice=false,base=0){
   const coat=ice?0x91c1cb:[0x447b91,0x374351,0xcd9e6e,0xdeb457,0x4d6e6d,0xa65942,0x635772][k%7];
   const hair=ice?0xb3d3db:[0x2f2834,0x18192b,0x593d30,0xac6632,0x4c3838][k%5];
   const skin=ice?0xaddeea:0xf1bf99;
   const B=(dx,y,dz,a,b,d,c,r=0)=>box(x+dx*scale,y*scale+base,z+dz*scale,a*scale,b*scale,d*scale,c,r);
   const O=(dx,y,dz,a,b,d,c)=>orb(x+dx*scale,y*scale+base,z+dz*scale,a*scale,b*scale,d*scale,c);
   for(const side of [-1,1]){
    B(.115*side,.365,0,.175,.71,.19,ice?coat:0x30313d);
    if(!(ice&&k===5&&side===-1))O(.116*side,.061,.041,.134,.121,.289,ice?0xf6eed8:hair);
    B(.29*side,1.01,.002,.134,.61,.18,coat,.058*side);O(.312*side,.71,0,.14,.18,.15,skin);
   }
   B(0,.971,0,.46,.732,.315,coat);
   B(0,1.31,.036,.52,.128,.35,ice?0x81b5c2:k===0||k===32?0xbc3632:0x313947);
   O(0,1.56,0,.486,.512,.436,skin);O(0,1.685,-.048,.546,.397,.54,hair);
   if(k===1||k===32||k===31)B(0,1.46,-.167,.515,.61,.19,hair);
   for(const d of [-1,1]){
    O(.092*d,1.538,.199,.038,.057,.023,hair);
    B(.193*d,1.617,.143,.072,.18,.062,hair,.28*d);
   }
   B(.005,1.424,.186,.065,.013,.018,ice?coat:0x904a42);
   if(k===0||k===2)for(const d of [-1,1])draw('r',x+.09*scale*d,base+1.54*scale,z+.226*scale,.14*scale,.14*scale,.14*scale,0x2b363a);
   if(k===31){O(0,1.84,0,.55,.23,.56,red);O(0,2,0,.17,.17,.17,snow);}
  }
  if(w==='socks'){
   if(!actor(34,-.366,-2.48,.178))person(-.366,-2.48,0,.97,true);
   if(!actor(35,.375,-2.62,-.19))person(.375,-2.62,5,1,true);
   sneaker(.242,.003,-2.514,.49);
   for(let i=0;i<2;i++){
    orb(-.34,.041+i*.046,-2.05,.189,.055,.092,0xf6eed8);
    draw('r',-.271,.044+i*.046,-2.05,.059,.091,.095,0xbfd4ed,0,PI/2);
   }
  }
  if(w==='hatch'){
   // 턱의 높이는 15cm. 열린 해치 옆, 눈 위에 남은 운동화와 비상 가방을 그대로 조사한다.
   const x=-.25,z=-.123;
   contact(x,.002,z,1.86,1.66);
   tube(x,.067,z,1.127,.134,1.127,0x303b46);
   tube(x,.141,z,1.13,.029,1.13,0x6c7880);
   tube(x,.158,z,.839,.007,.839,0x111620);
   draw('r',x,.162,z,.922,.922,.473,metal,0,0,PI/2);
   for(let j=0;j<16;j++){
    const a=j*PI/8,X=Math.sin(a),Z=Math.cos(a);
    if(j!==0)tube(x+.516*X,.163,z+.516*Z,.029,.018,.029,0xb4bbbe);
    if(j>8&&j<14)orb(x+.548*X,.159,z+.548*Z,.231,.047,.13,snow);
   }
   for(const d of [-1,1]){
    rod(x+.138*d,.165,z+.161,x+.138*d,.318,z+.384,.025,0xa2a9b0);
    box(x+.233*d,.192,z-.45,.13,.076,.112,metal);
   }
   for(let j=0;j<2;j++)rod(x-.14,.18+j*.064,z+.184+j*.092,x+.14,.18+j*.064,z+.184+j*.092,.022,0x939ba2);
   // 개방된 뚜껑은 사람이 지나는 쪽 반대로 젖혀 둔다.
   draw('c',x,.606,z-.562,.935,.071,.935,0x334454,0,0,PI/2-.21);
   draw('r',x,.605,z-.519,.914,.914,.82,0x6d7a85,0,0,-.21);
   for(let j=-1;j<=1;j++)box(x,.605+j*.163,z-.514-j*.034,.647,.047,.048,0x526271,0,0,-.21);
   if(n.id==='red'||n.id==='cups'){
    // 30cm 높이의 생성 프로파일을 실제 10cm 종이컵, 56cm 길이의 프로파일을 28cm 신발로 맞춘다.
    cup(x,.156,.372,.33);
    sneaker(.101,.003,.632,.49);
    provisions(.592,.006,.104);
    rod(.126,.011,.71,.179,.009,.771,.005,0xb72e2f);
    rod(.179,.009,.771,.141,.008,.858,.005,0xb72e2f);
    if(n.id==='cups')points.push(new T.Vector3(.101,.225,.632),new T.Vector3(x,.36,.372),new T.Vector3(.592,.436,.104));
   }
  }
  if(w==='soup'&&n.kind!=='look'){
   box(0,.713,.59,2.31,.064,.819,wood);
   for(const x of [-.969,.969])box(x,.341,.59,.06,.682,.684,metal);
   for(const x of [-.653,.54]){
    tube(x,.754,.543,.296,.018,.296,0xf9eacb);
    tube(x,.802,.543,.217,.079,.217,0xbfcaba);
    tube(x,.844,.543,.192,.007,.192,0xc34924);
    for(let i=-1;i<=1;i++)orb(x+i*.031,.849,.543-i*.022,.026,.012,.044,0xf1b864);
    box(x+.178,.752,.574,.013,.011,.172,snow);
    orb(x+.178,.757,.486,.042,.017,.063,snow);
   }
   tube(0,.821,.461,.119,.152,.119,0x476f78);
   for(let j=-1;j<=1;j++)orb(.038*j,.956,.461,.043,.169,.057,0x648d57,-.43*j);
  }
  if(w==='glass'&&n.kind==='lab'){
   const rollers=[];
   for(let i=0;i<6;i++){
    const strip=new T.Mesh(geo('b'),keep(new T.MeshLambertMaterial({color:0x295364})));
    strip.position.set(0,3.7,-3.3);strip.scale.set(4.96,.29,.07);scene.add(strip);
    rollers.push(strip);
   }
   moving.push(()=>{
    const shut=node.id==='shade'?state.sliders[1]:Number(state.sliders[1]===1&&state.sliders[2]===2);
    rollers.forEach((strip,i)=>strip.position.y=3.51-i*(shut?.292:.059));
   });
  }
  const family=w==='subway'&&['filter','heart','unknown'].includes(n.id);
  if(family){
   if(!actor(33,.041,-.928,-.16))person(.041,-.928,1,1,true);
   contact(.041,.005,-.928,1.186,.628);
   for(const d of [-1,1]){
    tube(-1.553+d*.338,.857,-1.378,.043,1.71,.043,metal);
    box(-1.553+d*.338,.024,-1.378,.087,.048,.565,metal);
   }
   box(-1.553,1.227,-1.378,.702,.952,.074,metal);
   board(-1.553,1.56,-1.328,.66,.154,'도착 명단');
   box(-1.553,1.109,-1.332,.61,.633,.03,0xefe8d6);
   for(let j=0;j<8;j++)box(-1.591,1.361-j*.069,-1.312,.351+rand(j)*.147,.011,.008,0x5b7581);
   if(n.id==='heart')points.push(new T.Vector3(-1.553,1.832,-1.31),new T.Vector3(-.034,.281,-.719),new T.Vector3(.316,1.379,-.72));
  }
  if(photo){
   const last=n.kind==='end'||s.steps>=3;
   for(let i=0;i<30;i++){
    const row=Math.floor(i/10),col=(i%10),k=({4:0,0:4,5:1,1:5})[i]??i;
    if(k===0&&!last)continue;
    const base=row*.49,x=(col-4.5)*.69+(row%2)*.24,z=-row*.77;
    const waiting=s.memory.fifth==='child'&&k===2;
    if(!waiting&&!actor(k,x,z,-x*.067,base))person(x,z,k,.89+rand(k+33)*.092,false,base);
    if(waiting)continue;
    contact(x,base+.004,z,.85,.6);
   }
   for(let i=1;i<3;i++)box(0,.245*i,-i*.77,7.6,.49*i,.74,wood);
  }else if(!['seats','cups'].includes(n.id)){
   n.faces.forEach((id,i)=>{
    const side=i===0?-1:1;
    let x=n.faces.length===1?-.38:side*(n.kind==='look'?1.34:n.kind==='lab'?1.52:.73);
    let z=n.kind==='look'?-.94:n.kind==='lab'?-.5:.04;
    if(w==='cabin'&&id===1){x=-.296;z=-1.087;}
    else if(family){x=side<0?-.829:1.172;z=side<0?-.12:-.481;}
    else if(w==='hatch'){
     // 앞쪽 해치에서 한 걸음 떨어져 서 있다. 앞에 난간이 하나 더 생기지 않도록 한다.
     x=side<0?-1.049:.71;z=side<0?-.36:-.613;
     if(n.id!=='red'){x=side<0?-.42:.81;z=side<0?.918:-.58;}
    }else if(n.id==='door'){x=.02;z=-.66;}
    else if(w==='soup'){x=side<0?-.653:.54;z=-.184;}
    else if(n.kind!=='look'&&n.kind!=='lab'){
     if(w==='spring'||w==='lodge'){x+=.169;z=side*.244;}
     else if(w==='east'||w==='port'){x-=.165;z=-side*.318;}
     else if(station){z=side<0?-.5:.143;}
    }
    if(!actor(id,x,z,-(w==='cabin'?.132:family&&id===31?.738:n.kind==='look'?.47:.26)*Math.sign(x)))person(x,z,id,id===31?.71:.974);
    contact(x,.004,z,1.18,.69);
   });
  }
  if(n.id==='door'){
   // 관측소 창 너머의 여름. 실제 문틀에 달린 두 걸쇠와 실 매듭을 살핀다.
   const glass=texture(512,512,g=>{
    g.fillStyle='rgba(161,214,231,.18)';g.fillRect(0,0,512,512);
    for(let i=0;i<174;i++){
     const x=rand(i+14)*512,y=rand(i+72)*512;
     if(x>64&&x<439&&y>42&&y<452)continue;
     g.fillStyle='rgba(208,241,255,.34)';g.fillRect(x,y,1+rand(i)*4,2+rand(i+7)*11);
    }
    g.strokeStyle='rgba(213,242,255,.19)';g.lineWidth=17;
    for(const x of [32,74,436]){g.beginPath();g.moveTo(x,0);g.lineTo(x-156,512);g.stroke();}
   });
   plane(0,1.322,.03,1.313,1.604,glass);
   box(0,.263,0,1.742,.522,.093,metal);box(0,2.184,0,1.742,.157,.114,metal);
   for(const d of [-1,1]){
    const x=d*.743;
    box(x,1.323,0,.175,1.639,.123,0x637882);
    box(x,1.117,.086,.128,.252,.052,metal);
    draw('c',x,1.159,.128,.065,.043,.065,0x8ea9bc,0,0,PI/2);
    rod(x,1.159,.159,x+d*.162,1.124,.159,.034,d<0?0xd7ba72:0x91b2c0);
    for(const h of [.099,.169])rod(.809,1.146,.174,.853,1.146-h,.177,.008,red);
   }
   for(const d of [-1,1])draw('r',.81+.038*d,1.151,.181,.086,.054,.266,red,d*.39);
   points.push(new T.Vector3(-.779,1.329,.195),new T.Vector3(0,1.939,.19),new T.Vector3(.799,1.329,.195));
  }
  if(n.kind==='look'&&!['cups','seats','door','heart'].includes(n.id)){
   box(0,.775,.4,2.292,.06,.742,home||plants?wood:metal);
   for(const x of [-1,1])box(x,.373,.4,.064,.746,.61,metal);
   n.items.forEach(([text],i)=>{
    const x=(i-1)*.724;
    const z=.37;
    if(n.id==='harbor'){
     const a=['14:00','13:53','14:04'][i],b=['14:20','14:13','14:24'][i];
     tube(x,.819,z,.194,.026,.194,metal);tube(x,.89,z,.039,.133,.039,metal);
     box(x,1.066,z,.624,.354,.06,0x1c2730);
     const screen=texture(512,272,g=>{
      g.fillStyle='#152b35';g.fillRect(0,0,512,272);
      g.textAlign='center';g.font='bold 43px "Malgun Gothic",sans-serif';g.fillStyle='#f8eac2';g.fillText(text,256,58);
      g.fillStyle='#98e5d1';g.font='bold 39px "Malgun Gothic",sans-serif';
      g.fillText('등대 점등   '+a,256,144);g.fillText('깃발 낙하   '+b,256,210);
     });
     plane(x,1.066,z+.034,.589,.319,screen,false);
    }else if(/운동화|신발/.test(text))sneaker(x,.805,z,.49,text==='신발 안쪽');
    else if(/걸쇠|붉은 실/.test(text)){
     box(x,.977,z,.365,.339,.099,0x596773);
     for(const d of [-.137,.137])for(const h of [.852,1.1])orb(x+d,h,z+.061,.033,.033,.036,0xd9d3bc);
     const R=text==='붉은 실'?red:0xd4984f;
     draw('r',x,.972,z+.12,.19,.19,.76,R);
     tube(x,1.07,z+.092,.064,.116,.067,metal);
     if(R===red)for(const d of [-1,1])rod(x,.89,z+.13,x+.07*d,.819,z+.17,.018,R);
    }else if(/별채|모형/.test(text)){
     box(x,.914,z,.427,.216,.35,0x986843);
     box(x,.916,z+.176,.094,.185,.022,wood);
     for(const d of [-1,1]){
      box(x+.123*d,1.075,z,.284,.035,.434,snow,-d*.42);
      glow(x+.14*d,.937,z+.178,.075,.085,.022,gold);
     }
     box(x+.151,1.104,z-.103,.044,.157,.059,red);
    }else if(/창 너머|방풍문|유리창/.test(text)){
     box(x,.995,z,.565,.38,.09,0x869eac);
     box(x,.995,z+.052,.493,.312,.025,0x29465c);
     for(let j=0;j<4;j++)box(x-.191+.126*j,.894,z+.079,.114,.137,.041,0x222d40);
     glow(x-.169,1.111,z+.071,.134,.015,.015,gold);
     box(x,.995,z+.075,.023,.339,.019,metal);
    }else if(/등대/.test(text)){
     tube(x,.954,z,.187,.291,.187,snow);tube(x,.964,z,.191,.067,.191,red);
     tube(x,1.104,z,.226,.033,.226,metal);glow(x,1.156,z,.123,.076,.123,gold);
     draw('p',x,1.224,z,.25,.102,.25,red);
    }else if(/이동 의자/.test(text)){
     for(const d of [-1,1])draw('r',x+.121*d,.902,z,.202,.202,.42,metal,0,PI/2);
     box(x,.988,z,.28,.032,.206,0x944b43);box(x,1.077,z-.11,.28,.188,.033,0xa95247);
    }else if(/명찰|기록|명단|장부|궤도|일지|사람|승차권|명패/.test(text)){
     box(x,.952,z,.519,.359,.051,0x244458,0,0,-.54);
     const tex=texture(512,352,g=>{
      g.fillStyle='#fff0d5';g.fillRect(0,0,512,352);g.fillStyle='#283648';g.font='bold 57px "Malgun Gothic",sans-serif';g.fillText(text,22,80,476);
      for(let j=0;j<6;j++){g.fillStyle=j===2?'#b9573c':'#998f7a';g.fillRect(24,117+j*33,211+rand(j+i)*196,9);}
      g.strokeStyle='#ce664d';g.lineWidth=8;g.beginPath();g.arc(443,283,39,0,PI*2);g.stroke();
     });
     plane(x,.972,z+.032,.486,.323,tex,false).rotation.x=-.54;
    }else{
     box(x,.966,z,.46,.324,.134,0x1b2b35);glow(x,.99,z+.072,.39,.19,.01,0x317e87);
     for(let j=0;j<8;j++)glow(x+j*.04-.136,1,z+.081,.018,.021+rand(j+x)*.144,.01,mint);
     for(let j=0;j<4;j++)orb(x-.151+j*.051,.856,z+.072,.024,.024,.024,j?0xbac6bf:red);
    }
    points.push(new T.Vector3(x,1.232,z));
   });
  }
  if(!inside&&!photo&&!plants){
   const a=new Float32Array(285*3);
   for(let i=0;i<a.length;i+=3){a[i]=rand(i)*26-13;a[i+1]=rand(i+1)*10;a[i+2]=rand(i+2)*16-13;}
   const g=keep(new T.BufferGeometry());g.setAttribute('position',new T.BufferAttribute(a,3));
   const flake=new T.Points(g,keep(new T.PointsMaterial({color:early?0xffdda7:0xfdfcff,size:.04,transparent:true,opacity:.79,depthWrite:false})));
   scene.add(flake);moving.push(t=>{for(let i=1;i<a.length;i+=3)a[i+0]=(rand(i)*10-(t*(.21+rand(i+6)*.29))%10+10)%10;g.attributes.position.needsUpdate=true;});
  }
  flush();reset();
 }
 function set(n,s){
  node=n;state=s;
  const next=[n.world,n.faces.join(','),n.kind==='look'||n.id==='red'?n.id:'',n.world==='subway'&&['filter','heart','unknown'].includes(n.id),n.world==='photo'||n.world==='glass'||n.kind==='lab'?n.kind:'',n.day==='30일',n.world==='photo'&&s.steps>=3].join(':');
  if(key!==next){clear();build(n,s);key=next;}
  // 1부에서 처치를 끝낸 경우에만 첫날의 민서에게 거즈를 돌려준다.
  // 얼굴·옷의 사고 재질과 보온포는 2부에 가져오지 않는다.
  const minseo=actors.find(a=>a.id===13);
  if(minseo){
   const treated=n.c===1&&s.flags?.aidStage===3;
   if(treated)minseo.dressing??=chars.minseoDressing?.();
   if(minseo.dressing)minseo.dressing.visible=treated;
  }
 }
 // 관람차 좌판 높이 48cm. 골반이 뒤로 이동하는 만큼 무릎을 굽혀 두 발을 바닥에 남긴다.
 function cabinPose(a,md,q,t,dt){
  const sitting=node.id==='ride'?state.line>=2:node.id==='warm'?state.memory.honest!=='why'||state.line>0:
   !['honest','beside'].includes(node.id);
  const target=sitting?1:0;
  if(a.seat===undefined)a.seat=target;
  a.seat+=clamp(target-a.seat,-dt*1.7,dt*1.45);
  const w=a.seat*a.seat*(3-2*a.seat);
  if(!w)return;
  const scale=a.c.mscale,H=md.hipsHeight*scale,hip=md.restPos[BI.leftUpperLeg*3+1]*scale;
  const back=.353*w,level=hip+(.547-hip)*w;
  a.pose.hips[0]*=1-w;a.pose.hips[1]=1+(level-hip)/H;a.pose.hips[2]=-back/H;
  rotX(q,BI.spine,.087*w+.32*Math.sin(w*Math.PI));
  rotY(q,BI.head,.147*w);
  for(const side of ['left','right']){
   const sign=side==='left'?1:-1,u=BI[side+'UpperLeg'],l=BI[side+'LowerLeg'],f=BI[side+'Foot'];
   const A=md.boneLen[u]*scale,B=md.boneLen[l]*scale;
   const dy=md.restPos[f*3+1]*scale-level,dz=back+sign*.015*w;
   const dist=Math.min(A+B,Math.hypot(dy,dz)),proj=(A*A-B*B+dist*dist)/(2*dist);
   const bend=Math.sqrt(Math.max(0,A*A-proj*proj)),lift=(proj*dy+bend*dz)/dist,reach=(proj*dz-bend*dy)/dist;
   aimBone(q,u,md.restDir.subarray(u*3),-.006*sign,lift,reach);
   aimBone(q,l,md.restDir.subarray(l*3),.008*sign,dy-lift,dz-reach);
   setWorldRot(q,f,0,.025*sign,0,.9997);
   if(side==='right'||a.talk<.3){
    const U=BI[side+'UpperArm'],L=BI[side+'LowerArm'];
    aimBone(q,U,md.restDir.subarray(U*3),sign*.133,-.899,.273,w);
    aimBone(q,L,md.restDir.subarray(L*3),-sign*.265,-.381,.869,w);
   }
  }
 }
 // 사진은 행마다 손의 높이와 방향을 정해 뒷사람의 얼굴 앞에 손이 오지 않게 한다.
 const photoGestures=['pair','peace','wave','quiet','peace','wave','quiet','cheer','peace','quiet',
  'wave','peace','pair','quiet','cheer','peace','quiet','pair','quiet','wave',
  'wave','cheer','peace','quiet','wave','peace','pair','quiet','cheer','wave'];
 const palm=new T.Quaternion(),basis=new T.Matrix4(),axis=new T.Vector3(),normal=new T.Vector3(0,0,-1),binormal=new T.Vector3();
 function photoPose(a,md,q,t){
  const {id,x}=a,kind=photoGestures[id];
  const dir=id===0||id===12||id===17||id===26?1:id===1?-1:Math.sign(x)||1;
  const side=dir>0?'left':'right',u=BI[side+'UpperArm'],l=BI[side+'LowerArm'];
  const lean=id===0?-.14:id===1?.11:(rand(id+18)-.5)*.31;
  rotZ(q,BI.spine,lean*.54);rotZ(q,BI.head,lean*.76);
  rotY(q,BI.head,clamp(-x*.037+(rand(id+20)-.5)*.16,-.2,.2));
  rotX(q,BI.head,a.base*.104-.026);
  if(kind==='quiet'){
   for(const d of [-1,1]){
    const k=d>0?'left':'right',U=BI[k+'UpperArm'],L=BI[k+'LowerArm'];
    aimBone(q,U,md.restDir.subarray(U*3),d*.168,-.986,.28);
    aimBone(q,L,md.restDir.subarray(L*3),-d*.64,-.61,.36);
   }
   return;
  }
  if(kind==='pair'){
   aimBone(q,u,md.restDir.subarray(u*3),dir*.99,.036,-.278);
   aimBone(q,l,md.restDir.subarray(l*3),dir*.84,-.244,.16);
   return;
  }
  const wave=kind==='wave',cheer=kind==='cheer';
  aimBone(q,u,md.restDir.subarray(u*3),dir*(cheer?.41:.58),wave?-.38:-.58,.67);
  aimBone(q,l,md.restDir.subarray(l*3),dir*(wave?.017:-.29),.954,.226);
  const tilt=(wave?.264*Math.sin(t*3.3+id):-.165)*dir;
  axis.set(Math.sin(tilt)*dir,Math.cos(tilt)*dir,0);
  basis.makeBasis(axis,normal,binormal.crossVectors(axis,normal));palm.setFromRotationMatrix(basis);
  setWorldRot(q,BI[side+'Hand'],palm.x,palm.y,palm.z,palm.w);
  for(const [i,f] of ['Index','Middle','Ring','Little'].entries()){
   const k=side+f;
   if(cheer||(!wave&&i>=2)){
    for(const joint of ['Proximal','Intermediate','Distal'])rotZ(q,BI[k+joint],-dir*.927);
   }else rotY(q,BI[k+'Proximal'],dir*(wave?(i-1.5)*.104:i?.244:-.24));
  }
 }
 function render(dt,w,h,top,bottom){
  if(!scene||!w||!h)return;
  clock+=dt;
  const alt=node.world==='photo',end=node.kind==='end';
  const ratio=w/h,space=clamp((bottom-top)/h,.28,.88);
  const center=top+Math.max(0,bottom-top)*.51;
  const ground=node.id==='cups'||(node.id==='red'&&state.line===0),throughGlass=node.id==='seats';
  const lift=node.id==='rise'?.025*Math.min(state.sliders[1],state.sliders[0]===0?1:2):
    node.id==='signal'?.05*state.sliders[0]:0;
  const bob=Math.sin(move*3)*.015+lift;
  cam.fov=54;
  if(alt){
   cam.fov=42;cam.position.set(0,1.52,Math.max(9.6/ratio,4.1/space)+(end?0:(3-state.steps)*.8));
   cam.rotation.set(-.014,0,0);
  }else if(ground){
   // 메모를 읽기 전에는 발치의 조사물에 초점을 맞춘다. 실물의 크기를 키우지 않는다.
   const inspect=node.id==='cups',z=Math.max(1.59,1.48/ratio+.33,.73/space)+Z*.51;
   const y=1.017+bob;
   cam.position.set(.135+X*.43,y,z);
   cam.rotation.set(-Math.atan2(y-(inspect?.206:.173),z-.441)+pitch,yaw,0);
  }else if(throughGlass){
   // 관측경 안의 삼각대 시점. 표식은 조형물이 아닌 실제 객차 창에 붙어 있다.
   const z=Z,dist=z+9.51;
   cam.fov=2*Math.atan(Math.max(4.44/ratio,1.19/space)/dist)*180/Math.PI;
   cam.position.set(4.55+X,4.173+bob,z);
   cam.rotation.set(pitch*.46,yaw*.41,0);
  }else if(node.world==='cabin'&&node.kind!=='look'){
   const sitting=actors[0]?.seat??(node.id==='ride'?0:1);
   cam.position.set(X,1.328-.21*sitting+bob,Math.max(1.48,1.92/ratio,.868/space)+Z*.73);
   cam.rotation.set(-.079+pitch,yaw,0);
  }else if(node.id==='heart'||node.id==='unknown'){
   const z=Math.max(3.019,3.741/ratio,1.983/space)+Z*.57;
   cam.position.set(X-.16,1.148+bob,z);
   cam.rotation.set(-.046+pitch,yaw,0);
  }else if(node.id==='door'){
   cam.position.set(X,1.411+bob,Math.max(2.57,2.375/ratio,1.07/space)+Z*.53);
   cam.rotation.set(-.025+pitch,yaw,0);
  }else if(node.kind==='look'){
   const z=Math.max(2.138,2.63/ratio+.37,.89/space)+Z*.66;
   cam.position.set(X,1.42+bob,z);
   cam.rotation.set(-Math.atan2(.394,z-.37)+pitch,yaw,0);
  }else{
   const ledge=node.world==='hatch',lab=node.kind==='lab',cabin=node.world==='cabin';
   const z=Math.max(cabin?2.55:lab?3.57:ledge?3.06:2.94,(lab?4.18:3.24)/ratio,1.33/space);
   const x=ledge?(node.id==='red'?-.138:.029):node.world==='port'?-.18:node.world==='spring'?.159:0;
   cam.position.set(X+x,(cabin?1.311:1.427)+bob,z+Z);
   cam.rotation.set((ledge&&node.id==='red'?-.016:-.071)+pitch,yaw,0);
  }
  cam.setViewOffset(w,h,0,h*.5-center,w,h);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  view=points.map(p=>{const v=p.clone().project(cam);return [(v.x+1)*w/2,(1-v.y)*h/2]});
  for(const run of moving)run(clock);
  for(const a of actors){
   const {rig,id,pose,x,c}=a,who=node.lines?.[state.line]?.[0];
   const speaking=who&&(who===names[id]?.slice(1)||who===names[id]||who===c.name);
   const t=clock*.86+id*.87,dir=-Math.sign(x),peer=who&&who!=='한겨울'&&!speaking;
   const clue=node.kind==='look'||node.kind==='lab'||(node.id==='red'&&state.line===0);
   const ease=1-Math.exp(-dt*6);
   a.talk+=((speaking?1:0)-a.talk)*ease;
   a.attention+=((peer||clue?1:0)-a.attention)*ease;
   const md=c.model||rig.model;
   if(c.ice){
    if(!a.posed){
     rig.applyClip(chars._clips.idle,id*.281);rig.setExpression('blink',.86);
     rig.flushExpressions();rig.commit();a.posed=true;
    }
    continue;
   }
   if(rig.applyPose&&md?.restDir){
    sampleClip(chars._clips.idle,t,pose);
    const q=pose.q,nod=Math.sin(t*3.8)*.045,gesture=a.talk*(.77+.18*Math.sin(t*4));
    const headTurn=dir*a.attention*(clue?.31:.53)+.053*Math.sin(1.8*t);
    rotY(q,BI.spine,headTurn*.17);rotY(q,BI.chest,headTurn*.18);rotY(q,BI.head,headTurn*.65);
    rotX(q,BI.head,(clue?.22:0)*a.attention+nod*(.36+1.2*a.talk));
    rotZ(q,BI.head,.029*Math.sin(1.6*t)+dir*.041*a.talk);
    rotX(q,BI.spine,.03*a.talk+.058*a.attention);
    if(id===31){
     const searching=['heart','unknown','filter'].includes(node.id);
     rotX(q,BI.head,searching?-.22-.097*Math.sin(t):-.172);
     rotY(q,BI.head,searching?.186:.069*Math.sin(2*t));
    }
    if(alt)photoPose(a,md,q,t);
    if(node.world==='cabin'&&id===1)cabinPose(a,md,q,t,dt);
    if(a.dressing?.visible){
     // 부상 부위를 가슴 앞에 두고, 말할 때는 오른손만 움직인다.
     const U=BI.leftUpperArm,L=BI.leftLowerArm;
     aimBone(q,U,md.restDir.subarray(U*3),.08,-.8,.58);
     aimBone(q,L,md.restDir.subarray(L*3),-.88,.35+.025*Math.sin(2*t),.39);
     aimBone(q,BI.rightUpperArm,md.restDir.subarray(BI.rightUpperArm*3),-.36,-.95,.23+.19*gesture);
     aimBone(q,BI.rightLowerArm,md.restDir.subarray(BI.rightLowerArm*3),.08,-.76+.97*gesture,.65);
    }else if(!alt&&gesture>.01){
     const hand=dir>0?'left':'right',U=BI[hand+'UpperArm'],L=BI[hand+'LowerArm'];
     aimBone(q,U,md.restDir.subarray(U*3),dir*.2,-.91,.42,gesture);
     aimBone(q,L,md.restDir.subarray(L*3),-dir*.28,.24+Math.sin(t*5)*.22,.91,gesture);
    }
    rig.applyPose(pose);
   }else rig.applyClip(chars._clips.idle,t);
   rig.setExpression('aa',a.talk*Math.max(0,Math.sin(clock*12)*.38+.105));
   rig.setExpression('blink',alt?0:Math.max(0,1-Math.abs(((clock+id*.7)%4.7)-2)*12));
   rig.setExpression('joy',alt?.34+.48*rand(id+4):['date','ask','ride','beside','firstnight','game'].includes(node.id)?.45:0);
   rig.setExpression('sorrow',['socks','missing','guest','unknown','staff','sorry'].includes(node.id)?.38:0);
   rig.flushExpressions();rig.commit();
  }
  R.setRenderTarget(null);R.render(scene,cam);return view;
 }
 return {set,render,walk,look,reset,clear,get markers(){return view}};
}
