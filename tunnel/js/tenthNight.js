// 10일 밤. 도윤이 아침에 메고 온 파란 가방이다.
// 화면에서 왼쪽은 정면을 보는 민서의 오른손이다. 왼팔은 몸 옆에 둔다.
const leftRight=[null,'→',null,'←'];
const room=q=>q.x<6;
const bag=2,min=4,caseBox=7,handle=10;
const towards=(q,x)=>q.x===x?'':(q.x<x?'→':'←')+' '+Math.abs(x-q.x)+'칸. ';
const bundle=q=>q.handle&&q.wallet;
const endSlot=q=>q.front?0:2;
function start(run={}){
  return {v:1,phase:'try',x:bag,held:run.facts?.['10-4']?.fact||'',desk:run.facts?.['10-6']?.fact||'',
    shift:0,raised:false,handle:false,wallet:false,turned:false,inserted:false,hand:1,open:0,card:0,
    warn:'',line:'도윤이 자기 가방에 204번 표를 넣고 지퍼를 닫았다. “손 떨리잖아. 내가 챙길게.” 민서 “왜 나한텐 안 물어봐?”'};
}
function instruction(q){
  switch(q.phase){
    case 'try':return ['민서와 작은 지퍼 당겨 보기',
      'E로 당겨 보자. 가방 밑을 F로 띄우면 어떤 차이가 날까?',[null,null,null,null,'당겨 보기',q.raised?'내려놓기':'밑면 띄우기']];
    case 'reset':return ['밀려간 가방을 돌려놓고 손 놓기',q.raised?'F로 가방을 내려놓자.':'←로 밀려간 만큼 되돌려 놓자.',
      [null,null,null,q.raised?null:'←',null,q.raised?'내려놓기':null]];
    case 'ask':return ['민서 곁으로 가서 어떤 도움이 필요할지 묻기',towards(q,min)+'민서 옆에서 E. 도윤에게 먼저 가도 돼.',
      [...leftRight,'말 걸기',null]];
    case 'supply':{
      const item=bundle(q)?bag:!q.wallet?caseBox:handle;
      return [bundle(q)?'대기실로 돌아가 가방의 지퍼에 손잡이 달기':
        q.wallet?'접수대 오른쪽 넓은 손잡이 빼기':q.handle?'접수대에서 투명 지갑 가져오기':'접수대에서 투명 지갑과 넓은 손잡이 가져오기',
        towards(q,item)+(item===bag?'파란 가방에서 E.':item===caseBox?'상자에서 E로 빈 지갑을 꺼내자.':'오른쪽 대여판에서 E로 손잡이를 보자.'),
        [...leftRight,bundle(q)?'손잡이 달기':'살펴보기',null]];
    }
    case 'take':return ['대여판의 좁은 틈으로 손잡이 빼기',
      q.turned?'막대와 틈이 나란하다. E로 꺼내자.':'↑로 끝 막대를 세로로 돌리자. 세로 틈을 통과할 수 있어.',
      ['세우기',null,'눕히기',null,'꺼내기','돌아가기']];
    case 'hook':return [q.inserted?'막대가 빠지지 않게 걸기':'지퍼 구멍으로 손잡이의 막대 넣기',
      q.inserted?(q.turned?'↓로 막대를 눕혀서 구멍에 걸쳐 보자.':'E로 당겨서 걸렸는지 보자.'):
      (q.turned?'E로 세운 막대를 넣자.':'↑로 막대를 세우고 E로 넣자.'),
      ['세우기',null,'눕히기',null,q.inserted?'당겨 보기':'밀어 넣기',null]];
    case 'brace':return ['지퍼 반대쪽에서 가방을 잡아 줄 곳 찾기',
      q.hand?'←로 박음질된 고리까지 옮긴 다음 E로 잡자.':'E로 가방에 박음질된 고리를 잡자.',
      [...leftRight,'잡아 주기',null]];
    case 'pull':return ['가방을 잡아 준 채 민서와 지퍼 열기',
      q.hand?'헐렁한 장식천이 당겨지면 F로 놓고 왼쪽 고리를 잡자.':'민서의 오른손을 따라 →로 '+(3-q.open)+'칸 당기자.',
      [null,'당기기',null,q.open&&!q.hand?'되돌리기':null,null,'놓기']];
    case 'slip':return ['딸려 나온 천 놓고 다시 잡기','F로 놓고 왼쪽의 박음질된 고리를 잡자.',
      [null,null,null,null,null,'손 놓기']];
    case 'card':return [q.card===2?'민서에게 두 자리 그림 보여 주기':'지갑 속 견본 종이 밀어 올리기',
      q.card===2?'의자 두 개와 이어폰이 같이 그려졌다. E로 민서에게 건네자.':'↑로 견본을 끝까지 꺼내 보자.',
      [q.card<2?'꺼내기':null,null,q.card?'넣기':null,null,'보여 주기',null]];
    case 'offer':return ['민서가 직접 고를 수 있게 가방이나 지갑 건네기',
      'E로 도윤에게 가방을 건네거나 F로 민서에게 지갑을 내밀자. 두 가지 모두 민서가 직접 정할 거야.',
      [null,null,null,null,'도윤에게 가방','민서에게 지갑']];
    case 'place':return [q.front?'민서의 오른손 밑에 가방 앞 고리 대기':'민서의 오른손 밑에 가방 옆 주머니 대기',
      q.hand===endSlot(q)?'민서가 직접 넣게 E로 가방을 받쳐 주자.':q.front?'←로 앞 고리를 고르자.':'→로 옆 주머니를 고르자.',
      [...leftRight,'받쳐 주기',null]];
    default:return ['내일 함께 앉을 두 자리','접수표가 보인다.',Array(6).fill(null)];
  }
}
function act(q,i){
  if(!instruction(q)[2][i])return;
  q.warn='';
  const fail=warn=>{q.warn=warn;return {done:false};};
  const say=line=>{q.line=line;return {done:false};};
  const change=(phase,line)=>{q.phase=phase;return say(line);};
  const dx=i===3?-1:1;
  if(q.phase==='try'){
    if(i===5){
      q.raised=!q.raised;
      return say(q.raised?'가방이 벤치에서 살짝 떴다. 도윤이 지퍼 쪽 손을 뗐다.':'가방 바닥이 다시 벤치에 닿았다.');
    }
    q.shift=q.raised?2:1;
    return change('reset',q.raised?'가방이 훌쩍 따라왔다. 민서 “겨울아, 내려 줘. 내 손이 갈 데가 없어.”':
      '가방까지 딸려온다. 민서 “잠깐! 어느 쪽을 잡을지 나한테 물어보면 안 돼?”');
  }
  if(q.phase==='reset'){
    if(q.raised){q.raised=false;return say('가방을 내려놨다. 민서가 원래 자리를 가리켰다.');}
    if(--q.shift)return say('조금 더. 가방을 처음 있던 자리에 놓자.');
    return change('ask','내가 가방에서 손을 뗐다. 민서가 왼팔을 몸에 붙이고 오른손을 폈다.');
  }
  if(q.phase==='ask'||q.phase==='supply'){
    if(i<4){
      const x=q.x+dx;
      if(x<0||x>11)return fail('복도 끝이다. '+instruction(q)[1]);
      if(q.phase==='ask'&&x>5)return fail('먼저 민서에게 물어보자. 긴 의자 오른쪽에 있다.');
      q.x=x;
      if(q.phase==='ask')return say(x===min?'민서가 손가락을 동그랗게 말았다.':x===1?'도윤이 어깨에 멨던 끈을 내려놓았다.':'민서가 가방 옆에 앉아 기다린다.');
      if(bundle(q))return say(x===bag?'도윤이 가방을 내밀었다. 민서가 그 옆으로 붙어 앉았다.':'지갑이랑 손잡이는 챙겼다. 가방은 대기실에 있다.');
      if(room(q))return say('리안 “접수대에 손가락을 끼워 쓰는 손잡이 있더라. 빈 지갑도 있어.”');
      return say(x===handle?'손가락을 걸 수 있는 넓은 끈이다. 끝 막대가 대여판 뒤에 걸려 있다.':
        x===caseBox?'‘청취실 방문객용’이라고 적힌 투명한 지갑이다. 안에 종이가 끼어 있다.':'왼쪽 상자에는 빈 지갑, 오른쪽 판에는 손잡이가 있다.');
    }
    if(q.phase==='ask'){
      if(q.x===1)return say('도윤 “난 그냥 저번처럼 아플까 봐… 내가 먼저 물었어야 했는데.”');
      if(q.x!==min)return fail('민서가 긴 의자 오른쪽에 앉아 있다.');
      return change('supply',q.held==='tagRest'?'민서 “아까는 앉아 있고 싶었어. 이번엔 내가 열래. 손가락 걸 끈만 찾아 줘.”':
        q.held==='tagHeld'?'민서 “이름표 넘길 때처럼 반대쪽만 잡아 줘. 내 손가락 걸 끈도 있으면 좋겠어.”':
        '민서 “나도 열 수 있어. 반대쪽만 잡아 줘. 손가락을 걸 만한 끈도 있으면 좋고.”');
    }
    if(q.x===caseBox){
      if(q.wallet)return fail('지갑은 이미 챙겼다.');
      q.wallet=true;
      return say('맨 위의 새 지갑을 꺼냈다. ‘견본’이라고 적힌 속지가 그대로 들어 있다.');
    }
    if(q.x===handle){
      if(q.handle)return fail('손잡이는 벌써 챙겼다.');
      return change('take','리안 “막대가 저 가느다란 틈으로 어떻게 들어갔지?”');
    }
    if(q.x===bag&&bundle(q))return change('hook','민서 “지퍼에도 저런 긴 구멍이 있잖아. 아까 건 어떻게 빠졌어?”');
    if(q.x===min)return say(q.desk==='deskTime'?'민서 “그 2분 동안 은결이도 이렇게 떨렸을까?”':
      '민서 “글씨는 분명 은결이 건데… 그 네 명이 우리가 아니면 어떡해?”');
    return fail(instruction(q)[1]);
  }
  if(q.phase==='take'||q.phase==='hook'){
    if(i===0||i===2){
      if(q.turned===(i===0))return fail(q.turned?'막대가 이미 세로다.':'막대가 이미 가로다.');
      q.turned=i===0;
      return say(q.turned?'세로 틈보다 막대가 조금 짧다.':'가로로 놓자 막대 양끝이 틈에 걸쳤다.');
    }
    if(i===5){q.turned=false;return change('supply','손잡이는 대여판에 그대로 두었다.');}
    if(q.phase==='take'){
      if(!q.turned)return fail('막대 양끝이 양옆에 걸려 빠지지 않는다.');
      q.handle=true;
      return change('supply','세운 막대가 틈 사이로 쏙 빠졌다. 넓은 손잡이가 내 손에 걸렸다.');
    }
    if(!q.inserted){
      if(!q.turned)return fail('가로 막대가 틈보다 길다. 세로로 세워 보자.');
      q.inserted=true;
      return say('막대가 지퍼 뒤로 넘어갔다. 민서 “이대로 당기면 또 빠지겠는데?”');
    }
    if(q.turned){q.inserted=false;return say('막대가 손에 딸려 왔다. 다시 넣고 가로로 눕혀야겠다.');}
    return change('brace','민서가 넓은 손잡이에 오른손을 걸었다. “반대쪽 잡아 줘.” 장식천이 느슨하게 늘어져 있다.');
  }
  if(q.phase==='brace'||q.phase==='place'){
    if(i<4){
      const n=q.hand+dx;
      if(n<0||n>(q.phase==='brace'?1:2))return fail('거기까지 닿는다. '+instruction(q)[1]);
      q.hand=n;
      if(q.phase==='brace')return say(n?'손끝에 천이 주름진다. 이 끝은 가방에 꿰매져 있지 않다.':'손잡이가 가방에 여러 겹 박음질돼 있다.');
      return say(n===endSlot(q)?'민서가 오른손에 든 지갑을 가까이 댔다.':'민서가 고른 쪽을 다시 가리켰다.');
    }
    if(q.phase==='brace')return change('pull',q.hand?'헐거운 천 끝을 잡았다. 민서 “조금만 당겨 볼게.”':'두꺼운 고리를 잡자 가방이 팽팽해졌다. 민서 “하나, 둘…”');
    if(q.hand!==endSlot(q))return fail(q.front?'민서 “앞에 걸게. 도윤이 옆에서 볼 수 있게.”':'민서 “옆 주머니가 좋아. 내 오른손이 닿는 쪽.”');
    q.phase='done';
    q.line=q.front?'민서가 앞 고리에 지갑을 걸었다. “도윤아, 내일 내 옆에서 걸어 줄래?” 도윤 “응. 그렇게 할게.”':
      '민서가 옆 주머니에 지갑을 넣었다. 도윤 “가방은 내가 메도 돼?” 민서 “응. 우리 내일 나란히 가자.”';
    return {done:true,result:{fact:q.front?'passLoop':'passPocket',
      memory:'민서가 직접 204번 표를 꺼냈다. 지갑 안내 그림에는 함께 듣는 두 자리가 있었다. '+(q.front?'민서는 가방 앞에 표를 걸었다.':'민서는 옆 주머니를 골랐다.'),
      morning:q.front?'도윤이 파란 가방을 돌려 앞 고리의 204번을 보여 줬다. 민서가 고개를 끄덕였다.':
        '도윤이 가방의 옆 주머니를 내 쪽으로 돌렸다. 민서가 웃었다. “그쪽 말고 내 쪽.”'}};
  }
  if(q.phase==='pull'){
    if(i===5)return change('brace','손을 놓았다. 민서가 지퍼를 잡은 채 기다린다.');
    if(q.hand){
      q.shift=1;
      return change('slip','천의 주름만 펴지고 가방이 끌려왔다. 민서가 지퍼를 멈췄다. “꿰맨 데를 잡아 볼래?”');
    }
    q.open+=dx;
    if(q.open===3)return change('card','민서가 직접 204번 표를 꺼냈다. “'+
      (q.desk==='deskTime'?'그 2분 동안 뭘 말했을까? ':q.desk==='deskLetter'?'은결이 글씨 맞아. ':'')+'어, 지갑 안에 그림이 있어.”');
    return say(i===3?'민서가 손잡이를 조금 되돌렸다.':q.open===1?'가방은 그대로고 지퍼만 움직인다.':'접수표의 파란 파도가 보인다. 한 칸 더.');
  }
  if(q.phase==='slip'){q.shift=0;return change('brace','장식천을 놓았다. 왼쪽 고리 밑에 촘촘한 바늘땀이 보인다.');}
  if(q.phase==='card'){
    if(i===4){
      if(q.card!==2)return fail('견본 끝에 그림이 더 남아 있다. 위로 마저 밀자.');
      return change('offer','민서 “그 네 명이 우리가 아니면 어쩌지? …그래도 이번엔 내가 먼저 들을래. 겨울아, 옆에 앉아 줘.”');
    }
    q.card+=i===0?1:-1;
    return say(q.card===2?'민서 “이어폰이 두 개야. 전파탑에 둘이 같이 앉아서 듣는 자리도 있나 봐.”':
      q.card?'견본에 ‘전파탑 청취실’이 적혀 있다. 의자 옆이 아직 가렸다.':'견본을 다시 안으로 밀었다.');
  }
  if(q.phase==='offer'){
    q.front=i===4;q.hand=1;
    return change('place',q.front?'도윤이 가방을 들었다. “어디에 둘까?” 민서 “앞 고리에 내가 걸게. 자꾸 보고 싶어서.”':
      '지갑을 받아 든 민서가 가방을 돌렸다. “옆 주머니를 열어 줘. 오른손이 바로 닿는 데가 좋아.”');
  }
}

