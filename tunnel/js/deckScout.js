// 하선 관측로. 로봇은 물에 들어가지 않고 난간의 낮은 틈이나 높은 틈으로 입구를 살핀다.
// 두 번째 입구가 보일 때 물이 계단을 덮는다. 표시를 고쳐도 수위와 촬영 기록은 그대로다.
export function deckScout({svg,line,txt,box,dot,grid,btn},lens=''){
  const high=lens==='highLens',height=high?8:4,slots=[4,8,0,8,4],xs=[43,126,210,294,377];
  const names=['왼쪽','오른쪽'],seen=[false,false],sign=['',''],past=[];
  let pos=2;
  const side=()=>pos===2?-1:Number(pos>2),aligned=()=>slots[pos]===height;
  const complete=()=>!!(sign[0]&&sign[1]),flood=()=>seen.every(Boolean);
  const target=k=>k?high?3:4:high?1:0;
  function guide(k){
    const delta=target(k)-pos;
    return names[k]+' '+height+' cm 창까지 '+(delta>0?'D →':'A ←')+' '+Math.abs(delta)+'칸';
  }
  const call=k=>k?(high?'민서 “북쪽 연결동! 아까 표에 적힌 곳이야. 불이 켜져 있어.”':'민서 “발자국이 비탈 위까지 이어져. 위쪽에 불도 켜져 있어.”'):
    (high?'도윤 “승강장으로 내려가는 계단이네. 밑에서 물이 올라와!”':'도윤 “젖은 신발 자국이 계단 끝에서 끊겼어. 아래를 봐!”');
  const result=()=>sign[0]==='통행'?'리안 “잠긴 계단에 통행등이 켜졌어! 왼쪽 창에서 S로 막아 줘.”':
    sign[1]==='차단'?'민서 “밝은 비탈길까지 막혔어. 오른쪽 창에서 W로 열어 줘.”':'';
  function goal(){
    const k=side();
    if(k<0&&complete())return 'E로 두 입구에 보낼 신호를 확인하자.';
    if(k>=0&&aligned()&&!seen[k])return names[k]+' 창이 렌즈와 맞았다. E로 안을 비추자.';
    if(k>=0&&aligned()&&!sign[k])return '지금 본 입구에 W 통행 또는 S 차단 표시를 달자.';
    if(complete())return '표시를 살피고 중앙 송신기로 돌아가자.';
    if(flood())return names[Number(!!sign[0])]+' '+height+' cm 창에서 W 통행 또는 S 차단을 고르자.';
    return 'A·D로 양쪽 '+height+' cm 창을 찾아 E로 살피자.';
  }
  function hint(){
    if(!flood()){
      const k=side()>=0&&!seen[side()]?side():Number(seen[0]);
      return aligned()&&!seen[k]&&side()===k?'E를 누르면 입구 안쪽을 볼 수 있어. 한쪽만 보고 결정하긴 일러.':guide(k)+'. 렌즈를 바꿀 필요는 없어.';
    }
    if(!sign[0]||sign[0]==='통행')return '왼쪽 계단 아래가 잠겼어. 왼쪽 '+height+' cm 창에서 S로 차단해.';
    if(sign[1]!=='통행')return '오른쪽 비탈은 아직 물보다 높아. 오른쪽 '+height+' cm 창에서 W를 눌러.';
    return pos===2?'E로 두 신호를 보내자.':(pos<2?'D':'A')+'로 중앙 송신기에 돌아가서 E를 눌러.';
  }
  const sky='#a9dfff',ice='#ebf7fc',yellow='#ffda82',mint='#75f6d4',red='#ff926e',ink='#102331';
  const path=(d,fill)=>'<path d="'+d+'" fill="'+fill+'"/>';
  function doorway(k,level){
    const x=k?220:6,mark=sign[k],selected=k===side()&&aligned();
    let p=box(0,2,194,169,'#132d40',selected?yellow:'#415a6d',10);
    p+=txt(97,24,names[k]+' 입구'+(mark?'  ·  '+mark:''),mark==='차단'?red:mark?mint:selected?yellow:ice,18);
    p+=box(7,32,180,132,'#0c1927','#536d7b',4);
    if(!seen[k]){
      for(let i=0;i<9;i++)p+=line(11,39+i*15,183,39+i*15,'#203e54',7);
      p+=box(25,77,144,38,ink,'#426379')+txt(97,102,selected?'E로 비추기':'빗물 너머',selected?yellow:sky,18);
    }else{
      if(k){
        p+=box(127,39,52,44,'#ffdf99',yellow)+line(153,39,153,79,'#816552',4);
        p+=path('M13 111L170 71H184V165H13Z','#304855')+line(13,111,175,71,ice,4);
        p+=line(22,88,173,50,'#a4c2ce')+line(28,87,28,106,ice)+line(101,69,101,88,ice);
        p+=path('M128 69L30 105L152 75Z','#eec67c');
      }else{
        p+=path('M11 83H41V99H74V115H107V131H140V147H184V165H11Z','#334d5f');
        for(let j=0;j<5;j++)p+=line(11+33*j,83+j*16,41+33*j,83+j*16,ice,3);
        p+=line(20,60,165,130,'#91b2c4')+line(29,65,29,82,sky)+line(93,96,93,114,sky);
      }
      if(high){
        p+=box(14,38,k?118:102,32,k?'#16594e':'#364c65',ice,3)+txt(k?73:65,60,k?'북쪽 연결동':'승강장',ice,18);
      }else{
        for(let j=0;j<5;j++){
          const fx=24+j*31,fy=k?103-j*8:76+j*16;
          p+=line(fx,fy,fx+8,fy-3,sky,6)+dot(fx-6,fy+1,2.8,sky);
        }
      }
    }
    p+=path('M8 '+level+'h178V165H8Z','#175773');
    for(let i=0;i<6;i++){
      const wx=10+i*29;
      p+=line(wx,level,wx+19,level+(i%2?2:-2),'#75d6ed',3);
      if(level<148)p+=line(wx+7,level+11,wx+24,level+10,'#4898b5',2);
    }
    if(mark==='차단'){
      p+=line(20,95,20,116,red,4)+line(174,95,174,116,red,4)+box(13,90,168,14,'#fde4bb',red,2);
      for(let j=0;j<8;j++)p+=line(17+j*21,101,25+j*21,93,'#c3472f',6);
    }else if(mark==='통행'){
      p+=box(74,76,46,39,'#0d413d',mint)+path('M97 80L113 96H103V110H91V96H81Z',mint);
    }
    return '<g transform="translate('+x+' 0)">'+p+'</g>';
  }
  function board(){
    const level=flood()?119:seen.some(Boolean)?154:161;
    let p=doorway(0,level)+doorway(1,level);
    p+=box(5,176,410,82,'#1b3546','#415c6b',8)+line(10,253,410,253,'#879caa',3);
    const h=cm=>253-cm*6;
    for(let i=0;i<xs.length;i++){
      const x=xs[i],cm=slots[i],active=i===pos;
      if(!cm){
        p+=txt(x,196,'송신기',active?yellow:ice,17)+line(x,205,x,241,sky,4)+dot(x,213,9,ink,sky)+dot(x,213,4,complete()?mint:'#44809c');
      }else{
        const color=active?(aligned()?yellow:red):cm===height?sky:'#94aaba';
        p+=txt(x,196,cm+' cm',color,17);
        p+=box(x-32,h(cm),64,13,ink,color,4);
        if(seen[Number(i>2)]&&cm===height)p+=line(x-25,h(cm)+6,x+25,h(cm)+6,mint,3);
      }
    }
    const x=xs[pos],y=h(height),color=pos===2?sky:aligned()?mint:red;
    p+=line(x,y+6,x,242,yellow,6)+box(x-13,y,26,12,yellow,ink,4)+dot(x,y+6,5,ink,color);
    p+=box(x-23,239,46,10,yellow,ink,3)+dot(x-15,248,6,ink,ice)+dot(x+15,248,6,ink,ice);
    p+=txt(9,279,'렌즈 '+height+' cm',yellow,18,'start')+txt(410,279,flood()?'계단 침수':seen.some(Boolean)?'수위 상승':'부두 관측로',flood()?red:sky,18,'end');
    const desc=names.map((name,k)=>name+' '+(seen[k]?(k?'불이 켜진 오르막':'내려가는 계단'):'미확인')+' '+(sign[k]||'표시 없음')).join(', ');
    return svg(286,p,(pos===2?'중앙 송신기':names[side()]+' '+slots[pos]+' cm 창')+'. 렌즈 '+height+' cm. '+desc+(flood()?'. 계단 침수':''));
  }
  return {
    title:'하선 안내 로봇',size:6,done:false,path:high?[2,5,1,0,0,5,3,2,5]:[2,2,5,1,0,0,0,0,5,3,2,2,5],
    get goal(){return goal();},get hint(){return hint();},
    feedback:high?'도윤 “방송실 지도를 찍은 높이 그대로야. 높은 창을 찾아 봐.”':lens==='lowLens'?'도윤 “샛문을 찍던 높이야. 낮은 창으로 보자.”':'도윤 “예비 렌즈는 낮은 창에 맞아.”',
    act(i){
      const say=text=>{this.feedback=text;};
      if(i===4){
        const last=past.pop();
        if(!last)return say('아직 되돌릴 표시가 없어.');
        sign[last.k]=last.mark;
        return say(names[last.k]+' 표시를 '+(last.mark?last.mark+'으로 되돌렸다.':'지웠다.'));
      }
      if(i===0||i===2){
        const next=pos+(i===0?1:-1);
        if(next<0||next>=xs.length)return say('관측로 끝이다. '+(aligned()?'이 창에서 입구를 살필 수 있다.':guide(side())+'.'));
        pos=next;
      }
      const k=side();
      if(k<0){
        if(!complete()){
          const need=Number(!!sign[0]);
          return say('중앙 송신기다. '+guide(need)+'. '+(seen[need]?'표시를 달자.':'입구를 살피자.'));
        }
        if(i!==5)return say('민서 “양쪽 다 보여. E로 신호를 보내 줘.”');
        const warning=result();
        if(warning)return say(warning);
        this.done=true;return say('승강장 앞은 차단하고 북쪽 연결동에 통행등을 켰다.');
      }
      if(!aligned())return say('난간에 가렸다. '+guide(k)+'.');
      if(i===0||i===2)return say(names[k]+' 창이 맞았다. '+(seen[k]?'W 통행 · S 차단으로 바꿀 수 있다.':'E로 비추자.'));
      if(i===5){
        const fresh=!seen[k];
        seen[k]=true;
        if(!fresh&&flood())return say(k?'불이 켜진 비탈길은 아직 말라 있다.':'아래 두 칸이 벌써 물에 잠겼다.');
        if(flood())return say(k&&high?'민서 “표에 있던 북쪽 연결동이야! 저쪽 계단은 벌써 잠겼어.”':'리안 “아까보다 물이 높아졌어! 계단이 잠겼어. 표시를 다시 봐!”');
        return say(call(k));
      }
      if(!seen[k])return say('여기서 E로 먼저 살펴야 표시를 달 수 있어.');
      const mark=i===1?'차단':'통행';
      if(mark!==sign[k]){
        past.push({k,mark:sign[k]});if(past.length>32)past.shift();
        sign[k]=mark;
      }
      return say(names[k]+' '+mark+'. '+(complete()?'중앙 송신기로 돌아가자.':guide(1-k)+'.'));
    },
    view(){
      const action=aligned()&&!seen[side()]||complete()&&pos===2;
      return board()+grid(3,[btn(2,'A 왼쪽'),btn(5,pos===2?'E 송신':'E 비추기',action?'fl-on':''),btn(0,'D 오른쪽'),
        btn(1,'S 차단','fl-warn'),btn(4,'표시 취소'),btn(3,'W 통행','fl-on')]);
    }
  };
}
