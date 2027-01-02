// 1-5. 실제 건널판과 같은 초기 짐 위치를 쓴다. 점검 롤러의 힘은 일정하다.
// 서쪽 끝이 바닥에서 떨어지는 조건은 롤러가 만드는 돌림힘이 두 짐의 차보다 큰 경우다.
const ink='#0e2534',paper='#ffefc5',gold='#ffc15c',blue='#63bdff',mint='#77edda',rust='#ff865e',chalk='#7de4ff';
const path=(d,c,w=4)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" fill="none"/>';
const X=x=>16+34*x;
const raised=q=>q.up&&1.6*(6-q.x)>3*(6-3)-5*(7-6);
const describe=q=>q.stage===2?(q.x>=4?'민서 “잠깐. 로봇 아래에 파란 선이 휘어 있어!”':'드르륵. 찢어진 끝이 붉은 두 줄에 닿는다.'):
  q.stage===1?'민서 “아무도 없네… 다행이다. 저건 찢어진 고무야.”':
  raised(q)?'도윤 “틈이 생겼어. 끄는 소리도 멎었어!”':
  q.up?'받침의 용수철만 눌렸다. 도윤 “더 끝으로 가 볼래? 축에서 멀어지게.”':
  '발밑에서 드르륵. 늘어진 게 바닥에 닿을락 말락 한다.';
const help=q=>q.stage===2?(q.x>=4?'푸른 선이 긁힌 자국인지 불을 비춰 살피자.':'로봇을 오른쪽으로 빼고 두 자국을 비교하자.'):
  q.stage===1?'롤러를 내려 어디가 닿는지 살펴보자.':
  raised(q)?'열린 틈으로 불을 비춰 사람부터 찾자.':
  q.up?'롤러를 올린 채 낮은 쪽으로 굴려 보자.':'낮은 쪽을 롤러로 받쳐 판 밑을 보자.';

function scene({box,line,txt,dot,svg},q){
 const open=raised(q),see=q.stage===1,trace=q.stage===2,found=trace&&q.x>=4;
 const slope=open?.6:3.8,tilt=-Math.atan(slope/34)*180/Math.PI;
 const Y=x=>82+(6-x)*slope,x=X(q.x),at=Y(q.x);
 let art=box(2,2,416,264,'#132a3b','#456675',11);
 // 실제 점검로처럼 가운데는 6번 칸, 서쪽 끝부터 동쪽 끝까지 열한 칸이다.
 art+=box(9,136,402,8,'#617181',ink,2)+path('M198 135L220 83L242 135Z','#829aa6',7);
 art+=line(12,134,68,134,'#ba573e',4)+txt(218,24,'중심축',paper,15);
 art+=line(220,31,220,70,'#8fa5b1',2,'stroke-dasharray="3 5"');
 let deck=box(32,75,376,14,'#6a8494',ink,2);
 for(let j=1;j<=11;j++)deck+=line(X(j),75,X(j),80,paper,3);
 for(const [i,c,k] of [[3,gold,3],[7,blue,5]]){
   deck+=box(X(i)-24,41,48,33,c,ink,5)+txt(X(i),64,k+'kg',ink,17);
   deck+=line(X(i)-19,37,X(i)+19,37,c,3);
 }
 deck+=dot(220,82,10,'#bccdd0',ink)+dot(220,82,5,ink);
 art+='<g transform="rotate('+tilt+' 220 82)">'+deck+'</g>';
 const tip=Y(1)+7;
 art+=path('M44 '+tip+'q-4 7 5 14l5 11','#bd7656',8);
 if(!open)art+=path('M25 129l-9 -4 M27 119l-6 -7 M67 124l9 -5',rust,3);
 if(see)art+='<path d="M'+(x-12)+' 119L13 97V134H'+(x-12)+'Z" fill="#fff2a1" opacity=".49"/>';
 // 1-3의 렌즈 옆에 스프링 받침을 펴서 철판이 닿는 지점을 바꾼다.
 const r=q.up?at+11:111;
 art+=line(x,120,x,r+4,'#a7b6bd',5)+dot(x,r,5,q.up?mint:paper,ink);
 art+=box(x-15,116,30,12,gold,ink,3)+box(x-18,115,8,8,see?paper:mint,ink,2);
 for(const off of [-10,10])art+=dot(x+off,130,6,ink,paper);
 art+=txt(395,120,open?'틈이 열렸다':'드르륵…',open?mint:rust,18,'end');
 // 고무가 닿은 붉은 두 홈과 분필로 그린 푸른 곡선은 모양과 위치도 다르다.
 art+=box(10,151,400,107,'#162331','#4b7382',8);
 if(!trace){
   const lift=open?-29:0;
   art+=line(27,244,393,244,'#604840',11);
   art+=box(30,157,361,30+lift*.55,'#546877',ink,4);
   const shade=see?'#bb754e':'#070f19';
   art+=path('M123 '+(175+lift*.3)+'L158 '+(191+lift)+' 150 '+(216+lift)+' 176 '+(235+lift),shade,19);
   if(see){
     art+='<path d="M399 201L15 162V243L399 226Z" fill="#fff8a3" opacity=".14"/>';
     art+=line(99,167,190,167,'#edab68',7);
     for(const i of [112,169])art+=dot(i,167,5,'#a0bdc3',ink);
     art+=path('M157 194l15 -6 -4 9 12 4',paper,2);
     art+=txt(385,217,'판 아래가 비었다',paper,17,'end');
   }else{
     art+=txt(379,219,open?'판 아래 비추기':'말려든 게 뭘까?',paper,17,'end');
   }
   for(const i of [0,1])art+=line(99,239+i*8,198,239+i*8,rust,3);
 }else{
   for(let i=0;i<2;i++){
     art+=line(45,194+i*18,183,194+i*18,'#753828',9);
     art+=line(45,192+i*18,183,192+i*18,rust,4);
   }
   art+=txt(115,242,'평행한 두 홈',rust,16);
   if(found){
     art+=path('M234 205Q261 172 297 194T368 185',chalk,7);
     art+=path('M234 218Q261 185 297 207T368 198',chalk,5);
     for(const [a,b] of [[244,185],[311,216],[339,192],[337,197]])art+=dot(a,b,2.3,chalk);
     art+=txt(299,242,'푸른 곡선',chalk,16);
   }else{
     art+=box(228,160,160,78,ink,'#485466',8)+box(251,166,116,66,'#354956',ink,5);
     for(let i=0;i<7;i++)art+=line(257,174+i*8,358,174+i*8,ink,3);
     art+=path('M212 218q12 -13 26 -14',chalk,5);
   }
 }
 const alt=found?'바닥에 붉은 평행선 두 개와 푸른 곡선이 따로 있다.':trace?'고무가 붉은 두 홈에 닿는다. 바퀴 밑에 푸른빛이 조금 보인다.':
   see?'빛 아래 찢어진 고무와 빈 틈이 보인다.':open?'서쪽 끝이 바닥에서 떨어졌다.':'왼쪽의 늘어진 물체가 바닥에 닿는다.';
 return svg(268,art,'왼쪽 3kg은 축에서 세 칸, 오른쪽 5kg은 한 칸. 롤러는 축 왼쪽 '+(6-q.x)+'칸. '+alt);
}

