// 1-5. 수레는 동쪽의 고정 발판에 붙잡아 둔다. 겨울이 걷는 점검로와 짐을
// 매단 시소는 독립적이다. 축 양쪽의 고정 구멍에 짐을 걸고 가운데 핀을 내린다.
const west=3,east=7,rail=7;
const lane=(x,z)=>Math.abs(z-rail)<.5&&x>.5&&x<11.5;
const handle=q=>q.stage===2||q.stage===4;
function start(map,s,history,trail){
  return {stage:0,side:'',left:west,right:east,strap:trail?.strap??null,rejoined:!!trail?.rejoined};
}
function load(q,s){
  const hand=handle(q)&&lane(s.x,s.z);
  const left=hand&&q.side==='left'?Math.min(s.x,5):q.left;
  const right=hand&&q.side==='right'?Math.max(s.x,7):q.right;
  const a=3*(6-left),b=5*(right-6),tilt=Math.max(-.042,Math.min(.042,(a-b)*.009));
  return {left,right,a,b,tilt,top:x=>.46+tilt*(x-6)};
}
function view(q,map,s){
  const {a,b,left,right}=load(q,s);
  const near=lane(s.x,s.z);
  const chooseLeft=q.stage===1?near&&s.x===west:q.stage===3?q.side==='right':q.side==='left';
  const side=chooseLeft?'left':'right',mass=chooseLeft?'노란 짐 3kg':'파란 짐 5kg';
  const code=a===b?'수평':a>b?'서쪽 ↓':'동쪽 ↓';
  const meter='서 3×'+(6-left)+'='+a+'　'+code+'　동 5×'+(right-6)+'='+b;
  const actors=[{id:13,x:1.06,z:6.04,angle:1.41},{id:1,x:7.11,z:5.92,angle:.05},{id:22,x:10.95,z:6.38,angle:0,work:'team',target:[10.95,.91,6.715]}];
  const make=(x,title,marker,prompt,hint,balance=false)=>({point:[x,rail],title,marker,prompt,hint,meter,actors,balance});
  if(!q.stage)return make(11,'도윤과 수레 붙잡기','수레 뒷줄','뒷줄 잡기',s.x===11&&s.z===9?'도윤 “거긴 아래쪽이야. 나 있는 북쪽 턱으로 두 칸만 더 와!”':q.strap===true?
    '도윤 “5호차에서 끈 묶던 거 기억나? 나 혼자선 당겨지질 않아!”':q.strap===false?
    '도윤 “이번엔 바퀴 밑에 넣을 가방도 없잖아! 뒤에서 같이 잡아 줘!”':
    '도윤 “수레가 민서 쪽으로 굴러가! 이 줄 같이 당겨 줘!”');
  if(q.stage===1||q.stage===3)return make(q[side],q.stage===1?'먼저 옮길 짐 고르기':'반대쪽 짐 잡기',mass,'손잡이 잡기',
    q.stage===1?'도윤 “수레는 내가 잡을게. 노란 짐이랑 파란 짐, 어느 쪽부터 옮길래?”':
    '민서 “이번엔 반대편! 무게랑 가운데서 몇 칸 떨어졌는지만 봐.”');
  if(handle(q)){
    const dest=chooseLeft?1:9,here=near&&s.x===dest;
    const dist=Math.abs(dest-6),dir=chooseLeft?'서':'동';
    const target='고리가 걸리는 홈까지 옮겨 줘.';
    const away=chooseLeft?s.x<6:s.x>6;
    const hint=!near?'손잡이가 빠져서 제자리로 돌아갔어. 판 옆 점검로로 돌아오자.':
      here?q.stage===2?'딸깍! 홈에 닿았어. 짐을 걸어 두자.':'민서 “수평이야! 거기서 손잡이 내려!”':
      !away?'축을 넘을 수 없어. '+dir+'쪽으로 돌아가.':q.stage===2?
      '가운데서 '+dir+'쪽으로 '+dist+'칸째에 흰 홈이 있어. '+target:
      '민서 “'+(a>b?'서쪽':'동쪽')+'이 낮아! '+(chooseLeft===(a>b)?'네 짐을 가운데 쪽으로 당겨 봐.':'네 짐을 가운데서 더 멀리 밀어 봐.')+'”';
    return make(dest,mass+' 밀기',dir+'쪽 고정 홈','고리에 걸기',hint,near);
  }
  return make(6,'건널판 가운데 핀 잠그기','축 고정핀','핀 내리기',
    q.rejoined?'민서 “이번엔 내가 기다릴게. 도윤이 손 놓을 때까지.”':'민서 “도윤아, 아직 놓지 마. 겨울이가 가운데 핀 내릴 때까지!”');
}
function act(q,map,s){
  const task=view(q,map,s);
  if(s.x!==task.point[0]||s.z!==rail||q.stage>=6)return {done:false,msg:task.hint};
  if(q.stage===1||q.stage===3)q.side=s.x<6?'left':'right';
  if(handle(q))q[q.side]=s.x;
  const msg=[
    '수레를 평평한 턱까지 끌어냈다. 도윤이 줄을 기둥에 한 바퀴 감는다.',
    '짐이 레일을 따라 움직인다. 축에서 멀어질수록 그쪽이 더 처진다.',
    '고리가 잠겼다. 아직 한쪽이 처져 있다.',
    '양쪽 무게는 다르다. 축에서 떨어진 거리로 맞춰 보자.',
    '판이 평평해졌다. 가운데 구멍 두 개가 겹쳤다. 이제 핀만 내리면 돼.',
    '철컥. 민서가 먼저 건너 난간을 두 번 친다. 도윤이 그제야 줄을 놓는다.'
  ][q.stage++];
  q.done=q.stage===6;
  return {msg,done:q.done};
}
function grip(q,map,s){
  if(!lane(s.x,s.z)||!handle(q))return;
  const l=load(q,s),x=l[q.side];
  if(x===s.x)return {hero:[x,l.top(x)+.354,6.73]};
}
function draw(b,at,map,s,q){
  const {box,light,rod,tube}=b;
  const {left,right,top,tilt,a,b:e}=load(q,s),rot=Math.atan(tilt);
  const steel=0x263e4d,cream=0xffebbb,gold=0xfaae33,blue=0x338cd9,mint=0x67ffd0;
  // 기존 지형 위의 고정 점검로. 밟을 때 물길의 이동 비용이 드는 서쪽 그물판은 열린 틈으로 표시.
  for(let x=1;x<=11;x++){
    const mesh=s.tiles[7][x]==='=';
    box(x,.009,7.118,.998,.28,.762,steel);
    for(let i=-1;i<=1;i++)box(x,.174,7.118+i*.248,.965,.052,mesh?.165:.23,mesh?0x699dad:x%2?0xc09160:0xd5a770);
    box(x,.21,7.46,.96,.027,.057,x%2?cream:steel);
    const y=top(x);
    box(x,y-.043,6.604,.99,.086,.384,x===6?steel:x%2?0x718d98:0x91a6a9,rot);
    for(const z of [6.447,6.753])box(x,y+.017,z,.994,.035,.045,steel,rot);
    const lit=x===1||x===9;
    if(x!==6){
      for(let j=0;j<Math.abs(x-6);j++)light(x+(j-(Math.abs(x-6)-1)/2)*.087,y+.012,6.614,.043,.025,.132,cream,rot);
      if(lit)for(const dir of [-1,1])light(x+dir*.329,y+.039,6.59,.046,.05,.4,0xffffff,rot);
    }
  }
  if(map.skid){
    // 3kg 쪽 끝의 고무 조각. 가장 기울었을 때도 바닥을 뚫지 않고 휘어져 닿는다.
    const base=top(1)-.086,tip=Math.max(.152,base-.043);
    box(1,.132,6.598,.65,.041,.263,steel);
    box(1,base,6.615,.42,.028,.229,0xb06032);
    for(const x of [.93,1.07]){
      rod(x,base,6.66,x,tip,6.717,.034,0x9b422a);
      light(x,.158,6.60,.044,.008,.25,0xe9744f);
      light(x,.206,6.976,.037,.008,.405,0xe9744f);
    }
    // 핀을 내리기 전에는 같은 파도의 일부만 보인다.
    if(q.stage<6&&s.skid)for(let i=5;i<13;i++){
      const point=k=>[5.17-k*.035,.217,7.14+.119*Math.sin(k*.48)];
      rod(...point(i),...point(i+1),.019,0x7de4ff,'lit');
    }
  }
  box(6,.196,6.622,.72,.4,.54,steel);
  for(const [x,colour,n] of [[left,gold,3],[right,blue,5]]){
    const y=top(x);
    box(x,y+.155,6.594,.565,.308,.33,colour,rot);
    for(const d of [-1,1])box(x+d*.219,y+.154,6.594,.044,.322,.354,steel,rot);
    rod(x-.16,y+.354,6.732,x+.16,y+.354,6.732,.026,steel);
    for(let i=0;i<n;i++)light(x+(i-(n-1)/2)*.076,y+.161,6.766,.039,.126,.012,cream);
  }
  tube(6,.514,6.605,.15,q.stage===6?.13:.39,.15,steel);
  light(6,q.stage===6?.572:.712,6.605,.36,.061,.128,a===e?mint:0xff6434);
  // 동쪽 난간의 줄은 짐을 매단 축과 따로 고정된다.
  if(q.stage===6){
    // 은결의 파도 표식에서 실제로 걸어나갈 수 있는 북쪽 출구까지.
    for(let i=0;i<22;i++){
      const point=k=>[5.17-k*.035,.217,7.14+.119*Math.sin(k*.48)];
      rod(...point(i),...point(i+1),.017,0xb3fcff);
    }
    light(4,.222,7,.055,.014,.55,cream);
    for(const dir of [-1,1])rod(4,.222,6.73,4+dir*.16,.222,6.962,.028,cream);
    return;
  }
  const x=q.stage?10.10:9.70;
  box(10,.045,6,1.48,.13,.926,steel);
  for(const k of [-1,1]){
    for(const z of [6.11,6.465])b.part('hoop',x+.267*k,.221,z,.225,.225,.225,steel,0,0,0,'solid');
    box(x+.32*k,.507,6.292,.053,.46,.457,steel);
  }
  box(x,.337,6.292,.766,.067,.5,steel);
  box(x,.511,6.292,.595,.275,.4,0x9c5840);
  box(x,.511,6.292,.082,.301,.42,cream);
  box(10.96,.539,6.732,.074,.779,.074,steel);
  rod(x+.3,.702,6.46,10.958,.91,6.732,.025,gold);
  if(q.stage)for(let i=0;i<3;i++)tube(10.96,.884-i*.042,6.732,.128,.038,.128,gold);
}
function frame(first,map,s,ratio){
  if(!s.floor||s.dir!==0||!lane(s.x,s.z))return;
  const x=s.x;
  if(!s.floor.q.stage&&x===11){
    first.position.set(11.27,1.66,ratio<.8?9.22:8.12);
    first.lookAt(10.32,.64,6.51);return;
  }
  first.position.set(x,1.42,7.78+(ratio<.76?.49:0));
  first.lookAt(x,.537,6.61);
}
export const floorYoke={key:'1-5',focus:'A',label:'짐수레 건널판',extra:22,start,view,act,grip,draw,frame,hide:(x,z)=>lane(x,z)||x===10&&z===6,height:(x,z)=>lane(x,z)?.20:undefined};
