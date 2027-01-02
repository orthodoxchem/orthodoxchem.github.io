// 12-5. 수레 한가운데는 원래 지나갈 수 없는 칸이다. 그 둘레에서 탐사차를 조작한다.
const launch=[13,11],west=[11,10],east=[13,10],middle=[12,11],north=[12,9];
const hallW=[11,11],hallE=launch;
const at=(s,[x,z])=>s.x===x&&s.z===z;
const near=s=>Math.abs(s.x-12)<=1&&Math.abs(s.z-10)<=1;
const start=(map,s,facts)=>({stage:0,first:'',aid:facts['12-4']?.fact||'',miss:'',tried:'',done:false});
function station(q,s){
  if(!q.stage)return launch;
  if(q.stage===1)return at(s,west)||at(s,[11,11])||at(s,[11,9])?west:east;
  if(q.stage===2)return q.first==='west'?east:west;
  if(q.stage===3)return middle;
  if(q.stage===4){
    if(at(s,west)&&!q.miss.includes('W'))return west;
    if(at(s,east)&&!q.miss.includes('E'))return east;
    return north;
  }
  if(at(s,hallW)&&!q.tried.includes('W'))return hallW;
  if(at(s,hallE)&&!q.tried.includes('E'))return hallE;
  return middle;
}
// 사진의 북쪽 끝을 잡고 수레를 돌면 그 끝이 겨울의 위치를 따라간다.
const bearing=(q,s)=>q.stage===4&&near(s)?Math.round(Math.atan2(s.x-12,10-s.z)*4/Math.PI)*45:0;
function view(q,map,s){
  const n=q.stage,point=station(q,s),ready=at(s,point),close=near(s);
  const face=point===west?1:point===east?3:point===north?2:0;
  const side=point===west?'서':'동';
  const pick=n===5&&s.z===11&&close?s.x-11:-1;
  const atlas=close?{n,first:q.first,deg:bearing(q,s),pick}:null;
  const make=(title,marker,prompt,meter,hint)=>({
    point,title,marker,prompt,meter,hint,face,atlas,
    balance:ready||close&&(n===1||n>=4),
    actors:close?[{id:1,x:12.57,z:9.43,angle:-.69,work:'cover',target:[12.424,.807,9.583]}]:undefined
  });
  if(!n)return make('수레 아래 살피기','탐사차','탐사차 보내기','은결의 편지 뒷면',
    '리안 “바퀴는 내가 잡고 있을게. 나머지 반쪽은 밑에서 찍어 보자.”');
  if(n<3)return make(n===1?'수레 양옆에서 찍기':'건너편 창으로 가기',side+'쪽 창',side+'쪽 찍기',
    n===1?'서쪽 창 · 동쪽 창':(q.first==='west'?'서':'동')+'쪽 사진 1장',
    ready?'겨울 “종이에 창문이 그려져 있어. 여기서 한 장 찍을게.”':
      n===1?'민서 “수레 옆에 작은 창 두 개 보여? 양쪽에서 한 장씩 찍어 줘.”':'수레를 돌아 맞은편 창으로 가자. 같은 모양의 창문이 또 있다.');
  if(n===3)return make('두 사진 사이 들여다보기','남쪽 창','가운데 찍기','양쪽 사진 2장',
    q.aid==='foil'?'리안 “접어 둔 은박지로 빛을 보낼게. 남쪽 창으로 가운데도 찍어 줘.”':
    q.aid==='sight'?'민서 “은박지 구멍으로 보니까 가운데 빨간 게 있어. 남쪽 창으로 찍어 줘.”':
    '민서 “양쪽 사진 사이에 빨간 게 보여. 남쪽 창으로 한 장 더 찍어 줘.”');
  if(n===4)return make('사진과 편지의 북쪽 맞추기',point===north?'북쪽 집게':side+'쪽 집게','이쪽에 고정',
    '수레를 돌면 사진도 돌아가',
    q.miss?'리안 “편지의 노란 길이 끊겼어. 두 화살표가 같은 쪽을 보게 해 봐.”':
    '사진의 파란 화살표 끝을 잡았다. 편지의 검은 북쪽 화살표와 나란해지면 고정하자.');
  const place=point===hallW?'서관':point===hallE?'동관':'다리';
  return make('가위표가 막은 곳은?',place,place+'에 표시','남쪽 · 서관 / 다리 / 동관',
    q.tried?'민서 “창문 앞에 선이 두 줄이야. 건물 사이를 잇는 게 뭐지?”':
    '도윤 “빨간 게 서관에 그어졌으면 거긴 못 가는 거잖아.” 약도에서 가위표가 덮은 곳에 서자.');
}
function act(q,map,s){
  const p=station(q,s);
  if(q.done||!at(s,p))return {done:false,msg:'수레 둘레에서 조작할 자리를 찾자.'};
  const say=msg=>({done:false,msg});
  if(q.stage===4&&p!==north){
    q.miss+=p===west?'W':'E';
    return say('사진의 화살표가 옆을 본다. 역에서 이어진 노란 길이 끊겼다.');
  }
  if(q.stage===5){
    if(p!==middle){
      q.tried+=p===hallW?'W':'E';
      return say((p===hallW?'서관':'동관')+'의 창문은 멀쩡하다. 가위표는 창문 밖 두 줄 위에 있다.');
    }
    q.done=true;
    const memory='역 동편 대피소에는 서관과 동관이 있다. 은결이가 가위표를 그린 곳은 두 건물을 잇는 다리다.';
    const msg='겨울 “여기 봐. 역 동편에 대피소가 있고, 그 안에 두 건물이 있어. 막힌 건 서관으로 건너가는 다리야.”';
    return {done:true,msg,evidence:{fact:'bridgeMark',text:msg,memory,first:q.first}};
  }
  const n=q.stage++;
  if(!n)return say('탐사차가 수레 아래로 들어갔다. 양옆 작은 창으로 종이 양 끝을 찍어 보자.');
  if(n===1){
    q.first=p===west?'west':'east';
    return say('첫 사진에 건물 하나가 찍혔다. 반대쪽 창에서도 찍어 보자.');
  }
  if(n===2)return say('창문이 양쪽에 있다. 남쪽 창에서 두 건물 사이를 찍자.');
  if(n===3)return say('사진 세 장을 이었다. 파란 화살표 끝을 잡고 수레를 돌아 편지의 북쪽에 맞추자.');
  return say('노란 길이 이어졌다. 남쪽 세 자리 중 가위표를 그은 곳에 서자.');
}

