// 11-1. 갈림길의 양면 표지. 양 끝 중 한쪽만 읽어도 되고 걸기 전까지 다시 살펴볼 수 있다.
const ink=0x173649,steel=0x64818d,cream=0xfff3cb,amber=0xffbc47,
  teal=0x136677,mint=0x79fff2,danger=0xb8322e,red=0xff7554;
const center=[11,5],up=[9,5],down=[13,5];
const at=(s,p)=>s.x===p[0]&&s.z===p[1];
const side=s=>at(s,up)?-1:at(s,down)?1:0;
const start=(map,s,history,escape,pick)=>({stage:0,first:pick===0?1:-1,side:0,read:[],done:false});
function point(q,s){
  if(q.stage===1){
    const lead=s.z===5&&s.x!==11?Math.sign(s.x-11):q.first;
    return lead<0?up:down;
  }
  if(q.stage===2&&side(s)===-q.side)return q.side>0?up:down;
  return center;
}
function view(q,map,s){
  const p=point(q,s),here=at(s,p),stairs=p===up;
  const min={id:13,x:11.565,z:5.38,angle:-2.71,work:'cover',target:[11.44,.644,5.114]};
  const common={point:p,face:0,actors:[min],balance:here};
  if(!q.stage)return {...common,title:'민서와 떨어진 표지 들기',marker:'기운 표지',
    meter:'아래층 침수',prompt:'표지 들어 보기',
    hint:here?'민서 “낡은 화살표가 잠긴 계단을 가리켜. 이대로면 또 누가 내려가겠어.”':
      '민서 “발자국이 두 갈래야. 가운데 비뚤어진 판부터 같이 들자.”'};
  if(p!==center){
    const mark=stairs?'계단 옆 쪽지':'금지선 위 쪽지';
    return {...common,title:q.side?'반대편 쪽지와 견주기':'갈림길 양쪽 중 한 곳 살피기',marker:mark,
      meter:stairs?'위로 난 발자국':'돌아선 발자국',prompt:mark+' 펴기',
      hint:here?(q.side?'민서 “여긴 뭐라고 써 있어? 이쪽을 보고 표지를 돌려도 돼.”':
        stairs?'난간에 쪽지가 눌어붙었다. 창틀과 안테나가 함께 그려져 있다.':
        '낡은 화살표 끝에서 발길이 돌아 나왔다. 금지선에 쪽지가 감겨 있다.'):
        '왼쪽은 위층 계단, 오른쪽은 송신실 금지선. 발자국을 따라 어느 쪽이든 먼저 살펴보자.'};
  }
  const blue=q.side<0;
  return {...common,title:'다음 사람이 볼 표지 걸기',marker:'표지 고리',
    meter:blue?'위층 안내':'아래층 금지',prompt:blue?'왼쪽 화살표 걸기':'붉은 빗금 걸기',
    hint:here?'민서 “이 면으로 걸까? 바꾸려면 '+(blue?'오른쪽 금지선':'왼쪽 계단')+'까지 두 칸 가서 쪽지를 봐 줘.”':
      '위층 청취실 창가에서 새 송신실을 알려 준다. 중앙 고리에 '+(blue?'위층 화살표':'진입 금지 표시')+'를 걸자.'};
}
function act(q,map,s){
  if(!q.stage){
    q.stage=1;return {msg:'민서 “표지는 내가 들고 있을게. 왼쪽 계단이랑 오른쪽 금지선, 어느 쪽부터 볼래?”',done:false};
  }
  const v=side(s);
  if(v){
    q.stage=2;q.side=v;
    if(!q.read.includes(v))q.read.push(v);
    return {msg:v<0?'‘송신실 이전 안내는 위층 청취실 창가 수신대에서.’ 민서가 위층 화살표를 앞으로 돌렸다.':
      '‘송신실 폐쇄. 이전 장소는 위층 청취실 창가에서 방송.’ 민서가 진입 금지 표시를 앞으로 돌렸다.',done:false};
  }
  q.done=true;
  const blue=q.side<0;
  const text=blue?'민서와 위층으로 향하는 화살표를 걸었다.':'민서와 아래층을 가리키던 화살표에 붉은 빗금을 걸었다.';
  const memory=text+' 새 송신실 위치는 위층 청취실 창가 수신대에서 알려 준다.';
  return {msg:memory,done:true,evidence:{fact:blue?'upstairs':'closed',text,memory}};
}
function grip(q,map,s){
  if(at(s,center))return {hero:[11,.831,4.712]};
  if(!at(s,point(q,s)))return null;
  return {hero:[s.x===9?9.208:13.146,s.x===9?.66:.69,s.x===9?4.776:4.72]};
}
function frame(cam,map,s,ratio){
  const q=(s.floor||s.solvedFloor)?.q;
  if(!q||q.done&&s.x!==11||s.z!==5||s.dir!==0||![9,11,13].includes(s.x))return;
  const middle=s.x===11,low=s.x===9;
  cam.fov=ratio<.69?97:82;
  cam.position.set(low?9.28:middle?10.72:13.214,middle?1.235:1.13,5.42);
  cam.rotation.set(middle?(q.stage<2?-.56:-.288):low?-.422:-.34,0,0,'YXZ');
}

