// 난간의 주황 끈과 수면에 비친 상은 수직으로 대칭이다.
// 로봇이 올라가면 둘은 함께 왼쪽으로, 가까운 물가의 말뚝은 더 멀리 밀려 보인다.
const ink='#102638',ivory='#fff1c8',mint='#80f3dd',gold='#ffbb4d',slate='#516c77';
const cameras=[
  {x:294,water:103,scale:.61,post:229,rail:0,cart:47,ty:259,name:'물가'},
  {x:254,water:108,scale:.72,post:148,rail:-33,cart:152,ty:249,name:'갈림턱'},
  {x:191,water:119,scale:.96,post:29,rail:-85,cart:271,ty:232,name:'높은 턱'},
  {x:-78,water:119,scale:.96,post:-348,rail:-318,cart:375,ty:232,name:'돌담 끝'}
];
const path=(d,c,w=4)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" fill="none"/>';
export function railScout({svg,line,txt,box,dot,note,grid,btn}){
  let pos=1,ring=0,photo=false,from=1,muted=false;
  const undo=[];
  const clear=()=>ring===2;
  const readable=()=>pos===2&&clear();
  const goal=()=>photo?(pos===3?'두 반쪽을 붙인 사진과 돌담의 파도를 대조하자.':'파도와 같은 선이 이어진 돌담 끝까지 가 보자.'):
    pos===0?'물가와 높은 턱에서 주황 끈 아래를 비교하자.':
    pos===1?'오른쪽 턱에 로봇을 올리며 아래쪽 표찰을 보자.':
    clear()?'주황 끈에 달린 표찰을 찍어 민서에게 보여 주자.':'렌즈의 필터를 돌려 젖은 표찰의 번쩍임을 줄이자.';
  const describe=()=>photo?(pos===3?'민서 “반쪽을 맞춘 우리 파도야. 끝에 화살표도 있어!”':
    pos===2?'민서 “은결이야! 내 반쪽이랑 딱 맞아. 옆에 저 선도 파도 아냐?”':'표찰 사진은 저장했다. 돌담 위의 선을 따라가 보자.'):
    pos===0?(clear()?'물 밑엔 자갈뿐이다. 위쪽 끈은 여전히 난간에 걸려 있다.':'민서 “아래쪽은 끈이 거꾸로야. 물에 비친 걸까?”'):
    pos===1?(clear()?'물속의 표찰이 흐려졌다. 높은 턱에서 위쪽 끈을 보자.':'민서 “주황 끈이 걸린 쪽을 보자. 이 높이에선 이름이 안 보여.”'):
    clear()?'조은결. 끈 아래 이름과 반쪽 파도가 보인다. 물 밑엔 자갈만 남았다.':
    ring?'위쪽에 ‘조’가 보인다. 아래쪽은 끈까지 흐려진다.':'도윤 “로봇이 올라가니까 아래쪽도 위쪽을 따라 움직여. 말뚝에서 멀어졌어!”';
  function view(){
    const p=cameras[pos],last=cameras[from],glare=[1,.5,0,.5][ring];
    const move=from!==pos;
    // 장면을 다시 불러올 때는 렌즈를 옮기는 동작을 반복하지 않는다.
    const layer=(body,x,y,k,a,b,j)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+
      (move?'<g style="--rx:'+((a-x)/k)+'px;--ry:'+((b-y)/k)+'px;--zoom:'+j/k+'" class="rail-pan">':'')+body+(move?'</g>':'')+'</g>';
    const wall=body=>layer(body,p.rail,p.water,1,last.rail,last.water,1);
    const tags=body=>layer(body,p.x,p.water,p.scale,last.x,last.water,last.scale);
    const mark=(a,b)=>'<g transform="translate('+a+' '+b+')">'+
      path('M-44 0Q-26 -16 -8 -4L0 0 M-44 9Q-26 -7 -8 5L0 9',mint)+
      (photo?path('M0 0Q22 16 44 -3 M0 9Q22 25 44 6',mint):'')+'</g>';
    let s='<defs><clipPath id="rail-view"><rect x="3" y="2" width="414" height="213" rx="8"/></clipPath></defs>';
    s+='<g clip-path="url(#rail-view)">'+box(3,2,414,213,'#304854','#567083');
    let stones='';
    for(let j=0;j<3;j++)for(let i=-1;i<7;i++)stones+=box(i*121+50*(j%2),j*43-128,118,40,j%2?'#394c59':'#344957','#526876',6);
    const bar=pos<2?-87:-108;
    stones+=line(-52,bar,784,bar,'#88aaa9',12)+line(-52,bar+3,784,bar+3,'#56747d',4);
    for(const u of [90,414,727])stones+=line(u,bar,u,-3,'#78949c',11)+dot(u,-78,3.5,ink);
    if(photo){
      stones+=mark(465,-56);
      if(pos===3)stones+=txt(618,-52,'초소',ivory,29)+line(577,-31,661,-31,ivory,5)+
        path('M648 -45L662 -31L648 -17',ivory,5);
    }
    s+=wall(stones);
    // 수면 아래로 비치는 돌과 수면 위 반사광. 필터를 돌려도 종이와 끈은 남는다.
    let river=box(-6,0,436,117,'#245367','none',0)+line(-6,1,428,1,'#83c9ce',3);
    for(let i=0;i<24;i++){
      const x=(i*89)%420,y=15+(i*23)%87;
      river+=box(x-12,y-5,17+i%5,10,'#386570','#487780',5);
    }
    s+=layer(river,0,p.water,1,0,last.water,1);
    const tag=(image=false)=>{
      let b=line(-21,bar/p.scale,0,-94,gold,7)+box(-77,-98,154,89,ivory,'#e7a857',7)+
        line(-57,-86,49,-86,'#167e89',7)+dot(0,-95,4,ink);
      if(readable()&&!image)b+=txt(0,-51,'조 은 결',ink,27);
      else if(pos===2&&ring&&!image)b+=txt(-42,-52,'조',ink,26);
      else b+=line(-48,-63,44,-63,'#cfbf9f',6);
      b+=box(-52,-41,52,29,'#254058','none',1);
      if(photo&&!image)b+=box(0,-41,52,29,ink,gold,2);
      b+=mark(0,-31);
      if(glare)b+='<g opacity="'+glare+'">'+box(-68,-77,135,33,'#fff','none',8)+
        line(-60,-49,43,-74,'#bde8ec',5)+line(13,-56,57,-67,'#bde8ec',4)+'</g>';
      return b;
    };
    s+=tags(tag()+'<g transform="scale(1 -1)" opacity="'+(.033+.65*glare)+'">'+tag(true)+'</g>');
    let ripples='';
    for(let i=0;i<22;i++){
      const x=13+(i*41)%384,y=9+(i*17)%91;
      ripples+=line(x,y,x+15+i%6,y,'#66a8c0',2);
    }
    s+=layer(ripples,0,p.water,1,0,last.water,1);
    // 말뚝의 흰 띠가 고정된 기준점이다. 카메라에 가까운 말뚝이 표찰보다 빨리 화면 밖으로 간다.
    const post=box(-15,-28,30,77,'#a76545','#d69868',4)+line(-13,-17,13,-17,ivory,8)+dot(0,-4,4,ink)+
      line(-23,46,20,46,'#8fd1db',3)+line(9,51,33,51,'#8fd1db',2);
    s+=layer(post,p.post,p.water,1,last.post,last.water,1);
    if(pos<3&&!photo){
      s+='<g transform="translate('+(pos===0?-310:0)+' 0)">'+dot(366,55,29,ink,mint)+'<g transform="rotate('+ring*45+' 366 55)">';
      for(const d of [-9,0,9])s+=line(348,55+d,384,55+d,mint,4);
      s+='</g>'+txt(366,104,'필터',ivory,16)+'</g>';
    }
    if(photo){
      // 촬영한 두 반쪽은 카메라를 돌린 뒤에도 화면에 남는다.
      s+=box(297,147,110,61,ink,gold,6)+txt(352,166,'은결 · 민서',ivory,16)+
        box(300,174,52,29,'#254058','none',2)+box(352,174,51,29,ink,gold,2)+mark(352,185);
    }
    s+='</g>';
    // 장비의 작은 측면도로 물가와 턱의 높이 차이, 현재 바퀴 위치를 보여 준다.
    s+=box(3,219,414,51,ink,'#4b6977',7)+path('M14 259H61L139 249H165L255 232H404',slate,7);
    s+=box(9,259,91,7,'#378ca6','none',3)+txt(269,259,'높은 턱',ivory,16);
    const wheel=box(-17,-15,32,11,gold,ink,3)+box(7,-19,12,8,'#68dfff',ink,2)+
      [-10,10].map(x=>dot(x,-4,5,ink,ivory)).join('');
    s+=layer(wheel,p.cart,p.ty,1,last.cart,last.ty,1);
    const alt=photo?(pos===3?'두 반쪽과 같은 파도. 초소를 가리키는 화살표.':'사진 속 조은결과 민서의 반쪽이 맞는다. 돌담에 같은 선이 있다.'):
      readable()?'조은결. 이름 옆에 반쪽 파도.':clear()?'수면의 빛이 약해지며 자갈이 보인다.':
      pos===2?'턱을 올라가자 두 표찰이 말뚝에서 함께 멀어졌다.':'주황 끈 아래의 표찰. 물속에도 같은 모양이 거꾸로 보인다.';
    const pan=move?'<style>@media(prefers-reduced-motion:no-preference){@keyframes rail-glide{from{transform:translate(var(--rx),var(--ry)) scale(var(--zoom))}to{transform:none}}.rail-pan{animation:rail-glide .52s ease-out}}</style>':'';
    return note('점검 로봇 · '+p.name,photo?'두 표찰 ✓':clear()?'수면이 맑다':'수면이 반짝인다')+pan+svg(272,s,p.name+'. '+alt)+
      grid(3,[btn(2,['← 물가 A','← 물가 A','← 입구 A','← 표찰 A'][pos]),btn(3,'필터 ↻ W','fl-on'),
        btn(0,['입구 D →','턱 D →','돌담 D →','돌담 D →'][pos]),btn(4,'한 수 뒤로'),btn(1,'필터 ↺ S','fl-on'),btn(5,photo?'대조 E':'촬영 E','fl-warn')]);
  }
  return {
    title:'난간 점검 로봇',size:6,path:[0,3,3,5,0,5],view,feedback:'민서 “잠깐, 물속에도 하나 더 있어! 누가 여기 빠졌으면 어떡해?”',
    get goal(){return goal();},get receipt(){return photo?{paired:true}:null;},
    get hint(){return photo?'돌담 끝에서 두 반쪽이 만든 파도와 분필 그림을 대조해 봐.':pos<2?
      'D로 높은 턱까지 가 봐. 물가의 말뚝을 기준으로 두 표찰이 어떻게 움직이는지 봐.':
      clear()?'글씨가 보일 때 E로 찍어 줘.':'W나 S로 필터의 줄을 세로로 세워 봐. 수면과 젖은 표찰에서 반사된 빛이 약해져.';},
    setMuted(v){muted=v;},
    act(i){
      from=pos;
      if(i===4){
        if(!undo.length){this.feedback='처음 자리다. '+goal();return false;}
        ({pos,ring,photo}=undo.pop());
      }else if(i===0||i===2){
        const n=pos+(i===0?1:-1);
        if(n<0||n>3||n===3&&!photo){
          this.feedback=n<0?'앞바퀴가 물에 닿는다. 오른쪽으로 올라가자.':n>3?goal():'민서 “잠깐! 끈이 걸린 건 여기야. 이름부터 찍어 줘.”';
          return false;
        }
        undo.push({pos,ring,photo});pos=n;
      }else if(i===1||i===3){
        if(photo){this.feedback='사진을 저장하고 필터를 고정했다. '+goal();return false;}
        undo.push({pos,ring,photo});ring=(ring+(i===3?1:3))%4;
      }else if(photo&&pos===3){
        this.done=true;this.feedback='초소 쪽 마른 돌담에 같은 파도가 이어진다.';return;
      }else if(readable()&&!photo){
        undo.push({pos,ring,photo});photo=true;
      }else{
        this.feedback=photo?goal():pos===0?'렌즈에 물결과 돌만 잡힌다. 위쪽 끈을 보자.':
          pos===1?'이 높이에선 글씨가 작게 보인다. 오른쪽 턱으로 올라가자.':'빛만 하얗게 찍힌다. 필터로 반사광을 줄이자.';
        return false;
      }
      if(muted)from=pos;
      this.feedback=describe();
    }
  };
}
