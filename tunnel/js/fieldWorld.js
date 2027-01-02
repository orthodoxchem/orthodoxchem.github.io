// 지상 14일. 한 칸의 중심이 정수 좌표이며 북쪽은 -Z이다.
// 재질과 지형은 이 장면이 소유하고 학생의 리그는 현장에 있는 동안만 빌린다.
import {newPose, sampleClip, poseMix,BI,rotZ,rotY,rotX,aimBone} from './charanim.js';
import {floorFor} from './fieldFloor.js';
import {installFountain} from './fountainWorld.js';
import {modelStand} from './modelWheel.js';
import {arrivalStage} from './fieldArrival.js';
import {padWalk} from './mirrorRescue.js';
import {fishPlayer,packPlayer,playerSleeve,trayPaper} from './floorEarbuds.js';

const PI=Math.PI, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lerp=(a,b,f)=>a+(b-a)*f;
// 원경, 햇빛, 지면, 구조물, 포인트, 날씨
const colors=[
  [0xf3c39e,0xffd59a,0xc9bd96,0x5e6658,0xdf642d,'dust'],
  [0x8098b2,0xffcf8d,0xb59071,0x635145,0xf49645,'mist'],
  [0xaabed3,0xf1fcff,0xadb6b8,0x43526a,0xf3ad44,'rain'],
  [0xffccb0,0xffd8a5,0xc6b6a6,0x5b5362,0xe4614f,'dust'],
  [0xbcdfce,0xffefa7,0xb3c6a1,0x376653,0xeabc4c,'leaf'],
  [0x92b8bf,0xdffbff,0xa9bbba,0x426272,0xf5bd4d,'mist'],
  [0xefab8e,0xffc383,0xb39d8a,0x434d62,0xdb5f44,'rain'],
  [0x9bcbd8,0xffedca,0xcbc2ab,0x405770,0xf9673c,'spray'],
  [0x364960,0x9ad2ff,0x899aa5,0x394357,0xf3bd47,'mist'],
  [0xc2d4da,0xffeacc,0xc5cec8,0x566779,0xe1444c,'rain'],
  [0x656c90,0xffbf93,0x948c9a,0x3b4254,0xf36b49,'rain'],
  [0x697e84,0xffcc82,0xa69c8e,0x444951,0xf5a83e,'dust'],
  [0xfbd3a2,0xffc787,0xc1af8e,0x555f67,0xd06a43,'leaf'],
  [0xbfdce8,0xffedc7,0xd0bf9e,0x445568,0x168a9b,'dust']
];
const pins={
  A:[0xffb42e,'장치'], B:[0xffb42e,'장치'], C:[0x67dcff,'무전기'], P:[0x87e8a4,'물자'],
  F:[0xff9679,'구조'], '>':[0x61f6d1,'출구']
};
const palette={steel:0x3c5061,white:0xf7efd8,black:0x1b3042,wood:0x935c40,red:0xd84437,amber:0xf7b843};