function arrow(b,x,y,z,dir,c){
  b.light(x-dir*.016,y,z,.39,.054,.016,c);
  for(const sign of [-1,1])b.light(x+dir*.148,y+sign*.058,z,.172,.054,.018,c,-sign*dir*.768);
}
function symbol(b,x,y,z,k,col){
  // 손으로 그린 수신대. 쪽지와 양면 표지에 같은 창틀·스피커 표시가 있다.
  const line=(a,b1,c,d,w)=>b.rod(x+a*k,y+b1*k,z,x+c*k,y+d*k,z,w*k,col,'lit');
  for(const i of [-1,1]){
    line(i*.76,-.72,i*.76,.72,.095);
    line(-.76,i*.72,.76,i*.72,.095);
  }
  b.box(x,y-.24*k,z,1.01*k,.58*k,.12*k,col);
  line(-.41,0,.14,.56,.11);
  for(let i=-1;i<=1;i++)b.light(x+i*k*.19,y-.24*k,z+.074*k,.088*k,.29*k,.063*k,ink);
}
function note(b,x,y,z,w,col,open){
  b.box(x,y,z,w,.356,.025,cream);
  b.box(x,y+.135,z+.018,w*.93,.038,.006,col);
  if(!open)for(let i=0;i<3;i++)b.box(x+.009*i,y+.051-i*.05,z+.02,w*(.8-i*.142),.012,.007,ink);
  if(open)symbol(b,x,y,z+.031,.128,teal);
  else b.box(x,y-.061,z+.03,w,.205,.031,amber,.031,0,-.21);
  b.box(x,y+.161,z+.024,.098,.043,.019,steel,.147);
}
function draw(b,ground,map,s,q){
  const {box,rod,light}=b;
  for(const x of [11,12,13]){
    box(x,.48,4.12,.99,.94,.689,ink);
    box(x,1.27,4.22,.986,.91,.438,steel);
    for(let i=0;i<5;i++)box(x-.43+i*.215,1.28,4.446,.011,.858,.024,ink);
    box(x,1.78,4.34,1,.121,.444,teal);
    box(x,1.764,4.573,.983,.038,.02,cream);
  }
  // 원래 우측 표시를 새 판으로 덮는다. 젖은 고리는 다음 사람도 보도록 양쪽을 고정한다.
  box(10.72,1.093,4.482,.77,.364,.047,ink);
  arrow(b,10.72,1.095,4.517,1,amber);
  for(const i of [-1,1]){
    box(10.72+i*.42,.81,4.559,.057,1.332,.066,steel);
    box(10.72+i*.42,1.237,4.601,.068,.045,.094,amber);
  }
  box(11,.801,4.61,.356,.058,.108,steel);
  rod(10.88,.852,4.75,11.12,.852,4.75,.034,amber);
  for(const i of [-1,1])rod(11+i*.118,.831,4.593,11+i*.118,.852,4.75,.027,ink);
  if(!q.done){
    rod(11.14,1.21,4.606,11.46,1.21,4.606,.039,steel);
    rod(11.46,1.21,4.606,11.44,.644,5.114,.024,amber);
    rod(11.44,.644,5.114,11.44,.527,5.112,.046,steel);
  }else rod(11.14,1.235,4.611,11.14,.362,4.603,.018,amber);

  // 왼쪽은 열린 길이다. 쪽지와 난간을 통로 모서리에 붙인다.
  for(let i=0;i<3;i++){
    box(9.383,.308,4.59-i*.378,.042,.755,.041,steel);
    light(9.383,.676,4.59-i*.378,.065,.062,.064,mint);
  }
  rod(9.383,.663,3.78,9.383,.663,4.647,.043,amber);
  box(9.376,.928,4.589,.31,.684,.061,teal);
  symbol(b,9.376,1.099,4.632,.139,mint);
  note(b,9.376,.798,4.644,.277,teal,q.read.includes(-1));
  rod(9.09,.691,4.734,9.257,.691,4.892,.032,amber);
  rod(9.257,.691,4.892,9.415,.66,4.664,.021,steel);
  // 아래쪽 출입문에 남은 금지선과 계단.
  box(13,.897,4.484,.93,1.56,.067,ink);
  for(let i=0;i<4;i++){
    box(12.7+i*.201,1.43-i*.129,4.538,.219,.044,.047,steel);
    box(12.797+i*.201,1.368-i*.129,4.538,.024,.133,.048,steel);
  }
  for(const i of [-1,1])light(13,1.11,4.561,.909,.064,.016,red,i*.539);
  note(b,13.255,.824,4.606,.346,danger,q.read.includes(1));
  rod(13.012,.726,4.713,13.233,.726,4.833,.032,amber);
  for(const i of [-1,1])rod(13.122+i*.111,.696,4.543,13.122+i*.111,.726,4.773+i*.06,.018,steel);
  // 반대 방향의 발자국 두 줄은 되돌아온 사람을 나타낸다.
  // 통로 가운데는 물이 차고, 물 위에 남은 난간 턱에 밑창 자국이 있다.
  for(const x of [9.57,12.43]){
    box(x,.054,4.704,1.86,.212,.193,steel);
    if(x>11)box(x,.054,5.297,1.86,.212,.193,steel);
  }
  for(const d of [-1,1])for(let i=0;i<5;i++){
    const x=11+d*(.707+.333*i),y=.171;
    const print=(z,sign)=>{
      b.shadow(x,y-.011,z,.193,.082);
      box(x+sign*.038,y,z,.113,.012,.074,cream,0,sign*.122);
      box(x-sign*.064,y,z,.059,.012,.067,cream,0,sign*.122);
    };
    print(4.68+.041*(i%2),d);
    if(d>0)print(5.316-.041*(i%2),-d);
  }
}
function build(b,part){
  part('eaves-board',plate=>{
    plate.box(0,0,0,.788,.392,.032,cream);
    plate.box(0,0,.023,.759,.36,.016,teal);
    arrow(plate,-.10,0,.041,-1,mint);
    symbol(plate,.231,0,.043,.141,mint);
    plate.box(0,0,-.023,.759,.36,.016,danger);
    for(const i of [-1,1])plate.light(0,0,-.037,.595,.056,.02,cream,i*.474);
    for(const i of [-1,1])plate.box(i*.376,.143,0,.051,.048,.069,ink);
  });
}
function animate(group,q,map,s,t,dt,playing){
  group.visible=!!q;
  const m=group.userData;
  if(!q){m.stage=-1;return;}
  const panel=group.getObjectByName('eaves-board');
  const rot=q.side>0?Math.PI:0;
  const y=q.done?1.093:!q.stage?.538:q.stage===1?.642:.986;
  const tilt=!q.stage?-.335:q.stage===1?.21:0;
  const smooth=m.stage==null||m.stage<0||q.stage<m.stage?1:playing?1-Math.exp(-dt*10):0;
  panel.position.set(10.72,panel.position.y+(y-panel.position.y)*smooth,q.stage===1?4.581:4.59);
  panel.rotation.y+=(rot-panel.rotation.y)*smooth;
  panel.position.z+=.37*Math.sin(panel.rotation.y);
  panel.rotation.z+=(tilt-panel.rotation.z)*smooth;
  m.stage=q.stage;
  if(q.done&&at(s,center))return {actors:[{id:13,x:11.565,z:5.38,angle:-2.31}]};
}
export const floorEaves={key:'11-1',focus:'A',label:'갈림길',extra:16,start,view,act,grip,frame,
  hide:(x,z)=>z===5&&x>=9&&x<=13||z===4&&x>=11&&x<=13,draw,build,animate};
