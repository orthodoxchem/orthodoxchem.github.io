// 5-6 F. 옥상 문에 멎은 모종 운반대. 종이띠를 잡아당기지 않고 젖은 짐을 걷어 낸다.
const PI=Math.PI,ink=0x203543,metal=0x799a9d,wood=0xb17442,slat=0xe5b773,ivory=0xfff6d8,
  orange=0xff702e,navy=0x1e617b,blue=0x57cde9,mint=0x76ffcf,yellow=0xffcc23;
const start=(map,s,history)=>({stage:0,pond:history?.['5-2']?.fact||'',way:'',done:false});
function east(q,s){
  if(q.way)return q.way==='hook';
  return s.z===1&&s.x!==13?s.x>13:q.pond==='ice';
}
const focus=(q,s)=>13+(east(q,s)?1:-1)*[0,2,1,0][q.stage];
const hand=x=>[x,[.697,.718,.82,.771,.799][x-11],.718];
function cast(q){
  const ri={id:1,x:q.stage?13.913:13.712,z:.066,angle:-1.05};
  if(!q.stage)Object.assign(ri,{work:'cover',target:[13.497,.84,.288]});
  else Object.assign(ri,{angle:-.427,work:"cover",target:[13.833,.786,.316]});
  const min={id:13,x:14.595,z:.021,angle:0,work:'cover',target:[14.428,.829,.289]};
  const dy={id:22,x:11.566,z:.02,angle:0,work:'team',target:[11.568,.824,.293]};
  return [dy,min,ri];
}
function view(q,map,s){
  const x=focus(q,s),right=east(q,s),here=s.z===1&&s.x===x;
  const v={point:[x,1],balance:here,face:0,actors:cast(q)};
  if(!q.stage)return {...v,marker:'운반대',title:'리안 대신 짐끈 받치기',meter:'짐 아래 종이띠',prompt:'젖은 끈 띄우기',
    hint:here?'민서 “당기지 마! 우산에 묶인 종이까지 찢어져.” 리안 “내가 좀 들어 줄게.”':
      '옥상 문에서 운반대가 턱에 걸렸다. 기울어진 짐 두 개가 우산의 종이띠를 누르고 있다.'};
  if(q.stage===1)return {...v,marker:right?'우산 고리':'도윤 옆',title:'도윤이나 민서 쪽에서 짐 풀기',
    meter:right?'민서와 고정':'도윤에게 넘기기',prompt:right?'우산 고리 걸기':'주황 가방부터 띄우기',
    hint:here?right?'민서 “이 고리에 걸면 우산 안 날아가. 끈은 내가 잡을게.”':
      '도윤 “주황색부터 하나씩 넘겨. 내가 양손으로 받을게.”':
      '왼쪽 도윤에게 짐을 하나씩 띄워 보내거나, 오른쪽 민서와 우산부터 고정하자.'};
  if(q.stage===2)return {...v,marker:right?'파란 끈':'파란 가방',title:right?'민서와 짐끈 당기기':'도윤에게 둘째 가방 넘기기',
    meter:right?'우산 고정':'주황 가방 도착',prompt:right?'짐끈만 당기기':'파란 가방 띄우기',
    hint:here?right?'민서 “종이는 안 딸려 와. 겨울아, 파란 끈만!”':'도윤 “받았어. 이제 파란 거!”':
      right?'민서가 오른손으로 우산을 잡았다. 파란 짐끈 끝으로 한 칸 다가가자.':
      '주황 가방이 빠졌다. 옆으로 한 칸 가면 두 번째 손잡이도 보인다.'};
  return {...v,title:'끈 밑에서 종이띠 빼기',marker:'종이띠',meter:'바람이 부는 쪽',prompt:'종이띠 펼치기',
    hint:here?'리안 “저 끝 좀 봐. 수신대랑 같은 쪽으로 흔들려.”':
      '도윤이 두 가방을 모두 받았다. 빈 운반대 가운데에 걸린 종이띠가 보인다.'};
}
function act(q,map,s){
  if(!q.stage){
    q.stage=1;
    return {msg:q.pond==='ice'?'겨울 “아까도 내가 부탁해서 더 얼렸잖아. 리안아, 이제 놓아도 돼.”':
      q.pond==='handle'?'겨울 “연못에서 발판도 띄웠잖아. 리안아, 이건 내가 들게.”':
      '겨울 “내가 띄웠어. 리안아, 손난로부터 잡아.”',done:false};
  }
  if(q.stage===1){
    q.way=east(q,s)?'hook':'lift';q.stage++;
    return {msg:q.way==='hook'?'딸깍. 민서가 우산을 고리에 걸었다. 짐끈이 종이띠에서 떨어졌다.':
      '주황 가방이 먼저 떠올랐다. 도윤이 손잡이를 잡고 천천히 내렸다.',done:false};
  }
  if(q.stage===2){
    q.stage=3;
    return {msg:q.way==='hook'?'당긴 끈을 따라 짐이 미끄러졌다. 도윤이 두 가방을 받아 세웠다.':
      '파란 가방도 도윤 옆에 내려앉았다. 민서가 우산을 세웠다.',done:false};
  }
  q.done=true;
  return {msg:'찢어지지 않았다. 민서가 우산을 들자 종이띠가 펄럭였다.',done:true};
}
function grip(q,map,s){
  return s.z===1&&s.x===focus(q,s)?{hero:hand(s.x)}:null;
}
function frame(cam,map,s,ratio){
  if((s.floor?.focus!=='F'&&!(s.solvedFloor?.focus==='F'&&s.x===13))||s.z!==1||s.x<11||s.x>15||s.dir!==0)return;
  const dx=[.161,-.086,.248,.023,-.097][s.x-11];
  cam.position.set(s.x+dx,1.16,1.412);
  cam.fov=ratio<.68?102:ratio>1.9?97:87;
  cam.rotation.set(ratio>1.9?-.243:-.345,0,0,'YXZ');
}

