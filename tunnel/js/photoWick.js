// 4-3B. 뒤집힌 인화지는 위쪽 집게에, 투명 보호판은 아래쪽 두 걸쇠에 걸려 있다.
// 물막에 공기가 들어갈 때까지 종이 쪽을 밀지 않는다. 흡수지가 젖은 쪽으로 카메라를 넣는다.
export function photoWick({svg,box,line,dot,txt,grid,btn}){
  const paper='#fff0cb',pale='#d5e6ec',wet='#58c7ff',gold='#ffc267',mint='#7ce6c0',ink='#112b3b';
  const first='도윤 “이번엔 종이 안 당길게. 투명판만 내려 보자. …어? 사진도 따라오잖아.”';
  const stages=['사진 양옆의 홈 하나에 흡수지 끝을 대자.','파랗게 젖은 끝을 종이 바깥으로 빼자.','마른 쪽 손잡이로 투명판만 열자.'];
  const prev=[{x:0,fold:false,stage:0,msg:first}];
  const q=()=>prev.at(-1),where=p=>p.x<0?'왼쪽':p.x>0?'오른쪽':'가운데';
  function draw(p){
    const h=p.stage,x=210+127*p.x,air=h===2,left=p.x<0;
    let g=box(8,8,404,193,'#102839','#37576a',10);
    g+=txt(210,30,'수거대 옆면 · 글씨는 아래로',pale,16);
    g+=box(39,42,342,15,'#475969','#667e88',3)+box(111,62,198,10,paper,paper,1);
    for(const i of [-1,1]){
      const u=210+i*91;
      g+=box(u-6,45,12,29,'#b56249','#ffa077',3)+dot(u,51,3,paper);
      g+=box(210+i*127-14,49,28,18,ink,i===p.x?gold:pale,3);
      g+=line(210+i*127-21,68,210+i*127-14,73,pale)+line(210+i*127+21,68,210+i*127+14,73,pale);
    }
    const edge=air?(left?233:187):(left?98:322);
    const x0=air&&left?edge:98,x1=air&&!left?edge:322;
    g+='<path d="M'+x0+' 75H'+x1+'Q'+(x1+9)+' 82 '+x1+' 90H'+x0+'Q'+(x0-9)+' 82 '+x0+' 75Z" fill="'+wet+'" fill-opacity=".7"/>';
    for(let i=x0+16;i<x1-8;i+=29)g+=dot(i,81,2.6,'#c9f7fd');
    if(air){
      g+=txt(left?164:256,87,'공기',mint,14);
      for(const n of [47,112])g+=dot(x-p.x*n,82,3,'none',mint);
    }
    const low=air?24:0;
    g+='<path d="M62 '+(92+(left?low:0))+'L358 '+(92+(!left?low:0))+'v9L62 '+(101+(left?low:0))+'Z" fill="#6899ae" stroke="#b5e6f5" stroke-width="2"/>';
    for(let i of [-1,1]){
      const u=210+i*127,v=101+(air&&i===p.x?21:0);
      g+=line(u-9,v,u-9,v+8,gold,3)+line(u+9,v,u+9,v+8,gold,3)+line(u-9,v+8,u+9,v+8,gold,3);
    }
    if(!air){
      const y=h?81:132,tip=h?x-p.x*23:x;
      const side=h?x+p.x*40:x;
      const path=h?`M${tip} ${y}l${p.x*25} -3H${side+10}V186h-20V92H${x}Z`:
        p.fold?`M${x} 120l12 20v46h-24v-46Z`:`M${x-24} ${y}h48v54h-48Z`;
      g+='<path d="'+path+'" fill="'+paper+'" stroke="'+gold+'" stroke-width="2"/>';
      if(h){
        g+=line(tip,82,side,84,wet,7)+line(side,84,side,142,wet,12);
        for(const d of [90,110,130])g+=line(side-4,d,side+4,d-5,'#c9f7fd',2);
      }
      const lx=p.x===0?81:210;
      g+=txt(lx,148,h?'흡수지에':p.fold?'접은 끝':'흡수지',gold,16);
      g+=txt(lx,171,h?'물이 번졌다':p.fold?'홈에 맞는다':'넓은 끝',h?wet:pale,15);
      if(p.x!==0)g+=txt(210,126,'투명판',pale,14);
      if(!h&&p.x!==0)g+=txt(210+127*(-p.x),149,'배수 홈',pale,15);
    }else{
      const u=left?72:348;
      g+=box(u-31,153,62,25,'#36778d',mint,5)+dot(u-20,179,8,ink,pale)+dot(u+20,179,8,ink,pale);
      g+=box(u-15,142,30,13,pale,mint,3)+dot(u,151,9,ink,mint)+dot(u,151,4,wet);
      g+=txt(210,154,where(p)+'에 틈이 생겼다',mint,17)+txt(210,180,'종이는 집게에 그대로',pale,15);
    }
    const status=air?'공기가 들어왔다':h?'흡수지가 파랗게 젖었다':p.fold?'끝을 접었다':'끝이 넓다';
    return svg(210,g,'위에 집게로 고정한 인화지, 아래에 투명판. 사이에 물이 고였다. '+where(p)+' · '+status);
  }
  return {title:'사진 밑 물막',size:6,path:[2,3,1,2,5],
    get goal(){return stages[q().stage];},
    get feedback(){return q().msg;},
    get hint(){
      const p=q();
      if(p.stage===2)return '종이와 투명판이 떨어졌어. E로 그쪽 걸쇠를 풀자.';
      if(p.stage)return where(p)+' 홈에 끼운 쪽이야. '+(p.x<0?'A로 왼쪽':'D로 오른쪽')+'으로 빼면 물이 묻어 나와.';
      if(!p.x)return 'A나 D로 옆 홈을 골라. 가운데에는 사진이 있어.';
      return p.fold?'S로 접은 끝을 홈에 대 봐. 물이 흡수지 안으로 번질 거야.':'W로 끝을 가늘게 접어야 홈에 들어가.';
    },
    act(i){
      if(i===4){if(prev.length>1)prev.pop();return;}
      const p={...q()},say=t=>{p.msg=t;prev.push(p);};
      if(p.stage===2){
        if(i!==5)return say('도윤 “공기가 들어간 쪽을 열어. 종이는 내가 위에 잡아 둘게.”');
        this.receipt={side:p.x<0?'left':'right'};
        this.done=true;return;
      }
      const move=i===0?1:i===2?-1:0;
      if(p.stage===1){
        if(!move)return say('리안 “젖은 자리가 넓어졌어. 흡수지만 바깥으로 빼!”');
        if(move!==p.x)return say('도윤 “그쪽은 사진이야!” 도윤이 손을 받쳤다. 젖은 끝을 바깥으로 빼자.');
        p.stage=2;return say('겨울 “물이 줄어드니까 판이 살짝 처졌어. 글씨는 위에 그대로야!”');
      }
      if(move){
        p.x=Math.max(-1,Math.min(1,p.x+move));
        return say(!p.x?'겨울 “가운데는 종이랑 바로 닿아. 양쪽에 좁은 홈이 있어.”':
          where(p)+' 홈에 물방울이 맺혔다. '+(p.fold?'이제 접은 끝을 대 보자.':'흡수지가 홈보다 넓다.'));
      }
      if(i===3){
        p.fold=!p.fold;
        return say(p.fold?'민서 “모서리를 접으면 물에만 닿을 거야.”':'겨울 “펼치니까 너무 넓다. 다시 접어 볼까?”');
      }
      if(i===5)return say('투명판을 당기자 젖은 사진이 따라왔다. 도윤 “놔! 먼저 저 사이에 고인 물부터 빼자.”');
      if(!p.x)return say('도윤 “거긴 글씨야!” 리안이 빗물을 막는 사이 겨울이 손을 거뒀다.');
      if(!p.fold)return say('넓은 끝이 턱에 걸렸다. 민서 “모서리를 접으면 어떨까?”');
      p.stage=1;return say('리안 “위에서 새는 건 막았어. 종이 틈에 있던 물이 흡수지를 타고 내려오네!”');
    },
    view(){
      const p=q(),at=p.stage;
      const keys=at===2?grid(2,[btn(4,'되돌리기'),btn(5,where(p)+' 열기 E','fl-on')]):
        grid(3,[btn(2,'← 왼쪽 A'),at?btn(4,'되돌리기'):btn(3,p.fold?'W 다시 펴기':'W 끝 접기'),btn(0,'오른쪽 D →'),
          ...(at?[]:[btn(4,'되돌리기'),btn(1,'S 홈에 대기'),btn(5,'E 판 열기')])]);
      return draw(p)+keys;
    }
  };
}