// 병원 대기실과 사연 접수대. 민서와 마주 보는 장면에서 오른손은 화면 왼쪽이다.
const ink='#162738',warm='#ffebc3',mint='#70ecbd',gold='#ffcf64',clay='#b7764e',navy='#0c2536',
  blue='#267ca0',edge='#72b1c9',red='#ff8065',skin='#ffd1a4',white='#fafff2',grey='#9db7bd';
const box=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const path=(d,c,w=0)=>'<path d="'+d+'" '+(w?'fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"':'fill="'+c+'"')+'/>';
const line=(x,y,a,b,c,w=3)=>path('M'+x+' '+y+'L'+a+' '+b,c,w);
const txt=(x,y,t,c=warm,n=16)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-weight="700" font-size="'+n+'" fill="'+c+'">'+t+'</text>';
const group=(x,y,s,k=1)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+s+'</g>';
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const ring=(x,y,w,h,c,r=8,n=4)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="none" stroke="'+c+'" rx="'+r+'" stroke-width="'+n+'"/>';
const coat=[gold,mint,'#91bdfe',red],hair=['#352f3b','#292d3a','#222538','#843f39'];
function head(i,smile=false){
  let s=(i===1?dot(17,-10,12,hair[i]):'')+dot(0,-4,20,hair[i])+dot(0,0,17,skin)+
    path(i===1||i===3?'M-19 1Q-23 -23 0 -24Q22 -23 19 1Q10 -2 6 -13Q2 -5 -14 -3L-16 3Z':
      'M-18 3Q-24 -25 0 -23Q22 -21 19 -1L11 -8L7 -5L1 -12L-2 -6L-11 -8L-16 5Z',hair[i])+
    dot(-7,1,2,ink)+dot(7,1,2,ink)+
    (smile?path('M-4 8Q0 13 4 8','#9c594b',1.7):line(-3,9,3,9,'#9c594b',1.8));
  if(!i)s+=path('M-18 -4H-2V3Q-8 9 -14 4L-15 -4M-2 -2H2V-4H17L14 4Q8 9 2 4V-3',ink,2);
  return s;
}
function arm(i,x,y,a,b,wrapped=false){
  const mx=(x+a)/2,my=(y+b)/2+4;
  return line(x,y,mx,my,coat[i],12)+line(mx,my,a,b,coat[i],11)+
    (wrapped?line(mx,my,(a+mx)/2,(b+my)/2,white,12):'')+dot(a,b,5.6,skin);
}
function kid(i,work=false,smile=false){
  return box(-12,44,9,19,ink,4)+box(3,44,9,19,ink,4)+
    path('M-13 16Q0 9 13 16L16 47Q0 54 -16 47Z',coat[i])+line(1,20,1,47,white,1.8)+
    (work?'':arm(i,-13,22,-19,40))+arm(i,13,22,i===1?8:19,i===1?37:41,i===1)+
    line(-12,16,12,16,['#c47c42','#2d8575','#5482c3','#e1a07c'][i],6)+head(i,smile);
}
function loop(x,y,k=1){
  return group(x,y,ring(-12,-11,24,32,gold,12,6)+line(-5,-12,5,-12,'#eca33f',7),k);
}
function ticket(x,y,k=1){
  return group(x,y,box(-34,-22,68,44,warm,4)+path('M-27 -12q6 -6 12 0t12 0t12 0t12 0','#2987a6',3)+txt(0,13,'204',ink,22),k);
}
function wallet(x,y,k=1){
  return group(x,y,box(-22,-26,44,54,'#c9e8df',4)+ring(-19,-23,38,48,blue,4,2)+
    box(-8,-30,16,7,slateBlue,2)+line(-10,-8,8,-8,blue)+line(-10,0,10,0,blue)+line(-10,8,3,8,blue),k);
}
const slateBlue='#39566a';
function basicBag(){
  return path('M-22 -5Q-27 -53 0 -51Q28 -52 24 -6',edge,7)+
    box(-36,-35,72,74,'#154767',15)+box(-30,-32,60,66,blue,14)+
    box(-26,-4,52,32,edge,7)+line(-21,1,21,1,navy,3)+box(8,0,5,10,gold,2);
}
const X=x=>35+70*(x%6);
function walkScene(q){
  const left=room(q),x=X(q.x);
  let s=box(0,33,420,168,'#516f77')+box(0,140,420,66,'#34505c')+
    rep(6,i=>box(3+i*70,206,64,32,i%2?'#7b665a':'#79604f',3)+dot(X(i),229,3,warm))+
    line(0,200,420,200,'#a48166',7);
  if(left){
    s+=txt(95,23,'가족 대기실',warm,18)+txt(327,23,'사연 접수대 →',mint)+
      box(38,42,169,53,clay,4)+box(43,47,159,43,'#e0b27c',3)+rep(5,i=>box(49+i*31,52+i%2*5,23,29,i===2?gold:warm,2))+
      box(239,45,159,45,ink,5)+txt(319,74,'접수대 →',mint)+
      box(38,126,308,55,'#874e39',7)+rep(4,i=>box(43,131+i*12,299,8,'#c58b61',2))+
      box(28,173,324,12,clay,3)+box(47,185,10,16,ink)+box(325,185,10,16,ink)+
      group(87,117,kid(2),.97)+group(292,117,kid(1),.97)+group(165,139,basicBag(),.88)+
      txt(89,266,'도윤',warm)+txt(172,266,'가방',gold)+txt(315,266,'민서',mint);
  }else{
    s+=txt(80,23,'← 대기실',mint)+txt(310,23,'사연 접수대',warm,18)+
      box(31,45,147,43,ink,6)+txt(104,72,'청취실 방문객용',warm,16)+
      box(50,135,312,64,'#aa7155',6)+box(42,130,328,11,'#dda575',5)+
      group(214,103,kid(3),.93)+box(185,131,58,38,'#b37558',3)+
      box(68,111,73,19,clay,4)+box(273,45,84,86,ink,4)+box(310,54,10,65,slateBlue,4);
    if(!q.wallet)s+=group(106,103,wallet(0,0),.79);
    if(!q.handle)s+=line(281,78,349,78,mint,7)+loop(315,95,.9);
    s+=txt(105,266,q.wallet?'빈 상자':'지갑',q.wallet?grey:warm)+txt(315,266,q.handle?'대여판':'손잡이',q.handle?grey:gold);
  }
  s+=group(x,175,kid(0),.92)+rectMark(x);
  if(q.wallet)s+=wallet(x-13,205,.49);
  if(q.handle)s+=loop(x+13,205,.57);
  return s;
}
const rectMark=x=>box(x-19,231,38,5,mint,3);
function carrier(q){
  let s=box(0,34,420,192,'#526875')+box(20,63,380,142,'#6c4d46',12)+rep(5,i=>box(24,69+i*26,372,21,'#bb835a',3))+
    box(9,207,403,25,'#90513b',5)+box(16,208,390,6,'#dfad72',3);
  const z=q.phase==='try'||q.phase==='reset',choice=q.phase==='place';
  const offset=z?q.shift*24:choice?(1-q.hand)*52:q.shift*18;
  const y=q.raised?-21:0;
  const tip=181+q.open*35+offset,m=choice?242:z?242+q.shift*14:Math.max(211,tip+10);
  s+=txt(210,23,'아침에 도윤이 메고 온 가방',warm,17)+group(72,71,kid(2),1.23)+group(m,71,kid(1,true),1.3);
  let b=box(70,114,265,96,'#124769',20)+box(76,118,252,87,blue,17)+box(93,126,217,63,edge,9)+
    line(178,147,292,147,navy,6)+rep(19,i=>line(180+6*i,145,180+6*i,149,grey,1.4));
  // 가방에 박힌 고리는 네모 박음질과 X자, 장식천은 주름과 늘어진 자유단이 보인다.
  b+=ring(82,137,29,31,mint,9,7)+box(102,135,24,34,'#174e62',2)+
    path('M106 140H122V164H106ZM106 140L122 164M122 140L106 164',white,1.4)+
    (q.phase==='slip'?path('M155 133L130 174L108 175',red,12):
       path('M155 133Q128 143 148 152T136 176',red,12))+
    box(146,127,17,9,'#ad5544',3);
  if(q.open&&!choice){
    b+=box(177,135,q.open*35,39,navy,6);
    if(q.open>1)b+=ticket(212,155,.81);
  }
  b+=box(175+q.open*35,136,14,22,slateBlue,3)+box(179+q.open*35,140,6,13,navy,2);
  if(!z)b+=loop(181+q.open*35,158,.92);
  if(choice)b+=box(242,150,63,48,'#164d72',6)+line(244,154,303,154,white,4)+
    box(169,160,25,26,navy,3)+ring(172,150,18,28,mint,6,6);
  s+=group(offset,y,b);
  if(z){
    s+=arm(1,m-18,102,tip+24,147+y)+line(tip+24,147+y,tip+7,147+y,skin,7);
    if(q.raised)s+=rep(3,i=>group(153+i*54,200,path('M-6 0L0 -8L6 0M0 -8V8',mint,3)));
    s+=line(72,222,328,222,creamLine,2)+line(72,214,72,229,creamLine,3);
    return s+txt(210,262,q.shift?'가방이 따라왔다':'작은 지퍼',q.shift?gold:mint,17);
  }
  if(choice){
    const cx=q.hand===0?181:q.hand===2?274:226;
    if(q.hand!==1)s+=ring(cx+offset-30,147,60,47,white,7,2);
    s+=arm(1,222,100,cx+offset,128)+ticket(cx+offset,132,.68);
    return s+txt(114,263,'앞 고리',q.hand===0?mint:warm)+txt(302,263,'옆 주머니',q.hand===2?mint:warm);
  }
  s+=arm(1,m-17,100,tip,159);
  const h=q.hand?(q.phase==='slip'?113:137):89;
  s+=line(29,202,h,171,gold,16)+dot(h,171,8,skin)+
    ring(h-14,153,29,31,white,12,2);
  return s+txt(88,263,'박음질 고리',mint,16)+txt(208,263,'느슨한 천',red,16)+txt(340,263,'민서의 손',warm,16);
}
const creamLine='#ffe0af';

