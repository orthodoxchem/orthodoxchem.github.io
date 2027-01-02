// 6-6 화물대 입구. 도르래·줄의 질량과 마찰은 무시한다.
// 한 번에 감는 줄 40 cm. 빗장을 받치는 각 줄의 길이는 빗장과 같은 만큼 짧아진다.
export function freightLatch({svg,line,txt,box,dot,note,grid,btn}){
  const load=120,limit=80,stroke=40,travel=40;
  const gold='#ffc059',mint='#80edcf',light='#edf7f9',dim='#9ebac7',steel='#446476',ink='#0c1d2a',rust='#e98667';
  let legs=1,drawn=0,slip=false;
  const history=[];
  const pull=()=>load/legs,height=()=>drawn/legs;
  const state=()=>legs===1?'빗장에 직접 연결':'움직도르래 아래로 연결';
  function wheel(x,y,angle){
    let d=dot(x,y,14,steel,light);
    for(let i=0;i<3;i++){
      const a=angle+i*2*Math.PI/3;
      d+=line(x,y,x+10*Math.cos(a),y+10*Math.sin(a),ink,4);
    }
    return d+dot(x,y,3,light);
  }
  function draw(){
    const movable=legs===2,need=pull(),raised=height(),free=raised===travel;
    const y=158-1.5*raised,u=movable?108:94,end=74+1.5*drawn;
    const tint=free?mint:gold,ok=need<=limit,force=ok?mint:slip?rust:gold;
    const rope=(x,y,u,v)=>line(x,y,u,v,gold,4);
    const bend=path=>'<path d="'+path+'" fill="none" stroke="'+gold+'" stroke-width="4"/>';
    // 위 도르래는 손줄이 아래를 향하도록 방향을 바꾼다.
    let d=box(5,5,191,242,'#132f41',steel,10)+box(16,12,166,11,steel,dim,2)+
      line(u,19,u,43,dim,7)+wheel(u,44,drawn*1.5/14)+
      bend('M'+(u-14)+' 44a14 14 0 0 1 28 0')+
      rope(u+14,44,u+14,end)+box(u+2,end-3,24,8,gold,ink,3);
    // 빗장 아래 끝이 초록 선을 지나야 걸쇠 홈에서 빠진다.
    d+=box(19,148,39,58,steel,ink,3)+box(103+(free?35:0),148,34,58,steel,ink,3)+
      box(40,145,63,51,'#344e61',dim,2)+
      line(20,144,109,144,mint,2,'stroke-dasharray="4 5"')+
      txt(19,136,'열림',mint,14,'start')+
      box(68,y+5,24,41,tint,ink,3)+box(59,y,42,10,steel,light,3)+
      line(67,y+46,93,y+46,light,3);
    if(movable){
      d+=dot(66,20,5,gold)+rope(66,22,66,y-14)+rope(94,44,94,y-14)+
        wheel(80,y-14,-raised*1.5/14)+bend('M66 '+(y-14)+'a14 14 0 0 0 28 0');
    }else{
      d+=rope(80,44,80,y-2)+dot(80,y,5,gold,ink);
    }
    // 눈금 간격은 20 cm. 자유단의 이동 거리가 빗장의 두 배인 것을 두 눈금자로 보여 준다.
    for(let i=0;i<=4;i++){
      d+=line(168,74+30*i,178,74+30*i,dim,2);
      if(i<=2)d+=line(33,204-30*i,45,204-30*i,dim,2);
    }
    d+=line(40,204,40,204-raised*1.5,mint,5)+dot(40,204-raised*1.5,4,mint)+
      line(174,74,174,end,gold,5)+dot(174,end,4,gold)+
      txt(40,232,'빗장',mint,16)+txt(155,232,'손줄',gold,16);
    // 하중과 손잡이가 견딜 수 있는 힘. 색이 없어도 두 숫자와 가닥 수가 남는다.
    d+=txt(213,26,'빗장 무게',dim,16,'start')+txt(406,26,load+' N',light,19,'end')+
      txt(213,54,'받치는 줄',dim,16,'start')+txt(406,54,legs+'가닥',light,18,'end')+
      line(213,66,406,66,steel,1)+txt(213,90,'필요한 힘',light,16,'start')+txt(406,90,need+' N',force,21,'end')+
      box(214,103,189,12,ink,steel,4)+box(214,103,189*need/load,12,force,'none',4)+
      line(340,97,340,121,light,3)+txt(340,139,'손잡이 한계 '+limit+' N',light,15)+
      txt(213,166,'당긴 줄',gold,17,'start')+txt(406,166,drawn+' cm',gold,18,'end')+
      txt(213,194,'올라간 빗장',mint,17,'start')+txt(406,194,raised+' cm',mint,18,'end')+
      box(211,207,195,34,ink,force,7)+txt(308,229,free?'걸쇠 풀림':slip?'손잡이 헛돎':ok?'당길 수 있다':'힘이 부족하다',force,17);
    const label=state()+'. 빗장 '+load+' N, 받치는 줄 '+legs+'가닥. 필요한 힘 '+need+' N, 손잡이 한계 '+limit+
      ' N. 당긴 줄 '+drawn+' cm, 빗장 높이 '+raised+' cm.'+(slip?' 손잡이가 헛돌았다.':'');
    return note(state(),'빗장 '+raised+' / '+travel+' cm')+svg(252,d,label)+
      grid(2,[btn(0,(movable?'직접 걸기':'도르래 걸기')+' · A',!movable?'fl-on':''),
        btn(1,'40 cm 당기기 · E',ok?'fl-on':'')])+
      grid(1,[btn(2,'한 동작 되돌리기')]);
  }
  return {
    title:'화물대 도르래',size:3,path:[0,1,1],
    get goal(){return drawn?'고정쇠가 빗장을 받쳤다. 초록 선까지 '+(travel-height())+' cm 남았다.':
      '빗장을 40 cm 들어 올리자. 손잡이에 힘이 너무 많이 걸리면 헛돈다.';},
    get hint(){return legs===1?'고정도르래만 쓰면 당기는 방향만 바뀐다. 아래에 움직도르래를 걸면 두 가닥이 빗장 무게를 절반씩 받는다.':
      drawn?'두 가닥이 20 cm씩 짧아졌다. 줄을 한 번 더 40 cm 당겨 보자.':
      '한 가닥에 60 N이면 된다. 줄을 40 cm 감으면 두 가닥이 20 cm씩 짧아져 빗장이 20 cm 올라간다.';},
    feedback:'도윤 “내가 당겨 볼게. 겨울아, 손잡이에 걸리는 힘 좀 봐 줘.”',
    view:draw,
    act(i){
      if(i===2){
        if(!history.length){this.feedback='아직 되돌릴 동작이 없다.';return false;}
        ({legs,drawn,slip}=history.pop());
        this.feedback='직전 상태로 돌아왔다. '+state()+'.';return;
      }
      const old={legs,drawn,slip};
      if(i===0){
        if(drawn){this.feedback='고정쇠에 빗장이 걸려 있다. 줄을 바꾸려면 먼저 당긴 동작을 되돌리자.';return false;}
        legs=3-legs;slip=false;
        this.feedback=legs===2?'겨울 “이제 두 가닥이 같이 받쳐. 손잡이에 걸리는 힘이 반으로 줄었어.”':
          '도윤 “위 도르래만 남으니까 당길 방향만 바뀌네.”';
      }else if(pull()>limit){
        slip=true;this.feedback='드르륵. 손잡이만 헛돌았다. 도윤 “줄은 그대로야. 빗장에 달린 도르래에 걸어 볼래?”';
        return false;
      }else{
        drawn+=stroke;
        this.done=height()>=travel;
        this.feedback=this.done?'철컥. 입구 빗장이 빠졌다.':'도윤 “줄을 40 cm나 당겼는데 빗장은 절반만 올라갔어. 한 번 더?”';
      }
      history.push(old);
    }
  };
}
