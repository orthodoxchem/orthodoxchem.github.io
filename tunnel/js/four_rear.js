import { createRearArt,lampPoint } from './rearArt.js';
import { smooth } from './const.js';

const knee=[35.68,17.5],aside=[36.57,16.25];
const mix=(a,b,k)=>a+(b-a)*k;

export function mountRear(t,fresh=false){
  const {me,sim,pal,S,F,engine,view,put,npc,follow,shift}=t;
  if(S.rearScene)return;
  const flash=engine.flash,lit=flash?.visible,empty=me.emptyHands;
  let props,time=0,picked=!fresh,lead=false,recess=false,grip=0;
  if(fresh){
    me.rearHold={missing:true};me.emptyHands=true;
    if(flash)flash.visible=false;
  }else if(F.returnLamp&&!F.stepResume&&!S.safePoint){
    // 부서진 격벽 앞에서 나간 사람만 이 위치로 돌아온다. 구판 'signal'은 8열을 유지한다.
    shift(me,...knee,0);view.yaw=0;view.pitch=-.105;
    put(1,...aside,null,0);lead=recess=true;
  }
  S.rearScene={
    trail(){lead=true;follow();},
    close(v){
      grip=v;sim.rearLine=torch=>props?.grip(torch,grip);
    },
    take(){
      props?.take();picked=F.returnLamp=true;
      me.rearHold.missing=false;me.emptyHands=empty;
      delete sim.rearLine;
      if(flash)flash.visible=lit;
    },
    update(dt){
      if(S.ride)return;
      if(me.x>49){
        props?.dispose();props=null;return;
      }
      if(!props&&engine.scene)props=createRearArt(engine,picked);
      time+=dt;
      if(!picked)props?.pulse(time);
      if(!lead)return;
      // 리안이 몸을 옆으로 빼야 겨울이 반대쪽 통로로 무리 없이 돌아갈 수 있다.
      if(!recess&&me.x<37.8)recess=true;
      if(recess&&me.x>37.84){
        recess=false;follow();
        if(picked)lead=false;
      }
      if(recess&&pal.ai.s?.mode==='follow'){
        pal.lookId=0;
        npc(1,{mode:'goto',x:aside[0],y:aside[1],moving:true,keep:.18});
      }
    },
    dispose(){
      props?.dispose();props=null;
      delete sim.rearLine;
      if(me.rearHold){me.emptyHands=empty;delete me.rearHold;}
      if(flash&&!picked)flash.visible=lit;
    }
  };
}

export function* checkRear(t,{focus,reach,knock}){
  const {me,pal,S,view,animate,say,shift,snd,take}=t,scene=S.rearScene;
  S.framed=true;
  yield* say(1,'뒤에 불빛 보여? 선생님이 우릴 데리러 오신 쪽이야. 혹시 아직 저기…','fear');
  yield* focus(35,17.5,-.407,.84);
  scene.trail();
  yield* reach([35.55,17.46,1.04],'2호차 쪽에 선생님이 계신지 확인하기',
    ['빈 좌석 사이로 빨간 불이 깜빡여. 그쪽으로 가 봐.','큰 구두 자국이 우리 쪽으로 돌아와. 돌무더기 틈을 보자.'],
    {r:.66,place:'3호차 · 2호차 쪽',reason:'돌더미 바로 뒤에 선생님이 계실지도 몰라',
      face:[35.07,17.29],arrival:'손전등 들어 틈 비추기',atHint:'돌 틈에 손전등이 있어. 집어서 안을 비춰 봐.',
      tick(){
        // 돌더미 가까이에서는 뒤로 튀지 않게 가장자리를 따라 멈춘다.
        const limit=35.29+.39*smooth(0,.75,1.32-Math.abs(me.y-knee[1]));
        if(me.x<limit){me.x=limit;me.vx=Math.max(0,me.vx);}
      }});
  const x=me.x,z=me.y,yaw=view.yaw,pitch=view.pitch;
  const turn=Math.atan2(Math.sin(Math.PI-yaw),Math.cos(Math.PI-yaw));
  yield* animate(.53,v=>{
    const k=smooth(0,1,v);
    view.yaw=yaw+turn*k;view.pitch=mix(pitch,-.52,k);S.eye=-.18*k;
    shift(me,mix(x,knee[0],k),mix(z,knee[1],k),view.yaw);
  });
  const [lx,ly,lz]=lampPoint;
  let picked=false;
  yield* animate(1.28,v=>{
    const close=smooth(.33,.54,v),lift=smooth(.55,.87,v);
    me.rearHold.hand={x:lx-.072+.12*lift,y:ly+.034+.19*lift,z:lz-.018,fx:-.99,fy:-.12,fz:0,
      w:smooth(0,.34,v)*(1-smooth(.72,1,v)),curl:.07+.98*close,roll:.74};
    if(!picked){
      scene.close(close);
      if(v>=.54){picked=true;scene.take();snd('pick');}
    }
    S.eye=-.18+.08*lift;
    view.pitch=-.52+.27*lift;
  });
  delete me.rearHold;
  take('teacherTorch','선생님의 손전등','◉');
  yield* say(0,'선생님! 제 목소리 들리세요?');
  snd('drip');
  // 손전등으로 돌 틈을 훑지만 아무 답도 없다. 낯익은 소리는 반대쪽에서 들린다.
  const wall=view.yaw;
  yield* animate(.85,v=>{
    view.yaw=wall+.19*Math.sin(v*Math.PI);
    view.pitch=-.25+.12*Math.sin(v*Math.PI);
  });
  yield* say(1,'애들은 2호차로 보내셨어. 선생님이 돌아오시는데, 내 눈앞에서 여기가…','sorrow');
  yield* knock('옆 칸 너머',null,true);
  pal.lookId=-1;
  yield* animate(.84,v=>{
    const k=smooth(0,1,v);view.yaw=wall+Math.PI*k;
    view.pitch=mix(-.25,-.105,k);S.eye=-.1*(1-k);
  });
  view.yaw=0;S.framed=false;
}
