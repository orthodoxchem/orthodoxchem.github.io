// 첫 창의 두 박은 직접 비추거나 손전등을 드는 동작으로 확인할 수 있다.
import { smooth } from './const.js';
import { cafeDoors } from './stepArt.js';

export function cafeSignal(t,markSafe){
  const {S,F,sim,me,hud,art,view,animate,U,safe,mods,record}=t;
  const min=sim.ents[13],q=S.stepBridge;
  let next=q.time+.29,second=false,pairs=0,aim=0;
  const close=()=>me.x>=53.18&&me.x<=55.16&&me.y>11.38&&me.y<13;
  function clear(){
    hud.knock=null;min.grip=null;q.echo=null;
  }
  function tap(source,x,z){
    hud.knock={source,beat:second?2:1};
    sim.gesture(min,'reach');art.tap?.('min');
    safe(mods().audio,'play',q.echo?'mtick':'knock',x,z);
    if(q.echo)q.echo.hit=q.time;
    second=!second;
  }
  function tick(dt,g){
    if(F.cafeSignal)return;
    if(me.y>=13||me.y<=10.65||me.x<49||me.x>55.98){
      clear();second=false;aim=0;return;
    }
    q.echo??={hit:-4};
    min.grip='rail';min.dir=0;
    // 3호차에서 열린 옆문을 통해 들린 두 박. 발판이 걸린 뒤에는 가까운 창틀도 떤다.
    if(q.time>=next&&pairs<3){
      tap('매점 창틀 · 쇳소리',53.46,13.48);
      if(!second)pairs++;
      next=q.time+(second?.20:5.6);
    }
    if(!second&&q.time-q.echo.hit>.7)hud.knock=null;
    if(!close()){q.echo.lit=false;aim=0;delete g.windowYaw;return;}
    const stopped=Math.hypot(me.vx,me.vy)<.76;
    const dx=Math.cos(view.yaw),dz=Math.sin(view.yaw);
    const hit=me.x+dx*(13.47-me.y)/Math.max(.01,dz);
    // 첫 두 칸에서만. 빨간 X와 반대편 문, 보조 이동 중의 스침은 응답으로 세지 않는다.
    const beam=dz>.31&&hit>53.01&&hit<55.16&&view.pitch>-.83&&view.pitch<.74;
    if(g.windowYaw!==undefined&&Math.abs(view.yaw-g.windowYaw)>.08)delete g.windowYaw;
    aim=g.windowYaw===undefined&&stopped&&beam?aim+dt:0;
    q.echo.lit=beam;
    if(aim>.28&&!second){clear();return false;}
  }
  function* reply(shine){
    if(shine){
      const from=view.yaw,pitch=view.pitch,to=Math.atan2(13.47-me.y,53.70-me.x);
      const diff=Math.atan2(Math.sin(to-from),Math.cos(to-from));
      yield* animate(.41,v=>{
        const k=smooth(0,1,v);
        view.yaw=from+k*diff;view.pitch=pitch+(-.12-pitch)*k;
        if(q.echo)q.echo.lit=k>.52;
      });
    }
    clear();second=false;
    const yaw=view.yaw,pitch=view.pitch;
    // 머리는 불빛을 따라가도 어깨는 계속 난간에 붙어 있어야 한다.
    min.grip='rail';min.lookId=0;min.dir=0;
    t.npc(13,{aim:{x:min.x+1,y:min.y}});
    if(F.yellowStraw){
      // 창턱의 컵에서 난간으로 시선을 옮긴다. 두 박자를 듣지 못해도 빨대의 움직임을 볼 수 있다.
      const cup=hud.rescueShot={detail:true,eye:[53.50,1.97,12.62],target:[53.51,1.91,13.36]};
      q.echo={hit:-4,lit:true};
      tap('첫 창 · 노란 빨대',53.51,13.37);
      yield* animate(.20,()=>{});
      tap('첫 창 · 노란 빨대',53.51,13.37);
      yield* animate(.57,v=>{cup.eye[2]=12.62+.11*smooth(0,1,v);});
      clear();second=false;
    }
    // 컵과 병 사이 한 뼘. 두 시점에서 같은 첫 창을 쓰며 시점 환경설정은 건드리지 않는다.
    const shot=hud.rescueShot={eye:[53.77,2.19,13.29],target:[50.64,1.86,16.62]};
    yield* animate(.39,k=>{
      const v=smooth(0,1,k);
      view.yaw=yaw+v*Math.atan2(Math.sin(2.31-yaw),Math.cos(2.31-yaw));
      view.pitch=pitch+v*(-.08-pitch);
    });
    // 창 너머 낮은 난간까지 시선을 잇는다. 겨울의 목소리나 능력은 아직 닿지 않는다.
    shot.eye=[51.83,1.98,15.27];shot.target=[50.69,1.64,16.57];
    tap('같은 두 박 · 노란 난간',50.52,16.84);
    yield* animate(.20,()=>{});
    tap('같은 두 박 · 노란 난간',50.52,16.84);
    yield* animate(.46,()=>{});
    hud.knock=null;
    // 다친 왼팔은 건드리지 않는다. 오른손은 손바닥을 펴 불빛 쪽으로, 그다음 열린 문 쪽으로.
    const hand={w:0,curl:.06};
    min.reply={release:hand};
    yield* animate(1.49,v=>{
      const up=smooth(0,.29,v),point=smooth(.32,.57,v),down=smooth(.77,1,v);
      const h=up*(1-down);
      Object.assign(hand,{
        w:smooth(0,.12,v)*(1-smooth(.91,1,v)),
        x:50.61+(-.13+.55*point)*h,y:1.12+(.32-.15*point)*h,z:16.81+(-.26+.19*point)*h,
        fx:.25+.75*point,fy:.99-1.06*point,fz:-.21+.29*point,roll:1.62*(1-point)
      });
      shot.target[1]=1.64+.085*h;
    });
    min.reply=null;min.lookId=-1;t.npc(13);
    // 손짓 방향과 같은 쪽의 열린 통로로 시선을 돌려 준다. 이동 키는 이때까지 잠긴다.
    const [door,z]=cafeDoors.open;
    view.yaw=Math.atan2(12.52-me.y,door-me.x);
    view.pitch=-.02;
    shot.eye=[56.61,2.13,12.17];shot.target=[door,1.97,z];
    yield* animate(.77,()=>{});
    hud.rescueShot=null;
    F.cafeSignal=true;clear();
    markSafe('step');
    Object.assign(S.safePoint,{phase:'crossed',place:'매점 첫 창'});
    F.stepResume={...S.safePoint};record('signal',true);
    U('toast','한겨울',F.yellowStraw?'내 컵 뒤에 민서가 있어! 청록 문으로 가자!':'손으로 저쪽을 가리켰어. 청록 문으로 돌아가자!',2.65);
  }
  return {close,tick,reply,clear};
}
