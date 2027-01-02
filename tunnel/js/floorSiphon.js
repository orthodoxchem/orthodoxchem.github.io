// 견학로 동쪽 벽의 수조 단면. 1칸은 길 안내 단위, y는 수조 바닥의 공통 기준선에서 잰 높이다.
// 토출구는 받는 수조의 수면 위에서 대기에 열린다. 흡입구가 공기 중에 나오지 않도록 한다.
const crest=1.68,intake=.38,empty=.21,full=1.18,low=.66,half=.92;
const steel=0x234159,edge=0x7099ac,mint=0x75ffd5,hot=0xffb543,foam=0xc5f6ff,water=0x218ece;
const nz=[1,2,3,4,3];
const here=s=>s.x===15&&s.z>=1&&s.z<=4;
const start=()=>({stage:0,done:false});

export function section(q,s){
  const i=q.stage,top=i<3?full:i===3?half:low;
  // 출구 쪽보다 받는 통이 두 배 넓다. 두 수조의 물을 합하면 항상 같은 양이다.
  const receiving=.275+(full-top)*.5;
  const at=i===0?1:i>=4?4:here(s)?Math.max(2,Math.min(nz[i],s.z)):2;
  const out=at<3?full:at===3?half:low;
  return {crest,intake,top,receiving,out,primed:i>0,at};
}
function view(q,map,s){
  const i=q.stage,profile=section(q,s),point=[15,nz[i]],near=here(s),same=s.x===15&&s.z===point[1];
  const names=['내장 수동 펌프','첫 번째 홈','두 번째 홈','마지막 홈','드러난 표지'];
  const high=profile.out>profile.top,equal=profile.out===profile.top;
  const meter=!i?'호스 안에 기포가 있다':i===4?'부두 표지가 보인다':
    equal?'토출구와 수면이 같은 높이':high?'토출구가 수면보다 높다':'토출구가 수면보다 낮다';
  const actors=[
    {id:22,x:14.32,z:.74,angle:1.02,work:'team',target:[14.66,.795,.93]},
    {id:1,x:15.01,z:4.73,angle:Math.PI}
  ];
  const tell=(title,prompt,hint)=>({point,title,prompt,hint,actors,marker:names[i],meter,profile,balance:same&&s.mode==='first'&&s.dir===1});
  if(!i)return tell('호스 꼭대기의 공기 빼기','수동 펌프 누르기',
    near?'리안 “내가 또 얼릴까?”　겨울 “잠깐. 손은 쉬고 저 기포만 봐 줘.”':
    '도윤 “물에 잠긴 쪽은 내가 잡았어. 저쪽 손펌프로 관에 물을 채워 봐.”');
  if(i===1)return tell('투명 호스의 끝 열기','밸브 열기',
    '리안 “꼭대기까지 물이 찼어. 남쪽 첫 홈에서 호스 끝을 열어 봐.”');
  if(i===2)return tell('남쪽으로 손잡이 옮기기','둘째 홈에서 열기',same?
    '리안 “이제 출구 쪽 물보다 끝이 낮아. 여기서 밸브를 열면 어떻게 될까?”':
    '리안 “기포는 없는데 왜 안 흐르지? 남쪽으로 밀면 호스 끝이 내려가.”');
  if(i===3)return tell('멎은 물 다시 흘려보내기','마지막 홈에서 열기',same?
    '리안 “빨간 선 아래야! 여기서 열면 표지가 보이겠어.”':
    high?'리안 “반대야! 끝이 도로 올라왔어. 남쪽으로 더 내려 줘.”':
    '리안 “수면이 호스 끝에 닿으니 또 멎었어. 끝을 더 내릴 수 있을까?”');
  return tell('물 아래 있던 부두 표지 읽기','부두 표지 읽기',
    '도윤 “출구 경고등이 꺼졌다! 한 칸 북쪽에 뭐라고 쓰여 있어?”');
}
function act(q,map,s){
  if(q.done||s.x!==15||s.z!==nz[q.stage])return {done:false,msg:'표시된 손잡이 앞으로 가자.'};
  const msg=['칙, 칙. 리안 “거품이 빠졌어. 꼭대기까지 물이 이어져!”',
    '밸브를 열어 봤다. 도윤 “수면하고 나란하니 안 흘러. 옮길 땐 잠가 줘.”',
    '물이 턱을 넘어 쏟아졌다. 수면이 호스 끝 높이까지 내려오자 잦아든다.',
    '호스 끝을 더 낮추니 다시 물이 흐른다. 빨간 선 아래로 부두 표지가 드러났다.',
    '리안 “펌프는 처음에만 눌렀는데 물이 턱을 넘어갔어.” 표지에 ‘부두행 화물대’라고 쓰여 있다.'][q.stage++];
  if(q.stage<5)return {msg,done:false,quiet:true};
  q.done=true;
  const memory='사이펀으로 출구를 비웠다. 호스의 공기를 빼고 끝을 수면보다 낮추자 물이 턱을 넘어 흘렀다.';
  return {msg,done:true,evidence:{fact:'siphon',text:'부두행 화물대',memory,route:''}};
}
function grip(q,map,s){
  if(!here(s)||q.stage>=4)return;
  if(s.z===1)return {hero:[15.29,.945,1]};
  if(q.stage&&section(q,s).at===s.z)return {hero:[15.33,.804,s.z]};
}
// 호스를 동쪽에서 마주 보는 시점. 좁은 화면에서도 양쪽 수면과 최고점이 함께 들어온다.
function frame(cam,map,s,ratio){
  if(!s.floor||s.dir!==1||!here(s))return;
  const d=Math.max(2.38,2.34/ratio);
  cam.position.set(15.7-d,1.04+d*.33,2.536);cam.lookAt(15.7,1.01,2.536);
}
function draw(b,at,map,s,q){
  const {box,rod,light,part}=b;
  // 이 벽 뒤로 도망갈 수는 없다. 보행로의 타일과 충돌은 건드리지 않는다.
  box(16.06,.889,2.52,.18,1.85,4.21,0x183148);
  for(const z of [.47,2.45,4.56])box(15.967,.93,z,.071,1.90,.049,edge);
  for(const [z,w,h] of [[1.229,1.32,1.12],[3.735,1.48,.43]]){
    box(15.75,empty-.032,z,.46,.064,w+.052,steel);
    for(const sign of [-1,1])box(15.75,empty+h*.5,z+w*.5*sign,.45,h,.045,edge);
    part('box',15.536,empty+h*.5,z,.014,h,w,0x7edafb,0,0,0,'glass');
    for(let j=0;j<Math.floor(h/.13);j++)light(15.509,empty+.085+j*.13,z-w*.5+.092,.021,.016,j%2?.085:.15,foam);
  }
  // 역U자 관. 왼쪽 흡입망은 마지막 수면보다도 0.28 아래에 놓인다.
  const pipe=(z1,y1,z2,y2)=>{
    rod(15.684,y1,z1,15.684,y2,z2,.067,edge);
    rod(15.638,y1,z1,15.638,y2,z2,.043,q.stage?0x71e8ff:0x263d52);
  };
  pipe(1.30,intake,1.30,1.46);pipe(1.30,1.46,1.52,crest);pipe(1.52,crest,3.37,crest);
  pipe(3.37,crest,3.59,1.46);pipe(3.59,1.46,3.59,1.29);
  box(15.68,intake,1.30,.184,.133,.218,steel);
  for(let i=-1;i<=1;i++)light(15.576,intake,1.30+.06*i,.015,.078,.021,mint);
  // 빨간 경계선과 부두 화살표. 물을 뺀 뒤 표지 앞쪽의 물이 내려간다.
  box(15.54,.787,1.668,.053,.20,.31,0xf8d37e);
  box(15.495,.787,1.668,.04,.041,.19,steel);
  for(const sign of [-1,1])rod(15.48,.79,1.76,15.48,.79+.063*sign,1.69,.014,steel);
  light(15.464,.9,1.674,.031,.03,.39,q.stage>=4?mint:0xff6950);
  // 도윤이 잡은 흡입 호스와 겨울이 움직이는 손잡이는 서로 다른 장치다.
  rod(14.66,.795,.93,15.628,.795,.93,.038,steel);
  box(14.66,.795,.93,.058,.068,.32,hot);
  box(15.49,.664,1,.28,.319,.273,steel);
  box(15.375,.854,1,.16,.08,.115,hot);
  box(15.429,.798,3,.078,.063,2.161,edge);
  for(let i=2;i<=4;i++)light(15.382,.795,i,.036,.119,.167,nz[q.stage]===i?hot:foam);
  for(let k=0;k<2;k++)box(15.468,.79+k*.122,2.42,.29,.052,.135,steel);
}
function build(b,layer){
  const fluid=(name,z,w,depth)=>layer(name,({box,light})=>{
    box(15.924-depth*.5,.5,z,depth,1,w,water);
    light(15.924-depth*.5,.994,z,depth,.027,w,foam);
  });
  fluid('source-water',1.229,1.26,.213);fluid('catch-water',3.735,1.42,.378);
  layer('wet-sign',({box})=>box(15.461,.50,1.673,.023,1,.34,water));
  layer('water-guide',({light})=>{
    for(let i=0;i<11;i++)light(15.53,0,1.958+.145*i,.021,.018,.086,foam);
  });
  layer('hose-tongue',({rod})=>{
    rod(15.684,0,3.59,15.684,1,3.59,.055,steel);
    rod(15.638,0,3.59,15.638,1,3.59,.035,0x71e8ff);
  });
  layer('hose-end',({box})=>box(15.643,.025,3.59,.176,.068,.174,hot));
  layer('closed-valve',({light})=>light(15.53,.019,3.59,.042,.046,.22,0xff5843));
  layer('manual-pump',({box})=>{
    box(15.29,.945,1,.061,.068,.298,hot);
    box(15.29,.82,1,.071,.218,.073,edge);
  });
  layer('hose-slide',({box})=>box(15.33,.804,0,.102,.147,.21,hot));
  for(let i=0;i<5;i++){
    layer('bubble'+i,({light})=>light(15.577,0,0,.04,.064,.071,foam));
    layer('flow'+i,({light})=>light(15.666,0,3.59,.049,.087,.064,0x83ddff));
  }
}
function animate(group,q,map,s,time,dt,active){
  group.visible=!!q;if(!q)return;
  const obj=k=>group.getObjectByName(k),state=group.userData;
  const {out,top,at}=section(q,s),changed=state.stage!==undefined&&q.stage!==state.stage;
  const old=state.stage;
  if(changed&&q.stage===1)state.press=time;
  state.stage=q.stage;
  if(old!==undefined&&q.stage<old){state.level=top;state.out=out;state.z=at;state.press=-5;}
  const blend=1-Math.exp(-16*dt);
  // 배수 중에는 걸쇠가 홈을 지킨다. 물이 멎은 뒤 밸브가 닫히고 다시 움직인다.
  const draining=state.level>top;
  const target=draining?top:out,slot=draining?q.stage===3?3:4:at;
  state.out=(state.out??target)+(target-(state.out??target))*blend;
  state.z=(state.z??slot)+(slot-(state.z??slot))*blend;
  // 수면 차이가 작아지면 느려지는 유출. 조작과 저장은 멈춘 뒤의 수면을 쓴다.
  let h=state.level??top;
  if(h>top&&state.out<h)h=top+Math.max(0,Math.sqrt(h-top)-dt*.51)**2;
  state.level=h;
  const dst=.275+.5*(full-h),y=state.out;
  for(const [key,height] of [['source-water',h],['catch-water',dst]]){
    const o=obj(key);o.position.y=empty;o.scale.y=height-empty;
  }
  const mark=obj('wet-sign');mark.position.y=.681;mark.visible=h>.681;mark.scale.y=Math.max(.001,Math.min(h,.893)-.681);
  obj('water-guide').position.y=h;
  const tube=obj('hose-tongue');tube.position.y=y;tube.scale.y=1.312-y;
  obj('hose-end').position.y=y;
  const stroke=Math.min(1,Math.max(0,(time-(state.press??-5))/.61));
  obj('manual-pump').position.y=-.098*Math.sin(stroke*Math.PI*2)**2;
  obj('hose-slide').position.z=state.z;
  const flow=h>top+.001&&y<h;
  const valve=obj('closed-valve');valve.position.y=y;valve.visible=!flow;
  for(let i=0;i<5;i++){
    const b=obj('bubble'+i),u=(time*2.2+i*.201)%1,d=obj('flow'+i);
    b.visible=!q.stage||stroke<1;
    b.position.set(0,crest+.008*Math.sin(4*time+i),1.67+.29*i+.085*Math.sin(3*time)+stroke*.31*(q.stage?1:0));
    d.visible=flow;
    d.position.y=y-.024-(y-dst-.029)*u*u;
  }
  if(active&&changed&&q.stage===old+1&&q.stage<=4)
    return {sound:q.stage===1?'hiss':q.stage===2?'clunk':'drip',caption:''};
}
export const floorSiphon={key:'6-5',focus:'A',label:'사이펀',extra:12,start,view,act,draw,grip,frame,build,animate,
  hide:(x,z)=>x===16&&z>=0&&z<=5};
