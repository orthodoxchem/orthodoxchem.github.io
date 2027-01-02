// 4-2. 두 가게의 둥근 문패를 대조하고 젖은 인화지에는 손을 대지 않는다.
const gold='#ffca70',mint='#81f0d0',ink='#16293b',night='#081a2a',cream='#fff0c7',red='#b64538',blue='#83b4c5';
const curve=(d,c,w=4)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
const shape=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>';
const group=(x,y,g,scale=1)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+g+'</g>';
const sun=()=>shape('M-36 0A36 36 0 0 1 36 0Z',red)+
  curve('M-45 6H45 M-34 15H-13M-5 15H28M-14 24H15M0-45V-56M-23-39L-30-49M23-39L30-49M-39-23L-48-29M39-23L48-29',red,5);
const umbrella=()=>shape('M-38 0A38 38 0 0 1 38 0Q26-8 18 0Q9-8 0 0Q-9-8-18 0Q-28-8-38 0',red)+
  curve('M0-35V-42M0-1V19Q0 35-14 30L-17 24',red,6)+curve('M-17-9Q-17-25-5-34M17-9Q17-25 5-34',cream,3);
function shopFront({line,box,txt,dot,svg},q,map){
  let g=box(2,2,416,265,night,'#426075',12);
  // 같은 물체를 추적하도록 위쪽 표본과 아래 문패에 똑같은 도안을 사용한다.
  g+=box(58,11,304,61,cream,'#aa754b',4)+group(115,48,sun(),.60)+line(166,17,166,65,'#b99869',2);
  g+=txt(251,36,map?'배달 지도':'17번 쪽지',ink,19)+txt(251,59,'반쪽 해',red,19);
  g+=line(16,77,404,77,blue,3);
  const labels=[];
  for(let i=0;i<2;i++){
    const x=i?311:109,seen=q.clean[i],here=q.x===i;
    const name=(i?'오른쪽':'왼쪽')+(here?' · 선택':'');
    g+=box(x-94,83,188,177,here?'#255068':'#20394c',here?gold:'#547182',8);
    g+=line(x-74,126,x-74,248,'#547182',3)+line(x+74,126,x+74,248,'#547182',3);
    g+=line(x-78,140,x-57,120,'#9fcaca',2)+line(x+51,248,x+76,221,'#9fcaca',2);
    g+=box(x-60,123,120,120,cream,'#825235',5)+group(x,195,i?sun():umbrella());
    for(let j=0;j<2;j++){
      if(seen&(1<<j))continue;
      const y=j?190:124,h=j?52:52;
      g+=box(x-59,y,118,h,'#6291a4','#6b9cae',3);
      for(let k=0;k<5;k++){
        const l=x-48+k*24+3*j,v=y+8+(k*13)%21;
        g+=line(l,v-3,l-2,v+12,'#99c7d4',3)+dot(l-2,v+13,3.5,'#e2f5ed');
        g+=dot(l+6,v+18,1.7,'#a1cfdd');
      }
    }
    g+=txt(x,109,name,here?gold:'#c8deed',18);
    g+=line(x+(i?-77:77),181,x+(i?-77:77),205,here?gold:blue,8);
    labels.push(name+' '+(seen&1?i?'햇살':'꼭지':'위에 빗물')+' '+(seen&2?i?'물결':'굽은 손잡이':'아래에 빗물'));
  }
  return svg(270,g,'표본은 반쪽 해. '+labels.join('. '));
}
function doors(ui,o){
  const {grid,btn}=ui;
  const helped=!!o.helped;
  const first=helped?'민서 “오른쪽 문 위는 닦았어. 아래도 좀 봐 줘!”':'리안 “비는 내가 막을게. 유리에 맺힌 물만 닦아 봐.”';
  const goal=q=>q.clean[q.x]===3?'도장과 같으면 문을 열자. 다르면 옆 가게를 보자.':
    q.clean[q.x]?'남은 물방울을 닦아 그림 전체를 보자.':'유리문 한 곳을 골라 위아래를 닦자.';
  const hint=q=>{
    if(q.clean[0]===3&&!q.x)return '굽은 손잡이가 보이는 건 우산이야. D로 오른쪽 문 앞에 가자.';
    const clean=q.clean[q.x];
    if(clean===3)return '도장과 같은 햇살과 물결이야. E로 문을 열자.';
    return clean===1?'S로 아래쪽을 닦아 손잡이인지 물결인지 봐.':
      clean===2?'W로 위쪽에 햇살이 있는지 확인해.':'A·D로 문을 고른 뒤 W로 위를, S로 아래를 닦아 봐.';
  };
  return {
    title:'빗물에 가린 문패',path:helped?[1,5]:[0,3,1,5],goal,hint,
    initial:{x:helped?1:0,clean:[0,helped?1:0],msg:first},
    draw:q=>shopFront(ui,q,o.shopMap)+grid(3,[btn(2,'← 왼쪽 A'),btn(3,'위 닦기 W'),btn(0,'오른쪽 D →'),
      btn(4,'한 동작 전'),btn(1,'아래 닦기 S'),btn(5,'문 열기 E','fl-warn')]),
    apply(q,i,reply,change,finish){
      if(i===0||i===2){
        const x=+(i===0);
        if(q.x===x)return reply('이쪽 문 앞에 서 있다. '+goal(q));
        return change({x},x?'오른쪽 유리문 너머로 종이 한 귀퉁이가 보인다.':'왼쪽 유리문 너머로 젖은 천이 보인다.');
      }
      const seen=q.clean[q.x];
      if(i===1||i===3){
        const bit=i===3?1:2;
        if(seen&bit)return reply('여긴 닦았어. '+hint(q));
        const clean=q.clean.slice();clean[q.x]|=bit;
        const line=q.x?bit===1?'둥근 그림 위로 햇살이 다섯 줄 뻗었다.':'둥근 그림 아래로 물결이 보인다.':
          bit===1?'꼭지가 하나다. 쪽지의 도장처럼 햇살이 퍼지진 않는다.':'도윤 “저건… 우산 손잡이 같은데?”';
        return change({clean},line,'cloth');
      }
      if(seen!==3)return reply('겨울 “물이 맺힌 데가 남았어. 무늬부터 끝까지 보자.”');
      if(!q.x)return reply('문틈으로 빗물이 떨어진다. 우산 수선집이다. 옆 가게를 보자.');
      return finish();
    }
  };
}

