// 정수장 견학로. 동쪽 유리창 뒤에 두 건물이 서로 다른 깊이로 놓여 있다.
// 창 정면에서 한 줄로 보이던 두 지붕이 실제 카메라 이동으로 벌어진다.
const here=s=>s.x===5&&s.z>=2&&s.z<=4;
const side=s=>here(s)?s.z-3:0;
const name=dz=>dz<0?'북쪽':'남쪽';
const start=(map,s,facts={})=>({stage:0,entry:facts['5-6']?.fact||'',pond:facts['5-2']?.fact||'',edge:0,denied:false,done:false});
const desired=q=>q.entry==='cartBoard'?1:-1;
function view(q,map,s){
  const n=q.stage,edge=side(s),inRow=here(s),wrong=n===3&&inRow&&!edge&&!q.denied;
  const dir=n===2?edge||desired(q):n===3&&!wrong?-q.edge:0;
  const point=[5,3+dir],ready=inRow&&edge===dir;
  const way=q.entry==='tourGate'?'옆문 쪽에도 창이 있어.':q.entry==='cartBoard'?'널판을 세워 둔 쪽에도 창이 있어.':'옆에도 창이 있어.';
  const where=name(dir);
  const make=(title,marker,prompt,meter,hint)=>({point,face:n?1:3,marker,title,prompt,meter,hint,balance:ready||inRow&&n>1});
  if(!n)return make('리안의 손에서 가방끈 받기','도윤 옆','가방끈 넘기기','도윤이 받친 가방',
    ready?(q.pond==='ice'?'도윤 “어제 한 칸 더 얼릴 때부터 손이 떨렸잖아. 리안아, 끈 놔도 돼.”':
    '리안 “가방을 놓으려는데 손가락이…” 도윤 “내가 잡았어. 겨울아, 끈 좀.”'):
    '도윤이 관찰창 앞에서 리안의 가방을 받쳤다. 리안이 끈을 놓지 못하고 있다.');
  if(n===1)return make('물 새는 지붕 찾기','가운데 창','빨간 불에 선 맞추기','지붕이 하나로 보인다',
    ready?'리안 “본관이랑 모형이 겹쳤어. 빨간 불에 창의 노란 선을 맞춰 봐.”':'두 건물이 겹쳐 보이던 가운데 창으로 돌아가자.');
  if(n===2)return make('창 옆으로 비켜서 두 지붕 나눠 보기',where+' 창','물방울 따라가기',
    ready?'물방울이 붙은 쪽을 보자':where+'으로 한 칸',
    ready?'리안 “노란 선에서 많이 벗어난 쪽이 가까운 거야. 물방울은 어디 있지?”':
    '리안 “'+way+' 북쪽이나 남쪽으로 한 칸만 가 봐.”');
  const other=name(-q.edge);
  if(wrong)return make('어느 건물에서 물이 샐까?','본관 표시','본관 선택','가운데 본관 · '+other+' 모형',
    '리안 “본관이면 여기서 눌러. 가까운 모형이면 '+other+' 창으로 한 칸 더 가.”');
  return make('물이 새는 건물 표시하기',other+' 모형','모형 선택',
    ready?'빨간 등이 반대로 움직였다':q.denied?other+' 창으로 이동':'가운데 본관 · '+other+' 모형',
    ready?'리안 “저 갈라진 관도 같이 움직였어! 모형 쪽을 표시해 줘.”':
      q.denied?'본관 처마는 말랐다. '+other+' 창까지 가서 빨간 불과 물방울을 다시 보자.':
      '리안 “물이 떨어진 쪽이 더 많이 움직였지? 가운데는 본관, '+other+' 창은 가까운 모형이야.”');
}
function act(q,map,s){
  if(q.stage===0){
    q.stage++;return {done:false,msg:'도윤이 가방을 받았다. 리안 “잠깐. 저 지붕이 두 겹이야!”'};
  }
  if(q.stage===1){
    q.stage++;return {done:false,msg:'리안 “'+(q.entry==='tourGate'?'옆문 쪽':q.entry==='cartBoard'?'널판 둔 쪽':'저쪽')+' '+name(desired(q))+' 창으로 한 칸만 가 봐!”'};
  }
  if(q.stage===2){
    q.stage++;q.edge=side(s);return {done:false,msg:'두 지붕이 갈라져 보인다. 가운데는 본관, '+name(-q.edge)+' 창은 모형.'};
  }
  if(!side(s)){
    q.denied=true;
    return {done:false,msg:'도윤 “본관 쪽은 말랐어.” '+name(-q.edge)+' 창까지 한 칸 더 가 보자.'};
  }
  q.done=true;
  return {done:true,msg:'옆으로 옮길수록 가까운 모형이 더 많이 움직여 보였다. 빨간 불과 물방울도 같이 움직였다.'};
}
const navy=0x153950,steel=0x335971,slate=0x598497,cream=0xfff5cd,cyan=0x7ee7ff,sea=0x1898c2,
 orange=0xff8328,mint=0x69ecbe,yellow=0xffda44,red=0xff3124;
