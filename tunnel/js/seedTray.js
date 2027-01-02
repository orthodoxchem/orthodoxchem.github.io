// 5-3. 우산에 매단 종이의 한쪽 끝이 흔들리는 모종판과 고정 받침 사이에 끼었다.
// 시점은 앞면으로 고정한다. B에서 찾은 받침과 A의 젖은 화분은 같은 쪽이다.
const PAPER='#fff3cf',WHITE='#ecfbfd',DIM='#acd0df',GOLD='#ffd473',LEAF='#84e3ba',SKY='#69caff',RED='#f68575',INK='#102939';
const edge=d=>d<0?'왼쪽':'오른쪽';
const path=(d,c,w=2,fill='none',extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" fill="'+fill+'" '+extra+'/>';
const group=(x,y,r,p)=>'<g transform="translate('+x+' '+y+') rotate('+r+')">'+p+'</g>';
const loop=(x,y)=>group(x,y,0,path('M-6 -2Q0 -11 6 -2Q9 6 0 6Q-9 6 -6 -2Z','#ab3e39',3));
const stamp=(x,y)=>group(x,y,0,[0,90,180,270].map(r=>group(0,0,r,path('M0 1Q-14 -12 0 -16Q14 -12 0 1Z','#883132',1,'#ce4e42'))).join('')+path('M-4 0L0 -4L4 0L0 4Z',GOLD,1,GOLD));
const slack=(d,loose)=>'M210 55 Q'+(210+d*43)+' '+(loose?96:50)+' '+(210+d*79)+' 71 L'+(210+d*81)+' 107';
const left=2,right=0;
export function seedTray({svg,line,box,dot,txt,grid,btn},options){
  const check=options.seedTray==='B',side=options.trapped==='right'?1:-1;
  const out=side>0?right:left,back=side>0?left:right;
  const history=[];
  const initial=check?
    {pos:0,low:false,free:false,feedback:'도윤 “두 끝에 흰 게 하나씩 있어. 어느 쪽이 우산이랑 이어졌지?”'}:
    {wet:3,dry:2,chosen:side,lift:false,hold:0,feedback:'도윤 “양쪽에 손 댔어. 화분 들어 봐. 판이 돌면 잡을게.”'};
  let q={...initial};
  const close=()=>q.low&&q.pos===side*2;
  const above=()=>!q.low&&q.pos===side;
  // 시계 방향이 양수. 두 화분은 각각 같은 흙을 물에 적셨을 때와 마른 상태의 무게다.
  // 받침에 닿으면 회전이 멎고, 균형이 맞으면 도윤이 판을 수평으로 옮겨 고정한다.
  const torque=()=>side*((q.lift&&q.chosen===side?0:2*q.wet)-(q.lift&&q.chosen!==side?0:q.dry));
  const level=()=>!q.lift&&torque()===0;
  const field=()=>q.chosen===side?'wet':'dry';
  const plant=(x,y,wet,selected=false,held=false)=>{
    const clay=wet?'#a85b44':'#ce8955',cap=wet?'#5c4031':'#875b31';
    return group(x,y,0,
      (selected?box(-24,-59,48,63,'none',held?LEAF:GOLD,8):'')+
      path('M0 -28Q-19 -27 -17 -46Q-3 -45 0 -34Q5 -51 19 -46Q18 -31 1 -30L0 -23','#4b956e',2,LEAF)+
      path('M-17 -23H17L13 -1H-13Z',GOLD,1,clay)+box(-19,-28,38,7,cap,GOLD,3)+
      (wet?path('M-4 -8Q-14 -10 -5 -20Q3 -10 -4 -8 M6 -8Q-1 -10 6 -20Q14 -11 6 -8',SKY,1,SKY):dot(0,-14,4.3,GOLD)));
  };
  const umbrella=()=>path('M210 20V91Q210 101 202 99Q195 98 197 91','#bf8660',5)+
    path('M161 42 Q172 15 210 15 Q248 15 259 42 Q244 35 231 42 Q210 35 189 42 Q174 35 161 42Z',GOLD,2,'#e9ad33')+
    path('M189 42Q191 22 210 15Q230 22 231 42','#be772a')+dot(210,13,4,GOLD);
  const frame=(slope,dark=false)=>{
    const y=111;
    let v=line(27,175,393,175,'#668793',7)+line(51,176,51,187,DIM,5)+line(369,176,369,187,DIM,5);
    for(const d of [-1,1]){
      const x=210+158*d;
      v+=dot(x,186,9,INK,DIM)+dot(x,186,3,SKY)+box(x-18,137,36,35,'#375260','#7793a1',2)+box(x-25,135,50,10,'#e39153',GOLD,3);
    }
    v+=path('M172 174L210 111L248 174Z',DIM,2,'#26465c')+
      group(210,y,slope,box(-188,-10,376,20,'#855b39','#daac77',3)+line(-184,4,184,4,'#573b2b',2));
    v+=dot(210,111,13,INK,DIM)+dot(210,111,5,SKY)+txt(210,164,'축',WHITE,16);
    if(dark)for(const d of [-1,1]){
      const x=210+158*d;
      v+=box(d<0?11:248,107,161,65,'#102433','#28404f')+
        path('M'+(x-d*49)+' 117Q'+x+' 108 '+x+' 138L'+x+' 158','#809295',10)+
        box(x-26,132,52,12,'#3f4750','#485a64',1);
    }
    return v;
  };
  function inspect(i){
    if(i===0||i===2){
      q.pos=Math.max(-2,Math.min(2,q.pos+(i===2?-1:1)));
    }else if(i===1||i===3)q.low=i===1;
    if(i!==5){
      if(q.low){
        if(close())return q.free?'동그라미가 움직였다. 끝이 갈색 받침에 눌려 있다.':'눌린 흰 조각에 붉은 무늬가 반쯤 보인다. 위쪽은 팽팽하다.';
        if(q.pos===-side*2)return '흰 끈에 네모난 금속 버클이 박혀 있다.';
        return q.pos?'검은 차광막이 드리워졌다. 바깥쪽 끝에는 받침이 있다.':'가운데는 회전축이야. 받침은 양 끝에 있어.';
      }
      if(above())return q.free?'동그라미 한 줄이 아래로 늘어졌다.':'우산과 이어진 띠가 팽팽하다. 도윤이 가장자리를 잡았다.';
      if(q.pos===-side)return '이 홈에는 네모난 박음질이 있다. 우산 끝과 무늬가 다르다.';
      return !q.pos?'우산에 묶인 흰 종이. 붉은 동그라미가 한 줄로 이어진다.':'화분 밑으로 흰 끝이 보이지만 여기선 어디로 이어지는지 안 보인다.';
    }
    if(!q.low){
      if(!above())return q.pos===-side?'도윤 “이건 짐 묶는 끈이야. 종이에는 빨간 동그라미가 있어.”':'우산 매듭과 화분 사이에 띠가 지나가는 홈이 있다.';
      if(q.free)return '도윤 “여유는 이만하면 돼. 아래서 무늬가 움직인 쪽을 찾아봐.”';
      q.free=true;
      return '도윤이 우산 쪽 종이를 조금 밀어 줬다. 받침 밑에서 바스락 소리가 났다.';
    }
    if(Math.abs(q.pos)!==2)return '여긴 판이 돌 때 움직여. 양 끝의 고정 받침을 비춰 보자.';
    if(!close())return '도윤 “여긴 금속 버클이야. 내가 잡아도 종이는 안 움직여.”';
    if(!q.free)return '도윤 “종이가 팽팽해! 위에서 여유부터 주자.”';
    this.receipt={trapped:side>0?'right':'left'};
    this.done=true;
    return '도윤이 '+edge(side)+' 받침의 손잡이를 잡았다.';
  }
  function move(i){
    if(i===0||i===2){
      const dir=i===2?-1:1;
      if(!q.lift){
        q.chosen=dir;
        return edge(dir)+(dir===side?' 젖은 화분. 마른 쪽의 두 배 무게다.':' 마른 화분. 젖은 쪽의 절반 무게다.');
      }
      const arm=field(),next=q[arm]+q.chosen*dir;
      if(next<1)return '가운데는 우산이 꽂힌 자리야. 축을 넘어갈 수 없어.';
      if(next>4)return '판의 끝이야. 바깥쪽엔 놓을 자리가 없어.';
      q[arm]=next;
      const test=2*q.wet-q.dry;
      if(!test)return '도윤 “거기 내려 봐. 이쯤이면 내가 손잡이를 밀 수 있겠어.”';
      return q.chosen===dir?'바깥으로 옮겼다. 내려놓으면 판을 더 세게 돌린다.':'축에 가까워졌다. 이쪽이 판을 돌리는 힘은 줄어든다.';
    }
    if(i===3){
      if(q.lift)return '겨울 “하나만 띄울 수 있어. 여기서 어느 쪽으로 옮길까?”';
      q.lift=true;
      q.hold=Math.sign(torque());
      return q.hold===side?'종이가 더 눌리려는 순간 도윤이 손잡이를 받쳤다.':'판이 반대로 쏠렸다. 도윤이 손잡이를 붙들었다. “지금 움직여!”';
    }
    if(i===1){
      if(!q.lift)return '옮기려면 화분을 먼저 띄우자.';
      q.lift=false;
      q.hold=Math.sign(torque());
      if(!q.hold)return '도윤이 판을 수평으로 밀어 올렸다. “빠졌다! 민서야, 여기 글씨 보여?”';
      return q.hold===side?'종이가 다시 물리기 직전에 도윤이 잡았다. “젖은 쪽이 아직 무거워.”':'종이가 팽팽해지자 도윤이 반대편을 잡았다. “마른 쪽이 너무 멀어.”';
    }
    if(q.lift)return '도윤 “내가 놓으면 확 돌아가. 화분을 내려놓고 빼자.”';
    if(!level()){
      q.hold=Math.sign(torque());
      return q.hold===side?'종이가 걸렸다. 도윤이 손잡이를 낚아챘다. “당기지 마! 내가 잡을게.”':'종이 쪽 끝이 들리며 팽팽해진다. 도윤 “조금만 낮춰 줘!”';
    }
    const near=q.wet===1;
    this.receipt={fact:near?'potNear':'potFar',memory:(near?'젖은 화분을 축 옆에 놓자':'마른 화분을 판 끝에 놓자')+' 도윤이 판을 바로잡았다. 우산에 묶인 종이띠에 꽃잎 네 장과 ‘동백 2호’가 보였다.'};
    this.done=true;
    return '우산에 묶어 둔 채 민서와 글씨를 읽었다.';
  }
  function under(){
    let v=frame(side*5,true)+umbrella();
    for(const d of [-1,1]){
      const paper=d===side;
      const upper=paper?slack(side,q.free):'M'+(210+d*65)+' 54l'+(d*16)+' 6v39';
      v+=path(upper,paper?PAPER:'#bdc6c3',13);
      if(paper){
        v+=loop(210+45*d,q.free?77:57)+loop(210+79*d,72);
        if(q.free)v+=line(210+58*d,85,210+58*d,95,LEAF,3)+path('M-4 -4L0 0L4 -4',LEAF,2,'none','transform="translate('+(210+58*d)+' 97)"');
      }else v+=box(210+d*73-6,51,12,13,'#637887',INK,2)+box(210+d*81-6,72,12,13,'#637887',INK,2);
      v+=plant(210+d*147,102+d*side*13,paper);
    }
    const x=210+79*q.pos,y=q.low?137:67;
    if(q.low&&Math.abs(q.pos)===2){
      const d=Math.sign(q.pos);
      v+=box(x-42,106,84,64,'#274554','#527188')+
        box(x-35,108,70,10,'#a87a54','#eac188',1)+box(x-35,141,70,12,'#b86a36',GOLD,2);
      if(d===side){
        v+=path('M'+(x-d*32)+' 120q'+(d*21)+' '+(q.free?19:1)+' '+(d*33)+' 9l'+(d*20)+' 23',PAPER,14)+
          loop(x-(q.free?16:5)*d,q.free?131:127)+box(x-35,110,70,8,'#91674d','#c18d6c',1)+
          box(x+17*d-12,118,24,21,'#866145','#dfad74',2);
      }else v+=line(x,114,x,154,'#c6cbbe',14)+box(x-13,119,26,22,'#5e7a84',WHITE,2)+line(x-10,130,x+10,130,WHITE,3);
    }
    v+=box(x-45,y-33,90,66,'none',GOLD,9)+path('M'+x+' '+(y-33)+'l-8 -10h16Z',GOLD,1,GOLD);
    v+=txt(210,215,q.low?'판 아래 · 받침을 비추는 중':'판 위 · 종이띠를 따라가기',GOLD,18);
    return v;
  }
  function weight(){
    const tilt=Math.sign(torque()),angle=tilt*(q.hold?2.6:5);
    let v=frame(angle);
    const y=(d,n)=>101+Math.round(d*n*36*Math.tan(angle*Math.PI/180));
    for(const d of [-1,1]){
      const wet=d===side,n=wet?q.wet:q.dry,active=q.chosen===d,x=210+d*n*36,pos=y(d,n)-(active&&q.lift?23:0);
      for(let k=1;k<=4;k++){
        const px=210+d*k*36,py=y(d,k);
        v+=line(px,py+2,px,py+13,d===q.chosen&&n===k?GOLD:WHITE,3);
      }
      v+='<g transform="translate('+x+' '+pos+') scale(.83)">'+plant(0,0,wet,active,q.lift)+'</g>'+
        txt(210+105*d,17,wet?'젖은 화분 ×2':'마른 화분 ×1',wet?SKY:PAPER,17);
      if(active&&q.lift)v+=dot(x,y(d,n)-3,5,LEAF);
    }
    v+='<g transform="translate(130.2 56) scale(.38)">'+umbrella()+'</g>';
    const x=210+158*side;
    if(!level())v+=path('M210 80Q'+(210+30*side)+' 104 '+(x-15*side)+' '+(119+tilt*side*8)+'L'+(x+6*side)+' 134',PAPER,10)+loop(x-44*side,119+tilt*side*4);
    for(const d of [-1,1]){
      const held=level()||q.hold===d,hx=210+182*d,hy=116+Math.round(182*d*Math.tan(angle*Math.PI/180));
      v+=line(hx-15,hy,hx+15,hy,held?GOLD:'#8a684d',7)+group(hx,hy+(held?2:18),0,
        path('M-13 -1v-7q3 -7 6 0v7v-9q3 -7 7 0v8v-7q3 -6 6 0v8v-5q4 -6 7 0v19h-26Z',held?'#ae6d48':'#885c46',1.5,held?'#f5c59c':'#a98371')+
        box(-12,11,24,8,held?SKY:'#35677c','#24566a',2));
    }
    if(!level()){
      v+=txt(210,215,edge(tilt)+(q.hold?'을 도윤이 받치는 중':' 받침에 종이가 물렸다'),GOLD,18);
    }else{
      v+=box(89,126,242,63,PAPER,GOLD,4)+stamp(125,157)+txt(229,165,'동백 2호','#5e3222',24)+txt(210,215,'도윤이 판을 수평으로 고정했다',LEAF,18);
    }
    return v;
  }
  return {
    size:6,title:check?'모종판 아래':'우산 운반대',
    path:check?[out,5,out,1,5]:[3,back,back,1,5],
    get goal(){
      if(check)return q.free?'아래의 붉은 동그라미를 찾아 받침을 짚자.':'붉은 동그라미가 있는 홈에서 종이를 느슨하게 하자.';
      return level()?'우산에 묶어 둔 채 글씨를 확인하자.':q.lift?'화분을 옮긴 뒤 내려놓아 보자.':'두 화분이 판을 돌리는 힘이 같아야 해.';
    },
    get hint(){
      if(check)return q.free?'아래로 내려 양쪽 끝을 비춰 봐. 버클이 있는 쪽은 짐끈이야.':'우산 바로 옆에 종이가 지나는 홈이 있어. 동그라미 위에서 E로 여유를 줘.';
      if(level())return '민서와 글씨를 확인하고 같은 꽃을 찾아가자.';
      return '젖은 화분 무게가 두 배야. 축에서 마른 화분까지의 거리가 젖은 쪽의 두 배가 되게 옮겨 봐.';
    },
    get feedback(){return q.feedback;},
    act(i){
      if(i===4){if(history.length)q=history.pop();return;}
      history.push({...q});
      q.feedback=(check?inspect:move).call(this,i);
    },
    view(){
      const labels=check?['오른쪽','판 아래','왼쪽','판 위','되돌리기',q.low?'받침 짚기':'여유 주기']:
        [q.lift?'오른쪽으로':'오른 화분','내려놓기',q.lift?'왼쪽으로':'왼쪽 화분','띄우기','되돌리기',level()?'함께 읽기':'종이 빼기'];
      const body=box(0,0,420,223,'#091824','none')+(check?under():weight());
      const description=check?(q.low?'아래':'위')+' '+(q.pos?edge(q.pos)+Math.abs(q.pos)+'칸':'우산 가운데'):
        edge(side)+' 젖은 화분 두 배 무게 '+q.wet+'칸, '+edge(-side)+' 마른 화분 한 배 무게 '+q.dry+'칸. '+(level()?'동백 2호, 네 장의 꽃잎':edge(q.chosen)+' 화분 선택');
      return svg(223,body,description+' · '+q.feedback)+
        grid(3,[2,3,0,4,1,5].map(i=>btn(i,(i===4?'':'DSAW E'[i]+' ')+labels[i],i===5?'fl-on':'')));
    }
  };
}
