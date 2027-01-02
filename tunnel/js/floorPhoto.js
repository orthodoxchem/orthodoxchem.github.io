// 2일차 식당. 금 간 식판은 칠판 앞에 걸려 있고 승차표는 칠판 뒤에 꽂혀 있다.
// 먼저 사진으로 찍은 자리를 찾는다. 사진 속 분승 계획만으로 실제 탑승을 단정하지 않는다.
const ink=0x192f39,iron=0x557477,silver=0x97aeb5,wood=0x92522a,board=0x17524d;
const straw=0xffbc3a,white=0xfff5df,sky=0x4ccaff,green=0x77ffbc;
const point=(map,n=0)=>[map.marks.A[0]+n,map.marks.A[1]];
const same=(s,[x,z])=>s.x===x&&s.z===z;
const surface=(map,x,z)=>((map.level[z*map.w+x]??.5)-.5)*.32;
const compare='민서 “식판 줄을 따라 옆으로 가 봐. 사진 끝의 파란 테이프도 이어져야 해.”';
const tryAgain='민서 “색은 같은데 여긴 금이 안 갔어. 파란 테이프 붙인 걸 찾아봐.”';
const found='승강기 한 번에 학생 최대 14명과 인솔자 1명. 사진엔 가려진 글씨야.';
const around='민서 “그건 정원이야. 실제로 누가 탔는지 뒤에 꽂힌 표를 보자.”';
const total='정원은 한 번에 학생 최대 14명과 인솔자 1명.';
function start(){return {stage:0,checked:false,side:-1,done:false};}
function sideView(s,map){
  const [a,r]=map.marks.A;
  return s.z===r&&s.x>=a&&s.x<=a+5;
}
function goal(q,map,s){
  if(!q.stage)return map.marks.A;
  const [x,z]=point(map,3);
  if(q.stage===1)return !q.checked&&same(s,point(map,1))?point(map,1):[x,z];
  return [x,z-2];
}
function grip(q,map,s){
  if(!q.done&&q.stage<2&&sideView(s,map)&&(q.stage||same(s,map.marks.A)))
    return {hero:[s.x,surface(map,s.x,s.z)+(q.stage ? .68 : .65),s.z-(q.stage ? .28 : .239)]};
  if(!q.done&&q.stage===2&&same(s,goal(q,map,s)))
    return {hero:[s.x,surface(map,s.x,s.z)+.68,s.z+.296]};
  return null;
}
// 뒷면으로 갈 때 민서는 겨울이 선택한 통로 쪽으로 움직인다.
// 기본 길은 왼쪽이다. 오른쪽 파편을 치운 경우에도 칠판을 가로지르지 않는다.
function friend(q,map,s){
  const [x,z]=point(map,3);
  if(q.done||!q.stage)return;
  if(q.stage===1){
    if(!sideView(s,map))return;
    return {id:13,x:s.x+.464,z:z+.279,angle:-2.29};
  }
  if(s.x===x&&s.z===z){
    return {id:13,x:x+.465,z:z+.275,angle:-2.51,work:'cover',
      target:[x+.397,surface(map,x,z)+.68,z-.024]};
  }
  if(s.z<z-2||s.z>z||Math.abs(s.x-x)>1)return;
  const d=q.side,px=s.x===x?x+d*.67:x+d*(s.z===z?(d>0?1.46:.54):.908);
  const pz=s.z+(s.x===x?.131:s.z===z?.326:.729),angle=s.x===x?-d*1.18:Math.PI;
  const u=Math.cos(angle),v=Math.sin(angle),X=Math.round(px),Z=Math.round(pz);
  const y=s.repairs?.[X+','+Z] ? .226 : surface(map,X,Z);
  // 다친 왼팔을 쓰지 않는다. 칠판을 돌아갈 때도 종이는 오른손 쪽에 남긴다.
  return {id:13,x:px,z:pz,angle,work:'cover',
    target:[px-.093*u+.268*v,y+.68,pz+.093*v+.268*u]};
}
function view(q,map,s){
  const [x,z]=point(map,3);
  if(q.stage===2&&s.x!==x)q.side=Math.sign(s.x-x);
  const actor=friend(q,map,s),base={point:goal(q,map,s),actors:actor?[actor]:undefined};
  if(!q.stage)return {...base,title:'식판 줄에서 사진 펼치기',marker:'식판 줄',meter:'접힌 즉석사진',
    hint:'민서 “저기 노란 식판 두 개 보여? 어디서 찍었나 맞춰 볼까?”',prompt:'사진 들어 보기'};
  if(q.stage===1){
    const inLine=sideView(s,map),match=same(s,[x,z]),other=same(s,[x-2,z]);
    const hint=!inLine?'사진을 들고 식판 앞줄로 돌아가자.':match?found:other&&q.checked?tryAgain:
      other?'노란 모서리가 맞닿는다. 사진처럼 금이 간 식판일까?':s.x>x?'금 간 노란 식판을 지나쳤어. 한 발씩 돌아가 봐.':compare;
    return {...base,title:'사진 속 식판과 겹쳐 보기',marker:'식판 앞',balance:inLine,
      meter:match?'파란 테이프가 이어졌다':other?q.checked?'금이 없는 식판':'같은 노란 테두리':'오른쪽 아래 모서리',
      prompt:match?'민서에게 보여 주기':'모서리 대조하기',hint};
  }
  const ready=same(s,base.point);
  return {...base,title:'칠판 뒤에서 두 번의 승차 확인하기',marker:'승차표',meter:ready?'첫 차 14명 · 다음 차 12명':'앞면은 한 번에 탈 수 있는 수',
    hint:ready?'학생 표가 두 줄이야. 따로 꽂힌 인솔자 표도 확인하자.':around,prompt:'승차표 읽기'};
}
function act(q,map,s){
  if(q.done)return {done:true,msg:total};
  if(!same(s,goal(q,map,s)))return {done:false,msg:view(q,map,s).hint};
  if(q.stage===0){q.stage=1;return {done:false,msg:compare};}
  if(q.stage===1){
    if(same(s,point(map,1))){q.checked=true;return {done:false,msg:tryAgain};}
    q.stage=2;
    return {done:false,msg:around};
  }
  q.done=true;
  return {done:true,msg:total};
}
function frame(first,map,s){
  const q=s.floor?.q;
  if(!q)return;
  if(q.stage===2){
    if(!same(s,goal(q,map,s)))return;
    first.position.set(s.x,1.185,s.z-.835);
    first.lookAt(s.x,.965,s.z+.49);
  }else if(sideView(s,map)&&(q.stage||same(s,map.marks.A))){
    // 사진의 파란 테이프 끝과 뒤쪽 식판의 실제 테이프가 한 광선 위에 걸리는 구도.
    first.position.set(s.x,1.1,s.z+.48);
    first.lookAt(s.x,.973,s.z-.531);
  }
}
// 흰 인화지 모서리 한 조각이 뒤로 접혔다. 빈 사각형 너머로 진짜 식판이 보인다.
function build({box,rod}){
  box(-.076,.146,0,.313,.344,.016,white);
  box(.155,.229,0,.151,.178,.016,white);
  box(-.074,.15,.012,.279,.292,.009,board);
  box(.147,.212,.012,.157,.128,.009,board);
  box(-.126,.211,.023,.146,.114,.01,ink);
  for(let j=0;j<3;j++)box(-.122,.237-j*.026,.029,.083-j*.011,.009,.008,white);
  for(let j=0;j<5;j++){
    const x=-.16+.042*j;
    box(x,.085,.021,.034,.065,.017,j===2?0xd8894d:0x93acd1);
    box(x,.135,.023,.027,.039,.016,0xffbb89);
    box(x,.159,.028,.033,.016,.012,ink);
  }
  box(.052,.064,.019,.054,.123,.013,straw);
  box(.051,.064,.032,.057,.022,.009,sky,0,0,0,'lit');
  box(.125,.15,.027,.092,.02,.01,straw);
  rod(.08,.14,.017,.176,.236,.017,.018,white);
  for(let n=0;n<3;n++)box(-.178+n*.031,-.005,.011,.017,.024,.009,iron,.45);
  box(0,0,0,.201,.038,.029,white);
}
function animate(obj,q,map,s,time,dt){
  const hand=q&&grip(q,map,s)?.hero,holder=q&&friend(q,map,s),kept=holder?.target;
  const point=q?.stage===2?kept:hand;
  obj.userData.photo=true;
  if(!point||q.done){obj.visible=false;return;}
  const u=obj.visible?1-Math.exp(-18*dt):1;
  obj.visible=true;
  const p=obj.position;
  p.set(p.x+(point[0]-p.x)*u,p.y+(point[1]-p.y)*u,p.z+(point[2]-p.z)*u);
  obj.rotation.x+=((q.stage?0:-.885)-obj.rotation.x)*u;
  const angle=kept?holder.angle+Math.PI:0;
  obj.rotation.y+=Math.atan2(Math.sin(angle-obj.rotation.y),Math.cos(angle-obj.rotation.y))*u;
}
const digitStrokes=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
function digit(b,x,y,z,n,col){
  for(const line of digitStrokes[n]){
    const i='abcdefg'.indexOf(line),h=i===0||i===3||i===6;
    const dx=h?0:i===1||i===2?.04:-.04,dy=[.078,.04,-.04,-.078,-.04,.04,0][i];
    b.box(x+dx,y+dy,z,h?.092:.018,h?.017:.082,.016,col,0,0,0,'lit');
  }
}
function hide(x,z,map){
  const [u,r]=map.marks.A;
  return z===r-1&&(x===u+1||x===u+3);
}
function draw(b,at,map,s,q){
  const {box,rod,light}=b,[a,r]=map.marks.A;
  const x=a+3,c=r-1;
  const target=same(s,[x,r])&&q.stage===1;
  // 두 식판의 같은 색과 다른 금. 멀리서도 어느 쪽이 맞는지 빛과 윤곽으로 알려 준다.
  for(const X of [x-2,x]){
    const real=X===x,base=at(X,c);
    box(X,(base+.479)/2,c,.945,.479-base,.909,iron);
    for(const d of [-1,1]){
      box(X+d*.41,.885,c,.098,.895,.752,wood);
      box(X+d*.41,1.366,c,.083,.154,.141,silver);
    }
    box(X,.973,c,.861,.852,.301,wood);
    box(X,1.016,c+.351,.828,.682,.116,board);
    box(X,1.316,c+.426,.767,.215,.024,ink);
    for(let n=0;n<5;n++){
      const h=.564+.022*n;
      box(X-.137,h,c+.296,.462,.02,.33,n===4?straw:silver);
      box(X-.137,h+.018,c+.431,.473,.022,.038,white);
    }
    const face=c+.463;
    box(X+.164,.758,face,.321,.253,.044,straw);
    box(X+.164,.758,face+.027,.264,.194,.019,0xe58727);
    if(!real){
      box(X,1.32,c+.457,.43,.033,.02,silver);
      continue;
    }
    // 투시 정렬. 사진 속 테이프가 끝나는 점과 실물 테이프 왼쪽 끝을 맞춘다.
    const k=(r+.48-(face+.051))/.728;
    const h=1.1+(at(X,r)+.68+.064-1.1)*k;
    rod(X+.143,h+.086,face+.039,X+.172,h+.017,face+.039,.018,ink);
    rod(X+.172,h+.017,face+.039,X+.145,h-.087,face+.039,.018,ink);
    box(X+.0795*k+.104,h,face+.051,.208,.031,.012,sky,0,0,0,'lit');
    digit(b,X-.228,1.316,c+.451,1,green);digit(b,X-.094,1.316,c+.451,4,green);
    box(X+.064,1.316,c+.451,.083,.015,.02,white);
    box(X+.064,1.316,c+.451,.015,.083,.02,white);
    digit(b,X+.198,1.316,c+.451,1,straw);
    if(target||q.stage===2)light(X,1.449,c+.351,.873,.039,.085,green);
  }
  // 학생 표 7×2와 6×2. 인솔자 한 장은 회차를 단정하지 않고 옆 주머니에 분리한다.
  box(x,.979,c-.317,.861,.854,.152,ink);
  for(const [i,count] of [7,6].entries()){
    const y=1.242-i*.348;
    box(x-.064,y-.059,c-.414,.683,.26,.053,board);
    for(let col=0;col<count;col++)for(let row=0;row<2;row++){
      const X=x+.217-col*.093,Y=y-row*.108;
      box(X,Y,c-.451,.072,.093,.029,i?sky:white);
      box(X,Y+.021,c-.473,.049,.019,.019,ink);
    }
    box(x-.065,y-.165,c-.477,.668,.054,.071,silver);
  }
  box(x+.343,1.011,c-.439,.114,.231,.06,wood);
  box(x+.342,1.027,c-.486,.093,.15,.028,straw);
  box(x+.342,1.043,c-.51,.067,.019,.018,ink);
  for(const k of [-1,1])rod(x+k*.097,.731,c-.481,x+k*.097,.731,c-.704,.041,iron);
  rod(x-.113,.731,c-.704,x+.113,.731,c-.704,.062,q.done?green:silver);
}
export const floorPhoto={key:'2-4',focus:'A',label:'식판 줄',extra:8,start,view,act,grip,frame,hide,draw,build,animate};
