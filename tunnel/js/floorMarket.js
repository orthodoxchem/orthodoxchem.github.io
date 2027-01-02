// 4-4 물골목. 열린 면이 아래를 향한 철제 활어통 안의 공기가 빠져나가면
// 바깥 수면이 그대로여도 통이 밀어낸 물의 부피가 줄어든다.
const wet=0x19728c,ink=0x1e3744,bright=0x95f5db,gold=0xffb745,grey=0x526d7c,
  steel=0xabc8ce,white=0xeefaf0,red=0xd65338,pink=0xff87a3;
const z=11.799,surface=.661,valveX=11.196;
const rail=s=>s.z===11&&s.x>=10&&s.x<=12;
function start(map,s,history){
  const clue=history?.['4-3']?.fact;
  return {stage:0,east:clue==='flowerMap',seen:!!clue,done:false};
}
function setup(q){
  const from=q.east?12:10;
  return {from,to:22-from};
}
function track(q,s){
  const {from,to}=setup(q);
  return q.stage>=4?to:q.stage===3&&rail(s)?s.x:from;
}
function view(q,map,s){
  // 고리가 레일을 벗어나면 줄이 되감긴다. 돌아와도 다시 잡기 전에는 당길 수 없다.
  if(q.stage===3&&!rail(s)){q.stage=2;q.slipped=true;}
  const {from,to}=setup(q),n=q.stage;
  const point=[[9,11],[11,11],[from,11],[to,11],[11,11]][n];
  const on=s.z===point[1]&&s.x===point[0];
  const signs=['수면은 고정','통 안에 공기',q.slipped?'줄이 풀렸다':'밸브 닫힘','당긴 거리 '+Math.abs(s.x-from)+' / 2','꽃 그림 아래 화살표'];
  const who=q.east?'배달 지도에 수도꼭지 옆에 꽃을 그려 놨어. 저기 노란 고리 보여?':
    q.seen?'아까 들어온 쪽문하고 같은 파란 빗금이야. 바로 밑에 고리가 있어.':'저 파란 빗금 바로 밑에 고리가 보여.';
  const info=[
    ['긴 손잡이로 통 눌러 보기','긴 누름대','통 눌러 보기','겨울 “뒤집힌 통에 표지판이 가려. 밀어 넣으면 보일까?”'],
    ['통 안팎의 물높이 살피기','투명창','물높이 비교하기','리안 “손을 떼니까 또 떠올라. 저기 투명한 부분 좀 봐.”'],
    ['활어통 공기밸브의 줄 찾기','밸브 고리','노란 고리 잡기','도윤 “'+who+'”'],
    ['레일을 따라 반대편까지 당기기','줄 걸이','고리 걸기',on?'민서 “거기 걸어! 공기가 빠지면 통이 가라앉을 거야.”':

      '겨울 “이제 줄이 팽팽해. '+(q.east?'서':'동')+'쪽 끝 빨간 홈까지 끌어 보자.”'],
    ['통 뒤에 나타난 꽃 배달 표지 읽기','배달 표지','꽃집 방향 확인','도윤 “바깥 물높이는 그대로야. 통 안으로 물이 들어오니까 내려갔어!”']
  ][n];

  const partial=n===2&&q.slipped;
  if(partial)info[3]=on?'겨울 “줄이 여기까지 감겨 왔어. 다시 잡을게.”':
    '레일을 벗어나 손에서 줄이 빠졌다. '+(q.east?'동':'서')+'쪽 끝에서 고리를 다시 잡자.';
  return {title:partial?'노란 고리로 돌아가기':info[0],marker:partial?'노란 고리':info[1],
    prompt:info[2],hint:info[3],point,face:2,meter:signs[n],wait:'기포가 빠지고 있다. 통 뒤에 뭐가 있는지 보자.',
    actors:[{id:1,x:8.74,z:10.7,angle:.95},{id:22,x:13.11,z:10.79,angle:-1.32},
      {id:13,x:13.72,z:11.11,angle:-1.41}]};
}
function act(q,map,s){
  const step=q.stage++;
  if(step===2)delete q.slipped;
  q.done=q.stage===5;
  return {done:q.done,msg:[
    '꾹 누르니 화살표가 조금 보였다. 손잡이를 놓자마자 통이 다시 가렸다.',
    '민서 “공기가 갇혔어! 컵을 뒤집어서 물에 넣은 것처럼. 위에 마개를 열어 보자.”',
    '노란 고리를 잡았다. 줄이 활어통 위쪽의 마개에 걸려 있다.',
    '공기가 빠져나간 자리에 물이 들어찬다. 무거운 쇠통이 가라앉는다.',
    '왼쪽 길엔 가위표, 꽃 그림은 오른쪽이다. 오른쪽 끝에서 꽃다발 모양 불이 깜박인다.'
  ][step]};
}
function grip(q,map,s){
  if(s.z!==11||q.done)return;
  if(q.stage===0&&s.x===9||q.stage===2&&s.x===setup(q).from||q.stage===3&&rail(s))
    return {hero:[s.x,.807,11.291]};
}
function frame(cam,map,s,ratio){
  if(s.dir!==2||s.z!==11||!s.floor||s.x<9||s.x>12)return;
  const n=s.floor.q.stage;
  const x=n===0?9.94:n===3?11:s.x;
  const d=(n===0||n===3?2.45:n===4?1.36:1.76)*Math.max(1,(n===4?.869:1.15)/ratio);
  cam.position.set(x-.014,1.22+d*.24,z-d);cam.lookAt(x,n===4?.866:.736,z);
}
function draw(b,at,map,s,q){
  const {box,light,tube,rod,part}=b;
  const {from,to}=setup(q);
  // 바깥 물과 두 면의 눈금은 어떤 조작에도 내려가지 않는다.
  box(10.87,.861,12.31,4.56,1.445,.092,0x1e3945);
  for(let i=0;i<14;i++)box(8.73+i*.325,.868,12.253,.303,1.407,.031,i%3?0x315261:0x385b68);
  box(10.87,1.59,12.226,4.61,.047,.175,0xf19656);
  box(10.87,.264,11.87,4.55,.23,1.03,ink);
  box(10.87,.47,12.16,4.47,.38,.06,wet);
  box(10.94,.658,11.88,4.25,.016,.65,wet);
  for(let i=0;i<26;i++)light(8.93+i*.164,surface+.008,11.65+(i%4)*.118,.078,.01,.011,i%3?0x3793a5:0x9be6e9);
  box(10.88,.34,11.381,4.45,.112,.069,grey);
  for(const x of [9.32,10.4,11.6,12.68]){
    box(x,.70,11.57,.078,.745,.077,grey);
    light(x,surface,11.523,.126,.038,.029,bright);
    for(const dy of [-2,-1,1,2])box(x,surface+.089*dy,11.523,.065,.012,.021,steel);
  }
  box(11,.818,12.068,1.04,.31,.047,white);
  box(11,.818,12.038,.986,.264,.026,0x145861);
  const flower=(x,y,w)=>{
    for(let j=0;j<5;j++)light(x+Math.sin(j*1.257)*w,y+Math.cos(j*1.257)*w,12.009,w*.97,w*.905,.023,pink);
    light(x,y,11.994,w*.89,w*.89,.032,gold);
  };
  flower(11.05,.83,.068);
  for(const k of [-1,1]){
    rod(11.262,.83+k*.074,12.003,11.407,.83-k*.074,12.003,.021,red);
    rod(10.625,.83,12.003,10.717,.83+k*.081,12.003,.019,bright);
  }
  light(10.77,.83,12.005,.251,.036,.028,bright);
  // 가로 레일과 좌우 걸이, 접수 경로에 따라 남은 단서를 실제 손잡이 옆에 남긴다.
  box(11,.68,11.413,2.42,.03,.037,grey);
  for(const x of [10,12]){
    box(x,.691,11.408,.074,.517,.07,ink);
    light(x,.889,11.415,.135,.09,.082,x===to&&q.stage<4?red:bright);
  }
  box(from,1.082,11.932,.39,.251,.048,steel);
  for(let i=0;i<3;i++)rod(from-.129+i*.09,.995,11.891,from-.051+i*.09,1.165,11.891,.023,q.east?pink:0x1662a4);
  if(q.east){
    tube(12,1.31,11.962,.07,.254,.07,grey);
    rod(12,1.403,11.95,12.23,1.403,11.95,.047,grey);
    rod(12.23,1.403,11.95,12.23,1.283,11.95,.047,grey);
  }
  for(const x of [8.81,9.19])box(x,.629,11.407,.06,.6,.076,steel);
  rod(9,.84,12.026,10.48,.84,12.026,.031,grey);
  for(const x of [10.49,11.51])tube(x,.825,z,.039,.93,.039,steel);
  box(11,1.272,z,1.18,.047,.084,ink);
  const hook=11+(from-11)*1.34;
  tube(hook,.807,11.291,.099,.047,.099,ink,0,Math.PI/2,0);
  rod(hook,.807,11.291,hook,1.27,11.291,.018,white);
  rod(hook,1.27,11.291,hook,1.27,z,.021,white);
  rod(hook,1.27,z,valveX,1.27,z,.021,white);
  for(const v of [11.291,z])tube(hook,1.27,v,.109,.065,.109,grey,0,0,Math.PI/2);
}
function build(b,layer){
  layer('iron-float',({box,part,light})=>{
    box(0,0,0,1.064,.049,.463,steel);
    for(const k of [-1,1]){
      box(.49*k,-.219,0,.064,.444,.45,grey);
      box(.27*k,-.183,-.219,.424,.35,.035,0xd98242);
      box(.27*k,-.186,-.244,.346,.253,.026,0xb76131);
      for(let i=0;i<4;i++)box(.27*k-.114+i*.072,-.19,-.264,.023,.169,.009,0xffb974);
    }
    // 관찰창으로 통 안의 물과 공기가 만나는 높이를 읽는다.
    box(0,-.225,.18,.37,.43,.032,ink);
    part('box',0,-.219,-.226,.16,.435,.031,0x92e9fa,0,0,0,'glass');
    box(0,-.055,-.241,.967,.045,.056,gold);
  });
  layer('inside',({light})=>light(0,0,0,.153,1,.019,0x52d4e4));
  layer('air-cap',({tube})=>{tube(0,.021,0,.094,.066,.094,ink);tube(0,.07,0,.111,.047,.111,gold);});
  layer('market-lever',({rod,box})=>{rod(0,.03,.118,0,0,0,.048,ink);box(0,0,0,.307,.067,.074,gold);});
  layer('loop',({box,rod})=>{rod(0,0,.12,0,0,0,.034,ink);box(0,0,0,.339,.069,.073,gold);});
  layer('cord',({box})=>box(.5,0,0,1,.024,.024,white));
  layer('lift-line',({box})=>box(0,-.5,0,.02,1,.02,white));
  for(let i=0;i<12;i++)layer('foam'+i,({light})=>light(0,0,0,.05,.05,.045,i%3?0xb9f3fc:white));
}
function animate(group,q,map,s,time,dt,active){
  group.visible=!!q;if(!q)return;
  const u=group.userData,el=k=>group.getObjectByName(k),old=u.stage,cur=q.stage;
  const pressed=old===0&&cur===1,vent=old===3&&cur===4;
  if(old!==cur){u.stage=cur;u.counter=pressed||vent?0:3;}
  if(active)u.counter+=dt;
  const press=cur===1?Math.sin(Math.PI*Math.min(1,u.counter/.71)):0;
  const air=cur>=4?Math.min(1,Math.max(0,(u.counter-.18)/1.18)):0;
  const top=1.029-.16*press-.462*air+(1-air)*.013*Math.sin(3.87*time);
  const cap=top+.11*Math.min(1,air*5),inside=.621-.144*press+.038*air;
  el('iron-float').position.set(11,top,z);
  const water=el('inside');water.position.set(11,(Math.min(inside,top)-.422+top)/2,z-.249);
  water.scale.y=Math.max(.003,Math.min(inside,top)-top+.422);
  el('air-cap').position.set(valveX,cap,z);
  const loop=el('loop'),to=track(q,s);
  u.x=(u.x??to)+(to-(u.x??to))*(1-Math.exp(-21*dt));
  loop.position.set(u.x,.807,11.291);
  el('market-lever').position.set(9,.807-.104*press,11.291);
  const line=el('cord'),sign=setup(q).from-11,dx=11+sign*1.34-u.x,dy=0;
  line.position.set(u.x,.807,11.291);
  line.scale.x=Math.hypot(dx,dy);line.rotation.z=Math.atan2(dy,dx);
  const lift=el('lift-line');
  lift.position.set(valveX,1.274,z);lift.scale.y=1.274-cap-.081;
  for(let i=0;i<12;i++){
    const puff=el('foam'+i),v=air*2.1-1.16-i*.055;
    puff.visible=v>0&&v<.32;
    if(!puff.visible)continue;
    puff.position.set(valveX+.21*Math.sin(i*2.1+v*6),surface+.018+.08*Math.sin(v*9.81),z-.15);
    puff.scale.setScalar(.4+1.07*v);
  }
  if(vent||pressed)return {sound:vent?'hiss':'clunk'};
}
export const floorMarket={key:'4-4',focus:'A',label:'활어통',extra:15,start,view,act,draw,grip,frame,build,animate,
  hide:(x,z)=>z===12&&x>=8&&x<=14,
  busy:(group,q)=>q.stage===4&&group.userData.counter<1.39};