export function createFieldWorld(engine,chars){
  const T=engine.THREE,R=engine.renderer;
  const {steel,white,black,wood,red,amber}=palette;
  let map,scene,over,first,day,site,w,h,cx,cz,sky,sun,floor,stone,accent,weather;
  let shapes,mats,terrain,ocean,flakes,ring,arrow,hero,ally,ceiling,drone,elapsed=0,layout='';
  let saved=[],owned=[],markers=[],waves=[],drift=[];
  let opening=null,flashes=[],built=new Set(),reunion=null;
  let px=0,pz=0,py=0,yaw=0,pace=0,weight=0,previous,water=0,level=[],repairs={},arrived=false;
  const dummy=new T.Object3D(),up=new T.Vector3(0,1,0),v=new T.Vector3(),size=new T.Vector2();
  const keep=o=>(owned.push(o),o);
  const rand=i=>{const a=Math.sin(i*45.871+(map.seed||0)*.019)*7771.91;return a-Math.floor(a);};
  const shade=(color,scale)=>new T.Color(color).multiplyScalar(scale);
  const at=(x,z)=>repairs[x+','+z] ? .15 : ((level[z*w+x]??.5)-.5)*.32;
  let platform,actorState,prop,propAction,kit,fountain,station;
  const friends=new Map();
  let actionGrip=null;
  const walkAt=(x,z)=>{
    const job=actorState?.floor||actorState?.solvedFloor;
    const height=(job||map.skid)&&platform?.height?.(x,z,map,actorState,job?.q);
    if(Number.isFinite(height))return height;
    const how=repairs[x+','+z];
    return at(x,z)+(how?(how==='trace'?.023:how==='board'?.102:.076):0);
  };
  function clear(){
    actorState=platform=prop=propAction=kit=null;
    friends.clear();actionGrip=null;
    for(const a of saved){
      const {node,c,inst}=a;
      node.removeFromParent();a.parent?.add(node);
      node.position.copy(a.pos);node.quaternion.copy(a.rot);node.scale.copy(a.scale);node.visible=a.visible;
      if(a.hips)inst.hipsOffset.copy(a.hips);
      if(c.phone)c.phone.visible=a.phone;
      if(a.bones)inst.bones.forEach((b,i)=>{const old=a.bones[i];if(b&&old){b.position.copy(old[0]);b.quaternion.copy(old[1]);b.updateMatrix();}});
      inst.commit();
    }
    terrain?.dispose();
    for(const o of owned)o.dispose();
    saved=[];owned=[];markers=[];waves=[];drift=[];opening=null;flashes=[];built.clear();reunion=null;fountain=station=null;
    scene=map=terrain=ocean=first=over=hero=ally=flakes=shapes=mats=ceiling=ring=arrow=drone=previous=null;
    layout='';elapsed=pace=weight=water=0;arrived=false;level=[];repairs={};
  }

  // 같은 형태·재질인 물건들은 한 번만 그린다. 바뀐 발판만 따로 교체할 수 있다.
  function batch(parent=scene){
    const bins={},meshes=[];
    function push(shape,mat,color){
      const key=shape+mat;
      dummy.updateMatrix();
      (bins[key]??={shape,mat,data:[]}).data.push([dummy.matrix.clone(),new T.Color(color)]);
    }
    function part(shape,x,y,z,dx,dy,dz,col,rz=0,ry=0,rx=0,mat='solid'){
      dummy.position.set(x,y,z);dummy.scale.set(dx,dy,dz);dummy.rotation.set(rx,ry,rz);
      push(shape,mat,col);
    }
    function rod(x,y,z,X,Y,Z,r,col,mat='solid'){
      v.set(X-x,Y-y,Z-z);const len=v.length();if(len<.001)return;
      dummy.position.set((x+X)*.5,(y+Y)*.5,(z+Z)*.5);dummy.scale.set(r,len,r);
      dummy.quaternion.setFromUnitVectors(up,v.normalize());push('tube',mat,col);
    }
    function finish(){
      for(const {shape,mat,data} of Object.values(bins)){
        const m=new T.InstancedMesh(shapes[shape],mats[mat],data.length);
        data.forEach(([a,c],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,c);});
        parent.add(m);meshes.push(m);
      }
      return {dispose(){for(const m of meshes){m.removeFromParent();m.dispose();}}};
    }
    return {part,box:(...a)=>part('box',...a),rock:(...a)=>part('rock',...a),
      tube:(...a)=>part('tube',...a),cone:(...a)=>part('cone',...a),rod,
      light:(x,y,z,a,b,d,c,rz=0,ry=0,rx=0)=>part('box',x,y,z,a,b,d,c,rz,ry,rx,'lit'),
      shadow:(x,y,z,a,b,ry=0)=>part('disk',x,y,z,a,b,1,0x132238,0,ry,-PI/2,'shadow'),finish};
  }
  function canvas(W,H,draw){
    const el=document.createElement('canvas');el.width=W;el.height=H;
    draw(el.getContext('2d'),W,H);
    const tex=keep(new T.CanvasTexture(el));tex.colorSpace=T.SRGBColorSpace;return tex;
  }
  function badge(label,col,active=false){
    const L=Array.from(label).length,W=Math.max(180,76+Math.min(8,L)*54);
    const map=canvas(W,114,(c,w,h)=>{
      c.beginPath();c.moveTo(w/2-13,82);c.lineTo(w/2,109);c.lineTo(w/2+13,82);
      c.fillStyle=new T.Color(col).getStyle();c.fill();
      c.beginPath();c.roundRect(5,5,w-10,80,23);
      c.fillStyle=active?'#fff4cd':'#102636';c.fill();
      c.lineWidth=active?7:5;c.strokeStyle=active?'#fb9e2b':new T.Color(col).getStyle();c.stroke();
      c.fillStyle=active?'#202d3b':'#ffffff';c.font='bold 51px "Malgun Gothic",sans-serif';
      c.textAlign='center';c.textBaseline='middle';c.fillText(label,w/2,47,w-36);
    });
    const sprite=new T.Sprite(keep(new T.SpriteMaterial({map,depthWrite:false,depthTest:false,toneMapped:false,fog:false})));
    sprite.userData.aspect=W/114;sprite.center.set(.5,0);sprite.renderOrder=active?13:11;
    scene.add(sprite);return sprite;
  }
  function sign(label,x,y,z,width,ry=0,bg='#143e51'){
    const tex=canvas(512,104,(c,w,h)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle='#bfded6';c.lineWidth=3;c.strokeRect(8,8,w-16,h-16);
      c.fillStyle='#fff8dc';c.font='bold 56px "Malgun Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.fillText(label,w*.5,h*.52,w-36);
    });
    const obj=new T.Mesh(shapes.panel,keep(new T.MeshBasicMaterial({map:tex,toneMapped:false})));
    obj.scale.set(width,width*.203,1);obj.position.set(x,y,z);obj.rotation.set(-.26,ry,0,'YXZ');scene.add(obj);
  }
  // 9-2. 유리 앞의 두 낙수와 실제 물받이에서 고른 한쪽 배수로를 같은 축으로 본다.
  function installBoard(){
    const [x,z]=map.marks.A,[bx,bz]=map.marks.B;
    const group=new T.Group();scene.add(group);group.position.set(x,0,z-1.54);
    const b=batch(group),blue=0x50cbfa;
    b.box(0,1.59,0,4.62,1.31,.18,black,0,0,-.34);
    const print=view=>canvas(1152,300,(p,W,H)=>{
      p.textAlign='center';p.textBaseline='middle';p.font='bold 87px "Malgun Gothic",sans-serif';
      p.fillStyle='#064455';p.fillRect(0,0,W,H);
      p.fillStyle='#fff4c7';p.fillText('병원행 ↗',975,150,311);
      p.fillStyle='#ecfffd';p.fillRect(0,0,795,H);
      if(view==='filmKept'){
        // 도윤이 흰 면 위쪽에 굵은 펜으로 남긴 ‘병원 ↗’. 작은 화면에서도 같은 획으로 보인다.
        p.strokeStyle='#15488c';p.lineCap=p.lineJoin='round';p.lineWidth=16;
        const pen=(x,y,...points)=>{
          p.beginPath();p.moveTo(x,y);
          for(let i=0;i<points.length;i+=2)p.lineTo(points[i],points[i+1]);
          p.stroke();
        };
        const loop=(x,y,w,h)=>{p.beginPath();p.ellipse(x,y,w,h,-.11,0,2*PI);p.stroke();};
        pen(111,36,114,121,191,118,194,33);pen(114,78,191,74);
        pen(226,52,272,49);pen(227,98,273,95);pen(273,26,271,130);loop(211,190,56,39);
        loop(391,59,44,32);pen(323,115,455,109);pen(391,113,390,157);
        pen(436,146,492,142);pen(493,24,491,166);pen(350,175,353,224,499,218);
        pen(556,181,640,98,692,44);pen(588,48,697,40,693,139);
      }else if(view){
        const top=view==='filmLeft';
        p.fillStyle='#122735';p.fillRect(0,0,795,top?161:H);
        p.fillStyle='#fbfffe';p.fillText('상층 보행 통로',288,86,532);
        p.fillStyle='#8fffd6';p.fillText('개방',671,86,168);
        if(top){
          p.fillStyle='#e0c587';p.fillRect(8,135,59,42);p.fillRect(722,134,59,42);
        }else{
          p.fillStyle='#ebae51';p.fillRect(26,157,743,5);
          p.font='bold 68px "Malgun Gothic",sans-serif';p.fillText('승강장 ↓ 운행 중지',395,229,720);
        }
      }
    });
    const blank=print(),left=print('filmLeft'),kept=print('filmKept'),read=print('both');
    const panel=new T.Mesh(shapes.panel,keep(new T.MeshBasicMaterial({map:blank,toneMapped:false})));
    panel.name='역 전광판';panel.position.set(0,1.627,.103);panel.rotation.x=-.34;panel.scale.set(4.46,1.16,1);group.add(panel);
    b.box(0,3.47,.21,5.77,.11,.27,steel);
    for(const d of [-1,1])b.rod(d*2.12,2.02,-.23,d*2.12,3.47,.22,.113,steel);
    b.rod(0,3.71,.58,0,6.43,.58,.092,blue,'lit');
    for(const d of [-1,1]){
      b.box(d*2.12,1.22,-.23,.13,2.47,.13,steel);
      b.rod(0,3.71,.36,d*2.68,3.16,.36,.155,black);
      b.rod(0,3.71,.64,d*2.68,3.16,.64,.087,steel);
      b.box(d*.64,3.47,.64,.34,.13,.26,amber);
      b.box(d*2.68,.699,.56,.62,.13,.6,black);
      for(let i=-2;i<=2;i++)b.box(d*2.68+i*.115,.775,.56,.048,.025,.56,steel);
    }
    keep(b.finish());
    // B는 바닥에서 조작하는 작은 분기 손잡이. 선택한 쪽에만 물빛이 남는다.
    const pivot=new T.Group();scene.add(pivot);pivot.position.set(bx,0,bz);
    const valve=batch(pivot);
    valve.box(0,.27,-.389,.94,.47,.16,steel);
    for(const d of [-1,1])valve.rod(0,.73,-.38,d*.397,.48,-.38,.134,black);
    valve.rod(0,.53,-.41,0,.53,-.218,.129,amber);
    keep(valve.finish());
    const lever=new T.Mesh(shapes.box,keep(new T.MeshBasicMaterial({color:amber})));
    lever.name="분기 손잡이";lever.scale.set(.093,.42,.112);pivot.add(lever);
    // 한 번 만든 흐름만 전환한다. 천장에서 와서 중앙 홈을 거쳐 판 앞으로, 또는 바깥으로 떨어진다.
    const streams=[];
    for(const side of [0,-1,1]){
      const node=new T.Group();group.add(node);
      const rim=new T.Group();pivot.add(rim);streams.push({side,node,rim});
      const flow=batch(node),lit=batch(rim);
      for(const d of side?[side]:[-1,1]){
        const X=d*(side?2.68:.64),Y=3.74-Math.abs(X)*.205,Z=side?.56:.78;
        flow.rod(0,3.74,.54,X,Y,Z,side?.126:.089,blue,'lit');
        lit.rod(0,.751,-.297,d*.397,.501,-.297,.047,blue,'lit');
        for(let j=-1;j<=1;j++)flow.part('box',X+j*.097,(Y+.79)/2,Z,.108,Y-.79,.091,j?blue:0xa5efff,0,0,0,'glass');
        flow.light(X,.801,Z,.34,.034,.122,blue);
      }
      keep(flow.finish());keep(lit.finish());
    }
    const drops=keep(new T.InstancedMesh(shapes.box,mats.lit,35));drops.frustumCulled=false;group.add(drops);
    for(let j=0;j<drops.count;j++)drops.setColorAt(j,new T.Color(j%4?0xdffaff:blue));
    // 리안의 손에서 건네받은 필름은 판독 전까지 겨울 손에 남는다.
    const film=new T.Group(),f=batch(film);film.name='줍고 건넨 편광 필름';scene.add(film);
    f.part('box',0,.096,0,.245,.192,.014,0x144d73,0,0,0,'glass');
    for(const d of [-1,1]){
      f.box(d*.124,.096,0,.016,.21,.019,black);
      f.light(0,.096+d*.096,0,.257,.011,.019,0x8fdcf7);
    }
    f.box(0,0,0,.072,.048,.034,amber);keep(f.finish());
    const end=new T.Vector3();
    return (s,cam)=>{
      const done=s.visited.includes('A'),mine=s.visited.includes('F');
      const side=s.channel==='left'?-1:s.channel==='right'?1:0;
      const fact=s.evidence?.fact;
      panel.material.map=!done?blank:fact==='filmLeft'?left:fact==='filmKept'?kept:read;
      for(const line of streams)line.node.visible=line.rim.visible=line.side===side;
      pivot.rotation.y=cam===first&&s.x===bx&&s.z===bz?-(s.entry??s.dir)*PI/2:0;
      lever.rotation.z=-side*.87;lever.position.set(side*.131,.53+(side?.107:.174),-.171);
      for(let j=0;j<drops.count;j++){
        const t=(elapsed*(j<8?.76:1.4)+j*.347)%1;
        const X=(side||((j%2)*2-1))*(side?2.68:.64),Y=3.74-Math.abs(X)*.205;
        if(j<8)dummy.position.set(0,6.39-t*2.61,.652);
        else dummy.position.set(X+.098*((j%3)-1),Y-(Y-.83)*t,side?.642:.857);
        dummy.rotation.set(0,0,0);dummy.scale.set(.037,.062+.055*(j%3),.029);
        dummy.updateMatrix();drops.setMatrixAt(j,dummy.matrix);
      }
      drops.instanceMatrix.needsUpdate=true;
      film.visible=!done;
      if(done)return;
      const owner=mine?hero:ally,hand=owner.inst?.bones?.[BI.rightHand];
      if(mine&&cam===first){
        const r=.19*Math.tan(cam.fov*PI/360);
        film.position.set(.59*r*cam.aspect,-.487*r,-.19).applyMatrix4(cam.matrixWorld);
        film.quaternion.copy(cam.quaternion);film.rotateZ(-.23);film.scale.setScalar(r*Math.min(1.05,1.55*cam.aspect));
      }else{
        if(hand)hand.getWorldPosition(film.position);
        else owner.node.localToWorld(film.position.set(-.261,.34,.055));
        film.quaternion.copy(owner.node.quaternion);film.position.add(end.set(0,.012,.034).applyQuaternion(film.quaternion));
        film.rotateX(-.36);film.scale.setScalar(1);
      }
    };
  }
  function pine(b,x,y,z,k,t){
    b.shadow(x+.14*k,y+.01,z+.11*k,1.64*k,.73*k,-.23);
    b.tube(x,y+.48*k,z,.13*k,k,.13*k,wood);
    const tint=[0x285856,0x3a7665,0x385e59,0x526e50][t%4];
    for(let j=0;j<3;j++){
      const a=(1.27-.25*j)*k;
      b.cone(x,y+(.99+j*.44)*k,z,a,1.3*k,a,shade(tint,.83+j*.22),0,t*.73);
    }
  }
  function scenery(){
    const b=batch(),clockwise=day===9;
    scene.background=new T.Color(sky);
    scene.fog=new T.FogExp2(sky,.009);
    // 1인칭 원경. 낮은 산맥의 명암과 구름을 서로 다른 거리로 겹친다.
    b.box(cx,-1.42,cz,96,.2,96,day===9?black:0x445f64);
    if(!clockwise){
      for(let i=0;i<50;i++){
        const a=2*PI*i/50,r=25+12*rand(i),x=cx+r*Math.sin(a),z=cz+r*Math.cos(a);
        const city=[4,6,7,10,14].includes(day);
        if(city&&i%3){
          const t=3+rand(i+4)*7;
          b.box(x,t/2-1,z,3.6,t,4.1,shade(0x55697b,.68+rand(i+12)*.7));
          b.box(x,t-1,z,2,.6,1.2,steel);
        }else if(day!==8||i%3===0){
          const k=day===8?2:4+rand(i+34)*9;
          b.rock(x,-1,z,17,k*1.8,13,shade(0x516c73,.78+rand(i+3)*.56),0,a);
        }
        if(i%5===0)b.rock(x,9+rand(i+12)*5,z,14,1.6,6,shade(sky,1.3),0,a);
      }
      b.part('disk',cx+11,9.4,-29,6.8,6.8,1,0xffedb6,0,-.34,0,'lit');
    }else{
      ceiling=new T.Group();scene.add(ceiling);
      const roof=batch(ceiling);
      roof.box(cx,6.8,cz,47,.22,38,steel);
      for(let j=-4;j<=4;j++){
        roof.box(cx,6.51,cz+j*4,40,.48,.33,black);
        roof.light(cx,6.23,cz+j*4,9,.07,.14,0xd5f9ff);
      }
      keep(roof.finish());
    }
    ocean=new T.Group();scene.add(ocean);
    const bath=batch(ocean);
    bath.box(cx,-.2,cz,77,.39,76,day===9?0x264e63:0x337c8f);
    for(let i=0;i<270;i++){
      const x=cx+(rand(i+541)-.5)*37,z=cz+(rand(i+11)-.5)*30;
      bath.box(x,0,z,.18+rand(i+101)*1.2,.014,.034,shade(0x84d0d5,.68+rand(i)*.38));
    }
    keep(bath.finish());
    b.box(cx,-.89,cz,w+.53,1.04,h+.53,shade(stone,.69));
    b.box(cx,-.34,cz,w+.21,.14,h+.21,stone);
    // 길 가장자리. 물속에서 기둥·가로등이 솟아 보이지 않도록 플랫폼과 침식된 둑을 연결한다.
    if([3,4,6,7,9,10,14].includes(day)){
      for(const side of [-1,1]){
        const X=cx+side*(w/2+1.82);
        b.box(X,-.56,cz,3.3,.84,h+2,shade(stone,1.28));
        b.box(X,-.17,cz,3.27,.21,h+2,shade(stone,1.52));
        if([9,14].includes(day)){
          const railX=X+side*.559;
          for(let i=-4;i<h+5;i++)b.box(railX,.009,i,1.68,.09,.21,0x5a4337);
          for(const s of [-1,1])b.box(railX+s*.56,.084,cz,.084,.12,h+10,0x8496a2);
          b.box(X-side*1.3,.018,cz,.15,.046,h+2,amber);
          for(let i=0;i<4;i++)b.box(X-side*.49,.198,i*4,.59,.46,1.69,steel);
        }else{
          for(let i=0;i<h;i++)b.box(X-side*1.51,-.013,i,.1,.08,.96,i%2?white:amber);
        }
      }
      b.box(cx,-.59,-2.74,w+8,.98,4.45,shade(stone,1.28));
    }
    if([1,2,3,5,11,12,13].includes(day)){
      for(const s of [-1,1])for(let i=0;i<7;i++){
        const X=cx+s*(w/2+3.93+rand(132+i)*.76),Z=i*h/6-1;
        b.rock(X,day===1?-1.17:-.833,Z,9.04,1.93,5.17,shade(stone,.79+rand(i)*.28),0,i*.12);
      }
      for(let i=0;i<48;i++){
        const x=i<24?i*(w+16)/24-8:i%2?-2.2-rand(i)*5:w+1.6+rand(i)*5;
        const z=i<24?-3-rand(i)*5:(i-24)*h/24;
        const k=.66+rand(i+43)*1.52;
        if(day===1&&(z<0?z>-4.84:x>-6.57&&x<w+5.54))continue;
        b.rock(x,-.89,z,3.2,2.2,3.9,shade(stone,.82+rand(i)*.33),0,i);
        // 중경의 건물이 숲에 묻히지 않도록 양옆에는 능선 바깥만 식재한다.
        if(i%4&&(i<24||x<-6.5||x>w+5.5))pine(b,x,-.08,z,k,i);
      }
    }
    landmark(b);
    keep(b.finish());
  }
  // 현장마다 접근로에서 보이는 실루엣부터 다르게 만든다. 남쪽 변에는 높은 건물을 두지 않는다.
  function landmark(b){
    const {box,tube,cone,light,part,rod,rock}=b;
    const north=-2.24,west=-2.37,east=w+1.37;
    const frame=(x,y,z,a,c=white)=>part('hoop',x,y,z,a,a,a,c);
    const lamp=(x,z,H=2.3)=>{
      tube(x,H/2-.12,z,.12,H+.4,.12,steel);
      box(x,H,z+.23,.17,.12,.76,steel);
      light(x,H-.08,z+.45,.33,.16,.46,0xffe4a6);
    };
    const rail=(x,z,count=5)=>{
      for(let i=0;i<count;i++)box(x+i*1.4,.31,z,.1,.94,.13,steel);
      for(const y of [.25,.62])box(x+(count-1)*.7,y,z,1.4*(count-1),.085,.074,white);
    };
    const deck=(x,z,a,d)=>box(x,-.52,z,a,.9,d,shade(stone,.86));
    const cross=(x,y,z,c,k=1)=>{
      light(x,y,z,.24*k,.77*k,.09,c);light(x,y,z,.77*k,.24*k,.09,c);
    };
    function lodge(x,z,k,roof){
      deck(x,z,5*k,3.5*k);
      box(x,.81*k,z,4.25*k,1.83*k,2.4*k,wood);
      for(let i=0;i<8;i++)box(x,.12*k+i*.22*k,z+1.23*k,4.38*k,.057*k,.08*k,0x653d2d);
      for(const side of [-1,1]){
        box(x+side*1.13*k,2.22*k,z,2.71*k,.18*k,3.11*k,roof,-side*.52);
        for(let j=0;j<8;j++)box(x+side*1.13*k,2.34*k,z+(j-3.5)*.411*k,2.71*k,.04*k,.045*k,shade(roof,1.52),-side*.52);
        const X=x+side*1.36*k;
        box(X,.94*k,z+1.31*k,.91*k,.82*k,.06*k,black);
        for(const i of [-1,1])light(X+i*.193*k,.96*k,z+1.37*k,.31*k,.62*k,.04*k,0xffcf74);
      }
      box(x,.69*k,z+1.29*k,.81*k,1.52*k,.12*k,black);
      box(x,.24*k,z+1.63*k,1.25*k,.16*k,.64*k,0x795143);
      box(x+1.21*k,2.52*k,z-.5*k,.45*k,1.73*k,.52*k,0x61444a);
      box(x+1.21*k,3.39*k,z-.5*k,.62*k,.19*k,.73*k,steel);
      sign('산악 대피소',x,1.74*k,z+1.4*k,1.92*k);
    }
    function road(x,z){
      deck(x,z,8,2.76);
      for(let i=-2;i<=2;i++)box(x+i*1.52,-.053,z,.87,.03,.09,white);
      rail(x-3.5,z-1,6);
      for(const side of [-1,1])lamp(x+side*3.37,z-.74);
    }
    function mast(x,z,k){
      for(const a of [-1,1]){
        rod(x+a*k,0,z,x,5.5*k,z,.13*k,red);
        rod(x,0,z-.9*k,x,5.5*k,z,.12*k,steel);
      }
      for(let j=0;j<6;j++){
        const y=j*.81*k,d=(1-j*.14)*k;
        rod(x-d,y,z,x+d,y,z,.09*k,j%2?red:white);
        rod(x-d,y,z,x+d-.14*k,y+.81*k,z,.07*k,white);
        rod(x+d,y,z,x-d+.14*k,y+.81*k,z,.07*k,white);
      }
      tube(x,5.41*k,z,.085*k,2.1*k,.085*k,steel);
      light(x,6.58*k,z,.16*k,.23*k,.16*k,0xff3c39);
      part('dish',x+.59*k,3.12*k,z,.94*k,.37*k,.94*k,white,0,0,1.02);
      rod(x+.59*k,3.12*k,z,x+.59*k,3.38*k,z+.57*k,.07*k,black);
    }
    function train(x,z,metro,body=b,doors){
      const {box}=body;
      box(x,.98,z,11,2.02,2.44,white);
      box(x,1.97,z,10.85,.38,2.08,0x576a77);
      for(let j=-3;j<=3;j++){
        box(x+j*1.42,2.19,z,.75,.21,.73,steel);
        box(x+j*1.42,1.29,z+1.23,.92,.71,.045,black);
        box(x+j*1.42,1.32,z+1.27,.81,.57,.024,0x58788b);
      }
      box(x,.62,z+1.24,11,.24,.03,metro?0xdf9931:0x2389a1);
      for(const j of [-1,1]){
        box(x+j*2.84,.81,z+1.31,1.27,1.85,.07,steel);
        for(const k of [-1,1]){
          const leaf=doors?doors[k===1?1:0].box:box;
          leaf(x+j*2.84+k*.32,.81,z+1.38,.605,1.82,.046,0xc7d7dc);
          leaf(x+j*2.84+k*.32,1.26,z+1.42,.39,.61,.026,black);
        }
      }
    }
    function tank(x,z,k){
      tube(x,.74*k,z,2.41*k,1.82*k,2.41*k,0x658895);
      for(const y of [.16,.54,1.35,1.65])tube(x,y*k,z,2.49*k,.083*k,2.49*k,white);
      tube(x,1.69*k,z,2.15*k,.05*k,2.15*k,0x346a84);
      for(const s of [-1,1])tube(x+s*.22*k,.85*k,z+1.23*k,.052*k,1.97*k,.052*k,amber);
      for(let i=0;i<7;i++)box(x,i*.29*k,z+1.23*k,.46*k,.055*k,.06*k,amber);
    }
    // 북쪽 건물의 처마가 상단 안내 뒤로 넘어가도 길가의 시설로 장소를 알아보게 한다.
    function stop(x,z,k,roof){
      const X=x+k*1.09;
      deck(x,z,4.08,3.47);
      for(const s of [-1,1]){
        box(x+s*1.53,1,z-.69,.156,2.63,.19,steel);
        box(x+s*1.57,.97,z+.03,.08,1.9,1.65,0x5a838a);
        box(x+s*1.57,1.34,z+.07,.1,.13,1.71,amber);
      }
      box(x,1,z-.75,3.16,1.94,.17,0x4f737d);
      box(x,.78,z-.39,2.67,.54,.107,wood);
      box(x,.48,z,2.67,.114,.72,wood);
      for(const s of [-1,1])box(x+s*1.17,.2,z,.16,.49,.31,black);
      box(x,2.23,z,3.7,.17,2.22,roof,0,0,.06);
      for(let i=-3;i<=3;i++)box(x+i*.52,2.34,z,.051,.061,2.21,shade(roof,1.59),0,0,.06);
      box(X,.94,z+1.27,.076,1.96,.076,steel);frame(X,1.79,z+1.29,.52,amber);
      sign(map.place,x,1.94,z+1.14,3.29);
    }
    if(day===1){
      // 고갯길 양쪽에 산장과 정차장을 둬서 동서쪽을 바라볼 때도 목적지가 드러난다.
      const left=west-1.31,right=east+1.16;
      deck(left,cz,5.76,h+3.1);deck(right,cz,5.27,h+3.1);
      box(cx,.014,north,2*w+8,.092,3.12,0x4a5054);
      for(let i=-10;i<=10;i++)box(cx+i*1.77,.086,north,.94,.027,.085,0xffdf91);
      for(const d of [-1,1])box(cx,.067,north+d*1.36,2*w+8,.041,.114,white);
      lodge(left,cz+.58,1.17,site%2?0x3d6875:0xac4c32);
      stop(right,cz+1.4,-1,0x33696d);
      rail(left-2.3,cz+3.81,4);rail(right-2.21,cz+4.48,4);
      for(const side of [-1,1]){
        const X=side<0?left:right;
        lamp(X+side*1.93,cz+2.8,2.03);
        for(let i=0;i<3;i++)box(X+i*.69-.75,.017,cz+3.29,.35,.02,.59,white);
        for(let i=0;i<5;i++){
          const Z=cz+i*1.23-4.23;
          box(X-side*2.08,.28,Z,.13,.72,.14,steel);
          light(X-side*2.08,.54,Z,.14,.16,.14,i%2?amber:white);
        }
      }
      if(site===0){
        rail(cx-4,north-.96,7);sign('굽잇길   ↑   산장',cx,1.09,-1.03,3.1);
        for(const x of [cx-1.17,cx+1.17])tube(x,.52,-1.16,.11,1.38,.11,steel);
        // B가 있는 북쪽 돌턱 바로 뒤에 착륙한다. 예전 저울을 쓰는 저장은 원래 지형을 유지한다.
        if(map.oldLanding)buildDrone(w+1.82,1.83);
        else buildDrone(map.marks.B[0]+.08,map.marks.B[1]-2.44);
      }else if(site===1){
        deck(cx,north,6,2.7);
        for(const s of [-1,1])box(cx+s*1.94,.97,north,.18,2.44,.22,wood);
        box(cx,1.4,north,3.83,1.57,.21,0xf0dfb9);box(cx,2.32,north,4.77,.2,1.1,0x385c4c,0,0,.23);
        for(let i=0;i<6;i++)rod(cx-1.49+i*.5,1+.45*Math.sin(i),north+.14,cx-.99+i*.5,1+.45*Math.sin(i+1),north+.14,.077,red);
        sign('등산로 안내',cx,1.81,north+.16,2.58);
      }else if(site===2){
        for(let i=0;i<10;i++)rock(cx-4.5+i,.42,north,1.36,1.38+rand(i),1.42,shade(stone,.76+rand(i)),.13,i);
        rail(cx-4,north+1,7);sign('낙석 주의',cx,1.24,north+.67,2.8,0,'#a64836');
      }else if(site===3){
        lodge(cx,north,.79,0x475e59);mast(cx-3.04,north,.6);
        box(cx+2.9,.91,north,.15,2.22,.17,steel);box(cx+2.51,1.88,north,.99,.14,.18,steel);
        part('dish',cx+2.18,1.49,north,.61,.52,.61,amber);
      }else if(site===4){
        road(cx,north);
        for(let i=-4;i<=4;i++)box(cx+i*.48,.05,north,.43,.14,2.5,shade(wood,1+i*.05));
        for(let i=-1;i<=1;i++)box(cx+i*.78,.59,north,.7,.95,.9,0xb27946);
        for(const i of [-1,1])frame(cx+i*1.22,.34,north+.64,.64,black);
        sign('화물 계량대',cx,1.44,north,2.73);
      }else{lodge(cx,north,1,0x93492e);mast(cx+3.02,north,.72);}
    }else if(day===2){
      lodge(cx,north-1,1.62,0x9c4b3e);lodge(east+.32,2,.88,0x515e62);
      lodge(east+1.26,cz+3.5,1.34,0x94412e);
      deck(west,cz,3,7);
      for(let i=0;i<5;i++)for(let j=0;j<3;j++)tube(west+j*.4,.16+i*.36,cz,.38,2.84,.38,wood,0,0,PI/2);
      lamp(west,cz+2.6);
    }else if(day===3){
      for(const d of [-1,1]){
        const x=d<0?west-1.2:east+1.2;
        for(let j=-1;j<=1;j++)box(x,.94,cz+4*j,.83,3.04,.82,stone);
        box(x,2.45,cz,3,.49,h,steel,0,0,d*.05);
        for(let j=-4;j<=4;j++)box(x,2.72-d*j*.077,cz+j*1.53,.1,.05,.94,amber);
        for(const s of [-1,1])box(x+s*1.36,2.86,cz,.14,.24,h,white,0,0,d*.05);
      }
      for(const dir of [-1,1]){
        const x=cx+dir*(w*.27+1.8);
        for(let i=-1;i<=1;i++)box(x+i*w*.18,.77,north-.6,.66,4.2,.9,stone);
        box(x,2.74,north-.6,w*.52,.51,3.7,steel,-dir*.052);
        for(const z of [-1,1])box(x,3.08,north-.6+z*1.66,w*.52,.28,.14,white,-dir*.052);
        for(let i=-3;i<=3;i++)box(x+i*w*.073,3.05-dir*i*.062,north-.6,.67,.06,.12,amber);
        for(let j=0;j<5;j++)rod(x-dir*w*.24,2.84,north-1+j*.47,x-dir*(w*.24+.83),2.43+rand(j),north-1+j*.47,.08,wood);
      }
      road(east+1.9,cz);sign('고가도로   ↑  상층',cx-4,2.86,-.91,3.82);
    }else if(day===4){
      function stall(x,z,n){
        const c=[0xcf4d40,0x407da2,0xd1902c,0x43907a][n%4];deck(x,z,3.23,2.56);
        for(const s of [-1,1])box(x+s*1.32,.86,z,.09,2.02,.09,wood);
        for(let i=-3;i<=3;i++){
          box(x+i*.45,1.84,z,.45,.12,2.21,i%2?c:white,0,0,.19);
          box(x+i*.45,1.42,z+1.06,.45,.43,.11,i%2?c:white);
        }
        box(x,.23,z+.21,2.79,.69,.98,wood);
        for(let i=0;i<20;i++)rock(x+(i%7-3)*.33,.69,z+.49-(i%3)*.22,.31,.28,.31,[red,amber,0x87a64b][i%3]);
      }
      for(let i=-2;i<=2;i++)stall(cx+i*3.45,north,i+2);
      for(let i=0;i<3;i++)stall(west,1.8+i*3.1,i+1);
      for(let i=0;i<17;i++)light(cx+(i-8)*.91,2.3+.24*Math.cos(i*.8),-1.32,.18,.23,.18,i%2?0xffc65a:0xff8652);
    }else if(day===5){
      for(const [x,z,L] of [[cx,north-1.14,w-1],[east+.7,cz,3.6]]){
        deck(x,z,L,4.67);
        const N=Math.ceil(L/1.35);
        for(let j=0;j<=10;j++){
          const a=PI*j/10,y=1.04+1.83*Math.sin(a),Z=z+1.83*Math.cos(a);
          box(x,y,Z,L,.068,.067,white);
          if(j===10)continue;
          const a2=a+PI/10,Y=1.04+1.83*Math.sin(a2),Z2=z+1.83*Math.cos(a2);
          part('box',x,(y+Y)/2,(Z+Z2)/2,L,.03,.59,0xb1e9cf,0,0,(a+a2)/2,'glass');
          for(let i=0;i<=N;i++)rod(x+L*(i/N-.5),y,Z,x+L*(i/N-.5),Y,Z2,.065,white);
        }
        for(let i=0;i<=N;i++){
          const X=x+L*(i/N-.5);
          box(X,.46,z+1.83,.078,1.18,.08,white);
          for(let j=0;j<3;j++)rock(X,.46,z+(j-1)*1.14,.94,1.47,1.06,shade(0x498c53,.74+rand(i+j)));
        }
      }
    }else if(day===6){
      deck(cx,north,w,.96*3.1);deck(west,cz,3.3,h);
      for(let i=-2;i<=2;i++)tank(cx+i*3,north,.98);
      for(let j=-1;j<=1;j++)tank(west,cz+j*3.3,1.2);
      for(const z of [north-.2,north+.2]){
        rod(cx-7,2.7,z,cx+7,2.7,z,.21,z<north?amber:0x498e9b);
        for(const s of [-1,1])rod(cx+s*7,0,z,cx+s*7,2.7,z,.21,steel);
      }
      sign('정수장  /  방류',cx,2.61,north+.38,3.3);
    }else if(day===7){
      deck(cx,north,w,2.76);deck(east,cz,3,h);
      for(const s of [-1,1]){
        rod(cx+s*3.9,-.15,north,cx+s*2.47,4.92,north,.44,accent);
        rod(cx+s*3.9,-.15,north-1,cx+s*2.47,4.92,north,.44,accent);
        box(cx+s*3.83,.29,north-.6,.98,.82,2.16,steel);
      }
      box(cx,4.86,north-.32,9.3,.56,1.32,accent);
      for(let j=-4;j<=4;j++)box(cx+j,5.22,north+.29,.63,.17,.1,white);
      box(cx+1,4.32,north,1.1,.75,.95,steel);
      rod(cx+1,4.24,north,cx+1,2.15,north,.07,black);frame(cx+1,1.88,north,.56,amber);
      for(let i=0;i<4;i++){
        const Z=cz-4.5+i*3;
        box(east,.62,Z,1.97,1.34,2.67,[accent,steel,0x388d8a,amber][i]);
        for(let j=0;j<8;j++)box(east-.99,.66,Z-1.08+j*.31,.08,1.2,.051,0x596375);
      }
    }else if(day===8){
      box(cx,.48,north,w+2,1.86,2.6,white);box(cx,1.57,north,w+2,.3,2.76,steel);
      box(cx,2.18,north-.2,w*.66,1.23,1.57,white);
      for(let i=0;i<9;i++)box(cx+(i-4)*w*.061,2.31,north+.61,w*.05,.54,.08,0x23536c);
      for(const s of [-1,1]){
        tube(cx+s*3,3.29,north,.94,2.32,.94,red,-.12);
        tube(cx+s*3+.13,4.38,north,.96,.46,.96,black,-.12);
        frame(cx+s*2.17,.86,north+1.36,.82,red);
        box(cx+s*(w/2+.43),0,cz,1.21,.14,h,white);
        for(let i=0;i<h;i++)tube(cx+s*(w/2+.75),.3,i,.072,.8,.072,steel);
        box(cx+s*(w/2+.75),.71,cz,.064,.08,h,white);
      }
    }else if(day===9){
      train(cx,north-.36,true);
      stop(east+1.17,cz-.69,-1,0x756c4d);
      for(let i=-3;i<=3;i++){
        box(west,2.83,cz+i*2.67,.71,7,.81,stone);
        box(west,1.47,cz+i*2.67,.79,.37,.89,amber);
      }
      if(site===1&&!map.oldBoard)station=installBoard();
      else sign('↑  병원   환승 통로',cx,2.98,-1.42,4.3);
    }else if(day===10){
      deck(cx,north,w+2,3.2);
      box(cx,1.77,north,w,3.72,2.52,0xe2dfcf);
      for(let i=0;i<w;i++)for(let j=0;j<3;j++)box(i,.64+j*1.12,north+1.29,.75,.73,.06,(i+j)%5?0x537380:0xfbc878);
      box(cx,1.49,north+.8,3.41,3.12,1.58,0x526672);
      cross(cx,2.14,north+1.64,0xff5346,1.55);
      sign('응급의료센터',cx,.91,north+1.64,2.97,0,'#b64140');
      deck(west,cz,3.2,6);
      box(west,.84,cz,1.88,1.91,3.29,white);box(west,.49,cz+1.91,1.82,1.11,1.58,white);
      box(west,1.32,cz+1.76,1.76,.68,.73,steel);light(west,1.89,cz+1.3,1.45,.19,.36,red);
      for(const s of [-1,1])for(const t of [-1,1])tube(west+s*.92,.14,cz+t*1.54,.66,.26,.66,black,PI/2);
      cross(west,.8,cz+2.77,red,.89);
    }else if(day===11){
      deck(cx,north,w,3);mast(cx,north,1.43);mast(cx-5.1,north,.82);mast(cx+5.1,north,.82);
      deck(east+1,cz,4.5,6);mast(east+1,cz+3,1.08);
      for(const d of [-1,1])rod(cx,5.6,north,cx+d*5.1,.23,north-.42,.046,black);
      deck(west,cz,3.4,5);tank(west,cz,.78);
      part('dish',west,1.96,cz,2.64,.69,2.64,white,0,0,1.18);
    }else if(day===12){
      stop(east+1.21,cz,-1,0x684e3c);
      for(let j=-9;j<=9;j++)rock(cx+j,1.55,north-2,3.86,5.36+rand(j)*2,2.66,shade(stone,.68+rand(j)*.54),0,j);
      part('disk',cx,.69,north+.38,5.36,5.36,1,0x0e1c27,0,0,0,'lit');
      for(let j=0;j<17;j++){
        const a=PI*j/16;box(cx+2.86*Math.cos(a),.69+2.86*Math.sin(a),north+.44,.66,.61,1.35,shade(stone,1.64+.32*rand(j)),a);
      }
      for(const s of [-1,1])lamp(cx+s*3.75,north);
      for(let j=0;j<22;j++)rock(cx-2.3+rand(j+9)*4.53,.4*rand(j),north+.84,.89,.73,1.05,stone,0,j);
    }else if(day===13){
      for(const x of [west-1,east+1])lodge(x,cz+1,1.21,0x926048);
      for(const j of [-3,-2,2,3]){
        const x=cx+j*3.44+Math.sign(j)*.96;deck(x,north,3.32,2.8);
        for(const s of [-1,1])box(x+s*.76,.96,north,2.44,.12,2.61,j%2?0xcf7447:0xe8c993,-s*.91);
        part('cone',x,.93,north,2.85,1.92,2.8,stone);
        box(x,.62,north+1.2,.81,1.26,.08,black);
      }
      mast(west,cz,.79);shelterWindow(cx,north+1.12);
      sign('서관   /   임시 대피소',cx,2.46,north+.24,3.61);
    }else{
      lodge(west-.94,cz+1,1.02,0x32606e);stop(east+.94,cz-1,-1,0x32606e);
      // 캐노피 아래로 열차가 들어오는 선로는 비워 둔다.
      const track=north+.04;
      box(cx,-.23,track,w+21,.28,2.67,stone);
      for(let i=-8;i<w+7;i++)box(i,-.052,track,.21,.07,2.42,wood);
      for(const k of [-1,1]){
        box(cx,.016,track+k*.72,w+20,.12,.108,steel);
        box(cx+8.48*k,2.61,north,4.67,.18,2.91,0x367b87,0,0,.1);
        for(const i of [-1,1])box(cx+(8.48+i*1.87)*k,1.23,north+1.43,.124,2.64,.124,steel);
      }
      box(cx,.046,north+1.49,w+2,.135,.374,shade(white,.92));
      for(let i=0;i<w;i++)light(i,.13,north+1.49,.765,.017,.115,amber);
      box(cx,1.49,north-2.02,2.17,3.28,1.26,0xb8855c);cone(cx,3.63,north-2.02,3.13,1.25,2.87,0x367b87);
      const dial=north-1.354;
      part('disk',cx,2.36,dial,1.33,1.33,1,white,0,0,0,'lit');
      frame(cx,2.36,dial+.021,1.38,black);
      rod(cx,2.36,dial+.058,cx-.33,2.6,dial+.058,.068,black);
      rod(cx,2.36,dial+.058,cx+.16,2.82,dial+.058,.043,black);
      sign(site>=4?'해솔역   /   2번 승강장':'해솔역   /   역무실',cx+8.51,2.34,north+1.59,4.06);
      sign('해솔역   /   중앙 홀',cx-8.51,2.34,north+1.59,4.06);
      if(site===5){
        const coach=new T.Group();coach.name='rescue-train';scene.add(coach);
        const body=batch(coach),slide=[new T.Group(),new T.Group()];
        coach.add(...slide);const leaves=slide.map(g=>batch(g));
        train(0,0,false,body,leaves);
        // 전조등과 지붕의 구조 표지, 문이 열리며 비치는 객실 조명.
        body.box(5.59,1.04,0,.42,1.75,2.22,white,0,0,.08);
        body.box(5.8,1.36,0,.12,.77,2.08,black,-.14);
        body.box(5.37,1.26,1.216,.59,.7,.068,black);
        for(const k of [-1,1]){
          body.light(5.87,.73,k*.75,.124,.217,.32,0xfff0ad);
          body.light(k*2.84,.88,1.365,1.08,1.46,.017,0xffcb75);
          body.light(k*3.53,1.94,1.166,.184,.112,.16,0xffa847);
        }
        body.light(0,2.335,0,1.03,.082,.264,0xef5647);
        body.light(0,2.34,0,.264,.084,1.03,0xef5647);
        keep(body.finish());for(const leaf of leaves)keep(leaf.finish());
        const lamp=new T.Mesh(shapes.rock,keep(new T.MeshBasicMaterial({color:0xff5136,toneMapped:false})));
        lamp.position.set(cx-6.11,1.19,north+1.42);lamp.scale.setScalar(.31);scene.add(lamp);
        box(cx-6.11,.59,north+1.42,.09,1.26,.09,steel);
        reunion={coach,slide,lamp,track,t:0};
      }
      for(let i=0;i<5;i++)lamp(west,i*3,2.49);
    }
  }
  // 서관 쪽 창. 평소에는 노란 우산 하나만 보이고, 네 칸을 밝히면 맞은편 학생들이 모인다.
  function shelterWindow(x,z){
    const front=new T.Group();scene.add(front);front.name='west-wing';front.position.set(x,.013,z);
    front.rotation.x=-.33;
    const b=batch(front),{box,light}=b;
    box(0,1.128,-.41,12.51,2.54,.72,0x8e4837);
    for(const y of [.061,1.12,2.2])box(0,y,-.01,12.59,.09,.185,white);
    for(const y of [.6,1.66]){
      box(0,y,-.04,12.25,.975,.07,0x203e52);
      for(let i=-6;i<=6;i++)box(.852*i,y,0,.782,.92,.023,0x2d5664);
    }
    box(0,2.313,-.49,12.84,.181,1.31,0x5d3941);
    const group=new T.Group();group.name='class-at-window';front.add(group);
    const faces=batch(group),coats=[0x258077,0xc5684e,0x406891,0xe3aa41,0x83668b];
    const arms=keep(new T.InstancedMesh(shapes.box,mats.lit,54));arms.name='answer-wave';
    arms.frustumCulled=false;group.add(arms);
    const kids=[];
    function person(target,X,Y,i,teacher=false){
      const tone=[0xffd4a4,0xffbc90,0xe3a370][i%3],hair=[black,0x332332,0x71392a,0x423838][i%4];
      const c=teacher?white:coats[i%coats.length];
      target.light(X,Y+.179,.11,.354,.312,.134,c);
      target.rock(X,Y+.49,.144,.389,.41,.281,hair);
      target.light(X,Y+.461,.249,.256,.228,.086,tone);
      target.rock(X-.048,Y+.601,.232,.315,.163,.142,hair,-.14);
      if(i%4===1)target.rock(X+.162,Y+.412,.169,.178,.306,.19,hair,.11);
      if(teacher)target.box(X,Y+.209,.195,.058,.23,.04,0x236467);
      if(target===faces){
        const k=kids.length;kids.push([X,Y+.264]);
        for(let side=0;side<2;side++)arms.setColorAt(2*k+side,new T.Color(tone));
      }
    }
    // 은결 한 명, 응답 후 25명의 학생과 교사 한 명.
    person(b,-4.26,.136,1);
    for(let i=0;i<26;i++)if(i!==1){
      person(faces,((i%13)-6)*.852,.143+(i>=13?1.06:0)+.074*rand(i),i);
    }
    person(faces,5.76,.18,26,true);arms.count=kids.length*2;
    const umbrella=new T.Group();umbrella.name='yellow-umbrella';front.add(umbrella);
    umbrella.position.set(-4.66,1.388,.35);
    const u=batch(umbrella);u.part('cone',0,0,0,1.05,.45,1.05,0xffb424,0,0,PI/2);
    for(let j=0;j<7;j++){
      const a=j*2*PI/7;
      u.rod(0,0,.24,.508*Math.cos(a),.508*Math.sin(a),-.19,.038,0xffe38b,'lit');
    }
    u.rock(0,0,.264,.116,.116,.102,white);keep(u.finish());
    const signals=[];
    for(let k=0;k<4;k++){
      const glow=new T.Mesh(shapes.box,keep(new T.MeshBasicMaterial({color:0x43515b,toneMapped:false})));
      glow.position.set(-2.38+k*.777,1.105,.327);glow.scale.set(.603,.212,.049);front.add(glow);
      signals.push(glow);
    }
    keep(faces.finish());keep(b.finish());
    reunion={kids,arms,group,signals,umbrella,t:0};
  }
  function drawStage(s,dt){
    const r=reunion,done=s.visited?.includes('A');
    const answered=r.coach?!!done:site>4||site===4&&done;
    if(!answered){
      r.t=0;r.cue=null;r.span=0;
    }else{
      // 재개할 때 이미 보낸 신호와 도착한 열차는 그 상태로 남는다.
      if(!r.cue){
        r.cue={x:s.x,z:s.z};
        if(!arrived||!r.coach&&site!==4)r.t=8;
      }
      r.t+=dt;
      if(s.x!==r.cue.x||s.z!==r.cue.z)r.cue.moved=true;
      const watching=!r.cue.moved&&r.t<(r.coach?4.25:3.32);
      r.span=clamp((r.span||0)+(watching?dt/.54:-dt/.52),0,1);
    }
    if(r.coach){
      const {coach,lamp,track,slide}=r;
      coach.visible=!!done;
      if(!done){lamp.material.color.setHex(0xff5136);return;}
      lamp.material.color.setHex(0x7affbb);
      const q=clamp(r.t/2.32,0,1);
      coach.position.set(cx-26*(1-q)**2,0,track);
      const opened=clamp((r.t-2.37)/.68,0,1),u=opened*opened*(3-2*opened);
      slide[0].position.x=-.566*u;slide[1].position.x=.566*u;return;
    }
    const {kids,arms,group,signals,umbrella}=r;
    const u=clamp((r.t-.42)*1.9,0,1);
    umbrella.rotation.z=.36*Math.sin(elapsed*2.61)+.43*Math.sin(elapsed*.86);
    umbrella.position.x=-4.66-1.26*u;
    umbrella.position.y=1.388+.064*Math.sin(elapsed*2.84);
    const count=(site>=4||site===3&&done)?4:2;
    for(let k=0;k<4;k++){
      const lit=answered&&r.t>.074;
      signals[k].material.color.setHex(lit?0xffef92:k<count?0x7f948d:0x43515b);
    }
    group.visible=u>0;
    if(!group.visible)return;
    group.scale.y=.62+.38*u;group.position.y=-.17*(1-u);
    for(let k=0;k<kids.length;k++){
      const [X,Y]=kids[k];
      for(const side of [-1,1]){
        const a=side*(.31+.28*Math.sin(4.9*elapsed+k*.77)+.086*side*Math.sin(2.25*elapsed+k));
        dummy.rotation.set(0,0,-a);
        dummy.position.set(X+side*.149+.225*Math.sin(a),Y+.225*Math.cos(a),.26);
        dummy.scale.set(.082,.47,.082);dummy.updateMatrix();
        arms.setMatrixAt(k*2+(side>0?1:0),dummy.matrix);
      }
    }
    arms.instanceMatrix.needsUpdate=true;
  }
  function buildDrone(X,Z){
    const hull=new T.Group(),blades=[];scene.add(hull);
    const pad=new T.Group();scene.add(pad);pad.position.set(X,.124,Z);
    const deck=batch(pad);
    if(!map.oldLanding){
      pad.position.y=.552;
      // 가운데 회전축은 물 위에 고정되고, 기울어진 왼쪽으로는 끈과 사진이 늘어진다.
      const stand=batch(scene);
      stand.tube(X,.234,Z,.372,.556,.372,steel);
      stand.rod(X,.412,Z-.74,X,.412,Z+.74,.118,amber);
      keep(stand.finish());
    }
    deck.tube(0,0,0,2.65,.21,2.65,0x2c5259);
    deck.part('hoop',0,.118,0,2.18,2.18,1,amber,0,0,-PI/2);
    for(const d of [-1,1])deck.box(d*.34,.141,0,.18,.02,1.14,white);
    deck.box(0,.146,0,.64,.03,.17,white);
    keep(deck.finish());
    const b=batch(hull);
    for(const i of [-1,1])for(const j of [-1,1]){
      const x=i*.586,z=j*.4;
      b.rod(0,.013,0,x,.084,z,.096,steel);
      b.tube(x,.11,z,.182,.23,.182,black);
      b.light(x,.03,z,.127,.091,.127,i<0?0x63ffc6:0xff5743);
      const prop=new T.Group();hull.add(prop);prop.position.set(x,.251,z);
      const a=batch(prop);
      a.box(0,0,0,.737,.034,.088,0x263746);a.box(0,0,0,.087,.033,.737,0x263746);
      for(const d of [-1,1])a.box(d*.313,.022,0,.093,.026,.089,amber);
      keep(a.finish());blades.push(prop);
    }
    b.box(0,.038,0,.76,.251,.524,0xeee7ca);b.box(0,.161,0,.55,.126,.36,amber);
    b.box(0,-.094,0,.58,.117,.434,steel);
    for(const d of [-1,1]){
      b.rod(d*.23,-.079,0,d*.361,-.46,0,.053,black);
      b.box(d*.361,-.46,0,.063,.061,.594,steel);
    }
    // 회로 화면의 마름모꼴 수광판과 같은 모양이다.
    b.box(0,-.23,.217,.406,.406,.113,black,PI/4,0,.36);
    b.light(0,-.266,.308,.344,.344,.035,0x6bf5cd,PI/4);
    b.light(0,-.266,.331,.207,.207,.028,0x263b45,PI/4);
    keep(b.finish());
    const shade=new T.Mesh(shapes.disk,mats.shadow);
    shade.rotation.x=-PI/2;scene.add(shade);
    const [a,z]=map.marks?.C||[w-2,1];
    const beam=new T.Mesh(shapes.tube,keep(new T.MeshBasicMaterial({color:0xffbd59,transparent:true,depthWrite:false,toneMapped:false})));
    scene.add(beam);beam.visible=false;
    drone={hull,blades,shade,pad,beam,X,Z,ox:a+.96,oz:z-.65,landing:0,fixed:0};
    if(map.oldLanding)return;
    const hook=batch(hull);
    hook.part('hoop',-.262,-.143,.265,.117,.117,.117,amber);
    keep(hook.finish());
    // 무전기를 풀어 준 고리에 끼워 둔 안내 사진. 빨간 끈과 사진은 같은 구멍을 기준으로 움직인다.
    const card=new T.Group(),cord=new T.Group();
    hull.add(card,cord);
    const tag=batch(card),rope=batch(cord);
    tag.box(0,-.176,0,.484,.36,.026,white);
    tag.box(0,-.151,.017,.426,.223,.013,0x396882);
    tag.light(.122,-.113,.029,.098,.092,.013,amber);
    tag.box(-.059,-.235,.029,.212,.051,.012,0x174552);
    tag.light(0,-.022,.026,.056,.043,.014,0xff6243);
    rope.light(0,0,0,.038,1,.035,0xff6243);
    keep(tag.finish());keep(rope.finish());
    drone.card=card;drone.cord=cord;
    const shelf=new T.Group(),blocks=batch(shelf);
    blocks.box(-1.48,-.713,.285,.64,.082,.45,0x85d7f2);
    blocks.box(-1.37,-.75,.393,.59,.076,.41,0x5cacc8);
    keep(blocks.finish());shelf.visible=false;hull.add(shelf);drone.ice=shelf;
  }
  function fly(s,dt){
    const {hull,blades,shade,pad,beam,X,Z,ox,oz}=drone;
    if(s.visited?.includes('A'))drone.landing=Math.min(1,drone.landing+dt*.57);
    if(s.visited?.includes('B'))drone.fixed=Math.min(1,drone.fixed+dt*1.63);
    const t=drone.landing,u=t*t*(3-2*t),drift=1-u;
    const loose=1-drone.fixed;
    pad.rotation.z=loose*(.074+.02*Math.sin(4.3*elapsed));
    const x=lerp(ox,X,u)+.096*drift*Math.sin(elapsed)+u*loose*(.092*Math.sin(elapsed*3)-.093),z=lerp(oz,Z,u);
    hull.position.set(x,lerp(t>0&&drone.signal?1.48:1.99,pad.position.y+.666,u)+drift*.11*Math.sin(elapsed*2.81)+Math.sin(t*PI)*.47,z);
    hull.rotation.set(-.085*drift,.14*drift*Math.sin(elapsed*.86),.068*drift*Math.sin(elapsed*1.5)+u*pad.rotation.z);
    shade.position.set(x,.306+u*(pad.position.y-.124),z);shade.scale.set(.97+u*.47,.59+u*.38,1);
    for(let i=0;i<blades.length;i++)blades[i].rotation.y+=(i%2?-1:1)*dt*(37*drift+8*u*loose);
    beam.visible=t>0&&t<.48&&!!map.marks?.A;
    if(beam.visible){
      const [ax,az]=map.marks.A,ay=at(ax,az)+.725;
      v.set(x-ax,hull.position.y-.266-ay,z+.3-az);
      beam.position.set(ax+v.x*.5,ay+v.y*.5,az+v.z*.5);
      beam.scale.set(.048,v.length(),.048);beam.quaternion.setFromUnitVectors(up,v.normalize());
      beam.material.opacity=1-t/.48;
    }
    platform?.fly?.(drone,s,dt);
    if(drone.card){
      const {card,cord}=drone;
      card.visible=cord.visible=!s.visited.includes('B');
      drone.ice.visible=card.visible&&s.photoBeam===2&&t>=.98;
      if(!card.visible)return;
      // 닿기 직전에 고리에서 빠진 끈이 왼쪽 다리 밑에 눌린다. 사진은 판 바깥으로 처진다.
      const r=clamp((t-.79)/.21,0,1),k=r*r*(3-2*r),swing=.053*(1-k)*Math.sin(3.75*elapsed);
      const ax=lerp(-.262,-.305,k),ay=lerp(-.143,-.495,k);
      const ex=lerp(-.595,-1.449,k)+swing,ey=lerp(-.559,-.51,k);
      card.position.set(ex,ey,.265);card.rotation.z=swing-.23*k;
      card.rotation.x=drone.ice.visible?-1.03:0;
      cord.position.set((ax+ex)*.5,(ay+ey)*.5,.265);
      v.set(ex-ax,ey-ay,0);
      cord.scale.y=v.length();cord.quaternion.setFromUnitVectors(up,v.normalize());
    }
  }
  function equipment(b,c,x,y,z){
    const {box,tube,light,rod,part}=b;
    const dye=pins[c][0];
    if(station&&'ABF'.includes(c)||map.deskBell&&'ABC'.includes(c))return;
    b.shadow(x+.04,y+.02,z+.07,.92,.72);
    if(map.wick&&c==='B'){
      for(const i of [-1,1])box(x+i*.33,y+.29,z,.067,.58,.39,steel);
      box(x,y+.58,z,.91,.09,.58,0x536570);
      box(x,y+.488,z+.098,.56,.025,.49,0xffeed4);
      for(const d of [-1,1])box(x+d*.229,y+.526,z+.343,.076,.135,.038,0xc46647);
      box(x,y+.415,z+.12,.78,.045,.552,0x7bc1d9);
      light(x,y+.458,z+.342,.517,.03,.014,0x63d7ff);
      box(x-.342,y+.426,z+.336,.092,.047,.245,white);
      return;
    }
    if(map.awningRain&&c==='B'){
      box(x,y+.24,z,.446,.46,.463,steel);
      for(let i=0;i<4;i++)box(x,y+.14+i*.067,z+.244,.285,.026,.03,black);
      box(x,y+.49,z,.524,.064,.53,amber);
      for(const d of [-1,1])box(x+d*.37,y+.462,z-.2,.07,.92,.075,steel);
      box(x,y+.962,z,.987,.092,.6,0x8caabe,.07);
      for(let n=0;n<3;n++)light(x,y+.595+n*.121,z+.14,.037,.06,.048,0x6fdfff);
      box(x,y+.244,z+.344,.82,.057,.121,0xcf9149,0,0,.144);
      return;
    }
    if(map.exhibit&&(c==='A'||site===1&&c==='B'))return;
    if(map.stair&&c==='A'){
      // 물에 가린 마지막 계단과 배수로. 물줄기는 북쪽에 고정한 홈 바로 아래로 온다.
      for(let i=0;i<4;i++){
        const high=.342-i*.077;
        box(x-.08,y+high*.5,z-.25+i*.176,.56,high,.167,0x596b78);
        box(x-.08,y+high,z-.25+i*.176,.56,.018,.045,0xb0c4cf);
      }
      for(const d of [-1,1])box(x+d*.391,y+.454,z-.256,.039,.9,.066,steel);
      box(x,y+.925,z-.256,.838,.104,.116,steel);
      box(x+.343,y+.175,z,.177,.06,.56,0x386188);
      return;
    }
    if(map.viaduct&&'ABC'.includes(c)){
      if(c==='B'){
        const tilt=map.leftLow?.16:-.16;
        for(const side of [-1,1]){
          box(x+side*.384,y+.405,z,.076,.81,.16,steel);
          light(x+side*.384,y+.64,z,.08,.035,.165,0x8fe2c4);
          rod(x+side*.36,y+.43,z,x+side*.36,y+.76,z,.015,black);
        }
        box(x,y+.56,z,.7,.175,.322,0x4b5c6e,tilt);
        for(const side of [-1,1])box(x,y+.56,z+.174*side,.255,.031,.055,white,tilt);
        box(x,y+.32,z,.65,.026,.37,0x366c87);
        tube(x,y+.395,z,.075,.312,.075,0xfe8738,Math.PI/2);
        for(const side of [-1,1])tube(x+side*.103,y+.395,z,.078,.038,.078,0xffeab6,Math.PI/2);
        return;
      }
      for(const d of [-1,1]){
        const X=x+d*.176,Y=c==='C'?1.02:.61,col=d===1?0x80efdb:0xffd57a;
        box(X,y+Y/2,z,.046,Y,.046,steel);
        if(c==='C'){
          box(X,y+Y-.125,z,.299,.2,.063,black);
          light(X,y+Y-.125,z,.23,.065,.065,col);
          for(let j=0;j<(d===1?2:1);j++)box(X+j*.04-.02,y+Y-.125,z,.02,.08,.073,black);
          rod(X,y+Y,z,X+.128*d,y+Y+.266,z,.018,steel);
        }else{
          box(X,y+Y,z,.321,.381,.253,black);
          box(X,y+Y+.03,z,.266,.19,.263,0x215065);
          for(let j=0;j<6;j++)light(X-.1+j*.04,y+Y+.03,z,.016,d<0?.008:.03+.094*Math.abs(Math.cos(2*j)),.268,col);
          tube(X,y+Y-.122,z,.046,.3,.046,steel,0,0,Math.PI/2);
        }
      }
      return;
    }
    if(map.hill&&'ABC'.includes(c)){
      // 차광막의 두 광점, 창가의 장갑, 미닫이 관측판을 구별한다.
      for(const d of [-1,1]){
        box(x+d*.34,y+.43,z,.045,.85,.076,steel);
        box(x+d*.34,y+.051,z,.125,.07,.5,black);
      }
      box(x,y+.52,z,.82,.073,.105,steel);
      if(c==='B'){
        box(x,y+.745,z,.82,.43,.061,black);
        for(const side of [-1,1]){
          const torn=map.tearLeft===(side<0);
          light(x+side*.173,y+.737,z,torn?.097:.039,torn?.065:.039,.078,0xffdc98);
          if(torn)rod(x+side*.133,y+.66,z+.043,x+side*.204,y+.83,z+.043,.016,amber);
        }
        box(x,y+.961,z,.89,.039,.08,amber);
      }else if(c==='C'){
        box(x,y+.815,z,.8,.046,.086,steel);
        box(x,y+.677,z,.7,.23,.063,0x597f8c);
        rod(x-.115,y+.544,z+.093,x+.041,y+.743,z+.093,.058,0x467494);
        box(x+.061,y+.804,z+.093,.137,.14,.074,amber);
        for(let j=0;j<4;j++)box(x+.005+j*.037,y+.903,z+.093,.025,.122-.02*Math.abs(1-j),.052,amber);
        box(x-.03,y+.817,z+.093,.082,.042,.066,amber);
      }else{
        for(const d of [-1,1])box(x+d*.31,y+.56,z,.052,.052,.562,steel);
        box(x,y+.736,z+.147,.755,.402,.051,black);
        light(x,y+.742,z+.147,.687,.34,.057,0xadcacb);
        box(x,y+.742,z+.147,.122,.092,.061,0x195c52);
        box(x,y+.733,z-.265,.74,.39,.038,black);
        light(x,y+.742,z-.265,.039,.042,.052,0xffdc98);
      }
      return;
    }
    if(c==='>'){
      for(const d of [-1,1]){
        tube(x+d*.424,y+.53,z-.28,.084,1.07,.084,steel);
        light(x+d*.424,y+.95,z-.28,.105,.21,.105,dye);
      }
      box(x,y+1.09,z-.28,.97,.13,.13,black);
      light(x,y+1.085,z-.209,.74,.07,.031,dye);
      for(let i=0;i<3;i++)box(x,y+.033,z-.24+i*.24,.71,.03,.143,0x267c70);
    }else if(c==='P'){
      box(x,y+.21,z,.68,.41,.48,0x33625b);box(x,y+.423,z,.73,.096,.54,0x548571);
      light(x,y+.475,z,.31,.02,.074,white);light(x,y+.475,z,.074,.02,.31,white);
      for(const d of [-1,1])box(x+d*.23,y+.35,z+.25,.057,.11,.037,amber);
    }else if(map.labels?.[c]==='중정 약도'){
      box(x,y+.426,z,.88,.848,.114,wood);
      box(x,y+.658,z+.071,.801,.58,.044,white);
      for(const d of [-1,1]){
        rod(x,y+.672,z+.113,x+d*.303,y+.672,z+.113,.036,steel);
        light(x+d*.303,y+.739,z+.116,.121,.137,.044,d<0?0x32c3a3:0xf16161);
      }
      box(x,y+.548,z+.111,.052,.224,.04,steel);
      box(x,y+.515,z+.213,.334,.022,.196,black);
      light(x,y+.534,z+.213,.282,.022,.16,0x75d3ff);
    }else if(map.labels?.[c]==='물시계 물레'){
      box(x,y+.213,z,.847,.425,.491,wood);
      part('hoop',x,y+.692,z,.765,.765,.846,steel);
      for(let i=0;i<8;i++){
        const a=Math.PI*i/4,dx=.366*Math.sin(a),dy=.366*Math.cos(a);
        rod(x,y+.692,z,x+dx,y+.692+dy,z,.042,i?steel:amber);
        light(x+dx,y+.692+dy,z,.145,.051,.106,i?0x75d3ff:amber,-a);
      }
      part('disk',x,y+.692,z+.069,.149,.149,1,amber);
      rod(x-.365,y+1.25,z,x+.365,y+1.25,z,.036,steel);
      tube(x,y+1.193,z,.189,.151,.189,amber);
    }else if(map.labels?.[c]==='다락 안내도'){
      for(const d of [-1,1])box(x+d*.33,y+.426,z,.076,.852,.064,wood);
      box(x,y+.69,z,.91,.624,.087,wood);
      box(x,y+.69,z+.048,.828,.548,.026,0xfff3d8);
      for(const [u,v,w,h] of [[-.14,.154,.36,.044],[.016,.031,.046,.28],[.166,-.083,.34,.046]])
        box(x+u,y+.69+v,z+.071,w,h,.022,0x345e70);
      light(x+.284,y+.608,z+.092,.128,.123,.024,amber);
    }else if(map.labels?.[c]==='사진 받침'){
      box(x,y+.28,z,.76,.56,.52,wood);
      box(x,y+.58,z,.818,.059,.59,0x536675);
      box(x,y+.623,z,.6,.035,.428,0x1e3a4a);
      for(const d of [-1,1]){
        box(x+d*.307,y+.669,z,.09,.082,.385,black);
        light(x+d*.305,y+.713,z,.106,.029,.236,0x86e7cd);
      }
    }else if(map.labels?.[c]==='채광창'){
      box(x,y+.33,z-.337,.913,.66,.064,wood);
      light(x,y+.934,z-.336,.862,.541,.036,0xfff2c6);
      for(const d of [-1,0,1]){
        box(x+d*.424,y+.936,z-.339,.048,.611,.06,wood);
        box(x,y+.936+d*.278,z-.339,.902,.05,.062,wood);
      }
      box(x,y+.472,z,.923,.062,.7,wood);
      light(x,y+.511,z,.615,.018,.413,0xffe3a3);
      for(const d of [-1,1])box(x+d*.329,y+.231,z+.206,.091,.462,.083,wood);
    }else if(c==='C'&&day===8&&site===0){
      // 배식구에서 안을 들여다본다. 젖은 종이의 테이프는 반대쪽에서 볼 때와 같은 파란색이다.
      box(x,y+.298,z,.94,.595,.25,steel);
      for(const side of [-1,1])box(x+.439*side,y+.785,z,.062,.716,.19,black);
      box(x,y+1.136,z,.954,.074,.24,wood);
      box(x,y+.61,z,.962,.064,.59,white);
      box(x+.099,y+.66,z+.155,.35,.027,.307,0xfff1ce);
      light(x+.052,y+.678,z+.213,.151,.012,.076,0x2386df);
      for(let i=0;i<4;i++)box(x-.116,y+.684+i*.042,z-.029,.52,.038,.318,i%2?steel:0x96acb0);
      light(x-.26,y+.034,z+.22,.412,.023,.281,0x43bbeb);
    }else if(c==='C'){
      box(x,y+.16,z,.7,.31,.47,wood);box(x,y+.496,z,.52,.4,.29,black);
      for(let i=0;i<4;i++)box(x-.104,y+.398+.045*i,z+.15,.19,.019,.022,0x92a6ad);
      light(x+.114,y+.542,z+.151,.143,.082,.022,dye);
      rod(x-.207,y+.68,z,x-.29,y+1.01,z,.034,white);
    }else if(c==='F'){
      // 동료 옆에서 손을 댈 물체. 캐릭터와 별개로 남겨 둔다.
      const code=map.pair?.[3];
      if(code==='X'){
        box(x,y+.29,z,.67,.56,.56,0xae6639);
        for(const d of [-1,1]){
          box(x+d*.237,y+.29,z,.058,.588,.574,0xe8b177);
          box(x,y+.28,z+d*.29,.27,.122,.02,white);
        }
        box(x,y+.574,z,.67,.026,.095,amber);
      }else if(code==='!'){
        for(let i=-1;i<=1;i++)box(x,y+.21,z+i*.221,.85,.09,.2,wood,.09);
        for(const d of [-1,1]){
          box(x+.31*d,y+.09,z,.102,.198,.63,steel);
          light(x+.31*d,y+.28,z,.106,.073,.67,amber);
        }
      }else if(code==='~'){
        box(x,y+.062,z,.76,.11,.79,0x1d7ba5);
        for(let i=0;i<4;i++){
          tube(x-.284+i*.19,y+.112,z+(i%2?.08:-.08),.165,.142,.54,0x54cedc);
          light(x-.284+i*.19,y+.19,z+(i%2?.08:-.08),.043,.015,.225,white);
        }
      }else{
        box(x,y+.019,z,.68,.038,.89,0xc3a379);
        for(let i=-1;i<=1;i++)tube(x+(i===0?.117:-.117),y+.053,z+i*.267,.139,.032,.234,0x3b3934,0,i*.19);
      }
    }else if(map.labels?.[c]==='시험 종'){
      box(x,y+.261,z,.87,.41,.54,steel);
      rod(x-.337,y+.485,z,x+.337,y+.485,z,.044,black);
      for(const d of [-1,1]){
        rod(x+d*.337,y+.474,z,x+d*.337,y+.673,z,.048,black);
        tube(x+d*.337,y+.702,z,.114,.123,.114,d<0?0x75d3ff:amber);
      }
      tube(x,y+.587,z,.241,.197,.241,amber);
      tube(x,y+.509,z,.311,.039,.311,amber);
    }else if(map.labels?.[c]==='손전등 받침'&&day===1&&site===1){
      box(x,y+.39,z,.74,.76,.24,steel);
      box(x,y+.473,z+.132,.636,.495,.034,black);
      part('box',x,y+.476,z+.168,.642,.503,.031,0x6fb4cc,0,0,0,'glass');
      for(let j=-2;j<=2;j++)for(const d of [-1,1])
        light(x+j*.109,y+.49+d*.033,z+.198,.086,.026,.026,0xffeda4,-d*.787);
      part('hoop',x+.167,y+.639,z+.204,.106,.106,.106,amber);
      rod(x-.384,y,z+.24,x-.384,y+.861,z+.24,.057,black);
      light(x-.384,y+.414,z+.24,.16,.09,.083,amber);
    }else if(map.labels?.[c]==='반사경'){
      for(const d of [-1,1])rod(x,y+.63,z,x+d*.27,y+.03,z+.16,.049,amber);
      rod(x,y+.63,z,x,y+.03,z-.29,.049,amber);
      part('disk',x,y+.725,z,.648,.648,1,0xeaffff,0,0,-.7,'lit');
      part('hoop',x,y+.725,z,.701,.701,.7,black,0,0,-.7);
    }else if(map.labels?.[c]==='빗물통'){
      box(x,y+.399,z,.676,.761,.566,0x17435f);
      for(const s of [-1,1])box(x,y+.399,z+s*.286,.597,.612,.021,0x2685ad);
      for(let n=0;n<5;n++)light(x-.189,y+.169+n*.108,z+.304,n%2?.093:.137,.019,.015,white);
      box(x,y+.807,z,.652,.078,.546,steel);
      tube(x,y+.863,z,.248,.097,.248,amber);
      rod(x+.158,y+.22,z,x+.42,y+.22,z,.094,steel);
      rod(x+.42,y+.22,z,x+.42,y+.09,z,.094,steel);
      light(x+.384,y+.295,z,.037,.172,.038,amber);
    }else if(map.labels?.[c]==='물받이'){
      box(x,y+.137,z,.501,.159,.428,amber);
      box(x,y+.217,z,.433,.023,.361,steel);
      const fast=map.wetSide??-1;
      for(const sign of [-1,1]){
        const px=x+sign*.343;
        rod(px,y+.924,z-.335,px,y+.924,z,.075,steel);
        rod(px,y+.924,z,px,y+.791,z,.075,steel);
        rod(px,y+.79,z,px,y+.053,z,sign===fast?.069:.025,0x53d1ff,'lit');
        box(px,y+.035,z,.165,.018,.264,0x329bc2);
      }
    }else if(map.labels?.[c]==='지렛대'){
      box(x+.29,y+.154,z,.325,.285,.484,steel);
      box(x+.281,y+.303,z+.079,.293,.018,.57,0xfff1ce);
      light(x+.27,y+.317,z+.313,.164,.014,.086,0x2386df);
      tube(x,y+.161,z,.303,.328,.303,amber,PI/2);
      box(x,y+.344,z,.95,.068,.249,wood);
      for(let n=0;n<9;n++)light(x+(n-4)*.101,y+.38,z+.083,.011,.01,.052,white);
      for(let n=0;n<5;n++)box(x+.284,y+.406+n*.06,z,.343,.054,.428,n%2?0x96acb0:steel);
    }else if(map.labels?.[c]==='송수관'){
      tube(x,y+.22,z,.47,.46,.47,steel);tube(x,y+.525,z,.093,.26,.093,black);
      part('hoop',x,y+.64,z,.666,.666,.68,red,0,0,-PI/2);
      for(const r of [0,PI/2])box(x,y+.64,z,.65,.064,.068,red,0,r);
    }else if(map.labels?.[c]==='이어폰'){
      // 파도표와 동그라미표가 붙은 두 보관함. 204번 쪽에서만 선이 손잡이에 걸려 있다.
      box(x,y+.32,z,.924,.626,.386,steel);
      for(const d of [-1,1]){
        const u=x+.218*d;
        box(u,y+.328,z+.196,.397,.486,.031,black);
        box(u,y+.497,z+.217,.321,.113,.022,0xffecc0);
        if(d<0){
          for(let i=0;i<4;i++)rod(u-.125+i*.062,y+.497+(i%2?.026:-.026),z+.235,
            u-.063+i*.062,y+.497+(i%2?-.026:.026),z+.235,.019,0x2676be);
        }else tube(u,y+.495,z+.238,.076,.026,.076,amber,0,0,PI/2);
        tube(u,y+.329,z+.247,.092,.085,.092,amber,0,0,PI/2);
        const top=y+(d<0?.393:.232);
        for(const sign of [-1,1]){
          rod(u,top,z+.267,u+sign*.114,y+.158,z+.267,.021,white);
          tube(u+sign*.114,y+.158,z+.267,.066,.059,.066,white,0,0,PI/2);
        }
      }
    }else if(map.labels?.[c]==='저울'){
      tube(x,y+.36,z,.09,.73,.09,black);box(x,y+.687,z,.85,.073,.083,amber,.19);
      for(const s of [-1,1]){
        tube(x+s*.33,y+.52+.07*s,z,.028,.32,.028,white);
        tube(x+s*.33,y+.35+.07*s,z,.29,.081,.29,0xe29a43);
      }
    }else if(day===1&&site===5&&c==='B'&&map.labels?.B==='안테나'){
      // 정면을 열어 둔 비상 수조. 오른쪽 통 위 고정축과 왼쪽 통은 옆면 그림과 같은 위치다.
      box(x,y+.054,z,.926,.096,.616,steel);
      box(x,y+.197,z-.291,.925,.327,.046,0x277b9b);
      for(const d of [-1,1])box(x+d*.449,y+.198,z,.045,.34,.609,steel);
      box(x+.256,y+.346,z,.193,.149,.251,0x8ce4cd);
      rod(x+.256,y+.391,z,x+.256,y+.475,z,.061,steel);
      light(x,y+.33,z+.281,.858,.015,.016,0x68dffc);
    }else if(map.labels?.[c]==='수조'&&day===9&&site===3&&c==='A'){
      // 세 수조는 부표와 수면을 각각 움직이므로 별도 모델로 조립한다.
    }else if(map.labels?.[c]==='수조'){
      tube(x,y+.23,z,.771,.5,.771,0x457b91);tube(x,y+.49,z,.79,.09,.79,white);
      tube(x,y+.538,z,.693,.03,.693,0x57d2ea);
    }else if(map.labels?.[c]==='도르래'){
      // 화물대 입구의 빗장과 노란 손줄. 같은 배치를 확대해서 조작한다.
      for(const d of [-1,1])box(x+d*.39,y+.569,z,.082,1.14,.146,steel);
      box(x,y+1.116,z,.897,.102,.151,steel);
      box(x-.106,y+.222,z,.319,.396,.141,black);
      box(x-.106,y+.262,z+.084,.114,.364,.045,amber);
      for(const [u,h] of [[0,.972],[-.106,.522]]){
        tube(x+u,y+h,z+.146,.186,.077,.186,steel,0,0,PI/2);
        light(x+u,y+h,z+.191,.058,.022,.058,amber,0,0,PI/2);
      }
      rod(x-.106,y+.514,z+.146,x-.106,y+.981,z+.146,.031,amber);
      rod(x+.101,y+.976,z+.146,x+.101,y+.554,z+.146,.031,amber);
      box(x+.101,y+.554,z+.146,.186,.057,.075,amber);
    }else if(map.labels?.[c]==='탐사정'){
      // 연못에 띄우기 전, 두 부력통 사이의 송수파기가 보이는 소형 탐사정.
      box(x,y+.067,z,.89,.11,.94,0x164961);
      for(const side of [-1,1]){
        box(x+side*.242,y+.181,z,.141,.149,.694,amber);
        tube(x+side*.242,y+.18,z+.345,.141,.147,.142,amber);
        box(x+side*.242,y+.191,z-.277,.149,.165,.062,black);
      }
      box(x,y+.253,z,.582,.068,.34,white);
      tube(x,y+.172,z+.074,.106,.144,.106,black);
      box(x,y+.354,z,.247,.151,.237,steel);
      light(x,y+.368,z+.123,.123,.05,.022,0x7cf6ff);
      rod(x-.105,y+.4,z-.071,x-.105,y+.574,z-.071,.024,black);
      light(x-.105,y+.583,z-.071,.049,.048,.05,amber);
    }else if(map.duty&&c==='B'){
      // 복도 녹음함. 두 줄의 파형이 장비 화면과 같은 색 순서로 놓인다.
      box(x,y+.35,z,.22,.7,.178,black);
      box(x,y+.688,z,.796,.58,.21,0x294355);
      for(const sign of [-1,1]){
        const f=z+sign*.115;
        box(x,y+.73,f,.706,.346,.021,black);
        for(let i=0;i<2;i++){
          for(let j=-5;j<6;j++){
            const high=j===-3+i*2||j===1+i*2;
            light(x+sign*j*.055,y+.804-i*.143,f+sign*.018,.024,high?.12:.02+.038*Math.abs(Math.cos(j*7.6)),.014,i?amber:0x78e4d0);
          }
          tube(x+sign*(i-.5)*.512,y+.484,f+sign*.027,.072,.064,.072,steel,PI/2);
        }
        light(x,y+.482,f+sign*.023,.211,.023,.012,0xff7c68);
      }
    }else if(map.duty&&c==='C'){
      for(const d of [-1,1])box(x+.394*d,y+.49,z,.074,.98,.104,steel);
      box(x,y+.981,z,.86,.08,.104,steel);
      box(x-.08,y+.47,z,.551,.916,.062,wood);
      light(x+.17,y+.482,z,.049,.056,.142,amber);
      box(x+.188,y+.162,z-.122,.514,.243,.079,0x69452c);
      light(x+.26,y+.605,z,.044,.514,.028,0xc0e9ff);
    }else if(map.labels?.[c]==='탐사차'||map.skid&&c==='B'||map.duty&&c==='A'){
      box(x,y+.198,z,.46,.23,.64,amber);
      for(const s of [-1,1])for(const d of [-1,1])tube(x+s*.28,y+.15,z+d*.245,.24,.139,.24,black,PI/2);
      tube(x,y+.414,z,.061,.38,.061,steel);box(x,y+.61,z,.264,.13,.18,white);
      light(x,y+.61,z+.095,.141,.072,.02,0x7cf6ff);
      if(map.ticketScan&&c==='A'){
        // 카메라 왼편의 작은 등과 판 옆으로 넘어가는 관절. 뒤에는 학생표 일곱 묶음.
        rod(x-.12,y+.59,z,x-.265,y+.55,z+.084,.038,steel);
        rod(x-.265,y+.55,z+.084,x-.301,y+.7,z+.113,.034,steel);
        box(x-.301,y+.707,z+.115,.121,.085,.076,black);
        light(x-.301,y+.707,z+.156,.084,.062,.014,0xffdf92);
        for(const side of [-1,1])box(x+side*.32,y+.52,z-.367,.038,1.028,.042,steel);
        box(x,y+.915,z-.362,.738,.311,.051,0x2b586b);
        for(let i=-3;i<=3;i++){
          box(x+i*.09+.008,y+.966,z-.33,.067,.14,.014,0x8ebbc5);
          box(x+i*.09-.008,y+.882,z-.314,.071,.132,.014,0xe5dbb7);
          box(x+i*.09-.008,y+.885,z-.303,.055,.02,.007,0x367287);
        }
      }
      if(map.skid&&c==='B'){
        // 노란 차체 뒤쪽에 접어 둔 롤러와 양쪽 지지대.
        for(const d of [-1,1])rod(x+d*.162,y+.30,z-.19,x+d*.162,y+.496,z-.23,.058,steel);
        rod(x-.204,y+.504,z-.23,x+.204,y+.504,z-.23,.13,black);
        rod(x-.084,y+.504,z-.23,x+.084,y+.504,z-.23,.133,0x73f1d2,'lit');
      }
    }else{
      const station=c==='A';
      box(x,y+.35,z,.655,.7,.476,station?0x4b687b:0xb57934);
      box(x,y+.72,z,.735,.083,.561,black);
      light(x,y+.774,z,.446,.026,.223,station?dye:0xa4eaff);
      for(let i=0;i<4;i++)box(x,y+.21+i*.073,z+.24,.417,.033,.043,black);
      if(!station){
        rod(x-.23,y+.67,z,x-.23,y+1,z-.16,.053,steel);
        b.rock(x-.23,y+1,z-.16,.177,.19,.171,red);
      }
    }
  }
  // 원래 막힌 방향으로 두 줄이 벌어진다. 남는 표면은 수단마다 모양이 달라 색 없이도 읽힌다.
  function repair(b,rows,x,y,z,old,how){
    const {box,light,rock,part}=b;
    const path=c=>c&&!'#~X!'.includes(c);
    const vertical=path(rows[z-1]?.[x])&&path(rows[z+1]?.[x]);
    const key=x+','+z,pattern=how==='trace'?'trail':how==='board'?'bridge':old==='!'?'brace':old==='X'?'clear':'ice';
    const color=({trail:0xffcd71,bridge:0xffdf93,brace:0x92f4ae,clear:0xffcc6c,ice:0x9ffff9})[pattern];
    if(arrived&&!built.has(key))flashes.push({x,y:walkAt(x,z),z,vertical,color,start:elapsed});
    const geo=(u,v,h,w,d,th,c,angle=0,lit=false)=>{
      const a=vertical?u:v,k=vertical?v:-u;
      (lit?light:box)(x+a,y+h,z+k,w,th,d,c,0,angle+(vertical?0:PI/2));
    };
    if(pattern==='trail'){
      geo(0,0,.009,.91,.99,.017,0xc5b390);
      for(let j=0;j<3;j++){
        const s=j%2?1:-1,u=s*.126,v=(j-1)*.323;
        // 밑창과 뒤축을 나누고 진흙이 번진 가장자리를 남긴다.
        for(const [offset,w,d] of [[-.05,.172,.181],[.108,.131,.078]]){
          const X=vertical?u:v+offset,Z=vertical?v+offset:-u;
          part('tube',x+X,y+.019,z+Z,w*1.24,.005,d*1.21,0x817963,0,(vertical?0:PI/2)-.12*s);
          part('tube',x+X,y+.024,z+Z,w,.006,d,0x213d49,0,(vertical?0:PI/2)-.12*s);
        }
        geo(u,v-.069,.028,.11,.022,.004,0x9bc6bc,-.12*s,true);
      }
      for(const s of [-1,1])for(const sign of [-1,1])geo(s*.405,sign*.289,.039,.047,.212,.043,color,0,true);
    }else if(pattern==='ice'){
      box(x,y+.035,z,.967,.062,.968,0x59bad3);
      for(let j=0;j<3;j++)geo(0,0,.074+j*.001,.65,.058,.007,0xf2fff8,PI*j/3,true);
      for(const i of [-1,1]){
        geo(i*.422,0,.07,.077,.89,.024,color,0,true);
        geo(i*.219,.258*i,.073,.083,.17,.008,0xa4edff,.62,true);
      }
    }else if(pattern==='bridge'){
      for(let j=-2;j<=2;j++)geo(0,j*.183,.045,.844,.15,.074,0xd4a76c);
      for(const s of [-1,1]){
        geo(s*.28,0,.094,.043,.912,.021,steel);
        for(const k of [-1,1])geo(s*.28,k*.365,.11,.105,.107,.02,color,0,true);
      }
    }else if(pattern==='brace'){
      geo(0,0,.033,.96,.96,.061,0x296052);
      for(let j=-2;j<=2;j++)geo(0,j*.175,.064,.837,.127,.007,0x4e8c83);
      for(const i of [-1,1]){
        geo(i*.317,0,.071,.068,.916,.023,color,0,true);
        for(const k of [-1,1])geo(i*.32,k*.35,.091,.132,.078,.026,0xf1f6df);
      }
      // 발판의 주황색 진동 파형이 평평한 두 줄로 바뀐다.
      for(const i of [-1,1])geo(0,i*.09,.08,.416,.079,.009,0xe4fff1,0,true);
    }else{
      geo(0,0,.032,.97,.98,.064,0x927058);
      for(const i of [-1,1]){
        geo(i*.295,0,.073,.054,.923,.015,color,0,true);
        for(let j=-1;j<=1;j++){
          const u=i*.419,v=j*.282;
          rock(x+(vertical?u:v),y+.11,z+(vertical?v:-u),.14,.17,.208,0x554d48,.47,vertical?.19:1.43);
        }
      }
      for(let i=-1;i<=1;i++)geo(0,i*.235,.07,.302,.037,.01,0xc6986d);
    }
  }
  function showOpenings(){
    if(!opening||!flashes.length)return;
    let count=0;
    for(let j=flashes.length-1;j>=0;j--){
      const f=flashes[j],t=(elapsed-f.start)/1.06;
      if(t>=1){flashes.splice(j,1);continue;}
      const r=.43*(1-(1-t)**3),Y=f.y+.036+.17*Math.sin(PI*t);
      for(const sign of [-1,1]){
        dummy.position.set(f.x+(f.vertical?sign*r:0),Y,f.z+(f.vertical?0:sign*r));
        dummy.rotation.set(0,f.vertical?0:PI/2,0);
        dummy.scale.set(.093*(1-t*t),.056,.87*(1-t*t));dummy.updateMatrix();
        opening.setMatrixAt(count,dummy.matrix);opening.setColorAt(count++,new T.Color(f.color));
      }
    }
    opening.count=count;opening.visible=count>0;
    if(count){opening.instanceMatrix.needsUpdate=true;opening.instanceColor.needsUpdate=true;}
  }
  function board(rows){
    terrain?.dispose();
    const f=actorState?.floor||actorState?.solvedFloor||((map.skid||map.deskBell)&&{q:platform.start(map,actorState)});
    const b=batch(),{box,part,rock,light,rod}=b;
    const pineWall=[1,2,5,11,12,13].includes(day),port=day===7||day===8;
    function blocksDrone(x,z){
      if(!drone)return false;
      const [a,b]=map.marks?.['@']||[1,h-2],dx=drone.ox-a,dz=drone.oz-b;
      return Math.abs((x-a)*dz-(z-b)*dx)<Math.hypot(dx,dz)*.95;
    }
    for(let z=0;z<h;z++)for(let x=0;x<w;x++){
      const c=rows[z]?.[x]??'.',old=map.tiles[z]?.[x],id=x+z*w,n=rand(id),y=at(x,z);
      const isPool=c==='~'||c==='=',top=isPool?y-.088:y;
      const dry=c==='.'||c==='@';
      const custom=f&&platform?.hide(x,z,map,actorState,f.q);
      if(!(custom&&platform.height))box(x,top*.5-.19,z,.996,top+.38,.996,shade(floor,.918+n*.14));
      if(custom)continue;
      if(map.skid&&x===map.marks.B[0]&&z===map.marks.B[1]-1&&c==='#'){
        // 점검구 너머가 서쪽 끝이다. 벽은 낮은 로봇만 지날 수 있다.
        const y0=at(x,z+1);
        box(x,y0+.02,z,.99,.056,.998,steel);
        for(const d of [-1,1]){
          box(x+d*.424,y0+.419,z,.146,.795,.934,stone);
          light(x+d*.264,y0+.055,z,.05,.034,.988,0xffb746);
        }
        box(x,y0+.864,z,.994,.151,.952,steel);
        for(let i=-1;i<=1;i++)light(x+i*.23,y0+.868,z+.486,.11,.041,.029,0xffbd60);
        continue;
      }
      if(map.wetRail&&x===map.marks.A[0]-1&&z===map.marks.A[1]&&c==='#'){
        // 1-3 서쪽 돌담. 주황 끈은 난간에 걸려 있고 물받이를 이으면 앞쪽 턱만 드러난다.
        const Y=at(x+1,z),tag=z-.24,X=x+.133;
        box(x-.31,Y+.416,z,.34,.88,.99,0x354953);
        for(const d of [-1,1])rod(X,Y+.15,z+.43*d,X,Y+.813,z+.43*d,.055,steel);
        rod(X,Y+.813,z-.51,X,Y+.813,z+.51,.063,0xb6c8c8);
        box(X,Y+.127,z,.69,.115,.986,0x215f7c);
        for(let i=-2;i<=2;i++)light(X+.1,Y+.188,z+i*.18,.045,.009,.22,0x5eafc0);
        rod(X,Y+.812,tag+.096,X+.03,Y+.59,tag,.025,0xffad38,'lit');
        box(X+.027,Y+.49,tag,.027,.214,.32,0xf4b456);
        light(X+.045,Y+.49,tag,.012,.185,.292,0xffefc1);
        light(X+.054,Y+.545,tag,.009,.03,.221,0x198994);
        box(X+.227,Y+.199,z-.246,.193,.075,.497,0x647982);
        box(X+.227,Y+.171,z+.242,.193,.064,.485,0x53707e);
        if(!actorState.visited.includes('B')){
          for(let i=-2;i<=2;i++)rod(X+.215,Y+.94,z+.165*i,X+.24,Y+.176,z+.165*i,.085,0x5cc9f1,'lit');
        }
        continue;
      }
      if(dry&&(repairs[x+','+z]||'~X!='.includes(old))){
        repair(b,rows,x,y,z,old,repairs[x+','+z]);
      }else if(c==='#'){
        const H=.37+n*.18,slab=shade(stone,.85+n*.24);
        b.shadow(x+.076,y+.016,z+.095,1.29,1.23);
        if(drone?.card&&z===0&&Math.abs(x-drone.X)<1.4){
          // 북쪽은 통행할 수 없는 낮은 돌턱. 돌 홈과 받침 레일을 가리는 바위를 치운다.
          box(x,y+.043,z,.99,.14,.99,slab);
          box(x,.163,z+.21,.99,.098,.18,steel);
          light(x,.222,z+.21,.71,.025,.113,x===map.marks.B[0]?0x65ecca:amber);
        }else if(pineWall){
          box(x,y+.13,z,.96,.29,.96,slab);
          rock(x,y+H*.64,z,1.14,H*1.45,1.11,shade(stone,.93+n*.34),.12,n);
          if(n>.82&&x!==0&&z!==h-1&&!blocksDrone(x,z))pine(b,x,y+H,z,.33+.22*n,id);
          else if(n<.35)rock(x+.21,y+H+.042,z-.2,.56,.36,.61,day===12?0x666666:0x597b59);
        }else if(port){
          box(x,y+H*.5,z,.955,H,.955,slab);
          for(const i of [-1,1])box(x+i*.29,y+H*.52,z,.08,H+.043,.986,shade(slab,1.65));
        }else{
          box(x,y+H*.5,z,.966,H,.963,slab);
          box(x,y+H,z,.947,.084,.952,shade(slab,1.38));
          if(n>.76)for(let i=-1;i<=1;i++)box(x,y+H+.051,z+i*.123,.575,.023,.068,shade(slab,.47));
        }
      }else if(isPool){
        const a=c==='~',Y=a?.133:y;
        box(x,Y-.02,z,1,.119,1,a?0x247bac:0x59acb8);
        for(let i=0;i<3;i++)light(x+(i%2-.5)*.216,Y+.047,z+(i-1)*.235,.235+rand(i+id)*.32,.01,.041,a?0xa8ecff:0xc3f4da,0,.18);
        if(a)for(const s of [-1,1])box(x+s*.43,Y+.06,z,.052,.08,.97,0xe5f9ff);
      }else if(c==='X'){
        for(let i=0;i<6;i++){
          const a=2*PI*i/5,r=i===5?0:.29;
          rock(x+r*Math.sin(a),y+(i===5?.379:.21),z+r*Math.cos(a),.49,.43,.51,shade(0x645550,.81+rand(id+i)*.61),i,n);
        }
        for(const s of [-1,1])box(x,y+.646+s*.028,z,.83,.07,.127,s>0?0xff962e:amber,0,s*PI/4);
      }else if(c==='!'){
        box(x,y+.035,z,.969,.071,.969,0x833d37);
        for(let i=0;i<5;i++){
          const ax=x+(i-2.5)*.18,bx=ax+.18;
          rod(ax,y+.086,z+(i%2-.5)*.236,bx,y+.086,z-(i%2-.5)*.236,.067,0xff9955,'lit');
        }
        for(const s of [-1,1])light(x,y+.082,z+s*.357,.68,.022,.061,0xff6744);
      }else if(dry){
        if([2,8,13].includes(day)){
          for(const s of [-1,1])box(x,y+.002,z+s*.177,.98,.006,.015,shade(floor,.64));
        }else if(n>.73&&pineWall){
          for(let j=0;j<3;j++)rock(x+.21+j*.084,y+.012,z+.195+rand(j+id)*.16,.097,.028,.063,shade(stone,.98+j*.39),0,n*3);
        }else if(n<.28){
          box(x-.26,y+.005,z-.253,.19,.007,.021,shade(floor,.82),0,n*6);
        }
        for(const [dx,dz] of [[0,-1],[-1,0]]){
          if(rows[z+dz]?.[x+dx]==='#')box(x+dx*.44,y+.008,z+dz*.44,dx?.12:.969,.009,dz?.12:.969,shade(floor,.75));
        }
      }
    }
    if(kit)b.restPlayer=kit.place;
    if(f)platform?.draw(b,at,map,actorState,f.q);
    terrain=b.finish();
    built=new Set(Object.keys(repairs));
  }
  function markersAtStart(){
    for(let z=0;z<h;z++)for(let x=0;x<w;x++){
      const c=map.tiles[z][x],cfg=pins[c];if(!cfg)continue;
      const [color,name]=cfg,label=String(map.labels?.[c]||name);
      const tag=badge(label,color),focus=badge(label,amber,true);
      const hoop=new T.Mesh(shapes.hoop,keep(new T.MeshBasicMaterial({color,toneMapped:false})));
      hoop.rotation.x=-PI/2;scene.add(hoop);
      const pinsHere=new Map([[label,focus]]);
      markers.push({x,z,c,color,tag,focus,hoop,label,model:null,pinsHere});
    }
    // 장비를 밟으면 그 옆에 서서 보도록 인물과 장비를 나누어 둔다.
    for(const pin of markers){
      pin.model=new T.Group();scene.add(pin.model);
      const b=batch(pin.model);equipment(b,pin.c,0,0,0);keep(b.finish());
      if(map.exhibit&&(pin.c==='A'||site===1&&pin.c==='B'))pin.exhibit=modelStand({T,batch,keep},pin,map);
      if(day===1&&site===5&&pin.c==='B'&&map.labels?.B==='안테나'){
        pin.mast=new T.Group();pin.mast.name='산장 · 수신 안테나';
        pin.mast.position.set(.256,.475,0);pin.model.add(pin.mast);
        const m=batch(pin.mast);
        m.box(-.256,0,0,.76,.048,.117,steel);
        m.box(-.512,-.043,0,.185,.06,.205,black);
        m.rod(-.256,0,0,-.256,.55,0,.04,white);
        for(let i=0;i<2;i++)m.box(-.256,.32+.144*i,0,.246+.17*i,.027,.03,white);
        m.light(-.256,.553,0,.069,.068,.066,amber);keep(m.finish());
        pin.drum=new T.Group();pin.drum.name='산장 · 노란 부력통';pin.model.add(pin.drum);
        const cup=batch(pin.drum);
        cup.box(0,0,0,.197,.144,.258,amber);cup.box(-.102,0,0,.027,.059,.074,black);
        for(const x of [-.061,.061])cup.box(x,0,0,.024,.15,.265,0xa66631);
        keep(cup.finish());
      }
      if(map.stair&&pin.c==='A'){
        const add=(name,draw)=>{
          const group=new T.Group(),p=batch(group);group.name=name;
          draw(p);keep(p.finish());pin.model.add(group);return group;
        };
        pin.outlet=add('홈통의 파란 관',p=>{
          p.rod(0,.935,-.254,0,.935,-.069,.057,0x329ad9);
          p.tube(0,.881,-.069,.136,.073,.136,amber);
        });
        pin.spill=add('마지막 계단을 가린 물살',p=>{
          for(let i=-1;i<=1;i++){
            p.rod(.025*i,.866,-.069,.047*i,.248,-.066,.021,0x66dafe,'lit');
            p.rod(.047*i,.248,-.066,.082*i,.083,.33,.027,0x499fd8);
          }
        });
        pin.downpipe=add('계단 배수관 두 개',p=>{
          for(let i=0;i<2;i++){
            const x=i*.219,y=.71-i*.229;
            p.tube(x,y,-.069,.137,.068,.137,0x50b7e6);
            p.rod(x,y,-.069,x+.219,y-.13,-.069,.048,0x327daa);
            p.rod(x+.219,y-.13,-.069,x+.219,y-.21,-.069,.029,0x6df7cc,'lit');
          }
          p.rod(0,.854,-.069,0,.706,-.069,.035,0x66dafe,'lit');
        });
      }
      if(day===9&&site===3&&pin.c==='A')fountain=installFountain({T,pin,map,scene,batch,keep,at});
      if(day===4&&site===4&&pin.c==='B'){
        // 북쪽 통로에서 로봇 뒤로 보이는 꽃집 호출벨. 다가가기 전부터 꽃술이 깜박인다.
        const bell=new T.Group();pin.model.add(bell);
        bell.rotation.y=1.32;bell.position.set(.111,.185,.04);
        const pole=batch(bell);
        pole.box(-.315,.389,-.25,.082,1.15,.083,0x31564d);
        pole.box(-.315,.769,-.25,.105,.548,.535,0x193541);
        pole.box(-.249,.583,-.25,.045,.027,.257,0x70b684);
        for(let j=0;j<6;j++){
          const a=j*PI/3;
          pole.rock(-.249,.83+.133*Math.sin(a),-.25+.133*Math.cos(a),.089,.176,.173,0xff7659);
        }
        pole.rock(-.211,.83,-.25,.096,.174,.174,0x9a4724);
        keep(pole.finish());
        pin.flower=new T.Group();pin.flower.name='꽃집 호출등';bell.add(pin.flower);
        const lamp=batch(pin.flower);
        lamp.part('rock',-.186,.83,-.25,.125,.214,.214,0xffec7a,0,0,0,'lit');
        lamp.light(-.315,1.048,-.25,.108,.026,.383,0xffec7a);
        keep(lamp.finish());
      }
    }
  }
  // 8일의 물건은 애니메이션 뒤에 손목 좌표를 읽는다. 빌린 학생의 본에는 노드를 추가하지 않는다.
  function makePlayerKit(){
    const object=(name,draw)=>{
      const node=new T.Group();node.name=name;node.visible=false;scene.add(node);
      const pieces=batch(node);draw(pieces);keep(pieces.finish());return node;
    };
    const player=object('파란 테이프와 노란 이어폰',packPlayer);
    const sleeve=object('겨울의 소매',playerSleeve);player.add(sleeve);
    const paper=site===1?object('식판 아래 쪽지',trayPaper):null;
    const hand=new T.Vector3(),offset=new T.Vector3(),rest=new T.Vector3();
    const place=(x,y,z)=>rest.set(x,y,z);
    function held(node,a,dy,dz){
      const wrist=a.inst?.bones?.[BI.rightHand];
      if(wrist)wrist.getWorldPosition(hand);
      else a.node.localToWorld(hand.set(-.261,.34,.055));
      node.quaternion.copy(a.node.quaternion);
      node.position.copy(hand).add(offset.set(0,dy,dz).applyQuaternion(node.quaternion));
      node.rotateY(PI);
    }
    function carry(s,q){
      return !site?q?.done&&!prop.userData.inspect:
        !!(map.earbuds||q?.pair)&&(!q?.stage||q.done);
    }
    function show(s,q,cam,holding){
      const desk=site?q?.stage&&q.pair&&!q.done:prop.userData.inspect;
      const close=holding&&!hero.node.visible;
      player.visible=!!(desk||holding);sleeve.visible=!!close;
      if(desk){
        player.position.copy(rest);player.rotation.set(0,0,0);player.scale.setScalar(1);
      }else if(close){
        // 카메라가 몸을 숨긴 1인칭. 걷는 박자에 맞춰 화면 오른쪽 아래로 손을 올린다.
        const depth=.24,r=depth*Math.tan(cam.fov*PI/360);
        const motion=Math.sin(4*PI*pace)*weight;
        player.position.set(.59*r*cam.aspect,(-.458+.032*motion)*r,-depth);
        player.position.applyMatrix4(cam.matrixWorld);player.quaternion.copy(cam.quaternion);
        player.rotateX(1.02);player.rotateZ(-.18);player.scale.setScalar(r*Math.min(.67,.79*cam.aspect));
      }else if(holding){
        held(player,hero,.053,.037);player.scale.setScalar(.53);
      }
      if(paper){
        paper.visible=!!(holding&&ally.id===13&&ally.node.visible);
        if(paper.visible)held(paper,ally,.026,.047);
      }
    }
    return {place,carry,show};
  }
  function student(id){
    const c=id===0?chars?._hostBody:chars?._chars?.[id],inst=c?.inst;
    if(inst?.root&&inst.applyPose&&chars?._clips?.idle){
      const node=inst.root;
      saved.push({node,c,inst,parent:node.parent,pos:node.position.clone(),rot:node.quaternion.clone(),
        scale:node.scale.clone(),visible:node.visible,phone:c.phone?.visible,hips:inst.hipsOffset?.clone(),
        bones:inst.bones?.map(b=>b?[b.position.clone(),b.quaternion.clone()]:null)});
      if(c.phone)c.phone.visible=false;
      inst.hipsOffset?.set(0,0,0);node.scale.setScalar(.67*(c.mscale||1));scene.add(node);
      return {node,inst,id,idle:newPose(),walk:newPose()};
    }
    // 모델을 읽지 못했을 때도 방향과 걸음이 보이도록 작은 배낭 등산객을 준비한다.
    const node=new T.Group(),legs=[];scene.add(node);
    const b=batch(node),coat=[0xf58f32,0xb64859,0x537299,0x49776c,0xc4a36c,0x73588c,0x326377][id%7];
    b.tube(0,.523,0,.426,.452,.366,coat);b.rock(0,.846,0,.457,.446,.432,0xffc9a4);
    b.rock(0,.967,-.043,.531,.47,.536,id===1?0x9f3349:black);
    b.box(0,.579,-.192,.359,.402,.208,steel);b.box(0,.57,-.3,.236,.043,.027,white);
    for(const s of [-1,1]){
      b.rod(s*.168,.65,0,s*.261,.34,.055,.125,coat);
      b.rock(s*.084,.864,.193,.046,.071,.045,black);
      const leg=new T.Group();node.add(leg);leg.position.set(s*.096,.36,0);
      const a=batch(leg);a.box(0,-.14,0,.13,.314,.144,steel);a.box(0,-.299,.038,.139,.108,.227,black);
      keep(a.finish());legs.push(leg);
    }
    keep(b.finish());return {node,legs,id};
  }
  function working(a,motion,amount){
    const q=a.idle.q,model=(a.id===0?chars._hostBody:chars._chars[a.id]).model;
    const scale=a.node.scale.x;
    if(motion==='sit'&&platform?.sit)return platform.sit(a,model,amount,chars._ikArm);
    if(motion==='count'&&platform?.poseHand)return platform.poseHand(a,model,amount,chars._ikArm);
    if(motion==='hold'){
      chars._ikArm?.(a.idle,model,'right',-.197/scale,.678/scale,.238/scale,-.61,-1,-.3,1);
    }else if(motion==='team'||motion==='cover'){
      const [tx,ty,tz]=a.target;
      const {position,rotation}=a.node,dx=tx-position.x,dz=tz-position.z;
      const u=Math.cos(rotation.y),v=Math.sin(rotation.y);
      const nearX=(dx*u-dz*v)/scale,nearZ=(dx*v+dz*u)/scale;
      const sides=motion==='cover'?[nearX>0?1:-1]:[-1,1];
      rotX(q,BI.spine,.19*amount);
      for(const d of sides)chars._ikArm?.(a.idle,model,d>0?'left':'right',nearX+(motion==='team'?d*.069/scale:0),
        (ty-position.y)/scale,nearZ-.029,d*.61,-1,-.3,amount);
    }else if(motion==='listen'||motion==='wave'){
      const listen=motion==='listen';
      const upper=BI.rightUpperArm,lower=BI.rightLowerArm;
      aimBone(q,upper,model.restDir.subarray(upper*3),listen?-.55:-.73,listen?-.65:.57,.41,amount);
      aimBone(q,lower,model.restDir.subarray(lower*3),listen?.47:.36*Math.sin(7*elapsed),1,listen?-.21:.12,amount);
      rotZ(q,BI.head,(listen?.145:.08)*amount);
    }else if(motion==='cart'){
      const row=map.marks.A[1],west=map.marks.A[0];
      const y=Math.max(at(west,row-1),at(west+1,row-1))+.67;
      rotX(q,BI.spine,.26*amount);
      for(const d of [-1,1])chars._ikArm?.(a.idle,model,d>0?'left':'right',d*.146/scale,
        (y-a.node.position.y)/scale,(a.node.position.z-row+.526)/scale,d*.56,-1,-.2,amount);
    }else if(motion==='balance'){
      const [cx,cz]=map.marks.F;
      const slope=(walkAt(cx+1,cz)-walkAt(cx-1,cz))*.5;
      rotZ(q,BI.spine,clamp(-slope*2,-.18,.18)*amount);
      for(const d of [-1,1]){
        const k=BI[d>0?'leftUpperArm':'rightUpperArm'];
        aimBone(q,k,model.restDir.subarray(k*3,k*3+3),d,-.33+d*slope,.2,amount);
      }
    }else if(motion==='lift'){
      rotX(q,BI.spine,.29*amount);
      rotX(q,BI.head,.17*amount);
      chars._ikArm?.(a.idle,model,'right',-.09,.98,.44,-.5,-1,-.1,amount);
    }
  }
  function pose(a,x,y,z,angle,visible,move,motion='',amount=1){
    const {node,inst,id}=a;node.visible=visible;
    if(!visible)return;
    node.position.set(x,y,z);node.rotation.set(0,angle,0);
    if(inst){
      const clips=chars._clips;
      sampleClip(clips.idle,elapsed+id*.233,a.idle);
      if(move>.007&&clips.walk){
        sampleClip(clips.walk,(pace%1)*clips.walk.duration,a.walk);
        poseMix(a.idle,a.walk,move);
      }
      if(motion&&amount>0)working(a,motion,amount);
      inst.applyPose(a.idle);inst.commit();
    }else{
      a.legs[0].rotation.x=Math.sin(2*PI*pace)*move*.58;a.legs[1].rotation.x=-a.legs[0].rotation.x;
    }
  }
  function particleLayer(){
    const rainy=weather==='rain'||weather==='spray',n=rainy?238:91;
    const positions=new Float32Array(n*3),geometry=keep(new T.BufferGeometry());
    for(let j=0;j<n;j++)drift.push([rand(1001+j),rand(901+j),rand(j+451),rand(j+63)]);
    geometry.setAttribute('position',new T.BufferAttribute(positions,3));
    const mat=keep(new T.PointsMaterial({size:rainy?.034:.049,color:rainy?0xbfeaff:weather==='leaf'?0xffcc67:0xfff0cc,
      transparent:true,opacity:rainy?.55:.6,depthWrite:false,toneMapped:false}));
    flakes=new T.Points(geometry,mat);flakes.frustumCulled=false;scene.add(flakes);
  }
  // 동료의 실제 모델을 현재 장면에 빌려온다. F에서 따라오던 사람이면 그 모델을 그대로 쓴다.
  function companions(s,e,actors){
    const seen=new Set();
    for(const p of actors||[]){
      let a=friends.get(p.id);
      if(!a){
        a=ally.id===p.id?ally:student(p.id);
        friends.set(p.id,a);
      }
      seen.add(p.id);
      const node=a.node,pos=node.position;
      const d=Math.hypot(pos.x-p.x,pos.z-p.z);
      const instant=!a.placed||d>2.6;
      const u=instant?1:e;
      const x=lerp(pos.x,p.x,u),z=lerp(pos.z,p.z,u);
      const y=lerp(pos.y,walkAt(Math.round(p.x),Math.round(p.z)),u);
      const close=s.mode==='first'&&Math.hypot(px-x,pz-z)<.49;
      const moving=instant?0:clamp(d*3,0,1);
      const rotation=instant?p.angle:node.rotation.y+Math.atan2(Math.sin(p.angle-node.rotation.y),Math.cos(p.angle-node.rotation.y))*u;
      a.target=p.target;
      const grip=p.id===1&&actionGrip?.partner;
      if(grip)a.target=grip;
      pose(a,x,y,z,rotation,!close,moving,grip?'team':p.work||'',1-moving);
      a.placed=true;
    }
    for(const [id,a] of friends)if(!seen.has(id)){
      if(a!==ally)a.node.visible=false;
      a.placed=false;
    }
    return seen.has(ally.id);
  }
  function set(next){
    clear();map=next;if(!map)return;
    ({w,h,day,site}=map);cx=(w-1)*.5;cz=(h-1)*.5;level=map.level||[];
    [sky,sun,floor,stone,accent,weather]=colors[day-1]||colors[0];
    scene=new T.Scene();over=new T.OrthographicCamera(-1,1,1,-1,.05,115);
    first=new T.PerspectiveCamera(70,1,.034,93);first.rotation.order='YXZ';
    shapes={
      box:keep(new T.BoxGeometry(1,1,1)),tube:keep(new T.CylinderGeometry(.5,.5,1,10)),
      cone:keep(new T.ConeGeometry(.5,1,7)),rock:keep(new T.DodecahedronGeometry(.5,0)),
      disk:keep(new T.CircleGeometry(.5,24)),hoop:keep(new T.TorusGeometry(.462,.039,6,24)),
      dish:keep(new T.CylinderGeometry(.5,.16,1,12)),panel:keep(new T.PlaneGeometry(1,1))
    };
    mats={
      solid:keep(new T.MeshLambertMaterial({flatShading:true})),
      lit:keep(new T.MeshBasicMaterial({toneMapped:false})),
      glass:keep(new T.MeshLambertMaterial({transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false})),
      shadow:keep(new T.MeshBasicMaterial({transparent:true,opacity:.26,depthWrite:false}))
    };
    const ambient=new T.HemisphereLight(day===9?0xb9e5ff:0xe9f6ff,0x87776e,1.82);
    const key=new T.DirectionalLight(sun,2.02);key.position.set(-6,9,3);
    const rim=new T.DirectionalLight(0xa3e6fd,.83);rim.position.set(5,4,-8);scene.add(ambient,key,rim);
    scenery();particleLayer();markersAtStart();
    propAction=floorFor(map);
    if(propAction?.build){
      prop=new T.Group();prop.visible=false;scene.add(prop);
      const moving=batch(prop);
      propAction.build(moving,(name,build)=>{
        const part=new T.Group();part.name=name;prop.add(part);
        const layer=batch(part);build(layer);keep(layer.finish());
      });
      keep(moving.finish());
    }
    if(day===8&&site<2)kit=makePlayerKit();
    hero=student(0);ally=student(({도윤:22,민서:13,리안:1})[map.labels?.F]||1);
    const halos=keep(new T.MeshBasicMaterial({color:0xfff3ad,toneMapped:false}));
    opening=keep(new T.InstancedMesh(shapes.box,mats.lit,w*h*2));
    opening.name='opened-lanes';opening.count=0;opening.visible=false;opening.frustumCulled=false;
    scene.add(opening);
    ring=new T.Mesh(shapes.hoop,halos);ring.rotation.x=-PI/2;ring.scale.setScalar(.84);scene.add(ring);
    arrow=new T.Mesh(shapes.cone,halos);arrow.scale.set(.33,.34,.16);scene.add(arrow);
    for(let i=0;i<24;i++){
      const q=new T.Mesh(shapes.box,keep(new T.MeshBasicMaterial({color:0xbaeef8,transparent:true,opacity:.54,depthWrite:false,toneMapped:false})));
      q.visible=false;scene.add(q);waves.push(q);
    }
  }
  function camera(s,W,H,bob,dt){
    const ratio=W/H,top=Math.min(H*.24,80),bottom=Math.min(H*.33,112);
    const firstPerson=s.mode==='first',center=(H+top-bottom)*.5;
    let cam=firstPerson?first:over;
    if(firstPerson){
      first.fov=ratio<.88?85:drone?82:76;first.aspect=ratio;
      first.position.set(px,py+1.034+bob,pz);
      let pitch=-.201;
      const stop=s.tiles[s.z][s.x];
      if(s.floor?.focus===s.focus&&s.floor.balance){
        pitch=-.65;first.fov=Math.max(first.fov,86);
      }else if(s.floor?.point[0]===s.x&&s.floor.point[1]===s.z&&s.floor.focus==='A'){
        const ease=clamp(1-Math.hypot(px-s.x,pz-s.z)*2,0,1);
        const panel=platform.key==='13-4'&&s.floor.q.fixed===4;
        const headset=platform.key==='10-5',mirror=platform.key==='12-1';
        first.fov=Math.max(first.fov,84);
        const depth=panel?.45:headset||mirror?.52:.24;
        first.position.x-=Math.sin(yaw)*depth*ease;first.position.z-=Math.cos(yaw)*depth*ease;
        pitch=lerp(pitch,platform.key==='3-6'?-.39:panel?-.53:headset?-.46:mirror?-.34:-.92,ease);
      }else if('FCABP'.includes(stop)&&!s.visited.includes(stop)){
        first.fov=Math.max(first.fov,stop==='F'?88:82);
        const a=PI-(s.entry??s.dir)*PI/2;
        const aim=Math.max(0,Math.cos(yaw-a)),ease=clamp(1-Math.hypot(px-s.x,pz-s.z)*2,0,1);
        first.position.x-=Math.sin(a)*.49*ease;first.position.z-=Math.cos(a)*.49*ease;
        pitch=lerp(pitch,stop==='F'?-.46:-.78,ease*aim);
      }else if(drone&&drone.landing<1){
        const p=drone.hull.position,dx=p.x-px,dz=p.z-pz,D=Math.hypot(dx,dz);
        const facing=(Math.sin(yaw)*dx+Math.cos(yaw)*dz)/Math.max(.001,D);
        const blend=clamp((facing-.44)*2.6,0,1)*clamp((4.1-D)*.72,0,1);
        pitch=lerp(pitch,Math.atan2(p.y-first.position.y,D)*.63,blend);
      }
      first.rotation.set(pitch,yaw-PI,0,'YXZ');
      if(map.skid&&stop==='B'&&!s.lookAway&&s.dir===s.entry&&!s.visited.includes('B')){
        const t=clamp(1-Math.hypot(px-s.x,pz-s.z)*2,0,1);
        first.position.x=lerp(first.position.x,s.x+.4,t);first.position.z=lerp(first.position.z,s.z+.89,t);
        const a=first.rotation.y;
        first.rotation.y=a+Math.atan2(Math.sin(.34-a),Math.cos(.34-a))*t;
        first.rotation.x=lerp(pitch,-.48,t);
      }
      if(map.wetRail&&!s.lookAway&&stop==='A'&&s.entry===2&&s.dir===2&&!s.visited.includes('A')){
        // 북쪽 파편을 치우고 내려오면 난간이 오른쪽에 있다. 키를 돌려 볼 때는 풀어 준다.
        const t=clamp(1-Math.hypot(px-s.x,pz-s.z)*2,0,1);
        first.position.x+=.38*t;first.position.z-=.46*t;
        first.rotation.y-=.67*t;first.rotation.x=lerp(pitch,-.56,t);
      }
      if(!s.lookAway)platform?.frame?.(first,map,s,ratio);
      if(drone?.card&&s.focus==='B'&&stop==='B'&&!s.lookAway&&s.dir===(s.entry??s.dir)){
        const back=Math.max(.48,1.89/ratio-1.94);
        first.position.set(drone.X-.13,1.38,s.z+back);
        first.lookAt(drone.X-.13,.531,drone.Z+.33);
      }
      if(station&&s.x===map.marks.B[0]&&s.z===map.marks.B[1]&&s.dir===(s.entry??s.dir)){
        const back=Math.max(.54,.65/ratio-.19);
        first.position.set(px-back*Math.sin(yaw),py+1.12,pz-back*Math.cos(yaw));
        first.fov=Math.max(first.fov,85);first.rotation.x=-Math.atan2(.58,back+.32);
      }
      if(station&&s.dir===0&&s.z===map.marks.A[1]&&Math.abs(s.x-map.marks.A[0])<2){
        const [ax,az]=map.marks.A;
        first.fov=Math.max(first.fov,88);
        first.position.set(ax+.18*(px-ax),py+1.32,az+Math.max(2.25,3.07/ratio)-.91);
        first.lookAt(ax,1.695,az-1.54);
      }
      if(platform?.key==='5-2'&&s.floor&&!s.lookAway&&s.x===1&&s.z>=7&&s.z<=11){
        const back=s.floor.q.stage===4;
        first.fov=Math.max(first.fov,84);
        first.position.set(px,py+1.165,pz+(back?.64:-.64));
        first.rotation.set(-.3,back?0:PI,0,'YXZ');
      }
      if(platform?.key==='5-2'&&s.floor){
        const prev=first.userData.pond;
        // 손을 감싸러 돌아보거나 직접 방향을 바꿀 때 발판 두 칸이 한 번에 건너뛰지 않도록 한다.
        if(prev){
          const mix=1-Math.exp(-11*dt);
          first.position.lerp(prev.pos,1-mix);
          first.quaternion.slerp(prev.rot,1-mix);
          prev.pos.copy(first.position);prev.rot.copy(first.quaternion);
        }else first.userData.pond={pos:first.position.clone(),rot:first.quaternion.clone()};
      }else delete first.userData.pond;
      // 판독 위치는 장치에서 옆으로 두 칸 떨어져 있다. 정면으로 돌아왔을 때만
      // 중앙을 비스듬히 내려다보게 하고, 방향키로 돌아서면 자유롭게 빠져나간다.
      if(s.floor?.focus==='A'&&s.dir===0&&['8-2','9-5'].includes(platform.key)&&(s.floor.balance||s.x===map.marks.A[0]&&s.z===map.marks.A[1])){
        const paper=platform.key==='8-2',[cx,cz]=map.marks.A;
        const dx=clamp((px-cx)*.73,-1.48,1.48);
        first.position.set(cx+dx,py+(paper?1.79:1.21),pz+(paper?.26:.72));
        first.lookAt(cx+(paper?dx*.16:0),.73,cz-(paper?.64:.465));
        // 좁은 화면에서 쪽지를 놓은 순간만 받침도 보이게 하고, 옆걸음부터는 숫자 쪽을 본다.
        const q=s.floor.q;
        if(paper&&q.pair&&q.stage===1&&!q.seen&&s.x===cx&&ratio<1.13){
          const middle=cx+(q.pair==='earBoard'?-.281:.281);
          first.position.set(middle,py+2.005,pz+.46);
          first.lookAt(middle,.73,cz-.64);
          first.fov=Math.max(first.fov,2*Math.atan(.73/ratio)*180/PI);
        }
      }
      if(!s.lookAway&&s.floor?.focus==='B'&&platform.key==='14-5'&&s.floor.point[0]===s.x&&s.floor.point[1]===s.z){
        const [a,b]=map.marks.B,q=s.floor.q;
        const front=q.step===2?q.role==='front':s.z<b;
        const z=b-(q.step===2?1:0);
        // 1인칭에서도 양쪽 손잡이와 반대쪽 사람을 동시에 본다.
        first.position.set(px+.34,py+1.34,pz+(front?-.68:.68));
        first.lookAt(a-.59,.58,z);
      }
      if(!s.lookAway&&s.floor?.focus==='>'&&platform.key==='14-6'){
        const {q,near}=s.floor;
        if(near&&q.stage<2){
          first.position.set(px-.56,py+1.83,pz-.65);
          first.lookAt(q.front?5:4.96,.49,q.front?3:2.01);
        }else if(near&&q.stage===3){
          first.position.set(px+.12,py+1.25,pz-1.02);
          first.lookAt(5.76,.81,9.04);
        }else if(!q.front&&q.stage===2&&s.dir===2){
          first.position.y+=.59;
          first.rotation.x=-.36;
        }
      }
    }else{
      // 북쪽 건물은 보이되 조작 가능한 남쪽 길은 하단 조작부 위에 남긴다.
      const tilt=.909,c=Math.cos(tilt),d=Math.sin(tilt),free=Math.max(64,H-top-bottom);
      const fit=Math.min((W-44)/(w+1.76),free/(h*d+3.17));
      let zoom=drone&&ratio<.87?Math.min((W-15)/(w+1.46),free/(h*d+3.17)):
        Math.max(fit,Math.min(34,W/9.4,free/5.6));
      const edgeX=(W-48)/zoom*.5-.62,edgeZ=free/zoom/d*.5-1.32;
      const offset=Math.min(1.43,Math.max(.06,(free/zoom/d-h)*.48));
      let X=cx+clamp(px-cx,-Math.max(0,cx-edgeX),Math.max(0,cx-edgeX));
      let Z=cz+clamp(pz-cz,-Math.max(0,cz-edgeZ),Math.max(0,cz-edgeZ))-offset;
      if(drone?.card&&s.focus==='B'&&s.z<=2){
        const near=clamp((5-Math.abs(px-drone.X))/3,0,1);
        Z=lerp(Z,Math.min(Z,drone.Z+(free/(2*zoom)-1.58)/d),near);
      }
      if(station&&s.z<=2&&Math.abs(s.x-map.marks.A[0])<=2){
        const [ax]=map.marks.A;
        const half=(free-12)/(2*zoom);
        Z=Math.min(Z,(half-2.38)/d);
        X=Math.max(X,ax+3.24-W/(2*zoom));
      }
      if(reunion?.span>0){
        // 북쪽 전경과 겨울이 동시에 보일 만큼만 넓힌다. 걷는 순간 원래 구도로 복귀.
        const u=reunion.span,t=u*u*(3-2*u);
        let l=Math.min(cx-6.56,px-.91),r=Math.max(cx+6.56,px+.91);
        const a=reunion.coach?-4.12:-3.54;
        let b=(pz+1.1)*d+.15;
        const fitX=Math.max(32,W-44),fitY=free-20;
        const exit=map.marks?.['>'];
        if(exit){
          // 화면이 충분히 높으면 출구도 실제 길 위에 놓이게 한다.
          const L=Math.min(l,exit[0]-1),R=Math.max(r,exit[0]+1),B=Math.max(b,(exit[1]+1.2)*d);
          if(Math.min(fitX/(R-L),fitY/(B-a))>=16){l=L;r=R;b=B;}
        }
        const shot=Math.min(zoom,fitX/(r-l),fitY/(b-a));
        const dx=fitX/shot*.5,dy=fitY/shot*.5;
        X=lerp(X,clamp(X,r-dx,l+dx),t);
        Z=lerp(Z,clamp(Z,(b-dy)/d,(a+dy)/d),t);
        zoom=lerp(zoom,shot,t);
      }
      const sw=W/zoom,sh=H/zoom;
      over.left=-sw/2;over.right=sw/2;over.top=sh/2;over.bottom=-sh/2;
      over.position.set(X,31*d+.17,Z+31*c);over.rotation.set(-tilt,0,0);
    }
    if(platform?.detail?.(first,prop,s,ratio))cam=first;
    cam.setViewOffset(W,H,0,H*.5-center,W,H);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    return cam;
  }
  function labels(s,W,H,cam){
    const fp=cam===first,scale=fp?1:over.top-over.bottom;
    const pxSize=clamp(W/42,23,33),overPx=fp?0:H/scale;
    let goal=null;
    for(const m of markers){
      const {tag,hoop,c}=m,task=c==='F'&&s.photoBeam===1?{point:map.marks.A,marker:'반사경'}:s.floor?.focus===c?s.floor:null;
      (m.aim||m.focus).visible=false;
      const title=task?.marker||m.label;
      if(!m.pinsHere.has(title))m.pinsHere.set(title,badge(title,amber,true));
      const focus=m.pinsHere.get(title);
      m.aim=focus;
      const [x,z]=task?.point||[m.x,m.z],y=task?walkAt(x,z):at(x,z),done=s.visited?.includes(c);
      if(task?.balance||c==='F'&&Number.isInteger(s.padStart)&&!s.photoBeam){
        tag.visible=focus.visible=hoop.visible=m.model.visible=false;
        continue;
      }
      const active=!done&&c===s.focus,occupy=s.x===x&&s.z===z;
      if(m.model){
        const pair=c==='F',here=occupy&&c!=='>',a=PI-(s.entry??s.dir)*PI/2;
        const dx=here&&fp?.22*Math.sin(a)+(pair?.18:0)*Math.cos(a):pair?-.16:here?.21:0;
        const dz=here&&fp?.22*Math.cos(a)-(pair?.18:0)*Math.sin(a):pair?.21:here?-.04:0;
        m.model.position.set(x+dx,y,z+dz);m.model.visible=!done&&!task;
        if(drone?.card&&c==='B')m.model.visible=false;
        if(m.exhibit){m.model.visible=!done||!here;m.exhibit(s,done);}
        if(m.outlet){
          const nozzle=s.solvedFloor?.q.nozzle??s.floor?.q.nozzle;
          const offset=nozzle===8?-.128:-.232;
          m.model.visible=!done||!here;
          m.outlet.position.x=m.spill.position.x=m.downpipe.position.x=offset;
          m.spill.visible=!done;m.downpipe.visible=done;
        }
        if(m.flower)m.flower.visible=elapsed%1.65<.71||elapsed%1.65>1.53;
        if(m.mast){
          m.model.visible=!task&&(!done||!here);
          m.mast.rotation.z=s.mastRaised?0:.244;
          m.drum.position.set(-.256,s.mastRaised?.33:.175,0);
        }
        m.model.rotation.y=here&&fp?a-PI:0;
        m.model.scale.setScalar(pair?.56:here?.78:1);
        if(!fp&&c==='>')m.model.scale.y=.65;
      }
      hoop.visible=!done;
      hoop.position.set(x,y+.052,z);
      hoop.scale.setScalar(active?1.27+.11*Math.sin(elapsed*4):.93);
      hoop.material.color.set(active?0xffc83d:m.color);
      const hgt=(occupy||c==='F'||c==='>')?1.15:.81;
      const dist=Math.hypot(px-x,pz-z);
      tag.visible=focus.visible=false;
      const sprite=active?focus:tag;
      const height=fp?Math.max(.18,dist*2*Math.tan(cam.fov*PI/360)*pxSize/H):pxSize/overPx;
      const sz=height*(active?1.19:.92),aspect=sprite.userData.aspect;
      // 바로 뒤가 벽이나 급류면 이름표가 그 칸으로 넘어가지 않게 장비 발밑으로 내린다.
      const rear=s.tiles?.[z-1]?.[x],adjacent=Math.abs(px-x)<.74&&pz<z&&pz>z-1.74;
      const compact=!fp&&!occupy&&(c==='>'||'#~X!='.includes(rear)||adjacent);
      const sh=compact?Math.min(sz,.738):sz;
      sprite.scale.set(sh*aspect,sh,1);
      if(compact||station&&c==='A'&&!fp)sprite.position.set(x,y+.04,z+.41);
      else sprite.position.set(x,y+hgt+(active?.037*Math.sin(elapsed*4):0),z);
      // 정차대에 들어설 때 원근 때문에 수광판과 단서 이름표가 겹친다.
      // 먼 표식만 아래로 내리고 가까워지면 무전기 위의 원래 위치에 둔다.
      if(fp&&drone&&c==='C'&&dist>4)sprite.position.y-=sh*Math.min(1.47,(dist-4)*.38);
      const behind=fp&&v.copy(sprite.position).applyMatrix4(cam.matrixWorldInverse).z>-.3;
      const p=v.copy(sprite.position).project(cam);
      const visible=!behind&&Math.abs(p.x)<1-(active?2.8:2.4)*pxSize/W&&Math.abs(p.y)<.97;
      // C에 서면 행동 안내는 HUD에 남긴다. 머리 위 이름표가 작은 사진을 가리지 않게 한다.
      const inspecting=drone?.card&&c==='C'&&occupy&&!fp;
      sprite.visible=!done&&!inspecting&&!(fp&&occupy&&(task||station&&c==='A'&&s.dir===0))&&visible&&(!fp||active||dist<4.3||c==='>');
      if(active)goal={x,z,visible:visible&&!occupy&&p.y<.69&&p.y>-.69,label:m.label};
    }
    // 화면 밖의 목표가 어느 방향인지 보여 준다. 1인칭 후방은 돌아서기 표시.
    if(!goal||goal.visible||s.x===goal.x&&s.z===goal.z)return;
    const a=Math.atan2(goal.x-px,pz-goal.z)+(fp?yaw-PI:0);
    const dx=Math.sin(a),dy=Math.cos(a);
    const sx=(W-115)*.5,sy=(H-Math.min(80,H*.24)-Math.min(112,H*.33))*.5-30;
    const k=Math.min(sx/(Math.abs(dx)||.001),Math.max(28,sy)/(Math.abs(dy)||.001));
    // 표식 원점은 아래쪽 화살촉이다. 하단 조작 막대보다 5px 위에 남긴다.
    const nx=dx*k*2/W,ny=(dy*k-9)*2/H;
    const pos=v.set(nx,ny,0).unproject(cam);
    const active=markers.find(m=>m.c===s.focus)?.aim;
    if(!active)return;
    active.visible=true;active.position.copy(pos);
    const len=fp?-v.copy(pos).applyMatrix4(cam.matrixWorldInverse).z*2*Math.tan(cam.fov*PI/360):scale;
    const sh=pxSize*len/H;
    active.scale.set(sh*active.userData.aspect,sh,1);
  }
  function render(s,dt=1/60,playing=true,guide){
    if(!scene||!s)return;
    R.getSize?.(size);
    const W=R.domElement?.clientWidth||size.x||1280,H=R.domElement?.clientHeight||size.y||720;
    actorState=s;
    const stage=s.floor||s.solvedFloor;
    platform=stage||map.skid||map.deskBell?floorFor(map):null;
    // 발판을 조작하다가 다른 단서를 먼저 보러 갈 수 있다. 구조물은 남기고 손과 카메라는 풀어 준다.
    const active=!!s.floor&&s.floor.focus===s.focus;
    actionGrip=active?platform?.grip?.(stage.q,map,s):null;
    const rows=s.tiles||map.tiles,stamp=rows.join('')+(s.rescue?'*':'')+(map.skid&&s.skid?'분필':'')+(map.wetRail&&s.visited.includes('B')?'턱':'')+
      (stage?JSON.stringify(stage.q)+(stage.meter||'')+(stage.actors&&platform?.key!=='14-6'?s.x+','+s.z:''):'');
    if(layout!==stamp){layout=stamp;level=s.level||map.level||[];repairs=s.repairs||{};board(rows);}
    const step=Math.max(0,Math.min(.09,dt)),e=1-Math.exp(-18*step);
    elapsed+=step;
    showOpenings();
    if(drone)fly(s,step);
    const cue=prop&&propAction.animate(prop,stage?.q,map,s,elapsed,step,playing);
    if(active&&cue?.grip)actionGrip=cue.grip;
    if(reunion)drawStage(s,step);
    const angle=PI-(s.dir||0)*PI/2;
    const F=markers.find(m=>m.c==='F'),pad=drone&&padWalk(s);
    if(!arrived){
      px=s.x;pz=s.z;py=walkAt(px,pz);yaw=angle;water=s.water||0;arrived=true;
      previous={x:px,z:pz,prevX:px,prevZ:pz,ax:pad?.[0]??F?.x??px,az:pad?.[1]??F?.z??pz,active:false};
      if(kit&&s.ally&&Number.isInteger(s.entry)){
        // 저장 복귀 때 쪽지를 든 동료와 겨울의 몸이 같은 칸에 포개지지 않게 한다.
        previous.ax=previous.prevX=px-[0,1,0,-1][s.entry];
        previous.az=previous.prevZ=pz-[-1,0,1,0][s.entry];
      }
    }
    if(s.x!==previous.x||s.z!==previous.z){
      previous.prevX=previous.x;previous.prevZ=previous.z;previous.x=s.x;previous.z=s.z;
    }
    const dist=Math.hypot(px-s.x,pz-s.z);
    if(dist>2.8){px=s.x;pz=s.z;}
    else{px=lerp(px,s.x,e);pz=lerp(pz,s.z,e);}
    py=lerp(py,walkAt(s.x,s.z),e);
    yaw+=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))*e;
    pace+=Math.min(1,dist)*e;weight=lerp(weight,Math.min(1,dist*6),e);
    water=lerp(water,s.water||0,fountain&&water>s.water?1-Math.exp(-3.1*step):e);
    ocean.position.y=(water-.5)*.32;
    const ground=Math.max(ocean.position.y+.04,py+.061);
    ring.position.set(px,ground,pz);
    arrow.position.set(px+.54*Math.sin(yaw),ground+.055,pz+.54*Math.cos(yaw));
    arrow.rotation.set(PI/2,yaw,0,'YXZ');
    ring.visible=arrow.visible=s.mode!=='first';
    const here=s.tiles[s.z][s.x],atWork=s.floor?.balance||actionGrip?false:'FCABP'.includes(here)&&!s.visited.includes(here);
    const lean=atWork?clamp(1-Math.hypot(px-s.x,pz-s.z)*2,0,1):0;
    const still=clamp(1-Math.hypot(px-s.x,pz-s.z)*2,0,1);
    const operating=active&&s.floor.point[0]===s.x&&s.floor.point[1]===s.z;
    const cart=platform?.key==='3-6'&&s.z===map.marks.A[1]&&Math.abs(s.x-1.5)<1;
    const lift=platform?.key==='13-4'&&operating&&stage.q.fixed<4;
    const carrying=kit?.carry(s,stage?.q)||station&&s.visited.includes('F')&&!s.visited.includes('A');
    const work=carrying?'hold':actionGrip?(actionGrip.motion||'team'):cart?'cart':lift?'lift':s.floor?.balance&&platform.key==='7-3'?'balance':'';
    hero.target=actionGrip?.hero;
    const facing=actionGrip?Math.atan2(hero.target[0]-s.x,hero.target[2]-s.z):
      cart||lift?yaw+Math.atan2(Math.sin(PI-yaw),Math.cos(PI-yaw))*still:yaw+Math.sin(PI/2-yaw)*lean;
    pose(hero,px-(cart||lift?0:.28*lean),py,pz-(cart?.268*still:lift?-.12*still:.18*lean),
      facing,s.mode!=='first'||!!(active&&s.floor.showHero&&!s.lookAway&&s.dir===s.floor.face),weight,work,carrying?1:still);
    const custom=companions(s,e,cue?.actors||(active?s.floor?.actors:null));
    if(F&&!custom){
      if(ally.positioned){previous.ax=ally.node.position.x;previous.az=ally.node.position.z;ally.positioned=false;}
      // 출구로 함께 걸을 때는 동료가 한 칸 앞에서 길을 안내한다.
      const x=pad?.[0]??guide?.x??(s.ally?previous.prevX:F.x),z=pad?.[1]??guide?.z??(s.ally?previous.prevZ:F.z);
      const a=PI-(s.entry??s.dir)*PI/2,face=here==='F'&&!s.ally&&s.mode==='first';
      const reading=s.ally&&s.floor?.balance&&['8-2','9-5'].includes(platform.key);
      const tx=reading?map.marks.A[0]+(s.x<map.marks.A[0]?.87:-.87):x+(s.ally?0:face?.27*Math.sin(a)-.193*Math.cos(a):.25);
      const tz=reading?map.marks.A[1]+.21:z+(s.ally?0:face?.27*Math.cos(a)+.193*Math.sin(a):-.135);
      let aimX=pad?x+.355:tx,aimZ=pad?z-.315:tz;
      if(!!previous.guiding!==!!guide){
        // 앞뒤를 바꿀 때 서로를 관통하지 않도록 한쪽 어깨를 비킨다.
        previous.guiding=!!guide;
        const dx=tx-px,dz=tz-pz,r=Math.hypot(dx,dz)||1;
        previous.pass={x:px-.44*dz/r,z:pz+.44*dx/r,until:elapsed+.16};
      }
      if(previous.pass?.until>elapsed){aimX=previous.pass.x;aimZ=previous.pass.z;}
      const walking=Math.hypot(aimX-previous.ax,aimZ-previous.az);
      previous.ax=lerp(previous.ax,aimX,e);previous.az=lerp(previous.az,aimZ,e);
      const d=Math.hypot(px-previous.ax,pz-previous.az);
      const facing=pad?(walking>.15?Math.atan2(aimX-previous.ax,aimZ-previous.az):PI):guide?PI-guide.d*PI/2:face?a-PI:Math.atan2(px-.28*lean-previous.ax,pz+.06*lean-previous.az);
      pose(ally,previous.ax,walkAt(x,z),previous.az,facing,!s.ally||d>.42,Math.min(1,walking*5),(carrying&&ally.id===13||station&&!s.visited.includes('F'))?'hold':'');
    }else if(custom)ally.positioned=true;
    const pos=flakes.geometry.attributes.position;
    const fall=weather==='rain'?1.26:weather==='spray'?.4:.115;
    for(let i=0;i<drift.length;i++){
      const [a,b,c,r]=drift[i];
      pos.setXYZ(i,((a+elapsed*.011)%1)*(w+7)-3.5,((b+1e3-elapsed*fall*(.71+.48*r))%1)*5,c*(h+5)-2.5);
    }
    pos.needsUpdate=true;
    for(let j=0;j<waves.length;j++){
      const x=Math.floor(rand(9+j*32)*w),z=Math.floor(rand(j*43)*h),o=waves[j];
      o.visible=at(x,z)<ocean.position.y;
      if(o.visible){o.position.set(x+.19*Math.cos(j+elapsed*1.2),ocean.position.y+.01,z);o.scale.set(.16+.082*Math.sin(j+elapsed*3),.008,.029);}
    }
    if(s.mode!=='first')delete first.userData.pond;
    const cam=camera(s,W,H,weight*.026*Math.sin(4*PI*pace),step);
    if(ceiling)ceiling.visible=cam===first;
    scene.fog.density=cam===first?(day===9?.046:.026):.009;
    kit?.show(s,stage?.q,cam,carrying);
    labels(s,W,H,cam);
    if(fountain)fountain(s,step);
    if(station)station(s,cam);
    R.setRenderTarget(null);R.render(scene,cam);
    return cue;
  }
  // 같은 카메라로 3호차 탑승객을 다시 찍는다. 사진을 위해 웹 화면 크기나 사용자의
  // 해상도 설정을 바꾸지 않는다. 기기에서 렌더링한 픽셀은 현재 회차가 끝나면 버린다.
  function photograph(canvas,kind,beat=0,pocket=false){
    const group=kind==='class',arrival=kind==='door';
    const stage=new T.Scene(),b=batch(stage),students=[];
    stage.background=new T.Color(0xf8d09a);
    const key=new T.DirectionalLight(0xffe4ba,2.25);key.position.set(-3,5,4);
    const rim=new T.DirectionalLight(0xffbb72,2.65);rim.position.set(0,3,-4);
    stage.add(new T.HemisphereLight(0xfffbf3,0x87766d,1.58),key,rim);
    const {box,light}=b;
    const cream=0xe9e0c6,teal=0x25656b,navy=0x19364d;
    box(0,-.065,0,8,.12,7,0x687986);
    for(let i=-3;i<4;i++){
      const x=i*1.06;
      box(x,1.09,-2,1.058,2.42,.35,cream);
      box(x,1.34,-1.79,.92,.856,.115,navy);
      light(x,1.34,-1.72,.837,.77,.02,0xffdba1);
      box(x,1.34,-1.68,.038,.78,.058,teal);
      box(x,.56,-1.77,1.061,.19,.115,teal);
      box(x,2.20,-1.76,1.061,.09,.16,navy);
      light(x,1.645,-1.659,.76,.037,.015,0xfff7df);
      if(i%2===0)box(x,.91,-1.62,.98,.04,.29,0xaf9266);
    }
    if(arrival){
      // 닫혔던 5호차 문과 같은 색의 손잡이. 이번에는 민서가 바깥으로 밀어 잡는다.
      for(const side of [-1,1]){
        box(side*1.03,.84,-.16,.76,1.71,.08,teal);
        box(side*1.03,.97,-.10,.55,.95,.046,navy);
        light(side*1.03,.97,-.07,.5,.88,.02,0xffdda5);
        box(side*.65,.81,-.11,.058,1.61,.11,navy);
        b.rod(side*.63,.48,.154,side*.63,1.07,.154,.035,0xffba4e);
        for(const h of [.48,1.07])b.rod(side*.63,h,-.12,side*.63,h,.154,.03,0xffba4e);
      }
      // 창에서 흔들던 노란 우산은 문가에 접어 세웠다.
      b.cone(-.811,.336,.091,.137,.59,.137,0xffd138,Math.PI-.12);
      b.rod(-.779,.615,.091,-.762,.768,.091,.02,navy);
      b.rod(-.762,.768,.091,-.823,.769,.091,.024,navy);
      b.rod(-.823,.769,.091,-.827,.72,.091,.024,navy);
    }
    const faces=[0,1,13,22,10],row=[2,8,6,1,0,22,13,10,3,4,5,7,9,11,12,14,15,16,17,18,19,20,21,23,24,25,26,27,28,29];
    // 중앙 홀의 노란 손잡이. 민서의 오른손이 떨어지기 전에 은결이 위쪽을 받는다.
    function reach(a,model,side,x,y,z){
      const p=a.node.position,turn=a.node.rotation.y,k=a.node.scale.x;
      const u=Math.cos(turn),v=Math.sin(turn),dx=x-p.x,dz=z-p.z;
      chars._ikArm?.(a.idle,model,side,(dx*u-dz*v)/k,(y-p.y)/k,(dx*v+dz*u)/k,side==='right'?-.65:.65,-1,-.24,1);
    }
    function place(id,x,y,z,turn,tilt){
      let a=id===0?hero:ally.id===id?ally:student(id);
      students.push(a);stage.add(a.node);
      pose(a,x,y,z,turn,true,0);
      b.shadow(x,y+.006,z,.39,.23);
      if(!a.inst)return;
      const q=a.idle.q;
      rotZ(q,BI.head,tilt);rotY(q,BI.head,-turn*.63);
      const model=(id===0?chars._hostBody:chars._chars[id]).model;
      const aim=(k,x,y,z)=>aimBone(q,k,model.restDir.subarray(k*3,k*3+3),x,y,z,1);
      if(arrival){
        if(id===13){
          if(beat<3)reach(a,model,'right',-.61,.72,.16);
          else reach(a,model,'right',-.309,.744,.272);
          reach(a,model,'left',x+.05,.64,z+.13);
        }else if(id===10&&beat>=2){
          reach(a,model,'right',-.62,.945,.14);
          if(beat===3)reach(a,model,'left',-.341,.755,.245);
        }else if(id===22&&beat<2)reach(a,model,'right',.08,beat?.612:.647,.56);
        if(beat>=2&&(id===10||id===13))rotY(q,BI.head,id===13?-.81:.56);
      }else if(group&&id===10){
        // 민서에게 돌려받은 8일차 재생기. 녹음기와 다른 물고기 표지와 노란 줄.
        reach(a,model,'right',x-.109,.69,z+.164);
        const player=new T.Group(),small=batch(player);
        player.position.set(x-.111,.742,z+.185);player.scale.setScalar(.244);
        player.rotation.x=Math.PI/2;stage.add(player);
        fishPlayer(small,0,0,0);
        for(const row of [-.01,.038])small.rod(-.219,.101,row,.22,.101,row,.035,0xfedb77,'lit');
        keep(small.finish());
      }else if(group&&[2,4,19,29].includes(id)){
        const s=x<0?-1:1;
        aim(s>0?BI.leftUpperArm:BI.rightUpperArm,s*.77,.24,.16);
        aim(s>0?BI.leftLowerArm:BI.rightLowerArm,s*.12,1,.14);
      }
      a.inst.applyPose(a.idle);
      a.inst.setExpression('joy',group?(faces.includes(id)?.32:.18+.38*rand(id)):arrival&&beat===3&&(id===10||id===13)?.34:id===13?.14:0);
      a.inst.flushExpressions();a.inst.commit();
    }
    if(group){
      for(let i=0;i<3;i++){
        const h=i*.321,z=.54-i*.59;
        box(0,h-.09,z,5.65,.18,.59,0x728487);
        light(0,h-.029,z+.30,5.63,.024,.015,0xffc766);
        for(let j=0;j<10;j++){
          const id=row[i*10+j],x=(j-4.5)*.439+(i===1?.097:-.045);
          place(id,x,h,z+.045*Math.cos(j*3),-.105*x+.06*Math.sin(id),.093*Math.sin(id*5+.6));
        }
      }
    }else if(arrival){
      if(beat<2){
        place(22,.15,0,.31,beat?-.3:-.52,beat?.04:.1);place(13,-.326,0,.235,-.16,-.08);
        place(1,.45,0,-.67,-.17,-.05);place(10,-.49,0,beat?-.34:-.62,.22,.08);
      }else{
        place(1,.468,0,-.52,-.33,-.05);place(22,.177,0,-.095,-.64,.09);
        place(13,beat===3?-.109:-.322,0,.257,beat===3?-1.32:-.42,-.11);
        place(10,-.49,0,-.027,.47,.12);
        if(beat===3&&pocket){
          // 민서가 놓은 이어폰 한쪽과 주머니까지 이어진 흰 줄.
          b.rock(-.32,.77,.314,.04,.046,.042,white);
          b.rod(-.32,.77,.314,-.32,.708,.314,.016,white);
          b.rod(-.32,.708,.314,-.306,.488,.328,.009,white);
          b.rod(-.306,.488,.328,-.239,.433,.337,.009,white);
          b.rod(-.239,.433,.337,-.14,.49,.377,.009,white);
        }
      }
    }else{
      // 민서는 겨울의 바로 뒷자리다. 창과 객실 의자 사이로 둘이 서로 돌아본다.
      for(const x of [-.37,.37])for(const z of [-.52,.32]){
        box(x,.42,z-.19,.641,.801,.129,navy);
        box(x,.81,z-.19,.589,.16,.154,cream);
        box(x,.246,z+.08,.604,.135,.52,0x276181);
      }
      place(13,.36,-.105,-.56,-.47,.12);place(0,-.355,-.105,.31,.68,-.114);
    }
    const shape=b.finish(),width=group?4.83:arrival?1.97:1.68,half=width/2,cy=group?.986:arrival?.804:.81;
    const cam=new T.OrthographicCamera(-half,half,half*.5,-half*.5,.01,18);
    cam.position.set(0,cy+(group?.69:.14),5);cam.lookAt(0,cy,0);
    const W=canvas.width,H=canvas.height,old=R.getRenderTarget();
    const rt=new T.WebGLRenderTarget(W,H,{colorSpace:T.SRGBColorSpace,samples:2});
    try{
      R.setRenderTarget(rt);R.render(stage,cam);
      const buf=new Uint8Array(W*H*4);R.readRenderTargetPixels(rt,0,0,W,H,buf);
      const ctx=canvas.getContext('2d'),frame=ctx.createImageData(W,H);
      for(let y=0;y<H;y++)frame.data.set(buf.subarray((H-y-1)*W*4,(H-y)*W*4),y*W*4);
      ctx.putImageData(frame,0,0);
    }finally{
      R.setRenderTarget(old);rt.dispose();shape.dispose();
      for(const a of students){
        if(a.inst){a.inst.setExpression('joy',0);a.inst.flushExpressions();}
        a.node.removeFromParent();
      }
    }
  }
  // 움직이는 동안에만 한 장의 버퍼와 배역을 빌린다. 모달을 닫으면 clear가 모두 돌려준다.
  function journey(canvas,kind){
    const {scene:stage,cam,update}=arrivalStage(T,kind,batch,keep,
      id=>id===0?hero:ally.id===id?ally:student(id),
      (a,x,z,phase,walk)=>{
        pace=phase;elapsed=phase;pose(a,x,0,z,Math.PI/2,true,walk);
      });
    const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');
    const rt=keep(new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace,samples:kind==='teacher'?2:0}));
    const pixels=new Uint8Array(w*h*4),frame=ctx.createImageData(w,h);
    return fraction=>{
      update(fraction);
      const old=R.getRenderTarget();
      try{
        R.setRenderTarget(rt);R.render(stage,cam);R.readRenderTargetPixels(rt,0,0,w,h,pixels);
        for(let y=0;y<h;y++)frame.data.set(pixels.subarray((h-y-1)*w*4,(h-y)*w*4),y*w*4);
        ctx.putImageData(frame,0,0);
      }finally{R.setRenderTarget(old);}
    };
  }
  return {set,render,clear,photograph,journey,busy:q=>prop&&propAction?.busy?.(prop,q)};
}
