// 12-3. 우편 천막에서 이어진 두 홈의 폭을 나무 자에 고정하고 두 문 앞의 자국과 대조한다.
const ink=0x17354a,slate=0x4b6976,clay=0xae7753,cream=0xfff0c4,gold=0xffba44,lit=0x69ffe1;
const hub=19,pitch=.088,wide=3*pitch,thin=2*pitch;
const start=(map,s,prior={})=>({stage:0,missed:false,confided:prior['11-6']?.fact==='sorry',done:false});
const lane=(q,s)=>q.stage===0?1:q.stage!==2?3:!q.missed&&s.x===hub&&(s.z<=2||s.z===3&&q.confided)?2:4;
const on=(s,z)=>s.x===hub&&s.z===z;
function team(q,s,open=1){
  const side=q.confided?-1:1;
  const here=s.x===hub&&s.z>=1&&s.z<=4;
  const n=here?s.z:lane(q,s),work=here&&(!q.stage&&n===1||q.stage===2&&(n===2||n===4));
  // 도윤이 먼저 손을 내밀면 북쪽 눈금을, 아니면 민서가 그 끝을 받는다.
  return [1,-1].map(d=>{
    const id=d===side?22:13;
    if(q.stage===3){
      const row=3+d;
      return {id,x:19.576,z:row+d*.438,angle:d===1?2.77:1.26,work:'cover',target:[19.716,.701+.512*open,row+d*.235]};
    }
    const z=n+d*.488,x=19.486;
    const target=[19.315,.878,n+d*.306];
    return {id,x,z,angle:(d===1?-Math.PI+1.03:-.29),...(work?{work:'cover',target}:{})};
  });
}
function view(q,map,s){
  const z=lane(q,s),ready=on(s,z),near=on(s,3)&&q.stage===2&&!q.missed;
  const common={point:[hub,z],face:1,actors:team(q,s),balance:ready||near};
  if(!q.stage)return {...common,title:'우편 수레의 바퀴 간격 재기',marker:'마른 두 줄',
    meter:'우편 천막에서 이어진 두 줄',prompt:'양끝 눈금 고정',
    hint:ready?(q.confided?'도윤 “민서야, 나 돌아보는 버릇 있댔지. 이번엔 옆에서 같이 잡아 줄래?”':
      '민서 “도윤아, 우리 편지 실은 수레잖아. 내가 이쪽 잡을게. 그쪽 눈금 좀 잡아 줘.”'):
      '은결이의 편지는 우편 수레로 옮겼다. 물에 가려지기 전, 마른 두 줄에 자를 대자.'};
  if(q.stage===1)return {...common,title:'두 문 앞 물 빼기',marker:'배수 손잡이',
    meter:'고정한 폭 6눈금',prompt:'배수 손잡이 당기기',
    hint:ready?'저 안에 수레가 들어간 문이 있다. 물 아래 바퀴 자국이 보이면 폭을 대 보자.':
      '겨울 “눈금은 그대로 둬. 물을 빼고 이 간격이랑 같은 자국을 찾자.”'};
  if(q.stage===2){
    const deep=z===2;
    const hint=q.missed?'민서 “깊은 쪽은 네 눈금이라 자 끝이 남아. 우린 여섯이잖아. 남쪽도 같이 재 보자.”':
      near?'도윤 “깊게 팬 쪽으로 간 거 아냐?” 민서 “잠깐, 자를 대 보고 가자.”':
      ready?'노란 자의 양 끝이 두 홈에 모두 들어가야 해. 다른 쪽에 대 보고 와도 돼.':
      '두 문 사이에서 북쪽은 깊은 홈, 남쪽은 얕은 홈이다. 우편 수레와 폭이 같은 쪽을 찾자.';
    return {...common,title:'마른 자국과 폭이 같은 쪽 찾기',marker:deep?'깊은 홈':'얕은 홈',
      meter:near?(s.mode==='first'?['앞 깊은 홈 · 뒤 얕은 홈','왼쪽 깊은 홈 · 오른쪽 얕은 홈','뒤 깊은 홈 · 앞 얕은 홈','오른쪽 깊은 홈 · 왼쪽 얕은 홈'][s.dir]:'↑ 깊은 홈 · ↓ 얕은 홈'):
        ready?'자 6눈금 · '+(deep?'깊은 홈':'얕은 홈'):'자 6눈금',
      prompt:'두 줄에 자 맞추기',hint,wait:'물이 빠지면 두 줄이 드러난다.',holdForReply:true};
  }
  return {...common,title:'두 문 사이에서 문패 읽기',marker:'두 문 사이',wait:'도윤이 문패를 들어 올리고 있어.',
    meter:'남쪽 홈과 자의 양끝 일치',prompt:'봉투 그림 확인',
    hint:ready?'얕은 두 줄이 문 밑까지 이어진다. 그 문패의 봉투 옆 숫자를 보자.':
      '도윤 “두 문 사이로 한 칸 물러서 봐. 우리 둘이 흙 묻은 가리개를 들게.”'};
}
function act(q,map,s){
  if(q.done||s.lost||s.done||s.focus!=='A'||!on(s,lane(q,s)))return {done:false,msg:''};
  if(!q.stage){
    q.stage=1;return {done:false,msg:q.confided?'민서 “응. 내 손 옆에서 여섯 칸, 거기 잡아 줘.”':'도윤 “여기서 여기까지 여섯 눈금이야. 안 움직이게 고정했어.”'};
  }
  if(q.stage===1){
    q.stage=2;return {done:false,msg:'도윤 “깊게 팬 쪽이겠지?” 민서 “진흙이 무르면 더 깊게 파여. 폭부터 보자.”'};
  }
  if(q.stage===2){
    if(s.z===2){
      q.missed=true;
      return {done:false,msg:'도윤 “네 눈금밖에 안 돼. 양쪽 다 한 칸씩 남네. 깊이만 봤어.” 민서 “같이 다시 재자.”'};
    }
    q.stage=3;return {done:false,msg:q.missed?'도윤 “우리 둘이 잡았던 자리랑 딱 맞아.” 민서 “거기 그대로 있어. 내가 이쪽 잡을게.”':
      '민서 “얕아도 여섯 눈금이 맞아. 봐, 두 줄이 저 문 밑까지 가.”'};
  }
  q.done=true;q.stage=4;
  const text='여섯 눈금 간격인 두 줄이 봉투 그림 아래로 이어진다. 가리개 밑 문패에 ‘2’. 우편 수레는 두 번째 문으로 들어갔다.';
  const memory=q.missed?'민서와 도윤이 두 줄을 다시 쟀다. 봉투와 2가 그려진 문 옆에서 샛길도 찾았다.':
    '여섯 눈금 폭의 두 줄을 따라온 곳은 2번 문이다. 도윤이 문 옆 약도를 옮겨 그렸다.';
  return {done:true,msg:text,evidence:{fact:q.missed?'tracksTogether':'tracksMap',text,memory,route:q.missed?'trail':'scan'}};
}

