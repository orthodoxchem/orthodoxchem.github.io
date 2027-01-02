// 9-3. 종이에 남기는 자국은 각 방향으로 한 번만 생긴다.
// 좌우로는 한 줄의 경로를, 위아래로는 시작 표식이나 끝 번호를 뜬다.
const ink='#28384a',muted='#617385',milk='#f6edcf',umber='#d6ba8a',mint='#86e7cd',purple='#705096',gold='#ffbf77';
const repeat=(count,f)=>Array.from({length:count},(_,i)=>f(i)).join('');
function cover({svg,line,box,dot,txt,grid,btn}){
  let up=false;
  return {
    title:'들뜬 노선표',size:5,path:[1,4],
    goal:'고정 나사를 피해 들뜬 귀퉁이부터 올리자.',
    feedback:'리안 “이게 왜 두 겹이지? 종이 밑에 뭐가 만져져.”',
    get hint(){return up?'아래 글씨가 찢어지지 않게 위쪽 나사 앞까지만 말아 올려.':'오른쪽 아래가 말리면서 보라색 테두리가 드러났어.';},
    act(i){
      if(i===1){
        up=true;this.goal='들뜬 노선표 말아 올리기';
        this.feedback='보라색 선이 튀어나와 있다. 리안 “그대로 위로 말아 봐.”';
      }else if((i===4||i===0)&&up)this.done=true;
      else this.feedback=up?'지금 잡은 귀퉁이를 위로 말아 올리자.':i===3?'왼쪽은 나사에 걸렸다. 종이가 젖어서 당기면 찢어질 것 같다.':'먼저 들뜬 쪽을 잡자.';
    },
    view(){
      const deck=box(34,10,352,146,'#43576b','#738ea0')+box(47,20,326,125,'#8973b2','#bda5e8')+
        repeat(3,j=>line(261,135-j*8,352,101-j*8,'#ddd3ef',3))+
        '<path d="M49 20H371V'+(up?70:112)+'L'+(up?232:332)+' 143H49Z" fill="'+milk+'"/>'+
        line(69,46,320,46,muted,5)+repeat(5,j=>dot(86+j*54,46,7,milk,muted))+
        txt(176,82,'열차 노선표',ink,21)+line(74,102,218,102,muted,4)+line(74,119,188,119,umber,3)+
        (up?'<path d="M232 143L253 80L371 70Z" fill="#fff8e6" stroke="#ba9d70"/>':
          '<path d="M332 143L336 112H371Z" fill="#fff8e6" stroke="#ba9d70"/>')+
        [61,359].map(x=>dot(x,28,6,ink)+line(x-3,28,x+3,28,milk)).join('')+
        dot(60,131,6,ink)+line(57,131,63,131,milk);
      return svg(166,deck,'노선표 위쪽과 왼쪽 아래에는 나사가 있고 오른쪽 아래만 들떠 있다.')+
        (up?grid(1,[btn(4,'W · E　위로 말기','fl-on')]):grid(2,[btn(3,'A　왼쪽 들기'),btn(1,'D　오른쪽 들기')]));
    }
  };
}
export function stationRubbing(ui,kind){
  if(kind==='cover')return cover(ui);
  const {svg,line,box,dot,txt,grid,btn}=ui;
  let row=0,right=false,strips=0,edges=0,first=-1,miss=false;
  const choose=()=>strips===3;
  const visible=i=>!!(strips&(1<<i));
  const horizontal=()=>right?3:1;
  const vertical=()=>row?0:2;
  function paper(){
    const targetY=row?129:47;
    let picture=box(3,4,414,170,'#394e60','#6b8092')+
      box(18,10,384,158,milk,umber,5)+line(23,88,394,88,'#c9b48c',1,'stroke-dasharray="5 5"')+
      box(31,targetY-32,357,65,choose()?'#ffdda1':'#ead9b6',choose()?purple:'#bd985f',7);
    for(let i=0;i<2;i++){
      const y=i?129:47,c=i?purple:ink;
      // 탁본 가장자리. 비스듬한 흑연의 결은 글자와 화살표 뒤에만 둔다.
      if(visible(i))picture+=repeat(74,j=>{
        const x=60+j*4,dy=(j*11)%16;
        return line(x,y+21-dy/2,x+13,y-21+dy/2,c,1.8,'opacity=".12"');
      });
      if(visible(i)||(edges&1)){
        if(!i)picture+=box(66,y-19,32,31,ink,ink,5)+box(70,y-15,24,12,milk,milk,2)+
          dot(73,y+5,3,milk)+dot(91,y+5,3,milk)+line(75,y+12,66,y+21,ink,3)+line(89,y+12,98,y+21,ink,3);
        else picture+=dot(83,y-18,5,c)+line(81,y-9,76,y+4,c,5)+line(81,y-8,92,y+2,c,4)+line(80,y-8,68,y-2,c,4)+
          line(76,y+4,64,y+15,c,4)+line(76,y+4,85,y+10,c,4)+line(85,y+10,82,y+21,c,4);
      }
      if(visible(i)||(edges&2)){
        picture+=i?dot(336,y,21,milk,c):box(315,y-20,42,40,milk,c,3);
        picture+=txt(336,y+8,'3',c,24);
      }else picture+=txt(336,y+8,'3','#a4937b',22);
      if(!visible(i)){
        picture+=repeat(5,j=>line(134+j*31,y,149+j*31,y,'#baa87e',3));
        continue;
      }
      if(!i){
        picture+='<path d="M112 27H145V35H174V43H203V51H232V59H261V67H293" fill="none" stroke="'+ink+'" stroke-width="5"/>'+
          '<path d="M274 63L294 68L287 49" fill="none" stroke="'+ink+'" stroke-width="4"/>';
      }else{
        picture+=line(111,149,216,109,c,5)+line(196,106,217,109,c,4)+line(217,109,206,126,c,4)+
          '<path d="M228 135Q249 158 270 135Z" fill="'+c+'"/><path d="M249 138Q240 104 228 124M249 138Q258 104 270 124M249 135V109" fill="none" stroke="'+c+'" stroke-width="3"/>'+
          line(241,148,257,148,c,4)+line(264,145,280,145,c,3)+box(279,113,21,32,c,c,1)+dot(294,130,2.3,milk);
      }
    }
    if(strips){
      // 도윤이 종이 왼쪽의 뜨는 모서리를 누른다.
      picture+=box(1,39,19,73,'#325e82','#325e82')+box(5,52,19,56,'#d99877','#925847',7)+
        box(12,77,32,15,'#fac49e','#a16c4e',7)+box(30,80,10,8,'#ffe3c9','#e4b18e',4)+
        box(8,57,18,16,'#f4b18c','#b07a58',8);
    }
    if(choose())picture+=txt(380,targetY+7,'◀',purple,20);
    else{
      const x=right?373:46;
      picture+=`<g transform="translate(${x} ${targetY}) rotate(${right?22:-22})">`+
        box(-6,-24,12,38,row?purple:'#bb6d29','#6a4e38',1)+line(-2,-22,-2,12,row?'#caaddf':gold,3)+
        '<path d="M-6 14L0 26L6 14" fill="#b49160"/><path d="M-3 21L0 27L3 21" fill="'+(row?purple:ink)+'"/></g>';
    }
    const desc=(visible(0)?'위에는 열차 그림과 아래로 내려가는 계단, 네모 안 숫자 3. ':'')+
      (visible(1)?'아래에는 보행자와 위로 올라가는 경사로, 분수 옆 작은 문과 동그라미 안 숫자 3. ':'');
    return '<div data-graphite style="touch-action:none;user-select:none">'+svg(178,picture,
      (row?'아래':'위')+' 줄 선택. '+desc+(strips?'도윤이 종이 모서리를 잡아 준다.':''))+'</div>';
  }
  return {
    title:'기둥 탁본',size:5,path:[1,2,3,4],
    feedback:'도윤 “저 위에 3 보이지? 저쪽 계단으로 내려가자.” 민서 “전광판엔 상층이랬잖아. 종이 대 볼게.”',
    get goal(){
      if(choose())return '병원 쪽으로 올라가는 줄을 골라 따라가자.';
      if(visible(row))return row?'위로 문질러 옆줄과 견주기':'아래로 문질러 옆줄과 견주기';
      return '종이 위를 '+(right?'왼쪽':'오른쪽')+'으로 문지르거나 아래 버튼을 누르자.';
    },
    get hint(){
      if(choose())return '기차 그림 옆은 아래로 꺾이는 계단이야. 분수 그림까지 비스듬히 올라가는 선을 따라가자.';
      return visible(row)?'다른 줄로 세로로 옮겨 간 다음, 가로로 쓸어 봐.':'연필을 눕히고 가로로 밀면 볼록한 선만 진하게 찍혀.';
    },
    act(i){
      if(i===4){
        if(!choose()){this.feedback='다른 줄에도 같은 번호가 있어. 두 줄을 모두 떠 보자.';return;}
        if(!row){miss=true;this.feedback='도윤 “그쪽은 한 칸씩 내려가잖아. 열차가 서는 3번 승강장이야. 우리가 찾는 건 위로 가는 길이야.”';return;}
        this.done=true;return;
      }
      if(i===vertical()){
        row=1-row;
        if(choose()){this.feedback=row?'보라색 선이 비스듬히 올라가 분수 옆 작은 문까지 이어진다.':'한 칸씩 꺾이는 선이 아래로 향한다.';return;}
        edges|=right?2:1;
        this.feedback=right?'숫자는 둘 다 3이다. 한쪽은 네모, 다른 쪽은 동그라미다.':'기차와 걷는 사람. 같은 곳에서 출발하는 길이 두 개다.';
        return;
      }
      if(!choose()&&i===horizontal()){
        if(first<0)first=row;
        strips|=1<<row;right=!right;
        this.feedback=choose()?'민서 “둘 다 3이네. 우리 병원까지 걸어가는 거지? 선이 어느 쪽으로 기울었는지 봐.”':
          row?'도윤 “내가 3만 보고 계단으로 내려갈 뻔했어. 이 모서리 내가 잡을게. 위쪽도 떠 봐.”':
            '도윤 “내가 잘못 봤어. 이건 3번 승강장이네.” 도윤이 들뜬 종이 귀퉁이를 꾹 눌렀다. “아래도 해 봐.”';
        return;
      }
      this.feedback=choose()?'위아래로 줄을 바꾸고 E로 따라가자.':this.goal;
    },
    get trace(){
      return {fact:'paperRamp',first:first?'ramp':'stairs',miss,route:'trail',
        memory:'탁본의 경사로 끝에 분수 그림이 있다. 그림 옆 보라색 선이 작은 문까지 이어진다.',
        text:'도윤이 종이를 잡아 줘서 두 갈래 길을 한 장에 떴다.'};
    },
    view(){
      const v=btn(vertical(),row?'W　위쪽 줄':'S　아래쪽 줄');
      const h=btn(horizontal(),right?'A　← 문지르기':'D　문지르기 →','fl-on');
      return paper()+grid(2,choose()?[v,btn(4,'E　이 줄 따라가기','fl-on')]:[visible(row)?v:h,visible(row)?h:v]);
    }
  };
}