// 카드의 한 열은 종이 한 장이다. 불빛이 닿은 칸만 구멍과 온전한 종이를 구분할 수 있다.
const hit=(x,row)=>x!==2||row===0;
const jobName=['16번','17번 첫 장','17번 다음 장'];
const readBoth=q=>q.seen[1]===3&&q.seen[2]===3;
function receipt({line,box,txt,dot,svg},q){
  let g=box(2,2,416,253,night,'#48687a',10);
  g+=box(12,11,396,37,'#1e3948','#355866',6)+txt(102,36,'깃발 · 17번',cream,19)+
    dot(203,30,9,night,gold)+txt(242,36,'구멍',mint,18)+curve('M295 23l14 14M309 23l-14 14','#ff8d70',4)+txt(352,36,'막힘',cream,18);
  g+=box(14,57,392,149,'#e2cf9d','#ad7346',4);
  for(let j=0;j<2;j++){
    const y=122+55*j;
    g+=txt(58,y+7,j?'배출':'인화',ink,20);
    g+=line(18,y-27,401,y-27,'#a58961',2);
  }
  g+=txt(58,83,'접수',ink,17);
  const labels=[];
  for(let i=0;i<3;i++){
    const x=151+i*100,active=q.x===i;
    g+=line(x-50,59,x-50,203,'#9b8257',2,'stroke-dasharray="4 4"');
    g+=txt(x,84,i?'17':'16',i?red:ink,24);
    const details=[];
    for(let j=0;j<2;j++){
      const y=122+j*55,seen=q.seen[i]&(1<<j),lit=active&&q.row===j;
      if(lit)g+=box(x-39,y-20,78,40,'#fff0bd','#785e36',9);
      const hole=hit(i,j);
      if(!seen){
        g+=dot(x,y,14,'#ab956a','#ad855c')+txt(x,y+7,'?',ink,19);
      }else if(hole){
        if(lit)g+=dot(x,y,19,'#f4c850');
        g+=dot(x,y,13,lit?'#fffbd9':'#123247','#98683f');
        if(lit)g+=curve('M'+(x-7)+' '+y+'l5 5 10-11',ink,3);
      }else{
        g+=curve('M'+(x-9)+' '+(y-9)+'l18 18M'+(x-9)+' '+(y+9)+'l18-18',red,5);
      }
      details.push((j?'배출':'인화')+(seen?(hole?' 구멍':' 막힘'):' 미확인'));
    }
    labels.push((active?'선택 ':'')+jobName[i]+' '+details.join(', '));
  }
  const x=151+q.x*100;
  g+=curve('M'+(x-42)+' 57h84v149h-84Z',gold,4);
  g+=shape('M'+(x-12)+' 207h24l-12 10Z',gold);
  g+=txt(60,238,'조명',gold,18);
  g+=line(110,231,394,231,'#416070',7)+box(x-32,220,64,23,'#f9ba67','#f6e3ad',5)+
    dot(x,231,7,'#fff9be',ink);
  return svg(258,g,labels.join('. '));
}
function cutaway({box,line,txt,dot,svg},q){
  let g=box(2,2,416,248,night,'#527487',10);
  g+=txt(208,29,'인화기 안쪽  ·  17번 두 번째 사진',cream,20);
  g+=box(17,50,235,148,'#314f64','#8aa5ad',8)+box(28,61,208,126,'#122638','#253b4e',9);
  g+=line(38,127,328,127,'#8ea4a2',10);
  // 수거대는 기울어 있고, 글씨가 인쇄된 안쪽 면은 아래에서만 보인다.
  g+=shape('M118 116H217L288 142L371 154L386 147L379 176L335 178L282 158L217 123H118Z',cream);
  g+=curve('M163 123H202M223 127L254 144M281 160L305 168M323 174L347 178','#7dbffa',4);
  g+=shape('M371 154L386 147L379 176L366 168Z','#e5ac67');
  for(const y of [92,147]){
    g+=dot(143,y,25,'#6d91a3','#b5d4d6')+dot(143,y,14,'#274458',ink)+dot(143,y,6,mint);
    for(let j=0;j<6;j++){
      const a=(j+.5)*Math.PI/3;
      g+=line(143+17*Math.cos(a),y+17*Math.sin(a),143+23*Math.cos(a),y+23*Math.sin(a),ink,3);
    }
  }
  g+=curve('M25 121H60L87 95H110',gold,10)+dot(60,121,12,'#d79b42',cream);
  g+=curve('M45 106H31V136H45M90 83H114V74',gold,3);
  g+=line(245,113,393,146,'#78909c',16)+line(247,100,393,133,'#afcdda',5);
  g+=curve('M252 108L262 84L283 90L292 78L313 91L322 84L333 101L348 93L359 111L374 100L395 119',blue,4);
  const x=q.hand?368:63;
  if(q.hand)g+=curve('M'+x+' 198v-12l-7 8m7-8 7 8',gold,4);
  else g+=curve('M60 192v-44l-9 11m9-11 9 11',gold,4);
  g+=txt(323,67,'흔들리는 수거대',blue,17);
  g+=box(17,205,164,34,q.hand?ink:gold,'#7d887e',6)+txt(99,229,'롤러 멈춤쇠',q.hand?cream:ink,18);
  g+=box(239,205,164,34,q.hand?gold:ink,'#7d887e',6)+txt(321,229,'젖은 사진 끝',q.hand?ink:cream,18);
  return svg(253,g,'기운 수거대 밑에 사진이 걸렸다. 글씨는 아래쪽. '+(q.hand?'오른쪽 사진 끝':'왼쪽 롤러 멈춤쇠')+'을 보고 있다.');
}
function printer(ui){
  const {grid,btn}=ui;
  const goal=q=>q.cut?'젖은 모서리를 찢지 않고 더 밀려 나오는 걸 막자.':
    readBoth(q)?'인화는 됐지만 배출되지 않은 쪽을 골라 E로 살피자.':'17번 두 칸의 위아래를 비추자. 한 칸이 사진 한 장이다.';
  const hint=q=>{
    if(q.cut)return q.hand?'A로 왼쪽 멈춤쇠를 잡자. 사진을 당기면 찢어져.':'E로 멈춤쇠를 걸어 롤러부터 멈추자.';
    if(readBoth(q))return '위에만 구멍이 있으면 안에서 걸린 거야. 맨 오른쪽 17번을 골라 E.';
    if(!q.x)return '16번 옆부터 17번이야. D로 오른쪽 한 칸.';
    if(q.seen[q.x]===3)return (q.x===1?'D로 오른쪽':'A로 왼쪽')+'의 다른 17번도 비춰 보자.';
    return !(q.seen[q.x]&1)?'W로 위의 인화 기록을 비춰 보자. 구멍이 있으면 이미 뽑은 거야.':
      'S로 아래쪽도 비춰 봐. 빛이 안 통하면 나온 적이 없어.';
  };
  return {
    title:'인화기 기록지',path:[3,1,0,3,1,5,2,5],goal,hint,
    initial:{x:1,row:-1,seen:[0,0,0],cut:false,hand:1,msg:'도윤 “17번이 두 칸이네. 깃발에 묶인 건 한 장이었잖아.”'},
    draw:q=>q.cut?cutaway(ui,q)+grid(2,[btn(2,'← 멈춤쇠 A'),btn(0,'사진 끝 D →'),btn(4,'한 동작 전'),btn(5,q.hand?'끝 잡기 E':'고정 E','fl-warn')]):
      receipt(ui,q)+grid(3,[btn(2,'← 왼쪽 A'),btn(3,'인화 W'),btn(0,'오른쪽 D →'),btn(4,'한 동작 전'),btn(1,'배출 S'),btn(5,'살피기 E','fl-warn')]),
    apply(q,i,reply,change,finish){
      if(q.cut){
        if(i===1||i===3)return reply(hint(q));
        if(i===5)return q.hand?reply('도윤 “잠깐! 젖은 데가 네 손에도 붙겠어. 왼쪽 롤러부터 세우자.”'):finish();
        const hand=+(i===0);
        if(q.hand===hand)return reply(hint(q));
        return change({hand},hand?'한 귀퉁이가 손끝에 달라붙으려 한다.':'작은 멈춤쇠가 롤러 톱니 바로 앞에 있다.');
      }
      if(i===0||i===2){
        const x=q.x+(i===0?1:-1);
        if(x<0||x>2)return reply('기록지 끝이다. '+hint(q));
        return change({x,row:-1},x?'17번. '+(q.seen[x]===3?'이 칸은 위아래를 확인했다.':'어디까지 나왔을까?'):'이건 앞 손님의 16번이다.');
      }
      if(i===1||i===3){
        const row=+(i===1),seen=q.seen.slice();
        seen[q.x]|=1<<row;
        const text=!q.x?'16번도 구멍이 있다. 17번 두 장을 찾아보자.':
          row?(hit(q.x,row)?'아래에 구멍이 있다. 이건 밖으로 나왔다.':'아래는 종이가 그대로다. 빛이 통하지 않는다.'):
          '위쪽에 구멍이 있다. 이 사진은 인화가 끝났다.';
        if(row===q.row)return reply(text);
        return change({seen,row},text);
      }
      if(!q.x)return reply('민서 “16번은 놔두자. 우리가 찾는 건 17번이야.”');
      if(!readBoth(q))return reply(hint(q));
      if(q.x===1)return reply('겨울 “이건 두 구멍이 다 있어. 깃발에 묶여 있던 거야.”');
      return change({cut:true},'민서 “저 하얀 모서리! 수거대가 흔들릴 때마다 사진이 밀려 나와.”','creak');
    }
  };
}
export function printShop(ui,options){
  const logic=options.printShop==='B'?doors(ui,options):printer(ui),undo=[];
  let q=logic.initial;
  const task={
    title:logic.title,path:logic.path,size:6,feedback:q.msg,
    get goal(){return logic.goal(q);},get hint(){return logic.hint(q);},
    view:()=>logic.draw(q),
    act(i){
      task.cue=null;
      if(i===4){
        if(!undo.length)return reply('처음 자리다. '+logic.goal(q));
        q=undo.pop();task.feedback=q.msg;return;
      }
      return logic.apply(q,i,reply,change,()=>{task.done=true;});
    }
  };
  function reply(msg){task.feedback=msg;return false;}
  function change(patch,msg,cue){
    undo.push(q);if(undo.length>40)undo.shift();
    q={...q,...patch,msg};task.feedback=msg;task.cue=cue;
  }
  return task;
}
