// 지상 14일. 한 칸의 중심이 정수 좌표이며 북쪽은 -Z이다.
// 재질과 지형은 이 장면이 소유하고 학생의 리그는 현장에 있는 동안만 빌린다.
import {newPose, sampleClip, poseMix} from './charanim.js';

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
  let px=0,pz=0,py=0,yaw=0,pace=0,weight=0,previous,water=0,level=[],repairs={},arrived=false;
  const dummy=new T.Object3D(),up=new T.Vector3(0,1,0),v=new T.Vector3(),size=new T.Vector2();
  const keep=o=>(owned.push(o),o);
  const rand=i=>{const a=Math.sin(i*45.871+(map.seed||0)*.019)*7771.91;return a-Math.floor(a);};
  const shade=(color,scale)=>new T.Color(color).multiplyScalar(scale);
  const at=(x,z)=>repairs[x+','+z] ? .15 : ((level[z*w+x]??.5)-.5)*.32;
  function clear(){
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
    saved=[];owned=[];markers=[];waves=[];drift=[];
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
    function train(x,z,metro){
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
          box(x+j*2.84+k*.32,.81,z+1.38,.605,1.82,.046,0xc7d7dc);
          box(x+j*2.84+k*.32,1.26,z+1.42,.39,.61,.026,black);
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
        buildDrone(w+1.82,1.83);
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
      sign('↑  병원   환승 통로',cx,2.98,-1.42,4.3);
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
      for(let j=-2;j<=2;j++){
        const x=cx+j*3.44;deck(x,north,3.32,2.8);
        for(const s of [-1,1])box(x+s*.76,.96,north,2.44,.12,2.61,j%2?0xcf7447:0xe8c993,-s*.91);
        part('cone',x,.93,north,2.85,1.92,2.8,stone);
        box(x,.62,north+1.2,.81,1.26,.08,black);
      }
      mast(west,cz,.79);sign('임시 대피소',cx,2.44,north,3.46);
    }else{
      lodge(west-.94,cz+1,1.02,0x32606e);stop(east+.94,cz-1,-1,0x32606e);
      train(cx,north-.76,false);
      box(cx,3.14,north,w+2,.21,4.1,0x367b87,0,0,.11);
      for(let i=0;i<w;i+=3)box(i,1.14,north+1.53,.14,3.76,.14,steel);
      box(cx,3.65,north-.51,2.17,2,1.92,0xb8855c);cone(cx,5.14,north-.51,3.51,1.35,3.46,0x367b87);
      part('disk',cx,3.71,north+.5,1.49,1.49,1,white,0,0,0,'lit');
      frame(cx,3.71,north+.53,1.55,black);
      rod(cx,3.71,north+.56,cx-.37,4.04,north+.56,.068,black);
      rod(cx,3.71,north+.56,cx+.24,4.27,north+.56,.043,black);
      sign('해솔역   /   승강장',cx,2.49,north+1.8,3.92);
      for(let i=0;i<5;i++)lamp(west,i*3,2.49);
    }
  }
  function buildDrone(X,Z){
    const hull=new T.Group(),blades=[];scene.add(hull);
    const pad=new T.Group();scene.add(pad);pad.position.set(X,.124,Z);
    const deck=batch(pad);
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
  }
  function fly(s,dt){
    const {hull,blades,shade,pad,beam,X,Z,ox,oz}=drone;
    if(s.visited?.includes('A'))drone.landing=Math.min(1,drone.landing+dt*.57);
    if(s.visited?.includes('B'))drone.fixed=Math.min(1,drone.fixed+dt*1.63);
    const t=drone.landing,u=t*t*(3-2*t),drift=1-u;
    const loose=1-drone.fixed;
    pad.rotation.z=loose*(.074+.02*Math.sin(4.3*elapsed));
    const x=lerp(ox,X,u)+.096*drift*Math.sin(elapsed)+u*loose*(.092*Math.sin(elapsed*3)-.093),z=lerp(oz,Z,u);
    hull.position.set(x,lerp(1.99,.79,u)+drift*.11*Math.sin(elapsed*2.81)+Math.sin(t*PI)*.47,z);
    hull.rotation.set(-.085*drift,.14*drift*Math.sin(elapsed*.86),.068*drift*Math.sin(elapsed*1.5)+u*pad.rotation.z);
    shade.position.set(x,.306,z);shade.scale.set(.97+u*.47,.59+u*.38,1);
    for(let i=0;i<blades.length;i++)blades[i].rotation.y+=(i%2?-1:1)*dt*(37*drift+8*u*loose);
    beam.visible=t>0&&t<.48&&!!map.marks?.A;
    if(beam.visible){
      const [ax,az]=map.marks.A,ay=at(ax,az)+.725;
      v.set(x-ax,hull.position.y-.266-ay,z+.3-az);
      beam.position.set(ax+v.x*.5,ay+v.y*.5,az+v.z*.5);
      beam.scale.set(.048,v.length(),.048);beam.quaternion.setFromUnitVectors(up,v.normalize());
      beam.material.opacity=1-t/.48;
    }
  }
  function equipment(b,c,x,y,z){
    const {box,tube,light,rod,part}=b;
    const dye=pins[c][0];
    b.shadow(x+.04,y+.02,z+.07,.92,.72);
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
    }else if(c==='C'){
      box(x,y+.16,z,.7,.31,.47,wood);box(x,y+.496,z,.52,.4,.29,black);
      for(let i=0;i<4;i++)box(x-.104,y+.398+.045*i,z+.15,.19,.019,.022,0x92a6ad);
      light(x+.114,y+.542,z+.151,.143,.082,.022,dye);
      rod(x-.207,y+.68,z,x-.29,y+1.01,z,.034,white);
    }else if(c==='F'){
      tube(x,y+.35,z,.51,.33,.46,0xce593a);b.rock(x,y+.68,z,.43,.48,.46,0xf6bb93);
      b.rock(x,y+.804,z-.041,.48,.33,.49,0x332936);
      for(const d of [-1,1]){
        rod(x+d*.115,y+.18,z,x+d*.149,y+.109,z+.32,.15,steel);
        rod(x+d*.2,y+.406,z,x+d*.27,y+.16,z+.117,.11,0xf4af69);
      }
    }else if(map.labels?.[c]==='반사경'){
      for(const d of [-1,1])rod(x,y+.63,z,x+d*.27,y+.03,z+.16,.049,amber);
      rod(x,y+.63,z,x,y+.03,z-.29,.049,amber);
      part('disk',x,y+.725,z,.648,.648,1,0xeaffff,0,0,-.7,'lit');
      part('hoop',x,y+.725,z,.701,.701,.7,black,0,0,-.7);
    }else if(map.labels?.[c]==='송수관'){
      tube(x,y+.22,z,.47,.46,.47,steel);tube(x,y+.525,z,.093,.26,.093,black);
      part('hoop',x,y+.64,z,.666,.666,.68,red,0,0,-PI/2);
      for(const r of [0,PI/2])box(x,y+.64,z,.65,.064,.068,red,0,r);
    }else if(map.labels?.[c]==='저울'){
      tube(x,y+.36,z,.09,.73,.09,black);box(x,y+.687,z,.85,.073,.083,amber,.19);
      for(const s of [-1,1]){
        tube(x+s*.33,y+.52+.07*s,z,.028,.32,.028,white);
        tube(x+s*.33,y+.35+.07*s,z,.29,.081,.29,0xe29a43);
      }
    }else if(map.labels?.[c]==='수조'){
      tube(x,y+.23,z,.771,.5,.771,0x457b91);tube(x,y+.49,z,.79,.09,.79,white);
      tube(x,y+.538,z,.693,.03,.693,0x57d2ea);
    }else if(map.labels?.[c]==='탐사차'){
      box(x,y+.198,z,.46,.23,.64,amber);
      for(const s of [-1,1])for(const d of [-1,1])tube(x+s*.28,y+.15,z+d*.245,.24,.139,.24,black,PI/2);
      tube(x,y+.414,z,.061,.38,.061,steel);box(x,y+.61,z,.264,.13,.18,white);
      light(x,y+.61,z+.095,.141,.072,.02,0x7cf6ff);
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
  function board(rows){
    terrain?.dispose();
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
      box(x,top*.5-.19,z,.996,top+.38,.996,shade(floor,.918+n*.14));
      if(dry&&'~X!='.includes(old)){
        if((old==='~'||old==='=')&&repairs[x+','+z]!=='board'){
          box(x,y+.035,z,.967,.062,.968,0x9ddce5);
          for(let j=-1;j<=1;j++)light(x+j*.193,y+.071,z,.061,.007,.28+rand(id+j)*.37,0xe2f7ec,0,.67);
        }else{
          for(let j=-2;j<=2;j++)box(x,y+.045,z+j*.183,.844,.074,.15,0xd4a76c);
          for(let j=-1;j<=1;j+=2)box(x+j*.28,y+.094,z,.043,.021,.912,steel);
        }
      }else if(c==='#'){
        const H=.37+n*.18,slab=shade(stone,.85+n*.24);
        b.shadow(x+.076,y+.016,z+.095,1.29,1.23);
        if(pineWall){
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
    terrain=b.finish();
  }
  function markersAtStart(){
    for(let z=0;z<h;z++)for(let x=0;x<w;x++){
      const c=map.tiles[z][x],cfg=pins[c];if(!cfg)continue;
      const [color,name]=cfg,label=String(map.labels?.[c]||name);
      const tag=badge(label,color),focus=badge(label,amber,true);
      const hoop=new T.Mesh(shapes.hoop,keep(new T.MeshBasicMaterial({color,toneMapped:false})));
      hoop.rotation.x=-PI/2;scene.add(hoop);
      markers.push({x,z,c,color,tag,focus,hoop,label,model:null});
    }
    // 장비 묶음은 종류가 아니라 위치별로 한 덩어리씩 둬서 밟은 칸만 숨긴다.
    for(const pin of markers){
      if(pin.c==='F')continue;
      pin.model=new T.Group();scene.add(pin.model);
      const b=batch(pin.model);equipment(b,pin.c,0,0,0);keep(b.finish());
    }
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
    const b=batch(node),coat=id===0?0xf58f32:0xb64859;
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
  function pose(a,x,y,z,angle,visible,move){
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
    hero=student(0);ally=student(({도윤:22,민서:13,리안:1})[map.labels?.F]||1);
    const halos=keep(new T.MeshBasicMaterial({color:0xfff3ad,toneMapped:false}));
    ring=new T.Mesh(shapes.hoop,halos);ring.rotation.x=-PI/2;ring.scale.setScalar(.84);scene.add(ring);
    arrow=new T.Mesh(shapes.cone,halos);arrow.scale.set(.33,.34,.16);scene.add(arrow);
    for(let i=0;i<24;i++){
      const q=new T.Mesh(shapes.box,keep(new T.MeshBasicMaterial({color:0xbaeef8,transparent:true,opacity:.54,depthWrite:false,toneMapped:false})));
      q.visible=false;scene.add(q);waves.push(q);
    }
  }
  function camera(s,W,H,bob){
    const ratio=W/H,top=Math.min(H*.24,80),bottom=Math.min(H*.33,112);
    const firstPerson=s.mode==='first',center=(H+top-bottom)*.5;
    const cam=firstPerson?first:over;
    if(firstPerson){
      first.fov=ratio<.88?85:drone?82:76;first.aspect=ratio;
      first.position.set(px,py+1.034+bob,pz);
      let pitch=-.201;
      if(drone&&drone.landing<1){
        const p=drone.hull.position,dx=p.x-px,dz=p.z-pz,D=Math.hypot(dx,dz);
        const facing=(Math.sin(yaw)*dx+Math.cos(yaw)*dz)/Math.max(.001,D);
        const blend=clamp((facing-.44)*2.6,0,1)*clamp((4.1-D)*.72,0,1);
        pitch=lerp(pitch,Math.atan2(p.y-first.position.y,D)*.63,blend);
      }
      first.rotation.set(pitch,yaw-PI,0,'YXZ');
    }else{
      // 북쪽 건물은 보이되 조작 가능한 남쪽 길은 하단 조작부 위에 남긴다.
      const tilt=.909,c=Math.cos(tilt),d=Math.sin(tilt),free=Math.max(64,H-top-bottom);
      const fit=Math.min((W-44)/(w+1.76),free/(h*d+3.17));
      const zoom=drone&&ratio<.87?Math.min((W-15)/(w+1.46),free/(h*d+3.17)):
        Math.max(fit,Math.min(34,W/9.4,free/5.6)),sw=W/zoom,sh=H/zoom;
      const edgeX=(W-48)/zoom*.5-.62,edgeZ=free/zoom/d*.5-1.32;
      const X=cx+clamp(px-cx,-Math.max(0,cx-edgeX),Math.max(0,cx-edgeX));
      const Z=cz+clamp(pz-cz,-Math.max(0,cz-edgeZ),Math.max(0,cz-edgeZ));
      over.left=-sw/2;over.right=sw/2;over.top=sh/2;over.bottom=-sh/2;
      const offset=Math.min(1.43,Math.max(.06,(free/zoom/d-h)*.48));
      over.position.set(X,31*d+.17,Z+31*c-offset);over.rotation.set(-tilt,0,0);
    }
    cam.setViewOffset(W,H,0,H*.5-center,W,H);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    return cam;
  }
  function labels(s,W,H,cam){
    const fp=cam===first,scale=fp?1:over.top-over.bottom;
    const pxSize=clamp(W/42,23,33),overPx=fp?0:H/scale;
    let goal=null;
    for(const m of markers){
      const {x,z,tag,focus,hoop,c}=m,y=at(x,z),done=s.visited?.includes(c);
      const active=!done&&c===s.focus,occupy=s.x===x&&s.z===z;
      if(m.model){
        m.model.position.set(x,y,z);m.model.visible=c==='>'||(!occupy&&!done);
        m.model.scale.y=fp||c!=='>'?1:.65;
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
      if(compact)sprite.position.set(x,y+.04,z+.41);
      else sprite.position.set(x,y+hgt+(active?.037*Math.sin(elapsed*4):0),z);
      // 정차대에 들어설 때 원근 때문에 수광판과 단서 이름표가 겹친다.
      // 먼 표식만 아래로 내리고 가까워지면 무전기 위의 원래 위치에 둔다.
      if(fp&&drone&&c==='C'&&dist>4)sprite.position.y-=sh*Math.min(1.47,(dist-4)*.38);
      const behind=fp&&v.copy(sprite.position).applyMatrix4(cam.matrixWorldInverse).z>-.3;
      const p=v.copy(sprite.position).project(cam);
      const visible=!behind&&Math.abs(p.x)<1-(active?2.8:2.4)*pxSize/W&&Math.abs(p.y)<.97;
      sprite.visible=!done&&visible&&(!fp||active||dist<4.3||c==='>');
      if(active)goal={x,z,visible:visible&&!occupy&&p.y<.69&&p.y>-.69,label:m.label};
    }
    // 화면 밖의 목표가 어느 방향인지 보여 준다. 1인칭 후방은 돌아서기 표시.
    if(!goal||goal.visible||s.x===goal.x&&s.z===goal.z)return;
    const a=Math.atan2(goal.x-px,pz-goal.z)+(fp?yaw-PI:0);
    const dx=Math.sin(a),dy=Math.cos(a);
    const sx=(W-115)*.5,sy=(H-Math.min(80,H*.24)-Math.min(112,H*.33))*.5-30;
    const k=Math.min(sx/(Math.abs(dx)||.001),Math.max(28,sy)/(Math.abs(dy)||.001));
    const nx=dx*k*2/W,ny=(dy*k-29)*2/H;
    const pos=v.set(nx,ny,0).unproject(cam);
    const active=markers.find(m=>m.c===s.focus)?.focus;
    if(!active)return;
    active.visible=true;active.position.copy(pos);
    const len=fp?-v.copy(pos).applyMatrix4(cam.matrixWorldInverse).z*2*Math.tan(cam.fov*PI/360):scale;
    const sh=pxSize*len/H;
    active.scale.set(sh*active.userData.aspect,sh,1);
  }
  function render(s,dt=1/60){
    if(!scene||!s)return;
    R.getSize?.(size);
    const W=R.domElement?.clientWidth||size.x||1280,H=R.domElement?.clientHeight||size.y||720;
    const rows=s.tiles||map.tiles,stamp=rows.join('');
    if(layout!==stamp){layout=stamp;level=s.level||map.level||[];repairs=s.repairs||{};board(rows);}
    const step=Math.max(0,Math.min(.09,dt)),e=1-Math.exp(-18*step);
    elapsed+=step;
    if(drone)fly(s,step);
    const angle=PI-(s.dir||0)*PI/2;
    const F=markers.find(m=>m.c==='F');
    if(!arrived){
      px=s.x;pz=s.z;py=at(px,pz);yaw=angle;water=s.water||0;arrived=true;
      previous={x:px,z:pz,prevX:px,prevZ:pz,ax:F?.x??px,az:F?.z??pz,active:false};
    }
    if(s.x!==previous.x||s.z!==previous.z){
      previous.prevX=previous.x;previous.prevZ=previous.z;previous.x=s.x;previous.z=s.z;
    }
    const dist=Math.hypot(px-s.x,pz-s.z);
    if(dist>2.8){px=s.x;pz=s.z;}
    else{px=lerp(px,s.x,e);pz=lerp(pz,s.z,e);}
    py=lerp(py,at(s.x,s.z),e);
    yaw+=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))*e;
    pace+=Math.min(1,dist)*e;weight=lerp(weight,Math.min(1,dist*6),e);
    water=lerp(water,s.water||0,e);
    ocean.position.y=(water-.5)*.32;
    const ground=Math.max(ocean.position.y+.04,py+.061);
    ring.position.set(px,ground,pz);
    arrow.position.set(px+.54*Math.sin(yaw),ground+.055,pz+.54*Math.cos(yaw));
    arrow.rotation.set(PI/2,yaw,0,'YXZ');
    ring.visible=arrow.visible=s.mode!=='first';
    pose(hero,px,py,pz,yaw,s.mode!=='first',weight);
    if(F){
      const x=s.ally?previous.prevX:F.x,z=s.ally?previous.prevZ:F.z;
      const walking=Math.hypot(x-previous.ax,z-previous.az);
      previous.ax=lerp(previous.ax,x,e);previous.az=lerp(previous.az,z,e);
      const d=Math.hypot(px-previous.ax,pz-previous.az);
      pose(ally,previous.ax,at(x,z),previous.az,Math.atan2(px-previous.ax,pz-previous.az),d>.55,Math.min(1,walking*5));
    }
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
    const cam=camera(s,W,H,weight*.026*Math.sin(4*PI*pace));
    if(ceiling)ceiling.visible=cam===first;
    scene.fog.density=cam===first?(day===9?.046:.026):.009;
    labels(s,W,H,cam);
    R.setRenderTarget(null);R.render(scene,cam);
  }
  return {set,render,clear};
}
