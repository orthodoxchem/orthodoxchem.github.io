// 3호차 옆문과 매점 사이. 화면에 보이는 물병, 물살, 밟는 발판과 두 학생이 한 상태를 쓴다.
import { clamp, smooth, m } from './const.js';
import { waterDepth } from './flood.js';
import { cafeSignal } from './cafeSignal.js';
import { releaseBag } from './sideLatch.js';
import { pivot, pin, hold, span, deckY, localStep, stepHeight, stepTip, createStepArt, cafeDoors } from './stepArt.js';

const near=[44.48,13.23,.54],brace=[45.47,13.39],far=[...pin,.63];
const warning='카페칸 통로가 잠기기 전에';
const gap=(p,x,z)=>Math.hypot(p.x-x,p.y-z);

function mount(t,q){
  const {engine,sim,S,pal}=t;
  let props;
  q.yellowStraw=!!t.F.yellowStraw;
  S.stepBridge=q;
  sim.stepHeight=(x,z)=>stepHeight(q,x,z);
  S.stepScene={
    update(dt){
      q.time+=dt;
      if(q.crossing&&pal.ai.s?.arrived){q.crossing=false;t.follow();}
      if(q.closed&&(S.ending||t.me.x>62.5)){
        props?.dispose();props=null;return;
      }
      if(!props&&(!q.closed||t.me.x<61))props=createStepArt(engine);
      if(!props)return;
      const w=S.flood;
      // 이 구간은 수위가 프레임마다 연속 상승한다. 수면 렌더 직전이라 같은 프레임의 목표 수위를 쓴다.
      q.water=m(.35+waterDepth(w?.level??.015));
      if(q.bracing){
        if(q.phase==='loose'&&q.bracing===1){
          // 몸이 부딪혀도 한 손이 고정된 바깥 손잡이에서 떨어지지 않는다.
          const [x,z]=brace,dx=t.me.x-x,dz=t.me.y-z,d=Math.hypot(dx,dz);
          if(d<.60&&d>.001)sim.shift(t.me,dx*(.60/d-1),dz*(.60/d-1));
          t.shift(pal,x,z,-.84);
        }
        const dy=engine.heightAt(pal.x,pal.y);
        pal.counterHand={x:hold[0],y:hold[1]-dy-.018,z:hold[2],weight:q.bracing};
      }
      props.update(q);
      if(q.pull)sim.stepLine=props.tether;else if(sim.stepLine)delete sim.stepLine;
    },
    dispose(){
      t.hud.rescueShot=null;
      props?.dispose();
      if(q.bracing)pal.counterHand=null;
      delete sim.stepLine;
      delete sim.stepHeight;S.stepBridge=null;
    }
  };
  S.stepScene.update(0);
}

// 발판을 걸고 매점에 들어온 뒤에는 되돌아가도 그 자리에 놓여 있다.
export function keepStep(t){
  if(!t.S.stepScene&&t.F.stepCrossed)
    mount(t,{phase:'crossed',time:0,angle:0,drop:0,wash:1,closed:true,bracing:0,pull:false});
}

