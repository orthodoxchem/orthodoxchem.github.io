// 첫날 밤, 산장 대기실. 입력 이외의 시간이나 외부 변수를 읽지 않는다.
// 0 위 · 1 오른쪽 · 2 아래 · 3 왼쪽 · 4 현장 행동 · 5 역할 선택/부축 위치 바꾸기
const room=[
  '#####p#####!#',
  '##...c.......',
  '##..#.......#',
  '###.#####.###',
  '.....###.....',
  '.....###..###',
  '###.#####..##',
  '##...i.......',
  '##..#.....###'
];
const door=[11,1],foot=[11,2],dry=[11,4],rack=[12,7];
const turn=[[0,-1],[1,0],[0,1],[-1,0]],dir=['위','오른쪽','아래','왼쪽'];
const same=([x,y],[a,b])=>x===a&&y===b;
const shift=([x,y],i)=>[x+turn[i][0],y+turn[i][1]];
const kind=([x,y])=>room[y]?.[x];
const cart=q=>q.who==='d';
const side=([x,y],front)=>front?[x,y+1]:[x-1,y];
const gate=q=>cart(q)?[5,1]:[5,7];
const near=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])===1;
function free(q,p){
  const c=kind(p);
  return c==='.'||c==='c'&&q.open&&cart(q)||c==='i'&&q.open&&!cart(q);
}
function start(run={}){
  const staff=run.facts?.['1-6']?.fact==='phoneDoor';
  return {v:1,w:[11,7],m:[2,4],d:[...door],r:[9,8],phase:'watch',who:'',open:false,
    front:false,safe:false,strap:run.escape?.strap??null,stayed:!!run.escape?.stayed,
    line:staff?'수첩에 표시해 둔 직원문 앞에서 도윤이 나를 불렀다. “겨울아, 바닥 좀 봐.”':
      '옷걸이에서 담요를 꺼내려는데 도윤이 불렀다. “겨울아, 문 밑 좀 봐.”'};
}
// 문턱을 넘을 때는 옆으로 걸으면 둘의 어깨가 걸린다. 민서가 발을 디딘 칸을 축으로 겨울만 돈다.
function stepPair(q,m,front,i){
  const a=i===5?m:shift(m,i),f=i===5?!front:front,w=side(a,f);
  if(!q.safe&&[a,w].some(p=>same(p,gate(q))))return null;
  if(!free(q,a)||!free(q,w)||[a,w].some(p=>same(q.d,p)||same(q.r,p)))return null;
  if(i===5&&!free(q,[m[0]-1,m[1]+1]))return null;
  return {m:a,w,front:f};
}
function target(q){
  switch(q.phase){
    case 'watch':case 'choose':return foot;
    case 'clear':return cart(q)?[5,2]:[6,7];
    case 'roll':return [5,1];
    case 'reach':return [1,4];
    case 'carry':return q.safe?dry:[4,gate(q)[1]];
    case 'blanket':return rack;
    default:return [10,4];
  }
}
const ready=q=>same(q.phase==='carry'?q.m:q.w,target(q))&&(q.phase!=='carry'||!q.front);
function goal(q){
  switch(q.phase){
    case 'watch':return '직원문 앞 도윤에게 가서 바닥 살피기';
    case 'choose':return '누구와 민서에게 갈까? 남은 한 명은 문을 지킨다.';
    case 'clear':return cart(q)?'윗길 긴 의자 아래에서 바퀴 잠금 풀기':'아랫길 물살 앞에서 리안에게 손 내밀기';
    case 'roll':return '위로 한 칸 밀어 긴 의자를 벽에 붙이기';
    case 'reach':return '화면 왼쪽에서 민서의 오른손 잡기';
    case 'carry':return q.safe?'민서와 오른쪽 높은 벤치까지 함께 걷기':(cart(q)?'윗길':'아랫길')+'로 민서와 가서 건너기 전 신호 주기';
    case 'blanket':return '아래 옷걸이에서 내 담요 가져오기';
    case 'warm':return '민서 옆으로 돌아가 마른 담요 건네기';
    default:return '네 명이 마른 곳에 모였다.';
  }
}
function actions(q){
  if(q.phase==='done')return Array(6).fill(null);
  const main={watch:'살피기',clear:cart(q)?'잠금 풀기':'함께 얼리기',reach:'부축하기',carry:q.safe?'앉히기':'신호 주기',blanket:'담요 들기',warm:'담요 덮기'};
  const buttons=q.phase==='choose'?[null,null,null,null,'도윤 · 윗길','리안 · 아랫길']:
    ['↑','→','↓','←',main[q.phase]||null,q.phase==='carry'?(q.front?'옆으로':'앞뒤로'):null];
  return buttons;
}
function result(q){
  return cart(q)?
    {fact:'nightBench',memory:'리안이 문을 지키고 도윤이 긴 의자를 밀어 준 덕에 민서를 벤치로 데려와 내 담요를 덮어 줬다.',
      morning:'밤새 문가에 나란히 앉았던 두 사람이 일어났다. 도윤이 리안의 담요까지 개어 들었다.'}:
    {fact:'nightIce',memory:'도윤이 문을 지키는 동안 리안이 얼린 길로 민서를 데려와 내 담요를 덮어 줬다.',
      morning:'리안이 민서의 담요 끝을 여며 줬다. 문가에 앉아 있던 도윤이 우리를 불렀다.'};
}
// 한 칸씩 따라오는 두 학생과 H 안내는 같은 바닥·문턱을 본다.
function path(initial,at,neighbors,key=p=>p.join()){
  const todo=[[initial,[]]],seen=new Set([key(initial)]);
  for(let k=0;k<todo.length;k++){
    const [pos,way]=todo[k];
    if(at(pos))return way;
    for(const [i,p] of neighbors(pos)){
      if(!p||seen.has(key(p)))continue;
      seen.add(key(p));todo.push([p,[...way,i]]);
    }
  }
  return null;
}
function lane(q,from,to,avoid=[]){
  return path(from,p=>same(p,to),p=>turn.map((_,i)=>{
    const a=shift(p,i);
    return [i,free(q,a)&&!avoid.some(b=>same(b,a))?a:null];
  }));
}
function follow(q,prev){
  if(!q.who)return;
  const seated=['blanket','warm','done'].includes(q.phase);
  function go(id,other,to){
    const way=lane(q,q[id],to,[q.w,q.m,q[other]]);
    if(way?.length)q[id]=shift(q[id],way[0]);
    if(prev&&same(q[id],q.w))q[id]=prev;
  }
  const d=cart(q)?seated?[10,1]:q.open?[5,2]:[6,1]:door;
  const r=cart(q)?door:seated?[8,4]:[5,8];
  if(same(q.w,q.r)){go('r','d',r);go('d','r',d);}
  else{go('d','r',d);go('r','d',r);}
}
function hint(q){
  if(q.phase==='choose')return '도윤은 긴 의자 바퀴를 잡아 준다. 리안은 물살을 얼린다. 어느 쪽으로도 민서를 데려올 수 있다.';
  if(q.phase==='done')return result(q).memory;
  if(q.phase==='roll')return '위쪽으로 한 칸 움직이면 둘이서 긴 의자를 민다.';
  if(ready(q))return '여기서 '+actions(q)[4]+' E';
  const dest=target(q),pair=q.phase==='carry';
  const road=pair?path(q,p=>same(p.m,dest)&&!p.front,p=>[0,1,2,3,5].map(i=>[i,stepPair(q,p.m,p.front,i)]),p=>p.m.join()+p.front):
    lane(q,q.w,dest,[q.m,q.d,q.r])||lane(q,q.w,dest,[q.m]);
  if(!road?.length)return '뒤로 한 칸 비켜서서 다시 길을 보자.';
  const i=road[0];let n=1;
  while(road[n]===i)n++;
  const why=q.phase==='reach'?'민서의 오른손은 화면 왼쪽에 있다. ':pair?'한 줄로는 세로 통로, 나란히는 가로 통로를 지난다. ':'';
  return why+(i===5?(q.front?'옆으로':'앞뒤로')+' F':dir[i]+(i%2?'으로 ':'로 ')+n+'칸')+(road[n]===5?' 후 F로 자리 바꾸기':'');
}
function act(q,i){
  if(q.phase==='done')return {done:true,result:result(q)};
  const wait=(line)=>{if(line)q.line=line;return {done:false};};
  const warn=msg=>{q.warn=msg;return {done:false};};
  if(!Number.isInteger(i)||i<0||i>5)return wait();
  delete q.warn;
  if(q.phase==='choose'){
    if(i<4)return wait();
    q.who=i===4?'d':'r';q.phase='clear';
    follow(q);
    return wait(cart(q)?'리안 “내가 문 볼게. 도윤아, 너랑 겨울이가 긴 의자 좀 밀어 줘!”':
      '도윤 “문은 내가 볼게. 리안아, 아랫길이 물에 잠겼어!”');
  }
  if(q.phase==='roll'){
    if(i!==0)return wait('도윤 “내가 잡고 있어. 위로 한 칸만 밀어 줘.”');
    q.w=[5,1];q.open=true;q.phase='reach';q.d=[5,2];follow(q);
    return wait('도윤이 의자를 벽에 붙이고 바퀴를 잡았다. “겨울아, 민서부터!”');
  }
  if(q.phase==='carry'&&i!==4){
    if(i===1&&!q.safe&&ready(q))return warn('둘이 함께 건널 수 있게 신호를 보내자.');
    const pair=stepPair(q,q.m,q.front,i);
    if(!pair)return warn(i===5?'몸을 돌릴 자리가 좁다. 민서 옆과 아래가 다 빈 곳에서 바꾸자.':
      '민서 “잠깐, 어깨가 걸렸어.” '+hint(q));
    Object.assign(q,pair);
    if(i===5)return wait(q.front?'민서가 오른손으로 내 어깨를 짚었다. 좁은 곳도 앞뒤로 지날 수 있다.':
      '민서 “옆으로 오니까 네 손이 보인다. 다시 잡을게.”');
    if(!q.safe&&!pair.front&&pair.m[0]===3&&pair.m[1]===4)return wait('민서 “한 줄로 서자. 네가 내 앞에 오면 어깨를 짚을게.”');
    if(q.safe&&pair.front&&pair.m[0]===9&&pair.m[1]===4)return wait('민서 “저 벤치까지만 나란히 걸어 줄래?”');
    if(ready(q))return wait(q.safe?'민서 “여긴 물이 안 차네. 잠깐 앉을래.”':
      cart(q)?'도윤 “바퀴가 또 밀려. 건널 준비 되면 말해 줘!”':'리안 “얼음 위에 물이 올라오네. 둘 다 준비되면 말해 줘!”');
    return wait();
  }
  if(i<4){
    const w=shift(q.w,i);
    if(same(w,q.m))return warn(q.phase==='reach'?'민서 “왼팔은 아직 아파. 내 오른손이 있는 쪽으로 와 줘.”':'민서 옆 빈칸에서 담요를 건네자.');
    if(!free(q,w))return warn(kind(w)==='!'?'숙직실은 아침 일곱 시 반까지 잠겨 있다.':kind(w)==='c'?'긴 의자가 가로막고 있다.':kind(w)==='i'?'여긴 물살이 세다.':'길이 막혔다. 밝은 테두리가 있는 칸을 보자.');
    if((!q.who||q.phase==='reach')&&(same(w,q.d)||same(w,q.r)))return warn(q.who?'민서의 오른손 쪽으로 돌아가자.':'도윤 앞의 밝은 칸으로 가자.');
    const prev=q.w;q.w=w;follow(q,prev);
    if(q.phase==='warm'&&same(w,rack))return wait('담요를 한 장 챙겼다.');
    if(q.phase==='reach'&&ready(q))return wait('민서가 다친 왼팔을 감싸고 오른손을 내밀었다.');
    if(q.phase==='warm'&&ready(q))return wait('내 이름이 적힌 마른 담요를 폈다.');
    return wait();
  }
  if(i!==4)return wait();
  if(!ready(q)){
    if(q.phase==='reach'&&near(q.w,q.m))return warn('민서 “거긴 다친 팔이야. 반대쪽에서 내 오른손 좀 잡아 줘.”');
    if(q.phase==='carry'&&same(q.m,target(q)))return warn('손을 바꿔 잡으려면 먼저 나란히 서자.');
    if(q.phase==='carry')return warn('민서가 동그라미에 서야 해. '+hint(q));
    if(q.phase==='reach')return warn('민서 “나한테서 보면 오른쪽이야. 네 쪽에선 왼쪽!” '+hint(q).replace('민서의 오른손은 화면 왼쪽에 있다. ',''));
    return warn(goal(q)+' · '+hint(q));
  }
  switch(q.phase){
    case 'watch':
      q.phase='choose';
      return wait(q.stayed?'문 밑으로 샌 물이 민서 자리까지 번진다. 도윤 “아까 너, 내 옆에서 멈췄잖아. 나도 여기 잠깐만 더 있을게.”':
        '문 밑으로 샌 물이 민서 자리까지 번진다. 도윤 “안에서 누가 두드리면… 이번엔 바로 대답하고 싶어.”');
    case 'clear':
      if(cart(q)){q.phase='roll';return wait('바퀴 잠금이 풀렸다. 도윤 “같이 밀자. 하나, 둘!”');}
      q.open=true;q.phase='reach';
      return wait('리안이 내 손을 잡고 물길 위에 얼음을 얇게 폈다. “내가 여기서 기다릴게. 민서 데려와.”');
    case 'reach':
      q.phase='carry';
      return wait(q.strap?'민서 “기차에서 네가 가방까지 잡아 줬잖아. 이번엔 내가 잡을게.”':'민서 “내가 네 오른쪽에 설게. 한 칸씩 천천히 가자.”');
    case 'carry':
      if(!q.safe){
        q.safe=true;return wait(cart(q)?'겨울 “지금!” 도윤이 바퀴를 잠갔다. “둘 다 건너. 내가 보고 있어.”':
          '겨울 “준비됐어!” 리안이 얼음 가장자리를 높여 물을 옆으로 돌렸다.');
      }
      q.phase='blanket';q.front=false;
      return wait('민서가 벤치에 앉았다. 어깨가 떨린다. 내 담요는 옷걸이에 걸어 뒀다.');
    case 'blanket':
      q.phase='warm';return wait('민서 담요는 벌써 젖었다. 내 건 아직 따뜻하다.');
    case 'warm':
      q.phase='done';
      if(cart(q)){q.d=[10,1];q.r=[...door];}else{q.d=[...door];q.r=[8,4];}
      q.line=cart(q)?'도윤이 리안 옆에 앉았다. “내가 깜빡 졸면 네가 깨워 줘.”':'리안이 내 옆에 앉아 민서의 담요를 같이 당겼다. 도윤이 문가에서 고개를 끄덕였다.';
      q.line+=' 새벽녘, 잠긴 문 너머에서 똑, 똑. 도윤이 벌떡 일어섰다. “거기 누구 있어요?”';
      return {done:true,result:result(q)};
  }
}
const blank='#f8eace',mint='#88f3d3',yellow='#ffd077',dark='#10212e';
const skin={w:'#ffb65e',m:'#8befd4',r:'#ff9388',d:'#b9c9ff'};
const names={w:'겨울',m:'민서',r:'리안',d:'도윤'};
const X=x=>30+x*30,Y=y=>31+y*29;
const box=(x,y,w,h,c,r=3,edge='none',a=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'" stroke="'+edge+'" opacity="'+a+'"/>';
const line=(x,y,a,b,c,w=2)=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const text=(x,y,t,c=blank,n=13)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+n+'" font-weight="700" text-anchor="middle">'+t+'</text>';
function kid(q,id){
  const [x,y]=q[id],c=skin[id],hero=id==='w',hurt=id==='m';
  const covered=hero&&q.phase==='warm'||hurt&&q.phase==='done';
  let s=dot(0,2,12,dark)+box(-11,-1,22,14,covered?yellow:c,5,dark);
  s+=dot(0,-5,8.5,c)+dot(0,-4,6.7,blank)+dot(-2.6,-4,1,dark)+dot(2.6,-4,1,dark);
  if(hurt)s+=line(9,0,5,7,blank,5)+line(8,1,6,4,'#de635c',2);
  if(hero)s+=line(-6,-10,6,-10,'#7f441f',2.5);
  s+=text(hurt?-1:0,11,names[id][0],dark,11);
  return '<g transform="translate('+X(x)+' '+Y(y)+')">'+s+'</g>';
}
function scene(q){
  const chosen=q.phase==='choose',wet=q.phase!=='watch',both=q.phase==='carry';
  const [gx,gy]=target(q);
  const title=Object.keys(names).map(id=>names[id]+' '+(q[id][1]+1)+'행 '+(q[id][0]+1)+'열').join('. ')+
    (q.phase==='done'?'. 민서에게 담요를 덮었다.':'. '+(both?'민서가':'겨울이')+' 갈 곳 '+(gy+1)+'행 '+(gx+1)+'열.');
  let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 308" role="img" aria-label="'+title+'">'+
    box(0,0,420,308,'#0c1c29',10)+box(11,12,398,270,'#3f5161',8,'#607384');
  for(let y=0;y<room.length;y++)for(let x=0;x<13;x++){
    const a=X(x),b=Y(y),c=room[y][x];
    if(c==='#'){
      s+=box(a-14.8,b-14,29.6,28,'#142b3a',1)+line(a-10,b-10,a+10,b-10,'#294658');
      continue;
    }
    const damp=wet&&(y===7&&x<6||x===3&&y>=4&&y<=7||y===4&&x<=3);
    const ice=c==='i'&&q.open&&!cart(q);
    const flood=c==='i'||damp||x===11&&y===2;
    s+=box(a-14.5,b-14,29,28,ice?'#a0e9f7':flood?'#175275':'#34495a',1);
    if(flood){
      s+=line(a-10,b+6,a-2,b+6,'#76c9d7',1)+line(a+3,b+2,a+9,b+2,'#76c9d7',1.4);
      if(ice)s+=line(a-7,b-1,a+5,b-9,'#ecffff',3)+line(a+3,b+1,a+9,b-3,'#ecffff',2);
    }
  }
  // 직원문, 아직 잠긴 안쪽 문과 대기실 난간. 바깥으로 나가는 길은 아니다.
  s+=box(341,16,38,29,'#735240',2,yellow)+box(355,22,10,10,'none',5,yellow)+
    box(353,26,14,10,yellow,1)+text(306,34,'직원문',yellow);
  if(q.phase==='done')s+=line(334,22,325,16,yellow,2.3)+line(334,32,323,33,yellow,2.3)+text(284,54,'똑, 똑',yellow,13);
  const high=X(11),seat=Y(4),home=X(2);
  s+=box(high-14,seat-13,43,26,'#875d38',3,yellow)+line(high-10,seat+3,high+24,seat+3,'#e8bf80',3)+
    text(high+4,seat-23,'높은 벤치',yellow,13)+box(home-23,seat-12,41,24,wet?'#376d8b':'#6c6174',5,'#96b5c6')+
    line(home-20,seat+7,home+14,seat+7,wet?'#76d6fc':'#e4c4ac',2);
  const roll=q.open&&cart(q),by=Y(roll?0:1);
  s+=box(164,by-9,32,17,'#8b5030',2,yellow)+line(168,by-4,192,by-4,'#ffd386')+dot(170,by+10,4,dark)+dot(190,by+10,4,dark)+
    text(118,35,roll?'의자 고정':'긴 의자',blank,12);
  s+=text(45,268,q.open&&!cart(q)?'얼음길':'물길','#bcf0ff',12);
  if(q.open)s+=text(234,Y(cart(q)?1:7)+5,q.safe?'→':'←',mint,20);
  if(chosen){
    s+=box(162,Y(1)-15,36,31,'none',6,skin.d)+box(162,Y(7)-15,36,31,'none',6,skin.r)+
      text(229,Y(1)+4,'도윤',skin.d)+text(230,Y(7)+4,'리안',skin.r);
  }
  if(q.phase!=='warm'&&q.phase!=='done'){
    s+=box(379,223,22,22,'#efbf75',5,blank)+line(382,230,397,230,'#9c6637',3)+line(382,236,397,236,'#9c6637',2);
    s+=text(372,268,'내 담요',yellow,12);
  }
  if(q.phase!=='done'&&!chosen){
    const x=X(gx),y=Y(gy);
    s+=box(x-14,y-14,28,28,mint,4,mint,.21)+box(x-14,y-14,28,28,'none',4,mint);
    if(!ready(q))s+=text(x,y+6,'◎',mint,19);
  }
  for(const id of ['r','d','m','w'])s+=kid(q,id);
  if(both){
    const x=X(q.m[0]),y=Y(q.m[1]),a=X(q.w[0]),b=Y(q.w[1]);
    s+=line(x-10,y+2,a+(q.front?-7:11),b+(q.front?-10:1),blank,4);
    s+=dot(x-10,y+2,3,skin.m);
  }
  const key=['w','m','d','r'];
  for(let j=0;j<4;j++)s+=text(39+j*60,299,key[j]==='w'?'겨울 · 나':names[key[j]],skin[key[j]],13);
  s+=text(331,299,both?(q.front?'앞뒤로 부축 중':'나란히 부축 중'):q.phase==='done'?'담요를 덮었다':'◎  갈 곳',mint,13);
  return s+'</svg>';
}
function view(q){
  return {scene:scene(q),goal:goal(q),line:q.warn||q.line,hint:hint(q),buttons:actions(q)};
}
export const lodgeNight={
  day:1,closing:q=>({scene:scene(q),line:q.line}),place:'산장 대기실',title:'문을 지키는 아이',offer:'문 밑으로 새는 물 살피기',start,view,act
};
