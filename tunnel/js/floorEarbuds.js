// 8-1. 배식 카트의 긴 변은 남쪽 통로, 손잡이는 서쪽 통로에 닿는다.
// 두 길의 출발점은 도윤이 멈춰 선 F. 1부의 손등 답신이 끝나야 그 손을 놓는다.
const base=[1,11],north=[1,10],east=[2,11];
const same=(s,[x,z])=>s.x===x&&s.z===z;
const local=s=>s.x>=1&&s.x<=3&&s.z>=9&&s.z<=11;
const atHand=(q,s)=>q.stage<2&&same(s,base);
const next=q=>[base,q.lift?east:north,q.lift?[3,11]:[1,9],q.lift?east:north][q.stage];
const deck=.155;
const mint=0x65efd1,cream=0xfff9dd,gold=0xffb544,ink=0x1a394d,steel=0x63819d,
  tray=0x9fbdc6,cord=0xfedb77,fish=0xff825e,blue=0x2c608b;
function start(map,s,history,escape,pick){
  return {stage:0,lift:pick===1,strap:escape?.strap??null,done:false};
}
function memory(q){
  return q.strap===true?'도윤 “민서 가방끈 묶을 때처럼 손이 안 펴져.”':
    q.strap===false?'도윤 “네가 바퀴를 띄웠을 때, 민서 손이 그 밑에 있었잖아.”':
      '도윤 “그날도 저렇게 바퀴가 떨렸어. 또 애들 쪽으로 밀릴까 봐…”';
}
function view(q,map,s){
  const point=next(q),at=same(s,point),hand=atHand(q,s),n=q.stage;
  const face=hand?1:q.lift?0:1;
  function goal(title,marker,prompt,meter,hint){
    return {point,title,marker,prompt,meter,hint,face,actors:people(q,s),
      showHero:at||hand,balance:at,listen:n===1,holdForReply:n===1&&hand,
      wait:'손등에 답이 올 때까지 도윤의 손을 잡고 있자.'};
  }
  if(!n)return goal('카트 앞에 멈춘 도윤에게 가기','도윤','손등에 신호 보내기','두 번, 쉬고 한 번',
    at?memory(q)+' 겨울 “나 여기 있어.”':
    '도윤이 한 걸음도 떼지 못한다. 그날 열차에서 내 손에 돌려준 신호를 기억할까?');
  if(n===1)return q.lift?
    goal('겨울이 앞바퀴만 띄우기','앞바퀴','앞바퀴 띄우기','이어폰 줄이 바퀴에 눌렸다',
      at?'리안 “바퀴 밑에 손 안 넣어도 돼. 줄 끝이 이쪽에 있어.”':'겨울 “도윤아, 내 뒤에서 봐 줘. 바퀴 밑에 뭐가 걸렸어.”'):
    goal('민서와 옆길에 구조판 놓기','구조판','구조판 펴기','물에 잠긴 옆길',
      at?'민서 “내가 건너편에서 받을게. 도윤아, 카트는 안 잡아도 돼.”':'겨울 “너랑 돌아갈게. 민서야, 구조판 반대쪽 좀 받아 줘.”');
  if(n===2)return q.lift?
    goal('바퀴를 든 채 옆으로 한 칸','이어폰 줄','리안에게 줄 넘기기','앞바퀴가 떠 있다',
      at?'리안 “끝만 내 쪽으로 밀어 줘. 옆에서 당겨 볼게.”':'도윤 “줄이 팽팽해. 오른쪽으로 가면 느슨해져.”'):
    goal('카트를 피해 구조판 건너기','민서','민서에게 손 건네기','판 양쪽이 고정됐다',
      at?'민서 “나 잡았어. 도윤아, 너도 같이 와.”':'도윤 “나도 이제 갈게. 겨울아, 너 바로 뒤에 있어.”');
  return goal(q.lift?'리안이 빼낸 이어폰 살피기':'도윤이 찾은 이어폰 살피기',
    '노란 이어폰','스티커 맞춰 보기','주황색 물고기 반쪽',
    q.lift?'리안 “귀에 끼우는 쪽에 스티커 붙어 있어. 나머지 반은 재생기에 있어!”':
      '도윤 “옆에서 보니 손잡이에 이어폰이 걸려 있어. 이 물고기 꼬리 본 적 있지?”');
}
function act(q,map,s){
  if(q.done||!same(s,next(q)))return {done:false,msg:'도윤이 있는 통로를 보자.'};
  if(q.stage===0){
    q.stage=1;
    return {done:false,quiet:true,msg:'두 번, 한 박자 쉬고 한 번. 도윤의 손등을 가볍게 두드렸다.'};
  }
  if(q.stage===1){q.stage=2;return {done:false,msg:q.lift?
    '앞바퀴만 살짝 떴다. 노란 이어폰 줄이 팽팽해졌다.':
    '민서가 오른손으로 판 끝을 받았다. 도윤이 카트에서 손을 뗐다.'};}
  if(q.stage===2){q.stage=3;return {done:false,msg:q.lift?
    '리안이 줄을 당겼다. 도윤 “다 빠졌어. 이제 내려도 돼.”':
    '내가 건너자 민서가 도윤에게도 손을 내밀었다. 도윤 “잠깐, 여기 뭐가 걸려 있어.”'};}
  q.done=true;q.pickStep=s.step;
  const text=q.lift?'도윤이 지켜보는 동안 겨울이 앞바퀴를 띄웠다. 리안이 노란 이어폰을 꺼냈다.':
    '민서와 구조판을 펴고 함께 돌아갔다. 도윤이 손잡이에 걸린 노란 이어폰을 찾았다.';
  const found='이어폰과 재생기에 붙은 스티커가 주황색 물고기 한 마리가 됐다. 뒤집어 보니 파란 테이프가 반쯤 뜯겨 있다.';
  return {done:true,msg:found,evidence:{fact:q.lift?'earLift':'earBoard',text:found,
    memory:'도윤이 내 손을 두 번, 쉬고 한 번 눌러 줬다. '+text+' '+found}};
}
const contact=[1.315,.948,11.008];
const hold=(id,x,z,angle,target)=>({id,x,z,angle,work:target?'cover':'',target});
function people(q,s,press=0){
  const hand=atHand(q,s),n=q.stage,far=n===2&&same(s,next(q));
  const min=hold(13,.64,9.44,1.63),ri=hold(1,3.274,10.344,-1.94);
  const dy=hold(22,1.634,11.034,-1.936);
  if(hand){
    dy.target=[contact[0]-.012,contact[1]-.029+press*.049,contact[2]];
    dy.work='cover';
  }else if(n&&q.lift){
    Object.assign(dy,{x:1.49,z:11.294,angle:1.808});
    if(n>=2)Object.assign(ri,{x:2.883,z:10.338,angle:-1.04,work:'cover',
      target:[2.627,.874,10.542]});
  }else if(n){
    Object.assign(dy,{x:.7,z:n===3?10.655:far?10.084:10.814,angle:far?2.88:2.15});
    Object.assign(min,{x:.645,z:9.473,angle:.883,work:'cover',target:[.877,.844,9.705]});
    if(far)Object.assign(min,{x:.685,z:9.55,angle:2.55,target:[.925,.945,9.256]});
    if(n===3)Object.assign(dy,{angle:1.718,work:'cover',target:[1.021,.941,10.568]});
  }
  return [dy,min,ri];
}
function palm(press=0){
  return {motion:'cover',hero:[contact[0]+.013,contact[1]+.097-press*.092,contact[2]]};
}
function grip(q,map,s){
  if(q.done)return;
  if(atHand(q,s))return palm();
  if(!same(s,next(q)))return;
  if(!q.lift&&q.stage===2)return {motion:'cover',hero:[.923,.946,9.3]};
  if(q.stage===3)return {motion:'cover',hero:q.lift?[2,.955,10.698]:[1.305,.955,10]};
  return {hero:q.lift?[s.x,.886,10.714]:[.927,.923,9.695]};
}
function frame(cam,map,s,ratio){
  const f=s.floor;if(!f||f.focus!==s.focus||s.dir!==f.face)return;
  const q=f.q,hand=atHand(q,s);
  if(!hand&&!same(s,next(q)))return;
  const span=Math.max(1,.82/ratio);
  cam.fov=Math.max(79,cam.fov);
  if(hand){
    const d=1.324*span;
    cam.position.set(1.311-.134*d,1.09+.646*d,10.84+d);
    cam.lookAt(1.314,.931,10.841);return;
  }
  if(q.lift){
    const d=1.423*span;
    cam.position.set(s.x+.877*d,1.055+.809*d,10.515+.614*d);
    cam.lookAt(s.x-.241,.728,10.438);
  }else{
    const d=1.581*span;
    cam.position.set(1.31-.872*d,1.078+.81*d,s.z+.472*d);
    cam.lookAt(1.376,.735,s.z+.021);
  }
}
function hide(x,z){
  return x===2&&z===10||z===11&&x>=1&&x<=3||x===1&&z>=9&&z<=10;
}
const height=(x,z,map,s,q)=>hide(x,z)?deck+(!q.lift&&q.stage>=2&&x===1&&z===9?.075:0):undefined;
// 귀에 꽂는 둥근 유닛 두 개와 줄, 화면의 음표를 함께 보인다.
function bud(b,x,y,z){
  b.rock(x,y,z,.126,.132,.134,cream);
  b.tube(x,y+.043,z,.098,.077,.1,gold);
  b.tube(x,y+.087,z,.055,.014,.058,ink);
  b.rod(x+.024,y,z+.024,x+.095,y-.096,z+.04,.049,cream);
}
export function fishPlayer(b,x,y,z,paired=true){
  if(paired&&b.restPlayer){b.restPlayer(x,y,z);return;}
  const {box,light,tube,rod}=b;
  box(x,y,z,.403,.082,.554,ink);
  light(x,y+.044,z-.092,.331,.016,.267,blue);
  for(const k of [-1,1]){
    tube(x+k*.075-.026,y+.061,z-.025,.072,.018,.061,cream);
    light(x+k*.075,y+.061,z-.10,.019,.018,.147,cream);
  }
  light(x,y+.063,z-.171,.16,.019,.029,cream);
  b.rock(x+.025,y+.059,z+.154,.156,.026,.10,fish);
  if(paired)for(const v of [-1,1])rod(x-.04,y+.06,z+.154,x-.119,y+.06,z+.154+v*.052,.043,fish,'lit');
  tube(x+.063,y+.077,z+.143,.026,.01,.026,ink);
}
// 8일의 이어폰 두 짝은 본체 모서리를 감싸고 노란 줄로 이어진다.
// 사진 속 은결이에게 돌려준 재생기에는 8일 아침의 테이프가 남지 않는다.
function tape(b,x,y,z){
  b.light(x+.144,y+.066,z+.038,.146,.015,.076,0x319fff,0,-.28);
  b.light(x+.204,y+.03,z+.052,.014,.069,.073,0x319fff);
  b.light(x+.204,y-.011,z+.045,.014,.028,.048,0x319fff);
}
export function packPlayer(b){
  fishPlayer(b,0,0,0);tape(b,0,0,0);
  bud(b,.248,.07,-.086);bud(b,-.233,.06,.148);
  const path=[[.248,.07,-.086],[.246,.062,.172],[.121,.058,.272],
    [-.09,.057,.283],[-.233,.06,.148]];
  for(let i=1;i<path.length;i++)b.rod(...path[i-1],...path[i],.034,cord,'lit');
}
export function trayPaper(b){
  b.light(0,0,0,.178,.012,.208,cream);
  b.light(.044,.004,.095,.084,.012,.045,cream);
  b.light(-.047,.01,.074,.075,.009,.054,0x319fff);
  for(let i=0;i<3;i++)b.light(.016,.011,-.069+i*.038,.099,.006,.009,ink);
}
export function playerSleeve(b){
  b.rock(.034,-.104,.074,.376,.18,.40,0xe3a680);
  b.rock(-.184,-.007,.102,.078,.114,.18,0xffcb96);
  b.rock(.196,-.026,.122,.092,.138,.199,0xffcb96);
  b.rod(.078,-.131,.191,.305,-.416,.695,.242,cream);
  b.rod(.115,-.17,.253,.318,-.455,.715,.283,blue);
}
function detail(cam,group,s,ratio){
  if(!group.userData.inspect||s.lookAway)return false;
  const q=s.solvedFloor?.q;
  if(!q||s.mode==='first'&&s.dir!==(q.lift?0:1))return false;
  const [x,z]=playerSeat(q);
  cam.aspect=ratio;cam.fov=Math.atan(Math.max(.48,.46/ratio))*360/Math.PI;
  cam.position.set(x+.04,1.821,z+.402);cam.lookAt(x,1.015,z);
  return true;
}
const playerSeat=q=>q.lift?[2,10.421]:[1.512,10];
function draw(b,at,map,s,q){
  const {box,rod,light}=b;
  for(const [x,z] of [base,north,east,[2,10],[3,11],[1,9]]){
    box(x,deck*.5-.19,z,.994,deck+.38,.994,x===2&&z===10?steel:blue);
    for(const k of [-1,1])light(x,deck+.004,z+k*.406,.821,.012,.021,steel);
  }
  if(!q.lift){
    for(const k of [-1,1])light(1+.321*k,deck+.03,9.535,.045,.06,1.25,cream);
    for(let i=0;i<4;i++)light(.936,.169,8.812+i*.228,.793,.013,.127,0x3292c2);
  }
  const last=q.stage>=3;
  // 재생기 모서리의 반쪽 물고기는 마지막에 이어폰 쪽 꼬리와 짝을 이룬다.
  const [x,z]=last?playerSeat(q):[1.796,10.245];
  box(x,.514,z,.138,.676,.114,steel);
  box(x,.859,z,.467,.108,.57,ink);
  fishPlayer(b,x,.95,z,q.done);
  if(q.done&&b.restPlayer)return;
  tape(b,x,.95,z);
  bud(b,x+.257,1.015,z-.088);
  const route=last?[[x+.257,1.015,z-.088],[x+.216,1.006,z+.166],[x,1.005,z+.281],[x-.21,1.006,z+.161]]:
    [[x+.257,1.015,z-.088],[x+.24,1.026,z+.225],[1.794,.959,10.544],[1.614,.834,10.565],
      ...(q.lift?q.stage===2?[[1.819,.453,10.558],[2.371,.218,10.425],[2.49,.418,10.484],[2.627,.874,10.542]]:
          [[1.709,.473,10.575],[1.982,.242,10.532],[2.37,.168,10.378],[2.537,.388,10.54]]:
        [[1.365,.858,10.35],[1.344,1.031,10.04],[1.343,.731,9.833]])];
  for(let k=1;k<route.length;k++)rod(...route[k-1],...route[k],.029,cord,'lit');
  bud(b,...route.at(-1));
  const [X,Y,Z]=route.at(-1);
  if(!q.done)for(const v of [-1,1])rod(X,Y+.055,Z,X-.067,Y+.055,Z+v*.041,.038,fish,'lit');
}
function build(b,layer){
  layer('side-board',({box,light})=>{
    for(let i=0;i<5;i++)box(0,.084+i*.166,0,.634,.159,.069,0xe7c088);
    for(const d of [-1,1])light(d*.292,.408,.04,.038,.793,.018,mint);
  });
  // 카트 국소 좌표의 원점은 고정된 뒷바퀴 축이다.
  layer('meal-cart',({box,tube,rod})=>{
    for(const z of [0,.772])for(const x of [-.371,.371]){
      tube(x,0,z,.265,.079,.265,ink,Math.PI/2);
      rod(x,0,z,x,.585,z,.061,steel);
    }
    for(const h of [.165,.488])box(0,h,.386,.965,.061,.924,steel);
    for(const k of [-1,1])rod(-.415,.491,.386+k*.258,-.672,.723,.386+k*.258,.052,cream);
    rod(-.672,.723,.128,-.672,.723,.644,.064,cream);
    for(let k=0;k<4;k++)box(.208,.558+.068*k,.263,.397,.052,.445,k%2?tray:cream,0,k*.055);
  });
  layer('hand-reply',({light})=>{
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5;
      light(.113*Math.sin(a),.113*Math.cos(a),0,.021,.069,.029,gold,-a);
    }
  });
}
const beats=[.177,.425,.974,1.451,1.699,2.248];
const busy=(group,q)=>q.stage===1&&!q.done&&(group.userData.stage!==1||group.userData.clock<2.42);
function animate(group,q,map,s,time,dt,playing){
  group.visible=!!q;
  const u=group.userData;
  u.inspect=false;
  if(!q||!q.done)u.shown=0;
  if(!q){u.stage=null;return;}
  // 물고기가 맞아 있음을 본 뒤 챙긴다. 대화창 안에서는 들여다보는 시간이 줄지 않는다.
  if(q.done&&s.step===q.pickStep&&same(s,next(q))){
    u.shown=(u.shown||0)+(playing?dt:0);u.inspect=u.shown<1.24;
  }
  const n=q.stage,hand=atHand(q,s),pulse=group.getObjectByName('hand-reply'),cart=group.getObjectByName('meal-cart');
  pulse.visible=false;
  if(u.stage!==n){
    u.stage=n;u.clock=n===1&&hand?0:3;u.heard=u.clock?6:0;
  }
  const tilt=q.lift&&n===2&&local(s)?.208:0;
  const board=group.getObjectByName('side-board');
  const angle=n>=2?-Math.PI*.5:0;
  u.board=(u.board??angle)+(angle-(u.board??angle))*(1-Math.exp(-11*dt));
  board.visible=!q.lift&&(n>=2||n===1&&same(s,north));
  board.position.set(.978,.204,9.695);board.rotation.x=u.board;
  u.angle=(u.angle??tilt)+(tilt-(u.angle??tilt))*(1-Math.exp(-8*dt));
  cart.position.set(2,deck+.133,9.606);
  cart.rotation.x=-u.angle;
  if(u.inspect)return {actors:people(q,s)};
  // 답신 도중 물자 우회로 바뀌어도 박자는 진행한다. 이동을 영원히 막지 않는다.
  if(!playing||n!==1||q.done||s.focus!=='F'&&!hand)return;
  u.clock+=dt;
  let sound='';
  if(u.clock>=beats[u.heard]){
    u.clock=beats[u.heard++];sound='knock';
  }
  if(!hand)return;
  const answer=u.heard>3||u.clock>1.279;
  const press=Math.max(0,...beats.map(b=>1-Math.abs(u.clock-b)/.118));
  if(press>.03){
    pulse.visible=true;pulse.position.set(1.314,answer?.993:.956,11.08);
    pulse.scale.setScalar(.65+.413*press);
  }
  const count=answer?u.heard-3:u.heard;
  const caption=u.clock>=2.42?'도윤 “응. 이제 같이 가자.”':
    (answer?'도윤이 내 손을 눌렀다　':'겨울이 손등을 두드렸다　')+['','톡','톡 톡 …','톡 톡 … 톡'][count];
  return {sound,caption,grip:palm(answer?.51:press),actors:people(q,s,answer?press:0)};
}
export const floorEarbuds={key:'8-1',focus:'F',label:'도윤',extra:12,start,view,act,grip,frame,detail,draw,build,animate,hide,height,busy};
