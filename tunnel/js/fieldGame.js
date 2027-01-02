import {cases,allyLines} from './relayCases.js';
import {createLab,labPreset} from './fieldLab.js';
import {mirrorRescue,alignRescue} from './mirrorRescue.js';
import {encounter,beginWork,cooperate} from './rescue.js';
import {nightWatches} from './nightWatch.js';
import {makeMap,startField,move,take,side,goal,items,alternative,followLead} from './fieldRoute.js';
import {mountain} from './evidenceMountain.js';
import {coast} from './evidenceCoast.js';
import {signal} from './evidenceSignal.js';
import {floorFor,refreshFloor,playFloor} from './fieldFloor.js';
const investigations={...mountain,...coast,...signal};
// 회상에서 예전 여정을 다시 읽을 때 최근 재도전으로 대사가 바뀌지 않게 한다.
function replyFor(r,record){
  if(r.reply)return r.reply;
  const pond=(record.latest?.[5]||record.days[4])?.facts?.['5-2']?.fact;
  if(r.day===6&&r.pick===1&&pond==='handle')
    return '겨울 “어제 발판도 내가 들어 올렸잖아. 이번엔 내가 잡을게. 넌 좀 앉아.”';
  return cases[r.day-1].options[r.pick].reply;
}

// 그날 첫 보급품의 안주머니. 본편의 길찾기에 필요한 사실은 가방 없이도 얻는다.
export const pockets=[
  ['일회용 카메라','플래시가 터지자 도윤이 귀를 막았다. 나도 그랬다. 서로 모른 척하고 두 번째 사진은 플래시를 끄고 찍었다.'],
  ['식은 손난로','비닐에 볼펜으로 쓴 사용 시간이 적혀 있다. 그 옆 작은 글씨. “시온아, 양말 마르기 전에 신지 마.” 리안이 자기 양말을 슬쩍 벗었다.'],
  ['다리 밑에서','가방 안쪽에 테이프로 붙여 둔 짧은 연필. 도윤은 난간에 우리 이름을 쓰려다 손을 멈췄다. “앞장서서 갔다고 쓰면 기다리는 줄 알잖아.” 우리는 지나간 시각만 적었다.'],
  ['두 개에 천 원','젖은 영수증에 남은 글자는 그것뿐이었다. 민서가 말했다. “은결이는 꼭 이런 거 사. 하나만 필요해도. 남는 거 나 주려고.”'],
  ['흙 묻은 장갑','짝이 안 맞았다. 둘 다 왼손이었다. 도윤이 한 짝을 뒤집어 오른손에 끼웠다. 민서가 나머지 한 짝을 가져가 도윤의 빈손에 끼워 줬다.'],
  ['물 한 모금','리안이 병뚜껑을 못 돌렸다. 내가 손을 내밀자 병을 등 뒤로 감췄다. “또 얼까 봐 그래.” 나는 뚜껑만 열고 병은 돌려줬다.'],
  ['녹슨 동전','우리는 동전 하나를 네 번 던졌다. 앞면이 나오면 내일 배가 올 거라고 정해 놓고. 네 번째에도 뒷면이 나왔다. 민서는 손바닥으로 동전을 뒤집었다.'],
  ['비상용 이어폰','한쪽만 소리가 났다. 넷이 돌아가며 같은 여덟 마디를 들었다. 도윤 차례가 조금 길었다. 아무도 빨리 달라고 하지 않았다.'],
  ['집에 가는 표','누군가 승차권 뒷면에 갈아탈 곳을 세 번 고쳐 썼다. 마지막 줄은 길 안내가 아니었다. “엄마 나 안 잃어버렸어. 길이 바뀐 거야.”'],
  ['볼펜 한 자루','병원 대기실에서 엄마 번호를 적는데 끝 두 자리가 생각이 안 났다. 손에서 펜을 빼자 거짓말처럼 떠올랐다. 내가 우는 동안 리안이 받아 적었다.'],
  ['빈 녹음','무전기 녹음 버튼을 눌렀다. “엄마.” 다음 말이 안 나왔다. 나중에 들어 보니 옆에서 셋이 조용히 숨을 쉬고 있었다. 지우려다 저장했다.'],
  ['선반의 열쇠','도윤이 열쇠를 돌리고도 문 앞에서 비켜서지 않았다. “저날도 이렇게 열렸어. 내가 다시 닫았어.” 민서가 먼저 문턱을 넘었다. “알아. 이번엔 네가 열었어.”'],
  ['김 서린 창','가방에서 천을 꺼내려는데 민서가 내 손을 잡았다. 창에 낀 김 위로 커다란 하트를 그리고 금을 쫙 그었다. 맞은편에서 은결이가 배를 잡고 웃었다.'],
  ['필름 한 장','한 장 남은 필름을 꺼냈다. “또 단체 사진이야?” 도윤이 고개를 저었다. “이번엔 찍어 준 사람 찍자.” 선생님께 드릴 사진은 우리가 찍기로 했다.']
];

