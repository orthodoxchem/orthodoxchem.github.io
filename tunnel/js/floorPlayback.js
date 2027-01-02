// 11-5. 열람대에서 이어 들은 204번 카드를 넓은 판독대에 펼친다.
// 일행이 처음 판을 잡으면 각자 한쪽씩 고정한다. 손을 놓아도 읽던 면이 보존된다.
const navy=0x182c40,steel=0x486778,cream=0xffedc1,gold=0xffb535,mint=0x58efca,rose=0xff839d;
function point(map,q){
  const [x,z]=map.marks.B;
  return [x+Math.min(q.stage,2),z];
}
const near=(s,[x,z])=>s.x===x&&s.z===z;
function actors(map,q){
  const [x,z]=map.marks.B;
  // 화면 뒤에서 남쪽을 보는 민서. 내민 쪽은 다치지 않은 오른손이다.
  return [{id:13,x:x+.295,z:z-.789,angle:-.229,work:'cover',target:[x+.136,.831,z-.53]}];
}
function view(q,map,s){
  const p=point(map,q),here=near(s,p);
  const common={point:p,actors:actors(map,q),face:0};
  if(!q.stage)return {...common,title:'민서와 204번 카드 펼치기',marker:'판독대',meter:'접힌 카드 한 장',prompt:'민서와 양끝 잡기',
    hint:here?'민서 “카드 끝이 말렸어. 이쪽은 내가 잡을게.”':
      q.first==='nine'?'도윤 “내 이름 뒤로 말이 더 있었어. 카드 끝이 접혔잖아.”':'민서 “손 떨려서 안 펴져. 저기 긴 판에서 같이 펴 줄래?”'};
  if(q.stage===1)return {...common,title:'접힌 귀퉁이 아래로 빛 비추기',marker:'가운데 등',meter:'작은 구멍 · 빛이 샌다',prompt:'판독등 밀기',
    hint:here?'겨울 “빛이 비치는 부분은 구멍이야. 접혀서 겹친 데는 까맣네.”':'민서가 왼쪽을 누른다. 가운데 불빛까지 오른쪽 한 칸.'};
  return {...common,title:'민서가 잡은 반대쪽 끝 펴기',marker:'접힌 끝',meter:q.done?'9일 · 이어폰':'가려진 구멍 셋',prompt:'끝까지 펴서 누르기',
    hint:here?'민서 “여기야. 손가락 밑에 한 겹 더 있어.”':'불빛이 끊긴 곳까지 오른쪽 한 칸. 접힌 끝을 펴면 아래 불빛이 통할 거야.'};
}
function act(q,map,s){
  const wait={msg:'',done:false};
  if(q.done||s.lost||s.done||s.focus!=='B'||!near(s,point(map,q)))return wait;
  q.stage++;
  if(q.stage===1)return {msg:'민서가 카드 왼쪽을 잡고 버틴다. 가운데 불을 밀어 보자.',done:false};
  if(q.stage===2)return {msg:'오른쪽 끝에서만 빛이 끊겼다. 두 겹으로 접힌 곳이다.',done:false};
  q.done=true;
  return {msg:'카드를 펴자 구멍 세 개에 불이 켜졌다.',done:true};
}
function grip(q,map,s){
  const [x,z]=point(map,q);
  if(q.done||s.x!==x||s.z!==z)return null;
  return {hero:[x,.827,z-.293]};
}
function frame(cam,map,s,ratio){
  if(!s.floor||s.dir!==0||!near(s,s.floor.point))return;
  const [x,z]=s.floor.point,thin=ratio<.86;
  // 손과 접힌 끝이 같은 화면에 든다. 플레이어가 고개를 돌리면 일반 시야로 돌아간다.
  cam.fov=Math.max(cam.fov,thin?84:76);
  cam.position.set(x,thin?1.61:1.42,z+(thin?.90:.56));
  cam.rotation.set(thin?-.51:-.57,0,0,'YXZ');
}
function build(b){
  // 읽는 등은 고정된 두 레일 사이에서 움직인다.
  b.box(0,0,0,.087,.046,.425,steel);
  b.light(0,.027,0,.055,.017,.349,mint);
  b.rod(-.09,.039,.18,.09,.039,.18,.042,gold,'lit');
}
function animate(group,q,map,s,t,dt){
  if(!q||!q.stage){group.visible=false;return;}
  const [x,z]=map.marks.B;
  if(!group.visible){group.position.set(x,.771,z-.465);group.visible=true;}
  const u=x+(q.stage===1?.49:q.stage===2?1.63:2.276);
  group.position.x+=(u-group.position.x)*(1-Math.exp(-7*dt));
}
function relay(b,at,s){
  // 빠른 물길로 유도하지 않도록 바닥등은 구조판 없이 갈 수 있는 바깥쪽에 둔다.
  const route=[[3,2],[3,3],[3,4],[3,5],[4,5],[5,5],[5,6],[5,7],[5,8],[5,9],[5,10],[5,11],[6,11],[7,11],[7,10],[7,9]];
  for(const [x,z] of route){
    const h=at(x,z)+.032;
    b.box(x-.271,h,z,.103,.042,.21,navy);
    b.light(x-.271,h+.025,z,.068,.009,.154,mint);
  }
  // 두 줄의 발자국은 발끝과 뒤꿈치를 따로 찍었다.
  if(s.visited.includes('C'))for(const [x,z] of [[7,8],[7,7],[8,7],[9,7],[10,7],[11,7],[12,7],[13,7],[14,7],[15,7],[15,6],[15,5],[15,4],[15,3],[15,2]]){
    const h=at(x,z)+.02,side=z===7&&x!==15;
    for(const d of [-1,1]){
      const u=x+(side?0:d*.19),v=z+(side?d*.19:0),color=d<0?cream:mint;
      b.rock(u,h,v,side?.171:.092,.021,side?.092:.171,color);
      b.rock(u-(side?.125:0),h,v+(side?0:.125),.073,.018,.073,color);
    }
  }
}
function draw(b,at,map,s,q){
  const [x,z]=map.marks.B,{box,light,rod}=b;
  const y=.786,base=z-.476;
  box(x+1,.372,base,2.811,.704,.413,steel);
  box(x+1,.735,base,2.866,.058,.462,navy);
  for(const dz of [-.212,.213])rod(x-.365,.776,base+dz,x+2.366,.776,base+dz,.025,steel);
  const end=q.done?2.293:q.stage?2.123:.318,left=x-.286;
  box(left+(end+.286)*.5,y,base,end+.286,.023,.309,cream);
  const ridge=q.stage?x+2.097:x+.042;
  if(!q.done){
    box(ridge-.148,y+.083,base,.328,.026,.307,gold,-.413);
    for(let i=0;i<3;i++)box(ridge-.084-i*.074,y+.067+i*.033,base,.046,.008,.108,navy,-.413);
  }
  // 카드의 구멍. 세로줄마다 실제로 접힌 끝까지만 구멍을 보여 준다.
  for(let i=0;i<(q.done?25:q.stage?22:4);i++){
    const u=x-.185+i*.099;
    for(let j=0;j<3;j++)if(i>=22?j===1:(j*3+i*2)%5<2){
      const lit=q.done||q.stage===1&&i<=6||q.stage===2&&i<=18;
      (lit?light:box)(u,.803,base+(j-1)*.091,.052,.009,.058,lit?mint:navy);
    }
  }
  // 204가 적힌 입구 표식.
  box(x-.187,1.015,base-.236,.455,.241,.044,navy);
  for(const [j,row] of ['abged','abcdef','fgbc'].entries()){
    for(const [k,du,dv] of [['a',0,1],['b',1,.5],['c',1,-.5],['d',0,-1],['e',-1,-.5],['f',-1,.5],['g',0,0]])
      if(row.includes(k))light(x-.317+.129*j+du*.043,1.015+dv*.078,base-.21,du?.017:.083,du?.078:.017,.012,cream);
  }
  // 카드를 누른 민서 손 바로 아래 홈.
  box(x+.136,.815,z-.53,.131,.028,.064,rose);
  for(let i=0;i<3;i++){
    const u=x+i;
    if(!q.done&&q.stage===i)light(u,.837,z-.277,.231,.043,.066,gold);
    box(u,.552,z-.255,.424,.24,.031,navy);
    for(let j=0;j<3;j++){
      const on=q.done||q.stage>i;
      (on?light:box)(u+(j-1)*.101,.557,z-.233,.071,.082,.018,on?mint:steel);
    }
  }
  // 마지막 등에 빛이 통하면 청취실까지 가는 선이 이어진다.
  if(q.done){
    relay(b,at,s);
    for(const d of [-1,1])rod(x+2,.558,z-.219,x+2+d*.14,.358,z-.219,.029,mint,'lit');
  }
}
export const floorPlayback={
  key:'11-5',focus:'B',label:'판독대',extra:0,
  start(map,s,history={}){return {stage:0,first:history['11-4']?.fact||'',done:false};},
  view,act,grip,frame,build,animate,draw,
  hide(x,z,map){const [u,v]=map.marks.B;return z===v-1&&x>=u&&x<=u+2;}
};
