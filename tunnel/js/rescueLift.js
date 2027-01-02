// 장면 안에서 한 번의 입력은 한 번의 물리 변화다. 좌표와 안내는 동일한 상태에서 계산한다.
const mint='#86ead0',sand='#ffc37f',ink='#102432',steel='#385669',paper='#eef6f8',red='#ff968c',water='#78d7ff';
const box=(x,y,w,h,c,r=4)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
const text=(x,y,t,c=paper,size=16)=>'<text text-anchor="middle" fill="'+c+'" x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="700">'+t+'</text>';
const wire=(x,y,u,v,c=steel,w=3)=>'<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>';
const disk=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const svg=(alt,scene)=>'<svg viewBox="0 0 480 200" role="img" aria-label="'+alt+'">'+scene+'</svg>';
const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const person=(x,y,c)=>disk(x,y-38,8,'#f5cda2')+box(x-9,y-31,18,22,c)+wire(x-4,y-9,x-6,y-2,paper)+wire(x+4,y-9,x+6,y-2,paper);
const result=(text,bonus)=>({text,bonus});

// 3일. 긴 짐칸을 움직이기 전에 사람 둘이 옆에 붙일 좁은 작업 발판을 잡는다.
const realign=s=>s.at===5&&(s.drift>0||s.drift===0&&!s.hold);
const span={
 site:5,start:()=>({at:0,drift:0,hold:2,slips:0}),
 view(s){
   const wind=[1,1,-2,1,-1,2];
   const hint=realign(s)?'↑1로 돌아가 위쪽 줄에 맞춰. 되돌릴 기록이 없으면 처음부터 발판을 다시 펴자.':
     s.at===4?'이번 ↑1은 '+['아래로 당겨','바람에 맡겨','위로 당겨'][s.drift+1]+' 봐. 위쪽 줄에서 마지막 바람을 맞으면 고리에 닿을 수 있어.':
     s.at===5?s.drift===0?'중앙에 있어. 도윤이 발판을 고정하면 마지막 바람에도 그대로 걸려.':'위 한 칸에 있어. 위로 당기면 ↓2 중 한 칸만 밀려서 고리에 닿아.':
     '현재 위치에 바람을 더하고 위는 −1, 아래는 +1. 도윤이 잡으면 바람에 밀리지 않고 지금 위치를 지켜.';
   const y=97+s.drift*25,x=49+s.at*62;
   const row=wind.map(k=>k>0?'↓'+k:'↑'+(-k));
   return {scene:svg('발판이 중앙에서 '+s.drift+'칸. 다음 바람 '+row[s.at]+'. 고정 '+s.hold+'회 남음.',
     box(8,57,464,85,'#123848')+list(3,i=>wire(25,72+i*25,452,72+i*25,i===1?mint:steel,2))+
     list(6,i=>box(54+i*62,8,52,32,i===s.at?sand:steel)+text(80+i*62,30,row[i],i===s.at?ink:i<s.at?'#88a4af':paper))+
     list(7,i=>box(23+i*62,88+(i<=s.at?s.drift*25:0),52,19,i===s.at?mint:'#775844')+wire(49+i*62,90+(i<=s.at?s.drift*25:0),49+i*62,105+(i<=s.at?s.drift*25:0),ink))+
     person(x,y-8,sand)+box(440,61,32,73,steel)+text(455,90,'고')+text(455,112,'리')+
     text(117,167,'중앙선에서 '+(s.drift===0?'0칸':s.drift>0?'아래 1칸':'위 1칸'),mint)+text(358,167,'도윤의 고정  '+s.hold+'회',sand)+
     text(240,191,'중앙에서 한 칸까지 버틴다',paper,15)),
     line:s.msg||'도윤 “발판을 여섯 칸 뻗으면 로봇이 닿아. 센 바람은 내가 두 번까지 버틸 수 있어.”',
     goal:realign(s)?'↑1이 다시 노랗게 될 때까지 ‘한 수 뒤로’를 누르자.':'다음 바람 '+row[s.at]+'칸. 마지막에 발판 끝을 가운데 고리에 걸자.',
     buttons:['위로 당기기','바람에 맡기기','아래로 당기기',s.hold?'도윤이 고정':null],
     hint};
 },
 act(s,i){
   if(i===3&&!s.hold)return;
   const wind=[1,1,-2,1,-1,2][s.at];
   const v=s.drift+(i===3?0:wind+i-1);
   if(Math.abs(v)>1||s.at===5&&v!==0){
     s.msg=realign(s)?'도윤 “여기선 고리에 안 닿아. 한 칸 덜 펴고 위쪽 줄에 맞춰 두자.”':s.at===5?'도윤 “고리가 빗나갔어. 끝에서는 딱 중앙이야!”':'도윤 “밖으로 밀려! 한 칸 안으로 당겨.”';
     s.slips++;return;
   }
   if(i===3)s.hold--;
   s.drift=v;s.at++;s.msg=v===0?'발판이 중앙선에 맞았다.':'줄이 팽팽하다. 다음 바람을 보자.';
   if(s.at===6)return result('도윤이 줄을 감았다. 짐칸 옆까지 발을 디딜 자리가 생겼다.',!s.slips);
 }
};

