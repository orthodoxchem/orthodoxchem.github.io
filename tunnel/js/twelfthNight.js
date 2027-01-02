// 12일 밤. 파란 천은 가로, 흰 천은 세로로 침상 아래에 깔렸다.
// 천천히 당기면 한 칸 같이 온다. 홱 빼면 필통은 같은 눈금 안에 남는다.
const dx=[0,1,0,-1],dy=[-1,0,1,0],arrows=['↑','→','↓','←'];
const side=x=>x<4?'왼쪽':'오른쪽';
const pos=(q,x,y)=>q.x===x&&q.y===y;
const blueEnd=q=>pos(q,1,2)||pos(q,7,2);
const whiteEnd=q=>pos(q,4,4);
const insert=q=>q.loose===1?1:q.loose===7?3:0;
const white=q=>q.loose===4;
const gap=q=>q.cx===4&&q.cy===2;
const want=q=>q.loose?[q.loose,white(q)?4:2]:!q.blue?[4,4]:[q.cx>4?1:q.cx<4?7:q.x<4?1:7,2];
const direct=(x,y,d)=>[x+dx[d],y+dy[d]];
function pass(x,y){
  return x>=1&&x<=7&&y>=0&&y<=4&&(x===1||x===7||y===0||y===4);
}
// 침상 안쪽은 통로가 아니다. 힌트도 반드시 실제로 걸을 수 있는 쪽으로 안내한다.
function point(q,[a,b]){
  const queue=[[q.x,q.y,'']],seen=new Set();
  for(const [x,y,path] of queue){
    if(x===a&&y===b)return path?path[0]+' 방향으로 출발해 '+path.length+'칸. ':'';
    if(seen.has(10*y+x))continue;
    seen.add(10*y+x);
    for(let i=0;i<4;i++){
      const [u,v]=direct(x,y,i);
      if(pass(u,v))queue.push([u,v,path+arrows[i]]);
    }
  }
  return '';
}
function start(run={}){
  const aid=run.facts?.['12-6']?.aid||run.facts?.['12-4']?.fact||'';
  const first=aid==='foil'?6:2;
  return {v:1,aid,first,phase:'page',x:4,y:4,cx:first,cy:2,blue:true,loose:0,moved:0,rolled:0,
    warn:'',line:'창틀에 빗방울이 맺혔다. 민서 “이 한 줄, 내일 또 읽고 싶어.” 리안이 자기 필통에서 연필을 다 꺼냈다.'};
}
function job(q){
  if(q.phase==='page')return ['은결의 편지를 비에 젖지 않게 넣기','비운 필통에 접은 편지를 넣자.',[null,null,null,null,'필통에 넣기',null]];
  if(q.phase==='before')return ['침상 밑의 필통과 파란 천 살피기','눈금 위에 필통이 있다. 천을 당기면 어디까지 올까?',[null,null,null,null,'천 끝 건네기',null]];
  if(q.phase==='lift'){
    const d=insert(q),b=[null,null,null,null,null,'내려놓기'];
    b[d]=arrows[d]+' 천 넣기';
    return ['떠 있는 필통 밑으로 천 다시 넣기',arrows[d]+' 방향으로 천을 받친 책받침을 밀어 넣자.',b];
  }
  if(q.phase==='tuck')return ['천 위에 필통 내려놓기','↓로 가만히 내려놓자. 도윤이 책받침을 빼 줄 거야.',[null,null,'내려놓기',null,null,'다시 빼기']];
  if(q.phase==='done')return ['편지를 함께 읽은 밤','필통 옆에 손이 모였다.',Array(6).fill(null)];
  const b=[...arrows,'살펴보기',null];
  if(q.phase==='carry'){
    const here=q.y===0&&(q.x===1||q.x===7);
    if(here)b[4]=q.x===1?'리안과 가기':'민서에게 주기';
    return ['리안과 같이 가거나 민서에게 먼저 건네기','침상 옆으로 돌아 위쪽의 리안이나 민서에게 가서 E. 누구에게 먼저 갈까?',b];
  }
  const dest=want(q),p=point(q,dest),here=pos(q,...dest);
  if(q.loose){
    if(here)b[4]='필통 띄우기';
    const target=white(q)?'아래 흰 천':side(q.loose)+'에 쌓인 파란 천';
    return [target+' 쪽에서 필통 띄우기',p+target+' 앞에서 E. 침상이 낮아 천을 끼울 틈만 생겨.',b];
  }
  if(q.blue){
    if(blueEnd(q)){b[4]='천천히 당기기';b[5]='홱 빼기';}
    if(gap(q))return ['흰 천 위에 필통만 남기기',p+'파란 천 끝에서 F로 홱 빼자. 천천히 당기면 필통도 같이 움직여.',b];
    return ['파란 천에 실어 흰 천까지 옮기기',p+side(dest[0])+' 끝에서 E로 천천히 당겨. 필통이 흰 천 바로 위에 오면 멈춰.',b];
  }
  if(whiteEnd(q)){b[4]='천천히 당기기';b[5]='홱 빼기';}
  return ['가운데 넓은 틈으로 필통 꺼내기',p+'맨 아래 흰 천 앞에서 E로 끌어당기자. 급히 빼면 필통은 남아.',b];
}
function act(q,i){
  if(!job(q)[2][i])return;
  q.warn='';
  const say=line=>{q.line=line;return {done:false};};
  const warn=line=>{q.warn=line;return {done:false};};
  const change=(phase,line)=>{q.phase=phase;return say(line);};
  if(q.phase==='page')return change('before','내가 이불을 펴다가 필통을 침상 밑으로 밀어 버렸다. 리안 “파란 천 위에 있어. 이쪽 끝 좀 줘 봐!”');
  if(q.phase==='before'){
    q.blue=false;q.rolled=q.loose=q.first===2?1:7;
    return change('walk','휙! 리안 “천만 빠졌어. 필통은 같은 눈금에 있어. 어떡해….” 민서 “보이잖아. 같이 꺼내면 돼.”');
  }
  if(q.phase==='lift'){
    if(i===5)return change('walk','필통을 원래 자리에 내려놓았다. 천은 아직 밖에 있다.');
    return change('tuck','도윤이 얇은 책받침에 천을 얹어 필통 밑까지 넣었다. “이제 내려도 돼.”');
  }
  if(q.phase==='tuck'){
    if(i===5)return change('lift','도윤이 천을 도로 뺐다. 필통은 아직 떠 있다.');
    const across=!white(q);q.loose=0;q.blue=across;q.moved=0;
    return change('walk',across?'책받침이 빠지고 필통이 파란 천에 내려앉았다. 리안 “반대쪽에 가서 이번엔 살살 당겨 봐.”':
      '필통이 흰 천에 다시 얹혔다. 민서 “나도 이쪽 잡을게. 살살 당기자.”');
  }
  if(i<4){
    const [x,y]=direct(q.x,q.y,i);
    if(!pass(x,y))return warn(x>1&&x<7&&y>0&&y<4?'침상 밑엔 손도 안 들어간다. 옆으로 돌아가자.':'복도 끝이다. 흰 점이 있는 길을 따라가자.');
    q.x=x;q.y=y;
    if(q.phase==='carry')return say(pos(q,1,0)?'리안 “민서한테 같이 가 줄래? 나도 은결이한테 할 말 있어.”':
      pos(q,7,0)?'민서가 필통을 향해 오른손을 내밀었다.':'편지는 마른 채다. 리안과 민서가 창가에서 기다린다.');
    if(q.loose&&pos(q,...want(q)))return say('겨울 “책받침 들어갈 틈만 띄워 볼게.” 도윤이 꺼낸 천을 폈다.');
    if(blueEnd(q)&&q.blue)return say(gap(q)?'도윤 “필통 바로 아래에 흰 천이 있어. 파란 천만 빼면 돼.”':side(x)+' 천 끝이다. 천과 필통이 함께 움직이면 이쪽으로 올 거다.');
    if(whiteEnd(q)&&!q.blue&&!q.loose)return say('흰 천이 필통에서 여기까지 이어진다. 가운데 틈은 필통보다 넓다.');
    if(q.loose&&q.cy===3)return say('가운데 틈 바로 안쪽에 필통이 있다. 흰 천을 다시 끼우자.');
    if(q.loose)return say(q.aid==='foil'?'민서가 접은 은박지 모서리를 눈금에 맞췄다. “천만 빠져나갔어.”':
      q.aid==='sight'?'리안이 은박지 구멍으로 필통 앞 눈금을 봤다. “여기 있어.”':'필통이 바닥에 닿았다. 도윤이 책받침을 꺼냈다.');
    return say(y===0?'도윤 “양옆 틈으로는 천만 나와. 가운데 넓은 틈으로 꺼내자.”':'가로는 파란 천, 아래로 뻗은 건 흰 천이다.');
  }
  if(q.phase==='carry'){
    if(!pos(q,1,0)&&!pos(q,7,0))return warn('창가의 리안이나 민서 옆에 가서 건네자.');
    const together=q.x===1;
    q.phase='done';q.together=together;
    q.line=together?'리안 “그날 내 손에 이거 쥐여 줬잖아. 은결이 만나면 나도 고맙다고 할래.” 민서 “그럼 내 옆에서 같이 말해.”':
      '민서가 손난로 얘기에서 읽기를 멈췄다. “리안아, 이리 와. 이거 너한테 줘서 참 다행이었어.”';
    return {done:true,result:{
      fact:together?'warmTogether':'warmLetter',
      memory:'침상 밑에서 은결의 편지가 든 필통을 꺼냈다. '+(together?'리안과 함께 민서에게 돌아갔다.':'민서가 리안을 불러 편지를 같이 읽었다.'),
      morning:together?'리안이 두 손을 펴 보였다. “은결이 보이면 손부터 흔들어야지. 손난로 잘 썼다고.”':
        '민서가 필통을 리안에게 돌려줬다. “네가 어제 같이 읽어 줘서 좋았어.”'
    }};
  }
  if(q.loose){
    if(!pos(q,...want(q)))return warn(job(q)[1]);
    return change('lift','조금 뜨자 필통 뚜껑이 침상에 닿았다. 겨울 “옆으로는 못 빼. 벌어진 틈에 천부터 넣자.”');
  }
  if(q.blue){
    if(!blueEnd(q))return warn(whiteEnd(q)?'필통 밑에 아직 파란 천이 있어. 양옆의 파란 끝으로 가자.':job(q)[1]);
    if(i===5){
      q.blue=false;q.rolled=q.x;
      if(gap(q))return say('파란 천만 빠졌다! 같은 눈금에 남은 필통이 흰 천 위에 내려앉았다.');
      q.loose=q.x;
      return say('휙! 필통은 그대로 바닥에 남았다. 흰 천이 바로 밑에 있을 때 빼야겠다.');
    }
    const d=q.x===1?-1:1;
    if(q.cx+d<2||q.cx+d>6)return warn('기둥 앞까지 왔다. 이쪽 틈은 필통보다 좁아. 반대쪽으로 돌아가자.');
    q.cx+=d;q.moved+=d;
    return say(gap(q)?'민서 “거기! 밑에 흰 천 보이지? 아까처럼 파란 천만 쏙 빼 볼까?”':
      '천천히 당기자 필통까지 한 눈금 따라왔다. 리안 “천이 필통 바닥을 같이 끌어 주네.”');
  }
  if(!whiteEnd(q))return warn('필통 밑 흰 천이 아래로 이어져 있다. 넓은 틈 앞으로 가자.');
  if(i===5){
    q.loose=4;
    return say('흰 천만 빠지고 필통은 그 자리에 남았다. 책받침을 다시 넣어 보자.');
  }
  q.cy++;
  if(q.cy===3)return say('필통 끝이 넓은 틈에서 보인다. 한 번만 더 천천히.');
  return change('carry','민서 “찾았다!” 뚜껑을 여니 ‘손난로는 찾았어?’ 리안이 그 줄을 손끝으로 짚었다.');
}

