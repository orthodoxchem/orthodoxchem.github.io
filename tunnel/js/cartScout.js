// 14-2 B. 우편 수레의 폭을 기준으로 삼되, 물 아래서 끊긴 자국은 따라가지 않는다.
// 약도를 챙겼으면 서쪽 입구, 둘이 재봤으면 맞은편에서 투입해 통로가 좌우로 뒤집힌다.
export function cartScout({box,txt,dot,line,svg,grid,btn},track){
  const ink='#0b2030',blue='#79d4ff',gold='#ffd174',mint='#70f0c1',red='#ff957d',paper='#f0fbff',gray='#9ebbc9';
  const west=track==='tracksMap',pair=track==='tracksTogether';
  const way=pair?1:-1,free=-way,side=d=>d<0?'왼쪽':d>0?'오른쪽':'가운데',moveKey=d=>d<0?'A':'D';
  let s={step:0,lane:0,arm:0,seen:0};
  const trail=[];
  const path=(points,color,w=3,fill='none')=>'<path d="'+points+'" stroke="'+color+'" fill="'+fill+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
  const pin=d=>1<<(d+1);
  function goal(){
    if(!s.step)return '세 통로를 비춰 노란 짐수레의 두 줄을 찾자.';
    if(s.step===1)return '물 아래까지 같은 간격으로 이어지는지 보고 전진하자.';
    if(s.step===2)return '바퀴에 눌리지 않은 비닐 끝을 집자.';
    if(s.step===3)return '비닐 끝을 들어 올려 물이 빠질 틈을 만들자.';
    if(s.step===4)return '바퀴 쪽으로 접어 배수구를 전부 드러내자.';
    return '노란 끈이 달린 수레를 찍어 리안에게 보내자.';
  }
  function hint(){
    if(!s.step)return '여섯 눈금은 우편 수레야. '+moveKey(way)+'로 '+side(way)+' 통로에 가서 E로 비춰 봐.';
    if(s.step===1)return s.lane===way?'두 줄이 배수구까지 이어져. W로 들어가자.':'위쪽에서 한 줄이 끊겨. S로 물러나 '+side(way)+' 통로를 비춰 보자.';
    if(s.step===2)return side(way)+' 바퀴가 눌러서 반대편만 움직여. '+moveKey(free)+'로 옮기고 E로 집자.';
    if(s.step===3)return 'W로 올리면 모서리가 들려. 바퀴를 움직이지 않아도 돼.';
    if(s.step===4)return moveKey(way)+'로 집게를 '+side(way)+' 바퀴 쪽으로 가져가 비닐을 접어.';
    return 'E로 수레의 노란 끈을 찍어 리안에게 보내자. 이제 수문을 열 수 있어.';
  }
  function robot(x,y){
    let p=box(x-23,y-16,46,32,gold,ink,7);
    for(const n of [-1,1])p+=box(x+22*n-5,y-13,10,26,ink,gray,4);
    return p+box(x-12,y-11,24,16,ink,gray,4)+dot(x,y-3,6,blue);
  }
  function lanes(){
    let p=txt(210,24,west?'서쪽 입구 · 짐수레 8눈금':pair?'동쪽 입구 · 짐수레 8눈금':'노란 짐수레 · 바퀴 사이 8눈금',gold,19);
    for(const d of [-1,0,1]){
      const x=210+d*138,on=d===s.lane,lit=!!(s.seen&pin(d)),color=on?gold:gray;
      p+=box(x-66,36,132,226,on?'#234b5c':'#173446',color,7);
      p+=txt(x,60,lit?(d?'8눈금':'6눈금'):side(d),lit?d?gold:paper:color,18);
      p+=box(x-59,70,118,94,lit?'#145672':'#17415b','none');
      for(let j=0;j<4;j++)p+=path('M'+(x-55)+' '+(82+19*j)+'q9-5 18 0t18 0t18 0t18 0t18 0t18 0',lit?'#236b7a':'#305e74',2);
      for(const n of [-1,1]){
        const u=x+n*(d?40:30),stop=d&&d!==way&&n===d;
        p+=line(u,161,u,220,'#d7b988',7);
        if(lit){
          p+=line(u,stop?134:76,u,162,stop?red:mint,7);
          if(stop)p+=path('M'+(u-7)+' 123l14-13m0 13l-14 -13',red,3);
        }
      }
      if(lit){
        p+=line(x-50,187,x+50,187,paper,2);
        for(let j=-5;j<=5;j++)p+=line(x+j*10,181,x+j*10,194,Math.abs(j)===(d?4:3)?gold:gray,2);
        const caption=!d?'우편 수레':d===way?'두 줄 계속':'한 줄 끊김';
        p+=txt(x,250,caption,d===way?mint:d?red:gray,16);
      }
      if(on)p+=robot(x,s.step?150:214);
    }
    return p+txt(210,287,s.step?'물속의 두 줄을 확인하자':'E로 물 아래 비추기',paper,17);
  }
  function grate(){
    const lifted=s.step===4,clear=s.step>=5,gripped=s.step>=3;
    const a=210+s.arm*112,base=way<0?210-112:210+112;
    let p=box(4,4,412,286,'#15435a','#446676');
    p+=box(50,38,320,34,gold,ink,6)+box(91,12,238,30,'#694e30',gold,6);
    p+=txt(210,33,clear?'노란 끈에 걸린 쪽지판':'수레 아래 · 배수구',paper,18);
    for(const n of [-1,1]){
      const u=210+n*112;
      p+=box(u-21,55,42,n===way?72:31,ink,gray,8);
      for(let j=0;j<4;j++)p+=line(u-12,63+j*5,u+12,63+j*5,'#527081',2);
    }
    p+=box(84,103,252,110,ink,gray,4);
    for(let j=0;j<9;j++)p+=line(104+26*j,110,104+26*j,206,'#5f7885',10);
    const u=way*112,far=210-u;
    const art=clear?'M78 94H116L133 155L108 201H76Z':
      lifted?'M79 94H339L273 148L322 171L234 196H79Z':
      'M79 94H339L344 219L213 213L79 219Z';
    const film=path(art,paper,2.6,'#679cc0')+path(clear?'M92 170l22-40':
      lifted?'M124 118L291 162M144 168L300 171':'M96 108L320 193M132 198L331 202','#a6d9e8',3);
    p+=way<0?film:'<g transform="translate(420 0) scale(-1 1)">'+film+'</g>';
    p+=box(base-21,58,42,69,ink,gray,8);
    for(let j=0;j<4;j++)p+=line(base-11,75+j*10,base+11,75+j*10,'#62788b',3);
    if(!clear){
      const y=lifted?171:209;
      p+=dot(far,y,9,gold,ink)+line(a,249,a,y+24,gray,13);
      for(const d of [-1,1]){
        const k=d*(gripped?10:20);
        p+=path('M'+a+' '+(y+24)+'l'+k+' -13v-15',ink,11)+path('M'+a+' '+(y+24)+'l'+k+' -13v-15',gold,6);
      }
      if(lifted){
        for(const n of [0,1,2])p+=path('M'+(far+way*23*n)+' 222v-18m-6 6l6 -6 6 6',mint,3);
      }
    }else{
      for(let n=0;n<4;n++)p+=path('M'+(174+n*23)+' 237v-49m-7 8l7 -8 7 8',mint,4);
      p+=box(187,86,83,89,'#734c30',gold,5)+box(195,96,67,71,'#ffedba',ink,1);
      for(let j=0;j<4;j++)p+=line(205,111+j*13,248-j*5,111+j*13,'#755439',3);
      p+=box(215,89,27,12,gray,ink,3);
      // 수레 금속과 겹친 노란 끈의 매듭을 다음 운반대에서도 같은 쪽에 남긴다.
      const knot='M229 92Q210 73 216 58Q224 44 237 57Q245 68 229 92L232 100M229 82L254 119M229 82L276 97';
      p+='<g transform="translate(229 0) scale('+way+' 1) translate(-229 0)">'+
        path(knot,ink,12)+path(knot,'#ffcf32',7)+dot(229,83,7,'#ffcf32',ink)+'</g>';
    }
    const text=clear?'배수구 열림 · 수문은 아직 닫혀 있다':lifted?'들린 끝을 바퀴 쪽으로':gripped?'집게 고정':side(way)+' 바퀴가 비닐을 누른다';
    return p+txt(210,276,text,clear?mint:paper,18);
  }
  const turn=way===1?0:2;
  return {
    title:'대합실 탐사차',size:6,path:[turn,5,3,2-turn,5,3,turn,5],done:false,
    get goal(){return goal();},get hint(){return hint();},
    get receipt(){
      if(!this.done)return;
      const text='노란 끈을 따라가니 짐수레 손잡이에 쪽지판이 걸려 있었다.';
      return {fact:way<0?'cartLeft':'cartRight',text,memory:'탐사차로 '+side(way)+' 통로의 두 줄을 따라갔다. 배수구를 가린 비닐을 접고 노란 끈을 찍었다.'};
    },
    feedback:west?'도윤 “약도에 그려 뒀어. 우편 수레는 여섯 눈금이야. 더 넓은 걸 찾자.”':
      pair?'민서 “도윤아, 그때 깊게 팬 쪽은 아니었지? 두 줄 간격부터 보자.”':
      '겨울 “우편 수레는 여섯 눈금이래. 우리가 찾는 짐수레는 더 넓어.”',
    act(i){
      const say=msg=>{this.feedback=msg;};
      const move=(patch,msg)=>{trail.push(s);if(trail.length>32)trail.shift();s={...s,...patch};say(msg);};
      if(i===4){if(!trail.length)return say('아직 움직이지 않았다.');s=trail.pop();return say('한 동작 전으로 돌아왔다.');}
      const d=i===2?-1:i===0?1:0;
      if(s.step===0){
        if(d){
          if(Math.abs(s.lane+d)>1)return say('통로 끝이다. E로 비춰 보거나 다른 쪽으로 가자.');
          return move({lane:s.lane+d},side(s.lane+d)+' 통로다. E로 물 아래를 비추자.');
        }
        if(i!==5)return say('수레가 들어간 자국부터 확인하자. E로 물 아래를 비춰 봐.');
        const seen=s.seen|pin(s.lane);
        if(!s.lane)return move({seen},'여섯 눈금이다. 이쪽은 우편 수레가 지나갔다.');
        return move({seen,step:1},'폭은 여덟 눈금. 두 줄이 모두 물속까지 이어질까?');
      }
      if(s.step===1){
        if(i===1)return move({step:0},'갈림길로 돌아왔다. 비춘 자국은 남아 있다.');
        if(i!==3)return say('W로 두 줄을 따라가거나 S로 물러날 수 있다.');
        if(s.lane!==way)return say('한 줄은 물속에서 끊겼다. S로 물러나 반대쪽을 보자.');
        return move({step:2},'두 줄 끝에 짐수레가 걸렸다. 수레 아래 비닐이 배수구를 덮었다.');
      }
      if(s.step===2){
        if(d)return move({arm:d},side(d)+' 끝에 집게를 댔다. E로 집자.');
        if(i!==5||!s.arm)return say('집게를 비닐 한쪽 끝으로 옮기자.');
        if(s.arm===way)return say('바퀴가 눌러서 꼼짝도 안 한다. 반대쪽 귀퉁이를 집자.');
        return move({step:3},'바퀴에서 먼 끝을 집었다. W로 들어 보자.');
      }
      if(s.step===3){
        if(i!==3)return say('그대로 끌면 찢어져. 모서리를 먼저 들자.');
        return move({step:4},'비닐 밑으로 물이 흐른다. 눌린 쪽으로 접어 두자.');
      }
      if(s.step===4){
        if(d!==way)return say('바퀴는 움직이지 않아. 눌린 쪽으로 비닐을 접자.');
        return move({step:5,arm:way},'배수구가 드러났다. 위에 달린 건 노란 끈이잖아. 리안에게 찍어 보내자.');
      }
      if(i!==5)return say('E로 노란 끈과 쪽지판을 찍어 두자.');
      this.done=true;say('노란 끈이 보이는 수레 사진을 보냈다.');
    },
    view(){
      const k=(n,t)=>btn(n,t,n===5?'fl-on':''),back=k(4,'되돌리기');
      const keys=[ [k(2,'A 왼쪽'),k(0,'D 오른쪽'),back,k(5,'E 비추기')],
        [k(1,'S 물러나기'),k(3,'W 따라가기'),back],
        [k(2,'A 왼쪽'),k(0,'D 오른쪽'),back,k(5,'E 집기')],
        [back,k(3,'W 들어 올리기')],
        [k(2,'A 왼쪽 접기'),k(0,'D 오른쪽 접기'),back],
        [back,k(5,'E 사진 보내기')] ][s.step];
      const desc=s.step>=2?side(way)+' 바퀴가 비닐을 누른다. '+goal():
        side(s.lane)+' 통로. '+(s.seen&pin(s.lane)?!s.lane?'6눈금 우편 수레':s.lane===way?'8눈금 두 줄이 이어진다.':'8눈금 한 줄이 끊겼다.':'아직 비추지 않았다.');
      return svg(294,s.step<2?lanes():grate(),desc)+grid(2,keys);
    }
  };
}
