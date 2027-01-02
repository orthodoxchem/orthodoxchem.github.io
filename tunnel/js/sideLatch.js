// 3호차 옆문. 탈선할 때 밀린 여행 가방이 두 문짝 사이로 어깨끈을 당긴다.
// 문을 당기는 대신 가방을 걸린 곳으로 밀어 장력을 풀어 준다.
import {THREE as T} from './lib.js';
import {G,smooth} from './const.js';

const doorX=44,doorZ=14.56;
// 문틀에서 잰 손잡이의 시작점과 이동량. 문이 열리기 전까지 가방과 손이 함께 움직인다.
const bagX=.593,bagZ=.318,travelX=.41,travelZ=.046;
const handleX=doorX+bagX-.025,handleZ=doorZ+bagZ;
export function jamDoor(sim,engine){
  const keys=[43,44].map(x=>x+14*G.W),under=keys.map(k=>sim.t[k]);
  let sealed=true,released=false;
  const unlock=()=>{if(!sealed)return;sealed=false;keys.forEach((k,i)=>sim.t[k]=under[i]);};
  keys.forEach(k=>sim.t[k]=G.T.HULL);
  const none=()=>{};
  if(!engine.scene)return {move:none,dispose:unlock,unlock};
  const root=new T.Group(),geo=new T.BoxGeometry(),materials=new Map(),leaves=[];
  root.name='3호차 · 가방끈이 낀 옆문';
  root.position.set(doorX,engine.heightAt(44,15.5),doorZ);
  engine.scene.add(root);
  const pale=0xc8c9bb,gray=0x384553,steel=0x708188,matte=0x172733,ink=0x152030,glow=0xffbc41;
  function mat(c,lit=false){
    const k=c+(lit?'l':'');
    if(!materials.has(k))materials.set(k,lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.71}));
    return materials.get(k);
  }
  function node(p,x,y,z,name){
    const obj=new T.Group();obj.name=name;p.add(obj);obj.position.set(x,y,z);return obj;
  }
  function box(p,m,x,y,z,w,h,d,name=''){
    const obj=new T.Mesh(geo,typeof m==='number'?mat(m):m);
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.name=name;p.add(obj);
    return obj;
  }
  // 두 문짝 사이의 좁은 틈과 고무 패킹.
  for(const side of [-1,1]){
    const panel=node(root,side*.503,0,0,side<0?'왼쪽 문':'오른쪽 문');
    leaves.push(panel);
    box(panel,pale,0,.65,0,.986,1.30,.083);
    box(panel,pale,0,2.615,0,.986,.40,.083);
    for(const a of [-1,1])box(panel,pale,a*.392,1.85,0,.202,1.13,.083);
    box(panel,gray,0,1.85,.004,.636,1.193,.093);
    box(panel,matte,0,1.852,.055,.568,1.12,.019);
    for(let j=0;j<3;j++)box(panel,gray,0,1.90+j*.066,.066,.55,.015,.015).rotation.z=.41;
    box(panel,ink,-side*.477,1.409,.047,.032,2.79,.061);
    box(panel,steel,0,.151,.045,.963,.296,.016);
    for(let n=0;n<4;n++)box(panel,gray,0,.077+.045*n,.056,.736,.019,.016);
    box(panel,gray,side*.067,.98,.065,.289,.436,.052);
    box(panel,ink,side*.067,.985,.103,.214,.343,.051);
    box(panel,steel,side*.067,1.029,.156,.171,.075,.062);
    box(panel,0xe8bb66,side*.067,1.211,.095,.293,.029,.026);
  }
  const luggage=node(root,bagX,0,bagZ,'주황 가방');
  for(const k of [-1,1])box(luggage,matte,k*.191,.061,0,.103,.116,.168);
  box(luggage,0xc05429,0,.375,0,.541,.564,.398);
  for(const k of [-1,1]){
    box(luggage,gray,k*.16,.382,.007,.058,.578,.406);
    box(luggage,ink,k*.117,.694,0,.045,.135,.062);
  }
  box(luggage,steel,0,.762,0,.261,.046,.074);
  box(luggage,pale,.048,.481,.21,.13,.169,.018).rotation.z=.235;
  const buckle=node(root,.012,.995,.189,'고리에 낀 끈');
  box(buckle,steel,0,0,0,.148,.148,.074);
  box(buckle,ink,0,0,.044,.095,.093,.032);
  const belt=[box(root,glow,0,0,0,1,.057,.043),box(root,glow,0,0,0,1,.057,.043)];
  const rim=box(root,mat(glow,true),0,0,0,.60,.009,.02);
  const arrow=node(root,.431,.55,.505,'가방을 미는 쪽');
  for(const k of [-1,1])box(arrow,mat(glow,true),0,k*.072,0,.205,.049,.025).rotation.z=k*.78;
  const a=new T.Vector3(),b=new T.Vector3(),mid=new T.Vector3(),axis=new T.Vector3(1,0,0),delta=new T.Vector3();
  function strip(mesh,p,q){
    mesh.position.lerpVectors(p,q,.5);
    mesh.scale.x=delta.subVectors(q,p).length();
    mesh.quaternion.setFromUnitVectors(axis,delta.normalize());
  }
  function move(beam=0,slack=0,slide=0){
    const k=smooth(0,1,slide),push=smooth(0,.62,slack),drop=smooth(.62,1,slack);
    luggage.position.x=bagX-travelX*push+1.15*drop;
    luggage.position.z=bagZ+travelZ*push+.195*drop;
    luggage.rotation.y=-.55*drop;
    buckle.position.set(.012+.05*push+.986*drop,.995-.073*push-.84*drop,.189+.4*drop);
    a.copy(buckle.position);b.copy(luggage.position);b.y+=.762;
    mid.lerpVectors(a,b,.5);mid.y-=.19*push*(1-drop)+.13*drop;
    strip(belt[0],a,mid);strip(belt[1],mid,b);strip(rim,a,mid);
    rim.position.z+=.032;rim.visible=beam>.34&&slack<.35;
    arrow.visible=beam>.72&&slack<.06;
    leaves[0].position.x=-.503-1.024*k;leaves[1].position.x=.503+1.024*k;
    for(const p of leaves)p.visible=k<.996;
    if(k>.995)unlock();
  }
  function dispose(){
    if(released)return;
    released=true;unlock();root.removeFromParent();geo.dispose();for(const m of materials.values())m.dispose();
  }
  move();return {move,unlock,dispose};
}

