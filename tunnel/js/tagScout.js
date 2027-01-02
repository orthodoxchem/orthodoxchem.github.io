// 젖은 표찰의 한쪽 편광 성분만 고리 각도에 따라 달라진다.
// 반사광이 약해져도 종이와 돌담의 밝기는 같다. 위·아래 45도씩, 반 바퀴마다 반복.
export function tagScout({svg,line,txt,box,dot,note,grid,btn}){
  const mint='#92efde',paper='#ffeaba',ink='#173345',amber='#ffcc85';
  const xName=210,xChalk=478,pitch=xChalk-xName;
  let pos=0,ring=0,photo=false;
  const undo=[],light=()=>Math.round(100*Math.cos(ring*Math.PI/4)**2);
  const guide=()=>pos===0?'오른쪽으로 가서 난간 안쪽을 보자.':
    photo?(pos===2?'민서의 파도와 분필 그림을 대조하자.':'오른쪽 돌담에 분필 자국이 더 있다.'):
    pos===2?'표찰을 지나쳤어. 왼쪽으로 돌아가자.':
    light()?'편광 필터를 돌려 젖은 표찰의 반사광을 줄이자.':'이름이 보인다. 사진을 찍어 민서에게 보여 주자.';
  const answer=()=>pos===0?'돌담 틈에 점검 로봇을 넣었다. 난간 너머에 끈이 보인다.':
    pos===2?(photo?'민서 “저기. 파도 끝에 화살표까지 그려 놨어!”':'도윤 “초소? 파도가 왜 여기 그려져 있지?”'):
    photo?'민서 “은결이야! 내 표찰에 붙인 나머지 반쪽이랑 딱 맞아.”':
    light()===100?'민서 “표찰은 바로 앞인데… 눈이 부셔서 글씨가 하나도 안 보여.”':
    light()?'글씨가 비친다. 고리를 더 돌려 보자.':'조은결. 이름 옆에 파도 스티커가 반만 붙어 있다.';
  // 화면 밖 물체는 숨긴다. 가려진 글자가 읽기 도구에서 먼저 드러나지 않도록 한다.
  const wave=(x,y,rightOnly=false,leftOnly=false)=>'<g transform="translate('+x+' '+y+')" stroke="'+mint+'" stroke-width="6" fill="none" stroke-linecap="round">'+
    (rightOnly?'':'<path d="M-53 2Q-31 -25 -10 -6L0 0 M-53 16Q-31 -11 -10 8L0 14"/>')+
    (leftOnly?'':'<path d="M0 0Q28 21 53 -5 M0 14Q28 35 53 9"/>')+'</g>';
  function view(){
    const n=light(),a=ring*45,x=xName+(1-pos)*pitch,t=xChalk+(1-pos)*pitch;
    const label=pos===1,chalk=pos===2;
    let scene='<defs><clipPath id="tag-lens"><rect x="4" y="3" rx="8" width="412" height="211"/></clipPath></defs>'+
      '<g clip-path="url(#tag-lens)">'+box(3,2,414,213,'#112630','#577884');
    for(let j=0;j<5;j++)for(let i=-1;i<5;i++){
      const left=124*i-53*pos+(j%2?60:0);
      scene+=box(left,43*j-5,121,40,j%2?'#344957':'#304453','#456170',5);
    }
    scene+=box(-8,8,436,18,'#607986','#a7c5c7')+line(-8,26,429,26,ink,5);
    if(pos<2){
      scene+=line(x-31,-4,x,58,amber,8)+line(x+31,-4,x,58,amber,8)+
        box(x-106,42,212,141,'#124860','#8edcde',12)+box(x-95,53,190,119,paper,'#ffe9ba',6)+
        dot(x,54,6,ink)+txt(x,83,'과 학 고',ink,17)+line(x-74,91,x+74,91,'#a08057',2);
      if(label&&n<100)scene+=n?txt(x-42,124,'조',ink,31)+box(x-18,99,86,28,'#ffffec','none',10):txt(x,124,'조 은 결',ink,31);
      scene+=box(x-64,133,64,35,'#235968','none',0)+wave(x,145,false,true);
      if(n)scene+='<g opacity="'+n/100+'">'+box(x-95,53,190,119,'#fff','#fff',6)+
        line(x-77,115,x+78,115,'#b8ecf0',8)+line(x-54,129,x+40,129,'#b8ecf0',3)+'</g>';
      if(label&&photo)scene+=box(x,133,64,35,ink,amber,2)+wave(x,145,true)+txt(x+72,159,'민서',paper,15,'start');
    }
    if(chalk){
      scene+=wave(t-54,103)+txt(t+68,98,'초소',paper,28)+line(t+29,116,t+107,116,paper,5)+
        line(t+93,102,t+107,116,paper,5)+line(t+93,130,t+107,116,paper,5);
      if(photo)scene+=line(t-54,129,t-54,153,mint,2,'stroke-dasharray="4 5"')+
        box(t-119,145,63,46,'#235968',mint,3)+box(t-54,145,63,46,ink,amber,3)+
        wave(t-54,162)+txt(t+24,174,'두 표찰',amber,17,'start');
    }
    if(!pos){
      scene+=box(84,-15,67,245,'#4e6b79','#a9c0c6')+dot(116,39,9,ink)+dot(116,160,9,ink)+
        txt(256,105,'난간 안쪽  →',paper,23)+line(176,122,345,122,amber,3);
    }
    scene+=line(0,203,420,203,'#256579',16)+line(0,197,420,197,mint,2)+'</g>';
    if(label)scene+=dot(54,77,33,ink,mint)+
      '<g transform="rotate('+a+' 54 77)">'+[-12,0,12].map(d=>line(33,77+d,75,77+d,mint,4)).join('')+'</g>'+
      txt(54,133,a+'°',mint,18)+txt(54,157,'필터',paper,16);
    const shown=chalk?'분필 파도와 초소를 가리키는 화살표':!label?'난간 입구':
      n===100?'표찰 반사광이 너무 강하다':n?'표찰에 조 씨 성이 흐리게 보인다':'표찰에 조은결 이름과 반쪽 파도가 있다';
    const summary=label?'표찰 반사광 '+n+'%':chalk?'분필이 묻은 돌담':'난간 입구';
    return note(photo?'민서와 조은결 · 파도 ✓':'점검 로봇　'+(pos+1)+' / 3',summary)+
      svg(218,scene,shown+'. 편광 필터 '+a+'도. '+(photo?'사진을 보관했다.':''))+
      grid(3,[btn(2,'← 왼쪽 A'),btn(3,'필터 ↻ W','fl-on'),btn(0,'오른쪽 D →'),btn(4,'한 수 뒤로'),btn(1,'필터 ↺ S','fl-on'),btn(5,photo?'대조 E':'촬영 E','fl-warn')]);
  }
  return {
    title:'난간 점검 로봇',size:6,path:[0,3,3,5,0,5],view,
    get goal(){return guide();},
    get hint(){return photo?'오른쪽 끝의 분필 그림과 두 표찰을 비교하자.':
      '여기선 반사광이 가로로 편광돼 있어. 표찰 앞에서 필터를 세로(90°)로 돌려 그 빛을 막고 E로 찍자.';},
    feedback:answer(),
    act(i){
      if(i===4){
        if(!undo.length){this.feedback='출발점이다.';return false;}
        ({pos,ring,photo}=undo.pop());this.feedback=answer();return;
      }
      const prev={pos,ring,photo};
      if(i===0||i===2){
        const next=pos+(i===0?1:-1);
        if(next<0||next>2){this.feedback='턱이 여기서 끝난다. '+guide();return false;}
        pos=next;
      }else if(i===1||i===3){
        if(pos!==1||photo){this.feedback=guide();return false;}
        ring=(ring+(i===3?1:3))%4;
      }else if(photo&&pos===2){
        this.done=true;this.feedback='두 표찰을 붙인 모양이 분필 그림과 같다.';return;
      }else if(pos===1&&!light()&&!photo)photo=true;
      else{this.feedback=guide();return false;}
      undo.push(prev);this.feedback=answer();
    }
  };
}
