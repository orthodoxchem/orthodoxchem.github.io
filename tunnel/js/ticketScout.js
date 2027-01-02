// 두 번째 교각. 카메라는 정면에 고정되고 옆 틈을 따른 팔 끝의 등만 움직인다.
// 앞표와 뒷표 윗단이 어긋나 있다. 아래에서 비추면 앞표의 그림자가 뒷표에 맺힌다.
// 뒤에서 비추면 한 겹보다 두 겹이 어둡고, 뚫린 구멍은 밝게 남는다.
const ink='#0a2030',steel='#688698',white='#f0f7ff',dim='#a6becb',mint='#8af3d4',gold='#ffd27f';
const lamp=q=>({x:q.back?103:20,y:124-61*q.height});
const shadow=q=>{
  if(q.back)return 0;
  const {x,y}=lamp(q);
  // 옆면의 앞표 x=57, 뒷표 x=65. 윗단 y=108에서 광선을 같은 기울기로 연장한다.
  return Math.max(0,Math.min(45,(y-108)*8/(57-x)));
};
const dark=q=>shadow(q)>12;
const through=q=>q.back&&!q.height;
const pair=q=>q.edge&&q.holes;
const position=q=>(q.back?'뒤':'앞')+' · '+(['아래','가운데','위'][q.height+1]);

function picture(ui,q){
  const {svg,box,line,txt,dot}=ui,beam=lamp(q),edge=dark(q),read=through(q);
  const ray=(x,y,ax,ay,bx,by,c)=>'<path fill="'+c+'" opacity=".23" d="M'+x+' '+y+' L'+ax+' '+ay+' '+bx+' '+by+'Z"/>';
  let a=box(5,4,113,224,ink,'#405d70',9)+txt(61,25,'조명 위치',white,15);
  // 얇은 판을 옆에서 본 단면. 등은 판 옆의 틈으로 앞뒤를 넘나든다.
  a+=box(68,52,6,139,'#508199','#8ed8db',1);
  const light=q.back?'#93ecf2':gold;
  a+=ray(beam.x,beam.y,q.back?74:57,63,q.back?74:57,185,light);
  a+=line(65,68,65,151,'#8ccecf',5)+line(57,108,57,186,'#ffe6b9',5);
  if(q.back){
    for(const y of [74,144,178]){
      a+=line(beam.x,beam.y,74,y,light,1.6);
      const end=y+(y-beam.y)*12/(beam.x-74);
      if(end>=59&&end<=195)a+=line(74,y,61,end,light,1.6);
    }
  }else{
    const tip=108-shadow(q);
    a+=line(beam.x,beam.y,57,108,light,2)+line(beam.x,beam.y,57,183,light,1.4);
    if(shadow(q)>0)a+=line(57,108,65,tip,light,1.5)+line(65,tip,65,108,'#132938',4);
  }
  a+=line(20,198,103,198,steel,3)+line(beam.x,198,beam.x,beam.y,steel,4)+
    dot(beam.x,beam.y,11,'#283e51',light)+dot(beam.x,beam.y,6,light)+txt(61,218,position(q),light,15);
  let b=box(124,4,291,224,'#193448','#587889',9)+txt(269,25,'2번 교각  /  학생표 회수판',white,16);
  const title=read?'우리 학교  ·  17:00  ·  학생':q.back?'작은 구멍으로 빛이 샌다':'젖은 보호판';
  b+=box(131,36,277,155,'#30556b','#91bcca',5)+box(136,41,267,27,read?'#0c3940':ink,'none',3)+txt(269,61,title,read?mint:dim,16);
  for(let j=0;j<7;j++){
    const x=139+j*38,X=x+16;
    const face=q.back?(q.height>0?'#605a4d':'#c9b38b'):q.height?'#f7e0bb':'#e5eff4';
    const rear=q.back?(q.height<0?'#45636b':'#a8e0d9'):edge?'#80abb3':q.height>0?'#a6cac6':'#dcecf2';
    const paper=(x,y,w,h,c)=>box(x,y,w,h,c,'#294b5c',2);
    // 두 벌의 번호는 서로 다른 가장자리에 인쇄됐다. 양쪽 구멍이 일곱 쌍이다.
    b+=paper(x+2,73,29,72,rear);
    b+=txt(X,94,q.back&&q.height>=0?String(j+8).padStart(2,'0'):'',ink,17);
    b+=dot(X,101,3.1,q.back&&q.height>=0?'#fffadc':steel);
    if(!q.back&&shadow(q))b+=box(x+2,108-shadow(q)*1.23,29,shadow(q)*1.23,'#344b58','none',0);
    b+=paper(x,108,29,73,face);
    if(q.back)b+=box(x+2,109,27,36,'#52646a','none',1);
    else b+=line(x+5,117,x+24,117,'#328488',3)+line(x+5,126,x+18,126,'#638394',2);
    b+=dot(X-2,153,3.1,q.back&&q.height<=0?'#fffadc':steel);
    if(q.back&&q.height<=0||edge)b+=txt(X-2,175,String(j+1).padStart(2,'0'),ink,17);
    if(!q.back&&!q.height)b+=line(x+1,146,x+28,87,'#ffffff',8,'opacity=".49"');
    if(read)b+=line(X-7,133,X+5,133,'#8ea0a0',1.5);
  }
  const note=read?'두 겹은 어둡고 구멍은 밝다':q.back?'빛이 한쪽에 몰린다':edge?'일곱 장 위로 그림자가 졌다':
    q.height?'그림자가 밑으로 사라졌다':'정면에서 빛이 되비친다';
  b+=txt(269,215,note,read||edge?mint:dim,16);
  return svg(232,a+b,'조명은 '+position(q)+'. '+note+'. '+(read?'우리 학교 17시 학생표. 아래 01부터 07, 위 08부터 14.':edge?'앞표 번호 01부터 07.':''));
}

