// 5-2. 수련 사이 외길의 입구 (1,7), 첫 손잡이 (1,8), 얼음 끝 (1,9), 밧줄 (1,10), A (1,11).
// 이동만 상황을 바꾼다. 대사를 읽거나 지도를 펼친 시간은 세지 않는다.
const clamp=(n,top)=>Math.min(top,Math.max(0,n));
const same=(s,[x,z])=>s.x===x&&s.z===z;
function start(){return {stage:0,first:0,choice:'',done:false};}
function state(q,s){
  const stage=q.stage;
  const drift=!stage?0:stage===1?clamp(s.step-q.first,2):2;
  const ice=q.choice==='ice',late=stage===1&&s.x===1&&s.z>=9;
  const point=[1,[7,late?9:8,10,11,10,11][stage]];
  return {stage,drift,point,ice,late,here:same(s,point)};
}
const turn=(x,z,u,v)=>Math.atan2(u-x,v-z);
function people(q,s){
  const {stage,drift,ice,late}=state(q,s);
  // 얼음을 끝까지 잇는 동안 도윤은 줄을 놓지 않는다.
  const dy={id:22,x:1.64,z:7.04,angle:-.46,work:'team',target:[1.48,.846,7.36]};
  const min={id:13,x:1.378,z:8.34+drift*.608,angle:.026};
  const ri={id:1,x:.625,z:7.63+drift*.875,angle:.12};
  if(stage<=2){
    if(stage===2){
      ri.z=9.066;min.x=1.409;min.z=10.32;
    }
    min.target=[min.x-.166,.872,min.z+.267];min.work='cover';
    ri.target=[ri.x+.095,ice||late?.805:.862,ri.z+.264];ri.work='cover';
    if(stage===2&&!ice)ri.angle=turn(ri.x,ri.z,min.x,min.z);
  }else if(stage===3){
    min.x=1.477;min.z=10.845;min.angle=turn(min.x,min.z,1.16,11.24);
    ri.z=9.46;ri.angle=.32;
    ri.work='cover';ri.target=[.816,.74,9.74];
  }else if(stage===4){
    // 민서는 왼팔을 감싼 채 오른손만 내민다. 두 시선과 한 손이 마른 소매에서 만난다.
    Object.assign(min,{x:1.338,z:9.445,angle:-Math.PI/2,work:'cover',target:[1.022,.914,9.335]});
    Object.assign(ri,{x:.662,z:9.322,angle:Math.PI/2,work:'team',target:[.981,.9,9.322]});
  }else{
    Object.assign(min,{x:1.374,z:10.125,angle:-1.668});
    Object.assign(ri,{x:.68,z:9.992,angle:1.337,work:'cover',target:[.979,.89,10.003]});
    min.work='cover';min.target=[1.027,.914,10.003];
  }
  return [dy,ri,min];
}
function view(q,map,s){
  const {stage,point,ice,late,here,drift}=state(q,s);
  const common={point,actors:people(q,s)};
  function task(marker,title,prompt,meter,hint){
    return {...common,marker,title,prompt,meter,hint};
  }
  if(!stage)return task('연못가','먼저 간 민서 따라잡기','도윤에게 줄 건네기','노란 우산',
    here?'민서 “선생님! 저희 여기 있어요!” 우산 밑에 검은 어깨가 움직인다.':
    '리안 “민서야, 혼자 가지 마! 겨울아, 물가에서 줄부터 잡자.”');
  if(stage===1&&late)return task('얼음 끝','리안이 손을 뻗는다','한 칸 더 얼려 달라고 하기','얼음 끝',
    '리안 “한 번만 더 얼리면 돼.” 한 칸 물러서면 겨울이 손잡이를 직접 띄울 수 있다.');
  if(stage===1)return task('손잡이','리안과 발판 잇기','손잡이 띄워 받치기',drift===2?'팽팽한 줄':'떠가는 우산',
    here?'여기서 손잡이를 띄우거나 한 칸 더 가서 리안에게 얼려 달라고 하자.':
      '리안 “첫 칸만 얼렸어. 저 손잡이, 물속에 발판이 달렸어!”');
  if(stage===2)return task('안내줄','민서와 운반대 잡기','밧줄을 고리에 걸기',ice?'얼음 두 칸':'발판 고정',
    here?'민서 “나도 잡았어. 여기, 도윤이가 잡은 줄에 걸어!”':
      ice?'민서 “리안아, 그만! 손이 왜 이렇게 하얘? 줄은 내가 잡을게.”':
        '리안이 물에서 손을 뗐다. 민서가 흔들리는 운반대 옆에서 오른손을 내민다.');
  if(stage===3)return task('노란 우산','우산 밑 확인하기','우산을 들어 보기','운반대 정지',
    here?'우산 아래가 또 흔들린다. 민서가 조심스럽게 불렀다. “선생님…?”':
      '도윤 “줄 묶었어. 둘이 같이 가. 여기서 보고 있을게.”');
  if(stage===4)return task('리안','민서와 한 칸 돌아가기','리안 손을 소매로 감싸기','떨리는 손',
    here?'민서 “내가 소매 잡을게. 겨울아, 네 마른 쪽으로 덮어 줘.”':
      ice?'민서 “리안아, 손 펴 봐. 아까부터 계속 떨렸어?”':
        '민서 “겨울아, 리안이 장갑을 못 끼워. 잠깐만 돌아와 봐.”');
  return task('운반대','셋이 함께 우산 곁으로','민서와 우산 붙들기','나란히 걷기',
    here?'리안 “나, 잠깐 쉬어도 돼?” 민서 “그럼. 이번엔 우리가 기다릴게.”':
      '리안의 손가락이 조금 펴졌다. 민서가 걸음을 늦춰 리안 옆에 섰다.');
}
function act(q,map,s){
  if(q.done)return {done:true,msg:'셋이 우산 옆에 서 있다.'};
  const {stage,here,late,ice}=state(q,s);
  if(!here||s.focus!=='A'||s.lost)return {done:false,msg:view(q,map,s).hint};
  q.stage=Math.min(5,stage+1);
  let msg;
  if(stage===0){
    q.first=s.step;
    msg='도윤이 두 손으로 줄을 잡았다. 물살이 세지자 우산이 조금씩 멀어졌다.';
  }else if(stage===1){
    q.choice=late?'ice':'handle';
    msg=late?'겨울 “리안아, 한 번만 더!” 발밑에서 얼음이 뻗어 나갔다. 리안이 젖은 손을 움켜쥐었다.':
      '손잡이를 띄우자 물속에서 발판이 올라와 홈에 걸렸다. 리안이 얼음에서 손을 뗐다.';
  }else if(stage===2)msg='줄이 팽팽해지고 모종 운반대가 멎었다. 민서가 내 소매를 잡아 올렸다.';
  else if(stage===3)msg='바람이 불었다. 어깨처럼 보인 건 우산에 걸린 검은 차광막이었다. 손잡이 아래엔 빈 화분뿐이었다.';
  else if(stage===4)msg=ice?'겨울 “미안해. 내가 또 한 번만 더 해 달랬지.” 리안 “나도… 아까 힘들다고 말할걸.”':
    '민서 “나 아까 불러 줘서 고마워. 매점에 갔을 때처럼 또 혼자 갈 뻔했어.”';
  else{
    q.done=true;
    const text=ice?'겨울이 한 칸 더 얼려 달라던 날, 민서와 함께 리안의 떨리는 손을 감쌌다.':
      '겨울이 물속 발판을 띄우고, 민서와 함께 돌아가 리안의 손을 감쌌다.';
    return {done:true,msg:'민서가 리안 손을 감싸고 한참 서 있었다. 우산 끝 종이띠가 운반대 밑에 걸려 있다.',
      evidence:{fact:q.choice,text,memory:text+' 우산 아래 빈 화분과 종이띠가 남았다.'}};
  }
  return {done:false,msg};
}
function guard(q,s,x,z){
  // 북쪽으로 나가는 길과 물자 우회는 언제나 열어 둔다.
  if(x!==1||z<=s.z||q.done)return '';
  if(!q.stage&&s.z===7)return '도윤 “여기서 줄을 잡을게. 나한테 먼저 건네 줘.”';
  if(q.stage===1&&s.z===9)return '발판이 끊겼다. 리안의 도움을 받거나 한 칸 물러서 손잡이를 띄우자.';
  if(q.stage===2&&s.z===10)return '운반대가 밀려간다. 밧줄을 고리에 걸자.';
  return '';
}
const hide=(x,z)=>x===1&&z>=7&&z<=11;
function height(x,z,map,s,q){
  if(!hide(x,z))return;
  if(z===7||z===11)return .18;
  if(!q.stage)return .117;
  if(z===8)return .167;
  if(z===9&&q.stage<2)return .143;
  return .177;
}

