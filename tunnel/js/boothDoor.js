// 14-5 A. 송신실 쪽 문 한 짝을 오른쪽(동쪽) 좌표로 그리고, 서쪽일 때만 반전한다.
// 도윤의 힘은 흔들림만 줄인다. 늘어난 용수철이 당기는 힘은 두 손으로 버텨야 한다.
export function boothDoor({svg,line,box,dot,txt,grid,btn},bell,role){
  const west=bell==='bellWest',known=west||bell==='bellEast',out=west?2:0;
  const side=west?'서쪽':'동쪽',open=west?'←':'→',forward=west?'A':'D';
  const mint='#84efd3',gold='#ffd471',red='#ff9882',milk='#f1f6ef',sky='#99d6f2',ink='#091927',
    slate='#233c50',steel='#7291a3',skin='#ffca91',coat='#5b92dc';
  const history=[{side:-1,heard:false,atDoor:false,brace:false,lift:false,gap:0,hold:false,slip:false}];
  const now=()=>history.at(-1);
  const path=(d,c,w=3)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  const group=(x,y,p)=>'<g transform="translate('+x+' '+y+')">'+p+'</g>';
  const flip=p=>west?'<g transform="translate(420 0) scale(-1 1)">'+p+'</g>':p;
  const arrow=(x,y,r,c,w=4)=>line(x,y,r,y,c,w)+path('M'+(r-10*Math.sign(r-x))+' '+(y-8)+'L'+r+' '+y+'l'+(-10*Math.sign(r-x))+' 8',c,w);
  const ping=(x,y)=>path('M'+x+' '+y+'l-6 8 6 4-6 9',gold,3);
  const xOf=x=>west?420-x:x;
  function goal(s){
    if(!s.atDoor)return s.heard?'다른 쪽 문에서 2번 안내 찾기':s.side<0?(known?'역무실에서 들은 쪽의 문 고르기':'2번 마이크 표지가 붙은 문 고르기'):'선택한 문 위의 방송 듣기';
    if(s.hold)return '도윤이 붙든 문으로 함께 들어가기';
    if(s.gap===2)return '도윤의 두 손에 손잡이 넘기기';
    if(s.gap)return '용수철을 버티면서 문 마저 열기';
    if(!s.lift)return '바닥 홈에 걸린 빗장 띄우기';
    if(!s.brace)return '빗장이 떨리지 않도록 도윤과 문 잡기';
    return '빗장이 홈에서 뜬 채로 문 열기';
  }
  function hint(s){
    if(!s.atDoor)return (known?'오늘 방송은 '+side+'에서 먼저 들렸어. ':'2번 마이크 표지를 보자. ')+forward+'로 문을 고르고 E로 한 번 울리는 종을 들어 봐.';
    if(s.hold)return '도윤의 양손이 손잡이에 있어. W로 문을 지나가자.';
    if(s.gap===2)return '손을 떼면 노란 용수철이 문을 닫아. E로 도윤에게 손잡이를 넘기자.';
    if(!s.brace)return 'E로 도윤에게 떨림을 잡아 달라고 해. 흔들리는 빗장 끝이 홈에 자꾸 걸려.';
    if(!s.lift)return 'W로 겨울이 빗장을 띄워야 바닥 홈을 벗어날 수 있어.';
    return forward+'로 '+side+'을 향해 열자. 위쪽 용수철이 길어질수록 되돌아오려는 힘도 커져.';
  }
  function survey(s){
    let a=txt(210,24,'역무실에서 이어진 두 방송선',milk,18);
    for(const i of [2,0]){
      const x=i===2?106:314,active=s.side===i,other=i!==out;
      const c=active?s.heard?red:mint:steel;
      a+=box(x-93,38,186,179,slate,c,6)+box(x-84,73,168,139,'#35566b',ink,3)+
        line(x-33,38,x-33,54,c,4)+line(x-33,54,x-22,54,c,4)+
        box(x-22,42,44,24,ink,c,3);
      for(let n=-1;n<2;n++)a+=line(x-11,54+5*n,x+11,54+5*n,c,2);
      if(active)for(const d of [-1,1])a+=path('M'+(x+30*d)+' 44q'+10*d+' 10 0 20',c,4);
      a+=txt(x,99,i===2?'A  서쪽 문':'D  동쪽 문',active?mint:milk,18)+
        box(x-59,111,118,46,ink,c,5)+line(x-46,187,x+46,187,steel,8)+
        dot(x-46,187,6,milk)+dot(x+46,187,6,milk);
      if(s.heard&&active)a+=txt(x,141,'1번  폐쇄',red,19);
      else if(!known&&!other)a+=txt(x,141,'2번 마이크',gold,17);
      else a+=txt(x,141,active?'방송 듣기':'·  ·  ·',active?mint:steel,17);
      if(active)a+=line(x-56,225,x+56,225,c,5);
    }
    return a+txt(210,256,s.heard?'종이 없다  ·  1번은 폐쇄':known?'민서의 수첩  ·  '+side+'에서 종 한 번':'역무원 표지  ·  2번 마이크',s.heard?red:gold,17);
  }
  function receiver(s){
    if(!s.gap)return '';
    const x=xOf(151);
    let p=box(xOf(151)-87,77,174,130,'#102d3a',steel,5);
    if(s.gap===1){
      const u=xOf(106);
      return p+dot(u,111,10,mint)+txt(u,146,'수신',mint,17);
    }
    p+=dot(x-53,100,8,mint)+txt(x+12,106,'수신 중',mint,18)+line(x-69,120,x+69,120,steel,2)+txt(x,146,'마이크 전원',milk,17);
    for(let n=0;n<4;n++)p+=box(x-67+n*35,157,29,31,ink,red,4)+txt(x-52+n*35,179,n+1,red,17);
    return p;
  }
  function friend(s,x){
    const u=x+124;
    const arm=(a,b,x,y)=>line(a,b,x,y,coat,17)+line(a,b,x,y,sky,5)+dot(x,y,10,skin,ink);
    const left=s.hold?arm(u-16,157,x+73,168):arm(u-16,157,u-26,193);
    const right=s.brace?arm(u-4,152,x+73,126):arm(u-4,152,u-1,190);
    return box(u-28,143,57,61,coat,ink,10)+box(u-16,183,28,14,'#4579b8','none',4)+
      dot(u,120,24,skin,ink)+path('M'+(u-23)+' 116q3-31 33-18q17 5 12 30l-8-10-9-13-9 9',ink,9)+
      dot(u-15,123,2.5,ink)+dot(u-3,123,2.5,ink)+line(u-14,134,u-7,134,ink,2)+left+right;
  }
  function doorway(s){
    const x=61+s.gap*92,pin=x+28,tip=s.lift?s.brace?186:204:229;
    let a=box(10,36,400,197,slate,steel,5)+line(20,61,397,61,steel,4);
    let metal=box(x,68,409-x,145,'#34566c',sky,3)+line(x+8,79,x+8,203,ink,5)+
      box(x+19,110,21,68,ink,steel,4)+box(x+63,109,19,76,ink,steel,5)+line(x+73,116,x+73,177,milk,9);
    // 한쪽은 문틀에, 다른 쪽은 문짝에 붙는다. 두 점 사이 거리와 함께 코일 간격도 벌어진다.
    const stop=x+12;
    let spring='M24 48L31 48';
    for(let n=0;n<14;n++)spring+='L'+(31+(stop-36)*(n+.5)/14)+' '+(n%2?55:41);
    metal+=path(spring+'L'+stop+' 48',gold,3)+dot(24,48,5,gold)+line(stop,48,stop,72,gold,4)+dot(stop,48,5,gold);
    metal+=box(10,213,65,21,steel,ink,1)+box(103,213,307,21,steel,ink,1)+box(76,214,26,20,ink,red,1);
    const c=s.lift&&s.brace?mint:gold;
    metal+=line(pin,tip-98,pin,tip,c,12)+line(pin-12,tip-98,pin+12,tip-98,c,8);
    if(!s.brace)metal+=ping(pin+19,136)+ping(pin-12,145);
    if(s.lift&&!s.brace)metal+='<g opacity=".5">'+line(pin+7,tip-38,pin+7,222,red,8)+'</g>';
    if(s.slip)metal+=path('M75 203l-9-8M103 203l9-8',red,4);
    if(!s.lift)metal+=path('M'+(pin-8)+' 110l8-10 8 10',gold,4);
    if(s.gap<2)metal+=arrow(x+64,88,x+96,88,s.lift&&s.brace?mint:steel);
    if(s.gap&&!s.hold)metal+=arrow(stop-18,74,27,74,gold,3);
    if(s.gap<2)metal+='<defs><clipPath id="doorFace"><rect width="408" height="210"/></clipPath></defs><g clip-path="url(#doorFace)">'+group(92*s.gap,0,box(255,86,132,103,slate,steel)+box(313,98,18,39,sky,ink,8)+
      path('M304 119v10a18 18 0 0 0 36 0v-10M322 148v8M307 156h30',milk,4)+
      line(270,106,270,169,steel)+line(373,106,373,169,steel))+'</g>';
    metal+=friend(s,x);
    if(!s.hold)metal+=line(x+80,209,x+73,152,gold,16)+dot(x+73,152,10,skin,ink);
    const label=s.hold?'도윤이 양손으로 문을 붙들었다':s.gap===2?'수신 중  ·  마이크 전원 네 칸 꺼짐':
      s.gap===1?'용수철이 문을 다시 당긴다':s.slip?'떨리는 빗장이 다시 홈에 걸렸다':s.lift?
      s.brace?'빗장이 바닥에서 떴다  '+open:'빗장 끝이 홈을 들락거린다':s.brace?'도윤이 떨림을 잡았다':'빗장 끝이 바닥 홈에 걸렸다';
    return a+receiver(s)+flip(metal)+txt(210,24,side+'  /  2번 송신실      '+(s.gap?'늘어난 용수철':'닫힘 용수철'),gold,17)+
      (!s.gap?txt(xOf(322),179,'2번',mint,17):'')+
      txt(xOf(x+126),89,'도윤',milk,16)+txt(210,259,label,s.gap===2&&!s.hold?red:mint,17);
  }
  function controls(s){
    const back=btn(4,'되돌리기');
    if(!s.atDoor)return grid(2,[btn(2,'A 서쪽 문',s.side===2?'fl-on':''),btn(0,'D 동쪽 문',s.side===0?'fl-on':''),
      btn(5,'E 방송 듣기'),back]);
    if(s.hold)return grid(2,[btn(3,'W 안으로','fl-on'),back]);
    const move=btn(out,forward+' 문 열기'),undo=btn(1,s.gap?'S 손 놓기':'S 내려놓기');
    if(s.gap===2)return grid(3,[btn(5,'E 넘기기','fl-on'),undo,back]);
    if(s.gap)return grid(3,[move,undo,back]);
    return grid(3,[btn(3,'W 빗장 띄우기',s.lift?'fl-on':''),btn(5,'E 떨림 잡기',s.brace?'fl-on':''),undo,
      btn(2,'A 왼쪽 열기'),btn(0,'D 오른쪽 열기'),back]);
  }
  const work={
    title:'송신실 미닫이문',size:6,path:[out,5,3,5,out,out,5,3],done:false,
    feedback:known?'민서 “종이 한 번 울리고 2번이라고 했어. 내 수첩에 방향도 적었는데.”':'민서 “마이크 표지가 있는 문에 귀를 대 보자.”',
    get goal(){return goal(now());},get hint(){return hint(now());},
    view(){
      const s=now(),state=!s.atDoor?(s.side<0?'두 문 앞':s.side===out?'2번으로 이어지는 문 옆':'폐쇄된 문 옆'):
        (side+' 송신실. '+(s.brace?'떨림 멎음':'빗장 흔들림')+'. '+(s.lift?'빗장 들림':'빗장 걸림')+'. 문 '+['닫힘','절반 열림','열림. 수신등만 켜짐'][s.gap]);
      return svg(270,s.atDoor?doorway(s):survey(s),state+'. '+goal(s))+controls(s);
    },
    act(i){
      const s=now(),say=text=>{work.feedback=text;};
      work.cue='';
      const set=(change,text)=>{history.push({...s,slip:false,...change});say(text);};
      if(i===4){
        if(history.length>1)history.pop();
        return say(goal(now()));
      }
      if(!s.atDoor){
        if(i===0||i===2)return set({side:i,heard:false},(i===2?'서쪽':'동쪽')+' 문 위에 역무실과 같은 스피커가 있다.');
        if(i!==5||s.side<0)return say('A는 서쪽, D는 동쪽이야. 가까이 가서 E로 들어 보자.');
        if(s.side!==out)return set({heard:true},'“1번 통로는 폐쇄됐습니다.” 민서 “종도 안 울렸어. 건너편으로 가자.”');
        work.cue='glassTap';
        return set({atDoor:true},'땡. “2번 승강장입니다.” 스피커가 울릴 때마다 헐거운 빗장도 함께 떨린다.');
      }
      if(s.hold){
        if(i!==3)return say('도윤 “문은 내가 잡고 있어. 겨울아, 이제 들어가.”');
        work.done=true;return;
      }
      if(s.gap){
        if(i===1){
          work.cue='clunk';
          return set({gap:0,lift:false},'손을 뗐다. 늘어난 용수철이 문을 당겼고 빗장이 다시 바닥에 떨어졌다. 도윤 “떨림만 잡아선 안 되네.”');
        }
        if(s.gap===1){
          if(i!==out)return say('아직 사람은 못 지나가. '+forward+'로 한 번 더 열자.');
          work.cue='lever';
          return set({gap:2},'도윤 “내가 두 손으로 받을게. 너도 안에서 봐. 수신등만 켜졌어.”');
        }
        if(i!==5)return say('겨울이 손을 빼면 다시 닫힌다. 손잡이를 잡은 도윤에게 E로 넘기자.');
        return set({hold:true},role==='rear'?'도윤 “뒤에서 수레 잡았지? 이젠 내가 잡을게. 너 먼저 들어가.”':
          role==='front'?'도윤 “수레 앞에서 네가 길 열어 줬잖아. 이번엔 내가 잡을게.”':'도윤 “내가 약속했잖아. 놓지 않을게. 너 먼저 들어가.”');
      }
      if(i===5){
        if(s.brace)return say('도윤이 손잡이를 잡자 떨림이 멎었다. '+goal(s));
        return set({brace:true},s.lift?'도윤이 떨림을 잡자 빗장이 흔들리지 않고 떠 있다.':'도윤 “이제 안 떨려. 겨울아, 아래 빗장 좀 띄워 줄래?”');
      }
      if(i===3)return set({lift:true},s.brace?'빗장 끝이 홈을 완전히 벗어났다. 화살표 쪽으로 열자.':'빗장을 띄웠지만 끝이 계속 바닥을 친다. 도윤 “손잡이 좀 잡아 볼게.”');
      if(i===1)return set({lift:false},'빗장이 바닥 홈에 내려앉았다.');
      if(i!==out)return say('문틀이 막고 있다. 문짝의 화살표는 '+side+'을 가리킨다.');
      work.cue=s.lift&&s.brace?'lever':'clunk';
      if(!s.lift)return say('문 밑의 노란 빗장이 홈에 걸려 있다. 겨울이 손을 폈다.');
      if(!s.brace)return set({lift:false,slip:true},'철컥. 빗장 끝이 다시 걸렸다. 도윤 “손잡이를 잡으면 내가 떨림을 줄일 수 있어.”');
      return set({gap:1},'문틈에 초록 불빛이 보인다. 도윤 “떨림은 멎었는데… 위에 저 용수철이 당겨!”');
    }
  };
  return work;
}
