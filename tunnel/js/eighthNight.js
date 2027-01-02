// 8일 밤. 한 기둥 간격이 한 칸이다. 대합실 0~5, 북쪽 연결동 6~11.
// 위쪽 마른 길과 아래쪽 의자 길은 두 방 모두 같은 층에 있다.
const seat=1,foot=2,post=3,tray=4,screen=5,drain=8,lip=9,leak=10,rack=11;
const hall=q=>q.x<6;
const at=(q,x,y=1)=>q.x===x&&q.y===y;
const stairs=x=>x===foot||x===drain;
const spill=q=>q.phase==='spill'||q.phase==='scoop';
const blocked=(q,x,y)=>spill(q)&&y===1&&x>=post&&x<drain;
const frozen=q=>['check','both','fit'].includes(q.phase);
const fixed=q=>['pick','carry','done'].includes(q.phase);
const rattling=q=>!frozen(q)&&!fixed(q);
const shaking=q=>rattling(q)&&q.phase!=='isolate';
const withDoyun=q=>['both','fit','pick','carry','done'].includes(q.phase);
const arrows=['↑','→','↓','←'];
function start(run={}){
  const lens=run.facts?.['8-4']?.fact;
  return {v:1,x:3,y:1,phase:'catch',seen:0,wet:false,shift:0,item:'',high:lens==='highLens',low:lens==='lowLens',
    warn:'',line:'긴 의자가 덜컹했다. 도윤 “열차야? 애들이 타고 있으면…” 민서 “잠깐, 은결이 재생기!”'};
}
function directions(q,goalX,goalY=1){
  if(at(q,goalX,goalY))return '';
  const stairsX=q.x<=foot?foot:q.x>=drain?drain:goalX<=screen?foot:drain;
  if(q.y!==goalY&&stairs(q.x))return (goalY?'↓':'↑')+' 한 칸. ';
  const x=q.y===goalY?goalX:stairsX;
  return (x<q.x?'←':'→')+' '+Math.abs(q.x-x)+'칸'+(q.y===goalY?'. ':' 가서 '+(goalY?'↓':'↑')+' 한 칸. ');
}
// 행동 항목은 E, F 순서다. F는 동료의 능력과 겨울의 부양에 사용한다.
function task(q){
  switch(q.phase){
    case 'catch':return ['재생기가 떨어지기 전에 민서에게 건네기',directions(q,seat)+'의자 위 노란 이어폰에서 E.','건네기',null];
    case 'lift':return ['도윤이 붙잡은 의자의 오른쪽 다리 띄우기',directions(q,foot)+'의자와 난간이 맞닿은 곳에서 F.','떨림 확인','의자 띄우기'];
    case 'isolate':return ['의자를 띄운 채 난간 만져 보기','의자와 난간 중 어디가 아직 떨리는지 E로 확인하자.','난간 짚기','내려놓기'];
    case 'test':return [hall(q)?'오른쪽 연결동까지 난간 따라가기':'빗물이 들어오고 나가는 곳 중 한쪽 얼리기',
      hall(q)?'→로 난간을 따라가자. 두 길은 같은 층에 있어. 계단에서만 ↑↓로 옮겨 갈 수 있어.':
      directions(q,leak,0)+'먼저 E로 물이 흐르는 쪽을 보자. 뚜껑을 때리는 빗물만 F로 얼려야 해.','물길 보기','리안 결빙'];
    case 'spill':return ['윗길을 따라 대합실 철망에서 얼음 건지기',q.y?directions(q,hall(q)?foot:drain)+'계단 ↑로 올라서자. 물 나가는 홈을 얼려서 철망이 막혔어.':
      directions(q,screen,0)+'철망 위에서 F로 파란 얼음을 띄우자.','물길 보기','얼음 띄우기'];
    case 'scoop':return ['얼음을 왼쪽 통으로 옮기기','←로 얼음을 노란 통에 옮기자. 오른쪽은 다시 물길이야.',null,'다시 놓기'];
    case 'check':return ['대합실로 돌아가 의자가 여전히 떨리는지 보기',
      directions(q,foot)+'도윤과 E로 의자에 손을 대자.','함께 확인',null];
    case 'both':return ['도윤과 북쪽 연결동의 들뜬 뚜껑 끼우기',
      directions(q,lip)+'도윤이 잡은 쪽 말고 들뜬 끝에서 F.','틈 살피기','끝 띄우기'];
    case 'fit':return [q.shift===1?'턱 아래 뚜껑을 내려 물길 되살리기':'띄운 뚜껑을 도윤 쪽 턱 밑으로 밀기',
      q.shift===1?'겹친 끝을 E로 내려놓자.':q.shift<0?'→ 두 칸. 뚜껑이 턱 밑에 들어가야 해.':'→ 한 칸. 노란 턱과 뚜껑 끝이 겹칠 때 내려놓자.','내려놓기','손 떼기'];
    case 'pick':return ['내일 아침에 쓸 도면이나 분필 하나 챙기기',
      '연결동 윗길 오른쪽 끝에는 도면이, 아랫길 계단 옆에는 분필이 있어. 원하는 물건 앞에서 E.','챙기기',null];
    case 'carry':return q.item==='plan'?['의자에 도면을 펴고 시각 없는 표 올려놓기',
      directions(q,seat)+'E로 도면 위에 표를 놓자. F로 물건을 돌려놓을 수도 있어.','표 놓기','돌려놓기']:
      ['의자 길 기둥에 물이 닿은 자리 표시하기',
       directions(q,post)+'E로 기둥에 물선을 긋자. F로 물건을 돌려놓을 수도 있어.','물선 긋기','돌려놓기'];
    default:return ['대합실에 다시 모였다.','의자 밑이 조용하다.',null,null];
  }
}
function buttons(q){
  if(q.phase==='done')return Array(6).fill(null);
  const pad=q.phase==='isolate'?Array(4).fill(null):
    ['scoop','fit'].includes(q.phase)?[null,'→',null,'←']:arrows;
  return [...pad,...task(q).slice(2)];
}
function arrival(q,oldHall){
  if(hall(q)!==oldHall){
    if(q.phase==='test'&&!hall(q))return q.high?'리안 “로봇으로 위를 본 것처럼 고개 들어 봐. 저기 빗물이 떨어져.”':
      q.low?'리안 “배에서 바닥부터 봤잖아. 이 홈의 물은 어디로 흐르지?”':'리안 “저기 물이 어디서 와서 어디로 나가는지 봐.”';
    if(spill(q))return hall(q)?'도윤 “여기! 내 앞 철망에 파란 덩어리가 걸렸어.”':'리안 “얼음은 왼쪽 대합실에 걸렸어!”';
    if(q.phase==='check'&&hall(q))return '도윤이 의자 다리를 놓지 못하고 있다. “내가 잡고 있어서 조용한 거면?”';
    if(q.phase==='both'&&!hall(q))return '도윤 “저 뚜껑이 난간 밑을 쳤어! 오른쪽은 내가 잡을게. 들린 끝 보여?”';
    if(q.phase==='carry'&&hall(q))return q.item==='plan'?'도윤이 시각이 비어 있는 표를 펼쳤다.':'리안이 기둥 아래 물을 짚었다. “여기서 얼마나 더 올라오는지 보자.”';
  }
  if(q.phase==='test'){
    if(at(q,leak,0))return '리안 “갈라진 빗물받이야. 여기서 새는 한 줄기만 얼릴 수 있어.”';
    if(at(q,drain))return '발밑의 홈에 물이 들어간다. 물살이 대합실 쪽으로 이어진다.';
    return hall(q)?'도윤 “뭐가 바뀌면 의자를 같이 짚어 보자. 난 여기 있을게.”':'쇠 난간 밑에서 뚜껑이 불쑥 들렸다 내려간다.';
  }
  if(q.phase==='pick'){
    if(at(q,rack,0))return '도윤 “역 도면이 있어. 아침에 저 표랑 같이 보자.”';
    if(at(q,drain))return '리안 “저 분필로 밤사이 물이 얼마나 올랐는지 재자.”';
  }
}
function finish(q){
  const plan=q.item==='plan';
  q.phase='done';
  q.line=plan?'도윤이 빈 시각 칸을 가리켰다. “여기서 타라는 뜻이 맞는지부터 보자.”':
    '리안이 분필을 내려놨다. “이 선까지 오기 전엔 네 말도 들어 볼게.”';
  return {done:true,result:{fact:plan?'blankTicket':'chalkLine',
    memory:'의자까지 울린 건 빗물받이 뚜껑이었다. 도윤이 손을 놓고 같이 고쳤다. '+
      (plan?'시각 없는 표를 도면 위에 폈다.':'도윤과 리안이 기둥에 물선을 그었다.'),
    morning:plan?'도윤이 도면 위의 표를 건넸다. “어제 비어 있던 시각, 안내소에 가면 알 수 있겠지?”':
    '밤새 물이 분필 자국을 조금 넘었다. 도윤 “리안아, 더 차기 전에 확인할게.”'}};
}
function act(q,i){
  if(!buttons(q)[i])return;
  q.warn='';
  const stop=warn=>{q.warn=warn;return {done:false};};
  const say=line=>{q.line=line;return {done:false};};
  const change=(phase,line)=>{q.phase=phase;return say(line);};
  if(q.phase==='scoop'){
    if(i!==3)return change('spill','얼음이 물에 떨어져 철망에 다시 걸렸다. 통은 왼쪽이다.');
    q.x=tray;q.seen=0;
    return change('test','얼음을 통에 내리자 두 방에서 물이 빠졌다. 리안 “이번엔 떨어지는 쪽만 얼릴게.”');
  }
  if(q.phase==='fit'){
    if(i===4&&q.shift===1)return change('pick','도윤이 손을 놓았다. 리안이 얼음을 떼자 물만 흘렀다. “같이 와 줘서 고마워. 아침엔 나도 같이 확인할게.”');
    if(i>=4){
      q.shift=0;
      return change('both','덜컹! 끝이 턱 밖으로 들렸다. 도윤이 뚜껑을 눌렀다. “여기 밑으로 밀어 봐.”');
    }
    const n=q.shift+(i===1?1:-1);
    if(Math.abs(n)>1)return stop(n>0?'더 밀면 도윤 손에 닿아. 지금 내려놓자.':'왼쪽은 틈이 더 벌어져.');
    q.shift=n;
    return say(n===1?'턱 밑으로 들어갔다. 도윤 “내가 누르고 있어. 이제 내려놔.”':n<0?'틈이 더 벌어졌다.':'아직 턱 밑이 비었다.');
  }
  if(i<4){
    const x=q.x+(i===1?1:i===3?-1:0),y=q.y+(i===2?1:i===0?-1:0);
    if(['catch','lift'].includes(q.phase)&&(x>3||y<1))return stop('민서 “잠깐, 긴 의자 쪽으로 와 줘!”');
    if(x<0||x>11)return stop('벽이다. '+task(q)[1]);
    if(y<0||y>1)return stop(q.y?'아랫길이다. ↑는 계단에서만 쓸 수 있다.':'마른 윗길이다. ↓는 계단에서만 쓸 수 있다.');
    if(y!==q.y&&!stairs(x))return stop('난간 사이 계단에서 ↑↓로 건널 수 있다.');
    if(blocked(q,x,y))return stop('막힌 철망에서 물이 넘친다. 계단 ↑로 올라가 왼쪽 대합실로 가자.');
    const oldHall=hall(q);q.x=x;q.y=y;
    const note=arrival(q,oldHall);
    if(note)q.line=note;
    return {done:false};
  }
  switch(q.phase){
    case 'catch':
      if(!at(q,seat))return stop('민서 “노란 이어폰 달린 거! 긴 의자 위야.”');
      return change('lift','민서가 재생기를 품었다. 도윤 “아래가 닫혔어도 다른 데서 기차가 오는 거면? 여기서 기다려야지.”');
    case 'lift':
      if(!at(q,foot))return stop('의자 오른쪽 다리가 쇠 난간 받침에 닿아 있다.');
      if(i===4)return say('도윤 “잡고 있어도 떨려. 내가 놓으면 더 심해지잖아.”');
      return change('isolate','난간 받침에서 다리를 떼자 의자가 조용해졌다. 도윤 “너도 여기 손 대 봐.”');
    case 'isolate':
      if(i===5)return change('lift','쇠 받침에 닿자 다시 덜컹거렸다.');
      return change('test','난간은 여전히 떨렸다. 의자를 내리자 같이 울린다. 리안 “저쪽 바닥도 젖었어. 물이 더 차기 전에 확인하자.”');
    case 'test':{
      const pin=at(q,leak,0)?2:at(q,drain)?1:0;
      if(!pin)return stop(hall(q)?'난간은 오른쪽 북쪽 연결동으로 이어진다.':'물길은 윗길에 새는 틈 하나, 아랫길에 물 빠지는 홈 하나다.');
      if(i===4){
        q.seen|=pin;
        return say(pin===2?'옆으로 튀는 물줄기가 비뚤어진 뚜껑을 때린다. 뚜껑 끝이 난간에 닿는다.':
          '화살표는 대합실 철망을 가리킨다. 작은 잎이 이쪽으로 쓸려 나간다.');
      }
      if(!(q.seen&pin))return stop('리안 “여기 얼려도 돼? E로 물이 어디로 가는지 봐 줘.”');
      if(pin===1){
        q.wet=true;
        return change('spill','빠져나가던 물이 얼어 대합실 철망에 걸렸다! 도윤 “물이 넘어와! 계단 올라와. 윗길은 말랐어.”');
      }
      return change('check','리안이 새는 틈만 얼렸다. 뚜껑이 멎었다. “도윤이한테 가 봐. 나는 여기에 있을게.”');
    }
    case 'spill':
      if(i===4)return say(hall(q)?'철망에 얼음이 걸렸다. 왼쪽 통은 비었다.':'물살이 얼음을 대합실 철망까지 밀었다. 윗길로 돌아가자.');
      if(!at(q,screen,0))return stop('얼음은 대합실 철망에 있다. '+task(q)[1]);
      return change('scoop','얼음을 들어 올렸다. 물이 빠지기 시작한다. 왼쪽 통에 내려놓자.');
    case 'check':
      if(!at(q,foot))return stop('대합실 의자 다리로 돌아가자. '+task(q)[1]);
      return change('both','도윤이 손을 폈다. “놔도 안 울려. 오늘 밤 이건 기차가 아니네. 리안이 혼자 버티잖아. 같이 가자.”');
    case 'both':
      if(!at(q,lip)){
        if(at(q,leak))return stop('도윤 “이 끝은 내가 누르고 있어. 왼쪽이 들렸어.”');
        return stop('연결동 뚜껑의 들린 끝을 보자. '+task(q)[1]);
      }
      if(i===4)return say('빗물이 닿을 때마다 들린 쪽이다. 반대쪽의 노란 턱이 비어 있다.');
      return change('fit','내가 뚜껑을 띄웠다. 도윤이 오른쪽을 붙들었다. “끝이 여기 턱 밑에 들어가야 해.”');
    case 'pick':
      if(at(q,rack,0)){q.item='plan';return change('carry','벽에서 말린 도면을 꺼냈다. 의자에 펴고 오늘 받은 표를 같이 놓자.');}
      if(at(q,drain)){q.item='chalk';return change('carry','분필을 챙겼다. 대합실 의자 옆 기둥에 지금 물높이를 남기자.');}
      return stop('도면은 윗길 오른쪽 끝, 분필은 아랫길 계단 옆에 있다.');
    case 'carry':
      if(i===5){
        if(q.item==='plan'?!at(q,rack,0):!at(q,drain))return stop('원래 자리에 가져가면 바꿀 수 있어. '+(q.item==='plan'?'연결동 윗길 오른쪽 끝이야.':'연결동 아랫길 계단 옆이야.'));
        q.item='';
        return change('pick','도로 놓았다. 도윤과 리안이 서로 눈치를 본다.');
      }
      if(!at(q,q.item==='plan'?seat:post))return stop(task(q)[1]);
      return finish(q);
  }
}

