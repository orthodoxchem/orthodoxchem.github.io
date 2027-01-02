// 매점에서 유리문까지. 61열 좌석 사이는 z=16.5의 한 줄만 열린다.
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const lerp=(a,b,u)=>a+(b-a)*u;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ease=u=>u*u*(3-2*u);

export function doorApproach({sim,me,pal,S,npc,shift,view}){
  const min=sim.ents[13];
  // 카운터 반대편에 선 두 사람을 즉시 겨울의 뒤로 붙이지 않는다.
  function line(who,lane,speed,face){
    npc(who.id);
    who.vx=who.vy=0;who.counterSpeed=0;
    who.lookId=-1;who.pose=null;
    return {who,lane,speed,face,v:0,next:0};
  }
  const lead=line(pal,[[59.58,16.50],[62.50,16.50],[63.41,17.01]],3.12,-.67);
  const back=line(min,[[59.43,16.49],[62.52,16.49],[63.43,16.05],[63.54,14.63]],2.81,.74);
  min.mood='sorrow';pal.mood='fear';
  let reached=false;
  function walk(path,dt,head){
    const {who:a,lane}=path;
    const end=path.next===lane.length,last=path.next===lane.length-1;
    const [x,z]=end?lane.at(-1):lane[path.next];
    const d=Math.hypot(x-a.x,z-a.y);
    const face=end?path.face:Math.atan2(z-a.y,x-a.x);
    const angle=wrap(face-a.dir);
    a.dir+=Math.max(-dt*5.8,Math.min(dt*5.8,angle));
    // 매점 양쪽에 흩어져 있으면 옆 사람과 멀어도 앞자리까지 비어 있는 것은 아니다.
    // 겨울이 문 앞에서 비켜서기 전에는 복도 방향으로 선행자보다 한 걸음 뒤에서 합류한다.
    const free=head?Math.max(0,(reached?dist(a,head):head.x-a.x)-.94):Infinity;
    // 발을 크게 돌릴 때에는 먼저 몸이 통로를 향해야 앞으로 걸을 수 있다.
    const limit=path.speed*Math.min(1,free*2,Math.max(0,1.28-1.25*Math.abs(angle)));
    const wanted=end?0:last?Math.min(limit,Math.sqrt(d*28)):limit;
    path.v+=Math.max(-dt*18,Math.min(dt*14,wanted-path.v));
    const amount=Math.min(d,dt*path.v,free,dt*limit);
    const ox=a.x,oz=a.y;
    if(!end&&amount>0)sim.shift(a,(x-ox)*amount/d,(z-oz)*amount/d);
    const moved=Math.hypot(a.x-ox,a.y-oz);
    a.walk+=moved;a.counterSpeed=moved/Math.max(.001,dt);
    if(!end&&Math.hypot(a.x-x,a.y-z)<.008)path.next++;
    return end&&Math.abs(angle)<.04;
  }
  function tick(dt){
    if(!(dt>0))return;
    const a=walk(lead,dt,reached?null:me);
    const b=walk(back,dt,pal.x>63.29?null:pal);
    return a&&b;
  }
  function* enter(){
    // 겨울이 좁은 목에서 한 발 비켜서면 리안은 물이 새는 오른쪽으로, 민서는 왼쪽 벽 쪽으로 간다.
    const x=me.x,z=me.y,angle=view.yaw,pitch=view.pitch;
    const old=S.lock;
    S.lock=true;
    let elapsed=0;
    do{
      const dt=S.dt;elapsed+=dt;
      const u=ease(Math.min(1,elapsed/.60));
      reached=u>.75;
      view.yaw=angle+wrap(.28-angle)*u;
      // 민서가 옆을 지날 때는 유리창 높이를 유지하고, 모두 자리 잡은 뒤에 관으로 시선을 낮춘다.
      view.pitch=lerp(pitch,.045,u);
      shift(me,lerp(x,62.55,u),lerp(z,15.49,u),view.yaw);
      if(tick(dt)&&u===1)break;
      yield;
    }while(true);
    delete min.counterSpeed;delete pal.counterSpeed;
    pal.grip='frost';min.lookId=22;
    S.lock=old;
  }
  return {tick,enter};
}
