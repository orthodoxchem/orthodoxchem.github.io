// 기본 본편. 저장점은 낙오자를 발견한 자리와 실제로 도착한 자리 사이에만 둔다.
import { mountRear,checkRear } from './four_rear.js';
import { crossStep, keepStep, enterCafe } from './four_step.js';
import { crash } from './story_book.js';
import {notch,liftState,liftStep} from './relief.js';
import { createFrost, createCollapse } from './frost.js';
import { cartTilt,cartStop,cartBagX } from './story_art.js';
import { location as trainLocation } from './minimap.js';
import { oppositeDoor } from './oppositeDoor.js';
import { holdExit,takeShoulder } from './evacPair.js';
import { pullPin,plantRack,braced } from './pinRack.js';
import { G,m } from './const.js';
import { waterDepth,exitDepth,signalDry,blockedByWater } from './flood.js';
import { doorWitness } from './doorWitness.js';
import { cartBrake } from './cartBrake.js';
import { readDoor } from './doorTrace.js';
import { doorApproach,doorCue,doorStep } from './doorApproach.js';
import { crossCafe,keepCafe,prepareCafe } from './four_counter.js';
import { cafePhone } from './cafePhone.js';

export const fourChapters={
  intro: ['터널에 들어가기 전',39.52,17.5,0],
  signal:['매점으로 가는 길',39.52,17.5,0],
  care:  ['민서의 다친 팔',51.63,16.31,Math.PI],
  counter:['가방 고리를 잡아',51.42,17.38,0],
  door:  ['닫힌 문',51.42,17.38,0],
  run:   ['한 사람의 발소리',63.12,15.5,0],
  last:  ['대답',74.42,17.27,Math.PI]
};
const cast=[0,1,13,22];
// 안내 경로와 직접 조작 모두 같은 지형을 읽는다. 5호차 밖은 붕괴했고
// 객차 안쪽 한 칸은 카트를 고정한 뒤에만 통과할 수 있다.
function setGate(sim,S,closed){
  const car=sim.cars[4],gate=(car.y0+3)*G.W+car.x0;
  sim.t[gate]=closed?G.T.HULL:G.T.CAR;
  sim.fourGate=S.gate=closed;
}
export function fourStage({S,F,sim,me,put,follow,view},id){
  sim.ents[13].leading=sim.ents[22].onShoulder=0;
  sim.ents[13].shelfHand=null;S.pullPin=false;
  sim.ents[22].emptyHands=false;
  sim.me.doorGrip=sim.me.doorHelp=sim.ents[22].doorGaze=sim.ents[22].reply=null;
  sim.ents[13].reply=sim.ents[13].bagHand=sim.ents[13].doorGaze=null;
  S.four=true;S.power=id==='intro'?1:.49;
  const car=sim.cars[4];
  for(let z=1;z<G.H-1;z++){
    const tile=z*G.W+car.x0;
    if((z<car.y0||z>car.y1)&&!G.SOLID[sim.t[tile]])sim.t[tile]=G.T.RUBBLE;
  }
  // 5호차 북측은 낙석으로 폐쇄되었다. 객실 지형과 미니맵, G의 탐색이 모두 같은 벽을 본다.
  for(let x=car.x0+1;x<car.x1;x++){
    const n=car.y0*G.W+x;
    if(sim.t[n]===G.T.CAR)sim.t[n]=G.T.HULL;
  }
  // 화물칸 쪽 끝문으로 정비로에 먼저 나오지 않는다. 네 사람 모두 옆문으로 탈출한다.
  sim.t[(car.y0+3)*G.W+car.x1]=G.T.HULL;
  setGate(sim,S,!['run','last'].includes(id));
  for(const e of sim.ents){
    e.grip=null;e.gripLift=0;e.frostBack=0;e.counterHand=null;e.bagHand=null;e.inactive=!cast.includes(e.id); e.alive=!e.inactive;
    if(e.inactive){e.hp=0;e.down=true;}
  }
  put(1,40.9,17.45,'crouch',Math.PI);
  put(13,50.47,16.35,'crouch',.12);
  put(22,65.42,14.32,null,2.3);
  if(id==='counter')F.aidStage=3;
  if(id==='care')put(1,52.5,16.9,null,Math.PI);
  if(['door','run','last'].includes(id)){
    const gate=id==='run',far=id==='last';
    put(1,far?74.5:gate?61.84:52.38,far?18.62:gate?15.78:17.68);follow();
    put(13,far?73.5:gate?61.45:50.66,far?17.44:gate?16.65:18.36);
    F.aidStage=3;
    if(far)put(22,67.38+cartTilt(cartStop).dx,14.68,'crouch',Math.PI);
    if(far&&F.stayed&&!F.railStart){
      me.x=67.34;me.y=15.675;me.dir=view.yaw=-1.51;view.pitch=-.12;
      put(1,68.61,15.5,null,0);
      put(13,66.417,16.205,null,-1.64);
    }
  }
  for(const i of cast.slice(1))sim.ents[i].mood='fear';
}

// 물은 자유 조작 구간에만 차오른다. 메뉴, 대화, 컷, 처치 중에는 읽는 시간에 벌점을 주지 않는다.
export function flowWater(S,dt,api,snd,U){
  const w=S.flood;
  if(!w)return false;
  if(w.lost){
    if(w.lost<.55&&w.lost+dt>=.55)U('fade',1,.4);
    w.lost+=dt;
    return w.lost>1.03;
  }
  w.active=!!(w.running&&S.goal&&!S.lock&&(!S.dial||['tow','hatch','relief'].includes(S.dial.kind))&&(!S.used||S.dial));
  if(!w.active)return false;
  const prev=w.remaining;
  w.remaining=Math.max(0,prev-dt);
  const level=w.level;
  w.level=w.start+(w.end-w.start)*(1-w.remaining/w.duration);
  if(w.zone&&signalDry(level)&&!signalDry(w.level)&&w.remaining>0){
    snd('hiss');
    U('toast','홍리안','비상등은 잠겼어. 우린 아직 나갈 수 있어!',2.7);
  }
  if(prev>8&&w.remaining<=8){api.shake?.(.29);snd('rumble');}
  if(w.remaining>0)return false;
  w.blocked=blockedByWater(S);
  w.active=false;w.lost=.001;S.lock=true;S.goal=null;
  snd('rumble');api.shake?.(.43);
  return false;
}

