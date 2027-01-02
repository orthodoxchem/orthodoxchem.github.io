// 11-4. 204번 카드의 녹음 세 개가 서로 다른 곳에서 끊긴다.
// 날짜별로 남은 두 이름을 겹쳐 놓으면 네 명을 부르는 순서가 된다.
const navy=0x192f40,steel=0x496c7e,cream=0xffefc7,amber=0xffb534,teal=0x5bedd8;
const ink=[0xffa63c,0x64dcef,0xff8496,0x9ad88a];
const dates={3:'한겨울, 홍리안…',6:'…홍리안, 차민서…',9:'…차민서, 권도윤. 듣고 있으면…'};
const has=(q,d)=>q.used.includes(d);
function select(q,map,s){
  if(q.hold)return q.hold;
  if(has(q,6))return 9;
  if(has(q,9))return 6;
  const [x,z]=map.marks.A;
  return s.x>x&&s.z>=z?9:6;
}
function point(q,map,s){
  const [x,z]=map.marks.A;
  if(!q.stage||q.stage===5)return [x,z];
  const d=select(q,map,s);
  if(q.hold)return [x+(d===9?1:0),z];
  return d===6?[x,z-2]:[x+2,z];
}
function actors(q,map){
  const [x,z]=map.marks.A;
  const six=has(q,6)||q.hold===6,nine=has(q,9)||q.hold===9;
  const rian=six?[x-.42,z-.776]:[x-.423,z-2.776];
  const dy=nine?[x+1.51,z-.75]:[x+2.42,z-.755];
  const min=[x+.54,z-.77];
  return [
    {id:1,x:rian[0],z:rian[1],angle:.63,work:'cover',target:[rian[0]+.222,.774,rian[1]+.212]},
    {id:22,x:dy[0],z:dy[1],angle:-.72,work:'cover',target:[dy[0]-.208,.81,dy[1]+.19]},
    {id:13,x:min[0],z:min[1],angle:-.27,work:q.stage===5?'listen':'cover',
      target:[min[0]-.201,.797,min[1]+.214]}
  ];
}
function view(q,map,s){
  const p=point(q,map,s),actorsHere=actors(q,map);
  const reached=s.x===p[0]&&s.z===p[1];
  const common={point:p,actors:actorsHere};
  if(!q.stage)return {...common,title:'204번 카드의 첫 녹음 듣기',marker:'3일',meter:'204번 · 3일',
    prompt:'재생 손잡이 누르기',hint:q.mark==='seal'?'민서 “여기도 같은 파도가 있어. 3일 녹음부터 들어 보자.”':
      q.mark==='dates'?'리안 “내 손등에 쓴 거 맞지? 3일, 6일, 9일. 세 곳에 하나씩 있어.”':'겨울 “3일, 6일, 9일. 날짜마다 재생기가 따로 있네.”'};
  if(q.stage===5)return {...common,title:'민서와 네 이름 이어 듣기',marker:'재생 손잡이',meter:'3일 · 6일 · 9일',
    hint:'한겨울, 홍리안, 차민서, 권도윤. 이름이 겹치는 곳마다 앞뒤 목소리가 이어졌다.',prompt:'민서에게 이어폰 건네기'};
  const d=select(q,map,s),six=d===6;
  if(q.hold){
    const who=six?'홍리안':'차민서';
    const where=six?'3일 녹음 끝의 파란 줄':'가운데 분홍 줄';
    return {...common,title:who+' 이름에 첫 음 맞추기',marker:who,meter:d+'일 · '+dates[d],
      prompt:who+' 이름 겹치기',
      hint:reached?six?'리안 “여기서 나를 또 불러. 내 이름이 두 번 들리지 않게 포개 줘.”':
          '민서 “나 부르던 데서 멈춰 줘. 내가 거기 잡고 있을게.”':
        '첫 이름은 '+who+'. '+where+'까지 녹음 조각을 옮기자.'};
  }
  const initial=q.stage===1;
  return {...common,title:initial?'다른 날짜 녹음부터 골라 듣기':d+'일 녹음 마저 듣기',
    marker:d+'일',meter:initial?'위 6일 · 오른쪽 9일':six?'두 이름 사이가 끊겼다':'마지막 한 명이 남았다',
    prompt:d+'일 조각 꺼내기',
    hint:reached?'은결 “'+dates[d]+'” '+(six?'리안 “내 이름 앞은 다 지워졌어.”':'도윤 “민서야, 여기 너 부르는 소리 맞지?”'):
      initial?'3일엔 “한겨울, 홍리안…”에서 끊겼다. 위쪽 리안에게 가거나 오른쪽 도윤에게 가자.':
      six?'도윤 “내 이름 앞에 민서도 들려. 리안이 잡은 6일 녹음엔 둘이 같이 나오나 봐.”':
        '민서 “리안이 다음에 나야. 근데 도윤이는? 오른쪽 9일 것도 들어 보자.”'};
}
function act(q,map,s){
  const [x,z]=point(q,map,s);
  if(q.done||s.x!==x||s.z!==z||s.focus!=='A'||s.lost||s.done)return {msg:'',done:false};
  if(!q.stage){
    q.stage=1;return {msg:'“한겨울, 홍리안…” 잡음에 뒤가 묻혔다. 리안과 도윤이 양쪽 재생기를 잡았다.',done:false};
  }
  if(q.stage===5){
    q.done=true;
    const text=q.used[0]===9?'도윤 “너희 뒤에 내 이름도 있었어. …나도 찾고 있었구나.”':
      '리안 “매번 내 이름 다음에 숨을 크게 쉬네. 울던 거야?”';
    const memory='은결이 매번 부른 네 이름을 이어 붙였다. “듣고 있으면…” 뒤에 이어폰 그림이 켜졌다.';
    return {done:true,msg:text+' '+memory,evidence:{text,memory,fact:q.used[0]===9?'nine':'six'}};
  }
  const d=select(q,map,s);
  q.stage++;
  if(!q.hold){q.hold=d;return {done:false,msg:d+'일, 은결 “'+dates[d]+'” 첫 이름이 들리는 데서 리본을 잡았다.'};}
  q.used.push(d);q.hold=0;
  return {done:false,msg:has(q,6)&&has(q,9)?'세 줄 끝의 작은 불이 하나로 이어졌다. 민서가 빈 이어폰을 내밀었다.':
    d===6?'리안이 자기 이름에 맞춰 손을 뗐다. “한겨울, 홍리안, 차민서…”':
      '마지막은 도윤이었다. 앞의 두 이름과 이어 줄 한 구절이 비었다.'};
}
function grip(q,map,s){
  if(!q.hold)return null;
  const [x,z]=point(q,map,s);
  if(s.x!==x||s.z!==z)return null;
  return {hero:[x,.806,z-.264]};
}
function frame(cam,map,s,ratio){
  const [x,z]=map.marks.A;
  if(!s.floor||s.dir!==0||s.x<x||s.x>x+2||s.z>z||s.z<z-2)return;
  if(s.z===z-1)return;
  const k=Math.max(0,1-1.7*Math.hypot(cam.position.x-s.x,cam.position.z-s.z-.24));
  const end=s.floor.q.stage===5;
  const broad=ratio<.85?(end?1.81:1.52):.79;
  cam.position.z+=(s.z+(end?broad+.42:broad)-cam.position.z)*k;
  cam.position.y+=((end?1.38:1.24)-cam.position.y)*k;
  cam.rotation.x+=(-.36-cam.rotation.x)*k;
  if(end)cam.rotation.y-=(ratio<.85?.192:.26)*k;
}
function reel(b,x,y,z,size,lit){
  const c=lit?teal:cream;
  b.tube(x,y,z,size,.052,size,navy);
  b.tube(x,y+.031,z,size*.82,.015,size*.82,c,0,0,0,'lit');
  for(let i=0;i<3;i++){
    const a=2*Math.PI*i/3;
    b.tube(x+size*.234*Math.cos(a),y+.044,z+size*.234*Math.sin(a),size*.19,.018,size*.19,steel);
  }
  b.tube(x,y+.057,z,size*.169,.055,size*.169,amber);
}
function digit(b,x,y,z,d){
  const index={3:'abgcd',6:'afgedc',9:'abfgcd'}[d];
  for(const [k,dx,dy] of [['a',0,1],['b',1,.5],['c',1,-.5],['d',0,-1],['e',-1,-.5],['f',-1,.5],['g',0,0]]){
    if(index.includes(k))b.light(x+dx*.077,y+dy*.136,z,dx?.033:.156,dx?.14:.033,.026,cream);
  }
}
function build(b){
  b.box(0,0,0,.48,.044,.197,amber);
  b.box(0,.026,0,.421,.014,.159,navy);
  for(const side of [-1,1])reel(b,.135*side,.041,0,.105,true);
}
function animate(group,q,map,s,t,dt){
  if(!q?.hold){group.visible=false;return;}
  const [x,z]=map.marks.A,p=point(q,map,s);
  const at=p[0]===s.x&&p[1]===s.z;
  const a=1-Math.exp(-18*dt);
  if(!group.visible){
    group.visible=true;
    const six=q.hold===6;
    group.position.set(x+(six?0:2),.723,z-(six?2.37:.37));
  }
  const v=group.position;
  v.x+=(s.x-v.x)*a;v.z+=(s.z-(at?.264:.347)-v.z)*a;
  v.y+=((at?.806:.89+.027*Math.sin(t*5))-v.y)*a;
}
function draw(b,at,map,s,q){
  const [x,z]=map.marks.A;
  const {box,light,rod}=b;
  for(const [day,cx,cz] of [[3,x,z],[6,x,z-2],[9,x+2,z]]){
    const used=has(q,day)||q.hold===day;
    const u=cx+(day===9?.22:day===3?-.398:-.22),v=cz-.46;
    const scale=day===3?.68:1;
    box(u,.354,v,.668*scale,.69,.327,steel);
    box(u,.729,v+.033,.754*scale,.066,.436,navy);
    // 재생기를 잡은 친구의 얼굴과 날짜를 한눈에 볼 수 있게 앞판을 쓴다.
    const sign=day===3?u+.053:u;
    box(sign,.457,v+.183,.28,.421,.041,navy);
    digit(b,sign,.457,v+.216,day);
    if(!used)for(const d of [-1,1])reel(b,u+d*.14*scale,.768,v+.014,.242*scale,day===3&&q.stage>0);
    if(used)light(u,.762,v+.013,.397,.012,.063,teal);
    for(let i=0;i<2;i++)box(u,.149+i*.062,v+.167,.42,.022,.037,navy);
  }
  // 리본마다 두 이름. 한 이름이 놓이는 가로 위치를 같은 색의 파형끼리 공유한다.
  box(x+.93,.472,z-.39,1.414,.497,.284,steel);
  box(x+.93,.711,z-.39,1.496,.057,.33,navy);
  for(let j=0;j<3;j++){
    const day=(j+1)*3,v=z-.522+j*.114,lit=day===3?q.stage>0:has(q,day);
    const start=x+.21+j*.369;
    box(start+.324,.767,v,.727,.026,.111,lit?cream:navy);
    for(let i=0;i<2;i++)for(let k=0;k<9;k++){
      const h=[.013,.046,.067,.043,.093,.058,.034,.022,.026][k];
      light(start+.369*i+k*.035,.786,v,.025,.014,h,lit?ink[i+j]:steel);
    }
  }
  for(const actor of actors(q,map)){
    if(actor.work!=='cover')continue;
    const [a,y,c]=actor.target;
    rod(a-.084,y,c,a+.084,y,c,.048,amber,'lit');
    rod(a,y,c,a,.689,c-.107,.039,steel);
  }
  if(q.stage===5){
    // 열람대의 작은 스피커가 끊긴 다음, 옆 재생기에 꽂을 이어폰 단자를 보여 준다.
    const from=x+.45;
    for(const d of [-1,1]){
      const u=from+d*.113;
      b.rock(u,.896,z-.32,.087,.125,.092,cream);
      rod(u,.852,z-.32,from,.611,z-.163,.018,teal,'lit');
    }
    rod(from,.611,z-.163,from+.22,.533,z-.16,.026,teal,'lit');
    rod(from+.22,.533,z-.16,from+.302,.533,z-.16,.065,amber);
  }
}
export const floorReel={
  key:'11-4',focus:'A',label:'녹음 열람대',extra:14,
  start(map,s,history={}){return {stage:0,hold:0,used:[],mark:history['11-3']?.fact||'',done:false};},
  view,act,grip,frame,build,animate,draw,
  hide(x,z,map){const [u,v]=map.marks.A;return z===v-1&&x>=u&&x<=u+2;}
};
