// 13일 동관 식당. 끼인 우산과 내려앉은 차양을 함께 빼내야 서관 창에 답할 수 있다.
const amber=0xffb32b,lemon=0xffdf4e,slate=0x1b3545,iron=0x58748a,
      cream=0xffefcd,red=0xc14834,mint=0x66f6d9,ice=0xa8efff;
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const center=map=>map.marks.A[0]-2;
const choice='왼쪽 리안은 줄에 맺힌 물을 얼릴 수 있다. 오른쪽 도윤은 떨리는 걸쇠를 멈출 수 있다.';
const point=(q,map,s)=>{
  const [x,z]=map.marks.A,m=x-2;
  if(q.stage===1||q.stage===3)return [m,z];
  if(q.stage===2)return [s.x<m?m-1:m+1,z];
  return [x,z];
};
const height=q=>[1.33,.47,.84,.86,1.49][q.stage];
const resting=(q,map,s)=>q.stage===2&&s.z===map.marks.A[1]&&Math.abs(s.x-center(map))<=1;
function grip(q,map,s){
  if(!resting(q,map,s))return null;
  return {hero:[s.x,height(q)-.01,s.z-.345]};
}
function actors(q,map,s){
  const m=center(map),z=map.marks.A[1],lift=q.stage===2,free=q.stage>=4;
  const team=[-1,1].map(side=>{
    const hold=q.side===side||lift&&s.x===m+side&&s.z===z;
    const x=m+side*1.40;
    return {id:side===1?22:1,x,z:z-.44,angle:-side*.58,...(hold?{
      work:'cover',target:[m+side*1.16,.855,z-.36]
    }:{})};
  });
  const x=m-.58;
  team.push({id:13,x,z:z-.45,angle:free?Math.PI:0,work:'cover',
    target:free?[x+.21,.86,z-.71]:[x-.167,.73,z-.24]});
  // 서관의 은결. 반대편은 걸을 수 있는 판 바깥이다.
  if(q.stage===0||free)team.push({id:10,x:m+2.43,z:z-1.66,angle:-.12,
    ...(free?{work:'cover',target:[m+2.17,.81,z-1.48]}:{work:'wave'})});
  return team;
}
function view(q,map,s){
  const aim=point(q,map,s),reached=s.x===aim[0]&&s.z===aim[1];
  const common={point:aim,actors:actors(q,map,s)};
  if(!q.stage)return {...common,title:'차양 아래로 서관 창 보기',marker:'동관 창',meter:'다리 폐쇄',
    hint:q.hands?(reached?'민서 “은결이가 종이를 뒤집고 있어. 겨울아, 내가 우산 흔들게.”':'종이가 옆 창으로 옮겨 갔다. 식당 끝에서 손을 흔들어 보자.'):
      reached?'민서 “저기! 은결이가 뭘 들고 있어. 겨울아, 내가 우산 흔들게.”':'옆 건물 창에 은결이가 있다. 식당 끝 창문에서 손을 흔들어 보자.',
    prompt:'은결에게 손 흔들기'};
  if(q.stage===1)return {...common,title:'민서의 우산이 낀 차양 받치기',marker:'가운데 손잡이',meter:'툭툭 … 툭',
    hint:reached?'민서 “왼팔로는 못 들겠어. 내 오른손 옆, 노란 데 좀 받쳐 줘.”':'톡톡, 한 박자 쉬고 톡. 열차에서 내 등받이를 두드리던 소리다. 왼쪽으로 두 칸 가자.',
    prompt:'두 손으로 받쳐 띄우기'};
  if(q.stage===2){
    const left=aim[0]<center(map);
    return {...common,title:'차양을 받친 채 한쪽 끝으로',marker:left?'리안 쪽':'도윤 쪽',
      meter:'왼쪽 리안 · 오른쪽 도윤',
      hint:reached?(left?'리안 “줄에 물이 흘러서 자꾸 미끄러져. 여기 얼려서 묶을까?”':
        '도윤 “내 손에 떨림이 느껴져. 거꾸로 흔들어서 멈추면 걸쇠 좀 끼워 줄래?”'):
        resting(q,map,s)?choice:'힘이 풀리기 전에 노란 손잡이가 있는 창가로 돌아가자.',
      prompt:left?'리안과 줄 고정하기':'도윤과 걸쇠 끼우기'};
  }
  if(q.stage===3)return {...common,title:'민서와 우산 빼기',marker:'노란 우산',
    meter:q.side===1?'걸쇠 고정':'줄 고정',
    hint:reached?'민서 “네가 끝을 빼 주면 내가 펼칠게. 은결이가 기다려.”':
      q.side===1?'도윤 “내가 보고 있어. 민서가 우산 뺄 때까지 손 안 뗄게.”':'리안 “얼음이 줄을 잡았어. 가운데로 돌아가! 우산 끝이 아직 끼었어.”',
    prompt:'접힌 우산 빼 주기'};
  return {...common,title:'은결이 가리키는 표지 읽기',marker:'맞은편 창',meter:'노란 우산 두 개',
    hint:reached?'민서 “기차 그림 아래에 글씨 보여? 저기서 만나자는 건가 봐.”':'민서가 우산을 펴자 맞은편 우산이 옆으로 비켰다. 오른쪽 끝에서 은결이 든 표지를 읽자.',
    prompt:'만날 곳 확인하기'};
}
function act(q,map,s){
  const [x,z]=point(q,map,s);
  if(q.done||s.x!==x||s.z!==z||s.lost||s.done||s.focus!=='A')return {msg:'',done:false};
  if(q.stage===0){
    q.stage=1;
    return {msg:'쾅! 차양이 떨어져 우산 끝을 물었다. 민서가 창틀을 두드린다.',done:false};
  }
  if(q.stage===1){
    q.stage=2;
    return {msg:'겨울 “민서야, 들었어! 이번엔 내가 갈게.” 손을 펴자 차양이 떴다.',done:false};
  }
  if(q.stage===2){
    q.side=s.x-center(map);q.stage=3;
    return {msg:q.side===1?'도윤이 떨림을 잠재우자 걸쇠가 멎었다. 그 틈에 걸쇠를 끼웠다.':
      '리안이 물방울을 얼렸다. 매듭 위로 얼음이 맺히자 줄이 더 풀리지 않았다.',done:false};
  }
  if(q.stage===3){
    q.stage=4;
    return {msg:'우산 끝이 쏙 빠졌다. 민서가 오른손으로 노란 우산을 활짝 펼쳤다.',done:false};
  }
  q.done=true;
  const line=q.side===1?(q.remember?'민서 “도윤아, 나 여기 있어. 내 우산 봐. 은결이도 따라 돌려!”':'도윤이 걸쇠를 확인하고 민서 곁에 섰다.'):
    '리안이 얼음을 털고 민서의 우산 아래로 들어왔다.';
  const memory=q.hands?'손 그림자 넷에 답하던 종이가 뒤집혔다. 은결이가 든 뒷면에 기차 그림과 ‘역 중앙 홀’이 보였다.':
    '창 너머 은결이 든 표지에 기차 그림과 ‘역 중앙 홀’이 보였다.';
  return {done:true,msg:line+' '+memory,evidence:{fact:q.side===1?'latch':'rope',memory,text:line,...(q.hands?{hands:true}:{})}};
}
function frame(cam,map,s,ratio){
  if(!s.floor||s.dir!==0||s.z!==map.marks.A[1])return;
  const q=s.floor.q,m=center(map),dx=s.x-m;
  if(dx< -1||dx>2)return;
  const selecting=q.stage===2&&dx===0;
  const read=dx===2&&(q.stage===0||q.stage===4);
  const narrow=ratio<.86;
  cam.fov=Math.max(cam.fov,82);
  // 카메라가 플레이어를 따라온 만큼만 창 쪽을 본다. 직접 방향을 돌리면 이 보정은 적용하지 않는다.
  const w=clamp(1-1.4*Math.abs(cam.position.x-s.x),0,1);
  const back=selecting?Math.max(1.32,1.72/(Math.max(ratio,.34)*Math.tan(cam.fov*Math.PI/360))-.36):read?(narrow?1.10:.60):narrow?1.42:.82;
  // 세로에서 은결의 두 눈이 창의 오른쪽 기둥에 가리지 않도록 한다.
  if(read&&narrow)cam.position.x-=.26*w;
  cam.position.z+=(s.z+back-cam.position.z)*w;
  cam.position.y+=((read?1.08:1.27)-cam.position.y)*w;
  cam.rotation.x+=((read?-.11:selecting?-.19:-.32)-cam.rotation.x)*w;
  const old=cam.userData.shade;
  if(old&&Math.abs(old.x-cam.position.x)<1.2){
    cam.position.z+=.64*(old.z-cam.position.z);
    cam.position.y+=.64*(old.y-cam.position.y);
    cam.rotation.x+=.64*(old.pitch-cam.rotation.x);
  }
  cam.userData.shade={x:cam.position.x,y:cam.position.y,z:cam.position.z,pitch:cam.rotation.x};
}
function build(b){
  // 아래 가로대가 먼저 움직이고 위쪽 천은 감기는 부분만 보인다.
  const {box,light,rod}=b;
  for(let i=0;i<15;i++){
    const x=(i-7)*.3;
    box(x,.472,0,.302,.897,.054,i%2?cream:red);
    box(x,.084,.029,.298,.096,.058,i%2?0xffe09f:0x942e26);
  }
  box(0,.02,.038,4.59,.083,.082,slate);
  for(const x of [-1,0,1]){
    for(const d of [-1,1])rod(x+.143*d,.03,.03,x+.143*d,0,.226,.034,iron);
    light(x,0,.226,.376,.074,.082,amber);
  }
}
function animate(group,q,map,s,time,dt){
  const y=q?height(q):0;
  if(!q){group.visible=false;return;}
  const first=!group.visible;
  group.visible=true;
  const x=center(map),z=map.marks.A[1]-.574;
  const u=first?1:1-Math.exp(-(q.stage===1?14:8)*dt);
  const next=group.position.y+(y-group.position.y)*u;
  group.position.set(x,next,z);
  group.scale.y=clamp((1.57-next)/.92,.13,1.19);
  group.rotation.z=q.stage===1?.013*Math.sin(13*time):q.stage===2?.008*Math.sin(9*time):0;
}
function hide(x,z,map){
  return z===map.marks.A[1]-1&&x>=center(map)-2&&x<=center(map)+2;
}
function parasol(b,x,y,z,r){
  const {rod,cone,tube}=b;
  tube(x,y-.26,z,.024,.63,.024,iron);
  cone(x,y,z,r,.206,r,lemon);
  rod(x,y+.103,z,x,y+.166,z,.033,slate);
  for(let j=0;j<8;j++){
    const t=Math.PI*j/4;
    rod(x,y+.10,z,x+Math.cos(t)*r*.46,y-.093,z+Math.sin(t)*r*.46,.015,amber);
  }
}
// 7×7 획으로 쓴 ‘역 중앙 홀’. 표지의 왼쪽에는 열차 그림을 넣어 멀리서도 알아본다.
const words=[
  ['0110001','1001011','1001001','0110011','0000001','0111111','0000001'],
  ['0111110','0011100','0100010','1111111','0001000','0011100','0100010','0011100'],
  ['0110010','1001010','1001011','0110010','0000000','0011100','0100010','0011100'],
  ['0001000','0111110','0011100','0001000','1111111','0111110','0100000','0111110']
];
function placard(b,x,z){
  const {light,box,tube}=b;
  box(x,.837,z,1.196,.514,.063,slate);
  box(x,.839,z+.032,1.157,.466,.028,0x08605b);
  for(const y of [.631,1.049])light(x,y,z+.054,1.111,.015,.009,mint);
  const u=x-.441;
  light(u,.853,z+.059,.186,.216,.013,cream);
  box(u,.878,z+.071,.14,.077,.018,slate);
  for(const side of [-1,1]){
    tube(u+side*.055,.792,z+.079,.032,.021,.032,amber,0,0,Math.PI/2,'lit');
    light(u+side*.046,.721,z+.06,.123,.021,.013,cream,side*.87);
  }
  words.forEach((word,i)=>word.forEach((row,j)=>{
    for(let k=0;k<7;k++)if(row[k]==='1')
      light(x-.294+i*.206+k*.024+(i>0?.014:0)+(i===3?.014:0),.932-j*.029,z+.06,.024,.029,.014,cream);
  }));
}
function draw(b,at,map,s,q){
  if(!q)return;
  const m=center(map),row=map.marks.A[1],w=row-.574,z=row-1.66;
  const {light,box,rod,part}=b;
  for(const d of [-1,1]){
    const x=m+d*2.31;
    box(x,.75,w,.106,1.78,.121,iron);
    light(x,.804,w+.071,.048,1.425,.028,cream);
  }
  box(m,1.593,w,4.79,.13,.188,slate);
  // 창밖 서관 벽과 작은 발코니. 은결의 그림자는 발밑 난간 안에 붙인다.
  box(m+2,.748,z-.268,2.12,1.864,.105,0x244457);
  for(const x of [m+1,m+3])box(x,.75,z-.19,.078,1.8,.115,cream);
  box(m+2,-.042,z,2.2,.083,.694,iron);
  box(m+2,.186,z+.224,2.08,.08,.059,slate);
  b.shadow(m+2.43,.008,z,.541,.251);
  if(q.stage===0)parasol(b,m+1.75,1.11,z+.07,.90);
  if(q.stage===4){
    parasol(b,m+1,1.15,z+.037,.687);
    placard(b,m+1.676,z+.167);
  }
  for(const d of [-1,1]){
    const x=m+1.16*d,active=q.side===d;
    rod(x,.36,w,x,1.55,w,.043,iron);
    part('hoop',x,.83,w+.177,.245,.245,.245,active?mint:amber,0,0,0,'lit');
    rod(x,.84,w,x,.84,w+.205,.048,active?mint:iron);
    if(d<0){
      for(let j=0;j<3;j++)box(x,.788+j*.044,w+.175,.178,.033,.066,active?ice:amber,0,0,.12);
    }else{
      box(x,.84,w+.181,active?.245:.071,.066,.057,active?mint:cream);
    }
  }
  if(q.stage===4){
    parasol(b,m-.375,1.342,row-.71,1.069);
  }else{
    const x=m-.747;
    rod(x,.745,row-.24,m-.31,.391,w-.098,.026,slate);
    rod(x-.005,.733,row-.255,m-.318,.397,w-.096,.097,lemon);
    rod(x-.05,.779,row-.18,x,.745,row-.24,.038,amber);
    for(let k=0;k<3;k++)light(m-.84+.125*k,.029,row-.30,.077,.034,.113,k===2?cream:amber);
  }
}
export const floorAwning={
  key:'13-1',focus:'A',label:'식당 차양',extra:10,
  start(map,s,history={}){return {stage:0,side:0,remember:history['11-6']?.fact==='sorry',done:false,...(map.hands?{hands:true}:{})};},
  view,act,grip,frame,hide,build,animate,draw
};
