// 12-6 북문. 중계함의 두 저장 줄은 재생 음량만 공유한다. 소리가 작아도 자막으로 읽힌다.
const honey='#ffbf67',teal='#93f5df',white='#fff7e2',blue='#173448';
export function relayTape({svg,line,box,txt,grid,btn}){
  let q={which:1,loud:false,old:false,today:false},past=[];
  let reply='도윤 “동관이래! 우리 쪽이야.” 민서 “잠깐만. 뒤에도 뭐라고 했어.”';
  function act(i){
    if(i===4){
      if(!past.length){reply='두 줄이 같이 재생되는 처음 상태다.';return false;}
      q=past.pop();reply='직전의 재생 상태로 돌렸다.';return;
    }
    const was={...q};
    if(i===3)q.loud=!q.loud;
    else if(i!==5)q.which=i;
    const both=q.which===1,old=q.which===2;
    if(both)reply=q.loud?'큰 소리가 위아래에서 잘렸다. 작은 소리도 그 안에 묻힌다.':'“열차 승객은 동관… 옮겼…” 두 안내가 겹친다.';
    else if(old&&q.loud)reply='“열… 승… 동…” 파형 끝이 잘렸다. 음량을 낮춰 보자.';
    else if(!old&&!q.loud)reply='“……관으로……” 오늘 줄은 소리가 작아 끝말만 들린다.';
    else if(i!==5)reply='떨림이 칸 안에 또렷하게 보인다. 이대로 들어 보자.';
    else if(old){
      q.old=true;
      reply='“역 동편 대피소입니다. 열차 승객은 동관에 있습니다.”';
    }else{
      q.today=true;
      reply='“열차 승객은 오늘 아침 전원 서관으로 옮겼습니다.”';
    }
    if(q.which===was.which&&q.loud===was.loud&&q.old===was.old&&q.today===was.today)return false;
    past.push(was);
  }
  function strip(top,old){
    const selected=q.which!==(old?0:2),c=old?honey:teal,ink=selected?c:'#678291';
    const heard=old?q.old:q.today;
    let p=box(5,top,410,74,selected?blue:'#102330',ink,8)+
      txt(55,top+27,old?'이전':'오늘',ink,21)+txt(55,top+52,!selected?'꺼짐':heard?'확인':'재생',selected&&heard?white:ink,17);
    for(const y of [10,42])p+=line(106,top+y,399,top+y,selected&&old&&q.loud?'#ff8177':'#5f7c87',1);
    for(let i=0;i<49;i++){
      const amp=(.18+.39*(1+Math.sin(i*2.47)))*(.6+.4*Math.cos(i*.5)**2)*(old?16:3.4)*(q.loud?4.6:1);
      const a=Math.min(16,amp),y=top+26;
      p+=line(109+6*i,y-a,109+6*i,y+a,selected&&amp>16?'#ff8177':ink,3);
    }
    const record=heard?(old?'승객은 동관에 있습니다':'아침에 전원 서관으로 이동'):'';
    const state=!selected?record:old&&q.loud?'너무 큼 · 잘림':
      q.which===1?(old?'오늘 안내와 겹침':'이전 안내에 묻힘'):
      !old&&!q.loud?'너무 작음':record||'듣기 가능';
    return p+txt(251,top+65,state,heard?white:ink,18);
  }
  return {
    title:'두 줄의 안내',size:6,path:[2,5,0,3,5],act,
    get goal(){return q.old?'오늘 안내에서 달라진 말을 찾자.':q.today?'이전에는 어디에 있었을까?':'두 안내를 한 줄씩 골라 들어 보자.';},
    get hint(){return !q.old?'이전 줄만 골라 작은 음량으로 듣자. 빨간 부분은 너무 커서 잘린 소리다.':'오늘 줄만 고르고 음량을 키워서 들어 보자.';},
    get feedback(){return reply;},get done(){return q.old&&q.today;},
    view(){
      const label=['오늘','함께','이전'][q.which]+' 재생 · 음량 '+(q.loud?'큼':'작음');
      const aria=label+(q.old?' · 이전 동관':'')+(q.today?' · 오늘 서관':'');
      return svg(194,txt(210,24,label,white,20)+strip(32,true)+strip(115,false),aria)+grid(3,[
        btn(2,'이전 A',q.which===2?'fl-on':''),btn(1,'함께 S',q.which===1?'fl-on':''),btn(0,'오늘 D',q.which===0?'fl-on':''),
        btn(3,(q.loud?'줄이기':'키우기')+' W'),btn(4,'한 수 뒤로'),btn(5,'듣기 E','fl-on')
      ]);
    }
  };
}