function draw(b,ground,map,s,q){
  const {box,rod,tube,light}=b;
  // 난간과 화물 경사로의 고무 턱
  box(13,.068,.046,5.96,.159,.867,metal);
  for(const x of [10.32,12,13.55,15.68])box(x,.71,-.31,.042,1.17,.048,ink);
  for(const y of [.612,1.24])rod(10.32,y,-.31,15.68,y,-.31,.038,metal);
  for(let i=0;i<8;i++)box(12.041,.17+i*.006,-.221+i*.083,.135,.032,.077,i%2?yellow:ink);
  // 운반대와 옆에 이어 댄 받침. 왼쪽 짐받이 쪽으로 한쪽씩 내려놓는다.
  for(const x of [10.84,11.855,12.313,13.525]){
    for(const z of [.228,.545]){
      tube(x,.268,z,.179,.067,.179,ink,0,0,PI/2);
      tube(x,.268,z+.03,.103,.032,.103,metal,0,0,PI/2);
      box(x,.365,z,.067,.142,.036,ink);
    }
  }
  box(12.186,.398,.391,3.108,.076,.427,wood);
  for(let i=0;i<9;i++){
    const x=10.813+i*.342;
    box(x,.463,.391,.327,.061,.439,slat);
    box(x,.478,.56,.049,.036,.047,metal);
  }
  for(const z of [.167,.62])box(12.179,.454,z,3.051,.125,.04,ink);
  for(const x of [10.671,13.648]){
    box(x,.617,.211,.066,.41,.067,metal);
    box(x,.617,.593,.066,.41,.067,metal);
    rod(x,.823,.21,x,.823,.601,.043,ink);
  }
  // 도윤은 앞이 막힌 곳에서 두 손으로 받아 준다.
  rod(11.397,.824,.274,11.734,.824,.274,.039,slat);
  for(const x of [11.397,11.734])rod(x,.824,.274,x,.457,.192,.027,metal);
  // 민서 쪽 고리. 우산을 걸면 긴 끈만 남는다.
  const tied=q.way==='hook';
  rod(15,.15,.561,15,.809,.561,.059,metal);
  rod(15,.811,.56,14.774,.811,.56,.044,metal);
  rod(14.774,.811,.56,14.774,.918,.56,.041,tied?mint:yellow);
  if(tied){
    rod(14.42,.843,.275,14.774,.854,.543,.029,ink);
    // 고정 고리를 한 바퀴 돌아온 줄을 오른쪽에서 당기면 짐받이는 왼쪽으로 온다.
    tube(10.724,.542,.681,.147,.075,.147,metal,0,0,PI/2);
    rod(10.724,.474,.67,13.641,.474,.67,.022,blue);
    rod(13.641,.474,.67,14,.771,.72,.022,blue);
  }
  rod(14.422,.793,.275,14.32,q.stage?.856:.755,.634,.013,ivory);
  const y=q.stage?.889:.749;
  if(q.stage<3){
    rod(14,.771,.72,13.675,y,.652,.025,blue);
    if(q.stage<2)rod(13.675,y,.652,12.358,y,.649,.024,blue);
    else if(!tied)rod(13.675,y,.652,12.972,y,.649,.024,blue);
    if(!q.stage)rod(13.497,.84,.269,13.675,y,.652,.029,blue);
  }else{
    rod(14,.771,.72,13.727,.19,.62,.024,blue);
    for(let i=0;i<4;i++)tube(13.776,.185+.019*i,.512,.176,.018,.109,blue);
  }
  for(const x of [11,12,13,14,15]){
    const [,h,z]=hand(x),hot=!q.done&&x===focus(q,s),c=hot?mint:x===14?blue:yellow;
    for(const d of [-1,1])rod(x+d*.116,h,z+.038,x+d*.116,x<14?.454:.16,.58,.018,ink);
    rod(x-.121,h+.019,z+.038,x+.121,h+.019,z+.038,.036,c);
    if(hot)light(x,h+.069,z+.014,.134,.014,.02,ivory);
  }
  if(!q.stage)box(13.627,.691,-.017,.129,.157,.067,orange,.201);
  if(q.stage){
    // 손난로는 장갑을 낀 쪽에 대고, 짐끈을 잡지 않는다.
    box(13.833,.786,.316,.133,.171,.079,orange,.201);
    box(13.834,.803,.359,.089,.034,.007,ivory,.201);
  }
}
function build(b,part){
  for(const k of [0,1]){
    part('roof-bag'+k,bag=>{
      const c=k?navy:orange,d=k?blue:ivory;
      bag.box(0,0,0,.422,.421,.289,c);
      bag.box(0,-.064,.154,.35,.196,.062,c);
      bag.box(0,.022,.193,.318,.016,.012,ink);
      for(const i of [-1,1]){
        bag.box(i*.132,0,.183,.034,.403,.03,ink);
        bag.box(i*.072,.252,0,.028,.11,.043,d);
      }
      bag.box(0,.299,0,.178,.034,.043,d);
      bag.box(-.037,-.094,.191,.116,.065,.019,d);
    });
  }
  part('roof-umbrella',u=>{
    u.rod(0,-.117,0,0,.927,-.577,.024,metal);
    u.rod(0,-.088,0,0,.121,0,.037,wood);
    u.cone(0,.79,-.577,.967,.282,.888,yellow);
    for(let j=0;j<10;j++){
      const a=PI*j/5,x=.48*Math.cos(a),z=.44*Math.sin(a);
      u.rod(0,.916,-.577,x,.65,z-.577,.014,slat);
      u.rod(x,.647,z-.577,.477*Math.cos(a+PI/5),.647,.439*Math.sin(a+PI/5)-.577,.018,yellow);
    }
    u.box(0,.947,-.577,.028,.069,.028,ink);
  });
  part('roof-pull',p=>{
    p.rod(0,0,0,1,0,0,.022,blue);
  });
  part('roof-ribbon',p=>{
    p.box(-.561,0,0,1.136,.094,.012,ivory);
    for(let j=0;j<4;j++)p.box(-1.036+.017*Math.cos(j*PI/2),.018*Math.sin(j*PI/2),.011,.03,.029,.007,orange);
    for(let i=0;i<5;i++)p.box(-.94+i*.071,0,.009,.047,.042,.009,ink);
  });
}
function animate(group,q,map,s,t,dt,playing){
  group.visible=!!q;
  const v=group.userData;
  if(!q){v.stage=-1;return;}
  const start=v.stage==null||v.stage<0||q.stage<v.stage;
  const to=(k,n,r=5)=>v[k]=start?n:v[k]+Math.sign(n-v[k])*Math.min(Math.abs(n-v[k]),playing?dt*r:0);
  const rise=to('rise',q.stage?1:0);
  const open=to('open',q.stage>=2?1:0,3.3),free=to('free',q.done?1:0,2.9);
  const bag=k=>group.getObjectByName('roof-bag'+k);
  const tie=q.way==='hook';
  // 줄을 잡아당기면 짐받이로 미끄러진다. 띄우면 한 가방씩 턱을 넘어간다.
  for(let k=0;k<2;k++){
    const moving=q.stage>=3||!tie&&k===0&&q.stage===2;
    const u=to('bag'+k,moving?1:0,tie?2.11:2.16);
    const item=bag(k),wave=Math.sin(PI*u);
    item.position.set(12.647+.606*k-(1.612-.017*k)*u,.707+(tie?.031:.392)*wave,.419+.062*wave);
    item.rotation.z=(1-rise)*-.182+wave*(k?-.093:.093);
  }
  const pull=group.getObjectByName('roof-pull');
  pull.visible=tie;
  pull.position.set(10.724,.609,.668);
  pull.scale.x=bag(1).position.x-10.724;
  const u=group.getObjectByName('roof-umbrella'),p=group.getObjectByName('roof-ribbon');
  u.position.set(14.422,.815,.274);
  u.rotation.z=.113*(1-open)+(.076-.049*open)*Math.sin(t*3.89);
  p.position.set(14.32,.755+.101*rise,.634);
  const clear=to('clear',q.stage>=3?1:0,2.11);
  p.scale.x=1+.251*clear;
  p.rotation.y=.086*clear;
  p.rotation.z=.06-.132*rise+.081*clear-free*(.082+.064*Math.sin(t*4.92));
  v.stage=q.stage;
  if(q.done&&s.x>=11&&s.x<=15&&s.z===1)return {actors:cast(q)};
}
export const floorRoof={key:'5-6',focus:'F',label:'리안',extra:14,start,view,act,frame,grip,
  hide:(x,z)=>z<=1&&x>=10&&x<=15,draw,build,animate};