// 5일. 같은 시간에 같은 양이 들어온다. 물을 줄이는 게 아니라 흘러갈 곳을 바꾼다.
const pool={
 site:4,start:facts=>({gate:[0,0,0],mistakes:0,pond:facts?.['5-2']?.fact||''}),
 view(s){
   const [a,b,c]=s.gate,v=[3-a,1+a-b,2+b-c,c],cap=[1,2,2,1];
   const bins=['배수로','수련 연못','빈 화단','배수통'];
   return {scene:svg(bins.map((name,i)=>name+' '+v[i]+' / '+cap[i]).join(', '),
     list(4,i=>{
       const x=16+i*119,h=17*v[i];
       return text(x+45,24,bins[i],i?paper:sand)+box(x,48,90,96,steel)+box(x+4,48,82,92,ink)+
        box(x+5,140-h,80,h,'#33799c',0)+list(v[i],j=>wire(x+10,130-j*17,x+80,130-j*17,water,2))+
        wire(x-2,140-cap[i]*17,x+92,140-cap[i]*17,mint,3)+text(x+45,166,v[i]+' / '+cap[i],v[i]>cap[i]?red:mint)+
        (i<3?box(x+92,65,27,60,'#234253')+text(x+105,88,'→',sand)+text(x+105,112,s.gate[i],sand):'');
     })+text(240,193,'초록 선까지 받을 수 있어. 총 여섯 칸',mint,15)),
     line:s.msg||(s.pond==='ice'?'겨울 “이번엔 얼려 달란 말 안 할게.” 리안 “그럼 내가 눈금 볼게. 배수로엔 한 줄기!”':
       '리안 “저기선 눈금이 안 보이지? 내가 읽을게. 이쪽 배수로엔 한 줄기만 남겨 줘.”'),
     goal:'모든 물통을 초록 선에 맞추자. 수문을 한 번 누르면 오른쪽으로 한 줄기 더 흐른다.',
     buttons:['첫 수문 '+a,'둘째 수문 '+b,'셋째 수문 '+c],
     hint:'수문은 0 → 1 → 2 → 0으로 돌아가. 왼쪽 배수로와 오른쪽 배수통엔 한 줄기씩 남겨. 가운데가 넘치면 다음 수문으로 보내.'};
 },
 act(s,i){
   s.gate[i]=(s.gate[i]+1)%3;
   const [a,b,c]=s.gate;
   if(b>1+a){s.gate[i]=(s.gate[i]+2)%3;s.msg='연못에 들어온 물보다 많이 내보낼 순 없어.';s.mistakes++;return;}
   s.mistakes+=s.gate[i]===0||i>0&&s.gate[i]===2?1:0;
   s.msg=c>1?'배수통이 넘쳐! 셋째 수문을 한 바퀴 돌려.':b>c?'화단이 넘친다. 오른쪽 배수통으로 보내자.':1+a-b>2?'연못 물이 선을 넘었다. 화단 쪽을 더 열자.':'리안 “배수로에 '+(3-a)+'줄기야. 초록 선은 한 줄기!”';
   if(a===2&&b===1&&c===1)return result('리안 “거기! 지금 네 군데 다 선에 딱 닿았어.” 마지막 한 줄기가 배수로로 흘러가며 널판길이 드러났다.',!s.mistakes);
 }
};

