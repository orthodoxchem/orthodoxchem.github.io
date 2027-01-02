// 5호차 정비 난간. 19~20행은 열차 쪽, 22~23행은 벽 쪽 통로다.
import {G,m,clamp} from './const.js';
import {exitDepth,signalLine} from './flood.js';
import {railSignal} from './railSignal.js';
import {windowHandles,windowBrake,brakeMotion} from './windowBrake.js';
import {exitPanel,startExit,stepExit,closeExit,followExit} from './exitBrace.js';

const west=67.2,east=74.25,track=20.79,railY=1.375;
const ramp=t=>t*t*(3-2*t);
const towards=(v,end,step)=>v+clamp(end-v,-step,step);

function walkway(engine,q,ladder){
  const T=engine?.THREE;
  if(!T?.Mesh||!engine.scene?.add)return {draw(){},dispose(){}};
  const root=new T.Group(),cache=new Map(),owned=new Set();
  root.name='5호차 정비로 · 창 너머의 등불';engine.scene.add(root);
  function own(o){owned.add(o);return o;}
  const cube=own(new T.BoxGeometry(1,1,1));
  const cylinder=own(new T.CylinderGeometry(1,1,1,14));
  function ink(hex,lit=false,alpha=1){
    const k=[hex,lit,alpha].join('/');
    if(!cache.has(k)){
      const props={color:hex,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1};
      cache.set(k,own(lit?new T.MeshBasicMaterial(props):
        new T.MeshStandardMaterial({...props,roughness:.74,metalness:.22})));
    }
    return cache.get(k);
  }
  function mesh(host,geo,mat,x,y,z,dx=1,dy=1,dz=1){
    const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(dx,dy,dz);host.add(o);return o;
  }
  function group(host,name,x,y,z){const g=new T.Group();g.name=name;g.position.set(x,y,z);host.add(g);return g;}
  const steel=ink(0x596e79),rubber=ink(0x1c2a35),brass=ink(0xde8225),yellow=ink(0xffbb44,true),
        red=ink(0xe97357,true),glass=ink(0xfef9c1,true),mint=ink(0x64e6de,true);
  const box=(host,mat,...p)=>mesh(host,cube,mat,...p);
  const tube=(host,mat,x,y,z,r,h,axis)=>{
    const o=mesh(host,cylinder,mat,x,y,z,r,h,r);
    if(axis==='x')o.rotation.z=Math.PI/2;
    if(axis==='z')o.rotation.x=Math.PI/2;
    return o;
  };
  // 물이 차오르는 발판과 머리가 모두 보이도록 창 하단을 낮춘다.
  box(root,steel,70.5,.432,21.5,9,.864,.34);
  box(root,rubber,70.5,.882,21.5,9,.09,.49);
  box(root,steel,70.5,3.13,21.5,9,.13,.53);
  const gauge=[],blue=ink(0x339cff,true);
  const blueMark=m(signalLine),redMark=m(exitDepth(.93));
  for(const x of [66.07,68.96,71.98,74.93]){
    box(root,steel,x,2,21.5,.095,2.3,.19);
    box(root,brass,x,1.14,21.07,.115,.568,.72);
    box(root,yellow,x,railY+.04,21.04,.13,.04,.52);
    // 물에 잠긴 눈금은 보이지 않게 해, 발밑에 남은 높이를 읽을 수 있게 한다.
    for(let i=0;i<4;i++){
      const isLine=i===1||i===3,y=[1.14,blueMark,1.356,redMark][i];
      gauge.push(box(root,i===1?blue:i===3?red:glass,x,y,21.38,isLine?.268:.111,isLine?.061:.031,.036));
    }
  }
  // 실제 사다리의 왼쪽 기둥에 고정된 비상등과 잠기는 고리.
  const sx=ladder.x-.526,sz=ladder.z+.22;
  for(const side of [-.3,.3]){
    gauge.push(tube(root,blue,ladder.x+side,blueMark,sz-.02,.054,.078));
    gauge.push(tube(root,red,ladder.x+side,m(exitDepth(1)),sz-.02,.054,.078));
  }
  box(root,rubber,sx+.118,blueMark,sz,.235,.109,.079);
  gauge.push(tube(root,blue,sx,blueMark,sz,.065,.058));
  const rescue=railSignal(T,own);
  rescue.root.position.set(sx,blueMark,sz);
  rescue.root.scale.setScalar(m(1));root.add(rescue.root);
  for(const z of [track,track+.22]){
    tube(root,steel,70.5,railY,z,.057,9,'x');
    tube(root,yellow,70.5,railY+.031,z,.028,9,'x');
  }
  const gate=group(root,'사다리 앞 주황 셔터',76.5,0,20.94);
  for(const z of [-1.88,1.88])box(root,steel,76.5,2,20.94+z,.24,4,.22);
  for(let j=0;j<7;j++)box(gate,j%2?rubber:brass,0,.22+j*.5,0,.14,.44,3.64);
  for(const a of [-1,1])box(gate,yellow,-.092,1.88,.45*a,.025,.13,1.17).rotation.x=a*.56;
  box(root,steel,76.5,3.77,20.94,.45,.27,4.08);
  const drawHandles=windowHandles({root,group,box,tube,steel,brass,rubber,yellow,mint,glass});
  const pawl=group(root,'겨울 · 걸린 쇠고리',66.16,1.83,21.47);
  box(root,rubber,66.22,1.16,21.45,.24,1.91,.72);
  box(pawl,brass,0,0,0,.22,.35,.43);
  const hoop=own(new T.TorusGeometry(.21,.041,8,20));
  mesh(pawl,hoop,yellow,-.16,.08,0).rotation.y=Math.PI/2;
  const reel=tube(root,brass,66.12,2.56,21.52,.326,.27,'x');
  const spoke=box(root,steel,65.96,2.56,21.52,.06,.12,.62);
  for(const z of [21.24,21.8])tube(root,rubber,66.14,2.19,z,.038,.81);
  tube(root,rubber,71.27,3.04,21.36,.05,10.58,'x');
  // 램프는 바퀴 두 개가 난간을 물고 있는 이동등이다. 손을 놓아도 레일 위에 남는다.
  const lamp=group(root,'창가 이동등',east,railY,track);
  for(const x of [-.17,.17]){
    tube(lamp,rubber,x,.10,0,.111,.12,'z');
    tube(lamp,brass,x,.10,-.061,.052,.03,'z');
  }
  // 손잡이는 남기고 렌즈를 낮춰서 불빛이 물에 닿는 지점까지 볼 수 있다.
  box(lamp,brass,0,.14,.01,.52,.145,.3);
  tube(lamp,rubber,0,.14,.07,.092,.34,'z');
  tube(lamp,glass,0,.14,.266,.078,.081,'z');
  tube(lamp,rubber,0,.17,-.235,.051,.56,'x').name='민서 · 이동등 손잡이';
  for(const x of [-.23,.23])tube(lamp,brass,x,.17,-.17,.041,.21,'z');
  const glow=ink(0xffe79d,true,.135);
  const beam=mesh(lamp,own(new T.CylinderGeometry(1.55,.078,1,24,1,true)),glow,0,.06,1.47);
  const pole=mesh(root,own(new T.RingGeometry(.86,1,38)),ink(0xffdc83,true,.86),east,1.22,22.8,1.55,.55,1);
  pole.rotation.x=-Math.PI/2;
  const marks=own(new T.RingGeometry(.77,1,20));
  const steps=[0,1,2].map(()=>{
    const mat=own(new T.MeshBasicMaterial({color:0xe7fffc,transparent:true,depthWrite:false}));
    const ripple=mesh(root,marks,mat,0,0,0,1,1,1);
    ripple.rotation.x=-Math.PI/2;ripple.visible=false;
    return {ripple,time:-10};
  });
  let step=0;
  const spot=new T.PointLight(0xffd482,4.7,3.8,2);
  spot.position.set(0,.67,1.5);lamp.add(spot);
  const pips=[];
  box(root,rubber,70.5,1.28,21.44,9,.097,.088);
  for(let i=0;i<=7;i++){
    const x=west+i;
    const p=box(root,red,x,1.28,21.37,.39,.047,.048);
    pips.push(p);
  }
  const gateSignal=box(gate,red,-.14,2.62,0,.034,.15,1.32);
  const drawExit=exitPanel({root,group,ink,box,tube,steel,brass,rubber,yellow,red,glass,mint});
  return {draw(){
    drawExit(q);
    rescue.light(q.water<blueMark?1:0);
    for(const m of gauge)m.visible=m.position.y>q.water;
    const sway=brakeMotion(q,1);
    drawHandles(q);spoke.rotation.x=13*q.gate+sway;
    reel.rotation.x=spoke.rotation.x;
    pawl.position.y=1.83+q.lift*.32+sway;
    gate.position.y=q.gate*3.38;gateSignal.visible=q.gate<.64;
    lamp.position.x=q.lamp;pole.position.set(q.lamp,q.water+.036,22.84);
    pole.visible=q.phase!=='door'&&q.phase!=='ladder';beam.visible=pole.visible;
    const high=q.brake&&q.phase==='hold'&&q.brake.stage!=='inspect';
    if(high)pole.visible=false;
    const fall=railY+.14-(high?2.1:pole.position.y),reach=(high?21.91:pole.position.z)-track-.30;
    beam.scale.x=beam.scale.z=high?.35:1;
    beam.rotation.x=Math.PI/2+Math.atan2(fall,reach);
    beam.scale.y=Math.hypot(fall,reach);
    beam.position.set(0,.14-fall/2,.30+reach/2);
    // 발이 물에 들어간 자리에서 파문이 번진다. 도윤이 멈추면 마지막 파문만 남는다.
    if(q.phase==='light'&&east-q.doyun>=step*.64+.13){
      const r=steps[step%3];r.time=q.time;
      r.ripple.position.set(q.doyun-.10,0,22.56+(step%2?.12:-.12));
      step++;
    }
    for(const {ripple,time} of steps){
      const age=(q.time-time)/.82;
      ripple.visible=age<1;
      if(!ripple.visible)continue;
      ripple.position.y=q.water+.05;
      ripple.scale.setScalar(.09+.43*age);
      ripple.material.opacity=.93*(1-age);
    }
    spot.intensity=q.lit?4.2:1.2;
    for(let i=0;i<pips.length;i++)pips[i].material=q.doyun<=west+i+.18?mint:
      Math.abs(q.lamp-west-i)<.8?yellow:red;
  },dispose(){root.removeFromParent();for(const a of owned)a.dispose();}};
}