// 두 화면은 같은 높이의 난간과 수로를 이어 그린다. 화살표는 물이 나가는 방향이다.
const bg='#0f1e30',dark='#182b40',slate='#385068',cream='#fff1d4',ice='#a0f7fa',aqua='#56c9ee',
  gold='#ffcd66',mint='#73e6be',skin='#ffd3a6',coral='#ff8066';
const rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>';
const line=(x,y,a,b,c,w=3)=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>';
const path=(d,c,w=0)=>'<path d="'+d+'" '+(w?'fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"':'fill="'+c+'"')+'/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const label=(x,y,t,c=cream,n=16)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle" font-weight="700" font-size="'+n+'">'+t+'</text>';
const group=(x,y,s,k=1,d=1)=>'<g transform="translate('+x+' '+y+') scale('+k*d+' '+k+')">'+s+'</g>';
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const px=i=>35+70*(i%6);
const nearY=242,farY=105;
const palette=[gold,'#70a8f3','#ec7765','#5acba5'];
function kid(i,face=1,hand=true){
  const hair=['#253044','#272439','#663531','#1e3640'][i],coat=palette[i];
  let s=rect(-11,-18,8,18,bg,3)+rect(3,-18,8,18,bg,3)+
    path('M-11 -35Q0 -40 11 -35L14 -13Q0 -9 -14 -13Z',coat)+line(2,-33,2,-14,cream,1.5)+
    line(-10,-31,-16,-20,coat,8)+dot(-16,-19,4,skin);
  if(hand)s+=line(10,-30,15,-20,coat,8)+dot(15,-19,4,skin);
  s+=dot(0,-46,16,hair)+(i===3?dot(-14,-51,8,hair):'')+dot(1,-43,13,skin)+
    path(i===2?'M-14 -42Q-17 -62 -1 -62Q15 -62 16 -45Q4 -47 1 -53Q-4 -44 -14 -42':
      'M-15 -43Q-19 -62 -1 -62Q16 -63 16 -44L5 -51L0 -47L-1 -51L-10 -47L-12 -38Z',hair)+
    dot(-3,-43,1.7,bg)+dot(9,-43,1.7,bg)+line(1,-37,6,-37,'#a55d4b',1.2)+
    line(-10,-32,10,-32,i===1?'#adcaff':i===2?'#ffb49f':i===3?'#ffe08a':'#f6ab46',5);
  if(i===0)s+=path('M-12 -47H1V-42Q-5 -38 -9 -42L-9 -47M1 -45H4V-47H14L13 -41Q8 -38 4 -42V-45',bg,1.6);
  return group(0,0,s,1,face);
}
const arm=(i,x,y,a,b)=>line(x,y,a,b,palette[i],10)+dot(a,b,5,skin);
const shake=(x,y)=>group(x,y,path('M-20 -11L-25 -4L-20 3L-25 10M20 -11L25 -4L20 3L25 10',gold,3));
const frozenBlock=(x,y,k=1)=>group(x,y,path('M-21 -2L-15 -15L3 -18L19 -10L21 8L8 15L-15 12Z',aqua)+
  path('M-21 -2L-2 0L19 -10L1 -18L-15 -15Z',ice)+path('M-12 -9L-4 -12M4 9L14 -1',cream,3),k);
