// 1-6 B. 수조 옆면에서 왼쪽 부력통을 움직인다. 물에 잠긴 통에 공기를 가둬 받침을 띄운다.
// 받침, 물통과 신호는 같은 상태에서 그린다. 도윤이 잡는 고정쇠는 두 통이 받침에 닿아야 걸린다.
const navy='#102134',sky='#674961',mist='#e6effb',mint='#86f2d0',sun='#ffd384',amber='#ffb654',water='#2d91c2',low='#ff9780';
const path=(d,fill,stroke='none',w=1.5)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
const group=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>';
function section({svg,line,box,txt,dot},q){
  const ready=q.raised,tilt=ready?0:-14,x=q.side?137:51,y=ready?151:[208,148,86][q.level];
  const status=ready?'수신 양호':'잡음',label=q.wet?'물':q.cap?'공기':'비움';
  // 해가 지는 마당. 꺾인 쪽이 통을 빼낼 정비 공간이다.
  let g=box(0,0,420,257,sky,navy)+dot(106,76,24,'#ffb45a')+
    path('M0 78L45 58 80 91 113 73 161 89 242 56 296 82 380 45 420 64V145H0Z','#533e55')+
    path('M0 89L48 74 104 101 133 88 192 104 253 82 314 97 386 72 420 79V151H0Z','#263447')+
    box(321,80,93,64,'#633f38',navy)+path('M313 81L368 45 419 81Z','#9d5842',navy,3)+
    box(346,87,47,36,sun,navy,3)+line(369,88,369,122,navy,4)+line(347,104,391,104,navy,3)+
    box(5,6,117,31,navy,sky)+(ready?dot(20,21,5,low)+txt(71,28,'녹음 1건',mist,18):txt(63,28,'일몰 직전',sun,18))+
    box(276,6,139,31,navy,sky)+txt(285,28,status,ready?mint:mist,18,'start');
  for(let i=0;i<4;i++)g+=box(368+i*10,26-i*4,6,5+i*4,ready?mint:i?'#516476':low,navy,1);
  g+=box(3,132,414,121,'#122e49','#7191a6',8)+box(7,145,406,104,'#155075','none',5);
  for(let i=0;i<11;i++)g+=line(10+i*37,145,34+i*37,145,'#91e3f6',2);
  g+=txt(369,169,'수면',mist,17)+line(337,151,348,159,mist,2);
  // 오른쪽 통의 고정축, 수평 기준과 안테나. 받침과 기둥이 한 몸으로 돌아간다.
  g+=line(101,115,306,115,sun,2,'stroke-dasharray="6 6"');
  let mast=box(103,107,208,15,'#919eb2',navy,3)+line(112,113,175,113,'#ffd784',4)+
    box(200,31,10,78,'#e3edf1',navy,4)+box(191,91,28,17,'#517092',navy,3)+
    line(164,45,246,45,navy,9)+line(164,45,246,45,mist,5)+line(180,65,230,65,navy,9)+
    line(180,65,230,65,mist,5)+dot(205,25,8,ready?mint:low,navy);
  if(ready)for(const d of [-1,1])for(const r of [15,26])
    mast+=path('M'+(205+d*r)+' 12 q'+(d*11)+' 13 0 26','none',mint,2.6);
  for(const a of [137,281]){
    mast+=box(a-25,121,50,9,'#cfd9e2',navy,2);
    for(const k of [-1,1])mast+=box(a+k*33-3,117,6,25,'#e5edf0',navy,2);
  }
  // 낮아진 왼쪽 받침에는 수신선의 금속 접점이 벌어져 있다.
  g+=path('M331 95H133V102','none',navy,5)+path('M331 95H133V102','none',ready?mint:'#98b2c2',2)+
    box(122,100,22,7,ready?mint:amber,navy,2);
  mast+=box(122,106,22,6,ready?mint:amber,navy,2);
  g+='<g transform="rotate('+tilt+' 281 115)">'+mast+'</g>'+dot(281,115,7,navy,mist);
  function drum(x,y,word,wet,cap,active){
    const rim=active?amber:'#91ddcf',fill=wet?'#47b4df':cap?'#d0fff0':'#ffe4b3';
    return group(x,y,box(-29,-20,58,40,fill,navy,8)+box(-30,-22,60,44,'none',rim,7)+
      (wet?path('M-24 -11Q-16 -17 -8 -11T8 -11T24 -11','none','#e1faff',2):'')+
      box(-34,-5,6,14,cap?navy:low,navy,1)+(cap?box(-37,-6,5,16,rim,navy,1):'')+
      txt(0,7,word,navy,18));
  }
  g+=drum(281,151,'공기',false,true,false);
  if(!ready){
    g+=line(137,173,137,184,sun,2,'stroke-dasharray="3 3"')+
      path('M112 230v5h50v-5','none',sun,3)+txt(274,208,'낮은 쪽',sun,18)+
      path('M232 202H206L166 171','none',sun,2)+path('M166 171l4 11 7 -8Z',sun);
  }else g+=txt(270,207,'수신선이 이어졌다',mint,18);
  if(q.fx==='rise'||q.fx==='jump'){
    const top=ready?182:179;
    g+=line(x,222,x,top+4,mint,4)+path('M'+x+' '+top+'l-9 13h18Z',mint);
    for(const d of [-1,1])g+=path('M'+(x+d*32)+' 149q'+(d*10)+' -19 '+(d*13)+' -12','none',mist,3);
  }
  if(q.fx==='pour'){
    g+=path('M20 88Q8 86 14 144','none','#8ce2ff',5)+dot(9,130,3,mist)+dot(18,138,2,mist);
  }
  if(q.fx==='flood'||(q.wet&&!q.level)){
    for(const [dx,dy,r] of [[-27,-31,4],[-35,-43,3],[-29,-53,2.5]])g+=dot(x+dx,y+dy,r,'none',mist);
  }
  // 통을 놓으면 떠오른다. 받침 아래에서 놓을 때만 그 힘이 안테나까지 전달된다.
  let moving=drum(x,y,label,q.wet,q.cap,true);
  const from=q.from;
  if(from&&from!==x+','+y){
    const [a,b]=from.split(',').map(Number);
    moving='<g class="la-move" style="--left:'+(a-x)+'px;--up:'+(b-y)+'px">'+moving+'</g>';
  }
  g+=moving;
  const mark=q.cap?'마개 닫힘':'마개 열림';
  g+=box(315,221,98,28,navy,q.cap?mint:amber,5)+txt(364,241,mark,q.cap?mint:amber,17);
  const info=(ready?'안테나가 바로 섰다. 녹음 한 건. ':'왼쪽으로 기운 안테나. ')+(q.side?'왼쪽 받침 아래':'받침 밖')+
    '의 노란 물통. '+label+', '+mark+'. '+status+'.';
  return '<style>@media(prefers-reduced-motion:no-preference){.la-move{animation:la-rise .21s ease-out}@keyframes la-rise{from{transform:translate(var(--left),var(--up))}to{transform:none}}}</style>'+svg(257,g,info);
}
export function lodgeAntenna(ui){
  const {grid,btn}=ui,undo=[];
  let q={side:1,level:0,wet:true,cap:false,raised:false};
  function goal(){
    if(q.raised)return '마지막으로 도윤과 받침을 고정하자.';
    if(q.wet)return '물에 가라앉은 노란 통을 꺼내 물을 빼자.';
    if(!q.cap)return '다시 물이 들어오지 않게 마개를 잠그자.';
    return '낮은 받침 밑에서 놓아 떠오르는 힘을 전달하자.';
  }
  function hint(){
    if(q.raised)return '고정쇠를 걸면 손을 떼도 받침이 움직이지 않아.';
    if(q.wet)return q.side?'노란 통을 왼쪽으로 빼면 위가 트여.':q.level===2?'이제 입구가 수면보다 높아. 통을 기울여 봐.':'통 전체가 물 밖으로 나올 때까지 올려.';
    if(!q.cap)return '도윤에게 마개를 부탁해. 입구가 열리면 다시 물이 들어가.';
    return q.side?'통 위에 낮은 받침이 있어. 놓으면 바로 그쪽을 들어 올려.':
      q.level?'아래로 눌러서 받침 밑으로 들어갈 깊이까지 내려.':'오른쪽으로 밀어 낮은 받침 아래에 끼워.';
  }
  function use(){return q.raised?'고정쇠 걸기':q.cap?'통 놓기':q.wet?'물 빼기':'함께 닫기';}
  return {title:'산장 안테나',size:6,path:[2,3,3,5,5,1,1,0,5,5],get goal(){return goal();},get hint(){return hint();},
    feedback:'도윤 “양쪽이 다 떠야 하는데… 왼쪽 통에 물이 찼어. 겨울아, 옆으로 빼 볼래?”',
    view(){return section(ui,q)+grid(3,[btn(2,'← 왼쪽 A'),btn(3,'올리기 W'),btn(0,'오른쪽 D →'),btn(4,'한 동작 전'),btn(1,'내리기 S'),btn(5,use()+' E','fl-on')]);},
    act(i){
      this.cue=null;
      const tell=(msg,cue)=>{this.feedback=msg;this.cue=cue;};
      if(i===4){
        if(!undo.length)return tell('아직 옮기지 않았어.');
        q=undo.pop();return tell('한 동작 되돌렸다. '+goal());
      }
      const change=(next,msg,cue)=>{
        undo.push(q);if(undo.length>32)undo.shift();
        const from=(q.side?137:51)+','+(q.raised?151:[208,148,86][q.level]);
        q={...q,from,fx:'',...next};tell(msg,cue);
      };
      if(q.raised){
        if(i!==5)return tell('도윤 “수평이야. 고정쇠만 걸면 돼!”');
        this.done=true;return;
      }
      if(i===2||i===0){
        if(q.side===(i===0?1:0))return tell(q.side?'오른쪽에는 통을 받치는 기둥이 있어.':'수조 왼쪽 끝이야. 여기서는 위로 올릴 수 있어.');
        if(q.level)return tell('통이 받침에 걸려. 받침보다 아래로 눌러 봐.');
        return change({side:1-q.side},q.side?'겨울 “물통을 빼냈어. 위로 띄울게.”':q.cap?
          '도윤 “바로 거기야. 손을 떼 봐!”':'물이 든 통은 받침을 밀어 올리지 못해. 왼쪽으로 빼자.','splash');
      }
      if(i===3){
        if(q.side)return tell('바로 위가 받침이야. 왼쪽은 비어 있어.');
        if(q.level===2)return tell('물통 전체가 물 밖에 있어. '+goal());
        return change({level:q.level+1},q.level?'겨울 “입구까지 다 나왔어.”':q.wet?'옆구리의 빨간 구멍이 아직 잠겨 있다.':'손에 힘을 풀자 통이 올라왔다.','splash');
      }
      if(i===1){
        if(!q.level)return tell('수조 바닥이야. 옆으로 밀 수 있어.');
        if(!q.cap&&!q.wet)return change({level:0,wet:true,fx:'flood'},'열린 구멍으로 물이 쏟아져 들어왔다. 도윤 “다시 올려 줘. 이번엔 마개 꼭 닫을게.”','splash');
        return change({level:q.level-1},q.cap?(q.level===2?'통이 물에 뜬다. 조금 더 눌러 보자.':'겨울 “자꾸 떠올라. 누른 채로 옆으로 옮겨야겠어.”'):'물통을 다시 담갔다.','splash');
      }
      if(i!==5)return;
      if(q.wet){
        if(q.level<2)return tell('물속에서 기울이니 물만 들락거린다. 물 밖으로 꺼내자.','splash');
        return change({wet:false,fx:'pour'},'물이 빠졌다. 도윤 “고무 마개 찾았어. 통 잡아 줄래?”','splash');
      }
      if(!q.cap)return change({cap:true},'도윤 “꽉 닫았어. 이젠 물이 못 들어가.”','mtick');
      if(!q.side)return change({level:1,fx:'jump'},'통만 떠올랐다. 받침 아래에서 놓아야 같이 올라간다.','splash');
      return change({raised:true,fx:'rise'},'통이 받침을 밀어 올리자 잡음이 잦아들었다. 민서 “들리세요? 저 민서예요!”','radioNoise');
    }
  };
}
