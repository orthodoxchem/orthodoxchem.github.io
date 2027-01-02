// 14-3. 단체 사진을 맞춰 본 뒤에도, 셔터를 누른 사람은 사진 밖에 있다.
// 앞줄의 순서는 해솔역에서 다시 찍게 될 단체 사진과 같다.
const rows=[[2,8,6,1,0,22,13,10,3,4],[5,7,9,11,12,14,15,16,17,18],[19,20,21,23,24,25,26,27,28,29]];
const left=[1,0],right=[22,13];
const navy=0x12283b,steel=0x466577,edge=0x96adad,paper=0xfff0ce,red=0xe56459;
const mint=0x61edd3,amber=0xffbb39,white=0xfff8ea,blue=0x368ab3;
const side=(q,x,c)=>q.first?-q.first:x>c?1:-1;
function aim(q,map,s){
  const [x,z]=map.marks.A;
  if(q.stage===0||q.stage===5)return [x,z];
  if(q.stage===1||q.stage===4)return [x-1,z];
  return [x-1+side(q,s.x,x-1),z];
}
function actors(q,map,s){
  const [x,z]=map.marks.A,c=x-1;
  const [u]=aim(q,map,s);
  const start=q.stage===0,open=q.stage>=4;
  const p=start?x-.39:c+.495;
  const rian=start?{id:1,x:p,z:z-.42,angle:.47,work:'cover',target:[x-.222,.74,z-.203]}:
    {id:1,x:p,z:z-.773,angle:-.30,work:'cover',target:[p-.125,.875,z-.557]};
  const dy={id:22,x:x+.449,z:z-.673,angle:-.58,work:'cover',target:[x+.313,.782,z-.438]};
  const min={id:13,x:c-.837,z:z-.489,angle:u<c?.29:.63,work:'cover',
    target:u<c?[c-.736,.706,z-.263]:[c-.692,.721,z-.319]};
  if(open&&!q.done&&q.stage===4){dy.work='wave';dy.angle=-1.07;}
  return [rian,min,dy];
}
function view(q,map,s){
  const point=aim(q,map,s),[x]=map.marks.A;
  const base={point,actors:actors(q,map,s)};
  if(!q.stage)return {...base,title:'리안과 쪽지판 꺼내기',marker:'쪽지판',meter:q.ribbon?'사진 속 노란 끈':'서관에서 온 수레',prompt:'양쪽 손잡이 들어 올리기',
    hint:'리안 “겨울아, 내가 이쪽 들게. 그쪽 좀 잡아 줘. 아래에 선생님이 적은 이름들이 있어.”'};
  if(q.stage===1)return {...base,title:'리안의 사진에 명단 대 보기',marker:'3호차 사진',meter:'중앙 홀 학생 26명',prompt:'앞줄부터 맞춰 보기',
    hint:'리안 “사다리 올라와서 내가 보여 준 사진 기억나? 3호차에 다 모였을 때. 여기 서른 명 다 나왔어.”'};
  if(q.stage<4){
    const l=point[0]===x-2;
    const first=q.stage===2;
    const ask=l?'민서 “여기 앞줄, 리안이 옆에 안경 쓴 애. 겨울아, 너다!”':
      '도윤 “이거 내 팔이네. 민서 너 찍히게 비켜 주려다 꼼짝없이 같이 나왔어.”';
    const line=first?'왼쪽과 오른쪽에 빈칸이 두 개씩 있다. 어느 쪽부터 볼까?':
      l?'민서 “리안이가 네 소매 잡고 당기던 거 기억나? 왼쪽도 봐.”':'도윤 “그럼 내 옆에 저 노란 고리… 민서 가방이야. 오른쪽도 봐.”';
    return {...base,title:first?'쪽지에 없는 네 명 찾기':l?'왼쪽 두 자리 확인하기':'오른쪽 두 자리 확인하기',
      marker:l?'민서':'도윤',meter:first?'앞줄 빈칸 4개':'앞줄 빈칸 2개',
      prompt:l?'리안과 겨울 표시하기':'도윤과 민서 표시하기',hint:s.x===point[0]&&s.z===point[1]?ask:line};
  }
  if(q.stage===4)return {...base,title:'사진 찍어 준 사람 찾기',marker:'쪽지판 뒷면',meter:'학생 26 + 4 = 30명',prompt:'쪽지판 윗장 넘기기',
    hint:'리안 “저 때 누가 하나, 둘, 셋 했지?” 겨울 “선생님이. 잠깐, 그럼 선생님 자리는?”'};
  return {...base,title:'두 곳의 인원 함께 적기',marker:'교사 1명',meter:'중앙 홀 27 + 여기 4 = 31명',prompt:'인원표 챙기기',
    hint:'사진 밖 카메라 옆에 선생님 이름이 있다. 선생님은 학생 스물여섯 명과 중앙 홀에 계신다.'};
}
function act(q,map,s){
  const [x,z]=aim(q,map,s);
  if(q.done||s.x!==x||s.z!==z||s.focus!=='A'||s.done||s.lost)return {done:false,msg:''};
  const k=q.stage;
  if(k===5){
    q.done=true;
    const text='겨울 “중앙 홀 스물일곱, 여기 넷. 선생님까지 서른한 명이야.”';
    const memory='3호차 사진의 학생은 서른 명. 선생님은 그 사진을 찍어 주셨다.';
    return {done:true,msg:text,evidence:{text,memory,fact:q.first<0?'left':'right'}};
  }
  q.stage++;
  if(!k)return {done:false,msg:(q.ribbon?'노란 끈을 따라 손잡이를 들었다. ':'')+'쪽지판이 빠졌다. ‘중앙 홀에 학생 26명.’ 리안이 휴대폰에서 사진 한 장을 찾아냈다.'};
  if(k===1)return {done:false,msg:'앞줄 네 명에게만 확인 표시가 없다. 양쪽 끝을 민서와 도윤이 나눠 잡았다.'};
  if(k===4)return {done:false,msg:'기록지 맨 위에 카메라 그림과 ‘인솔 교사 1명’. 그 옆에 선생님 글씨로 ‘겨울아, 너희 넷도 꼭 더해.’'};
  const l=x===map.marks.A[0]-2;
  if(!q.first)q.first=l?-1:1;
  return {done:false,msg:(l?'리안 “내가 이때 너 끌어냈잖아. 너 또 뒤에 서면 안 나올까 봐.”':'민서 “도윤이 옆에 나. 이 조그만 노란 거, 내 가방 고리야.”')+(k===3?' 학생 서른 명이 다 맞았다.':'')};
}
function grip(q,map,s){
  if(q.stage!==0)return null;
  const [x,z]=map.marks.A;
  if(s.x!==x||s.z!==z)return null;
  return {hero:[x+.057,.773,z-.25]};
}
function frame(cam,map,s,ratio){
  const [x,z]=map.marks.A,c=x-1;
  if(!s.floor||s.dir!==0||s.z!==z||s.x<c-1||s.x>c+1)return;
  const q=s.floor.q,center=s.x===c;
  const phone=q.stage>0&&q.stage<5;
  const goal=s.floor.point[0]===s.x;
  const u=Math.max(0,1-1.65*Math.hypot(cam.position.x-s.x,cam.position.z-s.z-(goal?.24:0)));
  const mobile=ratio<.87;
  const group=q.stage>=1&&mobile;
  const toward=group?c+(q.stage===5?.407:.313):phone?(center?c:c+(s.x-c)*(mobile?.707:.436)):x-.108;
  const back=group?2.56*Math.max(1,.462/ratio):phone?(mobile?(center?1.62:1.53):.59):(mobile?1.24:.71);
  cam.position.z+=(s.z+back-cam.position.z)*u;
  cam.position.x+=(toward-cam.position.x)*u*(group?.94:.58);
  cam.position.y+=((group?1.93:phone?(mobile?1.63:1.36):1.32)-cam.position.y)*u;
  cam.rotation.x+=(-.456-cam.rotation.x)*u;
  cam.rotation.y-=Math.atan2(toward-cam.position.x,back+.43)*u;
}
function digit(b,x,y,z,d,color){
  const marks=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abfgcd'][d];
  for(const [k,i,j] of [['a',0,1],['b',1,.5],['c',1,-.5],['d',0,-1],['e',-1,-.5],['f',-1,.5],['g',0,0]]){
    if(marks.includes(k))b.light(x+i*.046,y+j*.082,z,i?.017:.094,i?.084:.017,.015,color);
  }
}
function photo(b,q,c,z){
  const tilt=-.52,sin=Math.sin(tilt),cos=Math.cos(tilt);
  const panel=(x,y,h,w,v,d,color)=>{
    b.light(c+x,.667+y*cos-h*sin,z-.454+y*sin+h*cos,w,v,d,color,0,0,tilt);
  };
  panel(0,0,0,1.377,.703,.068,navy);
  panel(0,0,.037,1.25,.643,.014,0xf3cca1);
  panel(-.656,0,.043,.019,.107,.008,edge);
  panel(.654,0,.043,.018,.048,.008,steel);
  for(let k=0;k<5;k++)panel((k-2)*.249,.045,.05,.215,.464,.009,0x6eaeb7);
  for(let r=0;r<3;r++){
    const y=(r-1)*.207;
    for(let j=0;j<10;j++){
      const id=rows[r][j],x=(j-4.5)*.121;
      const l=left.includes(id),own=l||right.includes(id);
      const match=!own||q.stage>=4||q.stage===3&&(q.first<0)===l;
      const card=own?match?amber:navy:mint;
      panel(x,y,.06,.116,.201,.009,card);
      panel(x,y+.013,.069,.101,.158,.009,0xefa76d);
      const hair=[0x2a2432,0x4a3430,0x544440,0x272435,0x774038][id%5];
      panel(x,y+.052,.077,.084,.092,.008,hair);
      panel(x,y+.036,.084,.065,.061,.008,0xffd198);
      panel(x+(id%2?-.017:.017),y+.066,.091,.042,.012,.009,hair);
      for(const d of [-1,1]){
        if(id===0)panel(x+.018*d,y+.041,.093,.029,.024,.007,navy);
        panel(x+.018*d,y+.04,.097,id===0?.017:.009,id===0?.011:.009,id===0?.007:.006,id===0?white:navy);
      }
      panel(x,y-.029,.081,.084,.064,.009,navy);
      panel(x,y-.009,.087,.05,.018,.009,paper);
      panel(x,y-.029,.093,.014,.037,.007,id%2?blue:red);
      if(id===13)panel(x+.035,y-.043,.098,.013,.038,.008,amber);
      panel(x,y-.081,.088,match?.076:.039,.019,.012,match?card:white);
    }
  }
}
function draw(b,at,map,s,q){
  const [x,z]=map.marks.A,c=x-1;
  const {box,rod,light}=b;
  for(const d of [-1,1]){
    const u=c+d*.554;
    b.tube(u,.123,z-.438,.153,.091,.153,navy,0,0,Math.PI/2);
    box(u,.256,z-.441,.103,.284,.096,steel);
  }
  box(c,.369,z-.43,1.521,.064,.418,steel);
  box(c,.406,z-.436,1.42,.032,.37,edge);
  if(q.stage)photo(b,q,c,z);
  else for(let j=0;j<2;j++)box(c,.487+.127*j,z-.449,1.243,.115,.314,j?navy:blue);
  const card=x+.287;
  box(card,.347,z-.371,.271,.578,.249,steel);
  box(card,.648,z-.37,.312,.061,.317,navy);
  box(card,.798,z-.235,.358,.31,.046,navy);
  const n=q.stage===5?31:q.stage===4?30:q.stage===3?28:26;
  if(q.stage){
    digit(b,card-.073,.799,z-.206,Math.floor(n/10),q.stage===5?amber:mint);
    digit(b,card+.073,.799,z-.206,n%10,q.stage===5?amber:mint);
  }
  if(q.stage===5){
    // 사진을 찍어 준 한 사람은 휴대폰 화면 밖의 교사 칸에만 더한다.
    box(card,.513,z-.219,.253,.274,.032,paper);
    box(card,.539,z-.189,.123,.126,.023,navy);
    box(card,.532,z-.169,.095,.092,.022,0xffd098);
    for(const d of [-1,1])box(card+.026*d,.555,z-.151,.011,.014,.01,navy);
    box(card,.436,z-.184,.148,.076,.036,blue);
    box(card+.038,.496,z-.134,.134,.084,.039,navy);
    box(card+.009,.541,z-.134,.044,.025,.025,navy);
    for(const [r,d,k] of [[.075,0,amber],[.048,.014,navy],[.021,.023,white]])
      b.tube(card+.04,.493,z-.112+d,r,.018,r,k,0,0,Math.PI/2,'lit');
    light(card,.361,z-.192,.215,.031,.021,amber);
  }else{
    box(card,.475,z-.217,.205,.296,.025,paper);
    for(let j=0;j<4;j++)box(card,.568-.058*j,z-.199,.133,.017,.01,steel);
  }
  for(const a of actors(q,map,s)){
    if(a.work!=='cover')continue;
    const [u,y,v]=a.target;
    rod(u-.06,y,v,u+.06,y,v,.035,amber,'lit');
    rod(u+.06,y,v,u+.06,y-.142,v-.064,.028,steel);
  }
  if(!q.stage){
    rod(x-.225,.753,z-.218,x+.242,.785,z-.261,.059,amber);
    rod(x+.057,.774,z-.25,x+.057,.502,z-.338,.045,steel);
    box(x,.643,z-.385,.458,.19,.026,paper);
    if(q.ribbon){
      const d=q.ribbon,u=x+d*.168;
      rod(u-.047,.65,z-.342,u-.054,.813,z-.227,.048,amber,'lit');
      rod(u-.054,.813,z-.227,u+.054,.813,z-.224,.048,amber,'lit');
      rod(u+.054,.813,z-.224,u+.047,.651,z-.339,.048,amber,'lit');
      for(const k of [-1,1])rod(u+k*.054,.813,z-.227,u,.753,z-.168,.048,amber,'lit');
      box(u,.755,z-.156,.109,.076,.074,navy);
      light(u,.755,z-.117,.079,.056,.01,amber);
      rod(u,.746,z-.167,u+d*.165,.473,z+.036,.054,amber,'lit');
      rod(u,.746,z-.167,u+d*.034,.424,z+.057,.054,amber,'lit');
    }
  }
}
export const floorRoll={
  key:'14-3',focus:'A',label:'사진과 인원표',extra:12,
  start(map,s,history){
    const track=history?.['14-2']?.fact;
    return {stage:0,first:0,done:false,...(track==='cartLeft'||track==='cartRight'?{ribbon:track==='cartLeft'?-1:1}:{})};
  },
  view,act,grip,frame,draw,
  hide(x,z,map){const [c,v]=map.marks.A;return z===v-1&&x>=c-1&&x<=c;}
};
