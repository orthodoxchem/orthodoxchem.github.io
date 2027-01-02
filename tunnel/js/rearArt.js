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
  // 바닥의 진행 방향은 +x가 3호차 안, -x가 무너진 2호차다.
  // 구두 한 짝의 잘려 나간 모서리까지 그대로 돌린다. 돌가루 아래와 위에 찍힌 순서는 그리는 순서와 같다.
  const prints=decal(3072,672,c=>{
    c.scale(2,2);
    const at=(x,z,a)=>{c.save();c.translate((x-35)*224,(z-16.75)*224);c.rotate(a);};
    function shoe(x,z,facing,size,boot=false){
      at(x,z,facing);c.scale(size,size);
      c.fillStyle=boot?'#251a1b':'#63483a';
      c.strokeStyle=boot?'#af9676':'#cbb89b';c.lineWidth=1.7;
      c.beginPath();c.ellipse(14,0,20,12,0,0,Math.PI*2);c.fill();c.stroke();
      c.fillRect(-18,-6,19,12);
      if(boot){
        c.beginPath();c.moveTo(-35,-2);c.lineTo(-26,-11);c.lineTo(-15,-11);
        c.lineTo(-15,11);c.lineTo(-35,11);c.closePath();c.fill();c.stroke();
        for(let n=2;n<31;n+=6)c.fillRect(n,-9,2,18);
        c.fillStyle='#aa876a';c.fillRect(-32,6,14,2);
      }else{
        c.beginPath();c.ellipse(-23,0,12,10,0,0,Math.PI*2);c.fill();c.stroke();
        c.lineWidth=2.6;
        for(let n=-28;n<26;n+=9){c.beginPath();c.moveTo(n,-8);c.lineTo(n+6,0);c.lineTo(n,8);c.stroke();}
      }
      c.restore();
    }
    let seed=73;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    const grit=(x,z,w,h,amount)=>{
      at(x,z,.16);
      for(let i=0;i<amount;i++){
        c.fillStyle=i%4?'#d9c9ad65':'#fff6d1a0';
        const r=.24+3.3*rnd()**3;
        c.fillRect(w*(rnd()+rnd()-1),h*(rnd()+rnd()-1),r,r*.81);
      }
      c.restore();
    };
    grit(36.87,17.47,181,152,6190);
    for(const [offset,z,step,size] of [[.28,16.91,.54,.82],[.59,17.16,.63,.93],[.44,18.10,.52,.78]]){
      for(let i=0;offset+i*step<6.72;i++){
        const s=i%2?1:-1;
        c.save();c.globalAlpha=.66+.31*Math.cos(i*.72+z);
        shoe(35+offset+i*step+.037*Math.sin(i*8.6+z),z+s*.05,Math.PI+s*.14+.09*Math.sin(i),size);
        c.restore();
      }
    }
    shoe(35.49,17.40,-.12,1.26,true);shoe(36.17,17.53,.12,1.23,true);
    shoe(36.88,17.47,.09,1.28,true);
    // 2호차 쪽으로 돌아선 발이 석분을 밟았다. 앞코 쪽으로 가루가 이어진다.
    grit(36.92,17.67,97,55,3400);grit(36.89,17.80,87,28,2650);
    shoe(36.88,17.81,Math.PI-.095,1.28,true);
    shoe(36.26,17.87,Math.PI+.13,1.25,true);shoe(35.59,17.78,Math.PI-.09,1.26,true);
    c.save();c.globalCompositeOperation='destination-out';
    for(let i=0;i<8600;i++){
      c.fillStyle=i%4?'#0000005b':'#00000094';
      c.fillRect(rnd()*1536,rnd()*336,rnd()*3.2,rnd()*1.9);
    }
    c.restore();
  });
  const steps=part(new T.PlaneGeometry(),prints,35+24/7,.056,17.5,48/7,1.5,1);
  steps.name='돌가루에 남은 운동화와 구두';steps.rotation.x=-Math.PI/2;
  steps.renderOrder=2;
  const relief=decal(384,384,c=>{
    const d=c.createRadialGradient(192,192,0,192,192,192);if(!d)return;
    d.addColorStop(0,'#fffad6d9');d.addColorStop(.35,'#ffeebda8');d.addColorStop(.64,'#ffcd805e');d.addColorStop(1,'#ffc69000');
    c.fillStyle=d;c.fillRect(0,0,384,384);
  });
  const edges=part(new T.PlaneGeometry(),relief,36.88,.055,17.47,.98,.65,1);
  edges.rotation.x=-Math.PI/2;edges.visible=false;edges.renderOrder=1;
  edges.name='손전등의 빛';
  const trace=decal(128,128,c=>{
    c.beginPath();c.moveTo(34,60);c.lineTo(58,36);c.lineTo(94,36);c.lineTo(94,92);
    c.lineTo(34,92);c.closePath();c.lineWidth=5;c.strokeStyle='#ffe291';c.stroke();
  });
  const heels=[0,1].map(i=>{
    const a=i?Math.PI-.095:.09;
    const p=part(new T.PlaneGeometry(),trace,36.88-.143*Math.cos(a),.06,(i?17.81:17.47)-.143*Math.sin(a),.286,.286,1);
    p.rotation.set(-Math.PI/2,0,-a);p.visible=false;p.renderOrder=3;return p;
  });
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
    rake(k,light){
      edges.visible=k>0;
      if(light)edges.position.z=light.z;
      relief.opacity=.96*k;trace.opacity=k;
      for(let i=0;i<2;i++)heels[i].visible=k>0&&!!light?.seen[i+1];
    },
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
