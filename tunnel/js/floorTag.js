// 10-4 창가의 이름표. 민서의 손이 떨린 뒤, 왼쪽에서 줄을 잡거나 오른쪽에 의자를 펴 준다.
import {BI,aimBone,rotX,setWorldRot} from './charanim.js';

const paper=0xfff3c8,ink=0x213646,steel=0x568096,blue=0x70cdff,amber=0xffbf48,mint=0x79ffd2;
const row=s=>s.z===3&&s.x>=11&&s.x<=13;
const grips=[[13,.88,2.714],[11.886,.876,2.758],[11,.754,2.727],[13,.879,2.724]];
const start=()=>({stage:0,role:'',done:false});
const choice=q=>q.stage===2&&!q.role;
function position(q,s){
  if(!q.stage)return 13;
  if(choice(q))return s.x>=13?13:11;
  return 12;
}
function people(q){
  const rest=q.role==='rest',held=q.role==='held';
  const min={id:13,x:12.397,z:2.585,angle:-.525,work:'cover',target:[12.172,.845,2.68]};
  const dy={id:22,x:11.463,z:3.371,angle:2.52};
  if(choice(q))Object.assign(min,{work:'',target:null});
  if(rest){
    Object.assign(min,{x:13.349,z:2.578,angle:-.18,work:'sit',target:{top:.426}});
    Object.assign(dy,{x:12.455,z:3.382,angle:2.409,work:'cover',target:[12.649,.81,3.217]});
  }else if(held){
    Object.assign(min,{target:[12.136,.842,2.685]});
    Object.assign(dy,{work:'cover',target:[11.613,.751,3.134]});
  }
  return [min,dy];
}
function view(q,map,s){
  const x=position(q,s),here=row(s)&&s.x===x,hold=x===11;
  const base={point:[x,3],face:0,actors:people(q),balance:row(s)};
  function show(title,marker,prompt,hint,meter){return {...base,title,marker,prompt,hint,meter};}
  if(!q.stage)return show('민서와 뒤집힌 이름표 찾기','창가','띠 끝 잡기',
    here?'민서 “맨 끝에, 저 파란 선 보여?”':'민서가 이름표 줄에 손을 댔다. 창가로 가 보자.','뒤섞인 이름표');
  if(q.stage===1)return show('줄을 따라 파란 띠까지 한 칸','파란 띠','겹친 띠 걷기',
    here?'민서 “내가 뒤집을게. 잠깐… 손이 자꾸 떨려.”':'왼쪽으로 한 칸. 파란 선이 옆 이름표 밑까지 이어진다.','파란 선');
  if(choice(q))return show('왼쪽 줄을 잡거나 오른쪽 의자 펴기',hold?'왼쪽 줄':'오른쪽 의자',
    hold?'줄을 팽팽하게 잡기':'민서에게 의자 펴 주기',
    !here?'서쪽에서 줄을 잡아 주면 민서가 읽는다. 동쪽에 의자를 펴 주면 내가 읽는다.':
    hold?'민서 “줄만 멈추면 내가 넘길 수 있어.” 오른쪽 의자로 가도 된다.':
      '도윤 “민서랑 내가 여기 있을게. 네가 대신 봐 줄래?” 왼쪽 줄로 가도 된다.','줄 잡기  ←  →  의자 펴기');
  const shared=q.role==='held';
  return show(shared?'민서가 넘긴 띠에 집게 걸기':'민서 대신 이름표 뒤집기','파도 무늬',
    shared?'집게 걸어 고정하기':'뒤집어 고정하기',
    shared?'민서 “파도 맞아! 내가 이쪽 잡고 있을게.”':'도윤 “내가 옆에 있을게. 겨울아, 가운데 띠 좀 부탁해.”',
    shared?'민서가 뒤집은 띠':'의자에서 기다리는 민서');
}
function act(q,map,s){
  if(q.done||s.lost||s.focus!=='B'||!row(s)||s.x!==position(q,s))return null;
  if(!q.stage){q.stage++;return {done:false,msg:'끝자락을 잡자 파란 선이 그려진 띠가 바로 왼쪽에서 흔들렸다.'};}
  if(q.stage===1){q.stage++;return {done:false,msg:'민서가 손을 뗐다. 도윤 “저 의자 펴 줄까?”'};}
  if(q.stage===2){
    q.role=s.x===11?'held':'rest';q.stage++;
    return {done:false,msg:q.role==='held'?'줄이 팽팽해졌다. 민서가 천천히 이름표를 넘겼다.':
      '의자를 펴자 민서가 앉았다. 도윤이 옆에서 물병을 열어 줬다.'};
  }
  q.done=true;
  const held=q.role==='held';
  const text=held?'민서가 띠를 펼치자 도윤이 파도 무늬를 수첩에 베꼈다.':
    '거꾸로 걸린 띠를 돌려 끼웠다. 민서 “나도 여기서 보여. 파도야!”';
  const memory=held?'내가 줄을 잡고 민서가 뒤집은 이름표. 도윤은 수첩에 파도를 그려 뒀다.':
    '민서에게 의자를 펴 줬다. 도윤이 곁에 있는 동안 내가 파도 띠를 뒤집었다.';
  return {done:true,msg:text,evidence:{fact:held?'tagHeld':'tagRest',text,memory}};
}
function grip(q,map,s){
  if(!row(s)||s.x!==position(q,s))return;
  const i=!q.stage?0:choice(q)?s.x===11?2:3:1;
  return {motion:'cover',hero:grips[i]};
}
function frame(cam,map,s,ratio){
  if(s.focus!=='B'||!row(s)||s.dir!==0||!s.floor)return;
  const middle=s.floor.q.role==='rest'?12.51:12+(s.x-12)*.45;
  const deep=ratio<.84?Math.max(1.45,1.015/ratio):.975;
  cam.fov=Math.max(cam.fov,ratio<.84?94:78);
  cam.position.set(middle,1.234,3+deep);
  cam.lookAt(middle,.773,2.684);
}
// 같은 회차의 두 의자에 사용하는 자세. 앉은 높이에 맞게 무릎을 굽히고 발은 바닥에 둔다.
export function sit(a,model,w,ikArm){
  const {q,hips}=a.idle,{position,rotation,scale}=a.node,k=scale.x;
  const level=a.target.top-position.y+.069,hip=model.restPos[BI.leftUpperLeg*3+1]*k;
  hips[1]+=(1+(level-hip)/(model.hipsHeight*k)-hips[1])*w;
  rotX(q,BI.spine,.10*w);
  for(const side of ['left','right']){
    const d=side==='left'?1:-1,u=BI[side+'UpperLeg'],l=BI[side+'LowerLeg'],f=BI[side+'Foot'];
    const A=model.boneLen[u]*k,B=model.boneLen[l]*k;
    const y=model.restPos[f*3+1]*k-level,z=A+.024;
    const len=Math.min(A+B,Math.hypot(y,z)),along=(A*A-B*B+len*len)/(2*len);
    const lift=Math.sqrt(Math.max(0,A*A-along*along));
    const dy=(along*y+lift*z)/len,dz=(along*z-lift*y)/len;
    const aim=(i,x,y,z)=>aimBone(q,i,model.restDir.subarray(i*3),x,y,z,w);
    aim(u,-.008*d,dy,dz);aim(l,.008*d,y-dy,z-dz);
    setWorldRot(q,f,0,.025*d,0,.9997,w);
    aim(BI[side+'UpperArm'],.09*d,-.96,.27);aim(BI[side+'LowerArm'],-.31*d,-.38,.84);
  }
  if(a.target.tip){
    const [x,y,z]=a.target.tip,dx=x-position.x,dz=z-position.z;
    const c=Math.cos(rotation.y),s=Math.sin(rotation.y),r=(dx*c-dz*s)/k;
    ikArm?.(a.idle,model,r>0?'left':'right',r,(y-position.y)/k,(dx*s+dz*c)/k-.023,Math.sign(r)*.62,-1,-.31,w);
  }
}
function draw({box,light,rod,tube},at,map,s,q){
  const held=q.role==='held',rest=q.role==='rest';
  // 이름표를 밑에서 걷으면 팽팽해진 줄과 집게 사이가 벌어진다.
  for(const x of [10.831,12.809]){
    box(x,.56,2.594,.059,1.09,.088,steel);
    box(x,.214,2.594,.254,.089,.207,ink);
  }
  const y=x=>1.09-(held?0:.086)*(1-Math.abs(x-11.82));
  for(const x of [10.831,11.82])rod(x,y(x),2.616,x+.989,y(x+.989),2.616,.028,held?mint:paper);
  for(const sign of [-1,1])for(let i=0;i<3;i++){
    const x=12+sign*((q.stage>1?.352:.169)+.178*i);
    if(x>12.79)continue;
    const v=y(x)-.19;
    box(x,v,2.621,.163,.344,.021,i%2?paper:0xf5ba80,0,0,sign*(held?.016:.111));
    box(x,y(x)-.025,2.638,.051,.081,.029,ink);
    for(let k=0;k<3;k++)box(x,v+.064-k*.052,2.639,.088-k*.013,.014,.01,steel);
  }
  const tx=q.stage?11.797:12.673;
  box(tx,1.047,2.687,.087,.096,.071,q.done?mint:amber);
  if(q.stage<2)box(tx-.047,.86,2.737,.23,.334,.016,paper,0,0,-.133);
  if(held)rod(tx+.158,.847,2.698,12.136,.842,2.685,.033,mint);
  // 줄의 손고리와 접이식 의자. 어느 쪽에서도 건드리기 전에는 되돌아갈 수 있다.
  rod(10.922,1.085,2.616,11,.751,2.717,.028,amber);
  box(11,.751,2.717,.213,.062,.062,held?mint:amber);
  box(13.298,.628,2.49,.38,.377,.063,steel);
  if(rest){
    box(13.298,.393,2.631,.396,.066,.356,0x9a614b);
    for(const x of [13.143,13.453])for(const z of [2.512,2.749])box(x,.233,z,.038,.315,.038,steel);
    tube(12.655,.786,3.219,.113,.252,.113,blue);
    tube(12.655,.93,3.219,.058,.045,.058,paper);
  }else{
    box(13.221,.568,2.59,.384,.391,.062,0x9a614b);
    rod(12.961,.881,2.728,13.332,.881,2.56,.044,amber);
  }
  if(held){
    box(11.624,.72,3.149,.267,.036,.211,paper);
    for(let i=0;i<4;i++)rod(11.532+i*.044,.746,3.153+(i%2?.022:-.022),11.576+i*.044,.746,3.153+(i%2?-.022:.022),.015,blue);
  }
  for(const x of [11,12,13])light(x,at(x,3)+.014,3.259,.42,.021,.058,x===12?blue:choice(q)?amber:steel);
}
function build(b,layer){
  layer('wave-tag',({box,rod,light})=>{
    box(0,-.176,0,.342,.395,.029,paper);
    for(const d of [-1,1]){
      const mark=d>0?blue:steel;
      for(let i=0;i<4;i++)rod(-.142+i*.071,-.14+(i%2?.029:-.029),d*.022,
        -.071+i*.071,-.14+(i%2?-.029:.029),d*.022,.024,mark,'lit');
      for(let i=0;i<2;i++)light(0,-.221-i*.048,d*.017,.198-.047*i,.019,.009,d>0?ink:0xa4855c);
    }
  });
}
// 힘이 빠지면 조각이 펄럭인다. 줄을 잡으면 민서가 바로 돌리고, 의자를 펴면 겨울이 돌아온 뒤 돌린다.
function animate(group,q,map,s,time,dt,playing){
  group.visible=!!q;
  const state=group.userData;
  if(!q){state.phase=null;return;}
  const tag=group.getObjectByName('wave-tag');
  const turn=q.role==='held'||q.done,tx=q.stage?11.797:12.673;
  if(state.phase==null){
    state.phase=0;state.flip=turn?1:0;state.x=tx;
  }
  if(playing){
    state.phase+=dt;
    state.flip=Math.min(1,Math.max(0,state.flip+(turn?dt:-dt)*2.54));
    state.x+=(tx-state.x)*(1-Math.exp(-14*dt));
  }else if(q.done)state.flip=1;
  const t=state.flip;
  tag.position.set(state.x,1.047,2.684);
  tag.rotation.y=Math.PI*(1-t*t*(3-2*t));
  tag.rotation.z=turn?0:(q.role==='rest'?.035:.116)*Math.sin(state.phase*8);
}
export const floorTag={key:'10-4',focus:'B',label:'이름표 줄',extra:9,start,view,act,draw,grip,frame,sit,build,animate,hide:(x,z)=>row({x,z})};
