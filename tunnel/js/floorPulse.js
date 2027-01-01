import {crossings,vec} from './fieldRoute.js';

// 13-4. 운반대의 한 줄에 걸쇠 네 개가 달렸다. 다음 창에서 쓰는 숫자판과 같은 순서다.
const names=['도윤','민서','리안','겨울'];
const calls=[
  '도윤 “걸쇠가 덜컹거려. 네가 띄우면 내가 떨림을 잡을게.”',
  '도윤 “저기 민서가 손 흔든다. 두 번째 칸도 펴자.”',
  '도윤 “리안이 자리야. 이번엔 좀 빨리 멎어.”',
  '도윤 “한겨울, 어디 가. 네 자리도 펴야지.”'
];
// 주기, 떨림이 잦아드는 시점, 다시 흔들리는 시점 (초).
const windows=[[2.6,.55,2.05],[2.4,1.05,2.15],[2.1,.26,1.18],[2.8,1.32,2.46]];
function beatFor(q){
  const [period,start,end]=windows[q.fixed];
  // 앞선 걸쇠는 그대로 둔다. 계속 놓치면 도윤이 이번 걸쇠를 더 오래 받친다.
  const pad=q.misses>=3?period:q.misses*.19;
  return {period,open:Math.max(0,start-pad),close:Math.min(period,end+pad)};
}
function start(map,s){
  // F 합류 직후 수위로 한 번만 정한다. 물이 더 차거나 가방으로 우회해도 위치는 같다.
  let [x,z]=map.marks.F;
  const track=[[x,z]],free=[];
  const route=crossings(map,{...s,x,z,floor:null},'A').direct;
  for(const d of route?.steps||[]){
    x+=vec[d][0];z+=vec[d][1];
    if('.='.includes(s.tiles[z][x]))free.push(track.length);
    track.push([x,z]);
  }
  // 열린 샛길로 거리가 줄어들어도 남은 걸쇠 수만큼 빈 칸을 남긴다.
  // 극단적으로 통로가 짧으면 마지막 받침에서 나머지 걸쇠도 조작한다.
  if(!free.length)free.push(track.length-1);
  const pins=[4,9,13,17].map((target,i)=>{
    while(free.length>4-i&&free[0]<target)free.shift();
    return free.length===1?free[0]:free.shift();
  });
  return {track,pins,fixed:0,lifted:false,misses:0,done:false};
}
const here=([x,z],s)=>x===s.x&&z===s.z;
function view(q,map,s){
  const i=q.fixed,meter='고정 '+i+'/4';
  if(i===4)return {point:map.marks.A,title:'숫자판 펼치기',meter,prompt:'함께 펼치기',
    hint:'도윤 “네 군데 다 걸렸어. 저쪽 끝에서 같이 당기자.”'};
  const point=q.track[q.pins[i]],near=here(point,s);
  const title=(i+1)+'번 걸쇠 · '+names[i]+' 자리';
  if(!q.lifted)return {point,title,meter,prompt:'5cm 띄우기',
    hint:near?'걸쇠를 살짝 띄워 도윤이 잡을 틈을 만들자.':calls[i]};
  const hint=!near?'띄워 둔 걸쇠로 돌아가 도윤과 고정하자.':
    q.misses>=3?'도윤 “내가 계속 잡고 있어. 지금 눌러!”':
    '도윤 “표시가 띠 안에 오면 떨림이 멎어. 그때 눌러!”';
  return {point,title,meter,hint,prompt:'걸쇠 고정',...(near?{beat:beatFor(q)}:{})};
}
function act(q,map,s,time=0){
  if(q.done)return {msg:'숫자판이 펴져 있다.',done:true};
  const panel=view(q,map,s);
  if(s.lost||s.focus!=='A'||!here(panel.point,s))return {msg:panel.hint,done:false};
  if(q.fixed===4){
    q.done=true;
    return {msg:'도윤과 양쪽 끝을 당겼다. 접혀 있던 마지막 칸까지 펴졌다.',done:true};
  }
  if(!q.lifted){
    q.lifted=true;
    return {msg:'걸쇠가 5cm 떴다. 도윤이 아래를 받쳤다.',done:false};
  }
  const {period,open,close}=panel.beat,phase=time%period;
  if(!(phase>=open&&phase<=close)){
    q.misses++;
    return {msg:q.misses>=3?'도윤 “꽉 잡았어. 한 번 더 눌러 봐.”':
      phase<open?'아직 흔들려. 표시가 띠에 들어올 때까지 기다리자.':'조금 늦었다. 다음 박자에 다시 누르자.',done:false};
  }
  const name=names[q.fixed++];
  q.lifted=false;q.misses=0;
  return {msg:'딸깍! '+name+' 자리의 걸쇠가 맞물렸다.',done:false};
}
function hide(x,z,map,s){
  const q=s.floor?.q||s.solvedFloor?.q;
  return !!q?.pins?.some(i=>q.track[i][0]===x&&q.track[i][1]===z);
}

