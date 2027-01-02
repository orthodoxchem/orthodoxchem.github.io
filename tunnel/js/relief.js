// 5호차. 회전판의 구멍이 파란 우회관과 겹치는 만큼 파열부에서 나오는 물이 줄어든다.
export const notch=.66,band=.088;
export const seated=v=>Math.abs(v-notch)<=band+1e-8;
export const turn=v=>.41+2.72*(v-notch);
export function diversion(v){
  const overlap=Math.max(0,1-Math.abs(v-notch)/.36);
  return .88*overlap*overlap*(3-2*overlap);
}

// 파란 받침을 넘을 때까지 들어 올리고, 손을 놓아 무게가 받침으로 옮겨져야 고정된다.
const rest=.15,clear=.738,stop=.78;
export function liftState(){
  return {kind:'relief',physics:true,value:rest,target:notch,tolerance:band,
    held:false,press:false,lifting:false,tapped:false,wasDown:false,seconds:0,
    ready:false,settling:false,locked:false,speed:0,attempts:0,hand:0};
}
export function liftStep(d,dt){
  if(d.locked)return;
  const down=d.held||d.press;
  const rising=down&&!d.wasDown,falling=!down&&d.wasDown;
  const lifting=d.lifting;
  d.wasDown=down;d.press=false;
  if(d.cancel){
    d.cancel=false;d.lifting=d.tapped=false;
  }else if(!d.settling){
    if(rising){
      if(d.tapped)d.tapped=d.lifting=false;
      else{d.seconds=0;d.lifting=true;}
    }else if(falling&&d.lifting){
      // 짧게 한 번 누르면 계속 띄운다. 다음 한 번은 누르는 즉시 손을 놓는다.
      if(d.seconds<.18)d.tapped=true;
      else d.lifting=false;
    }
  }
  if(lifting&&!d.lifting){
    d.speed=0;d.settling=d.ready;
    if(!d.ready)d.attempts++;
  }
  // 물살을 밀어낼 때는 서서히 힘을 싣고, 놓은 뒤에는 자중으로 돌아간다.
  // 받침을 넘기 전에 놓았어도 떨어지는 도중에 다시 받을 수 있다.
  d.hand=Math.max(0,Math.min(1,d.hand+(d.lifting?5:-5.8)*dt));
  if(d.lifting){
    d.seconds+=dt;
    d.speed=Math.min(.56+.19*d.value,Math.max(0,d.speed)+dt*3.3);
    d.value=Math.min(stop,d.value+dt*d.speed);
    d.ready=d.value>=clear;
  }else{
    d.speed=Math.max(-1.18,d.speed-3.7*dt);
    d.value=Math.max(d.settling?notch:rest,d.value+dt*d.speed);
    if(d.settling&&d.value===notch)d.locked=true;
  }
}
export function reliefValve(T,root,make){
  const box=(p,x,y,z,a,b,c,mat)=>{
    const m=make(p,new T.BoxGeometry(a,b,c),mat);
    m.position.set(x,y,z);return m;
  };
  const ring=(p,x,y,z,r,thick,mat,arc=2*Math.PI)=>{
    const m=make(p,new T.TorusGeometry(r,thick,8,36,arc),mat);
    m.position.set(x,y,z);m.rotation.y=Math.PI/2;return m;
  };
  const metal=(color)=>new T.MeshStandardMaterial({color,metalness:.38,roughness:.47});
  const lit=color=>new T.MeshBasicMaterial({color});
  const slate=metal(0x203341),silver=metal(0x8fa9b0),yellow=lit(0xffc54b),blue=lit(0x42baff);
  const base=new T.Group();base.name='급수관 · 우회 밸브';base.position.set(-.183,-.54,-.147);root.add(base);
  const disk=make(base,new T.CylinderGeometry(.373,.373,.09,40),slate);
  disk.rotation.z=Math.PI/2;disk.position.x=-.016;
  ring(base,-.066,0,0,.354,.015,silver);
  for(let i=0;i<11;i++){
    const v=turn(i/10);
    box(base,-.072,.30*Math.sin(v),-.30*Math.cos(v),.025,.016,.058,i===0||i===10?yellow:silver).rotation.x=v;
  }
  // 손잡이가 지나면 아래쪽 받침이 앞으로 튀어나온다. 위쪽 턱은 지나치는 것을 막는다.
  const gate=new T.Group();gate.rotation.x=turn(notch);base.add(gate);
  const catchBar=box(gate,-.09,-.053,-.332,.126,.036,.145,blue);
  catchBar.name='레버 받침';
  box(gate,-.097,.165,-.331,.091,.038,.136,blue).rotation.x=.32;
  box(gate,-.098,.054,-.403,.072,.251,.038,blue);
  const lever=new T.Group();lever.position.x=-.119;lever.name='노란 우회 손잡이';base.add(lever);
  box(lever,0,0,-.165,.043,.059,.339,yellow);
  box(lever,-.044,0,-.313,.108,.071,.075,yellow);
  const hub=make(lever,new T.CylinderGeometry(.076,.076,.072,16),silver);
  hub.rotation.z=Math.PI/2;
  box(lever,-.045,0,-.031,.023,.018,.099,slate);
  // 우회관은 계기 왼쪽에 붙어 차체 밑으로 내려간다. 흐르는 띠가 바뀌면 눈금 없이도 동작이 보인다.
  const glass=new T.MeshStandardMaterial({color:0x5abbd6,transparent:true,opacity:.26,depthWrite:false});
  const hose=make(base,new T.CylinderGeometry(.084,.084,1.68,14),glass);
  hose.position.set(.112,-.375,-.572);
  for(const y of [.416,-1.13,.065]){
    const joint=make(base,new T.CylinderGeometry(.105,.105,.084,14),slate);
    joint.position.set(.112,y,-.572);
  }
  box(base,.109,.104,-.391,.125,.139,.319,silver);
  const glow=lit(0xa3f4ff),bands=[];
  for(let i=0;i<7;i++)bands.push(box(base,.114,0,-.569,.078,.088,.081,glow));
  const pin=box(base,-.164,0,0,.034,.059,.059,yellow);
  let value=rest,locked=false,travel=0,open=false;
  function set(v,latch=false){
    value=v;locked=latch;
    lever.rotation.x=turn(v);
    pin.visible=latch;
    open=latch||v>=clear||(open&&v>=notch);
    catchBar.position.x=open?-.145:-.008;
    blue.color.setHex(open?0x89ffbd:0x42baff);
    pin.position.set(-.19,.313*Math.sin(turn(v)),-.313*Math.cos(turn(v)));
  }
  set(value);
  return {
    set,
    update(dt,broken){
      if(broken&&locked)set(rest);
      // 1차로 물이 갈라진다. 손잡이가 받침에 안착하면 우회관이 끝까지 열린다.
      const u=locked?diversion(value):.62*diversion(Math.min(notch,value));
      travel+=dt*1.09*u;
      bands.forEach((m,i)=>{
        m.visible=u>.03;
        m.position.y=.024-(travel+.149*i)%1.043;
        m.scale.y=.32+u;
      });
      return u;
    }
  };
}