const chevrons=(x,y,n,color,step=26,d=1)=>many(n,i=>group(x+step*i*d,y,path('M-4 -6L3 0L-4 6',color,3),1,d));
const chart=()=>path('M-16 -12L-5 -16L5 -12L16 -16V10L5 15L-5 11L-16 15Z',cream)+
  path('M-12 8L-7 -4L1 2L10 -7','#497d9e',2.7)+line(-5,-12,-5,10,'#b38e70',1)+line(5,-9,5,12,'#b38e70',1);
const chalk=()=>line(-8,4,8,-4,'#7bb3ca',10)+line(-8,2,8,-6,cream,8);
const recorder=()=>rect(-12,-12,24,23,slate,4)+rect(-8,-8,16,9,mint,2)+dot(-4,6,2,cream)+
  dot(4,6,2,cream)+path('M9 -10Q26 -14 19 9T27 15',gold,2.5)+dot(27,15,3,gold);
function structure(q){
  const left=hall(q);
  let s=rect(0,0,420,286,bg)+rect(0,32,420,74,left?'#304962':'#284961')+
    rect(0,133,420,119,left?'#3c5366':'#335369');
  for(let i=0;i<6;i++){
    const x=px(i);
    s+=rect(x-30,39,60,57,dark,6)+rect(x-30,142,60,58,dark,5)+
      line(x-22,49,x-7,49,left?'#8ba2b2':'#6a98a9',2);
    if(!left)s+=line(x+14,52,x+4,78,'#3d617e',2)+line(x+20,66,x+12,85,'#3d617e',2);
  }
  s+=rect(0,105,420,28,'#1c3748')+rect(0,238,420,46,dark)+
    line(0,105,420,105,mint,4)+line(0,239,420,239,'#d39d5e',3)+
    rect(148,103,54,137,'#233649',4)+many(8,i=>rect(153,109+i*16,44,6,i%2?'#739695':'#9ec0b1',1))+
    line(148,108,148,232,'#6eb392',3)+line(202,108,202,232,'#6eb392',3);
  s+=line(0,175,420,175,'#799bad',9)+line(0,172,420,172,'#bbd2d8',3);
  for(let i=0;i<6;i++)s+=dot(px(i),173,4,slate)+dot(px(i),239,3,cream)+dot(px(i),105,3,cream);
  if(rattling(q))s+=shake(left?300:102,173);
  if(left)s+=label(90,22,'위층 대합실',cream,18)+label(330,22,'연결동 →',mint);
  else s+=label(90,22,'← 대합실',mint)+label(310,22,'북쪽 연결동',cream,18);
  if(spill(q)){
    const full=q.phase==='spill',l=left?210:0,w=left?210:140;
    s+=rect(l,full?210:226,w,full?41:25,'#247ca6')+
      many(left?7:4,i=>path('M'+(l+6+i*30)+' '+(full?215:230)+'q7 -5 13 0t13 0',aqua,3))+
      many(4,i=>rect(l+i*29+7,237+i%2*5,16,2,ice,1));
    if(!left)s+=chevrons(126,118,4,mint,28,-1)+label(68,269,'넘친 물',ice);
    else s+=label(307,271,'철망에서 넘친 물',ice);
  }
  return s;
}
function waiting(q){
  const up=q.phase==='isolate',walk=withDoyun(q),end=q.phase==='done';
  let s=group(49,68,dot(0,0,25,'#7396aa')+dot(0,0,21,cream)+line(0,0,0,-14,bg,3)+line(0,0,-12,5,bg,3)+dot(0,0,3,coral))+
    rect(296,73,38,25,'#c49148',2)+rect(300,76,30,16,'#735434',1)+line(296,74,334,74,gold,4)+
    rect(367,181,36,27,slate,3)+many(4,i=>line(371+i*9,184,371+i*9,206,'#c0d1d4',3))+
    line(406,197,420,197,aqua,8)+rect(224,225,40,11,'#3c8eae',3)+line(224,224,264,224,aqua,3)+
    rect(228,132,35,107,'#6c7881',4)+many(7,i=>line(244,150+11*i,257,150+11*i,cream,2));
  if(q.wet)s+=line(227,208,263,208,aqua,3);
  s+=rect(228,224,35,12,'#25799b',3)+line(226,224,263,224,ice,2);
  if(end&&q.item==='chalk')s+=line(226,220,264,220,cream,5);
  if(q.phase==='spill')s+=frozenBlock(388,194,.95)+path('M404 198Q408 215 380 222',aqua,6)+
    path('M385 172V141M379 147L385 140L391 147',mint,3);
  if(q.phase==='scoop')s+=frozenBlock(358,54,.92)+chevrons(334,75,2,mint,25,-1);
  if(q.wet&&!spill(q))s+=frozenBlock(300,81,.68);
  if(!end){
    s+=group(31,215,kid(3),.95);
    if(q.phase!=='catch')s+=group(36,190,recorder(),.85);
    if(!walk)s+=group(191,198,kid(1,-1,false),.96)+arm(1,180,171,160,up?157:181);
    if(fixed(q))s+=group(342,202,kid(2,-1),.94);
  }
  const bench=rect(50,153,113,33,'#b17549',4)+many(4,i=>line(57,157+i*8,157,157+i*8,'#e7b578',4))+
    rect(44,182,126,11,'#efb66c',3)+rect(49,193,9,21,slate,2)+rect(155,193,9,21,slate,2);
  s+=rect(143,212,36,8,'#93adb3',2)+line(177,175,177,215,'#92aebe',5)+
    '<g transform="rotate('+(up?-11:0)+' 54 214)">'+bench+'</g>';
  if(up)s+=path('M153 208L153 194M146 199L153 191L160 199',mint,3);
  if(shaking(q))s+=shake(160,206);
  if(q.phase==='catch')s+=group(103,168,recorder())+chevrons(132,164,1,gold);
  if(q.phase==='done')return s;
  s+=label(315,127,'통',spill(q)?gold:'#a6bdcb',15)+label(385,127,'철망',spill(q)?ice:'#a6bdcb',15)+label(91,271,'긴 의자',gold)+
    label(174,271,'계단',mint,15);
  if(!spill(q))s+=label(246,271,'기둥',cream,15)+label(350,270,'연결동 →',mint,15);
  return s;
}
function gutter(q){
  const broken=!fixed(q),dry=frozen(q);
  let s=rect(214,35,133,21,'#9bb7c1',4)+line(216,44,344,44,'#297499',10)+
    chevrons(228,44,3,ice,25)+line(314,54,314,69,slate,17);
  if(dry)s+=frozenBlock(314,68,.83);
  else s+=path('M314 57Q319 98 305 126L297 157',aqua,7)+
    path('M317 72Q322 93 314 113',ice,2)+path('M304 137L298 149L294 138',ice,3);
  s+=rect(151,185,191,27,slate,4)+line(158,198,330,198,'#277995',17)+
    chevrons(317,198,6,ice,27,-1)+path('M156 197L17 197',aqua,6)+chevrons(126,196,4,ice,31,-1)+
    rect(152,183,43,29,slate,3)+many(5,i=>line(157+i*8,187,157+i*8,208,'#c0d1d4',3));
  s+=path(broken?'M233 149L313 172L313 182L232 159Z':'M229 168H327V181H229Z','#efb76d')+
    rect(314,159,19,11,'#ffda72',2)+dot(308,174,4,dark);
  if(broken&&!dry)s+=shake(240,154)+path('M283 151L276 142M295 146L296 136M303 155L312 147',ice,3);
  if(spill(q))s+=path('M166 207L132 226L46 226',aqua,6);
  const down=spill(q)||q.phase==='test'&&at(q,drain);
  if(down){
    s+=group(129,200,kid(2,1,false),.9)+arm(2,139,171,161,185);
    if(spill(q))s+=path('M164 183L158 169M169 180L173 168',ice,3);
  }else if(fixed(q))s+=group(40,94,kid(2),.86);
  else{
    s+=group(368,91,kid(2,-1,!dry),.9);
    if(dry)s+=arm(2,357,64,332,70);
  }
  if(q.phase==='test'&&(q.seen&1))s+=group(75,195,path('M-12 -5Q7 -12 13 3Q-5 11 -12 -5',mint)+line(-12,-4,11,3,'#1a6450',2));
  if(q.phase==='test'&&(q.seen&2))s+=path('M267 140L276 149M277 133L282 145M295 157L307 161',gold,3);
  if(fixed(q))s+=many(5,i=>line(262+i*9,171,262+i*9,178,'#865945',3))+line(299,155,290,170,aqua,4);
  if(q.phase==='both')s+=group(356,203,kid(1,-1,false),.92)+arm(1,346,176,319,168);
  if(q.phase==='pick'||q.phase==='carry'){
    if(q.item!=='plan')s+=group(381,81,chart());
    if(q.item!=='chalk')s+=group(180,178,chalk());
    s+=label(375,126,'도면',cream)+label(173,272,'분필',cream);
  }else s+=label(174,271,'배수 홈',aqua,15)+label(363,126,'새는 틈',ice,15);
  s+=label(278,271,'뚜껑',gold);
  if(!spill(q))s+=label(91,126,'← 대합실',mint,15);
  if(!spill(q))s+=label(81,271,'← 대합실',mint,15);
  return s;
}

