// 부두 대기실. 닦기·손거울·바람판은 모두 입력으로만 바뀐다.
// 화면 아래쪽과 창 밑의 송풍구는 서로 다른 출구다. 안쪽 유리에 따뜻하고 건조한 공기를 보낸다.
const arrows=['↑','→','↓','←'];
const dx=[0,1,0,-1],dy=[-1,0,1,0];
const sign=q=>q.pier===2?-1:1;
const low=q=>4-2*sign(q),high=q=>4+2*sign(q);
const lamp=q=>3-sign(q),bench=q=>4-3*sign(q);
const cell=(x,y)=>1<<(7*y+x);
const wiped=(q,x)=>!!(q.clear&cell(x,1));
const clear=q=>wiped(q,3)&&wiped(q,lamp(q));
const air=q=>q.up&&q.tilt===-sign(q);
const side=d=>d<0?'왼쪽':'오른쪽';
const dir=d=>d<0?'←':'→';
const distance=(a,b)=>a===b?'여기':dir(b-a)+' '+Math.abs(a-b)+'칸';
const at=(q,x,y)=>q.x===x&&q.y===y;
function start(run={}){
  const pier=run.facts?.['6-6']?.fact;
  const q={v:1,phase:'wipe',pier:pier==='pierOne'?1:pier==='pierTwo'?2:0,
    draw:run.pick===0,clear:0,y:2,test:0,fog:false,last:0,slide:0,lift:false,up:false,tilt:0,warn:'',
    line:'민서가 문으로 뛰었다. “배가 안 보여! 출항 취소가 풀렸나 봐. 애들 탔으면 지금 가야 돼!”'};
  q.x=3+2*sign(q);
  return q;
}
function actions(q){
  const walk=[null,'→',null,'←'];
  switch(q.phase){
    case 'wipe':return [...arrows,'나란히 보기',null];
    case 'test':return [...arrows,q.test===3?'옷걸이 잡기':'거울 대기',q.test===3?null:'입김 불기'];
    case 'slide':return [q.slide&&!q.lift?'소매 들기':null,'→',null,'←',null,null];
    case 'find':return [...walk,'바람판 잡기',null];
    case 'fan':return ['위로','오른쪽','아래로','왼쪽','고정하기',null];
    case 'gloves':return [...walk,'장갑 꺼내기',null];
    case 'share':return [...walk,'건네기','옆에 놓기'];
    default:return Array(6).fill(null);
  }
}
function goal(q){
  switch(q.phase){
    case 'wipe':return clear(q)?'E로 부두 말뚝과 불의 위치 비교하기':'천을 움직여 불빛과 말뚝 앞 유리 닦기';
    case 'test':return q.test===3?'창 밑 송풍구에서 옷걸이 잡기':!q.fog?'F로 손거울에 '+(q.test?'다시 ':'')+'입김 불기':
      q.test?'남은 송풍구에 흐린 거울 대기':'어느 송풍구에서 거울이 맑아질까?';
    case 'slide':return q.lift?'소매를 든 채 우비를 끝까지 옮기기':q.slide?'바람판에 걸린 소매 들어 올리기':'우비를 창 옆 빈 고리 쪽으로 밀기';
    case 'find':return '드러난 위쪽 바람판 잡기';
    case 'fan':return air(q)?'두 표식이 보이면 바람판 고정하기':'따뜻한 바람으로 불과 말뚝 앞 김 걷기';
    case 'gloves':return '바닥 송풍구 위 선반에서 여벌 장갑 꺼내기';
    case 'share':return '리안 곁에서 장갑을 어떻게 줄까?';
    default:return '창 너머 붉은 불이 보인다.';
  }
}
function hint(q){
  switch(q.phase){
    case 'wipe':{
      if(clear(q))return '말뚝의 노란 띠와 붉은 불이 나란해. E로 둘을 같이 보자.';
      const d=distance(q.x,wiped(q,lamp(q))?3:lamp(q));
      return (q.y===1?'가운데 높이에서 ':q.y===2?'↑ 한 칸 올리고 ':'↓ 한 칸 내리고 ')+d+'. 붉은 불과 노란 띠를 모두 닦아 보자.';
    }
    case 'test':{
      if(q.test===3)return '창 밑에 우비 소매가 걸렸어. '+distance(q.x,high(q))+'에서 맨 위로 올리고 E로 옷걸이를 잡아.';
      if(!q.fog)return (q.test?'같은 조건에서 비교하자.':'우비 소매가 창 밑 바람길을 가린 걸까?')+' F로 손거울에 '+(q.test?'다시 ':'')+'입김을 불어 봐.';
      const bottom=!(q.test&1);
      return (bottom?'바닥 쪽으로 ':'창 바로 밑으로 ')+distance(q.x,bottom?low(q):high(q))+
        '. 거울을 '+(bottom?'끝까지 내리고':'끝까지 올리고')+' E. 김이 걷히나 보자.';
    }
    case 'slide':return q.slide&&!q.lift?'↑로 걸린 소매만 들자.':dir(sign(q))+(q.lift?' 한 칸 더 밀어 소매가 다시 걸리지 않게 하자.':'로 한 칸 밀자. 송풍구에 소매가 걸리면 먼저 들어 줘.');
    case 'find':return distance(q.x,high(q))+'. E로 위쪽 바람판을 잡자.';
    case 'fan':return q.tilt!==-sign(q)?'창의 노란 말뚝 쪽으로 바람을 돌리자. '+distance(q.tilt,-sign(q))+'.':
      q.up?'두 표식이 보인다. E로 바람판을 고정하자.':'↑로 바람을 유리 위까지 보내자.';
    case 'gloves':return distance(q.x,low(q))+'. E로 빨간 장갑을 챙기자.';
    case 'share':return distance(q.x,bench(q))+'. E로 손에 건네거나 F로 리안 곁에 두자.';
    default:return '붉은 불과 노란 띠가 나란하다.';
  }
}
function act(q,i){
  if(!actions(q)[i])return;
  q.warn='';
  const fail=msg=>{q.warn=msg;return {done:false};};
  const say=line=>{q.line=line;return {done:false};};
  const step=(phase,line)=>{q.phase=phase;return say(line);};
  const d=sign(q);
  if(q.phase==='wipe'){
    if(i===4){
      if(!clear(q))return fail('민서 “유리 안쪽이 젖었어. 천으로 노란 띠랑 빨간 불까지 닦아 봐.”');
      q.x=4;q.y=1;
      return step('test','리안이 손을 거뒀다. “잠깐, 더 식히면 김이 더 서리잖아. 민서야, 손거울 좀. 바람이 나오는지 보자.”');
    }
    const x=q.x+dx[i],y=q.y+dy[i];
    if(x<0||x>6||y<0||y>2)return fail('창틀이다. 붉은 빛이 번진 곳으로 천을 옮기자.');
    q.x=x;q.y=y;q.clear|=cell(x,y);
    return say(clear(q)?'민서 “말뚝의 노란 띠 옆이야. 아까 그대로잖아! 어, 또 흐려져.”':
      wiped(q,lamp(q))?'민서 “저기, 불이 보여. 말뚝에 노란 선도 보여?”':
      '천에 물이 묻었다. 바깥이 아니라 안쪽 유리에 김이 서렸다.');
  }
  if(q.phase==='test'&&i===5){
    if(q.fog)return fail('이미 뿌옇다. 송풍구 바로 앞에서 E로 확인하자.');
    q.fog=true;
    return say(q.last?'거울을 닦고 다시 입김을 불었다. 남은 송풍구로 가 보자.':'거울에 비친 내 안경이 사라졌다. 이번엔 바람으로 김을 걷어 보자.');
  }
  if(q.phase==='test'&&i===4){
    const port=at(q,low(q),2)?1:at(q,high(q),0)?2:0;
    if(q.test!==3&&!q.fog)return fail('리안 “거울에 F로 입김을 불어 봐. 창처럼 김이 서리게.”');
    if(!port)return fail('바닥이나 유리 바로 밑에 가로로 긴 송풍구가 보인다. ↑↓로 높이를 바꾼다.');
    if(q.test===3&&port===2)return step('slide','민서 “우비가 여기 걸렸어. 창에서 멀어지는 쪽으로 밀어 볼게.”');
    if(q.test&port)return fail(q.test===3?'위쪽 우비를 치우자.':'다른 송풍구와 비교해야겠다.');
    q.test|=port;q.fog=false;q.last=port;
    if(q.test===3)return say('겨울 “바닥에선 금세 맑아졌는데 창 밑에선 그대로야. 저 소매가 막고 있어.”');
    return say(port===1?'따뜻한 바람에 김이 걷혔다. 거울에 내 안경이 비친다. 창 밑은 어떨까?':'우비 밑에선 거울이 계속 뿌옇다. 바닥 쪽은 어떨까?');
  }
  if(q.phase==='slide'){
    if(i===0){q.lift=true;return say('소매가 빠졌다. 그대로 옷걸이를 한 칸 더 밀자.');}
    if(dx[i]!==d)return fail('그쪽으로 밀면 창을 또 가려. '+side(d)+' 빈 고리 쪽으로 옮기자.');
    if(q.slide&&!q.lift)return fail('소매가 날개에 팽팽하게 걸렸다. ↑로 빼내자.');
    q.slide++;q.x+=d;
    if(q.slide===1)return say('천이 팽팽해졌다. 민서가 옷걸이를 멈췄다. “소매 끝이 걸렸어!”');
    return step('find','이제 창 밑에서도 따뜻한 바람이 나온다. 유리 아래쪽만 맑아졌다.');
  }
  if(q.phase==='find'&&i===4){
    if(q.x!==high(q))return fail('창 바로 밑에 가로로 긴 송풍구가 보인다.');
    return step('fan','리안 “유리가 찬 곳마다 물방울이 맺혔어. 마른 바람을 저 위로 보내 볼까?”');
  }
  if(q.phase==='fan'){
    if(i===4){
      if(!air(q))return fail('두 표식이 한꺼번에 보여야 해. 바람이 닿은 곳만 맑아졌다.');
      return step('gloves','민서 “배는 그대로야.” 리안이 손을 접었다. “'+(q.draw?'또 손끝이 무뎌져.':'한 번만 더는 그만할래.')+' 나 먼저 좀 쉴게.”');
    }
    if(dy[i]){
      if(q.up===(i===0))return fail(q.up?'위쪽 끝까지 열렸다. 좌우로 돌려 보자.':'이미 아래를 향해 있다.');
      q.up=i===0;
    }else{
      if(Math.abs(q.tilt+dx[i])>2)return fail('바람판이 끝까지 돌아갔다. 반대쪽으로 한 칸씩 돌려 보자.');
      q.tilt+=dx[i];
    }
    return say(air(q)?'두 점 사이의 물방울이 마르자 불빛이 또렷해졌다.':q.up?'바람은 위까지 온다. 노란 띠와 빨간 불이 다 보이게 좌우로 돌리자.':'창 아래만 맑아졌다. 바람을 더 위로 보내자.');
  }
  if(q.phase==='gloves'&&i===4){
    if(q.x!==low(q))return fail('선반 위에 빨간 장갑 한 켤레가 있다. 바닥 송풍구 위쪽이다.');
    return step('share','겨울 “리안아, 이거 네 거. 손이 떨릴 때는 나한테 바로 말해 줘.”');
  }
  if(q.phase==='share'&&i>=4){
    if(q.x!==bench(q))return fail('벤치 곁으로 가자. 리안이 한 자리를 비워 뒀다.');
    const hand=i===4;
    q.phase='done';q.hand=hand;
    q.line=hand?'리안 “이번엔 먼저 말했지?” 나는 장갑 한 짝씩 리안의 손에 올려 줬다.':
      '리안이 스스로 장갑을 꼈다. “여기 앉아. 너도 쉴 때잖아.”';
    return {done:true,result:{fact:hand?'glovesGiven':'glovesBeside',
      memory:'우비 소매를 걷고 바람을 유리에 보냈다. 물방울 뒤에서 배의 불빛이 다시 보였다. '+(hand?'리안이 먼저 쉬겠다고 했다.':'리안이 내 옆자리를 비워 줬다.'),
      morning:hand?'리안이 빨간 장갑 끝으로 어젯밤 우리가 닦은 창을 짚었다. “오늘도 힘들면 내가 먼저 말할게.”':
        '리안이 어젯밤 나눠 앉은 자리를 툭, 쳤다. “네가 쉬고 싶을 때도 그렇게 말해.”'}};
  }
  if(i<4){
    const x=q.x+dx[i],y=q.y+dy[i];
    if(x<0||x>8||y<0||y>2||x===4-4*d)return fail('여기까지다. '+hint(q));
    q.x=x;q.y=y;
    if(q.phase==='test'){
      if(q.test===3)return say(at(q,high(q),0)?'우비가 바로 앞에 있다. E로 옷걸이를 잡자.':'민서가 창 밑 우비 옆에서 옷걸이에 손을 뻗었다.');
      if(!q.fog)return say(q.test?'남은 송풍구도 같은 조건에서 확인하자. 다시 입김을 불어 보자.':'민서가 손거울을 건넸다. “이걸로 뭘 하게?”');
      if(at(q,low(q),2))return say(q.test&1?'바닥 바람은 따뜻해. 이제 창 바로 밑으로 가 보자.':'여기다. E로 거울을 대 보자.');
      if(at(q,high(q),0))return say(q.test&2?'여기선 거울이 뿌옜어. 바닥 쪽을 살피자.':'우비 아래 송풍구에 E로 거울을 대자.');
      if(x===low(q)||x===high(q))return say(x===low(q)?'아래쪽에 바람이 나오는 틈이 있다. ↓로 끝까지 내려 보자.':'유리 바로 밑 우비 옆이다. ↑로 거울을 끝까지 올려 보자.');
      return say('바닥과 창 밑에 가로로 긴 구멍이 하나씩 있다.');
    }
    return {done:false};
  }
}

