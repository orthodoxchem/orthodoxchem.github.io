// 온실의 두 시간 당번. 눈금은 축에서 추의 중심까지의 거리다.
// 검정용 추와 같은 각도에서 출발하는 단진자의 주기비 T/T0=√(L/L0)를 쓴다.
// 비교할 때는 태엽을 분리하고, 두 추와 받침에 쓰던 힘을 모두 푼다.
const reference=5,seconds=4,angle=14;
const period=q=>Math.sqrt(q.length/reference);
const compare=q=>Math.sign(q.length-reference);
const trace=q=>q.method==='dots';
const dark='#102434',ink='#1e3546',soft='#aec9ce',cream='#fff3d7',mint='#79efd6',gold='#ffca72',red='#ff9783',blue='#8fcde9';
function start(run={}){
  return {v:1,phase:'rest',pond:run.facts?.['5-2']?.fact||'',exit:run.facts?.['5-6']?.fact||'',
    hold:'',method:'',length:7,heavy:false,old:0,oldHeavy:false,flag:false,minutes:90,
    line:'민서가 리안 옆에서 잠들었다. 도윤 “두 시간만 내가 지키기로 했는데, 교대시계가 자꾸 멎어.”'};
}
function buttons(q){
  const pair=(left,right,e,f)=>[null,right||null,null,left||null,e||null,f||null];
  switch(q.phase){
    case 'rest':return pair(null,null,'시계 보기');
    case 'support':return pair('받침 잡기','추 붙잡기','걸쇠 잠그기',q.hold?'힘 풀기':null);
    case 'latch':return pair(null,null,'손 떼 보기');
    case 'listen':return pair('“먼저 자.”','“뭐 보여?”');
    case 'method':return pair('먼저 온 쪽','종이에 찍기');
    case 'prepare':return pair(null,null,'둘 다 띄우기','다른 방법');
    case 'release':return pair(null,null,'동시에 놓기',q.old?'다시 조절':null);
    case 'read':return pair('교대가 빨라','교대가 느려','같은 주기','다시 보기');
    case 'adjust':return ['추 올리기',q.heavy?null:'무거운 추','추 내리기',q.heavy?'가벼운 추':null,'둘 다 띄우기',trace(q)?'순서로 보기':'점으로 보기'];
    case 'timer':return pair('30분 줄이기','30분 늘리기','태엽 감기',q.flag?'종으로':'깃발로');
    case 'watch':return pair(null,null,'보초 서기');
    case 'wake':return pair('민서 깨우기','리안 깨우기');
    default:return Array(6).fill(null);
  }
}
function task(q){
  switch(q.phase){
    case 'rest':return ['민서가 부탁한 두 시간 재기','시계를 살펴보자. 민서는 도윤과 불침번을 바꾸기로 했다.'];
    case 'support':return ['도윤의 힘으로 흔들림을 잡고 걸쇠 잠그기','도윤에게 위쪽 받침을 잡아 달라고 해. 걸쇠 구멍이 겹칠 때 겨울이 잠글 수 있어.'];
    case 'latch':return ['도윤이 손을 떼도 받침이 버티는지 확인','걸쇠로 고정했어. 이제 도윤이 힘을 풀어도 추의 축은 움직이지 않아.'];
    case 'listen':return ['누워 있는 리안의 말 듣기','리안이 손을 내민 이유를 물어보자.'];
    case 'method':return ['리안과 비교할 방법 정하기','교정표에 따르면 기준추는 한 번 갔다 오는데 1초야. 교대시계는 얼마나 걸릴까?'];
    case 'prepare':return ['겨울의 부양으로 두 추를 같은 각도까지','왼쪽의 기준추는 한 왕복이 1초야. 시곗바늘은 없어서 두 시간을 잴 수는 없어.'];
    case 'release':return ['부양을 풀어 두 추를 동시에 출발시키기','두 추가 같은 각도에 있어. 부양을 풀면 가장 낮은 곳을 지나 반대편으로 움직여.'];
    case 'read':return ['교대시계와 기준추의 왕복 비교하기',
      trace(q)?'출발점에 돌아올 때마다 찍은 점이야. 간격이 넓은 쪽이 한 번 왕복하는 데 더 오래 걸려.':
      '한 번 갔다 오는 데 1초보다 오래 걸리면 교대시계가 느려.'];
    case 'adjust':return ['교대시계의 추를 바꿔 다시 시험하기',
      '같은 각도에서 무게만 바꿔도 한 왕복 시간은 같아. 축에서 추의 중심까지 거리가 짧을수록 빨라져.'];
    case 'timer':return ['두 시간 뒤 도윤만 알아볼 교대 표시 맞추기','밤 아홉 시부터 열한 시까지 120분이야. 종 대신 깃발을 올리자.'];
    case 'watch':return ['밤 아홉 시부터 도윤이 첫 당번 서기','첫 당번은 도윤, 다음 당번은 민서야. 두 시간의 경과가 시계에 남아.'];
    case 'wake':return ['두 시간 뒤 다음 당번 한 사람만 깨우기','리안 옆에 누운 민서가 도윤에게 다음 당번을 약속했어.'];
    default:return ['도윤과 민서의 교대',''];
  }
}
function view(q){
  const [goal,hint]=task(q);
  return {scene:scene(q),goal,hint,line:q.warn||q.line,buttons:buttons(q)};
}
function finish(q){
  const dots=trace(q);
  return {done:true,result:{fact:dots?'watchDots':'watchSwing',
    memory:(dots?'리안이 종이에 찍힌 점 사이를 읽었다.':'리안이 먼저 돌아온 추를 알아봤다.')+' 밤 열한 시, 종 대신 오른 깃발을 보고 도윤이 민서만 깨웠다.',
    morning:(q.exit==='cartBoard'?'도윤이 널판을 챙기는 동안 ':q.exit==='tourGate'?'표시해 둔 옆문 앞에서 ':'')+
      (dots?'리안이 어젯밤의 점 두 줄을 다시 봤다. “나란히 놓으니까 보이지?”':
      '리안이 내 옆에 바짝 붙었다. “어젯밤에 눈 감고 있는 줄 알았지? 나 다 보고 있었어.”')}};
}
function act(q,i){
  if(!buttons(q)[i])return;
  delete q.warn;
  const move=(phase,line)=>{q.phase=phase;q.line=line;};
  const no=line=>{q.warn=line;};
  switch(q.phase){
    case 'rest':
      move('support','바람이 불면 위 받침이 들썩인다. 도윤 “어디 떨림을 잡아 줄까? 네가 옆에 걸쇠 좀 잠가.”');break;
    case 'support':
      if(i===3){q.hold='post';q.line='도윤 “받침이 멎었어. 지금이야!” 걸쇠 구멍 두 개가 포개졌다.';}
      if(i===1){q.hold='bob';q.line='추가 멎었다. 받침은 계속 떨린다. 도윤 “추는 움직여야 시계가 가잖아!”';}
      if(i===5){q.hold='';q.line='도윤이 손을 뗐다. 받침과 기둥의 구멍이 또 어긋난다.';}
      if(i===4){
        if(q.hold==='post')move('latch','내가 걸쇠를 밀어 넣었다. 도윤 “이제 손 떼 볼게.”');
        else no('걸쇠 끝이 기둥에 부딪혔다. 위 받침이 흔들려서 구멍이 안 맞는다.');
      }
      break;
    case 'latch':
      q.hold='';
      move('listen','받침은 그대로다. 리안이 손을 뻗었다. 겨울 “손목 아프잖아. 내가 할게.” 리안 “잠깐만, 나…”');break;
    case 'listen':
      move('method',i===3?'리안 “나 저거 가리킨 거야. 내 말 좀 들어 줘. 왼쪽 추랑 같이 놓아 봐.”':
       q.pond==='ice'?'리안 “또 한 칸만 얼려 달랠 줄 알았어. 난 여기서 볼게. 두 추를 같이 놓아 봐.”':
       '리안 “손 떨리는 건 나도 알아. 두 추를 같이 놓아 봐. 어느 쪽이 먼저 오는지 내가 볼게.”');break;
    case 'method':
      q.method=i===3?'eye':'dots';
      move('prepare',trace(q)?'리안 “기록지를 끼워 줘. 추가 제자리로 올 때마다 점이 찍혀.” 도윤이 태엽을 분리했다.':
        '리안 “처음 자리로 돌아오는 순간을 볼게.” 도윤이 태엽을 분리했다. 왼쪽 기준추엔 교정표가 붙어 있다.');break;
    case 'prepare':
    case 'adjust':
      if(i===5&&!q.old){move('method','리안 “어떤 식으로 같이 볼까?”');break;}
      if(i===5){
        q.method=trace(q)?'eye':'dots';
        q.line=trace(q)?'리안 “이번엔 기록지를 끼워 줘. 점 사이 간격을 볼게.”':'리안 “이번엔 직접 볼게. 어느 쪽이 처음 자리로 먼저 오나 보자.”';break;
      }
      if(i===0||i===2){
        const n=q.length+(i===0?-1:1);
        if(n<4||n>8)no('더 옮길 홈이 없어. 반대쪽 홈을 써 보자.');
        else {q.length=n;q.line='축에서 추 한가운데까지 '+n+'칸. 겨울 “이 높이에서 놓아 볼까?”';}
      }else if(i===1||i===3){
        q.heavy=i===1;q.line='같은 홈에 '+(q.heavy?'무거운':'가벼운')+' 추를 끼웠다. 리안 “무게만 바꾸면 얼마나 달라질까?”';
      }else if(i===4)move('release','내가 두 추를 띄워 표시선에 맞췄다. 도윤이 두 손을 폈다. 리안 “셋 하면 같이 놔.”');
      break;
    case 'release':
      if(i===5){move('adjust','두 추를 가만히 내려놓았다.');break;}
      move('read',q.old===q.length&&q.heavy!==q.oldHeavy?'리안 “무게가 다른데 돌아오는 시간은 아까랑 같아!”':
        trace(q)?'기록지가 일정한 속도로 풀린다. 리안 “점과 점 사이가 한 왕복이야. 어느 쪽이 더 넓어?”':
        '부양을 풀었다. 리안 “출발한 곳에 다시 오면 한 왕복이야. 한 번에 몇 초씩 걸려?”');
      break;
    case 'read':{
      const diff=compare(q);
      if(i===5){move('release','두 추를 다시 같은 각도까지 띄웠다.');break;}
      if((i===3?-1:i===1?1:0)!==diff){
        no(diff?'도윤 “왼쪽은 1초. 교대시계는 한 번 갔다 오는 데 '+period(q).toFixed(2)+'초야.”':
          '리안 “두 추 다 정확히 같은 순간에 돌아왔어.”');break;
      }
      if(diff){
        q.old=q.length;q.oldHeavy=q.heavy;
        move('adjust','리안 “맞아. 이대로면 '+(diff>0?'도윤이가 더 오래 서야 해.':'민서가 일찍 깨.')+' 추 달린 자리나 무게를 바꿔 봐.”');
      }else move('timer','리안 “이번엔 같이 왔다! 난 이제 잘게. 민서만 깨워 줘.” 겨울 “응. 아까 네 말부터 들어 볼걸.”');
      break;
    }
    case 'timer':
      if(i===5){q.flag=!q.flag;q.line=q.flag?'종의 줄을 빼고 깃발을 걸었다. 소리 없이 표시가 올라온다.':'도윤 “종을 치면 리안까지 깰 텐데.”';}
      if(i===1||i===3){
        const n=q.minutes+(i===1?30:-30);
        if(n<30||n>180)no('이쪽은 끝이야. 반대쪽으로 돌려 봐.');
        else {q.minutes=n;q.line='밤 아홉 시에 시작하면 '+endTime(q.minutes)+'에 교대한다.';}
      }
      if(i===4){
        if(q.minutes!==120)no('민서는 두 시간 뒤에 깨워 달랬어. 밤 아홉 시부터 밤 열한 시까지야.');
        else if(!q.flag)no('종 치면 다 깨겠어. 깃발만 올라가게 바꿔 보자.');
        else move('watch','태엽을 다시 걸고 감았다. 도윤 “아홉 시야. 겨울아, 너도 자. 지금부터 내가 볼게.”');
      }
      break;
    case 'watch':move('wake','밤 열한 시. 도윤이 깃발을 내리려다 손을 멈췄다. 우산 옆에 두 사람이 나란히 자고 있다.');break;
    case 'wake':
      if(i===1)no('리안은 일찍 자고 싶다고 했다. 도윤은 뻗었던 손을 거뒀다. “아, 리안 말고 옆에.”');
      else {move('done','도윤 “민서야, 두 시간 됐어.” 민서 “응. 너 이제 자. 나 믿고.” 리안은 깨지 않았다.');return finish(q);}
  }
  return {done:false};
}
function endTime(n){
  const h=9+Math.floor(n/60);
  return (h===12?'밤 열두 시':'밤 '+h+'시')+(n%60?' 반':'');
}

