// 4-1. 시장 분실물 17번의 접수표와 반환표를 읽고, 쪽지의 인화 시점을 좁힌다.
const radio=[9,11],intake=[7,11],returnDesk=[9,9],lamp=[7,9],early=[8,11],late=[9,10];
const at=(s,[x,z])=>s.x===x&&s.z===z;
const near=s=>s.x>=7&&s.x<=9&&s.z>=9&&s.z<=11;
const paper=0xffedc0,navy=0x1c3850,steel=0x557d8b,blue=0x34718d,mint=0x75eed2,
  orange=0xffb358,red=0xf55d56,white=0xfefadf,ink=0x1c4146;
const start=(map,s,history,escape,pick)=>({stage:0,first:'',map:pick===1,tried:false,done:false});
function station(q,s){
  if(q.stage===1){
    if(s.x===7&&s.z===11||s.x===8&&s.z===11)return intake;
    if(s.x===9&&(s.z===10||s.z===9))return returnDesk;
    return q.map?returnDesk:intake;
  }
  if(q.stage===2)return q.first==='in'?returnDesk:intake;
  if(q.stage===3)return lamp;
  if(q.stage===4)return q.map?[8,9]:[7,10];
  if(q.stage===6)return at(s,early)&&!q.tried?early:late;
  return radio;
}
function view(q,map,s){
  const point=station(q,s),ready=at(s,point),n=q.stage;
  const facing=point[1]===11?2:point[0]===9?1:point[0]===7?3:0;
  const both=n>=3,rec=point===intake;
  const pick=near(s)&&(n===1||n===6&&!q.tried);
  const helper=n===1?'서쪽 접수 · 북쪽 반환':'서쪽 08:15 · 북쪽 08:50';
  const make=(title,marker,prompt,meter,hint)=>({
    point,title,marker,prompt,meter,hint,face:facing,balance:ready||pick&&at(s,radio),
    claim:near(s)?{n,first:q.first,map:q.map,tried:q.tried,here:ready?marker:'',hereX:s.x,hereZ:s.z}:null,
    actors:near(s)?[
      {id:22,x:6.56,z:n<3?10.465:9.52,angle:1.17},
      {id:1,x:8.57,z:8.49,angle:.11}
    ]:undefined
  });
  if(!n)return make('광장 녹음 듣기','방송대','첫 녹음 듣기','어제의 분실물',
    '도윤 “깃발은 다시 광장에 꽂혀 있었잖아. 누가 찾아간 걸까?”');
  if(!both){
    const title=n===1?'어느 장부부터 볼까?':'나머지 장부 대조하기';
    return make(title,rec?'접수대':'반환대',rec?'접수표 읽기':'반환표 읽기',
      n===1?helper:q.first==='in'?'접수 확인 · 깃발만':'반환 확인 · 붉은 도장',
      ready?rec?'08시 10분. 경비원이 맡긴 물건은 깃발 하나다.':'08시 45분. 깃발 주인이 받아 간 표에 붉은 도장이 찍혔다.':
      n===1?'민서 “서쪽은 맡긴 때, 북쪽은 찾아간 때야. 둘 다 보자.”':
        rec?'도윤 “처음부터 쪽지도 같이 있었는지 보자.”':'도윤 “그럼 깃발은 누가 다시 갖다 놓았지?”');
  }
  if(n===3)return make('찢긴 쪽지 뒤집기','작업등','쪽지 뒤집기','접수 08시 10분 · 반환 08시 45분',
    '민서 “앞에는 손글씨가 찍혔어. 반짝이는 이쪽을 뒤집어 봐.”');
  if(n===4)return q.map?
    make('가게 도장 맞춰 보기','배달 지도','지도 겹치기','쪽지 뒷면 · 붉은 도장',
      '겨울 “가게 도장이 지도에도 있어. 투명한 지도를 겹쳐 볼게.”'):
    make('번진 도장 비춰 보기','작업등 옆','비스듬히 비추기','쪽지 뒷면 · 붉은 도장',
      '리안 “비 안 맞은 모서리야. 옆에서 비추면 찍힌 자리가 보일 거야.”');
  if(n===5)return make('광장 방송대로 돌아가기','방송대','녹음함 열기','17번 깃발 반환표',
    '도윤 “우리 이름 쓴 사람도 사진관에 갔겠네. 깃발 찾은 뒤에 방송 또 없었어?”');
  const wrong=point===early;
  return make('쪽지를 남긴 시각의 방송 찾기',wrong?'08:15':'08:50',wrong?'08:15 듣기':'08:50 듣기',
    q.tried?'08:15엔 깃발만':helper,
    q.tried?'겨울 “저땐 깃발을 돌려주기 전이야. 나중 방송을 듣자.”':
    '민서 “깃발에 쪽지를 묶으려면 먼저 깃발을 찾아야 했겠지?”');
}
function act(q,map,s){
  const point=station(q,s);
  if(q.done||!at(s,point))return {done:false,msg:'표시된 자리에서 기록을 확인하자.'};
  if(q.stage===6){
    if(point===early){
      q.tried=true;
      return {done:false,msg:'“과학고 깃발을 맡아 두고 있습니다.” 민서 “그때는 아직 아무도 안 찾아갔어.”'};
    }
    q.done=true;
    const msg='“과학고 깃발 찾아가신 분, 안쪽 사진관에 사진 한 장 더 있어요. 마저 찾아가세요.”';
    const memory='17번은 깃발의 접수번호다. 어제 깃발을 찾아간 뒤에 누군가 손글씨를 사진으로 뽑아 깃대에 묶었다.';
    return {done:true,msg,evidence:{fact:q.map?'claimMap':'claimSeal',text:msg,memory,first:q.first}};
  }
  const n=q.stage++;
  if(n===0)return {done:false,msg:'“학교 깃발을 맡았습니다. 접수번호 17번.” 겨울 “그럼 우리가 본 깃발은?”'};
  if(n===1||n===2){
    if(n===1)q.first=point===intake?'in':'out';
    return {done:false,msg:point===intake?'08시 10분. 경비원이 시장 입구에서 주운 깃발 하나를 맡겼다. 쪽지는 없다.':
      '08시 45분. 깃발을 찾아간 사람이 서명했다. 옆에 반쪽 해 모양의 도장이 찍혀 있다.'};
  }
  if(n===3)return {done:false,msg:'민서 “이거 봐. 내 이름 옆에 손가락 끝도 같이 찍혔어. 이 쪽지, 사진이야!”'};
  if(n===4)return {done:false,msg:q.map?'배달 지도 속 사진관 도장이 반쪽 해와 맞닿았다. 반환표에도 같은 해가 있다.':
    '붉은 잉크 아래 반쪽 해가 드러났다. 17번 반환표와 같은 무늬다.'};
  return {done:false,msg:'방송이 두 개 남았다. 깃발을 돌려준 게 8시 45분이었지.'};
}
function frame(cam,map,s,ratio){
  const f=s.floor;if(!f||f.focus!==s.focus||s.dir!==f.face||!at(s,f.point))return;
  const [x,z]=f.point,d=Math.max(1.18,.922/ratio);
  const a=Math.PI-f.face*Math.PI/2;
  const X=x+Math.sin(a)*.441,Z=z+Math.cos(a)*.441;
  cam.position.set(X-Math.sin(a)*d*.624,.876+d*.831,Z-Math.cos(a)*d*.624);
  cam.lookAt(X,.804,Z);
}
const hide=(x,z)=>x>=7&&x<=9&&z>=9&&z<=11;
const height=(x,z)=>hide(x,z)?.16:undefined;
function grip(q,map,s){
  if(q.done||!at(s,station(q,s)))return;
  const a=Math.PI-view(q,map,s).face*Math.PI/2;
  return {hero:[s.x+Math.sin(a)*.294,.91,s.z+Math.cos(a)*.294]};
}
function stamp(b,x,y,z,whole){
  b.tube(x,y,z,.153,.017,.153,red);
  if(!whole)b.box(x,y+.017,z+.043,.18,.019,.087,paper);
  for(let i=0;i<5;i++){
    const a=(i-2)*.687,s=Math.sin(a),c=Math.cos(a);
    b.rod(x+.093*s,y,z-.093*c,x+.135*s,y,z-.135*c,.019,red,'lit');
  }
}
function card(b,x,z,mark){
  b.box(x,.879,z,.468,.044,.545,paper);
  for(let i=0;i<3;i++)b.box(x-.048,.905,z+.054+i*.063,.255,.01,.014,ink);
  if(mark)stamp(b,x+.035,.917,z-.082,false);
  else{
    b.box(x-.123,.913,z-.078,.024,.016,.235,ink);
    b.box(x-.019,.916,z-.117,.201,.016,.125,blue);
    b.light(x+.019,.927,z-.122,.102,.015,.037,white);
  }
}
function draw(b,at,map,s,q){
  const {box,light,rod,tube}=b,n=q.stage;
  for(let z=9;z<=11;z++)for(let x=7;x<=9;x++){
    box(x,-.111,z,.993,.542,.993,navy);
    for(const d of [-1,1])box(x+.34*d,.164,z,.018,.014,.881,steel);
  }
  // 네 작업대를 바깥쪽으로 붙여 가운데 통로를 비워 둔다.
  const desk=(x,z,w,d)=>{
    box(x,.495,z,w*.84,.666,d*.79,blue);box(x,.811,z,w,.09,d,steel);
    light(x,.857,z,w*.9,.01,d*.896,navy);
  };
  desk(7,11.46,.887,.58);desk(9.462,9,.617,.91);
  desk(6.529,9.429,.61,1.765);desk(8,8.56,.829,.632);
  desk(8.50,11.455,1.878,.581);desk(9.461,10,.614,.827);
  card(b,7,11.459,false);card(b,9.468,9,true);
  for(const [x,z,done] of [[7,11,n>=3||q.first==='in'],[9,9,n>=3||q.first==='out']]){
    light(x,.185,z,.454,.031,.124,done?mint:orange);
  }
  // 접수번호를 나타내는 노란 17. 깃대에도 같은 표를 매달아 둔다.
  rod(6.473,.175,11.461,6.473,1.776,11.461,.036,steel);
  box(6.746,1.53,11.46,.538,.326,.046,blue);
  light(6.747,1.543,11.487,.257,.071,.019,white);
  box(6.61,1.203,11.486,.328,.249,.027,paper);
  for(const [dx,dy,w,h] of [[-.092,0,.032,.164],[.046,.067,.126,.032],[.093,0,.032,.164]])
    light(6.61+dx,1.203+dy,11.507,w,h,.025,ink);
  // 작업등과 뒤집히는 쪽지. 왼쪽은 마른 모서리의 압흔, 위쪽은 투명 배달 지도다.
  rod(6.339,.836,8.794,6.339,1.311,8.794,.048,steel);
  rod(6.339,1.311,8.794,6.571,1.311,8.794,.052,steel);
  light(6.571,1.279,8.794,.182,.072,.182,white);
  if(q.map){
    box(8,.884,8.554,.681,.046,.478,paper);
    for(let j=0;j<4;j++)box(7.786+j*.145,.912,8.51,.06,.012,.32,blue,0,.181);
    b.part('box',8,.935,8.554,.714,.014,.482,0x99e2f1,0,0,0,'glass');
    if(n>=5)stamp(b,8,.967,8.558,true);
  }else{
    card(b,6.554,10,n>=5);
    light(6.53,1.163,9.723,.164,.081,.085,white);
    if(n>=4)for(const y of [-1,1])rod(6.53,1.163,9.723,6.558+y*.134,.917,9.955,.019,orange,'lit');
  }
  for(const [x,z,old] of [[8,11.452,true],[9.463,10,false]]){
    const c=n<6?steel:q.done&&!old||q.tried&&old?mint:orange;
    box(x,.922,z,.522,.126,.355,ink);
    for(const side of [-1,1]){
      tube(x+side*.124,.999,z,.164,.031,.164,c);
      tube(x+side*.124,1.016,z,.069,.023,.069,ink);
    }
    light(x,.996,z+.133,.422,.021,.027,c);
  }
  box(9,.937,11.469,.725,.155,.417,navy);
  for(let i=0;i<6;i++)box(8.735+i*.054,1.023,11.467,.031,.016,.276,steel);
  tube(9.193,1.036,11.457,.175,.051,.175,q.done?mint:orange);
}
function build(b,layer){
  layer('claim-sheet',({box,rod,tube})=>{
    box(0,0,0,.483,.024,.53,paper);
    // 앞면 손글씨와 뒤쪽 반원 도장이 같은 인화지의 반대 면에 있다.
    for(let j=0;j<3;j++)for(let k=0;k<6-j;k++){
      const x=k*.056-.19,z=j*.106-.116;
      rod(x,.019,z,x+.044,.019,z+(k%2?.029:-.024),.018,blue);
    }
    tube(0,-.021,.067,.18,.014,.18,red);
    box(0,-.037,.017,.20,.017,.116,paper);
    for(let i=0;i<5;i++){
      const a=(i-2)*.641,x=Math.sin(a),z=Math.cos(a);
      rod(.112*x,-.021,.067+.112*z,.16*x,-.021,.067+.16*z,.022,red,'lit');
    }
  });
}
function animate(group,q,map,s,time,dt){
  group.visible=!!q;if(!q)return;
  const leaf=group.getObjectByName('claim-sheet'),u=group.userData;
  const turned=q.stage>=4?1:0;
  const t=u.t=Math.min(turned,(u.t??turned)+dt*1.7),a=Math.PI*t*t*(3-2*t);
  leaf.position.set(6.561,.907+Math.sin(a)*.294,9);
  leaf.rotation.x=a;
}
export const floorClaim={key:'4-1',focus:'A',label:'분실물 방송대',extra:32,start,view,act,frame,hide,height,grip,draw,build,animate};
