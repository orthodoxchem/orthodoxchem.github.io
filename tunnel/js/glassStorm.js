// 5일 아침. 물이 실제로 닿은 자리와 창틀이 가린 범위로 판정한다.
const ink='#0a2130',teal='#83f5cf',water='#62cfff',gold='#ffdb70',pale='#eef7f3',pink='#ff9883';
const path=(d,c,w=2,fill='none')=>'<path d="'+d+'" stroke="'+c+'" fill="'+fill+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
function actions(initial){
  const states=[initial];
  return {read:()=>states.at(-1),set:change=>states.push({...states.at(-1),...change}),
    undo(){if(states.length===1)return '처음 자리야.';states.pop();return '바로 전으로 돌아왔다.';}};
}
const clamp=(v,m,M)=>Math.max(m,Math.min(v,M));
const jet=x=>70+(x-175)**2/161;
function stream(q){
  const x=143+33*q.step,h=u=>115+.36*q.slope*(u-x);
  // 물줄기의 하강 구간에서 홈의 윗면과 만나는 첫 지점.
  let hit=0;
  for(let u=Math.max(175,x-31);u<=x+31;u+=.5)if(jet(u)>=h(u)){hit=u;break;}
  const exit=x+31*q.slope;
  return {x,h,hit,exit,ok:!!hit&&q.slope!==0&&Math.abs(exit-211)<22};
}
export function stormTray({svg,line,box,dot,txt,grid,btn}){
  const {read,set,undo}=actions({step:0,slope:1});
  const flow=()=>{
    const q=read(),r=stream(q);
    return !r.hit?'물이 홈 위를 넘어가 유리에 부딪힌다.':!q.slope?'수평이라 양쪽으로 넘친다.':r.ok?'물이 화단에만 떨어진다. 도윤이 고리를 들었다.':
      r.exit>233?'물이 아직 화단 오른쪽 통로로 쏟아진다.':'물이 화단 왼쪽으로 새고 있다.';
  };
  return {title:'온실 물받이',size:6,path:[0,0,0,3,3,5],
    feedback:'도윤 “물줄기가 떨어지는 쪽에 갖다 대 봐. 내가 밑에서 잡을게.”',
    get goal(){return stream(read()).ok?'도윤과 물받이를 고리에 걸자.':'홈을 움직여 솟은 물을 꽃 핀 화단으로만 보내자.';},
    get hint(){
      const q=read(),r=stream(q);
      return !r.hit?'물줄기가 내려오는 오른쪽으로 홈을 옮겨 봐.':q.slope>=0?'오른쪽 끝을 높이면 물이 왼쪽으로 흘러.':!r.ok?'낮은 끝이 화단 위에 오도록 왼쪽으로 옮겨.':'E로 도윤에게 걸어 달라고 하자.';
    },
    act(i){
      const q=read();
      if(i===4){this.feedback=undo();return;}
      if(i===5){
        if(stream(q).ok)this.done=true;
        else this.feedback='도윤 “여긴 못 걸어.” '+flow();
        return;
      }
      const step=clamp(q.step+(i===0?1:i===2?-1:0),0,4),slope=clamp(q.slope+(i===1?1:i===3?-1:0),-1,1);
      if(step===q.step&&slope===q.slope){this.feedback='더 움직일 수 없다. '+flow();return;}
      set({step,slope});this.feedback=flow();
    },
    view(){
      const q=read(),{x,h,hit,exit,ok}=stream(q);
      let g=box(1,1,418,232,ink,'#395b70',12)+box(313,34,91,159,hit?'#35646a':'#224a65','#86b5be',3);
      g+=txt(365,24,'유리창',pale,16)+line(363,36,363,188,'#305361',5)+line(324,106,402,106,'#305361',5);
      g+=path('M332 128Q358 78 395 128Q379 122 369 131Q358 123 346 131Z',gold,2,gold)+line(363,99,363,170,gold,3);
      for(let k=0;k<6;k++)g+=line(336+11*k,43+8*(k%3),327+11*k,62+8*(k%3),'#b0d8df',2);
      g+=box(14,191,395,9,'#2e515c','#476273',3)+txt(56,220,'급수관',pale,17)+txt(211,220,'화단',teal,17)+txt(339,220,'통로',pale,17);
      g+=path('M9 182H42V180','#6995a6',18)+line(33,175,50,183,'#cbe4ef',5);
      g+=box(188,179,46,21,'#90634a',teal,3);
      for(let k=-1;k<=1;k++){
        const a=211+k*15,b=161+6*Math.abs(k);
        g+=line(a,180,a,b,teal,3)+dot(a,b,6,k?pink:gold)+dot(a,b,2,pale);
      }
      let d='M42 '+jet(42);
      for(let u=43;u<=(hit||313);u++)d+='L'+u+' '+Math.round(jet(u)*10)/10;
      g+=path(d,'#287dab',11)+path(d,water,6)+path(d,'#dafffd',2);
      if(!hit)for(let j=0;j<9;j++)g+=path('M313 188Q'+(301+j*13)+' '+(33+j%4*16)+' '+(330+j*9)+' '+(85+j%3*23)+'V189','#58bdeb',5);
      const left=x-31,right=x+31;
      g+=line(left,h(left)+4,right,h(right)+4,'#255665',12)+line(left,h(left),right,h(right),gold,6);
      for(const a of [left,right])g+=dot(a,h(a),5,gold,ink);
      if(hit)for(const end of q.slope?[exit]:[left,right]){
        g+=path('M'+hit+' '+(h(hit)-2)+'L'+end+' '+(h(end)-2)+'V'+(ok?155:190),water,5);
        g+=dot(end,ok?155:190,4,ok?teal:water);
      }
      g+=txt(17,26,'겨울의 부양',teal,16,'start')+txt(17,48,q.slope===0?'홈 수평':q.slope>0?'오른쪽 낮음':'왼쪽 낮음',gold,16,'start');
      return svg(234,g,'유리창 옆 물받이. '+flow())+grid(3,[
        btn(2,'← 왼쪽 A'),btn(0,'오른쪽 D →'),btn(4,'되돌리기'),
        btn(3,'우측 올림 W'),btn(1,'우측 내림 S'),btn(5,'걸기 E',ok?'fl-on':'')]);
    }};
}

