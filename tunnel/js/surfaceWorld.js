// 2부의 독립 Three 장면. 본편 렌더러와 이미 읽은 학생 리그를 빌리고, 장면의
// 표지·가구·풍경은 묶어서 그린다. 학생의 재질이나 원본 텍스처는 폐기하지 않는다.
import {names} from './surfaceStory.js';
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
   if(a.c.phone)a.c.phone.visible=phone;
   for(const mood of ['aa','blink','joy','sorrow'])rig.setExpression(mood,0);
   rig.flushExpressions();rig.commit();
  }
  actors=[];moving=[];points=[];for(const item of owned)item.dispose();owned=[];scene=null;key='';
 }
 function reset(){X=Z=yaw=pitch=0;move=0}
 function look(x,y){yaw=clamp(yaw+x,-.94,.94);pitch=clamp(pitch+y,-.46,.38)}
 function walk(x,z){if(node?.world==='photo')return;X=clamp(X+x,-1.5,1.5);Z=clamp(Z+z,-.85,1.6);move+=Math.abs(x)+Math.abs(z);}
 function actor(id,x,z,yawAngle){
  const c=chars?._chars?.[id],rig=c?.inst;
  if(!rig?.root||!chars._clips?.idle||!rig.applyClip)return false;
  const o=rig.root;
  actors.push({id,c,rig,parent:o.parent,pos:o.position.clone(),rot:o.quaternion.clone(),size:o.scale.clone(),visible:o.visible,phone:c.phone?.visible});
  scene.add(o);o.visible=true;o.scale.setScalar(c.mscale||1);o.position.set(x,0,z);o.rotation.set(0,yawAngle,0);
  if(c.phone)c.phone.visible=false;
  rig.applyClip(chars._clips.idle,id*.12);rig.commit();
  return true;
 }
 function build(n,s){
  const w=n.world,photo=w==='photo',early=w==='spring'||photo;
  const inside=['lodge','socks','soup','subway','relay','cabin','mirror'].includes(w),plants=['glass','soup'].includes(w);
  const home=w==='lodge'||w==='socks',station=w==='subway'||w==='relay',lab=w==='dome'||w==='mirror'||w==='east';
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
  function board(x,y,z,a,b,text,col='#12363e'){
   const tex=texture(768,144,g=>{g.fillStyle=col;g.fillRect(0,0,768,144);g.strokeStyle='#d8dfc9';g.lineWidth=4;g.strokeRect(6,6,756,132);g.fillStyle='#ffedc8';g.textAlign='center';g.textBaseline='middle';g.font='700 67px "Malgun Gothic",sans-serif';g.fillText(text,384,75,710);});
   plane(x,y,z,a,b,tex,false);
  }
  const sky=texture(1536,768,(g,a,b)=>{
   const grad=g.createLinearGradient(0,0,0,b);palette.forEach((v,i)=>grad.addColorStop([.05,.54,.78][i],v));g.fillStyle=grad;g.fillRect(0,0,a,b);
   for(let i=0;i<510;i++){g.fillStyle='rgba(255,254,211,'+(rand(i)*.66)+')';g.fillRect(rand(i+4)*a,rand(i+776)*b*.65,rand(i+78)*2,2);}
   if(!early)for(let j=0;j<3;j++){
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
   const p=plane(w==='hatch'?11:-15,13,-48,19,19,moontex);p.material.fog=false;p.rotation.z=.28;
  }
  const snow=0xd9e4ed,metal=0x324353,wood=0x815443,red=0xbf432e,gold=0xffc166,mint=0x81ede3;
  for(let i=0;i<19;i++){
   const x=i*5-45,h=6+rand(i+8)*12;
   draw('p',x,h/2-3,-42-rand(i+43)*7,16,h,17,0x394c66);
   draw('p',x,h*.84-3,-42-rand(i+43)*7,6,h*.34,6,snow);
  }
  box(0,-.17,-4,110,.3,95,w==='port'?0x3c7183:early?0x7c9c78:snow);
  if(w!=='port'){
   for(let i=0;i<43;i++){
    const x=rand(i+811)*46-23,z=-13-rand(i+804)*20,h=1.6+rand(i+766)*5;
    if(w==='hatch'&&i<22){
     box(x,h*.4,z,2.1,h*1.5,2,0x28364b);
     for(let j=0;j<6;j++)if(rand(i+j)>.5)glow(x-.65+j%3*.45,h*.6+.53*(j%2),z+1.01,.19,.27,.02,gold);
    }else{
     tube(x,h*.2,z,.16,h*.45,.16,wood);
     for(let k=0;k<3;k++)draw('p',x,h*(.41+k*.21),z,h*(.5-k*.1),h*.5,h*(.48-k*.1),k%2?0x396157:0x254d48);
     if(!early)draw('p',x,h*.96,z,h*.19,h*.31,h*.19,snow);
    }
   }
  }
  function train(z,raised,carColor){
   box(0,raised-.24,z,48,.4,3.8,metal);
   for(let k=-2;k<=2;k++){
    const x=k*8.2;
    box(x,raised+1.5,z,7.97,2.6,2.7,carColor);
    box(x,raised+2.79,z,8, .24,2.74,snow);
    box(x,raised+.58,z,8,.19,2.74,red);
    for(let i=-3;i<4;i++){
     const X=x+i*1.04;
     if(i===0){box(X,raised+1.31,z+1.38,.88,2.24,.1,metal);glow(X,raised+1.86,z+1.45,.71,.72,.03,0x93c1cd);}
     else{box(X,raised+1.85,z+1.36,.89,.86,.06,0x172c43);glow(X-.21,raised+2.22,z+1.4,.3,.042,.03,gold);}
    }
    if(raised>1)box(x,raised*.43,z,1.1,raised,2.6,0x525f6a);
   }
  }
  if(w==='viaduct'||w==='hatch')train(-11,w==='hatch'?1.4:2.3,0xa5bac2);
  if(w==='viaduct'){board(-2.3,4.18,-9.56,1,.28,'2 - 1');board(2.3,4.18,-9.56,1,.28,'2 - 2');}
  if(w==='photo')train(-5,0,0xb1cace);
  if(station)train(-8,0,0x6d979a);
  if(home||inside||plants||lab||w==='port'){
   const floor=home?0x905f43:w==='port'?0x805c48:0x485661;
   for(let i=-9;i<=10;i++)box(0,-.045,i*.74,14,.08,.725,floor+(i%2)*0x080607);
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
   if(home||w==='soup'){
    for(const x of [-3.6,3.6]){box(x,1.24,-3.8,1.57,2.45,.76,0x56392b);
     for(let h=0;h<4;h++){box(x,.41+h*.5,-3.38,1.6,.05,.23,0xc99962);for(let i=0;i<5;i++)tube(x-.55+i*.28,.61+h*.5,-3.37,.2,.31,.2,[0xb78151,0xcfaa74,0x689995][(i+h)%3]);}}
   }
   if(station){
    for(const x of [-3.5,3.5])for(let i=0;i<3;i++){box(x,1.7,1.3-2.4*i,.41,3.5,.4,0x62717a);glow(x,1.23,1.51-2.4*i,.4,.13,.02,gold);}
    for(let i=0;i<9;i++)box(0,.01,-4.72+i*.58,.075,.02,.4,gold);
   }
  }
  if(plants){
   for(let i=0;i<7;i++){const z=-6+i*1.4;for(const dir of [-1,1])box(dir*2.9,4.28,z,6.1,.11,.15,metal,-dir*.31);}
   for(const x of [-4.5,-2.75,2.75,4.5])for(let i=0;i<7;i++){
    const z=-4.3+i*.93;box(x,.46,z,.96,.8,.89,0x92593d);
    for(let j=-2;j<=2;j++)orb(x+j*.1,1.06+.13*rand(i+j),z,.28,.8,.21,j%2?0x618e50:0x88b66a,-j*.46);
    orb(x+.12,1.1,z+.2,.18,.17,.18,0xc93c1f);
   }
  }
  if(w==='port'){
   for(let i=-11;i<=11;i++)glow(i*2,.024,-7-rand(i)*15,1.68,.012,.058,i%3?0x668997:gold);
   tube(-4.3,2.5,-9,1.6,6.1,1.6,0xe0dfd4);
   for(const y of [1,3.8,5.6])tube(-4.3,y,-9,1.68,.7,1.68,red);
   for(const x of [-4.3,-3.9])glow(x,6.26,-8.3,.35,.74,.21,gold);
   draw('p',-4.3,7,-9,2.4,.98,2.4,red);
   for(const x of [-2,1.7,6.7]){tube(x,1.87,-10,.09,5,.09,metal);box(x,.47,-10,2,.76,1.28,0x6f4036);}
   for(let i=-3;i<=3;i++)tube(i*1.9,.5,-4,.19,1.11,.19,0x5d4337);
   box(0,.91,-4,13,.13,.13,wood);
  }
  if(w==='cabin'){
   for(let i=1;i<=2;i++)draw('r',2,3.3,-11,8.4*i/2,8.4*i/2,3,0xe28252);
   for(let i=0;i<12;i++){const t=i*PI/6;box(2,3.3,-11,.07,7.94,.1,0xe4ac73,t);
    box(2+4*Math.sin(t),3+4*Math.cos(t),-11,.92,1,.83,i%2?0x734051:0x2c7789);}
   box(0,.44,-1.53,5,.71,1.2,0xb35c47);box(0,.96,-2,5,.9,.26,0xd37b51);
   for(const x of [-2.35,2.35])box(x,1.68,-2,.22,3.31,.36,red);
   box(0,3.15,-2,5,.19,.25,red);
  }
  if(lab){
   for(const x of [-5.1,5.1]){tube(x,1.25,-6,3.5,2.5,3.5,0x718897);orb(x,2.52,-6,3.54,3.39,3.54,0x9caeb9);
    box(x,3.25,-5,.34,1.57,1,metal,.31);glow(x,1.9,-4.22,1.3,.11,.02,mint);}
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
   box(0,2.15,-5,6.4,2.4,.17,0x183d36);
  }
  if(labels[w])board(0,inside?2.55:lab?2.98:1.88,inside?-4.8:w==='hatch'?-2.1:w==='spring'?-4.84:-3.3,2.42,.46,labels[w]);
  function person(x,z,k,scale=1,ice=false,base=0){
   const coat=ice?0x91c1cb:[0x447b91,0x374351,0xcd9e6e,0xdeb457,0x4d6e6d,0xa65942,0x635772][k%7];
   const hair=ice?0xb3d3db:[0x2f2834,0x18192b,0x593d30,0xac6632,0x4c3838][k%5];
   const skin=ice?0xaddeea:0xf1bf99;
   const B=(dx,y,dz,a,b,d,c,r=0)=>box(x+dx*scale,y*scale+base,z+dz*scale,a*scale,b*scale,d*scale,c,r);
   const O=(dx,y,dz,a,b,d,c)=>orb(x+dx*scale,y*scale+base,z+dz*scale,a*scale,b*scale,d*scale,c);
   for(const side of [-1,1]){
    B(.115*side,.365,0,.175,.71,.19,ice?coat:0x30313d);
    B(.126*side,.066,.058,.201,.128,.32,k===0?red:hair);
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
   person(-.32,-2.48,0,.97,true);person(.34,-2.62,5,1,true);
   orb(.19,.09,-2.54,.23,.18,.39,red);
   box(-.34,.08,-2.05,.3,.12,.14,0xf6eed8);
   box(-.35,.14,-2.05,.14,.14,.14,0xf6eed8);
  }
  if(w==='hatch'){
   tube(0,.31,-.37,1.23,.56,1.23,0x28343c);
   draw('r',0,.61,-.37,1.34,1.34,1.19,metal,0,0,Math.PI/2);
   orb(.4,.75,-.24,.43,.22,.27,red);box(.29,.82,-.24,.18,.2,.2,red);
   for(let i=-1;i<=1;i++)box(-.22,.72,-.46+i*.19,.22,.23,.15,0x9f764f);
  }
  if(w==='soup'&&n.kind!=='look'){
   box(0,.78,.67,3.3,.09,1.11,wood);
   for(const x of [-1.32,1.32])box(x,.38,.71,.08,.72,.91,metal);
   for(const x of [-.74,.65]){
    tube(x,.85,.56,.59,.03,.59,0xf9eacb);tube(x,.93,.56,.41,.14,.41,0xbfcaba);
    tube(x,1.008,.56,.357,.013,.357,0xc34924);
    for(let i=-1;i<=1;i++)orb(x+i*.072,1.02,.57-i*.016,.054,.023,.093,0xf1b864);
    box(x+.29,.89,.58,.029,.019,.36,snow);
   }
   tube(0,.96,.54,.19,.27,.19,0x476f78);
   for(let j=-1;j<=1;j++)orb(.076*j,1.21,.54,.086,.33,.124,0x648d57,-.43*j);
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
  if(w==='subway'&&['filter','heart','unknown'].includes(n.id))person(0,-2.4,1,1,true);
  if(photo){
   const last=n.kind==='end';
   for(let i=0;i<30;i++){
    const row=Math.floor(i/10),col=(i%10),k=i===4?0:i===0?4:i;
    if(k===0&&!last)continue;
    const base=row*.42,x=(col-4.5)*.665+(row%2)*.26,z=-row*.77;
    person(x,z,k,.89+rand(k+33)*.092,s.memory.fifth==='child'&&k===2,base);
   }
   for(let i=1;i<3;i++)box(0,.21*i,-i*.77,7.6,.42*i,.74,wood);
  }else{
   n.faces.forEach((id,i)=>{
    const side=i===0?-1:1, x=(n.faces.length===1?-.55:side*(n.kind==='look'?1.58:n.kind==='lab'?1.6:.81));
    const z=n.kind==='look'?-.82:n.kind==='lab'?-.42:.04;
    if(id>=30||!actor(id,x,z,-.23*Math.sign(x)))person(x,z,id,id===31?.71:.974);
    tube(x,.012,z,.76,.015,.48,inside?0x2b282d:0x8697ac);
   });
  }
  if(n.kind==='look'){
   box(0,.76,.4,3.42,.09,.84,home||plants?wood:metal);
   for(const x of [-1.43,1.43])box(x,.38,.4,.12,.8,.73,metal);
   n.items.forEach(([text],i)=>{
    const x=(i-1)*1.09;
    const z=.37;
    if(/운동화|신발/.test(text)){
     orb(x,.9,z,.54,.195,.265,red);box(x-.15,.99,z,.22,.18,.24,red);box(x,.831,z,.55,.045,.244,snow);
     for(let j=-1;j<=1;j++)box(x+j*.06,.977,z,.03,.029,.177,snow);
    }else if(/종이컵|식량|음식/.test(text)){
     tube(x,.96,z,.234,.295,.234,0xe1d4c3);tube(x,1.11,z,.196,.006,.196,0x3f92b9);tube(x,.98,z,.238,.027,.238,red);
    }else if(/명찰|기록|명단|장부|궤도|일지|사람|승차권/.test(text)){
     box(x,.906,z,.45,.208,.34,0x244458);box(x,1.02,z,.449,.028,.34,0xfff0c7);
     for(let j=0;j<4;j++)box(x,1.036,z-.1+j*.05,.29,.005,.009,metal);
     box(x-.146,.95,z+.173,.066,.094,.018,red);
    }else{
     box(x,.966,z,.46,.324,.134,0x1b2b35);glow(x,.99,z+.072,.39,.19,.01,0x317e87);
     for(let i=0;i<8;i++)glow(x+i*.04-.136,1,z+.081,.018,.021+rand(i+x)*.144,.01,mint);
    }
    points.push(new T.Vector3(x,1.232,z));
   });
  }
  if(!inside&&!photo){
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
  const next=[n.world,n.faces.join(','),n.kind==='look'?n.id:'',n.world==='subway'&&['filter','heart','unknown'].includes(n.id),n.world==='photo'||n.world==='glass'?n.kind:''].join(':');
  if(key!==next){clear();build(n,s);key=next;}
 }
 function render(dt,w,h,top,bottom){
  if(!scene||!w||!h)return;
  clock+=dt;
  const alt=node.world==='photo',end=node.kind==='end';
  const ratio=w/h,space=clamp((bottom-top)/h,.28,.88);
  const center=top+Math.max(0,bottom-top)*.51;
  const z=alt?Math.max(8.8/ratio,4.1/space)+(end?0:(3-state.steps)*.8):Math.max(3.28,4.25/ratio,1.38/space);
  cam.fov=alt?42:54;
  const lift=node.id==='rise'?.025*Math.min(state.sliders[1],state.sliders[0]===0?1:2):
    node.id==='signal'?.05*state.sliders[0]:0;
  cam.position.set(alt?0:X,alt?1.52:1.48+Math.sin(move*3)*.015+lift,z+Z);
  cam.rotation.set(alt?-.014:-.056+pitch,alt?0:yaw,0);
  cam.setViewOffset(w,h,0,h*.5-center,w,h);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  view=points.map(p=>{const v=p.clone().project(cam);return [(v.x+1)*w/2,(1-v.y)*h/2]});
  for(const run of moving)run(clock);
  for(const a of actors){
   const {rig,id}=a,who=node.lines?.[state.line]?.[0];
   rig.applyClip(chars._clips.idle,clock*.86+id*.87);
   rig.setExpression('aa',who&&who===names[id]?.slice(1)?Math.max(0,Math.sin(clock*11))*.45:0);
   rig.setExpression('blink',Math.max(0,1-Math.abs(((clock+id*.7)%4.7)-2)*12));
   rig.setExpression('joy',['date','ask','ride','beside','firstnight','game'].includes(node.id)?.45:0);
   rig.setExpression('sorrow',['socks','missing','guest','unknown','staff','sorry'].includes(node.id)?.38:0);
   rig.flushExpressions();rig.commit();
  }
  R.setRenderTarget(null);R.render(scene,cam);return view;
 }
 return {set,render,walk,look,reset,clear,get markers(){return view}};
}
