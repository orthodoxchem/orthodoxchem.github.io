// 5호차. 먼저 문을 잡으러 간 리안, 민서의 어깨를 짚고 빠져나오는 도윤.
import {gripExit} from './exitBrace.js';
const half=Math.PI*.5, bend=.57, arc=half*bend;
const ease=v=>v*v*(3-2*v);
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function stepper(t,e){
  let x=e.x,z=e.y,walk=e.walk||0;
  t.npc(e.id);e.pose=null;e.lookId=-1;
  return (u,v,dir,dt)=>{
    const dx=u-x,dz=v-z,d=Math.hypot(dx,dz);
    t.shift(e,u,v,dir??(d>.0001?Math.atan2(dz,dx):e.dir));
    e.walk=walk+=d;
    if(dt>0){e.vx=dx/dt;e.vy=dz/dt;}
    x=u;z=v;
  };
}

// 빠르게 옆문에 도착해도 리안이 화면 한쪽으로 건너가 손을 뻗는 것을 볼 수 있다.
export function* holdExit(t){
  const {pal,S,sim,animate}=t;
  const path=sim.findPath(pal.x,pal.y,75.30,19.32,pal,3200);
  const pts=[[pal.x,pal.y],...path.slice(1,-1),[75.30,19.32]];
  const gap=pts.slice(1).map((p,i)=>length(pts[i],p));
  const total=gap.reduce((a,b)=>a+b,0),walk=stepper(t,pal);
  yield* animate(Math.max(.24,total/3.62),v=>{
    let d=v*total,j=0;
    while(j<gap.length-1&&d>gap[j])d-=gap[j++];
    const a=pts[j],b=pts[j+1],k=d/(gap[j]||1);
    walk(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,v>.88?-2.54:null,S.dt);
    if(v>.89)gripExit(t,74.93,ease((v-.89)/.11));
  });
  pal.lookId=13;
}

function path(s){
  const x=73.80,z=15.50;
  if(s<x)return [s,z,0];
  if(s>x+arc)return [x+bend,z+bend+s-x-arc,half];
  const a=(s-x)/bend;
  return [x+bend*Math.sin(a),z+bend*(1-Math.cos(a)),a];
}

// 같은 곡선을 서로 다른 위치에서 밟는다. 모퉁이에서 도윤이 의자를 뚫고 지름길로 가지 않는다.
export function* takeShoulder(t,resume){
  const {sim,S,me,animate}=t,min=sim.ents[13],dy=sim.ents[22];
  const from=[min.x,min.y,dy.x,dy.y],move=stepper(t,min),follow=stepper(t,dy);
  let front=67.82;
  const gap=.69,end=73.80+arc+3.18;
  function frame(dt,w){
    const a=path(front),b=path(front-gap);
    move(...a,dt);follow(...b,dt);
    dy.onShoulder=w;min.leading=w;
  }
  if(!resume)yield* animate(.96,v=>{
    const a=ease(Math.min(1,v*1.33)),b=ease(Math.max(0,(v-.19)/.81));
    move(from[0]+(front-from[0])*a,from[1]+(15.5-from[1])*a,v>.69?0:null,S.dt);
    follow(from[2]+(front-gap-from[2])*b,from[3]+(15.5-from[3])*b,v>.6?0:null,S.dt);
    dy.onShoulder=min.leading=ease(Math.max(0,(v-.64)/.36));
  });
  frame(0,1);
  // 겨울이 멈추면 둘도 나란히 멈춘다. 문턱을 넘은 뒤에는 마지막 두 걸음을 마친다.
  return {
    step(dt,finish){
      let wanted=me.x;
      if(me.x>73&&me.y>15.54)wanted=73.8+Math.max(0,me.y-15.5);
      // 도윤이 반걸음 뒤에 있어 민서가 다 나온 뒤에도 문턱을 한 걸음 더 비운다.
      const dest=finish?end+.79:Math.min(end,wanted-.81);
      front+=Math.min(dt*3.52,Math.max(0,dest-front));
      frame(dt,1);
      // 한 사람 폭 좌석 통로에서 뒤로 걷다가 부축 중인 둘 사이로 끼지 않는다.
      // 꺾이는 곳부터는 두 칸 중 어느 쪽으로든 움직일 수 있다.
      const limit=Math.min(73,front+.6);
      if(!finish&&me.x<limit)sim.shift(me,limit-me.x,0);
      return finish&&front>=dest-.0001;
    },
    release(w){dy.onShoulder=min.leading=1-w;},
    clear(){dy.onShoulder=min.leading=0;}
  };
}
