// 이동대 위의 카메라. 앞쪽 철판이 뒤쪽의 천보다 빠르게 화면을 가로지른다.
// 판의 실제 모서리와 피사체 위치를 비교해 관측 가능한 범위를 판정한다.
export function bridgeScout({svg,line,txt,box,dot,note,grid,btn}){
  const mint='#94efd1',amber='#ffca72',grey='#8caab5',ink='#0a1723';
  const s={x:0,y:0,top:false,foot:false,done:false};
  const moves=[];
  let response='민서 “잠깐, 저기 발 아니야? 도윤아, 발판 움직이지 마!”';
  const rail=()=>s.x<0?'왼쪽 '+(-s.x)+'칸':s.x>0?'오른쪽 '+s.x+'칸':'가운데';
  const aim=()=>s.y<0?'위':s.y>0?'아래':'정면';
  const clear=()=>s.top&&s.foot;
  function measure(){
    const object=210-12*s.x;
    const upper=179-45*s.x,lower=241-45*s.x;
    const hook=upper>=object+14,boots=lower<=object-31;
    const visible=s.y<0&&hook?'top':s.y>0&&boots?'foot':'';
    return {object,upper,lower,hook,boots,visible};
  }
  function focus(){
    if(clear())return !s.x?'로봇을 꺼내고 도윤에게 알리기':'로봇을 가운데 회수대로 옮기기';
    if(measure().visible&&!s[measure().visible])return '조명 안에 드러난 곳 촬영하기';
    if(s.foot||(!s.top&&s.x<=0))return '왼쪽에서 천 위쪽 비추기';
    return '오른쪽에서 장화 속 비추기';
  }
  function hint(){
    if(clear())return '좌우로 움직여 가운데에 맞추고 회수해. 발판 아래 로봇이 있으면 밀 수 없어.';
    const high=!s.top&&(s.foot||s.x<=0);
    return high?'왼쪽 끝으로 가면 위쪽 철판이 비켜. 조명을 올려 끈 끝을 찍어 봐.':
      '오른쪽 끝으로 가면 아래쪽 철판이 비켜. 조명을 내려 장화 안을 찍어 봐.';
  }
  function act(i){
    if(i===4){
      if(!moves.length){response='이미 처음 위치야.';return;}
      const m=moves.pop();Object.assign(s,m);response='한 동작 되돌렸어.';return;
    }
    if(i===5){
      if(clear()){
        if(s.x===0){s.done=true;return;}
        response='도윤 “로봇부터 빼! 가운데 홈으로 가져와.”';return;
      }
      const {visible}=measure();
      if(!visible){response=s.y?'빛이 앞쪽 철판에 막혔다. 옆으로 움직여 틈을 찾자.':'민서 “그쪽 말고, 더 위나 아래까지 봐야 돼.”';return;}
      if(s[visible]){response='이쪽은 찍었어. 반대편도 보자.';return;}
      moves.push({...s});s[visible]=true;
      response=visible==='top'?'리안 “가로대에 목끈이 걸렸어. 저거 시장 앞치마야.”':'도윤 “장화 안에 빗물만 있어. 두 짝 다 비었어.”';return;
    }
    const x=Math.max(-2,Math.min(2,s.x+[1,0,-1,0][i]));
    const y=Math.max(-1,Math.min(1,s.y+[0,1,0,-1][i]));
    if(x===s.x&&y===s.y){response=i%2?'조명이 더는 안 움직여.':'이쪽은 레일 끝이야.';return;}
    moves.push({...s});s.x=x;s.y=y;
    const {visible,hook,boots}=measure();
    response=clear()?(!x?'회수대에 닿았다. 로봇을 빼자.':'가운데로 돌아가자.'):
      visible==='top'?'끈 두 줄이 한 고리에서 만난다.':visible?'장화 두 짝의 입구가 다 보인다.':
      hook?'위쪽 철판 뒤가 보인다.':boots?'장화 앞을 가린 철판이 비켰다.':
      '가까운 철판이 멀리 있는 천보다 화면에서 더 빨리 움직인다.';
  }
  const path=(d,c,stroke='none',w=1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linejoin="round"/>';
  const group=(x,y,body)=>'<g transform="translate('+x+' '+y+')">'+body+'</g>';
  const wave=(x,y,w,c)=>path('M'+x+' '+y+'q'+w/3+' -4 '+w/2+' 0t'+w/2+' 0','none',c,1.6);
  function frame(){
    const {object,upper,lower,hook,boots,visible}=measure();
    const defs=`<defs><style>@media(prefers-reduced-motion:no-preference){.t30-wind{transform-origin:0px 40px;animation:t30Gust 3.8s ease-in-out infinite}@keyframes t30Gust{0%,100%{transform:rotate(0deg)}27%{transform:rotate(3deg)}36%{transform:rotate(1deg)}55%{transform:rotate(4deg)}81%{transform:rotate(-2deg)}}}</style>
      <linearGradient id="t30-apron" x2="1" y2="0"><stop offset="0" stop-color="#bc513a"/><stop offset=".48" stop-color="#e9834b"/><stop offset="1" stop-color="#974437"/></linearGradient>
      <linearGradient id="t30-wet" x2="0" y2="1"><stop offset="0" stop-color="#275267"/><stop offset="1" stop-color="#0b2739"/></linearGradient>

      <clipPath id="t30-feed"><rect x="2" y="2" width="416" height="241" rx="8"/></clipPath>
    </defs>`;
    let p=box(0,0,420,245,'#3a5662','#405767');
    for(let i=-1;i<7;i++){
      const x=83*i-s.x*5;
      p+=box(x,0,79,161,'#415c66','#203845',1)+line(x+3,10,x+3,148,'#648189');
      for(let y=25;y<159;y+=51)p+=dot(x+11,y,3,'#1e3644','#77939b');
    }
    p+=box(0,163,420,87,'url(#t30-wet)','#234251')+line(0,166,420,166,'#7ca6a7',3);
    for(let j=0;j<43;j++)p+=wave((j*73+3)%407-8*s.x,170+j*19%69,12+j*7%47,j%3?'#37687d':'#6b9aab');
    p+=line(0,40,420,40,'#132c39',14)+line(0,37,420,37,'#789298',4);
    const cloth=line(0,40,0,53,'#efb666',6)+path('M0 53c14 0 9 14 0 11L-21 86M0 64L22 86','none','#ffca8f',5)+
      path('M-20 79L20 79Q15 102 36 107L31 124L40 164Q24 155 9 164Q1 166 -9 162Q-22 159 -38 166L-32 109Q-12 105 -20 79','url(#t30-apron)','#7e3730',2)+
      path('M-23 117Q-16 120 19 116L21 135Q-4 140 -25 135Z','#9a4638','#fac086',1.6)+
      path('M-12 143L-21 159L-7 161L-8 130M11 132L18 161L23 159','#b55636')+
      line(-33,110,-56,123,'#efa36c',4)+line(33,110,55,121,'#efa36c',4)+line(-16,85,16,85,'#ffe0a1',2);
    const boot=(x)=>group(x,179,
      path('M-12 0L11 0L10 21Q17 25 15 31L13 33H-10L-12 30Z','#eda83c','#512e20',2)+
      line(-11,32,14,32,'#392d2b',4)+line(-11,9,11,9,'#fbe2a4',3)+
      '<ellipse rx="13" ry="7" fill="#182833" stroke="#ffd87c" stroke-width="3"/>'+
      '<ellipse cy="2" rx="9" ry="3.8" fill="#4b8299"/>'+line(-5,0,3,0,'#d2f0ed',1.7));
    p+=group(object,0,'<g class="t30-wind">'+cloth+'</g>'+boot(-15)+boot(16));
    const plate=(x,y)=>group(x,y,box(0,0,420,96,'#1f3648','#7896a1',3)+
      box(4,6,412,84,'#2c4556','#091f2f',2)+
      Array.from({length:13},(_,i)=>dot(15+32*i,16,3.3,'#122838','#6a8490')+line(5+32*i,79,18+32*i,62,'#b7773a',10)).join(''));
    p+=plate(upper,-24)+plate(lower-420,166);
    const beamY=118+64*s.y;
    for(const [r,o] of [[86,.22],[98,.2],[110,.24]]){
      const h=Math.round(r*.85);
      p+='<path fill="#040d1b" fill-opacity="'+o+'" fill-rule="evenodd" d="M0 0H420V244H0ZM'+(object-r)+' '+beamY+'a'+r+' '+h+' 0 1 1 '+(2*r)+' 0a'+r+' '+h+' 0 1 1 -'+(2*r)+' 0Z"/>';
    }
    p+='<ellipse cx="'+object+'" cy="'+beamY+'" rx="86" ry="73" fill="#ffe68a" opacity=".09"/>';
    const tint=visible&&!s[visible]?mint:visible?grey:amber;
    for(const a of [-1,1])for(const b of [-1,1]){
      const x=object+a*40,y=beamY+b*33;
      p+=path('M'+(x-12*a)+' '+y+'H'+x+'V'+(y-10*b),'none',tint,2.6);
    }
    p+=box(9,9,120,25,ink,ink)+txt(69,27,'운반교 하부',mint,15)+
       box(273,9,136,25,ink,ink)+txt(341,27,rail()+' · '+aim(),tint,15);
    let track=line(63,266,357,266,'#465e70',5);
    for(let i=-2;i<=2;i++)track+=dot(210+73*i,266,i===s.x?9:5,i===s.x?mint:grey);
    track+=txt(210,292,'회수대',s.x?grey:mint,15)+txt(63,292,'왼쪽',grey,15)+txt(357,292,'오른쪽',grey,15);
    return svg(300,defs+'<g clip-path="url(#t30-feed)">'+p+'</g>'+track,
      '운반교 아래. '+rail()+' 조명 '+aim()+'. '+(hook?'위쪽 철판 너머 고리':boots?'아래쪽 철판 너머 장화':'철판 사이에 붉은 천')+(visible?s[visible]?' 촬영 완료':' 촬영 가능':''));
  }
  const film=()=>note((s.top?'✓ 고리에 걸린 앞치마':'○ 천 위쪽'),(s.foot?'✓ 빈 장화 두 짝':'○ 장화 안쪽'));
  return {title:'운반교 수색 로봇',size:6,path:[2,2,3,5,0,0,0,0,1,1,5,2,2,5],act,
    get done(){return s.done;},get goal(){return focus();},get hint(){return hint();},get feedback(){return response;},
    view(){
      const seen=measure().visible;
      const ready=clear()?!s.x:!!seen&&!s[seen];
      const label=clear()?'회수 E':s[seen]?'✓ 확인 완료':'촬영 E';
      return frame()+film()+grid(3,[btn(2,'← 왼쪽'),btn(3,'↑ 위 비추기'),btn(0,'오른쪽 →'),
        btn(4,'되돌리기'),btn(1,'↓ 아래 비추기'),btn(5,label,ready?'fl-on':'')]);
    }};
}