// 정지 화면에서도 출발 각도, 왕복 시각, 기록지, 불침번의 경과를 모두 읽을 수 있다.
const box=(x,y,w,h,c,r=4)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const line=(x,y,a,b,c,w=2,dash='')=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>';
const txt=(x,y,s,c=cream,size=15)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" font-weight="700" fill="'+c+'">'+s+'</text>';
const group=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>';
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion:reduce)')?.matches;
function portrait(id,sleep){
  const coat=[gold,red,mint,blue][id],hair=['#47303c','#8e4541','#302c39','#2e3852'][id];
  let s=path('M-27 35Q-25 11 0 11Q25 11 27 35Z',coat)+box(-7,11,14,12,'#edaf86');
  if(id===2)s+=dot(18,-4,12,hair);
  s+=dot(0,-2,22,hair)+dot(0,0,19,'#ffcb9b');
  s+=id===1?path('M-20 -2Q-22 -23 0 -24Q18 -25 21 -3L11 -11L14 -6L-7 -12L-10 -5Z',hair):
    path('M-21 -3Q-18 -24 0 -24Q21 -23 21 -2L12 -11L11 -6L-1 -11L-6 -6L-15 -9L-19 0Z',hair);
  for(const a of [-1,1]){
    const x=a*8;
    if(!id)s+=box(x-7,-4,14,10,'#253d4c')+box(x-5,-2,10,6,'#ffd4ab');
    s+=sleep?line(x-3,2,x+3,2,hair,2):dot(x,1,2,hair);
  }
  if(!id)s+=line(-2,0,2,0,'#253d4c');
  s+=line(-2,10,2,10,'#995b58',1.7);
  if(sleep)s+=path('M-30 23Q-25 10 0 16Q23 10 30 23L32 36H-32Z',coat)+line(-22,24,22,24,'#ffffff70',3);
  return s;
}
function dial(x,y,r,min,flag){
  let s=dot(0,0,r+4,'#945d39')+dot(0,0,r+2,gold)+dot(0,0,r,'#fae6bf');
  const pin=(n,k)=>[r*k*Math.sin(n),-r*k*Math.cos(n)];
  s+=seq(12,i=>line(...pin(i*Math.PI/6,.79),...pin(i*Math.PI/6,.91),ink,i%3?1.5:3));
  s+=line(0,0,...pin((9+min/60)*Math.PI/6,.57),ink,4)+line(0,0,...pin(min*Math.PI/30,.74),'#ac4937',2.8)+dot(0,0,3,ink);
  if(flag)s+=line(r-8,-r+2,r-8,-r-23,cream,3)+path('M'+(r-8)+' '+(-r-23)+'l25 7 -25 8Z',red);
  return group(x,y,s);
}
function sleepers(q){
  const done=q.phase==='done',watch=['watch','wake','done'].includes(q.phase);
  const hour=q.phase==='wake'||done;
  let s=box(0,0,420,276,dark)+box(10,10,400,129,'#193747',9);
  if(watch){
    s+=txt(210,32,hour?'교대 깃발이 올랐다':'태엽을 감았다 · 도윤의 불침번',gold,16);
    s+=line(71,79,349,79,'#537688',3,'3 6');
    for(let i=0;i<3;i++){
      const x=72+138*i,lit=!i||hour;
      s+='<g opacity="'+(lit?1:.45)+'">'+dial(x,79,28,60*i,i===2&&hour)+txt(x,127,['밤 9시','1시간 뒤','밤 11시'][i],i===2?gold:cream)+'</g>';
    }
  }else{
    s+=path('M13 126V48L87 18L161 48V126Z','#224c60');
    s+=line(87,19,87,126,'#57818e')+line(14,56,158,56,'#57818e');
    s+=dot(48,41,12,cream)+dot(53,37,12,'#224c60');
    s+=box(63,47,92,84,'#855038',9)+box(72,52,74,72,'#51352b',7)+dial(109,81,25,0,false);
    s+=line(108,103,101,119,gold,3)+dot(101,119,6,gold);
    s+=txt(283,49,'온실 관리동 · 교대표',gold,17)+txt(283,79,'첫 당번   도윤   두 시간',cream,16)+txt(283,107,'다음 당번   민서',mint,16);
  }
  s+=box(12,148,396,116,'#253e4c',9);
  // 첫 당번을 지키는 동안 리안은 민서 옆에 눕고 겨울은 잠든다.
  for(const [i,id] of [3,0,2,1].entries()){
    const x=61+i*99,sleep=(id===2&&!done)||(id===1&&watch)||(!id&&watch);
    s+=box(x-39,160,78,66,sleep?'#536373':'#142d3b',12);
    s+=group(x,191,portrait(id,sleep))+txt(x,251,['겨울','리안','민서','도윤'][id]+(sleep?' 꿈속':''),sleep?soft:cream,15);
  }
  s+=line(307,154,338,169,gold,3)+path('M273 162Q282 135 309 153L314 163Q305 158 298 163Q290 157 283 163Z','#ffcd5e');
  return s;
}
function support(q){
  const fixed=q.phase==='latch'||q.hold==='post',stuck=q.hold==='bob';
  let s=box(0,0,420,276,dark)+txt(210,25,'온실 관리동의 태엽식 교대시계',gold,17);
  s+=box(21,40,226,186,'#a56b48',12)+box(29,48,210,170,'#523d39',8);
  s+=box(47,58,24,145,'#d1955d')+box(195,58,24,145,'#d1955d');
  s+=box(72,57,122,144,'#263e4e');
  if(!fixed){
    s+=box(47,85,172,18,'#c4ddeb55');
    s+=line(37,63,37,101,red,3)+path('M31 68l6 -11 6 11ZM31 96l6 11 6 -11Z',red);
  }
  s+=dot(209,92,8,dark)+dot(209,92,5,gold);
  let beam=box(44,82,176,20,'#b7d6d8')+box(74,99,118,7,'#7e9aa0')+dot(209,92,7,dark);
  beam+=dot(58,92,5,ink)+line(40,90,40,97,cream,3);
  if(fixed)beam+=dot(209,92,4,q.phase==='latch'?mint:gold);
  if(q.phase==='latch')beam+=box(205,87,26,10,mint);
  beam+=box(126,93,10,8,cream,3);
  if(!fixed)beam='<g transform="translate(0 -19)">'+(reduced()?'':'<animateTransform attributeName="transform" type="translate" values="0 -19;0 -11;0 -19" dur=".75s" repeatCount="indefinite"/>')+beam+'</g>';
  s+=beam;
  const y=fixed?100:88;
  const rod=line(131,y,131,y+78,gold,4)+dot(131,y+78,16,gold);
  if(!stuck){
    const pivot=' 131 '+y;
    s+='<g transform="rotate(12'+pivot+')">'+(reduced()?'':'<animateTransform attributeName="transform" type="rotate" values="12'+pivot+';0'+pivot+';-12'+pivot+';0'+pivot+';12'+pivot+'" dur="1.18s" repeatCount="indefinite"/>')+rod+'</g>';
  }else s+=rod;
  s+=dot(131,y,6,cream);
  if(q.phase!=='latch')s+=line(249,92,226,92,gold,7)+box(244,82,14,20,'#bf744a');
  s+=group(330,80,portrait(3,false))+txt(330,132,'도윤 · 진동 억제',blue,15)+txt(330,161,stuck?'추를 붙잡았다':fixed?'받침을 붙잡았다':'붙잡을 곳 찾기',fixed?mint:cream);
  s+=txt(330,199,q.phase==='latch'?'걸쇠 잠김':fixed?'두 구멍 일치':'구멍 어긋남',fixed?mint:red,16);
  return s+txt(210,254,q.phase==='latch'?'고정한 뒤 도윤의 힘을 푼다':fixed?'위쪽 받침이 멈췄다':stuck?'추만 멈췄다 · 위쪽 받침은 흔들린다':'위쪽 은색 받침이 흔들린다',fixed?mint:gold,17);
}

