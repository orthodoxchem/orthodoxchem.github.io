// 고가교 북쪽 점검소. 낮에 지나온 쪽과 이번에 맡은 역할만 기억한다.
// 바닥 레일의 홈은 다섯 개. 두 사람은 같은 높이를 맞추지 않는다.
// 소매 쪽 하중을 먼저 고정핀으로 넘겨야 반대쪽을 받칠 수 있다.
const near=q=>q.door?4:0;
const palm=q=>4-near(q);
const nextTo=q=>q.door?1:3;
const side=q=>q.door?'오른쪽':'왼쪽';
const there=q=>q.door?'왼쪽':'오른쪽';
const support=q=>q.pins?nextTo(q):near(q);
const secure=q=>q.pins===2||q.pins===1&&q.slot===near(q);
const ready=q=>q.slot===support(q);
function start(run={}){
  const route=run.facts?.['2-5']?.fact;
  return {v:1,door:route==='cargoDoor',board:route==='cargoBoard',meal:run.pick===1,
    slot:2,folded:route==='cargoDoor',up:false,pins:0,take:false,pull:false,free:false,msg:'wind'};
}
function voice(q){
  switch(q.msg){
    case 'wind':return '돌풍에 차양이 기울며 도윤의 소매가 걸렸다. 손난로가 바닥에 떨어졌다. 리안 “당기지 마! 내가 받칠게.”';
    case 'tug':return '도윤이 팔을 당기자 차양도 따라 내려왔다. 리안 “당기지 마! 이쪽도 밀려!”';
    case 'caught':return '민서 “리안이 손을 빼면 끝이 떨어져. 받침을 저 손 바로 옆에 대 줘.”';
    case 'see':return q.door?'민서 “화물고 문에서 본 파란 빗금이야. 받침을 펼쳤어. 저쪽으로 밀어 줘.”':
      q.board?'도윤 “저 노란 거, 낮에 밑판 뺄 때 잡은 손잡이랑 같아. …이번엔 내가 못 잡겠어.”':
      '민서 “도윤이 소매 봐. 저쪽부터 받쳐야 해.”';
    case 'move':return q.pins?
      (ready(q)?'리안 “여기! 내 손 옆에 빈 자리가 하나 있어.”':'민서 “다음 핀은 리안이 잡고 있는 끝에 꽂아야 해.”'):
      (ready(q)?'도윤 “내 쪽 끝에 딱 닿겠어.”':'민서 “소매가 팽팽해. 도윤이 서 있는 쪽을 먼저 받치자.”');
    case 'tilt':return !q.pins?'도윤 “더 끼어! 거기만 들면 내 쪽으로 기울어.”':'리안 “여긴 그대로 무거워. 내 손 옆까지 받침을 옮겨 줘.”';
    case 'palm':return '리안 “내 손이 저 구멍을 가리고 있어. 옆에 있는 빈 홈을 써 줘!”';
    case 'lift':return q.pins?'리안 “받침이 닿았어. 손 떼도 돼?”':'도윤 “헐거워졌어! …아직 팔 안 뺄게.”';
    case 'low':return q.meal?'겨울 “도윤아, 낮에 네가 챙겨 준 거 먹길 잘했다. 다시 해 볼게.”':
      '겨울 “리안아, 낮에 물길도 네가 막았잖아. 이젠 내가 받칠게.”';
    case 'first':return '민서 “첫 핀 들어갔어. 받침을 내려 봐. 이쪽이 버티나 보자.”';
    case 'held':return '도윤 “어, 받침을 뺐는데 안 내려와! 리안아, 이제 네 쪽으로 간다!”';
    case 'hand':return '민서 “멈춰! 리안이 손이 핀 구멍을 덮고 있어.”';
    case 'take':return '겨울 “리안아, 먼저 놔도 돼. 내가 받칠게.” 리안이 손을 뺐다.';
    case 'again':return '리안 “잠깐, 아직 핀 안 꽂았어!” 리안이 다시 차양을 받쳤다.';
    case 'second':return '민서 “둘 다 걸렸어. 받침을 내려도 소매가 안 당겨지나 봐.”';
    case 'stable':return '도윤이 어깨를 내렸다. 차양은 그대로 있고, 소매 끝에 손가락이 들어갈 틈이 생겼다.';
    case 'free':return '도윤이 팔을 빼냈다. 민서가 떨어진 손난로를 주웠다. “둘 다 손이 얼음이야. 누구한테 먼저 줄까?”';
    default:return '';
  }
}
function goal(q){
  if(q.free)return '손난로를 먼저 건넬 사람 고르기';
  if(q.folded)return '파란 빗금이 있는 받침 펴기';
  if(q.pins===2)return q.up?'↓ 받침을 내려 두 핀 확인하기':'느슨해진 소매 빼기';
  if(secure(q)&&q.up)return '↓ 받침을 내려 첫 핀에 무게 넘기기';
  if(q.up&&!ready(q))return '↓ 받침을 내리고 자리 바꾸기';
  if(q.take)return '민서와 두 번째 핀 꽂기';
  if(!q.up&&ready(q))return '↑ 받침을 띄워 무게 받기';
  if(q.pins)return q.up?'리안이 손을 뺄 자리 만들기':'리안의 손 옆을 받치기';
  return q.up?'민서와 첫 핀 꽂기':'도윤의 소매가 걸린 쪽 받치기';
}
function hint(q){
  if(q.free)return '한 명에게 먼저 건네면 둘이 손난로를 나눠 써.';
  if(q.folded)return '화물고 문과 같은 빗금이 있어. 받침 펴기를 누르고 좌우로 밀어 봐.';
  if(q.pins===2)return q.up?'아래 화살표로 두 핀이 버티는지 확인해.':'이젠 차양이 움직이지 않아. 소매를 고리에서 빼 줘.';
  if(q.up&&secure(q))return '첫 핀이 걸려 있어. 아래 화살표로 받침만 내리면 다른 쪽으로 밀 수 있어.';
  if(q.up&&!ready(q))return '받침이 닿은 채로는 못 움직여. 아래 화살표로 내리고 다시 밀어 봐.';
  if(q.up)return q.pins&&!q.take?'리안이 손을 빼야 핀 구멍이 보여. 손 빼기부터 눌러.':'구멍이 비었어. 핀을 끼워 차양을 고정해.';
  if(ready(q))return '이 자리에서 위 화살표로 받침을 띄워 차양 밑에 대 봐.';
  return q.pins?'리안의 손은 '+there(q)+' 끝에 있어. 그 바로 안쪽, 끝에서 두 번째 홈에 받침을 놓고 띄워.':
    '도윤의 소매와 눈이 쌓인 쪽을 봐. '+side(q)+' 맨 끝 홈까지 받침을 밀고 띄워.';
}
function buttons(q){
  if(q.first)return Array(6).fill(null);
  if(q.free)return [null,null,null,null,'도윤에게','리안에게'];
  if(q.folded)return [null,null,null,null,'소매 확인','받침 펴기'];
  if(q.pins===2)return [null,null,q.up?'↓':null,null,q.up?null:'소매 빼기',null];
  if(q.up)return [null,null,'↓',null,secure(q)?null:'핀 꽂기',q.pins&&!q.take&&!secure(q)?'손 빼기':null];
  return [secure(q)?null:'↑',q.slot<4?'→':null,null,q.slot?'←':null,q.pins?'소매 보기':'소매 확인',q.pins||q.door?null:'받침 보기'];
}
function act(q,i){
  if(!Number.isInteger(i)||!buttons(q)[i])return {done:false};
  if(q.free){
    const d=i===4;
    q.first=d?'dy':'ri';
    return {done:true,result:{
      fact:d?'sleeveFirst':'braceFirst',
      memory:d?'민서가 도윤의 손에 손난로를 쥐여 줬다. 도윤은 차양을 받치던 리안의 손을 끌어와 함께 감쌌다.':
        '민서는 리안이 차양을 받쳤던 손에 손난로를 올렸다. 리안이 빈손으로 도윤까지 잡아당겼다. “너도 같이 녹여.”',
      morning:d?'민서가 도윤의 소매에 남은 녹 자국을 문질렀다. “오늘은 다 같이 가자.”':
        '리안이 내 손을 폈다. “어제 나, 네가 놔도 된다고 할 때까지 손이 안 펴지더라.”'
    }};
  }
  q.pull=false;
  if(i===1||i===3){
    q.slot+=i===1?1:-1;q.msg='move';
  }else if(i===0){
    if(q.slot===palm(q)){q.msg='palm';}
    else{q.up=true;q.msg=ready(q)?'lift':'tilt';}
  }else if(i===2){
    q.up=false;
    q.msg=q.pins===2?'stable':q.take?'again':secure(q)?'held':'low';
    q.take=false;
  }else if(i===5){
    if(!q.up){q.folded=false;q.msg='see';}
    else if(!ready(q))q.msg='tilt';
    else{q.take=true;q.msg='take';}
  }else if(q.pins===2){
    q.free=true;q.msg='free';
  }else if(!q.up){
    q.pull=!q.pins;q.msg=q.pins?'caught':'tug';
  }else if(!ready(q)){
    q.msg='tilt';
  }else if(q.pins&&!q.take){
    q.msg='hand';
  }else{
    q.pins++;q.msg=q.pins===1?'first':'second';
  }
  return {done:false};
}
const paper='#fff7e5',ink='#071829',mint='#73f2cd',gold='#ffd06a',ice='#b6e5ff',pink='#ff826d';
const times=(n,make)=>Array.from({length:n},(_,i)=>make(i)).join('');
const path=(d,c,w=0,f='none')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+f+'" stroke-linecap="round" stroke-linejoin="round"/>';
const line=(x,y,a,b,c,w=2)=>path('M'+x+' '+y+'L'+a+' '+b,c,w);
const box=(x,y,w,h,c,r=0,s='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="1.6"/>';
const dot=(x,y,r,c,s='none',w=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>';
const text=(x,y,s,c=paper,n=17)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+n+'" text-anchor="middle" font-weight="750">'+s+'</text>';
const group=(x,y,dir,s)=>'<g transform="translate('+x+' '+y+') scale('+dir+' 1)">'+s+'</g>';
const arm=(a,b,c,d,x,y,color,w=12,glove='#ffbb90')=>path('M'+a+' '+b+'L'+c+' '+d+' '+x+' '+y,ink,w+3)+
  path('M'+a+' '+b+'L'+c+' '+d+' '+x+' '+y,color,w)+dot(x,y,w*.48,glove,ink,1.3);
function pupil(x,y,dir,id,calm){
  const min=id==='min',dy=id==='dy',coat=min?'#e89354':dy?'#3986b5':'#42a58c',hair=min?'#622e35':dy?'#202e4b':'#402d42';
  const pants='#21395a';
  let s=line(-8,61,-12,85,ink,14)+line(7,61,12,85,ink,14)+line(-8,61,-12,85,pants,10)+line(7,61,12,85,pants,10);
  for(const a of [-12,12])s+=box(a-7,82,19,9,'#14253a',4,'#829fb6');
  s+=path('M-20 61L-17 31Q-17 17 -5 16L9 16Q18 18 18 35L20 61Q0 69 -20 61Z',ink,2,coat)+
    path('M-9 17L1 38L12 17Z',ink,1,'#fff6e7')+line(1,38,1,62,ink,1.5)+
    line(-16,55,-10,51,'#a9c0d2',2)+line(16,55,10,51,'#a9c0d2',2);
  if(min)s+=path('M-10 -9Q-28 -15 -27 4L-29 21Q-17 21 -12 4Z',ink,1.6,hair);
  s+=dot(0,0,18.7,'#ffbd94',ink,2)+dot(-15,5,5,'#e19a81')+
    path('M-17 6L-21 -1Q-23 -20 -5 -22Q14 -26 21 -7L9 -10L15 -4L1 -8L-8 -2L-7 -8Z',ink,1.6,hair)+
    path('M-17 -8Q-10 -20 2 -17',min?'#a75b4f':'#5b536c',2.4)+
    dot(1,1,1.9,ink)+dot(13,.2,1.65,ink)+path('M-3 -5L4 -4M11 -5L16 -7',hair,1.4)+
    path(calm?'M5 9Q9 13 13 8':'M5 10Q8 7 12 10',hair,1.6);
  if(min)s+=path('M-9 18L12 44L-13 52L-17 42Z',ink,1.3,'#dfede6')+line(-11,45,8,42,'#f4f3e9',6);
  else s+=arm(-12,27,-23,40,-14,55,coat,10);
  return group(x,y,dir,s);
}
function background(){
  let s='<defs><linearGradient id="nw2sky" x2="0%" y2="100%"><stop stop-color="#162942"/><stop offset=".7" stop-color="#396382"/><stop offset="1" stop-color="#122939"/></linearGradient></defs>'+
    box(0,0,420,286,'url(#nw2sky)',14)+dot(201,36,23,'#446482')+dot(201,36,19,'#9ad0e1')+dot(193,30,17,'#364f69');
  for(let i=0;i<2;i++)s+=path('M0 '+(125+i*44)+times(11,k=>'L'+(k*42)+' '+(93+i*44+(k*29%49)))+'V232H0Z','none',0,i?'#20374d':'#29465d');
  for(let i=0;i<29;i++)s+=line((i*43+17)%401,(i*71+46)%196,(i*43+17)%401+3,(i*71+46)%196-2,'#729dba',1.5);
  s+=path('M250 39h25q13 0 12 -8q-2 -9 -12 -2M232 46h40M26 95h26q11 0 9 -9q-2 -7 -10 -3','#a8d3eb',2.2);
  for(let k=0;k<2;k++)s+=line(0,177+k*23,420,177+k*23,'#7290a0',4);
  s+=times(10,k=>line(k*51,177,k*51,235,'#506d83',3))+box(0,231,420,25,'#42637e')+line(0,232,420,232,ice,2);
  return s;
}
function scene(q){
  // 안쪽 작도는 도윤이 왼쪽에 있는 경우를 기준으로 한다. 글자는 실제 진행 방향으로 다시 쓴다.
  const u=q.door?4-q.slot:q.slot,x=110+50*u;
  const good=q.up&&ready(q),wrong=q.up&&!ready(q)&&!secure(q);
  const a=q.pins||good?78:q.pull?125:wrong?121:110;
  const b=q.pins===2||q.pins===1&&good?78:!q.pins&&wrong?78:95;
  const at=t=>a+(b-a)*(t-110)/200;
  const sideX=v=>q.door?420-v:v;
  const freed=q.take||q.pins===2;
  const leftColor=q.pins?mint:q.up&&good?gold:pink,rightColor=q.pins===2?mint:q.take?gold:ice;
  const tag=q.free?'소매 빠짐':q.pins===2?'하중 분산':wrong&&q.pins?'무게 쏠림':q.pull||wrong?'소매 당김':q.take?'손 뗌':q.pins?'한쪽 고정':'소매 걸림';
  const title='점검소 차양. '+side(q)+' 도윤, '+there(q)+' 리안. '+tag+'. 핀 '+q.pins+'개. 왼쪽부터 '+(q.slot+1)+'번째 홈의 받침은 '+(q.up?'올라와 있다.':'내려와 있다.');
  let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 286" role="img" aria-label="'+title+'" font-family="Malgun Gothic, sans-serif">'+background();
  let t='';
  // 뒤쪽 고정 기둥. 잠금 구멍은 양쪽 모두 같은 높이에 있다.
  for(const dx of [110,310]){
    t+=box(dx-10,56,20,180,'#35546a',3,ink)+box(dx-5,57,5,172,'#829daf')+
      times(6,k=>dot(dx,103+k*20,2.5,ink))+box(dx-15,227,30,8,ink);
  }
  const beam='M86 '+(at(86)-12)+'L334 '+(at(334)-12)+'V'+(at(334)+10)+'L86 '+(at(86)+10)+'Z';
  t+=path(beam,ink,2.4,'#54768d')+line(87,at(87)-10,333,at(333)-10,'#94c9e1',3)+
    times(9,k=>dot(126+21*k,at(126+21*k),2.6,'#15334a'))+
    path('M87 '+(at(87)-11)+'q3 -14 20 -12q15 -18 29 -7Q151 '+(at(151)-39)+' 166 '+(at(166)-17)+'L204 '+(at(204)-12)+'L87 '+(at(87)-11)+'Z','#a2cce4',1.8,'#e3f5fa');
  // 하중과 고정 방향은 화살표와 잠금핀의 모양으로도 구별한다.
  for(const [h,y,color,set] of [[110,a,leftColor,q.pins>=1],[310,b,rightColor,q.pins===2]]){
    t+=line(h,78,h,y,ink,2)+dot(h,78,9,ink,color,3)+dot(h,y,6,set?mint:ink,color,2.5);
    if(set)t+=path('M'+(h-6)+' 78l4 4 9 -10',ink,3);
  }
  if(!q.pins)t+=path('M137 39v14m-6 -5l6 6 6 -6',pink,3.2);
  if(q.board&&!q.pins)t+=line(162,at(162)-4,183,at(183)-4,gold,5);
  if(q.door&&!q.pins)t+=times(3,k=>path('M'+(160+8*k)+' '+(at(160+8*k)-5)+'l-5 10',ice,3.4));
  // 도윤은 소매가 걸린 손을 펴 둔다. 반대쪽을 잘못 들면 붉은 실밥이 팽팽해진다.
  const dy=q.free?45:44,cy=144;
  t+=pupil(dy,cy,1,'dy',q.free);
  const hook=at(89)+14;
  t+=path('M89 '+(at(89)+8)+'v8q0 9 -8 4',gold,4);
  if(q.free)t+=arm(55,170,66,194,82,184,'#3986b5');
  else{
    const slack=q.pins||good,endY=hook+(slack?29:9);
    t+=arm(54,cy+27,70,cy+27,82,endY,'#3986b5',13)+
      path('M78 '+(endY+5)+'Q'+(slack?62:76)+' '+(hook+7)+' 84 '+(hook+5),slack?'#7fcafa':pink,5)+
      dot(84,hook+5,5,'none',gold,2.5);
    if(wrong&&!q.pins||q.pull)t+=path('M67 '+(hook-1)+'l7 4M66 '+(hook+13)+'l7 -4',pink,2.8);
  }
  t+=pupil(375,144,-1,'ri',freed);
  const ry=freed?156:b+7;
  t+=freed?arm(363,170,345,192,335,176,'#42a58c'):arm(363,170,341,133,310,ry,'#42a58c',13);
  if(!freed)t+=path('M303 '+ry+'h17',paper,3);
  // 다친 왼팔은 고정하고 오른손으로만 핀을 넣는다.
  const mr=q.pins>0&&u!==0;
  const mx=q.free?190:mr?(u===3?222:258):(u===1?194:158);
  t+=pupil(mx,144,mr&&!q.free?1:-1,'min',q.free);
  if(q.free)t+=arm(mx-13,169,157,188,142,177,'#e89354',11)+box(125,166,22,24,gold,4,ink)+path('M132 185l4 -7 -4 -6','#ae5328',2);
  else{
    const armed=good&&!secure(q)&&(!q.pins||q.take),flip=mr?1:-1;
    const hand=mr?275:132;
    if(armed)t+=line(mr?310:110,78,hand,126,gold,3)+dot(hand,126,7,'none',gold);
    t+=arm(mx+flip*11,169,mx+flip*26,armed?154:184,armed?hand:mx+flip*30,armed?130:166,'#e89354',10);
  }
  // 겨울이 띄우는 한 대의 이동 받침. 윗면이 차양 밑면과 맞닿은 뒤에는 밀 수 없다.
  const py=q.up?at(x)+10:203,pad=q.up?(wrong?pink:mint):gold;
  t+=line(100,240,320,240,ink,7)+line(100,239,320,239,'#8caac0',2)+
    times(5,k=>dot(110+k*50,240,4,ink,k===u?gold:ice,1.5));
  if(q.up){
    t+=box(x-9,py+4,18,219-py,'#405d6e',2,ink)+box(x-5,py+5,5,215-py,pad,1)+
      times(5,k=>line(x+3,py+15+k*17,x+6,py+15+k*17,ice,1.5));
  }
  t+=(q.folded?box(x-19,216,38,12,ice,3,ink):box(x-19,py,38,10,pad,3,ink))+
    box(x-20,214,40,18,q.folded?'#2776ae':'#c88933',4,ink)+
    line(x-13,219,x+13,219,gold,3)+dot(x-12,233,5,ink,ice,1.5)+dot(x+12,233,5,ink,ice,1.5);
  if(q.folded)t+=times(3,k=>path('M'+(x-10+k*10)+' 217l-5 12',ice,3.4));
  if(q.up)t+=path('M'+(x-25)+' 210q-15 -20 0 -38M'+(x+25)+' 210q15 -20 0 -38','#beafff',2.5);
  if(!q.pins&&q.pull)t+=path('M74 134v19m-5 -6l5 7 5 -7',pink,2.6);
  s+=group(q.door?420:0,0,q.door?-1:1,t);
  s+=box(12,10,109,28,'#0e2334',12)+text(66,30,tag,q.pins===2?mint:q.pins?gold:pink,16)+
    box(297,10,111,28,'#0e2334',12)+text(352,30,'고정핀 '+q.pins+'/2',q.pins===2?mint:paper,16)+
    box(0,247,420,39,'#0b1f32',8)+text(sideX(44),273,'도윤',ice)+text(sideX(375),273,'리안',mint)+
    text(210,273,q.free?'민서가 주운 손난로':(q.door?'접이 받침':'이동 받침')+'  ·  '+(q.slot+1)+'번 홈',gold);
  return s+'</svg>';
}
function view(q){
  return {scene:scene(q),goal:goal(q),line:voice(q),hint:hint(q),buttons:buttons(q)};
}
function closing(q){
  const d=q.first==='dy',coat=d?'#3986b5':'#42a58c',other=d?'#42a58c':'#3986b5';
  let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 286" role="img" aria-label="두 핀이 걸린 차양 아래, '+(d?'도윤이 리안':'리안이 도윤')+'의 손을 손난로 위로 끌어당겼다.">'+background();
  for(const h of [44,376])s+=box(h-9,26,18,208,'#35546a',3,ink)+box(h-5,29,4,201,'#829daf');
  s+=box(24,35,372,21,'#54768d',3,ink)+line(28,39,391,39,'#94c9e1',3)+
    path(q.door?'M239 35q20 -21 40 -18q8 -16 37 -7q31 -10 45 25Z':'M59 35q14 -35 45 -25q29 -9 37 7q20 -3 40 18Z','#a2cce4',1.8,'#e3f5fa');
  for(const h of [44,376])s+=dot(h,45,10,mint,ink,2)+path('M'+(h-5)+' 45l4 4 8 -9',ink,3);
  s+='<g transform="translate(-72 -73) scale(1.35)">'+
    pupil(119,139,1,'min',true)+arm(132,166,144,185,159,172,'#e89354')+
    pupil(197,139,1,q.first,true)+pupil(276,139,-1,d?'ri':'dy',true)+
    '<g opacity=".13">'+dot(237,178,36,gold)+dot(237,178,24,gold)+'</g>'+
    box(227,162,20,24,gold,4,ink)+path('M234 177l3 -6 -3 -5','#ae5328',2.2)+
    arm(264,165,257,190,244,177,other,13)+arm(209,165,219,190,231,178,coat,13)+
    path('M233 157q-4 -5 0 -9m7 9q-4 -5 0 -9',gold,2)+'</g>';
  return {scene:s+'</svg>'};
}
export const secondNight={day:2,place:'고가교 북쪽 점검소',title:'먼저 놔도 돼',offer:'도윤의 소매 풀어 주기',repeat:false,start,view,act,closing};
