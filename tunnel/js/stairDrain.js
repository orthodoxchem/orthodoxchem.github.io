// 3-5. 북쪽 홈통에서 고른 홈으로 물이 떨어진다. 계단 쪽에서는 두 관을
// 각각 옆으로 밀어 위 관의 출구가 아래 관의 나팔 안으로 내려오게 한다.
export function stairDrain({svg,line,box,dot,txt,btn,grid},nozzle){
  const slot=nozzle===8?2:1,home=slot+3;
  const state={row:0,upper:0,lower:3,top:false,low:false,brace:false,shake:false,done:false};
  const past=[];
  let s=state,msg='민서 “'+home+'칸째 홈에서 물이 와. 한쪽부터 걸어 볼래?”';
  const ready=()=>s.top&&s.low;
  const selected=()=>s.row?'아래 관':'위 관';
  const paired=()=>s[s.row?'lower':'upper']===slot;
  const note=()=>ready()?'마지막 계단이 보인다. 운반교 밑을 봐.':
    s.top&&!s.brace?'물이 아래 관을 쳐. E로 도윤에게 받쳐 달라고 해.':
    paired()?'입구가 물길에 맞았어. E로 걸어.':
    selected()+'을 '+(s[s.row?'lower':'upper']<slot?'오른쪽':'왼쪽')+'으로 밀어 초록 줄에 맞춰 봐.';
  const command=()=>ready()?'멈춰!':s.top&&!s.brace?'도윤 부르기':'걸기';
  function act(i){
    if(i===4){
      if(!past.length){msg='처음 위치야.';return;}
      ({s,msg}=past.pop());return;
    }
    if(ready()){
      if(i===5)s.done=true;
      else msg='민서 “도윤아, 거기 서! 밑에 좀 봐!”';
      return;
    }
    const remember=()=>past.push({s:{...s},msg});
    if(i===1||i===3){
      const row=Number(i===1);
      if(row?s.low:s.top){msg='이미 걸었어. '+selected()+'만 옮기면 돼.';return;}
      if(s.row!==row){remember();s.row=row;s.shake=false;}
      msg=s.row?'민서 “아래부터 걸면 물이 와도 버티겠지?”':'민서 “위 관 입구가 빗줄기 바로 밑에 와야 해.”';
      return;
    }
    if(s.top&&!s.brace){
      if(i!==5){
        s.shake=true;msg='덜컹! 아래 관이 손에서 튕겨 나갔다. 도윤 “잠깐, 내가 잡아 줄게!”';return;
      }
      remember();s.brace=true;s.shake=false;
      msg='도윤이 떨림을 가라앉혔다. “잡았어. 내 손 쪽으로 밀어!”';return;
    }
    if(i===0||i===2){
      const key=s.row?'lower':'upper',n=s[key]+(i===0?1:-1);
      if(n<0||n>3){msg='레일 끝에 닿았어. 반대쪽으로 밀어 봐.';return;}
      remember();s[key]=n;
      msg=paired()?s.row?'아래 관이 이음새 밑에 왔다.':'위 관 입구에 빗줄기가 닿았다.':
        s.row?'이음새와 아래 관 입구가 아직 어긋나 있다.':'빗줄기가 위 관의 입구를 비껴간다.';
      return;
    }
    if(i!==5)return false;
    if(!paired()){
      msg=s.row?'걸쇠가 헛돌아. 위에서 떨어질 물을 받을 자리에 걸자.':
        '민서 “그쪽은 말라 있어. 물 떨어지는 입구 쪽으로 옮겨!”';return;
    }
    remember();
    if(s.row)s.low=true;else s.top=true;
    s.row=1-s.row;
    msg=ready()?'물이 수로로 흐른다. 민서가 내 소매를 당겼다. “잠깐! 저 빨간 거 움직여!”':
      s.top?'물이 이음새로 쏟아져 아래 관이 흔들린다. 도윤 “거기 내가 받칠까?”':
      '딸깍. 민서 “아래는 고정됐어. 위에서 이쪽으로 물을 받아 줘.”';
  }
  const wet='#66dafe',gold='#ffbe54',mint='#76fbd5',steel='#263d4c',ink='#0a1925',ice='#ecf6ff';
  function drawing(){
    const x=n=>24+44*n,source=x(slot),out=source+110;
    // 위쪽 입구와 아래쪽 이음새의 간격은 모든 홈에서 같다.
    let p=box(1,1,418,262,ink,steel,11);
    for(let i=0;i<6;i++){
      const a=16+i*43,b=180+i*12;
      p+=box(a,b,47,262-b,'#415462','#162a39',1)+line(a,b,a+45,b,'#a0b2b9',3);
      p+=dot(a+13,b+8,3,ready()?mint:'#486680');
    }
    p+=box(274,178,142,32,'#18384a','#81a2b9');
    for(let i=0;i<4;i++)p+=line(293+i*32,184,293+i*32,203,'#638e9e',6);
    p+=txt(345,234,'수로',ice,19);
    if(ready()){
      p+='<path d="M17 188L22 162L40 140H163L186 171V187M31 155H175" stroke="#96b4c5" stroke-width="6" fill="none"/>';
      p+=box(20,160,165,13,'#8f6a48','#dca56a',1);
      p+='<g class="rain-red"><path d="M139 173 q12 13 1 27 l19 12 q19-21 7-39Z" fill="#ff6359" stroke="#ffac73" stroke-width="2"/></g>';
      p+=box(24,180,89,30,steel,steel)+txt(68,202,'운반교',ice,19)+txt(208,208,'!',gold,33);
    }
    p+=box(13,9,161,15,steel,'#55798d')+box(source-15,8,30,25,'#275a78',gold);
    p+=line(source-8,32,source+8,32,gold,6);
    p+=txt(295,28,'홈통 · 축에서 '+home+'칸',ice,19);
    for(let row=0;row<2;row++){
      const y=64+row*65,a=row?110:0,c=x(slot)+a;
      p+=line(12+a,y+5,171+a,y+5,'#566e7e',5);
      for(let i=0;i<4;i++)p+=dot(x(i)+a,y+5,4,'#152633');
      p+=line(c,y-19,c,y+14,mint,3,'stroke-dasharray="3 5"');
      p+=line(c-20,y+15,c+20,y+15,mint,5);
    }
    const pipe=(row,n,locked)=>{
      const a=x(n)+(row?110:0),b=a+110,y=row?129:64,active=!ready()&&s.row===row;
      const rim=locked?mint:active?gold:'#9eb0c2';
      let g=line(a,y+5,b,y+35,rim,22)+line(a,y+5,b,y+35,'#0a4363',16);
      g+=line(b,y+35,b,y+45,rim,21)+line(b,y+35,b,y+47,'#0a4363',14);
      g+='<path d="M'+(a-18)+' '+(y-9)+'h36l-10 21h-16Z" fill="#174758" stroke="'+rim+'" stroke-width="3"/>';
      if(locked&&(!row||s.top))g+=line(a,y,b,y+35,wet,7)+line(b,y+35,b,y+46,wet,8);
      if(active)g+=dot(a+50,y+19,8,'#112635',gold)+line(a+47,y+19,a+53,y+19,gold,3);
      return g;
    };
    p+=pipe(0,s.upper,s.top);
    let low=pipe(1,s.lower,s.low);
    if(s.top&&!s.brace&&!s.low)low='<g class="rain-hit" transform="translate(0 '+(s.shake?5:0)+')">'+low+'</g>';
    p+=low;
    p+=line(source,35,source,s.top?64:180,wet,8);
    if(s.top)p+=line(out,109,out,s.low?129:213,wet,8);
    if(!ready()){
      const a=s.top?out:source;
      p+='<path d="M'+(a-6)+' 156L19 231L249 263H11V225Z" fill="#176896" opacity=".73"/>';
      for(let i=0;i<5;i++)p+=line(a+(i-2)*3,165,12+i*55,228+i*7,wet,5,'class="rain-drop" stroke-dasharray="8 14"');
      p+=txt(99,249,'계단',ice,20);
    }else p+=line(out+110,174,out+110,193,wet,8)+line(302,199,401,199,wet,6);
    const label=(row,x,y,on,locked)=>{
      const c=locked?mint:on?gold:ice;
      return txt(x,y,(row?'아래 관':'위 관')+(locked?' 고정':''),c,19);
    };
    p+=label(0,346,75,s.row===0,s.top)+label(1,344,115,s.row===1,s.low);
    if(s.brace&&!ready()){
      const a=x(s.lower)+129;
      p+=line(a+32,164,a,147,'#327884',18)+dot(a,147,10,'#f9c991');
      p+=txt(64,131,'도윤',mint,19);
    }
    return p;
  }
  const style='<style>@media(prefers-reduced-motion:no-preference){.field-lab .rain-drop{animation:stair-water .56s linear infinite}.field-lab .rain-hit{animation:stair-hit .14s ease-in-out infinite alternate}.field-lab .rain-red{transform-origin:152px 173px;animation:stair-red .8s ease-in-out infinite alternate}@keyframes stair-water{to{stroke-dashoffset:-22}}@keyframes stair-hit{to{transform:translateY(4px)}}@keyframes stair-red{to{transform:rotate(-20deg)}}}</style>';
  function view(){
    const controls=ready()?grid(2,[btn(4,'한 수 뒤로'),btn(5,'멈춰! E','fl-warn')]):
      grid(3,[btn(2,'← A'),btn(3,'위 관 W',s.row===0?'fl-on':''),btn(0,'D →'),
        btn(4,'한 수 뒤로'),btn(1,'아래 관 S',s.row===1?'fl-on':''),btn(5,command()+' E','fl-warn')]);
    return style+svg(264,drawing(),'축에서 '+home+'칸. '+note())+controls;
  }
  return {title:'계단 배수관',size:6,act,view,
    path:[...Array(slot).fill(0),5,5,...Array(3-slot).fill(2),5,5],
    get done(){return s.done;},
    get goal(){return ready()?'운반교 아래를 보고 친구들 멈춰 세우기':s.top&&!s.brace?'떨리는 아래 관 붙들기':selected()+'을 초록 홈에 맞춰 걸기';},
    get hint(){return ready()?'빨간 것이 움직여. 다리 밑을 살피기 전엔 밀면 안 돼.':note();},
    get feedback(){return msg;},
    get receipt(){if(s.done)return {fact:'redUnder',nozzle:slot+6,held:s.brace,
      memory:(s.brace?'도윤이 떨리는 아래 관을 받쳤다.':'아래 관부터 걸어 물살을 받았다.')+' 계단이 드러나자 시장 앞 운반교 아래에서 붉은 것이 움직였다.'};}
  };
}