const sea=[0,1,2,1,0,-1,-2,-1];
// 7일. 뱃전이 오르내리는 동안 양쪽의 갈고리 사이로 판을 넘긴다.
const gangway={
 site:5,start:()=>({tick:0,lift:0,latched:false,count:0}),
 view(s){
   const tide=sea[s.tick%8],y=110-tide*17,h=110-s.lift*17;
   const boat=s.latched?y:h;
   const gap=Math.abs(tide-s.lift),canCross=gap<=(s.latched?1:0);
   const signal=canCross?mint:red;
   const label='차이 '+gap+' · '+(canCross?(s.latched?'건너기':'걸기'):'기다려');
   const seq=list(5,i=>{const a=sea[(s.tick+i)%8];return box(11+91*i,6,87,28,i?'#244756':sand)+text(54+91*i,26,(i?i+'박 뒤':'지금')+'  '+(a>0?'+':'')+a,i?paper:ink,14);});
   return {scene:svg('선착장 높이 '+s.lift+' 배 높이 '+tide+(s.latched?' 연결됨':'')+' '+label,seq+
     box(0,y+22,480,190-y,'#226184')+list(8,i=>wire(i*65,y+34+i%2*11,28+i*65,y+34+i%2*11,water))+
     box(1,112,127,66,steel)+box(50,h,85,12,'#927155')+wire(115,115,115,h,sand,8)+
     box(330,y,150,31,'#ad5642')+box(441,y-29,37,29,steel)+box(450,y-23,19,12,paper)+
     box(157,44,166,28,signal,8)+text(240,64,label,ink,16)+
     list(3,i=>disk(359+i*34,y+15,7,ink))+
     wire(126,h, s.latched?340:300,boat,s.latched?signal:sand,8)+disk(337,y,5,paper)+
     list(4,i=>{
       const aboard=i<s.count,x=18+24*i+(aboard?334:0),level=aboard?y:111;
       return '<g transform="translate('+x+' '+level+') scale(.82)">'+
         person(0,0,[mint,sand,water,paper][i])+'</g>';
     })+
     box(0,177,480,23,ink,0)+text(96,195,'발판 '+s.lift,sand)+text(246,195,s.count+' / 4명',paper)+text(394,195,'배 '+tide,mint)),
     line:s.msg||(!s.latched?'도윤 “배가 오르락내리락해. 높이가 같아지는 순간에 걸어!”':
       !canCross?'민서 “잠깐! 아직 발판이 너무 가팔라.”':
       s.count===3?'민서 “도윤아, 이쪽은 내가 잡았어. 지금 건너!”':'도윤 “지금이야! 한 명만 건너!”'),
     goal:s.latched?'높이 차가 1 이하일 때 한 명씩 건너자. 한 동작마다 배가 움직인다.':'높이 차가 0일 때 걸쇠를 걸자. 윗줄은 지금부터 네 동작 뒤까지의 배 높이다.',
     buttons:[s.lift<2?'발판 올리기':null,s.lift>-2?'발판 내리기':null,'한 박자 대기',s.latched?['민서 건너기','리안 건너기','겨울 건너기','도윤 건너기'][s.count]:'걸쇠 걸기'],
     hint:'걸쇠는 높이 차가 0일 때, 사람은 1칸 차이까지 건널 수 있어. 한 번 움직일 때마다 배 높이가 바뀌니까 윗줄의 다음 높이도 봐.'};
 },
 act(s,i){
   const diff=sea[s.tick%8]-s.lift;
   if(i===0&&s.lift<2)s.lift++;
   if(i===1&&s.lift>-2)s.lift--;
   s.msg='';
   if(i===3){
     if(!s.latched&&diff===0){s.latched=true;s.msg='철컥. 민서부터 건너기로 했다.';}
     else if(!s.latched)s.msg='방금 높이 차가 '+Math.abs(diff)+'칸이라 걸쇠가 안 닿았어. 다시 맞춰 보자.';
     else if(Math.abs(diff)>1)s.msg='방금은 높이 차가 '+Math.abs(diff)+'칸이나 났다. 도윤이 멈추라는 손짓을 보냈다.';
     else{s.msg=['민서가 반대쪽 손잡이를 잡았다.','리안이 몸을 돌려 내 쪽으로 손을 뻗었다.','민서 “도윤아, 내 손 보여? 이제 너만 건너면 돼.”'][s.count];s.count++;}
   }
   s.tick++;
   if(s.count===4)return result('마지막으로 도윤이 배에 올랐다. 식당 쪽 문은 아직 닫혀 있다.',s.tick<=8);
 }
};

