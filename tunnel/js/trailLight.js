// 1-2. 투명 덮개 가장자리의 띠는 빛을 광원 쪽으로 되돌린다.
// 눈과 등이 띠와 이루는 두 방향의 차이로 겨울이 보는 밝기를 정한다.
const ink='#102237',paper='#ffefce',mint='#76f1d9',blue='#77d7ff',gold='#ffc05b';
const at=(high,low,top)=>high?top:low;
function optics(q){
  const eye=at(q.up,147,70),lamp=at(q.high,157,80);
  const a=Math.atan2(lamp-113,322-82),b=Math.atan2(eye-113,322-56);
  const gain=q.cover?0:Math.exp(-(((a-b)/.105)**2));
  return {eye,lamp,gain,bright:gain>.5,edge:Math.round(113+266*Math.tan(a))};
}
const ready=(q,v)=>q.stopped&&q.separated&&q.up&&v.bright;
const path=(points,paint,stroke='none',w=1)=>'<path d="'+points+'" fill="'+paint+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
function scene(ui,q,v){
  const {box,line,dot,txt,svg}=ui,{eye,lamp,gain,bright,edge}=v;
  const beam=q.aux?blue:gold;
  let s=box(2,2,416,260,'#132d43','#31536c',13);
  s+=dot(242,73,32,'#e89753')+path('M4 107L68 44 122 87 191 53 242 85 301 39 417 94V169H4Z','#294862');
  s+=path('M4 134L78 100 108 120 175 87 207 111 302 78 417 125V180H4Z','#1c3c46');
  // 산장의 창과 아래로 잠겨 가는 굽잇길.
  s+=box(158,69,41,29,'#40374a','#40374a',1)+path('M148 72L179 50 210 72Z','#132538');
  for(const x of [164,184])s+=box(x,78,8,10,'#ffb850','#da9552',1);
  for(const x of [117,139,211,282,304,397])s+=path('M'+x+' 66l-13 36h7l-13 26h38l-13-26h7Z','#153241');
  s+=box(7,177,405,77,'#225b70','#225b70',4);
  for(let i=0;i<26;i++){
    const x=14+(i*41%359),y=184+(i*29%65);
    s+=line(x,y,x+12+(i%4)*3,y,i%4?'#437f8e':'#85ccd0',2);
  }
  s+=path('M4 219H254L354 249H4Z','#586370')+line(7,224,247,224,'#bdc9bd',3)+line(247,224,341,250,'#87d1da',3);
  for(const d of [0,1,2,3])s+=line(248+d*38,165+9*d,248+d*38,221+d*10,'#657f8e',5);
  s+=line(247,168,402,205,'#aac6c3',5);
  // 젖은 덮개와 안쪽의 주황 고리. 다시 선 높이에서만 홈 너머로 고리가 보인다.
  s+=box(301,57,96,119,'#334d55','#a4ceca',7)+box(310,66,78,99,'#12313f','#648394');
  s+=line(321,71,312,87,'#a6cee3',3)+line(340,71,312,121,'#a6cee3',2);
  for(const x of [324,343,362])s+=box(x,132,12,19,'#355868','#547680',1);
  s+=box(314,101,72,26,'#53787a','#8aaead',3);
  for(let i=0;i<6;i++)s+=path('M'+(315+i*11)+' 105l6 8-6 9h6l6-9-6-8Z',bright?'#fff8ae':'#719694');
  if(q.up&&bright)s+=line(367,91,384,91,gold,4)+dot(364,91,8,'none',gold);
  if(ready(q,v))s+=dot(364,91,13,'none',mint);
  if(ready(q,v)){
    // 아직 누구 것인지 읽을 수 없는 가방 표찰. 이름은 다음 난간에서 로봇으로 확인한다.
    s+=line(279,174,285,192,gold,3)+box(271,191,32,21,'#fff0c7','#db9d56',4);
    s+=line(276,196,293,196,'#1a8891',4)+line(279,202,301,206,'#deceaa',3);
    s+=line(271,206,287,211,'#659dac',3)+line(288,209,308,211,'#659dac',2);
  }
  // 겨울과 별도로 두 높이에 고정할 수 있는 등.
  s+=line(81,65,81,218,'#708da2',6)+line(71,219,92,219,paper,5);
  for(const y of [80,157])s+=line(74,y,89,y,paper,4);
  if(q.up){
    s+=line(35,147,23,218,ink,14)+line(34,145,49,216,ink,14);
  }else s+=path('M25 218L22 200 50 199 51 216','none',ink,15);
  s+=line(33,eye+12,33,q.up?151:197,'#ef8c31',29)+line(18,eye+18,18,eye+41,'#a75027',11);
  s+=dot(38,eye-2,19,'#ffcb9c')+path('M21 '+(eye+5)+'q-7-30 15-28q20-3 25 14l-24 4-6 12Z',ink);
  s+=dot(51,eye-1,5,paper)+dot(53,eye-1,3,ink);
  s+=box(65,lamp-9,28,18,ink,beam,4)+box(89,lamp-11,10,22,beam,beam,2);
  if(!q.cover)s+=line(40,eye+20,52,eye+40,'#df7621',9)+line(52,eye+40,65,eye+25,'#ffc891',7);
  if(q.cover){
    s+=line(99,lamp,115,lamp+(113-lamp)*.072,beam,5)+line(116,lamp-20,116,lamp+16,'#ffc891',9);
    s+=line(43,eye+24,78,eye+36,'#e98027',11)+line(78,eye+36,116,lamp+6,'#e98027',10);
  }else{
    s+=path('M99 '+(lamp-3)+'L322 101V125L99 '+(lamp+3)+'Z',q.aux?'#396881':'#836340');
    s+=line(99,lamp+(113-lamp)*17/240,322,113,beam,2);
    // 점선은 돌아오는 빛이 눈 근처를 지나는지 보여 준다.
    if(q.aux){
      s+='<g opacity=".56">'+path('M322 113L56 '+(edge-20)+'V'+(edge+20)+'Z','#51859f')+'</g>';
      s+=line(322,113,56,edge,blue,3,'stroke-dasharray="8 7"');
    }
    else s+=line(322,113,240,113+(edge-113)*82/266,paper,2);
    s+=dot(322,113,4+gain*6,bright?'#fffbd1':'#8aafb7');
    if(bright){
      s+=dot(54,eye,4,'#fffcad')+dot(54,eye,10,'none',gold);
      s+=line(322,96,322,130,paper,2)+line(304,113,340,113,paper,2);
    }
  }
  // 젖은 길로 달려가다가 겨울이 비춘 곳을 돌아보고 멈춘 도윤.
  const stop=q.stopped;
  s+='<g transform="translate('+(stop?220:263)+' 217)">';
  if(!q.moved)s+='<animateTransform attributeName="transform" type="translate" from="139 217" to="263 217" dur=".83s" fill="freeze"/>';
  if(q.justStopped)s+='<animateTransform attributeName="transform" type="translate" from="263 217" to="220 217" dur=".4s" fill="freeze"/>';
  if(!stop){
    for(let j=0;j<3;j++)s+=line(-50-j*6,-34+j*9,-19,-34+j*9,'#8cbec7',2);
    s+=path('M-26 -7L-9 -18 2 -21 15 -29 22 0','none',ink,9);
  }else s+=line(-2,-21,-8,0,ink,9)+line(4,-21,12,0,ink,9);
  const dx=stop?-4:12;
  s+=line(0,-22,dx,-42,'#5684b2',18)+line(dx,-40,stop?-24:28,stop?-29:-46,'#97bce4',7);
  s+=dot(dx,-53,12,'#ffd4a3')+path('M'+(dx-13)+' -51q-1-15 14-15q11 0 12 11l-21 2v3Z',ink);
  s+=dot(dx+(stop?-7:7),-52,2,ink);
  if(stop)s+=line(-20,4,23,4,mint,3)+dot(-12,-51,2,ink)+line(5,-40,11,-25,'#396182',6);
  else s+=line(4,-42,-16,-31,'#41668d',6);
  s+='</g>';
  s+=txt(12,26,q.up?'눈 높이 · 서서':'눈 높이 · 숙여서',paper,16,'start');
  s+=txt(406,26,q.high?'등 · 위칸':'등 · 아래칸',beam,16,'end');
  s+=box(9,231,402,26,ink,ink,4);
  const foot=ready(q,v)?'주황 고리가 보인다':q.cover?'빛을 가렸다':bright?'띠가 반짝인다':'띠가 흐리다';
  s+=txt(18,250,stop?'도윤 · 멈춤':'도윤 → 물가',stop?mint:gold,16,'start')+txt(399,250,foot,paper,16,'end');
  const alt=[stop?'도윤이 멈췄다':'도윤이 물가로 달려간다',q.up?'눈 위':'눈 아래',q.high?'등 위':'등 아래',foot,
    q.cover?'빛을 손으로 가렸다':q.aux?'도윤이 비춘 파란 점선':'빛이 등 쪽으로 돌아온다'].join(' · ');
  return svg(264,s,alt);
}

