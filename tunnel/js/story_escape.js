// 전환 뒤 개인 장면, 물과 바람, 마지막 두 사람의 실시간 이동.
import { clamp, m } from './const.js';

export const tanks = (a,b) => ({ A:240-12*a, B:60-12*b, C:330-12*(a+b) });
const rows=[
  '팬 멈춤   · 펌프 멈춤     0.0   /   0.2 m/s',
  '팬 작동   · 펌프 멈춤     3.0   /   0.2 m/s',
  '팬 멈춤   · 펌프 작동     0.0   /   0.5 m/s',
  '팬 작동   · 펌프 작동     3.0   /   0.5 m/s'
];
export function evacuation(t,notes){
  const {sim,me,pal,S,F,hud,api,view,art,auto,mods,safe,ev,U,snd,shift,npc,put,follow,gather,
    say,lines,choose,wait,step,hints,hint,mission,visit,dial,animate,note,aff,take,found}=t;
  function* rest(){
    gather(); S.remote=false;F.saved=15;
    // 환기구와 배수 덮개 사이의 평평한 바닥. 집결대 첫 줄과 겹치지 않게 도윤도 옮긴다.
    put(1,75.65,20.5,'sit');put(5,74.42,21.48,'sit');put(22,76.37,23.25,'sit');
    mission('비상 대기 구역 · 야간 점검이 끝날 때까지 친구들 곁에서 쉬자.',
      ['하람이 챙겨 온 그림','리안 옆 빈자리'],
      ['하람이가 아까부터 나를 찾았대.','접은 종이를 들고 쪼그려 앉아 있어.','환기구 사다리 근처에서 하람을 찾아보자.']);
    yield* visit(5,'하람 옆에 쪼그려 앉기'); S.eye=-.45;
    yield* lines('대기실이 비좁아 통로까지 방석을 폈다. “겨울이 생각 좀 하게 두자.” 그 말에 다들 내 옆만 비워 뒀다.',
      '하람이가 접어 온 종이를 펴니 계란말이에 온도계가 꽂혀 있다. 급식이 몇 분 만에 식는지 둘이 재던 날이다.',
      [5,'그날 나 왜 네 옆에 앉았는지 아냐?'],[0,'딴 자리 없어서.'],[5,'그래서 오늘은 널 찾아다녔잖아. 자리 많은 날에도 옆에 앉으려고.']);
    if(F.edit)yield* say(5,'새로 올린 파일 들어 봐. 네 목소리랑 웃음, 다 뺐어.');
    let swaps=0;
    while(swaps<3){
      const k=yield* choose('swap',swaps?'하람이가 슬쩍 두 봉지를 다시 바꿔 놨다. 부스러기 소리가 또 내 쪽에서 난다.':'과자 두 봉지 중에 내 것만 잘그락거린다. 하람이 눈치를 보니 웃음을 참고 있다.',['몰래 바꿔 놓는다','그냥 먹는다']);
      if(k)break;
      swaps++;yield* say(5,['야, 다 들리거든?','또? 이번엔 좀 조용했다.','아, 됐다. 둘 다 부수자.'][swaps-1],'joy');
    }
    F.swaps=swaps; step(0); S.eye=0;
    yield* visit(1,'리안 곁에 쪼그려 앉기'); S.eye=-.43;
    yield* lines([1,'나 도윤이 한 대 때리면 좀 나을까 생각했는데 더 기분 나빠. 나도 막으라고 했잖아.'],
      [0,'전환 뒤 수치는 모두 정상 범위였습니다.'],[1,'너 나한테 존댓말 하지 마. 또 딴 거 얘기하려고.']);
    F.bench=yield* choose('bench','리안과 나 사이에 딱 한 사람이 들어갈 만큼 자리가 남았다.',['다 조용해졌을 때 좋았어','나는 아직 걔랑 밥 못 먹겠어','리안 쪽으로 조금 붙는다']);
    if(!F.bench)yield* lines([0,F.careful?'뒤에선 아무 소리도 안 났거든. 근데 난 그때 그게 좋았어.':'한 자리라고 보내니까 또 내 말만 기다리더라. 조금만 더 그랬으면 했어.'],
      '리안이 손끝으로 바닥을 톡, 톡 친다. 급식실에서 내가 말문이 막히면 식탁 밑으로 보내 주던 신호다. 더 말하지 않아도 돼.');
    else if(F.bench===1)yield* say(1,'건우야, 나도 여기서 먹을래. 저쪽은 네가 좀 갖다줘.');
    else {yield* say(1,'여기 있어도 돼? 말 안 시킬게.');yield* wait(2.6);yield* say(null,'어깨가 닿았다. 이번에는 둘 다 옆으로 비키지 않았다.');}
    aff(5,'빈자리에 앉은 두 사람');
    yield* lines(F.scarf?'리안이 돌려준 목도리 한쪽에 매듭이 생겼다.':'은채가 물컵 두 개를 두고 갔다.',
      '리안이 왼손 반장갑을 벗었다가 은채를 보고 도로 낀다. 오른손에는 나뭇가지 같은 줄이 생겼다.');
    S.eye=0;step(1);follow();S.power=.48;
  }
  function* pump(){
    mission('표시가 멎은 저류조 C. 수위, 면적, 마지막 수신 시각을 확인한다.',
      ['수면이 멎은 두 장면 찾기','사라진 60L 확인','통로와 집수정의 물 옮기기'],
      ['센서가 마지막으로 받은 시각과 영상의 시각이 달라.','두 수조의 바닥 면적을 확인해.','1㎡에 1cm가 물 10L야. A에서 줄어든 120L 중 B로 간 건 60L야.']);
    yield* say(null,'밤 11시. 선생님 수첩 맨 뒤에 동그라미 스물아홉 개와 네모 하나가 있다.');
    if(F.envelope)yield* say(6,'도윤이 쓴 인수증도 봐. 나는 또 네모네. 왜 나만 네모지?');
    yield* visit('valve','펌프실 기록 영상 열기');put(2,31.4,5.4);put(4,34.8,5.4);
    art.set('pump',33,3.94);
    yield* lines([2,'C 기록이 그대로면 그냥 빈 데로 빼.'],[4,'A가 3cm 내려갔어. B는 3cm 올랐고.'],[1,'카페칸에서 손 뗀 뒤에도 4초 더 봤잖아. 여기서도 조금 더 돌려 봐.']);
    yield* visit(2,'정전기로 마른 덮개에 종이띠 붙이기');
    sim.ents[2].stone='stat';ev('power',{e:sim.ents[2],id:'stat'});
    yield* visit(4,'자석으로 철제 축척자 회수하기');
    sim.ents[4].stone='mag';sim.ents[4].act=4;ev('power',{e:sim.ents[4],id:'mag'});
    yield* visit('valve','리안에게 첫 화면 맡기기',{act:'pal',r:2.1});
    yield* dial('surface','마지막 화면',.13,.90,.077,v=>{
      const sec=Math.round(v*15),steady=sec>=12;
      art.read('bars',{title:'시험 10초 + 잔물결',tag:sec+'초',max:1,
        values:[.8-.4*Math.min(1,v*1.5),.3+.4*Math.min(1,v*1.5),steady?.56:.46+.11*Math.sin(v*35)],
        labels:['A  4㎡','B  2㎡','C  6㎡'],hint:steady?'부표가 한 칸 올라왔다. E로 고정':'좌우로 감아 물결이 가라앉은 장면을 찾자'});
    },()=> '잔물결이 남았어. 10초 시험이 끝난 다음을 더 봐.');
    step(0);note('sensor');
    const units=yield* choose('volume','A 4㎡에서 3cm 낮아졌다. B 2㎡에는 3cm 올랐다. 10L 물판 몇 장이 더 남을까?',['전부 B로 갔다','여섯 장','열두 장'],1,true);
    if(units!==1){
      yield* say(4,'A는 열두 장. B에는 한 층에 두 장씩 세 층 들어가. 남은 걸 펼쳐 봐.');
      yield* visit([35.4,4.45,.8],'B의 바닥 면적 위에 물판 쌓기');
    }
    yield* visit([31.6,4.5,1.15],'C의 부표와 수신 시각 확인');
    yield* lines('10초 시험 시작 2초 전에 C의 신호가 끊겼다. 부표는 1cm 상승. 바닥 6㎡에 딱 60L다.',
      [4,'물은 다 찾았어. 다음엔 마지막으로 숫자 받은 시간부터 볼게.']);
    note('volume');step(1);
    if(F.plan===1||F.plan===2){
      yield* visit([34.3,4.65,1.1],F.plan===1?'가온이 돌린 영상과 덮개 맞추기':'가온의 확대 사진에서 시곗줄 대조');
      yield* lines(F.plan===1?'뒤집힌 글씨 방향을 맞추자 바닥의 홈이 이어졌다.':'시곗줄과 경첩 위치가 한 화면에 잡힌다.',
        'C5. 오 선생님이 한 사람을 부축해 낮은 문으로 들어간다. 돌아오는 모습은 없다.');
    }else{
      yield* visit([34.3,4.65,1.1],'L8 녹음과 펌프 정지 시각 포개기');
      yield* lines(['L8 녹음','두 사람 먼저 올라갑니다. 그다음에…'],
        F.plan===3?'태린이 못 들은 곳에 물음표를 남겼다. 가온의 사진에는 소매 한 장만 있다.':'준영과 가온이 기계 소리를 걷어 냈다. 두 사람이 누군지는 끝내 들리지 않았다.');
    }
    hints('C에는 330L 자리가 있어. A는 240L, B는 60L를 옮겨야 해.',
      '원래 갈라진 관으로 보내면 B가 다시 잠겨. C까지 이어 봐.','모형은 초당 12L. A 20초, B 5초를 각각 C에 연결해.');
    let a=0,b=0;
    while(!a||!b){
      const choice=yield* choose('pump','저류조 여유 '+tanks(a,b).C+'L · 다음 시험',['A → C'+(a?'  ✓':''),'B → C'+(b?'  ✓':''),'이전 분기 유지 · A → B와 C'],a?1:0,true);
      if(choice===2){yield* say(2,'발판 하나가 다시 잠겼어. 갈라지는 지점부터 되감자.'); continue;}
      if(choice?b:a){yield* say(4,'이미 목표선이야. 낮춰야 할 다른 곳을 보자.');continue;}
      const need=choice?5:20;
      yield* dial(choice?'pumpB':'pumpA',choice?'B 배수 시간':'A 배수 시간',.32,need/25,.019,v=>{
        const sec=Math.round(v*25), moved=sec*12;
        const rem=tanks(a,b).C-moved;
        art.read('bars',{title:(choice?'B · 60L':'A · 240L')+' → 저류조',tag:sec+'초  ×  12L/s',max:1,
          values:[a?.08:choice?.8:clamp(1-moved/240,.08,1),b?.08:choice?clamp(1-moved/60,.08,1):.68,clamp(1-rem/330,.06,1)],
          labels:['A','B','C 여유 '+rem+'L'],hint:'좌우 조절 · '+moved+'L 이동 예정 · E로 시험'});
      },v=>v<need/25?'아직 목표선보다 높아. 시간을 늘려.':'너무 많이 보내. 목표 부피에서 멈춰.');
      if(choice)b=need;else a=need;
    }
    art.clear(); step(2);note('rate');F.flow=tanks(a,b).C;
    yield* lines('300L가 옮겨지고 30L가 남았다. 예비 센서와 부표 일치. 자동 운전 뒤 별도 통행 확인이 들어온다.',
      [6,'잠깐. 거기 내 명찰. …쌤은 맨날 나만 반장이라고 네모 쳤거든.'],
      '하율이 잃어버렸다던 출석부를 꺼낸다. 빠진 한 명을 찾게 될까 봐 한 번도 못 폈다. 다온이 옆에서 같이 읽는다.',
      [2,'나래야. 미안해. 난 가만히 있으면 동생 찾으러 갈까 말까, 어른들 회의하던 것만 생각나.'],
      ['유나래','걔 이름이 뭐라 그랬지?'],'시온은 대답 대신 램프 선을 감기 시작했다.');
    take('log','운전 기록','▦');
  }
  function* q7(){
    S.power=.68;
    mission('팬과 펌프의 영향부터 구분하고 바닥까지 이어진 길을 확인하자.',
      ['같은 종이 두 장으로 비교','한 조건만 다른 기록 짝짓기','점검 거울 속 보행로 확인'],
      ['깃발의 길이와 무게가 달라.','같은 종이를 서로 바꿔 걸어 봐.','팬만 바뀌는 구간, 펌프만 바뀌는 구간을 골라.']);
    yield* visit('bigfan','환기실 · 도겸이 놓은 화살표 보기');
    put(16,11.36,5.4); art.set('wind',10,4.3);
    yield* lines('다음 날 새벽 5시 40분. 큰 천은 거의 수평으로 흔들린다. 반대쪽 작은 종이는 겨우 들썩인다.',[16,'센 쪽에 내 번호등으로 화살표 해 놨어.']);
    F.strong=(yield* choose('strong','내 번호등은 어디에 둘까?',['도겸의 표에 겹친다','미풍 쪽에 둔다','먼저 같은 종이를 가져온다']))===0;
    yield* visit([8.2,5.65,1.25],'같은 종이로 바꿔 걸기');
    yield* visit([11.8,5.65,1.25],'리안과 종이 교환',{act:'pal'});
    yield* say(1,'센 건 맞아. 그런데 그게 사람이 지나갈 수 있다는 뜻이야?');
    step(0);
    for(const i of [1,2]){
      const machine=i===1?'팬':'펌프';
      art.read('list',{title:'풍속계 · 굵은 선 / 가는 선',tag:machine+' 영향',rows,active:0,hint:'둘 다 멈춘 첫 구간과 비교 · E'});
      yield* visit('bigfan',machine+'만 바뀐 구간 찾아보기',{r:2.2});
      const selected=yield* choose('machine','정지 때 0.0 / 0.2 m/s. '+machine+'만 바뀐 기록은?',rows.slice(1),i-1,true);
      if(selected!==i-1)yield* say(1,selected===2?'둘 다 켜면 어느 쪽 때문인지 몰라.':'지금은 '+machine+'만 바뀌어야 해.');
      const values=i===1?[3,.2]:[0,.5];
      yield* animate(1.8,v=>art.read('bars',{title:machine+'만 작동',tag:'평균 m/s',max:3,values:[v*values[0],.2+(values[1]-.2)*v],labels:['굵은 선  '+values[0],'가는 선  '+values[1]],hint:i===1?'굵은 선만 3.0 증가':'가는 선만 0.3 증가'}));
      yield* wait(.75);
    }
    art.clear();step(1);note('airpath');
    yield* lines('굵은 선의 카메라를 끝까지 돌리자 같은 팬 뒤쪽이 나왔다. 찌그러진 귀퉁이까지 똑같다.','가는 선에는 펌프가 멈춰도 0.2m/s가 남았다.',[1,'사람은 어디 딛고 가?']);
    const rise=yield* choose('rise','두 틈 사이 점검 거울은 눈높이보다 5cm 위다.',['부양해서 E로 거울 기록','리안의 팔을 짚고 까치발 들기']);
    hints('바람 세기만 보고 움직이기엔 일러.','점검 거울의 두 줄 홈을 맞춰 봐.','처음처럼 유리선을 접고 반대편 카메라와 맞춰.');
    me.scd=me.act=0;
    yield* visit([12.5,5.25,1.6],rise?'리안과 거울 기록':'5cm 부양 뒤 E로 기록',{act:rise?'pal':'float',r:1.65});
    if(rise)S.eye=.05;
    yield* dial('mirror','두 줄 홈 포개기',.81,.29,.05,v=>art.read('meter',{title:'설비 복도 · 배수 덮개',tag:'시점 대조',value:v,zone:[.24,.34],read:'두 줄 홈의 겹침 '+Math.round(100*(1-Math.abs(v-.29)))+'%',hint:'좌우로 거울 그림을 접어 기준선에 맞춘다.'}),v=>v<.29?'조금 오른쪽으로.':'더 왼쪽에 끊어진 홈이 있어.');
    art.clear();S.eye=0;
    yield* visit(16,F.strong?'직접 내 화살표 옮기기':'도겸의 화살표 옮기기');
    yield* lines('같은 덮개에서 다시 이어진 두 줄이 사다리 밑까지 갔다. 통행 점검 완료.',
      [16,'화면 한 뼘만 내려 봐. 애들 뒤에서 밀리면 발 제일 먼저 꼬여.']);
    step(2);
  }
  function* bridge(){
    mission('마지막 두 이름이 비었다. 출발 쪽 카메라를 넘겨주고 리안과 건너자.',
      ['스물여덟 명 집결 확인','내가 남았다고 알리기','둘이 도착해 사다리 오르기'],
      ['아래쪽 집결대의 카메라를 도겸에게 넘겨 줘.','먼저 작은 걸음으로 앞으로 갈 속도를 얻어.','시작판에서 능력 버튼과 스페이스 중 하나를 눌러. 이동 의자를 골라도 돼.']);
    art.set('bridge',71.5,21.5); put(1,70.5,20.67);
    yield* visit([70.4,21.5,1.2],'출발 쪽 카메라를 낮추기');
    gather(true);F.saved=0;
    yield* animate(2.85,v=>{
      F.saved=Math.floor(28*v);
      art.read('meter',{title:'사다리 아래 · 직접 도착 확인',tag:'번호등 30',value:v,read:F.saved+'명 / 30명',hint:'두 이름이 남는다. 00 한겨울, 01 홍리안.'});
    });
    step(0);snd('creak');api.shake?.(.34); S.eye=-.55;
    yield* lines('운반판이 덜컥 멎는다. 웃음소리가 들린다. 휴대폰 화면은 멈춰 있다. 집결대 로운이 낸 헛웃음이었다.',
      [0,'너 먼저 가.'],[1,'너도 오지?'],[0,'…먼저 가도 돼.'],[1,'그니까 너도 오냐고.']);
    F.eyeContact=(yield* choose('eye','말을 하려는데 입이 안 떨어진다.',['나 아직 안 탔어','리안을 가만히 바라본다']))===1;
    if(F.eyeContact)yield* lines([1,'말 안 나오면 나 봐. …응. 알았어.'],'리안이 무전기에 대고 두 명 남았다고 말한다.');
    else yield* lines([0,'나 아직 안 탔어.'],'이번에는 단체방에서 아무도 웃지 않았다.');
    S.eye=0; step(1); art.read(null); pal.pose='hold'; pal.lookId=0;
    yield* lines('운반판이 완전히 멎고 확인등이 켜졌다. 옆에는 고정 보행판이 있다.','리안이 돌을 주머니에 넣고 반장갑을 벗는다. 손을 펴서 내 앞에 둔다.');
    const method=yield* choose('route','2.4m 앞에 건우가 서 있다.',['손을 잡고 같이 뜬다','혼자 뜨고 리안은 곁에서 걷는다','도겸에게 이동 의자를 부탁한다']);
    F.hand=method===0;F.chance=method===2;
    if(!F.hand)pal.pose=null;
    if(F.hand)yield* visit(1,'맨손으로 리안의 손 잡기',{r:2.1});
    if(F.chance){
      npc(16,{mode:'goto',x:70.52,y:22.45,keep:.5});
      yield* lines([16,'의자 가져왔어. 너 앉으면 내가 밀게.'],[1,'난 옆으로 걸어갈게.']);
      yield* visit([71,22.5,1.0],'이동 의자에 앉기'); S.eye=-.5;
    } else {
      yield* visit([70.62,21.48,.5],'시작판에서 한 걸음 준비',{r:1.1});
      if(F.hand){me.pose='hold';pal.pose='hold';}
      me.scd=me.act=0;
      yield* visit([71.5,21.5,.55],'한 걸음 내딛고 부양',{r:1.1,act:'float',autoRise:true});
      if(Math.hypot(me.c.mx,me.c.my)<.08){
        yield* lines([1,'야.'],[0,'어.'],[1,'…우리 뭐 하냐. 바닥을 한 번 밀어야지.','joy']);
        me.scd=me.act=0;
        yield* visit([71.5,21.5,.42],'발끝으로 시작판 밀기',{r:1.15});
        sim.power(me);
      }
    }
    npc(1); S.lock=true; view.yaw=.025; view.pitch=-.16;
    if(F.hand){pal.stone='float';S.eye=-.025;}
    const duration=4, start=71.5;
    let elapsed=0;
    while(elapsed<duration){
      const x=start+m(.8*elapsed), z=F.chance?22.61:21.5;
      shift(me,x,z);shift(pal,x+.08,F.chance?21.48:20.65);
      if(F.chance)shift(sim.ents[16],x-.85,z);
      else me.act=duration-elapsed;
      if(F.hand)pal.act=me.act;
      art.read('meter',{title:F.chance?'고정 보행판':F.hand?'2.5cm씩 · 함께':'5cm · 옆에서 걷기',tag:'끝판까지 3.2m',
        value:elapsed/duration,zone:[.75,1],read:(elapsed*.8).toFixed(1)+' m',left:'출발',right:'착지',hint:'건우가 가방을 받으러 손을 내민다.'});
      yield; elapsed+=S.dt;
    }
    shift(me,start+m(3.2),F.chance?22.61:21.5);
    pal.stone='cold';pal.act=me.act=0;S.eye=0;S.lock=false;art.clear();note('inertia');
    if(F.hand)yield* lines([1,'…2.5cm.'],[0,'2.5cm.'],[1,'손 놔도 돼. …아니, 좀 이따 놔.','shy']);
    else yield* say(1,'우리 둘 다 여기 있어. 내 옆에 겨울이도 왔어.');
    aff(6,'함께 도착했다');me.pose=pal.pose=null; follow();
    put(13,78.6,22.52);put(22,78.2,20.65);
    yield* visit('ladder','사다리 아래에서 마지막 두 이름 확인',{r:2.25});
    yield* lines([13,'마지막 사람 발 보여?'],[22,'어. 여기.'],'도윤이 민서에게 화면을 돌려 준다. 두 줄이 채워졌다. 30명.');
    ev('rollcall',{count:30});step(2);U('fade',1,.8);yield* wait(1.05);
  }
  function* ending(){
    S.lock=true; S.ending=true; S.power=1; hud.quest=null; hud.steps=[]; hud.saved=F.saved=28;
    U('fade',0,.55);snd('creak');
    put(10,78.68,21.6,'sit');put(1,76.8,20.1);put(5,76.1,22.6);
    yield* lines('06시 29분. 해치 앞 전실. 은결이가 벽에 기대 다시 졸고 있다.',
      F.promise?[0,'은결아. 깨워 주기로 했잖아.']:[5,'이제 일어나자. 은결아.'],
      F.broadcast?'하람이 마이크를 켠다. “2학년 3반, 해치 앞으로 모여 주세요.” 출발 방송 일곱 번 만에 처음으로 웃는 애가 없다.':'은결이 자기 몫의 두 사람을 깨운 뒤 겨울을 한 번 더 흔든다.',
      '내 번호등이 뒤집힌다. 민서가 덮개 안쪽에 적은 내 이름이 거꾸로 보인다.',
      '06시 30분. 리안이 문을 조금 열었다가 닫는다. 세 번이나 입으로 잠깐, 한다.',
      [0,'누구 기다려?'],[1,'은결이.'],[0,'깼어.'],[1,'걔 지금 엄마한테 전화할 거라고 그랬단 말이야.']);
    yield* visit('ladder','리안과 문을 밀어 열기',{r:2.6});
    S.lock=true; safe(mods().world,'setHatch',true);snd('hatch');U('fade',1,.84);yield* wait(1);
    const data={title:'나 아직 안 탔어',saved:28,total:28,aff:F.aff,notes:found.size,noteTotal:notes.length,time:Math.round(F.time),hints:F.hints};
    api.ending(data);U('fade',0,1.8);yield* wait(3.25);
    yield* lines('발치에 빨간 운동화 한 짝. 끊어진 고가도로. 움직이지 않는 도시.',
      '그리고 그 위에, 반쯤 부서진 달.',
      F.broadcast?[0,'은결아, 여섯 시 반이야. 우리 다 왔어. 문 앞까지.']:[0,'다음 사람. …한겨울.']);
    yield* choose('back','문 앞에서 한 걸음 물러난 리안이 뒤를 돌아본다.',['반 전체가 볼 수 있게 네 걸음 물러난다']);
    yield* lines('능선 아래 객차 번호가 보인다. 내가 놓친 열차다.',[1,'한겨울.'],[0,'어.'],[1,'우리 집 가는 쪽이 어디였지.']);
    yield* choose('surface','1부 끝 · 서른 명이 터널을 나왔다.',['2부로 · 부서진 달 아래']);
    hud.talk=false;hud.hot=null;S.lock=true;
    if(api.surface)api.surface({...F,time:Math.round(F.time)});
    else api.result(data);
  }
  return {rest,pump,q7,bridge,ending};
}
