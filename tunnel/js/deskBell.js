// 2-1. 전화함 안의 알림 회로. 수화기가 누르는 스위치와 음성선은 별개다.
// 현장과 확대 화면 모두 같은 두 박자로 표시등과 타격봉을 움직이고 소리를 낸다.
export function bellBeat(clock,dt,on){
  if(!on){clock.t=0;return {hit:false,flash:0};}
  const t=clock.t||0,next=t+Math.min(.09,Math.max(0,dt));
  const hit=t<.12&&next>=.12||t<.415&&next>=.415;
  clock.t=next%2.64;
  const glow=t=>Math.max(0,1-Math.abs(t)/.115);
  return {hit,flash:hit?1:glow(clock.t-.12)+glow(clock.t-.415)};
}
export function ringPanel(panel,clock,dt){
  if(!panel)return;
  const {hit,flash}=bellBeat(clock,dt,true);
  // 조작을 멈췄을 때는 두 번째 묶음까지만 들려 준다.
  if(hit)clock.count=(clock.count||0)+1;
  const k=flash.toFixed(2);
  if(k!==clock.k){
    clock.k=k;
    panel.querySelector('[data-hammer]')?.setAttribute('transform','translate('+Math.round(flash*19)+' 0)');
    panel.querySelector('[data-strike]')?.setAttribute('opacity',k);
  }
  return hit&&clock.count<=4;
}
const ink='#0a1c29',blue='#83dcff',pale='#f4f7ef',gold='#ffd171',mint='#76ebc4',off='#587283';
function panel({svg,box,line,txt,dot},q){
  const down=!q.up||q.press,wire=down?blue:off,link=down?gold:off;
  const y=down?127:103,bar=down?169:144;
  const title=q.press?'손으로 누름':q.up?'손을 뗌':'수화기로 누름';
  const status=down?'똑, 똑':'조용함',cover=q.up?-48:0;
  const path=(d,c,w)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  let p=box(3,3,236,225,'#142e40','#345064',12)+box(247,3,170,225,'#162939','#435d70',12)+
    txt(16,26,'책상 전화',pale,17,'start')+txt(222,26,title,gold,16,'end')+
    txt(261,26,'벽 전화함',pale,17,'start')+txt(404,26,status,down?gold:mint,16,'end');
  // 수화기 바닥과 눌림판은 같은 높이. 전선을 받치는 두 접점 사이에는 실제 간격이 생긴다.
  p+=box(14,130,212,67,ink,off,9)+
    box(23,115,29,16,'#34566b',off)+box(182,115,30,16,'#34566b',off)+
    path('M36 90C15 114 14 53 13 98S26 196 8 187','#081623',6)+
    box(80,y-8,34,10,gold,'#b8863c',4)+line(97,y,97,bar-5,gold,6);
  // 파란 선은 회색 접점에서 멈추거나, 닫힌 접점을 통해 막대까지 이어진다.
  p+=path('M48 169V190H266V151H280',blue,4)+path('M166 169H251V109H280',wire,4)+
    line(48,169,166,bar,link,6)+dot(48,169,7,gold,ink)+dot(166,169,7,link,ink)+
    txt(118,219,down?'접점 닫힘':'접점 열림',down?gold:mint,17);
  p+='<g transform="translate(0 '+cover+')">'+
    path('M38 108L43 90Q92 78 183 90L200 108','#152233',28)+
    path('M38 108L43 90Q92 78 183 90L200 108','#ead9af',23)+
    line(69,88,156,88,'#fff2cf',4)+box(86,93,23,26,'#ead9af','#ead9af',4)+
    box(18,98,48,21,pale,'#909399',7)+box(175,98,46,21,pale,'#909399',7)+
    line(24,114,59,114,'#728693',3)+line(183,114,214,114,'#728693',3)+'</g>';
  if(q.press)p+=path('M139 73Q103 70 97 88V108','#452e2a',19)+
    path('M158 78Q103 67 97 88V110','#efbf97',15)+path('M147 77L168 97 172 107','#e9ab86',16)+
    path('M157 80L180 110','#385e74',23)+line(96,110,96,115,pale,4);
  else if(q.up)p+=line(96,81,96,90,gold,3)+path('M90 86L96 92 102 86',gold,3);
  // 전자석 안에서 밀려난 철심이 금속판을 친다. 선과 램프의 색 외에 간격과 글자도 바꾼다.
  p+=box(272,40,119,35,ink,off,7)+dot(289,57,7,down?gold:off)+txt(340,63,'표시등',down?pale:off,16)+
    box(275,100,49,58,'#3b5568',off)+box(383,84,12,96,'#c0dfdd',pale,4)+
    dot(389,94,3,ink)+dot(389,171,3,ink)+
    (down?'<g data-hammer="">':'<g>')+line(280,129,354,129,'#def6f1',10)+box(350,113,15,32,gold,'#85572b',4)+'</g>';
  for(let k=0;k<5;k++)p+=line(280+k*9,105,283+k*9,155,link,6);
  if(down)p+='<g data-strike="" opacity="0">'+dot(289,57,11,'#fff4ac')+line(378,87,370,78,gold,4)+line(400,91,408,84,gold,4)+
    line(379,162,369,172,gold,4)+line(400,162,409,171,gold,4)+'</g>';
  p+=txt(303,188,'막대',gold,16)+txt(385,202,'판',pale,16)+txt(330,220,down?'표시등 켜짐':'표시등 꺼짐',down?gold:mint,16);
  return svg(232,p,'책상 전화와 벽 전화함. '+title+'. '+(down?'접점이 닫혀 막대가 판을 두 번 친다.':'접점이 열리고 막대가 멎었다.'));
}