const navy=0x173146,steel=0x526879,brass=0xd9903a,amber=0xffc34a,mint=0x66f7c6,ivory=0xfff4d5;
function draw(b,at,map,s,q){
  if(!q)return;
  const {box,rod,light}=b;
  // 철선은 물에 잠기는 바닥에서 조금 떼어 둔다. 걸쇠마다 같은 선을 따라간다.
  const height=([x,z])=>Math.max(.175,at(x,z)+.063);
  for(let i=1;i<q.track.length;i++){
    const a=q.track[i-1],c=q.track[i];
    rod(a[0]-.27,height(a),a[1]-.27,c[0]-.27,height(c),c[1]-.27,.045,navy);
    rod(a[0]-.27,height(a)+.022,a[1]-.27,c[0]-.27,height(c)+.022,c[1]-.27,.022,
      i<=(q.pins[q.fixed-1]||0)||q.fixed===4?mint:brass,'lit');
  }
  q.pins.forEach((p,i)=>{
    const [x,z]=q.track[p],y=height(q.track[p]),base=at(x,z);
    const held=i<q.fixed,active=i===q.fixed,up=active&&q.lifted;
    const color=held?mint:active?amber:steel;
    // 가장자리 두 레일 사이로 겨울이 올라설 수 있다. 걸쇠가 뜨면 안쪽 받침이 보인다.
    for(const side of [-1,1]){
      const u=x+side*.355;
      box(u,(base+y)/2,z,.165,y-base+.022,.86,navy);
      light(u,y+.024,z,.10,.026,.79,color);
      for(const end of [-1,1])box(u,y+.058,z+end*.354,.166,.096,.088,steel);
    }
    const pin=y+.098+(up?.05:0),back=z-.27;
    box(x,y+.047,back,.68,.095,.20,navy);
    box(x,pin,back,.55,.078,.13,held?steel:brass);
    if(up)light(x,pin-.05,back+.082,.47,.025,.04,ivory);
    for(let n=0;n<=i;n++)light(x+(n-i*.5)*.097,pin+.044,back,.053,.014,.102,held?mint:ivory);
    if(held){
      rod(x-.22,y+.06,z+.20,x-.07,y+.06,z+.325,.057,mint,'lit');
      rod(x-.07,y+.06,z+.325,x+.22,y+.06,z+.065,.057,mint,'lit');
    }else if(active){
      for(let n=-2;n<=2;n++)light(x+n*.103,y+.062,z+.21,.047,.038,up?.082:[.09,.18,.31,.18,.09][n+2],amber);
    }
  });
  // 접힌 칸은 낮게, 고정한 칸은 높게 걸린다. A에서 펼치면 네 사람 표지가 나란해진다.
  const [x,z]=map.marks.A,y=at(x,z),back=z-.334;
  for(const side of [-1,1])box(x+side*.42,y+.32,back,.065,.64,.10,steel);
  box(x,y+.27,back,.98,.078,.24,navy);
  for(let i=0;i<4;i++){
    const u=x+(i-1.5)*.232,v=y+(q.done?.63:i<q.fixed?.51:.35),c=i<q.fixed?ivory:steel;
    box(u,v,back,.226,.403,.12,navy);
    light(u,v+.175,back,.196,.025,.157,i<q.fixed?mint:brass);
    for(const side of [-1,1]){
      const f=back+side*.068;
      b.tube(u,v+.091,f,.076,.024,.076,c,0,0,Math.PI/2,'lit');
      light(u,v-.006,f,.104,.098,.02,c);
      for(const k of [-1,1])light(u+k*.033,v-.091,f,.04,.095,.02,c);
    }
  }
}

export const floorPulse={key:'13-4',focus:'A',label:'숫자판',extra:6,start,view,act,hide,draw};
