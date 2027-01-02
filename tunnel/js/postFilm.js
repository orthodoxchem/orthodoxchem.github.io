// 갈림길 기록. 시간 이동과 확대 위치를 분리한다. 발과 얼굴은 같은 프레임에서 임의로 바뀌지 않는다.
const ink='#0c1c29',white='#fff9e8',gold='#ffcf6b',blue='#9be1ff',mint='#77efc5',red='#ffa495';
const path=(d,c,w=2,fill='none')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'" stroke-linecap="round" stroke-linejoin="round"/>';
const group=(x,y,s=1)=>'<g transform="translate('+x+' '+y+') scale('+s+')">',end='</g>';
const all=q=>q.face&&q.sign&&q.back;
const clock=['들어오는 길','갈림길 앞','왼쪽 턱','빗물 고인 자리','출구 쪽'];
// 어두운 옷과 밝은 옷, 신발과 발자국이 흑백 화면에서도 연결된다.
function still(ui,q){
  const {svg,box,txt,line,dot}=ui,k=q.frame,up=q.zoom===1,low=q.zoom===2;
  const i=q.pick?0:q.zoom;
  let g=box(0,0,420,246,ink,ink,9);
  function pupil(x,y,b,side,face=false,bend=false){
    const shoe=b?'#17232f':white,skin='#fec394',cloth=b?'#38567c':'#f5a255',hair=b?'#291e29':'#603336';
    let r=group(x,y);
    r+=path('M-6 -34L-10 -8M6 -34L10 -8',ink,10);
    for(const j of [-10,10]){
      const h=side<0?-8:side>0?8:0;
      r+=line(j,-6,j+h,-4,shoe,9)+line(j,-1,j+h,-1,b?'#72849b':'#c8eefe',2);
    }
    if(bend)r+='<g transform="translate(-21 -3) rotate(-29 0 -35)">';
    r+=box(-14,-67,28,38,cloth,ink,5);
    if(b)r+=line(-12,-47,12,-47,white,3);
    else r+=path('M-12 -64Q-11 -46 0 -46Q11 -46 12 -64Z','#8f4832',1,'#ffcc77');
    r+=line(-12,-60,-20,-34,cloth,8)+line(12,-60,20,-36,cloth,8)+dot(-20,-33,4,skin)+dot(20,-35,4,skin);
    if(!b)r+=path('M-6 -75Q-27 -86 -20 -57Q-7 -60 -11 -74Z',hair,2,hair)+dot(-13,-73,3,white);
    r+=dot(0,-72,14,hair,ink)+dot(-11,-66,5,hair);
    if(face){
      r+=dot(0,-69,11,skin)+path('M-11 -73Q-3 -84 11 -75L9 -68L3 -76L-7 -70Z',hair,2,hair);
      r+=dot(-4,-69,1.4,ink)+dot(4,-69,1.4,ink)+path('M-2 -64H2',ink,1.6);
    }
    if(bend)r+=end;
    return r+end;
  }
  function sign(x,y,flat=false){
    if(flat)return group(x,y)+path('M-5 0L-4 -21H4L5 0Z',ink,2,gold)+line(-2,-5,2,-5,ink,2)+end;
    let r=group(x,y,flat?.67:1);
    r+=path('M-16 0 L-10 -36 H10 L16 0 Z',ink,2,gold)+path('M-6 -27L6 -11M6 -27L-6 -11',ink,4);
    return r+end;
  }
  const scene=()=>{
    let p=box(0,26,420,187,'#38566d','#38566d',1);
    p+=path('M33 218L17 28H142L210 99L284 28H407L391 218Z','#c8b494',3,'#83796a');
    p+=path('M0 68L28 68Q56 94 116 93T168 125L124 140Q91 132 66 158T20 167L0 179Z','#79c4d6',1,'#327993');
    p+=path('M104 146Q124 152 144 170L169 178L120 183Z','none',0,'#62757d');
    for(let a=0;a<4;a++)p+=line(7+a*5,101+a*13,65+a*13,101+a*13,'#91c8cf',2);
    p+=path('M36 62L119 79M308 86L383 64','#ccba91',4);
    if(k>=2)p+=sign(83,164);
    if(k>=3){
      for(let a=0;a<(k===3?3:6);a++){
        const x=120+a*26,y=178-6*a+(a%2?5:-2);
        p+=path('M'+x+' '+y+'l7 -1',ink,6)+dot(x+14,y-3,4,ink);
      }
    }
    if(k===0)p+=pupil(191,202,false,0)+pupil(241,207,true,0)+sign(221,192,true);
    if(k===1)p+=pupil(232,171,false,1,true)+pupil(149,201,true,-1)+sign(129,184,true);
    if(k===2)p+=pupil(290,139,false,1)+pupil(129,178,true,-1,false,true);
    if(k===3)p+=pupil(310,136,false,1)+pupil(206,157,true,1);
    if(k===4)p+=pupil(350,150,false,1)+pupil(286,165,true,1);
    return p;
  };
  const target=k===0?[216,206]:k===1?[201,171]:k===2?[105,169]:k===3?[180,156]:[317,132];
  if(i){
    const [x,y]=target,scale=up?1.51:1.93;
    g+=group(210-x*scale,120-(y-(up?43:12))*scale,scale)+scene()+end;
  }else g+=scene();
  g+=box(0,0,420,29,ink,ink,0)+box(0,210,420,36,ink,ink,0);
  g+=txt(15,21,'초소 통행 기록   '+(k+1)+' / 5',white,16,'start')+txt(405,21,q.pick?'발자국이 이어진 쪽':up?'인물 확대':low?'바닥 확대':clock[k],gold,16,'end');
  if(!i)for(const [x,label,sel] of [[82,'산길',-1],[340,'화물길',1]]){
    const hi=q.pick&&q.side===sel;
    g+=box(x-45,31,90,25,hi?gold:ink,hi?white:blue,4)+txt(x,49,label,hi?ink:white,15);
  }
  const labels=['얼굴','놓은 물건','돌아온 발'];
  for(const [j,seen] of [q.face,q.sign,q.back].entries()){
    const x=16+j*138;
    g+=box(x,217,111,24,seen?'#17483e':'#283c51',seen?mint:'#516875',5)+txt(x+56,235,(seen?'✓ ':'○ ')+labels[j],seen?mint:white,15);
  }
  const alt=['두 학생이 들어온다. 뒤 학생이 접힌 노란 물건을 들고 있다.','흰 운동화 학생이 얼굴을 돌렸다. 검은 운동화 학생은 왼쪽으로 간다.',
    '검은 운동화 학생이 왼쪽에 몸을 굽혔다. 발밑에 노란 X 표지가 있다.','노란 X는 왼쪽에 남아 있고 검은 운동화가 오른쪽을 향한다.',
    '젖은 자국이 왼쪽에서 오른쪽으로 이어졌다. 두 학생이 오른쪽 출구 앞에 섰다.'][k];
  // 인물과 바닥을 확대할 때 공통 SVG의 바깥 표시를 이 기록 화면에서만 막는다.
  return svg(246,g,'기록 '+(k+1)+'. '+alt).replace('<svg ','<svg style="overflow:hidden" ');
}
function hint(q){
  if(q.pick)return '젖은 발자국 끝을 봐. 흰 운동화를 신은 은결이와 합류한 길이 어디야?';
  if(!q.face)return '두 번째 사진에서 W로 고개를 돌린 학생을 확대해 봐.';
  if(!q.sign)return '세 번째 사진에서 S로 신발 옆까지 봐. 왼쪽에 뭘 내려놓고 있어.';
  if(!q.back)return '네 번째 사진에서 S로 젖은 신발과 발자국을 봐.';
  return '마지막 사진에서 E를 눌러 두 사람의 길을 골라.';
}
export function postFilm(ui){
  const {btn,grid}=ui,stack=[{frame:2,zoom:0,face:false,sign:false,back:false,pick:false,side:0}],now=()=>stack.at(-1);
  const first='민서 “저 주황색 후드… 잠깐만, 좀 전으로 돌려 봐!”';
  return {title:'초소 통행 기록',feedback:first,size:6,path:[2,3,5,0,1,5,0,1,5,0,5,0,5],
    get goal(){
      const q=now();
      return q.pick?'두 사람이 빠져나간 길 고르기':all(q)?'마지막 기록에서 두 사람 찾기':
       !q.face?'기록을 되감아 은결이 얼굴 찾기':!q.sign?'왼쪽 턱에 내려놓은 물건 확인하기':'검은 운동화가 돌아온 흔적 찾기';
    },
    get hint(){return hint(now());},
    act(i){
      const p=now(),q={...p};
      const say=t=>{this.feedback=t;},next=t=>{stack.push(q);say(t);};
      if(i===4){if(stack.length>1)stack.pop();return say(stack.length===1?first:'직전 기록으로 돌아왔다.');}
      if(p.pick){
        if(i===0||i===2){q.side=i===0?1:-1;return next(q.side<0?'왼쪽 산길을 가리켰다.':'오른쪽 화물길을 가리켰다.');}
        if(i!==5||!q.side)return say('A와 D 중 하나로 방향을 정한 다음 E로 알려 줘.');
        if(q.side<0){
          q.frame=3;q.pick=false;q.side=0;q.zoom=2;
          return next('도윤 “잠깐. 왼쪽에 남은 건 표지야. 검은 신발 끝이 어느 쪽을 보는지 봐.”');
        }
        this.done=true;this.receipt={fact:'postTrack',memory:'은결이는 흰 운동화였다. 뒤 학생은 왼쪽 산길에 통행 금지 표지를 세우고 돌아와 은결이와 오른쪽 화물길로 갔다.'};return;
      }
      if(i===0||i===2){
        q.frame+=i===0?1:-1;q.zoom=0;
        if(q.frame<0||q.frame>4)return say(q.frame<0?'이게 첫 사진이다.':'마지막 사진이다. 두 사람의 발을 비교하자.');
        return next(['주황색 후드 뒤로 파란 외투를 입은 애가 따라온다.','한 명이 뒤를 돌아봤다.','왼쪽 학생이 물가에 몸을 숙였다.','젖은 바닥에 검은 자국이 번졌다.','두 학생이 나란히 걷는다.'][q.frame]);
      }
      if(i===1||i===3){
        const side=i===3?1:2;q.zoom=side===p.zoom?0:side;
        return next(!q.zoom?'갈림길 전체가 보인다.':q.zoom===1?'얼굴과 옷을 크게 봤다. 눈에 띈 부분은 E로 남기자.':'손과 신발 쪽을 확대했다. 물건이나 발자국은 E로 남기자.');
      }
      if(i!==5)return false;
      if(q.frame===4&&all(q)){q.pick=true;q.zoom=0;return next('겨울 “민서야, 입구에 선 둘이 어디로 나갔는지 같이 보자.”');}
      if(q.frame===1&&q.zoom===1){q.face=true;return next('민서 “저 옆얼굴! 흰 운동화 신은 애가 은결이야. 뒤에는 누굴까?”');}
      if(q.frame===2&&q.zoom===2){q.sign=true;return next('도윤 “검은 운동화가 내려놓은 거, 아까 초소 앞에서 본 그 노란 출입 금지판이야.”');}
      if(q.frame===3&&q.zoom===2){q.back=true;return next('겨울 “검은 운동화가 돌아섰어. 젖은 발자국이 은결이 쪽으로 이어져.”');}
      return say(!q.zoom?'그대로는 멀어. W로 인물을, S로 바닥을 확대해 봐.':
        q.frame===0?'둘 다 등을 보인다. 한 장 더 넘겨 보자.':
        q.frame===4?'두 사람이 있다. 앞 장면의 단서를 더 남기자.':
        q.frame===1?'신발은 다른데 얼굴은 안 보여.':'사람이 숙이고 있어. 발밑을 보자.');
    },
    view(){
      const q=now(),use=q.pick||all(q)&&q.frame===4;
      return still(ui,q)+grid(3,[btn(2,q.pick?'산길 A':'← 이전 A'),q.pick?'<span></span>':btn(3,q.zoom===1?'전체 W':'인물 W'),btn(0,q.pick?'화물길 D':'다음 D →'),btn(4,'한 동작 전'),q.pick?'<span></span>':btn(1,q.zoom===2?'전체 S':'바닥 S'),btn(5,q.pick?'확인 E':use?'길 고르기 E':'남기기 E',use?'fl-on':'')]);
    }
  };
}
