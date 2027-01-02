// 8-3 선내 전시 수조. 첫 번째 행동으로 두 의견 중 무엇부터 시험할지 고른다.
const same=(s,[x,z])=>s.x===x&&s.z===z;
const close=s=>s.x===1&&s.z<=3;
const BLUE=0x22577b,GOLD=0xffca42,SLATE=0x182d46,IVORY=0xfff2cb,MINT=0x78f8dc;
const WATER=0x3298c7;
const FACE=.438,R=.122,Z=2.256,RAIL=.594;
const heights=[.97,.73,.398];
function start(){return {stage:0,first:'',last:'',level:0,done:false};}
function view(q,map,s){
  const tap=q.stage===0?!same(s,[1,2]):q.stage===1&&q.first==='open';
  const check=q.stage===3,second=q.stage===2;
  const point=[1,check?1:tap?3:2];
  const actors=[
    {id:22,x:1.368,z:1.421,angle:-.845,work:'team',target:[1.124,.894,1.678]},
    {id:13,x:.851,z:3.509,angle:-1.842,work:'cover',target:[.692,.889,3.271]}
  ];
  const meter=['수면 위쪽','수면 중간','수면 아래쪽'][q.level];
  const marker=check?'방송실 창':tap?'유리':'예비 수조';
  const title=check?'방송실에 켜진 불 확인하기':second?'물이 더 빠져도 두드릴까?':'두드리는 소리는 어디서 날까?';
  const prompt=check?'창 너머 보기':tap?'유리 세 번 두드리기':second?'둘째 통으로 물 빼기':'첫 통으로 물 빼기';
  let hint;
  if(!q.stage)hint=!close(s)?'민서 “방송실에서 누가 두드려!” 도윤 “물결에 떠밀린 저 부표일 수도 있어.”':
    tap?'민서 “세 번 두드려 보자. 따라 할지도 몰라.” 한 칸 북쪽에선 물부터 뺄 수 있다.':
    '도윤 “물을 빼면 소리도 내려갈까?” 한 칸 남쪽에선 먼저 유리를 두드릴 수 있다.';
  else if(check)hint='민서 “부표가 내려가도 저 빨간 불은 그대로야. 방송실 문 쪽이야.”';
  else if(second)hint='도윤 “유리 안쪽에 튀어나온 테가 보여? 물이 저 아래로 내려가면 어떻게 될까?”';
  else if(tap)hint='민서 “아래쪽에서 두 번 났어. 내가 세 번 두드리면 뭐라고 대답할까?”';
  else hint='도윤 “우리가 세 번 쳐도 저쪽은 두 번이야. 물을 조금만 빼 보자.”';
  return {point,marker,title,prompt,meter,hint,actors,listen:true};
}
function act(q,map,s){
  const task=view(q,map,s);
  if(q.done||s.lost||s.focus!=='A'||!same(s,task.point))return {done:false,msg:task.hint};
  if(q.stage===3){
    q.done=true;
    return {done:true,msg:'부표가 유리 테 아래로 내려가자 두드리는 소리도 멎었다. 건너편 방송실 문에는 여전히 ‘사용 중’이 켜져 있다.'};
  }
  const tap=s.z===3;
  q.last=tap?'tap':'open';
  if(!q.stage)q.first=q.last;
  if(!tap)q.level++;
  q.stage++;
  return {done:false,quiet:true,msg:tap?'민서가 오른손을 든다. 세 번 두드리면 안쪽에서도 세 번 들릴까?':
    q.level===1?'파란 밸브를 돌렸다. 수면을 따라 노란 부표가 내려간다.':'남은 밸브를 열었다. 도윤이 유리 안쪽의 은색 테를 가리킨다.'};
}
const hide=(x,z)=>x===0&&z>=1&&z<=3;
function frame(cam,map,s,ratio){
  if(!s.floor||s.dir!==3||!close(s))return;
  const check=s.floor.q.stage===3&&s.z===1;
  cam.fov=Math.max(cam.fov,ratio<.83?89:74);
  cam.position.set(2.113,1.345,check?1.335:2.788);
  cam.lookAt(.34,.728,check?1.288:2.767);
}
function draw({box,part,rod,light,tube},at,map,s,q){
  const glass=(x,y,z,w,h,d,c)=>part('box',x,y,z,w,h,d,c,0,0,0,'glass');
  // 중앙 수조의 단면. 테는 수면이 내려간 뒤에도 같은 높이에 고정된다.
  box(.001,.151,2,.983,.102,2.975,SLATE);
  box(-.406,.743,2,.083,1.205,2.971,BLUE);
  for(const z of [.553,1.271,3.263,3.449]){
    box(0,.745,z,.894,1.113,.042,BLUE);
    box(.443,.746,z,.056,1.154,.054,IVORY);
  }
  for(const h of [.206,1.284])box(.455,h,2,.069,.054,2.917,IVORY);
  glass(.465,.755,2.266,.018,1.043,1.933,0x8be6ed);
  box(FACE+.009,(RAIL+1.224)*.5,Z,.018,1.224-RAIL,.091,0xbad6e2);
  box(FACE+.009,RAIL,Z,.026,.046,.195,IVORY);
  for(const h of heights){
    box(.482,h,2.687,.033,.027,.179,IVORY);
    for(const dy of [-.069,.069])box(.478,h+dy,2.732,.028,.013,.075,IVORY);
  }
  for(const y of [.36,.63,.9,1.17])box(-.348,y,2.246,.028,.03,1.92,0x326581);
  // 통 두 개와 밸브. 배수 방향은 수조 쪽에서 통 쪽으로만 이어진다.
  for(let n=0;n<2;n++){
    const z=1.491+n*.285,c=q.level>n?MINT:n?GOLD:0x419eff;
    glass(.255,.698,z,.339,.981,.239,0xbef7ff);
    box(.069,.698,z,.027,.98,.226,SLATE);
    rod(.036,.282,2.177,.036,.282,z,.049,IVORY);
    rod(.036,.282,z,.55,.282,z,.048,c);
    tube(.519,.611,z,.119,.113,.119,BLUE,Math.PI/2);
    const a=q.level>n?1.57:0;
    rod(.598,.611-.129*Math.sin(a),z-.105*Math.cos(a),.598,.611+.129*Math.sin(a),z+.105*Math.cos(a),.046,c);
  }
  // 유리 너머 방송실의 선곡 계기와 별개인 사용 표시등.
  box(.229,.725,.917,.227,.996,.58,SLATE);
  glass(.365,.727,.917,.024,.864,.476,0x86c7cc);
  light(.391,1.007,.917,.036,.131,.387,0xff452d);
  for(let j=0;j<3;j++)light(.397,.801,.818+j*.096,.03,.071,.046,q.stage===3?0x354355:GOLD);
  // 두 친구가 짚고 있는 손잡이와 민서가 두드릴 유리 끝의 얇은 테.
  rod(.446,.894,1.678,1.124,.894,1.678,.04,BLUE);
  rod(1.124,.78,1.678,1.124,1.008,1.678,.046,IVORY);
  glass(.518,.889,3.271,.098,.304,.188,0xbef7ff);
}
function build(b,layer){
  layer('float-water',({part,light})=>{
    part('box',0,.5,0,.697,1,1.38,WATER,0,0,0,'glass');
    light(.351,1,0,.014,.02,1.358,0x7af5ff);
    for(let i=-1;i<=1;i++)light(.13*i,1,.224*i,.063,.013,.246,0x7af5ff);
  });
  for(let i=0;i<2;i++)layer('float-receiver'+i,({box,light})=>{
    box(0,.5,0,.237,1,.176,WATER);light(0,1,0,.244,.019,.18,MINT);
  });
  layer('float-bob',({tube,rock})=>{
    rock(0,0,0,.224,.208,.224,0xffaa1c);
    // 10각 둘레의 한 꼭짓점이 정확히 +X 쪽에 닿도록 정렬한다.
    tube(0,0,0,2*R,.043,2*R,GOLD,0,Math.PI/10);
    tube(0,.116,0,.047,.117,.047,SLATE);
    tube(0,.174,0,.072,.046,.072,IVORY);
  });
  layer('float-hit',({light})=>{
    for(let i=0;i<8;i++){
      const a=Math.PI*i/4;
      light(0,.174*Math.sin(a),.174*Math.cos(a),.027,.044,.112,0xfff3a6,0,0,-a);
    }
  });
}
const turn=q=>q.last==='tap'?'tap':q.level===2?'lower':q.level===1?'upper':'idle';
// 시각, 손/부표, 자막. 궤적과 소리를 같은 시계에서 읽는다.
const beats={
  idle:[[.34,0,'똑'],[.74,0,'똑 똑']],
  tap:[[.12,1,'톡'],[.391,1,'톡 톡'],[.657,1,'톡 톡 톡'],[1.097,0,'똑'],[1.484,0,'똑 똑']],
  upper:[[.306,0,'똑'],[.829,0,'똑 똑']],
  lower:[[.184,0,'똑']]
};
const end={idle:0,tap:1.66,upper:1.18,lower:1.356};
function busy(group,q){
  const u=group.userData;
  return !!q.stage&&!q.done&&(u.stage!==q.stage||u.time<end[turn(q)]);
}
const smooth=x=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);};
function animate(group,q,map,s,time,dt,active=true){
  group.visible=!!q;
  const u=group.userData;
  if(!q){u.stage=null;return;}
  const which=turn(q),events=beats[which];
  if(u.stage!==q.stage){
    u.stage=q.stage;u.time=0;u.seen=0;
  }
  const watch=active&&close(s)&&!q.done;
  let event;
  if(watch){
    u.time+=dt;
    const next=events[u.seen];
    if(next&&u.time>=next[0]){
      // 느린 기기에서도 충돌 위치를 건너뛰지 않는다. 한 프레임에 한 번만 친다.
      u.time=next[0];u.seen++;event=next;
    }
    if(!q.stage&&u.time>=3.59){u.time=0;u.seen=0;}
  }
  const t=q.done?2:u.time;
  const falling=q.last==='open',progress=falling?smooth(t/1.112):1;
  const initial=q.level-Number(falling);
  const y=heights[initial]+(heights[q.level]-heights[initial])*progress;
  const layer=n=>group.getObjectByName('float-'+n);
  const water=layer('water'),bob=layer('bob'),hit=layer('hit');
  water.position.set(.019,.216,2.536);water.scale.y=y-.216;
  for(let i=0;i<2;i++){
    const p=layer('receiver'+i);
    p.position.set(.267,.221,1.491+i*.285);
    p.scale.y=.008+.683*(i<initial?1:i<q.level?progress:0);
  }
  let bounce=0,tap=0;
  for(const [at,hand] of events){
    if(hand)tap=Math.max(tap,1-Math.abs(t-at)/.127);
    else bounce=Math.max(bounce,1-Math.abs(t-at)/.194);
  }
  // 마지막 물결은 테 아래로 지난다. 부표가 움직여도 닿지 않아 소리와 표식 모두 없다.
  if(q.level===2)bounce=Math.max(bounce,.963*(1-Math.abs(t-1.08)/.235));
  const x=.036+(FACE-R-.036)*bounce;
  bob.position.set(x,y,Z);
  const prev=events[u.seen-1],pulse=!q.done&&!!prev&&t-prev[0]<.143;
  const hand=prev?.[1]===1;
  if(event)u.height=y;
  hit.visible=pulse;hit.position.set(hand ? .57 : .493,hand ? .889 : (u.height??y),hand?3.271:Z);
  hit.scale.setScalar(pulse ? .68+2.4*(t-prev[0]) : 1);
  if(!watch)return;
  const caption=prev&&t-prev[0]<.414?(hand?'민서　':'유리 안쪽　')+prev[2]:
    q.level===2&&t>1?'부표가 테 아래로 내려갔다. 조용하다.':'';
  const actors=tap&&s.floor?.actors?.map(a=>a.id===13?{...a,target:[.692-.14*tap,.889,3.271]}:a);
  return {caption,sound:event?(event[1]?'knock':'glassTap'):'',actors};
}
export const floorBuoy={key:'8-3',focus:'A',label:'전시 수조',extra:8,start,view,act,hide,frame,draw,build,animate,busy};
