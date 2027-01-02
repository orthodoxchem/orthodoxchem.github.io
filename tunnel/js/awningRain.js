// 4-1B. 왼편 함석으로 내보내면 여전히 통이 울린다. 돌 홈에 물을 보내고 물받이 끝을 낮춰 낙차를 줄인다.
export function awningRain({svg,box,line,txt,dot,grid,btn},o){
  const pale='#e4f4ff',wet='#6dd4ff',gold='#ffc56a',mint='#8aedba',ink='#132d40';
  const start={dir:0,raised:false,tip:false,
    msg:o.pick?'겨울 “지도에 돌 홈이 그려져 있어. 빗물이 거기로 빠지나 봐.”':'리안 “쪽지 위로 새는 건 막았는데, 저 금속 덮개 좀 봐. 계속 울려!”'};
  const states=[start],q=()=>states.at(-1);
  const edge=p=>p.dir===1?'돌 홈':p.dir===-1?'양철통':'방송함';
  const quiet=p=>p.dir===1&&p.raised&&p.tip;
  const reply=p=>quiet(p)?'빗물이 돌을 타고 흐른다. 끝말이 들려!':p.dir===-1?'양철통이 울려서 사람 목소리가 묻힌다.':
    p.dir===1?'물이 높이서 떨어져 튀는 소리가 크다.':'빗물이 방송함 덮개를 두드린다.';
  function draw(p){
    const d=p.dir,x=210+142*d,y=!p.raised?96:p.tip?140:104;
    const out=!!d&&p.raised,quietNow=quiet(p),ground=d===-1?135:d===1?157:130;
    let g=box(3,4,414,206,'#0e2133','#304c61',10);
    for(let i=12;i<420;i+=24)if(i<179||i>267)g+=line(i,45+(i%7),i-7,59+(i%7),'#467b97',1.5);
    g+=box(145,8,128,18,'#416275','#7298a8',2);
    for(let i=153;i<270;i+=16)g+=line(i,8,i+5,23,'#65889b',2);
    g+=line(177,26,244,26,gold,4)+line(205,28,211,34,pale,3);
    g+=txt(85,35,'부스 지붕',pale,15);
    g+=box(28,130,75,41,'#54717e','#91b0c4',5)+box(25,129,81,8,'#758e9e',pale,2);
    for(const v of [145,156,166])g+=line(35,v,96,v,'#96b0ba',2);
    g+=txt(66,196,'양철통',d===-1?gold:pale,16);
    g+=box(155,127,110,49,'#244157','#95b7c9',6)+box(149,124,122,9,'#9d7054',gold,2);
    g+=dot(184,154,16,'#0e2330',pale)+dot(184,154,10,'#52717d');
    for(let i=0;i<4;i++)g+=line(213,144+i*6,252,144+i*6,'#7aafc6',2.5);
    g+=txt(211,196,'방송함',d===0?gold:pale,16);
    g+='<path d="M297 135H321L331 160H415V180H297Z" fill="#728b93" stroke="#94aeba" stroke-width="2"/>';
    g+=line(333,160,408,160,wet,4)+txt(354,196,'돌 홈',d===1?gold:pale,16);
    if(p.raised)g+=line(210,42,210,72,wet,6);
    else g+=box(148,97,55,12,'#836c40',gold,3)+box(217,97,55,12,'#836c40',gold,3);
    if(out){
      g+=line(210,80,x,y,'#c98d48',15)+line(210,75,x,y-5,wet,5)+line(x,y-5,x,ground,wet,4);
      for(const f of [.3,.6,.9])g+=dot(210+(x-210)*f,75+(y-80)*f,3,pale);
      g+=dot(x,y,7,ink,gold);
    }else if(p.raised)g+=line(150,78,198,78,gold,12)+line(222,78,269,78,gold,12);
    if(p.raised)g+=box(197,69,26,15,'#946637',gold,4)+dot(210,79,5,pale);
    if(!out)g+=line(210,p.raised?84:33,210,123,wet,5);
    if(!quietNow){
      for(const side of [-1,1]){
        g+=line(x+side*5,ground-4,x+side*14,ground-17,wet,3)+dot(x+side*21,ground-12,3,pale);
        g+=line(x+side*25,ground-13,x+side*34,ground-20,gold,3);
      }
    }else g+=line(x,158,407,158,wet,6);
    const status=!p.raised?'물받이 내려옴':quietNow?'또렷한 목소리':p.dir===1?'철썩 철썩':p.dir===-1?'텅 텅':'다다닥';
    g+=txt(333,37,status,quietNow?mint:gold,16);
    return svg(215,g,status+'. 지붕에서 '+edge(p)+' 쪽으로 빗물이 떨어진다.');
  }
  return {title:'방송함 빗소리',size:6,path:[3,0,1,5],cue:'',
    get goal(){return !q().raised?'겨울의 힘으로 물받이를 처마에 걸자.':quiet(q())?'이제 스피커를 들어 보자.':'금속을 피해서 빗물을 낮게 흘려 보내자.';},
    get hint(){const p=q();return !p.raised?'W로 물받이를 들어 올려.':p.dir!==1?'D로 오른쪽 돌 홈까지 기울여.':
      !p.tip?'S로 물받이 끝을 돌에 가깝게 내려 보자.':'E로 방송이 들리는지 확인하자.';},
    get feedback(){return q().msg;},
    act(i){
      this.cue='';
      if(i===4){if(states.length>1)states.pop();return;}
      const p={...q()},say=(text,cue='tick')=>{p.msg=text;states.push(p);this.cue=cue;};
      if(i===5){
        if(quiet(p)){this.receipt={tin:p.tin||false};this.done=true;return;}
        return say(reply(p)+' “분… 물… 찾아…”',p.dir===1?'splash':'knock');
      }
      if(!p.raised){
        if(i!==3)return say('겨울 “물받이가 떨어져 있어. 먼저 위로 띄울게.”');
        p.raised=true;return say('민서 “가운데 구멍으로 그대로 새잖아! 왼쪽은 양철통, 오른쪽은 돌 홈이야.”','whoosh');
      }
      if(i===0||i===2){
        p.dir=Math.max(-1,Math.min(1,p.dir+(i===0?1:-1)));p.tip=false;
        if(p.dir<0)p.tin=true;
        return say(reply(p),p.dir===1?'splash':'knock');
      }
      if(i===1){
        if(!p.dir)return say('도윤 “어느 쪽 끝을 내릴까? 물받이를 기울여 봐.”');
        if(p.dir<0)return say('왼쪽 끝은 양철통 테두리에 걸렸다. 통 울리는 소리는 그대로다.','knock');
        p.tip=true;return say('민서 “이제 물이 안 튀어. 누가 번호를 부르고 있어!”','pick');
      }
      p.tip=false;return say(reply(p),p.dir===1?'splash':'knock');
    },
    view(){
      const p=q(),arr=p.raised?[
        btn(2,'← 왼쪽 A'),btn(1,'S 끝 낮추기'),btn(0,'오른쪽 D →'),
        btn(4,'되돌리기'),btn(3,'W 끝 들기'),btn(5,'E 듣기',quiet(p)?'fl-on':'')]:
        [btn(4,'되돌리기'),btn(3,'W 띄우기'),btn(5,'E 듣기')];
      return draw(p)+grid(3,arr);
    }
  };
}
