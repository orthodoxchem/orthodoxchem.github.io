// 2-3. 종이와 테이프는 같은 자리에 남고 젖은 표면에 비친 창만 옮겨 간다.
// 기울기는 왼쪽을 든 상태, 수평, 오른쪽을 든 상태 순서로 -1, 0, 1이다.
export function atticPhoto({svg,line,box,dot,txt,grid,btn,note},mount,edge){
  const paper='#fff3d8',ink='#192f39',mint='#86e7cd',gold='#ffbc3a',blue='#4ccaff';
  const start=edge==='right'?1:-1;
  let tilt=mount?0:start,seen=0;
  const mark=()=>tilt<0?1:tilt>0?2:0;
  const sharp=()=>!mount&&tilt!==0;
  const here=()=>tilt<0?'선생님 종이':'오른쪽 아래';
  function print(){
    const left=sharp()&&tilt<0,right=sharp()&&tilt>0;
    const face=(x,y,coat,skin,hair)=>box(x-24,y+14,48,54,coat,coat,12)+
      dot(x,y,22,hair)+dot(x,y+4,17,skin)+
      '<path d="M'+(x-18)+' '+(y+2)+'q0 -30 35 -9l2 12 -12 -10 -8 5 -6 -5Z" fill="'+hair+'"/>'+
      dot(x-7,y+5,1.8,ink)+dot(x+6,y+5,1.8,ink);
    let p=box(38,8,344,184,paper,'#ccb98a',3)+box(47,17,326,155,'#8d7151','#856844',1)+
      box(53,23,314,132,'#17524d','#63402f',1)+line(224,38,343,38,'#658983',2)+
      line(243,50,332,50,'#658983',2)+line(61,152,359,152,paper,3);
    // 칠판 문구는 사진에서 가린다. 실제 승차표는 식당에서 확인한다.
    p+=face(140,54,'#37475a','#eab381','#302839')+
       face(252,86,'#93c3bf','#f1bf92','#282538')+
       face(307,82,'#d68c5f','#cd9469','#212b37')+
       face(201,92,'#e7b95e','#f0b487','#46312c');
    p+=box(68,79,139,71,paper,'#b7aba2',2)+dot(69,115,7,'#ecb586')+dot(206,115,7,'#ecb586');
    if(left)p+=txt(137,107,'먼저 14명',ink,21)+txt(137,134,'다음 12명',ink,21);
    else for(let j=0;j<2;j++)p+=line(91,102+26*j,173,102+26*j,'#c7bcb4',8);
    p+=box(227,124,130,47,right?gold:'#bea56f','#7a5a3e',9)+box(236,133,111,29,'none','#896a40',5);
    if(right)p+='<path d="M279 124l11 11 -5 8 14 8 -5 11 8 9" fill="none" stroke="#44351e" stroke-width="3"/>'+
      '<path d="M258 140l53 -9 4 16 -54 9Z" fill="'+blue+'" stroke="#2482b6" stroke-width="2"/>';
    // 반사광은 창틀과 함께 움직인다. 글자와 식판의 윤곽은 고정되어 있다.
    const cx=210-tilt*83,span=tilt?136:245;
    p+='<g transform="translate('+cx+' 0) skewX(-7)" opacity="'+(mount?.35:.68)+'">'+
      box(-span/2+11,19,span,150,'#ecfcff','#ecfcff',0)+
      line(10,19,10,169,'#bdd4de',6)+line(-span/2+12,77,span/2+10,77,'#bdd4de',6)+'</g>';
    for(const [x,y] of [[63,46],[101,64],[217,62],[241,111],[331,31],[335,104],[311,116]])
      p+=dot(x,y,4,'#b6e0ef','#709bab')+dot(x+1,y-1,1.7,'white');
    p+='<path d="M382 147v45h-49Z" fill="#0a1926"/><path d="M382 147l-49 45v-41Z" fill="#d8c494" stroke="#bca77e" stroke-width="2"/>';
    const turn=-tilt*2;
    return '<g transform="rotate('+turn+' 210 101)">'+p+'</g>';
  }
  function scene(){
    const left=tilt<0,right=tilt>0;
    let drawing=box(12,58,396,97,'#435b69','#577687',6)+print();
    for(const d of [-1,1]){
      const x=d<0?19:367,held=tilt===d,y=held?67:91;
      const c=held?mint:'#698696';
      drawing+=box(x,y,34,43,'#173542',c,6)+line(x+9,y+12,x+24,y+12,c,3)+line(x+9,y+21,x+24,y+21,c,3);
      if(held)drawing+=line(x+17,y-12,x+17,y-36,mint,4)+line(x+10,y-28,x+17,y-36,mint,4)+line(x+24,y-28,x+17,y-36,mint,4);
    }
    const caption=mount?(left?'왼쪽 여백이 펴졌다':right?'오른쪽 여백이 펴졌다':'말려 올라간 사진 가장자리'):
      left?'종이　먼저 14명 · 다음 12명':right?'금 간 노란 식판 · 파란 테이프':'창틀이 사진 한가운데 비친다';
    return svg(232,drawing+txt(210,220,caption,tilt?mint:paper,19),'채광창 아래 젖은 즉석 사진. '+caption);
  }
  return {
    title:mount?'사진 받침':'다락 채광창',size:3,
    path:mount?[0,2]:[2,start<0?1:0,start<0?1:0,2],
    feedback:mount?'민서 “사진이 자꾸 말려. 접힌 데는 그대로 두자.”':
      (start<0?'왼쪽을 받쳐 둔 덕에 선생님이 든 종이가 보인다.':'오른쪽을 받쳐 둔 덕에 접힌 모서리가 보인다.'),
    get goal(){return mount?'양옆의 흰 여백 중 한쪽을 받쳐서 사진 고정하기':
      seen===1?'종이 말고 어디서 찍은 건지도 찾자.':seen===2?'찍은 곳을 찾았다. 선생님이 든 종이도 보자.':
        '사진을 기울여 선생님의 종이와 오른쪽 아래 살피기';},
    get hint(){
      if(mount)return tilt?'옆면을 잡은 채 E로 고정하면 채광창까지 들고 갈 수 있어.':'A나 D로 흰 여백을 잡자. 어느 쪽이든 괜찮아.';
      if(mark()&&!(seen&mark()))return here()+'가 잘 보인다. E로 친구에게 보여 주자.';
      const next=seen===1?'오른쪽':seen===2?'왼쪽':'한쪽';
      return next+' 끝을 들어 창틀이 옆으로 비켜나면 E. 수평을 지나 한 번 더 기울일 수 있어.';
    },
    act(i){
      if(i<2){
        const d=i?1:-1;
        tilt=mount?d:Math.max(-1,Math.min(1,tilt+d));
        if(mount)this.feedback=(tilt<0?'왼쪽':'오른쪽')+' 흰 여백을 받쳤다. 손을 바꿔 잡아도 된다.';
        else if(!tilt)this.feedback='반듯하게 놓으니 창틀이 가운데로 돌아왔다.';
        else if(seen&mark())this.feedback='여긴 아까 확인했어. 반대쪽을 들어 올려 보자.';
        else this.feedback=tilt<0?'비친 빛이 오른쪽으로 밀려나자 종이의 숫자가 보인다.':'밝은 줄은 왼쪽으로 갔는데 파란 조각은 그대로다.';
        return;
      }
      if(!tilt){this.feedback=mount?'말린 채로는 틀에 걸려. 여백부터 받치자.':'창이 비쳐서 흐릿해. 사진을 한쪽으로 기울여 봐.';return;}
      if(mount){this.receipt={edge:tilt<0?'left':'right'};this.done=true;return;}
      if(seen&mark()){this.feedback='여긴 이미 봤어. 반대쪽 끝을 들어 보자.';return;}
      seen|=mark();
      this.feedback=tilt<0?'도윤 “둘로 나눠서 출발할 계획이었네. 다 탄 건지는 모르겠어.”':
        '민서 “테이프 붙인 노란 식판이야. 뒤에 칠판도 있어!”';
      this.done=seen===3;
    },
    view(){
      const action=mount?'틀에 고정':sharp()&&!(seen&mark())?'보여 주기':'살펴보기';
      const controls=grid(3,[btn(0,mount?'왼쪽 받치기':'왼쪽 들기',tilt<0?'fl-on':''),btn(2,action),btn(1,mount?'오른쪽 받치기':'오른쪽 들기',tilt>0?'fl-on':'')]);
      const record=mount?'사진 받침':(seen&1?'종이 ✓ ':'종이　')+(seen&2?'식판 ✓':'모서리');
      return scene()+note('A ← 　 E 　 → D',record)+controls;
    }
  };
}
