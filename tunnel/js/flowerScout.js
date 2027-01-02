// 꽃집 배달문. 같은 벨과 그 거울상은 동시에 켜진다. 로봇을 옮겨 깊이의 차이를 확인한다.
const cream='#fff4db',mint='#98f5dc',gold='#ffce77',slate='#89b6ca';
const place=(x,y,body,sx=1,sy=sx)=>'<g transform="translate('+x+' '+y+') scale('+sx+' '+sy+')">'+body+'</g>';
const path=(d,c,stroke='none',w=1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
export function bloom(x,y,size,pulse=false){
  let petals='';
  for(let i=0;i<6;i++)petals+='<ellipse cy="-15" rx="9" ry="14" transform="rotate('+i*60+')" fill="#f77864" stroke="#ffbb89" stroke-width="1.5"/>';
  const glow='<g'+(pulse?' class="flower-beacon"':'')+'><circle r="30" fill="#ffcb6d" opacity=".24"/><circle r="12" fill="#ffe06f"/><circle r="7" fill="#fffbd5"/></g>';
  return place(x,y,petals+'<circle r="13" fill="#8c4638"/>'+glow,size);
}

export function flowerScout({svg,line,txt,box,dot,note,grid,btn},lead){
  // 고정된 레일을 따라 카메라가 한 칸 움직일 때의 화면상 이동량은 깊이에 반비례한다.
  const s={x:0,seen:false,arm:'',done:false},history=[];
  const rail=()=>['왼쪽 끝','가운데','오른쪽 끝'][s.x+1];
  let reply='리안 “양쪽이 똑같이 깜박여. 벨이 두 개야?”';
  function goal(){
    if(s.arm==='glass')return '유리에서 로봇 팔을 거두고 다시 고르자.';
    if(s.arm==='bell')return '꽃 옆 첫 두 음을 확인하고 호출기로 가자.';
    return s.seen?'실제로 누를 수 있는 벨을 골라 보자.':'로봇을 옆으로 옮겨 두 불빛을 비교하자.';
  }
  function hint(){
    if(s.arm)return s.arm==='glass'?'손끝이 마주 닿은 쪽은 거울이야. 팔을 거둔 뒤 반대편을 눌러.':'꽃에서 시작해 오른쪽으로 읽어. 첫 두 음은 '+lead+'야.';
    return '옆으로 움직이면 가까운 물체가 화면에서 더 많이 움직여. 거울 속 꽃은 유리 너머에 있는 것처럼 보여.';
  }
  function act(i){
    if(i===4){
      if(!history.length){reply='아직 레일 한가운데야.';return false;}
      Object.assign(s,history.pop());reply='한 동작 되돌렸다.';return;
    }
    if(s.arm){
      if(i!==5){reply=s.arm==='glass'?'팔 끝이 유리에 닿았어. 먼저 팔을 거두자.':'진짜 벨을 찾았어. 호출기로 가자.';return false;}
      if(s.arm==='bell'){s.done=true;return;}
      history.push({...s});s.arm='';reply='민서 “유리에 내 얼굴도 보이네. 그럼 진짜 벨은?”';return;
    }
    if(i===0||i===2){
      const x=s.x+(i===0?1:-1);
      if(Math.abs(x)>1){reply='레일 끝이야. 반대 방향으로 움직일 수 있어.';return false;}
      history.push({...s});s.x=x;s.seen=true;
      reply=x?'도윤 “빈 원이 아까 위치야. 어느 쪽이 더 가까워 보여?”':'두 꽃의 화살표가 서로 반대다. 옆으로 다시 움직여 봐도 돼.';return;
    }
    if(!s.seen){reply='겨울 “일단 옆으로 비켜 볼게. 같은 꽃이 두 번 보이는 건가?”';return false;}
    if(i===5){reply='왼쪽 벨과 오른쪽 벨 중에서 직접 골라 보자.';return false;}
    history.push({...s});s.arm=i===3?'glass':'bell';
    reply=s.arm==='glass'?'로봇 팔이 유리에 닿았다. 그 너머에 똑같은 손끝이 비친다. 벨은 눌리지 않았다.':
      '딸깍. 꽃 아래 불이 오른쪽으로 켜진다. 민서 “'+lead+'… 뒤에 세 음 더 있어!”';
  }
  const defs='<defs><style>@keyframes flowerSignal{0%,36%,100%{opacity:1}50%,84%{opacity:.12}}@media(prefers-reduced-motion:no-preference){.flower-beacon{animation:flowerSignal 1.65s ease-in-out infinite}}</style><clipPath id="flower-feed"><rect x="2" y="2" width="416" height="213" rx="10"/></clipPath></defs>';
  function plate(x,reflected){
    const lit=s.arm==='bell';
    const body=box(-42,-49,84,113,'#18333d','#7299a4',13)+
      box(-36,-42,72,78,'#0b1c26','#36565f',10)+
      path('M-9 25Q-28 27 -28 12Q-15 13 -9 25M-7 24Q14 23 19 15Q22 33 -7 29Z','#82ccb0')+
      bloom(0,-5,.96,!lit)+line(-27,49,24,49,lit?mint:gold,4)+path('M13 42L27 49L13 56','none',lit?mint:gold,4);
    return place(x,96,body,reflected?-.78:1,reflected?.78:1);
  }
  function arm(x,y,glass){
    const beam=(u,v)=>line(u.x,u.y,v.x,v.y,'#0d1b25',17)+line(u.x,u.y,v.x,v.y,'#e0a35d',11)+dot(u.x,u.y,10,'#40596c',cream)+dot(u.x,u.y,4,cream);
    const elbow={x:175+(x-175)*.4,y:177},finger={x,y:y+18};
    const pad=box(-9,-5,18,17,'#456575',cream,4)+box(-4,-16,8,13,mint,mint,2);
    let p=beam({x:188,y:222},elbow)+beam(elbow,finger)+place(finger.x,finger.y,pad);
    if(glass)p+='<g opacity=".75">'+line(x,y-14,x+27,45,slate,10)+place(x,y-14,pad,-1,-1)+'</g>'+
      line(x-19,y+2,x-11,y+2,gold,3)+line(x+11,y+2,x+19,y+2,gold,3)+line(x-13,y-12,x-8,y-7,gold,2)+line(x+9,y+11,x+15,y+15,gold,2);
    return p;
  }
  function frame(){
    const {x}=s,far=129-28*x,glass=129-39*x,near=278-54*x;
    let p=box(0,0,420,218,'#152934','#284355');
    for(let i=-1;i<10;i++)p+=line(i*56-32*x,0,i*56-32*x,173,'#294654',4);
    p+=box(-4,171,428,49,'#314757')+box(glass-71,25,142,148,'#345869','#7ca6b5',4)+
      box(glass-65,31,130,136,'#254657','#72a8ba',2)+plate(far,true);
    for(const shift of [-16,0,14])p+=line(glass-38+shift,161,glass+37+shift,37,'#bdedff',shift?2:8,'opacity=".28"');
    p+=line(near+12,155,near+12,166,'#101923',6)+line(near+12,166,near+120,166,'#101923',6)+plate(near,false);
    for(const d of [-1,1]){
      const center=210+d*215-x*82;
      p+=box(center-62,148,124,79,'#72594a','#aa8965',5);
      for(let j=0;j<3;j++)p+=box(center-64,153+22*j,128,17,'#966c4c','#c79f78',2)+dot(center+d*52,162+22*j,2,'#24353a');
    }
    if(s.arm==='glass')p+=arm(far,93,true);
    else if(s.arm==='bell')p+=arm(near,91,false)+box(103,169,214,39,'#102432',mint,7)+bloom(133,188,.46)+txt(219,196,lead+'  →',mint,21);
    else if(x){
      for(const [start,end] of [[129,far],[278,near]]){
        p+=line(start,190,end,190,cream,3)+dot(start,190,7,'#101f2c',cream)+dot(end,190,7,mint);
      }
    }
    p+=box(far-42,6,84,27,'#0a1924',slate)+txt(far,25,'1  왼쪽',cream,16)+box(near-48,6,96,27,'#0a1924',slate)+txt(near,25,'2  오른쪽',cream,16);
    let alt='로봇은 '+rail()+'. 왼쪽 꽃 밑에 왼쪽 화살표, 오른쪽 꽃 밑에 오른쪽 화살표.';
    if(s.arm==='glass')alt+=' 유리 위에서 로봇 손끝과 반사된 손끝이 만났다.';
    else if(s.arm==='bell')alt+=' 눌린 꽃 아래 '+lead+'가 켜졌다.';
    else if(x)alt+=' 가운데에서 봤을 때보다 왼쪽 꽃은 28, 오른쪽 꽃은 54만큼 움직여 보인다.';
    return svg(217,defs+'<g clip-path="url(#flower-feed)">'+p+'</g>',alt);
  }
  return {title:'꽃집 수색 로봇',size:6,path:[2,1,5],act,get done(){return s.done;},get goal(){return goal();},get hint(){return hint();},get feedback(){return reply;},
    view(){
      const move=s.arm?grid(2,[btn(4,'되돌리기'),btn(5,s.arm==='glass'?'팔 거두기 E':'확인 E','fl-on')]):
        grid(3,[btn(2,'← 비키기 A'),btn(4,'되돌리기'),btn(0,'비키기 D →')])+
        grid(2,[btn(3,'1  왼쪽 벨 누르기',s.seen?'fl-on':''),btn(1,'2  오른쪽 벨 누르기',s.seen?'fl-on':'')]);
      return frame()+note('로봇 · '+rail(),s.arm==='glass'?'유리 앞에서 멈춤':s.arm==='bell'?'같은 음으로 응답':s.x?'○ 처음 위치　● 지금':'꽃 두 송이')+move;
    }};
}
