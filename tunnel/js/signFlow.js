// 9-2 역 광장. 위의 갈림홈은 가운데 축을 중심으로 움직인다.
// 갈림목 입구 하나에 얼음을 대면 다른 쪽으로 두 줄 분량의 물이 흐른다.
// 그 무게로 아랫받이가 내려왔을 때 고리를 당겨 걸면 반대쪽 입구가 물보다 높아진다.
const ink='#0a1d2d', steel='#45677d', edge='#7691a2', pale='#eff9ff', teal='#8af1cf',
  gold='#ffd56c', blue='#63d4ff', frost='#d0f9ff', warning='#ffaf88';
const side=x=>x<0?'왼쪽':x>0?'오른쪽':'가운데';
const at=x=>210+102*x;
const path=(d,stroke,w=2,fill='none')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+
  '" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
const full=q=>q.lock||-q.ice;
const loaded=q=>!!q.tray&&full(q)===q.tray;
const here=q=>!q.up&&q.x===q.tray;
const time=q=>q.left===1?'다음 한 걸음에 녹음':'녹기까지 '+q.left+'걸음';
const flow=q=>q.lock?side(q.lock)+' 배수구로만 흐른다. 얼음은 다 녹았다.':
  !q.ice?q.tray?side(q.tray)+' 물만 받았다. 한 줄로는 고리가 닿지 않는다.':'물이 양쪽으로 갈라져 유리를 덮는다.':
  loaded(q)?side(q.tray)+' 물받이가 내려왔다. 고리가 닿는다.':
    '물이 전부 '+side(full(q))+'으로 쏠렸다. 그 아래가 비었다.';
