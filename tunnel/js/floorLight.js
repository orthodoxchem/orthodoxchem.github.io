// 8-2 식당 창가. 민서가 접힌 쪽지를 잡고 겨울은 일정한 높이로 손전등을 옮긴다.
// 광원에서 먼 쪽은 종이의 가운데 접힌 선에 가린다. 가까운 면의 눌린 자국만 읽힌다.
import {fishPlayer} from './floorEarbuds.js';
const lane=(x,z,m)=>z===m.marks.A[1]&&Math.abs(x-m.marks.A[0])<=2;
function start(map,s,history){
  const pair=history?.['8-1']?.fact;
  return s.visited?.includes('A')?{stage:4,seen:3,done:true}:{stage:0,seen:0,done:false,pair:pair||''};
}
const lamp=.47,fold=.15,half=.70;
const note=q=>(q.seen&1?'2':'□')+(q.seen&2?'6':'□');
function observe(q,map,s){
  const [x,z]=map.marks.A,active=q.stage===1||q.stage===2;
  const inside=lane(s.x,s.z,map),dx=active&&inside?s.x-x:0;
  const side=Math.sign(dx),range=Math.abs(dx);
  // 접힌 선의 끝을 지난 광선이 반대쪽 종이에 닿는 곳까지의 거리.
  const shade=Math.min(half,fold*range/(lamp-fold));
  const need=q.seen===1?1:q.seen===2?-1:side||-1;
  const point=active?[x+2*need,z]:[x,z];
  return {point,inside,dx,side,range,shade,ready:point[0]===s.x&&point[1]===s.z};
}
function view(q,map,s){
  const {point,inside,side,range,ready}=observe(q,map,s);
  const meter='곡 '+note(q)+'　'+(!q.stage?'접힌 쪽지':q.stage>=3?'두 자리 확인':
    !inside?'창가 밖':!range?'위에서 비춤':(side<0?'서':'동')+' · '+(range===1?'짧은 그림자':'긴 그림자'));
  if(q.stage===0)return {point,meter,title:'민서와 쪽지 펼치기',prompt:'쪽지 펼치기',
    hint:'민서 “발자국 찾을 때 쓴 손전등 켜 봐. 난 종이를 잡을게.”'};
  if(q.done)return {point,meter,title:'곡 번호 기록 완료',prompt:'기록 완료',hint:'민서가 방송실에 가져갈 곡 번호를 적었다.'};
  if(q.stage===3)return {point,meter,title:'곡 번호를 민서와 맞춰 읽기',prompt:'쪽지 맞춰 읽기',
    hint:ready?'민서 “왼쪽부터 읽자. 이건 노래 번호야.”':'열람대 가운데로 돌아가 두 자리를 붙여 읽자.'};
  const hint=!inside?'창가 줄무늬 안으로 돌아오자.':
    ready?'민서 “푹 눌린 자리에 그림자가 생겼어. 그대로 비춰 줘!”':
    q.seen&&(side<0?q.seen===1:side>0&&q.seen===2)?'민서 “여긴 베꼈어. 접힌 선 너머는 그늘이야. 반대편으로 가 봐.”':
    range?'민서 “그림자가 아직 짧아. 손 높이는 그대로 두고 더 멀리 가 봐.”':
    q.seen?'접힌 선 반대쪽에서 비추면 가려졌던 자국이 보인다.':'민서 “정면에선 안 보여. 손전등을 들고 양옆으로 걸어 봐.”';
  return {point,meter,balance:inside,title:q.seen?'나머지 자국에 빛 비추기':'옆에서 빛을 비춰 자국 찾기',hint,prompt:'민서와 베끼기'};
}
function act(q,map,s){
  if(q.done||s.done||s.lost||s.focus!=='A')return {done:false,msg:'지금은 쪽지를 살필 수 없어.'};
  const {ready,side}=observe(q,map,s);
  if(!ready)return {done:false,msg:view(q,map,s).hint};
  if(!q.stage){
    q.stage=1;return {done:false,msg:'민서가 접힌 쪽지를 눌렀다. 양옆에서 비춰 보자.'};
  }
  if(q.stage<3){
    q.seen|=side<0?1:2;
    q.stage++;
    const digit=side<0?'왼쪽 숫자는 2야! ':'오른쪽 숫자는 6이야! ';
    return {done:false,msg:'민서 “'+digit+(q.seen===3?'다 적었어. 가운데로 와 봐.”':'반대편도 비춰 줄래?”')};
  }
  q.stage=4;q.done=true;
  const memory='식당 창가에서 민서와 베낀 은결의 쪽지. 다음 곡은 26번.';
  return {done:true,msg:'민서 “다음 곡 26번을 틀어 봐. 은결이가 이렇게 적어 놨어!”',
    evidence:{fact:'track26',text:memory,memory}};
}
// 위에서 읽을 수 있는 눌린 자국. 세로 획의 어두운 가장자리는 광원을 따라 반대쪽으로 옮겨 간다.
function imprint(b,x,y,z,left,side,clear){
  const segments=[[-1,0,1,0],[-1,2,1,2],[-1,-2,1,-2],
    [-1,0,-1,2],left?[1,-2,1,0]:[-1,-2,-1,0]];
  if(!left)segments.push([1,0,1,2]);
  const sideShade=clear ? .021 : .008;
  for(const [x0,z0,x1,z1] of clear?segments:segments.slice(0,3)){
    const a=x+(x0+x1)*.078,c=z+(z0+z1)*.065;
    const w=(x1-x0)*.156+.055,d=(z1-z0)*.13+.055;
    b.light(a-side*sideShade,y,c,w,.009,d,clear?0x875e39:0xd4b981);
    if(clear)b.light(a,y+.006,c,w*.85,.007,d*.85,0x372e3a);
  }
}
function draw(b,at,map,s,q){
  q??=start(map,s);
  const [X,Z]=map.marks.A,{dx,side,range,shade}=observe(q,map,s);
  const y=.728,z=Z-.64,navy=0x16334a,amber=0xffb642,mint=0x75ffca;
  const rail=(x,Y,w,h,l,c)=>b.box(X+x,Y,z,w,h,l,c);
  // 열람대와 전등. 받침 위 긴 눈금은 실제로 걸을 수 있는 다섯 칸과 맞춘다.
  for(const dir of [-1,1]){
    rail(dir*.64,y*.49,.11,y,.18,navy);
    rail(dir*.64,y-.05,.12,.08,1.03,amber);
  }
  rail(0,y-.057,1.76,.092,1.02,navy);
  rail(0,y,1.48,.029,.86,0xffe3aa);
  if(q.pair){
    const side=q.pair==='earBoard'?-1:1;
    rail(side*1.107,y-.073,.535,.102,.676,navy);
    fishPlayer(b,X+side*1.083,y+.018,z);
  }
  for(const dir of [-1,1]){
    rail(dir*.775,y+.018,.074,.075,.23,0x4e8eb1);
    b.light(X+dir*.775,y+.061,z,.051,.014,.14,q.seen&(dir<0?1:2)?mint:amber);
    const lit=dir===side||q.stage>=3,clear=q.stage>=3||lit&&range===2;
    if(lit)rail(dir*.371,y+.021,.708,.02,.832,0xffefbb);
    if(shade&&dir!==side)rail(dir*(.023+shade/2),y+.023,shade,.023,.836,0x82746d);
    if(lit||!side)imprint(b,X+dir*.389,y+.036,z,dir<0,dir,clear);
    rail(dir*.04,y+.086,.091,.175,.834,0xd1944d);
  }
  // 높은 접힌 선과 양쪽 끝의 집게.
  rail(0,y+fold+.018,.098,.025,.839,0xffd375);
  for(let i=-2;i<=2;i++){
    const top=at(X+i,Z)+.029;
    b.box(X+i,top,Z+.34,.91,.038,.11,navy);
    b.light(X+i,top+.027,Z+.34,.72,.022,.055,
      Math.abs(i)===2&&(q.seen&(i<0?1:2))?mint:i===dx?amber:0x9dbfbe);
  }
  if(q.stage>=3)return;
  const from=[X+dx,y+lamp,z],to=[X+side*.36,y+.054,z];
  const beam=(p,t,d,c,mat)=>b.rod(...p,...t,d,c,mat);
  const v=from.map((a,i)=>a-to[i]),length=Math.hypot(...v);
  const behind=k=>from.map((a,i)=>a+v[i]*k/length);
  beam(from,behind(.19),.155,navy);
  beam(from,behind(.055),.19,amber);
  beam(behind(-.019),from,.145,0xfff4ad,'lit');
  if(q.stage){
    for(const dz of [-.27,.27])beam(from,[to[0],to[1],z+dz],.017,0xffdd80,'lit');
    beam(from,behind(-length*.84),.036,0xffffbc,'lit');
  }
}
export const floorLight={key:'8-2',focus:'A',label:'열람대',extra:20,start,view,act,hide:lane,draw};
