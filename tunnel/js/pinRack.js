// 4호차 짐받이. 고정핀의 축은 통로 쪽(+X)이다. 짐을 들어야 접힌 다리를 펼 수 있다.
import {clamp} from './const.js';
const smooth=v=>v*v*(3-2*v);
const startX=51.90,startZ=16.18,travel=.46;
export const pinX=51.39,pinZ=16.32,pinY=.84;
export const braced=.90;

export function foldingRack(T,parent,mesh){
  const root=new T.Group();root.name='카페칸 · 접이식 짐받이';parent.add(root);
  const slate=0x2c3f4d,steel=0x9caead,red=0xd54d32,stripe=0xf39a43;
  function box(p,x,y,z,w,h,d,col,lit=false){
    return mesh(p,new T.BoxGeometry(w,h,d),col,x,y,z,lit);
  }
  function axle(p,x,y,z,r,len,col){
    const o=mesh(p,new T.CylinderGeometry(r,r,len,14),col,x,y,z);
    o.rotation.z=Math.PI/2;return o;
  }
  const deck=box(root,.937,0,-.124,.592,.073,1.128,slate);
  deck.name='들린 선반';
  for(const d of [-1,1])box(root,.937,.066,-.124+.543*d,.59,.075,.048,steel);
  box(root,1.241,.005,-.124,.027,.093,1.11,steel);
  for(let i=0;i<7;i++)box(root,1.262,.007,-.576+i*.145,.022,.064,.067,slate);
  // 중심축과 접힌 다리는 고정핀보다 안쪽에 있어야 손이 회전 반경에 들어가지 않는다.
  const leg=new T.Group();leg.name='펼쳐지는 받침';root.add(leg);
  leg.position.set(1.087,-.112,.229);
  axle(root,1.087,-.112,.229,.069,.296,slate);
  axle(root,1.249,-.112,.229,.049,.038,steel);
  box(leg,0,-.389,0,.094,.793,.083,stripe);
  box(leg,.052,-.408,0,.015,.548,.049,slate);
  for(const d of [-1,1])box(leg,.061,-.41+d*.211,0,.019,.064,.055,0xf9e1ad,true);
  const foot=box(leg,0,-.771,0,.246,.063,.133,slate);foot.name='바닥에 닿는 발';
  const lock=box(root,1.278,-.113,.229,.016,.056,.055,red,true);
  const hole=axle(root,1.173,-.112,-.08,.076,.155,slate);
  hole.name='가로핀 구멍';
  axle(root,1.255,-.112,-.08,.051,.013,0x102534);
  const pin=new T.Group();pin.name='짐받이 가로핀';root.add(pin);pin.position.set(1.41,-.112,-.08);
  axle(pin,-.223,0,0,.037,.408,steel);
  for(let i=0;i<3;i++)axle(pin,-.222-i*.074,0,0,.038,.022,slate);
  axle(pin,-.071,0,0,.074,.047,0x1861ad);
  const grip=box(pin,0,0,0,.069,.081,.301,0x39bbfa,true);
  grip.name='가로핀의 파란 손잡이';
  for(const d of [-1,1]){
    box(pin,0,0,d*.142,.086,.101,.035,0x14568d);
    box(pin,.037,0,d*.09,.015,.063,.024,0xd3f9ff,true);
  }
  return (up,pose)=>{
    root.position.y=.524+.41*up;
    const a=pose?.out||0,k=pose?.leg||0,drop=pose?.put||0;
    pin.position.x=1.41+travel*a;
    pin.position.y=-.112-.29*drop;
    pin.position.z=-.08+.18*drop;
    pin.rotation.z=-.35*drop;
    pin.visible=drop<.99;
    leg.rotation.x=Math.PI*.5*(1-k);
    lock.material.color.setHex(k>.995?0x83f9c2:red);
    return root.position.y+.042;
  };
}

