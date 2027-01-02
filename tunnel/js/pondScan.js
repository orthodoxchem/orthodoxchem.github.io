// 5-2. 연못 탐사정으로 같은 지점을 두 번 재면 떠내려가는 화분과 고정된 발판이 다르게 보인다.
// 소리의 왕복 경로를 그린다. 이 장면의 물속 음속은 1,500 m/s로 근사한다.
export function pondScan({svg,line,box,txt,dot,grid,btn},cleared=false){
  const blue='#75cfee',light='#f4fffc',dark='#0b2334',mint='#7ceacc',gold='#ffd187',grey='#98afc8';
  // 먼저 화분을 걷어냈을 때는 동쪽에서 띄워서 번호 순서가 바뀐다.
  const rows=[[15,105],[45,45],[45,45],[105,105],[60,120]];
  if(cleared)rows.reverse();
  const path=[5,3,cleared?0:2,5,3];
  const indices=[0,1,2,3,4],x=i=>58+i*76;
  const depth=n=>(n/75).toFixed(1);
  const reading=(i,d)=>(i+1)+'번 측정값 '+depth(d[0])+' → '+depth(d[1])+'밀리초';
  let at=2,pin=-1,hit=-1,log=[];
  const scans=new Set();
  const next=()=>!scans.has(at)?'E로 두 번 재기':pin===at?'바로 옆도 조사하기':pin<0?'W로 첫 표식 달기':'W로 옆 표식 달기';
  function measure(i){
    const [a,b]=rows[i],d=reading(i,rows[i]);
    if(a!==b)return d+'. 리안 “뭔가 지나갔어. 저기 떠내려가는 화분 보여?”';
    return d+'. '+(a===45?'도윤 “45cm야! 여기에 표식을 달자.”':'도윤 “여긴 연못 바닥까지 내려가네.”');
  }
  const lab={
    title:'연못 탐사정',size:6,path,
    feedback:cleared?'리안 “화분 걷어 낸 쪽에서 띄웠어. 여기서 재 봐.”':'민서 “나 갈 수 있어.” 겨울 “잠깐만! 판이 어디까진지 볼게.”',
    get goal(){
      if(pin===at)return '첫 표식을 달았다. 옆 칸으로 옮겨 E로 수심을 재자.';
      if(scans.has(at)&&rows[at][0]===45)return pin<0?'여기서 W로 발판의 한쪽 끝을 표시하자.':'두 곳의 깊이가 같다. W로 표식을 잇자.';
      return pin<0?'E로 소리를 보내 깊이 45cm인 발판을 찾자.':'첫 표식 바로 옆에서 45cm인 곳을 찾자.';
    },
    get hint(){return '발판은 두 칸 너비야. W로 한쪽을 표시하고 옆으로 움직여 봐. 소리가 45cm 아래로 갔다가 돌아오면 총 90cm를 가. 여기선 약 0.6밀리초가 걸려. 두 번 모두 0.6인 이웃한 칸을 찾아.';},
    act(i){
      if(i===4){
        if(!log.length){this.feedback='처음 위치야. E로 아래를 재 보자.';return;}
        const prev=log.pop();at=prev.at;pin=prev.pin;hit=prev.hit;
        if(prev.added)scans.delete(at);
        this.feedback=scans.has(at)?measure(at):'한 번 되돌렸다. '+next()+'.';
        return;
      }
      const before={at,pin,hit};
      if(i===2||i===0){
        const to=at+(i===2?-1:1);
        if(to<0||to>=5){this.feedback='연못 가장자리에 닿았다. 반대쪽으로 가자.';return;}
        at=to;hit=-1;
        this.feedback=scans.has(at)?measure(at):at+1+'번 위에 멈췄다. E로 물속에 소리를 보내 보자.';
      }else if(i===5){
        before.added=!scans.has(at);scans.add(at);hit=at;this.feedback=measure(at);
      }else if(i===3){
        if(!scans.has(at)){this.feedback='아직 안 잰 자리야. 먼저 E로 깊이를 재자.';return;}
        const [a,b]=rows[at];
        if(a!==b){this.feedback='두 번 잰 값이 달라. 떠가는 화분에 줄을 묶을 순 없어.';return;}
        if(a!==45){this.feedback='여긴 깊이가 '+a+'cm야. 줄에 적힌 45cm 눈금보다 깊어.';return;}
        if(pin<0){pin=at;this.feedback='첫 표식을 띄웠다. 민서 “줄이 옆으로도 이어져. 저 끝 좀 찾아 줘.”';}
        else if(Math.abs(pin-at)!==1){this.feedback='한쪽은 묶었어. 옆 칸으로 움직여 보자.';return;}
        else{this.done=true;this.feedback='흰 줄이 팽팽해지며 물밑에서 손잡이가 올라왔다.';}
      }else return false;
      log.push(before);if(log.length>80)log.shift();
    },
    view(){
      const mid=x(at);
      let p=box(0,0,420,232,dark,dark,14)+box(1,52,418,178,'#134156','#134156',12);
      for(const [y,c] of [[86,'#12394f'],[117,'#103448'],[159,'#0f3042']])
        p+=box(2,y,416,227-y,c,c,6);
      for(const i of indices){
        const a=x(i),seen=scans.has(i),[b,c]=rows[i];
        p+=txt(a,23,i+1,at===i?gold:grey,17)+line(a,63,a,159,'#416b7c',1,'stroke-dasharray="3 6"');
        for(let j=0;j<3;j++)p+=line(a-36+j*25,55+(j+i)%3*2,a-17+j*25,55+(j+i)%3*2,blue,2);
        if(seen){
          const y=67+.74*c,first=67+.74*b,drift=b!==c;
          p+=line(a-8,65,a-8,first,blue,2)+line(a+8,65,a+8,y,mint,2);
          if(hit===i)p+='<g stroke="'+light+'" stroke-width="2" fill="none"><path d="M'+(a-12)+' 62h8"><animateTransform attributeName="transform" type="translate" values="0 0;0 '+(first-62)+';0 0" dur=".8s"/></path><path d="M'+(a+4)+' 62h8"><animateTransform attributeName="transform" type="translate" values="0 0;0 '+(y-62)+';0 0" dur=".8s" begin=".83s"/></path></g>';
          if(drift)p+=box(a-24,first,31,8,'#9b6c58',gold,3)+line(a+13,first,a+27,first,grey,2)+line(a+22,first-4,a+27,first,grey,2);
          p+=box(a+(drift?0:-35),y,drift?34:70,9,b===45?'#91b1b4':'#567583',b===45?light:grey,3);
          p+=txt(a,181,b===c?b+' cm':'이동',b===c?light:gold,16);
          p+=txt(a,205,depth(b)+'/'+depth(c),blue,16);
        }else p+=txt(a,181,'?',grey,19);
        if(pin===i||this.done&&at===i)p+=line(a+23,49,a+23,99,light,2)+dot(a+23,49,7,gold,light);
      }
      p+=line(10,100,410,100,gold,1,'stroke-dasharray="6 7"')+
        box(7,88,49,21,dark,gold,4)+txt(31,103,'45cm',gold,13)+
        '<g transform="translate('+mid+' 42)"><path d="M-26 -2H27L17 11H-17Z" fill="'+gold+'"/>'+
        box(-11,-12,21,10,light,blue,3)+dot(0,-7,3,dark)+box(-5,10,10,7,mint,light,2)+'</g>'+
        txt(210,224,'소리가 돌아온 시간  ·  1차 / 2차 (밀리초)',grey,16);
      const desc=indices.map(i=>scans.has(i)?reading(i,rows[i]):i+1+'번 미측정').join('. ');
      return '<div class="pond-screen">'+svg(232,p,'탐사정 '+(at+1)+'번. '+desc+(pin<0?'':'. 표식 '+(pin+1)+'번'))+'</div>'+
        grid(3,[btn(2,'← 왼쪽<small>A</small>'),btn(5,'두 번 재기<small>E 한 번</small>',!scans.has(at)?'fl-on':''),btn(0,'오른쪽 →<small>D</small>')])+
        grid(2,[btn(4,'한 번 되돌리기'),btn(3,(pin<0?'표식 달기':'두 끝 잇기')+' · W',scans.has(at)&&at!==pin&&rows[at][0]===45?'fl-on':'')]);
    }
  };
  return lab;
}
