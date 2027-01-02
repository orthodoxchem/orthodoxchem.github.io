// 지상 탐색. 길을 걸을 때만 한 턴이 간다. 막힌 길에서 방향을 살피거나 글을 읽을 때는 제자리다.
export const vec=[[0,-1],[1,0],[0,1],[-1,0]];
export const dirs=['북쪽','동쪽','남쪽','서쪽'];
export const items={power:'분전반',mirror:'반사경',balance:'저울',echo:'호출기',pipe:'송수관',tide:'수조',radio:'무전기',rove:'탐사차'};
export const effects={cell:'능력 2회 추가',bridge:'구조판 2개 추가',scan:'전 구역 지도 개방',time:'침수까지 24걸음 추가'};
export const block={'~':['급류','리안이 물을 잠깐 얼린다'],'X':['무너진 벽','겨울이 파편을 띄운다'],'!':['흔들리는 발판','도윤이 진동을 가라앉힌다']};
const kinds=Object.keys(items);
export function rng(seed){
  let n=(seed+0x8ced32)>>>0;
  return max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max);};
}
export function locate(rows,k){
  const z=rows.findIndex(line=>line.includes(k));
  return z<0?null:[rows[z].indexOf(k),z];
}
export function pathTo(rows,x,z,target){
  const end=Array.isArray(target)?target:locate(rows,target);
  if(!end)return null;
  const w=rows[0].length,seen=new Set([x+z*w]),q=[[x,z,[]]];
  for(let i=0;i<q.length;i++){
    const [a,b,steps]=q[i];
    if(a===end[0]&&b===end[1])return steps;
    for(let d=0;d<4;d++){
      const u=a+vec[d][0],v=b+vec[d][1],c=rows[v]?.[u],key=u+w*v;
      if(!c||c==='#'||block[c]||seen.has(key))continue;
      seen.add(key);q.push([u,v,steps.concat(d)]);
    }
  }
  return null;
}
// 마지막 구조 신호 뒤에 다른 장비를 풀게 하지 않는다. 1일 1현장만 먼저 드론을 부른다.
const plans=['CFBA>','FCBA>','BCFA>','CBFA>','BFCA>','FBCA>'];
// 현장 주 기구와 인접 구간의 기구를 분리하고 하루 안에 여덟 종류를 모두 한 번 이상 경험한다.
const support=[
 'balance mirror pipe power rove tide',
 'balance radio power pipe echo mirror',
 'echo tide power radio balance rove',
 'pipe mirror balance power rove tide',
 'power rove radio pipe balance mirror',
 'mirror radio power tide pipe echo',
 'echo balance power radio tide mirror',
 'pipe radio balance rove mirror power',
 'balance pipe mirror rove radio power',
 'tide mirror radio rove balance pipe',
 'rove mirror pipe tide echo balance',
 'balance radio power mirror tide echo',
 'tide power mirror radio rove pipe',
 'mirror rove power pipe balance radio'
].map(row=>row.split(' '));
export const side={
 power:['비상 전원 켜기','낡은 스위치 하나에 등이 여럿 물렸어. 모든 접점에 불이 들어와야 해.','전기가 돌아왔다.'],
 mirror:['길 건너에 빛 보내기','이쪽이 보이지 않는대. 거울을 돌려 반대편 수광판에 빛을 보내자.','건너편에서 불빛이 깜박였다.'],
 balance:['짐받이 수평 맞추기','한쪽으로 쏠린 짐을 다시 걸어야 장비를 옮길 수 있어.','짐받이가 수평을 되찾았다.'],
 echo:['구조 호출에 답하기','여기서도 신호가 잡혀. 안내기에 표시된 순서대로 답을 보내 보자.','호출기 수신등이 켜졌다.'],
 pipe:['배수로 이어 붙이기','물길이 중간에 끊겼어. 흘러온 물을 바깥으로 빼야 해.','고인 물이 빠져나가기 시작했다.'],
 tide:['물통으로 무게 맞추기','추 대신 쓸 물이 필요해. 통의 눈금은 맨 위 하나뿐이야.','정확한 양의 물을 확보했다.'],
 radio:['먹통이 된 중계기 맞추기','말소리가 잡음에 묻혀. 두 파형이 겹칠 때까지 맞춰 보자.','중계기에서 잡음이 걷혔다.'],
 rove:['탐사차로 지반 확인하기','바닥 속이 비었는지 알 수 없어. 탐사차를 보내 먼저 확인하자.','탐사차가 안전한 곳을 표시했다.']
};
export const pairTasks=[
 ['리안과 급류 막기','리안 혼자서는 물살을 버티기 힘들어. 내가 받쳐 주면 건널 수 있어.','리안이 지름길의 급류를 얼렸다.','~'],
 ['도윤과 발판 고정하기','발을 떼면 받침이 흔들린대. 같이 잡아 주자.','도윤이 흔들리던 길을 고정했다.','!'],
 ['민서와 발자국 조사하기','물이 닿기 전에 발자국이 어디로 이어지는지 확인하자.','민서가 물이 늦게 차는 길을 짚었다. 14걸음 더 갈 수 있다.',''],
 ['리안과 길목의 짐 옮기기','한꺼번에 띄우면 옆으로 쏟아져. 리안이 반대쪽을 잡아 주기로 했다.','막힌 곳의 파편이 치워졌다.','X']
];
// 현장마다 배치와 순서를 고정해 재도전에서 지형을 기억하고 더 짧게 돌 수 있다.
export function makeMap(day,site,brief){
  if(!Number.isInteger(day)||day<1||day>14||!Number.isInteger(site)||site<0||site>5||!kinds.includes(brief.puzzle))throw Error('현장 정보 확인');
  const seed=(day*641+site*103)%10000,random=rng(seed),w=day<3?13+site%2*2:day<8?17:day<12?19:21,h=day<4?11:day<9?13:15;
  const grid=Array.from({length:h},()=>Array(w).fill('#')),stack=[[1,1]];
  grid[1][1]='.';
  while(stack.length){
    const [x,z]=stack.at(-1),open=vec.filter(([a,b])=>grid[z+2*b]?.[x+2*a]==='#');
    if(!open.length){stack.pop();continue;}
    const [dx,dz]=open[random(open.length)];
    grid[z+dz][x+dx]=grid[z+2*dz][x+2*dx]='.';stack.push([x+2*dx,z+2*dz]);
  }
  // 때로 긴 복도, 때로 열린 마당으로 바꾼다. 중요한 곳은 막다른 길부터 고른다.
  const style=(day+site)%5;
  if(style===0||style===2)for(let i=1;i<w-1;i++)grid[style?3:h-4][i]='.';
  if(style===1)for(let i=1;i<h-1;i++)grid[i][(w-1)>>1]='.';
  if(style===3||style===4)for(let n=0;n<2;n++){
    const x=1+random(w-5),z=1+random(h-5);
    for(let i=z;i<z+3;i++)for(let j=x;j<x+3;j++)grid[i][j]='.';
  }
  const open=[],links=[];
  for(let z=1;z<h-1;z++)for(let x=1;x<w-1;x++){
    const near=vec.map(([a,b])=>grid[z+b][x+a]==='.');
    if(grid[z][x]==='#'){
      if(near[0]&&near[2]||near[1]&&near[3])links.push([x,z]);
    }else if(x%2&&z%2)open.push([x,z,near.filter(Boolean).length]);
  }
  const shuffle=a=>{for(let k=a.length-1;k>0;k--){const i=random(k+1);[a[i],a[k]]=[a[k],a[i]];}return a;};
  shuffle(links);shuffle(open);
  for(let i=0;i<links.length;i++){
    const [x,z]=links[i];
    if(i<links.length*.17)grid[z][x]='.';
    else if(i<links.length*.48)grid[z][x]='~X!'[i%3];
  }
  const order=day===1&&!site?'CAFB>':plans[(day-1+site)%plans.length],marks={};
  const start=day===1&&site===0?[1,h-2]:[random(2)?1:w-2,random(2)?1:h-2];
  let last=start;
  for(const k of '@'+order+'P'){
    let best=-1,idx=0;
    for(let i=0;i<open.length;i++){
      const [x,z,n]=open[i];
      if(k==='@'){if(x===start[0]&&z===start[1]){idx=i;break;}continue;}
      const d=Math.abs(x-last[0])+Math.abs(z-last[1]),sep=Math.min(...Object.values(marks).map(p=>Math.abs(p[0]-x)+Math.abs(p[1]-z)));
      const score=2*sep+Math.min(d,day<=2?6:9)-Math.abs(d-(w+h)*.34)*.6-n*.7+random(60)/20;
      if(score>best){best=score;idx=i;}
    }
    const [x,z]=open.splice(idx,1)[0];grid[z][x]=k;marks[k]=last=[x,z];
  }
  const level=[];
  for(let z=0;z<h;z++)for(let x=0;x<w;x++){
    let c=grid[z][x];
    if(c==='.'&&random(11)===0)c=grid[z][x]='=';
    level.push(c==='~'?.03:c==='='?.15:c==='.'?.29+random(61)/100:.965);
  }
  // 두 번째 교각의 흔들리는 발판. 도윤이 붙잡거나 구조판을 쓰면 돌아오는 길도 열린다.
  // 배치 난수 사용을 마친 뒤 넣어서 기존 경로의 좌표와 높이 난수는 유지한다.
  if(day===3&&site===3&&grid[3][10]==='.'){
    grid[3][10]='!';level[3*w+10]=.965;
  }
  const tiles=grid.map(a=>a.join('')),pair=day===1&&site===0
    ?['리안과 착륙대 아래 급류 얼리기','물이 거세서 착륙대가 흔들려. 먼저 아래 물살을 잡자.','리안이 착륙대 아래로 밀려드는 물을 얼렸다. 이제 받침을 맞출 수 있다.','~']
    :pairTasks[day===6?1+site%2:(day+site*3-1)%4];
  const partner=day===1&&site===1?['리안과 안내함 앞 상자 옮기기','내가 상자를 띄우면 리안이 넘어지지 않게 받아 준대.','상자가 비켜났다. 안내함 문에 달린 작은 창이 보인다.','X']:pair;
  const aux=support[day-1][site],labels={C:'단서',A:items[brief.puzzle],B:items[aux],P:'물자',F:partner[0].slice(0,2),'>':day===14&&site===5?'중앙 홀':'출구'};
  const map={w,h,day,site,seed,marks,order,tiles,level,place:brief.name,labels,pair:partner,aux};
  if(day===7&&site===2){
    // 이 아홉 칸은 수면을 따라 뜬다. 양쪽에 물이 새도 발판 위로 걷는 비용은 한 걸음이다.
    const [u,v]=marks.F;
    for(let z=v-1;z<=v+1;z++)for(let x=u-1;x<=u+1;x++)level[z*w+x]=.965;
  }
  if(!partner[3])map.trail=findTrail(map);
  if(!limits.has(seed))limits.set(seed,fieldLimit(map));
  map.budget=limits.get(seed);
  return map;
}
// 같은 현장은 저장을 불러와도 지형·동료·목표 순서가 같다. 최초 진입 때 한 번만 산정한다.
const limits=new Map();
// 발자국은 다음 목적지와 실제로 이어지는 길을 가리킨다. 남은 구간마다 벽 하나를 사이에 둔
// 양쪽의 거리를 비교해, 다음 구간에서 가장 많이 돌아가는 곳의 샛문을 먼저 고른다.
function findTrail(map,arrival=false){
  const {tiles,w,h,marks,order}=map;
  const distances=new Map();
  function cost(k){
    if(distances.has(k))return distances.get(k);
    const a=new Int16Array(w*h).fill(-1),[sx,sz]=marks[k],q=[sx+sz*w];
    a[q[0]]=0;
    for(let i=0;i<q.length;i++)for(const offset of [-w,1,w,-1]){
      const key=q[i]+offset,c=tiles[Math.floor(key/w)]?.[key%w];
      if(!c||a[key]>=0||c==='#'||block[c])continue;
      a[key]=a[q[i]]+1;q.push(key);
    }
    distances.set(k,a);return a;
  }
  const legs=arrival?'@'+order:order.slice(order.indexOf('F'));
  const links=Array.from(legs.slice(1),(k,i)=>[legs[i],k]);
  for(const k of legs.slice(0,-1))links.push([k,'P']);
  for(const [start,end] of links){
    let best=null;
    const from=cost(start),to=cost(end),[u,v]=marks[end];
    for(let z=1;z<h-1;z++)for(let x=1;x<w-1;x++){
      if(tiles[z][x]!=='#'||arrival&&map.trail?.x===x&&map.trail?.z===z)continue;
      const around=[-w,1,w,-1].map(d=>x+z*w+d).filter(p=>from[p]>=0);
      if(around.length<2)continue;
      const gain=from[u+v*w]-2-Math.min(...around.map(p=>from[p]))-Math.min(...around.map(p=>to[p]));
      if(gain>(best?.gain||0))best={x,z,gain,from:start,to:end};
    }
    if(best)return best;
  }
  return null;
}
function fieldLimit(map){
  const {order,day}=map;
  function plan(sequence){
    const s=startField({...map,budget:Infinity});
    return [...sequence].map(k=>{
      const path=pathTo(s.tiles,s.x,s.z,k);
      if(!path)throw Error('길 없음 '+map.seed+' '+k);
      // 동료가 개방한 통로까지 실제 화면의 경로 표시와 같은 순서로 반영한다.
      [s.x,s.z]=map.marks[k];take(map,s,k);
      return {path,k};
    });
  }
  const main=plan(order);
  const supply=[...order].map((_,i)=>plan(order.slice(0,i)+'P'+order.slice(i)));
  const length=route=>route.reduce((n,r)=>n+r.path.length,0),steps=length(main);
  const spare=Math.ceil(steps*(day<=2?.2:day<6?.14:day<10?.09:.05))+(day<=2?6:day<10?4:2);
  function enough(route,budget,margin){
    const s=startField({...map,budget});
    for(const {path,k} of route){
      for(const d of path){
        move(map,s,d);
        if(s.lost)return false;
      }
      if(!take(map,s,k))return false;
    }
    return s.done&&s.limit-s.spent>=margin;
  }
  // 제한이 늘면 같은 순서로 걸을 때 더 일찍 잠기는 칸은 없다.
  // 장비 없이 안내대로 걸어도 살 수 있고, 한 구간에서 물자를 우회해도 되는 최소 한도를 찾는다.
  let low=1,high=2*Math.max(steps,Math.min(...supply.map(length)))+spare;
  while(low<high){
    const n=Math.floor((low+high)/2);
    if(enough(main,n,spare)&&supply.some(route=>enough(route,n,day<=2?6:day<10?3:1)))high=n;
    else low=n+1;
  }
  return low;
}
export function startField(map,effect,carry=0,attempt=0){
  const [x,z]=map.marks['@'];
  const limit=map.budget+(effect==='time'?24:0)+Math.min(3,attempt)*18;
  return {x,z,dir:map.tiles[z-1][x]==='.'?0:1,step:0,spent:0,limit,water:.04,tiles:[...map.tiles],
    level:map.level,mode:'over',visited:[],repairs:{},focus:map.order[0],ally:false,attempt,
    cell:2+(effect==='cell'?2:0)+(carry?1:0),bridge:1+(effect==='bridge'?2:0),scan:effect==='scan',lost:false,done:false};
}
// 입구에서 따로 살펴볼 수 있는 곳끼리만 순서를 바꾼다. 선행 단서나 개방이 필수인 곳은 제외한다.
const parallel=[[3,6],[2,4],[1,2],[1,2],[2,4],[3,4],[4,5],[3,6],[4,5],[1,5],[1,4],[2,3],[3,5],[1,4]];
export function alternative(map,s){
  if(s.lost||s.done||!parallel[map.day-1]?.includes(map.site+1)||s.visited.some(k=>k!=='P'))return '';
  return (s.plan||map.order)[1];
}
export function goal(map,s){return (s.plan||map.order).split('').find(k=>!s.visited.includes(k))||'';}
export function followLead(map,s,lead){
  if(!lead?.route||s.lead)return;
  let effect='';
  if(lead.route==='trail'){
    const door=findTrail(map,true);
    if(door){
      const {x,z}=door;
      replace(s,x,z,'.');s.repairs[x+','+z]='trace';s.cut={x,z};
      effect='지도에서 ◇ 표시를 찾으면 샛문으로 갈 수 있다.';
    }
  }else if(lead.route==='listen'){
    s.limit+=12;effect='도윤이 먼저 길을 확인해 열두 걸음을 아꼈다.';
  }else if(lead.route==='bridge'){
    s.bridge++;effect='구조판을 한 개 더 챙겼다.';
  }else if(lead.route==='scan'&&!s.scan){
    s.scan=true;effect='처음부터 지도 전체가 보인다.';
  }
  if(!effect){
    s.limit+=12;effect='길을 미리 살펴서 열두 걸음의 여유가 생겼다.';
  }
  s.lead={memory:lead.memory,effect};
}
export function replace(s,x,z,c){
  const row=s.tiles[z];s.tiles[z]=row.slice(0,x)+c+row.slice(x+1);
}
function crossingCost(s,x,z,c,water){
  return (c==='.'||c==='=')&&!s.repairs?.[x+','+z]&&s.level[z*s.tiles[0].length+x]<water?2:1;
}
// 연못에서 리안의 떨리는 손을 감싸 준 뒤에는 화단 옆 널판을 겨울이 띄운다.
// 같은 능력 한 번을 쓰므로 열린 지름길과 이미 소비한 물자는 그대로 남는다.
export function floatPlank(map,s,c){
  return c==='~'&&map.day===5&&(map.site>=2||map.site===1&&
    (s.visited.includes('A')||s.floor?.q?.stage>=4));
}
export function toolsFor(map,s,c){
  const tools=[];
  if(block[c]&&s.bridge>0&&c!=='X')tools.push('board');
  if(block[c]&&s.cell>0&&!(map.day===6&&c==='~'))tools.push('power');
  return tools;
}
// 지도의 두 제안은 각각 도구를 아끼는 길과 장애물 하나를 넘는 길이다.
// 이동할 때마다 물이 차므로 지금 말라 있는 칸도 도착할 때의 수위로 계산한다.
export function crossings(map,s,target=s.focus){
  const point=s.floor?.focus===target?s.floor.point:map.marks[target];
  const stop=s.floor?.blocked,endDoor=target==='>'&&s.tiles[point[1]][point[0]]==='>';
  const w=map.w,size=w*map.h,start=s.x+s.z*w,[tx,tz]=point,end=tx+tz*w;
  const left=s.limit-s.spent;
  const dist=new Int32Array(2*size).fill(1e7),prev=new Int32Array(2*size),dir=new Int8Array(2*size);
  const queue=[[start]];
  dist[start]=0;
  function route(id){
    const steps=[],cost=dist[id];let gate;
    while(id!==start){
      const i=id%size,x=i%w,z=Math.floor(i/w),c=s.tiles[z][x];
      if(block[c])gate={x,z,c,tools:toolsFor(map,s,c)};
      steps.push(dir[id]);id=prev[id];
    }
    return {steps:steps.reverse(),cost,gate,loses:cost>left||cost===left&&!endDoor};
  }
  let direct=null,fast=null;
  for(let spent=0;spent<queue.length;spent++){
    const water=Math.min(.96,s.water+(.96-s.water)*spent/Math.max(1,left));
    for(const id of queue[spent]||[]){
      if(dist[id]!==spent)continue;
      const i=id%size;
      if(i===end){
        if(id<size){direct=route(id);return {direct,fast:fast?.cost<spent?fast:null};}
        fast=route(id);continue;
      }
      for(let d=0;d<4;d++){
        const x=i%w+vec[d][0],z=Math.floor(i/w)+vec[d][1],c=s.tiles[z]?.[x];
        if(stop?.some(([bx,bz])=>bx===x&&bz===z))continue;
        if(!c||c==='#'||block[c]&&(id>=size||!toolsFor(map,s,c).length))continue;
        const dest=x+z*w+(id>=size||block[c]?size:0),cost=spent+crossingCost(s,x,z,c,water);
        if(cost>=dist[dest])continue;
        dist[dest]=cost;prev[dest]=id;dir[dest]=d;
        (queue[cost]??=[]).push(dest);
      }
    }
  }
  return {direct,fast};
}
export function move(map,s,d,tool=''){
  if(s.done||s.lost||!vec[d])return '';
  if(s.spent===s.limit)return '출구에 도착했다. 지금 나가자!';
  s.dir=d;
  const x=s.x+vec[d][0],z=s.z+vec[d][1],c=s.tiles[z]?.[x];
  if(!c||c==='#')return '앞은 막혀 있다. 다른 길을 찾아보자.';
  if(block[c]){
    if(map.day===6&&c==='~'&&tool!=='board')return '리안이 쉬고 있어. 급류는 구조판으로 건너거나 돌아가자.';
    if(!tool)return block[c][0]+' 때문에 막혔다.';
    if(tool==='board'&&s.bridge&&c!=='X')s.bridge--;
    else if(tool==='power'&&s.cell)s.cell--;
    else if(tool==='board'&&c==='X')return s.cell?'여긴 벽이라 판을 놓을 수 없다. 겨울이 파편을 띄울 수 있다.':'벽을 치울 힘이 없다. 지도에서 우회로를 확인하자.';
    else if(tool==='power'&&s.bridge&&c!=='X')return '능력을 다 썼다. 구조판을 놓거나 돌아가자.';
    else if(tool==='board'&&s.cell)return '구조판을 다 썼다. 능력을 쓰거나 돌아가자.';
    else return '쓸 수 있는 힘이나 구조판이 없다. 다른 길로 가자.';
    (s.repairs??={})[x+','+z]=floatPlank(map,s,c)?'board':tool;
    replace(s,x,z,'.');
  }
  const cost=crossingCost(s,x,z,c,s.water),wet=cost===2;
  // 민서가 남은 걸음을 늘려도 이미 잠긴 칸이 갑자기 마르지 않도록 지금 수위에서 이어 간다.
  s.water=Math.min(.96,s.water+(.96-s.water)*cost/(s.limit-s.spent));
  s.x=x;s.z=z;s.step++;s.spent+=cost;s.entry=d;
  if(block[c]||c===s.shortcut)s.shortcut=null;
  const ready=!s.floor||s.floor.point[0]===x&&s.floor.point[1]===z;
  const arrived=ready&&c==='>'&&s.focus==='>'&&s.spent===s.limit;
  s.lost=s.spent>s.limit||s.spent===s.limit&&!arrived;
  if(arrived){s.detour=false;return '마지막 걸음으로 출구에 닿았다. 지금 나가자!';}
  if(s.lost)return '물이 출구를 덮었다.';
  if(s.cut?.x===x&&s.cut?.z===z)return '기록에서 찾은 샛문을 통과했다.';
  if(block[c])return tool==='board'?'구조판을 걸쳤다.':floatPlank(map,s,c)?'겨울이 화단 옆 널판을 띄워 걸쳤다.':block[c][1]+'.';
  return wet?'발목이 잠겼다. 이 길은 한 칸에 두 걸음이 든다.':'';
}
// 가방을 챙긴 직후까지는 안전해도 그 다음 길이 잠길 수 있다.
// 물자가 드는 지름길은 선택하지 않는다. 이동 장치가 남아 있으면 예상치를 단정하지 않는다.
export function supplyOutlook(map,s,device){
  // 북쪽 승강장은 조사 지점이 여섯 번 바뀐다. 지금 미는 발판과 같은 장치만 미리 움직여 본다.
  const landing=s.floor&&device?.key==='3-1'&&map.day===3&&map.site===0&&s.floor.focus===device.focus;
  if(!s||s.lost||s.done||s.visited.includes('P')||!landing&&(s.floor||s.floorBudget&&!s.solvedFloor)||
     map.day===1&&map.site===0||map.day===9&&map.site===3&&!s.visited.includes('A'))return null;
  const order=[...(s.plan||map.order)].filter(k=>!s.visited.includes(k));
  if(order[0]!==s.focus||order.at(-1)!=='>')return null;
  function travel(stops){
    const copy=structuredClone(s);
    function arrive(k){
      // 민서가 샛문을 열어 주는 시각과 이후의 새 수위도 본편과 같다.
      const path=crossings(map,copy,k).direct;
      if(!path)return null;
      if(path.loses)return {blocked:k};
      for(const dir of path.steps){
        const prev=copy.step;move(map,copy,dir);
        if(copy.lost||prev===copy.step)return null;
      }
      return true;
    }
    for(const k of stops){
      for(let step=0;;step++){
        const arrived=arrive(k);if(arrived!==true)return arrived;
        if(!landing||copy.floor?.focus!==k)break;
        const f=copy.floor;
        if(device.act(f.q,map,copy).done){
          copy.solvedFloor={focus:k,point:f.point};
          delete copy.floor;break;
        }
        if(step>=5)return null;
        Object.assign(f,device.view(f.q,map,copy));
      }
      if(!take(map,copy,k))return null;
    }
    return {spare:copy.limit-copy.spent};
  }
  const via=travel(['P',...order]);
  if(!via)return null;
  if(!via.blocked)return via;
  const direct=travel(order);
  const result={...via,plain:direct?.spare};
  for(let i=1;i<order.length;i++){
    const later=travel([...order.slice(0,i),'P',...order.slice(i)]);
    if(later?.spare>=0){result.after=order[i-1];break;}
  }
  return result;
}
// 이동은 플레이어가 결정한다. 출구, 장치 조작 도중, 경유 중에는 다른 길을 권하지 않는다.
export function routeOffer(map,s){
  if(!s||s.done||s.lost||!s.focus||s.detour||s.shortcut||s.focus==='>'||s.focus==='P'||
     map.day===1&&!map.site||s.floor&&s.step>0)return null;
  const {direct,fast}=crossings(map,s);
  if(!direct?.steps.length)return null;
  const shortcut=fast?.gate&&!fast.loses&&(direct.loses||direct.cost-fast.cost>=4)
    ?{id:'fast',steps:fast.cost,saved:direct.cost-fast.cost,gate:fast.gate}:null;
  if(direct.loses||shortcut&&shortcut.saved>=8)return shortcut;
  if(!s.visited.includes('P')&&s.visited.length<2&&(!s.step||s.cell<2||s.bridge<1)){
    const pack=crossings(map,s,'P').direct;
    if(pack?.steps.length&&!pack.loses&&pack.cost<=direct.cost+4){
      // 물이 차오른 뒤의 복귀 경로를 다시 구한다. 미리보기는 실제 저장에 영향을 주지 않는다.
      const copy=structuredClone(s);
      for(const d of pack.steps){
        const before=copy.step;
        move(map,copy,d);
        if(copy.lost||before===copy.step)return shortcut;
      }
      const after=crossings(map,copy).direct;
      if(after&&!after.loses){
        const total=copy.spent-s.spent+after.cost,extra=total-direct.cost;
        if(extra>=0&&extra<=4&&copy.spent+after.cost+6<s.limit&&(!shortcut||!extra))
          return supplyOutlook(map,s)?.blocked?shortcut:{id:'pack',steps:total,extra};
      }
    }
  }
  return shortcut;
}
export function take(map,s,c){
  const worked=s.solvedFloor?.focus===c&&s.solvedFloor.point[0]===s.x&&s.solvedFloor.point[1]===s.z;
  if(s.done||s.lost||s.visited.includes(c)||s.floor?.focus===c||(!worked&&c!==s.tiles[s.z][s.x])||(c!==s.focus&&c!=='P'))return false;
  s.visited.push(c);
  s.shortcut=null;
  if(c==='F'){
    s.ally=true;
    if(map.pair[3])s.tiles=s.tiles.map((row,z)=>[...row].map((v,x)=>{
      if(v!==map.pair[3])return v;
      (s.repairs??={})[x+','+z]=floatPlank(map,s,v)?'board':'power';return '.';
    }).join(''));
    else {
      s.limit+=14;
      if(map.trail){
        const {x,z}=map.trail;
        replace(s,x,z,'.');(s.repairs??={})[x+','+z]='trace';
        s.trail={x,z};
      }
    }
  }
  if(c==='P'){s.detour=false;s.cell++;s.bridge++;}
  // 송신에 성공하면 구조대가 중앙 홀로 오는 길에 발판을 놓는다. 모의 예산 계산은 제외한다.
  if(c==='A'&&map.day===14&&map.site===5&&map.budget&&Number.isFinite(map.budget)){
    const route=pathTo(s.tiles,s.x,s.z,'>');
    let x=s.x,z=s.z;
    for(const d of route){
      x+=vec[d][0];z+=vec[d][1];
      if('.='.includes(s.tiles[z][x])){
        replace(s,x,z,'.');
        (s.repairs??={})[x+','+z]??='board';
      }
    }
    s.limit=Math.max(s.limit,s.spent+route.length+2);
    s.rescue=true;
  }
  s.focus=goal(map,s);s.done=!s.focus;
  return true;
}
