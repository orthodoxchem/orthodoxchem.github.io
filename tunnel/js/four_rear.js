import { createRearArt,lampPoint } from './rearArt.js';
import { smooth } from './const.js';
import { jamDoor } from './sideLatch.js';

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
    latch:null,
    seal(){if(!this.latch)this.latch=jamDoor(sim,engine);},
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
        this.latch?.dispose();this.latch=null;
        props?.dispose();props=null;return;
      }
      if(!props&&engine.scene)props=createRearArt(engine,picked);
      time+=dt;
      if(!picked)props?.pulse(time);
      else props?.rake(this.rake||0);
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
      this.latch?.dispose();this.latch=null;
      props?.dispose();props=null;
      delete sim.rearLine;
      if(me.rearHold){me.emptyHands=empty;delete me.rearHold;}
      if(flash&&!picked)flash.visible=lit;
    }
  };
}

export function* checkRear(t,{focus,reach,knock}){
  let side=false;
  const main=['빨간 불이 깜빡이는 통로 끝까지 가자.','돌무더기 틈에 선생님의 빨간 목걸이와 손전등이 있어.'];
  const away='옆문 틈에 뭔가 끼었어. 뒤에 깜빡이는 손전등부터 가져오자.';
  const {me,pal,S,view,animate,say,shift,snd,take}=t,scene=S.rearScene;
  S.framed=true;
  scene.seal();t.F.caught=true;
  yield* say(1,'뒤에 불빛 보여? 선생님이 우릴 데리러 오신 쪽이야. 혹시 아직 저기…','fear');
  yield* focus(35,17.5,-.407,.84);
  scene.trail();
  yield* reach([35.55,17.46,1.04],'2호차 쪽에 선생님이 계신지 확인하기',
    main,
    {r:.66,place:'3호차 · 2호차 쪽',reason:'돌더미 바로 뒤에 선생님이 계실지도 몰라',
      face:[35.07,17.29],arrival:'손전등 들어 틈 비추기',atHint:'돌 틈에 손전등이 있어. 집어서 안을 비춰 봐.',
      away(){if(!side)return false;t.U('toast','홍리안',away,2.8);return true;},
      tick(g){
        const nearDoor=me.x>42.91&&me.y<16.83;
        if(nearDoor!==side){
          side=nearDoor;
          g.reason=side?'옆문에 뭔가 끼었다. 손전등이 필요하다':'돌더미 바로 뒤에 선생님이 계실지도 몰라';
          t.hints(...(side?[away,'통로로 돌아가서 빨간 불이 보이는 끝까지 가.']:main));
          if(side)t.U('toast','홍리안',away,3.1);
        }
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
  yield* say(1,'선생님이 맨 뒤에서 우릴 부르셨어. 근데… 여기서부터 기억이 안 나.','sorrow');

  pal.lookId=-1;
  yield* animate(.84,v=>{
    const k=smooth(0,1,v);view.yaw=wall+Math.PI*k;
    view.pitch=mix(-.25,-.84,k);S.eye=-.1*(1-k);
  });
  view.yaw=0;
  yield* reach([35.94,17.5,.075],'발자국을 따라 손전등 비추기',
    ['돌무더기 앞 바닥을 봐. 작은 밑창 사이에 큰 구두 자국이 있어.'],{
      r:.8,face:[37.19,17.55],place:'3호차 바닥',arrival:'구두 자국 비추기',
      reason:'애들은 어느 쪽으로 갔을까?',atHint:'불빛이 바닥을 훑게 손전등을 낮추자.'});
  const nx=me.x,nz=me.y,turnBack=Math.atan2(Math.sin(-view.yaw),Math.cos(-view.yaw)),a=view.yaw,p=view.pitch;
  yield* animate(.68,v=>{
    const k=smooth(0,1,v);shift(me,mix(nx,35.71,k),mix(nz,17.50,k),0);
    view.yaw=a+turnBack*k;view.pitch=mix(p,-.80,k);S.eye=-.58*k;scene.rake=k;
  });
  yield* say(0,'운동화는 다 2호차 쪽인데… 이 구두만 우리 쪽으로 찍혔어.');
  yield* say(1,'선생님이 애들 보내고 우리 데리러 오셨나 봐. 이 돌 밑에 계시면 어떡해…','sorrow');
  yield* knock('닫힌 옆문 틈에서',null,true);
  yield* animate(.58,v=>{
    const k=smooth(0,1,v);S.eye=-.58*(1-k);view.pitch=mix(-.80,-.105,k);scene.rake=1-k;
  });
  view.yaw=0;S.framed=false;
}
