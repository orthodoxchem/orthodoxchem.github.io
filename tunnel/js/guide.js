import {location as mapLocation} from './minimap.js';
// G로 걸어서 목표를 바라본다. 조사나 능력 사용은 별도 입력이 필요하다.
export function makeGuide({tale,ui,root,onReach}){
  const el=document.createElement('button'),key=document.createElement('kbd'),text=document.createElement('span');
  el.type='button'; el.className='walk-to'; el.hidden=true; el.append(key,text); root.append(el);
  let sim,view,target=null,path=null,stamp='',ttl=0,stall=0,settle=0;
  const eligible=()=>tale.goal&&!tale.lock&&!tale.hud.talk&&tale.goal.act!=='dial';
  const near=()=>!!(eligible()&&tale.nearGoal(tale.goal));
  const low=g=>g.low&&sim?.me.stance!=='sit'&&sim?.me.stance!=='crawl';
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  function cancel(){if(target?.other)delete target.walkChoice;target=null;stall=settle=0;}
  function toggle(){
    if(tale.S?.allowWalkAhead&&!tale.hud.talk&&!tale.goal){
      tale.S.walkAhead=!tale.S.walkAhead;return;
    }
    // 선반과 창가를 고르는 동안, 도착 직후의 고개 돌리기까지 기다릴 필요는 없다.
    if(near()&&tale.goal.switchRoute){
      cancel();target=tale.goal;target.switchRoute();ttl=0;return;
    }
    if(!eligible()||target){cancel();return;}
    if(tale.goal.sweep){tale.goal.sweep();return;}
    target=tale.goal;ttl=0;
    // 창가 짐까지 가는 도중 선반을 스쳐도, 방금 누른 G가 가리키던 물건을 계속 향한다.
    if(target.other)target.walkChoice=target.place;
  }
  el.addEventListener('click',()=>{
    el.blur();
    // 터치는 '비추기'와 '청록 문으로'가 나란히 있다. 마우스로는 E와 같은 조사 버튼이다.
    if(eligible()&&tale.goal.firstWindow&&!root.classList.contains('is-touch')){cancel();tale.interact();return;}
    if(eligible()&&tale.goal.rescue){cancel();onReach?.();tale.interact();return;}
    if(!near()||tale.goal.switchRoute&&root.classList.contains('is-touch')){toggle();return;}
    cancel();
    if(tale.goal.pass||tale.goal.pickBar||tale.goal.rhythm?.rest)return;
    if(low(tale.goal)){
      // '앉기'를 직접 눌렀을 때만 동작 메뉴와 같은 자세로 전환한다.
      const sit=Array.from(root.querySelectorAll('.mv-keys kbd')).find(k=>k.textContent==='C');
      if(sit)sit.parentElement.click();else ui.toast('자세 낮추기','동작 메뉴에서 앉기를 선택해.',2);
    }else if(tale.goal.act==='pal')tale.pal();
    else {if(tale.hud.hot?.key==='E')onReach?.();tale.interact();}
  });
  const place=g=>g.place||mapLocation(sim,g.x,g.y);
  // 중간에 막힌 경로는 제외한다. 좁은 문에서 몸을 돌릴 때 첫 타일의 중심을 이용한다.
  function plan(g){
    const me=sim.me,id=[g.id,g.x|0,g.y|0,me.x|0,me.y|0].join('/');
    if(id!==stamp||ttl<=0){
      path=sim.findPath(me.x,me.y,g.x,g.y,me,9000);
      const end=path?.[path.length-1];
      if(!end||(end[0]|0)!==(g.x|0)||(end[1]|0)!==(g.y|0))path=null;
      stamp=id;ttl=.45;
    }
    if(path)path[path.length-1]=[g.x,g.y];
  }
  function distance(){
    if(!path)return '';
    let x=sim.me.x,y=sim.me.y,d=0;
    for(let i=path.length>1?1:0;i<path.length;i++){
      const [a,b]=path[i];d+=Math.hypot(x-a,y-b);x=a;y=b;
    }
    return Math.max(1,Math.ceil(d*.75))+' m';
  }
  function waypoint(){
    if(!path)return null;
    const {x,y}=sim.me;
    // 좁은 문 모서리는 몸 전체가 통과할 때만 앞질러 간다.
    for(let i=Math.min(3,path.length-1);i>=1;i--){
      const [tx,ty]=path[i],dx=tx-x,dy=ty-y,n=Math.ceil(Math.hypot(dx,dy)*12);
      let clear=true;
      for(let j=1;j<=n;j++)if(sim.block(x+dx*j/n,y+dy*j/n)){clear=false;break;}
      if(clear)return path[i];
    }
    if(path.length===1)return path[0];
    if(path.length===2){
      // 벽에 아주 가까운 목적지라면 먼저 그 타일의 열린 중심으로 들어간다.
      const [a,b]=path[1];return [(a|0)+.5,(b|0)+.5];
    }
    if(Math.hypot(path[0][0]-x,path[0][1]-y)>.12)return path[0];
    return path[1];
  }
  // 목적지 중심까지 꺾지 않아도 지금 바라보는 방향으로 조작 거리에 들어서는지 검사한다.
  function straight(g){
    const {x,y}=sim.me,dx=Math.cos(view.yaw),dy=Math.sin(view.yaw);
    const along=(g.x-x)*dx+(g.y-y)*dy;
    if(along<=0||along>12||Math.abs((g.x-x)*dy-(g.y-y)*dx)>g.r+.32)return null;
    const p={x,y};
    for(let i=1,n=Math.ceil(along*20);i<=n;i++){
      // Sim.move와 같은 축 순서로 검사한다. 어깨가 벽을 스쳐도 통로를 따라 전진할 수 있다.
      const a=p.x,b=p.y;
      if(!sim.block(a+dx*along/n,b))p.x+=dx*along/n;
      if(!sim.block(p.x,b+dy*along/n))p.y+=dy*along/n;
      if((p.x-a)*dx+(p.y-b)*dy<.7*along/n){
        const step={mx:dx,my:dy};
        if(!clearShoulder(step,1/30,{x:a,y:b,vx:0,vy:0}))return null;
        const shiftX=a+(step.mx===dx?0:step.mx)*along/n;
        const shiftY=b+(step.my===dy?0:step.my)*along/n;
        if(sim.block(shiftX,shiftY))return null;
        p.x=shiftX;p.y=shiftY;
      }
      if(tale.nearGoal(g,p))return [x+dx*along,y+dy*along];
    }
    return null;
  }
  // 외부 통로는 폭이 넓어 최단 경로가 같은 길이로 여러 개다. 한 칸씩 오락가락하지
  // 않도록 출입문과 난간을 향해, 벽 없이 이어진 구간은 같은 줄을 끝까지 안내한다.
  function cafeTurn(g){
    if(!g.pass||tale.S.id!=='signal')return null;
    const {x,y}=sim.me;
    function clear(a,b){
      const n=Math.ceil(Math.hypot(a-x,b-y)*9);
      for(let i=1;i<=n;i++)if(sim.block(x+(a-x)*i/n,y+(b-y)*i/n))return false;
      return true;
    }
    if(x>g.x+.7&&Math.abs(y-g.y)<.55){
      if(clear(g.x,g.y))return {p:[g.x,g.y]};
      // 선반 모서리 바로 옆이면 난간까지의 직선 대신 같은 복도의 안쪽을 가리킨다.
      const lane=path.filter(q=>q[0]<x&&Math.abs(q[1]-y)<.5);
      if(lane.length>2&&sim.los(x,y,...lane[2]))return {p:lane[2]};
    }
    // 두 번 꺾이는 다리의 진입선은 실제 경로에서 읽는다.
    const east=path.reduce((m,q)=>Math.max(m,q[0]),-Infinity);
    if(east<g.x+2||y>g.y-.8)return null;
    if(y<=11.73&&east-x>1.05&&clear(east,y))return {p:[east,y],turn:east-x};
    if(Math.abs(east-x)<.43&&g.y-y>1.3&&clear(east,g.y))return {p:[east,g.y],turn:g.y-y};
    return null;
  }
  // 직접 이동할 때 현재 칸의 중심을 가리켜서 방금 지나온 쪽으로 돌아가지 않도록 한다.
  // 표시할 방향으로 한 칸만 시험한다. G의 경로와 실제 위치에는 손대지 않는다.
  function canRoundCorner([tx,ty]){
    const {x,y}=sim.me;
    if(Math.abs((tx|0)-(x|0))+Math.abs((ty|0)-(y|0))!==1)return false;
    const a=wrap(Math.atan2(ty-y,tx-x)-view.yaw);
    if(Math.abs(a)>2.56)return false;
    const keyAngle=view.yaw+Math.round(4*a/Math.PI)*Math.PI/4;
    const mx=Math.cos(keyAngle),my=Math.sin(keyAngle);
    let u=x,v=y;
    const steps=Math.ceil((Math.hypot(tx-x,ty-y)+.25)*20);
    for(let i=0;i<steps;i++){
      const step={mx,my};
      clearShoulder(step,1/30,{x:u,y:v,vx:0,vy:0});
      // Sim.move와 같은 축 순서. 벽에 막힌 축으로는 진행하지 않는다.
      const oldX=u,oldY=v;
      if(!sim.block(u+step.mx*.05,v))u+=step.mx*.05;
      if(!sim.block(u,v+step.my*.05))v+=step.my*.05;
      if(Math.hypot(u-oldX,v-oldY)<.003)return false;
      if((u|0)===(tx|0)&&(v|0)===(ty|0)&&Math.hypot(u-tx,v-ty)<.41)return true;
      if((u|0)!==(x|0)&&(u|0)!==(tx|0)||(v|0)!==(y|0)&&(v|0)!==(ty|0))return false;
    }
    return false;
  }
  function direction(p,short){
    if(!p)return '지도를 열어 통로 확인';
    const a=wrap(Math.atan2(p[1]-sim.me.y,p[0]-sim.me.x)-view.yaw);
    if(short){
      if(Math.abs(a)>2.56)return '뒤돌기';
      if(Math.abs(a)>=Math.PI/8&&Math.abs(a)<3*Math.PI/8)return a>0?'오른쪽 대각선':'왼쪽 대각선';
      if(Math.abs(a)>=3*Math.PI/8)return a>0?'오른쪽으로':'왼쪽으로';
      // 몸이 문턱을 넘기 직전에는 바로 다음 복도까지 읽는다. 한 칸짜리 사선은 무시한다.
      for(let i=2;i<Math.min(path.length,7);i++){
        const [x,y]=path[i-1],[nx,ny]=path[i];
        const turn=wrap(Math.atan2(ny-y,nx-x)-view.yaw);
        const straightRun=path[i+1]&&nx-x===path[i+1][0]-nx&&ny-y===path[i+1][1]-ny;
        if(Math.abs(turn)>(straightRun?.58:1.13)&&Math.abs(turn)<2.35){
          const m=Math.max(1,Math.round(.75*Math.hypot(x-sim.me.x,y-sim.me.y)));
          return m+'m 직진 후 '+(turn>0?'오른쪽':'왼쪽');
        }
      }
      return '직진';
    }
    if(Math.abs(a)>2.56)return '뒤로 돌아서기';
    if(Math.abs(a)>.75)return a>0?'오른쪽으로 돌기':'왼쪽으로 돌기';
    return '물빛 고리를 따라 이동';
  }
  function draw(visible){
    const g=tale.goal,h=tale.hud;
    if(!visible||!g||tale.lock||h.talk||!sim){
      el.hidden=true;h.nav=null;cancel();stamp='';return;
    }
    if(target&&target!==g)cancel();
    // 자동 이동이 구조 결정을 대신하지 않도록 처음 지나칠 때만 멈춘다.
    if(target&&g.rescue&&!g.askedAtCart){cancel();g.askedAtCart=true;}
    if(target&&g.firstWindow&&!g.askedAtWindow){
      cancel();g.askedAtWindow=true;
      // 자동 보행 시 카메라가 이미 창을 향하고 있어도 빛을 보낼지 선택하게 한다.
      g.windowYaw=view.yaw;
    }
    const touch=root.classList.contains('is-touch'),four=h.four;
    if(g.act==='dial'){
      el.hidden=true;cancel();
      const d=tale.S.dial,tow=four&&d?.kind==='tow';
      if(d?.kind==='relief'){
        const title=d.locked?'레버가 걸렸다':d.settling?'걸쇠에 내려앉는 중':d.ready?'받침 위로 내려놓기':g.label;
        h.nav={title,reason:d.settling?'물이 옆 관으로 빠진다':d.ready?'받침이 튀어나왔다':d.lifting&&d.value>.35?'물이 두 갈래로 갈라진다':
            !d.lifting&&d.attempts?'다시 띄울 수 있다':g.reason,place:place(g),
          range:d.settling?'물살 약함':d.ready?'받침 나옴':'파란 받침',help:h.quest.text,hold:true,
          liftLabel:d.settling?'고정':d.tapped?'놓기':'띄우기'};
        return;
      }
      if(d?.kind==='witness'){
        h.nav={title:g.label,reason:g.reason,place:place(g),range:d.side===null?'문간':d.side?'도윤':'민서',
          help:d.phase===2&&d.side===0?(touch?'민서 손잡기 누르기':'E로 오른손 잡기'):
            touch?'한 번 눌러 보기 · 다시 눌러 말 걸기':'A 민서 · D 도윤 · E 말 걸기',witness:d};
        return;
      }
      const range=tow?'카트 기울기':d?.kind==='hatch'?'지레':d?.care?'응급처치':'장비 조절';
      const help=d?.physics?h.quest?.text:tow?(touch?'좌우로 끌고 확인해 신호 보내기':'A·D로 조절 · E로 신호'):
        four?(touch?'좌우로 끌고 확인':'A·D / ← → 조절 · E 확정'):
        touch?'좌우로 끌어 맞춘 뒤 조사로 고정':h.quest?.text||'A·D 조절  ·  R 미세 조절  ·  E 고정';
      h.nav={title:g.label,reason:g.reason||range,place:place(g),range,help,hold:!!d?.physics};
      return;
    }
    const here=near(),walking=!!target&&!here,sit=here&&low(g);
    const pass=four&&here&&(g.pass||g.pickBar),rest=four&&here&&g.rhythm?.rest;
    const tug=four&&here&&h.tug;
    const k=!here?'G':sit?'C':pass||rest||(tug&&(!tug.ready||!tug.fit))?'':g.act==='pal'?'R':h.hot?.key||'E';
    if(!here)plan(g);
    const direct=four&&!here&&!walking&&path?straight(g):null;
    let point=here?g.face||[g.x,g.y]:direct||waypoint();
    // 출입문 중앙이 한 걸음 안이면 시선은 열린 복도 쪽으로 보낸다.
    // 자동 이동의 충돌 검사와 별도로, 문 건너편까지 직진하라는 오해를 막는다.
    if(four&&!here&&!direct&&!walking&&point===path?.[1]&&path.length>3){
      const [x,y]=point,[a,b]=path[2],[u,v]=path[3];
      if(Math.hypot(x-sim.me.x,y-sim.me.y)<1.28&&a-x===u-a&&b-y===v-b&&
        sim.los(sim.me.x,sim.me.y,a,b))point=path[2];
    }
    if(four&&!here&&!walking&&!direct&&path?.length>2&&point===path[0]&&canRoundCorner(path[1]))point=path[1];
    const corridor=four&&path&&!here&&!walking&&!direct?cafeTurn(g):null;
    if(corridor)point=corridor.p;
    if(four&&g.untilRow&&!here&&!walking)point=[44.07,17.5];
    const ahead=corridor&&Math.abs(wrap(Math.atan2(point[1]-sim.me.y,point[0]-sim.me.x)-view.yaw))<Math.PI/8;
    let pathHint=here?'':direct?'직진':ahead&&corridor.turn?Math.max(1,Math.round(.75*corridor.turn))+'m 직진 후 오른쪽':direction(point,four);
    let arrow='';
    if(point&&Math.hypot(point[0]-sim.me.x,point[1]-sim.me.y)>.18){
      const a=wrap(Math.atan2(point[1]-sim.me.y,point[0]-sim.me.x)-view.yaw);
      arrow='↑↗→↘↓↙←↖'[(Math.round(4*a/Math.PI)+8)%8];
      // 복도 방향과 실제 시선이 15도만 달라도 문옆 좌석에 어깨가 걸린다.
      // W만으로 도달하지 못할 때에만 마지막 작은 회전을 요청한다.
      if(four&&!here&&!direct&&!walking&&!corridor&&arrow==='↑'&&pathHint==='직진'&&
        Math.abs(a)>.16&&Math.hypot(g.x-sim.me.x,g.y-sim.me.y)>1.7){
        pathHint=a<0?'살짝 왼쪽으로':'살짝 오른쪽으로';
        arrow=a<0?'↖':'↗';
      }
    }
    let action=walking?'자동 이동 멈추기':'목표까지 자동 이동',help=pathHint;
    if(here){
      if(sit){action='앉기';help=touch?'동작 → 앉기 후 조사':'C 앉기 또는 Z 포복 후 E 조사';}
      else if(k==='Space'){
        const delay=Math.ceil(sim.me.scd||0);
        action=delay>0?'부양 대기 · '+delay+'초':'5 cm 부양하기';
        help=touch?'아래 부양 버튼을 눌러 떠오르기':'Space로 5 cm 떠오르기';
      }else if(k==='R'){action='리안에게 부탁';help=touch?'아래 버튼으로 리안에게 부탁하기':'R로 리안에게 도움 요청';}
      else {
        action=g.label;
        help=g.act==='float'?(touch?'떠 있는 동안 아래 버튼 누르기':'떠 있는 동안 E로 기록'):touch?'아래 버튼을 눌러 조사':arrow&&arrow!=='↑'?'E 조사  ·  G 목표 바라보기':'E로 조사';
      }
    }else if(walking)help=touch?'스틱을 움직이면 멈춰요':'WASD로 직접 이동 가능';
    else if(g.low&&!low(g))help=pathHint+'  ·  낮은 자세 유지';
    else if(g.low)help=touch?'도착하면 동작 → 앉기':'도착하면 C로 앉아 조사';
    else if(g.act==='float')help=touch?'도착하면 부양하기':'도착하면 Space로 부양';
    else if(g.act==='pal')help=touch?'도착하면 리안에게 부탁':'도착하면 R로 리안에게 부탁';
    const arrival=four&&here&&typeof g.arrival==='string'?g.arrival:'';
    if(four){
      if(walking)help=touch?'다시 눌러 멈추기':'G로 멈추기';
      else if(!here)help=path?pathHint+(touch?' · 자동 이동 버튼':tale.S.id==='signal'&&g.pass?' · WASD 이동':' · G 자동 이동'):pathHint;
      else if(sit)help=touch?'앉기 누르기':'C로 앉기';
      else if(pass)help='그대로 통과하기';
      else if(rest)help='잠깐 기다리기';
        else if(tug){
          action=tug.action;
          help=tug.help;
        }
      else if(g.rhythm){action='두드리기';help=touch?'아래 버튼으로 두드리기':'E로 두드리기';}
      else if(k==='R'){action='리안에게 부탁하기';help=touch?'지원 누르기':'R 한 번 · 리안에게 부탁';}
      else if(k==='E')help=touch?'사용 누르기':'E 누르기';
      if(here&&g.nearHelp)help=g.nearHelp;
      if(g.other){
        const other=g.other.name==='선반'?'매점 뒤 선반':'창가 주황 고리';
        help=here?(touch?'사용 · '+(g.other.name==='선반'?'선반으로 이동':'창가로 이동'):'E로 선택 · G로 '+other+' 이동'):
          (walking?help:touch?pathHint+' · 자동 이동':pathHint+' · G 이동')+' · 다른 길은 '+other;
      }
      if(arrival&&!sit)action=arrival;
      if(g.switchRoute&&touch&&here)action=g.other.name==='선반'?'선반으로 이동':'창가로 이동';
      if(g.lightCue&&!here&&!walking){
        arrow=g.lightCue.arrow;
        help=g.lightCue.help+(touch?' · 자동 이동 버튼':' · G 자동 이동');
      }
    }
    if(four&&g.rescue){
      action='도윤 곁에 남기';
      help=touch?'아래 버튼으로 돕기 · 계속 걸으면 옆문':walking?'E 도윤 돕기 · 옆문으로 이동 중':'E 도윤 돕기 · G 옆문부터 잡기';
    }
    if(g.firstWindow){
      action=touch?(walking?'자동 이동 멈추기':'청록 문으로'):'첫 창 비추기';
      help=touch?(walking?'비추기 · 청록 문으로 이동 중':'비추기 · 급하면 청록 문으로'):
        walking?'E 첫 창 비추기 · 청록 문으로 이동 중':'E 첫 창 비추기 · G 청록 문으로';
    }
    const inputKey=g.waitFlask?'':g.rescue||g.firstWindow?'E':k;
    const range=here?'도착':g.walkLeft||distance()||'경로 확인';
    h.nav={id:g.id,showLight:!!g.sweep,title:g.rescue?'도윤 곁에 남을까?':arrival||g.label,reason:g.rescue?'도윤이 손잡이를 놓지 못한다':g.reason,
      place:g.rescue?'옆문까지':place(g),range,help,near:here,key:inputKey,walking,arrow,path:here?null:path};
    if(g.firstWindow){
      h.nav.firstWindow=true;
      h.nav.title='리안과 창 너머를 살필까?';
    }
    if(g.switchRoute&&here)h.nav.useLabel=g.other.name==='선반'?'짐 띄우기':'선반 들기';
    el.hidden=!!pass;
    el.disabled=!!(rest||g.waitFlask);
    key.hidden=!inputKey||touch&&g.firstWindow===true;
    if(rest)action=help;
    if(key.textContent!==inputKey)key.textContent=inputKey;
    if(text.textContent!==action)text.textContent=action;
    el.classList.toggle('following',walking);el.classList.toggle('arrived',here);
  }
  // 몸 중심은 문 안을 향하는데 어깨만 걸린 경우에 한해 입력을 살짝 기울인다.
  // 경로나 목표를 따라가지 않는다. 실제 이동과 충돌 처리는 그대로 물리 엔진에 맡긴다.
  function clearShoulder(inp,dt,me=sim.me){
    const horizontal=Math.abs(inp.mx)>Math.abs(inp.my);
    const dir=horizontal?inp.mx:inp.my,side=horizontal?inp.my:inp.mx;
    if(!dir||Math.abs(side)>.2*Math.abs(dir)||Math.abs(horizontal?me.vx:me.vy)>.1)return;
    const along=horizontal?me.x:me.y,across=horizontal?me.y:me.x;
    const sign=Math.sign(dir),next=along+sign*Math.min(.16,4.1*dt);
    if(horizontal?!sim.block(next,across):!sim.block(across,next))return;
    const mid=Math.floor(across)+.5,front=along+sign*.4;
    if(horizontal?sim.block(front,mid):sim.block(mid,front))return;
    const nudge=Math.sign(mid-across)*Math.abs(dir)*.32;
    if(horizontal)inp.my=nudge;else inp.mx=nudge;
    return true;
  }
  function steer(dt,inp,camera,world){
    sim=world;view=camera;ttl-=dt;
    const g=tale.goal;
    if(tale.S?.walkAhead&&eligible()){
      tale.S.walkAhead=false;
      if(!target&&!near()){target=g;ttl=0;}
    }
    if(inp.mx||inp.my){
      if(tale.S)tale.S.walkAhead=false;
      cancel();
      if(tale.hud.four&&eligible())clearShoulder(inp,dt);
      return;
    }
    if(!target||target!==g||!eligible()){cancel();return;}
    const me=sim.me;
    function face(x,y,pitch){
      // 가방과 가로핀은 손잡이를 보며 옆이나 뒤로 움직인다.
      if(tale.S?.pushBag||tale.S?.pullPin){
        inp.ax=me.x+3*Math.cos(view.yaw);inp.ay=me.y+3*Math.sin(view.yaw);
        return;
      }
      const d=Math.hypot(x-me.x,y-me.y);
      if(d>.18)view.yaw+=wrap(Math.atan2(y-me.y,x-me.x)-view.yaw)*(1-Math.exp(-dt*8));
      view.pitch+=(pitch-view.pitch)*(1-Math.exp(-dt*6));
      inp.ax=me.x+3*Math.cos(view.yaw);inp.ay=me.y+3*Math.sin(view.yaw);
    }
    if(near()){
      const x=g.face?.[0]??g.x,y=g.face?.[1]??g.y;
      const h=g.ent?(g.ent.pose==='sit'||g.ent.pose==='crouch'?.91:1.39):g.h??1;
      const eye=me.stance==='sit'?1:me.stance==='crawl'?.46:1.56;
      const pitch=Math.atan2(h-eye,Math.max(1,Math.hypot(x-me.x,y-me.y)*.75));
      face(x,y,Math.max(-.51,Math.min(.18,pitch)));
      if((settle+=dt)>.42)cancel();
      return;
    }
    settle=0;plan(g);
    const p=waypoint();
    if(!p||(stall=Math.hypot(me.vx,me.vy)<.18?stall+dt:0)>1.35){
      cancel();ttl=0;ui.toast('통로가 막혔어','지도를 열어 다른 입구를 확인해 봐.',2.5);return;
    }
    const dx=p[0]-me.x,dy=p[1]-me.y,d=Math.hypot(dx,dy)||1;
    // 첫 창으로 다가갈 때 컵과 숟가락을 시야에 넣되, 다시 G를 누르면 열린 문을 본다.
    if(g.cafeDoors&&!g.askedAtWindow&&!tale.S.flags.cafeSignal&&me.x>51.36&&me.x<53.25&&me.y>11.38&&me.y<13)
      face(53.30,13.74,.02);
    else face(...p,-.15);
    inp.mx=dx/d;inp.my=dy/d;
  }
  return {toggle,draw,steer,cancel,near};
}
