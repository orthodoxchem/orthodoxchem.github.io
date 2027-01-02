// 3호차 뒤 통로. 격벽 바깥쪽은 충돌 벽이므로 보행 한계 x35.29보다 서쪽에 둔다.
import { THREE as T } from './lib.js';
import { M } from './const.js';

export const lampPoint=[35.146,1.346,17.304];
export function createRearArt(engine,taken=false){
  const group=new T.Group(),geos=new Set(),mats=new Set(),maps=[];
  group.name='3호차 · 2호차 쪽 격벽';
  group.position.y=engine.heightAt(35.6,17.5);
  engine.scene.add(group);
  const box=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(.5);
  const material=(color,extras)=>new T.MeshStandardMaterial({color,roughness:.86,...extras});
  function part(g,m,x,y,z,w,h,d,parent=group){
    geos.add(g);mats.add(m);
    const p=new T.Mesh(g,m);p.position.set(x,y,z);p.scale.set(w,h,d);parent.add(p);return p;
  }
  function decal(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    draw(c.getContext('2d'));
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;maps.push(map);
    return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  }
  const basalt=[0x55565b,0x8b8074,0x6f6d6b,0x463f41].map(c=>material(c,{flatShading:true}));
  const steel=material(0x48525a),rust=material(0x944c32);
  const rubble=[
    [16.19,.46,.58,.81],[16.7,.52,.98,1.30],[17.13,.23,.64,.65],[17.56,.65,.92,1.5],[18.1,.45,.79,1.15],[18.57,.29,.76,.77],
    [16.67,1.21,.94,.71],[17.09,.82,.67,1.03],[17.65,1.06,.75,.72],[18.23,.98,1.01,.63],[18.42,1.49,.61,.88],
    [16.27,1.79,.66,.93],[16.84,1.79,.68,.66],[17.24,.46,.44,.43],[18.02,1.67,.75,.5]
  ];
  for(const [i,[z,y,w,h]] of rubble.entries()){
    const p=part(rock,basalt[i%4],34.87+(i%3)*.019,y,z,.35,h,w);
    p.rotation.x=i*1.243;
  }
  // 피복이 벗겨진 보강대 아래로 빛이 들어가는 좁은 틈.
  part(box,material(0x100e0c),34.81,1.045,17.54,.05,1.006,1.25);
  for(const [y,z,length,a] of [[1.21,16.68,2.74,.99],[1.69,18.19,1.87,-.83]]){
    const p=part(box,steel,34.99,y,z,.09,.21,length);p.rotation.x=a;
    const edge=part(box,rust,35.042,y,z,.035,.035,length);edge.rotation.x=a;
  }
  for(const [y,z,l,a] of [[1.84,16.96,1.1,.61],[2.04,17.34,.46,1.13],[1.94,17.24,.57,.49]])
    part(box,rust,35.074,y,z,.02,.026,l).rotation.x=a;
  // 작은 밑창 자국들은 2호차 쪽을 향한다. 큰 구두 자국 한 줄만 겨울 쪽으로 이어진다.
  const prints=decal(1536,336,c=>{
    function sole(x,z,facing,size,side){
      c.save();c.translate((x-35)*224,(z-16.75)*224);c.rotate(facing+side*.105);c.scale(size,size);
      c.fillStyle='rgba(46,31,26,.78)';
      c.beginPath();c.ellipse(14,0,20,12,0,0,Math.PI*2);c.fill();
      c.fillRect(-35,-10,19,20);c.fillRect(-18,-7,20,11);
      c.globalCompositeOperation='destination-out';c.fillStyle='rgba(1,1,1,.71)';
      for(let n=-31;n<30;n+=6)c.fillRect(n,-12,1.9,24);
      c.restore();
    }
    for(const [offset,z,step,size] of [[.28,16.96,.54,.82],[.56,17.25,.63,.87],[.44,17.88,.49,.73]]){
      for(let i=0;offset+i*step<6.72;i++){const s=i%2?1:-1;sole(35+offset+i*step,z+s*.07,Math.PI,size,s);}
    }
    for(let i=0;i<4;i++){const s=i%2?1:-1;sole(35.38+i*.69,17.564+s*.073,0,1.19,s);}
  });
  const steps=part(new T.PlaneGeometry(),prints,35+24/7,.056,17.5,48/7,1.5,1);
  const relief=decal(1536,336,c=>{
    c.lineWidth=3;
    for(let i=0;i<4;i++){
      const side=i%2?1:-1;
      c.save();c.translate((.38+i*.69)*224,(.814+side*.073)*224);
      c.rotate(side*.105);c.strokeStyle='#ffd980';
      c.beginPath();c.ellipse(17,0,25,15,0,0,2*Math.PI);c.stroke();
      c.strokeRect(-42,-12,24,24);c.restore();
    }
  });
  const edges=part(new T.PlaneGeometry(),relief,35+24/7,.059,17.5,48/7,1.5,1);
  edges.rotation.x=-Math.PI/2;edges.visible=false;
  edges.name='손전등에 드러난 구두 뒤축';
  steps.name='2호차로 향한 신발 자국';steps.rotation.x=-Math.PI/2;
  // 인솔 교사의 끊어진 목걸이와, 손전등을 받치는 찌그러진 모서리.
  const ribbon=material(0xa53924,{emissive:0x290702});
  for(const [y,z,l,a] of [[1.65,17.61,.36,1.04],[1.61,17.49,.31,1.88],[1.79,17.81,.27,.132]])
    part(box,ribbon,35.068,y,z,.012,.034,l).rotation.x=a;
  part(box,steel,35.048,1.307,17.306,.27,.038,.254);
  const badge=decal(384,260,c=>{
    c.fillStyle='#f6ebd1';c.fillRect(0,0,384,260);
    c.fillStyle='#993e30';c.fillRect(0,0,384,64);
    c.textAlign='center';c.fillStyle='#fff5e9';c.font='bold 42px sans-serif';c.fillText('수 학 여 행',192,48);
    c.fillStyle='#322e32';c.font='bold 79px sans-serif';c.fillText('인솔교사',192,177);
    c.fillStyle='#706962';c.fillRect(30,204,324,4);
  });
  const card=part(new T.PlaneGeometry(),badge,35.09,1.416,17.562,.235,.159,1);
  card.name='인솔교사 명찰';card.rotation.set(.12,Math.PI/2,0);
  const lamp=new T.Group();lamp.name='돌 틈 손전등';group.add(lamp);
  lamp.scale.setScalar(M);lamp.position.set(...lampPoint);lamp.visible=!taken;
  const body=material(0x2a2d33,{metalness:.7,roughness:.4});
  const metal=material(0x6b7078,{metalness:.9,roughness:.3});
  part(new T.CylinderGeometry(.0135,.0135,.105,12).rotateZ(Math.PI/2),body,0,0,0,1,1,1,lamp);
  part(new T.CylinderGeometry(.0195,.015,.03,14).rotateZ(Math.PI/2),metal,-.066,0,0,1,1,1,lamp);
  const red=new T.MeshBasicMaterial({color:0xff4421});
  const tip=part(new T.CircleGeometry(.012,12).rotateY(Math.PI/2),red,.053,0,0,1,1,1,lamp);
  tip.name='비상 표시등';
  const halo=decal(128,128,c=>{
    const d=c.createRadialGradient(64,64,0,64,64,64);if(!d)return;
    d.addColorStop(0,'#ffb974');d.addColorStop(.21,'#ff49268c');d.addColorStop(1,'#ff361300');
    c.fillStyle=d;c.fillRect(0,0,128,128);
  });
  const glow=part(new T.PlaneGeometry(),halo,.056,0,0,.19,.19,1,lamp);
  glow.rotation.y=Math.PI/2;
  const pos=new T.Vector3(),rot=new T.Quaternion();
  let blink=1;
  return {
    rake(k){edges.visible=k>0;relief.opacity=.90*k;},
    pulse(time){
      const k=Math.pow(.5+.5*Math.cos(time*5.1),4);
      red.color.setRGB(.58+.42*k,.024+.23*k,.01+.09*k);
      halo.opacity=blink=.15+.85*k;
    },
    grip(torch,k){
      torch.getWorldPosition(pos);torch.getWorldQuaternion(rot);
      pos.y-=group.position.y;
      lamp.position.set(...lampPoint).lerp(pos,k);
      lamp.quaternion.identity().slerp(rot,k);
      halo.opacity=blink*(1-k);
    },
    take(){lamp.visible=false;},
    dispose(){
      group.removeFromParent();
      for(const r of [...geos,...mats,...maps])r.dispose();
    }
  };
}