// 물을 빼는 곳과 걸어 다니는 발판을 분리한다. 물이 빠진 뒤에도 광장 전체 수위와 이동 비용은 유지한다.
function hide(x,z){return x>=18&&x<=20&&z>=0&&z<=4&&(x!==18||z!==0);}
function height(x,z){if(hide(x,z))return .188;}
function draw(b,at,map,s,q){
  const {box,rod,light}=b;
  box(19,.002,2.496,2.994,.372,4,slate);
  box(19,.199,.286,2.07,.084,.417,ink);
  box(18.255,.339,2.501,.506,.296,4,ink);
  for(let k=0;k<16;k++){
    box(18.97,.166,.628+.25*k,.924,.045,.239,k%2?0x987453:0x906748);
    if(!(k%2))light(18.562,.196,.628+.25*k,.042,.012,.16,cream);
  }
  // 바퀴 두 줄의 중앙 간격을 각 문 앞에서 같은 축으로 잰다.
  for(const z of [1,2,4]){
    const span=z===2?thin:wide;
    box(19.50,.208,z,1.054,.033,.883,clay);
    box(19.50,.247,z,1.054,.052,2*span-.072,clay);
    for(const d of [-1,1]){
      const v=z+span*d,y=z===2?.229:.256;
      const margin=.44-span-.036;
      box(19.50,.247,z+d*(.44-margin*.5),1.054,.052,margin,clay);
      box(19.556,y,v,.937,.009,.072,z===2?0x3f2824:0x674432);
      for(let i=0;i<10;i++)box(19.135+.092*i,y+.01,v,.032,.009,.037,z===2?0x603f30:0xa27e57);
      if(q.stage>=3&&z===4)light(19.609,.284,v,.626,.01,.016,lit);
    }
    if(z===1){
      box(19.91,.743,z,.158,1.11,.82,ink);
      envelope(b,19.82,.86,z,.41);
    }else{
      box(20,.869,z,.141,1.36,.96,ink);
      for(const side of [-1,1])box(19.916,.886,z+side*.219,.043,1.29,.422,0x226571);
      box(19.878,.83,z,.046,.471,.884,ink);
      // 1번은 짐칸, 2번은 우편함. 가림판이 들리기 전에는 번호와 그림이 보이지 않는다.
      if(z===2){
        box(19.842,.818,z-.154,.044,.212,.296,cream);
        light(19.816,.819,z-.154,.017,.21,.044,clay);
        light(19.823,.822,z+.198,.024,.276,.046,cream);
      }else{
        envelope(b,19.826,.815,z-.17,.315);
        for(const dy of [-.128,0,.128])light(19.82,.818+dy,z+.195,.016,.034,.169,cream);
        for(const k of [-1,1])light(19.82,.818+k*.064,z+.195+k*.07,.016,.133,.034,cream);
      }
    }
  }
  box(19.798,.409,3,.56,.45,.7,ink);
  box(19.761,.66,3,.541,.082,.724,slate);
  // 레버를 당기는 동안 접이식 자는 바퀴 자국 위쪽 두 받침에 얹힌다.
  for(const d of [-1,1]){
    rod(19.615,.639,3+d*.307,19.615,1.036,3+d*.307,.033,slate);
    rod(19.615,1.036,3+d*.307,19.26,1.036,3+d*.307,.041,slate);
  }
  for(let k=0;k<7;k++)light(19.55,.704,2.73+k*.09,.052,.012,.024,k===3?lit:cream);
  for(const d of [-1,1]){
    rod(19.501,.638,3+d*.124,19.349,q.stage>=2?.811:.995,3+d*.124,.041,ink);
    light(19.421,.523,3+d*.281,.034,.039,.102,q.stage>=2?lit:gold);
  }
  box(19.349,q.stage>=2?.811:.995,3,.081,.068,.379,gold);
  for(let k=0;k<8;k++)box(19.786,.272,2.617+k*.108,.356,.023,.062,slate);
}
function envelope(b,x,y,z,w){
  b.light(x,y,z,.022,w*.633,w,cream);
  for(const d of [-1,1])b.rod(x-.018,y-.027,z,x-.018,y+w*.293,z+d*w*.48,.024,ink);
}
function build(b,part){
  part('track-water',p=>{
    p.box(0,0,0,.787,.032,2.986,0x45859a);
    for(let k=0;k<9;k++)p.light(.124*Math.sin(k*5),.019,-1.268+k*.305,.185,.01,.02,0x98cfdb);
  });
  for(const z of [2,4])part('track-blind'+z,p=>{
    p.box(0,0,0,.042,.54,.933,0x875a40);
    for(let j=0;j<4;j++)p.box(-.027,.165-j*.108,.07*Math.sin(z+j),.031,.065,.739,0x764a35);
    p.box(-.063,-.133,0,.11,.049,.586,gold);
  });
  part('track-stick',p=>{
    p.box(0,0,0,.047,.076,.753,gold);
    p.box(0,.239,0,.055,.061,.692,cream);
    for(let i=-3;i<=3;i++){
      p.box(-.026,.016,i*pitch,.012,i%3?.038:.067,.016,ink);
      p.box(0,.041,i*pitch,.041,.006,.014,ink);
    }
    for(const d of [-1,1]){
      p.box(0,-.043,d*wide,.042,.603,.036,gold);
      p.box(0,-.347,d*wide,.064,.041,.043,cream);
    }
  });
}
function grip(q,map,s){
  if(q.done||s.x!==hub)return null;
  if(q.stage===1&&s.z===3)return {hero:[19.349,.995,3]};
  if(!q.stage&&s.z===1||q.stage===2&&(s.z===2||s.z===4))
    return {hero:[19.315,.878,s.z]};
  return null;
}
function animate(group,q,map,s,t,dt,playing){
  group.visible=!!q;
  const u=group.userData;
  if(!q){u.stage=-1;return;}
  const snap=u.stage==null||u.stage<0||q.stage<u.stage;
  const part=n=>group.getObjectByName('track-'+n);
  const speed=snap?1:playing?dt*1.38:0;
  const wet=part('water');
  u.drop=snap?Number(q.stage>=2):Math.min(Number(q.stage>=2),u.drop+speed);
  wet.visible=u.drop<1;
  wet.position.set(19.594,.501-.26*u.drop,3);
  u.open=snap?Number(q.stage>=3):Math.min(Number(q.stage>=3),u.open+speed*1.29);
  for(const z of [2,4])part('blind'+z).position.set(19.777,.834+u.open*.512,z);
  const stick=part('stick');
  const near=s.x===hub&&s.z>=1&&s.z<=4;
  const z=!q.stage?1:q.stage>2?4:near?s.z:3;
  const low=z!==3&&(q.stage<2||u.drop===1);
  const mix=snap?1:playing?1-Math.exp(-dt*18):0;
  stick.position.set(19.315,stick.position.y+((low?.639:1.09)-stick.position.y)*mix,
    stick.position.z+(z-stick.position.z)*mix);
  if(!snap&&u.stage<q.stage&&playing&&q.stage===2)u.splash=true;
  u.stage=q.stage;
  if(u.splash&&u.drop===1){u.splash=false;return {sound:'clunk'};}
  if(q.stage===3&&s.floor?.focus===s.focus)return {actors:team(q,s,u.open)};
}
function busy(group,q){
  const u=group.userData;
  return q.stage===2&&(u.stage===1||u.drop<1)||q.stage===3&&(u.stage===2||u.open<1);
}
function detail(cam,g,s,ratio){
  const q=s.floor?.q;
  if(!q||s.focus!=='A'||s.lookAway||s.x!==hub||s.mode==='first'&&s.dir!==1)return false;
  const both=s.z===3&&q.stage>=2,here=on(s,lane(q,s));
  if(!here&&!both)return false;
  cam.aspect=ratio;
  if(both){
    cam.position.set(s.mode==='first'?17.61:16.58,2.19,3);
    cam.lookAt(19.61,.744,3);
    cam.fov=Math.max(61,Math.atan((s.mode==='first'?.734:.53)/ratio)*360/Math.PI);
  }else{
    const x=s.mode==='first'?18.805:19.369;
    cam.position.set(x,s.mode==='first'?1.71:2.515,s.z+(s.mode==='first'?0:.851));
    cam.lookAt(19.467,.559,s.z);
    cam.fov=Math.max(65,Math.atan(.45/ratio)*360/Math.PI);
  }
  return true;
}
export const floorTracks={key:'12-3',focus:'A',label:'바퀴 자국',extra:14,start,view,act,hide,height,draw,build,animate,grip,busy,detail};
