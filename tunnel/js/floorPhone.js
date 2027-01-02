// 산장 숙직실. 붉은 줄은 통신선과 분리된 전화함 덮개의 비상 개방줄이다.
// B 남쪽 두 칸과 도르래 동쪽 두 칸은 원래 마른 길이다. 벽 두 칸에 기구만 붙인다.
const ink=0x172e41,steel=0x5d7581,rim=0xb9cfd1,cream=0xffecbb;
const red=0xef4534,yellow=0xffba38,mint=0x67f6ba;
const pos=(map,i)=>[map.marks.B[0]+Math.max(0,i-2),map.marks.B[1]+Math.min(i,2)];
const here=(s,[x,z])=>x===s.x&&z===s.z;
const steps=[0,1,2,3,4];
const level=(map,s,x,z)=>(((s.level||map.level)[z*map.w+x]??.5)-.5)*.32;
const status=['줄이 늘어져 있다','걸쇠가 움직인다','덮개가 반쯤 열렸다','안쪽에 불빛이 보인다','걸쇠가 끝까지 빠졌다'];
const take='도윤 “덮개는 내가 잡을게. 저 빨간 줄 좀 당겨 줘.”';
const corner='도윤 “노란 바퀴까지 줄을 쭉 당겨 줘.”';
const home='줄이 손에서 빠졌다. 전화함 손잡이에서 다시 잡자.';