// 밖의 불과 말뚝은 움직이지 않는다. 닦인 자리와 송풍 범위만 유리 표면에서 지운다.
const navy='#101f36',white='#fff5db',cool='#b2eeef',mint='#70efd0',gold='#ffdb72',red='#f2675e',skin='#ffd1a4';
const box=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const path=(d,c,w=0)=>'<path d="'+d+'" '+(w?'stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" fill="none"':'fill="'+c+'"')+'/>';
const line=(x,y,X,Y,c,w=3)=>path('M'+x+' '+y+'L'+X+' '+Y,c,w);
const text=(x,y,str,c=white,n=16)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle" font-size="'+n+'" font-weight="700">'+str+'</text>';
const group=(x,y,s,k=1,f=1)=>'<g transform="translate('+x+' '+y+') scale('+k*f+' '+k+')">'+s+'</g>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const colors='<linearGradient id="pierSea" x2="0%" y2="100%"><stop stop-color="#13243e"/><stop offset=".57" stop-color="#427088"/><stop offset=".58" stop-color="#13273f"/><stop offset="1" stop-color="#285271"/></linearGradient>'+
 '<linearGradient id="pierMist" x2="0%" y2="100%"><stop stop-color="#6b889f"/><stop offset="1" stop-color="#aacdd0"/></linearGradient>'+
 '<radialGradient id="pierLight"><stop stop-color="#ff8861"/><stop offset="1" stop-color="#ff725d" stop-opacity="0"/></radialGradient>';
