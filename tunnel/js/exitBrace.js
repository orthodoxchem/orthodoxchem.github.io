// 5호차 남쪽 미닫이문. 객차 외벽을 따라 오른쪽으로 들어간다.
const mix=(a,b,k)=>a+(b-a)*k;
const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const held=74.93,shut=73.04,handleY=1.59,handleZ=18.844;

export function gripExit(t,edge,weight){
  const e=t.pal;
  const floor=t.engine?.heightAt?.(e.x,e.y)||0;
  e.counterHand=weight>0?{x:edge+.15,y:handleY-floor-.045,z:handleZ,weight}:null;
}

// 기존 정비로 소품과 같은 재질 캐시와 수명을 사용한다.
export function exitPanel({root,group,ink,box,tube,steel,brass,rubber,yellow,red,glass,mint}){
  const outside=group(root,'5호차 옆문 · 리안',0,0,0);
  const panel=group(outside,'옆으로 닫히는 문',held,0,0);
  const face=ink(0xc1cdca),seal=ink(0x1b3440),window=ink(0x528d9d,true,.24);
  const depth=18.662;
  for(const x of [73.02,74.98])box(outside,seal,x,1.87,18.59,.085,2.82,.13);
  box(outside,steel,74.78,3.29,18.66,3.74,.12,.18);
  box(panel,face,.96,.715,depth,1.92,.52,.114);
  box(panel,face,.96,2.982,depth,1.92,.566,.114);
  for(const x of [.157,1.786])box(panel,face,x,1.842,depth,.304,1.79,.114);
  box(panel,seal,.038,1.87,depth,.076,2.83,.136);
  for(const x of [.32,1.62])box(panel,rubber,x,1.84,depth+.04,.056,1.78,.044);
  for(const y of [.99,2.69])box(panel,rubber,.97,y,depth+.04,1.34,.069,.044);
  box(panel,window,.97,1.84,depth,1.3,1.68,.03);
  box(panel,brass,.996,2.835,depth+.058,1.78,.096,.02);
  for(let i=0;i<5;i++)box(panel,rubber,.51+i*.242,2.833,depth+.075,.05,.11,.012).rotation.z=-.46;
  // 손이 닿는 바깥 고리와 열차 안에서 보이는 안쪽 고리를 같은 높이에 둔다.
  for(const s of [-1,1]){
    const grip=tube(panel,yellow,.15,handleY,depth+s*(handleZ-depth),.05,.56);
    grip.name=s>0?'리안이 잡은 손잡이':'객차 안 손잡이';
    for(const offset of [-.283,.283])tube(panel,steel,.15,handleY+offset,depth+s*.109,.058,.152,'z');
  }
  const lamp=box(panel,red,.98,3.085,18.734,.55,.074,.042);
  const surge=group(panel,'유리 안쪽으로 튀는 물',.97,0,18.611);
  const water=ink(0x3789a6,true,.8),foam=ink(0xa0e8eb,true,.86);
  const surface=box(surge,water,0,1,0,1.245,1,.018);
  const tips=[];
  for(let i=0;i<13;i++){
    const x=(i-6)*.095;
    const crest=box(surge,i%3?foam:glass,x,1,.014,.097,.038,.013);
    const drop=box(surge,foam,x,1,.009,.023,.09,.018);
    drop.rotation.z=Math.sin(i*.73)*.32;
    tips.push({crest,drop});
  }
  return q=>{
    const e=q.exit;panel.position.x=e.edge;
    lamp.material=e.sealed?mint:red;
    const level=Math.max(.98,q.water+.037)+e.head;
    const height=Math.max(.001,level-.954);
    surface.position.y=.954+height*.5;surface.scale.y=height;
    for(let i=0;i<tips.length;i++){
      const {crest,drop}=tips[i];
      const y=level+(.021+.048*e.surge)*Math.sin(6*q.time+i*1.22);
      crest.position.y=y;
      drop.visible=e.surge>.02;
      drop.position.y=y+(.16+.23*Math.abs(Math.sin(i*3.7)))*e.surge;
      drop.scale.y=.2+e.surge*(.88+.57*Math.sin(i));
    }
  };
}

