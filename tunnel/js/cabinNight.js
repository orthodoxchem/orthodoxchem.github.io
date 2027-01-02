// 동백 2호 화물칸. 좌우 완충기는 같은 강성이다. 고양이가 한쪽 끝에 오면
// 그쪽만 두 칸, 가운데면 양쪽이 한 칸씩 늘어난다. 높이 표시는 실제 바닥이다.
const title='두 줄에 걸린 밤';
const offer='7일 밤 · 화물칸의 쇳소리 확인하기';
const start=run=>({
  v:1,stage:0,x:6,L:6,R:6,sel:'',reply:'',done:false,
  strap:run?.escape?.strap??null,
  line:'대피실 모니터에 열린 이동장이 보인다. 민서 “아기 고양이가 쇠상자를 긁고 있어!” 도윤 “여기서 바구니를 보낼 수 있어.”'
});
const height=q=>{
  const n=q.stage;
  const a=n===1||n===2?2:n===3?1:0,b=n===3?1:n===4||n===5?2:0;
  // 마지막에 걸어 둔 다리가 바닥을 잡아 준다. 빈 바구니의 오른줄을 풀어서 장력을 뺀다.
  return {l:q.L-a,r:n===6?6:q.R-b,a,b};
};
const side=k=>k==='L'?'왼줄':'오른줄';
const status=q=>{
  const {l,r}=height(q),n=q.stage;
  if(n===7)return '새끼가 어미 곁에 도착했다.';
  if(n===6)return '빈 바구니가 선반을 당긴다. 오른줄의 힘 빼기';
  if(n===5)return '어미가 다가온다. 누가 제동을 맡을까?';
  if(l!==r)return q.sel?side(q.sel)+' 길이를 조절해 수평 맞추기':'기운 바닥을 바로잡을 줄 고르기';
  if(n===1)return '새끼가 올라탔다. 상자 쪽 다리 걷기';
  if(n===4)return l===6?'어미 쪽에 다리 걸기':'마른 선반과 바닥 높이 맞추기';
  if(n===3)return '낮은 들보 밑으로 바구니 보내기';
  if(n===2)return '물 위에 뜬 짐을 넘어 가운데로 가기';
  if(!q.x)return l===2?'상자 쪽에 다리 걸기':'상자와 바닥 높이 맞추기';
  return '빈 바구니를 새끼 쪽으로 보내기';
};
function clue(q){
  const {l,r}=height(q);
  if(q.stage===6)return '새끼가 내렸는데도 오른쪽 완충기가 길게 늘어나 있어. 그 줄을 두 칸 풀어 주자.';
  if(q.stage===5)return '브레이크를 먼저 걸면 새끼가 건너갈 때 바닥이 들리지 않는다. 누가 맡아도 괜찮아.';
  if(l!==r){
    if(q.stage===3)return '짧아진 왼쪽 완충기를 봐. 왼줄을 두 칸 풀어 수평을 맞추고, 여전히 4보다 높으면 함께 내리자.';
    return (l<r?'왼':'오른')+'쪽이 낮아. 그 줄만 골라 두 칸 당기자.';
  }
  if(q.stage===1)return '이제 상자에 걸친 다리를 걷어야 올릴 수 있어.';
  if(q.stage===4)return l===6?'선반과 높이가 같아졌어. 이제 다리를 걸자.':'두 줄을 함께 당겨서 어미가 서 있는 높이 6에 맞추고 다리를 걸자.';
  if(q.stage===3)return '들보 아래로는 바닥 높이가 4 이하여야 지나갈 수 있다. 4보다 높으면 함께 내리자.';
  if(q.stage===2)return '물 위에 뜬 짐을 넘으려면 바구니 바닥이 높이 4 이상이어야 해.';
  if(!q.x)return l===2?'상자와 높이가 같아졌어. 이제 다리를 걸자.':'상자 위가 높이 2야. 두 줄을 내려 맞춘 뒤 짧은 다리를 걸자.';
  return '빈 바구니는 한 번에 건너가. 들보 밑은 4 이하, 짐 위는 4 이상이니 높이 4에서 왼쪽으로 보내자.';
}
function commands(q){
  const {l,r}=height(q),n=q.stage;
  if(q.done)return Array(6).fill(null);
  if(n===6)return ['오른줄 당김',null,'오른줄 풀기',null,null,null];
  if(n===5)return [null,null,null,null,'도윤과 제동','민서와 제동'];
  if(l!==r)return [q.sel?'두 칸 당기기':null,null,q.sel?'두 칸 풀기':null,null,
    q.sel==='L'?null:'왼줄만 잡기',q.sel==='R'?null:'오른줄만 잡기'];
  if(n===1)return [null,null,null,null,'다리 걷기',null];
  const dock=!n&&q.x===0&&l===2||n===4&&l===6;
  return [l<6?'함께 올리기':null,q.x<6?'오른쪽으로':null,l>2?'함께 내리기':null,
    !n&&q.x?'왼쪽으로':null,dock?'다리 걸기':null,null];
}
function finish(q){
  q.done=true;q.stage=7;q.R=6;
  const answer=q.reply==='hand';
  const memory=answer?'내가 도윤의 손등을 두드렸다. 도윤이 내 손을 한 번 꼭 쥐고 나서 제동을 걸었다.':
    '민서가 오른손으로 제동을 걸었다. 도윤은 손바닥을 펴서 민서의 떨리는 손을 밑에서 받쳤다.';
  const morning=answer?'도윤이 내 손등에 손가락을 얹었다. “어젯밤처럼, 내가 멈추면 한 번 불러 줘.”':
    '민서 “어제 내 손 받쳐 줬잖아. 오늘은 내가 잡아 줄게.” 도윤이 손을 내밀었다.';
  q.line='새끼가 어미의 턱 밑에 코를 묻었다. 양철 긁는 소리가 멎었다.';
  return {done:true,result:{fact:answer?'cabinHand':'cabinBrake',memory:memory+' '+q.line,morning}};
}
function act(q,i){
  const note=line=>{q.line=line;return {done:false}};
  if(q.done||!Number.isInteger(i)||!commands(q)[i])return {done:false};
  delete q.slide;
  const n=q.stage,{l,r}=height(q);
  if(n===6){
    if(i===0)return note('딱. 오른줄이 더 팽팽해진다. 리안 “이제 바구니가 가벼워졌잖아. 당겼던 줄을 풀어 주자.”');
    return finish(q);
  }
  if(n===5){
    q.reply=i===4?'hand':'brake';q.stage=6;
    return note((i===4?'손등을 두드리자 도윤이 내 손을 꼭 쥐고 제동을 걸었다.':'민서가 제동을 걸었다. 도윤이 민서의 손을 밑에서 받쳤다.')+
      ' 새끼가 건넜다. 늘어난 오른쪽 완충기가 빈 바닥을 당긴다.');
  }
  if(l!==r){
    if(i===4||i===5){
      q.sel=i===4?'L':'R';
      return note(side(q.sel)+'을 따로 잡았다. '+(l<r?'왼쪽':'오른쪽')+' 바닥이 두 칸 처졌다. 반대쪽 줄은 제동 장치가 잡는다.');
    }
    const low=q.sel==='L'?l<r:r<l;
    if(low!==(i===0))return note('기울기가 더 커지기 전에 멎었다. 낮은 쪽은 당기고 높은 쪽은 풀어야 해.');
    const h=low?Math.max(l,r):Math.min(l,r);
    if(h<2)return note('양쪽 다 내리면 물에 너무 가까워. 처진 쪽을 올리자.');
    q[q.sel]+=i===0?2:-2;q.sel='';
    if(n===1)return note('다리가 수평이 됐다. 민서 “도윤아, 다리 걷을게. 두 줄 잡고 있어.”');
    if(n===3)return note(h>4?'두 줄을 다시 묶었다. 바구니 위가 들보보다 높다.':'도윤 “이제 수평이야. 그대로 들보 밑으로 갈 수 있겠어.”');
    return note('리안 “어미가 다가왔어. 저기 선반 높이까지만 올리자.”');
  }
  if(i===4){
    if(n===0){
      q.stage=1;
      return note('새끼가 다리를 건너자 왼쪽 완충기만 길어졌다. 도윤 “또 놓치면 어떡해?” 민서 “오른줄은 내가 맡을게.”');
    }
    if(n===1){
      q.stage=2;
      return note('다리를 접었다. 짐이 실리면 바구니는 중간 지지대에서 한 번 멈춘다. 물 위에 뜬 짐이 앞을 막고 있다.');
    }
    q.stage=5;
    const cart=q.strap===true?'그날 가방끈 잡던 손이 또 굳어.':q.strap===false?'앞바퀴 밑에 있던 민서 손이 자꾸 보여.':'잡겠다고 해 놓고… 손이 안 펴져.';
    return note('다리를 선반에 걸었다. 도윤 “'+cart+'” 민서 “제동을 먼저 걸자. 그래야 애가 내려도 안 들려.”');
  }
  if(i===0||i===2){
    const next=i===0?(n===4?6:l+2-l%2):l-2+l%2;
    q.L+=next-l;q.R+=next-r;
    return note(next===6&&n===4?'어미가 코를 내밀었다. 두 바닥 사이에 좁은 틈이 남았다.':
      !n&&!q.x&&next===2?'상자와 바닥이 나란하다. 어미 소리에 새끼가 고개를 들었다.':
      '바닥 높이 '+next+'. '+(next<4?'들보 아래로 갈 수 있지만 물 위에 뜬 짐에는 닿는다.':
        next>4?'짐 위로 갈 수 있지만 낮은 들보에 닿는다.':'짐 위와 들보 아래로 모두 지나갈 수 있다.'));
  }
  const right=i===1;
  // 비어 있을 때도 지지대 양쪽의 통과 높이를 각각 확인한다.
  const block=side=>side===0&&l<4?'짐에 걸린다. 바닥을 높이 4 이상으로 올리자.':
    side===6&&l>4?'들보에 닿는다. 바닥을 높이 4 이하로 내리자.':'';
  if(block(q.x))return note(block(q.x));
  const end=right?6:0;
  const glide=x=>{
    q.slide={x:q.x,L:q.L,R:q.R,stage:n};
    q.x=x;
  };
  if(!n){
    if(block(end)){if(q.x!==3)glide(3);return note('가운데에서 멎었다. '+block(end));}
    glide(end);
    return note(right?'어미가 빈 바구니 안을 살핀다. 새끼는 건너편 상자 위에 있다.':
      '빈 바구니가 상자 옆까지 왔다. 리안 “높이가 달라서 못 건너네. 상자 위에 맞춰 주자.”');
  }
  if(n===2){
    glide(3);q.stage=3;
    return note('바구니가 멈추자 새끼가 가운데로 기어왔다. 도윤 “왼쪽 줄을 그대로 잡았는데, 이쪽이 왜 올라가지?”');
  }
  if(block(end))return note(block(end));
  glide(6);q.stage=4;
  return note('어미가 울었다. 새끼가 오른쪽 끝으로 달려가자 그쪽 완충기가 더 늘어났다. 도윤 “이번엔 내가 잡을게.”');
}
const dark='#081b2d',steel='#43637b',fog='#8dabbe',paper='#f3f5ec',amber='#ffbd61',mint='#7fefd1',red='#ff8867';
const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`;
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const edge=(x,y,a,b,c,w=2)=>`<path d="M${x} ${y}L${a} ${b}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
const label=(x,y,text,c=paper,size=14,anchor='middle')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="${anchor}">${text}</text>`;
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
function cat(x,y,scale,dir,fur){
  return `<g transform="translate(${x} ${y}) scale(${scale*dir} ${scale})">
    <path d="M-6 -5Q-19 -3 -17 -12T-22 -20" stroke="${fur}" stroke-width="4" stroke-linecap="round" fill="none"/>
    <ellipse cx="-2" cy="-9" rx="9" ry="9" fill="${fur}"/>
    <path d="M2 -15L1 -2H8L9 -17" fill="#fff4de"/>
    <path d="M-3 -20L-3 -30 3 -26Q7 -27 10 -26L16 -30 15 -18Q13 -12 6 -12Q-1 -12 -3 -20" fill="${fur}"/>
    <path d="M3 -26L6 -23 9 -26" fill="#986044"/>`+
    dot(2,-21,1.4,dark)+dot(11,-21,1.4,dark)+dot(6,-17,3.1,paper)+dot(6,-18,1.1,'#81564b')+
    rect(-10,-3,8,3,paper,1)+rect(3,-3,6,3,paper,1)+'</g>';
}
function scene(q){
  const n=q.stage,{l,r}=height(q),yl=206-l*14,yr=206-r*14;
  const heading=n===6?'제동 중':n===5?'선반에 고정':n===7?'구조 완료':q.sel?side(q.sel)+' 선택':l!==r?'제동 중':n===4?'새끼 탑승':n?'탑승 · 중간 정차':'빈 바구니 · 직행';
  const dist=n?6-q.x:q.x,target=n?'선반':'상자';
  const read=(dist?(n?target+'까지 '+dist+'칸 →':'← '+target+'까지 '+dist+'칸'):target+' 도착')+'  ·  높이 '+(n?6:2);
  const lift=n?'마른 선반':'물에 뜬 상자';
  let v=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 246" width="100%" role="img" aria-label="화물칸. ${heading}. 왼쪽 높이 ${l}, 오른쪽 높이 ${r}. 목표는 ${lift}. ${read}. 짐 위는 높이 4 이상, 들보 아래는 높이 4 이하." style="display:block;font-family:inherit;font-weight:700">`;
  v+=rect(0,0,420,246,dark,10)+rect(6,29,408,192,'#152e45',6)+
    label(12,20,heading,amber,15,'start')+label(407,20,read,mint,15,'end');
  // 레일과 세 정차 지점. 빗금 표식은 와이어 뒤쪽의 고정물이다.
  v+=repeat(9,j=>rect(12+j*48,35,5,180,'#1b3851'))+
    rect(69,35,288,7,steel,2)+edge(70,35,356,35,fog,1.5)+
    repeat(7,j=>dot(110+j*34,38,j%3?2.2:3.6,j%3?fog:mint));
  const snag=(y,h,c)=>rect(256,y,24,h,c)+repeat(3,j=>edge(258+j*7,y+h-2,262+j*7,y+h-8,dark,3));
  v+=rect(256,42,24,60,steel)+snag(102,12,l>4||r>4?red:amber)+
    rect(148,160,24,59,'#99684a',3)+rect(151,163,18,52,'#69462f')+
    repeat(3,j=>edge(150+j*7,168,154+j*7,162,l<4||r<4?red:amber,3));
  // 열린 대피객 이동장, 앞발 그림과 철망 문.
  v+=label(379,52,'이동장',paper,13)+rect(364,58,43,33,'#bf774c',5)+
    rect(364,58,43,11,amber,4)+rect(368,70,20,20,dark,3)+
    edge(377,57,377,54,fog)+edge(377,54,392,54,fog)+edge(392,54,392,57,fog)+
    dot(397,81,3.2,paper)+repeat(3,j=>dot(393+j*4,j===1?74:76,1.4,paper))+
    edge(368,70,353,66,fog)+edge(368,89,353,93,fog)+repeat(4,j=>edge(353+j*4,66+j,353+j*4,93-j,fog,1.4));
  v+=rect(344,122,70,94,'#29485a',3)+rect(344,122,70,6,n?mint:fog,2)+
    repeat(3,j=>edge(353,165+j*16,405,165+j*16,steel,6))+
    cat(389,122,1.06,-1,'#dc9162')+label(379,147,'어미 6',paper,14);
  v+=rect(8,178,72,41,'#466277',4)+rect(8,178,72,5,n?fog:mint,2)+
    repeat(4,j=>dot(j%2?74:14,j<2?187:210,1.8,fog))+label(44,203,'쇠상자 2',paper);
  if(!n)v+=cat(52,178,.77,1,'#ffca7b')+label(41,144,'새끼',mint,14);
  if(n>=6)v+=cat(360,122,.72,1,'#ffca7b');
  // 도착 지점에서만 새끼가 자리를 바꾼다. 건너가는 동안은 이전의 수평을 유지한다.
  // 새 입력은 즉시 다음 그림으로 넘어간다. 동작 줄이기에서는 도착 상태만 그린다.
  if(q.slide&&!globalThis.matchMedia?.('(prefers-reduced-motion:reduce)')?.matches){
    const dx=(q.x-q.slide.x)*34,dur=n?'.48s':'.32s';
    v+='<g opacity="0"><set attributeName="opacity" to="1" dur="'+dur+'"/>'+
      '<animateTransform attributeName="transform" type="translate" from="0 0" to="'+dx+' 0" dur="'+dur+'"/>'+
      basket(q.slide)+'</g><g><set attributeName="visibility" to="hidden" dur="'+dur+'"/>'+basket(q)+'</g>';
  }else v+=basket(q);
  if(n===1)v+=edge(73,178,82,yl-2,mint,4);
  if(n===5||n===6)v+=edge(341,yr-2,354,122,mint,4);
  if(n===6)v+=label(321,90,'↑',red,18);
  v+=rect(6,215,408,7,'#245f79',3)+repeat(17,i=>edge(9+i*24,215,19+i*24,214+i%2*2,'#53b5cb',2))+
    label(99,240,'짐 위  ·  높이 4 이상',l<4||r<4?red:mint,15)+label(319,240,'들보 밑  ·  높이 4 이하',l>4||r>4?red:mint,15);
  return v+'</svg>';
}
function basket(q){
  const n=q.stage,{l,r}=height(q),x=110+q.x*34,yl=206-l*14,yr=206-r*14;
  // 두 와이어의 길이와 완충기. 수평일 때에는 두 도르래가 함께 움직인다.
  let v=rect(x-33,42,66,8,'#47657a',3);
  for(const left of [true,false]){
    const u=x+(left?-29:29),y=left?yl:yr,k=left?'L':'R',count=left?l:r,num=u+(left?15:-15);
    const spring=206-14*(left?q.L:q.R)-39,color=n===6&&!left?red:q.sel===k?mint:q.sel?fog:amber;
    v+=edge(u,48,u,spring,color,2.4)+dot(u,47,6,color)+dot(u,47,2.6,dark)+
      `<path d="M${u} ${spring}${repeat(5,j=>'l'+(j===0?-4:j===4?4:j%2?8:-8)+' '+(y-30-spring)/5)}" stroke="${color}" fill="none" stroke-width="2"/>`+
      edge(u,y-30,u,y,color,2.4)+rect(num-10,53,20,19,color,5)+label(num,68,count,dark,16);
  }
  const tilt=Math.atan2(yr-yl,58)*180/Math.PI;
  const aboard=n>0&&n<6;
  const mid=(yl+yr)/2,offset=n<3?-12:n===3?0:12;
  // 미끄럼 방지판이 가이드 안에서 겹쳐 움직인다. 양쪽 고리는 항상 줄 바로 아래다.
  v+='<g transform="matrix(1 '+((yr-yl)/58)+' 0 1 '+x+' '+mid+')">'+
    rect(-29,-30,58,29,'#203f52',3)+rect(-30,-31,60,3,fog,2)+
    rect(-30,-5,60,8,l===r?amber:red,2)+repeat(6,j=>rect(-26+j*10,-4,4,6,dark,1))+'</g>';
  if(aboard)v+='<g transform="translate('+(x+offset)+' '+(mid+(yr-yl)*offset/58-4)+') rotate('+tilt+')">'+
    cat(0,0,.78,1,'#ffca7b')+'</g>';
  return v;
}
function view(q){return {scene:scene(q),goal:status(q),line:q.line,hint:clue(q),buttons:commands(q)};}
export const cabinNight={day:7,closing:q=>({scene:scene(q)}),place:'동백 2호 대피실',repeat:false,title,offer,start,view,act};