const X=k=>42+42*k;
function glass(q){
  const near=q.phase==='wipe',d=sign(q),done=['gloves','share','done'].includes(q.phase),fan=['fan','find'].includes(q.phase);
  const left=near?15:65,top=near?35:12,w=420-left*2,h=near?196:108;
  const x=near?42+lamp(q)*56:X(4-d),y=near?130:65,k=near?1.45:1;
  const hole=near?repeat(21,i=>q.clear&(1<<i)?dot(42+i%7*56,76+Math.floor(i/7)*54,35,'black'):''):
    fan?'<ellipse cx="'+focusX(q)+'" cy="'+(q.up?68:116)+'" rx="61" ry="'+(q.up?49:17)+'" fill="black"/>':'';
  const clip=box(left,top,w,h,'white',5);
  let s='<defs>'+colors+'<clipPath id="pierPane">'+clip+'</clipPath><mask id="pierWipe">'+clip+hole+'</mask></defs>'+
    box(left-7,top-7,w+14,h+14,'#987456',9)+box(left-4,top-4,w+8,h+8,navy,8)+'<g clip-path="url(#pierPane)">'+
    box(left,top,w,h,'url(#pierSea)')+dot(210+85*d,top+23,11,'#f7dba2')+
    repeat(25,i=>dot(left+(i*73+13)%w,top+5+i*19%32,i%2?1.1:.7,cool))+
    repeat(18,i=>box(left+i*w/18,y+12-(i*13%26),w/18+1,28,navy))+
    repeat(19,i=>box(left+27*i%w,y+10+i*7%(top+h-y-10),9+5*(i%3),1.4,'#6c9caa'));
  const boat=path('M-101 23H25L12 39H-87Z','#d9514a')+line(-87,37,10,37,'#8d3235',4)+
    box(-63,6,58,17,white,3)+repeat(3,i=>box(-58+i*16,9,13,9,navy,1))+line(-37,5,-37,-20,navy,3)+
    path('M-36 -20L-16 -15L-36 -10Z',red)+line(0,0,0,23,navy,3)+
    dot(0,0,34,'url(#pierLight)')+dot(0,0,8,'#ff5448')+dot(0,0,4,'#fff0b1')+
    repeat(3,i=>box(-14+3*i,42+5*i,21-i*4,2,'#ee8a6e'));
  s+=group(x,y,boat,k,d)+group(210,y,box(-9,-14,18,130,'#1b293b',3)+
    box(-10,-5,20,10,gold,1)+box(-10,13,20,6,gold,1)+box(-11,-15,22,5,'#c9ab71',2),k);
  if(!done){
    const droplets=repeat(near?145:87,i=>{
      const r=.62+(i%5)*.2;
      return group(left+4+(i*103+7)%w,top+7+((i*71+13)%(h-5)),path('M0 -4Q5 3 0 4Q-5 3 0 -4','#688897')+dot(-1,1,1.1,'#eaf9ea'),r);
    });
    s+='<g mask="url(#pierWipe)">'+box(left,top,w,h,'url(#pierMist)')+
      '<g opacity=".46">'+dot(x,y,35*k,'url(#pierLight)')+dot(210,y,9*k,gold)+droplets+'</g></g>';
  }
  return s+'</g>';
}
function wipeScene(q){
  const x=42+56*q.x,y=76+54*q.y;
  const cloth=path('M-16 -6L9 -13L18 -4L11 14L-17 9Z','#176378')+
    path('M-16 -8L8 -16L17 -6L10 9L-18 7Z',mint)+path('M-12 -3L5 -9',white,2)+
    line(28,25,9,8,gold,18)+line(11,10,-1,0,skin,10)+line(5,8,-7,4,skin,5);
  const mark=(a,title,ok)=>box(a-68,243,136,27,ok?'#205754':'#34475f',10)+
    text(a-7,262,title,ok?mint:white)+(ok?group(a+38,255,path('M-6 0L-1 5L6 -4',mint,3)):dot(a+38,255,2,white));
  const off=q.y===1&&(q.x===lamp(q)||q.x===3)?30:0;
  const rian=clear(q)?group(210+148*sign(q),152,person(1,-1,true)+line(-11,18,-27,9,'#c25756',10)+
    line(-27,9,-35,-7,'#c25756',10)+dot(-36,-9,7,skin)+line(-39,-10,-44,-17,skin,4)+
    line(-36,-9,-36,-19,skin,4)+dot(-43,-26,3,cool)+dot(-34,-30,2,white),1.38,sign(q)):'';
  return glass(q)+rian+group(x,y+off,cloth,1,x>210?-1:1)+text(210,21,(q.pier?q.pier+'부두':'대기실')+'   /   창 안쪽',cool)+
    mark(210-83*sign(q),'붉은 불',wiped(q,lamp(q)))+mark(210+83*sign(q),'노란 띠',wiped(q,3));
}
const focusX=q=>X(high(q))+q.tilt*(q.tilt*sign(q)>0?32:105);
function current(q){
  const a=X(high(q)),up=q.up,b=focusX(q);
  const strokes=repeat(3,i=>{
    const x=a+(i-1)*10,y=up?(air(q)?82+9*i:43+13*i):111+5*i;
    const t=Math.max(15,Math.min(405,b+(i-1)*17));
    const style=i===1?gold:'#fce4a5';
    return path('M'+x+' 139 Q'+x+' 114 '+t+' '+y,style,2.6)+dot(t,y,2.6,style);
  });
  return '<g opacity=".82">'+strokes+'</g>';
}
function vent(q,upper){
  const a=X(upper?high(q):low(q)),y=upper?144:224,d=upper?sign(q):-sign(q);
  const tested=q.test&(upper?2:1),flow=!upper||q.lift;
  const grate=box(-34,-13,68,26,'#748b96',4)+box(-31,-10,62,20,navy,3)+
    repeat(3,i=>line(-28,-6+i*6,28,-6+i*6,upper&&q.phase==='fan'?gold:'#9fb7c0',2));
  let s=grate;
  if(!upper||q.lift&&q.phase==='slide')s+=repeat(3,i=>group(-15+i*15,-8,path('M0 1C-12 -6 10 -10 0 -16',gold,2.5)));
  if(tested){
    s+=dot(-25,0,9,flow?mint:gold)+path('M-29 -1L-26 3L-21 -4',navy,2.5);
  }
  return group(a,y,s,1,d);
}
function coat(q){
  const d=sign(q),a=X(high(q)),off=q.slide*42,blue='#128aa3';
  const hook=path('M0 8Q-10 0 -1 -4Q5 -5 3 4L0 10',gold,3);
  let s=line(a-12*d,112,a+94*d,112,'#ab7956',5)+group(a+84*d,112,hook)+group(a+d*off,112,hook);
  const cuff=q.lift?[-22,17]:[-3-off,32];
  const jacket=path('M-16 14L-6 9H8L19 14L30 49L20 53L16 42L20 80Q0 85 -19 79L-13 33Z','#0b5f7f')+
   path('M-15 17L-3 13L11 15L15 74L-16 73Z',blue)+path('M-15 17L-5 29L9 21L17 16Q12 -1 -5 7Z','#64c9cf')+
   line(0,23,0,74,cool,2)+line(-14,65,13,65,gold,4)+
   path('M-13 23L'+cuff.join(' '),'#074e72',19)+path('M-13 23L'+cuff.join(' '),blue,14)+
   group(...cuff,box(-11,-6,20,13,gold,2)+box(-10,-2,18,5,navy,1));
  return s+group(a+d*off,112,jacket,1,d);
}

