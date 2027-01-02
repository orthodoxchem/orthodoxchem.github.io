// 지붕길. 서관이 먼저 열렸을 때 선생님은 이미 확인소를 떠나 중앙 홀 쪽으로 옮겨 갔다.
// 이번 지붕의 두 수신 위치를 직접 비교한다. 먼 쪽이 언제나 더 좋은 것은 아니다.
const start=(map,s,prior)=>({stage:0,west:prior?.['13-6']?.fact==='eastFirst',first:0,done:false});
const best=q=>q.west?14:15;
const here=(s,x,z=4)=>s.z===z&&s.x===x;
const marks=(q,s)=>here(s,best(q))?4:here(s,14)||here(s,15)?2:here(s,13)?1:0;
const which=x=>x===14?'흰 원':'노란 별';
function target(q,s){
  if(!q.stage)return [13,5];
  if(q.stage===1)return [13,4];
  if(q.stage===2)return [here(s,15)?15:14,4];
  return [q.stage===3?29-q.first:best(q),4];
}
const gold=0xffbd41,mint=0x6fffd6,ink=0x18354a,steel=0x506982,white=0xe6f3ff;
const onRail=s=>s.z===4&&s.x>=13&&s.x<=15;
const atHook=s=>here(s,13,5);
const holding=(q,s)=>!q.done&&((atHook(s)&&q.stage<2)||(q.stage>0&&onRail(s)));
const surface=(map,x,z)=>((map.level[z*map.w+x]??.5)-.5)*.32;
function grip(q,map,s){
  if(!holding(q,s)||s.detour)return;
  return {hero:[s.x+.28,surface(map,s.x,s.z)+.698,s.z-.155]};
}
function frame(first,map,s,ratio){
  if(s.detour||s.floor?.focus!=='B'||s.focus!=='B'||s.dir!==0||!holding(s.floor.q,s))return;
  // 철판에서 두 지점을 함께 보고, 비교할 때는 수신기와 기둥 표식을 함께 본다.
  const hook=atHook(s),both=s.x===13&&!hook;
  const x=hook?13.21:both?14.16:14.59;
  const h=hook?1.02:.873;
  const D=Math.max(hook?1.04:ratio>1.6?2.07:1.76,(hook?.51:both?1.47:1.22)/ratio);
  first.fov=82;
  first.position.set(x+.153*D,h+.937*D,s.z-.32+.332*D);
  first.lookAt(x,h,s.z-.32);
}
function view(q,map,s){
  const point=target(q,s),[x,z]=point,ready=here(s,x,z);
  const bars=marks(q,s),signal='수신 '+('▮'.repeat(bars)+'▯'.repeat(4-bars));
  const common={point,face:0,showHero:!s.detour&&holding(q,s),marker:!q.stage?'수신기':q.stage===1?'철판':which(x)};
  if(!q.stage)return {...common,title:'난간에 걸린 수신기 집기',meter:'역 구내 방송 전용',prompt:'볼륨 올리기',
    hint:'민서 “저 목소리 좀 들어 봐. 방금 내 이름 부른 것 같아.”'};
  if(q.stage===1)return {...common,title:'철판 뒤에서 다시 듣기',meter:signal,prompt:'방송 듣기',
    hint:'철판 옆에서 목소리가 뚝뚝 끊긴다. 수신기 화면을 보자.'};
  const inside=onRail(s);
  if(q.stage===4&&ready){
    const h=surface(map,x,z);
    common.actors=[{id:13,x:x+.598,z:z-.088,angle:-Math.PI/2,work:'cover',target:[x+.392,h+.905,z-.351]}];
  }
  const other=q.first===14?15:14;
  const hint=q.stage===2?'리안 “철판 옆으로 나와 봐. 원이랑 별, 두 군데서 들어 보자.”':
    q.stage===3?which(q.first)+'에서 '+(q.first===best(q)?4:2)+'칸이었다. '+which(other)+'에서도 비교해 보자.':
    ready?'민서 “거기서 들려! 손 떨려? 내가 안테나 잡을게.”':'민서 “한 번만 더 듣자. 선생님이 왜 오지 말라고 했는지.”';
  return {...common,balance:inside,title:q.stage===4?'네 칸 뜬 자리에서 끝까지 듣기':'철판 밖 두 자리에서 수신 비교하기',
    prompt:q.stage===4?'민서와 끝까지 듣기':which(x)+'에서 듣기',meter:!inside?'철판 옆 원과 별':(s.x===13?'철판':which(s.x))+' '+signal+' · '+(ready?'E':which(x)),hint};
}
function act(q,map,s){
  const n=q.stage++;
  if(!n)return {done:false,msg:'“동관에 방송합니다. …민서야. 선생님이야.” 민서가 내 소매를 꽉 움켜쥐었다.'};
  if(n===1)return {done:false,msg:'“중앙 홀… 오지 마!” 민서 “우리 보고 오지 말라고? 어제 분명 거기서 만나자고…”'};
  if(n===2||n===3){
    if(n===2)q.first=s.x;
    const strong=best(q)===s.x;
    return {done:false,msg:which(s.x)+' · '+(strong?'네 칸. “중앙 홀로 바로… 계단이…”':'두 칸. “…홀… 치지직…”')};
  }
  q.done=true;
  const memory='“중앙 홀로 바로 오지 마. 계단이 무너졌어. 여기 스물일곱은 다 무사해. 너희 쪽에서 송신실로 가야 돼.”';
  return {done:true,msg:memory,evidence:{fact:q.west?'whiteRadio':'starRadio',first:which(q.first),memory}};
}
function draw(b,at,map,s,q){
  // 서쪽 금속 차폐판과 낮은 난간. 걸어가는 세 칸은 비워 둔다.
  const y=at(13,4);
  b.box(12.57,y+.59,4,.078,1.19,.86,steel);
  for(let j=-2;j<=2;j++)b.box(12.63,y+.57,4+j*.16,.048,1.12,.052,ink);
  b.light(12.63,y+1.19,4,.065,.046,.88,gold);
  for(const x of [13,14,15]){
    const h=at(x,4),c=x===15?gold:white;
    for(let k=0;k<2;k++)b.tube(x-.31+.62*k,h+.31,3.6,.046,.62,.046,steel);
    b.box(x,h+.598,3.6,.996,.06,.068,steel);
    if(x===13)continue;
    const n=x===14?16:10;
    // 바닥이 잠겨도 난간 기둥에 같은 모양이 남는다.
    const cx=x-.19,pitch=-.64;
    b.tube(cx,h+.825,3.56,.044,.435,.044,steel);
    b.box(cx,h+1.14,3.546,.544,.541,.056,ink,0,0,pitch);
    const p=(i,sign)=>{
      const a=i*Math.PI*2/n,r=(x===15&&i%2?.44:1)*(sign?.216:.31);
      return sign?[cx+r*Math.sin(a),h+1.176+r*Math.cos(a)*Math.cos(pitch),3.594+r*Math.cos(a)*Math.sin(pitch)]:[x+r*Math.sin(a),h+.035,4-r*Math.cos(a)];
    };
    for(const sign of [true,false])for(let i=0;i<n;i++)b.rod(...p(i,sign),...p(i+1,sign),sign?.053:.048,c,'lit');
  }
  // 수신기가 처음 걸려 있던 난간 끝. 들고 떠나면 고리만 남는다.
  const rack=at(13,5)+.685;
  b.tube(13.439,rack-.356,4.632,.049,.714,.049,steel);
  b.rod(13.439,rack,4.632,13.284,rack,4.632,.045,steel);
  b.rod(13.284,rack,4.632,13.284,rack+.061,4.676,.038,ink);
  const [x,z]=q.done?[best(q),4]:!q.stage?[13,5]:holding(q,s)?[s.x,s.z]:[13,4];
  const h=at(x,z)+.717,rx=x+.311,rz=z-.245;
  // 손으로 감싼 본체의 표시창이 위를 향한다.
  const tilt=-.69,co=Math.cos(tilt),si=Math.sin(tilt);
  const pane=(dx,dy,dz,w,H,d,col,lit=false)=>(lit?b.light:b.box)(rx+dx,h+co*dy-si*dz,rz+si*dy+co*dz,w,H,d,col,0,0,tilt);
  pane(0,0,0,.304,.369,.147,ink);
  // 뒷면 손목 고리는 두 손이 만나는 아래쪽을 감싼다.
  b.rod(rx-.06,h-.09,rz+.064,rx-.045,h-.026,rz+.18,.048,ink);
  b.rod(rx-.045,h-.026,rz+.18,rx+.035,h-.085,rz+.103,.048,ink);
  pane(0,.067,.078,.266,.159,.022,steel);
  b.rod(rx+.091,h+.134,rz-.1,rx+.13,h+.446,rz-.136,.025,ink);
  b.tube(rx-.082,h+.166,rz-.101,.067,.061,.067,gold);
  const bars=q.done?4:q.stage?marks(q,s):0;
  for(let i=0;i<4;i++){
    const H=.048+i*.024;
    pane(-.093+i*.062,.005+H/2,.097,.044,H,.014,i<bars?mint:ink,true);
    pane(0,-.061-i*.027,.078,.16,.011,.019,steel);
  }
}
export const floorReceiver={key:'14-1',focus:'B',label:'구내 수신기',extra:9,start,view,act,grip,frame,
  hide:(x,z)=>z===5&&x===13||z===4&&x>=13&&x<=15,draw};
