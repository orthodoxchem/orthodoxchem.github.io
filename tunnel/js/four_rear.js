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
      else props?.rake(this.rake||0,this.light);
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
    {r:.66,place:'2호차 쪽',reason:'돌더미 바로 뒤에 선생님이 계실지도 몰라',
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
  yield* say(1,'선생님이 뒤에서 우릴 부르셨거든. 저 돌 밑에 계시면 어떡해…','sorrow');
  pal.lookId=-1;
  const marks=[17.116,17.47,17.81],px=36.88,dx=px-35.84;
  const beam=scene.light={z:marks[0],seen:[false,false,false]};
  const yawAt=z=>Math.atan2(z-17.5,dx);
  const pitchAt=z=>-Math.atan2(.71*4/3-.056,Math.hypot(z-17.5,dx));
  const turnTo=yawAt(beam.z)-wall;
  yield* animate(1.06,v=>{
    const k=smooth(0,1,v);
    view.yaw=wall+Math.atan2(Math.sin(turnTo),Math.cos(turnTo))*k;
    view.pitch=mix(-.25,pitchAt(beam.z),k);
    S.eye=mix(-.1,-.79,k);scene.rake=smooth(.45,1,v);
    shift(me,mix(knee[0],35.84,k),17.50,view.yaw);
  });
  view.yaw=yawAt(beam.z);
  yield* say(0,'여기 봐. 운동화 사이에 구두 자국도 있어.');
  let pan=null,read=-1;
  const names=['운동화 밑창 보기','구두 뒤축 보기','흰 가루 위 발자국 보기'];
  const help=t.api.touch?'스틱 좌우로 비추고 사용':'A D로 비추고 E로 보기';
  const next=()=>beam.seen[1]?2:1;
  const point=()=>marks.findIndex(z=>Math.abs(beam.z-z)<.134);
  const sweep=()=>{pan=marks[next()];};
  while(!beam.seen[1]||!beam.seen[2]){
    const first=!beam.seen[1]&&!beam.seen[2];
    yield* reach([px,beam.z,.046],first?'선생님의 발자국 찾기':'같은 뒤축 자국 찾기',
      [help,'한쪽 모서리가 닳은 구두 뒤축을 찾아봐.'],{
        r:1.56,place:'3호차 바닥',reason:first?'선생님은 돌이 무너질 때 어디 계셨을까?':'뒤축 한쪽이 똑같이 닳았다면…',
        tick(g,dt){
          // 스틱과 A·D는 시선에 대한 좌우 성분만 쓴다. 마우스와 터치는 같은 빛을 돌린다.
          const side=me.c.my*Math.cos(view.yaw)-me.c.mx*Math.sin(view.yaw);
          const yaw=yawAt(beam.z),delta=view.yaw-yaw;
          const drag=Math.atan2(Math.sin(delta),Math.cos(delta));
          if(Math.abs(side)>.15||Math.abs(drag)>.004)pan=null;
          if(pan!==null){
            beam.z+=Math.max(-1.15*dt,Math.min(1.15*dt,pan-beam.z));
            if(Math.abs(pan-beam.z)<.002)pan=null;
          }else{
            beam.z=Math.max(marks[0],Math.min(marks[2],beam.z+drag*dx+side*dt*.66));
          }
          g.y=beam.z;view.yaw=yawAt(beam.z);view.pitch=pitchAt(beam.z);
          shift(me,35.84,17.5,view.yaw);
          const i=point(),move=i<0||beam.seen[i];
          g.sweep=sweep;g.nearHelp=help;
          g.arrival=pan!==null?'비추는 중':move?(marks[next()]>beam.z?'오른쪽 비추기':'왼쪽 비추기'):names[i];
          g.atHint=first?(beam.z<17.32?'불빛을 오른쪽으로 옮겨 네모난 뒤축을 봐.':'불빛 안에 모서리가 닳은 뒤축이 있어.'):
            next()===2?'가루가 쌓인 오른쪽에도 발자국이 있어.':'가운데 구두에 불을 비춰 봐.';
        },
        accept(){
          if(pan!==null)return false;
          const i=point();
          if(i<0||beam.seen[i]){sweep();return false;}
          read=i;beam.seen[i]=true;
          beam.z=marks[i];view.yaw=yawAt(beam.z);view.pitch=pitchAt(beam.z);
          return true;
        }});
    if(!read){
      t.U('toast','한겨울','운동화는 전부 2호차 쪽이야. 옆에 네모난 굽은…',2.1);
    }else if(first){
      yield* say(1,read===1?'굽 한쪽이 닳았어. 선생님 구두야. 우리 쪽으로 오셨잖아…':'돌가루를 밟고 2호차로 갔어. 굽 한쪽이 닳았는데…','fear');
    }
  }
  yield* say(0,'봐, 여기 같은 굽. 우리 쪽으로 오시다가 돌가루를 밟고 돌아가셨어.');
  yield* say(1,'그럼 저 너머에… 선생님! 들리세요?','sorrow');
  const from=view.yaw,down=view.pitch;
  yield* animate(.58,v=>{
    const k=smooth(0,1,v);S.eye=-.79*(1-k);view.pitch=mix(down,-.105,k);
    scene.rake=1-k;view.yaw=from*(1-k);
  });
  scene.light=null;
  yield* knock('닫힌 옆문 틈에서',null,true);
  view.yaw=0;
}
