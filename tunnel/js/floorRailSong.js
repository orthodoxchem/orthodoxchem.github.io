// 동백 2호 승선구. 같은 시간축으로 난간 고리, 식당 쪽 종이띠와 네 박자를 움직인다.
const hub=5,cabin=4,dining=6;
const at=(s,z)=>s.x===9&&s.z===z;
const ink=0x172e42,blue=0x235671,steel=0x708ba0,slate=0x506b7c,mint=0x68efc9,
      sand=0xffbc4d,cream=0xfff2ca,apricot=0xff8955;
const start=()=>({stage:0,first:0,done:false});
const other=z=>z===cabin?dining:cabin;
const goal=(q,s)=>!q.stage?hub:q.first?other(q.first):at(s,dining)?dining:cabin;
function team(q,t=1){
  const release=q.stage===0?0:Math.min(1,t/.32);
  const doy={id:22,x:9.443,z:4.562,angle:-.28};
  const min={id:13,x:9.436,z:5.464,angle:-2.13};
  if(release<1)Object.assign(doy,{work:'cover',target:[9.306-.078*release,.929-.219*release,4.792-.149*release]});
  if(release===1){
    const touch=Math.min(1,Math.max(0,t-.32)/.29);
    Object.assign(min,{work:'cover',target:[9.225+.081*touch,.696+.233*touch,5.338-.123*touch]});
  }
  return [doy,min];
}
function view(q,map,s){
  const z=goal(q,s),near=at(s,z),choice=q.stage===1&&at(s,hub);
  const common={point:[9,z],face:1,actors:team(q),balance:near||choice,listen:near||choice,
    wait:'손을 놓은 뒤에도 고리가 떨리는지 보자.',holdForReply:choice};
  if(!q.stage)return {...common,title:'도윤과 난간의 떨림 확인하기',marker:'난간 고리',
    prompt:'도윤과 함께 손 떼기',meter:'달그락거리는 고리',
    hint:near?'도윤 “이젠 다 건넜는데… 나 아직도 손이 떨려?” 민서 “잠깐 놔 봐. 저 고리 좀 보게.”':
      '발판에서 마지막으로 건넌 도윤이 손을 펴지 못한다. 난간을 같이 잡아 보자.'};
  const food=z===dining;
  if(choice){
    const labels=['앞 선실 · 뒤 식당','왼쪽 선실 · 오른쪽 식당','뒤 선실 · 앞 식당','오른쪽 선실 · 왼쪽 식당'];
    return {...common,title:'두 환기구에서 박자 비교하기',marker:'선실 쪽',prompt:'종이띠 보기',
      meter:'↑ 선실 · ↓ 식당',bearings:labels,
      hint:'민서 “내 손에도 와. 양쪽 환기구에 달린 종이띠 좀 봐 줄래?”'};
  }
  const title=food?'식당 쪽 종이띠 살피기':'선실 쪽 종이띠 살피기';
  return {...common,title,marker:food?'식당 쪽':'선실 쪽',prompt:'종이띠 움직임 확인',
    meter:food?'식당 · 접시 그림':'선실 · 침대 그림',
    hint:near?'환기구에 매단 종이띠가 고리와 같은 박자로 떨리는지 보자.':
      q.first?'겨울 “반대쪽도 들어 보고 올게. 도윤아, 넌 손 좀 펴고 있어.”':
      '난간 앞에서 북쪽 선실과 남쪽 식당 중 어느 쪽을 먼저 봐도 돼.'};
}
function act(q,map,s){
  const z=goal(q,s);
  if(q.done||s.focus!=='B'||s.done||s.lost||!at(s,z))return {done:false,msg:''};
  if(!q.stage){q.stage=1;return {done:false,quiet:true,msg:'도윤과 내가 난간에서 손을 뗐다.'};}
  if(!q.first){
    q.first=z;q.stage=2;
    return {done:false,msg:z===cabin?'선실 쪽 종이띠는 가만히 있다. 식당 쪽은 어떨까?':
      '식당 쪽 종이띠가 고리와 같은 박자로 떤다. 선실 쪽도 확인하자.'};
  }
  q.stage=3;q.done=true;
  const memory='선실 쪽은 조용했다. 식당 쪽 종이띠만 난간 고리와 같은 박자로 떨렸다.';
  const reply='민서 “도윤아, 네가 놔도 똑같지? 식당에서 들려. 누가 틀어 놓은 걸까?” 도윤이 쥐고 있던 손을 폈다.';
  return {done:true,msg:memory+' '+reply,evidence:{fact:'galleyBeat',first:q.first===cabin?'cabin':'dining',text:reply,memory}};
}
function hide(x,z){return (x===9||x===10)&&z>=4&&z<=6;}
function height(x,z){if(hide(x,z))return .176;}
function draw(b){
  const {box,light,rod}=b;
  box(9.5,-.116,5,1.991,.556,2.995,blue);
  for(let i=0;i<15;i++){
    box(9,.166,3.602+i*.2,.991,.02,.194,i%2?0xb58357:0xc79161);
    if(i%2===0)light(8.587,.179,3.602+i*.2,.038,.007,.073,cream);
  }
  box(10.175,.794,5,.604,1.591,2.989,ink);
  for(const z of [cabin,dining]){
    const color=z===cabin?mint:sand;
    // 접시와 포크, 침대. 방향을 돌려도 같은 문양이 드러난다.
    box(9.829,.996,z,.144,1.117,.776,blue);
    box(9.745,1.333,z,.034,.331,.616,ink);
    if(z===cabin){
      light(9.716,1.28,z,.026,.049,.431,color);
      light(9.716,1.355,z-.139,.026,.071,.126,color);
      for(const d of [-1,1])light(9.716,1.296,z+d*.201,.023,d<0?.21:.122,.046,color);
    }else{
      b.part('hoop',9.711,1.338,z-.025,.226,.226,.221,color,0,Math.PI/2,0,'lit');
      light(9.711,1.329,z+.162,.032,.203,.023,color);
      for(const d of [-1,1])light(9.711,1.393,z+.162+d*.026,.031,.061,.014,color);
      light(9.711,1.363,z+.162,.029,.015,.058,color);
    }
    box(9.736,.829,z,.05,.557,.612,ink);
    for(let k=0;k<6;k++)box(9.694,.62+k*.084,z,.073,.034,.556,steel);
    box(9.596,1.128,z,.196,.042,.276,color);
    for(const d of [-1,1])box(9.734,.891,z+d*.374,.126,1.381,.055,steel);
  }
  // 난간은 두 환기구 아래에서 선체와 이어진다.
  for(const z of [3.59,4.53,5.47,6.41]){
    rod(9.306,.201,z,9.306,.929,z,.047,steel);
    rod(9.306,.384,z,9.861,.384,z,.051,steel);
  }
  rod(9.306,.929,3.578,9.306,.929,6.422,.067,cream);
  for(const z of [4.842,5.158]){
    rod(9.306,.929,z,9.391,1.287,z,.031,steel);
  }
  rod(9.391,1.287,4.84,9.391,1.287,5.16,.041,cream);
  box(9.812,1.342,5,.118,.488,.562,blue);
  box(9.732,1.342,5,.052,.394,.458,ink);
  for(let i=0;i<4;i++)box(9.69,1.342,4.854+i*.098,.039,.228,.071,slate);
}
function build(b,part){
  part('rail-ring',p=>{
    p.part('hoop',0,-.1,0,.232,.254,.31,sand,0,Math.PI/2,0,'lit');
    p.box(0,-.202,0,.049,.042,.085,ink);
  });
  for(const z of [cabin,dining])part('paper'+z,p=>{
    p.box(0,-.195,0,.022,.391,.118,cream);
    p.box(0,-.365,0,.025,.05,.119,apricot);
  });
  for(let i=0;i<4;i++)part('rail-dot'+i,p=>p.light(9.662,1.342,4.854+i*.098,.016,.228,.069,mint));
}
function grip(q,map,s){
  if(!q.stage&&at(s,hub))return {hero:[9.296,.93,5]};
}
function busy(group,q){
  const u=group.userData;
  return q.stage===1&&(u.stage===0||u.holding);
}
function animate(group,q,map,s,time,dt,playing){
  const u=group.userData;
  group.visible=!!q;
  if(!q){u.stage=-1;u.holding=false;return;}
  const start=u.stage===0&&q.stage===1;
  const reset=u.stage==null||u.stage<0||u.stage>q.stage;
  if(reset||start){u.t=0;u.beat=-1;u.holding=start&&at(s,hub);}
  u.stage=q.stage;
  const active=s.floor?.focus===s.focus&&s.focus==='B';
  const center=at(s,hub),here=center||at(s,cabin)||at(s,dining);
  if(playing&&active&&here)u.t+=dt;
  if(!center||u.t>=1.82)u.holding=false;
  // 가벼운 고리와 종이띠가 소리에 반응하는 움직임은 작게 잡고, 네 박자를 표시등에도 보인다.
  const t=active?u.t:0;
  const clock=Math.max(0,t-.42),pulse=(clock%2.36),beat=Math.floor(pulse/.337);
  const within=beat===u.beat?pulse-beat*.337:0,level=t>=.42&&beat<4?Math.exp(-12*within):0;
  const part=name=>group.getObjectByName(name);
  const ring=part('rail-ring');ring.position.set(9.391,1.287,5);
  ring.rotation.x=level*.48*Math.cos(within*63);
  for(const z of [cabin,dining]){
    const paper=part('paper'+z);paper.position.set(9.514,1.118,z);
    paper.rotation.z=z===dining?-level*.52:0;
  }
  for(let i=0;i<4;i++)part('rail-dot'+i).visible=t>=.42&&beat<5&&i<=beat;
  const n=level?beat:-1;
  const sound=active&&here&&playing&&n>=0&&n!==u.beat&&!at(s,cabin)?'railNote'+n:'';
  u.beat=n;
  if(!active||!here)return;
  const caption=at(s,cabin)?'선실 · 종이띠가 움직이지 않는다.':
    (center?(q.stage&&t>=.42?t>=.61&&u.holding?'민서 “내 손에도 와.”':'손을 떼도 고리가 떤다.':'고리'):'식당 · 종이띠')+'　'+
     (t<.42||beat>4?'○ ○ ○ ○':['● ○ ○ ○','● ● ○ ○','● ● ● ○','● ● ● ●'][Math.min(3,beat)]);
  return {caption,sound,actors:team(q,u.holding?u.t:1)};
}
function detail(cam,g,s,ratio){
  const q=s.floor?.q;
  if(!q||s.focus!=='B'||s.lookAway||s.x!==9||s.mode==='first'&&s.dir!==1)return false;
  const center=at(s,hub);
  if(!center&&!at(s,goal(q,s)))return false;
  const d=center?1.56:1.26;
  cam.aspect=ratio;
  cam.fov=Math.max(center?51:57,Math.atan((center?.56:.43)/ratio)*360/Math.PI);
  if(s.mode==='first')cam.position.set(9.39-d,center?1.74:1.88,s.z);
  else cam.position.set(8.397,2.631,s.z+.48);
  cam.lookAt(9.451,center?1.159:1.054,s.z);
  return true;
}
export const floorRailSong={key:'7-6',focus:'B',label:'승선구 난간',extra:6,
  start,view,act,hide,height,draw,build,animate,grip,busy,detail};