export function* crossStep(t,{flood,markSafe,resumeAt,reach,focus,palm}){
  const {sim,me,pal,S,F,view,snd,api,shift,npc,put,follow,animate,record,U}=t;
  const saved=S.safePoint?.kind==='step'?S.safePoint:F.stepResume;
  const q={phase:'approach',time:0,angle:0,drop:0,wash:0,closed:false,bracing:0,pull:false};
  mount(t,q);
  const save=phase=>{
    q.phase=phase;markSafe('step');
    Object.assign(S.safePoint,{phase,place:phase==='crossed'?'매점 문 아래':'3호차 옆문'});
    F.stepResume={...S.safePoint};
    record('signal',true);
  };
  // 복귀점에는 시간과 진행만 보존한다. NPC나 메시의 참조를 저장하지 않는다.
  if(saved){
    S.safePoint={...saved};resumeAt('step',.28,warning);
    q.phase=saved.phase;q.wash=1;
    if(q.phase==='crossed'){
      q.closed=true;F.stepCrossed=true;
      if(F.cafeSignal){shift(me,54.25,12.5,0);put(1,52.96,12.47,null,0);}
      else{shift(me,51.8,12.38,0);put(1,50.56,12.50,null,0);}
      follow();
      view.yaw=0;view.pitch=-.09;return;
    }
    shift(me,near[0],near[1],-.27);put(1,...brace,null,-.84);
    view.yaw=-.27;view.pitch=-.4;q.angle=.352;q.drop=.135;
  }else{
    flood(.015,.28,F.caught?61:53,warning);follow();
    if(F.caught)yield* releaseBag(t,{focus,reach});
    let section='';
    yield* reach(near,'3호차 왼쪽 옆문으로 나가기',
      ['통로를 따라 마지막 좌석을 지나 왼쪽으로 돌아.','바닥에 이어지는 물빛 고리가 옆문까지 가.'],
      {r:.64,pass:true,place:'3호차 옆문',reason:'열린 옆문을 지나 매점 쪽 소리를 따라가자',
        tick(g){
          const zone=me.x<43.28?'aisle':me.y>15.75?'turn':Math.abs(me.x-44.5)>.62?'edge':'exit';
          if(zone!==section){
            section=zone;
            if(zone==='aisle')t.hints('통로를 따라 마지막 좌석까지 가. 좌석 사이로는 못 나가.','의자에 걸렸으면 가운데 통로로 한 발 물러서 봐.');
            if(zone==='turn')t.hints('좌석이 끝나는 곳에서 왼쪽 벽을 봐. 문이 열려 있어.','옆문 바닥에 있는 물빛 고리까지 가.');
            if(zone==='edge')t.hints('문 가장자리야. 걸리면 바닥 고리 쪽으로 한 발 옮겨.','문 한가운데로 들어가면 돼.');
            if(zone==='exit')t.hints('열린 문으로 한 걸음 더 나가. 바깥에 발판이 있어.');
          }
          if(me.y<13.65&&me.x>=43.22&&me.x<43.92){g.x=me.x;g.y=me.y;}
        }});
    // 물병이 흐르는 방향을 먼저 본다. 잠시 뒤 같은 물살이 발판의 먼 쪽을 꺾는다.
    npc(1,{mode:'goto',x:brace[0],y:brace[1],moving:true,keep:.25});
    yield* focus(47.9,12.72,-.42,.41);
    snd('hiss');
    yield* animate(1.35,v=>{
      q.wash=smooth(0,.94,v);
      if(v>.43&&!q.slip){q.slip=true;snd('creak');api.shake?.(.12);}
      const k=smooth(.43,1,v);
      q.angle=.352*k+.054*Math.sin(Math.PI*k);q.drop=.135*k;
    });
    // AI가 마지막 칸의 중심에 닿으면 한 발 뻗어 손잡이를 잡는다.
    const ax=pal.x,az=pal.y;
    npc(1,{aim:{x:hold[0],y:hold[2]}});pal.lookId=-1;
    yield* animate(Math.max(.29,gap(pal,...brace)/2.6),v=>{
      const k=smooth(0,1,v);
      shift(pal,ax+(brace[0]-ax)*k,az+(brace[1]-az)*k,-.84);
      q.bracing=k;
    });
    U('toast','홍리안','이쪽은 내가 잡을게! 끝에 주황 고리 보여?',2.6);
    save('loose');
  }
  pal.mood='fear';pal.lookId=-1;npc(1,{aim:{x:hold[0],y:hold[2]}});
  q.bracing=1;
  const move=(angle,drop,dt)=>{
    const [u,v]=localStep(q,me.x,me.y);
    const riding=u>.06&&u<span-.03&&Math.abs(v)<.45&&!me.jumpH;
    q.riding=riding;
    q.angle=angle;q.drop=drop;
    if(riding){
      // 발이 닿은 지점은 회전판에 붙어 움직인다. 벽으로 밀리지 않도록 원래 충돌을 쓴다.
      const c=Math.cos(angle),s=Math.sin(angle);
      sim.shift(me,pivot[0]+c*u+s*v-me.x,pivot[1]-s*u+c*v-me.y);
    }else if(me.x>47.05&&me.x<48.96&&me.y>10.34&&me.y<14.2&&!me.jumpH){
      const speed=(1.22+q.water*.8)*smooth(10.34,11.2,me.y);
      sim.shift(me,0,-speed*dt);
      if(!q.swept){snd('hiss');q.swept=true;U('toast','홍리안','물병 쓸려간 쪽으로 돌아가도 고리에 닿아!',2.4);}
    }
  };
  for(;;){
    const [x,z]=stepTip(q);
    let overrun=false;
    const caught=yield* reach([x,z,.54],'발판 끝의 주황 고리 잡기',
      ['물살에 발판 끝이 바깥으로 밀렸어.','발판을 밟거나 물병이 떠내려간 쪽으로 돌아가.'],
      {r:1.12,place:'두 객차 사이',reason:'리안이 붙잡은 발판 한쪽이 빠졌다',atHint:'끝에 달린 주황 고리를 잡아.',
        away(){
          const [a,b]=stepTip(q),d=gap(me,a,b);
          U('toast','홍리안',d<2.3?'발판 끝 주황 고리까지 한 발만 더!':me.x>52?'매점 말고 내 쪽 봐! 물 위에 주황 고리가 있어.':'떠내려간 물병 쪽으로 와. 발판 끝에 고리가 있어!',2.25);
          return true;
        },
        tick(g,dt){
          if(dt>0){
            const weight=q.riding ? .064 : 0;
            const target=.35+.038*Math.sin(q.time*2.5);
            move(q.angle+(target-q.angle)*(1-Math.exp(-dt*6)),
              q.drop+(.135+weight-q.drop)*(1-Math.exp(-dt*7)),dt);
          }
          [g.x,g.y]=stepTip(q);
          if(me.x>52.58&&!q.called){overrun=true;return false;}
          if(me.x>52.3&&!q.guideBack){
            q.guideBack=true;t.hints('매점으로 너무 멀리 갔어. 물병이 떠내려간 곳에 주황 고리가 있어.','고리를 노란 턱에 걸어야 리안이 건널 수 있어.');
          }else if(me.x<51.9&&q.guideBack){
            q.guideBack=false;t.hints('발판 끝의 주황 고리를 잡아.','물병을 따라 물살을 돌아가도 돼.');
          }
        }});
    if(!caught&&overrun){
      q.called=true;snd('creak');api.shake?.(.13);
      yield* focus(...stepTip(q),-.39,.37);
      U('toast','홍리안','겨울아, 나 못 건너! 저 주황 고리부터 잡아 줘!',2.65);
      t.hints('주황 고리부터 잡아야 리안이 건널 수 있어.');
      continue;
    }
    q.pull=true;snd('mtick');
    const start=Math.max(.001,q.angle),from=me.y;
    const target=pin[1]-.24;
    const ok=yield* reach(far,'고리를 매점 문 아래 노란 턱에 걸기',
      ['고리는 잡고 있어. 노란 받침까지 발판을 끌고 가자.','문 아래 노란 받침 앞까지 걸으면 고리가 걸려.'],
      {r:.42,pass:true,place:'매점 문 아래',reason:'발판을 걸어야 리안이 건널 수 있다',
        away(){U('toast','홍리안','고리 잡았지? 노란 받침까지 한 걸음만 더!',2.1);return true;},
        tick(g,dt){
          const k=clamp((me.y-from)/Math.max(.32,target-from),0,1);
          const dx=pin[0]-me.x,dz=pin[1]-me.y;
          // 고리를 든 동안에는 시선이 돌아가도 현재 방향에서 밟을 키를 가리킨다.
          const i=(Math.round(4*(Math.atan2(dz,dx)-view.yaw)/Math.PI)%8+8)%8;
          const foot=['앞으로','오른쪽 앞으로','오른쪽으로','오른쪽 뒤로','뒤로','왼쪽 뒤로','왼쪽으로','왼쪽 앞으로'][i];
          const key=['W','W+D','D','S+D','S','S+A','A','W+A'][i];
          g.lightCue={arrow:'↑↗→↘↓↙←↖'[i],help:(api.touch?'':key+' · ')+foot+' 한 걸음'};
          g.reason='고리를 잡았다. 노란 받침까지 걸어가자';
          g.walkLeft=k<.27?'발판이 돌아온다':k<.85?'조금 더 당겨':'받침 앞으로';
          g.atHint=g.lightCue.help;
          // 발판이 이미 맞닿은 경우에는 받침 양쪽 가장자리에서도 팔이 닿는다.
          g.r=k>.98&&Math.abs(dz)<.215 ? (dx<0 ? .74 : .58) : .42;
          // 문 쪽으로 걸으면 즉시 돌아오고 뒤로 물러나면 물살을 따라 다시 흘러간다.
          // 가장자리에서 뛰어내릴 때는 고리를 놓는다. 벌점 없이 같은 자리에서 다시 잡는다.
          const a=start*(1-k);
          q.angle=a;q.drop=.135*(a/start);
          palm(.39);
          return gap(me,...stepTip(q))<1.55;
        }});
    q.pull=false;me.gesture='';me.gestureT=0;
    if(ok)break;
    snd('creak');U('toast','고리를 놓쳤다','흘러가는 발판 끝을 다시 잡아.',2);
  }
  q.angle=q.drop=0;q.closed=true;q.crossing=true;q.riding=false;F.stepCrossed=true;
  snd('clunk');api.shake?.(.08);
  // 발판이 걸리면 반대쪽에서 바로 손을 놓고 건너온다. 다음 목표로 가는 동안에도 따라온다.
  q.bracing=0;pal.counterHand=null;
  npc(1,{mode:'goto',x:50.56,y:12.5,moving:true,keep:.24});
  save('crossed');
  // 겨울은 고리가 걸린 쪽을 보고 있다. 반대편을 받치던 리안이 직접 건너오는 동안
  // 통로 쪽에서 발판과 발을 함께 보여 주고 겨울이 보고 있던 방향으로 돌아간다.
  const high=q.water>=deckY;
  U('toast','홍리안',high?'발판 위까지 물이 올라와! 지금 건널게!':'걸렸다! 손 놓는다. 나도 건널게!',1.6);
  const shot=t.hud.rescueShot={eye:[50.74,2.68,9.82],target:[46.45,1.73,12.55]};
  let sound=false;
  yield* animate(1.33,()=>{
    shot.target[0]=clamp(pal.x+.35,46.45,49.92);
    if(!sound&&pal.x>47.8){sound=true;snd(high?'splash':'creak');}
  });
  t.hud.rescueShot=null;
}

