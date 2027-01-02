// 병원 가족 대기실 공중전화 부스. 바깥 자석은 유리 너머 철제 고리를 따라 판을 올린다.
// 판은 안내 홈을 따라 위아래로만 움직인다. 중간 턱이 열려 있을 때 자석을 떼면 판이 다시 내려간다.
const names=['위','오른쪽','아래','왼쪽'];
const dx=[0,1,0,-1],dy=[-1,0,1,0];
const first=q=>q.mark==='우산'?4:0;
const side=x=>x===4?'오른쪽':'왼쪽';
const bolts=q=>[[first(q),1],[4-first(q),3],[first(q)===0?1:3,2]];
const screw=(q,x,y)=>bolts(q).some(([i,j])=>x===i&&y===j);
const handle=(q,x,y)=>(x===0||x===4)&&q.level===y;
const holding=q=>q.touch==='hold';
function start(run={}){
  const note=run.facts?.['9-6']?.fact;
  return {v:1,phase:'booth',mark:note==='rainNote'?'우산':note==='waveNote'?'파도':'',
    x:2,y:4,level:4,touch:'far',brace:false,bag:false,who:'',warn:'',
    line:'민서가 공중전화 부스에 들어갔다. 전화는 먹통이다. 수화기를 내려놓은 민서가 유리에 대고 입을 달싹인다.'};
}
function buttons(q){
  const one=(e,f)=>[null,null,null,null,e||null,f||null];
  const either=(a,d)=>[null,d,null,a,null,null];
  if(q.phase==='booth')return one('유리 너머 보기');
  if(q.phase==='piece')return either('민서 손 보기','가방 건네기');
  if(q.phase==='board')return one('자석 집기');
  if(q.phase==='read')return one('도윤 불러 세우기');
  if(q.phase==='answer')return either('내가 쓰기','도윤에게 펜 주기');
  if(q.phase==='reply')return one('답 보여 주기');
  if(q.phase!=='lift')return one();
  if(q.touch==='stuck')return one(null,'자석 떼기');
  const carry=holding(q);
  let use=carry?(q.level===2&&!q.brace?'민서가 받치기':q.level===0?'글 읽기':null):'자석 대기';
  return [...names.map((label,i)=>{
    if(carry&&dx[i])return null;
    const x=q.x+dx[i],y=q.y+dy[i];
    return x<0||x>4||y<0||y>4?null:label;
  }),use,q.touch!=='far'?'자석 떼기':null];
}
function guide(q){
  const a=side(first(q)),b=side(4-first(q));
  if(q.phase==='booth')return ['민서가 무슨 말을 하는지 보자.','수화기는 내려놨어. 유리 안쪽에 종이 한 장이 있어.'];
  if(q.phase==='piece')return ['보이는 글은 세 글자뿐이다.','마지막 말을 보려면 민서가 가리키는 곳을 보자.'];
  if(q.phase==='board')return ['바깥 자석으로 안쪽 필담판을 올리자.','안쪽 손잡이가 빠졌어. 문틀에 붙어 있는 동그란 자석을 써 보자.'];
  if(q.phase==='read')return ['가려진 앞뒤까지 도윤에게 보여 주자.','민서가 쓴 문장을 끝까지 읽어 봐.'];
  if(q.phase==='answer')return ['누가 먼저 답을 쓸까?','겨울이나 도윤이 직접 자기 말로 민서에게 답할 수 있어.'];
  if(q.phase==='reply')return ['종이에 쓴 답을 민서에게 보여 주자.','글씨가 민서 쪽을 향하게 종이를 돌려 주자.'];
  if(q.phase!=='lift')return ['함께 자리 잡기',''];
  if(q.touch==='stuck')return ['나사에서 자석을 떼자.','F로 떼고 움직이면 나사를 지나갈 수 있다.'];
  if(q.level===0)return ['필담판을 올렸다. 문장을 읽자.','자석을 떼지 말고 E로 글을 읽자.'];
  if(q.level===2&&!q.brace)return ['민서가 가운데 턱을 닫을 수 있다.','E로 민서에게 받쳐 달라고 하자. 자석을 먼저 떼면 판이 내려간다.'];
  if(q.brace&&q.level===2&&holding(q)&&q.x===first(q))return ['다른 고리로 자석을 옮기자.','턱에 걸렸다. F로 자석을 뗀 뒤 '+b+' 끝으로 가자.'];
  if(holding(q))return ['나사에 닿기 전에 판을 올리자.',q.brace?'위로 올려 맨 윗줄까지.':
    q.x===first(q)?'두 칸 위의 턱에 이르면 민서가 받칠 수 있어.':'바로 위에 나사가 있다. F로 떼고 '+a+' 고리에서 먼저 올리자.'];
  const target=q.brace?4-first(q):first(q);
  return ['양끝의 빈 고리 중 하나에 자석을 대자.',(q.brace?'이번엔 '+b:'먼저 '+a)+' 끝으로 가자. '+
    (q.y!==q.level?'판과 같은 높이로 이동한 뒤 E.':q.x===target?'여기서 E로 고리를 잡자.':'나사 위에서는 자석을 떼고 지나가자.')];
}
function drop(q){
  const h=q.brace?2:4,fall=q.level<h;
  q.level=h;
  return fall?(q.brace?'판이 중간 턱에 걸렸다.':'판이 맨 아래로 떨어졌다.'):'';
}
function place(q){
  if(screw(q,q.x,q.y)){
    q.touch='stuck';q.line='딱. 유리 바깥 나사에 자석이 먼저 붙었다. '+drop(q);return;
  }
  if(handle(q,q.x,q.y)){
    q.touch='hold';
    q.line=side(q.x)+' 고리가 유리에 바짝 붙었다. 자석을 위로 움직이면 판도 따라온다.';return;
  }
  q.touch='near';q.line='자석을 유리에 댔다. 동그란 쇠고리까지 끌어가 보자.';
}
function lift(q,i){
  if(i===5){
    q.touch='far';
    q.line=drop(q)||'자석을 유리에서 멀리 뗐다. 이제 나사에 붙지 않는다.';return;
  }
  if(i===4){
    if(!holding(q))return place(q);
    if(q.level===2&&!q.brace){
      q.brace=true;
      q.line='민서가 오른손으로 안쪽 턱을 닫았다. 판이 멈췄다. 이제 자석을 떼도 된다.';return;
    }
    if(!q.level){
      q.phase='read';q.line='“혼자 돌아가지 마.” 민서가 마지막 두 글자를 손가락으로 한 번 더 짚었다.';
    }
    return;
  }
  if(holding(q)&&q.brace&&q.level===2&&i===2){
    q.warn='민서가 닫은 턱이 받치고 있다. 판은 아래로 내려가지 않는다.';return;
  }
  q.x+=dx[i];q.y+=dy[i];
  if(q.touch==='far'){
    q.line=handle(q,q.x,q.y)?'쇠고리가 자석 바로 뒤에 있다. 유리에 대 볼까?':
      screw(q,q.x,q.y)?'바로 뒤에 나사가 있다. 여기서는 자석을 떼고 지나가자.':'유리와 거리를 두니 고리도 판도 움직이지 않는다.';return;
  }
  if(!holding(q)||screw(q,q.x,q.y))return place(q);
  q.level=q.y;
  q.line=q.level===0?'위쪽 넓은 유리창으로 글이 다 올라왔다.':
    q.level===2&&!q.brace?'민서가 오른손을 뻗었다. 이 높이라면 안쪽 턱을 닫아 줄 수 있다.':
    i===2?'필담판이 자석을 따라 내려왔다.':'동그란 쇠고리를 따라 필담판이 올라간다.';
}
function act(q,i){
  if(!buttons(q)[i])return;
  q.warn='';
  if(q.phase==='booth'){
    q.phase='piece';q.line='“돌아가.” 그 글자를 본 도윤이 가방을 집는다. “그래. 내가 역에 가서 찾아볼게.”';
  }else if(q.phase==='piece'){
    q.bag=i===1;q.phase='board';
    q.line=q.bag?'가방을 건네자 민서가 고개를 세차게 젓는다. 필담판 손잡이가 떨어져 있다.':
      '민서가 글 양쪽을 가리킨다. 손잡이가 빠진 필담판이 아래로 내려가 앞뒤가 가렸다.';
  }else if(q.phase==='board'){
    q.phase='lift';q.line='유리 안쪽 양끝에 쇠고리가 있다. 바깥 나사에 자석이 먼저 붙지 않게 길을 보자.';
  }else if(q.phase==='lift')lift(q,i);
  else if(q.phase==='read'){
    q.phase='answer';q.line='도윤 “나라도 가야 할 것 같았어. 저 빈칸이 자꾸 생각나서.” 민서가 종이 밑에 썼다. “네 자리까지 비면 어떡해.”';
  }else if(q.phase==='answer'){
    q.phase='reply';q.who=i===1?'doyun':'winter';
    q.line=q.who==='doyun'?'도윤이 가방을 내려놓고 적었다. “나 여기 있을게. 같이 찾자.”':
      '나는 도윤 옆에 앉아 적었다. “혼자 안 보낼게. 우리 아침에 넷이 같이 보자.”';
  }else if(q.phase==='reply'){
    const friend=q.who==='doyun';
    q.phase='done';q.line='민서가 문을 열고 자리를 조금 비켜 줬다. “나도 역으로 뛰어가고 싶었어.”';
    const sticker=q.mark?'부스 옆 가족 소식판 안내에 어제 사진의 '+q.mark+' 그림이 있다.':'부스 옆 안내가 가족 소식판을 가리킨다.';
    return {done:true,result:{fact:friend?'stayDoyun':'stayWinter',
      memory:friend?'도윤은 혼자 역으로 돌아가는 대신 민서 옆에 가방을 내려놨다.':'내가 둘 사이에 자리를 잡았다. 아침까지 네 사람이 같이 있기로 했다.',
      morning:(friend?'도윤이 민서 곁에서 가방을 챙겼다. ':'밤새 도윤과 나란히 앉아 있던 내가 먼저 일어섰다. ')+sticker}};
  }
  return {done:false};
}