function draw(b,at,map,s,q){
  const {box,light,rod}=b;
  // 관찰창 전체를 막힌 벽 세 칸 안에 넣는다. 작업 전후에도 같은 길로 다닌다.
  box(6.03,.35,3,.926,.49,2.86,steel);
  box(6.47,1.21,3,.045,1.44,2.86,navy);
  box(6.438,1.17,3,.012,.974,2.81,0x7dadbf);
  for(const z of [1.61,4.39])box(6.026,1.15,z,.93,1.59,.048,steel);
  box(5.594,.626,3,.052,.085,2.808,navy);
  for(const z of [2,3,4]){
    box(5.51,.564,z,.208,.086,.41,steel);
    light(5.468,.612,z,.103,.015,.256,q.done?mint:q.stage===3&&s.z===z?yellow:cyan);
    light(5.25,at(5,z)+.021,z,.31,.024,.051,cream);
  }
  for(const z of [1.9,2.16,2.55,3.56,4.1]){
    box(6.407,.917,z,.024,.529,.122,slate);
    box(6.407,1.143,z,.065,.042,.166,steel);
    for(let k=0;k<3;k++)light(6.387,.88+k*.094,z,.009,.04,.072,cream);
  }
  // 본관의 네모난 창과 마른 처마. 노란 선은 뒤 벽에 있어 가까운 지붕보다 적게 움직인다.
  box(6.285,.876,3,.248,.487,.531,cream);
  box(6.276,1.104,3,.292,.071,.623,navy);
  for(let k=-1;k<2;k++){
    box(6.152,.895,3+k*.164,.017,.33,.123,steel);
    for(let j=0;j<3;j++)light(6.137,.801+j*.098,3+k*.164,.012,.069,.091,cyan);
  }
  box(6.21,1.177,3,.07,.136,.064,navy);
  light(6.162,1.230,3,.055,.058,.101,mint);
  // 모형 수로. 갈라진 이음매에서 물이 흘러내린다.
  box(5.871,.722,3,.334,.179,.39,navy);
  box(5.858,.813,3,.333,.019,.368,sea);
  box(5.862,.931,3,.21,.242,.264,cream);
  box(5.864,1.054,3,.281,.035,.316,orange);
  for(const dz of [-.099,.099])box(5.745,.928,3+dz,.032,.216,.035,slate);
  for(const dz of [-1,1]){
    rod(5.733,.971,3+dz*.124,5.733,.971,3+dz*.022,.046,steel);
    box(5.733,.971,3+dz*.04,.061,.062,.014,yellow);
  }
  rod(5.735,.958,3,5.735,.825,3,.018,cyan);
  box(5.77,1.102,3,.035,.103,.023,navy);
  light(5.753,1.144,3,.043,.046,.069,q.done?mint:red);
  if(!q.done&&q.stage)for(const d of [-1,1])for(let i=0;i<3;i++)
    light(6.115,1.23+d*(.103+i*.086),q.stage===1?2.791:3,.008,.057,.016,yellow);
}
function build(b,add){
  add('가방',({box,rod})=>{
    box(0,-.188,0,.194,.233,.197,navy);
    box(.072,-.181,0,.094,.213,.214,0x427e93);
    box(.118,-.229,0,.047,.086,.158,orange);
    box(.142,-.218,0,.009,.027,.101,cream);
    for(const d of [-1,1])rod(0,-.106,d*.067,0,-.012,d*.054,.022,navy);
    rod(0,-.012,-.083,0,-.012,.072,.03,yellow);
  });
  add('물방울',({rock})=>rock(0,0,0,.041,.056,.042,0x72faff));
}
function animate(group,q,map,s,time,dt,playing){
  group.visible=!!q&&!q.done&&s.focus==='B';
  if(!group.visible)return;
  const u=group.userData;
  if(!q.stage)u.pass=0;
  else if(u.pass===undefined||q.stage>1)u.pass=1;
  else if(playing)u.pass=Math.min(1,u.pass+dt*1.6);
  const t=u.pass,e=t*t*(3-2*t),z=3.058-.243*e,y=.928+.056*Math.sin(t*Math.PI)-e*.074;
  const pack=group.getObjectByName('가방');
  pack.position.set(4.258,y,z);
  const drop=group.getObjectByName('물방울');
  drop.position.set(5.705,.956-.119*((time*1.84)%1),3);
  if(!here(s))u.slide=0;
  else u.slide=(u.slide??side(s))+(side(s)-(u.slide??side(s)))*(1-Math.exp(-14*dt));
  const close=Math.hypot(s.x-5,s.z-3)<3.2;
  pack.visible=close;
  if(!close)return;
  const dy={id:22,x:4.064,z:2.693,angle:.46,work:'team',target:[4.24,y-.039,z-.027]};
  const ri={id:1,x:4.047,z:3.365,angle:2.62};
  if(e<.36)Object.assign(ri,{work:'cover',target:[4.257,y-.012,z+.045]});
  else ri.angle=1.83;
  return {actors:[dy,ri]};
}
function detail(cam,group,s,ratio){
  const q=s.floor?.q,u=group?.userData;
  if(!q||!u||s.focus!=='B'||!here(s)||s.lookAway||s.detour||q.stage<=1&&side(s))return false;
  const hand=!q.stage||q.stage===1&&u.pass<.95&&!side(s);
  if(s.mode==='first'&&s.dir!==s.floor.face)return false;
  cam.aspect=ratio;
  if(hand){
    cam.position.set(4.817,1.19,3.014);
    cam.lookAt(4.097,1.069,3);
    cam.fov=Math.max(71,2*Math.atan(.641/(.71*ratio))*180/Math.PI);
  }else{
    const z=3+(u.slide??side(s))*.628;
    cam.position.set(5.139,1.015,z);
    cam.lookAt(6.055,.971,3);
    cam.fov=Math.max(67,2*Math.atan(.568/ratio)*180/Math.PI);
  }
  return true;
}
export const floorParallax={key:'6-1',focus:'B',label:'관찰창',extra:7,start,view,act,build,animate,detail,draw,
  hide:(x,z)=>x===6&&z>=2&&z<=4};
