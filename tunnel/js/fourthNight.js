// 4일 밤. 물이 얕게 고인 모종받침과 포장용 면끈을 옆에서 본다.
// front는 면끈에 남은 젖은 범위다. 물과 떨어져도 마른 상태로 되감지 않는다.
const packs=[2,4,6,8],names=['잎','꽃','별','파도'];
const wetAt=x=>7+2*x;
const wet=(q,x)=>q.front>=wetAt(x);
const total=q=>packs.filter(x=>wet(q,x)).length;
const side=q=>q.pair===0?'왼쪽':'오른쪽';
const hook=q=>q.pair===0?7:3;
const startX=q=>q.pair===0?1:5;
const loose=q=>q.phase==='catch'||q.phase==='trace';
function start(run={}){
  return {v:1,phase:'catch',x:5,front:0,method:'',pair:0,raised:false,latched:false,edge:0,
    line:'식량 네 봉지에 각자 이름을 써 붙이는데 비가 샌다. '+(run.pick===0?'리안 “아침처럼 막아 볼게. 쟁반 이리 줘!”':'리안 “겨울아, 빈 쟁반 이쪽으로!”')};
}
function result(q){
  const tray=q.method==='tray';
  return {fact:tray?'dryTray':'dryHooks',
    memory:tray?'물에 잠긴 면끈을 걷고 셋이 들어 준 봉지 밑에 마른 받침을 밀어 넣었다.':'물에 잠긴 면끈을 걷고 봉지 네 개를 두 개씩 묶어 온실 걸이에 걸었다.',
    morning:tray?'받침 아래 면끈은 아직 젖어 있었다. 민서가 마른 봉지에서 간식을 꺼내 내 손에 쥐여 줬다.':
      '민서가 걸이에서 내려온 봉지를 오른손으로 받았다. 도윤이 파도가 그려진 물병을 건넸다.'};
}
function goal(q){
  switch(q.phase){
    case 'catch':return '떨어지는 빗물을 리안과 함께 받기';
    case 'trace':return '선반 아래에서 면끈이 젖기 시작한 곳 찾기';
    case 'lift':return '면끈 끝을 들어 도윤의 집게까지 옮기기';
    case 'choose':return '왼쪽 받침이나 오른쪽 걸이로 네 봉지 지키기';
    case 'tray':return side(q)+' 두 봉지 밑에 마른 받침 넣기';
    case 'hooks':return (q.pair===0?'오른쪽':'왼쪽')+' 두 봉지의 손잡이를 함께 걸기';
    case 'cloth':return '리안에게 마른 천 받기';
    case 'carry':return '잎 봉지 옆 도윤에게 천 건네기';
    case 'blot':return q.edge?'천을 바깥으로 펼쳐 물기 옮기기':'잉크 옆 젖은 종이 끝에 마른 천 대기';
    default:return '네 사람 몫이 모두 젖지 않게 놓였다.';
  }
}
function buttons(q){
  const across=e=>[null,'→',null,'←',e,null];
  switch(q.phase){
    case 'catch':return across('쟁반 놓기');
    case 'trace':return across(q.x===0?'끝 잡기':'만져 보기');
    case 'lift':return q.raised?[null,'→','내려놓기','←','집게에 끼우기',null]:['들어 올리기',null,null,null,null,'놓기'];
    case 'choose':return across(q.x===0?'받침 잡기':q.x===10?'걸이 잡기':'살피기');
    case 'tray':return [q.raised?null:'함께 들기','밀기',q.raised?'내려놓기':null,'당기기',null,q.pair?null:'다른 방법'];
    case 'hooks':return [q.raised?'올리기':null,'→',q.raised?null:'내리기','←',q.latched?'풀기':'묶기',q.pair?null:'다른 방법'];
    case 'cloth':return across('천 받기');
    case 'carry':return across('천 건네기');
    case 'blot':return [q.edge?'떼기':null,'→',q.edge?null:'끝에 대기','←',q.edge?'천 받치기':null,null];
    default:return Array(6).fill(null);
  }
}
function hint(q){
  const move=(x,what)=>q.x===x?'E · '+what:(q.x<x?'D · 오른쪽으로 ':'A · 왼쪽으로 ')+Math.abs(q.x-x)+'칸. '+what;
  switch(q.phase){
    case 'catch':return move(8,'리안이 손을 내민 곳에 쟁반을 놓자.');
    case 'trace':return move(0,'면끈 왼쪽 끝을 잡아 보자.');
    case 'lift':return q.raised?move(2,'도윤이 벌린 집게에 끈을 끼우자.'):'W · 물에 닿은 면끈 끝을 들자.';
    case 'choose':return q.x<=5?move(0,'왼쪽의 얇은 받침을 잡자.'):move(10,'오른쪽의 걸이를 잡자.');
    case 'tray':
      if(!q.raised&&q.x===startX(q))return 'W · 손잡이 밑에서 두 봉지를 함께 들자.';
      if(q.x===startX(q)+3)return 'S · 두 봉지를 받침 위에 내려놓자.';
      return 'D · 마른 받침을 한 칸 더 밀자.';
    case 'hooks':
      if(q.raised)return q.latched?'W · 두 손잡이를 건 채로 끌어 올리자.':q.x===hook(q)?'E · 가운데 고리에 두 손잡이를 묶자.':'W · 걸이를 올리고 위치를 다시 맞추자.';
      return q.x===hook(q)?'S · 손잡이 사이 동그란 고리로 내리자.':move(hook(q),'두 손잡이가 만나는 곳에 맞추자.');
    case 'cloth':return move(9,'리안이 접어 둔 마른 천을 받자.');
    case 'carry':return move(1,'종이를 잡은 도윤에게 천을 주자.');
    case 'blot':
      if(!q.edge)return q.x===2||q.x===6?'S · 파란 글씨 옆 빈 곳에 천을 대자.':move(q.x<4?2:6,'글씨가 없는 젖은 가장자리로 옮기자.');
      return move(q.edge===2?0:8,'젖은 끝을 둔 채 마른 쪽을 펼치고 받치자.');
    default:return result(q).memory;
  }
}
function act(q,i){
  if(q.phase==='done')return {done:true,result:result(q)};
  const stay={done:false};
  if(!Number.isInteger(i)||!buttons(q)[i])return stay;
  delete q.warn;
  const say=t=>{q.line=t;return stay;};
  const stop=t=>{q.warn=t;return stay;};
  const flow=()=>{if(loose(q)&&q.front<27)q.front++;};
  const go=(phase,line)=>{q.phase=phase;return say(line);};
  const saved=()=>{
    q.pair++;q.raised=q.latched=false;
    if(q.pair===2)return go('cloth','도윤이 잎 봉지에서 내 이름표를 잡고 멈췄다. “낮에 그 쪽지처럼 찢어질까 봐…”');
    if(q.method==='tray')return say('잎과 꽃이 받침 위에 섰다. 리안이 별 봉지의 손잡이를 들어 보인다.');
    q.x=5;
    return say('오른쪽 두 봉지가 걸렸다. 도윤이 나머지 손잡이를 모아 준다.');
  };
  if(q.phase==='choose'&&i===4){
    if(q.x===0){q.method='tray';return go('tray','도윤이 왼쪽 두 손잡이를 모아 쥐었다. 받침 끝을 그 밑에 대자.');}
    if(q.x===10){q.method='hooks';return go('hooks','민서가 오른손으로 두 손잡이를 모았다. 위에서 걸이를 내려 주자.');}
    return stop('선반 양끝에 받침과 걸이가 있다. 어느 쪽부터 해 볼까?');
  }
  if((q.phase==='tray'||q.phase==='hooks')&&i===5){
    q.raised=q.latched=false;q.method='';
    return go('choose','봉지를 제자리에 놓고 손을 뺐다. 반대쪽 도구도 쓸 수 있다.');
  }
  if(q.phase==='tray'){
    const a=startX(q),b=a+3;
    if(i===0){
      if(q.x!==a)return stop('받침 끝부터 손잡이 밑에 대자. 옆에서 도와줄 수 있게.');
      q.raised=true;return say(q.pair?'리안이 별을, 민서가 오른손으로 파도 봉지를 들었다.':'도윤이 두 봉지를 들어 줬다. 틈이 열렸다!');
    }
    if(i===2){
      if(q.x!==b){
        q.x=a;q.raised=false;
        return say('조금 일찍 내려놨다. 받침을 봉지 앞까지 빼냈다. 여기서 다시 들 수 있다.');
      }
      return saved();
    }
    if(i===3){
      if(q.x<=a-1||q.raised&&q.x===a)return stop('봉지 앞이다. 받침은 오른쪽으로 들어간다.');
      q.x--;return say('받침 끝을 조금 뺐다. 면끈은 아직 축축하다.');
    }
    if(!q.raised&&q.x===a)return stop('종이가 밀려 접힌다. 손잡이를 들어 틈을 내자.');
    if(q.x===b)return stop('두 봉지 밑에 다 들어왔다. 이제 내려놓자.');
    q.x++;
    return say(q.x===a?'받침이 봉지에 닿았다. 도와줄 손이 보인다.':q.x===b?'두 봉지 밑이 모두 파랗다. 이제 내려놔도 된다.':'물기가 받침 아래에 남는다. 조금만 더 밀어 보자.');
  }
  if(q.phase==='hooks'){
    if(i===2){
      q.raised=true;
      return say(q.x===hook(q)?'걸이가 두 손잡이 사이에 쏙 들어갔다.':'손잡이가 비켜 있다. 걸이를 다시 올릴 수 있다.');
    }
    if(i===4){
      if(!q.raised||q.x!==hook(q))return stop('걸이가 비었다. 두 손잡이 사이 고리까지 내리자.');
      q.latched=!q.latched;
      return say(q.latched?'걸쇠가 닫혔다. 두 봉지를 들어 올리자.':'매듭을 풀었다. 손잡이는 제자리에 있다.');
    }
    if(i===0){
      if(q.latched)return saved();
      q.raised=false;return say('빈 걸이가 올라갔다. 가로 막대를 따라 움직일 수 있다.');
    }
    if(q.raised)return stop('먼저 걸이를 올리자. 내려간 채로 밀면 종이가 찢어진다.');
  }
  if(q.phase==='lift'){
    if(i===0){q.raised=true;return say('면끈 끝과 물 사이에 틈이 났다. 옆에서 도윤이 집게를 벌렸다.');}
    if(i===2||i===5){
      if(q.x===2)return stop('바로 앞에 집게가 열려 있다. 여기에 끼우자.');
      q.raised=false;q.x=0;q.front=Math.min(27,q.front+1);
      return go('trace','면끈 끝이 다시 물에 닿았다. 잡고 들어 올리면 번지는 걸 멈출 수 있다.');
    }
    if(i===4){
      if(q.x!==2)return stop('도윤이 집게를 벌린 쪽으로 두 손을 모으자.');
      q.raised=false;
      return go('choose','도윤이 집게를 물렸다. 이제 물은 안 올라오는데 봉지 밑 면끈은 아직 젖어 있다.');
    }
  }
  if(q.phase==='blot'){
    if(i===0){q.x=q.edge;q.edge=0;return say('글씨를 문지르지 않고 뗐다. 접은 천을 뒤집어 마른 귀퉁이를 꺼냈다.');}
    if(i===2){
      if(q.x!==2&&q.x!==6)return stop(q.x===4?'도윤이 손을 멈췄다. 글씨는 번질 수 있어. 아무것도 안 쓴 끝에 대자.':'종이의 젖은 가장자리에 맞춰 보자.');
      q.edge=q.x;
      return say('천 아래쪽이 짙어졌다. 종이에 댄 곳을 그대로 두고 바깥쪽으로 펼쳐 보자.');
    }
    if(i===4){
      if(Math.abs(q.x-q.edge)<2)return stop('아직 마른 천이 접혀 있다. 바깥으로 한 번 더 펼쳐 보자.');
      q.phase='done';q.line='도윤이 조심스레 손을 뗐다. 민서 “글씨 남았어. 너도 봐.”';
      return {done:true,result:result(q)};
    }
    if(q.edge&&i!==(q.edge===2?3:1))return stop('천이 글씨에 닿을 것 같다. 종이 바깥쪽으로 펼치자.');
  }
  if(i===1||i===3){
    const next=q.x+(i===1?1:-1),last=q.phase==='lift'?2:q.phase==='blot'?8:10;
    if(next<0||next>last)return stop(hint(q).slice(4));
    q.x=next;flow();
    switch(q.phase){
      case 'catch':return say(q.x===8?'쟁반 가운데로 비가 떨어진다. 리안이 손을 내민다.':'리안이 손을 뻗은 곳까지 쟁반을 밀자.');
      case 'trace':return say(q.x===0?'물받이 속에 면끈 끝이 잠겨 있다.':q.front>=23?'겉만 젖었어. 안은 밀봉돼 있으니까 끈부터 떼자.':wet(q,q.x)?'이쪽도 젖었다. 면끈을 따라 물기가 위로 번졌다.':'내가 선 곳은 보송하다. 물빛이 처음 생긴 곳까지 가 보자.');
      case 'lift':return say(q.x===2?'두 손 사이로 면끈이 왔다. 도윤이 집게를 벌리고 있다.':'들어 올린 끝을 도윤에게 옮기자.');
      case 'choose':return say(q.x===0?'봉지 밑으로 밀어 넣을 얇은 받침이다.':q.x===10?'위쪽에 꽃바구니를 달던 걸이가 있다.':'왼쪽에 마른 받침, 오른쪽에 꽃바구니 걸이가 있다.');
      case 'hooks':return say(q.x===hook(q)?'걸이 바로 밑에 둥글게 모인 손잡이가 보인다.':'두 봉지 사이를 향해 걸이를 밀자.');
      case 'cloth':return say(q.x===9?'리안이 마른 천을 접어 내밀었다.':'리안이 유리창 옆에서 마른 천을 꺼냈다.');
      case 'carry':return say(q.x===1?'도윤이 이름표의 마른 쪽을 받쳤다.':'면끈이 물을 끌어올리던 게 생각났다. 마른 천을 대면 어떨까?');
      case 'blot':return say(q.edge?'물기가 천의 빈틈으로 번진다. 종이의 글씨는 그대로다.':q.x===2||q.x===6?'빈 끝에 물기가 맺혔다. 여기에 대 보자.':'파란 잉크를 피해 양끝의 물기를 찾자.');
    }
  }
  if(q.phase==='catch'){
    if(q.x!==8)return stop('빗방울이 떨어지는 곳에서 리안과 쟁반을 잡자.');
    flow();return go('trace','리안 “떨어지는 비는 받았어. 근데 왜 밑에서 젖지?”');
  }
  if(q.phase==='trace'){
    flow();
    if(q.x!==0)return say(wet(q,q.x)?'물기가 묻었다. 이 면끈의 다른 끝은 어디지?':'내 손은 말라 있다. 왼쪽 아래에 물빛이 보인다.');
    return go('lift','겨울 “물은 밑에 있는데… 면끈을 타고 위까지 왔어.”');
  }
  if(q.phase==='cloth'){
    if(q.x!==9)return stop('오른쪽에 리안이 마른 천을 들고 있다.');
    return go('carry','리안이 천을 건넸다. 도윤은 이름표에서 눈을 떼지 못한다.');
  }
  if(q.phase==='carry'){
    if(q.x!==1)return stop('왼쪽에 도윤이 젖은 이름표를 잡고 있다.');
    q.x=4;return go('blot','도윤 “떼지 말고… 천이 대신 물을 먹게 해 볼까?”');
  }
  return stay;
}
// 같은 낱개의 면실 사이를 따라 번지는 물을 위에는 실제 선반, 아래에는 확대 단면으로 그린다.
const bg='#0c2031',ink='#152738',wall='#214354',light='#e3f4ef',mint='#8ce2c7',gold='#ffd383',blue='#6bd7ff',red='#ff8e7f',skin='#ffd6ae',rust='#964a39';
const X=i=>39+35*i;
const R=(x,y,w,h,c,r=4,stroke='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'" stroke="'+stroke+'"/>';
const C=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const path=(d,c,w,fill='none')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" fill="'+fill+'"/>';
const L=(x,y,a,b,c,w=2)=>path('M'+x+' '+y+'L'+a+' '+b,c,w);
const T=(x,y,text,c=light,k=15,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-weight="700" font-size="'+k+'" fill="'+c+'">'+text+'</text>';
const wave=(x,y,c)=>path('M'+x+' '+y+'q5 -7 10 0t10 0',c,2.5);
const drop=(x,y,k=1)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+path('M0 -9 Q10 3 0 5 Q-10 3 0 -9',blue,1,blue)+C(-1,1,1.7,light)+'</g>';
function glass(){
  let s=R(0,0,428,338,bg,10)+R(5,5,418,190,wall,7);
  for(let x=10;x<420;x+=51)s+=L(x,8,x,163,'#426274',2);
  for(let i=0;i<49;i++){
    const x=16+i*43%398,y=11+i*67%106;
    s+=L(x,y,x-5,y+10,'#436a7d',1);
  }
  s+=path('M7 38L108 7H320L421 38', '#81a2ac',4)+L(10,38,419,38,'#62808d',3);
  for(const side of [0,1]){
    const x=side?408:22;
    s+=L(x,169,x,103,'#62b99c',3);
    for(let i=0;i<6;i++)s+='<ellipse cx="'+(x+(i%2===0?-6:6))+'" cy="'+(114+i*9)+'" rx="9" ry="4" transform="rotate('+(i%2===0?34:-34)+' '+x+' '+(114+i*9)+')" fill="#559580"/>';
    s+=R(x-13,148,26,32,rust,3)+R(x-16,147,32,8,'#d18965',4);
  }
  return s;
}
function head(x,y,hair,coat,look=0){
  return R(x-16,y+9,32,33,coat,10,ink)+C(x,y-1,16,hair)+C(x,y+1,12,skin)+
    path('M'+(x-13)+' '+(y-2)+'q9 -2 14 -8q4 7 12 8l-3 -10h-19Z',hair,1,hair)+
    C(x-4+look,y+1,1.6,ink)+C(x+4+look,y+1,1.6,ink)+L(x-1,y+6,x+2,y+6,rust,1.2);
}
const arm=(x,y,u,v,c)=>path('M'+x+' '+y+' Q'+x+' '+(v-7)+' '+u+' '+v,ink,12)+
 path('M'+x+' '+y+' Q'+x+' '+(v-7)+' '+u+' '+v,c,9)+C(u,v,5,skin);
const bottle=(x,y)=>R(x-7,y-13,14,12,mint,3)+R(x-11,y-6,22,37,'#a4dded',5,ink)+R(x-8,y,16,24,'#edf4d6',2)+path('M'+(x-6)+' '+(y+12)+'q6 -10 12 0','#256882',2.6);
const tray=(x,y)=>path('M'+(x-27)+' '+y+'l6 12h42l6 -12Z','#aacacb',2,'#67879a')+L(x-22,y+4,x+22,y+4,blue,4);
function helpers(q){
  const catchRain=q.phase==='catch';
  const mat=q.phase==='tray'&&q.raised;
  const working=q.phase==='hooks';
  const picking=q.phase==='cloth';
  const x=mat&&q.pair===0?126:87,r=picking?268:242;
  let s=head(x,79,'#372f33','#709bce',1)+T(x,54,'도윤',light,14);
  s+=head(r,79,'#a34c43',red,1)+T(r,54,'리안',light,14);
  s+=head(373,80,'#292831',mint,-1)+T(373,54,'민서',light,14);
  s+=arm(x+9,99,mat&&!q.pair||working&&q.pair?144:105,mat&&!q.pair?110:working&&q.pair?127:138,'#709bce');
  if(q.phase==='lift')s+=arm(x-12,101,73,164,'#709bce')+
    L(72,166,103,207,'#d9b378',4)+L(72,166,112,200,'#e3ce92',4)+C(78,172,3,ink);
  if(catchRain)s+=arm(254,99,292,117,red);
  else if(picking)s+=arm(r+10,99,340,139,red)+R(338,130,27,20,light,2)+L(344,133,344,147,'#96bbc4',2);
  else s+=arm(254,99,279,mat&&q.pair?110:128,red);
  // 화면을 보는 민서의 왼팔만 흰 고정띠에 남기고 오른손으로 병을 받친다.
  s+=L(383,91,364,115,light,5)+L(385,114,369,115,light,9);
  if(picking||catchRain){
    const y=picking?150:119;
    s+=bottle(374,y)+arm(361,99,374,y+8,mint);
  }else if(working&&!q.pair||mat&&q.pair){
    s+=bottle(356,150)+arm(360,101,315,mat?118:132,mint);
  }else s+=bottle(352,116)+arm(361,99,350,136,mint);
  return s;
}
function packsArt(q){
  let s='';
  const mat=q.method==='tray',hooked=q.method==='hooks';
  const pairHigh=p=>mat&&q.phase==='tray'&&q.pair===p&&q.raised||hooked&&q.pair>1-p;
  for(let p=0;p<2;p++){
    const x=X(p?7:3),high=pairHigh(p),y=high?152:181;
    const rings=mat&&q.phase==='tray'&&q.pair===p||hooked;
    const v=y-52;
    for(const off of [-1,1]){
      const px=x+off*35,vx=rings?x:px;
      s+=path('M'+(px-10)+' '+(y-27)+' Q'+(vx-10)+' '+(v-4)+' '+vx+' '+v+' Q'+(vx+11)+' '+(v-4)+' '+(px+10)+' '+(y-27),'#f8d6a2',3);
      s+=R(px-23,y-35,46,34,'#c18b5b',4,ink)+R(px-24,y-36,48,7,'#edc188',2)+R(px-17,y-26,34,19,'#fae5b4',3);
      s+=T(px,y-11,names[2*p+(off>0?1:0)],ink,14);
      if(wet(q,2+4*p+(off>0?2:0)))s+=path('M'+(px-22)+' '+(y-1)+'v-7q8 5 18 0t26 2v5Z','none',0,'#8a624d');
    }
    if(rings)s+=C(x,v,7,gold)+C(x,v,4,ink);
    if(hooked&&q.pair>1-p)s+=L(x,99,x,103,mint,4)+C(x,104,4,mint);
  }
  return s;
}
function shelf(q){
  let s=R(20,184,389,10,'#947155',2)+R(50,194,9,52,'#725c4e')+R(378,194,9,52,'#725c4e');
  const pan=q.phase==='catch';
  const drip=X(8);
  s+=L(drip,11,drip,34,blue,3)+drop(drip,pan?63:41,.75);
  if(pan)s+=drop(drip,86,.86)+tray(X(q.x),115);
  else s+=tray(drip,49)+L(drip-24,48,drip-24,26,'#708f9e')+L(drip+24,48,drip+24,27,'#708f9e');
  s+=R(10,222,71,29,'#5c8295',5)+R(14,228,63,19,'#1e80ae',3)+L(15,228,77,228,blue,3);
  const lifted=q.phase==='lift'&&q.raised,free=loose(q)||q.phase==='lift'&&!lifted;
  const tailX=free?X(0):lifted?X(q.x):X(2),tailY=free?240:207;
  const pathD='M'+tailX+' '+tailY+' L39 199 V184 H389';
  s+=path(pathD,'#d8c4a1',7);
  const front=wetAt(0),z=184+56*(1-Math.min(q.front,front)/front);
  if(q.front){
    if(free&&q.front<front)s+=L(39,240,39,z,blue,5)+C(39,z,4,light);
    else{
      const right=X(Math.max(0,q.front-front)*.5);
      s+=path('M'+tailX+' '+tailY+' L39 199 V184 H'+right,blue,5)+C(right,184,4,light);
    }
  }
  if(!free&&q.phase!=='lift')s+=R(102,196,15,20,'#d5a261',2)+L(105,205,114,205,ink);
  if(q.phase==='choose'){
    s+=R(12,150,52,25,'#85cddf')+T(38,168,'받침',ink)+R(364,150,52,25,gold)+T(390,168,'걸이',ink);
  }
  if(q.method==='tray'){
    const edge=q.pair===2?X(8)+26:X(q.x)+(q.x===startX(q)+3?26:0);
    s+=R(20,178,edge-18,6,mint,1);
  }
  s+=packsArt(q);
  if(q.method==='hooks'){
    s+=L(28,98,397,98,'#829caa',4);
    if(q.phase==='hooks'){
      const a=X(q.x),y=q.raised?126:108;
      s+=R(a-10,94,20,10,gold,2)+L(a,100,a,y-3,gold,4)+path('M'+a+' '+(y-4)+'v7q9 9 10 -4',q.latched?mint:gold,4)+
        path('M'+(a+6)+' 99h11v89l-17 '+(q.raised?8:28),gold,2);
    }
  }
  return s;
}
function winter(q){
  const x=X(q.x),u=Math.max(94,Math.min(394,x+8));
  const up=q.phase==='catch',reach=up?193:q.phase==='lift'?q.raised?207:237:
    q.phase==='hooks'?q.raised?196:216:q.phase==='cloth'&&q.x===9?149:q.phase==='carry'?194:183;
  const elbow=Math.min(u-23,x-5),joint='M'+(u-13)+' 249 Q'+(u-26)+' 240 '+elbow+' '+(reach+13)+' L'+x+' '+reach;
  let s=head(u,231,'#412e37',gold,-1);
  for(const dx of [-5,5])s+=R(u+dx-5,228,10,8,'none',2,ink);
  s+=L(u-1,231,u+1,231,ink,1);
  if(up)s+=path('M'+(x-23)+' 124h-5v13l28 56',gold,3);
  s+=path(joint,ink,12)+path(joint,gold,9)+C(x,reach,5,skin);
  if(q.phase==='carry')s+=R(x-12,reach-7,24,16,light,3)+L(x-6,reach-3,x-6,reach+5,'#6b9cb3',1.5);
  s+=T(u,268,'겨울',ink,13);
  return s;
}
function fibers(q){
  const held=!loose(q)&&(q.phase!=='lift'||q.raised);
  const a=38,b=108,top=284,bottom=325;
  let s=R(8,274,412,58,'#173447',7)+R(19,313,39,12,'#257fa6',3);
  const len=Math.min(1,q.front/7),across=Math.min(1,Math.max(0,q.front-7)/20);
  for(const i of [-1,0,1]){
    const x=a+5*i,y=top+5-4*i,end=held?303:bottom-2;
    s+=path('M'+x+' '+end+' V'+(y+5)+'Q'+x+' '+y+' '+(x+6)+' '+y+'H'+b,'#dec5a0',3.3);
    if(q.front)s+=path('M'+x+' '+end+(len<1?'V'+(end-(end-y)*len):' V'+(y+5)+'Q'+x+' '+y+' '+(x+6)+' '+y+'H'+(x+6+across*(b-x-6))),blue,3);
  }
  const text=held?'물에 닿지 않는 면끈':q.front===0?'물에 잠긴 면끈':q.front<7?'실 사이를 타고 올라간다':'선반 위까지 번졌다';
  s+=T(134,297,text,blue,15,'start')+T(134,319,held?'젖은 곳은 그대로 남는다.':'파란 부분은 젖은 실이다.',light,14,'start');
  return s;
}
function blotter(q){
  const x=70+q.x*36,edge=q.edge?70+q.edge*36:x,offset=Math.abs(q.x-q.edge);
  let s=glass()+R(10,109,408,219,'#725142',9)+R(20,117,388,201,'#997052',7);
  s+=head(72,69,'#372f33','#709bce',1)+T(72,37,'도윤',light)+arm(82,88,127,167,'#709bce');
  s+=R(124,158,180,75,'#f0d6a0',3,ink)+R(132,169,25,q.edge===2?53-22*offset:58,'#72c3da',9)+R(272,169,24,q.edge===6?53-22*offset:58,'#72c3da',9);
  s+=T(214,201,'한겨울', '#254e79',18)+L(185,214,243,214,'#bc8d63',1.5);
  s+=head(350,69,'#292831',mint,-1)+T(350,37,'민서',mint)+L(362,81,343,105,light,6)+bottle(315,102)+arm(338,89,319,113,mint);
  const y=q.edge?223:266,dir=q.edge===2?-1:1;
  if(q.edge){
    const end=x+13*dir,lo=Math.min(edge,end)-12,w=Math.abs(end-edge)+24;
    s+=R(lo,183,w,55,light,4,ink);
    for(let i=0;i<5;i++){
      const fy=192+9*i,len=9+offset*26+(i%2)*4;
      s+=L(edge-dir*4,fy,end,fy,'#acceca',3)+L(edge-dir*4,fy,edge+dir*len,fy,'#2395c0',4);
    }
  }else s+=R(x-19,244,38,45,light,4,ink)+L(x-14,250,x+13,250,'#b6ccc8',3)+T(x,241,'▲',gold);
  const grip=q.edge?x+8*dir:x,from=q.edge?grip+dir*18:x+35;
  s+=path('M'+from+' 326 L'+(grip+(q.edge?dir*7:15))+' '+(y+34)+' L'+grip+' '+y,gold,14)+C(grip,y,8,skin);
  s+=R(102,12,224,28,bg,8)+T(214,32,q.edge?offset===2?'물기만 옮겨 갔다':'천의 빈틈을 따라 번진다':'글씨 양옆만 젖어 있다',light,15);
  return s;
}
function reunion(q){
  let s=glass();
  const rack=q.method==='hooks';
  if(rack)s+=L(42,58,384,58,mint,4);
  else s+=R(49,127,330,11,mint,4);
  for(let i=0;i<4;i++){
    const x=85+86*i,y=rack?87:95;
    if(rack)s+=path('M'+x+' 59v12l-15 17h30l-15 -17',gold,3);
    s+=R(x-25,y,50,32,'#d39962',4)+R(x-19,y+7,38,20,'#ffdeb3',2)+T(x,y+22,names[i],ink,14);
  }
  s+=R(14,150,400,137,'#172d3c',8)+R(26,238,373,17,'#906348',4);
  for(const [x,c,hair,name] of [[70,red,'#a34c43','리안'],[156,gold,'#412e37','겨울'],[246,'#709bce','#372f33','도윤'],[347,mint,'#292831','민서']])
    s+=head(x,190,hair,c)+T(x,167,name,c,14);
  s+=R(105,212,97,27,'#f0d6a0',4)+T(154,231,'한겨울','#254e79',15)+arm(80,210,106,227,red)+arm(235,210,201,227,'#709bce');
  s+=arm(259,209,282,222,'#709bce')+bottle(294,207)+arm(337,211,301,225,mint)+L(358,205,341,227,light,6);
  return s+T(214,310,'도윤 “이번엔 안 찢었어.”',mint,16);
}
function scene(q){
  const pressed=q.phase==='blot',end=q.phase==='done';
  const title=end?'젖은 이름표에서 물기를 옮겼다.':pressed?
    '이름표 양쪽에 젖은 가장자리. '+(q.edge?'마른 천을 '+Math.abs(q.x-q.edge)+'칸 펼쳤다.':'천을 댈 위치는 왼쪽부터 '+(q.x+1)+'번째.') :
    '겨울은 왼쪽부터 '+(q.x+1)+'번째 칸. '+(loose(q)?'왼쪽 면끈이 아래 물에 닿았다.':'')+
    '면끈을 따라 '+total(q)+'개 봉지 밑까지 물이 번졌다. '+(q.pair*2)+'개를 보호했다.';
  let s='<svg xmlns="http://www.w3.org/2000/svg" role="img" viewBox="0 0 428 338" aria-label="'+title+'">';
  if(end)return s+reunion(q)+'</svg>';
  if(pressed)return s+blotter(q)+'</svg>';
  s+=glass()+helpers(q)+shelf(q)+winter(q)+fibers(q);
  const top=q.phase==='catch'?'천장에서 새는 비':q.phase==='trace'||q.phase==='lift'?'면끈 아래쪽을 보자':
    q.phase==='choose'?'받침  ←       →  걸이':q.phase==='cloth'||q.phase==='carry'?'젖은 이름표':(q.pair*2)+' / 4 봉지';
  return s+R(105,8,218,26,bg,8)+T(214,26,top,gold)+'</svg>';
}
function view(q){
  return {scene:scene(q),line:q.warn||q.line,goal:goal(q),hint:hint(q),buttons:buttons(q)};
}
export const fourthNight={
  day:4,place:'가운데 온실 대기실',title:'거꾸로 오르는 빗물',offer:'젖어 가는 네 봉지 살피기',
  repeat:false,start,view,act,closing:q=>({scene:scene(q),line:q.line})
};