function walkers(q){
  const marker=px(q.x),y=q.y?nearY:farY;
  const offset=at(q,leak,0)?-32:at(q,rack,0)?18:q.wet&&at(q,tray,0)?24:0,x=marker+offset;
  const f=offset<0?1:q.x%6>=3?-1:1;
  const item=q.phase==='carry',alone=!withDoyun(q)||!hall(q)&&q.phase==='both';
  const hand=q.phase==='isolate'||q.phase==='scoop'||item;
  const fwd=q.phase==='isolate'||q.phase==='scoop'?-1:f;
  let s='';
  if(!alone){
    const p=x+(x>210?-44:44),j=p>x?-1:1;
    s+=group(p,y-7,kid(1,j),.87);
  }
  s+=rect(marker-20,y-2,40,6,mint,3)+group(x,y,kid(0,fwd,!hand));
  if(q.phase==='isolate')s+=arm(0,x-11,y-31,150,182)+dot(150,182,4,mint);
  if(q.phase==='scoop')s+=arm(0,x-11,y-31,360,68);
  if(item)s+=arm(0,x+11*fwd,y-32,x+21*fwd,y-22)+group(x+22*fwd,y-24,q.item==='plan'?chart():chalk(),.8);
  return s;
}
function detail(q){
  const x=114+q.shift*24;
  let s=rect(0,0,420,286,dark)+label(210,26,'북쪽 연결동  /  뚜껑 옆면',cream,17)+
    rect(19,42,382,199,bg,12)+group(69,180,kid(0,1,false),1.38)+group(349,180,kid(1,-1,false),1.38)+
    label(68,70,'겨울',gold)+label(347,70,'도윤',ice)+
    rect(49,199,320,25,'#507388',4)+rect(119,193,187,22,'#276385',5)+
    rect(300,145,25,64,'#d09b58',3)+rect(279,139,59,14,gold,4)+
    rect(x,165,159,17,'#d18557',4)+rect(x,164,159,6,'#f8d69c',3)+
    dot(x+145,174,4,slate)+dot(x+13,174,4,slate)+
    arm(0,83,138,x+4,159)+arm(1,333,139,309,138)+
    path('M'+(x+18)+' 190v-6M'+(x+139)+' 190v-6',mint,3)+label(273,111,'노란 턱',gold,16)+
    path('M278 118L289 132',gold,2.5);
  s+=q.shift===1?label(210,263,'턱 밑에 들어갔다',mint,18):
    label(210,263,'뚜껑 끝   →   비어 있는 틈',cream,17)+chevrons(260,144,1,mint);
  return s;
}
function closing(q){
  const plan=q.item==='plan';
  return rect(0,0,420,286,bg)+rect(0,41,420,206,slate)+label(210,26,'위층 대합실  /  네 사람의 자리',cream,17)+
    rect(36,93,348,85,'#815947',8)+many(6,i=>rect(45,100+i*12,330,8,'#ac7952',3))+
    rect(28,180,364,22,'#c78850',3)+rect(0,218,420,67,dark)+
    group(75,175,kid(3,1),1.52)+group(159,175,kid(1,1,false),1.52)+
    group(247,175,kid(2,-1,false),1.52)+group(338,175,kid(0,-1),1.52)+
    group(77,150,recorder(),1.2)+arm(1,171,133,191,169)+arm(2,234,133,219,171)+
    (plan?group(204,186,chart(),2)+rect(189,169,47,23,gold,2)+line(197,177,226,177,dark,2)+line(197,184,213,184,dark,2):
      rect(188,140,38,96,'#6b818e',3)+many(7,i=>line(211,151+i*12,221,151+i*12,cream,2))+
      line(185,178,230,178,cream,5)+group(222,173,chalk(),.7))+
    label(210,259,plan?'열차 시각이 비어 있는 표':'기둥에 그은 흰 물선',cream,17);
}
function scene(q){
  const frame=q.phase==='fit'?detail(q):q.phase==='done'?closing(q):
    structure(q)+(hall(q)?waiting(q):gutter(q))+walkers(q);
  const where=(hall(q)?'대합실':'북쪽 연결동')+' '+(q.y?'아랫길':'윗길')+' 왼쪽부터 '+(q.x%6+1)+'번째. ';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 286" role="img" aria-label="'+where+task(q)[0]+'">'+frame+'</svg>';
}
function view(q){
  const [goal,hint]=task(q);
  return {scene:scene(q),line:q.warn||q.line,goal,hint,buttons:buttons(q)};
}
export const eighthNight={day:8,title:'의자 밑으로 온 열차',place:'선착장 지하역',offer:'덜컹이는 긴 의자 살피기',
  start,act,view,closing:q=>({scene:scene(q),line:q.line})};
