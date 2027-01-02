// 전파탑 방음문. 아래 손잡이를 왼쪽으로 끌면 위의 문은 오른쪽으로 밀린다.
// 한 가닥 줄을 고정 도르래로 돌렸다. 아래 조절 바퀴를 내리면 두 가닥의 길이가 함께 늘어난다.
const arrows=['↑','→','↓','←'],dx=[0,1,0,-1],dy=[-1,0,1,0];
const clip=n=>Math.max(0,Math.min(3,n));
const near=q=>q.x===3&&q.y===4;
const bend=q=>q.x===6&&q.y===4;
const far=q=>q.x===3&&q.y===0;
const floor=(x,y)=>x>=0&&x<=7&&y>=0&&y<=4&&(y===4||x===7||y===0&&x>=3);
const solo=(e,f=null)=>[null,null,null,null,e,f];
const idle=q=>2-2*q.wheel;
const door=q=>clip(q.stroke-idle(q));
const sag=q=>Math.max(0,idle(q)-q.stroke);
const held=q=>q.phase==='pull'||q.phase==='clear'||q.phase==='choose'||q.phase==='ease';
function start(run={}){
  const fact=run.facts?.['11-6']?.fact;
  return {v:1,phase:'try',x:3,y:4,wheel:0,stroke:0,seen:false,met:false,mark:'',warn:'',
    note:fact==='sorry'||fact==='safe'?fact:'',
    line:'이어폰을 벗는데 점검창에서 리안이 손을 흔든다. 민서가 복도를 돌아가며 외쳤다. “방음문 안쪽 손잡이가 빠졌대! 겨울아, 그 줄 좀 당겨 봐.”'};
}
function ask(q){
  if(far(q))return q.met?'민서에게 묻기':'민서와 살피기';
  if(bend(q))return '바퀴 살피기';
  if(near(q))return '손잡이 잡기';
  return null;
}
function instructions(q){
  switch(q.phase){
    case 'try':return ['아래 손잡이를 당기며 위쪽 문 보기','E를 누르기 전에 위쪽 방음문에 달린 손잡이도 찾아 봐.',solo('끝까지 당기기')];
    case 'test':return ['두 손잡이가 움직인 거리 비교하기','아래는 끝까지 왔는데 위는 조금만 움직였어. 줄을 놓고 휜 곳부터 살펴보자.',solo('천천히 놓기')];
    case 'hall':{
      const goal=!q.met?'복도를 돌아 민서와 문 살피기':!q.seen?'꺾인 줄 옆 바퀴 살피기':idle(q)!==0?'바퀴에서 줄만 펴고 문은 닫기':'청취석 쪽 손잡이로 돌아가 당겨 보기';
      const hint=!q.met?'아래 복도 오른쪽 끝에서 ↑로 돌아 올라간 다음 민서 옆에서 E.':
        !q.seen?'아래쪽으로 돌아와 오른쪽 모퉁이 바로 왼쪽에 있는 바퀴에서 E.':
        idle(q)!==0?'조절 바퀴를 위아래로 옮겨 봐. 문은 닫히고 줄만 곧게 펴져야 해.':'아래 손잡이 앞에서 E로 잡고, 몸을 왼쪽으로 옮겨 봐.';
      return [goal,hint,[...arrows,ask(q),null]];
    }
    case 'wheel':return ['줄만 펴고 문은 닫아 두기','바퀴 양쪽 줄이 같이 길어져. 늘어지면 ↓, 문이 벌어지면 ↑. E로 고정하자.',
      [q.wheel?'위로 올리기':null,null,q.wheel<2?'아래로 내리기':null,null,'이 홈에 고정',q.stroke?'놓아 줘':'당겨 봐 줘']];
    case 'pull':return ['손잡이를 잡고 왼쪽으로 걸어 문 열기','←로 당기면 문이 열려. 줄을 놓고 싶으면 →로 출발점에 돌아와 F.',
      [null,q.stroke?'→':null,null,q.stroke<3?'←':null,null,!q.stroke?'줄 놓기':null]];
    case 'clear':return ['민서가 걸쇠를 걸도록 문 잡아 주기','문이 끝까지 열린 걸 민서가 볼 수 있어. 걸쇠가 내려올 때까지 잡아 주자.',solo('줄 받쳐 주기')];
    case 'choose':return ['줄에 끈을 달고 누구 곁에 있을지 고르기','손잡이 쪽은 도윤과 직접 줄을 돌려줘. 문 쪽은 모퉁이에서 민서를 보고 도윤에게 알려 줘.',
      solo('손잡이 쪽','문 쪽')];
    case 'relay':return ['도윤에게 줄을 맡기고 두 점검창 사이로 가기','오른쪽 끝에서 ↑로 돌아서면 양쪽 점검창이 마주 보는 곳이 나와.',[...arrows,q.x===7&&q.y===2?'민서에게 신호':null,null]];
    case 'ease':return [q.mark==='near'?'민트색 끈을 보며 줄을 돌려주기':'민서의 손을 보며 도윤에게 알려 주기','→로 손잡이를 오른쪽으로 돌려주자. 도윤과 나란히 걸어도, 모퉁이에서 손짓으로 알려 줘도 돼.',
      [null,q.mark==='far'?'한 걸음 돌려주기':'→',null,null,null,null]];
    case 'last':return ['민서가 돌아올 때까지 그 자리에서 보기','문이 닫혔어. 모퉁이를 돌아오는 민서에게 대답해 줘.',solo('여기 있어')];
    default:return ['다시 네 사람','함께 청취석으로 돌아왔다.',solo(null)];
  }
}
function act(q,i){
  if(!instructions(q)[2][i])return;
  q.warn='';
  const say=(p,s)=>{q.phase=p;q.line=s;};
  switch(q.phase){
    case 'try':
      q.stroke=3;q.x=0;
      say('test','도윤 “줄 끝이 여기 닿았는데… 저쪽 손잡이는 저만큼밖에 안 갔어. 민서야? 왜 대답이 없어?”');
      break;
    case 'test':
      q.stroke=0;q.x=3;
      say('hall',q.note==='sorry'?'도윤 “나 또 돌아봤어. 민서가 저기서 안 보여.” 겨울 “그 자리에 있어 줘. 내가 가 볼게.”':
        q.note==='safe'?'도윤 “넷 다 무사하다고 방금 녹음했는데, 또 둘이 안 보이잖아.” 겨울 “내가 모퉁이로 가 볼게.”':
        '도윤이 손잡이를 놓고 달려가려 했다. 겨울 “여기서 잡아 줄 사람이 필요해. 내가 먼저 가 볼게.”');
      break;
    case 'hall':
    case 'relay':
      if(i<4){
        const x=q.x+dx[i],y=q.y+dy[i];
        if(!floor(x,y)){q.warn='두꺼운 방음벽이다. 발밑의 밝은 복도를 따라 돌아가자.';break;}
        q.x=x;q.y=y;
        if(q.phase==='relay'){
          q.line=y===2?'겨울 “여기선 둘 다 보여. 민서야, 네가 손 내리면 도윤이도 줄 풀 거야.”':
            y<2?'민서 “조금만 뒤로 가 봐. 거기선 도윤이가 안 보여.”':'도윤 “나 이거 놓지 않을게. 거기서 민서 좀 봐 줘.”';
        }else if(far(q))q.line='민서가 낮은 창 너머로 리안과 손바닥을 마주 대고 있었다. “여기까지 왔어? 도윤이도 와?”';
        else if(bend(q))q.line='복도가 꺾이는 곳이다. 줄이 작은 바퀴 밑을 돌아 올라간다. 바퀴 축에 빈 홈이 보인다.';
        else if(near(q))q.line='도윤이 손잡이에서 손을 뗐다. “내가 네 뒤에서 같이 잡아 줄게.”';
        else if(y===0)q.line='발밑의 줄이 위쪽 문손잡이까지 이어진다. 문 건너편에서 리안이 걸쇠를 가리킨다.';
        else if(x===7)q.line=y===2?'여기만 양쪽으로 작은 점검창이 나 있다. 민서도 도윤이도 보인다.':'두꺼운 벽에 소리가 막힌다. 복도가 꺾이는 쪽으로 작은 창이 보인다.';
        else q.line=idle(q)>0?'손잡이와 바퀴 사이에 줄이 축 늘어져 있다.':idle(q)<0?'줄을 놓았는데도 저쪽 문이 조금 열려 있다.':'문도 닫혔고 늘어진 줄도 없어졌다.';
      }else if(q.phase==='relay'){
        say('ease','민서가 문 양쪽을 살피고 안전 걸쇠를 풀었다. 문 옆의 주황 끈이 툭 튀었다. “도윤아, 천천히!”');
      }else if(far(q)){
        q.met=true;
        say('hall','민서 “문이 다 열리면 내가 안전 걸쇠를 걸게. 줄이 툭 튀면 그때 천천히 놔 줘. 이 끈으로 표시하면 보일 거야.”');
      }else if(bend(q)){
        q.seen=true;
        say('wheel','바퀴 축을 살짝 띄우니 위아래로 움직인다. 도윤 “내가 손잡이를 조금 당겨 볼까? 바퀴 양옆에 걸린 줄 좀 봐 줘.”');
      }else if(near(q)){
        if(!q.met){q.warn='도윤 “민서가 문 바로 앞에 있는지 모르잖아. 먼저 좀 보고 와 줄래?”';break;}
        if(idle(q)<0){q.warn='아무도 당기지 않았는데 문이 열려 있다. 바퀴를 올려 줄을 조금 돌려주자.';break;}
        say('pull','도윤 “난 네 뒤쪽 잡았어. 같이 왼쪽으로 가자.”');
      }
      break;
    case 'wheel':
      if(i===4){
        q.stroke=0;
        say('hall',idle(q)>0?'손잡이 쪽 줄이 아직 처져 있다.':idle(q)<0?'바퀴를 너무 내렸다. 문이 닫히지 않는다.':'문은 닫혔고 줄이 곧게 펴졌다. 두 손잡이도 제자리에 있다.');
      }else if(i===5){
        q.stroke=q.stroke?0:1;
        q.line=q.stroke?(idle(q)>0?'헐거운 줄만 펴졌다. 문 쪽 손잡이는 움직이지 않았다.':'아래쪽 손잡이를 조금 당기자 문 쪽 손잡이도 같은 만큼 움직였다.'):
          idle(q)<0?'놓아도 문이 닫히지 않는다. 위쪽 홈으로 올려 보자.':'손을 놓자 방음문이 닫혔다.';
      }else{
        q.stroke=0;q.wheel+=i===2?1:-1;
        q.line=idle(q)>0?'바퀴가 솟자 양옆의 줄이 짧아지고 남는 줄이 늘어졌다.':idle(q)<0?'양옆에서 줄을 너무 많이 끌어왔다. 아무도 당기지 않았는데 문이 벌어졌다.':'바퀴 양옆에 줄이 나뉘어 걸렸다. 손잡이 쪽은 곧게 펴졌고 문은 닫혀 있다.';
      }
      break;
    case 'pull':
      if(i===5){say('hall','겨울 “잠깐, 손잡이는 여기 둘게.”');break;}
      q.stroke+=i===3?1:-1;q.x=3-q.stroke;
      if(q.stroke===3&&door(q)<3){
        q.line='발뒤꿈치가 벽에 닿았다. 문은 겨우 조금 열렸다. 오른쪽으로 되돌아가 바퀴를 살펴보자.';
      }else if(door(q)===3){
        say('clear','문이 다 열렸다. 민서가 창 너머 리안에게 잠깐 기다리라는 손짓을 하고 안전 걸쇠를 짚었다.');
      }else q.line=door(q)?'걸음을 옮길 때마다 문이 반대쪽으로 따라 움직인다.':'걸어온 만큼 늘어진 줄이 펴졌다. 문은 아직 제자리다.';
      break;
    case 'clear':
      say('choose','철컥. 민서가 걸쇠를 걸고 리안을 데리고 나왔다. 손잡이를 같이 잡을까? 문 쪽에 끈을 달고 모퉁이에서 신호를 보낼까?');
      break;
    case 'choose':
      q.mark=i===4?'near':'far';
      if(q.mark==='near')say('ease','도윤이 내 손 바로 앞에 민트색 끈을 맸다. 줄이 살짝 튕겼다. 민서가 안전 걸쇠를 풀었다는 뜻이다.');
      else say('relay','민서가 문 쪽 줄에 주황 끈을 맸다. 도윤이 내 손에서 줄을 받았다. “네가 보이는 데서 알려 줘.”');
      break;
    case 'ease':
      q.stroke--;
      if(q.mark==='near')q.x=3-q.stroke;
      if(q.stroke===0)say('last','민서가 문을 끝까지 닫고 흔들어 봤다. “리안아, 먼저 가. 이번엔 내가 맨 뒤에서 갈게.” 도윤이 한 걸음 나서려다 멈췄다.');
      else q.line=q.mark==='near'?'도윤 “나 지금 그쪽 안 보여. 근데 내 손 앞의 끈이 움직여. 민서가 천천히 받아 주고 있어.”':'내 손짓에 도윤이 조금씩 줄을 내준다. 문 앞에서 민서가 주황 끈과 함께 한 걸음씩 물러난다.';
      break;
    case 'last':{
      const left=q.mark==='near';
      say('done','민서가 모퉁이를 돌아왔다. “그 자리에 있어 줘서 고마워. 이번엔 너부터 보였어.” '+(left?'도윤이 민트색 끈을 풀어 민서에게 건넸다.':'민서가 풀어 온 주황 끈을 손목에 둘렀다.'));
      return {done:true,result:{fact:left?'gripRibbon':'doorRibbon',
        memory:left?'손잡이 쪽에 민트색 끈을 맸다. 도윤은 끈을 보며 줄을 돌려줬고 민서는 문을 끝까지 닫고 돌아왔다.':
          '민서가 문 쪽에 주황 끈을 맸다. 겨울이 모퉁이에서 손짓하자 도윤이 줄을 놓아 줬다. 민서가 맨 뒤에 돌아왔다.',
        morning:left?'민서가 민트색 끈을 도윤 손에 쥐여 줬다. “나 안 보이면 어제처럼 네 쪽에 매.”':
          '민서가 주황 끈을 손목에서 풀어 보였다. “도윤아, 내가 모퉁이 너머로 가면 이걸 보고 있어.”'}};
    }
  }
  return {done:false};
}

