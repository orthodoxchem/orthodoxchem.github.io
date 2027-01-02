// 3호차에서 매점으로 이어진 접이식 발판. 실물의 회전축과 밟는 면을 함께 계산한다.
import { clamp, smooth, hash } from './const.js';
export const pivot=[45.72,12.50],span=5.66,deckY=.714;
export const pin=[pivot[0]+span,pivot[1]];
export const cafeDoors={shut:[52,13.5],open:[59,13.5]};
export const hold=[45.84,1.50,12.98];
export function localStep(q,x,z){
  const ca=Math.cos(q.angle),sa=Math.sin(q.angle),a=x-pivot[0],b=z-pivot[1];
  return [ca*a-sa*b,sa*a+ca*b];
}
export function stepTip(q){
  const d=Math.sqrt(span*span-q.drop*q.drop);
  return [pivot[0]+Math.cos(q.angle)*d,pivot[1]-Math.sin(q.angle)*d];
}
export function stepHeight(q,x,z){
  if(x<44.86||x>52.65||z<9.05||z>13.59)return null;
  const [u,v]=localStep(q,x,z);
  const lip=smooth(-.61,.12,u)*smooth(-.61,.12,span-u)*smooth(.87,.28,Math.abs(v));
  const ledge=(deckY-.134)*smooth(1.06,.455,Math.abs(x-pin[0]-.16))*smooth(1.03,.46,Math.abs(z-pin[1]-.05));
  const h=Math.max(ledge,(deckY-q.drop*clamp(u/span,0,1))*lip);
  return h>0?h:null;
}
export function createStepArt(engine){
  const T=engine?.THREE,scene=engine?.scene;
  if(!T||!scene)return {update(){},dispose(){}};
  const group=(p,name)=>{const g=new T.Group();g.name=name;p.add(g);return g;};
  const root=group(scene,'3호차 · 흔들리는 발판'),swivel=group(root,'고정축'),deck=group(swivel,'회전 발판');
  swivel.position.set(pivot[0],deckY,pivot[1]);
  const mats=new Map(),geos=new Map();
  function mesh(parent,geo,color,x,y,z,name='',light=false){
    if(!mats.has(color))mats.set(color,light?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.71,metalness:.26}));
    const o=new T.Mesh(geo,mats.get(color));o.name=name;o.position.set(x,y,z);parent.add(o);return o;
  }
  function box(p,sx,sy,sz,c,x,y,z,name,light){
    const id=[sx,sy,sz].join('/');
    if(!geos.has(id))geos.set(id,new T.BoxGeometry(sx,sy,sz));
    return mesh(p,geos.get(id),c,x,y,z,name,light);
  }
  const steel=0x738590,edge=0x344b55,rubber=0x182833,amber=0xffaf36;
  box(deck,span,.085,.88,edge,span/2,-.08,0);
  // 서로 떨어진 가로대와 반사띠가 기울기와 발 디딜 면을 보여 준다.
  for(let i=0;i<24;i++){
    const u=span*(i+.5)/24;
    box(deck,.185,.044,.86,steel,u,-.022,0);
    if(i%3===0)box(deck,.056,.008,.64,rubber,u,.002,0);
  }
  for(const side of [-1,1]){
    box(deck,span,.126,.055,rubber,span/2,-.066,.444*side);
    for(let i=0;i<8;i++)box(deck,.42,.028,.059,amber,(i+.5)*span/8,.002,.444*side,'반사 띠',true);
    box(root,.18,deckY,.1,edge,pivot[0],deckY/2,pivot[1]+.36*side);
    box(root,.18,deckY,.1,edge,pin[0],deckY/2,pin[1]+.36*side);
  }
  const pivotRod=mesh(root,new T.CylinderGeometry(.067,.067,1.03,12),steel,pivot[0],deckY+.012,pivot[1]);
  pivotRod.rotation.x=Math.PI/2;
  for(const k of [-1,1])box(root,.052,.82,.052,steel,hold[0]+k*.146,hold[1]-.41,hold[2]);
  box(root,.38,.065,.062,amber,...hold,'리안의 손잡이',true);
  // 받침은 닫힌 문 아래에서 바깥으로 뻗는다. 마지막 고리는 이 턱에 직접 내려앉는다.
  box(root,.96,.12,1.08,edge,pin[0]+.16,deckY-.194,pin[1]+.05);
  box(root,.72,.11,.12,amber,pin[0],deckY+.018,12.94,'노란 받침',true);
  for(const s of [-1,1])box(root,.087,.54,.095,steel,pin[0]+s*.30,deckY+.28,12.94);
  box(root,.69,.08,.09,amber,pin[0],deckY+.57,12.94,'받침 위 노란 표식',true);
  // 막힌 두 칸은 기존 벽의 바깥 면에만 붙인다. 받침과 실제 통로를 침범하지 않는다.
  const [shut,z]=cafeDoors.shut,open=cafeDoors.open[0],mint=0x53ffdf,red=0xff634c;
  const jam=group(root,'매점 · 주저앉은 문틀');
  jam.position.set(shut,0,z-.115);
  box(jam,2.02,2.86,.063,rubber,0,1.88,0);
  for(const s of [-1,1]){
    box(jam,.926,2.58,.05,steel,.473*s,1.83+s*.038,-.057).rotation.z=.035*s;
    box(jam,.79,.91,.036,edge,.48*s,2.42,-.101);
    for(const side of [-1,1])box(jam,.67,.08,.032,red,side*.55,2.43,-.135,'막힌 문 X',true).rotation.z=s*.81;
    // 상단 레일이 접히면서 양쪽 문짝을 함께 누른다.
    box(jam,1.08,.17,.19,edge,.503*s,3.07,-.119).rotation.z=s*.22;
  }
  const jamHandle=box(jam,.102,.51,.127,steel,.09,1.76,-.188,'걸린 문손잡이');
  for(const side of [-1,1]){
    const cx=side*.55;
    box(jam,.79,.32,.025,rubber,cx,1.94,-.13);
    box(jam,.48,.065,.018,mint,cx-.03,1.94,-.157,'열린 문 방향',true);
    for(const s of [-1,1])
      box(jam,.173,.065,.018,mint,cx+.164,1.94+s*.05,-.157,'화살촉',true).rotation.z=-s*.7;
  }
  // 창문을 따라 올 때는 돌출등, 돌아섰을 때는 양 옆 문설주가 보인다.
  for(const s of [-1,1])
    box(root,.105,2.56,.114,mint,open+s*1.015,1.98,z-.16,'열린 매점 문',true);
  box(root,2.13,.118,.115,mint,open,3.26,z-.16,'열린 문 위 표시',true);
  box(root,.107,.54,.86,rubber,open-1.015,2.79,z-.61,'매점 문 돌출등');
  for(const s of [-1,1]){
    box(root,.129,.082,.338,mint,open-1.015,2.79+s*.106,z-.611,'안쪽으로',true).rotation.x=s*.72;
  }
  const handle=group(deck,'당김쇠');
  handle.position.set(span,0,0);
  for(const s of [-1,1])box(handle,.052,.386,.056,edge,.119*s,.18,0);
  box(handle,.24,.07,.06,0xefa74e,0,.36,0);
  const ring=mesh(handle,new T.TorusGeometry(.142,.032,7,24),0xff6f35,0,.51,0,'움직이는 주황 고리',true);
  const rope=group(root,'손에 감긴 주황 끈');
  const link=mesh(rope,new T.CylinderGeometry(.017,.017,1,8),0xff6f35,0,0,0,'발판 끈',true);
  const cuff=mesh(rope,new T.TorusGeometry(.067,.016,6,18),0xffaf36,0,0,0,'손고리',true);
  const eye=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(0,1,0);
  rope.visible=false;
  function tether(hand){
    ring.getWorldPosition(eye);
    dir.subVectors(hand,eye);
    const len=dir.length();
    if(len<.001)return;
    link.position.lerpVectors(eye,hand,.5);
    link.scale.y=len;link.quaternion.setFromUnitVectors(up,dir.normalize());
    cuff.position.copy(hand);
    cuff.quaternion.copy(link.quaternion);cuff.rotateX(Math.PI/2);
    rope.visible=true;
  }
  const bottle=group(root,'물살에 쓸리는 물병');
  mesh(bottle,new T.CylinderGeometry(.076,.091,.36,12),0x5cbba6,0,0,0);
  mesh(bottle,new T.CylinderGeometry(.043,.076,.081,12),0x8bcabb,0,.211,0);
  mesh(bottle,new T.CylinderGeometry(.045,.046,.058,12),0xff703c,0,.27,0,'물병 뚜껑',true);
  mesh(bottle,new T.CylinderGeometry(.085,.09,.113,12),0xdbf6ee,0,-.04,0,'물병 라벨',true);
  const foam=Array.from({length:17},(_,i)=>box(root,.018,.013,.09+.038*(i%5),0x9fd8e5,0,0,0,'물결',true));
  // 휜 문과 떨어진 첫 창의 금속 홈. 난간의 두 박에 고인 물과 창틀 고리가 함께 떤다.
  const sill=group(root,'매점 · 첫 창의 물 고인 턱');
  sill.position.set(53.52,1.677,13.346);
  box(sill,.92,.056,.17,steel,0,0,0);
  box(sill,.88,.039,.04,amber,0,.035,-.073,'두 박 · 노란 창틀',true);
  box(sill,.68,.008,.105,0x78b8bf,-.07,.034,.004,'창턱에 고인 물',true);
  // world_train의 네 번째 차량과 같은 기울기에서 첫 잔의 테두리를 찾는다.
  const lean=(hash(3,77)-.5)*.022;
  const spoon=group(root,'컵 위 작은 숟가락');
  spoon.position.set(53.30,2.0367+2.76*lean,13.74+1.57*lean);
  box(spoon,.015,.15,.014,steel,0,.04,0);
  const bowl=mesh(spoon,new T.SphereGeometry(.029,8,6),0xc9d5d5,0,.125,0,'숟가락 끝',true);
  bowl.scale.set(1,1.5,.45);
  const reflection=mesh(spoon,new T.TorusGeometry(.064,.009,6,18),0xffdf8f,0,-.004,0,'컵에 비친 빛',true);
  reflection.rotation.x=Math.PI/2;
  // 겨울이 한 잔 더 부탁했을 때만. 창틀의 노란 턱 안에 끼어 있어 컵보다 빨대가 크게 떤다.
  const juice=group(sill,'민서가 사 둔 두 번째 음료');
  juice.position.set(-.005,.039,.025);juice.visible=false;
  mesh(juice,new T.CylinderGeometry(.079,.054,.19,24),0xffecd1,0,.095,0,'종이컵');
  mesh(juice,new T.CylinderGeometry(.074,.066,.068,24),0x178976,0,.109,0,'옥색 띠',true);
  mesh(juice,new T.CylinderGeometry(.081,.085,.018,24),0xe5f4f1,0,.195,0,'뚜껑',true);
  const straw=group(juice,'창가의 노란 빨대');
  straw.position.set(.003,.202,0);
  mesh(straw,new T.CylinderGeometry(.009,.009,.177,10),0xffce26,0,.081,0,'빨대',true);
  for(let i=0;i<5;i++)mesh(straw,new T.CylinderGeometry(.011,.011,.005,10),0xf39c12,0,.14+i*.007,0,'주름',true);
  const tip=group(straw,'꺾인 끝');
  tip.position.y=.167;tip.rotation.z=.94;
  mesh(tip,new T.CylinderGeometry(.009,.009,.08,10),0xffce26,0,.038,0,'노란 끝',true);
  const latch=mesh(sill,new T.TorusGeometry(.085,.018,7,18),amber,.298,-.083,-.064,'창틀 고리',true);
  const ripples=Array.from({length:2},()=>mesh(sill,new T.TorusGeometry(.094,.009,6,30),0xfff5ce,-.07,.043,.004,'떨리는 물무늬',true));
  const beads=Array.from({length:3},(_,i)=>mesh(sill,new T.SphereGeometry(.024-i*.003,6,5),0xb6f2ff,0,0,0,'튄 물방울',true));
  let disposed=false;
  function update(q){
    if(disposed)return;
    const age=q.echo?q.time-q.echo.hit:4;
    juice.visible=!!q.yellowStraw;
    const pulse=Math.exp(-5*age)*Math.sin(41*age);
    juice.rotation.z=pulse*.043;straw.rotation.z=-.14-.34*pulse;
    spoon.rotation.z=.091+.35*Math.exp(-6*age)*Math.sin(age*45);
    reflection.visible=!!q.echo?.lit||age<.28;
    latch.rotation.x=.27+.72*Math.exp(-6*age)*Math.sin(age*43);
    for(const [i,o] of ripples.entries()){
      const u=(age-i*.08)/.41;
      o.visible=u>=0&&u<1;
      if(o.visible){o.rotation.x=Math.PI/2;o.scale.set(2.95*u,.51*u,1-u);}
    }
    for(const [i,o] of beads.entries()){
      const u=(age-.018*i)/.29;
      o.visible=u>=0&&u<1;
      if(o.visible)o.position.set(-.07+(i-1)*(.06+.14*u),.05+.53*u*(1-u),-.02);
    }
    const knock=q.time-(q.rattle??-1);
    jamHandle.rotation.z=.18+(knock<.35 ? .18*Math.sin(knock*49)*(1-knock/.35) : 0);
    if(!q.pull)rope.visible=false;
    swivel.rotation.y=q.angle;
    deck.rotation.z=-Math.asin(q.drop/span);
    handle.rotation.x=q.closed?-1.3:q.pull?-.68:-.16;
    const v=clamp(q.wash,0,1);
    bottle.position.set(47.92+.42*v+.063*Math.sin(q.time*2),q.water+.037+.013*Math.sin(q.time*5.3),13.21-v*4.42);
    bottle.rotation.set(1.26+Math.sin(q.time*5)*.11,.5+v*4.53,.43+v*2);
    for(const [i,o] of foam.entries()){
      const k=(q.time*.62+i*.618)%1,x=47.18+(i*17%29)/20;
      o.visible=q.wash>0&&k>.03&&k<.97;
      o.position.set(x+.15*k,q.water+.019,13.4-k*3.7);
      o.scale.setScalar(Math.sin(k*Math.PI)*(.62+.4*Math.sin(q.time+i)));
    }
  }
  return {update,tether,dispose(){
    if(disposed)return;
    disposed=true;scene.remove(root);
    const set=new Set();root.traverse(o=>{if(o.geometry)set.add(o.geometry);});
    for(const g of set)g.dispose();
    for(const m of mats.values())m.dispose();
  }};
}
