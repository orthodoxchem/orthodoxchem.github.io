// 3호차에서 매점으로 이어진 접이식 발판. 실물의 회전축과 밟는 면을 함께 계산한다.
import { clamp, smooth } from './const.js';
export const pivot=[45.72,12.50],span=5.66,deckY=.714;
export const pin=[pivot[0]+span,pivot[1]];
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
  let disposed=false;
  function update(q){
    if(disposed)return;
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
