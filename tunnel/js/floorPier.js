// 7-3. 겨울과 물 한 칸의 무게를 같게 본다. 리안은 받침 중앙에 있다.
// 부잔교 중심에서 잰 두 방향의 돌림힘이 모두 0일 때만 물막이가 맞물린다.
const onDeck=(x,z,map)=>Math.abs(x-map.marks.F[0])<=1&&Math.abs(z-map.marks.F[1])<=1;
function start(map,s){
  const done=!!s.visited?.includes('F');
  return {stage:done?4:0,side:s.cut?1:-1,done};
}
const leaks=q=>[[q.side,1],[-q.side,0]];
const sealed=q=>Math.max(0,Math.min(2,q.stage-1));
function balance(q,map,s){
  const [x,z]=map.marks.F;
  let dx=0,dz=0;
  for(const [a,b] of leaks(q).slice(sealed(q))){dx+=a;dz+=b;}
  const entry=q.stage===0||q.stage===4;
  const point=entry?[x,z]:[x-dx,z-dz];
  const aboard=onDeck(s.x,s.z,map);
  if(aboard&&!entry){dx+=s.x-x;dz+=s.z-z;}
  return {point,dx,dz,aboard,ready:s.x===point[0]&&s.z===point[1]};
}
function slope(dx,dz){
  const low=[dx?(dx<0?'서':'동')+Math.abs(dx):'',dz?(dz<0?'북':'남')+Math.abs(dz):''].filter(Boolean).join(' · ');
  return low?'기울기 '+low+' ↓':'수평';
}
function view(q,map,s){
  const {point,dx,dz,aboard,ready}=balance(q,map,s);
  const meter=slope(dx,dz)+'　얼음 '+sealed(q)+'/2';
  if(!q.stage)return {point,meter,title:'리안과 작업 발판에 오르기',prompt:'함께 오르기',
    hint:'리안 “발판이 자꾸 흔들려서 틈을 못 막겠어. 가운데로 와 줘!”'};
  if(q.done)return {point,meter,title:'발판 고정 완료',prompt:'고정 완료',hint:'이제 발판을 건너 수조 조작대까지 갈 수 있다.'};
  if(q.stage===3)return {point,meter,title:'가운데서 발판 고정하기',prompt:'고정핀 끼우기',
    hint:ready?'리안 “딱 맞았다. 내가 잡을게. 핀을 끼워 줘!”':'두 틈을 다 막았다. 한가운데로 돌아가자.'};
  const hint=!aboard?'줄무늬 안으로 들어와야 발판이 움직여.':
    ready?'리안 “수평이야! 지금 틈을 얼릴게.”':
    q.stage===1?'리안 “빨간 불 쪽이 낮아. 반대쪽으로 한 칸씩 가 봐.”':
    '민서 “한 통을 비웠더니 또 기울어. 빨간 불을 하나씩 꺼 줘!”';
  return {point,meter,hint,title:q.stage===1?'몸무게로 발판 수평 맞추기':'남은 물과 균형 잡기',prompt:'리안과 얼리기'};
}
function act(q,map,s){
  if(q.stage>=4)return {msg:'발판이 고정됐다.',done:false};
  if(s.lost||s.done||s.focus!=='F')return {msg:'지금은 발판을 움직일 수 없어.',done:false};
  const {ready,aboard}=balance(q,map,s);
  if(!ready)return {msg:!q.stage||q.stage===3?'발판 가운데로 가자.':aboard?'아직 기울었어. 낮은 쪽 반대로 한 칸 움직여 봐.':'줄무늬 안으로 돌아오자.',done:false};
  const msg=[
    '리안 “네가 올라가면 그쪽이 내려가. 빨간 불이 다 꺼지면 알려 줘!”',
    '민서 “얼린 쪽 물 뺐어! 이제 다른 쪽이 무거워.”',
    '두 번째 틈도 얼었다. 가운데로 돌아가 핀을 끼우자.',
    '고정핀이 걸렸다. 건너편 수조 조작대로 가는 길이 열렸다.'
  ][q.stage];
  q.stage++;
  q.done=q.stage===4;
  return {msg,done:q.done};
}