// 가까운 창살은 빠르게 지나가고, 연못 건너 사물은 조금만 옆으로 밀린다.
// 창을 관찰할 때만 다음 바람까지 진행한다. 이동·안내·가만히 읽는 시간에는 진행되지 않는다.
function sight(q){
  const pole=[383,323,263,190,106][q.place+2],tip=292-q.place*4,flag=164-q.place*4;
  const visible=(a,b)=>b<pole-38||a>pole+38;
  return {pole,tip,flag,red:visible(flag-4,flag+31),paper:visible(tip-5,tip+37)};
}
function covered(q){
  const r=sight(q);
  return !r.red?'창살에 빨간 깃발이 가렸다.':!r.paper?'창살에 우산 끝이 가렸다.':'';
}
const pair=q=>q.knock&&q.quiet;
const breeze=q=>q.turn%3!==1;
export function stormGlass({svg,line,box,dot,txt,grid,btn}){
  const {read,set,undo}=actions({place:0,turn:0,wind:false,knock:false,quiet:false,last:''});
  return {title:'창 너머 우산',size:6,path:[0,0,3,3,1,5],done:false,
    feedback:'리안 “저기 빨간 깃발. 바람이 불면 활짝 펴질 거야.”',
    get goal(){
      const q=read();
      return pair(q)?'같은 바람에 두 번 봤다. 민서와 결과를 보자.':covered(q)?'옆으로 걸어 깃발과 우산 끝을 한눈에 보자.':'깃발이 펼쳐질 때 한 번은 두드리고 한 번은 손을 떼 보자.';
    },
    get hint(){
      const q=read();
      if(pair(q))return 'E로 종이띠가 움직인 두 순간을 민서와 비교하자.';
      if(covered(q))return (q.place<0?'왼쪽':'오른쪽')+'으로 더 가 봐. 창살이 물러나.';
      if(!breeze(q))return '지금 바람이 잦아들 거야. 두드리거나 손을 떼고 한 번 더 봐.';
      return q.knock?'깃발이 다시 펼쳐질 때는 S로 손을 떼고 지켜봐.':'이번엔 깃발이 펼쳐져. W로 창을 두드려 보자.';
    },
    act(i){
      const q=read();
      if(i===4){this.feedback=undo();return;}
      if(i===5){
        if(pair(q))this.done=true;
        else if(covered(q))this.feedback=covered(q)+' 옆으로 가 보자.';
        else this.feedback='리안 “바람이 똑같이 불 때를 봐야지. '+(q.knock?'안 두드리면 어때?”':'두드려 보면 어때?”');
        return;
      }
      if(i===0||i===2){
        const place=clamp(q.place+(i===0?1:-1),-2,2);
        if(place===q.place){this.feedback='창 끝이다. 여기서는 둘 다 보인다.';return;}
        set({place});this.feedback=covered(read())||'민서 “여기서 보여? 그럼 내가 두드려 볼까?”';return;
      }
      if(covered(q)){this.feedback=covered(q)+' 아직 둘을 같이 볼 수 없어.';return;}
      const tap=i===3,wind=breeze(q);
      set({wind,turn:q.turn+1,knock:q.knock||(tap&&wind),quiet:q.quiet||(!tap&&wind),last:tap?'두드림':'손 뗌'});
      this.feedback=pair(read())?'민서 “잠깐. 우산 끝에서 흰 게 펄럭여. 저거 종이 아냐?”':
        wind?tap?'민서 “봤지? 또 흔들었어!” 리안 “그럼 이번엔 두드리지 말고 보자.”':
          '겨울 “우리 아무것도 안 했는데 우산이 움직였어. 두드리면 어떨까?”':
        tap?'민서 “어? 이번엔 내가 두드려도 가만있네.”':'깃발이 축 처지자 우산도 가만히 섰다.';
    },
    view(){
      const q=read(),{pole,tip,flag}=sight(q),w=q.wind?1:0,masked=covered(q),ready=pair(q);
      let g=box(1,1,418,245,ink,'#395b70',12);
      g+=txt(15,23,q.last?'방금  '+q.last+' · '+(w?'바람':'잠잠'):'빗속의 연못',pale,16,'start');
      g+=txt(405,23,ready?'두 장면 확인':masked?'창살에 가림':breeze(q)?'다음  바람':'다음  잠잠',gold,16,'end');
      g+=box(8,32,404,138,'#486977','#a8d9df',4);
      for(let i=0;i<20;i++){
        const x=14+19*i;
        g+=line(x,37+i%4*22,x+14*w,54+i%4*22,'#95ced6',1.8);
      }
      g+=path('M9 129Q61 91 96 104T156 116T214 112T296 118T411 107V169H9Z','#244952',1,'#244952');
      g+=box(9,137,402,31,'#387489','#387489',0);
      for(let j=0;j<8;j++)g+=line(15+j*47,142+j%2*16,46+j*47,142+j%2*16,'#649dae',2);
      g+=line(flag,55,flag,145,'#accaca',4)+dot(flag,52,4,gold);
      g+=path(w?'M'+flag+' 57l30 4 -9 8 9 10 -30 -4Z':'M'+flag+' 57l10 9 -3 22 -7 -5Z',pale,1.5,'#f65f47');
      g+=path('M'+(tip-68)+' 97q10 -9 23 -5l'+(21+6*w)+' 16 '+(4+6*w)+' 36h-59Z','#39495b',1,'#111e2d');
      g+=line(tip-51,59,tip-50,141,'#a6b7ac',4);
      const r=tip+5*w;
      g+=path('M'+(r-103)+' 91q12 -40 52 -40t51 40q-13 -9 -26 0q-13 -9 -26 0q-13 -9 -26 0q-13 -9 -25 0Z',gold,2,'#ffc633');
      g+=line(r-51,46,r-51,51,gold,5)+path('M'+(r-78)+' 89q9 -29 27 -37q17 8 24 37','#d89926',2);
      g+=path(w?'M'+r+' 91q7 10 16 5t16 -4':'M'+r+' 91q6 10 1 20t1 18',pale,6);
      for(const x of [48,93,215,262,330,388]){
        g+=path('M'+x+' 136q-29 -9 -16 -21q11 1 16 16q3 -19 18 -16q6 12 -18 21Z','#477564',2,'#6caf8c');
        g+=path('M'+(x-21)+' 135h42l-6 31h-30Z','#d59a77',2,'#925940');
        g+=line(x-21,136,x+21,136,'#e3ae80',5);
      }
      const a=Math.max(8,pole-38),b=Math.min(412,pole+38);
      g+=box(a,32,b-a,138,'#193548','#82acbe',2)+line(a+6,36,a+6,164,'#456978',4)+line(b-6,36,b-6,164,'#456978',3);
      if(!masked&&q.last==='두드림'){
        const x=q.place<0?54:372;
        g+=dot(x,88,15,'none',gold)+dot(x,88,22,'none',gold)+txt(x,94,'톡',gold,16);
      }
      g+=txt(15,191,'바람 불 때 기록',teal,16,'start')+txt(214,191,'창가',pale,15,'end');
      for(let i=-2;i<=2;i++)g+=dot(303+i*33,185,i===q.place?7:4,i===q.place?gold:'#6893a4');
      for(const [x,record,name] of [[8,q.knock,'두드림'],[213,q.quiet,'손 뗌']]){
        g+=box(x,201,198,37,record?'#153f45':'#193142',record?teal:'#547380',6);
        g+=txt(x+9,225,name,pale,16,'start')+txt(x+187,225,record?'우산 흔들림':'미확인',record?teal:'#b4ccd2',16,'end');
      }
      return svg(247,g,'창 너머. '+(masked||'깃발과 우산이 보인다.')+(w?' 깃발과 우산이 함께 흔들린다.':' 깃발과 우산이 멈췄다.')+
        ' 다음은 '+(breeze(q)?'바람.':'잠잠.')+' 바람에 두드림 '+(q.knock?'우산 흔들림':'미확인')+', 손 뗌 '+(q.quiet?'우산 흔들림':'미확인'))+grid(3,[
        btn(2,'← 왼쪽 A'),btn(0,'오른쪽 D →'),btn(4,'되돌리기'),
        btn(3,'두드리기 W'),btn(1,'손 떼기 S'),btn(5,'비교 E',ready?'fl-on':'')]);
    }};
}