export function startExit(t,q,replay){
  q.exit={edge:replay?shut:held,load:0,release:0,head:replay?.17:0,surge:0,sealed:replay};
  if(!replay)gripExit(t,held,1);
}
export function stepExit(t,q){
  const e=q.exit;
  if(e.sealed)return;
  if(!e.release){
    // 걸쇠가 밀렸다가 리안이 다시 버티는 만큼 팔과 문이 함께 움직인다.
    e.edge=held-.036*(1+Math.sin(q.time*5.4))-.095*e.load;
    t.shift(t.pal,75.30-.082*e.load,19.32,-2.54);
    gripExit(t,e.edge,1);
  }
}

export function* closeExit(t,q,partners,arrived,seal){
  const {S,view,me,pal,sim,shift,animate,api,say,snd}=t;
  const min=sim.ents[13],dy=sim.ents[22],e=q.exit;
  const ax=me.x,az=me.y,ay=view.yaw,ap=view.pitch;
  S.lock=true;S.framed=true;
  pal.lookId=13;
  // 겨울이 이동등 옆으로 비켜 서야 부축하던 두 사람이 문을 빠져나간다.
  const left=72.18,out=20.18;
  const angle=Math.atan2(19.38-out,74.29-left);
  const turn=delta(ay,angle);
  yield* animate(.92,v=>{
    const k=smooth(v),u=smooth(v/.89);
    view.yaw=ay+turn*k;view.pitch=mix(ap,-.077,k);
    shift(me,mix(ax,left,u),mix(az,out,smooth(v/.65)),view.yaw);
  });
  while(!arrived())yield;
  const step=(actor,x,z,dir)=>{
    const dx=x-actor.x,dz=z-actor.y;
    shift(actor,x,z,dir);
    actor.walk=(actor.walk||0)+Math.hypot(dx,dz);
    if(S.dt>0){actor.vx=dx/S.dt;actor.vy=dz/S.dt;}
  };
  const mx=min.x,mz=min.y,dx=dy.x,dz=dy.y;
  yield* animate(.49,v=>{
    const k=smooth(v);
    partners.release(smooth(v/.57));e.load=k;
    step(min,mix(mx,74.84,k),mix(mz,20.26,k),Math.PI/2-2.18*k);
    step(dy,mix(dx,74.05,k),mix(dz,19.92,k),Math.PI/2-2.02*k);
    pal.lookId=22;
    shift(me,left,out,view.yaw);
  });
  partners.clear();
  min.lookId=1;dy.lookId=1;
  // 도윤의 발이 마지막으로 빠진 뒤에만 문을 놓는다.
  yield* say(1,'도윤아, 너도 나왔구나. …셋 다 나왔어. 이제 놓을게!');
  S.lock=true;
  const start=e.edge,px=pal.x,pz=pal.y;
  e.release=1;
  snd('hiss');
  yield* animate(.61,v=>{
    const k=smooth(v/.37),move=smooth((v-.16)/.84);
    gripExit(t,start,1-k);
    e.edge=mix(start,shut,move);
    step(pal,px-.04*k,pz+.225*k,-2.54);
    view.pitch=-.077-.11*move;
    view.yaw=ay+turn-.368*move;
  });
  e.sealed=true;seal();snd('clunk');api.shake?.(.17);
  pal.mood='sorrow';pal.lookId=-1;
  yield* animate(.81,v=>{
    const pulse=smooth(v/.28)*(1-smooth((v-.39)/.61));
    e.surge=pulse;e.head=.17*smooth(v/.31)+.54*pulse;
    view.pitch=-.187+.052*smooth(v);
  });
  min.lookId=dy.lookId=-1;
}

// 열차에서 떨어진 시선이 앞서 움직인 리안을 따라 셔터와 정비로를 찾는다.
export function* followExit(t){
  const {me,view,animate,shift}=t;
  const x=me.x,z=me.y,a=view.yaw,p=view.pitch;
  const turn=delta(a,Math.atan2(.62,2.15));
  yield* animate(.82,v=>{
    const k=smooth(v);
    view.yaw=a+turn*k;view.pitch=mix(p,-.015,k);
    shift(me,mix(x,74.15,k),mix(z,20.04,k),view.yaw);
  });
}