export function deskBell(ui){
  const {grid,btn}=ui;
  let q={up:false,press:false,seen:false,checked:false,dial:false};
  const past=[];
  const first='수화기 밑에 노란 받침이 눌려 있다.';
  const lab={
    title:'숙직실 전화',size:6,path:[3,2,0,5],feedback:first,
    get inside(){return q.up&&!q.press;},
    get goal(){
      if(!q.up)return q.checked?'다시 수화기를 들고 구조 요청하기':'수화기를 들어 누가 두드리는지 확인하기';
      if(q.press)return '수화기를 든 채 받침에서 손 떼기';
      return q.checked?'외부 회선으로 구조 요청하기':'수화기를 든 채 소리가 난 까닭 찾기';
    },
    get hint(){
      if(!q.up)return 'W로 수화기를 들어. 받침 아래 두 점이 어떻게 바뀌는지 봐.';
      if(q.press)return 'D로 손만 떼고 오른쪽 판을 봐. 불빛과 소리가 함께 멎을까?';
      if(!q.checked)return '수화기는 계속 들고 A로 노란 받침만 눌러 봐. 전화함 안에서 무엇이 움직일까?';
      return '이제 수화기를 든 채 E로 구조 전화를 걸자.';
    },
    view(){
      return panel(ui,q)+grid(3,[btn(2,'받침 누르기 A'),btn(3,'들기 W',!q.up?'fl-on':''),btn(0,'손 떼기 D'),
        btn(4,'한 동작 전'),btn(1,'놓기 S'),btn(5,'구조 전화 E',q.checked&&!q.dial?'fl-warn':'')]);
    },
    act(i){
      lab.cue=null;
      const wait=text=>{lab.feedback=text;};
      if(i===4){
        if(!past.length)return wait(first);
        q=past.pop();return wait('한 동작 전으로 돌아왔다. '+lab.goal+'.');
      }
      const next={...q};
      if(i===3){
        if(q.up)return wait(q.press?'받침 위에 손가락이 남아 있어.':'수화기는 이미 들고 있어. '+lab.hint);
        next.up=true;next.checked=q.seen;lab.cue='clunk';
        wait(q.checked?'다시 조용해졌다. 이번엔 구조 전화를 걸어 보자.':
          q.seen?'도윤 “받침이 올라오자마자 막대가 멎었어.”':
          '겨울 “여보세요? …아무도 대답 안 해.” 도윤 “받침이 올라가니까 멎었어.”');
      }else if(i===1){
        if(!q.up)return wait('수화기는 받침 위에 있다.');
        next.up=false;next.press=false;
        wait('수화기를 놓자 받침이 내려갔다. 똑, 똑. 도윤 “아까 그 소리야!”');
      }else if(i===2){
        if(!q.up)return wait('수화기가 노란 받침을 누르고 있다. 먼저 들어 보자.');
        if(q.press)return wait('받침은 이미 눌려 있다. 손을 떼고 판을 보자.');
        next.seen=next.press=true;
        wait('똑, 똑. 도윤 “지금! 받침을 누르니까 저 막대가 판을 두 번 쳐!”');
      }else if(i===0){
        if(!q.press)return wait(q.up?'받침에서 손을 뗀 상태다.':'수화기부터 들어 보자.');
        next.press=false;next.checked=true;lab.cue='mtick';
        wait('겨울 “누르면 울리고 떼면 멎어.” 도윤 “내가 아까 대답한 게 전화 알림이었어?”');
      }else if(i===5){
        if(!q.up||q.press)return wait(q.press?'받침을 누르고 있으면 통화할 수 없다. 손만 떼자.':'수화기를 먼저 들어야 전화를 걸 수 있다.');
        if(q.dial)return wait('외부 회선이 끊겼다. '+lab.hint);
        next.dial=true;lab.cue='radioNoise';
        wait('“외부 회선이 끊겼습니다.” 도윤 “근데 벽이 왜 두 번씩 울린 거야?”');
      }else return;
      past.push(q);q=next;
      if(q.checked&&q.dial){
        lab.done=true;lab.receipt={fact:'deskBell',memory:'벽을 두 번 두드린 건 전화함의 알림 막대였다. 외부 회선은 끊겼고, 야간 당직의 부재중 녹음이 복도 수신기에 남아 있다.'};
      }
    }
  };
  return lab;
}
