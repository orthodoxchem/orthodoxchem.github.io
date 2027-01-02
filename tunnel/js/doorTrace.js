// 유리문에 코를 대기 전에 한 걸음 옆으로 비켜 본다. 문짝은 열리지 않고 빗장만 빠진 상태다.
const ease=t=>t*t*(3-2*t);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const center=15.5;
const left='빗장이 빠진 홈 옆에 젖은 손자국이 남았다';
const right='두 바퀴가 밀어낸 물결이 문 쪽으로 온다';

// story_art의 문 좌표계. 장면을 지우면 나머지 소품과 같은 경로로 정리된다.
export function makeDoorTrace(T,parent,mesh){
  const group=new T.Group();group.name='유리문 · 빗장과 물자국';parent.add(group);
  group.visible=false;
  const panel=(x,y,z,w,h,d,c,alpha=1,lit=true,to=group)=>mesh(to,new T.BoxGeometry(w,h,d),c,x,y,z,lit,alpha);
  const glass=0xa3deeb,warm=0xf6b864;
  const ice=[];
  // 가운데가 뿌예도 양 가장자리에는 도윤과 카트가 보일 만한 폭을 남긴다.
  for(let j=-3;j<=3;j++){
    const h=.84-.045*Math.abs(j)+.071*Math.sin(4*j);
    const o=panel(-.083,1.94+.061*Math.cos(j*2),j*.028,.009,h,.044,glass,.57);
    o.rotation.x=.038;
    ice.push(o);
  }
  const hand=new T.Group();hand.name='젖은 손바닥';group.add(hand);
  hand.position.set(-.086,1.696,-.252);hand.rotation.x=.14;
  const palm=panel(0,0,0,.009,.106,.126,0xb1dfed,.69,true,hand);
  for(let j=0;j<4;j++){
    const len=[.086,.109,.099,.072][j];
    panel(0,.062+len/2,-.048+.031*j,.009,len,.019,0xc3eef2,.82,true,hand);
  }
  panel(0,.035,.082,.009,.083,.028,0xc3eef2,.82,true,hand).rotation.x=.67;
  panel(0,-.122,-.028,.006,.163,.026,glass,.53,true,hand);
  // 갈색 박판은 걸쇠 받이. 비어 있는 홈을 가로지르지 않고 황동 빗장은 그 오른쪽에서 멈춘다.
  panel(-.116,1.28,-.409,.066,.176,.119,0x926137,1,false);
  const slot=panel(-.152,1.28,-.403,.007,.087,.067,0x142937);
  slot.name='비어 있는 빗장 홈';
  const tongue=panel(-.171,1.28,-.249,.022,.046,.177,warm);
  tongue.name='되밀린 빗장';
  for(const k of [-1,1])panel(-.172,1.28+k*.043,-.276,.007,.011,.141,0xffdfa3,.8);
  // 유리 안쪽의 물길은 카트 앞축과 같은 간격이다. 빗장 옆과 반대편에 하나씩 맺힌다.
  const wakes=[];
  for(const side of [-1,1]){
    const wake=new T.Group();wake.name=side<0?'왼쪽 바퀴 물결':'오른쪽 바퀴 물결';
    group.add(wake);wake.position.z=side*.34;
    for(let k=0;k<6;k++){
      for(const d of [-1,1]){
        const o=panel(.396+k*.192,0,d*(.042+k*.011),.137,.017,.027,k%2?0x7dbaca:0xdaf4f4,.82,true,wake);
        o.rotation.y=-d*.238;
      }
    }
    const trail=panel(-.037,1.127,side*.33,.008,.214,.037,glass,.67);
    trail.name=side<0?'왼쪽 유리 물방울':'오른쪽 유리 물방울';
    trail.rotation.x=.16*side;
    const dots=[];
    for(let j=0;j<5;j++)dots.push(panel(-.05,1.03,side*(.19+.04*j),.007,.027,.022,glass,.8));
    wakes.push({wake,trail,dots});
  }
  return (state,t)=>{
    const f=state.trace;
    group.visible=!!f&&!state.open&&!state.aside;
    if(!group.visible)return;
    for(const p of ice)p.material.opacity=f.freeze?f.shut?.19:.63:.15;
    palm.material.opacity=f.side===-1?.88:.57;
    tongue.material.color.setHex(f.side===-1?0xffe5a4:warm);
    const progress=state.roll||0;
    for(const {wake,trail,dots} of wakes){
      wake.position.y=f.y;
      // 앞바퀴의 실제 x는 문에서 1.37 - 1.13 * roll만큼 떨어져 있다.
      wake.scale.x=Math.max(.08,1-progress*.84);
      wake.position.x=1.37-1.13*progress-1.37*wake.scale.x+.02*Math.sin(t*5);
      trail.material.opacity=f.side===1?.8:.42;
      dots.forEach((o,j)=>{
        o.position.y=1.08+.035*Math.sin(t*2.8+j)+progress*(.1+.027*j);
        o.material.opacity=f.freeze?.65+.31*Math.sin(4*t+j):.35;
      });
    }
  };
}