export function trailLight(ui,options={}){
  const {grid,btn}=ui,lantern=!!options.lantern;
  const q={up:false,high:false,aux:false,cover:false,stopped:false,separated:false};
  const task={
    title:'되돌아온 불빛',size:6,lantern,mirrorKeys:4,path:[5,5,3,0,5],
    feedback:'겨울 “도윤아, 잠깐! 내가 비출 때마다 저기가 반짝여.”',
    get goal(){
      const v=optics(q);
      if(!q.stopped)return '물가로 달려가는 도윤에게 불빛의 정체 보여 주기';
      if(q.cover)return '손을 떼고 불빛이 다시 오는지 보기';
      if(!q.separated)return '등은 그대로 두고 눈높이를 바꿔 보기';
      if(!q.up)return '일어서서 덮개 위쪽 살피기';
      return v.bright?'빛난 띠 위의 주황 고리 당기기':'서 있는 자리에서 반짝임 되찾기';
    },
    get hint(){
      const v=optics(q);
      if(!q.stopped)return v.bright?'손으로 등 앞을 가려 봐. 저 불빛도 같이 꺼질까?':'눈과 등을 같은 높이에 두면 띠가 보여. 그때 등 앞을 가려 봐.';
      if(q.cover)return 'E로 손을 치워 봐. 몸이나 등을 옮길 때도 손을 떼게 돼.';
      if(!q.separated)return q.up?'등은 두고 몸을 숙여 봐.':'등은 두고 일어서 봐.';
      if(!q.up)return '고리는 덮개 위쪽에 있어. 일어서 보자.';
      return v.bright?'주황 고리가 보일 때 당겨.':'빛이 등 쪽으로 돌아와. 등도 눈 옆으로 올려 봐.';
    },
    act(i){
      if(task.done||![0,1,2,3,4,5].includes(i)||i===4&&!lantern)return false;
      q.moved=true;q.justStopped=false;
      const before=optics(q);
      if(i===5&&ready(q,before)){
        task.done=true;
        task.receipt={light:q.aux?'lamp':'torch'};
        return;
      }
      if(i===4){
        q.aux=!q.aux;
        task.feedback=q.aux?'도윤 “비상등도 비춰 볼게. 돌아오는 빛이 보여?”':'겨울 “선생님 손전등으로 다시 볼게.”';
      }else if(i===5){
        if(!q.cover&&!before.bright){task.feedback='가리기 전부터 희미해. 눈과 등 높이를 맞춰 보자.';return;}
        if(!q.cover&&!q.stopped){
          q.justStopped=q.stopped=true;
          task.feedback='도윤 “어? 네가 가리니까 같이 꺼졌어.” 도윤이 물가에서 멈췄다.';
        }else if(!q.cover){
          task.feedback='겨울 “또 같이 꺼졌어.”';
        }else{
          task.feedback=q.stopped?'도윤 “손 떼니까 다시 보여? 나도 옆에서 볼게.”':'겨울 “두 불빛이 같이 사라지는지 보자.”';
        }
        q.cover=!q.cover;
      }else{
        const body=i===3||i===1,change=body?'up':'high',up=i===3||i===0;
        if(q[change]===up){task.feedback=body?(up?'이미 서 있다.':'이미 몸을 숙였다.'):(up?'등은 위칸에 있다.':'등은 아래칸에 있다.');return;}
        const released=q.cover;
        q[change]=up;q.cover=false;
        const v=optics(q);
        if(released&&!v.bright)task.feedback=body?
          (up?'겨울 “손을 떼고 일어났는데도 희미해. 등은 그대로인데.”':'겨울 “손을 떼고 숙여도 희미해. 등은 그대로인데.”'):
          (up?'겨울 “손을 떼고 등만 올렸는데도 희미해.”':'겨울 “손을 떼고 등만 내렸는데도 희미해.”');
        else if(!v.bright)task.feedback=body?'겨울 “등은 그대로인데 내가 움직이니까 안 보여.”':'겨울 “등만 옮겨도 반짝임이 사라져.”';
        else if(!q.stopped)task.feedback='도윤 “또 반짝였어!” 겨울 “잠깐만, 불빛을 가려 볼게.”';
        else if(q.up)task.feedback='도윤 “등 쪽으로 빛이 돌아오네. 반사띠야! 위에 주황 고리 보여?”';
        else task.feedback='리안 “고개를 숙이니까 덮개 위는 가려져.”';
      }
      if(q.stopped&&!q.cover&&!optics(q).bright)q.separated=true;
    },
    view(){
      const v=optics(q),prompt=ready(q,v)?'고리 당기기':q.cover?'손 치우기':'빛 가리기';
      return scene(ui,q,v)+grid(3,[
        btn(3,'W 일어서기',q.up?'fl-on':''),btn(0,'D 등 올리기',q.high?'fl-on':''),btn(5,'E '+prompt,'fl-warn'),
        btn(1,'S 숙이기',!q.up?'fl-on':''),btn(2,'A 등 내리기',!q.high?'fl-on':''),
        lantern?btn(4,q.aux?'L 비상등 끄기':'L 비상등 부탁하기',q.aux?'fl-on':''):''
      ]);
    }
  };
  return task;
}