const dark=0x172b3a,metal=0x526777,wood=0xbd7344,honey=0xffbe22,sun=0xffe06b;
const amber=0xe69338,mint=0x70f5cf,foam=0xd5f6fd,iceBlue=0x87daf7,pond=0x326573,cream=0xffebc3;
const TAU=Math.PI*2;
// 모종 운반대는 물살에 움직인다. 손잡이는 화분 안쪽의 흙에 고정돼 있다.
function build(b){
  const {rod,box,tube,cone}=b;
  for(const k of [-1,1]){
    box(k*.277,.021,0,.123,.096,.471,dark);
    box(k*.277,.081,0,.123,.041,.477,metal);
  }
  box(0,.117,0,.758,.077,.455,wood);
  for(const z of [-.222,.222])box(0,.19,z,.756,.117,.039,amber);
  for(const x of [-.34,.34])box(x,.186,0,.056,.117,.439,amber);
  tube(.046,.274,0,.364,.24,.325,0xac4a32);
  tube(.046,.387,0,.414,.075,.397,0xe7804a);
  tube(.046,.427,0,.351,.018,.328,0x442e28);
  rod(.046,.428,0,-.046,1.319,0,.041,metal);
  // 12개 우산살과 꺾인 가장자리. 시선이 닿는 아랫면도 노란색으로 남긴다.
  const ux=-.046;
  cone(ux,1.237,0,1.248,.336,1.12,honey);
  cone(ux,1.191,0,1.251,.277,1.123,honey);
  tube(ux,1.399,0,.067,.081,.067,dark);
  for(let i=0;i<12;i++){
    const a=i*TAU/12,c=Math.cos(a),s=Math.sin(a);
    const x=ux+c*.617,z=s*.549;
    rod(ux,1.402,0,x,1.065,z,.018,i%2?amber:sun);
    box(x,1.045,z,.29,.068,.055,i%2?honey:sun,0,Math.PI/2-a);
    rod(ux,.895,0,ux+c*.365,1.041,s*.319,.016,metal);
  }
  // 다음 현장에 남길 표찰은 반쯤 가려져 있다. 아직 배 이름을 읽을 수 없다.
  rod(.469,1.041,-.218,.352,.769,-.244,.034,foam);
  box(.349,.659,-.232,.068,.246,.028,0xffe5a9,0,0,.135);
  rod(.352,.543,-.248,.249,.121,-.241,.031,foam);
}
function position(q,s){
  const {drift,stage}=state(q,s);
  return [1.057-.052*drift,.177,stage>=3?11.346:9.841+drift*.688];
}
function animate(group,q,map,s,time,dt){
  group.visible=!!q;
  if(!q){group.userData.pond=false;return;}
  const [x,y,z]=position(q,s),loose=q.stage<3;
  const wind=Math.sin(2.307*time)+Math.sin(3.519*time)*.39;
  const px=x+wind*(loose?.066:.008),py=y+.008*Math.sin(time*3.8);
  const pz=z+(loose?.037*Math.sin(time*2.11):0);
  const gain=!group.userData.pond?1:1-Math.exp(-7*Math.max(dt,0));
  const p=group.position;
  p.set(p.x+(px-p.x)*gain,p.y+(py-p.y)*gain,p.z+(pz-p.z)*gain);
  group.rotation.set(.011*Math.sin(time*2.48),.049*wind,wind*(loose?.069:.019));
  group.userData.pond=true;
}
function draw(b,at,map,s,q){
  if(!q)return;
  const {stage,ice,late,drift}=state(q,s),{rod,box,light,tube}=b;
  const raised=stage>=2&&!ice,clear=stage>=4;
  const [x,,z]=position(q,s);
  // 첫 발판과 멀어지는 부표. 걸어갈 때마다 물에 비친 노란 무늬도 옮겨 간다.
  for(let k=7;k<=11;k++){
    const y=height(1,k,map,s,q);
    box(1,-.123,k,.996,.405,.999,dark);
    box(1,.09,k,.992,.055,.999,pond);
    for(let i=0;i<4;i++){
      const f=k-.36+.238*i;
      box(.59+(i%2)*.774,.128,f,.146,.014,.024,i%3?0x4e8d97:iceBlue);
      if(f<z&&f>z-1.68)light(.61+((i+k)%2)*.76,.138,f,.119,.014,.041,i%2?0xd8a246:0xeec056);
    }
    if(k===7||k===11){
      for(let i=0;i<4;i++)box(1,y-.029,k-.37+.245*i,.977,.058,.232,i%2?wood:0xa8613f);
    }else{
      const frozen=k===8&&stage>0||k===9&&ice;
      const woodUp=raised&&k===9||k===10&&stage>=2;
      if(frozen){
        for(let i=0;i<4;i++)box(1,y-.023,k-.358+i*.24,.771,.046,.252,i%2?iceBlue:foam,0,i%2?.043:-.038);
        for(const sign of [-1,1])rod(1,y+.008,k-.352,1+sign*.264,y+.008,k+.241,.021,0x62a3ce);
      }else if(k===9&&late){
        // 첫 얼음의 얇은 끝에만 설 수 있다. 부탁한 뒤에야 리안이 빈틈을 메운다.
        box(1,y-.012,k-.222,.659,.027,.516,iceBlue);
        for(let n=-1;n<=1;n++)light(1+n*.145,y+.005,k-.105,.025,.017,.188,foam,0,n*.23);
      }else if(woodUp){
        for(let i=0;i<4;i++)box(1,y-.026,k-.366+.243*i,.72,.052,.217,wood);
        for(const side of [-1,1])box(1+side*.321,y+.014,k,.041,.025,.924,metal);
      }
      for(const side of [-1,1]){
        const a=1+side*.402,v=k+side*.178;
        tube(a,.145,v,.173,.027,.143,0x549160);
        if(side<0){
          for(let t=0;t<4;t++)box(a+.044*Math.sin(t*1.57),.167,v+.044*Math.cos(t*1.57),.04,.058,.072,0xffcabe,0,t*1.57);
          tube(a,.195,v,.055,.027,.058,sun);
        }
      }
    }
  }
  // 나무 발판이 뜨면 앞뒤 턱에 얹힌다. 다른 선택에서는 얼음 아래에 남는다.
  for(const v of [8.49,9.48])box(1,.143,v,.836,.061,.079,metal);
  for(const u of [.854,1.15])rod(u,.136,8.475,u,raised?.338:.218,8.475,.039,metal);
  rod(.854,raised?.338:.218,8.475,1.15,raised?.338:.218,8.475,.053,raised?mint:honey,'lit');
  // 도윤의 밧줄, 리안의 물가, 민서가 오른손으로 쥔 안내줄은 서로 다른 높이다.
  const [dy,ri,min]=people(q,s),p=dy.target;
  rod(1.74,.171,7.12,...p,.027,wood);
  const tethered=stage>=3;
  const lineEnd=tethered?[x+.318,.368,z-.223]:[1.389,.74,10.312];
  if(!tethered)tube(1.389,.44,10.312,.047,.651,.047,metal);
  const edge=1.519;
  for(const post of [7.93,9.88])tube(edge,.247,post,.054,.302,.054,metal);
  rod(...p,edge,.376,7.93,.032,amber);
  rod(edge,.376,7.93,edge,.376,9.88,.032,amber);
  rod(edge,.376,9.88,...lineEnd,.032,tethered?mint:honey,'lit');
  if(stage<=2){
    const [mx,my,mz]=min.target;
    rod(1.174,.541,8.018,mx,my,mz,.028,cream);
    rod(mx,my,mz,1.389,.74,10.312,.028,cream);
    tube(1.174,.325,8.018,.045,.497,.045,metal);
    if(stage>0&&!(stage===2&&!ice)){
      const [a,h,c]=ri.target;
      for(let i=-1;i<=1;i++)rod(a,h,c,a+i*.088,.178,c+.232,.027,iceBlue,'lit');
    }
  }
  if(!clear){
    // 검은 천을 두 모서리로 걸어 멀리서 사람의 어깨와 머리처럼 보이게 한다.
    rod(x-.114,1.046,z-.121,x-.067,.826,z-.163,.254,0x172837);
    box(x-.031,.735,z-.187,.466,.335,.081,dark,-.127);
    for(const d of [-1,1]){
      box(x+d*.223,.692,z-.19,.135,.413,.061,0x21384b,d*.235);
      rod(x+d*.135,.886,z-.232,x+d*.166,.54,z-.257,.027,0x345164);
    }
  }else{
    for(let i=0;i<3;i++)box(1.24+i*.037,.482+i*.041,11.201,.198,.122,.214,0x273f50,i*.211);
  }
  if(stage>=4){
    const f=stage===4?9.329:10.003;
    box(1,.907,f,.176,.092,.169,cream,.072);
    for(const a of [-1,1])light(1+.047*a,.917,f,.017,.084,.174,amber);
  }
}
// 물자를 C 전에 가져오는 우회와 젖은 발판에서 다시 한 칸 돌아가는 경우까지 포함한다.
export const floorPond={key:'5-2',focus:'A',label:'수련 연못',extra:26,start,view,act,hide,height,guard,draw,build,animate};