// 10일. 발자국의 뒤꿈치와 앞코, 겹쳐 찍힌 방향으로 돌아온 길을 읽는다.
const prints={
 site:3,start:()=>({at:0,miss:0}),
 view(s){
   const trail=[[0,2],[1,2],[1,1],[2,1],[2,0],[1,0]],dirs=[1,0,1,0,3,3];
   const body=list(9,i=>{
     const a=i%3,b=Math.floor(i/3),x=95+a*101,y=59+b*54,p=trail.findIndex(([u,v])=>u===a&&v===b);
     const on=p===s.at,old=p>=0&&p<s.at,r=p<0?[2,1,3][b]:dirs[p];
     return box(x-47,y-24,94,48,on?'#765839':old?'#1b5955':'#223f51')+
      '<g transform="translate('+x+' '+y+') rotate('+r*90+')">'+
      box(-7,6,14,10,r===2?steel:mint)+box(-10,-16,20,18,old?paper:mint,8)+list(3,j=>wire(-7,-11+4*j,7,-11+4*j,ink,1.5))+'</g>'+
      (old||on?text(x-31,y+5,p+1,on?sand:mint,15):'')+(on?text(x+30,y+7,'●',sand):'');
   });
   return {scene:svg('지금 '+(s.at+1)+'번째 자국. 앞코 방향은 '+['위','오른쪽','아래','왼쪽'][dirs[s.at]]+'.',
     body+text(193,23,'이름표가 걸린 창가',mint)+text(404,43,'밑창 모양',paper)+
     box(393,63,22,28,mint,10)+list(3,j=>wire(396,70+6*j,412,70+6*j,ink,2))+box(396,99,16,15,mint)+
     text(404,139,'넓은 앞코 ↑',mint,15)+text(404,164,'작은 굽 ↓',paper,15)),
     line:s.msg||'민서 “이 밑창 봐. 세 줄, 꼭 파도 같지? 은결이랑 같이 산 거야.”',
     goal:'황금색 칸에서 앞코가 향하는 곳으로 한 칸씩 자국을 따라가자.',
     buttons:['↑ 위로','→ 오른쪽','↓ 아래로','← 왼쪽'],
     hint:'세 줄 가로 홈이 있는 넓은 부분이 앞코야. 마지막 자국은 창가를 따라 왼쪽으로 돌아서 있어.'};
 },
 act(s,i){
   if(i!==[1,0,1,0,3][s.at]){s.msg='작고 반듯한 쪽은 뒤꿈치야. 넓은 쪽을 보자.';s.miss++;return;}
   s.at++;s.msg=['','마른 발자국 위에 젖은 밑창이 겹쳤다.','민서 “창가로 다시 왔네.”','여기서 자국이 오른쪽으로 더 이어지진 않는다.','민서 “저거 봐. 한 장만 거꾸로 걸려 있어.”'][s.at];
   if(s.at===5)return result('창가에서 멈춘 세 줄 무늬. 민서가 손을 뻗자 이름표들이 한꺼번에 흔들렸다.',!s.miss);
 }
};

