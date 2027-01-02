// 고가교 북쪽. 어제 알아낸 장치의 쓰임을 기억한다. 가져온 물자가 소비돼도 진행 가능하다.
// 양옆 보행로는 계속 이용 가능하고 2,9의 빈 홈만 실제 결속 여부에 따라 열린다.
const sea=0x173b4b,rail=0x38596b,rib=0x82a6ac,gold=0xffb843,aqua=0x54eace,red=0xff6746,paper=0xfff2c7,blue=0x48a9de;
const deck=.158,gap=[2,9],home=[1,9],pin=[2,8];
const here=(s,[x,z])=>s.x===x&&s.z===z;
const local=s=>s.x>=1&&s.x<=3&&s.z>=7&&s.z<=9;
const exact=(q,s)=>here(s,route(q));
function start(map,s,history){
  const fact=history?.['2-5']?.fact;
  return {stage:0,door:fact==='cargoDoor',remember:fact==='cargoBoard'||fact==='cargoDoor',done:false};
}
function route(q){
  return [home,q.door?[1,7]:[3,9],q.door?[1,8]:[3,8],pin,gap,home][q.stage]||home;
}
function view(q,map,s){
  const d=q.door,n=q.stage,at=exact(q,s);
  const point=route(q),face=[0,d?3:2,d?3:2,2,3,1][n];
  const meter=['발판 한 칸 유실',d?'화물고 표식':'점검판 손잡이',d?'연결 발판 세워짐':'바퀴 잠금 해제',
    at?'두 핀이 홈에 닿았다':'잠금 전', '양쪽 고정 · 초록불',at?'네 명이 한자리에':'한 줄로 건너는 중'][n];
  const make=(title,marker,prompt,hint)=>({title,marker,prompt,hint,point,face,meter,
    balance:at,showHero:at&&(n===0||n===4||n===5),blocked:n<4?[gap]:[],actors:actors(q,s)});
  if(n===0)return make('민서와 끊긴 승강장 살피기','발판 틈','아래 살피기',
    '민서 “아래쪽 계단에서 만나자는 말, 또 하지 마. 네가 내려간 쪽이 무너지면 어떡해.”');
  if(n===1)return d?
    make('화물고 표식 아래 덮개 찾기','화물고 문','덮개 열기',
      '민서 “어제 샛문에 있던 파란 빗금이야. 여기에도 뭔가 접어 놨나 봐.”'):
    make('도윤과 점검판 빼내기','운반대','바퀴 잠금 풀기',
      q.remember?'도윤 “어제 손수레에서 밑판 뺄 때 봤어. 양옆 노란 손잡이, 같이 들자.”':
        '도윤 “여기 점검판 하나 남았어. 양옆 노란 손잡이, 같이 들자.”');
  if(n===2)return d?
    make('접이식 연결 발판 내리기','내림 손잡이','천천히 풀기',
      '민서 “줄은 내가 잡을게. 네가 옆 손잡이를 돌리면 접어 둔 발판이 내려가.”'):
    make('도윤과 운반대를 레일까지 밀기','옮김 레일','레일에 끼우기',
      '도윤 “여기서 왼쪽으로 꺾으면 바퀴가 빠져. 먼저 북쪽 레일에 끼워 줘.”');
  if(n===3)return make('두 홈에 맞춰 발판 잠그기','잠금 손잡이','양쪽 핀 잠그기',
    at?'리안 “양쪽 홈 다 맞아. 빨간 손잡이를 끝까지 밀어 줘.”':
    d?'민서 “바닥에 닿았어. 가운데 손잡이로 고정해야 돼.”':
    '도윤 “틈 쪽으로 한 칸만 같이 밀자. 내가 이쪽 끝 잡고 있을게.”');
  if(n===4)return make('초록불을 보고 민서 옆으로','연결 발판','민서 손 잡기',
    '민서 “양쪽 다 초록색이야. …겨울아, 나 좀 잡아 줄래?”');
  return make('민서와 건너 두 사람 돌아보기','도착 표지','뒤쪽 확인하기',
    at?'도윤 “리안이 바로 내 뒤에 있어. 겨울아, 저기 도착 표지!”':
    '민서 “이번엔 내가 잡을게. 저 노란 줄까지 같이 가자.”');
}
function act(q,map,s){
  if(q.done||!exact(q,s))return {done:false,msg:'표시한 곳에서 살피자.'};
  const msg=['겨울 “미안해. 넷이 같이 건널 방법을 찾자.”',
    q.door?'문 안에 감속 손잡이가 있다. 줄 끝은 접이식 연결 발판으로 이어진다.':'도윤이 반대쪽을 잡았다. 수레 바퀴가 굴러간다.',
    q.door?'줄이 풀리며 연결 발판이 내려왔다. 빨간 잠금등은 아직 켜져 있다.':'앞바퀴가 레일을 물었다. 옆으로 밀면 틈에 딱 맞을 것 같다.',
    '철컥. 핀 두 개가 들어가고 양쪽에 초록불이 켜졌다.',
    '떨리던 손에 힘이 들어왔다. 민서가 내 손을 꼭 쥔다.',
    '마지막으로 리안이 건너온 뒤에야 민서가 내 소매를 놓았다. “이번엔 아무도 안 남았어.”'][q.stage++];
  q.done=q.stage===6;
  return {done:q.done,msg};
}
const guard=(q,s,x,z)=>q.stage<4&&x===2&&z===9?'발판이 잠길 때까지 빈 홈을 돌아가자.':'';