// 동관 창 앞 복도. 서관과 동관을 그린 판 사이가 끊긴 다리다. 다리 위로 이동하지 않는다.
const start=(map,s,facts)=>({stage:0,aid:facts['12-4']?.fact||'',miss:false,done:false});
function station(q,s){
  if(q.stage===1&&s.x===17&&s.z===1&&!q.miss)return 17;
  if(q.stage===1&&!q.miss&&(s.z!==1||s.x<15||s.x>17))return 16;
  return [17,15,13,q.aid==='sight'?14:15,16,13,17][q.stage];
}
function view(q,map,s){
  const n=q.stage,x=station(q,s),here=s.x===x&&s.z===1,close=s.z===1&&s.x>=13&&s.x<=17;
  const make=(marker,prompt,meter,hint)=>({
    point:[x,1],face:0,title:prompt,marker,prompt,meter,hint,
    atlas:close?{n,x:s.x,aid:q.aid,miss:q.miss}:null,
    balance:close&&n===1&&!q.miss,
    actors:close&&n>=2?[{id:13,x:13.58,z:1.35,angle:-2.91,work:'cover',target:[13.52,.8,1.14]}]:undefined
  });
  if(n===0)return make('동관 창가','약도 걸기','동관 창가 · 북문 쪽','민서 “여기가 동관이네. 은결이가 그린 약도를 창가에 걸어 봐.”');
  if(n===1){
    const task=make(q.miss?'서관':'약도 양쪽',x===17?'동관 선택':'서관 선택','왼쪽 서관 · 오른쪽 동관',
      q.miss?'도윤 “내가 들은 건 이전 안내였어. 오늘 아침에 다 옮겼댔지.”':'건물 이름 앞에서 선택하자. 오늘 아침 열차 승객들은 어디로 옮겼을까?');
    task.title='오늘 승객 위치 고르기';
    if(!q.miss&&close&&s.x>=15)task.picks=[[15,1],[17,1]];
    return task;
  }
  if(n===2)return make('왼쪽 창','건너편 보기','서관으로 가는 다리 폐쇄','도윤 “여기서 건너가진 못해. 저쪽 끝 창에 노란 게 보여.”');
  if(n===3){
    if(q.aid==='sight')return make('창틀','구멍으로 겨누기','유리에 노란 우산 둘','민서 “내 우산을 옆으로 옮겨 볼게. 구멍으로 저 창틀을 겨눠 봐.”');
    if(q.aid==='foil')return make('전등 아래','우산에 빛 비추기','유리에 노란 우산 둘','리안 “접어 둔 은박지로 전등 빛을 민서 우산에 비춰 봐. 어디가 밝아지지?”');
    return make('전등 아래','우산 옮겨 보기','유리에 노란 우산 둘','민서 “내 우산을 옆으로 옮겨 볼까? 유리 쪽을 봐 줘.”');
  }
  if(n===4)return make('스위치','실내등 끄기',q.aid==='foil'?'오른쪽만 밝아졌다':'오른쪽만 따라 움직였다',
    '겨울 “오른쪽은 이 방이 유리에 비친 건가 봐. 우리 쪽 불을 꺼 보자.”');
  if(n===5)return make('왼쪽 창','펴고 멈추기','저편 창에 우산 하나','민서 “온실에선 바람에 흔들린 거였잖아. 내가 펴고 가만히 있으면 어떻게 할까?”');
  return make('동관 약도','답신 표시하기','우리 우산은 멈췄는데…','도윤 “저기! 건너편 우산이 한 바퀴 돌았어. 누가 우리를 보고 있어!”');
}
function act(q,map,s){
  const x=station(q,s),say=msg=>({done:false,msg});
  if(q.done||s.x!==x||s.z!==1)return say('창가의 표시까지 가자.');
  if(q.stage===1&&x===17){
    q.miss=true;return say('“동관에 있습니다.” 이전 안내였다. 오늘 아침 목소리에는 “옮겼습니다.”라는 말이 붙었다.');
  }
  if(q.stage===6){
    q.done=true;
    const msg='민서 “얼굴은 안 보여도 알겠어. 저쪽에서 우리한테 대답한 거야.”';
    return {done:true,msg,evidence:{fact:'westAnswer',text:msg,aid:q.aid,
      memory:'오늘 아침 열차 승객은 서관으로 옮겼다. 동관에서 우산을 펴고 멈췄더니 건너편 우산이 한 바퀴 돌았다.'}};
  }
  const n=q.stage++;
  if(n===0)return say('도윤 “처음엔 동관이라고 들었는데….” 오늘 승객이 있는 곳에 핀을 꽂자.');
  if(n===1)return say('“오늘 아침 전원 서관으로 옮겼습니다.” 다리 대신 여기서 보이는 창을 찾자.');
  if(n===2)return say('유리에 노란 우산이 두 개 보인다. 민서도 같은 우산을 손에 들고 있다.');
  if(n===3)return say(q.aid==='foil'?'민서 우산에 빛을 보냈더니 유리 오른쪽만 환해졌다.':'민서 우산을 따라 오른쪽 노란 점이 움직였다. 저편 창틀의 우산은 그대로다.');
  if(n===4)return say('불을 끄자 오른쪽에 비치던 우산이 사라졌다. 건너편 우산은 아직 보인다.');
  return say('민서가 우산을 펴고 멈췄다. 그제야 건너편 우산이 빙글 돈다.');
}