// 문에서 만났던 동료를 실제 길 위로 이동시킨다. 모퉁이와 창 사이 간격은 시뮬레이션의 충돌 지도를 따른다.
function escort(t,id,x,z,speed,dir){
  const {sim,npc,shift}=t,e=sim.ents[id];
  npc(id);e.pose=null;e.lookId=-1;
  const path=sim.findPath(e.x,e.y,x,z,e,3500);
  if(path.length>1)path.shift();
  path.push([x,z]);
  let u=e.x,v=e.y,walk=e.walk,j=0;
  return dt=>{
    let left=speed*dt;
    const a=u,b=v;
    while(j<path.length&&left>0){
      const [nx,nz]=path[j],d=Math.hypot(nx-u,nz-v);
      if(d<=left){u=nx;v=nz;j++;left-=d;}
      else{u+=(nx-u)*left/d;v+=(nz-v)*left/d;left=0;}
    }
    const done=j===path.length;
    shift(e,u,v,done?dir:Math.atan2(v-b,u-a));
    if(dt>0){e.vx=(u-a)/dt;e.vy=(v-b)/dt;}
    e.walk=walk+=Math.hypot(u-a,v-b);
    return done;
  };
}

export function* oppositeDoor(t,{focus,reach,cross,stop,partners,replay,startRail}){
  const {me,pal,sim,S,engine,view,api,animate,say,shift,U,snd,npc,hud}=t;
  const min=sim.ents[13],dy=sim.ents[22];
  const q=S.windowRail={phase:'door',time:0,lamp:east,lit:false,water:0,doyun:east,
    wobble:.073,lift:0,gate:0};
  const saved=new Map(),gate=[];
  function wall(x,z,type){
    const key=z*G.W+x;saved.set(key,sim.t[key]);sim.t[key]=type;return key;
  }
  startExit(t,q,replay);
  const seal=()=>{for(const x of [73,74])wall(x,18,G.T.HULL);};
  const art=walkway(engine,q,S.A.ladder),prior=S.pipe;
  let helpers=[],disposed=false,catchUp=false,arrived=false;
  // 1부의 기존 일시정지ㆍ재시작ㆍ종료 경로에 장면 수명과 임시 충돌벽을 함께 묶는다.
  S.pipe={update(dt,freeze){
    prior?.update(dt,freeze);q.time+=dt;
    stepExit(t,q);
    const w=S.flood;
    if(w)q.water=m(exitDepth(w.visibleLevel??w.level));
    if(partners&&!arrived)arrived=partners.step(dt,catchUp);
    helpers=helpers.filter(fn=>!fn(dt));
    if(q.phase==='ladder')approach(dt);
    if(dy.grip==='cart'){
      const movement=brakeMotion(q,q.brake?.side??0);
      dy.gripLift=(1.64+movement-1.163)/.15;
      shift(dy,q.brake?.heldX??west,22.58,-Math.PI/2);
    }
    art.draw();
  },dispose(){
    if(disposed)return;disposed=true;
    for(const [key,tile] of saved)sim.t[key]=tile;
    partners?.clear();
    pal.counterHand=null;
    min.bagHand=null;dy.grip=null;dy.gripLift=0;
    art.dispose();prior?.dispose();S.windowRail=null;
  }};
  if(!replay){
    const aisle=['통로 끝 오른쪽, 리안이 잡은 옆문을 넘어 열차 밖으로 나가.','정비로까지 한 발 더 나가야 해.'];
    const end=['끝문은 막혔어. 한 걸음 돌아와서 리안이 있는 옆문으로 나가.'];
    yield* cross([74.23,19.55,1.2],'사다리 쪽 옆문으로 함께 나오기',{
      get '5호차'(){return me.x>=75?end:aisle;},
      outside:['리안이 잡은 문을 지나 정비로까지 한 걸음 더 나가.']
    },{r:.73,pass:true,place:'옆문 밖',reason:'리안이 문을 버티는 동안 셋이 함께 나가자',
      tick(g){
        // 옆문은 두 칸 너비다. 왼쪽 문설주에 붙어 걸어도 같은 턱을 넘는다.
        if(me.x>73&&me.x<75&&me.y>=18.82){g.x=me.x;g.y=me.y;}
      }});
    stop();catchUp=true;
    const lock=S.lock;
    yield* closeExit(t,q,partners,()=>arrived,seal);
    S.lock=lock;
  }else seal();
  for(let x=66;x<75;x++)wall(x,21,G.T.WINDOW);
  for(let z=19;z<23;z++)gate.push(wall(76,z,G.T.HULL));
  // 북쪽과 남쪽 난간 사이로 한 칸씩 돌아서 갈 수 있다.
  const send=(...args)=>helpers.push(escort(t,...args));
  function* together(){const before=S.lock;S.lock=true;while(helpers.length)yield;S.lock=before;}
  S.framed=true;
  if(!replay){
    // 창 끝은 한 사람 폭이다. 리안이 모퉁이를 돌고 나서 도윤이 들어간다.
    send(1,75.38,23.21,3.16,Math.PI);
    snd('clunk');api.shake?.(.2);
    yield* followExit(t);
    send(13,75.23,19.40,3.25,2.08);
    yield* say(1,'열차 쪽 물은 막았어. 근데 사다리 앞에 셔터가 내려왔어!');
    // 노란 이동등과 사다리에 달린 구조 신호용 등을 먼저 구별한다.
    yield* focus(74.93,21.38,-.18,.36);
    yield* say(1,exitDepth(S.flood.level)<signalLine?
      '저 파란 줄이 94cm야. 물이 거기 닿기 전에 덮개를 열면 신호용 비상등도 꺼낼 수 있어.':
      '파란 줄까지 물이 찼어. 비상등은 두고 가자. 내 폰으로 신호를 보낼게.');
    send(22,east,22.58,3.38,-Math.PI/2);
    yield* focus(east,22.62,-.07,.62);
    yield* together();
    yield* say(22,'줄이 창 끝에 걸렸어. 내가 당길게. …물속에 발판이 안 보여.');
    yield* say(13,'발판까지 물이 차고 있어! 겨울아, 그 노란 등 좀 옆으로 밀어 봐!');
    yield* focus(east,22.58,-.13,.37);
    startRail();
  }else{
    U('toast','차민서','노란 등으로 도윤이 발밑을 비춰 줘!',2.6);
  }
  const lightTips=['난간을 따라 오른쪽으로 걸어. 노란 등이 옆으로 움직여.',
    '등이 앞서면 도윤이가 멈춰. 도윤이 앞까지 돌아가서 다시 맞춰 줘.'];
  yield* reach([east,20.39,1.16],'사다리 앞 노란 이동등 잡기',
    ['창 쪽으로 다가가서 노란 손잡이부터 잡아.','아직 옆으로 가지 말고 도윤이 바로 앞쪽 난간을 봐.'],{
    r:1.22,place:'노란 이동등',reason:'도윤이 발밑이 안 보인다',arrival:'노란 이동등 잡기',face:[east,22.6]});
  snd('mtick');sim.gesture(me,'reach');q.phase='light';q.lit=true;
  // 이때만 창을 향한 채 옆걸음으로 간다. 빛을 놓쳐도 친구가 서 있던 자리부터 잇는다.
  const ox=me.x,oz=me.y,yaw=view.yaw,pitch=view.pitch;
  const delta=Math.atan2(Math.sin(Math.PI/2-yaw),Math.cos(Math.PI/2-yaw));
  yield* animate(.41,v=>{
    const a=ramp(v);view.yaw=yaw+delta*a;view.pitch=pitch+(-.065-pitch)*a;
    shift(me,ox+(east-ox)*a,oz+(19.98-oz)*a,view.yaw);
  });
  S.framed=false;
  let lost=0,spoken=false,mark=0;
  const feet=new Map([dy,pal,min].map(e=>[e,{x:e.x,z:e.y,walk:e.walk}]));
  const slide=(e,x,z,dir,dt)=>{
    const p=feet.get(e),dx=x-p.x,dz=z-p.z;
    p.x=x;p.z=z;e.walk=p.walk+=Math.hypot(dx,dz);
    shift(e,x,z,dir);
    if(dt>0){e.vx=dx/dt;e.vy=dz/dt;}
  };
  U('toast','차민서',api.touch?'창을 보면서 오른쪽으로 천천히 걸어.':'창을 본 채로 D를 짧게 눌러서 걸어 봐.',3.3);
  let lastCue='',reply='';
  yield* reach([73.12,19.95,1.2],'난간 끝까지 도윤의 발밑 비추기',lightTips,{
    r:.79,place:'도윤',reason:'도윤의 발밑에 노란 빛을 맞춘다',atHint:lightTips[0],
    tick(g,dt){
      const lane=me.y>19&&me.y<21.04,prev=q.doyun;
      q.lamp=towards(q.lamp,clamp(me.x,west+.37,east),dt*5.3);
      q.lit=lane&&Math.abs(q.lamp-prev)<1.55;
      // 겨울이 멈추면 도윤도 빛 안에서 멈춘다. 미리 한 걸음을 내딛어도 좁은 화면 안에 남는다.
      if(q.lit)q.doyun=Math.min(prev,towards(prev,Math.max(west,q.lamp-.84),dt*1.52));
      const walking=q.doyun<prev;
      slide(dy,q.doyun,22.58,walking?Math.PI:-Math.PI/2,dt);
      slide(pal,towards(feet.get(pal).x,q.doyun+1.1,dt*1.95),23.21,walking?Math.PI:-Math.PI/2,dt);
      slide(min,towards(feet.get(min).x,Math.min(74.96,q.doyun+1.38),dt*1.88),19.43,walking?Math.PI:1.57,dt);
      if(east-q.doyun>mark+1){mark++;snd('mtick');}
      const end=q.doyun<=west+.005;
      lost=q.lit?0:lost+dt;
      if(lost>.38&&!spoken){spoken=true;U('toast','권도윤','잠깐, 빛이 멀어졌어! 여기서 기다릴게.',2.45);}
      if(q.lit)spoken=false;
      g.x=end?67.22:Math.max(west+.12,q.doyun-(q.lit?1.08:.5));
      g.face=[q.doyun,22.58];
      // 즉시 돌아가야 하는 위치는 g.x, 남은 거리는 도윤이 안전하게 걸은 만큼만 줄어든다.
      g.walkLeft=end?'난간 끝':(Math.max(1,Math.ceil((q.doyun-west)*7.5))/10).toFixed(1)+' m 남음';
      g.place=end&&q.lit?'민서':'도윤';
      g.arrival=end?'민서에게 이동등 건네기':q.lit?'도윤과 나란히 걷기':'빛 다시 맞추기';
      // 방향은 난간을 바라볼 때만 고정된다. 옆이나 뒤를 보면 현재 화면의 이동키를 표시한다.
      const waiting=q.lit&&!end&&q.lamp<q.doyun-.67;
      const sign=q.lit?Math.sign(g.x-me.x):Math.sign(q.doyun-q.lamp);
      const rel=(sign>0?0:Math.PI)-view.yaw;
      const dir=(Math.round(rel*2/Math.PI)%4+4)%4;
      const toward=['앞으로','오른쪽으로','뒤로','왼쪽으로'][dir];
      const key='WDSA'[dir];
      const side=api.touch?toward:key+'를 눌러 '+toward;
      const cue=!lane?'lane':!q.lit?'lost':end?'pass':waiting?'wait':'walk';
      const state=cue+'-'+dir;
      g.lightCue=lane?{arrow:waiting?'':'↑→↓←'[dir],help:waiting?'잠깐 멈추기':(api.touch?'':key+' · ')+toward+' 한 걸음'}:null;
      if(state!==lastCue){
        lastCue=state;
        if(cue==='lane')reply='창 너머 도윤이 보이는 난간 쪽으로 돌아와.';
        else if(cue==='lost')reply=side+' 돌아와. 도윤이 발밑을 다시 비춰 줘.';
        else if(cue==='pass')reply=side+' 조금 더 걸어서 민서에게 등을 넘겨 줘.';
        else if(cue==='wait')reply='잠깐 멈춰. 도윤이 불빛 안으로 따라오고 있어.';
        else reply=side+' 천천히 걸어. 이동등이 같이 움직여.';
        t.hints(reply,waiting?'도윤이 불빛 가운데에 오면 다시 움직여.':'물에 비친 빛 안에 도윤의 발이 들어오게 해.');
      }
      g.reason=cue==='lost'?'도윤이 멈췄다. 불빛을 맞추자':cue==='wait'?'도윤이 따라올 때까지 잠깐 멈추자':
        cue==='lane'?'창가 난간으로 돌아가자':cue==='pass'?'민서에게 이동등을 넘기자':'노란 불빛을 도윤의 발에 맞춰 걷자';
      g.atHint=reply;hud.quest.text=g.reason;
      // 안내점이 이동하는 도중에 'E 조사'가 깜빡이지 않도록 도착 판정은 마지막 창에서만 한다.
      g.r=end&&q.lit?.97:0;
      g.pass=end&&q.lit;
    },
    away(){U('toast','이동등',reply,1.75);return true;},
    accept(){return false;}
  });
  q.phase='hold';S.framed=true;
  min.lookId=22;
  const hx=me.x,hz=me.y,md=feet.get(min).x;
  yield* animate(.45,v=>{
    const p=ramp(v);
    shift(me,hx+(66.98-hx)*p,hz+(19.78-hz)*p,view.yaw);
    slide(min,md+(67.9-md)*p,19.43+.69*p,Math.PI/2,S.dt);
  });
  yield* focus(67.78,20.68,-.16,.29);
  yield* say(13,'여긴 내가 비출게. 겨울아, 저 주황색 고리가 자꾸 튕겨.');
  const lampStart=q.lamp;
  npc(22,{aim:{x:west,y:21.6}});
  yield* animate(.52,v=>{
    q.lamp=lampStart+(west+.37-lampStart)*ramp(v);
    min.bagHand={x:q.lamp,y:railY+.14,z:track-.235,weight:ramp(v)};
    dy.grip='cart';dy.gripLift=3.16;
  });
  yield* reach([65.54,21.47,1.21],'사다리 셔터의 걸린 고리 살피기',
    ['창 끝을 돌아 주황색 고리로 가.','난간 양쪽에서 잡을 수 있어.'],{
      r:.83,place:'주황 고리',reason:'손잡이가 흔들릴 때마다 고리가 도로 걸린다',arrival:'주황 고리 살피기',face:[66.16,21.47],
      atHint:'바로 앞이야. 주황 고리가 언제 튀는지 살펴봐.'
  });
  yield* windowBrake(t,q,{focus,reach,slide});
  yield* focus(66.16,21.47,-.08,.31);
  yield* reach([65.54,21.47,1.21],'사다리 셔터 고리 띄우기',
    ['유리 난간 끝에 있는 주황 고리로 돌아가.','처음에 고리가 튀어 오르던 곳이야. 가까이 붙어 봐.'],{
      r:.83,place:'주황 고리',reason:'도윤이 손을 댄 쪽부터 떨림이 잦아들었다',arrival:'고리 띄우기',face:[66.16,21.47],
      atHint:'도윤이가 손잡이를 잡았어. 지금 고리를 띄워 보자.',
      away(){U('toast','차민서','창 끝까지 더 가 봐. 주황 고리가 멈췄어!',2.1);return true;}
  });
  q.phase='release';sim.gesture(me,'reach');snd('power');
  yield* animate(.56,v=>{q.lift=ramp(v);});
  yield* focus(76.5,21.46,.017,.51);
  snd('clunk');
  yield* animate(1.1,v=>{q.gate=ramp(v);});
  for(const k of gate)sim.t[k]=saved.get(k);
  yield* say(1,'열렸다! 겨울아, 이번엔 우리가 비춰 줄게.');
  send(1,75.36,23.51,2.2,Math.PI);
  yield* animate(.32,()=>{dy.grip=null;dy.gripLift=0;});
  q.phase='return';
  const round='사다리는 잠깐만. 창 끝을 돌아 반대편에 선 도윤에게 가.';
  const call='도윤 앞에서 같이 가자고 불러 줘.';
  let direction=round;
  yield* reach([dy.x,22.88,1.2],'창 반대편 도윤에게 돌아가기',
    [round,call],{
      r:1.23,place:'도윤 곁',reason:'도윤이 아직 손잡이 옆에 서 있다',face:[dy.x,dy.y],arrival:'도윤에게 같이 가자고 말하기',
      atHint:call,
      tick(g){
        const next=me.y<22?round:me.x>g.x+g.r?'도윤이를 지나쳤어. 주황 고리가 있던 창 끝 쪽으로 돌아가.':
          '창 뒤편이야. 손잡이 옆 도윤이에게 가까이 가.';
        if(next!==direction){direction=next;t.hints(next,call);}
      }
  });
  sim.gesture(me,'wave');
  yield* focus(dy.x,dy.y,-.15,.31);
  yield* say(0,'도윤아, 이번엔 같이 가자.');
  sim.gesture(dy,'reach');
  yield* say(22,'응. 봐, 이번엔 손 놨어.');
  npc(22,{mode:'follow',who:0,keep:1.15});S.framed=false;
  // 난간과 셔터 사이를 지나는 동안은 도윤에게 말을 건 시점을 유지한다.
  // 사다리를 잡거나 재시작하면 정비로와 함께 이 값도 사라진다.
  q.toLadder=true;
  yield* focus(75.48,22.68,-.06,.42);
  yield* reach([75.43,22.47,1.15],'사다리 앞에서 넷이 모이기',
    ['노란 등이 가리키는 셔터 앞으로 가.'],{
      r:1.1,place:'셔터 앞',reason:'이번엔 리안과 민서가 길을 비춰 준다',pass:true,
      tick(g,dt){
        // 오른손을 떼지 않고 옆걸음으로 두 사람의 앞길을 함께 비춘다.
        q.lamp=towards(q.lamp,clamp(me.x+.8,west+.37,east),dt*3.24);
        min.bagHand.x=q.lamp;
        slide(min,q.lamp+.33,20.12,Math.PI/2,dt);
        // 다가오는 둘을 확인한 뒤 리안이 먼저 사다리 쪽으로 몸을 돌린다.
        if(pal.x>=75.3)pal.dir=Math.PI*(1+ramp(clamp((me.x-72)/2,0,1)));
      }
  });
  while(q.lamp<east){
    yield* animate(.32,v=>{
      q.lamp=towards(q.lamp,east,S.dt*3.24);
      min.bagHand.x=q.lamp;
      slide(min,q.lamp+.33,20.12,Math.PI/2,S.dt);
    });
  }
  yield* animate(.27,v=>{min.bagHand.weight=1-ramp(v);});
  min.bagHand=null;
  yield* together();q.phase='ladder';
  // 리안이 통로 한복판에 서서 뒤따라오는 두 친구를 막지 않게 한다.
  npc(1,{mode:'goto',x:77.54,y:23.48,keep:.17,moving:true});
  S.allowWalkAhead=true;
  // 겨울과 도윤은 창 남쪽, 민서는 북쪽 길로 접근한다. 겨울이 위로 올라간
  // 다음에만 빈 기둥 옆으로 선다. 난간 장면이 끝나도 걸음은 잇는다.
  const {x,z}=S.A.ladder;
  let speed=0;
  min.lookId=-1;
  function approach(dt,high=false){
    if(!(dt>0))return;
    const p=feet.get(min);
    const tx=high?x+.79:Math.max(p.x,clamp(me.x+.68,76.42,x+.72));
    const ty=high?z+.16:clamp(me.y-.82,19.48,20.12);
    const dx=tx-p.x,dz=ty-p.z,d=Math.hypot(dx,dz);
    const facing=d>.01?Math.atan2(dz,dx):high?3.04:Math.PI/2;
    const angle=Math.atan2(Math.sin(facing-min.dir),Math.cos(facing-min.dir));
    const dir=min.dir+clamp(angle,-dt*6,dt*6);
    speed=towards(speed,Math.min(2.28,Math.sqrt(18*d)),dt*12);
    const step=Math.min(d,dt*speed*Math.max(0,Math.cos(facing-dir)));
    const k=d?step/d:0;
    slide(min,p.x+k*dx,p.z+k*dz,dir,dt);
  }
  return approach;
}
