// 고가교 하층. 빗줄기가 수직으로 떨어져 빠져나가는 동안의 힘은 일정하다.
// 같은 힘이라도 회전축에서 먼 지점을 누르면 반대편 덮개가 더 올라간다.
// 인접한 보행로는 지렛대와 분리했다. 물길을 비우면 스프링이 원위치로 돌려놓는다.
const axis=3,z=.595,steel=0x203a51,iron=0x527385,teal=0x52efc6,water=0x66dafe,amber=0xffb84d,pale=0xffedca;
const onRail=(s)=>s.z===1&&s.x>=4&&s.x<=8;
const pos=(q,s)=>q.stage>=3?q.nozzle:q.stage===2&&onRail(s)?s.x:4;
const swing=(distance)=>Math.min(.116,Math.max(0,(distance-1.6)*.043));
const fits=x=>swing(x-axis)>.09;
const reach=(q,s)=>q.stage===0?3:q.stage===1?4:q.stage===2?s.x===8&&s.z===1?8:7:q.stage===3?2:3;
function start(){return {stage:0,nozzle:4,done:false};}
function view(q,map,s){
  const point=[reach(q,s),1],x=pos(q,s),moving=q.stage===2;
  const ready=s.z===1&&s.x===point[0];
  const near=moving&&onRail(s),open=fits(x);
  const meter='축에서 '+(x-axis)+'칸　'+(q.stage===4?'안전 걸쇠 고정':open?'걸쇠가 닿는다':x===4?'덮개 닫힘':'틈이 조금 벌어졌다');
  const actors=[{id:13,x:1.12,z:1.14,angle:1.91,work:q.stage>=3?'cover':'',target:[1.355,.872,.816]}];
  const make=(title,marker,prompt,hint)=>({title,marker,prompt,hint,point,meter,actors,balance:near});
  if(!q.stage)return make('빗물받이 축 살피기','녹슨 축','축 움직여 보기',
    '민서 “바로 아래가 계단이야. 물이 떨어질 때마다 이쪽 덮개가 들썩여.”');
  if(q.stage===1)return make('빗줄기 아래 손잡이 잡기','이동식 물받이','빗물받이 잡기',
    '민서 “옆으로 미는 손잡이가 있네. 빗물로 저 긴 쪽을 누를 수 있겠어?”');
  if(moving)return make('빗줄기로 반대편 덮개 들기','물받이 고정 홈','물받이 멈추기',
    ready?(x===8?'민서 “끝까지 벌어졌어! 거기서 멈춰.”':'민서 “됐어! 여기서 멈춰도 돼. 동쪽으로 한 칸 더 가면 끝 홈이야.”'):
    !near?'물받이가 축 쪽으로 밀려났어. 물줄기가 떨어지는 줄로 돌아와 줘.':
    x>4?'민서 “틈이 커졌어! 똑같이 쏟아지는데 덮개가 더 들리네! 조금만 더.”':
    '민서 “첫날에 짐을 멀리 밀수록 판이 더 기울었잖아. 이번엔 빗줄기를 옮겨 봐.”');
  if(q.stage===3)return make('민서 쪽으로 돌아와 걸쇠 걸기','안전 걸쇠','걸쇠 끼우기',
    q.nozzle===8?'민서 “끝 홈에 걸렸어. 난간 옆 빨간 걸쇠, 네가 밀어 줄래?”':
    '민서 “여기서 고정해야 배관 고칠 때 안 닫혀. 빨간 걸쇠를 밀어 줘.”');
  return make('축 옆에서 배관 이음새 확인하기','파란 이음새','배관 위치 확인',
    '민서 “걸쇠가 버텨. 물이 빠져도 안 닫힐 거야. 저 아래 파란 관 보여?”');
}
function act(q,map,s){
  if(q.done||s.x!==reach(q,s)||s.z!==1)return {done:false,msg:view(q,map,s).hint};
  if(q.stage===2)q.nozzle=s.x;
  const msg=['민서 “덮개가 너무 무거워. 저기 빗물 떨어지는 쪽을 더 누르면 열릴 것 같은데…”',
    '빗물을 받는 홈통이 레일을 따라 움직인다. 손잡이를 잡고 동쪽으로 걸어 보자.',
    '물받이가 홈에 걸렸다. 민서 쪽 덮개가 들리자 안쪽에서 물이 새어 나온다.',
    '찰칵. 민서가 참았던 숨을 내쉰다. “물이 끊겨도 이젠 안 닫혀.”',
    '민서 “축에서 '+(q.nozzle-axis)+'칸째에 걸었지? 그 홈통에서 내려간 물이 계단으로 쏟아져!”'][q.stage++];
  q.done=q.stage===5;return {done:q.done,msg};
}
function grip(q,map,s){
  if(q.done||s.z!==1)return;
  if(q.stage===2&&onRail(s)||q.stage===1&&s.x===4)return {hero:[s.x,.802,.702]};
  if(q.stage===3&&s.x===2)return {hero:[2,.815,.718]};
}
function frame(cam,map,s,ratio){
  if(s.dir!==0||s.z!==1||s.x<2||s.x>8||!s.floor)return;
  const x=s.x,wide=s.floor.q.stage===2||s.floor.q.stage===3;
  const at=wide?(x+1.81)*.5:x<4?2.95:3.65;
  const r=Math.max(1,1.2/ratio),d=(wide?1.89+Math.abs(x-2)*.28:2.16)*r;
  cam.position.set(at+.06,.82+d*.46,z+d);
  cam.lookAt(at,.77,z);
}
function draw(b,at,map,s,q){
  const {box,light,rod,tube}=b;
  const locked=q.stage>=4;
  // 북쪽 바위 벽의 틈. 발밑은 기존 보행로를 그대로 쓴다.
  box(4.95,.045,0,7.9,.61,.92,steel);
  for(let i=1;i<=8;i++){
    box(i,.68,-.08,.965,.82,.67,i%2?0x506371:0x405663);
    box(i,.443,.285,.926,.087,.072,iron);
  }
  for(const u of [3.66,8.36]){
    box(u,1.10,.332,.072,1.49,.079,iron);
    box(u,1.82,.361,.169,.054,.133,amber);
  }
  box(6,1.674,.388,4.74,.178,.252,steel);
  box(6,1.715,.521,4.67,.043,.033,water);
  for(let i=4;i<=8;i++){
    const pin=i>=7;
    light(i,1.561,.476,.147,.031,.13,pin?teal:pale);
    box(i,.802,.476,.064,.064,.14,iron);
  }
  box(6,.802,.44,4.518,.044,.072,iron);
  // 1칸짜리 점검구. 배관 이음새는 덮개가 실제로 들려야 드러난다.
  box(1.884,.389,.534,1.33,.145,.285,steel);
  for(const a of [-1,1]){
    tube(1.884+a*.215,.61,.563,.127,.317,.127,0x329ad9,Math.PI/2);
    tube(1.884+a*.09,.61,.563,.18,.046,.18,iron,Math.PI/2);
  }
  if(q.stage>=3){
    for(let i=0;i<3;i++)light(1.884+i*.021,.471,.637+i*.023,.018,.144,.027,0x8fdfff);
  }
  for(const u of [2.79,3.21])rod(u,.31,.39,axis,.73,z,.055,amber);
  tube(axis,.732,z+.024,.165,.21,.165,steel,0,0,Math.PI/2);
  light(axis,.732,z+.151,.112,.112,.032,locked?teal:amber);
  const angle=locked?-.61:0,ax=2.187;
  box(ax,.496,.706,.109,.264,.079,iron);
  rod(ax,.514,.724,ax+.31*Math.sin(angle),.514+.31*Math.cos(angle),.724,.036,locked?teal:0xed5c39);
  box(locked?2.016:ax,locked?.756:.815,.726,.202,.066,.065,locked?teal:0xff6449);
}
function build(b,layer){
  layer('sluice-arm',({box,light})=>{
    box(1.831,0,0,7.03,.085,.221,iron);
    box(-1.13,-.029,.006,1.182,.139,.265,0xd18438);
    for(let i=0;i<5;i++)box(-1.58+i*.228,.054,.012,.045,.038,.241,steel);
    for(let i=1;i<=5;i++){
      box(i,.055,.002,.773,.034,.239,steel);
      for(let j=0;j<i;j++)light(i+(j-(i-1)/2)*.084,.008,.12,.042,.047,.019,i>=4?teal:pale);
    }
  });
  layer('sluice-tap',({box,light,rod})=>{
    box(0,1.597,0,.342,.184,.25,0x31637a);
    box(0,1.51,.016,.174,.106,.156,amber);
    rod(.164,1.644,.089,.164,.802,.181,.025,iron);
    box(0,.802,.211,.35,.067,.066,amber);
    light(-.135,.802,.213,.05,.068,.074,pale);
  });
  layer('sluice-jet',({box,light,part})=>{
    part('box',0,.5,0,.112,1,.119,0x36b6f5,0,0,0,'glass');
    for(const dir of [-1,1])light(dir*.042,.50,.046,.009,1,.021,water);
  });
  for(let i=0;i<5;i++)layer('spray'+i,({light})=>{
    light(0,0,0,.033,.078,.044,i%2?0xb7fbff:0x6dcdeb);
  });
}
function animate(group,q,map,s,time,dt,active){
  group.visible=!!q;
  if(!q)return;
  const data=group.userData;
  const n=pos(q,s),k=1-Math.exp(-19*dt);
  data.x=(data.x??n)+(n-(data.x??n))*k;
  const x=data.x;
  const amt=swing(x-axis),y=.732+Math.tan(-amt)*(x-axis)+.073;
  const arm=group.getObjectByName('sluice-arm');
  arm.position.set(axis,.732,z);arm.rotation.z=-amt;
  group.getObjectByName('sluice-tap').position.set(x,0,.485);
  const jet=group.getObjectByName('sluice-jet');
  jet.position.set(x,y,z);jet.scale.y=1.488-y;
  for(let j=0;j<5;j++){
    const drop=group.getObjectByName('spray'+j),i=(time*2.64+j*.217)%1,fall=i<.69;
    const v=(i-.69)/.31,travel=fall?0:4*v*(1-v);
    drop.position.set(x+(fall?.033:.062+.16*v)*(j%2?1:-1),fall?1.47-(1.47-y)*(i/.69)**2:y+.084*travel,z+.06+.077*travel);
    drop.rotation.z=fall?0:(j%2?1:-1)*(.39+v);
  }
  if(data.last!==n){
    const play=data.last!==undefined&&active&&q.stage===2&&onRail(s);
    data.last=n;
    if(play)return {sound:n>6?'clunk':'drip',caption:''};
  }
}
export const floorRunoff={key:'3-5',focus:'B',label:'빗물받이',extra:16,start,view,act,grip,draw,frame,build,animate,
  hide:(x,z)=>z===0&&x>=1&&x<=8};
