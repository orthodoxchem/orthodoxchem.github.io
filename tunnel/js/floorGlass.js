// 9-5. 유리문 뒷면에 붙은 표지에서 오는 빛은 유리를 통과한다.
// 바닥 화살표에서 반사된 빛은 관측자가 옆으로 걸을 때 유리의 다른 곳을 지난다.
const lane=(x,z,m)=>z===m.marks.A[1]&&Math.abs(x-m.marks.A[0])<=2;
const start=(map,s)=>s.visited?.includes('A')?{stage:4,done:true}:{stage:0,done:false};
function look(q,map,s){
  const [x,z]=map.marks.A,inside=lane(s.x,s.z,map);
  const dx=inside&&q.stage&&q.stage<3?s.x-x:0;
  // 바닥등과 눈의 유리까지 거리가 동일하므로 반사점은 둘의 중점 바로 위다.
  // 반대편에서도 비교해 볼 수 있지만 서리점이 가리키는 방향은 변하지 않는다.
  const goal=q.stage===1?(Math.sign(dx)||1):q.stage===2?(dx===2&&!q.miss?2:-2):0;
  return {inside,dx,shift:dx*.5,point:[x+goal,z],ready:s.x===x+goal&&s.z===z};
}
function view(q,map,s){
  const {point,inside,dx,ready}=look(q,map,s);
  const meter=q.stage===0?'유리문 · 겹친 화살표':q.stage>=3?'안내등 켜짐':
    !inside?'표지판 밖':q.miss?'서리점에 한 화살표만 남았다':!dx?'서리점에 두 화살표가 겹친다':
      '← 제자리　→ '+(dx<0?'서':'동')+'쪽 '+(Math.abs(dx)===1?'반 칸':'한 칸');
  if(!q.stage)return {point,meter,title:'리안과 유리 위에 기준점 찍기',prompt:'서리점 찍기',
    hint:'리안 “두 화살표가 겹친 곳에 점을 찍을게. 넌 유리 앞에 서 줘.”'};
  if(q.done)return {point,meter,title:'실제 표지 확인',prompt:'기록 완료',hint:'왼쪽 기둥 뒤에 쪽지판이 있다.'};
  if(q.stage===3)return {point,meter,title:'유리문 가운데에서 표지 읽기',prompt:'밝아진 표지 읽기',
    hint:'리안 “이제 하나만 보인다. 가운데서 유리 너머 글자를 읽어 봐.”'};
  let hint;
  if(!inside)hint='유리문 앞 줄무늬로 돌아오자.';
  else if(q.stage===1)hint=ready?'리안 “서리점에서 떨어진 화살표가 있어. 어디로 갔는지 봐.”':
    dx?'유리 가운데 바로 옆에서 서리점과 화살표를 비교하자.':'리안 “유리를 따라 옆으로 걸어 봐. 두 화살표가 같이 움직여?”';
  else if(q.miss)hint=ready?'리안 “여기 스위치도 눌러 볼래?”':'바닥등이 유리에 비쳤어. 서리점에 붙어 있던 화살표 방향으로 가자.';
  else hint=ready?'리안 “기둥에 스위치가 있어. 안내등이 켜지는지 봐.”':
    '서리점에 남은 화살표는 유리에 붙은 표지야. 그쪽 끝 기둥으로 가자.';
  return {point,meter,balance:inside,title:q.stage===1?'서리점과 화살표 비교하기':'실제 표지가 가리키는 기둥 찾기',
    prompt:q.stage===1?'위치 비교하기':'기둥 스위치 누르기',hint};
}
function act(q,map,s){
  if(q.done||s.done||s.lost||s.focus!=='A')return {done:false,msg:'지금은 유리를 살필 수 없어.'};
  const {ready,dx}=look(q,map,s);
  if(!ready)return {done:false,msg:view(q,map,s).hint};
  if(!q.stage){
    q.stage=1;return {done:false,msg:'리안이 유리에 서리점을 찍었다. 옆에서 보면 어떨까?'};
  }
  if(q.stage===1){
    q.stage=2;return {done:false,msg:'한 칸 걸었는데 한쪽 화살표만 반 칸 움직였다. 서리점에 남은 쪽을 따라가자.'};
  }
  if(q.stage===2){
    if(dx>0){
      q.miss=true;
      return {done:false,msg:'바닥등을 끄자 움직이던 화살표도 사라졌다. 반사된 빛이었어!'};
    }
    q.stage=3;
    return {done:false,msg:q.miss?'리안 “이쪽이야! 유리 뒤에 불이 켜졌어.”':'표지 뒤에 불이 켜졌다. 리안이 바닥등을 가리자 비친 화살표가 사라졌다.'};
  }
  q.stage=4;q.done=true;
  const memory='3번 출구. 유리 뒤의 표지는 그대로였고, 바닥등이 비친 자리는 옆으로 걸으면 따라 움직였다.';
  return {done:true,msg:'유리를 통과한 안내등 빛만 남았다. 왼쪽 기둥이 병원 연결동을 가리켰다. 기둥 뒤에 승객용 쪽지판이 보인다.',
    evidence:{fact:'glassMark',text:memory,memory}};
}
function draw(b,at,map,s,q){
  q??=start(map,s);
  const [X,Z]=map.marks.A,{dx,shift}=look(q,map,s);
  const z=Z-.465,navy=0x142d47,blue=0x3c6d8c,mint=0x58ffbd,gold=0xffc459;
  const over=q.stage>=3;
  const glass=(x,y,w,h,c)=>b.part('box',x,y,z,w,h,.026,c,0,0,0,'glass');
  const edge=(x,y,w,h,d,c)=>b.box(x,y,z,w,h,d,c);
  for(const d of [-1,1]){
    const x=X+d*2;
    edge(x,.635,.21,1.32,.232,navy);
    edge(x,1.245,.281,.13,.269,blue);
    edge(x,.18,.295,.26,.29,blue);
    b.box(x,.715,z+.127,.187,.239,.084,0x728da0);
    b.light(x,.714,z+.175,.119,.138,.025,
      d<0&&over?mint:d>0&&q.miss?0xff6042:q.stage===2?gold:0x95c9d1);
    b.light(x,1.248,z+.151,.222,.038,.02,d<0&&over?mint:0xb3ecfa);
  }
  edge(X,.171,3.98,.161,.124,navy);
  edge(X,1.201,3.93,.082,.126,blue);
  glass(X,.716,3.808,.934,0x70cbf7);
  for(let i=-4;i<=4;i++){
    b.light(X+i*.4,.282,z+.032,.024,i%2?.056:.097,.022,0x92dddd);
  }
  for(let i=-2;i<=2;i++){
    const y=at(X+i,Z)+.028;
    b.box(X+i,y,Z+.325,.926,.032,.096,navy);
    b.light(X+i,y+.025,Z+.325,.64,.022,.04,over&&i===-2?mint:!q.miss&&dx===i?gold:0x8ab8d7);
  }
  // 고정 표지는 유리 바로 뒤, 반사상은 유리 앞에서 본 광선과 만나는 위치에 그린다.
  function arrow(x,y,z,d,color){
    b.light(x,y,z,.458,.071,.046,color);
    for(const k of [-1,1])b.light(x+d*.15,y+k*.089,z,.253,.072,.047,color,k*-d*.812);
  }
  b.box(X,.731,z-.067,1.02,.445,.055,over?0x167961:0x25394d);
  arrow(X,.731,z-.029,-1,over?0xc6ffe3:0xffe2ab);
  if(q.stage){
    // 두 화살표가 겹치는 곳의 위아래에 서리를 찍어 중심을 가리지 않는다.
    for(const d of [-1,1]){
      const y=.731+d*.266;
      for(let j=0;j<3;j++)b.light(X,y,z+.062,.194,.028,.033,0xbafaff,j*Math.PI/3);
      b.rock(X,y,z+.068,.073,.073,.049,0xecffff);
    }
  }
  const source=.228,eye=1.234,hit=(source+eye)/2;
  b.box(X,source-.037,Z,.573,.054,.227,navy);
  if(!over&&!q.miss){
    b.light(X,source,Z,.483,.035,.104,gold);
    arrow(X+shift,hit,z+.031,1,gold);
    if(dx){
      const ray=(x,y)=>b.rod(x,y,Z,X+shift,hit,z,.029,gold,'lit');
      ray(X,source);ray(X+dx,eye);
      b.rock(X+shift,hit,z+.06,.088,.088,.068,0xffecae);
    }
  }else{
    b.box(X,source+.017,Z,.58,.035,.244,0x3d5867);
    b.light(X-1.22,.192,z+.068,1.357,.052,.024,mint);
  }
}
export const floorGlass={key:'9-5',focus:'A',label:'유리문',extra:19,start,view,act,hide:lane,draw};