// 겨울의 손과 손잡이에 하나의 변위를 적용한다. 시간을 놓치면 핀은 스프링에 밀려 제자리로 돌아간다.
export function* pullPin(t,reach,lift){
  const {me,view,S,art,animate,shift,U,snd,api}=t;
  const ox=me.x,oz=me.y,oy=view.yaw,op=view.pitch;
  const yaw=Math.atan2(Math.sin(Math.PI-oy),Math.cos(Math.PI-oy));
  const hand=me.doorHelp={kind:'signal',x:pinX,y:pinY,z:pinZ,w:0,fx:-1,fy:-.12,fz:.03,roll:-.38,curl:0};
  const pose={out:0,leg:0,put:0};
  S.pullPin=true;
  function draw(){
    hand.x=pinX+pose.out*travel;hand.y=pinY-pose.put*.29;hand.z=pinZ+pose.put*.18;
    art.pin?.(pose);
  }
  yield* animate(.41,v=>{
    const k=smooth(v);
    me.stance='sit';shift(me,ox+(startX-ox)*k,oz+(startZ-oz)*k,Math.PI);
    view.yaw=oy+yaw*k;view.pitch=op+(-.78-op)*k;
    hand.w=k;hand.curl=.79*k;draw();
  });
  snd('clunk');lift.pulling=true;
  const back=api.touch?'스틱을 아래로 당겨':'S로 뒤로 한 걸음';
  let wrong=false;
  const out=yield* reach([startX+travel,startZ,.76],'가로핀 뽑기',
    ['파란 손잡이를 잡았어. 앉은 채로 뒤로 물러나.','핀이 빠져야 접힌 받침이 바닥까지 내려와.'],{
      r:.012,pass:true,place:'짐받이 아래',reason:'핀이 접힌 받침을 붙들고 있다',
      tick(g,dt){
        const x=startX+pose.out*travel,dx=me.x-x,dz=me.y-startZ;
        const bad=dx<-.003||Math.abs(dz)>Math.max(.018,Math.abs(dx)*1.5);
        if(!wrong&&bad){snd('creak');U('toast','홍리안',dx<-.003?'더 들어가잖아! 네 쪽으로 당겨!':'옆으로 걸렸어. 똑바로 뒤로!',1.8);}
        if(bad)wrong=true;else if(dx>.004)wrong=false;
        pose.out=clamp(pose.out+clamp(dx,-dt*1.6,dt*1.6)/travel*.48,0,1);
        me.x=startX+pose.out*travel;me.y=startZ;me.stance='sit';me.dir=Math.PI;
        view.yaw=Math.PI;view.pitch=-.78;
        draw();
        g.lightCue={arrow:'↓',help:back};
        g.walkLeft=pose.out>.57?'조금만 더!':pose.out>.17?'핀이 빠진다':'파란 손잡이';
        lift.remaining=Math.max(0,lift.remaining-dt);
        return lift.remaining>0;
      },away(){U('toast','한겨울','손잡이를 잡았다. '+back+'!',1.45);return true;}
    });
  S.pullPin=false;lift.pulling=false;
  if(!out){
    const part=pose.out;
    yield* animate(.29,v=>{hand.w=1-v;pose.out=part*(1-smooth(v));draw();});
    me.doorHelp=null;
    return false;
  }
  // 핀이 다 빠지고 손끝이 회전축에서 멀어진 뒤에만 다리가 내려간다.
  pose.out=1;draw();snd('clunk');
  return {pose,hand,draw};
}

export function* plantRack(t,state,steady){
  const {art,snd,me,animate,view,api}=t;
  const {pose,hand,draw}=state;
  yield* animate(.68,v=>{
    me.stance='sit';pose.put=smooth(Math.min(1,v*1.38));
    pose.leg=1-Math.cos(v*Math.PI*.5);
    hand.w=1-smooth(clamp((v-.46)/.26,0,1));
    view.pitch=-.78-.11*Math.sin(v*Math.PI);draw();
  });
  me.doorHelp=null;snd('clunk');
  yield* animate(.23,v=>{
    const up=1-(1-braced)*smooth(v);art.lift?.(up);steady(up);
  });
  api.shake?.(.044);
}
