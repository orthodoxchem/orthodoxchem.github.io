// 1일 굽잇길. 드론을 직접 만지지 않는다. 아래에서 판을 받친 뒤 겨울이 부양하고 민서가 사진을 뺀다.
const ink='#0c2131',edge='#56788a',cream='#eef6ed',gold='#ffcf64',mint='#66ebca',cold='#83dfff',red='#ff9986';
const path=(d,color,w=2,fill='none')=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" fill="'+fill+
  '" stroke-linecap="round" stroke-linejoin="round"/>';
const pivot=224,deck=118,slots=[72,132,190,282],names=['물 위','돌 홈','축 옆','오른쪽'];
const lever=q=>pivot-slots[q.slot],span=q=>pivot-(q.caught?162:174);
const base=q=>q.slot===0&&q.board?174:181;
const head=q=>base(q)-[36,56,63,70][q.lift];
// 하중은 드론 한 대, 받침이 버틸 수 있는 힘은 그 무게만큼. 받침이 축에 너무 가까우면 밀려난다.
function tilt(q){
  if(!q.lift)return .13;
  return Math.min(.13,(head(q)-deck)/lever(q));
}
const level=q=>Math.abs(tilt(q))<.001;
const describe=q=>q.stage==='photo'?'사진을 건졌다':q.stage==='out'?'다리 밑이 비었다':
  q.stage==='float'?'사진 끈이 느슨하다':level(q)?'수평이 됐다':tilt(q)<0?'오른쪽이 낮다':'왼쪽이 낮다';
