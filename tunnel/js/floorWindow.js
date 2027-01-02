// 13-5. 식당 창의 노란 우산과 세척대에서 본 네 손가락. 반대편 서관 창은 A의 응답과 공유한다.
import {BI,aimBone,mixTo,rotY,rotZ,setWorldRot} from './charanim.js';
const slate=0x253c4b,iron=0x667c86,cream=0xf5e8cd,gold=0xffb835,mint=0x7fe5d2;
const X=5.94,Z=-.43;
const inRow=s=>s.z===13&&s.x>=16&&s.x<=19;
const showing=(q,s)=>q.done||q.stage===2&&s.z===13&&s.x===18;
const nearBoard=(q,s)=>s.focus==='B'&&q.stage===1&&inRow(s);
function view(q,map,s){
  const point=[[19,13],[16,13],[18,13]][q.stage];
  const here=s.x===point[0]&&s.z===point[1],balance=here;
  if(!q.stage)return {point,balance,face:0,title:'노란 우산 옆에 손을 든 은결이',marker:'창가 손잡이',
    hint:here?'민서 “또 손가락 넷이야. 우리 다 왔냐고 묻나 봐.”':
      '식당 창에서 봤던 노란 우산이다. 은결이한테 숫자판을 보여 주자.',
    meter:'네 손가락',prompt:'숫자판 들기'};
  if(q.stage===1)return {point,balance,face:0,title:'도윤에게 숫자판 건네기',marker:'도윤 손',
    hint:here?'도윤 “잡았어. 같이 내려서 창틀에 걸자.”':
      inRow(s)?'민서 “은결아, 다리로 오지 마! 겨울아, 판에 네 얼굴이 가렸어.”':
      '숫자판이 창가 레일에 걸려 있다. 도윤 쪽으로 돌아가 같이 받치자.',
    meter:'손가락 셋',prompt:'창틀에 함께 걸기'};
  return {point,balance,face:0,showHero:here,title:'리안 옆 빈자리로 나가기',marker:'빈자리',
    hint:here?'겨울 “은결아, 나 여기 있어!”':'리안 “한겨울, 뒤에 서면 또 안 나와. 이리 와.”',
    meter:here?'다시 네 손가락':'손가락 셋',prompt:'은결에게 손 흔들기'};
}
function act(q,map,s){
  if(q.done||s.lost||s.done||s.focus!=='B'||s.z!==13||s.x!==[19,16,18][q.stage])return null;
  if(!q.stage){
    q.stage=1;
    return {done:false,msg:'은결이가 새끼손가락을 접고 끊어진 다리 쪽으로 한 발 내딛었다.'};
  }
  if(q.stage===1){
    q.stage=2;
    return {done:false,msg:'리안 “한겨울, 뒤에 서면 또 안 나와. 이리 와.”'};
  }
  q.done=true;
  return {done:true,msg:'은결이가 손가락 넷을 펴고 다리에서 물러났다. 나도 손을 흔들었다.'};
}
function grip(q,map,s){
  if(nearBoard(q,s))return {hero:[s.x,.831,12.774]};
  if(showing(q,s))return {hero:[18,1,12.77],motion:'wave'};
  return null;
}
// 손바닥을 동관 쪽으로 돌리고 엄지는 안에 넣는다. 새끼손가락만 접었다 펴서 세 명과 네 명을 구분한다.
function poseHand(a,model,amount,ikArm){
  const q=a.idle.q,k=amount,scale=a.node.scale.x,fold=a.target.fold;
  // 창가에 나란히 섰을 때 민서의 왼손은 어깨보다 아래에서 멈춘다.
  if(a.id===13){
    const {wave,hesitate,clock}=a.target;
    ikArm?.(a.idle,model,'left',(.024+.145*hesitate)/scale,(.675+.073*hesitate)/scale,(.154+.018*hesitate)/scale,.56,-1,-.28,k);
    const upper=BI.rightUpperArm,lower=BI.rightLowerArm;
    aimBone(q,upper,model.restDir.subarray(upper*3),-.73,.57,.41,k*wave);
    aimBone(q,lower,model.restDir.subarray(lower*3),.36*Math.sin(7*clock),1,.12,k*wave);
    rotZ(q,BI.head,.075*k*wave);
    return;
  }
  ikArm?.(a.idle,model,'right',-.215/scale,.935/scale,.196/scale,-.68,-1,-.31,k);
  setWorldRot(q,BI.rightHand,-.5,.5,-.5,.5,k);
  for(const finger of ['Index','Middle','Ring','Little','Thumb']){
    const key='right'+finger;
    for(const joint of ['Metacarpal','Proximal','Intermediate','Distal']){
      const id=BI[key+joint];
      if(id!==undefined)mixTo(q,id,0,0,0,1,k);
    }
  }
  for(const [f,v] of [['Index',.32],['Middle',.10],['Ring',-.14],['Little',-.38]])
    rotY(q,BI['right'+f+'Proximal'],k*v*(f==='Little'?1-fold:1));
  rotY(q,BI.rightThumbMetacarpal,-1.12*k);
  rotZ(q,BI.rightThumbMetacarpal,.57*k);
  rotY(q,BI.rightThumbProximal,-.67*k);
  rotY(q,BI.rightThumbDistal,-.53*k);
  rotZ(q,BI.rightLittleProximal,fold*k*1.32);
  rotZ(q,BI.rightLittleIntermediate,fold*k*1.48);
  rotZ(q,BI.rightLittleDistal,fold*k*.97);
}
function build(b,part){
  part('sliding-struts',t=>{
    for(const d of [-1,1])t.box(d*.33,.5,0,.043,1,.045,iron);
  });
  part('number-panel',t=>{
    t.box(0,-.203,0,.993,.076,.155,slate);
    t.rod(-.21,-.197,.105,.21,-.197,.105,.046,gold);
    for(const side of [-1,1])t.rod(side*.194,-.197,0,side*.194,-.197,.105,.026,iron);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.232;
      t.box(x,0,0,.225,.37,.087,slate);
      t.light(x,.156,0,.191,.025,.12,iron);
      for(const side of [-1,1]){
        const z=side*.053;
        t.tube(x,.077,z,.071,.024,.071,cream,0,0,Math.PI/2);
        t.box(x,-.015,z,.103,.096,.016,cream);
        for(const d of [-1,1])t.box(x+d*.032,-.092,z,.037,.083,.019,cream);
      }
    }
  });
}
function draw(b,at,map,s,q){
  // 서관 쪽 시선을 가리는 장식용 나무를 걷는다. 같은 크기의 낮은 돌담만 남긴다.
  for(const [x,z] of [[8,2],[10,5],[14,10]]){
    const y=at(x,z);
    b.box(x,y*.5-.182,z,.996,y+.40,.996,iron);
    b.box(x,y+.195,z,.963,.38,.963,slate);
    b.box(x,y+.403,z,.988,.042,.988,iron);
  }
  b.box(17,.013,12,.997,.162,.996,iron);
  // 13-4에서 펼친 네 칸을 슬라이드 레일에 올린다. 조명은 다음 거울에서 켠다.
  b.box(17.54,.347,12.666,4.085,.078,.114,slate);
  for(const x of [15.64,16.36,19.3]){
    b.box(x,.124,12.666,.074,.48,.083,iron);
    b.box(x,.419,12.666,.097,.115,.157,x<17&&q.stage>=2?mint:gold);
  }
  for(const x of [15.53,16.73,17.44,18]){
    b.box(x,at(Math.round(x),13)+.015,13,.389,.026,.058,x===18?gold:cream);
  }
  // 서관 창 바로 앞. 남은 다리 끝의 끊어진 황색선.
  b.box(X,.012,-.32,1.10,.182,1.025,iron);
  for(const d of [-1,1]){
    b.box(X+d*.47,.216,-.336,.032,.32,.043,iron);
    b.rod(X+d*.47,.38,-.73,X+d*.47,.32,.163,.047,cream);
    b.box(X+d*.33,.114,.104,.21,.019,.069,gold);
  }
}
function animate(group,q,map,s,time,dt,playing){
  const u=group.userData;
  group.visible=!!q;
  if(!q){u.ready=false;return;}
  const panel=group.getObjectByName('number-panel'),p=panel.position;
  const handling=nearBoard(q,s),engaged=s.focus==='B';
  const x=!q.stage?19:handling?s.x:16;
  const y=handling?1.028:q.stage===1?.713:.633;
  const active=engaged||q.done&&inRow(s)&&!s.visited.includes('A'),three=q.stage>0&&!showing(q,s);
  const e=u.ready?1-Math.exp(-18*dt):1;
  if(!u.ready){p.set(x,y,12.666);u.fold=+three;u.edge=+three;u.wave=0;u.ready=true;}
  p.x+=(x-p.x)*e;p.y+=(y-p.y)*e;
  u.fold+=(+three-u.fold)*Math.min(1,dt*11);
  u.edge+=(+three-u.edge)*Math.min(1,dt*5);
  const arm=group.getObjectByName('sliding-struts');
  arm.position.set(p.x,.364,p.z);
  arm.scale.y=Math.max(.04,p.y-.54);
  const close=active&&s.z===13&&(s.x===19&&q.stage<2||showing(q,s)&&s.x===18);
  const cut=close?(three?'three':q.stage?'again':'four'):'';
  if(cut!==u.cut){u.cut=cut;u.clock=0;}
  if(playing)u.clock+=dt;
  const actors=[];
  if(active){
    const handing=q.stage===1&&s.x===16&&inRow(s);
    actors.push({id:10,x:X,z:Z+.34*u.edge,angle:0,work:'count',target:{fold:u.fold}});
    actors.push({id:22,x:q.stage===2?15.69:15.53,z:12.59,angle:handing?1.31:Math.PI,
      ...(handing?{work:'cover',target:[15.786,.831,12.768]}:{})});
    // 네 손가락 확대가 끝나고 우리 쪽으로 시점이 돌아온 직후 한 번만 움찔한다.
    const hesitate=cut==='again'?Math.sin(Math.PI*Math.max(0,Math.min(1,(u.clock-1.54)/.82)))**2:0;
    if(playing)u.wave+=((q.stage?1:0)-u.wave)*Math.min(1,dt*9);
    actors.push({id:13,x:16.73,z:12.456,angle:Math.PI,work:'count',target:{wave:u.wave,hesitate,clock:time}});
    if(inRow(s))actors.push({id:1,x:17.44,z:12.456,angle:q.stage===2?2.24:Math.PI});
  }
  return {actors};
}
// 첫 시점과 위에서 보기 모두 서관의 실제 손을 본다. 걸음이나 시점 회전으로 즉시 벗어날 수 있다.
function detail(cam,group,s,ratio){
  const u=group?.userData;
  if(!u||!inRow(s)||s.lookAway)return false;
  const q=s.floor?.q;
  if(!q||s.focus!=='B')return false;
  cam.aspect=ratio;
  if(u.cut&&u.clock<1.54){
    cam.fov=Math.max(49,2*Math.atan(.273/(.45*ratio))*180/Math.PI);
    cam.position.set(X-.126,1.176,Z+.34*u.edge+.655);
    cam.lookAt(X-.126,1.123,Z+.34*u.edge+.172);
    return true;
  }
  // 확대 컷 뒤에는 위에서 보기를 복원하고, 직접 시점을 바꾸면 즉시 빠져나간다.
  if(s.mode==='over'&&(!u.cut||u.clock>3.2))return false;
  if(s.mode==='first'&&!showing(q,s)){
    if(s.dir!==0)return false;
    const center=Math.min(s.x+.12,18.8);
    const back=Math.max(1.08,1.36/ratio-.28);
    cam.fov=83;
    cam.position.set(center,1.337,13+back);
    cam.lookAt(center,.807,12.68);
  }else{
    if(!q.stage&&s.x!==19)return false;
    const front=showing(q,s);
    const center=front?16.80:17.38;
    cam.fov=Math.max(38,2*Math.atan((front?1.86:2.7)/(ratio*4.44))*180/Math.PI);
    cam.position.set(center,2.65,front?8.33:17.25);
    cam.lookAt(center,.725,12.73);
  }
  return true;
}
export const floorWindow={key:'13-5',focus:'B',label:'창가 손잡이',extra:6,
  start:()=>({stage:0,done:false}),view,act,grip,build,draw,animate,poseHand,detail,
  hide:(x,z)=>x===6&&z===0||x===8&&z===2||x===10&&z===5||x===14&&z===10,
  height:(x,z)=>x===6&&z===0?.104: x===17&&z===12?.094:undefined};
