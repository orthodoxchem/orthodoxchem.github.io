// 3일 밤. 광장 양쪽에서 마주 보니 동문과 서문의 좌우가 서로 뒤집힌다.
// 좌표는 겨울 기준이다. 위쪽 리안의 화면에만 x 반전을 적용한다.
const lane=[
  [0,1],[0,2],[1,2],[2,2],[2,1],[3,1],[3,0],[4,0],[5,0],[5,1],
  [6,1],[6,2],[7,2],[8,2],[8,1],[8,0],[9,0],[10,0],[10,1]
];
const dirs=['위','오른쪽','아래','왼쪽'],vector=[[0,-1],[1,0],[0,1],[-1,0]];
const mirror=[0,3,2,1],arrow=['↑','→','↓','←'];
const eyelets=[1,2,1,0,1,1,2,1,0,2,1];
const gap=q=>q.side===-1?0:10;
const gate=q=>q.side===-1?'서문 △':'동문 ○';
const clamp=(x,n)=>Math.max(0,Math.min(n,x));
const move=([x,y],i)=>[x+vector[i][0],y+vector[i][1]];
const same=([x,y],[a,b])=>x===a&&y===b;
const direction=([x,y],[a,b])=>x===a?(b<y?0:2):a<x?3:1;
const index=p=>lane.findIndex(v=>same(v,p));
const lit=q=>q.h===eyelets[q.x]&&Math.abs(q.x-q.r[0])<=2;
const pole=q=>q.side===-1?1:9;
const height=y=>['위','가운데','아래'][y];
function start(run={}){
  return {v:1,phase:'apron',side:0,x:5,h:1,r:[5,1],point:-1,
    line:(run.pick===1?'민서가 또 내 소매를 잡았다. ':'깃대 앞에서 투명한 막이 내려왔다. ')+
      '방풍막 너머 리안이 입을 벙긋댄다. 빗소리만 들린다. 도윤은 종이를 붙든 채다.'};
}
function result(q){
  return q.side<0?{fact:'westApron',memory:'서문 앞치마를 깃발 삼아 리안을 안내하고 방풍막을 묶어 도윤 곁으로 돌아갔다.',
    morning:'서문 쪽 매듭이 밤새 버텼다. 민서가 도윤의 젖은 장갑부터 벗기려 했다.'}:
    {fact:'eastApron',memory:'동문 앞치마를 흔들어 리안에게 길을 알리고 방풍막을 묶어 다시 네 명이 모였다.',
    morning:'동문을 살피고 돌아온 리안이 도윤에게 마른 수건을 내밀었다. 도윤이 장갑 낀 손을 폈다.'};
}
const lever=q=>q.side===-1?2:0;
const rail=q=>q.side===-1?[2,2,0,0,1,1]:[0,1,1,2,2,1];
const span=q=>Math.abs(q.x-gap(q));
function request(q){
  const n=span(q),track=rail(q);
  if(n===5)return 4;
  return q.h===track[n+1]?q.side===-1?1:3:q.h>track[n+1]?0:2;
}
function goal(q){
  switch(q.phase){
    case 'apron':return '앞치마로 리안을 불러 방풍막을 함께 열자.';
    case 'link':return '리안 가까이에서 맑은 창에 맞춰 앞치마 흔들기';
    case 'guide':return '화살표로 깃발을 기울여 리안을 '+gate(q)+' 손잡이로 안내하기';
    case 'catch':return '리안이 가리키는 '+gate(q)+' 쪽 잠금 고리 맞잡기';
    case 'draw':return q.x===5?'앞치마 끈으로 열린 방풍막 고정하기':'리안의 팔을 보고 방풍막 손잡이를 깃대까지 당기기';
    default:return '광장에 네 사람이 다시 모였다.';
  }
}
function hint(q){
  const step=(a,b)=>a===b?'':(a<b?'오른쪽으로 ':'왼쪽으로 ')+Math.abs(b-a)+'칸';
  switch(q.phase){
    case 'apron':return q.x===1||q.x===9?'E로 앞치마를 집자. 그쪽 문으로 리안을 부를 거야.':'왼쪽 세모나 오른쪽 동그라미 아래 앞치마로 가자. 한쪽까지 '+step(q.x,q.x<=5?1:9)+'.';
    case 'link':
      if(Math.abs(q.x-q.r[0])>2)return '세로 기둥이 가린다. 리안 앞까지 '+step(q.x,q.r[0])+'.';
      if(!lit(q))return '이 창에서는 '+height(eyelets[q.x])+' 틈만 보인다. '+(eyelets[q.x]<q.h?'위로 ':'아래로 ')+Math.abs(q.h-eyelets[q.x])+'칸 옮기자.';
      return '리안이 손을 들었다. E로 앞치마를 흔들자.';
    case 'guide':{
      const d=direction(q.r,lane[index(q.r)+q.side]);
      return '리안 앞에 길이 있다. 리안 쪽은 '+arrow[mirror[d]]+', 겨울 쪽은 '+arrow[d]+'. 겨울 쪽 방향을 가리키고 E로 알리자.';
    }
    case 'catch':return q.x!==gap(q)?'같은 모양을 찾자. '+step(q.x,gap(q))+'.':
      q.h!==lever(q)?'리안이 짚은 고리는 '+height(lever(q))+'에 있다.': '두 손이 만나는 자리에서 E를 누르자.';
    case 'draw':{
      const i=request(q);
      if(i===4)return '깃대 앞에서 E로 끈을 묶자.';
      return '위아래는 그대로, 좌우는 반대로. 리안이 '+arrow[mirror[i]]+' 쪽을 가리키니 '+arrow[i]+' 방향으로 한 칸 옮기자.';
    }
    default:return result(q).memory;
  }
}
function buttons(q){
  switch(q.phase){
    case 'apron':return [null,'→',null,'←',q.x===1?'서문 앞치마':q.x===9?'동문 앞치마':'앞치마 집기',null];
    case 'link':return ['올리기','→','내리기','←','깃발 흔들기',null];
    case 'guide':return ['↑','→','↓','←','방향 알리기','위치 바꾸기'];
    case 'catch':return ['위 고리','→','아래 고리','←','맞잡기',null];
    case 'draw':return q.x===5?[null,null,null,null,'끈 묶기',null]:['들기','→','낮추기','←',null,null];
    default:return Array(6).fill(null);
  }
}
function act(q,i){
  if(q.phase==='done')return {done:true,result:result(q)};
  const stay={done:false};
  if(!Number.isInteger(i)||!buttons(q)[i])return stay;
  delete q.warn;
  const warn=t=>{q.warn=t;return stay;};
  const show=t=>{q.line=t;return stay;};
  if(q.phase==='draw'){
    if(i!==request(q))return warn('손잡이가 홈에 걸렸다. 위아래는 그대로, 좌우는 거꾸로 당겨 보자.');
    if(i===4){
      q.phase='done';
      q.line='민서가 내 소매를 놓았다. 도윤 “잠깐, 종이가 장갑에 붙었어.”';
      return {done:true,result:result(q)};
    }
    [q.x,q.h]=move([q.x,q.h],i);
    if(q.x===5)return show('깃대 앞까지 열렸다. 민서가 오른손으로 앞치마 끈을 내밀었다.');
    return show(i%2?'막이 한 폭 걷혔다. 리안이 다음 홈을 살핀다.':'걸쇠가 홈에서 빠졌다. 리안이 다음 방향을 짚는다.');
  }
  if(q.phase==='guide'){
    if(i<4){
      q.point=i;
      return show('내 깃발은 '+arrow[i]+', 리안 눈에는 '+arrow[mirror[i]]+'. 진열대 사이 빈 길을 가리키고 E로 신호를 보내자.');
    }
    if(i===5){q.phase='link';q.point=-1;return show('깃발을 내렸다. 아랫줄에서 창을 바꿀 수 있다.');}
    if(q.point<0)return warn('먼저 방향을 골라 봐. 내 쪽 깃발이 위쪽에서는 어떻게 보일까?');
    const next=move(q.r,q.point);
    if(index(next)<0)return warn('리안이 발을 멈췄다. 앞에 물에 잠긴 진열대가 있다.');
    if((next[0]-5)*q.side<0)return warn('저 문에는 같은 모양의 끈이 없다. '+gate(q)+' 쪽으로 다시 알려 주자.');
    q.r=next;
    if(same(q.r,[gap(q),1])){
      q.phase='catch';q.point=-1;
      return show('리안이 창을 짚었다. 손잡이는 양쪽에서 같은 고리를 잡아야 열린다.');
    }
    if(!lit(q)){
      q.phase='link';q.point=-1;
      return show('기둥 뒤로 깃발이 가려졌다. 리안이 돌아보며 기다린다. 옆 창에서 다시 보이자.');
    }
    const step=(index(q.r)-9)*q.side;
    if(step===1)return show('리안이 진열대를 돌아섰다. 민서 “도윤은 왜 안 따라와?”');
    if(step===3)return show('도윤이 깃대 옆에서 장갑을 들어 보인다. 젖은 종이가 손바닥에 붙었다.');
    if(step===5)return show('민서 “겨울아, 걔네 쪽까지 내가 끈 잡아 줄게.”');
    if(step===7)return show('리안이 손잡이 쪽을 가리켰다. 이제 모퉁이만 돌면 된다.');
    return show('리안이 고개를 끄덕인다. 같은 방향이면 E만 한 번 더 누르자.');
  }
  if(i<4){
    const [x,h]=move([q.x,q.h],i);
    if(x!==clamp(x,10)||h!==clamp(h,2))return warn('여기가 끝이다. 다른 방향을 보자.');
    q.x=x;q.h=h;
    if(q.phase==='link')return show(lit(q)?'보인다! 리안이 손을 들었다.':Math.abs(q.x-q.r[0])>2?
      '옆 기둥이 가린다. 리안이 있는 창과 두 칸 안으로 가까워지자.':'김이 서리지 않은 창 틈으로 깃발을 옮기자.');
    if(q.phase==='catch')return show(q.x===gap(q)&&q.h===lever(q)?'방풍막 너머로 두 손이 한자리에 닿았다.':'같은 모양의 문에서 손의 높이도 맞추자.');
    return show(q.x===1||q.x===9?'운반교 아래서 본 것과 같은 앞치마다. 끈이 건너편 문과 같은 모양이다.':
      '민서 “나한테서 멀리 가지 마. 저 앞치마가 큰 깃발처럼 보여.”');
  }
  if(q.phase==='apron'){
    if(q.x!==1&&q.x!==9)return warn('앞치마 두 벌이 보인다. 왼쪽 세모와 오른쪽 동그라미 중 한 곳으로 가자.');
    q.side=q.x===1?-1:1;q.phase='link';
    return show(gate(q)+' 앞치마를 펼쳤다. 민서 “창에 김이 서렸어. 저 맑은 데서 흔들어 봐.”');
  }
  if(q.phase==='link'){
    if(!lit(q))return warn(hint(q));
    q.phase='guide';q.point=-1;
    return show(index(q.r)!==9?'다시 눈이 마주쳤다. 리안이 손으로 '+(q.side<0?'세모':'동그라미')+'를 그렸다.':'리안이 손을 들었다! 민서 “마주 보니까 좌우가 반대야. 문에 그려진 모양을 봐.”');
  }
  if(q.phase==='catch'){
    if(q.x!==gap(q)||q.h!==lever(q))return warn(hint(q));
    q.phase='draw';
    return show('철컥. 리안이 걸쇠를 젖혔다. 이번엔 리안만 홈이 보인다. 팔이 가리키는 쪽으로 당기자.');
  }
  return stay;
}
// 창 위쪽은 리안이 보는 시장 약도, 아래는 겨울의 방풍막. 같은 색과 모양은 같은 문이다.
const blue='#87cbff',gold='#ffce7b',white='#fff2d4',aqua='#80f2d1',red='#ff897d',ink='#102535';
const cDoor=x=>x<5?gold:blue;
const choice=q=>q.side<0?gold:blue;
const world=x=>40+x*34,far=x=>world(10-x);
const top=y=>46+32*y,low=y=>182+27*y;
const rect=(x,y,w,h,fill,r=4,edge='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" rx="'+r+'" stroke="'+edge+'"/>';
const seg=(x,y,a,b,c,w=2)=>'<path d="M'+x+' '+y+' L'+a+' '+b+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>';
const txt=(x,y,t,c=white,n=14)=>'<text x="'+x+'" y="'+y+'" font-size="'+n+'" font-weight="700" text-anchor="middle" fill="'+c+'">'+t+'</text>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
function person(x,y,c,hair,coat=true){
  return (coat?rect(x-10,y,20,13,c,5,ink):'')+dot(x,y-4,10,hair)+dot(x,y-2,7.3,white)+
    seg(x-5,y-8,x+5,y-8,hair,3)+dot(x-2.7,y-2,1,ink)+dot(x+2.7,y-2,1,ink);
}
function apron(x,y,c){
  return '<path d="M'+(x-5)+' '+(y-8)+'h10l2 7 4 11h-22l4-11Z" fill="'+c+'" stroke="'+ink+'"/>'+
    seg(x-4,y-7,x,y-13,c,2)+seg(x+4,y-7,x,y-13,c,2)+rect(x-5,y+1,10,4,ink,1);
}
function door(x,y,k,hot){
  const c=cDoor(k);
  return rect(x-14,y-13,28,26,hot?c:ink,6,c)+txt(x,y+6,k<5?'△':'○',hot?ink:c,18);
}
function mapView(q){
  const [rx,ry]=q.r;
  let s='';
  for(let i=0;i<11;i++)for(let j=0;j<3;j++){
    const x=far(i),y=top(j);
    if(index([i,j])>=0){
      s+=rect(x-16,y-15,32,30,'#365264',3,'#587a85');
      if(!j||j===2)s+=seg(x-9,y+11,x+9,y+11,'#6f99a4',1);
    }else{
      s+=rect(x-16,y-15,32,30,'#122e43',3)+rect(x-11,y-10,22,15,'#294759',2)+
        seg(x-8,y-5,x+8,y-5,'#487080',2)+seg(x-6,y+7,x+12,y+7,'#2483ab')+seg(x-13,y+11,x+3,y+11,'#50bbdc',1);
    }
  }
  for(const i of [0,10])s+=door(far(i),top(1),i,q.side&&gap(q)===i);
  s+=person(far(5),top(2),blue,'#382b31')+seg(far(5)+12,top(2)-12,far(5)+12,top(2)+13,white)+
    rect(far(5)+11,top(2)-12,16,9,'#e9715c',1)+rect(far(5)+7,top(2)+1,9,11,white,1)+dot(far(5)+7,top(2)+5,4,ink);
  const x=far(rx),y=top(ry);
  s+=dot(x,y,15,red)+person(x,y,red,'#963d36');
  if(q.phase==='guide'&&q.point>=0){
    const [dx,dy]=vector[mirror[q.point]];
    const tx=Math.max(13,Math.min(407,x+dx*32)),ty=Math.max(35,Math.min(120,y+dy*32));
    s+=seg(x+dx*11,y+dy*11,tx,ty,gold,4);
    s+=dot(tx,ty,11,ink)+txt(tx,ty+6,arrow[mirror[q.point]],gold,18);
  }
  return s;
}
function wall(q){
  const active=q.phase!=='apron',link=active&&lit(q),u=world(q.x),h=low(q.h);
  let s='';
  for(let i=0;i<11;i++){
    const x=world(i),open=low(eyelets[i]);
    s+=rect(x-16,166,32,86,'#38596d',2,'#537489');
    for(let j=0;j<3;j++)s+=seg(x-11+j*7,177+j*14,x-14+j*7,188+j*14,'#6e97ad',1.3);
    s+=rect(x-14,open-12,28,24,'#152b38',3,active&&Math.abs(q.r[0]-i)<=2?aqua:'#638393');
    s+=seg(x-15,252,x+15,252,'#799ca8',1.2);
  }
  if(active){
    const x=world(q.r[0]),y=low(eyelets[q.r[0]]);
    s+=person(x,y+2,red,'#9c473e',false);
    if(link)s+=seg(x-6,y+6,x-11,y-3,red,3);
  }
  for(const i of [1,9])if(!active||pole(q)!==i)s+=apron(world(i),260,cDoor(i));
  const m=world(q.x<5?q.x+1:q.x-1);
  s+=person(m,272,aqua,'#302534')+seg(m+8,273,m+1,282,white,4);
  if(active){
    const d=q.phase==='guide'&&q.point>=0?q.point:-1;
    const [dx,dy]=vector[d]||[0,0],x=u+dx*13,y=h+dy*9;
    s+=seg(u+7,276,x,y,link?aqua:white,3)+apron(x,y,choice(q));
    if(d>=0){
      const ax=x+dx*13,ay=Math.max(175,Math.min(245,y+dy*13));
      s+=dot(ax,ay,9,ink)+txt(ax,ay+5,arrow[d],gold,16);
    }
  }
  return s+person(u,272,gold,'#402936')+txt(210,302,
    q.phase==='apron'?'민서와 나  ·  앞치마를 고르자':q.phase==='guide'?'깃발  '+(q.point<0?'방향 정하기':arrow[q.point]+'  →  리안 눈앞 '+arrow[mirror[q.point]]):link?'리안에게 보인다':'기둥과 김 서린 창을 피하자',link?aqua:white);
}
function pull(q){
  const side=gap(q),tip=world(q.x),x=far(side),i=q.phase==='draw'?request(q):-1;
  const sign=i>=0&&i<4?mirror[i]:-1;
  let s=rect(16,29,388,98,'#23455d',7)+rect(16,165,388,94,'#325064',7);
  for(let k=0;k<11;k++){
    const a=world(k),b=far(k);
    if(q.phase==='draw'&&(k-side)*q.side<=0&&Math.abs(k-side)<span(q)){
      s+=rect(a-16,166,32,92,'#396a67',0)+seg(a-9,243,a+9,227,aqua,2);
    }else s+=seg(a+15,166,a+15,256,'#67899d',3);
    s+=seg(b-14,32,b-14,122,'#466887',2);
  }
  const turn=side===0?-1:1;
  const arm=q.phase==='catch'?x+turn*42:Math.max(60,Math.min(360,far(q.x)-turn*36)),y=76;
  if(q.phase==='draw'){
    const bolt=far(q.x);
    s+=seg(bolt,30,bolt,126,'#89a9b4',4)+dot(bolt,top(q.h),9,ink)+dot(bolt,top(q.h),6,gold);
  }
  s+=person(arm,y,red,'#9c433c')+person(210,85,blue,'#382b31')+
    seg(227,47,227,118,white,4)+rect(226,48,39,18,'#d96f58',1)+
    rect(220,80,16,21,white,2)+dot(217,90,6,ink)+seg(217,90,211,87,blue,5);
  if(q.phase==='catch'){
    for(let j=0;j<3;j++)s+=dot(x,top(j),10,ink)+dot(x,top(j),6,j===lever(q)?gold:'#537186');
    s+=seg(arm,y+5,x,top(lever(q)),red,5)+dot(x,top(lever(q)),5,white);
    for(let j=0;j<3;j++)s+=dot(world(side),low(j),10,ink)+dot(world(side),low(j),6,'#6b99b3');
  }else if(sign>=0){
    const [dx,dy]=vector[sign],end=arm+dx*29,ey=y+dy*26;
    s+=seg(arm,y+4,end,ey,red,5)+dot(end,ey,6,white)+txt(end,ey+5,arrow[sign],ink,13);
    s+=txt(210,43,'리안의 손  '+arrow[sign],gold,15);
  }
  if(q.phase==='draw'){
    s+=seg(210,170,210,246,white,4)+rect(205,174,31,14,'#d96f58',1);
  }
  const hand=low(q.h);
  s+=seg(tip,271,tip,hand,gold,6)+dot(tip,hand,10,ink)+dot(tip,hand,7,gold);
  if(q.phase==='draw')s+=apron(tip+(side===0?18:-18),hand+3,choice(q));
  const friend=tip===40?74:tip===380?346:tip+(side===0?34:-34);
  s+=person(tip,270,gold,'#402936')+person(friend,270,aqua,'#302534')+seg(friend+8,270,friend+1,280,white,4);
  if(i===4)s+=seg(friend-7,273,tip,hand+2,aqua,4)+seg(tip,hand,tip+14,hand+12,choice(q),3);
  return s+txt(210,302,q.phase==='catch'?'서로 마주 보면 좌우만 바뀐다':i===4?'이제 끈을 묶자':'손잡이 뒤에 턱이 있다',white);
}
function reunion(q){
  const c=choice(q),west=q.side===-1;
  let s=rect(9,9,402,292,'#183144',8)+rect(10,229,400,71,'#254558',6);
  for(let j=0;j<12;j++){
    const x=12+33*j;
    s+=rect(x,39,32,35,j%2?'#b96251':'#d1a05f',6);
    for(let k=0;k<2;k++){
      const y=81+(j*13+k*52)%91;
      s+=seg(x+18,y,x+10,y+18,'#57849c',1.7);
    }
    s+=seg(x,247+j%4*11,x+20,247+j%4*11,'#61869a',1.5);
  }
  s+=txt(210,29,'시장 광장  ·  '+gate(q),c,16);
  s+=seg(211,70,211,249,white,5)+rect(212,78,70,36,'#e06a58',2)+txt(247,102,'우리 반',white,16);
  for(let k=0;k<5;k++){
    const x=west?216+7*k:206-7*k;
    s+=seg(x,74,x,159,'#7eb6c9',5)+seg(x,180,x,234,'#52859b',5);
  }
  s+=seg(198,166,248,166,c,5)+seg(199,172,248,172,c,5)+apron(west?250:196,179,c);
  const kids=[[74,201,red,'#963d36','리안'],[144,214,blue,'#382b31','도윤'],[278,215,gold,'#402936','겨울'],[350,202,aqua,'#302534','민서']];
  for(const [x,y,color,hair,name] of kids){
    s+='<g transform="translate('+x+' '+y+') scale(2.1)">'+person(0,0,color,hair)+'</g>'+txt(x,275,name,color,15);
  }
  s+=seg(75,213,127,221,red,9)+dot(126,222,6,white);
  s+=seg(155,225,189,203,blue,11)+rect(181,191,20,23,ink,6);
  s+=rect(185,185,20,22,'#c4dddc',2)+seg(189,192,200,193,'#446c9d')+seg(188,197,195,198,'#446c9d')+dot(185,207,5,ink);
  s+=seg(268,220,249,177,gold,10)+dot(248,177,6,white);
  s+=seg(364,208,345,223,white,9)+seg(344,223,337,205,white,3)+seg(336,212,296,223,aqua,8);
  return s;
}
function scene(q){
  const map=!['catch','draw','done'].includes(q.phase);
  const route=turns(q);
  const text=q.phase==='done'?'네 사람이 깃대 옆에 모였다.':
    map?'겨울은 서쪽에서 '+(q.x+1)+'번째 창, '+height(q.h)+' 위치. 리안 눈앞에서 갈 수 있는 쪽 '+route+'.':
    q.phase==='catch'?gate(q)+' '+height(lever(q))+' 고리. 겨울은 '+height(q.h)+' 위치.':
    q.x===5?'깃대까지 당겼다.':'리안 쪽에서 팔이 가리키는 방향은 '+dirs[mirror[request(q)]]+'.';
  let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 310" role="img" aria-label="'+text+'">'+rect(0,0,420,310,'#0c1e2d',10);
  if(q.phase==='done')return s+reunion(q)+'</svg>';
  s+=txt(53,19,'○ 동문',blue)+txt(210,19,'리안이 보는 쪽',red)+txt(365,19,'서문 △',gold)+
    seg(14,136,406,136,'#5c89a0',2)+txt(53,155,'△ 서문',gold)+txt(210,155,'겨울이 보는 쪽',white)+txt(365,155,'동문 ○',blue);
  return s+(map?mapView(q)+wall(q):pull(q))+'</svg>';
}
function turns(q){
  return vector.map((_,i)=>index(move(q.r,i))>=0?dirs[mirror[i]]:'').filter(Boolean).join(', ');
}
function view(q){
  return {scene:scene(q),line:q.warn||q.line,goal:goal(q),buttons:buttons(q),hint:hint(q)};
}
export const thirdNight={day:3,closing:q=>({scene:scene(q),line:q.line}),place:'시장 광장',title:'빗소리 너머의 깃발',offer:'방풍막 너머 리안에게 신호 보내기',start,act,view};
