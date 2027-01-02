// 13-2. 기차에서 4번 문으로 가는 실선이 접힌 곳 위를 지나고, 다리로 가는 점선은 그 밑에서 끊긴다.
// 카메라 회전은 좌우, 바깥에서 비추는 손전등은 상하. 한쪽 조명으로는 접힌 선의 반만 읽힌다.
export function foldScout({svg,line,txt,box,dot,grid,btn},{photo,awning}){
  const right=photo==='rainNote',wave=photo==='waveNote';
  const helper=awning==='rope'?'리안':awning==='latch'?'도윤':'민서';
  const start=right?'역에서 우산 쪽지를 찍은 각도야.':wave?'역에서 파도 쪽지를 찍은 각도야.':'렌즈를 낮추니 틈에 들어가네.';
  let cam=right?2:0,low=awning!=='rope',seen=0;
  const shots=[0,0,0],undo=[];
  const where=['왼쪽 그림','접힌 곳','오른쪽 문'];
  const known=()=>shots.every(Boolean),ready=()=>known()&&shots[0]===1&&shots[2]===2;
  const explain=()=>shots[0]===2?'은결이가 가리킨 건 기차였어. 왼쪽 사진엔 다리에 가위표가 있어.':
    '민서 “윗문에서 점선을 따라가면 끊어진 다리야! 접힌 곳을 다시 봐.”';
  const missing=()=>!shots[1]?'가운데 주름에 손전등을 위아래로 비춰 보자.':!shots[0]?'왼쪽에서 은결이가 보여 준 그림을 찾자.':'오른쪽에서 파란 실선이 닿는 문을 찾자.';
  function goal(){
    if(ready())return '4번 문 옆 창과 숫자판을 민서에게 보여 주자.';
    if(cam===0&&shots[0]===2)return '역 중앙 홀 표지를 찾아 왼쪽 사진을 바꾸자.';
    if(cam===1&&!shots[1])return seen===3?'겹친 줄의 앞뒤가 보인다. E로 접힌 곳을 찍자.':
      (low?'W로 위쪽':'S로 아래쪽')+'도 비춰서 접힌 선을 마저 보자.';
    if(known()&&cam!==(shots[0]===2?0:2))return shots[0]===2?'왼쪽 그림을 다시 대조하자.':'오른쪽 문을 다시 대조하자.';
    if(shots[cam]&&!known())return missing();
    if(cam===0)return 'W·S로 손전등을 맞춰 E로 은결이의 그림을 찍자.';
    if(cam===2)return 'W·S로 문을 비춰 E로 실선 끝을 고르자.';
    return '카메라를 옆으로 돌려 그림과 문을 비교하자.';
  }
  function hint(){
    if(ready())return 'E로 민서에게 사진을 보여 주자.';
    if(shots[0]!==1)return 'A로 왼쪽 끝을 보고 W로 기차 그림에 빛을 비춘 뒤 E로 찍어.';
    if(!shots[1])return 'A·D로 가운데 주름을 보자. W와 S로 양쪽을 다 비춘 뒤 E로 찍어.';
    return '위에서 내려온 파란 실선은 점선 위를 지나. D로 오른쪽 끝, S로 아랫문을 비춰 봐.';
  }

  const blue='#6ac9ff',amber='#ffdc7c',mint='#72f7d3',white='#f1f6f9',red='#ff906f',dim='#7391a4',ink='#101f2c';
  const path=(d,fill)=>'<path fill="'+fill+'" d="'+d+'"/>';
  const faded=(p,opacity)=>'<g opacity="'+opacity+'">'+p+'</g>';
  const dash=(x,y,a,b,c,w=5)=>line(x,y,a,b,c,w,'stroke-dasharray="9 9"');
  function train(x,y){
    return box(x-17,y-18,34,31,blue,blue,5)+box(x-12,y-13,24,13,ink,ink,2)+line(x,y-13,x,y-1,blue)+
      dot(x-9,y+6,2,ink)+dot(x+9,y+6,2,ink)+line(x-13,y+17,x-7,y+11,blue,3)+line(x+13,y+17,x+7,y+11,blue,3);
  }
  function bridge(x,y){
    return line(x-22,y+8,x+22,y+8,white,3)+line(x-13,y-12,x-13,y+13,white,3)+line(x+13,y-12,x+13,y+13,white,3)+
      line(x-13,y-12,x+13,y-12,white)+line(x-15,y-15,x+15,y+15,red,5)+line(x-15,y+15,x+15,y-15,red,5);
  }
  function gate(x,y,n){
    return box(x-19,y-21,38,42,'#d1e1eb',white,2)+txt(x,y+8,n,ink,24)+line(x+9,y+13,x+15,y+13,ink,2);
  }
  // 이음새에서 실선은 끊기지 않고 이어지고, 점선은 앞면 뒤로 숨는다.
  function crossing(x0,x1,up,down,mid,w,color,bad){
    const span=(x1-x0)*.19,gray=bad?red:dim;
    return dash(x0,down,mid-span,down,gray,w)+dash(mid-span,down,mid+span,up,gray,w)+dash(mid+span,up,x1,up,gray,w)+
      line(mid-span,up,mid+span,down,ink,w+9)+line(x0,up,mid-span,up,color,w)+
      line(mid-span,up,mid+span,down,color,w)+line(mid+span,down,x1,down,color,w);
  }
  function windowSign(x,y){
    let p=box(x,y,90,46,'#284d60',blue,4)+line(x+45,y,x+45,y+46,white,2);
    p+=txt(x+45,y-7,'서관 쪽 창',white,17);
    for(let i=0;i<4;i++)p+=box(x+5+i*21,y+20,16,21,ink,amber,3);
    return p+txt(x+45,y+68,'숫자판',amber,17);
  }
  function camera(){
    let p=box(4,31,412,135,'#172e42','#496a7c',7);
    p+=txt(9,22,'카메라  '+where[cam],blue,18,'start')+txt(411,22,low?'손전등  ↓ 아래':'손전등  ↑ 위',amber,18,'end');
    p+=box(171,6,23,17,blue,blue,3)+dot(182,14,6,ink,white)+txt(225,21,'4 cm',blue,16);
    const upper=65,lower=132;
    p+=faded(path(low?'M14 96L404 105V161H249Z':'M14 99L404 91V36H249Z',amber),.23);
    if(cam===0){
      p+=train(77,upper)+txt(177,upper+7,'역 중앙 홀',white,21)+line(249,upper,399,upper,blue,7);
      p+=bridge(77,lower)+txt(177,lower+7,'연결 다리',white,21)+dash(249,lower,399,lower,dim);
    }else if(cam===1){
      p+=path('M135 35H210V162H135Z','#2f4d61')+path('M210 35H285V162H210Z','#0a1b2a');
      for(const x of [135,210,285])p+=line(x,36,x,160,dim,2,'stroke-dasharray="4 7"');
      p+=crossing(23,397,upper,lower,210,8,blue,false);
    }else{
      p+=dash(20,upper,183,upper,dim)+gate(206,upper,2)+txt(260,upper+7,'번 문',white,20);
      p+=line(20,lower,183,lower,blue,7)+gate(206,lower,4)+txt(260,lower+7,'번 문',white,20);
      p+=box(307,112,83,39,'#456477',white,3)+line(348,113,348,150,white);
      for(let i=0;i<4;i++)p+=box(310+i*20,133,16,14,ink,amber,2);
    }
    // 반대편은 주름의 그림자에 가린다. 주름을 가로지르는 부분은 두 노출에서 겹쳐 보인다.
    p+=faded(box(7,low?34:cam===1?107:99,406,cam===1?56:64,'#08131e','none',4),.92);
    const y=low?lower:upper;
    for(const side of [-1,1]){
      const x=210+side*194;
      for(const edge of [-1,1])p+=line(x,y+edge*25,x-side*13,y+edge*25,amber,3)+line(x,y+edge*25,x,y+edge*13,amber,3);
    }
    return p;
  }
  function strip(){
    const bad=known()&&!ready(),start=shots[0],end=shots[2],color=ready()?mint:blue;
    let p=txt(9,188,'펼친 사진',white,16,'start')+txt(411,188,known()?(bad?'다리로 이어짐':'한 줄로 연결됨'):'실선을 따라가자',bad?red:ready()?mint:blue,16,'end');
    const tiles=[[4,130],[139,142],[286,130]];
    for(const [i,[x,w]] of tiles.entries()){
      p+=box(x,195,w,82,'#193145',i===cam?blue:'#51687a',5);
      if(!shots[i])p+=txt(x+w/2,243,where[i],i===cam?blue:dim,18);
    }
    if(start===1)p+=txt(14,224,'기차',white,18,'start')+line(59,218,133,218,color,5);
    if(start===2||bad)p+=txt(14,261,'다리 ×',red,18,'start')+dash(76,255,133,255,red,4);
    if(shots[1])p+=crossing(141,279,218,255,210,5,color,bad);
    if(end===1)p+=dash(288,218,351,218,bad?red:dim,4)+txt(383,224,'2번',bad?red:white,18);
    if(end===2)p+=line(288,255,351,255,color,5)+txt(383,261,'4번',white,18);
    return p;
  }
  function review(){
    return txt(210,23,'민서에게 보여 줄 사진',mint,19)+box(5,37,410,240,'#142f42',mint,6)+
      train(54,97)+txt(61,145,'역 중앙 홀',white,17)+line(79,97,139,97,mint,6)+line(139,97,178,159,mint,6)+
      line(178,159,212,159,mint,6)+gate(237,159,4)+txt(237,204,'4번 문',mint,19)+windowSign(297,97)+
      txt(210,250,'문 옆에 창이 있다. 그 아래에는 네 칸.',amber,18);
  }
  return {
    title:'안내판 탐사차',size:6,path:right?[1,5,2,3,5,2,5,5]:[3,5,0,1,5,0,5,5],done:false,
    get goal(){return goal();},get hint(){return hint();},
    feedback:helper+' “'+start+' 내가 손전등을 비출게. 넌 카메라를 돌려 줘.”',
    act(i){
      const say=msg=>{this.feedback=msg;};
      if(i===4){
        const prev=undo.pop();
        if(!prev)return say('아직 지울 사진이 없어.');
        shots[prev.cam]=prev.old;cam=prev.cam;low=prev.low;
        return say('마지막 사진을 지우고 찍을 때의 각도로 돌아왔다.');
      }
      if(ready()){
        if(i!==5)return say('민서 “문 옆에 노란 게 뭐야? 사진 좀 보여 줘.”');
        this.done=true;return say('민서가 창 아래의 네 칸을 가리켰다.');
      }
      if(i!==5){
        if(i===2||i===0){
          if(cam===(i===2?0:2))return say('안내판 끝이다. 손전등을 W·S로 위아래에 비춰 보자.');
          cam+=i===2?-1:1;
        }else low=i===1;
        if(cam===1){
          seen|=low?2:1;
          return say(seen===3?helper+' “점선 위로 파란 줄이 비스듬히 지나가. 두 장면을 겹쳐 찍어 봐.”':
            '주름에 한쪽이 가린다. '+(low?'위쪽':'아래쪽')+'도 비춰 보자.');
        }
        return say(cam===0?(low?'다리 위에는 빨간 가위표가 있다.':'민서 “저 기차, 은결이가 보여 준 표지랑 같아!”'):
          low?'아랫문 옆에 작은 창이 보인다.':'윗문으로 점선이 이어진다.');
      }
      if(cam===1&&seen!==3)return say('그늘에 가린 쪽도 봐야 두 줄을 구분할 수 있어.');
      const mark=cam===1?1:low?2:1;
      if(shots[cam]!==mark){
        undo.push({cam,low,old:shots[cam]});if(undo.length>24)undo.shift();
        shots[cam]=mark;
      }
      if(ready())return say('민서 “잠깐, 그 문 옆도 보여 줘! 저 창이면 은결이한테 답할 수 있어.”');
      if(known())return say(explain());
      if(cam===0&&low)return say('다리에는 가위표가 있다. 위쪽의 그림을 찍어 보자.');
      return say(cam===0?'기차 사진을 왼쪽에 붙였다.':cam===1?'두 줄을 겹쳐 보니 파란 실선만 끊기지 않았다.':low?'4번 문이 찍혔다. 파란 줄을 따라가 보자.':'2번 문이 찍혔다. 점선이 어디까지 갈까?');
    },
    view(){
      const a=ready()?'역 중앙 홀에서 이어진 4번 문 옆에 서관 쪽 창과 숫자판.':
        '4 cm 렌즈, '+where[cam]+', 손전등 '+(low?'아래':'위')+'. '+(cam===1?'접힌 주름에서 두 선이 교차한다.':cam===0?low?'폐쇄된 다리와 점선.':'기차 그림과 파란 실선.':low?'4번 문과 실선, 창과 숫자판.':'2번 문과 점선.');
      const controls=ready()?grid(2,[btn(4,'사진 취소'),btn(5,'E 보여 주기','fl-on')]):
        grid(2,[btn(2,'A  ← 카메라'),btn(0,'D  카메라 →'),btn(3,'W  ↑ 손전등','fl-warn'),btn(1,'S  ↓ 손전등','fl-warn'),
          btn(4,'사진 취소'),btn(5,'E 촬영','fl-on')]);
      return svg(281,ready()?review():camera()+strip(),a)+controls;
    }
  };
}
