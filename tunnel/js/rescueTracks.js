// 네 장면은 모두 입력 한 번에 한 동작이다. 시간과 무관하므로 읽거나 저장해도 같은 상황에서 이어진다.
const paper='#edf6f3',mint='#86e7cd',orange='#ffbf77',red='#ff9586',muted='#9bb7c6',steel='#35566c',ink='#0d2231';
const rect=(x,y,w,h,c,r=4,attr='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}" ${attr}/>`;
const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const line=(x,y,u,v,c,w=2,d='')=>`<path d="M${x} ${y}L${u} ${v}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${d?'stroke-dasharray="'+d+'"':''}/>`;
const label=(x,y,str,c=paper,size=16,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${c}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="700">${str}</text>`;
const tile=(x,y,t,c)=>rect(x-31,y-17,62,24,c,6)+label(x,y,t,ink,15);
const figure=(x,y,t,dir,c,handY)=>`<g transform="translate(${x} ${y}) scale(${dir} 1)">`+
  line(-7,-20,-10,-1,steel,8)+line(7,-20,10,-1,steel,8)+rect(-13,-54,26,35,c,8)+
  circle(0,-65,13,'#ffd6b6')+circle(6,-65,2,ink)+
  '<path d="M-14 -62 Q-17 -82 1 -81 Q13 -80 15 -70 L5 -71 L-2 -65 L-8 -66 L-11 -59Z" fill="#4d4055"/>'+
  line(4,-46,25,handY-y,c,8)+line(25,handY-y,32,handY-y,'#ffd6b6',7)+'</g>'+label(x,191,t,c);
const box=(x,y,w,h,c)=>rect(x,y,w,h,c,4)+rect(x+w*.44,y,w*.15,h,'#ffdfab',0)+
  line(x+4,y+h*.25,x+w-4,y+h*.25,'#8d572a',1.5)+rect(x+4,y+h-11,10,6,ink,1);
const svg=(title,body)=>`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}" viewBox="0 0 480 198" width="100%" style="display:block;background:${ink}">${body}</svg>`;
const enabled=(buttons,i)=>Number.isInteger(i)&&!!buttons[i];
const outcome=(s,text,bonus)=>{s.done=true;return {text,bonus};};

// 1일차 등산로 안내함. 높이가 맞아야 한 칸씩 손을 바꿔 잡는다.
const carry={
  site:1,
  start:()=>({x:0,y:0,moves:0,miss:0,msg:''}),
  view(s){
    const stops=[88,162,270,343],x=stops[s.x],y=142-43*s.y;
    const floor=[0,1,1,1],need=[1,2,1][s.x];
    const guide=s.x===2&&s.y===2?'여기서 한 칸 내려 간판 아래로 보내자.':
      s.y<need?'상자를 한 칸 더 띄워 다음 칸의 파편을 넘자.':'오른쪽으로 한 칸, 리안 쪽으로 보내자.';
    let body=rect(8,166,464,5,steel)+label(13,22,'안내함 앞',muted,15,'start')+label(466,22,'동작 '+s.moves+'   /   6회 안에 건네기',orange,15,'end');
    for(let i=0;i<4;i++){
      const u=stops[i];
      for(let j=0;j<3;j++)if(j>=floor[i]&&(i!==3||j===1))body+=rect(u-32,124-43*j,64,37,'none',6,'stroke="'+(i===3?mint:steel)+'" stroke-width="2" stroke-dasharray="5 4"');
      if(i===1){
        const h=43*floor[i];
        body+=rect(u-34,166-h,66,h,'#573a3c',3);
        for(let k=-1;k<2;k++)body+=`<path d="M${u-17+k*15} 166 l${19} ${4-h} l16 ${h-4}Z" fill="${k===0?'#bc675e':'#864d51'}"/>`;
        body+=label(u,157,'1칸',paper,17);
      }
    }
    body+='<path d="M197 166 L199 110 L229 80 L235 166Z" fill="#aa4c46"/>'+line(199,81,234,81,red,3,'3 4')+label(216,157,'2칸',paper,17)+
      rect(307,35,76,36,steel)+label(345,59,'간판')+line(307,72,382,72,orange,3)+
      line(316,101,370,101,mint,2,'4 5')+rect(306,123,77,42,'#17504c')+label(344,149,'받는 곳',mint)+
      figure(26,164,'겨울',1,mint,Math.max(60,y))+figure(444,164,'리안',-1,orange,102)+
      line(59,Math.max(60,y),x-24,y,mint,2,'3 5')+line(410,102,377,102,orange,2,'3 5')+
      rect(x-29,y-18,58,37,'none',5,'stroke="'+mint+'" stroke-width="2"')+box(x-25,y-15,50,31,orange)+
      label(234,191,'파편 위로  →  간판 아래로',muted,15);
    return {scene:svg('상자 '+s.x+'칸 이동, 높이 '+s.y+'. 파편을 넘는 높이는 차례로 1, 2, 리안의 손은 1.',body),
      line:s.msg||'리안 “안내함이 이 상자 밑에 있어. 네가 띄우면 이쪽에서 내가 받을게!”',
      goal:guide,buttons:[s.y<2?'↑ 한 칸 띄우기':null,'→ 리안 쪽으로',s.y>floor[s.x]?'↓ 한 칸 내리기':null],
      hint:'높이는 바닥에서 두 칸까지. 높은 파편을 넘긴 다음 상자를 한 칸 내려서 리안 손에 건네. 부딪히지 않으면 힘이 남아.'};
  },
  act(s,i){
    if(s.done||!enabled([s.y<2,true,s.y>(s.x?1:0)],i))return;
    s.msg='';s.moves++;
    if(i===0){s.y++;return;}
    if(i===2){s.y--;return;}
    if(s.x<2&&s.y<s.x+1){
      s.miss++;s.msg='리안 “잠깐! 밑에 걸려. 지금 자리에서 조금만 더 높여!”';return;
    }
    if(s.x===2&&s.y!==1){
      s.miss++;s.msg='리안 “간판에 닿았어. 내 손 높이로 내려 줘!”';return;
    }
    s.x++;
    if(s.x===3)return outcome(s,'상자가 파편을 넘어 리안의 두 손에 닿았다. 안내함 앞이 비었다.',s.moves===6&&!s.miss);
  }
};

// 4일차 수거대. 한 박자는 스프링이 한 번 왕복하는 시간의 1/4.
// 위치와 속도는 각각 레일 한 눈금과 그에 해당하는 속도 단위로 측정한다.
const shake={
  site:2,
  start:()=>({x:0,v:3,moves:0,msg:'',miss:0}),
  view(s){
    const x=240+s.x*40;
    const drift=s.v<0?'←'.repeat(-s.v):'→'.repeat(s.v);
    const status=s.v?(s.v<0?'왼쪽':'오른쪽')+'으로 '+Math.abs(s.v):'잠깐 멈춤';
    const reward=s.moves<5&&!s.miss?'5박자 안에 멈추면 능력 +1':'시간제한 없이 계속할 수 있어';
    let body=label(16,23,'종이 수거대',paper,16,'start')+label(464,23,s.moves+'박자  ·  '+reward,orange,15,'end')+
      rect(61,125,358,11,steel)+rect(232,135,16,33,mint)+label(240,191,'중앙 걸쇠',mint,15)+
      line(240,54,240,136,mint,2,'3 5')+tile(240,50,'중앙',mint);
    for(let i=-3;i<=3;i++)body+=line(240+i*40,127,240+i*40,140,i===0?mint:muted,2);
    for(const [start,end] of [[61,x-46],[x+46,419]]){
      let path='M'+start+' 106';
      for(let k=1;k<=12;k++)path+=' L'+(start+(end-start)*k/12)+' '+(k===12?106:k%2===0?113:99);
      body+='<path d="'+path+'" fill="none" stroke="'+muted+'" stroke-width="2.5"/>';
    }
    body+=rect(x-45,87,90,32,'#a56d49')+rect(x-42,83,84,11,orange)+circle(x-28,120,6,paper)+circle(x+28,120,6,paper)+
      rect(x-14,76,32,16,paper,1)+line(x-8,83,x+10,83,steel)+
      label(x,72,drift||'· · ·',s.v?orange:mint,21)+label(x,113,'▼',paper,14)+
      figure(28,164,'겨울',1,mint,105)+figure(450,164,'도윤',-1,orange,105);
    body+=rect(105,145,270,28,'#1b394a',8)+label(240,165,'지금  ·  '+status,s.v?orange:paper);
    return {scene:svg('중앙 기준 위치 '+s.x+'칸. '+status+'. 양옆 스프링으로 연결된 종이 수거대. '+reward+'.',body),
      line:s.msg||'도윤 “종이통이 계속 튀어. 네가 흔들림을 줄여 줘. 가운데서 멎으면 내가 잡을게.”',
      goal:s.v?'주황 화살표 반대쪽으로 한 번 밀어 속도를 줄이자.':'지금은 끝점이다. 한 박자 기다려 가운데로 돌아오게 하자.',
      buttons:['← 왼쪽으로 밀기','한 박자 기다리기','오른쪽으로 밀기 →'],
      hint:'화살표 하나가 속도 한 칸이야. 움직일 때 반대로 밀고, 끝에서 멈췄을 때는 기다려. 중앙에서 속도가 0이면 걸쇠가 잠겨. 다섯 박자를 넘겨도 계속할 수 있어. 처음부터 다섯 박자 안에 멈추면 이 현장에서 능력을 한 번 더 쓸 수 있어.'};
  },
  act(s,i){
    if(s.done||!Number.isInteger(i)||i<0||i>2)return;
    const old=s.x,push=i-1,next=s.v+push;
    s.moves++;
    if(Math.abs(next)>3){
      s.x=0;s.v=3;s.miss++;
      s.msg='도윤 “넘어가기 전에 잡았어. 움직이는 쪽으로 밀면 더 크게 흔들려!”';return;
    }
    s.x=next;s.v=-old;
    if(!s.x&&!s.v)return outcome(s,'한가운데서 수거대가 멎었다. 도윤이 바로 걸쇠를 잠갔다.',s.moves<=5&&!s.miss);
    if(!s.v)s.msg='도윤 “지금은 밀지 마. 양쪽 스프링이 가운데로 당겨 줄 거야.”';
    else if(!s.x)s.msg='도윤 “가운데로 왔어. 이번엔 '+(s.v>0?'왼쪽':'오른쪽')+'으로!”';
    else s.msg='도윤 “같이 맞춰 보자. 화살표 반대로 조금씩!”';
  }
};

// 8일차 식당 창가. 한 사람은 줄, 한 사람은 칸을 비춰 두 자국의 무늬를 대조한다.
const prints=[[3,0,2],[1,2,1],[4,1,3]];
const tread=(x,y,kind,c)=>{
  let shape=rect(x-11,y-17,22,24,c,7)+rect(x-9,y+9,18,8,c,3);
  for(let j=0;j<kind;j++)shape+=line(x-6,y-11+6*j,x+6,y-11+6*j,ink,3);
  return '<g transform="rotate(-16 '+x+' '+y+')">'+shape+'</g>';
};
const trace={
  site:1,
  start:()=>({x:0,y:0,n:0,moves:0,miss:0,msg:''}),
  view(s){
    const [tx,ty,kind]=prints[s.n]||prints[2];
    const col=x=>165+x*64,row=y=>41+y*47;
    let rowAlt='';
    let body=label(12,22,'창가 통로',muted,14,'start')+
      rect(16,34,80,61,'#213e51',8)+tread(55,55,kind,paper)+label(56,87,kind+'줄',paper,16)+
      label(13,124,'민서',orange,16,'start')+label(13,143,'↕ 이동',muted,13,'start')+
      label(55,179,'단서 '+Math.min(3,s.n+1)+'/3',mint,16)+
      line(132,10,454,10,steel,4)+line(132,163,454,163,steel,4);
    for(let y=0;y<3;y++)for(let x=0;x<5;x++){
      const lit=x===s.x&&y===s.y,target=x===tx&&y===ty;
      const stripe=target?kind:1+(kind+(x*7+y*3+s.n)%2)%3;
      rowAlt+=(x===0?' / ':' ')+stripe;
      body+=rect(col(x)-30,row(y)-21,60,42,lit?'#45635c':'#193549',6)+
        tread(col(x),row(y),stripe,paper);
    }
    body+=rect(col(s.x)-29,15,58,145,mint,4,'opacity=".12"')+
      rect(120,row(s.y)-20,335,40,orange,4,'opacity=".14"')+
      rect(col(s.x)-27,row(s.y)-19,54,38,'none',5,'stroke="'+paper+'" stroke-width="2"')+
      line(108,row(s.y),127,row(s.y),orange,6)+line(col(s.x),163,col(s.x),174,mint,6)+
      label(134,192,'겨울  ↔',mint,15,'start')+label(454,192,'조작 '+s.moves+'   /   오답 없이 16회 이내',orange,14,'end');
    return {scene:svg('찾는 무늬 '+kind+'줄. 민서 '+(s.y+1)+'행, 겨울 '+(s.x+1)+'열. '+'왼쪽부터 줄 수'+rowAlt,body),
      line:s.msg||'민서 “창가 쪽으로 운동화 자국이 나 있어. 비춰 볼래? 셋 다 이리로 왔을까?”',
      goal:'줄이 '+kind+'개인 발자국 위에 두 불빛을 겹치고 대조하자.',
      buttons:[s.x?'겨울 ←':null,s.x<4?'겨울 →':null,s.y?'민서 ↑':null,s.y<2?'민서 ↓':null,'무늬 대조'],
      hint:'왼쪽 견본과 밑창의 가로줄 수가 같은 자국을 찾아. 겨울은 좌우로, 민서는 위아래로 옮겨. 둘이 비춘 한 칸을 대조하면 다음 구역이 보여.'};
  },
  act(s,i){
    if(s.done||!enabled([s.x>0,s.x<4,s.y>0,s.y<2,true],i))return;
    s.msg='';s.moves++;
    if(i!==4){
      if(i<2)s.x+=i?1:-1;else s.y+=i===2?-1:1;
      s.msg='민서 “'+(s.y+1)+'번째 줄, 왼쪽에서 '+(s.x+1)+'번째 칸. 여기 맞아?”';return;
    }
    const [x,y]=prints[s.n];
    if(x!==s.x||y!==s.y){s.miss++;s.msg='민서 “잠깐, 밑창 무늬가 달라. 같은 줄 수를 찾아 봐.”';return;}
    s.n++;
    if(s.n===3)return outcome(s,'세 사람 모두 창가에서 멈췄다. 세 줄 무늬가 다른 두 자국 위에 찍혔다.',s.moves<=16&&!s.miss);
    s.msg=s.n===1?'민서 “여기서 두 번째 자국이 겹쳐. 이번엔 한 줄짜리야.”':'민서 “이쪽은 세 줄. 마지막 사람도 창가로 갔는지 보자.”';
  }
};

// 12일차 지도 보관 수레. 한 동작마다 속도를 정하고 그 속도만큼 이동한다.
const cart={
  site:4,
  start:()=>({x:0,v:0,moves:0,msg:'',miss:0}),
  view(s){
    const at=i=>40+31*i, x=at(s.x);
    let body=label(14,23,'남은 거리  '+(12-s.x)+'칸',paper,16,'start')+
      label(464,23,'동작 '+s.moves+'   /   7회 안에 정지',orange,15,'end')+
      label(14,52,'지금 속도',muted,15,'start')+rect(378,36,69,113,'#154844',8)+
      label(412,56,'리안',mint,15)+line(412,66,412,146,mint,3,'4 5')+label(412,190,'정지선',mint,16)+
      line(12,138,468,138,steel,5);
    for(let k=0;k<3;k++)body+=rect(89+27*k,38,23,17,k<s.v?orange:steel);
    body+=label(182,52,s.v?s.v+'칸씩':'멈춤',paper,16,'start');
    for(let i=0;i<=13;i++){
      const cx=at(i);
      body+=line(cx,138,cx,149,i===12?mint:muted,2)+label(cx,167,i+'',i===12?mint:i===s.x?orange:muted,15);
    }
    if(s.x<12)body+=rect(405,115,14,16,mint,2);
    body+=rect(x-26,111,52,12,muted,3)+line(x-24,114,x-30,84,muted,4)+
      line(x-30,84,x-36,84,muted,5)+circle(x-16,129,8,paper)+circle(x+16,129,8,paper)+
      circle(x-16,129,4,steel)+circle(x+16,129,4,steel)+box(x-17,78,36,32,orange)+
      label(x,74,'▼',orange,13)+label(14,190,'한 번 움직이면 새 속도만큼 전진',muted,14,'start');
    let goal='짐을 옮길 12칸 지점에서 수레를 완전히 멈추자.';
    if(s.x===12)goal='선을 넘지 않게 바로 감속해서 멈추자.';
    else if(12-s.x<s.v*(s.v+1)/2)goal='이제 속도를 줄이자. 제동해도 수레는 앞으로 나간다.';
    return {scene:svg('수레 위치 '+s.x+'칸, 속도 '+s.v+'칸. 12칸에서 속도 0으로 멈춘다.',body),
      line:s.msg||'리안 “짐은 내가 받을게. 뒤에 종이가 끼어 있어. 정지선 넘기면 깔려!”',
      goal,buttons:[s.v<3?'밀기 · '+(s.v+1)+'칸':null,s.v?'그대로 · '+s.v+'칸':null,s.v?'감속 · '+(s.v-1)+'칸':null],
      hint:'밀면 속도가 1 늘고 감속하면 1 줄어. 속도가 3이면 감속해도 2칸, 다음엔 1칸, 그다음에야 멎어. 마지막 세 칸은 그만큼 미리 감속해.'};
  },
  act(s,i){
    if(s.done||!enabled([s.v<3,!!s.v,!!s.v],i))return;
    s.v+=1-i;s.x+=s.v;s.moves++;
    if(s.x>12||s.x+s.v*(s.v-1)/2>12){
      s.x=0;s.v=0;s.miss++;
      s.msg='리안 “그 속도론 못 멈춰!” 리안이 수레를 붙들었다. 출발점에서 다시 맞춰 보자.';return;
    }
    if(s.x===12&&!s.v)return outcome(s,'수레가 정지선에 멎었다. 리안이 손을 뻗어 가방을 내려놓았다.',s.moves===7&&!s.miss);
    s.msg=s.x===12?'리안 “여기야! 마지막으로 한 번만 더 감속해!”':
      s.v?'리안 “'+(12-s.x)+'칸 남았어. 지금은 한 번에 '+s.v+'칸씩 가고 있어.”':'리안 “조금 더 와야 내가 짐을 받을 수 있어.”';
  }
};

export const tracks={1:carry,4:shake,8:trace,12:cart};