const canLay=q=>q.slot===0&&!q.board&&q.two;
function help(q){
  if(q.stage==='photo')return '사진 아래 문구를 읽고 리안에게 보여 주자.';
  if(q.stage==='out')return 'S로 내려놓으면 도윤이 고정쇠를 걸어 줄 거야.';
  if(q.stage==='float')return '화면 왼쪽의 사진을 따라 A로 당겨.';
  if(level(q))return '수평이야. 겨울이 드론을 띄우면 끈이 느슨해져.';
  if(q.lift)return tilt(q)<0?'낮았던 쪽이 바뀌면 받침이 너무 높다는 뜻이야.':'받침 높이는 W로 올리고 S로 내려. 두 다리가 모두 닿게 맞춰.';
  if(q.slot===0)return q.board?'W로 받침을 한 칸만 올려 봐.':
    q.two?'물 양쪽의 턱에 E로 구조판을 걸어 봐.':'여긴 바닥이 없어. 오른쪽 한 칸에 돌 홈이 있어.';
  if(q.slot===1)return '왼쪽 다리 밑이야. 받침을 올려서 판을 수평으로 만들어 줘.';
  return q.slot===2?'축에서 멀수록 같은 힘으로 들기 쉬워. A로 한 칸 더 옮겨.':'왼쪽으로 기울었어. 축을 지나 드론의 왼쪽 다리 쪽으로 옮겨.';
}
function photo({box,txt,dot,line}){
  let g=box(19,10,382,220,'#e9e4cc','#f8f8e4',6)+box(32,21,356,138,'#4c7590',ink,2);
  g+=dot(330,86,38,gold)+path('M33 128L102 46L144 92L184 49L266 118L301 79L387 124V158H33Z','#2c545e',1,'#2c545e');
  g+=box(102,83,167,73,'#c19266','#3e2c26',2)+path('M77 88L183 32L293 88Z','#572f29',6,'#974f34');
  g+=box(125,105,32,51,'#452d2a',ink,1)+box(182,95,61,57,'#5d352a','#ebc974',2);
  g+=box(193,104,39,15,mint,ink,2)+dot(211,134,8,red,ink)+line(281,67,235,108,cream,3);
  g+=box(277,36,70,29,ink,ink,4)+txt(312,57,'무전함',cream,17)+txt(210,187,'구조 요청은 산장 무전함에서',ink,21)+txt(210,214,'해가 지면 전원이 꺼집니다','#89442a',17);
  return g;
}
function draw(ui,q){
  const {box,txt,dot,line,svg}=ui;
  let g=box(1,1,418,242,ink,'#395b70',12);
  if(q.stage==='photo')return svg(244,g+photo(ui),'젖은 안내 사진. 구조 요청은 산장 무전함에서. 해가 지면 전원이 꺼집니다.');
  const x=slots[q.slot],a=tilt(q),h=head(q),foot=base(q),angle=-Math.atan(a)*180/Math.PI;
  const air=q.stage!=='brace',free=q.stage==='out',center=pivot-span(q);
  if(air||a<0)g+=txt(404,air?53:25,describe(q),air?mint:gold,17,'end');
  else g+=txt(16,24,describe(q),level(q)?mint:gold,17,'start')+
    txt(404,24,q.board?'구조판 두 장':q.map?'착륙대 도면':'물 위의 받침',cream,16,'end');
  // 물에 잠긴 구멍과 양쪽에 걸 수 있는 턱. 돌 홈에는 판 없이도 받침을 세울 수 있다.
  g+=box(14,182,390,17,'#223b4a',edge,3)+box(48,181,48,19,'#1c668a','#1c668a',0);
  for(let i=0;i<2;i++)g+=path('M46 '+(185+i*8)+'q6 -5 13 0t13 0t13 0t13 0',cold,2);
  if(q.board)for(let y=174;y<=179;y+=5)g+=box(33,y,78,4,gold,'#a87938',1);
  g+=path('M202 180L224 118L246 180Z',edge,3,'#395669');
  for(const i of [1,2,3])g+=box(slots[i]-13,183,26,8,i===1&&q.map?mint:ink,edge,2);
  if(q.map&&q.slot!==1){
    g+=path('M132 149V174M125 167L132 174L139 167',mint,3);
  }
  for(let i=0;i<4;i++){
    const col=i===q.slot?gold:i===1&&q.map?mint:'#adc5d1';
    if(i===q.slot)g+=box(slots[i]-28,203,56,27,'#483f2e',col,5);
    g+=txt(slots[i],222,i===1&&!q.map&&q.slot!==i?'발밑':names[i],col,15);
  }
  g+=txt(363,222,air?'부양 중':'받침',air?mint:gold,16);
  if(q.slot===0&&!q.board){
    g+=box(x-18,160,36,8,gold,cream,2)+line(x,169,x,181,cold,2,'stroke-dasharray="2 4"');
  }else{
    g+=box(x-17,foot-7,34,7,gold,ink,1)+box(x-7,h+14,14,foot-h-21,'#728b96',cream,2);
    g+=box(x-16,h+10,32,7,level(q)?mint:gold,ink,2);
  }
  // 판과 기체는 같은 축으로 기운다. 끈은 부양해도 판에 남는다.
  g+='<g transform="rotate('+angle+' '+pivot+' '+deck+')">';
  g+=box(37,deck,339,10,'#c68c39',gold,3)+line(44,deck,369,deck,cream,2);
  if(!free){
    g+=path('M'+(center-43)+' 116H48Q33 116 31 135',red,5);
    g+=box(11,132,43,29,cream,'#f0bc97',2)+box(16,137,33,13,'#7496a5',ink,1)+dot(40,143,4,gold);
  }
  // 사진 끈을 누른 다리 쪽으로 기체도 쏠린다. 기울기가 반대가 되면 들리는 다리도 바뀐다.
  g+='<g transform="translate('+center+' '+(air?-14:0)+') rotate('+(angle*.57)+' '+(a>=0?-47:47)+' 115)">';
  for(const i of [-1,1]){
    g+=line(23*i,81,47*i,115,'#96aeb7',6)+line(47*i-15,115,47*i+15,115,cream,5);
    g+=line(24*i,69,68*i,52,'#a5bfcb',8)+box(68*i-10,42,20,15,'#445e6f',edge,3);
    g+=line(68*i-23,41,68*i+23,41,cream,4)+dot(68*i,41,4,gold);
  }
  g+=box(-39,58,78,28,cream,'#819ba9',10)+box(-21,64,42,13,'#263d48',ink,2);
  g+=path('M0 76L10 86L0 96L-10 86Z',mint,3,ink)+'</g>';
  if(q.caught&&!air){
    g+=line(241,105,292,81,'#638ae2',14)+dot(239,105,8,'#ffcda4');
    g+=line(234,107,219,114,'#ffcda4',8)+txt(299,78,'도윤의 손',cream,16,'start');
  }
  g+='</g>'+dot(pivot,122,8,edge,cream)+dot(pivot,122,3,ink);
  if(free){g+=box(12,60,55,40,cream,gold,2)+box(17,65,45,21,'#517789',ink,1)+dot(54,74,6,gold);}
  if(!q.caught&&!air)g+=txt(351,76,'축',cream,16)+line(339,77,236,117,edge,2);
  if(air&&!free)g+=path('M102 106H54M61 100L54 106L61 112',mint,3);
  return svg(244,g,[describe(q),'받침 '+names[q.slot],q.board?'물 위에 구조판을 걸었다':'왼쪽 끝은 물이다',q.map?'축 왼쪽 두 번째 자리가 돌 홈이다':''].join('. '));
}
export function landingTray(ui,options={}){
  const map=options.pick!==1,two=(options.boards??(map?1:3))>=2;
  const initial={slot:!map&&two?0:2,lift:0,map,two,board:false,caught:false,stage:'brace'};
  const stack=[initial],read=()=>stack.at(-1);
  const first=map?'겨울 “주운 지도에 돌 홈이 그려져 있어. 초록 표시로 옮겨 볼게.”':
    two?'도윤 “왼쪽 끝은 물이야. 챙겨 온 구조판 두 장을 겹치면 받침을 세울 수 있어.”':
    '도윤 “남은 판이 모자라. 물 옆에 돌로 파인 자리가 보여.”';
  return {title:'드론 착륙대',size:6,path:[...(!map&&two?[5,3]:[2,3,3]),5,2,1,5],feedback:first,
    get goal(){
      const q=read();
      return q.stage==='photo'?'사진에서 구조 요청할 곳 찾기':q.stage==='out'?'드론 내려놓고 사진 뒤집기':
        q.stage==='float'?'민서와 끈을 왼쪽으로 빼기':level(q)?'겨울의 힘으로 드론 살짝 띄우기':'빨간 끈이 눌렸다. 받침으로 착륙대 수평 맞추기';
    },
    get hint(){return help(read());},
    act(i){
      if(this.done||!Number.isInteger(i)||i<0||i>5)return false;
      const p=read(),q={...p};
      const say=s=>{this.feedback=s;},next=s=>{stack.push(q);say(s);};
      if(i===4){if(stack.length>1)stack.pop();return say(stack.length===1?first:'한 동작 되돌렸다. '+describe(read())+'.');}
      if(p.stage==='photo'){
        if(i!==5)return say('사진을 뒤집자 산장 그림이 나왔다.');
        const support=p.board&&p.slot===0?'구조판 위에 받침을 세워 수평을 맞춘 뒤 판 두 장을 회수했다.':
          p.map?'도면의 돌 홈에 받침을 걸었다.':'바닥의 돌 홈에 받침을 걸었다.';
        this.receipt={fact:p.board&&p.slot===0?'landingBoards':'landingStone',memory:support+
          (p.caught?' 도윤이 미끄러진 기체를 받쳤다.':'')+' 민서가 사진을 빼냈다. 구조 요청은 해 지기 전 산장 무전함에서.'};
        this.done=true;return say(this.receipt.memory);
      }
      if(p.stage==='out'){
        if(i!==1)return say('민서 “내가 사진 잡았어!”');
        q.stage='photo';return next((q.board?'도윤이 고정쇠를 걸고 판 두 장을 빼냈다. ':'도윤이 고정쇠를 걸었다. ')+'민서 “뒷면에 글씨가 있어!”');
      }
      if(p.stage==='float'){
        if(i===1){q.stage='brace';return next('드론을 내리자 끈이 다시 눌렸다.');}
        if(i!==2)return say('민서 “이제 끈이 움직여!”');
        q.stage='out';return next('민서 “뺐어! 겨울아, 이제 내려놔.”');
      }
      if(i===0||i===2){
        if(p.lift)return say('받침이 판에 걸렸다. 다 내린 다음 옮기자.');
        q.slot+=i===0?1:-1;
        return q.slot<0||q.slot>3?say('레일 끝이다. 반대쪽으로만 움직일 수 있어.'):next(names[q.slot]+'에 멈췄다. '+(q.slot===1?'받침 아래가 단단하다.':q.slot===0?(q.board?'판이 받치고 있다.':'받침 아래로 물이 흐른다.'):'판이 왼쪽으로 기운 채다.'));
      }
      if(i===1){
        if(!p.lift)return say('이미 맨 아래야. 받침은 옆으로 움직일 수 있어.');
        q.lift--;return next(q.lift?'받침을 한 칸 내렸다. '+describe(q)+'.':'받침이 판에서 떨어졌다. 옆으로 옮길 수 있어.');
      }
      if(i===3){
        if(p.slot===0&&!p.board)return say('받침이 물에 빠진다. '+(p.two?'여긴 물 위라 바닥이 없어.':'판 두 장이 필요해. 돌 홈을 찾아보자.'));
        if(lever(q)<=0)return say('축 오른쪽을 들면 왼쪽이 더 내려가. 왼쪽을 받치자.');
        if(lever(q)<span(q))return say('받침이 옆으로 밀려나. 회전축에 너무 가까워.');
        if(tilt(p)<0)return say('멈춰! 이번엔 오른쪽으로 쏠려.');
        q.lift++;
        return next(level(q)?'도윤 “양쪽 다리가 닿았어! 끈이 아직 눌려 있어.”':tilt(q)<0?'오른쪽으로 기울었다. 한 칸 내려 보자.':'왼쪽이 조금 올라왔다. 한 칸 더 올려 보자.');
      }
      if(canLay(q)){
        q.board=true;return next('두 턱에 판을 겹쳐 걸었다. 이제 바닥이 생겼다.');
      }
      if(!level(q)){
        if(p.caught)return say('도윤 “아직 기울었어. 끈을 놓고 판부터 봐!”');
        q.caught=true;return next('사진을 당기자 기체까지 밀렸다. 도윤 “잡았어! 판부터 받쳐!”');
      }
      q.stage='float';return next('겨울 “내가 띄웠어. 민서야, 오른손으로 빨간 끈 좀 빼 줘!”');
    },
    view(){
      const q=read(),{grid,btn}=ui;
      const e=q.stage==='photo'?'같이 보기':canLay(q)?'판 걸기':level(q)?'띄우기':'끈 당기기';
      const brace=q.stage==='brace',pull=q.stage==='float',lower=q.stage==='out';
      return draw(ui,q)+grid(3,[
        pull?btn(2,'← 끈 빼기 A','fl-on'):brace?btn(2,'← 왼쪽 A'):'<span></span>',
        brace?btn(3,'올리기 W'):'<span></span>',brace?btn(0,'오른쪽 D →'):'<span></span>',
        btn(4,'한 동작 전'),lower?btn(1,'내려놓기 S','fl-on'):brace||pull?btn(1,'내리기 S'):'<span></span>',
        pull||lower?'<span></span>':btn(5,e+' E',q.stage==='photo'||level(q)||canLay(q)?'fl-on':'')
      ]);
    }
  };
}