// 약도를 건 뒤에만 핀을 꽂을 수 있다. 전등이 꺼지기 전의 두 우산은 같은 색을 쓴다.
function panel({n,x,aid,miss}){
  const path=(d,c,w=2)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round"/>';
  const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+c+'"/>';
  const text=(x,y,t,c=white,z=16)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-weight="700" font-size="'+z+'">'+t+'</text>';
  const useMap=n<3;
  const ink='#163348',red='#ce2f30',yellow='#ffce39',sky='#327189';
  let desc,p;
  if(useMap){
    const hall=(x,t,on)=>rect(x-23,29,46,36,on?'#ab5614':'#2f7079')+text(x,53,t);
    const choose=n===1?x===17&&!miss?'동관':x===15?'서관':'':n===2?'서관':'';
    desc=n===0?'현재 동관 창가':n===1?'오늘 열차 승객은?':'다리 폐쇄 · 건너편 보기';
    p=rect(0,0,216,99,'#ffefcf')+text(108,20,desc,ink)+hall(41,'서관',choose==='서관')+hall(175,'동관',choose==='동관')+
      path('M66 41H150M66 54H150',ink,3)+path('M96 34L120 61M120 34L96 61',red,5)+
      text(108,88,n===1&&miss?'동관은 이전 안내':n?'서관    다리    동관':'은결의 약도',ink);
  }else{
    const shine=n===4&&aid==='foil',slide=n===4&&!shine,replied=n>=6;
    const parasol=(x,y,on,lit=false)=>'<g transform="translate('+x+' '+y+')">'+
      path('M0 -5V24q0 6 -6 2',lit?white:'#efe9c3',3)+
      '<path d="'+(on?'M-24 0Q-18 -22 0 -21Q18 -22 24 0Q14 -6 8 0Q0 -6 -8 0Q-16 -6 -24 0Z':'M0 -21L9 9L0 6L-9 9Z')+'" fill="'+(lit?'#ffffa0':yellow)+'"/>'+
      (on?path('M0 -20Q-8 -15 -8 -1M0 -20Q8 -15 8 -1','#b96c12'):path('M-6 3H6','#b96c12'))+'</g>';
    const right=slide?181:155;
    desc=n===3?'실내등 켜짐':n===4?shine?'오른쪽이 밝아졌다':'오른쪽이 움직였다':n===5?'실내등 꺼짐':'건너편에서 한 바퀴';
    p=rect(0,0,216,99,ink)+text(108,19,desc)+rect(8,26,200,65,n<5?'#44687a':'#102231')+
      rect(23,31,72,57,sky)+path('M24 86H94V32H24ZM21 88H97','#a6dddb',3)+parasol(58,58,replied)+
      path('M109 26V90','#b9dbd7',4)+path('M125 48l17 -16m-12 26l25 -24','#7a9eae',2);
    if(n<5)p+=parasol(right,58,false,shine);
    if(slide)p+=path('M137 63H162l-6 -6m6 6l-6 6',teal,3);
    if(shine)p+=path('M137 49l-8 -4m41 4l9 -6m-7 19l9 1',white,3);
    if(replied)p+=path('M81 64A25 14 0 1 1 38 65M32 66l6 -2l1 7',teal,3);
  }
  return '<svg role="img" xmlns="http://www.w3.org/2000/svg" aria-label="'+desc+'" viewBox="0 0 216 99" style="display:block;width:100%;max-width:300px;margin:auto;border-radius:8px">'+p+'</svg>';
}