export function* releaseBag(t,{focus,reach}){
  const {S,F,me,view,npc,pal,shift,follow,U,snd,animate}=t,latch=S.rearScene.latch;
  if(!latch||!F.caught)return;
  const front=[44.05,15.89,.91];
  let turn='';
  yield* reach(front,'손전등으로 옆문 틈 비추기',[
    '가운데 통로를 따라 끝 좌석을 지나자. 왼쪽 벽에 옆문이 있어.',
    '겨울의 손에 든 손전등을 양쪽 문짝 사이로 비춰 보자.'],{
    r:1.06,place:'3호차 옆문',reason:'문 너머에서 두 번 두드린 소리가 났다',face:[44,14.6],
    arrival:'문 아래에 빛 비추기',atHint:'문이 조금 벌어져 있어. 손전등으로 틈을 비춰 봐.',
    tick(g){
      const m=me.x<43.28?'aisle':'side';
      g.untilRow=m==='aisle';
      if(m!==turn){
        turn=m;
        if(m==='side')t.hints('마지막 좌석을 지났어. 문 아래 주황색 가방 쪽으로.');
        else t.hints('가운데 통로 끝까지. 마지막 좌석을 지나서 왼쪽으로 꺾어.','좌석에 걸리면 통로 중앙에서 다시 출발하자.');
      }
    }});
  const x=me.x,z=me.y,theta=view.yaw,thetaGap=Math.atan2(Math.sin(-Math.PI/2-theta),Math.cos(-Math.PI/2-theta));
  const pitch=view.pitch;
  pal.lookId=-1;
  npc(1,{mode:'goto',x:43.52,y:15.81,keep:.16,moving:true,aim:{x:44.04,y:14.69}});
  yield* animate(.79,v=>{
    const k=smooth(0,1,v);view.yaw=theta+thetaGap*k;view.pitch=pitch+(-.662-pitch)*k;
    shift(me,x+(44.13-x)*k,z+(16.28-z)*k,view.yaw);
    latch.move(k);
  });
  snd('creak');
  U('toast','홍리안','당길수록 조여! 가방을 문 가운데로 밀어 봐.',3.5);
  const pushSpot=[44.68,15.83,.74];
  yield* reach(pushSpot,'주황 가방 손잡이 잡기',
    ['오른쪽 가방에서 끈이 나와 문틈에 물렸어. 가방 쪽으로 한 걸음 가자.'],{
      r:.59,reason:'팽팽한 끈이 문을 붙들고 있다',place:'옆문 오른쪽',arrival:'가방 손잡이 잡기',
      face:[44.59,14.87],atHint:'오른쪽의 주황 가방 손잡이를 잡아.',
      away(){snd('mtick');U('toast','홍리안','문이 아니라 오른쪽 주황 가방을 잡아!',1.9);return true;}
    });
  // 왼손이 손잡이에 닿는 거리까지 무릎을 굽힌다. 손전등은 오른손에 남기고 왼손으로 민다.
  S.pushBag=true;
  const from=me.x,depth=me.y,frontZ=15.33,leftX=44.31,rightX=44.70;
  const hand=me.doorHelp={kind:'signal',x:handleX,y:.762,z:handleZ,fx:-.03,fy:-.25,fz:-1,curl:.46,w:0};
  const look=view.yaw,delta=Math.atan2(Math.sin(-2.10-look),Math.cos(-2.10-look));
  const tilt=view.pitch;
  yield* animate(.47,v=>{
    const k=smooth(0,1,v);
    view.yaw=look+delta*k;view.pitch=tilt+(-.65-tilt)*k;
    shift(me,from+(rightX-from)*k,depth+(frontZ-depth)*k,view.yaw);
    hand.w=k;S.eye=-.64*k;
  });
  let pressure=0,stuck=false;
  const press=k=>{
    pressure=k;latch.move(1,k*.61);
    const u=smooth(0,.62,k*.61);
    hand.x=handleX-travelX*u;hand.z=handleZ+travelZ*u;
  };
  // 가방이 고리 쪽으로만 움직이도록 앞뒤 걸음은 멈추고 좌우로 민다.
  yield* reach([leftX,frontZ,.72],'가방을 문 가운데로 밀기',
    ['가방을 잡은 채로 양쪽 문이 만나는 곳까지 한 걸음 옮기자.','가방을 고리 쪽으로 밀면 문에 낀 끈이 빠져.'],{
      r:.12,pass:true,place:'옆문 가운데',reason:'가방이 문에 가까워지면 끈이 느슨해진다',
      tick(g){
        const dx=me.x-rightX;
        if(me.x>rightX+.043){me.x=rightX+.043;me.vx=Math.min(0,me.vx);}
        if(me.x<leftX){me.x=leftX;me.vx=Math.max(0,me.vx);}
        me.y=frontZ;me.vy=0;me.stance='stand';me.jumpH=me.jumpV=0;
        press(Math.max(0,Math.min(1,(rightX-me.x)/(rightX-leftX))));
        const a=Math.PI-view.yaw;
        const n=(Math.round(a*2/Math.PI)%4+4)%4;
        const step=['앞으로','오른쪽으로','뒤로','왼쪽으로'][n];
        const key='WDSA'[n];
        g.lightCue={arrow:'↑→↓←'[n],help:(t.api.touch?'':key+' · ')+step+' 한 걸음'};
        g.reason='손잡이를 잡고 '+step+' 한 걸음';
        if(dx>.027&&!stuck){stuck=true;snd('creak');U('toast','홍리안','더 팽팽해져. 반대쪽!',1.75);}
        if(dx<.008)stuck=false;
        g.walkLeft=pressure>.40?'끈이 풀린다':'끈이 팽팽하다';
        g.atHint=g.reason;
      },away(){U('toast','홍리안','잡고 있어. 문 가운데 쪽으로 움직여!',1.8);return true;}
    });
  const start=pressure,begin=me.x;
  snd('cloth');
  yield* animate(.91,v=>{
    const k=smooth(0,.29,v);press(start+(1-start)*k);
    shift(me,begin+(leftX-begin)*k,frontZ+(16.02-frontZ)*smooth(.48,1,v),view.yaw);
    hand.w=1-smooth(.28,.61,v);hand.curl=.53*(1-smooth(.32,.51,v));
    S.eye=-.64*(1-smooth(.46,1,v));
    if(v>.48)latch.move(1,.61+.39*smooth(.48,1,v));
  });
  me.doorHelp=null;S.pushBag=false;
  snd('clunk');const p=view.pitch,startYaw=view.yaw;
  const turnToDoor=Math.atan2(Math.sin(-Math.PI/2-startYaw),Math.cos(-Math.PI/2-startYaw));
  yield* animate(.72,v=>{
    latch.move(1,1,v);
    view.pitch=p+(-.34-p)*smooth(0,1,v);view.yaw=startYaw+turnToDoor*smooth(0,1,v);
  });
  latch.unlock();
  follow();U('toast','홍리안','열렸다! 문턱 아래 물살 조심해!',2.6);
}