export function* readDoor(t,{reach,moveCart}){
  const {S,me,hud,view,art,animate,shift,snd,U,api}=t;
  const q={side:0,freeze:true,y:.31,shut:false};
  const close={x:62.55,r:.366};
  let side=-1,look=0,slip=0;
  // 바퀴가 먼저 조금 밀린다. 도윤이 버티고 있는 동안 그대로 멈춰서 다시 밀리지 않는다.
  const creep=dt=>{
    if(slip===1)return;
    slip=Math.min(1,slip+dt/.37);moveCart(.142*ease(slip));
  };
  const aim=()=>side<0?[64.345,15.166]:[64.438,15.812];
  const pose=(x,z,angle,pitch)=>{
    const d=Math.hypot(x-me.x,z-me.y);
    shift(me,x,z,angle);view.yaw=angle;view.pitch=pitch;me.walk+=d;
  };
  art.gate?.({trace:q});
  const instruction='가운데 유리에 성에가 끼었다. 왼쪽이나 오른쪽으로 한 걸음 비켜 봐.';
  const detail='왼쪽 유리로는 빗장이, 오른쪽 유리로는 바퀴 밑이 보여.';
  let tip=instruction;
  function guidance(){
    const dz=Math.abs(me.y-center);
    if(Math.abs(me.x-close.x)>.34 && dz>.36 && dz<1.08)
      return me.x>close.x?'유리에 너무 붙었어. 반걸음만 물러서 봐.':'유리 가장자리로 조금 더 다가가 봐.';
    if(dz>1.08)return '창틀에 가렸어. 문 가운데 쪽으로 반걸음만 돌아와 봐.';
    return instruction;
  }
  yield* reach([close.x,center-.72,1.14],'유리문 옆으로 비켜 보기',
    [instruction,detail],
    {place:'5호차 입구',r:close.r,reason:'유리 가장자리에서 안을 보자',face:aim(),
      tick(g,dt){
        g.trace=true;
        if(me.y>center+.12)side=1;
        if(me.y<center-.12)side=-1;
        g.y=center+.72*side;
        const near=Math.hypot(g.x-me.x,g.y-me.y)<=g.r;
        g.face=aim();
        g.h=side<0?1.18:.86;
        g.arrival=side<0?'빈 홈 옆 유리 두드리기':'물자국 옆 유리 두드리기';
        const message=guidance();
        if(message!==tip){tip=message;t.hints(tip,detail);}
        g.reason=near?(side<0?left:right):tip===instruction?'가운데가 뿌옇다. 유리 가장자리로 가자':tip;
        g.atHint=side<0?'손자국 아래에 빗장 홈이 비었어. 옆 유리를 두드리면 도윤이가 볼 거야.':
          '관은 얼었는데 바퀴 쪽에서 물이 튀어. 유리를 두드려 도윤이를 불러.';
        q.y=(.018+.78*(S.flood.visibleLevel??S.flood.level))*4/3+.013;
        if(near&&q.side!==side)look=.32;
        q.side=near?side:0;
        if(near&&side>0)creep(dt);
        if(near&&look>0){
          const k=1-Math.exp(-dt*10),a=Math.atan2(g.face[1]-me.y,g.face[0]-me.x);
          view.yaw+=wrap(a-view.yaw)*k;
          view.pitch+=((side<0?-.278:-.421)-view.pitch)*k;
          look-=dt;
        }
      },
      away(){
        if(Math.hypot(me.x-close.x,me.y-center)>1.8)return false;
        U('toast','5호차 유리문',guidance(),2.15);
        return true;
      }
    });
  const old=S.lock;S.lock=true;
  const latch=side<0;
  q.side=side;
  const x=me.x,z=me.y,yaw=view.yaw,pitch=view.pitch;
  const a=Math.atan2(aim()[1]-z,aim()[0]-x),b=latch?-.267:-.414;
  // 3인칭으로 달려왔더라도 손을 뻗기 전에 고른 쪽의 흔적을 한 번 더 비춘다.
  yield* animate(.42,v=>{
    if(!latch)creep(S.dt);
    pose(x,z,yaw+wrap(a-yaw)*ease(v),pitch+(b-pitch)*ease(v));
  });
  const tx=63.698,tz=latch?15.332:15.665,angle=latch?-.125:-.043;
  const handZ=tz+(latch?.075:.154);
  const tap=(distance,w)=>{me.doorGrip={x:64.322-distance,y:1.723,z:handZ,w,tap:true};};
  yield* animate(.79,v=>{
    const k=ease(v),turn=ease(Math.min(1,v*1.37));
    pose(x+(tx-x)*k,z+(tz-z)*turn,a+wrap(angle-a)*k,b+(-.302-b)*k);
    if(v>.56)tap(.18*(1-k),ease((v-.56)/.44));
  });
  for(const [j,duration] of [.19,.52,.29].entries()){
    hud.knock={source:'내 앞 유리문',beat:j+1};
    tap(0,1);snd('knock');
    yield* animate(duration,v=>tap(.129*Math.sin(Math.PI*v*(j===2?.5:1)),1));
  }
  hud.knock=null;snd('clunk');api.shake?.(.21);
  q.shut=true;
  // 카트가 굴러오기 시작할 때 손을 떼고 한 걸음 물러난다.
  yield* animate(.65,v=>{
    const k=ease(v),r=Math.max(0,1-v*3);
    tap(.129+.091*(1-r),r);
    moveCart(k+.142*ease(slip)*(1-k));
    pose(tx+(62.55-tx)*k,tz+(15.49-tz)*k,angle*(1-k),-.302+.176*k);
  });
  me.doorGrip=null;S.lock=old;
  return latch;
}
