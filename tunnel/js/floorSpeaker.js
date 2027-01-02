import {bellPanel} from './stationBell.js';

// 14-4. 마이크 막대와 두 방송 스피커는 모두 같은 동서 방향 벽에 달린다.
// 한 번 울리는 오늘의 안내 종만 비교한다. 반대쪽 스피커는 지난 폐쇄 안내만 반복한다.
const west=0x75d3ff,east=0xffc773,metal=0x577786,slate=0x173549,paper=0xfbf3d6,mint=0x6df4cf;
const direction=d=>d<0?'서쪽':'동쪽';
const edge=s=>s.x-18;
const row=s=>s.z===1&&Math.abs(edge(s))<=1;
function start(map,s,prior){
  const pair=prior?.['13-5']?.fact||'';
  return {stage:0,done:false,miss:false,first:pair==='together'?-1:1,pair,
    sign:!!prior?.['13-1'],shared:!!prior?.['10-4']};
}
function position(q,s){
  if(!q.stage)return 17;
  // 어느 쪽에서든 직접 눌러 보고 돌아갈 수 있다. 지도와 H는 정답으로 안내한다.
  if(q.stage===2)return 18+(!q.miss&&row(s)&&edge(s)||q.first);
  return 18;
}
function actors(q){
  const pair=q.pair==='together',side=pair?-1:1;
  const friend={id:pair?22:1,x:18-side*.57,z:.62,angle:side*.43,work:'cover',target:[18-side*.39,.76,.65]};
  const min={id:13,x:18+side*.56,z:.64,angle:-side*.46,work:q.stage?'listen':'cover',target:[18+side*.42,.78,.76]};
  return [min,friend];
}
function view(q,map,s){
  const x=position(q,s),near=row(s),base={point:[x,1],face:0,actors:actors(q),balance:near};
  if(!q.stage)return {...base,title:'역무실에 두 마이크 달기',marker:'방송대',meter:'서쪽 끝에서 시작',prompt:'막대 걸기',
    hint:q.pair==='together'?'도윤 “민서야, 어제 거울처럼 같이 받치자. 겨울아, 서쪽 걸쇠에 걸어 줘.”':
      q.pair==='winter'?'리안 “겨울아, 어제 거울 같이 들었지? 내가 이쪽 들게. 서쪽 끝을 걸어 줘.”':
      '민서 “방송 두 개가 겹쳐. 두 스피커 사이에 마이크 막대를 걸자.”'};
  if(q.stage===1)return {...base,title:'민서와 안내 종 녹음하기',marker:'첫 종',meter:'두 스피커 사이',prompt:'종소리 확대하기',
    hint:(q.shared?'민서 “204번 때처럼 한쪽씩 끼자. ':'민서 “한쪽씩 끼자. ')+'오늘 안내에만 종이 울린대.”'};
  if(q.stage===2){
    const at=edge(s)&&near,other=q.miss&&(!at||edge(s)!==q.first);
    return {...base,scope:near?q.first:0,marker:'안내 방송',title:'오늘의 방송 찾기',
      meter:other?direction(q.first)+' 스피커로':at?direction(edge(s))+' 스피커':'가까운 마이크가 먼저 떨린다',
      prompt:direction(x-18)+' 방송 듣기',
      hint:other?'민서 “1번은 폐쇄 안내야. '+direction(q.first)+'으로 가 보자.”':
        at?'한쪽 방송만 이어폰으로 나온다. 종으로 시작하는지 듣자.':
        near?'흰 선이 더 왼쪽에 찍힌 마이크 쪽으로 한 칸 움직이자.':
          '두 방송이 겹친다. 북쪽 벽의 마이크 막대로 돌아가자.'};
  }
  return {...base,title:'중앙 홀 쪽 승강장 표시하기',marker:'중앙 홀',meter:'중앙 홀에서 2번으로',prompt:'2번 표지 걸기',
    hint:q.sign?'민서 “어제 은결이가 창에 대 준 기차 그림이야. 중앙 홀 옆에 2번 표지를 걸자.”':
      '민서 “중앙 홀에서 탈 수 있는 건 2번이야. 가운데 판에 표시해 두자.”'};
}
function act(q,map,s){
  if(q.done||s.focus!=='A'||!row(s)||s.x!==position(q,s))return null;
  if(!q.stage){q.stage++;return {done:false,msg:'마이크 둘이 같은 시계에 연결됐다. 가운데 단자에서 안내 종을 잡자.'};}
  if(q.stage===1){
    q.stage++;return {done:false,msg:'첫 종을 확대했다. 더 왼쪽에 흰 선이 있는 줄을 보고 그쪽 스피커로 가자.'};
  }
  if(q.stage===2){
    if(edge(s)!==q.first){
      q.miss=true;
      return {done:false,msg:'종이 없다. “1번 승강장 통로를 폐쇄합니다.” 민서 “반대편으로 가자!”'};
    }
    q.stage++;
    return {done:false,msg:'땡. “중앙 홀과 연결된 2번 승강장만 이용해 주십시오.” 가운데에 표시하자.'};
  }
  q.done=true;
  const text='기차 그림 옆에 2번 표지를 걸었다. 민서가 수첩에도 같은 화살표를 그렸다.';
  return {done:true,msg:text,evidence:{text,memory:'첫 종이 '+direction(q.first)+' 마이크에 먼저 닿았다. 중앙 홀에서 2번 승강장으로 간다.',fact:q.first<0?'bellWest':'bellEast'}};
}
function draw(b,at,map,s,q){
  const {box,rod,light,tube}=b;
  for(const d of [-1,1]){
    const x=18+d,c=d<0?west:east;
    const marked=q.stage===3&&d===q.first;
    box(x,.63,.18,.71,1.18,.36,metal);
    box(x,.96,.40,.62,.60,.14,slate);
    tube(x,.966,.493,.455,.103,.455,c,0,0,Math.PI/2);
    tube(x,.966,.553,.365,.048,.365,slate,0,0,Math.PI/2);
    for(let i=-2;i<=2;i++)box(x,.966+i*.064,.58,.309-Math.abs(i)*.032,.023,.026,metal);
    const on=marked?mint:q.miss&&d!==q.first?0xff836a:c;
    light(x,1.32,.418,.52,.065,.073,on);
    box(x,.71,.62,.26,.104,.216,slate);
    light(x,.775,.672,.165,.025,.087,on);
    if(marked||q.miss&&d!==q.first){
      const n=marked?2:1;
      for(let i=0;i<n;i++)light(x+(i-(n-1)/2)*.135,.51,.38,.076,.226,.051,on);
    }
  }
  box(18,.65,.15,.92,1.15,.28,metal);
  box(18,1.003,.324,.833,.439,.114,slate);
  // 창에 대 주던 기차 그림, 화살표, 2번 승강장.
  box(17.79,1.027,.398,.222,.202,.027,paper);
  box(17.79,1.045,.419,.153,.071,.022,slate);
  for(const k of [-1,1])box(17.79+k*.059,.893,.405,.048,.061,.031,paper);
  if(q.done){
    rod(17.975,1,.421,18.103,1,.421,.033,paper,'lit');
    for(const k of [-1,1])rod(18.049,1+k*.053,.421,18.105,1,.421,.029,paper,'lit');
    for(const dy of [-1,0,1])light(18.246,1+dy*.114,.421,.134,.032,.035,mint);
    for(const k of [-1,1])light(18.246+k*.059,1+k*.055,.421,.028,.106,.031,mint);
  }else{
    light(18.16,1,.405,.304,.037,.039,paper);
    light(18.16,1.087,.405,.055,.053,.039,paper);
  }
  box(18,.68,.477,.748,.11,.413,slate);
  if(q.stage){
    rod(17.49,.757,.633,18.51,.757,.633,.052,metal);
    for(const d of [-1,1]){
      rod(18+d*.51,.75,.633,18+d*.51,.869,.633,.065,slate);
      tube(18+d*.51,.891,.633,.102,.127,.102,d<0?west:east);
      rod(18,.735,.694,18+d*.159,.77,.778,.017,paper);
      box(18+d*.159,.77,.778,.041,.072,.037,paper);
    }
  }else rod(16.85,.779,.66,17.565,.796,.634,.058,metal);
}
function grip(q,map,s){
  if(!row(s)||q.done||s.x!==position(q,s))return null;
  return {motion:'cover',hero:[s.x+(s.x===18?.155:.047),.78,.698]};
}
function frame(cam,map,s,ratio){
  if(!row(s)||s.dir!==0||!s.floor)return;
  const depth=Math.max(.84,1.45/ratio-.49);
  const u=Math.max(0,1-Math.hypot(cam.position.x-s.x,cam.position.z-s.z)*1.28);
  const where=s.x===18?18:s.x+(18-s.x)*.247;
  cam.position.x+=(where-s.x)*u;
  cam.position.z+=depth*u;
  cam.position.y+=(.14+depth*.39)*u;
  cam.rotation.x+=(-.365-cam.rotation.x)*u;
}
export const floorSpeaker={key:'14-4',focus:'A',label:'방송대',extra:6,start,view,act,grip,frame,draw,panel:bellPanel,
  hide:(x,z)=>x>=17&&x<=19&&!z};