// 민서는 다치지 않은 오른손으로 소매와 안전 줄을 잡는다.
function hold(id,x,z,angle,target){
  return {id,x,z,angle,work:target?'cover':'',target};
}
function hand(s,reach=false){
  return [s.x+(reach?.066:0),.85,s.z-.307];
}
function actors(q,s){
  const n=q.stage,d=q.door,at=exact(q,s);
  const girl=(x,z,angle,target)=>hold(13,x,z,angle,target);
  const boy=(x,z,angle,target)=>hold(22,x,z,angle,target);
  const rian=(x,z,angle)=>hold(1,x,z,angle);
  if(!local(s)&&n===0)return;
  if(n===0)return [girl(1.105,8.38,.36,at?hand(s,true):null),boy(3.68,9,-1.81),rian(3.27,7.44,-.96)];
  if(n===4)return [girl(2.105,8.384,.36,at?hand(s,true):null),boy(3.11,9.108,-1.57),rian(3.637,8.542,-1.43)];
  if(n>=5){
    const crossed=here(s,home)||q.done;
    return [girl(crossed?1.105:2.105,8.384,.36,here(s,home)||here(s,gap)?hand(s,true):null),
      boy(crossed?1.753:2.904,crossed?8.734:9.215,-1.64),rian(crossed?2.336:3.591,crossed?9.208:8.609,-1.51)];
  }
  if(d)return [girl(1.011,8.661,-1.581,n>=2?[.67,.837,8.485]:null),boy(3.037,9,-1.85),rian(3.52,8.6,-1.35)];
  const [x,z]=carrier(q,s);
  return [girl(1.17,8.69,1.66),boy(x+.697,z-.228,-1.24,n===3&&at?[2.45,.819,8.365]:[x+.45,.824,z-.104]),rian(3.83,7.39,-.48)];
}
function grip(q,map,s){
  if(q.done||!exact(q,s))return;
  if(q.stage===1&&q.door)return {hero:[.70,.844,7]};
  if(q.stage===2&&q.door)return {hero:[.70,.846,8]};
  if(q.stage===3)return {hero:[2,.823,8.293]};
  if(q.stage===1||q.stage===2)return {hero:[3,.821,s.z+.293]};
  return {hero:hand(s)};
}
function carrier(q,s){
  if(q.door||q.stage>=4||q.stage===3&&here(s,pin))return [2,8.465];
  return [3,q.stage===3||q.stage===2&&here(s,[3,8])?8.398:9.398];
}

