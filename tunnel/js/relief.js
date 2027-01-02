// 5호차. 회전판의 구멍이 파란 우회관과 겹치는 만큼 파열부에서 나오는 물이 줄어든다.
export const notch=.66,band=.088;
export const seated=v=>Math.abs(v-notch)<=band+1e-8;
export const turn=v=>.41+2.72*(v-notch);
export function diversion(v){
  const overlap=Math.max(0,1-Math.abs(v-notch)/.36);
  return .88*overlap*overlap*(3-2*overlap);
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
  // 파란 홈은 색을 구별하지 않아도 찾을 수 있게 양쪽이 막혀 있다.
  const gate=new T.Group();gate.rotation.x=turn(notch);base.add(gate);
  for(const side of [-1,1])
    box(gate,-.097,.081*side,-.341,.076,.032,.132,blue).rotation.x=.23*side;
  box(gate,-.098,0,-.406,.072,.175,.038,blue);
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
  let value=.15,locked=false,travel=0;
  function set(v,latch=false){
    value=v;locked=latch;
    lever.rotation.x=turn(v);
    pin.visible=latch;
    blue.color.setHex(seated(v)?0x89ffbd:0x42baff);
    pin.position.set(-.19,.313*Math.sin(turn(v)),-.313*Math.cos(turn(v)));
  }
  set(value);
  return {
    set,
    update(dt,broken){
      if(broken&&locked)set(.15);
      const u=diversion(value);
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
