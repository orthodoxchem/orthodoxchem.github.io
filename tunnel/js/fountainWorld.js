import {fountainPlan} from './fieldLab.js';
import {pathTo,vec} from './fieldRoute.js';

// 9일 분수대. 수조와 길 표시는 같은 현장의 번호와 배치에서 구한다.
export function installFountain({T,pin,map,scene,batch,keep,at}){
  const {cap,target,order}=fountainPlan(map.seed),source=order.indexOf(0);
  const unit=.58/cap[source],water=[],buoy=[];
  function layer(parent,name,build){
    const group=new T.Group();group.name=name;parent.add(group);
    const b=batch(group);build(b);keep(b.finish());return group;
  }
  const steel=0x294755,white=0xc2d8da,amber=0xffac40;
  layer(pin.model,'배수문 제어대',b=>{
    b.box(0,.086,0,.94,.17,.53,steel);
    b.box(0,.158,0,.96,.026,.55,white);
    for(let j=-4;j<=4;j++)b.box(j*.094,.087,.27,.054,.075,.018,0x10242c);
    for(let i=0;i<3;i++){
      const x=.302*(i-1),h=cap[i]*unit;
      b.part('box',x,.18+h/2,0,.259,h,.263,0xa8e6fc,0,0,0,'glass');
      for(const side of [-1,1]){
        b.box(x+side*.125,.18+h/2,-.121,.02,h,.019,white);
        b.light(x,.18+target[i]*unit,side*.138,.249,.012,.008,0xffd341);
      }
      b.box(x,.19+h,0,.264,.02,.269,steel);
      for(let tick=1;tick<cap[i];tick++)b.box(x-.095,.18+tick*unit,.139,.045,.007,.01,white);
      water.push(layer(pin.model,'물 '+i,a=>a.box(x,.5,0,.219,1,.21,0x188abe)));
      water[i].position.y=.18;
      buoy.push(layer(pin.model,'부표 '+i,a=>{
        a.tube(x,0,.037,.124,.041,.124,amber);
        a.light(x,0,.108,.122,.027,.025,0xff893f);
      }));
    }
  });
  const shutter=layer(pin.model,'수문',b=>b.box(0,0,.29,.857,.106,.024,0x728893));
  // 벽, 급류나 능력이 필요한 샛길을 피해 걸어서 갈 수 있는 통로에만 칠한다.
  let x=pin.x,z=pin.z;
  const path=pathTo(map.tiles,x,z,'>')||[];
  const guide=layer(scene,'보라색 보행 유도선',b=>{
    for(const [j,d] of path.entries()){
      const [dx,dz]=vec[d],u=x+dx,v=z+dz,a=at(x,z)+.024,c=at(u,v)+.024;
      for(const [i,k,h,r] of [[x,z,a,1],[u,v,c,-1]]){
        b.light(i+dx*r*.24,h,k+dz*r*.24,dx?.58:.14,.018,dz?.58:.14,0xb06bfc);
      }
      b.light(x+dx*.5,(a+c)/2,z+dz*.5,dx?.036:.136,Math.abs(a-c)+.016,dz?.036:.136,0xb06bfc);
      if(j%3===0||path[j+1]!==d){
        for(const s of [-1,1])b.rod(u-dx*.32+s*dz*.119,c+.018,v-dz*.32+s*dx*.119,
          u-dx*.18,c+.018,v-dz*.18,.036,0xffedff,'lit');
      }
      x=u;z=v;
    }
  });
  let opened=0,released=0,first=true;
  return (s,dt)=>{
    const done=s.visited.includes('A'),free=done||s.visited.includes('B');
    const update=(q,on)=>on?(first?1:Math.min(1,q+dt*1.45)):0;
    opened=update(opened,done);released=update(released,free);first=false;
    guide.visible=done&&opened>.42;
    shutter.position.y=.088+opened*.119;
    water.forEach((row,i)=>{
      const h=unit*((i===source?cap[i]:0)*(1-opened)+target[i]*opened);
      row.visible=h>.001;row.scale.y=Math.max(.001,h);
      buoy[i].position.y=.197+Math.max(0,h-.031)*(i===source?released:1);
    });
    if(done&&opened<1)pin.model.visible=true;
  };
}