export function ticketScout(ui,approach){
  const {grid,btn,note}=ui;
  let q={back:false,height:0,edge:false,holes:false};
  const history=[];
  const first=approach==='power'?'도윤 “내가 발판 잡았어. 일곱 장밖에 안 보여. 나머지 애들은?”':
    approach==='board'?'도윤 “로봇이 판을 건넜어. 어? 일곱 장밖에 안 보여. 첫 차는 열넷이었잖아.”':
    '도윤 “발판을 돌아서 넣었어. 일곱 장만 보여. 나머지는?”';
  const target=()=>q.edge?'도윤 “이게 전부일까? 투명판 뒤에서도 비춰 보자.”':
    '도윤 “저게 한 장인지 두 장인지… 위쪽 경계에 그림자가 생기는지 보자.”';
  const lab={
    title:'교각 점검 로봇',size:6,path:[1,5,0,3,5,2,5],feedback:first,
    get goal(){
      if(pair(q))return '로봇을 거둬 도윤에게 판독 결과 보여 주기';
      if(dark(q)&&!q.edge)return '앞표가 만든 그림자 촬영하기';
      if(through(q)&&!q.holes)return '빛이 새는 구멍과 표 번호 촬영하기';
      if(q.holes)return '실제로 표가 겹쳤는지 앞쪽에서 비춰 보기';
      if(q.edge)return '투명판 뒤에서 표 번호와 출발 시각 읽기';
      return '로봇 조명을 옮겨 표가 겹쳤는지 확인하기';
    },
    get hint(){
      if(pair(q))return q.back?'A로 조명을 앞에 당겨 오자.':'E로 로봇을 꺼내 두 사진을 도윤에게 보여 주자.';
      if(dark(q)&&!q.edge||through(q)&&!q.holes)return '그대로 E로 촬영하자.';
      if(q.back&&!q.holes)return '조명을 '+(q.height>0?'S로 내려':'W로 올려')+' 두 줄 한가운데서 뒤를 비춰 봐.';
      if(!q.back&&!q.edge)return '조명이 앞에 있을 때 S로 아래까지 내려 봐. 앞표 위로 그림자가 생길 거야.';
      if(q.holes)return 'A로 조명을 앞쪽에 당겨 와. 낮은 곳에서 비추면 가장자리가 보여.';
      return 'D로 옆 틈을 따라 조명을 뒤로 밀어. 투명판 너머에서 가운데를 비춰 봐.';
    },
    view(){
      const capture=dark(q)&&!q.edge||through(q)&&!q.holes;
      return picture(ui,q)+note((q.edge?'✓':'○')+' 표 가장자리',(q.holes?'✓':'○')+' 번호와 시각')+
        grid(3,[btn(2,'앞으로 A'),btn(3,'높이기 W'),btn(0,'뒤로 D'),
          btn(4,'되돌리기'),btn(1,'낮추기 S'),btn(5,pair(q)?'회수 E':'촬영 E',capture||pair(q)&&!q.back?'fl-on':'')]);
    },
    act(i){
      lab.cue=null;
      const tell=t=>{lab.feedback=t;};
      if(i===4){
        if(!history.length)return tell(first);
        q=history.pop();return tell(history.length?'바로 전 모습이다. '+lab.goal+'.':first);
      }
      const next={...q};
      if(i===5){
        if(pair(q)){
          if(q.back)return tell('조명이 판 뒤에 남아 있어. 팔을 앞으로 당긴 뒤 로봇을 꺼내자.');
          lab.done=true;lab.cue='pick';return;
        }
        if(dark(q)){
          if(q.edge)return tell(target());
          next.edge=true;lab.cue='pick';
          tell(q.holes?'도윤 “잉크인 줄 알았는데 그림자야. 정말 두 장씩이었네!”':
            '도윤 “일곱 장 뒤에 다른 표가 있어! 조명만 옆 틈으로 밀어 넣으면 뒤에서 비출 수 있겠다.”');
        }else if(through(q)){
          if(q.holes)return tell(target());
          next.holes=true;lab.cue='pick';
          tell(q.edge?'겨울 “01부터 07, 뒤에 08부터 14. 우리 학교고 전부 다섯 시야!”':
            '겨울 “뒤에서 비추니까 번호가 두 줄이야. 앞에서 보면 진짜 두 장인지 알겠지?”');
        }else return tell(q.back?'밝은 쪽만 찍힌다. 두 줄을 한꺼번에 비춰 봐.':
          q.height?'그림자가 밑으로 가서 표 위에 안 보여. 조명을 내려 보자.':'하얗게 반사돼서 안 보여. 조명을 비스듬히 옮겨 보자.');
      }else if(i===0||i===2){
        if(q.back===(i===0))return tell('조명은 이미 그쪽에 있다. '+lab.hint);
        next.back=i===0;lab.cue='mtick';
        tell(next.back?(q.height?'뒤로 넘겼어. 근데 저쪽 끝에만 빛이 몰려.':'진한 띠 위아래로 구멍이 두 줄 빛난다.'):
          pair(q)?'도윤 “내가 로봇 받아 줄게. 이제 꺼내!”':'다시 앞을 비춘다. 빛을 낮추면 그림자가 움직일까?');
      }else{
        next.height=q.height+(i===3?1:-1);
        if(Math.abs(next.height)>1)return tell('더 움직이지 않아. '+lab.hint);
        lab.cue='tick';
        tell(q.back?(next.height?'구멍 한 줄이 흐려졌다.':'겹친 곳만 어둡고 구멍으로는 빛이 새어 나와. 두 줄 다 보여.'):
          next.height<0?'앞표 일곱 장 위로 어두운 선이 길게 생겼다. 뒤에도 종이가 있다!':
          next.height?'위에서 비추니 그림자가 아래로 숨었다.':'젖은 판에 불빛이 반사된다.');
      }
      history.push(q);q=next;
      if(pair(q)&&q.back)lab.feedback+=' 조명을 앞으로 당겨 줘.';
    }
  };
  return lab;
}
