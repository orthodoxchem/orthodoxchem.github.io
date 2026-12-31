// 전환 뒤 개인 장면, 물과 바람, 마지막 두 사람의 실시간 이동.
import { clamp, m } from './const.js';

export const tanks = (a,b) => ({ A:240-12*a, B:60-12*b, C:330-12*(a+b) });
export function landingCount(n){
  return {overhead:true,title:'사다리 아래 · 도착 확인',tag:'구조등 신호',value:n/30,read:n+'명 / 30명',
    hint:n===28?'출발 쪽에 남은 두 사람  ·  한겨울, 홍리안':'도착한 친구들의 구조등이 하나씩 켜진다.'};
}
const rows=[
  '팬 멈춤   · 펌프 멈춤     0.0   /   0.2 m/s',
  '팬 작동   · 펌프 멈춤     3.0   /   0.2 m/s',
  '팬 멈춤   · 펌프 작동     0.0   /   0.5 m/s',
  '팬 작동   · 펌프 작동     3.0   /   0.5 m/s'
];
export function evacuation(t,notes,knock){
  const {sim,me,pal,S,F,hud,api,view,art,auto,mods,safe,ev,U,snd,shift,npc,put,follow,gather,
    say,lines,choose,wait,step,hints,hint,mission,visit,dial,animate,note,aff,take,found}=t;
  function* rest(){
    gather(); S.remote=false;F.saved=15;
    // 환기구와 배수 덮개 사이의 평평한 바닥. 집결대 첫 줄과 겹치지 않게 도윤도 옮긴다.
    put(1,75.65,20.5,'sit');put(5,74.42,21.48,'sit');put(22,76.37,23.25,'sit');
    mission('비상 대기 구역 · 야간 점검이 끝날 때까지 친구들 곁에서 쉬자.',
      ['하람과 대화','리안 옆 빈자리'],
      ['하람이가 아까부터 나를 찾았대.','과자 봉지를 들고 네 옆에 있어.','환기구 사다리 근처에서 하람을 찾아보자.']);
    yield* visit(5,'하람 옆에 쪼그려 앉기'); S.eye=-.45;
    yield* lines('통로까지 사람이 찼다. 하람이가 내 옆에 과자 두 봉지를 내려놨다.',
      [5,'아까 애들 앞에서 네 목소리 틀 때… 난 네가 같이 웃은 줄 알았어.'],
      [0,'내가 화냈으면 그것도 찍었을 거잖아.']);
    if(F.edit)yield* say(5,'응. 미안해. 네가 빼 달라고 한 데 다 뺐어. 원본은 너한테만 보낼게.');
    else yield* say(5,'…그랬을 것 같아. 미안해. 이제 찍기 전에 물어볼게.');
    F.swaps=yield* choose('swap','하람이가 부서지지 않은 봉지를 내 쪽에 놓았다.',['반씩 나눠 먹는다','나중에 먹으려고 챙긴다']);
    yield* say(5,F.swaps?'물도 같이 챙겨. 밤에 여기 추워진대.':'넌 손이 왜 이렇게 차냐. 여기 좀 더 들어와.');
    step(0); S.eye=0;
    yield* visit(1,'리안과 대피실 상태 확인하기'); S.eye=-.43;
    yield* lines([1,'도윤이가 문 막은 거, 처음엔 내가 시켰어. 다시 열라는 문자가 처음부터 제대로 갔으면 어땠을까.'],
      [0,'걔가 민서를 보고도 문을 닫은 건 걔가 한 거야.'],
      [1,'근데 내가 거기 있었으면 바로 열어 줬을까? 아까부터 그 생각이 안 멈춰.']);
    F.bench=yield* choose('bench','금속판이 울릴 때마다 리안이 어깨를 움츠린다.',['나도 무서웠다고 말한다','아직 도윤이를 못 보겠다고 한다','잠깐 말없이 같이 있는다']);
    if(!F.bench)yield* say(0,F.careful?'나도 5호차 쪽만 봤어. 뒤에 몇 명인지 듣기가 무서웠어.':'나도 한 자리 남는다고 보냈잖아. 그 말 때문에 문을 닫을 줄 몰랐어.');
    else if(F.bench===1)yield* say(1,'알았어. 당분간 도윤이한텐 내가 얘기할게.');
    else yield* lines('리안이가 숨을 들이쉴 때마다 내 손전등 빛이 조금씩 오르내렸다. 한참 지나서야 떨림이 멎었다.');
    aff(5,'같이 버틴 밤');
    yield* lines(F.scarf?'목도리 사이로 리안이의 손이 보였다. 손등에 하얀 줄이 번져 있었다.':'리안이 컵을 떨어뜨렸다. 손등에 하얀 줄이 번져 있었다.',
      [1,'아직 손가락에 느낌이 없어. 당분간 그 돌 못 쓰겠어.'],
      [6,'겨울아, 물이 다시 차! 사다리 아래 발판이 벌써 반이나 잠겼어.']);
    S.eye=0;step(1);follow();S.power=.48;
  }
  function* pump(){
    mission('표시가 멎은 저류조 C. 수위, 면적, 마지막 수신 시각을 확인한다.',
      ['수면이 멎은 두 장면 찾기','사라진 60L 확인','통로와 집수정의 물 옮기기'],
      ['센서가 마지막으로 받은 시각과 영상의 시각이 달라.','두 수조의 바닥 면적을 확인해.','1㎡에 1cm가 물 10L야. A에서 줄어든 120L 중 B로 간 건 60L야.']);
    yield* say(null,'밤 11시. 출구로 가려면 물에 잠긴 통로 두 곳을 비워야 한다. 펌프실 지도에 A와 B라고 적혀 있다.');
    if(F.envelope)yield* say(6,'도윤이가 준 인수증 뒤에 점검 기록 번호가 있어. 그 영상부터 보자.');
    yield* lines([2,'멈춘 데는 넘기자. 지금도 계속 물이 차고 있어.'],['유나래의 무전','잠깐만. 화면이 멈춘 게 언제부터인지 먼저 봐야지.']);
    yield* visit('valve','펌프실 기록 영상 열기');put(2,31.4,5.4);put(4,34.8,5.4);
    art.set('pump',33,3.94);
    yield* lines([4,'물은 C에 모아야 돼. 근데 화면에선 아까 시험할 때도 C 수위가 그대로야.'],[2,'A가 3cm 내려가고 B가 3cm 올랐으니까 전부 B로 간 거 아냐?'],[1,'잠깐, 두 통로 폭이 달라. 수위 말고 물이 얼마나 옮겨 갔는지 보자.'],[0,'영상에 기준선을 표시하고 자를 대 볼게. 저기 종이랑 자 좀 줘.']);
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
    const units=yield* choose('volume','1㎡에 물 1cm는 10L다. A에서 120L가 빠졌고 B에는 60L가 찼다. 나머지는?',['전부 B로 갔다','60L가 더 있다','120L가 더 있다'],1,true);
    if(units!==1){
      yield* say(4,'빠진 120L에서 B에 들어간 60L를 빼 봐.');
      yield* visit([35.4,4.45,.8],'B의 바닥 면적 위에 물판 쌓기');
    }
    yield* visit([31.6,4.5,1.15],'C의 부표와 수신 시각 확인');
    yield* lines('10초 시험 시작 2초 전에 C의 신호가 끊겼다. 부표는 1cm 상승. 바닥 6㎡에 딱 60L다.',
      [4,'화면이 멈춘 거였어. 실제로는 C에도 물이 들어갔어.']);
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
    yield* lines([4,'C에 남은 공간은 330리터야. 펌프는 1초에 12리터씩 옮겨.'],[0,'A에서 240리터, B에서 60리터. 통로 하나씩 모형으로 먼저 해 보자.']);
    hints('C에는 330L 자리가 있어. A는 240L, B는 60L를 옮겨야 해.',
      '원래 갈라진 관으로 보내면 B가 다시 잠겨. C까지 이어 봐.','모형은 초당 12L. A 20초, B 5초를 각각 C에 연결해.');
    let a=0,b=0;
    while(!a||!b){
      const choice=yield* choose('pump','저류조 여유 '+tanks(a,b).C+'L · 다음 시험',['A → C'+(a?'  ✓':''),'B → C'+(b?'  ✓':''),'이전 분기 유지 · A → B와 C'],a?1:0,true);
      if(choice===2){yield* say(2,'발판 하나가 다시 잠겼어. 갈라지는 지점부터 되감자.'); continue;}
      if(choice?b:a){yield* say(4,'이미 목표선이야. 낮춰야 할 다른 곳을 보자.');continue;}
      const need=choice?5:20;
      yield* dial(choice?'pumpB':'pumpA',choice?'B 배수 시간':'A 배수 시간',.32,need/25,.019,v=>{
        const sec=Math.round(v*25), moved=12*Math.min(sec,need);
        const rem=tanks(a,b).C-moved;
        art.read('bars',{title:(choice?'B · 60L':'A · 240L')+' → 저류조',tag:sec+'초  ×  12L/s',max:1,
          values:[a?.08:choice?.8:clamp(1-moved/240,.08,1),b?.08:choice?clamp(1-moved/60,.08,1):.68,clamp(1-rem/330,.06,1)],
          labels:['A','B','C 여유 '+rem+'L'],hint:sec>need?'목표 수위 도달 후 '+(sec-need)+'초 초과 · 시간을 줄여 봐':'좌우 조절 · '+moved+'L 이동 예정 · E로 시험'});
      },v=>v<need/25?'아직 목표선보다 높아. 시간을 늘려.':'목표 수위에 닿은 직후에 멈춰야 해.');
      if(choice)b=need;else a=need;
    }
    art.clear(); step(2);note('rate');F.flow=tanks(a,b).C;
    yield* lines('펌프가 멎자 물에 잠겨 있던 발판이 드러났다. 틈에 반장 명찰과 출석부가 끼어 있었다.',
      [6,'저게 왜 거기… 선생님이 마지막까지 들고 계셨는데.'],
      '하율이가 젖은 출석부에서 명찰을 떼어 냈다. 떨리는 손을 다온이가 받쳐 줬다.',
      [2,'나래야, 아까 네가 보자는 거 그냥 넘기려고 해서 미안해. 동생 잃어버린 날에도 어른들이 한참 회의만 했거든.'],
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
    yield* lines('새벽 5시 40분. 물이 빠진 길이 두 갈래로 나뉜다. 한쪽 천은 세게 펄럭이고, 다른 쪽 종이는 살짝 떨릴 뿐이다.',[16,'센 쪽에 내 번호등으로 화살표 해 놨어.']);
    F.strong=(yield* choose('strong','내 번호등은 어디에 둘까?',['도겸의 표에 겹친다','미풍 쪽에 둔다','먼저 같은 종이를 가져온다']))===0;
    yield* visit([8.2,5.65,1.25],'같은 종이로 바꿔 걸기');
    yield* visit([11.8,5.65,1.25],'리안과 종이 교환',{act:'pal'});
    yield* say(1,'밖에서 들어온 바람일까? 펌프나 환풍기가 만든 바람이면 막다른 길일 수도 있어.');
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
    mission('운반판 건너편에 사다리가 있다. 출발 쪽 카메라를 넘겨주고 리안과 건너자.',
      ['스물여덟 명 집결 확인','내가 남았다고 알리기','둘이 도착해 사다리 오르기'],
      ['아래쪽 집결대의 카메라를 도겸에게 넘겨 줘.','먼저 작은 걸음으로 앞으로 갈 속도를 얻어.','시작판에서 능력 버튼과 스페이스 중 하나를 눌러. 이동 의자를 골라도 돼.']);
    art.set('bridge',71.5,21.5); put(1,70.5,20.67);
    yield* visit([70.4,21.5,1.2],'출발 쪽 카메라를 낮추기');
    gather(true);F.saved=0;
    // 숫자가 멈춘 뒤 안내문을 읽는 동안에도 이동·지도·이름표를 다시 켜지 않는다.
    S.lock=true;S.counting=true;
    yield* animate(2.85,v=>{
      F.saved=Math.floor(28*v);
      art.read('meter',landingCount(F.saved));
    });
    yield* wait(.9);
    art.read(null);S.counting=false;
    step(0);snd('creak');api.shake?.(.34); S.eye=-.55;
    yield* lines('운반판이 멎더니 출발 경보가 울렸다. 반대편에서 누가 덮개를 내리기 시작했다.',
      ['도겸의 무전','다 건넜어? 뒤에 누구 남았어?'],[1,'아직 둘! …무전기 왜 이래. 우리 목소리 안 나가!']);
    F.eyeContact=(yield* choose('eye','무전기에 빨간불이 들어왔다가 꺼졌다.',['덮개가 닫히기 전에 소리친다','리안에게 손짓으로 알린다']))===1;
    if(F.eyeContact)yield* lines([1,'내가 불 비출게. 저쪽에서 우릴 보게 해 줘.']);
    else yield* lines([0,'나 아직 안 탔어!'],'기계음에 내 목소리가 묻혔다. 이번에도 아무도 못 들었다.');
    if(F.firstVoice===1||F.quiet){
      yield* visit([70.38,21.48,.5],'운반판 바닥을 세 번 두드리기',{r:1.65});
      yield* knock();
      yield* lines(['유찬의 무전','멈춰! 지금 바닥에서 세 번 울렸어. 3호차에서 들은 그거야.'],['민서의 무전','겨울아, 너지? 보인다. 거기서 기다려!']);
    }else{
      yield* visit([70.4,21.5,1.2],'출발 카메라에 손전등 세 번 비추기',{r:1.65});
      yield* animate(1.48,v=>{S.power=v<1&&(3*v)%1<.44?.86:.29;});S.power=.48;
      yield* lines(['민서의 무전','덮개 올려! 지금 저기서 세 번 비췄어. 내가 짐 밑에서 두드렸던 것처럼.'],['유찬의 무전','거기 두 명 보여. 도겸아, 다시 열어!']);
    }
    S.eye=0; step(1); art.read(null); pal.pose='hold'; pal.lookId=0;
    yield* lines('덮개가 다시 열렸다. 움직임이 멎은 판에 낮은 이음새가 솟았다. 옆에는 의자가 지나는 경사로가 있다.','리안이의 찬 손이 내 팔을 붙들었다. 카페칸에서 발이 떠올랐을 때처럼.');
    const method=yield* choose('route','길이 2.4m인 운반판 너머에서 건우가 기다린다.',['손을 잡고 같이 뜬다','혼자 뜨고 리안은 곁에서 걷는다','도겸에게 이동 의자를 부탁한다']);
    F.hand=method===0;F.chance=method===2;
    if(!F.hand)pal.pose=null;
    if(F.hand)yield* visit(1,'맨손으로 리안의 손 잡기',{r:2.1});
    if(F.chance){
      const helper=sim.ents[16];
      npc(16);helper.pose='hold';helper.lookId=0;S.lock=true;
      yield* say(16,'거기 있어! 경사로로 의자 가져갈게.');
      S.lock=true;
      helper.pose='pushChair';helper.lookId=-1;
      const chairSpot={x:77.9,y:22.98,pose:'sit'};
      S.focus=chairSpot;
      yield* animate(3.15,v=>{
        const x=77.05-6.4*v*v*(3-2*v);
        shift(helper,x,22.98,0);
        helper.vx=-6.4*6*v*(1-v)/3.15;
        chairSpot.x=x+.85;
        art.chair?.(x+.85,22.98);
      });
      helper.vx=0;S.focus=null;S.lock=false;
      yield* lines([16,'이제 앉아. 내가 뒤에서 밀게.'],[1,'난 옆에서 잡아 줄게.']);
      yield* visit([71.5,22.98,.7],'경사로 앞 이동 의자에 앉기',{r:1.16});
      me.pose='chair';S.lock=true;S.transport=true;helper.pose='pushChair';
      const x0=me.x,z0=me.y;
      yield* animate(.54,v=>{S.eye=-.5*v;shift(me,x0+(71.5-x0)*v,z0+(22.98-z0)*v);});
    } else {
      yield* visit([70.62,21.48,.5],'시작판에서 한 걸음 준비',{r:1.1});
      if(F.hand){me.pose='hold';pal.pose='hold';}
      me.scd=me.act=0;
      yield* visit([71.5,21.5,.55],'한 걸음 내딛고 부양',{r:1.1,act:'float',autoRise:true});
      if(Math.hypot(me.c.mx,me.c.my)<.08){
        yield* lines([0,'발은 떴는데 앞으로 안 가.'],[1,'내려오면 먼저 바닥을 밀어. 그다음에 떠야 돼.','fear']);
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
      const x=start+m(.8*elapsed), z=F.chance?22.98:21.5;
      shift(me,x,z);shift(pal,x+.08,F.chance?23.65:F.hand?20.65:22.97);
      if(F.chance){shift(sim.ents[16],x-.85,z);sim.ents[16].vx=m(.8);art.chair?.(x,z);}
      if(!F.hand)pal.vx=m(.8);
      if(!F.chance)me.act=duration-elapsed;
      if(F.hand)pal.act=me.act;
      art.read('meter',{overhead:true,title:F.chance?'경사로 · 이동 의자':F.hand?'함께 부양 · 각 2.5cm':'혼자 부양 · 5cm',tag:'총 3.2m',
        value:elapsed/duration,zone:[.75,1],read:(elapsed*.8).toFixed(1)+' m',left:'출발',right:'도착',
        hint:elapsed>=3?'끝판에 닿았다. 건우가 손을 내민다.':(F.chance?'경사로':'운반판')+' 2.4m를 지나면 끝판이 0.8m 남는다.'});
      yield; elapsed+=S.dt;
    }
    shift(me,start+m(3.2),F.chance?22.98:21.5);
    pal.vx=0;
    if(F.chance){
      sim.ents[16].vx=0;
      yield* animate(.48,v=>{S.eye=-.5*(1-v);shift(me,start+m(3.2)+.52*v,22.98);});
      sim.ents[16].pose=null;me.pose=null;S.transport=false;
    }
    pal.stone='cold';pal.act=me.act=0;S.eye=0;S.lock=false;art.clear();note('inertia');
    if(F.hand)yield* lines([1,'넘었어? 내 발끝에 뭐 닿았는데.'],[0,'응. 반씩 떠도 넘었어. 건우야, 뒤에 판 좀 잡아 줘.']);
    else yield* say(1,'우리 둘 다 여기 있어. 내 옆에 겨울이도 왔어.');
    aff(6,'함께 도착했다');me.pose=pal.pose=null; follow();
    put(13,78.6,22.52);put(22,78.2,20.65);
    yield* visit('ladder','사다리 아래에서 덮개 닫아도 된다고 알리기',{r:2.25});
    yield* lines([13,'겨울이랑 리안이도 넘어왔어?'],[22,'응. 여기, 둘 다 보여.'],'도윤이 민서에게 화면을 돌려 준다. 마지막 불 두 개가 켜진다. 30명.');
    ev('rollcall',{count:30});step(2);U('fade',1,.8);yield* wait(1.05);
  }
  function* ending(){
    S.lock=true; S.ending=true; S.power=1; hud.quest=null; hud.steps=[]; hud.saved=F.saved=28;
    shift(me,77.45,21.5,-1.57);view.yaw=me.dir;view.pitch=-.035;
    U('fade',0,.55);snd('creak');
    put(10,78.68,21.6,'sit');put(1,76.8,20.1);put(5,76.1,22.6);
    yield* lines('오전 6시 29분. 사다리 위로 찬바람이 샌다. 은결이가 벽에 기대 꾸벅꾸벅 졸고 있다.',
      F.promise?'주머니에서 알람이 울렸다. 어제 은결이랑 맞춰 둔 시간이다.':'휴대폰 시계가 6시 30분으로 바뀌었다.',
      F.promise?[0,'은결아, 여섯 시 반이야.']:[5,'은결아. 일어나 봐. 우리 이제 나갈 수 있어.'],
      [10,'…왔어? 구조대?'],[0,'아직. 우리가 출구를 찾았어.']);
    sim.ents[10].pose=null;
    if(F.broadcast)yield* lines('하람이가 마이크를 켰다. 이번엔 녹음된 내 목소리가 아니었다.',
      [5,'다들 들려? 우리 서른 명 다 올라왔어. 지금부터 문 열게.']);
    else yield* lines('은결이가 옆에 기댄 두 아이를 깨웠다. 그 애들이 다시 옆 사람의 어깨를 흔들었다.',
      [10,'내 쪽은 다 깼어. 문 열어도 돼.']);
    yield* lines('고개를 숙이자 목에 걸린 구조등이 뒤집혔다. 덮개 안쪽에 민서가 꾹꾹 눌러 쓴 내 이름. 한겨울.',
      [1,'잠깐만. 은결아, 폰 이리 줘 봐. 네 손 너무 떨려.'],
      [10,'엄마한테… 나 나왔다고, 그거 한마디만 할 건데.'],
      [1,'응. 문 열면 다시 걸어 보자. 겨울아, 저쪽 손잡이 좀 잡아 줘.']);
    yield* visit('ladder','리안과 문을 밀어 열기',{r:2.6});
    S.lock=true; safe(mods().world,'setHatch',true);snd('hatch');U('fade',1,.84);yield* wait(1);
    const data={title:'나 아직 안 탔어',saved:28,total:28,aff:F.aff,notes:found.size,noteTotal:notes.length,time:Math.round(F.time),hints:F.hints};
    api.ending(data);U('fade',0,1.8);yield* wait(3.25);
    yield* lines('발치에 빨간 운동화 한 짝. 끊어진 고가도로. 움직이지 않는 도시.',
      '그리고 그 위에, 반쯤 부서진 달.',
      '은결이가 귀에 댄 휴대폰을 내렸다. 통화 연결음조차 들리지 않았다.');
    yield* choose('back','문 앞에서 한 걸음 물러난 리안이 뒤를 돌아본다.',['반 전체가 볼 수 있게 네 걸음 물러난다']);
    yield* lines('능선 아래 멈춰 선 열차. 어제 아침 우리가 놓친 첫차와 번호가 같다. 창 하나에서 불빛이 세 번 깜빡였다.',[1,'겨울아. 방금 봤어?'],[0,'응. 저쪽에도 누가 있나 봐.'],[1,'근데… 우리 집은 어느 쪽이야?']);
    yield* choose('surface','1부 끝 · 서른 명이 터널을 나왔다.',['2부로 · 부서진 달 아래']);
    hud.talk=false;hud.hot=null;S.lock=true;
    if(api.surface)api.surface({...F,time:Math.round(F.time)});
    else api.result(data);
  }
  return {rest,pump,q7,bridge,ending};
}