function pendulum(q,right){
  const n=right?q.length:reference,t=right?period(q):1,c=right?gold:mint;
  const len=n*11,dx=Math.sin(angle*Math.PI/180)*len,dy=Math.cos(angle*Math.PI/180)*len;
  let s=box(-92,-41,184,145,'#1d3747',8)+txt(0,-18,right?'교대시계':'기준추',c,17);
  s+=box(-61,-6,122,11,'#849ca7')+box(-7,-8,14,16,'#cfdadb');
  const read=q.phase==='read',launch=q.phase==='release';
  for(const a of [-1,1])s+=line(0,0,dx*a,dy,'#84adbc',1.5,'3 4');
  s+=line(-dx,dy,dx,dy,'#9ac2c6',2,'2 4');
  if(right){
    s+=line(51,0,51,88,soft,1.3);
    s+=seq(8,i=>line(48,(i+1)*11,i+1===n?67:57,(i+1)*11,i+1===n?gold:soft,i+1===n?3:1));
    s+=txt(76,len+4,n,gold,15);
  }
  const pos=time=>+(angle*Math.cos(time*Math.PI*2/t)).toFixed(3);
  const curve=!read||reduced()?'':'<animateTransform attributeName="transform" type="rotate" dur="4s" values="'+
    Array.from({length:97},(_,i)=>pos(i/24)).join(';')+'" fill="freeze"/>';
  // +각도는 수직 아래를 향한 추를 왼쪽으로 올린다. 매번 같은 각도에서 놓는다.
  const body=line(0,0,0,len,c,3)+dot(0,len,11,'#131f2b')+dot(0,len,9,c)+dot(0,len,3,ink);
  s+='<g transform="rotate('+(read?pos(seconds):launch?angle:0)+')">'+curve+body+'</g>'+dot(0,0,5,ink)+dot(0,0,2,cream);
  if(launch)s+=line(-dx-12,dy+14,-dx+12,dy+14,blue,3);
  s+=txt(0,125,right?n+'칸 · '+(q.heavy?'200 g':'100 g'):'교정표 · 한 왕복 1초',c,15);
  return s;
}
function chart(q){
  const t=period(q),dotMode=trace(q);
  let s=box(10,198,400,70,'#243e51',7);
  for(let i=0;i<2;i++){
    const a=i?t:1,y=219+i*30,c=i?gold:mint;
    s+=txt(54,y+6,i?'교대시계':'기준추',c);
    if(dotMode){
      s+=line(106,y,385,y,'#638192',1.5);
      for(let j=0;j*a<=seconds;j++)s+=dot(106+j*a*69.75,y,5.2,c);
    }else{
      s+=line(106,y,316,y,'#537386',5)+line(106,y,106+a*162,y,c,6);
      s+=dot(106+a*162,y,6,c);
    }
    if(!dotMode)s+=txt(360,y+6,a.toFixed(2)+'초',c,16);
  }
  return s;
}
function bench(q){
  const read=q.phase==='read';
  let s=box(0,0,420,276,dark)+txt(210,24,read?trace(q)?'4초 기록 · 점과 점 사이가 한 왕복':'한 왕복에 걸린 시간 · 짧은 쪽이 먼저':
    q.phase==='method'?'왼쪽 기준추에는 시곗바늘이 없다':q.phase==='release'?'겨울이 띄운 두 추 · 같은 각도':'받침 고정 · 태엽 분리',cream,16);
  s+=group(108,66,pendulum(q,false))+group(312,66,pendulum(q,true));
  if(read)return s+chart(q);
  s+=box(10,204,400,63,'#233e50',7);
  if(q.phase==='method')return s+txt(210,229,'리안이 누운 자리에서 볼 수 있는 방법',cream,16)+txt(210,253,'돌아오는 순서   /   기록지의 점 간격',gold);
  if(q.phase==='adjust')return s+txt(210,229,'지난번  '+q.old+'칸 · '+(q.oldHeavy?'200':'100')+' g · '+Math.sqrt(q.old/reference).toFixed(2)+'초',soft,16)+txt(210,253,'위아래로 추를 옮기면 길이가 달라진다',cream);
  return s+txt(210,229,q.phase==='release'?'부양 중 · 두 추를 왼쪽 선에 맞췄다':'기준추는 한 왕복이 1초야',mint,16)+
    txt(210,253,q.phase==='release'?'손을 놓은 뒤에는 중력으로 흔들린다':'교대시계도 한 왕복이 1초여야 해',cream);
}
function setting(q){
  let s=box(0,0,420,276,dark)+txt(210,28,'교대시계 · 한 왕복 1초',mint,18);
  s+=box(15,41,390,158,'#233d4c',10)+dial(102,115,50,0,false)+dial(316,115,50,q.minutes,false);
  s+=txt(102,188,'밤 9시 시작',cream,16)+txt(316,188,endTime(q.minutes),gold,16);
  s+=line(170,127,242,127,gold,3)+path('M236 121l11 6 -11 6Z',gold)+txt(208,111,q.minutes+'분',gold,18);
  s+=line(61,218,61,261,cream,3);
  if(q.flag)s+=path('M63 218l48 12 -48 13Z',red);
  else s+=path('M44 246Q48 245 48 232Q61 208 74 232L77 246Z',gold)+dot(61,249,5,red);
  return s+txt(250,245,q.flag?'깃발이 올라온다 · 소리 없음':'종소리가 울린다',q.flag?mint:gold,17);
}
function listen(){
  let s=box(0,0,420,276,dark)+box(12,11,396,156,'#213f52',10);
  s+=box(49,34,112,106,'#b38152',8)+box(56,42,98,91,'#433731',4)+dot(105,59,6,cream)+
    line(105,60,105,105,mint,3)+dot(105,110,12,mint)+txt(105,158,'기준추',mint,16);
  s+=box(182,34,112,106,'#b38152',8)+box(189,42,98,91,'#433731',4)+dial(238,73,25,0,false)+
    line(238,99,238,120,gold,3)+dot(238,120,8,gold)+txt(238,158,'교대시계',gold,16);
  s+=group(347,97,portrait(0,false))+txt(347,153,'겨울',gold);
  s+=box(111,190,289,72,'#3a5164',18)+group(155,224,portrait(1,false));
  s+=path('M179 216Q227 182 280 207Q338 190 390 213V256H166Z','#df806b');
  s+=line(133,248,112,223,red,16)+line(112,221,107,191,'#ffe1b9',12)+
    line(106,189,104,172,'#ffe1b9',5)+line(104,210,114,208,cream,8);
  return s+txt(284,239,'리안',cream,16);
}
function scene(q){
  const body=q.phase==='listen'?listen():['rest','watch','wake','done'].includes(q.phase)?sleepers(q):
    ['support','latch'].includes(q.phase)?support(q):q.phase==='timer'?setting(q):bench(q);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 276" role="img" aria-label="'+task(q)[0]+'">'+body+'</svg>';
}
export const fifthNight={day:5,title:'두 시간 뒤에 깨워 줘',place:'온실 관리동',offer:'멎은 교대시계 살피기',
  repeat:false,start,view,act,closing:q=>({scene:scene(q),line:q.line})};
