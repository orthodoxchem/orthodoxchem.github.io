// 12-1 북쪽 비상 광장. 찌그러진 표지 뒤에 가린 민서와 터널 밖에 멈춘 도윤을 잇는다.
function start(map,s,history={}){
  const ribbon=map.ribbon==='gripRibbon'?'near':map.ribbon==='doorRibbon'?'far':'';
  return {stage:0,answer:history['11-6']?.fact||'',ribbon,done:false};
}
function geometry(map,s,q){
  const [x,z]=map.marks.A;
  const corner=[x,z-2],sign=[x+2,z-2];
  const point=[map.marks.A,sign,corner,map.marks.A,map.marks.A][q.stage];
  const reached=s.x===point[0]&&s.z===point[1];
  const carried=q.stage===2?Math.max(0,Math.min(2,sign[0]-s.x)):0;
  const pull=q.stage>=4?2:q.stage===3&&s.x===x?Math.max(0,Math.min(2,s.z-corner[1])):0;
  const angle=15*(1+pull);
  return {x,z,point,reached,carried,pull,angle};
}
function response(answer){
  if(answer==='sorry')return '민서 “나 따라오나 돌아본다며. 이번엔 내가 볼게. 도윤아, 천천히 와.”';
  if(answer==='safe')return '민서 “어제 넷 다 괜찮다고 했잖아. 네가 보여야 넷이지.”';
  return '민서 “도윤아, 나 여기 있어. 이번엔 내가 네가 올 때까지 볼게.”';
}
function view(q,map,s){
  const {x,z,point,reached,carried,pull,angle}=geometry(map,s,q);
  const visible=q.stage>=3&&pull===2;
  const actors=[
    {id:1,x:x+3.81,z:z-.05,angle:-Math.PI/2},
    {id:22,x:x-.44,z:z-.27,angle:Math.PI-.06,...(q.stage>=4?{work:'wave'}:{})},
    {id:13,x:x+2.44,z:z-2.25,angle:-Math.PI/2,...(visible?{work:'wave'}:{})}
  ];
  const common={point,actors};
  if(q.done)return {...common,title:'이어진 대피로',meter:'둘 다 보인다',hint:response(q.answer),prompt:'함께 걷기'};
  if(!q.stage)return {...common,title:'막힌 입구 옆에 서기',meter:'바깥 보행로',prompt:'도윤 곁에 서기',
    hint:reached?'도윤 “민서가 저 표지 뒤로 갔는데… 열차 문 닫았을 때도 저렇게 안 보였어.”':
      '리안 “도윤이 저기 멈춰 있어. 겨울아, 우리 안으로 들어가지 말자.”'};
  if(q.stage===1)return {...common,title:'표지 뒤 민서에게 가기',meter:'시야 가림',prompt:'반사판 함께 들기',
    hint:reached?'민서 “내가 여기서 손 흔들게. 이 반사판만 모퉁이까지 옮겨 줘.”':
      '도윤 “혹시 넘어졌으면 어떡해. 거기서 나한테 손 한 번만 흔들어 달라고 해 줘.”'};
  if(q.stage===2)return {...common,title:'모퉁이에 반사판 세우기',meter:'띄워서 '+carried+'/2칸',prompt:'회전축에 끼우기',
    hint:reached?'가로 세로가 직각이다. 여기에 판을 걸고 도윤 쪽에서 줄을 당기면 돌아간다.':
      '겨울이 판을 띄웠다. 민서가 손전등을 비추는 길을 따라 왼쪽 모퉁이로 가자.'};
  if(q.stage===3)return {...common,title:'줄을 당기며 도윤에게 돌아가기',meter:'거울 '+angle+'° · 빛 '+angle*2+'°',
    prompt:'45도에서 묶기',hint:reached?'도윤 “잠깐, 보인다. 민서가 손 흔들어!”':
      s.x!==x?'줄이 느슨해졌다. 반사판 바로 아래 통로로 돌아오자.':
      '한 칸씩 당기면 판이 15도, 빛은 30도씩 돌아간다. 빛을 직각으로 꺾어 도윤에게 보내자.'};
  return {...common,title:'민서에게 답하기',meter:'톡톡… 톡',prompt:'도윤과 같이 손 흔들기',
    hint:reached?response(q.answer):'도윤이 반사판을 바라보고 있다. 옆으로 돌아가 같이 답하자.'};
}
function act(q,map,s){
  if(q.done)return {done:true,msg:'도윤이 민서와 나란히 걷기 시작했다.'};
  const {reached}=geometry(map,s,q);
  if(!reached||s.focus!=='A'||s.lost)return {done:false,msg:view(q,map,s).hint};
  if(q.stage===0){q.stage=1;return {done:false,msg:q.ribbon?
    '도윤 “어제도 저렇게 사라졌는데….” 겨울 “나 돌아올 때까지 여기 있어 줘. 어젯밤처럼.”':
    '겨울 “나도 여기선 안 보여. 내가 모퉁이로 가 볼게. 넌 그대로 있어.”'};}
  if(q.stage===1){q.stage=2;return {done:false,msg:'민서가 찌그러진 표지 뒷면에서 반사판을 떼어 줬다. 겨울이 판을 띄웠다.'};}
  if(q.stage===2){q.stage=3;return {done:false,msg:q.ribbon==='near'?
    '도윤이 건넨 민트색 끈을 당기는 쪽에 맸다. “겨울아, 끈이 여기 닿을 때까지 뒤로 와.”':q.ribbon==='far'?
    '민서가 건넨 주황 끈을 반사판 바로 아래에 맸다. “도윤아, 여기 끈이 내려오면 나도 보여?”':
    '축이 맞물렸다. 손전등 빛이 아직 도윤 쪽까지 꺾이지 않는다.'};}
  if(q.stage===3){q.stage=4;return {done:false,msg:'민서가 손전등을 두 번, 한 박자 쉬고 한 번 더 깜빡였다. 매점에 같이 가자는 신호다.'};}
  q.done=true;
  return {done:true,msg:'도윤이 두 번, 쉬고 한 번 손을 흔들었다. “민서야, 같이 가자.” 반사판 아래 대피로에도 빛이 닿았다.'};
}
function hide(x,z,map){
  const [a,b]=map.marks.A;
  return (x===a&&z>=b-2&&z<=b)||(z===b-2&&x>=a&&x<=a+2);
}
const ink=0x1b3040,metal=0x587787,cream=0xffefd1,amber=0xffb236,orange=0xe56a2d,teal=0x64ffd5,glass=0x81bed4;
function draw(b,at,map,s,q){
  if(!q)return;
  const {x,z,carried,pull,angle}=geometry(map,s,q);
  const {light,rod,box,tube}=b;
  const mx=x-.32,mz=z-2.25,y=1.053;
  const attached=q.stage>=3,aimed=attached&&pull===2;
  // 두 인물의 대각선 시야를 가리는 표지. 네 칸이 만나는 경계에 세워 통행로는 비워 둔다.
  const sx=x+1.44,sz=z-1.564,tilt=-Math.PI/4;
  box(sx,.713,sz,.815,1.29,.073,ink,0,tilt);
  for(const side of [-1,1]){
    const u=sx+side*.244,v=sz+side*.244;
    box(u,.728,v,.067,1.448,.103,metal,0,tilt);
    for(let i=0;i<4;i++)box(u,.325+i*.295,v,.074,.127,.125,orange,0,tilt);
  }
  for(const side of [-1,1]){
    const u=sx+side*.04,v=sz-side*.04;
    light(u,1.22,v,.52,.078,.027,cream,0,tilt);
    light(u,1.04,v,.20,.092,.027,amber,0,tilt);
  }
  // 거울 법선 n=(cos θ, sin θ). 서쪽으로 가던 빛 (-1,0)을 반사하면 (cos 2θ, sin 2θ)가 된다.
  const a=(attached?angle:45)*Math.PI/180,c=Math.cos(a),d=Math.sin(a);
  const u=attached?mx:mx+2-carried,v=mz;
  const h=q.stage===2?y-.155:attached?y:.667;
  tube(mx,.559,mz,.077,1.018,.077,metal);
  tube(mx,.236,mz,.346,.093,.346,ink);
  box(u,h,v,.72,.71,.078,ink,0,Math.PI/2-a);
  box(u+.046*c,h,v+.046*d,.639,.603,.025,glass,0,Math.PI/2-a);
  for(const side of [-1,1]){
    light(u+side*d*.31+.068*c,h,v-side*c*.31+.068*d,.032,.58,.02,aimed?teal:cream,0,Math.PI/2-a);
    light(u+.065*c,h+side*.285,v+.065*d,.646,.028,.025,aimed?teal:metal,0,Math.PI/2-a);
  }
  if(attached){
    // 노란 줄은 두 매듭을 지나며 팽팽해진다. 되돌아서면 판도 되감긴다.
    const end=mz+.34+pull*.93;
    rod(mx,.432,mz,mx,.418,end,.039,amber,'lit');
    if(q.ribbon){
      const far=q.ribbon==='far',p=far?mz+.10+pull*.35:end-.10;
      const c=far?0xff673a:teal;
      tube(mx,.442,p,.131,.189,.131,c,Math.PI/2,0,0,'lit');
      for(const d of [-1,1])box(mx+d*.094,.574,p,.097,.273,.047,c,-d*.51,0,0,'lit');
    }
    for(let i=1;i<=2;i++)tube(mx,.414,mz+.34+i*.93,.123,.102,.123,i<=pull?teal:metal);
    const dx=Math.cos(a*2),dz=Math.sin(a*2),len=aimed?1.923:1.116;
    rod(mx+.077*dx,y,mz+.077*dz,mx+len*dx,y,mz+len*dz,.035,aimed?teal:amber,'lit');
    // 거울 안쪽의 손전등 신호는 두 번, 쉼, 한 번의 간격을 쓴다.
    if(aimed){
      for(const p of [-.202,-.091,.194])light(mx+p*d+.075*c,y+.137,mz-p*c+.075*d,.054,.077,.015,cream,0,Math.PI/2-a);
      light(mx+.074*c,y-.078,mz+.074*d,.117,.137,.018,ink,0,Math.PI/2-a);
      light(mx+.17*d+.074*c,y-.027,mz-.17*c+.074*d,.064,.125,.018,amber,0,Math.PI/2-a);
    }
  }
  if(q.stage>=2){
    const left=attached?mx+.075:u+.15;
    rod(x+2.168,y,mz,left,y,mz,.031,cream,'lit');
    tube(x+2.172,y,mz,.126,.229,.126,ink,Math.PI/2);
    tube(x+2.056,y,mz,.117,.016,.117,cream,Math.PI/2,0,0,'lit');
  }
  // 회전축 아래에는 3호차에서 시작하는 바깥 대피로가 그려져 있다.
  const floor=at(x,z)+.04;
  box(x+.14,floor,z-.28,.56,.06,.39,ink);
  for(let i=0;i<3;i++)light(x-.052+.071*i,floor+.036,z-.322,.053,.02,.14,i===2?amber:metal);
  for(let i=0;i<4;i++)light(x+.124+.069*i,floor+.037,z-.318+Math.sin(i)*.057,.036,.02,.047,q.done?teal:metal);
}
export const floorCorner={key:'12-1',focus:'A',label:'반사판',extra:12,start,view,act,hide,draw};