// 민서는 바로 옆에 있지만, 첫 문은 충돌로 주저앉았다. 경로와 거리는 계속 민서까지 잰다.
export function* enterCafe(t,reach,markSafe){
  const {S,F,me,U,snd,hints}=t,q=S.stepBridge;
  // 걸어도 첫 창 앞은 1초 안에 지나간다. 접근하기 전에 한 번만 선택지를 보여 준다.
  if(!F.cafeSignal)U('toast','홍리안','문이 막혔어. 첫 창을 비춰 줘. 내가 어디를 잡아야 할지 보게!',3.1);
  const noticeAt=q.time;
  let readUntil=-1,shine=false;
  const window=cafeSignal(t,markSafe);
  const {shut,open}=cafeDoors;
  const cues={
    back:['발판을 건너 매점으로 가자','3호차 좌석 끝 왼쪽 옆문으로 나가.','발판을 건너서 창문 끝의 청록색 문까지 가.'],
    shut:['휘어진 문을 지나 청록색 문으로','빨간 X는 막힌 문이야. 창문 끝에 청록 문이 열려 있어.','첫 창에 숟가락이 떨려. 여유가 있으면 창에 불빛을 비춰 봐.'],
    glass:[F.yellowStraw?'내 노란 빨대가 두 번 흔들렸다':'창틀 위 컵이 두 번 떨렸다',F.yellowStraw?'컵에 네가 부탁한 노란 빨대가 꽂혀 있어. 불빛을 비춰 봐!':'창을 비추면 내가 어디를 받칠지 볼 수 있어. 직접 컵 쪽으로 돌아봐도 돼.','급하면 청록 문으로 가. 창으로 돌아와서 비춰도 돼.'],
    reply:['손이 가리킨 청록색 문으로','첫 창에서 본 손이 가리킨 쪽이야. 청록 문으로 들어가.','유리창을 끝까지 따라가. 빨간 X 쪽은 막혔어.'],
    along:['창문 끝에 청록색 문이 있다','매점 창문을 따라가. 끝에 청록색 불이 켜진 문이 있어.','지도에서 붉은 X를 지나 청록색 문으로 들어가.'],
    past:['청록 문을 지나쳤다','청록 문을 지나쳤어. 열차 벽을 따라 발판 쪽으로 조금만 돌아와.','빨간 X까지 가지 말고, 청록색 불이 켜진 입구로 들어가.'],
    turn:['청록색 문 안으로 들어가기','청록색 문틀 사이로 들어가. 문은 이미 열려 있어.','매점 안에서 오른쪽 통로로 돌아.'],
    far:['5호차에 닿기 전에 민서를 찾자','유리문 앞에서 돌아서. 방금 지나온 매점 안쪽이야.','카운터 옆 통로를 끝까지 따라가. 노란 난간이 보여.'],
    wrong:['매점 반대편 옆문으로 돌아가기','매점 바깥이야. 열차 벽에 난 옆문으로 다시 들어와.','안에 들어서면 두 문 사이에서 멈춰. 카운터 옆을 따라 노란 난간으로 가.'],
    inside:['짐받이 뒤에서 난 소리','카운터 옆 통로 끝으로 가 봐. 무너진 짐받이가 보여.','짐받이 뒤, 노란 난간을 잡은 손이 보여.']
  };
  const zone=()=>me.x<47?'back':me.y>=19?'wrong':
    me.x>=62&&me.x<64&&me.y>=15&&me.y<17?'far':
    me.y>=14&&me.x>=49&&me.x<62?'inside':
    me.x>open[0]+1.06?'past':
    me.y<14&&Math.abs(me.x-open[0])<=1.06?'turn':
    window.close()?(F.cafeSignal?'reply':'glass'):
    me.y>11.07&&me.y<13&&Math.abs(me.x-shut[0])<1.63?'shut':F.cafeSignal?'reply':'along';
  let last='';
  const approach=()=>reach([51.76,16.33,.43],'카페칸에서 민서 찾기',cues[zone()].slice(1),{
    r:.78,pass:true,face:[50.7,16.31],place:'민서까지',
    tick(g,dt){
      if(shine||window.tick(dt,g)===false)return false;
      const here=zone();
      if(last===here)return;
      last=here;
      const [why,first,second]=cues[here];
      g.firstWindow=here==='glass';
      g.reason=why;g.cafeDoors=['inside','far','wrong'].includes(here)?null:cafeDoors;
      hints(first,here==='shut'&&F.cafeSignal?cues.reply[1]:second);
    },
    away(){
      const here=zone();
      if(F.cafeSignal&&q.time<readUntil&&(here==='shut'||here==='reply'))return true;
      if(here==='glass'){shine=true;return true;}
      if(here==='shut'){
        // 한 번의 철컥 소리만 낸다. 민서가 난간을 두드리는 박자와 구별한다.
        if(q.time-(q.rattle??-3)>=.86){
          q.rattle=q.time;snd('clunk');
          if(q.time-(q.calledAt??-3)>=2.5){
            q.calledAt=q.time;
            U('toast','홍리안',!F.cafeSignal&&q.time-noticeAt<3.1?
              '여긴 안 열려! 첫 창을 비춰 봐. 급하면 끝에 청록 문으로!':
              '겨울아, 문이 꼈어! 화살표 따라 창문 끝으로 가!',2.8);
          }
        }
      }else U('toast','홍리안',cues[here][1],2.45);
      return true;
    }
  });
  if((yield* approach())===false){
    yield* window.reply(shine);shine=false;last='';readUntil=q.time+2.9;
    yield* approach();
  }
  window.clear();
}