// 도크의 같은 평면을 발밑과 판자에 쓴다. 기울기가 클수록 낮은 모서리가 물에 가까워진다.
const deckY=(x,z,dx,dz)=>.31-.038*(x*dx+z*dz);
function height(x,z,map,s,q){
  if(!onDeck(x,z,map))return;
  q??=start(map,s);
  const {dx,dz}=balance(q,map,s);
  return deckY(x-map.marks.F[0],z-map.marks.F[1],dx,dz);
}
function draw(b,at,map,s,q){
  q??=start(map,s);
  const [cx,cz]=map.marks.F,{dx,dz,ready}=balance(q,map,s);
  const y=(x,z)=>deckY(x,z,dx,dz);
  const rz=-Math.atan(.038*dx),rx=Math.atan(.038*dz);
  const plank=(x,z,dy,w,h,l,c,lit=false)=>
    (lit?b.light:b.box)(cx+x,y(x,z)+dy,cz+z,w,h,l,c,rz,0,rx);
  const hull=0x1a394a,brass=0xffb33d,ice=0x8df4ff;
  plank(0,0,-.114,2.96,.19,2.96,hull);
  // 아홉 칸 발판에 판자, 부력통, 줄무늬 경계, 낮은 변의 경고등을 얹는다.
  for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
    for(let j=-1;j<=1;j++)plank(x,z+j*.314,-.014,.951,.028,.299,(x+z+j)%2?0xb77548:0xce9360);
  }
  for(const side of [-1,1]){
    plank(side*1.29,0,-.216,.36,.31,2.72,0xe97636);
    for(const across of [true,false]){
      const strip=(a,w,t,c,lit)=>plank(across?a:side*1.437,across?side*1.437:a,t,across?w:.099,.026,across?.099:w,c,lit);
      strip(0,2.939,.008,hull);
      for(let i=-4;i<=4;i++)strip(i*.31,.165,.025,brass);
      const low=side*(across?dz:dx)>0;
      strip(0,.64,.042,low?0xff532f:dx||dz?0x5a6f74:0x65ffbf,true);
      // 낮은 변의 점등 수로 기운 정도를 읽을 수 있다.
      const levels=low?Math.abs(across?dz:dx):0;
      for(let n=0;n<levels;n++)strip((n-(levels-1)/2)*.21,.108,.066,0xffefca,true);
    }
  }
  // 물통의 열린 입구는 푸른 물살이 솟는다. 봉합 뒤에는 흰 얼음 결정이 남는다.
  leaks(q).forEach(([x,z],i)=>{
    const X=cx+x*1.12,Z=cz+z*1.12,Y=y(x*1.12,z*1.12);
    const closed=i<sealed(q);
    b.tube(X,Y+.042,Z,.546,.09,.546,hull);
    b.tube(X,Y+.091,Z,.448,.048,.448,closed?ice:0x137bb1);
    b.part('hoop',X,Y+.115,Z,.5,.5,.5,closed?0xdaffff:brass,0,0,-Math.PI/2,'lit');
    if(closed){
      for(let j=0;j<3;j++)b.light(X,Y+.123,Z,.398,.012,.043,0xf3ffff,0,j*Math.PI/3);
    }else{
      for(const k of [-1,0,1]){
        const top=Y+(k?.252:.378);
        b.rod(X,Y+.11,Z,X+.11*k,top,Z+.051*k,.047,0x52cfff,'lit');
        b.rock(X+.13*k,top+.059,Z+.071*k,.072,.077,.072,0xceffff);
      }
    }
  });
  b.part('hoop',cx,y(0,0)+.022,cz,.8,.8,.8,ready||q.stage===4?0x74ffd1:brass,0,0,-Math.PI/2,'lit');
}

export const floorPier={
  key:'7-3',focus:'F',label:'부잔교',extra:14,
  start,view,act,hide:onDeck,draw,height
};