export function skidScout(ui){
 const {grid,btn,note}=ui;
 let q={x:4,up:false,stage:0};
 const undo=[];
 const task={
  title:'건널판 점검 로봇',size:6,path:[2,3,5,1,0,5],feedback:'도윤 “바퀴 멎었는데… 누가 가방 끄는 소리 안 들려?”',
  get inside(){return !!q.stage;},
  get goal(){return help(q);},
  get hint(){return q.stage===2?(q.x>=4?'파란 곡선에 E로 불을 비춰 봐.':'오른쪽으로 물러나 바퀴가 가렸던 선을 비춰 봐.'):
    q.stage===1?'S로 천천히 내려. 늘어진 끝이 닿는 곳을 눈여겨봐.':
    raised(q)?'E로 틈을 비춰 봐. 소리만 듣고는 누가 있는지 몰라.':
    q.up?'롤러를 올린 채 A로 왼쪽으로 가 봐. 축에서 멀어지면 같은 힘으로도 들 수 있어.':
    raised({...q,up:true})?'지금 자리에서 W로 롤러를 올려 봐.':
    '누르는 힘이 같으면 축에서 먼 쪽을 받칠수록 잘 들려. 왼쪽으로 가서 롤러를 올려 봐.';},
  view(){
   const locked=q.stage>0;
   return note('중심축에서 왼쪽 '+(6-q.x)+'칸',q.up?(raised(q)?'롤러 · 받침':'롤러 · 눌림'):'롤러 · 아래')+
     scene(ui,q)+grid(3,[btn(2,'← 왼쪽 A'),btn(3,'올리기 W',!locked?'fl-on':''),btn(0,'오른쪽 D →'),
       btn(4,'한 수 뒤로'),btn(1,'내리기 S',q.up?'fl-on':''),btn(5,q.stage===2?'자국 E':'비추기 E','fl-warn')]);
  },
  act(i){
   task.cue=null;
   const wait=line=>{task.feedback=line;return false;};
   if(i===4){
     if(!undo.length)return wait('점검구에 들어온 자리다.');
     q=undo.pop();task.feedback=describe(q);return;
   }
   const next={...q};
   if(i===0||i===2){
     if(q.stage===1)return wait('도윤 “굴리기 전에 롤러부터 내려 줘. 내가 수레를 잡고 있을게.”');
     next.x+=i===0?1:-1;
     if(next.x<2||next.x>5)return wait((next.x<2?'앞에 늘어진 게 걸린다. ':'축에 막혔다. ')+help(q));
   }else if(i===3){
     if(q.stage===2||q.up)return wait(help(q));
     next.up=true;
   }else if(i===1){
     if(!q.up)return wait('롤러는 내려와 있다. '+help(q));
     if(q.stage===1)next.stage=2;
     next.up=false;
   }else if(q.stage===2){
     if(q.x<4)return wait('붉은 두 줄은 긁혀서 파인 홈이다. 오른쪽 바퀴 밑에도 뭔가 있다.');
     task.done=true;task.feedback='긁힌 홈 옆에 파란 분필 가루가 묻었다. 선은 짐 뒤로 이어진다.';return;
   }else if(q.stage===1)return wait(help(q));
   else if(raised(q))next.stage=1;
   else return wait('틈이 막혀 불빛이 안 들어간다. '+help(q));
   if(!raised(next)&&(raised(q)||next.up))task.cue='creak';
   undo.push(q);q=next;task.feedback=describe(q);
  }
 };
 return task;
}
