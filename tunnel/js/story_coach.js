// 5호차. 실제 도착 인원과 모의 시험 인원을 분리한다.
export const countMoved = mask => (mask&1)+((mask>>1)&1);
export function balance(plan,left,extra,seen=true){
  const n=countMoved(plan), people=[7+n,7+Number(seen)-n];
  const supply=[left+(extra===1?3:0),12-left+(extra===2?3:0)];
  const margin=supply.map((n,i)=>n-people[i]);
  return {people,supply,margin,ok:seen&&margin.every(v=>v>=0),record:extra===1?'L8':extra===2?'C5':null};
}
const plans=['둘 다 후미에 남기','준영이 5호차로','가온이 5호차로','준영과 가온 둘 다 이동'];
const leftOptions=[8,6,4];
const wanted=plan=>[[4,1],[8,2],[8,2],[6,1]][plan];
export function coachScenes(t){
  const {sim,S,F,hud,art,say,lines,choose,wait,mission,hints,step,visit,dial,animate,moveVolunteer,note,take,put,snd,ev,aff}=t;
  const panel=seen=>hud.panel={kind:'coach',plan:F.plan,left:seen&&leftOptions.includes(F.lastAllocation)?F.lastAllocation:8,extra:0,seen,sent:false,current:F.moved,preview:false};
  // 직전 이동이 자동이든 수동이든 문턱에서 두 사람이 함께 보이는 만큼만 옆으로 비킨다.
  function* frameDoor(x,z,yaw){
    const {me,view,shift}=t, ox=me.x, oz=me.y, a=view.yaw, p=view.pitch;
    const turn=Math.atan2(Math.sin(yaw-a),Math.cos(yaw-a));
    yield* animate(.46,v=>{
      const k=v*v*(3-2*v);
      view.yaw=a+k*turn;view.pitch=p+(-.068-p)*k;
      shift(me,ox+k*(x-ox),oz+k*(z-oz),view.yaw);
    });
  }
  function* gang(){
    S.remote=true;
    // 민서는 문 왼편에서 옆얼굴을 보이고, 도윤은 5호차 안에서 유리 너머를 본다.
    put(13,63.61,14.78,null,1.79);put(22,65.29,15.47,null,-2.82);
    put(26,66.98,14.12,null,2.78);put(28,65.68,16.62,null,-2.42);
    put(4,67.55,13.48);put(23,66.89,16.75);
    if(F.bag) put(3,63.44,17.42,null,-1.72);
    // 대화마다 카메라가 유리 뒤의 화자에게 빨려 들어가면 상대의 반응이 사라진다.
    let together=true;
    function* shared(scene){
      for(const tick of scene){if(together) S.focus=null; yield tick;}
    }
    const lines=(...args)=>shared(t.lines(...args)), say=(...args)=>shared(t.say(...args));
    const gate=values=>art.gate?.(values);
    function* reopen(){
      yield* animate(.55,v=>gate({open:v,aside:v}));
      S.gate=false;
    }
    mission('카페칸 끝 정비문으로 가자. 누구도 아직 구역을 옮기지 않았다.',
      ['민서와 정비문에서 기다리기','내 말을 다시 듣기','밀린 카트와 가방끈 풀기'],
      ['5호차 바로 앞, 카페칸과 5호차 사이야.','도윤과 민서의 손이 보이는 아래 창을 찾아.','민서 옆으로 가서 E로 번호등을 건네.']);
    art.set('cart',64.5,15.5);S.gate=true;
    yield* visit([62.5,15.5,1.1],F.envelope?'번호등이 든 봉투 밀어 넣기':'번호등 이름표 보여 주기',{r:.69,face:[64.8,15.1]});
    yield* frameDoor(62.47,15.62,-.337);
    yield* lines('발치에 접시가 하나 굴러왔다. 뒤집어 보니 귤껍질로 웃는 얼굴을 만들어 놓았다.',
      [22,'앞에 몇 명 왔어.'],[0,F.bag?'셋. 민서 옆에 은채도 있어.':'둘.'],
      [22,'다 뒤에 세워 놓고 온 거 아냐? 쌤이 여기 잠가 두랬어.']);
    if(F.envelope){take('receipt','도윤의 인수증','▤'); yield* say(null,'도윤이 봉투에서 등을 꺼내고 뒷면에 표시를 해 돌려준다. 민서는 말없이 아래 창을 가리킨다.');}
    else yield* lines([13,'권도윤. 나야.'],[22,'……'],[13,'밑에 좀 봐.']);
    snd('creak');yield* animate(.64,v=>gate({slot:v,aside:v}));
    yield* lines('아래 걸쇠가 풀렸다. 서준이 카트를 옆으로 옮기고 양손을 뗐다.',
      [26,'야, 너 한 명 열어 주면 다음 애는 네가 골라.'],[13,'문 열어 달라는 거 아니야. 너 아까 내 거 들고 갔잖아.'],
      [22,'뭐.'],[13,'가방에 우리 엄마 번호. 천에 붙인 거.']);
    yield* animate(.36,v=>gate({tag:v}));
    yield* lines('도윤이 이름표를 틈으로 내민다. 민서가 잡아당기는데 도윤이 안 놓는다.',[13,'줘.'],[22,'니가 저기 서 있으면 내가 어떻게 닫아.'],[13,'그럼 보면서 닫아.']);
    yield* visit([62.54,15.53,.97],F.bag?'은채가 뺄 수 있게 창턱 받치기':'이름표의 걸린 모서리 빼 주기',{r:.72});
    yield* frameDoor(62.47,15.62,-.337);
    yield* animate(.32,v=>gate({tag:1-v}));
    if(F.bag)yield* say(null,'민서는 내 손을 지나 은채 쪽으로 이름표를 돌렸다.');
    step(0);snd('creak');yield* animate(.42,v=>gate({slot:1-v}));
    sim.ents[13].lookId=0;sim.ents[22].lookId=0;
    yield* lines('도윤은 민서를 보고도 아래 창을 닫았다. 유리에 댄 휴대폰에서 내 목소리가 나온다.',['내 목소리','맞아.'],
      [22,'홍리안. 너는 와. 너 하나는 된대.'],['홍리안 · L8','준영이 폰으로 듣고 있거든. 너 지금 얘 귀에다 그 말 한 거야.'],['허준영 · L8','…계속해. 나 스피커 켰어.']);
    const reaction=yield* choose('reaction','내 목소리가 안에서 들린다.',['공개방에 보낸 원문을 열기','내가 본 범위를 직접 녹음하기','손잡이부터 잡기']);
    F.voice=reaction===1 || (reaction===0&&!F.careful);
    if(!F.careful)yield* say('김하람 · 공개방','그 줄은 네가 안 보냈잖아. 아이콘만 있어.');
    if(F.voice) yield* lines([0,'내가 봤던 건 그 칸만이야. 뒤는 못 봤어.'],[26,'너 그럼 지금도 몰라?'],[0,'응.'],['김하람 · 공개방','세 군데 다 보냈어. 이번엔 안 잘렸어.']);
    else if(reaction===0)yield* say(22,'그 줄도 읽었어. 근데 그럼 쟤들 숫자는 왜 없는데.');
    else yield* lines([28,'야 쟤 손! 잡아!'],'시우의 단말기가 바닥으로 밀렸다.');
    step(1);together=false;
    const guard=sim.ents[22];
    yield* animate(.68,v=>{
      t.shift(guard,65.29,15.47-v*1.12,Math.PI-v*.47);
      gate({aside:1-v,roll:v});
    });
    yield* lines('카트가 문까지 밀려왔다. 서준의 두 손은 아직 유리에 붙어 있다.',[28,'아, 내 발! 가방끈에 발 걸렸다고!','fear']);
    F.rowoon=(yield* choose('rowoon','문 양쪽에서 서로 밀지 말라고 소리친다.',['바닥에 농구공을 놓아 본다','공을 받아 셔터 멈춤판을 겨눈다']))===1;
    if(!F.rowoon){
      hints('아까 접시는 어느 쪽으로 왔지?','병과 공이 문에 가까워지는지만 보면 헷갈려.','기준을 열차 앞쪽으로 맞추고 E.');
      yield* visit([62.5,16.5,.35],'농구공을 놓고 지안에게 손짓하기');
      yield* animate(2.25,v=>art.read('slope',{title:'문 양쪽의 움직임',tag:'앞쪽 ←',value:v,hint:'공은 문에서 멀어지고, 병은 문으로 온다.'}));
      yield* wait(1.1);
      const compare=yield* choose('slope','서로 반대로 움직였다는 로운. 무엇을 기준으로 볼까?',['열차 앞쪽 화살표','각자의 정면'],0,true);
      if(compare)yield* say(25,'우린 마주 보고 있잖아. 열차 앞쪽을 같이 가리켜 봐.');
      yield* visit([63.4,15.5,1.2],'앞쪽 화살표를 같은 방향으로 포개기');
      yield* lines([25,'둘 다 카페칸으로 굴러가. 아까 접시도 그랬어.'],[28,'팬 바람 아니야?'],
        '팬이 쉰 구간에도 카트가 혼자 굴러갔다. 민서가 손바닥을 유리에 댔다. 도윤이 하키채를 내려놓고 손바닥을 맞댄다.');
      put(25,65.8,16.3);
      yield* visit([63.65,15.57,1],'유리 너머 지안의 카트 고정 확인',{r:1.45});
      yield* reopen();
      yield* visit(23,'건우와 로운 발목의 끈 빼기',{r:2.25});
      yield* lines([26,'다칠 뻔했잖아!'],[23,'그러니까.','joy']);
    } else {
      hints('사람을 맞혀도 가방끈은 안 풀려.','표적은 셔터 옆 작은 멈춤판이야.','좌우로 조절해 표시가 겹칠 때 E를 눌러.');
      yield* lines('건우가 걸쇠를 푼다. 도윤은 하키채로 통로를 막고 서준이 보조 셔터를 내린다.',[23,'셔터 왼쪽에 판 보여? 거기!']);
      yield* dial('ball','농구공 던지기',.26,.73,.065,v=>art.read('meter',{title:'셔터 멈춤판',tag:'농구공',value:v,zone:[.665,.795],read:'← 조준 →',hint:'몸을 옆으로 움직여 표시 안에 맞춘다.'}),v=>v<.73?'공이 왼쪽으로 빠졌어.':'살짝 오른쪽을 맞혔어.');
      yield* animate(.82,v=>art.read('slope',{title:'굴러가는 빈 병',value:v,shot:true,hint:'5호차에서 카페칸으로 바퀴가 밀린다.'}));
      yield* reopen();
      yield* visit([65.1,15.5,.55],'카트가 멈춘 틈에 끈 걷어 내기');
      yield* say(28,'됐다. …내 발 빠졌어.');
      F.rescue=(yield* choose('rescue','도윤이 가방을 치우려고 숙였다.',['멈춤판 쪽으로 가서 받아 준다','건우에게 부탁하고 로운을 돕는다']))===0;
      if(F.rescue)yield* visit([64.5,15.5,1.25],'멈춤판 누르기');
      yield* say(null,F.rescue?'도윤이 내 손을 보더니 말없이 5호차 안으로 물러났다.':'건우가 대신 눌렀다. 로운은 내게 공을 돌려주지 않았다.');
    }
    art.clear();step(2);note('slope');
    if(reaction===2) yield* visit([65.78,14.7,.27],'시우에게 떨어진 단말기 돌려주기');
    yield* lines(['홍리안 · L8','야, 아직 손에서 귤 냄새 나?'],'시우가 자석으로 틈에서 표찰을 꺼냈다. ‘분배 뒤의 값’. 내 손가락도 화면 절반을 가리고 있었다.');
    sim.ents[4].stone='mag';sim.ents[4].act=4;ev('power',{e:sim.ents[4],id:'mag'});
  }
  function* q5(){
    S.remote=true;
    mission('교육용 부하 시험이다. 서로 다른 시간의 명단을 먼저 맞춘다.',
      ['빠진 촬영자 확인','전환 전 기본 분배 시험','창고에서 예비 모듈 확인'],
      ['옛 명부와 도착한 뒤의 사진이 달라.','누가 카메라를 들고 있지?','거울의 소매를 누르거나 리안에게 직접 물어.']);
    yield* visit(4,'시우의 분배 단말기',{r:2.1});
    const p=panel(false);
    yield* lines([4,'내가 저기 꽂고 돌렸을 땐 여덟이었어. 여기 일곱. 남는 게 하나잖아.'],
      ['홍리안 · L8','지금도 여덟인데.'],[4,'그렇지?'],['홍리안 · L8','애들이. 여기 애들이 여덟이라고.']);
    const source=yield* choose('source','후미 사진에 얼굴은 일곱이다.',['사진의 일곱 명으로 시험','거울에 비친 소매 확대','촬영자에게 직접 묻기'],1,true);
    if(source===0){
      yield* lines([4,'지금 앞에 열다섯, 여기 일곱, 뒤에 일곱. 그럼 한 명은?'],['홍리안 · L8','야, 나 찍느라 여기 있잖아.']);
      F.oldRoster=true;
    }
    yield* visit(4,source===1?'거울 속 리안의 이름 옮겨 적기':'L8 · 리안에게 현재 명단 받기',{act:source===1?'interact':'pal',r:2.2});
    p.seen=true;step(0);
    yield* say(4,'앞 열다섯은 독립 구역. 우리 일곱이랑 뒤 여덟이 이걸 나눠 써. 산소나 시간 말고, 화면의 정화 부하만 한 명 한 칸이야.');
    const tested=new Set([8]);
    while(tested.size<3){
      const wantedIndex=leftOptions.findIndex(n=>!tested.has(n));
      const i=yield* choose('basic','기본 열두 칸 · 두 구역을 같이 본다.',['5호차 8 / 후미 4','양쪽에 6씩','5호차 4 / 후미 8'],wantedIndex,true);
      p.left=leftOptions[i];F.lastAllocation=p.left;tested.add(p.left);
      const trial=balance(0,p.left,0);
      yield* say(4,'5호차 '+trial.supply[0]+'칸, 후미 '+trial.supply[1]+'칸. '+(i===0?'한쪽이 남아도 뒤는 네 칸이나 모자라.':i===1?'여긴 하나, 뒤는 두 칸 부족해.':'뒤는 맞는데 우리 쪽이 세 칸 모자라.'));
      if(!tested.has(6)&&!tested.has(4)) yield* say(0,'같은 자리만 보면 반대쪽은 계속 안 보여. 다른 배분도 볼게.');
    }
    step(1);note('capacity');hud.panel=null;
    yield* lines([4,'…제거량 칸을 내가 영으로 놨어. 없어서.'],['신유찬 · 앞쪽','없어서?'],[4,'내가 가진 것 중에는 없어서.']);
    hints('자재 창고의 장착함부터 확인해.','작업표에 맞는 완제품을 찾아.','시험이 끝난 밀폐형 보조 모듈은 세 칸이야.');
    put(15,85.5,5.5); put(3,89.45,5.5);
    yield* visit(15,'소율의 자재 출고표 확인');
    const item=yield* choose('capsule','작업 수첩에 장착함 규격과 시험 기록이 남아 있다.',['포대의 이름만 대조한다','밀폐 장치의 시험표와 장착 규격을 확인한다'],1,true);
    if(!item)yield* say(15,'포대 위에 쌤이 적어 뒀잖아. 애들 손에 주지 말 것.');
    yield* visit(3,'은채에게 작동 시험표 받기');
    yield* say(3,'세 칸 생기는 거 있지. 그거 이 기계 이 줄에만 세 칸이야. 두 개로 못 나눠.');
    take('extra','보조 모듈 · 3칸','▥');step(2);note('capsule');
  }
  function* handoff(){
    S.remote=true;
    mission('후미 자원자와 상의해서 모듈, 기록, 이동 순서를 정한다.',
      ['두 구역을 함께 충족','받는 쪽에서 인계 확인','두 회선 응답 뒤 전환'],
      ['열두 칸에 세 칸을 더하면 인원과 정확히 같아.','부족한 쪽이 완전히 없어야 해.','이동 0명은 중앙 4+3, 한 명은 중앙 8, 두 명은 중앙 6+3.']);
    put(13,63.47,17.39,null,-2.03);put(22,65.36,15.47,null,Math.PI);
    yield* visit([62.5,15.5,1.17],'5호차로 돌아가 자원자 확인',{r:.69});
    yield* frameDoor(62.47,15.58,-.035);
    const p=panel(true);
    yield* lines(['유나래 · L8','나 기침한다고 끌어오지 마. 나 너랑 말하고 있잖아. 나한테 물어봐.'],
      ['허준영 · L8','내 얼굴 보고도 그 말 하나 궁금해서. 나 넘어가도 돼.'],
      ['문가온 · L8','우리 쌤 뒤통수, 찍으면 나 알아볼 수 있어. 나도 갈게.'],
      '보조 모듈을 꽂은 쪽의 기록기만 멎는다. 이전 기록은 남는다. 지금부터 지나갈 사람을 영상이나 소리 중 하나로만 남길 수 있다.');
    let ready=false, revise=true, failed=0;
    while(!ready){
      if(revise){
        F.plan=yield* choose('plan','본인이 자원한 두 명만 옮길 수 있다.',plans,F.plan);
        p.plan=F.plan;p.preview=true;revise=false;
      }
      const [wantL,wantE]=wanted(F.plan);
      const action=yield* choose('setting','모의 전환 · '+plans[F.plan],['기본 배분 바꾸기','보조 세 칸 연결','자원자와 다시 상의','두 명부를 함께 시험'],
        p.left!==wantL?0:p.extra!==wantE?1:3,true);
      if(action===0){
        const i=yield* choose('allocation','중앙과 후미 기본 분배',['중앙 8 · 후미 4','중앙 6 · 후미 6','중앙 4 · 후미 8'],leftOptions.indexOf(wantL),true);
        p.left=leftOptions[i];
      } else if(action===1){
        p.extra=yield* choose('extra','같은 구역의 기록기가 꺼진다.',['연결을 풀어 둔다','중앙에 연결 · L8 음성이 남는다','후미에 연결 · C5 영상이 남는다'],wantE,true);
      } else if(action===2) { revise=true;continue; }
      else {
        const trial=balance(F.plan,p.left,p.extra);
        ev('trial',{...trial,plan:F.plan,left:p.left,extra:p.extra});
        if(!trial.ok){
          F.trials=(F.trials||0)+1; failed++;
          const [a,b]=trial.margin;
          yield* say(4,'중앙 '+(a<0?-a+'칸 부족':a+'칸 여유')+', 뒤 '+(b<0?-b+'칸 부족':b+'칸 여유')+'. '+(!p.extra?'모듈을 아직 안 꽂았어.':'남아도 벽 건너로는 못 보내.'));
          if(failed>=2)yield* say('리안 · L8','이 인원이면 중앙에 '+wantL+'칸, 보조는 '+(wantE===1?'중앙':'후미')+'에 둬 봐.');
          continue;
        }
        const agree=yield* choose('consent','마지막 확인 · '+(trial.record==='L8'?'정비실 소리만 남는다.':'정비문 영상만 남는다.'),['이 계획으로 인계한다','통과 전 동의를 다시 묻는다']);
        if(agree){revise=true;continue;}
        F.record=trial.record;F.left=p.left;F.extra=p.extra;ready=true;
      }
    }
    step(0);p.preview=false;
    for(const bit of [1,2]){
      if(!(F.plan&bit)||F.moved&bit)continue;
      const id=bit===1?8:19, name=bit===1?'준영':'가온';
      // 확인 전에 예비 설비는 계속 작동한다. 이동이 끝나야 실제 이름이 바뀐다.
      const actor=sim.ents[id]; put(id,79.5,16.5);
      t.npc(id,{mode:'goto',x:74.45,y:15.45,keep:.25});
      yield* visit([74.5,15.5,1.25],name+' 맞으러 화물칸 연결로로');
      let waited=0;
      while(Math.hypot(actor.x-74.45,actor.y-15.45)>1.7) {
        // 복도에서 다른 학생이 길을 오래 막으면 인계선 반대편에 다시 세운다.
        if((waited+=S.dt)>6){
          put(id,75.5,15.48);
          yield* say(id,'이쪽이야. 먼저 내 이름 확인해 줘.');
          break;
        }
        yield;
      }
      yield* visit(id,name+' 도착 · 이름 확인',{r:2.2});
      moveVolunteer(bit);p.current=F.moved;ev('transfer',{id,mask:F.moved});
    }
    if(!F.plan)yield* visit([65.5,14.6,1.2],'후미 여덟 명 현 위치 응답 받기',{act:'pal'});
    if(F.plan===0)yield* lines(['허준영 · L8','도윤아. 너 지금 내 말 어디까지 들려?'],[22,'처음부터.']);
    if(F.plan===1)yield* say(8,'나 여기 있어. 아까 내 귀에 대고 한 말, 지금 해 봐.');
    if(F.plan===2)yield* say(19,'저 시곗줄, 선생님 거야. 렌즈 방향은 내가 잡을게.');
    if(F.plan===3)yield* say('송태린 · L8','녹음 내가 맡을게. 안 들리는 데는 물음표 친다?');
    step(1);note('receipt');
    yield* visit([65.3,15.55,1.1],'양쪽 확인란 대조');
    yield* lines([26,'우리 쪽부터 켜자.'],F.rowoon?(F.rescue?'도윤이 내가 셔터를 붙잡았던 손을 본다.':'건우가 다시 단말기 옆에 손을 얹는다.'):'도윤이 카트가 굴러간 바닥에 분필로 선을 긋는다.',
      [22,'야, 그때 승강장에서. 네 가방에 든 거 내가 넣었어.'],[0,'……'],[22,'지퍼까지 잡았는데… 내가 꺼내면 다들 알 거 아냐. 누가 넣었는지.'],
      [0,'그래서 내가 혼자 꺼내는 거 그냥 봤어?'],[22,'어.'],[4,'뒤, 대답 왔어.']);
    if(F.voice)yield* say(22,'나도 녹음 좀 해 줘. 다 듣게.');
    yield* lines([22,'5호차 문 잠근 거 나야. 선생님이 시킨 거 아니야. 나중에 쌤 만나면 그렇게 얘기해.'],
      ['홍리안 · L8','도윤아. 내가 보낸 것도 읽어.'],[22,'문 막아. 애들 몰려. 그다음에… 잠깐만. 줄 서면 다시 열어.'],
      [22,'두 번째 줄도 그때 봤어. 내가 가렸어.']);
    yield* visit(4,'후미의 실제 응답 받기',{act:'pal',r:2.15});
    const verified=balance(F.moved,p.left,p.extra);
    if(!verified.ok||F.moved!==F.plan)throw Error('인계 명단 불일치');
    yield* visit(4,'두 구역 함께 전환',{r:2.15});
    p.sent=true;snd('ok');yield* wait(1.2);step(2);hud.panel=null;
    yield* lines([4,'양쪽 세 구간 확인했어. …잠깐만. 통행 표시도 이제 들어왔어.'],
      '두 구역은 각자 측면 문으로 대기실에 간다. 대기실에서 도윤이 앞쪽의 문을 잡고 있다.');
    put(13,70.5,20.65);put(22,72.35,20.7);
    yield* visit(13,'자동문이 스스로 열린 것을 확인');
    yield* lines([13,'야. 자동문이야.'],'도윤이 손을 뗀다. 민서는 문이 혼자 열려 있는 걸 끝까지 보고서야 발을 옮긴다.');
    F.saved=15;S.remote=false;aff(4,'후미의 답을 기다렸다');
  }
  return {gang,q5,handoff};
}