const ink='#0a1c2a',rim='#436678',paper='#ffefcd',gold='#ffc456',cyan='#82f2d3',teal='#347481',orange='#ff9570';
const line=(d,c=gold,w=3,more='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const box=(x,y,w,h,c,r=3,edge='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}" stroke="${edge}"/>`;
const dot=(x,y,r,c,edge='none',s=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${edge}" stroke-width="${s}"/>`;
const txt=(x,y,s,c=paper,n=15)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${n}" font-weight="bold" fill="${c}">${s}</text>`;
const path=(x,y,c)=>dot(x,y,4,c);
const flag=(x,y,c)=>line(`M${x} ${y}l-4 13 5-3 4 5 1-14`,c,5)+dot(x,y,4,ink,c,2);
function wheel(x,y,c=gold){
  return dot(x,y,9,ink,c,2)+dot(x,y,6,teal)+line(`M${x-4} ${y-4}l8 8m-8 0 8-8`,paper,1.4)+dot(x,y,2,c);
}
function person(x,y,name,tint,current=false){
  return `<g transform="translate(${x} ${y})">`+
    (current?dot(0,-3,17,ink,gold,2.5):'')+
    box(-11,0,22,10,tint,5,ink)+dot(0,-7,10,tint,ink,2)+dot(0,-5,8,'#ffd5ac')+
    line('M-7 -10q1-7 12-4l3 4-7-1-4 2',tint,4)+dot(-3,-5,1.1,ink)+dot(3,-5,1.1,ink)+
    (current?line('M-8-7h6v5h-6zM2-7h6v5h-6zM-2-6h4',ink,1):'')+
    box(-18,11,36,18,ink,4)+txt(0,25,name,current?gold:paper,14)+'</g>';
}
const X=x=>[36,76,116,156,196,227,303,351][x],Y=y=>90+y*39;
function scene(q){
  const slide=door(q),att=held(q),open=q.phase==='choose'||q.phase==='relay';
  const done=q.phase==='done',user=X(q.x),height=Y(q.y);
  const start=156-40*q.stroke,end=212+40*slide,hub=181+40*q.wheel;
  const result=slide===3?'다 열림':slide?'조금 열림':'닫힘';
  const state=sag(q)?'줄이 처짐':idle(q)<0?'너무 팽팽':open?'걸쇠 고정':'줄이 펴짐';
  const tip=!q.met?[3,0]:!q.seen||idle(q)!==0?[6,4]:[3,4];
  const title='위쪽 방음문 '+result+' · '+state;
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 286" width="420" height="286" role="img" aria-label="${title}">`+
    box(0,0,420,286,'#0b1a2a',0)+box(5,5,410,276,'#112c3e',10,rim);
  // 회색 바닥은 굽은 복도, 어두운 사각형은 시야와 소리를 막는 방음벽이다.
  s+=line('M34 245H351V90H100','#35566a',62)+line('M34 245H351V90H100','#426376',55)+
    line('M34 245H351V90H100','#87a6ad',2,'stroke-dasharray="4 7"');
  for(let y=0;y<=4;y++)for(let x=0;x<=7;x++)if(floor(x,y))s+=path(X(x),Y(y),'#93abb4');
  s+=box(17,15,78,50,'#294957',4,teal)+box(22,19,68,39,'#618297')+
    line('M25 52l14-28m-3 29 12-25','#abcbd7',2);
  const away=['choose','relay','ease','last','done'].includes(q.phase);
  s+=away?txt(56,46,'점검창',paper,15):person(59,36,'리안','#b85e58');
  s+=box(106,14,120,48,'#07121c',2,cyan)+box(111,21,112,33,'#225462',2)+
    line('M106 10h246M106 66h246',rim,3);
  for(let i=0;i<3;i++)s+=box(111+i*40,51,33,5,slide>i?cyan:rim,1);
  const u=106+slide*40;
  s+=box(u,16,120,45,teal,3,'#6fb2ba')+box(u+5,21,91,35,'#123847')+txt(u+50,45,'방음문',paper,17);
  s+=line('M228 9v15',open?cyan:rim,5)+box(220,open?16:5,16,6,open?cyan:rim);
  const cx=212;
  if(slide)s+=line(`M${cx} 58H${end}`,cyan,1.6,'stroke-dasharray="3 5"');
  s+=box(end-5,26,10,25,gold,4,ink);
  // 중앙 눈금의 각 구간은 같은 거리다. 아래의 느슨한 줄을 다 편 뒤부터 문이 움직인다.
  s+=box(10,120,208,72,'#091b2b',6,'#548297');
  for(let x=22;x<214;x+=14)s+=line(`M${x} 124l-6 5m0 58 6-5`,'#234358',2);
  if(q.phase==='wheel'){
    s+=txt(85,148,'바퀴 양옆의 줄',paper,17)+txt(85,173,idle(q)>0?'줄이 처졌다':idle(q)<0?'문이 밀린다':'문은 그대로',idle(q)===0?cyan:gold);
    s+=line('M182 139v34m-6-27 6-7 6 7m-12 20 6 7 6-7',cyan,2.4);
  }else if(q.x===7&&q.y===2&&q.phase!=='last'){
    s+=box(15,125,49,61,teal,6)+box(164,125,49,61,teal,6)+txt(114,150,'양쪽',cyan,15)+txt(114,173,'점검창',paper,15);
    s+=person(40,151,'도윤','#455b87')+person(188,151,'민서','#814c63');
  }else if(done){
    s+=txt(115,148,'“여기 있어.”',gold,18)+txt(115,173,'네 사람이 다시 모였다.',cyan,16);
  }else{
    for(const [r,label,k,color] of [[0,'문 쪽',slide,cyan],[1,'내 쪽',q.stroke,gold]]){
      const y=143+25*r;
      s+=txt(35,y+5,label,paper,14);
      for(let j=0;j<3;j++){
        const x=61+(r?2-j:j)*22;
        s+=box(x,y-6,19,12,j<k?color:'#344e60',2);
      }
      s+=txt(171,y+5,r?state:result,r?(sag(q)?orange:gold):cyan,14);
    }
  }
  // 조절 바퀴를 감싸는 두 가닥과 고정 바퀴를 거쳐 방음문으로 이어지는 한 줄.
  s+=box(233,167,47,111,'#172d3d',8,rim);
  for(let j=0;j<3;j++)s+=dot(256,181+40*j,4,j===q.wheel?cyan:'#6a8894');
  const slack=sag(q);
  s+=line(`M${end} 38H374Q386 38 386 50V192Q386 204 374 204H308L286 174Q268 167 268 181V${hub}a12 12 0 0 1-24 0V181Q244 167 226 174L210 204`,gold,3.5);
  s+=line(`M210 204Q${(210+start)/2} ${204+slack*47} ${start} 204`,slack?orange:gold,3.5);
  s+=wheel(375,49)+wheel(375,193)+wheel(278,181)+wheel(234,181)+wheel(256,hub,cyan)+txt(256,150,'바퀴',cyan,15);
  s+=box(start-11,198,22,12,gold,4,ink)+line(`M${start} 208v12`,paper,2);
  if(q.mark&&!done)s+=q.mark==='near'?flag(start+18,204,cyan):flag(end+17,38,orange);
  if(q.phase==='hall'||q.phase==='relay'){
    const [x,y]=q.phase==='relay'?[7,2]:tip;
    s+=dot(X(x),Y(y),19,'none',cyan,2.4);
  }
  if(q.phase==='wheel')s+=line('M230 156h52',cyan,2);
  if(q.phase==='pull'||q.phase==='ease'){
    const x=q.phase==='pull'?21:187;
    s+=txt(x,223,q.phase==='pull'?'←':'→',paper,22);
  }
  if(done){
    s+=person(50,243,'겨울','#ec8841',true)+person(107,243,'도윤','#455b87')+
      person(162,243,'민서','#814c63')+person(211,243,'리안','#b85e58')+flag(134,223,q.mark==='near'?cyan:orange);
  }else{
    const top=['try','test'].includes(q.phase);
    const other=top?person(282,90,'민서','#814c63'):person(111,90,'민서','#814c63');
    s+=other;
    if(away)s+=person(61,90,'리안','#b85e58');
    const back=q.mark==='far'||q.phase==='relay'?start:att||q.phase==='test'?start+39:36;
    const doy=Math.abs(back-user)<39&&height===246?back+42:back;
    if(att||q.phase==='test'||q.phase==='relay')s+=line(`M${start} 218l0 7 ${Math.min(36,doy-start)} 8`,gold,2.5);
    s+=person(doy,245,'도윤','#455b87')+person(user,height,'겨울','#ec8841',true);
  }
  return s+'</svg>';
}
function view(q){
  const [goal,hint,buttons]=instructions(q);
  return {goal,hint,buttons,line:q.warn||q.line,scene:scene(q)};
}
export const eleventhNight={day:11,title:'모퉁이에서 기다릴게',place:'전파탑 청취실',offer:'11일 밤 · 방음문 너머 리안의 손',start,view,act,
  closing:q=>({scene:scene(q),line:q.line})};
