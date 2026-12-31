import { RELAYS } from './relay.js';

// 주파수 한 묶음은 본편의 한 휴지점에만 끼어든다. 응답하지 않아도 본편은 진행된다.
// 구조 도중에는 선택형 교신을 끼워 넣지 않는다. 대피실에 도착한 뒤에만 직접 녹음을 연다.
const breaks=['rest','pump','q7'];
const titles=['벽 너머 소리','자리가 움직인다','문 한가운데','뒤늦게 오는 열','끊어진 선','받았다고 말해 줘','눈에 보인 것','교대할 사람','마지막 수신자'];
export function* afterChapter(id,t) {
  const stop=breaks.indexOf(id);
  if(stop<0)return;
  const {F,choose,say}=t;
  if(stop===0){
    yield* say(null,'밤. 고장 난 무전기에 파일 쉰네 개가 남았다. 죄다 우리 목소리다. 한 번도 해 본 적 없는 말들.');
    yield* say(5,'나 아직 재생 못 했어. 들으면 또 거기 들어갈 것 같아서.');
  }
  if(F.noTape)return;
  const listen=yield* choose('relay-rest-'+id,'다음 교대까지 시간이 조금 남았다.', ['눈을 붙인다','무전기에 남은 다른 목소리를 듣는다','녹음은 꺼 두고 내일 일에 집중한다']);
  if(listen===2)F.noTape=true;
  if(listen!==1)return;
  while(true){
    const remaining=Array.from({length:9},(_,i)=>i).filter(i=>RELAYS.slice(i*6,i*6+6).some(r=>!F.echoes?.includes(r.id)));
    if(!remaining.length)break;
    let page=0,group;
    while(true){
      const batch=remaining.slice(page,page+2);
      const c=yield* choose('relay-library','녹음 묶음 · '+(F.echoes?.length||0)+' / 54',['무전기를 내려놓는다',...batch.map(i=>titles[i]),...(remaining.length>2?['다음 녹음']:[])]);
      if(!c)return;
      if(c===3){page=page+2>=remaining.length?0:page+2;continue;}
      group=batch[c-1];break;
    }
    const count=F.echoes?.length||0;
    yield* recording(group,id,t);
    if((F.echoes?.length||0)===count)return;
  }
}
function* recording(group,id,t){
  const {F,sim,api,art,choose,say,snd,step,mission,dial,hud}=t;
  const G=api.G, records=RELAYS.slice(group*6,group*6+6);
  const done=new Set(F.echoes||[]);
  let battery=2, stayed=false;
  const name=r=>sim.ents[r.who].name;
  const remaining=()=>records.filter(r=>!done.has(r.id));
  while(remaining().length){
    const list=remaining();
    const cmd=yield* choose('relay-'+id,'녹음  '+(group+1)+' / 9   ·   '+titles[group]+'   '+(6-list.length)+'/6',
      ['듣기 중단',...list.slice(0,2).map(r=>name(r)+' · '+r.title),...(list.length>2?['다른 신호 찾기']:[])]);
    if(cmd===0)break;
    if(cmd===3){records.push(...records.splice(0,records.indexOf(list[1])+1));continue;}
    const r=list[cmd-1], skill=G.STONES[r.power];
    stayed=true;
    snd('ok');
    yield* say(name(r),r.call,'잔향');
    const good=(r.index+r.who)%2;
    const answers=good?[r.miss,r.solution]:[r.solution,r.miss];
    if(battery>0)answers.push('능력 빌리기 · '+skill.name+'  ('+battery+'회 남음)');
    answers.push('수신 내용을 다시 듣기');
    let assisted=false, first=true;
    while(true){
      const k=yield* choose('relay-'+r.id+'-answer',r.title+'  /  '+name(r),answers,good,true);
      if(k===answers.length-1){yield* say(name(r),r.call,'다시 듣기');continue;}
      if(k===2){
        const confirm=yield* choose('relay-'+r.id+'-cast',skill.name+'  ·  '+r.alternate,['무전기 주파수 맞추기','다른 방법을 찾는다']);
        if(confirm)continue;
        const goal=(3+(r.index*7+r.who)%15)/20;
        mission('잔향 수신기 · 두 눈금을 포개자',['주파수 맞추기','친구의 응답 확인'],
          ['좌우로 움직이거나 화면을 끌어 봐.','R을 누르면 조금씩 움직여.','수신값을 '+Math.round(goal*100)+' 근처에 맞추고 E.']);
        yield* dial('resonance','주파수 맞추기',goal<.5?.86:.14,goal,.055,v=>{
          const n=Math.round(v*100),g=Math.round(goal*100);
          hud.quest.title=skill.name+'  ·  '+n+' / 목표 '+g;
          art.read('list',{title:'여진석 · '+name(r),rows:[r.title,'기준 신호   '+g,'수신 신호   '+n,Math.abs(v-goal)<=.055?'동조됨 · E':'잔향 강도   '+Math.round(100*(1-Math.abs(v-goal)))+'%'],active:2,hint:'A / D  ·  E'});
        },v=>v<goal?'신호가 약해. 오른쪽으로.':'넘쳤어. 왼쪽으로 조금만.');
        step(0);art.clear();battery--;assisted=true;
        yield* say(null,r.alternate+'.');break;
      }
      if(k===good){if(first)battery=Math.min(3,battery+1);break;}
      first=false;snd('bad');
      yield* say(null,'돌에 잡음이 끼고 조금 전의 말이 반복된다. “'+r.call+'”');
      yield* say(0,'잠깐, 내가 방금 말한 건 취소. 처음부터 한 번 더 보자.');
    }
    yield* say(name(r),r.reply,'수신 확인');
    if(assisted){step(1);hud.quest=null;hud.steps=[];}
    done.add(r.id);F.echoes=[...done];F.echoName=name(r);
    if(!t.auto){
      const old=api.store.get('echoLog',[]);
      api.store.set('echoLog',[...new Set([...old,r.id])]);
    }
    t.U('toast','남겨 둔 답 · '+done.size+'/54',name(r)+'에게 답을 보냈다.',2.2);
    if(!remaining().length)yield* say(null,'마지막 목소리가 잦아들고, 흰 줄 여섯 개가 녹음 창을 끝까지 채웠다.');
  }
  if(stayed && group===8)yield* say(0,'여기 한겨울. '+F.echoName+', 나도 아직 여기 있어.');
}