const dark='#0c1c2a',mint='#87efd4',gold='#ffd571',ivory='#ffecd0',sky='#50a5e0',
  steel='#728c9e',wood='#905f44',skin='#ffd1a5',cherry='#ff7962',teal='#1e6d65';
const box=(x,y,w,h,c,r=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const path=(d,c,w=3)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
const line=(x,y,u,v,c,w=3)=>path('M'+x+' '+y+'L'+u+' '+v,c,w);
const txt=(x,y,t,c=ivory,size=17)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-size="'+size+'" font-weight="700">'+t+'</text>';
const group=(x,y,z,s=1)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+z+'</g>';
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
function kid(id){
  const coat=[gold,mint,cherry,'#6caff5'][id];
  return box(-16,-1,32,31,coat,9)+line(-8,24,-8,32,dark,8)+line(8,24,8,32,dark,8)+
    (id===1?dot(13,-21,8,dark):'')+dot(0,-10,18,dark)+dot(0,-7,15,skin)+
    path('M-14-13Q-5-24 0-20L14-12',dark,7)+dot(-6,-8,1.8,dark)+dot(6,-8,1.8,dark)+
    (!id?box(-14,-13,12,9,dark)+box(2,-13,12,9,dark)+line(-1,-8,1,-8,dark)+dot(-7,-9,2,ivory)+dot(8,-9,2,ivory):'')+
    line(-2,0,2,0,wood,1.7);
}
function tin(x,y,s){
  return group(x,y,box(-23,-15,46,30,dark,5)+box(-21,-13,42,26,'#aa4034',4)+box(-21,-13,42,21,cherry,4)+
    box(-13,-9,26,14,ivory,2)+path('M-11-7L0 0L11-7',wood,2)+box(-4,7,8,4,gold,1),s);
}
function letter(){
  return box(44,37,332,179,'#bba287',6)+box(40,33,332,179,ivory,6)+
    rep(4,i=>line(58,69+i*40,350,69+i*40,'#d7c9b1',1.6))+
    txt(110,62,'민서야,',wood,19)+txt(206,102,'다리 앞 손난로는 찾았어?',dark,21)+
    txt(206,142,'우린 역 옆 대피소야.',dark,19)+txt(289,182,'은결이가.',teal,18);
}
function intro(){
  return box(0,0,420,284,'#6f4d40')+txt(210,23,'동관 창가   /   낮에 찾은 편지')+letter()+
    line(19,211,64,184,gold,23)+dot(64,184,12,skin)+line(406,219,354,191,mint,23)+dot(354,191,12,skin)+
    tin(116,250,1.65)+txt(267,256,'리안의 빈 필통',ivory,19);
}
function rolled(x,y,c){
  return box(x-18,y-13,36,28,dark,4)+rep(3,i=>box(x-16+i%2*4,y-11+i*8,29,7,c,3));
}
const X=i=>42+i*42,Y=j=>40+j*36;
function room(q){
  const carry=q.phase==='carry',before=q.phase==='before',x=X(q.x),y=Y(q.y);
  let a=box(0,0,420,284,'#122839')+box(56,21,308,182,'#365267',9)+box(102,58,216,107,'#1c3548',6)+
    txt(210,16,'창가   /   동관 숙소',ivory,16);
  for(let i=1;i<=7;i++)for(let j=0;j<=4;j++)if(pass(i,j))a+=dot(X(i),Y(j),3,'#a6c9d6');
  // 바닥 눈금과 필통을 동일한 좌표로 그린다. 좌우 틈은 천만, 가운데 틈은 필통도 지난다.
  a+=box(103,56,214,8,wood,1)+box(103,149,79,16,wood,2)+box(238,149,79,16,wood,2)+
    rep(2,i=>box(101+i*210,60,9,39,wood,1)+box(101+i*210,124,9,32,wood,1));
  if(!white(q)&&!carry){
    a+=box(188,72,44,122,ivory,2)+line(194,75,194,192,'#b99d74',2)+line(226,75,226,192,'#b99d74',2)+
      path('M203 157l7 7 7-7',wood,3);
  }else if(white(q))a+=rolled(210,Y(4),ivory);
  if(q.blue&&!carry){
    a+=box(72,102,276,21,sky,3)+line(77,106,343,106,'#cee6f4',2)+line(77,119,343,119,'#cee6f4',2);
    const mark=210+q.moved*42;
    a+=box(mark-5,102,10,21,'#194e82',1)+path('M'+(mark-4)+' 112h8',ivory,3);
  }else if(q.rolled)a+=rolled(X(q.rolled),112,sky);
  for(let i=2;i<=6;i++)a+=txt(X(i),85,i-1,i===4?dark:ivory,16)+line(X(i),89,X(i),96,gold,2);
  if(!carry)a+=tin(X(q.cx),Y(q.cy),.84);
  if(!carry&&q.cy===2){
    const cx=X(q.cx);
    a+=box(cx-9,129,18,14,'#d9edfa',2)+(q.aid==='sight'?dot(cx,136,4,dark):path('M'+(cx-6)+' 141l12-10',steel,2));
  }
  a+=(before?group(q.first===2?29:391,110,kid(2),.72):group(29,46,kid(2),.78)+txt(29,85,'리안',cherry,16))+
    group(391,46,kid(1),.78)+txt(391,85,'민서',mint,16);
  a+=group(27,160,kid(3),.68)+txt(27,196,'도윤',sky,15)+
    path('M371 157q18-44 38 0H371',gold,5)+path('M390 159v26q0 11 10 5',gold,4);
  if(!carry&&!before){
    const goals=q.blue&&gap(q)?[[1,2],[7,2]]:[want(q)];
    for(const [u,v]of goals){
      const cx=X(u),cy=Y(v);
      a+=path('M'+(cx-20)+' '+(cy-7)+'v-10h9m22 0h9v10m0 15v9h-9m-22 0h-9v-9',mint,3);
    }
  }
  a+=group(x-1,y-1,kid(0),.62)+line(x-12,y+18,x+12,y+18,gold,3);
  if(carry)a+=tin(x+12,y+8,.47);
  if(before)a+=line(q.first===2?40:380,113,q.first===2?74:346,113,cherry,11)+dot(q.first===2?74:346,113,7,skin);
  let strip=box(6,210,408,69,dark,7);
  if(carry)return a+strip+tin(62,242,1.55)+txt(251,240,'왼쪽 리안  ·  오른쪽 민서',ivory,17)+txt(251,266,'은결의 편지',gold,17);
  const label=before?'파란 천 위의 필통':q.loose?'천만 빠졌다':q.blue?'파란 천 위':'흰 천 위';
  const info=(q.cy===2?'눈금 '+(q.cx-1)+'  ·  ':'')+label;
  strip+=txt(210,232,info,q.loose?gold:mint,17);
  if(q.cy===2){
    for(let i=2;i<=6;i++)strip+=line(X(i),239,X(i),273,'#546b7c',2);
    if(!white(q))strip+=box(190,260,40,11,ivory,1);
    if(q.blue)strip+=box(70,258,280,8,sky,2);
    if(q.rolled&&!q.blue)strip+=rolled(X(q.rolled),254,sky);
    strip+=tin(X(q.cx),249,.88);
    if(q.rolled&&!q.blue){
      const dir=q.rolled===1?-1:1,c=X(q.rolled)+dir*28;
      strip+=line(c,254,c+dir*20,254,sky,3)+path('M'+(c+dir*13)+' 247l'+dir*8+' 7l'+(-dir*8)+' 7',sky,3);
    }
  }else strip+=txt(210,263,q.loose?'책받침으로 흰 천 다시 넣기':'한 칸 더 천천히',ivory,17);
  return a+strip;
}
function raised(q){
  const w=white(q),staged=q.phase==='tuck',c=w?ivory:sky,d=insert(q),right=d===3;
  if(w){
    const y=staged?87:181;
    return txt(210,26,'가운데 틈   /   위에서 보기',ivory,18)+
      box(19,42,382,174,'#1d3547',8)+box(19,150,93,39,wood)+box(308,150,93,39,wood)+
      box(131,85,158,82,dark,10)+box(121,y,178,227-y,'#b9985a',4)+
      box(135,y+4,150,217-y,ivory,3)+line(144,y+6,144,217,wood,2)+line(276,y+6,276,217,wood,2)+
      tin(210,105,2.35)+path(staged?'M210 159V199m-11-12 11 12 11-12':'M210 208V168m-11 12 11-12 11 12',staged?teal:gold,5)+
      line(267,223,260,210,'#658eed',17)+dot(259,207,10,skin)+
      txt(210,258,staged?'↓  흰 천 위에 내려놓기':'↑  흰 천과 책받침 넣기',staged?mint:gold,18);
  }
  let a=txt(210,26,'침상과 바닥 사이  /  옆에서 보기',ivory,18)+box(13,46,394,34,wood,4)+
    rep(6,i=>box(18+i*65,49,59,27,'#b6845f',2))+box(16,202,388,24,'#44657b',3)+tin(210,119,2.61)+
    path('M113 156v-35m-8 8l8-8 8 8M307 156v-35m-8 8l8-8 8 8',mint,4);
  const x=staged?right?113:7:right?325:-216;
  a+=box(x,187,300,13,'#b9985a',2)+box(x+2,171,296,15,c,4);
  const hand=right?391:29;
  a+=line(hand,205,hand,186,'#658eed',15)+dot(hand,189,10,skin);
  return a+txt(210,254,staged?'↓  천 위에 필통 내려놓기':arrows[d]+'  파란 천과 책받침 넣기',staged?mint:gold,18);
}
function closing(q){
  const x=q.together?129:279,u=q.together?279:129;
  return box(0,32,420,190,'#3c586c',6)+txt(210,23,'동관 창가   /   한 줄을 같이 읽었다')+
    box(59,42,302,72,dark,4)+line(209,42,209,114,steel,5)+
    path('M173 83q18-47 41 0H173',gold,6)+line(193,84,193,104,gold,3)+
    group(42,119,kid(0),1.19)+group(378,119,kid(3),1.19)+
    group(x,115,kid(2),1.61)+group(u,115,kid(1),1.61)+
    rep(2,i=>box(120+i*150,112,18,9,skin)+path('M'+(123+i*150)+' 114q6 6 12 0',wood,2))+
    box(12,163,396,49,wood,5)+tin(73,185,1.16)+box(135,155,150,46,ivory)+
    line(x,143,x<210?142:278,168,cherry,15)+dot(x<210?142:278,168,10,skin)+line(u,143,u<210?142:278,168,mint,15)+dot(u<210?142:278,168,10,skin)+
    txt(210,185,'손난로',dark,17)+txt(210,254,'“다리 앞 손난로는 찾았어?”',gold,20);
}
function scene(q){
  const a=q.phase==='page'?intro():q.phase==='lift'||q.phase==='tuck'?raised(q):q.phase==='done'?closing(q):room(q);
  const where=(q.phase==='walk'||q.phase==='before')?'필통은 '+(q.cx-1)+'번 눈금. 겨울은 '+q.x+'열 '+(q.y+1)+'행. ':'';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 284" role="img" aria-label="'+where+job(q)[0]+'">'+box(0,0,420,284,dark)+a+'</svg>';
}
function view(q){
  const [goal,hint,buttons]=job(q);
  return {scene:scene(q),goal,hint,buttons,line:q.warn||q.line};
}
export const twelfthNight={day:12,title:'손난로는 찾았어?',place:'동관 숙소',offer:'침상 옆에서 편지 다시 읽기',start,view,act,
  closing:q=>({scene:scene(q),line:q.line})};