// 작은 화면과 H에서 같은 사진을 보여 준다. 글씨는 방위를 고정한 뒤에만 읽힌다.
function panel(a){
  if(!a)return '';
  const {n,first,deg,pick}=a,full=n>=4,aligned=n===5;
  const left=n>=3||first==='west',right=n>=3||first==='east';
  const ink='#203c4c',blue='#0061bb',red='#d12d26',amber='#ffbd58';
  const line=(d,col=ink,w=2)=>'<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="'+w+'" stroke-linecap="round"/>';
  const text=(x,y,t,col=ink)=>'<text x="'+x+'" y="'+y+'" font-size="14" font-weight="700" text-anchor="middle" fill="'+col+'">'+t+'</text>';
  const hall=(x,seen)=>seen?'<rect x="'+x+'" y="53" width="31" height="31" rx="3" fill="#38747a"/>'+
    line('M'+(x+7)+' 62h4m8 0h4m-16 10h4m8 0h4','#fff8df',5):'';
  const pieces=(left||right?'<rect x="59" y="50" width="105" height="37" rx="3" fill="#e4d0a4"/>':'')+
    hall(61,left)+hall(131,right)+(left?line('M53 73h8','#d17d00',4):'')+
    (full?line('M92 63h39M92 75h39')+line('M102 57l19 24m0 -24l-19 24',red,4)+line('M111 49V31m-6 7l6 -8 6 8',blue,4):'');
  const desc=aligned?'역에서 동쪽으로 서관과 동관. 창문 밖 두 줄 위에 빨간 가위표.':
    full?'편지의 북쪽은 위. 사진 화살표가 '+({'0':'북','45':'북동','90':'동','135':'남동','180':'남','-135':'남서','-90':'서','-45':'북서'}[deg]||'남')+'쪽을 향한다.':
    '수레 아래 약도. 촬영 '+Math.max(n-1,0)+'장.';
  const title=aligned?'역 동편 대피소':full?'두 화살표 맞추기':'은결의 편지 · '+Math.max(n-1,0)+'/3';
  const foot=aligned?['서관','다리','동관'].map((t,i)=>text(75+i*36,108,t,pick===i?'#7c2a15':ink)).join(''):
    full?'':text(111,105,n<3?'양옆 창':'남쪽 창');
  return '<svg role="img" aria-label="'+desc+'" viewBox="0 0 174 121" style="display:block;width:100%;max-width:256px;margin:auto;background:#fff2ce;border-radius:8px">'+
    '<rect width="174" height="23" rx="6" fill="#133449"/>'+text(87,17,title,'#effef8')+
    line('M23 54V33m-6 7l6 -8 6 8',ink,3)+text(40,46,'북')+
    line('M35 73H53','#d17d00',4)+text(21,78,'역')+
    '<g transform="translate(111 69) rotate('+deg+') scale('+(deg%180?.90:1)+') translate(-111 -69)">'+pieces+'</g>'+
    (aligned&&pick>=0?'<rect x="'+(58+pick*36)+'" y="92" width="34" height="21" rx="4" fill="'+amber+'"/>':'')+foot+'</svg>';
}