const hide=(x,z)=>x>=13&&x<=17&&z===0||x===17&&z===1;
function draw(b,at,map,s,q){
  const {box,rod}=b,n=q.stage,y=at(13,1),frame=0x22445a,metal=0xa1c6cb,cream=0xffedc6;
  const lamp=n<5,turn=n===6,tint=lamp?0x5496aa:0x19394d;
  const umbrella=(x,h,z,size,open,bright=false)=>{
    const c=bright?0xffffb1:0xffce32;
    rod(x,h-size*.74,z,x,h+size*.08,z,.022,metal);
    for(let i=0;i<10;i++){
      const a=Math.PI*i/5,r=size*(open?.49:.095);
      rod(x,h,z,x+r*Math.cos(a),h-size*(open?.32:.53),z+r*Math.sin(a),size*(open?.136:.079),i%2?c:0xf5a327);
    }
  };
  // 13 칸은 동관 창을 통해 본 서관. 거울상은 실내등과 함께 사라진다.
  box(13,y+.82,.18,1.58,1.61,.23,frame);
  box(13,y+.9,.315,1.44,1.29,.045,tint);
  box(12.68,y+.88,.36,.53,.74,.05,0x2e596e);
  box(12.68,y+.48,.395,.58,.047,.07,metal);
  box(13,y+.9,.38,.051,1.3,.086,metal);
  if(n>=3)umbrella(12.68,y+1.10,.421,.43,turn);
  if(n>=3&&lamp)umbrella(n===4&&q.aid!=='foil'?13.5:13.29,y+1.14,.415,.51,false,n===4&&q.aid==='foil');
  if(n>=2&&s.floor?.actors?.length)umbrella(13.52,.8+.73*.63,1.14,.63,turn);
  // 오른쪽은 두 건물의 약도와 스위치. 복도 바닥은 모두 원래의 높이와 이동 비용을 유지한다.
  box(15.07,y+.47,.19,2.56,.92,.29,frame);
  box(15.07,y+.98,.19,2.58,.095,.39,metal);
  box(15,y+1.41,.32,.61,.115,.18,lamp?cream:frame);
  box(16,y+.81,.395,.26,.31,.08,cream);
  box(16,y+(lamp?.86:.76),.451,.13,.115,.045,lamp?0xffb84d:frame);
  if(n===3||n===4){
    const hole=q.aid==='sight',a=hole?14:15;
    box(a,y+1.11,.414,.36,.25,.052,0xc8e5eb);
    if(hole)box(a,y+1.11,.45,.061,.061,.01,frame);
    if(!hole&&n===4&&q.aid==='foil')rod(15,y+1.11,.45,13.52,1.18,1.14,.012,0xfffaac);
  }
  box(17,y+.69,.21,1.27,1.34,.16,frame);
  if(n>0){
    box(17,y+.87,.312,1.15,.79,.043,cream);
    for(const sign of [-1,1]){
      box(17+.36*sign,y+.87,.35,.239,.35,.053,0x2f737d);
      box(17,y+.87+.063*sign,.351,.50,.031,.03,frame);
      rod(17+.116*sign,y+.998,.381,17-.116*sign,y+.742,.381,.046,0xea352d);
    }
    if(n>=2)box(16.64,y+.92,.413,.123,.123,.09,turn?0xffd62f:0x75e8b9);
  }
}

// 아래를 향하는 기본 시점을 벽의 창·약도 높이로 올린다. 옆을 돌아보면 직접 조절한 시점을 유지한다.
function frame(cam,map,s,ratio){
  if(s.floor?.focus!==s.focus||s.dir!==0||s.z!==1||s.x!==s.floor.point[0])return;
  cam.fov=Math.max(cam.fov,84);
  const d=Math.max(1.18,.88/(Math.max(.33,ratio)*Math.tan(cam.fov*Math.PI/360)));
  cam.position.set(s.x,1.2+d*.25,.38+d);
  cam.lookAt(s.x,1.07,.38);
}

// 창가 왕복은 14칸. 후반에는 복도 일부가 물에 잠겨 한 칸에 두 걸음씩 든다.
export const floorNorth={key:'12-6',focus:'A',label:'동관 창가',extra:24,start,view,act,panel,draw,hide,frame};