const navy='#0c1f30',steel='#44627a',pale='#f6eedd',gold='#ffc85f',ice='#8ce9ce',red='#ff8e7a',ink='#163045';
const box=(x,y,w,h,c,r=4,stroke='none',sw=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const dot=(x,y,r,c,stroke='none',sw=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const path=(d,c,w=2,fill='none')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'" stroke-linecap="round" stroke-linejoin="round"/>';
const txt=(x,y,t,c=pale,size=17)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" font-weight="700" text-anchor="middle">'+t+'</text>';
const at=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>';
function student(x,y,id,watch=false,smile=watch){
  const girl=id==='민서',winter=id==='겨울',skin='#f6c7a6',hair=girl?'#4d2e31':winter?'#221e32':'#242d37';
  const coat=girl?'#cf7052':winter?'#4679aa':'#36817d';
  let p=girl?box(-25,-15,50,57,hair,18):'';
  p+=box(-23,19,46,51,coat,12)+path('M-9 20L0 31L10 20',pale,3)+path('M0 32v30',ink);
  p+=dot(0,-1,23,hair)+dot(0,3,19,skin)+path(girl?'M-21 -2Q-11 -20 9 -18L21 -4L11 -6L16 0L1 -9L-4 -2L-8 -7Z':
    'M-21 -2L-18 -17L0 -23L16 -19L23 -5L10 -9L14 -3L-3 -7L-10 -2L-9 -9Z',hair,2,hair);
  p+=dot(-8,4,2,ink)+dot(8,4,2,ink)+path(smile?'M-4 12q4 4 8 0':'M-4 13q4 -2 8 0',ink,1.7);
  if(winter)p+=path('M-17 1h13v7h-13zM4 1h13v7H4zM-4 3h8','#332b34',2);
  if(girl)p+=path('M18 30L-5 49',pale,10)+path('M18 26L-16 49','#ffd59e',2);
  if(watch)p+=path('M-18 34L-32 23V10',coat,10)+dot(-32,7,6,skin);
  return at(x,y,p);
}
function phone(x,y){
  let s=box(0,0,65,89,'#237978',7,'#82cbba')+box(22,9,35,15,ink)+box(24,62,30,9,navy);
  for(let i=0;i<9;i++)s+=box(25+i%3*10,31+Math.floor(i/3)*8,7,5,pale,1);
  return at(x,y,s+path('M13 13Q-2 41 12 68',ink,9)+box(7,8,11,17,navy)+box(6,58,12,17,navy)+path('M12 75Q16 111 29 89',ink,3));
}
function emblem(q,x,y){
  let p=q.mark==='우산'?path('M-13 0Q0 -20 13 0H-13M0 0V9Q0 15 6 10',gold,3):q.mark==='파도'?
    path('M-14 -3Q-8 -10 0 -3T14 -3M-14 5Q-8 -2 0 5T14 5',ice,3):path('M-12 0H12L4 -8M12 0L4 8',gold,3);
  return at(x,y,p);
}
function lobby(q){
  const done=q.phase==='done',read=['read','answer','reply'].includes(q.phase);
  let s=box(9,8,402,226,'#1a354b',7)+box(19,18,232,205,'#345c70',6,'#76a0ab')+
    box(24,23,222,29,'#132b3d')+txt(135,44,'가족 대기실   ·   공중전화',ice,16)+
    phone(39,68)+path('M125 54v164M239 53v166','#789ca8',3)+path('M130 88l21 -28m-8 27l15 -19','#86acbf',2);
  s+=box(265,20,135,44,ink,6,steel)+emblem(q,287,41)+txt(351,46,'가족 소식판',pale,15);
  if(!done){
    s+=student(183,111,'민서',q.phase==='board',false)+student(295,115,'도윤')+student(366,115,'겨울');
    s+=box(262,177,66,37,'#a45f37',6)+path('M281 176v-7h26v7',gold,4)+path('M267 193h57',gold,2);
    s+=txt(295,157,'도윤',pale,14)+txt(367,157,'겨울',pale,14);
    const msg=q.phase==='booth'?'필담판':read?'혼자 돌아가지 마':'돌아가';
    s+=box(31,172,203,39,'#102638',3)+box(37,177,191,29,pale,2)+txt(131,199,msg,ink,19);
    if(!read&&q.phase!=='booth')s+=box(37,176,55,31,steel,1)+box(170,176,58,31,steel,1);
    if(q.phase==='board')s+=dot(251,194,15,gold,navy,3)+dot(251,194,6,ink);
    if(q.phase==='answer')s+=box(34,64,200,32,pale)+txt(134,86,'네 자리까지 비면 어떡해.',ink,16);
    if(q.phase==='reply')s+=box(28,129,367,40,pale,7)+txt(211,155,q.who==='doyun'?'나 여기 있을게. 같이 찾자.':'혼자 안 보낼게. 아침에 넷이 같이 보자.',ink,17);
  }else{
    s+=box(130,55,110,162,navy,1)+box(118,60,11,163,'#84a8b4',3)+box(134,184,255,21,'#cb895c');
    const near=q.who==='doyun';
    s+=student(175,116,'민서',true)+student(256,116,near?'도윤':'겨울',true)+student(343,116,near?'겨울':'도윤');
    s+=txt(175,220,'민서')+txt(256,220,near?'도윤':'겨울')+txt(343,220,near?'겨울':'도윤');
  }
  const cap={booth:'수화기를 내려놓은 민서',piece:'앞뒤가 가렸다',board:'문틀에 붙은 둥근 자석',read:'가려진 두 글자',answer:'민서가 한 줄 더 썼다',reply:'민서에게 건넬 답',done:'민서가 자리를 내줬다'};
  return s+txt(210,260,cap[q.phase],gold,19);
}
const X=i=>62+74*i,Y=i=>51+42*i;
function apparatus(q){
  const row=Y(q.level),x=X(q.x),y=Y(q.y);
  const state=q.touch==='stuck'?'나사에 붙음':holding(q)?'고리를 잡음':q.touch==='near'?'유리에 댐':'떼고 이동';
  let s=box(8,6,404,235,'#19384e',10)+txt(103,28,'자석 · '+state,gold,17)+txt(307,28,q.brace?'중간 턱 닫힘':'중간 턱 열림',q.brace?ice:pale,17);
  for(let k=0;k<=4;k++){
    const h=Y(k);
    s+=path('M62 '+h+'H358','#305269',1.8);
    for(let j=0;j<=4;j++)s+=dot(X(j),h,3,'#6b94aa');
  }
  for(const xx of [62,358])s+=box(xx-6,37,12,195,'#122332',5,steel);
  s+=box(100,34,220,34,'#0c2234',5,'#88c4d3')+txt(210,57,'전체 글이 보이는 창','#a7d9e1',17);
  for(const xx of [21,376])s+=box(xx,123,25,25,q.brace?ice:'#5c788b',5)+
    path('M'+(xx+5)+' 129v12h15',ink,3);
  if(q.brace)s+=path('M36 153h42M342 153h42',ice,6);
  s+=box(44,row-16,332,32,'#8d7452',6,gold)+box(81,row-14,258,28,'#ffedc9',3)+
    txt(210,row+7,q.level===0?'혼자 돌아가지 마':'돌아가',ink,19);
  if(q.level!==0)s+=box(81,row-14,76,28,'#405c6b',2)+box(263,row-14,76,28,'#405c6b',2);
  for(const xx of [62,358])s+=dot(xx,row,12,navy,ice,4)+dot(xx,row,5,'#54768a');
  for(const [i,j] of bolts(q)){
    const r=Y(j),c=X(i);
    s+=at(c,r,dot(0,0,12,'#743c39',red,3)+path('M-5 -5L5 5M5 -5L-5 5',pale,3));
  }
  s+=dot(x,y,19,'none',gold,3)+dot(x+14,y-14,5,gold,navy,1.5);
  if(q.touch==='far')s+=path('M'+(x-7)+' '+(y-20)+'h14',pale,2);
  s+=dot(29,258,9,navy,ice,3)+txt(79,264,'쇠고리',ice,16)+dot(159,258,9,'#743c39',red,2)+
    path('M155 254l8 8m-8 0l8 -8',pale,2)+txt(202,264,'나사',red,16)+dot(282,258,10,navy,gold,3)+txt(345,264,'내 자석',gold,16);
  return s;
}
function scene(q){
  const lift=q.phase==='lift';
  const alt=lift?'자석 '+(q.x+1)+'열 '+(q.y+1)+'행. 판은 '+(q.level+1)+'행. 아래쪽 나사는 '+side(4-first(q))+', 위쪽은 '+side(first(q))+'.':guide(q)[0];
  return '<svg role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 278" aria-label="'+alt+'">'+
    box(0,0,420,278,navy,9)+(lift?apparatus(q):lobby(q))+'</svg>';
}
function view(q){
  const [goal,hint]=guide(q);
  return {goal,hint,line:q.warn||q.line,buttons:buttons(q),scene:scene(q)};
}
export const ninthNight={day:9,title:'가려진 두 글자',place:'병원 가족 대기실',offer:'공중전화 부스에 다가가기',
  repeat:false,start,view,act,closing:q=>({scene:scene(q),line:q.line})};
