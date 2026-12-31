// 기본 본편. 저장점은 낙오자를 발견한 자리와 실제로 도착한 자리 사이에만 둔다.
import { crash } from './story_book.js';
import { createFrost, createCollapse } from './frost.js';
import { G } from './const.js';

export const fourChapters={
  intro: ['터널에 들어가기 전',39.52,17.5,0],
  signal:['세 번의 노크',39.52,17.5,0],
  care:  ['짐 아래의 손',51.63,16.31,Math.PI],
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
export function fourStage({S,F,sim,put,follow},id){
  S.four=true;S.power=id==='intro'?1:.49;
  const car=sim.cars[4];
  for(let z=1;z<G.H-1;z++){
    const tile=z*G.W+car.x0;
    if((z<car.y0||z>car.y1)&&!G.SOLID[sim.t[tile]])sim.t[tile]=G.T.RUBBLE;
  }
  setGate(sim,S,!['run','last'].includes(id));
  for(const e of sim.ents){
    e.grip=null;e.gripLift=0;e.inactive=!cast.includes(e.id); e.alive=!e.inactive;
    if(e.inactive){e.hp=0;e.down=true;}
  }
  put(1,40.9,17.45,'crouch',Math.PI);
  put(13,50.47,16.35,'crouch',.12);
  put(22,65.42,14.32,null,2.3);
  if(id==='care')put(1,52.5,16.9,null,Math.PI);
  if(['door','run','last'].includes(id)){
    const gate=id==='run',far=id==='last';
    put(1,far?74.5:gate?61.84:52.38,far?18.62:gate?15.78:17.68);follow();
    put(13,far?73.5:gate?61.45:50.66,far?17.44:gate?16.65:18.36);
    F.aidStage=3;
    if(far)put(22,67.38,14.68,'crouch',Math.PI);
  }
  for(const i of cast.slice(1))sim.ents[i].mood='fear';
}

// 물은 자유 조작 구간에만 차오른다. 메뉴, 대화, 컷, 처치 중에는 읽는 시간에 벌점을 주지 않는다.
export function flowWater(S,dt,api,snd,U){
  const w=S.flood;
  if(!w)return false;
  if(w.lost){
    w.lost+=dt;
    return w.lost>1.03;
  }
  w.active=!!(w.running&&S.goal&&!S.lock&&!S.dial&&!S.used);
  if(!w.active)return false;
  const prev=w.remaining;
  w.remaining=Math.max(0,prev-dt);
  w.level=w.start+(w.end-w.start)*(1-w.remaining/w.duration);
  if(prev>8&&w.remaining<=8){api.shake?.(.29);snd('rumble');}
  if(w.remaining>0)return false;
  w.active=false;w.lost=.001;S.lock=true;S.goal=null;
  snd('rumble');api.shake?.(.43);U('fade',1,.83);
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
  function flood(start,end,seconds,warning){
    const duration=seconds+Math.min(3,F.failedAt===S.id?F.failures||0:0)*10;
    S.flood={start,end,level:start,remaining:duration,duration,warning,active:false,running:seconds>0};
  }
  function stop(){
    const w=S.flood;
    if(w){w.running=w.active=false;F.level=w.level;}
  }
  function* knock(source){
    // 음소거 상태에서도 같은 박자와 어느 쪽에서 온 응답인지 보인다.
    const prior=S.lock;
    S.lock=true;
    let beat=0;
    for(const gap of [.19,.52,.62]){
      hud.knock={source,beat:++beat};
      snd('knock');yield* wait(gap);
    }
    hud.knock=null;S.lock=prior;
  }
  function* reach(where,label,tips,opts={}){
    mission(label,[label],tips);
    yield* visit(where,label,{...opts,tips});
    step(0);
  }
  function pipe(ice){
    S.pipe??=createFrost(t.engine,64,16.52);
    S.freeze=ice;
  }
  function* frameGate(yaw,pitch){
    const ox=me.x,oz=me.y,oa=view.yaw,op=view.pitch;
    yield* animate(.52,v=>{
      const k=v*v*(3-2*v);
      view.yaw=oa+k*Math.atan2(Math.sin(yaw-oa),Math.cos(yaw-oa));view.pitch=op+(pitch-op)*k;
      shift(me,ox+k*(62.55-ox),oz+k*(15.49-oz),view.yaw);
    });
  }
  function pair(){
    follow();pal.mood='fear';
    min.pose=null;min.lookId=1;
    npc(13,{mode:'follow',who:1,keep:1.32});
  }
  function* intro(){
    S.ride='ride';pal.pose=null;pal.mood=null;
    ev('chapter',{n:1,title:'터널에 들어가기 전'});
    yield* lines('수학여행 첫날. 사진 한 장 찍자고 우리 반 서른 명이 3호차에 다 모였다.');
    S.ride='classPic';
    yield* say(1,'한겨울, 뒤에 서면 또 안 나와. 이리 와.');
    snd('tick');U('fade',.42,.06);yield* wait(.13);U('fade',0,.31);
    S.ride='ear';
    yield* lines('사진을 찍고 자리에 앉자 누가 내 등받이를 두드렸다.');
    yield* knock('내 등받이');
    yield* say(null,'두 번, 한 박자 쉬고 한 번. 민서가 매점에 같이 가자는 신호다.');
    yield* say(0,'민서야, 오늘은 혼자 갔다 와. 나 좀 자자…');
    S.ride='torrent';pal.mood='surprised';snd('hiss');
    yield* say(1,'겨울아, 창문 봐. 터널 안인데 왜 물이…','fear');
    yield* crash(t);
    yield* lines([1,'겨울아. 야, 눈 좀 떠 봐. 제발.','sorrow'],'입을 벌렸는데 소리가 안 나왔다. 리안이 내 안경을 쥐고 있었다.');
    yield* reach(1,'리안에게 안경 받기',['눈앞에 리안이 있어.','E를 누르거나 안경 받기를 눌러.'],{r:2.4,reason:'앞이 흐려서 보이지 않는다'});
    S.blur=false;pal.pose=null;
    yield* animate(.86,v=>{S.eye=-.79*(1-v);S.power=.152+.33*v;});
    flood(.015,.015,0,'');snd('drip');
    yield* lines('빈 좌석 밑으로 물이 밀려들었다. 앞문 너머는 흙으로 꽉 막혀 있었다.',
      [1,'다들 선생님 따라 앞쪽으로 나갔어. 너 깨우고 따라가려고 했는데… 길이 무너졌어.','fear'],
      [0,'뒤로 가자. 아까 민서도 뒤로 갔잖아.']);
  }

  function* signal(){
    flood(.015,.28,39,'카페칸이 잠기기까지');follow();S.power=.49;
    art.set('glass',49.98,16.4);
    yield* knock('발밑 철판');
    if(!S.retrying)yield* say(0,'…민서야?');
    yield* reach([39.54,17.52,.32],'바닥을 두드려 답하기',['철판을 타고 손에 진동이 왔어. E로 답해 봐.'],{r:2.5,reason:'매점 갈 때 민서가 보내던 신호다'});
    yield* knock('내가 두드린 바닥');yield* wait(.42);yield* knock('카페칸 쪽 바닥');
    yield* lines([0,'민서야! 거기 있어?'],[1,'물소리 때문에 목소리가 안 들려. 여기 손 대 봐. 카페칸 쪽에서 울려!']);
    snd('rumble');api.shake?.(.18);
    yield* reach([51.76,16.33,.43],'카페칸 · 노란 불빛 따라가기',
      ['옆문을 나가 카페칸으로 가.','G로 불빛 앞까지 갈 수 있어.'],{r:.86,face:[50.7,16.31],reason:'카페칸에서 신호가 돌아왔다'});
    S.framed=true;yield* focus(50.71,16.35,-.59);snd('cough');
    yield* say(13,'나 여기! 가방끈이 짐 밑에 꼈어. 팔이 안 빠져!','fear');
    snd('creak');api.shake?.(.2);
    yield* animate(.72,v=>art.lift?.(.55*Math.sin(v*Math.PI)));
    yield* lines([0,'아무리 밀어도 안… 어?'],[1,'방금 네가 손 대니까 짐이 떴어. 겨울아, 한 번만 더!']);
    const clasp=[51.56,16.27,.29];
    yield* reach(clasp,'손을 펴서 짐 띄우기',['민서 앞의 가방을 보고 E로 들어 올려.'],{r:1.28,face:[50.95,16.31],reason:'가방 무게에 끈이 눌려 있다'});
    yield* focus(50.84,16.35,-.66);snd('whoosh');yield* animate(.73,v=>art.lift?.(v));
    yield* say(1,'떴어! 밑에 노란 고리 보여? 지금 풀어!');
    yield* reach([51.56,16.27,.29],'가방끈 고리 풀기',
      ['짐 아래 노란 불빛 옆에 고리가 보여.','C로 앉은 뒤 E로 풀어.'],{r:.91,low:true,face:[50.97,16.31],reason:'짐이 떠 있는 동안 끈을 빼자'});
    stop();S.framed=false;snd('creak');yield* animate(.62,v=>{art.release?.(v);art.lift?.(1-v);});
  }

  function* care(){
    flood(F.level||.12,.28,0,'');F.aidStage=1;
    S.power=.55;min.pose=null;min.mood='sorrow';
    npc(13,{mode:'goto',x:50.66,y:18.36,keep:.26,moving:true});
    put(1,52.22,17.9,null,Math.PI);pal.lookId=13;pal.mood='fear';
    yield* lines([13,'나 계속 두드렸는데… 왜 이제 와.','sorrow'],
      [1,'민서야, 팔 좀 봐. 손 떼지 마. 내가 구급함 가져왔어.']);
    yield* reach([51.46,18.03,.74],'민서의 왼팔 살피기',
      ['민서가 옆으로 빠져나왔어.','민서에게 다가가서 E.'],{r:.93,face:[50.66,18.36],reason:'민서 소매가 피로 젖는다'});
    put(13,50.66,18.36,'sit',-.34);min.lookId=0;min.mood='fear';
    S.treat=13;
    yield* focus(50.66,18.36,-.42);
    yield* lines('소매 아래로 피가 흐른다. 박힌 건 없다. 리안이 구급함에서 꺼낸 장갑을 끼고 거즈를 받았다.',
      [0,'민서야, 내가 눌러 줄게. 나 봐.']);
    mission('피가 나는 곳을 거즈로 누르기',['거즈 대기'],['왼팔의 붉은 곳을 찾아.','거즈 중심이 겹치면 E.']);
    yield* dial('dressing','거즈로 상처 누르기',.15,.66,.075,
      v=>art.read('care',{value:v,tolerance:.075,title:'민서의 왼팔',tag:Math.abs(v-.66)<=.075?'지금 눌러':'거즈를 옮겨',hint:'거즈 가운데를 피가 나는 곳에 맞춰 누르기'}),
      v=>v<.66?'오른쪽으로 조금 더.':'조금만 왼쪽으로.',{guide:'A·D로 거즈 이동 · 피가 나는 곳에서 E로 압박',reason:'피를 멈춰야 한다'});
    art.read(null);snd('cloth');F.aidStage=2;step(0);
    yield* lines('거즈를 들추지 않고 계속 눌렀다. 한참 뒤에야 피가 멎었다. 리안이 붕대를 감아 줬다.',
      [13,'5호차 끝에 비상구 표시 봤어. 사다리로 올라가면 된대. 근데 난 그쪽으로 안 가.'],
      [0,'왜?'],[13,'도윤이가 날 봤어. 눈이 딱 마주쳤는데… 문을 잠갔어. 뒤로 뛰다 짐에 깔렸고.','sorrow'],
      [1,'바깥 통로도 돌더미에 막혔어. 그 문밖에 없어. 이번엔 셋이 같이 가자.']);
    S.treat=null;F.aidStage=3;S.eye=0;view.pitch=-.1;
    yield* focus(60.3,16.4,-.07);
  }

  function* door(){
    pair();S.power=.58;S.collapse?.reveal();pipe(0);
    put(22,67.38,15.5,null,Math.PI);doyun.mood='fear';doyun.grip='cart';
    function moveCart(roll,open=0,aside=0){
      shift(doyun,67.38-1.13*roll*(1-open),15.5-.82*aside,Math.PI);
      art.gate?.({roll,open,aside});
    }
    art.set('cart',64.5,15.5);
    flood(F.level||.18,.56,37,'5호차 입구가 잠기기까지');
    snd('creak');
    yield* reach([62.55,15.53,1.1],'5호차 문으로 가기',
      ['카페칸 끝으로 가.','유리문 앞에서 E.'],{r:.84,face:[64.52,15.51],place:'5호차 입구',reason:'사다리로 가는 유일한 길이다'});
    S.framed=true;
    put(1,63.41,17.01,null,-.67);pal.mood='fear';pal.grip='frost';
    put(13,63.54,14.63,null,.74);min.mood='sorrow';
    yield* frameGate(.48,-.29);snd('hiss');api.shake?.(.15);
    yield* lines([1,'아, 차가워! 이거 왜 이래?','fear'],'리안이 손을 뗀 자리에 하얗게 성에가 앉았다.');
    S.freeze=.33;snd('ice');yield* wait(.37);S.freeze=0;
    yield* say(0,'리안아, 한 번만 더! 물 새는 데만 얼릴 수 있어?');
    const close={r:1.15,place:'5호차 입구'};
    yield* reach([62.55,15.5,.9],'리안과 터진 관 얼리기',['문 오른쪽으로 물이 쏟아져.','R을 누르면 리안이 물을 얼려.'],
      {...close,act:'pal',reason:'물이 쏟아져 문을 열 수 없다',face:[64,16.52]});
    yield* frameGate(.55,-.23);snd('freeze');sim.gesture(pal,'reach');
    yield* animate(1.32,v=>{S.freeze=v;});
    pal.grip=null;S.flood.remaining+=6;
    S.flood.start=S.flood.level;S.flood.duration=S.flood.remaining;
    S.flood.warning='얼음이 깨지기까지';
    yield* say(1,'물이 멎었어. 근데 벌써 금이 가… 겨울아, 문!');
    yield* frameGate(-.08,-.09);
    U('toast','물이 잠시 멎었다','얼음이 버티는 동안 6초를 더 벌었다.',2.6);
    yield* reach([62.55,15.5,1.16],'유리문 두드리기',['도윤이가 유리 너머에 있어.'],{...close,reason:'민서 앞에서 닫힌 바로 그 문이다',face:[65.8,15.49]});
    yield* knock('내 앞 유리문');snd('clunk');api.shake?.(.21);
    yield* animate(.52,v=>moveCart(v));
    yield* lines([22,'밀지 마! 열면 이거 너희한테 굴러가!','fear'],
      '기울어진 바닥을 타고 카트가 유리문까지 밀려왔다. 도윤이 두 손으로 잡아당겨도 바퀴가 계속 돈다.');
    yield* frameGate(-.39,-.09);
    yield* lines([13,'너 아까 나 보고 잠갔지. 나 살려 달라고 했잖아.','sorrow'],
      [22,'…응. 나만 뛰면 살 줄 알았어. 근데 두 번, 쉬고 한 번. 네가 자꾸 그렇게 두드려서…','fear'],
      [13,'그럼 왜 안 열었어!'],[22,'돌아와서 잠금은 풀었어! 그때 이게 굴러 내려온 거야. 나 혼자 못 치워!']);
    yield* frameGate(0,-.11);
    const tie=yield* choose('brace','도윤이 손이 미끄러진다. 어떻게 카트를 멈출까?',
      ['민서에게 가방끈을 빌린다','리안과 문을 받치고 조금 연다']);
    F.strap=tie===0;
    if(F.strap){
      yield* lines([0,'민서야. 가방끈, 쟤한테 건네줄 수 있어?'],
        [13,'…또 문 닫으면?'],[0,'내가 여기 잡고 있을게. 네가 지나갈 때까지.']);
      snd('creak');
      yield* animate(.48,v=>{moveCart(1,.17*v);art.gate?.({slot:v,tag:v});});
      yield* say(null,'내가 문을 한 뼘 벌려 버텼다. 민서가 틈으로 끈 끝을 던졌다.');
      yield* say(13,'도윤아. 이거 받아. 카트 손잡이랑 기둥이랑 같이 묶어.');
      yield* animate(.36,v=>art.gate?.({tag:1-v,strap:true}));
      yield* say(null,'끈이 팽팽해졌다. 앞바퀴가 문에 걸려 있다.');
    }else{
      snd('clunk');api.shake?.(.34);
      yield* animate(.6,v=>moveCart(1,.17*Math.sin(v*Math.PI)));
      yield* lines([13,'리안아, 손 빼!'],'카트가 문틈을 덮쳤다. 리안이 손을 뺀 자리에 문이 쾅 닫혔다.',
        [13,'밀어도 다시 내려오잖아! 내 가방 써. 바퀴 밑에 끼워 버려.']);
    }
    yield* say(22,'내가 카트 당길게. 겨울아, 바퀴 뜨면 문틈으로 가방 밀어 넣어!');
    yield* frameGate(0,-.23);
    const gap=F.strap?.17:0;
    yield* animate(.31,v=>moveCart(1,gap+(.29-gap)*v));
    // 실제로 들어 올린 동안만 틈이 열린다. 안 맞으면 같은 자리에서 다음 시도를 기다릴 수 있다.
    let clock=0,open=false,miss=0;
    const period=F.strap?3.9:3.35;
    const tick=(g,dt)=>{
      clock+=dt;
      const v=.5-.5*Math.cos(clock*Math.PI*2/period);
      const next=v>=(F.strap?.52:.69);
      if(next&&!open)snd('creak');
      open=next;
      doyun.gripLift=v;moveCart(1-.81*v,.29);art.gate?.({slot:1,lift:v});
      art.read('brake',{value:v,open,title:'배식 카트 앞바퀴',tag:open?'지금 밀어!':'바퀴가 뜰 때까지',
        hint:open?'지금 가방을 밀어 넣어!':'바퀴가 들리면 가방을 밀어 넣어.'});
    };
    yield* reach([62.55,15.53,.56],'바퀴가 뜰 때 가방 밀어 넣기',
      ['도윤이가 카트를 당기면 틈이 생겨.','그림에 ‘지금’이 뜰 때 E.'],
      {...close,r:1.24,reason:'내리막에서 카트가 밀린다',face:[64.66,15.5],tick,accept(){
        if(open)return true;
        if(miss<=clock){snd('clunk');miss=clock+.8;U('toast','바퀴에 막혔다','다시 들어 올릴 때 밀어 넣자.',1.1);}
        return false;
      }});
    stop();art.read(null);snd('creak');
    art.gate?.({jammed:true});
    yield* animate(.84,v=>{doyun.gripLift=1-v;art.gate?.({slot:1-v,lift:1-v});moveCart(.2,.29+.71*v,v);});
    setGate(sim,S,false);
    yield* lines('바퀴가 가방에 걸려 멈췄다. 문은 열렸는데 도윤이는 여전히 카트 손잡이를 움켜쥐고 있었다.',
      [22,'민서야, 미안해. 네가 먼저 가.'],[13,'…내가 지나가는 거 보고 있어. 이번엔 눈 돌리지 마.']);
    S.framed=false;
  }

  function openDoor(){
    art.set('cart',64.5,15.5);
    art.gate?.({open:1,aside:1,jammed:true,strap:F.strap});
  }
  function* run(){
    openDoor();pipe(1);
    pair();S.power=.52;
    put(22,67.38,14.68,'crouch',Math.PI);doyun.mood='fear';doyun.grip='cart';
    flood(F.level||.39,.72,19,'5호차 통로가 잠기기까지');
    if(!S.retrying)yield* say(1,'얼음 갈라지는 소리야. 저기 끝에 옆문 보여? 나가면 바로 사다리야!');
    yield* focus(74.4,15.5,-.06);
    snd('rumble');api.shake?.(.41);S.freeze=0;snd('hiss');
    yield* reach([74.37,17.36,1],'5호차 끝 · 옆문으로 뛰기',
      ['좌석 사이를 똑바로 달려.','끝에서 오른쪽 문으로 가.'],{r:.85,face:[74.34,19.36],reason:'얼음이 깨졌다. 물이 밀려온다'});
    stop();snd('dark');S.power=.12;
    yield* lines('불이 꺼졌다. 뒤에서 민서가 소리쳤다.',[13,'겨울아! 도윤이 안 왔어.']);
    yield* focus(66.84,15.46,-.11);
  }

  function* climb(){
    // 카메라가 실제 환기구의 이음매를 따라 오른다. 여기서부터 플레이어는 두 손으로 덮개를 민다.
    const {x,z}=S.A.ladder,ox=me.x,oy=me.y,yaw=view.yaw,pitch=view.pitch;
    art.set('daylight',x,z);
    const turn=Math.atan2(Math.sin(Math.PI/2-yaw),Math.cos(Math.PI/2-yaw));
    let rung=-1;
    S.framed=true;S.power=.8;
    yield* animate(3.35,v=>{
      const u=Math.min(1,v*4),k=Math.max(0,(v-.22)/.78);
      view.yaw=yaw+turn*u;view.pitch=pitch+u*(1.18-pitch);
      shift(me,ox+(x-ox)*u,oy+(z-.48-oy)*u,view.yaw);
      S.eye=6.74*k-.038*Math.sin(18*Math.PI*k);
      if(k&&Math.floor(k*9)>rung){rung=Math.floor(k*9);snd('mtick');}
    });
    snd('clunk');api.shake?.(.15);
    yield* lines([0,'덮개가 안 열려! 아까처럼 띄워도 조금밖에 안 움직여.'],
      [22,'경첩 바로 옆을 밀고 있잖아. 반대쪽 끝으로 손 옮겨 봐. 내가 같이 밀게!']);
    mission('경첩에서 먼 쪽 밀기',['덮개 열기'],['왼쪽 경첩을 중심으로 덮개가 돌아.','같은 힘이라도 경첩에서 멀리 밀면 더 잘 열려.']);
    yield* dial('hatch','도윤과 덮개 밀기',.16,.9,.12,
      v=>art.read('hatch',{value:v,title:'출구 덮개',tag:v>=.78?'둘이 함께 밀어!':'덮개가 걸려 있다',hint:'경첩에서 멀어질수록 같은 힘으로 더 잘 열린다.'}),
      ()=> '힘이 모자라. 손을 오른쪽 끝으로 옮겨 봐.',
      {place:'사다리 맨 위',reason:'덮개가 너무 무겁다',guide:'A·D로 손 이동 · E로 밀기',accept:v=>v>=.78});
    step(0);art.read(null);snd('whoosh');safe(mods().world,'setHatch',true);
    // 문이 열리면 아래에서 한 발 물러나 다음 친구에게 자리를 내준다.
    yield* animate(.86,v=>{S.eye=6.74-.62*v;view.pitch=1.18+.10*v;});
    yield* lines([22,'열렸다! 내가 잡았어. 민서 먼저 올려 보내.'],[13,'도윤아, 나 올라왔어. 이제 네 차례야. 손 줘.'],
      '민서가 다치지 않은 오른손을 내밀었다. 도윤이 그 손을 잡고 올라갔다.');
  }
  function* last(){
    openDoor();pipe(0);pair();S.power=.16;doyun.mood='fear';doyun.grip='cart';
    flood(F.level||.56,1,32,'마지막 출구가 잠기기까지');
    if(!S.retrying)yield* say(0,'도윤아! 들리면 뭐라도 쳐 봐!');
    yield* wait(.34);yield* knock('5호차 입구 쪽');
    if(!S.retrying)yield* lines([13,'두 번, 쉬고 한 번. …도윤이야.'],
      [1,'잠깐, 민서야! 지금 돌아가면 우리도 못 나가!','fear'],
      [13,'나도 저기 혼자 있었어. 너희가 대답해 줬을 때까지.'],
      [0,'리안아, 여기 문 좀 잡아 줘. 민서랑 내가 데려올게.']);
    put(1,74.54,18.23,null,-1.7);pal.mood='fear';
    put(13,73.66,16.91,null,Math.PI);min.mood='sorrow';
    npc(13,{mode:'goto',x:66.32,y:16.75,keep:.32,moving:true});
    yield* reach(22,'노크가 들린 곳 · 도윤에게 돌아가기',
      ['방금 지나온 통로로 돌아가.','5호차 입구 옆 바닥에서 노크가 들려.'],{r:1.53,reason:'도윤이가 혼자 남았다'});
    put(13,66.32,16.75,null,-1.21);min.mood='sorrow';min.lookId=22;
    yield* focus(doyun.x,doyun.y,-.4);
    yield* lines([22,'손이 안 펴져. 내가 놓으면 또…','sorrow'],
      [13,F.strap?'봐. 내 가방끈, 아직 묶여 있어. 이제 손 놔도 돼.':'봐. 바퀴 밑에 내 가방 있잖아. 안 굴러가.']);
    yield* reach(22,'도윤의 손에 노크로 답하기',['바로 앞에 있는 도윤의 손을 두드려.'],{r:1.9,reason:'겁에 질려 손을 못 놓는다'});
    yield* knock('도윤의 손등');doyun.grip=null;doyun.pose=null;doyun.lookId=0;doyun.mood='sorrow';
    npc(22,{mode:'follow',who:0,keep:1.46});npc(13,{mode:'follow',who:22,keep:1.33});
    S.power=.49;snd('rumble');api.shake?.(.36);
    yield* lines('도윤이 내 손을 두 번, 한 박자 쉬고 한 번 더 눌렀다.',
      [13,'안 놓을게. 같이 가.'],[1,'옆문 내가 잡고 있어! 빨리!']);
    yield* focus(74.4,15.44,-.05);
    yield* reach('ladder','사다리 위로 올라가기',
      ['5호차 끝 옆문으로 나가.','물빛 고리를 따라가서 E로 올라가.'],{r:1.74,reason:'리안이 옆문을 잡고 기다린다',place:'비상 사다리'});
    stop();S.pipe?.dispose();S.pipe=null;
    yield* climb();
    stop();S.lock=true;S.flood=null;
    snd('hatch');U('fade',1,.72);yield* wait(.92);
    art.clear();S.ending=true;S.eye=0;hud.quest=null;hud.steps=[];S.power=1;
    const result={four:true,title:'터널 밖으로',lines:['한겨울 · 홍리안 · 차민서 · 권도윤',F.strap?'민서의 가방끈은 끝까지 끊어지지 않았다.':'물에 잠긴 가방 하나가 끝까지 카트를 받쳤다.']};
    api.ending(result);U('fade',0,1.35);yield* wait(1.67);
    yield* lines('리안이 올라가서 손을 내밀었다. 그 손을 잡고 나도 밖으로 나왔다.',
      '리안의 휴대폰에 아침에 찍은 단체 사진이 떠 있었다.',[1,'겨울아. 이번엔 너도 나왔네.']);
    yield* wait(.58);
    yield* lines('민서가 구조대의 불빛을 향해 손을 흔들었다.',
      [13,'여기요! 여기 네 명 있어요! 저희 열차가 저 밑에 있어요!']);
    S.lock=true;api.result(result);
  }
  return {intro,signal,care,door,run,last};
}