// 6개는 열차 시뮬레이션 고유의 사건, 나머지는 위치·움직임·시간에 반응한다.
// [상황 이름, 전조 뒤 피해야 하는 조건, 적용할 변화, 주기(초), 첫 경고(초)]
const rules={
  leak2:['저수통 파열','low','water',1.9,2],
  rush1:['방화 셔터 압착','door','stop',2.9,3],
  rush2:['접이 발판 붕괴','rail','rock',2.8,3],
  rush3:['짐수레 역주행','car','west',2.4,2],
  rush4:['가로 쏠림','run','side',1.3,2],
  rush5:['통로 잔상','turn','fog',2.3,3],
  rush6:['검표판 하중 초과','pair','stop',2.7,3],
  force1:['잠금핀 파열','door','burst',2.2,2],
  force2:['환풍기 역회전','out','pull',1.4,2],
  force3:['유리 비바람','out','shard',2.6,3],
  force4:['연결부 뒤틀림','door','pull',1.7,2],
  force5:['화물 낙하','car','rock',3.2,3],
  force6:['선로 경사 반전','rail','flip',1.9,2],
  wet1:['간식칸 불씨','car','fire',3.5,3],
  wet2:['투명 결빙','wet','ice',2.2,2],
  wet3:['선반 침수','car','water',2,2],
  wet4:['누수로 인한 김 서림','wet','fog',2.6,2],
  wet5:['경보장치 동결','door','ice',2.8,2],
  wet6:['배수 역류','low','up',1.5,2],
  volt1:['축적 방전','still','zap',2.4,3],
  volt2:['릴레이 과부하','pair','zap',2.5,3],
  volt3:['금속 파편 비산','rail','shard',2.3,2],
  volt4:['발전기 간섭','out','jam',3,2],
  volt5:['누전 구역 확대','wet','zap',2.2,3],
  volt6:['선로 유도 전류','rail','zap',2.1,3],
  safe1:['머리 위 선반 붕괴','still','rock',2.5,3],
  safe2:['칸막이 파손','car','shard',2.7,3],
  safe4:['들것 통로 정체','pair','drag',2,2],
  safe5:['검은 분진','out','fog',2.5,3],
  safe6:['반사판 탈락','turn','shard',2.3,3],
  light1:['열감지 잠금','still','stop',2.5,3],
  light2:['색 표식 소실','car','fog',2.6,2],
  light3:['커브 섬광','door','fog',2.1,2],
  light4:['중첩 경보음','pair','jam',2.5,2],
  light5:['보급함 과열','box','fire',3.2,3],
  light6:['역광 폭주','run','fog',2.8,2],
  site1:['계단 침수','door','water',2,2],
  site2:['금속 잔열','rail','fire',2.5,3],
  site3:['환기 정지','car','gas',3.2,3],
  site4:['착지 파편','box','shard',2.6,3],
  site5:['후방 기체 침범','edge','gas',2.5,3],
  site6:['인계 지점 빙판','box','ice',2.6,2],
  pack1:['갈림길 표지 파손','edge','fog',2.4,3],
  pack2:['중앙 지반 침하','mid','pull',1.8,2],
  pack3:['삼중 칸막이 압박','mid','burst',2.1,2],
  pack4:['짐칸 그물 파손','box','rock',3.2,3],
  pack5:['검표 장치 오작동','door','jam',2.4,2],
  pack6:['기록통 쇄도','mid','shard',2.6,3]
};
const warnings={low:'배수로에서 올라와',door:'객차 양 끝에서 떨어져',rail:'레일 밖으로',car:'객차 밖으로',run:'속도를 줄여',turn:'터널 중앙을 등져',pair:'서로 네 걸음 이상 벌려',out:'객차 안으로',wet:'젖은 칸에서 벗어나',still:'계속 움직여',box:'상자 주변을 벗어나',edge:'경계에서 여섯 걸음 안으로',mid:'안전 구역 한가운데를 피해'};
const effects={water:'침수',stop:'속박',rock:'낙석',west:'왼쪽 밀림',side:'옆 밀림',fog:'시야 방해',burst:'충격파',pull:'중앙으로 끌림',shard:'파편 피해',flip:'교대 돌풍',fire:'발화',ice:'결빙',up:'횡류',zap:'방전',jam:'능력 지연',drag:'감속',gas:'가연성 기체'};
export function registerIncidents(G){
  for(const [id,[name,condition,effect,,delay]] of Object.entries(rules)){
    G.SITS[id]={name,col:'#f3b860',text:delay+'초 뒤 '+effects[effect]+' · '+warnings[condition]};
  }
}
export function connectIncidents(sim,G,seed){
  const {W,T}=G;
  let bag=[];
  const refill=()=>{
    bag=RELAYS.map(r=>r.id);
    for(let i=bag.length-1;i>0;--i){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const j=seed%(i+1);[bag[j],bag[i]]=[bag[i],bag[j]];
    }
  };
  const live=(e,id)=>e.stone===id && e.act>0;
  function pulse(s,condition,effect){
    const center=(sim.zone.L+sim.zone.R)/2;
    for(const e of sim.ents){
      if(!e.alive)continue;
      const {x,y}=e, i=(y|0)*W+(x|0),speed=Math.hypot(e.vx,e.vy);
      const ground=!sim.floating(e),d=x-center;
      const test={
        low:()=>ground&&(sim.t[i]===T.CANAL||sim.isWet(i)), door:()=>sim.cars.some(c=>Math.min(Math.abs(x-c.x0),Math.abs(x-c.x1))<2&&y>=c.y0-1&&y<=c.y1+1),
        rail:()=>ground&&sim.t[i]===T.RAIL, car:()=>sim.inCar(x,y), out:()=>!sim.inCar(x,y),
        run:()=>speed>3, still:()=>speed<.8, turn:()=>Math.cos(e.dir)*d<0,
        pair:()=>sim.ents.some(p=>p!==e&&p.alive&&Math.hypot(x-p.x,y-p.y)<4),
        wet:()=>ground&&sim.isWet(i), box:()=>sim.boxes.some(b=>Math.hypot(x-b.x,y-b.y)<4),
        edge:()=>Math.min(x-sim.zone.L,sim.zone.R-x)<Math.min(6,(sim.zone.R-sim.zone.L)*.22),
        mid:()=>Math.abs(d)<Math.min(8,(sim.zone.R-sim.zone.L)*.2)
      };
      if(!test[condition]())continue;
      switch(effect){
        case 'water':sim.splash(x,y,2.8,j=>sim.wet[j]=Math.max(14,sim.wet[j]));e.slow=Math.max(e.slow,.65);break;
        case 'stop':if(ground&&!live(e,'anchor'))e.root=Math.max(e.root,.65);break;
        case 'rock':sim.rocks.push({x,y,fall:1.4,stone:false});break;
        case 'west':sim.push(e,-1,0,9);break;
        case 'side':sim.push(e,-e.vy,e.vx,7);break;
        case 'flip':sim.push(e,s.beat%2?-1:1,0,10);break;
        case 'up':sim.push(e,0,y<15?1:-1,10);break;
        case 'pull':sim.push(e,-d,15-y,8);break;
        case 'fog':if(!live(e,'scan')&&!live(e,'echo'))e.blind=Math.max(e.blind,1.1);break;
        case 'burst':sim.push(e,d,y-15,7);sim.hurt(e,5,null,'rock');break;
        case 'shard':if(!live(e,'repel')&&!live(e,'mag'))sim.hurt(e,7,null,'rock');break;
        case 'fire':if(!sim.isWet(i))sim.ignite(i,null,2.8);break;
        case 'ice':sim.splash(x,y,2.2,j=>{if(sim.salt[j]<=0&&sim.fire[j]<=0)sim.ice[j]=6;});break;
        case 'zap':if(!live(e,'ground')&&ground)sim.conduct(x,y,4,7,null);break;
        case 'jam':e.scd=Math.max(e.scd,1.8);break;
        case 'drag':if(!live(e,'sticky'))e.slow=Math.max(e.slow,1.3);break;
        case 'gas':sim.splash(x,y,1.5,j=>sim.gas[j]=Math.max(.7,sim.gas[j]));break;
      }
      sim.sfx(effects[effect],x,y,'#ffb557',1);
    }
  }
  // 기존 sitStep에 남은 낙석 처리를 맡기므로, 여기서는 s.t를 다시 증가시키지 않는다.
  sim.advanceIncident=dt=>{
    if(sim.over)return true;
    if(!sim.sit&&sim.sitT<=dt){
      if(!bag.length)refill();
      const id=bag.pop();sim.startSit(id);
      if(rules[id])Object.assign(sim.sit,{next:rules[id][4],beat:0,dur:9.5});
    }
    const s=sim.sit,r=s&&rules[s.id];
    if(r&&s.t+dt>=s.next){s.next+=r[3];s.beat++;pulse(s,r[1],r[2]);}
    return false;
  };
}