export function getRecord(store){
  const r=store.get('field14',null);
  // 옛 저장의 단서에도 수학여행 당일 오후 출발 시각을 쓴다. 다음 날 숙직실 개방은 오전이다.
  if(r?.v===1&&Array.isArray(r.days)){
    for(const run of [r.active,...r.days.slice(0,3),r.latest?.[1],r.latest?.[2],r.latest?.[3]]){
      for(const id of ['1-6','2-5','3-1']){
        const f=run?.facts?.[id];
        if(typeof f?.memory==='string'&&f.memory.includes('07:'))f.memory=f.memory.replaceAll('07:','17:');
      }
    }
  }
  return r?.v===1&&Array.isArray(r.days)&&r.days.length<=14?r:
    {v:1,days:[],active:null,best:{},elapsed:0};
}
export function fieldTitle(store){
  const r=getRecord(store),a=r.active;
  if(!a&&!r.days.length&&r.surge?.v===1)return '1일차 · 해치 위 물살';
  if(!a&&r.watchDay&&r.watches?.[r.watchDay])return r.watchDay+'일 밤 · 이어하기';
  return a?a.day+'일차 · '+(a.site+1)+'/6':r.days.length===14?'구조 기록':r.days.length?(r.days.length+1)+'일차':'14일 생존';
}
function restore(map,a){
  const f=a.field;
  if(!f||!Array.isArray(f.tiles)||f.tiles.length!==map.h||!f.tiles.every(r=>typeof r==='string'&&r.length===map.w)||
     !Array.isArray(f.visited)||!f.tiles[f.z]?.[f.x]||goal(map,f)!==f.focus||!(f.limit>0)||!(f.spent>=0))return null;
  const field={...f,level:map.level};
  if(field.detour&&field.visited.includes('P'))field.detour=false;
  return field;
}
export function expedition(store){
  let record=getRecord(store),a=record.active,chapter,brief,map,s,lab=null,kind,station;
  function save(){
    if(a&&s){record.mode=s.mode;refreshFloor(map,s,a,facts);const {level,...data}=s;a.field=data;}
    record.active=a;store.set('field14',record);
  }
  const key=()=>a.day+'-'+(a.site+1);
  const eastAhead=()=>facts()['13-6']?.fact==='eastFirst';
  function crossing(){
    const g=facts()['13-6'];
    if(!['westFirst','eastFirst'].includes(g?.fact))return '서관의 마지막 줄이 확인소에 도착했다.';
    const t=m=>'06:0'+m;
    return '운전 기록  서관 '+t(g.westAt)+' 개방 · 동관 '+t(g.eastAt)+' 개방 · '+t(g.westAt+3)+' 서관 세 줄 통과';
  }
  function supportName(){
    if(key()==='3-2'){
      // 이미 수조를 건드렸거나 수신기를 맞추던 저장은 기존 퍼즐을 마칠 수 있게 한다.
      map.viaduct=!!s.viaduct||!Array.isArray(a.work.B)&&!Array.isArray(a.work.A)&&!s.visited.includes('B');
      brief=chapter.sites[a.site];
      if(map.viaduct){
        s.viaduct=true;map.leftLow=a.pick===0;
        Object.assign(map.labels,{B:'부표',C:'송신소 표찰',A:'녹음함'});
        brief={...brief,job:'열두 명이 도착한 곳 찾기',
          why:'“열두 명만 도착…” 아침 방송은 어느 문에서 나온 걸까?',
          pre:'교각에 새겨진 글자. ‘동문 · 서문’ 두 선이 물에 잠긴 녹음함으로 이어진다.',
          extra:['부표로 녹음함 들어 올리기','기울어진 서랍이 한쪽 레일에 걸렸다. 아래에 부표가 묶여 있다.',
            '부표가 서랍을 밀어 올렸다. 도윤 “열렸어! 근데 손 놓으면 다시 가라앉을 것 같아.”'],
          clue:'‘열두 명’은 서문에 도착한 인원이다. 동문에선 아무 방송도 녹음되지 않았다.',
          after:'민서 “은결이가 첫 차를 탔으면 동문 쪽이야. 저 창에서 다리 건너편이 보일까?”'};
      }
      return;
    }
    if(key()==='3-4'){
      // 구형 미로를 열기만 한 저장도 입력 순서와 장비를 그대로 둔다.
      map.ticketScan=!!s.ticketScan||!!a.layout?.ticketScan||!Array.isArray(a.work.A)&&!s.visited.includes('A');
      brief=chapter.sites[a.site];
      if(map.ticketScan){
        s.ticketScan=true;
        brief={...brief,job:'교각 아래 학생표 비춰 보기',
          pre:'두 번째 기둥 밑에 로봇만 들어갈 틈이 있다. 그 너머 투명판에 꽂힌 학생표들이 빗물에 붙어 있다.',
          clue:'겹친 학생표가 일곱 쌍이었다. 17:00 첫 차를 탄 우리 학교 열넷이 이 밑길을 지났다. 여긴 인솔자 표를 꽂는 칸이 없다.',
          after:'겨울 “선생님도 이 길로 가셨는지, 동문까지 다 갔는지는 아직 몰라. 계단 끝을 보자.”'};
      }
      return;
    }
    if(key()==='3-3'){
      // 구판에서 분전반이나 거울을 열었으면, B를 마친 직후를 포함해 그 판을 끝까지 유지한다.
      map.hill=!!s.hill||!Array.isArray(a.work.B)&&!Array.isArray(a.work.A)&&!s.visited.includes('B');
      brief=chapter.sites[a.site];
      if(map.hill){
        s.hill=true;map.tearLeft=a.pick===1;
        Object.assign(map.labels,{B:'차광막',C:'관측창',A:'관측판'});
        brief={...brief,job:'리안과 동문 우회로 짚어 보기',
          why:'겨울 “여기서 다리가 끊겨. 은결이가 동문으로 갔다면 어디로 돌아갔을까?”',
          extra:['둘로 겹친 표지판 하나로 만들기','유리창은 흙탕물로 덮였다. 옆의 검은 천에 난 구멍을 지나온 빛이 흰 판에 표지판 두 개를 만든다.',
            '검은 천 조각을 붙이자 작은 표지판 하나만 남았다. 리안 “더 크게 볼 수 있을까? 판 밑에 물이 차고 있어!”'],
          pre:'리안이 창밖으로 노란 장갑을 높이 들었다. “겨울아, 판에 내 손 보여? 어느 쪽을 짚을까?”',
          clue:'리안이 밑을 짚자 판에서는 손끝이 위쪽 화살촉과 나란해졌다. 동문 우회로는 두 교각 사이 밑길이었다.',
          after:'리안 “은결이가 거기로 내려간 걸까?” 도윤 “어느 기둥인지부터 듣자. 로봇은 내가 꺼낼게.”'};
      }
      return;
    }
    if(key()==='4-1'||key()==='4-3'){
      // 구판에서 기존 배관·저울을 열었으면 그 장치와 이후 촬영 위치도 보존한다.
      const roof=a.site===0,kind=roof?'awningRain':'wick';
      const current=!!s.rainQuiet||!!s.wickSide||!!a.layout?.[kind]||
        !Array.isArray(a.work.B)&&!s.visited.includes('B');
      brief=chapter.sites[a.site];
      map[kind]=current;
      map.labels.B=current?(roof?'물받이':'흡수지'):(roof?'송수관':'저울');
      if(current&&roof)brief={...brief,
        extra:['빗소리 사이에서 방송 듣기','지붕에서 새는 빗물이 방송함의 금속 덮개를 두드린다. 물받이가 빠졌다.',
          '빗물이 돌 홈을 타고 흘렀다. 스피커에서 “어제 맡기신 분실물…” 하는 목소리가 들린다.']};
      if(current&&!roof)brief={...brief,
        why:'빛이 반사돼 글씨가 군데군데 하얗다. 조명을 돌려 한 줄씩 찍자.',
        extra:['사진에 붙은 투명판 떼기','집게에 걸린 사진과 아래 투명판이 물로 붙었다. 양쪽에 좁은 배수 홈이 있다.',
          '종이는 집게에 남았다. 투명판 한쪽이 열렸다.']};
      return;
    }
    if(key()==='4-2'){
      // 구형 반사경을 만졌거나 통과한 저장에서는 분전반까지 원래 장비를 유지한다.
      map.oldPrint=!s.sunDoor&&!a.layout?.printShop&&(Array.isArray(a.work.B)||Array.isArray(a.work.A)||s.visited.includes('B'));
      brief=chapter.sites[a.site];
      map.labels.B=map.oldPrint?'반사경':'문패';map.labels.A=map.oldPrint?'분전반':'인화기';
      if(!map.oldPrint)brief={...brief,
        why:'깃발에 묶였던 사진은 찢어졌다. 방송에서 말한 한 장은 두 가게 중 어디에 있을까?',
        extra:['쪽지 도장과 같은 문패 찾기','두 유리문에 빗물이 흘러내린다. 마른 천으로 무늬를 닦아 보자.',
          '오른쪽 문패에 쪽지와 똑같은 반쪽 해가 있다. 문 안쪽으로 사진 한 귀퉁이가 보인다.'],
        pre:'17번 깃발 반환표 밑에 기록지가 있다. 사진을 뽑을 때 위에, 밖으로 나올 때 아래에 구멍이 뚫린다.',
        job:'나오지 않은 사진 찾기',
        clue:'철컥. 롤러가 멎었다. 17번 사진 두 장 중 한 장은 나왔고 한 장은 수거대 밑에 뒤집힌 채 걸렸다.',
        after:'도윤 “아까 내가 찢었잖아. 이번엔 내가 수거대 잡을게. 밑으로 로봇 넣어 보자.”'};
      return;
    }
    if(key()==='2-1'){
      // 옛 저울이나 호출기를 한 번이라도 열었으면 원래 장비를 복구한다.
      // 구판에서 B를 끝낸 경우에도 이미 외부 전화를 걸었다는 결과를 읽은 뒤다.
      map.deskBell=!!s.deskBell||!Array.isArray(a.work.B)&&!Array.isArray(a.work.A)&&!s.visited.includes('B');
      brief=chapter.sites[0];
      map.labels.C=map.deskBell?'벽 표시등':'단서';
      map.labels.A=map.deskBell?'책상 전화':'호출기';
      if(map.deskBell){
        s.deskBell=true;
        brief={...brief,job:'책상 전화로 두드림 확인하기',
          why:'도윤 “어젯밤에 누구 있냐고 불렀는데 똑, 똑 소리만 났어. 벽에 귀 좀 대 봐.”',
          pre:'똑, 똑. 그때마다 벽에 박힌 작은 등이 번쩍인다. 파란 선 한쪽은 덜컹이는 전화함으로 이어진다.',
          extra:['전화함 덮개 열기','벽 전화함의 덮개가 걸렸다. 도윤이 잡은 동안 빨간 비상줄을 당기자.',
            '안쪽에 금속판과 짧은 막대가 보인다. 도윤 “파란 선 반대쪽은 책상 전화에 꽂혔어. 거기서 받아 보자.”'],
          clue:'두드림은 전화함의 자동 알림이었다. 외부 회선이 끊겨 구조 전화는 연결되지 않았다.\n‘부재중 1통 · 야간 당직. 녹음은 복도 수신기에서 재생하세요.’',
          after:'도윤 “그래도 누군가 전화는 했잖아. 나도 이쪽으로 갈게. 복도에서 같이 들어 보자.”'};
      }
      return;
    }
    if(key()==='1-4'){
      // 구판에서 이미 호출음 설명을 읽은 경우 접점과 호출기를 그대로 이어간다.
      map.oldPost=!s.postCircuit&&(s.visited.includes('C')||Array.isArray(a.work.A)||Array.isArray(a.work.B));
      brief=chapter.sites[3];
      map.labels.A=map.oldPost?'호출기':'통행 기록';
      map.labels.B=map.oldPost?'분전반':'손발전기';
      if(!map.oldPost){
        s.postCircuit=true;
        brief={...brief,job:'은결이가 지나간 길 찾기',
          why:'분필 파도는 여기서 끊겼다. 갈림길 두 곳 중 은결이는 어디로 갔을까?',
          pre:'왼쪽 물가에 노란 금지판이 세워져 있다. 초소 화면에 사람 그림자가 스쳤다. 곧 화면이 꺼졌다.\n리안 “통행 기록이야! 손발전기 벨트가 헐거워졌어.”',
          clue:'뒤 학생은 왼쪽에 통행 금지판을 세우고 돌아왔다. 흰 운동화를 신은 은결이와 함께 오른쪽 화물길로 갔다.',
          after:'민서 “은결이가 들어간 길이야. 짐수레 너머로 가 보자!”',
          extra:['초소 손발전기 벨트 걸기','A·D로 바퀴 사이를 조절하고 S로 벨트 걸 홈을 바꾼다.',
            '리안 “계속 돌릴게. 저쪽 기록실로 가!”\n도윤 “잠깐! 이 널판이 흔들려. 내가 붙잡을게.”']};
      }
    }
    if(key()==='1-1'){
      // 이미 안내 문구를 전부 읽었거나 구 저울을 열었다면 예전 저울의 입력과 재시작을 보존한다.
      map.oldLanding=s.visited.includes('A')&&!s.photoHook||Array.isArray(a.work.B)&&!a.layout?.landing;
      brief=chapter.sites[0];
      if(map.oldLanding)brief={...brief,extra:['드론 착륙대 수평 맞추기','드론 다리 한쪽이 자꾸 뜬다. 양쪽 짐을 옮겨 착륙대를 수평으로 만들자.',
        '드론 다리가 모두 판에 닿았다. 산장 무전함 사진이 나오고 드론이 등산로 안내함을 비춘다. 웬 상자가 덮개를 누르고 있다.']};
      map.labels.B=map.oldLanding?'저울':'착륙대';
      alignRescue(map,s);
      map.labels.F=s.photoBeam===1?'반사경':'리안';
    }
    if(key()==='1-6'){
      // 이미 물의 양을 옮긴 저장과 구형 장치 해결 뒤의 기록은 그 수조로 이어 간다.
      map.oldMast=Array.isArray(a.work.B)&&!a.layout?.floatMast||s.visited.includes('B')&&!s.mastRaised;
      brief=chapter.sites[a.site];
      map.labels.B=map.oldMast?'수조':'안테나';
      if(!map.oldMast)brief={...brief,
        why:'산장 창에는 불이 켜져 있는데 사람 소리가 없다. 벽의 무전함에서 잡음이 샌다.',
        pre:'무전함 “과학고 학생… 스물…”\n도윤 “우리 반 얘기야. 몇 명이라고?”',
        extra:['기울어진 안테나 세우기','왼쪽 통이 가라앉으면서 노란 접점이 벌어졌다.',
          '도윤이 고정쇠를 걸었다.\n리안 “민서야, 잠깐. 녹음 표시가 켜졌어. 저기 벽에!”']};
    }
    if(key()==='5-3'){
      // 구판의 작업 안내를 읽었거나 주파수/저울을 열었다면 초기화까지 그 두 장비를 유지한다.
      map.oldTray=!s.seedTray&&(s.visited.includes('C')||s.visited.includes('B')||Array.isArray(a.work.A)||Array.isArray(a.work.B));
      brief=chapter.sites[2];
      map.labels.A=map.oldTray?'저울':'화분';
      map.labels.B=map.oldTray?'무전기':'받침';
      if(!map.oldTray){
        s.seedTray=true;
        brief={...brief,job:'판을 수평으로 맞춰 종이 읽기',
          why:'민서 “꽃잎이 그려져 있어! 근데 그 옆에 글씨는 판 밑에 끼었어.”',
          pre:(a.facts['5-2']?.fact==='ice'?'도윤 “리안아, 손은 주머니에 넣어. 이쪽은 내가 들게.”':'도윤 “겨울아, 아까 발판 띄운 것처럼 화분도 띄울 수 있어?”')+'\n우산에 묶인 종이에 붉은 동그라미가 찍혀 있다. 판 아래 양쪽에 흰 끝이 나와 있다.',
          extra:['우산의 종이띠가 물린 곳 찾기','도윤 “판 아래를 비춰 줘. 어디를 받칠지 보게.”',
            (s.trapped==='right'?'오른쪽':'왼쪽')+' 받침 위에 종이가 끼었다. 도윤이 그쪽 손잡이를 잡았다.\n“화분을 옮겨 줘. 양쪽 힘이 맞으면 내가 수평으로 밀게.”'],
          clue:s.evidence?.text||'우산에 달린 종이띠가 펴졌다. 꽃잎 네 장 옆에 ‘동백 2호’라고 쓰여 있다.',
          after:'도윤 “저 전시실에도 같은 꽃이 있어. 리안아, 가방 여기 줘.”\n도윤이 화분을 내리고 가방 두 개를 실었다. 민서가 종이띠를 우산에 매단 채 옆에 세웠다.'};
      }
      return;
    }
    if(key()==='5-1'){
      // 예전 분전반을 연 적이 있다면 같은 날의 송수관까지 유지한다.
      map.oldStorm=!a.layout?.storm&&(Array.isArray(a.work.A)||Array.isArray(a.work.B)||s.visited.includes('B'));
      brief=chapter.sites[a.site];
      if(!map.oldStorm){
        map.labels.B='물받이';map.labels.A='유리창';
        brief={...brief,job:'우산이 우리한테 답한 걸까?',why:'민서가 물가에서 돌아봤다. “또 흔들었어!” 급수관에서 솟은 물이 유리창을 덮었다.',
          pre:'창밖에 빨간 깃발이 있다. 리안 “민서야, 잠깐만. 저 깃발이랑 우산을 같이 봐.”',
          clue:'창을 두드리지 않아도 바람이 불면 우산이 흔들렸다. 끝에는 긴 종이띠가 달려 있다.',
          after:'민서 “그럼 우산 밑에 저 검은 옷은? 여기선 화분에 가리잖아. 건너가서 확인할래.”',
          extra:['솟는 물을 화단으로 돌리기','겨울 “저 물받이는 내가 띄울게. 도윤아, 물이 화단으로 가면 걸어 줘.”',
            '도윤이 물받이를 걸었다. 창을 덮던 물이 걷히자 노란 우산이 다시 보인다.']};
      }
      return;
    }
    if(key()==='4-6'){
      // 수조나 반사경을 이미 열었다면 재시도 전까지 예전 장치와 안내를 보존한다.
      map.oldYard=!a.layout?.yard&&(Array.isArray(a.work.A)||Array.isArray(a.work.B)||s.visited.includes('B'));
      brief=chapter.sites[a.site];
      if(!map.oldYard){
        map.labels.A='투광 거울';map.labels.B='거울 받침';
        brief={...brief,job:'불이 켜지는 온실 찾기',why:'비가 더 세졌다. 온실 셋 중 애들이 머문 대기실은 어디일까?',
          pre:'조명대에 적혀 있다. “지붕 마름모에 불빛을 비추세요. 야간 대기실은 파란 불이 켜집니다.”',
          clue:'물병에 그려진 선과 민서의 표찰이 만나 파도가 됐다. 봉투 안에는 빵이 네 개 들어 있었다.',
          after:'도윤 “다리 앞에 손난로도 딱 네 개였잖아. 누가 우리 올 줄 알았나 봐.”',
          extra:['물에 잠긴 거울 들어 올리기','조명대가 한쪽으로 기울었다. 받침 오른쪽의 추를 옮겨 보자.',
            '도윤이 양쪽 걸쇠를 걸었다. 물 밖으로 올라온 거울에 조명대 빛이 비친다.']};
      }
      return;
    }
    if(key()==='14-5'){
      // 옛 호출기를 연 빈 배열도 이미 시작한 장비다. 재개·초기화까지 원래 음을 쓴다.
      map.oldDoor=!a.layout?.boothDoor&&(Array.isArray(a.work.A)||s.visited.includes('A'));
      brief=chapter.sites[a.site];
      map.labels.A=map.oldDoor?'호출기':'미닫이문';
      if(!map.oldDoor){
        const bell=a.facts['14-4']?.fact;
        const line=bell==='bellWest'?'서쪽':bell==='bellEast'?'동쪽':'';
        brief={...brief,job:'도윤과 송신실 문 열기',
          why:'구조 열차에 답하려면 송신실까지 가야 한다. 두 문 앞에서 짐수레가 덜컹거린다.',
          pre:'역무실의 두 방송선이 문 위까지 이어진다. '+(line?'민서 “아까 '+line+'에서 한 번 울렸어. 오늘은 그쪽이 2번이야.”':'한 번 울리는 종 옆에 2번 승강장과 마이크 그림이 있다.'),
          clue:'도윤이 문을 붙들었다. “겨울아, 먼저 들어가.” 셋이 지나자 도윤도 안으로 들어와 문을 천천히 닫았다.',
          after:'리안 “밖에서 오는 말은 들려. 근데 우리 마이크 쪽은 전원 네 칸이 다 꺼져 있어.”',
          extra:[brief.extra[0],brief.extra[1],'수레 뒤에서 두 문이 드러났다. 안에서 철컥, 철컥. 문 아래 빗장이 떨린다.']};
      }
      return;
    }
    if(key()==='14-1'){
      brief={...chapter.sites[0],clue:'물줄기가 걷혔다. ‘송신실 → 버스 대합실 건너편’. 그 아래로 서관 확인소에서 오는 짐수레 레일이 이어진다.',
        after:eastAhead()?'무전기에서 선생님 목소리가 튀어나왔다. “겨울아! 인원표를 노란 짐수레에 걸어 뒀어. 대합실에서 불 켜 주면 밀게.”':
          '무전기에서 선생님 목소리가 튀어나왔다. “겨울아! 노란 짐수레 보냈어. 인원표를 손잡이에 묶었는데, 받았니?”'};
      // 구판의 반사경·배관 중 하나라도 조작했으면 남은 부분도 예전 장치로 마친다.
      map.oldReceiver=!s.solvedFloor&&!a.layout?.roofRadio&&
        (Array.isArray(a.work.B)||Array.isArray(a.work.A)||s.visited.includes('B'));
      if(!map.oldReceiver){
        map.labels.C='지붕길 갈림길';map.labels.B='구내 수신기';map.labels.A='천창';
        brief={...brief,job:'천창까지 수신기 띄우기',
          why:'송신실로 갈 길을 찾아야 한다. 민서는 중앙 홀로 내려가는 계단을 가리킨다.',
          pre:'민서 “저기 애들 보이잖아! 내가 가서 우리 넷도 왔다고 말할게.” 난간에 걸린 수신기에서 목소리가 샌다. ‘역 구내 방송 전용 · 수신만 가능’',
          extra:['수신기에서 나는 목소리 듣기','민서가 계단 앞에 멈춰 섰다. “방금 누가 나 불렀어.”',
            '민서 “어디로 가라는 거지? …겨울아, 또 끊겼어.”'],
          clue:s.evidence?.memory||'철판 밖으로 수신기를 띄워 어느 쪽으로 갈지 듣자.',
          after:eastAhead()?'선생님이 말을 이었다. “겨울아, 인원표를 노란 짐수레에 걸어 뒀어. 대합실에서 불 켜 주면 밀게.”':
            '선생님이 말을 이었다. “겨울아, 노란 짐수레 보냈어. 인원표를 손잡이에 묶었어. 대합실에서 받아 줘.”'};
      }
      return;
    }
    if(key()==='13-6'){
      // 구판에서 첫 배관을 열었던 저장은 안내음 입력까지 함께 보존한다.
      map.oldDawn=!a.layout?.dawn&&!a.facts['13-6']&&
        (Array.isArray(a.work.B)||Array.isArray(a.work.A)||s.visited.includes('B'));
      brief=chapter.sites[a.site];
      map.labels.A=map.oldDawn?'호출기':'모의 운전판';
      map.labels.B=map.oldDawn?'송수관':'물받이';
      if(!map.oldDawn)brief={...brief,job:'두 문을 열 순서 정하기',
        why:'내일 아침, 역으로 나갈 수 있는 시간은 5분뿐이다. 서관 친구들과 우리 넷이 모두 지나갈 방법을 찾자.',
        pre:'종이 뒷면에 두 문이 그려져 있다. 서관에서는 세 줄, 동관에서는 한 줄이 나간다. 두 문은 같은 배터리를 쓴다.',
        clue:a.facts['13-6']?.memory||'두 문이 열리는 시각을 양쪽에 보냈다.',
        after:'리안 “우린 송신실, 애들은 승강장 확인소. 연락하고 중앙 홀에서 만나자.”',
        extra:['빗물통 아래 시간표 꺼내기','빗물이 튀어 종이가 젖는다. 겨울이 물받이를 띄운 동안 도윤이 시간표를 꺼낼 수 있다.',
          '도윤 “내일 아침 여섯 시부터 다섯 분. 우리만 나가면 안 되잖아. 뒷장에 서관 문도 그려져 있어.”']};
      return;
    }
    if(key()==='14-2'){
      // 이미 관측점 미로를 열었으면 A까지 이전 문장과 짝을 맞춘다.
      const old=(Array.isArray(a.work.B)||s.visited.includes('B')||Array.isArray(a.work.A))&&
        !a.layout?.cartScan&&!a.facts['14-2'];
      brief=chapter.sites[a.site];
      map.oldLock=old||(Array.isArray(a.work.A)&&!a.layout?.trackLock);
      if(!map.oldLock){
        map.labels.A='짐수레 수문';
        brief={...brief,job:'수문을 열고 짐수레 받기',
          why:'구조대에 몇 명이 기다리는지 알려야 한다. 선생님이 인원표를 묶어 둔 짐수레를 받자.',
          pre:'수문이 한쪽으로 눌렸다. 양쪽 벽의 노란 선은 같은 높이인데 물높이가 다르다.',
          clue:eastAhead()?'수신등을 보자 서관에서 수레를 밀었다. 바퀴가 멈춤턱에 닿으면서 쪽지판이 짐받이 사이로 미끄러졌다.':
            '겨울이 노란 끈을 띄운 사이 도윤이 수레를 당겼다. 끈에서 빠진 쪽지판이 짐받이 사이로 떨어졌다.',
          after:'리안 “끝에 글씨 보여. 내가 저쪽 잡을게. 같이 들어 보자!”',
          extra:['인원표가 걸린 짐수레 찾기','세 통로가 물에 잠겼다. 짐수레의 바퀴 간격은 여덟 눈금, 우편 수레는 여섯 눈금이다.',
            eastAhead()?'민서 “서관 쪽 대기선에 있어. 노란 끈에 묶인 게 인원표야. 먼저 물을 빼자.”':
              '도윤 “수문 바로 앞에 수레가 걸렸어. 저 노란 끈, 바퀴에 깔린 거 아니야?”']};
        return;
      }
      if(!old)brief={...brief,why:'세 통로가 물에 잠겼다. 서관에서 보낸 노란 짐수레를 찾아야 한다. 짐수레 바퀴 간격은 여덟 눈금이다.',
        pre:'세 통로가 배수조 한 곳으로 이어진다. 가장 큰 통에 물이 몰렸다. 부표 옆에 밸브 표시가 보인다.',
        clue:'물이 빠지자 사진에서 본 노란 끈이 수면 위로 나왔다. 짐수레 손잡이에 쪽지판이 걸려 있다.',
        extra:['짐수레를 따라 배수구 찾기','여섯 눈금은 우편 수레, 여덟 눈금은 짐수레다. 물속까지 이어진 두 줄을 찾자.',
          '비닐을 접자 물이 배수조로 흘러갔다. 리안 “사진에 저 노란 끈 보여. 수문을 열면 저기까지 갈 수 있어!”']};
      return;
    }
    if(key()==='14-4'){
      // 예전에 물길·무전기를 열었던 사람은 이 장소를 나갈 때까지 그 순서를 유지한다.
      map.oldSpeaker=Array.isArray(a.work.A)||(!a.layout?.rainMic&&(Array.isArray(a.work.B)||s.visited.includes('B')));
      brief=chapter.sites[a.site];
      map.labels.A=map.oldSpeaker?'무전기':'방송대';
      map.labels.B=map.oldSpeaker?'송수관':'시험 종';
      if(!map.oldSpeaker){
        brief={...brief,job:'오늘의 승강장 안내 찾기',why:'양쪽 스피커에서 다른 안내가 겹쳐 나온다. 어느 쪽이 오늘 방송일까?',
          pre:'역무원의 메모. “한 번 울리는 종 뒤에 오늘의 승차 안내가 나옵니다.” 한쪽에선 폐쇄 방송도 나온다.',
          after:'민서 “중앙 홀에서 2번으로. 이젠 송신실에 가자. 다 같이 타야지.”',
          extra:['처마에서 두 마이크 시험하기','빗물이 철판을 때려 두 마이크에 잡음이 가득하다. 물방울이 떨어지는 곳부터 바꾸자.',
            '시험 종과 가까운 쪽에 첫 떨림이 찍혔다. 다른 마이크에는 같은 소리가 약 3 ms 늦게 닿았다.']};
      }
      return;
    }
    if(key()==='12-6'){
      // 예전 호출기에서 시작한 현장은 끝까지 호출기와 무전기로 진행한다.
      map.oldNorth=Array.isArray(a.work.A)||(!a.layout?.northTape&&(Array.isArray(a.work.B)||s.visited.includes('B')));
      brief=chapter.sites[a.site];
      map.labels.A=map.oldNorth?'무전기':'동관 창가';
      map.labels.B=map.oldNorth?'호출기':'기록기';
      if(!map.oldNorth)brief={...brief,job:'동관 창에서 서관 살피기',
        pre:'바닥에 떨어진 문패에 적혀 있다. “북문에서 들어오시면 동관입니다. 연결 다리는 폐쇄됐습니다.”',
        clue:'동관에서 우산을 펴고 멈추자 서관에서 우산이 한 바퀴 돌았다.',
        after:'겨울 “이 창이 보이는 데서 자자. 아침엔 누군지 보일 거야.”',
        extra:['열차 승객 안내 대조하기','기록기에서 같은 목소리가 두 번 겹친다. 둘 다 동관을 말하는 걸까?',
          '이전 “열차 승객은 동관에 있습니다.”\n오늘 “열차 승객은 오늘 아침 전원 서관으로 옮겼습니다.”']};
      return;
    }
    if(key()==='13-1'){
      // 이미 수조나 식당 차양에서 중단한 저장은 당시 안내와 함께 이어진다.
      map.hands=!Array.isArray(a.work.A)&&(a.layout?.handScreen===true||!Array.isArray(a.work.B)&&!s.visited.includes('B'));
      brief=chapter.sites[a.site];
      map.labels.B=map.hands?'식당 창':'수조';
      if(map.hands)brief={...brief,
        why:'은결이는 우리 우산만 봤어. 네 명이 다 왔다는 걸 어떻게 보여 주지?',
        pre:'은결이 뒤에 친구 둘이 큰 종이를 들고 섰다. 겨울 “우리 쪽은 창이 어두워서 얼굴이 잘 안 보일 거야.”',
        extra:['손 그림자로 네 명 알리기','식당 전등과 흰 식탁보 사이에서 한 사람씩 손을 들자.',
          '우리가 손을 하나씩 들자 맞은편 친구들이 종이에 손 넷을 그려 보였다.\n민서 “은결이가 옆 창을 가리켜. 우산 가져갈게!”']};
      return;
    }
    if(key()==='13-2'&&a.facts['13-1']?.hands){
      brief={...chapter.sites[a.site],after:'도윤 “4번은 문 번호고, 우린 네 명이잖아. 안쪽에 있는 애들도 헷갈리지 않게 저 사람 그림을 켜자.”'};
      return;
    }
    if(key()==='13-3'&&a.facts['13-1']?.hands){
      brief={...chapter.sites[a.site],clue:'진흙이 씻겨 나갔다. 은결이가 손가락 넷을 펴고 뒤를 본다. 안쪽에서 누가 다시 묻나 보다.',
        after:'도윤 “저 안에서도 다 보이게 크게 켜자. 내가 숫자판 가져올게.”'};
      return;
    }
    if(key()==='6-1'||key()==='6-2'){
      // 이미 열었던 접점판·해설기·송수관은 빈 입력부터 완료 시점까지 기존 문장을 따른다.
      const rain=key()==='6-1',legacy=rain?
        Array.isArray(a.work.A)&&!a.layout?.exhibit||s.visited.includes('A')&&!s.evidence||
          Array.isArray(a.work.B)||s.visited.includes('B')&&!s.solvedFloor:
        (Array.isArray(a.work.A)||Array.isArray(a.work.B))&&!a.layout?.exhibit||s.visited.includes('B')&&!s.jet;
      brief=chapter.sites[a.site];
      map.exhibit=!legacy;
      if(legacy)return;
      map.leak=a.facts['6-1']?.leak||(a.pick?1:-1);
      const rim=map.leak===1?'6번':'2번';
      if(rain){
        map.labels.A='누수계';
        brief={...brief,job:'빗물과 모형에서 샌 물 구분하기',
          why:'관찰창 너머 두 지붕이 겹쳤다. 리안이 물에 젖은 가방을 내려놓으려다 멈췄다.',
          pre:'두 받이 위에 빗가림판이 달려 있다. 비를 막아도 물이 찬다면 모형이 샌다.',
          clue:'빗물을 가리자 '+rim+' 받이만 다시 찼다. 빨간 불이 켜지고 체험장 수차까지 선이 이어졌다.',
          after:'리안 “이건 식수 시설이랑 떨어진 견학 모형이야. 수차로 물길을 돌릴 수 있대.”'};
      }else{
        Object.assign(map.labels,{B:'수차',A:'우회 물길'});
        const wheel=s.jet===1?'시계 방향':s.jet===-1?'반시계 방향':'어느 방향';
        brief={...brief,job:'수차에 띠를 걸어 물길 돌리기',
          why:(a.facts['6-1']?.leak?rim+'에서 샌 물이 시험용 물통에 모였다. ':'모형에서 샌 물이 통에 모였다. ')+
            '유리 너머 수차가 멎고 관찰창 위로 물이 쏟아진다.',
          pre:'2번과 6번 받이에서 관이 내려온다. 옆에 수차와 물길을 잇는 두 가지 띠가 그려져 있다.',
          extra:['물줄기로 시험 수차 돌리기','리안 “손 안 대도 돼. 분사구를 움직이면 내가 날개를 볼게.”',
            s.jet?'수차가 '+wheel+'으로 돌다 멎었다. 리안 “유리 밖에 띠를 고르는 손잡이가 둘이야.”':'리안이 수차가 도는 쪽을 살핀다.'],
          clue:'갈라진 관을 피해 물이 모형으로 돌아간다. 유리창 너머 주황색 가방에 드론 그림이 있다.',
          after:'민서 “고개에서 우리한테 내려온 드론이랑 똑같아! 혹시 저 안에 송신기도 있을까?”'};
      }
      return;
    }
    if(key()==='3-5'){
      // 열어 둔 돌림판은 빈 입력도 그대로 이어간다. 옛 저울에는 홈통 위치 기록이 없다.
      const old=Array.isArray(a.work.B)||s.visited.includes('B')&&!s.solvedFloor||
        Array.isArray(a.work.A)&&!a.layout?.stairDrain||s.visited.includes('A')&&!s.evidence;
      map.stair=!old;
      brief=chapter.sites[a.site];
      if(map.stair){
        map.labels.A='계단 배수관';
        brief={...brief,
          why:'열네 장의 표가 남은 밑길은 계단으로 이어진다. 마지막 계단은 물에 가렸다.',
          pre:'민서 “여기 봐. 계단으로 내려간 발자국이 물에 지워지고 있어!”',
          extra:['민서와 홈통 옮기기','빗물이 긴 팔을 누를 때마다 반대쪽 덮개가 조금씩 열린다.',
            '덮개 아래로 이어진 파란 관을 따라가자. 계단에서 빠진 관 두 개를 걸면 물이 수로로 빠질 거야.'],
          job:'계단 아래 빗물 돌리기',
          clue:'빗물이 수로로 빠지자 마지막 계단이 드러났다. 네 사람은 운반교 앞에서 멈췄다.',
          after:'도윤 “짐칸은 그대로 둬. 내가 옆에 발판을 붙일게.”'};
      }
      return;
    }
    if(key()==='3-6'&&a.facts['3-5']?.fact==='redUnder'){
      brief={...chapter.sites[a.site],
        why:'계단에서 보인 빨간 것이 짐칸 아래로 사라졌다. 옆에 발판을 걸어야 로봇이 닿는다.',
        pre:'민서 “저 틈이야. 누가 매달린 거면… 로봇부터 내려 보자.”'};
      return;
    }
    if(key()==='11-5'){
      // 호출기나 분전반을 이미 연 저장은 예전 장치와 문장을 짝으로 유지한다.
      const old=Array.isArray(a.work.B)||Array.isArray(a.work.A)||s.visited.includes('B')&&!s.solvedFloor;
      brief=chapter.sites[a.site];
      if(!old){
        brief={...brief,why:'민서가 열람대에서 받은 이어폰을 쥐었다. 카드 끝이 접혀 있다.',
          pre:'‘9일 끝부분은 두 사람용 청취석에서.’ 불빛을 따라 발자국 두 줄이 남았다.',
          clue:'민서가 녹음 카드 뒷면에 적었다. ‘터널 반대편.’',
          after:'민서 “우리 목소리도 보내고 싶어. 창가에서 새 송신실이 어딘지 듣자.”',
          extra:['204번 카드 끝 펴기','카드 끝이 말려서 마지막 구절을 읽지 못한다.','9일 녹음에 한 구절 더 남았다. 바닥에 불빛이 이어진다.']};
        map.labels.B='판독대';
      }
      return;
    }
    if(key()==='11-4'){
      // 구형 수조를 이미 만진 회차는 당시의 퍼즐과 안내를 함께 유지한다.
      const old=(Array.isArray(a.work.B)||s.visited.includes('B'))&&!a.layout?.poolScan;
      brief=chapter.sites[a.site];
      if(!old){
        const stamp=a.facts['11-3']?.fact==='seal';
        brief={...brief,pre:'카드가 기울어진 열람대에서 미끄러진다. 리안 “앞면엔 날짜, 뒷면엔 파도야. '+(stamp?'뒤로 돌아가 보자.':'여기 앞쪽 좀 봐.')+'”',
          extra:['물속 받침 건지기',stamp?'파도 표식 아래 수조를 들여다봤다. 바닥에서 주황빛이 반짝인다.':'날짜가 새겨진 쪽 수조를 들여다봤다. 바닥에서 주황빛이 반짝인다.',
            '리안이 구슬을 다시 올려놓았다. 이번엔 구르지 않는다. 이제 녹음 카드를 끼울 수 있다.']};
      }
      return;
    }
    if(key()==='10-5'){
      const old=(Array.isArray(a.work.B)||s.visited.includes('B'))&&!a.layout?.earLead;
      brief=chapter.sites[a.site];
      map.labels.B=old?'저울':'이어폰';
      if(!old){
        const north=a.facts['10-4']?.fact==='tagHeld';
        brief={...brief,pre:'마이크 전원은 켜져 있다. 목록 점검창을 열려는데 안쪽에서 이어폰 선이 당겨진다.',
          extra:['204번 이어폰 선 풀기',north?'도윤이 북쪽에 빈 의자를 두 개 찾았다. 파도표가 달린 이어폰을 같이 쓰자.':'도윤과 같이 앉을 동쪽 자리를 봐 뒀다. 파도표가 달린 이어폰이 필요하다.',
            (north?'도윤이 북쪽 의자에서 이어폰 한쪽을 챙겼다.':'동쪽으로 풀어 줄 이어폰을 단자 옆에 놓았다.')+' 점검창이 열렸다. 목록 쪽 접점만 벌어져 있다.']};
      }
      return;
    }
    if(key()==='10-2'){
      // 구판에서 반사경을 열었거나 송수관까지 갔다면 두 장비와 설명을 함께 보존한다.
      map.oldDial=!a.layout?.waterDial&&(Array.isArray(a.work.B)||Array.isArray(a.work.A)||s.visited.includes('B'));
      brief=chapter.sites[a.site];
      map.labels.B=map.oldDial?'반사경':'중정 약도';
      map.labels.A=map.oldDial?'송수관':'물시계 물레';
      if(!map.oldDial){
        const back=a.facts['10-1']?.fact==='clinicPlank';
        brief={...brief,job:'민서와 녹음실 방향 찾기',
          why:'중정에 나왔는데 길이 둘이다. 빗물로 돌아가던 물시계도 멈췄다.',
          pre:'물 한 컵마다 한 칸 움직인다. 레버는 바로 다음 홈에 걸린다. 민서가 오른손으로 레버를 쥐었다.',
          clue:'민서가 레버를 걸었다. '+(back?'오른쪽':'왼쪽')+' 책 옆에 작은 글씨가 드러났다. ‘가족 찾기 녹음실 · 도서대 뒤’.',
          after:'민서 “애들이 우리 찾는 방송을 남겼을 수도 있잖아. 같이 가 줄래?”',
          extra:['사진으로 갈림길 확인하기','게시판 사진 속 그림이 중정 약도에도 있다.',
            '책 아래에 ‘보호자 휴게동’. '+(back?'구조판에서 보면 오른쪽이다.':'옆문에서 보면 왼쪽이다.')+' 도윤 “녹음실은 어디야? 물시계 쪽에 글자가 더 있어.”']};
      }
      return;
    }
    if(key()==='10-3'&&a.facts['10-2']?.fact==='bookDial'){
      brief={...chapter.sites[a.site],why:'민서와 책 그림을 따라왔다. 도서대 뒤에 녹음실이 있는데 책 운반대가 문을 가로막았다.'};
      return;
    }
    if(key()==='10-6'){
      for(const k of ['A','B']){
        if(!Array.isArray(a.work[k])||a.layout?.slot===a.site+k&&a.layout.port)
          map.labels[k]=k==='A'?'접수 시계':'접수표';
      }
      return;
    }
    if(key()==='2-3'){
      // 접점이나 반사경을 열어 본 회차는 이 현장을 마칠 때까지 그 장치와 입력을 유지한다.
      const old=!a.layout?.atticPhoto&&(Array.isArray(a.work.B)||Array.isArray(a.work.A)||s.visited.includes('B')&&!s.photoClip);
      brief=chapter.sites[a.site];
      map.labels.C=old?'단서':'다락 안내도';
      map.labels.B=old?'분전반':'사진 받침';
      map.labels.A=old?'반사경':'채광창';
      if(!old)brief={...brief,job:'사진에서 출발 계획과 장소 찾기',
        why:facts()['1-6']?'끝방은 비었다. 출발 도장은 두 번 찍혔는데 스물여섯 명 모두 떠났을까? 사진 속 애들이 모인 곳을 찾아보자.':
          '끝방은 비었다. 다들 무사히 떠난 걸까? 사진 속 애들이 모인 곳을 찾아보자.',
        pre:'다락 안내도에 채광창이 표시돼 있다. 리안 “저 창가에 가면 선생님이 든 종이도 읽히겠다.”',
        extra:['젖은 사진 받치기','젖은 사진 가장자리가 말려 올라간다. 받침에 걸어야 창가까지 가져갈 수 있다.',
          '사진이 펴지자 칠판 앞에 선 선생님이 보인다. 오른쪽 아래 모서리만 접혀 있다.'],
        clue:'선생님의 종이에 적힌 계획은 학생 먼저 14명, 다음 12명. 사진 오른쪽 아래에 금 간 노란 식판과 파란 테이프가 보인다.',
        after:'리안 “식당 칠판 앞이야! 다들 계획대로 탔는지 거기서 확인하자.”'};
      return;
    }
    if(key()==='1-2'){
      // 예전 반사경의 고정된 거울 번호와 L 입력은 처음 열었던 배열에 그대로 돌려준다.
      map.oldTrail=!s.strip&&!a.layout?.trailLight&&(Array.isArray(a.work.B)||s.visited.includes('B')||Array.isArray(a.work.A)||
        s.visited.includes('C')&&!s.trailScan);
      if(!map.oldTrail)s.trailScan=true;
      brief=chapter.sites[a.site];
      if(!map.oldTrail){
        map.labels.B='손전등 받침';
        brief={...brief,why:'사진 속 무전함은 해가 지면 꺼진다. 아래 길로 가도 되는지 안내함을 열어 보자.',
          pre:'도윤 “저 아래서 반짝였어. 누가 우릴 부르나 봐!” 도윤이 물가로 뛰어갔다.',
          extra:['도윤이 본 불빛 확인하기','겨울이 손전등을 거치대에 얹었다. 어디서 반짝이는지 확인하자.',
            '도윤 “저기서 우릴 부른 줄 알았어. 그런데 저 난간에 매달린 건 뭐야?” 덮개 안에 전선이 끊어져 있다.'],
          clue:'안내판에 잠긴 아래 길과 산장으로 이어지는 두 갈래 길이 떴다. 왼쪽 돌담 난간에 우리 학교 가방 표찰이 걸렸다.',
          after:'민서 “누가 저 아래로 내려갔으면 어떡해? 저 점검 로봇으로 이름부터 확인하자.”'};
      }
      return;
    }
    if(key()==='1-3'){
      // 옛 탐사차와 3칸짜리 로봇의 입력 기록은 처음 사용한 렌즈와 길로 복원한다.
      map.wetRail=!!a.layout?.wetRail||!Array.isArray(a.work.A)&&!s.visited.includes('A');
      const trail=a.facts['1-2']?.fact==='trailBadge';
      if(map.wetRail)brief={...brief,
        why:trail?'안내함에서 본 주황 끈이다. 표찰 주인이 잠긴 길로 갔을까?':brief.why,
        pre:'민서 “난간에 걸린 건 학교 표찰이야. 그런데 물속에도 같은 색 끈이 보여.”',
        clue:'주황 끈에 달린 표찰은 하나였다. 조은결과 민서의 반쪽 파도를 맞추니 높은 돌담에 그려진 파도와 같았다. 옆엔 ‘초소 →’.',
        after:'민서 “은결이가 나 보라고 그렸나 봐. 잠긴 길 말고, 저 파도 따라 초소로 가자.”'};
      else if(trail)brief={...brief,why:'표찰 주인이 잠긴 길로 갔을까? 물이 불어 난간에 손이 닿지 않는다.',
        pre:'민서 “학교 표찰 맞아. 물에 반짝여서 이름이 안 보여. 로봇 렌즈에 편광 필터가 달렸어.”'};
      return;
    }
    if(key()==='1-5'){
      // 점검구에서 이미 구형 미로를 연 저장은 당시 입력과 장비를 유지한다.
      map.skid=!!s.skid||!!a.layout?.skidScan||!Array.isArray(a.work.B)&&!s.visited.includes('B');
      brief=chapter.sites[a.site];
      if(map.skid){
        map.labels.B='점검 로봇';
        brief={...brief,
          why:s.skid?'아래에는 아무도 없다. 짐 너머로 이어지는 푸른 선은 은결이가 그린 걸까?':
            s.skidLook?'사람은 없었다. 고무가 닿는 자리를 마저 살피자.':'초소에서 본 화물길이다. 건널판 밑에서 가방을 끄는 듯한 소리가 난다. 은결이가 여기서 기다리고 있을까?',
          extra:['건널판 밑에서 나는 소리 찾기','민서 “은결아! …누가 저 아래 매달려 있으면 어떡해? 아직 수레 당기지 마!”',
            '민서 “이건 긁힌 자국이 아니야. 파란 분필이야! 선이 짐 뒤로 이어져.”'],
          pre:'서쪽의 노란 짐은 더 가벼운데도 낮은 쪽이야. 아까 롤러처럼 중심축에서 더 멀리 있네.',
          clue:'수레가 비켜났다. 긁힌 두 줄 옆의 파란 선은 파도와 화살표로 이어진다.'};
      }
      return;
    }
    if(key()==='9-2'){
      // 저장된 배관 입력이나 해결 상태가 남아 있다면 기존 전원을 켜서 마친다.
      map.oldBoard=!s.channel&&!a.layout?.sign&&(Array.isArray(a.work.A)||Array.isArray(a.work.B)||s.visited.includes('B'));
      brief=chapter.sites[a.site];map.place=brief.name;
      if(!map.oldBoard){
        map.labels.B='물받이';map.labels.A='전광판';
        map.place='물에 가린 전광판';
        brief={...brief,name:map.place,job:'필름으로 전광판 두 줄 읽기',
          why:'방송은 열차가 끊겼댔는데, 물이 쏟아지는 유리 너머에 ‘병원행’이 보인다.',
          pre:'민서 “병원행은 옆에 붙인 스티커야. 앞에 화면 두 줄 있지? 물 때문에 안 보여.”',
          extra:['창 앞에 쏟아지는 물 돌리기','물받이가 기울면 한쪽 배수구로 물이 빠진다. 리안이 반대쪽을 잠깐 얼릴 수 있다.',
            '물이 걷혔다. 전광판은 켜져 있는데 글자가 안 보인다. 리안이 얇은 필름 한 장을 주웠다.'],
          after:'도윤 “걸어가자. 근데 어느 출구로 나가야 해?”'};
        if(s.evidence?.memory)brief.clue=s.evidence.memory;
        if(s.channel)brief.pre=s.flowMemory||'물이 걷히고 하얀 화면 두 줄이 나타났다.';
      }
      return;
    }
    if(key()==='9-3'){
      for(const k of ['A','B']){
        if(!Array.isArray(a.work[k])||a.layout?.slot===a.site+k&&a.layout.rubbing)
          map.labels[k]=k==='A'?'탁본':'노선표';
      }
      return;
    }
    if(key()==='2-2'){
      // 이미 연 구형 수신기와 그 직후의 저장은 같은 녹음 설명으로 이어진다.
      map.duty=s.dutyCall||(!s.visited.includes('B')&&!Array.isArray(a.work.B));
      if(!map.duty)return;
      s.dutyCall=true;
      const heard=s.visited.includes('B'),checked=s.visited.includes('C');
      map.labels.B='복도 수신기';map.labels.A='점검 로봇';map.labels.C='문틈';
      brief={...chapter.sites[1],name:heard?'203호 앞':'산장 긴 복도',
        why:heard?'옷장에 막힌 203호 안에서 뭔가 움직인다. 사람이 있는지 확인하자.':'밤에 당직자가 남긴 메시지가 있다. 복도 수신기에 남은 음성 기록을 열어 보자.',
        job:'203호 침대 밑 살피기',
        pre:heard?'203호 문이 손바닥만큼 열린다. 도윤 “저 틈이면 로봇은 들어가겠다.”':'201호와 203호 모두 문이 조금밖에 안 열린다. 어디서 전화를 건 걸까?',
        clue:'창가에서 움직인 건 커튼 끈이었다. 침대 두 개 다 비었다. 로봇이 물에 젖은 사진을 물고 돌아왔다.',
        after:'민서 “선생님이야! 종이에 뭐라고 쓰신 거지? 창가로 가져가서 봐.”',
        extra:['야간 당직의 메시지 듣기','통화와 복도 녹음이 서로 다른 곳에서 끊긴다. 같은 종소리가 녹음된 부분부터 맞춰 보자.',
          checked?'도윤 “203호였어. 거기 문틈이면 로봇이 들어가. 리안아, 물 좀 막아 줘!”':'도윤 “203호야. 문 좀 밀어 봐. 안에 누구 있어요?”']};
      return;
    }
    if(key()==='7-5'||key()==='8-1'){
      for(const k of ['A','B']){
        const current=!Array.isArray(a.work[k])||a.layout?.slot===a.site+k&&a.layout.port;
        if(current&&k==='B')map.labels.B=key()==='7-5'?'빗물통':'물받이';
        if(current&&k==='A'&&key()==='8-1')map.labels.A='지렛대';
      }
      return;
    }
    if(key()==='6-6'){
      const old=(Array.isArray(a.work.B)||s.visited.includes('B'))&&!a.layout?.freightLatch;
      map.labels.B=old?'호출기':'도르래';
      return;
    }
    if(key()!=='5-2')return;
    const old=(Array.isArray(a.work.B)||s.visited.includes('B'))&&!a.layout?.pondScan;
    map.labels.B=old?'탐사차':'탐사정';
  }
  function facts(){
    const history={};
    for(const d of record.days){
      if(d.day>=a.day)break;
      Object.assign(history,(record.latest?.[d.day]||d).facts);
    }
    return Object.assign(history,a.facts);
  }
  function evidence(){
    if(Array.isArray(a.work.A)||s.visited.includes('A')&&!s.evidence)return null;
    if(key()==='11-5'&&(Array.isArray(a.work.B)||s.visited.includes('B')&&!s.solvedFloor))return null;
    return investigations[key()]||null;
  }
  function fresh(attempt){
    const field=startField(map,chapter.options[a.pick].effect,a.carry,attempt);
    const previous=a.site?a.day+'-'+a.site:(a.day-1)+'-6';
    followLead(map,field,facts()[previous]);
    if(record.mode==='first')field.mode='first';
    return field;
  }
  function load(){
    closeLab();
    chapter=cases[a.day-1];brief=chapter.sites[a.site];map=makeMap(a.day,a.site,brief);
    if(!a.work)a.work={};
    if(a.day===6)a.reply??=replyFor(a,record);
    a.facts??={};
    if(a.day===8&&a.site===1)map.earbuds=a.facts['8-1']?.fact;
    if(a.day===8&&!a.site)map.wetSide=a.pick===1?1:-1;
    if(a.day===12&&!a.site)map.ribbon=(record.latest?.[11]||record.days[10])?.night?.fact;
    // 구버전 송신기에서 중단했어도 녹음은 당시에 남긴 문장 그대로 들려준다.
    if(key()==='14-6'&&a.team?.state&&a.facts['14-4']?.fact){
      for(const step of [a.team.state,...(a.team.past||[])])step.bell??=a.facts['14-4'].fact;
    }
    if(key()==='14-6'&&a.team?.state?.record){
      const line=facts()['11-6']?.text;
      if(line)for(const step of [a.team.state,...(a.team.past||[])])step.recording??=line;
    }
    s=restore(map,a);
    if(!s||s.done)s=fresh(0);
    if(a.day===8&&!a.site&&!a.escape){
      const memory=(record.latest?.[1]||record.days[0])?.escape;
      if(memory?.version===1&&typeof memory.strap==='boolean')a.escape={...memory};
    }
    supportName();
    const action=floorFor(map);
    if(action&&action.key!=='11-5'&&!Array.isArray(a.work[action.focus]))map.labels[action.focus]=action.label;
    if(evidence())map.labels.A=evidence().instrument;
    save();
  }
  if(a){
    if(cases[a.day-1]?.sites?.[a.site]&&[0,1].includes(a.pick))load();
    else a=null;
  }
  function begin(day,pick){
    if(a||day<1||day>Math.min(14,record.days.length+1)||!cases[day-1]?.options[pick])return false;
    delete record.surge;
    a={day,pick,site:0,carry:0,pack:0,spent:0,fails:0,work:{},field:null,log:[],seconds:0};
    if(day===9){
      if((record.latest?.[1]||record.days[0])?.facts?.['1-3']?.fact==='railEcho')a.sawBadge=true;
      const kit=(record.latest?.[8]||record.days[7])?.night?.fact;
      if(kit==='chalkLine'||kit==='blankTicket')a.stationKit=kit;
    }
    if(day===13){
      const letter=(record.latest?.[12]||record.days[11])?.night?.fact;
      if(letter==='warmTogether'||letter==='warmLetter')a.warm=letter;
    }
    if(day===11){
      const last=record.latest?.[10]||record.days[9];
      const receipt=last?.facts?.['10-6']?.fact;
      if(['passLoop','passPocket'].includes(last?.night?.fact))a.pass=last.night.fact;
      const reply=replyFor(a,record);
      if(receipt==='deskTime')a.reply='도윤 “어제 그 2분 있잖아. 친구들 다 가고 혼자 있으면 길었겠다.” '+reply;
      if(receipt==='deskLetter')a.reply=pick===1?
        '민서 “어제 글씨 보고 나니까 목소리도 생각나. 이름 한 번만 들으면 돼. 그다음엔 같이 찾아볼게.”':
        '민서 “어제 글씨 보고 나니까 목소리도 생각나. 들으면 바로 알 것 같아.” '+reply;
    }
    if(day===14){
      const night=(record.latest?.[13]||record.days[12])?.night?.fact;
      if(night==='lampRian')a.reply='리안이 작업등을 들던 손으로 내 손을 잡았다. '+replyFor(a,record);
      if(night==='lampDoyun')a.reply='도윤이 내 쪽으로 한 걸음 물러섰다. '+replyFor(a,record);
    }
    // 6일과 8일에도 이번 지상 여정의 첫날 기억을 쓴다. 터널만 따로 다시 플레이해도 바뀌지 않는다.
    if(day===1||day===6||day===8){
      const first=record.latest?.[1]||record.days[0];
      const memory=day!==1&&first?.escape?first.escape:store.get('escapeTrail',null);
      if(memory?.version===1&&typeof memory.strap==='boolean')a.escape={...memory};
    }
    load();return true;
  }
  function retry(){
    const attempt=s.attempt+1;
    if(s.visited.includes('P'))a.pack=Math.max(0,a.pack-1);
    if(s.visited.includes('A'))a.log.pop();
    delete a.facts[key()];
    a.fails++;a.work={};a.checkpoint=null;a.team=null;closeLab();s=fresh(attempt);
    supportName();
    if(evidence())map.labels.A=evidence().instrument;
    save();
  }
  // 처치나 장치를 해결한 순간의 수위, 능력, 발자국, 물자와 단서를 한 묶음으로 복원한다.
  // 입구부터 새로 걷는 선택도 남긴다. 여분의 걸음은 현장당 세 번까지만 늘어난다.
  function recover(){
    const cp=a?.checkpoint;
    if(!s?.lost||!cp||cp.site!==a.site)return false;
    const old=restore(map,{field:structuredClone(cp.field)});
    if(!old||old.lost||old.done)return false;
    closeLab();a.fails++;a.work={};a.team=null;
    if(cp.fact)a.facts[key()]=structuredClone(cp.fact);
    else if(!old.evidence)delete a.facts[key()];
    old.attempt=s.attempt+1;
    old.limit+=18*(Math.min(3,old.attempt)-Math.min(3,cp.field.attempt));
    old.mode=s.mode;old.detour=false;old.shortcut=null;
    s=old;a.pack=cp.pack;a.log.length=cp.clues;
    supportName();
    if(evidence())map.labels.A=evidence().instrument;
    save();return true;
  }
  function collect(k){
    // 동료와 만나면 남은 급류가 같이 얼어붙는다. 그 전에 직접 건넌 방법만 기억한다.
    const approach=k==='F'&&key()==='1-5'&&s.repairs?.['1,4'];
    if(!take(map,s,k))return false;
    if(key()==='1-1'){
      if(k==='C')s.padStart=s.step;
      if(k==='A'){
        s.photoHook=true;
        if(s.focus==='F'&&!map.oldLanding){
          s.photoBeam=1;
          alignRescue(map,s);
          map.labels.F='반사경';
        }
      }else if(k==='F'&&s.photoBeam===1){
        s.photoBeam=2;
        alignRescue(map,s);
        map.labels.F='리안';
      }
    }
    if(k==='B'&&a.layout?.printShop==='B'&&key()==='4-2')s.sunDoor=true;
    if(map.duty&&(k==='B'||k==='C'))supportName();
    if(k==='B'&&map.skid){s.skid=true;delete s.skidLook;supportName();}
    if(approach)s.rapidCrossing=approach;
    // 방류는 해결 순간 한 번만 적용한다. 저장·복구와 길 안내도 실제 수위를 쓴다.
    if(k==='A'&&key()==='9-4')s.water=.04+Math.max(0,s.water-.04)*.16;
    if(k==='B'&&a.layout?.floatMast&&key()==='1-6')s.mastRaised=true;
    if(k==='P')a.pack++;
    if(k==='A')a.log.push(s.evidence?.memory||brief.clue);
    if(k!=='P'){
      refreshFloor(map,s,a,facts);
      const {level,...field}=s;
      a.checkpoint={site:a.site,key:k,pack:a.pack,clues:a.log.length,field:structuredClone(field),
        fact:a.facts[key()]?structuredClone(a.facts[key()]):null};
    }
    save();return true;
  }
  function job(k=s.focus){
    if(k==='F'&&key()==='6-3'&&a.facts['6-2']?.fact==='modelWheel'){
      const band=a.facts['6-2'].belt===1?'나란히 건 띠':'엇갈려 건 띠';
      return ['도윤과 창 앞 발판 고정하기','물은 걷혔지만 창 앞 발판이 흔들린다.',
        '도윤이 발판을 잡았다. 리안 “'+band+' 그대로야. 여기선 내가 가방 글씨 볼게. 손은 주머니에 넣고.”',map.pair[3]];
    }
    if(map.exhibit&&k==='A')return [brief.job,key()==='6-1'?'야외 모형에서 빗물과 새는 물이 두 받이로 떨어진다.':
      '띠를 고르고 물을 쏠 때마다 수차와 우회 축이 한 칸 돈다.',brief.after];
    if(map.viaduct){
      if(k==='C')return ['방송함으로 내려가는 선 따라가기',brief.why,brief.pre];
      if(k==='F')return ['도윤과 녹음함 받치기','도윤이 양손으로 서랍을 잡고 있다. 옆의 잠금쇠를 걸자.',
        '도윤이 조심스럽게 손을 뗐다. “이번엔 안 밀려. …겨울아, 그 방송 한 번만 더 들어 보자.”',map.pair[3]];
      if(k==='A')return [brief.job,'두 접수소의 아침 녹음이 따로 남는다. 어느 쪽에서 열두 명이라고 했을까?',brief.after];
    }
    if(map.stair&&k==='A')return [brief.job,'홈통에서 내려온 물을 두 관으로 받아 수로까지 잇자.',brief.after];
    if(map.hill){
      if(k==='F')return ['리안과 판 아래 물길 막기','물이 들어오면 판을 뒤로 밀 수 없어. 리안과 급류를 막자.',
        '리안이 물살을 얼렸다. “이제 판을 움직일 수 있겠다. 창가에서 같이 방향 좀 보자.”',map.pair[3]];
      if(k==='C')return ['창가에서 리안과 손짓 정하기','판에 비친 화살표가 너무 작다. 창밖에 손을 내밀면 같이 비칠까?',brief.pre];
      if(k==='A')return [brief.job,'리안이 손을 옮겨 줄 거야. 판에서 손끝과 화살촉이 나란해지면 도윤에게 알려 주자.',brief.after];
    }
    if(map.wick){
      const side=s.wickSide==='right'?'오른쪽':'왼쪽';
      if(k==='B')return [brief.extra[0],brief.extra[1],s.wickSide?
        '도윤 “사진은 그대로야. '+side+'에 로봇 들어갈 틈이 생겼어!”':brief.extra[2]];
      if(k==='C'&&s.wickSide)return ['로봇을 '+side+' 틈에 넣기','투명판을 연 '+side+'에 렌즈가 들어갈 만한 틈이 있다.',
        '겨울이 '+side+'에서 로봇을 넣고 렌즈를 위로 돌렸다. 민서 “글씨야! 근데 가운데가 하얘.”'];
    }
    if(key()==='4-2'&&!map.oldPrint){
      const mapStamp=a.facts['4-1']?.fact==='claimMap';
      if(k==='B')return [brief.extra[0],mapStamp?'배달 지도에서 본 도장이다. 문패 위에 빗물이 흐른다.':
        '쪽지 뒷면에 남은 도장이다. 빗물에 가려 문패가 둘 다 둥글게 보인다.',brief.extra[2]];
      if(k==='F')return [map.pair[0],map.pair[1],
        (s.visited.includes('B')?'민서 “저 문으로 들어간 발자국이 인화기 앞에서 끊겼어.”':
          '민서 “잉크 묻은 발자국이 오른쪽으로 이어져. 문패는 내가 위쪽부터 닦아 볼게.”')+'\n'+map.pair[2],map.pair[3]];
      if(k==='C')return ['인화기 옆 기록지 살피기','사진 끝이 수거대 안에 걸렸나 봐. 도윤이 장갑을 벗었다.',brief.pre];
      if(k==='A')return [brief.job,'인화와 배출 때마다 기록지에 구멍이 하나씩 뚫린다. 뒷면에 불을 대면 구멍에서만 빛이 샌다.',brief.after];
    }
    if(map.deskBell){
      if(k==='F')return ['도윤과 발판 떨림 줄이기',brief.why,'도윤 “저기, 두드릴 때마다 벽에 불이 켜져!”',map.pair[3]];
      if(k==='C')return ['소리가 날 때 벽 살피기','발판이 조용해졌다. 벽을 따라 두드림이 들리는 쪽으로 가 보자.',brief.pre];
      if(k==='A')return [brief.job,'도윤 “나는 전화함을 볼게. 겨울아, 수화기 좀 들어 봐.”',brief.after];
    }
    if(map.duty){
      if(k==='C')return [s.visited.includes('B')?'203호 문틈 확인하기':'복도 안쪽 문 살펴보기','열 수 있는 문부터 살피자.',brief.pre];
      if(k==='B')return brief.extra;
      if(k==='F')return ['리안과 문 앞 물길 얼리기','로봇이 급류에 휩쓸리지 않게 물길부터 막자.',
        '리안이 문턱 앞 물길을 얼렸다. “도윤아, 화면 봐 줘. 난 여기서 버틸게.”',map.pair[3]];
      if(k==='A')return [brief.job,'문틈으로 로봇을 넣었다. 침대를 하나씩 비추고 다시 입구까지 돌아오자.',brief.after];
    }
    if(key()==='1-2'&&!map.oldTrail){
      if(k==='B')return [brief.extra[0],a.escape?.signalDry?
        '거치대에 손전등을 올렸다. 도윤의 비상등을 빌리면 빛이 돌아오는 길이 파란 점선으로 보인다.':brief.extra[1],brief.extra[2]];
      if(k==='A')return [brief.job,'덮개는 열렸다. 해가 지기 전에 안내판 전선을 이어 산장 가는 길을 확인하자.',brief.after];
    }
    if(key()==='9-2'&&!map.oldBoard){
      if(k==='C')return ['병원행 표지 살피기',brief.why,brief.pre];
      if(k==='F')return ['리안에게 편광 필름 받기',a.sawBadge?
        '민서 “은결이 표찰 찍을 때 렌즈 앞에서 돌린 거 있잖아. 리안이 손에 든 거, 그거랑 닮았어!”':'동쪽 통로 옆에 리안이 있다.',
        (s.channel==='right'?'리안 “저 모서리에서 떨어진 거야.':'리안 “도윤아, 조금만 더 기다려 줘.')+
        ' 이걸 돌리니까 흰 바탕에 글자가 비쳐.”\n리안이 파편을 밀어 동쪽 길을 열었다. “저 틈으로 가면 북쪽 벽에 전광판 있어.”',map.pair[3]];
      if(k==='A')return [brief.job,'북쪽 벽 전광판 앞에 필름을 띄워 보자. '+(a.sawBadge?
        '도윤 “그땐 물에 비친 게 사라졌는데… 이번엔 글자가 보여! 내가 찍을게.”':
        '도윤 “겨울아, 네가 돌려 봐. 글자가 보이면 내가 찍을게.”'),brief.after];
    }
    if(key()==='9-3'&&k==='C'&&a.facts['9-2']){
      const left=a.facts['9-2'].fact==='filmLeft';
      return ['보행 통로 표시 찾기',brief.why,(left?'민서가 필름을 붙인 쪽을 돌아봤다. “여기서도 글자가 보여!”':
        '도윤 “내가 그린 화살표대로 왔는데… 3번이 왜 두 개야?”')+'\n'+(left?brief.pre:'기둥에 열차와 발자국 그림이 나란히 새겨져 있다.')];
    }
    if(key()==='14-1'&&!map.oldReceiver){
      if(k==='C')return ['민서가 가리킨 계단 살피기','중앙 홀로 내려가는 계단 아래에 아이들이 보인다.',brief.pre];
      if(k==='A')return [brief.job,'철판 아래선 뒷말이 안 들린다. 수신기만 천창까지 띄워서 방송을 녹음하자.',brief.after];
    }
    if(key()==='5-3'&&!map.oldTray){
      if(k==='C')return ['우산의 종이띠 살피기',brief.why,brief.pre];
      if(k==='A')return [brief.job,'겨울 “도윤아, 판이 돌면 잡아 줘. 종이가 찢어질 것 같아.”',brief.after];
    }
    if(key()==='5-4'&&k==='C'&&a.facts['5-3']){
      const small=a.facts['5-3'].fact==='potNear';
      return ['종이띠의 꽃과 대조하기',brief.why,(small?'민서 “화분을 가운데로 모았을 때 보였던 꽃이야. 여기에도 꽃잎이 네 장!”':
        '도윤 “화분을 양쪽 끝으로 벌릴 때 본 그 꽃 맞지?” 민서 “응, 꽃잎이 네 장이야.”')+'\n'+brief.pre];
    }
    if(key()==='5-1'&&!map.oldStorm){
      if(k==='F')return ['리안과 창가 물살 얼리기','리안 “발 조심해! 창 밑으로 연못 물이 넘어와.”',
        s.visited.includes('B')?'리안이 통로를 덮친 물살을 얼렸다. “민서야, 여기서 같이 보자. 안 미끄러지게 내 팔 잡아.”':
          '리안이 통로를 덮친 물살을 얼렸다. “민서야, 내 팔 잡아. 겨울이가 물줄기부터 돌려 줄 거야.”',map.pair[3]];
      if(k==='C')return ['빗속에서 움직이는 것 찾기','민서 “아까 내가 부를 때 분명히 움직였다니까.”',brief.pre];
      if(k==='A')return [brief.job,'민서 “내가 두드려 볼게. 겨울아, 넌 우산 끝을 봐 줘.”',brief.after];
    }
    if(key()==='4-6'&&!map.oldYard){
      if(k==='C')return ['조명대 설명 읽기','잠깐, 저 그림은 대기실 표지 아니야?',brief.pre];
      if(k==='A'&&lab?.inside)return ['물병에 남은 그림 맞추기','파란 등 아래에 물과 식량이 네 묶음 놓여 있다. 한 병에 반쪽짜리 파도가 있다.',brief.after];
      if(k==='A')return [brief.job,'거울을 돌려 세 지붕의 마름모를 비추자. 대기실이 있는 온실만 파란 불이 켜진다.',brief.after];
    }
    if(key()==='14-5'&&!map.oldDoor){
      if(k==='C')return ['문 위의 방송선 따라가기','어느 문이 오늘 쓰는 송신실로 이어질까?',brief.pre];
      if(k==='A')return [brief.job,'도윤 “문은 내가 잡을게. 겨울아, 네가 먼저 길을 봐 줘.”',brief.after];
    }
    if(key()==='13-6'&&!map.oldDawn){
      if(k==='C')return ['시간표 뒷면 펼치기','동관이랑 서관이 왜 선 하나로 이어져 있을까?',brief.pre];
      if(k==='A')return [brief.job,'민서 “같이 열면 전력이 모자란대. 모형으로 먼저 해 보자. 줄 하나가 지나가는 데 1분이야.”',brief.after];
      if(k==='B')return brief.extra;
    }
    if(key()==='14-2'&&!map.oldLock){
      if(k==='A')return [brief.job,'리안 “새로 들어오는 물은 막았어. 양쪽 물높이가 같아야 문이 안 걸려. 노란 선 보이지?”',brief.after];
      if(k==='C'){
        const answer=a.facts['14-1']?.fact;
        const voice=answer==='minFirst'?'민서가 수신기를 내게 돌려줬다. “겨울아, 선생님한테 이따 내 팔 괜찮다고 꼭 말해 줘.”':
          answer==='withMin'?'민서 “아까 같이 들어 줘서 고마워. 선생님한테 내 팔 괜찮다고, 이따 내가 말할게.”':'';
        return ['수문의 물자국 살피기','수문이 한쪽에 걸렸다. 노란 선에 남은 물자국을 보자.',[voice,brief.pre].filter(Boolean).join('\n')];
      }
      if(k==='F')return [map.pair[0],'새 물이 들어오면 아무리 빼도 안 줄어. 리안한테 가자.',
        '리안 “여기서 막고 있을게. 겨울아, 벽에 노란 줄 보였지? 저기까지 빼야 선로가 드러나.”\n'+map.pair[2],map.pair[3]];
    }
    if(key()==='14-2'&&a.facts['14-2']&&k==='A')
      return [brief.job,'배수구의 비닐은 치웠다. 부표를 올리고 배수조의 물을 옮겨 수문을 열자.',brief.after];
    if(key()==='14-3'&&a.facts['14-2']&&k==='F')
      return [map.pair[0],map.pair[1],'리안 “사진에서 본 노란 끈이야. 이쪽은 내가 치웠어. 손잡이 같이 들어 보자.”\n'+map.pair[2],map.pair[3]];
    if(key()==='14-4'&&!map.oldSpeaker){
      if(k==='C')return ['역무원 메모 읽기','민서가 찾아낸 구두 자국이 기차 그림 앞에서 끊겼다.',brief.pre];
      if(k==='F')return ['민서와 구두 자국 따라가기','선생님 구두 자국이 처마에서 갈라진다.',
        (s.visited.includes('B')?'민서 “빗소리가 멎으니까 종이 한 번 들려. 구두 자국이 저 종 그림까지 이어져.”':
          '민서 “처마 왼쪽에 이 젖은 천을 펴 둘게. 물받이 끝을 여기로 옮겨 봐.”')+'\n'+
        (s.trail?'샛문을 지도에 표시했다. ':'')+'14걸음 더 갈 수 있다.'];
    }
    if(key()==='12-6'&&!map.oldNorth){
      if(k==='C')return ['북문 문패 읽기','젖은 발자국이 떨어진 문패 옆에서 두 줄로 갈라진다.',brief.pre];
      if(k==='F')return ['민서와 발자국 조사하기','민서가 북문 앞에 쪼그려 앉았다.',
        '민서 “어제 비가 그치고 찍힌 자국이야. 동관 쪽에서 나와 반대편으로 꺾였어.”\n'+
        (s.trail?'샛문을 지도에 표시했다. ':'')+'14걸음 더 갈 수 있다.'];
      if(k==='>')return ['동관 숙소로 가기','민서가 우산을 창가에 세워 뒀다. 오늘은 여기서 쉬자.',''];
    }
    if(key()==='13-1'&&map.hands){
      if(k==='C')return ['서관 창에 누가 왔는지 보기',brief.why,brief.pre];
      if(k==='F'&&a.warm)return ['리안과 창가 물길 얼리기','물살이 센 곳을 리안과 얼리면 식당 창으로 바로 갈 수 있다.',
        (a.warm==='warmTogether'?'리안 “민서랑 같이 인사하고 싶은데 여기선 우산만 보인대.”':
          '민서 “리안아, 은결이 손난로로 녹인 손이잖아. 네가 먼저 흔들어.”')+
        ' 리안이 물살을 얼리고 흰 식탁보를 폈다. “이걸 창에 걸자. 뒤에서 비추면 손 그림자가 보일 거야.”',map.pair[3]];
      if(k==='F')return ['리안과 창가 물길 얼리기','물살이 센 곳을 리안과 얼리면 식당 창으로 바로 갈 수 있다.',
        '리안 “발밑은 얼렸어. 식탁보를 창에 걸고 뒤에서 비추자. 손 그림자라면 멀리서도 보일 거야.”',map.pair[3]];
    }
    if(key()==='11-5'&&s.solvedFloor?.focus==='B'){
      if(k==='C')return ['판독등이 비춘 글씨 읽기','판독대에 켜진 불빛이 바닥을 타고 이어진다. 이 선이 어디로 갈까?',brief.pre];
      if(k==='F'&&a.pass)return ['민서와 지갑 그림 대조하기','204번 표가 든 지갑을 꺼내 두 자리 그림을 찾아보자.',
        (a.pass==='passLoop'?'도윤이 가방을 돌리자 민서가 앞 고리의 지갑을 들었다.':'민서가 도윤의 가방 옆 주머니에서 지갑을 꺼냈다.')+
        ' 민서 “어제 본 그림이야. 겨울아, 내 옆에 앉아.”\n'+
        (s.trail?'표지 옆 샛문을 지도에 표시했다. ':'')+'14걸음 더 갈 수 있다.'];
      if(k==='F')return ['민서와 두 자리 찾기','불빛을 따라가며 두 줄의 발자국을 찾자.',
        '발자국이 나란히 선 곳에 ‘두 자리’ 표지가 있다. 민서 “저기야. 같이 들어 줄래?”\n'+
        (s.trail?'표지 옆 샛문을 지도에 표시했다. ':'')+'14걸음 더 갈 수 있다.'];
      if(k==='A')return [evidence().job,'민서와 이어폰을 한쪽씩 끼고 마지막 구절을 들어 보자.',brief.after];
    }
    if(key()==='13-2'&&(a.layout?.foldScan||!Array.isArray(a.work.A)&&!s.visited.includes('A'))){
      if(k==='C')return ['구겨진 안내판 살피기',brief.why,'은결이가 보여 준 기차 그림이다. 접힌 데서 두 갈래 길이 겹쳐 보인다.'];
      if(k==='A')return ['기차 그림에서 문까지 길 찾기',facts()['9-6']?'역 셔터를 통과할 때처럼 렌즈를 낮췄다. 접힌 안내판 안에서 기차 그림의 파란 줄을 따라가자.':'접힌 안내판 안으로 로봇을 넣었다. 기차 그림에서 파란 줄이 끊기지 않는 문을 찾자.',brief.after];
    }
    if(key()==='8-4'){
      // 예전 관측점 퍼즐로 시작한 저장은 마이크를 조사하지 않았다.
      if(k==='B'&&!a.layout?.boothScan&&(Array.isArray(a.work.B)||s.visited.includes('B')))
        return ['로봇으로 방송실 둘러보기','의자 밑과 책상 아래를 빠짐없이 살피자.','의자 밑에도, 책상 밑에도 아무도 없다. 민서 “아까 그 불은 뭐였지?”'];
      if(k==='C')return ['선곡기 옆의 불 확인하기','25번이 끝나면 꺼지는지 보자.',brief.pre];
      if(k==='A'&&!a.layout?.boothScan)return [brief.job,'쪽지에 적힌 26번으로 바꿔 보자.',brief.after];
    }
    if(key()==='11-1'&&k==='B'&&Array.isArray(a.work.B)&&!a.layout?.shutterScan)
      return ['로봇으로 아래쪽 문 확인하기','표시 두 곳을 지나 오른쪽 출구로 가자.','송신실 계단이 물에 잠겼다. 이대로는 내려갈 수 없다.'];
    if(key()==='9-4'){
      if(k==='B'&&Array.isArray(a.work.B)&&!a.layout?.fountainScan)
        return ['로봇으로 분수 테두리 보기','조절대 표식 두 개를 확인하고 반대편 출구로 가자.','수조 세 개 뒤에 배수문이 보인다.'];
      if(k==='A')return [brief.job,'세 부표의 높이가 점선에 맞으면 물에 잠긴 바닥이 드러난다.',brief.after];
    }
    if(key()==='10-2'&&!map.oldDial){
      if(k==='C')return ['물시계 눈금 읽기','물레 위의 계량컵이 축 바로 위에 멈췄다.',brief.pre];
      if(k==='A')return [brief.job,'겨울이 계량컵을 띄웠다. 책 그림 옆에 녹음실이 있을까?',brief.after];
      if(k==='F')return ['리안과 바닥 급류 막기','물시계 밑 통로까지 물이 밀려온다.',
        '리안 “바닥만 얼렸어. 물레로 내려오는 물은 그대로야. 민서야, 그 한 명이 누군지 아직 모르잖아.”\n'+map.pair[2],map.pair[3]];
    }
    if(key()==='10-6'&&k==='B'&&map.labels.B!=='접수표')
      return ['접수대 물받이 연결하기','접수표가 나오는 곳에 물이 샌다. 물길을 돌리자.','물줄기가 멎었다. 복도와 녹음실에서 출력된 표가 두 장 보인다.'];
    if(key()==='10-6'&&k==='A')
      return map.labels.A==='접수 시계'?[brief.job,'복도와 녹음실에서 같은 출발 벨이 울렸다. 두 시각을 비교하자.',brief.after]:
        ['보관함 확인음 답하기','확인음을 마지막 음부터 거꾸로 눌러 응답하자.',brief.after];
    if(key()==='2-3'&&map.labels.B==='사진 받침'){
      if(k==='C')return ['사진을 비춰 볼 곳 찾기',brief.why,brief.pre];
      if(k==='F')return ['리안과 채광창 앞 상자 치우기','창가에 상자가 쌓여 햇빛이 안 들어온다.',
        '리안이 마지막 상자를 밀어냈다. “네 손 그림자가 져. 옆에 있는 손잡이로 기울여 봐.”',map.pair[3]];
      if(k==='A')return [brief.job,'민서 “혹시 못 떠난 애가 있으면 어떡해? 여기부터 찾아보자.”',brief.after];
    }
    if(s.floor?.focus===k)return [s.floor.title,s.floor.hint,s.floor.meter];
    if(key()==='9-3'&&k==='B'&&map.labels.B!=='노선표')
      return ['노선도 비상 표지 밝히기','보라색 테두리가 반사경 빛을 되돌려 준다.','기둥 아랫부분에 볼록한 선이 만져진다.'];
    if(key()==='9-3'&&k==='A')
      return map.labels.A==='탁본'?[brief.job,'상층 보행 통로로 가야 한다. 두 줄의 높낮이를 비교하자.',brief.after]:
        ['안내음 거꾸로 누르기','안내음을 마지막 음부터 눌러 보행 통로를 찾자.',brief.after];
    if(key()==='6-1'){
      if(k==='F')return ['도윤과 발판 고정하기','리안이 젖은 가방을 내려놓으려다 발판이 흔들렸다.',
        '도윤이 발판을 고정했다. “리안아, 관찰창까지 가면 나한테 가방 줘. 오늘은 내가 멜게.”',map.pair[3]];
      if(k==='B'&&map.labels.B==='관찰창'&&!s.solvedFloor)return ['리안과 물 새는 지붕 찾기','유리창 너머로 본관과 모형이 겹쳐 보인다.',''];
      if(k==='C'&&map.exhibit&&s.solvedFloor?.focus==='B')return ['현황판에서 두 받이 찾기',brief.pre,
        '리안 “물방울은 보였는데 관이 두 개야. 겨울아, 이 가림판 좀 옮겨 줄래?”'];
      if(k==='C'&&s.solvedFloor?.focus==='B')return ['현황판에서 모형 수로 찾기','유리창에서 본 모형과 같은 관이 그려져 있다.',
        '리안 “내가 본 갈라진 관은 이거야. 표시등을 켜면 모형 수로 쪽으로 불이 들어오겠지?”'];
    }
    if(key()==='13-4'&&k==='F')return ['도윤과 운반대 살피기','운반대가 계속 흔들려서 걸쇠가 맞물리지 않는다. 도윤한테 가자.',allyLines[12][3]+'\n도윤이 흔들리는 발판을 붙잡았다.'];
    if(s.solvedFloor?.focus===k)return [s.solvedFloor.title,'',s.solvedFloor.msg];
    if(key()==='8-1'&&k==='C')return ['배식구 너머 파란 테이프 확인하기',
      s.visited.includes('F')?'리안이 식판 쪽을 가리켰다. 배식구 너머를 보자.':'리안이 식판 사이에서 종이 한 귀퉁이를 발견했다.',
      '배식구 너머로 종이 끝이 보인다. 식판 밑에 끼어 있다. 싱크대에서 샌 물이 벌써 종이까지 번졌다.'];
    if(key()==='8-1'&&k==='A'&&map.labels.A!=='지렛대')
      return ['식판 무게 나누기','식판이 한쪽에 쏠려 젖은 쪽지를 누른다.',brief.after];
    if(key()==='8-1'&&k==='B'&&map.labels.B!=='물받이')
      return ['식당 바닥 물길 잇기','식판 밑으로 번지는 물을 두 곳으로 빼내자.',brief.extra[2]];
    if(key()==='7-5'&&k==='B'&&map.labels.B!=='빗물통')
      return ['회랑 빗물 나눠 받기','창을 가린 빗물을 돌리려면 저장통을 비워야 한다.',brief.extra[2]];
    if(key()==='6-6'&&k==='B'&&map.labels.B==='호출기')
      return ['화물대 접근음 답하기','입구에서 들리는 순서대로 다섯 음에 답하자.','화물대 입구가 열렸다. 바퀴 자국 두 줄이 안쪽으로 이어진다.'];
    if(key()==='10-1'&&k==='C'){
      const night=(record.latest?.[9]||record.days[8])?.night?.fact;
      if(night==='stayWinter'||night==='stayDoyun')return ['부스에서 본 표지 찾기',brief.why,
        (night==='stayDoyun'?'도윤 “여기 있을게. 어제 글로 썼잖아.” 민서가 도윤의 가방을 옆에 놓았다.':
          '민서 “겨울아, 어제 말한 대로 진짜 넷이 같이 보네.” 내가 민서 곁에 앉았다.')+'\n'+brief.pre];
    }
    if(key()==='10-4'&&k==='A'&&s.visited.includes('B'))
      return [brief.job,'종이 앞뒤로 번진 잉크가 겹친다. 반사경으로 빛을 돌려 이름과 뒷면 글씨를 읽자.',brief.after];
    if(key()==='10-4'&&k==='B'&&Array.isArray(a.work.B))
      return ['로봇으로 종이띠 줄 찾기','창틀 아래로 로봇을 보내 파도가 그려진 줄을 찾자.',brief.extra[2]];
    if(key()==='10-5'&&k==='F'&&a.facts['10-4']?.fact==='tagHeld')
      return [map.pair[0],map.pair[1],'도윤 “파도 그려 놓은 자리 찾았어! 북쪽 의자에서 기다릴게.”\n'+map.pair[2]];
    if(key()==='1-6'&&!map.oldMast){
      if(k==='F')return ['리안과 창가의 짐 치우기',
        '민서 “분명 불이 켜져 있었는데… 왜 대답이 없지?”',
        s.mastRaised?'리안 “길이 열렸어! 저쪽 벽에서 녹음이 들려.”':'창문 앞을 막은 짐을 옮겼다. 리안 “기다리는 사람은 없어. 무전함 쪽에서 소리가 나.”',map.pair[3]];
      if(k==='C')return ['산장 무전함에 귀 기울이기','벽의 녹음 표시가 깜빡인다. 가까이 가 보자.',brief.pre];
      if(k==='A')return [evidence()?.job||brief.job,'도윤이 고장 난 무전기를 주머니에 넣었다. “스물… 몇 명? 거기서 자꾸 끊겨.”',brief.after];
    }
    if(map.skid&&k==='C')return ['수레가 기운 쪽 살피기','분필 선을 덮은 짐을 치우려면, 어느 쪽이 낮은지부터 보자.',brief.pre];
    if(map.skid&&k==='B'&&s.skidLook)return [brief.extra[0],'판 밑에는 아무도 없다. 끌리는 소리는 어디서 났을까?',brief.extra[2]];
    if(key()==='1-4'&&!map.oldPost){
      if(k==='C')return ['초소 갈림길 살피기',brief.why,brief.pre];
      if(k==='A')return [brief.job,'초소에 남은 사진 다섯 장에서 두 학생의 움직임을 따라가자.',brief.after];
    }
    if(a.day===1&&k==='C'){
      const title=['비탈 거울 살피기','안내함 덮개 살피기','로봇을 넣을 자리 살피기','초소에서 열차 승객 안내 찾기','수레가 기운 쪽 살피기','무전함의 목소리 확인하기'];
      return [title[a.site],brief.why,brief.pre];
    }
    if(map.wetRail&&k==='A')
      return [brief.job,lab?.receipt?.paired?'민서와 은결의 반쪽을 붙여 사진에 담았다.':'로봇 바퀴 앞에 턱이 갈라진다. 물속에도 표찰이 걸렸을까?',brief.after];
    if(key()==='1-3'&&k==='A'&&(!Array.isArray(a.work.A)||a.layout?.tagScan))
      return [brief.job,'민서 “저기 끈 보이지? 로봇 카메라로 표찰을 찍어 줘.”',brief.after];
    if(k==='B'&&key()==='1-2'&&(a.layout?.lantern||!Array.isArray(a.work.B)&&a.escape?.signalDry===true))
      return [brief.extra[0],'도윤이 덮개 쪽에서 비상등을 겨눈다. 불을 켜 달라고 하면 파란 점선이 마름모로 통하는 길을 보여 준다.',brief.extra[2]];
    if(k==='A'&&key()==='1-1'&&s.solvedFloor?.focus==='C')
      return [brief.job,'기체는 낮아졌는데 아직 떠 있어. 정차대의 큰 반사경으로 착륙 신호를 보내자.',brief.after];
    if(key()==='3-4'&&k==='A'){
      const via=s.repairs?.['10,3'];
      if(map.ticketScan&&s.x===map.marks.A[0]&&s.z===map.marks.A[1])
        return [brief.job,'열넷이 다 지나갔을까? 카메라를 고정하고 옆 틈으로 조명만 옮겨 보자.',brief.after];
      const tip=via==='power'?'도윤 “내가 떨림을 잡았어. 이쪽으로 로봇 보내.”':
        via==='board'?'리안 “네가 놓은 판을 따라 로봇도 건너왔어. 저기 표 꽂힌 거 보여?”':
        s.tiles[3][10]==='!'?'로봇 앞에 흔들리는 발판이 있다. 도윤에게 부탁하거나 구조판을 쓰면 바로 건널 수 있다. 북쪽 통로로도 돌아갈 수 있다.':brief.why;
      return [brief.job,tip,brief.after];
    }
    if(k==='A')return [evidence()?.job||brief.job,brief.why,brief.after];
    if(key()==='5-2'){
      if(k==='B'&&map.labels.B==='탐사정'){
        return ['물속 발판에 흰 줄 걸기','흙탕물 아래 발판이 안 보여. 줄에 적힌 수심은 45cm야.',
          s.visited.includes('F')?'흰 줄이 팽팽해졌다. 민서가 줄을 따라 우산 쪽으로 성큼성큼 간다.':
            '흰 줄이 물 위에 떠올랐다. 리안 “잠깐, 민서야! 물가에 쏟아진 화분부터 치워야 해.”'];
      }
      if(k==='F'&&!s.visited.includes('B'))return ['리안과 화분 치우기','깨진 화분이 물가까지 굴러왔다. 리안이 반대쪽을 잡았다.',
        '리안 “여기서 띄우면 되겠다. 잠깐만, 우산까지 얼마나 깊은지 보고 가자.”',map.pair[3]];
      if(k==='F'&&s.visited.includes('B'))return ['리안과 화분 치우기','민서가 줄을 따라가려다 깨진 화분 앞에서 멈췄다.',
        '리안 “이제 발밑은 괜찮아. 민서야, 같이… 잠깐!”\n민서가 먼저 줄을 잡고 우산 쪽으로 간다.',map.pair[3]];
    }
    if(k==='B'&&key()==='4-2'&&a.facts['4-1'])return [
      brief.extra[0],a.facts['4-1'].fact==='claimMap'?
        '배달 지도에서 봤던 반쪽 해다. 어느 문패인지 빛을 보내 보자.':
        '리안이 비를 막아 준 자리의 반쪽 해다. 두 문패 중 어디에 있을까?',
      '오른쪽 문패에 반쪽 해가 보인다. 어제의 반환표 도장과 꼭 맞는다.'];
    if(k==='B')return brief.extra||side[map.aux];
    if(k==='F'){
      const [job,why,done,obstacle]=map.pair;
      if(key()==='1-1'&&s.photoBeam)return [mirrorRescue.title,'착륙 신호를 보낸 반사경으로 리안이 붙든 사진 아래쪽을 비춰 보자.',
        '리안 “끈은 아직 왼쪽 다리 밑에 깔려 있어! 착륙대 받침을 옮겨 줘.”',obstacle];
      if(key()==='1-1'&&!map.oldLanding)return [job,'사진 끝이 물에 닿는다. 먼저 리안과 물살을 막자.',
        '리안이 착륙대 아래로 밀려드는 물을 얼렸다. “아직 왼쪽이 처져 있어. 겨울아, 받침 좀 옮겨 줘!”',obstacle];
      if(key()==='1-5'){
        const via=s.visited.includes('F')?s.rapidCrossing:s.repairs?.['1,4'];
        if(via)return ['리안과 수레 뒤쪽 받치기',
          via==='board'?'구조판 너머에 리안이 수레를 붙들고 있다.':'얼어붙은 물길 너머에 리안이 수레를 붙들고 있다.',
          (via==='board'?'구조판 끝에서':'얼음길 끝에서')+' 리안과 수레 뒤쪽을 받쳤다.\n리안 “잠깐, 같이 잡고 있어 봐. 왜 가벼운 쪽이 더 내려가 있지?”',obstacle];
      }
      if(key()==='14-1'){
        return [job,why,crossing()+'\n'+(eastAhead()?'도윤 “우리 문이 닫힐 때는 저쪽이 깜깜했거든. 다 나왔구나. …저거 선생님 목소리 아냐?”':
          '도윤 “우리가 나올 때 서관 문은 벌써 열려 있었어. 다 갔다는데… 선생님 목소리 들렸어?”')+'\n'+done,obstacle];
      }
      const team=encounter(a.day,a.site);
      const clue=s.trail&&key()==='8-2'?'발자국을 따라 창가로 난 샛문을 찾았다. 남은 걸음이 14 늘었다.':s.trail?'발자국이 끊긴 곳에 샛문이 있었다. 지도에 표시했다. 14걸음 더 갈 수 있다.':done;
      if(team){
        const title=['리안에게 상자 건네기','도윤과 내선 잡음 줄이기','도윤과 운반교 발판 걸기','도윤과 수거대 진동 잡기','리안 쪽 물살 줄이기','민서와 물 위 표식 따라가기','도윤과 승선 발판 잇기','민서와 발자국 찾기','리안과 물길 나누기','민서와 밑창 무늬 따라가기','도윤과 수신대 진동 잡기','리안과 지도 수레 멈추기','민서와 젖은 발자국 비추기','도윤과 짐칸 받침 고정하기'][a.day-1];
        const line=team.view(team.start(a.facts)).line;
        if(key()==='3-6'&&a.facts['3-5']?.fact==='redUnder')
          return [title,line,'도윤 “줄은 내가 잡고 있을게. 민서야, 아까 어디서 봤어?”',obstacle];
        const opened=obstacle?'':clue;
        return [title,line,[allyLines[a.day-1][a.site],opened].filter(Boolean).join('\n'),obstacle];
      }
      return [job,why,allyLines[a.day-1][a.site]+'\n'+clue,obstacle];
    }
    if(k==='C'&&key()==='9-1'&&a.stationKit==='blankTicket')return [
      '시각 없는 표와 막차 기록 대조하기','어젯밤 도면 위에 펼친 표다. 역무용 수신기에는 열차 시각이 남았을까?',
      '도윤이 어젯밤 표를 수신기 옆에 놓았다. “이쪽엔 막차 시각이 있어. 근데 출발했다는 거야, 취소됐다는 거야?”'];
    if(k==='C'&&key()==='8-2'&&a.facts['8-1'])return [
      '젖은 쪽지 가장자리 살피기',brief.why,
      (a.facts['8-1'].fact==='earBoard'?'도윤이 재생기 뒤의 테이프와 쪽지 모서리를 맞댔다. ':
        '리안이 젖은 이어폰을 치우고 민서가 쪽지를 펼쳤다. ')+brief.pre];
    if(k==='C'&&key()==='6-6'&&a.facts['6-5']?.fact==='siphon')return [
      '물이 빠진 자리에 난 바퀴 자국 따라가기','출구를 비우니 화물대 쪽으로 두 줄이 이어진다.',
      '사이펀으로 물을 뺀 자리에서 바퀴 자국을 따라왔다. '+brief.pre];
    if(k==='C')return ['현장 단서 살피기',brief.why,brief.pre||brief.why];
    if(k==='P')return ['비상 가방 챙기기','지도에서 우회 거리를 확인하자.','구조판 한 개와 능력 한 번을 얻었다.'+(a.site<5?' 다음 현장에서도 능력 한 번이 추가된다.':'')];
    if(k==='>'&&a.day===1){
      const place=chapter.sites[a.site+1]?.name||'산장 대기실';
      return ['출구 · '+place,brief.after,''];
    }
    if(k==='>'&&key()==='9-1')return ['광장으로 이동하기','유리창에 물이 쏟아진다. 병원행 글자는 아직 켜져 있다.',''];
    if(a.site===5&&a.day===14)return ['중앙 홀에서 우리 반과 합류하기','선생님과 친구들이 2번 승강장 앞에서 기다리고 있다.',''];
    return ['출구로 이동하기',a.site===5?'네 명이 함께 이 구역을 떠나자.':'다음 목적지는 '+chapter.sites[a.site+1].name+'.',''];
  }
  function prioritize(k){
    if(!k||alternative(map,s)!==k||a.team||lab||Array.isArray(a.work[s.focus]))return false;
    const order=s.plan||map.order;
    s.plan=k+order[0]+order.slice(2);
    s.focus=k;s.shortcut=null;s.detour=false;
    save();return true;
  }
  function joint(){
    if(!s||s.floor?.focus===s.focus||s.lost||s.tiles[s.z][s.x]!==s.focus)return null;
    if(s.focus==='F'&&s.photoBeam===1)return mirrorRescue;
    return s.focus==='F'?encounter(a.day,a.site):s.focus==='A'?evidence():null;
  }
  function openTeam(reset=false){
    const cfg=joint();if(!cfg)return false;
    if(reset||!a.team?.state||!Array.isArray(a.team.past)){
      a.team=beginWork(cfg,facts());
      if(s.focus==='A'&&map.wick&&s.wickSide){
        const right=s.wickSide==='right';
        a.team.state.pos=right?2:0;
        a.team.state.edge=s.wickSide;
        a.team.state.msg=right?'도윤 “오른쪽 끝에 꽃집이라고 적혀 있어. 앞에는 뭐지?”':
          '겨울 “마중길로… 역시 그 길이야!” 도윤 “잠깐, 그 뒤까지 읽어 봐.”';
      }
      if(key()==='9-1'&&s.focus==='F'&&a.stationKit==='chalkLine')a.team.state.chalk=true;
    }
    save();return true;
  }
  function assist(i){
    const cfg=joint();if(!cfg||!a.team)return;
    if(i==='undo'){a.team.state=a.team.past.pop()||a.team.state;save();return;}
    const out=cooperate(cfg,a.team,i);
    if(!out){save();return;}
    if(s.focus==='A'){
      s.evidence={text:out.text,fact:out.fact,memory:out.memory,route:out.route||''};
      a.facts[key()]=s.evidence;
      a.team=null;collect('A');
      return out;
    }
    // 보상을 먼저 반영해야 침수 뒤에도 똑같은 상태에서 출발한다.
    if(out.bonus)s.cell++;
    s.cooperation={text:out.text,bonus:!!out.bonus,title:cfg.title};
    a.team=null;collect('F');
    return out;
  }
  function closeLab(){lab?.dispose();lab=null;kind=station=null;}
  function openLab(reset=false,muted=false){
    closeLab();
    if(s.floor?.focus===s.focus)return false;
    const k=s.tiles[s.z][s.x];
    if(k!==s.focus||!['A','B'].includes(k)||s.lost||joint())return false;
    station=k;kind=k==='A'?brief.puzzle:map.aux;
    // 기존 저장에서 사람이 먼저 움직인 거울은 그 배열 그대로 이어서 풀게 한다.
    if(a.day===1&&a.site===1&&k==='B'&&a.drone===undefined)a.drone=!a.work[k]?.length;
    // 구버전에서 열어 봤다면 빈 입력 배열도 유지한다. 현재 판의 변경값은 재개·초기화 때도 같다.
    const slot=a.site+k;
    if(!Array.isArray(a.work[k])){
      a.layout={slot,...labPreset(a.day,a.site,k)};
      if(a.layout.awningRain){
        if(!map.awningRain)delete a.layout.awningRain;
        else a.layout.pick=a.pick;
      }
      if(!map.wick)delete a.layout.wick;
      if(a.layout.seedTray){
        if(map.oldTray)delete a.layout.seedTray;
        else a.layout.trapped=s.trapped||(a.facts['5-2']?.fact==='ice'?'right':'left');
      }
      if(a.layout.storm&&map.oldStorm)delete a.layout.storm;
      if(!map.exhibit)delete a.layout.exhibit;
      else if(a.layout.exhibit)Object.assign(a.layout,{leak:map.leak,spin:s.jet,plan:!a.pick,marks:s.visited.includes('F')});
      if(map.oldPost)delete a.layout.post;
      if(map.oldPrint)delete a.layout.printShop;
      if(a.layout.printShop==='B'){
        a.layout.shopMap=a.facts['4-1']?.fact==='claimMap';
        a.layout.helped=s.visited.includes('F');
      }
      if(!map.viaduct)delete a.layout.viaduct;
      else if(a.layout.viaduct){
        a.layout.leftLow=map.leftLow;
        a.layout.hasMap=a.facts['3-1']?.fact==='eastMap';
      }
      if(!map.ticketScan)delete a.layout.ticketScan;
      else if(a.layout.ticketScan)a.layout.access=s.repairs?.['10,3']||'detour';
      if(!map.hill)delete a.layout.hill;
      else a.layout.tearLeft=map.tearLeft;
      if(!map.deskBell)delete a.layout.deskBell;
      if(a.layout.landing){
        if(map.oldLanding)delete a.layout.landing;
        else {a.layout.pick=a.pick;a.layout.boards=s.bridge;}
      }
      if(map.duty&&k==='B'){
        a.layout.dutyCall=true;a.layout.staff=facts()['1-6']?.fact==='phoneDoor';
      }
      if(a.layout.roofRadio){
        if(map.oldReceiver)delete a.layout.roofRadio;
        else a.layout.westTower=a.facts['14-1']?.fact==='whiteRadio';
      }
      if(key()==='2-3'&&map.labels.B!=='사진 받침')delete a.layout.atticPhoto;
      if(key()==='13-6'&&map.oldDawn)delete a.layout.dawn;
      if(a.layout.dawn)a.layout.pair=a.facts['13-5']?.fact==='together';
      if(key()==='1-2'&&k==='B'){
        if(map.oldTrail)delete a.layout.trailLight;
        if(a.escape?.signalDry===true)a.layout.lantern=true;
      }
      if(a.layout.atticPhoto==='A')a.layout.photoClip=s.photoClip;
      if(a.layout.cartScan)a.layout.track=facts()['12-3']?.fact||'';
      if(a.layout.trackLock){
        if(map.oldLock)delete a.layout.trackLock;
        else {a.layout.route=facts()['13-6']?.fact||'';a.layout.cart=a.facts[key()]?.fact;}
      }
      if(a.layout.rainMic)a.layout.trail=s.visited.includes('F');
      if(a.layout.yard){
        if(map.oldYard)delete a.layout.yard;
        else a.layout.flowerMap=a.facts['4-3']?.fact==='flowerMap';
      }
      if(a.layout.boothDoor){
        if(map.oldDoor)delete a.layout.boothDoor;
        else {a.layout.bell=a.facts['14-4']?.fact||'';a.layout.role=a.facts[key()]?.fact||'';}
      }
      if(a.layout.handScreen)a.layout.liftShade=a.pick===1;
      if(a.layout.shutterScan)a.layout.footSteps=s.visited.includes('F');
      if(a.layout.poolScan)a.layout.stamp=a.facts['11-3']?.fact==='seal';
      if(a.layout.foldScan){
        a.layout.photo=facts()['9-6']?.fact||'';
        a.layout.awning=a.facts['13-1']?.fact||'';
      }
      if(a.layout.deckScan)a.layout.lens=a.facts['8-4']?.fact||'';
      if(a.layout.sign){
        if(map.oldBoard)delete a.layout.sign;
        else {a.layout.pick=a.pick;a.layout.channel=s.channel;}
      }
      if(map.oldDial)delete a.layout.waterDial;
      if(a.layout.stairDrain){
        if(!map.stair)delete a.layout.stairDrain;
        else a.layout.nozzle=s.solvedFloor?.q.nozzle===8?8:7;
      }
      if(a.layout.waterDial){
        a.layout.plank=a.facts['10-1']?.fact==='clinicPlank';
        a.layout.rain=facts()['9-6']?.fact==='rainNote';
      }
      if(a.layout.earLead&&a.facts['10-4'])a.layout.north=a.facts['10-4'].fact==='tagHeld';
      if(a.layout.pondScan)a.layout.rimClear=s.visited.includes('F');
      if(a.layout.port==='galley')a.layout.lift=map.wetSide===1;
    }
    const preset=a.layout?.slot===slot?a.layout:{};
    lab=createLab(kind,(map.seed+(k==='B'?3967:0))%10000,a.day,{...preset,drone:a.day===1&&a.site===1&&k==='B'&&a.drone===true});
    lab.setMuted(true);
    if(reset||!Array.isArray(a.work[k]))a.work[k]=[];
    for(const i of a.work[k])lab.act(i);
    if(map.skid&&k==='B'&&s.skidLook!==lab.inside){s.skidLook=lab.inside;supportName();}
    if(map.deskBell&&k==='A')s.bellOff=!!lab.inside;
    lab.setMuted(muted);save();return true;
  }
  function act(i){
    if(!lab||!Number.isInteger(i)||lab.solved)return false;
    lab.act(i);
    a.work[station].push(i);
    if(map.deskBell&&station==='A'){
      s.bellOff=!!lab.inside;
      if(lab.solved&&lab.receipt){
        s.evidence={...lab.receipt,text:brief.clue};
        a.facts[key()]={...s.evidence};s.bellAt=s.step;
      }
    }
    if(map.skid&&station==='B'&&s.skidLook!==lab.inside){s.skidLook=lab.inside;supportName();}
    if(lab.solved){
      if(lab.rubbing==='paper'){
        s.evidence=lab.trace;
        a.facts[key()]={...s.evidence};
      }
      if(station==='B'&&a.layout?.wick&&lab.receipt)s.wickSide=lab.receipt.side;
      if(station==='B'&&a.layout?.awningRain&&lab.receipt)s.rainQuiet=true;
      if(a.layout?.trailLight&&lab.receipt)s.strip=lab.receipt.light;
      if(a.layout?.exhibit&&lab.receipt){
        if(station==='B'){s.jet=lab.receipt.spin;supportName();}
        else{s.evidence={...lab.receipt,text:brief.clue};a.facts[key()]={...s.evidence};}
      }
      if(key()==='1-3'&&station==='A'&&a.layout?.wetRail&&lab.receipt?.paired)
        a.facts[key()]={fact:'railEcho',memory:brief.clue,text:brief.clue};
      if(key()==='1-2'&&station==='A'&&s.strip)
        a.facts[key()]={fact:'trailBadge',light:s.strip,memory:brief.clue,text:brief.clue};
      if(a.layout?.sign==='B'&&lab.receipt){
        s.channel=lab.receipt.channel;s.flowMemory=lab.receipt.memory;
      }
      if(a.layout?.atticPhoto==='B'&&lab.receipt)s.photoClip=lab.receipt.edge;
      if(a.layout?.waterDial==='A'){
        s.evidence={fact:'bookDial',memory:brief.clue,text:brief.clue};
        a.facts[key()]={...s.evidence};
      }
      if(a.layout?.cartScan&&lab.receipt)a.facts[key()]={...lab.receipt};
      if(a.layout?.stairDrain&&station==='A'&&lab.receipt){
        s.evidence={...lab.receipt,text:brief.clue};
        a.facts[key()]={...s.evidence};
      }
      if(a.layout?.trackLock&&lab.receipt&&a.facts[key()]){
        const item=a.facts[key()];
        Object.assign(item,lab.receipt,{memory:item.memory+' '+brief.clue});
      }
      if((a.layout?.dawn||a.layout?.roofRadio||a.layout?.sign==='A')&&station==='A'&&lab.receipt){
        s.evidence={...lab.receipt};
        if(a.layout.sign&&s.flowMemory)s.evidence.memory=s.flowMemory+'\n'+s.evidence.memory;
        a.facts[key()]={...s.evidence};
        brief={...brief,clue:s.evidence.memory};
      }
      if(a.layout?.seedTray==='B'&&lab.receipt){s.trapped=lab.receipt.trapped;supportName();}
      if(a.layout?.seedTray==='A'&&lab.receipt){
        s.evidence={...lab.receipt,text:lab.receipt.memory};
        a.facts[key()]={...s.evidence};
        supportName();
      }
      if(a.layout?.post==='A'&&lab.receipt){
        s.evidence={...lab.receipt,text:brief.clue};
        a.facts[key()]={...s.evidence};
      }
      if(a.layout?.landing&&station==='B'&&lab.receipt){
        a.facts[key()]={...lab.receipt};
        a.log[Math.max(0,a.log.length-1)]='드론은 무전기만 배달했다. '+lab.receipt.memory;
      }
      if(lab.port==='intake'){
        s.evidence=lab.receipt;
        a.facts[key()]={...s.evidence};
      }
      const k=station;delete a.work[k];closeLab();return collect(k);
    }
    save();return false;
  }
  function walk(d,tool){
    const guard=s.floor&&floorFor(map)?.guard;
    if(guard&&!s.lost&&Number.isInteger(d)&&d>=0&&d<4){
      const msg=guard(s.floor.q,s,s.x+[0,1,0,-1][d],s.z+[-1,0,1,0][d]);
      if(msg)return msg;
    }
    const msg=move(map,s,d,tool);save();return msg;
  }
  function operate(){
    const k=s.focus,out=playFloor(map,s,a.seconds);
    if(!out)return null;
    if(!out.done){save();return out;}
    if(k==='>'){save();return out;}
    if(out.evidence){
      a.facts[key()]=out.evidence;
      if(k==='A')s.evidence=out.evidence;
    }
    if(!collect(k))throw new Error('현장 목표를 저장하지 못했습니다. '+key());
    const text=k==='C'||(k==='F'&&key()==='1-4')?'':k==='A'?[out.evidence?'':brief.clue,brief.after].filter(Boolean).join('\n'):
      k==='B'?(key()==='6-1'?'리안 “관이 갈라진 자리가 보였어! 현황판에서 저 모형을 찾아보자.”':brief.extra[2]):allyLines[a.day-1][a.site];
    return {...out,msg:[out.msg,text].filter(Boolean).join('\n')};
  }
  function next(){
    if(s.focus!=='>'||!take(map,s,'>'))return;
    a.spent+=s.spent;a.carry=s.visited.includes('P')?1:0;
    if(a.site===5){
      const day=a.day,run={day,pick:a.pick,pack:a.pack,fails:a.fails,spent:a.spent,seconds:Math.round(a.seconds),facts:a.facts};
      if(day===1&&a.escape)run.escape={...a.escape};
      if(a.reply)run.reply=a.reply;
      const fresh=day>record.days.length;
      if(fresh)record.days.push(run);
      else (record.latest??={})[day]=run;
      const best=record.best[day];
      if(!best||run.pack>best.pack||run.pack===best.pack&&run.spent<best.spent)record.best[day]=run;
      a=null;s=null;save();return {day,run,fresh};
    }
    a.site++;a.work={};a.field=null;a.checkpoint=null;a.team=null;load();return {site:a.site};
  }
  function time(dt){if(a){a.seconds+=dt;record.elapsed+=dt;}}
  return {watch:nightWatches(record,save),get record(){return record;},get active(){return a;},get map(){return map;},get chapter(){return chapter;},
    get site(){return brief;},get s(){return s;},get lab(){return lab;},get station(){return station;},
    reply:r=>replyFor(r||a,record),get joint(){return joint();},openTeam,assist,prioritize,operate,
    get alternate(){return !a||a.team||lab||Array.isArray(a.work[s.focus])?'':alternative(map,s);},
    get facts(){return facts();},
    get instrument(){
      if(map?.exhibit&&lab)return map.labels[station];
      if(station==='B'&&(map?.awningRain||map?.wick))return map.labels.B;
      if(map?.stair&&station==='A')return map.labels.A;return (a.layout?.viaduct||a.layout?.hill||a.layout?.printShop||a.layout?.deskBell||a.layout?.dutyCall||a.layout?.post||a.layout?.trailLight||a.layout?.landing||a.layout?.sign||a.layout?.waterDial||a.layout?.roofRadio||a.layout?.atticPhoto||a.layout?.dawn||a.layout?.trackLock||a.layout?.boothDoor||a.layout?.seedTray||a.layout?.storm||a.layout?.yard)&&lab?map.labels[station]:lab?.port||lab?.rubbing?map.labels[station]:station==='B'&&['도르래','이어폰','시험 종','기록기','식당 창'].includes(map.labels.B)?map.labels.B:lab?.title==='연못 탐사정'?'탐사정':items[kind];},begin,save,load,walk,retry,recover,job,openLab,closeLab,act,next,time,
    inspect(k){
      if(k===s.floor?.focus||k==='F'&&joint())return '';
      if(['P','C','F'].includes(k)&&collect(k))return job(k)[2];
      return '';
    }};
}