export function fourScript(t){
  const {sim,me,pal,S,F,hud,api,art,view,put,npc,follow,shift,U,snd,ev,mods,safe,
    say,lines,choose,wait,animate,mission,hints,visit,dial,step}=t;
  const min=sim.ents[13],doyun=sim.ents[22];
  S.collapse=createCollapse(t.engine,sim.cars[4],S.gate&&S.id!=='door');
  const focus=(x,z,pitch,secs=.42)=>{
    const a=view.yaw,b=view.pitch,q=Math.atan2(z-me.y,x-me.x)-a;
    return animate(secs,v=>{view.yaw=a+Math.atan2(Math.sin(q),Math.cos(q))*v;view.pitch=b+(pitch-b)*v;});
  };
  const failuresHere=()=>F.failedAt===S.id?F.failures||0:0;
  function flood(start,end,seconds,warning,prior=0,zone=''){
    const earned=Math.min(3,Math.max(0,failuresHere()-prior));
    const duration=seconds>0?seconds+earned*10:0;
    S.flood={start,end,level:start,remaining:duration,duration,warning,zone,active:false,running:seconds>0};
  }
  // 이미 끝낸 난간 응답이나 도윤 구조는 같은 장면 안에서 반복하지 않는다.
  function markSafe(kind){
    const w=S.flood;
    S.safePoint={kind,level:w.level,left:w.remaining,prior:failuresHere()};
  }
  function resumeAt(kind,end,warning){
    const p=S.safePoint;
    if(p?.kind!==kind)return false;
    // 앞 구간에서 보조 시간을 모두 받은 경우에도 이 지점에서 다시 움직일 기회가 있다.
    flood(p.level,end,p.left,warning,p.prior,kind==='rail'?'rail':'');return true;
  }
  function stop(){
    const w=S.flood;
    if(w){w.running=w.active=false;F.level=w.level;}
  }
  function* knock(source,tap,distant=false){
    // 음소거 상태에서도 같은 박자와 어느 쪽에서 온 응답인지 보인다.
    const prior=S.lock;
    S.lock=true;
    let beat=0;
    for(const gap of distant?[.19,.52]:[.19,.52,.62]){
      hud.knock={source,beat:++beat};
      tap?.();
      if(distant){
        // 닫힌 3호차 옆문 틈으로 들려온다. 카페칸 안의 난간은 아직 보이지 않는다.
        const car=sim.cars[2];
        safe(mods().audio,'play','knock',car.x0+10,car.y0+.5);
      }else snd('knock');
      yield* wait(gap,distant);
    }
    hud.knock=null;
    if(distant){
      // 마지막 박자가 올 자리에 물소리만 남긴다. 자막과 겨울의 말은 겹치지 않는다.
      snd('hiss');yield* wait(.36,true);
    }
    S.lock=prior;
  }
  function* reach(where,label,tips,opts={}){
    S.allowWalkAhead=false;
    mission(label,[label],tips);
    if((yield* visit(where,label,{...opts,tips}))===false)return false;
    step(0);
    return true;
  }
  // 우회하거나 되돌아갔을 때도 미니맵에 표시되는 실제 위치에 맞춰 안내한다.
  function* cross(where,label,byPlace,opts){
    const current=()=>byPlace[trainLocation(sim,me.x,me.y)]||byPlace.outside;
    let tips=current();
    yield* reach(where,label,tips,{...opts,tick(g,dt){
      const next=current();
      if(tips!==next){tips=next;hints(...tips);}
      return opts.tick?.(g,dt);
    }});
  }
  function* answer(where,label,source,reason,r,tap){
    const beat=hud.beats={source,count:0,rest:false,assist:false};
    let pause=0;
    yield* reach(where,label,['두 번 두드리고, 한 박자 쉬고, 한 번 더.'],{
      r,reason,rhythm:beat,arrival:label,
      atHint:source+'에 두 번, 한 박자 쉬고 한 번 더.',
      tick(g,dt){
        pause=Math.max(0,pause-dt);
        beat.rest=pause>0;
        tap?.move?.(dt);
      },
      accept(){
        if(beat.rest){beat.assist=true;return false;}
        beat.count++;
        if(beat.count===2){pause=.5;beat.rest=true;}
        tap?.();if(!tap?.move)sim.gesture(me,'reach');snd('knock');
        ev('beat',{source,beat:beat.count});
        return beat.count===3;
      }
    });
    yield* animate(.37,()=>tap?.move?.(S.dt));
    hud.beats=null;
    S.afterBeats=true;
  }
  function pipe(ice){
    S.pipe??=createFrost(t.engine,64,16.52);
    S.freeze=ice;
    if(ice===1)S.pipe.relief?.(notch,true);
  }
  function* frameGate(yaw,pitch){
    const ox=me.x,oz=me.y,oa=view.yaw,op=view.pitch;
    yield* animate(.52,v=>{
      const k=v*v*(3-2*v);
      view.yaw=oa+k*Math.atan2(Math.sin(yaw-oa),Math.cos(yaw-oa));view.pitch=op+(pitch-op)*k;
      shift(me,...doorStep(ox,oz,k),view.yaw);
    });
  }
  function pair(){
    follow();pal.mood='fear';
    min.pose=null;min.lookId=1;
    npc(13,{mode:'follow',who:1,keep:1.32});
  }
  function* intro(){
    S.ride='ride';pal.pose=null;pal.mood=null;
    mountRear(t,true);
    ev('chapter',{n:1,title:'터널에 들어가기 전'});
    yield* lines('수학여행 첫날. 선생님이 카메라를 들자 우리 반 서른 명이 3호차에 모였다.');
    S.ride='classPic';
    yield* say(1,'겨울아, 내 옆에! 안경만 나와. 도윤아, 민서 가렸어!');
    S.ride='classJoin';
    yield* animate(1.65,()=>{});
    snd('shutter');U('fade',.26,.055);yield* animate(.085,()=>{});U('fade',0,.13);
    yield* animate(.52,()=>{});
    U('fade',1,.15);yield* animate(.18,()=>{});U('fade',0,.24);
    let hit=0;
    yield* knock('내 등받이',()=>{S.ride='backrest'+(++hit);});
    // 겨울이 실제로 대답한 말만 이후 매점과 발판에 남긴다.
    S.ride='ear';
    F.yellowStraw=(yield* choose('snack','뒷자리 민서가 내 등받이를 두 번, 쉬고 한 번 쳤다. 매점에 같이 가자는 신호다.',
      ['“오늘은 혼자 갔다 와. 나 좀 잘게.”','“나도 갈게. 내 거엔 노란 빨대 꽂아 줘.”']))===1;
    // 민서가 먼저 떠난다. 가방의 노란 고리는 발판에서 다시 잡는다.
    S.ride='satchel';
    yield* animate(2.6,()=>{});
    U('fade',1,.28);
    yield* animate(.48,()=>{});
    U('fade',0,.45);
    S.ride='torrent';pal.mood='surprised';snd('hiss');
    yield* say(1,'겨울아, 창문 봐. 터널 안인데 왜 물이…','fear');
    yield* crash(t);
    yield* say(1,'겨울아. 야, 눈 좀 떠 봐. …나 보여? 여기, 네 안경.','sorrow');
    yield* reach(1,'리안에게 안경 받기',['눈앞에 리안이 있어.','E를 누르거나 안경 받기를 눌러.'],{r:2.4,reason:'앞이 흐려서 보이지 않는다'});
    // 쓰러진 채 고개를 돌렸더라도 손이 안경을 받기 전에는 리안을 다시 본다.
    const off=Math.atan2(pal.y-me.y,pal.x-me.x)-view.yaw;
    if(Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))>.25||Math.abs(view.pitch)>.55)
      yield* focus(pal.x,pal.y,-.12,.48);
    S.blur=false;pal.pose=null;
    yield* animate(.86,v=>{S.eye=-.79*(1-v);S.power=.152+.33*v;});
    flood(.015,.015,0,'');snd('drip');
    yield* checkRear(t,{focus,reach,knock});
    yield* say(1,'이번엔 옆문 쪽이야. 두 번 치고… 끊겼어.');
    yield* say(0,F.yellowStraw?'민서가 매점에서 나 기다려. 리안아, 옆문 열자!':'매점에 민서 혼자 있잖아. 리안아, 옆문부터 열자!');
    S.framed=false;
  }

  function sleeve(v=0){
    min.shelfHand={x:50.89-.34*v,y:.485+.24*v*v,z:16.18-.09*v,w:1,fx:1-v,fy:-.06,fz:-.13+.88*v,curl:.18,roll:.24};
  }
  function* findMin(){
    S.power=.49;
    art.set('glass',49.98,16.4);
    sleeve();
    snd('rumble');api.shake?.(.18);
    yield* crossStep(t,{flood,markSafe,resumeAt,reach,focus,palm});
    yield* enterCafe(t,reach,markSafe);
    if(F.cafeSignal)sendToBags();
    delete F.stepResume;
    S.framed=true;
    const ox=me.x,oy=me.y;
    yield* animate(.32,v=>shift(me,ox+(51.86-ox)*v,oy+(16.35-oy)*v,view.yaw));
    min.grip='rail';min.dir=0;
    yield* focus(50.95,16.59,-.68);snd('cough');
    yield* knock('짐 뒤쪽 · 금속 난간',()=>{sim.gesture(min,'reach');art.tap?.('min');});
    yield* say(1,F.cafeSignal?'창틀이 떨린 게 이 난간이었어. 이번엔 세 번이야!':'저 짐 뒤에 손 보여? 노란 난간을 두드리고 있어!');
    yield* say(0,F.cafeSignal?'민서야, 네가 가리킨 문으로 왔어. 우리 박자로 답할게.':'한 번 더… 민서야! 내 목소리 안 들려? 나도 두드려 볼게.');
    yield* answer([51.14,16.84,.8],'노란 난간 두드리기','노란 난간','매점에 같이 가자는 박자로 답하자',1.18,()=>art.tap?.('me'));
    yield* knock('난간 반대쪽 · 민서',()=>{sim.gesture(min,'reach');art.tap?.('min');});
    yield* focus(50.53,16.35,-.46);
    hud.rescueShot={eye:[50.43,.87,15.16],target:[50.75,1.24,16.18]};
    yield* animate(.84,k=>{sleeve(.12*Math.sin(k*Math.PI));});
    yield* say(13,F.cafeSignal?'창에서 불빛 봤어! 짐받이가 접히면서 내 왼팔이…':'겨울아! 짐받이가 내려앉았어. 왼팔이 안 빠져!','fear');
    hud.rescueShot=null;
    S.flood.warning='민서 곁에 물이 차기 전에';
    markSafe('lift');
    S.safePoint.beforePush=true;
  }
  // reach의 앞부분은 손가락을 펴고 뻗는 자세다. 밀 때는 손끝에 힘을 주고
  // 물러설 때는 다시 손바닥을 편다. 같은 왼손 동작을 1인칭과 전신에 쓴다.
  function palm(phase){
    sim.gesture(me,'reach');
    me.gestureT=G.Sim.gestureSeconds.reach*(1-phase);
  }
  function* tryPush(clasp){
    yield* reach(clasp,'민서 옆 짐 밀어내기',['민서 쪽에 쌓인 짐을 옆으로 밀어 보자.'],
      {r:.91,face:[50.95,16.31],reason:'민서의 왼팔을 짐받이가 누르고 있다'});
    const yaw=view.yaw,pitch=view.pitch,aim=Math.atan2(16.31-me.y,50.95-me.x)-yaw;
    const turn=Math.atan2(Math.sin(aim),Math.cos(aim));
    yield* animate(.42,v=>{
      const k=v*v*(3-2*v);
      view.yaw=yaw+turn*k;view.pitch=pitch+(-.88-pitch)*k;
      palm(.46*k);
    });
    // 짐은 그대로 둔다. 손을 거두기 시작한 뒤에만 손을 따라 들린다.
    snd('creak');
    yield* animate(.31,v=>palm(.46+.014*Math.sin(v*Math.PI*4)));
    snd('whoosh');
    yield* animate(.54,v=>{
      const k=v*v*(3-2*v),u=Math.max(0,(v-.13)/.87);
      palm(.46-.22*k);view.pitch=-.88+.36*k;
      art.lift?.(.59*u*u*(3-2*u));
    });
    yield* animate(.19,()=>palm(.24));
    yield* animate(.33,v=>{
      palm(.24*(1-v));view.pitch=-.52-.12*v;
      art.lift?.(.59*(1-v*v));
    });
    me.gesture='';me.gestureT=0;
    snd('clunk');api.shake?.(.09);
    yield* animate(.23,()=>{});
    yield* say(0,'손 뗐는데… 짐받이가 내 손을 따라 떴어!','fear');
    yield* say(1,'겨울아, 손바닥 다시 펴 봐. 떠 있는 동안에 받침을 펴자!');
    markSafe('lift');
  }
  const ease=v=>v*v*(3-2*v);
  const support=[51.29,15.55],edge=[51.10,15.91];
  function sendToBags(){
    pal.lookId=-1;
    npc(1,{mode:'goto',x:support[0],y:support[1],moving:true,keep:.412});
  }
  function* takeWeight(){
    // 안쪽 통로를 걸어온 뒤 짐 모서리에 한쪽 무릎을 대고 손을 넣는다.
    if(Math.hypot(pal.x-support[0],pal.y-support[1])>.68){
      sendToBags();
      yield* animate(.44,()=>{});
    }
    if(Math.hypot(pal.x-support[0],pal.y-support[1])>.91)return false;
    const x=pal.x,z=pal.y;
    npc(1,{aim:{x:support[0],y:16.28}});pal.pose='crouch';pal.lookId=-1;
    yield* animate(.45,v=>{
      const k=ease(v);
      shift(pal,x+(support[0]-x)*k,z+(support[1]-z)*k,Math.PI/2);
      steady(0,k);
    });
    return true;
  }
  function steady(up,weight=1){
    pal.counterHand={x:edge[0],y:.54+.41*up,z:edge[1],weight};
  }
  function* signal(){
    mountRear(t);
    if(F.caught&&!S.safePoint&&!F.stepResume)S.rearScene.seal();
    prepareCafe(t);
    if(resumeAt('lift',.28,'민서 곁에 물이 차기 전에')){
      delete F.stepResume;keepStep(t);
      S.framed=true;S.power=.49;
      shift(me,51.86,16.35,Math.PI);view.yaw=Math.PI;view.pitch=-.46;
      put(1,52.52,17.22,null,Math.PI);pal.mood='fear';
      art.set('glass',49.98,16.4);
      if(F.cafeSignal)put(1,...support,null,Math.PI/2);
      min.grip='rail';min.dir=0;sleeve();
    }else yield* findMin();
    const clasp=[51.56,16.27,.29];
    if(S.safePoint?.beforePush)yield* tryPush(clasp);
    let steadying=false,freed=false;
    for(let attempt=0;;attempt++){
      if(!steadying&&(F.cafeSignal||attempt>0))steadying=yield* takeWeight();
      const helped=steadying,duration=helped?10:6;
      yield* reach(clasp,helped?'리안과 짐받이 띄우기':'짐받이 앞에서 손 펴기',['민서 앞에서 다시 손바닥을 펴 봐.'],
        {r:.91,face:[50.95,16.31],reason:helped?'리안이 같이 받쳐 준다':'받침이 펴질 공간을 만들자'});
      S.keepLow=true;
      const x=me.x,z=me.y,angle=view.yaw,tilt=view.pitch;
      const turn=Math.atan2(Math.sin(Math.PI-angle),Math.cos(Math.PI-angle));
      yield* animate(.42,v=>{
        const k=ease(v);
        shift(me,x+(51.96-x)*k,z+(16.29-z)*k,Math.PI);
        view.yaw=angle+k*turn;view.pitch=tilt+(-1.03-tilt)*k;
      });
      snd('whoosh');sim.gesture(me,'reach');
      yield* animate(.73,v=>{palm(.24);art.lift?.(v);if(steadying)steady(v);});
      if(!attempt){
        // 안내를 읽는 동안에도 손은 편 채 유지한다. 버티는 시간은 대사 뒤부터 센다.
        for(const frame of say(1,steadying?'내가 받칠게! 아래에 파란 핀, 그걸 빼면 다리가 펴져!':'떴어! 밑에 파란 핀이 받침을 잡고 있어. 뽑아 봐!')){
          palm(.24);yield frame;
        }
      }
      const lift=hud.lift={duration,remaining:duration,helped};
      const grip=yield* reach([51.86,16.29,.84],'파란 가로핀 잡기',
        ['낮게 앉아 짐받이 바로 아래에서 파란 손잡이를 찾아.','받침이 펴질 만큼 떠 있는 동안 잡아야 해.'],{r:.61,low:true,face:[51.39,16.32],reason:'받침을 붙잡은 핀이 보인다',
        tick(g,dt){
          palm(.24);
          if(me.stance!=='stand'&&Math.abs(view.pitch+1.03)<.33)view.pitch+=(-.78-view.pitch)*(1-Math.exp(-8*dt));
          lift.remaining=Math.max(0,lift.remaining-dt);
          if(lift.remaining<2){
            const up=.968+.032*Math.cos(lift.remaining*14);
            art.lift?.(up);if(steadying)steady(up);
          }
          return lift.remaining>0&&Math.hypot(me.x-clasp[0],me.y-clasp[1])<1.95;
        }});
      if(grip){
        art.lift?.(1);if(steadying)steady(1);
        freed=yield* pullPin(t,reach,lift);
      }
      hud.lift=null;
      if(freed)break;
      S.keepLow=false;
      snd('creak');yield* animate(.41,v=>{art.lift?.(1-v*v);if(steadying)steady(1-v*v);});
      snd('clunk');api.shake?.(.15);
      U('toast','짐이 내려앉았다',lift.remaining>0?'손이 너무 멀어졌다. 짐 옆에 붙어 있자.':'힘이 풀렸다. 다시 띄운 뒤 몸을 낮추자.',2.5);
      if(!helped){sendToBags();yield* say(1,'내가 이쪽 받칠게. 핀을 잡고 뒤로 한 걸음이야!');}
    }
    stop();S.safePoint=null;
    yield* plantRack(t,freed,up=>{if(steadying)steady(up);});
    hud.rescueShot={eye:[50.43,.87,15.16],target:[50.75,1.24,16.18]};
    min.grip=null;
    yield* animate(.92,v=>{
      const k=ease(v);
      if(steadying)steady(braced,1-k);
      sleeve(k);
      // 손목이 짐받이 밖으로 나온 다음, 소매를 감싸는 자세와 핏자국은 처치까지 이어진다.
      if(v>.57){
        F.aidStage=1;
        min.shelfHand.w=1-ease((v-.57)/.43);
      }
    });
    pal.counterHand=min.shelfHand=null;
    yield* say(13,'빠졌어… 잠깐, 왼팔은 잡지 마. 소매 안이 따가워.','sorrow');
    hud.rescueShot=null;S.keepLow=false;
    U('fade',1,.35);yield* animate(.39,()=>{});
  }

  // 고리의 월드 좌표가 오른손의 목표이기도 하다. y는 객차 바닥 기준이다.
  function carryBag(x,y,z,weight=0,detached=false,turn=0){
    min.bagHand=weight>0?{x,y,z,weight}:null;
    art.satchel?.({x,y,z,turn,detached});
  }
  function* care(){
    keepStep(t);
    prepareCafe(t);
    flood(Math.max(.14,F.level||0),.28,0,'');F.aidStage=1;
    S.framed=true;S.power=.55;
    art.set('aidStep',50.66,18.36);
    carryBag(51.12,.865,18.13,0,false,-.92);
    put(13,50.66,18.36,'sit',-.34);min.lookId=0;min.mood='sorrow';min.grip='sleeve';
    put(1,51.87,18.92,'crouch',Math.PI);pal.lookId=13;pal.mood='fear';
    shift(me,51.63,16.31,2.01);view.yaw=2.01;view.pitch=-.38;
    U('fade',0,.54);yield* animate(.56,()=>{});
    yield* lines(
      [13,F.yellowStraw?(F.cafeSignal?'창에 불 들어왔을 때… 너인 줄 알았어. 네 컵 거기 뒀거든.':'내가 네 것도 사 놨는데… 너 왜 이렇게 안 와.'):
        (F.cafeSignal?'창에서 네 불빛이 딱 보이는데… 그때부터 눈물이 나는 거야.':'나 계속 두드렸는데… 왜 이제 와.'),'sorrow'],
      [0,F.yellowStraw?'늦어서 미안해. …민서야, 팔에 피 나잖아!':'혼자 가라고 해서 미안해. …야, 너 소매에 피가!'],
      [1,'민서야, 거기 계속 누르고 있어. 구급함 내가 꺼낼게.']);
    yield* reach([51.46,18.03,.74],'민서의 왼팔 살피기',
      ['매점 옆 발판에 앉은 민서에게 가.'],{r:.93,face:[50.66,18.36],reason:'민서 소매가 피로 젖는다',atHint:'민서가 누르고 있는 왼팔을 살펴봐.'});
    min.mood='fear';
    S.treat=13;
    // 어느 쪽에서 다가와도 발판 앞에 한쪽 무릎을 낮춘다. 가까이 온 플레이어가
    // 밀어낸 민서도 원래 앉힌 자리로 돌아와야 왼팔과 가방 고리가 한눈에 보인다.
    const ease=v=>v*v*(3-2*v),px=me.x,pz=me.y,mx=min.x,mz=min.y,rx=pal.x,rz=pal.y;
    const angle=view.yaw,pitch=view.pitch,a=t.engine.camera?.aspect<.8?2.14:2.28,b=-.405;
    const da=Math.atan2(Math.sin(a-angle),Math.cos(a-angle));
    const roll=pal.counterHand={kind:'aid',x:51.03,y:.79,z:18.83,w:0,fx:-.58,fy:-.55,fz:.43,curl:.64};
    const placeRoll=(x,y,z,size=1)=>{
      roll.x=x;roll.y=y+.077;roll.z=z;
      art.aidRoll?.(x,y,z,size);
    };
    placeRoll(51.03,.72,18.83);
    yield* animate(.78,v=>{
      const k=ease(v);
      view.yaw=angle+da*k;view.pitch=pitch+(b-pitch)*k;S.eye=-.35*k;
      shift(me,px+(51.29-px)*k,pz+(17.70-pz)*k,view.yaw);
      shift(min,mx+(50.66-mx)*k,mz+(18.36-mz)*k,-.79);
      shift(pal,rx+(51.39-rx)*k,rz+(18.73-rz)*k,-2.62);
      roll.w=k;
    });
    // 대화 자동 시선이 팔을 대사창 아래로 밀어내지 않도록 가까운 장면 안에서만 고정한다.
    function* steady(frames){
      for(const frame of frames){view.yaw=a;view.pitch=b;yield frame;}
      view.yaw=a;view.pitch=b;
    }
    yield* steady(lines('소매 아래로 피가 흐른다. 박힌 건 없다. 리안이 구급함에서 꺼낸 장갑을 끼고 거즈를 받았다.',
      [0,'민서야, 내가 눌러 줄게. 나 봐.']));
    mission('피가 나는 곳을 거즈로 누르기',['거즈 대기'],['왼팔의 붉은 곳을 찾아.','거즈 중심이 겹치면 E.']);
    yield* steady(dial('dressing','거즈로 상처 누르기',.15,.66,.075,
      v=>art.read('care',{value:v,tolerance:.075,title:'민서의 왼팔',tag:Math.abs(v-.66)<=.075+1e-8?'지금 눌러':'거즈를 옮겨',hint:'거즈 가운데를 피가 나는 곳에 맞춰 누르기'}),
      v=>v<.66?'오른쪽으로 조금 더.':'조금만 왼쪽으로.',{guide:'A·D로 거즈 이동 · 피가 나는 곳에서 E로 압박',reason:'피를 멈춰야 한다'}));
    art.read(null);snd('cloth');F.aidStage=2;step(0);
    const hand=me.doorHelp={kind:'aid',w:0,x:50.83,y:1.255,z:18.14,fx:-.85,fy:-.22,fz:.44,curl:.13};
    const liftHand=k=>{
      hand.x=50.83+.18*k;hand.y=1.255+.093*k;hand.z=18.14-.15*k;
    };
    yield* steady(animate(.56,v=>{
      hand.w=ease(Math.min(1,v/.61));
      liftHand(ease(Math.min(1,(1-v)/.39)));
    }));
    yield* steady(say(null,'거즈를 들추지 않고 계속 눌렀다. 한참 뒤에야 피가 멎었다.'));
    // 오른손은 민서가 팔을 받치는 데 쓰고 있다. 리안이 구급함 쪽에서 붕대를 가져온다.
    yield* steady(animate(.87,v=>{
      const k=ease(v);
      placeRoll(51.03-.1*k,.72+.43*k+.19*Math.sin(v*Math.PI),18.83-.59*k);
    }));
    snd('cloth');
    yield* steady(animate(.4,v=>{
      const k=ease(v);
      placeRoll(50.93-.075*k,1.15-.035*k,18.24-.025*k,1-k);
      liftHand(k);
    }));
    F.aidStage=3;
    yield* steady(animate(.43,v=>{hand.w=1-ease(v);roll.w=1-ease(v);}));
    me.doorHelp=pal.counterHand=null;
    yield* steady(say(13,'도윤이가 3호차에 물 찬다고 뛰어왔어. 근데… 나만 두고 5호차 문을 잠갔어.','sorrow'));
    S.treat=null;
    yield* cafePhone(t,reach);
    me.doorHelp=hand;
    yield* focus(50.97,18.24,-.46,.31);
    snd('cloth');
    yield* animate(.65,v=>{
      const k=ease(v);
      carryBag(51.12+.02*k,.865+.44*k,18.13+.095*k,Math.min(1,v*2.7),false,-.92);
    });
    // 민서가 고리를 내밀면 무릎을 꿇은 채 손을 뻗는다. 앞쪽으로 기울이거나 한 번 눌러 받는다.
    const take=(x,y,z,w)=>{hand.x=x;hand.y=y+.057;hand.z=z-.092;hand.w=w;hand.curl=.64;};
    const lean=view.yaw,help=api.touch?'스틱을 위로 밀거나 사용을 눌러 받아 줘.':'W로 손을 내밀거나 E를 눌러 받아 줘.';
    let arm=0,pull=0,ready=false,noticed=false;
    const offer=()=>{
      const x=51.14-.165*pull,y=1.305-.143*pull,z=18.225+.085*pull;
      carryBag(x,y,z,1,false,-.92);
      take(x,y,z,arm);hand.curl=.13+.51*arm;
    };
    yield* reach([51.14,18.225,.98],'민서의 가방 받기',
      [help],{r:.90,place:'가방의 노란 고리',face:[51.14,18.225],
        reason:'민서 “내 가방 좀 들어 줘.”',atHint:help,
        tick(g,dt){
          g.nearHelp=api.touch?'스틱을 위로 밀기 · 또는 사용':'W로 손 내밀기 · 또는 E';
          const push=me.c.mx*Math.cos(lean)+me.c.my*Math.sin(lean);
          // 앞뒤 방향이 바뀌면 가방 끈과 두 손은 현재 위치에서 이어 움직인다.
          if(Math.abs(push)<.22)ready=true;
          if(ready&&push<-.32&&!noticed){
            noticed=true;min.mood='fear';snd('cloth');
            g.reason='민서 “그냥… 내가 들까?”';
            g.atHint='민서가 가방을 당겼어. '+help;
          }
          const back=noticed&&push<.3;
          pull=clamp(pull+(back?3.2:-5.1)*dt,0,1);
          arm=clamp(arm+(ready&&push>.3&&!pull?2.8:-3.6)*dt,0,1);
          offer();
          shift(me,51.29,17.70,lean);
          me.jumpH=0;me.stance='stand';view.yaw=lean;view.pitch=-.46;
          if(arm>=1)g.pass=true;
        }});
    snd('cloth');
    const startArm=arm,startPull=pull;
    yield* animate(.36,v=>{
      const k=ease(v);pull=startPull*(1-k);arm=startArm+(1-startArm)*k;offer();
    });
    min.mood='sorrow';
    yield* animate(.62,v=>{
      const k=ease(v),x=51.14+(me.x-51.14)*k,y=1.305+.095*Math.sin(v*Math.PI)-.44*k,z=18.225+(me.y-18.225)*k;
      take(x,y,z,1-ease(Math.max(0,2*v-1)));
      carryBag(x,y,z,Math.max(0,1-2*v),false,-.92);
    });
    art.satchel?.({back:true});
    // 고리를 받은 쪽에서 일어서면 매점 통로를 바라보던 이전 동선도 유지된다.
    const back=Math.atan2(pz-18.36,px-50.66),distance=Math.max(.72,Math.hypot(px-50.66,pz-18.36));
    const dx=50.66+distance*Math.cos(back),dz=18.36+distance*Math.sin(back);
    yield* animate(.55,v=>{
      const k=ease(v);
      S.eye=-.35*(1-k);hand.lower=1-k;
      shift(me,51.29+(dx-51.29)*k,17.70+(dz-17.70)*k,view.yaw);
      shift(pal,51.39+(rx-51.39)*k,18.73+(rz-18.73)*k,-2.62-.52*k);
    });
    yield* focus(60.3,16.4,-.07);
    me.doorHelp=null;
    min.grip=null;S.framed=false;
  }

  function* counter(){
    keepStep(t);
    yield* crossCafe(t,{flood,markSafe,resumeAt,stop,focus,reach,palm});
  }
  function* liftValve(close){
    const x=me.x,z=me.y,home=view.yaw,pitch=view.pitch;
    const hand=me.doorHelp={kind:'signal',x,y:1.43,z,fx:.85,fy:.31,fz:.42,roll:Math.PI,w:0,curl:.12};
    const d=S.dial=liftState(),key=api.touch?'띄우기':'E';
    S.nudge=0;S.toggle=false;
    yield* visit([x,z,1],'노란 레버를 띄우기',{act:'dial',r:2,place:close.place,
      reason:'센 물살에 얼음이 떨어진다',
      accept(){d.press=true;return false;},
      tick(g,dt){
        S.nudge=0;shift(me,x,z,home);view.yaw=home;view.pitch=pitch;
        const rising=d.lifting,above=d.ready;
        liftStep(d,dt);
        if(d.lifting&&!rising)snd('power');
        if(d.ready&&!above)snd('mtick');
        if(!d.lifting&&rising&&!d.ready)snd('hiss');
        // 가방을 띄웠을 때처럼 손을 펴고, 내려놓는 즉시 손을 거둔다.
        const h=hand.w=d.hand;
        hand.x=x+.405;hand.z=z+.115;
        hand.y=1.39+.36*d.value;hand.curl=.33-.24*h;
        S.pipe.relief?.(d.value,d.locked);
        const release=d.tapped?(api.touch?'놓기 누르기':'E 한 번 더 누르기'):(api.touch?'손 떼기':'E에서 손 떼기');
        const tip=d.settling?'받침에 내려앉는다':d.ready?release:d.tapped?'받침이 나올 때까지 기다리기':
          d.lifting?'받침이 나올 때까지 누르기':key+' 꾹 누르기';
        hud.quest.text=tip;
        g.atHint=d.settling?'물살이 약해지고 있어.':d.ready?(d.tapped?(api.touch?'이제 놓기를 눌러.':'이제 E를 한 번 더 눌러.'):'이제 손을 떼. 받침 위로 내려앉을 거야.'):
          d.tapped?'받침이 나오면 한 번 더 눌러서 놓자.':
          d.lifting?'조금 더 들고 있어. 파란 받침이 나오면 놓자.':
          (d.attempts?'조금 더 띄워 보자. ':'')+key+'를 꾹 누르거나 짧게 한 번 눌러.';
        if(d.locked){S.lock=true;S.used=true;snd('clunk');}
      }});
    me.doorHelp=null;S.dial=null;S.nudge=0;S.toggle=false;
    ev('measured',{kind:d.kind,value:d.value,attempts:d.attempts});
    yield* wait(.27);
  }
  function* door(){
    keepStep(t);
    if(F.counterRoute&&!S.resumeCart){
      // 새 저장에서만 세 사람 모두 카운터 건너편에서 이어 간다.
      const end=F.counterRoute==='front'?17.22:15.86;
      if(me.x<57.6){
        shift(me,59.33,16.48,0);view.yaw=0;view.pitch=-.07;
        put(13,58.62,end);
        put(1,58.54,F.counterRoute==='front'?15.36:17.45);
      }
    }
    if(!F.counterRoute&&!S.resumeCart&&me.x<53){
      view.yaw=me.dir=Math.atan2(16.38-me.y,61-me.x);
    }
    keepCafe(t);S.power=.58;S.collapse?.reveal();pipe(0);
    const approachLine=F.counterRoute&&!S.resumeCart?doorApproach(t):null;
    if(!approachLine)pair();
    put(22,67.38,15.5,null,Math.PI);doyun.mood='fear';doyun.grip='cart';
    function moveCart(roll,open=0,aside=0){
      shift(doyun,67.38-1.13*roll*(1-open),15.5-.82*aside,Math.PI);
      art.gate?.({roll,open,aside});
    }
    art.set('cart',64.5,15.5);
    min.bagHand=null;
    art.satchel?.({back:true});
    flood(Math.max(.25,F.level||0),.54,37,'5호차 입구가 잠기기까지');
    const close={r:1.15,place:'5호차 입구'};
    if(S.resumeCart){
      S.framed=true;S.freeze=1;S.pipe.relief?.(notch,true);
      shift(me,62.55,15.49,0);view.yaw=0;view.pitch=-.15;
      put(1,63.41,17.01,null,-.67);pal.mood='fear';
      put(13,63.54,14.63,null,.74);min.mood='sorrow';
      moveCart(1);F.strap=S.resumeCart.strap;
      U('toast','홍리안',F.strap?'이번엔 끈부터 건네자!':'문은 내가 잡을게. 바퀴를 들어!',2.8);
    }else{
      snd('creak');
      const route=['매점에서 5호차 쪽을 봐. 통로 끝에 유리문이 있어.','물빛 고리를 따라 5호차 유리문 앞으로 가.'];
      let approach='';
      yield* reach([62.55,15.53,1.1],'5호차 문으로 가기',
        route,{...close,face:[64.52,15.51],reason:'사다리로 가는 유일한 길이다',
          arrival:'유리문 오른쪽 살피기',atHint:'문 오른쪽에 물이 튀어. 어디서 새는지 살펴봐.',
          tick(g,dt){
            approachLine?.tick(dt);
            const nearby=Math.hypot(g.x-me.x,g.y-me.y)<3;
            art.gate?.({trace:nearby?{y:(.018+.78*(S.flood.visibleLevel??S.flood.level))*4/3+.013}:null});
            g.lightCue=doorCue(t,g);
            const tip=g.lightCue?.msg||'';
            if(tip!==approach){approach=tip;hints(...(tip?[tip]:route));}
          },
          away(){
            if(!approach)return false;
            U('toast','5호차 유리문',approach,2.3);return true;
          }});
      S.framed=true;
      if(approachLine)yield* approachLine.enter();
      else{
        put(1,63.41,17.01,null,-.67);pal.mood='fear';pal.grip='frost';
        put(13,63.54,14.63,null,.74);min.mood='sorrow';
      }
      yield* frameGate(.732,-.235);snd('hiss');api.shake?.(.15);
      yield* say(1,'아, 차가워! 이거 왜 이래?','fear');
      snd('ice');
      yield* animate(.34,v=>{S.freeze=.46*v;pal.frostBack=1-(1-v)**3;});
      yield* say(null,'리안이 손을 뗀 자리에 하얗게 성에가 앉았다.');
      snd('ice');api.shake?.(.06);
      yield* animate(.55,v=>{S.freeze=.46*(1-v);});
      S.freeze=0;snd('hiss');api.shake?.(.085);
      yield* say(1,'겨울아, 얼긴 어는데… 물이 너무 세. 자꾸 떨어져!');
      yield* frameGate(.563,-.39);
      yield* say(13,'아래 노란 거! 옆에 파란 관으로 물을 돌릴 수 있어.');
      yield* say(0,'내가 손잡이를 띄울게. 물이 약해지면 새는 데만 얼려 줘!');
      mission('우회관으로 물 돌리기',['노란 레버 걸기'],[
        '노란 손잡이를 띄워. 파란 받침이 나오면 그 위로 내려놓자.']);
      yield* liftValve(close);
      step(0);
      yield* say(1,'물이 옆으로 빠진다! 지금이면 할 수 있어.');
      yield* reach([62.55,15.5,.9],'리안과 터진 관 얼리기',['파란 관 쪽으로 물을 돌렸어. 이제 새는 틈만 막으면 돼.','리안에게 부탁해. 남은 물을 얼릴 수 있어.'],
        {...close,act:'pal',reason:'우회관으로 빠지지 않은 물이 샌다',face:[64,16.52]});
      yield* frameGate(.732,-.235);
      yield* animate(.38,v=>{pal.frostBack=1-v*v*(3-2*v);});
      snd('freeze');sim.gesture(pal,'reach');
      yield* animate(1.32,v=>{S.freeze=v;});
      pal.grip=null;pal.frostBack=0;S.flood.remaining+=6;
      S.flood.start=S.flood.level;S.flood.duration=S.flood.remaining;
      S.flood.bonus=6;
      yield* say(1,'멎었어. 겨울아, 저기 유리 너머에 도윤이야!');
      yield* frameGate(-.08,-.09);
      U('toast','물줄기가 얼어붙었다','통로가 잠기기까지 6초를 더 벌었다.',2.6);
      const latch=yield* readDoor(t,{reach,moveCart});
      yield* say(22,'열지 마! 카트가 너희 쪽으로 밀려!','fear');
      yield* frameGate(-.39,-.09);
      yield* say(13,latch?'빗장, 지금은 빠져 있네. 근데 아까는? 내 눈 보면서 네 손으로 걸었잖아!':
        '아까도 그랬어? 나랑 눈 마주치고 네 손으로 빗장 걸었잖아!','sorrow');
      yield* frameGate(-.17,-.26);
      yield* say(22,'…응. 내가 잠갔어. 물이 쏟아지는데, 무서워서 나만 도망쳤어.','fear');
      yield* frameGate(0,-.11);
      yield* say(22,'유리를 치던 네 손이 자꾸 생각났어. 돌아와서 풀었는데… 손이 미끄러져!');
      art.gate?.({trace:null});
      const tie=yield* choose('brace','내리막에서 밀려오는 카트를 어떻게 세울까?',
        ['도윤에게 끈을 건넨다. 내가 바퀴 밑에 가방을 넣는다','내가 앞바퀴를 띄운다. 민서가 가방을 밀어 넣는다']);
      F.strap=tie===0;
    }
    S.cartReady=true;
    const cart=[62.55,15.53,.56];
    // 물이 차서 선택 직후로 돌아왔을 때도 같은 가방과 손 위치에서 시작한다.
    yield* frameGate(-.43,-.61);
    sim.gesture(me,'reach');snd('cloth');
    const nearX=min.x,nearZ=min.y;
    yield* animate(.62,v=>{
      const k=v*v*(3-2*v);
      shift(min,nearX+(63.49-nearX)*k,nearZ+(14.82-nearZ)*k,1.48);
      carryBag(62.54+.83*k,.82+.47*k+.17*Math.sin(v*Math.PI),15.74-.61*k,k);
    });
    let rise=0,tilt=0,brake;
    function lever(v){
      const {dx,dy}=cartTilt(v);
      shift(doyun,67.38-1.13*.68*.71+dx,15.5,Math.PI);
      doyun.gripLift=dy/.15;
      art.gate?.({roll:.68,open:.29,tilt:v,slot:1,lift:0});
    }
    if(F.strap){
      if(!S.resumeCart)yield* lines([13,'내 가방끈 주라고? …쟤가 또 문 닫으면?'],[0,'문은 내가 잡을게. 네가 다 지나갈 때까지.']);
      min.lookId=22;
      shift(min,min.x,min.y,1.48);
      yield* reach(cart,'끈이 들어갈 만큼 문 열기',['민서가 끈을 건넬 수 있게 문을 조금만 열어 줘.'],
        {...close,reason:'민서가 도윤에게 가방끈을 건넨다',face:[64.6,15.5]});
      snd('creak');sim.gesture(me,'reach');min.pose='crouch';
      // 도윤을 향해 몸을 틀고 문 옆으로 한 뼘 다가가야 오른손이 끈을 놓치지 않는다.
      const mx=min.x,mz=min.y;
      yield* animate(.76,v=>{
        const u=v*v*(3-2*v);
        shift(min,mx+(63.69-mx)*u,mz+(14.86-mz)*u,1.48-1.32*v);
        moveCart(1,.17*v);art.gate?.({slot:v,tag:v});
        // 민서는 풀어낸 끈만 오른손으로 건넨다. 가방 본체는 겨울에게 남는다.
        const detached=v>.01;
        carryBag(detached?63.37-.14*v:63.37,detached?1.29-.48*v:1.29,detached?15.13+.57*v:15.13,0,detached);
        const tag=detached?v:0;
        min.bagHand={x:63.37+.75*tag,y:1.29-.393*tag,z:15.13-.006*tag,weight:1};
        view.yaw=-.43+.20*v;
      });
      if(!S.resumeCart)yield* say(13,'도윤아, 이걸로 카트 손잡이를 기둥에 묶어!');
      // 도윤이 고리를 넘겨받은 뒤에 묶는다. 손이 잡고 있는 동안은 문틈의 고리가 보인다.
      yield* animate(.22,v=>{min.bagHand.weight=1-v;});
      yield* animate(.26,v=>{art.gate?.({tag:1-v,strap:true});});
      min.bagHand=null;min.pose=null;min.lookId=0;
      yield* frameGate(0,-.23);
      yield* animate(.31,v=>moveCart(1,.17+.12*v));
      yield* say(22,'묶었어! 당길 때마다 한쪽이 먼저 튀어나와. 그 바퀴 들리면 가방 넣어!');
      brake=yield* cartBrake(t,{cart,reach,moveCart,carryBag,vertical,close});
      rise=brake.rise;
    }else{
      snd('clunk');api.shake?.(.34);
      min.pose='crouch';
      min.lookId=22;
      const mx=min.x,mz=min.y;
      yield* animate(.5,v=>{
        shift(min,mx+(63.62-mx)*v,mz+(14.76-mz)*v,1.48-.57*v);
        moveCart(1,.17*Math.sin(v*Math.PI));
        carryBag(63.37+.32*v,1.29-.41*v,15.13+.031*v,1);
      });
      if(!S.resumeCart)yield* lines([1,'내가 문 잡았어! 겨울아, 아까 짐 띄운 것처럼 바퀴만 살짝 들어 봐!'],
        [13,'내가 가방 밀어 넣을게. 너무 들면 위에 짐 쏟아져!']);
      yield* frameGate(0,-.34);
      yield* animate(.43,v=>moveCart(1-.32*v,.29*v));
      sim.gesture(me,'reach');snd('whoosh');
      mission('앞바퀴만 띄워 민서에게 신호하기',['가방 끼우기'],['뒷바퀴를 축으로 앞쪽이 들려.','가방이 들어갈 높이에서 멈춰.']);
      yield* dial('tow','앞바퀴 띄워 민서에게 신호하기',.16,.72,.1,
        v=>{
          tilt=v;lever(v);
          art.read('tow',{value:v,target:.72,tolerance:.1,title:'배식 카트 앞바퀴',
            tag:Math.abs(v-.72)<=.1+1e-8?'민서야, 지금!':v<.72?'더 들어 줘!':'짐이 쏠려!',
            hint:'가방이 들어갈 만큼만 앞바퀴를 띄워.'});
        },
        v=>v<.72?'아직 가방이 안 들어가. 조금 더 들어!':'위에 실린 짐이 미끄러져. 조금만 낮춰!',
        {place:close.place,guide:'A·D로 높이 조절 · E로 민서에게 신호',reason:'너무 기울이면 짐이 쏟아진다'});
      step(0);
    }
    S.cartReady=false;stop();art.read(null);snd('creak');
    const roll=F.strap?1-.81*rise:.68;
    const start=brake?63.23+.34*brake.recoil:63.69,end=64.5+cartBagX-roll*.71*1.13;
    // 문이 가방 폭만큼 열린 뒤 바닥으로 밀어 준다. 도윤은 바퀴가 내려갈 때까지 받친다.
    if(F.strap)sim.gesture(me,'reach');
    const angle=view.yaw,pitch=view.pitch;
    yield* animate(.95,v=>{
      const u=Math.min(1,v/.38),p=Math.max(0,(v-.29)/.71),k=p*p*(3-2*p);
      art.gate?.({passage:.29+.71*u});
      const z=brake?brake.bagZ:15.161+.339*u;
      const height=brake ? .385-.28*brake.recoil : .455;
      carryBag(start+(end-start)*k,.425+height*(1-u),z,
        F.strap?0:Math.max(0,1-p*3),F.strap);
      view.yaw=angle*(1-u);view.pitch=pitch+(-.67-pitch)*u+.14*k;
    });
    min.pose=null;min.bagHand=null;art.satchel?.(null);
    art.gate?.({jammed:true,bagOffset:brake?brake.bagZ-15.5:0});
    // 뒷바퀴부터 내리고, 앞바퀴가 가방 윗면에 닿으면 더 내리지 않는다.
    yield* animate(.84,v=>{
      // 먼저 닿는 바퀴 밑에 가방을 댄 뒤 앞축과 가방을 나란히 돌려 두 바퀴를 받친다.
      const straighten=brake?Math.min(1,v/.29):1;
      if(brake){
        const rest=1-straighten*straighten*(3-2*straighten);
        art.gate?.({slew:brake.angle*rest,bagOffset:(brake.bagZ-15.5)*rest});
      }
      const fall=brake?Math.max(0,(v-.29)/.71):v;
      const progress=fall*fall*(3-2*fall),lift=vertical(rise)*(1-progress),pitch=tilt+(cartStop-tilt)*progress;
      const {dx,dy}=cartTilt(pitch),r=roll+(.2-roll)*progress,open=.29+.71*progress;
      doyun.gripLift=lift+dy/.15;
      shift(doyun,67.38-r*(1-open)*1.13+dx,15.5-.82*progress,Math.PI);
      art.gate?.({slot:1-progress,lift,tilt:pitch,roll:r,open,aside:progress});
    });
    yield* focus(doyun.x,doyun.y,-.10,.28);
    setGate(sim,S,false);
    yield* doorWitness(t);
    S.framed=false;
  }

  // lift와 손잡이에 쓰는 1단위는 객차 높이 .15다. 표시 첫 순간은 .24, 최대 .30.
  function vertical(t){
    return t<=.52?1.6*t/.52:1.6+.4*(t-.52)/.48;
  }
  function openDoor(){
    art.set('cart',64.5,15.5);
    art.gate?.({open:1,aside:1,jammed:true,strap:F.strap,tilt:cartStop});
    doyun.gripLift=cartTilt(cartStop).dy/.15;
  }
  // 문 쪽으로 뛰어갈 때도 도윤을 데리러 돌아올 때도 손잡이는 같은 자리에 있다.
  // 통로에서 부딪혔을 때 시뮬레이터가 반씩 나눈 밀림을 걷는 쪽에만 돌려준다.
  const handleX=67.38+cartTilt(cartStop).dx,handleZ=14.68;
  function steadyCart(){
    shift(doyun,handleX,handleZ,Math.PI);
    for(const person of [me,min,pal]){
      const dx=person.x-handleX,dz=person.y-handleZ;
      if(dx*dx+dz*dz>=.36)continue;
      const a=Math.atan2(dz,dx),px=handleX+.6*Math.cos(a),pz=handleZ+.6*Math.sin(a);
      // 바로 옆 좌석에 닿으면 옆으로 밀지 않고 통로 방향으로 비킨다.
      if(sim.block(px,pz)){
        sim.shift(person,0,(dz<0?-1:1)*Math.sqrt(.36-dx*dx)-dz);
      }else{person.x=px;person.y=pz;}
    }
  }
  function* run(){
    keepStep(t);
    keepCafe(t);
    openDoor();pipe(1);
    pair();S.power=.52;
    if(F.sawMin){put(13,65.64,15.40,null,0);min.lookId=22;}
    put(22,handleX,handleZ,'crouch',Math.PI);doyun.mood='fear';doyun.grip='cart';
    flood(Math.max(.46,F.level||0),.78,36,'5호차 옆문이 잠기기까지');
    if(!S.retrying)yield* say(1,'또 흔들려! 얼음 깨진다! 저기 끝에 옆문으로 뛰어!');
    // 민서가 왼쪽 창으로 비켜서 카트를 돌아본다. 달려오는 두 사람이 지날 틈을 둔다.
    if(F.sawMin){min.lookId=22;npc(13,{mode:'goto',x:73.54,y:14.36,keep:.23,moving:true});}
    S.allowWalkAhead=true;
    yield* focus(74.4,15.5,-.06);
    snd('rumble');api.shake?.(.41);S.freeze=0;snd('hiss');
    const offDoor=()=>me.x<64&&(me.y<15||me.y>=16);
    const runTips=()=>offDoor()?'유리문 가운데로 돌아와. 민서가 건넌 문턱을 먼저 지나야 해.':
      me.x<73.24?'좌석 사이를 따라 맨 끝까지 달려. 끝에서 오른쪽으로 꺾어.':me.x>74.98?'문을 지났어. 한 걸음 돌아와서 옆문으로 나가.':me.y<15?'통로로 나와서 반대편 옆문으로 뛰어.':'여기야! 창문 사이로 열린 옆문을 통과해.';
    // 옆문 길 안내를 따라가도 겨울이 직접 멈출 수 있다. G는 계속 옆문을 향한다.
    const atCart=()=>Math.hypot(me.x-handleX,me.y-handleZ)<=1.58&&me.y>=14.84&&
      sim.los(me.x,me.y,handleX,handleZ);
    let runTip=runTips(),heard=false,stayed=false;
    delete F.stayed;
    yield* reach([74.37,17.36,1],'5호차 끝 · 옆문으로 뛰기',
      [runTip],{r:1.17,pass:true,face:[74.34,19.36],reason:'얼음이 깨졌다. 물이 밀려온다',
        tick(g){
          steadyCart();
          if(stayed)return false;
          g.rescue=atCart();
          if(g.rescue&&!heard){
            heard=true;snd('clunk');
            U('toast','권도윤','겨울아… 나, 손이 안 펴져.',1.65);
          }
          const next=g.rescue?(api.touch?'도윤 옆에 남으려면 아래 버튼을 눌러.':'E로 도윤 곁에 남거나 옆문까지 먼저 뛰어.'):runTips();
          if(next!==runTip)hints(runTip=next);
        },
        away(){
          if(offDoor()){U('toast','차민서',runTips(),2.2);return true;}
          if(Math.abs(me.x-74.37)<1.4&&me.y>15.35){
            U('toast','홍리안','옆문이 보여! 문턱까지 한 걸음 더 가!',1.6);return true;
          }
          if(!atCart())return false;
          stayed=true;return true;
        }});
    F.exitLeft=S.flood.remaining;
    stop();snd('dark');S.power=.12;
    if(stayed){F.stayed=true;return;}
    yield* say(13,heard?'겨울아, 아까 손이 안 펴진다고 했지? 도윤이 어디 있어?':'겨울아! 잠깐, 도윤이 안 왔어!');
    yield* focus(66.84,15.46,-.11);
  }

  function* pushHatch(){
    const x=me.x,z=me.y,home=view.yaw,checkpoint=S.resumeHatch||S.hatchStart;
    const braced=!!checkpoint.braced;
    if(braced)hints('도윤이가 받치고 있어. 손을 오른쪽 끝으로 옮겨서 같이 밀자.');
    const d=S.dial={kind:'hatch',physics:true,value:checkpoint.hand??.16,target:.94,tolerance:.08,
      held:false,partner:braced,open:braced?.5:0,attempts:0};
    S.nudge=0;S.toggle=false;
    let speed=0,pulse=0,catchTime=0,pressing=false;
    const guide=api.touch?'좌우로 끌어 손 이동 · 밀기 꾹 누르기':'A·D로 손 이동 · E 꾹 누르기';
    yield* visit([x,z,1],'도윤과 덮개 밀기',{act:'dial',r:2,place:'사다리 맨 위',reason:'경첩은 왼쪽에 있다',
      // 짧은 한 번은 틈을 확인하는 동작이다. 길게 누르는 동안에도 반대손으로 위치를 옮길 수 있다.
      accept(){pulse=.12;return false;},
      tick(g,dt){
        const dir=-Math.sin(home)*me.c.mx+Math.cos(home)*me.c.my;
        if(S.toggle){d.fine=!d.fine;S.toggle=false;}
        d.value=Math.max(0,Math.min(1,d.value+S.nudge+(d.fine?.22:.68)*(dir*dt+(view.yaw-home)*1.4)));
        S.nudge=0;view.yaw=home;
        const press=d.held||pulse>0;
        pulse=Math.max(0,pulse-dt);
        if(press&&!pressing){d.attempts++;snd('creak');}
        pressing=press;
        if(press)palm(.24);
        // 손은 덮개를 수직으로 밀어 준다. 자중의 회전 효과는 열릴수록 줄어든다.
        // 경첩 가까이에서는 유격만 보이고, 손을 떼면 도윤이 받친 곳까지 내려온다.
        const limit=d.partner?.5:0,angle=1.55*d.open;
        const torque=press?d.value+(d.partner?.26:0):0;
        const load=.54*Math.cos(angle)+.035;
        const slack=press&&!d.partner ? .025+.11*d.value : limit;
        if(catchTime>0)catchTime-=dt;
        else{
          speed=(speed+dt*9*(torque-load))/(1+dt*4);
          d.open=Math.min(1,d.open+dt*speed);
          if(d.open<=slack){
            d.open=Math.max(limit,d.open);
            d.open+=(slack-d.open)*Math.min(1,dt*13);
            speed=0;
          }
          if(!d.partner&&d.open>=.5){
            d.open=.5;speed=0;catchTime=.52;d.partner=true;
            hints('도윤이가 받치고 있어. 손을 오른쪽 끝으로 옮겨서 같이 밀자.');
            checkpoint.braced=true;checkpoint.hand=d.value;
            sim.gesture(doyun,'reach');snd('clunk');api.shake?.(.09);
          }
        }
        // 세로 화면에서도 손을 놓은 위치가 보이도록 몸을 함께 기울인다.
        const reach=1.55*d.open;
        const handX=1.15-(.11+2.08*d.value)*Math.cos(reach)-.093*Math.sin(reach);
        const lean=t.engine.camera?.aspect<.8 ? .81 : .51;
        shift(me,x+handX*lean,z,home);
        const weak=d.value+(d.partner?.26:0)<=load;
        const tag=d.partner?'도윤  “잡았어. 같이 밀자!”':
          !press?(d.attempts?'손을 떼면 다시 닫힌다':'왼쪽에 경첩이 있다'):
          weak?'틈이 조금만 벌어진다':'빛이 들어온다!';
        const hint=d.partner?(press&&!weak?'둘이서 끝까지 밀어 올린다.':'도윤이 받치고 있다. 오른쪽 끝에서 다시 밀자.'):
          weak?(d.attempts?'같은 힘으로 경첩에서 더 먼 곳을 밀어 보자.':'손을 옮겨 가며 살짝 밀어 보자.'):
          press?'도윤이 받을 때까지 손을 떼지 말자.':'여기서 꾹 누르면 도윤이 받을 수 있겠다.';
        if(d.partner)g.reason='도윤이 덮개를 받치고 있다';
        hud.quest.text=guide;
        art.read('hatch',{value:d.value,open:d.open,partner:d.partner,press,title:'출구 덮개',tag,hint,overhead:true});
        view.pitch=1.18+.1*d.open;S.power=.43+.55*d.open;
        safe(mods().world,'setHatch',d.open);
        if(d.open>=1){S.used=true;S.lock=true;}
      }});
    S.dial=null;S.nudge=0;S.toggle=false;
    ev('measured',{kind:d.kind,value:d.value,attempts:d.attempts});
  }

  let approachLadder;
  function* climb(){
    // 카메라가 실제 환기구의 이음매를 따라 오른다. 여기서부터 플레이어는 두 손으로 덮개를 민다.
    const {x,z}=S.A.ladder,ox=me.x,oy=me.y,yaw=view.yaw,pitch=view.pitch;
    art.set('daylight',x,z);
    const turn=Math.atan2(Math.sin(Math.PI/2-yaw),Math.cos(Math.PI/2-yaw));
    let rung=-1,previous=0;
    S.framed=true;S.power=.8;
    const ascent=v=>{
      const u=Math.min(1,v*4),k=Math.max(0,(v-.22)/.78);
      view.yaw=yaw+turn*u;view.pitch=pitch+u*(1.18-pitch);
      shift(me,ox+(x-ox)*u,oy+(z-.48-oy)*u,view.yaw);
      S.eye=6.74*k-.038*Math.sin(18*Math.PI*k);
      approachLadder?.(3.35*(v-previous),k>.40);
      previous=v;
      // 겨울이 올라간 뒤 민서는 다친 왼팔 대신 오른손으로 네 번째 가로대를 잡는다.
      if(k>.84)min.bagHand={x:x+.22,y:1.55,z:z+.20,weight:Math.min(1,(k-.84)*7)};
      if(k&&Math.floor(k*9)>rung){rung=Math.floor(k*9);snd('mtick');}
    };
    if(S.resumeHatch)ascent(1);
    else{
      yield* animate(3.35,ascent);
      snd('clunk');api.shake?.(.15);
      yield* lines([0,'위가 막혔어… 너무 무거워!'],
        [22,'왼쪽에 경첩 보여? 조금만 열어 줘. 내가 받을게.']);
    }
    S.hatchStart={level:S.flood.level,left:S.flood.remaining,prior:failuresHere()};
    mission('도윤과 덮개 밀기',['덮개 열기'],['손을 오른쪽으로 옮겨 봐. 경첩에서 멀어질수록 잘 열려.','가장자리를 계속 밀면 도윤이 받아 줄 거야.']);
    yield* pushHatch();
    F.signalDry=signalDry(S.flood.level);
    step(0);art.read(null);snd('whoosh');safe(mods().world,'setHatch',true);
    // 겨울이 한 발 물러나고, 도윤이 덮개를 받친 동안 민서의 발소리가 가까워진다.
    const lean=me.x-x;
    yield* animate(.86,v=>{shift(me,x+lean*(1-v),z-.48,view.yaw);S.eye=6.74-.62*v;view.pitch=1.28;});
    let elapsed=0,foot=0;
    for(const tick of say(22,'내가 받쳤어! 민서야, 먼저 올라가!')){
      elapsed+=S.dt;
      min.bagHand.weight=Math.max(0,1-elapsed*3);
      if(foot<3&&elapsed>.34+.44*foot){foot++;snd('mtick');}
      yield tick;
    }
    min.bagHand=null;snd('mtick');
    yield* say(13,F.signalDry?'비상등 여기 올려놨어! 도윤아, 이제 너야. 손 줘!':'도윤아, 나 올라왔어! 오른손은 괜찮아. 잡아!');
  }
  // 카트에 걸린 도윤의 왼손과 겨울의 왼손. 상대를 향해 손을 뒤집은 뒤
  // 두 번, 한 박자를 쉬고 한 번 같은 자리를 눌러 준다.
  function* touchDoyun(){
    const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
    const at=(a,b,v)=>a+(b-a)*v;
    const x=67.45,z=15.34,yaw=-2.10,pitch=-.775,lean=-.26;
    const ax=me.x,az=me.y,ay=view.yaw,ap=view.pitch;
    const turn=Math.atan2(Math.sin(yaw-ay),Math.cos(yaw-ay));
    const palm=me.doorHelp={kind:'signal',x:67.19,y:1.305,z:14.96,fx:-.12,fy:-.11,fz:-1,w:0,curl:.16};
    const pose=()=>{
      S.eye=lean;view.yaw=ay+turn;view.pitch=pitch;
      shift(me,x,z,view.yaw);shift(doyun,67.38+cartTilt(cartStop).dx,14.68,Math.PI);
    };
    yield* animate(.67,v=>{
      const k=ease(v);
      view.yaw=ay+turn*k;view.pitch=at(ap,pitch,k);S.eye=lean*k;
      shift(me,at(ax,x,k),at(az,z,ease(v*1.6)),view.yaw);
      palm.w=ease((v-.36)/.64);
    });
    pose();palm.w=1;
    // 빠르게 두 번 눌러도 두 번째 타격이 첫 번째 상승 동작에 묻히지 않는다.
    let phase=1,pending=0;
    const tap=()=>{if(phase<.153)pending++;else phase=0;};
    tap.move=dt=>{
      pose();me.stance='stand';me.jumpH=me.jumpV=0;
      if(phase>=.153&&pending){pending--;phase=0;}
      const pressure=ease(phase/.038)*(1-ease((phase-.095)/.075));
      palm.pressure=pressure;palm.y=1.305-.131*pressure;palm.curl=.155-.09*pressure;
      phase+=dt;
    };
    yield* answer(22,'도윤의 손등 두드리기','도윤의 손등','겁에 질려 손을 못 놓는다',1.9,tap);
    hud.quest.text='도윤이 손을 놓는다';
    const hand=doyun.reply={x:67.188,y:1.135,z:14.954,fx:-1,fy:-.21,fz:0,w:0,curl:.82,
      release:{x:67.188,y:1.135,z:14.406,fx:-1,fy:-.21,fz:0,w:0,curl:.82}};
    snd('cloth');
    yield* animate(.9,v=>{
      pose();
      const first=ease(v/.39),out=ease((v-.18)/.52),roll=ease((v-.1)/.62);
      const h=hand.release;h.w=ease(v*6);h.curl=.82-.62*first;
      h.x=67.188+.25*out;h.y=1.135+.125*first-.121*out;h.z=14.406+.052*out;
      hand.w=h.w;hand.curl=.82-.735*first;
      hand.x=67.188+.13*out;hand.z=14.954+.18*out;hand.y=1.135+.22*first-.065*ease((v-.68)/.32);
      hand.fx=-1+.89*out;hand.fz=out;hand.fy=-.21+.22*out;
      const clear=ease(v/.22)*(1-ease((v-.48)/.47));
      palm.x=67.19+.128*roll-.11*clear;palm.z=14.96+.174*roll+.14*clear;
      palm.y=1.305-.117*roll;palm.roll=Math.PI*roll;palm.fy=-.11+.058*roll;palm.curl=.155-.08*roll;
    });
    hud.quest.text='도윤이 같은 박자로 답한다';
    for(const [i,gap] of [.24,.54,.29].entries()){
      hand.beat=i+1;
      yield* animate(gap,v=>{
        pose();
        const tm=v*gap,k=ease(tm/.073)*(1-ease((tm-.098)/.12));
        const press=ease((k-.67)*3);
        palm.y=1.188-.048*press;palm.curl=.075+.05*press;
        hand.y=1.29-.030*k-.048*press;hand.curl=.085+.07*k;
        hand.pressure=k;
      });
    }
    // 신호를 놓으며 무릎을 편다. 일반 쪼그림 자세로 되돌아가지 않는다.
    hand.beat=0;doyun.pose=null;
    yield* animate(.58,v=>{
      const k=ease(v),release=ease((v-.15)/.85);
      hand.rise=k;
      shift(doyun,doyun.x,doyun.y,at(Math.PI,.76,ease((v-.22)/.86)));
      hand.y=1.29+.053*ease(v*4);palm.y=1.188-.09*ease(v*4);
      hand.w=hand.release.w=1-release;palm.w=1-ease(v/.7);
      S.eye=lean*(1-k);view.pitch=at(pitch,-.31,k);
      shift(me,at(x,68.49,k),at(z,15.50,k),view.yaw);
    });
    me.doorHelp=doyun.reply=null;doyun.grip=null;S.eye=0;
  }
  // 물에 뜬 은색 보온병이 앞바퀴 위의 기둥을 친다. 카트와 받침은 그대로다.
  function* showFlask(f){
    const ease=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v);};
    const at=(a,b,v)=>a+(b-a)*v;
    const from=[me.x,me.y,view.yaw,view.pitch,min.x,min.y];
    const a=from[2]+Math.atan2(Math.sin(-1.51-from[2]),Math.cos(-1.51-from[2]));
    const level=m(.35+waterDepth(S.flood.level)),held=m(.35)+1.01;
    const target=(hold=0)=>{min.bagHand={x:f.x+.071,y:f.y-m(.35)+.045+.048*hold,z:f.z+.025,weight:1};};
    S.framed=true;npc(13);
    min.doorGaze=doyun.doorGaze=f;min.lookId=22;min.pose='crouch';min.mood='sorrow';
        const bot=f.y;
    let heard=false;
    yield* animate(.54,v=>{
      const k=ease(v);
      view.yaw=at(from[2],a,k);view.pitch=at(from[3],-.071,k);S.eye=-.288*k;
      shift(me,at(from[0],67.34,k),at(from[1],15.675,k),view.yaw);
      shift(min,at(from[4],66.417,k),at(from[5],16.205,k),-1.64);
            // 처음에는 금속음과 움찔하는 도윤만 보인다. 두 번째 충돌에서 소리의 정체를 드러낸다.
      const back=ease((v-.5)*2);
      f.y=at(bot,level+.028,k);f.z=15.392-.254*Math.min(1,v*2)+.166*back;
      f.startle=-.24*Math.sin(Math.PI*back);
      if(!heard&&v>=.5){heard=true;f.z=15.138;snd('clunk');}
    });
    yield* say(22,F.stayed?'저 소리야. 내가 놓는 순간 또 밀리면…':'들었지? 저 소리… 또 밀리면 어떡해. 손이 안 펴져.','fear');
    if(F.stayed){
      // 물살이 기둥에서 되돌아올 때에만 민서의 오른손이 닿는다.
      yield* animate(.54,v=>{
        const k=ease(v);
        view.yaw=a-1.335*k;view.pitch=-.071-.481*k;
        f.z=15.304-.166*k;f.x=66.015;
      });
      snd('clunk');f.startle=-.22;
      yield* say(13,'아, 저 은색 병! 내 쪽으로 떠내려올 때 살짝만 띄워 줘. 내가 받을게.');
      const y=()=>m(.35+waterDepth(S.flood.visibleLevel??S.flood.level))+.028;
      const tip='병이 기둥을 치고 돌아오면 민서 손 밑에서 띄우자.';
      mission('보온병을 민서 손까지 띄우기',['은색 보온병'],[tip]);
      let phase=0,ready=false,heldY;
      min.bagHand={x:66.22,y:y()-m(.35)+.22,z:15.73,weight:0};
      yield* visit([67.34,15.675,1],'보온병을 민서 손까지 띄우기',{
        r:1.85,place:'카트 앞바퀴',reason:'병이 기둥을 칠 때마다 도윤이 움찔한다',
        accept(){
          if(ready){heldY=f.y;return true;}
          U('toast','차민서','너무 멀어! 병이 내 손 밑에 오면 그때!',1.16);
          return false;
        },
        tick(g,dt){
          shift(me,67.34,15.675,a-1.335);view.yaw=a-1.335;view.pitch=-.552;S.eye=-.288;
          phase+=dt/2.36;
          if(phase>=1){phase-=1;snd('clunk');}
          const u=Math.sin(Math.PI*phase)**2;
          f.x=66.015+.134*u;f.z=15.138+.59*u;f.y=y()+.016*Math.sin(phase*Math.PI*4);
          f.yaw=-.244*u;f.tilt=.075*Math.sin(phase*Math.PI*2);
          f.startle=-.22*(1-ease(phase/.17));
          min.bagHand.weight=ease(phase*5);min.bagHand.y=y()-m(.35)+.22;
          ready=u>=.67;
          g.waitFlask=!ready;
          g.arrival=ready?'지금! 보온병 띄우기':'민서 손 밑까지 기다리기';
          g.nearHelp=ready?(api.touch?'지금 아래 버튼 누르기':'지금 E로 띄우기'):'은색 병이 되돌아온다';
          g.atHint=tip;
        }
      });
      const fromX=f.x,fromZ=f.z,fromYaw=f.yaw,fromTilt=f.tilt;
      snd('cloth');
      yield* animate(.44,v=>{
        const k=ease(v);
        palm(.18+.36*k);
        f.x=at(fromX,66.141,k);f.z=at(fromZ,15.693,k);f.y=at(heldY,heldY+.17,k);
        f.yaw=at(fromYaw,-.244,k);f.tilt=at(fromTilt,.083,k);
        if(v>.72)target();
      });
    }else{
      let hit=false;
      yield* animate(.82,v=>{
        const k=ease(v/.68),roll=ease((v-.676)/.324);
        view.yaw=a-1.335*k;view.pitch=-.071-.481*k;S.eye=-.288+.08*k;
        // 닿자마자 튕겨 나온 병을 통로 쪽에서만 걷어 낸다.
        f.z=15.304-.166*Math.min(1,v/.62)+.555*roll;
        f.x=66.015+.126*roll;f.y=level+.028+.016*Math.sin(v*7);
        f.tilt=.064*Math.sin(v*6);f.yaw=-.244*roll;f.startle=-.22*Math.sin(Math.PI*roll);
        if(!hit&&v>=.62){hit=true;f.z=15.138;f.yaw=0;snd('clunk');doyun.mood='fear';}
        target();min.bagHand.weight=ease((v-.6)/.4);
      });
    }
    const caught=f.y,after=m(.35+waterDepth(S.flood.level));
    yield* animate(.49,v=>{
      const k=ease(v);
      f.x=66.141+.114*k;f.y=at(caught,held,k);f.z=15.693-.059*k;
      f.tilt=.083*k;f.yaw=-.244-.402*k;target(k);
      if(k>.16)min.doorGaze={track:true,x:doyun.x,y:m(.35)+1.88,z:doyun.y};
      view.yaw=a-1.335-.51*k;view.pitch=-.552+.053*k;
    });
    yield* say(13,F.strap?'보온병이 기둥을 친 거야. 봐, 끈은 그대로야.':
      '보온병이 기둥을 친 거야. 바퀴 밑에 내 가방 그대로 있지?');
    yield* animate(.67,v=>{
      const k=ease(v/.73),back=ease((v-.32)/.68);
      f.x=66.255-.639*k;f.z=15.634+.368*k;f.y=at(held,after+.028,k);
      f.tilt=.083*(1-k);f.yaw=-.646+.176*k;
      target(1-ease(v/.31));min.bagHand.weight=1-ease((v-.38)/.24);
      const step=ease((v-.54)/.46);
      shift(min,66.417-.097*step,16.205+.545*step,-1.64-.65*k+1.08*step);
      if(v>.58)min.pose=null;
      S.eye=-.208*(1-back);view.yaw=a-1.845+1.931*back;view.pitch=-.499+.152*back;
    });
    f.drift=S.flood;
    min.bagHand=min.doorGaze=null;min.lookId=22;doyun.doorGaze='friend';doyun.mood='sorrow';
    shift(min,66.32,16.75,-1.21);
    yield* say(13,'겨울아, 우리 신호로 도윤이 손등 좀 두드려 줘. 우리 여기 있다고.');
    doyun.doorGaze=null;
  }
  // 옆문에 거의 잠길 때 도착해도, 리안이 문을 받친 뒤에는 한 번 왕복할 틈이 있다.
  const braceLeft=18;
  const doorWarning=()=>F.exitLeft<braceLeft?'리안이 옆문을 버티는 동안':'5호차 옆문이 잠기기까지';
  function* fetchDoyun(){
    openDoor();pipe(0);npc(1);npc(13);S.power=.16;doyun.mood='fear';doyun.grip='cart';
    // 도윤을 데리러 뛰어가는 동안에도 처음 내려간 옆문 시계가 이어진다.
    flood(F.level||.62,Math.max(.78,F.level||0),Math.max(braceLeft,F.exitLeft??32),doorWarning());
    const back={mode:'goto',x:66.417,y:16.205,keep:.24,moving:true};
    if(F.stayed){
      S.walkAhead=false;
      npc(13,back);
      yield* focus(handleX,handleZ,-.29,.34);
      if(!S.retrying)yield* lines([0,'도윤아, 나 여기 있어. 리안아! 옆문 좀 잡아 줘!'],
        [1,'나 혼자? …알았어. 대신 문이 내려오면 바로 뛰어!','fear']);
      yield* focus(74.37,15.52,-.05,.29);
    }else if(!S.retrying)yield* lines([13,F.strap?'끈이 버티고 있는데… 쟤 아직도 손잡이를 못 놔. 나 갈래.':'내가 바퀴 막아 놨잖아… 도윤아! 거기 있어. 내가 갈게!'],
      [1,'잠깐, 민서야! 지금 돌아가면 우리도 못 나가!','fear'],
      [13,F.yellowStraw?'나도 기다려 봤어. 온다고 해 놓고… 아무도 안 오는 거.':'나도 저기 혼자 있었어. 너희가 대답해 줬을 때까지.'],
      [0,'리안아, 여기 문 좀 잡아 줘. 민서랑 내가 데려올게.']);
    yield* holdExit(t);pal.mood='fear';min.mood='sorrow';min.lookId=-1;
    if(F.exitLeft<braceLeft&&!S.retrying)U('toast','홍리안','문 잡았어! 내가 버틸 테니까 도윤이 데려와!',3);
    npc(13,back);
    const flask={track:true,x:66.015,y:m(.35+waterDepth(S.flood.level))+.028,z:15.392,yaw:0,tilt:0};
    art.gate?.({flask});
    if(F.stayed){
      if(!S.retrying)yield* say(13,'도윤아, 나도 안 가. 이쪽 바퀴는 내가 볼게.');
    }else{
      S.allowWalkAhead=true;
      yield* focus(73.48,15.46,-.12);
      const inside=['방금 지나온 통로로 돌아가.','5호차 안 배식 카트 옆에 도윤이가 있어.'];
      let pastCart=false;
      let outside=false;
      yield* reach([67.45,15.34,.95],'카트 옆 도윤에게 돌아가기',
        inside,{r:1.16,face:[doyun.x,doyun.y],place:'5호차 통로',reason:'도윤이가 혼자 남았다',
          arrival:'도윤의 상태 살피기',atHint:'도윤이가 아직도 손잡이를 잡고 있어. 손을 살펴봐.',
          tick(g){
            steadyCart();flask.y=m(.35+waterDepth(S.flood.visibleLevel??S.flood.level))+.028;
            const past=me.y<18.82&&me.x<66.24;
            if(outside===(me.y>=18.82)&&past===pastCart)return;
            pastCart=past;
            outside=me.y>=18.82;
            if(past){
              g.reason='카트 옆 도윤을 지나쳤다';
              hints('카트를 지나쳤어. 유리문 앞에서 옆문 쪽으로 돌아와.','도윤이가 배식 카트 손잡이를 놓지 못하고 있어.');
              return;
            }
            g.reason=outside?'사다리로 가기 전에 도윤을 데려오자':'도윤이가 혼자 남았다';
            if(outside)hints('리안이 잡은 옆문으로 다시 들어가.','좌석 사이 통로를 따라 배식 카트로 돌아가.');
            else hints(...inside);
          },
          away(){
            if(pastCart){U('toast','차민서','지나쳤어! 도윤이는 카트 옆에 있어!',2.3);return true;}
            if(Math.hypot(me.x-doyun.x,me.y-doyun.y)<1.6){
              U('toast','차민서','도윤이 앞 통로로 돌아와. 손이 안 펴지나 봐.',2.3);return true;
            }
            if(Math.hypot(me.x-S.A.ladder.x,me.y-S.A.ladder.z)>3)return false;
            U('toast','홍리안','겨울아! 민서랑 도윤이는? 5호차 안으로 돌아가!',2.3);return true;
          }});
    }
    yield* showFlask(flask);
    yield* touchDoyun();
    S.framed=false;
    markSafe('retreat');
  }
  function* bringBack(){
    const rail=S.safePoint?.kind==='rail'?S.safePoint:F.railStart;
    if(rail){
      S.safePoint={...rail};openDoor();pipe(0);S.power=.49;
      shift(me,74.23,19.61,Math.PI/2);view.yaw=Math.PI/2;view.pitch=-.11;
      put(1,75.38,23.21,null,Math.PI);
      put(22,74.25,22.58,null,-Math.PI/2);
      put(13,75.23,19.40,null,2.08);
      for(const id of [1,13,22])sim.ents[id].mood='fear';
      resumeAt('rail',Math.max(.93,rail.level),'정비로가 막히기까지');
      yield* finishRail(null,true);
      return;
    }
    const resumed=resumeAt('retreat',Math.max(.78,S.safePoint?.level||0),doorWarning());
    if(resumed){
      openDoor();pipe(0);
      shift(me,68.49,15.5,0);view.yaw=0;view.pitch=-.05;
      put(1,75.30,19.32,null,-2.54);pal.mood='fear';
      put(13,66.32,16.75,null,-1.21);min.mood='sorrow';
    }else yield* fetchDoyun();
    doyun.grip=null;doyun.pose=null;doyun.lookId=0;doyun.mood='sorrow';
    // 손을 놓은 순간부터 민서의 어깨를 잡을 때까지 휴대폰을 꺼내지 않는다.
    doyun.emptyHands=true;
    npc(22);npc(13);
    S.power=.49;snd('rumble');api.shake?.(.36);
    if(!resumed)yield* lines('도윤이 내 손을 두 번, 한 박자 쉬고 한 번 더 눌렀다.',
      [13,'도윤아, 이쪽 어깨 잡아. 같이 가.']);
    const partners=yield* takeShoulder(t,resumed);
    U('toast','홍리안','옆문 내가 잡고 있어! 셋 다 나와!',2.6);
    doyun.emptyHands=false;
    S.allowWalkAhead=true;
    yield* focus(74.4,15.44,-.05);
    yield* finishRail(partners,false);
  }
  function* finishRail(partners,replay){
    const startRail=()=>{
      flood(S.flood.level,Math.max(.93,S.flood.level),62,'정비로가 막히기까지',failuresHere(),'rail');
      markSafe('rail');
      F.railStart={...S.safePoint};
      t.record('last',true);
    };
    approachLadder=yield* oppositeDoor(t,{focus,reach,cross,stop,partners,replay,startRail});
    if(signalDry(S.flood.level))U('toast','홍리안','덮개부터 밀어! 비상등은 내가 볼게.',3.6);
    yield* cross('ladder','사다리 위로 올라가기',{
      '5호차':['5호차 끝 옆문으로 나가.','리안이가 오른쪽 옆문을 잡고 있어. 거기까지 달려!'],
      outside:['물빛 고리를 따라 비상 사다리로 가.','열차 바깥, 사다리 맨 아래 발판까지 붙어!']
    },{r:1.74,reason:'도윤과 민서가 뒤따라온다',place:'비상 사다리',arrival:'사다리 붙잡기',atHint:'사다리 바로 앞이야. 발판을 잡고 올라가.'});
    S.safePoint=null;S.pipe?.dispose();S.pipe=null;
    delete F.railStart;
    if(S.flood.remaining<11)U('toast','권도윤','내가 아래서 받칠게. 덮개 쪽으로 올라가!',2.2);
    flood(S.flood.level,1,Math.max(11,S.flood.remaining),'사다리 아래가 막히기까지',failuresHere(),'hatch');
  }
  function* last(){
    keepStep(t);
    keepCafe(t);
    if(S.resumeHatch){
      const {x,z}=S.A.ladder;
      put(22,x,z-.93,null,Math.PI/2);
      put(13,x+.79,z+.16,null,3.04);
      put(1,x+.46,z-1.42,null,Math.PI/2);
      for(const i of cast.slice(1))sim.ents[i].mood='fear';
      flood(S.resumeHatch.level,1,S.resumeHatch.left,'사다리 아래가 막히기까지',S.resumeHatch.prior,'hatch');
    }else yield* bringBack();
    yield* climb();
    stop();S.lock=true;S.flood=null;
    snd('hatch');U('fade',1,.72);yield* wait(.92);
    art.clear();S.ending=true;S.eye=0;hud.quest=null;hud.steps=[];S.power=1;
    const result={four:true,title:'터널 밖으로',lines:['한겨울 · 홍리안 · 차민서 · 권도윤',F.strap?'민서의 가방끈은 끝까지 끊어지지 않았다.':'물에 잠긴 가방 하나가 끝까지 카트를 받쳤다.']};
    result.lines.push('사다리 아래 '+Math.floor(exitDepth(F.level)*100)+'cm · '+(F.signalDry?'도윤이 손등에서 느낀 박자로 비상등을 세 번 깜빡였다.':'물이 94cm 파란 띠를 덮었다. 비상등은 두고 넷이 함께 나왔다.'));
    api.ending(result);U('fade',0,1.25);yield* wait(2.63);
    yield* say(1,'밖에서도 119가 안 돼. 단톡방도 아침 단체 사진에서 멈췄어. …겨울아, 저 소리 들려?');
    const cue=beat=>safe(mods().ending,'drone',beat);
    cue('search');snd('whoosh');yield* animate(1.18,()=>{});
    const raised=F.signalDry?'도윤에게 들고 있는 비상등을 깜빡여 달라고 한다':'리안에게 휴대폰 불빛으로 신호를 부탁한다';
    const wave=(yield* choose('ridge','능선 위 드론이 우리를 지나친다. 어떻게 부를까?',
      [raised,'민서와 손을 흔들며 소리친다']))===1;
    if(wave){
      cue('wave');yield* say(13,'여기요! 여기 네 명 있어요! …어떡해, 그냥 가!');
      // 드론은 목소리보다 빛에 반응한다. 손을 흔들면 옆에서 친구가 빛을 보탠다.
    }
    cue(F.signalDry?'lamp':'phone');
    yield* animate(F.signalDry?1.72:1.06,()=>{});
    snd('pick');
    yield* say(wave?(F.signalDry?22:1):0,wave?
      (F.signalDry?'됐다! 우리 신호 보고 돌아왔어!':'휴대폰 불빛 비추니까 이쪽으로 돌아왔어!'):
      '불빛 닿으니까 멈췄어! 밑에 저거, 무전기 아니야?');
    cue('radio');yield* animate(1.42,()=>{});snd('clunk');
    yield* say(0,'안테나가 부러졌어. …그래도 한 번 불러 보자.');
    result.escape={version:1,strap:!!F.strap,cafe:F.counterRoute||'',rejoined:!!F.rejoined,
      signalDry:!!F.signalDry,ridge:wave?'wave':'light',...(F.stayed?{stayed:true}:{})};
    S.lock=true;api.result(result);
  }
  return {intro,signal,care,counter,door,run,last};
}