// 마주 잡은 손과 판을 동시에 보이게 한다. 방향을 돌린 순간부터는 원래 시점이다.
function frame(cam,map,s,ratio){
  const f=s.floor;
  if(!f||f.focus!==s.focus||!exact(f.q,s)||s.dir!==f.face)return;
  const n=f.q.stage,door=f.q.door;
  const [x,z]=f.point;
  const spread=Math.min(1.95,Math.max(1,.855/ratio));
  if(n===0||n>=4){
    const end=n===5;
    const X=end?1.737:x+.16,Z=end?8.816:8.742;
    const dist=(end?1.345:n===4?1.059:1.286)*spread;
    cam.position.set(X-(end?.678:.836)*dist,1.048+.51*dist,Z+(end?.734:.55)*dist);
    cam.lookAt(X,.767,Z);return;
  }
  if(door&&n<3){
    const focusZ=n===1?7.417:8.352;
    cam.position.set(.931+1.088*spread,1.412+.219*spread,focusZ-1.191*spread);
    cam.lookAt(.976,.786,focusZ);return;
  }
  const last=n===3,X=last?(door?1.797:2):x+.22,Z=last?8.76:z+.35;
  const dist=(last?(door?1.713:1.436):1.145)*spread;
  cam.position.set(X-.334*dist,1.052+.494*dist,Z-.943*dist);
  cam.lookAt(X,last?.55:.757,Z);
}
function hide(x,z){return x>=0&&x<=3&&z>=7&&z<=10;}
function height(x,z){
  if(x>=1&&x<=3&&z>=7&&z<=9)return deck;
}
function draw(b,at,map,s,q){
  const {box,light,rod,tube}=b,n=q.stage,d=q.door,locked=n>=4;
  // 구멍 위에는 바닥을 그리지 않는다. 승강장 양쪽 지지대에 같은 길이의 홈이 있다.
  for(let x=1;x<=3;x++)for(let z=7;z<=9;z++)if(x!==2||z!==9){
    box(x,deck-.273,z,.997,.522,.997,sea);
    box(x,deck-.018,z,.985,.036,.985,(x+z)%2?0x466171:0x516e7a);
    for(const i of [-1,0,1])box(x,deck+.003,z+i*.314,.899,.006,.024,rail);
  }
  box(2,-.225,9,.996,.143,.999,sea);
  for(const k of [-1,1]){
    const x=2+k*.531;
    box(x,.021,9,.162,.182,.992,sea);
    box(x,.108,9,.204,.036,.989,rib);
    for(let i=0;i<5;i++)box(2+k*.64,deck+.006,8.618+.191*i,.113,.023,.097,gold,0,-.241*k);
    box(2+k*.611,.207,8.47,.185,.078,.184,sea);
    light(2+k*.611,.256,8.47,.123,.035,.126,locked?aqua:red);
    box(2+k*(locked?.492:.597),.174,8.539,.21,.05,.082,locked?aqua:gold);
  }
  // 잠금 레버는 내린 판에 걸린 뒤에는 바닥 안으로 들어간다.
  if(n===3){
    for(const k of [-1,1])rod(2+k*.133,deck,8.443,2+k*.133,.821,8.293,.029,rib);
    box(2,.823,8.293,.323,.078,.088,red);
    if(!d&&here(s,pin)){
      rod(2.45,deck,8.464,2.45,.819,8.365,.025,rib);
      box(2.45,.819,8.365,.156,.066,.079,gold);
    }
  }
  box(2,.722,9.514,2.93,.081,.078,rib);
  for(const x of [.61,2.53,3.413])box(x,.44,9.512,.073,.56,.074,rail);
  for(const i of [-1,1])rod(1.074,.18,9+i*.126,.871,.18,9,.024,gold);
  if(d){
    // 화물고 문에 붙은 줄 감개. 샛문과 같은 빗금 세 줄 아래서 덮개를 연다.
    box(.477,.747,7.513,.128,1.178,1.991,sea);
    for(let i=0;i<13;i++)box(.561,.236+i*.084,7,.046,.038,.816,rail);
    for(let j=0;j<3;j++)box(.591,1.132,6.775+j*.211,.033,.237,.094,blue,0,0,.43);
    box(.605,.834,7,.106,.328,.449,rib);
    box(.691,.844,7,.104,.078,.243,gold);
    box(.559,.836,8,.061,.573,.772,rail);
    tube(.634,.846,8,.431,.116,.431,rib,Math.PI/2);
    tube(.684,.846,8,.342,.061,.342,sea,Math.PI/2);
    box(.715,.846,8,.08,.077,.305,gold,0,0,n>=3?1.49:0);
    box(.606,.835,8.48,.195,.139,.136,sea);
    rod(.632,.832,8.072,.66,.837,8.487,.034,paper);
    rod(.66,.837,8.487,1.415,1.266,8.446,.024,paper);
    box(1.425,.719,8.455,.04,1.126,.047,rail);
    tube(1.483,1.271,8.451,.127,.14,.127,gold,Math.PI/2);
  }else{
    // 직선 운반대와 가로 레일. 바퀴가 물린 후에만 이동 방향이 바뀐다.
    for(const k of [-1,1]){
      box(3+k*.287,.169,8.886,.048,.022,.931,rib);
      box(2.5,.169,8.321+k*.079,1.499,.021,.054,rib);
    }
    for(let i=0;i<5;i++)box(2.057+.223*i,.18,8.315,.095,.017,.058,gold);
    if(n<3)for(const k of [-1,1])box(3+k*.29,.21,9.396,.094,.085,.119,n===2?aqua:red);
  }
}
function build(b,layer){
  layer('link-panel',({box,light})=>{
    // 회전축은 북쪽 가장자리. 접힌 상태에서도 힌지는 승강장 바닥에 남는다.
    box(0,-.047,.51,1.071,.092,1.011,rail);
    for(let i=0;i<8;i++)box(0,.003,.074+.124*i,.943,.021,.093,i%2?0x8ea5ad:0x647d83);
    for(const d of [-1,1]){
      box(d*.473,.017,.511,.053,.028,.984,gold);
      for(let i=0;i<5;i++)light(d*.389,.023,.107+i*.195,.064,.014,.071,paper);
    }
  });
  layer('link-grip',({box})=>{
    for(const d of [-1,1]){
      box(d*.453,.055,.669,.071,.118,.071,rib);
      box(d*.445,.12,.669,.16,.042,.082,gold);
    }
    for(const x of [-.119,.119])box(x,.061,.662,.028,.117,.042,rib);
    box(0,.111,.662,.32,.053,.061,gold);
  });
  layer('link-screen',({box})=>{
    box(0,0,0,.046,.57,.811,sea);
    for(let k=-2;k<=2;k++)box(.027,k*.101,0,.032,.053,.762,rib);
    box(.062,-.158,0,.069,.059,.235,gold);
  });
  layer('link-rope',({box})=>box(0,.5,0,.027,1,.027,paper));
  layer('link-carrier',({box,tube})=>{
    box(0,.042,0,1.025,.08,.126,sea);
    for(const x of [-.459,.459])tube(x,.046,-.032,.103,.081,.103,gold,Math.PI/2);
  });
}
function animate(group,q,map,s,t,dt,active){
  group.visible=!!q;
  if(!q)return;
  const data=group.userData,plate=group.getObjectByName('link-panel'),car=group.getObjectByName('link-carrier');
  const [x,z]=carrier(q,s),n=q.stage;
  const angle=n>=4?0:n===3&&(q.door||here(s,pin))?-.026:-Math.PI*.5;
  const u=1-Math.exp(-18*dt);
  const snap=data.stage===undefined||data.stage>n;
  const smooth=(prev,to)=>snap?to:prev+(to-prev)*u;
  plate.position.set(smooth(plate.position.x,x),deck-.002,smooth(plate.position.z,z));
  plate.rotation.x=snap?angle:plate.rotation.x+(angle-plate.rotation.x)*(1-Math.exp(-9*dt));
  car.position.copy(plate.position);car.visible=!q.door&&n<4;
  const handle=group.getObjectByName('link-grip');
  handle.visible=!q.door;handle.position.copy(plate.position);handle.rotation.x=plate.rotation.x;
  handle.scale.y=1-.983*Math.cos(plate.rotation.x);
  const screen=group.getObjectByName('link-screen'),rope=group.getObjectByName('link-rope');
  screen.visible=rope.visible=q.door;
  if(q.door){
    screen.position.set(.787,smooth(screen.position.y,n>=2?1.441:.842),8);
    // 줄 끝은 접이식 발판 모서리에 물려 있어 내려가는 동안에도 떨어지지 않는다.
    const dy=deck-.002-.945*Math.sin(plate.rotation.x)-1.271;
    const dz=.014+.945*Math.cos(plate.rotation.x);
    rope.position.set(1.492,1.271,8.451);
    rope.scale.y=Math.hypot(dy,dz);
    rope.rotation.x=Math.atan2(dz,dy);
  }
  const clunk=!snap&&active&&data.stage!==n&&n===4;
  data.stage=n;
  // F는 실제 민서 본체다. 현장을 떠나면 다음 조사 위치로 돌려보낸다.
  const cast=q.done&&!s.ally&&local(s)?actors(q,s).map(p=>({...p,work:''})):undefined;
  if(cast||clunk)return {actors:cast,sound:clunk?'clunk':undefined,caption:''};
}
// 구판에서 지금의 틈 위에 저장했다면 인접한 발판에 발을 디딜 때까지 원래 바닥을 유지한다.
export const floorLanding={key:'3-1',label:'연결 발판',focus:'B',extra:14,enabled:s=>!here(s,gap),
  start,view,act,guard,hide,height,grip,draw,build,animate,frame};
