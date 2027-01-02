// 1-1. C의 작은 거울은 드론의 시선을 잡는다. 착륙 신호는 A의 큰 반사경으로 보낸다.
// X축을 따라 난 손잡이를 서쪽으로 밀면 거울이 위를 향한다.
const rail=(x,z,m)=>z===m.marks.C[1]&&x<=m.marks.C[0]&&x>=m.marks.C[0]-2;
function start(m,s,history,escape){
  if(s.visited?.includes('C'))return {stage:3,done:true};
  const q={stage:0,done:false};
  if(escape?.ridge==='wave'||escape?.ridge==='light')q.ridge=escape.ridge;
  return q;
}
function bearing(q,map,s){
  const [x,z]=map.marks.C,inside=rail(s.x,s.z,map);
  // 1부 선택이 없는 저장과 예전 조작 도중의 저장은 동쪽 끝에서 시작한 그대로 둔다.
  const end=q.ridge==='wave'?2:0;
  const position=q.stage>=2?1:q.stage===1?Math.max(0,Math.min(2,x-s.x)):end;
  const point=[x-(q.stage===1?1:q.stage===0?end:0),z];
  return {inside,position,point,ready:point[0]===s.x&&point[1]===s.z};
}
function view(q,map,s){
  const {point,inside,position,ready}=bearing(q,map,s);
  if(!q.stage){
    const wave=q.ridge==='wave';
    const approach=wave?'민서 “우리가 손을 흔들 때 저 빛이 드론 위로 스쳤어. 이쪽 끝에서 봐!”':
      q.ridge==='light'?'도윤 “우리가 비춘 쪽이야. 드론 밑에 초록색 마름모 보여?”':
      '민서 “저 비탈이 번쩍일 때 드론이 멈췄어. 길가에 거울이 있어!”';
    return {point,title:'드론이 멈춘 비탈 살피기',meter:'비탈 거울',prompt:'손잡이 잡기',
      hint:ready?(wave?'민서 “거울이 위로 기울었어. 여기서 밀면 내려갈까?”':
        '민서 “여기 손잡이가 있어. 옆으로 밀면 거울이 들릴 것 같아.”'):approach};
  }
  if(q.stage===1){
    const hint=!inside?'손잡이는 그대로야. 줄무늬 가운데로 돌아오면 바로 고정할 수 있어.':
      position===1?'민서 “멈췄어! 우리 쪽으로 내려온다. 그 각도로 고정해 줘!”':
      s.mode==='first'&&s.dir!==1?'민서 “동쪽으로 돌아봐. 거울이랑 드론이 같이 보여.”':
      position===0?(s.mode==='first'?'민서 “빛이 너무 낮아. 드론을 보면서 한 발만 물러서 봐.”':
        '민서 “빛이 기체 아래로 지나가. 줄무늬를 따라 왼쪽으로 한 발!”'):
        (s.mode==='first'?'민서 “빛이 너무 높아. 드론 쪽으로 한 발만 더!”':
          '민서 “빛이 기체 위로 갔어. 줄무늬를 따라 오른쪽으로 한 발!”');
    return {point,balance:inside,beacon:ready,title:'걸어서 반사광 높이 바꾸기',
      meter:inside?['빛이 낮다','빛이 드론에 닿았다','빛이 높다'][position]:'줄무늬 밖',prompt:'거울 고정하기',hint};
  }
  if(q.done)return {point,title:'드론 아래 수광판 확인',meter:'마름모 수광판',prompt:'관찰 완료',
    hint:'정차대 반사경으로 빛을 보내 드론을 착륙시키자.'};
  return {point,beacon:true,title:'드론 밑의 불빛 확인하기',meter:'기체가 낮아졌다',prompt:'기체 아래 살피기',
    hint:ready?'리안 “저 밑에 초록색으로 빛나는 게 보여?”':
      Math.abs(s.x-point[0])+Math.abs(s.z-point[1])===1?'리안 “내가 손잡이 잡을게. 드론 밑으로 한 걸음만 더 가 봐.”':
      '리안 “내가 손잡이 잡고 있어. 기체 밑 초록빛이 보이는 데까지 와 줘!”'};
}
function act(q,map,s){
  if(q.done||s.done||s.lost||s.focus!=='C')return {done:false,msg:'지금은 거울을 움직일 수 없어.'};
  if(!bearing(q,map,s).ready)return {done:false,msg:view(q,map,s).hint};
  const first=s.mode==='first',wave=q.ridge==='wave';
  const msg=[
    wave?(first?'손잡이를 잡았다. 기체 쪽으로 한 발만 가 보자. ↑ 앞으로':
      '손잡이를 잡았다. 오른쪽으로 한 발 밀어서 빛을 낮춰 보자.'):
      (first?'손잡이를 잡았다. 드론 쪽을 보고 한 발 물러서자. ↓ 뒤로':
        '손잡이를 잡았다. 왼쪽으로 한 발 밀어서 빛을 올려 보자.'),
    '빛이 닿자 드론이 내려왔다. 기체 밑으로 한 걸음 더 가 보자.',
    '무전기를 내려 준 고리에 빨간 끈으로 사진이 매달려 있다.\n리안 “저기 ‘구조’라고 적혀 있어! 내가 착륙대로 갈게. 겨울아, 큰 거울로 신호 보내 줘!”'
  ][q.stage];
  q.stage++;
  q.done=q.stage===3;
  return {msg,done:q.done};
}