// 14일. 겨울이 무게를 덜고 도윤이 진동을 붙들며 짐칸 아래에 두 번째 받침을 넣는다.
const props={
 site:4,start:()=>({load:[3,2],lift:0,hold:0,pins:[false,false],miss:0}),
 view(s){
   const weight=s.load.map((n,i)=>n-(i===s.lift?2:0)),safe=i=>weight[i]<=1&&s.hold>0;
   const body=list(2,i=>{
     const x=116+i*249,t=s.pins[i]?0:weight[i]*6,y=103+t;
     return box(x-60,159,120,12,steel)+box(x-54,150,108,8,s.pins[i]?mint:steel)+
       box(x-12,y+14,24,150-y-14,s.pins[i]?mint:steel)+box(x-65,y,130,16,steel)+
       list(s.load[i],j=>box(x-52+j*35,y-29,32,27,s.lift===i&&j<2?mint:sand))+
       (s.lift===i?text(x,48,'겨울  ↑  −2',mint):'')+
       text(x,191,(i?'오른쪽':'왼쪽')+(s.pins[i]?'  고정됨':'  하중 '+weight[i]),safe(i)||s.pins[i]?mint:paper);
   });
   return {scene:svg('왼쪽 하중 '+weight[0]+' 오른쪽 하중 '+weight[1]+' 고정 '+s.hold+'번 남음',
     box(21,62,438,8,steel)+body+text(240,22,s.hold?'도윤이 붙드는 중  '+s.hold+'동작':'짐칸 아래 받침 두 곳이 흔들린다',s.hold?mint:sand)+
     list(6,i=>wire(204+i*12,107,216+i*12,s.hold?107:i%2?94:119,s.hold?mint:red,2))),
     line:s.msg||(s.lift?'도윤 “오른쪽 그대로 들어 줘. 내가 받침 잡을게.”':'도윤 “겨울아, 왼쪽 그대로 들어 줘. 내가 붙들게. 손 떨려도 안 놓을게.”'),
     goal:'양쪽 받침에 쐐기 넣기. 하중 1 이하에서 도윤이 붙들고 있을 때만 들어간다.',
     buttons:['겨울이 '+(s.lift?'왼쪽':'오른쪽')+' 들기','도윤이 붙들기',!s.pins[0]?'왼쪽 쐐기':null,!s.pins[1]?'오른쪽 쐐기':null],
     hint:'겨울이 드는 쪽은 하중이 2만큼 줄어. 도윤이 붙드는 세 동작 안에 왼쪽 쐐기, 오른쪽 들기, 오른쪽 쐐기를 해 봐.'};
 },
 act(s,i){
   s.msg='';
   if(i===1){if(s.holds)s.miss++;s.holds=1;s.hold=3;s.msg='도윤 “지금! 세 번은 버텨.”';return;}
   if(i===0)s.lift=1-s.lift;
   if(i>1){
     if(!s.hold||i-2!==s.lift){s.miss++;s.msg=!s.hold?'받침이 흔들린다. 도윤에게 신호를 보내자.':'무거워서 안 들어간다. 겨울이 드는 쪽을 바꿔 보자.';}
     else{s.pins[i-2]=true;s.msg='쐐기가 들어갔다. 방금 고정한 쪽은 이제 놓아도 된다.';}
   }
   s.hold=Math.max(0,s.hold-1);
   if(s.pins.every(Boolean))return result('덜컹거리던 받침이 멎었다. 도윤이 먼저 문 앞으로 걸어갔다.',!s.miss);
 }
};
export const lifts={3:span,5:pool,7:gangway,10:prints,14:props};
