// 1부 카페칸. 카운터와 객차 바닥은 원래 지형을 쓰고 밀려온 짐과 선반만 추가한다.
import { G, clamp } from './const.js';
import { waterDepth } from './flood.js';
import { createCounterArt } from './counterArt.js';

const stool=[50.66,18.36],post=[58.36,15.42];
const lerp=(a,b,k)=>a+(b-a)*k;
const blend=k=>k*k*(3-2*k);
const dist=(e,x,z)=>Math.hypot(e.x-x,e.y-z);

// 처음 민서를 찾아갈 때에는 짐이 창가에 쌓여 있고 선반은 천장에 붙어 있다.
export function prepareCafe({S,engine,sim}){
  if(S.counterScene)return;
  const props=createCounterArt(engine,sim);
  props.update({t:0,fall:0,shelf:0,cargo:0,hand:false,route:''});
  S.counterScene={waiting:true,props,update(){},dispose:()=>props.dispose()};
}
// 매점을 떠나도 짐의 위치가 바뀌지 않는다. 충돌과 약도는 유지하고 멀어지면 모델만 해제한다.
export function keepCafe({S,F,sim,engine,me}){
  if(!F.counterRoute||S.counterScene)return;
  const front=F.counterRoute==='front',tiles=new Map();
  for(let x=55;x<=56;x++)for(let z=front?18:16;z<=18;z++){
    const i=x+z*G.W;
    tiles.set(i,sim.t[i]);sim.t[i]=G.T.RUBBLE;
  }
  sim.counterGate=front?'window':'bags';
  const fixed={fall:1,shelf:0,cargo:front?1:0,route:F.counterRoute,hand:false,t:0};
  let props;
  S.counterScene={
    update(dt){
      if(S.ending||me.x>69.6){
        props?.dispose();props=null;return;
      }
      if(!props&&me.x<68)props=createCounterArt(engine,sim);
      if(!props)return;
      fixed.t+=dt;props.update(fixed);
      if(me.y>14&&me.y<15&&me.x>53.69&&me.x<57.33&&me.stance==='stand'){
        me.stance='sit';me.slow=Math.max(me.slow,.12);me.jumpH=0;
      }
    },
    dispose(){
      props?.dispose();props=null;
      for(const [i,v] of tiles)sim.t[i]=v;
      delete sim.counterGate;
    }
  };
}
export function* crossCafe(t,{flood,markSafe,resumeAt,stop,focus,reach,palm}){
  const {sim,me,pal,S,F,view,engine,art,put,shift,npc,snd,U,ev,api,say,animate,record}=t;
  const min=sim.ents[13],w='카페칸에 물이 차기 전에';
  const memo=S.safePoint?.kind==='counter'?S.safePoint:F.counterResume;
  let phase=memo?.phase||'start';
  // 이미 혼자 건너간 옛 저장에서는 건너편의 손잡이와 복귀 경로를 그대로 쓴다.
  const paired=!memo||phase==='start'||!!memo.paired;
  const rear=paired?[53.49,14.54,1.5]:[59.33,14.54,1.16];
  const front=paired?[54.34,16.64,.88]:[57.56,16.57,.78];
  let lost=!!memo?.lost;
  const q={phase,t:0,fall:memo?1:0,shelf:0,cargo:0,route:memo?.route||'',hand:false};
  const props=S.counterScene?.waiting?S.counterScene.props:createCounterArt(engine,sim),tiles=new Map();
  S.counter=q;S.framed=false;S.power=.48;
  const mark=(x,z,solid)=>{
    const i=x+z*G.W;
    if(!tiles.has(i))tiles.set(i,sim.t[i]);
    sim.t[i]=solid?G.T.RUBBLE:tiles.get(i);
  };
  function resetTiles(){
    for(const [i,v] of tiles)sim.t[i]=v;
    delete sim.counterGate;
  }
  function block(){
    const shut=paired?q.shelf<.98:phase==='start';
    mark(54,14,shut);
    for(let x=55;x<=56;x++)for(let z=16;z<=18;z++)mark(x,z,q.cargo<1||z===18);
    // 지도는 열린 통로가 달라지는 순간에 다시 그린다.
    sim.counterGate=q.cargo===1?(shut?'windowOnly':'window'):shut?'shelf':'bags';
  }
  function sceneHands(){
    if(q.shelf>0)pal.counterHand={x:57.98,y:1.27+.70*q.shelf,z:15.02,weight:Math.min(1,q.shelf*4)};
    else if(q.cargo>0&&q.cargo<.99)pal.counterHand={x:58.11,y:1.26+.24*q.cargo,z:15.86,weight:1};
    else pal.counterHand=null;
    if(pal.counterHand)pal.counterHand.y-=.018;
  }
  S.counterScene={
    update(dt){
      q.t+=dt;
      // 처치 발판의 윗면은 객차 바닥에서 0.443 월드 단위다. 대화 중에는 재촉하지 않는다.
      if(!q.wet&&phase!=='walk'&&min.grip==='sleeve'&&S.flood?.active&&!S.lock&&
        S.flood.remaining>4&&waterDepth(S.flood.visibleLevel??S.flood.level)>=.443*.75){
        q.wet=true;snd('splash');
        U('toast','차민서','앉아 있는 데까지 물이 올라와. 겨울아, 내 목소리 들려?',2.7);
      }
      // 1인칭과 전신 모두 선반 아래에서 일어서지 않는다.
      if(q.fall===1&&q.shelf<.98&&me.y<15&&me.y>14&&me.x>53.69&&me.x<57.33){
        if(me.stance==='stand'){me.stance='sit';me.slow=Math.max(me.slow,.12);}
        me.jumpH=0;
      }
      if(S.lock&&q.hand&&phase==='choose')giveHandle(1);
      sceneHands();props.update(q);
    },
    dispose(){
      t.hud.rescueShot=null;
      resetTiles();props.dispose();
      min.bagHand=pal.counterHand=null;delete min.counterSpeed;
      S.counter=null;
    }
  };
  function save(where,place){
    phase=q.phase=where;
    markSafe('counter');
    Object.assign(S.safePoint,{phase,place,route:q.route,paired,lost});
    // 위치와 선택, 도달 당시의 물높이는 새로고침 후에도 같다.
    F.counterResume={...S.safePoint};record('counter',true);
  }
  function arrive(x,z,yaw){
    shift(me,x,z,yaw);view.yaw=yaw;view.pitch=-.12;
  }
  function waitAtStep(){
    put(13,...stool,'sit',-.46);
    min.grip='sleeve';min.lookId=0;min.mood='fear';
  }
  function holdAtPost(){
    put(1,...post,null,q.route==='front'?2.45:-2.6);
    pal.lookId=-1;pal.mood='fear';
    npc(1,{aim:{x:57.65,y:q.route==='front'?16.2:14.64}});
  }
  // 민서가 말을 건넬 때도, 등을 돌려 가방을 내밀 때도 두 사람을 옆에서 본다.
  // 카운터와 벽을 피하고 겨울이 민서를 가리지 않는 쪽을 고른다.
  function pairShot(sitting=false){
    const a=Math.atan2(me.y-min.y,me.x-min.x);
    const x=lerp(min.x,me.x,.41),z=lerp(min.y,me.y,.41);
    for(const d of [1.28,-1.28,1.65,-1.65,.99,-.99]){
      const b=a+d;
      for(const r of [1.95,1.57,1.22]){
        const u=x+r*Math.cos(b),v=z+r*Math.sin(b);
        if(sim.block(u,v,.19)||!sim.los(min.x,min.y,u,v)||!sim.los(me.x,me.y,u,v))continue;
        if(u>53.92&&u<57.4&&v<15.4)continue;
        t.hud.rescueShot={eye:[u,2.42,v],target:[x,sitting?2.00:2.15,z]};return;
      }
    }
  }
  art.set('aidStep',...stool);
  art.satchel?.({back:true});
  waitAtStep();
  if(!memo&&dist(me,...stool)<.72){
    const a=Math.atan2(me.y-stool[1],me.x-stool[0]);
    shift(me,stool[0]+.72*Math.cos(a),stool[1]+.72*Math.sin(a),view.yaw);
  }
  if(memo){
    S.safePoint={...memo};resumeAt('counter',.45,w);
    if(paired&&phase!=='start'){
      const ahead=phase==='walk',isRear=q.route==='rear';
      if(phase==='choose')arrive(51.46,17.51,-1.02);
      else if(isRear)arrive(ahead?55.54:53.47,14.54,0);
      else arrive(ahead?55.54:54.34,ahead?16.65:17.68,ahead?0:-.63);
      put(13,me.x-.94*Math.cos(view.yaw),me.y-.94*Math.sin(view.yaw),null,view.yaw);
      min.grip=null;giveHandle(1);
    }else if(paired)arrive(51.04,17.66,2.07);
    else if(phase==='choose')arrive(58.53,14.52,Math.PI*.44);
    else if(phase==='back')arrive(q.route==='front'?57.6:59.33,q.route==='front'?17.65:14.55,Math.PI);
    else arrive(51.47,17.5,phase==='walk'?0:-.66);
    if(phase==='back'||phase==='walk'){
      q.cargo=+(q.route==='front');q.shelf=+(q.route==='rear');
    }
    holdAtPost();block();
  }else{
    flood(Math.max(.25,F.level||0),.45,65,w);
    const [a,b]=[pal.x,pal.y];
    pal.pose=null;pal.grip=null;
    npc(1);S.power=.54;
    // 리안이 먼저 살피러 가는 모습을 보여 준다. 민서는 아직 방금 앉힌 발판에 있다.
    yield* focus(58.44,16.38,-.07,.38);
    U('toast','홍리안','5호차 끝 사다리로 가자! 내가 먼저 길 볼게.',2.88);
    yield* animate(2.25,v=>{
      const k=blend(v);
      shift(pal,lerp(a,post[0],k),lerp(b,post[1],k)-.64*Math.sin(Math.PI*k),-.38);
      pal.walk+=S.dt*2.6;pal.vx=2.6;
    });
    holdAtPost();
    api.shake?.(.29);snd('rumble');
    yield* animate(.85,v=>{q.fall=blend(v);});
    snd('clunk');block();
    pairShot(true);S.framed=!!t.hud.rescueShot;
    const face=view.yaw;
    if(S.framed)me.dir=view.yaw=Math.atan2(min.y-me.y,min.x-me.x);
    yield* say(13,F.yellowStraw?'아까 같이 간댔잖아. 이번엔 같이 가 줘.':'겨울아… 나 또 두고 갈 거야?','fear');
    if(S.framed)me.dir=view.yaw=face;
    t.hud.rescueShot=null;S.framed=false;
    yield* focus(min.x,min.y,-.24,.32);
    save('start','매점 발판');
  }
  if(phase==='start'){
    yield* reach(13,'민서에게 가방 고리 내밀기',
      ['방금 받은 가방의 노란 고리를 민서 오른손에 대 줘.'],
      {r:1.12,place:'매점 발판',reason:F.yellowStraw?'겨울 “이번엔 같이 가. 잡아.”':'겨울 “같이 가자.”'});
    yield* standUp();
    S.framed=true;
    yield* say(13,'잡았어. 천천히 걸어 줘. 뛰면 놓쳐.');
    t.hud.rescueShot=null;S.framed=false;
    save('choose','매점 발판');
  }
  // 길을 고르는 동안에도 고리를 잡은 채 같은 모퉁이를 돈다.
  let line=[[me.x,me.y]],dash=0,stuck=0;

  if(phase==='choose'){
    let chosen='rear';
    yield* accompany(rear,'선반 받치기 또는 창가 짐 옮기기',
      [paired?'매점 왼쪽 끝을 돌아 선반에 붙거나, 오른쪽 창가 짐의 주황 고리 앞으로 가.':'선반 끝까지 나와. 왼쪽에 손잡이, 오른쪽 창가에 주황색 고리가 있어.','선반을 받치면 매점 뒤로, 짐을 옮기면 창가로 민서가 지나갈 수 있어.'],
      {r:.8,place:'선반 손잡이',reason:'민서와 5호차 끝 사다리까지 가자',
        tick(g){
          // 선반에 닿아도 결정 전에는 창가 길과 왕복할 수 있다. 모서리에서 좌우로 흔들리지 않게 한다.
          const far=g.walkChoice?g.walkChoice==='창가 짐':paired?me.x>52.47&&me.y>=15.62:dist(me,...front)<dist(me,...rear);
          showRoute(g,far);
        }});
    function showRoute(g,far){
      chosen=far?'front':'rear';
      const [x,y,h]=far?front:rear,[ox,oy]=far?rear:front;
      Object.assign(g,{x,y,h,arrival:far?'창가 짐 띄우기':'리안과 선반 받치기',
        place:far?'창가 짐':'선반 손잡이',face:far?[paired?54.92:56.94,16.69]:[paired?54.27:58.17,14.91],
        atHint:far?'이 짐을 띄우면 창가 길이 열려. 선반으로 가려면 짐을 돌아 나가야 해.':
          paired?'리안과 이 끝을 받쳐. 창가로 가려면 뒤로 물러나 매점 모서리를 돌아야 해.':'여길 들거나 반대쪽 창가에서 짐을 띄워.',
        other:{x:ox,y:oy,name:far?'선반':'창가 짐'},
        switchRoute(){g.walkChoice=far?'선반 손잡이':'창가 짐';showRoute(g,!far);}});
    }
    q.route=chosen;holdAtPost();
    if(chosen==='rear'){
      snd('creak');sim.gesture(pal,'reach');
      yield* focus(paired?54.44:58.1,paired?14.54:15.08,-.16);
      yield* animate(1.12,v=>{q.shelf=blend(v);palm(.28);});
      snd('clunk');block();
      U('toast','홍리안',paired?'내가 끝까지 들고 있을게. 둘 다 천천히 와!':'내가 이쪽에서 들고 있을게. 민서 데려와!',2.1);
    }else{
      for(;;){
        snd('whoosh');sim.gesture(pal,'reach');
        yield* focus(paired?54.93:56.68,16.76,-.26);
        yield* animate(.54,v=>{q.cargo=.12*v;palm(.24);});
        const cues={
          push:['리안이 끈을 당긴다. 손은 짐 가까이에 두자','짐 옆에 붙어서 창가로 한 걸음 더 움직여 봐.'],
          side:['창을 따라 짐 옆 표시로','창가까지 왔어. 창문을 따라 옆으로 움직여서 짐 옆 물빛 고리에 서 봐.'],
          back:['창문에서 반걸음 물러나기','짐 옆 표시를 지나쳤어. 창에서 반걸음만 떨어져 봐.']
        };
        let last='push';
        const moved=yield* accompany([paired?54.34:57.57,17.85,.78],'짐을 창가 표시까지 옮기기',
          [cues.push[1]],
          {pass:true,r:.35,place:'창가',reason:cues.push[0],
            tick(g,dt){
              const cue=me.y>g.y+.22?'back':me.y>=g.y-.27&&Math.abs(me.x-g.x)>.22?'side':'push';
              if(last!==cue){
                last=cue;g.reason=cues[cue][0];t.hints(cues[cue][1]);
              }
              palm(.24);
              q.cargo=.12+.86*clamp((me.y-16.57)/1.23,0,1);
              return (paired?me.x>53.38:me.x<58.63)&&me.y>15.45;
            }});
        if(moved)break;
        q.cargo=0;snd('clunk');
        yield* accompany(front,'짐 옆으로 돌아와 다시 띄우기',['손이 너무 멀어졌어. 창가 짐에 다시 붙어.'],
          {r:.73,reason:'리안이 반대쪽 끈을 잡아 줬다'});
      }
      yield* animate(.32,v=>{q.cargo=lerp(q.cargo,1,v);});
      snd('clunk');block();
      U('toast','홍리안',paired?'앞이 트였어! 가방 바퀴 조심해.':'앞쪽 길 열렸어! 민서가 있는 데까지 보여.',2);
    }
    save('back','열어 둔 통로');
  }
  const through=q.route==='rear';
  const end=through?[59.64,15.86,.93]:[59.64,17.22,.93];
  function giveHandle(strength){
    // 가방은 겨울의 등에 있다. 민서의 오른손만 노란 고리와 같은 좌표를 쓴다.
    // 고리를 쥔 동안 시선은 자유롭게 두되, 등은 민서에게 내준다.
    if(paired&&phase!=='start'){
      const back=Math.atan2(me.y-min.y,me.x-min.x);
      me.dir=back+.45*Math.sin(view.yaw-back);
    }
    const step=Math.min(1,Math.hypot(me.vx,me.vy)/2);
    const x=me.x-.38*Math.cos(me.dir),z=me.y-.38*Math.sin(me.dir);
    const y=(me.stance==='crawl'?.69:me.stance==='sit'?1.28:1.68)+.026*step*Math.sin(me.walk*6)-.018;
    const near=dist(min,x,z);
    const weight=strength*clamp((1.12-near)/.31,0,1);
    min.bagHand=weight>0?{x,y,z,weight}:null;
    q.hand=weight>.1;
  }
  if(!paired&&phase==='back'){
    yield* reach(13,'민서에게 다시 돌아가기',
      [through?'리안이 든 선반 밑으로 되돌아가.':'짐을 치운 앞 통로로 바로 돌아가.','민서는 아까 앉았던 발판에 있어.'],
      {r:1.12,place:'매점 발판',reason:'등에 멘 가방의 노란 고리를 민서의 오른손에 대 주자',arrival:'민서에게 가방 고리 내밀기'});
    save('walk','매점 발판');
  }
  function* standUp(){
    min.grip=null;min.pose=null;min.lookId=0;
    pal.mood='fear';
    const toShelf=paired||q.route==='rear';
    const gx=toShelf?52.48:55.68,gz=toShelf?14.69:16.76;
    yield* focus(gx,gz,-.15,.45);
    // 문턱 구석에서 고리를 내밀면 등이 벽을 향한다. 그때만 민서 옆으로 돌아 통로를 향한다.
    if(sim.block(me.x-.97*Math.cos(view.yaw),me.y-.97*Math.sin(view.yaw))){
      const x=min.x,z=min.y,a=Math.atan2(me.y-z,me.x-x),b=Math.atan2(gz-z,gx-x);
      const r=dist(me,x,z),turn=Math.atan2(Math.sin(b-a),Math.cos(b-a));
      const point=(d,u)=>{
        const theta=a+d*Math.min(1,u*1.5);
        const rad=lerp(r,.61,Math.min(1,u*4))+.36*blend(Math.max(0,3*u-2));
        return [x+rad*Math.cos(theta),z+rad*Math.sin(theta)];
      };
      for(const d of [turn,turn-Math.sign(turn)*Math.PI*2]){
        if(Array.from({length:36},(_,i)=>point(d,(i+1)/36)).some(p=>sim.block(...p)))continue;
        yield* animate(.36+.23*Math.abs(d),v=>{
          const [px,pz]=point(d,blend(v));
          me.walk+=dist(me,px,pz);view.yaw=Math.atan2(gz-pz,gx-px);
          shift(me,px,pz,view.yaw);
        });
        break;
      }
    }
    // 발판에 앉았다가 일어나며 겨울의 등이 향한 쪽에 선다.
    const mx=min.x,mz=min.y,d=Math.atan2(me.y-mz,me.x-mx);
    const tx=me.x-.97*Math.cos(view.yaw),tz=me.y-.97*Math.sin(view.yaw);
    pairShot();
    yield* animate(.73,v=>{
      const k=blend(v);
      const x=lerp(mx,tx,k),z=lerp(mz,tz,k);
      if(!sim.block(x,z))shift(min,x,z,d);
      giveHandle(k);
    });
  }
  if(!paired&&phase==='walk'){
    yield* standUp();
    if(!memo||memo.phase!=='walk'){
      S.framed=true;
      yield* say(13,q.wet?'와 줬구나. 고리 잡았어. 뛰지 말고 같이 가.':'오른손으로 잡았어. 천천히 걸어 줘. 뛰면 놓쳐.');
      S.framed=false;
    }
    t.hud.rescueShot=null;
  }
  function* accompany(where,label,tips,options){
    if(!paired&&phase==='choose')return yield* reach(where,label,tips,options);
    for(;;){
      let dropped=false;
      const reached=yield* reach(where,label,tips,{...options,tick(g,dt){
        if(!followBag(dt)){dropped=true;return false;}
        return options.tick?.(g,dt);
      }});
      if(!dropped){min.counterSpeed=0;return reached;}
      if(phase==='choose'&&q.cargo)q.cargo=0;
      min.bagHand=null;q.hand=false;lost=true;
      snd('cloth');U('toast','차민서',me.sprint?'겨울아, 뛰지 마! 고리 놓쳤어!':'잠깐, 놓쳤어! 나 여기 있어!',2.3);
      min.counterSpeed=0;
      yield* reach(13,'멈춰 선 민서에게 돌아가기',
        ['민서가 놓친 자리로 돌아가.','등에 멘 가방 고리를 다시 잡게 해 줘.'],
        {r:1.17,place:'민서',reason:'민서가 혼자 남았다',arrival:'민서에게 다시 고리 건네기'});
      snd('cloth');
      pairShot();
      const target=phase==='choose'?(q.route==='front'?front:where):q.route==='rear'&&me.x<57.8?[58.48,14.52]:end;
      yield* focus(target[0],target[1],-.13,.34);
      // 고리가 손끝보다 멀면 민서가 남은 반 걸음을 다가온다. 고리는 겨울의 등에 그대로 있다.
      const ax=min.x,az=min.y,dx=me.x-.38*Math.cos(view.yaw)-ax,dz=me.y-.38*Math.sin(view.yaw)-az;
      const span=Math.hypot(dx,dz),closer=Math.min(.25,Math.max(0,span-.528))/(span||1);
      yield* animate(.48,v=>{
        const k=blend(Math.min(1,v*1.4)),x=min.x,z=min.y;
        sim.shift(min,ax+k*closer*dx-x,az+k*closer*dz-z);
        const step=dist(min,x,z);
        min.walk+=step;min.counterSpeed=step/Math.max(.001,S.dt);
        min.dir=Math.atan2(me.y-min.y,me.x-min.x);
        giveHandle(blend(Math.min(1,v*1.3)));
      });
      min.counterSpeed=0;
      t.hud.rescueShot=null;
      if(q.hand)U('toast','차민서','다시 잡았어. 같이 걸어.',1.85);
      line=[[me.x,me.y]];dash=stuck=0;
      if(phase==='choose'&&q.route==='front'&&options.pass)return false;
    }
  }
  function followBag(dt){
    const prev=line[line.length-1];
    if(dist(me,...prev)>.075)line.push([me.x,me.y]);
    const gap=dist(min,me.x,me.y);
    dash=me.sprint?dash+dt:Math.max(0,dash-2*dt);
    if(gap>2.42||(dash>.31&&gap>1.27))return false;
    // 짐 앞에서 서성인 발자국은 되짚지 않는다. 민서 몸이 통과할 수 있는
    // 가장 최근 위치로 잇되, 선반을 끼고 돌 때는 모퉁이 자국을 남긴다.
    for(let i=line.length-1;i>0;i--){
      const [x,z]=line[i],n=Math.ceil(dist(min,x,z)/.07);
      let open=true;
      for(let j=1;j<=n;j++){
        if(sim.block(lerp(min.x,x,j/n),lerp(min.y,z,j/n))){open=false;break;}
      }
      if(open){line.splice(0,i);break;}
    }
    while(line.length>1&&dist(min,...line[0])<.17)line.shift();
    const [tx,tz]=line[0];
    const len=dist(min,tx,tz)||1;
    const amount=Math.min(len,dt*(me.sprint?1.44:3.61),Math.max(0,gap-.88));
    const oldX=min.x,oldZ=min.y;
    if(amount>0)sim.shift(min,(tx-min.x)*amount/len,(tz-min.y)*amount/len);
    const moved=dist(min,oldX,oldZ);
    min.counterSpeed=moved/Math.max(.001,dt);
    if(moved>.001)min.walk+=moved;
    min.dir=Math.atan2(me.y-min.y,me.x-min.x);
    giveHandle(1);
    if(gap>.8)min.lookId=0;
    stuck=gap>1.24&&moved<.002?stuck+dt:0;
    return stuck<=.52;
  }
  // 옛 저장에서는 혼자 건넌 뒤 발판에서 고리를 건넨다.
  if(!paired)line=[[me.x,me.y]];
  let nearExit=false;
  const tips=[through?'리안이 든 선반 아래로 걸어가.':'짐을 치운 앞 통로를 따라 걸어가.',
    '민서와 보폭을 맞추며 매점 끝까지 가. 저 앞 5호차 유리문이 보여야 해.'];
  yield* accompany(end,through?'민서와 매점 뒤로 건너기':'민서와 창가 앞 통로 건너기',
    tips,
    {pass:true,r:.49,accept:()=>false,place:through?'매점 뒤':'매점 앞',reason:'뛰지 말고 민서와 함께 걷자',
      tick(g){
        if(paired&&phase==='back'&&min.x>=54.36)save('walk',through?'매점 뒤':'매점 앞');
        // 민서가 모퉁이를 다 돌아야 리안이 손을 놓는다.
        const clear=min.x>=58.06;
        const next=me.x>=57.65;
        if(nearExit!==next){
          nearExit=next;
          if(next)t.hints('매점 끝이야. 5호차 유리문이 보이는 가운데 통로로 조금만 더 걸어가.');
          else t.hints(...tips);
        }
        // 양쪽 통로가 만나는 길목이다. 민서까지 모퉁이를 돌면 작은 원으로 되돌아갈 필요가 없다.
        if(clear&&me.x>=59.1&&me.y>=15.12&&me.y<=17.77){
          g.x=me.x;g.y=me.y;
        }
        g.pass=clear||dist(me,...end)>.49;
      }});
  stop();S.safePoint=null;delete F.counterResume;F.counterRoute=q.route;
  min.bagHand=null;min.counterSpeed=0;q.hand=false;min.mood='sorrow';
  F.rejoined=lost;
  snd('cloth');ev('crossed',{route:q.route,lost});
  if(through){
    const from=q.shelf;
    yield* animate(.6,v=>{q.shelf=from*(1-blend(v));});
    snd('clunk');
  }
  yield* say(13,lost?'돌아와 줘서 고마워. 나도 저 문까지 같이 갈게.':'겨울아, 나도 다 건넜어. …이제 저 문이야.');
  S.counterScene.dispose();S.counterScene=null;keepCafe(t);
  // 셋이 가운데 통로에 모인다. 옆문 벽이 아닌 실제 출입구 중앙을 보고 다음 조작을 시작한다.
  const x=me.x,z=me.y,yaw=view.yaw,pitch=view.pitch;
  const turn=Math.atan2(Math.sin(-yaw),Math.cos(-yaw));
  yield* animate(.61,v=>{
    const k=blend(v);
    view.yaw=yaw+turn*k;view.pitch=lerp(pitch,-.07,k);
    shift(me,lerp(x,59.33,k),lerp(z,16.48,k),view.yaw);
  });
}