function hint(q){
  if(q.lock)return '판 왼쪽 가장자리를 살펴봐. 앞 편광막이 들떠 있어. 휴대용 편광 필름이 필요해.';
  if(q.ice){
    if(loaded(q)&&here(q))return '걸음은 여기서 멈춰. 내려온 물받이의 고리를 지금 걸어 줘.';
    const moves=Number(q.up)+Math.abs(q.x-q.tray)+Math.abs(q.tray-full(q));
    if(moves>=q.left)return '녹아도 괜찮아. 아래에서 물받이를 한쪽 끝에 놓고, 위에서 반대쪽 입구를 얼려 봐.';
    if(q.up)return '아래로 내려와. 얼음이 녹기 전에 '+side(full(q))+'에서 물을 전부 받아야 해.';
    if(!here(q))return '아래 길을 따라 '+side(q.tray)+'의 노란 물받이까지 가.';
    return '물줄기가 몰린 '+side(full(q))+'으로 물받이를 밀어.';
  }
  if(!q.tray)return q.up?'양쪽 끝 중 한 곳에서 입구를 얼려 봐. 물이 어디로 몰릴까?':
    here(q)?'아래에서 좌우로 한 걸음 움직이면 물받이를 같이 밀 수 있어.':'가운데 물받이 쪽으로 가. 거기서 한 걸음 더 가면 물받이도 움직여.';
  if(!q.up)return '위로 올라가서 물받이 반대편 갈림목을 얼려 봐. 두 줄을 다 받아야 무거워져.';
  return q.x===-q.tray?'바로 여기야. 리안에게 물길을 얼려 달라고 부탁해.':
    '물받이가 있는 '+side(q.tray)+'으로 물을 모으려면 '+side(-q.tray)+' 입구를 막아야 해.';
}
function board({svg,line,box,txt,dot},q){
  const to=full(q),down=loaded(q),low=down?128:110,c=at(q.tray);
  const y=i=>q.lock?58+i*q.lock*25:73+(down?i*to*9:0);
  let g=box(1,1,418,244,ink,'#395b70',12);
  const label=q.lock?'얼음이 녹은 뒤':q.up?'위 · 갈림목':'아래 · 물받이';
  g+=txt(14,24,label,gold,17,'start')+
    txt(405,24,q.lock?side(to)+'으로 배수':q.ice?time(q):'물길 두 갈래',q.left===1?warning:frost,16,'end');
  // 행선판과 바닥 배수구. 덮였던 왼쪽은 원래 빛이 나며 필름이 없어서 글자를 볼 수 없다.
  g+=box(71,152,278,53,'#243947',edge,5)+box(78,159,262,39,'#10283c','#0a1929',2);
  g+=box(80,161,146,35,q.lock?'#e7fcff':'#bedbe2',pale,2);
  g+=path('M205 161L226 182V161Z',edge,1,'#4e7583')+txt(285,187,'병원행',gold,23);
  for(const i of [-1,1]){
    const drain=210+172*i;
    g+=box(drain-26,192,52,16,'#112331',edge,3);
    for(let n=-2;n<3;n++)g+=line(drain+8*n-2,195,drain+8*n+2,205,edge,3);
    g+=txt(drain,230,'배수구',q.tray===i?teal:edge,15);
  }
  // 갈림목과 고정축. 비탈의 높이차와 화살표가 일치해야 한다.
  g+=line(210,30,210,55,blue,9)+line(207,30,207,55,frost,2);
  g+=path('M195 74L210 51L225 74Z',steel,2,'#365061');
  for(const i of [-1,1]){
    const x=at(i),open=!to||to===i,end=y(i);
    const w=to?9:5;
    g+=line(210,58,x,end,steel,16)+line(210,53,x,end-5,ink,9);
    g+=line(x-18*i,end+2,x-18*i,138,'#97aabc',2,'stroke-dasharray="4 5"');
    if(open){
      g+=line(210,53,x,end-5,blue,w)+line(x,end-5,x,q.tray===i?low-3:156,blue,w);
      const a=210+i*59,b=53+(end-58)*.58;
      g+=path('M'+(a-6*i)+' '+(b-6)+'L'+(a+5*i)+' '+b+'L'+(a-6*i)+' '+(b+5),pale,3);
      if(q.tray!==i)for(let k=-2;k<=2;k++){
        const f=x+13*k;
        g+=path('M'+x+' 150Q'+f+' 158 '+f+' 169V203',k%2?'#2997c3':blue,to?9:6);
      }
    }else if(q.ice){
      const a=210+31*i;
      g+=path('M'+(a-14)+' 61l5 -17 14 -6 12 8 -3 15 -16 6Z',pale,2,'#8ee3fa');
      g+=path('M'+a+' 39l-5 12 8 4 -5 11',q.left<=2?ink:'#4cbad8',q.left===1?3:1);
    }
  }
  g+=dot(210,60,7,steel,pale)+dot(210,60,2,gold);
  // 3칸 가로 레일. 양끝에서만 바깥 배수구 쪽으로 입술이 내려간다.
  g+=line(73,138,347,138,steel,5);
  for(let i=-1;i<=1;i++)g+=dot(at(i),138,4,edge);
  const tray=q.tray;
  if(tray){
    const drain=210+172*tray;
    g+=line(c-26*tray,low-13,c-26*tray,low+2,gold,6);
    g+=line(c-26*tray,low+2,drain,low+16,gold,7);
    if(!to||to===tray){
      g+=line(c,low,drain,low+10,blue,to?9:5)+line(drain,low+10,drain,190,blue,to?9:5);
      g+=path('M'+(drain-6)+' 176l6 8 6 -8',pale,3);
    }
    const hook=c-18*tray;
    g+=line(hook,low+2,hook,low+8,gold,3)+dot(hook,low+10,6,ink,gold);
    g+=dot(hook,138,3,q.lock?teal:pale);
  }else g+=path('M174 96V112H246V96',gold,6);
  // 노란 네 모서리는 지금 손이 닿는 한 곳만 가리킨다.
  if(!q.lock){
    const a=at(q.x),b=q.up?(q.x?y(q.x)-5:53):114;
    for(const i of [-1,1])for(const j of [-1,1]){
      const x=a+28*i,v=b+20*j;
      g+=path('M'+(x-8*i)+' '+v+'H'+x+'V'+(v-8*j),gold,3.5);
    }
  }
  const state=q.lock?'왼쪽 화면 · 불빛만 남았다':q.up? side(q.x)+(q.x?' 입구':' 축'):
    here(q)?down?'고리가 닿는다':tray?'고리가 뜬다':'물받이를 밀 수 있다':side(q.x)+' 발판';
  g+=txt(210,231,state,q.lock||down?teal:gold,17);
  return svg(246,g,label+'. '+state+'. '+flow(q)+(q.ice?' '+time(q):''));
}
export function signFlow(ui,options={}){
  const {grid,btn}=ui,states=[{x:0,up:false,tray:0,ice:0,left:0,lock:0}];
  const read=()=>states.at(-1);
  const first=options.pick==='time'||options.pick===1?'리안 “방송 듣는 새 녹았어. 다음엔 얼음이 없어도 버텨야 해.”':
    '도윤 “판이 켜진 건지라도 보자. 아래 물받이는 밀 수 있겠어.”';
  return {
    title:'역 광장 물받이',size:6,path:[2,3,0,0,5,1,2,2,5,5],feedback:first,
    get goal(){
      const q=read();
      return q.lock?'기울어진 홈 아래 전광판 살피기':loaded(q)?'얼음이 녹기 전에 아래 고리 걸기':
        q.ice?'쏠린 물을 아래 물받이로 받기':q.up?'한쪽 갈림목을 얼려 물 모으기':
        q.tray?'한쪽으로 두 줄을 모아 고리 내리기':'아래 물받이를 한쪽 물줄기 밑으로 밀기';
    },
    get hint(){return hint(read());},
    act(i){
      const p=read();
      if(this.done||!Number.isInteger(i)||i<0||i>5)return false;
      if(i===4){
        if(states.length>1)states.pop();
        this.feedback=states.length===1?first:'한 동작 전. '+flow(read());return;
      }
      if(p.lock){
        if(i!==5){this.feedback='물이 걷혔다. 판 앞면을 살펴보자.';return;}
        this.receipt={channel:p.lock===-1?'left':'right',memory:side(p.lock)+' 배수구로 물을 돌렸다. '+
          (p.lock===-1?'도윤이 ‘병원행’ 옆의 하얀 칸을 짚었다. 먼저 가자던 리안도 읽고 가자며 기다려 줬다.':
            '리안이 흰 화면 모서리에 들뜬 막을 찾아냈다. 도윤이 기다리던 안내가 아직 남아 있을지도 모른다.')};
        this.feedback='민서 “앞 편광막이 떨어졌어. 휴대용 편광 필름을 대 보자.”';this.done=true;return;
      }
      const q={...p};
      if(i===5){
        if(p.up){
          if(!p.x){this.feedback='리안 “축은 그대로 둬. 양쪽 갈림목 중 한쪽만 잠깐 막을게.”';return;}
          if(p.ice===p.x){this.feedback='리안 “여긴 얼어 있어. 지금 어디로 물이 몰리는지 봐.”';return;}
          q.ice=p.x;q.left=4;
          this.feedback=(p.ice?'리안 “반대쪽을 얼렸어. 네 번째 걸음에 녹아!” ':'리안 “네 번째 걸음에 녹아. 그 전에 걸어!” ')+flow(q);
        }else{
          if(!here(p)){this.feedback='여긴 빈 발판이다. '+side(p.tray)+' 물받이 옆으로 가자.';return;}
          if(!loaded(p)){this.feedback='도윤 “안 닿아. 물을 더 받아야 내려오겠어.” '+flow(p);return;}
          q.lock=p.tray;q.ice=0;q.left=0;
          this.feedback=q.lock===-1?'도윤이 흰 칸을 짚었다. 리안 “기다릴게. ‘병원행’ 옆도 읽어 보자.”':
            '리안 “잠깐. 도윤아, 이 흰 칸 봐. 모서리에 얇은 막이 들떠 있어.”';
        }
      }else{
        if(i===1||i===3){
          q.up=i===3;
          if(p.up===q.up){this.feedback=q.up?'위에서는 좌우로 갈림목을 짚을 수 있다.':'아래에서는 물받이 옆에서 같이 밀 수 있다.';return;}
        }else{
          q.x+=i===0?1:-1;
          if(Math.abs(q.x)>1){this.feedback='난간 끝이다. '+hint(p);return;}
          if(here(p))q.tray=q.x;
        }
        if(p.left){
          q.left--;
          if(!q.left)q.ice=0;
        }
        this.feedback=p.ice&&!q.ice?'리안 “녹았어. 물받이는 그대로야. 다시 얼릴게.”':
          q.up&&!q.ice?'리안 “어느 입구를 얼릴까? 물은 반대편으로 몰릴 거야.”':
          !q.up&&!here(q)?'물받이가 '+side(q.tray)+'에 있다. 가까이 가면 같이 밀 수 있다.':
          flow(q);
      }
      states.push(q);
    },
    view(){
      const q=read(),move=here(q)?'밀기':'이동';
      const act=q.lock?'판 보기':q.up?q.x?'얼리기':'축 보기':'고리 걸기';
      return board(ui,q)+grid(3,[
        btn(2,'← '+move+' A'),btn(3,'↑ 위 W'),btn(0,move+' D →'),
        btn(4,'한 동작 전'),btn(1,'↓ 아래 S'),btn(5,act+' E',q.lock||loaded(q)&&here(q)?'fl-on':'')
      ]);
    }
  };
}