const navy=0x183448,steel=0x597983,white=0xfff5d0,teal=0x2b717a,red=0xec3d31;
const orange=0xffb643,mint=0x7be3c4,blue=0x3974ff;
const hide=(x,z)=>x===12&&z===10;
function draw(b,at,map,s,q){
  const {box,rod,light}=b;
  // 수레 안쪽과 유리 밑 사진판. 가장자리 발판은 원래의 수위와 이동 비용을 유지한다.
  box(12,.172,10,.988,.056,.988,steel);
  box(12,.208,10,.732,.012,.702,white);
  box(12,.218,10,.471,.012,.024,teal);
  for(const d of [-1,1]){
    rod(12+.059*d,.222,9.94,12-.059*d,.222,10.06,.022,red);
    for(const v of [-1,1]){
      const x=12+d*.449,z=10+v*.45;
      rod(x,.314,z,x,.744,z,.067,steel);
      rod(x-.058,.294,z,x+.058,.294,z,.187,navy);
      rod(x-.06,.294,z,x+.06,.294,z,.083,orange);
    }
  }
  box(12,.726,10,1.09,.066,1.08,teal);
  box(12,.782,10,1.134,.068,1.128,navy);
  box(12,.824,10,1.088,.024,1.076,white);
  for(const [a,d] of [[0,-1],[-1,0],[1,0],[0,1]]){
    const x=12+.666*a,z=10+.666*d;
    const edge=a===1?.785:.715,y=a===1?.891:.789;
    const on=(q.stage>=4||d===0&&(q.stage>=3||q.first===(a>0?'east':'west')));
    const col=on?mint:orange;
    box(x,.721,z,a?.275:.406,.077,d?.275:.406,navy);
    for(const v of [-1,1]){
      const hx=12+edge*a+.126*d*v,hz=10+edge*d+.126*a*v;
      rod(hx,.748,hz,hx,y,hz,.035,steel);
    }
    light(12+edge*a,y,10+edge*d,a?.058:.315,.048,d?.058:.315,col);
  }
  // 편지 반쪽에 남은 역과 정북 표시. 맞춘 뒤에만 사진의 주황색 길과 연결된다.
  box(11.594,.854,10,.154,.043,.193,teal);
  light(11.592,.878,9.972,.114,.014,.072,white);
  light(11.692,.851,10,.089,.018,.039,orange);
  rod(11.598,.86,9.836,11.598,.86,9.591,.031,navy);
  for(const d of [-1,1])rod(11.598+d*.071,.86,9.681,11.598,.86,9.58,.034,navy);
  // 초기 조작기와 마지막에 서관, 다리, 동관을 가리키는 발판.
  if(!q.stage){
    box(12.762,.59,10.762,.344,.508,.344,navy);
    light(12.781,.865,10.781,.224,.047,.224,orange);
  }
  if(q.stage===5){
    for(let x=11;x<=13;x++){
      const mark=x===12,hot=q.done?mark:s.z===11&&s.x===x;
      const col=hot?orange:mint;
      const y=Math.max(.176,at(x,11)+.018);
      if(mark){
        for(const d of [-1,1])light(x,y,11+.104*d,.488,.025,.043,col);
      }else{
        for(const d of [-1,1])for(const e of [-1,1])light(x+d*.093,y,11+e*.093,.135,.025,.133,col);
      }
      if(q.done&&mark)for(const d of [-1,1])rod(x-.16,y+.038,11+d*.154,x+.16,y+.038,11-d*.154,.047,red,'lit');
    }
  }
}
function build(b,layer){
  layer('atlas-rover',({box,light,rod})=>{
    box(0,.354,0,.279,.12,.273,orange);
    for(const d of [-1,1])for(const k of [-1,1])
      rod(d*.112,.269,k*.104,d*.165,.269,k*.104,.12,navy);
    box(0,.445,0,.182,.082,.169,teal);
    light(0,.419,.097,.123,.099,.043,mint);
    light(0,.302,.139,.19,.047,.033,white);
  });
  for(const side of [-1,0,1])layer('atlas-'+side,({box,light,rod})=>{
    const x=side*.223;
    box(x,0,0,.221,.019,.252,0xecd6a8);
    if(side){
      box(x,.025,0,.193,.037,.212,teal);
      for(const dx of [-1,1])for(const dz of [-1,1])light(x+dx*.046,.053,dz*.046,.04,.012,.041,white);
      if(side<0)light(-.333,.02,0,.041,.018,.037,orange);
    }else{
      for(const d of [-1,1]){
        box(0,.036,d*.047,.25,.02,.018,navy);
        rod(-.069,.066,d*.089,.069,.066,-d*.089,.03,red,'lit');
        rod(d*.048,.033,-.203,0,.033,-.261,.025,blue,'lit');
      }
      rod(0,.033,-.148,0,.033,-.261,.025,blue,'lit');
    }
  });
}
function animate(group,q,map,s,t,dt){
  group.visible=!!q;if(!q)return;
  const u=group.userData,bot=group.getObjectByName('atlas-rover');
  const a=bearing(q,s);
  const turn=-a*Math.PI/180,d=turn-(u.angle??turn);
  u.angle=(u.angle??turn)+Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-17*dt));
  for(const side of [-1,0,1]){
    const part=group.getObjectByName('atlas-'+side);
    part.position.set(12.084,.858,10);
    part.rotation.y=u.angle;
    part.visible=q.stage>=4||!!side&&(q.stage>=3||q.first===(side>0?'east':'west'));
  }
  bot.visible=q.stage>0;
  const [x,z]=near(s)&&q.stage<4?[s.x-12,s.z-10]:[0,1];
  const goal=Math.atan2(x,z),diff=goal-(u.drive??goal);
  u.drive=(u.drive??goal)+Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-15*dt));
  bot.position.set(12+.297*Math.sin(u.drive),0,10+.297*Math.cos(u.drive));bot.rotation.y=u.drive;
}
function frame(cam,map,s,ratio){
  const f=s.floor;
  if(!f||f.focus!==s.focus||s.dir!==f.face||!at(s,f.point))return;
  const dx=s.x-12,dz=s.z-10,k=Math.hypot(dx,dz);
  const d=Math.max(1.21,.918/ratio);
  if(f.q.stage>0&&f.q.stage<4){
    cam.position.set(12+dx*1.22,.478,10+dz*1.22);
    cam.lookAt(12,.357,10);
    return;
  }
  cam.position.set(12+dx/k*d*.48,.866+d*.881,10+dz/k*d*.48);
  cam.lookAt(12,.856,10);
}
function grip(q,map,s){
  if(q.done||!at(s,station(q,s))||q.stage===5&&s.x!==12)return;
  const power=!q.stage;
  const dx=12-s.x,dz=10-s.z;
  return {hero:[s.x+dx*.302,power?.812:.797,s.z+dz*.302]};
}
export const floorAtlas={key:'12-5',focus:'A',label:'약도 탐사차',extra:32,start,view,act,panel,draw,hide,build,animate,frame,grip};