const gold=0xffbd52,metal=0x28435e,silver=0xb5e7ea;
// 수평 방향을 0으로 측정한다. 반사 방향은 거울 기울기 변화량의 두 배만큼 달라진다.
const incoming=-.77;
const center=(x,z)=>[x-.18,.742,z-.342];
const aligned=Math.atan2(1.48-.266-.742,.96+.18);
function draw(b,at,map,s,q){
  q??=start(map,s);
  const [x,z]=map.marks.C,[X,Y,Z]=center(x,z);
  const {position}=bearing(q,map,s);
  const alpha=aligned+(position-1)*.70,angle=(alpha+incoming)/2;
  const green=position===1?0x72ffcb:gold;
  // 3칸 손잡이. 각 칸 아래의 물이 보이도록 짧은 점선만 얹는다.
  for(let n=0;n<3;n++){
    const y=at(x-n,z)+.023;
    for(const i of [-1,0,1])b.light(x-n+i*.28,y,z+.334,.183,.031,.078,n===position?green:0x87b5c4);
  }
  b.rod(x-2.04,.358,Z,x,.358,Z,.074,metal);
  b.rod(x-position-.08,.356,Z,x-position-.08,.593,Z,.075,silver);
  b.box(x-position-.08,.595,Z,.106,.104,.355,gold);
  b.rod(X,.132,Z,X,Y,Z,.093,metal);
  b.tube(X,.177,Z,.386,.166,.386,metal);
  // 반사면을 받침보다 살짝 높게 두고 빛이 거울에서 방향을 바꾸는 모습이 보이게 한다.
  const plate=(offset,w,h,d,color,lit=false)=>(lit?b.light:b.box)(
    X-Math.sin(angle)*offset,Y+Math.cos(angle)*offset,Z,w,h,d,color,angle);
  plate(-.039,.809,.081,.554,metal);
  plate(.006,.746,.022,.491,silver,true);
  plate(.023,.246,.017,.259,green,true);
  if(!q.stage&&!q.ridge)return;
  const ray=(a,l,r,c)=>b.rod(X,Y+.052,Z,X+Math.cos(a)*l,Y+.052+Math.sin(a)*l,Z,r,c,'lit');
  ray(incoming+Math.PI,1.34,.037,0xffefa7);
  // 명중한 광선의 끝점은 fly에서 실제 수광판 위치까지 이어진다.
  if(position!==1)ray(alpha,1.42,.046,gold);
}

// fieldWorld.fly의 기본 비행 갱신 직후 호출한다. 착륙부터는 원래 A 광선과 B 받침 연출에 돌려준다.
function fly(drone,s,dt){
  const f=s.floor||s.solvedFloor;
  if(f?.focus!=='C')return;
  if(drone.landing>0||s.visited?.includes('A'))return;
  const hit=f.q.stage>=2||f.beacon;
  const {hull,shade,beam,ox,oz}=drone;
  const goal=hit?1:0,step=Math.max(0,dt)*(hit?1.24:1.76);
  let t=drone.signal??(f.q.stage>=2?1:0);
  t+=Math.sign(goal-t)*Math.min(step,Math.abs(goal-t));drone.signal=t;
  if(!t)return;
  const eased=t*t*(3-2*t),u=1-eased;
  hull.position.x=ox+(hull.position.x-ox)*u;
  hull.position.y=1.48+(hull.position.y-1.48)*u;
  hull.rotation.set(hull.rotation.x*u,hull.rotation.y*u,hull.rotation.z*u);
  shade.position.x=hull.position.x;
  if(!hit)return;
  // 기체가 내려오는 동안에도 반사광은 초록색 마름모를 향한다.
  const [x,y,z]=center(ox-.96,oz+.65);
  const dx=hull.position.x-x,dy=hull.position.y-.266-y,dz=hull.position.z+.308-z;
  const length=Math.hypot(dx,dy,dz);
  beam.position.set(x+dx/2,y+dy/2,z+dz/2);
  beam.scale.set(.044,length,.044);
  // 단위 Y축에서 광선 방향으로 돌리는 사원수. 반대 방향이 될 수 없는 배치다.
  beam.quaternion.set(dz,0,-dx,length+dy).normalize();
  beam.material.opacity=.93;beam.visible=true;
}
// 손잡이 옆에서 동쪽(드론 쪽)을 향할 때만 시야를 들어 비탈과 기체를 함께 보여 준다.
function frame(first,map,s,ratio){
  if(!s.floor||s.dir!==1||!rail(s.x,s.z,map)||(s.floor.q.stage===0&&s.x!==s.floor.point[0]))return;
  const [x,z]=map.marks.C;
  // 서쪽 끝에서도 손잡이와 기체를 한 화면에 둔다.
  first.position.set(x-1.14,1.75,z+Math.max(1.94,2.04/ratio)-.34);
  first.lookAt(x-.74,1.16,z-.34);
}
export const floorBeacon={key:'1-1',focus:'C',label:'비탈 거울',extra:6,start,view,act,hide:rail,draw,fly,frame};
