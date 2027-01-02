// 6일차 화물대. 견학차는 남쪽 벽 위의 경사 레일에 있다. 북쪽 세 칸은 겨울의 작업 통로다.
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const here=(s,[x,z])=>s.x===x&&s.z===z;
const slope=.079,axle=.836;
function cart(q,map,s){
  const {x,z,i,roll}=state(q,map,s);
  const floor=(map.level[(z+1)*map.w+x]-.5)*.32+.064;
  const pitch=Math.atan(slope+(i===3 ? .17 : 0)/axle);
  const rear=x+roll-.524,cy=floor+.257+(rear-x)*slope;
  // 3D 그룹의 회전 중심은 뒷바퀴 축이다. 동료의 손은 같은 변환으로 계산한다.
  const pin=(a,b,c)=>[rear+a*Math.cos(pitch)-b*Math.sin(pitch),cy+a*Math.sin(pitch)+b*Math.cos(pitch),z+.94+c];
  return {rear,cy,pitch,Z:z+.94,handle:pin(-.138,.493,-.261),front:pin(.782,.376,-.716)};
}
function start(map,s,history,escape){
  return {stage:0,strap:escape?.strap??null,pier:0,done:false};
}
function state(q,map,s){
  const [x,z]=map.marks.A;
  const i=q.stage,near=s.z===z&&Math.abs(s.x-x)<=1;
  // 1부두 지도는 가운데, 2부두 받침판은 그 서쪽. 지나쳐도 돌아가 고를 수 있다.
  const two=q.done?q.pier===2:near&&s.x===x-1;
  const point=[x+[0,-1,0,1,two?-1:0][i],z];
  const advance=i===4||i===3&&here(s,[x+1,z]);
  const roll=advance ? .70 : !i ? .13 : 0;
  return {x,z,i,near,two,point,advance,roll};
}
function actors(q,map,s){
  const {x,z,i}=state(q,map,s);
  const {handle}=cart(q,map,s);
  const dy={id:22,x:handle[0]-.29,z:z+.497,angle:1.018,work:'team',target:handle};
  const min={id:13,x:x+1.408,z:z+.318,angle:-.45,work:'cover',target:[x+1.07,.842,z+.536]};
  if(i<3)Object.assign(min,{x:x+.968,z:z+.402,target:[x+.639,.842,z+.536]});
  if(i===4){
    // 도윤의 어깨는 민서의 오른손 쪽에 둔다. 두 사람이 겨울의 한 걸음 뒤에서 나란히 돌아선다.
    const a=x+clamp(s.x-x,-1,1)+.37;
    Object.assign(dy,{x:a,z:z+.347,angle:-Math.PI,work:'',target:null});
    Object.assign(min,{x:a+.421,z:z+.451,angle:-Math.PI/2,work:'cover',target:[a+.071,1.05,z+.312]});
  }
  return [dy,min];
}
function view(q,map,s){
  const {i,x,point,two,advance}=state(q,map,s);
  const step=(marker,title,prompt,meter,hint)=>({point,marker,title,prompt,meter,hint,actors:actors(q,map,s)});
  if(i===0)return step('견학차','걸린 앞바퀴 살피기','도윤과 손잡이 잡기','문턱에 걸림',
    '도윤 “잡았어. 근데 앞을 들면 또 우리 쪽으로 밀릴 것 같아.”');
  if(i===1)return step('뒷바퀴','밀려오는 바퀴 막기','고임목 끼우기','서쪽으로 밀림',
    '민서 “노란 쐐기 보여? 뒷바퀴가 굴러오는 쪽에 대 봐.”');
  if(i===2)return step('앞바퀴','문턱에 걸린 앞바퀴 띄우기','앞바퀴만 띄우기','뒷바퀴 고정',
    '도윤 “이제 손에 힘 안 줘도 멈춰 있어. 네가 앞을 들면 내가 밀게.”');
  if(i===3)return step('문고리','도윤과 문턱 넘기','바퀴 잠그기',advance?'문턱 통과':'앞바퀴 들림',
    advance?'민서 “문 열었어! 이제 발로 잠금쇠 눌러 줘!”':'민서 “오른손으로 문 잡았어! 바퀴를 띄운 채 동쪽으로 한 칸 와.”');
  return step(two?'2부두 장부':'1부두 장부','두 부두 중 장부 하나 챙기기',two?'2부두 기록과 판 챙기기':'1부두 기록과 지도 챙기기',
    two?'2부두 · 받침판':'1부두 · 지도',
    two?'2부두 장부에 받침판이 붙어 있다. 동쪽 한 칸에는 1부두 지도.':
       s.x===x?'1부두 지도는 여기. 서쪽으로 한 칸 가면 2부두 받침판을 챙길 수 있다.':
       '도윤 “민서야, 그때 네 어깨 잡고 걸었잖아. 이번엔 내 어깨 잡아.”');
}
function act(q,map,s){
  const {i,point,two}=state(q,map,s);
  if(!here(s,point)||q.done||s.lost||s.done||s.focus!=='A')return {done:false,msg:view(q,map,s).hint};
  if(i<4){
    q.stage++;
    const messages=[
      q.strap===true?'도윤 “민서야, 그때 네 가방끈이 잡아 줬는데…” 뒷바퀴가 서쪽으로 굴렀다.':
      q.strap===false?'도윤 “민서야, 그때 네가 바퀴 밑에 가방을 넣었지?” 뒷바퀴가 서쪽으로 굴렀다.':
      '앞바퀴가 턱에 부딪쳤다. 손잡이를 잡은 도윤이 한 발 밀렸다.',
      '바퀴가 노란 쐐기에 걸렸다. 도윤이 손가락을 하나씩 펴 보였다.',
      '겨울이 앞바퀴를 띄우자 도윤이 손잡이를 밀었다. 민서가 오른손으로 문을 잡았다.',
      '철컥. 도윤 “민서야, 왼팔 당기지? 기차에선 내가 네 어깨 짚었잖아. 이번엔 내 쪽에 기대.”'
    ];
    return {done:false,msg:messages[i]};
  }
  q.done=true;q.pier=two?2:1;
  const text=two?'2부두 장부의 받침판을 챙겼다.':'1부두 장부에서 부두 지도를 꺼냈다.';
  const memory=q.pier+'부두 녹음에서 긴 경적은 06시 15분 '+(two?'10':'08')+'초에 시작한다.';
  return {done:true,msg:'민서가 오른손으로 도윤의 어깨를 짚고 문턱을 넘었다. 문 뒤에 ‘동백 2호 출항 취소’가 붙어 있다. '+text+' '+memory,
    evidence:{fact:two?'pierTwo':'pierOne',route:two?'bridge':'scan',text,memory}};
}
function hide(x,z,map){
  const [a,b]=map.marks.A;
  return (z===b||z===b+1)&&Math.abs(x-a)<=1;
}
function height(x,z,map){
  if(hide(x,z,map))return .149;
}
function grip(q,map,s){
  const {x,z,i}=state(q,map,s);
  if(s.z!==z||!(i===2&&s.x===x||i===3&&(s.x===x||s.x===x+1)))return;
  const hero=cart(q,map,s).front;
  hero[0]+=(s.x-hero[0])*.12;
  hero[2]+=.017;
  return {hero};
}
function frame(cam,map,s,ratio){
  if(!s.floor||!state(s.floor.q,map,s).near||s.dir!==2)return;
  const [x,z]=map.marks.A,side=(s.x-x)*.68,paired=s.floor.q.stage===4;
  cam.fov=Math.max(cam.fov,ratio<.85?92:72);
  cam.position.set(x+side,1.79,z-.5);
  cam.lookAt(x+(paired?s.x-x+.352:side),.74,z+.782);
}
function draw(b,at,map,s,q){
  const {x,z,i}=state(q,map,s);
  const {box,light,rod}=b,Y=Math.max(at(x-1,z+1),at(x,z+1),at(x+1,z+1))+.064;
  const Z=z+.94,black=0x213444,metal=0xb6c7da,gold=0xffba32,teal=0x67fbd6,blue=0x2e6c9b,red=0xb03b32;
  const tilt=Math.atan(slope),lane=u=>Y+(u-x)*slope+.12;
  box(x,-.115,z,2.994,.528,.999,metal);
  box(x,-.115,z+1,2.994,.528,.999,black);
  for(let j=0;j<6;j++)box(x-1.24+j*.498,.152,z+.438,.317,.009,.054,gold);
  // 경사 아래쪽의 고임목과 동쪽의 작은 문턱은 수레가 지나간 뒤에도 남아 있다.
  box(x,Y-.058,Z,2.99,.114,.99,black);
  for(const d of [-1,1]){
    const zz=Z+d*.224;
    box(x,lane(x)-.04,zz,2.99,.082,.156,metal,tilt);
    box(x+.62,lane(x+.62)+.047,zz,.14,.103,.194,red);
    if(i>=2){
      box(x-.762,lane(x-.762)+.048,zz,.186,.094,.178,gold);
      rod(x-.851,lane(x-.762)+.127,zz,x-.674,lane(x-.762)+.018,zz,.051,gold);
    }
  }
  for(const d of [-1,1]){
    const post=x+.63,zz=Z+d*.41;
    box(post,Y+.556,zz,.07,1.11,.065,blue);
    light(post,Y+1.041,zz,.078,.093,.078,i>=3?teal:gold);
  }
  // 민서가 문을 밀고 있는 동안만 통과 신호가 들어온다.
  const gateX=x+(i>=3?1.07:.64);
  rod(x+.63,Y+.629,Z-.41,gateX,Y+.629,Z+(i>=3?-.404:.4),.045,metal);
  rod(gateX,Y+.556,Z+(i>=3?-.404:.4),gateX,Y+.752,Z+(i>=3?-.404:.4),.066,gold);
  // 문턱 너머의 풋 브레이크와 바퀴 옆 잠금쇠.
  const brake=i===4;
  box(x+1,.196,z+.211,.225,brake?.041:.094,.178,brake?teal:gold);
  rod(x+1,.179,z+.213,x+1,lane(x+1)+.008,z+.608,.054,black);
  box(x+1,lane(x+1)+(brake?.13:.033),z+.644,.194,.066,.054,brake?teal:metal);
  if(i===1)light(x-.97,lane(x-.94)+.12,Z,.193,.201,.354,gold);
  if(i===4)for(let n=1;n<=2;n++){
    const u=x+(n===1?-.196:-1.073),y=lane(u)+.176;
    box(u,y,Z,.427,.105,.493,n===1?blue:gold);
    box(u,y+.059,Z,.348,.016,.422,0xfff0cd);
    for(let j=0;j<n;j++)box(u+(j-(n-1)/2)*.1,y+.072,Z,.049,.016,.237,black);
  }
}
function build({box,tube,rod}){
  const black=0x213444,metal=0xb6c7da,gold=0xffba32,blue=0x2e6c9b;
  for(const x of [0,axle])for(const d of [-1,1]){
    tube(x,0,d*.224,.274,.098,.274,black,0,0,Math.PI/2);
    tube(x,0,d*.279,.157,.023,.157,gold,0,0,Math.PI/2);
    tube(x,0,d*.294,.055,.023,.055,black,0,0,Math.PI/2);
  }
  box(.418,.154,0,1.09,.117,.642,blue);
  for(const d of [-1,1]){
    const u=.418+d*.221;
    box(u,.332,0,.397,.264,.496,d>0?0x985338:0x996a3d);
    box(u,.482,0,.414,.036,.516,0xf1b164);
    for(const sign of [-1,1])box(u+sign*.11,.335,0,.029,.331,.532,metal);
    rod(0,.177,d*.216,-.138,.493,d*.216,.044,metal);
    rod(.782+d*.117,.176,-.314,.782+d*.117,.376,-.716,.036,metal);
  }
  rod(-.138,.493,-.365,-.138,.493,.232,.067,black);
  rod(.633,.376,-.716,.931,.376,-.716,.061,gold);
}
function animate(group,q,map,s,time,dt){
  group.visible=!!q;
  if(!q){group.userData.rolling=false;return;}
  const {rear,cy,pitch,Z}=cart(q,map,s),p=group.position,r=group.rotation;
  const k=group.userData.rolling?1-Math.exp(-13*Math.max(0,dt)):1;
  p.set(p.x+(rear-p.x)*k,p.y+(cy-p.y)*k,Z);
  r.z+=(pitch-r.z)*k;
  group.userData.rolling=true;
}
export const floorChock={key:'6-6',focus:'A',label:'견학차',extra:9,start,view,act,hide,height,frame,grip,draw,build,animate};