function gloves(x,y,k=1){
  const mitten=path('M-6 8L-7 -3Q-6 -13 2 -9Q6 -7 5 0Q10 -4 10 0L5 8Z',red)+line(-6,8,4,8,white,3.5);
  return group(x,y,group(-7,0,mitten)+group(8,1,mitten,1,-1),k);
}
function mirror(foggy){
  const edge=line(0,29,0,10,mint,7)+dot(0,0,18,navy)+dot(0,0,16,mint);
  if(foggy)return edge+dot(0,0,13,'#97adbb')+path('M-8 -5L-3 -10M-9 3L3 -9',cool,2)+
    path('M6 0Q11 8 6 8Q1 8 6 0',cool)+dot(-5,6,1.5,white);
  return edge+dot(0,0,13,white)+dot(0,-2,11,skin)+path('M-11 -6Q-3 -19 10 -7L6 -5L0 -8L-6 -5Z',navy)+
    dot(-5,0,5,navy)+dot(5,0,5,navy)+dot(-5,0,3,cool)+dot(5,0,3,cool)+line(-2,8,2,8,'#a05d3c',1.5);
}
function person(id,facing=1,working=false){
  const rian=id===1,min=id===2,coat=rian?'#c25756':min?'#48a996':'#db9b47';
  const hair=rian?'#6b3734':min?'#2b3842':'#293348';
  let s=line(-8,43,-9,52,navy,10)+line(8,43,9,52,navy,10)+
    path('M-14 11Q0 2 13 10L18 43Q1 49 -17 42Z',coat)+line(3,15,3,43,white,2)+
    dot(0,-3,18,hair)+(min?dot(-16,-7,10,hair):'')+dot(1,0,15,skin)+
    path('M-16 1Q-18 -21 1 -21Q17 -21 17 -4Q8 -6 6 -12Q1 -6 -7 -5L-13 6Z',hair)+
    dot(-3,0,1.8,navy)+dot(10,0,1.8,navy)+line(3,7,7,7,'#984b40',1.4)+
    line(-12,13,12,14,rian?'#f0a68b':min?gold:'#fadd6e',7)+line(-12,19,-17,34,coat,9)+dot(-17,35,4,skin);
  if(!working&&(rian||min))s+=line(12,19,16,34,coat,9)+dot(16,35,4,skin);
  if(!rian&&!min)s+=path('M-14 -4H1L2 3Q-4 7 -9 3L-10 -4M1 -2H4V-4H15L14 3Q9 6 5 3L4 -2',navy,1.7);
  return group(0,0,s,1,facing);
}
function room(q){
  const d=sign(q),a=X(high(q)),b=X(low(q)),x=X(q.x),y=144+40*q.y;
  const test=q.phase==='test',moving=q.phase==='slide',fan=['fan','find'].includes(q.phase);
  const hold=q.phase==='share',reach=test?y:moving?(q.lift?129:144):fan?145:hold?203:180;
  const face=q.x<4?-1:q.x>4?1:d;
  let s=box(0,0,420,250,'#263c53')+box(0,127,420,117,'#425a69')+box(0,235,420,41,'#172b3c')+glass(q);
  s+=vent(q,false)+vent(q,true)+coat(q);
  const r=X(4-4*d),m=moving?x+37*d:X(4+4*d)+10*d;
  s+=box(r-35,219,70,15,'#946545',4)+group(r,180,person(1,d,true)+line(14*d,19,2*d,27,'#c25756',10)+dot(1*d,27,5,skin),.91)+text(r,254,'리안',white,15);
  s+=group(m,moving?152:201,person(2,-d,moving),moving?1:.81)+text(m,moving?229:263,'민서',white,15);
  if(moving)s+=line(m-12*d,172,m-20*d,148,'#47ac98',9)+line(m-20*d,148,x+10*d,124,'#47ac98',9)+dot(x+10*d,122,6,skin);
  s+=box(b-26,186,52,6,'#bf956c',2);
  if(!hold)s+=gloves(b,174,1.14);
  if(fan||hold||q.phase==='gloves')s+=current(q);
  s+=text(b,260,test&&(q.test&1)?'바닥 맑음':'바닥',gold,15)+text(a,260,test&&(q.test&2)?'창 밑 흐림':'창 밑',cool,15);
  const handX=moving?(q.lift?x-22*d:a-3*d):hold?x-14*d:x,handY=test?y+9:reach;
  const hero=handX-face*37,head=Math.max(151,Math.min(182,handY-14));
  s+=group(hero,head,person(0,face),.98)+line(hero+10*face,head+18,handX,handY,'#fdc268',11)+dot(handX,handY,6,skin);
  if(test)s+=group(x,handY-24,mirror(q.fog||q.last===2));
  if(hold)s+=gloves(handX,handY,1.06);
  s+=dot(handX,handY,6,skin);
  if(moving||q.phase==='find'||hold||q.phase==='gloves'){
    s+='<circle cx="'+handX+'" cy="'+handY+'" r="13" stroke="'+mint+'" stroke-width="2.6" fill="none"/>';
  }
  const note=test?'손거울' : moving?(q.lift?'소매가 빠졌다':q.slide?'걸린 소매':'젖은 우비'):
    fan?(air(q)?'맑아졌다':q.up?'위쪽 바람':'아래 바람'):'장갑';
  s+=text(210,261,note,mint,note.length>7?14:16);
  return s;
}
function farewell(q){
  const d=sign(q),a=210-59*d,b=210+59*d;
  return glass(q)+box(53,151,314,75,'#576c78',13)+box(49,212,322,26,'#9f7051',8)+
    group(a,161,person(1,d,true),1.43)+group(b,161,person(0,-d),1.43)+
    line(a+16*d,189,205,196,'#c25756',16)+line(b-16*d,189,q.hand?218:b-18*d,q.hand?194:214,gold,15)+
    dot(q.hand?218:b-19*d,q.hand?194:216,9,skin)+gloves(206,193,1.31)+
    text(a,262,'리안',white,17)+text(b,262,'겨울',white,17);
}
function scene(q){
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 276" role="img" aria-label="'+goal(q)+'">'+
    box(0,0,420,276,navy)+ (q.phase==='wipe'?wipeScene(q):q.phase==='done'?farewell(q):room(q))+'</svg>';
}
function view(q){
  return {scene:scene(q),goal:goal(q),hint:hint(q),line:q.warn||q.line,buttons:actions(q)};
}
export const sixthNight={day:6,title:'빨간 불이 사라졌다',place:'부두 대기실',offer:'흐려진 창 살피기',
  start,view,act,closing:q=>({scene:scene(q),line:q.line})};