function start(){return {held:false,step:0,slipped:false,done:false};}
function view(q,map,s){
  const [x,z]=map.marks.B;
  // 발을 뗀 뒤 저장되는 실제 칸만 읽는다. 벽에 막히거나 저장을 다시 읽으면 바뀌지 않는다.
  if(q.held&&!q.done){
    const i=steps.findIndex(k=>here(s,pos(map,k)));
    if(i<0){q.held=false;q.slipped=true;q.step=0;}
    else q.step=i;
  }
  const held=q.held&&!q.done,turn=q.step>=2,done=q.step===4;
  const point=pos(map,!held?0:turn?4:2);
  const hint=!held?q.slipped?home:take:done?'도윤 “틈이 벌어졌어! 줄 끝을 거기 걸어 둬.”':
    turn?'도윤 “바퀴에 걸렸다! 모서리를 돌아 줄걸이까지!”':corner;
  const actors=held?[{id:22,x:x-.32,z:z-1.25,angle:-1.26,work:'cover',
    target:[x-.54,.779,z-1.063]}]:undefined;
  return {point,actors,title:!held?'전화함의 붉은 줄 잡기':turn?'줄을 당겨 덮개 고정하기':'도르래까지 줄 당기기',
    hint,meter:q.slipped?'덮개가 다시 닫혔다':status[q.step],marker:!held?'비상줄':turn?'줄걸이':'도르래',
    prompt:!held?q.slipped?'다시 잡기':'비상줄 잡기':'줄 걸기'};
}
function act(q,map,s){
  if(q.done)return {done:true,msg:'덮개가 열려 있다.'};
  if(!q.held&&here(s,map.marks.B)){
    q.held=true;q.slipped=false;
    return {done:false,msg:corner};
  }
  if(q.held&&q.step===4&&here(s,pos(map,4))){
    q.done=true;q.held=false;
    return {done:true,msg:'철컥. 도윤이 천천히 손을 뗐다.'};
  }
  return {done:false,msg:q.held?corner:take};
}
function gripAt(q,map,s){
  const [x,z]=pos(map,q.step);
  return q.step<3?[x-.212,level(map,s,x,z)+.68,z-.213]:
    [x-.282,level(map,s,x,z)+.68,z-.073];
}
function grip(q,map,s){
  if(!q.done&&here(s,pos(map,q.step)))return {hero:gripAt(q,map,s)};
  return null;
}
function frame(camera,map,s,ratio){
  const q=s.floor?.q;
  if(!q||!here(s,pos(map,q.step)))return;
  const [x,z]=map.marks.B,close=ratio<.84;
  if(!q.step){
    camera.position.set(x+(close?.69:.40),1.44,z+(close?.81:.52));
    camera.lookAt(x-.57,.76,z-.61);
  }else{
    // 걸어가는 방향은 유지하면서 손 근처까지 작은 화면에 넣는다.
    const d=close?1.01:.73;
    camera.position.x+=Math.sin(camera.rotation.y)*d;
    camera.position.z+=Math.cos(camera.rotation.y)*d;
    camera.rotation.x=-.52;
  }
}
// 떨리는 덮개는 같은 물체를 매 프레임 밀어 올린다. 손이 줄에서 떨어지면 제자리로 돌아온다.
function build({box,light}){
  box(0,0,0,.75,.615,.071,steel);
  for(let i=-2;i<=2;i++)box(0,.092*i,.044,.714,.032,.022,rim);
  box(0,-.274,.044,.75,.055,.04,ink);
  light(.243,-.246,.073,.126,.03,.025,yellow);
  for(const side of [-1,1])box(.121*side,-.206,.077,.052,.047,.092,ink);
  box(0,-.206,.123,.28,.053,.037,cream);
}
function animate(obj,q,map,s,time,dt){
  obj.visible=!!q;
  if(!q){obj.userData.phone=false;return;}
  const [x,z]=map.marks.B;
  const phase=time%1.71;
  const beat=(m)=>Math.max(0,1-Math.abs(phase-m)/.091);
  const shake=(beat(.12)+beat(.415))*(q.done?0:.025);
  const rise=.792+.137*q.step;
  const u=obj.userData.phone?1-Math.exp(-15*dt):1;
  const offset=obj.userData.offset??rise;
  const y=obj.userData.offset=offset+(rise-offset)*u;
  obj.position.set(x-1,y+shake,z-.452+shake*.46);
  obj.userData.phone=true;
}
function hide(x,z,map){
  const [u,v]=map.marks.B;
  return x===u-1&&Math.abs(z-v)===1;
}
function draw(b,at,map,s,q){
  const {box,rod,tube,light}=b;
  const [x,z]=map.marks.B;
  const a=x-1,c=z-1;
  const [X,Y,Z]=gripAt(q,map,s),latched=q.done;
  // 서쪽 두 벽에 전화함과 회전 도르래를 붙인다. 1-6의 직원 샛문은 건드리지 않는다.
  for(const d of [-1,1]){
    const f=at(a,z+d);
    box(a,(f+.52)/2,z+d,.968,.52-f,.962,steel);
    box(a,.511,z+d,.951,.071,.943,rim);
  }
  box(a,.826,c+.315,.925,.749,.236,ink);
  for(const side of [-1,1]){
    box(a+.426*side,.886,c+.49,.066,.82,.154,rim);
    box(a+.426*side,1.185,c+.49,.083,.09,.175,steel);
  }
  box(a,.816,c+.444,.767,.558,.058,steel);
  box(a,.806,c+.483,.625,.472,.04,ink);
  for(let i=-1;i<=1;i++){
    light(a+.176*i,.908,c+.513,.103,.089,.022,q.step>=3?mint:yellow);
    box(a+.176*i,.678,c+.507,.1,.071,.025,cream);
  }
  box(a,1.222,c+.313,.973,.147,.508,ink);
  light(a,1.205,c+.581,.566,.04,.025,q.done?mint:yellow);
  // 도윤 손에 닿는 고정틀과 그 아래의 줄 안내관.
  rod(x-.54,.596,c-.063,x-.54,.889,c-.063,.066,yellow);
  rod(a+.311,.777,c-.063,x-.54,.779,c-.063,.058,steel);
  rod(a+.347,.83,c+.511,x-.212,.829,c+.664,.107,ink);
  const from=[x-.212,.829,c+.667],bend=[x-.212,.687,z+1.787];
  const straight=q.step<2;
  const tether=(p,r,sag=0)=>{
    const mid=[(p[0]+r[0])/2,(p[1]+r[1])/2-sag,(p[2]+r[2])/2];
    rod(...p,...mid,.041,red,'lit');rod(...mid,...r,.041,red,'lit');
  };
  if(straight)tether(from,[X,Y,Z],q.held?.019:.072);
  else{
    tether(from,bend,.021);
    tether(bend,[X,Y,Z],q.step===2?0:q.done?.013:.032);
  }
  // 바닥에 거는 핀이 있어 줄이 모서리를 통과하지 않고 가장자리를 감싼다.
  const bx=x-.412,bz=z+1.787;
  rod(a+.29,.501,z+1.31,bx,.592,bz,.128,steel);
  for(const h of [-1,1])tube(bx,.688+h*.059,bz,.401,.037,.401,yellow);
  tube(bx,.688,bz,.347,.117,.257,ink);
  tube(bx,.776,bz,.084,.051,.084,rim);
  light(bx,.814,bz,.077,.022,.077,q.step>=2?mint:yellow);
  for(let i=0;i<3;i++)box(bx,.775,bz,.021,.023,.194,ink,0,i*Math.PI/3+q.step*.28);
  // 손잡이는 손의 좌표를 그대로 쓴다. 끝에 걸고 떠나면 걸이에 남아 있어야 한다.
  const u=q.step>=3?.046:.086,v=q.step>=3?-.121:-.086;
  rod(X-u,Y,Z-v,X+u,Y,Z+v,.062,red);
  for(const d of [-1,1])tube(X+d*u,Y,Z+d*v,.065,.081,.065,cream);
  const hx=x+1.718,hz=z+1.927,hy=level(map,s,x+2,z+2)+.68;
  box(hx,.30,hz+.225,.11,.689,.117,steel);
  rod(hx,hy-.049,hz+.224,hx,hy-.049,hz-.035,.063,rim);
  rod(hx,hy-.06,hz-.035,hx,hy+.069,hz-.035,.057,yellow);
  light(hx,hy+.082,hz-.035,.083,.038,.08,latched?mint:yellow);
}
export const floorPhone={key:'2-1',focus:'B',label:'비상줄',extra:10,
  start,view,act,grip,hide,build,animate,draw,frame};