function toggle(q){
  const from=q.phase==='take',over=from||q.inserted;
  let s=txt(210,24,from?'접수대  /  손잡이 대여판':'대기실  /  지퍼 구멍',warm,17)+
    box(21,40,378,191,'#345162',12)+box(47,53,219,166,from?clay:blue,11)+
    box(115,64,87,144,'#192f3f',20)+box(122,70,73,132,'#506777',18)+
    box(143,78,31,116,navy,10);
  if(!from)s+=rep(5,i=>box(56+i*39,42,28,12,edge,3));
  const bar=(x,y)=>q.turned?line(x,y-44,x,y+44,mint,16):line(x-54,y,x+54,y,mint,16);
  if(over)s+='<g opacity=".45">'+bar(158,135)+'</g>'+line(149,135,168,135,mint,15);
  else s+=bar(158,135);
  s+=dot(158,135,7,navy)+path('M158 135Q240 196 303 144',gold,7)+
    group(324,128,loop(0,0),2.1)+line(378,200,330,149,skin,18)+
    txt(328,79,'넓은 끈',warm,16)+txt(210,261,(q.turned?'세로':'가로')+' 막대  ·  '+(over?'틈 뒤':'틈 앞'),mint,18);
  return s;
}
function picture(q){
  const amount=q.phase==='offer'?2:q.card,y=[152,119,36][amount];
  let s=box(0,33,420,210,'#805541')+txt(210,23,'접수대에서 가져온 지갑',warm,17)+
    group(335,79,kid(1,true,amount===2),1.16)+arm(1,319,104,305,154)+ticket(317,173,1.13);
  let card=box(42,0,210,138,warm,6)+txt(147,21,'견본',ink,15)+txt(147,47,'전파탑 청취실',ink,17);
  for(const x of [99,192]){
    card+=group(x,85,path('M-19 -2C-20 -35 20 -35 19 -2',navy,5)+
      box(-24,-5,11,18,blue,4)+box(13,-5,11,18,blue,4)+
      box(-15,7,30,18,blue,5)+box(-19,21,38,7,navy,4)+line(-13,27,-15,34,navy,4)+line(13,27,15,34,navy,4));
  }
  card+=line(120,95,170,95,blue,3)+dot(145,95,6,blue);
  s+='<defs><clipPath id="ticketEdge">'+box(25,35,244,140,white)+'</clipPath></defs><g clip-path="url(#ticketEdge)">'+
    group(0,y,card)+'</g>'+box(26,175,241,63,'#87bcba',6)+ring(29,178,235,56,creamLine,5,2)+line(29,176,264,176,white,3)+
    group(54,179,path('M0 24L11 12L22 24M11 12V37',ink,4))+
    txt(152,214,'투명 지갑',ink,17)+line(5,y+43,53,y+17,gold,16)+dot(53,y+17,9,skin);
  return s+txt(210,265,amount===2?'이어폰 두 개  ·  나란히 두 자리':'견본 종이를 밀어 올리기',mint,16);
}
function ending(q){
  const x=q.front?220:263;
  return box(0,43,420,186,'#456271')+txt(210,26,'가족 대기실  /  내일 같이 걸을 자리',warm,17)+
    box(20,174,380,45,'#ba8058',8)+group(56,100,kid(0,false,true),1.26)+group(368,100,kid(3,false,true),1.26)+
    group(145,85,kid(1,true,true),1.46)+group(248,85,kid(2,true,true),1.46)+
    arm(1,125,116,137,156)+arm(2,225,116,203,137)+group(224,158,basicBag(),1.42)+
    (q.front?loop(218,148,.8):box(252,157,33,49,'#144f6c',6))+
    ticket(x,170,.68)+(q.front?'':box(251,180,34,26,blue,6))+
    txt(210,259,q.front?'가방 앞에 걸린 지갑':'도윤의 가방 옆 주머니',mint,18);
}
function scene(q){
  const p=q.phase;
  const v=p==='ask'||p==='supply'?walkScene(q):p==='take'||p==='hook'?toggle(q):
    p==='card'||p==='offer'?picture(q):p==='done'?ending(q):carrier(q);
  const where=(p==='ask'||p==='supply')?(room(q)?'가족 대기실':'접수대')+' 왼쪽부터 '+(q.x%6+1)+'번째. ':'';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 280" role="img" aria-label="'+where+instruction(q)[0]+'">'+
    box(0,0,420,280,ink)+v+'</svg>';
}
function view(q){
  const [goal,hint,buttons]=instruction(q);
  return {scene:scene(q),line:q.warn||q.line,goal,hint,buttons};
}
export const tenthNight={day:10,title:'이번엔 나한테 물어봐',place:'병원 가족 대기실',offer:'민서가 내민 오른손 보기',
  start,view,act,closing:q=>({scene:scene(q),line:q.line})};
