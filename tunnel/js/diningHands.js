// 13-1. 등과 흰 식탁보 사이가 4 m다. 손의 크기와 위치 모두 원근 투영한 값으로 판정한다.
const gold='#ffd27d',mint='#9aebcd',ink='#133044',paper='#fff0c9',white='#faf6e7';
const left=24,right=396,ceiling=39,bottom=163;
const palm='M-8 3V-7Q-18 -11 -22 -22Q-26 -30 -21 -30L-12 -22L-15 -43Q-15 -48 -11 -48Q-8 -48 -7 -43L-5 -31V-53Q-5 -59 -1 -59Q2 -59 2 -53V-30L5 -49Q6 -54 9 -54Q12 -53 11 -47L9 -28L14 -40Q16 -44 19 -42Q21 -40 19 -34L14 -14L9 -7V3Z';
function project(x,d){
  const scale=4/d,cx=210+x*scale;
  return {cx,d,scale,l:cx-24*scale,r:cx+20*scale,y:bottom-59*scale};
}
function cast(q){
  const pals=[project(-105,3),project(39,3),project(105,3)];
  const mine=project(q.x,q.z);
  const clip=mine.y<ceiling||mine.l<left||mine.r>right;
  const touch=pals.some(p=>mine.r+3>p.l&&mine.l-3<p.r);
  return {pals,mine,clip,touch};
}
const hand=(x,y,z,c)=>'<path transform="translate('+x+' '+y+') scale('+z+')" fill="'+c+'" d="'+palm+'"/>';
export function diningHands({svg,box,line,txt,dot,grid,btn},lift=false){
  const path=lift?[3,3,5,3,3,5,5]:[0,5,2,2,5,5];
  let q={n:0,opening:0,x:lift?-40:40,z:lift?1.5:3},past=[];
  let msg=lift?'겨울 “차양은 내가 들어 볼게. 리안아, 그동안 창에 식탁보 좀 걸어 줘.”':
    '민서 “어디로 가야 은결이 쪽에서 우리 손이 다 보일까?”';
  const ready=()=>q.opening===(lift?2:1);
  function goal(){
    if(!q.n)return lift?'차양을 들어 천 위를 가린 그늘을 걷자.':'세 창 중 네 명이 나란히 설 넓은 창을 찾자.';
    if(q.n===1)return '겨울이 자리를 옮겨 손 그림자 넷을 따로 보이게 하자.';
    return '건너편에서 종이를 들었다. 우산을 들고 옆 창으로 가자.';
  }
  function hint(){
    if(!q.n)return lift?'W로 두 칸 들어 올리면 아래까지 환해진다. E로 식탁보를 걸자.':'가운데 창은 창살이 가린다. D로 오른쪽 창을 보고 E로 식탁보를 걸자.';
    if(q.n===2)return '민서가 우산으로 답할 수 있게 오른쪽 끝 창으로 가자.';
    if(q.z<2)return '겨울이가 전등에 너무 가깝다. W로 천 쪽에 다가가면 그림자가 작아진다.';
    return '민서와 도윤 사이가 비었다. 겨울이를 옆으로 옮겨 그 틈에 손을 놓자.';
  }
  const put=()=>past.push({...q,msg});
  function act(i){
    if(i===4){
      if(!past.length||q.n===2){msg=q.n===2?'네 손을 이미 보냈다. 맞은편을 보자.':'아직 바꾸지 않았다.';return false;}
      const old=past.pop();
      ({msg,...q}=old);return;
    }
    if(q.n===2){
      if(i!==5)return false;
      q.n=3;return;
    }
    if(!q.n){
      if(i===5){
        if(!ready()){
          msg=lift?'그늘이 손끝을 가린다. 조금만 더 높이 들어 보자.':q.opening?'좁은 창이라 양쪽 사람이 가린다.':'가운데 창살에 손이 가린다. 옆 창을 보자.';
          return false;
        }
        put();q.n++;
        msg=lift?'도윤 “내가 잠깐 잡고 있을게. 겨울아, 네 그림자가 너무 커서 손끝이 잘려.”':
          '도윤 “어? 겨울이랑 내가 겹쳐서 셋처럼 보여.”';
        return;
      }
      const d=lift?(i===3?1:i===1?-1:0):(i===0?1:i===2?-1:0);
      if(!d||q.opening+d<(lift?0:-1)||q.opening+d>(lift?2:1))return false;
      put();q.opening+=d;
      msg=ready()?'리안 “여기면 다 보이겠다. 천부터 걸자.”':lift?'차양이 올라간 만큼 천이 보인다.':'이 창은 한쪽을 가린다.';
      return;
    }
    if(i===5){
      const {clip,touch}=cast(q);
      if(clip||touch){
        msg=clip?'겨울이 손끝이 창밖으로 잘린다. 몸을 천 쪽이나 가운데로 옮기자.':'두 손이 하나처럼 붙었다. 민서와 도윤 사이로 들어가자.';
        return false;
      }
      q.n=2;past.length=0;
      msg='민서 “겨울아, 봤어? 은결이 뒤에서 누가 넷을 그려 줬어! 종이 뒤에 뭐가 더 있나 봐.”';
      return;
    }
    const x=q.x+(i===0?40:i===2?-40:0),z=q.z+(i===3?.5:i===1?-.5:0);
    if(x< -80||x>80||z<1.5||z>3.5){msg='여기까지다. 다른 쪽으로 자리를 옮기자.';return false;}
    put();q.x=x;q.z=z;
    const {clip,touch}=cast(q);
    msg=clip?'손끝이 잘렸다. 전등에서 멀어져 식탁보 쪽으로 가면 그림자가 작아진다.':
      touch?'내 손이 친구 손에 겹쳤다. 둘 사이로 비켜 보자.':'겨울 “내 손도 보이지? 하나, 둘, 셋. 지금!”';
  }
  function controls(){
    if(q.n>=2)return grid(1,[btn(5,'옆 창으로 E','fl-on')]);
    if(q.n===0){
      return grid(2,[lift?btn(3,'차양 들기 W'):btn(2,'왼쪽 창 A'),lift?btn(1,'내리기 S'):btn(0,'오른쪽 창 D'),btn(4,'한 수 뒤로'),btn(5,'식탁보 걸기 E','fl-on')]);
    }
    return grid(3,[btn(2,'왼쪽 A'),btn(3,'천 쪽 W'),btn(0,'오른쪽 D'),btn(4,'한 수 뒤로'),btn(1,'전등 쪽 S'),btn(5,'함께 들기 E','fl-on')]);
  }
  function windowView(){
    const open=ready(),cut=lift?ceiling+(2-q.opening)*48:ceiling;
    const lx=!lift&&q.opening<0?92:left,rx=!lift&&q.opening<0?328:right;
    let p=txt(210,23,lift?'차양 아래 · 식당 옆 창':['왼쪽 창','가운데 창','오른쪽 창'][q.opening+1],white,19);
    p+=box(left,ceiling,right-left,bottom-ceiling,ink,'#54788a',4)+box(lx,cut,rx-lx,bottom-cut,paper,paper,2);
    for(const x of [67,160,260,353]){
      p+=dot(x,98,15,ink)+box(x-18,116,36,47,ink,ink,9);
    }
    if(lift&&!open)p+=box(left,ceiling,right-left,cut-ceiling,'#435466',gold,2)+txt(210,(ceiling+cut)/2+6,'내려온 차양',white,18);
    if(!lift&&!q.opening)for(const x of [143,260])p+=box(x,ceiling,26,bottom-ceiling,'#42556b',gold,1);
    if(!lift&&q.opening<0)for(const x of [left,rx])p+=box(x,ceiling,68,bottom-ceiling,'#42556b',gold,1);
    return p+txt(210,192,open?'네 자리가 다 보인다':lift?'가린 높이 '+(2-q.opening)+'칸':'창틀이 가리는 쪽을 보자',open?mint:gold,19);
  }
  function signal(){
    const {pals,mine,clip,touch}=cast(q);
    const caption=clip?'손끝이 잘린다':touch?'손이 겹친다':'손바닥 넷';
    const c=clip||touch?gold:mint;
    const strip=box(left,ceiling,right-left,bottom-ceiling,paper,white,3);
    let p=strip+pals.map(a=>hand(a.cx,bottom,a.scale,ink)).join('')+hand(mine.cx,bottom,mine.scale,'#9e4532');
    const mask=(x,y,w,h)=>box(x,y,w,h,'#091824','#091824',0);
    p+=mask(-80,0,103,178)+mask(397,0,104,178)+mask(0,0,420,38)+mask(0,164,420,12);
    p+=txt(210,24,'식탁보  ·  '+caption,c,21);
    p+=txt(102,191,'겨울 · 붉은 손',gold,18)+txt(303,191,'전등에서 '+q.z+' m',mint,18);
    p+=line(64,212,354,212,'#8db1c1',2)+dot(64,212,6,gold)+line(354,203,354,221,white,4)+dot(64+290*q.z/4,212,8,'#ba5635',white);
    return p+txt(64,239,'전등',gold,17)+txt(354,239,'식탁보',white,17);
  }
  function answer(){
    let p=txt(210,23,'서관 · 종이를 들고 온 친구들',mint,19)+box(16,36,388,138,'#4f7786',mint,3);
    for(const x of [76,344]){
      p+=dot(x,83,21,ink)+box(x-22,107,44,62,ink,ink,12);
    }
    p+=box(79,68,262,92,paper,white,3);
    for(const x of [114,177,240,303])p+=hand(x,146,.94,ink);
    p+=line(315,68,339,92,ink,2)+txt(210,198,'종이 귀퉁이가 뒤로 접혔다',gold,17);
    return p;
  }
  return {
    title:'식당의 손 그림자',size:6,path,act,
    get goal(){return goal();},get hint(){return hint();},get feedback(){return msg;},get done(){return q.n===3;},
    view(){
      const pic=q.n===0?windowView():q.n===1?signal():answer();
      const h=q.n===1?248:211;
      return svg(h,box(0,0,420,h,'#091824','#091824',1)+pic,goal()+' '+msg)
        .replace('<svg ','<svg style="overflow:hidden" ')+controls();
    }
  };
}
