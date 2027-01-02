// 7-5. 물받이를 돌려 시야를 걷고, 움직이는 환기창과 고정 유리에 남은 손그림을 구분한다.
import {replace} from './fieldRoute.js';
const PI=Math.PI,black=0x172e41,metal=0x637f91,teal=0x347886,white=0xffefcc,
  yellow=0xffce36,water=0x79dcfa,mint=0x61f4cf,copper=0xbc6435;
const period=2.86;
const timer=[14,1],motor=[15,3],front=[15,1],edge=[15,2];
const at=(s,[x,z])=>s.x===x&&s.z===z;
const point=q=>[q.side?motor:timer,q.side?timer:motor,front,edge][q.stage];
function start(map,s,history){
  const record=history?.['7-2']?.fact;
  return {stage:0,side:record==='pierLane',board:record==='pierBoard',done:false};
}
function view(q,map,s){
  const dest=point(q),here=at(s,dest),east=dest!==timer;
  const common={point:dest,face:east?1:0,balance:here,showHero:q.stage<2&&here};
  if(q.stage<2){
    const device=east?'모터':'시계';
    const memory=q.side?'방송에서 들은 옆문 쪽이다. 저 너머에서 위잉 소리가 나.':
      q.board?'구조판 보관함 안내가 생각났다. 접이식 발판의 손잡이는 시계 밑에 있다.':
      '물받이 옆에 시계가 있다. 전망대에서 본 창은 누가 연 걸까?';
    const clue=east?'도윤 “창틀 옆에 모터가 있어. 저 선이 어디까지 가는지 보자.”':
      '민서 “시곗바늘이 흰 선에 닿을 때마다 저쪽에서 소리가 나.”';
    return {...common,marker:device+' 옆 손잡이',title:!q.stage?'유리 회랑의 '+device+' 살피기':'전선을 따라 '+device+' 쪽으로',
      hint:here?(!q.stage?clue:'겨울 “아까 비운 통이 여기 있어. 물받이를 이쪽으로 돌릴게.”'):
        !q.stage?memory:'내린 발판을 건너자. 노란 전선이 창 모서리를 돌아간다.',
      prompt:!q.stage?'점검 발판 내리기':'물받이 돌리기',
      meter:!q.stage?'빗물에 가린 창':'연결된 발판'};
  }
  if(q.stage===2)return {...common,marker:'환기창',title:'창이 열리는 순간 지켜보기',
    hint:here?'도윤 “우린 손 떼고 있자. 시계랑 모터가 같이 움직이나 봐.”':'빗물이 옆으로 빠진다. 창 정면에 서서 움직임을 보자.',
    listen:here,wait:!here?'창 정면으로 가자.':'동쪽 창을 보자. 바늘이 흰 선으로 돌아올 때까지.',
    prompt:'민서의 우산 접어 보기',meter:'창에 비친 노란색'};
  return {...common,marker:'옆 유리',title:'옆에서 노란 선 확인하기',
    hint:here?'민서 “내 우산은 접었는데… 저 안쪽에 손가락으로 쓱 문지른 자국 보여?”':
      '민서 “내 우산이 비친 줄 알았어. 옆에서 같이 볼래?”',
    prompt:'유리 안쪽 살피기',meter:'닫힌 창 옆 노란 선'};
}
function act(q,map,s){
  if(q.done||s.lost||s.done||s.focus!=='A'||!at(s,point(q)))return null;
  if(!q.stage){
    const [x,z]=edge;
    if(s.tiles[z][x]==='#'){replace(s,x,z,'.');s.repairs[x+','+z]='trace';}
    q.stage++;
    return {done:false,msg:q.side?'모터의 전선이 시계까지 이어진다. 점검 발판이 내려왔다.':
      '시계에서 나온 전선이 모서리를 돈다. 발판 건너편에서 모터 소리가 난다.'};
  }
  if(q.stage===1){
    q.stage++;
    return {done:false,msg:'빗물이 옆으로 빠진다. 민서가 온실에서 가져온 우산을 펼쳤다.'};
  }
  if(q.stage===2){
    q.stage++;
    return {done:false,msg:'겨울 “창을 여는 건 환기 모터였구나. 저 노란 건 왜 안 사라지지?”'};
  }
  q.done=true;
  const memory='시곗바늘이 흰 선에 닿자 환기창이 저절로 열렸다. 옆 유리 안쪽에는 누군가 노란 우산을 그려 놨다.';
  return {done:true,msg:'창틀은 움직여도 우산은 그대로였다. 안쪽에 노란 물감이 묻은 손자국이 있다.',
    evidence:{fact:'vent',text:'환기 모터가 창을 올린다. 노란 우산은 유리 안쪽에 남긴 손그림이다.',memory}};
}
function grip(q,map,s){
  if(q.stage>=2||!at(s,point(q)))return null;
  return {hero:point(q)===timer?[14,.80,.706]:[15.304,.795,3]};
}
function hide(x,z){return x===15&&z===2||x===16&&z>=1&&z<=3||z===0&&x>=13&&x<=15;}
function draw(b,ground,map,s,q){
  const {box,light,rod,tube,part}=b;
  // 북쪽 회랑 끝. 시계 아래부터 모터 아래까지 같은 노란 선을 따라간다.
  box(14.47,.816,.317,2.45,1.98,.142,black);
  for(const x of [13.49,14.67,15.56])box(x,.78,.417,.057,2.10,.115,metal);
  for(const z of [.53,1.52,2.39,3.43])box(15.69,.84,z,.141,2.31,.081,metal);
  box(15.87,.837,1.97,.068,2.28,2.97,black);
  box(15.69,2,1.978,.211,.153,3.061,teal);
  box(15.69,.494,1.978,.211,.101,3.061,teal);
  part('box',15.686,1.038,1.02,.035,.939,.862,water,0,0,0,'glass');
  box(14,1.243,.473,.807,.797,.114,teal);
  tube(14,1.265,.556,.665,.062,.665,black,0,0,PI/2);
  for(let j=0;j<12;j++){
    const a=j*PI/6;
    light(14+.256*Math.sin(a),1.265+.256*Math.cos(a),.596,.023,j?.048:.108,.014,j?metal:white,-a);
  }
  light(14,1.619,.601,.071,.053,.037,white);
  for(const d of [-1,1]){
    light(13.66,.88+d*.046,.563,.158,.047,.02,yellow,.64);
    light(15.586,.91+d*.046,3.253,.024,.049,.152,yellow,0,0,-.67);
  }
  // 7-2의 두 관찰 지점. 시계 밑과 모터 밑의 레버는 같은 걸쇠와 물받이에 연결된다.
  for(const d of [-1,1]){
    rod(14+d*.146,.81,.475,14+d*.146,.8,.697,.036,metal);
    rod(15.61,.79,3+d*.146,15.298,.795,3+d*.146,.036,metal);
  }
  rod(13.854,.80,.694,14.146,.80,.694,.052,yellow);
  rod(15.298,.795,2.854,15.298,.795,3.146,.052,yellow);
  rod(14.32,1.398,.56,15.592,1.398,.56,.027,yellow);
  rod(15.592,1.398,.56,15.592,1.398,2.784,.027,yellow);
  rod(15.592,1.398,2.784,15.592,1.127,2.784,.027,yellow);
  // 동쪽 회랑의 송풍기와 유리 레일.
  box(15.695,1.126,2.819,.123,.706,.803,teal);
  tube(15.605,1.122,2.795,.568,.083,.568,black,PI/2);
  for(const side of [-1,1])box(15.566,1.215,1.96+side*.431,.065,1.577,.041,white);
  // 점검발판을 내리기 전에는 물길만 보인다. 내려간 뒤에도 본래 장애물의 양쪽 벽은 유지한다.
  for(const d of [-1,1])box(15+d*.458,.036,2,.062,.238,.981,metal);
  box(15,-.083,2,.865,.08,.996,teal);
  // 빗물 저장통과 비어 있는 유도관.
  box(15.75,.137,3.494,.677,.65,.622,metal);
  box(15.75,.476,3.494,.71,.084,.68,teal);
  tube(15.75,.916,3.494,.121,.91,.121,black);
  rod(15.747,1.323,3.49,15.45,1.58,3.214,.107,teal);
  // 고정 유리 뒤에 그린 우산. 물감이 갈라진 두 획, 곡선 손잡이와 번진 지문.
  const ink=0xffce34;
  const stroke=(a,h,c,k,r=.021)=>rod(15.72,h,a,15.72,k,c,r,ink,'lit');
  for(let j=0;j<12;j++){
    const a=PI*j/12,v=PI*(j+1)/12;
    stroke(1.03-.309*Math.cos(a),1.037+.222*Math.sin(a),1.03-.309*Math.cos(v),1.037+.222*Math.sin(v));
  }
  for(let i=0;i<3;i++){
    const z=.72+i*.206;stroke(z,1.037,z+.098,1.101);stroke(z+.098,1.101,z+.206,1.037);
  }
  stroke(1.032,1.302,1.032,.796);stroke(1.032,.796,.998,.751);stroke(.998,.751,.931,.757);stroke(.931,.757,.917,.814);
  for(let i=0;i<4;i++)stroke(1.204+i*.027,.828,1.256+i*.024,.907+Math.sin(i)*.017,.015);
  b.rock(15.72,.821,1.233,.019,.089,.084,ink);
}
function build(b,part){
  part('vent-door',t=>{
    t.box(0,.467,0,.883,.922,.075,metal);
    for(let j=0;j<6;j++)t.box(0,.088+j*.15,0,.831,.043,.106,j%2?teal:black);
    for(const d of [-1,1])t.light(d*.39,.45,0,.031,.84,.112,yellow);
  });
  part('vent-dial',t=>{
    t.light(0,.117,0,.034,.251,.018,white);t.rock(0,0,0,.086,.08,.053,copper);
  });
  part('vent-on',t=>{
    t.light(14.368,1.402,.582,.09,.074,.045,mint);
    t.light(15.53,1.381,2.785,.063,.073,.084,mint);
  });
  part('vent-fan',t=>{
    for(let i=0;i<4;i++){
      const a=i*PI/2;
      t.box(0,.133*Math.cos(a),.133*Math.sin(a),.064,.211,.086,i?white:yellow,0,0,a+.29);
    }
    t.tube(0,0,0,.113,.09,.113,copper,PI/2);
  });
  part('vent-pane',t=>{
    t.part('box',0,0,0,.025,.865,.791,water,0,0,0,'glass');
    for(const d of [-1,1]){
      t.box(0,d*.427,0,.092,.048,.826,white);
      t.box(0,0,d*.393,.094,.876,.045,metal);
    }
    t.box(-.053,-.354,0,.055,.074,.222,copper);
    for(let j=0;j<5;j++)t.box(0,.041+.067*j,.451,.064,.035,.06,copper);
  });
  part('vent-stream',t=>{
    for(let i=0;i<7;i++){
      const z=.69+i*.256;
      t.part('box',0,.63,z,.047,1.92,.23,water,0,0,0,'glass');
      t.rod(-.015,1.6,z-.04,-.015,.033,z+.011,.043,water);
    }
  });
  for(let i=0;i<5;i++)part('vent-drop'+i,t=>{
    for(let j=0;j<3;j++)t.light(0,0,.748+i*.112+j*.556,.025,.139,.023,white);
  });
  part('vent-drain',t=>t.box(0,0,1.329,.231,.141,2.659,teal));
  part('vent-rain',t=>t.rod(15.48,1.601,3.22,15.721,1.35,3.467,.068,water));
  part('vent-parasol',t=>{
    t.tube(0,.181,0,.026,.772,.026,metal);
    t.cone(0,.529,0,.73,.202,.73,yellow);
    for(let j=0;j<8;j++){
      const a=j*PI/4;
      t.rod(0,.631,0,.34*Math.cos(a),.428,.34*Math.sin(a),.013,white);
    }
  });
  part('vent-folded',t=>{
    t.tube(0,.064,0,.022,.498,.022,metal);
    t.cone(0,.298,0,.121,.515,.121,yellow);
    t.tube(0,.204,0,.124,.046,.124,copper);
  });
}
const smooth=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u);};
function busy(group,q){
  const u=group.userData;
  return !q.done&&q.stage===2&&(u.stage!==q.stage||!u.watched);
}
function animate(group,q,map,s,time,dt,playing){
  group.visible=!!q;
  const u=group.userData;
  if(!q){u.stage=-1;u.watched=false;return;}
  const el=name=>group.getObjectByName('vent-'+name);
  const here=at(s,point(q)),watch=playing&&here&&q.stage===2&&!q.done&&(s.mode!=='first'||s.dir===1);
  if(u.stage!==q.stage){
    const reset=u.stage===undefined||u.stage<0||u.stage>q.stage;
    u.stage=q.stage;u.exposure=0;u.mark=-1;
    if(reset){u.t=0;u.hinge=q.stage?1:0;u.drain=q.stage>=2?1:0;}
    u.watched=q.stage>2;
  }
  if(playing) {
    const delta=Math.min(dt,.09);
    u.hinge=Math.min(+!!q.stage,u.hinge+delta*3.85);
    u.drain=Math.min(+(q.stage>=2),u.drain+delta*1.94);
    // 손잡이를 놓거나 위치를 바꿔도 자동창은 돌던 주기를 그대로 이어 간다.
    u.t+=delta;
    if(watch)u.exposure+=delta;
  }
  const gate=el('door'),drain=el('drain');
  gate.position.set(15,.103,q.side?2.467:1.533);
  gate.rotation.x=(q.side?-1:1)*PI/2*smooth(u.hinge);
  drain.position.set(15.455,1.591,.563);
  drain.rotation.y=.469*(1-smooth(u.drain));
  const stream=el('stream');
  stream.position.set(15.48,.038,0);
  stream.scale.y=Math.max(.006,1-smooth(u.drain));stream.visible=u.drain<1;
  el('rain').visible=u.drain>.58;
  for(let j=0;j<5;j++){
    const drop=el('drop'+j);
    drop.visible=stream.visible;
    drop.position.set(15.421,.147+(1-(time*1.96+.227*j)%1)*1.346*stream.scale.y,0);
  }
  // 시곗바늘과 환기 모터, 수직 레일을 같은 주기로 묶는다. 창 관찰은 한 번만 끝까지 보면 된다.
  const t=u.t%period;
  const lift=smooth((t-.368)/.741)-smooth((t-1.54)/.776);
  const dial=el('dial'),fan=el('fan'),pane=el('pane');
  dial.position.set(14,1.265,.632);
  dial.rotation.z=-2*PI*(t-.364)/period;
  fan.position.set(15.53,1.122,2.795);
  fan.rotation.x=(smooth((t-.368)/.741)-smooth((t-1.54)/.776))*2*PI;
  pane.position.set(15.569,.994+.614*lift,1.963);
  el('on').visible=t>.34&&t<2.304;
  const near=!q.done&&q.stage>=2&&s.x===15&&s.z<=2;
  if(u.fold===undefined||q.stage<3)u.fold=0;
  else if(playing)u.fold=Math.min(1,u.fold+dt*2.48);
  const folded=smooth(u.fold);
  const umbrella=el('parasol'),closed=el('folded');
  umbrella.visible=near&&folded<1;closed.visible=near&&folded===1;
  const target=[14.26,.829,1.535];
  umbrella.position.set(...target);closed.position.set(...target);
  umbrella.rotation.x=-.36+1.49*folded;
  umbrella.scale.set(1-.85*folded,1-.12*folded,1-.85*folded);
  closed.rotation.x=1.13;
  const actors=near?[{id:13,x:13.989,z:1.353,angle:1.334,work:'cover',target}]:[];
  if(!watch)return {actors,caption:''};
  if(u.exposure>=period)u.watched=true;
  const n=t<.36?0:t<1.14?1:t<1.55?2:t<2.31?3:4;
  const caption=u.watched?'한 바퀴 뒤에도 노란 선은 그대로다.':
    ['시곗바늘이 흰 선에 다가간다.','위잉 · 모터가 돌고 창이 올라간다.','창틀 아래가 비어 있다.','모터가 거꾸로 돈다.','탁 · 창이 닫혔다.'][n];
  const sound=!u.watched&&n!==u.mark?['mtick','whoosh','','','clunk'][n]:'';
  u.mark=n;
  return {actors,caption,sound};
}
function detail(cam,group,s,ratio){
  const q=s.floor?.q;
  if(!q||s.focus!=='A'||!at(s,point(q))||s.mode==='over'&&s.lookAway||s.mode==='first'&&s.lookAway&&s.dir!==s.floor.face)return false;
  const side=point(q)===motor;
  const wide=q.stage===2,angle=q.stage===3;
  cam.aspect=ratio;
  const dx=wide?3:angle?2.04:2.14;
  const dz=wide?2.78:angle?1.43:side?1.27:2.07;
  const x=wide?15.11:angle?15.19:side?15.39:14.34;
  const z=wide?1.74:angle?1.284:side?2.793:.702;
  const rx=side||wide||angle?dx:1.83;
  const depth=Math.hypot(rx,dz);
  cam.fov=Math.max(wide?36:42,Math.atan((wide?2.18:angle?1.49:1.47)/(depth*ratio))*360/PI);
  cam.position.set(x-rx,wide?2.21:angle?1.451:1.78,z+dz);
  cam.lookAt(x,wide?1.048:.983,z);
  return true;
}
export const floorVent={key:'7-5',focus:'A',label:'환기창',extra:13,start,view,act,
  grip,draw,hide,build,animate,busy,detail};
